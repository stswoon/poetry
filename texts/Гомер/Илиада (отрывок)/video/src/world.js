// ---------- Мир: небо, Троя, дорога, ориентиры ----------
// Мировые координаты: X вдоль дороги (бегут в +X), Y = 0 — линия ног, вверх отрицательно.
const CAM = { x: 0, y: -240, z: 1 };
const WALL_TOP = -440, WALL_BASE = -70;
const LM = {}; // ориентиры (заполняет initWorld)
function camSet(g, par = 1) { const z = CAM.z; g.setTransform(z, 0, 0, z, 960 - CAM.x * z * par, 540 - CAM.y * z); }
function toS(X, Y) { return [(X - CAM.x) * CAM.z + 960, (Y - CAM.y) * CAM.z + 540]; }

function drawSky(g, t, warm) {
  reset(g);
  const gr = g.createLinearGradient(0, 0, 0, H);
  const top = mix("#3d86c6", "#5a7fd0", warm), mid = mix("#8cc8e6", "#ffb88a", warm), bot = mix("#ffe6b8", "#ffd58a", warm);
  gr.addColorStop(0, top); gr.addColorStop(0.55, mid); gr.addColorStop(1, bot);
  g.fillStyle = gr; g.fillRect(0, 0, W, H);
}
function mix(a, b, u) {
  const pa = [1, 3, 5].map((i) => parseInt(a.slice(i, i + 2), 16)), pb = [1, 3, 5].map((i) => parseInt(b.slice(i, i + 2), 16));
  return `rgb(${pa.map((v, i) => Math.round(lerp(v, pb[i], clamp(u)))).join(",")})`;
}
// аниме-облака: светлая шапка над тёплой тенью
function cloud(g, x, y, s, a = 1) {
  g.save(); g.globalAlpha = a;
  const blob = (oy) => { g.beginPath(); [[0, 0, 60], [58, -24, 72], [126, -2, 56], [-54, 12, 44], [72, 18, 62]].forEach(([dx, dy, r]) => { g.moveTo(x + dx * s + r * s, y + dy * s + oy); g.arc(x + dx * s, y + dy * s + oy, r * s, 0, TAU); }); };
  blob(0); g.fillStyle = "#f4b79a"; g.fill(); blob(-15 * s); g.fillStyle = "#fff4e6"; g.fill();
  g.restore();
}
function drawClouds(g, t, drift) {
  reset(g);
  for (let i = 0; i < 6; i++) {
    const x = ((i * 410 - drift * (0.15 + 0.05 * (i % 3)) - t * 12) % 2600 + 2600) % 2600 - 340;
    cloud(g, x, 110 + (i % 3) * 70, 0.7 + (i % 2) * 0.35, 0.95);
  }
}
// дальние горы Иды и море с кораблями (для флешбэка)
function drawFar(g, par) {
  camSet(g, par);
  const x0 = CAM.x * par - 960 / CAM.z - 200, x1 = CAM.x * par + 960 / CAM.z + 200;
  g.fillStyle = "#8fb6d6";
  g.beginPath(); g.moveTo(x0, WALL_TOP + 150);
  for (let X = Math.floor(x0 / 240) * 240; X <= x1 + 240; X += 240) { const h = 90 + 70 * hash(Math.floor(X / 240)); g.lineTo(X + 120, WALL_TOP + 150 - h); g.lineTo(X + 240, WALL_TOP + 150 - h * 0.4); }
  g.lineTo(x1, WALL_TOP + 400); g.lineTo(x0, WALL_TOP + 400); g.closePath(); g.fill();
  g.fillStyle = "#ffffff"; // снежные шапки
  for (let X = Math.floor(x0 / 240) * 240; X <= x1 + 240; X += 240) { const h = 90 + 70 * hash(Math.floor(X / 240)); if (h > 130) { g.beginPath(); g.moveTo(X + 120, WALL_TOP + 150 - h); g.lineTo(X + 96, WALL_TOP + 150 - h + 26); g.lineTo(X + 144, WALL_TOP + 150 - h + 26); g.fill(); } }
}

// стена Трои с башнями и воротами
function drawWall(g) {
  camSet(g, 1);
  const x0 = CAM.x - 960 / CAM.z - 300, x1 = CAM.x + 960 / CAM.z + 300;
  // основное тело стены
  g.fillStyle = "#e6c08a"; g.fillRect(x0, WALL_TOP, x1 - x0, WALL_BASE - WALL_TOP);
  g.fillStyle = "#d3a66c"; g.fillRect(x0, WALL_TOP + 120, x1 - x0, WALL_BASE - WALL_TOP - 120);
  // кладка
  g.strokeStyle = "rgba(120,74,36,.45)"; g.lineWidth = 3;
  for (let r = 0; r < 9; r++) { const y = WALL_TOP + 36 + r * 40; g.beginPath(); g.moveTo(x0, y); g.lineTo(x1, y); g.stroke();
    for (let X = Math.floor(x0 / 110) * 110 + (r % 2) * 55; X < x1; X += 110) { g.beginPath(); g.moveTo(X, y); g.lineTo(X, y + 40); g.stroke(); } }
  // зубцы
  g.fillStyle = "#e6c08a"; g.strokeStyle = INK; g.lineWidth = 4;
  for (let X = Math.floor(x0 / 80) * 80; X < x1; X += 80) { g.beginPath(); g.rect(X, WALL_TOP - 34, 48, 36); g.fill(); g.stroke(); }
  g.beginPath(); g.moveTo(x0, WALL_TOP); g.lineTo(x1, WALL_TOP); g.stroke();
  // башни
  for (let X = Math.floor(x0 / 900) * 900 + 450; X < x1; X += 900) { if (LM.gates.some((gx) => Math.abs(gx - X) < 500)) continue; tower(g, X, 150, 120); }
  for (const gx of LM.gates) if (gx > x0 - 600 && gx < x1 + 600) gate(g, gx);
}
function tower(g, X, w, extra) {
  const top = WALL_TOP - extra;
  g.fillStyle = "#edc995"; g.beginPath(); g.rect(X - w / 2, top, w, WALL_BASE - top); g.fill(); g.lineWidth = 4; g.strokeStyle = INK; g.stroke();
  g.fillStyle = "#cf9d62"; g.fillRect(X + w * 0.18, top + 4, w * 0.3, WALL_BASE - top - 6);
  for (let i = 0; i < 3; i++) { g.fillStyle = "#edc995"; g.beginPath(); g.rect(X - w / 2 + i * (w / 3) + 6, top - 30, w / 3 - 14, 32); g.fill(); g.stroke(); }
  g.fillStyle = "#4a2c1d"; g.beginPath(); g.moveTo(X - 12, top + 80); g.lineTo(X - 12, top + 50); g.arc(X, top + 50, 12, PI, 0); g.lineTo(X + 12, top + 80); g.closePath(); g.fill();
}
function gate(g, X) {
  tower(g, X - 230, 190, 170); tower(g, X + 230, 190, 170);
  g.fillStyle = "#e9c48e"; g.beginPath(); g.rect(X - 140, WALL_TOP - 60, 280, WALL_BASE - WALL_TOP + 60); g.fill(); g.lineWidth = 4; g.strokeStyle = INK; g.stroke();
  // проём и створки
  g.fillStyle = "#3a2216"; g.beginPath(); g.moveTo(X - 100, WALL_BASE); g.lineTo(X - 100, -250); g.arc(X, -250, 100, PI, 0); g.lineTo(X + 100, WALL_BASE); g.closePath(); g.fill(); g.stroke();
  g.fillStyle = "#8a5a30"; g.fillRect(X - 96, -240, 40, 170); g.fillRect(X + 56, -240, 40, 170);
  g.strokeStyle = "#5a3418"; g.lineWidth = 3; for (let i = 0; i < 4; i++) { g.beginPath(); g.moveTo(X - 96, -220 + i * 40); g.lineTo(X - 56, -220 + i * 40); g.moveTo(X + 56, -220 + i * 40); g.lineTo(X + 96, -220 + i * 40); g.stroke(); }
  // знамя
  g.fillStyle = "#2f60b2"; g.beginPath(); g.moveTo(X - 40, WALL_TOP - 50); g.lineTo(X + 40, WALL_TOP - 50); g.lineTo(X + 40, WALL_TOP + 40); g.lineTo(X, WALL_TOP + 20); g.lineTo(X - 40, WALL_TOP + 40); g.closePath(); g.fill(); g.strokeStyle = INK; g.lineWidth = 3; g.stroke();
  g.save(); g.translate(X, WALL_TOP - 8); emblem(g, "tri", "#f5f0e4", 22); g.restore();
}
// дорога и трава
function drawGround(g, t) {
  camSet(g, 1);
  const x0 = CAM.x - 960 / CAM.z - 300, x1 = CAM.x + 960 / CAM.z + 300;
  g.fillStyle = "#8cc65a"; g.fillRect(x0, WALL_BASE, x1 - x0, 50);
  g.fillStyle = "#e9cf9a"; g.fillRect(x0, WALL_BASE + 40, x1 - x0, 900);
  g.fillStyle = "#d9b77c"; g.fillRect(x0, 8, x1 - x0, 14); g.fillRect(x0, 84, x1 - x0, 14); // колеи
  g.strokeStyle = INK; g.lineWidth = 4; g.beginPath(); g.moveTo(x0, WALL_BASE + 40); g.lineTo(x1, WALL_BASE + 40); g.stroke();
  // камешки и травинки
  for (let X = Math.floor(x0 / 170) * 170; X < x1; X += 170) {
    const k = Math.floor(X / 170), h = hash(k);
    g.fillStyle = "#c9a46a"; ell(g, X + h * 120, 40 + hash(k + 7) * 160, 9 + h * 7, 5 + h * 3); g.fill();
    g.strokeStyle = "#5e9a38"; g.lineWidth = 4; const gx = X + hash(k + 3) * 150;
    g.beginPath(); g.moveTo(gx, WALL_BASE + 42); g.lineTo(gx - 6, WALL_BASE + 22); g.moveTo(gx + 8, WALL_BASE + 42); g.lineTo(gx + 12, WALL_BASE + 18); g.stroke();
  }
}
// холм за дорогой
function drawHill(g, X) {
  camSet(g, 1);
  g.fillStyle = "#79b94a"; g.beginPath(); g.moveTo(X - 520, WALL_BASE + 40); g.bezierCurveTo(X - 360, WALL_BASE - 260, X + 360, WALL_BASE - 260, X + 520, WALL_BASE + 40); g.closePath(); g.fill(); g.lineWidth = 4; g.strokeStyle = INK; g.stroke();
  g.fillStyle = "#5e9a38"; g.beginPath(); g.moveTo(X - 200, WALL_BASE - 150); g.bezierCurveTo(X - 60, WALL_BASE - 200, X + 200, WALL_BASE - 190, X + 380, WALL_BASE - 60); g.lineTo(X + 520, WALL_BASE + 40); g.lineTo(X + 100, WALL_BASE + 40); g.closePath(); g.fill();
}
// дикая смоковница, треплется ветром
function drawFig(g, X, t, windK) {
  camSet(g, 1);
  const sway = Math.sin(t * 6) * 0.06 * windK;
  g.save(); g.translate(X, WALL_BASE + 30); g.rotate(sway);
  g.fillStyle = "#7a4a26"; g.beginPath(); g.moveTo(-16, 0); g.quadraticCurveTo(-10, -120, -40, -220); g.lineTo(-20, -226); g.quadraticCurveTo(6, -140, 16, 0); g.closePath(); g.fill(); g.lineWidth = 4; g.strokeStyle = INK; g.stroke();
  g.beginPath(); g.moveTo(-14, -130); g.quadraticCurveTo(40, -170, 70, -230); g.lineWidth = 12; g.strokeStyle = INK; g.stroke(); g.lineWidth = 6; g.strokeStyle = "#7a4a26"; g.stroke();
  for (let i = 0; i < 9; i++) { const a = -PI / 2 + (i - 4) * 0.36, r = 120 + (i % 2) * 20; const lx = Math.cos(a) * r * 1.1, ly = -230 + Math.sin(a) * r * 0.6;
    g.save(); g.translate(lx, ly); g.rotate(a + sway * 4); ell(g, 0, 0, 62, 44); ink(g, i % 2 ? "#4f9a3a" : "#3f8530", 4); g.restore(); }
  for (let i = 0; i < 5; i++) { circ(g, -60 + i * 30, -210 + (i % 2) * 30, 9); ink(g, "#7a3a8a", 3); }
  g.restore();
}
// родник: каменная чаша; hot — пар, cold — лёд
function drawSpring(g, X, kind, t) {
  camSet(g, 1);
  const y = WALL_BASE + 26;
  g.fillStyle = "#b9b2a4"; g.beginPath(); g.ellipse(X, y, 190, 44, 0, 0, TAU); g.fill(); g.lineWidth = 4; g.strokeStyle = INK; g.stroke();
  g.fillStyle = kind === "hot" ? "#7fd0e0" : "#bfeeff"; g.beginPath(); g.ellipse(X, y - 4, 150, 30, 0, 0, TAU); g.fill(); g.lineWidth = 3; g.stroke();
  for (let i = 0; i < 3; i++) { const r = ((t * 0.8 + i / 3) % 1); g.globalAlpha = 1 - r; g.beginPath(); g.ellipse(X + 20, y - 4, 20 + r * 110, 4 + r * 22, 0, 0, TAU); g.strokeStyle = "#ffffff"; g.lineWidth = 3; g.stroke(); g.globalAlpha = 1; }
  // струя ключа
  g.fillStyle = kind === "hot" ? "#a8e6f0" : "#e4f8ff"; g.beginPath(); g.moveTo(X - 14, y - 6); g.quadraticCurveTo(X - 4, y - 70 - 8 * Math.sin(t * 9), X + 14, y - 6); g.fill();
  if (kind === "cold") { for (let i = 0; i < 6; i++) { const ix = X - 120 + i * 46; g.fillStyle = "#e8fbff"; g.beginPath(); g.moveTo(ix, y - 20); g.lineTo(ix + 14, y - 58 - (i % 2) * 16); g.lineTo(ix + 28, y - 20); g.closePath(); g.fill(); g.strokeStyle = INK; g.lineWidth = 3; g.stroke(); } }
}
// вид сверху: Троя кругом стен
function drawTopTroy(g, t, k) {
  reset(g);
  g.fillStyle = "#9fcf6a"; g.fillRect(0, 0, W, H);
  for (let i = 0; i < 40; i++) { g.fillStyle = "#86bb54"; ell(g, hash(i) * W, hash(i + 9) * H, 20 + hash(i + 3) * 30, 12 + hash(i + 5) * 16); g.fill(); }
  const cx = 960, cy = 520, R = 300;
  g.fillStyle = "#e9cf9a"; ell(g, cx, cy, R + 130, (R + 130) * 0.62); g.fill(); // дорога вокруг
  g.lineWidth = 4; g.strokeStyle = INK; g.stroke();
  g.fillStyle = "#9fcf6a"; ell(g, cx, cy, R + 70, (R + 70) * 0.62); g.fill(); g.stroke();
  g.fillStyle = "#e6c08a"; ell(g, cx, cy, R + 30, (R + 30) * 0.62); g.fill(); g.stroke();
  g.fillStyle = "#f2e2c0"; ell(g, cx, cy, R, R * 0.62); g.fill(); g.stroke();
  for (let i = 0; i < 16; i++) { const a = i / 16 * TAU; circ(g, cx + Math.cos(a) * (R + 15), cy + Math.sin(a) * (R + 15) * 0.62, 22); ink(g, "#edc995", 4); }
  // дома и дворец Приама
  for (let i = 0; i < 26; i++) { const a = hash(i + 40) * TAU, r = 40 + hash(i + 70) * (R - 90); const hx = cx + Math.cos(a) * r, hy = cy + Math.sin(a) * r * 0.62;
    g.beginPath(); g.rect(hx - 22, hy - 16, 44, 32); ink(g, i % 3 ? "#fff3dc" : "#f4c8a0", 3); g.fillStyle = "#d0573a"; g.fillRect(hx - 22, hy - 16, 44, 10); }
  g.beginPath(); g.rect(cx - 70, cy - 46, 140, 92); ink(g, "#fff8e8", 4); g.fillStyle = "#c8323a"; g.fillRect(cx - 70, cy - 46, 140, 22); g.strokeStyle = INK; g.strokeRect(cx - 70, cy - 46, 140, 92);
  return { cx, cy, R: R + 100 };
}
