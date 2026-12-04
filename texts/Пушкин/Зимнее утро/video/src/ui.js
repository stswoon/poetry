// ---------- Интерфейс мессенджера: обои, шапка, пузыри, опрос, экран блокировки ----------
const BLUE1 = "#4a95ff", BLUE2 = "#2f6ff0", INK = "#151826", GREY = "#8a90a6";
const CH_R = 1840, CH_L = 700;           // колонка чата: пузыри Пушкина прижаты вправо
const BUB_PX = 48, BUB_H = 92, BUB_GAP = 18;

// обои: градиент (warm 0…1 — янтарный вечер у печки) и дудл-узор, который медленно плывёт
function wallpaper(g, t, warm = 0) {
  const gr = g.createLinearGradient(0, 0, W, H);
  const c = (a, b) => { const A = parseInt(a.slice(1), 16), B = parseInt(b.slice(1), 16); const m = (s) => Math.round(lerp((A >> s) & 255, (B >> s) & 255, warm)); return `rgb(${m(16)},${m(8)},${m(0)})`; };
  gr.addColorStop(0, c("#8ec5ff", "#ffcf7a")); gr.addColorStop(0.55, c("#b8a6ff", "#ff9f5a")); gr.addColorStop(1, c("#ffb3d1", "#ff7a6b"));
  g.fillStyle = gr; g.fillRect(0, 0, W, H);
  g.save(); g.globalAlpha = 0.2; g.strokeStyle = "#ffffff"; g.lineWidth = 4; g.lineCap = "round";
  const off = (t * 14) % 180;
  for (let y = -180; y < H + 180; y += 180) for (let x = -180; x < W + 180; x += 180) {
    const X = x + off, Y = y + off * 0.5, k = (Math.round(x / 180) + Math.round(y / 180)) & 1;
    if (k) { for (let i = 0; i < 3; i++) { g.beginPath(); const a = (i * PI) / 3; g.moveTo(X + 40 + Math.cos(a) * 22, Y + 40 + Math.sin(a) * 22); g.lineTo(X + 40 - Math.cos(a) * 22, Y + 40 - Math.sin(a) * 22); g.stroke(); } }
    else { g.beginPath(); g.arc(X + 120, Y + 120, 16, 0, TAU); g.stroke(); for (let i = 0; i < 4; i++) { const a = (i * PI) / 2; g.beginPath(); g.moveTo(X + 120 + Math.cos(a) * 26, Y + 120 + Math.sin(a) * 26); g.lineTo(X + 120 + Math.cos(a) * 36, Y + 120 + Math.sin(a) * 36); g.stroke(); } }
  }
  g.restore();
}

// аватар красавицы в круге
function avatarGirl(g, x, y, r, eyes = 1) {
  g.save(); circ(g, x, y, r); g.clip();
  const gr = g.createLinearGradient(x - r, y - r, x + r, y + r); gr.addColorStop(0, "#ffd0e1"); gr.addColorStop(1, "#c9b8ff"); g.fillStyle = gr; g.fillRect(x - r, y - r, 2 * r, 2 * r);
  g.translate(x, y + r * 0.2); const s = r / 125; g.scale(s, s); ellp(g, 0, 190, 150, 90); fillC(g, SHAWL); girlHead(g, { eyes });
  g.restore();
}
function avatarPushkin(g, x, y, r) {
  g.save(); circ(g, x, y, r); g.clip();
  const gr = g.createLinearGradient(x - r, y - r, x + r, y + r); gr.addColorStop(0, "#9fd0ff"); gr.addColorStop(1, "#5b7cff"); g.fillStyle = gr; g.fillRect(x - r, y - r, 2 * r, 2 * r);
  g.translate(x, y + r * 0.22); const s = r / 128; g.scale(s, s); ellp(g, 0, 200, 150, 90); fillC(g, COAT); pushkinHead(g, { mouth: "smile" });
  g.restore();
}
// снежинка-значок рядом с именем
function iconFlake(g, x, y, r, col = "#5fc3ff") {
  g.save(); g.translate(x, y); g.lineCap = "round";
  for (let i = 0; i < 3; i++) { g.save(); g.rotate((i * PI) / 3); g.beginPath(); g.moveTo(0, -r); g.lineTo(0, r); strokeC(g, col, r * 0.28); g.restore(); }
  g.restore();
}

// шапка чата. status: строка, online 0…1 (зелёная точка), typing 0…1
function header(g, t, st) {
  g.save();
  g.fillStyle = "rgba(255,255,255,0.86)"; g.fillRect(0, 0, W, 124);
  g.fillStyle = "rgba(20,24,60,0.06)"; g.fillRect(0, 124, W, 3);
  g.font = font(64, 800); g.fillStyle = BLUE2; g.textBaseline = "middle"; g.textAlign = "left"; g.fillText("‹", 44, 56);
  avatarGirl(g, 160, 62, 46, st.eyes);
  if (st.online > 0) { circ(g, 196, 96, 13 * st.online); fillC(g, "#ffffff"); circ(g, 196, 96, 9 * st.online); fillC(g, "#2ecc71"); }
  g.font = font(40, 800); g.fillStyle = INK; g.fillText("Красавица", 228, 44);
  const nw = g.measureText("Красавица").width; iconFlake(g, 228 + nw + 26, 44, 15);
  g.font = font(28, 700);
  if (st.typing > 0) {
    g.fillStyle = BLUE2; g.fillText("печатает", 228, 90);
    const tw = g.measureText("печатает").width;
    for (let i = 0; i < 3; i++) { circ(g, 228 + tw + 14 + i * 14, 94, 4); fillC(g, `rgba(47,111,240,${0.35 + 0.65 * Math.max(0, Math.sin(t * 8 - i))})`); }
  } else if (st.online > 0.5) { g.fillStyle = "#22a35a"; g.fillText("в сети", 228, 90); }
  else {
    g.fillStyle = GREY; g.fillText("была в сети ", 228, 90);
    const tw = g.measureText("была в сети ").width; g.font = font(28, 800); g.fillStyle = BLUE2; g.fillText("вечор", 228 + tw, 90);
  }
  // плашка с названием стиха — всегда на виду
  g.font = font(30, 800); const lab = "А. С. Пушкин · «Зимнее утро»"; const lw = g.measureText(lab).width;
  g.save(); g.translate(W - 70 - lw / 2, 62); g.rotate(0.02);
  rr(g, -lw / 2 - 26, -30, lw + 52, 60, 30); fillC(g, "#ff4f8b"); g.fillStyle = "#ffffff"; g.textAlign = "center"; g.fillText(lab, 0, 2);
  g.restore();
  g.restore();
}

// пузырь сообщения Пушкина (справа). k — появление 0…1 (пружина), read — синие галочки, hl — подсветка текущей строки
function bubbleW(g, text) { g.font = font(BUB_PX, 700); text = text.replace(/…/g, "..."); return g.measureText(text).width + 60 + 118; }
const shown = (s) => s.replace(/…/g, "...");
function bubble(g, text, yb, k, o = {}) {
  if (k <= 0.001) return;
  text = shown(text);
  g.font = font(BUB_PX, 700);
  const tw = g.measureText(text).width, w = tw + 60 + 118, x = CH_R - w;
  g.save();
  g.translate(CH_R, yb); g.scale(lerp(0.6, 1, k), lerp(0.6, 1, k)); g.translate(-CH_R, -yb); g.globalAlpha *= clamp(k * 1.6);
  g.shadowColor = "rgba(30,40,140,0.25)"; g.shadowBlur = 20; g.shadowOffsetY = 8;
  rr(g, x, yb - BUB_H, w, BUB_H, [40, 40, 12, 40]);
  const gr = g.createLinearGradient(0, yb - BUB_H, 0, yb); gr.addColorStop(0, BLUE1); gr.addColorStop(1, BLUE2); g.fillStyle = gr; g.fill();
  g.shadowColor = "transparent";
  if (o.hl > 0) { rr(g, x - 6, yb - BUB_H - 6, w + 12, BUB_H + 12, [46, 46, 16, 46]); strokeC(g, `rgba(255,255,255,${0.85 * o.hl})`, 6); }
  g.fillStyle = "#ffffff"; g.textBaseline = "middle"; g.textAlign = "left"; g.fillText(text, x + 30, yb - BUB_H / 2 + 2);
  g.font = font(22, 700); g.fillStyle = "rgba(255,255,255,0.8)"; g.fillText(o.time || "08:01", x + 30 + tw + 22, yb - 26);
  // галочки
  const cx = x + w - 34, cy = yb - 26; g.lineCap = "round";
  g.beginPath(); g.moveTo(cx - 12, cy); g.lineTo(cx - 6, cy + 6); g.lineTo(cx + 4, cy - 6); strokeC(g, o.read ? "#b9f3ff" : "rgba(255,255,255,0.8)", 3.5);
  if (o.read) { g.beginPath(); g.moveTo(cx - 2, cy + 4); g.lineTo(cx + 0, cy + 6); g.lineTo(cx + 10, cy - 6); strokeC(g, "#b9f3ff", 3.5); }
  // реакция на пузыре
  if (o.react > 0) {
    const rx = x - 4, ry = yb + 4, s = o.react;
    g.save(); g.translate(rx, ry); g.scale(s, s);
    rr(g, -44, -28, 88, 56, 28); fillC(g, "#ffffff"); g.shadowColor = "transparent";
    stkText(g, "zZ", 0, 2, 30, "#5a4bd6", "#ffffff", 0.1);
    g.restore();
  }
  g.restore();
}
// входящее сообщение (слева в колонке) — стикер или ответ
function bubbleIn(g, yb, k, w, h, draw) {
  if (k <= 0.001) return;
  const x = CH_L;
  g.save(); g.translate(x, yb); g.scale(lerp(0.6, 1, k), lerp(0.6, 1, k)); g.translate(-x, -yb); g.globalAlpha *= clamp(k * 1.6);
  g.shadowColor = "rgba(30,40,140,0.2)"; g.shadowBlur = 20; g.shadowOffsetY = 8;
  rr(g, x, yb - h, w, h, [40, 40, 40, 12]); fillC(g, "#ffffff"); g.shadowColor = "transparent";
  draw(g, x, yb - h, w, h);
  g.restore();
}
function typingIn(g, t, yb, k) {
  bubbleIn(g, yb, k, 150, 74, (c, x, y, w, h) => { for (let i = 0; i < 3; i++) { circ(c, x + 44 + i * 30, y + h / 2, 9); fillC(c, `rgba(140,148,170,${0.35 + 0.65 * Math.max(0, Math.sin(t * 9 - i * 0.9))})`); } });
}

// вложение-фото в чате: миниатюра сцены с подписью
function photoBubble(g, yb, k, w, h, label, drawThumb) {
  if (k <= 0.001) return;
  const x = CH_R - w;
  g.save(); g.translate(CH_R, yb); g.scale(lerp(0.6, 1, k), lerp(0.6, 1, k)); g.translate(-CH_R, -yb); g.globalAlpha *= clamp(k * 1.6);
  g.shadowColor = "rgba(30,40,140,0.25)"; g.shadowBlur = 20; g.shadowOffsetY = 8;
  rr(g, x, yb - h, w, h, [36, 36, 12, 36]); fillC(g, BLUE2); g.shadowColor = "transparent";
  g.save(); rr(g, x + 10, yb - h + 10, w - 20, h - 20, 28); g.clip(); g.translate(x + 10, yb - h + 10); drawThumb(g, w - 20, h - 20); g.restore();
  g.font = font(24, 800); const lw = g.measureText(label).width;
  rr(g, x + 24, yb - h + 24, lw + 32, 42, 21); fillC(g, "rgba(10,14,40,0.55)"); g.fillStyle = "#ffffff"; g.textBaseline = "middle"; g.textAlign = "left"; g.fillText(label, x + 40, yb - h + 46);
  g.restore();
}

// опрос: варианты с полосками; vote 0…1 — голоса набегают
function pollCard(g, yb, k, vote) {
  if (k <= 0.001) return;
  const w = 720, h = 330, x = CH_R - w;
  g.save(); g.translate(CH_R, yb); g.scale(lerp(0.6, 1, k), lerp(0.6, 1, k)); g.translate(-CH_R, -yb); g.globalAlpha *= clamp(k * 1.6);
  g.shadowColor = "rgba(30,40,140,0.25)"; g.shadowBlur = 20; g.shadowOffsetY = 8;
  rr(g, x, yb - h, w, h, [36, 36, 12, 36]); const gr = g.createLinearGradient(0, yb - h, 0, yb); gr.addColorStop(0, BLUE1); gr.addColorStop(1, BLUE2); g.fillStyle = gr; g.fill(); g.shadowColor = "transparent";
  g.textBaseline = "middle"; g.textAlign = "left";
  g.font = font(26, 800); g.fillStyle = "rgba(255,255,255,0.8)"; g.fillText("ОПРОС", x + 34, yb - h + 42);
  g.font = font(36, 800); g.fillStyle = "#ffffff"; g.fillText("Запрягаем?", x + 34, yb - h + 92);
  const opts = [["Да!", 0.35], ["Конечно, да!", 0.65]];
  opts.forEach(([lab, share], i) => {
    const y = yb - h + 150 + i * 80, p = clamp(vote) * share;
    rr(g, x + 30, y, w - 60, 60, 30); fillC(g, "rgba(255,255,255,0.18)");
    if (p > 0.005) { rr(g, x + 30, y, Math.max(60, (w - 60) * p / 0.65), 60, 30); fillC(g, "rgba(255,255,255,0.42)"); }
    g.font = font(32, 800); g.fillStyle = "#ffffff"; g.fillText(lab, x + 56, y + 31);
    g.textAlign = "right"; g.fillText(Math.round(p * 100) + "%", x + w - 56, y + 31); g.textAlign = "left";
  });
  g.restore();
}

// подпись строки поверх раскрытого вложения: текущая крупно, предыдущая бледнее
function caption(g, cur, prev, kc, kp) {
  cur = cur && shown(cur); prev = prev && shown(prev);
  g.save(); g.textAlign = "center"; g.textBaseline = "middle";
  const y = 990;
  if (prev && kp > 0.01) {
    g.font = font(36, 700); const w = g.measureText(prev).width + 60;
    g.globalAlpha = kp * 0.8; rr(g, W / 2 - w / 2, y - 132, w, 58, 29); fillC(g, "rgba(10,14,40,0.45)"); g.fillStyle = "#ffffff"; g.fillText(prev, W / 2, y - 102);
  }
  if (cur && kc > 0.01) {
    g.font = font(54, 800); const w = g.measureText(cur).width + 90;
    g.globalAlpha = clamp(kc * 1.5); g.translate(W / 2, y); g.scale(lerp(0.8, 1, kc), lerp(0.8, 1, kc));
    g.shadowColor = "rgba(20,30,120,0.35)"; g.shadowBlur = 24; g.shadowOffsetY = 10;
    rr(g, -w / 2, -48, w, 96, 48); const gr = g.createLinearGradient(0, -48, 0, 48); gr.addColorStop(0, BLUE1); gr.addColorStop(1, BLUE2); g.fillStyle = gr; g.fill();
    g.shadowColor = "transparent"; g.fillStyle = "#ffffff"; g.fillText(cur, 0, 3);
  }
  g.restore();
}
