"""«Илиада» (отрывок, песнь XXII), аниме-чиби.
Собирает index.html из src/*.js, ../poem.md (раздел «Текст») и ../timings.json;
пишет ../music/events.json (время строк и событий для музыки и шумов).

Запуск: python3 build.py                         (после правки таймингов, текста или исходников)
        PROBE=cast PROBE_PAGE=0 python3 build.py     (проба: герои во всех позах)
"""

import json
import os
import re
import shutil
from pathlib import Path

HERE = Path(__file__).resolve().parent
POEM = HERE.parent
V0 = 3.2      # голос начинается после титра
OUTRO = 5.6   # финальная табличка (кадр для cover.png)
SRC = ("core.js", "chibi.js", "world.js", "fx.js", "scenes.js", "ui.js", "probe.js", "main.js")
PROBE = os.environ.get("PROBE", "")


def norm(s):
    return re.sub(r"[^а-яa-z0-9]", "", s.lower().replace("ё", "е").replace("́", ""))


def poem_lines():
    body = (POEM / "poem.md").read_text(encoding="utf-8").split("\n## Текст\n")[1].split("\n## ")[0]
    return [l.strip() for l in body.strip().splitlines() if l.strip()]


PL = poem_lines()
assert len(PL) == 36, len(PL)
T = json.loads((POEM / "timings.json").read_text(encoding="utf-8"))
LINES = T["lines"]
NL = len(LINES)
TOTAL = round(V0 + T["voiceDuration"] + OUTRO, 3)


def S(n):
    return round(LINES[n - 1]["start"] + V0, 3)


def E(n):
    return round(LINES[n - 1]["end"] + V0, 3)


def tokens(l):
    out, j = [], 0
    ws = l["words"]
    for tok in l["text"].split():
        if not norm(tok):
            out.append([tok, None, None])
            continue
        assert norm(ws[j]["text"]) == norm(tok), f"строка {l['n']}: «{tok}» ≠ {ws[j]['text']}"
        out.append([tok, ws[j]["start"], ws[j]["end"]])
        j += 1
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


WORDS = {
    "ahill1": (1, "Ахиллес"), "blizko1": (1, "близко,"),
    "groz": (2, "Грозный,"), "enyal": (2, "Эниалий,"), "shake": (2, "потрясающий"), "shlem": (2, "шлемом."),
    "yasen": (3, "Ясень"), "pleche": (3, "плече"), "koleb": (3, "колебал"),
    "strash": (4, "Страшный;"), "med": (4, "медь"), "siyan": (4, "сиянием"), "blist": (4, "блистала,"),
    "koster": (5, "костёр"), "luchi": (5, "лучи"), "solnca": (5, "солнца."),
    "trepet": (6, "трепет"), "uvidel": (6, "увидел"), "nereshil": (6, "решился"),
    "pustilsya": (7, "пустился"), "vorota": (7, "ворота."),
    "rinulsya": (8, "Ринулся"), "nogi8": (8, "ноги,"),
    "sokol": (9, "сокол"), "gorah": (9, "горах,"), "golub": (10, "голубкою"),
    "mechetsya": (11, "Мечется"), "krikom": (11, "криком"),
    "shvatit": (12, "схватить"), "rvetsya": (12, "рвётся."),
    "holma": (15, "холма,"), "smok": (15, "смоковницы,"), "vetru": (15, "ветру"),
    "doroga": (16, "дорогой."),
    "rodnik": (17, "родников"), "dva": (17, "Два"), "kluch": (18, "ключа,"), "ksanf": (18, "Ксанфа."),
    "goryach": (19, "горячей"), "parom": (20, "Паром"), "dymom": (20, "дымом"),
    "vtorogo": (21, "второго,"), "letom": (21, "летом"),
    "ldom": (22, "льдом"), "snegom": (22, "снегом"), "gradom": (22, "градом."),
    "vodoemy": (23, "водоёмы,"), "kamnem": (24, "камнем."), "odezhdy": (24, "Одежды"), "myli": (24, "мыли"),
    "zheny": (25, "Жёны"), "docheri": (25, "дочери"),
    "mirnoe": (26, "мирное"), "aheycy": (26, "ахейцы."),
    "ubegaya": (27, "убегая,"), "nagonyaya": (27, "нагоняя;"),
    "silny": (28, "Сильный"), "silneyshy": (28, "сильнейший."),
    "byk": (29, "бык"), "shkura": (29, "шкура"), "nagrada30": (30, "награда"),
    "dushu": (31, "душу"), "smiritel": (31, "смирителя,"),
    "stolb": (32, "столб"), "koni": (33, "кони,"), "nagrada33": (33, "награда"),
    "trenozhnik": (34, "треножник,"), "trizne": (34, "тризне"),
    "trizhdy": (35, "трижды"), "obezhali": (35, "обежали"),
    "gorod": (36, "Город"), "priama": (36, "Приама."), "bogi": (36, "боги"), "smotreli": (36, "смотрели."),
}


def build_ev():
    ev = {"V0": V0, "total": TOTAL}
    ev |= {f"L{i}": S(i) for i in range(1, NL + 1)}
    ev |= {f"E{i}": E(i) for i in range(1, NL + 1)}
    for k, v in WORDS.items():
        ev[k] = word_at(*v)
    # сцены (их же читает музыка)
    ev["title"] = 0.25
    ev["walk0"] = S(1) + 0.6             # Ахилл входит справа
    ev["walk1"] = ev["blizko1"] + 0.3     # остановился
    ev["spear"] = S(3) - 0.15            # вставка: копьё на плече
    ev["glow"] = S(4) - 0.1
    ev["hector"] = S(6) - 0.1            # крупно Гектор
    ev["flee"] = ev["pustilsya"] - 0.1   # побежал
    ev["dash"] = ev["rinulsya"] - 0.15   # Ахилл сорвался
    ev["panel0"] = S(9) - 0.2            # вставка сокол и голубка
    ev["panel1"] = E(12) + 0.05
    ev["side0"] = S(13) - 0.1            # проводка вдоль стены
    ev["spring0"] = S(17) - 0.15         # родники
    ev["hot"] = S(19) - 0.1
    ev["cold"] = S(21) - 0.1
    ev["flash0"] = S(23) - 0.25          # флешбэк
    ev["flash1"] = E(26) + 0.1
    ev["bars0"] = S(27) - 0.1
    ev["prize0"] = S(29) - 0.1
    ev["race0"] = S(32) - 0.15
    ev["race1"] = E(34) + 0.1
    ev["top0"] = S(35) - 0.1             # вид сверху
    ev["lap1"] = ev["trizhdy"] + 0.15
    ev["lap2"] = ev["lap1"] + 1.15
    ev["lap3"] = ev["lap2"] + 1.15
    ev["gods0"] = S(36) - 0.05
    ev["fin"] = round(E(NL) + 0.5, 3)
    assert ev["fin"] < TOTAL - 4.0, "финальный кадр слишком короткий"
    return {k: round(v, 3) for k, v in ev.items()}


def check_text():
    got = [l["text"] for l in LINES]
    assert PL == got, f"timings.json расходится с poem.md: {[(a, b) for a, b in zip(PL, got) if a != b]}"
    screen = [" ".join(t for t, _, _ in tokens(l)) for l in LINES]
    assert PL == screen, "слова на экране расходятся с poem.md"
    assert all(a["end"] <= b["start"] for a, b in zip(LINES, LINES[1:])), "таймкоды соседних строк перекрываются"


def main():
    check_text()
    ev = build_ev()
    assets = HERE / "assets"
    assets.mkdir(exist_ok=True)
    shutil.copyfile(POEM / "voice.mp3", assets / "voice.mp3")
    (POEM / "music").mkdir(exist_ok=True)
    (POEM / "music" / "events.json").write_text(json.dumps({"OUTRO": OUTRO, **ev}, indent=1, ensure_ascii=False), encoding="utf-8")
    music = POEM / "music" / "music.wav"
    has_music = music.exists()
    if has_music:
        shutil.copyfile(music, assets / "music.wav")
    lines = [{"n": l["n"], "text": l["text"], "s": S(l["n"]), "e": E(l["n"]),
              "words": [{"w": t, "s": round(s + V0, 3), "e": round(e + V0, 3)} for t, s, e in tokens(l)]} for l in LINES]
    cfg = {"v0": V0, "total": TOTAL, "ev": ev, "lines": lines, "probe": PROBE, "probePage": int(os.environ.get("PROBE_PAGE", "0"))}
    js = "\n".join((HERE / "src" / f).read_text(encoding="utf-8") for f in SRC)
    tpl = (HERE / "template.tpl").read_text(encoding="utf-8")
    ids = re.findall(r'id="([^"]+)"', tpl)
    assert len(ids) == len(set(ids)), "повторяющиеся id"
    music_tag = (f'<audio id="music" class="clip" src="assets/music.wav" data-start="0" data-duration="{TOTAL:.3f}" '
                 f'data-track-index="11" data-volume="1"></audio>') if has_music and not PROBE else ""
    voice_tag = (f'<audio id="voice" class="clip" src="assets/voice.mp3" data-start="{V0:.3f}" data-duration="{T["voiceDuration"]:.3f}" '
                 f'data-track-index="10" data-volume="1"></audio>') if not PROBE else ""
    html = (tpl.replace("{{TOTAL}}", f"{TOTAL:.3f}").replace("{{VOICE}}", voice_tag).replace("{{MUSIC}}", music_tag)
            .replace("{{ALLTEXT}}", " ".join(l["text"] for l in LINES)).replace("{{CFG}}", json.dumps(cfg, ensure_ascii=False, separators=(",", ":"))).replace("{{JS}}", js))
    (HERE / "index.html").write_text(html, encoding="utf-8")
    print(f"index.html: {TOTAL:.2f} s, музыка: {'есть' if has_music else 'нет'}{', ПРОБА ' + PROBE if PROBE else ''}")


if __name__ == "__main__":
    main()
