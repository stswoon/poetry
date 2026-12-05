// ---------- Эффекты в мире (слой героев) ----------
let DUST = [];
function initFX() {
  const E = EV;
  DUST = [[E.j0l, 690, 1], [E.j1l, X_J1, 1], [E.j2l, X_STOP, 1], [E.j3l, X_J3, 1.6], [E.ff1 + 0.12, X_LIE, 1.3], [E.sit, X_SIT, 0.9]];
  for (let k = 0; ; k++) { const t0 = E.ff0 + 0.05 + k * FF_DT + FF_UP; if (t0 > E.ff1) break; DUST.push([t0, FF_X[k % 4], 0.7]); }
}
function dust(g, t) {
  for (const [t0, x, s] of DUST) {
    const u = (t - t0) / 0.5; if (u < 0 || u > 1) continue;
    for (let i = 0; i < 5; i++) {
      const dir = i - 2, r = (10 + 8 * hash(i + t0)) * s * (1 - u * 0.6);
      g.globalAlpha = 1 - u;
      piece(g, ellPts(x + dir * (30 + 70 * easeOut(u)) * s, GROUND - 8 - 26 * Math.sin(u * PI) * (1 - Math.abs(dir) * 0.2) * s, r, r * 0.85, 990 + i, 12, 0.08), "#f2e2c4", { sh: 0.4, edge: false });
    }
    g.globalAlpha = 1;
  }
}
function bubbleShape(g, x, y, w, h, seed, a) {
  g.globalAlpha = a;
  piece(g, ellPts(x - w * 0.42, y + h * 0.78, 9, 9, seed, 12), "#fff8ec", { sh: 0.5 });
  piece(g, ellPts(x - w * 0.3, y + h * 0.6, 14, 14, seed + 1, 14), "#fff8ec", { sh: 0.5 });
  const p = [];
  for (let i = 0; i < 9; i++) { const an = (i / 9) * TAU; p.push([x + Math.cos(an) * w * 0.5, y + Math.sin(an) * h * 0.38]); }
  const pts = [];
  for (let i = 0; i < 9; i++) { const q = p[i], r = p[(i + 1) % 9]; for (let k = 0; k < 6; k++) { const u = k / 6, bulge = Math.sin(u * PI) * 0.18; pts.push([lerp(q[0], r[0], u) + (lerp(q[0], r[0], u) - x) * bulge, lerp(q[1], r[1], u) + (lerp(q[1], r[1], u) - y) * bulge]); } }
  piece(g, pts, "#fff8ec", { sh: 0.6 });
  g.globalAlpha = 1;
}
function label(g, s, x, y, size, col, bg, rot, k, seed) {
  if (k <= 0) return;
  g.save(); g.translate(x, y); g.rotate(rot); g.scale(k, k);
  g.font = `${size}px AB`; const w = g.measureText(s).width + size * 0.8;
  plate(g, -w / 2, -size * 0.75, w, size * 1.3, bg, seed);
  ptext(g, s, 0, size * 0.28, size, col, "AB", "center");
  g.restore();
}
function gem(g, x, y, k) {
  if (k <= 0) return;
  g.save(); g.translate(x, y); g.scale(k, k); g.rotate(0.15);
  piece(g, [[-34, -12], [-18, -30], [18, -30], [34, -12], [0, 34]], "#d8245a", { sh: 0.7 });
  piece(g, [[-18, -30], [18, -30], [10, -12], [-10, -12]], "#ff7aa2", { sh: 0, edge: false });
  piece(g, [[-34, -12], [-10, -12], [0, 34]], "#a81848", { sh: 0, edge: false });
  star4(g, 10, -20, 9, "#ffffff");
  g.restore();
}
function trajectory(g, t, t0, t1, x0, y0, x1, y1, h, yOff) {
  const a = win(t, t0 - 0.15, t1 + 0.25, 0.15, 0.25);
  if (a <= 0) return;
  g.save(); g.globalAlpha = a * 0.9; g.strokeStyle = "#fff8ec"; g.lineWidth = 6; g.lineCap = "round"; g.setLineDash([2, 18]);
  g.beginPath();
  for (let i = 0; i <= 40; i++) { const u = i / 40; const x = lerp(x0, x1, u), y = lerp(y0, y1, u) - 4 * h * u * (1 - u) + yOff; if (i) g.lineTo(x, y); else g.moveTo(x, y); }
  g.stroke(); g.restore();
}
// траектории попыток (пунктир под лапами) — рисуются до лисы, чтобы не ложиться на неё
function drawTrails(g, t) {
  const E = EV;
  dust(g, t);
  trajectory(g, t, E.j1, E.j1l, X_STOP, STAND_Y, X_J1, STAND_Y, 190, 60);
  trajectory(g, t, E.j2, E.j2l, X_J1, STAND_Y, X_STOP, STAND_Y, 200, 60);
  trajectory(g, t, E.j3, E.j3l, CRATE[0] + CRATE[2] / 2, STAND_C, X_J3, STAND_Y, 229, 60);
}
function drawFX(g, t, st) {
  const E = EV;
  if (!st) return;
  const hd = foxPoint(st, [0, -10]);
  // голодная: облачко с пустой тарелкой
  if (t > E.golodnaya - 0.1 && t < E.j0 + 0.1) {
    const a = spr(t, E.golodnaya - 0.1, 0.5) * (1 - clamp((t - E.j0 + 0.15) / 0.25));
    const bx = hd[0] + 40, by = hd[1] - 150;
    g.save(); g.translate(bx, by); g.scale(a, a); g.translate(-bx, -by);
    bubbleShape(g, bx, by, 190, 150, 960, 1);
    piece(g, ellPts(bx, by + 4, 62, 22, 961, 26), "#ffffff", { sh: 0.4 });
    piece(g, ellPts(bx, by + 4, 40, 13, 962, 22), "#eae0d0", { sh: 0, edge: false });
    g.strokeStyle = "#8a6a4a"; g.lineWidth = 4;
    for (let i = 0; i < 3; i++) { g.beginPath(); g.moveTo(bx - 24 + i * 24, by - 26); g.quadraticCurveTo(bx - 16 + i * 24, by - 40 - 4 * Math.sin(t * 8 + i), bx - 24 + i * 24, by - 52); g.stroke(); }
    g.restore();
  }
  // искры у глаз
  if (t > E.razgorelis - 0.1 && t < E.L4) {
    for (let i = 0; i < 4; i++) { const k = Math.sin(clamp((t - E.razgorelis + 0.1 - i * 0.12) / 0.5) * PI); if (k > 0) star4(g, hd[0] + [-50, 60, 40, -30][i], hd[1] + [-70, -60, 30, 40][i], 16 * k, "#ffe27a"); }
  }
  // яхонт
  if (t > E.yahonty - 0.1 && t < E.E4 + 0.5) gem(g, 1960, 300, spr(t, E.yahonty - 0.1, 0.5) * (1 - clamp((t - E.E4 - 0.1) / 0.3)));
  // линейка «высоко»
  if (t > E.vysoko - 0.25 && t < E.j1 + 0.2) {
    const k = spr(t, E.vysoko - 0.25, 0.5), a = 1 - clamp((t - E.j1 + 0.1) / 0.25);
    const top = 392, bot = lerp(top, hd[1] - 70, clamp(k));
    g.save(); g.globalAlpha = a; g.strokeStyle = "#fff8ec"; g.lineWidth = 7; g.setLineDash([16, 12]);
    g.beginPath(); g.moveTo(1812, top + 14); g.lineTo(1812, bot - 14); g.stroke(); g.setLineDash([]);
    g.fillStyle = "#fff8ec";
    g.beginPath(); g.moveTo(1792, top + 20); g.lineTo(1812, top); g.lineTo(1832, top + 20); g.fill();
    g.beginPath(); g.moveTo(1792, bot - 20); g.lineTo(1812, bot); g.lineTo(1832, bot - 20); g.fill();
    g.restore();
    g.globalAlpha = a; label(g, "ВЫСОКО!", 1930, (top + bot) / 2, 40, "#fff8ec", "#d23a2a", -0.08, spr(t, E.vysoko, 0.5), 970); g.globalAlpha = 1;
  }
  // «КЛАЦ!»
  if (t > E.clack - 0.02 && t < E.clack + 0.75) {
    const sn = foxPoint(st, [84, 0]);
    label(g, "КЛАЦ!", 1500, 330, 44, "#d23a2a", "#fff8ec", -0.12, spr(t, E.clack - 0.02, 0.4) * (1 - clamp((t - E.clack - 0.55) / 0.2)), 971);
    if (t < E.clack + 0.3) { g.strokeStyle = "#fff8ec"; g.lineWidth = 5; for (let i = 0; i < 3; i++) { const an = -2.2 + i * 0.5; g.beginPath(); g.moveTo(sn[0] + Math.cos(an) * 30, sn[1] + Math.sin(an) * 30); g.lineTo(sn[0] + Math.cos(an) * 56, sn[1] + Math.sin(an) * 56); g.stroke(); } }
  }
  // «фррр»
  if (t > E.huff - 0.02 && t < E.huff + 0.8) {
    const sn = foxPoint(st, [88, 4]), u = clamp((t - E.huff) / 0.8);
    for (let i = 0; i < 3; i++) { const r = 8 + 10 * u + i * 3; g.globalAlpha = 1 - u; piece(g, ellPts(sn[0] - (30 + 60 * u + i * 22), sn[1] + 6 - i * 10, r, r * 0.8, 975 + i, 12), "#fff8ec", { sh: 0.3, edge: false }); }
    g.globalAlpha = 1;
    label(g, "ФРР!", sn[0] - 120, sn[1] - 70, 34, "#2f6d8a", "#fff8ec", 0.1, spr(t, E.huff, 0.4) * (1 - clamp((t - E.huff - 0.55) / 0.25)), 976);
  }
  // облачко «да зелен»
  if (t > E.bubble && t < E.totchas - 0.05) {
    const a = spr(t, E.bubble, 0.6) * (1 - clamp((t - E.totchas + 0.3) / 0.25));
    const bx = hd[0] - 190, by = hd[1] - 262;
    g.save(); g.translate(bx, by); g.scale(a, a); g.scale(-1, 1); g.translate(-bx, -by);
    bubbleShape(g, bx, by, 300, 240, 980, 1);
    g.restore();
    if (a > 0.05) {
      const col = 1 - ease(inv(E.zelen - 0.05, E.zelen + 0.35, t));
      const jig = t > E.zelen ? 0.12 * Math.sin((t - E.zelen) * 16) * Math.exp(-(t - E.zelen) * 3) : 0;
      drawBunch(g, bx, by - 70, col, jig, 1.25 * a, 0, 985);
    }
  }
  // передёргивает от кислого
  if (t > E.shiver && t < E.shiver + 0.8) {
    const u = (t - E.shiver) / 0.8; g.strokeStyle = "#2f6d8a"; g.lineWidth = 4; g.globalAlpha = 1 - u;
    for (const sx of [-1, 1]) { g.beginPath(); for (let i = 0; i < 6; i++) g.lineTo(hd[0] + sx * (88 + (i % 2) * 14), hd[1] - 50 + i * 16); g.stroke(); }
    g.globalAlpha = 1;
  }
}
// лупа «видит око»: круглая вставка с гроздью и линия взгляда
function drawLens(g, t, st) {
  const E = EV;
  if (!st || t < E.L7 - 0.12 || t > E.E7 + 0.05) return;
  const k = spr(t, EV.vidit - 0.15, 0.5);
  if (k <= 0) return;
  const eye = foxPoint(st, [22, -10]), es = toScreen(eye[0], eye[1]);
  screenUI(g);
  const cx = 1420, cy = 330, r = 210 * k;
  g.save(); g.strokeStyle = "#fff8ec"; g.lineWidth = 6; g.setLineDash([3, 16]); g.lineCap = "round"; g.globalAlpha = clamp(k);
  g.beginPath(); g.moveTo(es[0] + 30, es[1] - 20); g.lineTo(cx - r * 0.7, cy + r * 0.7); g.stroke(); g.restore();
  piece(g, ellPts(cx, cy, r + 16, r + 16, 995, 40), "#fff8ec");
  g.save(); tracePts(g, ellPts(cx, cy, r, r, 996, 40)); g.clip();
  g.fillStyle = "#ffc98a"; g.fillRect(cx - r, cy - r, 2 * r, 2 * r);
  setShadow(1.6);
  drawBunch(g, cx - 10, cy - r * 0.7, 1, 0.04 * Math.sin(t * 2), 2.6 * k, clamp((t - E.oko + 0.1) / 0.6), 997);
  g.restore();
}
// ---------- Кадр ----------
const cv = document.getElementById("scene");
const g = cv.getContext("2d", { alpha: false });
function render(t) {
  reset(g);
  const c = camAt(t); CAM.cx = c[0]; CAM.cy = c[1]; CAM.z = c[2];
  const dusk = duskAt(t);
  drawSky(g, t, dusk);
  const iF = (1 - spr(t, 0.02, 0.5)) * 520, iN = (1 - spr(t, 0.14, 0.5)) * 520, iG = (1 - spr(t, 0.26, 0.5)) * 560;
  drawHills(g, dusk, iF, iN);
  layer(g, 1, iG);
  for (const b of WS.bushes) piece(g, b.pts, "#5c9a33", { sh: 0.9 });
  drawFence(g); drawPergola(g);
  BUNCH.forEach(([x, y], i) => { const b = bunchState(t, i); if (b.s > 0.01) drawBunch(g, x, y, b.col, b.a, b.s, b.glint, 500 + i * 100); });
  drawCrate(g);
  piece(g, WS.ground, "#6b4422", { sh: 1 });
  for (const p of WS.pebbles) piece(g, p.pts, p.c, { sh: 0.35 });
  piece(g, WS.grass, "#5c9a33", { sh: 0.9 });
  for (const f of WS.flowers) { g.strokeStyle = "#3f7a26"; g.lineWidth = 3; g.beginPath(); g.moveTo(f.x, GROUND - 6); g.lineTo(f.x, GROUND - f.h); g.stroke(); piece(g, ellPts(f.x, GROUND - f.h, 9, 9, f.x, 12, 0.08), f.c, { sh: 0.4, edge: false }); }
  drawTrails(g, t);
  const st = foxAt(t);
  if (st) {
    // перемотка: бледный след прыжков
    if (t > EV.ff0 + 0.1 && t < EV.ff1) for (const [dt, al] of [[0.1, 0.18], [0.05, 0.32]]) { const s2 = foxAt(t - dt); if (s2) { g.globalAlpha = al; foxDraw(g, s2); g.globalAlpha = 1; } }
    foxShadow(g, st); foxDraw(g, st);
  }
  drawFX(g, t, st);
  // вечерний тон после перемотки
  if (dusk > 0) { g.setTransform(1, 0, 0, 1, 0, 0); g.globalCompositeOperation = "multiply"; g.fillStyle = `rgba(255,${Math.round(lerp(255, 200, dusk))},${Math.round(lerp(255, 190, dusk))},1)`; g.fillRect(0, 0, W, H); g.globalCompositeOperation = "source-over"; }
  drawLens(g, t, st);
  drawStrips(g, t);
  drawHUD(g, t);
  drawStamp(g, t);
  drawTitle(g, t, 0.4, EV.L1 - 0.3);
  drawTitle(g, t, EV.fin, TOTAL + 5, 600);
}
const PQ = new URLSearchParams(location.search);
const T_Q = PQ.has("t") ? +PQ.get("t") : 0;
let LAST_T = T_Q;
const seek = (t) => (CFG.probe ? probeCast(t) : render(t));
let READY = false;
window.addEventListener("hf-seek", (e) => { LAST_T = e.detail.time; if (READY) seek(LAST_T); });
function boot() { makePaperTexture(g); initWorld(); initScenes(); initFX(); READY = true; seek(LAST_T); }
if (document.fonts && document.fonts.load) Promise.all([document.fonts.load("40px AB"), document.fonts.load("40px TB")]).then(() => document.fonts.ready).then(boot, boot); else boot();

const tl = gsap.timeline({ paused: true });
tl.to({ v: 0 }, { v: 1, duration: TOTAL, ease: "none", onUpdate() { const t = tl.time(); if (READY && Math.abs(t - LAST_T) > 1e-6) { LAST_T = t; seek(t); } } }, 0);
window.__timelines = window.__timelines || {};
window.__timelines["main"] = tl;
