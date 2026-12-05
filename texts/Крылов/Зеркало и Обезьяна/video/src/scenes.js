// ---------- Постановка: кто где стоит, позы и камера по времени ролика ----------
const MON_SPOT = [0.05, 1.45], BEAR_SPOT = [-1.75, 1.2];
const PEEK = [4.6, -2.3], HIDE = [3.45, -3.45];
const T_LAND = 1.1;                        // зеркало ударяется о траву
const T_WIPE1 = [EV.E14 + 0.15, EV.L15 + 0.25];   // шторка: полянка → деревня
const T_WIPE2 = [EV.E20 + 0.35, EV.E20 + 1.25];   // шторка: деревня → полянка
const T_FIN = EV.E20 + 1.45;               // финальные буквы
const inVillage = (t) => t >= (T_WIPE1[0] + T_WIPE1[1]) / 2 && t < (T_WIPE2[0] + T_WIPE2[1]) / 2;
const angTo = (a, b) => Math.atan2(b[0] - a[0], b[1] - a[1]);
const blinkAt = (t, ph = 0) => ((t + ph) % 3.1) < 0.12;
// прыжки по пути: n прыжков от p0 к p1 за [t0, t1]
function hopPath(t, t0, t1, p0, p1, n, hgt = 0.55) {
  const u = inv(t0, t1, t), k = Math.min(n - 1, Math.floor(u * n)), f = u * n - k;
  const a = easeIO((k + ease(f)) / n);
  return { x: lerp(p0[0], p1[0], a), z: lerp(p0[1], p1[1], a), lift: u > 0 && u < 1 ? hgt * 4 * f * (1 - f) : 0, air: u > 0 && u < 1 ? Math.sin(f * PI) : 0 };
}
// подскоки на месте: n раз за [t0, t1]
function bounce(t, t0, t1, n, hgt = 0.5) { const u = inv(t0, t1, t); if (u <= 0 || u >= 1) return 0; const f = (u * n) % 1; return hgt * 4 * f * (1 - f); }

// ---------- Мартышка ----------
function monkeyPose(t) {
  const p = { x: MON_SPOT[0], z: MON_SPOT[1], ry: PI, lift: 0, lean: 0, tilt: 0, legR: 0, legL: 0, armR: [0, 0.15], armL: [0, 0.15], head: [0, 0, 0], tail: wob(t, 0.7), face: "neutral" };
  const breathe = wob(t, 0.9) * 0.03;
  p.armR = [breathe + 0.2, 0.28]; p.armL = [-breathe - 0.2, 0.28];
  const turn = (a, b, t0, d = 0.3) => lerp(a, b, easeIO(inv(t0, t0 + d, t)));
  if (t < EV.L1 - 0.2) { // вступление: прячется за деревом, выглядывает после удара зеркала
    p.x = PEEK[0]; p.z = PEEK[1]; p.ry = -0.75;
    const peek = ease(inv(T_LAND + 0.2, T_LAND + 0.6, t));
    p.x = lerp(HIDE[0], PEEK[0], peek); p.z = lerp(HIDE[1], PEEK[1], peek); p.tilt = 0.25 * peek; p.head = [0, 0, 0.2 * peek];
    p.face = t > T_LAND + 0.3 ? "surprised" : "neutral";
    p.lift = bounce(t, EV.L1 - 1.0, EV.L1 - 0.4, 1, 0.25);
    return p;
  }
  const tA = EV.L1 - 0.2, tB = EV.L1 + 1.7;
  if (t < tB + 0.35) { // скачет к зеркалу
    const h = hopPath(t, tA, tB, PEEK, MON_SPOT, 4, 0.6);
    p.x = h.x; p.z = h.z; p.lift = h.lift;
    p.ry = t < tB ? angTo(PEEK, MON_SPOT) : turn(angTo(PEEK, MON_SPOT), -PI, tB, 0.3);
    p.legR = p.legL = -0.6 * h.air; p.armR = [-0.5 * h.air + 0.35, 0.45 + 0.9 * h.air]; p.armL = [-0.5 * h.air - 0.35, 0.45 + 0.9 * h.air];
    p.face = t > tB ? "surprised" : "laugh"; p.lean = 0.12 * h.air;
    return p;
  }
  p.face = "surprised"; p.lean = 0.08;
  if (t < EV.L3) { // толк ногой — не отводя глаз от зеркала
    const k = keys(t, [[EV.tolk - 0.2, 0], [EV.tolk + 0.05, 1], [EV.tolk + 0.45, 1], [EV.tolk + 0.75, 0]]);
    p.legLz = 1.05 * k; p.tilt = 0.22 * k; p.x = MON_SPOT[0] - 0.55 * keys(t, [[EV.tolk - 0.45, 0], [EV.tolk - 0.1, 1], [EV.tolk + 0.55, 1], [EV.tolk + 0.95, 0]]); p.face = k > 0.3 ? "proud" : "surprised";
    return p;
  }
  if (t < EV.L4 - 0.1) { // «Смотри-ка, кум»: голова к Мишке, лапа на зеркало
    const k = ease(inv(EV.L3 - 0.1, EV.L3 + 0.3, t));
    p.ry = lerp(PI, 5.28, k); p.head = [0, 0.15 * k, 0]; p.armR = [-0.35 * k, 0.15 + 1.35 * k]; p.face = "laugh"; p.lean = 0.05;
    p.lift = bounce(t, EV.kum, EV.kum + 0.35, 1, 0.12);
    return p;
  }
  if (t < EV.L5 - 0.05) { // «Что это там за рожа?» — кривится, отражение тоже
    p.ry = lerp(5.28, PI, ease(inv(EV.L4 - 0.15, EV.L4 + 0.25, t)));
    p.lean = 0.16; p.face = t < EV.rozha - 0.25 ? "surprised" : "grimace"; p.head = [0, 0, 0.12 * wob(t, 1.5)];
    p.armR = [-0.6, 0.35]; p.armL = [-0.6, 0.35];
    return p;
  }
  if (t < EV.L6 - 0.05) { // ужимки и прыжки
    const n = 4, b = bounce(t, EV.L5, EV.E5 + 0.15, n, 0.55);
    const ph = Math.floor(inv(EV.L5, EV.E5 + 0.15, t) * n);
    p.lift = b; p.face = ["grimace2", "tongue", "grimace", "laugh"][clamp(ph, 0, 3)];
    const air = b / 0.55;
    p.legR = p.legL = -0.7 * air; p.armR = [-0.3, 0.6 + 1.65 * air * (ph % 2 ? 1 : 0.6)]; p.armL = [-0.3 - 0.5 * air, 0.45 + 0.35 * air];
    p.head = [0, 0, 0.25 * (ph % 2 ? 1 : -1) * air]; p.tilt = 0.12 * (ph % 2 ? 1 : -1) * air;
    return p;
  }
  if (t < EV.L7 - 0.05) { // «удавилась бы с тоски» — театрально падает на спину, лапы кверху
    p.ry = turn(PI, 0.45, EV.L6 - 0.05, 0.35);
    const hand = ease(inv(EV.L6, EV.L6 + 0.3, t));
    p.armR = [-0.6 * hand, 0.3 + 2.0 * hand]; p.face = "sad"; p.head = [-0.25 * hand, 0, 0];
    const fall = easeIn(inv(EV.toski - 0.05, EV.toski + 0.45, t)), land = ease(inv(EV.toski + 0.4, EV.toski + 0.7, t));
    p.lean = -1.42 * fall; p.lift = -0.26 * fall;
    p.legR = -1.15 * land; p.legL = -1.35 * land; p.armL = [0, 0.28 + 1.0 * fall]; p.armR = [lerp(-0.6 * hand, 0, fall), lerp(0.3 + 2.0 * hand, 1.25, fall)];
    p.legR += 0.15 * wob(t, 3) * land; p.legL += 0.15 * wob(t, 3, 1.5) * land;
    return p;
  }
  if (t < EV.L8 - 0.05) { // вскакивает: нос кверху, «ни-ни»
    const up = easeOut(inv(EV.L7 - 0.05, EV.L7 + 0.3, t));
    p.ry = 0.45; p.lean = lerp(-1.42, 0, up); p.lift = lerp(-0.26, 0, up) + bounce(t, EV.L7 + 0.05, EV.L7 + 0.45, 1, 0.35);
    p.legR = lerp(-1.15, 0, up); p.legL = lerp(-1.35, 0, up);
    p.face = "proud"; p.head = [-0.32 * up, 0.38 * wob(t, 2.6) * ease(inv(EV.pohozha - 0.3, EV.pohozha, t)) * (1 - ease(inv(EV.E7 + 0.1, EV.E7 + 0.4, t))), 0];
    p.armR = [0.1, 0.55]; p.armL = [0.1, 0.55];
    return p;
  }
  const toBear = angTo(MON_SPOT, BEAR_SPOT);
  if (t < EV.L9 - 0.05) { // «А ведь, признайся» — шепчет Мишке
    p.ry = turn(0.45, -1.15, EV.L8 - 0.05, 0.35); p.lean = 0.22; p.face = "whisper";
    const wh = ease(inv(EV.L8, EV.L8 + 0.3, t)); p.armL = [-0.71 * wh, 0.28 + 2.07 * wh]; p.head = [0.1, 0, 0.15];
    return p;
  }
  if (t < EV.L11 - 0.05) { // кумушки: показывает вверх, потом считает
    p.ry = turn(-1.15, 0.6, EV.L9 - 0.05, 0.4); p.face = t < EV.L10 ? "laugh" : "count";
    const up = ease(inv(EV.L9, EV.L9 + 0.35, t));
    p.head = [-0.35 * up, 0, 0];
    if (t < EV.L10) { p.armR = [-0.3, 0.28 + 2.02 * up]; p.lift = bounce(t, EV.pyat, EV.pyat + 0.6, 2, 0.2); }
    else { const c = inv(EV.L10, EV.E10, t) * 6, k = ease(inv(EV.L10 - 0.1, EV.L10 + 0.25, t)); p.armR = [lerp(-0.3, -1.4 - 0.3 * Math.abs(Math.sin(c * PI)), k), lerp(2.3, 0.9, k)]; p.armL = [-1.2 * k, lerp(0.28, 0.45, k)]; p.lift = 0.08 * Math.abs(Math.sin(c * PI)); }
    return p;
  }
  if (t < EV.L12 - 0.05) { // слушает Мишку
    p.ry = turn(0.6, -1.15, EV.L11 - 0.05, 0.35); p.face = t > EV.schitat + 0.1 ? "surprised" : "neutral";
    return p;
  }
  const NEAR = [0.0, -0.25];
  if (t < EV.L14 - 0.05) { // «оборотиться» — нос к носу с отражением
    p.ry = turn(-1.15 + 2 * PI, PI, EV.luchshe - 0.1, 0.35);
    const h = hopPath(t, EV.sebya - 0.1, EV.sebya + 0.5, MON_SPOT, NEAR, 2, 0.3);
    p.x = h.x; p.z = h.z; p.lift = h.lift;
    p.lean = 0.25 * ease(inv(EV.oborot - 0.2, EV.oborot + 0.3, t)); p.face = t > EV.sebya ? "surprised" : "neutral";
    p.armR = [-0.5, 0.3]; p.armL = [-0.5, 0.3];
    if (t > EV.L13 - 0.1) { p.face = blinkAt(t) ? "proud" : "surprised"; }
    return p;
  }
  if (t < T_WIPE1[1]) { // «совет попусту пропал»: отмахнулась и снова кривляется
    p.x = NEAR[0]; p.z = NEAR[1];
    const look = ease(inv(EV.L14, EV.L14 + 0.3, t)) * (1 - ease(inv(EV.popustu - 0.15, EV.popustu + 0.15, t)));
    p.head = [0, 0.8 * look, 0]; p.face = look > 0.5 ? "proud" : "tongue";
    const wave = keys(t, [[EV.sovet - 0.1, 0], [EV.sovet + 0.1, 1], [EV.sovet + 0.3, 0.4], [EV.sovet + 0.45, 1], [EV.sovet + 0.7, 0]]);
    p.armL = [-1.2 * wave, 0.4 + 0.9 * wave];
    const b = bounce(t, EV.popustu + 0.1, EV.E14 + 0.8, 3, 0.4); p.lift = b; p.legR = p.legL = -0.6 * b / 0.4;
    if (t > EV.popustu) { p.face = ["tongue", "grimace2", "grimace"][Math.floor(inv(EV.popustu, EV.E14 + 0.8, t) * 3) % 3]; p.armR = [-0.3, 0.5 + 1.8 * b / 0.4]; }
    return p;
  }
  // финал: всё так же кривляется у зеркала
  p.x = 0.75; p.z = 0.9;
  const b = bounce(t, T_FIN - 0.6, TOTAL, 9, 0.42);
  const ph = Math.floor(inv(T_FIN - 0.6, TOTAL, t) * 9);
  p.lift = b; p.legR = p.legL = -0.6 * b / 0.42; p.face = ["tongue", "grimace2", "grimace", "laugh"][ph % 4];
  p.armR = [-0.3, 0.6 + 1.6 * (b / 0.42) * (ph % 2 ? 1 : 0.4)]; p.armL = [-0.3, 0.6 + 1.6 * (b / 0.42) * (ph % 2 ? 0.4 : 1)];
  if (t > TOTAL - 2.6) { const s = ease(inv(TOTAL - 2.6, TOTAL - 2.3, t)); p.lift *= 1 - s; p.legR *= 1 - s; p.legL *= 1 - s; p.face = "tongue"; p.armR = [-0.3, lerp(p.armR[1], 2.2, s)]; p.armL = [-0.3, lerp(p.armL[1], 0.5, s)]; }
  return p;
}
// ---------- Мишка ----------
function bearPose(t) {
  const p = { x: BEAR_SPOT[0], z: BEAR_SPOT[1], ry: 1.2, lean: 0, armR: [0, 0.1], armL: [0, 0.1], head: [0, 0, 0], face: blinkAt(t, 1.3) ? "wise" : "neutral" };
  const br = wob(t, 0.7) * 0.025; p.armR = [br + 0.3, 0.3]; p.armL = [-br - 0.3, 0.3]; p.head = [br, 0, 0];
  const turn = (a, b, t0, d = 0.4) => lerp(a, b, easeIO(inv(t0, t0 + d, t)));
  if (t < EV.L2) return p;
  if (t < EV.L3 - 0.1) { // получил «толк»
    const j = keys(t, [[EV.tolk, 0], [EV.tolk + 0.12, 1], [EV.tolk + 0.5, 0]]);
    p.lift = 0.12 * j; p.face = t > EV.tolk + 0.05 ? "surprised" : p.face; p.head = [0, 0.4 * ease(inv(EV.tolk + 0.1, EV.tolk + 0.4, t)), 0.1 * j];
    p.armR = [-0.3 * j, 0.5 * j]; p.armL = [-0.3 * j, 0.5 * j];
    return p;
  }
  if (t < EV.L8 - 0.1) { // смотрит в зеркало, скептически
    p.ry = turn(1.2, 2.25, EV.L4 - 0.1, 0.5); p.lean = 0.14 * ease(inv(EV.L4 - 0.1, EV.L4 + 0.4, t)); p.face = blinkAt(t, 0.4) ? "wise" : "skeptic";
    if (t > EV.L6 && t < EV.L7 + 0.7) { p.head = [0, -0.5 * ease(inv(EV.toski, EV.toski + 0.4, t)) * (1 - ease(inv(EV.L7 + 0.2, EV.L7 + 0.65, t))), 0]; p.face = "surprised"; }
    return p;
  }
  if (t < EV.L9 - 0.05) { p.ry = turn(2.25, 1.0, EV.L8 - 0.1, 0.4); p.lean = 0.1; p.head = [0.1, 0, -0.18]; p.face = "skeptic"; return p; }
  if (t < EV.L11 - 0.1) { p.ry = turn(1.0, 1.3, EV.L9 - 0.1, 0.4); p.head = [-0.4 * ease(inv(EV.L9, EV.L9 + 0.4, t)), 0, 0]; p.face = t > EV.paltsam ? "tired" : "skeptic"; return p; }
  if (t < EV.L13 - 0.05) { // «Чем кумушек считать…» — лапа вверх, потом на зеркало
    p.face = "wise";
    if (t < EV.L12 - 0.05) { p.ry = turn(1.3, 0.75, EV.L11 - 0.2, 0.35); const u = sprS(t, EV.L11 - 0.05, 0.6); p.armR = [-1.6 * u, 0.3 + 0.7 * u]; p.head = [-0.1, 0.3, 0]; }
    else { p.ry = turn(0.75, 2.3, EV.L12 - 0.05, 0.4); const dn = 1 - ease(inv(EV.L12 - 0.05, EV.L12 + 0.35, t)); p.armR = [-1.6 * dn, 0.3 + 0.7 * dn]; p.armL = [-1.5 * ease(inv(EV.L12 - 0.05, EV.L12 + 0.35, t)), 0.3 - 0.2 * ease(inv(EV.L12 - 0.05, EV.L12 + 0.35, t))]; p.lean = 0.08; }
    return p;
  }
  if (t < EV.L14) { // кивает
    p.ry = turn(2.3, 0.75, EV.L13 - 0.15, 0.4); p.face = "wise"; p.head = [0.22 * Math.max(0, Math.sin(inv(EV.L13, EV.E13 + 0.2, t) * TAU * 2)), 0.2, 0];
    p.armR = [-0.55, 0.32]; p.armL = [-0.55, 0.32];
    return p;
  }
  if (t < T_WIPE1[1]) { // совет пропал — чешет затылок
    p.ry = turn(0.75, 1.1, EV.L14, 0.4); const s = ease(inv(EV.popustu, EV.popustu + 0.4, t));
    p.face = s > 0.3 ? "tired" : "wise"; p.armR = [-0.15 * s, 0.3 + 2.68 * s + 0.05 * wob(t, 3) * s]; p.head = [0.12 * s, 0, 0.22 * s + 0.05 * wob(t, 2) * s];
    return p;
  }
  // финал: разводит лапами
  p.ry = 1.05; const s = ease(inv(T_FIN - 0.4, T_FIN + 0.2, t));
  p.armR = [-0.35 * s, 0.1 + 0.95 * s]; p.armL = [-0.35 * s, 0.1 + 0.95 * s]; p.head = [0, 0, 0.18 * s]; p.face = "tired";
  return p;
}
// ---------- Деревня ----------
const KLIM = [4.2, -2.75], READER = [2.45, -0.95], PETR = [6.6, -2.3], TABLE = [4.2, -1.95];
const BOARD = [-3.5, -4.6], VS = [[-4.9, -2.6], [-3.4, -2.2], [-1.9, -2.6]];
function peoplePoses(t) {
  const P = [];
  // у доски «САТИРА»: смотрят, потом показывают друг на друга
  const pointAt = (i, j, t0) => {
    const me = VS[i], to = VS[j];
    const u = ease(inv(t0, t0 + 0.35, t));
    const ry = lerp(PI, angTo(me, to), u);
    return { x: me[0], z: me[1], ry, armR: [-1.5 * u, 0.1], armL: [0.35, 0.3], head: [0, 0, 0], face: u > 0.5 ? "gossip" : "neutral", c: PEOPLE[["v1", "v2", "v3"][i]], legR: 0, legL: 0, lift: bounce(t, t0 + 0.4, t0 + 0.9, 1, 0.12) };
  };
  if (t < EV.L17) { P.push(pointAt(0, 1, EV.uznavat), pointAt(1, 2, EV.uznavat + 0.25), pointAt(2, 0, EV.uznavat + 0.5)); }
  else {
    // сплетники под окном перешёптываются
    P.push({ x: 7.7, z: -3.3, ry: angTo([7.7, -3.3], [8.6, -2.5]), armR: [-0.4, 0.25], armL: [-0.71, 2.3], head: [0.1, 0, 0.15], face: "gossip", c: PEOPLE.v1 });
    P.push({ x: 8.6, z: -2.5, ry: angTo([8.6, -2.5], [7.7, -3.3]), armR: [0.25, 0.25], armL: [-0.25, 0.25], head: [0, 0, -0.1], face: "gossip", c: PEOPLE.v2 });
  }
  // Климыч за столом
  const k = { x: KLIM[0], z: KLIM[1], ry: 0, armR: [-0.9, 0.15], armL: [-0.9, 0.15], head: [0, 0, 0], face: blinkAt(t) ? "klimSmug" : "klim", c: PEOPLE.klim };
  const grab = ease(inv(EV.nechist - 0.25, EV.nechist + 0.1, t)), hide = ease(inv(EV.nechist + 0.15, EV.nechist + 0.5, t));
  if (t > EV.klimych - 0.3) { k.armR = [lerp(-0.9, -1.25, grab), lerp(0.15, -0.35, grab)]; }
  if (hide > 0) { k.armR = [lerp(-1.25, 0.55, hide), lerp(-0.35, 0.5, hide)]; } // мешочек за спину
  if (t > EV.L19 - 0.1) { k.face = "klimSmug"; k.head = [0, -0.35, 0]; }
  if (t > EV.ukradkoyu - 0.1) { k.face = "klimSide"; k.head = [0, 0.15, 0]; }
  if (t > EV.kivaet - 0.05) { const nod = Math.max(0, Math.sin(inv(EV.kivaet, EV.kivaet + 0.9, t) * TAU * 1.5)); k.head = [0.3 * nod, 0.55, 0.1]; k.face = "klimSide"; }
  if (t > EV.petra + 0.6) { k.face = "klimSmug"; k.head = [0, 0.2, 0]; }
  P.push(k);
  // чтец со свитком
  const rd = { x: READER[0], z: READER[1], ry: 1.2, armR: [-1.2, 0.32], armL: [-1.2, 0.32], head: [0, 0.9, 0], face: "reader", c: PEOPLE.reader, scroll: true };
  if (t < EV.L19 - 0.4) { rd.ry = angTo(READER, KLIM); rd.head = [0, 0, 0]; rd.armR = [0, 0.2]; rd.armL = [0, 0.2]; rd.scroll = false; rd.face = "neutral"; }
  P.push(rd);
  // Пётр
  const pe = { x: PETR[0], z: PETR[1], ry: angTo(PETR, TABLE), armR: [0.25, 0.25], armL: [-0.25, 0.25], head: [0, 0, 0], face: "neutral", c: PEOPLE.petr };
  if (t > EV.petra - 0.2) { pe.ry = lerp(pe.ry, -0.25, ease(inv(EV.petra - 0.2, EV.petra + 0.2, t))); pe.face = "puzzled"; pe.armR = [-0.9, 0.6]; pe.head = [0, 0, 0.2]; }
  P.push(pe);
  return P;
}
// ---------- Камера ----------
const CAMKEYS = (() => {
  const C = (t, eye, tgt, f = 1150) => [t, [...eye, ...tgt, f]];
  const wide = [[6.6, 4.1, 9.6], [-0.8, 2.1, -0.7]];
  return {
    clear: [
      C(0, [15, 9, 19], [0, 4.2, -2], 1050), C(T_LAND, [10.5, 6, 13.5], [0, 2.2, -1.2], 1100), C(EV.L1 - 0.3, wide[0], wide[1]),
      C(EV.L1 + 0.4, wide[0], wide[1]), C(EV.E1, [2.7, 2.6, 5.8], [-0.3, 2.0, -1.5], 1200),
      C(EV.L2 - 0.15, [2.7, 2.6, 5.8], [-0.3, 2.0, -1.5], 1200), C(EV.L2 + 0.25, [-0.2, 1.8, 6.6], [-1.15, 1.5, 0.9], 1150),
      C(EV.L3 - 0.1, [-0.2, 1.8, 6.6], [-1.15, 1.5, 0.9], 1150), C(EV.L3 + 0.4, [0.3, 2.3, 6.5], [-1.1, 1.8, 0.2], 1150),
      C(EV.L4 - 0.2, [0.4, 2.3, 6.3], [-1.1, 1.8, 0.2], 1150), C(EV.L4 + 0.35, [2.9, 2.1, 3.6], [-0.25, 1.85, -1.5], 1250),
      C(EV.L5 - 0.1, [3.0, 2.1, 3.7], [-0.25, 1.85, -1.5], 1250),
      C(EV.L5 + 0.3, [MON_SPOT[0] + 5.0 * Math.sin(1.2), 2.3, MON_SPOT[1] + 5.0 * Math.cos(1.2)], [-0.4, 1.6, -0.7], 1100),
      C(EV.E5 + 0.2, [MON_SPOT[0] + 5.2 * Math.sin(0.65), 2.5, MON_SPOT[1] + 5.2 * Math.cos(0.65)], [-0.4, 1.7, -0.7], 1100),
      C(EV.L6 + 0.2, [1.4, 2.4, 6.4], [-0.4, 1.1, 0.6], 1150), C(EV.E6 + 0.3, [1.6, 2.2, 6.0], [-0.4, 0.9, 0.7], 1150),
      C(EV.L7 + 0.2, [1.1, 2.1, 5.8], [-0.5, 1.5, 1.0], 1150), C(EV.E7, [0.9, 2.1, 5.6], [-0.6, 1.6, 1.0], 1150),
      C(EV.L8 + 0.3, [-1.05, 2.1, 5.5], [-1.15, 1.8, 1.3], 1150), C(EV.E8, [-1.1, 2.1, 5.3], [-1.15, 1.8, 1.3], 1150),
      C(EV.L9 + 0.5, [1.8, 3.0, 9.0], [-0.9, 2.95, 0.4], 1100), C(EV.E10, [0.9, 3.1, 8.6], [-0.9, 3.0, 0.4], 1100),
      C(EV.L11 + 0.3, [0.3, 1.15, 5.6], [-1.6, 2.5, 1.2], 1150), C(EV.E11, [0.2, 1.1, 5.4], [-1.6, 2.5, 1.2], 1150),
      C(EV.L12 + 0.2, [1.6, 2.6, 6.4], [-1.0, 2.0, 0.2], 1100), C(EV.sebya + 0.5, [3.9, 1.95, 1.0], [0.0, 1.75, -1.3], 1250),
      C(EV.E12 + 0.1, [3.9, 1.95, 1.0], [0.0, 1.75, -1.3], 1250), C(EV.L13 + 0.3, [0.4, 2.4, 6.0], [-1.85, 2.2, 1.2], 1150),
      C(EV.E13, [0.5, 2.4, 5.8], [-1.85, 2.2, 1.2], 1150), C(EV.L14 + 0.35, [5.8, 3.8, 9.2], [-0.8, 2.5, -0.3], 1150),
      C(EV.E14 + 0.1, [6.0, 3.9, 9.4], [-0.8, 2.5, -0.3], 1150), C(T_WIPE1[1], [6, 16, 12], [0, 0, -2], 1100),
      C(T_WIPE2[0], [6, 16, 12], [0, 0, -2], 1100), C(T_WIPE2[1] - 0.2, [7.6, 4.6, 11.0], [-0.6, 2.3, -0.6], 1100),
      C(T_FIN + 0.8, [5.6, 3.7, 8.4], [-0.7, 2.1, -0.6], 1150), C(TOTAL, [5.3, 3.6, 8.0], [-0.7, 2.1, -0.6], 1150),
    ],
    vil: [
      C(T_WIPE1[0], [-16, 17, 21], [0, 0, -3], 1000), C(EV.L15 + 0.2, [-15, 15, 19], [0, 0, -3], 1000), C(EV.E15 + 0.1, [-8, 9.5, 13], [-1, 0.5, -3], 1050),
      C(EV.L16 + 0.35, [-2.0, 2.7, 4.8], [-3.4, 1.9, -3.6], 1150), C(EV.E16 + 0.1, [-2.3, 2.6, 4.4], [-3.4, 1.9, -3.6], 1150),
      C(EV.L17 + 0.45, [6.8, 3.7, 5.8], [4.0, 2.6, -3.8], 1100), C(EV.E17 + 0.1, [6.6, 3.6, 5.4], [4.0, 2.5, -3.8], 1100),
      C(EV.L18 + 0.35, [5.4, 2.8, 3.7], [4.2, 1.5, -2.1], 1150), C(EV.E18, [5.2, 2.7, 3.4], [4.2, 1.5, -2.1], 1150),
      C(EV.L19 + 0.3, [5.4, 2.5, 1.9], [3.2, 1.6, -1.5], 1150), C(EV.E19, [5.2, 2.5, 1.7], [3.2, 1.6, -1.5], 1150),
      C(EV.ukradkoyu, [4.5, 2.35, 1.7], [4.2, 2.1, -2.6], 1300), C(EV.kivaet + 0.1, [4.5, 2.35, 1.7], [4.2, 2.1, -2.6], 1300),
      C(EV.kivaet + 0.45, [5.3, 2.4, 1.9], [6.6, 1.95, -2.3], 1250), C(EV.petra + 0.7, [5.3, 2.4, 1.9], [6.6, 1.95, -2.3], 1250),
      C(Math.max(EV.E20 + 0.1, EV.petra + 0.9), [5.4, 3.0, 4.8], [5.2, 1.7, -1.8], 1100), C(T_WIPE2[1], [5, 15, 9], [4, 0, -3], 1100),
    ],
  };
})();
function shake(t) { let s = 0; s += 0.12 * Math.exp(-(t - T_LAND) * 8) * (t > T_LAND ? 1 : 0); s += 0.05 * Math.exp(-(t - EV.tolk - 0.05) * 9) * (t > EV.tolk + 0.05 ? 1 : 0); return s; }
function cameraAt(t) {
  const v = keys(t, inVillage(t) ? CAMKEYS.vil : CAMKEYS.clear);
  const s = shake(t), sx = s * Math.sin(t * 90), sy = s * Math.cos(t * 77);
  setCam([v[0] + sx, v[1] + sy, v[2]], [v[3], v[4], v[5]], v[6]);
}
// ---------- Пыль и осколки: кубики по баллистике ----------
function burst(L, t, t0, c, n, cols, seed, spd = 3, size = 0.16, life = 1.0) {
  const u = t - t0; if (u < 0 || u > life) return;
  for (let i = 0; i < n; i++) {
    const a = hash(seed + i * 1.7) * TAU, up = 0.6 + hash(seed + i * 2.3) * 1.2, sp = spd * (0.5 + hash(seed + i * 3.1));
    const x = c[0] + Math.cos(a) * sp * u, z = c[2] + Math.sin(a) * sp * u, y = Math.max(size / 2, c[1] + up * 3 * u - 9.8 * u * u * 0.5);
    const s = size * (1 - u / life);
    if (s > 0.02) box(L, MT(x, y, z), [0, 0, 0], [s, s, s], cols[i % cols.length], { n: 1, cols: {} });
  }
}
// ---------- Сборка кадра ----------
const GOSSIPS = [["grimace", "#ff5a8a", "#a0623a"], ["tongue", "#5ab4ff", "#7a4a2a"], ["grimace2", "#ffd23f", "#8f5730"], ["laugh", "#7ad85a", "#9a6a40"], ["surprised", "#c77dff", "#6d4427"], ["proud", "#ff8a3d", "#8a5a36"]];
function gossipObjs(t) {
  const out = [];
  if (t < EV.L9 - 0.1 || t > EV.schitat + 1.2) return out;
  GOSSIPS.forEach(([face, bow, fur], i) => {
    const ti = lerp(EV.kumushek, EV.pyat + 0.3, i / 5), x = -3.4 + i * 1.25, y = 4.75, z = 0.2;
    const pop = spr(t, ti, 0.7);
    const cnt = inv(EV.L10, EV.E10, t) * 6, bump = t > EV.L10 && cnt > i && cnt < i + 1 ? Math.sin((cnt - i) * PI) : 0;
    const gone = t > EV.schitat;
    const L = [];
    if (!gone && pop > 0.01) gossipHead(L, chain(MT(x, y + 0.25 * bump + (1 - pop) * -1.5, z), MY_(0.3 + 0.15 * wob(t, 0.8, i)), MS(Math.max(0.01, pop) * 0.95)), face, bow, fur);
    if (gone) burst(L, t, EV.schitat + i * 0.04, [x, y, z], 10, [fur, bow, MSK], i * 11, 2.2, 0.2, 1.1);
    out.push(OBJ(L, [x, y, z]));
  });
  return out;
}
function clearingObjs(t) {
  const objs = [];
  objs.push(...CLEAR_TREES);
  const mp = monkeyPose(t), bp = bearPose(t);
  const monB = monkeyBoxes(mp), bearB = bearBoxes(bp);
  // зеркало падает с неба
  const dropY = t < T_LAND ? 9 * (1 - easeIn(inv(0.15, T_LAND, t))) : 0.35 * hop(t, T_LAND, 0.35);
  const refl = () => {
    const R = MREF(ZM);
    return [OBJ(monkeyBoxes(mp, R), ap(R, [mp.x, 1.2, mp.z])), OBJ(bearBoxes(bp, R), ap(R, [bp.x, 1.3, bp.z]))];
  };
  objs.push(mirrorObj(dropY, refl));
  objs.push(OBJ(monB, [mp.x, 1.0 + (mp.lift || 0), mp.z]));
  objs.push(OBJ(bearB, [bp.x, 1.3, bp.z]));
  const dust = []; burst(dust, t, T_LAND, [0, 0.1, ZM + 0.4], 18, ["#8a5a2e", "#6cc04a", "#c9ab74"], 3, 3.2, 0.22, 0.9);
  burst(dust, t, EV.tolk + 0.05, [BEAR_SPOT[0] + 0.5, 0.5, BEAR_SPOT[1] + 0.2], 7, ["#ffffff", "#e9e9e9"], 7, 1.6, 0.12, 0.6);
  if (dust.length) objs.push(OBJ(dust, [0, 0.5, ZM + 1]));
  objs.push(...gossipObjs(t));
  return { objs, mp, bp };
}
function villageObjs(t) {
  const objs = [VIL_STATIC.houses, VIL_STATIC.trees, VIL_STATIC.fences, VIL_STATIC.board, VIL_STATIC.table].flat();
  // вывеска «ВЧЕРА» на доме Климыча
  const sv = spr(t, EV.vchera - 0.1, 0.7);
  if (sv > 0.01) { const L = []; box(L, chain(MT(4.0, 3.55, -4.42), MS(Math.max(0.01, sv))), [0, 0, 0], [2.0, 0.7, 0.12], "#2b1b3e", { n: 1, img: { f: SIGNS.vchera } }); objs.push(OBJ(L, [4.0, 3.55, -4.3])); }
  for (const p of peoplePoses(t)) {
    const L = humanBoxes(p);
    if (p.scroll) { const M = chain(MT(p.x, 0, p.z), MY_(p.ry), MT(0, 1.32, 0.86)); box(L, M, [0, 0, 0], [0.95, 0.42, 0.05], "#fbf3dc", { n: 1, img: { f: SIGNS.vzyatki } }); box(L, M, [-0.5, 0, 0], [0.09, 0.5, 0.09], "#c9a66b", { n: 1 }); box(L, M, [0.5, 0, 0], [0.09, 0.5, 0.09], "#c9a66b", { n: 1 }); }
    objs.push(OBJ(L, [p.x, 1.1, p.z]));
  }
  // мешочек с монетами: ползёт по столу к Климычу, он берёт его рукой и уносит за спину
  const bagU = ease(inv(EV.L18 - 0.2, EV.klimych + 0.4, t));
  if (t > EV.L18 - 0.6) {
    const k = peoplePoses(t).find((q) => q.c === PEOPLE.klim);
    const a = k.armR, hand = ap(chain(MT(k.x, 0, k.z), MY_(k.ry), MT(-0.41, 1.5, 0), MZ_(-(a[1] || 0)), MX_(a[0] || 0)), [0, -0.78, 0]);
    const onTable = [lerp(2.6, 3.75, bagU), 0.89, lerp(-1.75, -2.2, bagU)];
    const take = ease(inv(EV.nechist - 0.05, EV.nechist + 0.12, t));
    const pos = [lerp(onTable[0], hand[0], take), lerp(onTable[1], hand[1] - 0.2, take), lerp(onTable[2], hand[2], take)];
    const L = []; bagBoxes(L, chain(MT(pos[0], pos[1], pos[2]), MS(lerp(1, 0.85, take)))); objs.push(OBJ(L, [pos[0], pos[1] + 0.2, pos[2] + (take > 0.5 ? -0.3 : 0.1)]));
  }
  return objs;
}
let VIL_STATIC = null;
function initVillage() {
  VIL_STATIC = {
    houses: [houseObj(4.0, -6.0, 4.6, 3.0, 2.9, "#c0392b"), houseObj(-9.5, -8.5, 4.0, 3.0, 2.6, "#2f6fc0"), houseObj(10.5, -8.0, 4.2, 3.2, 2.7, "#3e9a4a"), houseObj(-11, 4.5, 3.6, 3.0, 2.5, "#d4b13a", "f", 1.57), houseObj(12, 3.5, 3.6, 3.0, 2.6, "#8e5bb5", "f", -1.57)],
    trees: [[-6.5, -11, 4, 0], [0.5, -11.5, 5, 1], [7.5, -12, 4, 0], [-14, -3, 4, 1], [14.5, -3.5, 5, 0], [-11, 7, 3, 1], [8, 6.5, 4, 0]].map((a) => treeObj(...a)),
    fences: [fenceObj(-14, -7, -5.5), fenceObj(7, 14, -5.0)],
    board: [boardObj(BOARD[0], BOARD[1])],
    table: [tableObj(TABLE[0], TABLE[1])],
  };
}
