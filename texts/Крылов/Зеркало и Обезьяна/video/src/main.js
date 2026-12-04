// ---------- Кадр: небо → земля → тени → объекты → значки → интерфейс ----------
const cv = document.getElementById("scene");
const g = cv.getContext("2d", { alpha: false });
function render(t) {
  reset(g);
  CAM.cx = W / 2; CAM.cy = H / 2;
  cameraAt(t);
  const vil = inVillage(t);
  const mood = vil ? ease(inv(EV.L17 - 0.1, EV.vchera + 0.3, t)) * 0.85 : 0;
  FOG = mood > 0 ? [lerp(185, 200, mood) | 0, lerp(228, 150, mood) | 0, lerp(250, 140, mood) | 0] : [185, 228, 250];
  sky(g, mood);
  if (vil) {
    drawTerrain(g, VIL.terrain);
    for (const p of peoplePoses(t)) groundShadow(g, p.x, p.z, 0.4, 0.3, 0.25);
    groundShadow(g, TABLE[0], TABLE[1], 1.2, 0.65, 0.2);
    drawObjects(g, villageObjs(t));
    if (mood > 0) { g.fillStyle = `rgba(40,20,70,${0.22 * mood})`; g.fillRect(0, 0, W, H); }
    // значки
    const kq = [KLIM[0] + 0.8, 2.6, KLIM[1] + 0.3];
    if (t > EV.L18 && t < EV.E18 + 0.4) { pixIcon(g, [7.7, 2.75, -3.3], "…", 1, win(t, EV.L18, EV.E18 + 0.4, 0.2, 0.2)); pixIcon(g, [8.6, 2.75, -2.5], "…", 1, win(t, EV.znayut - 0.3, EV.E18 + 0.4, 0.2, 0.2)); }
    if (t > EV.petra - 0.1) pixIcon(g, [PETR[0], 3.0 + 0.1 * spr(t, EV.petra), PETR[1]], "?", 1.2, clamp((t - EV.petra + 0.1) / 0.15));
    if (t > EV.nechist - 0.1 && t < EV.E18 + 0.3) pixIcon(g, kq, "!", 1, win(t, EV.nechist - 0.1, EV.E18 + 0.3, 0.1, 0.2));
  } else {
    drawTerrain(g, CLEAR.terrain);
    const mp = monkeyPose(t), bp = bearPose(t);
    const lift = Math.max(0, mp.lift || 0);
    groundShadow(g, mp.x, mp.z, 0.36 / (1 + lift), 0.3 / (1 + lift), 0.24);
    groundShadow(g, bp.x, bp.z, 0.7, 0.55, 0.26);
    groundShadow(g, 0, ZM, 2.1, 0.45, 0.2 * clamp((t - 0.6) / 0.5));
    const { objs } = clearingObjs(t);
    drawObjects(g, objs);
    // значки
    if (t > EV.tolk && t < EV.L3 + 0.2) pixIcon(g, [bp.x, 3.25, bp.z], "!", 1, win(t, EV.tolk, EV.L3 + 0.2, 0.08, 0.25));
    if (t > EV.L10 - 0.1 && t < EV.schitat + 0.05) {
      for (let i = 0; i < 6; i++) { const c = inv(EV.L10, EV.E10, t) * 6; if (c > i) { const a = spr(t, lerp(EV.L10, EV.E10, i / 6), 0.5); badge(g, [-3.4 + i * 1.25, 5.7, 0.2], i + 1, a); } }
    }
    if (t > EV.L14 - 0.1 && t < EV.E14 + 1.2) adviceBubble(g, [bp.x + 0.3, 3.5, bp.z], spr(t, EV.L14 - 0.1, 0.6), clamp((t - EV.popustu) / 0.9));
  }
  cloudWipe(g, inv(T_WIPE1[0], T_WIPE1[1], t));
  cloudWipe(g, inv(T_WIPE2[0], T_WIPE2[1], t));
  reset(g);
  drawTitle(g, t, 1.25, EV.L1 + 0.35);
  drawTitle(g, t, T_FIN, TOTAL + 5);
  drawDialog(g, t);
}
// номер на портрете кумушки
function badge(g, p, n, a) {
  const q = screenAt(p); if (!q.ok || a <= 0) return;
  const s = Math.round(q.k * 0.5 * Math.min(1.2, a));
  g.globalAlpha = clamp(a);
  g.fillStyle = "#1c1c1c"; g.fillRect(Math.round(q.x - s / 2) - 4, Math.round(q.y - s / 2) - 4, s + 8, s + 8);
  g.fillStyle = "#ffe14d"; g.fillRect(Math.round(q.x - s / 2), Math.round(q.y - s / 2), s, s);
  g.fillStyle = "#1c1c1c"; g.font = FONT(Math.round(s * 0.7)); g.textAlign = "center"; g.textBaseline = "middle"; g.fillText(String(n), Math.round(q.x), Math.round(q.y + s * 0.04));
  g.textAlign = "left"; g.globalAlpha = 1;
}
const PQ = new URLSearchParams(location.search);
const T_Q = PQ.has("t") ? +PQ.get("t") : 0;
let LAST_T = T_Q;
const seek = (t) => (CFG.probe ? probeCast(t) : render(t));
window.addEventListener("hf-seek", (e) => { LAST_T = e.detail.time; seek(LAST_T); });
let READY = false;
function boot() { makeSigns(); initVillage(); READY = true; seek(LAST_T); }
if (document.fonts && document.fonts.load) document.fonts.load("40px AB").then(() => document.fonts.ready).then(boot, boot); else boot();

const tl = gsap.timeline({ paused: true });
tl.to({ v: 0 }, { v: 1, duration: TOTAL, ease: "none", onUpdate() { const t = tl.time(); if (READY && Math.abs(t - LAST_T) > 1e-6) { LAST_T = t; seek(t); } } }, 0);
window.__timelines = window.__timelines || {};
window.__timelines["main"] = tl;
