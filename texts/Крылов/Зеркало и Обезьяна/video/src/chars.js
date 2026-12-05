// ---------- Герои из брусков. Локально: лицо смотрит в +z, рост от земли (y=0) вверх ----------
// Пиксельные рожицы — строки символов; палитра у каждого героя своя.
const MF = "#8f5730", MSK = "#f1c79a", MSK2 = "#dda678";
const MPAL = { F: MF, S: MSK, s: MSK2, B: "#3a2312", W: "#ffffff", K: "#161010", M: "#3a1a10", R: "#ef6f8e", r: "#ff9fb4", T: "#fffbe8" };
const MHEAD = {
  neutral: ["FFFFFFFFFF", "FFFFSSFFFF", "FSBBSSBBSF", "FSWKSSKWSF", "FSSSSSSSSF", "FSSSssSSSF", "FSSSSSSSSF", "SSSSSSSSSS", "SSSSSSSSSS", "SSSSSSSSSS"],
  wide: ["FFFFFFFFFF", "FBBFSSFBBF", "FSSSSSSSSF", "FWKSSSSKWF", "FWWSSSSWWF", "FSSSssSSSF", "FSSSSSSSSF", "SSSSSSSSSS", "SSSSSSSSSS", "SSSSSSSSSS"],
  grimace: ["FFFFFFFFFF", "FFFFSSFBBF", "FBBSSSSSSF", "FSKKSSWKSF", "FSSSSSWWSF", "FSSSssSSSF", "FSSSSSSSSF", "SSSSSSSSSS", "SSSSSSSSSS", "SSSSSSSSSS"],
  grimace2: ["FFFFFFFFFF", "FBBFSSFFFF", "FSSSSSSBBF", "FSKWSSKKSF", "FSWWSSSSSF", "FSSSssSSSF", "FSSSSSSSSF", "SSSSSSSSSS", "SSSSSSSSSS", "SSSSSSSSSS"],
  laugh: ["FFFFFFFFFF", "FFFFSSFFFF", "FSSKSSKSSF", "FSKSKKSKSF", "FSSSSSSSSF", "FSSSssSSSF", "FSSSSSSSSF", "SSSSSSSSSS", "SSSSSSSSSS", "SSSSSSSSSS"],
  sad: ["FFFFFFFFFF", "FFFFSSFFFF", "FSSBSSBSSF", "FSKKSSKKSF", "FSSSSSSSSF", "FSSSssSSSF", "FSSSSSSSSF", "SSSSSSSSSS", "SSSSSSSSSS", "SSSSSSSSSS"],
  smug: ["FFFFFFFFFF", "FFFFSSFFFF", "FSBBSSBBSF", "FSKKSSKKSF", "FSSSSSSSSF", "FSSSssSSSF", "FSSSSSSSSF", "SSSSSSSSSS", "SSSSSSSSSS", "SSSSSSSSSS"],
  side: ["FFFFFFFFFF", "FFFFSSFFFF", "FSBBSSBBSF", "FSWKSSWKSF", "FSSSSSSSSF", "FSSSssSSSF", "FSSSSSSSSF", "SSSSSSSSSS", "SSSSSSSSSS", "SSSSSSSSSS"],
  up: ["FFFFFFFFFF", "FFFFSSFFFF", "FSBBSSBBSF", "FSKWSSWKSF", "FSWWSSWWSF", "FSSSssSSSF", "FSSSSSSSSF", "SSSSSSSSSS", "SSSSSSSSSS", "SSSSSSSSSS"],
};
const MMOUTH = {
  smile: ["SSSKSKSS", "SSSSSSSS", "SMSSSSMS", "SSMMMMSS"],
  tongue: ["SSSKSKSS", "SMTTTTMS", "SMMMMMMS", "SSMRRMSS"],
  laugh: ["SSSKSKSS", "SMMMMMMS", "SMMRRMMS", "SSMMMMSS"],
  o: ["SSSKSKSS", "SSSSSSSS", "SSSMMSSS", "SSSMMSSS"],
  smug: ["SSSKSKSS", "SSSSSSSS", "SSSSSSMS", "SSMMMMSS"],
  frown: ["SSSKSKSS", "SSSSSSSS", "SSMMMMSS", "SMSSSSMS"],
  small: ["SSSKSKSS", "SSSSSSSS", "SSSMMSSS", "SSSSSSSS"],
  wide: ["SSSKSKSS", "MTTTTTTM", "MMMMMMMM", "SMMRRMMS"],
};
const FACE = {
  neutral: ["neutral", "smile"], surprised: ["wide", "o"], grimace: ["grimace", "tongue"], grimace2: ["grimace2", "wide"], laugh: ["laugh", "laugh"],
  sad: ["sad", "frown"], proud: ["smug", "smug"], whisper: ["side", "small"], count: ["up", "small"], tongue: ["laugh", "tongue"],
};
const pix = (rows, pal) => ({ rows, pal });
const limbTex = (furC, skinC) => (i, j, n) => (j === n - 1 ? skinC : furC);
// Мартышка. p: {x,z,ry,lift,lean,legR,legL,armR:[rx,rz],armL,head:[rx,ry,rz],tail,face,bow}
function monkeyBoxes(p, Mroot) {
  const L = [];
  const R = chain(Mroot || MI(), MT(p.x, p.lift || 0, p.z), MY_(p.ry || 0), MT(0, 0.48, 0), MX_(p.lean || 0), MZ_(p.tilt || 0), MT(0, -0.48, 0));
  const lt = limbTex(MF, MSK);
  const leg = (sx, a, lz) => {
    const P = chain(R, MT(sx * 0.16, 0.48, 0), MZ_((lz || 0) * sx), MX_(a));
    box(L, P, [0, -0.21, 0], [0.22, 0.42, 0.22], MF, { n: 3, tex: { f: lt, b: lt, l: lt, r: lt }, cols: { d: MSK } });
    box(L, P, [0, -0.45, 0.07], [0.24, 0.07, 0.36], MSK, { n: 2, bias: -0.02 });
  };
  leg(-1, p.legR || 0, p.legRz); leg(1, p.legL || 0, p.legLz);
  box(L, R, [0, 0.84, 0], [0.62, 0.74, 0.44], MF, { n: 4, tex: { f: (i, j) => (i > 0 && i < 3 && j > 0 ? MSK : MF) } });
  // хвост из звеньев
  let tp = chain(R, MT(0, 0.6, -0.22)); const tw = p.tail || 0;
  for (let k = 0; k < 7; k++) { tp = chain(tp, MX_(k < 2 ? -0.25 : 0.5 + 0.12 * tw), MZ_(0.12 * tw), MT(0, 0.02, -0.15)); box(L, tp, [0, 0, 0], [0.13, 0.13, 0.16], MF, { n: 1, seed: k }); }
  const arm = (sx, a) => {
    const P = chain(R, MT(sx * 0.45, 1.03, 0), MZ_((a[1] || 0) * sx), MX_(a[0] || 0));
    box(L, P, [0, -0.34, 0], [0.2, 0.7, 0.2], MF, { n: 3, tex: { f: lt, b: lt, l: lt, r: lt }, cols: { d: MSK } });
  };
  arm(-1, p.armR || [0, 0.15]); arm(1, p.armL || [0, 0.15]);
  const h = p.head || [0, 0, 0];
  const Hd = chain(R, MT(0, 1.6, 0), MY_(h[1]), MX_(h[0]), MZ_(h[2]));
  const fc = FACE[p.face || "neutral"];
  box(L, Hd, [0, 0, 0], [0.92, 0.86, 0.8], MF, { n: 4, tex: { f: pix(MHEAD[fc[0]], MPAL) } });
  box(L, Hd, [0, -0.2, 0.46], [0.56, 0.36, 0.14], MSK, { tex: { f: pix(MMOUTH[fc[1]], MPAL) }, cols: { t: MSK, d: MSK2 } });
  box(L, Hd, [-0.53, 0.02, 0], [0.14, 0.34, 0.28], MSK2, { n: 2, cols: { l: MSK, r: MSK } });
  box(L, Hd, [0.53, 0.02, 0], [0.14, 0.34, 0.28], MSK2, { n: 2, cols: { l: MSK, r: MSK } });
  box(L, Hd, [0, 0.5, -0.05], [0.3, 0.16, 0.3], MF, { n: 1 });
  if (p.bow) { box(L, Hd, [-0.2, 0.52, 0.1], [0.22, 0.2, 0.1], p.bow, { n: 1 }); box(L, Hd, [0.2, 0.52, 0.1], [0.22, 0.2, 0.1], p.bow, { n: 1 }); box(L, Hd, [0, 0.52, 0.12], [0.1, 0.12, 0.12], "#ffffff", { n: 1 }); }
  return L;
}
// голова-портрет кумушки (без тела)
function gossipHead(L, M, face, bow, fur) {
  const fc = FACE[face];
  const pal = { ...MPAL, F: fur };
  box(L, M, [0, 0, 0], [0.92, 0.86, 0.8], fur, { n: 3, tex: { f: pix(MHEAD[fc[0]], pal) } });
  box(L, M, [0, -0.2, 0.46], [0.56, 0.36, 0.14], MSK, { tex: { f: pix(MMOUTH[fc[1]], pal) } });
  box(L, M, [-0.53, 0.02, 0], [0.14, 0.34, 0.28], MSK2, { n: 1 });
  box(L, M, [0.53, 0.02, 0], [0.14, 0.34, 0.28], MSK2, { n: 1 });
  box(L, M, [-0.22, 0.52, 0.1], [0.24, 0.2, 0.12], bow, { n: 1 }); box(L, M, [0.22, 0.52, 0.1], [0.24, 0.2, 0.12], bow, { n: 1 }); box(L, M, [0, 0.52, 0.13], [0.12, 0.13, 0.13], "#ffffff", { n: 1 });
}
// Мишка. p: {x,z,ry,lean,armR,armL,head,face,legR,legL}
const BF = "#6d4427", BM = "#c99d6c";
const BPAL = { B: BF, D: "#3b2414", K: "#141010", W: "#ffffff", L: BM, M: "#4a2a18", m: "#a8784c" };
const BHEAD = {
  neutral: ["BBBBBBBBBB", "BBBBBBBBBB", "BDDBBBBDDB", "BBKBBBBKBB", "BBBBBBBBBB", "BBBBBBBBBB", "BBBBBBBBBB", "BBBBBBBBBB", "BBBBBBBBBB", "BBBBBBBBBB"],
  skeptic: ["BBBBBBBBBB", "BBBBBBBDDB", "BDDBBBBBBB", "BBKBBBBKBB", "BBBBBBBBBB", "BBBBBBBBBB", "BBBBBBBBBB", "BBBBBBBBBB", "BBBBBBBBBB", "BBBBBBBBBB"],
  surprised: ["BBBBBBBBBB", "BDDBBBBDDB", "BBBBBBBBBB", "BWKBBBBKWB", "BWWBBBBWWB", "BBBBBBBBBB", "BBBBBBBBBB", "BBBBBBBBBB", "BBBBBBBBBB", "BBBBBBBBBB"],
  wise: ["BBBBBBBBBB", "BBBBBBBBBB", "BDDBBBBDDB", "BKKBBBBKKB", "BBBBBBBBBB", "BBBBBBBBBB", "BBBBBBBBBB", "BBBBBBBBBB", "BBBBBBBBBB", "BBBBBBBBBB"],
  tired: ["BBBBBBBBBB", "BBBBBBBBBB", "BBDDBBDDBB", "BKKBBBBKKB", "BBBBBBBBBB", "BBBBBBBBBB", "BBBBBBBBBB", "BBBBBBBBBB", "BBBBBBBBBB", "BBBBBBBBBB"],
};
const BMOUTH = {
  flat: ["LLKKLL", "LLKKLL", "LLLLLL", "LMMMML"],
  smile: ["LLKKLL", "LLKKLL", "MLLLLM", "LMMMML"],
  o: ["LLKKLL", "LLKKLL", "LLMMLL", "LLMMLL"],
  frown: ["LLKKLL", "LLKKLL", "LMMMML", "MLLLLM"],
};
const BFACE = { neutral: ["neutral", "flat"], skeptic: ["skeptic", "flat"], surprised: ["surprised", "o"], wise: ["wise", "smile"], tired: ["tired", "frown"] };
function bearBoxes(p, Mroot) {
  const L = [];
  const M = chain(Mroot || MI(), MT(p.x, p.lift || 0, p.z), MY_(p.ry || 0), MT(0, 0.68, 0), MX_(p.lean || 0), MT(0, -0.68, 0));
  const legM = (sx, a) => chain(M, MT(sx * 0.32, 0.68, 0), MX_(a || 0));
  [[-1, p.legR], [1, p.legL]].forEach(([sx, a]) => { const P = legM(sx, a); box(L, P, [0, -0.32, 0], [0.42, 0.64, 0.46], BF, { n: 3 }); box(L, P, [0, -0.64, 0.08], [0.46, 0.09, 0.6], "#4e301b", { n: 2, bias: -0.02 }); });
  box(L, M, [0, 1.3, 0], [1.16, 1.26, 0.82], BF, { n: 5, tex: { f: (i, j) => (i >= 1 && i <= 3 && j >= 1 ? BM : BF) } });
  const arm = (sx, a) => { const P = chain(M, MT(sx * 0.72, 1.8, 0), MZ_((a[1] || 0) * sx), MX_(a[0] || 0)); box(L, P, [0, -0.44, 0], [0.36, 0.92, 0.38], BF, { n: 3, cols: { d: BM }, tex: { f: limbTex(BF, BM), b: limbTex(BF, BM), l: limbTex(BF, BM), r: limbTex(BF, BM) } }); };
  arm(-1, p.armR || [0, 0.08]); arm(1, p.armL || [0, 0.08]);
  const h = p.head || [0, 0, 0];
  const Hd = chain(M, MT(0, 2.31, 0.02), MY_(h[1]), MX_(h[0]), MZ_(h[2]));
  const fc = BFACE[p.face || "neutral"];
  box(L, Hd, [0, 0.04, 0], [0.98, 0.9, 0.86], BF, { n: 4, tex: { f: pix(BHEAD[fc[0]], BPAL) } });
  box(L, Hd, [0, -0.18, 0.5], [0.52, 0.36, 0.2], BM, { tex: { f: pix(BMOUTH[fc[1]], BPAL) } });
  box(L, Hd, [-0.4, 0.56, 0], [0.26, 0.22, 0.16], BF, { n: 1, cols: { f: BM } });
  box(L, Hd, [0.4, 0.56, 0], [0.26, 0.22, 0.16], BF, { n: 1, cols: { f: BM } });
  return L;
}
// Человечки деревни. p: {x,z,ry,armR,armL,legR,legL,head,face,c:{shirt,pants,hair,hat,beard}}
const HPAL = { S: "#efc39b", s: "#d9a57b", K: "#161010", W: "#ffffff", H: "#5a3a20", M: "#7a3020", U: "#3b2414", Y: "#e8e0c8" };
const HHEAD = {
  neutral: ["HHHHHHHH", "HSSSSSSH", "SUUSSUUS", "SKWSSWKS", "SSSssSSS", "SSSSSSSS", "SSMMMMSS", "SSSSSSSS"],
  klim: ["HHHHHHHH", "HSSSSSSH", "SUUSSUUS", "SKWSSWKS", "SSSssSSS", "SUUUUUUS", "SUSMMSUS", "SSSSSSSS"],
  klimSide: ["HHHHHHHH", "HSSSSSSH", "SSUUSSUU", "SSWKSSWK", "SSSssSSS", "SUUUUUUS", "SUSSSSUS", "SSSMMSSS"],
  klimSmug: ["HHHHHHHH", "HSSSSSSH", "SUUSSUUS", "SKKSSKKS", "SSSssSSS", "SUUUUUUS", "SUSSMMUS", "SSSSSSSS"],
  puzzled: ["HHHHHHHH", "HSUSSSSH", "SSSSSUUS", "SWKSSWKS", "SWWSSWWS", "SSSssSSS", "SSSMMSSS", "SSSSSSSS"],
  reader: ["HHHHHHHH", "HSSSSSSH", "SUUSSUUS", "SKKSSKKS", "SSSssSSS", "SSSSSSSS", "SSMMMMSS", "SSMMMMSS"],
  gossip: ["HHHHHHHH", "HSSSSSSH", "SUUSSUUS", "SWKSSWKS", "SSSssSSS", "SSSSSSSS", "SSSMMSSS", "SSSSSSSS"],
};
function humanBoxes(p, Mroot) {
  const L = [], c = p.c;
  const R = chain(Mroot || MI(), MT(p.x, p.lift || 0, p.z), MY_(p.ry || 0));
  const leg = (sx, a) => { const P = chain(R, MT(sx * 0.17, 0.7, 0), MX_(a || 0)); box(L, P, [0, -0.33, 0], [0.26, 0.66, 0.28], c.pants, { n: 2 }); box(L, P, [0, -0.66, 0.05], [0.28, 0.08, 0.38], "#2a1a10", { n: 1, bias: -0.02 }); };
  leg(-1, p.legR); leg(1, p.legL);
  box(L, R, [0, 1.12, 0], [0.62, 0.86, 0.38], c.shirt, { n: 3, tex: { f: (i, j) => (i === 1 && j < 2 ? c.trim || c.shirt : j === 2 ? c.belt || c.shirt : c.shirt) } });
  const arm = (sx, a) => { const P = chain(R, MT(sx * 0.44, 1.48, 0), MZ_((a[1] || 0) * sx), MX_(a[0] || 0)); box(L, P, [0, -0.36, 0], [0.18, 0.74, 0.2], c.shirt, { n: 3, tex: { f: limbTex(c.shirt, HPAL.S), b: limbTex(c.shirt, HPAL.S), l: limbTex(c.shirt, HPAL.S), r: limbTex(c.shirt, HPAL.S) }, cols: { d: HPAL.S } }); };
  arm(-1, p.armR || [0.25, 0.25]); arm(1, p.armL || [-0.25, 0.25]);
  const h = p.head || [0, 0, 0];
  const Hd = chain(R, MT(0, 1.86, 0), MY_(h[1]), MX_(h[0]), MZ_(h[2]));
  const pal = { ...HPAL, H: c.hair, U: c.beard || "#3b2414" };
  const side = (i, j, n) => (j < n * 0.45 ? c.hair : HPAL.S), back = (i, j, n) => (j < n * 0.8 ? c.hair : HPAL.S);
  box(L, Hd, [0, 0, 0], [0.68, 0.68, 0.64], HPAL.S, { n: 4, tex: { f: pix(HHEAD[p.face || "neutral"], pal), l: side, r: side, b: back }, cols: { t: c.hair } });
  if (c.hat) { box(L, Hd, [0, 0.4, 0], [0.74, 0.14, 0.7], c.hat, { n: 2 }); box(L, Hd, [0, 0.55, 0], [0.5, 0.2, 0.5], c.hat, { n: 1 }); }
  else box(L, Hd, [0, 0.38, -0.02], [0.72, 0.1, 0.68], c.hair, { n: 2 });
  return L;
}
const PEOPLE = {
  klim: { shirt: "#c0392b", trim: "#f1c40f", belt: "#f1c40f", pants: "#3b2c25", hair: "#4a2e18", beard: "#3a2412", hat: "#7a1f18" },
  petr: { shirt: "#2f6fc0", trim: "#cfe3ff", belt: "#1d3f73", pants: "#3a3a48", hair: "#d8b25a" },
  reader: { shirt: "#3e9a4a", trim: "#d8f0c0", belt: "#24602c", pants: "#4a3a2a", hair: "#6a4426", hat: "#2a2a2a" },
  v1: { shirt: "#e07b39", pants: "#4b3a2c", hair: "#2e2218" },
  v2: { shirt: "#8e5bb5", pants: "#3a3046", hair: "#a0522d" },
  v3: { shirt: "#d4b13a", pants: "#4a3d22", hair: "#1e1a16", hat: "#5b8c3a" },
};
