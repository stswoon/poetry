#!/usr/bin/env python3
"""dense3.py name t0 t1 step — плотный ряд кадров, обрезанных вокруг лисы (позиция из foxpos.cjs), лист 4 колонки."""
import glob, json, os, subprocess, sys
os.chdir(os.path.dirname(os.path.abspath(__file__)))
name, t0, t1, st = sys.argv[1], float(sys.argv[2]), float(sys.argv[3]), float(sys.argv[4])
ts = []; t = t0
while t <= t1 + 1e-6: ts.append(round(t, 3)); t += st
at = ",".join(str(x) for x in ts)
pos = json.loads(subprocess.check_output(["node", "foxpos.cjs", at]))
subprocess.run(["npx", "hyperframes@0.8.204", "snapshot", "--at", at], stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
d = sorted(glob.glob(".hyperframes/artifacts/snapshots/*/"), key=os.path.getmtime)[-1]
frames = sorted(glob.glob(d + "frame-*.png"))[: len(ts)]
os.makedirs("probe/dense", exist_ok=True)
for f in glob.glob(f"probe/dense/{name}_*.png"): os.remove(f)
for i, (f, p, t) in enumerate(zip(frames, pos, ts)):
    sx, sy, z, face = p[:4] if p else (960, 540, 1, 1)
    w = min(1800, max(420, 620 * z)); h = w * 0.6
    cx = sx - face * 40 * z; cy = sy - 20 * z
    x = int(min(max(0, cx - w / 2), 1920 - w)); y = int(min(max(0, cy - h / 2), 1080 - h))
    vf = f"crop={int(w)}:{int(h)}:{x}:{y},scale=480:288"
    subprocess.run(["ffmpeg", "-loglevel", "error", "-y", "-i", f, "-vf", vf, f"probe/dense/{name}_{i:02d}.png"])
n = len(frames); rows = (n + 3) // 4
subprocess.run(["ffmpeg", "-loglevel", "error", "-y", "-pattern_type", "glob", "-i", f"probe/dense/{name}_*.png", "-vf", f"tile=4x{rows}", f"probe/dense/{name}_sheet.png"])
print(f"probe/dense/{name}_sheet.png ({n})")
