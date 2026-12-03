// ---------- Пробы (PROBE=cast PROBE_PAGE=N): герои во всех позах крупно ----------
function probeCast(tq) {
  bakeAll();
  reset(g); g.drawImage(LACQ, 0, 0); clearMasks();
  const lab = (s, x, y) => { reset(g); g.fillStyle = "#f6d36b"; g.font = "18px monospace"; g.textAlign = "center"; g.fillText(s, x, y); g.textAlign = "left"; };
  const labs = [];
  const page = CFG.probePage | 0;
  reset(M);
  if (page === 0) {
    // Зима: все режимы
    const cells = [
      [{ mode: "stand" }, "стоит"], [{ mode: "sit", tap: 0 }, "сидит"], [{ mode: "sit", tap: 1, hand: [20, 50], hand2: [30, 40], look: 0.25 }, "сидит, стучит ногой, щека"],
      [{ mode: "run", ph: 0, flare: 1, lean: 0.25, hand: [40, -10], icicle: 1 }, "бег 0"], [{ mode: "run", ph: 0.25, flare: 1, lean: 0.25, hand: [40, 0], icicle: 1 }, "бег .25"],
      [{ mode: "run", ph: 0.5, flare: 1, lean: 0.25, hand: [40, -10], icicle: 1 }, "бег .5"], [{ mode: "run", ph: 0.75, flare: 1, lean: 0.25, hand: [40, 0], icicle: 1 }, "бег .75"],
      [{ mode: "crouch", hand: [30, 10], hand2: [34, 20], lean: 0.3 }, "присела, прячется"], [{ mode: "jump", flare: 0.8, hand: [40, -40], hand2: [30, -30], icicle: 1, icA: -1.4 }, "прыжок"],
      [{ mode: "stand", hand: [26, -52], pose1: "point", mouth: "shh", eyes: "wink" }, "тсс, подмигивает"], [{ mode: "push", ph: 0.2, lean: 0.45, hand: [60, 10], hand2: [56, 22], both: true }, "толкает ковёр"],
      [{ mode: "stand", hand: [44, 0], icicle: 1, icA: 0.3, hand2: [24, 28], eyes: "closed" }, "царапает иглой"],
    ];
    cells.forEach(([st, name], i) => {
      const cx = 180 + (i % 6) * 310, cy = 440 + Math.floor(i / 6) * 470;
      drawWinter(M, { ...st, x: cx, y: cy, s: 1.15, dir: 1, t: 0.3 });
      labs.push([name, cx, cy + 40]);
    });
  } else if (page === 1) {
    // Зима по ролику: 24 момента подряд
    const n = 24, t0 = EV.L2, t1 = EV.fin;
    for (let i = 0; i < n; i++) {
      const t = lerp(t0, t1, i / (n - 1)), st = winterState(t);
      const cx = 160 + (i % 6) * 320, cy = 230 + Math.floor(i / 6) * 265;
      if (st) drawWinter(M, { ...st, x: cx, y: cy, s: 0.62, t });
      labs.push([`t=${t.toFixed(2)} ${st ? st.mode : "—"}`, cx, cy + 28]);
    }
  } else if (page === 2) {
    // Татьяна
    const cells = [["sleep", 0], ["sit", 0], ["stretch", 0], ["walk", 0], ["walk", 0.25], ["walk", 0.5], ["walk", 0.75], ["sill", 0], ["front", 0], ["front-touch", 0], ["front-wave", 0], ["front-wave", 0.5]];
    cells.forEach(([mode, ph], i) => {
      const cx = 170 + (i % 6) * 315, cy = 470 + Math.floor(i / 6) * 480;
      drawTatiana(M, { mode, ph, x: cx, y: cy, s: 1.0, t: 0.4 });
      labs.push([`${mode} ${ph}`, cx, cy + 34]);
    });
  } else if (page === 3) {
    // сороки
    const cells = [["stand", 0], ["hop", 0.2], ["hop", 0.5], ["chatter", 0], ["peck", 0], ["fly", 0], ["fly", 0.5], ["tug", 0]];
    cells.forEach(([mode, ph], i) => {
      const cx = 200 + (i % 4) * 460, cy = 380 + Math.floor(i / 4) * 450;
      drawMagpie(M, { mode, ph, x: cx, y: cy, s: 1.6, dir: 1, t: 0.4 });
      labs.push([`${mode} ${ph}`, cx, cy + 50]);
    });
  } else if (page === 4) {
    // Татьяна и сороки по ролику
    const n = 12, t0 = EV.L5, t1 = EV.E6;
    for (let i = 0; i < n; i++) {
      const t = lerp(t0, t1, i / (n - 1)), st = tatianaState(t);
      const cx = 170 + (i % 6) * 315, cy = 470 + Math.floor(i / 6) * 480;
      if (st) drawTatiana(M, { ...st, x: cx, y: cy, s: 0.9, t });
      labs.push([`t=${t.toFixed(2)} ${st ? st.mode : "—"}`, cx, cy + 34]);
    }
  }
  reset(g); composeFoil(g, 300, 200, null);
  for (const l of labs) lab(...l);
}
