// ---------- Эффекты аниме: линии скорости, блики, пар, лёд, вставки ----------
function speedLines(g, t, a, cx = 960, cy = 540, white = true) {
  if (a <= 0) return;
  reset(g); g.globalAlpha = a * 0.75; g.fillStyle = white ? "#ffffff" : INK;
  for (let i = 0; i < 64; i++) {
    const an = hash(i * 7.1 + Math.floor(t * 12) * 0.37) * TAU, r0 = 520 + hash(i + Math.floor(t * 12)) * 260, w = 0.004 + hash(i * 3.3) * 0.009;
    g.beginPath(); g.moveTo(cx + Math.cos(an) * r0, cy + Math.sin(an) * r0); g.lineTo(cx + Math.cos(an - w) * 1600, cy + Math.sin(an - w) * 1600); g.lineTo(cx + Math.cos(an + w) * 1600, cy + Math.sin(an + w) * 1600); g.fill();
  }
  g.globalAlpha = 1;
}
// горизонтальные полосы движения
function motionStreaks(g, t, a) {
  if (a <= 0) return;
  reset(g); g.globalAlpha = a * 0.5; g.strokeStyle = "#ffffff";
  for (let i = 0; i < 26; i++) { const y = 380 + hash(i) * 600, L = 160 + hash(i + 4) * 360, x = W - (((t * 2200 + hash(i + 8) * 3000) % (W + L + 400))); g.lineWidth = 2 + hash(i + 2) * 4; g.beginPath(); g.moveTo(x, y); g.lineTo(x + L, y); g.stroke(); }
  g.globalAlpha = 1;
}
function sparkle(g, x, y, r, a = 1) {
  if (r <= 0.5) return;
  g.save(); g.globalAlpha = a; g.fillStyle = "#fffbe0"; g.translate(x, y);
  g.beginPath(); g.moveTo(0, -r); g.quadraticCurveTo(r * 0.15, -r * 0.15, r, 0); g.quadraticCurveTo(r * 0.15, r * 0.15, 0, r); g.quadraticCurveTo(-r * 0.15, r * 0.15, -r, 0); g.quadraticCurveTo(-r * 0.15, -r * 0.15, 0, -r); g.fill();
  g.restore();
}
// пламя за спиной героя (экранные координаты, кадр в лучах)
function flames(g, x, y, s, t, a) {
  if (a <= 0) return;
  g.save(); g.globalAlpha = a;
  for (let i = 0; i < 9; i++) {
    const fx = x + (i - 4) * 42 * s, h = (150 + 90 * hash(i)) * s * (0.8 + 0.25 * Math.sin(t * 11 + i * 1.7));
    const cols = ["#ff5a2a", "#ffa62a", "#ffe066"];
    for (let k = 0; k < 3; k++) { const hh = h * (1 - k * 0.3), w = 44 * s * (1 - k * 0.25);
      g.beginPath(); g.moveTo(fx - w, y); g.quadraticCurveTo(fx - w * 0.6, y - hh * 0.5, fx + Math.sin(t * 9 + i) * 10 * s, y - hh); g.quadraticCurveTo(fx + w * 0.6, y - hh * 0.5, fx + w, y); g.closePath();
      g.fillStyle = cols[k]; g.fill(); if (k === 0) { g.lineWidth = 3; g.strokeStyle = INK; g.stroke(); } }
  }
  g.restore();
}
function sunRays(g, x, y, r, t, a) {
  if (a <= 0) return;
  reset(g); g.globalAlpha = a;
  g.globalCompositeOperation = "lighter";
  for (let i = 0; i < 20; i++) { const an = i / 20 * TAU + t * 0.25; g.fillStyle = "rgba(255,236,170,.16)"; g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(an) * 2400, y + Math.sin(an) * 2400); g.lineTo(x + Math.cos(an + 0.08) * 2400, y + Math.sin(an + 0.08) * 2400); g.fill(); }
  const gr = g.createRadialGradient(x, y, r * 0.2, x, y, r * 3.2); gr.addColorStop(0, "rgba(255,250,220,.95)"); gr.addColorStop(0.3, "rgba(255,210,120,.5)"); gr.addColorStop(1, "rgba(255,160,60,0)");
  g.fillStyle = gr; g.fillRect(0, 0, W, H);
  g.globalCompositeOperation = "source-over";
  circ(g, x, y, r); g.fillStyle = "#fff3b0"; g.fill(); g.lineWidth = 5; g.strokeStyle = "#ffb43a"; g.stroke();
  g.globalAlpha = 1;
}
function dustPuff(g, x, y, u, s = 1) {
  if (u <= 0 || u >= 1) return;
  for (let i = 0; i < 6; i++) { const r = (18 + 14 * hash(i)) * s * (0.6 + u); g.globalAlpha = (1 - u) * 0.9;
    circ(g, x - (20 + 120 * u) * s * (0.5 + hash(i + 2)), y - 10 - 40 * u * hash(i + 5) * s, r); g.fillStyle = "#f4e2c0"; g.fill(); g.lineWidth = 3; g.strokeStyle = "rgba(43,27,23,.5)"; g.stroke(); }
  g.globalAlpha = 1;
}
function steamCloud(g, x, y, r, a) { if (a <= 0) return; g.save(); g.globalAlpha = a; for (let i = 0; i < 5; i++) { circ(g, x + (i - 2) * r * 0.55, y + Math.sin(i * 1.7) * r * 0.25, r * (0.55 + 0.2 * hash(i))); g.fillStyle = "#ffffff"; g.fill(); } g.restore(); }
function snowflake(g, x, y, r, rot) { g.save(); g.translate(x, y); g.rotate(rot); g.strokeStyle = "#ffffff"; g.lineWidth = 3; for (let i = 0; i < 3; i++) { g.rotate(PI / 3); g.beginPath(); g.moveTo(-r, 0); g.lineTo(r, 0); g.stroke(); } g.restore(); }
// огонёк-душа (мягко, без жути)
function soulFlame(g, x, y, s, t, a) {
  if (a <= 0) return;
  g.save(); g.globalAlpha = a; g.translate(x, y + Math.sin(t * 4) * 6); g.scale(s, s);
  g.beginPath(); g.moveTo(0, -46); g.bezierCurveTo(26, -20, 30, 6, 0, 18); g.bezierCurveTo(-30, 6, -26, -20, 0, -46); ink(g, "#bfe9ff", 3.5);
  g.beginPath(); g.moveTo(0, -22); g.bezierCurveTo(12, -8, 12, 6, 0, 10); g.bezierCurveTo(-12, 6, -12, -8, 0, -22); g.fillStyle = "#ffffff"; g.fill();
  g.restore();
}
// анимешный звук-слово
function sfxWord(g, txt, x, y, size, col, rot, k) {
  if (k <= 0) return;
  reset(g); g.translate(x, y); g.rotate(rot); g.scale(k, k);
  g.font = `${size}px IMP`; g.textAlign = "center"; g.textBaseline = "middle"; g.lineJoin = "round";
  g.lineWidth = size * 0.22; g.strokeStyle = "#ffffff"; g.strokeText(txt, 0, 0);
  g.lineWidth = size * 0.1; g.strokeStyle = INK; g.strokeText(txt, 0, 0);
  g.fillStyle = col; g.fillText(txt, 0, 0);
  reset(g);
}
// тень бога войны за Ахиллом
function aresAura(g, x, y, s, t, a) {
  if (a <= 0) return;
  g.save(); g.globalAlpha = a * 0.55; g.translate(x, y); g.scale(s, s);
  const gr = g.createRadialGradient(0, -260, 30, 0, -260, 360); gr.addColorStop(0, "rgba(255,60,40,.9)"); gr.addColorStop(1, "rgba(160,0,0,0)");
  g.fillStyle = gr; g.fillRect(-400, -640, 800, 700);
  // силуэт огромного шлема с гребнем
  g.fillStyle = "rgba(120,10,10,.75)";
  g.beginPath(); g.moveTo(-150, -150); g.bezierCurveTo(-170, -380, 170, -380, 150, -150); g.lineTo(90, -150); g.lineTo(80, -230); g.lineTo(30, -240); g.lineTo(20, -150); g.lineTo(-20, -150); g.lineTo(-30, -240); g.lineTo(-80, -230); g.lineTo(-90, -150); g.closePath(); g.fill();
  g.beginPath(); g.moveTo(0, -350); g.bezierCurveTo(-120, -520, -330, -470, -380, -330 + Math.sin(t * 5) * 10); g.bezierCurveTo(-280, -390, -150, -380, -40, -330); g.closePath(); g.fill();
  // горящие глаза
  for (const ex of [-55, 55]) { g.fillStyle = "#ffe08a"; ell(g, ex, -205, 22, 9); g.fill(); }
  g.restore();
}
// шкалы силы
function powerBars(g, t, k, hecFill, achFill) {
  if (k <= 0) return;
  reset(g); g.globalAlpha = clamp(k);
  const bar = (x, y, label, fill, col, over) => {
    g.save(); g.translate(x, y); g.rotate(-0.04);
    g.fillStyle = INK; g.fillRect(-6, -6, 612, 70);
    g.fillStyle = "#3a2a24"; g.fillRect(0, 0, 600, 58);
    const w = 600 * clamp(fill);
    const gr = g.createLinearGradient(0, 0, 0, 58); gr.addColorStop(0, col[0]); gr.addColorStop(1, col[1]); g.fillStyle = gr; g.fillRect(0, 0, w, 58);
    if (over > 0) { g.fillStyle = col[0]; g.beginPath(); g.moveTo(600, 0); g.lineTo(600 + over * 90, -18); g.lineTo(600 + over * 120, 29); g.lineTo(600 + over * 90, 76); g.lineTo(600, 58); g.closePath(); g.fill(); g.strokeStyle = INK; g.lineWidth = 4; g.stroke(); }
    g.font = "44px IMP"; g.textAlign = "left"; g.textBaseline = "middle"; g.lineJoin = "round"; g.lineWidth = 9; g.strokeStyle = INK; g.strokeText(label, 18, 30); g.fillStyle = "#ffffff"; g.fillText(label, 18, 30);
    g.restore();
  };
  bar(1180, 200, "ГЕКТОР · СИЛЬНЫЙ", hecFill, ["#6aa8ff", "#2f60b2"], 0);
  bar(120, 200, "АХИЛЛ · МНОГО СИЛЬНЕЕ", Math.min(1, achFill), ["#ffe066", "#f08a1a"], Math.max(0, achFill - 1) * 2.5);
  g.globalAlpha = 1;
}
// иконки «не бык и не шкура» с перечёркиванием
function prizeIcon(g, kind, x, y, k, cross) {
  if (k <= 0) return;
  reset(g); g.translate(x, y); g.scale(k, k);
  circ(g, 0, 0, 92); ink(g, "#fff8ec", 6);
  if (kind === "bull") {
    ell(g, 0, 10, 52, 42); ink(g, "#a8683a", 4);
    for (const sx of [-1, 1]) { g.beginPath(); g.moveTo(sx * 40, -20); g.quadraticCurveTo(sx * 80, -40, sx * 66, -76); g.quadraticCurveTo(sx * 58, -44, sx * 26, -32); g.closePath(); ink(g, "#fff2cc", 4); }
    ell(g, 0, 34, 30, 18); ink(g, "#f2b48f", 3.5); circ(g, -10, 34, 4); g.fillStyle = INK; g.fill(); circ(g, 10, 34, 4); g.fill();
    circ(g, -20, -2, 7); g.fill(); circ(g, 20, -2, 7); g.fill();
  } else {
    g.beginPath(); g.moveTo(-60, -40); g.quadraticCurveTo(-30, -60, 0, -46); g.quadraticCurveTo(30, -60, 60, -40); g.quadraticCurveTo(46, 0, 64, 40); g.quadraticCurveTo(30, 60, 0, 48); g.quadraticCurveTo(-30, 60, -64, 40); g.quadraticCurveTo(-46, 0, -60, -40); g.closePath(); ink(g, "#c98a52", 4);
    g.fillStyle = "#8a5a30"; for (let i = 0; i < 5; i++) { ell(g, -30 + i * 15, -10 + (i % 2) * 24, 9, 6); g.fill(); }
  }
  if (cross > 0) { g.lineCap = "round"; g.lineWidth = 18; g.strokeStyle = "#e0303a"; const c = clamp(cross); g.beginPath(); g.moveTo(-70, -70); g.lineTo(-70 + 140 * c, -70 + 140 * c); g.stroke(); circ(g, 0, 0, 92); g.lineWidth = 12; g.stroke(); }
  reset(g);
}
// треножник на постаменте
function tripod(g, x, y, s, shine, t) {
  g.save(); g.translate(x, y); g.scale(s, s);
  g.beginPath(); g.rect(-110, -40, 220, 60); ink(g, "#f2ead8", 4);
  for (const lx of [-60, 0, 60]) { g.beginPath(); g.moveTo(lx * 0.6, -150); g.lineTo(lx, -40); g.lineWidth = 12; g.strokeStyle = INK; g.stroke(); g.lineWidth = 6; g.strokeStyle = "#d8a040"; g.stroke(); }
  g.beginPath(); g.moveTo(-80, -190); g.quadraticCurveTo(-76, -120, 0, -116); g.quadraticCurveTo(76, -120, 80, -190); g.closePath(); ink(g, "#e8b040", 4);
  ell(g, 0, -190, 80, 16); ink(g, "#f8d070", 4);
  for (const sx of [-1, 1]) { g.beginPath(); g.arc(sx * 56, -214, 22, 0, TAU); g.lineWidth = 9; g.strokeStyle = INK; g.stroke(); g.lineWidth = 5; g.strokeStyle = "#e8b040"; g.stroke(); }
  if (shine > 0) { for (let i = 0; i < 4; i++) sparkle(g, [-90, 70, -30, 100][i], [-230, -250, -150, -120][i], 22 * shine * (0.6 + 0.4 * Math.sin(t * 8 + i)), shine); }
  g.restore();
}
// птицы: сокол и голубка
function bird(g, x, y, s, dir, flap, col, colS, beakCol, falcon) {
  g.save(); g.translate(x, y); g.scale(s * dir, s);
  const w = Math.sin(flap * TAU);
  g.beginPath(); g.moveTo(-10, -6); g.quadraticCurveTo(-40, -50 * w - 10, -86, -70 * w - 10); g.quadraticCurveTo(-46, -10 * w, -6, 8); g.closePath(); ink(g, colS, 3.5);
  ell(g, 0, 0, 50, 22, -0.08); ink(g, col, 3.5);
  g.beginPath(); g.moveTo(-44, -4); g.lineTo(-84, -16); g.lineTo(-84, 14); g.closePath(); ink(g, colS, 3.5);
  circ(g, 42, -12, 20); ink(g, col, 3.5);
  g.beginPath(); g.moveTo(58, -16); g.lineTo(80, -8); g.lineTo(60, -2); g.closePath(); ink(g, beakCol, 3);
  circ(g, 48, -16, 5); g.fillStyle = INK; g.fill(); circ(g, 49.5, -17.5, 1.8); g.fillStyle = "#fff"; g.fill();
  if (falcon) { g.lineWidth = 4; g.strokeStyle = INK; g.beginPath(); g.moveTo(36, -18); g.lineTo(56, -22); g.stroke(); }
  g.beginPath(); g.moveTo(-10, -2); g.quadraticCurveTo(-30, -40 * w + 20, -70, -54 * w + 14); g.quadraticCurveTo(-30, 2, -8, 10); g.closePath(); ink(g, col, 3.5);
  g.restore();
}
// рамка-панель манги
function panelFrame(g, x, y, w, h, rot, drawInside) {
  reset(g); g.translate(x + w / 2, y + h / 2); g.rotate(rot);
  g.fillStyle = "#ffffff"; g.fillRect(-w / 2 - 14, -h / 2 - 14, w + 28, h + 28);
  g.fillStyle = INK; g.fillRect(-w / 2 - 6, -h / 2 - 6, w + 12, h + 12);
  g.beginPath(); g.rect(-w / 2, -h / 2, w, h); g.save(); g.clip(); g.translate(-w / 2, -h / 2);
  drawInside(g, w, h);
  g.restore(); reset(g);
}
// трещина-переход
function crack(g, u) {
  if (u <= 0 || u >= 1) return;
  reset(g); g.globalAlpha = 1 - u; g.strokeStyle = "#ffffff"; g.lineWidth = 10 + 20 * u;
  const pts = [[0, 300], [420, 380], [700, 250], [960, 560], [1240, 470], [1500, 700], [1920, 620]];
  g.beginPath(); pts.forEach((p, i) => (i ? g.lineTo(p[0], p[1] + u * 40) : g.moveTo(p[0], p[1]))); g.stroke();
  g.lineWidth = 5; g.strokeStyle = INK; g.stroke(); g.globalAlpha = 1;
}
