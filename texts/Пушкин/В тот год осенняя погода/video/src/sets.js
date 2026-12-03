// ---------- Отдельные «доски»: заставка, комната Татьяны, окно с узорами, листки календаря, частицы ----------
// процарапанный текст в маске (серебро): проявление иглой слева направо, p 0…1; возвращает кончик
function scratchText(c, text, x, y, fs, font, p, o = {}) {
  if (p <= 0) return null;
  c.font = `${fs}px "${font}"`; c.textBaseline = "alphabetic";
  const tw = c.measureText(text).width, tx = Math.round(x - (o.left ? 0 : tw / 2)), ty = Math.round(y);
  c.save(); c.beginPath(); c.rect(tx - 10, ty - fs * 1.2, (tw + 20) * clamp(p), fs * 1.6); c.clip();
  c.fillStyle = "#fff"; c.fillText(text, tx, ty);
  if (o.engrave) { // гравировка: тонкие штрихи-риски поперёк букв
    c.globalCompositeOperation = "destination-out"; c.strokeStyle = "#000"; c.lineWidth = 1.1; c.beginPath();
    for (let xx = tx - fs; xx < tx + tw + fs; xx += o.engrave) { c.moveTo(xx, ty - fs); c.lineTo(xx + fs * 0.35, ty + fs * 0.2); }
    c.stroke(); c.globalCompositeOperation = "source-over";
  }
  c.restore();
  return p < 1 ? [tx + tw * p, ty - fs * 0.35] : null;
}
// игла-сосулька в варежке (заставка и финал): рукав из-за кадра
function drawStylusHand(c, x, y, a, t) {
  const ca = Math.cos(a), sa = Math.sin(a);
  part(c, (cc) => capsule(cc, x - ca * 1900, y - sa * 1900, x - ca * 40, y - sa * 40 + 10, 30), [x - 2000, y - 2000, x + 2000, y + 2000], { gap: 6, ang: 1.0, w: 2, seed: 77 });
  part(c, (cc) => cc.arc(x - ca * 40 + 4, y - sa * 40 + 12, 30, 0, TAU), [x - 300, y - 300, x + 300, y + 300], { solid: 0.95, line: 2.4 });
  eraseStroke(c, (cc) => { const hx = x - ca * 40 + 4, hy = y - sa * 40 + 12; cc.moveTo(hx - 14, hy - 8); cc.lineTo(hx + 14, hy - 8); cc.moveTo(hx - 14, hy + 4); cc.lineTo(hx + 14, hy + 4); }, 2.2);
  const ic = (cc) => { cc.moveTo(x - ca * 70 - sa * 9, y - sa * 70 + ca * 9); cc.lineTo(x, y); cc.lineTo(x - ca * 70 + sa * 9, y - sa * 70 - ca * 9); cc.closePath(); };
  part(c, ic, [x - 200, y - 200, x + 200, y + 200], { solid: 1, line: 1.8 });
  spark(c, x, y, 14, t, 3);
}
// ---------- заставка: игла пишет название ----------
function drawTitleSet(c, t) {
  reset(c);
  const p1 = easeIO(inv(0.1, 0.9, t)), p2 = easeIO(inv(0.6, 1.5, t)), p3 = easeOut(inv(1.3, 1.75, t)), p4 = easeOut(inv(1.55, 2.0, t));
  // рамка-виньетка процарапывается по периметру
  const fr = easeOut(inv(0.0, 1.6, t));
  c.strokeStyle = "#fff"; c.lineWidth = 3; c.beginPath();
  const per = [[330, 190], [1590, 190], [1590, 720], [330, 720], [330, 190]];
  let left = fr * 3580; c.moveTo(330, 190);
  for (let i = 1; i < per.length && left > 0; i++) { const [ax, ay] = per[i - 1], [bx, by] = per[i], L = Math.hypot(bx - ax, by - ay), u = Math.min(1, left / L); c.lineTo(lerp(ax, bx, u), lerp(ay, by, u)); left -= L; }
  c.stroke(); c.lineWidth = 1.2; c.strokeRect(344, 204, 1232, 502);
  for (const [x, y] of [[330, 190], [1590, 190], [1590, 720], [330, 720]]) if (fr > 0.2) snowflake(c, x, y, 26 * easeOut(inv(0.2, 0.8, fr)), 2.2);
  const a = scratchText(c, "В ТОТ ГОД", 960, 380, 128, "STitle", p1, { engrave: 9 });
  const b = scratchText(c, "ОСЕННЯЯ ПОГОДА…", 960, 530, 112, "STitle", p2, { engrave: 9 });
  const d = scratchText(c, "А. С. Пушкин", 960, 615, 50, "SSub", p3);
  const e = scratchText(c, "из романа «Евгений Онегин»", 960, 672, 38, "SSub", p4);
  const tip = e || d || b || a || [1450, 660];
  const hx = lerp(tip[0], 1750, ease(inv(2.05, 2.6, t))), hy = lerp(tip[1], 980, ease(inv(2.05, 2.6, t)));
  drawStylusHand(c, hx, hy, -2.3, t);
}
function snowflake(c, x, y, r, w) {
  if (r <= 0.5) return;
  c.strokeStyle = "#fff"; c.lineWidth = w * LWK; c.beginPath();
  for (let i = 0; i < 6; i++) {
    const a = i * TAU / 6, ex = x + Math.cos(a) * r, ey = y + Math.sin(a) * r;
    c.moveTo(x, y); c.lineTo(ex, ey);
    for (const k of [0.45, 0.72]) { const bx = x + Math.cos(a) * r * k, by = y + Math.sin(a) * r * k, br = r * 0.26; c.moveTo(bx, by); c.lineTo(bx + Math.cos(a + 0.8) * br, by + Math.sin(a + 0.8) * br); c.moveTo(bx, by); c.lineTo(bx + Math.cos(a - 0.8) * br, by + Math.sin(a - 0.8) * br); }
  }
  c.stroke();
}
// ---------- комната Татьяны (экранные координаты, лёгкая камера) ----------
let RB = null;
function bakeRoom() {
  if (RB) return RB;
  const wall = (c) => c.rect(-200, -100, 2400, 960);
  const curtL = (c) => { c.moveTo(1120, 200); c.quadraticCurveTo(1080, 480, 1130, 760); c.lineTo(1190, 760); c.quadraticCurveTo(1160, 480, 1200, 200); c.closePath(); };
  const curtR = (c) => { c.moveTo(1560, 200); c.quadraticCurveTo(1600, 480, 1550, 760); c.lineTo(1610, 760); c.quadraticCurveTo(1650, 480, 1640, 200); c.closePath(); };
  RB = {
    wallH: hatch(wall, [-200, -100, 2200, 860], { ang: Math.PI / 2, gap: 22, w: 1.2, seed: 401, brk: 0.4 }),
    curtL, curtR,
    curtLH: hatch(curtL, [1070, 200, 1210, 760], { ang: Math.PI / 2 + 0.06, gap: 6, w: 1.6, seed: 402 }),
    curtRH: hatch(curtR, [1540, 200, 1660, 760], { ang: Math.PI / 2 - 0.06, gap: 6, w: 1.6, seed: 403 }),
    floorH: hatch((c) => c.rect(-200, 860, 2400, 300), [-200, 860, 2200, 1160], { ang: 0.02, gap: 14, w: 1.4, seed: 404, brk: 0.5 }),
  };
  return RB;
}
function drawRoomSet(c, t, st) {
  const B = bakeRoom(), cam = st.cam;
  reset(c); c.setTransform(cam.z, 0, 0, cam.z, W / 2 - cam.x * cam.z, H / 2 - cam.y * cam.z);
  const dawn = st.dawn;
  drawHatch(c, B.wallH, 1, 0.22 + dawn * 0.15);
  // обои: ромбики
  for (let x = -100; x < 2100; x += 88) for (let y = 40; y < 840; y += 110) { c.globalAlpha = 0.25 + dawn * 0.15; snowflake(c, x + (y % 220 ? 44 : 0), y, 7, 1.2); }
  c.globalAlpha = 1;
  drawHatch(c, B.floorH, 1, 0.45);
  strokeShape(c, (cc) => { cc.moveTo(-200, 860); cc.lineTo(2200, 860); }, 3);
  // окно: рассвет за стеклом — частые штрихи и золото снизу
  const wx = 1200, wy = 200, ww = 360, wh = 440;
  eraseShape(c, (cc) => cc.rect(wx, wy, ww, wh));
  c.save(); c.beginPath(); c.rect(wx, wy, ww, wh); c.clip();
  c.strokeStyle = "#fff";
  for (let y = wy + 4; y < wy + wh; y += 6) { const k = (y - wy) / wh; c.globalAlpha = clamp(0.15 + dawn * (0.3 + 0.6 * k)); c.lineWidth = 1.2 + k * 1.6; c.beginPath(); c.moveTo(wx, y); c.lineTo(wx + ww, y); c.stroke(); }
  c.globalAlpha = 1;
  // снаружи: заснеженные крыши флигеля и деревья — силуэты лака
  eraseShape(c, (cc) => { cc.moveTo(wx, wy + wh); cc.lineTo(wx, wy + 420); cc.lineTo(wx + 90, wy + 360); cc.lineTo(wx + 180, wy + 420); cc.lineTo(wx + 260, wy + 400); cc.lineTo(wx + 330, wy + 340); cc.lineTo(wx + ww, wy + 380); cc.lineTo(wx + ww, wy + wh); cc.closePath(); });
  fillShape(c, (cc) => { cc.moveTo(wx - 4, wy + 424); cc.lineTo(wx + 90, wy + 352); cc.lineTo(wx + 184, wy + 424); cc.lineTo(wx + 172, wy + 430); cc.lineTo(wx + 90, wy + 368); cc.lineTo(wx + 8, wy + 432); cc.closePath(); cc.moveTo(wx + 250, wy + 404); cc.lineTo(wx + 330, wy + 332); cc.lineTo(wx + ww + 4, wy + 376); cc.lineTo(wx + ww, wy + 390); cc.lineTo(wx + 330, wy + 350); cc.lineTo(wx + 258, wy + 414); cc.closePath(); }, clamp(dawn * 1.4));
  GM.setTransform(c.getTransform()); GM.globalAlpha = dawn * 0.85;
  const gg = GM.createLinearGradient(0, wy + 250, 0, wy + 380); gg.addColorStop(0, "rgba(255,255,255,0)"); gg.addColorStop(1, "#fff");
  GM.fillStyle = gg; GM.fillRect(wx, wy + 250, ww, 130); GM.globalAlpha = 1;
  c.restore();
  // рама
  strokeShape(c, (cc) => { cc.rect(wx, wy, ww, wh); cc.moveTo(wx + ww / 2, wy); cc.lineTo(wx + ww / 2, wy + wh); cc.moveTo(wx, wy + wh / 3); cc.lineTo(wx + ww, wy + wh / 3); cc.moveTo(wx, wy + wh * 2 / 3); cc.lineTo(wx + ww, wy + wh * 2 / 3); }, 5);
  part(c, (cc) => cc.rect(wx - 30, wy + wh, ww + 60, 22), [wx - 30, wy + wh, wx + ww + 30, wy + wh + 22], { solid: 0.9, line: 2 });
  for (const [sh, hh] of [[B.curtL, B.curtLH], [B.curtR, B.curtRH]]) { eraseShape(c, sh); drawHatch(c, hh, 1, 0.85); strokeShape(c, sh, 2.2); }
  strokeShape(c, (cc) => { cc.moveTo(1080, 196); cc.lineTo(1680, 196); }, 6);
  // кровать: резное изголовье, матрас, подушка
  part(c, (cc) => { cc.moveTo(180, 860); cc.lineTo(180, 560); cc.quadraticCurveTo(250, 470, 330, 560); cc.lineTo(330, 860); cc.closePath(); }, [170, 470, 340, 860], { gap: 7, ang: 0.8, w: 1.6, seed: 405 });
  eraseStroke(c, (cc) => { cc.moveTo(220, 600); cc.quadraticCurveTo(255, 550, 290, 600); }, 2.4);
  part(c, (cc) => cc.rect(300, 740, 560, 60), [300, 740, 860, 800], { gap: 6, ang: 0, w: 1.6, seed: 406 });
  part(c, (cc) => cc.rect(320, 800, 520, 60), [320, 800, 840, 860], { gap: 9, ang: Math.PI / 2, w: 1.4, seed: 407, alpha: 0.7 });
  part(c, (cc) => cc.ellipse(380, 724, 70, 26, -0.05, 0, TAU), [300, 690, 460, 760], { solid: 0.9, line: 2 });
  // пустое одеяло, когда Татьяна встала
  if (st.empty) part(c, (cc) => { cc.moveTo(450, 744); cc.quadraticCurveTo(560, 690, 700, 720); cc.quadraticCurveTo(790, 700, 860, 744); cc.closePath(); }, [440, 680, 870, 750], { gap: 7, ang: 0.15, w: 2, seed: 408 });
  // тумбочка и свеча (золото)
  part(c, (cc) => cc.rect(900, 700, 120, 160), [900, 700, 1020, 860], { gap: 8, ang: 0, w: 1.5, seed: 409 });
  part(c, (cc) => cc.rect(948, 630, 22, 70), [948, 630, 970, 700], { solid: 0.9, line: 1.8 });
  const fl = 1 + 0.12 * Math.sin(t * 13) + 0.06 * Math.sin(t * 29);
  GM.setTransform(c.getTransform());
  GM.fillStyle = "#fff"; GM.beginPath(); GM.moveTo(959, 628); GM.quadraticCurveTo(946, 610, 959, 586 - 8 * fl); GM.quadraticCurveTo(972, 610, 959, 628); GM.fill();
  const rg = GM.createRadialGradient(959, 610, 4, 959, 610, 150 * fl); rg.addColorStop(0, "rgba(255,255,255,0.55)"); rg.addColorStop(1, "rgba(255,255,255,0)");
  GM.fillStyle = rg; GM.fillRect(800, 450, 320, 320);
  // Татьяна (перед свечой: стираем и золото); откинутое одеяло — росчерк в воздухе
  if (st.tat) { GMERASE = true; drawTatiana(c, st.tat); GMERASE = false; }
  const fl2 = st.tat && st.tat.fling;
  if (fl2 > 0 && fl2 < 1) {
    // одеяло взлетает с постели, на миг закрывает Татьяну и падает в ноги кровати
    const u = fl2, cx = u < 0.35 ? lerp(560, 480, u / 0.35) : lerp(480, 720, (u - 0.35) / 0.65), cy = u < 0.35 ? lerp(720, 640, u / 0.35) : lerp(640, 730, easeIn((u - 0.35) / 0.65));
    const rot = lerp(-0.2, 0.5, u), sw = u < 0.35 ? lerp(0.6, 1, u / 0.35) : lerp(1, 0.7, (u - 0.35) / 0.65);
    c.save(); c.translate(cx, cy); c.rotate(rot); c.scale(sw, sw);
    const bl = (cc) => { cc.moveTo(-150, -110); cc.quadraticCurveTo(0, -140 + Math.sin(t * 20) * 14, 150, -100); cc.quadraticCurveTo(170, 0, 140, 110); cc.quadraticCurveTo(0, 130, -140, 100); cc.quadraticCurveTo(-170, 0, -150, -110); cc.closePath(); };
    part(c, bl, [-180, -150, 180, 140], { gap: 7, ang: 0.15, w: 2, seed: 452 });
    for (let i = 0; i < 3; i++) for (let j = 0; j < 2; j++) eraseStroke(c, (cc) => { const x = -70 + i * 70, y = -35 + j * 70; cc.moveTo(x, y - 14); cc.lineTo(x + 14, y); cc.lineTo(x, y + 14); cc.lineTo(x - 14, y); cc.closePath(); }, 2.4);
    c.restore();
    c.save(); c.globalAlpha = 1 - u; c.strokeStyle = "#fff"; c.lineWidth = 3; for (let k = 0; k < 5; k++) { c.beginPath(); c.moveTo(cx - 200 - k * 14, cy - 90 + k * 30); c.lineTo(cx - 260 - k * 20, cy - 80 + k * 32); c.stroke(); } c.restore();
  }
}
// ---------- крупно окно: мороз рисует узоры, Татьяна за стеклом ----------
let FROST = null;
function bakeFrost() {
  if (FROST) return FROST;
  const segs = [], R = rng(55);
  // из углов каждой из 4 створок растут «перья» с боковыми веточками; u — когда появляется
  const panes = [[600, 120, 360, 330], [960, 120, 360, 330], [600, 450, 360, 330], [960, 450, 360, 330]];
  panes.forEach(([x, y, w, h], pi) => {
    const corners = [[x, y + h, -0.75], [x + w, y + h, -2.4], [x, y, 0.7], [x + w, y, 2.45]];
    corners.forEach(([cx, cy, a0], ci) => {
      for (let b = 0; b < 3; b++) {
        let a = a0 + (b - 1) * 0.35 + (R() - 0.5) * 0.2, px = cx, py = cy, len = 0;
        const L = 110 + R() * 90, start = R() * 0.25;
        for (let k = 0; k < 9; k++) {
          const sl = L / 9, nx = px + Math.cos(a) * sl, ny = py + Math.sin(a) * sl, u = start + (len / L) * 0.6;
          segs.push([px, py, nx, ny, 2.2, u]);
          for (const sd of [-1, 1]) { const ba = a + sd * (0.9 + R() * 0.3), bl = sl * (1.3 - k * 0.1); segs.push([nx, ny, nx + Math.cos(ba) * bl, ny + Math.sin(ba) * bl, 1.4, u + 0.08]); }
          px = nx; py = ny; len += sl; a += (R() - 0.5) * 0.35 + (ci % 2 ? 0.04 : -0.04);
        }
      }
    });
  });
  FROST = segs; return segs;
}
function drawWindowSet(c, t, st) {
  reset(c);
  const z = st.z;
  c.setTransform(z, 0, 0, z, 960 - 960 * z, 450 - 450 * z);
  // стена снаружи: брёвна
  c.strokeStyle = "#fff"; c.globalAlpha = 0.55; c.lineWidth = 2;
  for (let y = -200; y < 1300; y += 46) { c.beginPath(); c.moveTo(-400, y); c.lineTo(2300, y + 4); c.stroke(); }
  c.globalAlpha = 1;
  // наличник
  part(c, (cc) => { cc.moveTo(520, 110); cc.lineTo(960, 10); cc.lineTo(1400, 110); cc.lineTo(1400, 800); cc.lineTo(520, 800); cc.closePath(); }, [520, 10, 1400, 800], { gap: 7, ang: 0.9, w: 1.8, seed: 501 });
  eraseShape(c, (cc) => cc.rect(590, 110, 740, 680));
  // за стеклом: тёмная комната, Татьяна
  if (st.tat) drawTatiana(c, st.tat);
  // мороз
  const segs = bakeFrost(), p = st.frost;
  c.strokeStyle = "#fff"; c.lineCap = "round";
  for (const [x1, y1, x2, y2, w, u] of segs) {
    const k = clamp((p - u) / 0.12); if (k <= 0) continue;
    c.globalAlpha = 0.9; c.lineWidth = w; c.beginPath(); c.moveTo(x1, y1); c.lineTo(lerp(x1, x2, k), lerp(y1, y2, k)); c.stroke();
  }
  c.globalAlpha = 1;
  // рама
  part(c, (cc) => { cc.rect(590, 110, 740, 16); cc.rect(590, 774, 740, 16); cc.rect(590, 110, 16, 680); cc.rect(1314, 110, 16, 680); cc.rect(952, 110, 16, 680); cc.rect(590, 442, 740, 16); }, [590, 110, 1330, 790], { solid: 0.95, line: 2 });
  // снежная подушка на подоконнике
  part(c, (cc) => { cc.moveTo(500, 830); cc.quadraticCurveTo(520, 770, 620, 784); cc.quadraticCurveTo(960, 760, 1300, 784); cc.quadraticCurveTo(1410, 770, 1420, 830); cc.closePath(); }, [500, 760, 1420, 830], { solid: 1, line: 2 });
  eraseStroke(c, (cc) => { cc.moveTo(560, 818); cc.quadraticCurveTo(900, 800, 1360, 818); }, 2);
  // сосулька-игла дорисовывает последний завиток и уходит
  if (st.ic) { const [ix, iy, ia] = st.ic, ca = Math.cos(ia), sa = Math.sin(ia), L = 420; part(c, (cc) => { cc.moveTo(ix - ca * L - sa * 16, iy - sa * L + ca * 16); cc.lineTo(ix, iy); cc.lineTo(ix - ca * L + sa * 16, iy - sa * L - ca * 16); cc.closePath(); }, [ix - 600, iy - 600, ix + 600, iy + 600], { solid: 1, line: 2 }); eraseStroke(c, (cc) => { for (let i = 1; i < 6; i++) { const u = i * 0.15; cc.moveTo(ix - ca * L * u - sa * 6, iy - sa * L * u + ca * 6); cc.lineTo(ix - ca * L * (u + 0.07), iy - sa * L * (u + 0.07)); } }, 1.6); spark(c, ix, iy, 14, t, 3); }
}
// ---------- листки календаря: летят на камеру (экранные координаты) ----------
function drawSheet(c, x, y, s, rot, top, big, alpha = 1) {
  if (s <= 0.01) return;
  c.save(); c.translate(x, y); c.rotate(rot); c.scale(s, s); c.globalAlpha = alpha;
  const sh = (cc) => { cc.moveTo(-130, -160); for (let i = 0; i <= 8; i++) cc.lineTo(-130 + i * 32.5, -160 + (i % 2 ? 6 : 0)); cc.lineTo(130, 160); cc.lineTo(-130, 160); cc.closePath(); };
  eraseShape(c, sh); fillShape(c, sh); strokeShape(c, sh, 3);
  c.globalCompositeOperation = "destination-out"; c.fillStyle = "#000"; c.textAlign = "center"; c.textBaseline = "alphabetic";
  c.font = `bold ${top.length > 6 ? 40 : 46}px "STitle"`; c.fillText(top, 0, -82);
  c.font = `bold 150px "STitle"`; c.fillText(big, 0, 100);
  c.fillRect(-100, -66, 200, 4);
  c.globalCompositeOperation = "source-over"; c.restore();
}
// ---------- частицы: дождь, листья, снег ----------
function drawRain(c, t, a) {
  if (a <= 0.01) return;
  reset(c); c.strokeStyle = "#fff"; c.lineWidth = 1.6; c.globalAlpha = a * 0.55; c.beginPath();
  for (let i = 0; i < 220; i++) {
    const sp = 1500 + hash(i) * 600, x0 = hash(i * 1.7) * (W + 600), y = ((hash(i * 3.3) * (H + 200) + t * sp) % (H + 200)) - 100, x = x0 - (y * 0.32) - t * 120 % (W + 600);
    const xx = ((x % (W + 600)) + W + 600) % (W + 600) - 300;
    c.moveTo(xx, y); c.lineTo(xx - 9, y + 30);
  }
  c.stroke(); c.globalAlpha = 1;
}
function drawLeaves(c, t, a) {
  if (a <= 0.01) return;
  reset(c);
  for (let i = 0; i < 16; i++) {
    const sp = 260 + hash(i * 2.1) * 240, x = ((hash(i) * (W + 400) + t * sp) % (W + 400)) - 200, y = 120 + hash(i * 5.3) * 700 + Math.sin(t * 2 + i) * 60, r = t * (2 + hash(i) * 3) + i;
    c.save(); c.translate(x, y); c.rotate(r); c.scale(1, Math.cos(t * 3 + i)); c.globalAlpha = a * 0.85;
    strokeShape(c, (cc) => { cc.moveTo(-14, 0); cc.quadraticCurveTo(0, -10, 14, 0); cc.quadraticCurveTo(0, 10, -14, 0); cc.moveTo(-14, 0); cc.lineTo(14, 0); }, 1.8);
    c.restore();
  }
  c.globalAlpha = 1;
}
function drawSnow(c, t, a, big = 1) {
  if (a <= 0.01) return;
  reset(c); c.fillStyle = "#fff";
  for (let i = 0; i < 170; i++) {
    const sp = 70 + hash(i * 1.9) * 140, x = (hash(i * 4.3) * (W + 200) + Math.sin(t * 0.9 + i) * 40 + t * 30) % (W + 200) - 100, y = (hash(i * 8.1) * (H + 100) + t * sp) % (H + 100) - 50;
    const r = (1.2 + hash(i * 2.7) * 3.4) * big;
    c.globalAlpha = a * (0.5 + 0.5 * hash(i * 6.6));
    if (r > 3.6) snowflake(c, x, y, r * 1.8, 1.3); else { c.beginPath(); c.arc(x, y, r, 0, TAU); c.fill(); }
  }
  c.globalAlpha = 1;
}
// всплеск снега из-под плаща (экранные координаты)
function drawBurst(c, x, y, u) {
  if (u <= 0 || u >= 1) return;
  reset(c); c.fillStyle = "#fff";
  for (let i = 0; i < 60; i++) {
    const a = -Math.PI / 2 + (hash(i) - 0.5) * 2.6, d = easeOut(u) * (120 + hash(i * 3) * 380), gx = x + Math.cos(a) * d, gy = y + Math.sin(a) * d + u * u * 260;
    c.globalAlpha = 1 - u; c.beginPath(); c.arc(gx, gy, 2 + hash(i * 7) * 4, 0, TAU); c.fill();
  }
  c.globalAlpha = 1;
}
// переход: полоса штрихов иглой проходит по кадру слева направо; tc — середина
const SWATH = 0.5;
function swathX(t, tc) { return lerp(-700, W + 700, inv(tc - SWATH / 2, tc + SWATH / 2, t)); }
function drawSwath(c, t, tc) {
  const u = inv(tc - SWATH / 2, tc + SWATH / 2, t); if (u <= 0 || u >= 1) return;
  const x = swathX(t, tc);
  reset(c); c.strokeStyle = "#fff"; c.lineCap = "round";
  for (let i = 0; i < 46; i++) {
    const off = (i - 23) * 13 + (hash(i) - 0.5) * 8, y0 = -60 + hash(i * 2) * 120, len = 700 + hash(i * 3) * 600;
    c.lineWidth = 5 + hash(i * 5) * 7; c.globalAlpha = 0.85;
    c.beginPath(); c.moveTo(x + off + 300, y0); c.lineTo(x + off - 300 + (hash(i * 9) - 0.5) * 40, y0 + len); c.stroke();
  }
  c.globalAlpha = 1;
  spark(c, x + 320, 40 + u * 200, 30, t, 9);
}
function swathClip(c, t, tc, side) {
  // side = -1: слева от полосы (новая сцена), +1: справа (старая)
  const x = swathX(t, tc);
  c.beginPath();
  if (side < 0) { c.moveTo(-10, -10); c.lineTo(x + 300, -10); c.lineTo(x - 300, H + 10); c.lineTo(-10, H + 10); }
  else { c.moveTo(x + 300, -10); c.lineTo(W + 10, -10); c.lineTo(W + 10, H + 10); c.lineTo(x - 300, H + 10); }
  c.closePath(); c.clip();
}
