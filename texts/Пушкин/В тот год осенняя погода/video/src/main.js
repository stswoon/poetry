// ---------- Кадр: лак → маска процарапанного (сцена) → фольга → строки ----------
const cv = document.getElementById("scene");
const g = cv.getContext("2d", { alpha: false });
function bakeAll() { if (!FOIL) { FOIL = bakeFoil(false); GOLD = bakeFoil(true); LACQ = bakeLacq(); } }
function clearMasks() { reset(M); M.clearRect(0, 0, W, H); reset(GM); GM.clearRect(0, 0, W, H); }
function render(t) {
  bakeAll();
  reset(g); g.drawImage(LACQ, 0, 0);
  clearMasks();
  const fx = drawFrame(t); // сцены рисуют в M и GM, возвращают сдвиг фольги и блик
  reset(g); composeFoil(g, fx.ox, fx.oy, fx.band);
  reset(g); drawVerse(g, t);
}
const PQ = new URLSearchParams(location.search);
const T_Q = PQ.has("t") ? +PQ.get("t") : 0;
let LAST_T = T_Q;
const seek = (t) => (CFG.probe ? probeCast(t) : render(t));
window.addEventListener("hf-seek", (e) => { LAST_T = e.detail.time; seek(LAST_T); });
let READY = false;
function boot() { READY = true; seek(LAST_T); }
if (document.fonts && document.fonts.ready) document.fonts.ready.then(boot); else boot();

const tl = gsap.timeline({ paused: true });
tl.to({ v: 0 }, { v: 1, duration: TOTAL, ease: "none", onUpdate() { const t = tl.time(); if (READY && Math.abs(t - LAST_T) > 1e-6) { LAST_T = t; seek(t); } } }, 0);
window.__timelines = window.__timelines || {};
window.__timelines["main"] = tl;
