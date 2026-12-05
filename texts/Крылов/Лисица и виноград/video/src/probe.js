// ---------- Проба: лиса во всех позах подряд (PROBE=cast, PROBE_PAGE=0…) ----------
// Сетка 4×3: каждая клетка — поза из foxAt(t) для момента ролика; лиса крупно, под ней линия опоры.
function probeTimes() {
  const E = EV, T = [];
  const add = (a, b, n) => { for (let i = 0; i < n; i++) T.push(lerp(a, b, i / Math.max(1, n - 1))); };
  add(1.0, E.j0 - 0.05, 6); add(E.j0, E.j0l, 6); add(E.j0l + 0.05, E.stop, 6);
  T.push(E.L3 + 0.5, E.zuby + 0.2, E.razgorelis + 0.2, E.L5 + 0.6);
  add(E.j1 - 0.15, E.j1l + 0.1, 6); T.push(E.flip1 + 0.06, E.flip1 + 0.12, E.flip1 + 0.18);
  add(E.j2, E.j2l, 5); T.push(E.L7, E.j3 - 0.05);
  add(E.j3, E.j3l, 7); T.push(E.j3l + 0.05, E.j3l + 0.2);
  add(E.ff0 + 0.05, E.ff0 + 0.05 + FF_DT * 2, 8); T.push(E.ff1 + 0.05, E.ff1 + 0.25, E.getup + 0.1, E.getup + 0.3);
  T.push(E.flip2 + 0.05, E.flip2 + 0.13, E.flip2 + 0.2); add(E.flip2 + 0.3, E.huff - 0.1, 6);
  add(E.huff, E.huff + 0.9, 4); T.push(E.glance + 0.2, E.bubble + 0.3, E.totchas + 0.2, E.shiver + 0.2);
  add(E.leave, E.sit, 6); T.push(E.sit + 0.2, TOTAL - 0.5);
  return T;
}
function probeCast() {
  reset(g); g.fillStyle = "#ffe9c4"; g.fillRect(0, 0, W, H);
  const T = probeTimes(), P = CFG.probePage, per = 12;
  for (let i = 0; i < per; i++) {
    const t = T[P * per + i]; if (t === undefined) break;
    const st = foxAt(t); if (!st) continue;
    const cx = (i % 4) * 480 + 240, cy = Math.floor(i / 4) * 360 + 230, s = 0.95;
    const gy = st.groundY || GROUND;
    g.setTransform(s, 0, 0, s, cx - st.x * s, cy - (gy - 70) * s);
    setShadow(s);
    g.strokeStyle = "#6b4422"; g.lineWidth = 4; g.beginPath(); g.moveTo(st.x - 240, gy + 1); g.lineTo(st.x + 240, gy + 1); g.stroke();
    foxDraw(g, st);
    g.setTransform(1, 0, 0, 1, 0, 0);
    g.fillStyle = "#c00"; g.font = "22px AB"; g.textAlign = "left"; g.fillText(`${P * per + i}: ${t.toFixed(2)}`, cx - 230, cy - 200);
  }
}
