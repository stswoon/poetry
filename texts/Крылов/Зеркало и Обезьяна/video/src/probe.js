// ---------- Проба: каждый герой крупно во всех позах подряд (PROBE=cast PROBE_PAGE=N) ----------
// страницы 0–2: Мартышка через весь ролик, 3: Мишка, 4: Климыч, 5: чтец, 6: Пётр
function probeCast() {
  const g = cv.getContext("2d");
  reset(g); g.fillStyle = "#cfe9f5"; g.fillRect(0, 0, W, H);
  const page = CFG.probePage, cols = 6, rows = 3, cw = W / cols, ch = H / rows;
  const N = cols * rows;
  let times;
  if (page <= 2) times = Array.from({ length: N }, (_, i) => lerp(0.3, TOTAL - 0.1, (page * N + i) / (3 * N - 1)));
  else if (page === 3) times = Array.from({ length: N }, (_, i) => lerp(EV.L1, TOTAL - 0.1, i / (N - 1)));
  else times = Array.from({ length: N }, (_, i) => lerp(EV.L15, EV.E20 + 0.3, i / (N - 1)));
  times.forEach((t, i) => {
    const cx = (i % cols) * cw, cy = Math.floor(i / cols) * ch;
    g.save(); g.beginPath(); g.rect(cx + 2, cy + 2, cw - 4, ch - 4); g.clip();
    g.fillStyle = "#e6f4fa"; g.fillRect(cx, cy, cw, ch);
    CAM.cx = cx + cw / 2; CAM.cy = cy + ch * 0.55;
    let boxes, at, view;
    if (page <= 2) { const p = monkeyPose(t); boxes = monkeyBoxes({ ...p, x: 0, z: 0, ry: 0.5 }); at = [0, 0.9 + (p.lift || 0), 0]; view = 3.0; }
    else if (page === 3) { const p = bearPose(t); boxes = bearBoxes({ ...p, x: 0, z: 0, ry: 0.5 }); at = [0, 1.4, 0]; view = 4.6; }
    else { const P = peoplePoses(t); const want = page === 4 ? PEOPLE.klim : page === 5 ? PEOPLE.reader : PEOPLE.petr; const p = P.find((q) => q.c === want) || P[0]; boxes = humanBoxes({ ...p, x: 0, z: 0, ry: 0.5 + (p.ry - (page === 4 ? 0 : p.ry)) }); if (p.scroll) { const M = chain(MY_(0.5), MT(0, 1.32, 0.55)); box(boxes, M, [0, 0, 0], [0.95, 0.42, 0.05], "#fbf3dc", { n: 1 }); } at = [0, 1.2, 0]; view = 3.8; }
    setCam([view * 0.45, at[1] + 0.6, view], at, 300);
    // пол
    g.fillStyle = "#9ccf7a"; const q = [[-1.5, 0, -1.5], [1.5, 0, -1.5], [1.5, 0, 1.5], [-1.5, 0, 1.5]].map(proj); g.beginPath(); q.forEach((p, k) => (k ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1]))); g.fill();
    drawObjects(g, [OBJ(boxes, at)]);
    g.restore();
    g.fillStyle = "#c00"; g.font = "bold 26px sans-serif"; g.fillText(`${t.toFixed(2)}`, cx + 10, cy + 32);
  });
  CAM.cx = W / 2; CAM.cy = H / 2;
}
