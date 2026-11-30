// Fig 1 · Crank bench: one turning shaft, two decks.
// Upper deck: a turntable pin drives two Scotch yokes, so one carriage slides by R·cos θ and the other by R·sin θ.
// Lower deck: an arm fixed to the same shaft pushes a slider along a rail standing at x = L, so the slider sits at L·tan θ.
import { dirname } from "node:path";
import { fileURLToPath } from "node:url";
import { k, emit, LIVE_HELPERS } from "../common.mjs";

const HERE = dirname(fileURLToPath(import.meta.url));
const W = 600, H = 400;
const R = 40;            // crank radius: 1 unit on the cos and sin scales
const L = 60;            // the tan rail stands at x = L: 1 unit on the tan scale
const TMAX = 1.8;        // the rail reads tan from −1.8 to +1.8
const ARM = 124;         // half-length of the arm on the lower deck
const PLATE = { x: -170, y: -170, w: 256, d: 302, r: 8 };
const MOTOR = [-124, -124];
const Z = { disc: 30, discTop: 34, cosBar: 40, cosTop: 44, sinBar: 48, sinTop: 52, cap: 56, arm: 6, armTop: 10, rail: 16, railTop: 19 };
const COS_PED = { x: -74, y: -152, w: 148, d: 20, r: 3 }, COS_PED_H = 34;
const SIN_PED = { x: -152, y: -74, w: 20, d: 148, r: 3 }, SIN_PED_H = 42;
const POST_Y = TMAX * L + 8;

const P = k.fitProjection(
  [...k.boxCorners(PLATE, -17, 0), [-152, -74, SIN_PED_H + 10], [-74, -152, COS_PED_H + 10], [52, 0, Z.sinTop], [R, 0, Z.cap + 1], [L, POST_Y, Z.railTop + 4]],
  W, H, { pad: 26, azimuth: 45, elevation: 32 },
);
const at = (p) => k.iso(p, P);
const S = (paths, style) => k.solidSvg(paths, style);
const Ln = (d, style) => k.lineSvg(d, style);
const Dt = (pts, style) => k.dotsSvg(pts, style);
const near = (pts) => [...pts].sort((a, b) => k.depthOf([a[0], a[1], 0], P) - k.depthOf([b[0], b[1], 0], P));

function plate() {
  const o = [`<path class="iso-halo" d="${k.haloOf(PLATE, -17, 12, P)}"/>`];
  for (const [x, y] of near(k.corners(PLATE, 22))) {
    o.push(S(k.cylinder(x, y, 7, -17, 1.6, P, 28), { tone: "lo" }));
    o.push(S(k.cylinder(x, y, 5.4, -15.4, 3.4, P, 28), { tone: "mid" }));
  }
  o.push(S(k.slabOf(PLATE, -12, 12, P, 8, 1.6), { tone: "mid", inner: Ln(k.sideSeam(PLATE, -6, P, 8), { tone: "faint" }) }));
  o.push(Ln(k.planOutline(k.insetPlan(PLATE, 5), 0, P), { tone: "lo" }));
  const screws = k.corners(PLATE, 10);
  o.push(Ln(screws.map(([x, y]) => k.ring(x, y, 2.2, 0, P, 16)).join(""), { tone: "lo" }), Dt(screws.map(([x, y]) => at([x, y, 0])), { size: 0.5 }));
  // label plate in the near-left corner, where nothing stands
  const lab = { x: -136, y: 100, w: 46, d: 24, r: 2 };
  o.push(S(k.slabOf(lab, 0, 0.8, P, 4), { tone: "lo", crease: "none" }), Ln(k.planOutline(k.insetPlan(lab, 1.6), 0.8, P, 4), { tone: "faint" }));
  [[34, 105], [26, 110], [30, 115]].forEach(([len, y]) => o.push(Ln(k.lineOnTop([lab.x + 5, y], [lab.x + 5 + len, y], 0.8, P), { tone: "lo", free: true })));
  o.push(Dt([at([lab.x + 3, lab.y + 3, 0.8]), at([lab.x + lab.w - 3, lab.y + lab.d - 3, 0.8])], { size: 0.45 }));
  o.push(k.faceTextSvg(k.topMatrix([lab.x + 5, lab.y + 20.5], 0.8, P, "x"), "sin cos tan", { size: 2.6, tone: "mid" }));
  return o.join("");
}

/* drive: a gear motor hangs from a bracket in the free far corner and turns the shaft through a flat belt under the arm */
function tangents(c1, r1, c2, r2) {
  const dx = c2[0] - c1[0], dy = c2[1] - c1[1], D = Math.hypot(dx, dy), phi = Math.atan2(dy, dx), beta = Math.acos((r1 - r2) / D);
  return [1, -1].map((sg) => { const a = phi + sg * beta; return [[c1[0] + r1 * Math.cos(a), c1[1] + r1 * Math.sin(a)], [c2[0] + r2 * Math.cos(a), c2[1] + r2 * Math.sin(a)]]; });
}
function beltRun([a, b], z) {
  const dx = b[0] - a[0], dy = b[1] - a[1], n = Math.hypot(dx, dy), ux = -dy / n * 0.7, uy = dx / n * 0.7;
  return S(k.extrude([[a[0] - ux, a[1] - uy], [b[0] - ux, b[1] - uy], [b[0] + ux, b[1] + uy], [a[0] + ux, a[1] + uy]], z, 1.6, P), { tone: "lo", crease: "none" });
}
function drive(part) {
  const o = [], [mx, my] = MOTOR;
  if (part === "low") {
    const base = { x: mx - 20, y: my - 20, w: 40, d: 40, r: 3 };
    o.push(S(k.slabOf(base, 0, 3, P, 4, 0.5), { tone: "mid" }), Dt(k.corners(base, 4).map(([x, y]) => at([x, y, 3])), { size: 0.45 }));
    // two standoff posts carry the motor plate above the pulley
    near([[mx - 14, my + 8], [mx + 8, my - 14], [mx - 14, my - 14]]).forEach(([x, y]) => o.push(S(k.cylinder(x, y, 2.4, 3, 9, P, 16), { tone: "mid", crease: "none" })));
    o.push(S(k.cylinder(mx, my, 6, 3.6, 2.6, P, 28), { tone: "mid" }), Ln(k.sideArc(mx, my, 6, 4.9, P, 16), { tone: "lo" }));
    o.push(S(k.cylinder(0, 0, 8.5, 4, 2, P, 32), { tone: "mid" }), Ln(k.sideArc(0, 0, 8.5, 5, P, 18), { tone: "lo" }));
    tangents([mx, my], 6, [0, 0], 8.5).forEach((t) => o.push(beltRun(t, 4.2)));
  } else {
    o.push(S(k.slabOf({ x: mx - 18, y: my - 18, w: 30, d: 30, r: 4 }, 12, 2.4, P, 4, 0.4), { tone: "mid" }));
    o.push(S(k.cylinder(mx, my, 1.5, 6.2, 5.8, P, 12), { tone: "mid", crease: "none" }));
    o.push(S(k.cylinder(mx, my, 13, 14.4, 18, P, 48, 0.6), { tone: "mid" }));
    o.push(Ln(k.knurl(mx, my, 13, 17, 29, 28, P, 0.5), { tone: "lo" }));
    o.push(Ln(k.sideArc(mx, my, 13, 17, P, 24) + k.sideArc(mx, my, 13, 29, P, 24), { tone: "faint" }));
    o.push(S(k.cylinder(mx, my, 10.5, 32.4, 3, P, 40, 0.5), { tone: "mid" }), Ln(k.ring(mx, my, 6, 35.4, P, 24), { tone: "faint" }));
    o.push(Dt([[mx + 7.5, my], [mx, my + 7.5], [mx - 5.3, my + 5.3]].map(([x, y]) => at([x, y, 35.4])), { size: 0.45 }));
    // terminal box on the left flank, with a cable gland
    const box = { x: mx - 21, y: my + 4, w: 8, d: 9, r: 1.2 };
    o.push(S(k.slabOf(box, 18, 9, P, 3, 0.4), { tone: "mid" }), S(k.cylinder(box.x + 4, box.y + 9.6, 1.4, 19, 2.4, P, 12), { tone: "mid" }));
  }
  return o.join("");
}
function switchBox() {
  const box = { x: -162, y: 96, w: 14, d: 22, r: 2 };
  const o = [S(k.slabOf(box, 0, 7, P, 3, 0.5), { tone: "mid" }), Ln(k.planOutline(k.insetPlan(box, 2), 7, P, 3), { tone: "faint" })];
  o.push(S(k.cylinder(box.x + 7, box.y + 13, 2.6, 7, 1.4, P, 16), { tone: "mid" }), S(k.cylinder(box.x + 7, box.y + 13, 1, 8.4, 4, P, 10), { tone: "hi" }));
  o.push(Dt([at([box.x + 7, box.y + 5, 7])], { size: 0.7, tone: "hi" }));
  // cable from the motor's terminal box, down to the bench, along the far-left edge to the switch
  const [mx, my] = MOTOR;
  o.push(k.wireSvg(at([mx - 17, my + 13.8, 20]), at([box.x + 7, box.y - 0.2, 3]), { via: [[mx - 17, my + 22, 6], [mx - 17, my + 26, 0.8], [-160, my + 44, 0.8], [-160, box.y - 12, 0.8], [box.x + 7, box.y - 6, 0.8]].map(at), tone: "mid", size: 1.1 }));
  return o.join("");
}

/* a pedestal with two rails, a ruler on its near edge and end stops; axis "x" runs along x */
function pedestal(plan, h, axis) {
  const o = [];
  o.push(`<path class="iso-halo" d="${k.haloOf(k.insetPlan(plan, -2), 0, 0.1, P)}" style="filter:blur(3px)"/>`);
  o.push(S(k.slabOf(plan, 0, h, P, 4, 0.8), { tone: "mid", inner: Ln(k.sideSeam(plan, h - 6, P, 4), { tone: "faint" }) }));
  const along = axis === "x";
  const rails = along ? [{ x: plan.x + 4, y: plan.y + 2, w: plan.w - 8, d: 4, r: 1 }, { x: plan.x + 4, y: plan.y + 11, w: plan.w - 8, d: 4, r: 1 }]
    : [{ x: plan.x + 2, y: plan.y + 4, w: 4, d: plan.d - 8, r: 1 }, { x: plan.x + 11, y: plan.y + 4, w: 4, d: plan.d - 8, r: 1 }];
  rails.forEach((r) => o.push(S(k.slabOf(r, h, 2, P, 3, 0.3), { tone: "mid" })));
  const ends = along ? [[plan.x + 6, plan.y + 4], [plan.x + plan.w - 6, plan.y + 4], [plan.x + 6, plan.y + 13], [plan.x + plan.w - 6, plan.y + 13]]
    : [[plan.x + 4, plan.y + 6], [plan.x + 4, plan.y + plan.d - 6], [plan.x + 13, plan.y + 6], [plan.x + 13, plan.y + plan.d - 6]];
  o.push(Dt(ends.map(([x, y]) => at([x, y, h + 2])), { size: 0.4 }));
  // ruler strip on the near edge; one unit = R, minor every 0.1, major every 0.5
  const strip = along ? { x: -50, y: plan.y + plan.d - 3.4, w: 100, d: 3, r: 0.6 } : { x: plan.x + plan.w - 3.4, y: -50, w: 3, d: 100, r: 0.6 };
  o.push(S(k.slabOf(strip, h, 0.5, P, 2), { tone: "lo", crease: "none" }));
  const t = along ? k.topTicks(-R, R, R / 10, 5, strip.y + 0.2, h + 0.5, [1.2, 2.4], P, "x") : k.topTicks(-R, R, R / 10, 5, strip.x + 0.2, h + 0.5, [1.2, 2.4], P, "y");
  o.push(Ln(t.minor, { tone: "lo" }), Ln(t.major, { tone: "mid" }));
  o.push(Ln(along ? k.lineOnTop([0, strip.y + 0.2], [0, strip.y + 2.8], h + 0.5, P) : k.lineOnTop([strip.x + 0.2, 0], [strip.x + 2.8, 0], h + 0.5, P), { tone: "hi" }));
  // end stops beyond the carriage travel
  const stop = (c) => along ? { x: c - 2.5, y: plan.y + 2, w: 5, d: plan.d - 7, r: 1 } : { x: plan.x + 2, y: c - 2.5, w: plan.w - 7, d: 5, r: 1 };
  [-(R + 18), R + 18].forEach((c) => {
    const p = stop(c);
    o.push(S(k.slabOf(p, h + 2, 4, P, 3, 0.4), { tone: "mid" }));
    o.push(Dt([along ? at([c, p.y + 3, h + 6]) : at([p.x + 3, c, h + 6])], { size: 0.4 }));
  });
  return o.join("");
}

/* carriage built at rest (travel 0) */
function carriage(axis, h) {
  const along = axis === "x";
  const plan = along ? { x: -12, y: COS_PED.y + 1, w: 24, d: 15, r: 2 } : { x: SIN_PED.x + 1, y: -12, w: 15, d: 24, r: 2 };
  const o = [S(k.slabOf(plan, h + 2, 4, P, 3, 0.5), { tone: "mid" })];
  const bush = along ? [[-9, plan.y + 3], [9, plan.y + 3], [-9, plan.y + 12], [9, plan.y + 12]] : [[plan.x + 3, -9], [plan.x + 3, 9], [plan.x + 12, -9], [plan.x + 12, 9]];
  near(bush).forEach(([x, y]) => o.push(S(k.cylinder(x, y, 2.2, h + 6, 1.2, P, 14), { tone: "mid" })));
  const tip = along ? [[0, plan.y + plan.d - 4], [0, COS_PED.y + COS_PED.d - 0.6]] : [[plan.x + plan.w - 4, 0], [SIN_PED.x + SIN_PED.w - 0.6, 0]];
  o.push(Ln(k.lineOnTop(tip[0], tip[1], h + 6, P), { tone: "hi" }));
  return o.join("");
}

/* yoke bar: rests on the carriage and reaches over the turntable, with a slot the pin rides in */
function yoke(axis, z) {
  const along = axis === "x";
  const bar = along ? { x: -5, y: COS_PED.y + 7, w: 10, d: 52 - COS_PED.y - 7, r: 2 } : { x: SIN_PED.x + 7, y: -5, w: 52 - SIN_PED.x - 7, d: 10, r: 2 };
  const slot = along ? { x: -2.2, y: -R - 3, w: 4.4, d: 2 * R + 6, r: 2.2 } : { x: -R - 3, y: -2.2, w: 2 * R + 6, d: 4.4, r: 2.2 };
  const o = [S(k.slabOf(bar, z, 4, P, 3, 0.5), { tone: "hi", crease: "lo" })];
  o.push(Ln(k.planOutline(slot, z + 4, P, 4), { tone: "lo" }));
  const rivets = along ? [[0, COS_PED.y + 10], [0, COS_PED.y + 15]] : [[SIN_PED.x + 10, 0], [SIN_PED.x + 15, 0]];
  o.push(Dt(rivets.map(([x, y]) => at([x, y, z + 4])), { size: 0.45 }));
  return o.join("");
}

function lowerDeck() {
  const o = [];
  const block = { x: -14, y: -14, w: 28, d: 28, r: 3 };
  o.push(S(k.slabOf(block, 0, 4, P, 4, 0.5), { tone: "mid" }));
  o.push(Dt(k.corners(block, 4).map(([x, y]) => at([x, y, 4])), { size: 0.45 }));
  o.push(S(k.cylinder(0, 0, 6, 4, 2, P, 24), { tone: "mid" }));
  return o.join("");
}

function tanRail(part) {
  const o = [];
  const post = (y) => {
    o.push(S(k.cylinder(L, y, 6.5, 0, 1.6, P, 24), { tone: "lo" }));
    o.push(S(k.cylinder(L, y, 4.2, 1.6, Z.rail - 1.6, P, 24), { tone: "mid", crease: "none" }));
    o.push(Ln(k.sideArc(L, y, 4.2, 8, P, 14), { tone: "faint" }));
  };
  if (part === "back") post(-POST_Y);
  if (part === "rail") {
    const rail = { x: L - 3.5, y: -POST_Y - 4, w: 7, d: 2 * POST_Y + 8, r: 1.5 };
    o.push(S(k.slabOf(rail, Z.rail, Z.railTop - Z.rail, P, 3, 0.4), { tone: "mid" }));
    const t = k.topTicks(-TMAX * L, TMAX * L, L / 10, 5, rail.x + 0.4, Z.railTop, [1.4, 2.8], P, "y");
    o.push(Ln(t.minor, { tone: "lo" }), Ln(t.major, { tone: "mid" }), Ln(k.lineOnTop([rail.x + 0.4, 0], [rail.x + 4.4, 0], Z.railTop, P), { tone: "hi" }));
    [-(TMAX * L + 6), TMAX * L + 6].forEach((y) => o.push(S(k.slabOf({ x: L - 4.5, y: y - 2, w: 9, d: 4, r: 1 }, Z.railTop, 3.2, P, 3, 0.4), { tone: "mid" })));
    o.push(Dt([at([L, -POST_Y, Z.railTop]), at([L, POST_Y, Z.railTop])], { size: 0.5 }));
  }
  if (part === "front") post(POST_Y);
  return o.join("");
}

/* the tan slider, split around the rail: back cheek, bridge, pin and roller go behind it; front cheek and top block in front */
function slider(side) {
  const o = [];
  if (side === "back") {
    o.push(S(k.slabOf({ x: L - 6.5, y: -7, w: 2.6, d: 14, r: 0.8 }, 12, Z.railTop - 12 + 1, P, 2), { tone: "mid" }));
    o.push(S(k.slabOf({ x: L - 6.5, y: -7, w: 13, d: 14, r: 1.5 }, 12, 2.4, P, 3, 0.3), { tone: "mid" }));
    o.push(S(k.cylinder(L, 0, 1.6, Z.armTop - 2, 12 - Z.armTop + 2, P, 14), { tone: "hi", crease: "none" }));
    o.push(S(k.cylinder(L, 0, 2.6, Z.arm + 1, 2.6, P, 18), { tone: "hi" }));
  } else {
    o.push(S(k.slabOf({ x: L + 3.9, y: -7, w: 2.6, d: 14, r: 0.8 }, 12, Z.railTop - 12 + 1, P, 2), { tone: "mid" }));
    o.push(S(k.slabOf({ x: L - 6.5, y: -7, w: 13, d: 14, r: 1.5 }, Z.railTop + 1, 4, P, 3, 0.5), { tone: "hi", crease: "lo" }));
    o.push(Ln(k.lineOnTop([L - 6.5, 0], [L + 6.5, 0], Z.railTop + 5, P), { tone: "hi" }));
    o.push(Dt([at([L - 4, -4.5, Z.railTop + 5]), at([L + 4, 4.5, Z.railTop + 5])], { size: 0.4 }));
  }
  return o.join("");
}

function upperDeck() {
  const o = [];
  o.push(S(k.cylinder(0, 0, 4.2, Z.armTop + 1, Z.disc - Z.armTop - 1, P, 24), { tone: "mid", crease: "none" }));
  o.push(Ln(k.sideArc(0, 0, 4.2, 20, P, 14), { tone: "faint" }));
  o.push(S(k.cylinder(0, 0, 9, Z.disc - 3, 3, P, 32), { tone: "mid" }));
  o.push(S(k.cylinder(0, 0, 46, Z.disc, 4, P, 72, 0.8), { tone: "hi", crease: "lo" }));
  o.push(Ln(k.knurl(0, 0, 46, Z.disc + 0.6, Z.discTop - 0.6, 96, P, 0.3), { tone: "lo" }));
  o.push(Ln(k.ring(0, 0, 38.5, Z.discTop, P, 72), { tone: "faint" }));
  o.push(Ln(k.ring(0, 0, 5, Z.discTop, P, 24), { tone: "mid" }));
  o.push(Dt([at([0, 0, Z.discTop])], { size: 0.6, tone: "hi" }));
  return o.join("");
}

const pinSeg = (z0, z1) => S(k.cylinder(R, 0, 2.6, z0, z1 - z0, P, 18), { tone: "hi", crease: "none" });
const knob = () => S(k.cylinder(-30, 0, 3.4, Z.discTop, 4, P, 20), { tone: "mid" }) + Ln(k.knurl(-30, 0, 3.4, Z.discTop, Z.discTop + 4, 16, P), { tone: "lo" });

const mv = (name, body, by = [0, 0, 0]) => `<g data-part="${name}" transform="${k.translateAlong(P, by)}">${body}</g>`;
const svg = k.figureSvg({
  width: W, height: H,
  label: "A crank bench. One shaft turns two decks. On the upper deck a pin on a turntable rides in the slots of two yokes, so one carriage slides by the cosine of the angle and the other by the sine. On the lower deck an arm on the same shaft pushes a slider along a rail standing one unit out, so the slider shows the tangent and runs to its end stops near 90 degrees.",
  body: [
    plate(),
    drive("low"),
    drive("high"),
    switchBox(),
    pedestal(SIN_PED, SIN_PED_H, "y"),
    pedestal(COS_PED, COS_PED_H, "x"),
    mv("sinCar", carriage("y", SIN_PED_H)),
    mv("cosCar", carriage("x", COS_PED_H)),
    lowerDeck(),
    `<g data-part="arm"></g>`,
    tanRail("back"),
    mv("tanBack", slider("back")),
    tanRail("rail"),
    mv("tanFront", slider("front")),
    tanRail("front"),
    upperDeck(),
    `<g data-part="ticks"><path class="iso-line" data-tone="lo" d=""/><path class="iso-line" data-tone="mid" d=""/></g>`,
    mv("knob", knob()),
    mv("pin1", pinSeg(Z.discTop, Z.cosBar)),
    mv("cosBar", yoke("x", Z.cosBar)),
    mv("pin2", pinSeg(Z.cosTop, Z.sinBar)),
    mv("sinBar", yoke("y", Z.sinBar)),
    mv("cap", S(k.cylinder(R, 0, 3.2, Z.sinTop, Z.cap - Z.sinTop, P, 20), { tone: "hi", lit: true }) + Ln(k.ring(R, 0, 1.4, Z.cap, P, 14), { tone: "mid" })),
  ],
});

const live = LIVE_HELPERS + `
const P = ${JSON.stringify(P)}, R = ${R}, L = ${L}, TMAX = ${TMAX}, ARM = ${ARM}, Z = ${JSON.stringify(Z)};
const stage = root.querySelector(".iso-stage"), svg = stage.querySelector("svg"), readout = root.querySelector("[data-readout]");
const part = (n) => svg.querySelector('[data-part="' + n + '"]');
const arm = part("arm"), [tMinor, tMajor] = part("ticks").querySelectorAll("path");
const els = { sinCar: part("sinCar"), sinBar: part("sinBar"), cosCar: part("cosCar"), cosBar: part("cosBar"), tanBack: part("tanBack"), tanFront: part("tanFront"), knob: part("knob"), pin1: part("pin1"), pin2: part("pin2"), cap: part("cap") };
const rot = (pts, th) => pts.map(([x, y]) => [x * Math.cos(th) - y * Math.sin(th), x * Math.sin(th) + y * Math.cos(th)]);
const capsule = (x0, x1, r, n) => { const pts = []; for (let i = 0; i <= n; i++) { const a = -Math.PI / 2 + i * Math.PI / n; pts.push([x1 + r * Math.cos(a), r * Math.sin(a)]); } for (let i = 0; i <= n; i++) { const a = Math.PI / 2 + i * Math.PI / n; pts.push([x0 + r * Math.cos(a), r * Math.sin(a)]); } return pts; };
const ARM_RING = capsule(-ARM + 4.5, ARM - 4.5, 4.5, 6), SLOT_A = capsule(52, ARM - 6, 1.9, 4), SLOT_B = capsule(-ARM + 6, -52, 1.9, 4), HUB = Array.from({ length: 24 }, (_, i) => [8 * Math.cos(i * Math.PI / 12), 8 * Math.sin(i * Math.PI / 12)]);
function drawArm(th) {
  let h = solidSvg(extrude(rot(ARM_RING, th), Z.arm, Z.armTop - Z.arm, P), { tone: "mid" });
  h += lineSvg(onTop(rot(SLOT_A, th), Z.armTop, P, true) + onTop(rot(SLOT_B, th), Z.armTop, P, true), { tone: "lo" });
  h += solidSvg(extrude(HUB, Z.armTop, 1.5, P), { tone: "mid" });
  const e = rot([[ARM - 9, 0], [-ARM + 9, 0], [12, 0], [-12, 0]], th).map(([x, y]) => iso([x, y, Z.armTop], P));
  h += dotsSvg(e, { size: 0.45 });
  arm.innerHTML = h;
}
function drawTicks(th) {
  let mi = "", ma = "";
  for (let i = 0; i < 72; i++) { const a = th + i * Math.PI / 36, big = i % 6 === 0, r0 = big ? 40 : 42.4; const d = lineOnTop([r0 * Math.cos(a), r0 * Math.sin(a)], [44.6 * Math.cos(a), 44.6 * Math.sin(a)], Z.discTop, P); if (big) ma += d; else mi += d; }
  tMinor.setAttribute("d", mi); tMajor.setAttribute("d", ma);
}
let th = Math.PI / 6, target = th, tan = L * Math.tan(th), touring = !still.matches, idle = 0, spin = 0.42;
const tf = (el, by) => el.setAttribute("transform", translateAlong(P, by));
const fmt = (v) => (v < 0 ? "−" : "") + Math.abs(v).toFixed(2);
function draw() {
  const c = Math.cos(th), s = Math.sin(th);
  drawArm(th); drawTicks(th);
  tf(els.cosCar, [R * c, 0, 0]); tf(els.cosBar, [R * c, 0, 0]);
  tf(els.sinCar, [0, R * s, 0]); tf(els.sinBar, [0, R * s, 0]);
  const pin = [R * c - R, R * s, 0];
  tf(els.pin1, pin); tf(els.pin2, pin); tf(els.cap, pin);
  tf(els.knob, [-30 * c + 30, -30 * s, 0]);
  tf(els.tanBack, [0, tan, 0]); tf(els.tanFront, [0, tan, 0]);
  const deg = Math.round(((th * 180 / Math.PI) % 360 + 360) % 360), tv = Math.abs(c) < 0.004 ? "±∞" : Math.abs(s / c) > TMAX ? (s / c > 0 ? "> 1.8" : "< −1.8") : fmt(s / c);
  const text = "θ " + deg + "° · cos " + fmt(c) + " · sin " + fmt(s) + " · tan " + tv;
  if (readout.textContent !== text) readout.textContent = text;
  stage.setAttribute("aria-valuenow", String(deg)); stage.setAttribute("aria-valuetext", text);
}
const run = looper(stage, (dt) => {
  if (touring) target += spin * dt;
  let d = target - th; d = Math.atan2(Math.sin(d), Math.cos(d));
  th = still.matches ? target : th + d * (1 - Math.exp(-dt / 0.12));
  const want = clamp(L * Math.tan(th), -TMAX * L, TMAX * L);
  tan = ease(tan, Math.abs(Math.cos(th)) < 1e-6 ? tan : want, dt, 0.07);
  draw();
  return touring || Math.abs(d) > 1e-4 || Math.abs(want - tan) > 0.01;
});
const steer = (t) => { touring = false; target = t; clearTimeout(idle); idle = setTimeout(() => { touring = !still.matches; run(); }, 4000); run(); };
stage.addEventListener("pointermove", (e) => { const [x, y] = floorAt(P, svg, e.clientX, e.clientY, Z.discTop); if (Math.hypot(x, y) > 6) steer(th + Math.atan2(Math.sin(Math.atan2(y, x) - th), Math.cos(Math.atan2(y, x) - th))); });
stage.addEventListener("keydown", (e) => {
  const step = { ArrowRight: 15, ArrowUp: 15, ArrowLeft: -15, ArrowDown: -15 }[e.key];
  if (step === undefined) return; e.preventDefault();
  steer(Math.round((target * 180 / Math.PI + step) / 15) * 15 * Math.PI / 180);
});
draw();
`;

const plate_ = k.plateHtml({
  fig: "Fig 1",
  title: "Crank bench",
  hint: "Point to turn the crank",
  readout: "θ 30° · cos 0.87 · sin 0.50 · tan 0.58",
  keys: [
    { mark: "lit", label: "Crank pin: the point at angle θ" },
    { mark: "raised", label: "Yokes and slider: cos θ, sin θ and tan θ" },
  ],
  caption: "One shaft turns both decks. The pin sits one unit (R) from the centre, so the yoke above the far rail slides to R·cos θ and the one on the left rail to R·sin θ. Below, the arm meets a rail standing L out, so the slider reads L·tan θ, and it runs into its stops as θ nears 90°, where tan has no value.",
  body: `<div class="iso-stage" tabindex="0" role="slider" aria-label="Crank bench: arrow keys turn the crank in 15 degree steps" aria-valuemin="0" aria-valuemax="359" aria-valuenow="30">${svg}</div>`,
});

emit({ dir: HERE, id: "crank-bench", title: "Crank bench", plate: plate_, live });
