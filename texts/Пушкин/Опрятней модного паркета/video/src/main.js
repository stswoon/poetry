// ---------- Кадр: лист блокнота → сцена (или перелистывание) → строка стиха ----------
const cv = document.getElementById("scene");
const g = cv.getContext("2d", { alpha: false });
function render(t) {
  bakeAll();
  reset(g);
  drawBook(g, t);     // сцены, перелистывания, трепет уголков
  reset(g); SC = 1;
  drawVerse(g, t);    // строка стиха под голос — не дрожит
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
