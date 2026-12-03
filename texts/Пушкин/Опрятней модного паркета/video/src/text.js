// ---------- Строки стиха: графит рукописным шрифтом внизу листа, слово за словом под голос ----------
const LN = CFG.lines;
function lineWindow(i) {
  const l = LN[i], a = l.s - 0.12;
  const b = i < LN.length - 1 ? LN[i + 1].s - 0.3 : EV.fin - 0.1;
  return [a, b];
}
const VFS = 76, VCY = 985;
let VMEAS = {};
// светлая полоса бумаги под строкой: рисунок под ней высветлен, края рваные
function verseBand(g, t) {
  let on = 0;
  for (let i = 0; i < LN.length; i++) { const [a, b] = lineWindow(i); on = Math.max(on, win(t, a - 0.1, b + 0.15, 0.2, 0.2)); }
  if (on <= 0) return;
  g.save(); g.globalAlpha = 0.9 * on; g.fillStyle = PAPER_PAT; PAPER_PAT.setTransform(new DOMMatrix());
  g.beginPath(); g.moveTo(0, VCY - 82);
  for (let k = 0; k <= 32; k++) g.lineTo(k * W / 32, VCY - 82 + (hash2(k, 5) - 0.5) * 10);
  g.lineTo(W, H); g.lineTo(0, H); g.closePath(); g.fill();
  g.restore();
}
function drawVerse(g, t) {
  verseBand(g, t);
  for (let i = 0; i < LN.length; i++) {
    const [a, b] = lineWindow(i);
    if (t < a - 0.05 || t > b + 0.18) continue;
    const l = LN[i];
    reset(g);
    g.font = `700 ${VFS}px "Caveat"`;
    if (!VMEAS[i]) {
      const parts = l.words.map((w) => ({ ...w, wd: g.measureText(w.w).width }));
      const sp = g.measureText(" ").width, tw = parts.reduce((s, p) => s + p.wd, 0) + sp * (parts.length - 1);
      VMEAS[i] = { parts, sp, tw };
    }
    const { parts, sp, tw } = VMEAS[i];
    const out = easeIn(inv(b, b + 0.16, t));
    const tx = Math.round(960 - tw / 2), ty = Math.round(VCY + VFS * 0.3 - out * 40);
    g.globalAlpha = 1 - out;
    g.fillStyle = "#2c2d35"; g.textBaseline = "alphabetic";
    let x = tx, tip = null;
    for (const p of parts) {
      const d = Math.max(0.14, Math.min(0.34, p.e - p.s)), u = clamp((t - (p.s - 0.08)) / d);
      if (u > 0) {
        g.save(); g.beginPath(); g.rect(Math.round(x) - 6, ty - VFS * 1.2, (p.wd + 12) * u, VFS * 1.6); g.clip();
        g.fillText(p.w, Math.round(x), ty); g.restore();
        if (u < 1) tip = [x + p.wd * u, ty - VFS * 0.25];
      }
      x += p.wd + sp;
    }
    g.globalAlpha = 1;
    if (tip && out <= 0) drawPencil(g, tip[0], tip[1], 0.9);
  }
}
// карандаш, который пишет: шестигранный, графитом
function drawPencil(g, x, y, s = 1, red = false) {
  g.save(); reset(g); g.translate(x, y); g.rotate(-0.95); g.scale(s, s); SC = 1;
  const body = [[0, 0], [22, -9], [190, -9], [190, 9], [22, 9]];
  g.fillStyle = PAPER_PAT; PAPER_PAT.setTransform(g.getTransform().inverse());
  g.beginPath(); body.forEach((p, i) => (i ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1]))); g.closePath(); g.fill();
  hatch(g, [[22, -9], [190, -9], [190, -3], [22, -3]], { gap: 3, a: 0.5, seed: 3 });
  if (red) hatch(g, [[22, -9], [190, -9], [190, 9], [22, 9]], { gap: 2.5, a: 0.85, seed: 8, red: true });
  hatch(g, [[0, 0], [22, -9], [22, 9]], { gap: 2.5, a: 0.3, seed: 4 });
  g.save(); g.fillStyle = red ? "#c42c26" : INK; g.beginPath(); g.moveTo(0, 0); g.lineTo(7, -3); g.lineTo(7, 3); g.closePath(); g.fill(); g.restore();
  pen(g, body, { w: 2, closed: true, seed: 5, p: 1, j: 0.4 });
  pen(g, [[22, 0], [190, 0]], { w: 1.2, a: 0.5, seed: 6, p: 1, j: 0.4 });
  pen(g, [[170, -9], [170, 9]], { w: 1.6, a: 0.8, seed: 7, p: 1, j: 0.4 });
  g.restore();
}
