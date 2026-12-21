"""«Осень» v3 — манга с красным листом — python3 make_music.py --intro 2.8 --outro 3.32"""
import argparse
import json
from pathlib import Path
import re
import subprocess
import wave

import numpy as np


parser = argparse.ArgumentParser(description=__doc__)
parser.add_argument("intro_s", nargs="?", type=float, default=2.8)
parser.add_argument("outro_s", nargs="?", type=float, default=3.32)
parser.add_argument("--intro", "--v0", type=float)
parser.add_argument("--outro", type=float)
args = parser.parse_args()
intro = args.intro_s if args.intro is None else args.intro
outro = args.outro_s if args.outro is None else args.outro
if intro < .62 or outro < 1.09:
    parser.error("Для титров нужно вступление ≥ 0.62 с и финал ≥ 1.09 с")

here = Path(__file__).resolve().parent
timing = json.loads((here.parent / "timings.json").read_text(encoding="utf-8"))
lines = {line["n"]: line for line in timing["lines"]}
end = intro + timing["voiceDuration"]
total = end + outro
line = {n: intro + row["start"] for n, row in lines.items()}
swirl = intro + lines[2]["words"][1]["start"]
moon = intro + lines[11]["words"][1]["start"]
silver = intro + lines[12]["words"][-1]["start"]
# Монтажные акценты: смена панели, лист у объектива, толчок, посадка.
cut, leaf = .87 * intro / 2.8, intro - .15
leap, land = intro + 19.1, intro + 21.5

sr = 48000
tau = 2 * np.pi
rng = np.random.default_rng(1828)
clock = np.arange(round(total * sr)) / sr
track = np.zeros((len(clock), 2))


def timebase(seconds):
    return np.arange(round(seconds * sr)) / sr


def add(at, sound, gain, pan=0):
    i = round(at * sr)
    dst = track[i:i + len(sound)]
    stereo = np.column_stack((sound * (1 - pan), sound * (1 + pan)))
    dst += gain * stereo[:len(dst)]


def noise(n, width):
    window = np.hanning(width)
    x = np.convolve(rng.standard_normal(n), window, mode="same")
    x -= np.roll(x, width)
    return x / x.std()


def pluck(at, midi, gain, pan=0, ring=.46, bend=0):
    t = timebase(5 * ring)
    freq = 440 * 2 ** ((midi - 69) / 12)
    # Удар плектра слегка натягивает струну; нажим за подставкой поднимает ноту.
    phase = t + .00023 * (1 - np.exp(-65*t))
    if bend:
        press = np.interp(t, [0, .1, .24, .38, .52], [0, 0, bend, bend, 0])
        phase += np.cumsum(2 ** (press/12) - 1) / sr
    phase *= tau * freq
    pick = rng.uniform(.16, .22) * np.pi
    x = .16 * np.sin(phase * 1.002)
    for k in range(1, 12):
        amplitude = np.sin(k*pick) / (k*np.sin(pick))
        partial = k * (1 + .00009*(k*k - 1))
        x += amplitude * np.sin(partial*phase) * np.exp(-.19*k*(k-1)*t)
    n = round(.045*sr)
    x[:n] += .23 * noise(n, 12) * np.exp(-145*t[:n])
    env = np.minimum(t/.002, 1) * np.exp(-t/ring) * np.minimum((t[-1]-t)/.04, 1)
    add(at, x * env, gain, pan)


def drum(at, gain, hz=73):
    t = timebase(1.7)
    phase = tau * (hz*t + 1.65*(1 - np.exp(-31*t)))
    x = np.sin(phase) * np.exp(-4.1*t)
    x += .61*np.sin(1.55*phase) * np.exp(-6.3*t)
    x += .36*np.sin(2.12*phase) * np.exp(-11*t)
    n = round(.09*sr)
    x[:n] += .34 * noise(n, 32) * np.exp(-68*t[:n])
    add(at, x * np.minimum(1, t/.003), gain)


def bell(at, midi, gain, pan):
    t = timebase(4.5)
    phase = tau * 440 * 2 ** ((midi - 69) / 12) * t
    x = np.sin(phase) + .4*np.sin(1.003*phase)
    x += .35*np.sin(2.72*phase)*np.exp(-2*t) + .16*np.sin(4.98*phase)*np.exp(-7*t)
    add(at, x * np.minimum(1, t/.004) * np.exp(-1.35*t), gain, pan)


def wind(at, rise, fall, gain, direction):
    t = timebase(rise + fall) - rise
    env = np.cos(.25*tau * np.where(t < 0, t/rise, t/fall)) ** 2
    air = noise(len(t), 135) + .47*noise(len(t), 41) + .19*noise(len(t), 18)
    add(at-rise, air * env, gain, direction * .69*np.sin(tau*t/(rise+fall)))


# Взгляд. На прыжке — веер струн слева направо, за ним мотив листа.
pluck(.035, 64, .48, -.28, bend=1)
pluck(cut*.72, 69, .36, .12, ring=.14)
wind(cut, cut*.76, .64, .17, 1)
drum(cut, 1.36)
for j, key in enumerate((38, 50, 57, 62)):
    pluck(cut + .022*j, key, .71 - .09*j, -.42 + .22*j)
wind(leaf, min(.53, leaf), .42, .24, -1)
drum(leaf, .99, 98)
pluck(leaf, 50, .83, -.23)

# Восьмые внутри фраз подстраиваются под чтение. В бору мотив звучит октавой ниже.
motif = [(0, 74, .82), (2, 69, .54), (3, 70, .69), (5, 65, .61), (6.5, 64, .55)]
score = [
    (cut+.10, leaf, motif),
    (line[1], line[2], [(0, 62, .7), (2, 57, .41), (4.5, 69, .58), (6, 70, .52)]),
    (swirl, line[3], [(0, 74, .64), (1, 76, .48), (1.5, 77, .39), (3, 81, .61), (6, 74, .43)]),
    (line[3], line[4], [(pos, key-12, gain) for pos, key, gain in motif]),
    (line[4], line[5], [(0, 50, .77), (3, 45, .54), (4, 53, .52), (6, 52, .43)]),
    (line[5], line[6], [(0, 46, .71), (3, 65, .47)]),
    (line[6], line[7], [(1, 57, .43), (4.5, 70, .42), (5, 69, .5)]),
    (line[7], line[8], [(0, 50, .68), (2, 57, .42), (3, 62, .59), (6, 53, .53)]),
    (line[8], line[9], [(0, 46, .72), (2, 53, .44), (3, 62, .62), (6, 57, .57), (7, 58, .38)]),
    (line[9], leap, [(0, 45, .68), (2, 57, .46), (4, 64, .56), (5, 65, .5)]),
    (leap, land, [(0, 50, .91), (1, 69, .64), (1.5, 70, .53), (2, 74, .58),
                  (3, 81, .68), (5, 77, .46), (6, 76, .41), (7, 69, .43)]),
    (line[11], line[12], [(0, 46, .57), (2, 53, .38), (5, 62, .39)]),
    (line[12], end, [(0, 45, .57), (2, 57, .37), (4, 64, .42)]),
]
for start, stop, phrase in score:
    for pos, key, gain in phrase:
        pluck(start + pos*(stop-start)/8, key, gain, -.19 if key < 60 else .21)

wind(swirl + .29, .45, .95, .15, 1)
wind(line[3], .71, 1.03, .092, -1)
drum(line[3], .79)
pluck(line[3], 38, .56, -.18, ring=.75)
wind(line[6] + .9, 1.37, .82, .068, 1)

# Шаг пахаря и два затихающих удара перед броском.
for n in (7, 8):
    q = (line[n+1] - line[n]) / 8
    drum(line[n], .81)
    drum(line[n] + 3*q, .45, 110)
    drum(line[n] + 6*q, .61)
drum(line[9], .77, 82)
drum(line[9] + .32, .43, 82)
wind(leap, .39, .87, .21, 1)
drum(leap, 1.42, 82)
wind(land, .51, .35, .15, -1)
drum(land, 1.57, 65)
pluck(land, 38, .94, -.18, ring=.78)
pluck(land + .025, 57, .57, .26)

# Месяц и серебро тумана. Последний аккорд раскрывается уже после голоса.
bell(moon, 86, .28, -.39)
bell(moon + .73, 81, .17, .44)
wind(line[12], 1.51, 1.39, .065, -1)
bell(silver, 88, .22, .29)
for j, key in enumerate((38, 50, 57, 65, 69, 74)):
    pluck(end + .036*j, key, .54, -.4 + .16*j, ring=.87)
drum(end, .86)
bell(end + .39, 86, .22, -.29)

dry = track.copy()
for delay, gain in [(.024,.095), (.057,.074), (.093,.06), (.163,.044), (.36,.065), (.54,.033)]:
    d = round(sr * delay)
    track[d:] += dry[:-d, ::-1] * gain

# Вступление уходит под голос сразу после пролёта листа.
track *= np.interp(clock, [0, .03, leaf+.03, intro, end, end+.11, total-.81, total-1/sr],
                   [0, 3.65, 3.65, 1, 1, 3.1, 3.1, 0])[:, None]


def lufs(source, data=None):
    cmd = ["ffmpeg", "-hide_banner", "-nostats", *source,
           "-af", "ebur128=framelog=verbose", "-f", "null", "-"]
    log = subprocess.run(cmd, input=data, capture_output=True, check=True).stderr
    return float(re.search(rb"I:\s*(-?[\d.]+) LUFS", log)[1])


voice = lufs(["-i", str(here.parent / "voice.mp3")])
speech = track[round(intro*sr):round(end*sr)]
raw = ["-f", "f32le", "-ar", str(sr), "-ac", "2", "-i", "-"]
bed = lufs(raw, speech.astype("<f4").tobytes())
track *= 10 ** ((voice - 19 - bed)/20)
assert np.max(np.abs(track)) < 1, "Перегрузка"
pcm = np.rint(track*32767 + rng.triangular(-1, 0, 1, track.shape)).astype("<i2")
pcm[track == 0] = 0
path = here / "music.wav"
with wave.open(str(path), "wb") as wav:
    wav.setparams((2, 2, sr, 0, "NONE", "not compressed"))
    wav.writeframes(pcm.tobytes())

measured = lufs(["-ss", str(intro), "-t", str(timing["voiceDuration"]), "-i", str(path)])
assert abs(measured - voice + 19) < .15, "Проверь уровень музыки"
print(f"{total:.3f} с; голос {voice:.1f}, фон {measured:.1f} LUFS ({measured-voice:.1f} дБ)")
print(f"Акценты: {cut:.3f}, {leaf:.3f}, {leap:.3f}, {land:.3f} с")
