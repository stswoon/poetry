// ---------- Сорока: чёрная голова и хвост с отливом, белые бока и плечи ----------
// st: x, y (точка между лапами на опоре), s, dir, mode: stand | hop | chatter | peck | fly | tug, ph — фаза
function drawMagpie(c, st) {
  const s = st.s ?? 1, dir = st.dir ?? 1, m = st.mode, ph = st.ph || 0, t = st.t ?? 0;
  const hop = m === "hop" ? Math.sin(ph * Math.PI) * 26 : 0;
  c.save(); c.translate(st.x, st.y - hop * s); c.scale(s * dir, s);
  const fly = m === "fly", pk = m === "peck" ? 0.7 : m === "tug" ? 0.35 : 0;
  const tail = (m === "chatter" ? Math.sin(t * 14) * 0.12 : 0) + (m === "hop" ? -Math.sin(ph * Math.PI) * 0.2 : 0);
  // лапы (кроме полёта): две тонкие ноги, пальцы на опоре
  if (!fly) {
    for (const [lx, near] of [[-3, false], [5, true]]) {
      const top = [lx, -16], foot = [lx + (m === "hop" ? 4 : 0), m === "hop" ? -Math.sin(ph * Math.PI) * 6 : 0];
      strokeShape(c, (cc) => { cc.moveTo(top[0], top[1]); cc.lineTo(foot[0], foot[1]); cc.moveTo(foot[0] - 5, foot[1]); cc.lineTo(foot[0] + 7, foot[1]); cc.moveTo(foot[0], foot[1]); cc.lineTo(foot[0] - 2, foot[1] + 0.1); }, near ? 2.2 : 1.8, near ? 1 : 0.8);
    }
  }
  c.save(); c.translate(0, -20); c.rotate(fly ? -0.1 : pk * 0.6);
  // хвост: длинный клин назад
  c.save(); c.rotate(tail - 0.18);
  const tl = (cc) => { cc.moveTo(-14, -8); cc.lineTo(-70, -24); cc.quadraticCurveTo(-92, -22, -90, -12); cc.quadraticCurveTo(-84, -4, -66, -6); cc.lineTo(-12, 5); cc.closePath(); };
  eraseShape(c, tl); hatchLive(c, tl, [-95, -30, 0, 10], 0.22, 3.5, 1.1, 61, 0.7); strokeShape(c, tl, 1.8);
  c.restore();
  // тело
  const body = (cc) => cc.ellipse(0, -6, 22, 14, -0.15, 0, TAU);
  eraseShape(c, body); hatchLive(c, body, [-30, -30, 30, 20], 0.6, 5, 1, 62, 0.45); strokeShape(c, body, 2);
  // белое брюхо и плечо
  fillShape(c, (cc) => cc.ellipse(4, 0, 15, 8, -0.2, 0, TAU));
  fillShape(c, (cc) => cc.ellipse(-6, -10, 10, 4.5, -0.25, 0, TAU));
  // крыло: в полёте раскрыто и машет
  if (fly) {
    const fl = Math.sin((t + ph) * 16);
    const wing = (cc) => { cc.moveTo(-10, -12); cc.quadraticCurveTo(-26, -34 - fl * 22, -40, -50 - fl * 34); cc.quadraticCurveTo(-14, -48 - fl * 30, 4, -34 - fl * 16); cc.quadraticCurveTo(10, -20, 8, -10); cc.closePath(); };
    eraseShape(c, wing); hatchLive(c, wing, [-50, -90, 20, 0], 1.2, 4, 1, 63, 0.6); strokeShape(c, wing, 1.8);
    fillShape(c, (cc) => cc.ellipse(-16, -30 - fl * 18, 6, 3, -0.8, 0, TAU));
  }
  // голова
  c.save(); c.translate(20, -16); c.rotate(m === "chatter" ? Math.sin(t * 9) * 0.15 : 0);
  const head = (cc) => cc.arc(0, 0, 10.5, 0, TAU);
  eraseShape(c, head); strokeShape(c, head, 1.8);
  // клюв (открыт, когда трещит)
  const open = m === "chatter" ? (Math.sin(t * 22) > 0 ? 5 : 1) : m === "tug" ? 3 : 0;
  strokeShape(c, (cc) => { cc.moveTo(8, -3); cc.lineTo(22, -1 - open * 0.2); cc.lineTo(9, 1); if (open) { cc.moveTo(9, 2); cc.lineTo(20, 2 + open); } }, 2);
  // глаз с бликом
  strokeShape(c, (cc) => cc.arc(3, -3, 3.2, 0, TAU), 1.4); fillShape(c, (cc) => cc.arc(4, -4, 1.2, 0, TAU));
  c.restore();
  c.restore();
  c.restore();
  return [st.x + 42 * s * dir, st.y - 36 * s - hop * s]; // кончик клюва (для «тянет капюшон»)
}
