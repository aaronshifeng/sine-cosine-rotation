// Fig 3 · Workshop cabinet: how a Python package, module, class and objects relate.
// The cabinet is the package weather/, each drawer a module. Importing sensors.py opens its drawer and lights its lamp in the
// register (sys.modules). The class Thermometer is a die: it slides out on a rail into the press, and every press stroke
// (a call, which runs __init__) stamps a new token, an object with its own data. Tokens hang on the rack; the die is shared.
import { dirname } from "node:path";
import { fileURLToPath } from "node:url";
import { k, G, emit, LIVE_HELPERS } from "../common.mjs";

const HERE = dirname(fileURLToPath(import.meta.url));
const W = 600, H = 400;
const BENCH = { x: -168, y: -64, w: 268, d: 146, r: 8 };
const CAB = { x: -150, y: -46, w: 76, d: 64, r: 3 }, CAB_H = 88;
const DRAWERS = [{ z: 6, h: 24 }, { z: 33, h: 24 }, { z: 60, h: 24 }];   // bottom: sensors.py, middle: forecast.py, top: __init__.py
const OPEN = 38, DIE = { x: -112, y: 40 }, ANVIL = [34, 40], RAIL_Z = 8, DIE_H = 7;
const FRONT_Y = CAB.y + CAB.d;

const P = k.fitProjection([...k.boxCorners(BENCH, -15, 0), [CAB.x, CAB.y, CAB_H + 4], [ANVIL[0], 18, 104], [ANVIL[0] + 30, 18, 104]], W, H, { pad: 24, azimuth: 40, elevation: 30 });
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
  // ruler strip along the near edge
  const strip = { x: -60, y: BENCH.y + BENCH.d - 13, w: 140, d: 6, r: 1 };
  o.push(S(k.slabOf(strip, 0, 0.6, P, 3), { tone: "lo", crease: "none" }));
  const t = k.topTicks(strip.x + 4, strip.x + strip.w - 4, 4, 5, strip.y + 0.4, 0.6, [1.8, 3.4], P);
  o.push(Ln(t.minor, { tone: "lo" }), Ln(t.major, { tone: "mid" }));
  return o.join("");
}

function cabinet() {
  const o = [`<path class="iso-halo" d="${k.haloOf(k.insetPlan(CAB, -3), 0, 0.1, P)}" style="filter:blur(3px)"/>`];
  o.push(S(k.slabOf({ x: CAB.x + 2, y: CAB.y + 2, w: CAB.w - 4, d: CAB.d - 4, r: 2 }, 0, 4, P, 3), { tone: "lo" }));
  o.push(S(k.slabOf(CAB, 4, CAB_H - 4, P, 4, 0.8), { tone: "mid" }));
  const lid = k.insetPlan(CAB, -1.5);
  o.push(S(k.slabOf(lid, CAB_H, 3, P, 4, 0.6), { tone: "mid" }));
  o.push(Ln(k.planOutline(k.insetPlan(lid, 4), CAB_H + 3, P, 4), { tone: "faint" }));
  o.push(k.faceTextSvg(k.topMatrix([CAB.x + 10, CAB.y + CAB.d - 14], CAB_H + 3, P, "x"), "weather/", { size: 4.2, tone: "mid" }));
  o.push(Dt(k.corners(lid, 3.5).map(([x, y]) => at([x, y, CAB_H + 3])), { size: 0.45 }));
  // register: one lamp per module on the right flank, in a framed strip
  const rx = CAB.x + CAB.w;
  o.push(Ln(k.segment([rx, -30, 14], [rx, -30, 80], P) + k.segment([rx, -30, 80], [rx, -14, 80], P) + k.segment([rx, -14, 80], [rx, -14, 14], P) + k.segment([rx, -14, 14], [rx, -30, 14], P), { tone: "lo" }));
  return o.join("");
}

function drawerFront(i, open) {
  const d = DRAWERS[i], o = [];
  const y = FRONT_Y + (open ? 0 : 0);
  o.push(S(k.slabOf({ x: CAB.x + 3, y, w: CAB.w - 6, d: 2, r: 0.8 }, d.z, d.h, P, 2, 0.5), { tone: i === 0 ? "hi" : "mid", crease: i === 0 ? "lo" : "faint" }));
  // pull: two posts and a bar
  const px = CAB.x + CAB.w / 2, pz = d.z + d.h / 2 + 3;
  [-9, 9].forEach((dx) => o.push(S(k.slabOf({ x: px + dx - 1.2, y: y + 2, w: 2.4, d: 3, r: 0.6 }, pz - 1.2, 2.4, P, 2), { tone: "mid" })));
  o.push(S(G.disc(0, 22, 1.3, G.frameAlong([px - 11, y + 5, pz], [1, 0, 0]), P, { steps: 12 }), { tone: "hi" }));
  // label holder below the pull: a frame with a card inside
  const lz = d.z + 4;
  o.push(Ln(k.segment([px - 10, y + 2, lz], [px + 10, y + 2, lz], P) + k.segment([px + 10, y + 2, lz], [px + 10, y + 2, lz + 6], P) + k.segment([px + 10, y + 2, lz + 6], [px - 10, y + 2, lz + 6], P) + k.segment([px - 10, y + 2, lz + 6], [px - 10, y + 2, lz], P), { tone: "lo" }));
  o.push(Ln(k.segment([px - 7, y + 2, lz + 3], [px + 6, y + 2, lz + 3], P), { tone: "faint", free: true }));
  o.push(Dt([at([CAB.x + 6, y + 2, d.z + d.h - 3]), at([CAB.x + CAB.w - 6, y + 2, d.z + d.h - 3])], { size: 0.4 }));
  return o.join("");
}

/* the bottom drawer's box (floor, back and left wall; the right side is open so the die can leave), built closed */
function drawerBox() {
  const d = DRAWERS[0], o = [], x0 = CAB.x + 4, w = CAB.w - 8, y0 = FRONT_Y - 46;
  o.push(S(k.slabOf({ x: x0, y: y0, w, d: 46, r: 1 }, d.z, 2, P, 2), { tone: "lo" }));
  o.push(S(k.slabOf({ x: x0, y: y0, w, d: 1.6, r: 0.4 }, d.z + 2, d.h - 6, P, 1), { tone: "mid" }));
  o.push(S(k.slabOf({ x: x0, y: y0, w: 1.6, d: 46, r: 0.4 }, d.z + 2, d.h - 6, P, 1), { tone: "mid" }));
  // tool tray: method bits lying in a rack at the back of the drawer
  o.push(S(k.slabOf({ x: x0 + 4, y: y0 + 4, w: 30, d: 8, r: 1 }, d.z + 2, 2, P, 2), { tone: "mid" }));
  [0, 1, 2].forEach((n) => o.push(S(G.disc(0, 22, 1.4, G.frameAlong([x0 + 7, y0 + 6 + n * 2.4, d.z + 5], [1, 0, 0]), P, { steps: 12 }), { tone: "hi" })));
  return o.join("");
}

function rail() {
  const o = [];
  const r = { x: -75, y: DIE.y - 6, w: ANVIL[0] + 75 + 4, d: 12, r: 1.5 };
  near([[r.x + 10, r.y + 6], [r.x + r.w - 10, r.y + 6], [r.x + r.w / 2, r.y + 6]]).forEach(([x, y]) => o.push(S(k.slabOf({ x: x - 4, y: y - 7, w: 8, d: 14, r: 1 }, 0, 3, P, 2), { tone: "mid" })));
  o.push(S(k.slabOf(r, 3, RAIL_Z - 3, P, 3, 0.4), { tone: "mid" }));
  o.push(Ln(k.lineOnTop([r.x, r.y + 3], [r.x + r.w, r.y + 3], RAIL_Z, P) + k.lineOnTop([r.x, r.y + 9], [r.x + r.w, r.y + 9], RAIL_Z, P), { tone: "faint" }));
  return o.join("");
}

function pressBack() {
  const o = [], [ax, ay] = ANVIL;
  const base = { x: ax - 18, y: ay - 30, w: 36, d: 42, r: 3 };
  o.push(S(k.slabOf(base, 0, 6, P, 4, 0.6), { tone: "mid" }), Dt(k.corners(base, 4).map(([x, y]) => at([x, y, 6])), { size: 0.45 }));
  o.push(S(k.cylinder(ax, ay - 20, 7, 6, 92, P, 32), { tone: "mid", crease: "none" }));
  o.push(Ln([30, 60, 86].map((z) => k.sideArc(ax, ay - 20, 7, z, P, 18)).join(""), { tone: "faint" }));
  o.push(S(k.cylinder(ax, ay, 8, 0, RAIL_Z, P, 32), { tone: "mid" }));
  return o.join("");
}
function pressHead() {
  const o = [], [ax, ay] = ANVIL;
  const head = { x: ax - 11, y: ay - 30, w: 22, d: 38, r: 4 };
  o.push(S(k.slabOf(head, 74, 16, P, 4, 0.8), { tone: "mid", inner: Ln(k.sideSeam(head, 82, P, 4), { tone: "faint" }) }));
  o.push(S(k.cylinder(ax, ay, 5.6, 70, 4, P, 24), { tone: "mid" }));
  o.push(Ln(k.ring(ax, ay, 6.4, 74, P, 24), { tone: "faint" }));
  // hand lever on the right flank of the head
  const F = G.frameAlong([ax + 11, ay - 12, 84], [1, 0, 0]);
  o.push(S(G.disc(0, 4, 4.5, F, P, { steps: 24 }), { tone: "mid" }));
  o.push(S(G.disc(4, 34, 1.4, G.frameAlong([ax + 11, ay - 12, 84], [0.7, 0, 0.7]), P, { steps: 12 }), { tone: "mid" }));
  o.push(S(G.sphereOf([ax + 11 + 0.7 * 35, ay - 12, 84 + 0.7 * 35], 3.6, P, { steps: 24 }), { tone: "hi" }));
  return o.join("");
}
const ram = () => S(k.cylinder(ANVIL[0], ANVIL[1], 3.2, 40, 53, P, 20), { tone: "hi", crease: "none" }) + S(k.cylinder(ANVIL[0], ANVIL[1], 6.5, 36, 4, P, 28), { tone: "hi", lit: true });

function feeder(part) {
  const o = [], [ax, ay] = ANVIL, fx = ax + 34;
  if (part === "tube") {
    o.push(S(k.slabOf({ x: fx - 10, y: ay - 10, w: 20, d: 20, r: 3 }, 0, 4, P, 3, 0.5), { tone: "mid" }));
    o.push(S(k.slabOf({ x: ax + 8, y: ay - 5, w: fx - ax - 8, d: 10, r: 1 }, RAIL_Z + DIE_H - 1.6, 1.6, P, 2), { tone: "lo" }));
    o.push(S(k.cylinder(fx, ay, 8.6, 4, 30, P, 32), { tone: "mid" }));
    o.push(Ln(k.ring(fx, ay, 7.4, 34, P, 28), { tone: "faint" }));
    o.push(Dt([at([fx, ay, 34])], { size: 0.5 }));
    for (let i = 0; i < 4; i++) o.push(Ln(k.sideArc(fx, ay, 8.6, 9 + i * 6, P, 18), { tone: "faint" }));
  } else {
    // the rack in front: a bar on two posts with two pegs
    const rx = ax - 26, ry = ay + 30;
    [rx, rx + 52].forEach((x) => o.push(S(k.cylinder(x, ry, 2.6, 0, 30, P, 16), { tone: "mid", crease: "none" })));
    o.push(S(k.slabOf({ x: rx - 3, y: ry - 2.5, w: 58, d: 5, r: 1.5 }, 30, 4, P, 3, 0.4), { tone: "mid" }));
  }
  return o.join("");
}

const die = () => {
  const p = { x: -9, y: -9, w: 18, d: 18, r: 2 };
  return S(k.slabOf(p, 0, DIE_H, P, 3, 0.6), { tone: "hi", crease: "lo" }) + Ln(k.ring(0, 0, 6, DIE_H, P, 28) + k.ring(0, 0, 3, DIE_H, P, 20), { tone: "lo" }) + Dt(k.corners(p, 2.5).map(([x, y]) => at([x, y, DIE_H])), { size: 0.45 });
};

const svg = k.figureSvg({
  width: W, height: H,
  label: "A workshop cabinet labelled weather slash, standing on a bench beside a small press. Its three drawers are the package's modules. The bottom drawer, sensors.py, slides open and a lamp lights in the register strip on the cabinet's side. A die, the class, slides out of the drawer along a rail into the press. Each press stroke stamps a new token, an object, which moves on to a rack; the die stays to stamp the next one.",
  body: [
    bench(), rail(), cabinet(),
    `<g data-part="lamps"></g>`,
    drawerFront(1, false), drawerFront(2, false),
    `<g data-part="drawer" transform="${k.translateAlong(P, [0, 0, 0])}">${drawerBox()}${drawerFront(0, false)}</g>`,
    pressBack(), feeder("tube"), feeder("rack"),
    `<g data-part="die" transform="${k.translateAlong(P, [DIE.x, DIE.y - OPEN, RAIL_Z])}">${die()}</g>`,
    `<g data-part="tokens"></g>`,
    `<g data-part="ram" transform="${k.translateAlong(P, [0, 0, 0])}">${ram()}</g>`,
    pressHead(),
  ],
});

const live = LIVE_HELPERS + `
const P = ${JSON.stringify(P)}, CAB = ${JSON.stringify(CAB)}, DRAWERS = ${JSON.stringify(DRAWERS)}, OPEN = ${OPEN}, DIE = ${JSON.stringify(DIE)}, ANVIL = ${JSON.stringify(ANVIL)}, RAIL_Z = ${RAIL_Z}, DIE_H = ${DIE_H};
const stage = root.querySelector(".iso-stage"), svg = stage.querySelector("svg"), readout = root.querySelector("[data-readout]");
const part = (n) => svg.querySelector('[data-part="' + n + '"]');
const drawer = part("drawer"), dieG = part("die"), ramG = part("ram"), tokensG = part("tokens"), lampsG = part("lamps");
const NS = "http://www.w3.org/2000/svg", RX = CAB.x + CAB.w, TZ = RAIL_Z + DIE_H;
const PEGS = [[ANVIL[0] - 13, ANVIL[1] + 30], [ANVIL[0] + 13, ANVIL[1] + 30]];
const DATA = [{ name: "oslo", city: "Oslo", temp: -4, dots: 1 }, { name: "cairo", city: "Cairo", temp: 14, dots: 2 }];
function tokenSvg(d, stamped) {
  let h = solidSvg(cylinder(0, 0, 7, 0, 2.4, P, 28, 0.4), { tone: stamped ? "hi" : "mid", crease: stamped ? "lo" : "faint" });
  if (stamped) {
    h += lineSvg(ring(0, 0, 5.4, 2.4, P, 28), { tone: "lo" });
    h += dotsSvg(Array.from({ length: d.dots }, (_, i) => iso([-2 + i * 2.6, -2, 2.4], P)), { size: 0.9, tone: "hi" });
    const len = 2 + (d.temp + 5) * 0.25;
    h += lineSvg(lineOnTop([-3, 2], [-3 + len, 2], 2.4, P), { tone: "hi" });
  }
  return h;
}
let lampOn = [0, 0, 0];
function drawLamps() {
  let h = "";
  [0, 1, 2].forEach((i) => { const z = DRAWERS[i].z + DRAWERS[i].h / 2; h += dotsSvg([iso([RX, -22, z], P)], { size: lampOn[i] > 0.5 ? 2.1 : 1.4, tone: lampOn[i] > 0.5 ? "hi" : "lo" }); });
  lampsG.innerHTML = h;
}
const tokens = DATA.map((d) => { const g = document.createElementNS(NS, "g"); tokensG.appendChild(g); return { d, g, stamped: false, x: ANVIL[0] + 34, y: ANVIL[1], z: TZ, show: 0 }; });
function placeToken(t) { t.g.innerHTML = t.show ? tokenSvg(t.d, t.stamped) : ""; t.g.setAttribute("transform", translateAlong(P, [t.x, t.y, t.z])); t.g.style.opacity = String(t.show); }
let T = 0, said = "";
const say = (s) => { if (s !== said) { said = s; readout.textContent = s; stage.setAttribute("aria-valuetext", s); } };
const seg = (t, a, b) => clamp((t - a) / (b - a), 0, 1), sm = (s) => s * s * (3 - 2 * s);
const LOOP = 14;
function frame() {
  const t = T % LOOP;
  // drawer and lamps
  const open = sm(seg(t, 0, 1.1)) * (1 - sm(seg(t, 10.4, 11.4)));
  drawer.setAttribute("transform", translateAlong(P, [0, OPEN * open, 0]));
  lampOn = [t > 1.1 && t < 12.6 ? 1 : 0, 0, t > 0.4 && t < 12.6 ? 1 : 0];
  drawLamps();
  // die: out along the rail, back at the end
  const go = sm(seg(t, 1.3, 3.0)) * (1 - sm(seg(t, 8.8, 10.3)));
  const dx = DIE.x + (ANVIL[0] - DIE.x) * go, dy = go > 0 ? DIE.y : DIE.y - OPEN * (1 - open);
  dieG.setAttribute("transform", translateAlong(P, [dx, dy, RAIL_Z]));
  // tokens: feed, stamp, rack
  let stroke = 0;
  tokens.forEach((tk, n) => {
    const t0 = 3.2 + n * 2.4;
    const feed = sm(seg(t, t0, t0 + 0.7)), press = seg(t, t0 + 0.8, t0 + 1.3), out = sm(seg(t, t0 + 1.4, t0 + 2.2)), gone = seg(t, 11.6, 12.4);
    tk.show = t < t0 ? 0 : 1 - gone;
    if (press > 0) stroke = Math.max(stroke, Math.sin(Math.PI * press));
    tk.stamped = press > 0.5;
    const [px, py] = PEGS[n];
    tk.x = ANVIL[0] + 34 * (1 - feed) + (px - ANVIL[0]) * out;
    tk.y = ANVIL[1] + (py - ANVIL[1]) * out;
    tk.z = TZ + 19 * out + 10 * Math.sin(Math.PI * out);
    placeToken(tk);
  });
  ramG.setAttribute("transform", translateAlong(P, [0, 0, -(36 - TZ - 2.4) * stroke]));
  // words
  if (t < 1.2) say("import weather.sensors: runs __init__.py, then sensors.py");
  else if (t < 3.1) say("from weather.sensors import Thermometer: the class leaves its module");
  else if (t < 5.6) say("oslo = Thermometer('Oslo', -4): __init__ stamps a new object");
  else if (t < 8.0) say("cairo = Thermometer('Cairo', 14): same die, its own data");
  else if (t < 10.3) say("two objects, one class: data on each token, methods on the die");
  else say("close the drawer: sys.modules keeps it, so the next import is free");
}
const run = looper(stage, (dt) => { if (!still.matches) T += dt; else T = 9; frame(); return !still.matches; });
stage.addEventListener("click", () => { T = 0; run(); });
stage.addEventListener("keydown", (e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); T = 0; run(); } });
frame();
`;

const plate_ = k.plateHtml({
  fig: "Fig 3",
  title: "Workshop cabinet",
  hint: "Click to start again",
  readout: "import weather.sensors: runs __init__.py, then sensors.py",
  keys: [
    { mark: "lit", label: "Press ram: calling the class, which runs __init__" },
    { mark: "raised", label: "Die (the class) and the bottom drawer (sensors.py)" },
  ],
  caption: "The cabinet is the package weather/ and each drawer is a module. Importing sensors.py runs __init__.py first, then opens the drawer and lights its lamp in sys.modules. The die is the class Thermometer: it is made once, and every press stroke stamps a separate token, an object with its own city and temperature. Methods stay on the die, so both tokens share them.",
  body: `<div class="iso-stage" tabindex="0" role="img" aria-label="Workshop cabinet: press Enter to start the sequence again">${svg}</div>`,
});

emit({ dir: HERE, id: "workshop-cabinet", title: "Workshop cabinet", plate: plate_, live });
