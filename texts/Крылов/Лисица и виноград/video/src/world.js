// ---------- Мир: слои бумажной диорамы, камера с параллаксом ----------
const CAM = { cx: 960, cy: 560, z: 1 };
// слой с коэффициентом параллакса p: p=1 — земля и герои, p→0 — небо
function layer(g, p, dy = 0) {
  const z = 1 + (CAM.z - 1) * p, cx = 960 + (CAM.cx - 960) * p, cy = 560 + (CAM.cy - 560) * p;
  g.setTransform(z, 0, 0, z, 960 - cx * z, 540 - cy * z + dy * z);
  setShadow(Math.min(z, 2.2));
  return z;
}
const toScreen = (x, y) => [(x - CAM.cx) * CAM.z + 960, (y - CAM.cy) * CAM.z + 540];
const mixC = (a, b, u) => { const A = a.match(/\w\w/g).map((h) => parseInt(h, 16)), B = b.match(/\w\w/g).map((h) => parseInt(h, 16)); return "#" + A.map((v, i) => Math.round(lerp(v, B[i], clamp(u))).toString(16).padStart(2, "0")).join(""); };
const POST1 = 1460, POST2 = 2060, BEAM_Y = 230, CRATE = [1250, 760, 140, 130], FENCE = [290, 480];
const BUNCH = [[1640, 272], [1760, 266], [1880, 274]];
const WS = {};
function wave(x0, x1, base, amp, f, ph, seed, bottom = 3200) {
  const p = [];
  for (let x = x0; x <= x1; x += 40) p.push([x, base + amp * Math.sin(x * f + ph) + amp * 0.45 * Math.sin(x * f * 2.3 + ph * 1.7) + 2 * (hash(seed + x) - 0.5)]);
  p.push([x1, bottom], [x0, bottom]);
  return p;
}
function initWorld() {
  WS.sky = [wave(-400, 2400, 330, 20, 0.004, 1, 1, 2000), wave(-400, 2400, 500, 22, 0.0035, 2.5, 2, 2000)];
  WS.hillFar = wave(-1200, 3400, 640, 50, 0.0026, 0.6, 3);
  WS.hillNear = wave(-1500, 3800, 748, 34, 0.0021, 2.2, 4);
  WS.grass = []; for (let x = -1400; x <= 3600; x += 26) WS.grass.push([x, GROUND - 14 - (x / 26) % 2 * 0 - (((x + 1400) / 26) % 2 ? 0 : 16) + 2 * (hash(x) - 0.5)]);
  WS.grass.push([3600, GROUND + 18], [-1400, GROUND + 18]);
  WS.ground = polyPts([[-1400, GROUND], [3600, GROUND], [3600, 3200], [-1400, 3200]], 5, 60, 2);
  WS.clouds = [[260, 170, 1], [1020, 110, 0.8], [1700, 220, 0.9], [-300, 140, 0.85], [2300, 150, 1]].map(([x, y, s], i) => ({ x, y, s, pts: polyPts([[-130, 30], [-110, -10], [-60, -30], [-10, -48], [50, -38], [100, -14], [130, 30]].map(([a, b]) => [a * s, b * s]), 20 + i, 18, 2.5) }));
  WS.trees = [];
  for (let i = 0; i < 9; i++) { const x = -700 + i * 470 + hash(i * 9) * 160; WS.trees.push({ x, y: 600 + 30 * Math.sin(x * 0.0026 + 0.6), r: 48 + hash(i) * 22, col: i % 2 ? "#5f9a3a" : "#6faa40" }); }
  WS.bushes = [[640, 0.9], [980, 1.15], [2280, 1.05], [-260, 1]].map(([x, s], i) => ({ x, s, pts: ellPts(x, GROUND - 40 * s, 90 * s, 58 * s, 300 + i, 30, 0.04) }));
  WS.pebbles = []; for (let i = 0; i < 70; i++) { const x = -1400 + i * 73 + hash(i * 5.1) * 50, y = GROUND + 34 + hash(i * 2.9) * 150, r = 7 + hash(i * 7.7) * 13; WS.pebbles.push({ pts: ellPts(x, y, r * 1.5, r, 600 + i, 12, 0.08), c: ["#7d5330", "#5a3818", "#8a6440"][i % 3] }); }
  WS.flowers = []; for (let i = 0; i < 26; i++) WS.flowers.push({ x: -900 + i * 170 + hash(i * 3.3) * 90, h: 26 + hash(i * 1.7) * 26, c: ["#ff6f8a", "#fff3a0", "#ffffff", "#ffa64d"][i % 4] });
}
// небо: полосы цветной бумаги; dusk 0…1 — закат во время перемотки
function drawSky(g, t, dusk) {
  g.setTransform(1, 0, 0, 1, 0, 0);
  g.fillStyle = mixC("#ffe1a8", "#f7a77e", dusk); g.fillRect(0, 0, W, H);
  layer(g, 0.03);
  piece(g, WS.sky[0], mixC("#ffc98a", "#f08a6e", dusk), { sh: 0.8 });
  piece(g, WS.sky[1], mixC("#ffad74", "#d9607a", dusk), { sh: 0.8 });
  // солнце садится за холмы во время перемотки
  layer(g, 0.06);
  const sx = lerp(1560, 1380, dusk), sy = lerp(190, 600, dusk);
  piece(g, ellPts(sx, sy, 110, 110, 31, 40), mixC("#fff1b8", "#ffc59a", dusk), { sh: 0.6 });
  piece(g, ellPts(sx, sy, 80, 80, 32, 36), mixC("#ffe27a", "#ff8a4d", dusk), { sh: 0.5 });
  layer(g, 0.12);
  for (const c of WS.clouds) { g.save(); g.translate(c.x + t * 9 * c.s, c.y); piece(g, c.pts, mixC("#fff8ec", "#ffd9c8", dusk), { sh: 0.7 }); g.restore(); }
}
function drawHills(g, dusk, dyF = 0, dyN = 0) {
  layer(g, 0.35, dyF);
  piece(g, WS.hillFar, mixC("#a8c66a", "#b0a070", dusk), { sh: 1 });
  for (const tr of WS.trees) {
    piece(g, polyPts([[tr.x - 7, tr.y - 10], [tr.x + 7, tr.y - 10], [tr.x + 7, tr.y + 60], [tr.x - 7, tr.y + 60]], tr.x, 14, 1), "#8a5a30", { sh: 0.6 });
    piece(g, ellPts(tr.x, tr.y - tr.r * 0.6, tr.r, tr.r * 0.92, tr.x + 1, 28, 0.03), mixC(tr.col.slice(1), "8a8a50", dusk * 0.6), { sh: 0.8 });
  }
  layer(g, 0.62, dyN);
  piece(g, WS.hillNear, mixC("#7fae4b", "#8a8a50", dusk * 0.6), { sh: 1 });
}
function drawFence(g) {
  const [x0, x1] = FENCE;
  piece(g, polyPts([[x0 - 30, 770], [x1 + 30, 770], [x1 + 30, 792], [x0 - 30, 792]], 401, 20, 1.4), "#efdcba");
  piece(g, polyPts([[x0 - 30, 830], [x1 + 30, 830], [x1 + 30, 852], [x0 - 30, 852]], 402, 20, 1.4), "#efdcba");
  for (let i = 0; i < 3; i++) { const x = x0 + i * ((x1 - x0) / 2) - 20; piece(g, polyPts([[x, GROUND], [x, 752], [x + 20, 732], [x + 40, 752], [x + 40, GROUND]], 410 + i, 16, 1.3), "#f6e8cc"); }
}
function drawPergola(g) {
  for (const x of [POST1, POST2]) piece(g, polyPts([[x, BEAM_Y + 20], [x + 34, BEAM_Y + 20], [x + 34, GROUND + 4], [x, GROUND + 4]], 420 + x, 30, 1.6), "#9a6a3a");
  piece(g, polyPts([[POST1 + 17, 300], [POST2 + 17, 300], [POST2 + 17, 312], [POST1 + 17, 312]], 431, 30, 1), "#875a2e", { sh: 0.6 });
  piece(g, polyPts([[POST1 - 60, BEAM_Y], [POST2 + 94, BEAM_Y], [POST2 + 94, BEAM_Y + 40], [POST1 - 60, BEAM_Y + 40]], 432, 30, 1.8), "#b07b45");
  // лоза по столбам и балке
  const leaf = (x, y, a, s, c, id) => { g.save(); g.translate(x, y); g.rotate(a); g.scale(s, s); piece(g, polyPts([[0, 0], [22, -26], [52, -14], [56, 6], [26, 18]], id, 10, 1.2), c, { sh: 0.55 }); g.restore(); };
  for (let i = 0; i < 12; i++) leaf(POST1 - 40 + i * 62, BEAM_Y + 4 + (i % 2) * 8, -0.3 + (i % 3) * 0.4 - (i % 2) * 2.6, 0.95, i % 2 ? "#4e8b2e" : "#62a33a", 440 + i);
  for (let i = 0; i < 4; i++) { leaf(POST1 + 4, BEAM_Y + 90 + i * 150, 2.6 + (i % 2) * 0.5, 0.8, "#62a33a", 460 + i); leaf(POST2 + 30, BEAM_Y + 140 + i * 150, -0.4 - (i % 2) * 0.5, 0.8, "#4e8b2e", 470 + i); }
}
// гроздь: col 0 — зелёная, 1 — рубиновая; a — покачивание; glint 0…1 — блеск
const GRAPES = [[-34, 12, 1], [-2, 8, 1], [30, 14, 1], [-18, 38, 1], [14, 38, 1], [-2, 64, 1]];
const GRAPES_BACK = [[-18, 24], [14, 24], [-2, 48], [-36, 36], [32, 38]];
function drawBunch(g, x, y, col, a, s, glint, id) {
  g.save(); g.translate(x, y); g.rotate(a); g.scale(s, s);
  piece(g, capPts(0, -6, 2, 14, 7, 6, id), "#5a3a17", { sh: 0.4 });
  g.save(); g.translate(4, 0); piece(g, polyPts([[0, 0], [24, -22], [50, -14], [48, 4], [22, 10]], id + 1, 10, 1), "#4e8b2e", { sh: 0.5 }); g.restore();
  const back = mixC("6f9c30", "8a1c4a", col), front = mixC("8fbf45", "b52a5e", col), hi = mixC("e2f5b0", "f7b7cf", col);
  for (const [gx, gy] of GRAPES_BACK) piece(g, ellPts(gx, gy + 14, 17, 17, id + gx * 3 + gy, 16, 0.03), back, { sh: 0.3, edge: false });
  GRAPES.forEach(([gx, gy], i) => {
    piece(g, ellPts(gx, gy + 14, 17.5, 17.5, id + 50 + i, 16, 0.03), front, { sh: 0.45 });
    g.fillStyle = hi; g.globalAlpha = 0.85; g.beginPath(); g.ellipse(gx - 6, gy + 7, 5.5, 3.6, -0.5, 0, TAU); g.fill(); g.globalAlpha = 1;
  });
  if (glint > 0) for (let i = 0; i < 3; i++) { const q = GRAPES[[0, 2, 4][i]]; const k = clamp(glint * 1.4 - i * 0.2); if (k > 0) star4(g, q[0] - 6, q[1] + 6, 11 * Math.sin(k * PI), "#ffffff"); }
  g.restore();
}
function drawCrate(g) {
  const [x, y, w, h] = CRATE;
  piece(g, polyPts([[x, y], [x + w, y], [x + w, y + h], [x, y + h]], 480, 24, 1.4), "#c98b4b");
  piece(g, polyPts([[x, y], [x + w, y], [x + w, y + 22], [x, y + 22]], 481, 24, 1.2), "#a96f35", { sh: 0.4 });
  piece(g, polyPts([[x, y + h - 22], [x + w, y + h - 22], [x + w, y + h], [x, y + h]], 482, 24, 1.2), "#a96f35", { sh: 0.4 });
  piece(g, capPts(x + 14, y + 30, x + w - 14, y + h - 30, 16, 16, 483), "#a96f35", { sh: 0.4 });
}
function drawGroundBack(g) {
  for (const b of WS.bushes) piece(g, b.pts, "#5c9a33", { sh: 0.9 });
  piece(g, WS.ground, "#6b4422", { sh: 1 });
  for (const p of WS.pebbles) piece(g, p.pts, p.c, { sh: 0.35 });
  piece(g, WS.grass, "#5c9a33", { sh: 0.9 });
  for (const f of WS.flowers) {
    g.strokeStyle = "#3f7a26"; g.lineWidth = 3; g.beginPath(); g.moveTo(f.x, GROUND - 6); g.lineTo(f.x, GROUND - f.h); g.stroke();
    piece(g, ellPts(f.x, GROUND - f.h, 9, 9, f.x, 12, 0.08), f.c, { sh: 0.4, edge: false });
  }
}
