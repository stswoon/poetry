// ---------- Персонажи: общие помощники ----------
// штриховка «вживую» внутри формы (в локальных координатах героя — штрих едет вместе с ним)
function hatchLive(c, shapeFn, bb, ang, gap, w, seed = 1, alpha = 1) {
  if (SIL) return;
  c.save(); c.beginPath(); shapeFn(c); c.clip();
  const [x0, y0, x1, y1] = bb, cx = (x0 + x1) / 2, cy = (y0 + y1) / 2, half = Math.hypot(x1 - x0, y1 - y0) / 2 + 2;
  const ca = Math.cos(ang), sa = Math.sin(ang), nx = -sa, ny = ca;
  c.strokeStyle = alpha >= 1 ? "#fff" : `rgba(255,255,255,${alpha})`; c.lineWidth = w * LWK; c.beginPath();
  let i = 0;
  for (let k = -half; k <= half; k += gap) {
    const j = (hash2(i, seed) - 0.5) * gap * 0.35, e1 = hash2(i, seed + 1) * 5, e2 = hash2(i, seed + 2) * 5;
    c.moveTo(cx + nx * (k + j) - ca * (half - e1), cy + ny * (k + j) - sa * (half - e1));
    c.lineTo(cx + nx * (k - j) + ca * (half - e2), cy + ny * (k - j) + sa * (half - e2));
    i++;
  }
  c.stroke(); c.restore();
}
// двухзвенная IK: от плеча (или бедра) a к цели t, звенья l1, l2; bend = +1/-1 — сторона сгиба
function ik2(ax, ay, tx, ty, l1, l2, bend) {
  let dx = tx - ax, dy = ty - ay, d = Math.hypot(dx, dy);
  const dm = Math.min(d, l1 + l2 - 0.01); if (d > dm) { tx = ax + dx / d * dm; ty = ay + dy / d * dm; d = dm; }
  const a = Math.atan2(ty - ay, tx - ax), cosA = clamp((l1 * l1 + d * d - l2 * l2) / (2 * l1 * d), -1, 1), A = Math.acos(cosA);
  const ang = a + bend * A;
  return [ax + Math.cos(ang) * l1, ay + Math.sin(ang) * l1, tx, ty];
}
function capsule(c, x1, y1, x2, y2, r) {
  const a = Math.atan2(y2 - y1, x2 - x1), nx = -Math.sin(a) * r, ny = Math.cos(a) * r;
  c.moveTo(x1 + nx, y1 + ny); c.lineTo(x2 + nx, y2 + ny); c.arc(x2, y2, r, a + Math.PI / 2, a - Math.PI / 2, true);
  c.lineTo(x1 - nx, y1 - ny); c.arc(x1, y1, r, a - Math.PI / 2, a + Math.PI / 2, true); c.closePath();
}
// часть тела: стереть под ней лак, заштриховать, обвести
function part(c, shapeFn, bb, o = {}) {
  eraseShape(c, shapeFn);
  if (o.solid) fillShape(c, shapeFn, o.solid);
  else if (o.gap) hatchLive(c, shapeFn, bb, o.ang ?? 0.9, o.gap, o.w ?? 1.8, o.seed ?? 1, o.alpha ?? 1);
  if (o.line !== 0) strokeShape(c, shapeFn, o.line ?? 2.4, 1);
}

// ---------- Зима-невидимка: плащ с капюшоном, сосулька-игла ----------
// st: x, y (точка между ступнями на земле), s — масштаб, dir — куда смотрит (+1 вправо),
// mode: stand | sit | run | crouch | jump | push, ph — фаза бега, lean — наклон корпуса (рад),
// hand: цель ближней руки (с иглой), hand2: цель дальней руки (локально, вперёд = +x),
// flare — плащ развевается, eyes: open | closed | wink, mouth: smile | o | shh, tap — постукивание ногой, look — наклон головы
function winterLegs(st) {
  const m = st.mode, ph = (st.ph || 0) * TAU;
  let hip = [0, -108], fN = [12, 0], fF = [-12, 0];
  if (m === "sit") { hip = [-6, -66]; fN = [44, -(st.tap || 0) * 10]; fF = [30, 0]; }
  else if (m === "run" || m === "push") {
    const sw = m === "run" ? 46 : 30, lift = m === "run" ? 34 : 18;
    hip = [0, -104 + Math.abs(Math.sin(ph)) * -6];
    fN = [Math.sin(ph) * sw, -Math.max(0, Math.cos(ph)) * lift]; fF = [Math.sin(ph + Math.PI) * sw, -Math.max(0, Math.cos(ph + Math.PI)) * lift];
  } else if (m === "crouch") { hip = [-10, -62]; fN = [18, 0]; fF = [-16, 0]; }
  else if (m === "jump") { hip = [0, -112]; fN = [26, -44]; fF = [-18, -30]; }
  return { hip, fN, fF };
}
function drawWinter(c, st) {
  const s = st.s ?? 1, dir = st.dir ?? 1, lean = st.lean ?? 0, t = st.t ?? 0;
  c.save(); c.translate(st.x, st.y); c.scale(s * dir, s);
  const L = winterLegs(st), [hx, hy] = L.hip;
  const rot = (x, y) => [hx + x * Math.cos(lean) - y * Math.sin(lean), hy + x * Math.sin(lean) + y * Math.cos(lean)];
  const sh = rot(0, -96), head = rot(4, -134);
  const shN = rot(8, -92), shF = rot(-6, -94);
  // ноги: бедро 60, голень 58; колено вперёд (+x)
  const leg = (f, near) => {
    const hipP = [hx + (near ? 6 : -6), hy];
    const k = ik2(hipP[0], hipP[1], f[0] - 6, f[1] - 14, 60, 58, -1);
    const shin = (cc) => { capsule(cc, k[0], k[1], k[2], k[3], 9); };
    const thigh = (cc) => { capsule(cc, hipP[0], hipP[1], k[0], k[1], 11); };
    part(c, thigh, [-80, -200, 80, 10], { gap: 5, ang: 0.3, w: 1.4, seed: near ? 3 : 4, alpha: near ? 1 : 0.7 });
    part(c, shin, [-80, -200, 80, 10], { gap: 5, ang: 0.3, w: 1.4, seed: near ? 5 : 6, alpha: near ? 1 : 0.7 });
    // сапожок: подошва ровно на опоре, носок вперёд
    const boot = (cc) => { const bx = f[0], by = f[1]; cc.moveTo(bx - 14, by - 26); cc.lineTo(bx - 12, by); cc.lineTo(bx + 20, by); cc.quadraticCurveTo(bx + 22, by - 10, bx + 8, by - 13); cc.lineTo(bx + 6, by - 28); cc.closePath(); };
    part(c, boot, [-100, -100, 100, 10], { solid: near ? 0.95 : 0.75, line: 2.2 });
    eraseStroke(c, (cc) => { cc.moveTo(f[0] - 12, f[1] - 3); cc.lineTo(f[0] + 19, f[1] - 3); }, 2.2);
  };
  // рука: плечо → локоть → кисть; локоть вниз и назад
  const arm = (shp, tgt, near) => {
    let k = ik2(shp[0], shp[1], shp[0] + tgt[0], shp[1] + tgt[1], 46, 44, 1);
    const alt = ik2(shp[0], shp[1], shp[0] + tgt[0], shp[1] + tgt[1], 46, 44, -1);
    // профиль вправо: локоть сгибается только вперёд (предплечье к груди) — решение bend = +1;
    // «нижний» локоть для кисти за спиной давал переразогнутую, выгнутую назад руку
    const up = (cc) => capsule(cc, shp[0], shp[1], k[0], k[1], 12), fo = (cc) => capsule(cc, k[0], k[1], k[2], k[3], 10.5);
    part(c, up, [-120, -300, 120, 0], { gap: 5.5, ang: 1.0, w: 1.6, seed: near ? 11 : 12, alpha: near ? 1 : 0.75 });
    part(c, fo, [-120, -300, 120, 0], { gap: 5.5, ang: 1.0, w: 1.6, seed: near ? 13 : 14, alpha: near ? 1 : 0.75 });
    // опушка рукава
    part(c, (cc) => { cc.arc(k[2] - (k[2] - k[0]) * 0.18, k[3] - (k[3] - k[1]) * 0.18, 11.5, 0, TAU); }, [-200, -300, 200, 0], { solid: 0.9, line: 1.6 });
    return k;
  };
  const hand = (k, pose) => {
    const [x, y] = [k[2], k[3]];
    // тёмный контур, чтобы кисть читалась и на светлом лице
    eraseShape(c, (cc) => cc.arc(x, y, 12, 0, TAU));
    part(c, (cc) => cc.arc(x, y, 9.5, 0, TAU), [-200, -300, 200, 0], { solid: 1, line: 0 });
    if (pose === "point") { eraseShape(c, (cc) => capsule(cc, x, y - 4, x + 2, y - 26, 6.2)); part(c, (cc) => capsule(cc, x, y - 4, x + 2, y - 25, 3.8), [-200, -300, 200, 0], { solid: 1, line: 0 }); eraseShape(c, (cc) => cc.arc(x, y, 7.2, -2.2, -0.9)); }
    else eraseStroke(c, (cc) => { cc.moveTo(x - 4, y - 3); cc.lineTo(x + 5, y - 3); cc.moveTo(x - 4, y + 2); cc.lineTo(x + 5, y + 2); }, 1.4);
  };
  const icicle = (k) => {
    if (!st.icicle) return;
    const a = st.icA ?? -0.9, x = k[2], y = k[3], ca = Math.cos(a), sa = Math.sin(a), Lc = 74;
    const sh2 = (cc) => { cc.moveTo(x - ca * 18 - sa * 5, y - sa * 18 + ca * 5); cc.lineTo(x + ca * Lc, y + sa * Lc); cc.lineTo(x - ca * 18 + sa * 5, y - sa * 18 - ca * 5); cc.closePath(); };
    part(c, sh2, [-300, -400, 300, 100], { solid: 1, line: 1.6 });
    eraseStroke(c, (cc) => { for (let i = 0; i < 4; i++) { const u = 0.15 + i * 0.18; cc.moveTo(x + ca * Lc * u - sa * 3, y + sa * Lc * u + ca * 3); cc.lineTo(x + ca * Lc * (u + 0.1), y + sa * Lc * (u + 0.1)); } }, 1.1);
    st._tip = [x + ca * Lc, y + sa * Lc];
  };
  // дальняя рука — за туловищем: кисть выглядывает за спиной (бег — отмах назад, стоя — у поясницы);
  // обе руки вперёд только там, где обе заняты (держит листок, толкает рулон): st.both
  const ph2 = (st.ph || 0) * TAU;
  // цели вытянуты почти на длину руки: локоть смотрит назад-вниз, предплечье чуть вперёд (без «крылышка» и переразгиба)
  const BEHIND = { run: [-62 + 10 * Math.sin(ph2), 40], stand: [-46, 68], sit: [-52, 58], crouch: [-50, 56], jump: [-46, 62] };
  const bk = st.bothK ?? (st.both ? 1 : 0), hb = BEHIND[st.mode] || [-46, 66], hf = st.hand2 || [26, 30];
  // переход между «за спиной» и «спереди» идёт по дуге понизу (кисть у бедра), а не через горизонталь
  const lowY = Math.max(hb[1], hf[1]) + 28, q = 1 - bk;
  const hand2 = [q * q * hb[0] * 0 + lerp(hb[0], hf[0], bk), q * q * hb[1] + 2 * q * bk * lowY + bk * bk * hf[1]], hand1 = st.hand || [30, 24];
  // 1) ноги (бёдра под плащом, видны голени и сапожки) и дальняя рука за туловищем
  leg(L.fF, false);
  leg(L.fN, true);
  const kF = arm(shF, hand2, false); hand(kF, st.pose2 || "fist");
  // 2) плащ: колокол от плеч до подола, при беге отлетает назад
  const fl = st.flare ?? 0, wv = wob(t, 2.3) * 6 * (0.3 + fl);
  const hemY = hy + (st.mode === "sit" ? 46 : st.mode === "crouch" ? 40 : 74), hemB = [hx - 62 - fl * 70, hemY - fl * 46 + wv], hemF = [hx + 52 - fl * 10, hemY - fl * 8];
  const cloak = (cc) => {
    cc.moveTo(sh[0] - 22, sh[1] - 8);
    cc.quadraticCurveTo(hx - 40 - fl * 30, hy - 20, hemB[0], hemB[1]);
    for (let i = 1; i <= 6; i++) { const u = i / 6; cc.quadraticCurveTo(lerp(hemB[0], hemF[0], u - 0.08), lerp(hemB[1], hemF[1], u - 0.08) + 9, lerp(hemB[0], hemF[0], u), lerp(hemB[1], hemF[1], u)); }
    cc.quadraticCurveTo(hx + 34, hy - 30, sh[0] + 20, sh[1] - 4);
    cc.closePath();
  };
  part(c, cloak, [-200, -320, 200, 60], { gap: 6, ang: 1.15, w: 2, seed: 21 });
  // кайма подола со снежинками
  c.save(); c.beginPath(); cloak(c); c.clip();
  c.strokeStyle = "#fff"; c.lineWidth = 9; c.beginPath(); c.moveTo(hemB[0], hemB[1]);
  for (let i = 1; i <= 6; i++) { const u = i / 6; c.quadraticCurveTo(lerp(hemB[0], hemF[0], u - 0.08), lerp(hemB[1], hemF[1], u - 0.08) + 9, lerp(hemB[0], hemF[0], u), lerp(hemB[1], hemF[1], u)); }
  c.stroke(); c.restore();
  for (let i = 1; i < 6; i++) { const u = i / 6, px = lerp(hemB[0], hemF[0], u), py = lerp(hemB[1], hemF[1], u) - 12; eraseShape(c, (cc) => { for (let j = 0; j < 6; j++) { const a = j * TAU / 6; cc.moveTo(px, py); cc.lineTo(px + Math.cos(a) * 4.5, py + Math.sin(a) * 4.5); } }); eraseStroke(c, (cc) => { for (let j = 0; j < 3; j++) { const a = j * Math.PI / 3; cc.moveTo(px - Math.cos(a) * 5, py - Math.sin(a) * 5); cc.lineTo(px + Math.cos(a) * 5, py + Math.sin(a) * 5); } }, 1.5); }
  // 4) голова в капюшоне
  const [px, py] = head, tilt = st.look ?? 0;
  c.save(); c.translate(px, py); c.rotate(tilt + lean * 0.5);
  const pl = st.pull || 0, tipX = -44 - fl * 18 - pl * 30, tipY = -66 - fl * 6 - pl * 8;
  const hood = (cc) => { cc.moveTo(-34, 22); cc.quadraticCurveTo(-46, -20, -30, -40); cc.quadraticCurveTo(-18 - pl * 10, -62, tipX, tipY); cc.quadraticCurveTo(10, -56, 30, -24); cc.quadraticCurveTo(40, 4, 28, 26); cc.closePath(); };
  { const m = c.getTransform(), q = m.transformPoint(new DOMPoint(tipX, tipY)); st.hoodTip = [q.x, q.y]; }
  part(c, hood, [-80, -80, 60, 40], { gap: 5, ang: 0.6, w: 1.8, seed: 31 });
  const face = (cc) => cc.ellipse(8, -2, 21, 25, 0.08, 0, TAU);
  eraseShape(c, (cc) => cc.ellipse(7, -2, 25, 29, 0.08, 0, TAU));
  fillShape(c, face, 1); strokeShape(c, face, 2);
  // чёлка-иней из-под капюшона
  eraseStroke(c, (cc) => { cc.moveTo(-10, -22); cc.quadraticCurveTo(6, -30, 26, -16); }, 3);
  const eyes = st.eyes || "open", bl = st.blink ? 1 : 0;
  const eye = (ex, ey, w) => {
    if (eyes === "closed" || bl || (eyes === "wink" && w)) eraseStroke(c, (cc) => { cc.moveTo(ex - 5, ey); cc.quadraticCurveTo(ex, ey + 4, ex + 5, ey); }, 2.4);
    else { eraseShape(c, (cc) => cc.ellipse(ex, ey, 3.6, 4.8, 0, 0, TAU)); fillShape(c, (cc) => cc.arc(ex + 1.2, ey - 1.6, 1.2, 0, TAU)); }
  };
  eye(17, -4, true); eye(3, -4, false);
  eraseStroke(c, (cc) => { cc.moveTo(12, -13); cc.lineTo(21, -12); cc.moveTo(-1, -13); cc.lineTo(6, -13); }, 1.8);
  const mo = st.mouth || "smile";
  if (mo === "o") eraseShape(c, (cc) => cc.ellipse(12, 12, 3.5, 4.5, 0, 0, TAU));
  else if (mo === "shh") eraseShape(c, (cc) => cc.ellipse(12, 12, 4.5, 2.5, 0, 0, TAU));
  else eraseStroke(c, (cc) => { cc.moveTo(6, 10); cc.quadraticCurveTo(12, 16, 19, 9); }, 2.2);
  // нос
  eraseStroke(c, (cc) => { cc.moveTo(22, 0); cc.lineTo(25, 6); cc.lineTo(21, 7); }, 1.6);
  c.restore();
  // 5) ближняя рука с иглой
  const kN = arm(shN, hand1, true);
  icicle(kN); hand(kN, st.pose1 || "fist");
  { const m = c.getTransform(), q2 = m.transformPoint(new DOMPoint(kN[2], kN[3])); st.handPt = [q2.x, q2.y]; }
  c.restore();
  if (st._tip) { const tx = st.x + st._tip[0] * s * dir, ty = st.y + st._tip[1] * s; st.tip = [tx, ty]; }
  return st;
}
