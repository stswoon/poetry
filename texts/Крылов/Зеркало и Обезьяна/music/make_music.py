#!/usr/bin/env python3
"""Музыка и шумы к басне И. А. Крылова «Зеркало и Обезьяна» (1816), стиль «Воксельный мир».

Своя музыка, синтез на numpy: бодрая «игровая» тема уютной песочницы, фа мажор. Пиццикато-бас, маримба
(арпеджио восьмыми), ксилофон ведёт мелодию, чиптюновые колокольчики (пульс-волна с эхом), лёгкие хлопки,
шейкер и мягкая бочка. Мелодия и гармония свои.

  0 … L1        заставка: тихий пэд неба; зеркало падает — колокольчики и ксилофон бегут вниз (быстрее к земле);
                на ударе о траву аккорд фа мажор с искрами; такт-затакт B♭ → C7 с грувом, тема заявлена — голос;
  строки 1–14   тема ≈110 уд/мин: | F | Am7 | B♭ | C7 | Dm7 | Gm7 | B♭ C | F | ×2, потом B♭ C7;
                в конце каждой фразы — «искра» колокольчиков;
  E14 … L15     переход облаками: C7sus4 → C7, гамма ксилофона шестнадцатыми вверх, чиптюн-глиссандо
                и воздушный подъём — приземление на F6 в начале морали;
  строки 15–16  мораль, та же тема спокойнее (≈106 уд/мин, свинг): мелодия на маримбе ниже, бас «крадётся»
                стаккато с хроматическими подходами, вместо хлопков — щелчки пальцами;
  строки 17–20  «вчера», вечер: ре минор Dm | Dm A7 | Gm A7 | Dm B♭ | C7sus4 C7, тембр темнеет — вибрафон
                с тремоло, тёмный пэд, деревянная коробочка «тик-так», бас крадётся; после «Петра» колокольчики
                бегут вверх по C7 — и
  fin … конец   финал: тема снова днём, F, C7 — «та-да» F6/9 с арпеджио колокольчиков, звон до конца, затухание.

Громкость (K-взвешенный RMS, как в EBU R128): музыка под каждой строкой на LINE_DB к голосу этой строки
(рассказ −19, мораль −20); сайдчейн по огибающей голоса: вся музыка ещё −2 дБ, мелодия −6 дБ, пока звучит голос;
в коротких паузах внутри части музыка не громче соседних строк. Вступление −8 дБ, переход к морали −10 дБ,
финал −7 дБ к среднему голосу. Fade-in 0,3 с, fade-out 1,8 с.
Шумы — только с причиной в кадре, синтез кодом, пик на кадр (1/30 с) позже события; громкость (окно 100 мс,
K-взвешенно) к голосу строки (вне голоса — к среднему голосу): −12…−16 дБ, «тики» букв −19 дБ. Список с
итоговым временем пишется в sfx.json.

music.wav не нормализуется к абсолютной громкости: сборка (video/build.py) кладёт его рядом с голосом с
громкостью 1, поэтому уровни в файле уже выставлены относительно голоса (voice.mp3).

Запуск: python3 make_music.py [V0] [OUTRO] [--check] [--stems папка]
  (по умолчанию V0 и OUTRO из events.json; можно --v0=3.5 --outro=5.8)
Читает events.json (L/E строк, ключевые слова, fin — пишет video/build.py), ../timings.json (строки, длина
голоса) и голос (../voice.mp3 через ffmpeg). При другом V0 события сдвигаются, длина = V0 + голос + OUTRO.
Пишет music.wav (44,1 кГц, 16 бит, стерео, голоса в нём нет) и sfx.json. Нужны python3 + numpy и ffmpeg.
--check сводит голос (со сдвигом V0) с музыкой во временной папке и меряет ffmpeg ebur128.
"""
import argparse
import json
import os
import re
import shutil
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
LAG = 1 / 30  # пик шума на кадр позже события

# ---------- уровни ----------
LINE_DB = {1: -19.0, 2: -20.0}                 # музыка под строкой к голосу строки, по частям (рассказ, мораль), дБ
INTRO_DB, GAP_DB, FIN_DB = -8.0, -10.0, -7.0   # к среднему голосу
LEAD_DUCK_DB, ALL_DUCK_DB = -6.0, -2.0          # пока звучит голос
GL_SPREAD = 4.0                                 # усиление строки не дальше ±4 дБ от медианы части
FADE_IN, FADE_OUT = 0.3, 1.8
BPM_MAIN, BPM_MORAL = 110, 104                  # желаемый темп; точный подгоняется под строки

# ---------- сцена (video/src/scenes.js, main.js, ui.js) ----------
T_LAND = 1.1          # зеркало ударяется о траву (scenes.js T_LAND), подпрыгивает и снова касается через 0,35 с
T_HOP = 0.35
TITLE_T0 = 1.25       # буквы названия на заставке: drawTitle(g, t, 1.25, …)
TITLE_N, TITLE_STEP = 16, 0.06   # 16 букв («ЗЕРКАЛО» + «И ОБЕЗЬЯНА»), каждая следующая на 0,06 с позже
TITLE_LAND = 0.11     # пружина spr(t, ti, 0.8) (stiffness 260, damping 14) доносит букву до места за ≈0,11 с
FIN_TITLE_DT = 1.45   # финальные буквы: T_FIN = E20 + 1,45
JUMPS = 4             # «ужимки и прыжки»: bounce(t, L5, E5 + 0,15, 4) — 4 прыжка, «боинг» на отрыве

# ---------- аргументы и время ----------
ap = argparse.ArgumentParser(description="музыка и шумы к «Зеркалу и Обезьяне»")
ap.add_argument("pos", nargs="*", type=float, help="V0 OUTRO")
ap.add_argument("--v0", type=float, help="вступление до голоса, с")
ap.add_argument("--outro", type=float, help="финал после голоса, с")
ap.add_argument("--events", default=os.path.join(HERE, "events.json"))
ap.add_argument("--timings", default=os.path.join(POEM, "timings.json"))
ap.add_argument("--voice", help="голос (по умолчанию из ../timings.json)")
ap.add_argument("--out", default=os.path.join(HERE, "music.wav"))
ap.add_argument("--sfx-out", default=os.path.join(HERE, "sfx.json"))
ap.add_argument("--tmp", help="папка для временных WAV (по умолчанию — временная, удаляется)")
ap.add_argument("--stems", help="папка для отладки: музыка и шумы отдельно")
ap.add_argument("--check", action="store_true", help="свести с голосом и измерить ebur128")
args = ap.parse_args()

with open(args.events, encoding="utf-8") as f:
    EV = json.load(f)
with open(args.timings, encoding="utf-8") as f:
    TM = json.load(f)

V0_EV = float(EV.get("V0", 3.5))
V0 = args.v0 if args.v0 is not None else (args.pos[0] if len(args.pos) > 0 else V0_EV)
OUTRO = args.outro if args.outro is not None else (args.pos[1] if len(args.pos) > 1 else float(EV.get("OUTRO", 5.8)))
DV = V0 - V0_EV
TOTAL = round(V0 + float(TM["voiceDuration"]) + OUTRO, 3)
N = int(round(TOTAL * SR))
LINES = [(V0 + float(l["start"]), V0 + float(l["end"])) for l in TM["lines"]]
NL = len(LINES)
STZ = [int(l.get("stanza", 1)) for l in TM["lines"]]
L = lambda n: LINES[n - 1][0]
E = lambda n: LINES[n - 1][1]
KEY = {k: float(v) + DV for k, v in EV.items()
       if isinstance(v, (int, float)) and k not in ("V0", "OUTRO", "total") and not re.fullmatch(r"[LE]\d+", k)}
off = [i for i in range(1, NL + 1) if f"L{i}" in EV and abs(float(EV[f"L{i}"]) + DV - L(i)) > 0.02]
if off:
    print(f"! events.json не совпадает с timings.json (строки {off[:5]}) — пересобери video/build.py", file=sys.stderr)
if abs(float(EV.get("total", TOTAL)) + DV - TOTAL) > 0.02:
    print(f"внимание: total в events.json {EV.get('total')}, у музыки {TOTAL} (другой V0/OUTRO)")
FIN = KEY.get("fin", E(NL) + 0.9)
if FIN > TOTAL - 3.5:
    sys.exit(f"финал слишком короткий: fin {FIN:.2f}, длина {TOTAL}")
for k in ("tolk", "schitat", "popustu", "nechist"):
    if k not in KEY:
        sys.exit(f"в events.json нет события «{k}»")

MORAL = next((i for i in range(1, NL) if STZ[i] != STZ[i - 1]), min(14, NL - 1))  # индекс первой строки морали
EVE = min(MORAL + 2, NL - 1)                                                     # «Я даже видел то вчера» — вечер
T_EVE = LINES[EVE][0]

RNG = np.random.default_rng(1816)
db = lambda x: 10 ** (x / 20)
dB = lambda x: 20 * np.log10(max(float(x), 1e-12))
tt = lambda n: np.arange(n) / SR
rms = lambda x: float(np.sqrt(np.mean(np.square(x)) + 1e-20))
sl = lambda a, b: slice(max(0, int(round(a * SR))), min(N, int(round(b * SR))))
mono = lambda x: 0.5 * (x[0] + x[1]) if x.ndim == 2 else x

PC = {"C": 0, "D": 2, "E": 4, "F": 5, "G": 7, "A": 9, "B": 11}


def midi(s):
    if not isinstance(s, str):
        return float(s)
    m = re.fullmatch(r"([A-G])([#b]*)(-?\d)", s)
    return 12 * (int(m[3]) + 1) + PC[m[1]] + m[2].count("#") - m[2].count("b")


hz = lambda m: 440.0 * 2 ** ((midi(m) - 69) / 12)


# ---------- фильтры (АЧХ через БПФ) ----------
def eq(x, H, pad=4096):
    n = x.shape[-1]
    m = 1 << (n + pad - 1).bit_length()
    fr = np.fft.rfftfreq(m, 1 / SR)
    fr[0] = 1.0
    return np.fft.irfft(np.fft.rfft(x, m, axis=-1) * H(fr), m, axis=-1)[..., :n]


lp = lambda fc, o=2: (lambda f: 1 / np.sqrt(1 + (f / fc) ** (2 * o)))
hp = lambda fc, o=2: (lambda f: 1 / np.sqrt(1 + (fc / f) ** (2 * o)))
bp = lambda fc, w: (lambda f: np.exp(-0.5 * (np.log2(f / fc) / w) ** 2))
KSHELF = db(4.0)
kweight = lambda x: eq(x, lambda f: np.sqrt((1 + KSHELF ** 2 * (f / 1500) ** 2) / (1 + (f / 1500) ** 2))
                       / np.sqrt(1 + (38 / f) ** 4))  # приближение K-фильтра BS.1770


def ramp(x, a=0.002, b=0.0):
    ka = max(1, int(a * SR))
    x[..., :ka] *= np.linspace(0, 1, ka)
    if b > 0:
        kb = max(1, int(b * SR))
        x[..., -kb:] *= np.linspace(1, 0, kb)
    return x


def norm(x):
    return x / (np.max(np.abs(x)) + 1e-12)


def noise(n, r=None):
    return (r or RNG).standard_normal(n)


def stereo(x, pan=0.0):
    a = np.pi / 4 * (np.asarray(pan) + 1)
    return np.vstack([x * np.cos(a), x * np.sin(a)]) * np.sqrt(2)


def put(dst, t, x, pan=0.0, g=1.0):
    if x.ndim == 1:
        x = stereo(x, pan)
    i0 = int(round(t * SR))
    j0, j1 = max(i0, 0), min(i0 + x.shape[1], dst.shape[1])
    if j1 > j0:
        dst[:, j0:j1] += g * x[:, j0 - i0:j1 - i0]


def gate(n, dur, rel):
    """1 до dur, потом мягкий спад за rel (заглушить звучащую ноту)"""
    env = np.ones(n)
    k = int(dur * SR)
    if k < n:
        env[k:] = np.clip(1 - np.arange(n - k) / max(1, rel * SR), 0, 1) ** 2
    return env


# ---------- инструменты ----------
def pizz(m, vel, dur=0.9):
    """пиццикато контрабаса: гармоники с точки щипка, верхние гаснут быстрее, лёгкий «ввод» высоты на атаке"""
    f = hz(m)
    n = int((min(dur, 1.1) + 0.06) * SR)
    t = tt(n)
    fi = f * (1 + 0.012 * np.exp(-t / 0.015))
    ph = 2 * np.pi * np.cumsum(fi) / SR
    x = np.zeros(n)
    p = 0.21
    for k in range(1, 22):
        if f * k > 5500:
            break
        a = abs(np.sin(np.pi * k * p)) / k ** 0.85
        tau = 0.55 / (1 + 0.55 * (k - 1))
        x += a * np.sin(k * ph * (1 + 0.0003 * k)) * np.exp(-t / tau)
    k = int(0.01 * SR)
    x[:k] += 0.25 * norm(eq(noise(k), bp(900, 1.0))) * np.exp(-np.arange(k) / (0.002 * SR))
    x = norm(x) * gate(n, dur, 0.035)
    return vel * ramp(x, 0.002)


def marimba(m, vel, dec=1.0, soft=1.0):
    """маримба: основной тон долго, обертон ×3,93 и ×9,4 гаснут быстро, мягкий удар колотушки"""
    f = hz(m)
    tau = float(np.clip(0.75 * (262 / f) ** 0.75, 0.1, 1.3)) * dec
    n = int(min(5 * tau, 2.4) * SR) + 1
    t = tt(n)
    x = np.sin(2 * np.pi * f * t) * np.exp(-t / tau)
    if f * 3.93 < 16000:
        x += 0.24 * soft * np.sin(2 * np.pi * 3.93 * f * t + 0.3) * np.exp(-t / (0.09 * tau + 0.008))
    if f * 9.4 < 16000:
        x += 0.07 * soft * np.sin(2 * np.pi * 9.4 * f * t) * np.exp(-t / (0.03 * tau + 0.003))
    k = int(0.006 * SR)
    x[:k] += 0.12 * soft * norm(eq(noise(k), bp(min(2.5 * f, 5000), 1.0))) * np.exp(-np.arange(k) / (0.0015 * SR))
    return vel * ramp(x, 0.0012)


def xylo(m, vel):
    """ксилофон: обертон на дуодециму (×3), твёрдая колотушка, короткий звон"""
    f = hz(m)
    tau = float(np.clip(0.38 * (523 / f) ** 0.6, 0.08, 0.6))
    n = int(min(5 * tau, 1.6) * SR) + 1
    t = tt(n)
    x = np.sin(2 * np.pi * f * t) * np.exp(-t / tau)
    if f * 3 < 16000:
        x += 0.3 * np.sin(2 * np.pi * 3.0 * f * t + 0.5) * np.exp(-t / (0.3 * tau))
    if f * 6.27 < 16000:
        x += 0.1 * np.sin(2 * np.pi * 6.27 * f * t) * np.exp(-t / (0.1 * tau))
    k = int(0.003 * SR)
    x[:k] += 0.2 * norm(eq(noise(k), hp(2500))) * np.exp(-np.arange(k) / (0.0006 * SR))
    return vel * ramp(x, 0.0006)


def pulse_wave(ph, f, duty):
    """пульс-волна без алиасинга: ряд гармоник до 9 кГц"""
    x = np.zeros_like(ph)
    for k in range(1, int(9000 / max(f, 1)) + 1):
        x += 2 / (k * np.pi) * np.sin(np.pi * k * duty) * np.cos(k * ph)
    return x


def chip(m, vel, dur=0.14, duty=0.25, ring=0.5):
    """чиптюн-колокольчик: короткий «писк» пульс-волны + синусный звон под ним"""
    f = hz(m)
    n = int((dur + 0.6) * SR)
    t = tt(n)
    vib = 1 + 0.003 * np.sin(2 * np.pi * 6 * t) * np.clip((t - 0.06) / 0.1, 0, 1)
    ph = 2 * np.pi * np.cumsum(f * vib) / SR
    x = norm(pulse_wave(ph, f, duty)) * np.exp(-t / 0.09) * gate(n, dur, 0.015)
    x += ring * (np.sin(ph) + 0.25 * np.sin(2 * ph)) * np.exp(-t / 0.32)
    return vel * ramp(x, 0.001)


def chip_glide(f0, f1, dur, vel, duty=0.125):
    n = int(dur * SR)
    u = tt(n) / dur
    f = f0 * (f1 / f0) ** (u ** 1.3)
    ph = 2 * np.pi * np.cumsum(f) / SR
    x = np.zeros(n)
    for k in range(1, 12):
        x += 2 / (k * np.pi) * np.sin(np.pi * k * duty) * np.cos(k * ph) * (k * f < 9000)
    return vel * ramp(norm(x) * (0.25 + 0.75 * u), 0.01, 0.03)


def vibes(m, vel, dur=1.2):
    """вибрафон (вечер): мягкий синус, обертон ×4, долгий звон, глушится педалью"""
    f = hz(m)
    tau = float(np.clip(2.0 * (440 / f) ** 0.5, 0.8, 2.8))
    n = int((dur + 0.3) * SR)
    t = tt(n)
    x = np.sin(2 * np.pi * f * t) + 0.18 * np.sin(2 * np.pi * 4 * f * t) * np.exp(-t / 0.22)
    if f * 10 < 16000:
        x += 0.05 * np.sin(2 * np.pi * 10 * f * t) * np.exp(-t / 0.025)
    x *= np.exp(-t / tau) * gate(n, dur, 0.25)
    return vel * ramp(x, 0.003)


def pad(notes, vel, dur, cutoff, att=0.6, rel=0.9):
    """пэд: в каждом канале своя расстройка (±7 центов), мягкая «пила», фильтр, медленная атака"""
    n = int((dur + rel) * SR)
    t = tt(n)
    out = np.zeros((2, n))
    for m in notes:
        f = hz(m)
        for c, det in ((0, -7), (1, 7)):
            ff = f * 2 ** (det / 1200)
            ph = 2 * np.pi * ff * t + RNG.uniform(0, 6.28)
            out[c] += sum(np.sin(k * ph) / k ** 1.3 for k in range(1, int(min(10, 5000 / ff)) + 1))
    out = eq(out, lp(cutoff, 2)) / len(notes)
    env = np.ones(n)
    ka, kd = int(att * SR), int(dur * SR)
    env[:ka] = np.sin(np.linspace(0, np.pi / 2, ka)) ** 2
    env[kd:] *= np.cos(np.linspace(0, np.pi / 2, n - kd)) ** 2
    return vel * out * env


def kick(vel):
    n = int(0.32 * SR)
    t = tt(n)
    f = 52 + 70 * np.exp(-t / 0.025)
    x = np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-t / 0.13)
    x += 0.08 * eq(noise(n), lp(2500)) * np.exp(-t / 0.003)
    return vel * ramp(np.tanh(1.3 * x), 0.001)


def clap(vel):
    """лёгкий хлопок: три быстрых всплеска шума и короткий хвост"""
    n = int(0.22 * SR)
    t = tt(n)
    src = norm(eq(noise(n), lambda f: bp(1350, 0.7)(f) + 0.5 * bp(2600, 0.6)(f)))
    env = np.zeros(n)
    for d in (0.0, 0.009, 0.018):
        u = np.clip(t - d, 0, None)
        env += (t >= d) * np.exp(-u / 0.0035)
    env += 0.5 * (t >= 0.022) * np.exp(-np.clip(t - 0.022, 0, None) / 0.045)
    return vel * ramp(src * env / 1.6, 0.0004)


def snap(vel):
    """щелчок пальцами"""
    n = int(0.14 * SR)
    t = tt(n)
    x = norm(eq(noise(n), bp(2300, 0.45))) * np.exp(-t / 0.014) + 0.3 * np.sin(2 * np.pi * 1650 * t) * np.exp(-t / 0.007)
    return vel * ramp(x, 0.0005)


def shaker(vel):
    n = int(0.1 * SR)
    t = tt(n)
    env = (t / 0.011) * np.exp(1 - t / 0.011)
    return vel * norm(eq(noise(n), bp(6500, 0.6))) * env


def wood(m, vel):
    """деревянная коробочка: «тик-так» вечера"""
    f = hz(m)
    n = int(0.12 * SR)
    t = tt(n)
    x = np.sin(2 * np.pi * f * t) * np.exp(-t / 0.022) + 0.35 * np.sin(2 * np.pi * 2.71 * f * t) * np.exp(-t / 0.008)
    k = int(0.002 * SR)
    x[:k] += 0.3 * norm(noise(k))
    return vel * ramp(x, 0.0004)


def air_riser(dur, seed):
    """воздушный подъём (облака): шум, полоса которого едет вверх"""
    r = np.random.default_rng(seed)
    n = int(dur * SR)
    u = tt(n) / dur
    out = np.zeros((2, n))
    for c in range(2):
        x = r.standard_normal(n)
        lo = eq(x, bp(700, 0.6))
        hi = eq(x, bp(4500, 0.7))
        out[c] = norm(lo * (1 - u) + hi * u)
    return ramp(out * u ** 1.6, 0.05, 0.04)


# ---------- сетки ----------
class Grid:
    def __init__(s, t0, beat, swing):
        s.t0, s.beat, s.swing = t0, beat, swing

    def T(s, b, straight=False):
        t = s.t0 + b * s.beat
        if not straight and abs(b % 1 - 0.5) < 1e-6:
            t += s.swing * s.beat
        return t


def fit(t0, t1, bpm):
    nb = max(8, 4 * int(round((t1 - t0) * bpm / 60 / 4)))
    return nb, (t1 - t0) / nb


T_MOR = L(MORAL + 1)
NB1, B1 = fit(L(1), T_MOR, BPM_MAIN)
NB2, B2 = fit(T_MOR, FIN, BPM_MORAL)
S1 = Grid(L(1), B1, 0.05)
S2 = Grid(T_MOR, B2, 0.12)
S3 = Grid(FIN, B1, 0.05)

BUS = {k: np.zeros((2, N)) for k in ("bass", "mar", "lead", "chip", "vib", "drums", "pad", "fx")}
BUS_DB = {"bass": -1.0, "mar": -8.5, "lead": 0.0, "chip": -5.0, "vib": -5.0, "drums": 0.0, "pad": -7.0, "fx": -12.0}
NOTES = []


def add(t, bus_, fn, *a, pan=0.0, jit=0.004, g=1.0):
    NOTES.append((t + RNG.uniform(-jit, jit), bus_, fn, a, pan, g))


# аккорды: корень пиццикато и голоса маримбы (средний регистр)
ROOT = {"F": "F2", "Am7": "A1", "Bb": "Bb1", "C7": "C2", "C": "C2", "Dm7": "D2", "Gm7": "G1", "Dm": "D2",
        "A7": "A1", "Gm": "G1", "C7sus4": "C2", "F69": "F1"}
VOIC = {"F": ["F3", "A3", "C4", "F4"], "Am7": ["A3", "C4", "E4", "G4"], "Bb": ["F3", "Bb3", "D4", "F4"],
        "C7": ["G3", "Bb3", "C4", "E4"], "C": ["G3", "C4", "E4", "G4"], "Dm7": ["F3", "A3", "C4", "D4"],
        "Gm7": ["F3", "G3", "Bb3", "D4"], "Dm": ["F3", "A3", "D4", "F4"], "A7": ["E3", "G3", "A3", "C#4"],
        "Gm": ["G3", "Bb3", "D4", "G4"], "C7sus4": ["F3", "G3", "Bb3", "C4"], "F69": ["F3", "A3", "C4", "D4", "G4"]}
ARP = [0, 2, 1, 2, 3, 2, 1, 2]
ACC = [.75, .42, .55, .45, .66, .42, .55, .5]

# тема (ксилофон), позиции в долях такта
MEL_A = [[(0, "F5"), (0.5, "A5"), (1, "C6"), (2, "A5"), (2.5, "Bb5"), (3, "C6")],
         [(0, "E6"), (0.75, "C6"), (1.5, "A5"), (2.5, "G5"), (3, "A5")],
         [(0, "D6"), (0.5, "F6"), (1, "D6"), (1.5, "Bb5"), (2.5, "C6"), (3, "D6")],
         [(0, "E6"), (1, "G6"), (1.5, "E6"), (2, "C6"), (3, "Bb5"), (3.5, "G5")]]
MEL_B = [[(0, "A5"), (0.5, "D6"), (1, "F6"), (2, "E6"), (2.5, "D6"), (3, "C6")],
         [(0, "Bb5"), (0.5, "D6"), (1.5, "F6"), (2.5, "D6"), (3, "Bb5")],
         [(0, "D6"), (0.5, "C6"), (1, "Bb5"), (2, "E6"), (2.5, "G6"), (3, "C7")],
         [(0, "A6"), (0.5, "F6"), (1, "C6"), (2, "A5"), (2.5, "G5"), (3, "F5")]]
PLAN_A = ["F", "Am7", "Bb", "C7"]
PLAN_B = ["Dm7", "Gm7", ("Bb", "C"), "F"]
MEL_TURN = [(0, "D6"), (0.5, "F6"), (1, "Bb6"), (2, "G6"), (2.5, "E6"), (3, "C6"), (3.5, "Bb5")]
SCALE_F = ["F", "G", "A", "Bb", "C", "D", "E"]


def segs(ch):
    return [(ch, 0, 4)] if isinstance(ch, str) else [(ch[0], 0, 2), (ch[1], 2, 4)]


def bass_bar(g, b0, ch, nxt, vel=1.0, sneaky=False, upto=4.0):
    """пиццикато: днём — «прыгучий» бас с октавой, в морали — крадущийся стаккато с хроматическим подходом"""
    parts = segs(ch)
    nr = midi(ROOT[nxt if isinstance(nxt, str) else nxt[0]]) if nxt else None
    hits = []
    if sneaky:
        for c, a, b in parts:
            r0 = midi(ROOT[c])
            low = r0 - 5 if r0 - 5 >= midi("A1") else r0 + 7
            if b - a == 4:
                hits += [(a, r0, .75), (a + 0.5, r0, .45), (a + 1.5, low, .55), (a + 2, r0, .65)]
            else:
                hits += [(a, r0, .7), (a + 0.5, r0, .42), (a + 1.5, low, .5)]
        if nr is not None:
            hits += [(3, nr - 2, .5), (3.5, nr - 1, .58)]
        for pos, m, v in hits:
            if pos < upto - 1e-6:
                add(g.T(b0 + pos), "bass", pizz, m, 1.5 * v * vel, 0.11)
        return
    for c, a, b in parts:  # длительности — в долях
        r0 = midi(ROOT[c])
        if b - a == 4:
            hits += [(0, r0, .9, 1.2), (1.5, r0, .55, .45), (2, r0 + 7, .75, .9), (3, r0 + 12, .55, .4)]
        else:
            hits += [(a, r0, .9, .9), (a + 1, r0 + 7, .6, .5)]
    hits += [(3.5, (nr - 1) if nr is not None else midi(ROOT[parts[-1][0]]) + 7, .55, .4)]
    for pos, m, v, d in hits:
        if pos < upto - 1e-6:
            add(g.T(b0 + pos), "bass", pizz, m, v * vel, d * g.beat)


def mar_bar(g, b0, ch, vel=1.0, upto=4.0, sparse=False, bus_="mar"):
    for c, a, b in segs(ch):
        voic = VOIC[c]
        for k in range(int(a * 2), int(b * 2)):
            pos = k / 2
            if pos >= upto - 1e-6:
                continue
            if sparse:  # мораль днём: только слабые доли, стаккато-двузвучия
                if k % 2 == 1:
                    for j in (0, 2):
                        add(g.T(b0 + pos) + 0.008 * j, bus_, marimba, voic[j], .42 * vel, 0.55, 0.8,
                            pan=-0.2 + 0.2 * j)
                continue
            add(g.T(b0 + pos), bus_, marimba, voic[ARP[k] % len(voic)], ACC[k] * vel, pan=-0.3 + 0.15 * (ARP[k] % 4))


def mel_bar(g, b0, notes, inst, vel, bus_="lead", upto=4.0, pan=0.2, dur=None):
    notes = [(p, m) for p, m in notes if p < upto - 1e-6]
    for j, (pos, m) in enumerate(notes):
        v = vel * RNG.uniform(.92, 1.04)
        if inst is vibes:
            nxt = notes[j + 1][0] if j + 1 < len(notes) else 4
            add(g.T(b0 + pos), bus_, vibes, m, v, max(0.25, (nxt - pos) * g.beat * 1.1), pan=pan)
        elif inst is marimba:
            add(g.T(b0 + pos), bus_, marimba, m, v, 1.2, pan=pan)
        else:
            add(g.T(b0 + pos), bus_, inst, m, v, pan=pan)


def drums_bar(g, b0, pat, vel=1.0, upto=4.0, tmin=-1e9, tmax=1e9):
    fns = dict(kick=(kick, 0.0), clap=(clap, 0.12), shk=(shaker, 0.35), snap=(snap, -0.15))
    for key, hits in pat.items():
        for h in hits:
            pos, v = h[0], h[1]
            if pos >= upto - 1e-6 or not tmin <= g.T(b0 + pos) < tmax:
                continue
            if key == "wood":
                add(g.T(b0 + pos), "drums", wood, h[2], v * vel, pan=-0.25, jit=0.003)
            else:
                fn, pan = fns[key]
                add(g.T(b0 + pos), "drums", fn, v * vel, pan=pan + RNG.uniform(-.05, .05), jit=0.003)


def chip_arp(g, b0, ch, pos0=3.0, n=4, vel=0.5, up=36, step=0.25):
    """«искра»: арпеджио колокольчиков вверх по голосам аккорда (+3 октавы)"""
    voic = [midi(m) + up for m in VOIC[ch if isinstance(ch, str) else ch[-1]]]
    seq = [voic[k % len(voic)] + 12 * (k // len(voic)) for k in range(n)]
    for k, m in enumerate(seq):
        add(g.T(b0 + pos0 + k * step, True), "chip", chip, m, vel * (0.85 + 0.05 * k), pan=-0.4 + 0.25 * k, jit=0.002)


H8 = lambda a, b: [(k / 2, a if k % 2 == 0 else b) for k in range(8)]
DR_MAIN = dict(kick=[(0, .8), (2, .6)], clap=[(1, .6), (3, .65)], shk=H8(.3, .2))
DR_INTRO = dict(kick=[(0, .7), (2, .55)], clap=[(1, .55), (3, .6)], shk=H8(.28, .2))
DR_DAY2 = dict(kick=[(0, .5)], snap=[(1, .5), (3, .55)], shk=H8(.16, .1))
DR_EVE = dict(kick=[(0, .4)], wood=[(1, .6, "E6"), (3, .55, "B5")], shk=[(k + .5, .1) for k in range(4)])

# ---------- вступление ----------
# небо: тихий пэд до удара; зеркало падает 0,15 … T_LAND (easeIn) — бег колокольчиков вниз, быстрее к земле
add(0.0, "pad", pad, ["F3", "C4", "G4", "A4"], 0.35, T_LAND + 0.1, 1300, 0.5, 0.6, jit=0)
FALL = ["F7", "E7", "D7", "C7", "Bb6", "A6", "G6", "F6", "E6", "D6", "C6", "A5"]
for k, m in enumerate(FALL):
    u = (k / len(FALL)) ** 0.55
    t = 0.15 + (T_LAND - 0.08 - 0.15) * u
    add(t, "chip", chip, m, 0.35 + 0.25 * k / len(FALL), 0.06, 0.125, 0.3, pan=0.5 - 0.08 * k, jit=0)
    add(t + 0.004, "lead", xylo, m, 0.25 + 0.3 * k / len(FALL), pan=0.3 - 0.05 * k, jit=0)
TL = T_LAND + LAG
for j, m in enumerate(VOIC["F"]):
    add(TL + 0.006 * j, "mar", marimba, m, 0.85, 1.4, pan=-0.3 + 0.2 * j, jit=0)
add(TL, "bass", pizz, "F1", 1.0, 0.9, jit=0)
add(TL, "bass", pizz, "F2", 0.6, 0.6, jit=0)
add(TL, "drums", kick, 0.75, jit=0)
for j, m in enumerate(("F6", "A6", "C7", "F7", "A7")):
    add(TL + 0.05 + 0.045 * j, "chip", chip, m, 0.45 - 0.04 * j, 0.08, 0.25, 0.6, pan=-0.5 + 0.25 * j, jit=0)
# затакт с грувом: B♭ → C7, тема заявлена
nb_in = int((L(1) - (T_LAND + 0.15)) // S1.beat)
if nb_in >= 4:
    mar_bar(S1, -4, ("Bb", "C7"))
    bass_bar(S1, -4, ("Bb", "C7"), "F")
    drums_bar(S1, -4, DR_INTRO)
    mel_bar(S1, -4, [(0, "F5"), (0.5, "A5"), (1, "C6"), (2, "E6"), (2.5, "G6"), (3, "Bb6"), (3.5, "G6")], xylo, 0.75)
    chip_arp(S1, -4, "C7", 3.0, 4, 0.4)
else:
    add(S1.T(-2), "bass", pizz, "C2", 0.8, 0.4)

# ---------- рассказ: строки 1 … последняя до морали ----------
bars1 = NB1 // 4
plan1 = []
for i in range(bars1 - 1):
    plan1.append((PLAN_A + PLAN_B)[i % 8])
plan1[-1] = ("Bb", "C7")
mel1 = [(MEL_A + MEL_B)[i % 8] for i in range(bars1 - 1)]
mel1[-1] = MEL_TURN
for i, ch in enumerate(plan1):
    b0 = 4 * i
    nxt = plan1[i + 1] if i + 1 < len(plan1) else "C7sus4"
    mar_bar(S1, b0, ch)
    bass_bar(S1, b0, ch, nxt)
    drums_bar(S1, b0, DR_MAIN)
    mel_bar(S1, b0, mel1[i], xylo, 0.7)
    if i >= 8 and i < len(plan1) - 1:  # второй проход: колокольчики тихо дублируют мелодию октавой выше
        mel_bar(S1, b0, [(p, f"{m[:-1]}{int(m[-1]) + 1}") for p, m in mel1[i]], chip, 0.16, bus_="chip", pan=-0.3)
    if i % 4 == 3:
        chip_arp(S1, b0, ch, 3.0, 4, 0.42)
    if i % 4 == 0:
        add(S1.T(b0), "chip", chip, VOIC[ch if isinstance(ch, str) else ch[0]][-1][:-1] + "6", 0.35, 0.1, 0.25, 0.5,
            pan=0.45)

# переход E14 … L15: C7sus4 → C7, гамма вверх шестнадцатыми, глиссандо, воздух — приземление на F6
bT = 4 * (bars1 - 1)
e_stz = E(MORAL)
run_from = max(bT + 0.5, int(np.ceil(((e_stz + 0.05) - S1.t0) / S1.beat * 4)) / 4)
run_n = int(round((NB1 - run_from) * 4))
sus_to = min(4.0, run_from - bT)
mar_bar(S1, bT, "C7sus4", 0.9, upto=sus_to)
add(S1.T(bT), "bass", pizz, "C2", 0.85, 0.5)
add(S1.T(bT), "drums", kick, 0.7)
if sus_to > 1:
    add(S1.T(bT + 1), "drums", clap, 0.55)
mel_bar(S1, bT, [(0, "F6"), (1, "E6")], xylo, 0.6, upto=sus_to)
scale = []
deg, octv = SCALE_F.index("E"), 6
for k in range(run_n):  # от E6 вниз — разворачиваем
    scale.append(f"{SCALE_F[deg]}{octv}")
    deg -= 1
    if deg < 0:
        deg, octv = len(SCALE_F) - 1, octv - 1
scale.reverse()
for k, m in enumerate(scale):
    pos = run_from + k / 4
    v = 0.45 + 0.35 * k / max(1, run_n - 1)
    add(S1.T(pos, True), "lead", xylo, m, v, pan=-0.4 + 0.8 * k / max(1, run_n - 1), jit=0.002)
    if k % 2 == 0:
        add(S1.T(pos, True), "mar", marimba, f"{m[:-1]}{int(m[-1]) - 2}", 0.4 + 0.2 * k / max(1, run_n), pan=-0.2,
            jit=0.002)
    add(S1.T(pos, True), "drums", shaker, 0.12 + 0.2 * k / max(1, run_n), pan=0.35, jit=0.002)
for pos, m in ((NB1 - 1.5, "C2"), (NB1 - 1, "D2"), (NB1 - 0.5, "E2")):  # бас взбирается к F морали
    if pos >= run_from - 1e-6:
        add(S1.T(pos, True), "bass", pizz, m, 0.65, 0.25)
t_run0 = S1.T(run_from, True)
put(BUS["fx"], t_run0, stereo(chip_glide(hz("C5"), hz("F6"), T_MOR - t_run0, 0.5), 0.1), g=db(BUS_DB["fx"] + 4))
put(BUS["fx"], t_run0 - 0.3, air_riser(T_MOR - t_run0 + 0.35, 77), g=db(BUS_DB["fx"]))
add(T_MOR, "lead", xylo, "F6", 0.8, pan=0.1)
for j, m in enumerate(("F6", "A6", "C7")):
    add(T_MOR + 0.03 + 0.05 * j, "chip", chip, m, 0.4 - 0.05 * j, 0.08, 0.25, 0.5, pan=-0.3 + 0.3 * j)

# ---------- мораль ----------
bars2 = NB2 // 4
MOR_PLAN = ["F", ("Bb", "C"), "Dm", ("Dm", "A7"), ("Gm", "A7"), ("Dm", "Bb"), ("C7sus4", "C7")]
MOR_MEL_DAY = [[(0, "F4"), (0.5, "A4"), (1, "C5"), (2, "A4"), (2.5, "Bb4"), (3, "C5")],
               [(0, "D5"), (0.5, "F5"), (1, "D5"), (1.5, "Bb4"), (2, "C5"), (2.5, "E5"), (3, "G5")],
               [(0, "D5"), (0.5, "F5"), (1, "A5"), (2, "F5"), (2.5, "G5"), (3, "A5")]]
MOR_MEL_EVE = [[(0, "D5"), (0.5, "F5"), (1, "A5"), (2, "F5"), (2.5, "G5"), (3, "A5")],
               [(0, "A5"), (0.75, "F5"), (1.5, "D5"), (2, "C#5"), (2.5, "E5"), (3, "G5")],
               [(0, "G5"), (0.5, "Bb5"), (1, "D6"), (1.5, "Bb5"), (2, "A5"), (2.5, "C#6"), (3, "E5")],
               [(0, "F5"), (0.5, "E5"), (1, "D5"), (1.5, "A4"), (2, "Bb4"), (2.5, "D5"), (3, "F5"), (3.5, "D5")],
               [(0, "F5"), (1, "E5")]]
if bars2 >= 3:
    mplan = [MOR_PLAN[0], MOR_PLAN[1]] + [MOR_PLAN[2 + (i % 4)] for i in range(bars2 - 3)] + [MOR_PLAN[-1]]
else:
    mplan = [MOR_PLAN[0]] * (bars2 - 1) + [MOR_PLAN[-1]]
for i, ch in enumerate(mplan):
    b0 = 4 * i
    t_bar0, t_bar1 = S2.T(b0), S2.T(b0 + 4)
    nxt = mplan[i + 1] if i + 1 < len(mplan) else "F"
    last = i == len(mplan) - 1
    day = t_bar0 < T_EVE + 1.0
    eve = t_bar1 > T_EVE - 0.2
    bass_bar(S2, b0, ch, nxt, 0.95, sneaky=True)
    if day:
        mar_bar(S2, b0, ch, 0.9, sparse=True)
        mel_bar(S2, b0, MOR_MEL_DAY[min(i, len(MOR_MEL_DAY) - 1)], marimba, 0.6, pan=0.15)
        drums_bar(S2, b0, DR_DAY2, tmax=T_EVE + 0.3)
    if eve:
        mel = MOR_MEL_EVE[-1] if last else MOR_MEL_EVE[min(max(i - 2, 0), len(MOR_MEL_EVE) - 2)]
        mel_bar(S2, b0, mel, vibes, 0.6, bus_="vib", pan=0.15)
        for c, a, b in segs(ch):
            for j, m in enumerate(VOIC[c][:3]):
                add(S2.T(b0 + a) + 0.012 * j, "vib", vibes, m, 0.22, (b - a) * S2.beat, pan=-0.3 + 0.15 * j)
        tp = max(t_bar0, T_EVE - 0.3)
        add(tp, "pad", pad, [ROOT[segs(ch)[0][0]][:-1] + "3"] + VOIC[segs(ch)[0][0]][:3], 0.4,
            t_bar1 - tp + 0.1, 900, 0.5 if tp == t_bar0 else 1.0, 0.7, jit=0)
        drums_bar(S2, b0, DR_EVE, tmin=T_EVE - 0.1)
    if last:  # после «Петра» колокольчики бегут вверх по C7 — в финал
        for k, m in enumerate(("C6", "E6", "G6", "Bb6", "C7", "E7")):
            add(S2.T(b0 + 2.5 + k * 0.25, True), "chip", chip, m, 0.3 + 0.05 * k, 0.09, 0.25, 0.4, pan=-0.4 + 0.15 * k,
                jit=0.002)

# ---------- финал: тема днём, «та-да» F6/9, звон до конца ----------
mar_bar(S3, 0, ("F", "C7"))
bass_bar(S3, 0, ("F", "C7"), "F")
drums_bar(S3, 0, dict(kick=[(0, .85), (2, .65)], clap=[(1, .65), (3, .75)], shk=H8(.3, .22)))
mel_bar(S3, 0, [(0, "F5"), (0.5, "A5"), (1, "C6"), (2, "E6"), (2.5, "G6"), (3, "Bb6"), (3.5, "C7")], xylo, 0.8)
mel_bar(S3, 0, [(0, "F6"), (0.5, "A6"), (1, "C7"), (2, "E7"), (2.5, "G7"), (3, "Bb7")], chip, 0.2, bus_="chip",
        pan=-0.3)
add(FIN, "pad", pad, ["F3", "C4", "A4"], 0.3, TOTAL - FIN, 1500, 0.4, 1.0, jit=0)
TD = S3.T(4)
for j, m in enumerate(VOIC["F69"]):
    add(TD + 0.018 * j, "mar", marimba, m, 0.85, 1.6, pan=-0.35 + 0.17 * j, jit=0)
for k in range(10):  # маримба «тремоло» на звоне аккорда, затихает
    for j, m in enumerate(("A4", "C5")):
        add(TD + 0.25 + k * S3.beat / 4 + 0.01 * j, "mar", marimba, m, 0.35 * 0.86 ** k, 0.8, pan=-0.2 + 0.4 * j,
            jit=0.002)
add(TD, "bass", pizz, "F1", 1.0, 1.2, jit=0)
add(TD, "bass", pizz, "F2", 0.55, 0.9, jit=0)
add(TD, "drums", kick, 0.8, jit=0)
add(TD, "drums", clap, 0.5, jit=0)
add(TD, "lead", xylo, "F6", 0.85, jit=0)
for j, m in enumerate(("F6", "A6", "C7", "D7", "G7", "A7", "C8")):
    add(TD + 0.04 + 0.06 * j, "chip", chip, m, 0.48 - 0.04 * j, 0.09, 0.25, 0.7, pan=-0.5 + 0.17 * j, jit=0)
add(TD + 1.4, "vib", vibes, "A5", 0.35, 1.8, pan=0.2, jit=0)
add(TD + 1.55, "vib", vibes, "F6", 0.3, 1.6, pan=-0.2, jit=0)

# ---------- рендер нот ----------
for t, b_, fn, a, pan, g in NOTES:
    put(BUS[b_], t, fn(*a), pan, g * db(BUS_DB[b_]))

tN = tt(N)


def env_pts(pts):
    return np.interp(tN, [p[0] for p in pts], [p[1] for p in pts])


# день ↔ вечер: маримба, ксилофон и хлопки гаснут на «вчера», вибрафон и пэд вступают; в финале снова день
DAY = env_pts([(0, 1), (T_EVE - 0.2, 1), (T_EVE + 1.0, 0), (FIN - 0.4, 0), (FIN - 0.05, 1), (TOTAL, 1)])
EVEN = env_pts([(0, 0), (T_EVE - 0.2, 0), (T_EVE + 1.0, 1), (TOTAL, 1)])
DARK = env_pts([(0, 0), (T_EVE - 0.2, 0), (T_EVE + 1.2, 0.7), (FIN - 0.5, 0.7), (FIN + 0.05, 0), (TOTAL, 0)])
for k in ("mar", "lead"):
    BUS[k] *= DAY
BUS["vib"] *= EVEN
BUS["vib"] *= np.vstack([1 + 0.28 * np.sin(2 * np.pi * 5.2 * tN), 1 + 0.28 * np.sin(2 * np.pi * 5.2 * tN + 1.2)])

# эхо колокольчиков: пунктирная восьмая, «пинг-понг»
d = int(0.75 * S1.beat * SR)
ch_ = BUS["chip"].copy()
for k, (gk, c) in enumerate(((0.32, 1), (0.16, 0), (0.07, 1))):
    sh = d * (k + 1)
    BUS["chip"][c, sh:] += gk * ch_[0 if c == 1 else 1, :-sh] * 0.7 + gk * ch_[c, :-sh] * 0.3
BUS["bass"] = eq(BUS["bass"], lambda f: lp(2200, 1)(f) * hp(35)(f) * (1 + 0.6 * bp(140, 0.8)(f)))
BUS["drums"] = eq(BUS["drums"], lp(10000, 1))
BUS["chip"] = eq(BUS["chip"], lp(8000, 1))

if args.stems:
    for nm, (a, b) in (("рассказ", (L(1), E(MORAL))), ("мораль днём", (T_MOR, T_EVE)), ("вечер", (T_EVE + 1, E(NL))),
                       ("финал", (FIN, TOTAL))):
        print(f"шины, K-RMS дБ ({nm}):", {k: round(float(dB(rms(kweight(mono(v[:, sl(a, b)]))))), 1)
                                          for k, v in BUS.items()})

# ---------- голос: огибающая для сайдчейна и уровни строк ----------
TMP = args.tmp or tempfile.mkdtemp(prefix="zerkalo_music_")
os.makedirs(TMP, exist_ok=True)
VOICE_FILE = args.voice or os.path.join(POEM, TM.get("voice", "voice.mp3"))
if not os.path.exists(VOICE_FILE):
    sys.exit(f"нет голоса {VOICE_FILE}")
vw = os.path.join(TMP, "voice_44k.wav")
subprocess.run(["ffmpeg", "-v", "error", "-y", "-i", VOICE_FILE, "-ac", "1", "-ar", str(SR), "-c:a", "pcm_s16le", vw],
               check=True)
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
act = np.clip((20 * np.log10(vf + 1e-12) - 20 * np.log10(rms(np.concatenate([VOICE[sl(s, e)] for s, e in LINES])))
               + 30) / 12, 0, 1)


def follow(x, up, down):
    cu, cd = np.exp(-0.01 / up), np.exp(-0.01 / down)
    out = np.empty_like(x)
    y = 0.0
    for i, a in enumerate(x):
        c = cu if a > y else cd
        y = c * y + (1 - c) * a
        out[i] = y
    return out


hold = act.copy()  # удержание ±0,12 с: в коротких паузах между словами музыка не «дышит»
for k in range(1, 13):
    hold[k:] = np.maximum(hold[k:], act[:-k])
    hold[:-k] = np.maximum(hold[:-k], act[k:])
act = hold
duck = np.maximum(follow(act, 0.03, 0.25), follow(act[::-1], 0.03, 0.25)[::-1])
duck = np.clip(np.interp(tN, np.arange(len(duck)) * hop / SR, duck), 0, 1)
for k in ("lead", "chip", "vib"):
    BUS[k] *= 1 - duck * (1 - db(LEAD_DUCK_DB))


# ---------- зал и сумма ----------
def make_ir(rt, length, seed):
    r = np.random.default_rng(seed)
    n = int(length * SR)
    t = tt(n)
    out = []
    for _ in range(2):
        lo = eq(r.standard_normal(n), lp(600, 1)) * np.exp(-6.9 * t / rt)
        mid = eq(r.standard_normal(n), lambda f: hp(600, 1)(f) * lp(4500, 1)(f)) * np.exp(-6.9 * t / (0.8 * rt))
        hi = eq(r.standard_normal(n), hp(4500, 1)) * np.exp(-6.9 * t / (0.4 * rt))
        x = lo + mid + 0.6 * hi
        x[: int(0.01 * SR)] = 0
        for dd, a in ((0.011, 0.5), (0.019, 0.35), (0.029, 0.3), (0.041, 0.2)):
            x[int(dd * SR)] += a * r.choice([-1, 1]) * 30
        out.append(x / np.sqrt(np.sum(x ** 2)))
    return out


SEND = {"bass": 0.03, "mar": 0.2, "lead": 0.3, "chip": 0.3, "vib": 0.45, "drums": 0.1, "pad": 0.3, "fx": 0.4}
dry = sum(BUS.values())
send = sum(SEND[k] * BUS[k] for k in BUS)
IR = make_ir(1.3, 1.8, 11)
m2 = 1 << (N + len(IR[0]) - 1).bit_length()
wet = np.vstack([np.fft.irfft(np.fft.rfft(send[c], m2) * np.fft.rfft(IR[c], m2), m2)[:N] for c in range(2)])
MUS = dry + 0.45 * wet
MUS = eq(MUS, lambda f: lp(11000, 1)(f) * hp(30)(f) * (1 - 0.3 * bp(2600, 0.8)(f)))  # место для голоса ≈2,6 кГц
# вечер: верха мягче
dark = eq(MUS, lp(2600, 1))
MUS = MUS * (1 - DARK) + dark * DARK
MUS *= 1 - duck * (1 - db(ALL_DUCK_DB))
del dry, send, wet, dark


# ---------- шумы ----------
def peak_pos(x):
    a = np.convolve(np.abs(mono(x)), np.ones(int(0.002 * SR)) / int(0.002 * SR), mode="same")
    return int(np.argmax(a))


def loud100(x):
    k = kweight(mono(x))
    n = int(0.1 * SR)
    return float(np.sqrt(np.max(np.convolve(k ** 2, np.ones(n) / n, mode="valid")) if len(k) > n else np.mean(k ** 2)))


def blocks(r, count, span, amp=1.0, crunch=0.6, lo=500, hi=2600):
    """кубики: короткие «деревянные» стуки разной высоты + хрусткие щелчки шума, чаще в начале"""
    out = np.zeros((2, int((span + 0.12) * SR)))
    for _ in range(count):
        t0 = span * r.random() ** 1.7
        f = float(np.exp(r.uniform(np.log(lo), np.log(hi))))
        m = int(0.06 * SR)
        t = tt(m)
        x = np.sin(2 * np.pi * f * t) * np.exp(-t / r.uniform(0.008, 0.02)) \
            + 0.4 * np.sin(2 * np.pi * 2.6 * f * t) * np.exp(-t / 0.006)
        k = int(r.uniform(0.003, 0.01) * SR)
        x[:k] += crunch * norm(eq(r.standard_normal(k), bp(r.uniform(2500, 6000), 0.5))) * np.exp(-np.arange(k) / (k / 3))
        a = amp * r.uniform(0.35, 1.0) * np.exp(-t0 / (0.6 * span + 1e-3))
        put(out, t0, ramp(x, 0.0003) * a, pan=r.uniform(-0.6, 0.6))
    return out


def s_mirror(r):
    """зеркало бьётся о траву: глухой «бум», хруст кубиков земли; через 0,35 с — второй мягкий удар"""
    n = int(1.1 * SR)
    t = tt(n)
    f = 46 + 75 * np.exp(-t / 0.045)
    boom = np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-t / 0.3)
    boom = np.tanh(1.8 * boom) / np.tanh(1.8)
    thud = norm(eq(r.standard_normal(n), lp(380, 2))) * np.exp(-t / 0.045)
    body = 0.85 * boom + 0.55 * thud
    out = stereo(ramp(body, 0.001, 0.05))
    put(out, 0.004, blocks(r, 26, 0.32, 0.55, 0.8, 600, 3200))
    m = int(0.4 * SR)
    t2 = tt(m)
    b2 = np.sin(2 * np.pi * np.cumsum(60 + 50 * np.exp(-t2 / 0.03)) / SR) * np.exp(-t2 / 0.12)
    b2 += 0.5 * norm(eq(r.standard_normal(m), lp(500, 2))) * np.exp(-t2 / 0.03)
    put(out, T_HOP, ramp(0.3 * b2, 0.001, 0.03))
    put(out, T_HOP + 0.004, blocks(r, 8, 0.12, 0.25, 0.6, 700, 3000))
    return out


def s_tick(r):
    """буква приземлилась: лёгкий пластиковый «тик»"""
    n = int(0.05 * SR)
    t = tt(n)
    f = r.uniform(1800, 2600)
    x = np.sin(2 * np.pi * f * t) * np.exp(-t / 0.006) + 0.45 * np.sin(2 * np.pi * 2.76 * f * t) * np.exp(-t / 0.003)
    x += 0.35 * norm(eq(r.standard_normal(n), hp(3500))) * np.exp(-t / 0.0012)
    return stereo(ramp(x, 0.0003, 0.01), r.uniform(-0.5, 0.5))


def s_tuk(r):
    """пинок: глухой «тук» по колену + облачко пыли"""
    n = int(0.3 * SR)
    t = tt(n)
    x = np.sin(2 * np.pi * np.cumsum(92 + 120 * np.exp(-t / 0.012)) / SR) * np.exp(-t / 0.055)
    x += 0.45 * norm(eq(r.standard_normal(n), bp(850, 0.7))) * np.exp(-t / 0.006)
    x += 0.12 * norm(eq(r.standard_normal(n), bp(2600, 0.6))) * (t / 0.02) * np.exp(1 - t / 0.02)
    return stereo(ramp(x, 0.0005, 0.03), -0.2)


def s_boing(r, j=0):
    """прыжок: пружинный «боинг» — тон едет вверх и дрожит"""
    n = int(0.42 * SR)
    t = tt(n)
    f0 = 165 * 1.07 ** j
    f = f0 * (1 + 0.95 * (1 - np.exp(-t / 0.06))) * (1 + 0.07 * np.exp(-t / 0.22) * np.sin(2 * np.pi * 21 * t))
    ph = 2 * np.pi * np.cumsum(f) / SR
    x = (np.sin(ph) + 0.35 * np.sin(2 * ph) + 0.15 * np.sin(3 * ph)) * (1 - np.exp(-t / 0.004)) * np.exp(-t / 0.13)
    k = int(0.004 * SR)
    x[:k] += 0.3 * norm(eq(r.standard_normal(k), bp(1500, 0.6)))
    return stereo(ramp(x, 0.0005, 0.04), 0.15 * (-1) ** j)


def s_scatter(r):
    """портреты рассыпаются: хлопок, шесть «попов» по очереди (через 0,04 с) и стук кубиков"""
    n = int(0.75 * SR)
    t = tt(n)
    out = np.zeros((2, n))
    c = norm(eq(r.standard_normal(n), bp(1300, 0.8))) * np.exp(-t / 0.018)
    put(out, 0, ramp(c, 0.0005), pan=0.0)
    for i in range(6):
        m = int(0.05 * SR)
        tm = tt(m)
        p = np.sin(2 * np.pi * np.cumsum(1300 - 800 * tm / 0.05) / SR) * np.exp(-tm / 0.014)
        p += 0.4 * norm(eq(r.standard_normal(m), bp(2200, 0.6))) * np.exp(-tm / 0.004)
        put(out, 0.04 * i, ramp(p, 0.0005) * (0.55 - 0.04 * i), pan=-0.6 + 0.24 * i)
    put(out, 0.03, blocks(r, 20, 0.5, 0.45, 0.6, 700, 3000))
    return out


def s_puff(r):
    """облачко-совет рассыпается: мягкий «пуф» и шорох кубиков-облачков"""
    n = int(0.6 * SR)
    t = tt(n)
    env = (t / 0.025) * np.exp(1 - t / 0.025)
    x = norm(eq(r.standard_normal(n), lp(900, 2))) * env + 0.35 * norm(eq(r.standard_normal(n), bp(1800, 0.7))) * \
        np.exp(-t / 0.06) * (1 - np.exp(-t / 0.01))
    out = stereo(ramp(x, 0.002, 0.05), 0.1)
    put(out, 0.08, blocks(r, 10, 0.4, 0.2, 0.4, 900, 2600))
    return out


def s_coins(r):
    """мешочек с монетами: звон нескольких монет (неровные обертоны) и шорох мешковины"""
    n = int(0.75 * SR)
    t = tt(n)
    out = np.zeros((2, n))
    for d, a in ((0, 1), (0.045, .7), (0.09, .85), (0.15, .5), (0.21, .6), (0.29, .4), (0.37, .3)):
        m = int(0.35 * SR)
        tm = tt(m)
        f0 = r.uniform(2300, 3800)
        x = np.zeros(m)
        for ratio, aa, tau in ((1, 1, .11), (1.47, .6, .07), (2.09, .4, .05), (2.76, .25, .035)):
            if f0 * ratio < 17000:
                x += aa * np.sin(2 * np.pi * f0 * ratio * tm + r.uniform(0, 6)) * np.exp(-tm / (tau * r.uniform(.6, 1.2)))
        k = int(0.0015 * SR)
        x[:k] += 0.4 * r.standard_normal(k)
        put(out, d, ramp(x, 0.0003) * a, pan=r.uniform(-0.4, 0.4))
    rust = norm(eq(r.standard_normal(n), bp(3000, 0.8))) * np.sin(np.pi * np.clip(t / 0.45, 0, 1)) ** 2
    out += 0.08 * stereo(rust)
    return out


title_ticks = lambda t0: [(t0 + TITLE_STEP * k + TITLE_LAND, "tick", -19, f"буква названия {k + 1} встаёт на место")
                          for k in range(TITLE_N)]
D5 = (E(5) + 0.15 - L(5)) / JUMPS
SFX_PLAN = [(T_LAND, "mirror", -12, "зеркало падает с неба и ударяется о траву, кубики пыли")] \
    + title_ticks(TITLE_T0) \
    + [(KEY["tolk"] + 0.05, "tuk", -14, "Мартышка толкает Мишку ногой, «!» и пыль")] \
    + [(L(5) + k * D5, "boing", -15, f"прыжок Мартышки {k + 1} (ужимки и прыжки)") for k in range(JUMPS)] \
    + [(KEY["schitat"], "scatter", -13, "портреты кумушек рассыпаются на кубики")] \
    + [(KEY["popustu"], "puff", -15, "облачко-совет рассыпается")] \
    + [(KEY["nechist"], "coins", -14, "Климыч хватает мешочек с монетами")] \
    + title_ticks(E(NL) + FIN_TITLE_DT)
SFXFN = dict(mirror=s_mirror, tick=s_tick, tuk=s_tuk, boing=s_boing, scatter=s_scatter, puff=s_puff, coins=s_coins)


def line_of(t):
    inside = [i for i, (s, e) in enumerate(LINES) if s <= t <= e]
    if inside:
        return inside[0]
    near = [(min(abs(t - s), abs(t - e)), i) for i, (s, e) in enumerate(LINES) if s - 0.15 <= t <= e + 0.15]
    return min(near)[1] if near else None


SFX = np.zeros((2, N))
SFX_LOG, SFX_JSON = [], []
nb = 0
for j, (te, kind, to, why) in enumerate(SFX_PLAN):
    r = np.random.default_rng(700 + j)
    if kind == "boing":
        x = s_boing(r, nb)
        nb += 1
    else:
        x = SFXFN[kind](r)
    ip = peak_pos(x)
    start = te + LAG - ip / SR
    tpk = start + ip / SR
    li = line_of(tpk)
    ref = V_LN[li] if li is not None else V_MEAN
    g = ref * db(to) / (loud100(x) + 1e-12)
    put(SFX, start, x * g)
    where = f"строка {li + 1}" if li is not None else "вне голоса"
    SFX_LOG.append(f"{te:6.2f} {kind:8s} пик {tpk:6.2f}  {to:+.0f} дБ ({where}) — {why}")
    SFX_JSON.append({"t": round(te, 3), "peak": round(tpk, 3), "kind": kind, "db": to, "ref": where, "why": why})

# ---------- огибающая громкости: строки, переход к морали, вступление, финал ----------
GAPS = [i for i in range(NL - 1) if STZ[i + 1] != STZ[i]]
I_WIN = (0.3, L(1) - 0.25)
F_WIN = (FIN + 0.05, TOTAL - FADE_OUT)
G_WIN = [(E(i + 1) + 0.25, L(i + 2) - 0.15) for i in GAPS]
TGT = [LINE_DB.get(STZ[i], -19.0) for i in range(NL)]


def curve(gl, g_in, gg, g_fi):
    pts = [(0.0, g_in), (L(1) - 0.25, g_in)]
    for i, (s, e) in enumerate(LINES):
        pts += [(s - 0.04, gl[i]), (e, gl[i])]
        if i in GAPS:
            a, b = G_WIN[GAPS.index(i)]
            pts += [(a, gg[GAPS.index(i)]), (b, gg[GAPS.index(i)])]
        elif i + 1 < NL and L(i + 2) - e > 0.12:  # пауза внутри части: не громче соседних строк
            mn = min(gl[i], gl[i + 1])
            pts += [(e + 0.04, mn), (L(i + 2) - 0.08, mn)]
    pts += [(E(NL) + 0.5, g_fi), (TOTAL, g_fi)]
    pts.sort()
    grid = np.arange(0, TOTAL + 0.01, 0.01)  # сглаживание 0,25 с: уровень между строками меняется плавно
    c = np.interp(grid, [p[0] for p in pts], [dB(p[1]) for p in pts])
    w = np.hanning(27)
    c = np.convolve(np.pad(c, 13, mode="edge"), w / w.sum(), mode="valid")
    return db(np.interp(tN, grid, c))


KM = kweight(mono(MUS))
gl = [V_LN[i] * db(TGT[i]) / (rms(KM[sl(s, e)]) + 1e-9) for i, (s, e) in enumerate(LINES)]
g_in = V_MEAN * db(INTRO_DB) / rms(KM[sl(*I_WIN)])
gg = [V_MEAN * db(GAP_DB) / rms(KM[sl(*w)]) for w in G_WIN]
g_fi = V_MEAN * db(FIN_DB) / rms(KM[sl(*F_WIN)])
for _ in range(10):  # подгонка с учётом скатов огибающей
    mus = KM * curve(gl, g_in, gg, g_fi)
    for i, (s, e) in enumerate(LINES):
        gl[i] *= db(np.clip(TGT[i] - dB(rms(mus[sl(s, e)]) / V_LN[i]), -6, 6))
    for st in set(STZ):
        idx = [i for i in range(NL) if STZ[i] == st]
        med = float(np.median([dB(gl[i]) for i in idx]))
        for i in idx:
            gl[i] = db(np.clip(dB(gl[i]), med - GL_SPREAD, med + GL_SPREAD))
    g_in *= db(INTRO_DB - dB(rms(mus[sl(*I_WIN)]) / V_MEAN))
    gg = [g * db(GAP_DB - dB(rms(mus[sl(*w)]) / V_MEAN)) for g, w in zip(gg, G_WIN)]
    g_fi *= db(FIN_DB - dB(rms(mus[sl(*F_WIN)]) / V_MEAN))
G = curve(gl, g_in, gg, g_fi)
if args.stems:
    print("усиление строк, дБ:", [round(float(dB(g)), 1) for g in gl])
MUS *= G

fade = np.ones(N)
k = int(FADE_IN * SR)
fade[:k] = np.sin(np.linspace(0, np.pi / 2, k)) ** 2
k = int(FADE_OUT * SR)
fade[-k:] = np.cos(np.linspace(0, np.pi / 2, k)) ** 2
OUT = (MUS + SFX) * fade
if not np.all(np.isfinite(OUT)):
    sys.exit("в музыке NaN/Inf")
peak = float(np.max(np.abs(OUT)))
if peak > db(-1.0):
    print(f"! пик {dB(peak):.1f} dBFS — опускаю всё до −1,2 dBFS (уровни к голосу сдвинутся)", file=sys.stderr)
    OUT *= db(-1.2) / peak
    peak = db(-1.2)


def write(path, x):
    pcm = (np.clip(x, -1, 1) * 32767).round().astype("<i2").T.copy()
    with wave.open(path, "wb") as w:
        w.setnchannels(2)
        w.setsampwidth(2)
        w.setframerate(SR)
        w.writeframes(pcm.tobytes())


write(args.out, OUT)
with open(args.sfx_out, "w", encoding="utf-8") as f:
    json.dump(SFX_JSON, f, ensure_ascii=False, indent=1)
if args.stems:
    os.makedirs(args.stems, exist_ok=True)
    write(os.path.join(args.stems, "music_only.wav"), MUS * fade)
    write(os.path.join(args.stems, "sfx_only.wav"), SFX * fade)


# ---------- отчёт ----------
def ebur(path):
    p = subprocess.run(["ffmpeg", "-nostats", "-hide_banner", "-i", path, "-af", "ebur128=peak=true", "-f", "null", "-"],
                       capture_output=True, text=True)
    s = p.stderr[p.stderr.rfind("Summary:"):]
    i = re.search(r"I:\s+(-?[\d.]+) LUFS", s)
    pk = re.search(r"Peak:\s+(-?[\d.]+) dBFS", s)
    return float(i[1]) if i else None, float(pk[1]) if pk else None


KO = kweight(mono(OUT))
KMO = kweight(mono(MUS * fade))
f1 = lambda x: round(float(x), 1)
lines_db = [f1(dB(rms(KMO[sl(s, e)]) / V_LN[i])) for i, (s, e) in enumerate(LINES)]
lines_all = [f1(dB(rms(KO[sl(s, e)]) / V_LN[i])) for i, (s, e) in enumerate(LINES)]
under_m = np.concatenate([KMO[sl(s, e)] for s, e in LINES])
print(f"сетка: рассказ {S1.t0:.2f} с, {NB1} долей, {60 / S1.beat:.1f} уд/мин; мораль {S2.t0:.2f} с, {NB2} долей, "
      f"{60 / S2.beat:.1f} уд/мин; финал {FIN:.2f} с, «та-да» {TD:.2f} с; вечер с {T_EVE:.2f} с")
print("шумы:\n  " + "\n  ".join(SFX_LOG))
mi, mp = ebur(args.out)
print(json.dumps({
    "total": TOTAL, "samples": N, "V0": V0, "OUTRO": OUTRO, "fin": FIN,
    "музыка к голосу строки, дБ (K-RMS)": lines_db,
    "музыка+шумы к голосу строки": lines_all,
    "под голосом только музыка": f1(dB(rms(under_m) / V_MEAN)),
    "вступление": f1(dB(rms(KO[sl(*I_WIN)]) / V_MEAN)),
    "переход к морали": [f1(dB(rms(KO[sl(*w)]) / V_MEAN)) for w in G_WIN], "финал": f1(dB(rms(KO[sl(*F_WIN)]) / V_MEAN)),
    "пик dBFS": f1(dB(peak)), "music.wav ebur128 I LUFS": mi, "true peak dBFS": mp,
}, ensure_ascii=False))

# ---------- проверка сведением (ffmpeg ebur128) ----------
if args.check:
    cut = lambda x: np.concatenate([x[..., sl(s, e)] for s, e in LINES], axis=-1)
    vs = np.vstack([VOICE, VOICE])
    files = {"голос (строки)": cut(vs), "музыка+шумы (те же отрезки)": cut(OUT),
             "только музыка (те же отрезки)": cut(MUS * fade), "сведение целиком": vs + OUT}
    res = {}
    for name, x in files.items():
        pth = os.path.join(TMP, f"chk_{len(res)}.wav")
        write(pth, x)
        res[name] = ebur(pth)
    for name, (i, pk) in res.items():
        print(f"ebur128 {name:32s} I {i} LUFS, true peak {pk} dBFS")
    vi = res["голос (строки)"][0]
    print(f"под голосом: музыка+шумы {res['музыка+шумы (те же отрезки)'][0] - vi:+.1f} LU, "
          f"только музыка {res['только музыка (те же отрезки)'][0] - vi:+.1f} LU к голосу")
if not args.tmp:
    shutil.rmtree(TMP, ignore_errors=True)
print(f"готово: {args.out}, {N / SR:.3f} с, пик {dB(peak):.1f} dBFS, {time.time() - T_RUN:.1f} с")
