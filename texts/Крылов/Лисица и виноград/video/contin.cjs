// node contin.cjs — ищет скачки лисы между соседними кадрами (30 fps): положение, лапы, голова
const fs = require("fs"), path = require("path"), vm = require("vm");
const html = fs.readFileSync(path.join(__dirname, "index.html"), "utf8");
const cfg = html.match(/const CFG = (\{.*?\});<\/script>/)[1];
let Motion; try { Motion = require(path.join(__dirname, "../../../../utils/node_modules/motion")); } catch (e) { Motion = {}; }
const ctx = { Motion, console, Math }; vm.createContext(ctx);
const src = ["core.js", "paper.js", "fox.js", "world.js", "scenes.js"].map((f) => fs.readFileSync(path.join(__dirname, "src", f), "utf8")).join("\n");
vm.runInContext(`const CFG = ${cfg};\n${src}\ntry { initWorld(); } catch (e) {}\ninitScenes();\nthis.__st = (t) => foxAt(t); this.__cam = (t) => camAt(t);`, ctx);
const W = (st, p) => [st.x + (st.face || 1) * (st.sx || 1) * p[0], st.y + (st.sy || 1) * p[1]];
let prev = null, pv = null; const out = [];
for (let f = 0; f <= 42.8 * 30; f++) {
  const t = f / 30, st = ctx.__st(t);
  if (!st || !prev) { prev = st; continue; }
  if ((st.sx || 1) < 0.99 || (prev.sx || 1) < 0.99) { prev = st; pv = null; continue; } // разворот картонкой — задуман
  const dx = st.x - prev.x, dy = st.y - prev.y;
  const v = { dx, dy };
  const legs = ["fn", "ff", "hn", "hf"].map((k) => { const a = W(st, st.legs[k]), b = W(prev, prev.legs[k]); return Math.hypot(a[0] - b[0], a[1] - b[1]); });
  const hr = Math.abs(st.head.rot - prev.head.rot), rot = Math.abs((st.rot || 0) - (prev.rot || 0));
  const flags = [];
  if (pv && Math.sign(dx) !== Math.sign(pv.dx) && Math.abs(dx) > 6 && Math.abs(pv.dx) > 6) flags.push(`разворот хода dx ${pv.dx.toFixed(1)}→${dx.toFixed(1)}`);
  if (pv && Math.abs(dx - pv.dx) > 14) flags.push(`рывок скорости dx ${pv.dx.toFixed(1)}→${dx.toFixed(1)}`);
  if (Math.abs(dx) > 45 || Math.abs(dy) > 40) flags.push(`скачок ${dx.toFixed(0)},${dy.toFixed(0)}`);
  if (Math.max(...legs) > 70) flags.push(`лапа ${Math.max(...legs).toFixed(0)}px`);
  if (hr > 0.25) flags.push(`голова ${hr.toFixed(2)}`);
  if (rot > 0.25) flags.push(`корпус ${rot.toFixed(2)}`);
  if ((st.face || 1) !== (prev.face || 1)) flags.push("смена стороны без картонки");
  if (flags.length) out.push(`${t.toFixed(2)}: ${flags.join("; ")}`);
  prev = st; pv = v;
}
console.log(out.join("\n") || "скачков нет");
