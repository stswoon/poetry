#!/usr/bin/env python3
"""Музыка и шумы к «В тот год осенняя погода…» (А. С. Пушкин, «Евгений Онегин», гл. V, строфа I),
стиль «Ночная операция „Зима“» (скретч-арт, Зима-невидимка процарапывает снег).

Своя музыка, синтез на numpy. Инструменты: щипковый контрабас (короткий «на цыпочках» и звонкий), струнное пиццикато,
арфа, челеста (стальные пластины с резонатором, войлочный молоточек), колокольчики-глокеншпиль (свободная пластина:
обертоны 1 : 2,76 : 5,40 : 8,93), бубенцы (связки звонков с разбросом удара), щётки по малому барабану (касание и
круговой «мах»), деревянная коробочка «тик-так», том, литавры (тремоло), струнный пэд.

План (секунды — из timings.json и events.json, сетка тактов подгоняется к событиям):
  0 … L1          вступление, ре минор: контрабас на цыпочках (стаккато, хроматические подходы), челеста-загадка,
                  щётки, редкие щипки — громче;
  L1 … E3         строки 1–3, ожидание: Dm | B♭ | Gm | A | Dm–A7, тик-так часов, щётки; на «ждала, ждала» — два
                  нетерпеливых акцента (A7 и C♯°7 + стук тома), после второго — «вздох» челесты;
  E3 … sneg       пауза: листок «3 января» — «дзинь», тремоло литавр на ля с крещендо, разбег пиццикато — громче;
  sneg … ridge    погоня: ускорение ♩≈105 → 150, пиццикато 16-ми, бас 8-ми, щётки 16-ми, том на долю,
                  колокольчики-блёстки за иглой; прыжок на крышу (yanvare) — взлёт челесты;
  ridge … land    прыжок через луну: глиссандо арфы вверх и вниз, «воздушный» аккорд A7; приземление — Dm;
  prosn …         утро, ре мажор: глиссандо арфы, колокольчики, бубенцы, пэд; затем лёгкое движение
                  (бас на 1 и 3, пиццикато «умпа», бубенцы восьмыми, щётки, мелодия челесты);
                  блеск на kurtiny / krovli / zabor — глиссандо челесты; узоры на стекле — льдинки колокольчиков;
                  деревья — арфа волной; blist — мерцающий подъём колокольчиков;
  fin … конец     тёплый аккорд D(add9): пэд, арфа, колокольчики, бубенцы; мягкое затухание к концу ролика.
Громкость: под голосом (по каждой фразе голоса, по настоящему voice.mp3) музыка вместе с шумами на ≈19 дБ тише голоса,
мелодия челесты под голосом ещё на 6 дБ тише; вступление ≈ −8 дБ, пауза после строки 3 ≈ −10 дБ, финал ≈ −8 дБ
к среднему голосу; переходы — плавные (fade-in / fade-out).
Шумы (синтез, пик на кадр позже события): скрип иглы по доске на заставке; шелест листков календаря (dolgo−0,1,
dolgo+0,3, dvore+0,15); скрип иглы на бегу (sneg+0,1 … trete−0,15); «вжух» прыжка через луну (trete); треск сорок (sorok,
veselykh); шуршание раскатываемого ковра (L12 … kovrom); звон-блеск (blist).

Запуск: python3 make_music.py [--v0 3.2] [--outro 6.0] [--voice ../voice.mp3] [--out music.wav] [--stems папка]
(--stems — отладка: музыка и шумы отдельно и каждая шина после громкости.)
Читает ../timings.json (строки и слова) и events.json (время событий ролика, пишет video/build.py). Пишет music.wav
(48 кГц, 16 бит, стерео, длина = вступление + голос + финал, голоса в нём нет) и sfx.json (уровни и окна шумов —
для check_mix.py).
"""
import argparse
import json
import os
import subprocess
import sys
import wave

import numpy as np

HERE = os.path.dirname(os.path.abspath(__file__))
POEM = os.path.dirname(HERE)
SR = 48000
FRAME = 1 / 30

LINE_DB = -19.0     # музыка + шумы под фразой голоса, дБ к RMS этой фразы
INTRO_DB = -8.0     # вступление, к среднему голосу
PAUSE_DB = -10.0    # пауза после строки 3 (листок «3 января», Зима вскакивает)
FIN_DB = -8.0       # финальный аккорд
MEL_DUCK_DB = -6.0  # мелодия челесты под голосом
SFX_DB = {          # громкость шума: самое громкое окно 100 мс к голосу фразы, на которую он попал (вне голоса —
    # к среднему голосу), дБ
    "scratch_title": -22.0, "sheet": -21.0, "scratch_run": -27.0, "whoosh": -21.0, "magpie": -20.0,
    "carpet": -27.0, "glint": -21.0,
}

# ---------- аргументы и время ----------
with open(os.path.join(HERE, "events.json"), encoding="utf-8") as f:
    RAW = json.load(f)
with open(os.path.join(POEM, "timings.json"), encoding="utf-8") as f:
    TM = json.load(f)
ap = argparse.ArgumentParser(description="музыка и шумы к «В тот год осенняя погода…»")
ap.add_argument("--v0", "--intro", dest="v0", type=float, default=float(RAW["V0"]), help="вступление до голоса, с")
ap.add_argument("--outro", type=float, default=float(RAW["OUTRO"]), help="финал после голоса, с")
ap.add_argument("--voice", default=os.path.join(POEM, TM.get("voice", "voice.mp3")))
ap.add_argument("--out", default=os.path.join(HERE, "music.wav"))
ap.add_argument("--stems", help="папка для отладочных дорожек: музыка отдельно, шумы отдельно, шины до громкости")
args = ap.parse_args()
V0, OUTRO = args.v0, args.outro
if V0 < 2.0 or OUTRO < 3.5:
    sys.exit("вступление < 2 с или финал < 3,5 с: не хватит места заставке или финальному аккорду")
TOTAL = round(V0 + float(TM["voiceDuration"]) + OUTRO, 3)
N = int(round(TOTAL * SR))
LINES = [(V0 + l["start"], V0 + l["end"]) for l in TM["lines"]]
NL = len(LINES)
SHIFT = V0 - float(RAW["V0"])  # если вступление поменяли, а events.json ещё старый
EV = {k: float(v) + SHIFT for k, v in RAW.items() if k not in ("V0", "OUTRO", "total")}
for i, (s, e) in enumerate(LINES, 1):
    if f"L{i}" in EV and (abs(s - EV[f"L{i}"]) > 0.02 or abs(e - EV[f"E{i}"]) > 0.02):
        print(f"! строка {i}: timings.json и events.json расходятся — пересобери video/build.py", file=sys.stderr)
if abs(float(RAW.get("total", TOTAL)) + SHIFT - TOTAL) > 0.01 and SHIFT == 0:
    print(f"! длина в events.json {RAW.get('total')} ≠ {TOTAL}: финал другой, пересобери video/build.py", file=sys.stderr)
L = lambda n: LINES[n - 1][0]
E = lambda n: LINES[n - 1][1]
ev = lambda k, d=None: EV.get(k, d)

# фразы голоса: строки, разрезанные по паузам внутри строки ≥ 0,3 с (в строке 5 — после «ночь.»)
PHRASES = []  # (начало, конец, номер строки)
for ln in TM["lines"]:
    ws = ln.get("words") or [{"start": ln["start"], "end": ln["end"]}]
    s0 = ws[0]["start"]
    for a, b in zip(ws, ws[1:]):
        if b["start"] - a["end"] >= 0.3:
            PHRASES.append((V0 + s0, V0 + a["end"], ln["n"]))
            s0 = b["start"]
    PHRASES.append((V0 + s0, V0 + ws[-1]["end"], ln["n"]))

TA = 0.1                                  # первая доля музыки
SNEG = ev("sneg", L(4))                   # Зима распахивает плащ — начало погони
YANV = ev("yanvare", L(4) + 1.7)
TRETE = ev("trete", L(5) + 0.14)
NOCH = ev("noch", L(5) + 0.78)
PROSN = ev("prosn", L(5) + 1.75)
FIN = ev("fin", E(NL) + 0.9)
HOP0, HOP1 = YANV - 0.25, YANV + 0.15     # прыжок на крышу (как NR в video/src/scenes.js)
RIDGE = TRETE - 0.15                      # отрыв от конька — прыжок через луну
LAND = NOCH + 0.3                         # приземление за углом дома
T3 = E(3) + 0.15                          # листок «3 января» долетает до Зимы
FADE_S = min(2.6, 0.5 * (TOTAL - FIN))

rng = np.random.default_rng(1823)
db = lambda x: 10 ** (x / 20)
tt = lambda n: np.arange(n) / SR
rms = lambda x: float(np.sqrt(np.mean(np.square(x)) + 1e-20))
dB = lambda x: 20 * np.log10(max(x, 1e-12))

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


# ---------- фильтры через БПФ (с запасом нулей, чтобы хвост фильтра не заворачивался в начало) ----------
def filt(x, H, pad=4096):
    n = len(x)
    m = n + pad
    fr = np.fft.rfftfreq(m, 1 / SR)
    fr[0] = 1.0
    return np.fft.irfft(np.fft.rfft(x, m) * H(fr), m)[:n]


bp = lambda fc, w: (lambda f: np.exp(-0.5 * (np.log2(f / fc) / w) ** 2))
lpf = lambda fc, o=2: (lambda f: 1 / np.sqrt(1 + (f / fc) ** (2 * o)))
hpf = lambda fc, o=2: (lambda f: 1 / np.sqrt(1 + (fc / f) ** (2 * o)))
norm = lambda x: x / (np.max(np.abs(x)) + 1e-12)


def fconv(x, ir):
    m = 1 << (len(x) + len(ir) - 1).bit_length()
    return np.fft.irfft(np.fft.rfft(x, m) * np.fft.rfft(ir, m), m)[:len(x)]


def make_ir(rt60, length, seed, damp):
    """искусственный зал: затухающий шум (свой для каждого канала), предзадержка 18 мс, верха гаснут"""
    r = np.random.default_rng(seed)
    n = int(length * SR)
    t = tt(n)
    out = []
    for _ in range(2):
        x = filt(r.standard_normal(n) * np.exp(-6.9 * t / rt60), lpf(damp, 1))
        pre = int(0.018 * SR)
        x = np.concatenate([np.zeros(pre), x])[:n]
        k = int(0.012 * SR)
        x[pre:pre + k] *= np.linspace(0, 1, k)
        out.append(x / np.sqrt(np.sum(x ** 2)))
    return out


# ---------- шины ----------
BUSES = ("bass", "pizz", "harp", "mel", "bells", "sleigh", "perc", "pad")
BUS = {k: np.zeros((2, N)) for k in BUSES}


def stereo(x, pan=0.0):
    """моно → стерео с постоянной мощностью; pan может быть массивом той же длины"""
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
PLUCKS = {  # beta — точка щипка; tau — затухание основного тона на 220 Гц; ts — зависимость от высоты;
    # slope — насколько быстрее гаснут верхние гармоники; br — спад амплитуд; inh — негармоничность
    "pizz": dict(beta=0.14, tau=0.32, ts=0.45, slope=0.7, br=1.05, inh=3e-5, body="vln", snap=0.22, maxd=1.2),
    "stab": dict(beta=0.11, tau=0.17, ts=0.3, slope=0.9, br=0.95, inh=3e-5, body="vln", snap=0.35, maxd=0.6),
    "bass": dict(beta=0.2, tau=0.55, ts=0.3, slope=0.5, br=1.2, inh=1.2e-4, body="cb", snap=0.15, maxd=1.8),
    "harp": dict(beta=0.27, tau=0.9, ts=0.5, slope=0.35, br=1.35, inh=2e-5, body="harp", snap=0.06, maxd=3.0),
}
BODY = {  # резонансы корпуса
    "vln": lambda f: 0.45 + 0.9 * bp(290, 0.45)(f) + 0.7 * bp(980, 0.5)(f) + 0.5 * bp(2600, 0.6)(f) * lpf(6500)(f),
    "cb": lambda f: (0.5 + 1.0 * bp(105, 0.6)(f) + 0.5 * bp(420, 0.6)(f)) * lpf(2300)(f),
    "harp": lambda f: (0.7 + 0.6 * bp(400, 0.8)(f)) * lpf(5200)(f),
}
_PL = {}


def pluck(m, kind="pizz", hold=None):
    """щипок: гармоники k·f с амплитудой |sin(kπβ)|/k^br, верхние гаснут быстрее; щелчок пальца; корпус;
    hold — через сколько секунд струну глушат (стаккато «на цыпочках»)"""
    key = (kind, round(mi(m), 2), hold)
    if key in _PL:
        return _PL[key]
    P, f = PLUCKS[kind], hz(m)
    tau = P["tau"] * (220 / f) ** P["ts"]
    dur = min(P["maxd"], 5.5 * tau + 0.06)
    if hold is not None:
        dur = min(dur, hold + 0.22)
    n = int(dur * SR)
    t = tt(n)
    y = np.zeros(n)
    for k in range(1, 48):
        fk = k * f * np.sqrt(1 + P["inh"] * k * k)
        if fk > 12000:
            break
        a = abs(np.sin(np.pi * k * P["beta"])) / k ** P["br"]
        if a > 2e-3:
            y += a * np.sin(2 * np.pi * fk * t) * np.exp(-t / (tau / (1 + P["slope"] * (k - 1))))
    r = np.random.default_rng(int(mi(m) * 31) + len(kind))
    snap = filt(r.standard_normal(n) * np.exp(-t / 0.004), bp(min(5 * f, 4000), 0.9))
    y = filt(norm(y) + P["snap"] * norm(snap), BODY[P["body"]])
    y *= 1 - np.exp(-t / 0.0007)
    if hold is not None:
        y *= np.exp(-np.maximum(0, t - hold) / 0.03)
    fo = min(int(0.02 * SR), n // 4)
    y[-fo:] *= np.linspace(1, 0, fo)
    _PL[key] = norm(y)
    return _PL[key]


def damped(x, after):
    """заглушить звук через after секунд (демпфер челесты)"""
    t = tt(len(x))
    return x * np.exp(-np.maximum(0, t - after) / 0.12)


_CE = {}


def celesta(m):
    """челеста: почти чистый тон пластины с резонатором (+ пара с биением), слабые 2-й и 3-й, металлический 4,17,
    глухой стук войлочного молоточка"""
    key = round(mi(m), 2)
    if key not in _CE:
        f = hz(m)
        tau = float(np.clip(1.1 * (880 / f) ** 0.55, 0.3, 2.2))
        n = int(min(4.5 * tau + 0.05, 5.0) * SR)
        t = tt(n)
        y = np.zeros(n)
        for r_, a, d in ((1.0, 1.0, 1.0), (1.0016, 0.3, 0.85), (2.0, 0.14, 0.3), (3.01, 0.05, 0.16),
                         (4.17, 0.06, 0.08), (6.3, 0.025, 0.04)):
            if f * r_ < 17000:
                y += a * np.sin(2 * np.pi * f * r_ * t) * np.exp(-t / (tau * d))
        th = filt(np.random.default_rng(int(key)).standard_normal(n) * np.exp(-t / 0.003), lpf(1800))
        y = norm(y) + 0.12 * norm(th)
        y *= 1 - np.exp(-t / 0.0012)
        _CE[key] = norm(y)
    return _CE[key]


_GL = {}


def glock(m):
    """колокольчики: свободная стальная пластина 1 : 2,756 : 5,404 : 8,933, твёрдая колотушка"""
    key = round(mi(m), 2)
    if key not in _GL:
        f = hz(m)
        tau = float(np.clip(1.5 * (1568 / f) ** 0.4, 0.5, 2.6))
        n = int(min(4 * tau, 6.0) * SR)
        t = tt(n)
        y = np.zeros(n)
        for r_, a, d in ((1.0, 1.0, 1.0), (2.756, 0.38, 0.33), (5.404, 0.16, 0.14), (8.933, 0.07, 0.07)):
            if f * r_ < 18000:
                y += a * np.sin(2 * np.pi * f * r_ * t + r_) * np.exp(-t / (tau * d))
        ck = filt(np.random.default_rng(int(key) + 7).standard_normal(n) * np.exp(-t / 0.0012), bp(7000, 0.8))
        y = norm(y) + 0.25 * norm(ck)
        y *= 1 - np.exp(-t / 0.0005)
        _GL[key] = norm(y)
    return _GL[key]


def shake(seed):
    """встряска бубенцов: 10 шариковых звонков с разбросом удара 0–60 мс + шорох"""
    r = np.random.default_rng(seed)
    n = int(0.34 * SR)
    t = tt(n)
    y = np.zeros(n)
    for _ in range(10):
        f0 = r.uniform(4200, 6400)
        nj = int(0.24 * SR)
        tj = tt(nj)
        j = np.zeros(nj)
        for q, a, d in ((1, 1, 0.07), (1.47, 0.6, 0.05), (2.09, 0.4, 0.035), (2.61, 0.25, 0.025)):
            if f0 * q < 20000:
                j += a * np.sin(2 * np.pi * f0 * q * tj + r.uniform(0, 6.3)) * np.exp(-tj / d)
        i0 = int(min(r.exponential(0.013), 0.06) * SR)
        y[i0:i0 + nj] += r.uniform(0.35, 1.0) * j[: n - i0]
    y += 0.3 * norm(filt(r.standard_normal(n) * np.exp(-t / 0.02), bp(7500, 0.6))) * np.max(np.abs(y))
    y *= 1 - np.exp(-t / 0.0008)
    return norm(y)


SHAKES = [shake(500 + i) for i in range(6)]


def brush_tap(seed):
    r = np.random.default_rng(seed)
    n = int(0.3 * SR)
    t = tt(n)
    y = filt(r.standard_normal(n), lambda f: bp(3200, 1.2)(f) + 0.35 * bp(1100, 0.8)(f))
    return norm(y * (1 - np.exp(-t / 0.002)) * (np.exp(-t / 0.04) + 0.15 * np.exp(-t / 0.15)))


TAPS = [brush_tap(600 + i) for i in range(4)]


def wood(f0):
    """деревянная коробочка: тик (высокая) / так (ниже)"""
    n = int(0.12 * SR)
    t = tt(n)
    y = np.sin(2 * np.pi * f0 * t) * np.exp(-t / 0.02) + 0.35 * np.sin(2 * np.pi * 2.41 * f0 * t) * np.exp(-t / 0.01)
    y += 0.3 * norm(filt(np.random.default_rng(int(f0)).standard_normal(n) * np.exp(-t / 0.0015), bp(3 * f0, 0.7)))
    return norm(y * (1 - np.exp(-t / 0.0004)))


TICK, TOCK = wood(1250), wood(880)


def tom(f0=96.0):
    n = int(0.6 * SR)
    t = tt(n)
    f = f0 * (1 + 0.4 * np.exp(-t / 0.018))
    body = np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-t / 0.17)
    skin = 0.25 * norm(filt(np.random.default_rng(int(f0)).standard_normal(n) * np.exp(-t / 0.01), bp(1000, 1.0)))
    return norm(np.tanh(1.3 * (body + skin)))


TOM = tom()


def timp(m, dec=1.0, seed=0):
    """литавра: моды мембраны 1 : 1,505 : 1,99 : 2,44 : 2,9, тон чуть оседает после удара, мягкая колотушка"""
    f = hz(m)
    n = int(2.4 * dec * SR)
    t = tt(n)
    ff = f * (1 + 0.012 * np.exp(-t / 0.05))
    ph = 2 * np.pi * np.cumsum(ff) / SR
    y = np.zeros(n)
    for r_, a, d in ((1.0, 1.0, 0.9), (1.505, 0.55, 0.6), (1.99, 0.32, 0.45), (2.44, 0.18, 0.33), (2.9, 0.1, 0.25)):
        y += a * np.sin(r_ * ph) * np.exp(-t / (d * dec))
    ml = filt(np.random.default_rng(900 + seed).standard_normal(n) * np.exp(-t / 0.006), lpf(900))
    return norm(norm(y) + 0.35 * norm(ml))


def pad(notes, dur, att=0.6, rel=1.0, bright=1800.0):
    """струнный пэд: три расстроенных голоса на ноту (−8, 0, +8 центов, разведены по каналам), пила через
    аддитивный синтез с мягким срезом верхов, лёгкое вибрато; стерео"""
    n = int(dur * SR)
    t = tt(n)
    out = np.zeros((2, n))
    for j, m in enumerate(notes):
        f = hz(m)
        for det, wl, wr in ((-8, 0.9, 0.3), (0, 0.6, 0.6), (8, 0.3, 0.9)):
            fd = f * 2 ** (det / 1200)
            vib = 1 + 0.0025 * np.sin(2 * np.pi * (4.7 + 0.37 * j) * t + j + det)
            ph = 2 * np.pi * fd * np.cumsum(vib) / SR
            y = np.zeros(n)
            for k in range(1, 40):
                if k * fd > 8000:
                    break
                y += np.sin(k * ph) / k / (1 + (k * fd / bright) ** 2)
            out[0] += wl * y
            out[1] += wr * y
    env = np.ones(n)
    na, nr = int(min(att, dur / 2) * SR), int(min(rel, dur / 2) * SR)
    env[:na] = 0.5 - 0.5 * np.cos(np.linspace(0, np.pi, na))
    env[n - nr:] *= 0.5 + 0.5 * np.cos(np.linspace(0, np.pi, nr))
    return out * env / (3 * len(notes))


# ---------- ночь: сетка от TA до sneg (целое число тактов 4/4) ----------
n_n = max(4, int(round((SNEG - TA) / 0.565 / 4)) * 4)
BN = (SNEG - TA) / n_n                    # ≈0,57 с → ♩≈105
EN = BN / 2                               # восьмая
NBARS = n_n // 4
bn = lambda b: TA + b * BN

NCH = {  # бас: корень, квинта, терция; ds — двойной щипок скрипок; tri — трезвучие для погони
    "Dm": dict(r=38, f=33, th=41, ds=(65, 69), tri=(62, 65, 69)),
    "Bb": dict(r=34, f=41, th=38, ds=(62, 65), tri=(58, 62, 65)),
    "Gm": dict(r=31, f=38, th=34, ds=(58, 62), tri=(55, 58, 62)),
    "A": dict(r=33, f=40, th=37, ds=(61, 64), tri=(57, 61, 64)),
    "A7": dict(r=33, f=40, th=37, ds=(61, 67), tri=(57, 61, 67)),
    "C": dict(r=36, f=43, th=40, ds=(64, 67), tri=(60, 64, 67)),
}
night = [["Dm", "Bb", "Gm", "A"][i % 4] for i in range(NBARS - 1)] + ["Dm|A7"]
ACC = [ev("zhdala1", L(3) + 0.69), ev("zhdala2", L(3) + 1.51)]  # «ждала, ждала»
near_acc = lambda t: any(a - 0.12 <= t <= a + 0.15 for a in ACC)


def approach(cur, nxt):
    """хроматический подход к следующему корню: на полтона сверху, а если совпадёт с текущей нотой — снизу"""
    return nxt + 1 if nxt + 1 != cur else nxt - 1


for bi, name in enumerate(night):
    t0 = bn(4 * bi)
    first = name.split("|")[0]
    c = NCH[first]
    nxt = NCH[night[bi + 1].split("|")[0]]["r"] if bi + 1 < NBARS else None
    last = bi == NBARS - 1
    # контрабас на цыпочках: корень . квинта . корень . терция подход
    seq = [(0, c["r"]), (2, c["f"]), (4, c["r"]), (6, c["th"])]
    if nxt is not None:
        seq.append((7, approach(c["th"], nxt)))
    for pos, m in seq:
        tn = t0 + pos * EN
        if last and pos >= 4:
            continue
        if near_acc(tn):
            continue
        put("bass", tn, pluck(m, "bass", hold=0.1), pan=0.05, g=0.36 * (1.0 if pos == 0 else 0.8))
    # скрипки: тихие двойные щипки на «и» первой и третьей доли
    for pos in (1, 5):
        tn = t0 + pos * EN
        if (last and pos >= 4) or near_acc(tn):
            continue
        for k, m in enumerate(c["ds"]):
            put("pizz", tn + 0.006 * k, pluck(m, "pizz"), pan=-0.3 + 0.2 * k, g=0.19)
    # щётки: касание на 2 и 4
    for pos in (2, 6):
        tn = t0 + pos * EN
        if (last and pos >= 4) or near_acc(tn):
            continue
        put("perc", tn, TAPS[(bi + pos) % 4], pan=-0.25, g=0.1)
    # часы «тик-так» на каждую долю — от первой строки до конца строки 3
    for beat in range(4):
        tn = t0 + beat * BN
        if L(1) - 0.2 <= tn <= E(3) - 0.05 and not any(abs(tn - a) < 0.08 for a in ACC):
            put("perc", tn, TICK if beat % 2 == 0 else TOCK, pan=0.35, g=0.07)
    if last:  # ля на третьей доле держим — дальше пауза
        put("bass", t0 + 2 * BN, pluck(NCH["A7"]["r"], "bass"), pan=0.05, g=0.4)

# мах щётки по кругу (раз в две доли) — от вступления до паузы
s0, s1 = TA, E(3) + 0.3
n = int((s1 - s0) * SR)
ph = (tt(n)) / (2 * BN)
sw = filt(rng.standard_normal(n), bp(2800, 1.2)) * (0.35 + 0.65 * (0.5 - 0.5 * np.cos(2 * np.pi * ph)))
k = int(0.3 * SR)
sw[:k] *= np.linspace(0, 1, k)
sw[-k:] *= np.linspace(1, 0, k)
put("perc", s0, sw / rms(sw), pan=-0.15, g=0.012)

# челеста-загадка во вступлении (доли от TA), гармонический ре минор
INTRO_CEL = [(0.5, "A5", .5), (1, "D6", .5), (1.5, "F6", .25), (1.75, "E6", .25), (2, "C#6", 1), (3, "D6", .5),
             (3.5, "A5", .5), (4, "F6", .5), (4.5, "D6", .5), (5, "Bb5", 1)]
for b, m, d in INTRO_CEL:
    if bn(b) < L(1) - 0.1:
        put("mel", bn(b), damped(celesta(m), d * BN + 0.25), pan=0.2, g=0.3)
# эхо челесты в паузах между строками 1–2 и 2–3
for (ga, gb), notes in (((E(1), L(2)), ("D6", "A5")), ((E(2), L(3)), ("E6", "C#6"))):
    tq = TA + np.ceil((ga + 0.02 - TA) / EN) * EN
    for m in notes:
        if tq < gb - 0.03:
            put("mel", tq, damped(celesta(m), EN + 0.2), pan=0.25, g=0.24)
        tq += EN
# два нетерпеливых акцента: A7, затем выше и острее C♯°7; стук тома; после второго — «вздох»
for a, chord, bass_n, g in ((ACC[0], (57, 61, 67, 76), 33, 0.24), (ACC[1], (61, 64, 67, 70, 73), 38, 0.27)):
    for k, m in enumerate(chord):
        put("pizz", a + 0.004 * k, pluck(m, "stab"), pan=-0.35 + 0.18 * k, g=g)
    put("bass", a, pluck(bass_n, "bass", hold=0.16), pan=0.05, g=0.55)
    put("perc", a, TOM, pan=0.1, g=0.22)
for dt, m in ((0.45, "F5"), (0.8, "E5")):
    put("mel", ACC[1] + dt, damped(celesta(m), 0.45), pan=0.2, g=0.22)

# пауза после строки 3: «дзинь» листка, тремоло литавр с крещендо, разбег пиццикато
put("bells", T3, glock("A6"), pan=0.3, g=0.2)
put("mel", T3, celesta("A5"), pan=0.3, g=0.2)
r0, r1 = E(3) - 0.12, SNEG - 0.03
tr = r0
j = 0
while tr < r1:
    u = (tr - r0) / (r1 - r0)
    put("perc", tr, timp("A2", 0.55, j % 5), pan=-0.1, g=0.32 * (0.18 + 0.82 * u ** 2) * (1.0 if j % 2 else 0.85))
    tr += 1 / 14 + rng.uniform(-0.006, 0.006)
    j += 1
for j, m in enumerate((57, 61, 64, 67, 69, 73)):
    put("pizz", SNEG - 0.42 + j * 0.068, pluck(m, "pizz"), pan=-0.4 + 0.15 * j, g=0.14 + 0.03 * j)

# ---------- погоня: sneg … ridge, ускорение ♩≈105 → 150 ----------
BC1 = 0.40
grid = np.arange(SNEG, RIDGE, 0.0005)
phase = np.concatenate([[0.0], np.cumsum(0.0005 / (BN + (BC1 - BN) * (grid[:-1] - SNEG) / (RIDGE - SNEG)))])
n_beats_c = phase[-1]
CHASE = ["Dm", "Dm", "Bb", "Bb", "C", "C", "Dm", "Dm"]
chase_ch = lambda b: "A7" if b >= int(n_beats_c) - 1 else CHASE[b % 8]
on16 = np.interp(np.arange(0, int(n_beats_c * 4) + 1) / 4, phase, grid)
for k, tn in enumerate(on16):
    if tn > RIDGE - 0.03:
        break
    b, j = k // 4, k % 4
    c = NCH[chase_ch(b)]
    u = (tn - SNEG) / (RIDGE - SNEG)
    cres = 0.72 + 0.28 * u
    hi = [c["tri"][0] + 12, c["tri"][2], c["tri"][1] + 12, c["tri"][2]]
    put("pizz", tn, pluck(hi[j], "pizz"), pan=-0.35 + 0.22 * j, g=0.3 * cres * (1.0 if j == 0 else 0.65 if j == 2 else 0.5))
    if j in (0, 2):
        put("bass", tn, pluck(c["r"] + (12 if j == 2 else 0), "bass", hold=0.12), pan=0.05, g=0.36 * cres)
    put("perc", tn, TAPS[k % 4], pan=-0.25, g=0.075 * cres * (1.0, 0.45, 0.75, 0.45)[j])
    if j == 0:
        put("perc", tn, TOM, pan=0.1, g=0.16 * cres * (1.0 if b % 2 == 0 else 0.8))
    if rng.random() < 0.5:  # колокольчики-блёстки за иглой
        put("bells", tn + rng.uniform(0, 0.03), glock(rng.choice([86, 89, 91, 93, 96, 98])),
            pan=float(rng.uniform(-0.7, 0.7)), g=float(rng.uniform(0.05, 0.11)))
# снег из плаща: каскад колокольчиков вниз; удар начала погони
for j, m in enumerate((98, 96, 93, 91, 89, 86, 84, 81, 79, 77)):
    put("bells", SNEG - 0.05 + j * 0.09, glock(m), pan=0.5 - 0.1 * j, g=0.17 * (1 - 0.06 * j))
put("bass", SNEG, pluck(38, "bass"), pan=0.05, g=0.35)
# прыжок на крышу — взлёт челесты
for j, m in enumerate(("A5", "C6", "D6", "F6")):
    put("bells", HOP1 - 0.21 + j * 0.07, celesta(m), pan=0.1 + 0.1 * j, g=0.16 + 0.03 * j)

# ---------- прыжок через луну: ridge … land ----------
APEX = (RIDGE + LAND) / 2
up = (69, 73, 76, 79, 81, 85, 88, 91, 93)
for j, m in enumerate(up):
    put("harp", RIDGE + (APEX - RIDGE) * j / len(up), pluck(m, "harp"), pan=-0.5 + 0.1 * j, g=0.24)
put("bells", APEX, glock("A6"), pan=0.2, g=0.18)
down = (91, 88, 85, 81, 79, 76, 73, 69)
for j, m in enumerate(down):
    put("harp", APEX + 0.05 + (LAND - 0.1 - APEX - 0.05) * j / (len(down) - 1), pluck(m, "harp"), pan=0.4 - 0.1 * j,
        g=0.22 - 0.012 * j)
put("pad", RIDGE, pad([57, 61, 64, 67], LAND - RIDGE + 0.35, att=0.2, rel=0.3, bright=2600), g=1.6)
put("bass", RIDGE, pluck(33, "bass"), pan=0.05, g=0.42)
# приземление
put("bass", LAND, pluck(38, "bass"), pan=0.05, g=0.55)
put("bass", LAND + 0.004, pluck(50, "bass"), pan=0.05, g=0.3)
put("perc", LAND, timp("D2", 1.0, 3), pan=0.0, g=0.35)
for k, m in enumerate((62, 65, 69, 74)):
    put("pizz", LAND + 0.005 * k, pluck(m, "stab"), pan=-0.3 + 0.2 * k, g=0.2)

# ---------- утро: сетка от prosn до fin, ре мажор ----------
n_m = max(8, int(round((FIN - PROSN) / 0.495 / 4)) * 4)
BM = (FIN - PROSN) / n_m                 # ≈0,49 с → ♩≈121
MBARS = n_m // 4
bm = lambda b: PROSN + b * BM
MCH = {  # r — бас на 1, f — бас на 3, tri — трезвучие (плинк tri[0]+12, двойной щипок tri[1], tri[2])
    "D": dict(r=38, f=45, tri=(62, 66, 69)), "G": dict(r=43, f=38, tri=(62, 67, 71)),
    "A": dict(r=45, f=40, tri=(61, 64, 69)), "Bm": dict(r=35, f=42, tri=(62, 66, 71)),
    "D/F#": dict(r=42, f=45, tri=(62, 66, 69)), "Em7": dict(r=40, f=47, tri=(62, 67, 71)),
    "A7": dict(r=45, f=40, tri=(61, 64, 67)), "G/D": dict(r=38, f=43, tri=(62, 67, 71)),
    "A/D": dict(r=38, f=45, tri=(61, 64, 69)),
}
M_MID = ["D", "G", "A", "Bm", "G", "D/F#"]
M_TAIL = ["Em7|A7", "D", "G|A"]
MEL_MID = [  # мелодия челесты на такт: (доля, нота, длина в долях)
    [(0, "A5", .5), (.5, "D6", .5), (1, "F#6", 1), (2, "E6", .5), (2.5, "D6", .5), (3, "A5", 1)],
    [(0, "B5", 1.5), (1.5, "G5", .5), (2, "D6", 2)],
    [(0, "C#6", .5), (.5, "E6", .5), (1, "A6", 1.5), (2.5, "G6", .5), (3, "E6", 1)],
    [(0, "D6", 1), (1, "B5", .5), (1.5, "D6", .5), (2, "F#6", 1.5), (3.5, "E6", .5)],
    [(0, "D6", .25), (.25, "E6", .25), (.5, "D6", .5), (1, "B5", .5), (1.5, "G5", .5), (2, "D6", .25),
     (2.25, "E6", .25), (2.5, "D6", .5), (3, "G6", 1)],
    [(0, "F#6", 1.5), (1.5, "E6", .5), (2, "D6", 1), (3, "A5", 1)],
]
MEL_TAIL = [[(0, "G6", 1), (1, "E6", .5)],
            [(0, "F#6", 1), (1, "A6", 1), (2, "F#6", .5), (2.5, "E6", .5), (3, "D6", 1)],
            [(0, "B5", 1), (1, "D6", 1), (2, "C#6", 1), (3, "E6", 1)]]
nmid = max(0, MBARS - 2 - len(M_TAIL))
mplan = ["D", "G/D|A/D"] + [M_MID[i % 6] for i in range(nmid)] + M_TAIL
mmel = [None, None] + [MEL_MID[i % 6] for i in range(nmid)] + MEL_TAIL
DMAJ = {2, 4, 6, 7, 9, 11, 1}

# пробуждение (такты 0–1): глиссандо арфы, колокольчики, бубенцы, пэд
for j, m in enumerate((50, 54, 57, 62, 66, 69, 74, 78, 81, 86)):
    put("harp", PROSN - 0.08 + j * 0.065, pluck(m, "harp"), pan=-0.5 + 0.1 * j, g=0.2 + 0.006 * j)
put("sleigh", PROSN + 0.05, SHAKES[0], pan=0.45, g=0.24)
put("sleigh", bm(2), SHAKES[1], pan=0.45, g=0.14)
for b, m in ((1, "A5"), (2, "D6"), (3, "F#6")):
    put("bells", bm(b), glock(m), pan=0.25, g=0.15)
put("pad", PROSN, pad([50, 57, 62, 66], 4 * BM + 0.4, att=0.7, rel=0.4), g=1.0)
put("pad", bm(4), pad([50, 55, 59, 62], 2 * BM + 0.3, att=0.25, rel=0.3), g=0.9)
put("pad", bm(6), pad([50, 57, 61, 64], 2 * BM + 0.3, att=0.25, rel=0.3), g=0.9)
put("bass", PROSN, pluck(38, "bass"), pan=0.05, g=0.3)
put("bass", bm(4), pluck(38, "bass"), pan=0.05, g=0.3)
put("bass", bm(6), pluck(33, "bass"), pan=0.05, g=0.28)
for b, m, d in ((4, "D6", 1), (5, "B5", .5), (5.5, "D6", .5), (6, "E6", 1), (7, "C#6", 1)):
    put("mel", bm(b), damped(celesta(m), d * BM + 0.25), pan=0.2, g=0.28)
for b, m in ((6.5, "A4"), (7, "B4"), (7.5, "C#5")):
    put("pizz", bm(b), pluck(m, "pizz"), pan=-0.25, g=0.18)

# лёгкое движение (такты 2 … MBARS−1)
for bi in range(2, MBARS):
    t0 = bm(4 * bi)
    halves = mplan[bi].split("|")
    nxt = MCH[mplan[bi + 1].split("|")[0]]["r"] if bi + 1 < MBARS else 38
    for hi_, name in enumerate(halves):
        c = MCH[name]
        hb = 4 // len(halves)
        for beat in range(hi_ * hb, (hi_ + 1) * hb):
            tb = t0 + beat * BM
            if beat % 2 == 0:  # бас на 1 и 3
                m = c["r"] if (beat == 0 or len(halves) > 1) else c["f"]
                put("bass", tb, pluck(m, "bass", hold=0.32), pan=0.05, g=0.32 if beat == 0 else 0.26)
            else:  # двойной щипок на 2 и 4
                for k, m in enumerate(c["tri"][1:]):
                    put("pizz", tb + 0.005 * k, pluck(m, "pizz"), pan=-0.3 + 0.25 * k, g=0.2)
                put("perc", tb, TAPS[(bi + beat) % 4], pan=-0.2, g=0.09)
            put("pizz", tb + BM / 2, pluck(c["tri"][0] + 12, "pizz"), pan=0.3, g=0.13)  # плинк на «и»
            for e2 in range(2):  # бубенцы восьмыми, ярче на 2 и 4
                put("sleigh", tb + e2 * BM / 2, SHAKES[(4 * bi + 2 * beat + e2) % 6], pan=0.45,
                    g=0.15 * ((0.85 if beat % 2 else 0.55) if e2 == 0 else 0.32))
    if len(halves) == 1 and bi + 1 < MBARS:  # проходящая нота баса к следующему такту
        pn = next((nxt + d for d in (-1, 2, 1, -2) if (nxt + d) % 12 in DMAJ), nxt)
        put("bass", t0 + 3.5 * BM, pluck(pn, "bass", hold=0.18), pan=0.05, g=0.2)
    for b, m, d in mmel[bi] or []:
        put("mel", t0 + b * BM, damped(celesta(m), d * BM + 0.25), pan=0.2 * np.sin(b + bi), g=0.28)
# мах щётки в утреннем движении
s0, s1 = bm(8), FIN
n = int((s1 - s0) * SR)
ph = tt(n) / (2 * BM)
sw = filt(rng.standard_normal(n), bp(3000, 1.2)) * (0.35 + 0.65 * (0.5 - 0.5 * np.cos(2 * np.pi * ph)))
k = int(0.4 * SR)
sw[:k] *= np.linspace(0, 1, k)
sw[-k:] *= np.linspace(1, 0, k)
put("perc", s0, sw / rms(sw), pan=-0.15, g=0.01)

# блеск на «куртины», «кровли», «забор»: глиссандо челесты вверх, верхняя нота — колокольчик
PENT = [m for m in range(60, 104) if m % 12 in (2, 4, 6, 9, 11)]
for key, top in (("kurtiny", 93), ("krovli", 95), ("zabor", 98)):
    te = ev(key)
    if te is None:
        continue
    i = PENT.index(top)
    run = PENT[i - 6:i + 1]
    for j, m in enumerate(run):
        put("bells", te + FRAME - (len(run) - 1 - j) * 0.03, celesta(m), pan=-0.3 + 0.1 * j, g=0.1 + 0.02 * j)
    put("bells", te + FRAME, glock(top), pan=0.35, g=0.16)
# узоры на стекле (строка 9): льдинки — редкие высокие колокольчики
tq = L(9) - 0.1
while tq < E(9) + 0.35:
    put("bells", tq, glock(int(rng.choice([93, 95, 97, 100, 102]))), pan=float(rng.uniform(-0.6, 0.6)),
        g=float(rng.uniform(0.05, 0.09)))
    tq += float(rng.uniform(0.17, 0.32))
# деревья в серебре: арфа волной вверх
if ev("derevya") is not None:
    for j, m in enumerate((59, 62, 66, 71, 74, 78, 83, 86)):
        put("harp", ev("derevya") - 0.1 + j * 0.15, pluck(m, "harp"), pan=-0.5 + 0.13 * j, g=0.15)
# «блистательным»: мерцающий подъём — тремоло колокольчиков, обе ноты пары растут
if ev("blist") is not None:
    sc = [m for m in range(79, 106) if m % 12 in DMAJ]
    t_b0, t_b1 = ev("blist") - 0.2, ev("blist") + 1.0
    nn = 26
    for j in range(nn):
        u = j / (nn - 1)
        m = sc[min(len(sc) - 1, j // 2 + (2 if j % 2 else 0))]
        put("bells", t_b0 + (t_b1 - t_b0) * u, glock(m), pan=-0.5 + u, g=0.05 + 0.09 * np.sin(np.pi * min(1, u * 1.3)) ** 0.7)
# солнце: тёплый пэд в двух последних тактах перед финалом
put("pad", bm(4 * (MBARS - 2)), pad([50, 57, 62, 66], 4 * BM + 0.3, att=0.9, rel=0.3), g=0.7)
put("pad", bm(4 * (MBARS - 1)), pad([43, 55, 59, 62], 2 * BM + 0.25, att=0.2, rel=0.25), g=0.85)
put("pad", bm(4 * (MBARS - 1) + 2), pad([45, 52, 57, 61, 64], 2 * BM + 0.3, att=0.2, rel=0.3), g=0.9)

# ---------- финал: тёплый D(add9) до конца ролика ----------
dur_f = TOTAL - FIN
put("pad", FIN, pad([38, 50, 57, 62, 66, 69, 76], dur_f + 0.1, att=0.45, rel=0.2), g=1.3)
for j, m in enumerate((38, 45, 50, 54, 57, 62, 66, 69, 74, 78, 81, 86)):
    put("harp", FIN - 0.02 + j * 0.05, pluck(m, "harp"), pan=-0.5 + 0.09 * j, g=0.2)
put("bass", FIN, pluck(38, "bass"), pan=0.05, g=0.45)
put("perc", FIN, timp("D2", 1.4, 4), pan=0.0, g=0.22)
for dt, m, g in ((0.0, "D6", 0.2), (0.25, "F#6", 0.17), (0.5, "A6", 0.16), (1.0, "D7", 0.14), (1.9, "A6", 0.1)):
    put("bells", FIN + dt, glock(m), pan=0.3 - 0.15 * (dt > 0.6), g=g)
for dt, m in ((1.4, "A5"), (2.2, "F#5"), (3.0, "D6")):
    if FIN + dt < TOTAL - 0.8:
        put("mel", FIN + dt, celesta(m), pan=0.15, g=0.22)
for dt, g in ((0.0, 0.24), (1.0, 0.14), (2.0, 0.08)):
    put("sleigh", FIN + dt, SHAKES[2 + int(dt)], pan=0.45, g=g)

# ---------- зал ----------
IR_L = make_ir(2.1, 2.6, 11, 5200)   # ночной воздух: челеста, колокольчики, арфа, пэд
IR_S = make_ir(0.55, 0.8, 12, 7000)  # комната: бас, ударные, бубенцы
for name, send, ir in (("pizz", 0.3, IR_L), ("harp", 0.4, IR_L), ("mel", 0.45, IR_L), ("bells", 0.45, IR_L),
                       ("pad", 0.5, IR_L), ("bass", 0.12, IR_S), ("perc", 0.18, IR_S), ("sleigh", 0.25, IR_S)):
    BUS[name] = BUS[name] + send * np.vstack([fconv(BUS[name][0], ir[0]), fconv(BUS[name][1], ir[1])])
fi = int(0.01 * SR)
for name in BUSES:
    BUS[name][:, :fi] *= np.linspace(0, 1, fi)


# ---------- голос ----------
def load_voice():
    if not os.path.exists(args.voice):
        sys.exit(f"нет голоса {args.voice}")
    raw = subprocess.run(["ffmpeg", "-v", "error", "-i", args.voice, "-f", "f32le", "-ac", "1", "-ar", str(SR), "-"],
                         capture_output=True, check=True).stdout
    v = np.frombuffer(raw, dtype=np.float32).astype(np.float64)
    out = np.zeros(N)
    i0 = int(round(V0 * SR))
    out[i0:i0 + len(v)] = v[: N - i0]
    return out


VOICE = load_voice()
sl = lambda a, b: slice(max(0, int(round(a * SR))), min(N, int(round(b * SR))))
V_PH = [rms(VOICE[sl(s, e)]) for s, e, _ in PHRASES]
V_MEAN = rms(np.concatenate([VOICE[sl(s, e)] for s, e, _ in PHRASES]))

# мелодия челесты под голосом тише: огибающая активности голоса (окна 10 мс, подъём 30 мс, спад 250 мс,
# в обе стороны — чтобы мелодия уходила чуть раньше слова)
hop = int(0.01 * SR)
vf = np.sqrt(np.add.reduceat(VOICE ** 2, np.arange(0, N, hop)) / hop)
act = (vf > V_MEAN * db(-24)).astype(float)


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
duck = np.interp(tt(N), np.arange(len(duck)) * hop / SR, duck)
BUS["mel"] *= 1 - np.clip(duck, 0, 1) * (1 - db(MEL_DUCK_DB))
MUS = sum(BUS.values())
mono = lambda x: 0.5 * (x[0] + x[1])

# ---------- шумы ----------
SFX = np.zeros((2, N))
SFX_LOG = []


def peak100(x):
    n = int(0.1 * SR)
    p = np.convolve(x ** 2, np.ones(n) / n, mode="same")
    return float(np.sqrt(p.max())), int(np.argmax(p))


def place(name, what, t_event, x, pan=0.0, span=False):
    """x — моно или стерео. Обычный шум: самое громкое окно 100 мс — на t_event + кадр.
    span=True — протяжный шум (скрип, ковёр): начало клипа на t_event + кадр."""
    xm = x if x.ndim == 1 else mono(x)
    lvl, ipk = peak100(xm)
    start = t_event + FRAME - (0 if span else ipk / SR)
    tpk = start + ipk / SR
    ref = next((V_PH[i] for i, (s, e, _) in enumerate(PHRASES) if s - 0.15 <= tpk <= e + 0.15), V_MEAN)
    g = ref * db(SFX_DB[name]) / lvl
    cut = max(0, int(round(-start * SR)))
    put(SFX, max(start, 0.0), (x[cut:] if x.ndim == 1 else x[:, cut:]) * g, pan=pan)
    SFX_LOG.append({"name": name, "what": what, "event": round(t_event, 3), "start": round(max(start, 0.0), 3),
                    "peak": round(start + ipk / SR, 3), "end": round(start + xm.size / SR, 3),
                    "db_to_voice": SFX_DB[name], "voice_ref": "фраза" if ref is not V_MEAN else "средний"})


def smooth(x, sec):
    k = max(1, int(sec * SR))
    return np.convolve(x, np.ones(k) / k, mode="same")


def io_speed(t, a, b):
    """скорость движения с easeIO на отрезке a…b (0…1)"""
    u = np.clip((t - a) / (b - a), 0, 1)
    d = np.where(u < 0.5, 12 * u * u, 3 * (2 - 2 * u) ** 2) / 3
    return np.where((t >= a) & (t <= b), d, 0.0)


def out_speed(t, a, b):
    u = np.clip((t - a) / (b - a), 0, 1)
    return np.where((t >= a) & (t <= b), (1 - u) ** 2, 0.0)


def scratch(env, seed, squeal=2900.0):
    """игла по лаку: «прилип-сорвался» — щелчки с плавающей частотой (быстрее, когда игла несётся),
    шипение стружки, едва слышный писк; env — сила нажима/скорость 0…1"""
    r = np.random.default_rng(seed)
    n = len(env)
    imp = np.zeros(n)
    i = 0
    while i < n:
        s = env[i]
        if s > 0.03:
            imp[i] = r.uniform(0.4, 1.0) * (0.3 + 0.7 * s) * r.choice([-1, 1])
        i += max(1, int(SR / (150 + 260 * s) * r.uniform(0.5, 1.5)))
    cr = filt(imp, lambda f: bp(3600, 0.5)(f) + 0.7 * bp(6400, 0.4)(f))
    hs = filt(r.standard_normal(n), bp(5200, 0.8)) * env
    t = tt(n)
    sq = np.sin(2 * np.pi * np.cumsum(squeal * (1 + 0.03 * np.sin(2 * np.pi * 3.3 * t))) / SR) * env ** 2
    return norm(cr) + 0.3 * norm(hs) + 0.06 * sq


# 1. скрип иглы на заставке: рамка (0–1,6), «В ТОТ ГОД» (0,15–1,25), «ОСЕННЯЯ ПОГОДА…» (0,85–1,95),
#    подпись (1,75–2,45) — как drawTitleSet в video/src/sets.js
n = int(2.6 * SR)
t = tt(n)
s_fr, s1_, s2_, s3_ = out_speed(t, 0.0, 1.6), io_speed(t, 0.15, 1.25), io_speed(t, 0.85, 1.95), out_speed(t, 1.75, 2.45)
env = np.clip(0.4 * s_fr ** 0.6 + s1_ ** 0.6 + s2_ ** 0.6 + 0.8 * s3_ ** 0.6, 0, 1)
active = ((t > 0.0) & (t < 2.45)).astype(float)
env = smooth(np.maximum(env, 0.15 * active), 0.02) * (0.65 + 0.35 * np.abs(np.sin(2 * np.pi * 6.5 * t)))
uu = lambda a, b: np.clip((t - a) / (b - a), 0, 1)
pan = np.where(s3_ > 0, -0.45 + 0.9 * uu(1.75, 2.45), np.where(s2_ > 0, -0.4 + 0.8 * uu(0.85, 1.95),
               np.where(s1_ > 0, -0.3 + 0.6 * uu(0.15, 1.25), 0.0)))
place("scratch_title", "игла процарапывает название", 0.0, stereo(scratch(env, 21), smooth(pan, 0.05)), span=True)


# 2. листки календаря: отрыв (плотный треск) + трепет листка
def sheet(seed, fc):
    r = np.random.default_rng(seed)
    n = int(0.85 * SR)
    t = tt(n)
    imp = (r.random(n) < 0.06) * r.standard_normal(n)
    tear = filt(imp, lambda f: bp(fc * 1.6, 0.9)(f) + 0.5 * bp(fc * 3, 0.6)(f))
    tear *= np.minimum(1, t / 0.012) * np.exp(-np.maximum(0, t - 0.012) / 0.035)
    fl = filt(r.standard_normal(n), bp(fc, 0.8))
    am = np.abs(np.sin(np.cumsum(2 * np.pi * (13 + 4 * np.sin(2 * np.pi * 1.3 * t))) / SR)) ** 2
    fl *= am * np.clip((t - 0.04) / 0.05, 0, 1) * np.exp(-np.maximum(0, t - 0.08) / 0.22)
    return norm(tear) + 0.45 * norm(fl)


for j, (key, dt, fc, pn) in enumerate((("dolgo", -0.1, 1700, 0.5), ("dolgo", 0.3, 1500, -0.5),
                                       ("dvore", 0.15, 1900, 0.45))):
    if ev(key) is not None:
        place("sheet", f"листок календаря {j + 1}/3 отрывается", ev(key) + dt, sheet(30 + j, fc), pan=pn)

# 3. скрип иглы на бегу: sneg+0,1 … ridge; на прыжке на крышу игла в воздухе
a0, a1 = SNEG + 0.1, RIDGE
n = int((a1 - a0 + 0.1) * SR)
t = tt(n) + a0
env = (0.6 + 0.4 * np.abs(np.sin(2 * np.pi * 4.2 * (t - a0)))) * np.clip((t - a0) / 0.08, 0, 1) * np.clip((a1 - t) / 0.06, 0, 1)
env *= 1 - 0.85 * ((t > HOP0 + 0.03) & (t < HOP1 - 0.03))
place("scratch_run", "игла Зимы чертит снег на бегу", a0, scratch(smooth(env, 0.03), 41, squeal=3300.0), pan=0.1, span=True)


# 4. «вжух» прыжка через луну: шум, полоса которого взлетает и опадает, слева направо
def multiband(noise, fc_t, width=0.5):
    out = np.zeros_like(noise)
    for c in 250 * 2 ** np.arange(0, 5.01, 0.5):
        w = np.exp(-0.5 * (np.log2(fc_t / c) / width) ** 2)
        out += filt(noise, bp(c, 0.35)) * w
    return out


n = int(1.0 * SR)
t = tt(n)
tp = 0.18
fct = np.where(t < tp, 500 * (3000 / 500) ** (t / tp), 3000 * (800 / 3000) ** np.clip((t - tp) / 0.7, 0, 1))
wh = multiband(np.random.default_rng(51).standard_normal(n), fct)
wh *= np.where(t < tp, (t / tp) ** 2, np.exp(-(t - tp) / 0.25))
place("whoosh", "Зима прыгает через луну: вжух", TRETE, stereo(wh, -0.7 + 1.4 * t / t[-1]))


# 5. треск сорок: «чак-чак-чак»
def chak(r, f0):
    n = int(0.075 * SR)
    t = tt(n)
    ph = 2 * np.pi * np.cumsum(f0 * (1 + 0.03 * r.standard_normal(n))) / SR
    src = sum(np.sin(k * ph) / k ** 0.7 for k in range(1, 20) if k * f0 < 12000)
    y = filt(0.6 * norm(src) + 0.8 * r.standard_normal(n),
             lambda f: bp(1900, 0.45)(f) + 0.9 * bp(3300, 0.4)(f) + 0.5 * bp(5200, 0.35)(f))
    return y * (1 - np.exp(-t / 0.002)) * np.exp(-t / 0.024) * (1 + 0.6 * np.sin(2 * np.pi * 95 * t))


def chatter(seed, k, spacing, f0):
    r = np.random.default_rng(seed)
    n = int((k * spacing + 0.2) * SR)
    x = np.zeros(n)
    tq = 0.0
    for j in range(k):
        c = chak(r, f0 * r.uniform(0.95, 1.05)) * (1.0, 0.8, 0.9, 0.72, 0.62, 0.55)[j % 6]
        i0 = int(tq * SR)
        x[i0:i0 + len(c)] += c[: n - i0]
        tq += spacing * r.uniform(0.85, 1.15)
    return norm(x)


if ev("sorok") is not None:
    place("magpie", "сороки трещат", ev("sorok"), chatter(61, 5, 0.12, 560), pan=0.3)
if ev("veselykh") is not None:
    place("magpie", "вторая сорока отвечает", ev("veselykh"), chatter(62, 4, 0.11, 615), pan=-0.35)

# 6. шуршание раскатываемого ковра: L12−0,05 … kovrom+0,2 (как carpetX), шорох по скорости + мягкие перекаты
if ev("kovrom") is not None:
    a0, a1 = L(12) - 0.05, ev("kovrom") + 0.2
    n = int((a1 - a0 + 0.3) * SR)
    t = tt(n) + a0
    spd = io_speed(t, a0, a1)
    r = np.random.default_rng(71)
    cp = filt(r.standard_normal(n), lambda f: bp(800, 1.0)(f) + 0.6 * bp(2400, 0.9)(f)) * (0.12 + spd ** 0.8)
    rollph = np.cumsum(spd) / SR / 0.3  # перекат рулона
    thump = filt(r.standard_normal(n) * (np.abs(np.sin(np.pi * rollph)) ** 12), lpf(350)) * spd
    cp = norm(cp) + 0.4 * norm(thump)
    cp *= np.clip((t - a0) / 0.1, 0, 1) * np.clip((a1 + 0.3 - t) / 0.3, 0, 1)
    place("carpet", "Зима раскатывает снежный ковёр по горам", a0, stereo(cp, -0.25 + 0.7 * (t - a0) / (t[-1] - a0)),
          span=True)

# 7. звон-блеск на «блистательным»: каскад негармоничных высоких призвуков вверх, мерцание по каналам
if ev("blist") is not None:
    r = np.random.default_rng(81)
    n = int(1.6 * SR)
    t = tt(n)
    gl = np.zeros((2, n))
    fr = np.sort(r.uniform(2600, 10500, 14))
    for j, f in enumerate(fr):
        o = 0.012 * j + r.uniform(0, 0.01)
        tj = np.maximum(0, t - o)
        y = r.uniform(0.5, 1.0) * np.sin(2 * np.pi * f * tj) * np.exp(-tj / r.uniform(0.35, 0.9)) * (t >= o)
        y *= 1 - np.exp(-tj / 0.001)
        gl[j % 2] += y * 1.2
        gl[1 - j % 2] += y * 0.5
    air = filt(r.standard_normal(n), hpf(6000)) * np.exp(-t / 0.25) * 0.1
    gl += air
    place("glint", "по ковру пробегает сияние: звон-блеск", ev("blist"), gl / np.max(np.abs(gl)))

# ---------- огибающая громкости ----------
i_pause = next(i for i, p in enumerate(PHRASES) if abs(p[1] - E(3)) < 1e-6)
I_WIN = (0.15, L(1) - 0.35)
P_WIN = (E(3) + 0.12, L(4) - 0.16)
F_WIN = (max(E(NL) + 0.8, FIN + 0.1), TOTAL - FADE_S)


def curve(gph, g_in, g_pa, g_fi):
    pts = [(0.0, g_in), (L(1) - 0.32, g_in)]
    for i, (s, e, _) in enumerate(PHRASES):
        pts += [(s - 0.04, gph[i]), (e, gph[i])]
        if i == i_pause:
            pts += [(e + 0.12, g_pa), (PHRASES[i + 1][0] - 0.16, g_pa)]
    pts += [(min(FIN - 0.05, E(NL) + 0.8), g_fi), (TOTAL, g_fi)]
    pts.sort()
    ts = np.array([p[0] for p in pts])
    gs = np.array([20 * np.log10(p[1]) for p in pts])
    return db(np.interp(tt(N), ts, gs))


mm, sm = mono(MUS), mono(SFX)
gph = [V_PH[i] * db(LINE_DB) / rms(mm[sl(s, e)]) for i, (s, e, _) in enumerate(PHRASES)]
g_in = V_MEAN * db(INTRO_DB) / rms(mm[sl(*I_WIN)])
g_pa = V_MEAN * db(PAUSE_DB) / rms(mm[sl(*P_WIN)])
g_fi = V_MEAN * db(FIN_DB) / rms(mm[sl(*F_WIN)])
for it in range(8):  # подгоняем с учётом скатов огибающей и шумов
    G = curve(gph, g_in, g_pa, g_fi)
    tot = mm * G + sm
    for i, (s, e, _) in enumerate(PHRASES):
        gph[i] *= db(np.clip(LINE_DB - dB(rms(tot[sl(s, e)]) / V_PH[i]), -6, 6))
        gph[i] = max(gph[i], V_PH[i] * db(-40) / rms(mm[sl(s, e)]))
    g_in *= db(INTRO_DB - dB(rms(tot[sl(*I_WIN)]) / V_MEAN))
    g_pa *= db(PAUSE_DB - dB(rms(tot[sl(*P_WIN)]) / V_MEAN))
    g_fi *= db(FIN_DB - dB(rms(tot[sl(*F_WIN)]) / V_MEAN))
G = curve(gph, g_in, g_pa, g_fi)
MUS = MUS * G

fade = np.ones(N)
nf = int(FADE_S * SR)
fade[-nf:] = np.cos(np.linspace(0, np.pi / 2, nf)) ** 2
OUT = (MUS + SFX) * fade
peak = float(np.max(np.abs(OUT)))
if peak > db(-1.0):
    sys.exit(f"пик музыки {dB(peak):.1f} dBFS — выше −1 dBFS, снизь уровни")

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
    for name in BUSES:
        write(os.path.join(args.stems, f"bus_{name}.wav"), BUS[name] * G * fade)

om = mono(OUT)
f1 = lambda x: round(float(x), 1)
info = {
    "v0": V0, "outro": OUTRO, "total": TOTAL, "sr": SR,
    "bpm": {"night": round(60 / BN, 1), "chase_end": round(60 / BC1, 1), "morning": round(60 / BM, 1)},
    "times": {"sneg": round(SNEG, 3), "ridge": round(RIDGE, 3), "land": round(LAND, 3), "prosn": round(PROSN, 3),
              "fin": round(FIN, 3), "fade_from": round(TOTAL - FADE_S, 3)},
    "voice_mean_dbfs": f1(dB(V_MEAN)),
    "phrases": [{"line": ln, "start": round(s, 3), "end": round(e, 3),
                 "music_db": f1(dB(rms(om[sl(s, e)]) / V_PH[i]))} for i, (s, e, ln) in enumerate(PHRASES)],
    "intro_db": f1(dB(rms(om[sl(*I_WIN)]) / V_MEAN)), "pause3_db": f1(dB(rms(om[sl(*P_WIN)]) / V_MEAN)),
    "fin_db": f1(dB(rms(om[sl(*F_WIN)]) / V_MEAN)),
    "windows": {"intro": I_WIN, "pause3": P_WIN, "fin": [round(F_WIN[0], 3), round(F_WIN[1], 3)]},
    "peak_dbfs": f1(dB(peak)),
    "sfx": SFX_LOG,
}
with open(os.path.join(HERE, "sfx.json"), "w", encoding="utf-8") as f:
    json.dump(info, f, ensure_ascii=False, indent=1)
print(json.dumps({k: v for k, v in info.items() if k not in ("sfx", "phrases")}, ensure_ascii=False))
print("фразы:", " ".join(f"{p['line']}:{p['music_db']}" for p in info["phrases"]))
print(f"записано {args.out}: {TOTAL} с, {len(SFX_LOG)} шумов")
