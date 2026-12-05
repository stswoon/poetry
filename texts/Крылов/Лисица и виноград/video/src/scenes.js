// ---------- Сцены: где лиса, камера и грозди в момент t ----------
const jumpXY = (t, t0, t1, x0, y0, x1, y1, h) => { const u = inv(t0, t1, t); return [lerp(x0, x1, u), lerp(y0, y1, u) - 4 * h * u * (1 - u), u]; };
const STAND_C = CRATE[1] - STAND_H;
const X_STOP = 1640, X_J1 = 1760, X_J3 = 1614, X_LIE = 1700, X_HUFF = 1560, X_SIT = 1250;
const FF_DT = 0.38, FF_UP = 0.33, FF_X = [1600, 1730, 1860, 1700];
const ffK = (t) => Math.floor((t - EV.ff0 - 0.05) / FF_DT);
// точка в осях головы → мир
function foxPoint(st, hp) {
  const R = (p) => rotP(p, st.rot || 0), look = st.head.look || 1;
  const nk = R([84, -18]), hd = rotP([30, -16], st.head.rot);
  const q = rotP(hp, st.head.rot);
  const lx = nk[0] + hd[0] * look + q[0] * look, ly = nk[1] + hd[1] + q[1];
  return [st.x + (st.face || 1) * (st.sx || 1) * lx, st.y + (st.sy || 1) * ly];
}
function flipSt(st, t, t0, f0, d = 0.24) {
  const u = inv(t0, t0 + d, t);
  if (u <= 0) { st.face = f0; return st; }
  st.face = u < 0.5 ? f0 : -f0; st.sx = Math.max(0.05, Math.abs(Math.cos(u * PI))); return st;
}
// плавный переход: в момент t0 поза равна from и за d секунд перетекает в st (без скачков на толчке и приземлении)
function blendFrom(st, from, t, t0, d, keepX = true) { const u = clamp((t - t0) / d); if (u >= 1 || !from) return st; const o = poseMix(from, st, ease(u)); if (keepX) o.x = st.x; return o; }
function foxAt(t) {
  const E = EV;
  if (t < 0.6) return null;
  // рысью к забору, разгон, прыжок
  if (t < E.j0) {
    const ta = E.j0 - 0.6;
    if (t < ta) { const x = lerp(-520, -160, inv(0.6, ta, t)); const st = poseWalk(x, 1, x + 520, t, { headRot: -0.15 + 0.1 * Math.sin(t * 5) }); return st; }
    const ua = inv(ta, E.j0, t), x = -160 + 220 * (0.35 * ua + 0.65 * ua * ua);   // от скорости рыси к скорости прыжка
    let st = poseRun(x, 1, x + 40, t);
    const b = 1 - clamp((t - ta) / 0.15);
    if (b > 0) st = poseMix(st, poseWalk(x, 1, x + 520, t), ease(b));
    return st;
  }
  if (t < E.j0l) { const [x, y, u] = jumpXY(t, E.j0, E.j0l, 60, STAND_Y, 690, STAND_Y, 240); return blendFrom(poseAir(x, y, 1, u, { rot0: -0.45, rot1: 0.32, look: -0.05 }), foxAt(E.j0 - 1e-3), t, E.j0, 0.12); }
  // бег к беседке и остановка
  if (t < E.stop) {
    const u = inv(E.j0l, E.stop, t), s = 1 - Math.pow(1 - u, 1.6), x = lerp(690, X_STOP, s);
    let st = poseRun(x, 1, x - 640 + 120, t);
    const land = 1 - clamp((t - E.j0l) / 0.16);
    if (land > 0) st = poseMix(st, poseStand(x, 1, t, { crouch: 1 }), land);
    const sk = clamp((t - (E.stop - 0.3)) / 0.3);
    if (sk > 0) st = poseMix(st, poseStand(x, 1, t, { up: 0.3 }), ease(sk));
    return blendFrom(st, foxAt(E.j0l - 1e-3), t, E.j0l, 0.08);
  }
  // стоит под беседкой и смотрит вверх
  if (t < E.j1 - 0.2) {
    const up = keys(t, [[E.stop, 0.3], [E.kisti + 0.5, 0.78], [E.L4, 0.85], [E.L5, 0.85], [E.L5 + 0.5, 1]]);
    const st = poseStand(X_STOP, 1, t, { up, wag: t > E.L3 ? 2.2 : 1.1 });
    if (t > E.glaza - 0.05 && t < E.L5) { st.head.eye = "big"; st.head.spark = 0.8 + 0.3 * Math.sin(t * 9); }
    if (t > E.zuby - 0.05 && t < E.razgorelis) { st.head.mouth = 0.38 * ease(inv(E.zuby - 0.05, E.zuby + 0.1, t)); }
    if (t >= E.razgorelis && t < E.razgorelis + 0.7) { st.head.mouth = 0.42; st.head.tongue = true; }
    if (t >= E.razgorelis + 0.7 && t < E.L5) st.head.smile = 1;
    return st;
  }
  // попытка 1 слева направо
  if (t < E.j1) return poseStand(X_STOP, 1, t, { up: lerp(1, 0.6, ease(inv(E.j1 - 0.2, E.j1 - 0.05, t))), crouch: ease(inv(E.j1 - 0.2, E.j1, t)) });
  if (t < E.j1l) { const [x, y, u] = jumpXY(t, E.j1, E.j1l, X_STOP, STAND_Y, X_J1, STAND_Y, 190); return blendFrom(poseAir(x, y, 1, u, { look: -0.5, mouth: 0.45 * Math.sin(u * PI) }), foxAt(E.j1 - 1e-3), t, E.j1, 0.12); }
  if (t < E.j2 - 0.2) {
    const st = blendFrom(poseStand(X_J1, 1, t, { up: 0.55, crouch: 1 - clamp((t - E.j1l) / 0.18) }), foxAt(E.j1l - 1e-3), t, E.j1l, 0.08);
    return flipSt(st, t, E.flip1, 1);
  }
  // попытка 2 справа налево
  if (t < E.j2) return poseStand(X_J1, -1, t, { up: 0.6, crouch: ease(inv(E.j2 - 0.2, E.j2, t)) });
  if (t < E.j2l) { const [x, y, u] = jumpXY(t, E.j2, E.j2l, X_J1, STAND_Y, X_STOP, STAND_Y, 200); return blendFrom(poseAir(x, y, -1, u, { look: -0.5, mouth: 0.45 * Math.sin(u * PI) }), foxAt(E.j2 - 1e-3), t, E.j2, 0.12); }
  if (t < E.L7 - 0.12) return blendFrom(poseStand(X_STOP, -1, t, { up: 0.5, crouch: 1 - clamp((t - E.j2l) / 0.18) }), foxAt(E.j2l - 1e-3), t, E.j2l, 0.08);
  // на ящике: смотрит, прыгает, щёлкает зубами мимо
  if (t < E.j3) {
    const st = poseStand(CRATE[0] + CRATE[2] / 2, 1, t, { ground: CRATE[1], up: 0.8, crouch: ease(inv(E.j3 - 0.2, E.j3, t)) });
    st.head.eye = t < E.E7 + 0.05 ? "big" : "open"; st.head.spark = 1;
    return st;
  }
  if (t < E.j3l) {
    const [x, y, u] = jumpXY(t, E.j3, E.j3l, CRATE[0] + CRATE[2] / 2, STAND_C, X_J3, STAND_Y, 229);
    const open = t < E.clack - 0.04 ? 0.75 * ease(inv(E.j3, E.j3 + 0.25, t)) : 0;
    return blendFrom(poseAir(x, y, 1, u, { look: -0.5, mouth: open, eye: t < E.clack ? "open" : "squint", ground: u < 0.4 ? CRATE[1] : GROUND }), foxAt(E.j3 - 1e-3), t, E.j3, 0.12);
  }
  if (t < E.ff0 + 0.05) {
    const st = poseStand(X_J3, 1, t, { up: 0.5, crouch: 1 - clamp((t - E.j3l - 0.12) / 0.25) });
    const sq = 1 - clamp((t - E.j3l) / 0.2); st.sy = 1 - 0.14 * sq; st.y += 10 * sq;
    if (t < E.j3l + 0.5) st.head.eye = "squint";
    return blendFrom(st, foxAt(E.j3l - 1e-3), t, E.j3l, 0.08);
  }
  // перемотка: прыжок за прыжком
  if (t < E.ff1) {
    const k = ffK(t), t0 = E.ff0 + 0.05 + k * FF_DT, x = FF_X[k % 4], f = (ffK(E.ff1 - 0.01) - k) % 2 ? -1 : 1, u = (t - t0) / FF_UP;
    if (u < 1) return poseAir(x, STAND_Y - 4 * 165 * u * (1 - u), f, u, { look: -0.45, mouth: 0.3 * Math.sin(u * PI) });
    return poseStand(x, f, t, { up: 0.5, crouch: 1 - clamp((t - t0 - FF_UP) / 0.05) });
  }
  if (t < E.getup) {
    return blendFrom(poseLie(X_LIE, 1, t), foxAt(E.ff1 - 1e-3), t, E.ff1, 0.3, false);
  }
  // встаёт, разворачивается спиной к винограду, уходит с досадой
  if (t < E.flip2) return poseMix(poseLie(X_LIE, 1, t), poseStand(X_LIE, 1, t, { up: 0.1 }), ease(clamp((t - E.getup) / 0.5)));
  if (t < E.flip2 + 0.26) return flipSt(poseStand(X_LIE, 1, t, { up: 0 }), t, E.flip2, 1, 0.26);
  if (t < E.huff - 0.08) {
    const u = inv(E.flip2 + 0.26, E.huff - 0.08, t), x = lerp(X_LIE, X_HUFF, u);
    const st = poseWalk(x, -1, X_LIE - x, t, { headRot: -0.28, tailA: PI - 0.75, curl: -0.6 });
    st.head.brow = 1;
    return st;
  }
  if (t < E.leave) {
    const st = poseStand(X_HUFF, -1, t, { up: 0 });
    st.tail.a = PI - 0.75; st.tail.curl = -0.6;
    if (t < E.glance) {
      st.head.rot = -0.5; st.head.eye = "closed"; st.head.brow = 1;
      const w = inv(E.huff, E.huff + 1.0, t);
      if (w > 0 && w < 1) { const gy = gyOf(st), lift = Math.sin(w * PI); st.legs.fn = [lerp(ROOT.f[0] + 10, ROOT.f[0] + 62, lift), lerp(gy, gy - 64, lift) + 8 * Math.sin(t * 26) * lift]; }
      if (t > E.huff && t < E.huff + 0.35) st.head.mouth = 0.18;
    } else if (t < E.bubble) {
      const gk = ease(inv(E.glance, E.glance + 0.16, t));
      st.head.look = lerp(1, -1, gk); if (Math.abs(st.head.look) < 0.06) st.head.look = 0.06 * Math.sign(st.head.look || 1);
      st.head.rot = lerp(-0.5, -0.62, gk); st.head.eye = "open";
    } else if (t < E.totchas - 0.1) {
      const bk = ease(inv(E.bubble, E.bubble + 0.16, t));
      st.head.look = lerp(-1, 1, bk); if (Math.abs(st.head.look) < 0.06) st.head.look = 0.06 * Math.sign(st.head.look || 1);
      st.head.rot = lerp(-0.62, -0.45, bk); st.head.eye = bk < 0.5 ? "open" : "closed"; st.head.brow = bk < 0.5 ? 0 : 1;
    } else {
      st.head.rot = lerp(-0.45, 0.02, ease(inv(E.totchas - 0.1, E.totchas + 0.08, t))); st.head.sour = 1; st.head.eye = "squint";
      const sh = inv(E.shiver, E.shiver + 0.7, t);
      if (sh > 0 && sh < 1) { st.x += 4 * Math.sin(t * 70) * (1 - sh); st.head.rot += 0.04 * Math.sin(t * 55) * (1 - sh); }
    }
    return st;
  }
  if (t < E.sit) {
    const u = inv(E.leave, E.sit - 0.2, t), x = lerp(X_HUFF, X_SIT, ease(u));
    let st = poseWalk(x, -1, X_HUFF - x, t, { headRot: -0.36, tailA: PI - 0.8, curl: -0.5 });
    st.head.eye = "closed";
    const sk = clamp((t - (E.sit - 0.22)) / 0.22);
    if (sk > 0) st = poseMix(st, poseSit(X_SIT, -1, t), ease(sk));
    return blendFrom(st, foxAt(E.leave - 1e-3), t, E.leave, 0.2);
  }
  return poseSit(X_SIT, -1, t);
}
// камера: [t, [cx, cy, z]]; соседние ключи с почти равным временем — склейка
let CAMK = null;
function initScenes() {
  const E = EV;
  const h3 = foxPoint(poseStand(X_STOP, 1, E.L3, { up: 0.8 }), [10, -6]);
  const e7 = foxPoint(poseStand(CRATE[0] + CRATE[2] / 2, 1, E.L7, { ground: CRATE[1], up: 0.8 }), [22, -10]);
  const s13 = poseStand(X_HUFF, -1, E.totchas, { up: 0 }); s13.head.rot = 0.02;
  const h13 = foxPoint(s13, [20, -4]);
  CAMK = [
    [0, [700, 585, 1]], [E.j0 - 0.2, [720, 585, 1]], [E.j0l, [930, 585, 1]], [E.stop + 0.1, [1700, 585, 1]],
    [E.L3 - 0.15, [1700, 585, 1]], [E.L3 + 0.22, [h3[0] + 10, h3[1] + 14, 3.5]], [E.E3 + 0.2, [h3[0] + 10, h3[1] + 12, 3.7]],
    [E.L4 - 0.12, [h3[0] + 10, h3[1] + 12, 3.7]], [E.L4 + 0.3, [1760, 345, 2.0]], [E.E4 + 0.25, [1760, 340, 2.2]],
    [E.L5 + 0.05, [1760, 380, 1.7]], [E.L5 + 0.65, [1720, 590, 1.0]], [E.j2l, [1700, 590, 1.0]],
    [E.L7 - 0.13, [1700, 590, 1.0]], [E.L7 - 0.12, [e7[0] + 30, e7[1] + 5, 3.5]], [E.E7 + 0.05, [e7[0] + 26, e7[1] + 3, 3.7]],
    [E.E7 + 0.06, [1560, 600, 1.1]], [E.j3l + 0.3, [1600, 600, 1.1]],
    [E.ff0 - 0.1, [1600, 600, 1.1]], [E.ff0 + 0.3, [1620, 560, 0.92]], [E.ff1, [1640, 560, 0.92]],
    [E.getup, [1690, 660, 1.35]], [E.flip2 + 0.3, [1660, 680, 1.5]], [E.huff - 0.1, [1580, 700, 1.55]], [E.huff + 0.3, [1520, 728, 1.85]],
    [E.glance - 0.08, [1520, 728, 1.85]], [E.glance + 0.32, [1660, 622, 1.15]],
    [E.bubble - 0.05, [1660, 622, 1.15]], [E.bubble + 0.3, [1560, 642, 1.25]],
    [E.totchas - 0.16, [1560, 642, 1.25]], [E.totchas + 0.16, [h13[0] - 10, h13[1] + 50, 2.45]],
    [E.leave, [h13[0] - 10, h13[1] + 50, 2.45]], [E.leave + 1.0, [1420, 585, 1.0]], [E.fin, [1420, 585, 1.0]], [E.fin + 1.3, [1400, 520, 1.08]], [TOTAL + 1, [1400, 520, 1.08]],
  ];
}
function camAt(t) { return keys(t, CAMK); }
function duskAt(t) { return 0.85 * ease(inv(EV.ff0 + 0.1, EV.ff1, t)); }
// грозди: появление, цвет, блеск, покачивание
function bunchState(t, i) {
  const s = spr(t, EV.pop + i * 0.12, 0.55);
  const col = ease(inv(EV.rdelis - 0.1, EV.rdelis + 0.45 + i * 0.1, t));
  let glint = 0;
  for (const tg of [EV.yahonty, EV.goryat, EV.horosh, EV.rdelis + 0.3]) { const u = inv(tg - 0.05, tg + 0.6, t); if (u > 0 && u < 1) glint = Math.max(glint, u); }
  let a = 0.045 * Math.sin(t * 1.3 + i * 1.7);
  if (i === 0 && t > EV.clack) a += 0.22 * Math.sin((t - EV.clack) * 13) * Math.exp(-(t - EV.clack) * 3.5);
  return { s, col, glint, a };
}
