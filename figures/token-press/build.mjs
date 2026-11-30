// Fig 5 · Token press and tool rack: an LLM writing, and an agent using a tool.
// A daisy wheel carries one petal per candidate token; each petal's width is that token's probability,
// softmax(score / T), so the temperature knob reshapes the wheel. The wheel spins and stops at random: that is sampling.
// The hammer prints the chosen token on the paper tape, which is the context. When the token is a tool call,
// a SCARA arm (the agent harness) takes the tool from the rack, runs it on the station and drops the result onto the tape.
import { dirname } from "node:path";
import { fileURLToPath } from "node:url";
import { k, G, emit, LIVE_HELPERS } from "../common.mjs";

const HERE = dirname(fileURLToPath(import.meta.url));
const W = 600, H = 400;
const BENCH = { x: -150, y: -84, w: 296, d: 160, r: 8 };
const WHEEL = [-66, -8], WR = 44, WZ = 22, PITCH = 16;
const TAPE = { y: 36, z: 9, x0: -132, x1: 126, w: 12 };
const STRIKE = [WHEEL[0], WHEEL[1] + WR + 2];
const SCARA = [8, -28], L1 = 50, L2 = 50, ZL1 = 36, ZL2 = 42;
const RACK = [[78, -62], [78, -44], [78, -26]], STATION = [48, 22], PARK = [40, -46];
const KNOB = [-110, -52];

const P = k.fitProjection([...k.boxCorners(BENCH, -15, 0), [SCARA[0], SCARA[1], 52], [WHEEL[0], WHEEL[1] - WR, 34], [-120, TAPE.y, 26]], W, H, { pad: 22, azimuth: 45, elevation: 32 });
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
  const lab = { x: 60, y: 54, w: 50, d: 16, r: 2 };
  o.push(S(k.slabOf(lab, 0, 0.8, P, 4), { tone: "lo", crease: "none" }), Ln(k.planOutline(k.insetPlan(lab, 1.6), 0.8, P, 4), { tone: "faint" }));
  o.push(Ln(k.lineOnTop([lab.x + 5, lab.y + 5], [lab.x + 36, lab.y + 5], 0.8, P), { tone: "lo", free: true }));
  o.push(k.faceTextSvg(k.topMatrix([lab.x + 5, lab.y + 12.5], 0.8, P, "x"), "context →", { size: 2.8, tone: "mid" }));
  return o.join("");
}

/* tape path: supply reel, guide table, take-up reel */
function reel(x, part) {
  const F = G.frameAlong([x, TAPE.y - 9, 14], [0, 1, 0]);
  if (part === "back") return S(k.slabOf({ x: x - 7, y: TAPE.y - 16, w: 14, d: 5, r: 1 }, 0, 18, P, 2, 0.4), { tone: "mid" });
  return S(G.disc(0, 2, 12, F, P, { steps: 36 }), { tone: "mid" }) + S(G.disc(2, 16, 7.5, F, P, { steps: 28 }), { tone: "hi", crease: "lo" }) + S(G.disc(16, 18, 12, F, P, { steps: 36 }), { tone: "mid" }) + Ln(G.circleOf(F, 18, 3, P, 16), { tone: "lo" });
}
function tapeTable() {
  const o = [];
  o.push(S(k.slabOf({ x: TAPE.x0 + 10, y: TAPE.y - 9, w: TAPE.x1 - TAPE.x0 - 20, d: 18, r: 2 }, 0, TAPE.z - 1, P, 3, 0.5), { tone: "mid" }));
  o.push(S(k.slabOf({ x: TAPE.x0 + 12, y: TAPE.y - TAPE.w / 2, w: TAPE.x1 - TAPE.x0 - 24, d: TAPE.w, r: 0.4 }, TAPE.z - 1, 1, P, 2), { tone: "hi", crease: "none" }));
  // guide edges along the tape
  o.push(S(k.slabOf({ x: TAPE.x0 + 12, y: TAPE.y - TAPE.w / 2 - 2, w: TAPE.x1 - TAPE.x0 - 24, d: 2, r: 0.4 }, TAPE.z - 1, 2, P, 1), { tone: "mid", crease: "none" }));
  return o.join("");
}
const tapeFront = () => S(k.slabOf({ x: TAPE.x0 + 12, y: TAPE.y + TAPE.w / 2, w: TAPE.x1 - TAPE.x0 - 24, d: 2, r: 0.4 }, TAPE.z - 1, 2, P, 1), { tone: "mid", crease: "none" });

function wheelBase() {
  const o = [], [x, y] = WHEEL;
  o.push(S(k.cylinder(x, y, 16, 0, 3, P, 40, 0.5), { tone: "mid" }));
  o.push(S(k.cylinder(x, y, 6, 3, WZ - 5, P, 28), { tone: "mid", crease: "none" }));
  o.push(Ln(k.sideArc(x, y, 6, 10, P, 16), { tone: "faint" }));
  return o.join("");
}
function hammer() {
  const o = [], [sx, sy] = STRIKE;
  // a post behind the wheel's front edge carries a lever over the strike point
  o.push(S(k.slabOf({ x: sx - 4, y: sy - 18, w: 8, d: 6, r: 1 }, 0, 34, P, 2, 0.4), { tone: "mid" }));
  return o.join("");
}
const lever = () => { const [sx, sy] = STRIKE; return S(k.slabOf({ x: sx - 2.5, y: sy - 16, w: 5, d: 18, r: 1.2 }, 30, 3, P, 2, 0.4), { tone: "mid" }) + S(k.cylinder(sx, sy, 2.4, WZ + 2, 6, P, 14), { tone: "hi", lit: true }); };

function knob() {
  const [x, y] = KNOB, o = [];
  o.push(S(k.cylinder(x, y, 12, 0, 2, P, 40, 0.4), { tone: "mid" }));
  const t = k.radialTicks(x, y, 11.4, 20, 5, 2, [1.2, 2.4], P, -Math.PI * 0.75, Math.PI * 1.5);
  o.push(Ln(t.minor, { tone: "lo" }), Ln(t.major, { tone: "mid" }));
  return o.join("");
}

function rack() {
  const o = [];
  o.push(S(k.slabOf({ x: 66, y: -74, w: 24, d: 60, r: 2 }, 0, 6, P, 3, 0.5), { tone: "mid" }));
  RACK.forEach(([x, y]) => o.push(Ln(k.planOutline({ x: x - 7, y: y - 7, w: 14, d: 14, r: 2 }, 6, P, 3), { tone: "lo" })));
  return o.join("");
}
function station() {
  const [x, y] = STATION, o = [];
  o.push(S(k.slabOf({ x: x - 14, y: y - 12, w: 28, d: 24, r: 2 }, 0, 6, P, 3, 0.5), { tone: "mid" }));
  o.push(Ln(k.planOutline({ x: x - 8, y: y - 8, w: 16, d: 16, r: 2 }, 6, P, 3), { tone: "lo" }));
  o.push(`<g data-part="lamp">${Dt([at([x + 10, y + 8, 6])], { size: 1.6, tone: "lo" })}</g>`);
  return o.join("");
}
/* three tools, built at the origin: forecast (thermometer), search (lens), calculator (keypad) */
function tool(kind) {
  const o = [S(k.slabOf({ x: -6, y: -6, w: 12, d: 12, r: 2 }, 0, 3, P, 3, 0.4), { tone: "mid" })];
  if (kind === 0) { o.push(S(k.cylinder(0, 0, 3.2, 3, 2.2, P, 16), { tone: "hi" }), S(k.cylinder(0, 0, 1.2, 5.2, 9, P, 12), { tone: "hi", crease: "none" })); }
  if (kind === 1) { o.push(S(k.cylinder(-1, -1, 4, 3, 1.6, P, 24), { tone: "hi" }), Ln(k.ring(-1, -1, 2.6, 4.6, P, 20), { tone: "lo" }), S(k.slabOf({ x: 1.5, y: 1.5, w: 4, d: 2, r: 0.8 }, 3, 1.4, P, 2), { tone: "mid" })); }
  if (kind === 2) { o.push(S(k.slabOf({ x: -4.5, y: -4.5, w: 9, d: 9, r: 1 }, 3, 1.6, P, 2), { tone: "hi", crease: "lo" }), Dt(k.dotGrid(-3, -3, 3, 3, 3, 4.6, P), { size: 0.55, tone: "lo" })); }
  return o.join("");
}
function scaraBase() {
  const [x, y] = SCARA, o = [];
  o.push(S(k.cylinder(x, y, 15, 0, 4, P, 40, 0.5), { tone: "mid" }), Dt([[x + 11, y], [x, y + 11], [x - 11, y]].map(([a, b]) => at([a, b, 4])), { size: 0.45 }));
  o.push(S(k.cylinder(x, y, 9, 4, ZL1 - 4, P, 36), { tone: "mid", crease: "none" }));
  o.push(Ln([14, 24].map((z) => k.sideArc(x, y, 9, z, P, 20)).join(""), { tone: "faint" }));
  return o.join("");
}

const svg = k.figureSvg({
  width: W, height: H,
  label: "A token press beside a tool rack. A daisy wheel holds one petal per candidate next token, each as wide as its probability; a knob sets the temperature. The wheel spins and stops at random, a hammer prints the chosen token on a paper tape that is the model's context, and the tape moves on. When the printed token is a tool call, a SCARA robot arm takes a tool from the rack, runs it on a station whose lamp lights, and drops the result onto the tape.",
  body: [
    bench(), knob(), `<path data-part="knobPtr" class="iso-line" data-tone="hi" d=""/>`,
    reel(TAPE.x0, "back"), reel(TAPE.x1, "back"), tapeTable(), `<g data-part="marks"></g>`, tapeFront(),
    reel(TAPE.x0, "front"), reel(TAPE.x1, "front"),
    wheelBase(), hammer(), `<g data-part="wheel"></g>`, `<g data-part="lever">${lever()}</g>`,
    rack(), station(), `<g data-part="tools"></g>`, scaraBase(), `<g data-part="arm"></g>`,
  ],
});

const DRAWS = [
  [["Let", 2.2], ["I", 1.4], ["Sure", 1.0], ["The", 0.6], ["Yes", 0.3]],
  [[" me", 2.6], [" us", 1.0], [" it", 0.6], [" the", 0.4], [" my", 0.2]],
  [[" check", 2.4], [" look", 1.6], [" see", 1.2], [" think", 0.5], [" find", 0.3]],
  [["⟨call get_forecast⟩", 4.0], [" the", 1.0], [" Oslo", 0.8], [" weather", 0.7], [":", 0.2]],
  [["Mostly", 2.2], ["Yes", 1.5], ["Probably", 1.1], ["No", 0.4], ["It", 0.3]],
  [[" yes", 2.4], [",", 1.3], [" fine", 0.8], [" so", 0.5], [" not", 0.2]],
];
const TOOLS = [tool(0), tool(1), tool(2)];
const live = LIVE_HELPERS + `
const P = ${JSON.stringify(P)}, WHEEL = ${JSON.stringify(WHEEL)}, WR = ${WR}, WZ = ${WZ}, TAPE = ${JSON.stringify(TAPE)}, STRIKE = ${JSON.stringify(STRIKE)};
const SCARA = ${JSON.stringify(SCARA)}, L1 = ${L1}, L2 = ${L2}, ZL1 = ${ZL1}, ZL2 = ${ZL2}, RACK = ${JSON.stringify(RACK)}, STATION = ${JSON.stringify(STATION)}, KNOB = ${JSON.stringify(KNOB)}, PITCH = ${PITCH}, PARK = ${JSON.stringify(PARK)};
const DRAWS = ${JSON.stringify(DRAWS)}, TOOLS = ${JSON.stringify(TOOLS)};
const stage = root.querySelector(".iso-stage"), svg = stage.querySelector("svg"), readout = root.querySelector("[data-readout]");
const part = (n) => svg.querySelector('[data-part="' + n + '"]');
const wheelG = part("wheel"), leverG = part("lever"), marksG = part("marks"), toolsG = part("tools"), armG = part("arm"), lampG = part("lamp"), knobPtr = part("knobPtr");
const NS = "http://www.w3.org/2000/svg";
let T = 0.8, said = "";
const say = (s) => { if (s !== said) { said = s; readout.textContent = s; stage.setAttribute("aria-valuetext", s); } };
const soft = (row) => { const m = Math.max(...row.map((r) => r[1])), e = row.map((r) => Math.exp((r[1] - m) / T)), z = e.reduce((a, b) => a + b, 0); return e.map((v) => v / z); };
const rot = (pts, a, cx, cy) => pts.map(([x, y]) => [cx + x * Math.cos(a) - y * Math.sin(a), cy + x * Math.sin(a) + y * Math.cos(a)]);
function drawWheel(probs, phi, pick) {
  const [cx, cy] = WHEEL; let h = solidSvg(cylinder(cx, cy, 11, WZ - 2, 4, P, 32, 0.4), { tone: "mid" });
  let a0 = phi; const petals = [];
  probs.forEach((p, i) => {
    const a1 = a0 + p * Math.PI * 2, gap = Math.min(0.05, p * 0.3), s = a0 + gap, e = a1 - gap, ring = [];
    const n = Math.max(2, Math.ceil((e - s) / 0.12));
    for (let j = 0; j <= n; j++) { const a = s + (e - s) * j / n; ring.push([cx + 40 * Math.cos(a), cy + 40 * Math.sin(a)]); }
    for (let j = n; j >= 0; j--) { const a = s + (e - s) * j / n; ring.push([cx + 13 * Math.cos(a), cy + 13 * Math.sin(a)]); }
    const mid = (s + e) / 2, sx = cx + 43 * Math.cos(mid), sy = cy + 43 * Math.sin(mid);
    petals.push({ d: depthOf([sx, sy, 0], P), h: solidSvg(extrude(ring, WZ, 1, P, { convex: false }), { tone: i === pick ? "hi" : "mid", crease: "none" }) + solidSvg(slabOf({ x: sx - 2.6, y: sy - 2.6, w: 5.2, d: 5.2, r: 1 }, WZ - 1, 3.4, P, 2), { tone: i === pick ? "hi" : "mid", crease: i === pick ? "lo" : "faint", lit: i === pick }) });
    a0 = a1;
  });
  petals.sort((a, b) => a.d - b.d); h = petals.map((p) => p.h).join("") + h + lineSvg(ring(cx, cy, 4, WZ + 2, P, 16), { tone: "mid" });
  wheelG.innerHTML = h;
}
/* SCARA arm: two horizontal links and a vertical quill with a gripper; tool optional */
const capsule = (len, r, n) => { const pts = []; for (let i = 0; i <= n; i++) { const a = -Math.PI / 2 + i * Math.PI / n; pts.push([len + r * Math.cos(a), r * Math.sin(a)]); } for (let i = 0; i <= n; i++) { const a = Math.PI / 2 + i * Math.PI / n; pts.push([r * Math.cos(a), r * Math.sin(a)]); } return pts; };
const LINK1 = capsule(L1, 6.5, 6), LINK2 = capsule(L2, 5, 6);
function drawArm(a1, a2, qz, carry) {
  const [bx, by] = SCARA, ex = bx + L1 * Math.cos(a1), ey = by + L1 * Math.sin(a1), tx = ex + L2 * Math.cos(a1 + a2), ty = ey + L2 * Math.sin(a1 + a2);
  let h = solidSvg(extrude(rot(LINK1, a1, bx, by), ZL1, 5, P), { tone: "mid" }) + solidSvg(cylinder(bx, by, 5, ZL1 + 5, 2, P, 20), { tone: "mid" });
  h += solidSvg(cylinder(ex, ey, 5.5, ZL1 + 5, 1, P, 20), { tone: "mid" }) + solidSvg(extrude(rot(LINK2, a1 + a2, ex, ey), ZL2, 4, P), { tone: "mid" });
  h += solidSvg(cylinder(tx, ty, 4, ZL2 + 4, 4, P, 20), { tone: "mid" });
  const low = qz;
  h += solidSvg(cylinder(tx, ty, 1.6, low + 4, ZL2 - low - 4, P, 12), { tone: "hi", crease: "none" });
  if (carry !== null) h += '<g transform="' + translateAlong(P, [tx, ty, low - 0.5 - 7]) + '">' + TOOLS[carry] + "</g>";
  h += solidSvg(cylinder(tx, ty, 3, low, 4, P, 18), { tone: "hi", lit: true });
  armG.innerHTML = h;
  return [tx, ty];
}
function ik(x, y) { const dx = x - SCARA[0], dy = y - SCARA[1]; let r = Math.min(Math.hypot(dx, dy), L1 + L2 - 0.5); const c2 = clamp((r * r - L1 * L1 - L2 * L2) / (2 * L1 * L2), -1, 1), a2 = -Math.acos(c2), a1 = Math.atan2(dy, dx) - Math.atan2(L2 * Math.sin(a2), L1 + L2 * Math.cos(a2)); return [a1, a2]; }
let slots = [], step = 0, phase = "spin", t = 0, phi = 0, stopAt = 0, pickIdx = 0, arm = { a: ik(PARK[0], PARK[1]), z: 28, carry: null }, off = 0, offTarget = 0;
function drawTools() { let h = ""; [0, 1, 2].forEach((i) => { if (arm.carry === i || toolPlaced === i) return; const [x, y] = RACK[i]; h += '<g transform="' + translateAlong(P, [x, y, 6]) + '">' + TOOLS[i] + "</g>"; }); if (toolPlaced !== null) h += '<g transform="' + translateAlong(P, [STATION[0], STATION[1], 6]) + '">' + TOOLS[toolPlaced] + "</g>"; toolsG.innerHTML = h; }
let toolPlaced = null;
function drawMarks() {
  let h = "";
  slots.forEach((m, i) => {
    const x = STRIKE[0] + off - PITCH * i;
    if (x < TAPE.x0 + 14 || x > TAPE.x1 - 14) return;
    if (m.kind === "tok") h += solidSvg(slabOf({ x: x - m.w / 2, y: TAPE.y - 3, w: m.w, d: 6, r: 0.6 }, TAPE.z, 0.5, P, 2), { tone: "lo", crease: "none" });
    if (m.kind === "call") h += solidSvg(slabOf({ x: x - 5, y: TAPE.y - 4, w: 10, d: 8, r: 1 }, TAPE.z, 0.5, P, 2), { tone: "hi", crease: "none" }) + lineSvg(ring(x, TAPE.y, 2.2, TAPE.z + 0.5, P, 16), { tone: "lo" });
    if (m.kind === "res") h += solidSvg(slabOf({ x: x - 6, y: TAPE.y - 5, w: 12, d: 10, r: 1 }, TAPE.z, 2.2, P, 2, 0.3), { tone: "hi", crease: "lo" }) + dotsSvg([iso([x - 2, TAPE.y, TAPE.z + 2.2], P), iso([x + 2, TAPE.y, TAPE.z + 2.2], P)], { size: 0.7, tone: "lo" });
  });
  marksG.innerHTML = h;
}
function drawKnob() { const a = -Math.PI * 0.75 + (T - 0.2) / 1.8 * Math.PI * 1.5, [x, y] = KNOB; knobPtr.setAttribute("d", lineOnTop([x + Math.sin(a) * 2, y - Math.cos(a) * 2], [x + Math.sin(a) * 9.6, y - Math.cos(a) * 9.6], 2, P)); }
function sample(probs) { let u = Math.random(), i = 0; for (; i < probs.length - 1; i++) { u -= probs[i]; if (u <= 0) break; } return i; }
function startDraw() {
  const probs = soft(DRAWS[step]); pickIdx = sample(probs);
  // the wheel must stop with the picked petal's middle under the strike point (angle 90°)
  let a0 = 0; for (let i = 0; i < pickIdx; i++) a0 += probs[i] * Math.PI * 2;
  const mid = a0 + probs[pickIdx] * Math.PI; stopAt = Math.PI / 2 - mid - Math.PI * 2 * (3 + Math.floor(Math.random() * 2));
  phi = 0; t = 0; phase = "spin";
}
const ease3 = (s) => 1 - Math.pow(1 - s, 3);
let armT = 0, armFrom = null, armQueue = [], lampOn = 0;
function armTo(x, y, z, dur, then) { armQueue.push({ x, y, z, dur, then }); }
function runArm(dt) {
  if (!armQueue.length) return false;
  const k0 = armQueue[0]; if (!armFrom) { armFrom = { a: arm.a.slice(), z: arm.z }; armT = 0; }
  armT += dt; const s = clamp(armT / k0.dur, 0, 1), e = s * s * (3 - 2 * s), goal = ik(k0.x, k0.y);
  arm.a = [armFrom.a[0] + (goal[0] - armFrom.a[0]) * e, armFrom.a[1] + (goal[1] - armFrom.a[1]) * e]; arm.z = armFrom.z + (k0.z - armFrom.z) * e;
  if (s >= 1) { armQueue.shift(); armFrom = null; if (k0.then) k0.then(); }
  return true;
}
function toolRun() {
  const [rx, ry] = RACK[0], [sx, sy] = STATION, hover = 28, grab = 6 + 3 + 7 + 0.5;
  armTo(rx, ry, hover, 0.9); armTo(rx, ry, grab, 0.4, () => { arm.carry = 0; });
  armTo(rx, ry, hover, 0.4); armTo(sx, sy, hover, 0.8); armTo(sx, sy, grab, 0.4, () => { arm.carry = null; toolPlaced = 0; lampOn = 1; say("harness runs get_forecast → 3 °C, rain"); });
  armTo(sx, sy, hover, 0.9, () => { offTarget = PITCH * (slots.length + 1); }); armTo(STRIKE[0] + PITCH, TAPE.y, hover, 1.0); armTo(STRIKE[0] + PITCH, TAPE.y, TAPE.z + 6, 0.4, () => { lampOn = 0; slots.push({ kind: "res" }); offTarget = PITCH * slots.length; say("result pasted onto the tape: context"); });
  armTo(STRIKE[0] + PITCH, TAPE.y, hover, 0.4); armTo(sx, sy, hover, 0.9); armTo(sx, sy, grab, 0.4, () => { toolPlaced = null; arm.carry = 0; });
  armTo(sx, sy, hover, 0.4); armTo(rx, ry, hover, 0.8); armTo(rx, ry, grab, 0.4, () => { arm.carry = null; }); armTo(PARK[0], PARK[1], 28, 0.9, () => { phase = "next"; t = 0; });
}
function tick(dt) {
  t += dt; const probs = soft(DRAWS[step]);
  if (phase === "spin") {
    const s = clamp(t / 2.0, 0, 1); phi = stopAt * ease3(s);
    say("spinning for token " + (slots.filter((m) => m.kind !== "res").length + 1) + " · T " + T.toFixed(1));
    if (s >= 1) { phase = "strike"; t = 0; }
  } else if (phase === "strike") {
    const s = clamp(t / 0.35, 0, 1), d = Math.sin(Math.PI * s);
    leverG.setAttribute("transform", translateAlong(P, [0, 0, -12 * d]));
    if (s >= 0.5 && !leverG.dataset.hit) { leverG.dataset.hit = "1"; const tok = DRAWS[step][pickIdx][0], call = tok.startsWith("⟨"); slots.push({ kind: call ? "call" : "tok", w: Math.min(13, 4 + tok.length * 1.4) }); offTarget = PITCH * slots.length; say((call ? "tool call get_forecast" : "printed " + JSON.stringify(tok)) + " · p " + probs[pickIdx].toFixed(2)); }
    if (s >= 1) { leverG.removeAttribute("transform"); delete leverG.dataset.hit; phase = DRAWS[step][pickIdx][0].startsWith("⟨") ? "agent" : "next"; t = 0; if (phase === "agent") toolRun(); }
  } else if (phase === "agent") {
    runArm(dt);
  } else if (phase === "next") {
    if (t > 0.6) { step++; if (step >= DRAWS.length) { phase = "end"; t = 0; say("reply done: the tape is the context"); } else { if (step === 4 && !slots.some((m) => m.kind === "res")) say("no tool call: high T skipped it"); startDraw(); } }
  } else if (phase === "end") {
    if (t > 3) { slots = []; step = 0; off = offTarget = 0; startDraw(); }
  }
  off = ease(off, offTarget, dt, 0.18);
  drawWheel(probs, phi, phase === "spin" && t < 1.6 ? -1 : pickIdx);
  drawArm(arm.a[0], arm.a[1], arm.z, arm.carry);
  drawTools(); drawMarks(); drawKnob();
  lampG.innerHTML = dotsSvg([iso([STATION[0] + 10, STATION[1] + 8, 6], P)], { size: lampOn ? 2.2 : 1.6, tone: lampOn ? "hi" : "lo" });
  return true;
}
const run = looper(stage, (dt) => still.matches ? false : tick(dt));
stage.addEventListener("keydown", (e) => {
  if (e.key === "ArrowUp" || e.key === "ArrowRight") { e.preventDefault(); T = Math.min(2, T + 0.2); run(); }
  if (e.key === "ArrowDown" || e.key === "ArrowLeft") { e.preventDefault(); T = Math.max(0.2, T - 0.2); run(); }
});
stage.addEventListener("wheel", (e) => { e.preventDefault(); T = clamp(T + (e.deltaY < 0 ? 0.1 : -0.1), 0.2, 2); run(); }, { passive: false });
startDraw(); tick(0);
`;

const plate_ = k.plateHtml({
  fig: "Fig 5",
  title: "Token press",
  hint: "Scroll to set the temperature",
  readout: "spinning for token 1 · T 0.8",
  keys: [
    { mark: "lit", label: "Chosen petal, hammer and gripper" },
    { mark: "raised", label: "Petals: one per candidate token, as wide as its probability" },
  ],
  caption: "The wheel's petal widths are the model's next-token probabilities, softmax(score / T): turn the temperature down and the favourite petal swallows the wheel, turn it up and the odds even out. A random stop picks the token and the hammer prints it on the tape, the context. When the token is a tool call, the arm (the agent harness) runs the tool and pastes its result onto the tape before writing resumes.",
  body: `<div class="iso-stage" tabindex="0" role="slider" aria-label="Token press: arrow keys change the temperature" aria-valuemin="0.2" aria-valuemax="2" aria-valuenow="0.8">${svg}</div>`,
});

emit({ dir: HERE, id: "token-press", title: "Token press", plate: plate_, live });
