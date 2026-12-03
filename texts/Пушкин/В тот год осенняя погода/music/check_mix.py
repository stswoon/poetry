#!/usr/bin/env python3
"""Проверка микса «В тот год осенняя погода…», независимо от make_music.py.

Смешивает ../voice.mp3 (со сдвигом на вступление, моно в оба канала) и music.wav как ролик (обе дорожки с громкостью 1)
и меряет: формат и длину music.wav (= вступление + голос + финал); подложку (музыка + шумы) под каждой строкой — RMS,
дБ к голосу этой строки, и окна 0,4 с внутри строки (мин…макс); то же без окон шумов из sfx.json; вступление, паузы
между строками и финал к среднему голосу; пики и клиппинг; громкость смеси (ffmpeg ebur128) и пробный мастер −14 LUFS.
Запуск: python3 check_mix.py [--v0 3.2] [--mix путь.wav]
"""
import argparse
import json
import os
import re
import subprocess
import tempfile
import wave

import numpy as np

HERE = os.path.dirname(os.path.abspath(__file__))
POEM = os.path.dirname(HERE)
TM = json.load(open(os.path.join(POEM, "timings.json"), encoding="utf-8"))
SX = json.load(open(os.path.join(HERE, "sfx.json"), encoding="utf-8"))
ap = argparse.ArgumentParser()
ap.add_argument("--v0", "--intro", dest="v0", type=float, default=SX["v0"])
ap.add_argument("--mix", default=os.path.join(tempfile.gettempdir(), "pushkin_v_tot_god_mix.wav"))
a = ap.parse_args()
V0 = a.v0

with wave.open(os.path.join(HERE, "music.wav")) as w:
    SR = w.getframerate()
    ok = SR == 48000 and w.getnchannels() == 2 and w.getsampwidth() == 2
    M = np.frombuffer(w.readframes(w.getnframes()), "<i2").reshape(-1, 2).T / 32768.0
print(f"формат: {SR} Гц, {M.shape[0]} кан., 16 бит — {'OK' if ok else 'НЕ 48k/16/стерео'}")
N = M.shape[1]
total = N / SR
want = round(V0 + TM["voiceDuration"] + SX["outro"], 3)
print(f"длина music.wav: {total:.3f} с (ожидается {want:.3f}) — {'OK' if abs(total - want) < 0.002 else 'НЕ СОВПАДАЕТ'}")
raw = subprocess.run(["ffmpeg", "-v", "error", "-i", os.path.join(POEM, TM["voice"]), "-f", "f32le", "-ac", "1",
                      "-ar", str(SR), "-"], capture_output=True, check=True).stdout
v = np.frombuffer(raw, np.float32).astype(float)
V = np.zeros(N)
i0 = int(round(V0 * SR))
V[i0:i0 + len(v)] = v[: N - i0]
m = 0.5 * (M[0] + M[1])
sl = lambda s, e: slice(max(0, int(s * SR)), min(N, int(e * SR)))
rms = lambda x: np.sqrt(np.mean(x ** 2) + 1e-20)
dB = lambda x: 20 * np.log10(x)
lines = [(V0 + l["start"], V0 + l["end"]) for l in TM["lines"]]
vmean = rms(np.concatenate([V[sl(s, e)] for s, e in lines]))
mask = np.ones(N, bool)
for s in SX["sfx"]:
    mask[sl(s["start"], s["end"])] = False

print(f"голос: средний RMS по строкам {dB(vmean):.1f} dBFS")
print("строка  музыка+шумы  без_окон_шумов  окна0.4с(мин..макс)")
allv = []
for i, (s, e) in enumerate(lines, 1):
    seg, vl = m[sl(s, e)], rms(V[sl(s, e)])
    mk = mask[sl(s, e)]
    clean = f"{dB(rms(seg[mk]) / vl):6.1f}" if mk.sum() > 0.3 * SR else "   —  "
    wins = []
    for t in np.arange(s, e - 0.4 + 1e-6, 0.2):
        vw = rms(V[sl(t, t + 0.4)])
        if vw > vl * 0.3:
            wins.append(dB(rms(m[sl(t, t + 0.4)]) / vw))
    lv = dB(rms(seg) / vl)
    allv.append(lv)
    print(f"  L{i:<2}    {lv:6.1f}        {clean}        {min(wins):6.1f} .. {max(wins):5.1f}")
print(f"строки: от {min(allv):.1f} до {max(allv):.1f} дБ к голосу — "
      f"{'OK (18–20 дБ тише)' if -20.05 <= min(allv) and max(allv) <= -17.95 else 'ВНЕ 18–20 дБ'}")
print(f"вступление 0.15–{lines[0][0] - 0.35:.2f}: {dB(rms(m[sl(0.15, lines[0][0] - 0.35)]) / vmean):.1f} дБ к ср. голосу")
for i in range(len(lines) - 1):
    g0, g1 = lines[i][1] + 0.12, lines[i + 1][0] - 0.12
    if g1 - g0 > 0.15:
        print(f"пауза L{i + 1}/L{i + 2} ({g1 - g0 + 0.24:.2f} с): {dB(rms(m[sl(g0, g1)]) / vmean):.1f} дБ")
fw = SX["windows"]["fin"]
print(f"финал {fw[0]:.2f}–{fw[1]:.2f}: {dB(rms(m[sl(*fw)]) / vmean):.1f} дБ; "
      f"затухание: последние 0,5 с {dB(rms(m[-int(0.5 * SR):]) / vmean):.1f} дБ, последний отсчёт {np.abs(M[:, -1]).max():.5f}")
mix = M + V
print(f"пики: музыка {dB(np.abs(M).max()):.1f} dBFS, голос {dB(np.abs(V).max()):.1f}, смесь {dB(np.abs(mix).max()):.1f};"
      f" клиппинг music.wav: {'есть' if np.abs(M).max() >= 0.999 else 'нет'}, смеси: {'есть' if np.abs(mix).max() >= 1 else 'нет'}")
print(f"постоянная составляющая: {M.mean(axis=1).round(6).tolist()}")
with wave.open(a.mix, "wb") as w:
    w.setnchannels(2)
    w.setsampwidth(2)
    w.setframerate(SR)
    w.writeframes((np.clip(mix, -1, 1) * 32767).round().astype("<i2").T.copy().tobytes())


def loud(path, extra=""):
    r = subprocess.run(["ffmpeg", "-nostats", "-i", path, "-af", extra + "ebur128=peak=true", "-f", "null", "-"],
                       capture_output=True, text=True).stderr
    I = float(re.findall(r"I:\s+(-?[\d.]+) LUFS", r)[-1])
    tp = float(re.findall(r"Peak:\s+(-?[\d.]+) dBFS", r)[-1])
    return I, tp


I, tp = loud(a.mix)
I2, tp2 = loud(a.mix, f"volume={-14 - I:.2f}dB,alimiter=limit=0.89:level=false,")
print(f"смесь: {I:.1f} LUFS, TP {tp:.1f} dBTP; пробный мастер: {I2:.1f} LUFS, TP {tp2:.1f} dBTP")
print(f"(смесь записана в {a.mix})")
