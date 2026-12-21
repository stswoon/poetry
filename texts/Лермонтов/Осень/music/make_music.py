"""«Осень на виниле» — python3 make_music.py --intro 2.8 --outro 3.32"""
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
    parser.error("Для движения иглы нужно вступление ≥ 0.62 с и финал ≥ 1.09 с")

here = Path(__file__).resolve().parent
timing = json.loads((here.parent / "timings.json").read_text(encoding="utf-8"))
lines = {line["n"]: line for line in timing["lines"]}
end = intro + timing["voiceDuration"]
total = end + outro
first = intro + lines[1]["start"]
beat = (end - first) / 36   # 12 тактов 3/4 от «Листья» до титра
fox = intro + lines[9]["start"]
span = lines[10]["end"] - lines[9]["start"]
leap, land = fox + .32 * span, fox + .89 * span
drop, lift = .62, total - 1.09
frame = 1 / 30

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


def note(at, midi, hold, gain, pan=0, kind="keys"):
    tail = {"keys": .52, "bass": .14, "bell": 1.8}[kind]
    t = timebase(hold + tail)
    freq = 440 * 2 ** ((midi - 69) / 12)
    p = tau * freq * t
    if kind == "bass":
        p += .14 * (1 - np.exp(-85*t))
        x = np.sin(p) + .58*np.sin(2*p)*np.exp(-2*t) + .29*np.sin(3.003*p)*np.exp(-4*t)
        x += .11 * noise(len(t), 29) * np.exp(-105*t)
        decay, attack = 1.5, .005
    elif kind == "bell":
        x = np.sin(p) + .34*np.sin(2.011*p)*np.exp(-2*t) + .21*np.sin(3.87*p)*np.exp(-6*t)
        decay, attack = 1.35, .009
    else:
        # Язычок и обертон молоточка, лёгкое биение и тремоло усилителя.
        p += .00016 * freq * np.sin(tau * (t + at) / 1.8)
        x = np.sin(p + (.15 + .46*np.exp(-7*t))*np.sin(2.002*p))
        x += .28*np.sin(1.0016*p) + .19*np.sin(2*p)*np.exp(-2*t)
        x += .12*np.sin(5.96*p)*np.exp(-18*t)
        x *= 1 + .048*np.sin(tau*4.3*(at+t))
        decay, attack = .84, .011
    env = np.minimum(t / attack, 1) * np.exp(-decay*t - 6*np.maximum(t-hold, 0)/tail)
    add(at, x * env, gain, pan)


# Бас, голоса левой руки, правая рука (доля, нота MIDI). Затакт возвращается в коде.
score = [
    (38, (53, 60, 64), [(0,69), (.58,74), (1.55,72), (2.12,69)]),  # Dm9
    (34, (53, 57, 62), [(0,65), (1,69), (1.58,72), (2,74)]),       # Bbmaj7
    (33, (53, 60, 64), [(0,72), (1,69), (1.57,67), (2.1,69)]),     # Fmaj9/A
    (43, (53, 58, 62), [(.86,57), (1.54,62), (2.16,60)]),         # Gm9, ответ на октаву ниже
    (41, (57, 60, 65), [(0,57), (1.15,53), (2,52), (2.57,50)]),
    (40, (55, 60),     [(0,55), (.62,64)]),                        # скала
    (33, (55, 60),     [(.49,64), (2.12,67)]),
    (34, (53, 57, 62), [(0,69), (1.57,65), (2.2,62)]),             # плуг
    (43, (58, 65),     [(0,69), (.61,67), (1.54,62), (2.56,65)]),
    (33, (53, 60, 64), [(0,69), (1,74), (1.56,77), (2.08,81)]),    # прыжок
    (43, (52, 57, 62), [(0,79), (.52,76), (1,72), (2.53,69)]),
    (34, (53, 57, 62), [(0,65), (1.13,72), (2,69)]),               # луна
    (33, (55, 62),     [(0,70), (1,69), (1.54,67), (2,64)]),       # A7sus → A7
    (38, (53, 59, 64), [(0,69), (.58,74), (1.55,76), (2,74)]),     # Dm6/9
]
for bar, (root, chord, melody) in enumerate(score, -1):
    start = first + bar*3*beat if bar >= 0 else drop + .11
    q = (first-start)/3 if bar < 0 else beat
    sparse = bar in (4, 5)
    note(start, root, q*1.72, .66 if sparse else .83, kind="bass")
    for j, key in enumerate(chord):
        note(start + .018*j + .008, key, q*(2.85 if bar == 12 else 1.74),
             .27 if sparse else .32, -.38 + .29*j)
    for j, (pos, pitch) in enumerate(melody):
        following = melody[j+1][0] if j+1 < len(melody) else (4 if bar == 12 else 3)
        note(start + q*pos + .016, pitch, q*(following-pos)*.89,
             (.78, .68, .64, .72)[j], .18 if bar not in (2, 3) else -.13)
    if 0 <= bar < 10 and not sparse:
        for pos, velocity in ((.05, .048), (1.01, .088), (1.6, .033), (2.03, .061)):
            t = timebase(.29)
            brush = noise(len(t), 14) * np.minimum(1, t/.024) * np.exp(-15*t)
            if bar in (6, 7):
                brush += 2.1*np.sin(tau*(127*t - 46*t*t))*np.minimum(1, t/.006)*np.exp(-24*t)
            add(start + q*pos, brush, velocity, -.28)
    if bar in (0, 1, 3, 6, 7, 9):
        note(start + q*2.08, root + 7, .38, .44, kind="bass")

note(land, 36, .69, .74, kind="bass")
note(end - 1.95*beat, 61, beat*1.85, .3, -.22)
moon = intro + lines[11]["words"][1]["start"]
silver = intro + lines[12]["words"][-1]["start"]
for at, pitch, level, pan in [(moon, 86, .28, -.41), (moon+beat, 81, .21, .35),
                              (silver, 88, .24, .38), (end+.58*beat, 86, .17, -.34)]:
    note(at, pitch, 1.78, level, pan, "bell")

dry = track.copy()
for delay, gain in [(.024,.095), (.057,.074), (.093,.06), (.163,.044), (.36,.065), (.54,.033)]:
    d = round(sr * delay)
    track[d:] += dry[:-d, ::-1] * gain

# Дорожка пластинки: оборот за 1.8 с, редкие пылинки, касание и подъём иглы.
surface = np.interp(clock, [drop, drop+frame, lift+frame, lift+.09], [0, 1, 1, 0])
for ch in range(2):
    track[:, ch] += .008 * noise(len(clock), 19) * (1+.3*np.sin(tau*clock/1.8)) * surface
for at in rng.uniform(drop+.05, lift, round(total*2)):
    t = timebase(.009)
    add(at, noise(len(t), 11)*np.exp(-610*t), rng.uniform(.02, .10), rng.uniform(-.45, .45))


def impact(at, freq, level):
    # Максимум импульса через кадр после контакта.
    t = timebase(.24) - frame
    env = np.exp(np.minimum(300*t, -28*t))
    add(at, np.cos(tau*freq*(t-.95*t*t))*env, level)
    add(at, np.cos(tau*freq*5.2*t)*env**4, level*.36, -.16)


impact(drop, 144, .84)
impact(land, 96, .91)
impact(lift, 230, .46)
swirl = intro + lines[2]["words"][1]["start"]
for at, length, volume, width in [(swirl, .86, .12, 42), (leap, .42, .32, 86), (land, .34, .12, 25)]:
    t = timebase(length)
    env = np.minimum(t/frame, 1) * np.exp(-4*np.maximum(t-frame, 0)/length)
    # Совмещаем с кадром реальный максимум шороха, а не только огибающей.
    n = round(sr * frame)
    rustle = noise(len(t) + 2*n, width)
    offset = np.argmax(np.abs(rustle[n:3*n]))
    add(at, rustle[offset:offset+len(t)]*env, volume, .45*np.sin(tau*t/length))

# Титры звучат свободнее, к первой строке уже достигнут уровень под голосом.
track *= np.interp(clock, [0, drop, max(drop, intro-.4), intro, end, end+.24, total-.81, total-1/sr],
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
assert -20 <= measured - voice <= -18, "Проверь уровень музыки"
print(f"{total:.3f} с, {60/beat:.2f} BPM, 3/4; голос {voice:.1f}, фон {measured:.1f} LUFS ({measured-voice:.1f} дБ)")
print(f"Пики шумов: игла {drop+frame:.3f}, взлёт {leap+frame:.3f}, касание {land+frame:.3f}, подъём {lift+frame:.3f} с")
