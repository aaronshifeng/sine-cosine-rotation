// Fig 6 · Galton board: balls fall through ten rows of pins and pile up into a binomial, close to the bell curve.
// Every pin sends a ball left or right with equal odds, so a bin collects the balls that went right j times out of 10.
import { dirname } from "node:path";
import { fileURLToPath } from "node:url";
import { k, G, emit, LIVE_HELPERS } from "../common.mjs";

const HERE = dirname(fileURLToPath(import.meta.url));
const W = 600, H = 430;
const DX = 14, ROWS = 10, N = 46, BALL = 2.9, BY = 6.5;
const BF = 14, BT = 88, ROW9 = 98, DZ = 9, TOP = 224;
const rowZ = (r) => ROW9 + (ROWS - 1 - r) * DZ;
const BASE = { x: -112, y: -34, w: 224, d: 68, r: 5 };

const P = k.fitProjection([...k.boxCorners(BASE, -15, 0), [-100, -12, 236], [100, 18, 236], [100, -12, 236]], W, H, { pad: 22, azimuth: 62, elevation: 22 });
const at = (p) => k.iso(p, P);
const S = (paths, style) => k.solidSvg(paths, style);
const Ln = (d, style) => k.lineSvg(d, style);
const Dt = (pts, style) => k.dotsSvg(pts, style);
const alongY = (x, z, y = 0) => G.frameAlong([x, y, z], [0, 1, 0]);
const near = (pts) => [...pts].sort((a, b) => k.depthOf([a[0], a[1], 0], P) - k.depthOf([b[0], b[1], 0], P));
const binX = (j) => (j - ROWS / 2) * DX;

function base() {
  const o = [`<path class="iso-halo" d="${k.haloOf(BASE, -15, 10, P)}"/>`];
  for (const [x, y] of near(k.corners(BASE, 16))) {
    o.push(S(k.cylinder(x, y, 6, -15, 1.6, P, 24), { tone: "lo" }), S(k.cylinder(x, y, 4.6, -13.4, 3.4, P, 24), { tone: "mid" }));
  }
  o.push(S(k.slabOf(BASE, -10, 20, P, 6, 1.2), { tone: "mid", inner: Ln(k.sideSeam(BASE, -1, P, 6), { tone: "faint" }) }));
  // return drawer in the front face: front plate, pull, label holder
  const fy = BASE.y + BASE.d;
  o.push(S(k.slabOf({ x: -60, y: fy, w: 120, d: 1.2, r: 0.6 }, -8, 14, P, 2), { tone: "mid" }));
  o.push(S(k.slabOf({ x: -18, y: fy + 1.2, w: 3, d: 4, r: 0.8 }, -2, 3, P, 2), { tone: "mid" }), S(k.slabOf({ x: 15, y: fy + 1.2, w: 3, d: 4, r: 0.8 }, -2, 3, P, 2), { tone: "mid" }));
  o.push(S(k.slabOf({ x: -18, y: fy + 4, w: 36, d: 2, r: 1 }, -2.2, 3.4, P, 2, 0.3), { tone: "hi", crease: "lo" }));
  o.push(Dt([at([-56, fy + 1.2, 4]), at([56, fy + 1.2, 4]), at([-56, fy + 1.2, -6]), at([56, fy + 1.2, -6])], { size: 0.45 }));
  // ruler strip on the top, one major tick per bin centre
  const strip = { x: -84, y: 22, w: 168, d: 5, r: 0.8 };
  o.push(S(k.slabOf(strip, 10, 0.6, P, 2), { tone: "lo", crease: "none" }));
  const t = k.topTicks(-77, 77, DX / 2, 2, strip.y + 0.3, 10.6, [1.4, 3], P, "x");
  o.push(Ln(t.minor, { tone: "lo" }), Ln(t.major, { tone: "mid" }), Ln(k.lineOnTop([0, strip.y + 0.3], [0, strip.y + 4.6], 10.6, P), { tone: "hi" }));
  // two gate clips on the strip mark bins 2 to 8
  [-3.5, 3.5].forEach((u) => {
    const x = u * DX;
    o.push(S(k.slabOf({ x: x - 2.5, y: strip.y - 1, w: 5, d: 7, r: 1 }, 10.6, 3.2, P, 2, 0.4), { tone: "hi", crease: "lo" }));
    o.push(Ln(k.lineOnTop([x, strip.y - 1], [x, strip.y + 6], 13.8, P), { tone: "lit" }));
  });
  // tally counter on the right with a window and a lamp
  const box = { x: 84, y: 14, w: 24, d: 16, r: 2 };
  o.push(S(k.slabOf(box, 10, 11, P, 3, 0.6), { tone: "mid" }), Ln(k.planOutline(k.insetPlan(box, 2.4), 21, P, 3), { tone: "faint" }));
  o.push(Ln(k.segment([box.x + 4, box.y + box.d, 13.5], [box.x + 20, box.y + box.d, 13.5], P) + k.segment([box.x + 20, box.y + box.d, 13.5], [box.x + 20, box.y + box.d, 18.5], P) + k.segment([box.x + 20, box.y + box.d, 18.5], [box.x + 4, box.y + box.d, 18.5], P) + k.segment([box.x + 4, box.y + box.d, 18.5], [box.x + 4, box.y + box.d, 13.5], P), { tone: "lo" }));
  [9, 14].forEach((dx) => o.push(Ln(k.segment([box.x + 4 + dx - 4, box.y + box.d, 13.5], [box.x + 4 + dx - 4, box.y + box.d, 18.5], P), { tone: "faint" })));
  o.push(`<g data-part="lamp">${Dt([at([box.x + 12, box.y + 8, 21])], { size: 0.9, tone: "mid" })}</g>`);
  o.push(S(k.cylinder(box.x + 19, box.y + 5, 2.2, 21, 1.6, P, 14), { tone: "mid" }));
  return o.join("");
}

function post(x0, part) {
  const o = [];
  const plan = { x: x0, y: -12, w: 8, d: 30, r: 1.6 };
  if (part !== "cap") {
    o.push(S(k.slabOf({ x: x0 - 3, y: -16, w: 14, d: 38, r: 2 }, 10, 3, P, 3, 0.5), { tone: "mid" }));
    o.push(S(k.slabOf(plan, 13, 219, P, 3, 0.6), { tone: "mid", inner: Ln(k.sideSeam(plan, 60, P, 3) + k.sideSeam(plan, 150, P, 3), { tone: "faint" }) }));
    o.push(S(k.slabOf({ x: x0 - 1, y: -14, w: 10, d: 34, r: 2 }, 232, 3, P, 3, 0.6), { tone: "mid" }));
    o.push(Dt([at([x0 + 4, -9, 235]), at([x0 + 4, 15, 235])], { size: 0.45 }));
  }
  return o.join("");
}

function board() {
  const plan = { x: -92, y: -8, w: 184, d: 8, r: 1 };
  const o = [S(k.slabOf(plan, 10, TOP - 10, P, 2, 0.6), { tone: "lo" })];
  o.push(Dt([[-86, 0, 18], [86, 0, 18], [-86, 0, 218], [86, 0, 218]].map(at), { size: 0.5 }));
  // trapdoor floor of the bins
  o.push(S(k.slabOf({ x: -80, y: 0, w: 160, d: 13, r: 0.6 }, 10, BF - 10, P, 2), { tone: "mid" }));
  return o.join("");
}

function pins() {
  const o = [];
  for (let r = 0; r < ROWS; r++) for (let j = 0; j <= r; j++) {
    const x = (j - r / 2) * DX, F = alongY(x, rowZ(r));
    o.push(S(G.disc(0, 9, 1.5, F, P, { steps: 14 }), { tone: "mid", crease: "none" }));
    o.push(Ln(G.circleOf(F, 9, 0.6, P, 10), { tone: "faint" }));
  }
  return o.join("");
}

function slats(half) {
  const o = [];
  for (let j = 0; j <= ROWS + 1; j++) {
    const x = (j - 5.5) * DX;
    o.push(S(k.slabOf({ x: x - 0.8, y: half === "back" ? 0 : BY, w: 1.6, d: BY, r: 0.3 }, BF, BT - BF, P, 1), { tone: "mid", crease: "none" }));
  }
  return o.join("");
}

function hopper() {
  const o = [], F = alongY(0, 0);
  const wall = (sx) => [[sx * 46, 214], [sx * 41, 214], [sx * 6.2, 189], [sx * 9.4, 187]];
  // the frame's u axis points along −x, so wall(1) is the far (left) wall
  o.push(S(G.prismOf(F, wall(1), 0, 13, P), { tone: "mid" }));
  const heap = [[-14, 200], [-8, 197], [-2, 194], [4, 197], [10, 200], [-11, 205.5], [-5, 202.5], [1, 200], [7, 203], [13, 206], [-2, 207.5], [5, 209]];
  heap.forEach(([x, z]) => o.push(S(G.sphereOf([x, BY, z], BALL, P, { steps: 24 }), { tone: "mid" })));
  o.push(S(G.prismOf(F, wall(-1), 0, 13, P), { tone: "mid" }));
  return o.join("");
}

function glass() {
  const o = [];
  // two glints across the glass, drawn first so the stile and the top rail cover their ends
  o.push(Ln(k.segment([-89, 15, 150], [-25, 15, TOP - 4], P) + k.segment([-89, 15, 138], [-35, 15, TOP - 4], P), { tone: "faint" }));
  const bar = (plan, z, h) => o.push(S(k.slabOf(plan, z, h, P, 2, 0.4), { tone: "mid" }));
  bar({ x: -92, y: 13, w: 5, d: 3, r: 0.6 }, 16, TOP - 24);
  bar({ x: 87, y: 13, w: 5, d: 3, r: 0.6 }, 16, TOP - 24);
  bar({ x: -92, y: 13, w: 184, d: 3, r: 0.6 }, 10, 6);
  bar({ x: -92, y: 13, w: 184, d: 3, r: 0.6 }, TOP - 8, 8);
  o.push(Dt([[-89.5, 16, 22], [89.5, 16, 22], [-89.5, 16, TOP - 4], [89.5, 16, TOP - 4]].map(at), { size: 0.45 }));
  return o.join("");
}

/* the gauge wire: a bent wire on the glass at the height the normal curve predicts for N balls */
function wire() {
  const sd = Math.sqrt(ROWS * 0.25), pts = [];
  for (let i = 0; i <= 84; i++) {
    const x = -84 + i * 2, u = x / DX, e = N * Math.exp(-(u * u) / (2 * sd * sd)) / (sd * Math.sqrt(2 * Math.PI));
    pts.push([x, 16.6, Math.max(16.4, BF + e * 2 * BALL)]);
  }
  const scr = pts.map(at);
  return `<path class="iso-line" data-tone="hi" d="${k.pathOf(scr)}" style="stroke-width:1.1"/>` + Dt([scr[0], scr[scr.length - 1]], { size: 0.9, tone: "hi" });
}

function knob() {
  const F = alongY(96, 202, 18);
  return S(G.disc(0, 2.4, 6, F, P, { steps: 28 }), { tone: "mid" }) + S(G.disc(2.4, 6, 3.6, F, P, { steps: 20 }), { tone: "mid" }) + Ln(G.ribsOf(F, 2.4, 6, 3.6, 18, P), { tone: "lo" });
}

const ball = S(G.sphereOf([0, 0, 0], BALL, P, { steps: 24 }), { tone: "hi" });
const ballLit = S(G.sphereOf([0, 0, 0], BALL, P, { steps: 24 }), { tone: "hi", lit: true });

const svg = k.figureSvg({
  width: W, height: H,
  label: "A Galton board. Balls drop from a hopper through ten rows of pins into eleven bins behind a glass front. Each pin sends a ball left or right with equal chance, so the bins fill into a bell shape that rises to a bent wire showing the normal curve. Two clips on the base mark the bins that catch about 95 percent of balls, and a counter tallies the balls that land outside them.",
  body: [
    base(), post(-100), board(), pins(), slats("back"),
    `<g data-part="stack"></g><g data-part="fly"></g>`,
    slats("front"), hopper(), glass(), wire(), post(92), knob(),
  ],
});

const live = LIVE_HELPERS + `
const P = ${JSON.stringify(P)}, DX = ${DX}, ROWS = ${ROWS}, N = ${N}, BALL = ${BALL}, BY = ${BY}, BF = ${BF}, ROW9 = ${ROW9}, DZ = ${DZ};
const BALL_SVG = ${JSON.stringify(ball)}, LIT_SVG = ${JSON.stringify(ballLit)};
const stage = root.querySelector(".iso-stage"), svg = stage.querySelector("svg"), readout = root.querySelector("[data-readout]");
const stack = svg.querySelector('[data-part="stack"]'), fly = svg.querySelector('[data-part="fly"]'), lamp = svg.querySelector('[data-part="lamp"] .iso-dots');
const rowZ = (r) => ROW9 + (ROWS - 1 - r) * DZ, binX = (j) => (j - ROWS / 2) * DX;
let counts = new Array(ROWS + 1).fill(0), released = 0, landed = 0, outside = 0, balls = [], clock = 0, hold = 0, dropping = 0, burst = 0;
const NS = "http://www.w3.org/2000/svg";
function newBall() {
  const dirs = Array.from({ length: ROWS }, () => Math.random() < 0.5 ? -1 : 1), j = dirs.filter((d) => d > 0).length;
  const g = document.createElementNS(NS, "g"); g.innerHTML = LIT_SVG; fly.appendChild(g);
  balls.push({ g, dirs, j, t: 0 }); released++;
}
const ROW_T = 0.11;
function where(b) {
  const t = b.t, contact = (r) => rowZ(r) + 1.5 + BALL;
  if (t < 0.18) return [0, contact(0) + 12 * (1 - t / 0.18) ** 2];
  let x = 0, tt = t - 0.18;
  for (let r = 0; r < ROWS; r++) {
    const nx = x + b.dirs[r] * DX / 2;
    if (tt < ROW_T) { const s = tt / ROW_T, z0 = contact(r), z1 = r < ROWS - 1 ? contact(r + 1) : BT_DROP(b); return [x + (nx - x) * s, z0 + (z1 - z0) * s + 4 * s * (1 - s)]; }
    tt -= ROW_T; x = nx;
  }
  const top = BF + BALL + counts[b.j] * 2 * BALL, z0 = rowZ(ROWS - 1) - 2, fall = Math.max(0.01, Math.sqrt(2 * (z0 - top) / 900));
  if (tt < fall) return [x, z0 - 450 * tt * tt];
  return null;
}
const BT_DROP = () => rowZ(ROWS - 1) - 2;
function land(b) {
  counts[b.j]++; landed++;
  const g = document.createElementNS(NS, "g"); g.innerHTML = BALL_SVG;
  g.setAttribute("transform", translateAlong(P, [binX(b.j), BY, BF + BALL + (counts[b.j] - 1) * 2 * BALL]));
  stack.appendChild(g);
  if (b.j < 2 || b.j > 8) { outside++; if (lamp) { lamp.setAttribute("data-tone", "lit"); setTimeout(() => lamp.setAttribute("data-tone", "mid"), 260); } }
  b.g.remove();
}
function say() {
  const pct = landed ? (100 * outside / landed).toFixed(1) : "0.0";
  const text = landed + " of " + N + " balls · " + outside + " outside the clips (" + pct + "%, theory 2.1%)";
  if (readout.textContent !== text) readout.textContent = text;
  stage.setAttribute("aria-valuetext", text);
}
function reset() { stack.innerHTML = ""; counts.fill(0); released = landed = outside = 0; dropping = 0; say(); }
const run = looper(stage, (dt) => {
  if (still.matches) { if (!landed) { while (released < N) { const b = { dirs: [], j: 0 }; let j = 0; for (let r = 0; r < ROWS; r++) if (Math.random() < 0.5) j++; b.j = j; b.g = document.createElementNS(NS, "g"); land(b); released++; } say(); } return false; }
  if (dropping) {
    dropping += dt; const s = Math.min(1, dropping / 0.6);
    stack.setAttribute("transform", translateAlong(P, [0, 0, -10 * s * s])); stack.style.opacity = String(1 - s);
    if (s >= 1) { stack.removeAttribute("transform"); stack.style.opacity = "1"; reset(); }
    return true;
  }
  clock += dt;
  const gap = burst > 0 ? 0.07 : 0.3;
  if (released < N && clock > gap) { clock = 0; newBall(); if (burst > 0) burst--; }
  for (let i = balls.length - 1; i >= 0; i--) {
    const b = balls[i]; b.t += dt; const p = where(b);
    if (!p) { land(b); balls.splice(i, 1); continue; }
    b.g.setAttribute("transform", translateAlong(P, [p[0], BY, p[1]]));
  }
  say();
  if (released >= N && !balls.length) { hold += dt; if (hold > 2.6) { hold = 0; dropping = 0.0001; } } else hold = 0;
  return true;
});
const more = () => { if (released >= N && !balls.length) { hold = 3; } else burst = Math.min(N - released, burst + 8); run(); };
stage.addEventListener("click", more);
stage.addEventListener("keydown", (e) => { if (e.key === " " || e.key === "Enter") { e.preventDefault(); more(); } });
say();
`;

const plate_ = k.plateHtml({
  fig: "Fig 6",
  title: "Galton board",
  hint: "Click to pour faster",
  readout: "0 of 46 balls · 0 outside the clips (0.0%, theory 2.1%)",
  keys: [
    { mark: "lit", label: "Falling balls and the gate clips" },
    { mark: "raised", label: "Gauge wire: the normal curve for 46 balls" },
  ],
  caption: "Each pin is a coin toss, so a ball's bin counts how many of its ten bounces went right: a binomial, and close to a normal curve (the central limit theorem). The clips mark bins 2 to 8, which catch 97.9% of balls in theory. A ball landing outside them is a result that rare, like a p-value near 0.02.",
  body: `<div class="iso-stage" tabindex="0" role="img" aria-label="Galton board: press Enter to pour balls faster">${svg}</div>`,
});

emit({ dir: HERE, id: "galton-board", title: "Galton board", plate: plate_, live });
