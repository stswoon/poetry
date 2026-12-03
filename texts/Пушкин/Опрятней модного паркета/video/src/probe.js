// ---------- Проба героев: каждая поза крупно, ряд моментов подряд (PROBE=cast PROBE_PAGE=n) ----------
// Страница 0: мальчишки (skate по фазам, glide, laugh, catch, stand). Страница 1: гусь (walk, test, slip по фазам, back, sit, belly).
// Время t двигает фазу: снимки с шагом 0,2–0,3 с дают ряд поз.
function probeCast(t) {
  bakeAll(); reset(g);
  g.drawImage(PAPER, 0, 0);
  BOIL = Math.floor(t * FPS_D);
  const page = CFG.probePage;
  g.font = '600 30px "Caveat"'; g.fillStyle = INK;
  if (page === 0) {
    const looks = [{ hat: "ushanka", seed: 1 }, { hat: "pompom", seed: 7 }, { hat: "tied", seed: 13 }];
    const modes = [["skate", 0], ["skate", 0.25], ["skate", 0.5], ["skate", 0.75], ["glide", 0], ["laugh", 0], ["catch", 0], ["stand", 0]];
    modes.forEach(([m, ph], i) => {
      const cx = 130 + (i % 4) * 440, cy = 470 + Math.floor(i / 4) * 500;
      SC = 1; g.setTransform(1, 0, 0, 1, 0, 0);
      g.fillText(`${m} ${ph} t=${t.toFixed(2)}`, cx - 100, cy + 50);
      pen(g, [[cx - 120, cy], [cx + 200, cy]], { w: 1, a: 0.4 });
      const look = looks[i % 3];
      drawBoy(g, cx + 40, cy, boyPose(m, t, ph), { ...look, size: 1.6 }, 1, t);
    });
  } else if (page === 1) {
    const items = [["walk", t * 60], ["test", 0.25], ["slip", 0.12], ["slip", 0.3], ["slip", 0.42], ["slip", 0.55], ["slip", 0.66], ["slip", 0.8], ["back", 0], ["sit", 0.5], ["sit", 1], ["belly", 0]];
    items.forEach(([m, k], i) => {
      const cx = 280 + (i % 4) * 450, cy = 330 + Math.floor(i / 4) * 340;
      SC = 1; g.setTransform(1, 0, 0, 1, 0, 0);
      g.fillText(`${m} k=${(+k).toFixed(2)}`, cx - 100, cy + 40);
      pen(g, [[cx - 200, cy], [cx + 160, cy]], { w: 1, a: 0.4 });
      drawGoose(g, cx, cy, goosePose(m, t, k), -1, 1.15, t, 3);
    });
  } else { // страница 2: ходьба гуся по фазам, крупно
    for (let i = 0; i < 8; i++) {
      const k = i * 34 / 4, cx = 260 + (i % 4) * 450, cy = 440 + Math.floor(i / 4) * 480;
      SC = 1; g.setTransform(1, 0, 0, 1, 0, 0);
      g.fillText(`walk k=${k.toFixed(1)}`, cx - 100, cy + 40);
      pen(g, [[cx - 200, cy], [cx + 160, cy]], { w: 1, a: 0.4 });
      drawGoose(g, cx, cy, goosePose("walk", t, k), -1, 1.6, t, 3);
    }
  }
}
