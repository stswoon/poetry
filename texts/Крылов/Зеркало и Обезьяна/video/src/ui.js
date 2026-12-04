// ---------- Интерфейс: блочное название, окно диалога, значки над головами ----------
const FONT = (px) => `${px}px AB`;
// блочные буквы: торец (сдвиги без размытия), контур, лицо; в покое — целые координаты
function blockText(g, txt, x, y, size, front = "#ffe14d", side = "#b26b12", outline = "#3a1d05", depth = 0.13) {
  g.font = FONT(size); g.textBaseline = "alphabetic"; g.lineJoin = "round";
  const dpx = Math.round(size * depth);
  for (let d = dpx; d > 0; d--) { g.fillStyle = side; g.fillText(txt, x + Math.round(d * 0.7), y + d); }
  g.lineWidth = Math.max(4, size * 0.1); g.strokeStyle = outline; g.strokeText(txt, x, y);
  g.fillStyle = front; g.fillText(txt, x, y);
}
// название: буквы падают сверху по одной и подпрыгивают; out — улетают вверх
function drawTitle(g, t, tIn, tOut, opt = {}) {
  if (t < tIn || t > tOut + 1.2) return;
  const size = opt.size || 112, x0 = opt.x ?? 70, y0 = opt.y ?? 158, gap = Math.round(size * 1.02);
  const rows = [["ЗЕРКАЛО", 0], ["И ОБЕЗЬЯНА", 1]];
  let k = 0;
  g.font = FONT(size);
  for (const [word, r] of rows) {
    let x = x0;
    for (const ch of word) {
      const w = g.measureText(ch).width;
      if (ch !== " ") {
        const ti = tIn + k * 0.06, u = spr(t, ti, 0.8);
        let dy = (1 - u) * -520, a = clamp((t - ti) / 0.12);
        if (t > tOut) { const v = easeIn((t - tOut - k * 0.025) / 0.7); dy = -v * 900; }
        if (a > 0) { g.globalAlpha = a; blockText(g, ch, Math.round(x), Math.round(y0 + r * gap + dy), size); g.globalAlpha = 1; }
        k++;
      }
      x += w;
    }
  }
  // автор
  const ua = spr(t, tIn + 0.9, 0.7);
  if (ua > 0.01) {
    let dx = (1 - ua) * -600; if (t > tOut) dx -= easeIn((t - tOut) / 0.6) * 900;
    const s = Math.round(size * 0.36);
    g.font = FONT(s); g.lineJoin = "round"; g.lineWidth = Math.round(s * 0.2); g.strokeStyle = "#2d4a12";
    const tx = Math.round(x0 + 6 + dx), ty = Math.round(y0 + gap + size * 0.62 + s);
    g.strokeText("И. А. КРЫЛОВ · 1815", tx, ty); g.fillStyle = "#ffffff"; g.fillText("И. А. КРЫЛОВ · 1815", tx, ty);
  }
}
// ---------- окно диалога ----------
// группы строк в одном окне: [строки, кто говорит]
const GROUPS = [[[1, 2], ""], [[3, 4], "Мартышка"], [[5, 6], "Мартышка"], [[7, 8], "Мартышка"], [[9, 10], "Мартышка"], [[11, 12], "Мишка"], [[13, 14], ""], [[15, 16], ""], [[17, 18], ""], [[19, 20], ""]];
const LN = (n) => CFG.lines[n - 1];
function wrapFit(g, txt, maxW, px) { g.font = FONT(px); let w = g.measureText(txt).width; while (w > maxW && px > 30) { px -= 1; g.font = FONT(px); w = g.measureText(txt).width; } return px; }
function drawDialog(g, t) {
  let grp = null;
  for (const G of GROUPS) { const a = LN(G[0][0]).s - 0.15, b = G === GROUPS[GROUPS.length - 1] ? LN(20).e + 1.4 : LN(GROUPS[GROUPS.indexOf(G) + 1][0][0]).s - 0.15; if (t >= a && t < b) grp = { G, a, b }; }
  if (!grp) return;
  const [ns, who] = grp.G;
  const u = spr(t, LN(1).s - 0.15, 0.6), out = grp.G === GROUPS[GROUPS.length - 1] ? 1 - ease(inv(grp.b - 0.4, grp.b, t)) : 1;
  const BW = 1640, BH = 176, bx = Math.round((W - BW) / 2), by = Math.round(H - BH - 26 + (1 - u) * 60 + (1 - out) * 80);
  g.globalAlpha = clamp(u * 1.5) * out;
  // плашка с пиксельной рамкой
  g.fillStyle = "rgba(18,30,10,0.84)"; g.fillRect(bx, by, BW, BH);
  g.fillStyle = "#e9d37a"; g.fillRect(bx, by, BW, 6); g.fillRect(bx, by + BH - 6, BW, 6); g.fillRect(bx, by, 6, BH); g.fillRect(bx + BW - 6, by, 6, BH);
  g.fillStyle = "#9c7a2c"; [[bx, by], [bx + BW - 12, by], [bx, by + BH - 12], [bx + BW - 12, by + BH - 12]].forEach(([x, y]) => g.fillRect(x, y, 12, 12));
  if (who) {
    g.font = FONT(34); const tw = g.measureText(who).width;
    g.fillStyle = who === "Мишка" ? "#7a4a26" : "#d9831f"; g.fillRect(bx + 30, by - 50, tw + 40, 56);
    g.fillStyle = "#2a1a08"; g.fillRect(bx + 30, by + 2, tw + 40, 4);
    g.fillStyle = "#ffffff"; g.textBaseline = "middle"; g.fillText(who, bx + 50, by - 21);
  }
  // строки
  const pxBase = 48, lineH = 70;
  ns.forEach((n, k) => {
    const L = LN(n); if (t < L.s - 0.12) return;
    const ul = spr(t, L.s - 0.12, 0.5);
    const px = wrapFit(g, L.text, BW - 90, pxBase);
    g.font = FONT(px); g.textBaseline = "middle";
    const full = g.measureText(L.text.replace("\u0301", "")).width;
    let x = Math.round(W / 2 - full / 2); const y = Math.round(by + 52 + k * lineH + (1 - ul) * 18);
    g.globalAlpha = clamp(ul * 1.6) * out;
    const parts = L.text.split(" ");
    const wordsT = L.words.filter((w) => /[а-яёa-z]/i.test(w.w));
    parts.forEach((wd, i) => {
      const info = L.words[i]; const said = t >= info.s - 0.04;
      const k = wordsT.indexOf(info), nextS = k >= 0 && k + 1 < wordsT.length ? wordsT[k + 1].s : Infinity;
      const now = said && t < Math.min(info.e + 0.08, nextS - 0.04);
      g.fillStyle = said ? (now ? "#ffe14d" : "#ffffff") : "rgba(255,255,255,0.45)";
      const ai = wd.indexOf("\u0301");
      if (ai < 0) g.fillText(wd, x, y);
      else { // знак ударения рисуем сами: в шрифте его нет
        const plain = wd.replace("\u0301", "");
        g.fillText(plain, x, y);
        const x0 = x + g.measureText(plain.slice(0, ai - 1)).width, cw = g.measureText(plain[ai - 1]).width;
        const cx = x0 + cw * 0.5, top = y - px * 0.36;
        g.beginPath(); g.moveTo(cx - px * 0.06, top); g.lineTo(cx + px * 0.1, top - px * 0.22); g.lineTo(cx + px * 0.21, top - px * 0.17); g.lineTo(cx + px * 0.04, top + px * 0.04); g.closePath(); g.fill();
      }
      x += g.measureText(wd.replace("\u0301", "") + " ").width;
    });
  });
  g.globalAlpha = 1;
}
// ---------- значки над головами ----------
function pixIcon(g, p, kind, s, a = 1) {
  const q = screenAt(p); if (!q.ok || a <= 0) return;
  const k = Math.max(4, Math.round(q.k * 0.075 * s));
  const maps = {
    "!": ["011", "011", "011", "011", "000", "011"],
    "?": ["1110", "0001", "0110", "0100", "0000", "0100"],
    "…": ["00000", "00000", "00000", "00000", "00000", "10101"],
    "♥": ["01010", "11111", "11111", "01110", "00100"],
  };
  const m = maps[kind]; const w = m[0].length * k, h = m.length * k;
  const x0 = Math.round(q.x - w / 2), y0 = Math.round(q.y - h);
  g.globalAlpha = a;
  g.fillStyle = "#1c1c1c"; g.fillRect(x0 - k, y0 - k, w + 2 * k, h + 2 * k);
  g.fillStyle = kind === "♥" ? "#ff5a7a" : "#ffffff"; g.fillRect(x0 - k + 2, y0 - k + 2, w + 2 * k - 4, h + 2 * k - 4);
  g.fillStyle = kind === "♥" ? "#ffffff" : "#1c1c1c";
  m.forEach((row, j) => [...row].forEach((c, i) => { if (c === "1") g.fillRect(x0 + i * k, y0 + j * k, k, k); }));
  g.globalAlpha = 1;
}
// облачко-совет над Мишкой (2D пиксельное): зеркало и стрелка «на себя»; rip 0…1 — рассыпается кубиками
function adviceBubble(g, p, a, rip) {
  const q = screenAt(p); if (!q.ok || a <= 0) return;
  const k = Math.max(6, Math.round(q.k * 0.1));
  const cols = 22, rows = 14, x0 = Math.round(q.x - cols * k / 2), y0 = Math.round(q.y - rows * k);
  const cell = (i, j) => {
    const inEll = ((i - 10.5) / 11) ** 2 + ((j - 6) / 6.2) ** 2 < 1;
    if (!inEll) return null;
    const edge = ((i - 10.5) / 10) ** 2 + ((j - 6) / 5.3) ** 2 >= 1;
    if (edge) return "#1c1c1c";
    if (i >= 7 && i <= 13 && j >= 2 && j <= 10) return i === 7 || i === 13 || j === 2 || j === 10 ? "#e2b03a" : "#a9dcf5";
    if (i >= 9 && i <= 11 && j >= 4 && j <= 7) return "#8f5730";
    return "#ffffff";
  };
  for (let j = 0; j < rows + 3; j++) for (let i = 0; i < cols; i++) {
    let c = j < rows ? cell(i, j) : null;
    if (j >= rows && i >= 4 && i <= 6 && j - rows <= 2 && i - 4 === j - rows) c = "#ffffff";
    if (!c) continue;
    const hdi = hash3(i, j, 3), fall = clamp((rip - hdi * 0.5) / 0.5);
    const dx = (hdi - 0.5) * 260 * fall, dy = fall * fall * 520;
    g.globalAlpha = a * (1 - fall);
    g.fillStyle = c; g.fillRect(x0 + i * k + dx, y0 + j * k + dy, k, k);
  }
  g.globalAlpha = 1;
}
// облачная шторка между мирами (пиксельные облака заполняют экран)
function cloudWipe(g, u) {
  if (u <= 0 || u >= 1) return;
  const cover = Math.sin(u * PI);
  const k = 48;
  for (let j = 0; j < H / k + 1; j++) for (let i = 0; i < W / k + 1; i++) {
    const h = hash3(i, j, 11), th = (Math.abs(i * k - W / 2) / W) * 0.6 + h * 0.4;
    if (cover > th) { g.fillStyle = h < 0.3 ? "#e8f3fb" : "#ffffff"; g.fillRect(i * k, j * k, k, k); }
  }
}
