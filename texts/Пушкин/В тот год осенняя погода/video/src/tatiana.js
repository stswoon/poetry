// ---------- Татьяна: тёмные волосы с серебряными прядями, коса, ночная рубашка ----------
// st: x, y, s, mode: sleep | sit | stretch | walk | sill | front | front-touch | front-wave, ph — фаза шага/взмаха
// sleep/sit/stretch: (x, y) — середина постели на уровне матраса; walk/sill: точка между ступнями на полу;
// front*: середина подоконника, видна по пояс за стеклом.
function tFace(c, x, y, r, o = {}) {
  // волосы: прямой пробор, гладко на виски, объём на макушке; пряди серебром от пробора
  const sd = o.side || 0;
  const hair = (cc) => { cc.moveTo(x - r * 1.02 - sd * r * 0.1, y + r * 0.55); cc.quadraticCurveTo(x - r * 1.25 - sd * r * 0.2, y - r * 0.7, x - r * 0.1 - sd * r * 0.15, y - r * 1.22); cc.quadraticCurveTo(x + r * 1.15, y - r * 1.15, x + r * 1.02 + sd * r * 0.05, y + r * 0.2); cc.quadraticCurveTo(x + r * 0.7, y + r * 0.7, x - r * 1.02 - sd * r * 0.1, y + r * 0.55); cc.closePath(); };
  eraseShape(c, hair);
  c.save(); c.beginPath(); hair(c); c.clip();
  c.strokeStyle = "rgba(255,255,255,0.6)"; c.lineWidth = 1.4; c.beginPath();
  const px0 = x + sd * r * 0.2, py0 = y - r * 1.1;
  for (let i = 1; i <= 6; i++) {
    c.moveTo(px0 - 2, py0); c.quadraticCurveTo(x - r * (0.3 + i * 0.13), y - r * (1.05 - i * 0.02), x - r * (0.55 + i * 0.08), y + r * 0.5);
    c.moveTo(px0 + 2, py0); c.quadraticCurveTo(x + r * (0.3 + i * 0.13), y - r * (1.05 - i * 0.02), x + r * (0.55 + i * 0.08), y + r * 0.4);
  }
  c.stroke(); c.restore();
  strokeShape(c, hair, 2);
  const face = (cc) => cc.ellipse(x + sd * r * 0.28, y + r * 0.12, r * 0.82, r * 0.95, 0, 0, TAU);
  eraseShape(c, face); fillShape(c, face); strokeShape(c, face, 1.8);
  // чёлка — тёмная полоса с пробором
  eraseShape(c, (cc) => { cc.moveTo(x - r * 0.86 + sd * r * 0.3, y - r * 0.2); cc.quadraticCurveTo(x + sd * r * 0.2, y - r * 0.9, x + r * 0.86 + sd * r * 0.3, y - r * 0.25); cc.quadraticCurveTo(x + r * 0.3 + sd * r * 0.3, y - r * 0.62, x + sd * r * 0.25, y - r * 0.5); cc.quadraticCurveTo(x - r * 0.3, y - r * 0.6, x - r * 0.86 + sd * r * 0.3, y - r * 0.2); cc.closePath(); });
  const ex1 = x - r * 0.33 + sd * r * 0.45, ex2 = x + r * 0.33 + sd * r * 0.45, ey = y + r * 0.08;
  const eye = (ex) => {
    if (o.closed) eraseStroke(c, (cc) => { cc.moveTo(ex - r * 0.16, ey); cc.quadraticCurveTo(ex, ey + r * 0.13, ex + r * 0.16, ey); }, 2.2);
    else { eraseShape(c, (cc) => cc.ellipse(ex, ey, r * 0.11, r * 0.15, 0, 0, TAU)); fillShape(c, (cc) => cc.arc(ex + r * 0.04, ey - r * 0.05, r * 0.04 + 0.5, 0, TAU)); }
    eraseStroke(c, (cc) => { cc.moveTo(ex - r * 0.17, ey - r * 0.26); cc.quadraticCurveTo(ex, ey - r * 0.33, ex + r * 0.17, ey - r * 0.25); }, 1.6);
  };
  if (sd < 0.7) eye(ex1);
  eye(ex2);
  const mx = x + sd * r * 0.55, my = y + r * 0.58;
  if (o.mouth === "o") eraseShape(c, (cc) => cc.ellipse(mx, my, r * 0.12, r * 0.16, 0, 0, TAU));
  else eraseStroke(c, (cc) => { cc.moveTo(mx - r * 0.18, my - r * 0.03); cc.quadraticCurveTo(mx, my + r * 0.12, mx + r * 0.18, my - r * 0.04); }, 1.9);
  if (sd > 0.5) eraseStroke(c, (cc) => { cc.moveTo(x + r * 0.98, y + r * 0.1); cc.lineTo(x + r * 1.08, y + r * 0.36); cc.lineTo(x + r * 0.95, y + r * 0.4); }, 1.6);
}
// коса: звенья-плетёнки вдоль кривой, тёмные с серебряным контуром
function tBraid(c, pts) {
  for (let i = 0; i < pts.length - 1; i++) {
    const [x1, y1] = pts[i], [x2, y2] = pts[i + 1], r = lerp(9, 5.5, i / (pts.length - 1));
    const seg = (cc) => cc.ellipse((x1 + x2) / 2, (y1 + y2) / 2, r, Math.hypot(x2 - x1, y2 - y1) * 0.62, Math.atan2(y2 - y1, x2 - x1) - Math.PI / 2, 0, TAU);
    eraseShape(c, seg); strokeShape(c, seg, 1.6);
  }
  const [lx, ly] = pts[pts.length - 1];
  part(c, (cc) => cc.ellipse(lx, ly + 6, 5, 7, 0, 0, TAU), [-500, -500, 500, 500], { solid: 0.85, line: 1.4 });
}
// рука: плечо → цель, рукав рубашки, кисть
function tArm(c, sx, sy, tx, ty, near, pose, profile = false, out = 0) {
  let k = ik2(sx, sy, tx, ty, 44, 42, 1); const alt = ik2(sx, sy, tx, ty, 44, 42, -1);
  if (out) { if ((alt[0] - k[0]) * out > 0) k = alt; } // анфас: локоть наружу со своей стороны (руки не перекрещиваются)
  else if (!profile && alt[1] > k[1] + 2) k = alt; // анфас — локоть вниз; в профиль — сгиб только вперёд (bend = +1)
  const up = (cc) => capsule(cc, sx, sy, k[0], k[1], 10.5), fo = (cc) => capsule(cc, k[0], k[1], k[2], k[3], 8.5);
  part(c, up, [-600, -600, 600, 600], { gap: 4.5, ang: 0.2, w: 1.3, seed: near ? 41 : 42, alpha: near ? 1 : 0.75 });
  part(c, fo, [-600, -600, 600, 600], { gap: 4.5, ang: 0.2, w: 1.3, seed: near ? 43 : 44, alpha: near ? 1 : 0.75 });
  const hx = k[2], hy = k[3];
  part(c, (cc) => cc.ellipse(hx, hy, 8, 9, 0, 0, TAU), [-600, -600, 600, 600], { solid: near ? 1 : 0.85, line: 1.6 });
  if (pose === "point") part(c, (cc) => capsule(cc, hx, hy - 3, hx + 1, hy - 21, 3), [-600, -600, 600, 600], { solid: 1, line: 1.4 });
  if (pose === "open") for (let i = -1; i <= 2; i++) part(c, (cc) => capsule(cc, hx + i * 4.2, hy - 4, hx + i * 6, hy - 19, 2.4), [-600, -600, 600, 600], { solid: 1, line: 1.2 });
  return k;
}
function drawTatiana(c, st) {
  const s = st.s ?? 1, m = st.mode, t = st.t ?? 0, ph = st.ph || 0;
  c.save(); c.translate(st.x, st.y); c.scale(s * (st.dir ?? 1), s);
  if (m === "sleep" || m === "sit" || m === "stretch") {
    // одеяло на постели закрывает ноги; руки поверх одеяла
    const up = m === "sleep" ? 0 : 1, br = m === "sleep" ? Math.sin(t * 2.2) * 2 : 0;
    const blanket = (cc) => { cc.moveTo(-70, -6); cc.quadraticCurveTo(-60, -44 - br - up * 4, 10, -40 - br); cc.quadraticCurveTo(70, -30, 110, -46); cc.quadraticCurveTo(150, -40, 160, -6); cc.lineTo(170, 26); cc.lineTo(-80, 26); cc.closePath(); };
    if (up) {
      // сидит: корпус над одеялом, рубашка; rise 0…1 — поднимается с подушки (поворот у бедра)
      const rise = st.rise ?? 1; c.save(); c.translate(-78, -30); c.rotate(-(1 - rise) * 1.25); c.translate(78, 30);
      const torso = (cc) => { cc.moveTo(-108, -30); cc.lineTo(-104, -128); cc.quadraticCurveTo(-80, -146, -56, -128); cc.lineTo(-48, -30); cc.closePath(); };
      part(c, torso, [-160, -180, 0, 0], { gap: 5, ang: 1.45, w: 1.4, seed: 51 });
      tBraid(c, [[-62, -150], [-56, -128], [-52, -108], [-50, -88], [-50, -70]]);
      tFace(c, -80, -170, 30, { side: 0.3, closed: m === "stretch" && st.yawn !== false, mouth: m === "stretch" ? "o" : "smile" });
      // руки: сидя — кисти на одеяле по обе стороны; потягиваясь — вверх (armUp 0…1 плавно)
      const k = m === "stretch" ? (st.armUp ?? 1) : 0, w = Math.sin(t * 6) * 4 * k;
      // кисти идут вверх по дуге снаружи плеч — локти наружу, руки не перекрещиваются
      const ax = Math.sin(k * Math.PI) * 34;
      tArm(c, -100, -122, lerp(-128, -126 + w, k) - ax, lerp(-46, -214, k), false, k > 0.6 ? "open" : undefined, false, -1);
      tArm(c, -60, -122, lerp(-30, -34 - w, k) + ax, lerp(-42, -216, k), true, k > 0.6 ? "open" : undefined, false, 1);
      c.restore();
    } else {
      // лежит: голова на подушке
      tFace(c, -98, -34, 28, { side: 0.15, closed: true });
    }
    part(c, blanket, [-100, -80, 180, 30], { gap: 7, ang: 0.15, w: 2, seed: 52 });
    // узор одеяла: ромбы
    for (let i = 0; i < 4; i++) eraseStroke(c, (cc) => { const x = 10 + i * 36, y = -10; cc.moveTo(x, y - 10); cc.lineTo(x + 10, y); cc.lineTo(x, y + 10); cc.lineTo(x - 10, y); cc.closePath(); }, 2);
    if (m === "sleep") { tArm(c, -60, -30, -10, -36, false); tArm(c, -50, -22, 4, -26, true); }

    c.restore(); return;
  }
  if (m === "walk" || m === "sill") {
    // профиль вправо; рубашка до пола, из-под подола видны ступни
    const step = m === "walk" ? ph * TAU : 0, bob = m === "walk" ? Math.abs(Math.sin(step)) * 3 : 0;
    const fN = m === "walk" ? Math.sin(step) * 22 : 10, fF = m === "walk" ? -Math.sin(step) * 22 : -8;
    const liftN = m === "walk" ? Math.max(0, Math.cos(step)) * 16 : 0, liftF = m === "walk" ? Math.max(0, -Math.cos(step)) * 16 : 0;
    const foot = (fx, lift, near) => part(c, (cc) => { cc.moveTo(fx - 10, -lift - 10); cc.quadraticCurveTo(fx + 20, -lift - 12, fx + 22, -lift - 2); cc.lineTo(fx + 22, -lift); cc.lineTo(fx - 12, -lift); cc.closePath(); }, [-200, -100, 200, 10], { solid: near ? 1 : 0.8, line: 1.6 });
    foot(fF, liftF, false); foot(fN, liftN, true);
    const lean = m === "sill" ? 0.12 : 0.04;
    c.save(); c.translate(0, -bob); c.rotate(lean);
    const hem = m === "walk" ? -26 : -14; const gown = (cc) => { cc.moveTo(-18, -228); cc.quadraticCurveTo(-34, -120, -46, hem); cc.quadraticCurveTo(0, hem + 10, 46, hem); cc.quadraticCurveTo(30, -120, 22, -228); cc.closePath(); };
    // коса сзади по спине
    tBraid(c, [[-14, -262], [-24, -236], [-28, -210], [-30, -186], [-30, -164]]);
    // дальняя рука — за туловищем: на ходу отмах в противофазе ближней, у окна кисть на подоконнике впереди
    const hF = m === "sill" ? [86, -152] : [4 - Math.sin(step) * 40, -136];
    tArm(c, -4, -222, hF[0], hF[1], false, undefined, true);
    part(c, gown, [-60, -240, 60, 0], { gap: 5, ang: 1.5, w: 1.4, seed: 53 });
    // оборка подола
    c.strokeStyle = "#fff"; c.lineWidth = 2; c.beginPath(); for (let i = 0; i <= 10; i++) { const x = lerp(-46, 46, i / 10); c.moveTo(x, hem - 2); c.arc(x + 4.6, hem - 2, 4.6, Math.PI, 0, true); } c.stroke();
    tFace(c, 4, -262, 30, { side: 1 });
    const hN = m === "sill" ? [58, -144] : [10 + Math.sin(step) * 30, -138];
    tArm(c, 8, -220, hN[0], hN[1], true, undefined, true);
    c.restore(); c.restore(); return;
  }
  // анфас по пояс за окном
  const wv = m === "front-wave" ? Math.sin((t + ph) * 9) : 0;
  const torso = (cc) => { cc.moveTo(-70, 10); cc.quadraticCurveTo(-74, -80, -48, -104); cc.quadraticCurveTo(0, -116, 48, -104); cc.quadraticCurveTo(74, -80, 70, 10); cc.closePath(); };
  part(c, torso, [-80, -120, 80, 20], { gap: 5, ang: 1.5, w: 1.4, seed: 54 });
  // воротник-оборка
  c.strokeStyle = "#fff"; c.lineWidth = 2; c.beginPath(); for (let i = 0; i <= 6; i++) { const x = lerp(-30, 30, i / 6); c.moveTo(x - 5, -104); c.arc(x, -104, 5, Math.PI, 0, true); } c.stroke();
  tFace(c, 0, -150, 36, { side: 0 });
  tBraid(c, [[26, -150], [34, -122], [36, -96], [34, -72], [30, -50]]);
  // левая рука (дальняя от зрителя нет — обе видны): на подоконнике
  if (m === "front-touch") { tArm(c, -50, -96, -86, -4, false); tArm(c, 48, -96, 70, -118, true, "point"); }
  else if (m === "front-wave") { tArm(c, -50, -96, -86, -4, false); tArm(c, 48, -96, 96 + wv * 14, -176, true, "open"); }
  else { tArm(c, -50, -96, -86, -4, false); tArm(c, 48, -96, 86, -4, true); }
  c.restore();
}
