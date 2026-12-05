#!/usr/bin/env python3
"""Музыка и шумы к басне И. А. Крылова «Лисица и виноград» (1808), стиль «Бумажный платформер».

Своя музыка, синтез на numpy: бодрая тема бумажной игры «Сад», ре мажор. Пиццикато-бас, маримба (мелодия —
твёрдые палочки, аккомпанемент — мягкие, «скачущие» двузвучия на слабых долях), «бумажные» щелчки вместо
хай-хэта, шуршание бумаги на 2 и 4, лёгкий бубен, картонная бочка, колокольчики (глокеншпиль) на находках.
Мелодия и гармония свои.

  0 … L1        заставка: слои выскакивают — маримба и пиццикато поднимаются по D-F#-A (0,10 / 0,25 / 0,40),
                табличка падает (0,55) — аккорд ре мажор, колокольчики вверх; лиса вбегает — такт A7sus4 → A7
                с грувом, тема заявлена;
  строки 1–4    тема ≈112 уд/мин: | D | Bm7 | Gmaj7 | A7 | D/F# G | Em7 A7 | — аппетитно-весело,
                грозди выскакивают — колокольчики A-D-F#, в конце фраз — арпеджио колокольчиков;
  строки 5–8    азарт попыток: | Bm | G | Em F#7 | G A7 |, бас восьмыми, маримба долбит восьмые с акцентами 3+3+2,
                бубен шестнадцатыми, мелодия «прыгает» арпеджио вверх и срывается вниз;
  ff0 … ff1     перемотка ×16: первая фраза темы играется всё быстрее (×1,3 → ×7) и выше (до +12 полутонов),
                как ускоренная плёнка; на ff1 обрыв — аккорд «съезжает» вниз (остановка плёнки), тишина;
  строки 10–13  досада: та же тема медленнее (≈94 уд/мин, свинг) с «кислыми» гармониями | Dm(maj7) | B♭7 | Gm6 |
                A7♭9 |, мелодию дублирует расстроенная (+22 цента) маримба, бас ходит четвертями и сползает
                хроматически сверху; на «Ну, что ж!» (huff) — сурдина «вау-вау» вниз (A♭ → G со сползанием);
  stamp         штамп «уровень не пройден»: тритон-«бонк» внизу, уменьшённое арпеджио вниз, глухая квинта D-A;
  fin … конец   табличка — тема мягко в мажоре (D G → Dadd9), тремоло маримбы и колокольчики, затухание.

Громкость (K-взвешенный RMS, как в EBU R128): музыка под каждой строкой на LINE_DB (−19) к голосу этой строки
(под строкой 9 −20,5: там ещё шумы перемотки);
сайдчейн по огибающей голоса: вся музыка ещё −2 дБ, мелодия и колокольчики −6 дБ, пока звучит голос;
в паузах между строками музыка не громче соседних строк. Вступление −8 дБ, финал −8 дБ к среднему голосу.
Fade-in 0,3 с, fade-out 1,8 с.
Шумы — только с причиной в кадре, синтез кодом, пик на кадр (1/30 с) позже события; громкость (окно 100 мс,
K-взвешенно) к голосу строки (вне голоса — к среднему голосу): −12…−16 дБ, мелкие «блипы» −18…−19 дБ, сплошной гул перемотки −20 дБ. Список с
итоговым временем пишется в sfx.json.

music.wav не нормализуется к абсолютной громкости: сборка (video/build.py) кладёт его рядом с голосом с
громкостью 1, поэтому уровни в файле уже выставлены относительно голоса (voice.mp3).

Запуск: python3 make_music.py [V0] [OUTRO] [--check] [--stems папка]
  (по умолчанию V0 и OUTRO из events.json; можно --v0=3.5 --outro=5.8)
Читает events.json (L/E строк, ключевые слова, события сцен — пишет video/build.py), ../timings.json (строки,
длина голоса) и голос (../voice.mp3 через ffmpeg). При другом V0 события после начала голоса сдвигаются
(события заставки — нет), длина = V0 + голос + OUTRO.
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
LINE_DB = -19.0                     # музыка под строкой к голосу строки, дБ (K-RMS)
LINE_DB_AT = {9: -20.5}             # строка 9 — перемотка: под ней ещё гул плёнки, прыжки и счётчик
INTRO_DB, FIN_DB = -8.0, -8.0       # к среднему голосу
LEAD_DUCK_DB, ALL_DUCK_DB = -6.0, -2.0
GL_SPREAD = 6.0                     # усиление строки не дальше ±6 дБ от медианы
FADE_IN, FADE_OUT = 0.3, 1.8
BPM_MAIN, BPM_SOUR = 112, 96        # желаемый темп; точный подгоняется под строки

# ---------- сцена (script.md, video/build.py) ----------
LAYERS = (0.10, 0.25, 0.40, 0.55)   # бумажные слои выскакивают на пружинах
T_PLAQUE = 0.55                     # табличка названия падает
FF_HOP0, FF_HOP = 0.05, 0.38        # прыжки в перемотке: с ff0 + 0,05 каждые 0,38 с, пока < ff1 − 0,1
FF_SPEED = (1.3, 7.0)               # скорость «плёнки» в перемотке: от ×1,3 до ×7
FF_RISE = 12.0                      # подъём высоты к концу перемотки, полутонов

# ---------- аргументы и время ----------
ap = argparse.ArgumentParser(description="музыка и шумы к «Лисице и винограду»")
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

V0_EV = float(EV.get("V0", 3.2))
V0 = args.v0 if args.v0 is not None else (args.pos[0] if len(args.pos) > 0 else V0_EV)
OUTRO = args.outro if args.outro is not None else (args.pos[1] if len(args.pos) > 1 else float(EV.get("OUTRO", 5.6)))
DV = V0 - V0_EV
TOTAL = round(V0 + float(TM["voiceDuration"]) + OUTRO, 3)
N = int(round(TOTAL * SR))
LINES = [(V0 + float(l["start"]), V0 + float(l["end"])) for l in TM["lines"]]
NL = len(LINES)
if NL != 13:
    sys.exit(f"ожидалось 13 строк басни, в timings.json {NL}")
L = lambda n: LINES[n - 1][0]
E = lambda n: LINES[n - 1][1]
# события заставки (до начала голоса) не сдвигаются, остальные — вместе с голосом
KEY = {k: float(v) + (DV if float(v) >= V0_EV - 1e-6 else 0.0) for k, v in EV.items()
       if isinstance(v, (int, float)) and k not in ("V0", "OUTRO", "total") and not re.fullmatch(r"[LE]\d+", k)}
off = [i for i in range(1, NL + 1) if f"L{i}" in EV and abs(float(EV[f"L{i}"]) + DV - L(i)) > 0.02]
if off:
    print(f"! events.json не совпадает с timings.json (строки {off[:5]}) — пересобери video/build.py", file=sys.stderr)
if abs(float(EV.get("total", TOTAL)) + DV - TOTAL) > 0.02:
    print(f"внимание: total в events.json {EV.get('total')}, у музыки {TOTAL} (другой V0/OUTRO)")
NEED = ("run j0 j0l pop rdelis glaza zuby yahonty goryat vysoko j1 j1l flip1 j2 j2l vidit j3 clack j3l ff0 ff1 "
        "getup flip2 huff glance horosh bubble zelen shiver leave sit stamp fin").split()
miss = [k for k in NEED if k not in KEY]
if miss:
    sys.exit(f"в events.json нет событий: {miss}")
FF0, FF1 = KEY["ff0"], KEY["ff1"]
STAMP, FIN = KEY["stamp"], KEY["fin"]
if FIN > TOTAL - 3.0:
    sys.exit(f"финал слишком короткий: fin {FIN:.2f}, длина {TOTAL}")

RNG = np.random.default_rng(1808)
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
def pizz(m, vel, dur=0.5):
    """пиццикато контрабаса: спектр щипка у грифа (p = 0,18), верхние гармоники гаснут быстрее,
    высота чуть «садится» после щипка, мягкий удар подушечки пальца"""
    f = hz(m)
    n = int((min(dur, 1.3) + 0.08) * SR)
    t = tt(n)
    fi = f * (1 + 0.009 * np.exp(-t / 0.02))
    ph = 2 * np.pi * np.cumsum(fi) / SR
    x = np.zeros(n)
    for k in range(1, 26):
        if f * k > 6000:
            break
        a = abs(np.sin(np.pi * k * 0.18)) / k
        tau = 0.75 / (1 + 0.9 * (k - 1) ** 1.1)
        x += a * np.sin(k * ph * (1 + 0.00025 * k) + 0.1 * k) * np.exp(-t / tau)
    k = int(0.012 * SR)
    x[:k] += 0.3 * norm(eq(noise(k), lp(700))) * np.exp(-np.arange(k) / (0.003 * SR))
    x = norm(x) * gate(n, dur, 0.045)
    return vel * ramp(x, 0.0015)


def marimba(m, vel, dec=1.0, hard=0.5):
    """маримба: настроенный брусок — основной тон долго (резонатор), обертон ×4 и ×9,9 гаснут быстро;
    hard — твёрдость палочек (яркость удара)"""
    f = hz(m)
    tau = float(np.clip(0.9 * (220 / f) ** 0.8, 0.07, 1.5)) * dec
    n = int(min(4.5 * tau, 2.2) * SR) + 1
    t = tt(n)
    x = np.sin(2 * np.pi * f * t) * np.exp(-t / tau)
    if f * 4.0 < 17000:
        x += (0.1 + 0.3 * hard) * np.sin(2 * np.pi * 4.0 * f * t + 0.4) * np.exp(-t / (0.12 * tau + 0.006))
    if f * 9.9 < 17000:
        x += (0.03 + 0.12 * hard) * np.sin(2 * np.pi * 9.9 * f * t + 1.1) * np.exp(-t / (0.04 * tau + 0.002))
    k = int(0.004 * SR)
    x[:k] += (0.06 + 0.2 * hard) * norm(eq(noise(k), bp(min(3 * f, 4500), 1.0))) * np.exp(-np.arange(k) / (0.001 * SR))
    return vel * ramp(x, 0.0008 + 0.002 * (1 - hard))


def glock(m, vel, dec=1.0):
    """колокольчики (глокеншпиль): свободный брусок, неровные обертоны 2,76 / 5,40 / 8,93"""
    f = hz(m)
    n = int(min(1.8 * dec, 2.4) * SR)
    t = tt(n)
    x = np.zeros(n)
    for ratio, a, tau in ((1, 1, 0.8), (2.76, 0.3, 0.22), (5.40, 0.12, 0.08), (8.93, 0.05, 0.035)):
        if f * ratio < 17500:
            x += a * np.sin(2 * np.pi * f * ratio * t + ratio) * np.exp(-t / (tau * dec))
    k = int(0.002 * SR)
    x[:k] += 0.25 * norm(eq(noise(k), hp(4000))) * np.exp(-np.arange(k) / (0.0005 * SR))
    return vel * ramp(x, 0.0005)


def wah(m, vel, dur, bend=0.0):
    """труба с сурдиной-«вантузом»: пилообразный спектр через фильтр, который раскрывается и закрывается
    («ва-ау»), подъезд к ноте снизу, вибрато; bend — сползание вниз к концу ноты, полутонов"""
    f0 = hz(m)
    n = int((dur + 0.1) * SR)
    t = tt(n)
    u = np.clip(t / dur, 0, 1)
    semi = -0.7 * np.exp(-t / 0.035) + bend * np.clip((u - 0.35) / 0.65, 0, 1) ** 1.6
    semi = semi + 0.09 * np.sin(2 * np.pi * 5.3 * t) * np.clip((t - 0.12) / 0.15, 0, 1)
    f = f0 * 2 ** (semi / 12)
    ph = 2 * np.pi * np.cumsum(f) / SR
    tpk = min(0.09, 0.3 * dur)
    fc = 330 + 1800 * np.where(t < tpk, (t / tpk) ** 0.7, np.exp(-(t - tpk) / (0.45 * dur)))
    x = np.zeros(n)
    for k in range(1, int(7000 / f0) + 1):
        fk = k * f
        H = 1 / np.sqrt(1 + (fk / fc) ** 4) + 0.9 * np.exp(-0.5 * (np.log2(fk / fc) / 0.3) ** 2)
        x += H * np.sin(k * ph) / k
    x = norm(x) * np.clip(t / 0.025, 0, 1) * gate(n, dur, 0.07)
    return vel * ramp(x, 0.002)


def kick(vel):
    """картонная бочка: короткий низкий «дум» и гул коробки ≈230 Гц"""
    n = int(0.22 * SR)
    t = tt(n)
    f = 48 + 62 * np.exp(-t / 0.02)
    body = np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-t / 0.09)
    box = 0.5 * norm(eq(noise(n), bp(230, 0.6))) * np.exp(-t / 0.025)
    return vel * ramp(np.tanh(1.2 * (body + box)), 0.001, 0.02)


def crackle(r, n, dens, tau=0.0006, band=(3800, 0.9)):
    """хруст бумаги: редкие микрощелчки шума (dens — вероятность щелчка на отсчёт, можно массив)"""
    imp = (r.random(n) < dens) * r.uniform(0.15, 1.0, n)
    k = max(8, int(5 * tau * SR))
    env = np.convolve(imp, np.exp(-np.arange(k) / (tau * SR)))[:n]
    return eq(env * r.standard_normal(n), bp(*band))


def pclick(vel):
    """«бумажный» щелчок вместо хай-хэта: 2–4 микрощелчка за 6 мс в полосе 3,5–5,5 кГц"""
    n = int(0.045 * SR)
    t = tt(n)
    x = np.zeros(n)
    for _ in range(int(RNG.integers(2, 5))):
        d = RNG.uniform(0, 0.006)
        u = np.clip(t - d, 0, None)
        x += (t >= d) * RNG.uniform(0.4, 1.0) * np.exp(-u / 0.0012)
    x = x * noise(n)
    x = norm(eq(x, bp(RNG.uniform(3500, 5500), 0.8)) + 0.3 * eq(x, hp(7500)))
    return vel * ramp(x, 0.0003, 0.005)


def prustle(vel, length=0.11):
    """шуршание бумаги на 2 и 4 (вместо малого барабана): шорох + хруст"""
    n = int((length + 0.04) * SR)
    t = tt(n)
    env = (1 - np.exp(-t / 0.006)) * np.exp(-t / (0.45 * length))
    swish = norm(eq(noise(n), lambda f: bp(2300, 1.0)(f) + 0.5 * bp(5500, 0.7)(f))) * env
    cr = norm(crackle(RNG, n, 0.006 * np.exp(-t / (0.5 * length)), 0.0005, (4200, 1.0))) * np.sqrt(env)
    return vel * ramp(0.6 * swish + 0.55 * cr, 0.0008, 0.02)


def tamb(vel, shake=False):
    """бубен: тарелочки (неровные обертоны 4,8–8,8 кГц), удар — с кожей, «встряска» — размазанная"""
    n = int(0.22 * SR)
    t = tt(n)
    x = np.zeros(n)
    for _ in range(7):
        d = RNG.uniform(0, 0.03 if shake else 0.006)
        f = RNG.uniform(4800, 8800)
        u = np.clip(t - d, 0, None)
        on = t >= d
        for ratio, a in ((1, 1), (1.53, 0.6), (2.31, 0.35)):
            if f * ratio < 18000:
                x += on * a * np.sin(2 * np.pi * f * ratio * u + RNG.uniform(0, 6)) * np.exp(-u / RNG.uniform(0.03, 0.07))
    x = norm(x) + 0.3 * norm(eq(noise(n), hp(6000))) * np.exp(-t / 0.03)
    if shake:
        x *= (t / 0.02) * np.exp(1 - t / 0.02)
    else:
        x += 0.25 * np.sin(2 * np.pi * 210 * t) * np.exp(-t / 0.015)
    return vel * ramp(norm(x), 0.0005, 0.02)


def dive(notes, dur, vel):
    """остановка плёнки: аккорд «съезжает» вниз на 3 октавы и гаснет"""
    n = int(dur * SR)
    t = tt(n)
    u = t / dur
    mult = 2 ** (-3 * u ** 1.5)
    x = np.zeros(n)
    for m in notes:
        ph = 2 * np.pi * np.cumsum(hz(m) * mult) / SR
        x += np.sin(ph) + 0.3 * np.sin(2 * ph) + 0.12 * np.sin(3 * ph)
    return vel * ramp(norm(x) * (1 - u) ** 1.4, 0.003, 0.01)


# ---------- сетки ----------
class Grid:
    def __init__(s, t0, beat, swing=0.0):
        s.t0, s.beat, s.swing = t0, beat, swing

    def T(s, b, straight=False):
        t = s.t0 + b * s.beat
        if not straight and s.swing and abs(b % 1 - 0.5) < 1e-6:
            t += s.swing * s.beat
        return t


class Warp:
    """перемотка: скорость «плёнки» растёт от s0 до s1 (экспонента по u^p), высота поднимается до rise полутонов"""

    def __init__(s, t0, t1, beat, s0, s1, p, rise):
        s.grid = np.linspace(t0, t1, 4001)
        s.u = (s.grid - t0) / (t1 - t0)
        s.sp = s0 * (s1 / s0) ** (s.u ** p)
        s.b = np.concatenate([[0.0], np.cumsum((s.sp[1:] + s.sp[:-1]) / 2 * np.diff(s.grid))]) / beat
        s.nb, s.rise, s.beat = float(s.b[-1]), rise, beat

    def T(s, b):
        return float(np.interp(b, s.b, s.grid))

    def S(s, b):
        return float(np.interp(b, s.b, s.sp))

    def tr(s, b):
        return s.rise * float(np.interp(b, s.b, s.u)) ** 1.4


def fit(t0, t1, bpm):
    nb = max(8, 4 * int(round((t1 - t0) * bpm / 60 / 4)))
    return nb, (t1 - t0) / nb


NB1, B1 = fit(L(1), FF0, BPM_MAIN)      # строки 1–8 до перемотки
S1 = Grid(L(1), B1, 0.05)
BARS1 = NB1 // 4
BARS_A = int(np.clip(round((L(5) - L(1)) / (4 * B1)), 2, BARS1 - 1))  # строки 1–4; дальше — попытки
NB4, B4 = fit(L(10), STAMP, BPM_SOUR)   # досада: строки 10–13 до штампа
S4 = Grid(L(10), B4, 0.12)
S5 = Grid(FIN, B1 * 1.06, 0.04)         # финал: тема мягко, чуть медленнее
W = Warp(FF0, FF1, B1, FF_SPEED[0], FF_SPEED[1], 1.25, FF_RISE)

BUS_NAMES = ("bass", "comp", "lead", "bell", "brass", "drums", "rw", "fx")
BUS = {k: np.zeros((2, N)) for k in BUS_NAMES}
BUS_DB = {"bass": -1.0, "comp": -8.0, "lead": -1.5, "bell": -9.0, "brass": -4.0, "drums": -2.0, "rw": -3.0, "fx": -8.0}
NOTES = []


def add(t, bus_, fn, *a, pan=0.0, jit=0.004, g=1.0):
    NOTES.append((t + RNG.uniform(-jit, jit), bus_, fn, a, pan, g))


# аккорды: корень пиццикато, голоса маримбы (средний регистр), терция и квинта для баса
ROOT = {"D": "D2", "Bm7": "B1", "Gmaj7": "G1", "A7": "A1", "A7sus4": "A1", "D/F#": "F#1", "G": "G1", "Em7": "E2",
        "Bm": "B1", "F#7": "F#1", "Em": "E2", "Dmmaj7": "D2", "Bb7": "Bb1", "Gm6": "G1", "A7b9": "A1", "Dadd9": "D2"}
VOIC = {"D": ["F#3", "A3", "D4", "F#4"], "Bm7": ["F#3", "A3", "B3", "D4"], "Gmaj7": ["F#3", "G3", "B3", "D4"],
        "A7": ["E3", "G3", "A3", "C#4"], "A7sus4": ["E3", "G3", "A3", "D4"], "D/F#": ["F#3", "A3", "D4", "F#4"],
        "G": ["G3", "B3", "D4", "G4"], "Em7": ["E3", "G3", "B3", "D4"], "Bm": ["F#3", "B3", "D4", "F#4"],
        "F#7": ["E3", "F#3", "A#3", "C#4"], "Em": ["E3", "G3", "B3", "E4"],
        "Dmmaj7": ["F3", "A3", "C#4", "D4"], "Bb7": ["Ab3", "Bb3", "D4", "F4"], "Gm6": ["G3", "Bb3", "D4", "E4"],
        "A7b9": ["G3", "Bb3", "C#4", "E4"], "Dadd9": ["D3", "A3", "E4", "F#4", "A4"]}
FIFTH = {"D/F#": 3}                                                     # остальные — чистая квинта
THIRD = {"Dmmaj7": 3, "Gm6": 3, "Bm": 3, "Em": 3, "Em7": 3, "Bm7": 3}  # остальные — большая терция


def segs(ch):
    return [(ch, 0, 4)] if isinstance(ch, str) else [(ch[0], 0, 2), (ch[1], 2, 4)]


def first(ch):
    return ch if isinstance(ch, str) else ch[0]


def chord_at(ch, pos):
    for c, a, b in segs(ch):
        if a <= pos < b:
            return c
    return segs(ch)[-1][0]


# ---------- партии ----------
def bass_hits(ch, nxt, style):
    """(доля, midi, сила, длительность в долях)"""
    nr = midi(ROOT[first(nxt)]) if nxt else None
    hits = []
    if style == "A":  # «скачущий» бас: корень, квинта, октава, хроматический подход снизу к следующему
        for c, a, b in segs(ch):
            r0 = midi(ROOT[c])
            f5 = r0 + FIFTH.get(c, 7)
            if b - a == 4:
                hits += [(0, r0, .95, 1.4), (1.5, f5, .45, .4), (2, f5, .75, .9), (3, r0 + 12, .55, .45)]
            else:
                hits += [(a, r0, .95, .9), (a + 1, f5, .6, .5)]
        hits += [(3.5, nr - 1 if nr is not None else midi(ROOT[segs(ch)[-1][0]]) + 7, .55, .4)]
    elif style == "B":  # азарт: восьмые с акцентами, октава на слабых
        acc = [.9, .4, .6, .45, .8, .4, .65, .5]
        for k in range(8):
            r0 = midi(ROOT[chord_at(ch, k / 2)])
            hits.append((k / 2, r0 + (12 if k in (3, 7) else 0), acc[k], 0.42))
    elif style == "D":  # досада: ходит четвертями, к следующему аккорду сползает хроматически сверху
        for c, a, b in segs(ch):
            r0 = midi(ROOT[c])
            hits += [(a, r0, .8, .7), (a + 1, r0 + THIRD.get(c, 4), .55, .55)]
            if b - a == 4:
                hits += [(a + 2, r0 + 7, .65, .6)]
        hits += [(3, (nr + 1) if nr is not None else midi(ROOT[segs(ch)[-1][0]]) + 7, .6, .55)]
    return hits


def bass_bar(g, b0, ch, nxt, style, vel=1.0, upto=4.0):
    for pos, m, v, d in bass_hits(ch, nxt, style):
        if pos < upto - 1e-6:
            add(g.T(b0 + pos), "bass", pizz, m, v * vel, d * g.beat)


def comp_hits(ch, style):
    """(доля, сдвиг в секундах, нота, сила, dec, hard, панорама)"""
    hits = []
    for c, a, b in segs(ch):
        v = VOIC[c]
        if style == "A":  # двузвучия на слабых долях + мягкое арпеджио на сильной
            for pos in np.arange(a, b, 1.0) + 0.5:
                hits += [(pos, 0.0, v[1], .5, .8, .3, -0.25), (pos, 0.003, v[3], .45, .8, .3, 0.2)]
            hits += [(a, 0.012 * j, v[j], .3, 1.0, .2, -0.3 + 0.2 * j) for j in range(3)]
        elif style == "B":  # восьмые с акцентами 3+3+2
            for k in range(int(a * 2), int(b * 2)):
                pos = k / 2
                vv = .62 if pos in (0, 1.5, 3) else .3
                hits += [(pos, 0.0, v[0], vv, .6, .4, -0.2), (pos, 0.003, v[2], vv * .9, .6, .4, 0.2)]
        elif style == "D":  # ленивые двузвучия на 2 и 4, призвук на «и»
            for pos in (1.0, 3.0):
                if a <= pos < b:
                    hits += [(pos, 0.0, v[1], .5, .9, .25, -0.2), (pos, 0.004, v[3], .45, .9, .25, 0.2),
                             (pos + 0.5, 0.0, v[3], .2, .5, .2, 0.3)]
            hits += [(a, 0.0, v[0], .32, 1.2, .15, -0.3), (a, 0.006, v[2], .3, 1.2, .15, 0.1)]
    return hits


def comp_bar(g, b0, ch, style, vel=1.0, upto=4.0):
    for pos, dt, m, v, dec, hard, pan in comp_hits(ch, style):
        if pos < upto - 1e-6:
            add(g.T(b0 + pos) + dt, "comp", marimba, m, v * vel, dec, hard, pan=pan)


def mel_bar(g, b0, notes, vel, bus_="lead", hard=0.75, dec=1.0, tr=0.0, pan=0.15, detune=None, upto=4.0):
    for pos, m in notes:
        if pos >= upto - 1e-6:
            continue
        mm = midi(m) + tr
        v = vel * RNG.uniform(.92, 1.04)
        if bus_ == "bell":
            add(g.T(b0 + pos), "bell", glock, mm, v, dec, pan=pan)
        else:
            add(g.T(b0 + pos), bus_, marimba, mm, v, dec, hard, pan=pan)
            if detune:
                add(g.T(b0 + pos) + 0.012, bus_, marimba, mm + detune / 100, v * 0.5, dec, hard, pan=-pan)


DRUMFN = {"kick": (kick, 0.0), "rus": (prustle, -0.15), "clk": (pclick, 0.3), "tam": (tamb, 0.35),
          "shk": (lambda v: tamb(v, True), 0.35)}


def drums_bar(g, b0, pat, vel=1.0, upto=4.0, straight=False):
    for key, hits in pat.items():
        fn, pan = DRUMFN[key]
        for pos, v in hits:
            if pos < upto - 1e-6:
                add(g.T(b0 + pos, straight), "drums", fn, v * vel, pan=pan + RNG.uniform(-.06, .06), jit=0.003)


def bell_arp(t0, notes, vel=0.5, step=0.07, pan0=-0.4, dec=1.0):
    for k, m in enumerate(notes):
        add(t0 + k * step, "bell", glock, m, vel * (0.85 + 0.06 * k), dec, pan=pan0 + 0.22 * k, jit=0.002)


C8 = lambda a, b: [(k / 2, a if k % 2 == 0 else b) for k in range(8)]
C16 = lambda a, b, c: [(k / 4, a if k % 4 == 0 else (b if k % 2 == 0 else c)) for k in range(16)]
DR_A = dict(kick=[(0, .7), (2, .55)], rus=[(1, .55), (3, .6)], tam=[(1, .3), (3, .35)], clk=C8(.45, .25))
DR_B = dict(kick=[(0, .75), (1.5, .45), (2, .6), (3.5, .4)], rus=[(1, .6), (3, .65)], tam=[(1, .3), (3, .35)],
            shk=C16(.0, .16, .09), clk=C8(.5, .3))
DR_D = dict(kick=[(0, .5), (2.5, .3)], rus=[(1, .5), (3, .55)], clk=[(k + .5, .22) for k in range(4)])

# ---------- тема (маримба), позиции в долях такта ----------
PLAN_A = ["D", "Bm7", "Gmaj7", "A7", ("D/F#", "G"), ("Em7", "A7")]
MEL_A = [[(0, "A4"), (0.5, "D5"), (1.0, "F#5"), (1.5, "E5"), (2.0, "F#5"), (2.75, "G5"), (3.0, "A5")],
         [(0, "B5"), (0.5, "A5"), (1.0, "F#5"), (1.75, "D5"), (2.5, "E5"), (3.0, "F#5"), (3.5, "D5")],
         [(0, "G5"), (0.5, "B5"), (1.0, "D6"), (1.5, "C#6"), (2.0, "B5"), (2.75, "A5"), (3.0, "G5"), (3.5, "F#5")],
         [(0, "E5"), (0.5, "A5"), (1.0, "C#6"), (1.5, "B5"), (2.0, "A5"), (2.5, "G5"), (3.0, "E5"), (3.5, "C#5")],
         [(0, "D5"), (0.5, "F#5"), (1.0, "A5"), (1.5, "D6"), (2.0, "B5"), (2.5, "G5"), (3.0, "D6"), (3.5, "B5")],
         [(0, "G5"), (0.5, "E5"), (1.0, "B5"), (1.5, "A5"), (2.0, "G5"), (2.5, "E5"), (3.0, "C#5"), (3.5, "A4")]]
PLAN_B = ["Bm", "G", ("Em", "F#7"), ("G", "A7")]
MEL_B = [[(0, "B4"), (0.5, "D5"), (1.0, "F#5"), (1.5, "B5"), (2.5, "A5"), (3.0, "F#5"), (3.5, "D5")],
         [(0, "D5"), (0.5, "G5"), (1.0, "B5"), (1.5, "D6"), (2.5, "C#6"), (3.0, "B5"), (3.5, "G5")],
         [(0, "E5"), (0.5, "G5"), (1.0, "B5"), (1.5, "E6"), (2.0, "A#5"), (2.5, "C#6"), (3.0, "E6"), (3.5, "F#6")],
         [(0, "G6"), (0.5, "F#6"), (1.0, "D6"), (1.5, "B5"), (2.0, "A5"), (2.5, "C#6"), (3.0, "E6"), (3.5, "G6")]]
# досада: та же тема в миноре, «кислые» ноты (b9, b6), такт 2 — место для «вау-вау»
PLAN_D = ["Dmmaj7", "Bb7", "Gm6", "A7b9"]
MEL_D = [[(0, "A4"), (0.5, "D5"), (1.0, "F5"), (1.5, "E5"), (2.0, "F5"), (2.75, "G5"), (3.0, "A5")],
         [(2.5, "F5"), (3.0, "D5"), (3.5, "Bb4")],
         [(0, "G5"), (0.5, "Bb5"), (1.0, "D6"), (1.5, "C6"), (2.0, "Bb5"), (2.75, "A5"), (3.0, "G5"), (3.5, "E5")],
         [(0, "E5"), (0.5, "A5"), (1.0, "C#6"), (1.5, "Bb5"), (2.0, "A5"), (2.5, "G5"), (3.0, "E5"), (3.5, "C#5")]]

# ---------- вступление: слои выскакивают, табличка, такт с грувом ----------
for k, (tl, m, vb) in enumerate(zip(LAYERS[:3], ("D", "F#", "A"), (0.95, 0.7, 0.75))):  # первая громче: идёт fade-in
    add(tl + LAG, "lead", marimba, f"{m}4", vb, 1.0, 0.6, pan=-0.3 + 0.25 * k, jit=0)
    add(tl + LAG, "bass", pizz, f"{m}2", vb, 0.35, jit=0)
TP = T_PLAQUE + LAG
for j, m in enumerate(("D4", "F#4", "A4", "D5")):
    add(TP + 0.01 * j, "comp", marimba, m, 0.8, 1.3, 0.5, pan=-0.3 + 0.2 * j, jit=0)
add(TP, "bass", pizz, "D2", 1.0, 0.9, jit=0)
add(TP, "bass", pizz, "D1", 0.5, 0.7, jit=0)
add(TP, "drums", kick, 0.7, jit=0)
add(TP, "drums", tamb, 0.4, pan=0.35, jit=0)
bell_arp(TP + 0.04, ("D6", "F#6", "A6", "D7"), 0.55, 0.06)
nb_in = int((L(1) - (T_PLAQUE + 0.4)) // S1.beat)
if nb_in >= 4:  # такт A7sus4 → A7: лиса вбегает, тема заявлена
    comp_bar(S1, -4, ("A7sus4", "A7"), "A")
    bass_bar(S1, -4, ("A7sus4", "A7"), "D", "A")
    drums_bar(S1, -4, dict(kick=[(0, .7), (2, .55)], rus=[(1, .5), (3, .55), (3.5, .35), (3.75, .45)],
                           tam=[(1, .3), (3, .35)], clk=C8(.4, .22)))
    mel_bar(S1, -4, MEL_A[0] + [(3.5, "C#6")], 0.8)
else:
    add(S1.T(-2), "bass", pizz, "A1", 0.8, 0.4)
    mel_bar(S1, -2, [(0, "F#5"), (0.75, "G5"), (1.0, "A5"), (1.5, "C#6")], 0.7)

# ---------- строки 1–8: тема и попытки ----------
plan1 = [PLAN_A[i % len(PLAN_A)] for i in range(BARS_A)] + [PLAN_B[i % len(PLAN_B)] for i in range(BARS1 - BARS_A)]
mel1 = [MEL_A[i % len(MEL_A)] for i in range(BARS_A)] + [MEL_B[i % len(MEL_B)] for i in range(BARS1 - BARS_A)]
if BARS1 - BARS_A >= 1:
    plan1[-1] = ("G", "A7")  # перед перемоткой — доминанта: тема в перемотке начинается с D
for i, ch in enumerate(plan1):
    b0 = 4 * i
    style = "A" if i < BARS_A else "B"
    nxt = plan1[i + 1] if i + 1 < len(plan1) else "D"
    comp_bar(S1, b0, ch, style)
    bass_bar(S1, b0, ch, nxt, style)
    drums_bar(S1, b0, DR_A if style == "A" else DR_B)
    mel_bar(S1, b0, mel1[i], 0.72 if style == "A" else 0.66, hard=0.75 if style == "A" else 0.85)
    if style == "A" and i % 2 == 1:  # конец фразы — колокольчики вверх по аккорду
        c = segs(ch)[-1][0]
        bell_arp(S1.T(b0 + 3.0, True), [f"{n[:-1]}{int(n[-1]) + 3}" for n in VOIC[c][1:4]], 0.4, S1.beat / 4)
    if style == "A" and i >= 4:  # вторая фраза: колокольчики тихо дублируют мелодию
        mel_bar(S1, b0, [(p, f"{m[:-1]}{int(m[-1]) + 1}") for p, m in mel1[i]], 0.18, bus_="bell", pan=-0.35)
# грозди выскакивают: «нашлось!» — колокольчики A-D-F# вместе с тремя «попами»
for k, m in enumerate(("A6", "D7", "F#7")):
    add(KEY["pop"] + 0.12 * k + LAG, "bell", glock, m, 0.5, 1.0, pan=-0.3 + 0.3 * k, jit=0)

# ---------- перемотка: первая фраза темы всё быстрее и выше ----------
RW_PAT = []  # (доля, тип, данные)
for i in range(4):
    ch, nxt = PLAN_A[i], PLAN_A[(i + 1) % 4]
    RW_PAT += [(4 * i + p, "mel", m) for p, m in MEL_A[i]]
    RW_PAT += [(4 * i + p, "bass", (m, v, d)) for p, m, v, d in bass_hits(ch, nxt, "A")]
    RW_PAT += [(4 * i + p, "comp", (VOIC[ch][1], VOIC[ch][3])) for p in (0.5, 1.5, 2.5, 3.5)]
    RW_PAT += [(4 * i + p, "kick", None) for p in (0, 2)]
    RW_PAT += [(4 * i + k / 2, "clk", None) for k in range(8)]
loops = int(W.nb // 16) + 1
for lp_ in range(loops):
    for pb0, kind, dat in RW_PAT:
        pb = pb0 + 16 * lp_
        if pb >= W.nb:
            continue
        t, s, tr = W.T(pb), W.S(pb), W.tr(pb)
        if t > FF1 - 0.03:
            continue
        vs = s ** -0.25
        if kind == "mel":
            add(t, "rw", marimba, midi(dat) + tr, 0.75 * vs, s ** -0.5, 0.8, pan=0.15, jit=0.001)
        elif kind == "bass":
            m, v, d = dat
            add(t, "rw", pizz, m + tr, 1.4 * v * vs, max(0.06, d * B1 / s), jit=0.001)
        elif kind == "comp" and s < 4.5:
            for j, m in enumerate(dat):
                add(t + 0.003 * j, "rw", marimba, midi(m) + tr, 0.38 * vs, 0.7 * s ** -0.5, 0.35, pan=-0.25 + 0.4 * j,
                    jit=0.001)
        elif kind == "kick" and s < 3.5:
            add(t, "rw", kick, 0.5, jit=0.001)
        elif kind == "clk":
            add(t, "rw", pclick, 0.35 * vs, pan=0.3, jit=0.001)
# обрыв: лиса шлёпается пластом — аккорд (в конце перемотки +12) съезжает вниз
add(FF1 + LAG, "fx", dive, [midi(m) + FF_RISE for m in ("D3", "F#4", "A4", "D5")], 0.42, 1.0, jit=0)

# ---------- строки 10–13: досада, «кислые» гармонии ----------
bars4 = NB4 // 4
plan4 = [PLAN_D[i % 4] for i in range(bars4)]
plan4[-1] = "A7b9"
mel4 = [MEL_D[i % 4] for i in range(bars4)]
mel4[-1] = MEL_D[3]
for i, ch in enumerate(plan4):
    b0 = 4 * i
    nxt = plan4[i + 1] if i + 1 < len(plan4) else "D"
    comp_bar(S4, b0, ch, "D")
    bass_bar(S4, b0, ch, nxt, "D")
    drums_bar(S4, b0, DR_D)
    mel_bar(S4, b0, mel4[i], 0.62, hard=0.55, dec=1.1, detune=22)
# «Ну, что ж!» — сурдина «вау-вау» вниз
HUFF = KEY["huff"]
add(HUFF - 0.01, "brass", wah, "Ab4", 0.8, 0.27, 0.0, pan=0.1, jit=0)
add(HUFF + 0.33, "brass", wah, "G4", 0.9, 0.62, -1.3, pan=0.1, jit=0)

# ---------- штамп «уровень не пройден»: «провальный» мотив ----------
TS = STAMP + LAG
add(TS, "bass", pizz, "D1", 1.0, 0.45, jit=0)
add(TS, "bass", pizz, "Ab1", 0.6, 0.35, jit=0)
add(TS, "comp", marimba, "G#3", 0.8, 0.7, 0.6, pan=-0.2, jit=0)   # тритон-«бонк»
add(TS + 0.004, "comp", marimba, "D4", 0.8, 0.7, 0.6, pan=0.2, jit=0)
for k, m in enumerate(("E6", "C#6", "Bb5", "G5")):                 # уменьшённое арпеджио вниз
    add(TS + 0.12 + 0.11 * k, "lead", marimba, m, 0.78 - 0.04 * k, 0.8, 0.8, pan=0.3 - 0.15 * k, jit=0)
T_DULL = TS + 0.12 + 0.11 * 4 + 0.08
add(T_DULL, "comp", marimba, "D3", 0.9, 1.0, 0.3, pan=-0.1, jit=0)  # глухая пустая квинта D-A
add(T_DULL + 0.006, "comp", marimba, "A3", 0.8, 1.0, 0.3, pan=0.1, jit=0)
add(T_DULL, "bass", pizz, "D2", 0.85, 0.5, jit=0)
add(T_DULL, "drums", kick, 0.45, jit=0)

# ---------- финал: тема мягко в мажоре, Dadd9, тремоло, колокольчики ----------
mel_bar(S5, -1, [(0, "F#4"), (0.5, "G4")], 0.45, hard=0.4)
FIN_MEL = [(0, "A4"), (0.5, "D5"), (1.0, "F#5"), (1.5, "E5"), (2.0, "F#5"), (2.5, "G5")]
mel_bar(S5, 0, FIN_MEL, 0.55, hard=0.4, dec=1.2)
mel_bar(S5, 0, [(p, f"{m[:-1]}{int(m[-1]) + 1}") for p, m in FIN_MEL], 0.16, bus_="bell", pan=-0.35)
comp_bar(S5, 0, ("D", "G"), "A", 0.75, upto=3.0)
for pos, m, v, d in [(0, "D2", .85, 1.8), (2, "G1", .65, .9), (2.5, "A1", .55, .45)]:
    add(S5.T(pos), "bass", pizz, m, v, d * S5.beat)
drums_bar(S5, 0, dict(rus=[(1, .35)], clk=[(k / 2, .2 if k % 2 == 0 else .12) for k in range(6)], tam=[(1, .18)]))
TD = S5.T(3)
add(TD, "lead", marimba, "A5", 0.6, 1.4, 0.45, pan=0.15, jit=0)
for j, m in enumerate(VOIC["Dadd9"]):
    add(TD + 0.02 * j, "comp", marimba, m, 0.75, 1.5, 0.35, pan=-0.35 + 0.17 * j, jit=0)
for k in range(14):  # тремоло маримбы на звоне аккорда, затихает
    for j, m in enumerate(("F#4", "A4")):
        add(TD + 0.2 + k * S5.beat / 4 + 0.012 * j, "comp", marimba, m, 0.32 * 0.88 ** k, 0.7, 0.2,
            pan=-0.2 + 0.4 * j, jit=0.002)
add(TD, "bass", pizz, "D1", 0.9, 1.4, jit=0)
add(TD, "bass", pizz, "D2", 0.5, 1.1, jit=0)
add(TD, "drums", kick, 0.4, jit=0)
bell_arp(TD + 0.05, ("D6", "F#6", "A6", "E7", "F#7"), 0.45, 0.08, dec=1.3)

# ---------- рендер нот ----------
for t, b_, fn, a, pan, g in NOTES:
    put(BUS[b_], t, fn(*a), pan, g * db(BUS_DB[b_]))

tN = tt(N)
# перемотка обрывается на ff1
BUS["rw"] *= np.interp(tN, [0, FF1 + LAG, FF1 + LAG + 0.05, TOTAL], [1, 1, 0, 0])
BUS["bass"] = eq(BUS["bass"], lambda f: lp(2500, 1)(f) * hp(38)(f) * (1 + 0.5 * bp(120, 0.8)(f)))
BUS["rw"] = eq(BUS["rw"], lambda f: lp(9000, 1)(f) * hp(60)(f))
BUS["drums"] = eq(BUS["drums"], lp(12000, 1))
BUS["bell"] = eq(BUS["bell"], lambda f: lp(10000, 1)(f) * hp(1200)(f))

WINS = {"заставка": (0.3, L(1) - 0.25), "строки 1–4": (L(1), L(5)), "строки 5–8": (L(5), FF0),
        "перемотка": (FF0, FF1), "досада": (L(10), STAMP), "вау-вау": (KEY["huff"], KEY["huff"] + 1.0), "провал": (STAMP, STAMP + 0.9), "финал": (FIN, TOTAL)}
if args.stems:
    for nm, (a, b) in WINS.items():
        print(f"шины, K-RMS дБ ({nm}):", {k: round(float(dB(rms(kweight(mono(v[:, sl(a, b)]))))), 1)
                                          for k, v in BUS.items()})

# ---------- голос: огибающая для сайдчейна и уровни строк ----------
TMP = args.tmp or tempfile.mkdtemp(prefix="lisa_music_")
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
for k in ("lead", "bell"):
    BUS[k] *= 1 - duck * (1 - db(LEAD_DUCK_DB))


# ---------- комната (бумажная диорама) и сумма ----------
def make_ir(rt, length, seed):
    r = np.random.default_rng(seed)
    n = int(length * SR)
    t = tt(n)
    out = []
    for _ in range(2):
        lo = eq(r.standard_normal(n), lp(700, 1)) * np.exp(-6.9 * t / rt)
        mid = eq(r.standard_normal(n), lambda f: hp(700, 1)(f) * lp(5000, 1)(f)) * np.exp(-6.9 * t / (0.8 * rt))
        hi = eq(r.standard_normal(n), hp(5000, 1)) * np.exp(-6.9 * t / (0.45 * rt))
        x = lo + mid + 0.5 * hi
        x[: int(0.008 * SR)] = 0
        for dd, a in ((0.009, 0.5), (0.015, 0.4), (0.023, 0.3), (0.034, 0.2)):
            x[int(dd * SR)] += a * r.choice([-1, 1]) * 30
        out.append(x / np.sqrt(np.sum(x ** 2)))
    return out


SEND = {"bass": 0.02, "comp": 0.18, "lead": 0.22, "bell": 0.35, "brass": 0.15, "drums": 0.07, "rw": 0.15, "fx": 0.25}
dry = sum(BUS.values())
send = sum(SEND[k] * BUS[k] for k in BUS)
IR = make_ir(0.9, 1.3, 7)
m2 = 1 << (N + len(IR[0]) - 1).bit_length()
wet = np.vstack([np.fft.irfft(np.fft.rfft(send[c], m2) * np.fft.rfft(IR[c], m2), m2)[:N] for c in range(2)])
MUS = dry + 0.4 * wet
MUS = eq(MUS, lambda f: lp(12000, 1)(f) * hp(32)(f) * (1 - 0.28 * bp(2800, 0.8)(f)))  # место для голоса ≈2,8 кГц
MUS *= 1 - duck * (1 - db(ALL_DUCK_DB))
del dry, send, wet


# ---------- шумы ----------
def peak_pos(x):
    a = np.convolve(np.abs(mono(x)), np.ones(int(0.002 * SR)) / int(0.002 * SR), mode="same")
    return int(np.argmax(a))


def loud100(x):
    k = kweight(mono(x))
    n = int(0.1 * SR)
    return float(np.sqrt(np.max(np.convolve(k ** 2, np.ones(n) / n, mode="valid")) if len(k) > n else np.mean(k ** 2)))


def ping(r, f, tau, n, bright=1.0):
    t = tt(n)
    x = np.zeros(n)
    for ratio, a, tk in ((1, 1, 1), (2.76, 0.35 * bright, 0.3), (5.40, 0.15 * bright, 0.12)):
        if f * ratio < 18000:
            x += a * np.sin(2 * np.pi * f * ratio * t + r.uniform(0, 6)) * np.exp(-t / (tau * tk))
    return ramp(x, 0.0004)


def s_rustle(r, length=0.2, spring=1.0):
    """шорох бумажного слоя (+ тихий «дзынь» пружины, на которой он выскочил)"""
    n = int((length + 0.08) * SR)
    t = tt(n)
    env = (1 - np.exp(-t / 0.012)) * np.exp(-t / (0.35 * length))
    swish = norm(eq(r.standard_normal(n), lambda f: bp(2400, 1.0)(f) + 0.4 * bp(6000, 0.8)(f))) * env
    cr = norm(crackle(r, n, 0.006 * np.exp(-t / (0.5 * length)), 0.0005, (4200, 1.0))) * np.sqrt(env)
    f_tw = 480 * r.uniform(0.8, 1.3)
    tw = np.sin(2 * np.pi * np.cumsum(f_tw * (1 + 0.08 * np.sin(2 * np.pi * 23 * t) * np.exp(-t / 0.08))) / SR)
    tw *= np.exp(-t / 0.07) * (1 - np.exp(-t / 0.002))
    x = 0.55 * swish + 0.7 * cr + 0.2 * spring * tw
    return stereo(ramp(x, 0.001, 0.03), r.uniform(-0.4, 0.4))


def s_slap(r, size=1.0, pan=0.0):
    """бумажный шлепок: картонный «дум», хлопок листа, хруст на хвосте; size — тяжесть"""
    n = int((0.25 + 0.15 * size) * SR)
    t = tt(n)
    f = 95 / size ** 0.3 + 120 * np.exp(-t / 0.012)
    body = np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-t / (0.05 * size))
    thump = norm(eq(r.standard_normal(n), lp(450 + 300 / size))) * np.exp(-t / (0.022 * size))
    flap = norm(eq(r.standard_normal(n), bp(1700, 0.8))) * np.exp(-t / 0.01)
    tail = norm(crackle(r, n, 0.003 * np.exp(-t / 0.06), 0.0006, (3200, 0.9))) * np.exp(-t / 0.09)
    x = 0.7 * body + 0.8 * thump + 0.45 * flap + 0.18 * size ** 0.5 * tail
    return stereo(ramp(np.tanh(1.2 * x), 0.0008, 0.03), pan)


def s_patter(r, count=5, step=0.13, cresc=False):
    """топоток бумажных лап"""
    n = int((count * step + 0.1) * SR)
    out = np.zeros((2, n))
    for k in range(count):
        m = int(0.06 * SR)
        tm = tt(m)
        tap = norm(eq(r.standard_normal(m), bp(r.uniform(1100, 1600), 0.7))) * np.exp(-tm / 0.007)
        tap += 0.4 * norm(crackle(r, m, 0.01 * np.exp(-tm / 0.01), 0.0004, (4000, 0.8)))
        u = k / max(1, count - 1)
        a = (0.55 + 0.45 * u) if cresc else (1 - 0.55 * u)
        put(out, k * step + r.uniform(-0.01, 0.01), ramp(tap, 0.0005, 0.01) * a, pan=-0.5 + u if cresc else 0.5 * u)
    return out


def s_spring(r, f0=210.0, small=False, pan=0.0):
    """«пружинка» прыжка: тон взлетает вверх с дрожью, металлический чирп пружины на старте"""
    dur = 0.2 if small else 0.34
    n = int((dur + 0.05) * SR)
    t = tt(n)
    f = f0 * (1 + (1.0 if small else 1.35) * (1 - np.exp(-t / (0.05 if small else 0.08))))
    f *= 1 + 0.06 * np.exp(-t / 0.12) * np.sin(2 * np.pi * 19 * t)
    ph = 2 * np.pi * np.cumsum(f) / SR
    x = (np.sin(ph) + 0.35 * np.sin(2 * ph + 0.5) + 0.12 * np.sin(3.02 * ph))
    x *= (1 - np.exp(-t / 0.003)) * np.exp(-t / (dur * 0.35))
    m = int(0.03 * SR)
    tm = tt(m)
    x[:m] += 0.25 * np.sin(2 * np.pi * np.cumsum(5200 * np.exp(-tm / 0.01) + 900) / SR) * np.exp(-tm / 0.008)
    return stereo(ramp(x, 0.0005, 0.03), pan)


def s_pop(r, k=0):
    """«поп»: короткий тон взлетает (пузырёк), щелчок"""
    n = int(0.09 * SR)
    t = tt(n)
    f = (420 + 110 * k) + 900 * (1 - np.exp(-t / 0.01))
    x = np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-t / 0.02) * (1 - np.exp(-t / 0.0008))
    j = int(0.002 * SR)
    x[:j] += 0.35 * norm(r.standard_normal(j))
    return stereo(ramp(x, 0.0003, 0.01), -0.3 + 0.3 * k)


def s_glint(r):
    """звонкий блик-колокольчик: два удара (D7, A7) и искристый шорох"""
    n = int(0.8 * SR)
    t = tt(n)
    x = ping(r, 2349.3, 0.45, n)
    x[int(0.07 * SR):] += 0.7 * ping(r, 3520.0, 0.35, n - int(0.07 * SR))
    x += 0.2 * norm(eq(r.standard_normal(n), hp(7000))) * np.exp(-t / 0.12) * (1 - np.exp(-t / 0.01))
    return stereo(x, 0.35)


def s_sparkle(r, base=2600.0, pan=0.0):
    """искорка «дзынь»: три быстрых звоночка вверх и дрожащий звон"""
    n = int(0.55 * SR)
    t = tt(n)
    x = np.zeros(n)
    for k, ratio in enumerate((1.0, 1.335, 1.78)):
        d = int(0.035 * k * SR)
        x[d:] += (1 - 0.15 * k) * ping(r, base * ratio, 0.22, n - d, 0.6)
    vib = 3100 * (1 + 0.012 * np.sin(2 * np.pi * 28 * t))
    x += 0.35 * np.sin(2 * np.pi * np.cumsum(vib) / SR) * np.exp(-t / 0.18) * (1 - np.exp(-t / 0.03))
    return stereo(ramp(x, 0.0004, 0.05), pan)


def s_ting(r):
    """короткий «тинг» — блик на зубах"""
    n = int(0.3 * SR)
    return stereo(ramp(ping(r, 4400.0, 0.12, n, 1.2), 0.0003, 0.05), 0.15)


def s_sparkles(r, count=6, pan=0.0):
    """колокольчиковые искры: несколько звоночков вразброс за 0,3 с (первый громче)"""
    n = int(0.75 * SR)
    out = np.zeros((2, n))
    for k in range(count):
        d = 0.0 if k == 0 else r.uniform(0.04, 0.32)
        f = float(np.exp(r.uniform(np.log(2600), np.log(7000))))
        x = ping(r, f, r.uniform(0.12, 0.3), int(0.4 * SR), 0.7) * (1.0 if k == 0 else r.uniform(0.35, 0.7))
        put(out, d, x, pan=pan + r.uniform(-0.5, 0.5))
    return out


def s_click(r):
    """бумажный щелчок интерфейса: двойной «клик» карточки"""
    n = int(0.08 * SR)
    t = tt(n)
    x = norm(eq(r.standard_normal(n), bp(3000, 0.6))) * np.exp(-t / 0.003)
    x += 0.5 * np.sin(2 * np.pi * 1900 * t) * np.exp(-t / 0.008)
    d = int(0.018 * SR)
    x[d:] += 0.45 * norm(eq(r.standard_normal(n - d), bp(2400, 0.6))) * np.exp(-t[: n - d] / 0.004)
    return stereo(ramp(x, 0.0003, 0.01), 0.0)


def s_whistle(r):
    """свист вверх: линейка-стрелка разворачивается"""
    n = int(0.45 * SR)
    t = tt(n)
    f = 650 * (2400 / 650) ** (t / 0.42)
    tone = np.sin(2 * np.pi * np.cumsum(f) / SR)
    breath = norm(eq(r.standard_normal(n), bp(1800, 1.2))) * 0.25
    env = np.clip(t / 0.035, 0, 1) * (1 - 0.35 * t / 0.45)
    return stereo(ramp((0.8 * tone + breath) * env, 0.002, 0.04), -0.2)


def s_blip(r, f=1320.0):
    """«блип» счётчика: короткий писк с подъёмом высоты"""
    n = int(0.06 * SR)
    t = tt(n)
    ff = np.where(t < 0.022, f, f * 4 / 3)
    ph = 2 * np.pi * np.cumsum(ff) / SR
    x = np.sin(ph) + 0.2 * np.sin(3 * ph) + 0.08 * np.sin(5 * ph)
    x *= np.exp(-t / 0.03)
    return stereo(ramp(x, 0.0008, 0.008), 0.4)


def s_flip(r, pan=0.0):
    """разворот бумажной карточки: «фьють» и хлопок листа"""
    n = int(0.16 * SR)
    t = tt(n)
    nz = r.standard_normal(n)
    lo, hi = eq(nz, bp(1300, 0.6)), eq(nz, bp(4200, 0.6))
    u = np.clip(t / 0.07, 0, 1)
    x = norm(lo * (1 - u) + hi * u) * (t / 0.03) * np.exp(1 - t / 0.03)
    k0, m = int(0.075 * SR), int(0.03 * SR)
    x[k0:k0 + m] += 0.6 * norm(eq(r.standard_normal(m), bp(2000, 0.8))) * np.exp(-tt(m) / 0.006)
    return stereo(ramp(x, 0.001, 0.02), pan)


def s_whoosh(r):
    """короткий «вжух»: полоса шума едет вверх, пик в середине"""
    dur = 0.32
    n = int(dur * SR)
    t = tt(n)
    u = t / dur
    nz = r.standard_normal(n)
    bands = [norm(eq(nz, bp(fc, 0.5))) for fc in (500, 900, 1600, 2800)]
    w = np.clip(u * 3, 0, 3)
    x = np.zeros(n)
    for k, b in enumerate(bands):
        x += b * np.clip(1 - np.abs(w - k), 0, 1)
    return stereo(ramp(x * np.sin(np.pi * u) ** 2, 0.002, 0.01), np.linspace(-0.4, 0.4, n))


def s_clack(r):
    """«клац» зубов: два твёрдых щелчка (верхние и нижние)"""
    n = int(0.12 * SR)
    t = tt(n)
    x = np.zeros(n)
    for d, a in ((0.0, 1.0), (0.022, 0.8)):
        u = np.clip(t - d, 0, None)
        on = t >= d
        x += on * a * (np.sin(2 * np.pi * 1250 * u) * np.exp(-u / 0.01) + 0.6 * np.sin(2 * np.pi * 3300 * u) * np.exp(-u / 0.004))
        k = int(d * SR)
        j = int(0.0015 * SR)
        x[k:k + j] += 0.6 * a * norm(r.standard_normal(j))
    return stereo(ramp(x, 0.0002, 0.01), 0.1)


def s_whirr(r, dur):
    """ускоренная плёнка: гул мотора с дрожью, шипение ленты и писк, всё выше"""
    n = int((dur + 0.03) * SR)
    t = tt(n)
    u = np.clip(t / dur, 0, 1)
    f = 110 * 2.8 ** (u ** 1.2)
    ph = 2 * np.pi * np.cumsum(f) / SR
    buzz = sum(np.sin(k * ph) / k for k in range(1, 15))
    buzz = norm(eq(buzz, lp(2500)))
    flutter = 1 + 0.35 * np.sin(2 * np.pi * np.cumsum(14 + 30 * u) / SR)
    hiss = norm(eq(r.standard_normal(n), bp(3200, 0.8))) * (0.5 + 0.5 * u)
    squeal = 0.15 * u ** 2 * np.sin(2 * np.pi * np.cumsum(1800 * 2.2 ** u) / SR)
    x = 0.55 * buzz * flutter + 0.3 * hiss + squeal
    env = np.clip(t / 0.08, 0, 1) * np.clip((dur + 0.03 - t) / 0.03, 0, 1)
    return stereo(x * env, 0.1)


def s_roll(r, dur):
    """счётчик крутится: «блипы» всё чаще и чуть выше"""
    n = int((dur + 0.08) * SR)
    out = np.zeros((2, n))
    tk, k = 0.0, 0
    while tk < dur - 0.03:
        u = tk / dur
        m = int(0.03 * SR)
        tm = tt(m)
        f = 1200 * 1.5 ** u
        x = (np.sin(2 * np.pi * f * tm) + 0.2 * np.sin(2 * np.pi * 3 * f * tm)) * np.exp(-tm / 0.012)
        put(out, tk, ramp(x, 0.0006, 0.005), pan=0.4)
        tk += 0.22 * (0.05 / 0.22) ** u
        k += 1
    return out


def s_trill(r):
    """«фррр» досады: губы трепещут ≈27 Гц, шум дыхания и низкий призвук"""
    dur = 0.5
    n = int(dur * SR)
    t = tt(n)
    am = (0.5 + 0.5 * np.sin(2 * np.pi * 27 * t - np.pi / 2)) ** 2.5
    lips = norm(eq(r.standard_normal(n), lambda f: bp(700, 1.0)(f) + 0.5 * bp(1800, 0.8)(f)))
    ph = 2 * np.pi * np.cumsum(120 - 20 * t / dur) / SR
    buzz = norm(eq(sum(np.sin(k * ph) / k ** 1.2 for k in range(1, 12)), lp(1500)))
    env = (1 - np.exp(-t / 0.03)) * np.exp(-t / 0.22)
    return stereo(ramp((0.7 * lips + 0.4 * buzz) * am * env, 0.002, 0.04), -0.1)


def s_piu(r):
    """гроздь зеленеет: «бульк» и кислое «пиу» вниз (два чуть расстроенных тона)"""
    n = int(0.45 * SR)
    t = tt(n)
    blup = np.sin(2 * np.pi * np.cumsum(260 + 380 * (1 - np.exp(-t / 0.015))) / SR) * np.exp(-t / 0.03)
    tp = np.clip(t - 0.05, 0, None)
    f = 1400 * 0.25 ** np.clip(tp / 0.3, 0, 1)
    ph = 2 * np.pi * np.cumsum(f) / SR
    piu = (np.sin(ph) + 0.8 * np.sin(ph * 2 ** (0.6 / 12))) * (t >= 0.05) * np.exp(-tp / 0.16) * (1 - np.exp(-tp / 0.006))
    return stereo(ramp(0.8 * blup + 0.6 * piu, 0.0005, 0.03), 0.2)


def s_brrr(r):
    """передёргивает: дрожащий «бррр»"""
    dur = 0.55
    n = int(dur * SR)
    t = tt(n)
    f = 190 * (1 + 0.04 * np.sin(2 * np.pi * 24 * t))
    ph = 2 * np.pi * np.cumsum(f) / SR
    tone = norm(eq(sum(np.sin(k * ph) / k for k in range(1, 7)), lp(2000)))
    rattle = norm(eq(r.standard_normal(n), bp(1500, 0.7)))
    am = 0.5 + 0.5 * np.tanh(4 * np.sin(2 * np.pi * 24 * t))
    env = (1 - np.exp(-t / 0.02)) * (1 - t / dur) ** 1.5
    return stereo(ramp((0.6 * tone + 0.35 * rattle) * am * env, 0.002, 0.02), 0.0)


def s_stamp(r):
    """удар штампа: тяжёлый «бух», резиновый «чмок», хруст бумаги"""
    n = int(0.6 * SR)
    t = tt(n)
    f = 62 + 110 * np.exp(-t / 0.018)
    body = np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-t / 0.16)
    chunk = norm(eq(r.standard_normal(n), lp(1100, 2))) * np.exp(-t / 0.035)
    crack = norm(eq(r.standard_normal(n), bp(2500, 0.7))) * np.exp(-t / 0.008)
    crunch = norm(crackle(r, n, 0.004 * np.exp(-t / 0.05), 0.0006, (3000, 0.9))) * np.exp(-t / 0.1)
    x = np.tanh(1.6 * (0.9 * body + 0.7 * chunk + 0.35 * crack + 0.2 * crunch))
    return stereo(ramp(x, 0.0005, 0.04), 0.0)


# (время события, вид, дБ, причина, параметры, выравнивание: "peak" — пик на кадр позже, "start" — начало)
SFX_PLAN = [(tl, "rustle", -16, f"бумажный слой {k + 1} выскакивает на пружине", {}, "peak")
            for k, tl in enumerate(LAYERS)]
SFX_PLAN += [
    (T_PLAQUE, "slap", -14, "табличка названия падает", {"size": 0.8}, "peak"),
    (KEY["run"], "patter", -19, "лиса вбегает (бумажный топоток, очень тихо)", {"cresc": True}, "start"),
    (KEY["j0"], "spring", -14, "прыжок через забор", {"f0": 200.0}, "peak"),
    (KEY["j0l"], "slap", -15, "приземление в саду", {"size": 0.6}, "peak"),
] + [(KEY["pop"] + 0.12 * k, "pop", -16, f"гроздь {k + 1} выскакивает", {"k": k}, "peak") for k in range(3)] + [
    (KEY["rdelis"], "glint", -15, "грозди наливаются красным («рделись»)", {}, "peak"),
    (KEY["glaza"], "sparkle", -15, "искры в глазах лисы", {"base": 2600.0}, "peak"),
    (KEY["zuby"], "ting", -16, "блик на зубах", {}, "peak"),
    (KEY["yahonty"], "sparkles", -15, "ягоды сверкают («как яхонты»)", {}, "peak"),
    (KEY["goryat"], "sparkles", -16, "ягоды горят искрами", {"count": 5}, "peak"),
    (L(5) + 0.1, "click", -16, "появляется интерфейс «ПОПЫТКА 1»", {}, "peak"),
    (KEY["vysoko"], "whistle", -15, "линейка-стрелка «высоко!» разворачивается", {}, "peak"),
]
for k, j in enumerate(("j1", "j2", "j3")):
    SFX_PLAN += [(KEY[j], "spring", -14, f"попытка {k + 1}: прыжок", {"f0": 210.0 * 1.06 ** k}, "peak"),
                 (KEY[j], "blip", -19, f"счётчик «ПОПЫТКА {k + 1}»", {}, "peak")]
SFX_PLAN += [
    (KEY["j1l"], "slap", -15, "приземление после попытки 1", {"size": 0.6}, "peak"),
    (KEY["flip1"], "flip", -16, "разворот карточки лисы", {"pan": 0.2}, "peak"),
    (KEY["j2l"], "slap", -15, "приземление после попытки 2", {"size": 0.6}, "peak"),
    (KEY["vidit"], "whoosh", -15, "лупа наезжает на глаз", {}, "peak"),
    (KEY["clack"], "clack", -13, "«КЛАЦ!» зубы мимо ягоды", {}, "peak"),
    (KEY["j3l"], "slap", -13, "лиса шлёпается на землю", {"size": 1.3}, "peak"),
    (FF0, "whirr", -20, "перемотка ×16: ускоренная плёнка (сплошной гул — на уровне музыки)", {"dur": FF1 - FF0}, "start"),
    (FF0, "roll", -19, "счётчик попыток крутится всё чаще", {"dur": FF1 - FF0 - 0.05}, "start"),
]
th = FF0 + FF_HOP0
k = 0
while th < FF1 - 0.1:
    SFX_PLAN.append((th, "spring", -18, f"перемотка: прыжок {k + 1}", {"f0": 260.0 * 1.08 ** k, "small": True}, "peak"))
    th += FF_HOP
    k += 1
SFX_PLAN += [
    (FF1, "slap", -13, "лиса шлёпается пластом", {"size": 1.4}, "peak"),
    (KEY["getup"], "rustle", -16, "лиса встаёт, отряхивается", {"length": 0.35, "spring": 0.0}, "peak"),
    (KEY["flip2"], "flip", -16, "разворот карточки спиной к беседке", {"pan": -0.2}, "peak"),
    (KEY["huff"], "trill", -14, "«фррр» досады", {}, "peak"),
    (KEY["glance"], "rustle", -17, "оглядывается", {"length": 0.14, "spring": 0.0}, "peak"),
    (KEY["horosh"], "sparkle", -16, "ягоды сверкнули («хорош»)", {"base": 3000.0, "pan": 0.3}, "peak"),
    (KEY["bubble"], "pop", -16, "облачко мысли появляется", {"k": 1}, "peak"),
    (KEY["zelen"], "piu", -15, "гроздь в облачке зеленеет", {}, "peak"),
    (KEY["shiver"], "brrr", -15, "лису передёргивает от кислого", {}, "peak"),
    (KEY["leave"], "patter", -19, "лиса уходит (тихо)", {"count": 4, "step": 0.2}, "peak"),
    (KEY["stamp"], "stamp", -12, "штамп «УРОВЕНЬ НЕ ПРОЙДЕН»", {}, "peak"),
    (KEY["sit"], "slap", -15, "лиса садится", {"size": 0.7}, "peak"),
    (FIN, "slap", -14, "табличка названия падает", {"size": 0.8}, "peak"),
]
SFXFN = dict(rustle=s_rustle, slap=s_slap, patter=s_patter, spring=s_spring, pop=s_pop, glint=s_glint,
             sparkle=s_sparkle, ting=s_ting, sparkles=s_sparkles, click=s_click, whistle=s_whistle, blip=s_blip,
             flip=s_flip, whoosh=s_whoosh, clack=s_clack, whirr=s_whirr, roll=s_roll, trill=s_trill, piu=s_piu,
             brrr=s_brrr, stamp=s_stamp)


def line_of(t):
    inside = [i for i, (s, e) in enumerate(LINES) if s <= t <= e]
    if inside:
        return inside[0]
    near = [(min(abs(t - s), abs(t - e)), i) for i, (s, e) in enumerate(LINES) if s - 0.15 <= t <= e + 0.15]
    return min(near)[1] if near else None


SFX = np.zeros((2, N))
SFX_LOG, SFX_JSON = [], []
for j, (te, kind, to, why, kw, align) in enumerate(sorted(SFX_PLAN, key=lambda p: p[0])):
    r = np.random.default_rng(900 + j)
    x = SFXFN[kind](r, **kw)
    ip = peak_pos(x)
    start = te + LAG - (ip / SR if align == "peak" else 0.0)
    tpk = start + ip / SR
    li = line_of(tpk)
    ref = V_LN[li] if li is not None else V_MEAN
    g = ref * db(to) / (loud100(x) + 1e-12)
    put(SFX, start, x * g)
    where = f"строка {li + 1}" if li is not None else "вне голоса"
    SFX_LOG.append(f"{te:6.2f} {kind:8s} пик {tpk:6.2f}  {to:+.0f} дБ ({where}) — {why}")
    SFX_JSON.append({"t": round(te, 3), "peak": round(tpk, 3), "kind": kind, "db": to, "ref": where, "why": why})

# ---------- огибающая громкости: вступление, строки, финал ----------
I_WIN = (0.3, L(1) - 0.25)
F_WIN = (FIN + 0.05, TOTAL - FADE_OUT)
T_FIN_LVL = max(E(NL) + 0.08, min(E(NL) + 0.3, STAMP - 0.04))  # к штампу музыка уже на уровне финала


def curve(gl, g_in, g_fi):
    pts = [(0.0, g_in), (L(1) - 0.25, g_in)]
    for i, (s, e) in enumerate(LINES):
        pts += [(s - 0.04, gl[i]), (e, gl[i])]
        if i + 1 < NL and L(i + 2) - e > 0.12:  # пауза между строками: не громче соседних строк
            mn = min(gl[i], gl[i + 1])
            pts += [(e + 0.04, mn), (L(i + 2) - 0.08, mn)]
    pts += [(T_FIN_LVL, g_fi), (TOTAL, g_fi)]
    pts.sort()
    grid = np.arange(0, TOTAL + 0.01, 0.01)  # сглаживание 0,25 с: уровень между строками меняется плавно
    c = np.interp(grid, [p[0] for p in pts], [dB(p[1]) for p in pts])
    w = np.hanning(27)
    c = np.convolve(np.pad(c, 13, mode="edge"), w / w.sum(), mode="valid")
    return db(np.interp(tN, grid, c))


TGT = [LINE_DB_AT.get(i + 1, LINE_DB) for i in range(NL)]
KM = kweight(mono(MUS))
gl = [V_LN[i] * db(TGT[i]) / (rms(KM[sl(s, e)]) + 1e-9) for i, (s, e) in enumerate(LINES)]
g_in = V_MEAN * db(INTRO_DB) / rms(KM[sl(*I_WIN)])
g_fi = V_MEAN * db(FIN_DB) / rms(KM[sl(*F_WIN)])
for _ in range(10):  # подгонка с учётом скатов огибающей
    mus = KM * curve(gl, g_in, g_fi)
    for i, (s, e) in enumerate(LINES):
        gl[i] *= db(np.clip(TGT[i] - dB(rms(mus[sl(s, e)]) / V_LN[i]), -6, 6))
    med = float(np.median([dB(x) for x in gl]))
    gl = [db(np.clip(dB(x), med - GL_SPREAD, med + GL_SPREAD)) for x in gl]
    g_in *= db(INTRO_DB - dB(rms(mus[sl(*I_WIN)]) / V_MEAN))
    g_fi *= db(FIN_DB - dB(rms(mus[sl(*F_WIN)]) / V_MEAN))
G = curve(gl, g_in, g_fi)
if args.stems:
    print("усиление строк, дБ:", [round(float(dB(x)), 1) for x in gl], "вступление", round(dB(g_in), 1),
          "финал", round(dB(g_fi), 1))
MUS *= G

fade = np.ones(N)
k = int(FADE_IN * SR)
fade[:k] = np.sin(np.linspace(0, np.pi / 2, k)) ** 2
k = int(FADE_OUT * SR)
fade[-k:] = np.cos(np.linspace(0, np.pi / 2, k)) ** 2
fade_sfx = fade.copy()  # шумы заставки (с 0,1 с) не гасим fade-in музыки
k = int(0.01 * SR)
fade_sfx[:int(FADE_IN * SR)] = 1.0
fade_sfx[:k] = np.linspace(0, 1, k)
OUT = MUS * fade + SFX * fade_sfx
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
    write(os.path.join(args.stems, "sfx_only.wav"), SFX * fade_sfx)
    vs_ = np.vstack([VOICE, VOICE])
    write(os.path.join(args.stems, "mix_with_voice.wav"), np.clip(vs_ + OUT, -1, 1))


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
print(f"сетка: строки 1–8 {S1.t0:.2f} с, {NB1} долей ({BARS_A} тактов темы + {BARS1 - BARS_A} попыток), "
      f"{60 / S1.beat:.1f} уд/мин; перемотка {FF0:.2f}–{FF1:.2f} с, {W.nb:.1f} долей темы; досада {S4.t0:.2f} с, "
      f"{NB4} долей, {60 / S4.beat:.1f} уд/мин; штамп {STAMP:.2f}; финал {FIN:.2f} с, аккорд {TD:.2f} с")
print("шумы:\n  " + "\n  ".join(SFX_LOG))
mi, mp = ebur(args.out)
print(json.dumps({
    "total": TOTAL, "samples": N, "V0": V0, "OUTRO": OUTRO, "fin": FIN,
    "музыка к голосу строки, дБ (K-RMS)": lines_db,
    "музыка+шумы к голосу строки": lines_all,
    "под голосом только музыка": f1(dB(rms(under_m) / V_MEAN)),
    "вступление": f1(dB(rms(KO[sl(*I_WIN)]) / V_MEAN)), "финал": f1(dB(rms(KO[sl(*F_WIN)]) / V_MEAN)),
    "провал (штамп)": f1(dB(rms(KMO[sl(STAMP, STAMP + 0.9)]) / V_MEAN)),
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
