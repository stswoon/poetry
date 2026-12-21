"""Run from video/ after generating voice, timings and music."""
import json
import re
import shutil
from html import escape
from pathlib import Path

root = Path(__file__).resolve().parent
poem = (root.parent / 'poem.md').read_text()
timings = json.loads((root.parent / 'timings.json').read_text())
lines = timings['lines']
assert [l['text'] for l in lines] == [x.strip() for x in poem.split('## Текст\n')[1].splitlines() if x.strip()]
intro = 2.8
ending = round(intro + timings['voiceDuration'], 3)
total = round(ending + 3.32, 3)
starts = [round(intro + l['start'], 3) for l in lines] + [round(ending + 0.3, 3)]
assert len(lines) == 12 and all(a < b for a, b in zip(starts, starts[1:]))
assets = root / 'assets'
assets.mkdir(exist_ok=True)
for file in ['voice.mp3', 'music/music.wav']:
    shutil.copyfile(root.parent / file, assets / Path(file).name)

def clip(id_, start, end, kind, body):
    return (f'<div id="{id_}" class="clip {kind}" data-track-index="1" data-track-kind="captions" '
            f'data-start="{start}" data-duration="{end-start:.3f}" data-beat="{id_}">{body}</div>')

cards = []
for i, line in enumerate(lines):
    cards.append(clip(f'line-{i+1}', starts[i], starts[i+1], 'verse', "<span>" + escape(line['text']) + "</span>"))

html = (root / 'template.tpl').read_text()
for key, value in dict(duration=total, intro=intro, voice=timings['voiceDuration'],
                       cues=starts, cards='\n'.join(cards)).items():
    html = html.replace('@@' + key, str(value))
ids = re.findall(r' id="([^"]+)"', html)
assert len(set(ids)) == len(ids) and '@@' not in html
(root / 'index.html').write_text(html)
