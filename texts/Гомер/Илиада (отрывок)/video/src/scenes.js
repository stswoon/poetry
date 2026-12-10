// ---------- Сцены: бегуны, камера, вставки ----------
const HS = 1.15;            // масштаб героев в мире
const FEET_H = 40, FEET_A = 70; // линия ног Гектора и Ахилла (Ахилл чуть ближе к зрителю)
const VH = 430, VA = 760;   // скорость бега, px/с
// плавный разгон: путь за τ секунд со скоростью v после разгона acc
const runDist = (tau, v, acc) => (tau <= 0 ? 0 : tau < acc ? (v * tau * tau) / (2 * acc) : v * (tau - acc / 2));
const softMin = (a, b, k = 90) => -k * Math.log(Math.exp(-a / k) + Math.exp(-b / k));
function XH(t) { return runDist(t - EV.flee, VH, 0.6); }
function gapAt(t) { return 640 + 90 * Math.sin(t * 0.7) + 60 * Math.sin(t * 1.9); }
function XA(t) {
  if (t < EV.walk0) return -1500;
  if (t < EV.walk1) return lerp(-1500, -460, inv(EV.walk0, EV.walk1, t) * 0.85 + easeOut(inv(EV.walk0, EV.walk1, t)) * 0.15);
  if (t < EV.dash) return -460;
  return softMin(-460 + runDist(t - EV.dash, VA, 0.45), XH(t) - gapAt(t));
}
const XM = (t) => (XA(t) + XH(t)) / 2;

function initWorld() {
  LM.gates = [0];
  LM.hill = XM(EV.holma) + 260;
  LM.fig = XM(EV.smok) + 820;
  LM.twinHot = XM(EV.dva + 0.9) - 260;
  LM.twinCold = LM.twinHot + 620;
  LM.hot = [68.4, 70.6, 72.8].map((tt) => XM(tt) + 240);
  LM.cold = [75.6, 77.8, 80.0].map((tt) => XM(tt) + 240);
  LM.stones = [];
}

// ---- состояние героев в момент t
function heroes(t) {
  const xa = XA(t), xh = XH(t);
  const ach = { hero: "ach", x: xa, y: FEET_A, s: HS, dir: 1, t, spear: true, expr: "determined" };
  if (t < EV.walk1) { ach.pose = "walk"; ach.phase = -xa / (80 * HS); ach.spearShoulder = 1; }
  else if (t < EV.dash) { ach.pose = "walk"; ach.phase = 0.25; ach.spearShoulder = 1; ach.spearWob = 1; ach.wind = 0.5; }
  else { ach.pose = "run"; ach.phase = -xa / (120 * HS); ach.wind = 1; }
  if (t > EV.enyal - 0.1 && t < EV.dash) ach.glowEyes = 0.9 * win(t, EV.enyal - 0.1, EV.hector, 0.3, 0.4);
  if (t >= EV.dash && t < EV.dash + 1.6) ach.expr = "yell";
  if (t >= EV.silneyshy - 0.3 && t < EV.silneyshy + 1.4) ach.expr = "yell";
  const hec = { hero: "hec", x: xh, y: FEET_H, s: HS, t, spear: true };
  if (t < EV.trepet - 0.3) { hec.pose = "stand"; hec.dir = -1; hec.expr = "normal"; }
  else if (t < EV.flee) { hec.pose = "tremble"; hec.dir = -1; hec.expr = "shock"; hec.sweat = 1; hec.spear = false; }
  else { hec.pose = "run"; hec.dir = 1; hec.phase = -xh / (120 * HS); hec.lookBack = Math.sin(t * 1.3) > -0.3; hec.expr = "scared"; hec.sweat = 1; hec.wind = 1; }
  return { ach, hec };
}

// ---- камера
function camAt(t) {
  const xa = XA(t), xh = XH(t), xm = (xa + xh) / 2;
  if (t < EV.L1) return { x: lerp(0, -80, ease(inv(0, EV.L1, t))), y: -250, z: 0.78 };
  if (t < EV.spear) {
    const u = ease(inv(EV.L2 - 0.2, EV.enyal, t));
    return { x: lerp(lerp(-80, -320, ease(inv(EV.L1, EV.walk1, t))), -440, u), y: lerp(-250, -300, u), z: lerp(0.78, 1.3, u) };
  }
  if (t < EV.glow) return { x: -455, y: -178 + 6 * Math.sin(t * 2), z: 2.5 + 0.12 * inv(EV.spear, EV.glow, t) };
  if (t < EV.hector) { const u = inv(EV.glow, EV.hector, t); return { x: -330, y: -300, z: lerp(1.08, 1.28, ease(u)) }; }
  if (t < EV.flee) return { x: 30, y: -175, z: 1.75 + 0.1 * inv(EV.hector, EV.flee, t) };
  if (t < EV.dash) { const u = ease(inv(EV.flee, EV.flee + 1.6, t)); return { x: xh + lerp(-20, 140, u), y: lerp(-175, -250, u), z: lerp(1.85, 1.05, u) }; }
  if (t < EV.panel0 - 1.2) return { x: xa + 260, y: -240, z: 1.12 };
  const base = { x: xm + 40, y: -250, z: 0.8 };
  if (t < EV.side0) { const u = ease(inv(EV.panel0 - 1.2, EV.panel0, t)); return { x: lerp(xa + 260, base.x, u), y: -250, z: lerp(1.12, 0.8, u) }; }
  if (t < EV.spring0) return { x: xm + 40 + 40 * Math.sin(t * 0.4), y: -250, z: 0.8 + 0.04 * Math.sin(t * 0.5) };
  if (t < EV.hot) { const u = ease(inv(EV.L18 - 0.4, EV.L18 + 0.8, t)); return { x: xm + 40, y: lerp(-250, -230, u), z: lerp(0.8, 0.68, u) }; }
  if (t < EV.bars0) return { x: xm + 60, y: -235, z: 0.82 + 0.05 * Math.sin(t * 0.6) };
  if (t < EV.prize0) return { x: xm + 20, y: -255, z: 0.92 };
  return { x: xm + 30, y: -265, z: 0.86 + 0.04 * Math.sin(t * 0.5) };
}

// ---- мир с бегунами
function drawWorldShot(g, t, opt = {}) {
  const c = camAt(t); CAM.x = c.x; CAM.y = c.y; CAM.z = c.z;
  const warm = opt.warm || 0;
  drawSky(g, t, warm);
  if (opt.sun) sunRays(g, opt.sun[0], opt.sun[1], 80, t, opt.sunA);
  drawClouds(g, t, CAM.x * 0.2);
  drawFar(g, 0.35);
  drawWall(g);
  if (LM.hill) drawHill(g, LM.hill);
  if (LM.fig) drawFig(g, LM.fig, t, 0.6 + 1.4 * win(t, EV.smok - 0.4, EV.L16 + 1, 0.3, 0.6));
  drawGround(g, t);
  const vis = (X) => Math.abs(X - CAM.x) < 960 / CAM.z + 400;
  if (vis(LM.twinHot)) drawSpring(g, LM.twinHot, "hot", t);
  if (vis(LM.twinCold)) drawSpring(g, LM.twinCold, "cold", t);
  for (const X of LM.hot) if (vis(X)) drawSpring(g, X, "hot", t);
  for (const X of LM.cold) if (vis(X)) drawSpring(g, X, "cold", t);
  // пар над тёплыми водоёмами (в мире)
  camSet(g, 1);
  for (const X of [LM.twinHot, ...LM.hot]) if (vis(X)) for (let i = 0; i < 3; i++) { const u = (t * 0.45 + i / 3) % 1; steamCloud(g, X + Math.sin(t + i) * 30, WALL_BASE - 10 - u * 220, 40 + u * 50, 0.55 * (1 - u)); }
  const { ach, hec } = heroes(t);
  // пламя и аура за Ахиллом (экранные координаты)
  reset(g);
  if (opt.aura) { const p = toS(ach.x, ach.y); aresAura(g, p[0], p[1], CAM.z * HS * 0.9, t, opt.aura); }
  if (opt.flames) { const p = toS(ach.x, ach.y); flames(g, p[0] - 10 * CAM.z, p[1], CAM.z * HS * 1.1, t, opt.flames); }
  camSet(g, 1);
  // пыль из-под ног
  if (t > EV.flee) for (const h of [hec, ach]) if (h.pose === "run") { const ph = ((-h.phase % 1) + 1) % 1; dustPuff(g, h.x - 30, h.y, ph, 0.9); }
  chibiDraw(g, hec);
  chibiDraw(g, ach);
  reset(g);
  return { ach, hec };
}

// ---- вставка: сокол и голубка в горах (строки 9–12)
function falconPanel(g, t, k) {
  const pw = 1720, ph = 760, px = 100, py = 60 - (1 - k) * 900;
  panelFrame(g, px, py, pw, ph, -0.012, (g2, w, h) => {
    const gr = g2.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, "#4f8fd0"); gr.addColorStop(1, "#cfe8f6"); g2.fillStyle = gr; g2.fillRect(0, 0, w, h);
    const u = inv(EV.panel0, EV.panel1, t), pan = u * 900;
    // горы в три плана
    [["#a9c4dc", 0.2, 420, 160], ["#86a7c4", 0.45, 520, 210], ["#5f86a8", 0.8, 640, 240]].forEach(([col, par, base, amp], li) => {
      g2.fillStyle = col; g2.beginPath(); g2.moveTo(0, h);
      for (let x = -200; x <= w + 200; x += 100) { const X = x + pan * par, hh = amp * (0.5 + 0.5 * Math.sin(X * 0.004 + li * 2) * Math.cos(X * 0.0017 + li)); g2.lineTo(x - ((pan * par) % 100), base - hh); }
      g2.lineTo(w, h); g2.closePath(); g2.fill();
      g2.lineWidth = li === 2 ? 4 : 2.5; g2.strokeStyle = li === 2 ? INK : "rgba(43,27,23,.45)"; g2.stroke();
    });
    for (let i = 0; i < 4; i++) cloud(g2, ((i * 520 - pan * 0.3) % 2200 + 2200) % 2200 - 200, 110 + (i % 2) * 90, 0.6, 0.9);
    // голубка мечется зигзагом, сокол за ней
    const zig = t > EV.mechetsya - 0.2 ? Math.sin((t - EV.mechetsya) * 5.2) * 150 * win(t, EV.mechetsya - 0.2, EV.panel1, 0.4, 0.3) : 0;
    const dx = 1060 + Math.sin(t * 0.8) * 80, dy = 330 + zig + Math.sin(t * 2.3) * 20;
    const lunge = win(t, EV.shvatit - 0.5, EV.rvetsya + 0.4, 0.4, 0.5);
    const fx = 560 + Math.sin(t * 0.8 + 0.6) * 60 + lunge * 230, fy = 330 + Math.sin((t - 0.35) * 5.2) * 150 * win(t, EV.mechetsya, EV.panel1, 0.6, 0.3) * 0.8 - 30;
    const dove = t > EV.golub - 0.6 ? 1 : 0;
    bird(g2, fx, fy, 1.9, 1, t * 2.6, "#8a6a4a", "#5a4026", "#e8b040", true);
    if (dove) { const tilt = zig * 0.002; g2.save(); g2.translate(dx, dy); g2.rotate(tilt); bird(g2, 0, 0, 1.5, 1, t * 3.4 + 0.3, "#f4f4fa", "#c8cad8", "#e88a7a", false); g2.restore(); }
    // когти мимо: голубка уходит вверх
    if (lunge > 0.05) { g2.save(); g2.globalAlpha = lunge; g2.strokeStyle = INK; g2.lineWidth = 5; for (let i = 0; i < 3; i++) { g2.beginPath(); g2.moveTo(fx + 60, fy + 20 + i * 8); g2.quadraticCurveTo(fx + 90, fy + 40 + i * 10, fx + 80, fy + 60 + i * 6); g2.stroke(); } g2.restore(); }
    const kiy = spr(t, EV.krikom - 0.05) * (1 - inv(EV.krikom + 1.3, EV.krikom + 1.6, t));
    sfxWord(g2, "КИИ!", fx + 40, fy - 140, 120, "#ffd23a", -0.12, kiy);
    const vzh = spr(t, EV.shvatit) * (1 - inv(EV.rvetsya + 0.3, EV.rvetsya + 0.6, t));
    sfxWord(g2, "ВЖУХ!", dx + 120, dy - 150, 96, "#7fd8ff", 0.1, vzh);
    motionStreaks(g2, t, 0.55);
    g2.setTransform(1, 0, 0, 1, 0, 0);
  });
}

// ---- флешбэк: мирные водоёмы (строки 23–26)
function flashback(g, t) {
  const u = inv(EV.flash0, EV.flash1, t);
  reset(g);
  const gr = g.createLinearGradient(0, 0, 0, H); gr.addColorStop(0, "#bfe0f2"); gr.addColorStop(0.6, "#fde7d6"); gr.addColorStop(1, "#fff4e2"); g.fillStyle = gr; g.fillRect(0, 0, W, H);
  const pan = u * 260;
  // море и корабли ахейцев (появляются на «ахейцы»)
  g.fillStyle = "#9fd0e6"; g.fillRect(0, 360, W, 120); g.strokeStyle = "rgba(43,27,23,.4)"; g.lineWidth = 3; g.beginPath(); g.moveTo(0, 360); g.lineTo(W, 360); g.stroke();
  const ships = ease(inv(EV.aheycy - 0.8, EV.aheycy + 0.4, t));
  for (let i = 0; i < 7; i++) {
    const sx = 160 + i * 250 - pan * 0.3, sy = 392 + (i % 2) * 18, s = 0.6 + (i % 3) * 0.12;
    if (ships <= 0) break;
    g.save(); g.globalAlpha = ships; g.translate(sx, sy + (1 - ships) * 30); g.scale(s, s);
    g.beginPath(); g.moveTo(-70, 0); g.lineTo(70, 0); g.lineTo(50, 22); g.lineTo(-56, 22); g.closePath(); ink(g, "#6a4a32", 3);
    g.beginPath(); g.moveTo(0, 0); g.lineTo(0, -90); g.lineWidth = 5; g.strokeStyle = INK; g.stroke();
    g.beginPath(); g.moveTo(4, -84); g.lineTo(54, -50); g.lineTo(4, -14); g.closePath(); ink(g, "#f6efe0", 3);
    g.restore();
  }
  // берег и водоёмы
  g.fillStyle = "#d8e8b4"; g.beginPath(); g.moveTo(0, 470); g.bezierCurveTo(500, 440, 1300, 500, W, 460); g.lineTo(W, H); g.lineTo(0, H); g.closePath(); g.fill();
  const pools = [[520 - pan, 780], [1400 - pan, 800]];
  for (const [x, y] of pools) {
    g.beginPath(); g.ellipse(x, y, 330, 92, 0, 0, TAU); ink(g, "#cfc6b4", 5);
    g.beginPath(); g.ellipse(x, y - 6, 280, 70, 0, 0, TAU); ink(g, "#bfe9f6", 4);
    for (let i = 0; i < 3; i++) { const r = (t * 0.4 + i / 3) % 1; g.globalAlpha = 1 - r; g.beginPath(); g.ellipse(x, y - 6, 60 + r * 200, 14 + r * 46, 0, 0, TAU); g.strokeStyle = "#ffffff"; g.lineWidth = 3; g.stroke(); g.globalAlpha = 1; }
    // блестящие одежды
    for (let i = 0; i < 3; i++) { const cx = x - 160 + i * 150, cy = y - 10 + Math.sin(t * 3 + i) * 4; g.beginPath(); g.moveTo(cx - 40, cy - 14); g.quadraticCurveTo(cx, cy - 24 + Math.sin(t * 4 + i) * 6, cx + 40, cy - 14); g.lineTo(cx + 34, cy + 16); g.quadraticCurveTo(cx, cy + 8, cx - 34, cy + 16); g.closePath(); ink(g, ["#ffffff", "#f6d0e0", "#d8ecff"][i], 3);
      sparkle(g, cx + 20, cy - 26, 14 * (0.5 + 0.5 * Math.sin(t * 6 + i * 2)), 1); }
  }
  // троянки и девочки
  const zh = ease(inv(EV.zheny - 0.6, EV.zheny + 0.4, t)) * 0 + 1;
  const ppl = [[300, 760, 1, 1, 0], [740, 770, -1, 1, 1], [1180, 790, 1, 1, 2], [1640, 790, -1, 1, 0], [620, 850, 1, 0.72, 1], [1500, 870, -1, 0.72, 2]];
  ppl.forEach(([x, y, d, s, kk], i) => { const pop = i < 4 ? 1 : ease(inv(EV.docheri - 0.5, EV.docheri + 0.3, t)); if (pop > 0) girlDraw(g, x - pan, y + (1 - pop) * 40, s * zh, d, kk, t + i * 0.7, 0.5 + 0.5 * Math.sin(t * 3 + i), s < 1); });
  // пастельная дымка, мягкая виньетка
  reset(g);
  const vg = g.createRadialGradient(960, 540, 300, 960, 540, 1100); vg.addColorStop(0, "rgba(255,240,250,0)"); vg.addColorStop(1, "rgba(255,214,232,.75)"); g.fillStyle = vg; g.fillRect(0, 0, W, H);
  // корабли на горизонте — тень на мирной картинке
  if (ships > 0) { g.fillStyle = `rgba(60,40,80,${0.18 * ships})`; g.fillRect(0, 0, W, H); }
  // плашка «в мирное время»
  const tag = spr(t, EV.mirnoe - 0.1) * (1 - inv(EV.aheycy - 0.2, EV.aheycy + 0.2, t));
  if (tag > 0) { reset(g); g.translate(960, 150); g.scale(tag, tag); g.font = "800 64px MPR"; g.textAlign = "center"; g.textBaseline = "middle"; const w = g.measureText("в мирное время").width + 80;
    g.fillStyle = "rgba(255,255,255,.9)"; g.beginPath(); g.roundRect(-w / 2, -50, w, 100, 50); g.fill(); g.lineWidth = 5; g.strokeStyle = "#e48aa8"; g.stroke(); g.fillStyle = "#c2507a"; g.fillText("в мирное время", 0, 2); reset(g); }
}

// ---- вставка: скачки вокруг поворотного столба (строки 32–34)
function racePanel(g, t, k) {
  reset(g);
  const gr = g.createLinearGradient(0, 0, 0, H); gr.addColorStop(0, "#ffcf7a"); gr.addColorStop(0.5, "#ffe9b8"); gr.addColorStop(1, "#e3c48a"); g.fillStyle = gr; g.fillRect(0, 0, W, H);
  // зрители-силуэты на холме
  g.fillStyle = "#d8a860"; g.beginPath(); g.moveTo(0, 470); g.bezierCurveTo(600, 380, 1300, 420, W, 380); g.lineTo(W, 560); g.lineTo(0, 560); g.closePath(); g.fill();
  for (let i = 0; i < 40; i++) { const x = 30 + i * 48, y = 470 - 60 * Math.sin(i / 40 * PI) + Math.sin(t * 8 + i) * 4; circ(g, x, y - 6, 12); g.fillStyle = "#b07a40"; g.fill(); }
  // ипподром
  const cx = 780, cy = 780, R = 560, r = 150;
  g.beginPath(); g.ellipse(cx, cy, R + 90, r + 60, 0, 0, TAU); ink(g, "#e8c88a", 5);
  g.beginPath(); g.ellipse(cx, cy, R - 120, r - 70, 0, 0, TAU); ink(g, "#9fcf6a", 4);
  // поворотный столб
  const postX = cx + R + 40, postY = cy - 20;
  const items = [];
  const horses = [["#c98a4a", "#a86a32", "#4a2c18"], ["#f2f2f2", "#cfcfd8", "#9a9aa8"], ["#5a3a28", "#3a2418", "#1e120a"]];
  horses.forEach((c, i) => {
    const a = -t * 1.0 - i * 0.55 + 0.6;
    const hx = cx + Math.cos(a) * R, hy = cy + Math.sin(a) * r, depth = 0.75 + 0.25 * Math.sin(a);
    const dir = Math.sin(a) > 0 ? 1 : -1;
    items.push({ y: hy, draw: () => horseDraw(g, hx, hy + 40, 1.55 * depth, dir, t * 3.2 + i * 0.3, c[0], c[1], c[2]) });
  });
  items.push({ y: postY, draw: () => {
    g.beginPath(); g.rect(postX - 16, postY - 300, 32, 300); ink(g, "#f6efe0", 4);
    g.beginPath(); g.rect(postX - 30, postY - 20, 60, 24); ink(g, "#cfc6b4", 4);
    g.beginPath(); g.moveTo(postX + 16, postY - 290); g.quadraticCurveTo(postX + 66, postY - 280 + Math.sin(t * 7) * 12, postX + 104, postY - 300 + Math.sin(t * 7 + 1) * 16); g.lineTo(postX + 16, postY - 250); g.closePath(); ink(g, "#e0303a", 3);
    const sp = spr(t, EV.stolb - 0.1) * (1 - inv(EV.koni - 0.2, EV.koni + 0.2, t));
    sfxWord(g, "ПОВОРОТ!", postX - 40, postY - 360, 70, "#ffe066", -0.06, sp);
  } });
  items.sort((a, b) => a.y - b.y).forEach((it) => it.draw());
  // треножник — награда
  const tr = spr(t, EV.trenozhnik - 0.25);
  if (tr > 0) { reset(g); g.globalAlpha = clamp(tr * 2); g.fillStyle = "rgba(255,240,180,.55)"; circ(g, 1560, 420, 220 * tr); g.fill(); g.globalAlpha = 1; tripod(g, 1560, 560 + (1 - tr) * 260, 1.25 * clamp(tr, 0, 1.2), clamp(inv(EV.trenozhnik, EV.trenozhnik + 0.4, t)), t);
    const nag = spr(t, EV.trenozhnik + 0.1);
    reset(g); g.translate(1560, 650); g.scale(nag, nag); g.font = "800 46px MPR"; g.textAlign = "center"; g.textBaseline = "middle"; g.lineJoin = "round"; g.lineWidth = 10; g.strokeStyle = INK; g.strokeText("НАГРАДА", 0, 0); g.fillStyle = "#ffe066"; g.fillText("НАГРАДА", 0, 0); reset(g); }
  motionStreaks(g, t, 0.35);
  // рамка-панель: шторка снизу при входе
  reset(g); g.lineWidth = 14; g.strokeStyle = INK; g.strokeRect(7, 7, W - 14, H - 14);
}

// ---- вид сверху: трижды вокруг стен (строка 35 и начало 36)
let TOPC = null; // Троя сверху рисуется один раз в отдельный холст
function topTroyLayer(t) {
  if (!TOPC) { TOPC = document.createElement("canvas"); TOPC.width = W; TOPC.height = H; drawTopTroy(TOPC.getContext("2d"), 0, 1); }
  return TOPC;
}
function topShot(g, t, zz, runners, alpha = 1, cy0 = 520) {
  reset(g); g.fillStyle = "#9fcf6a"; g.fillRect(0, 0, W, H);
  g.save(); g.globalAlpha = alpha; g.translate(960, cy0); g.scale(zz, zz); g.translate(-960, -520);
  g.drawImage(topTroyLayer(t), 0, 0);
  if (runners) {
    const cx = 960, cy = 520, R = 400;
    const ang = (t - EV.top0) * TAU / 1.15 - PI / 2;
    // кольцо пыли за бегунами
    for (let i = 0; i < 14; i++) { const a = ang - 0.12 - i * 0.07; g.globalAlpha = alpha * 0.5 * (1 - i / 14); circ(g, cx + Math.cos(a) * R, cy + Math.sin(a) * R * 0.62, 26 - i); g.fillStyle = "#fff4dc"; g.fill(); }
    g.globalAlpha = alpha;
    const fig = (a, C) => { const x = cx + Math.cos(a) * R, y = cy + Math.sin(a) * R * 0.62; circ(g, x, y + 6, 28); ink(g, C.tunic, 4); circ(g, x, y - 18, 24); ink(g, C.helm, 4); g.beginPath(); g.moveTo(x - 18, y - 36); g.quadraticCurveTo(x - 4, y - 66, x + 22, y - 44); g.lineWidth = 9; g.strokeStyle = C.crest; g.stroke(); };
    fig(ang - 0.5, HERO.ach); fig(ang, HERO.hec);
  }
  g.restore(); g.globalAlpha = 1;
}

// ---- облака и боги (строка 36)
function godsShot(g, t) {
  reset(g);
  const gr = g.createLinearGradient(0, 0, 0, H); gr.addColorStop(0, "#5aa0e6"); gr.addColorStop(1, "#cfe9ff"); g.fillStyle = gr; g.fillRect(0, 0, W, H);
  sunRays(g, 960, 120, 70, t, 0.6);
  const order = ["hera", "athena", "zeus", "apollo", "hermes"];
  order.forEach((kind, i) => {
    const up = spr(t, EV.bogi - 0.55 + Math.abs(i - 2) * 0.12);
    const x = 300 + i * 330, y = 700 - up * 220 + (i === 2 ? -40 : 0) + Math.sin(t * 2 + i) * 6;
    godDraw(g, x, y, i === 2 ? 1.45 : 1.2, kind, t, i);
    if (t > EV.smotreli) { const k = spr(t, EV.smotreli + i * 0.05); sparkle(g, x + 60, y - 200, 22 * k, k); }
  });
  // облачная гряда спереди
  for (let i = 0; i < 9; i++) cloud(g, -120 + i * 250, 760 + (i % 2) * 30, 1.6, 1);
  reset(g); g.fillStyle = "#fff4e6"; g.fillRect(0, 820, W, H - 820);
}

// ---- финал: мини-Троя и табличка
function finalShot(g, t) {
  topShot(g, t, 0.78, true, 1, 700);
  reset(g); const vg = g.createLinearGradient(0, 0, 0, H); vg.addColorStop(0, "rgba(255,236,190,.55)"); vg.addColorStop(0.45, "rgba(255,236,190,0)"); g.fillStyle = vg; g.fillRect(0, 0, W, H);
}

// ---- главный рендер
function render(t) {
  const g = cv.getContext("2d");
  reset(g);
  const E = EV;
  if (t < E.panel0 || (t >= E.side0 && t < E.flash0) || (t >= E.flash1 && t < E.race0)) {
    const warm = t < E.hector ? 0.25 + 0.75 * ease(inv(E.solnca - 1.2, E.solnca + 0.6, t)) * (t > E.glow ? 1 : 0) : 0.15;
    const aura = win(t, E.enyal - 0.1, E.spear + 0.05, 0.25, 0.15) + win(t, E.glow, E.hector, 0.3, 0.3) * 0.6;
    const fl = win(t, E.koster - 0.15, E.hector, 0.25, 0.3);
    let sun = null, sunA = 0;
    if (t > E.solnca - 1.0 && t < E.hector) { const u = easeOut(inv(E.solnca - 1.0, E.solnca + 0.4, t)); const p = [1240, lerp(860, 300, u)]; sun = p; sunA = u; }
    const { ach, hec } = drawWorldShot(g, t, { warm, aura, flames: fl, sun, sunA });
    sceneFX(g, t, ach, hec);
  } else if (t < E.side0) {
    drawWorldShot(g, t, {});
    reset(g); g.fillStyle = "rgba(20,24,48,.45)"; g.fillRect(0, 0, W, H);
    falconPanel(g, t, easeOut(inv(E.panel0, E.panel0 + 0.45, t)) * (1 - easeIn(inv(E.panel1 - 0.4, E.side0, t))));
  } else if (t < E.flash1) {
    flashback(g, t);
  } else if (t < E.top0) {
    racePanel(g, t, 1);
  } else if (t < E.fin) {
    const zz = lerp(1.0, 0.55, ease(inv(E.top0, E.bogi - 0.5, t)));
    topShot(g, t, zz, true, 1);
    // облака надвигаются — камера поднимается к богам
    const cu = ease(inv(E.gorod + 0.6, E.bogi - 0.45, t));
    if (cu > 0) { for (let i = 0; i < 10; i++) { const side = i % 2 ? 1 : -1; cloud(g, 960 + side * lerp(1500, 260 - (i >> 1) * 40, cu) - 110, 120 + (i >> 1) * 200, 2.4, 1); } }
    if (t > E.bogi - 0.5) { const a = ease(inv(E.bogi - 0.5, E.bogi - 0.2, t)); g.save(); g.globalAlpha = a; godsShot(g, t); g.restore(); }
  } else {
    finalShot(g, t);
  }
  transitions(g, t);
  drawUI(g, t);
}

// эффекты поверх мира по сценам
function sceneFX(g, t, ach, hec) {
  const E = EV;
  // заставка: блики на доспехах, искры
  if (t > E.med - 0.3 && t < E.hector) { const pa = toS(ach.x, ach.y - 150 * HS); for (let i = 0; i < 7; i++) { const ph = (t * 1.6 + i / 7) % 1; sparkle(g, pa[0] + (hash(i) - 0.5) * 260 * CAM.z, pa[1] + (hash(i + 3) - 0.5) * 300 * CAM.z, 26 * CAM.z * Math.sin(ph * PI), 1); } }
  // вставка копья: фокус-линии и блик на наконечнике
  if (t >= E.spear && t < E.glow) { speedLines(g, t, 0.8, 960, 540, true); const kb = spr(t, E.koleb - 0.05); if (kb > 0) sfxWord(g, "ВЖИК", 1450, 300, 90, "#ffe066", 0.12, kb * (1 - inv(E.glow - 0.5, E.glow, t))); }
  // Гектор дрогнул
  if (t >= E.hector && t < E.flee) { speedLines(g, t, 0.55 * win(t, E.trepet - 0.2, E.flee, 0.2, 0.2), 960, 460, false);
    const sh = spr(t, E.trepet - 0.1) * (1 - inv(E.flee - 0.3, E.flee, t)); sfxWord(g, "!!", 1290, 230, 150, "#ff5a4a", 0.1, sh); }
  if (t >= E.flee && t < E.dash) { motionStreaks(g, t, 0.6 * ease(inv(E.flee, E.flee + 0.5, t))); const sh = spr(t, E.flee) * (1 - inv(E.vorota, E.vorota + 0.3, t)); sfxWord(g, "ШУХ!", 560, 300, 110, "#7fd8ff", -0.1, sh); }
  // рывок Ахилла
  if (t >= E.dash && t < E.panel0) { speedLines(g, t, 0.85 * win(t, E.dash, E.panel0, 0.1, 0.5), 960, 560, true); motionStreaks(g, t, 0.7);
    const d = spr(t, E.dash + 0.05) * (1 - inv(E.nogi8, E.nogi8 + 0.3, t)); sfxWord(g, "РЫВОК!", 1350, 260, 120, "#ffd23a", 0.08, d); }
  // погоня: полосы движения всегда
  if (t >= E.side0) motionStreaks(g, t, 0.35);
  // пар у горячего ключа
  if (t > E.parom - 0.6 && t < E.cold) { const a = win(t, E.parom - 0.6, E.cold, 0.6, 0.6); for (let i = 0; i < 9; i++) { const x = ((i * 260 - t * 120) % 2300 + 2300) % 2300 - 200, y = 560 + Math.sin(t * 1.5 + i) * 50 - (i % 3) * 110; steamCloud(g, x, y, 80 + (i % 3) * 26, a * 0.42); } }
  // снег, лёд и град у холодного ключа
  if (t > E.ldom - 0.4 && t < E.flash0 + 0.2) { const a = win(t, E.ldom - 0.4, E.flash0 + 0.2, 0.4, 0.3); g.globalAlpha = a;
    for (let i = 0; i < 50; i++) { const x = (hash(i) * W + Math.sin(t + i) * 40) % W, y = ((hash(i + 9) * H + t * (120 + hash(i + 2) * 80)) % (H + 40)) - 20; snowflake(g, x, y, 8 + hash(i + 4) * 10, t + i); }
    if (t > E.gradom - 0.2) for (let i = 0; i < 40; i++) { const x = hash(i + 50) * W, y = ((hash(i + 70) * H + t * 900) % (H + 40)) - 20; circ(g, x, y, 7); g.fillStyle = "#ffffff"; g.fill(); g.lineWidth = 2; g.strokeStyle = "#7aa0c0"; g.stroke(); }
    g.globalAlpha = 1;
    const pH = toS(hec.x, hec.y - 200 * HS); const ic = spr(t, E.ldom); if (ic > 0) { reset(g); g.translate(pH[0] + 60 * CAM.z, pH[1]); g.scale(ic, ic); g.beginPath(); g.moveTo(0, -20); g.lineTo(14, 0); g.lineTo(0, 20); g.lineTo(-14, 0); g.closePath(); ink(g, "#d8f4ff", 3); reset(g); } }
  // шкалы силы
  if (t >= E.bars0 - 0.3 && t < E.prize0 + 0.4) {
    const k = spr(t, E.bars0) * (1 - inv(E.prize0, E.prize0 + 0.4, t));
    powerBars(g, t, k, 0.78 * easeOut(inv(E.silny - 0.2, E.silny + 0.6, t)), 1.25 * easeOut(inv(E.silneyshy - 0.4, E.silneyshy + 0.7, t)));
  }
  // не бык и не шкура
  if (t >= E.prize0 && t < E.race0) {
    const out = 1 - inv(E.dushu - 0.5, E.dushu - 0.1, t);
    prizeIcon(g, "bull", 700, 330, spr(t, E.byk - 0.2) * out, inv(E.nagrada30 - 0.9, E.nagrada30 - 0.5, t));
    prizeIcon(g, "hide", 1220, 330, spr(t, E.shkura - 0.1) * out, inv(E.nagrada30 - 0.6, E.nagrada30 - 0.2, t));
    if (t > E.dushu - 0.2) { const p = toS(hec.x, hec.y - 250 * HS); soulFlame(g, p[0], p[1] - 30, 2.2 * CAM.z * spr(t, E.dushu - 0.15), t, win(t, E.dushu - 0.2, E.race0, 0.3, 0.3)); }
  }
}

// переходы между сценами: белая вспышка, трещина, шторки
function transitions(g, t) {
  const E = EV;
  const flashAt = (t0, d = 0.22) => { const u = inv(t0 - 0.02, t0 + d, t); if (u > 0 && u < 1) { reset(g); g.globalAlpha = 1 - u; g.fillStyle = "#ffffff"; g.fillRect(0, 0, W, H); g.globalAlpha = 1; } };
  flashAt(E.spear); flashAt(E.glow); flashAt(E.hector); flashAt(E.dash, 0.18); flashAt(E.koster, 0.18); flashAt(E.side0); flashAt(E.top0); flashAt(E.fin, 0.35);
  crack(g, inv(E.flash0 - 0.1, E.flash0 + 0.5, t));
  crack(g, inv(E.flash1 - 0.15, E.flash1 + 0.45, t));
  flashAt(E.flash0, 0.4); flashAt(E.flash1, 0.3); flashAt(E.race0, 0.25);
}
