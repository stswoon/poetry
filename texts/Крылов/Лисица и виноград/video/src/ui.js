// ---------- Интерфейс игры и строки стиха (экранные координаты) ----------
const LINES = CFG.lines;
const INK = "#3b2208";
const ACC = { "а": "á", "е": "é", "о": "ó", "А": "Á", "Е": "É", "О": "Ó" };
const disp = (s) => s.replace(/([аеоАЕО])\u0301/g, (m, c) => ACC[c]).replace(/\u0301/g, "");
function screenUI(g) { g.setTransform(1, 0, 0, 1, 0, 0); setShadow(1); }
// строки: текущая полоска внизу по центру, предыдущая выше и бледнее; слова темнеют по мере чтения
function drawStrips(g, t) {
  screenUI(g);
  const A = LINES.map((l) => l.s - 0.14);
  const hideAt = EV.stamp - 0.05;
  if (t > hideAt + 0.4) return;
  for (let j = 0; j < LINES.length; j++) {
    if (t < A[j]) break;
    const l = LINES[j];
    const n = A.filter((a, m) => m > j && a <= t).length;
    if (n >= 3) continue;
    const inU = spr(t, A[j], 0.45);
    const up1 = j + 1 < A.length ? spr(t, A[j + 1], 0.45) : 0;
    const up2 = j + 2 < A.length ? clamp((t - A[j + 2]) / 0.1) : 0;
    const slot = up1;   // 0 — текущая, 1 — предыдущая
    const y = lerp(996, 912, slot) + (1 - inU) * 170 - up2 * 60;
    const sc = lerp(1, 0.8, slot);
    let al = lerp(1, 0.78, slot) * (1 - up2) * (1 - clamp((t - hideAt) / 0.35));
    if (al <= 0.01) continue;
    g.save(); g.globalAlpha = al;
    g.translate(960, y); g.rotate((j % 2 ? 0.8 : -1) * PI / 180); g.scale(sc, sc);
    g.font = "52px TB";
    const toks = l.words, sp = g.measureText(" ").width;
    const widths = toks.map((w) => g.measureText(disp(w.w)).width);
    const tw = widths.reduce((a, b) => a + b, 0) + sp * (toks.length - 1);
    const pw = tw + 64, ph = 78;
    plate(g, -pw / 2, -ph / 2 - 8, pw, ph, j % 2 ? "#ffe27a" : "#fff8ec", 700 + j);
    let x = -tw / 2;
    toks.forEach((w, i) => {
      const k = clamp((t - w.s + 0.06) / 0.12);
      g.fillStyle = k >= 1 ? INK : `rgba(59,34,8,${lerp(0.36, 1, k)})`;
      g.textAlign = "left"; g.textBaseline = "middle";
      g.fillText(disp(w.w), Math.round(x), Math.round(-6));
      x += widths[i] + sp;
    });
    g.restore();
  }
}
// попытки: 1, 2, 3 на прыжках, затем перемотка до 60
function attemptsAt(t) {
  if (t < EV.j1) return 0; if (t < EV.j2) return 1; if (t < EV.j3) return 2; if (t < EV.ff0 + 0.05) return 3;
  return Math.min(60, 3 + Math.floor(57 * Math.pow(inv(EV.ff0 + 0.05, EV.ff1, t), 1.15)));
}
function lastAttemptT(t) { const n = attemptsAt(t); if (n <= 3) return [0, EV.j1, EV.j2, EV.j3][n]; let a = t; while (a > EV.ff0 && attemptsAt(a - 1 / 60) === n) a -= 1 / 60; return a; }
function gameClock(t) {
  if (t < EV.L5) return 0;
  const g0 = (EV.ff0 - EV.L5) * 6;
  if (t < EV.ff0) return (t - EV.L5) * 6;
  return lerp(g0, 3600, Math.pow(inv(EV.ff0, EV.ff1, t), 1.6));
}
const fmtClock = (s) => { s = Math.floor(s); if (s >= 3600) return "1:00:00"; return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`; };
function drawHUD(g, t) {
  if (t < EV.L5 - 0.05 || t > EV.fin + 0.5) return;
  screenUI(g);
  const a = spr(t, EV.L5 - 0.05, 0.6), out = clamp((t - EV.stamp + 0.1) / 0.4);
  const dy = (1 - a) * -220 - out * 240;
  // попытки
  const n = attemptsAt(t), pop = n > 0 ? 1 + 0.25 * Math.max(0, 1 - spr(t, lastAttemptT(t), 0.35)) * (t - lastAttemptT(t) < 0.4 ? 1 : 0) : 1;
  g.save(); g.translate(70 + 160, 60 + 34 + dy); g.rotate(-1.5 * PI / 180); g.scale(pop, pop);
  plate(g, -160, -34, 320, 68, "#d23a2a", 801);
  ptext(g, `ПОПЫТКА ${n}`, 0, 13, 34, "#fff8ec", "AB", "center");
  g.restore();
  // часы и счётчик винограда
  g.save(); g.translate(1636, 44 + dy);
  plate(g, 0, 0, 230, 74, "#fff8ec", 802);
  g.fillStyle = "#2f6d8a"; g.beginPath(); g.arc(40, 37, 22, 0, TAU); g.fill();
  const ca = gameClock(t) / 60 * TAU;
  g.strokeStyle = "#fff8ec"; g.lineWidth = 5; g.beginPath(); g.moveTo(40, 37); g.lineTo(40 + Math.sin(ca) * 14, 37 - Math.cos(ca) * 14); g.moveTo(40, 37); g.lineTo(40 + Math.sin(ca / 12) * 9, 37 - Math.cos(ca / 12) * 9); g.stroke();
  ptext(g, fmtClock(gameClock(t)), 142, 50, 32, "#2f6d8a", "AB", "center");
  const miss = t > EV.clack ? Math.sin((t - EV.clack) * 40) * 6 * Math.max(0, 1 - (t - EV.clack) / 0.5) : 0;
  g.translate(miss, 88);
  plate(g, 40, 0, 190, 66, "#fff8ec", 803);
  piece(g, ellPts(84, 33, 16, 16, 804, 16), "#b52a5e", { sh: 0.3 });
  g.fillStyle = "#f7b7cf"; g.beginPath(); g.ellipse(79, 27, 5, 3.4, -0.5, 0, TAU); g.fill();
  ptext(g, "0 / 1", 160, 46, 30, "#8a1c4a", "AB", "center");
  g.restore();
  // перемотка ×16
  if (t > EV.ff0 - 0.05 && t < EV.ff1 + 0.35) {
    const k = spr(t, EV.ff0 - 0.05, 0.4) * (1 - clamp((t - EV.ff1 - 0.1) / 0.25));
    g.save(); g.translate(960, 96); g.scale(k, k); g.rotate(1.2 * PI / 180);
    plate(g, -150, -44, 300, 88, "#2f6d8a", 805);
    g.fillStyle = "#ffe27a";
    for (const ox of [-104, -64]) { g.beginPath(); g.moveTo(ox, -24); g.lineTo(ox + 36, 0); g.lineTo(ox, 24); g.closePath(); g.fill(); }
    ptext(g, "×16", 50, 17, 48, "#fff8ec", "AB", "center");
    g.restore();
  }
}
// табличка названия
function drawTitle(g, t, tIn, tOut, cx = 960) {
  if (t < tIn || t > tOut + 0.6) return;
  screenUI(g);
  const a = spr(t, tIn, 0.7), b = easeIn(clamp((t - tOut) / 0.5));
  const y = lerp(-320, 70, a) - b * 420;
  const yy = a > 0.999 && b === 0 ? Math.round(y) : y;
  g.save(); g.translate(cx, yy); g.rotate(-1.2 * PI / 180);
  plate(g, -330, 0, 660, 178, "#fff8ec", 901);
  plate(g, -314, 15, 628, 148, "#2f6d8a", 902, { sh: 0.4 });
  ptext(g, "ЛИСИЦА", 0, 88, 70, "#ffe27a", "AB", "center");
  ptext(g, "И ВИНОГРАД", 0, 146, 48, "#fff8ec", "AB", "center");
  g.restore();
  const a2 = spr(t, tIn + 0.25, 0.7);
  const y2 = lerp(-200, 266, a2) - b * 520;
  g.save(); g.translate(cx, a2 > 0.999 && b === 0 ? Math.round(y2) : y2); g.rotate(1.4 * PI / 180);
  plate(g, -190, 0, 380, 62, "#d23a2a", 903);
  ptext(g, "И. А. Крылов · 1808", 0, 43, 36, "#fff8ec", "TB", "center");
  g.restore();
}
// штамп «уровень не пройден»
function drawStamp(g, t) {
  if (t < EV.stamp || t > EV.fin + 0.4) return;
  screenUI(g);
  const s = lerp(2.4, 1, clamp(SPRING(clamp((t - EV.stamp) / 0.5)))), out = easeIn(clamp((t - EV.fin + 0.5) / 0.4));
  g.save(); g.translate(960, 430 - out * 700); g.rotate(-8 * PI / 180); g.scale(s, s);
  g.globalAlpha = clamp((t - EV.stamp) / 0.08);
  plate(g, -420, -86, 840, 172, "#fff8ec", 950);
  g.strokeStyle = "#d23a2a"; g.lineWidth = 10; g.strokeRect(-396, -64, 792, 128);
  ptext(g, "УРОВЕНЬ НЕ ПРОЙДЕН", 0, 19, 50, "#d23a2a", "AB", "center");
  g.restore();
}
