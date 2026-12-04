// ---------- Миры: полянка с зеркалом и деревня ----------
const GT = "#6cc04a", GS = "#8a5a2e";
const grassSide = (i, j) => (j === 0 ? "#5fae3e" : hash3(i, j, 77) < 0.15 ? "#7d7d7d" : GS);
const grassTop = (i, j) => { const h = hash3(i, j, 31); return h < 0.08 ? "#8fd65c" : h > 0.93 ? "#4f9a35" : GT; };
const pathTop = (i, j) => { const h = hash3(i, j, 41); return h < 0.15 ? "#b89a66" : h > 0.9 ? "#9c7d4c" : "#c9ab74"; };
const stoneTop = (i, j) => { const h = hash3(i, j, 51); return h < 0.2 ? "#8f8f8f" : h > 0.85 ? "#6e6e6e" : "#a3a3a3"; };
const TER = {
  g: { col: GS, tex: { t: grassTop, f: grassSide, b: grassSide, l: grassSide, r: grassSide } },
  p: { col: "#9c7d4c", tex: { t: pathTop, f: grassSide, b: grassSide, l: grassSide, r: grassSide } },
  s: { col: "#8a8a8a", tex: { t: stoneTop, f: stoneTop, b: stoneTop, l: stoneTop, r: stoneTop } },
};
// ---- полянка ----
const ZM = -1.5, MIR = { x0: -1.65, x1: 1.65, y0: 0.35, y1: 4.35 };
const CLEAR = (() => {
  const vox = new Map();
  for (let x = -14; x <= 13; x++) for (let z = -13; z <= 7; z++) vox.set(`${x},-1,${z}`, "g");
  for (let x = -14; x <= 13; x++) for (let z = -13; z <= -11; z++) { if (hash3(x, z, 5) < 0.6 || z === -13) vox.set(`${x},0,${z}`, "g"); if (z === -13 && hash3(x, 1, 9) < 0.55) vox.set(`${x},1,${z}`, "g"); }
  return { terrain: terrainBoxes(vox, TER) };
})();
function treeObj(x, z, h, kind = 0) {
  const L = [];
  for (let y = 0; y < h; y++) box(L, MI(), [x, y + 0.5, z], [0.8, 1, 0.8], "#6b4423", { n: 3, cols: { t: "#8a6236" }, seed: y * 7 + (x | 0) });
  const cs = [["#3f9b3a", "#4caf50", "#358a30"], ["#2f8a45", "#3fa055", "#277a3b"]][kind];
  for (let dx = -1; dx <= 1; dx++) for (let dz = -1; dz <= 1; dz++) for (let dy = 0; dy < 2; dy++) {
    if (dy === 1 && Math.abs(dx) + Math.abs(dz) > 1) continue;
    box(L, MI(), [x + dx, h + dy + 0.5, z + dz], [1, 1, 1], cs[(dx + dz + 3) % 3], { n: 4, jit: 0.12, seed: dx * 5 + dz * 3 + dy });
  }
  return OBJ(L, [x, h * 0.6, z]);
}
const CLEAR_TREES = [[4.0, -2.8, 3, 1], [-7.5, -7, 4, 0], [5.5, -8, 5, 1], [-2.5, -9.5, 5, 0], [9, -3, 4, 0], [-10.5, -2, 4, 1], [-11, 3.5, 3, 0], [11, 4, 4, 1], [2, -12, 4, 1], [-5, -11.5, 4, 1]].map((a) => treeObj(...a));
const mirrorFrame = (() => {
  const L = [], gold = "#e2b03a", g2 = "#f4cf5c", M = MI(), { x0, x1, y0, y1 } = MIR;
  box(L, M, [x0 - 0.2, (y0 + y1) / 2, ZM], [0.4, y1 - y0 + 0.4, 0.36], gold, { n: 4, cols: { f: g2 } });
  box(L, M, [x1 + 0.2, (y0 + y1) / 2, ZM], [0.4, y1 - y0 + 0.4, 0.36], gold, { n: 4, cols: { f: g2 } });
  box(L, M, [(x0 + x1) / 2, y1 + 0.2, ZM], [x1 - x0 + 0.8, 0.4, 0.36], gold, { n: 6, cols: { f: g2 } });
  box(L, M, [(x0 + x1) / 2, y0 - 0.15, ZM], [x1 - x0, 0.3, 0.36], gold, { n: 6, cols: { f: g2 } });
  box(L, M, [(x0 + x1) / 2, y1 + 0.6, ZM], [1.0, 0.45, 0.3], "#e9443a", { n: 3 });
  box(L, M, [(x0 + x1) / 2, y1 + 0.95, ZM], [0.4, 0.3, 0.26], g2, { n: 2 });
  box(L, M, [x0 - 0.2, 0.1, ZM + 0.3], [0.5, 0.2, 0.9], gold, { n: 3 });
  box(L, M, [x1 + 0.2, 0.1, ZM + 0.3], [0.5, 0.2, 0.9], gold, { n: 3 });
  return L;
})();
// отражённая полоска земли перед зеркалом
const MIRROR_GROUND = (() => { const L = []; for (let x = -6; x <= 5; x++) for (let z = -1; z <= 6; z++) box(L, MREF(ZM), [x + 0.5, -0.5, z + 0.5], [1, 1, 1], GS, { n: 3, tex: { t: grassTop }, skip: ["f", "b", "l", "r", "d"], seed: (x * 31 + z * 17) & 1023 }); return L; })();
// зеркало: рама + стекло с отражением; refl() возвращает объекты для отражения (уже отражённые)
function mirrorObj(dropY, refl) {
  const M = MT(0, dropY, 0);
  const frame = mirrorFrame.map((b) => ({ ...b, M: mm(M, b.M), c: ap(M, b.c) }));
  const o = OBJ(frame, [0, 2.3 + dropY, ZM]);
  o.draw = (g) => {
    const E = CAM.eye;
    const bs = frame.map((b) => ({ b, d: vlen(vsub(b.c, E)) })).sort((a, b) => b.d - a.d);
    for (const { b } of bs) drawBox(g, b);
    if (E[2] <= ZM + 0.2) return;
    const gz = ZM + 0.19, { x0, x1, y0, y1 } = MIR;
    const q = [[x0, y1 + dropY, gz], [x1, y1 + dropY, gz], [x1, y0 + dropY, gz], [x0, y0 + dropY, gz]].map(proj);
    if (q.some((p) => p[2] < 0.2)) return;
    g.save(); g.beginPath(); q.forEach((p, i) => (i ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1]))); g.closePath(); g.clip();
    const gr = g.createLinearGradient(q[0][0], q[0][1], q[2][0], q[2][1]); gr.addColorStop(0, "#a9dcf5"); gr.addColorStop(1, "#d8f1fb"); g.fillStyle = gr; g.fill();
    if (dropY < 0.05 && refl) {
      TINT = [160, 210, 240];
      const gb = MIRROR_GROUND.map((b) => ({ b, d: vlen(vsub(b.c, E)) })).sort((a, b) => b.d - a.d); for (const { b } of gb) drawBox(g, b);
      drawObjects(g, refl());
      TINT = null;
    }
    g.globalAlpha = 0.32; g.fillStyle = "#ffffff";
    const sheen = (a, b, w) => { const p = [[a, y1 + dropY, gz], [a + w, y1 + dropY, gz], [b + w, y0 + dropY, gz], [b, y0 + dropY, gz]].map(proj); g.beginPath(); p.forEach((pp, i) => (i ? g.lineTo(pp[0], pp[1]) : g.moveTo(pp[0], pp[1]))); g.fill(); };
    sheen(x0 + 0.4, x0 - 0.6, 0.35); sheen(x0 + 1.1, x0 + 0.1, 0.14);
    g.globalAlpha = 1; g.restore();
  };
  return o;
}
// ---- деревня ----
const VIL = (() => {
  const vox = new Map();
  for (let x = -16; x <= 16; x++) for (let z = -14; z <= 8; z++) {
    const path = (Math.abs(z - 1) <= 1 && x > -14) || (Math.abs(x) <= 1 && z < 1) || (x >= -6 && x <= 5 && z >= -6 && z <= 0);
    vox.set(`${x},-1,${z}`, path ? (x >= -6 && x <= 5 && z >= -6 && z <= 0 ? "s" : "p") : "g");
  }
  return { terrain: terrainBoxes(vox, TER) };
})();
function logWall(i, j) { return j % 2 ? "#8b5a2b" : "#7a4d24"; }
function houseObj(x, z, w, d, h, roof, door = "f", ry = 0) {
  const L = [], M = chain(MT(x, 0, z), MY_(ry));
  box(L, M, [0, h / 2, 0], [w, h, d], "#8b5a2b", { n: 6, tex: { f: logWall, b: logWall, l: logWall, r: logWall } });
  // окна и дверь
  box(L, M, [-w * 0.28, h * 0.55, d / 2 + 0.03], [0.7, 0.7, 0.08], "#ffe9a0", { n: 2, tex: { f: (i, j) => (i === 1 || j === 1 ? "#5a3a1a" : "#ffe58a") }, div: { f: 3 } });
  box(L, M, [w * 0.28, h * 0.38, d / 2 + 0.03], [0.8, 1.5, 0.08], "#5a3a1a", { n: 2 });
  for (let k = 0; k < 4; k++) box(L, M, [0, h + 0.25 + k * 0.42, 0], [w + 0.4 - k * (w / 4), 0.42, d + 0.4], roof, { n: 4, jit: 0.1, seed: k });
  box(L, M, [w * 0.25, h + 1.6, -d * 0.2], [0.45, 1.2, 0.45], "#8f8f8f", { n: 2 });
  return OBJ(L, [x, h * 0.6, z]);
}
// вывески и свитки: текст на холсте → картинка на грани
function signCanvas(txt, w, h, bg, fg, size, border = "#5a3a1a") {
  const c = document.createElement("canvas"); c.width = w; c.height = h; const g = c.getContext("2d");
  g.fillStyle = bg; g.fillRect(0, 0, w, h);
  for (let k = 0; k < 300; k++) { g.fillStyle = hash(k) < 0.5 ? "rgba(0,0,0,0.05)" : "rgba(255,255,255,0.06)"; g.fillRect(hash(k * 3.1) * w, hash(k * 7.3) * h, 6, 6); }
  g.strokeStyle = border; g.lineWidth = 10; g.strokeRect(5, 5, w - 10, h - 10);
  g.fillStyle = fg; g.font = `${size}px AB`; g.textAlign = "center"; g.textBaseline = "middle"; g.fillText(txt, w / 2, h / 2 + size * 0.04);
  return c;
}
let SIGNS = null;
function makeSigns() {
  SIGNS = {
    satira: signCanvas("САТИРА", 512, 200, "#f3e3b8", "#7a2a14", 104),
    vchera: signCanvas("ВЧЕРА", 400, 140, "#2b1b3e", "#ffd34d", 88, "#ffb627"),
    vzyatki: signCanvas("ПРО ВЗЯТКИ", 512, 180, "#fbf3dc", "#2a1a10", 70, "#c9a66b"),
  };
}
function boardObj(x, z) {
  const L = [];
  box(L, MI(), [x - 1.65, 1.45, z - 0.05], [0.25, 2.9, 0.25], "#6b4423", { n: 2 }); box(L, MI(), [x + 1.65, 1.45, z - 0.05], [0.25, 2.9, 0.25], "#6b4423", { n: 2 });
  box(L, MI(), [x, 2.7, z], [3.0, 1.2, 0.18], "#f3e3b8", { n: 1, img: { f: SIGNS.satira } });
  box(L, MI(), [x, 3.42, z], [3.7, 0.22, 0.4], "#8a5a2e", { n: 2 });
  return OBJ(L, [x, 1.5, z]);
}
function tableObj(x, z) {
  const L = [];
  box(L, MI(), [x, 0.82, z], [2.2, 0.14, 1.1], "#9c6a3a", { n: 4 });
  [[-0.95, -0.42], [0.95, -0.42], [-0.95, 0.42], [0.95, 0.42]].forEach(([dx, dz]) => box(L, MI(), [x + dx, 0.38, z + dz], [0.14, 0.76, 0.14], "#6b4423", { n: 1 }));
  box(L, MI(), [x + 0.5, 0.93, z + 0.1], [0.5, 0.08, 0.36], "#f6f0dc", { n: 1 }); // бумаги
  box(L, MI(), [x - 0.6, 0.96, z - 0.1], [0.16, 0.16, 0.16], "#2a2a2a", { n: 1 }); // чернильница
  return OBJ(L, [x, 0.6, z]);
}
function fenceObj(x0, x1, z) { const L = []; for (let x = x0; x <= x1; x += 1) box(L, MI(), [x, 0.5, z], [0.16, 1, 0.16], "#9c7046", { n: 1 }); box(L, MI(), [(x0 + x1) / 2, 0.7, z], [x1 - x0, 0.12, 0.1], "#8a6038", { n: 2 }); box(L, MI(), [(x0 + x1) / 2, 0.35, z], [x1 - x0, 0.12, 0.1], "#8a6038", { n: 2 }); return OBJ(L, [(x0 + x1) / 2, 0.5, z]); }
// мешочек с монетами
function bagBoxes(L, M) { box(L, M, [0, 0.16, 0], [0.34, 0.32, 0.3], "#c8a060", { n: 2 }); box(L, M, [0, 0.36, 0], [0.16, 0.1, 0.14], "#a07840", { n: 1 }); box(L, M, [0, 0.16, 0.16], [0.16, 0.16, 0.02], "#f1c40f", { n: 1 }); }

// ---------- Небо и дальние холмы (2D, с параллаксом по повороту камеры) ----------
function sky(g, mood) {
  const top = mood > 0 ? mixC("#4fb3f2", "#3b2a6e", mood) : "#4fb3f2", bot = mood > 0 ? mixC("#bfe8ff", "#f0956a", mood) : "#bfe8ff";
  const gr = g.createLinearGradient(0, 0, 0, H * 0.75); gr.addColorStop(0, top); gr.addColorStop(1, bot); g.fillStyle = gr; g.fillRect(0, 0, W, H);
  const yaw = Math.atan2(CAM.fwd[0], -CAM.fwd[2]), pitch = Math.asin(clamp(CAM.fwd[1], -1, 1));
  const ox = -yaw * 1100, oy = pitch * 900;
  // солнце
  const sx = 1560 + ox * 0.9, sy = 90 + oy;
  g.fillStyle = mood > 0.5 ? "#ffcf7a" : "#fff6b0"; g.fillRect(sx, sy, 120, 120); g.fillStyle = mood > 0.5 ? "#ff9a4a" : "#ffe36a"; g.fillRect(sx + 15, sy + 15, 90, 90);
  const cloud = (x, y, s) => { x = ((x + ox * 0.6) % 2600 + 2600) % 2600 - 350; y += oy * 0.8; g.fillStyle = "rgba(255,255,255,0.95)"; [[0, 1, 6, 1], [1, 0, 3, 1], [4, 0.5, 3, 1]].forEach((b) => g.fillRect(x + b[0] * s, y + b[1] * s, b[2] * s, b[3] * s)); g.fillStyle = "rgba(210,230,245,0.9)"; g.fillRect(x, y + 2 * s, 6 * s, s * 0.35); };
  cloud(150, 140, 34); cloud(820, 70, 28); cloud(1250, 210, 22); cloud(1900, 120, 30);
  const hy = H * 0.5 + oy * 1.0;
  g.fillStyle = mood > 0.5 ? "#6a7fa0" : "#7cc6a0";
  for (let x = -48; x < W + 48; x += 48) { const wx = Math.floor((x - ox * 0.35) / 48); const h = 60 + ((Math.sin(wx * 0.29) + 1) * 55 | 0) + ((hash(wx) * 3) | 0) * 16; g.fillRect(x - (((-ox * 0.35) % 48) + 48) % 48, hy - h, 48, h + 900); }
  g.fillStyle = mood > 0.5 ? "#55698a" : "#5daf85";
  for (let x = -40; x < W + 40; x += 40) { const wx = Math.floor((x - ox * 0.5) / 40); const h = 30 + ((Math.sin(wx * 0.36 + 2) + 1) * 40 | 0) + ((hash(wx + 50) * 3) | 0) * 12; g.fillRect(x - (((-ox * 0.5) % 40) + 40) % 40, hy + 40 - h, 40, h + 900); }
}
function mixC(a, b, u) { const A = rgbOf(a), B = rgbOf(b); return `rgb(${lerp(A[0], B[0], u) | 0},${lerp(A[1], B[1], u) | 0},${lerp(A[2], B[2], u) | 0})`; }
