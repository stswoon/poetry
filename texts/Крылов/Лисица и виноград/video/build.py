"""«Лисица и виноград» (Крылов), бумажный платформер.
Собирает index.html из src/*.js, ../poem.md (раздел «Текст») и ../timings.json;
пишет ../music/events.json (время строк и событий для музыки и шумов).

Запуск: python3 build.py                        (после правки таймингов, текста или исходников)
        PROBE=cast PROBE_PAGE=0 python3 build.py    (проба: герои во всех позах)
Пока нет ../timings.json, время строк оценивается по слогам (черновик для проб).
"""

import json
import os
import re
import shutil
from pathlib import Path

HERE = Path(__file__).resolve().parent
POEM = HERE.parent
V0 = 3.2      # где начинается голос (до него раскрываются бумажные слои и табличка названия)
OUTRO = 5.6   # финал после голоса: штамп «уровень не пройден», табличка названия (кадр для cover.png)
SRC = ("core.js", "paper.js", "fox.js", "world.js", "ui.js", "scenes.js", "probe.js", "main.js")
PROBE = os.environ.get("PROBE", "")


def norm(s):
    return re.sub(r"[^а-яa-z0-9]", "", s.lower().replace("ё", "е").replace("́", ""))


def poem_lines():
    body = (POEM / "poem.md").read_text(encoding="utf-8").split("\n## Текст\n")[1].split("\n## ")[0]
    stanzas = [b.strip() for b in body.strip().split("\n\n") if b.strip()]
    out = []
    for si, b in enumerate(stanzas, 1):
        for l in b.splitlines():
            out.append({"stanza": si, "text": l.strip()})
    return out


PL = poem_lines()
assert len(PL) == 13, len(PL)


def estimate():
    t, lines = 0.2, []
    for i, l in enumerate(PL, 1):
        words = [w for w in l["text"].split() if norm(w)]
        syl = [max(1, len(re.findall(r"[аеёиоуыэюя]", w.lower()))) for w in words]
        dur = 0.17 * sum(syl) + 0.2
        ws, wt = [], t
        for w, s in zip(words, syl):
            d = dur * s / sum(syl)
            ws.append({"text": w, "start": round(wt, 3), "end": round(wt + d, 3)})
            wt += d
        lines.append({"n": i, "stanza": l["stanza"], "text": l["text"], "start": round(t, 3), "end": round(t + dur, 3), "words": ws})
        t += dur + 0.35
    return {"voiceDuration": round(t + 0.3, 3), "lines": lines, "estimated": True}


TF = POEM / "timings.json"
T = json.loads(TF.read_text(encoding="utf-8")) if TF.exists() else estimate()
LINES = T["lines"]
NL = len(LINES)
TOTAL = round(V0 + T["voiceDuration"] + OUTRO, 3)


def S(n):
    return round(LINES[n - 1]["start"] + V0, 3)


def E(n):
    return round(LINES[n - 1]["end"] + V0, 3)


def tokens(l):
    toks = l["text"].split()
    ws = [w for w in l.get("words", []) if norm(w["text"])]
    if not ws:  # нет слов — делим строку поровну
        n = len([t for t in toks if norm(t)])
        d = (l["end"] - l["start"]) / max(1, n)
        ws = [{"text": t, "start": l["start"] + i * d, "end": l["start"] + (i + 1) * d} for i, t in enumerate([t for t in toks if norm(t)])]
    out, j = [], 0
    for tok in toks:
        if not norm(tok):
            out.append([tok, None, None])
            continue
        assert j < len(ws) and norm(ws[j]["text"]) == norm(tok), f"строка {l['n']}: «{tok}» ≠ {ws[j]['text'] if j < len(ws) else '—'}"
        out.append([tok, ws[j]["start"], ws[j]["end"]])
        j += 1
    assert j == len(ws), f"строка {l['n']}: лишние слова в timings.json"
    for i in range(len(out) - 1, -1, -1):
        if out[i][1] is None:
            src = out[i - 1] if i > 0 else out[i + 1]
            out[i][1], out[i][2] = src[1], src[2]
    return out


def word_at(n, word, occ=1, end=False):
    k = 0
    for tok, st, en in tokens(LINES[n - 1]):
        if norm(tok) == norm(word):
            k += 1
            if k == occ:
                return round((en if end else st) + V0, 3)
    raise KeyError(f"{n}: {word}")


# ключевые слова: на них действие в кадре
WORDS = {
    "golodnaya": (1, "Голодная"), "zalezla": (1, "залезла"), "sad": (1, "сад;"),
    "kisti": (2, "кисти"), "rdelis": (2, "рделись."),
    "glaza": (3, "глаза"), "zuby": (3, "зубы"), "razgorelis": (3, "разгорелись;"),
    "sochnye": (4, "сочные,"), "yahonty": (4, "яхонты"), "goryat": (4, "горят;"),
    "beda": (5, "беда,"), "visyat": (5, "висят"), "vysoko": (5, "высоко:"),
    "otkol": (6, "Отколь"), "kak": (6, "как"), "zaydet": (6, "зайдёт,"),
    "vidit": (7, "видит"), "oko": (7, "око,"),
    "zub": (8, "зуб"), "neymet": (8, "неймёт."),
    "probivshis": (9, "Пробившись"), "popustu": (9, "попусту"), "chas": (9, "час"), "tseloy": (9, "целой,"),
    "poshla": (10, "Пошла"), "govorit": (10, "говорит"), "dosadoyu": (10, "досадою:"), "nu": (10, "«Ну,"), "chto": (10, "что́"),
    "vzglyad": (11, "взгляд-то"), "horosh": (11, "хорош,"),
    "zelen": (12, "зелен"), "yagodki": (12, "ягодки"), "zreloy": (12, "зрелой:"),
    "totchas": (13, "Тотчас"), "oskominu": (13, "оскомину"), "nabesh": (13, "набьёшь»."),
}


def build_ev():
    ev = {"V0": V0, "total": TOTAL}
    ev |= {f"L{i}": S(i) for i in range(1, NL + 1)}
    ev |= {f"E{i}": E(i) for i in range(1, NL + 1)}
    for k, v in WORDS.items():
        ev[k] = word_at(*v)
    # события сцен (их же читает музыка для шумов)
    ev["run"] = 0.9                                   # лиса вбегает слева
    ev["j0"] = ev["zalezla"] - 0.22                   # прыжок через забор: отрыв
    ev["j0l"] = ev["j0"] + 0.8                        # приземление в саду
    ev["stop"] = ev["kisti"] - 0.05                   # остановилась под беседкой
    ev["pop"] = S(2) + 0.12                           # грозди выскакивают
    ev["j1"] = ev["otkol"] - 0.06                     # попытка 1 (слева направо)
    ev["j1l"] = ev["j1"] + 0.74
    ev["flip1"] = ev["j1l"] + 0.04                    # разворот карточки
    ev["j2"] = max(ev["zaydet"] - 0.32, ev["flip1"] + 0.3)   # попытка 2 (справа налево)
    ev["j2l"] = ev["j2"] + 0.74
    ev["j3"] = max(ev["zub"] - 0.42, E(7) + 0.12)     # попытка 3 с ящика
    ev["clack"] = ev["j3"] + 0.5                      # зубы щёлкают у ягоды
    ev["j3l"] = max(ev["neymet"] + 0.25, ev["j3"] + 1.05)  # шлёпнулась на землю
    ev["ff0"] = S(9) - 0.1                            # перемотка ×16
    ev["ff1"] = E(9) - 0.2                            # конец перемотки: лиса падает пластом
    ev["getup"] = ev["poshla"] - 0.08
    ev["flip2"] = max(ev["govorit"], ev["getup"] + 0.55)
    ev["huff"] = ev["nu"]
    ev["glance"] = ev["vzglyad"] - 0.12
    ev["bubble"] = S(12) - 0.05
    ev["shiver"] = ev["oskominu"]
    ev["leave"] = E(13) - 0.25
    ev["sit"] = E(13) + 0.75
    ev["stamp"] = round(E(NL) + 0.35, 3)
    ev["fin"] = round(E(NL) + 2.0, 3)
    assert ev["fin"] < TOTAL - 3.4, "финальный кадр с названием слишком короткий"
    return {k: round(v, 3) for k, v in ev.items()}


def check_text():
    want = [l["text"] for l in PL]
    got = [l["text"] for l in LINES]
    assert want == got, f"timings.json расходится с poem.md: {[(a, b) for a, b in zip(want, got) if a != b]}"
    screen = [" ".join(t for t, _, _ in tokens(l)) for l in LINES]
    assert want == screen, "слова на экране расходятся с poem.md"


def main():
    check_text()
    ev = build_ev()
    assets = HERE / "assets"
    assets.mkdir(exist_ok=True)
    has_voice = (POEM / "voice.mp3").exists() and not T.get("estimated")
    if has_voice:
        shutil.copyfile(POEM / "voice.mp3", assets / "voice.mp3")
    (POEM / "music").mkdir(exist_ok=True)
    (POEM / "music" / "events.json").write_text(json.dumps({"OUTRO": OUTRO, **ev}, indent=1, ensure_ascii=False), encoding="utf-8")
    music = POEM / "music" / "music.wav"
    has_music = music.exists() and has_voice
    if has_music:
        shutil.copyfile(music, assets / "music.wav")
    lines = [{"n": l["n"], "st": l["stanza"], "text": l["text"], "s": S(l["n"]), "e": E(l["n"]),
              "words": [{"w": t, "s": round(s + V0, 3), "e": round(e + V0, 3)} for t, s, e in tokens(l)]} for l in LINES]
    cfg = {"v0": V0, "total": TOTAL, "ev": ev, "lines": lines, "probe": PROBE, "probePage": int(os.environ.get("PROBE_PAGE", "0"))}
    js = "\n".join((HERE / "src" / f).read_text(encoding="utf-8") for f in SRC)
    tpl = (HERE / "template.tpl").read_text(encoding="utf-8")
    ids = re.findall(r'id="([^"]+)"', tpl)
    assert len(ids) == len(set(ids)), "повторяющиеся id"
    music_tag = (f'<audio id="music" class="clip" src="assets/music.wav" data-start="0" data-duration="{TOTAL:.3f}" '
                 f'data-track-index="11" data-volume="1"></audio>') if has_music and not PROBE else ""
    voice_tag = (f'<audio id="voice" class="clip" src="assets/voice.mp3" data-start="{V0:.3f}" data-duration="{T["voiceDuration"]:.3f}" '
                 f'data-track-index="10" data-volume="1"></audio>') if has_voice and not PROBE else ""
    html = (tpl.replace("{{TOTAL}}", f"{TOTAL:.3f}").replace("{{VOICE}}", voice_tag).replace("{{MUSIC}}", music_tag)
            .replace("{{ALLTEXT}}", " ".join(l["text"] for l in LINES)).replace("{{CFG}}", json.dumps(cfg, ensure_ascii=False, separators=(",", ":"))).replace("{{JS}}", js))
    (HERE / "index.html").write_text(html, encoding="utf-8")
    print(f"index.html: {TOTAL:.2f} s, голос: {'есть' if has_voice else 'ОЦЕНКА'}, музыка: {'есть' if has_music else 'нет'}{', ПРОБА ' + PROBE if PROBE else ''}")


if __name__ == "__main__":
    main()
