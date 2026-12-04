// ---------- Стикеры к строкам. Каждый рисует в своих координатах с центром (0,0), размер ~ 360 ----------
// u — фаза цикла 0…1 (анимированные стикеры «на двойках»)

function stSun(g, u) { // солнце в тёмных очках, лучи вращаются
  g.save(); g.rotate(u * TAU / 8);
  for (let i = 0; i < 10; i++) { g.save(); g.rotate((i * TAU) / 10); g.beginPath(); g.moveTo(-22, -110); g.lineTo(0, -168 - (i % 2) * 14); g.lineTo(22, -110); g.closePath(); fillC(g, i % 2 ? "#ffb21e" : "#ffc93c"); g.restore(); }
  g.restore();
  circ(g, 0, 0, 112); fillC(g, "#ffd23c"); gloss(g, -40, -54, 46, 22, 0.35);
  g.beginPath(); g.moveTo(-86, -22); g.lineTo(-12, -22); g.quadraticCurveTo(-10, 30, -50, 32); g.quadraticCurveTo(-88, 30, -86, -22); fillC(g, "#1d1f33");
  g.beginPath(); g.moveTo(12, -22); g.lineTo(86, -22); g.quadraticCurveTo(88, 30, 50, 32); g.quadraticCurveTo(10, 30, 12, -22); fillC(g, "#1d1f33");
  g.beginPath(); g.moveTo(-14, -18); g.lineTo(14, -18); strokeC(g, "#1d1f33", 9);
  g.beginPath(); g.moveTo(-70, -10); g.lineTo(-46, -10); strokeC(g, "rgba(255,255,255,0.75)", 6); g.beginPath(); g.moveTo(28, -10); g.lineTo(52, -10); strokeC(g, "rgba(255,255,255,0.75)", 6);
  g.beginPath(); g.moveTo(-40, 60); g.quadraticCurveTo(0, 96 + Math.sin(u * TAU) * 6, 40, 60); strokeC(g, "#8a3a12", 10);
  g.save(); g.globalAlpha = 0.5; circ(g, -78, 52, 16); fillC(g, "#ff7a4a"); circ(g, 78, 52, 16); fillC(g, "#ff7a4a"); g.restore();
}
function stFrost(g, u) { // снежинка-«Мороз» с румянцем и надписью
  g.save(); g.rotate(Math.sin(u * TAU) * 0.12);
  for (let i = 0; i < 6; i++) {
    g.save(); g.rotate((i * TAU) / 6);
    g.lineCap = "round"; g.beginPath(); g.moveTo(0, 0); g.lineTo(0, -138); g.moveTo(0, -92); g.lineTo(-34, -124); g.moveTo(0, -92); g.lineTo(34, -124); g.moveTo(0, -50); g.lineTo(-24, -72); g.moveTo(0, -50); g.lineTo(24, -72);
    strokeC(g, "#5fc3ff", 24); g.restore();
  }
  g.restore();
  circ(g, 0, 0, 62); fillC(g, "#dff4ff"); gloss(g, -18, -24, 24, 10, 0.6);
  circ(g, -20, -6, 8); fillC(g, "#1d1f33"); circ(g, 20, -6, 8); fillC(g, "#1d1f33");
  g.beginPath(); g.moveTo(-16, 18); g.quadraticCurveTo(0, 30, 16, 18); strokeC(g, "#1d1f33", 6);
  g.save(); g.globalAlpha = 0.75; circ(g, -36, 12, 10); fillC(g, "#ff8aa8"); circ(g, 36, 12, 10); fillC(g, "#ff8aa8"); g.restore();
  stkText(g, "МОРОЗ!", 0, 168, 58, "#2a6fd6", "#ffffff", 14);
}
function stSleeper(g, u) { // красавица спит под одеялом
  ellp(g, -40, -10, 150, 70, -0.08); fillC(g, "#ffffff"); ellp(g, -40, -10, 150, 70, -0.08); strokeC(g, "#e3e0f2", 5); // подушка
  g.save(); g.translate(-70, -36); g.rotate(-0.32); g.scale(0.62, 0.62); girlHead(g, { eyes: 0 }); g.restore();
  g.beginPath(); g.moveTo(-190, 40); g.quadraticCurveTo(-40, -10, 190, 30); g.quadraticCurveTo(200, 140, 120, 150); g.lineTo(-170, 150); g.quadraticCurveTo(-210, 100, -190, 40); fillC(g, "#8f7af0");
  g.save(); g.globalAlpha = 0.55; for (let i = 0; i < 6; i++) { circ(g, -150 + i * 60, 90 + (i % 2) * 24, 9); fillC(g, "#ffffff"); } g.restore();
  g.beginPath(); g.moveTo(-190, 40); g.quadraticCurveTo(-40, -10, 190, 30); strokeC(g, "#b9acff", 12);
  for (let k = 0; k < 3; k++) { const p = (u + k / 3) % 1; g.save(); g.globalAlpha = Math.sin(p * PI); stkText(g, "z", 70 + p * 90, -60 - p * 120, 40 + k * 8, "#5a4bd6", "#ffffff", 9); g.restore(); }
}
function stAlarm(g, u) { // будильник звенит
  const sh = Math.sin(u * TAU * 3) * 0.16;
  g.save(); g.rotate(sh);
  for (const s of [-1, 1]) { g.save(); g.translate(s * 74, -104); g.rotate(s * 0.5); ellp(g, 0, 0, 46, 30); fillC(g, "#ffb21e"); gloss(g, -10, -10, 20, 8, 0.4); g.restore(); }
  g.beginPath(); g.moveTo(0, -142); g.lineTo(0, -112); strokeC(g, "#d0453e", 10);
  for (const s of [-1, 1]) { g.beginPath(); g.moveTo(s * 70, 100); g.lineTo(s * 96, 140); strokeC(g, "#d0453e", 14); }
  circ(g, 0, 0, 120); fillC(g, "#ff5a5f"); circ(g, 0, 0, 96); fillC(g, "#ffffff");
  for (let i = 0; i < 12; i++) { g.save(); g.rotate((i * TAU) / 12); g.beginPath(); g.moveTo(0, -84); g.lineTo(0, -72); strokeC(g, "#1d1f33", i % 3 ? 4 : 8); g.restore(); }
  g.beginPath(); g.moveTo(0, 0); g.lineTo(0, -60); strokeC(g, "#1d1f33", 9); g.beginPath(); g.moveTo(0, 0); g.lineTo(40, 6); strokeC(g, "#1d1f33", 9); circ(g, 0, 0, 9); fillC(g, "#d0453e");
  gloss(g, -46, -50, 30, 12, 0.5);
  g.restore();
  // звон: дуги
  for (const s of [-1, 1]) for (let k = 0; k < 2; k++) { g.beginPath(); g.arc(0, -20, 150 + k * 24, s < 0 ? PI * 1.12 : -0.4, s < 0 ? PI * 1.4 : -0.12); strokeC(g, `rgba(29,31,51,${(0.8 - k * 0.3) * (0.6 + 0.4 * Math.sin(u * TAU * 6))})`, 8); }
}
function stEyes(g, open) { // сонные глаза открываются
  for (const s of [-1, 1]) {
    g.save(); g.translate(s * 92, 0);
    ellp(g, 0, 0, 80, 96); fillC(g, "#ffffff");
    circ(g, 6, 12, 46); fillC(g, "#5b4bd6"); circ(g, 6, 12, 26); fillC(g, "#1d1f33"); circ(g, 22, -6, 12); fillC(g, "#ffffff"); circ(g, -10, 30, 6); fillC(g, "#ffffff");
    // веко сверху
    const lid = lerp(96, -92, open);
    g.save(); ellp(g, 0, 0, 80, 96); g.clip(); g.fillStyle = "#f7cfae"; g.fillRect(-90, -110, 180, lid + 110); g.restore();
    g.beginPath(); g.ellipse(0, lid * 0.98, 80, 18 * (0.3 + open), 0, 0, PI); strokeC(g, "#1d1f33", 9);
    for (let k = -2; k <= 2; k++) { const x = k * 26; g.beginPath(); g.moveTo(x, lid + 8); g.lineTo(x * 1.25, lid + 30 - open * 50); strokeC(g, "#1d1f33", 6); }
    ellp(g, 0, 0, 80, 96); strokeC(g, "#1d1f33", 8);
    g.restore();
  }
}
function stDawn(g, u, rise) { // заря-Аврора: солнце встаёт над снегом в розовом небе
  g.save(); rr(g, -170, -150, 340, 300, 60); g.clip();
  const sky = g.createLinearGradient(0, -150, 0, 150); sky.addColorStop(0, "#7d6bff"); sky.addColorStop(0.55, "#ff8fc2"); sky.addColorStop(1, "#ffd08a");
  g.fillStyle = sky; g.fillRect(-170, -150, 340, 300);
  const sy = lerp(90, -10, rise);
  g.save(); g.globalAlpha = 0.5; circ(g, 0, sy, 110); fillC(g, "#ffe9a8"); g.restore();
  circ(g, 0, sy, 62); fillC(g, "#fff2b0");
  for (let i = 0; i < 3; i++) { ellp(g, -90 + i * 90 + Math.sin(u * TAU + i) * 22, -80 + i * 22, 60, 16); fillC(g, "rgba(255,255,255,0.75)"); }
  for (let i = 0; i < 8; i++) { g.save(); g.translate(0, sy); g.rotate((i * TAU) / 8 + u * 0.8); g.globalAlpha = 0.35 + 0.25 * Math.sin(u * TAU * 2 + i); rr(g, -6, -150, 12, 60, 6); fillC(g, "#fff2b0"); g.restore(); }
  g.beginPath(); g.moveTo(-170, 70); g.quadraticCurveTo(-60, 30, 40, 66); g.quadraticCurveTo(110, 50, 170, 62); g.lineTo(170, 150); g.lineTo(-170, 150); fillC(g, "#ffffff");
  g.beginPath(); g.moveTo(-170, 100); g.quadraticCurveTo(0, 80, 170, 104); g.lineTo(170, 150); g.lineTo(-170, 150); fillC(g, "#e6ecff");
  g.restore();
}
function stStar(g, u) { // звезда севера
  g.save(); g.rotate(u * TAU / 5);
  g.beginPath(); for (let i = 0; i < 10; i++) { const r = i % 2 ? 58 : 132, a = (i * TAU) / 10 - PI / 2; g[i ? "lineTo" : "moveTo"](Math.cos(a) * r, Math.sin(a) * r); } g.closePath(); fillC(g, "#ffd23c");
  g.lineJoin = "round"; strokeC(g, "#ffb21e", 8); gloss(g, -24, -40, 30, 12, 0.55);
  g.restore();
  for (let k = 0; k < 4; k++) { const a = (k / 4) * TAU + u * TAU, r = 150 + Math.sin(u * TAU * 2 + k) * 12; spark(g, Math.cos(a) * r, Math.sin(a) * r, 16 + 8 * Math.sin(u * TAU * 3 + k), "#bfe8ff"); }
}
function stWindow(g, open) { // окно: шторы разъезжаются, за ним солнце и снег
  rr(g, -150, -170, 300, 330, 30); fillC(g, "#e9d2a8");
  g.save(); rr(g, -126, -146, 252, 282, 18); g.clip();
  const sky = g.createLinearGradient(0, -146, 0, 136); sky.addColorStop(0, "#3d8fe8"); sky.addColorStop(1, "#cfeeff"); g.fillStyle = sky; g.fillRect(-126, -146, 252, 282);
  circ(g, 50, -70, 34); fillC(g, "#ffe066");
  g.beginPath(); g.moveTo(-126, 60); g.quadraticCurveTo(0, 20, 126, 56); g.lineTo(126, 140); g.lineTo(-126, 140); fillC(g, "#ffffff");
  for (const x of [-80, -50, 70]) { g.beginPath(); g.moveTo(x, 50); g.lineTo(x + 2, -10); strokeC(g, "#2b2f45", 5); }
  const w = lerp(130, 18, open);
  for (const s of [-1, 1]) { g.beginPath(); g.moveTo(s * 126, -146); g.lineTo(s * (126 - w), -146); g.quadraticCurveTo(s * (126 - w * 0.7), 0, s * (126 - w * 1.05), 136); g.lineTo(s * 126, 136); fillC(g, "#ff6f91"); }
  g.restore();
  rr(g, -8, -146, 16, 282, 4); fillC(g, "#e9d2a8"); rr(g, -126, -20, 252, 14, 4); fillC(g, "#e9d2a8");
}
function stAmber(g, u) { // янтарный свет: окно, тёплые лучи и блики на полу
  rr(g, -170, -150, 340, 300, 50); fillC(g, "#ffb347");
  g.save(); rr(g, -170, -150, 340, 300, 50); g.clip();
  const gl = g.createRadialGradient(-40, -60, 10, -40, -60, 260); gl.addColorStop(0, "#fff4c2"); gl.addColorStop(1, "rgba(255,150,40,0)"); g.fillStyle = gl; g.fillRect(-170, -150, 340, 300);
  for (let i = 0; i < 4; i++) { g.beginPath(); g.moveTo(-90 + i * 30, -100); g.lineTo(-40 + i * 70, 150); g.lineTo(-10 + i * 70, 150); g.lineTo(-74 + i * 30, -100); fillC(g, `rgba(255,255,230,${0.25 + 0.1 * Math.sin(u * TAU + i)})`); }
  rr(g, -120, -120, 110, 90, 10); fillC(g, "#fff8de"); rr(g, -68, -120, 8, 90, 2); fillC(g, "#e09a3a"); rr(g, -120, -79, 110, 8, 2); fillC(g, "#e09a3a");
  for (let i = 0; i < 7; i++) spark(g, -130 + hash(i) * 280, -100 + hash(i + 9) * 220, 8 + 8 * Math.abs(Math.sin(u * TAU + i)), "#fffbe6");
  g.restore();
}
function stStove(g, u, flare) { // русская печь с огнём; flare — вспышка треска
  rr(g, -150, -170, 300, 330, 34); fillC(g, "#fbf4ea"); gloss(g, -70, -130, 60, 14, 0.5);
  for (let i = 0; i < 4; i++) { rr(g, -130 + (i % 2) * 40, -120 + i * 34, 90, 12, 6); fillC(g, "#efe2d0"); }
  rr(g, -40, -230, 80, 70, 10); fillC(g, "#e9dccb"); // труба
  g.beginPath(); g.moveTo(-88, 120); g.lineTo(-88, 40); g.quadraticCurveTo(0, -30, 88, 40); g.lineTo(88, 120); g.closePath(); fillC(g, "#3a2418");
  const R = rng(Math.floor(u * 8) + 3);
  for (let i = 0; i < 5; i++) { const x = -56 + i * 28, h = 46 + R() * 30 + flare * 30; g.beginPath(); g.moveTo(x - 22, 118); g.quadraticCurveTo(x - 20, 118 - h * 0.6, x + R() * 8, 118 - h); g.quadraticCurveTo(x + 20, 118 - h * 0.5, x + 22, 118); fillC(g, i % 2 ? "#ff7a1a" : "#ffb21e"); }
  for (let i = 0; i < 3; i++) { const x = -40 + i * 40; g.beginPath(); g.moveTo(x - 10, 118); g.quadraticCurveTo(x, 70 - flare * 14, x + 10, 118); fillC(g, "#fff1a8"); }
  rr(g, -100, 118, 200, 16, 6); fillC(g, "#6b4a32");
  // искры треска
  const n = 6 + Math.round(flare * 8);
  for (let i = 0; i < n; i++) { const p = (u * 2 + hash(i)) % 1, a = -PI / 2 + (hash(i + 5) - 0.5) * 2.2; spark(g, Math.cos(a) * (40 + p * 150), 60 + Math.sin(a) * (40 + p * 150), 10 * (1 - p) + 3, "#ffd23c"); }
}
function stThink(g, u) { // Пушкин мечтает у лежанки: облачко мысли с санками
  g.save(); g.translate(-60, 60); g.scale(0.62, 0.62); pushkinHead(g, { mouth: "smile", lx: 0.8, blink: 0.25 }); g.restore();
  for (const [x, y, r] of [[40, -10, 12], [66, -40, 18]]) { circ(g, x, y, r); fillC(g, "#ffffff"); circ(g, x, y, r); strokeC(g, "#d9def5", 4); }
  g.save(); g.translate(110, -120 + Math.sin(u * TAU) * 6);
  for (const [x, y, r] of [[-60, 0, 48], [-10, -30, 58], [50, -10, 52], [70, 30, 40], [0, 34, 50], [-56, 36, 38]]) { circ(g, x, y, r); fillC(g, "#ffffff"); }
  g.save(); g.translate(4, 16); g.scale(0.22, 0.22); team(g, u, u); g.restore();
  g.restore();
}
function stMare(g, u) { // бурая кобылка в упряжи бьёт копытом
  g.save(); g.translate(-20, 150); g.scale(0.78, 0.78); mare(g, "stomp", u); g.restore();
  ellp(g, -20, 152, 170, 14); fillC(g, "rgba(40,30,90,0.18)");
  const kk = Math.max(0, Math.sin(u * TAU)); if (kk < 0.25 && Math.cos(u * TAU) > 0) for (let i = 0; i < 4; i++) spark(g, 30 + i * 18, 146 - hash(i) * 26, 9, "#ffffff");
}
function stHeart(g, u) {
  const b = 1 + 0.08 * Math.max(0, Math.sin(u * TAU * 2));
  g.save(); g.scale(b, b);
  g.beginPath(); g.moveTo(0, 120); g.bezierCurveTo(-170, 10, -120, -130, 0, -60); g.bezierCurveTo(120, -130, 170, 10, 0, 120); fillC(g, "#ff4f8b");
  gloss(g, -60, -50, 34, 16, 0.5); g.restore();
}
function stPin(g, col = "#ff4f8b") { // метка на карте
  g.beginPath(); g.moveTo(0, 60); g.bezierCurveTo(-60, -10, -50, -70, 0, -70); g.bezierCurveTo(50, -70, 60, -10, 0, 60); fillC(g, col);
  circ(g, 0, -24, 20); fillC(g, "#ffffff");
}
function stTresk(g, u) { // надпись-взрыв «ТРЕСК!»
  g.beginPath(); for (let i = 0; i < 16; i++) { const r = i % 2 ? 80 : 130 + hash(i) * 20, a = (i * TAU) / 16; g[i ? "lineTo" : "moveTo"](Math.cos(a) * r * 1.5, Math.sin(a) * r * 0.8); } g.closePath(); fillC(g, "#ffd23c");
  stkText(g, "ТРЕСК!", 0, 4, 64, "#e2402f", "#ffffff", 12);
}
