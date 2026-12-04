// ---------- Вложения на весь экран и экран блокировки ----------

// падающий снег: детерминированные частицы; wind — снос по x, n — плотность
function snowfall(g, t, n, wind, spd, sizeK = 1, alpha = 0.9, w = W, h = H) {
  g.save(); g.fillStyle = "#ffffff";
  for (let i = 0; i < n; i++) {
    const r = (2 + hash(i) * 5) * sizeK, sp = spd * (0.6 + hash(i + 3) * 0.8);
    const y = ((hash(i + 7) * (h + 100) + t * sp) % (h + 100)) - 50;
    const x = ((hash(i + 11) * (w + 400) + t * wind * (0.7 + hash(i + 5) * 0.6) + Math.sin(t * 1.3 + i) * 30) % (w + 400) + (w + 400)) % (w + 400) - 200;
    g.globalAlpha = alpha * (0.5 + hash(i + 13) * 0.5); circ(g, x, y, r); g.fill();
  }
  g.restore();
}

// экран блокировки: часы, дата, уведомление. note 0…1 — баннер выезжает, tap 0…1 — касание
function lockScreen(g, t, note, tap) {
  const gr = g.createLinearGradient(0, 0, 0, H); gr.addColorStop(0, "#3b4fd8"); gr.addColorStop(0.6, "#8d7bff"); gr.addColorStop(1, "#ffb0d0"); g.fillStyle = gr; g.fillRect(0, 0, W, H);
  // холмы и ёлки на заставке телефона
  g.beginPath(); g.moveTo(0, 860); g.quadraticCurveTo(480, 760, 980, 850); g.quadraticCurveTo(1460, 930, 1920, 820); g.lineTo(1920, 1080); g.lineTo(0, 1080); fillC(g, "#f1f4ff");
  g.beginPath(); g.moveTo(0, 960); g.quadraticCurveTo(700, 900, 1920, 980); g.lineTo(1920, 1080); g.lineTo(0, 1080); fillC(g, "#dfe6ff");
  for (const [x, s] of [[180, 1], [300, 0.7], [1600, 0.9], [1740, 1.2]]) { g.beginPath(); g.moveTo(x, 860 - 220 * s); g.lineTo(x + 80 * s, 870); g.lineTo(x - 80 * s, 870); fillC(g, "#2f6b5a"); g.beginPath(); g.moveTo(x, 860 - 220 * s); g.lineTo(x + 30 * s, 860 - 150 * s); g.lineTo(x - 30 * s, 860 - 150 * s); fillC(g, "#ffffff"); }
  snowfall(g, t, 120, 30, 70);
  g.textAlign = "center"; g.textBaseline = "middle"; g.fillStyle = "#ffffff";
  g.font = font(34, 800); g.fillText("3 ноября 1829", W / 2, 170);
  g.font = font(220, 800); g.fillText("08:01", W / 2, 320);
  // уведомление
  if (note > 0.001) {
    const y = lerp(-200, 520, note), w = 980, h = 170, x = W / 2 - w / 2;
    g.save(); g.translate(W / 2, y + h / 2); const s = 1 - 0.04 * tap; g.scale(s, s); g.translate(-W / 2, -(y + h / 2));
    g.shadowColor = "rgba(20,20,80,0.3)"; g.shadowBlur = 40; g.shadowOffsetY = 16;
    rr(g, x, y, w, h, 44); fillC(g, "rgba(255,255,255,0.92)"); g.shadowColor = "transparent";
    avatarPushkin(g, x + 92, y + h / 2, 58);
    g.textAlign = "left"; g.font = font(34, 800); g.fillStyle = INK; g.fillText("А. С. Пушкин", x + 180, y + 52);
    g.font = font(52, 800); g.fillStyle = BLUE2; g.fillText("Зимнее утро", x + 180, y + 112);
    g.font = font(26, 700); g.fillStyle = GREY; g.textAlign = "right"; g.fillText("1829 · сейчас", x + w - 40, y + 52);
    g.restore();
  }
  if (tap > 0.001 && tap < 1) { g.save(); g.globalAlpha = 1 - tap; circ(g, W / 2 + 120, 610, 40 + tap * 80); fillC(g, "rgba(255,255,255,0.6)"); g.restore(); }
}

// ---- Вчерашний вечер: вьюга, мгла, бледная луна, красавица грустит у окна. cam: {x, y, z} ----
function sadGirl(g, t, part = "all") {
  if (part !== "arms") {
  // плечи и шаль
  g.beginPath(); g.moveTo(-210, 230); g.quadraticCurveTo(-200, 40, 0, 20); g.quadraticCurveTo(200, 40, 210, 230); g.closePath(); fillC(g, DRESS);
  g.beginPath(); g.moveTo(-190, 120); g.quadraticCurveTo(0, 0, 190, 120); g.lineTo(150, 170); g.quadraticCurveTo(0, 80, -150, 170); g.closePath(); fillC(g, SHAWL2);
  // голова чуть наклонена, взгляд в окно (вправо), подбородок на руках
  g.save(); g.translate(8, -96 + Math.sin(t * 0.8) * 3); g.rotate(0.12); g.scale(0.9, 0.9); girlHead(g, { eyes: 0.75, sad: 1, lx: 1 }); g.restore();
  }
  if (part === "body") return;
  // руки сложены на подоконнике: обе видны, кисти под подбородком
  g.beginPath(); g.moveTo(-200, 150); g.quadraticCurveTo(-150, 220, -30, 210); strokeC(g, DRESS2, 58);
  g.beginPath(); g.moveTo(200, 150); g.quadraticCurveTo(150, 226, 30, 214); strokeC(g, DRESS, 58);
  ellp(g, -26, 200, 34, 26); fillC(g, SKIN); ellp(g, 26, 206, 34, 26); fillC(g, SKIN2);
}
function blizzardScene(g, t, cam, moon) {
  g.save();
  g.translate(W / 2, H / 2); g.scale(cam.z, cam.z); g.translate(-W / 2 - cam.x, -H / 2 - cam.y);
  // комната: тёмные обои
  g.fillStyle = "#2a2346"; g.fillRect(-400, -400, W + 800, H + 800);
  g.save(); g.globalAlpha = 0.12; for (let x = -400; x < W + 400; x += 90) { g.fillStyle = "#8f7af0"; g.fillRect(x, -400, 30, H + 800); } g.restore();
  // окно
  const WX = 700, WY = 110, WW = 1060, WH = 700;
  g.save(); rr(g, WX, WY, WW, WH, 24); g.clip();
  const sk = g.createLinearGradient(0, WY, 0, WY + WH); sk.addColorStop(0, "#1b2240"); sk.addColorStop(1, "#4a5178"); g.fillStyle = sk; g.fillRect(WX, WY, WW, WH);
  // бледная луна сквозь тучи
  const mx = WX + 760, my = WY + 190;
  g.save(); g.globalAlpha = 0.25 + 0.75 * moon; const mg = g.createRadialGradient(mx, my, 10, mx, my, 220); mg.addColorStop(0, "rgba(255,240,170,0.7)"); mg.addColorStop(1, "rgba(255,240,170,0)"); g.fillStyle = mg; g.fillRect(mx - 240, my - 240, 480, 480);
  circ(g, mx, my, 76); fillC(g, "#f2e39a"); circ(g, mx - 22, my - 14, 14); fillC(g, "rgba(200,180,90,0.5)"); circ(g, mx + 24, my + 22, 10); fillC(g, "rgba(200,180,90,0.5)"); g.restore();
  // мрачные тучи едут и закрывают луну
  for (let i = 0; i < 7; i++) {
    const x = ((i * 300 + t * (40 + i * 8)) % (WW + 600)) + WX - 300, y = WY + 60 + (i % 3) * 110;
    g.save(); g.globalAlpha = 0.85; for (const [dx, dy, r] of [[0, 0, 90], [80, -30, 110], [170, 0, 90], [90, 30, 100]]) { circ(g, x + dx, y + dy, r); fillC(g, i % 2 ? "#2c3256" : "#363d66"); } g.restore();
  }
  // мгла: полосы тумана
  for (let i = 0; i < 4; i++) { g.save(); g.globalAlpha = 0.22; ellp(g, WX + ((t * 60 + i * 400) % (WW + 600)) - 300, WY + 300 + i * 90, 420, 40); fillC(g, "#c9cfe8"); g.restore(); }
  // ветка ели у окна качается
  g.save(); g.translate(WX + 40, WY + 520); g.rotate(Math.sin(t * 3) * 0.08);
  g.beginPath(); g.moveTo(0, 0); g.lineTo(380, -60); strokeC(g, "#1d2b2a", 12); for (let k = 0; k < 9; k++) { g.beginPath(); g.moveTo(40 * k, -6 * k); g.lineTo(40 * k + 30, -6 * k + 50); g.moveTo(40 * k, -6 * k); g.lineTo(40 * k + 30, -6 * k - 50); strokeC(g, "#243d3a", 9); }
  g.restore();
  // вьюга: косой снег с завихрениями
  g.translate(WX, WY); snowfall(g, t, 320, 520, 380, 1.1, 0.9, WW, WH);
  for (let i = 0; i < 6; i++) { const cx = (hash(i) * WW + t * 300) % WW, cy = hash(i + 4) * WH; g.save(); g.globalAlpha = 0.35; g.beginPath(); g.arc(cx, cy, 50 + i * 6, t * 4 + i, t * 4 + i + 4); strokeC(g, "#ffffff", 4); g.restore(); }
  g.restore();
  // рама
  rr(g, WX - 20, WY - 20, WW + 40, WH + 40, 34); strokeC(g, "#e9d2a8", 26);
  g.fillStyle = "#e9d2a8"; g.fillRect(WX + WW / 2 - 9, WY, 18, WH); g.fillRect(WX, WY + WH * 0.45, WW, 18);
  // подоконник
  rr(g, 380, WY + WH + 10, 1460, 60, 14); fillC(g, "#c79a6a"); rr(g, 380, WY + WH + 10, 1460, 16, 8); fillC(g, "#e4b98a");
  // свеча на подоконнике — мерцает
  rr(g, 1660, WY + WH - 70, 36, 82, 8); fillC(g, "#f4efe6");
  const fl = 1 + 0.15 * Math.sin(t * 17) + 0.1 * Math.sin(t * 23);
  ellp(g, 1678, WY + WH - 96, 13 * fl, 26 * fl); fillC(g, "#ffb21e"); ellp(g, 1678, WY + WH - 90, 6, 12); fillC(g, "#fff2b0");
  // красавица: руки на подоконнике
  g.save(); g.translate(520, WY + WH - 150); sadGirl(g, t, "body"); g.restore();
  // стол у окна: красавица сидит за ним, руки лежат на столешнице
  rr(g, 250, WY + WH + 50, 560, 400, 16); fillC(g, "#8a5a3a"); rr(g, 236, WY + WH + 40, 588, 34, 12); fillC(g, "#b07a4e"); rr(g, 236, WY + WH + 40, 588, 10, 6); fillC(g, "#cf9a68");
  g.save(); g.translate(520, WY + WH - 150); sadGirl(g, t, "arms"); g.restore();
  g.restore();
}

// ---- Утро за окном: небо, снег коврами, прозрачный лес, ель в инее, речка подо льдом ----
// cam.y — панорама по миру высотой 1700 (0 — небо, 620 — снег и лес, 620 — речка)
function morningScene(g, t, cam, sparkle) {
  g.save(); g.translate(W / 2, H / 2); g.scale(cam.z, cam.z); g.translate(-W / 2 - cam.x, -H / 2 - cam.y);
  const sk = g.createLinearGradient(0, -200, 0, 900); sk.addColorStop(0, "#1f6fe0"); sk.addColorStop(0.6, "#64b4ff"); sk.addColorStop(1, "#dff3ff"); g.fillStyle = sk; g.fillRect(-500, -500, W + 1000, 1500);
  // солнце с лучами
  g.save(); g.translate(1450, 170); g.rotate(t * 0.1);
  for (let i = 0; i < 14; i++) { g.save(); g.rotate((i * TAU) / 14); g.beginPath(); g.moveTo(-26, 130); g.lineTo(0, 260 + (i % 2) * 50); g.lineTo(26, 130); fillC(g, "rgba(255,236,150,0.55)"); g.restore(); }
  g.restore(); circ(g, 1450, 170, 110); fillC(g, "#ffe066"); gloss(g, 1410, 130, 44, 20, 0.5);
  // облачка
  for (let i = 0; i < 3; i++) { const x = ((200 + i * 600 + t * 18) % 2400) - 200, y = 120 + i * 70; for (const [dx, dy, r] of [[0, 0, 50], [60, -20, 64], [130, 0, 50]]) { circ(g, x + dx, y + dy, r); fillC(g, "#ffffff"); } }
  // снежные холмы-ковры с узором
  const hill = (y0, amp, col, ph) => { g.beginPath(); g.moveTo(-500, y0); for (let x = -500; x <= W + 500; x += 40) g.lineTo(x, y0 - amp * Math.sin(x * 0.003 + ph)); g.lineTo(W + 500, 2000); g.lineTo(-500, 2000); g.closePath(); fillC(g, col); };
  hill(700, 50, "#e8f1ff", 0.5);
  // прозрачный лес чернеет: голые деревья тонкими линиями
  for (let i = 0; i < 46; i++) {
    const x = -300 + i * 56 + hash(i) * 30, y = 700 - 50 * Math.sin(x * 0.003 + 0.5) + 6, h = 150 + hash(i + 3) * 120, sw = Math.sin(t * 1.2 + i) * 0.03;
    g.save(); g.translate(x, y); g.rotate(sw); g.lineCap = "round";
    g.beginPath(); g.moveTo(0, 0); g.lineTo(0, -h); strokeC(g, "#1d2238", 7);
    for (let k = 0; k < 5; k++) { const yy = -h * (0.35 + k * 0.13), d = k % 2 ? 1 : -1; g.beginPath(); g.moveTo(0, yy); g.lineTo(d * h * 0.22, yy - h * 0.18); strokeC(g, "#1d2238", 3.5); }
    g.restore();
  }
  hill(780, 40, "#ffffff", 2.1);
  // узор «ковра» на снегу: ромбы
  g.save(); g.globalAlpha = 0.16; g.strokeStyle = "#8fb6ff"; g.lineWidth = 3;
  for (let y = 840; y < 1200; y += 70) for (let x = -300; x < W + 300; x += 120) { g.beginPath(); g.moveTo(x, y - 24); g.lineTo(x + 40, y); g.lineTo(x, y + 24); g.lineTo(x - 40, y); g.closePath(); g.stroke(); }
  g.restore();
  // ель сквозь иней зеленеет
  g.save(); g.translate(300, 1150); const es = 1;
  for (let k = 0; k < 5; k++) { const y = -k * 110, w = 230 - k * 40; g.beginPath(); g.moveTo(-w, y); g.lineTo(0, y - 170); g.lineTo(w, y); g.closePath(); fillC(g, k % 2 ? "#2f8a5c" : "#267a50"); g.beginPath(); g.moveTo(-w, y); g.quadraticCurveTo(0, y - 40, w, y); g.lineTo(w * 0.7, y - 14); g.quadraticCurveTo(0, y - 50, -w * 0.7, y - 14); g.closePath(); fillC(g, "#f4fbff"); }
  rr(g, -26, 0, 52, 80, 8); fillC(g, "#6b4226");
  for (let i = 0; i < 22; i++) spark(g, -180 + hash(i) * 360, -500 + hash(i + 2) * 520, 6 + 6 * Math.abs(Math.sin(t * 3 + i)), "#ffffff");
  g.restore();
  // речка подо льдом блестит: лёд с трещинками, бегущие блики, камыш у берега
  g.save(); g.beginPath(); g.moveTo(-500, 1270); g.bezierCurveTo(400, 1220, 1200, 1330, W + 500, 1250); g.lineTo(W + 500, 1430); g.bezierCurveTo(1200, 1500, 400, 1380, -500, 1450); g.closePath();
  const ig = g.createLinearGradient(0, 1230, 0, 1460); ig.addColorStop(0, "#b9e8ff"); ig.addColorStop(0.5, "#7cc6f2"); ig.addColorStop(1, "#4d9fe0"); g.fillStyle = ig; g.fill(); g.clip();
  g.strokeStyle = "rgba(255,255,255,0.7)"; g.lineWidth = 3; g.lineCap = "round";
  for (let i = 0; i < 16; i++) { const x = hash(i + 300) * W, y = 1280 + hash(i + 301) * 150; g.beginPath(); g.moveTo(x, y); g.lineTo(x + 40, y + 16); g.lineTo(x + 70, y + 8); g.moveTo(x + 40, y + 16); g.lineTo(x + 52, y + 40); g.stroke(); }
  for (let i = 0; i < 9; i++) { const x = ((i * 280 + t * 200) % (W + 800)) - 400; g.save(); g.globalAlpha = 0.85; g.translate(x, 1340); g.rotate(-0.5); g.fillStyle = "#ffffff"; g.fillRect(-14, -140, 28, 280); g.fillRect(36, -140, 9, 280); g.restore(); }
  for (let i = 0; i < 14; i++) { const x = hash(i + 320) * W, y = 1270 + hash(i + 321) * 170, a = Math.max(0, Math.sin(t * 5 + i * 2.1)); spark(g, x, y, 6 + 22 * a, "#ffffff"); }
  g.restore();
  // ближний берег: сугробы с голубой тенью и камыш кучками
  for (let i = 0; i < 7; i++) { const x = -200 + i * 360, y = 1540 + (i % 2) * 40; ellp(g, x, y + 22, 280, 80); fillC(g, "#cfe0fb"); ellp(g, x - 24, y, 260, 66); fillC(g, "#ffffff"); gloss(g, x - 80, y - 30, 90, 14, 0.6); }
  // блеск снега
  for (let i = 0; i < 70; i++) { const x = hash(i + 40) * W, y = 800 + hash(i + 80) * 760; const a = Math.max(0, Math.sin(t * 4 + i * 1.7)); if (y > 1250 && y < 1420) continue; spark(g, x, y, (5 + 14 * a) * sparkle, "#ffffff"); }
  g.restore();
}

// ---- Карта: геопозиция, санки мчатся по маршруту через поля, лес, к берегу ----
const ROUTE = [[300, 760], [700, 700], [1100, 760], [1500, 640], [1900, 720], [2300, 620], [2700, 700], [2980, 660]];
const MAP_W = 3560;
// длина пути по маршруту: фаза галопа = пройденный путь / длина шага (копыта не скользят)
const ROUTE_LUT = (() => { const a = [0]; let p = routeAt(0); for (let i = 1; i <= 1000; i++) { const q = routeAt(i / 1000); a.push(a[i - 1] + Math.hypot(q[0] - p[0], q[1] - p[1])); p = q; } return a; })();
const routeLen = (u) => { const f = clamp(u) * 1000, i = Math.floor(f); return i >= 1000 ? ROUTE_LUT[1000] : lerp(ROUTE_LUT[i], ROUTE_LUT[i + 1], f - i); };
const STRIDE = 250;
function routeAt(u) {
  const n = ROUTE.length - 1, f = clamp(u) * n, i = Math.min(n - 1, Math.floor(f)), k = f - i;
  const a = ROUTE[i], b = ROUTE[i + 1], p0 = ROUTE[Math.max(0, i - 1)], p3 = ROUTE[Math.min(n, i + 2)];
  const cr = (x0, x1, x2, x3) => 0.5 * (2 * x1 + (-x0 + x2) * k + (2 * x0 - 5 * x1 + 4 * x2 - x3) * k * k + (-x0 + 3 * x1 - 3 * x2 + x3) * k * k * k);
  return [cr(p0[0], a[0], b[0], p3[0]), cr(p0[1], a[1], b[1], p3[1])];
}
function mapScene(g, t, prog, pins, camX) {
  g.save(); g.translate(-camX, 0);
  g.fillStyle = "#eef4ff"; g.fillRect(camX - 10, 0, W + 20, H);
  // поля пустые: прямоугольники с бороздами под снегом
  for (const [x, y, w, h] of [[200, 820, 520, 220], [760, 300, 460, 260], [1150, 840, 520, 200]]) { rr(g, x, y, w, h, 30); fillC(g, "#f9fbff"); g.save(); rr(g, x, y, w, h, 30); g.clip(); g.globalAlpha = 0.25; for (let k = 0; k < 12; k++) { g.beginPath(); g.moveTo(x + k * 50, y); g.lineTo(x + k * 50 - 60, y + h); strokeC(g, "#b7c8ef", 4); } g.restore(); }
  // леса
  // холмики со снежной тенью
  for (let i = 0; i < 14; i++) { const x = hash(i + 200) * 3200, y = 80 + hash(i + 201) * 950; ellp(g, x, y, 170, 60); fillC(g, "rgba(150,175,235,0.18)"); ellp(g, x - 20, y - 12, 150, 44); fillC(g, "#f8fbff"); }
  // лес: ёлки и голые деревья значками, рисуем сверху вниз (дальние раньше)
  const trees = [];
  for (let i = 0; i < 70; i++) trees.push([1560 + hash(i) * 1000, 120 + hash(i + 1) * 430, i % 3]);
  for (let i = 0; i < 30; i++) trees.push([1620 + hash(i + 70) * 900, 860 + hash(i + 71) * 180, i % 2]);
  for (let i = 0; i < 16; i++) trees.push([60 + hash(i + 120) * 1300, 100 + hash(i + 121) * 120, 0]);
  trees.sort((a, b) => a[1] - b[1]);
  for (const [x, y, k] of trees) {
    ellp(g, x + 8, y + 4, 34, 10); fillC(g, "rgba(40,60,120,0.16)");
    if (k === 2) { g.lineCap = "round"; g.beginPath(); g.moveTo(x, y); g.lineTo(x, y - 74); g.moveTo(x, y - 40); g.lineTo(x - 18, y - 58); g.moveTo(x, y - 52); g.lineTo(x + 16, y - 70); strokeC(g, "#1f2338", 5); }
    else { g.beginPath(); g.moveTo(x, y - 86); g.lineTo(x + 34, y - 6); g.lineTo(x - 34, y - 6); g.closePath(); fillC(g, k ? "#2f8a5c" : "#267a50"); g.beginPath(); g.moveTo(x, y - 86); g.lineTo(x + 16, y - 50); g.quadraticCurveTo(x, y - 58, x - 16, y - 50); g.closePath(); fillC(g, "#ffffff"); rr(g, x - 5, y - 8, 10, 12, 2); fillC(g, "#6b4226"); }
  }
  // река и берег
  g.beginPath(); g.moveTo(3260, -50); g.bezierCurveTo(3160, 300, 3460, 600, 3310, 1150); g.lineTo(3560, 1150); g.bezierCurveTo(3710, 600, 3410, 300, 3510, -50); g.closePath(); fillC(g, "#9fdcff");
  for (let i = 0; i < 6; i++) { g.save(); g.globalAlpha = 0.7; g.translate(3370 + Math.sin(i) * 60, 120 + i * 170); g.rotate(-0.6); g.fillStyle = "#ffffff"; g.fillRect(-6, -40, 12, 80); g.restore(); }
  // изба в начале пути
  g.save(); g.translate(240, 640); rr(g, -60, -40, 120, 80, 8); fillC(g, "#a3653a"); g.beginPath(); g.moveTo(-80, -40); g.lineTo(0, -110); g.lineTo(80, -40); fillC(g, "#ffffff"); rr(g, -18, -20, 36, 30, 4); fillC(g, "#ffd23c"); g.restore();
  // маршрут пунктиром и пройденная часть
  g.lineCap = "round"; g.setLineDash([2, 26]);
  g.beginPath(); for (let i = 0; i <= 100; i++) { const p = routeAt(i / 100); g[i ? "lineTo" : "moveTo"](p[0], p[1]); } strokeC(g, "#7f8bd6", 14);
  g.setLineDash([]);
  g.beginPath(); for (let i = 0; i <= 100 * prog; i++) { const p = routeAt(i / 100); g[i ? "lineTo" : "moveTo"](p[0], p[1]); } strokeC(g, "#2f6ff0", 14);
  // метки
  const P = [[860, 420, "поля", "#2f6ff0"], [1960, 290, "леса", "#22a35a"], [3140, 270, "берег", "#ff4f8b"]];
  P.forEach(([x, y, lab, col], i) => {
    const k = pins[i]; if (k <= 0.001) return;
    g.save(); g.translate(x, y); g.scale(k, k);
    stk(g, "pin" + i, 140, (c) => { stPin(c, col); if (i === 2) { c.save(); c.translate(0, -24); c.scale(0.12, 0.12); stHeart(c, 0); c.restore(); } }, 0, -40, 1, 0, 1, 8);
    g.font = font(34, 800); const w = g.measureText(lab).width + 36; rr(g, -w / 2, 40, w, 50, 25); fillC(g, "#ffffff"); g.fillStyle = col; g.textAlign = "center"; g.textBaseline = "middle"; g.fillText(lab, 0, 66);
    g.restore();
  });
  // санки по маршруту: снежная пыль позади
  const p = routeAt(prog), q = routeAt(Math.min(1, prog + 0.006)), q0 = routeAt(Math.max(0, prog - 0.006));
  for (let i = 0; i < 18; i++) { const d = (t * 3 + hash(i)) % 1; g.save(); g.globalAlpha = 0.7 * (1 - d); circ(g, p[0] - 140 - d * 160, p[1] - 10 - d * 50 + hash(i + 3) * 30, 8 + d * 18); fillC(g, "#ffffff"); g.restore(); }
  g.save(); g.translate(p[0], p[1]); g.rotate(clamp(Math.atan2(q[1] - q0[1], q[0] - q0[0]), -0.25, 0.25) * 0.6); g.scale(0.62, 0.62);
  ellp(g, 0, 0, 420, 24); fillC(g, "rgba(40,50,120,0.18)");
  team(g, t, (routeLen(prog) / STRIDE) % 1, { mode: "gallop", settle: ease(inv(0.972, 1.0, prog)) });
  g.restore();
  g.restore();
}
