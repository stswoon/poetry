// ---------- Строки стиха: чёрная полоса лака внизу, игла процарапывает слова серебром под голос ----------
const LN = CFG.lines;
function lineWindow(i) {
  const l = LN[i], a = l.s - 0.1;
  const b = i < LN.length - 1 ? LN[i + 1].s - 0.16 : EV.fin - 0.15;
  return [a, b];
}
let VGRAD = null;
function drawVerse(g, t) {
  const fs = 64, cy = 978;
  for (let i = 0; i < LN.length; i++) {
    const [a, b] = lineWindow(i);
    if (t < a - 0.05 || t > b + 0.2) continue;
    const l = LN[i];
    reset(g);
    g.font = `${fs}px "SLine"`;
    const parts = l.words.map((w) => ({ ...w, wd: g.measureText(w.w).width }));
    const sp = g.measureText(" ").width, tw = parts.reduce((s, p) => s + p.wd, 0) + sp * (parts.length - 1);
    const inA = easeOut(inv(a - 0.05, a + 0.18, t)), out = easeIn(inv(b, b + 0.2, t));
    const pw = tw + 140, ph = 108, x0 = 960 - pw / 2;
    // полоса лака с рваным краем и тонкой серебряной риской по краю
    g.save(); g.globalAlpha = (1 - out) * inA; g.translate(0, (1 - inA) * 30 + out * 24);
    g.fillStyle = "rgba(10,10,13,0.94)"; g.beginPath();
    g.moveTo(x0, cy - ph / 2); for (let k = 0; k <= 24; k++) g.lineTo(x0 + k * pw / 24, cy - ph / 2 + (hash2(k, i) - 0.5) * 8);
    g.lineTo(x0 + pw + 6, cy); for (let k = 24; k >= 0; k--) g.lineTo(x0 + k * pw / 24, cy + ph / 2 + (hash2(k, i + 40) - 0.5) * 8); g.lineTo(x0 - 6, cy); g.closePath(); g.fill();
    g.strokeStyle = "rgba(220,226,234,0.55)"; g.lineWidth = 1.5; g.beginPath(); g.moveTo(x0 + 26, cy - ph / 2 + 12); g.lineTo(x0 + pw - 26, cy - ph / 2 + 12); g.moveTo(x0 + 26, cy + ph / 2 - 12); g.lineTo(x0 + pw - 26, cy + ph / 2 - 12); g.stroke();
    // слова: каждое процарапывается слева направо в момент, когда его произносят
    const tx = Math.round(960 - tw / 2), ty = Math.round(cy + fs * 0.32);
    const gr = g.createLinearGradient(0, ty - fs, 0, ty + 10); gr.addColorStop(0, "#ffffff"); gr.addColorStop(0.55, "#dfe5ec"); gr.addColorStop(1, "#a9b3c0");
    g.fillStyle = gr; g.textBaseline = "alphabetic";
    let x = tx, tip = null;
    for (const p of parts) {
      const d = Math.max(0.12, Math.min(0.3, p.e - p.s)), u = clamp((t - (p.s - 0.06)) / d);
      if (u > 0) {
        g.save(); g.beginPath(); g.rect(Math.round(x) - 4, ty - fs * 1.1, (p.wd + 10) * u, fs * 1.5); g.clip();
        g.fillText(p.w, Math.round(x), ty); g.restore();
        if (u < 1) tip = [x + p.wd * u, ty - fs * 0.3];
      }
      x += p.wd + sp;
    }
    g.restore();
    if (tip && out <= 0) { g.save(); g.fillStyle = "#fff"; spark(g, tip[0], tip[1], 9, t, i + 3); g.restore(); }
  }
}
