// ---------- Лиса из бумажных кусков на шарнирах ----------
// Оси лисы: начало — центр туловища, смотрит вправо (+x), y вниз. Разворот задаёт face (±1) и масштаб sx (переворот
// карточки). Цели лап — в неповёрнутых осях лисы; ближние лапы рисуются поверх туловища, дальние — под ним, порядок
// зависит только от разворота тела, а не от головы.
const GROUND = 890;
const FOX = { body: "#e8742a", far: "#bf5a1e", cream: "#fff4e2", dark: "#3a2414", eye: "#2a1a10", pink: "#e86a7a" };
const LEG = { u: 50, l: 48 };
const ROOT = { f: [60, 8], h: [-58, 4] };
const FARD = [-12, -6];
const STAND_H = 104, STAND_Y = GROUND - STAND_H;
const rotP = (p, a) => [p[0] * Math.cos(a) - p[1] * Math.sin(a), p[0] * Math.sin(a) + p[1] * Math.cos(a)];
function ik2(ax, ay, bx, by, L1, L2, bend) {
  let dx = bx - ax, dy = by - ay, d = Math.hypot(dx, dy);
  const dmax = L1 + L2 - 0.6, dmin = Math.abs(L1 - L2) + 2;
  if (d > dmax) { bx = ax + dx / d * dmax; by = ay + dy / d * dmax; d = dmax; }
  if (d < dmin) d = dmin;
  const base = Math.atan2(by - ay, bx - ax);
  const a1 = Math.acos(clamp((L1 * L1 + d * d - L2 * L2) / (2 * L1 * d), -1, 1));
  return { jx: ax + Math.cos(base + bend * a1) * L1, jy: ay + Math.sin(base + bend * a1) * L1, bx, by };
}
function foxLeg(g, root, tgt, bend, far, hind, id) {
  const k = ik2(root[0], root[1], tgt[0], tgt[1], LEG.u, LEG.l, bend);
  const col = far ? FOX.far : FOX.body;
  const w0 = hind ? 34 : 26, w1 = hind ? 20 : 19;
  // нижнее звено и «носок»
  const lx = lerp(k.jx, k.bx, 0.58), ly = lerp(k.jy, k.by, 0.58);
  piece(g, capPts(k.jx, k.jy, k.bx, k.by, w1, 15, id + 1), col, { sh: 0.7 });
  piece(g, capPts(lx, ly, k.bx, k.by, 15.5, 15, id + 2), FOX.dark, { sh: 0, edge: false });
  // лапка-подушечка (носок вперёд)
  piece(g, ellPts(k.bx + 7, k.by + 3, 13, 7.5, id + 3, 18), FOX.dark, { sh: 0.5, edge: false });
  // верхнее звено поверх
  piece(g, capPts(root[0], root[1], k.jx, k.jy, w0, w1, id + 4), col, { sh: 0.8 });
  if (!far) brad(g, k.jx, k.jy, 3.6);
}
function foxTail(g, base, ang, curl, id, maxY = 1e9) {
  const n = 14, L = 158;
  const wid = (s) => 9 + 27 * Math.sin(PI * Math.min(1, s * 1.08)) * (s < 0.9 ? 1 : 1 - (s - 0.9) * 4);
  const chain = (cu) => { const c = []; let x = base[0], y = base[1], a = ang; for (let i = 0; i <= n; i++) { c.push([x, y, a]); a += cu / n; x += Math.cos(a) * L / n; y += Math.sin(a) * L / n; } return c; };
  const low = (c) => Math.max(...c.map(([px, py], i) => py + wid(i / n) * 0.8));
  // хвост не уходит под землю: подгибаем кончик вверх
  let c = chain(curl);
  if (low(c) > maxY) {   // плавно: наименьший изгиб, при котором хвост выше земли (без скачков между кадрами)
    let a = curl, b = curl + 3.2;
    for (let k = 0; k < 16; k++) { const m = (a + b) / 2; if (low(chain(m)) > maxY) a = m; else b = m; }
    c = chain(b);
  }
  const side = (s0, s1) => {
    const L1 = [], R1 = [];
    for (let i = 0; i <= n; i++) {
      const s = i / n; if (s < s0 - 1e-6 || s > s1 + 1e-6) continue;
      const [px, py, pa] = c[i], w = Math.max(2, wid(s));
      L1.push([px + Math.cos(pa - PI / 2) * w, py + Math.sin(pa - PI / 2) * w]);
      R1.push([px + Math.cos(pa + PI / 2) * w, py + Math.sin(pa + PI / 2) * w]);
    }
    const tip = c[n];
    if (s1 >= 1) L1.push([tip[0] + Math.cos(tip[2]) * 8, tip[1] + Math.sin(tip[2]) * 8]);
    return L1.concat(R1.reverse());
  };
  piece(g, side(0, 1).map((p, i) => [p[0] + 0.9 * (hash(id + i) - 0.5), p[1] + 0.9 * (hash(id * 3 + i) - 0.5)]), FOX.body, { sh: 0.9 });
  piece(g, side(0.71, 1), FOX.cream, { sh: 0.35 });
}
function star4(g, x, y, r, col) {
  g.fillStyle = col; g.beginPath();
  for (let i = 0; i < 8; i++) { const a = (i / 8) * TAU - PI / 2, rr = i % 2 ? r * 0.32 : r; g.lineTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr); }
  g.closePath(); g.fill();
}
function foxEye(g, h) {
  const ex = 22, ey = -10;
  const m = h.eye;
  if (m === "big") {
    piece(g, ellPts(ex + 1, ey - 1, 14, 16, 51, 22), "#ffffff", { sh: 0.3, edge: false });
    piece(g, ellPts(ex + 3, ey, 9.5, 11, 52, 18), FOX.eye, { sh: 0, edge: false });
    star4(g, ex + 6, ey - 4, 7 * (h.spark || 1), "#ffe27a");
    star4(g, ex - 1, ey + 5, 3.5, "#ffffff");
  } else if (m === "closed") {
    g.strokeStyle = FOX.eye; g.lineWidth = 3.2; g.beginPath(); g.arc(ex, ey - 2, 7, 0.15 * PI, 0.85 * PI); g.stroke();
  } else if (m === "squint") {
    g.strokeStyle = FOX.eye; g.lineWidth = 3.6; g.beginPath(); g.moveTo(ex - 8, ey - 7); g.lineTo(ex + 4, ey); g.lineTo(ex - 8, ey + 5); g.stroke();
  } else {
    g.fillStyle = FOX.eye; g.beginPath(); g.ellipse(ex, ey, 6, 8, 0, 0, TAU); g.fill();
    g.fillStyle = "#fff"; g.beginPath(); g.arc(ex + 2, ey - 3, 2.3, 0, TAU); g.fill();
    if (m === "half") { g.fillStyle = FOX.body; g.beginPath(); g.ellipse(ex, ey - 5, 9, 6.5, 0, 0, TAU); g.fill(); g.strokeStyle = FOX.eye; g.lineWidth = 2.2; g.beginPath(); g.moveTo(ex - 8, ey - 0.5); g.lineTo(ex + 8, ey - 0.5); g.stroke(); }
  }
  if (h.brow) { g.strokeStyle = FOX.eye; g.lineWidth = 3.4; g.beginPath(); g.moveTo(ex - 9, ey - 17 + h.brow * 3); g.lineTo(ex + 8, ey - 13 - h.brow * 2); g.stroke(); }
}
function foxHead(g, hx, hy, h) {
  g.save(); g.translate(hx, hy); g.scale(h.look || 1, 1); g.rotate(h.rot);
  // дальнее ухо
  piece(g, polyPts([[6, -26], [20, -76], [34, -24]], 61, 14, 1.2), FOX.far, { sh: 0.6 });
  piece(g, ellPts(0, 0, 37, 35, 62, 30), FOX.body, { sh: 0.9 });
  // нижняя челюсть
  const mo = clamp(h.mouth || 0), ja = mo * 0.5;
  const J = (p) => { const q = rotP([p[0] - 20, p[1] - 10], ja); return [q[0] + 20, q[1] + 10]; };
  if (mo > 0.02) {
    piece(g, [[20, 8], [78, 4], J([74, 9]), J([26, 20])], "#5a1c1c", { sh: 0, edge: false, tex: false });
    g.fillStyle = "#ffffff";
    for (const tx of [44, 58, 70]) { g.beginPath(); g.moveTo(tx - 4, 6.2 - (tx - 20) * 0.06); g.lineTo(tx + 4, 5.6 - (tx - 20) * 0.06); g.lineTo(tx, 12 - (tx - 20) * 0.06); g.closePath(); g.fill(); }
    if (h.tongue) { const t1 = J([58, 14]); piece(g, ellPts(t1[0] + 6, t1[1] + 10, 11, 16, 64, 16), FOX.pink, { sh: 0.3, edge: false }); }
  }
  piece(g, polyPts([J([20, 8]), J([74, 9]), J([66, 17]), J([24, 21])], 63, 12, 0.8), FOX.cream, { sh: 0.4 });
  // морда
  piece(g, polyPts([[14, -24], [84, -3], [80, 6], [18, 9]], 65, 14, 1.0), FOX.body, { sh: 0.6 });
  piece(g, polyPts([[6, 2], [80, 5], [70, 12], [24, 18], [8, 12]], 66, 14, 0.9), FOX.cream, { sh: 0.25 });
  if (h.teeth && mo < 0.05) { g.fillStyle = "#fff"; for (const tx of [48, 60]) { g.beginPath(); g.moveTo(tx - 4, 8); g.lineTo(tx + 4, 7.4); g.lineTo(tx, 14); g.closePath(); g.fill(); } }
  // нос
  piece(g, ellPts(83, 0, 8, 7, 67, 14), FOX.eye, { sh: 0.3, edge: false });
  g.fillStyle = "rgba(255,255,255,0.6)"; g.beginPath(); g.arc(81, -2.5, 2.2, 0, TAU); g.fill();
  // рот
  if (h.sour) {
    g.fillStyle = FOX.eye; g.beginPath(); g.ellipse(72, 13, 3.5 + h.sour * 1.5, 4 + h.sour * 2, 0, 0, TAU); g.fill();
    g.strokeStyle = "rgba(58,36,20,0.75)"; g.lineWidth = 2;
    for (let i = 0; i < 3; i++) { g.beginPath(); g.moveTo(40 + i * 9, -9 + i * 2); g.quadraticCurveTo(43 + i * 9, -4 + i * 2, 40 + i * 9, 1 + i * 2); g.stroke(); }
  } else if (mo <= 0.02) {
    g.strokeStyle = FOX.eye; g.lineWidth = 2.6; g.beginPath(); g.moveTo(52, 12); g.quadraticCurveTo(60, 16 + (h.smile || 0) * 4, 68, 10); g.stroke();
  }
  foxEye(g, h);
  // ближнее ухо
  piece(g, polyPts([[-16, -24], [-6, -78], [14, -30]], 68, 14, 1.2), FOX.body, { sh: 0.7 });
  piece(g, polyPts([[-9, -32], [-5, -66], [6, -34]], 69, 12, 0.8), FOX.dark, { sh: 0, edge: false });
  g.restore();
}
function foxShadow(g, st) {
  const lift = Math.max(0, ((st.groundY || GROUND) - STAND_H - st.y) / 260);
  const w = (110 + (st.lie ? 50 : 0)) / (1 + lift);
  g.fillStyle = `rgba(59,34,8,${0.2 / (1 + lift)})`;
  g.beginPath(); g.ellipse(st.x + (st.face || 1) * 6, (st.groundY || GROUND) + 4, w, 13 / (1 + lift), 0, 0, TAU); g.fill();
}
function foxDraw(g, st) {
  g.save(); g.translate(st.x, st.y); g.scale((st.face || 1) * (st.sx || 1), st.sy || 1);
  const R = (p) => rotP(p, st.rot || 0);
  const fN = R(ROOT.f), fF = R([ROOT.f[0] + FARD[0], ROOT.f[1] + FARD[1]]);
  const hN = R(ROOT.h), hF = R([ROOT.h[0] + FARD[0], ROOT.h[1] + FARD[1]]);
  const L = st.legs;
  foxLeg(g, hF, L.hf, -1, true, true, 110);
  foxLeg(g, fF, L.ff, 1, true, false, 120);
  foxTail(g, R([-92, -8]), (st.rot || 0) + st.tail.a, st.tail.curl, 130, ((st.groundY || GROUND) - st.y) / (st.sy || 1) - 6);
  g.save(); g.rotate(st.rot || 0);
  piece(g, ellPts(0, 0, 100, 42, 140, 40, 0.012), FOX.body, { sh: 1 });
  piece(g, polyPts([[6, 18], [44, 34], [84, 26], [98, 8], [70, 22], [36, 28]], 141, 12, 1), FOX.cream, { sh: 0.3 });
  g.restore();
  if (st.haunch) { const hp = R([-50, 6]); piece(g, ellPts(hp[0], hp[1], 44, 38, 142, 26), FOX.body, { sh: 0.8 }); }
  foxLeg(g, hN, L.hn, -1, false, true, 150);
  foxLeg(g, fN, L.fn, 1, false, false, 160);
  const nk = R([84, -18]), hd = rotP([30, -16], st.head.rot);
  foxHead(g, nk[0] + hd[0] * (st.head.look || 1), nk[1] + hd[1], st.head);
  g.restore();
}
// ---------- Позы ----------
function foxBase(x, y, face) {
  return { x, y, face, rot: 0, sx: 1, sy: 1, legs: {}, head: { rot: 0.08, mouth: 0, eye: "open", look: 1 }, tail: { a: PI - 0.25, curl: -0.9 } };
}
const gyOf = (st) => (st.groundY || GROUND) - st.y - 10;
// стоит на четырёх лапах; o.crouch — присел (0…1), o.up — смотрит вверх (0…1)
function poseStand(x, face, t, o = {}) {
  const k = o.crouch || 0, gr = o.ground || GROUND;
  const st = foxBase(x, gr - STAND_H + 24 * k + 1.2 * Math.sin(t * TAU * 0.9), face);
  st.groundY = gr;
  st.rot = -0.04 + 0.1 * k;
  const gy = gyOf(st);
  st.legs = { fn: [ROOT.f[0] + 10 - 6 * k, gy], ff: [ROOT.f[0] - 6 - 4 * k, gy], hn: [ROOT.h[0] + 4 + 8 * k, gy], hf: [ROOT.h[0] - 12 + 6 * k, gy] };
  const up = o.up || 0;
  st.head.rot = lerp(0.1, -1.05, up) + 0.03 * Math.sin(t * TAU * 0.7);
  st.tail.a = PI - 0.35 + 0.18 * Math.sin(t * TAU * (o.wag || 1.1));
  return st;
}
// бег галопом: фаза растёт с пройденным путём, лапа на земле едет назад
function poseRun(x, face, dist, t) {
  const A = 38, stride = TAU * A, th = (dist / stride) * TAU;
  const st = foxBase(x, STAND_Y + 6 - 10 * Math.abs(Math.sin(th)), face);
  st.rot = 0.05 * Math.sin(th + 0.6);
  const gy = gyOf(st), lift = 30;
  const P = (rx, ph) => [rx + A * Math.cos(th + ph), gy - lift * Math.max(0, -Math.sin(th + ph))];
  st.legs = { fn: P(ROOT.f[0] + 10, 0), ff: P(ROOT.f[0] - 4, 0.55), hn: P(ROOT.h[0] + 4, PI), hf: P(ROOT.h[0] - 10, PI + 0.55) };
  st.head.rot = 0.12 + 0.05 * Math.sin(th);
  st.tail.a = PI - 0.05 + 0.1 * Math.sin(th); st.tail.curl = -0.5;
  return st;
}
// шаг рысью (диагональные пары вместе)
function poseWalk(x, face, dist, t, o = {}) {
  const A = 24, stride = TAU * A, th = (dist / stride) * TAU;
  const st = foxBase(x, STAND_Y - 2 * Math.abs(Math.sin(th)), face);
  const gy = gyOf(st), lift = 18;
  const P = (rx, ph) => [rx + A * Math.cos(th + ph), gy - lift * Math.max(0, -Math.sin(th + ph))];
  st.legs = { fn: P(ROOT.f[0] + 8, 0), hf: P(ROOT.h[0] - 10, 0), ff: P(ROOT.f[0] - 4, PI), hn: P(ROOT.h[0] + 4, PI) };
  st.head.rot = o.headRot !== undefined ? o.headRot : 0.08;
  st.tail.a = o.tailA !== undefined ? o.tailA : PI - 0.35; st.tail.curl = o.curl !== undefined ? o.curl : -0.9;
  return st;
}
// полёт в прыжке: u 0…1 от отрыва до касания; тело по траектории задаёт сцена
function poseAir(x, y, face, u, o = {}) {
  const st = foxBase(x, y, face);
  const d = ease(inv(0.42, 0.95, u));
  st.rot = lerp(o.rot0 !== undefined ? o.rot0 : -0.62, o.rot1 !== undefined ? o.rot1 : 0.3, ease(inv(0.15, 0.95, u)));
  const B = (p) => rotP(p, st.rot);
  const mix = (a, b) => [lerp(a[0], b[0], d), lerp(a[1], b[1], d)];
  st.legs = {
    fn: B(mix([166, 34], [118, 96])), ff: B(mix([152, 20], [104, 88])),
    hn: B(mix([-166, 56], [-86, 84])), hf: B(mix([-150, 72], [-74, 80])),
  };
  const gy = (o.ground || GROUND) - y - 10;
  for (const k in st.legs) if (st.legs[k][1] > gy) st.legs[k][1] = gy;
  st.head.rot = st.rot + (o.look !== undefined ? o.look : -0.3);
  st.head.mouth = o.mouth || 0;
  st.head.eye = o.eye || "open";
  st.tail.a = PI + 0.12; st.tail.curl = -0.25;
  return st;
}
// кувырок при падении: тело крутится, лапы врастопырку
function poseTumble(x, y, face, a) {
  const st = foxBase(x, y, face);
  st.rot = a;
  const B = (p) => rotP(p, st.rot);
  st.legs = { fn: B([140, 60]), ff: B([120, 76]), hn: B([-140, 66]), hf: B([-118, 82]) };
  st.head.rot = a + 0.4; st.head.eye = "squint"; st.head.mouth = 0.5;
  st.tail.a = PI + 0.5; st.tail.curl = 0.4;
  return st;
}
// лежит пластом и пыхтит
function poseLie(x, face, t) {
  const st = foxBase(x, GROUND - 34, face);
  st.lie = true; st.rot = 0.02;
  st.sy = 1 + 0.035 * Math.sin(t * TAU * 2.4);
  const gy = gyOf(st);
  st.legs = { fn: [168, gy], ff: [200, gy - 8], hn: [-172, gy], hf: [-202, gy - 8] };
  st.head = { rot: 0.32, mouth: 0.55, tongue: true, eye: "half", look: 1 };
  st.tail = { a: PI - 0.06, curl: 0.1 };
  return st;
}
// сидит, нос кверху
function poseSit(x, face, t, o = {}) {
  const st = foxBase(x, GROUND - 62 + 1.2 * Math.sin(t * TAU * 0.8), face);
  st.rot = -0.56; st.haunch = true;
  const gy = gyOf(st);
  st.legs = { fn: [72, gy], ff: [56, gy], hn: [-4, gy], hf: [24, gy] };
  st.head.rot = o.headRot !== undefined ? o.headRot : -0.42;
  st.head.eye = o.eye || "closed";
  st.tail = { a: PI + 0.95, curl: 0.5 };   // хвост сам загнут вверх: без подгонки под землю, переход плавный
  return st;
}
// смешивание двух поз (одинаковая структура)
function poseMix(a, b, u) {
  if (u <= 0) return a; if (u >= 1) return b;
  const L = (p, q) => [lerp(p[0], q[0], u), lerp(p[1], q[1], u)];
  const o = Object.assign({}, u < 0.5 ? a : b);
  o.x = lerp(a.x, b.x, u); o.y = lerp(a.y, b.y, u); o.rot = lerp(a.rot, b.rot, u); o.sy = lerp(a.sy || 1, b.sy || 1, u);
  o.legs = { fn: L(a.legs.fn, b.legs.fn), ff: L(a.legs.ff, b.legs.ff), hn: L(a.legs.hn, b.legs.hn), hf: L(a.legs.hf, b.legs.hf) };
  o.head = Object.assign({}, u < 0.5 ? a.head : b.head, { rot: lerp(a.head.rot, b.head.rot, u), mouth: lerp(a.head.mouth || 0, b.head.mouth || 0, u) });
  o.tail = { a: lerp(a.tail.a, b.tail.a, u), curl: lerp(a.tail.curl, b.tail.curl, u) };
  o.haunch = u < 0.5 ? a.haunch : b.haunch; o.lie = u < 0.5 ? a.lie : b.lie;
  return o;
}
