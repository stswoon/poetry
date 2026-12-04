#!/usr/bin/env python3
"""Музыка и шумы к «Зимнему утру» (А. С. Пушкин, 1829), стиль «Переписка в мессенджере».

Своя музыка, синтез на numpy: лёгкий утренний лоу-фай/поп, ре мажор. Электропиано (FM, «чемоданный» тремоло),
колокольчики-глокеншпиль, тёплый бас, мягкий бит (бочка, щелчок пальцами, шейкер), лёгкая «плывущая» плёнка.
Сетка своя на каждую строфу: число долей подбирается так, чтобы первая строка строфы и финальная карточка
приходились на сильную долю, а темп был близок к задуманному (≈94 / 88 / 96 / 92 / 116 уд/мин).

  0 … L1        экран блокировки: тихий пэд, после уведомления — IV–V (Gmaj9 → A7sus4) и мотив колокольчиков, громче;
  строфа 1      «утро»: Dmaj9 | Bm7 | Gmaj9 | A13, бит лоу-фай, колокольчики; в паузе A7sus4 → A7b9, бит гаснет;
  строфа 2      «вчерашняя вьюга»: ре минор Dm9 | B♭maj7 | Gm9 | A7b9, тише, без бита (только мягкая бочка),
                тёмный пэд, мелодия электропиано внизу; на «А нынче…» B♭ → C, колокольчики бегут вверх — и
  строфа 3      «яркое утро»: снова ре мажор Dadd9 | F♯m7 | Gmaj9 | Asus4–A, бит, шейкер, искры в верхах;
  строфа 4      «янтарная комната»: Gmaj9 | F♯m7 | Em9 | A13, тёплый пэд, щётки, электропиано поёт мелодию;
                в паузе разгон: A7sus4 → A7, бочка на каждую долю, бубенцы, нарастающий шум;
  строфа 5      «санки»: быстрее (≈114), D | Bm | G | A, бас восьмыми, бубенцы, к финалу G → A7;
  fin … конец   карточка с названием: Dmaj9 с арпеджио колокольчиков, плагальное G6/D → Dmaj9, затухание.

Громкость (K-взвешенный RMS, как в EBU R128): музыка + шумы под каждой строкой на −19 дБ к голосу этой строки
(строфа 2 — −20,5, строфа 5 — −18,5); сайдчейн по огибающей голоса: вся музыка ещё −2 дБ, мелодия −6 дБ, пока
звучит голос (с удержанием ±0,12 с, чтобы музыка не «дышала» в коротких паузах); в паузе внутри строфы музыка не
громче соседних строк; усиление строк в строфе — не дальше ±6 дБ от медианы. Вступление −9 дБ, паузы между
строфами −11 дБ, финал −8 дБ к среднему голосу. Fade-in 0,3 с, fade-out 1,5 с.
Шумы из sfx.json (t, kind, dur, why): синтез кодом, пик на кадр (1/30 с) позже t; длинные (wind, crackle,
bells) начинаются на t + 1/30, длятся dur и идут за громкостью голоса строка за строкой (±4 дБ).
Уровни — SFX_IN (под голосом, к строке) и SFX_OUT (вне голоса).

Запуск: python3 make_music.py [--check] [--stems папка] [--voice ../voice.mp3] [--out music.wav]
Читает events.json (L1…, E1…, V0, OUTRO, total, fin — пишет video/build.py), sfx.json и голос (из
../timings.json, поле voice). Пишет только music.wav: 44,1 кГц, 16 бит, стерео, длина = total, голоса в нём нет.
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
LINE_DB = [-19.0, -20.5, -19.0, -19.0, -18.5]  # музыка + шумы под строкой к голосу строки, по строфам, дБ
INTRO_DB, GAP_DB, FIN_DB = -9.0, -11.0, -8.0    # к среднему голосу
LEAD_DUCK_DB, ALL_DUCK_DB = -6.0, -2.0           # пока звучит голос
GL_SPREAD = 6.0                                  # защита от провалов: усиление строки ±6 дБ от медианы строфы
FADE_IN, FADE_OUT = 0.3, 1.5
SFX_IN = {  # громкое окно 100 мс (у длинных — RMS за всё время) к голосу строки, дБ
    "notify": -20, "tap": -25, "swoosh": -24, "send": -26, "caption": -30, "pop": -23, "alarm": -20,
    "online": -24, "wind": -25, "sparkle": -22, "crackle": -24, "crack": -15, "vote": -23, "bells": -24,
    "pin": -23, "receive": -21, "chime": -20,
}
SFX_OUT = {  # те же шумы вне голоса (вступление, паузы, финал) к среднему голосу, дБ
    "notify": -12, "tap": -19, "swoosh": -18, "send": -20, "caption": -24, "pop": -17, "alarm": -15,
    "online": -18, "wind": -19, "sparkle": -17, "crackle": -19, "crack": -12, "vote": -18, "bells": -19,
    "pin": -18, "receive": -14, "chime": -12,
}
LONG = {"wind", "crackle", "bells"}

# ---------- аргументы и время ----------
ap = argparse.ArgumentParser(description="музыка и шумы к «Зимнему утру»")
ap.add_argument("--events", default=os.path.join(HERE, "events.json"))
ap.add_argument("--sfx", default=os.path.join(HERE, "sfx.json"))
ap.add_argument("--voice", help="голос (по умолчанию из ../timings.json)")
ap.add_argument("--out", default=os.path.join(HERE, "music.wav"))
ap.add_argument("--tmp", help="папка для временных WAV (по умолчанию — временная, удаляется)")
ap.add_argument("--stems", help="папка для отладки: музыка и шумы отдельно")
ap.add_argument("--check", action="store_true", help="свести с голосом и измерить ebur128")
args = ap.parse_args()

with open(args.events, encoding="utf-8") as f:
    EV = json.load(f)
with open(args.sfx, encoding="utf-8") as f:
    SFX_LIST = json.load(f)
TM_PATH = os.path.join(POEM, "timings.json")
TM = None
if os.path.exists(TM_PATH):
    with open(TM_PATH, encoding="utf-8") as f:
        TM = json.load(f)

V0 = float(EV["V0"])
TOTAL = float(EV["total"])
N = int(round(TOTAL * SR))
NL = max(int(k[1:]) for k in EV if re.fullmatch(r"L\d+", k))
LINES = [(float(EV[f"L{i}"]), float(EV[f"E{i}"])) for i in range(1, NL + 1)]
L = lambda n: LINES[n - 1][0]
E = lambda n: LINES[n - 1][1]
FIN = float(EV.get("fin", E(NL) + 1.3))

if TM and len(TM.get("lines", [])) == NL and all("stanza" in l for l in TM["lines"]):
    STZ = [int(l["stanza"]) for l in TM["lines"]]
else:
    STZ = [i // 6 + 1 for i in range(NL)]
if TM:
    tot_tm = V0 + float(TM["voiceDuration"]) + float(EV.get("OUTRO", 0))
    off = [i + 1 for i, l in enumerate(TM.get("lines", [])[:NL]) if abs(V0 + l["start"] - L(i + 1)) > 0.02]
    if abs(tot_tm - TOTAL) > 0.02 or off:
        print(f"! events.json не совпадает с timings.json (длина {TOTAL} ≠ {tot_tm:.2f} или строки {off[:5]}) — "
              "пересобери video/build.py", file=sys.stderr)
ST_FIRST = [i for i in range(NL) if i == 0 or STZ[i] != STZ[i - 1]]
SEC_OF_LINE = [sum(1 for j in ST_FIRST if j <= i) - 1 for i in range(NL)]

RNG = np.random.default_rng(1829)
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
def eq(x, H, pad=8192):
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


def smooth_rand(n, rate, r):
    """плавная случайная кривая 0…1 с характерной частотой rate, Гц"""
    k = int(n / SR * rate) + 3
    y = np.interp(np.arange(n), np.linspace(0, n, k), r.random(k))
    y = eq(y - y.mean(), lp(rate, 2)) + y.mean()
    return (y - y.min()) / (np.ptp(y) + 1e-12)


def band_glide(n, fc, r, lo=150.0, hi=12000.0, step=0.5, bw=0.3):
    """шум, полоса которого следует за fc(t): банк полос, веса по расстоянию в октавах"""
    out = np.zeros(n)
    lf = np.log2(np.maximum(fc, 20.0))
    for c in lo * 2 ** np.arange(0, np.log2(hi / lo) + 1e-9, step):
        g = np.exp(-0.5 * ((lf - np.log2(c)) / step) ** 2)
        if g.max() < 2e-3:
            continue
        out += g * eq(r.standard_normal(n), bp(c, bw))
    return out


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


# ---------- инструменты ----------
def ep(m, vel, dur, bright=1.0):
    """электропиано: FM 1:1 с гаснущим индексом (мягкий «лай» на сильном ударе) + короткий звон язычка"""
    f = hz(m)
    rel = 0.2
    n = int((dur + rel + 0.02) * SR)
    t = tt(n)
    tau = float(np.clip(2.4 * (220 / f) ** 0.55, 0.5, 3.2))
    env = 0.55 * np.exp(-t / tau) + 0.45 * np.exp(-t / (0.2 * tau))
    k = int(dur * SR)
    env[k:] *= np.clip(1 - np.arange(n - k) / (rel * SR), 0, 1) ** 2
    idx = bright * (0.35 + 1.25 * vel) * np.exp(-t / 0.2) + 0.25 * bright
    ph = 2 * np.pi * f * t
    x = np.sin(ph + idx * np.sin(ph)) + 0.12 * np.sin(2 * ph) * np.exp(-t / 0.5)
    if f * 7 < 12000:
        x += 0.16 * vel * bright * np.sin(7 * ph) * np.exp(-t / 0.012)
    return vel * ramp(x * env, 0.0025)


def glock(m, vel, dec=1.0):
    """колокольчики: металлическая пластинка, неровные обертоны, мягкий молоточек"""
    f = hz(m)
    n = int((1.5 * dec + 0.3) * SR)
    t = tt(n)
    x = np.zeros(n)
    s = (1046.5 / f) ** 0.3 * dec
    for r_, a, tau in ((1.0, 1.0, 1.0), (2.71, 0.3, 0.3), (5.15, 0.11, 0.11), (8.4, 0.04, 0.045)):
        if f * r_ < 16000:
            x += a * np.sin(2 * np.pi * f * r_ * t + r_) * np.exp(-t / (tau * s))
    k = int(0.004 * SR)
    x[:k] += 0.1 * eq(RNG.standard_normal(k), bp(min(3 * f, 9000), 0.8)) * np.exp(-np.arange(k) / (0.0008 * SR))
    return vel * ramp(x, 0.0006)


def bass(m, vel, dur):
    """тёплый бас: синус с мягким перегрузом, вторая гармоника для маленьких динамиков"""
    f = hz(m)
    rel = 0.09
    n = int((dur + rel) * SR)
    t = tt(n)
    x = np.sin(2 * np.pi * f * t) + 0.32 * np.sin(4 * np.pi * f * t + 0.4) * np.exp(-t / 0.6) \
        + 0.1 * np.sin(6 * np.pi * f * t) * np.exp(-t / 0.18)
    x = np.tanh(1.3 * x) / np.tanh(1.3)
    env = (0.72 + 0.28 * np.exp(-t / 0.14)) * np.exp(-t / 3.0)
    k = int(dur * SR)
    env[k:] *= np.clip(1 - np.arange(n - k) / (rel * SR), 0, 1)
    return vel * ramp(x * env, 0.007)


def kick(vel):
    n = int(0.42 * SR)
    t = tt(n)
    f = 46 + 72 * np.exp(-t / 0.03)
    x = np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-t / 0.2)
    x += 0.12 * eq(RNG.standard_normal(n), lp(2500)) * np.exp(-t / 0.003)
    return vel * ramp(np.tanh(1.4 * x), 0.001)


def snap(vel):
    """щелчок пальцами: трение (тихий предщелчок) + сухой хлопок полосой ≈2,3 кГц"""
    n = int(0.16 * SR)
    t = tt(n)
    body = norm(eq(RNG.standard_normal(n), bp(2300, 0.45))) * np.exp(-t / 0.016)
    body += 0.3 * np.sin(2 * np.pi * 1650 * t) * np.exp(-t / 0.008)
    k = int(0.004 * SR)
    x = np.concatenate([np.zeros(k), body])[:n]
    x[:k] += 0.25 * norm(eq(RNG.standard_normal(k), hp(3000))) * np.linspace(0.3, 1, k)
    return vel * ramp(x, 0.0005)


def brush(vel):
    n = int(0.24 * SR)
    t = tt(n)
    env = (1 - np.exp(-t / 0.012)) * np.exp(-t / 0.07)
    return vel * norm(eq(RNG.standard_normal(n), bp(3600, 0.9))) * env


def hat(vel):
    n = int(0.09 * SR)
    t = tt(n)
    return vel * norm(eq(RNG.standard_normal(n), hp(7000))) * np.exp(-t / 0.02)


def shaker(vel):
    n = int(0.11 * SR)
    t = tt(n)
    env = (t / 0.012) * np.exp(1 - t / 0.012)
    return vel * norm(eq(RNG.standard_normal(n), bp(6000, 0.6))) * env


def make_shake(seed, count=9, spread=0.025, length=0.32):
    """встряхнуть связку бубенцов: несколько шариков-звонков с разбросом удара + шорох"""
    r = np.random.default_rng(seed)
    n = int(length * SR)
    t = tt(n)
    x = np.zeros(n)
    for _ in range(count):
        i0 = int(r.uniform(0, spread) * SR)
        f = r.uniform(2700, 6500)
        a = r.uniform(0.4, 1.0)
        tl = t[: n - i0]
        for ratio, aa, tau in ((1.0, 1.0, r.uniform(0.04, 0.1)), (1.47, 0.5, 0.03), (2.09, 0.25, 0.02)):
            if f * ratio < 17000:
                x[i0:] += a * aa * np.sin(2 * np.pi * f * ratio * tl + r.uniform(0, 6)) * np.exp(-tl / tau)
    x += 0.35 * norm(eq(r.standard_normal(n), hp(6000))) * np.exp(-t / 0.018)
    return ramp(norm(x), 0.0008)


SHAKES = [make_shake(70 + i) for i in range(8)]


def bells(vel):
    return vel * SHAKES[int(RNG.integers(len(SHAKES)))]


def pad(notes, vel, dur, cutoff, att=0.6, rel=0.9):
    """пэд: в каждом канале своя расстройка (±6 центов), мягкая «пила», фильтр, медленная атака"""
    n = int((dur + rel) * SR)
    t = tt(n)
    out = np.zeros((2, n))
    for m in notes:
        f = hz(m)
        for c, det in ((0, -6), (1, 6)):
            ff = f * 2 ** (det / 1200)
            ph = 2 * np.pi * ff * t + RNG.uniform(0, 6.28)
            out[c] += sum(np.sin(k * ph) / k ** 1.3 for k in range(1, int(min(10, 5000 / ff)) + 1))
    out = eq(out, lp(cutoff, 2)) / len(notes)
    env = np.ones(n)
    ka, kd = int(att * SR), int(dur * SR)
    env[:ka] = np.sin(np.linspace(0, np.pi / 2, ka)) ** 2
    env[kd:] *= np.cos(np.linspace(0, np.pi / 2, n - kd)) ** 2
    return vel * out * env


def riser(dur, seed, f0=500.0, f1=7000.0):
    n = int(dur * SR)
    u = tt(n) / dur
    r = np.random.default_rng(seed)
    x = np.vstack([norm(band_glide(n, f0 * (f1 / f0) ** u, r, lo=300, hi=12000)) for _ in range(2)])
    return ramp(x * u ** 2.2, 0.05, 0.03)


# ---------- гармония и мелодии ----------
CH = {  # аккорд: (бас, голоса электропиано)
    "Dmaj9": ("D2", ["F#3", "A3", "C#4", "E4"]), "Dadd9": ("D2", ["F#3", "A3", "D4", "E4"]),
    "D": ("D2", ["F#3", "A3", "D4"]), "D7": ("D2", ["F#3", "C4", "E4", "A4"]),
    "Bm7": ("B1", ["A3", "B3", "D4", "F#4"]), "Bm": ("B1", ["F#3", "B3", "D4"]),
    "Gmaj9": ("G1", ["F#3", "A3", "B3", "D4"]), "G": ("G1", ["G3", "B3", "D4"]),
    "G6/D": ("D2", ["G3", "B3", "D4", "E4"]),
    "A13": ("A1", ["G3", "C#4", "F#4", "B4"]), "A7": ("A1", ["G3", "C#4", "E4", "A4"]), "A": ("A1", ["E3", "A3", "C#4"]),
    "A7sus4": ("A1", ["G3", "A3", "D4", "E4"]), "A7b9": ("A1", ["G3", "Bb3", "C#4", "E4"]),
    "Em7": ("E2", ["G3", "B3", "D4", "E4"]), "Em9": ("E2", ["G3", "B3", "D4", "F#4"]),
    "F#m7": ("F#2", ["A3", "C#4", "E4", "F#4"]),
    "Dm9": ("D2", ["F3", "A3", "C4", "E4"]), "Bbmaj7": ("Bb1", ["F3", "A3", "Bb3", "D4"]),
    "Gm9": ("G1", ["Bb3", "D4", "F4", "A4"]), "Cadd9": ("C2", ["E3", "G3", "C4", "D4"]),
}
H8 = lambda a, b: [(k / 2, a if k % 2 == 0 else b) for k in range(8)]
STYLES = [
    dict(name="утро", bpm=94, swing=0.08, strum=0.0, bright=0.9, lead="glock", lead_vel=0.55, pad=None,
         loop=["Dmaj9", "Bm7", "Gmaj9", "A13"], turn=[("A7sus4", 2), ("A7b9", 2)],
         ep=[(0, 1.4, .75), (1.75, .6, .45), (2.5, 1.3, .6)],
         bass=[(0, 1.3, .9, 0), (2.5, 1.2, .7, 0)],
         drums=dict(kick=[(0, .85), (2.5, .65)], snap=[(1, .65), (3, .7)], hat=H8(.3, .2)),
         fill=dict(kick=[(0, .8)], snap=[(1, .6)], hat=[(k / 2, .3 - .028 * k) for k in range(8)]),
         mel=[[(0, "A6"), (1, "F#6"), (1.5, "E6"), (2.5, "F#6")],
              [(0, "D6"), (1.5, "F#6"), (2.5, "A6")],
              [(0, "B6"), (0.5, "A6"), (1.5, "F#6"), (2.5, "D6")],
              [(0, "E6"), (1.5, "C#6"), (2.5, "E6"), (3.5, "G6")],
              [(0, "F#6"), (0.5, "A6"), (1.5, "C#7"), (2.5, "A6")],
              [(0, "B6"), (1, "F#6"), (2.5, "D6")],
              [(0, "D7"), (1, "B6"), (1.5, "A6"), (2.5, "F#6")],
              [(0, "E6"), (1, "F#6"), (2, "G6"), (3, "A6")]],
         turn_lead="glock",
         turn_mel=[(0, "E7"), (0.5, "D7"), (1, "A6"), (1.5, "G6"), (2, "E6"), (2.5, "C#6"), (3, "Bb5"), (3.5, "A5")]),
    dict(name="вьюга", bpm=86, swing=0.0, strum=0.012, bright=0.6, lead="ep", lead_vel=0.5,
         pad=dict(vel=0.5, cut=850),
         loop=["Dm9", "Bbmaj7", "Gm9", "A7b9"], turn=[("Bbmaj7", 2), ("Cadd9", 2)],
         ep=[(0, 3.8, .5)],
         bass=[(0, 3.7, .8, 0)],
         drums=dict(kick=[(0, .45)]),
         fill=dict(kick=[(0, .5), (2, .6)], snap=[(3, .45), (3.5, .55)],
                   hat=[(2 + k / 4, .08 + .04 * k) for k in range(8)], riser=.6),
         mel=[[(0, "A4"), (1.5, "D5"), (2, "E5"), (3, "F5")],
              [(0, "F5"), (1.5, "D5"), (2.5, "A4")],
              [(0, "Bb4"), (1.5, "D5"), (2.5, "A5"), (3.5, "G5")],
              [(0, "E5"), (1, "C#5"), (2, "Bb4"), (3, "A4")],
              [(0, "D5"), (1, "F5"), (2.5, "E5")],
              [(0, "D5"), (2, "Bb4"), (3, "C5")],
              [(0, "D5"), (1.5, "F5"), (2.5, "E5"), (3.5, "D5")],
              [(0, "C#5"), (2, "E5"), (3, "G5")]],
         turn_lead="glock",
         turn_mel=[(0, "D6"), (0.5, "F6"), (1, "A6"), (1.5, "Bb6"), (2, "C7"), (2.5, "D7"), (3, "E7"), (3.5, "G7")]),
    dict(name="ясно", bpm=96, swing=0.06, strum=0.0, bright=1.1, lead="glock", lead_vel=0.55, pad=None, sparks=True,
         loop=["Dadd9", "F#m7", "Gmaj9", ("A7sus4", "A")], turn=[("Em7", 2), ("D7", 2)],
         ep=[(0, .9, .7), (1.5, .45, .5), (2, .9, .6), (3.5, .45, .45)],
         bass=[(0, 1.2, .9, 0), (1.5, .4, .55, 12), (2, 1.2, .8, 0), (3.5, .4, .55, 7)],
         drums=dict(kick=[(0, .85), (1.5, .45), (2.5, .7)], snap=[(1, .7), (3, .75)], hat=H8(.3, .22),
                    shk=[(k / 4, .1) for k in range(16)]),
         fill=dict(kick=[(0, .8), (2.5, .6)], snap=[(1, .65), (3, .6), (3.75, .35)], hat=H8(.3, .22)),
         mel=[[(0, "F#7"), (0.5, "E7"), (1, "D7"), (2, "A6"), (3, "E7")],
              [(0, "C#7"), (1.5, "A6"), (2.5, "E6"), (3, "F#6")],
              [(0, "B6"), (0.5, "D7"), (1.5, "F#7"), (2.5, "E7"), (3, "D7")],
              [(0, "D7"), (1, "E7"), (2, "C#7"), (3, "A6")],
              [(0, "F#6"), (0.5, "A6"), (1, "D7"), (2.5, "E7")],
              [(0, "C#7"), (1, "E7"), (2, "A6"), (3, "C#7")],
              [(0, "D7"), (0.5, "B6"), (1.5, "A6"), (2.5, "B6"), (3, "D7")],
              [(0, "E7"), (1.5, "D7"), (2, "C#7"), (3, "E7")]],
         turn_lead="glock",
         turn_mel=[(0, "B6"), (0.5, "G6"), (1, "E6"), (2, "F#6"), (2.5, "A6"), (3, "C7"), (3.5, "B6")]),
    dict(name="печка", bpm=92, swing=0.1, strum=0.018, bright=0.7, lead="ep", lead_vel=0.55,
         pad=dict(vel=0.42, cut=1700),
         loop=["Gmaj9", "F#m7", "Em9", "A13"], turn=[("A7sus4", 2), ("A7", 2)],
         ep=[(0, 2.3, .6), (2.5, 1.4, .5)],
         bass=[(0, 2.2, .85, 0), (2.5, 1.3, .7, 7)],
         drums=dict(kick=[(0, .65), (2.5, .45)], brush=[(1, .55), (3, .6)], shk=H8(.16, .12)),
         fill=dict(kick=[(0, .7), (1, .6), (2, .7), (3, .7)], snap=[(1, .5), (3, .55), (3.5, .45), (3.75, .55)],
                   hat=H8(.25, .2), bells=[(2 + k / 4, .15 + .05 * k) for k in range(8)], riser=.5),
         mel=[[(0.5, "F#5"), (1, "A5"), (2, "B5"), (3, "A5")],
              [(0, "A5"), (1.5, "E5"), (2.5, "C#5")],
              [(0, "D5"), (0.5, "E5"), (1, "F#5"), (2, "B5"), (3, "G5")],
              [(0, "F#5"), (1.5, "E5"), (2, "C#5"), (3, "E5")],
              [(0, "B4"), (0.5, "D5"), (1, "F#5"), (2.5, "A5")],
              [(0, "A5"), (1, "C#6"), (2.5, "E5")],
              [(0, "D5"), (1, "F#5"), (2, "E5"), (3, "D5")],
              [(0, "C#5"), (1.5, "E5"), (2.5, "G5")]],
         turn_lead="glock",
         turn_mel=[(0, "A6"), (0.5, "B6"), (1, "D7"), (1.5, "E7"), (2, "C#7"), (2.5, "E7"), (3, "G7"), (3.5, "A7")]),
    dict(name="санки", bpm=116, swing=0.0, strum=0.0, bright=1.0, lead="glock", lead_vel=0.5, pad=None,
         loop=["D", "Bm", "G", "A"], turn=[("G", 2), ("A7", 2)],
         ep=[(0, .45, .6), (1.5, .35, .5), (2.5, .35, .5), (3.5, .35, .45)],
         bass=[(k / 2, .38, .85 if k % 2 == 0 else .6, 0 if k % 2 == 0 else 12) for k in range(8)],
         drums=dict(kick=[(0, .8), (1, .6), (2, .75), (3, .6)], snap=[(1, .7), (3, .75)],
                    hat=[(k + .5, .3) for k in range(4)], bells=H8(.45, .3) + [(3.75, .25)]),
         fill=dict(kick=[(0, .85), (1, .75), (2, .85), (3, .8)], snap=[(1, .75), (2.5, .5), (3, .8), (3.5, .6), (3.75, .7)],
                   hat=[(k + .5, .3) for k in range(4)], bells=[(k / 4, .25 + .03 * k) for k in range(16)]),
         mel=[[(0, "F#6"), (0.5, "A6"), (1.5, "D7"), (2.5, "A6"), (3, "F#6")],
              [(0, "B6"), (1, "A6"), (1.5, "F#6"), (2.5, "D6")],
              [(0, "G6"), (0.5, "B6"), (1.5, "D7"), (2.5, "B6"), (3, "G6")],
              [(0, "A6"), (1, "C#7"), (1.5, "E7"), (2.5, "C#7")],
              [(0, "D7"), (0.5, "F#7"), (1.5, "E7"), (2.5, "D7"), (3, "A6")],
              [(0, "B6"), (1, "D7"), (2, "F#7"), (3, "D7")],
              [(0, "B6"), (0.5, "D7"), (1.5, "G7"), (2.5, "D7")],
              [(0, "C#7"), (1, "E7"), (2, "A7"), (3, "E7")]],
         turn_lead="glock",
         turn_mel=[(0, "B6"), (0.5, "D7"), (1, "G7"), (2, "C#7"), (2.5, "E7"), (3, "G7"), (3.5, "A7")]),
]


# ---------- сетка: каждая строфа — целое чётное число долей от её первой строки до следующей ----------
class Sec:
    pass


ANCH = [L(i + 1) for i in ST_FIRST] + [FIN]
SECS = []
for k in range(len(ANCH) - 1):
    s = Sec()
    s.k, s.st, s.t0 = k, STYLES[min(k, len(STYLES) - 1)], ANCH[k]
    dur = ANCH[k + 1] - ANCH[k]
    s.nb = max(8, 2 * int(round(dur * s.st["bpm"] / 120)))
    s.beat = dur / s.nb
    SECS.append(s)


def T(s, b):
    t = s.t0 + b * s.beat
    if abs(b % 1 - 0.5) < 1e-6:
        t += s.st["swing"] * s.beat
    return t


BUS = {k: np.zeros((2, N)) for k in ("ep", "lead", "bass", "drums", "bells", "pad", "fx")}
BUS_DB = {"ep": 0.0, "lead": 0.0, "bass": 1.5, "drums": 3.0, "bells": 6.0, "pad": 5.0, "fx": 0.0}  # баланс шин
NOTES = []


def add(t, bus_, fn, *a, pan=0.0, jit=0.004):
    NOTES.append((t + RNG.uniform(-jit, jit), bus_, fn, a, pan))


def play_chord(s, b0, w, chord, vel=1.0):
    st = s.st
    bn, voic = CH[chord]
    for pos, d, v in st["ep"]:
        if pos < w - 1e-6:
            for j, m in enumerate(voic):
                add(T(s, b0 + pos) + st["strum"] * j, "ep", ep, m, v * vel * RNG.uniform(.92, 1.04),
                    min(d, w - pos) * s.beat, st["bright"], pan=-0.25 + 0.5 * j / max(1, len(voic) - 1))
    for pos, d, v, iv in st["bass"]:
        if pos < w - 1e-6:
            add(T(s, b0 + pos), "bass", bass, midi(bn) + iv, v * vel, min(d, w - pos) * s.beat * 0.95)
    if st["pad"]:
        add(T(s, b0), "pad", pad, [midi(bn) + 12] + voic[:3], st["pad"]["vel"], w * s.beat + 0.15,
            st["pad"]["cut"], jit=0)


def play_drums(s, b0, w, pat, vel=1.0):
    fns = dict(kick=(kick, "drums", 0.0), snap=(snap, "drums", 0.15), hat=(hat, "drums", -0.3),
               shk=(shaker, "drums", 0.3), brush=(brush, "drums", 0.1), bells=(bells, "bells", 0.4))
    for key, hits in pat.items():
        if key == "riser":
            put(BUS["fx"], T(s, b0), riser(w * s.beat, 900 + s.k) * hits * db(BUS_DB["fx"]))
            continue
        fn, bus_, pan = fns[key]
        for pos, v in hits:
            if pos < w - 1e-6:
                add(T(s, b0 + pos), bus_, fn, v * vel, pan=pan + RNG.uniform(-.05, .05), jit=0.003)


def play_mel(s, b0, w, notes, inst, vel):
    notes = [(p, m) for p, m in notes if p < w - 1e-6]
    for j, (pos, m) in enumerate(notes):
        nxt = notes[j + 1][0] if j + 1 < len(notes) else w
        v = vel * RNG.uniform(.9, 1.05)
        if inst == "glock":
            add(T(s, b0 + pos), "lead", glock, m, v, pan=0.25)
        else:
            add(T(s, b0 + pos), "lead", ep, m, v, max(0.3, (nxt - pos) * s.beat * 0.95), 0.8, pan=-0.1)


def sparks(s, b0):
    pool = ["F#7", "A7", "B7", "D8", "E7"]
    for j in range(3):
        add(T(s, b0) + j * 0.055, "lead", glock, pool[int(RNG.integers(len(pool)))], 0.16 - 0.03 * j,
            0.5, pan=RNG.uniform(-.6, .6), jit=0.002)


for s in SECS:
    st = s.st
    tb = sum(w for _, w in st["turn"])
    main = s.nb - tb
    b, i = 0, 0
    while b < main:
        w = min(4, main - b)
        ch = st["loop"][i % len(st["loop"])]
        if isinstance(ch, tuple):
            play_chord(s, b, min(2, w), ch[0])
            if w > 2:
                play_chord(s, b + 2, w - 2, ch[1])
        else:
            play_chord(s, b, w, ch)
        play_drums(s, b, w, st["drums"])
        play_mel(s, b, w, st["mel"][i % len(st["mel"])], st["lead"], st["lead_vel"])
        if st.get("sparks") and w == 4 and i % 2 == 1:
            sparks(s, b + 3.5)
        b += w
        i += 1
    bt = main
    for ch, w in st["turn"]:
        play_chord(s, bt, w, ch)
        bt += w
    play_drums(s, main, tb, st["fill"])
    play_mel(s, main, tb, st["turn_mel"], st["turn_lead"], 0.6)

# вступление: тихий пэд на экране блокировки, после уведомления — IV–V и мотив колокольчиков
S1 = SECS[0]
nb_in = int((L(1) - 0.3) // S1.beat)
INTRO_T0 = T(S1, -min(4, nb_in))
add(0.1, "pad", pad, ["D3", "A3", "C#4", "F#4"], 0.35, max(0.5, INTRO_T0 - 0.1), 1400, 1.0, 0.8, jit=0)
if nb_in >= 4:
    play_chord(S1, -4, 2, "Gmaj9")
    play_drums(S1, -4, 4, dict(kick=[(0, .7), (2.5, .5)], snap=[(1, .55), (3, .6)], hat=H8(.25, .18)))
    play_mel(S1, -4, 4, [(0, "D7"), (0.5, "B6"), (1, "A6"), (1.5, "F#6"), (2, "E6"), (2.5, "G6"), (3, "A6"),
                         (3.5, "B6")], "glock", 0.6)
play_chord(S1, -2, 2, "A7sus4")

# финал: карточка с названием — Dmaj9 с арпеджио, плагальное G6/D → Dmaj9, затухание
FO = TOTAL - FIN
T_TAG, T_END = FIN + 0.3 * FO, FIN + 0.56 * FO
add(FIN, "drums", kick, 0.85, jit=0)
add(FIN, "bass", bass, midi("D2"), 0.9, 0.3 * FO, jit=0)
add(FIN + 0.03, "bells", lambda v: v * np.concatenate([SHAKES[0], 0.7 * SHAKES[3], 0.4 * SHAKES[5]]), 0.6, pan=0.4)
for j, m in enumerate(["D3"] + CH["Dmaj9"][1]):
    add(FIN + 0.012 * j, "ep", ep, m, 0.8, 0.3 * FO, 1.0, pan=-0.25 + 0.12 * j, jit=0)
for j, m in enumerate(("D6", "F#6", "A6", "C#7", "E7", "F#7")):
    add(FIN + 0.06 * j, "lead", glock, m, 0.6 - 0.03 * j, 1.2, pan=-0.4 + 0.16 * j, jit=0)
for j, m in enumerate(["D3"] + CH["G6/D"][1]):
    add(T_TAG + 0.015 * j, "ep", ep, m, 0.55, 0.26 * FO, 0.8, pan=-0.25 + 0.12 * j, jit=0)
add(T_TAG, "bass", bass, midi("D2"), 0.6, 0.26 * FO, jit=0)
add(T_TAG, "lead", glock, "B6", 0.38, jit=0)
add(T_TAG + 0.22, "lead", glock, "D7", 0.32, jit=0)
for j, m in enumerate(["D3"] + CH["Dmaj9"][1]):
    add(T_END + 0.02 * j, "ep", ep, m, 0.6, TOTAL - T_END, 0.8, pan=-0.25 + 0.12 * j, jit=0)
add(T_END, "bass", bass, midi("D2"), 0.7, TOTAL - T_END, jit=0)
add(T_END + 0.05, "lead", glock, "F#7", 0.35, 1.4, jit=0)
add(T_END + 0.17, "lead", glock, "A6", 0.3, 1.4, jit=0)
add(FIN, "pad", pad, ["D3", "A3", "C#4", "F#4"], 0.3, FO, 1600, 0.8, 1.0, jit=0)

for t, b_, fn, a, pan in NOTES:
    put(BUS[b_], t, fn(*a), pan, db(BUS_DB[b_]))
if args.stems:
    _kw = lambda x: dB(rms(kweight(mono(x))[np.abs(mono(x)) > 1e-6]) if np.any(np.abs(mono(x)) > 1e-6) else 1e-9)
    print("шины, K-RMS дБ:", {k: round(float(_kw(v)), 1) for k, v in BUS.items()})

# ---------- обработка: тремоло электропиано, «плывущая» плёнка, тон ----------
tN = tt(N)
trem = 0.22 * np.sin(2 * np.pi * 4.3 * tN)
BUS["ep"] *= np.vstack([1 + trem, 1 - trem])


def wow(x, cents=6.0, rate=0.55):
    shift = (2 ** (cents / 1200) - 1) / (2 * np.pi * rate) * SR * np.sin(2 * np.pi * rate * tN + 0.7)
    idx = np.arange(N) + shift
    return np.vstack([np.interp(idx, np.arange(N), c) for c in x])


for k in ("ep", "lead", "pad"):
    BUS[k] = wow(BUS[k])
BUS["bass"] = eq(BUS["bass"], lambda f: lp(900)(f) * hp(32)(f))
BUS["ep"] = eq(BUS["ep"], lp(5500, 1))
BUS["drums"] = eq(BUS["drums"], lp(9000, 1))

# ---------- голос: огибающая для сайдчейна и уровни строк ----------
TMP = args.tmp or tempfile.mkdtemp(prefix="zimnee_music_")
os.makedirs(TMP, exist_ok=True)
VOICE_FILE = args.voice or os.path.join(POEM, (TM or {}).get("voice", "voice.mp3"))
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


hold = act.copy()  # удержание ±0,12 с: в коротких паузах между словами и строками музыка не «дышит»
for k in range(1, 13):
    hold[k:] = np.maximum(hold[k:], act[:-k])
    hold[:-k] = np.maximum(hold[:-k], act[k:])
act = hold
duck = np.maximum(follow(act, 0.03, 0.25), follow(act[::-1], 0.03, 0.25)[::-1])
duck = np.clip(np.interp(tN, np.arange(len(duck)) * hop / SR, duck), 0, 1)
BUS["lead"] *= 1 - duck * (1 - db(LEAD_DUCK_DB))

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
        x[: int(0.012 * SR)] = 0
        for d, a in ((0.013, 0.5), (0.021, 0.35), (0.034, 0.3), (0.047, 0.2)):
            x[int(d * SR)] += a * r.choice([-1, 1]) * 30
        out.append(x / np.sqrt(np.sum(x ** 2)))
    return out


SEND = {"ep": 0.22, "lead": 0.38, "bass": 0.03, "drums": 0.12, "bells": 0.25, "pad": 0.3, "fx": 0.4}
dry = sum(BUS.values())
send = sum(SEND[k] * BUS[k] for k in BUS)
IR = make_ir(1.7, 2.2, 7)
m2 = 1 << (N + len(IR[0]) - 1).bit_length()
wet = np.vstack([np.fft.irfft(np.fft.rfft(send[c], m2) * np.fft.rfft(IR[c], m2), m2)[:N] for c in range(2)])
MUS = dry + 0.5 * wet
MUS = eq(MUS, lambda f: lp(9500, 1)(f) * hp(30)(f) * (1 - 0.3 * bp(2600, 0.8)(f)))  # место для голоса ≈2,6 кГц
MUS *= 1 - duck * (1 - db(ALL_DUCK_DB))
del dry, send, wet

# ---------- шумы ----------
SFX = np.zeros((2, N))
SFX_LOG = []


def peak_pos(x):
    a = np.convolve(np.abs(mono(x)), np.ones(int(0.002 * SR)) / int(0.002 * SR), mode="same")
    return int(np.argmax(a))


def loud100(x):
    k = kweight(mono(x))
    n = int(0.1 * SR)
    return float(np.sqrt(np.max(np.convolve(k ** 2, np.ones(n) / n, mode="valid")) if len(k) > n else np.mean(k ** 2)))


def marimba(m, vel=1.0, dec=1.0):
    f = hz(m)
    n = int(0.8 * dec * SR)
    t = tt(n)
    x = np.sin(2 * np.pi * f * t) * np.exp(-t / (0.28 * dec))
    for r_, a, tau in ((3.93, 0.25, 0.04), (9.2, 0.06, 0.01)):
        if f * r_ < 16000:
            x += a * np.sin(2 * np.pi * f * r_ * t) * np.exp(-t / tau)
    return vel * ramp(x, 0.001)


def buzz(dur, r):
    """вибромотор: низкое жужжание с дребезгом"""
    n = int(dur * SR)
    t = tt(n)
    f = 168
    x = sum(np.sin(2 * np.pi * f * k * t) / k for k in (1, 3, 5, 7, 9))
    x *= 1 + 0.5 * np.sin(2 * np.pi * 31 * t)
    x += 0.4 * eq(r.standard_normal(n), bp(700, 0.6)) * (0.5 + 0.5 * np.sign(np.sin(2 * np.pi * f * t)))
    return ramp(eq(norm(x), lp(1400)), 0.008, 0.02)


def s_notify(ev, r):
    out = np.zeros(int(1.05 * SR))
    out[: int(0.8 * SR)] += marimba("A6", 0.8)
    k = int(0.11 * SR)
    out[k:k + int(0.8 * SR)] += marimba("D7", 1.0)
    for j in range(2):
        k = int((0.34 + 0.2 * j) * SR)
        out[k:k + int(0.12 * SR)] += 0.3 * buzz(0.12, r)
    return out


def s_tap(ev, r):
    n = int(0.05 * SR)
    t = tt(n)
    x = norm(eq(r.standard_normal(n), bp(3200, 0.6))) * np.exp(-t / 0.0025)
    x += 0.5 * np.sin(2 * np.pi * 260 * t) * np.exp(-t / 0.008)
    return ramp(x, 0.0003, 0.005)


def s_swoosh(ev, r):
    dur = 0.34
    n = int(dur * SR)
    u = tt(n) / dur
    down = "сворач" in ev.get("why", "")
    fc = 3200 * (550 / 3200) ** u if down else 550 * (3200 / 550) ** u
    env = np.sin(np.pi * np.clip(u / 0.62, 0, 1) / 2) ** 2 * np.where(u < 0.62, 1, np.cos(np.pi / 2 * (u - 0.62) / 0.38) ** 2)
    x = norm(band_glide(n, fc, r, lo=300, hi=8000)) * env
    return stereo(ramp(x, 0.01, 0.02), np.linspace(0.5, -0.5, n) * (-1 if down else 1))


def s_send(ev, r):
    """тихий «пуньк»: пузырёк вверх"""
    n = int(0.13 * SR)
    t = tt(n)
    f = 760 - 320 * np.exp(-t / 0.012)
    x = np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-t / 0.035)
    x += 0.15 * np.sin(4 * np.pi * np.cumsum(f) / SR) * np.exp(-t / 0.015)
    return ramp(x, 0.002, 0.02)


def s_caption(ev, r):
    n = int(0.06 * SR)
    t = tt(n)
    x = np.sin(2 * np.pi * 1180 * t) * np.exp(-t / 0.01) + 0.3 * norm(eq(r.standard_normal(n), bp(2500, 0.5))) \
        * np.exp(-t / 0.003)
    return ramp(x, 0.001, 0.01)


def s_pop(ev, r):
    """стикер: резиновый «блоп» вверх + тонкий «пип»"""
    n = int(0.16 * SR)
    t = tt(n)
    f = (290 + 430 * (1 - np.exp(-t / 0.025))) * (1 + 0.04 * np.sin(2 * np.pi * 26 * t))
    x = np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-t / 0.05)
    x += 0.25 * np.sin(2 * np.pi * 1650 * t) * np.exp(-t / 0.008)
    return ramp(x, 0.002, 0.03)


def s_alarm(ev, r):
    """будильник: молоточек бьёт по двум чашкам ≈19 раз в секунду + вибрация телефона"""
    dur = float(ev.get("dur", 0.9))
    n = int((dur + 0.45) * SR)
    x = np.zeros(n)
    tb = tt(int(0.4 * SR))
    cups = [sum(a * np.sin(2 * np.pi * f0 * q * tb) * np.exp(-tb / tau)
                for q, a, tau in ((1, 1, .25), (2.32, .45, .1), (3.9, .2, .05), (5.6, .1, .03))) for f0 in (1480, 1590)]
    for k, th in enumerate(np.arange(0, dur, 1 / 19)):
        i = int(th * SR)
        c = cups[k % 2][: n - i]
        x[i:i + len(c)] += (1 - 0.3 * th / dur) * c
    x = norm(x)
    nb = int(dur * SR)
    vib = np.zeros(n)
    vib[:nb] = buzz(dur, r) * (np.sin(np.pi * np.clip(tt(nb) / (dur / 2), 0, 2)) ** 2) ** 0.3
    return ramp(0.6 * x + 0.45 * vib, 0.001, 0.05)


def s_online(ev, r):
    out = np.zeros(int(0.5 * SR))
    for j, m in enumerate(("E6", "A6")):
        x = marimba(m, 0.8 - 0.1 * j, 0.6)
        k = int(0.08 * j * SR)
        out[k:k + len(x)] += x[: len(out) - k]
    return out


def s_wind(ev, r):
    """вьюга: шум с порывами, гудящая полоса и редкий свист; каналы независимы"""
    dur = float(ev.get("dur", 8.0))
    n = int(dur * SR)
    out = np.zeros((2, n))
    for c in range(2):
        g = 0.4 + 0.6 * smooth_rand(n, 0.35, r)
        base = eq(r.standard_normal(n), lambda f: lp(800, 1)(f) * hp(140, 2)(f))
        howl = band_glide(n, 380 * 2 ** (1.3 * smooth_rand(n, 0.22, r)), r, lo=250, hi=1500, step=1 / 6, bw=0.07)
        hiss = eq(r.standard_normal(n), bp(3200, 0.7))
        out[c] = g * (base / rms(base) + 0.55 * g * howl / rms(howl)) + 0.05 * g ** 2 * hiss / rms(hiss)
    return ramp(out, 1.2, 1.3)


def s_sparkle(ev, r):
    pool = ["A6", "B6", "D7", "E7", "F#7", "A7", "B7", "D8"]
    out = np.zeros((2, int(1.4 * SR)))
    t0 = 0.0
    for j in range(10):
        x = glock(pool[int(r.integers(len(pool)))], 0.88 ** j, dec=0.35)
        put(out, t0, x[: out.shape[1] - int(t0 * SR)], pan=r.uniform(-.7, .7))
        t0 += r.uniform(0.03, 0.065)
    n = out.shape[1]
    out += 0.06 * stereo(norm(eq(r.standard_normal(n), hp(8000))) * np.exp(-tt(n) / 0.25))
    return out


def s_crackle(ev, r):
    """треск печки: редкие щелчки поленьев и мягкий гул огня"""
    dur = float(ev.get("dur", 4.0))
    n = int(dur * SR)
    x = np.zeros(n)
    t0 = r.exponential(1 / 14)
    while t0 < dur:
        k = int(r.uniform(0.0006, 0.004) * SR)
        i = int(t0 * SR)
        a = min(r.lognormal(0, 0.7), 4.0)
        b = r.standard_normal(k) * np.exp(-np.arange(k) / (k / 4))
        x[i:i + k] += a * b[: n - i]
        t0 += r.exponential(1 / 14)
    pops = norm(eq(x, lambda f: hp(700)(f) * lp(8000)(f)))
    fl = eq(r.standard_normal(n), lp(350, 2))
    fire = 0.25 * fl / (np.max(np.abs(fl)) + 1e-9) * (0.6 + 0.4 * smooth_rand(n, 1.5, r))
    return stereo(ramp(pops + fire, 0.25, 0.4), 0.15)


def s_crack(ev, r):
    """«ТРЕСК!»: полено лопается — серия сухих щелчков, глухой удар, искры"""
    n = int(0.55 * SR)
    t = tt(n)
    x = np.zeros(n)
    for d, a, tau in ((0, 1.0, 0.01), (0.011, 0.6, 0.007), (0.03, 0.45, 0.009), (0.075, 0.3, 0.006), (0.14, 0.15, 0.005)):
        i = int(d * SR)
        x[i:] += a * r.standard_normal(n - i) * np.exp(-t[: n - i] / tau)
    x = norm(eq(x, lambda f: hp(350)(f) * lp(9000, 1)(f)))
    x += 0.45 * np.sin(2 * np.pi * np.cumsum(70 + 70 * np.exp(-t / 0.02)) / SR) * np.exp(-t / 0.05)
    for _ in range(5):
        i = int(r.uniform(0.15, 0.45) * SR)
        k = int(0.002 * SR)
        x[i:i + k] += 0.08 * r.standard_normal(k)
    return ramp(x, 0.0003, 0.05)


def s_vote(ev, r):
    out = np.zeros(int(0.6 * SR))
    for j in range(5):
        n = int(0.06 * SR)
        t = tt(n)
        x = np.sin(2 * np.pi * 900 * 1.12 ** j * t) * np.exp(-t / 0.014)
        x[: int(0.002 * SR)] += 0.3 * r.standard_normal(int(0.002 * SR))
        k = int(0.07 * j * SR)
        out[k:k + n] += (0.7 + 0.06 * j) * x
    return ramp(out, 0.001, 0.02)


def s_bells(ev, r):
    """санки: бубенцы на упряжи в такт рыси, глухие копыта по снегу, шорох полозьев, скрип"""
    dur = float(ev.get("dur", 8.0))
    n = int(dur * SR)
    t0 = ev["t"] + LAG
    s = next((s for s in SECS if s.t0 - 0.5 <= t0 < s.t0 + s.nb * s.beat), SECS[-1])
    step = s.beat / 2
    out = np.zeros((2, n))
    kk = int(np.ceil((t0 - s.t0) / step))
    while True:
        tl = s.t0 + kk * step - t0
        if tl >= dur - 0.2:
            break
        if tl >= 0:
            on = kk % 2 == 0
            put(out, tl, SHAKES[int(r.integers(len(SHAKES)))] * (r.uniform(.75, 1) if on else r.uniform(.35, .55)),
                pan=0.35 + r.uniform(-.1, .1))
            m = int(0.09 * SR)
            hoof = eq(r.standard_normal(m), lp(220, 2)) * np.exp(-tt(m) / 0.025)
            put(out, tl, 0.6 * norm(hoof) * (0.8 if on else 0.55), pan=-0.1)
        kk += 1
    u = tt(n)
    puls = 0.65 + 0.35 * np.abs(np.sin(np.pi * u / s.beat))
    hiss = eq(r.standard_normal((2, n)), bp(6500, 0.4))
    out += 0.04 * hiss / rms(hiss) * puls
    tc = r.uniform(0.5, 1.2)
    while tc < dur - 0.4:
        m = int(0.18 * SR)
        tm = tt(m)
        sq = np.sin(2 * np.pi * np.cumsum(650 - 130 * tm / 0.18) / SR) * (1 + 0.6 * np.sin(2 * np.pi * 45 * tm))
        put(out, tc, 0.15 * ramp(sq * np.sin(np.pi * tm / 0.18), 0.01, 0.02), pan=-0.3)
        tc += r.uniform(1.1, 2.0)
    return ramp(out, 0.5, 1.0)


def s_pin(ev, r):
    n = int(0.25 * SR)
    t = tt(n)
    x = np.sin(2 * np.pi * np.cumsum(1000 + 650 * np.exp(-t / 0.012)) / SR) * np.exp(-t / 0.05)
    x += 0.5 * np.sin(2 * np.pi * 130 * t) * np.exp(-t / 0.03)
    return ramp(x, 0.001, 0.03)


def s_receive(ev, r):
    out = np.zeros(int(0.95 * SR))
    for j, m in enumerate(("F#6", "A6", "D7")):
        x = marimba(m, 0.75 + 0.1 * j)
        k = int(0.075 * j * SR)
        out[k:k + len(x)] += x[: len(out) - k]
    return out


def s_chime(ev, r):
    out = np.zeros((2, int(2.4 * SR)))
    for j, m in enumerate(("D7", "F#7", "A7", "D8")):
        put(out, 0.025 * j + (0.1 if j == 3 else 0), glock(m, 0.9 - 0.12 * j, dec=1.3), pan=-0.3 + 0.2 * j)
    n = out.shape[1]
    out += 0.05 * stereo(norm(eq(r.standard_normal(n), hp(9000))) * np.exp(-tt(n) / 0.4))
    return out


def s_generic(ev, r):
    return s_caption(ev, r)


SFXFN = {k[2:]: v for k, v in globals().items() if k.startswith("s_") and callable(v)}


def line_of(t):
    """строка, под которой звучит шум: сначала та, что идёт в этот момент, иначе ближайшая в пределах 0,15 с"""
    inside = [i for i, (s, e) in enumerate(LINES) if s <= t <= e]
    if inside:
        return inside[0]
    near = [(min(abs(t - s), abs(t - e)), i) for i, (s, e) in enumerate(LINES) if s - 0.15 <= t <= e + 0.15]
    return min(near)[1] if near else None


for j, ev in enumerate(SFX_LIST):
    kind = ev.get("kind", "")
    if kind not in SFXFN:
        print(f"! неизвестный шум «{kind}» на {ev.get('t')} — заменён тихим щелчком", file=sys.stderr)
    r = np.random.default_rng(500 + j)
    x = SFXFN.get(kind, s_generic)(ev, r)
    te = float(ev["t"])
    if kind in LONG:
        start = te + LAG
        span = (start, start + x.shape[-1] / SR)
        ov = [i for i, (s, e) in enumerate(LINES) if s < span[1] and e > span[0]]
        lvl = rms(kweight(mono(x)))
        ref = rms(np.array([V_LN[i] for i in ov])) if ov else V_MEAN
        to = SFX_IN.get(kind, -26) if ov else SFX_OUT.get(kind, -20)
        tpk, where = start, (f"строки {ov[0] + 1}–{ov[-1] + 1}" if ov else "вне голоса")
        if len(ov) > 1:  # длинный шум идёт за громкостью голоса строка за строкой (±4 дБ), чтобы не вылезать на тихих
            tx = start + tt(x.shape[-1])
            px = [(LINES[i][0] + LINES[i][1]) / 2 for i in ov]
            py = [float(np.clip(dB(V_LN[i] / ref), -4, 4)) for i in ov]
            x = x * db(np.interp(tx, px, py))
    else:
        ip = peak_pos(x)
        start = te + LAG - ip / SR
        tpk = start + ip / SR
        li = line_of(tpk)
        lvl = loud100(x)
        ref = V_LN[li] if li is not None else V_MEAN
        to = SFX_IN.get(kind, -28) if li is not None else SFX_OUT.get(kind, -22)
        where = f"строка {li + 1}" if li is not None else "вне голоса"
    g = ref * db(to) / (lvl + 1e-12)
    put(SFX, start, x * g)
    SFX_LOG.append(f"{te:6.2f} {kind:8s} пик {tpk:6.2f}  {to:+.0f} дБ ({where})")

# ---------- огибающая громкости: строки, паузы между строфами, вступление, финал ----------
GAPS = [i for i in range(NL - 1) if L(i + 2) - E(i + 1) >= 0.9]
I_WIN = (INTRO_T0 + 0.1, L(1) - 0.3)
F_WIN = (FIN + 0.05, TOTAL - FADE_OUT)
G_WIN = [(E(i + 1) + 0.4, L(i + 2) - 0.3) for i in GAPS]
TGT = [LINE_DB[min(SEC_OF_LINE[i], len(LINE_DB) - 1)] for i in range(NL)]


def curve(gl, g_in, gg, g_fi):
    pts = [(0.0, g_in), (L(1) - 0.3, g_in)]
    for i, (s, e) in enumerate(LINES):
        pts += [(s - 0.04, gl[i]), (e, gl[i])]
        if i in GAPS:
            a, b = G_WIN[GAPS.index(i)]
            pts += [(a, gg[GAPS.index(i)]), (b, gg[GAPS.index(i)])]
        elif i + 1 < NL and L(i + 2) - e > 0.12:  # короткая пауза внутри строфы: не громче соседних строк
            mn = min(gl[i], gl[i + 1])
            pts += [(e + 0.04, mn), (L(i + 2) - 0.08, mn)]
    pts += [(E(NL) + 0.5, g_fi), (TOTAL, g_fi)]
    pts.sort()
    return db(np.interp(tN, [p[0] for p in pts], [dB(p[1]) for p in pts]))


KM, KS = kweight(mono(MUS)), kweight(mono(SFX))
gl = [V_LN[i] * db(TGT[i]) / (rms(KM[sl(s, e)]) + 1e-9) for i, (s, e) in enumerate(LINES)]
g_in = V_MEAN * db(INTRO_DB) / rms(KM[sl(*I_WIN)])
gg = [V_MEAN * db(GAP_DB) / rms(KM[sl(*w)]) for w in G_WIN]
g_fi = V_MEAN * db(FIN_DB) / rms(KM[sl(*F_WIN)])
for _ in range(10):  # подгонка с учётом скатов огибающей и шумов под голосом
    Gc = curve(gl, g_in, gg, g_fi)
    tot, mus = KM * Gc + KS, KM * Gc
    for i, (s, e) in enumerate(LINES):
        gl[i] *= db(np.clip(TGT[i] - dB(rms(tot[sl(s, e)]) / V_LN[i]), -6, 6))
        gl[i] = max(gl[i], V_LN[i] * db(-40) / (rms(KM[sl(s, e)]) + 1e-9))
    for k in range(len(SECS)):  # внутри строфы усиление строк не расходится больше чем на ±GL_SPREAD дБ от медианы
        idx = [i for i in range(NL) if SEC_OF_LINE[i] == k]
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
if args.stems:
    os.makedirs(args.stems, exist_ok=True)
    write(os.path.join(args.stems, "music_only.wav"), MUS * fade)
    write(os.path.join(args.stems, "sfx_only.wav"), SFX * fade)

# ---------- отчёт ----------
KO = kweight(mono(OUT))
KMO = kweight(mono(MUS * fade))
f1 = lambda x: round(float(x), 1)
lines_db = [f1(dB(rms(KO[sl(s, e)]) / V_LN[i])) for i, (s, e) in enumerate(LINES)]
under = np.concatenate([KO[sl(s, e)] for s, e in LINES])
under_m = np.concatenate([KMO[sl(s, e)] for s, e in LINES])
print("сетка:", ", ".join(f"{s.st['name']} {s.t0:.2f} с, {s.nb} долей, {60 / s.beat:.1f} уд/мин" for s in SECS))
print("шумы:\n  " + "\n  ".join(SFX_LOG))
print(json.dumps({
    "total": TOTAL, "samples": N, "V0": V0, "fin": FIN,
    "lines_db (музыка+шумы к голосу строки, K-RMS)": lines_db,
    "по строфам": [f1(np.mean([lines_db[i] for i in range(NL) if SEC_OF_LINE[i] == k])) for k in range(len(SECS))],
    "под голосом всё": f1(dB(rms(under) / V_MEAN)), "под голосом только музыка": f1(dB(rms(under_m) / V_MEAN)),
    "вступление": f1(dB(rms(KO[sl(*I_WIN)]) / V_MEAN)),
    "паузы": [f1(dB(rms(KO[sl(*w)]) / V_MEAN)) for w in G_WIN], "финал": f1(dB(rms(KO[sl(*F_WIN)]) / V_MEAN)),
    "пик dBFS": f1(dB(peak)),
}, ensure_ascii=False))


# ---------- проверка сведением (ffmpeg ebur128) ----------
def ebur(path):
    p = subprocess.run(["ffmpeg", "-nostats", "-hide_banner", "-i", path, "-af", "ebur128=peak=true", "-f", "null", "-"],
                       capture_output=True, text=True)
    s = p.stderr[p.stderr.rfind("Summary:"):]
    i = re.search(r"I:\s+(-?[\d.]+) LUFS", s)
    pk = re.search(r"Peak:\s+(-?[\d.]+) dBFS", s)
    return float(i[1]) if i else None, float(pk[1]) if pk else None


if args.check:
    segs = lambda x: np.concatenate([x[..., sl(s, e)] for s, e in LINES], axis=-1)
    vs = np.vstack([VOICE, VOICE])
    files = {"голос (строки)": segs(vs), "музыка+шумы (те же отрезки)": segs(OUT),
             "только музыка (те же отрезки)": segs(MUS * fade), "сведение целиком": vs + OUT, "music.wav": OUT}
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
