// ---------- Техника: кремовый лист блокнота, графит с зерном, ластик, красный карандаш ----------
// Все штрихи «кипят»: точки дрожат по зерну листа BOIL (15 листов в секунду).
let PAPER = null, PAPER_PAT = null, GR_PAT = null, GR_SOFT = null, RED_PAT = null;
let BOIL = 0;     // номер листа фликбука: от него зависит дрожь линий
let AM = 1;       // общий множитель прозрачности штрихов (растворение рисунка)
let SC = 1;       // масштаб мира → экран (толщина линий задаётся в пикселях экрана)
const INK = "#2f3038";
function bakePaper() {
  const c = mk(W, H), x = c.getContext("2d");
  x.fillStyle = "#f2eee3"; x.fillRect(0, 0, W, H);
  const img = x.getImageData(0, 0, W, H), d = img.data, r = rng(7);
  for (let i = 0; i < d.length; i += 4) {
    const px = (i / 4) % W, py = Math.floor(i / 4 / W);
    const n = (r() - 0.5) * 14 + (hash2(Math.floor(px / 3), Math.floor(py / 3)) - 0.5) * 8;
    d[i] += n; d[i + 1] += n; d[i + 2] += n * 0.9;
  }
  x.putImageData(img, 0, 0);
  // волокна бумаги
  x.lineCap = "round";
  for (let k = 0; k < 900; k++) {
    const px = r() * W, py = r() * H, a = r() * TAU, l = 6 + r() * 22;
    x.strokeStyle = `rgba(${r() < 0.5 ? "120,110,90" : "255,255,250"},${0.05 + r() * 0.07})`; x.lineWidth = 0.6 + r();
    x.beginPath(); x.moveTo(px, py); x.quadraticCurveTo(px + Math.cos(a) * l * 0.5 + (r() - 0.5) * 6, py + Math.sin(a) * l * 0.5 + (r() - 0.5) * 6, px + Math.cos(a) * l, py + Math.sin(a) * l); x.stroke();
  }
  // мягкая тень к краям листа
  const v = x.createRadialGradient(W / 2, H / 2, H * 0.45, W / 2, H / 2, H * 1.15);
  v.addColorStop(0, "rgba(80,70,50,0)"); v.addColorStop(1, "rgba(80,70,50,0.16)");
  x.fillStyle = v; x.fillRect(0, 0, W, H);
  return c;
}
function bakeGrain(rgb, lo, hi, seed) {
  const c = mk(384, 384), x = c.getContext("2d"), img = x.createImageData(384, 384), d = img.data, r = rng(seed);
  for (let i = 0; i < d.length; i += 4) {
    const px = (i / 4) % 384, py = Math.floor(i / 4 / 384);
    const tooth = hash2(Math.floor(px / 2), Math.floor(py / 2));       // зерно бумаги: графит ложится на бугорки
    const a = lo + (hi - lo) * clamp(0.35 * r() + 0.65 * tooth);
    d[i] = rgb[0]; d[i + 1] = rgb[1]; d[i + 2] = rgb[2]; d[i + 3] = 255 * a;
  }
  x.putImageData(img, 0, 0);
  return c;
}
function bakeAll() {
  if (PAPER) return;
  PAPER = bakePaper();
  const g = document.getElementById("scene").getContext("2d");
  PAPER_PAT = g.createPattern(PAPER, "no-repeat");
  GR_PAT = g.createPattern(bakeGrain([44, 45, 54], 0.45, 1.0, 11), "repeat");
  GR_SOFT = g.createPattern(bakeGrain([60, 60, 70], 0.0, 0.75, 23), "repeat");
  RED_PAT = g.createPattern(bakeGrain([196, 44, 38], 0.4, 1.0, 31), "repeat");
}
// узор привязан к экрану, а не к миру: зерно не растягивается при наезде камеры
function pat(g, p) { const m = g.getTransform(); p.setTransform(m.inverse()); return p; }

// дрожь точки: своя для каждого листа фликбука
const jx = (i, k, s) => (hash2(BOIL * 3.17 + i * 1.31 + s * 7.7, k + 0.5) - 0.5);
function jitter(pts, amp, seed) {
  return pts.map((p, i) => [p[0] + jx(i, 1, seed) * amp, p[1] + jx(i, 2, seed) * amp]);
}
function tracePath(g, pts, closed) {
  g.beginPath();
  if (pts.length < 3) { g.moveTo(pts[0][0], pts[0][1]); for (let i = 1; i < pts.length; i++) g.lineTo(pts[i][0], pts[i][1]); if (closed) g.closePath(); return; }
  if (closed) {
    const n = pts.length, m0 = [(pts[n - 1][0] + pts[0][0]) / 2, (pts[n - 1][1] + pts[0][1]) / 2];
    g.moveTo(m0[0], m0[1]);
    for (let i = 0; i < n; i++) { const a = pts[i], b = pts[(i + 1) % n]; g.quadraticCurveTo(a[0], a[1], (a[0] + b[0]) / 2, (a[1] + b[1]) / 2); }
    g.closePath();
  } else {
    g.moveTo(pts[0][0], pts[0][1]);
    for (let i = 1; i < pts.length - 1; i++) { const a = pts[i], b = pts[i + 1]; g.quadraticCurveTo(a[0], a[1], (a[0] + b[0]) / 2, (a[1] + b[1]) / 2); }
    const l = pts[pts.length - 1]; g.lineTo(l[0], l[1]);
  }
}
// карандашная линия: 2 прохода со своей дрожью, графит с зерном
function pen(g, pts, o = {}) {
  if (!pts || pts.length < 2) return;
  const w = (o.w ?? 2.6) / SC, amp = (o.j ?? 1.6) / SC, seed = o.seed ?? 0, passes = o.p ?? 2;
  g.save();
  g.strokeStyle = pat(g, o.red ? RED_PAT : o.soft ? GR_SOFT : GR_PAT);
  g.globalAlpha = (o.a ?? 0.9) * AM; g.lineCap = "round"; g.lineJoin = "round";
  for (let k = 0; k < passes; k++) {
    g.lineWidth = w * (k ? 0.7 : 1);
    tracePath(g, jitter(pts, amp * (k ? 1.6 : 1), seed + k * 19), !!o.closed);
    g.stroke();
  }
  g.restore();
}
// залить фигуру бумагой (закрывает то, что позади), с той же дрожью контура
function paperFill(g, pts, seed = 0, closed = true) {
  g.save(); g.fillStyle = pat(g, PAPER_PAT); g.globalAlpha = AM;
  tracePath(g, jitter(pts, 1.6 / SC, seed), closed); g.fill(); g.restore();
}
// штриховка внутри фигуры: параллельные линии под углом, каждая дрожит
function hatch(g, pts, o = {}) {
  const ang = o.ang ?? -0.9, gap = (o.gap ?? 9) / SC, seed = o.seed ?? 0;
  let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9;
  for (const p of pts) { x0 = Math.min(x0, p[0]); y0 = Math.min(y0, p[1]); x1 = Math.max(x1, p[0]); y1 = Math.max(y1, p[1]); }
  const cx = (x0 + x1) / 2, cy = (y0 + y1) / 2, R = Math.hypot(x1 - x0, y1 - y0) / 2 + 4 / SC;
  g.save(); tracePath(g, pts, true); g.clip();
  g.strokeStyle = pat(g, o.red ? RED_PAT : GR_SOFT); g.globalAlpha = (o.a ?? 0.55) * AM; g.lineWidth = (o.w ?? 1.8) / SC; g.lineCap = "round";
  const ca = Math.cos(ang), sa = Math.sin(ang), n = Math.ceil(2 * R / gap);
  g.beginPath();
  for (let i = 0; i <= n; i++) {
    const off = -R + i * gap + jx(i, 3, seed) * gap * 0.5;
    const ex = jx(i, 4, seed) * R * 0.2;
    const px = cx - sa * off, py = cy + ca * off;
    g.moveTo(px - ca * (R + ex), py - sa * (R + ex));
    g.lineTo(px + ca * (R - ex) + jx(i, 5, seed) * 3 / SC, py + sa * (R - ex) + jx(i, 6, seed) * 3 / SC);
  }
  g.stroke(); g.restore();
}
// фигура целиком: бумага внутри, штриховка, контур
function shape(g, pts, o = {}) {
  if (o.fill !== false) paperFill(g, pts, o.seed ?? 0);
  if (o.hatch) hatch(g, pts, { ...o.hatch, seed: (o.seed ?? 0) + 3 });
  if (o.line !== false) pen(g, pts, { ...o, closed: true });
}
// ластик: стёртые блики (бумага поверх графита)
function eraser(g, pts, w, a = 0.95, seed = 0) {
  g.save(); g.strokeStyle = pat(g, PAPER_PAT); g.globalAlpha = a; g.lineWidth = w / SC; g.lineCap = "round"; g.lineJoin = "round";
  tracePath(g, jitter(pts, 1.2 / SC, seed), false); g.stroke(); g.restore();
}
// точки эллипса/круга для контуров
function ellipsePts(cx, cy, rx, ry, rot = 0, n = 18, a0 = 0, a1 = TAU) {
  const out = [], c = Math.cos(rot), s = Math.sin(rot);
  for (let i = 0; i < n; i++) {
    const a = a0 + (a1 - a0) * i / (a1 - a0 >= TAU - 1e-6 ? n : n - 1), x = Math.cos(a) * rx, y = Math.sin(a) * ry;
    out.push([cx + x * c - y * s, cy + x * s + y * c]);
  }
  return out;
}
// «капсула» вдоль отрезка a→b: рукав, штанина, шея
function capsulePts(a, b, r0, r1 = r0, n = 7) {
  const dx = b[0] - a[0], dy = b[1] - a[1], L = Math.hypot(dx, dy) || 1, nx = -dy / L, ny = dx / L, ang = Math.atan2(dy, dx);
  const out = [];
  for (let i = 0; i <= n; i++) { const a2 = ang + PI / 2 + PI * i / n; out.push([b[0] + Math.cos(a2) * r1, b[1] + Math.sin(a2) * r1]); }
  for (let i = 0; i <= n; i++) { const a2 = ang - PI / 2 + PI * i / n; out.push([a[0] + Math.cos(a2) * r0, a[1] + Math.sin(a2) * r0]); }
  return out.reverse();
}
// камера мира: центр (x, y) и масштаб s
function camera(g, x, y, s, rot = 0) {
  SC = s;
  g.setTransform(s * Math.cos(rot), s * Math.sin(rot), -s * Math.sin(rot), s * Math.cos(rot), 0, 0);
  const m = g.getTransform();
  g.setTransform(m.a, m.b, m.c, m.d, W / 2 - (m.a * x + m.c * y), H / 2 - (m.b * x + m.d * y));
}
function screen(g) { g.setTransform(1, 0, 0, 1, 0, 0); SC = 1; }
// шестилучевая звёздочка-снежинка
function starPts(cx, cy, r, rot = 0) {
  const out = [];
  for (let i = 0; i < 12; i++) { const a = rot + i * PI / 6 - PI / 2, rr = i % 2 ? r * 0.45 : r; out.push([cx + Math.cos(a) * rr, cy + Math.sin(a) * rr]); }
  return out;
}
function snowflake(g, cx, cy, r, rot, seed, a = 0.85) {
  for (let i = 0; i < 3; i++) {
    const an = rot + i * PI / 3, c = Math.cos(an) * r, s = Math.sin(an) * r;
    pen(g, [[cx - c, cy - s], [cx + c, cy + s]], { w: 2.2, a, seed: seed + i, p: 1, j: 1 });
  }
}
// искра-блик ластиком: четырёхлучевая
function glint(g, cx, cy, r, seed) {
  eraser(g, [[cx - r, cy], [cx + r, cy]], 5, 1, seed);
  eraser(g, [[cx, cy - r], [cx, cy + r]], 5, 1, seed + 1);
  pen(g, [[cx - r * 0.5, cy - r * 0.5], [cx + r * 0.5, cy + r * 0.5]], { w: 1.2, a: 0.35, seed, p: 1 });
}

// прямоугольник/многоугольник с острыми углами: рёбра делятся, углы повторяются (сглаживание их не скругляет)
function sharp(poly, n = 3) {
  const out = [];
  for (let i = 0; i < poly.length; i++) {
    const a = poly[i], b = poly[(i + 1) % poly.length];
    out.push(a, a);
    for (let k = 1; k < n; k++) out.push([lerp(a[0], b[0], k / n), lerp(a[1], b[1], k / n)]);
  }
  return out;
}

// блик графитом: четыре луча и короткие диагонали — видно на светлом льду
function sparkle(g, cx, cy, r, seed) {
  pen(g, [[cx - r, cy], [cx + r, cy]], { w: 2.2, a: 0.95, seed, p: 1, j: 0.4 });
  pen(g, [[cx, cy - r], [cx, cy + r]], { w: 2.2, a: 0.95, seed: seed + 1, p: 1, j: 0.4 });
  pen(g, [[cx - r * 0.4, cy - r * 0.4], [cx + r * 0.4, cy + r * 0.4]], { w: 1.4, a: 0.7, seed: seed + 2, p: 1, j: 0.3 });
  pen(g, [[cx - r * 0.4, cy + r * 0.4], [cx + r * 0.4, cy - r * 0.4]], { w: 1.4, a: 0.7, seed: seed + 3, p: 1, j: 0.3 });
}
