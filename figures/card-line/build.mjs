// Fig 2 · Card-sorting line: a dplyr pipeline as a conveyor.
// Each row of the weather table is a card. The belt is the pipe; each station is one verb:
// filter() feels the temp bump and kicks cold cards into a bin, select() slits off the month and rain strips,
// group_by() steers each card into its city's lane, and summarise() presses each lane's stack into one card.
import { dirname } from "node:path";
import { fileURLToPath } from "node:url";
import { k, G, emit, LIVE_HELPERS } from "../common.mjs";

const HERE = dirname(fileURLToPath(import.meta.url));
const W = 600, H = 380;
const BELT = { x0: -128, x1: 118, y: 24, z: 12 };
const XF = -66, XS = -8, XD = 38, XE = 100, XM = -112;
const LANES = [-18, -6, 6, 18];
const PLATE = { x: -158, y: -62, w: 302, d: 128, r: 8 };

const P = k.fitProjection([...k.boxCorners(PLATE, -15, 0), [XF, -30, 50], [XE, -30, 52], [XM, -16, 48]], W, H, { pad: 22, azimuth: 52, elevation: 34 });
const at = (p) => k.iso(p, P);
const S = (paths, style) => k.solidSvg(paths, style);
const Ln = (d, style) => k.lineSvg(d, style);
const Dt = (pts, style) => k.dotsSvg(pts, style);
const near = (pts) => [...pts].sort((a, b) => k.depthOf([a[0], a[1], 0], P) - k.depthOf([b[0], b[1], 0], P));

function plate() {
  const o = [`<path class="iso-halo" d="${k.haloOf(PLATE, -15, 10, P)}"/>`];
  for (const [x, y] of near(k.corners(PLATE, 18))) o.push(S(k.cylinder(x, y, 6, -15, 1.6, P, 24), { tone: "lo" }), S(k.cylinder(x, y, 4.6, -13.4, 3.4, P, 24), { tone: "mid" }));
  o.push(S(k.slabOf(PLATE, -10, 10, P, 8, 1.4), { tone: "mid", inner: Ln(k.sideSeam(PLATE, -5, P, 8), { tone: "faint" }) }));
  o.push(Ln(k.planOutline(k.insetPlan(PLATE, 5), 0, P), { tone: "lo" }));
  const sc = k.corners(PLATE, 10);
  o.push(Ln(sc.map(([x, y]) => k.ring(x, y, 2.2, 0, P, 16)).join(""), { tone: "lo" }), Dt(sc.map(([x, y]) => at([x, y, 0])), { size: 0.5 }));
  const lab = { x: 66, y: 42, w: 54, d: 18, r: 2 };
  o.push(S(k.slabOf(lab, 0, 0.8, P, 4), { tone: "lo", crease: "none" }), Ln(k.planOutline(k.insetPlan(lab, 1.6), 0.8, P, 4), { tone: "faint" }));
  [[38, 50], [30, 54]].forEach(([len, y]) => o.push(Ln(k.lineOnTop([lab.x + 5, y], [lab.x + 5 + len, y], 0.8, P), { tone: "lo", free: true })));
  o.push(k.faceTextSvg(k.topMatrix([lab.x + 5, lab.y + 14.5], 0.8, P, "x"), "weather |>", { size: 2.8, tone: "mid" }));
  // drive motor at the head of the line, with a vent grille and a cable to the frame
  const mot = { x: PLATE.x + 6, y: -52, w: 22, d: 26, r: 3 };
  o.push(S(k.slabOf(mot, 0, 20, P, 4, 0.8), { tone: "mid", inner: Ln(k.sideSeam(mot, 6, P, 4), { tone: "faint" }) }));
  for (let i = 0; i < 4; i++) o.push(Ln(k.planOutline({ x: mot.x + 4 + i * 4, y: mot.y + 5, w: 2, d: 16, r: 1 }, 20, P, 2), { tone: "lo" }));
  return o.join("");
}

function frame(side) {
  const o = [];
  const y0 = side === "far" ? -BELT.y - 5 : BELT.y;
  // the rail is cut at the filter and slitter stations, where cards and strips leave the belt
  const runs = [[BELT.x0 - 4, XF - 17], [XF + 17, XS - 17], [XS + 17, BELT.x1 + 4]];
  runs.forEach(([a, b]) => {
    const rail = { x: a, y: y0, w: b - a, d: 5, r: 1.2 };
    o.push(S(k.slabOf(rail, 0, BELT.z + 1.4, P, 3, 0.5), { tone: "mid", inner: Ln(k.sideSeam(rail, 5, P, 3), { tone: "faint" }) }));
    o.push(Dt([a + 5, b - 5].map((x) => at([x, y0 + 2.5, BELT.z + 1.4])), { size: 0.45 }));
  });
  return o.join("");
}

function belt() {
  const o = [];
  [BELT.x0, BELT.x1].forEach((x) => {
    const F = G.frameAlong([x, -BELT.y, 7], [0, 1, 0]);
    o.push(S(G.disc(0, 2 * BELT.y, 6, F, P, { steps: 28 }), { tone: "mid" }));
  });
  o.push(S(k.slabOf({ x: BELT.x0, y: -BELT.y, w: BELT.x1 - BELT.x0, d: 2 * BELT.y, r: 0.5 }, BELT.z - 2, 2, P, 2), { tone: "lo", crease: "none" }));
  // belt joints every 20 units, edge to edge
  for (let x = BELT.x0 + 14; x < BELT.x1; x += 20) if (Math.abs(x - XF) > 19 && Math.abs(x - XS) > 19) o.push(Ln(k.lineOnTop([x, -BELT.y], [x, BELT.y], BELT.z, P), { tone: "faint" }));
  // lane walls after the diverter
  [-12, 0, 12].forEach((y) => o.push(S(k.slabOf({ x: XD + 22, y: y - 0.7, w: XE - XD - 22 + 12, d: 1.4, r: 0.4 }, BELT.z, 2, P, 1), { tone: "mid", crease: "none" })));
  return o.join("");
}

/* a box open at the top: floor and back wall first, then the cards that fall in, then the front and sides */
function bin(cx, y0, part) {
  const o = [], w = 30, d = 22, h = 9, x0 = cx - w / 2;
  if (part === "back") {
    o.push(S(k.slabOf({ x: x0, y: y0, w, d, r: 1.5 }, 0, 1.4, P, 3), { tone: "lo" }));
    o.push(S(k.slabOf({ x: x0, y: y0, w, d: 1.4, r: 0.4 }, 1.4, h - 1.4, P, 1), { tone: "mid" }));
    o.push(S(k.slabOf({ x: x0, y: y0, w: 1.4, d, r: 0.4 }, 1.4, h - 1.4, P, 1), { tone: "mid" }));
  } else {
    o.push(S(k.slabOf({ x: x0 + w - 1.4, y: y0, w: 1.4, d, r: 0.4 }, 1.4, h - 1.4, P, 1), { tone: "mid" }));
    o.push(S(k.slabOf({ x: x0, y: y0 + d - 1.4, w, d: 1.4, r: 0.4 }, 1.4, h - 1.4, P, 1), { tone: "mid" }));
    o.push(Dt([at([x0 + 2, y0 + d - 0.7, h]), at([x0 + w - 2, y0 + d - 0.7, h])], { size: 0.4 }));
  }
  return o.join("");
}

function arch(x, part, wide = 14) {
  const o = [], post = (y) => { o.push(S(k.slabOf({ x: x - wide / 2, y: y - 3, w: wide, d: 6, r: 1 }, 0, 3, P, 2, 0.4), { tone: "mid" })); o.push(S(k.slabOf({ x: x - 2.5, y: y - 2.5, w: 5, d: 5, r: 1 }, 3, 41, P, 2, 0.5), { tone: "mid" })); };
  if (part === "far") post(-BELT.y - 12);
  if (part === "near") post(BELT.y + 12);
  if (part === "beam") {
    o.push(S(k.slabOf({ x: x - 4, y: -BELT.y - 15, w: 8, d: 2 * BELT.y + 30, r: 1.2 }, 44, 5, P, 3, 0.5), { tone: "mid" }));
    o.push(Dt([at([x, -BELT.y - 12, 49]), at([x, BELT.y + 12, 49])], { size: 0.45 }));
  }
  return o.join("");
}

function kicker(part) {
  const o = [];
  if (part === "body") {
    o.push(S(k.slabOf({ x: XF - 8, y: -BELT.y - 22, w: 16, d: 10, r: 1.5 }, 0, 18, P, 3, 0.5), { tone: "mid" }));
    o.push(S(G.disc(0, 6, 4.4, G.frameAlong([XF, -BELT.y - 12, 15], [0, 1, 0]), P, { steps: 24 }), { tone: "mid" }));
  }
  return o.join("");
}
const kickRod = () => S(G.disc(0, 14, 1.6, G.frameAlong([XF, -BELT.y - 6, 15], [0, 1, 0]), P, { steps: 14 }), { tone: "hi", crease: "none" }) + S(G.disc(14, 15.5, 4, G.frameAlong([XF, -BELT.y - 6, 15], [0, 1, 0]), P, { steps: 20 }), { tone: "hi" });

function feeler() {
  return S(k.cylinder(XF + 3, 3, 1.2, 20, 24, P, 12), { tone: "hi", crease: "none" }) + S(k.cylinder(XF + 3, 3, 2.6, 18, 2, P, 16), { tone: "hi", lit: true });
}
function feelerHousing() {
  return S(k.slabOf({ x: XF - 2, y: -2, w: 10, d: 10, r: 1.5 }, 34, 10, P, 3, 0.5), { tone: "mid" }) + Ln(k.ring(XF + 3, 3, 2, 34, P, 14), { tone: "lo" });
}

function slitter() {
  const o = [];
  o.push(S(k.slabOf({ x: XS - 3, y: -BELT.y - 15, w: 6, d: 2 * BELT.y + 30, r: 1 }, 30, 4, P, 2, 0.4), { tone: "mid" }));
  [-6, 6].forEach((y) => {
    const F = G.frameAlong([XS, y - 1, 22], [0, 1, 0]);
    o.push(S(G.disc(0, 2, 8.5, F, P, { steps: 40 }), { tone: "hi", crease: "lo" }));
    o.push(Ln(G.spokesOf(F, 2, 2.4, 8.5, 6, P), { tone: "lo" }));
    o.push(S(G.disc(2, 3.2, 2.6, F, P, { steps: 16 }), { tone: "mid" }));
  });
  return o.join("");
}

function diverter() {
  return S(k.cylinder(XD, 0, 3.2, BELT.z, 14, P, 18), { tone: "mid" }) + S(k.cylinder(XD, 0, 4.6, BELT.z + 14, 2, P, 20), { tone: "mid" });
}

function press(part) {
  const o = [];
  if (part === "stop") o.push(S(k.slabOf({ x: XE + 12, y: -BELT.y, w: 4, d: 2 * BELT.y, r: 1 }, BELT.z, 8, P, 2, 0.4), { tone: "mid" }), Dt([-18, -6, 6, 18].map((y) => at([XE + 14, y, BELT.z + 8])), { size: 0.45 }));
  return o.join("");
}
const pressPlate = () => S(k.slabOf({ x: XE - 11, y: -BELT.y + 1, w: 22, d: 2 * BELT.y - 2, r: 2 }, 0, 3, P, 3, 0.5), { tone: "hi", crease: "lo" }) + S(k.cylinder(XE, 0, 2.4, 3, 30, P, 14), { tone: "mid", crease: "none" });

function magazine(part) {
  const o = [], x0 = XM;
  if (part === "back") {
    o.push(S(k.slabOf({ x: x0 - 12, y: -15, w: 2, d: 30, r: 0.5 }, BELT.z + 3, 34, P, 1), { tone: "mid" }));
    o.push(S(k.slabOf({ x: x0 - 12, y: -15, w: 24, d: 2, r: 0.5 }, BELT.z + 3, 34, P, 1), { tone: "mid" }));
  } else {
    o.push(S(k.slabOf({ x: x0 + 10, y: -15, w: 2, d: 30, r: 0.5 }, BELT.z + 6, 31, P, 1), { tone: "mid" }));
    o.push(S(k.slabOf({ x: x0 - 12, y: 13, w: 24, d: 2, r: 0.5 }, BELT.z + 6, 31, P, 1), { tone: "mid" }));
    o.push(Dt([at([x0 - 11, 14, BELT.z + 35]), at([x0 + 11, 14, BELT.z + 35])], { size: 0.45 }));
  }
  return o.join("");
}

const svg = k.figureSvg({
  width: W, height: H,
  label: "A card-sorting conveyor. Eight cards, one per row of the weather table, leave a magazine on a belt. A feeler reads each card's temperature bump and a piston kicks the cold ones into a bin (filter). Two rotary knives slit off the month and rain strips (select). A swinging vane steers each card into its city's lane (group by). A press squeezes each lane's cards into one summary card (summarise).",
  body: [
    plate(), frame("far"), belt(), bin(XF, BELT.y + 8, "back"), bin(XS, BELT.y + 8, "back"),
    arch(XF, "far"), arch(XS, "far", 10), arch(XE, "far"), kicker("body"),
    `<g data-part="rod" transform="${k.translateAlong(P, [0, 0, 0])}">${kickRod()}</g>`,
    magazine("back"), `<g data-part="mag"></g>`, `<g data-part="cards"></g>`, `<g data-part="scrap"></g>`,
    frame("near"), bin(XF, BELT.y + 8, "front"), bin(XS, BELT.y + 8, "front"),
    `<g data-part="vane"></g>`, diverter(), feelerHousing(),
    `<g data-part="feeler" transform="${k.translateAlong(P, [0, 0, 0])}">${feeler()}</g>`,
    arch(XF, "beam"), slitter(), arch(XS, "beam"),
    `<g data-part="plate" transform="${k.translateAlong(P, [0, 0, 40])}">${pressPlate()}</g>`,
    arch(XE, "beam"), press("stop"), arch(XF, "near"), arch(XS, "near", 10), arch(XE, "near"), magazine("front"),
  ],
});

const ROWS = [["Oslo", "Jan", -3, 50], ["Oslo", "Jul", 18, 80], ["Cairo", "Jan", 14, 5], ["Cairo", "Jul", 28, 0], ["Lima", "Jan", 23, 1], ["Lima", "Jul", 17, 2], ["Tokyo", "Jan", 5, 60], ["Tokyo", "Jul", 26, 155]];
const live = LIVE_HELPERS + `
const P = ${JSON.stringify(P)}, BELT = ${JSON.stringify(BELT)}, XF = ${XF}, XS = ${XS}, XD = ${XD}, XE = ${XE}, XM = ${XM}, LANES = ${JSON.stringify(LANES)};
const ROWS = ${JSON.stringify(ROWS)}, CITY = { Oslo: 0, Cairo: 1, Lima: 2, Tokyo: 3 };
const stage = root.querySelector(".iso-stage"), svg = stage.querySelector("svg"), readout = root.querySelector("[data-readout]");
const part = (n) => svg.querySelector('[data-part="' + n + '"]');
const cardsG = part("cards"), magG = part("mag"), scrapG = part("scrap"), rod = part("rod"), feel = part("feeler"), plateG = part("plate"), vane = part("vane");
const NS = "http://www.w3.org/2000/svg", Z0 = BELT.z, V = 30, GAP = 1.15;
const hT = (t) => 1 + (t + 5) * 0.18, hR = (r) => 1 + r * 0.03, TH = hT(15);
/* a card drawn at the origin: plan x −9..9; full cards span y −12..12, narrow ones (after select) y −6..6 */
function cardSvg(c) {
  const wide = c.stage < 2, y0 = wide ? -12 : -6, t = c.sum ? 3 : 1.2;
  let h = solidSvg(slabOf({ x: -9, y: y0, w: 18, d: -2 * y0, r: 1.2 }, 0, t, P, 2, 0.3), { tone: c.sum ? "hi" : "mid", crease: c.sum ? "lo" : "faint" });
  const top = t, ci = CITY[c.city];
  h += solidSvg(cylinder(-6 + 4 * ci, -3, 1.3, top, 2.2, P, 12), { tone: "hi" });
  h += solidSvg(slabOf({ x: -6, y: 1, w: 12, d: 4, r: 0.8 }, top, c.sum ? hT(c.mean) : hT(c.temp), P, 2), { tone: "hi", crease: "lo" });
  if (wide) {
    h += dotsSvg((c.month === "Jan" ? [[-3, -9]] : [[-4, -9], [-1, -9]]).map(([x, y]) => iso([x, y, top], P)), { size: 0.9, tone: "hi" });
    h += solidSvg(slabOf({ x: -6, y: 7, w: 12, d: 4, r: 0.8 }, top, hR(c.rain), P, 2), { tone: "mid" });
  }
  if (c.sum) h += dotsSvg(Array.from({ length: c.n }, (_, i) => iso([5 - i * 3, -5.2, top], P)), { size: 0.7, tone: "hi" });
  return h;
}
let cards = [], t = 0, phase = "run", hold = 0, pressAt = 0, said = "";
function fresh() {
  cardsG.innerHTML = ""; scrapG.innerHTML = ""; t = 0; phase = "run"; hold = 0; pressAt = 0;
  cards = ROWS.map(([city, month, temp, rain], i) => ({ i, city, month, temp, rain, stage: 0, x: XM, y: 0, z: Z0, out: false, dead: 0, sum: false, g: null, k: 0 }));
  drawMag(); note("weather: 8 rows in the magazine");
}
function drawMag() { const left = cards.filter((c) => !c.g).length; let h = ""; for (let i = 0; i < left; i++) h += '<g transform="' + translateAlong(P, [XM, 0, Z0 + 6 + i * 3.2]) + '">' + cardSvg({ stage: 0, city: "Oslo", month: "Jan", temp: 10, rain: 20 }) + "</g>"; magG.innerHTML = h; }
function note(s) { if (s !== said) { said = s; readout.textContent = s; stage.setAttribute("aria-valuetext", s); } }
function place(c) { c.g.setAttribute("transform", translateAlong(P, [c.x, c.y, c.z])); if (c.fade !== undefined) c.g.style.opacity = String(c.fade); }
function redraw(c) { c.g.innerHTML = cardSvg(c); }
function launch(c) { c.g = document.createElementNS(NS, "g"); redraw(c); cardsG.appendChild(c.g); drawMag(); }
function laneStack(c) { return cards.filter((d) => d !== c && d.lane === c.lane && d.parked).length; }
function sortCards() { const live = cards.filter((c) => c.g && c.g.parentNode === cardsG).sort((a, b) => (depthOf([a.x, a.y, 0], P) + a.z * 0.01) - (depthOf([b.x, b.y, 0], P) + b.z * 0.01)); live.forEach((c) => cardsG.appendChild(c.g)); }
function strip(c, side) { const g = document.createElementNS(NS, "g"); g.innerHTML = solidSvg(slabOf({ x: -9, y: side < 0 ? -12 : 6, w: 18, d: 6, r: 1 }, 0, 1.2, P, 2), { tone: "mid" }); scrapG.appendChild(g); return { g, x: c.x, y: c.y, z: Z0, side, t: 0 }; }
let strips = [], kick = 0, feelZ = 0;
function tick(dt) {
  t += dt;
  if (phase === "run") {
    cards.forEach((c, n) => {
      if (!c.g) { if (t > 0.6 + n * GAP) launch(c); else return; }
      if (c.out) { c.dead += dt; const s = Math.min(1, c.dead / 0.5); c.y = Math.min(BELT.y + 19, c.y + dt * 110); c.z = s < 0.5 ? Z0 : Z0 - (Z0 - 1.6) * Math.min(1, (s - 0.5) * 2); place(c); return; }
      if (c.parked) return;
      const prev = c.x; c.x += V * dt;
      if (prev < XF && c.x >= XF) { if (c.temp <= 15) { c.out = true; c.x = XF; kick = 0.0001; note("filter(temp > 15): " + c.city + " " + c.month + " " + c.temp + " °C → bin"); } else note("filter(temp > 15): " + c.city + " " + c.month + " " + c.temp + " °C passes"); }
      if (prev < XS && c.x >= XS) { c.stage = 2; redraw(c); strips.push(strip(c, -1), strip(c, 1)); note("select(city, temp): month and rain cut off"); }
      if (c.x >= XD && c.lane === undefined) { c.lane = CITY[c.city]; note("group_by(city): " + c.city + " goes to lane " + (c.lane + 1)); }
      if (c.lane !== undefined) { const s = clamp((c.x - XD) / 20, 0, 1); c.y = LANES[c.lane] * (s * s * (3 - 2 * s)); }
      if (c.x >= XE) { c.x = XE; c.parked = true; c.k = laneStack(c); c.z = Z0 + c.k * 1.25; }
      place(c);
    });
    if (cards.every((c) => c.out || c.parked)) { phase = "press"; pressAt = 0; }
  } else if (phase === "press") {
    pressAt += dt; const s = Math.min(1, pressAt / 0.7), top = Z0 + 1.2 + 3.4;
    plateG.setAttribute("transform", translateAlong(P, [0, 0, 40 - (40 - top - 6) * s * s]));
    if (s >= 1) {
      for (let lane = 0; lane < 4; lane++) {
        const group = cards.filter((c) => c.lane === lane && c.parked); if (!group.length) continue;
        const keep = group[0], mean = group.reduce((a, c) => a + c.temp, 0) / group.length;
        group.slice(1).forEach((c) => { c.g.remove(); c.parked = false; c.gone = true; });
        Object.assign(keep, { sum: true, mean, n: group.length, z: Z0 }); redraw(keep); place(keep);
      }
      note("summarise(): Oslo 18 · Cairo 28 · Lima 20 · Tokyo 26 °C");
      phase = "lift"; pressAt = 0;
    }
  } else if (phase === "lift") {
    pressAt += dt; const s = Math.min(1, pressAt / 0.8), top = Z0 + 1.2 + 3.4;
    plateG.setAttribute("transform", translateAlong(P, [0, 0, (top + 6) + (40 - top - 6) * s]));
    if (s >= 1) { phase = "hold"; hold = 0; }
  } else if (phase === "hold") {
    hold += dt;
    if (hold > 3.2) { const f = Math.max(0, 1 - (hold - 3.2) / 0.6); cards.forEach((c) => { if (c.g) { c.fade = f; place(c); } }); if (f <= 0) fresh(); }
  }
  // kicker rod, feeler and strips
  if (kick) { kick += dt; const s = kick < 0.18 ? kick / 0.18 : Math.max(0, 1 - (kick - 0.18) / 0.35); rod.setAttribute("transform", translateAlong(P, [0, 30 * s, 0])); if (kick > 0.6) { kick = 0; rod.setAttribute("transform", ""); } }
  const under = cards.find((c) => c.g && !c.out && Math.abs(c.x - (XF + 3)) < 7 && !c.parked);
  const want = under ? Z0 + 1.2 + hT(under.temp) - 18 : -4;
  feelZ = ease(feelZ, want, dt, 0.05);
  feel.setAttribute("transform", translateAlong(P, [0, 0, feelZ]));
  strips = strips.filter((s) => { s.t += dt; const f = Math.min(1, s.t / 0.7); s.g.setAttribute("transform", translateAlong(P, [s.x + 4 * f, s.y + s.side * (14 + 30 * f), Z0 - 10 * f * f])); s.g.style.opacity = String(1 - f); if (f >= 1) { s.g.remove(); return false; } return true; });
  if (!vane.dataset.lane || phase === "run") {
    const next = cards.find((c) => c.g && !c.out && !c.parked && c.x < XD + 20 && c.x > XS);
    const ang = next ? Math.atan2(LANES[CITY[next.city]], 26) : 0;
    vane.dataset.a = String(ease(+(vane.dataset.a || 0), ang, dt, 0.12));
    const a = +vane.dataset.a, len = 20, w = 1.4, dx = Math.cos(a), dy = Math.sin(a), nx = -dy * w, ny = dx * w;
    vane.innerHTML = solidSvg(extrude([[XD - nx, -ny], [XD + dx * len - nx, dy * len - ny], [XD + dx * len + nx, dy * len + ny], [XD + nx, ny]], BELT.z + 3, 10, P), { tone: "hi", crease: "lo" });
  }
  sortCards();
  return true;
}
const run = looper(stage, (dt) => { if (still.matches) { return false; } return tick(dt); });
stage.addEventListener("click", () => { fresh(); run(); });
stage.addEventListener("keydown", (e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); fresh(); run(); } });
fresh();
if (still.matches) { for (let i = 0; i < 4000 && phase !== "hold"; i++) tick(1 / 60); }
`;

const plate_ = k.plateHtml({
  fig: "Fig 2",
  title: "Card-sorting line",
  hint: "Click to run it again",
  readout: "weather: 8 rows in the magazine",
  keys: [
    { mark: "lit", label: "Feeler: reads each card's temperature" },
    { mark: "raised", label: "Cards: one per row; bumps are temp and rain" },
  ],
  caption: "weather |> filter(temp > 15) |> select(city, temp) |> group_by(city) |> summarise(temp = mean(temp)). The belt is the pipe: each station takes the cards the last one handed on. Three cold rows are kicked into the bin, the slitter keeps only city and temp, the vane sorts by city, and the press turns Lima's two cards into one with their mean, 20 °C.",
  body: `<div class="iso-stage" tabindex="0" role="img" aria-label="Card-sorting line: press Enter to run the pipeline again">${svg}</div>`,
});

emit({ dir: HERE, id: "card-line", title: "Card-sorting line", plate: plate_, live });
