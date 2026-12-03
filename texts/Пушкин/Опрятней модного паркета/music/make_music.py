#!/usr/bin/env python3
"""Музыка и шумы к «Опрятней модного паркета…» (А. С. Пушкин, «Евгений Онегин», гл. IV, строфа XLII),
стиль «карандашный фликбук» (графит на листах блокнота, мальчишки на коньках, гусь шлёпается на лёд).

Своя музыка, синтез на numpy: лёгкий «каточный» вальс 3/4, соль мажор, ♩≈166 (темп подгоняется так, чтобы голос
вступал на сильную долю). На «раз» — мягкий щипковый контрабас, на «два-три» — аккорды пиццикато, мелодия — челеста,
во вступлении и финале её дублируют колокольчики (глокеншпиль: обертоны 1 : 2,76 : 5,40 : 8,93) и бубенцы.

План (секунды — из timings.json и events.json):
  0 … L1          затакт G–A и два такта темы, громче; fade-in;
  L1 … fin        тема 16 тактов (G | G/B | C | A7 | D | D7 | G | E7 | Am | Am | D7 | G | Em | A7 | D7 | G) по кругу,
                  под голосом тихо; на «Скользит» музыка обрывается, челеста съезжает гаммой вниз до удара гуся,
                  «плюх» баса на ударе, пауза — и вальс снова с ближайшей сильной доли после «падает»;
  fin … конец     кода C | D7 | G: колокольчики, бубенцы, финальный аккорд с арпеджио вверх, затухание, fade-out.
Шумы: пик 100 мс на −17…−25 дБ к голосу строки; на заставке и в финале (музыка громче) — −14…−16 дБ к среднему голосу.
Громкость: под голосом (по каждой строке настоящего voice.mp3) музыка вместе с шумами на ≈19 дБ тише голоса;
сайдчейн по огибающей голоса: вся музыка ещё −2,5 дБ, мелодия челесты −6 дБ, пока звучит голос;
вступление ≈ −9 дБ, финал ≈ −8 дБ к среднему голосу.
Шумы (синтез, пик на ≈0,03 с позже события): шорох карандаша 0,1–1,3 с (пишется название); шелест перелистывания
на L1, L3, L5, fin (лист начинает загибаться за 0,34 с); «вжик» коньков на rezhet и тише ещё два толчка в строке 4;
хрустальный звон искр на blist и на zvezdami; осторожные «тук» на stupaet+0,1 и berezhno+0,15; «вжух» скольжения
skolzit … удар; мягкий «бух» на ударе (padaet + 0,3 − 0,22·(padaet + 0,35 − skolzit), как в video/src/scenes.js);
шорох гуся на животе fin+0,15 … fin+1,9.

Запуск: python3 make_music.py [--intro 3.0] [--outro 5.6] [--voice ../voice.mp3] [--out music.wav] [--tmp папка]
        [--stems папка]
Читает ../timings.json и events.json (пишет video/build.py). Пишет music.wav (44,1 кГц, 16 бит, стерео,
длина = вступление + голос + финал, голоса в нём нет) и sfx.json (уровни строк и шумов).
"""
import argparse
import json
import os
import subprocess
import sys
import tempfile
import time
import wave

import numpy as np

T_RUN = time.time()
HERE = os.path.dirname(os.path.abspath(__file__))
POEM = os.path.dirname(HERE)
SR = 44100

LINE_DB = -19.0      # музыка + шумы под строкой голоса, дБ к RMS этой строки
INTRO_DB = -9.0      # вступление, к среднему голосу
FIN_DB = -8.0        # финал
MEL_DUCK_DB = -6.0   # челеста, пока звучит голос
ALL_DUCK_DB = -2.5   # вся музыка, пока звучит голос
SFX_DB = {           # самое громкое окно 100 мс шума к голосу строки (вне голоса — к среднему голосу), дБ
    "pencil": -21.0, "flip": -21.0, "skate": -19.0, "skate_soft": -25.0, "chime": -20.0, "tap": -19.0,
    "slide": -23.0, "bump": -17.0, "belly": -21.0,
}
SFX_OUT_DB = {       # те же шумы вне голоса (заставка, финал): музыка там громче, шум к среднему голосу, дБ
    "pencil": -15.0, "flip": -16.0, "belly": -14.0,
}

# ---------- аргументы и время ----------
with open(os.path.join(HERE, "events.json"), encoding="utf-8") as f:
    RAW = json.load(f)
with open(os.path.join(POEM, "timings.json"), encoding="utf-8") as f:
    TM = json.load(f)
ap = argparse.ArgumentParser(description="музыка и шумы к «Опрятней модного паркета…»")
ap.add_argument("--intro", "--v0", dest="v0", type=float, default=float(RAW.get("V0", 3.0)), help="вступление, с")
ap.add_argument("--outro", type=float, default=float(RAW.get("OUTRO", 5.6)), help="финал после голоса, с")
ap.add_argument("--voice", default=os.path.join(POEM, TM.get("voice", "voice.mp3")))
ap.add_argument("--out", default=os.path.join(HERE, "music.wav"))
ap.add_argument("--tmp", default=tempfile.gettempdir(), help="папка для временного WAV голоса")
ap.add_argument("--stems", help="папка для отладки: музыка и шумы отдельно")
args = ap.parse_args()
V0, OUTRO = args.v0, args.outro
if V0 < 2.0 or OUTRO < 3.5:
    sys.exit("вступление < 2 с или финал < 3,5 с: не хватит места заставке или финальному аккорду")
TOTAL = round(V0 + float(TM["voiceDuration"]) + OUTRO, 3)
N = int(round(TOTAL * SR))
LINES = [(V0 + l["start"], V0 + l["end"]) for l in TM["lines"]]
NL = len(LINES)
SHIFT = V0 - float(RAW.get("V0", V0))
EV = {k: float(v) + SHIFT for k, v in RAW.items() if k not in ("V0", "OUTRO", "total")}
for i, (s, e) in enumerate(LINES, 1):
    if f"L{i}" in EV and (abs(s - EV[f"L{i}"]) > 0.02 or abs(e - EV[f"E{i}"]) > 0.02):
        print(f"! строка {i}: timings.json и events.json расходятся — пересобери video/build.py", file=sys.stderr)
if SHIFT == 0 and abs(float(RAW.get("total", TOTAL)) - TOTAL) > 0.01:
    print(f"! длина в events.json {RAW.get('total')} ≠ {TOTAL}: пересобери video/build.py", file=sys.stderr)
L = lambda n: LINES[n - 1][0]
E = lambda n: LINES[n - 1][1]
ev = lambda k, d: EV.get(k, d)

FIN = ev("fin", E(NL) + 0.9)
SK = ev("skolzit", L(min(8, NL)))
PAD = ev("padaet", SK + 0.9)
IMP = PAD + 0.3 - 0.22 * (PAD + 0.35 - SK)     # гусь шлёпается на спину (как land в video/src/scenes.js)
LAG = 0.03                                      # пик шума позже события
FADE_IN = 0.4
FADE_S = min(1.6, 0.35 * (TOTAL - FIN))

RNG = np.random.default_rng(1824)
db = lambda x: 10 ** (x / 20)
tt = lambda n: np.arange(n) / SR
rms = lambda x: float(np.sqrt(np.mean(np.square(x)) + 1e-20))
dB = lambda x: 20 * np.log10(max(x, 1e-12))
sl = lambda a, b: slice(max(0, int(round(a * SR))), min(N, int(round(b * SR))))
mono = lambda x: 0.5 * (x[0] + x[1])

PC = {"C": 0, "D": 2, "E": 4, "F": 5, "G": 7, "A": 9, "B": 11}


def mi(s):
    """«F#5», «Bb1» или число → MIDI"""
    if not isinstance(s, str):
        return float(s)
    pc, i = PC[s[0]], 1
    while s[i] in "#b":
        pc += 1 if s[i] == "#" else -1
        i += 1
    return 12 * (int(s[i:]) + 1) + pc


hz = lambda m: 440.0 * 2 ** ((mi(m) - 69) / 12)


# ---------- фильтры через БПФ ----------
def filt(x, H, pad=4096):
    n = len(x)
    m = n + pad
    fr = np.fft.rfftfreq(m, 1 / SR)
    fr[0] = 1.0
    return np.fft.irfft(np.fft.rfft(x, m) * H(fr), m)[:n]


bp = lambda fc, w: (lambda f: np.exp(-0.5 * (np.log2(f / fc) / w) ** 2))
lpf = lambda fc, o=2: (lambda f: 1 / np.sqrt(1 + (f / fc) ** (2 * o)))
hpf = lambda fc, o=2: (lambda f: 1 / np.sqrt(1 + (fc / f) ** (2 * o)))


def fconv(x, ir):
    m = 1 << (len(x) + len(ir) - 1).bit_length()
    return np.fft.irfft(np.fft.rfft(x, m) * np.fft.rfft(ir, m), m)[:len(x)]


def make_ir(rt60, length, seed, damp):
    """искусственный зал: затухающий шум, свой в каждом канале; предзадержка 15 мс, верха гаснут"""
    r = np.random.default_rng(seed)
    n = int(length * SR)
    t = tt(n)
    out = []
    for _ in range(2):
        x = filt(r.standard_normal(n) * np.exp(-6.9 * t / rt60), lpf(damp, 1))
        pre = int(0.015 * SR)
        x = np.concatenate([np.zeros(pre), x])[:n]
        out.append(x / np.sqrt(np.sum(x ** 2)))
    return out


def sweep_noise(n, fc, w=0.35, seed=0, bands=None):
    """шум с полосой, центр которой fc(t) (массив длины n) плывёт: набор полос с перекрёстными весами"""
    r = np.random.default_rng(seed)
    bands = bands or [500 * 2 ** (k / 2) for k in range(11)]  # 500 … 16000 Гц
    out = np.zeros(n)
    lf = np.log2(np.maximum(fc, 20))
    for c in bands:
        g = np.exp(-0.5 * ((lf - np.log2(c)) / w) ** 2)
        if g.max() < 1e-3:
            continue
        out += g * filt(r.standard_normal(n), bp(c, 0.25))
    return out


# ---------- шины ----------
BUSES = ("bass", "pizz", "cel", "glock", "jingle")
BUS = {k: np.zeros((2, N)) for k in BUSES}


def stereo(x, pan=0.0):
    a = np.pi / 4 * (np.asarray(pan) + 1)
    return np.vstack([x * np.cos(a), x * np.sin(a)]) * np.sqrt(2)


def put(dst, t, x, pan=0.0, g=1.0):
    if isinstance(dst, str):
        dst = BUS[dst]
    if x.ndim == 1:
        x = stereo(x, pan)
    i0 = int(round(t * SR))
    j0, j1 = max(i0, 0), min(i0 + x.shape[1], N)
    if j1 > j0:
        dst[:, j0:j1] += g * x[:, j0 - i0:j1 - i0]


# ---------- инструменты ----------
def ramp_in(x, sec):
    k = max(1, int(sec * SR))
    x[:k] *= np.sin(np.linspace(0, np.pi / 2, k)) ** 2
    return x


def celesta(m, vel=1.0):
    """стальная пластина над резонатором, войлочный молоточек: почти чистый основной тон + быстрые верхние"""
    f = hz(m)
    T = float(np.clip(1.4 * (523.25 / f) ** 0.6, 0.45, 2.2))
    n = int(min(3.0 * T, 2.6) * SR)
    t = tt(n)
    x = np.zeros(n)
    for r, a, tau in ((1, 1.0, T), (2.0, 0.14, 0.45 * T), (3.98, 0.08, 0.15 * T), (6.3, 0.03, 0.06 * T)):
        if f * r < 15000:
            x += a * np.sin(2 * np.pi * f * r * t) * np.exp(-t / tau)
    k = int(0.006 * SR)
    click = filt(RNG.standard_normal(k) * np.exp(-np.arange(k) / (0.0012 * SR)), bp(min(4 * f, 9000), 0.7))
    x[:k] += 0.06 * click / (np.abs(click).max() + 1e-9)
    return vel * ramp_in(x, 0.002)


def glock(m, vel=1.0, dec=1.0):
    """колокольчики: свободная пластина, обертоны 1 : 2,76 : 5,40 : 8,93"""
    f = hz(m)
    n = int(2.4 * dec * SR)
    t = tt(n)
    x = np.zeros(n)
    for r, a, tau in ((1, 1.0, 1.6), (2.76, 0.42, 0.55), (5.40, 0.2, 0.22), (8.93, 0.08, 0.1)):
        if f * r < 17000:
            x += a * np.sin(2 * np.pi * f * r * t + r) * np.exp(-t / (tau * dec))
    return vel * ramp_in(x, 0.0008)


def pluck(m, vel=1.0, beta=0.13, tau0=0.3, maxk=14, inh=3e-5, length=0.9, tilt=1.05):
    """струна, задетая пальцем: гармоники с точкой щипка beta, верхние гаснут быстрее"""
    f = hz(m)
    n = int(length * SR)
    t = tt(n)
    K = int(max(2, min(maxk, 8000 / f)))
    k = np.arange(1, K + 1)
    fk = f * k * np.sqrt(1 + inh * k * k)
    ak = np.abs(np.sin(np.pi * k * beta)) / k ** tilt
    tau = tau0 * (220 / f) ** 0.4 / (1 + 0.55 * (k - 1))
    x = (ak * np.sin(2 * np.pi * t[:, None] * fk) * np.exp(-t[:, None] / tau)).sum(1)
    return vel * ramp_in(x / ak.sum(), 0.003)


def pizz(m, vel=1.0):
    return pluck(m, vel, beta=0.13, tau0=0.26, maxk=14, length=0.8)


def bass(m, vel=1.0):
    f = hz(m)
    x = pluck(m, 1.0, beta=0.21, tau0=0.6, maxk=8, inh=1e-4, length=1.5, tilt=1.4)
    t = tt(len(x))
    x += 0.35 * np.sin(2 * np.pi * f * t) * np.exp(-t / 0.32)       # мягкий «бум» корпуса
    return vel * ramp_in(x, 0.006)


def jingle(vel=1.0, seed=0, roll=0.0):
    """бубенцы: несколько звонков с разбросом удара; roll > 0 — встряхивание связки"""
    r = np.random.default_rng(seed)
    n = int((0.3 + roll) * SR)
    t = tt(n)
    x = np.zeros(n)
    hits = 3 + int(roll * 30)
    for _ in range(hits):
        off = int(r.uniform(0, 0.022 + roll) * SR)
        a = r.uniform(0.3, 1.0) * (np.exp(-off / SR / (roll + 1e-3) * 0.7) if roll else 1.0)
        tl = t[: n - off]
        for _ in range(3):
            x[off:] += a * r.uniform(0.4, 1) * np.sin(2 * np.pi * r.uniform(3800, 8800) * tl) \
                * np.exp(-tl / r.uniform(0.03, 0.08))
    x += 0.5 * filt(r.standard_normal(n), hpf(6500)) * np.exp(-t / (0.03 + roll * 0.5))
    return vel * ramp_in(x / (np.abs(x).max() + 1e-9), 0.001)


# ---------- сетка: затакт из двух долей + целые такты, голос вступает на сильную долю ----------
TA = 0.12
best = None
for nb in range(5, 41, 3):  # 2 доли затакта + целые такты до L1
    b = (L(1) - TA) / nb
    if best is None or abs(60 / b - 160) < abs(60 / best[1] - 160):
        best = (nb, b)
NB, BEAT = best
BAR = 3 * BEAT
VB = (NB - 2) // 3 + 1                         # такт, на который вступает голос
Tb = lambda k: TA + 2 * BEAT + (k - 1) * BAR   # сильная доля такта k (k ≥ 1)
FB = next(k for k in range(VB + 1, 999) if Tb(k) >= FIN - 0.25)  # первый такт коды
FF = FB + 2                                    # финальный аккорд
while FF > FB and Tb(FF) > TOTAL - 1.5:
    FF -= 1
RES = next(k for k in range(1, 999) if Tb(k) >= IMP + 0.35)       # вальс снова после падения

CH = {  # аккорд: бас на «раз», пиццикато на «два-три»
    "G": ("G2", ["D4", "G4", "B4"]), "G/B": ("B2", ["D4", "G4", "B4"]), "C": ("C3", ["E4", "G4", "C5"]),
    "A7": ("A2", ["E4", "G4", "C#5"]), "D": ("D3", ["D4", "F#4", "A4"]), "D7": ("D3", ["C4", "F#4", "A4"]),
    "E7": ("E2", ["D4", "G#4", "B4"]), "Am": ("A2", ["C4", "E4", "A4"]), "Am/E": ("E2", ["C4", "E4", "A4"]),
    "Em": ("E2", ["E4", "G4", "B4"]),
}
# тема: (аккорд, [(доля, нота, длина в долях)])
THEME = [
    ("G", [(1, "B5", 2), (3, "D6", 1)]),
    ("G/B", [(1, "G6", 1), (2, "F#6", 1), (3, "E6", 1)]),
    ("C", [(1, "E6", 2), (3, "C6", 1)]),
    ("A7", [(1, "C#6", 1), (2, "E6", 1), (3, "A5", 1)]),
    ("D", [(1, "D6", 2), (3, "F#6", 1)]),
    ("D7", [(1, "A6", 1), (2, "G6", 0.5), (2.5, "F#6", 0.5), (3, "E6", 1)]),
    ("G", [(1, "D6", 1), (2, "B5", 1), (3, "G5", 1)]),
    ("E7", [(1, "G#5", 2), (3, "B5", 1)]),
    ("Am", [(1, "C6", 1), (2, "E6", 1), (3, "A6", 1)]),
    ("Am/E", [(1, "G6", 2), (3, "E6", 1)]),
    ("D7", [(1, "F#6", 1), (2, "A6", 0.5), (2.5, "F#6", 0.5), (3, "D6", 1)]),
    ("G", [(1, "B5", 2), (3, "G5", 1)]),
    ("Em", [(1, "E6", 1), (2, "G6", 1), (3, "B6", 1)]),
    ("A7", [(1, "A6", 1), (2, "G6", 1), (3, "C#6", 1)]),
    ("D7", [(1, "D6", 1), (2, "F#6", 1), (3, "C6", 1)]),
    ("G", [(1, "G5", 2), (3, "A5", 1)]),
]
CODA = [("C", [(1, "E6", 1), (2, "G6", 1), (3, "C7", 1)]),
        ("D7", [(1, "A6", 1), (2, "C7", 1), (3, "F#6", 1)])]

NOTES = []  # (время, шина, функция, нота, сила, панорама)


def note(t, bus_, fn, m, vel, pan=0.0):
    if SK - 0.01 <= t < Tb(RES) - 0.01:   # стоп-тайм: гусь скользит и падает
        return
    NOTES.append((t + RNG.uniform(-0.004, 0.004), bus_, fn, m, vel * RNG.uniform(0.92, 1.05), pan))


def bar_music(k, chord, mel, loud):
    t0 = Tb(k)
    b, pz = CH[chord]
    note(t0, "bass", bass, b, 1.0, -0.1)
    for d in (1, 2):
        for j, m in enumerate(pz):
            note(t0 + d * BEAT + 0.006 * j, "pizz", pizz, m, 0.55 if d == 1 else 0.45, -0.35 + 0.3 * j)
        if loud:
            note(t0 + d * BEAT, "jingle", jingle, None, 0.5 if d == 1 else 0.4, 0.45)
    for pos, m, _ in mel:
        tn = t0 + (pos - 1) * BEAT
        note(tn, "cel", celesta, m, 0.8, 0.15)
        if loud:
            note(tn, "glock", glock, m, 0.4, -0.25)


# затакт
for j, m in enumerate(("G5", "A5")):
    note(TA + j * BEAT, "cel", celesta, m, 0.7, 0.15)
    note(TA + j * BEAT, "glock", glock, m, 0.35, -0.25)
    note(TA + j * BEAT, "jingle", jingle, None, 0.35, 0.45)
for k in range(1, FB):
    ch, mel = THEME[(k - 1) % 16]
    bar_music(k, ch, mel, loud=k < VB)
for i, k in enumerate(range(FB, FF)):
    ch, mel = CODA[min(i, len(CODA) - 1)] if FF - FB >= 2 else CODA[-1]
    bar_music(k, ch, mel, loud=True)
# финальный аккорд G: всё вместе на «раз», арпеджио колокольчиков вверх, встряхнуть бубенцы
TFF = Tb(FF)
NOTES += [(TFF, "bass", bass, "G2", 1.1, -0.1), (TFF, "bass", bass, "G1", 0.6, 0.0)]
NOTES += [(TFF + 0.008 * j, "pizz", pizz, m, 0.6, -0.4 + 0.25 * j) for j, m in enumerate(("G3", "D4", "G4", "B4"))]
NOTES += [(TFF + 0.01 * j, "cel", celesta, m, 0.6, 0.15) for j, m in enumerate(("G5", "B5", "D6", "G6"))]
NOTES += [(TFF + 0.07 * j, "glock", glock, m, 0.45, -0.4 + 0.25 * j) for j, m in enumerate(("G6", "B6", "D7", "G7"))]
NOTES += [(TFF, "jingle", lambda _m, v: jingle(v, 7, roll=0.35), None, 0.7, 0.45)]
# скольжение: челеста съезжает гаммой вниз до удара; на ударе — «плюх» баса
GL = ["C7", "B6", "A6", "G6", "F#6", "E6", "D6", "C6", "B5", "A5", "G5"]
for j, m in enumerate(GL):
    NOTES.append((SK + LAG + j * (IMP - SK - 0.08) / (len(GL) - 1), "cel", celesta, m, 0.55 + 0.02 * j, 0.5 - 0.1 * j))
NOTES += [(IMP + LAG - 0.01, "bass", bass, "G1", 1.0, 0.0), (IMP + LAG, "pizz", pizz, "D3", 0.8, 0.0)]

for i, (t, b, fn, m, vel, pan) in enumerate(NOTES):
    if b == "jingle" and m is None:
        x = fn(vel, seed=i) if fn is jingle else fn(None, vel)
    else:
        x = fn(m, vel)
    put(b, t, x, pan)

# окраска пиццикато (корпус скрипки) и баса
BUS["pizz"] = np.vstack([filt(c, lambda f: (0.5 + 0.8 * bp(300, 0.5)(f) + 0.6 * bp(1000, 0.5)(f)) * lpf(5500)(f))
                         for c in BUS["pizz"]])
BUS["bass"] = np.vstack([filt(c, lambda f: lpf(1800)(f) * hpf(38)(f)) for c in BUS["bass"]])

# ---------- голос ----------
def load_voice():
    if not os.path.exists(args.voice):
        sys.exit(f"нет голоса {args.voice}")
    os.makedirs(args.tmp, exist_ok=True)
    path = os.path.join(args.tmp, "voice_44k.wav")
    subprocess.run(["ffmpeg", "-v", "error", "-y", "-i", args.voice, "-ac", "1", "-ar", str(SR), "-c:a", "pcm_s16le",
                    path], check=True)
    with wave.open(path, "rb") as w:
        v = np.frombuffer(w.readframes(w.getnframes()), dtype="<i2").astype(np.float64) / 32768
    out = np.zeros(N)
    i0 = int(round(V0 * SR))
    out[i0:i0 + len(v)] = v[: N - i0]
    return out


VOICE = load_voice()
V_LN = [rms(VOICE[sl(s, e)]) for s, e in LINES]
V_MEAN = rms(np.concatenate([VOICE[sl(s, e)] for s, e in LINES]))

# сайдчейн: огибающая голоса (окна 10 мс, подъём 30 мс, спад 250 мс, в обе стороны — музыка уходит чуть раньше слова)
hop = int(0.01 * SR)
vf = np.sqrt(np.add.reduceat(VOICE ** 2, np.arange(0, N, hop)) / hop)
act = np.clip((20 * np.log10(vf + 1e-12) - dB(V_MEAN) + 30) / 12, 0, 1)  # −30…−18 дБ к среднему → 0…1


def follow(v, up_s, down_s):
    ca, cr = np.exp(-0.01 / up_s), np.exp(-0.01 / down_s)
    out = np.empty_like(v)
    s = 0.0
    for i, x in enumerate(v):
        c = ca if x > s else cr
        s = c * s + (1 - c) * x
        out[i] = s
    return out


duck = np.maximum(follow(act, 0.03, 0.25), follow(act[::-1], 0.03, 0.25)[::-1])
duck = np.clip(np.interp(tt(N), np.arange(len(duck)) * hop / SR, duck), 0, 1)
BUS["cel"] *= 1 - duck * (1 - db(MEL_DUCK_DB))
dry = sum(BUS.values()) * (1 - duck * (1 - db(ALL_DUCK_DB)))
send = (0.08 * BUS["bass"] + 0.18 * BUS["pizz"] + 0.32 * BUS["cel"] + 0.32 * BUS["glock"] + 0.15 * BUS["jingle"]) \
    * (1 - duck * (1 - db(ALL_DUCK_DB)))
IR = make_ir(1.7, 2.2, 42, 5500)
wet = np.vstack([fconv(send[c], IR[c]) for c in range(2)])
MUS = dry + 0.55 * wet
fi = np.ones(N)
k = int(FADE_IN * SR)
fi[:k] = np.sin(np.linspace(0, np.pi / 2, k)) ** 2
MUS *= fi

# ---------- шумы ----------
SFX = np.zeros((2, N))
SFX_LOG = []


def peak100(x):
    n = int(0.1 * SR)
    p = np.convolve(x ** 2, np.ones(n) / n, mode="same")
    return float(np.sqrt(p.max())), int(np.argmax(p))


def place(name, what, t_event, x, pan=0.0, span=False):
    """обычный шум: самое громкое окно 100 мс — на t_event + LAG; span=True — начало клипа на t_event + LAG"""
    xm = x if x.ndim == 1 else mono(x)
    lvl, ipk = peak100(xm)
    start = t_event + LAG - (0 if span else ipk / SR)
    tpk = start + ipk / SR
    li = next((i for i, (s, e) in enumerate(LINES) if s - 0.15 <= tpk <= e + 0.15), None)
    ref = V_LN[li] if li is not None else V_MEAN
    to = SFX_DB[name] if li is not None else SFX_OUT_DB.get(name, SFX_DB[name])
    g = ref * db(to) / lvl
    cut = max(0, int(round(-start * SR)))
    put(SFX, max(start, 0.0), (x[cut:] if x.ndim == 1 else x[:, cut:]) * g, pan=pan)
    SFX_LOG.append({"name": name, "what": what, "event": round(t_event, 3), "start": round(max(start, 0.0), 3),
                    "peak": round(tpk, 3), "end": round(start + xm.size / SR, 3), "db_to_voice": to,
                    "voice_ref": f"строка {li + 1}" if li is not None else "средний"})


def edges(x, a=0.01, b=0.03):
    ka, kb = int(a * SR), int(b * SR)
    x[:ka] *= np.linspace(0, 1, ka)
    x[-kb:] *= np.linspace(1, 0, kb)
    return x


def pencil(dur, seed):
    """графит по бумаге: штрихи 50–160 мс с зазорами, зерно бумаги — редкие щелчки"""
    r = np.random.default_rng(seed)
    n = int(dur * SR)
    env = np.zeros(n)
    pos = 0
    while pos < n:
        ln, gap = int(r.uniform(0.05, 0.16) * SR), int(r.uniform(0.008, 0.045) * SR)
        e = min(n, pos + ln)
        env[pos:e] = (np.sin(np.linspace(0, np.pi, ln)) ** 0.6 * r.uniform(0.45, 1.0))[: e - pos]
        pos = e + gap
    grain = 1 + 2.5 * (r.random(n) < 0.015) * r.random(n)
    x = filt(r.standard_normal(n) * grain, lambda f: bp(3600, 0.8)(f) + 0.45 * bp(1300, 0.7)(f))
    return edges(x * env)


def flip(seed):
    """лист загибается (шорох нарастает, полоса растёт вверх) и хлопает, ложась (на 0,42 с от начала)"""
    r = np.random.default_rng(seed)
    n = int(0.62 * SR)
    t = tt(n)
    u = np.clip(t / 0.42, 0, 1)
    env = np.where(t < 0.42, 0.25 + 0.75 * np.sin(np.pi * u) ** 1.5 * (0.6 + 0.4 * u), np.exp(-(t - 0.42) / 0.05))
    x = sweep_noise(n, 1300 + 3400 * u, 0.5, seed) * env
    crk = filt((r.random(n) < 0.006) * r.standard_normal(n), hpf(2500)) * env
    x = x / (np.abs(x).max() + 1e-9) + 0.6 * crk / (np.abs(crk).max() + 1e-9)
    k = int(0.025 * SR)
    i0 = int(0.42 * SR)
    thup = filt(r.standard_normal(k) * np.exp(-np.arange(k) / (0.006 * SR)), lpf(1800))
    x[i0:i0 + k] += 1.4 * thup / (np.abs(thup).max() + 1e-9)
    return stereo(edges(x, 0.02, 0.05), np.linspace(0.5, -0.5, n))


def skate(seed, dur=0.34):
    """«вжик»: лезвие режет лёд — шипение с полосой, ползущей вверх, и металлический призвук"""
    r = np.random.default_rng(seed)
    n = int(dur * SR)
    t = tt(n)
    u = t / dur
    env = np.clip(t / 0.02, 0, 1) * (1 - u) ** 0.7 * (0.7 + 0.3 * np.sin(np.pi * u))
    x = sweep_noise(n, 2400 * 2 ** (1.3 * u), 0.4, seed)
    x = x / (np.abs(x).max() + 1e-9)
    ring = sum(a * np.sin(2 * np.pi * f * (1 - 0.03 * u) * t) for f, a in ((3150, 0.12), (4720, 0.08), (6380, 0.05)))
    k = int(0.006 * SR)
    x[:k] += 0.8 * filt(r.standard_normal(k), bp(5000, 0.8)) * np.linspace(1, 0, k)
    return edges((x + ring) * env, 0.002, 0.03)


def chime(seed, down=False, cnt=9):
    """россыпь хрустальных нот (соль-мажорная пентатоника, 6–7 октава), каждая со своей панорамой"""
    r = np.random.default_rng(seed)
    pool = [mi(s) for s in ("D6", "E6", "G6", "A6", "B6", "D7", "E7", "G7", "A7", "B7")]
    idx = np.sort(r.choice(len(pool), cnt, replace=False))[::-1] if down else r.permutation(len(pool))[:cnt]
    out = np.zeros((2, int(1.8 * SR)))
    t = 0.0
    for j, i in enumerate(idx):
        x = glock(pool[i], 0.9 ** j, dec=0.45)
        i0 = int(t * SR)
        out[:, i0:i0 + len(x)] += stereo(x, r.uniform(-0.6, 0.6))[:, : out.shape[1] - i0]
        t += r.uniform(0.04, 0.085)
    return out


def tap(seed, f0=420.0):
    """осторожный «тук» лапы по льду: мягкий стук + тонкий ледяной щелчок"""
    r = np.random.default_rng(seed)
    n = int(0.14 * SR)
    t = tt(n)
    f = f0 * (0.78 + 0.22 * np.exp(-t / 0.02))
    x = np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-t / 0.035)
    x += 0.5 * filt(r.standard_normal(n), bp(1700, 0.7)) * np.exp(-t / 0.006)
    x += 0.12 * np.sin(2 * np.pi * 2900 * t) * np.exp(-t / 0.012)
    return edges(x, 0.001, 0.02)


def slide(dur, seed):
    """«вжух» скольжения: шорох растёт с разгоном, лапы крутятся колесом — пульсация ≈7 Гц; обрыв на ударе"""
    n = int(dur * SR)
    t = tt(n)
    u = t / dur
    spd = (0.25 + 0.75 * u ** 1.2) * (0.8 + 0.2 * np.sin(2 * np.pi * 7 * t))
    x = sweep_noise(n, 800 * 2 ** (1.6 * u), 0.45, seed)
    x = x / (np.abs(x).max() + 1e-9) * spd
    return stereo(edges(x, 0.03, 0.025), np.linspace(-0.35, 0.25, n))


def bump(seed):
    """мягкий глухой «бух» гуся о лёд + пух перьев"""
    r = np.random.default_rng(seed)
    n = int(0.6 * SR)
    t = tt(n)
    f = 46 + 44 * np.exp(-t / 0.05)
    x = np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-t / 0.17)
    x += 0.5 * filt(r.standard_normal(n), lpf(320, 2)) * np.exp(-t / 0.05)
    k0 = int(0.02 * SR)
    puff = filt(r.standard_normal(n - k0), bp(2200, 0.9)) * np.exp(-t[: n - k0] / 0.1)
    x[k0:] += 0.18 * puff / (np.abs(puff).max() + 1e-9)
    return edges(x, 0.004, 0.05)


def belly(dur, seed):
    """гусь едет на животе: мягкий шорох перьев по льду, сразу разгон, потом замедление"""
    r = np.random.default_rng(seed)
    n = int(dur * SR)
    t = tt(n)
    u = t / dur
    env = np.clip(t / 0.08, 0, 1) * (1 - u) ** 1.3
    jit = filt(r.standard_normal(n), lpf(25, 1))
    env *= 1 + 0.35 * jit / (np.abs(jit).max() + 1e-9)
    x = sweep_noise(n, 1500 * 2 ** (-0.9 * u), 0.5, seed)
    x = x / (np.abs(x).max() + 1e-9) + 0.25 * filt(r.standard_normal(n), bp(3200, 0.5)) / 3
    return stereo(edges(x * env, 0.01, 0.1), np.linspace(-0.55, 0.55, n))


place("pencil", "пишется название", 0.1, pencil(1.2, 1), pan=-0.1, span=True)
FL0 = 0.34  # лист начинает загибаться за 0,34 с (FL0 в video/src/scenes.js)
for j, (nm, t) in enumerate((("L1", L(1)), ("L3", L(3)), ("L5", L(5)), ("fin", FIN))):
    place("flip", f"перелистывание к {nm}", t - FL0, flip(10 + j), span=True)
RZ = ev("rezhet", L(4) + 1.3)
place("skate_soft", "толчок конька", RZ - 0.9, skate(21), pan=-0.3)
place("skate_soft", "толчок конька", RZ - 0.48, skate(22), pan=0.3)
place("skate", "«режет лёд»", RZ, skate(23), pan=-0.1)
place("chime", "искры «Блистает»", ev("blist", L(2)), chime(31))
place("chime", "звёзды «Звездами»", ev("zvezdami", L(NL)), chime(32, down=True))
place("tap", "лапа ступает", ev("stupaet", L(7)) + 0.1, tap(41, 420), pan=0.25)
place("tap", "вторая лапа", ev("berezhno", L(7) + 0.66) + 0.15, tap(42, 380), pan=0.3)
place("slide", "скольжение", SK, slide(IMP - SK, 51), span=True)
place("bump", "гусь шлёпается на спину", IMP, bump(52), pan=0.1)
place("belly", "гусь на животе под титулом", FIN + 0.15, belly(1.75, 61), span=True)

# ---------- огибающая громкости: строки −19 дБ, вступление и финал громче ----------
I_WIN = (0.15, L(1) - 0.35)
F_WIN = (max(E(NL) + 0.8, FIN + 0.1), TOTAL - FADE_S)


def curve(gl, g_in, g_fi):
    pts = [(0.0, g_in), (L(1) - 0.32, g_in)]
    for i, (s, e) in enumerate(LINES):
        pts += [(s - 0.04, gl[i]), (e, gl[i])]
    pts += [(min(FIN - 0.05, E(NL) + 0.8), g_fi), (TOTAL, g_fi)]
    pts.sort()
    return db(np.interp(tt(N), [p[0] for p in pts], [dB(p[1]) for p in pts]))


mm, sm = mono(MUS), mono(SFX)
gl = [V_LN[i] * db(LINE_DB) / rms(mm[sl(s, e)]) for i, (s, e) in enumerate(LINES)]
g_in = V_MEAN * db(INTRO_DB) / rms(mm[sl(*I_WIN)])
g_fi = V_MEAN * db(FIN_DB) / rms(mm[sl(*F_WIN)])
for _ in range(8):  # подгонка с учётом скатов огибающей и шумов
    tot = mm * curve(gl, g_in, g_fi) + sm
    for i, (s, e) in enumerate(LINES):
        gl[i] *= db(np.clip(LINE_DB - dB(rms(tot[sl(s, e)]) / V_LN[i]), -6, 6))
        gl[i] = max(gl[i], V_LN[i] * db(-40) / rms(mm[sl(s, e)]))
    g_in *= db(INTRO_DB - dB(rms(tot[sl(*I_WIN)]) / V_MEAN))
    g_fi *= db(FIN_DB - dB(rms(tot[sl(*F_WIN)]) / V_MEAN))
G = curve(gl, g_in, g_fi)
MUS = MUS * G

fade = np.ones(N)
nf = int(FADE_S * SR)
fade[-nf:] = np.cos(np.linspace(0, np.pi / 2, nf)) ** 2
OUT = (MUS + SFX) * fade
if not np.all(np.isfinite(OUT)):
    sys.exit("в музыке NaN/Inf")
peak = float(np.max(np.abs(OUT)))
if peak > db(-1.0):
    print(f"! пик {dB(peak):.1f} dBFS — опускаю всё до −1,2 dBFS (уровни к голосу сдвинутся)", file=sys.stderr)
    OUT *= db(-1.2) / peak
    peak = db(-1.2)


# ---------- запись ----------
def write(path, x):
    pcm = (np.clip(x, -1, 1) * 32767).round().astype("<i2").T.copy()
    with wave.open(path, "wb") as w:
        w.setnchannels(2)
        w.setsampwidth(2)
        w.setframerate(SR)
        w.writeframes(pcm.tobytes())


write(args.out, OUT)
if args.stems:
    os.makedirs(args.stems, exist_ok=True)
    write(os.path.join(args.stems, "music_only.wav"), MUS * fade)
    write(os.path.join(args.stems, "sfx_only.wav"), SFX * fade)

om, mo = mono(OUT), mono(MUS * fade)
f1 = lambda x: round(float(x), 1)
under = np.concatenate([om[sl(s, e)] for s, e in LINES])
under_m = np.concatenate([mo[sl(s, e)] for s, e in LINES])
info = {
    "intro": V0, "outro": OUTRO, "total": TOTAL, "sr": SR, "bpm": round(60 / BEAT, 1),
    "bars": {"voice_bar": VB, "coda_bar": FB, "final_chord": round(TFF, 3), "resume_after_fall": round(Tb(RES), 3)},
    "times": {"skolzit": round(SK, 3), "impact": round(IMP, 3), "fin": round(FIN, 3),
              "fade_out_from": round(TOTAL - FADE_S, 3)},
    "voice_mean_dbfs": f1(dB(V_MEAN)),
    "lines": [{"line": i + 1, "start": round(s, 3), "end": round(e, 3),
               "music_sfx_db": f1(dB(rms(om[sl(s, e)]) / V_LN[i])),
               "music_only_db": f1(dB(rms(mo[sl(s, e)]) / V_LN[i]))} for i, (s, e) in enumerate(LINES)],
    "under_voice_db": f1(dB(rms(under) / V_MEAN)), "under_voice_music_only_db": f1(dB(rms(under_m) / V_MEAN)),
    "intro_db": f1(dB(rms(om[sl(*I_WIN)]) / V_MEAN)), "fin_db": f1(dB(rms(om[sl(*F_WIN)]) / V_MEAN)),
    "peak_dbfs": f1(dB(peak)),
    "sfx": SFX_LOG,
}
with open(os.path.join(HERE, "sfx.json"), "w", encoding="utf-8") as f:
    json.dump(info, f, ensure_ascii=False, indent=1)
print(json.dumps({k: v for k, v in info.items() if k != "sfx"}, ensure_ascii=False))
print(f"готово: {args.out}, {TOTAL} с, пик {dB(peak):.1f} dBFS, {time.time() - T_RUN:.1f} с")
