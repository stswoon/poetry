// ---------- Усадьба Лариных: мир (x вправо, земля на GY), всё — процарапанная фольга ----------
// Слева направо: берёзы и пенёк Зимы, дом с портиком (окно Татьяны), куртины, флигель с календарём и амбар,
// забор, липовая аллея, горы. R — что уже «процарапала» Зима (0…1) и свет (ночь, утро).
const GY = 820;
const HOUSE = { x0: 1000, x1: 2000, top: 470, roofTop: 350 };
const TWIN = { x: 1150, y: 500, w: 54, h: 90 }; // окно Татьяны (второй этаж)
const WIN_X = [1050, 1150, 1250, 1700, 1800, 1900];
const KURT = [2120, 2225, 2330];
const FENCE = { x0: 3060, x1: 3500 };
const LIMES = [3640, 3790, 3940, 4090, 4240];
const BIRCH = [330, 470, 820];
const STUMP = { x: 620 };
let WB = null;
function setCam(c, cam, par = 1) {
  const z = cam.z;
  c.setTransform(z, 0, 0, z, W / 2 - cam.x * par * z, H / 2 - cam.y * z);
}
// ветки дерева: отрезки [x1,y1,x2,y2,ширина,глубина]
function growTree(x, y, h, seed, birch) {
  const R = rng(seed), segs = [];
  const rec = (x1, y1, a, len, w, d) => {
    const x2 = x1 + Math.cos(a) * len, y2 = y1 + Math.sin(a) * len;
    segs.push([x1, y1, x2, y2, w, d]);
    if (d >= (birch ? 5 : 6) || len < 10) return;
    const n = d < 2 ? 3 : 2;
    for (let i = 0; i < n; i++) {
      const spread = birch ? 0.5 : 0.75, na = a + (i - (n - 1) / 2) * spread + (R() - 0.5) * 0.4 + (birch && d > 2 ? 0.35 : 0);
      rec(x2, y2, na, len * (0.68 + R() * 0.12), w * 0.66, d + 1);
    }
  };
  segs.push([x, y, x, y - h * 0.45, birch ? 11 : 16, 0]);
  rec(x, y - h * 0.45, -Math.PI / 2 + (R() - 0.5) * 0.2, h * 0.3, birch ? 8 : 12, 1);
  return segs;
}
function bakeWorld() {
  if (WB) return WB;
  const H0 = HOUSE;
  const rect = (x, y, w, h) => (c) => c.rect(x, y, w, h);
  const walls = rect(H0.x0, H0.top, H0.x1 - H0.x0, GY - H0.top);
  const roof = (c) => { c.moveTo(H0.x0 - 22, H0.top); c.lineTo(H0.x1 + 22, H0.top); c.lineTo(H0.x1 - 110, H0.roofTop); c.lineTo(H0.x0 + 110, H0.roofTop); c.closePath(); };
  const ped = (c) => { c.moveTo(1360, 520); c.lineTo(1640, 520); c.lineTo(1500, 432); c.closePath(); };
  const roofSnow = (c) => { c.moveTo(H0.x0 - 28, H0.top + 4); for (let i = 0; i <= 20; i++) { const x = lerp(H0.x0 - 28, H0.x1 + 28, i / 20); c.lineTo(x, H0.top + 4 + (i % 2 ? 9 : 2)); } c.lineTo(H0.x1 - 104, H0.roofTop - 16); c.quadraticCurveTo(1500, H0.roofTop - 30, H0.x0 + 104, H0.roofTop - 16); c.closePath(); };
  const fl = { x: 2500, y: 610, w: 260 }, ba = { x: 2820, y: 640, w: 200 };
  const flWall = rect(fl.x, fl.y, fl.w, GY - fl.y), baWall = rect(ba.x, ba.y, ba.w, GY - ba.y);
  const flRoof = (c) => { c.moveTo(fl.x - 20, fl.y); c.lineTo(fl.x + fl.w + 20, fl.y); c.lineTo(fl.x + fl.w / 2, fl.y - 96); c.closePath(); };
  const baRoof = (c) => { c.moveTo(ba.x - 18, ba.y); c.lineTo(ba.x + ba.w + 18, ba.y); c.lineTo(ba.x + ba.w / 2, ba.y - 80); c.closePath(); };
  const snowCap = (x0, x1, y0, apex, ax) => (c) => { c.moveTo(x0 - 6, y0 + 6); for (let i = 0; i <= 10; i++) { const x = lerp(x0 - 6, x1 + 6, i / 10); c.lineTo(x, y0 + 6 + (i % 2 ? 8 : 0)); } c.lineTo(ax + 8, apex - 10); c.quadraticCurveTo(ax, apex - 18, ax - 8, apex - 10); c.closePath(); };
  const hill = (c) => { c.moveTo(4250, GY + 2); c.bezierCurveTo(4450, GY - 40, 4550, 640, 4750, 600); c.bezierCurveTo(4950, 560, 5100, 520, 5300, 560); c.bezierCurveTo(5500, 600, 5650, 700, 5900, GY + 2); c.closePath(); };
  const farHills = (c) => { c.moveTo(-1200, GY); for (let i = 0; i <= 40; i++) { const x = lerp(-1200, 7200, i / 40); c.lineTo(x, GY - 90 - 70 * Math.sin(i * 0.9) * Math.sin(i * 0.37 + 1) - 30 * hash(i)); } c.lineTo(7200, GY); c.closePath(); };
  WB = {
    walls, roof, ped, roofSnow, flWall, baWall, flRoof, baRoof, hill, farHills, fl, ba,
    wallsH: hatch(walls, [H0.x0, H0.top, H0.x1, GY], { ang: Math.PI / 2, gap: 9, w: 1.4, seed: 101 }),
    roofH: hatch(roof, [H0.x0 - 22, H0.roofTop, H0.x1 + 22, H0.top], { ang: 0.32, gap: 7, w: 1.6, seed: 102 }),
    pedH: hatch(ped, [1360, 432, 1640, 520], { ang: Math.PI / 2, gap: 6, w: 1.3, seed: 103 }),
    roofSnowShade: hatch((c) => { roofSnow(c); }, [H0.x0 - 30, H0.roofTop - 30, H0.x1 + 30, H0.top + 16], { ang: 0.2, gap: 11, w: 1.3, seed: 104, brk: 0.5 }),
    flWallH: hatch(flWall, [fl.x, fl.y, fl.x + fl.w, GY], { ang: 0, gap: 12, w: 1.6, seed: 105 }),
    baWallH: hatch(baWall, [ba.x, ba.y, ba.x + ba.w, GY], { ang: 0, gap: 13, w: 1.6, seed: 106 }),
    flRoofH: hatch(flRoof, [fl.x - 20, fl.y - 96, fl.x + fl.w + 20, fl.y], { ang: 1.1, gap: 7, w: 1.4, seed: 107 }),
    baRoofH: hatch(baRoof, [ba.x - 18, ba.y - 80, ba.x + ba.w + 18, ba.y], { ang: -1.1, gap: 7, w: 1.4, seed: 108 }),
    flSnow: snowCap(fl.x - 20, fl.x + fl.w + 20, fl.y - 2, fl.y - 96, fl.x + fl.w / 2), baSnow: snowCap(ba.x - 18, ba.x + ba.w + 18, ba.y - 2, ba.y - 80, ba.x + ba.w / 2),
    hillH: hatch(hill, [4250, 520, 5900, GY], { ang: 0.12, gap: 9, w: 1.4, seed: 109, brk: 0.3 }),
    hillShade: hatch(hill, [4250, 520, 5900, GY], { ang: -0.5, gap: 13, w: 1.6, seed: 110, brk: 0.45 }),
    farH: hatch(farHills, [-1200, GY - 200, 7200, GY], { ang: 0.05, gap: 10, w: 1.2, seed: 111, brk: 0.4 }),
    limes: LIMES.map((x, i) => growTree(x, GY, 330 - i * 12, 200 + i, false)),
    birches: BIRCH.map((x, i) => growTree(x, GY, 360 + i * 20, 300 + i, true)),
  };
  return WB;
}
// ---------- небо: ночью звёзды и луна, утром — частые горизонтальные штрихи и золотая заря ----------
function drawSky(c, cam, t, R) {
  reset(c);
  const night = R.night ?? 0, morn = R.morn ?? 0;
  // звёзды (без дождя)
  if (night > 0.01) {
    c.fillStyle = "#fff";
    for (let i = 0; i < 160; i++) {
      const x = ((hash(i * 3.1) * 2600 - cam.x * 0.08 * cam.z) % 2400 + 2400) % 2400 - 240, y = hash(i * 7.7) * 640;
      const tw = 0.5 + 0.5 * Math.sin(t * (2 + hash(i) * 3) + i);
      c.globalAlpha = night * (0.35 + 0.65 * tw) * (1 - morn);
      const r = 0.8 + hash(i * 1.3) * 1.8;
      c.beginPath(); c.arc(x, y, r, 0, TAU); c.fill();
      if (hash(i * 5.5) > 0.86) { c.lineWidth = 1; c.strokeStyle = "#fff"; c.beginPath(); c.moveTo(x - r * 3, y); c.lineTo(x + r * 3, y); c.moveTo(x, y - r * 3); c.lineTo(x, y + r * 3); c.stroke(); }
    }
    c.globalAlpha = 1;
  }
  // утро: небо процарапано частыми горизонтальными штрихами, гуще к горизонту
  if (morn > 0.01) {
    const hy = (GY - cam.y) * cam.z + H / 2, R0 = rng(5);
    c.strokeStyle = "#fff";
    for (let y = hy - 6; y > -10; y -= 7) {
      const k = clamp(1 - (hy - y) / 900), a = morn * (0.18 + 0.75 * k * k);
      const reveal = clamp((morn * 1.25 - (hy - y) / 1100) * 3);
      if (reveal <= 0) continue;
      c.globalAlpha = a; c.lineWidth = 1.2 + 1.6 * k; c.beginPath();
      let x = -20 + R0() * 40;
      while (x < W + 20) { const len = 80 + R0() * 260; c.moveTo(x, y + (R0() - 0.5) * 2); c.lineTo(Math.min(W + 20, x + len * reveal), y + (R0() - 0.5) * 2); x += len + 6 + R0() * 26; }
      c.stroke();
    }
    c.globalAlpha = 1;
  }
}
// луна: серебряный диск с кратерами штрихом (в мировых координатах с параллаксом)
function drawMoon(c, cam, x, y, r, a) {
  if (a <= 0.01) return;
  reset(c); setCam(c, cam, 0.35); c.globalAlpha = a;
  fillShape(c, (cc) => cc.arc(x, y, r, 0, TAU));
  for (let i = 0; i < 7; i++) { const cx = x + (hash(i * 4.1) - 0.5) * r * 1.2, cy = y + (hash(i * 8.3) - 0.5) * r * 1.2, cr = r * (0.06 + hash(i) * 0.12); eraseStroke(c, (cc) => cc.arc(cx, cy, cr, 0.3, 2.6), 3); }
  // ореол
  c.globalAlpha = a * 0.35; c.strokeStyle = "#fff"; c.lineWidth = 2;
  for (let i = 0; i < 40; i++) { const an = i * TAU / 40, r1 = r * 1.12, r2 = r * (1.3 + 0.25 * hash(i)); c.beginPath(); c.moveTo(x + Math.cos(an) * r1, y + Math.sin(an) * r1); c.lineTo(x + Math.cos(an) * r2, y + Math.sin(an) * r2); c.stroke(); }
  c.globalAlpha = 1;
}
function treeDraw(c, segs, aut, frost, birch, t, sway) {
  // осенью — тонкие тусклые ветки; иней бежит от ствола к концам (frost 0…1)
  c.strokeStyle = "#fff";
  for (const [x1, y1, x2, y2, w, d] of segs) {
    const sw = sway * d * d * 0.6 * Math.sin(t * 1.7 + x1 * 0.01);
    c.globalAlpha = aut; c.lineWidth = Math.max(1, w * 0.55) * LWK;
    if (birch && d === 0) continue;
    c.beginPath(); c.moveTo(x1 + sw * 0.5, y1); c.lineTo(x2 + sw, y2); c.stroke();
    const fd = clamp(frost * 7 - d);
    if (fd > 0) {
      // серебро: ветка толще, сверху снежная подушка, по бокам иней-иголочки
      c.globalAlpha = 1; c.lineWidth = (Math.max(1.6, w * 0.55) + 1.8) * LWK;
      c.beginPath(); c.moveTo(x1 + sw * 0.5, y1); c.lineTo(lerp(x1, x2, fd) + sw * fd, lerp(y1, y2, fd)); c.stroke();
      const n = Math.floor(Math.hypot(x2 - x1, y2 - y1) / 7 * fd);
      c.lineWidth = 1.1 * LWK; c.beginPath();
      for (let i = 0; i < n; i++) {
        const u = (i + 0.5) / Math.max(1, Math.hypot(x2 - x1, y2 - y1) / 7), px = lerp(x1, x2, u) + sw * u, py = lerp(y1, y2, u), a = Math.atan2(y2 - y1, x2 - x1);
        const L = 4 + 4 * hash2(i, x1);
        c.moveTo(px, py); c.lineTo(px + Math.cos(a - 1.1) * L, py + Math.sin(a - 1.1) * L);
        c.moveTo(px, py); c.lineTo(px + Math.cos(a + 1.1) * L, py + Math.sin(a + 1.1) * L);
      }
      c.stroke();
    }
  }
  c.globalAlpha = 1;
}
function birchTrunk(c, x, h, a) {
  const tr = (cc) => { cc.moveTo(x - 7, GY); cc.lineTo(x - 4, GY - h * 0.45); cc.lineTo(x + 4, GY - h * 0.45); cc.lineTo(x + 7, GY); cc.closePath(); };
  fillShape(c, tr, a);
  for (let i = 0; i < 9; i++) { const y = GY - 20 - i * h * 0.045 - hash(x + i) * 10; eraseStroke(c, (cc) => { cc.moveTo(x - 6 + hash(i + x) * 4, y); cc.lineTo(x + 1 + hash(i * 2 + x) * 5, y + 2); }, 2.6); }
}
// ---------- весь мир ----------
function drawWorld(c, cam, t, R) {
  const B = bakeWorld();
  const lit = lerp(0.55, 1, R.morn ?? 0);
  // дальние холмы
  reset(c); setCam(c, cam, 0.5);
  drawHatch(c, B.farH, 1, lit * 0.55);
  if ((R.ground ?? 0) > 0 || (R.morn ?? 0) > 0) { c.save(); c.globalAlpha = clamp(Math.max(R.morn ?? 0, (R.ground ?? 0) * 0.7)); strokeShape(c, B.farHills, 2.4); c.restore(); }
  reset(c); setCam(c, cam);
  // земля: осенью штрихи-лужи, зимой — процарапанный снег (волна по x до R.groundX)
  c.strokeStyle = "#fff";
  c.globalAlpha = lit * 0.6 * (1 - clamp(R.ground ?? 0));
  c.lineWidth = 1.4 * LWK; c.beginPath();
  for (let i = 0; i < 260; i++) { const x = -800 + hash(i * 2.3) * 7400, y = GY + 8 + hash(i * 6.1) * 240, len = 20 + hash(i) * 70; c.moveTo(x, y); c.lineTo(x + len, y + 1); }
  c.stroke(); c.globalAlpha = 1;
  if ((R.groundX ?? -2000) > -1000) {
    const gx = R.groundX;
    c.save(); c.beginPath(); c.moveTo(-2000, GY - 2); c.lineTo(gx, GY - 2);
    for (let i = 0; i <= 12; i++) c.lineTo(gx + (hash2(i, 7) - 0.5) * 24, lerp(GY - 2, GY + 1600, i / 12));
    c.lineTo(-2000, GY + 1600); c.closePath(); c.clip();
    fillShape(c, (cc) => { cc.moveTo(-2000, GY - 6); for (let i = 0; i <= 60; i++) { const x = lerp(-2000, 8000, i / 60); cc.lineTo(x, GY - 6 - 8 * Math.sin(i * 1.7) * hash(i)); } cc.lineTo(8000, GY + 1600); cc.lineTo(-2000, GY + 1600); cc.closePath(); });
    // снежное поле гравюрой: волнистые тёмные борозды, к зрителю реже и толще; тени сугробов дугами
    c.save(); c.globalCompositeOperation = "destination-out"; c.strokeStyle = "#000"; c.globalAlpha = clamp(c.getTransform().a * 1.4, 0.35, 1);
    for (let k = 0, y = GY + 14; y < GY + 1400; k++) {
      c.lineWidth = (1.2 + k * 0.18) * LWK; c.beginPath();
      let x = -2000 + hash(k * 3.3) * 60;
      while (x < 8000) { const L = 40 + hash2(k, x) * 160; c.moveTo(x, y + Math.sin(x * 0.004 + k) * 4); c.quadraticCurveTo(x + L / 2, y - 3 + Math.sin(x * 0.01) * 3, x + L, y + Math.sin((x + L) * 0.004 + k) * 4); x += L + 10 + hash2(k + 9, x) * 50; }
      c.stroke(); y += 7 + k * 1.6;
    }
    c.lineWidth = 3 * LWK;
    for (let i = 0; i < 70; i++) { const x = -800 + hash(i * 9.1) * 7400, y = GY + 22 + hash(i * 3.7) * 200, w = 60 + hash(i * 1.9) * 140; c.beginPath(); c.moveTo(x, y); c.quadraticCurveTo(x + w / 2, y - 14, x + w, y); c.stroke(); }
    c.restore();
    c.restore();
  }
  // берёзы и пенёк
  for (let i = 0; i < BIRCH.length; i++) { const x = BIRCH[i], h = 360 + i * 20; treeDraw(c, B.birches[i], lit * 0.8, R.birch ?? 0, true, t, R.sway ?? 0); birchTrunk(c, x, h, lit); }
  part(c, (cc) => { cc.ellipse(STUMP.x, GY - 60, 30, 9, 0, 0, TAU); }, [0, 0, 1, 1], { solid: lit * 0.9, line: 2 });
  part(c, (cc) => { cc.moveTo(STUMP.x - 30, GY - 60); cc.lineTo(STUMP.x - 33, GY); cc.lineTo(STUMP.x + 33, GY); cc.lineTo(STUMP.x + 30, GY - 60); cc.closePath(); }, [STUMP.x - 40, GY - 50, STUMP.x + 40, GY], { gap: 5, ang: Math.PI / 2, w: 1.4, seed: 7, alpha: lit });
  fillShape(c, (cc) => { cc.ellipse(STUMP.x, GY - 60, 30, 9, 0, 0, TAU); }, lit * 0.9);
  eraseStroke(c, (cc) => { cc.ellipse(STUMP.x, GY - 60, 18, 5, 0, 0, TAU); cc.moveTo(STUMP.x + 8, GY - 60); cc.ellipse(STUMP.x, GY - 60, 8, 2.4, 0, 0, TAU); }, 1.6);
  // дом
  eraseShape(c, B.walls); drawHatch(c, B.wallsH, 1, lit * 0.75); strokeShape(c, B.walls, 2.4, lit);
  eraseShape(c, B.roof); drawHatch(c, B.roofH, 1, lit * 0.8); strokeShape(c, B.roof, 2.4, lit);
  // трубы
  for (const x of [1180, 1820]) part(c, (cc) => cc.rect(x, 300, 34, 60), [x, 300, x + 34, 360], { gap: 6, ang: 0, w: 1.4, seed: x, alpha: lit });
  // окна: чёрные стёкла в серебряных рамах
  for (const row of [[500, 90], [650, 100]]) for (const x of WIN_X) {
    const y = row[0], h = row[1];
    eraseShape(c, (cc) => cc.rect(x, y, 54, h));
    const glow = x === TWIN.x && row[0] === TWIN.y ? (R.glow ?? 0) : 0;
    if (glow > 0) { GM.setTransform(c.getTransform()); GM.globalAlpha = glow; GM.fillStyle = "#fff"; GM.fillRect(x + 3, y + 3, 48, h - 6); GM.globalAlpha = 1; }
    if ((R.morn ?? 0) > 0.2) { c.save(); c.globalAlpha = (R.morn - 0.2) * 0.5; c.strokeStyle = "#fff"; c.lineWidth = 1.2 * LWK; c.beginPath(); for (let k = 0; k < 4; k++) { c.moveTo(x + 6 + k * 12, y + 6); c.lineTo(x + 4 + k * 12, y + h * 0.45); } c.stroke(); c.restore(); }
    strokeShape(c, (cc) => { cc.rect(x, y, 54, h); cc.moveTo(x + 27, y); cc.lineTo(x + 27, y + h); cc.moveTo(x, y + h * 0.45); cc.lineTo(x + 54, y + h * 0.45); }, 2.4, lit);
    // наличник и подоконник
    strokeShape(c, (cc) => { cc.moveTo(x - 8, y - 6); cc.lineTo(x + 27, y - 20); cc.lineTo(x + 62, y - 6); cc.moveTo(x - 8, y + h + 4); cc.lineTo(x + 62, y + h + 4); }, 2.4, lit);
    if ((R.roof ?? 0) >= 1 || (R.ground ?? 0) >= 1) fillShape(c, (cc) => { cc.moveTo(x - 10, y + h + 4); cc.quadraticCurveTo(x + 27, y + h - 6, x + 64, y + h + 4); cc.closePath(); }, clamp(R.ground ?? 0));
  }
  // портик: колонны и фронтон
  eraseShape(c, B.ped); drawHatch(c, B.pedH, 1, lit * 0.8); strokeShape(c, B.ped, 2.4, lit);
  strokeShape(c, (cc) => { cc.moveTo(1500, 470); cc.arc(1500, 488, 14, 0, TAU); }, 2, lit);
  for (const x of [1390, 1450, 1524, 1584]) {
    eraseShape(c, (cc) => cc.rect(x, 520, 26, GY - 520));
    fillShape(c, (cc) => cc.rect(x, 520, 26, GY - 520), lit * 0.92);
    eraseStroke(c, (cc) => { cc.moveTo(x + 8, 530); cc.lineTo(x + 8, GY - 10); cc.moveTo(x + 17, 530); cc.lineTo(x + 17, GY - 10); }, 1.6);
    strokeShape(c, (cc) => { cc.rect(x - 4, 516, 34, 8); cc.rect(x - 4, GY - 8, 34, 8); }, 2, lit);
  }
  eraseShape(c, (cc) => cc.rect(1476, 690, 48, 130)); strokeShape(c, (cc) => { cc.rect(1476, 690, 48, 130); cc.moveTo(1500, 690); cc.lineTo(1500, 820); }, 2.2, lit);
  // снег на крыше дома: волна по x до R.roofX, сосульки
  if ((R.roofX ?? -9999) > HOUSE.x0 - 40) {
    c.save(); c.beginPath(); c.rect(HOUSE.x0 - 60, HOUSE.roofTop - 60, R.roofX - (HOUSE.x0 - 60), 160); c.clip();
    eraseShape(c, B.roofSnow); fillShape(c, B.roofSnow); eraseHatch(c, B.roofSnowShade, 1);
    for (let i = 0; i < 24; i++) { const x = HOUSE.x0 - 10 + i * 43 + hash(i) * 12, L = 10 + hash(i * 3) * 22; fillShape(c, (cc) => { cc.moveTo(x - 4, HOUSE.top + 8); cc.lineTo(x + 4, HOUSE.top + 8); cc.lineTo(x, HOUSE.top + 8 + L); cc.closePath(); }); }
    fillShape(c, (cc) => { cc.moveTo(1350, 522); cc.lineTo(1500, 428); cc.lineTo(1650, 522); cc.lineTo(1636, 522); cc.lineTo(1500, 442); cc.lineTo(1364, 522); cc.closePath(); });
    for (const x of [1180, 1820]) fillShape(c, (cc) => cc.ellipse(x + 17, 298, 22, 8, 0, 0, TAU));
    c.restore();
  }
  // дым из трубы утром
  if ((R.morn ?? 0) > 0.05) for (const x of [1197, 1837]) { c.save(); c.globalAlpha = R.morn * 0.7; c.strokeStyle = "#fff"; c.lineWidth = 2 * LWK; c.beginPath(); for (let k = 0; k < 3; k++) { const ph = t * 0.8 + k * 0.33, u = ph % 1; const yy = 290 - u * 180, xx = x + Math.sin(u * 6 + k) * 18 + u * 40; c.moveTo(xx - 16 * (1 - u * 0.4), yy); c.arc(xx, yy, 16 * (1 - u * 0.4) + 6, Math.PI, TAU * 0.98); } c.stroke(); c.restore(); }
  // куртины
  for (let i = 0; i < KURT.length; i++) {
    const x = KURT[i], p = R.kurt?.[i] ?? 0;
    strokeShape(c, (cc) => { cc.moveTo(x - 46, GY - 14); cc.lineTo(x + 46, GY - 14); cc.lineTo(x + 52, GY); cc.lineTo(x - 52, GY); cc.closePath(); }, 2, lit);
    // сухие стебли
    c.strokeStyle = "#fff"; c.lineWidth = 1.4 * LWK; c.globalAlpha = lit * 0.85; c.beginPath();
    for (let k = 0; k < 9; k++) { const sx = x - 40 + k * 10, h = 26 + hash2(k, x) * 34, bend = (hash2(k + 3, x) - 0.5) * 16; c.moveTo(sx, GY - 14); c.quadraticCurveTo(sx + bend * 0.3, GY - 14 - h * 0.6, sx + bend, GY - 14 - h); c.moveTo(sx + bend + 3, GY - 14 - h); c.arc(sx + bend, GY - 14 - h, 3, 0, TAU); }
    c.stroke(); c.globalAlpha = 1;
    if (p > 0) {
      const mound = (cc) => { cc.moveTo(x - 58, GY + 1); cc.bezierCurveTo(x - 54, GY - 40, x + 54, GY - 60, x + 58, GY + 1); cc.closePath(); };
      wipeShape(c, mound, [x - 58, GY - 60, x + 58, GY + 2], p, 1, i + 1);
      c.save(); c.beginPath(); c.rect(x - 70, GY - 70, 140 * p + 2, 80); c.clip(); eraseStroke(c, (cc) => { cc.moveTo(x - 58, GY + 1); cc.bezierCurveTo(x - 54, GY - 40, x + 54, GY - 60, x + 58, GY + 1); }, 2.4); c.restore();
      if (p >= 1) { eraseStroke(c, (cc) => { cc.moveTo(x - 40, GY - 6); cc.quadraticCurveTo(x, GY - 16, x + 44, GY - 4); }, 2); c.strokeStyle = "#fff"; c.lineWidth = 1.4 * LWK; c.beginPath(); for (let k = 0; k < 5; k++) { const sx = x - 34 + k * 17; c.moveTo(sx, GY - 36); c.lineTo(sx + 3, GY - 52 - hash2(k, x) * 12); } c.stroke(); }
    }
  }
  // флигель (с календарём) и амбар
  eraseShape(c, B.flWall); drawHatch(c, B.flWallH, 1, lit * 0.75); strokeShape(c, B.flWall, 2.2, lit);
  eraseShape(c, B.flRoof); drawHatch(c, B.flRoofH, 1, lit * 0.8); strokeShape(c, B.flRoof, 2.2, lit);
  eraseShape(c, B.baWall); drawHatch(c, B.baWallH, 1, lit * 0.75); strokeShape(c, B.baWall, 2.2, lit);
  eraseShape(c, B.baRoof); drawHatch(c, B.baRoofH, 1, lit * 0.8); strokeShape(c, B.baRoof, 2.2, lit);
  for (const [x, y, w, h] of [[2670, 660, 50, 60], [2880, 700, 70, 120]]) { eraseShape(c, (cc) => cc.rect(x, y, w, h)); strokeShape(c, (cc) => { cc.rect(x, y, w, h); cc.moveTo(x + w / 2, y); cc.lineTo(x + w / 2, y + h); }, 2.2, lit); }
  // календарь на стене флигеля
  part(c, (cc) => cc.rect(2540, 650, 64, 78), [2540, 650, 2604, 728], { solid: lit * 0.9, line: 2 });
  eraseShape(c, (cc) => cc.rect(2540, 650, 64, 12));
  c.save(); c.globalCompositeOperation = "destination-out"; c.fillStyle = "#000"; c.font = "bold 15px STitle"; c.textAlign = "center"; c.fillText(R.calTop || "ОКТ", 2572, 684); c.font = "bold 30px STitle"; c.fillText(R.calNum || "1", 2572, 718); c.restore();
  const roofP = [R.krovli?.[0] ?? 0, R.krovli?.[1] ?? 0];
  [[B.flSnow, [B.fl.x - 26, B.fl.y - 110, B.fl.x + B.fl.w + 26, B.fl.y + 16], roofP[0]], [B.baSnow, [B.ba.x - 24, B.ba.y - 96, B.ba.x + B.ba.w + 24, B.ba.y + 16], roofP[1]]].forEach(([sh, bb, p], i) => {
    if (p <= 0) return;
    c.save(); c.beginPath(); c.rect(bb[0], bb[1], (bb[2] - bb[0]) * p + 10, bb[3] - bb[1]); c.clip(); eraseShape(c, sh); c.restore();
    wipeShape(c, sh, bb, p, 1, 20 + i);
  });
  // забор: штакетник, снежные шапки по одной
  const nP = Math.floor((FENCE.x1 - FENCE.x0) / 26);
  eraseShape(c, (cc) => { cc.rect(FENCE.x0 - 6, 728, FENCE.x1 - FENCE.x0 + 12, 10); cc.rect(FENCE.x0 - 6, 786, FENCE.x1 - FENCE.x0 + 12, 10); });
  strokeShape(c, (cc) => { cc.rect(FENCE.x0 - 6, 728, FENCE.x1 - FENCE.x0 + 12, 10); cc.rect(FENCE.x0 - 6, 786, FENCE.x1 - FENCE.x0 + 12, 10); }, 1.8, lit);
  for (let i = 0; i <= nP; i++) {
    const x = FENCE.x0 + i * 26, pk = (cc) => { cc.moveTo(x - 7, GY); cc.lineTo(x - 7, 712); cc.lineTo(x, 700); cc.lineTo(x + 7, 712); cc.lineTo(x + 7, GY); cc.closePath(); };
    eraseShape(c, pk); strokeShape(c, pk, 2, lit);
    c.strokeStyle = "#fff"; c.globalAlpha = lit * 0.7; c.lineWidth = 1.1 * LWK; c.beginPath(); c.moveTo(x - 2, 716); c.lineTo(x - 2, GY - 6); c.moveTo(x + 2.5, 730); c.lineTo(x + 2.5, GY - 20); c.stroke(); c.globalAlpha = 1;
    const fp = clamp((R.fence ?? 0) * (nP + 1) - i);
    if (fp > 0) { const sc = easeOut(fp); fillShape(c, (cc) => { cc.ellipse(x, 703 - 4 * sc, 11 * sc, 9 * sc, 0, 0, TAU); }); }
  }
  if ((R.fence ?? 0) > 0) { c.save(); c.beginPath(); c.rect(FENCE.x0 - 10, 700, (FENCE.x1 - FENCE.x0 + 20) * R.fence, 120); c.clip(); fillShape(c, (cc) => { cc.rect(FENCE.x0 - 8, 722, FENCE.x1 - FENCE.x0 + 16, 7); cc.rect(FENCE.x0 - 8, 780, FENCE.x1 - FENCE.x0 + 16, 7); }); c.restore(); }
  // липовая аллея
  for (let i = 0; i < LIMES.length; i++) {
    const x = LIMES[i];
    eraseShape(c, (cc) => { cc.moveTo(x - 9, GY); cc.lineTo(x - 6, GY - 150); cc.lineTo(x + 6, GY - 150); cc.lineTo(x + 9, GY); cc.closePath(); });
    c.save(); c.beginPath(); c.moveTo(x - 9, GY); c.lineTo(x - 6, GY - 150); c.lineTo(x + 6, GY - 150); c.lineTo(x + 9, GY); c.closePath(); c.clip();
    c.strokeStyle = "#fff"; c.globalAlpha = lit * 0.8; c.lineWidth = 1.3 * LWK; c.beginPath(); for (let k = 0; k < 5; k++) { c.moveTo(x - 8 + k * 4, GY); c.lineTo(x - 6 + k * 3, GY - 150); } c.stroke(); c.restore(); c.globalAlpha = 1;
    const fr = clamp((R.trees ?? 0) * 1.6 - i * 0.15);
    treeDraw(c, B.limes[i], lit * 0.8, fr, false, t, R.sway ?? 0);
  }
  // горы с ковром
  GMERASE = true; eraseShape(c, B.hill); GMERASE = false; drawHatch(c, B.hillH, 1, lit * 0.6); strokeShape(c, B.hill, 2.4, lit);
  if ((R.hillSnow ?? 0) > 0) { c.save(); c.globalAlpha = R.hillSnow; fillShape(c, B.hill); c.globalAlpha = 1; eraseHatch(c, B.hillShade, R.hillSnow); c.restore(); }
}
// ковёр Зимы по склону горы: полоса вдоль гребня до x = cx, узор ромбами, рулон впереди
function hillTop(x) { // приблизительно гребень горы
  if (x < 4250) return GY;
  const pts = [[4250, GY], [4450, 700], [4750, 600], [4950, 565], [5150, 545], [5300, 560], [5500, 620], [5700, 730], [5900, GY]];
  for (let i = 1; i < pts.length; i++) if (x <= pts[i][0]) { const u = (x - pts[i - 1][0]) / (pts[i][0] - pts[i - 1][0]); return lerp(pts[i - 1][1], pts[i][1], ease(u)); }
  return GY;
}
const ROLL_R = 64;
function drawCarpet(c, cx, sheen, t) {
  if (cx <= 4260) return null;
  const x0 = 4270, n = Math.max(2, Math.floor((cx - x0) / 12)), th = 46;
  const band = (cc) => { for (let i = 0; i <= n; i++) { const x = lerp(x0, cx, i / n); cc.lineTo(x, hillTop(x) + 6); } for (let i = n; i >= 0; i--) { const x = lerp(x0, cx, i / n); cc.lineTo(x, hillTop(x) + 6 + th); } cc.closePath(); };
  eraseShape(c, band); fillShape(c, band);
  // узор: ромбы и каймы — чёрные линии лака
  eraseStroke(c, (cc) => { for (let i = 0; i <= n; i++) { const x = lerp(x0, cx, i / n); i ? cc.lineTo(x, hillTop(x) + 13) : cc.moveTo(x, hillTop(x) + 13); } }, 2);
  eraseStroke(c, (cc) => { for (let i = 0; i <= n; i++) { const x = lerp(x0, cx, i / n); i ? cc.lineTo(x, hillTop(x) + th - 1) : cc.moveTo(x, hillTop(x) + th - 1); } }, 2);
  for (let x = x0 + 24; x < cx - 20; x += 40) { const y = hillTop(x) + 6 + th / 2 + 1; eraseStroke(c, (cc) => { cc.moveTo(x - 11, y); cc.lineTo(x, y - 9); cc.lineTo(x + 11, y); cc.lineTo(x, y + 9); cc.closePath(); cc.moveTo(x - 3, y); cc.lineTo(x + 3, y); }, 2); }
  // рулон
  const rr = ROLL_R, ry = hillTop(cx) - rr + 8;
  part(c, (cc) => cc.arc(cx, ry, rr, 0, TAU), [cx - rr - 4, ry - rr - 4, cx + rr + 4, ry + rr + 4], { solid: 1, line: 2.4 });
  // торец рулона: спираль слоёв ковра
  eraseStroke(c, (cc) => { const rot = -(cx - 4270) / rr; for (let a = 0; a < TAU * 3.2; a += 0.12) { const r = rr * (0.9 - a / (TAU * 3.2) * 0.8), x = cx + Math.cos(a + rot) * r, y = ry + Math.sin(a + rot) * r; a ? cc.lineTo(x, y) : cc.moveTo(x, y); } }, 2.4);
  return [cx, ry];
}

// штакетник поверх Зимы (она прячется за забором): колья и перекладины с шапками
function drawFenceFront(c, R, lit) {
  const nP = Math.floor((FENCE.x1 - FENCE.x0) / 26);
  eraseShape(c, (cc) => { cc.rect(FENCE.x0 - 6, 728, FENCE.x1 - FENCE.x0 + 12, 10); cc.rect(FENCE.x0 - 6, 786, FENCE.x1 - FENCE.x0 + 12, 10); });
  strokeShape(c, (cc) => { cc.rect(FENCE.x0 - 6, 728, FENCE.x1 - FENCE.x0 + 12, 10); cc.rect(FENCE.x0 - 6, 786, FENCE.x1 - FENCE.x0 + 12, 10); }, 1.8, lit);
  for (let i = 0; i <= nP; i++) {
    const x = FENCE.x0 + i * 26, pk = (cc) => { cc.moveTo(x - 7, GY); cc.lineTo(x - 7, 712); cc.lineTo(x, 700); cc.lineTo(x + 7, 712); cc.lineTo(x + 7, GY); cc.closePath(); };
    eraseShape(c, pk); strokeShape(c, pk, 2, lit);
    c.strokeStyle = "#fff"; c.globalAlpha = lit * 0.7; c.lineWidth = 1.1 * LWK; c.beginPath(); c.moveTo(x - 2, 716); c.lineTo(x - 2, GY - 6); c.moveTo(x + 2.5, 730); c.lineTo(x + 2.5, GY - 20); c.stroke(); c.globalAlpha = 1;
    const fp = clamp((R.fence ?? 0) * (nP + 1) - i);
    if (fp > 0) { const sc = easeOut(fp); fillShape(c, (cc) => { cc.ellipse(x, 703 - 4 * sc, 11 * sc, 9 * sc, 0, 0, TAU); }); }
  }
  if ((R.fence ?? 0) > 0) { c.save(); c.beginPath(); c.rect(FENCE.x0 - 10, 700, (FENCE.x1 - FENCE.x0 + 20) * R.fence, 120); c.clip(); fillShape(c, (cc) => { cc.rect(FENCE.x0 - 8, 722, FENCE.x1 - FENCE.x0 + 16, 7); cc.rect(FENCE.x0 - 8, 780, FENCE.x1 - FENCE.x0 + 16, 7); }); c.restore(); }
}
// сугроб в аллее, за которым прячется Зима: белая подушка с тёмным краем и тенью
function drawDrift(c, x, deep = false) {
  if (deep) { eraseShape(c, (cc) => cc.rect(x - 150, GY - 2, 310, 110)); fillShape(c, (cc) => cc.rect(x - 150, GY - 2, 310, 110)); }
  const edge = (cc) => { cc.moveTo(x - 150, GY + 4); cc.bezierCurveTo(x - 140, GY - 70, x - 60, GY - 118, x + 10, GY - 110); cc.bezierCurveTo(x + 80, GY - 104, x + 140, GY - 60, x + 160, GY + 4); };
  const d = (cc) => { edge(cc); cc.closePath(); };
  eraseShape(c, d); fillShape(c, d);
  eraseStroke(c, edge, 3);
  eraseStroke(c, (cc) => { for (let k = 0; k < 4; k++) { const y = GY - 20 - k * 18; cc.moveTo(x + 40 + k * 8, y); cc.quadraticCurveTo(x + 90, y - 6, x + 130 - k * 12, y + 8); } }, 2);
}
