// ---------- Проба: герои во всех позах подряд (PROBE=cast) ----------
function probeCast(t) {
  const g = cv.getContext("2d");
  reset(g); g.fillStyle = "#f4ecd8"; g.fillRect(0, 0, W, H);
  const page = CFG.probePage || 0;
  g.strokeStyle = "#c9b48a"; g.lineWidth = 2;
  for (let r = 0; r < 3; r++) { g.beginPath(); g.moveTo(0, 330 + r * 350); g.lineTo(W, 330 + r * 350); g.stroke(); }
  const cells = [];
  if (page === 0) {
    for (let i = 0; i < 6; i++) cells.push({ hero: "ach", pose: "run", phase: i / 6, dir: 1, spear: true, expr: "determined" });
    for (let i = 0; i < 6; i++) cells.push({ hero: "hec", pose: "run", phase: i / 6, dir: -1, spear: true, lookBack: true, expr: "scared", sweat: 1 });
    cells.push({ hero: "ach", pose: "walk", phase: 0.1, dir: -1, spear: true, spearShoulder: 1, expr: "determined" });
    cells.push({ hero: "ach", pose: "walk", phase: 0.6, dir: -1, spear: true, spearShoulder: 1, expr: "normal", glowEyes: 1 });
    cells.push({ hero: "hec", pose: "stand", dir: 1, spear: true, expr: "normal" });
    cells.push({ hero: "hec", pose: "tremble", dir: 1, expr: "shock", sweat: 1 });
    cells.push({ hero: "hec", pose: "run", phase: 0.3, dir: -1, spear: true, expr: "scared", sweat: 1 });
    cells.push({ hero: "ach", pose: "run", phase: 0.8, dir: -1, spear: true, expr: "yell" });
  }
  if (page === 1) {
    for (let k = 0; k < 3; k++) { girlDraw(g, 200 + k * 300, 320, 1, 1, k, t + k, 0.2); girlDraw(g, 200 + k * 300 + 900, 320, 1, -1, k, t + k + 1.3, 1); }
    ["zeus", "hera", "athena", "apollo", "hermes"].forEach((k, i) => godDraw(g, 200 + i * 360, 620, 1, k, t, i));
    for (let i = 0; i < 4; i++) horseDraw(g, 250 + i * 460, 1020, 1, 1, i / 4, "#c98a4a", "#a86a32", "#4a2c18");
    return;
  }
  cells.forEach((c, i) => {
    const col = i % 6, row = Math.floor(i / 6);
    chibiDraw(g, Object.assign({ x: 170 + col * 316, y: 320 + row * 350, s: 0.95, t }, c));
  });
}
