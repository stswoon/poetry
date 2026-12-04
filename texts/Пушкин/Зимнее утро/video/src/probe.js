// ---------- Проба: герои во всех позах подряд (PROBE=cast python3 build.py) ----------
// страница 0 — упряжка в галопе по фазам, 1 — кобылка бьёт копытом, 2 — грустная красавица и стикеры-герои
function probeCast(t) {
  const g = cv.getContext("2d"); reset(g); g.fillStyle = "#c9d6ff"; g.fillRect(0, 0, W, H);
  const page = CFG.probePage;
  g.font = font(26, 800); g.fillStyle = INK; g.textAlign = "left"; g.textBaseline = "top";
  if (page === 0) {
    for (let i = 0; i < 8; i++) { const x = 250 + (i % 4) * 470, y = 380 + Math.floor(i / 4) * 480, ph = i / 8;
      g.fillText("галоп " + ph.toFixed(2), x - 220, y - 330); g.save(); g.translate(x, y); g.scale(0.55, 0.55); team(g, t, ph); g.restore(); g.fillStyle = "#fff"; g.fillRect(x - 230, y, 460, 3); g.fillStyle = INK; }
  } else if (page === 1) {
    for (let i = 0; i < 8; i++) { const x = 240 + (i % 4) * 470, y = 440 + Math.floor(i / 4) * 480, ph = i / 8;
      g.fillText("копыто " + ph.toFixed(2), x - 200, y - 380); g.save(); g.translate(x, y); g.scale(0.9, 0.9); mare(g, "stomp", ph); g.restore(); g.fillStyle = "#fff"; g.fillRect(x - 200, y, 420, 3); g.fillStyle = INK; }
  } else {
    g.save(); g.translate(330, 700); sadGirl(g, t); g.restore();
    stk(g, null, 420, (c) => stSleeper(c, 0.3), 900, 300, 1);
    stk(g, null, 440, (c) => stThink(c, 0.3), 1500, 300, 1);
    stk(g, null, 440, (c) => stMare(c, 0.25), 900, 800, 1);
    stk(g, null, 400, (c) => stEyes(c, 0.5), 1500, 800, 0.9);
  }
}
