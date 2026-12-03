// ---------- Мальчишки на коньках: профиль, смотрят по dir; опора — лезвие конька на льду (y = 0) ----------
// Дальняя рука всегда за спиной (кисть выглядывает за поясницей), ближняя работает.
const LTH = 50, LSH = 48; // бедро, голень
function ik(h, f, L1, L2, side) {
  const dx = f[0] - h[0], dy = f[1] - h[1], d = Math.min(Math.hypot(dx, dy), L1 + L2 - 0.5);
  const a = Math.atan2(dy, dx), c = clamp((L1 * L1 + d * d - L2 * L2) / (2 * L1 * d), -1, 1), b = Math.acos(c);
  const k = a - side * b; // side +1 → колено/локоть по ходу (+x), −1 → назад
  return [h[0] + Math.cos(k) * L1, h[1] + Math.sin(k) * L1];
}
// контур конечности a→b→c одной фигурой (без шарниров)
function limbPts(a, b, c, ra, rb, rc) {
  const nrm = (p, q) => { const dx = q[0] - p[0], dy = q[1] - p[1], L = Math.hypot(dx, dy) || 1; return [-dy / L, dx / L]; };
  const n1 = nrm(a, b), n2 = nrm(b, c);
  let nb = [n1[0] + n2[0], n1[1] + n2[1]]; const L = Math.hypot(nb[0], nb[1]) || 1; nb = [nb[0] / L, nb[1] / L];
  const m = 1 / Math.max(0.55, (nb[0] * n1[0] + nb[1] * n1[1]));
  const dir2 = [-n2[1], n2[0]], dir1 = [n1[1], -n1[0]];
  const out = [[a[0] + n1[0] * ra, a[1] + n1[1] * ra], [b[0] + nb[0] * rb * m, b[1] + nb[1] * rb * m], [c[0] + n2[0] * rc, c[1] + n2[1] * rc]];
  for (let i = 1; i < 6; i++) { const an = Math.atan2(n2[1], n2[0]) - PI * i / 6; out.push([c[0] + Math.cos(an) * rc, c[1] + Math.sin(an) * rc]); }
  out.push([c[0] - n2[0] * rc, c[1] - n2[1] * rc], [b[0] - nb[0] * rb * m, b[1] - nb[1] * rb * m], [a[0] - n1[0] * ra, a[1] - n1[1] * ra]);
  for (let i = 1; i < 6; i++) { const an = Math.atan2(-n1[1], -n1[0]) - PI * i / 6; out.push([a[0] + Math.cos(an) * ra, a[1] + Math.sin(an) * ra]); }
  return out;
}
const rot = (p, o, a) => { const c = Math.cos(a), s = Math.sin(a), x = p[0] - o[0], y = p[1] - o[1]; return [o[0] + x * c - y * s, o[1] + x * s + y * c]; };
const add = (a, b) => [a[0] + b[0], a[1] + b[1]];

// поза: mode skate | glide | stand | laugh | catch | brake
function boyPose(mode, t, ph = 0) {
  const P = { mode, eye: "open", mouth: "smile", headTilt: 0, scarf: 1 };
  if (mode === "skate") {
    // шаг конькобежца: одна нога опорная под телом, другая толкается назад по льду, потом подтягивается
    const u = (t * 1.25 + ph) % 1;
    P.hip = [0, -86 + Math.abs(Math.sin(u * TAU)) * 3]; P.lean = 0.5;
    const leg = (v) => { // v 0…1: 0–0.55 толчок назад по льду, 0.55–1 возврат над льдом
      if (v < 0.55) { const w = easeIO(v / 0.55); return { foot: [lerp(10, -62, w), 0], lift: 0, ang: lerp(0, 0.08, w) }; }
      const w = easeIO((v - 0.55) / 0.45); return { foot: [lerp(-62, 10, w), -Math.sin(w * PI) * 24], lift: 1, ang: lerp(0.15, 0, w) };
    };
    P.legs = [leg(u), leg((u + 0.5) % 1)];
    const sw = Math.sin(u * TAU);
    P.near = [lerp(-44, 40, (sw + 1) / 2), lerp(40, 26, (sw + 1) / 2)]; // кисть ближней руки: вперёд/назад от плеча, вниз
    P.scarf = 1.2;
  } else if (mode === "glide") {
    P.hip = [0, -92]; P.lean = 0.32;
    P.legs = [{ foot: [14, 0], lift: 0, ang: 0 }, { foot: [-40, -18], lift: 1, ang: 0.2 }];
    P.near = [40, 22]; P.scarf = 1;
  } else if (mode === "laugh") {
    const k = Math.sin(t * TAU * 3.2);
    P.hip = [0, -100]; P.lean = 0.42 + k * 0.05;
    P.legs = [{ foot: [16, 0], lift: 0, ang: 0 }, { foot: [-16, 0], lift: 0, ang: 0 }];
    P.near = [22, 62]; P.eye = "laugh"; P.mouth = "laugh"; P.headTilt = -0.25 + k * 0.08; P.scarf = 0.4;
  } else if (mode === "catch") {
    P.hip = [0, -101]; P.lean = -0.06;
    P.legs = [{ foot: [14, 0], lift: 0, ang: 0 }, { foot: [-14, 0], lift: 0, ang: 0 }];
    P.near = [60, -44 + Math.sin(t * TAU * 0.8) * 4]; P.headTilt = -0.45; P.mouth = "o"; P.scarf = 0.3;
  } else { // stand / brake
    P.hip = [0, -100]; P.lean = mode === "brake" ? -0.12 : 0.05;
    P.legs = [{ foot: [mode === "brake" ? 28 : 14, 0], lift: 0, ang: mode === "brake" ? -0.1 : 0 }, { foot: [-14, 0], lift: 0, ang: 0 }];
    P.near = [12, 60]; P.scarf = 0.5;
  }
  return P;
}
// look: { hat: "ushanka"|"pompom"|"tied", seed, size }
function drawBoy(g, x, y, P, look, dir = 1, t = 0) {
  const s = look.size ?? 1, sd = look.seed ?? 0;
  g.save(); g.translate(x, y); g.scale(dir * s, s);
  const sc0 = SC; SC = SC * s;
  const hip = P.hip, lean = P.lean;
  const neck = add(hip, [Math.sin(lean) * 70, -Math.cos(lean) * 70]);
  const sh = add(neck, [-Math.sin(lean) * 14, Math.cos(lean) * 14]); // плечо ниже шеи по туловищу
  const headC = add(neck, [Math.sin(lean + P.headTilt * 0.4) * 30 + 6, -Math.cos(lean * 0.6) * 30]);
  // тень на льду
  g.save(); g.globalAlpha = 0.22; g.fillStyle = pat(g, GR_SOFT);
  g.beginPath(); g.ellipse(-8, 3, 50, 6, 0, 0, TAU); g.fill(); g.restore();

  const drawLeg = (L, far) => {
    const hp = add(hip, [far ? -4 : 4, 0]);
    const ankle = add(L.foot, [0, -16]);
    const knee = ik(hp, ankle, LTH, LSH, 1);
    const a = far ? 0.6 : 0.92;
    // штанина: бедро и голень
    shape(g, limbPts(hp, knee, ankle, 13, 11, 10), { a, seed: sd + (far ? 40 : 50), hatch: far ? { gap: 6, a: 0.5 } : { gap: 11, a: 0.35 } });
    // валенок и конёк
    g.save(); g.translate(L.foot[0], L.foot[1]); g.rotate(L.ang || 0);
    const boot = [[-12, -30], [12, -30], [13, -10], [30, -8], [34, -1], [-14, -1]];
    shape(g, boot, { a, seed: sd + (far ? 42 : 52), hatch: { gap: 5, a: 0.55, ang: 0.8 } });
    // полозок «снегурка» с загнутым носом
    pen(g, [[-16, 3], [10, 3], [30, 3], [40, 0], [44, -7], [39, -11]], { w: 3, a, seed: sd + (far ? 43 : 53) });
    pen(g, [[-8, -1], [-8, 3]], { w: 2, a, seed: sd + 44, p: 1 }); pen(g, [[22, -2], [22, 3]], { w: 2, a, seed: sd + 45, p: 1 });
    g.restore();
  };
  const torsoPts = () => {
    const d = [Math.sin(lean), -Math.cos(lean)], n = [Math.cos(lean), Math.sin(lean)];
    const P0 = add(hip, [d[0] * -16, d[1] * -16]), P1 = neck;
    return [
      add(P1, [n[0] * 17, n[1] * 17]), add(add(P1, [d[0] * -18, d[1] * -18]), [n[0] * 25, n[1] * 25]),
      add(P0, [n[0] * 28, n[1] * 28]), add(P0, [n[0] * 8 + d[0] * -2, n[1] * 8 + d[1] * -2]), add(P0, [n[0] * -26, n[1] * -26]),
      add(add(P1, [d[0] * -20, d[1] * -20]), [n[0] * -24, n[1] * -24]), add(P1, [n[0] * -16, n[1] * -16]),
    ];
  };
  const TD = [Math.sin(lean), -Math.cos(lean)], TN = [Math.cos(lean), Math.sin(lean)]; // вверх по туловищу, вперёд
  const tf = (o, f, dn) => [o[0] + TN[0] * f - TD[0] * dn, o[1] + TN[1] * f - TD[1] * dn];
  const drawArm = (hand, far) => {
    const sp = tf(sh, far ? -4 : 2, 4);
    const el = ik(sp, hand, 36, 34, -1); // локоть всегда смотрит назад: рука сгибается только вперёд
    const a = far ? 0.62 : 0.92;
    shape(g, limbPts(sp, el, hand, 11, 10, 8), { a, seed: sd + (far ? 60 : 70), hatch: { gap: far ? 6 : 12, a: far ? 0.5 : 0.3 } });
    shape(g, ellipsePts(hand[0], hand[1], 10, 9, 0, 10), { a, seed: sd + (far ? 62 : 72), hatch: { gap: 4, a: 0.5 } }); // варежка
    pen(g, [[hand[0] + 3, hand[1] - 9], [hand[0] + 9, hand[1] - 12]], { w: 2, a, seed: sd + 63, p: 1 }); // большой палец
  };
  // шарф: хвосты вьются назад
  const drawScarfTail = () => {
    const base = add(neck, [-6, 6]), k = P.scarf;
    const pts = [];
    for (let i = 0; i <= 5; i++) {
      const u = i / 5;
      pts.push([base[0] - u * 44 * k - u * 8, base[1] + u * 22 + Math.sin(t * 9 + u * 4 + sd) * 7 * u * k + (1 - k) * u * 26]);
    }
    const w = pts.map((p, i) => [p[0], p[1] - 7 + i * 0.6]).concat(pts.slice().reverse().map((p, i) => [p[0], p[1] + 7 - i * 0.6]));
    shape(g, w, { seed: sd + 80, hatch: { gap: 5, a: 0.4, ang: 0.4 } });
    for (let i = 1; i < 5; i++) pen(g, [[pts[i][0], pts[i][1] - 6], [pts[i][0] + 2, pts[i][1] + 6]], { w: 1.4, a: 0.6, seed: sd + 81 + i, p: 1 });
  };

  // порядок: дальняя нога → дальняя рука (за спиной) → шарф → туловище → ближняя нога → голова → ближняя рука
  drawLeg(P.legs[1], true);
  drawArm(tf(sh, -36, 56), true); // дальняя рука: кисть за поясницей
  drawScarfTail();
  const tp = torsoPts();
  shape(g, tp, { seed: sd + 90, hatch: { gap: 10, a: 0.28, ang: -1.1 } });
  // пояс и застёжка тулупчика
  const bl = add(hip, [Math.sin(lean) * 18, -Math.cos(lean) * 18]);
  pen(g, [add(bl, [-Math.cos(lean) * 26, -Math.sin(lean) * 26]), add(bl, [Math.cos(lean) * 27, Math.sin(lean) * 27])], { w: 3.4, seed: sd + 91 });
  drawLeg(P.legs[0], false);
  drawHead(g, headC, P, look, sd, t, lean);
  // узел шарфа на шее
  shape(g, ellipsePts(neck[0] + 6, neck[1] + 2, 16, 9, lean, 10), { seed: sd + 92, hatch: { gap: 5, a: 0.45 } });
  drawArm(tf(sh, P.near[0], P.near[1]), false);
  SC = sc0;
  g.restore();
}
function drawHead(g, c, P, look, sd, t, lean) {
  const tilt = P.headTilt + lean * 0.25;
  g.save(); g.translate(c[0], c[1]); g.rotate(tilt);
  // лицо
  shape(g, ellipsePts(0, 0, 29, 30, 0, 20), { seed: sd + 100 });
  // щека, нос
  hatch(g, ellipsePts(14, 10, 8, 6, 0, 10), { gap: 3, a: 0.35, seed: sd + 101 });
  pen(g, [[27, -3], [33, 3], [27, 6]], { w: 2.2, seed: sd + 102, p: 1 });
  // глаз
  if (P.eye === "laugh") pen(g, [[10, -8], [15, -12], [20, -8]], { w: 2.6, seed: sd + 103, p: 1 });
  else { g.save(); g.fillStyle = INK; g.beginPath(); g.ellipse(15, -8, 3.6, 4.4, 0, 0, TAU); g.fill(); g.restore(); }
  pen(g, [[8, -17], [19, -19]], { w: 2, seed: sd + 104, p: 1 }); // бровь
  // рот
  if (P.mouth === "laugh") shape(g, [[10, 11], [26, 9], [22, 20], [13, 19]], { seed: sd + 105, hatch: { gap: 2.5, a: 0.7 } });
  else if (P.mouth === "o") shape(g, ellipsePts(20, 14, 4, 5, 0, 8), { seed: sd + 105, hatch: { gap: 2.5, a: 0.7 } });
  else pen(g, [[12, 12], [19, 16], [25, 12]], { w: 2.2, seed: sd + 105, p: 1 });
  // ухо
  pen(g, ellipsePts(-11, 6, 4.5, 6.5, 0.2, 9), { w: 1.6, closed: true, seed: sd + 106, p: 1 });
  // шапка
  if (look.hat === "pompom") {
    const cap = [[-31, -8], [-32, -22], [-24, -38], [-6, -45], [14, -43], [28, -32], [31, -20], [30, -14], [0, -18]];
    shape(g, cap, { seed: sd + 110, hatch: { gap: 6, a: 0.4, ang: 1.2 } });
    for (let i = 0; i < 5; i++) pen(g, [[-26 + i * 13, -16 - (i % 2) * 2], [-22 + i * 12, -36 + Math.abs(i - 2) * 5]], { w: 1.3, a: 0.5, seed: sd + 111 + i, p: 1 });
    pen(g, [[-31, -12], [30, -16]], { w: 5, seed: sd + 117 }); // отворот
    const pb = [-14 + Math.sin(t * 7) * 2, -54];
    shape(g, ellipsePts(pb[0], pb[1], 12, 11, 0, 12), { seed: sd + 118, hatch: { gap: 3, a: 0.5 } });
  } else {
    const cap = [[-34, 8], [-35, -16], [-24, -34], [-4, -41], [16, -38], [30, -26], [33, -10], [30, -4], [0, -12], [-20, -8]];
    shape(g, cap, { seed: sd + 110, hatch: { gap: 4, a: 0.5, ang: 0.9 } });
    // мех отворота: короткие штрихи
    for (let i = 0; i < 9; i++) pen(g, [[-30 + i * 7.5, -9 - Math.sin(i) * 2], [-28 + i * 7.5, -15]], { w: 1.4, a: 0.7, seed: sd + 120 + i, p: 1 });
    if (look.hat === "tied") pen(g, [[-20, -38], [-10, -46], [0, -40]], { w: 2, seed: sd + 130, p: 1 });
    else { // уши шапки висят и болтаются
      const fl = Math.sin(t * 8 + sd) * 0.2;
      g.save(); g.translate(-12, -4); g.rotate(fl);
      shape(g, [[-9, 0], [9, 0], [7, 30], [-5, 32]], { seed: sd + 131, hatch: { gap: 4, a: 0.5 } });
      g.restore();
    }
  }
  g.restore();
}
