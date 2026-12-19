"""Снежинка и песчинка. python3 make_music.py --intro 3 --outro 3.48"""
import argparse
import json
import wave
from pathlib import Path

import numpy as np

here = Path(__file__).resolve().parent
parser = argparse.ArgumentParser(description=__doc__)
parser.add_argument("--intro", type=float, default=3)
parser.add_argument("--outro", type=float, default=3.48)
args = parser.parse_args()
if min(args.intro, args.outro) <= 0:
    parser.error("Длительности титров должны быть положительными")

timing = json.loads((here.parent / "timings.json").read_text(encoding="utf-8"))
lines = timing["lines"]
intro = args.intro
end = intro + timing["voiceDuration"]
duration = end + args.outro
dream = intro + lines[4]["start"]
pause = intro + lines[3]["end"]
sr = 48000
time = np.arange(round(duration * sr)) / sr
mix = np.zeros((len(time), 2))


def note(start, midi, length, gain, pan, sound):
    i = round(start * sr)
    t = np.arange(min(round(length * sr), len(time) - i)) / sr
    phase = 2 * np.pi * 440 * 2 ** ((midi - 69) / 12) * t
    x = np.sin(phase)
    if sound == "ice":
        x += .36 * np.exp(-9*t) * np.sin(3.01 * phase)
        attack, decay = .006, 5
    else:
        # Мягкий треугольник; у пальмы слышнее октава и тише верхние гармоники.
        x -= np.sin(3*phase) / 9 - np.sin(5*phase) / 25
        if sound == "sand":
            x += .28 * np.exp(-2*t) * np.sin(2*phase)
        elif sound == "snow":
            x += .21 * np.exp(-4*t) * np.sin(3*phase)
        attack, decay = (.21, .22) if sound == "pad" else (.022, 1.8)
    env = (1 - np.exp(-t/attack)) * np.exp(-decay*t)
    env *= np.minimum(1, (length-t) / min(length/2, .54)) ** 2
    mix[i:i+len(t)] += (gain * x * env)[:, None] * np.sqrt([1-pan, 1+pan])


# Такт 6/8. Первая строка — звезда, последняя — встреча обоих тембров.
# Бас, два голоса, мелодия (доля, MIDI).
score = [
    (38, 57, 65, [(0,69), (1,74), (3,72), (4.5,69)]),
    (38, 57, 64, [(0,65), (2,69), (3,74), (5,72)]),
    (34, 53, 62, [(0,69), (3,65), (4,64), (5,62)]),
    (33, 53, 60, [(0,60), (1,65), (3,69), (4.5,67)]),
    (31, 53, 58, [(0,62), (2,65), (3,69), (5,67)]),
    (36, 55, 64, [(0,64), (1,62), (2,60)]),
    (41, 57, 64, [(0,69), (1,74), (3,72), (4,67), (5,69)]),
    (40, 55, 60, [(0,67), (1,72), (2,74), (3,76), (5,72)]),
    (38, 53, 60, [(0,69), (2,65), (3,64), (4.5,62)]),
    (34, 53, 62, [(0,65), (1,69), (3,72), (5,69)]),
    (38, 57, 65, [(0,69), (1,74), (2,77), (2.5,76), (3,74)]),
]
bars = [0, *np.linspace(intro, dream, 6), *np.linspace(dream, end, 5)[1:], duration]
for n, (bass, mid, top, melody) in enumerate(score):
    start = bars[n]
    beat = (bars[n+1] - start) / 6
    note(start, bass, 6*beat + .64, .48, 0, "pad")
    note(start + .14*beat, mid, 6*beat + .5, .29, -.44, "pad")
    note(start + .36*beat, top, 6*beat + .4, .24, .45, "pad")
    for pos, pitch in melody:
        at = start + pos * beat
        warm = n >= 6
        note(at, pitch, 3*beat, .95, .18 if warm else -.18, "sand" if warm else "snow")
        if n in (0, 10) or (pos == 3 and not warm):
            note(at + .028, pitch + 12, 1.2, .22, -.46 if warm else .46, "ice")
        if n == 10:
            note(at + .052, pitch - 12, 3*beat, .46, -.36, "snow")

# Перелив движется слева направо за снежинкой, в паузе между строфами.
frame = 1 / 30
for j, pitch in enumerate((72, 76, 79, 81, 84, 88, 91)):
    at = pause + (dream - pause) * (.07 + j * .112)
    note(at + frame - .02, pitch, 1.12, .48 - .025*j, -.66 + .22*j, "ice")

# Тихие отражения от скал.
dry = mix.copy()
for delay, gain in ((.092, .15), (.231, .12), (.462, .07), (.701, .04)):
    k = round(delay * sr)
    mix[k:] += dry[:-k, ::-1] * gain

# Два порыва: первое раскрытие хребтов и «снегом сыпучим».
rng = np.random.default_rng(1841)
for line, word in ((0, 1), (2, 5)):
    peak = intro + lines[line]["words"][word]["start"] + frame
    gust = np.exp(-((time - peak) / 1.08)**2)
    for channel in range(2):
        knots = np.arange(0, duration + .01, 1/2400)
        noise = np.interp(time, knots, rng.standard_normal(len(knots)))
        mix[:, channel] += .065 * gust * (noise - np.roll(noise, 36))

# Уровни до мастеринга. Плавно опускаем тему к первому слову.
gain = np.interp(time, [0, intro*.07, intro*.65, intro, pause, pause+.35*(dream-pause),
                        dream, end, end+.20*args.outro, end+.59*args.outro, duration],
                 [0, 4.4, 4.4, 1, 1, 1.5, 1, 1, 4.8, 4.8, 0])
mix *= (.00535 * gain)[:, None]
assert np.max(np.abs(mix)) < 1 and np.max(np.abs(mix[[0, -1]])) < 1/32768
with wave.open(str(here / "music.wav"), "wb") as wav:
    wav.setparams((2, 2, sr, len(time), "NONE", "not compressed"))
    wav.writeframes(np.rint(mix * 32767).astype("<i2").tobytes())
print(f"music.wav: {len(time)/sr:.3f} с, {sr} Гц, стерео PCM16")
