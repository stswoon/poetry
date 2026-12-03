// ---------- Гусь: тяжёлый, графит; лапки — единственное красное в ролике ----------
// Локально гусь смотрит вправо (+x); опора — подошвы лап на y = 0. dir −1 — смотрит влево.
// P: { tilt (наклон тела, + назад), bob, lift (над землёй), feet:[[x,y],[x,y]] (относительно таза), neck (0 прямо…1 вниз к земле),
//      wings 0…1 (взмах), eye: open|wide|dizzy|closed, beak 0…1, redU 0…1 (насколько закрашены лапки), think }
function goosePose(mode, t, k = 0) {
  const P = { tilt: 0, bob: 0, lift: 0, neck: 0, wings: 0, eye: "open", beak: 0, redU: 1, headTurn: 0 };
  if (mode === "stand") {
    P.feet = [[10, 0], [-6, 0]]; P.bob = Math.sin(t * TAU * 0.7) * 1.5;
  } else if (mode === "walk") { // вперевалку; k — пройденный путь (ступни в точках мира)
    const step = 34, ph = k / step, i = Math.floor(ph), f = ph - i;
    const a = (i % 2 === 0), sw = easeIO(f);
    const fx = (n) => (n - ph) * step; // узел шага относительно тела
    const front = Math.floor(ph) + 1, back = Math.floor(ph);
    P.feet = a ? [[lerp(fx(back - 1), fx(front), sw) + 2, -Math.sin(f * PI) * 10], [fx(back) + 2, 0]]
               : [[fx(back) + 2, 0], [lerp(fx(back - 1), fx(front), sw) + 2, -Math.sin(f * PI) * 10]];
    P.bob = -Math.abs(Math.sin(f * PI)) * 4; P.tilt = (a ? 1 : -1) * Math.sin(f * PI) * 0.06; P.roll = (a ? 1 : -1) * Math.sin(f * PI) * 0.05;
  } else if (mode === "test") { // осторожно трогает лёд лапой
    const u = k; // 0…1
    const tap = Math.max(0, Math.sin(u * TAU * 2.0));
    P.feet = [[lerp(16, 40, ease(inv(0.55, 1, u))), -tap * 14 * (u < 0.55 ? 1 : 0)], [-6, 0]];
    P.neck = 0.55; P.eye = "wide"; P.tilt = -0.06; P.wings = 0.15 + 0.1 * Math.sin(t * 9);
  } else if (mode === "slip") { // k 0…1: лапы разъезжаются, тело валится назад, ноги колесом, шлёп на спину
    const u = k;
    P.tilt = -keys(u, [[0, 0], [0.25, 0.4], [0.55, 1.7], [0.75, 2.55], [1, 2.6]]);
    P.lift = keys(u, [[0, 0], [0.28, 14], [0.5, 56], [0.72, 16], [0.78, 0], [1, 0]]);
    if (u < 0.25) { const sl = easeIn(u / 0.25); P.feet = [[10 + sl * 56, 0], [-6 - sl * 22, 0]]; } // шпагат: ближняя вперёд, дальняя назад — как дальше в кувырке
    else { // ноги в системе тела: крутятся колесом вокруг бёдер
      const sp = (u - 0.25) * TAU * 3.2;
      P.legsBody = [[22 + Math.cos(sp) * 20, 24 + Math.sin(sp) * 14], [-16 - Math.cos(sp) * 14, 24 + Math.sin(sp) * 10]]; // «ножницы»: ближняя всегда впереди (x ≥ 2), дальняя сзади (x ≤ −2) — не перекрещиваются, старт продолжает шпагат
    }
    P.wings = u < 0.8 ? 0.55 + 0.45 * Math.sin(t * 22) : 0.25; P.eye = u < 0.72 ? "wide" : "dizzy"; P.beak = u < 0.72 ? 0.8 : 0.2;
    P.neck = keys(u, [[0, 0], [0.5, 0.3], [0.8, 0.9], [1, 0.9]]);
  } else if (mode === "back") { // лежит на спине, лапы дрыгают в воздухе, голова приподнята
    P.tilt = -2.6; P.legsBody = [[20 + Math.sin(t * 14) * 6, 34], [-16 + Math.sin(t * 14 + 2) * 6, 30]];
    P.eye = "dizzy"; P.wings = 0.15; P.neck = 0.9;
  } else if (mode === "sit") { // садится: со спины на хвост, лапы вперёд
    P.tilt = keys(k, [[0, -2.6], [1, -0.55]]);
    P.legsBody = [[lerp(20, 40, k), lerp(34, 22, k)], [lerp(-16, 20, k), lerp(30, 25, k)]];
    P.eye = k < 0.6 ? "dizzy" : "open"; P.neck = lerp(0.9, 0, ease(k)); P.headUp = k > 0.5 ? 0.6 : 0;
  } else if (mode === "belly") { // едет на животе (финал): тело у самого льда, шея вперёд, лапы назад
    P.tilt = 0.06; P.legsBody = [[-50, 16], [-60, 8]]; P.toesBack = true; // лапы вытянуты назад вдоль льда, пальцы назад P.wings = 0.12 + Math.sin(t * 10) * 0.04; P.eye = "open"; P.beak = 0.35; P.neck = 0.35;
  }
  return P;
}
function drawGoose(g, x, y, P, dir = -1, s = 1, t = 0, seed = 0) {
  g.save(); g.translate(x, y); g.scale(dir * s, s);
  const sc0 = SC; SC = SC * s;
  const C = [0, -64 + (P.bob || 0)]; // центр тела
  const tilt = P.tilt || 0;
  // точки тела в покое, потом поворот вокруг C
  const R = (p) => rot(p, C, tilt + (P.roll || 0) * 0.3);
  const bodyRest = [];
  for (let i = 0; i < 22; i++) {
    const a = i / 22 * TAU, rx = a > PI * 0.5 && a < PI * 1.5 ? 66 : 58, ry = a < PI ? 34 : 40;
    bodyRest.push([C[0] + Math.cos(a) * rx, C[1] + Math.sin(a) * ry + (Math.cos(a) < -0.6 ? -Math.sin(a) * 4 : 0)]);
  }
  bodyRest.splice(11, 0, [C[0] - 80, C[1] - 18], [C[0] - 70, C[1] - 6]); // хвост
  let body = bodyRest.map(R);
  const hipNL = [C[0] + 2, C[1] + 28], hipFL = [C[0] + 0, C[1] + 28]; // бёдра рядом (в глубину), иначе ноги перекрещиваются буквой X
  const hipN = R(hipNL), hipF = R(hipFL);
  // лапы: на земле (feet — точки на льду) или в системе тела (legsBody — вектор от бедра, поворачивается с телом)
  let feet = P.legsBody ? P.legsBody.map((v, i) => R(add(i ? hipFL : hipNL, v))) : P.feet.map((f) => [f[0], f[1]]);
  const footAng = P.legsBody ? tilt + (P.toesBack ? PI : 0) : 0;
  // опора: самая нижняя точка тела или подошв на y = 0, если не летит
  let lo = -1e9;
  for (const p of body) lo = Math.max(lo, p[1]);
  for (const f of feet) lo = Math.max(lo, f[1]);
  const dy = -lo - (P.lift || 0);
  const T = (p) => [p[0], p[1] + dy];
  body = body.map(T); feet = feet.map(T);
  const hN = T(hipN), hF = T(hipF);
  // тень
  g.save(); g.globalAlpha = 0.22; g.fillStyle = pat(g, GR_SOFT);
  const sh = clamp(1 - (P.lift || 0) / 80, 0.4, 1);
  g.beginPath(); g.ellipse(C[0] - 4, 3, 64 * sh, 7 * sh, 0, 0, TAU); g.fill(); g.restore();
  const drawLeg = (h, f, far, i) => {
    const a = far ? 0.65 : 0.95;
    const ru = clamp((P.redU ?? 1) * 1.3 - (far ? 0.25 : 0));
    pen(g, [h, add(h, [(f[0] - h[0]) * 0.5 + 3, (f[1] - h[1]) * 0.5]), add(f, [0, -4])], { w: 6, a, seed: seed + 10 + i, red: ru > 0.5, p: 2 });
    // перепончатая лапа: три пальца веером вперёд
    // перепонка: пальцы вперёд по ходу (+x), в системе тела поворачивается вместе с ним
    // три пальца с перепонками-выемками; кончики пальцев острые
    const web = [[-5, -3], [-5, -3], [25, -6], [25, -6], [21, -2.5], [33, -1], [33, -1], [23, 2], [27, 5], [27, 5], [-3, 3], [-3, 3]].map((p) => add(f, p));
    const webR = web.map((p) => rot(p, f, footAng));
    paperFill(g, webR, seed + 12 + i);
    if (ru > 0) {
      g.save(); g.globalAlpha = a; tracePath(g, webR, true); g.clip();
      const m = 1 - ru; // красный штрих закрашивает лапу слева направо
      hatch(g, webR, { gap: 2.6, a: 0.95, red: true, ang: 0.7, seed: seed + 13 + i, w: 2.4 });
      if (m > 0) { g.fillStyle = pat(g, PAPER_PAT); const bb = webR.reduce((o, p) => [Math.min(o[0], p[0]), Math.max(o[1], p[0])], [1e9, -1e9]); g.fillRect(lerp(bb[0], bb[1], ru), -1e4, 1e4, 2e4); }
      g.restore();
    }
    pen(g, webR, { w: 2.2, a, closed: true, seed: seed + 14 + i, red: ru > 0.5 });
    for (const tp of [[25, -6], [33, -1], [27, 5]]) pen(g, [rot(add(f, [-2, 0]), f, footAng), rot(add(f, tp), f, footAng)], { w: 1.2, a: a * 0.8, seed: seed + 15 + i, red: ru > 0.5, p: 1, j: 0.5 });
  };
  const wingDraw = (far) => {
    const up = P.wings || 0;
    const sh = R([C[0] + 24, C[1] - 22]);
    const base = T(sh);
    const wa = -0.15 - up * 1.5 * (far ? 1.1 : 1);
    const wp = [[0, 0], [-30, -14], [-70, -10], [-96, 2], [-80, 10], [-66, 8], [-58, 18], [-44, 14], [-34, 22], [-18, 18], [0, 16]];
    g.save(); g.translate(base[0], base[1]); g.rotate(wa + tilt * 0.9);
    shape(g, wp, { a: far ? 0.65 : 0.92, seed: seed + (far ? 30 : 40), hatch: { gap: far ? 5 : 7, a: far ? 0.55 : 0.4, ang: 0.3 } });
    for (let i = 0; i < 3; i++) pen(g, [[-30 - i * 16, 4], [-48 - i * 16, 12]], { w: 1.4, a: 0.6, seed: seed + 33 + i, p: 1 });
    g.restore();
  };
  // порядок: дальнее крыло (видно только во взмахе) → дальняя лапа → тело → шея и голова → ближнее крыло → ближняя лапа
  if ((P.wings || 0) > 0.25) wingDraw(true);
  // шея
  const nb = T(R([C[0] + 44, C[1] - 18]));
  const nk = P.neck || 0, hu = P.headUp || 0;
  const head = T(R([C[0] + 70 + nk * 40 - hu * 6, C[1] - 92 + nk * 84 - hu * 6]));
  const mid = T(R([C[0] + 46 + nk * 22, C[1] - 58 + nk * 40]));
  // шея одним контуром (рисуется до тела: тело закрывает её основание)
  shape(g, limbPts(nb, mid, head, 17, 13, 11), { seed: seed + 2, w: 2.5 });
  shape(g, body, { seed: seed + 1, hatch: { gap: 12, a: 0.25, ang: -0.5 } });
  if (!P.legsBody) drawLeg(hF, feet[1], true, 1); // дальняя лапа поверх брюха: видна на каждом кадре
  // голова
  const hr = tilt * 0.8 + (P.headTurn || 0) - hu * 0.5;
  g.save(); g.translate(head[0], head[1]); g.rotate(hr * 0.5);
  shape(g, ellipsePts(4, -2, 20, 15, 0.1, 16), { seed: seed + 6 });
  const bo = P.beak || 0;
  shape(g, [[20, -8], [36, -6], [46, -2], [36, 0], [21, 2]], { seed: seed + 7, hatch: { gap: 3, a: 0.5 } });
  if (bo > 0.05) shape(g, [[21, 3], [34, 4 + bo * 8], [40, 6 + bo * 10], [21, 6]], { seed: seed + 8, hatch: { gap: 3, a: 0.5 } });
  pen(g, [[30, -5], [33, -5]], { w: 2, seed: seed + 9, p: 1 }); // ноздря
  if (P.eye === "dizzy") { // спиралька
    const sp = []; for (let i = 0; i < 16; i++) { const a = i * 0.8 + t * 9; sp.push([8 + Math.cos(a) * i * 0.45, -5 + Math.sin(a) * i * 0.45]); }
    pen(g, sp, { w: 1.6, seed: seed + 20, p: 1, j: 0.4 });
  } else if (P.eye === "wide") {
    pen(g, ellipsePts(8, -5, 6, 6.5, 0, 10), { w: 1.8, closed: true, seed: seed + 20, p: 1 });
    g.save(); g.fillStyle = INK; g.beginPath(); g.arc(10, -5, 2.4, 0, TAU); g.fill(); g.restore();
  } else if (P.eye === "closed") pen(g, [[3, -5], [8, -3], [13, -5]], { w: 2, seed: seed + 20, p: 1 });
  else { g.save(); g.fillStyle = INK; g.beginPath(); g.ellipse(9, -5, 3, 3.6, 0, 0, TAU); g.fill(); g.restore(); }
  g.restore();
  wingDraw(false);
  if (P.legsBody) drawLeg(hF, feet[1], true, 1); // в кувырке и лёжа — поверх крыла, чтобы лапа не пряталась
  drawLeg(hN, feet[0], false, 0);
  SC = sc0;
  g.restore();
}
