// ---------- Сценарий по времени: доски, камера, Зима, Татьяна, сороки ----------
const E = EV;
// границы досок (середины переходов-полос)
const CUT = {
  world1: E.L1 - 0.3,              // заставка → осенняя усадьба
  room: E.prosn - 0.12,            // ночь → комната Татьяны
  world2: E.L7 - 0.1,              // комната → утренний двор
  win: E.L9 - 0.12,                // двор → окно с узорами
  world3: E.L10 - 0.1,             // окно → аллея и горы
};
const PAUSE3 = E.L4 - E.E3;        // долгая пауза после «природа»
const T3 = E.E3 + 0.15;            // листок «3 января» прилетает
const TJUMP = E.L4 - 0.2;          // Зима вскакивает
// путь Зимы ночью: бег по земле, прыжок на крышу, бег по коньку, прыжок через луну
const NR = {
  run0: E.sneg + 0.1, run1: E.yanvare - 0.25, up1: E.yanvare + 0.15, ridge1: E.trete - 0.15, land: E.noch + 0.3,
  x0: 650, x1: 975, rx0: 1112, rx1: 1888, lx: 2190,
};
// путь Зимы утром: куртины → крыша флигеля → крыша амбара → вдоль забора
const MR = { k0: E.kurtiny - 0.35, k1: E.kurtiny + 0.35, j1: E.krovli - 0.22, j2: E.krovli + 0.12, r2: E.krovli + 0.42, r3: E.zabor - 0.15 };
function arc(a, b, h, u) { return [lerp(a[0], b[0], u), lerp(a[1], b[1], u) - Math.sin(u * Math.PI) * h]; }
// ---------- состояние Зимы в мире (или null) ----------
// behind: "fence" | "drift" — Зима за забором или за сугробом (они рисуются поверх неё)
const SHH_HAND = [22, -12]; // кисть у губ в присяде (палец вертикально на губах)
function winterState(t) {
  const base = { s: 1.0, dir: 1, t, icicle: 1 };
  // ночь
  if (t < CUT.room + 0.3) {
    if (t < TJUMP) {
      const st = { ...base, mode: "sit", x: STUMP.x + 6, y: GY, icicle: 0, hand: [32, 18], hand2: [24, 30] };
      const tp = inv(E.zhdala1 - 0.05, E.zhdala1 + 0.8, t);
      if (tp > 0 && tp < 1) st.tap = Math.abs(Math.sin(tp * Math.PI * 3));
      if (t > E.zhdala2 - 0.1 && t < T3) { st.hand = [12, -36]; st.look = 0.22 * ease(inv(E.zhdala2 - 0.1, E.zhdala2 + 0.3, t)); st.eyes = t > E.zhdala2 + 0.2 ? "closed" : "open"; st.mouth = "o"; }
      if (t >= T3) { const k = easeIO(inv(T3 - 0.05, T3 + 0.25, t)); st.hand = [lerp(12, 40, k), lerp(-36, -14, k)]; st.hand2 = [34, -8]; st.bothK = k; st.mouth = t > T3 + 0.45 ? "o" : "smile"; st.look = lerp(0.22, -0.08, k); st.eyes = k < 0.5 ? "closed" : "open"; }
      st.blink = Math.sin(t * 2.1) > 0.985;
      return st;
    }
    // вскакивает: присед на миг, потом стоит
    if (t < TJUMP + 0.22) { const k = easeIO(inv(TJUMP, TJUMP + 0.22, t)); return { ...base, mode: "crouch", x: STUMP.x + 12, y: GY, lean: 0.25, hand: [lerp(40, 34, k), lerp(-14, -30, k)], hand2: [34, -8], bothK: 1 - k, icicle: 0, mouth: "o" }; }
    if (t < NR.run0) return { ...base, mode: "stand", x: STUMP.x + 18, y: GY, flare: ease(inv(E.sneg - 0.1, E.sneg + 0.2, t)), hand: [34, -40], icA: -1.3, mouth: "o", icicle: t > TJUMP + 0.3 ? 1 : 0 };
    if (t < NR.run1) { const u = inv(NR.run0, NR.run1, t), x = lerp(NR.x0, NR.x1, u); return { ...base, mode: "run", x, y: GY, ph: x / 150, flare: 1, lean: 0.28, hand: [44, 34], icA: 0.95, hand2: [30, 12] }; }
    if (t < NR.up1) { const u = easeIO(inv(NR.run1, NR.up1, t)), [x, y] = arc([NR.x1, GY], [NR.rx0, 352], 110, u); return { ...base, mode: "jump", x, y, flare: 0.8, hand: [40, -30], hand2: [30, -24], icA: -1.2 }; }
    if (t < NR.ridge1) { const u = inv(NR.up1, NR.ridge1, t), x = lerp(NR.rx0, NR.rx1, u); return { ...base, mode: "run", x, y: 352, ph: x / 150, flare: 1, lean: 0.3, hand: [44, 40], icA: 1.1, hand2: [30, 10] }; }
    if (t < NR.land) { const u = inv(NR.ridge1, NR.land, t), [x, y] = arc([NR.rx1, 352], [NR.lx, GY], 230, u); return { ...base, mode: "jump", x, y, flare: 1, hand: [40, -40], hand2: [36, -30], icA: -1.4, sil: 1 }; }
    { const k = easeOut(inv(NR.land, NR.land + 0.25, t)); return { ...base, mode: "crouch", x: NR.lx, y: GY, hand: [lerp(40, 34, k), lerp(-40, 8, k)], icA: lerp(-1.4, 0.7, k), lean: 0.3, dir: 1, icicle: 1 }; }
  }
  // утро: куртины, кровли, забор
  if (t > CUT.world2 && t < CUT.win + 0.3) {
    const { k0, k1, j1, j2, r2, r3 } = MR;
    if (t < k0 - 0.45) return null;
    // спрыгивает сверху, из-за края кадра
    if (t < k0) { const u = easeIn(inv(k0 - 0.45, k0, t)); return { ...base, mode: "jump", x: lerp(1960, 2060, u), y: lerp(-320, GY, u), flare: 1, hand: [40, -40], hand2: [30, -30], icA: -1.3 }; }
    if (t < k1) { const u = inv(k0, k1, t), x = lerp(2060, 2440, u); return { ...base, mode: "run", x, y: GY, ph: x / 150, flare: 1, lean: 0.32, hand: [46, 44], icA: 1.15, hand2: [30, 12] }; }
    if (t < j1) { const u = easeIO(inv(k1, j1, t)), [x, y] = arc([2440, GY], [2630, 516], 120, u); return { ...base, mode: "jump", x, y, flare: 0.9, hand: [40, -34], hand2: [30, -26], icA: -1.2 }; }
    if (t < j2) { const u = easeIO(inv(j1, j2, t)), [x, y] = arc([2630, 516], [2920, 562], 90, u); return { ...base, mode: "jump", x, y, flare: 1, hand: [44, 40], icA: 1.0, hand2: [34, -20] }; }
    if (t < r2) { const u = inv(j2, r2, t), x = lerp(2920, 3036, u), y = lerp(562, 640, u); return { ...base, mode: "crouch", x, y, lean: 0.2, flare: 1, hand: [44, 30], icA: 0.8, hand2: [34, 14] }; }
    if (t < r3) { const u = easeIO(inv(r2, r3, t)), [x, y] = arc([3036, 640], [3080, GY], 40, u); return { ...base, mode: "jump", x, y, flare: 0.7, hand: [40, -20], hand2: [30, -20], icA: -1.0, behind: u > 0.6 ? "fence" : null }; }
    // бежит ЗА забором (штакетник поверх неё), шапки снега вспыхивают следом
    const f1 = E.zabor + 0.5;
    if (t < f1) { const u = inv(MR.r3, f1, t), x = lerp(3080, 3410, u); return { ...base, mode: "run", x, y: GY, ph: x / 150, flare: 1, lean: 0.3, hand: [40, -22], icA: -0.6, hand2: [30, 12], behind: "fence" }; }
    // пригнулась за штакетником: над забором только капюшон и глаза
    return { ...base, mode: "crouch", x: 3410, y: GY, dir: -1, hand: [36, 10], hand2: [40, 18], lean: 0.85, icicle: 0, eyes: Math.sin(t * 3) > 0.9 ? "closed" : "open", behind: "fence", flare: 0.2 };
  }
  // аллея, сороки, горы, финал
  if (t > CUT.world3 - 0.3) {
    const d0 = E.L11 - 0.7, d1 = E.L11 - 0.25, out0 = E.L12 - 0.35, out1 = E.L12 + 0.1;
    if (t < d0) return null;
    // падает с кроны липы за сугроб
    if (t < d1) { const u = easeIn(inv(d0, d1, t)); return { ...base, mode: "jump", x: lerp(4300, DRIFT.x, u), y: lerp(-260, GY, u), dir: -1, flare: 1, icicle: 0, hand: [30, -40], hand2: [26, -30] }; }
    if (t < out0) {
      // сидит за сугробом; сорока тянет за капюшон; «тсс» — палец на губах
      const sh = t > E.veselykh - 0.1, pull = t < E.veselykh - 0.1 && t > E.L11 + 0.05 ? 0.6 + 0.4 * Math.sin(t * 10) : 0;
      return { ...base, mode: "crouch", x: DRIFT.x, y: GY, dir: -1, icicle: 0, lean: 0.35, behind: "drift", pull,
        hand: sh ? SHH_HAND : [30, 4], pose1: sh ? "point" : "fist", hand2: [34, 14], mouth: sh ? "shh" : pull > 0 ? "o" : "smile",
        eyes: sh && t > E.veselykh + 0.45 && t < E.veselykh + 0.9 ? "wink" : "open", look: pull ? -0.12 : 0 };
    }
    // выпрыгивает из-за сугроба к рулону ковра
    if (t < out1) { const u = easeIO(inv(out0, out1, t)), [x, y] = arc([DRIFT.x, GY + 70], [CARPET0 - 124, hillTop(CARPET0 - 124)], 120, u); return { ...base, mode: "jump", x, y, dir: -1, flare: 0.8, icicle: 0, hand: [36, -30], hand2: [30, -24], behind: u < 0.3 ? "drift" : null }; }
    if (t < E.E13 + 0.2) {
      const cx = carpetX(t), dH = Math.max(0, hillTop(cx) - hillTop(cx - 124)), x = cx - 124 + dH * 0.9, y = hillTop(x), lean = 0.8, cy = hillTop(cx) - ROLL_R + 8;
      const shx = 8 * Math.cos(lean) + 92 * Math.sin(lean), shy = -104 + 8 * Math.sin(lean) - 92 * Math.cos(lean);
      const h1 = [cx - ROLL_R * 0.92 - x - shx, cy - ROLL_R * 0.38 - y - shy], h2 = [cx - ROLL_R * 0.99 - x - shx + 4, cy - ROLL_R * 0.08 - y - shy];
      return { ...base, mode: "push", x, y, ph: x / 110, lean, hand: h1, hand2: h2, both: true, icicle: 0, flare: 0.6 };
    }
    const top = TOPX, vt = E.belo + 0.1;
    if (t < vt) {
      const u = easeIO(inv(E.E13 + 0.2, E.L14 + 0.1, t)), x = lerp(carpetX(E.E13 + 0.2) - 124, top, u), at = u >= 1;
      const wave = at ? Math.sin(t * 13) * 24 : 0;
      return { ...base, mode: at ? "stand" : "run", x, y: hillTop(x), ph: x / 150, dir: -1, icicle: 0, hand: at ? [30 + wave, -66 + Math.abs(wave) * 0.3] : [30, 10], pose1: "fist", hand2: [24, 30], eyes: at && t > E.yarko + 0.1 && t < E.yarko + 0.7 ? "wink" : "open", lean: at ? 0 : 0.2, flare: 0.5, s: 1.15 };
    }
    const sc = 1 - easeIn(inv(vt, vt + 0.6, t));
    if (sc <= 0.02) return null;
    return { ...base, mode: "stand", x: top, y: hillTop(top), s: 1.15 * sc, dir: -1, icicle: 0, hand: [30, -66], pose1: "fist", hand2: [24, 30], eyes: "wink", spin: 1, spinU: 1 - sc, flare: 0.5 };
  }
  return null;
}
const DRIFT = { x: 4420 }, CARPET0 = 4270, TOPX = 5150;
function carpetX(t) { return lerp(CARPET0, 5720, easeIO(inv(E.L12 + 0.1, E.kovrom + 0.2, t))); }
// ---------- сороки ----------
function magpies(t) {
  if (t < CUT.world3 || t > E.E14 + 3) return [];
  const a = E.L11 - 0.35, out = [];
  // прилетают из аллеи
  const land = (x0, y0, x1, d) => { const u = easeOut(inv(a + d, a + d + 0.5, t)); return [lerp(x0, x1, u), lerp(y0, GY, u), u < 1]; };
  const [x1, y1, f1] = land(3720, 520, 3840, 0), [x2, y2, f2] = land(3900, 480, 4020, 0.12);
  const hp = (k) => ((t * 2.2 + k) % 1);
  out.push(f1 ? { mode: "fly", x: x1, y: y1, dir: 1, ph: 0 } : { mode: "hop", x: x1 + Math.floor(t * 2.2) % 2 * 18, y: GY, dir: Math.floor(t * 1.1) % 2 ? -1 : 1, ph: hp(0) });
  out.push(f2 ? { mode: "fly", x: x2, y: y2, dir: 1, ph: 0.3 } : { mode: "chatter", x: x2, y: GY, dir: 1 });
  return out.map((m) => ({ ...m, s: 2.1, t }));
}
// третья сорока тянет Зиму за кончик капюшона (рисуется после Зимы, в экранных координатах у кончика)
function tugMagpie(c, t, w, cam) {
  if (!w || !w.hoodTip) return;
  const a = E.L11 - 0.2, s = 2.1 * cam.z;
  if (t < a || t > E.L12 + 1) return;
  const [hx, hy] = w.hoodTip, tug = t < E.veselykh - 0.1;
  const bx = 42 * s, by = -36 * s; // кончик клюва от «ног» сороки (dir = -1: клюв влево)
  let x = hx + bx, y = hy - by, mode = "fly";
  const arrive = inv(a, a + 0.35, t);
  if (arrive < 1) { x = lerp(hx + 500, x, easeOut(arrive)); y = lerp(hy - 300, y, easeOut(arrive)); }
  if (!tug) { // отпускает и садится на сугроб справа
    const u = easeIO(inv(E.veselykh - 0.1, E.veselykh + 0.35, t));
    const gx = (DRIFT.x + 90 - cam.x) * cam.z + W / 2, gy = (GY - 70 - cam.y) * cam.z + H / 2;
    x = lerp(x + 30 * cam.z, gx, u); y = lerp(y, gy, u); mode = u < 1 ? "fly" : "chatter";
  }
  reset(c); drawMagpie(c, { mode, x, y, s, dir: -1, ph: 0.5, t });
}
// ---------- Татьяна в комнате ----------
function tatianaState(t) {
  const s = 1.55, bedX = 600, bedY = 744;
  if (t < E.prosn) return { mode: "sleep", x: bedX, y: bedY, s, t };
  if (t < E.rano) return { mode: "sit", x: bedX, y: bedY, s, t, rise: easeOut(inv(E.prosn, E.prosn + 0.3, t)) };
  const w0 = E.rano + 0.4, w1 = E.tatiana - 0.1;
  if (t < w0) return { mode: "stretch", x: bedX, y: bedY, s, t, armUp: easeIO(inv(E.rano, E.rano + 0.22, t)), fling: inv(w0 - 0.15, w0 + 0.32, t) };
  // встаёт там, где сидела (откинув одеяло), и идёт к окну
  if (t < w1) { const u = inv(w0, w1, t), x = lerp(478, 1150, easeIO(u)); return { mode: "walk", x, y: 860, s, ph: (x - 478) / 95, t, fling: inv(w0 - 0.15, w0 + 0.32, t) }; }
  return { mode: "sill", x: 1150, y: 860, s, t };
}
// ---------- состояние мира ----------
function worldR(t) {
  const R = {};
  R.night = t < CUT.world2 ? ease(inv(E.E3, E.L4 + 0.3, t)) : 0;
  R.morn = t > CUT.world2 ? ease(inv(E.L7 - 0.2, E.L7 + 2.2, t)) : 0;
  R.sway = t < E.L4 ? 1 : 0.25;
  // земля и крыша процарапываются следом за Зимой
  const w = t < CUT.room + 0.3 ? winterState(t) : null;
  if (t > CUT.world2) { R.groundX = 9000; R.roofX = 9000; R.ground = 1; }
  else if (t >= NR.run0) {
    const wx = w ? w.x : NR.lx;
    R.groundX = t < NR.up1 ? wx + 30 : Math.max(NR.x1, lerp(NR.x1, 2600, inv(NR.up1, NR.land, t)));
    R.roofX = t < NR.up1 ? -9999 : t < NR.ridge1 ? wx + 40 : 9000;
    R.ground = clamp(inv(NR.run0, NR.run0 + 0.8, t));
  }
  R.birch = t >= NR.run0 ? clamp(inv(NR.run0 - 0.1, NR.run0 + 0.9, t)) : 0;
  R.glow = t > CUT.room ? 0.85 : 0;
  R.kurt = KURT.map((x) => { if (t > CUT.win) return 1; if (t < MR.k0) return 0; const wx = lerp(2060, 2440, inv(MR.k0, MR.k1, t)); return clamp((wx - (x - 58)) / 116); });
  R.krovli = [t > CUT.win ? 1 : clamp(inv(MR.j1 - 0.12, MR.j1 + 0.3, t)), t > CUT.win ? 1 : clamp(inv(MR.j2, MR.r2, t))];
  R.fence = t > CUT.win ? 1 : clamp(inv(E.zabor - 0.15, E.zabor + 0.55, t));
  R.trees = t > CUT.world3 ? clamp(inv(E.derevya - 0.1, E.serebre + 0.4, t)) : 0;
  R.hillSnow = t > CUT.world3 ? ease(inv(E.L14 - 0.2, E.belo + 0.4, t)) : 0;
  // календарь: месяц на стене
  const m = t < E.dolgo - 0.1 ? 0 : t < E.dolgo + 0.3 ? 1 : t < E.dvore + 0.15 ? 2 : 3;
  R.calTop = ["ОКТ", "НОЯ", "ДЕК", "ЯНВ"][m]; R.calNum = m === 3 ? "3" : "1";
  return R;
}
// ---------- камера ----------
function camTarget(t) {
  if (t < CUT.room + 0.3) {
    if (t < E.L2) return [lerp(1500, 2100, ease(inv(CUT.world1 - 0.3, E.L2, t))), 620, lerp(0.62, 0.72, inv(CUT.world1, E.L2, t))];
    if (t < E.L3 - 0.1) { const u = easeIO(inv(E.L2 - 0.3, E.dolgo + 0.5, t)); return [lerp(2100, 2572, u), lerp(620, 690, u), Math.exp(lerp(Math.log(0.72), Math.log(2.0), u))]; }
    if (t < NR.run0) return [STUMP.x + 40, 700, 1.75];
    const w = winterState(t);
    if (t < NR.ridge1) return [w.x + 220, Math.min(640, w.y - 120), 1.05];
    return [lerp(2000, 2120, inv(NR.ridge1, NR.land, t)), 520, 0.82];
  }
  if (t < CUT.world3 - 0.3) {
    // окно Татьяны → двор; на «Куртины, кровли и забор» камера бежит за Зимой
    const pull = easeIO(inv(CUT.world2 - 0.25, MR.k0 - 0.2, t)), pz = easeIO(inv(CUT.world2 - 0.25, MR.k0 - 0.5, t)), hold = [lerp(TWIN.x + 27, 1900, pull), lerp(TWIN.y + 45, 610, pull), Math.exp(lerp(Math.log(2.4), Math.log(0.8), pz))];
    const w = winterState(Math.max(t, MR.k0 + 0.01)), wx = w ? w.x : 3560;
    let wy = GY; for (let k = -5; k <= 5; k++) { const ww = winterState(Math.max(t + k * 0.08, MR.k0 + 0.01)); if (ww && ww.y > -100) wy = Math.min(wy, ww.y); }
    const fol = [Math.min(wx + 150, 3420), Math.min(690, wy - 110), 1.3], u = easeIO(inv(MR.k0 - 0.45, MR.k0 + 0.25, t));
    return [lerp(hold[0], fol[0], u), lerp(hold[1], fol[1], u), Math.exp(lerp(Math.log(hold[2]), Math.log(fol[2]), u))];
  }
  if (t < E.L11 - 0.2) return [lerp(3650, 4150, inv(E.L10 - 0.2, E.E10 + 0.2, t)), 620, 1.05];
  if (t < E.L12 + 0.1) return [4280, 700, 1.5];
  if (t < E.E13 + 0.1) { const cx = carpetX(t); return [cx + 60, Math.min(700, hillTop(cx) + 40), 0.95]; }
  // «Всё ярко» — крупно Зима на вершине горы, рядом встаёт солнце
  const c0 = [carpetX(E.E13 + 0.2) + 60, Math.min(700, hillTop(carpetX(E.E13 + 0.2)) + 40), 0.95], c1 = [TOPX + 120, hillTop(TOPX) - 90, 1.45];
  if (t < E.belo + 0.3) { const u = easeIO(inv(E.E13 - 0.35, E.L14 + 0.65, t)); return [lerp(c0[0], c1[0], u), lerp(c0[1], c1[1], u), Math.exp(lerp(Math.log(c0[2]), Math.log(c1[2]), u))]; }
  // отъезд в панораму: сначала зум, потом сдвиг
  const uz = easeIO(inv(E.belo + 0.3, E.fin + 0.9, t)), ux = easeIO(inv(E.belo + 0.6, E.fin + 1.2, t));
  return [lerp(c1[0], 3300, ux), lerp(c1[1], 560, ux), Math.exp(lerp(Math.log(c1[2]), Math.log(0.44), uz))];
}
// сглаживание: среднее цели за последние 0.32 с (без рывков), на резких сменах плана — прыжок быстрее
const SHOTS = [E.L3 - 0.1]; // склейки планов: сглаживание не тянет камеру через склейку
function camAt(t) {
  let t0 = -1e9; for (const sc of SHOTS) if (t >= sc) t0 = sc;
  let x = 0, y = 0, zl = 0, n = 0;
  for (let k = 0; k < 9; k++) { const [a, b, z] = camTarget(Math.max(t0, t - k * 0.04)); x += a; y += b; zl += Math.log(z); n++; }
  return { x: x / n, y: y / n, z: Math.exp(zl / n) };
}
// ---------- кадр ----------
let SHEEN = null, SHEET_AT = null;
function drawWorldSet(c, t) {
  const cam = camAt(t), R = worldR(t);
  LWK = Math.pow(clamp(1 / cam.z, 0.6, 2.4), 0.75);
  drawSky(c, cam, t, R);
  // луна ночью — в экранных координатах, за прыжком Зимы
  const moonA = R.night * (t < CUT.room ? 1 : 0);
  if (moonA > 0) { reset(c); c.globalAlpha = moonA; fillShape(c, (cc) => cc.arc(1180, 250, 150, 0, TAU)); c.globalAlpha = 1; for (const [dx, dy, cr] of [[-58, -40, 26], [40, -62, 14], [52, 30, 30], [-30, 52, 18], [-70, 18, 10], [8, -8, 9]]) { eraseShape(c, (cc) => cc.arc(1180 + dx, 250 + dy, cr, 0, TAU)); c.globalAlpha = moonA; c.strokeStyle = "#fff"; c.lineWidth = 2; c.beginPath(); for (let k = -cr; k < cr; k += 5) { const hw = Math.sqrt(cr * cr - k * k); c.moveTo(1180 + dx - hw * 0.8 + 3, 250 + dy + k); c.lineTo(1180 + dx + hw * 0.2, 250 + dy + k); } c.stroke(); c.globalAlpha = 1; } c.strokeStyle = "#fff"; c.lineWidth = 2; c.globalAlpha = moonA * 0.4; c.beginPath(); for (let i = 0; i < 48; i++) { const an = i * TAU / 48, r1 = 172, r2 = 200 + 30 * hash(i); c.moveTo(1180 + Math.cos(an) * r1, 250 + Math.sin(an) * r1); c.lineTo(1180 + Math.cos(an) * r2, 250 + Math.sin(an) * r2); } c.stroke(); c.globalAlpha = 1; }
  // солнце в финале — золото
  const sun = t > CUT.world3 ? easeOut(inv(E.L14 - 0.2, E.belo + 1.2, t)) : 0;
  if (sun > 0) { reset(GM); setCam(GM, cam, 1); GM.save(); GM.beginPath(); GM.moveTo(5200, -3000); GM.lineTo(6200, -3000); for (let x = 6200; x >= 5200; x -= 20) GM.lineTo(x, hillTop(x) + 2); GM.closePath(); GM.clip(); const sy = lerp(830, 470, sun); GM.fillStyle = "#fff"; GM.beginPath(); GM.arc(5600, sy, 70, 0, TAU); GM.fill(); GM.strokeStyle = "#fff"; GM.lineWidth = 6; GM.beginPath(); for (let i = 0; i < 24; i++) { const a = i * TAU / 24 + t * 0.2, r1 = 90, r2 = i % 2 ? 150 : 200; GM.moveTo(5600 + Math.cos(a) * r1, sy + Math.sin(a) * r1); GM.lineTo(5600 + Math.cos(a) * r2, sy + Math.sin(a) * r2); } GM.stroke(); GM.restore(); }
  drawWorld(c, cam, t, R);
  reset(c); setCam(c, cam);
  // Татьяна в окне (утром)
  GMERASE = true;
  if (t > CUT.world2 && t < CUT.win + 0.3) drawTatiana(c, { mode: "front", x: TWIN.x + 27, y: TWIN.y + 86, s: 0.24, t });
  if (t > CUT.world3 && t > E.L14 - 0.3) drawTatiana(c, { mode: "front-wave", x: TWIN.x + 27, y: TWIN.y + 86, s: 0.24, t });
  GMERASE = false;
  // глаз Татьяны перескакивает: взгляд-луч (лёгкие штрихи) не нужен — Зима и вещи
  if (t > CUT.world2 && t < CUT.win + 0.3) { // переплёт окна поверх Татьяны
    strokeShape(c, (cc) => { cc.moveTo(TWIN.x + 27, TWIN.y); cc.lineTo(TWIN.x + 27, TWIN.y + 90); cc.moveTo(TWIN.x, TWIN.y + 40); cc.lineTo(TWIN.x + 54, TWIN.y + 40); }, 2.2);
  }
  // ковёр
  let roll = null;
  if (t > CUT.world3) roll = drawCarpet(c, carpetX(t), 0, t);
  // сороки
  for (const m of magpies(t)) drawMagpie(c, m);
  // Зима (её силуэт стирает и золото — солнце за ней); сугроб в аллее стоит всегда
  const w = winterState(t);
  if (t > CUT.world3 - 0.3 && !(w && w.behind === "drift")) { reset(c); setCam(c, cam); drawDrift(c, DRIFT.x); }
  if (w) {
    reset(c); setCam(c, cam);
    if (w.sil) { const sx = (w.x - cam.x) * cam.z + W / 2, sy = (w.y - 150 - cam.y) * cam.z + H / 2; SIL = Math.hypot(sx - 1180, sy - 250) < 190; }
    GMERASE = true; drawWinter(c, w); GMERASE = false; SIL = false;
    if (w.tip && w.icicle && (w.mode === "run" || w.mode === "crouch")) spark(c, w.tip[0], w.tip[1], 12, t, 5);
    reset(c); setCam(c, cam);
    if (w.behind === "fence") drawFenceFront(c, worldR(t), 1);
    if (w.behind === "drift") drawDrift(c, DRIFT.x, w.y > GY - 1);
    tugMagpie(c, t, w, cam);
    if (w.spin) { // вихрь снежинок уносит Зиму
      reset(c); setCam(c, cam); const u = w.spinU;
      for (let i = 0; i < 70; i++) { const a = i * 0.55 + t * 10, r = 30 + u * 260 + (i % 10) * 9, yy = w.y - 150 - u * 120 - (i % 7) * 14; c.globalAlpha = 1 - u * 0.5; if (i % 4 === 0) snowflake(c, w.x + Math.cos(a) * r, yy + Math.sin(a) * r * 0.45, 9 + (i % 3) * 3, 2); else { c.fillStyle = "#fff"; c.beginPath(); c.arc(w.x + Math.cos(a) * r, yy + Math.sin(a) * r * 0.45, 3 + (i % 3), 0, TAU); c.fill(); } }
      c.globalAlpha = 1;
    }
  }
  // частицы
  const rain = t < CUT.room ? 1 - ease(inv(E.E3 - 0.2, E.L4, t)) : 0;
  drawRain(c, t, rain); drawLeaves(c, t, rain * 0.9);
  const snowA = t < CUT.room ? ease(inv(E.sneg - 0.1, E.sneg + 0.6, t)) * 1.0 : t < CUT.world3 ? 0.35 : 0.3;
  drawSnow(c, t, snowA, t < CUT.room ? 1.2 : 0.9);
  // всплеск снега из плаща
  if (t > E.sneg - 0.15 && t < E.sneg + 1.2) { const sx = (STUMP.x + 30 - cam.x) * cam.z + W / 2, sy = (GY - 150 - cam.y) * cam.z + H / 2; drawBurst(c, sx, sy, inv(E.sneg - 0.15, E.sneg + 1.2, t)); }
  // листки календаря летят на камеру
  if (t > E.dolgo - 0.2 && t < E.L3 + 0.6) {
    const cx = (2572 - cam.x) * cam.z + W / 2, cy = (690 - cam.y) * cam.z + H / 2;
    [["ОКТЯБРЬ", "31", E.dolgo - 0.1], ["НОЯБРЬ", "30", E.dolgo + 0.3], ["ДЕКАБРЬ", "31", E.dvore + 0.15]].forEach(([top, big, t0], i) => {
      const u = inv(t0, t0 + 1.1, t); if (u <= 0 || u >= 1) return;
      const x = lerp(cx, cx + (i % 2 ? -700 : 700), easeIn(u) * 0.8 + u * 0.2), y = lerp(cy, cy - 260 + i * 120, easeOut(u)) + u * u * 200, s = lerp(0.25 * cam.z / 2, 1.25, easeOut(u));
      drawSheet(c, x, y, s, (i % 2 ? -1 : 1) * u * 1.6, top, big, 1 - easeIn(inv(0.75, 1, u)));
    });
  }
  // листок «3 января» в руках у Зимы
  if (t > T3 - 0.5 && t < NR.run0 + 0.6) {
    // листок прилетает в ближнюю кисть и держится в ней; отпускает при вскакивании и улетает
    const rel = TJUMP + 0.08;
    if (w && w.handPt && t < rel) SHEET_AT = [w.handPt[0] + 66 * cam.z * 0.62 / 0.62 * 0.9, w.handPt[1] - 20 * cam.z];
    const fin = inv(T3 - 0.5, T3 + 0.05, t), away = inv(rel, NR.run0 + 0.6, t), base = SHEET_AT || [W / 2, H / 2];
    const x = lerp(W + 200, base[0], easeOut(fin)) + easeIn(away) * 900, y = lerp(200, base[1], easeOut(fin)) - easeIn(away) * 500;
    drawSheet(c, x, y, lerp(0.9, 0.62, fin), lerp(0.8, -0.08, easeOut(fin)) + away * 3, "ЯНВАРЯ", "3");
  }
  // сдвиг фольги по камере (блик живёт) и бегущий блеск на «блистательным» и в финале
  const ox = 300 + ((cam.x * 0.12) % 600 + 600) % 600 * 0.5, oy = 200 + Math.sin(t * 0.3) * 60;
  let band = null;
  if (t > E.blist - 0.2 && t < E.blist + 1.2) band = { pos: inv(E.blist - 0.2, E.blist + 1.2, t), amp: 0.75 };
  else if (t > E.belo && t < E.belo + 1.4) band = { pos: inv(E.belo, E.belo + 1.4, t), amp: 0.55 };
  return { ox, oy, band };
}
function drawRoomFrame(c, t) {
  const tat = tatianaState(t);
  const u = easeIO(inv(E.rano + 0.3, E.tatiana + 0.2, t)), push = easeIn(inv(E.tatiana, CUT.world2 + 0.25, t));
  const cam = { x: lerp(lerp(760, 1060, u), 1380, push), y: lerp(560, 470, push), z: lerp(1.0, 2.2, push) };
  drawRoomSet(c, t, { cam, dawn: ease(inv(E.prosn, E.tatiana, t)), tat, empty: tat.mode === "walk" || tat.mode === "sill" });
  return { ox: 360, oy: 240, band: null };
}
function drawWindowFrame(c, t) {
  const p = clamp(inv(E.L9 - 0.1, E.E9 + 0.35, t));
  const z = lerp(1.0, 1.12, inv(CUT.win, CUT.world3, t));
  const touch = t > E.uzory - 0.1;
  const tat = { mode: touch ? "front-touch" : "front", x: 960, y: 800, s: 2.1, t };
  // игла снаружи доводит завиток в правой верхней створке и уходит
  const iu = inv(E.L9, E.E9, t), ia = -2.5;
  const ic = iu < 1 ? [lerp(1250, 1210, iu) + Math.sin(t * 8) * 20, lerp(240, 200, iu) + Math.cos(t * 8) * 16, ia] : [lerp(1210, 1800, easeIn(inv(E.E9, E.E9 + 0.4, t))), lerp(200, -200, easeIn(inv(E.E9, E.E9 + 0.4, t))), ia];
  drawWindowSet(c, t, { z, frost: easeOut(p), tat, ic });
  return { ox: 420, oy: 180 + t * 20, band: t > E.uzory ? { pos: inv(E.uzory, E.uzory + 1.2, t), amp: 0.4 } : null };
}
function drawTitleFrame(c, t) { drawTitleSet(c, t); return { ox: 200 + t * 30, oy: 150, band: t > 1.9 && t < 3.2 ? { pos: inv(1.9, 3.2, t), amp: 0.5 } : null }; }
// финальная плашка с названием поверх светлой усадьбы
function drawPlaque(c, t) {
  const a = E.fin;
  if (t < a - 0.2) return;
  reset(c);
  const u = easeOut(inv(a - 0.2, a + 0.4, t)), w = 1180 * u, h = 400, x = 960 - w / 2, y = 120;
  const sh = (cc) => { cc.moveTo(x + 30, y); cc.lineTo(x + w - 30, y); cc.quadraticCurveTo(x + w, y, x + w, y + 30); cc.lineTo(x + w, y + h - 30); cc.quadraticCurveTo(x + w, y + h, x + w - 30, y + h); cc.lineTo(x + 30, y + h); cc.quadraticCurveTo(x, y + h, x, y + h - 30); cc.lineTo(x, y + 30); cc.quadraticCurveTo(x, y, x + 30, y); cc.closePath(); };
  eraseShape(c, sh); GM.save(); GM.globalCompositeOperation = "destination-out"; GM.beginPath(); sh(GM); GM.fill(); GM.restore();
  if (u < 0.6) return;
  strokeShape(c, sh, 4);
  c.save(); c.beginPath(); sh(c); c.clip();
  strokeShape(c, (cc) => cc.rect(x + 16, y + 16, w - 32, h - 32), 1.4);
  c.restore();
  for (const [sx, sy] of [[x + 16, y + 16], [x + w - 16, y + 16], [x + 16, y + h - 16], [x + w - 16, y + h - 16]]) snowflake(c, sx, sy, 16, 2);
  const p1 = easeIO(inv(a + 0.15, a + 0.95, t)), p2 = easeIO(inv(a + 0.7, a + 1.6, t)), p3 = easeOut(inv(a + 1.5, a + 2.0, t)), p4 = easeOut(inv(a + 1.8, a + 2.3, t));
  scratchText(c, "В ТОТ ГОД", 960, y + 140, 112, "STitle", p1, { engrave: 9 });
  scratchText(c, "ОСЕННЯЯ ПОГОДА…", 960, y + 262, 100, "STitle", p2, { engrave: 9 });
  scratchText(c, "А. С. Пушкин", 960, y + 330, 50, "SSub", p3);
  scratchText(c, "из романа «Евгений Онегин»", 960, y + 376, 34, "SSub", p4);
}
function drawFrame(t) {
  // какая доска сейчас и какая была до перехода
  const sets = [[0, drawTitleFrame], [CUT.world1, drawWorldSet], [CUT.room, drawRoomFrame], [CUT.world2, drawWorldSet], [CUT.win, drawWindowFrame], [CUT.world3, drawWorldSet]];
  let i = 0; for (let k = 0; k < sets.length; k++) if (t >= sets[k][0] - SWATH / 2) i = k;
  const tc = sets[i][0];
  let fx;
  if (i > 0 && t < tc + SWATH / 2) {
    // переход: справа — старая доска, слева — новая
    M.save(); GM.save(); swathClip(M, t, tc, 1); swathClip(GM, t, tc, 1); fx = sets[i - 1][1](M, t); M.restore(); GM.restore();
    M.save(); GM.save(); swathClip(M, t, tc, -1); swathClip(GM, t, tc, -1); sets[i][1](M, t); M.restore(); GM.restore();
    drawSwath(M, t, tc);
  } else fx = sets[i][1](M, t);
  if (t > E.fin - 0.3) drawPlaque(M, t);
  return fx;
}
