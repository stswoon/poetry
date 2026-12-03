// ---------- Сцены фликбука: каждая рисует свой лист целиком ----------
const LS = (n) => EV["L" + n], LE = (n) => EV["E" + n];
const BOYS = [{ hat: "ushanka", seed: 1 }, { hat: "pompom", seed: 7 }, { hat: "tied", seed: 13 }];
function paper(g) { reset(g); g.drawImage(PAPER, 0, 0); }
function sfxWord(g, txt, x, y, t0, t, size = 70, rotA = -0.12) {
  const u = spr(t, t0, 0.5); if (u <= 0.01) return;
  const fade = 1 - ease(inv(t0 + 0.9, t0 + 1.2, t)); if (fade <= 0) return;
  g.save(); g.translate(x, y); g.rotate(rotA); g.scale(u, u); g.globalAlpha = fade;
  g.font = `700 ${size}px "Caveat"`; g.textAlign = "center"; g.fillStyle = "#2c2d35"; g.fillText(txt, 0, 0);
  g.restore();
}

// ===== 0 и 9. Титульный лист =====
const TITLE = "Опрятней модного паркета…";
function titleText(g, t, w0, w1) {
  reset(g); g.fillStyle = "#2c2d35"; g.textAlign = "left"; g.textBaseline = "alphabetic";
  g.font = '700 150px "Caveat"';
  const tw = g.measureText(TITLE).width, tx = Math.round(960 - tw / 2), ty = 250;
  const u = ease(inv(w0, w1, t));
  g.save(); g.beginPath(); g.rect(tx - 10, 0, (tw + 20) * u, 400); g.clip(); g.fillText(TITLE, tx, ty); g.restore();
  if (u > 0 && u < 1) drawPencil(g, tx + tw * u, ty - 40, 1.1);
  const u2 = ease(inv(w1 - 0.1, w1 + 0.5, t));
  g.globalAlpha = u2; g.font = '700 80px "Caveat"'; g.textAlign = "center";
  g.fillText("А. С. Пушкин", 960, 365);
  g.font = '600 54px "Caveat"'; g.fillText("из романа «Евгений Онегин»", 960, 440);
  g.globalAlpha = 1; g.textAlign = "left";
  // подчёркивание двумя карандашными линиями
  SC = 1; const ul = ease(inv(w1, w1 + 0.4, t));
  if (ul > 0) { pen(g, [[tx + 20, ty + 34], [tx + 20 + (tw - 40) * ul, ty + 30]], { w: 3, seed: 901 }); pen(g, [[tx + 60, ty + 48], [tx + 60 + (tw - 120) * ul, ty + 46]], { w: 2, a: 0.6, seed: 902 }); }
}
// зимний набросок на титульном листе: дальний берег с ёлками и избами, лёд
function titleDeco(g, t) {
  SC = 1; const hy = 690;
  const hz = []; for (let x = -40; x <= 1960; x += 60) hz.push([x, hy - Math.sin(x * 0.005) * 14 - hash(Math.floor(x / 60) + 3) * 8]);
  pen(g, hz, { w: 2, a: 0.8, seed: 920 });
  const items = [[140, "f", 150], [260, "f", 110], [420, "b", 30], [600, "i", 0.62], [780, "f", 130], [1130, "f", 120], [1290, "i", 0.7], [1470, "b", 34], [1600, "f", 160], [1740, "f", 115], [1840, "b", 26]];
  for (const [x, k, v] of items) { const y = hy - Math.sin(x * 0.005) * 14 - 4; if (k === "f") fir(g, x, y, v, 921 + x % 97, 0.8); else if (k === "i") izba(g, x, y, v, 922 + x % 89, t); else bush(g, x, y, v, 923 + x % 83); }
  for (let r = 0; r < 6; r++) { const y = hy + 30 + r * r * 9; for (let k = 0; k < 5; k++) if (hash2(k, r + 40) > 0.4) { const x = k * 420 + hash2(r, k) * 200; pen(g, [[x, y], [x + 140 + hash2(k, r) * 160, y]], { w: 1.2, a: 0.3, seed: 925 + k * 7 + r, p: 1, soft: true }); } }
  eraser(g, [[300, 790], [380, 760]], 5, 0.9, 926); eraser(g, [[1380, 800], [1500, 750]], 5, 0.9, 927);
}
function titleScene(g, t) {
  paper(g);
  titleDeco(g, qt(t));
  const tq = qt(t);
  titleText(g, t, 0.12, 1.25);
  // мальчишка проносится по низу листа, коньки оставляют две линии
  SC = 1; const y = 900;
  const bx = (tt) => lerp(-260, 2250, inv(0.7, 2.55, tt));
  const iceL = (off, a) => { const x1 = clamp(bx(tq), -300, 2300); if (x1 > -200) pen(g, [[-40, y + off], [x1 * 0.5, y + off + 3], [x1, y + off]], { w: 1.8, a, seed: 910 + off, p: 1 }); };
  iceL(6, 0.6); iceL(14, 0.35);
  if (tq > 0.6 && tq < 2.7) drawBoy(g, bx(tq), y, boyPose("skate", tq * 1.6), { ...BOYS[0], size: 1.3 }, 1, tq);
}
function finalScene(g, t) {
  paper(g);
  const t0 = EV.fin, tq = qt(t);
  titleDeco(g, tq);
  titleText(g, t, -10, -9); // титул уже написан на первом листе
  SC = 1; const y = 900;
  pen(g, [[-40, y + 6], [980, y + 9], [1980, y + 6]], { w: 1.8, a: 0.55, seed: 930, p: 1 });
  pen(g, [[-40, y + 14], [980, y + 16], [1980, y + 14]], { w: 1.4, a: 0.3, seed: 931, p: 1 });
  // гусь едет на животе справа налево и останавливается
  // доехал — садится и встаёт на лапы; финальный кадр: гусь стоит
  const gx = lerp(2200, 1180, easeOut(inv(t0 + 0.15, t0 + 1.9, tq)));
  const GP = tq < t0 + 1.95 ? goosePose("belly", tq) : tq < t0 + 2.15 ? goosePose("sit", tq, 1) : goosePose("stand", tq);
  drawGoose(g, gx, y, GP, -1, 1.35, tq, 7);
  if (tq < t0 + 1.9) for (let i = 0; i < 3; i++) pen(g, [[gx + 110 + i * 30, y - 30 - i * 22], [gx + 190 + i * 40, y - 30 - i * 22]], { w: 1.8, a: 0.6, seed: 940 + i, p: 1 });
  // двое мальчишек катятся следом и тормозят
  for (let i = 0; i < 3; i++) {
    const ts = t0 + 0.6 + i * 0.22, x = lerp(2200 + i * 200, 1470 + i * 180, easeOut(inv(ts, ts + 1.5, tq)));
    const mode = tq < ts + 1.2 ? "glide" : "stand";
    drawBoy(g, x, y, boyPose(mode, tq), { ...BOYS[i], size: 1.1 }, -1, tq);
  }
  // редкие снежинки-звёздочки
  for (let i = 0; i < 14; i++) {
    const x = 120 + hash(i) * 1680, yy = ((hash(i + 40) * 700 + (tq - t0) * 60) % 760) + 470;
    if (yy > 860) continue;
    pen(g, starPts(x + Math.sin(tq + i) * 14, yy, 7 + hash(i) * 5, tq * 0.6 + i), { w: 1.5, a: 0.6, closed: true, seed: 950 + i, p: 1, j: 0.5 });
  }
}

// ===== 1. Паркет «ёлочкой» превращается в лёд =====
function parquetScene(g, t) {
  paper(g);
  const tq = qt(t), a = LS(1), m = easeIO(inv(EV.parketa - 0.15, EV.parketa + 0.75, tq));
  const z = 1 + (tq - a) * 0.06;
  g.setTransform(z, 0, 0, z, 960 * (1 - z), 540 * (1 - z)); SC = z;
  const pw = 200, ph = 50;
  let n = 0;
  for (let c = -2; c < 16; c++) for (let r = -2; r < 18; r++) {
    n++;
    const ang0 = c % 2 ? PI / 4 : -PI / 4;
    const cx0 = c * pw * 0.72, cy0 = r * ph * 1.42 + (c % 2) * ph * 0.7;
    const ang = lerp(ang0, 0, m), len = lerp(pw, 420 + hash(n) * 260, m), hh = lerp(ph, 6, m);
    const cx = lerp(cx0, cx0 + (hash(n + 7) - 0.5) * 200, m), cy = lerp(cy0, 120 + (hash(n + 3)) * 900, m);
    if (cy < -80 || cy > 1200 || cx < -300 || cx > 2300) continue;
    const ca = Math.cos(ang), sa = Math.sin(ang);
    const P = (u, v) => [cx + ca * u * len / 2 - sa * v * hh / 2, cy + sa * u * len / 2 + ca * v * hh / 2];
    const rect = sharp([P(-1, -1), P(1, -1), P(1, 1), P(-1, 1)]);
    if (m < 0.85) {
      const k = 1 - ease(inv(0.25, 0.8, m));
      g.save(); AM = k;
      shape(g, rect, { seed: n, w: 2, hatch: (c + r) % 3 === 0 ? { gap: 6, a: 0.5, ang: ang + 0.08 } : null });
      for (let i = 0; i < 3; i++) pen(g, [P(-0.9, -0.5 + i * 0.5), P(-0.2, -0.45 + i * 0.5 + hash(n + i) * 0.2), P(0.9, -0.5 + i * 0.5)], { w: 1.1, a: 0.45, seed: n * 5 + i, p: 1 });
      AM = 1; g.restore();
    }
    if (m > 0.35) pen(g, [P(-1, 0), P(0, (hash(n) - 0.5) * 0.5), P(1, 0)], { w: 1.8, a: 0.62 * clamp((m - 0.35) / 0.45), seed: n + 400, p: 1, soft: true });
  }
  // ластик натирает до блеска: широкий мазок проходит наискосок
  const sw = inv(a + 0.1, EV.parketa, tq);
  if (sw > 0 && sw < 1) { const x = lerp(-200, 2100, sw); eraser(g, [[x - 160, 980], [x, 520], [x + 160, 60]], 46, 0.55, 33); }
  if (m > 0.7) for (let i = 0; i < 9; i++) { const x = 200 + hash(i + 70) * 1500, y = 120 + hash(i + 80) * 700, u = spr(tq, EV.parketa + 0.5 + i * 0.07, 0.4); if (u > 0.05) sparkle(g, x, y, 22 * u, 1300 + i); }
}

// ===== 2. Река сверху: блестит, льдом одета =====
const RV = { y0: 420, y1: 1200 };
const rvX = (y) => 860 + (RV.y1 - y) * 0.75 + Math.sin((RV.y1 - y) * 0.0065) * 260;
const rvW = (y) => 50 + (y - RV.y0) * 1.5;
function riverScene(g, t) {
  paper(g);
  const tq = qt(t), a = LS(2);
  const zz = easeIO(inv(a - 0.05, a + 0.8, tq));
  const s = lerp(2.2, 1, zz), cx = lerp(rvX(900), lerp(1080, 1320, inv(a + 0.7, LS(3), tq)), clamp(zz, 0, 1)), cy = lerp(900, 560, clamp(zz, 0, 1));
  camera(g, cx, cy, s);
  // горизонт: лес зубцами и деревня
  const hz = [];
  for (let x = -600; x <= 2800; x += 24) hz.push([x, RV.y0 - 6 - Math.abs(Math.sin(x * 0.11)) * 18 - hash(Math.floor(x / 24)) * 10]);
  pen(g, hz, { w: 1.8, a: 0.8, seed: 501 });
  hatch(g, hz.concat([[2800, RV.y0 + 6], [-600, RV.y0 + 6]]), { gap: 5, a: 0.45, ang: 1.0, seed: 502 });
  izba(g, 1600, RV.y0 + 40, 0.7, 510, tq); izba(g, 1800, RV.y0 + 52, 0.82, 511, tq + 1); izba(g, 1990, RV.y0 + 44, 0.66, 513, tq + 3); izba(g, 360, RV.y0 + 46, 0.74, 512, tq + 2);
  // забор у деревни
  for (let i = 0; i < 14; i++) pen(g, [[1520 + i * 38, RV.y0 + 92], [1520 + i * 38, RV.y0 + 62]], { w: 1.6, a: 0.7, seed: 514 + i, p: 1 });
  pen(g, [[1510, RV.y0 + 74], [2040, RV.y0 + 76]], { w: 1.4, a: 0.6, seed: 529, p: 1 });
  // облачко штриховкой
  hatch(g, ellipsePts(500, 200, 260, 40, 0, 16), { gap: 7, a: 0.25, ang: 0.2, seed: 520 });
  hatch(g, ellipsePts(1700, 150, 220, 34, 0, 16), { gap: 7, a: 0.22, ang: 0.2, seed: 521 });
  // берега реки
  const L = [], R = [];
  for (let y = RV.y0 + 4; y <= RV.y1; y += 30) { L.push([rvX(y) - rvW(y) / 2, y]); R.push([rvX(y) + rvW(y) / 2, y]); }
  const river = L.concat(R.slice().reverse());
  g.save(); tracePath(g, river, true); g.clip();
  for (let y = RV.y0 + 10; y <= RV.y1; y += 10 + (y - RV.y0) * 0.035) {
    const xL = rvX(y) - rvW(y) / 2, w = rvW(y);
    for (let k = 0; k < 3; k++) if (hash2(Math.floor(y), k) > 0.35) { const xa = xL + hash2(k, Math.floor(y)) * w * 0.7; pen(g, [[xa, y], [xa + w * (0.15 + hash2(k + 3, Math.floor(y)) * 0.3), y]], { w: 1.5, a: 0.5, seed: Math.floor(y) + k, p: 1, soft: true }); }
  }
  // бегущий блик вдоль реки
  const sb = inv(a + 0.3, EV.ldom + 0.4, tq);
  g.restore();
  if (sb > 0 && sb < 1) for (let k = 0; k < 4; k++) { const y = lerp(RV.y0 + 480, RV.y0, clamp(sb - k * 0.05)); sparkle(g, rvX(y) + (k - 1.5) * rvW(y) * 0.18, y, 10 + (y - RV.y0) * 0.03, 535 + k); }
  pen(g, L, { w: 2.6, seed: 540 }); pen(g, R, { w: 2.6, seed: 541 });
  // тень берегового откоса штриховкой
  const sL = L.map((p) => [p[0] - 26 - (p[1] - RV.y0) * 0.06, p[1]]), sR = R.map((p) => [p[0] + 26 + (p[1] - RV.y0) * 0.06, p[1]]);
  hatch(g, L.concat(sL.slice().reverse()), { gap: 5, a: 0.5, ang: 0.9, seed: 542 });
  hatch(g, R.concat(sR.slice().reverse()), { gap: 5, a: 0.4, ang: 0.9, seed: 543 });
  // ёлки и кусты по берегам (дальше — мельче)
  const trees = [];
  for (let i = 0; i < 34; i++) {
    const y = RV.y0 + 30 + hash(i) * 680, side = i % 2 ? 1 : -1, sc = 0.3 + (y - RV.y0) / 680 * 1.1;
    trees.push([y, side, sc, i]);
  }
  trees.sort((p, q) => p[0] - q[0]);
  for (const [y, side, sc, i] of trees) {
    const x = rvX(y) + side * (rvW(y) / 2 + 50 + hash(i + 5) * 420 * sc);
    if (hash(i + 9) < 0.65) fir(g, x, y, 160 * sc, 550 + i); else bush(g, x, y, 40 * sc, 580 + i);
  }
  // крупные ёлки по краям переднего плана
  fir(g, 120, 1130, 520, 590); fir(g, 330, 1180, 380, 591); fir(g, 2150, 1150, 480, 592);
  // искры на «Блистает»
  for (let i = 0; i < 12; i++) {
    const y = RV.y0 + 60 + hash(i + 20) * 420, x = rvX(y) + (hash(i + 30) - 0.5) * rvW(y) * 0.7;
    const u = spr(tq, EV.blist + i * 0.06, 0.4), fade = 1 - inv(EV.blist + 1.2 + i * 0.05, EV.blist + 1.6 + i * 0.05, tq);
    if (u > 0.02 && fade > 0) sparkle(g, x, y, (16 + (y - RV.y0) * 0.05) * u * fade + 2, 560 + i);
  }
}

// ===== 3. Мальчишки цепочкой режут лёд =====
const SK_V = 430;
function skaterX(i, t) { return 120 - i * 190 + (t - LS(3) + 0.4) * SK_V; }
function skatersScene(g, t) {
  paper(g);
  const tq = qt(t), cx = skaterX(0, tq) - 240;
  camera(g, cx, 650, 1.3);
  farBank(g, cx - 900, cx + 900, tq);
  iceBand(g, cx - 900, cx + 900, tq);
  for (let i = 2; i >= 0; i--) {
    const y = FOOT + (i - 1) * 34, fx = (tt) => [skaterX(i, tt), y];
    skateTrail(g, fx, tq, 1.4, 600 + i, 5, 0.5);
    skateTrail(g, (tt) => [skaterX(i, tt) - 30, y], tq, 1.2, 610 + i, 9, 0.35);
  }
  for (let i = 2; i >= 0; i--) {
    const y = FOOT + (i - 1) * 34;
    let dir = 1;
    drawBoy(g, skaterX(i, tq), y, boyPose("skate", tq, i * 0.33), { ...BOYS[i], size: 1 + (i - 1) * 0.04 }, dir, tq);
  }
}

// ===== 4. Крупно: коньки режут лёд =====
function skatesScene(g, t) {
  paper(g);
  const tq = qt(t), a = LS(4), sc = 5.2;
  SC = 1;
  // дальний берег тонкой линией, лёд в перспективе
  pen(g, [[-20, 300], [700, 296], [1400, 304], [1940, 298]], { w: 1.6, a: 0.5, seed: 701, p: 1 });
  for (let i = 0; i < 9; i++) fir(g, 80 + i * 230 + hash(i) * 60 - ((tq - a) * 120) % 230, 300, 60 + hash(i) * 30, 710 + i, 0.5);
  const scroll = (tq - a) * 1500;
  for (let r = 0; r < 16; r++) {
    const y = 330 + r * r * 3.1;
    for (let k = -1; k < 6; k++) {
      const xx = ((k * 460 + hash2(k, r) * 200 - scroll * (0.3 + r * 0.05)) % 2400 + 2400) % 2400 - 240;
      pen(g, [[xx, y], [xx + 160 + r * 14, y]], { w: 1.3, a: 0.3 + r * 0.012, seed: k * 17 + r, p: 1, soft: true });
    }
  }
  // два конька: один толкается назад, другой скользит
  const ph = ((tq - a) * 1.2) % 1;
  const boots = [];
  for (let i = 0; i < 2; i++) {
    const v = (ph + i * 0.5) % 1, push = v < 0.55;
    const w = push ? easeIO(v / 0.55) : easeIO((v - 0.55) / 0.45);
    const x = push ? lerp(1240, 640, w) : lerp(640, 1240, w), lift = push ? 0 : Math.sin(w * PI) * 90;
    boots.push({ x, y: 820 - lift, push, far: i === 1, v });
  }
  boots.sort((p, q) => (p.far ? -1 : 1) - (q.far ? -1 : 1));
  for (const b of boots) {
    const by = b.y - (b.far ? 90 : 0), bs = b.far ? sc * 0.84 : sc;
    // след лезвия: от конька назад к краю
    if (b.push) pen(g, [[b.x - 40, by + 10 * bs], [b.x - 400, by + 10 * bs + 4], [-40, by + 10 * bs + 8]], { w: 2.4, a: 0.7, seed: 720 + (b.far ? 1 : 0), p: 2, j: 0.8 });
    // штанина до верха кадра
    g.save(); g.translate(b.x, by); g.scale(bs, bs); SC = bs;
    shape(g, [[-13, -28], [13, -28], [18, -200], [-20, -200]], { a: b.far ? 0.65 : 0.95, seed: 730 + (b.far ? 5 : 0), hatch: { gap: b.far ? 5 : 8, a: 0.45 } });
    const boot = [[-13, -32], [13, -32], [14, -10], [32, -8], [36, -1], [-15, -1]];
    shape(g, boot, { a: b.far ? 0.65 : 0.95, seed: 740 + (b.far ? 5 : 0), hatch: { gap: 4, a: 0.55, ang: 0.8 } });
    pen(g, [[-18, 4], [10, 4], [32, 4], [42, 1], [46, -7], [41, -12]], { w: 3, a: 0.95, seed: 750 + (b.far ? 5 : 0) });
    pen(g, [[-9, -1], [-9, 4]], { w: 2, seed: 751, p: 1 }); pen(g, [[24, -2], [24, 4]], { w: 2, seed: 752, p: 1 });
    pen(g, [[-12, -18], [14, -20]], { w: 1.6, a: 0.7, seed: 753, p: 1 }); // ремешок
    g.restore(); SC = 1;
    // ледяная крошка из-под толкающего конька
    if (b.push && b.v > 0.1) for (let k = 0; k < 7; k++) {
      const age = (b.v - 0.1) * 1.4 - k * 0.04; if (age <= 0) continue;
      const px = b.x - 50 - age * (180 + hash(k) * 220), py = by + 20 - age * (240 + hash(k + 4) * 200) + age * age * 520;
      shape(g, [[px, py], [px + 10, py - 6], [px + 14, py + 4], [px + 3, py + 8]], { seed: 760 + k, w: 1.4, hatch: { gap: 3, a: 0.4 } });
    }
  }
  // полосы скорости
  for (let k = 0; k < 6; k++) { const yy = 420 + hash(k) * 360, xx = ((hash(k + 5) * 2400 - (tq - a) * 2600) % 2400 + 2400) % 2400 - 200; pen(g, [[xx, yy], [xx + 220, yy]], { w: 1.6, a: 0.45, seed: 770 + k, p: 1 }); }
  sfxWord(g, "вжик!", 1420, 560, EV.rezhet, tq, 96, -0.15);
}

// ===== 5–6. Гусь на берегу: красные лапки, мечта поплавать =====
const GX0 = 2850, GX1 = 2585;
function gooseX(t) {
  return lerp(GX0, GX1, inv(LS(5) - 0.2, LS(6) + 0.2, t));
}
function smallBoys(g, tq) {
  for (let i = 0; i < 2; i++) {
    const x = 1420 - i * 190 + (tq - LS(5)) * 120, y = 690 + i * 18; // едут вправо без перескока, въезжают из-за левого края
    drawBoy(g, x, y, boyPose("skate", tq, i * 0.4), { ...BOYS[i + 1], size: 0.6 }, 1, tq);
  }
}
function gooseScene(g, t) {
  paper(g);
  const tq = qt(t), x = gooseX(tq);
  const think = spr(tq, EV.zadumav - 0.15, 0.7), endThink = ease(inv(LE(6) - 0.3, LE(6) + 0.05, tq));
  const s = lerp(1.75, 1.5, ease(inv(LS(6) - 0.2, LS(6) + 0.4, tq))), cy = lerp(690, 600, ease(inv(LS(6) - 0.2, LS(6) + 0.4, tq)));
  camera(g, x - 60, cy, s);
  farBank(g, x - 1000, x + 900, tq);
  iceBand(g, x - 1000, ICE_END + 300, tq);
  smallBoys(g, tq);
  nearBank(g, tq);
  // следы гуся на снегу
  for (let k = 0; k < 12; k++) { const fx = GX0 + 40 - k * 34; if (fx > x + 30 && fx < GX0 + 60) pen(g, [[fx - 8, FOOT + 4 + (k % 2) * 8], [fx, FOOT + 1 + (k % 2) * 8], [fx + 6, FOOT + 6 + (k % 2) * 8]], { w: 1.4, a: 0.5, seed: 800 + k, p: 1 }); }
  const walking = tq < LS(6) + 0.2;
  const P = walking ? goosePose("walk", tq, GX0 - x) : goosePose("stand", tq);
  P.redU = clamp(inv(EV.krasnykh - 0.05, EV.krasnykh + 0.55, tq));
  if (!walking) { const nod = Math.max(0, Math.sin((tq - EV.vod) * 14)) * (tq > EV.vod - 0.1 && tq < EV.vod + 0.5 ? 1 : 0); P.neck = 0.12 * nod; P.headUp = think > 0.3 && endThink < 0.5 ? 0.35 : 0; P.eye = "open"; }
  drawGoose(g, x, FOOT, P, -1, 1.15, tq, 3);
  // красный карандаш закрашивает лапки
  // облачко мысли: гусь плывёт по волнам
  const bu = clamp(think) * (1 - endThink);
  if (bu > 0.02) {
    const bx = x - 250, by = FOOT - 380;
    for (let i = 0; i < 3; i++) shape(g, ellipsePts(x - 120 - i * 40, FOOT - 250 - i * 36, (7 + i * 5) * bu, (6 + i * 4) * bu, 0, 10), { seed: 820 + i, w: 2 });
    const cl = [];
    for (let i = 0; i < 26; i++) { const a2 = i / 26 * TAU, r = 1 + 0.12 * Math.sin(a2 * 7); cl.push([bx + Math.cos(a2) * 210 * r * bu, by + Math.sin(a2) * 120 * r * bu]); }
    shape(g, cl, { seed: 830, w: 2.4 });
    if (bu > 0.3) {
      g.save(); tracePath(g, cl, true); g.clip();
      const bob = Math.sin(tq * 5) * 5;
      const Pd = goosePose("stand", tq); Pd.eye = "closed"; Pd.redU = 1;
      drawGoose(g, bx + 10, by + 40 + bob, Pd, -1, 0.55, tq, 9);
      const top = []; for (let k = 0; k <= 14; k++) top.push([bx - 175 + k * 25, by + 14 + Math.sin(k * 1.4 + tq * 6) * 6]);
      paperFill(g, top.concat([[bx + 220, by + 200], [bx - 220, by + 200]]), 845);
      for (let w = 0; w < 4; w++) { const wy = by + 14 + w * 20, wv = []; for (let k = 0; k <= 14; k++) wv.push([bx - 175 + k * 25, wy + Math.sin(k * 1.4 + tq * 6 + w) * 6]); pen(g, wv, { w: 2, a: 0.75, seed: 840 + w, p: 1 }); }
      g.restore();
    }
  }
}

// ===== 7. Крупно: лапы бережно ступают на лёд =====
function feetScene(g, t) {
  paper(g);
  const tq = qt(t), x = 2462;
  camera(g, 2418, 772, 5.6);
  farBank(g, 1900, 2900, tq);
  iceBand(g, 1900, ICE_END + 200, tq);
  nearBank(g, tq);
  const k = inv(LS(7) - 0.05, LE(7) + 0.1, tq);
  const P = goosePose("test", tq, k);
  drawGoose(g, x, FOOT, P, -1, 1.15, tq, 3);
  sfxWord(g, "тук", 2382, 786, EV.stupaet + 0.1, tq, 12, -0.2);
  sfxWord(g, "тук", 2370, 780, EV.berezhno + 0.15, tq, 12, 0.1);
}

// ===== 8. Скользит и падает =====
function fallScene(g, t) {
  paper(g);
  const tq = qt(t), a = LS(8);
  const k = inv(EV.skolzit - 0.05, EV.padaet + 0.3, tq);
  const land = EV.padaet + 0.3 - 0.22 * (EV.padaet + 0.35 - EV.skolzit) ;
  const slide = easeOut(inv(EV.skolzit - 0.05, EV.padaet + 0.2, tq)) * 200;
  const x = 2440 - slide;
  const shake = tq > land && tq < land + 0.35 ? Math.sin(tq * 90) * 10 * (1 - inv(land, land + 0.35, tq)) : 0;
  camera(g, 2030 + shake, 650 + shake * 0.5, 1.45);
  farBank(g, 1200, 3200, tq);
  iceBand(g, 1200, ICE_END + 200, tq);
  nearBank(g, tq);
  // мальчишки вдали: подъезжают и хохочут после падения
  for (let i = 0; i < 3; i++) {
    const bx = 1620 + i * 140, by = 712 + i * 6, laugh = tq > land + 0.1;
    drawBoy(g, laugh ? bx : bx - (land + 0.1 - tq) * 160, by, boyPose(laugh ? "laugh" : "glide", tq + i * 0.13), { ...BOYS[i], size: 0.7 }, 1, tq);
  }
  // след скольжения
  if (tq > EV.skolzit) pen(g, [[2420, FOOT + 4], [x + 40, FOOT + 6]], { w: 2, a: 0.6, seed: 870, p: 1 });
  const P = k < 1 ? goosePose("slip", tq, k) : goosePose("back", tq);
  drawGoose(g, x, FOOT, P, -1, 1.15, tq, 3);
  // перья и звёздочки после шлепка
  if (tq > land) {
    const u = tq - land;
    for (let i = 0; i < 4; i++) {
      const px = x + (hash(i) - 0.5) * 220 + Math.sin(u * 3 + i) * 30, py = FOOT - 120 - hash(i + 3) * 60 + u * 70;
      g.save(); g.translate(px, py); g.rotate(Math.sin(u * 4 + i) * 0.8);
      shape(g, [[-16, 0], [-6, -6], [14, -3], [18, 0], [14, 3], [-6, 6]], { seed: 880 + i, w: 1.6 }); pen(g, [[-18, 0], [16, 0]], { w: 1.2, seed: 884 + i, p: 1 });
      g.restore();
    }
    const hx = x + 70, hy = FOOT - 150;
    for (let i = 0; i < 3; i++) { const an = u * 6 + i * TAU / 3; pen(g, starPts(hx + Math.cos(an) * 60, hy + Math.sin(an) * 18, 12, an), { w: 1.8, closed: true, seed: 890 + i, p: 1, j: 0.6 }); }
  }
  sfxWord(g, "БУХ!", x - 40, FOOT - 220, land, tq, 120, -0.1);
  // первая снежинка на «весёлый»
  const sv = inv(EV.vesely - 0.6, EV.vesely + 0.2, tq);
  if (sv > 0) { const hx = x + 90, hy = FOOT - 130; snowflake(g, lerp(hx - 40, hx, sv), lerp(hy - 380, hy, easeOut(sv)), 11, tq * 2, 895); }
}

// ===== 9. Первый снег вьётся и звёздами ложится на берег =====
const NFL = 84;
function flake(i, t) {
  const t0 = LS(9) - 1;
  const x0 = 1300 + hash(i) * 1900, y0 = -500 + hash(i + 100) * 1100;
  const tt = t - t0;
  return [x0 + Math.sin(tt * 0.9 + i) * 80 + Math.cos(tt * 1.7 + i * 2) * 30, y0 + tt * 70 + Math.sin(tt * 1.3 + i) * 20];
}
function starTarget(i) {
  if (i % 3 === 0) { const x = ICE_END + 120 + hash(i + 7) * 900; return [x, FOOT - 40 + hash(i + 9) * 200]; }
  const x = 1250 + hash(i + 11) * 2000; return [x, ICE_TOP - 22 - Math.sin(x * 0.004) * 16 - hash(i) * 30];
}
function snowScene(g, t) {
  paper(g);
  const tq = qt(t), a = LS(9), z = EV.zvezdami;
  const up = ease(inv(a - 0.1, a + 1.0, tq)), back = ease(inv(z - 0.2, EV.breg + 0.3, tq));
  const s = lerp(lerp(1.45, 1.2, up), 0.72, back), cy = lerp(lerp(650, 570, up), 560, back), cx = lerp(2030, 2080, back);
  camera(g, cx, cy, s);
  farBank(g, 600, 3700, tq);
  iceBand(g, 600, ICE_END + 200, tq);
  nearBank(g, tq);
  for (let i = 0; i < 3; i++) {
    const bx = 1620 + i * 140, by = 712 + i * 6;
    drawBoy(g, bx, by, boyPose(tq > a + 0.3 ? "catch" : "laugh", tq + i * 0.3), { ...BOYS[i], size: 0.7 }, 1, tq);
  }
  const P = goosePose("sit", tq, ease(inv(a, a + 0.9, tq)));
  drawGoose(g, 2240, FOOT, P, -1, 1.15, tq, 3);
  // снег: мелькает (часть снежинок через лист), вьётся спиралями; на «Звездами» — звёздочки летят на берег
  for (let i = 0; i < NFL; i++) {
    const p = flake(i, tq);
    const st = z + hash(i + 300) * 0.9, u = ease(inv(st, st + 1.1, tq));
    const tgt = starTarget(i);
    const pos = u > 0 ? [lerp(p[0], tgt[0], u), lerp(p[1], tgt[1], u) - Math.sin(u * PI) * 60] : p;
    if (u <= 0 && i % 4 === 0 && (BOIL + i) % 3 === 0) continue; // мелькает
    const r = 13 + hash(i + 200) * 13;
    if (tq > z - 0.05 + hash(i + 300) * 0.3) {
      const pop = spr(tq, z - 0.05 + hash(i + 300) * 0.3, 0.4);
      pen(g, starPts(pos[0], pos[1], r * (0.8 + 0.5 * pop), tq * (1 - u) + i), { w: 2.2, closed: true, seed: 1000 + i, p: 1, j: 0.6 });
    } else snowflake(g, pos[0], pos[1], r, tq * (0.5 + hash(i)) + i, 1000 + i);
    // завитки «вьётся» за частью снежинок
    if (u <= 0 && i % 5 === 0 && tq > EV.vyotsya - 0.2) {
      const sp = []; for (let k2 = 0; k2 < 14; k2++) { const an = k2 * 0.55 + tq * 3 + i; sp.push([pos[0] + Math.cos(an) * k2 * 3.2, pos[1] - 40 + Math.sin(an) * k2 * 2.4]); }
      pen(g, sp, { w: 1.2, a: 0.4, seed: 1100 + i, p: 1, soft: true });
    }
  }
  // на «брег» по берегу пробегает блик
  const gb = inv(EV.breg - 0.1, EV.breg + 0.7, tq);
  if (gb > 0 && gb < 1) { const xx = lerp(1000, 3400, gb); eraser(g, [[xx - 60, ICE_TOP - 50], [xx + 60, ICE_TOP - 10]], 10, 0.9, 1200); }
}

// ===== Книга: порядок листов и перелистывания =====
const SCENES = [
  { f: titleScene, a: 0 },
  { f: parquetScene, a: LS(1), flip: true },
  { f: riverScene, a: LS(2) },
  { f: skatersScene, a: LS(3), flip: true },
  { f: skatesScene, a: LS(4) },
  { f: gooseScene, a: LS(5), flip: true },
  { f: feetScene, a: LS(7) },
  { f: fallScene, a: LS(8) },
  { f: snowScene, a: LS(9) },
  { f: finalScene, a: EV.fin, flip: true },
];
const FL0 = 0.34, FL1 = 0.08; // перелистывание: от a − FL0 до a + FL1
let OFF = null;
function sceneAt(t) { let k = 0; for (let i = 0; i < SCENES.length; i++) if (t >= SCENES[i].a) k = i; return k; }
function clipPoly(poly, n, c) { // часть многоугольника, где dot(p, n) >= c
  const out = [];
  for (let i = 0; i < poly.length; i++) {
    const p = poly[i], q = poly[(i + 1) % poly.length], dp = p[0] * n[0] + p[1] * n[1] - c, dq = q[0] * n[0] + q[1] * n[1] - c;
    if (dp >= 0) out.push(p);
    if ((dp >= 0) !== (dq >= 0)) { const u = dp / (dp - dq); out.push([lerp(p[0], q[0], u), lerp(p[1], q[1], u)]); }
  }
  return out;
}
function drawBook(g, t) {
  const fast = t > EV.skolzit - 0.05 && t < EV.padaet + 0.5;
  BOIL = Math.floor(t * (fast ? 30 : FPS_D));
  let k = sceneAt(t), flip = null;
  for (let i = 1; i < SCENES.length; i++) if (SCENES[i].flip && t >= SCENES[i].a - FL0 && t < SCENES[i].a + FL1) flip = i;
  if (flip === null) { SCENES[k].f(g, t); }
  else {
    const u = easeIO(inv(SCENES[flip].a - FL0, SCENES[flip].a + FL1, t));
    if (!OFF) OFF = mk(W, H);
    const og = OFF.getContext("2d");
    reset(og); SCENES[flip - 1].f(og, t); reset(og);
    reset(g); SCENES[flip].f(g, Math.max(t, SCENES[flip].a - 0.02)); reset(g); SC = 1;
    // уголок C = (W, H) тянется к P; линия сгиба — серединный перпендикуляр
    const C = [W, H], P = [lerp(W, -W * 0.25, u), lerp(H, H * 0.25, u) - Math.sin(u * PI) * 260];
    const n = [C[0] - P[0], C[1] - P[1]], M = [(C[0] + P[0]) / 2, (C[1] + P[1]) / 2], c = n[0] * M[0] + n[1] * M[1];
    const page = [[0, 0], [W, 0], [W, H], [0, H]];
    const stay = clipPoly(page, [-n[0], -n[1]], -c), gone = clipPoly(page, n, c);
    if (stay.length > 2) { g.save(); g.beginPath(); stay.forEach((p, i) => (i ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1]))); g.closePath(); g.clip(); g.drawImage(OFF, 0, 0); g.restore(); }
    if (gone.length > 2) {
      const nn = Math.hypot(n[0], n[1]) || 1, nx = n[0] / nn, ny = n[1] / nn;
      const refl = gone.map((p) => { const d = p[0] * nx + p[1] * ny - c / nn; return [p[0] - 2 * d * nx, p[1] - 2 * d * ny]; });
      // тень от загнутого листа
      g.save(); g.globalAlpha = 0.25; g.fillStyle = "#3a3630"; g.filter = "blur(14px)";
      g.beginPath(); refl.forEach((p, i) => (i ? g.lineTo(p[0] + 18, p[1] + 14) : g.moveTo(p[0] + 18, p[1] + 14))); g.closePath(); g.fill(); g.restore();
      // оборот листа: та же бумага, чуть темнее к сгибу
      g.save(); g.beginPath(); refl.forEach((p, i) => (i ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1]))); g.closePath(); g.clip();
      g.drawImage(PAPER, 0, 0);
      const gr = g.createLinearGradient(M[0], M[1], M[0] - nx * 300, M[1] - ny * 300);
      gr.addColorStop(0, "rgba(60,55,45,0.28)"); gr.addColorStop(0.3, "rgba(60,55,45,0.06)"); gr.addColorStop(1, "rgba(255,255,255,0.1)");
      g.fillStyle = gr; g.fillRect(0, 0, W, H); g.restore();
      pen(g, sharp(refl, 4), { w: 2, closed: true, seed: 960, p: 1, j: 0.5, a: 0.7 });
    }
  }
  pageEdges(g, t, fast);
}
// край блокнота справа: стопка листов, уголок трепещет — блокнот листают
function pageEdges(g, t, fast) {
  reset(g); SC = 1;
  for (let i = 0; i < 4; i++) pen(g, [[W - 5 - i * 4, 0], [W - 4 - i * 4, H * 0.5], [W - 5 - i * 4, H]], { w: 1, a: 0.35, seed: 970 + i, p: 1, j: 0.4 });
  const sz = (fast ? 40 : 16) + hash(BOIL) * (fast ? 60 : 22);
  const tri = [[W, H - sz * 1.4], [W - sz * 1.1, H], [W - sz * 0.9, H - sz * 0.9]];
  g.save(); g.globalAlpha = 0.2; g.fillStyle = "#3a3630"; g.beginPath(); g.moveTo(W, H - sz * 1.5); g.lineTo(W - sz * 1.2, H); g.lineTo(W, H); g.closePath(); g.fill(); g.restore();
  paperFill(g, tri, 980); pen(g, tri, { w: 1.4, closed: true, seed: 981, p: 1, a: 0.7 });
}
