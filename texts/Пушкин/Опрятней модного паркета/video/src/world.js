// ---------- Мир: каток на реке сбоку (сцены с героями) и река сверху (общий план) ----------
// Каток сбоку: линия ног y = 800; лёд от дальнего берега (y ≈ 560) вниз; ближний снежный берег справа от x = ICE_END.
const FOOT = 800, ICE_TOP = 560, ICE_END = 2360;
function fir(g, x, y, h, seed, a = 0.85) {
  const w = h * 0.42, tiers = 4, pts = [[x, y - h]];
  for (let i = 1; i <= tiers; i++) {
    const yy = y - h + h * i / tiers * 0.92, ww = w * (0.35 + 0.65 * i / tiers);
    pts.push([x + ww, yy], [x + ww * 0.45, yy - h * 0.05]);
  }
  const right = pts.slice(), left = right.slice(1).reverse().map((p) => [2 * x - p[0], p[1]]);
  const poly = right.concat([[x + w * 0.2, y - h * 0.08], [x - w * 0.2, y - h * 0.08]]).concat(left);
  shape(g, poly, { a, seed, hatch: { gap: 5, a: 0.6, ang: 1.1 }, w: 2.2 });
  // снег на лапах: стёртые ластиком дуги
  for (let i = 1; i <= tiers; i++) { const yy = y - h + h * i / tiers * 0.92 - 4, ww = w * (0.35 + 0.65 * i / tiers) * 0.8; eraser(g, [[x - ww, yy - 2], [x, yy - 8], [x + ww, yy - 2]], 5, 0.9, seed + i); }
  pen(g, [[x - 5, y - h * 0.08], [x - 5, y], [x + 5, y], [x + 5, y - h * 0.08]], { w: 2, a, seed: seed + 9, p: 1 });
}
function izba(g, x, y, s, seed, smokeT = 0) {
  const w = 150 * s, h = 92 * s, rh = 70 * s;
  shape(g, sharp([[x - w / 2, y], [x - w / 2, y - h], [x + w / 2, y - h], [x + w / 2, y]]), { seed, hatch: { gap: 7, a: 0.4, ang: 0 }, w: 2.2 });
  for (let i = 1; i < 6; i++) pen(g, [[x - w / 2, y - h * i / 6], [x + w / 2, y - h * i / 6]], { w: 1.4, a: 0.6, seed: seed + i, p: 1 }); // брёвна
  shape(g, sharp([[x - w / 2 - 14 * s, y - h], [x, y - h - rh], [x + w / 2 + 14 * s, y - h]]), { seed: seed + 7, w: 2.4, hatch: { gap: 6, a: 0.3, ang: 0.6 } });
  pen(g, [[x - w / 2 - 6 * s, y - h - 8 * s], [x, y - h - rh + 12 * s], [x + w / 2 + 6 * s, y - h - 8 * s]], { w: 1.4, a: 0.5, seed: seed + 8, p: 1 }); // снег на крыше
  shape(g, sharp([[x - 18 * s, y - h * 0.75], [x + 18 * s, y - h * 0.75], [x + 18 * s, y - h * 0.3], [x - 18 * s, y - h * 0.3]]), { seed: seed + 9, hatch: { gap: 3, a: 0.7 } });
  pen(g, [[x, y - h * 0.75], [x, y - h * 0.3]], { w: 1.4, seed: seed + 10, p: 1 });
  shape(g, sharp([[x + 30 * s, y - h - rh * 0.55], [x + 30 * s, y - h - rh * 0.95], [x + 46 * s, y - h - rh * 0.95], [x + 46 * s, y - h - rh * 0.33]]), { seed: seed + 11, hatch: { gap: 3, a: 0.5 } });
  // дым колечками
  const sp = [];
  for (let i = 0; i < 26; i++) { const u = i / 25; sp.push([x + 38 * s + Math.sin(u * 9 - smokeT * 3) * 10 * s * (0.4 + u) + u * 40 * s, y - h - rh - u * 150 * s]); }
  pen(g, sp, { w: 1.6, a: 0.55, seed: seed + 12, soft: true });
}
function bush(g, x, y, r, seed) {
  const pts = [];
  for (let i = 0; i < 14; i++) { const a = PI + i / 13 * PI; pts.push([x + Math.cos(a) * r * (0.8 + hash2(seed, i) * 0.4), y + Math.sin(a) * r * 0.7 * (0.8 + hash2(i, seed) * 0.4)]); }
  pen(g, pts, { w: 1.6, a: 0.8, seed });
  for (let i = 0; i < 7; i++) { const a = PI + 0.3 + i * 0.4; pen(g, [[x, y], [x + Math.cos(a) * r * 0.9, y + Math.sin(a) * r * 0.6]], { w: 1.3, a: 0.6, seed: seed + i, p: 1 }); }
}
function reeds(g, x, y, seed, t) {
  for (let i = 0; i < 5; i++) {
    const h = 50 + hash2(seed, i) * 50, sw = Math.sin(t * 2 + i + seed) * 4;
    pen(g, [[x + i * 7, y], [x + i * 7 + sw * 0.5, y - h * 0.5], [x + i * 7 + sw, y - h]], { w: 1.6, a: 0.75, seed: seed + i, p: 1 });
    if (i % 2 === 0) shape(g, ellipsePts(x + i * 7 + sw, y - h - 10, 4, 11, 0.05, 8), { seed: seed + 10 + i, hatch: { gap: 2.5, a: 0.8 }, w: 1.4 });
  }
}
// дальний берег и деревня — фон катка
function farBank(g, x0, x1, t) {
  const pts = [];
  for (let x = x0 - 200; x <= x1 + 200; x += 80) pts.push([x, ICE_TOP - 14 - Math.sin(x * 0.004) * 16 - hash(Math.floor(x / 80)) * 10]);
  pen(g, pts, { w: 2.4, seed: 3 });
  for (let i = Math.floor(x0 / 260) - 1; i <= Math.ceil(x1 / 260) + 1; i++) {
    const x = i * 260 + hash(i) * 120, kind = hash(i * 3.3);
    const by = ICE_TOP - 18 - Math.sin(x * 0.004) * 16;
    if (kind < 0.42) fir(g, x, by, 120 + hash(i * 7) * 90, 100 + i);
    else if (kind < 0.62) izba(g, x, by - 4, 0.8, 200 + i, t + i);
    else bush(g, x, by, 34 + hash(i) * 20, 300 + i);
  }
}
// лёд: длинные лёгкие штрихи и стёртые блики; следы коньков — петли
function iceBand(g, x0, x1, t, y1 = 1100) {
  for (let r = 0; r < 14; r++) {
    const y = ICE_TOP + 16 + r * r * 3.4;
    if (y > y1) break;
    for (let k = Math.floor(x0 / 420) - 1; k <= Math.ceil(x1 / 420); k++) {
      if (hash2(k, r) < 0.45) continue;
      const xa = k * 420 + hash2(r, k) * 200, len = 120 + hash2(k + 9, r) * 260;
      pen(g, [[xa, y], [xa + len * 0.5, y + (hash2(k, r + 3) - 0.5) * 3], [xa + len, y]], { w: 1.3, a: 0.32 + r * 0.01, seed: k * 31 + r, p: 1, soft: true });
    }
  }
  // блики ластиком по диагонали
  for (let k = Math.floor(x0 / 600) - 1; k <= Math.ceil(x1 / 600); k++) {
    const xa = k * 600 + hash(k) * 300;
    eraser(g, [[xa, ICE_TOP + 70], [xa + 70, ICE_TOP + 40]], 6, 0.9, k);
    eraser(g, [[xa + 30, ICE_TOP + 110], [xa + 150, ICE_TOP + 52]], 4, 0.8, k + 1);
  }
}
function nearBank(g, t) {
  // снежный ближний берег справа: неровный край, сухая трава из-под снега
  const edge = [];
  for (let y = ICE_TOP + 30; y <= 1120; y += 40) edge.push([ICE_END + Math.sin(y * 0.03) * 30 + (y - ICE_TOP) * 0.25, y]);
  const poly = [[ICE_END + 10, ICE_TOP + 10]].concat(edge).concat([[4200, 1120], [4200, ICE_TOP - 20]]);
  paperFill(g, poly, 7);
  // откос сугроба над льдом: штриховка вдоль края и снежные бугры
  const inner = edge.map((p) => [p[0] + 24, p[1] - 4]);
  hatch(g, edge.concat(inner.slice().reverse()), { gap: 6, a: 0.25, ang: 0.3, seed: 9 }); // пологая штриховка, не похожа на ногу
  pen(g, edge, { w: 2.0, a: 0.65, seed: 8 });
  for (let i = 0; i < 6; i++) { const y = ICE_TOP + 60 + i * 90, x = ICE_END + Math.sin(y * 0.03) * 30 + (y - ICE_TOP) * 0.25 + 70; pen(g, [[x, y], [x + 30, y - 16], [x + 64, y - 4]], { w: 1.6, a: 0.6, seed: 20 + i, p: 1 }); }
  for (let i = 0; i < 9; i++) { const x = ICE_END + 160 + i * 150 + hash(i) * 60, y = FOOT - 30 + hash(i + 3) * 140; pen(g, [[x - 26, y], [x, y - 8], [x + 30, y]], { w: 1.4, a: 0.5, seed: 50 + i, p: 1 }); }
  reeds(g, ICE_END + 330, FOOT - 70, 61, t); reeds(g, ICE_END + 700, FOOT - 40, 71, t); reeds(g, ICE_END + 1050, FOOT - 60, 81, t);
}
// следы коньков позади героя: кривая по прошлым положениям
function skateTrail(g, fx, tNow, dur, seed, yOff = 6, a = 0.55) {
  const pts = [];
  for (let i = 0; i <= 18; i++) { const tt = tNow - dur * i / 18; const p = fx(tt); if (p) pts.push([p[0], p[1] + yOff]); }
  if (pts.length > 1) pen(g, pts, { w: 1.6, a, seed, p: 1, j: 0.6 });
}
