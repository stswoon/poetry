// ---------- Герои в стикерной технике: плоские заливки, мягкие блики, без чёрного контура ----------
const SKIN = "#f7cfae", SKIN2 = "#e9b089", HAIR = "#3b2417", HAIR2 = "#5a3820", GHAIR = "#6b3a22", GHAIR2 = "#8a4f2c";
const COAT = "#2e3f7a", COAT2 = "#22306a", SHAWL = "#fbf7f2", SHAWL2 = "#e4dcef", DRESS = "#c58be0", DRESS2 = "#a66cc6";
const MARE = "#8a4f2a", MARE2 = "#6d3b1d", MANE = "#2f1c12", HOOF = "#2a1a12";

// Пушкин анфас: кудри, бакенбарды. o.blink 0…1, o.mouth: "smile" | "open" | "think", o.lx — взгляд по x
function pushkinHead(g, o = {}) {
  const bl = o.blink || 0, lx = o.lx || 0;
  // затылочная масса кудрей
  ellp(g, 0, -10, 112, 118); fillC(g, HAIR);
  ellp(g, -112, 4, 22, 30); fillC(g, SKIN2); ellp(g, 112, 4, 22, 30); fillC(g, SKIN2); // уши
  ellp(g, 0, 18, 92, 104); fillC(g, SKIN); // лицо
  // бакенбарды вдоль щёк
  for (const s of [-1, 1]) {
    g.beginPath(); g.moveTo(s * 92, -30); g.quadraticCurveTo(s * 104, 40, s * 74, 104); g.quadraticCurveTo(s * 62, 70, s * 72, -20); g.closePath(); fillC(g, HAIR);
  }
  // кудри шапкой: кольца с бликом
  const R = rng(7);
  for (let i = 0; i < 15; i++) {
    const a = PI + (i / 14) * PI, rr2 = 98 + R() * 10;
    const x = Math.cos(a) * rr2 * 1.05, y = -18 + Math.sin(a) * rr2 * 0.92;
    circ(g, x, y, 25 + R() * 8); fillC(g, i % 2 ? HAIR : HAIR2);
    g.beginPath(); g.arc(x - 3, y - 3, 12, PI * 1.1, PI * 1.8); strokeC(g, "rgba(255,220,180,0.35)", 4);
  }
  // чёлка-завитки на лбу
  for (const [x, y, r] of [[-40, -64, 22], [-6, -72, 24], [30, -66, 22], [58, -52, 18]]) { circ(g, x, y, r); fillC(g, HAIR2); }
  // глаза
  for (const s of [-1, 1]) {
    const ex = s * 36, ey = 14;
    ellp(g, ex, ey, 19, 22 * (1 - bl * 0.92)); fillC(g, "#ffffff");
    if (bl < 0.8) { circ(g, ex + lx * 7, ey + 3, 10.5); fillC(g, "#2b1a10"); circ(g, ex + lx * 7 + 4, ey - 2, 3.6); fillC(g, "#ffffff"); }
    g.beginPath(); g.moveTo(ex - 22, ey - 34 + (o.mouth === "think" ? -4 * s : 0)); g.quadraticCurveTo(ex, ey - 44, ex + 22, ey - 33); strokeC(g, HAIR, 8);
  }
  // нос и румянец
  ellp(g, 4, 50, 12, 15); fillC(g, SKIN2);
  g.save(); g.globalAlpha = 0.4; circ(g, -58, 62, 17); fillC(g, "#ff8f8f"); circ(g, 62, 62, 17); fillC(g, "#ff8f8f"); g.restore();
  // рот
  if (o.mouth === "open") {
    g.beginPath(); g.moveTo(-30, 76); g.quadraticCurveTo(4, 120, 34, 74); g.quadraticCurveTo(4, 86, -30, 76); fillC(g, "#8a2a2a");
    g.beginPath(); g.moveTo(-24, 79); g.quadraticCurveTo(4, 88, 28, 78); g.lineTo(26, 86); g.quadraticCurveTo(4, 94, -22, 86); fillC(g, "#ffffff");
  } else if (o.mouth === "think") {
    g.beginPath(); g.moveTo(-14, 84); g.quadraticCurveTo(6, 78, 24, 86); strokeC(g, "#8a3a2a", 6);
  } else {
    g.beginPath(); g.moveTo(-28, 78); g.quadraticCurveTo(4, 104, 32, 76); strokeC(g, "#8a3a2a", 7);
  }
}

// красавица анфас: пробор, локоны по бокам, лента. o.eyes 0 (закрыты) … 1 (открыты), o.sad, o.lx
function girlHead(g, o = {}) {
  const op = o.eyes === undefined ? 1 : o.eyes, lx = o.lx || 0;
  // волосы сзади
  g.beginPath(); g.moveTo(-104, -20); g.quadraticCurveTo(-120, 110, -80, 150); g.lineTo(80, 150); g.quadraticCurveTo(120, 110, 104, -20); g.closePath(); fillC(g, GHAIR);
  ellp(g, 0, -14, 104, 110); fillC(g, GHAIR);
  ellp(g, 0, 18, 84, 98); fillC(g, SKIN);
  // пробор и пряди
  g.beginPath(); g.moveTo(0, -102); g.quadraticCurveTo(-70, -92, -88, 10); g.quadraticCurveTo(-66, -40, -4, -70); g.closePath(); fillC(g, GHAIR);
  g.beginPath(); g.moveTo(0, -102); g.quadraticCurveTo(70, -92, 88, 10); g.quadraticCurveTo(66, -40, 4, -70); g.closePath(); fillC(g, GHAIR);
  g.beginPath(); g.moveTo(-40, -92); g.quadraticCurveTo(-60, -70, -70, -36); strokeC(g, GHAIR2, 5);
  // локоны-спирали у висков
  for (const s of [-1, 1]) for (let k = 0; k < 3; k++) { circ(g, s * (94 + k * 4), 24 + k * 30, 17 - k * 2); fillC(g, k % 2 ? GHAIR2 : GHAIR); }
  // лента
  g.beginPath(); g.moveTo(-82, -50); g.quadraticCurveTo(0, -118, 82, -50); strokeC(g, "#ff5c93", 13);
  // глаза
  for (const s of [-1, 1]) {
    const ex = s * 33, ey = 18;
    if (op > 0.12) {
      ellp(g, ex, ey, 18, 21 * op); fillC(g, "#ffffff");
      circ(g, ex + lx * 6, ey + 2, 11 * Math.min(1, op + 0.2)); fillC(g, "#3a2a5a"); circ(g, ex + lx * 6 + 4, ey - 3, 3.6); fillC(g, "#ffffff");
      g.beginPath(); g.moveTo(ex - 20, ey - 18 * op); g.quadraticCurveTo(ex, ey - 26 * op - 2, ex + 21, ey - 17 * op); strokeC(g, "#2a1a20", 5);
      g.beginPath(); g.moveTo(ex + s * 18, ey - 16 * op); g.lineTo(ex + s * 27, ey - 24 * op); strokeC(g, "#2a1a20", 4);
    } else {
      g.beginPath(); g.moveTo(ex - 18, ey); g.quadraticCurveTo(ex, ey + 12, ex + 18, ey); strokeC(g, "#2a1a20", 5);
      g.beginPath(); g.moveTo(ex + s * 14, ey + 5); g.lineTo(ex + s * 22, ey + 11); strokeC(g, "#2a1a20", 3.5);
    }
    // брови
    const sad = o.sad ? 1 : 0;
    g.beginPath(); g.moveTo(ex - 18, ey - 36 - sad * s * 6); g.quadraticCurveTo(ex, ey - 44, ex + 18, ey - 36 + sad * s * 6); strokeC(g, GHAIR, 5);
  }
  g.save(); g.globalAlpha = 0.45; circ(g, -54, 60, 15); fillC(g, "#ff8fae"); circ(g, 54, 60, 15); fillC(g, "#ff8fae"); g.restore();
  ellp(g, 0, 48, 6, 7); fillC(g, SKIN2);
  if (o.sad) { g.beginPath(); g.moveTo(-14, 82); g.quadraticCurveTo(0, 74, 14, 82); strokeC(g, "#b04a5a", 5); }
  else if (o.yawn) { ellp(g, 0, 80, 12, 15 * o.yawn); fillC(g, "#b04a5a"); }
  else { g.beginPath(); g.moveTo(-18, 76); g.quadraticCurveTo(0, 90, 18, 76); strokeC(g, "#b04a5a", 5); }
}

// ---------- Бурая кобылка, вид сбоку, морда вправо ----------
// mode: "gallop" (ph — фаза 0…1), "stomp" (передняя правая бьёт копытом, остальные стоят), "stand"
// (0,0) — точка земли под серединой брюха. Ступни на земле в "stand"/"stomp" ровно на y=0.
function mareLeg(g, hx, hy, a1, a2, L1, L2, front, col) {
  const kx = hx - Math.sin(a1) * L1, ky = hy + Math.cos(a1) * L1;
  const fx = kx - Math.sin(a2) * L2, fy = ky + Math.cos(a2) * L2;
  g.lineCap = "round";
  g.beginPath(); g.moveTo(hx, hy); g.lineTo(kx, ky); strokeC(g, col, front ? 26 : 30);
  g.beginPath(); g.moveTo(kx, ky); g.lineTo(fx, fy - 6); strokeC(g, col, 17);
  // копыто: ровная подошва
  g.save(); g.translate(fx, fy); g.rotate(-a2 * 0.5);
  g.beginPath(); g.moveTo(-12, -14); g.lineTo(12, -14); g.lineTo(15, 0); g.lineTo(-13, 0); g.closePath(); fillC(g, HOOF);
  g.restore();
  return [fx, fy];
}
function marePose(mode, ph) {
  // углы: от вертикали вниз, плюс — назад (к хвосту, влево)
  if (mode === "gallop") {
    const s = (o) => Math.sin((ph + o) * TAU), c = (o) => Math.max(0, Math.sin((ph + o) * TAU + 1.2));
    return {
      body: Math.sin(ph * TAU * 2) * 5, tilt: Math.sin(ph * TAU) * 0.04,
      // дальняя пара (рисуется темнее) и ближняя пара
      legs: [
        { front: false, far: true, a1: 0.25 + 0.55 * s(0.22), bend: 0.9 * c(0.22) },
        { front: true, far: true, a1: -0.15 + 0.6 * s(0.68), bend: 1.4 * c(0.68) },
        { front: false, far: false, a1: 0.25 + 0.55 * s(0), bend: 0.9 * c(0) },
        { front: true, far: false, a1: -0.15 + 0.6 * s(0.45), bend: 1.4 * c(0.45) },
      ], head: Math.sin(ph * TAU) * 0.08, tail: 0.5 + 0.15 * Math.sin(ph * TAU),
    };
  }
  const k = mode === "stomp" ? Math.max(0, Math.sin(ph * TAU)) : 0;
  return {
    body: 0, tilt: 0,
    legs: [
      { front: false, far: true, a1: 0.12, bend: 0 }, { front: true, far: true, a1: 0.02, bend: 0 },
      { front: false, far: false, a1: 0.08, bend: 0 }, { front: true, far: false, a1: -0.95 * k, bend: 1.25 * k },
    ], head: -0.1 * k + 0.05, tail: 0.25,
  };
}
function mare(g, mode = "stand", ph = 0, harness = true, settle = 0) {
  let P = marePose(mode, ph);
  if (mode === "gallop" && settle > 0) { // плавно из галопа в стойку: ноги под тело, копыта к земле
    const S = marePose("stand", 0), k = clamp(settle);
    P = { body: lerp(P.body, S.body, k), tilt: lerp(P.tilt, S.tilt, k), head: lerp(P.head, S.head, k), tail: lerp(P.tail, S.tail, k),
      legs: P.legs.map((l, i) => ({ ...l, a1: lerp(l.a1, S.legs[i].a1, k), bend: lerp(l.bend, S.legs[i].bend, k) })) };
  }
  const snap = mode === "gallop" ? clamp(settle) : 1;
  const L1 = 62, L2 = 66, hipY = -150 + P.body;
  g.save(); g.rotate(P.tilt);
  // точки крепления ног: задние у крупа, передние у груди
  const legAt = (l) => [l.front ? 70 : -78, hipY + (l.front ? 8 : 0)];
  const drawLeg = (l) => {
    const [hx, hy] = legAt(l);
    const a1 = l.a1, a2 = l.front ? a1 + l.bend : a1 - 0.55 - l.bend * 0.7;
    const LL1 = l.front ? L1 : L1 + 6, LL2 = l.front ? L2 + 14 : L2;
    let sh = hy + LL1 * Math.cos(a1) + LL2 * Math.cos(a2);
    // для стойки подгоняем к земле: подошва ровно на y=0
    const dy = -sh * snap;
    mareLeg(g, hx + (l.far ? 24 : 0), hy + dy, a1, a2, LL1, LL2, l.front, l.far ? MARE2 : MARE);
  };
  P.legs.filter((l) => l.far).forEach(drawLeg);
  // хвост
  g.save(); g.translate(-112, hipY - 20); g.rotate(P.tail);
  g.beginPath(); g.moveTo(0, 0); g.quadraticCurveTo(-50, 10, -60, 80); g.quadraticCurveTo(-30, 50, 6, 18); g.closePath(); fillC(g, MANE); g.restore();
  // туловище
  ellp(g, -4, hipY - 18, 128, 56); fillC(g, MARE);
  ellp(g, -70, hipY - 30, 52, 48); fillC(g, MARE); ellp(g, 64, hipY - 22, 54, 52); fillC(g, MARE);
  gloss(g, -30, hipY - 52, 70, 14, 0.18);
  // шея (наклонена вперёд) и голова мордой вниз-вперёд
  g.save(); g.translate(70, hipY - 46); g.rotate(0.5 + P.head);
  g.beginPath(); g.moveTo(-40, 34); g.quadraticCurveTo(-34, -50, -14, -104); g.lineTo(30, -100); g.quadraticCurveTo(40, -30, 44, 30); g.closePath(); fillC(g, MARE);
  // грива по гребню шеи
  g.beginPath(); g.moveTo(-40, 30); g.quadraticCurveTo(-50, -50, -20, -118); g.quadraticCurveTo(-26, -50, -22, 30); g.closePath(); fillC(g, MANE);
  g.save(); g.translate(6, -104); g.rotate(0.35);
  ellp(g, 0, 0, 36, 31); fillC(g, MARE); ellp(g, 50, 8, 44, 25); fillC(g, MARE); ellp(g, 82, 12, 20, 19); fillC(g, MARE2);
  circ(g, 88, 6, 4.5); fillC(g, "#1a0e08");
  circ(g, 8, -8, 8); fillC(g, "#1a0e08"); circ(g, 11, -11, 2.6); fillC(g, "#ffffff");
  g.beginPath(); g.moveTo(-18, -20); g.lineTo(-22, -58); g.lineTo(2, -28); fillC(g, MARE2); // ухо
  g.beginPath(); g.moveTo(-30, -24); g.quadraticCurveTo(-6, -40, 10, -26); g.quadraticCurveTo(-10, -20, -30, -24); fillC(g, MANE); // чёлка
  g.restore();
  g.restore();
  // ближние ноги
  P.legs.filter((l) => !l.far).forEach(drawLeg);
  if (harness) {
    // дуга над холкой с колокольчиком и хомут
    g.save(); g.translate(78, hipY - 44); g.rotate(0.5);
    ellp(g, 0, 0, 44, 18); fillC(g, "#d0453e"); // хомут у основания шеи
    g.beginPath(); g.ellipse(0, -10, 40, 78, 0, PI * 1.05, PI * 1.95); strokeC(g, "#e7a33a", 12); // дуга
    g.beginPath(); g.ellipse(0, -10, 40, 78, 0, PI * 1.05, PI * 1.95); strokeC(g, "#d0453e", 4);
    circ(g, 0, -80, 11); fillC(g, "#ffd23c"); circ(g, 0, -73, 3.5); fillC(g, "#a2620f");
    g.restore();
  }
  g.restore();
}

// ---------- Сани с седоками, вид сбоку вправо. (0,0) — снег под серединой полозьев ----------
function sleigh(g, t = 0, rein = 0) {
  // полозья с завитком спереди
  g.lineCap = "round";
  g.beginPath(); g.moveTo(-150, -8); g.lineTo(130, -8); g.quadraticCurveTo(190, -10, 186, -60); g.quadraticCurveTo(180, -90, 154, -76); strokeC(g, "#e7a33a", 12);
  for (const x of [-110, 0, 100]) { g.beginPath(); g.moveTo(x, -8); g.lineTo(x, -40); strokeC(g, "#e7a33a", 9); }
  // дальний седок — красавица в белой шубке и шапке
  g.save(); g.translate(-82, -150);
  ellp(g, 0, 40, 44, 52); fillC(g, SHAWL); ellp(g, 0, 40, 44, 52); strokeC(g, SHAWL2, 4);
  g.save(); g.scale(0.36, 0.36); g.translate(0, -120); girlHead(g, { eyes: 1, lx: 0.6 }); g.restore();
  g.save(); g.translate(0, -88); ellp(g, 0, 0, 44, 22); fillC(g, "#ffffff"); circ(g, 0, -20, 14); fillC(g, "#ff5c93"); g.restore();
  // руки в рукавах сходятся в муфту над полостью
  g.beginPath(); g.moveTo(-34, 14); g.quadraticCurveTo(-30, 46, 4, 42); strokeC(g, SHAWL2, 18);
  g.beginPath(); g.moveTo(34, 14); g.quadraticCurveTo(46, 40, 30, 42); strokeC(g, SHAWL2, 18);
  ellp(g, 18, 40, 28, 18); fillC(g, "#c9a27a"); ellp(g, 18, 40, 28, 18); strokeC(g, "#f2e6d8", 5); // муфта
  g.restore();
  // кузов саней
  g.beginPath(); g.moveTo(-160, -40); g.lineTo(-170, -180); g.quadraticCurveTo(-150, -200, -120, -178); g.lineTo(-100, -96); g.lineTo(90, -96); g.quadraticCurveTo(140, -98, 150, -136); g.quadraticCurveTo(170, -150, 172, -110); g.quadraticCurveTo(170, -50, 110, -40); g.closePath(); fillC(g, "#d63b4a");
  g.beginPath(); g.moveTo(-150, -70); g.quadraticCurveTo(-20, -60, 120, -72); strokeC(g, "#ffd23c", 7);
  for (const x of [-120, -40, 40]) { g.beginPath(); g.arc(x, -66, 14, PI, TAU); strokeC(g, "#ffd23c", 5); }
  gloss(g, -60, -86, 80, 8, 0.25);
  // ближний седок — Пушкин в цилиндре, держит вожжи обеими руками перед собой
  g.save(); g.translate(30, -150);
  ellp(g, 0, 40, 46, 58); fillC(g, COAT); // туловище
  g.beginPath(); g.moveTo(-12, -6); g.lineTo(4, 40); g.lineTo(18, -6); fillC(g, "#ffffff"); // ворот
  g.beginPath(); g.moveTo(-26, 0); g.quadraticCurveTo(0, 18, 26, 0); strokeC(g, "#d0453e", 12); // шарф
  // дальняя рука: кисть выглядывает рядом с ближней (поводья)
  g.beginPath(); g.moveTo(20, 16); g.quadraticCurveTo(44, 40, 54 + rein * 4, 30); strokeC(g, COAT2, 20);
  circ(g, 60 + rein * 4, 28, 11); fillC(g, SKIN2);
  g.save(); g.scale(0.4, 0.4); g.translate(0, -118); pushkinHead(g, { mouth: "open", lx: 0.7 }); g.restore();
  // цилиндр
  g.save(); g.translate(0, -88); g.rotate(-0.08);
  rr(g, -32, -62, 64, 62, 6); fillC(g, "#1f2238"); rr(g, -46, -6, 92, 12, 6); fillC(g, "#1f2238"); rr(g, -32, -22, 64, 9, 3); fillC(g, "#d0453e");
  g.restore();
  // ближняя рука
  g.beginPath(); g.moveTo(-10, 24); g.quadraticCurveTo(26, 66, 74 + rein * 4, 44); strokeC(g, COAT, 24);
  circ(g, 80 + rein * 4, 42, 12); fillC(g, SKIN);
  g.restore();
  // меховая полость поверх ног
  g.beginPath(); g.moveTo(-104, -96); g.quadraticCurveTo(-30, -126, 90, -100); g.lineTo(96, -92); g.lineTo(-104, -90); g.closePath(); fillC(g, "#7a4a2a");
  g.beginPath(); g.moveTo(-104, -96); g.quadraticCurveTo(-30, -126, 90, -100); strokeC(g, "#f2e6d8", 8);
  return [112 + rein * 4, -108]; // точка рук для вожжей (в координатах саней)
}

// упряжка целиком: кобылка перед санями, вожжи от рук к удилам
function team(g, t, ph, opts = {}) {
  g.save(); g.translate(-170, 0); const hands = sleigh(g, t, Math.sin(ph * TAU)); g.restore();
  // оглобли
  g.lineCap = "round"; g.beginPath(); g.moveTo(-20, -60); g.lineTo(200, -128 + Math.sin(ph * TAU * 2) * 3); strokeC(g, "#e7a33a", 9);
  g.save(); g.translate(260, 0); mare(g, opts.mode || "gallop", ph, true, opts.settle || 0); g.restore();
  // вожжи
  g.beginPath(); g.moveTo(-170 + hands[0], hands[1]); g.quadraticCurveTo(120, -150, 380, -238 + Math.sin(ph * TAU * 2) * 4); strokeC(g, "#3a2414", 4);
}
