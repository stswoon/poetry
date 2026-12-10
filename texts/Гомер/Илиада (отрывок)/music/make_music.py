#!/usr/bin/env python3
"""Музыка и шумы к «Илиаде» (отрывок, песнь XXII, пер. В. Вересаева), стиль «Аниме-чиби».

Своя музыка, синтез на numpy: аниме-эпик в ре миноре. Тайко и обод, бас восьмыми, остинато струнных
шестнадцатыми, медь (тема погони), флейта, арфа, хор-пэд, колокольчики. Мелодия и гармония свои.

  0 … L1        титр: удар тайко и медный аккорд Dm, тарелка-подъём к голосу;
  строки 1–3    подход Ахилла: гул D, тайко «шагами» по 70 уд/мин; на «Эниалий» — низкая медь и удар;
  строки 4–5    сияние: струнные арпеджио восьмыми, колокольчики; «костёр» — удар; «солнца» — медь в мажоре;
  строки 6–7    страх Гектора: тремоло низких струнных, сердце стучит;
  flee … flash0 погоня 140 уд/мин: | Dm | B♭ | C | A |, тайко, обод, бас, остинато; тема меди
                (в вставке «сокол и голубка» — флейта октавой выше); у холодного ключа — колокольчики-льдинки;
  флешбэк       арфа и флейта, | F | C | Dm | B♭ | 80 уд/мин; на «ахейцы» — низкий тревожный гул;
  погоня 2      то же ярче (медь чаще, струнные выше), удары на «сильнейший»;
  скачки        галоп (триоли тайко), фанфара на «треножник»;
  круги         дробь с ускорением и подъём, удары на 1-2-3;
  боги, финал   хор B♭ → D, колокольчики, арфа; финальный удар и аккорд D.

Громкость (K-взвешенный RMS, как в EBU R128): музыка под каждой строкой на LINE_DB (−19) к голосу строки;
сайдчейн: вся музыка ещё −2 дБ, медь, флейта и колокольчики −6 дБ, пока звучит голос; в паузах между строками
музыка не громче соседних строк. Вступление и финал −8 дБ к среднему голосу. Fade-in 0,2 с, fade-out 1,6 с.
Шумы — только с причиной в кадре, синтез кодом, громкость (окно 100 мс, K-взвешенно) к голосу строки −14…−19 дБ.
music.wav кладётся рядом с голосом с громкостью 1, поэтому уровни уже выставлены относительно voice.mp3.

Запуск: python3 make_music.py [--v0 3.2] [--outro 5.6] [--check]
Читает events.json (пишет video/build.py), ../timings.json и ../voice.mp3. Пишет music.wav и sfx.json.
"""
import argparse
import json
import os
import re
import subprocess
import sys
import tempfile
import wave

import numpy as np

HERE = os.path.dirname(os.path.abspath(__file__))
POEM = os.path.dirname(HERE)
SR = 44100
LAG = 1 / 30
LINE_DB, INTRO_DB, FIN_DB = -19.0, -8.0, -8.0
LEAD_DUCK_DB, ALL_DUCK_DB = -6.0, -2.0
FADE_IN, FADE_OUT = 0.2, 1.6

ap = argparse.ArgumentParser()
ap.add_argument("--v0", type=float)
ap.add_argument("--outro", type=float)
ap.add_argument("--check", action="store_true")
args = ap.parse_args()
EV = json.load(open(os.path.join(HERE, "events.json"), encoding="utf-8"))
TM = json.load(open(os.path.join(POEM, "timings.json"), encoding="utf-8"))
V0_EV = float(EV["V0"])
V0 = args.v0 if args.v0 is not None else V0_EV
OUTRO = args.outro if args.outro is not None else float(EV["OUTRO"])
DV = V0 - V0_EV
TOTAL = round(V0 + float(TM["voiceDuration"]) + OUTRO, 3)
N = int(round(TOTAL * SR))
LINES = [(V0 + float(l["start"]), V0 + float(l["end"])) for l in TM["lines"]]
NL = len(LINES)
assert NL == 36, NL
K = {k: float(v) + (DV if float(v) >= V0_EV - 1e-6 else 0.0) for k, v in EV.items()
     if isinstance(v, (int, float)) and k not in ("V0", "OUTRO", "total")}
L = lambda n: LINES[n - 1][0]
E = lambda n: LINES[n - 1][1]

RNG = np.random.default_rng(22)
db = lambda x: 10 ** (x / 20)
dB = lambda x: 20 * np.log10(max(float(x), 1e-12))
tt = lambda n: np.arange(n) / SR
rms = lambda x: float(np.sqrt(np.mean(np.square(x)) + 1e-20))
sl = lambda a, b: slice(max(0, int(round(a * SR))), min(N, int(round(b * SR))))
mono = lambda x: 0.5 * (x[0] + x[1]) if x.ndim == 2 else x
tN = tt(N)
PC = {"C": 0, "D": 2, "E": 4, "F": 5, "G": 7, "A": 9, "B": 11}


def midi(s):
    if not isinstance(s, str):
        return float(s)
    m = re.fullmatch(r"([A-G])([#b]*)(-?\d)", s)
    return 12 * (int(m[3]) + 1) + PC[m[1]] + m[2].count("#") - m[2].count("b")


hz = lambda m: 440.0 * 2 ** ((midi(m) - 69) / 12)


def eq(x, H, pad=4096):
    n = x.shape[-1]
    m = 1 << (n + pad - 1).bit_length()
    fr = np.fft.rfftfreq(m, 1 / SR)
    fr[0] = 1.0
    return np.fft.irfft(np.fft.rfft(x, m, axis=-1) * H(fr), m, axis=-1)[..., :n]


lp = lambda fc, o=2: (lambda f: 1 / np.sqrt(1 + (f / fc) ** (2 * o)))
hp = lambda fc, o=2: (lambda f: 1 / np.sqrt(1 + (fc / f) ** (2 * o)))
bp = lambda fc, w: (lambda f: np.exp(-0.5 * (np.log2(f / fc) / w) ** 2))
KSH = db(4.0)
kweight = lambda x: eq(x, lambda f: np.sqrt((1 + KSH ** 2 * (f / 1500) ** 2) / (1 + (f / 1500) ** 2)) / np.sqrt(1 + (38 / f) ** 4))


def stereo(x, pan=0.0):
    a = np.pi / 4 * (pan + 1)
    return np.vstack([x * np.cos(a), x * np.sin(a)]) * np.sqrt(2)


def put(dst, t, x, pan=0.0, g=1.0):
    if x.ndim == 1:
        x = stereo(x, pan)
    i0 = int(round(t * SR))
    j0, j1 = max(i0, 0), min(i0 + x.shape[1], dst.shape[1])
    if j1 > j0:
        dst[:, j0:j1] += g * x[:, j0 - i0:j1 - i0]


def env(n, a, dur, rel, dec=0.0):
    t = tt(n)
    e = np.clip(t / max(a, 1e-4), 0, 1)
    if dec > 0:
        e *= np.exp(-t * dec)
    k = int(dur * SR)
    if k < n:
        e[k:] *= np.clip(1 - np.arange(n - k) / max(1, rel * SR), 0, 1) ** 2
    return e


def saw(f, n, roll=1.0, cents=0.0, fmax=7000):
    f = f * 2 ** (cents / 1200)
    kk = np.arange(1, max(2, int(fmax / f)) + 1)[:, None]
    ph = RNG.uniform(0, 2 * np.pi)
    return np.sum(np.sin(2 * np.pi * f * kk * tt(n)[None, :] + ph * kk) / kk ** roll, axis=0)


# ---------- инструменты ----------
def strings(m, vel, dur, a=0.012, roll=1.25):
    n = int((dur + 0.25) * SR)
    f = hz(m)
    x = 0.5 * (saw(f, n, roll, -7) + saw(f, n, roll, 7))
    return x * env(n, a, dur, 0.2) * vel * 0.22


def tremolo(m, vel, dur):
    n = int((dur + 0.3) * SR)
    x = strings(m, 1.0, dur, a=0.15)
    return x * (0.6 + 0.4 * np.sin(2 * np.pi * 13 * tt(len(x)))) * vel


def bass(m, vel, dur):
    n = int((dur + 0.12) * SR)
    f = hz(m)
    x = 0.6 * saw(f, n, 1.6, 0, 2500) + 0.8 * np.sin(2 * np.pi * f * tt(n))
    return x * env(n, 0.006, dur, 0.08, 1.5) * vel * 0.35


def pad(ms, vel, dur, a=0.5, roll=1.7, fmax=3000):
    n = int((dur + 1.0) * SR)
    x = sum(saw(hz(m), n, roll, c, fmax) for m in ms for c in (-9, 0, 9))
    lfo = 1 + 0.08 * np.sin(2 * np.pi * 0.3 * tt(n))
    return x * env(n, a, dur, 0.9) * lfo * vel * 0.05


def choir(ms, vel, dur):
    x = pad(ms, vel, dur, a=0.6, roll=1.3, fmax=5000)
    return eq(x, lambda f: 0.25 + bp(700, 0.5)(f) + 0.8 * bp(1150, 0.4)(f) + 0.3 * bp(2600, 0.4)(f)) * 0.9


def brass(m, vel, dur):
    n = int((dur + 0.25) * SR)
    f = hz(m)
    t = tt(n)
    kk = np.arange(1, max(2, int(6000 / f)) + 1)[:, None]
    br = 2 + 10 * np.clip(t / 0.08, 0, 1)[None, :] * (0.6 + 0.4 * vel)
    x = np.sum(np.sin(2 * np.pi * f * (1 + 0.003 * np.sin(2 * np.pi * 5 * t)) * kk * t) / kk * np.exp(-kk / br), axis=0)
    return x * env(n, 0.03, dur, 0.18) * vel * 0.32


def flute(m, vel, dur):
    n = int((dur + 0.2) * SR)
    f = hz(m)
    t = tt(n)
    vib = 1 + 0.006 * np.sin(2 * np.pi * 5.2 * t) * np.clip((t - 0.15) / 0.3, 0, 1)
    ph = 2 * np.pi * np.cumsum(f * vib) / SR
    br = np.convolve(RNG.standard_normal(n), np.ones(6) / 6, mode="same") * 0.05
    return (np.sin(ph) + 0.12 * np.sin(2 * ph) + br) * env(n, 0.06, dur, 0.15) * vel * 0.3


def harp(m, vel, dec=1.0):
    n = int(2.2 * dec * SR)
    f = hz(m)
    t = tt(n)
    x = sum(np.sin(2 * np.pi * f * k * t) / k ** 1.8 * np.exp(-t * (1.6 + 0.9 * k) / dec) for k in range(1, 9))
    return x * np.clip(t / 0.002, 0, 1) * vel * 0.4


def bell(m, vel, dec=1.0):
    n = int(2.5 * dec * SR)
    f = hz(m)
    t = tt(n)
    x = sum(a * np.sin(2 * np.pi * f * r * t) * np.exp(-t * d / dec) for r, a, d in ((1, 1, 2.2), (2, .45, 3), (2.76, .35, 4), (5.4, .2, 7)))
    return x * np.clip(t / 0.001, 0, 1) * vel * 0.25


def taiko(vel, f0=62, dec=6.0):
    n = int(0.9 * SR)
    t = tt(n)
    ph = 2 * np.pi * np.cumsum(f0 * (1 + 1.4 * np.exp(-t * 28))) / SR
    body = np.sin(ph) * np.exp(-t * dec)
    hit = np.convolve(RNG.standard_normal(n), np.ones(12) / 12, mode="same") * np.exp(-t * 45)
    return (body + 0.5 * hit) * vel * 0.9


def rim(vel):
    n = int(0.25 * SR)
    t = tt(n)
    nz = np.diff(RNG.standard_normal(n + 1)) * 0.5
    return (nz * np.exp(-t * 40) + 0.6 * np.sin(2 * np.pi * 340 * t) * np.exp(-t * 30)) * vel * 0.35


def cym(vel, dur=1.5, swell=False):
    n = int((dur + 0.1) * SR)
    t = tt(n)
    nz = np.diff(RNG.standard_normal(n + 1))
    e = (t / dur) ** 2 * (t < dur) if swell else np.exp(-t * 3 / dur)
    return nz * e * vel * 0.12


def riser(dur, vel):
    n = int(dur * SR)
    t = tt(n)
    nz = eq(RNG.standard_normal(n), lambda f: hp(800)(f) * lp(9000)(f))
    ph = 2 * np.pi * np.cumsum(200 * 2 ** (3 * t / dur)) / SR
    return (nz * 0.25 + 0.3 * np.sin(ph)) * (t / dur) ** 2.5 * vel


# ---------- ноты ----------
BUS_NAMES = ("bass", "str", "pad", "lead", "bell", "drums", "fx")
BUS = {k: np.zeros((2, N)) for k in BUS_NAMES}
BUS_G = {"bass": 1.0, "str": 0.8, "pad": 0.9, "lead": 0.9, "bell": 0.6, "drums": 1.0, "fx": 0.7}


def add(t, bus, x, pan=0.0, g=1.0):
    if t < -0.5 or t > TOTAL:
        return
    put(BUS[bus], t + RNG.uniform(-0.003, 0.003), x, pan, g)


CH = {"Dm": ("D", ["D4", "F4", "A4"]), "Bb": ("Bb", ["D4", "F4", "Bb4"]), "C": ("C", ["E4", "G4", "C5"]),
      "A": ("A", ["E4", "A4", "C#5"]), "F": ("F", ["F4", "A4", "C5"]), "D": ("D", ["D4", "F#4", "A4"]),
      "Gm": ("G", ["D4", "G4", "Bb4"])}
PROG = ["Dm", "Bb", "C", "A"]
THEME = [  # тема погони: (доля, нота, длительность в долях) по тактам PROG
    [(0, "D5", 1.5), (1.5, "E5", .5), (2, "F5", 1), (3, "E5", .5), (3.5, "D5", .5)],
    [(0, "D5", 1), (1, "C5", 1), (2, "Bb4", 2)],
    [(0, "C5", 1.5), (1.5, "D5", .5), (2, "E5", 1), (3, "G5", 1)],
    [(0, "A5", 2), (2, "G5", .5), (2.5, "F5", .5), (3, "E5", 1)],
]
TAIKO = [(0, 1.0), (0.75, 0.5), (1.5, 0.7), (2, 0.9), (2.75, 0.5), (3, 0.8), (3.5, 0.6)]


def tr(name, k):
    return name[:-1] + str(int(name[-1]) + k)


def chase(t0, t1, bpm=140, lead="brass", bright=0, hits=()):
    beat = 60 / bpm
    bar = 4 * beat
    nb = int((t1 - t0) / bar)
    for b in range(nb + 1):
        tb = t0 + b * bar
        ch = PROG[b % 4]
        root, tones = CH[ch]
        upto = min(4.0, (t1 - tb) / beat)
        if upto <= 0:
            break
        # бас восьмыми
        for i in range(int(upto * 2)):
            m = root + ("2" if i % 4 != 3 else "3")
            add(tb + i * beat / 2, "bass", bass(m, 0.9 if i % 2 == 0 else 0.7, beat / 2 * 0.85))
        # остинато шестнадцатыми
        seq = [tones[0], tones[2], tr(tones[0], 1), tones[2], tones[1], tones[2], tr(tones[0], 1), tones[2]]
        for i in range(int(upto * 4)):
            m = tr(seq[i % 8], bright)
            add(tb + i * beat / 4, "str", strings(m, 0.75 if i % 4 == 0 else 0.5, beat / 4 * 0.7), pan=-0.35 if i % 2 else 0.35)
        # тайко и обод
        for pos, v in TAIKO:
            if pos < upto:
                add(tb + pos * beat, "drums", taiko(v, 58 if pos in (0, 2) else 80), pan=0.1 * (pos - 2))
        for pos in (1, 3):
            if pos < upto:
                add(tb + pos * beat, "drums", rim(0.8), pan=0.2)
        # пэд
        add(tb, "pad", pad(tones, 0.6, min(upto, 4) * beat), pan=0)
        # тема: каждый второй цикл из 4 тактов
        if lead and (b // 4) % 2 == 0:
            for pos, m, d in THEME[b % 4]:
                if pos < upto:
                    if lead == "brass":
                        add(tb + pos * beat, "lead", brass(m, 0.85, d * beat * 0.92), pan=0.1)
                    else:
                        add(tb + pos * beat, "lead", flute(tr(m, 1), 0.9, d * beat * 0.92), pan=-0.1)
        if b % 4 == 0:
            add(tb, "drums", cym(0.8, 1.6), pan=0.3)
    for h in hits:
        add(h, "drums", taiko(1.3, 50, 4), pan=0)
        add(h, "drums", cym(1.0, 2.0), pan=-0.2)


# ---- 0 … L1: титр
add(K["title"], "drums", taiko(1.4, 50, 3.5))
add(K["title"], "drums", cym(1.0, 2.5))
for i, m in enumerate(["D3", "A3", "D4", "F4", "A4"]):
    add(K["title"], "lead", brass(m, 0.9, 2.2), pan=-0.3 + 0.15 * i)
add(L(1) - 1.6, "fx", riser(1.6, 0.5))
# ---- строки 1–3: подход
for i in range(int((K["glow"] - L(1)) / 0.857) + 1):
    t = L(1) + i * 0.857
    add(t, "drums", taiko(0.85 if i % 2 == 0 else 0.55, 55))
add(L(1), "pad", pad(["D3", "A3", "D4"], 0.8, K["enyal"] - L(1)))
add(K["enyal"] - 0.05, "drums", taiko(1.4, 45, 3))
for m in ("D2", "A2", "D3", "F3"):
    add(K["enyal"] - 0.05, "lead", brass(m, 0.8, 2.6), pan=0)
add(K["enyal"], "pad", pad(["D3", "F3", "A3", "C4"], 0.9, K["glow"] - K["enyal"]))
# ---- строки 4–5: сияние
beat = 60 / 140
for i in range(int((K["hector"] - K["glow"]) / (beat / 2))):
    t = K["glow"] + i * beat / 2
    ch = ["Dm", "Bb", "F", "C"][int((t - K["glow"]) / (4 * beat)) % 4]
    tones = CH[ch][1]
    m = [tones[0], tones[1], tones[2], tr(tones[0], 1)][i % 4]
    add(t, "str", strings(m, 0.55, beat / 2 * 0.8), pan=-0.3 if i % 2 else 0.3)
for i, ch in enumerate(["Dm", "Bb", "F", "C"] * 3):
    t = K["glow"] + i * 4 * beat
    if t < K["hector"]:
        add(t, "pad", pad(CH[ch][1], 0.7, min(4 * beat, K["hector"] - t)))
        add(t, "bass", bass(CH[ch][0] + "2", 0.8, 4 * beat * 0.95))
add(K["koster"], "drums", taiko(1.2, 52, 4))
add(K["solnca"] - 0.1, "drums", cym(1.0, 2.2))
for m in ("D3", "F#3", "A3", "D4", "F#4"):
    add(K["solnca"] - 0.1, "lead", brass(m, 0.85, K["hector"] - K["solnca"] + 0.4))
# ---- строки 6–7: страх
for m in ("D2", "A2", "Eb3"):
    add(K["hector"], "str", tremolo(m, 0.9, K["flee"] - K["hector"]))
for i in range(int((K["flee"] - K["hector"]) / 0.66)):
    t = K["hector"] + i * 0.66
    add(t, "drums", taiko(0.7, 48, 9))
    add(t + 0.18, "drums", taiko(0.45, 48, 9))
# ---- погоня 1 (вставка с соколом — флейта)
add(K["flee"] - 0.9, "fx", riser(0.9, 0.6))
chase(K["flee"], K["panel0"], lead="brass", hits=[K["dash"]])
chase(K["panel0"], K["side0"], lead="flute", bright=1, hits=[K["krikom"]])
chase(K["side0"], K["flash0"], lead="brass", hits=[K["holma"]])
for i in range(14):  # льдинки у холодного ключа
    t = K["ldom"] - 0.3 + i * 0.24
    add(t, "bell", bell(["A6", "D7", "F6", "E7", "C7"][i % 5], 0.6, 0.7), pan=RNG.uniform(-0.7, 0.7))
# ---- флешбэк
b80 = 60 / 80
for b in range(int((K["flash1"] - K["flash0"]) / (4 * b80)) + 1):
    tb = K["flash0"] + 0.3 + b * 4 * b80
    ch = ["F", "C", "Dm", "Bb"][b % 4]
    root, tones = CH[ch]
    arp = [root + "3", tones[0], tones[1], tones[2], tr(tones[0], 1), tones[2], tones[1], tones[0]]
    for i, m in enumerate(arp):
        t = tb + i * b80 / 2
        if t < K["flash1"] - 0.2:
            add(t, "bell", harp(m, 0.7), pan=-0.4 + 0.1 * i, g=1.6)
    if tb < K["flash1"] - 1:
        add(tb, "pad", pad(tones, 0.5, min(4 * b80, K["flash1"] - tb)))
FL = [(0, "A5", 1.5), (1.5, "G5", .5), (2, "F5", 2), (4, "E5", 1), (5, "G5", 1), (6, "C5", 2), (8, "D5", 1.5), (9.5, "E5", .5), (10, "F5", 2),
      (12, "D5", 3)]
for pos, m, d in FL:
    t = K["flash0"] + 0.3 + 4 * b80 + pos * b80
    if t < K["aheycy"] - 0.5:
        add(t, "lead", flute(m, 0.8, d * b80 * 0.95))
add(K["aheycy"] - 0.6, "pad", pad(["D2", "A2", "Eb3"], 1.0, 1.4, a=0.4))
add(K["flash1"] - 0.8, "fx", riser(0.8, 0.6))
# ---- погоня 2, скачки
chase(K["flash1"], K["race0"], lead="brass", bright=1, hits=[K["flash1"], K["silneyshy"]])
add(K["bars0"] + 0.1, "lead", brass("D4", 0.7, 2.6))
beat = 60 / 140
for b in range(int((K["top0"] - K["race0"]) / (4 * beat)) + 1):
    tb = K["race0"] + b * 4 * beat
    ch = ["Dm", "Bb", "C", "A"][b % 4]
    root, tones = CH[ch]
    for i in range(12):  # галоп: триоли «да-да-ДУМ»
        t = tb + i * beat / 3
        if t < K["top0"]:
            add(t, "drums", taiko([0.45, 0.55, 0.95][i % 3], 70 if i % 3 < 2 else 55, 9))
    for i in range(8):
        t = tb + i * beat / 2
        if t < K["top0"]:
            add(t, "bass", bass(root + "2", 0.8, beat / 2 * 0.8))
            add(t, "str", strings(tr(tones[i % 3], 1), 0.5, beat / 2 * 0.7), pan=0.3 if i % 2 else -0.3)
    if tb < K["top0"]:
        add(tb, "pad", pad(tones, 0.6, min(4 * beat, K["top0"] - tb)))
for i, m in enumerate(("D5", "F#5", "A5", "D6")):  # фанфара на «треножник»
    add(K["trenozhnik"] + i * 0.14, "lead", brass(m, 0.9, 0.5 if i < 3 else 1.6), pan=0.2)
    add(K["trenozhnik"] + i * 0.14, "bell", bell(tr(m, 1), 0.7))
# ---- круги: дробь и подъём
t = K["top0"]
dt = 0.2
while t < K["gods0"]:
    add(t, "drums", rim(0.5 + 0.5 * (t - K["top0"]) / (K["gods0"] - K["top0"])), pan=RNG.uniform(-0.3, 0.3))
    t += dt
    dt = max(0.06, dt * 0.95)
add(K["top0"], "pad", pad(["A2", "E3", "A3", "C#4"], 0.9, K["gods0"] - K["top0"]))
for k in ("lap1", "lap2", "lap3"):
    add(K[k], "drums", taiko(1.1, 55, 5))
add(K["gods0"] - 1.4, "fx", riser(1.4, 0.6))
# ---- боги и финал
add(K["gods0"], "pad", choir(["Bb2", "F3", "Bb3", "D4", "F4"], 1.0, K["bogi"] - K["gods0"] + 0.4))
add(K["bogi"] - 0.1, "pad", choir(["D3", "A3", "D4", "F#4", "A4"], 1.0, K["fin"] - K["bogi"] + 0.3))
for i, m in enumerate(("D5", "F#5", "A5", "D6", "F#6", "A6")):
    add(K["bogi"] + i * 0.09, "bell", harp(m, 0.7))
for i in range(5):
    add(K["smotreli"] + i * 0.11, "bell", bell(["A6", "D7", "F#6", "A7", "D7"][i], 0.5))
add(K["fin"], "drums", taiko(1.5, 45, 2.5))
add(K["fin"], "drums", cym(1.0, 3.0))
for m in ("D2", "D3", "A3", "D4", "F#4", "A4"):
    add(K["fin"], "lead", brass(m, 0.75, TOTAL - K["fin"] - 0.5))
add(K["fin"], "pad", choir(["D3", "A3", "D4", "F#4"], 0.8, TOTAL - K["fin"]))
for i, m in enumerate(("D4", "F#4", "A4", "D5", "F#5", "A5", "D6")):
    add(K["fin"] + 0.3 + i * 0.07, "bell", harp(m, 0.7))

BUS["bass"] = eq(BUS["bass"], lambda f: lp(1800, 1)(f) * hp(35)(f))
BUS["str"] = eq(BUS["str"], lambda f: lp(6000, 1)(f) * hp(120)(f))
BUS["pad"] = eq(BUS["pad"], lambda f: lp(4000, 1)(f) * hp(80)(f))
BUS["drums"] = eq(BUS["drums"], lp(10000, 1))

# ---------- голос: сайдчейн и уровни строк ----------
TMP = tempfile.mkdtemp(prefix="iliad_music_")
vw = os.path.join(TMP, "voice.wav")
subprocess.run(["ffmpeg", "-v", "error", "-y", "-i", os.path.join(POEM, "voice.mp3"), "-ac", "1", "-ar", str(SR), "-c:a", "pcm_s16le", vw], check=True)
with wave.open(vw, "rb") as w:
    v = np.frombuffer(w.readframes(w.getnframes()), dtype="<i2").astype(np.float64) / 32768
VOICE = np.zeros(N)
i0 = int(round(V0 * SR))
VOICE[i0:i0 + len(v)] = v[: N - i0]
KV = kweight(VOICE)
V_LN = [rms(KV[sl(s, e)]) for s, e in LINES]
V_MEAN = rms(np.concatenate([KV[sl(s, e)] for s, e in LINES]))
hop = int(0.01 * SR)
vf = np.sqrt(np.add.reduceat(VOICE ** 2, np.arange(0, N, hop)) / hop)
act = np.clip((20 * np.log10(vf + 1e-12) - dB(rms(np.concatenate([VOICE[sl(s, e)] for s, e in LINES]))) + 30) / 12, 0, 1)
hold = act.copy()
for k in range(1, 13):
    hold[k:] = np.maximum(hold[k:], act[:-k])
    hold[:-k] = np.maximum(hold[:-k], act[k:])


def follow(x, up, down):
    cu, cd = np.exp(-0.01 / up), np.exp(-0.01 / down)
    out = np.empty_like(x)
    y = 0.0
    for i, a in enumerate(x):
        c = cu if a > y else cd
        y = c * y + (1 - c) * a
        out[i] = y
    return out


duck = np.maximum(follow(hold, 0.03, 0.25), follow(hold[::-1], 0.03, 0.25)[::-1])
duck = np.clip(np.interp(tN, np.arange(len(duck)) * hop / SR, duck), 0, 1)
for k in ("lead", "bell"):
    BUS[k] *= 1 - duck * (1 - db(LEAD_DUCK_DB))


# ---------- зал и сумма ----------
def make_ir(rt, length, seed):
    r = np.random.default_rng(seed)
    n = int(length * SR)
    t = tt(n)
    out = []
    for _ in range(2):
        x = eq(r.standard_normal(n), lambda f: lp(6000, 1)(f) * hp(150, 1)(f)) * np.exp(-6.9 * t / rt)
        x[: int(0.012 * SR)] = 0
        out.append(x / np.sqrt(np.sum(x ** 2)))
    return out


SEND = {"bass": 0.0, "str": 0.25, "pad": 0.3, "lead": 0.3, "bell": 0.4, "drums": 0.12, "fx": 0.3}
dry = sum(BUS_G[k] * BUS[k] for k in BUS)
send = sum(SEND[k] * BUS_G[k] * BUS[k] for k in BUS)
IR = make_ir(1.8, 2.4, 5)
m2 = 1 << (N + len(IR[0]) - 1).bit_length()
wet = np.vstack([np.fft.irfft(np.fft.rfft(send[c], m2) * np.fft.rfft(IR[c], m2), m2)[:N] for c in range(2)])
MUS = dry + 0.5 * wet
MUS = eq(MUS, lambda f: lp(13000, 1)(f) * hp(30)(f) * (1 - 0.3 * bp(2800, 0.8)(f)))
MUS *= 1 - duck * (1 - db(ALL_DUCK_DB))
del dry, send, wet


# ---------- шумы ----------
def s_whoosh(r, dur=0.7, fc=1800):
    n = int(dur * SR)
    t = tt(n)
    x = eq(r.standard_normal(n), bp(fc, 1.0)) * np.sin(np.pi * t / dur) ** 2
    return np.vstack([x * np.linspace(1.2, 0.4, n), x * np.linspace(0.4, 1.2, n)])


def s_crackle(r, dur=2.2):
    n = int(dur * SR)
    x = np.zeros(n)
    for _ in range(int(60 * dur)):
        i = r.integers(0, n - 400)
        x[i:i + 300] += r.standard_normal(300) * np.exp(-np.arange(300) / 40) * r.uniform(0.3, 1)
    rumble = eq(r.standard_normal(n), lp(200)) * 2
    return (x + rumble) * np.sin(np.pi * tt(n) / dur) ** 0.5


def s_screech(r):
    n = int(0.55 * SR)
    t = tt(n)
    f = 2900 - 900 * t / 0.55 + 120 * np.sin(2 * np.pi * 28 * t)
    ph = 2 * np.pi * np.cumsum(f) / SR
    return (np.sin(ph) + 0.4 * np.sin(2 * ph)) * np.sin(np.pi * t / 0.55) ** 0.6


def s_hiss(r, dur=3.0):
    n = int(dur * SR)
    t = tt(n)
    return eq(r.standard_normal(n), lambda f: hp(2500)(f) * lp(9000)(f)) * np.clip(t / 0.4, 0, 1) * np.clip((dur - t) / 1.0, 0, 1)


def s_hail(r, dur=1.4):
    n = int(dur * SR)
    x = np.zeros(n)
    for _ in range(int(55 * dur)):
        i = r.integers(0, n - 300)
        x[i:i + 200] += np.sin(2 * np.pi * r.uniform(2500, 5000) * tt(200)) * np.exp(-np.arange(200) / 25)
    return x


def s_hooves(r, dur=1.5):
    n = int(dur * SR)
    x = np.zeros(n)
    t = 0.0
    k = 0
    while t < dur - 0.1:
        i = int(t * SR)
        m = min(n - i, 3000)
        x[i:i + m] += (np.sin(2 * np.pi * 750 * tt(m)) * 0.6 + r.standard_normal(m) * 0.4) * np.exp(-np.arange(m) / 250) * [0.6, 0.8, 1.0, 0.7][k % 4]
        t += [0.09, 0.09, 0.2, 0.1][k % 4]
        k += 1
    return x


def s_shatter(r):
    n = int(1.0 * SR)
    t = tt(n)
    x = eq(r.standard_normal(n), hp(1500)) * np.exp(-t * 7)
    for _ in range(14):
        f = r.uniform(3000, 7000)
        x += 0.3 * np.sin(2 * np.pi * f * t) * np.exp(-t * r.uniform(5, 12)) * (t > r.uniform(0, 0.15))
    return x


def s_thud(r):
    return taiko(1.0, 50, 7)


def s_pop(r):
    n = int(0.25 * SR)
    t = tt(n)
    return np.sin(2 * np.pi * (300 + 900 * np.exp(-t * 25)) * t) * np.exp(-t * 18)


def s_chime(r):
    x = np.zeros(int(2.0 * SR))
    for i, m in enumerate(("A6", "C#7", "E7", "A7")):
        y = bell(m, 0.8, 0.8)
        j = int(i * 0.07 * SR)
        x[j:j + len(y)] += y[: len(x) - j]
    return x


SFX_PLAN = [
    (K["title"], "whoosh", -14, "титр влетает", {}, "peak"),
    (K["shlem"] - 0.3, "glint", -17, "блик на шлеме", {}, "start"),
    (K["koleb"], "glint", -16, "блик на наконечнике копья", {}, "start"),
    (K["blist"], "chime", -18, "медь доспехов блистает", {}, "start"),
    (K["koster"] - 0.1, "crackle", -17, "пламя за спиной Ахилла", {}, "start"),
    (K["trepet"] - 0.1, "pop", -17, "«!!» над Гектором", {}, "peak"),
    (K["flee"], "whoosh", -15, "Гектор срывается с места", {"fc": 1400}, "peak"),
    (K["dash"], "whoosh", -14, "рывок Ахилла", {"fc": 1100, "dur": 0.9}, "peak"),
    (K["krikom"], "screech", -16, "«КИИ!» сокола", {}, "start"),
    (K["shvatit"], "whoosh", -16, "сокол бросается на голубку", {"fc": 2400, "dur": 0.5}, "peak"),
    (K["side0"] + 0.3, "pop", -16, "плашка «КРУГ 1»", {}, "peak"),
    (K["parom"] - 0.5, "hiss", -18, "пар горячего ключа", {"dur": 3.6}, "start"),
    (K["gradom"] - 0.2, "hail", -18, "град", {}, "start"),
    (K["flash0"], "shatter", -15, "трещина: флешбэк", {}, "peak"),
    (K["flash1"], "shatter", -15, "трещина: назад к погоне", {}, "peak"),
    (K["flash1"] + 0.2, "pop", -16, "плашка «КРУГ 2»", {}, "peak"),
    (K["byk"] - 0.2, "pop", -17, "иконка быка", {}, "peak"),
    (K["shkura"] - 0.1, "pop", -17, "иконка шкуры", {}, "peak"),
    (K["nagrada30"] - 0.9, "whoosh", -17, "иконки перечёркиваются", {"fc": 3000, "dur": 0.4}, "peak"),
    (K["koni"] - 0.3, "hooves", -16, "кони огибают столб", {}, "start"),
    (K["trenozhnik"] - 0.25, "chime", -15, "треножник сияет", {}, "start"),
    (K["top0"], "whoosh", -15, "камера взлетает над Троей", {"dur": 1.0, "fc": 900}, "peak"),
    (K["lap1"], "pop", -16, "счётчик «1»", {}, "peak"),
    (K["lap2"], "pop", -16, "счётчик «2»", {}, "peak"),
    (K["lap3"], "pop", -16, "счётчик «3»", {}, "peak"),
    (K["fin"] + 0.1, "whoosh", -14, "финальная табличка", {}, "peak"),
]
SFXFN = dict(whoosh=s_whoosh, glint=lambda r: bell("E7", 1.0, 0.6), crackle=s_crackle, screech=s_screech, hiss=s_hiss,
             hail=s_hail, hooves=s_hooves, shatter=s_shatter, thud=s_thud, pop=s_pop, chime=s_chime)


def peak_pos(x):
    a = np.convolve(np.abs(mono(x)), np.ones(88) / 88, mode="same")
    return int(np.argmax(a))


def loud100(x):
    k = kweight(mono(x))
    w = int(0.1 * SR)
    if len(k) <= w:
        return rms(k)
    c = np.sqrt(np.convolve(k ** 2, np.ones(w) / w, mode="valid"))
    return float(np.max(c))


def line_of(t):
    inside = [i for i, (s, e) in enumerate(LINES) if s <= t <= e]
    if inside:
        return inside[0]
    near = [(min(abs(t - s), abs(t - e)), i) for i, (s, e) in enumerate(LINES) if s - 0.3 <= t <= e + 0.3]
    return min(near)[1] if near else None


SFX = np.zeros((2, N))
SFX_JSON = []
for j, (te, kind, to, why, kw, align) in enumerate(sorted(SFX_PLAN, key=lambda p: p[0])):
    r = np.random.default_rng(700 + j)
    x = SFXFN[kind](r, **kw)
    ip = peak_pos(x)
    start = te + LAG - (ip / SR if align == "peak" else 0.0)
    li = line_of(start + ip / SR)
    ref = V_LN[li] if li is not None else V_MEAN
    put(SFX, start, x * ref * db(to) / (loud100(x) + 1e-12), pan=0.0)
    SFX_JSON.append({"t": round(te, 3), "peak": round(start + ip / SR, 3), "kind": kind, "db": to,
                     "ref": f"строка {li + 1}" if li is not None else "вне голоса", "why": why})

# ---------- огибающая: вступление, строки, финал ----------
FIN = K["fin"]
I_WIN, F_WIN = (0.3, L(1) - 0.25), (FIN + 0.05, TOTAL - FADE_OUT)


def curve(gl, g_in, g_fi):
    pts = [(0.0, g_in), (L(1) - 0.25, g_in)]
    for i, (s, e) in enumerate(LINES):
        pts += [(s - 0.04, gl[i]), (e, gl[i])]
        if i + 1 < NL and L(i + 2) - e > 0.12:
            mn = min(gl[i], gl[i + 1])
            pts += [(e + 0.04, mn), (L(i + 2) - 0.08, mn)]
    pts += [(E(NL) + 0.3, g_fi), (TOTAL, g_fi)]
    pts.sort()
    grid = np.arange(0, TOTAL + 0.01, 0.01)
    c = np.interp(grid, [p[0] for p in pts], [dB(p[1]) for p in pts])
    w = np.hanning(27)
    c = np.convolve(np.pad(c, 13, mode="edge"), w / w.sum(), mode="valid")
    return db(np.interp(tN, grid, c))


KM = kweight(mono(MUS))
gl = [V_LN[i] * db(LINE_DB) / (rms(KM[sl(s, e)]) + 1e-9) for i, (s, e) in enumerate(LINES)]
g_in = V_MEAN * db(INTRO_DB) / rms(KM[sl(*I_WIN)])
g_fi = V_MEAN * db(FIN_DB) / rms(KM[sl(*F_WIN)])
for _ in range(8):
    mus = KM * curve(gl, g_in, g_fi)
    for i, (s, e) in enumerate(LINES):
        gl[i] *= db(np.clip(LINE_DB - dB(rms(mus[sl(s, e)]) / V_LN[i]), -6, 6))
    med = float(np.median([dB(x) for x in gl]))
    gl = [db(np.clip(dB(x), med - 10, med + 6)) for x in gl]
    g_in *= db(INTRO_DB - dB(rms(mus[sl(*I_WIN)]) / V_MEAN))
    g_fi *= db(FIN_DB - dB(rms(mus[sl(*F_WIN)]) / V_MEAN))
MUS *= curve(gl, g_in, g_fi)
fade = np.ones(N)
k = int(FADE_IN * SR)
fade[:k] = np.sin(np.linspace(0, np.pi / 2, k)) ** 2
k = int(FADE_OUT * SR)
fade[-k:] = np.cos(np.linspace(0, np.pi / 2, k)) ** 2
OUT = MUS * fade + SFX * np.r_[np.linspace(0, 1, 441), np.ones(N - 441)] * np.r_[np.ones(N - int(FADE_OUT * SR)), fade[-int(FADE_OUT * SR):]]
assert np.all(np.isfinite(OUT))
peak = float(np.max(np.abs(OUT)))
if peak > db(-1.0):
    print(f"! пик {dB(peak):.1f} dBFS — опускаю до −1,2 dBFS", file=sys.stderr)
    OUT *= db(-1.2) / peak


def write(path, x):
    pcm = (np.clip(x, -1, 1) * 32767).round().astype("<i2").T.copy()
    with wave.open(path, "wb") as w:
        w.setnchannels(2)
        w.setsampwidth(2)
        w.setframerate(SR)
        w.writeframes(pcm.tobytes())


write(os.path.join(HERE, "music.wav"), OUT)
json.dump(SFX_JSON, open(os.path.join(HERE, "sfx.json"), "w", encoding="utf-8"), ensure_ascii=False, indent=1)
KMO = kweight(mono(MUS * fade))
lines_db = [round(dB(rms(KMO[sl(s, e)]) / V_LN[i]), 1) for i, (s, e) in enumerate(LINES)]
print("по строкам:", [float(x) for x in lines_db])
print(f"music.wav {TOTAL:.2f} с; музыка к голосу по строкам, дБ: мин {min(lines_db)}, макс {max(lines_db)}; "
      f"вступление {dB(rms(KMO[sl(*I_WIN)]) / V_MEAN):.1f}, финал {dB(rms(KMO[sl(*F_WIN)]) / V_MEAN):.1f}; пик {dB(np.max(np.abs(OUT))):.1f} dBFS")
if args.check:
    mix = os.path.join(TMP, "mix.wav")
    write(mix, np.clip(OUT + np.vstack([VOICE, VOICE]), -1, 1))
    p = subprocess.run(["ffmpeg", "-nostats", "-hide_banner", "-i", mix, "-af", "ebur128=peak=true", "-f", "null", "-"], capture_output=True, text=True)
    s = p.stderr[p.stderr.rfind("Summary:"):]
    print("сведение с голосом:", " ".join(re.findall(r"I:\s+-?[\d.]+ LUFS|Peak:\s+-?[\d.]+ dBFS", s)))
