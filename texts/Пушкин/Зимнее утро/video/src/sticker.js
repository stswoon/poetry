// ---------- Стикер: рисунок + белая вырубка по контуру + мягкая тень ----------
// Рисунок делается в своём холсте с центром (0,0), белая обводка — штамп силуэта по кругу.
const _stkCache = new Map();
const _pool = new Map();
function poolCanvas(S, slot) {
  const k = S + ":" + slot;
  if (!_pool.has(k)) _pool.set(k, mk(S, S));
  const c = _pool.get(k); const cg = c.getContext("2d"); reset(cg); cg.clearRect(0, 0, S, S);
  return c;
}
function stickerImg(key, size, draw, R = 12) {
  if (key && _stkCache.has(key)) return _stkCache.get(key);
  const S = Math.ceil(size + 2 * R + 10);
  const a = key ? mk(S, S) : poolCanvas(S, "a"), ag = a.getContext("2d");
  reset(ag); ag.translate(S / 2, S / 2); draw(ag); reset(ag);
  const s = key ? mk(S, S) : poolCanvas(S, "s"), sg = s.getContext("2d");
  sg.drawImage(a, 0, 0); sg.globalCompositeOperation = "source-in"; sg.fillStyle = "#ffffff"; sg.fillRect(0, 0, S, S); reset(sg);
  const o = key ? mk(S, S) : poolCanvas(S, "o"), og = o.getContext("2d");
  for (const r of [R, R * 0.66, R * 0.33]) for (let i = 0; i < 24; i++) { const an = (i / 24) * TAU; og.drawImage(s, Math.cos(an) * r, Math.sin(an) * r); }
  og.drawImage(a, 0, 0);
  if (key) _stkCache.set(key, o);
  return o;
}
// нарисовать стикер сразу (кадр анимированного стикера живёт до следующего вызова)
function stk(g, key, size, draw, x, y, scale = 1, rot = 0, alpha = 1, R = 12) {
  if (scale <= 0.002 || alpha <= 0.002) return;
  const img = stickerImg(key, size, draw, R);
  g.save(); g.translate(x, y); g.rotate(rot); g.scale(scale, scale); g.globalAlpha *= alpha;
  g.shadowColor = "rgba(40,30,110,0.30)"; g.shadowBlur = 28; g.shadowOffsetY = 14;
  g.drawImage(img, -img.width / 2, -img.height / 2);
  g.restore();
}
// анимированный стикер «на двойках»: кадр цикла кэшируется по номеру фазы
function stkLoop(g, name, size, period, drawAt, t, x, y, scale = 1, rot = 0, alpha = 1, R = 12) {
  const n = Math.max(1, Math.round(period * FPS_D));
  const i = Math.floor(t * FPS_D + 1e-6) % n;
  stk(g, name + "@" + i, size, (c) => drawAt(c, i / n), x, y, scale, rot, alpha, R);
}
// общие кисти плоской стикерной графики
function fillC(g, col) { g.fillStyle = col; g.fill(); }
function strokeC(g, col, w) { g.strokeStyle = col; g.lineWidth = w; g.stroke(); }
function circ(g, x, y, r) { g.beginPath(); g.arc(x, y, r, 0, TAU); }
function ellp(g, x, y, rx, ry, a = 0) { g.beginPath(); g.ellipse(x, y, Math.max(0.1, rx), Math.max(0.1, ry), a, 0, TAU); }
// блик: светлая дуга сверху-слева, как на виниловой наклейке
function gloss(g, x, y, rx, ry, a = 0.35) { g.save(); g.globalAlpha *= a; ellp(g, x, y, rx, ry, -0.5); fillC(g, "#ffffff"); g.restore(); }
// искра-звёздочка (блеск снега, звезда севера)
function spark(g, x, y, r, col = "#ffffff") {
  g.beginPath(); g.moveTo(x, y - r); g.quadraticCurveTo(x, y, x + r, y); g.quadraticCurveTo(x, y, x, y + r); g.quadraticCurveTo(x, y, x - r, y); g.quadraticCurveTo(x, y, x, y - r);
  fillC(g, col);
}
// надпись-наклейка внутри стикера: жирный текст с контрастной обводкой
function stkText(g, txt, x, y, px, fill, stroke, w = 12) {
  g.font = font(px, 800); g.textAlign = "center"; g.textBaseline = "middle"; g.lineJoin = "round";
  g.strokeStyle = stroke; g.lineWidth = w; g.strokeText(txt, x, y); g.fillStyle = fill; g.fillText(txt, x, y);
}
