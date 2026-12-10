// ---------- Чиби-герои: Ахилл и Гектор, троянки, боги ----------
// Локальные координаты: начало — земля между ступнями, y вверх отрицательный, герой смотрит в +x (dir = 1).
const INK = "#2b1b17";
const HERO = {
  ach: { skin: "#ffdcc2", skinS: "#efb391", hair: "#f6c64f", hairS: "#d09a26", eye: "#d4860f", armor: "#f6c84a", armorS: "#cf951f", armorH: "#fff5bd",
    tunic: "#cf3239", tunicS: "#981d26", cape: "#de3b40", capeS: "#a92731", crest: "#e63b3b", crestS: "#a8222a", helm: "#f6c84a", helmS: "#c98d1c",
    shield: "#f2bb3a", shieldS: "#c98f1c", emblem: "star", emb: "#fff8d8", boot: "#7a4a26", spear: "#8a5a2e", tip: "#e9e3d0" },
  hec: { skin: "#f7d0b0", skinS: "#dba27f", hair: "#4b2d1e", hairS: "#2d1a11", eye: "#3a6cb5", armor: "#d59c5c", armorS: "#a86f35", armorH: "#ffe3b6",
    tunic: "#2f60b2", tunicS: "#1f4280", cape: "#3769c2", capeS: "#244b8f", crest: "#2c417d", crestS: "#1a2a56", helm: "#c78a4c", helmS: "#996230",
    shield: "#3b70c6", shieldS: "#27508f", emblem: "tri", emb: "#f5f0e4", boot: "#5a3a22", spear: "#7a5030", tip: "#d8d2c2" },
};
function ink(g, col, lw) { g.fillStyle = col; g.fill(); g.lineWidth = lw; g.strokeStyle = INK; g.stroke(); }
function circ(g, x, y, r) { g.beginPath(); g.arc(x, y, r, 0, TAU); }
function ell(g, x, y, rx, ry, a = 0) { g.beginPath(); g.ellipse(x, y, Math.max(0.1, rx), Math.max(0.1, ry), a, 0, TAU); }
// конечность-«колбаска» по точкам с толщиной
function sausage(g, pts, w, col, lw) {
  g.beginPath(); g.moveTo(pts[0][0], pts[0][1]); for (let i = 1; i < pts.length; i++) g.lineTo(pts[i][0], pts[i][1]);
  g.lineCap = "round"; g.lineJoin = "round";
  g.lineWidth = w + lw * 2; g.strokeStyle = INK; g.stroke();
  g.lineWidth = w; g.strokeStyle = col; g.stroke();
}
function ik2(ax, ay, bx, by, L1, L2, sign) {
  let dx = bx - ax, dy = by - ay, d = Math.hypot(dx, dy) || 1e-3;
  const md = L1 + L2 - 0.3; if (d > md) { bx = ax + dx / d * md; by = ay + dy / d * md; dx = bx - ax; dy = by - ay; d = md; }
  const a = (L1 * L1 - L2 * L2 + d * d) / (2 * d), h = Math.sqrt(Math.max(0, L1 * L1 - a * a));
  const px = ax + a * dx / d, py = ay + a * dy / d;
  return [px + sign * h * dy / d, py - sign * h * dx / d, bx, by];
}

// поза: из состояния героя считаем всё, что нужно и для рисования, и для проверок
function chibiPose(st) {
  const P = {};
  const pose = st.pose || "run";
  const ph = (st.phase || 0) * TAU;
  let bob = 0, lean = 0;
  const A = 30; // полуширина шага
  let fN, fF, aN, aF; // ступни и углы рук (от вертикали вниз, + вперёд)
  if (pose === "run") {
    const foot = (p) => { const c = Math.cos(p), s = Math.sin(p); return [c * A, s > 0 ? -s * 26 : 0]; };
    fN = foot(ph); fF = foot(ph + PI);
    bob = -Math.abs(Math.cos(ph)) * 7; lean = 0.14;
    aN = -Math.cos(ph) * 0.95; aF = -1.32 + Math.cos(ph) * 0.2; // дальняя кисть остаётся видна за краем кирасы
  } else if (pose === "walk") {
    const foot = (p) => { const c = Math.cos(p), s = Math.sin(p); return [c * 20, s > 0 ? -s * 12 : 0]; };
    fN = foot(ph); fF = foot(ph + PI);
    bob = -Math.abs(Math.cos(ph)) * 4; lean = 0.04;
    aN = -Math.cos(ph) * 0.45; aF = -1.03 + Math.cos(ph) * 0.16;
  } else if (pose === "tremble") {
    fN = [10, 0]; fF = [-10, 0]; bob = 4; lean = -0.05; aN = 0.9; aF = 0.9;
  } else { // stand
    fN = [16, 0]; fF = [-16, 0]; lean = 0; aN = 0.12; aF = -0.9;
  }
  P.pose = pose; P.lean = lean + (st.leanAdd || 0);
  P.hipN = [5, -62 + bob]; P.hipF = [-6, -62 + bob];
  P.fN = fN; P.fF = fF; P.aN = aN; P.aF = aF; P.bob = bob;
  return P;
}

function chibiDraw(g, st) {
  const C = HERO[st.hero];
  const P = chibiPose(st);
  const s = st.s || 1, dir = st.dir || 1, lw = 4 / s * (st.lwk || 1) * s; // толщина контура в локальных единицах
  const LW = 3.6 / Math.max(0.35, s) * Math.min(1.4, s) ;
  g.save();
  g.translate(st.x, st.y); g.scale(s * dir, s);
  const t = st.t || 0;
  const shake = P.pose === "tremble" ? Math.sin(t * 46) * 2.2 : 0;
  g.translate(shake, 0);
  const L = 3.4; // контур
  // тень на земле
  g.save(); g.globalAlpha = 0.22; ell(g, 0, 2, 52, 9); g.fillStyle = "#3a2410"; g.fill(); g.restore();
  // ---- верх тела поворачивается наклоном вокруг таза
  const hip = [0, -62 + P.bob];
  const rot = (x, y) => { const c = Math.cos(P.lean), sn = Math.sin(P.lean), dx = x - hip[0], dy = y - hip[1]; return [hip[0] + dx * c - dy * sn, hip[1] + dx * sn + dy * c]; };
  const shN = rot(14, -112 + P.bob), shF = rot(-10, -114 + P.bob);
  const armFK = (sh, a, bend) => { const e = [sh[0] + Math.sin(a + P.lean) * 22, sh[1] + Math.cos(a + P.lean) * 22]; const b = a + (a < 0 ? bend * lerp(1, 0.25, clamp(-a / 0.8)) : bend); const h = [e[0] + Math.sin(b + P.lean) * 20, e[1] + Math.cos(b + P.lean) * 20]; return [e, h]; };
  const runBend = P.pose === "run" ? 1.5 : P.pose === "walk" ? 0.7 : P.pose === "tremble" ? 2.2 : 0.35;
  let [eF, hF] = armFK(shF, P.aF, P.pose === "tremble" ? runBend : 0.4);
  let [eN, hN] = armFK(shN, P.aN, runBend);
  if (P.pose === "stand" && st.spear) { eN = rot(34, -92); hN = rot(40, -112); }
  if (st.spearShoulder) {
    eN = rot(27, -90 + P.bob); hN = rot(45, -111 + P.bob);
    eF = rot(-32, -100 + P.bob); hF = rot(-45 + 3 * Math.cos((st.phase || 0) * TAU), -81 + P.bob);
  }
  if (st.armsUp) { const k = st.armsUp; eN = [lerp(eN[0], 40, k), lerp(eN[1], -118, k)]; hN = [lerp(hN[0], 44, k), lerp(hN[1], -150, k)]; eF = [lerp(eF[0], 16, k), lerp(eF[1], -120, k)]; hF = [lerp(hF[0], 24, k), lerp(hF[1], -152, k)]; }
  P.elbows = [eN, eF];
  const wind = st.wind ?? (P.pose === "run" ? 1 : 0.25);
  // плащ
  g.beginPath();
  const cp0 = rot(-8, -122 + P.bob), cp1 = rot(10, -122 + P.bob);
  const wv = Math.sin(t * 9) * 8 * wind;
  g.moveTo(cp1[0], cp1[1]);
  g.bezierCurveTo(cp0[0] - 30, cp0[1] + 10, -60 - 50 * wind, -86 + wv, -70 - 70 * wind, -66 + wv * 1.5 + 30 * (1 - wind));
  g.bezierCurveTo(-60 - 50 * wind, -40 - wv, -30, -46, -14, -60 + P.bob);
  g.closePath(); ink(g, C.cape, L);
  g.beginPath(); g.moveTo(cp0[0] - 6, cp0[1] + 12); g.bezierCurveTo(-40 - 30 * wind, -80 + wv, -50 - 50 * wind, -70 + wv, -62 - 64 * wind, -64 + wv * 1.5 + 30 * (1 - wind));
  g.lineTo(-40 - 40 * wind, -52); g.closePath(); g.fillStyle = C.capeS; g.fill();
  // щит за спиной
  { const c = rot(-26, -96 + P.bob); ell(g, c[0], c[1], 20, 38, P.lean); ink(g, C.shield, L); ell(g, c[0] - 3, c[1], 13, 29, P.lean); g.lineWidth = 2.2; g.strokeStyle = C.shieldS; g.stroke();
    g.save(); g.translate(c[0] - 4, c[1]); g.rotate(P.lean); g.scale(0.5, 1); emblem(g, C.emblem, C.emb, 16); g.restore(); }
  // дальняя нога
  const leg = (hp, f, col, colS) => {
    const k = ik2(hp[0], hp[1], f[0], f[1] - 8, 30, 30, 1);
    sausage(g, [hp, [k[0], k[1]], [k[2], k[3]]], 17, col, L);
    // сандалия-сапожок: подошва параллельна земле на опоре
    const lifted = f[1] < -1;
    g.save(); g.translate(k[2], k[3]); g.rotate(lifted ? -0.25 : 0);
    g.beginPath(); g.moveTo(-10, -4); g.quadraticCurveTo(-11, 9, -4, 9); g.lineTo(18, 9); g.quadraticCurveTo(22, 2, 12, -3); g.closePath(); ink(g, C.boot, L * 0.85);
    g.restore();
    return [k[0], k[1]];
  };
  const kF = leg(P.hipF, P.fF, C.skinS, C.skinS);
  // дальняя рука (за туловищем; в дрожи — спереди, обе кисти у подбородка)
  const farFront = P.pose === "tremble";
  if (farFront) { hF = [hN[0] - 16, hN[1] + 4]; eF = [eN[0] - 22, eN[1] + 4]; }
  if (!farFront) { sausage(g, [shF, eF, hF], 14, C.skinS, L); circ(g, hF[0], hF[1], 8.5); ink(g, C.skinS, L * 0.8); }
  // туника-юбка
  g.beginPath();
  const w0 = rot(-24, -78 + P.bob), w1 = rot(26, -78 + P.bob);
  g.moveTo(w0[0], w0[1]); g.lineTo(w1[0], w1[1]); g.lineTo(32, -46 + P.bob); g.quadraticCurveTo(4, -38 + P.bob, -28, -46 + P.bob); g.closePath();
  ink(g, C.tunic, L);
  g.lineWidth = 2.4; g.strokeStyle = C.tunicS; for (let i = -2; i <= 2; i++) { g.beginPath(); g.moveTo(i * 9 + 2, -74 + P.bob); g.lineTo(i * 11 + 2, -46 + P.bob); g.stroke(); }
  // кираса
  g.save(); g.translate(hip[0], hip[1]); g.rotate(P.lean); g.translate(-hip[0], -hip[1]);
  const by = P.bob;
  g.beginPath(); g.moveTo(-24, -72 + by); g.quadraticCurveTo(-30, -104 + by, -18, -126 + by); g.quadraticCurveTo(4, -134 + by, 26, -124 + by); g.quadraticCurveTo(36, -100 + by, 26, -72 + by); g.quadraticCurveTo(2, -66 + by, -24, -72 + by); g.closePath();
  ink(g, C.armor, L);
  g.save(); g.clip(); g.fillStyle = C.armorS; g.beginPath(); g.moveTo(-40, -140 + by); g.lineTo(-6, -140 + by); g.quadraticCurveTo(-14, -100 + by, -2, -60 + by); g.lineTo(-40, -60 + by); g.fill(); g.restore();
  g.strokeStyle = C.armorH; g.lineWidth = 3.5; g.beginPath(); g.moveTo(14, -118 + by); g.quadraticCurveTo(22, -110 + by, 22, -96 + by); g.stroke();
  g.strokeStyle = INK; g.lineWidth = 2; g.beginPath(); g.moveTo(-12, -92 + by); g.quadraticCurveTo(2, -86 + by, 18, -92 + by); g.stroke();
  // ремень
  g.beginPath(); g.moveTo(-25, -76 + by); g.quadraticCurveTo(2, -70 + by, 27, -76 + by); g.lineWidth = 6; g.strokeStyle = INK; g.stroke(); g.lineWidth = 3; g.strokeStyle = C.tunicS; g.stroke();
  g.restore();
  // ближняя нога
  const kN = leg(P.hipN, P.fN, C.skin, C.skinS);
  // В стойке и на плече древко рисуется до головы, чтобы не перекрывать лицо.
  const spearBehind = st.spear && (P.pose === "stand" || st.spearShoulder);
  const drawSpear = () => {
    let ang = st.spearShoulder ? -2.94 + Math.sin(t * 7) * 0.045 * (st.spearWob || 0) : (P.pose === "run" ? -0.25 : -1.45);
    if (st.spearAng != null) ang = st.spearAng;
    const len = P.pose === "stand" ? 330 : 190, back = st.spearShoulder ? 30 : P.pose === "stand" ? 62 : 70;
    const ca = Math.cos(ang), sa = Math.sin(ang);
    const p0 = [hN[0] - ca * back, hN[1] - sa * back], p1 = [hN[0] + ca * (len - back), hN[1] + sa * (len - back)];
    sausage(g, [p0, p1], 6, C.spear, L * 0.8);
    g.save(); g.translate(p1[0], p1[1]); g.rotate(ang);
    g.beginPath(); g.moveTo(-4, -8); g.lineTo(30, 0); g.lineTo(-4, 8); g.closePath(); ink(g, C.tip, L * 0.8); g.restore();
    P.spearTip = p1;
  };
  if (spearBehind) {
    if (P.pose === "stand") hN = [hN[0] + 18, hN[1]];
    drawSpear();
  }
  P.knees = [kN, kF];
  // голова
  const neck = rot(6, -126 + P.bob);
  const hc = rot(14, -194 + P.bob);
  P.head = hc;
  chibiHead(g, hc[0], hc[1], C, st, P, L);
  // ближняя рука + копьё
  sausage(g, [shN, eN, hN], 14, C.skin, L);
  if (farFront) { sausage(g, [shF, eF, hF], 14, C.skinS, L); circ(g, hF[0], hF[1], 8.5); ink(g, C.skinS, L * 0.8); }
  if (st.spear && !spearBehind) drawSpear();
  circ(g, hN[0], hN[1], 9); ink(g, C.skin, L * 0.8);
  if (st.spearShoulder) {
    g.beginPath(); g.moveTo(hN[0] - 4, hN[1] - 2); g.quadraticCurveTo(hN[0] + 3, hN[1] - 2, hN[0] + 3, hN[1] + 4);
    g.strokeStyle = C.skinS; g.lineWidth = 2; g.stroke();
  }
  P.hands = [hN, hF];
  g.restore();
  return P;
}

function emblem(g, kind, col, r) {
  g.fillStyle = col;
  if (kind === "star") { g.beginPath(); for (let i = 0; i < 16; i++) { const rr = i % 2 ? r * 0.38 : r; const a = i / 16 * TAU - PI / 2; g.lineTo(Math.cos(a) * rr, Math.sin(a) * rr); } g.closePath(); g.fill(); }
  else { for (let k = 0; k < 3; k++) { g.save(); g.rotate(k * TAU / 3); g.beginPath(); g.moveTo(-r * 0.12, 0); g.lineTo(-r * 0.12, -r * 0.6); g.lineTo(r * 0.35, -r * 0.9); g.lineTo(r * 0.6, -r * 0.82); g.lineTo(r * 0.3, -r * 0.62); g.lineTo(r * 0.12, -r * 0.5); g.lineTo(r * 0.12, 0); g.closePath(); g.fill(); g.restore(); } circ(g, 0, 0, r * 0.18); g.fill(); }
}

// большая голова: лицо в 3/4, глаза, шлем с гребнем
function chibiHead(g, x, y, C, st, P, L) {
  const R = 74;
  const back = st.lookBack ? -1 : 1;
  const t = st.t || 0;
  const wind = st.wind ?? (P.pose === "run" ? 1 : 0.25);
  g.save(); g.translate(x, y); g.scale(back, 1); g.rotate((st.headTilt || 0) + (P.pose === "run" ? 0.06 : 0));
  // гребень (за шлемом), развевается назад
  const cw = Math.sin(t * 10) * 5 * wind;
  g.beginPath(); g.moveTo(10, -R - 6);
  g.bezierCurveTo(-30, -R - 60 + cw, -110 - 30 * wind, -R - 40 + cw, -130 - 40 * wind, -R + 10 + cw * 2);
  g.bezierCurveTo(-100, -R - 6 + cw, -60, -R + 2, -34, -R + 14); g.closePath(); ink(g, C.crest, L);
  g.strokeStyle = C.crestS; g.lineWidth = 3;
  for (let i = 1; i < 6; i++) { const u = i / 6; g.beginPath(); g.moveTo(-10 - u * 90 * (1 + 0.3 * wind), -R - 30 + u * 20 + cw * u); g.lineTo(-22 - u * 92 * (1 + 0.3 * wind), -R - 10 + u * 28 + cw * u); g.stroke(); }
  // волосы сзади/по бокам
  g.beginPath(); g.moveTo(-R + 4, -6); g.quadraticCurveTo(-R - 8, 40, -R + 18, 58); g.lineTo(-30, 46); g.closePath(); ink(g, C.hair, L);
  // лицо
  ell(g, 6, 6, R * 0.96, R * 0.9); ink(g, C.skin, L);
  // тень на щеке (дальняя сторона)
  g.save(); ell(g, 6, 6, R * 0.96, R * 0.9); g.clip(); g.fillStyle = C.skinS; ell(g, -58, 30, 40, 60); g.fill(); g.restore();
  // ухо
  ell(g, -36, 14, 11, 15); ink(g, C.skin, L * 0.8);
  // шлем: купол + нащёчник сзади, лицевой вырез спереди
  g.beginPath();
  g.moveTo(-R + 2, 26); g.bezierCurveTo(-R - 12, -40, -40, -R - 16, 14, -R - 10);
  g.bezierCurveTo(60, -R - 6, R + 12, -40, R + 6, -14);
  g.lineTo(R - 6, -10); g.quadraticCurveTo(30, -38, -8, -26); g.quadraticCurveTo(-22, -10, -20, 20); g.lineTo(-16, 44); g.lineTo(-44, 50); g.closePath();
  ink(g, C.helm, L);
  g.save(); g.clip(); g.fillStyle = C.helmS; g.beginPath(); g.moveTo(-R - 20, -80); g.lineTo(-20, -80); g.quadraticCurveTo(-46, -20, -30, 60); g.lineTo(-R - 20, 60); g.fill(); g.restore();
  g.strokeStyle = "#fff6c8"; g.lineWidth = 5; g.lineCap = "round"; g.beginPath(); g.moveTo(-10, -R + 4); g.quadraticCurveTo(26, -R + 2, 46, -R + 18); g.stroke();
  // чёлка из-под шлема
  g.beginPath(); g.moveTo(-8, -26); g.quadraticCurveTo(10, -12, 16, -24); g.quadraticCurveTo(30, -10, 38, -22); g.quadraticCurveTo(52, -10, 62, -16); g.quadraticCurveTo(46, -34, 20, -36); g.closePath(); ink(g, C.hair, L * 0.8);
  // лицо: глаза, брови, рот
  face(g, C, st, t);
  g.restore();
}

function face(g, C, st, t) {
  const ex = [14, 54], ey = 12, expr = st.expr || "normal";
  const blink = (st.blink != null) ? st.blink : ((t % 3.1) < 0.09 ? 1 : 0);
  g.lineCap = "round"; g.lineJoin = "round";
  for (let i = 0; i < 2; i++) {
    const x = ex[i], w = i ? 13 : 15, h = 21;
    if (expr === "happy" || blink) {
      g.beginPath(); if (expr === "happy") g.arc(x, ey + 6, w * 0.8, PI * 1.1, PI * 1.9); else { g.moveTo(x - w, ey + 4); g.quadraticCurveTo(x, ey + 10, x + w, ey + 4); }
      g.lineWidth = 4.5; g.strokeStyle = INK; g.stroke(); continue;
    }
    if (expr === "squint") { g.beginPath(); g.moveTo(x - w, ey - 6); g.lineTo(x + w * 0.6, ey + 2); g.lineTo(x - w, ey + 10); g.lineWidth = 5; g.strokeStyle = INK; g.stroke(); continue; }
    // белок
    ell(g, x, ey, w, h); g.fillStyle = "#ffffff"; g.fill(); g.lineWidth = 3; g.strokeStyle = INK; g.stroke();
    const scared = expr === "scared" || expr === "shock";
    const pr = scared ? 4.5 : 11, look = st.lookX || 3;
    if (scared) { circ(g, x + look * 0.4 + Math.sin(t * 50) * (expr === "shock" ? 1.4 : 0.8), ey + 2, pr); g.fillStyle = INK; g.fill(); }
    else {
      ell(g, x + look, ey + 3, pr, pr * 1.45); g.fillStyle = C.eye; g.fill();
      ell(g, x + look, ey + 6, pr * 0.55, pr * 0.85); g.fillStyle = INK; g.fill();
      circ(g, x + look + 4, ey - 4, 4.2); g.fillStyle = "#fff"; g.fill();
      circ(g, x + look - 4, ey + 10, 2); g.fill();
      if (st.glowEyes) { g.save(); g.globalCompositeOperation = "lighter"; const gr = g.createRadialGradient(x + look, ey + 3, 0, x + look, ey + 3, 26); gr.addColorStop(0, `rgba(255,236,150,${st.glowEyes})`); gr.addColorStop(1, "rgba(255,180,60,0)"); g.fillStyle = gr; g.fillRect(x - 30, ey - 30, 60, 60); g.restore(); }
    }
    // верхнее веко
    g.beginPath(); g.ellipse(x, ey, w + 1, h + 1, 0, PI * 1.08, PI * 1.92); g.lineWidth = 5.5; g.strokeStyle = INK; g.stroke();
  }
  // брови
  g.lineWidth = 4.5; g.strokeStyle = C.hairS;
  const bro = expr === "determined" ? [[0, -10, 28, -2], [42, -2, 66, -12]] : (expr === "scared" || expr === "shock") ? [[0, -6, 26, -16], [42, -18, 66, -8]] : [[2, -14, 26, -16], [42, -16, 66, -14]];
  for (const b of bro) { g.beginPath(); g.moveTo(b[0], b[1] - 4); g.lineTo(b[2], b[3] - 4); g.stroke(); }
  // румянец
  g.fillStyle = "rgba(255,120,120,.35)"; ell(g, 4, 38, 11, 6); g.fill(); ell(g, 64, 38, 9, 5); g.fill();
  // рот
  g.lineWidth = 3.5; g.strokeStyle = INK;
  if (expr === "scared") { g.beginPath(); g.moveTo(26, 46); for (let i = 1; i <= 4; i++) g.lineTo(26 + i * 5, 46 + (i % 2 ? -4 : 0)); g.stroke(); }
  else if (expr === "shock") { ell(g, 36, 48, 7, 10); g.fillStyle = "#7a2a2a"; g.fill(); g.stroke(); }
  else if (expr === "determined") { g.beginPath(); g.moveTo(26, 46); g.quadraticCurveTo(36, 42, 46, 46); g.stroke(); }
  else if (expr === "yell") { g.beginPath(); g.moveTo(24, 40); g.lineTo(48, 40); g.quadraticCurveTo(46, 60, 36, 60); g.quadraticCurveTo(26, 60, 24, 40); g.closePath(); g.fillStyle = "#8a2b2b"; g.fill(); g.stroke(); }
  else { g.beginPath(); g.moveTo(28, 44); g.quadraticCurveTo(36, 50, 44, 44); g.stroke(); }
  // пот
  if (st.sweat) { const k = st.sweat; for (const [dx, dy, sc] of [[74, -26, 1], [84, 8, 0.7]]) { const yy = dy + ((t * 30 + dx) % 14) * 0.3; drop(g, dx, yy, 10 * sc * k); } }
}
function drop(g, x, y, r) { if (r <= 0.3) return; g.beginPath(); g.moveTo(x, y - r * 1.8); g.quadraticCurveTo(x + r, y, x, y + r * 0.8); g.quadraticCurveTo(x - r, y, x, y - r * 1.8); ink(g, "#bfe8ff", 2.2); circ(g, x - r * 0.25, y, r * 0.25); g.fillStyle = "#fff"; g.fill(); }

// ---------- троянка у водоёма (длинное платье: ноги не видны) ----------
const GIRLS = [
  { dress: "#f2a7c3", dressS: "#d27a9c", hair: "#5a3322", hairS: "#3a2014", skin: "#f8d6ba", skinS: "#e0ad8c", eye: "#6a4a2a" },
  { dress: "#a8d8f0", dressS: "#74b3d6", hair: "#2f1d14", hairS: "#1c110b", skin: "#f3cdb0", skinS: "#d9a383", eye: "#3a6a4a" },
  { dress: "#f6e08a", dressS: "#d8bb4e", hair: "#8a4a22", hairS: "#5e3014", skin: "#fbdcc4", skinS: "#e5b494", eye: "#7a4a2a" },
];
function girlDraw(g, x, y, s, dir, k, t, wash, small) {
  const C = GIRLS[k % 3], L = 3.4;
  g.save(); g.translate(x, y); g.scale(s * dir, s);
  g.save(); g.globalAlpha = 0.2; ell(g, 0, 2, 46, 8); g.fillStyle = "#3a2410"; g.fill(); g.restore();
  const sw = Math.sin(t * 5 + k) * wash; // движение стирки
  // руки к белью: обе впереди тела (кисти ниже груди), видны всегда
  const shN = [12, -108], shF = [-4, -110];
  const hN = [44, -66 + sw * 12], hF = [32, -70 - sw * 12];
  const eN = ik2(shN[0], shN[1], hN[0], hN[1], 24, 24, -1), eF = ik2(shF[0], shF[1], hF[0], hF[1], 24, 24, -1);
  // платье до земли
  g.beginPath(); g.moveTo(-18, -124); g.quadraticCurveTo(4, -132, 24, -124); g.quadraticCurveTo(30, -70, 44, -2); g.quadraticCurveTo(4, 6, -40, -2); g.quadraticCurveTo(-28, -70, -18, -124); g.closePath(); ink(g, C.dress, L);
  g.save(); g.clip(); g.fillStyle = C.dressS; g.beginPath(); g.moveTo(-50, -130); g.lineTo(-6, -130); g.quadraticCurveTo(-14, -60, -2, 10); g.lineTo(-50, 10); g.fill(); g.restore();
  g.strokeStyle = C.dressS; g.lineWidth = 2.5; for (const fx of [-14, 6, 24]) { g.beginPath(); g.moveTo(fx * 0.6, -100); g.quadraticCurveTo(fx, -50, fx * 1.3, -6); g.stroke(); }
  // голова
  g.save(); g.translate(14, -186);
  g.beginPath(); g.moveTo(-60, -20); g.quadraticCurveTo(-82, 50, -52, 76); g.lineTo(-14, 50); g.closePath(); ink(g, C.hair, L); // волосы сзади
  circ(g, -40, -60, 26); ink(g, C.hair, L); // пучок
  ell(g, 6, 6, 70, 66); ink(g, C.skin, L);
  g.save(); ell(g, 6, 6, 70, 66); g.clip(); g.fillStyle = C.skinS; ell(g, -54, 30, 36, 56); g.fill(); g.restore();
  g.beginPath(); g.moveTo(-64, 10); g.bezierCurveTo(-70, -60, 10, -86, 60, -40); g.quadraticCurveTo(70, -20, 72, -4); g.quadraticCurveTo(50, -30, 20, -24); g.quadraticCurveTo(-10, -20, -30, 6); g.closePath(); ink(g, C.hair, L);
  g.strokeStyle = "#ffd75a"; g.lineWidth = 5; g.beginPath(); g.arc(4, 4, 70, PI * 1.12, PI * 1.62); g.stroke(); // ободок
  face(g, { eye: C.eye, hairS: C.hairS }, { expr: wash > 0.5 ? "happy" : "normal", t, blink: null }, t);
  g.restore();
  // обе руки перед платьем (стирают)
  sausage(g, [shF, [eF[0], eF[1]], hF], 12, C.skinS, L); circ(g, hF[0], hF[1], 8); ink(g, C.skinS, L * 0.8);
  sausage(g, [shN, [eN[0], eN[1]], hN], 12, C.skin, L); circ(g, hN[0], hN[1], 8); ink(g, C.skin, L * 0.8);
  g.restore();
}

// ---------- боги над облаком: голова и плечи ----------
const GODS = {
  zeus: { skin: "#f7d3b4", skinS: "#dfa987", hair: "#f2f2f2", hairS: "#c9c9d6", eye: "#3a5ab0", robe: "#ffffff", robeS: "#cfd6e6" },
  hera: { skin: "#f9dac2", skinS: "#e2b092", hair: "#3a2216", hairS: "#22130c", eye: "#7a3ab0", robe: "#b84fd0", robeS: "#8a2fa0" },
  athena: { skin: "#f6d2b2", skinS: "#dca784", hair: "#6a4428", hairS: "#4a2c18", eye: "#4a7a5a", robe: "#7aa8d8", robeS: "#4f80b8" },
  apollo: { skin: "#fbdcc0", skinS: "#e6b494", hair: "#ffd24a", hairS: "#d8a020", eye: "#e08a1a", robe: "#ffb347", robeS: "#e08a1a" },
  hermes: { skin: "#f6cfaf", skinS: "#dba381", hair: "#8a5a2a", hairS: "#5a3418", eye: "#3a8a7a", robe: "#6ad0a8", robeS: "#3aa07c" },
};
function godDraw(g, x, y, s, kind, t, k) {
  const C = GODS[kind], L = 3.4;
  g.save(); g.translate(x, y); g.scale(s, s);
  // плечи в хитоне
  g.beginPath(); g.moveTo(-70, 60); g.quadraticCurveTo(-64, -10, 0, -16); g.quadraticCurveTo(64, -10, 70, 60); g.closePath(); ink(g, C.robe, L);
  g.save(); g.clip(); g.fillStyle = C.robeS; g.fillRect(-80, -20, 46, 90); g.restore();
  g.translate(0, -80);
  if (kind === "zeus") { g.beginPath(); g.moveTo(-50, 10); g.quadraticCurveTo(-56, 80, 0, 100); g.quadraticCurveTo(56, 80, 50, 10); g.closePath(); ink(g, C.hair, L); }
  if (kind === "hera" || kind === "athena") { g.beginPath(); g.moveTo(-58, -10); g.quadraticCurveTo(-74, 60, -44, 74); g.lineTo(44, 74); g.quadraticCurveTo(74, 60, 58, -10); g.closePath(); ink(g, C.hair, L); }
  ell(g, 0, 6, 62, 58); ink(g, C.skin, L);
  // причёски и уборы
  g.beginPath(); g.moveTo(-60, 6); g.bezierCurveTo(-62, -60, 60, -60, 60, 6); g.quadraticCurveTo(30, -24, 0, -22); g.quadraticCurveTo(-30, -24, -60, 6); g.closePath(); ink(g, C.hair, L);
  if (kind === "zeus") { // корона-молнии и борода
    g.beginPath(); for (let i = 0; i < 5; i++) { const xx = -36 + i * 18; g.moveTo(xx - 7, -38); g.lineTo(xx, -62 - (i === 2 ? 10 : 0)); g.lineTo(xx + 7, -38); } ink(g, "#ffd24a", L * 0.8);
    g.beginPath(); g.moveTo(-40, 34); g.quadraticCurveTo(0, 50, 40, 34); g.quadraticCurveTo(30, 90, 0, 96); g.quadraticCurveTo(-30, 90, -40, 34); g.closePath(); ink(g, C.hair, L);
  }
  if (kind === "hera") { g.beginPath(); g.moveTo(-34, -40); g.lineTo(-24, -64); g.lineTo(-10, -46); g.lineTo(0, -70); g.lineTo(10, -46); g.lineTo(24, -64); g.lineTo(34, -40); g.closePath(); ink(g, "#ffd24a", L * 0.8); circ(g, 0, -54, 5); g.fillStyle = "#e0405a"; g.fill(); }
  if (kind === "athena") { g.beginPath(); g.moveTo(-62, 0); g.bezierCurveTo(-64, -66, 64, -66, 62, 0); g.lineTo(50, -6); g.quadraticCurveTo(0, -36, -50, -6); g.closePath(); ink(g, "#c9ccd6", L);
    g.beginPath(); g.moveTo(-10, -52); g.bezierCurveTo(-40, -110, -100, -90, -110, -40); g.bezierCurveTo(-80, -60, -50, -60, -30, -44); g.closePath(); ink(g, "#3a6ad0", L); }
  if (kind === "apollo") { for (let i = 0; i < 7; i++) { const a = PI + 0.3 + i * 0.42; g.save(); g.translate(Math.cos(a) * 58, Math.sin(a) * 52 - 4); g.rotate(a + PI / 2); ell(g, 0, 0, 7, 14); ink(g, "#5aa83a", L * 0.6); g.restore(); } }
  if (kind === "hermes") { g.beginPath(); g.moveTo(-58, -6); g.bezierCurveTo(-58, -60, 58, -60, 58, -6); g.closePath(); ink(g, "#d8a84a", L);
    for (const sx of [-1, 1]) { g.save(); g.translate(sx * 56, -24); g.scale(sx, 1); g.beginPath(); g.moveTo(0, 0); g.quadraticCurveTo(30, -30, 40, -20); g.quadraticCurveTo(30, -14, 34, -6); g.quadraticCurveTo(20, -4, 0, 6); g.closePath(); ink(g, "#ffffff", L * 0.7); g.restore(); } }
  // лицо анфас
  const ex = [-22, 22];
  for (const xx of ex) {
    ell(g, xx, 10, 13, 18); g.fillStyle = "#fff"; g.fill(); g.lineWidth = 3; g.strokeStyle = INK; g.stroke();
    ell(g, xx + Math.sin(t * 1.3 + k) * 2, 14, 9, 13); g.fillStyle = C.eye; g.fill(); ell(g, xx, 16, 5, 8); g.fillStyle = INK; g.fill();
    circ(g, xx + 4, 6, 3.6); g.fillStyle = "#fff"; g.fill();
    g.beginPath(); g.ellipse(xx, 10, 14, 19, 0, PI * 1.1, PI * 1.9); g.lineWidth = 5; g.strokeStyle = INK; g.stroke();
  }
  g.lineWidth = 3.5; g.strokeStyle = INK;
  if (kind !== "zeus") { ell(g, 0, 44, 6, 8); g.fillStyle = "#8a2b2b"; g.fill(); g.stroke(); }
  g.fillStyle = "rgba(255,120,120,.35)"; ell(g, -36, 34, 10, 5); g.fill(); ell(g, 36, 34, 10, 5); g.fill();
  g.restore();
}

// ---------- кони на скачках (галоп) ----------
function horseDraw(g, x, y, s, dir, ph, col, colS, mane) {
  const L = 3.4;
  g.save(); g.translate(x, y); g.scale(s * dir, s);
  g.save(); g.globalAlpha = 0.2; ell(g, 0, 2, 90, 10); g.fillStyle = "#3a2410"; g.fill(); g.restore();
  const p = ph * TAU, bob = -Math.abs(Math.sin(p)) * 10;
  const legs = (hx, off, c, front, depth = 0) => { // бедро → колено → копыто
    const q = p + off, a = 0.44 * Math.sin(q), lift = Math.max(0, -Math.cos(q));
    const lo = front ? a - 1.04 * lift : a + 0.72 * lift;
    const hy = -74 + bob + depth, k = [hx + Math.sin(a) * 32, hy + Math.cos(a) * 32];
    const fx = k[0] + Math.sin(lo) * 34, fy = Math.min(-4 + depth, k[1] + Math.cos(lo) * 34);
    sausage(g, [[hx, hy], k, [fx, fy]], 13, c, L);
    ell(g, fx + 3, fy + 1, 8, 5); ink(g, depth ? "#705244" : "#3a2a20", L * 0.7);
  };
  legs(-62, 0.15, colS, false, -17); legs(38, 2, colS, true, -17);
  // корпус
  ell(g, 0, -86 + bob, 66, 30); ink(g, col, L);
  // хвост
  g.beginPath(); g.moveTo(-62, -96 + bob); g.quadraticCurveTo(-110, -100 + bob + Math.sin(p) * 8, -116, -70 + bob); g.quadraticCurveTo(-90, -82 + bob, -60, -84 + bob); g.closePath(); ink(g, mane, L);
  // шея и голова
  g.beginPath(); g.moveTo(36, -104 + bob); g.quadraticCurveTo(58, -150 + bob, 78, -156 + bob); g.lineTo(108, -136 + bob); g.quadraticCurveTo(110, -124 + bob, 100, -122 + bob); g.lineTo(80, -128 + bob); g.quadraticCurveTo(66, -100 + bob, 60, -80 + bob); g.closePath(); ink(g, col, L);
  g.beginPath(); g.moveTo(38, -108 + bob); g.quadraticCurveTo(54, -152 + bob, 76, -160 + bob); g.lineTo(70, -148 + bob); g.quadraticCurveTo(56, -130 + bob, 50, -100 + bob); g.closePath(); ink(g, mane, L * 0.8);
  circ(g, 86, -144 + bob, 4.5); g.fillStyle = INK; g.fill(); circ(g, 87.5, -145.5 + bob, 1.6); g.fillStyle = "#fff"; g.fill();
  legs(-40, 0, col, false); legs(60, 1.8, col, true);
  g.restore();
}
