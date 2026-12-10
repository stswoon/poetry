// ---------- Интерфейс: караоке-субтитры, титр, счётчик кругов ----------
const SUB_Y = 1000, SUB_MAXW = 1540;
function subFont(px) { return `800 ${px}px MPR`; }
// разбить строку на 1–2 ряда под ширину
function layoutLine(g, L) {
  for (let px = 54; px >= 44; px -= 2) { g.font = subFont(px); const w = g.measureText(L.text).width; if (w <= SUB_MAXW) return { px, rows: [L.words] }; }
  const px = 50; g.font = subFont(px);
  const ws = L.words, total = g.measureText(L.text).width; let acc = 0, cut = 1;
  for (let i = 0; i < ws.length; i++) { acc += g.measureText(ws[i].w + " ").width; if (acc >= total / 2) { cut = i + 1; break; } }
  return { px, rows: [ws.slice(0, cut), ws.slice(cut)] };
}
const LAYOUT = {};
function drawSubs(g, t) {
  const ls = CFG.lines;
  let cur = null, a = 0;
  for (let i = 0; i < ls.length; i++) {
    const L = ls[i], next = ls[i + 1], e0 = next ? Math.min(next.s, L.e + 1.2) : L.e + 1.0;
    if (t >= L.s && t < e0) {
      const fade = Math.min(0.2, e0 - L.e);
      cur = L; a = fade > 0 ? clamp((e0 - t) / fade) : 1;
      break;
    }
  }
  if (!cur || a <= 0) return;
  reset(g);
  const lay = LAYOUT[cur.n] || (LAYOUT[cur.n] = layoutLine(g, cur));
  g.font = subFont(lay.px); g.textBaseline = "alphabetic"; g.lineJoin = "round";
  const rowH = lay.px * 1.22, y0 = SUB_Y - (lay.rows.length - 1) * rowH;
  g.globalAlpha = a;
  lay.rows.forEach((row, r) => {
    const txt = row.map((w) => w.w).join(" "), tw = g.measureText(txt).width;
    let x = 960 - tw / 2; const y = y0 + r * rowH;
    for (const w of row) {
      const ww = g.measureText(w.w).width, sp = g.measureText(" ").width;
      const on = clamp((t - w.s) / Math.max(0.12, Math.min(0.3, w.e - w.s)));
      const pop = on > 0 && on < 1 ? 1 + 0.08 * Math.sin(on * PI) : 1;
      g.save(); g.translate(x + ww / 2, y); g.scale(pop, pop);
      g.textAlign = "center";
      g.lineWidth = lay.px * 0.28; g.strokeStyle = INK; g.strokeText(w.w, 0, 0);
      g.fillStyle = "#ffffff"; g.fillText(w.w, 0, 0);
      if (on > 0) { g.save(); g.beginPath(); g.rect(-ww / 2 - 4, -lay.px, (ww + 8) * on, lay.px * 1.5); g.clip(); g.fillStyle = "#ffd84a"; g.fillText(w.w, 0, 0); g.restore(); }
      g.restore();
      x += ww + sp;
    }
  });
  g.globalAlpha = 1;
}
// аниме-заголовок: золотой градиент, белая и тёмная обводка, кадр без масштабирования в покое
function titlePlate(g, cx, cy, k, sub1, sub2, big = 210) {
  if (k <= 0) return;
  reset(g);
  g.translate(Math.round(cx), Math.round(cy));
  if (Math.abs(k - 1) > 0.002) g.scale(k, k);
  g.rotate(-0.035 * (1 - clamp(k)));
  // лента под подписью
  g.font = "800 48px MPR"; g.textAlign = "center"; g.textBaseline = "middle";
  const w1 = Math.max(g.measureText(sub1).width, sub2 ? g.measureText(sub2).width : 0) + 120;
  g.fillStyle = INK; g.beginPath(); g.moveTo(-w1 / 2 - 30, 136); g.lineTo(w1 / 2 + 30, 136); g.lineTo(w1 / 2, 198 + (sub2 ? 58 : 0)); g.lineTo(-w1 / 2, 198 + (sub2 ? 58 : 0)); g.closePath(); g.fill();
  g.fillStyle = "#c8323a"; g.beginPath(); g.moveTo(-w1 / 2 - 18, 144); g.lineTo(w1 / 2 + 18, 144); g.lineTo(w1 / 2 - 8, 190 + (sub2 ? 58 : 0)); g.lineTo(-w1 / 2 + 8, 190 + (sub2 ? 58 : 0)); g.closePath(); g.fill();
  g.fillStyle = "#fff6dc"; g.fillText(sub1, 0, 168); if (sub2) g.fillText(sub2, 0, 226);
  // главное слово
  g.font = `${big}px IMP`; g.lineJoin = "round";
  g.lineWidth = big * 0.2; g.strokeStyle = "#ffffff"; g.strokeText("ИЛИАДА", 0, 0);
  g.lineWidth = big * 0.09; g.strokeStyle = INK; g.strokeText("ИЛИАДА", 0, 0);
  const gr = g.createLinearGradient(0, -big * 0.45, 0, big * 0.45); gr.addColorStop(0, "#fff3a0"); gr.addColorStop(0.5, "#ffc23a"); gr.addColorStop(0.52, "#f08a1a"); gr.addColorStop(1, "#d0501a");
  g.fillStyle = gr; g.fillText("ИЛИАДА", 0, 0);
  reset(g);
}
// счётчик кругов
function lapBadge(g, t) {
  const E = EV;
  let n = 0, t0 = 0;
  if (t >= E.side0 && t < E.flash0) { n = 1; t0 = E.side0 + 0.3; }
  else if (t >= E.flash1 && t < E.race0) { n = 2; t0 = E.flash1 + 0.2; }
  if (!n) return;
  const big = spr(t, t0) * (1 - inv(t0 + 1.8, t0 + 2.2, t)), small = inv(t0 + 1.9, t0 + 2.3, t);
  if (big > 0.01) sfxWord(g, `КРУГ ${n}`, 960, 330, 170, "#ffd23a", -0.06, big);
  if (small > 0) { reset(g); g.globalAlpha = small; g.translate(150, 96); g.rotate(-0.05); g.fillStyle = INK; g.fillRect(-110, -44, 220, 88); g.fillStyle = "#c8323a"; g.fillRect(-102, -36, 204, 72);
    g.font = "64px IMP"; g.textAlign = "center"; g.textBaseline = "middle"; g.fillStyle = "#fff6dc"; g.fillText(`КРУГ ${n}`, 0, 3); reset(g); }
}
// счётчик на виде сверху
function lapCounter(g, t) {
  const E = EV;
  if (t < E.top0 + 0.2 || t > E.bogi - 0.3) return;
  const n = t >= E.lap3 ? 3 : t >= E.lap2 ? 2 : t >= E.lap1 ? 1 : 0;
  if (!n) return;
  const tk = [E.lap1, E.lap2, E.lap3][n - 1], k = spr(t, tk) * (1 - inv(E.bogi - 0.7, E.bogi - 0.3, t));
  sfxWord(g, `${n}`, 1640, 260, 220, "#ffd23a", 0.08, k);
  sfxWord(g, "КРУГ", 1640, 110, 80, "#ffffff", 0.08, k);
}
function drawUI(g, t) {
  const E = EV;
  // стартовый титр
  if (t < E.L1 + 0.6) {
    const k = spr(t, E.title) * (1 - easeIn(inv(E.L1 - 0.35, E.L1 + 0.4, t)));
    if (t > E.title && t < E.title + 0.6) speedLines(g, t, 1 - inv(E.title, E.title + 0.6, t), 960, 250, true);
    titlePlate(g, 960, 240, k, "Гомер · песнь XXII · отрывок", "перевод В. Вересаева");
  }
  lapBadge(g, t); lapCounter(g, t);
  if (t >= E.fin) {
    const k = spr(t, E.fin + 0.1);
    titlePlate(g, 960, 250, k, "Гомер · песнь XXII · отрывок", "перевод В. Вересаева", 230);
  }
  drawSubs(g, t);
}
