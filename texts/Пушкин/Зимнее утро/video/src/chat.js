// ---------- Режиссура: что в чате, когда раскрываются вложения, какие стикеры под слова ----------
const LN = CFG.lines; // [{n, st, text, s, e, words}]
const L = (n) => LN[n - 1].s, E = (n) => LN[n - 1].e;
const V0 = CFG.v0;
const T_OPEN = V0 - 0.75;                       // чат раскрывается из уведомления
const P1 = { show: E(6) + 0.15, open: L(7) - 0.45, close: Math.max(E(11) + 0.05, L(12) - 0.45) };            // фото «вчера»
const P2 = { show: EV.okno + 0.15, open: Math.max(EV.okno + 0.6, L(13) - 0.4), close: E(18) + 0.35 };          // живое фото утра
const POLL = { show: E(24) - 0.05, vote: E(24) + 0.3 };
const GEO = { show: E(24) + 0.75, open: Math.max(E(24) + 1.15, L(25) - 0.35), close: E(30) + 0.2 };          // геопозиция
const HEART_IN = E(30) + 0.55, CARD = EV.fin;

// история чата: элементы в порядке отправки
const ITEMS = [];
for (let n = 1; n <= 6; n++) ITEMS.push({ kind: "line", n, t: L(n) - 0.08, h: BUB_H });
ITEMS.push({ kind: "photo", id: 1, t: P1.show, h: 330, w: 560 });
for (let n = 7; n <= 12; n++) ITEMS.push({ kind: "line", n, t: L(n) - 0.08, h: BUB_H });
ITEMS.push({ kind: "photo", id: 2, t: P2.show, h: 330, w: 560 });
for (let n = 13; n <= 24; n++) ITEMS.push({ kind: "line", n, t: L(n) - 0.08, h: BUB_H });
ITEMS.push({ kind: "poll", t: POLL.show, h: 330 });
ITEMS.push({ kind: "geo", t: GEO.show, h: 330, w: 560 });
for (let n = 25; n <= 30; n++) ITEMS.push({ kind: "line", n, t: L(n) - 0.08, h: BUB_H });
ITEMS.push({ kind: "heart", t: HEART_IN, h: 220 });
const BOTTOM = 1046;

// стикеры на левой «сцене»: [появление, уход, рисунок]
const STAGE = [
  { a: T_OPEN + 0.35, b: EV.moroz - 0.25, key: null, size: 320, draw: (g, u, t) => { g.save(); g.rotate(Math.sin(t * 9) * 0.12); g.scale(1.1, 1.1); pushkinHead(g, { mouth: "open" }); g.restore(); }, x: 360, y: 600, s: 1.0 },
  { a: EV.solnce - 0.1, b: L(2) - 0.1, key: "sun", size: 380, per: 2, draw: stSun, x: 380, y: 560, s: 1.2 },
  { a: EV.moroz - 0.05, b: L(2) - 0.15, over: true, key: "frost", size: 380, per: 2, draw: stFrost, x: 250, y: 850, s: 0.72, r: -0.15 },
  { a: L(2) - 0.05, b: L(3) - 0.1, key: "sleep", size: 420, per: 1.6, draw: stSleeper, x: 360, y: 600, s: 1.15 },
  { a: EV.pora - 0.05, b: L(4) - 0.1, key: "alarm", size: 380, per: 0.6, draw: stAlarm, x: 360, y: 590, s: 1.15 },
  { a: L(4) - 0.05, b: L(5) - 0.1, key: null, size: 400, draw: (g, u, t) => stEyes(g, ease(inv(EV.otkroy, EV.vzory + 0.3, t))), x: 360, y: 600, s: 1.15 },
  { a: L(5) - 0.05, b: L(6) - 0.1, key: null, size: 380, draw: (g, u, t) => stDawn(g, (t * 0.5) % 1, easeOut(inv(L(5), L(6) + 0.2, t))), x: 360, y: 600, s: 1.25 },
  { a: L(6) - 0.05, b: P1.open, key: "star", size: 380, per: 2.5, draw: stStar, x: 360, y: 600, s: 1.15 },
  { a: L(12) + 0.1, b: P2.open, key: null, size: 360, draw: (g, u, t) => stWindow(g, easeOut(inv(EV.okno - 0.2, EV.okno + 0.6, t))), x: 360, y: 600, s: 1.25 },
  { a: L(19) - 0.05, b: EV.ozarena - 0.1, key: "amber", size: 380, per: 2, draw: stAmber, x: 360, y: 600, s: 1.2 },
  { a: EV.ozarena - 0.05, b: L(22) - 0.1, key: null, size: 420, draw: (g, u, t) => stStove(g, (t * 1.3) % 1, Math.max(win(t, EV.treskom - 0.1, EV.treskom + 0.7, 0.1, 0.4), win(t, EV.treshit - 0.1, EV.pech + 0.6, 0.1, 0.4))), x: 360, y: 640, s: 1.12 },
  { a: EV.treshit - 0.05, b: EV.pech + 0.5, over: true, key: "tresk", size: 400, per: 1, draw: stTresk, x: 470, y: 330, s: 0.8, r: -0.12 },
  { a: L(22) - 0.05, b: L(23) - 0.1, key: null, size: 440, draw: (g, u, t) => stThink(g, (t * 0.8) % 1), x: 380, y: 620, s: 1.1 },
  { a: L(23) - 0.05, b: GEO.open, key: "mare", size: 440, per: 0.8, draw: stMare, x: 370, y: 610, s: 1.15 },
];
{ let prevB = -1; for (const st of STAGE) { if (st.over) continue; if (prevB > 0) st.a = Math.max(st.a, prevB + 0.24); prevB = st.b; } }

// камера по вложениям — по словам строк
function camBlizzard(t) {
  return {
    x: keys(t, [[L(7), 0], [EV.mgla, 160], [EV.luna, 480], [E(10), 470], [EV.pechalnaya - 0.2, -400], [P1.close, -400]]),
    y: keys(t, [[L(7), 0], [EV.mgla, -200], [EV.luna, -230], [E(10), -220], [EV.pechalnaya - 0.2, 200], [P1.close, 200]]),
    z: keys(t, [[L(7), 1.0], [EV.mgla, 1.2], [EV.luna, 1.55], [E(10), 1.45], [EV.pechalnaya - 0.2, 1.55], [P1.close, 1.6]]),
  };
}
function camMorning(t) {
  return {
    x: keys(t, [[L(13), 0], [EV.les - 0.3, 0], [EV.les + 0.2, 160], [EV.el - 0.3, 140], [EV.el + 0.2, -560], [EV.rechka - 0.3, -520], [EV.rechka + 0.3, -260]]),
    y: keys(t, [[P2.open, -160], [L(13) + 0.6, -60], [EV.kovrami, 300], [EV.blestya, 360], [EV.les - 0.3, 330], [EV.les + 0.2, 140], [EV.el - 0.3, 160], [EV.el + 0.2, 380], [EV.rechka - 0.3, 360], [EV.rechka + 0.3, 800]]),
    z: keys(t, [[P2.open, 1], [EV.blestya, 1.08], [EV.les + 0.2, 1.25], [EV.el + 0.2, 1.2], [EV.rechka - 0.3, 1.25], [EV.rechka + 0.3, 1.3]]),
  };
}

// раскрытие вложения: прямоугольник от миниатюры к экрану
function expandRect(k, from) {
  return { x: lerp(from.x, 0, k), y: lerp(from.y, 0, k), w: lerp(from.w, W, k), h: lerp(from.h, H, k), r: lerp(30, 0, k) };
}
function drawFull(g, rect, fn) {
  g.save(); rr(g, rect.x, rect.y, rect.w, rect.h, rect.r); g.clip();
  g.translate(rect.x, rect.y); g.scale(rect.w / W, rect.h / H); fn(g);
  g.restore();
}
function curLine(t, a, b) { // номер строки, которая звучит или только что прозвучала, из диапазона a…b
  let cur = 0; for (let n = a; n <= b; n++) if (t >= L(n) - 0.08) cur = n; return cur;
}
function captionFor(g, t, a, b) {
  const n = curLine(t, a, b); if (!n) return;
  const kc = spr(t, L(n) - 0.08, 0.7), prev = n > a ? LN[n - 2].text : null;
  caption(g, LN[n - 1].text, prev, kc, 1);
}
function topPill(g, txt, k, live) {
  if (k <= 0.01) return;
  g.save(); g.globalAlpha = clamp((k - 0.55) * 2.2); g.font = font(30, 800); const w = g.measureText(txt).width + (live ? 90 : 60);
  rr(g, 40, 34, w, 64, 32); fillC(g, "rgba(10,14,40,0.55)");
  g.fillStyle = "#ffffff"; g.textBaseline = "middle"; g.textAlign = "left"; g.fillText(txt, live ? 100 : 70, 67);
  if (live) { circ(g, 72, 66, 11); fillC(g, `rgba(255,70,90,${0.55 + 0.45 * Math.sin(NOW * 6)})`); }
  g.restore();
}

// миниатюры вложений (тот же рисунок, что и на весь экран)
const THUMB = {
  1: (g, w, h, t) => { g.save(); g.scale(w / W, h / H); blizzardScene(g, t, { x: 0, y: 0, z: 1 }, 0.4); g.restore(); },
  2: (g, w, h, t) => { g.save(); g.scale(w / W, h / H); morningScene(g, t, { x: 0, y: -60, z: 1 }, 1); g.restore(); },
  geo: (g, w, h, t) => { g.save(); g.scale(w / W, h / H); mapScene(g, t, 0, [0, 0, 0], 0); g.restore(); },
};

// положения элементов чата: нижняя кромка каждого (стек снизу, новые толкают старые вверх)
function layout(t) {
  const out = []; let y = BOTTOM;
  for (let i = ITEMS.length - 1; i >= 0; i--) {
    const it = ITEMS[i]; if (t < it.t) continue;
    const k = spr(t, it.t, 0.8);
    out.push({ it, yb: y, k });
    y -= (it.h + BUB_GAP) * clamp(k * 1.2);
    if (y < -400) break;
  }
  return out;
}

function drawChat(g, t) {
  const warm = ease(inv(EV.yantarnym - 0.2, EV.ozarena, t)) * (1 - ease(inv(GEO.open, GEO.open + 0.6, t)));
  wallpaper(g, t, warm);
  // сцена стикеров слева
  for (const s of STAGE) {
    if (t < s.a || t > s.b + 0.4) continue;
    const k = pop(t, s.a, s.b, 0.8); if (k <= 0) continue;
    const wig = Math.sin(t * 2.2 + s.a) * 0.04 + (s.r || 0);
    if (s.key) stkLoop(g, s.key, s.size, s.per, (c, u) => s.draw(c, u, t), t, s.x, s.y + Math.sin(t * 1.6 + s.a) * 8, s.s * k, wig);
    else stk(g, null, s.size, (c) => s.draw(c, (t % 2) / 2, t), s.x, s.y + Math.sin(t * 1.6 + s.a) * 8, s.s * k, wig);
  }
  // вибрация на «Пора, красавица, проснись»
  const shake = win(t, EV.pora - 0.05, EV.pora + 0.5, 0.05, 0.2) * Math.sin(t * 70) * 10;
  g.save(); g.translate(shake, 0);
  const cur = curLine(t, 1, 30);
  for (const { it, yb, k } of layout(t)) {
    if (yb < 120) continue;
    if (it.kind === "line") {
      const n = it.n, hl = n === cur && t < E(n) + 0.4 ? win(t, L(n) - 0.1, E(n) + 0.4, 0.15, 0.3) : 0;
      bubble(g, LN[n - 1].text, yb, k, { read: t > EV.yavis || n > 6, hl, react: n === 2 ? spr(t, EV.dremlesh + 0.2, 0.6) : 0, time: n <= 6 ? "08:01" : n <= 18 ? "08:02" : "08:03" });
    } else if (it.kind === "photo") {
      photoBubble(g, yb, k, it.w, it.h, it.id === 1 ? "вчера, 21:40" : "сейчас · живое фото", (c, w, h) => THUMB[it.id](c, w, h, t));
    } else if (it.kind === "geo") {
      photoBubble(g, yb, k, it.w, it.h, "Геопозиция · в реальном времени", (c, w, h) => THUMB.geo(c, w, h, t));
    } else if (it.kind === "poll") {
      pollCard(g, yb, k, easeOut(inv(POLL.vote, POLL.vote + 0.7, t)));
    } else if (it.kind === "heart") {
      bubbleIn(g, yb, k, 240, 210, (c, x, y, w, h) => { stk(c, null, 300, (cc) => stHeart(cc, (t * 0.8) % 1), x + w / 2, y + h / 2 + 6, 0.62); });
    }
  }
  // «печатает…» у собеседницы перед ответом
  if (t > HEART_IN - 0.9 && t < HEART_IN) typingIn(g, t, BOTTOM, spr(t, HEART_IN - 0.9, 0.5));
  g.restore();
  const online = ease(inv(EV.yavis - 0.1, EV.yavis + 0.3, t));
  const typing = (t > EV.znaesh && t < EV.zaprech + 0.3) || (t > HEART_IN - 0.9 && t < HEART_IN) ? 1 : 0;
  g.save(); g.translate(shake * 0.5, 0);
  header(g, t, { online, typing, eyes: t < EV.otkroy ? 0 : ease(inv(EV.otkroy, EV.vzory + 0.3, t)) });
  g.restore();
}

// где лежит миниатюра вложения в чате прямо сейчас (для раскрытия)
function thumbRect(t, kind, id) {
  for (const { it, yb } of layout(t)) if (it.kind === kind && (it.id === id || kind === "geo")) return { x: CH_R - it.w + 10, y: yb - it.h + 10, w: it.w - 20, h: it.h - 20 };
  return { x: CH_R - 560, y: BOTTOM - 330, w: 540, h: 310 };
}
function fullK(t, P) { return Math.min(SOFT(clamp((t - P.open) / 0.7)), 1 - easeIO(inv(P.close, P.close + 0.55, t))); }

function drawFinalCard(g, t) {
  const k = spr(t, CARD, 1);
  if (k <= 0.001) return;
  g.save(); g.globalAlpha = clamp(k * 2) * 0.62; g.fillStyle = "#1a1640"; g.fillRect(0, 0, W, H); g.restore();
  g.save(); g.translate(W / 2, 560); g.scale(lerp(0.5, 1, k), lerp(0.5, 1, k)); g.globalAlpha = clamp(k * 1.8);
  g.shadowColor = "rgba(20,20,80,0.35)"; g.shadowBlur = 50; g.shadowOffsetY = 20;
  rr(g, -620, -260, 1240, 520, 70); fillC(g, "#ffffff"); g.shadowColor = "transparent";
  g.textAlign = "center"; g.textBaseline = "middle";
  g.font = font(160, 800); const gr = g.createLinearGradient(-500, -120, 500, 60); gr.addColorStop(0, "#3d7bff"); gr.addColorStop(1, "#b05cff");
  g.fillStyle = gr; g.fillText("Зимнее утро", 0, -50);
  g.font = font(60, 800); g.fillStyle = INK; g.fillText("А. С. Пушкин · 1829", 0, 110);
  g.restore();
  stkLoop(g, "sunC", 380, 2, stSun, t, W / 2 - 600, 300, 0.62 * k, -0.2);
  stkLoop(g, "frostC", 380, 2, stFrost, t, W / 2 + 620, 800, 0.5 * k, 0.15);
  stk(g, "teamC", 760, (c) => { c.scale(0.8, 0.8); c.translate(-40, 150); team(c, 0, 0.3); }, W / 2 + 470, 330, 0.55 * k, 0.04);
}

function drawFrame(g, t) {
  if (t < V0 - 0.2) {
    // экран блокировки → касание уведомления → чат вырастает из баннера
    lockScreen(g, t, spr(t, 0.45, 0.9), clamp((t - (T_OPEN - 0.35)) / 0.5));
    if (t > T_OPEN) {
      const k = SOFT(clamp((t - T_OPEN) / 0.6));
      const from = { x: W / 2 - 490, y: 520, w: 980, h: 170 };
      const r = expandRect(k, from);
      drawFull(g, r, (c) => drawChat(c, t));
    }
    return;
  }
  drawChat(g, t);
  // вложения на весь экран
  const k1 = t > P1.open - 0.01 && t < P1.close + 0.6 ? fullK(t, P1) : 0;
  if (k1 > 0.001) {
    drawFull(g, expandRect(k1, thumbRect(t, "photo", 1)), (c) => blizzardScene(c, t, camBlizzard(t), win(t, EV.luna - 0.3, E(10) + 0.5, 0.4, 0.6)));
    topPill(g, "Фото · вчера, 21:40", k1, false); if (k1 > 0.6 && t < P1.close) captionFor(g, t, 7, 11);
  }
  const k2 = t > P2.open - 0.01 && t < P2.close + 0.6 ? fullK(t, P2) : 0;
  if (k2 > 0.001) {
    drawFull(g, expandRect(k2, thumbRect(t, "photo", 2)), (c) => morningScene(c, t, camMorning(t), 1));
    topPill(g, "Живое фото · сейчас", k2, true); if (k2 > 0.6 && t < P2.close) captionFor(g, t, 13, 18);
  }
  const k3 = t > GEO.open - 0.01 && t < GEO.close + 0.6 ? fullK(t, GEO) : 0;
  if (k3 > 0.001) {
    const u = inv(L(25) - 0.2, E(30) + 0.1, t), A = 0.06, B = 0.07, AR = 1 - A / 2 - B / 2;
    const prog = clamp((u < A ? (u * u) / (2 * A) : u < 1 - B ? A / 2 + (u - A) : A / 2 + (1 - B - A) + B / 2 - ((1 - u) * (1 - u)) / (2 * B)) / AR);
    const p = routeAt(prog), camX = clamp(p[0] - 760, 0, MAP_W - W);
    const pins = [spr(t, EV.polya, 0.7), spr(t, EV.lesa, 0.7), spr(t, EV.bereg, 0.7)];
    drawFull(g, expandRect(k3, thumbRect(t, "geo")), (c) => mapScene(c, t, prog, pins, camX));
    topPill(g, "Геопозиция · в реальном времени", k3, true); if (k3 > 0.6 && t < GEO.close) captionFor(g, t, 25, 30);
  }
  drawFinalCard(g, t);
}
