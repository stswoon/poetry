"""«Зимнее утро» (Пушкин), переписка в мессенджере со стикерами.
Собирает index.html из src/*.js, ../poem.md (раздел «Текст») и ../timings.json;
пишет ../music/events.json (время строк и событий для музыки и шумов).

Запуск: python3 build.py                       (после правки таймингов, текста или исходников)
        PROBE=cast PROBE_PAGE=0 python3 build.py   (проба: герои во всех позах)
Пока нет ../timings.json, время строк оценивается по слогам (черновик для проб).
"""

import json
import os
import re
import shutil
from pathlib import Path

HERE = Path(__file__).resolve().parent
POEM = HERE.parent
V0 = 3.6      # где начинается голос (до него экран блокировки, уведомление и вход в чат)
OUTRO = 5.4   # финал после голоса: ответ красавицы и карточка с названием (кадр для cover.png)
SRC = ("core.js", "sticker.js", "people.js", "stickers.js", "ui.js", "scenes.js", "chat.js", "probe.js", "main.js")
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
assert len(PL) == 30, len(PL)


def estimate():
    t, lines = 0.2, []
    for i, l in enumerate(PL, 1):
        words = [w for w in l["text"].split() if norm(w)]
        syl = [max(1, len(re.findall(r"[аеёиоуыэюя]", w.lower()))) for w in words]
        dur = 0.2 * sum(syl) + 0.2
        ws, wt = [], t
        for w, s in zip(words, syl):
            d = dur * s / sum(syl)
            ws.append({"text": w, "start": round(wt, 3), "end": round(wt + d, 3)})
            wt += d
        lines.append({"n": i, "stanza": l["stanza"], "text": l["text"], "start": round(t, 3), "end": round(t + dur, 3), "words": ws})
        t += dur + (1.3 if i < len(PL) and PL[i]["stanza"] != l["stanza"] else 0.35)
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
    "moroz": (1, "Мороз"), "solnce": (1, "солнце;"), "dremlesh": (2, "дремлешь,"), "pora": (3, "Пора,"), "prosnis": (3, "проснись:"),
    "otkroy": (4, "Открой"), "vzory": (4, "взоры"), "avrory": (5, "Авроры,"), "zvezdoyu": (6, "Звездою"), "yavis": (6, "явись!"),
    "vechor": (7, "Вечор,"), "vyuga": (7, "вьюга"), "mgla": (8, "мгла"), "luna": (9, "Луна,"), "pyatno": (9, "пятно,"),
    "zheltela": (10, "желтела,"), "pechalnaya": (11, "печальная"), "nynche": (12, "нынче…"), "okno": (12, "окно:"),
    "nebesami": (13, "небесами"), "kovrami": (14, "коврами,"), "blestya": (15, "Блестя"), "les": (16, "лес"),
    "el": (17, "ель"), "rechka": (18, "речка"), "blestit": (18, "блестит."),
    "komnata": (19, "комната"), "yantarnym": (19, "янтарным"), "ozarena": (20, "Озарена."), "treskom": (20, "треском"),
    "treshit": (21, "Трещит"), "pech": (21, "печь."), "dumat": (22, "думать"), "lezhanki": (22, "лежанки."),
    "znaesh": (23, "знаешь:"), "sanki": (23, "санки"), "kobylku": (24, "Кобылку"), "zaprech": (24, "запречь?"),
    "skolzya": (25, "Скользя"), "snegu": (25, "снегу,"), "predadimsya": (26, "предадимся"), "konya": (27, "коня"),
    "polya": (28, "поля"), "lesa": (29, "Леса,"), "bereg": (30, "берег,"), "menya": (30, "меня."),
}


def build_ev():
    ev = {"V0": V0, "total": TOTAL}
    ev |= {f"L{i}": S(i) for i in range(1, NL + 1)}
    ev |= {f"E{i}": E(i) for i in range(1, NL + 1)}
    for k, v in WORDS.items():
        ev[k] = word_at(*v)
    ev["fin"] = round(E(NL) + 1.35, 3)
    assert ev["fin"] < TOTAL - 3.6, "финальный кадр с названием слишком короткий"
    return {k: round(v, 3) for k, v in ev.items()}


def build_sfx(ev):
    """Шумы с причиной в кадре: те же формулы времени, что в src/chat.js."""
    L = lambda n: ev[f"L{n}"]
    E = lambda n: ev[f"E{n}"]
    t_open = V0 - 0.75
    P1 = (E(6) + 0.15, L(7) - 0.45, L(12) - 0.05)
    P2 = (ev["okno"] + 0.15, max(ev["okno"] + 0.6, L(13) - 0.4), E(18) + 0.35)
    GEO = (E(24) + 0.75, max(E(24) + 1.15, L(25) - 0.35), E(30) + 0.2)
    out = [{"t": 0.45, "kind": "notify", "why": "уведомление выезжает на экран блокировки"},
           {"t": t_open - 0.35, "kind": "tap", "why": "касание уведомления"},
           {"t": t_open, "kind": "swoosh", "why": "чат раскрывается"}]
    chat = set(range(1, 7)) | {12} | set(range(19, 25))
    for n in range(1, NL + 1):
        out.append({"t": round(L(n) - 0.08, 3), "kind": "send" if n in chat else "caption", "why": f"строка {n} появляется"})
    pops = [("solnce", -0.1, "стикер солнца"), ("moroz", -0.05, "стикер «Мороз»"), ("L2", -0.05, "стикер спящей"), ("L4", -0.05, "стикер глаз"),
            ("L5", -0.05, "стикер зари"), ("L6", -0.05, "стикер звезды"), ("L12", 0.1, "стикер окна"), ("L19", -0.05, "стикер янтаря"),
            ("ozarena", -0.05, "стикер печи"), ("L22", -0.05, "стикер мысли"), ("L23", -0.05, "стикер кобылки")]
    for k, d, why in pops:
        out.append({"t": round(ev[k] + d, 3), "kind": "pop", "why": why})
    out += [{"t": round(ev["pora"] - 0.05, 3), "kind": "alarm", "dur": 0.9, "why": "будильник звенит, телефон вибрирует"},
            {"t": round(ev["yavis"], 3), "kind": "online", "why": "красавица в сети, галочки прочитано"},
            {"t": round(P1[0], 3), "kind": "send", "why": "фото «вчера» в чате"}, {"t": round(P1[1], 3), "kind": "swoosh", "why": "фото раскрывается"},
            {"t": round(P1[1] + 0.3, 3), "kind": "wind", "dur": round(P1[2] - P1[1], 3), "why": "вьюга на фото"},
            {"t": round(P1[2], 3), "kind": "swoosh", "why": "фото сворачивается"},
            {"t": round(P2[0], 3), "kind": "send", "why": "живое фото в чате"}, {"t": round(P2[1], 3), "kind": "swoosh", "why": "живое фото раскрывается"},
            {"t": round(ev["blestya"], 3), "kind": "sparkle", "why": "снег блестит"}, {"t": round(ev["rechka"], 3), "kind": "sparkle", "why": "речка блестит"},
            {"t": round(P2[2], 3), "kind": "swoosh", "why": "живое фото сворачивается"},
            {"t": round(ev["ozarena"], 3), "kind": "crackle", "dur": round(ev["L22"] - ev["ozarena"], 3), "why": "печь трещит"},
            {"t": round(ev["treshit"], 3), "kind": "crack", "why": "«ТРЕСК!»"},
            {"t": round(E(24) - 0.05, 3), "kind": "send", "why": "опрос"}, {"t": round(E(24) + 0.3, 3), "kind": "vote", "why": "голоса в опросе"},
            {"t": round(GEO[0], 3), "kind": "send", "why": "геопозиция в чате"}, {"t": round(GEO[1], 3), "kind": "swoosh", "why": "карта раскрывается"},
            {"t": round(GEO[1] + 0.3, 3), "kind": "bells", "dur": round(GEO[2] - GEO[1], 3), "why": "бубенцы и полозья: санки мчатся"},
            {"t": round(ev["polya"], 3), "kind": "pin", "why": "метка «поля»"}, {"t": round(ev["lesa"], 3), "kind": "pin", "why": "метка «леса»"},
            {"t": round(ev["bereg"], 3), "kind": "pin", "why": "метка «берег» с сердцем"},
            {"t": round(GEO[2], 3), "kind": "swoosh", "why": "карта сворачивается"},
            {"t": round(E(30) + 0.55, 3), "kind": "receive", "why": "ответ-сердце от красавицы"},
            {"t": round(ev["fin"], 3), "kind": "chime", "why": "карточка с названием"}]
    return sorted(out, key=lambda x: x["t"])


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
    (POEM / "music" / "sfx.json").write_text(json.dumps(build_sfx(ev), indent=1, ensure_ascii=False), encoding="utf-8")
    music = POEM / "music" / "music.wav"
    has_music = music.exists() and has_voice
    if has_music:
        shutil.copyfile(music, assets / "music.wav")
    lines = [{"n": l["n"], "st": PL[l["n"] - 1]["stanza"], "text": l["text"], "s": S(l["n"]), "e": E(l["n"]),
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
