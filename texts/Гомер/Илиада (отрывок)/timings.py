"""timings.json из transcript.json (Whisper) и poem.md: слова стиха сопоставляются со словами распознавания.
Где Whisper ошибся в слове (Пелид → «пилит», «столб огибая» → «стол погибая»), время берётся из совпавших соседей.
Запуск: python3 timings.py
"""
import difflib
import json
import re
import subprocess
from pathlib import Path

HERE = Path(__file__).resolve().parent


def norm(s):
    return re.sub(r"[^а-яa-z0-9]", "", s.lower().replace("ё", "е").replace("́", ""))


body = (HERE / "poem.md").read_text(encoding="utf-8").split("\n## Текст\n")[1].split("\n## ")[0]
lines = [l.strip() for l in body.strip().splitlines() if l.strip()]
tr = json.loads((HERE / "transcript.json").read_text(encoding="utf-8"))
tw = [w for w in tr if norm(w["text"])]

pw = []  # (line, token)
for li, l in enumerate(lines):
    for tok in l.split():
        if norm(tok):
            pw.append((li, tok))

a = [norm(t) for _, t in pw]
b = [norm(w["text"]) for w in tw]
sm = difflib.SequenceMatcher(a=a, b=b, autojunk=False)
times = [None] * len(pw)
for blk in sm.get_matching_blocks():
    for k in range(blk.size):
        w = tw[blk.b + k]
        times[blk.a + k] = [w["start"], w["end"]]
# замены одинаковой длины (пилит → Пелид) — по позиции
for tag, i1, i2, j1, j2 in sm.get_opcodes():
    if tag == "replace" and i2 - i1 == j2 - j1:
        for k in range(i2 - i1):
            times[i1 + k] = [tw[j1 + k]["start"], tw[j1 + k]["end"]]
    elif tag == "replace":  # разное число слов: делим отрезок поровну
        s, e = tw[j1]["start"], tw[j2 - 1]["end"]
        n = i2 - i1
        for k in range(n):
            times[i1 + k] = [round(s + (e - s) * k / n, 3), round(s + (e - s) * (k + 1) / n, 3)]
missing = [pw[i][1] for i, t in enumerate(times) if t is None]
# пропуски — между соседями
for i, t in enumerate(times):
    if t is None:
        prev = next((times[j][1] for j in range(i - 1, -1, -1) if times[j]), 0.0)
        nxt = next((times[j][0] for j in range(i + 1, len(times)) if times[j]), prev + 0.3)
        times[i] = [prev, max(prev + 0.05, nxt)]

dur = float(subprocess.run(["ffprobe", "-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", str(HERE / "voice.mp3")],
                           capture_output=True, text=True).stdout.strip())
out = []
for li, l in enumerate(lines):
    ws = [{"text": tok, "start": round(times[i][0], 3), "end": round(times[i][1], 3)} for i, (lj, tok) in enumerate(pw) if lj == li]
    out.append({"n": li + 1, "stanza": 1, "text": l, "start": ws[0]["start"], "end": ws[-1]["end"], "words": ws})
for i in range(1, len(out)):  # монотонность
    if out[i]["start"] < out[i - 1]["end"]:
        out[i]["start"] = out[i - 1]["end"]
note = ("Слова — Whisper medium (transcript.json), сопоставлены с poem.md (timings.py). Whisper ошибся в словах, но голос верный: "
        "«пилит» = Пелид, «Энеалий» = Эниалий, «стол погибая» = «столб огибая», «влады Киприама» = «владыки Приама», «обижали» = «обежали». "
        "«назад» = «назади́»: по огибающей три слога (26,03–26,53). «и со снегом» = «иль со снегом» (контрольное распознавание куска: «или со снегом»). "
        "«когда они пришли» (оба распознавания) — по огибающей между «когда» и «пришли» один слог (90,18–90,36), это «не». Голос не перегенерирован. "
        f"Без пары в распознавании: {missing or 'нет'}.")
(HERE / "timings.json").write_text(json.dumps({"voice": "voice.mp3", "voiceDuration": round(dur, 3), "note": note, "lines": out},
                                              ensure_ascii=False, indent=1), encoding="utf-8")
print(f"{len(out)} строк, голос {dur:.2f} с, без пары: {missing}")
for l in out:
    print(f"{l['n']:2d} {l['start']:7.2f}–{l['end']:7.2f}  {l['text'][:50]}")
