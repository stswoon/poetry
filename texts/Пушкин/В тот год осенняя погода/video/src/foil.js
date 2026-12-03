// ---------- Скретч-доска: чёрный лак, серебряная и золотая фольга, штриховка иглой ----------
// Всё процарапанное рисуется белым в маску: MASK — серебро, GMASK — золото. Где маска пуста, виден чёрный лак.
// Тёмные детали поверх процарапанного (глаза, тени) — стирание маски (destination-out): там снова лак.
const MASK = mk(W, H), M = MASK.getContext("2d");
const GMASK = mk(W, H), GM = GMASK.getContext("2d");
const TMP = mk(W, H), TG = TMP.getContext("2d");
let FOIL = null, GOLD = null, LACQ = null;
let LWK = 1, SIL = false, GMERASE = false; // GMERASE — герой перед золотым светом: стирать и золото // LWK — множитель толщины штриха при зуме камеры; SIL — герой силуэтом (только лак)
const FW = W + 900, FH = H + 600;

function bakeFoil(gold) {
  const c = mk(FW, FH), x = c.getContext("2d"), R = rng(gold ? 77 : 31);
  const gr = x.createLinearGradient(0, 0, FW * 0.75, FH);
  const st = gold
    ? ["#7a5520", "#e8c066", "#a47528", "#fff0bd", "#8d6524", "#f3d37f", "#966c2b", "#e9bd59", "#b98a35"]
    : ["#7f8794", "#dfe5ec", "#a2abb8", "#fbfcfe", "#88919e", "#d5dce4", "#97a1ae", "#f0f3f7", "#a7b0bb"];
  st.forEach((col, i) => gr.addColorStop(i / (st.length - 1), col));
  x.fillStyle = gr; x.fillRect(0, 0, FW, FH);
  // перелив голографической фольги: бледные голубые, розовые и мятные пятна
  x.globalCompositeOperation = "soft-light";
  for (let i = 0; i < 18; i++) {
    const cx = R() * FW, cy = R() * FH, r = 180 + R() * 520;
    const col = gold ? ["rgba(255,210,120,", "rgba(255,160,90,", "rgba(255,240,200,"][i % 3] : ["rgba(120,180,255,", "rgba(255,160,205,", "rgba(150,255,215,"][i % 3];
    const rg = x.createRadialGradient(cx, cy, 0, cx, cy, r);
    rg.addColorStop(0, col + "0.6)"); rg.addColorStop(1, col + "0)");
    x.fillStyle = rg; x.fillRect(cx - r, cy - r, 2 * r, 2 * r);
  }
  x.globalCompositeOperation = "source-over";
  // шлифовка: тонкие светлые и тёмные риски почти горизонтально
  for (let i = 0; i < 3200; i++) {
    const y = R() * FH, x0 = R() * FW - 200, len = 60 + R() * 420, a = (R() - 0.5) * 0.04;
    x.strokeStyle = R() < 0.55 ? `rgba(255,255,255,${0.05 + R() * 0.13})` : `rgba(30,35,45,${0.04 + R() * 0.1})`;
    x.lineWidth = 0.5 + R() * 1.1;
    x.beginPath(); x.moveTo(x0, y); x.lineTo(x0 + len, y + len * a); x.stroke();
  }
  // зерно металла
  const id = x.getImageData(0, 0, FW, FH), d = id.data;
  let s = 12345;
  for (let i = 0; i < d.length; i += 4) { s = (s * 1103515245 + 12345) & 0x7fffffff; const n = ((s >> 16) / 32768 - 0.5) * 16; d[i] += n; d[i + 1] += n; d[i + 2] += n; }
  x.putImageData(id, 0, 0);
  return c;
}
function bakeLacq() {
  const c = mk(W, H), x = c.getContext("2d");
  x.fillStyle = "#0c0c0f"; x.fillRect(0, 0, W, H);
  // глянец лака: широкий слабый блик по диагонали
  const gr = x.createLinearGradient(0, 0, W, H * 1.2);
  gr.addColorStop(0, "rgba(255,255,255,0)"); gr.addColorStop(0.38, "rgba(200,210,230,0.02)");
  gr.addColorStop(0.5, "rgba(210,220,240,0.055)"); gr.addColorStop(0.6, "rgba(200,210,230,0.02)"); gr.addColorStop(1, "rgba(255,255,255,0)");
  x.fillStyle = gr; x.fillRect(0, 0, W, H);
  const id = x.getImageData(0, 0, W, H), d = id.data;
  let s = 999;
  for (let i = 0; i < d.length; i += 4) { s = (s * 1103515245 + 12345) & 0x7fffffff; const n = ((s >> 16) / 32768 - 0.5) * 7; d[i] += n; d[i + 1] += n; d[i + 2] += n + 1; }
  x.putImageData(id, 0, 0);
  const vg = x.createRadialGradient(W / 2, H / 2, H * 0.45, W / 2, H / 2, H * 1.05);
  vg.addColorStop(0, "rgba(0,0,0,0)"); vg.addColorStop(1, "rgba(0,0,0,0.5)");
  x.fillStyle = vg; x.fillRect(0, 0, W, H);
  return c;
}
// маска → фольга; блик (band) бежит по диагонали: pos 0…1, amp — сила
function composeFoil(g, ox, oy, band) {
  TG.globalCompositeOperation = "copy"; TG.drawImage(MASK, 0, 0);
  TG.globalCompositeOperation = "source-in"; TG.drawImage(FOIL, -ox, -oy);
  if (band && band.amp > 0.01) {
    TG.globalCompositeOperation = "source-atop";
    const p = lerp(-0.3, 1.3, band.pos), cx = p * W, cy = p * H;
    const gr = TG.createLinearGradient(cx - 260, cy - 260 * 0.5, cx + 260, cy + 260 * 0.5);
    gr.addColorStop(0, "rgba(255,255,255,0)"); gr.addColorStop(0.5, `rgba(255,255,255,${band.amp})`); gr.addColorStop(1, "rgba(255,255,255,0)");
    TG.fillStyle = gr; TG.fillRect(0, 0, W, H);
  }
  g.drawImage(TMP, 0, 0);
  TG.globalCompositeOperation = "copy"; TG.drawImage(GMASK, 0, 0);
  TG.globalCompositeOperation = "source-in"; TG.drawImage(GOLD, -ox * 0.6, -oy * 0.6);
  g.drawImage(TMP, 0, 0);
  TG.globalCompositeOperation = "source-over";
}

// ---------- Штриховка иглой: форма → параллельные штрихи внутри неё ----------
// shapeFn(ctx) строит путь в локальных координатах; bbox [x0,y0,x1,y1]
// o: ang — угол штриха, gap — шаг, w — толщина, jit — неровность концов, brk — доля разрывов, seed
function hatch(shapeFn, bbox, o) {
  const [x0, y0, x1, y1] = bbox, bw = Math.ceil(x1 - x0) + 4, bh = Math.ceil(y1 - y0) + 4;
  const c = mk(bw, bh), x = c.getContext("2d");
  x.translate(-x0 + 2, -y0 + 2); x.fillStyle = "#fff"; x.beginPath(); shapeFn(x); x.fill();
  const A = x.getImageData(0, 0, bw, bh).data;
  const inside = (px, py) => { const ix = Math.round(px - x0 + 2), iy = Math.round(py - y0 + 2); return ix >= 0 && iy >= 0 && ix < bw && iy < bh && A[(iy * bw + ix) * 4 + 3] > 127; };
  const R = rng(o.seed || 7), jit = o.jit ?? 1.5, brk = o.brk ?? 0.12, gap = o.gap, wd = o.w ?? 2;
  const ca = Math.cos(o.ang || 0), sa = Math.sin(o.ang || 0), nx = -sa, ny = ca;
  const cx = (x0 + x1) / 2, cy = (y0 + y1) / 2, half = Math.hypot(x1 - x0, y1 - y0) / 2 + 3;
  const P = [], Wd = [];
  let line = 0;
  const emit = (k, a, b) => {
    if (b - a < 2.5) return;
    const wob = (R() - 0.5) * jit * 0.8, m = (a + b) / 2;
    let A1 = [cx + nx * k + ca * a, cy + ny * k + sa * a], B1 = [cx + nx * k + ca * b, cy + ny * k + sa * b];
    const Mx = cx + nx * (k + wob) + ca * m, My = cy + ny * (k + wob) + sa * m;
    if (line % 2) [A1, B1] = [B1, A1]; // игла ходит туда-обратно
    P.push(A1[0], A1[1], Mx, My, B1[0], B1[1]); Wd.push(wd * (0.7 + R() * 0.6));
  };
  for (let k = -half; k <= half; k += gap * (0.8 + R() * 0.4)) {
    let run = null; const step = 1.4;
    for (let s = -half; s <= half + step; s += step) {
      const ins = s <= half && inside(cx + nx * k + ca * s, cy + ny * k + sa * s);
      if (ins && run === null) run = s;
      if (!ins && run !== null) {
        const a = run + R() * jit * 1.6, b = s - step - R() * jit * 1.6;
        if (b - a > 34 && R() < brk) { const m = a + (b - a) * (0.25 + R() * 0.5), gp = 2 + R() * 6; emit(k, a, m - gp / 2); emit(k, m + gp / 2, b); }
        else emit(k, a, b);
        run = null;
      }
    }
    line++;
  }
  const n = Wd.length, B = new Uint8Array(n), bw3 = [wd * 0.75, wd, wd * 1.25];
  for (let i = 0; i < n; i++) B[i] = Wd[i] < wd * 0.9 ? 0 : Wd[i] < wd * 1.1 ? 1 : 2;
  return { n, P: new Float32Array(P), B, bw: bw3 };
}
// нарисовать первые p·n штрихов; возвращает кончик иглы (локально) у недорисованного штриха
function drawHatch(c, Hh, p = 1, alpha = 1) {
  if (!Hh || p <= 0) return null;
  const n = Hh.n, P = Hh.P, f = clamp(p) * n, k = Math.floor(f);
  c.strokeStyle = alpha >= 1 ? "#fff" : `rgba(255,255,255,${alpha})`;
  for (let b = 0; b < 3; b++) {
    c.lineWidth = Hh.bw[b] * LWK; c.beginPath();
    for (let i = 0; i < k; i++) if (Hh.B[i] === b) { const j = i * 6; c.moveTo(P[j], P[j + 1]); c.quadraticCurveTo(P[j + 2], P[j + 3], P[j + 4], P[j + 5]); }
    c.stroke();
  }
  if (k < n) {
    const j = k * 6, u = f - k, ex = lerp(P[j], P[j + 4], u), ey = lerp(P[j + 1], P[j + 5], u);
    c.lineWidth = Hh.bw[Hh.B[k]] * LWK; c.beginPath(); c.moveTo(P[j], P[j + 1]); c.lineTo(ex, ey); c.stroke();
    return [ex, ey];
  }
  return null;
}
// стереть штрихами (чёрные линии по процарапанному полю)
function eraseHatch(c, Hh, p = 1) { const op = c.globalCompositeOperation; c.globalCompositeOperation = "destination-out"; drawHatch(c, Hh, p, 1); c.globalCompositeOperation = op; }
function fillShape(c, shapeFn, alpha = 1) { if (SIL) return; c.fillStyle = alpha >= 1 ? "#fff" : `rgba(255,255,255,${alpha})`; c.beginPath(); shapeFn(c); c.fill(); }
function eraseShape(c, shapeFn) {
  const op = c.globalCompositeOperation; c.globalCompositeOperation = "destination-out"; c.fillStyle = "#000"; c.beginPath(); shapeFn(c); c.fill(); c.globalCompositeOperation = op;
  if (GMERASE && c !== GM) { GM.save(); GM.setTransform(c.getTransform()); GM.globalCompositeOperation = "destination-out"; GM.fillStyle = "#000"; GM.beginPath(); shapeFn(GM); GM.fill(); GM.restore(); }
}
function strokeShape(c, shapeFn, w = 2, alpha = 1) { if (SIL) return; c.strokeStyle = alpha >= 1 ? "#fff" : `rgba(255,255,255,${alpha})`; c.lineWidth = w * LWK; c.beginPath(); shapeFn(c); c.stroke(); }
function eraseStroke(c, shapeFn, w = 2) { const op = c.globalCompositeOperation; c.globalCompositeOperation = "destination-out"; c.strokeStyle = "#000"; c.lineWidth = w; c.beginPath(); shapeFn(c); c.stroke(); c.globalCompositeOperation = op; }
// процарапать сплошное поле волной слева направо (или по dir), с рваным краем; возвращает кончик иглы
function wipeShape(c, shapeFn, bbox, p, dir = 1, seed = 3) {
  if (p <= 0) return null;
  const [x0, y0, x1, y1] = bbox;
  if (p >= 1) { fillShape(c, shapeFn); return null; }
  const ex = dir > 0 ? lerp(x0, x1, p) : lerp(x1, x0, p);
  c.save(); c.beginPath(); shapeFn(c); c.clip();
  c.fillStyle = "#fff"; c.beginPath();
  const n = 14;
  if (dir > 0) { c.moveTo(x0 - 5, y0 - 5); for (let i = 0; i <= n; i++) c.lineTo(ex + (hash2(i, seed) - 0.5) * 14, lerp(y0 - 5, y1 + 5, i / n)); c.lineTo(x0 - 5, y1 + 5); }
  else { c.moveTo(x1 + 5, y0 - 5); for (let i = 0; i <= n; i++) c.lineTo(ex + (hash2(i, seed) - 0.5) * 14, lerp(y0 - 5, y1 + 5, i / n)); c.lineTo(x1 + 5, y1 + 5); }
  c.closePath(); c.fill(); c.restore();
  return [ex, (y0 + y1) / 2];
}
// искра на кончике иглы: звёздочка и серебряная пыль
function spark(c, x, y, s, t, seed = 1) {
  c.save(); c.translate(x, y);
  const r = s * (0.8 + 0.3 * wob(t, 7, seed));
  c.fillStyle = "#fff"; c.beginPath();
  for (let i = 0; i < 8; i++) { const a = i * TAU / 8 + t * 2, rr = i % 2 ? r * 0.22 : r; c.lineTo(Math.cos(a) * rr, Math.sin(a) * rr); }
  c.closePath(); c.fill();
  for (let i = 0; i < 7; i++) {
    const a = hash2(i, seed + Math.floor(t * 12)) * TAU, d = s * (0.6 + 1.6 * hash2(i + 9, seed + Math.floor(t * 12)));
    c.beginPath(); c.arc(Math.cos(a) * d, Math.sin(a) * d, s * 0.08 + 0.8, 0, TAU); c.fill();
  }
  c.restore();
}
