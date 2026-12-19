"""Горные вершины… — На хвосте кометы. Из папки стиха: python3 music/make_music.py 3.20 4.12"""
import argparse
import json
import wave
from pathlib import Path

import numpy as np


parser = argparse.ArgumentParser(description=__doc__)
parser.add_argument("intro", type=float, help="вступление, с")
parser.add_argument("outro", type=float, help="финал, с")
args = parser.parse_args()
intro, outro = args.intro, args.outro
if not (0 <= intro < np.inf and 0 <= outro < np.inf):
    parser.error("Нужны неотрицательные длительности в секундах")

folder = Path(__file__).resolve().parent
timings = json.loads((folder.parent / "timings.json").read_text(encoding="utf-8"))
lines = timings["lines"]
start = [intro + line["start"] for line in lines]
end = [intro + line["end"] for line in lines]
mist = intro + lines[3]["words"][-1]["start"]
dew = intro + lines[7]["words"][-1]["start"]
coda = intro + timings["voiceDuration"]
duration = coda + outro

SR = 48000
beat = 60 / 75
frame = 1 / 30
tau = 2 * np.pi
rng = np.random.default_rng(1802)
time = np.arange(round(SR * duration)) / SR
mix = np.zeros((len(time), 2))


def put(at, sound, pan):
    i = round(at * SR)
    a, b = max(0, -i), min(len(sound), len(mix) - i)
    if a < b:
        pan = np.atleast_1d(pan)
        stereo = sound * np.sqrt(np.array([1 - pan, 1 + pan]) / 2)
        mix[i + a:i + b] += stereo[:, a:b].T


def noise(n, center, width):
    hz = np.fft.rfftfreq(n, 1 / SR)
    band = np.exp(-0.5 * ((hz - center) / width)**2) * np.minimum(1, hz / 200)
    y = np.fft.irfft(np.fft.rfft(rng.standard_normal(n)) * band, n)
    return y / y.std()


def key(at, midi, level, glass=False):
    f = 440 * 2**((midi - 69) / 12)
    decay = 0.47 if glass else 0.95 * (330 / f)**0.4
    t = np.arange(round(SR * 6 * decay)) / SR
    phase = tau * f * t
    if glass:
        modes = [(1, 1), (2.99, .17), (5.82, .05)]
        y = 0
    else:
        # Расстройка струн хора, растяжение обертонов и мягкое касание молоточка.
        modes = enumerate([1, .53, .28, .14, .09, .055, .029, .016], 1)
        y = .045 * noise(len(t), 690, 480) * np.exp(-t / .022)
    for k, weight in modes:
        p = phase * k
        if not glass:
            p = p * np.sqrt(1 + .00021 * (k*k - 1)) + .15 * k * (1 - np.exp(-t / .02))
        unison = 1 if glass else .68 + .32 * np.cos(.0011 * p)
        tone = np.sin(p + .41 * k) * unison / (1 + (k * f / 1900)**3)
        y += weight * tone * np.exp(-t * (1 + .31 * (k - 1)) / decay)
    y *= (1 - np.exp(-t / .004)) * (.72 + .28 * np.exp(-t / .095))
    y *= np.clip((t[-1] - t) / .12, 0, 1)
    put(at, level * y, -.34 if glass else (midi - 64) / 55)


# Фа♯ — ми — ре: над си минором на взлёте, над ре мажором при возвращении.
def arc(at, pulse, bass):
    for delay, note, gain in [(0, 66, 1.03), (1, 76, .96), (2, 74, 1.08)]:
        key(at + pulse * delay, note, gain)
    for delay, note, gain in zip([.03, .48, 1.52, 2.06], bass, [.57, .35, .29, .41]):
        key(at + pulse * delay, note, gain)
    key(at + .09 * pulse, 78, .14, True)
    key(at + 2.12 * pulse, 86, .13, True)


if intro:
    arc(.12 * intro / 3.20, beat * intro / 3.20, [47, 54, 57, 62])

# Агогика по дыханию чтеца; после «листы…» остаётся одна педаль.
for when, midi, gain in [
    (start[0] - .10, 43, .52), (start[0], 71, .91), (start[0] + .39, 50, .36),
    (end[0] + .08, 69, .74), (start[1] + .26, 66, .59), (start[1] + .97, 62, .43),
    (end[1] + .19, 50, .56), (end[1] + .23, 69, .88), (end[1] + .60, 54, .38),
    (start[2] + .24, 74, .82), (end[2] + .09, 76, .77),
    (start[3] + .18, 57, .39), (start[3] + .22, 73, .64),
    (end[3] + .08, 52, .56), (end[3] + .12, 71, .85), (end[3] + .51, 55, .35),
    (start[4] + .39, 67, .81), (end[4] + .08, 66, .62),
    (start[5] + .30, 52, .28), (start[5] + .34, 69, .58),
]:
    key(when, midi, gain)
key(end[0] + .17, 81, .17, True)
key(start[2] + .35, 86, .20, True)
key(end[2] + .15, 88, .16, True)
key(end[4] + .13, 78, .13, True)

if outro:
    # Вторая нота совпадает с раскрытием панорамы (18,30).
    arc(coda + .22 * outro / 4.12, beat * outro / 4.12, [50, 57, 62, 66])

# Низкая ре-ля: три смычка с независимым дыханием.
for f, level, pan in [(73.416, .20, 0), (110, .115, -.32), (146.91, .095, .41)]:
    p = tau * f * time + .19 * np.sin(tau * .37 * time + f) + .038 * np.sin(tau * 4.3 * time + f)
    bow = .82 + .18 * np.sin(tau * .23 * time + f)
    string = sum(np.sin(k * p + k) / k**1.45 for k in range(1, 8))
    put(0, level * bow * string * (1 - np.exp(-time / .58)), pan)

db = np.interp(time, [0, intro * .62, intro, end[5] - .25, end[5] + .45, dew - .22,
                      coda, coda + .20 * outro / 4.12, coda + 1.02 * outro / 4.12],
                     [8, 8, 0, 0, -5, -13, -13, 5, 8])
mix *= 10**(db[:, None] / 20)


# Только два пролёта. Максимум огибающей на кадр позже события.
def air(at, rise, fall, level, bright):
    t = np.arange(-round(SR * rise), round(SR * fall)) / SR
    u = (t + rise) / (rise + fall)
    low = noise(len(t), 430, 225)
    high = noise(len(t), 1480, 530)
    color = (1 - u) * low + u * high if bright else (1 - u) * high * .45 + u * low
    env = np.cos(.25 * tau * t / np.where(t < 0, rise, fall))**2
    put(at + frame - rise, level * color * env, u - .45)


if intro:
    air(.12 * intro / 3.20, .14, .71, .48, True)
air(mist, .36, .59, .18, False)

# Одно касание росы: без молоточка, максимум на 16,938 с.
t = np.arange(round(1.7 * SR)) / SR - frame
glass = np.cos(tau * 880 * t) + .085 * np.cos(tau * 880 * 2.71 * t)
put(dew, .066 * glass * np.where(t < 0, np.cos(.25 * tau * t / frame)**2, np.exp(-t / .33)), .08)

# Разные отражения по берегам, общий источник для естественного стерео.
dry = mix.mean(axis=1)
t = np.arange(2 * SR) / SR
size = 1 << (len(dry) + len(t) - 2).bit_length()
source = np.fft.rfft(dry, size)
for channel in range(2):
    ir = rng.standard_normal(len(t)) * np.exp(-t / .36) * np.clip((t - .028) / .05, 0, 1)
    ir *= .41 / np.sqrt(np.sum(ir**2))
    ir[round(SR * (.049 + .016 * channel))] += .14
    mix[:, channel] += np.fft.irfft(source * np.fft.rfft(ir, size), size)[:len(dry)]

fade = np.clip(np.minimum(time / .07, (duration - time) / min(1.55, outro or .12)), 0, 1)
mix *= .0202 * np.sin(.25 * tau * fade[:, None])**2
assert 0 < np.abs(mix).max() < 1 and mix.shape == (round(duration * SR), 2)
with wave.open(str(folder / "music.wav"), "wb") as wav:
    wav.setparams((2, 2, SR, 0, "NONE", "not compressed"))
    wav.writeframes(np.rint(mix * 32767).astype("<i2").tobytes())
print(f"music.wav · {duration:.3f} с · {len(mix)} отсчётов · 48 кГц · 16 бит · стерео")
