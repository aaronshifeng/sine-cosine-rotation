// Fig 4 · Bead-sorting tray: what training a classifier does.
// Light and dark beads are the labelled data. A flexible fence, held by five screw jacks, is the decision boundary:
// a cubic y = f(x) whose four coefficients are trained by gradient descent on the logistic loss.
// Each epoch the jacks move the fence a step downhill; misplaced beads get a ring, the dial counts them,
// and a pen plotter beside the tray draws the loss falling.
import { dirname } from "node:path";
import { fileURLToPath } from "node:url";
import { k, G, emit, LIVE_HELPERS } from "../common.mjs";

const HERE = dirname(fileURLToPath(import.meta.url));
const W = 600, H = 400;
const SX = 100, SY = 68, BR = 4.2;
const TRAY = { x: -118, y: -84, w: 236, d: 168, r: 6 }, WALL = 3, FLOOR = 3, TOPZ = 13, FENCE_Z = 16;
const BENCH = { x: -146, y: -108, w: 340, d: 222, r: 8 };
const BED = { x: 136, y: -70, w: 50, d: 132, r: 3 };
const JX = [-0.8, -0.4, 0, 0.4, 0.8];
const DIAL = [70, TRAY.y + TRAY.d + 12], DIAL_R = 11, DIAL_Z = 14;

const P = k.fitProjection([...k.boxCorners(BENCH, -15, 0), [0, TRAY.y - 6, 26], [BED.x + BED.w, BED.y, 30]], W, H, { pad: 22, azimuth: 42, elevation: 36 });
const at = (p) => k.iso(p, P);
const S = (paths, style) => k.solidSvg(paths, style);
const Ln = (d, style) => k.lineSvg(d, style);
const Dt = (pts, style) => k.dotsSvg(pts, style);
const near = (pts) => [...pts].sort((a, b) => k.depthOf([a[0], a[1], 0], P) - k.depthOf([b[0], b[1], 0], P));

function bench() {
  const o = [`<path class="iso-halo" d="${k.haloOf(BENCH, -15, 10, P)}"/>`];
  for (const [x, y] of near(k.corners(BENCH, 18))) o.push(S(k.cylinder(x, y, 6, -15, 1.6, P, 24), { tone: "lo" }), S(k.cylinder(x, y, 4.6, -13.4, 3.4, P, 24), { tone: "mid" }));
  o.push(S(k.slabOf(BENCH, -10, 10, P, 8, 1.4), { tone: "mid", inner: Ln(k.sideSeam(BENCH, -5, P, 8), { tone: "faint" }) }));
  o.push(Ln(k.planOutline(k.insetPlan(BENCH, 5), 0, P), { tone: "lo" }));
  const sc = k.corners(BENCH, 10);
  o.push(Ln(sc.map(([x, y]) => k.ring(x, y, 2.2, 0, P, 16)).join(""), { tone: "lo" }), Dt(sc.map(([x, y]) => at([x, y, 0])), { size: 0.5 }));
  const lab = { x: -136, y: 88, w: 50, d: 18, r: 2 };
  o.push(S(k.slabOf(lab, 0, 0.8, P, 4), { tone: "lo", crease: "none" }), Ln(k.planOutline(k.insetPlan(lab, 1.6), 0.8, P, 4), { tone: "faint" }));
  [[36, 94], [28, 98]].forEach(([len, y]) => o.push(Ln(k.lineOnTop([lab.x + 5, y], [lab.x + 5 + len, y], 0.8, P), { tone: "lo", free: true })));
  o.push(k.faceTextSvg(k.topMatrix([lab.x + 5, lab.y + 14.5], 0.8, P, "x"), "fit()", { size: 2.8, tone: "mid" }));
  return o.join("");
}

function tray(part) {
  const o = [], T = TRAY, z0 = FLOOR, h = TOPZ - FLOOR;
  if (part === "floor") {
    o.push(`<path class="iso-halo" d="${k.haloOf(k.insetPlan(T, -3), 0, 0.1, P)}" style="filter:blur(3px)"/>`);
    o.push(S(k.slabOf(T, 0, FLOOR, P, 6, 0.6), { tone: "lo" }));
    // floor grid: one line every 0.5 model units, wall to wall
    for (let i = -3; i <= 3; i++) o.push(Ln(k.lineOnTop([i * SX * 0.36, T.y + WALL], [i * SX * 0.36, T.y + T.d - WALL], FLOOR, P), { tone: "faint" }));
    for (let j = -2; j <= 2; j++) o.push(Ln(k.lineOnTop([T.x + WALL, j * SY * 0.5], [T.x + T.w - WALL, j * SY * 0.5], FLOOR, P), { tone: "faint" }));
    o.push(S(k.slabOf({ x: T.x, y: T.y, w: T.w, d: WALL, r: 1 }, z0, h, P, 2, 0.4), { tone: "mid" }));
    o.push(S(k.slabOf({ x: T.x, y: T.y, w: WALL, d: T.d, r: 1 }, z0, h, P, 2, 0.4), { tone: "mid" }));
  } else {
    o.push(S(k.slabOf({ x: T.x + T.w - WALL, y: T.y, w: WALL, d: T.d, r: 1 }, z0, h, P, 2, 0.4), { tone: "mid" }));
    o.push(S(k.slabOf({ x: T.x, y: T.y + T.d - WALL, w: T.w, d: WALL, r: 1 }, z0, h, P, 2, 0.4), { tone: "mid" }));
    o.push(Dt([[T.x + 4, T.y + T.d - 1.5], [T.x + T.w - 4, T.y + T.d - 1.5], [T.x + T.w - 1.5, T.y + 4]].map(([x, y]) => at([x, y, TOPZ])), { size: 0.45 }));
  }
  return o.join("");
}

/* jacks on the back wall: a body, a knurled knob and a screw; rods to the fence are drawn live */
function jacks() {
  const o = [];
  JX.forEach((u) => {
    const x = u * SX, y = TRAY.y - 4;
    o.push(S(k.slabOf({ x: x - 6, y: y - 6, w: 12, d: 12, r: 2 }, TOPZ - 6, 9, P, 3, 0.5), { tone: "mid" }));
    o.push(S(k.cylinder(x, y, 4.2, TOPZ + 3, 4, P, 20), { tone: "mid" }), Ln(k.knurl(x, y, 4.2, TOPZ + 3, TOPZ + 7, 18, P), { tone: "lo" }));
    o.push(Ln(k.lineOnTop([x, y], [x + 3.4, y], TOPZ + 7, P), { tone: "hi" }));
  });
  return o.join("");
}

function plotter() {
  const o = [];
  o.push(S(k.slabOf(BED, 0, 5, P, 3, 0.6), { tone: "mid" }));
  const paper = { x: BED.x + 6, y: BED.y + 6, w: BED.w - 12, d: BED.d - 12, r: 1 };
  o.push(S(k.slabOf(paper, 5, 0.4, P, 2), { tone: "hi", crease: "none" }));
  // printed grid on the chart paper, edge to edge
  for (let i = 1; i < 4; i++) o.push(Ln(k.lineOnTop([paper.x + i * paper.w / 4, paper.y], [paper.x + i * paper.w / 4, paper.y + paper.d], 5.4, P), { tone: "faint" }));
  for (let j = 1; j < 8; j++) o.push(Ln(k.lineOnTop([paper.x, paper.y + j * paper.d / 8], [paper.x + paper.w, paper.y + j * paper.d / 8], 5.4, P), { tone: "faint" }));
  [BED.x + 1, BED.x + BED.w - 5].forEach((x) => o.push(S(k.slabOf({ x, y: BED.y + 2, w: 4, d: BED.d - 4, r: 1 }, 5, 3, P, 2, 0.3), { tone: "mid" })));
  o.push(Dt([[BED.x + 3, BED.y + 4], [BED.x + BED.w - 3, BED.y + 4], [BED.x + 3, BED.y + BED.d - 4], [BED.x + BED.w - 3, BED.y + BED.d - 4]].map(([x, y]) => at([x, y, 8])), { size: 0.45 }));
  return o.join("");
}
const bridge = () => S(k.slabOf({ x: BED.x - 1, y: -4, w: BED.w + 2, d: 8, r: 1.5 }, 8, 4, P, 3, 0.5), { tone: "mid" });
const pen = () => S(k.slabOf({ x: -4, y: -5, w: 8, d: 10, r: 1.5 }, 12, 6, P, 3, 0.5), { tone: "hi", crease: "lo" }) + S(k.cylinder(0, 0, 1.2, 5.4, 6.6, P, 12), { tone: "hi", lit: true });

function dial() {
  const [x, y] = DIAL, o = [];
  o.push(S(k.slabOf({ x: x - 5, y: TRAY.y + TRAY.d - 2, w: 10, d: 8, r: 1.5 }, 4, DIAL_Z - 4, P, 3, 0.4), { tone: "mid" }));
  o.push(S(k.cylinder(x, y, DIAL_R, DIAL_Z, 5, P, 56, 0.6), { tone: "hi", crease: "lo" }));
  o.push(Ln(k.knurl(x, y, DIAL_R, DIAL_Z + 2, DIAL_Z + 5, 60, P, 0.3), { tone: "lo" }), Ln(k.ring(x, y, DIAL_R - 2, DIAL_Z + 5, P, 48), { tone: "lo" }));
  const t = k.radialTicks(x, y, DIAL_R - 2.6, 30, 5, DIAL_Z + 5, [1, 2.2], P);
  o.push(Ln(t.minor, { tone: "lo" }), Ln(t.major, { tone: "mid" }), Ln(k.ring(x, y, 1.3, DIAL_Z + 5, P, 14), { tone: "mid" }));
  return o.join("");
}

const beadDark = `<g class="bead-dark">${S(G.sphereOf([0, 0, 0], BR, P, { steps: 24 }), { tone: "lo" })}</g>`;
const beadLight = S(G.sphereOf([0, 0, 0], BR, P, { steps: 24 }), { tone: "hi" });

const svg = k.figureSvg({
  width: W, height: H,
  label: "A bead-sorting tray. Sixty light and dark beads lie in a shallow tray. A flexible fence stands across the tray, held by five screw jacks on the back wall; it is the model's decision boundary. Each training step the jacks bend the fence a little, misplaced beads are ringed, a dial counts them, and a pen plotter beside the tray traces the falling loss.",
  body: [
    bench(), plotter(), tray("floor"), jacks(),
    `<g data-part="rings"></g><g data-part="behind"></g><g data-part="rods"></g><g data-part="fence"></g><g data-part="front"></g>`,
    tray("walls"), dial(),
    `<path data-part="needle" class="iso-line" data-tone="lit" data-free="start" d="" style="stroke-width:1.1"/>`,
    `<path data-part="trace" class="iso-line" data-tone="hi" data-free="end" d="" style="stroke-width:1.2"/>`,
    `<g data-part="bridge">${bridge()}</g>`, `<g data-part="pen">${pen()}</g>`,
  ],
});

const live = LIVE_HELPERS + `
const P = ${JSON.stringify(P)}, SX = ${SX}, SY = ${SY}, BR = ${BR}, TRAY = ${JSON.stringify(TRAY)}, WALL = ${WALL}, FLOOR = ${FLOOR}, TOPZ = ${TOPZ}, FENCE_Z = ${FENCE_Z};
const JX = ${JSON.stringify(JX)}, BED = ${JSON.stringify(BED)}, DIAL = ${JSON.stringify(DIAL)}, DIAL_R = ${DIAL_R}, DIAL_Z = ${DIAL_Z};
const DARK = ${JSON.stringify(beadDark)}, LIGHT = ${JSON.stringify(beadLight)};
const stage = root.querySelector(".iso-stage"), svg = stage.querySelector("svg"), readout = root.querySelector("[data-readout]");
const part = (n) => svg.querySelector('[data-part="' + n + '"]');
const behind = part("behind"), front = part("front"), fenceG = part("fence"), rodsG = part("rods"), ringsG = part("rings"), needle = part("needle"), trace = part("trace"), bridgeG = part("bridge"), penG = part("pen");
const NS = "http://www.w3.org/2000/svg", N = 60, K = 6, ETA = 0.3, EPOCHS = 40;
const truth = (x) => 0.38 * Math.sin(1.7 * x) + 0.08;
const f = (c, x) => c[0] + c[1] * x + c[2] * x * x + c[3] * x * x * x;
let beads = [], coef = [0, 0, 0, 0], shown = [0, 0, 0, 0], epoch = 0, losses = [], clock = 0, phase = "train", hold = 0;
function scatter(first) {
  const pts = [];
  while (pts.length < N) {
    const x = Math.random() * 2 - 1, y = Math.random() * 1.9 - 0.95;
    if (pts.some((p) => Math.hypot((p.x - x) * SX, (p.y - y) * SY) < 2.4 * BR)) continue;
    let t = y > truth(x) ? 1 : 0; if (Math.random() < 0.05) t = 1 - t;
    pts.push({ x, y, t });
  }
  pts.forEach((p, i) => {
    let b = beads[i];
    if (!b) { b = beads[i] = { g: document.createElementNS(NS, "g"), sx: p.x, sy: p.y }; }
    b.t = p.t; b.x = p.x; b.y = p.y; if (first) { b.sx = p.x; b.sy = p.y; }
    b.g.innerHTML = p.t ? LIGHT : DARK;
  });
  coef = [0, 0, 0, 0]; epoch = 0; losses = [lossOf()]; phase = "train"; clock = 0; hold = 0;
}
function lossOf() { let L = 0; beads.forEach((b) => { const p = 1 / (1 + Math.exp(-K * (b.y - f(coef, b.x)))); L -= b.t ? Math.log(p + 1e-9) : Math.log(1 - p + 1e-9); }); return L / beads.length; }
function stepGD() {
  const g = [0, 0, 0, 0];
  beads.forEach((b) => { const p = 1 / (1 + Math.exp(-K * (b.y - f(coef, b.x)))), r = K * (b.t - p); for (let j = 0; j < 4; j++) g[j] += r * Math.pow(b.x, j); });
  for (let j = 0; j < 4; j++) coef[j] -= ETA * g[j] / beads.length;
  epoch++; losses.push(lossOf());
}
const W2 = (x, y) => [x * SX, y * SY];
function drawFence() {
  const pts = []; for (let i = 0; i <= 36; i++) { const x = -1.12 + i * (2.24 / 36); pts.push([x * SX, clamp(f(shown, x), -1.18, 1.18) * SY]); }
  const segs = [];
  for (let i = 0; i < pts.length - 1; i++) {
    const [ax, ay] = pts[i], [bx, by] = pts[i + 1], dx = bx - ax, dy = by - ay, n = Math.hypot(dx, dy) || 1, ux = -dy / n * 0.9, uy = dx / n * 0.9;
    segs.push({ d: depthOf([(ax + bx) / 2, (ay + by) / 2, 0], P), h: solidSvg(extrude([[ax - ux, ay - uy], [bx - ux, by - uy], [bx + ux, by + uy], [ax + ux, ay + uy]], FLOOR, FENCE_Z - FLOOR, P), { tone: "hi", crease: "lo" }) });
  }
  segs.sort((a, b) => a.d - b.d); fenceG.innerHTML = segs.map((s) => s.h).join("");
  let r = "";
  JX.forEach((u) => { const x = u * SX, y = clamp(f(shown, u), -1.18, 1.18) * SY, y0 = TRAY.y - 4; r += solidSvg(slabOf({ x: x - 1.3, y: Math.min(y0, y), w: 2.6, d: Math.abs(y - y0), r: 0.6 }, FENCE_Z - 2.6, 2.6, P, 2), { tone: "mid", crease: "none" }); r += dotsSvg([iso([x, y, FENCE_Z], P)], { size: 0.7, tone: "hi" }); });
  rodsG.innerHTML = r;
}
function placeBeads(dt) {
  const back = [], fore = []; let rings = "", wrong = 0;
  beads.forEach((b) => {
    b.sx = ease(b.sx, b.x, dt, 0.25); b.sy = ease(b.sy, b.y, dt, 0.25);
    const [x, y] = W2(b.sx, b.sy); b.g.setAttribute("transform", translateAlong(P, [x, y, FLOOR + BR]));
    const side = b.sy > f(shown, b.sx) ? 1 : 0; (side ? fore : back).push(b);
    if (side !== b.t) { wrong++; rings += ring(x, y, BR + 1.8, FLOOR, P, 20); }
  });
  const byD = (a, b) => depthOf([a.sx * SX, a.sy * SY, 0], P) - depthOf([b.sx * SX, b.sy * SY, 0], P);
  back.sort(byD).forEach((b) => behind.appendChild(b.g)); fore.sort(byD).forEach((b) => front.appendChild(b.g));
  ringsG.innerHTML = rings ? lineSvg(rings, { tone: "lit" }) : "";
  return wrong;
}
function drawDial(wrong) {
  const a = (wrong / 30) * Math.PI * 2, [x, y] = DIAL;
  needle.setAttribute("d", lineOnTop([x - Math.sin(a) * 2.2, y + Math.cos(a) * 2.2], [x + Math.sin(a) * (DIAL_R - 3), y - Math.cos(a) * (DIAL_R - 3)], DIAL_Z + 5.2, P));
}
function drawPlot() {
  const px = BED.x + 6, py = BED.y + 6, pw = BED.w - 12, pd = BED.d - 12, L0 = Math.max(0.8, losses[0]);
  const xy = (e, L) => [px + 1 + (pw - 2) * clamp(L / L0, 0, 1), py + pd * (e / EPOCHS)];
  trace.setAttribute("d", onTop(losses.map((L, e) => xy(e, L)), 5.5, P));
  const [qx, qy] = xy(losses.length - 1, losses[losses.length - 1]);
  bridgeG.setAttribute("transform", translateAlong(P, [0, qy, 0])); penG.setAttribute("transform", translateAlong(P, [qx, qy, 0]));
}
const run = looper(stage, (dt) => {
  if (phase === "train") { clock += dt; if (clock > 0.42) { clock = 0; stepGD(); if (epoch >= EPOCHS) { phase = "hold"; hold = 0; } } }
  else { hold += dt; if (hold > 3.4) scatter(false); }
  for (let j = 0; j < 4; j++) shown[j] = ease(shown[j], coef[j], dt, 0.16);
  drawFence(); const wrong = placeBeads(dt); drawDial(wrong); drawPlot();
  const text = "epoch " + epoch + " · misplaced " + wrong + " of " + N + " · loss " + losses[losses.length - 1].toFixed(2);
  if (readout.textContent !== text) readout.textContent = text;
  stage.setAttribute("aria-valuetext", text);
  return true;
});
stage.addEventListener("click", () => { scatter(false); run(); });
stage.addEventListener("keydown", (e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); scatter(false); run(); } });
scatter(true);
if (still.matches) { while (epoch < EPOCHS) stepGD(); shown = coef.slice(); }
drawFence(); drawDial(placeBeads(1)); drawPlot();
`;

const plate_ = k.plateHtml({
  fig: "Fig 4",
  title: "Bead-sorting tray",
  hint: "Click for new beads",
  readout: "epoch 0 · misplaced 30 of 60 · loss 0.69",
  keys: [
    { mark: "lit", label: "Rings: beads on the wrong side of the fence" },
    { mark: "raised", label: "Fence: the decision boundary y = f(x)" },
  ],
  caption: "Training a classifier. The fence is a cubic, f(x) = c₀ + c₁x + c₂x² + c₃x³; light beads belong beyond it, dark beads in front. Each epoch computes the logistic loss over all 60 beads and moves the four coefficients a step downhill (gradient descent), so the jacks bend the fence. The dial counts misplaced beads; the plotter draws the loss. A few beads carry flipped labels, so even the best fence misses some.",
  body: `<style>[data-fig="bead-tray"] .bead-dark .iso-fill{fill:var(--anatomy-lo)}[data-fig="bead-tray"] .bead-dark path:not(.iso-fill){opacity:.55}</style><div class="iso-stage" tabindex="0" role="img" aria-label="Bead-sorting tray: press Enter for a new set of beads">${svg}</div>`,
});

emit({ dir: HERE, id: "bead-tray", title: "Bead-sorting tray", plate: plate_, live });
