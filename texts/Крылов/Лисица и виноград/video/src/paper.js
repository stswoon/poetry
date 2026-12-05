// ---------- Бумага: рваный край, зерно, тень от листа к листу ----------
// Каждая деталь — отдельный кусок бумаги: контур с мелкой неровностью, заливка, фактура (multiply), светлая кромка среза,
// мягкая тень вниз-вправо. Фактура привязана к локальным координатам куска и едет вместе с ним.
let PAPER_TEX = null;
const SH = { blur: 10, dx: 4, dy: 7, col: "rgba(59,34,8,0.36)" };
function makePaperTexture(g0) {
  const N = 384, c = document.createElement("canvas");
  c.width = c.height = N;
  const x = c.getContext("2d");
  const img = x.createImageData(N, N), d = img.data;
  for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) {
    const k = (j * N + i) * 4;
    const n1 = hash3(i, j, 3), n2 = hash3(i >> 2, j >> 2, 7), n3 = hash3(i >> 4, j >> 3, 11);
    const v = 255 - n1 * 20 - n2 * 12 - n3 * 10;
    d[k] = v; d[k + 1] = v - 2; d[k + 2] = v - 6; d[k + 3] = 255;
  }
  x.putImageData(img, 0, 0);
  // волокна
  for (let f = 0; f < 140; f++) {
    const sx = hash(f * 3.1) * N, sy = hash(f * 7.7) * N, a = hash(f * 1.9) * TAU, L = 20 + hash(f * 5.3) * 60;
    x.strokeStyle = f % 3 ? "rgba(120,90,60,0.10)" : "rgba(255,255,255,0.35)";
    x.lineWidth = 0.6 + hash(f * 2.2) * 0.9;
    x.beginPath(); x.moveTo(sx, sy);
    x.quadraticCurveTo(sx + Math.cos(a + 0.6) * L * 0.5, sy + Math.sin(a + 0.6) * L * 0.5, sx + Math.cos(a) * L, sy + Math.sin(a) * L);
    x.stroke();
  }
  PAPER_TEX = g0.createPattern(c, "repeat");
}
function setShadow(z, k = 1) { SH.blur = 10 * z * k; SH.dx = 4 * z * k; SH.dy = 7 * z * k; }
// неровная окружность/эллипс
function ellPts(cx, cy, rx, ry, seed, n = 36, j = 0.018) {
  const p = [];
  for (let i = 0; i < n; i++) {
    const a = (i / n) * TAU, r = 1 + j * (hash(seed * 17.3 + i * 1.71) * 2 - 1);
    p.push([cx + Math.cos(a) * rx * r, cy + Math.sin(a) * ry * r]);
  }
  return p;
}
// многоугольник с неровными рёбрами (рёбра режутся на кусочки ~step и чуть сдвигаются поперёк)
function polyPts(pts, seed, step = 16, j = 1.6) {
  const out = [];
  for (let i = 0; i < pts.length; i++) {
    const a = pts[i], b = pts[(i + 1) % pts.length];
    const L = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.max(1, Math.round(L / step));
    const nx = -(b[1] - a[1]) / (L || 1), ny = (b[0] - a[0]) / (L || 1);
    for (let k = 0; k < n; k++) {
      const u = k / n, o = k === 0 ? 0 : j * (hash(seed * 13.7 + i * 5.3 + k * 1.37) * 2 - 1);
      out.push([lerp(a[0], b[0], u) + nx * o, lerp(a[1], b[1], u) + ny * o]);
    }
  }
  return out;
}
// сужающаяся полоска со скруглёнными концами (звено лапы) от p0 до p1
function capPts(x0, y0, x1, y1, w0, w1, seed) {
  const a = Math.atan2(y1 - y0, x1 - x0), p = [], n = 7;
  for (let i = 0; i <= n; i++) { const t = a + PI / 2 + (i / n) * PI; p.push([x0 + Math.cos(t) * w0 / 2, y0 + Math.sin(t) * w0 / 2]); }
  for (let i = 0; i <= n; i++) { const t = a - PI / 2 + (i / n) * PI; p.push([x1 + Math.cos(t) * w1 / 2, y1 + Math.sin(t) * w1 / 2]); }
  return p.map((q, i) => { const o = 0.8 * (hash(seed * 9.1 + i * 2.3) * 2 - 1); return [q[0] + o, q[1] + o * 0.6]; });
}
function tracePts(g, p) { g.beginPath(); g.moveTo(p[0][0], p[0][1]); for (let i = 1; i < p.length; i++) g.lineTo(p[i][0], p[i][1]); g.closePath(); }
// кусок бумаги: o.sh — сила тени (0 — без тени), o.tex — фактура, o.edge — светлая кромка среза
function piece(g, p, fill, o = {}) {
  tracePts(g, p);
  const k = o.sh === undefined ? 1 : o.sh;
  if (k > 0) { g.shadowColor = SH.col; g.shadowBlur = SH.blur * k; g.shadowOffsetX = SH.dx * k; g.shadowOffsetY = SH.dy * k; }
  g.fillStyle = fill; g.fill();
  g.shadowColor = "transparent"; g.shadowBlur = 0; g.shadowOffsetX = 0; g.shadowOffsetY = 0;
  if (o.tex !== false && PAPER_TEX) { g.globalCompositeOperation = "multiply"; g.fillStyle = PAPER_TEX; g.fill(); g.globalCompositeOperation = "source-over"; }
  if (o.edge !== false) { g.strokeStyle = o.edgeCol || "rgba(255,250,236,0.45)"; g.lineWidth = o.edgeW || 1.4; g.stroke(); }
}
// латунная кнопка-шарнир на сгибе
function brad(g, x, y, r = 4) {
  g.fillStyle = "#b98a3a"; g.beginPath(); g.arc(x, y, r, 0, TAU); g.fill();
  g.fillStyle = "rgba(255,240,190,0.85)"; g.beginPath(); g.arc(x - r * 0.3, y - r * 0.3, r * 0.4, 0, TAU); g.fill();
}
// текст на бумаге (буквы чёткие: целые координаты)
function ptext(g, s, x, y, size, col, font = "AB", align = "left") {
  g.font = `${size}px ${font}`; g.textAlign = align; g.textBaseline = "alphabetic"; g.fillStyle = col; g.fillText(s, Math.round(x), Math.round(y));
}
// табличка: бумажный прямоугольник с неровным краем
function plate(g, x, y, w, h, fill, seed, o = {}) { piece(g, polyPts([[x, y], [x + w, y], [x + w, y + h], [x, y + h]], seed, 22, 1.8), fill, o); }
