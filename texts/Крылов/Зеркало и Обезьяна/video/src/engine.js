// ---------- Воксельный 3D-движок на Canvas 2D: бруски с пиксельной фактурой, перспектива, сортировка по глубине ----------
// Матрица 3×4 (аффинная): [r00 r01 r02 tx, r10 r11 r12 ty, r20 r21 r22 tz]
const MI = () => [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0];
function mm(a, b) {
  return [
    a[0] * b[0] + a[1] * b[4] + a[2] * b[8], a[0] * b[1] + a[1] * b[5] + a[2] * b[9], a[0] * b[2] + a[1] * b[6] + a[2] * b[10], a[0] * b[3] + a[1] * b[7] + a[2] * b[11] + a[3],
    a[4] * b[0] + a[5] * b[4] + a[6] * b[8], a[4] * b[1] + a[5] * b[5] + a[6] * b[9], a[4] * b[2] + a[5] * b[6] + a[6] * b[10], a[4] * b[3] + a[5] * b[7] + a[6] * b[11] + a[7],
    a[8] * b[0] + a[9] * b[4] + a[10] * b[8], a[8] * b[1] + a[9] * b[5] + a[10] * b[9], a[8] * b[2] + a[9] * b[6] + a[10] * b[10], a[8] * b[3] + a[9] * b[7] + a[10] * b[11] + a[11],
  ];
}
const MT = (x, y, z) => [1, 0, 0, x, 0, 1, 0, y, 0, 0, 1, z];
const MX_ = (a) => { const c = Math.cos(a), s = Math.sin(a); return [1, 0, 0, 0, 0, c, -s, 0, 0, s, c, 0]; };
const MY_ = (a) => { const c = Math.cos(a), s = Math.sin(a); return [c, 0, s, 0, 0, 1, 0, 0, -s, 0, c, 0]; };
const MZ_ = (a) => { const c = Math.cos(a), s = Math.sin(a); return [c, -s, 0, 0, s, c, 0, 0, 0, 0, 1, 0]; };
const MS = (k) => [k, 0, 0, 0, 0, k, 0, 0, 0, 0, k, 0];
const chain = (...ms) => ms.reduce((a, b) => mm(a, b));
const ap = (m, p) => [m[0] * p[0] + m[1] * p[1] + m[2] * p[2] + m[3], m[4] * p[0] + m[5] * p[1] + m[6] * p[2] + m[7], m[8] * p[0] + m[9] * p[1] + m[10] * p[2] + m[11]];
const av = (m, p) => [m[0] * p[0] + m[1] * p[1] + m[2] * p[2], m[4] * p[0] + m[5] * p[1] + m[6] * p[2], m[8] * p[0] + m[9] * p[1] + m[10] * p[2]];
const vsub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const vdot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const vcross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const vnorm = (a) => { const l = Math.hypot(a[0], a[1], a[2]) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };
const vlen = (a) => Math.hypot(a[0], a[1], a[2]);
// отражение в плоскости зеркала z = zm
const MREF = (zm) => [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, -1, 2 * zm];

// ---------- Камера ----------
const CAM = { eye: [0, 3, 10], tgt: [0, 1, 0], f: 1150, roll: 0, fwd: null, right: null, up: null, cx: W / 2, cy: H / 2 };
function setCam(eye, tgt, f, roll = 0) {
  CAM.eye = eye; CAM.tgt = tgt; CAM.f = f; CAM.roll = roll;
  const fwd = vnorm(vsub(tgt, eye));
  let right = vnorm(vcross(fwd, [0, 1, 0]));
  let up = vcross(right, fwd);
  if (roll) { const c = Math.cos(roll), s = Math.sin(roll); const r2 = right.map((v, i) => v * c + up[i] * s), u2 = up.map((v, i) => v * c - right[i] * s); right = r2; up = u2; }
  CAM.fwd = fwd; CAM.right = right; CAM.up = up;
}
function proj(p) {
  const d = vsub(p, CAM.eye), z = vdot(d, CAM.fwd);
  return [CAM.cx + CAM.f * vdot(d, CAM.right) / z, CAM.cy - CAM.f * vdot(d, CAM.up) / z, z];
}
const LIGHT = vnorm([-0.45, 1, 0.55]);
let FOG = [185, 228, 250], FOG_NEAR = 26, FOG_FAR = 80, FOG_MAX = 0.55;

// ---------- Цвет ----------
const RGB = {};
function rgbOf(c) { let r = RGB[c]; if (!r) { const h = c.replace("#", ""); r = RGB[c] = [parseInt(h.slice(0, 2), 16), parseInt(h.slice(2, 4), 16), parseInt(h.slice(4, 6), 16)]; } return r; }
function shadeStr(base, n, jit, depth, tint) {
  const lam = Math.max(0, vdot(n, LIGHT));
  const f = (0.5 + 0.56 * lam + (n[1] > 0.6 ? 0.04 : 0)) * (1 + jit);
  let r = base[0] * f, g2 = base[1] * f, b = base[2] * f;
  if (tint) { r = r * 0.8 + tint[0] * 0.2; g2 = g2 * 0.8 + tint[1] * 0.2; b = b * 0.8 + tint[2] * 0.2; }
  const fo = FOG_MAX * clamp((depth - FOG_NEAR) / (FOG_FAR - FOG_NEAR));
  if (fo > 0) { r = lerp(r, FOG[0], fo); g2 = lerp(g2, FOG[1], fo); b = lerp(b, FOG[2], fo); }
  return `rgb(${Math.min(255, r) | 0},${Math.min(255, g2) | 0},${Math.min(255, b) | 0})`;
}

// ---------- Брусок ----------
// грани: нормаль и углы TL TR BR BL (как видно снаружи)
const FACES = [
  ["f", [0, 0, 1], [[-1, 1, 1], [1, 1, 1], [1, -1, 1], [-1, -1, 1]]],
  ["b", [0, 0, -1], [[1, 1, -1], [-1, 1, -1], [-1, -1, -1], [1, -1, -1]]],
  ["r", [1, 0, 0], [[1, 1, 1], [1, 1, -1], [1, -1, -1], [1, -1, 1]]],
  ["l", [-1, 0, 0], [[-1, 1, -1], [-1, 1, 1], [-1, -1, 1], [-1, -1, -1]]],
  ["t", [0, 1, 0], [[-1, 1, -1], [1, 1, -1], [1, 1, 1], [-1, 1, 1]]],
  ["d", [0, -1, 0], [[-1, -1, 1], [1, -1, 1], [1, -1, -1], [-1, -1, -1]]],
];
// L — список, M — матрица родителя, c — центр в его координатах, s — размеры, col — цвет, o — опции:
//   n (дробление граней), div {грань: n}, tex {грань: fn(i,j,n)→цвет|null}, cols {грань: цвет}, skip [грани], jit, seed, img {грань: canvas}
function box(L, M, c, s, col, o = {}) {
  const Mc = mm(M, MT(c[0], c[1], c[2]));
  L.push({ M: Mc, h: [s[0] / 2, s[1] / 2, s[2] / 2], col, o, c: ap(Mc, [0, 0, 0]) });
}
let TINT = null;
function drawFace(g, P, n, nm, bx, depth, cellN) {
  const o = bx.o, tex = o.tex && o.tex[nm], img = o.img && o.img[nm];
  const col = (o.cols && o.cols[nm]) || bx.col;
  const jitA = o.jit ?? 0.07, seed = o.seed ?? 0;
  // основа грани (закрывает швы между клетками)
  g.beginPath(); g.moveTo(P[0][0], P[0][1]); g.lineTo(P[1][0], P[1][1]); g.lineTo(P[2][0], P[2][1]); g.lineTo(P[3][0], P[3][1]); g.closePath();
  const baseCol = tex ? (tex.rows ? tex.pal[tex.rows[0][0]] : tex(0, 0, cellN)) || col : col;
  g.fillStyle = shadeStr(rgbOf(baseCol), n, 0, depth, TINT); g.fill();
  g.strokeStyle = g.fillStyle; g.lineWidth = 1; g.stroke();
  if (img) { // картинка на грани (аффинно по трём углам)
    const iw = img.width, ih = img.height;
    g.save(); g.clip();
    g.setTransform((P[1][0] - P[0][0]) / iw, (P[1][1] - P[0][1]) / iw, (P[3][0] - P[0][0]) / ih, (P[3][1] - P[0][1]) / ih, P[0][0], P[0][1]);
    const lam = Math.max(0, vdot(n, LIGHT)); g.globalAlpha = 1; g.drawImage(img, 0, 0);
    g.setTransform(1, 0, 0, 1, 0, 0);
    if (lam < 0.7) { g.fillStyle = `rgba(0,0,0,${(0.7 - lam) * 0.5})`; g.fillRect(0, 0, W, H); }
    g.restore();
    return;
  }
  if (cellN <= 1 && !tex) return;
  let nx = cellN, ny = cellN, getC = tex ? (i, j) => tex(i, j, cellN) : null;
  if (tex && tex.rows) { nx = tex.rows[0].length; ny = tex.rows.length; getC = (i, j) => tex.pal[tex.rows[j][i]] || null; }
  const ax = P[0][0], ay = P[0][1], bxp = P[1][0] - ax, byp = P[1][1] - ay, dx = P[3][0] - ax, dy = P[3][1] - ay;
  const ex = P[2][0] - P[1][0] - P[3][0] + ax, ey = P[2][1] - P[1][1] - P[3][1] + ay; // билинейная поправка
  const pt = (u, v) => [ax + bxp * u + dx * v + ex * u * v, ay + byp * u + dy * v + ey * u * v];
  const base = rgbOf(col);
  for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) {
    const cc = getC ? getC(i, j) : null;
    if (getC && !cc) continue;
    const bc = cc ? rgbOf(cc) : base;
    const jit = (hash3(i + seed * 7, j + seed * 13, nm.charCodeAt(0)) - 0.5) * 2 * jitA;
    if (!cc && Math.abs(jit) < jitA * 0.35) continue; // без заметной разницы — основа уже есть
    const a = pt(i / nx, j / ny), b = pt((i + 1) / nx, j / ny), c2 = pt((i + 1) / nx, (j + 1) / ny), d = pt(i / nx, (j + 1) / ny);
    g.beginPath(); g.moveTo(a[0], a[1]); g.lineTo(b[0], b[1]); g.lineTo(c2[0], c2[1]); g.lineTo(d[0], d[1]); g.closePath();
    g.fillStyle = shadeStr(bc, n, jit, depth, TINT); g.fill();
    g.strokeStyle = g.fillStyle; g.lineWidth = 0.6; g.stroke();
  }
}
function drawBox(g, bx) {
  const M = bx.M, h = bx.h, E = CAM.eye;
  for (const [nm, n0, cs] of FACES) {
    if (bx.o.skip && bx.o.skip.includes(nm)) continue;
    const n = vnorm(av(M, n0));
    const fc = ap(M, [n0[0] * h[0], n0[1] * h[1], n0[2] * h[2]]);
    if (vdot(n, vsub(E, fc)) <= 0) continue;
    const P = cs.map((k) => proj(ap(M, [k[0] * h[0], k[1] * h[1], k[2] * h[2]])));
    if (P.some((p) => p[2] < 0.15)) continue;
    const depth = vlen(vsub(fc, E));
    let cellN = (bx.o.div && bx.o.div[nm]) || bx.o.n || 3;
    if (!(bx.o.tex && bx.o.tex[nm])) { // меньше клеток вдали и на мелких гранях
      const area = Math.abs((P[1][0] - P[0][0]) * (P[3][1] - P[0][1]) - (P[1][1] - P[0][1]) * (P[3][0] - P[0][0]));
      if (area < 900) cellN = 1; else if (area < 4000) cellN = Math.min(cellN, 2);
    }
    drawFace(g, P, n, nm, bx, depth, cellN);
  }
}
// объект = список брусков + точка для сортировки; рисуем дальние объекты раньше, внутри — дальние бруски раньше
function drawObjects(g, objs) {
  const E = CAM.eye;
  const list = objs.filter((o) => o && o.boxes.length).map((o) => ({ o, d: o.at ? vlen(vsub(o.at, E)) : 0 }));
  list.sort((a, b) => b.d - a.d);
  for (const { o } of list) {
    if (o.draw) { o.draw(g); continue; }
    const bs = o.boxes.map((b) => ({ b, d: vlen(vsub(b.c, E)) + (b.o.bias || 0) }));
    bs.sort((a, b) => b.d - a.d);
    for (const { b } of bs) drawBox(g, b);
  }
}
const OBJ = (boxes, at) => ({ boxes, at });

// ---------- Земля из вокселей ----------
// vox: Map "x,y,z" → тип; грани между соседними кубиками не рисуем
function terrainBoxes(vox, tex) {
  const out = [];
  const nb = { f: [0, 0, 1], b: [0, 0, -1], r: [1, 0, 0], l: [-1, 0, 0], t: [0, 1, 0], d: [0, -1, 0] };
  for (const [k, ty] of vox) {
    const [x, y, z] = k.split(",").map(Number);
    const skip = Object.keys(nb).filter((f) => vox.has(`${x + nb[f][0]},${y + nb[f][1]},${z + nb[f][2]}`));
    if (skip.length === 6) continue;
    skip.push("d");
    const T = tex[ty];
    box(out, MI(), [x + 0.5, y + 0.5, z + 0.5], [1, 1, 1], T.col, { n: 4, tex: T.tex, skip, seed: (x * 31 + z * 17 + y * 5) & 1023, jit: T.jit ?? 0.08 });
  }
  return out;
}
// землю рисуем гранями, отсортированными по глубине (кубики одинаковые, так точнее)
function drawTerrain(g, boxes) {
  const E = CAM.eye;
  const bs = boxes.map((b) => ({ b, d: vlen(vsub(b.c, E)) }));
  bs.sort((a, b) => b.d - a.d);
  for (const { b } of bs) drawBox(g, b);
}
// тень на земле (прямоугольник, сжимается в прыжке)
function groundShadow(g, x, z, sx, sz, a, y = 0.02) {
  const p = [[x - sx, y, z - sz], [x + sx, y, z - sz], [x + sx, y, z + sz], [x - sx, y, z + sz]].map(proj);
  if (p.some((q) => q[2] < 0.2)) return;
  g.fillStyle = `rgba(20,45,10,${a})`; g.beginPath(); p.forEach((q, i) => (i ? g.lineTo(q[0], q[1]) : g.moveTo(q[0], q[1]))); g.closePath(); g.fill();
}
// точка мира → экран и масштаб (для значков над головами)
function screenAt(p) { const q = proj(p); return { x: q[0], y: q[1], k: CAM.f / q[2], ok: q[2] > 0.3 }; }
