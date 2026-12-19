"""Сборка: python3 build.py из папки video/ после генерации музыки."""
import json
import re
import shutil
import wave
from pathlib import Path

HERE = Path(__file__).resolve().parent
POEM = HERE.parent
INTRO, OUTRO = 3.20, 4.12

timing = json.loads((POEM / "timings.json").read_text(encoding="utf-8"))
lines = timing["lines"]
poem = (POEM / "poem.md").read_text(encoding="utf-8").split("## Текст\n")[1].strip().splitlines()
assert [line["text"] for line in lines] == poem and len(poem) == 8
voice = timing["voiceDuration"]
total = round(INTRO + voice + OUTRO, 4)
starts = [round(INTRO + line["start"], 4) for line in lines]
assert all(a < b for a, b in zip(starts, starts[1:]))
assert 0 <= lines[0]["start"] and lines[-1]["end"] <= voice + .02

assets = HERE / "assets"
assets.mkdir(exist_ok=True)
shutil.copyfile(POEM / "voice.mp3", assets / "voice.mp3")
music = POEM / "music/music.wav"
with wave.open(str(music), "rb") as wav:
    assert abs(wav.getnframes() / wav.getframerate() - total) < .001, "Пересчитайте музыку"
shutil.copyfile(music, assets / "music.wav")

# Текст набирается как HTML, чтобы строки можно было править в предпросмотре.
finish = round(INTRO + voice + 1.02, 4)
title = """<span class="credit">Иоганн Вольфганг Гёте</span>
        <span class="name">Горные вершины…</span>
        <span class="byline">Перевод Михаила Лермонтова · 1840</span>"""


def clip(uid, start, end, content, kind):
    track = 1 if kind == "title" else 2
    lane = "graphics" if kind == "title" else "captions"
    return (f'<div id="{uid}" class="clip {kind}" data-start="{start}" data-duration="{end-start:.4f}" '
            f'data-track-index="{track}" data-track-kind="{lane}"><span class="type">{content}</span></div>')


clips = [clip("intro", 0, starts[0] - .12, title, "title")]
for n, (start, end, line) in enumerate(zip(starts, starts[1:] + [finish - .13], poem), 1):
    clips.append(clip(f"line-{n}", start, end, line, "verse"))
clips.append(clip("outro", finish, total, title, "title"))

cues = {"start": starts, "total": total, "finish": finish,
        "words": [[round(INTRO + w["start"], 4) for w in line["words"]] for line in lines]}
js = (HERE / "src/main.js").read_text(encoding="utf-8")
html = (HERE / "template.tpl").read_text(encoding="utf-8")
for k, value in {"TOTAL": total, "INTRO": INTRO, "VOICE": voice, "CFG": json.dumps(cues),
                 "CLIPS": "\n      ".join(clips), "JS": js}.items():
    html = html.replace("{{" + k + "}}", str(value))
ids = re.findall(r'\sid="([^"]+)"', html)
assert len(set(ids)) == len(ids)
assert re.findall(r'class="clip verse"[^>]+><span class="type">([^<]+)</span>', html) == poem
(HERE / "index.html").write_text(html, encoding="utf-8")
print(f"{total:.3f} с, {round(total * 30)} кадров, {len(poem)} строк; начало строк: {starts}")
