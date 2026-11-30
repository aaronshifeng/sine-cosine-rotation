// Shared build helpers for the page's isometric machine figures.
// Geometry and drawing come from the Anatomy kit (MIT License, Copyright (c) 2026 Ryan).
import { writeFileSync, mkdirSync } from "node:fs";
import { join } from "node:path";
import { homedir } from "node:os";
import { pathToFileURL } from "node:url";

/* The kit is read from the Anatomy skill folder; set ANATOMY_KIT to use a copy somewhere else. */
export const KIT_DIR = process.env.ANATOMY_KIT || join(homedir(), ".claude", "skills", "anatomy");
const load = (rel) => import(pathToFileURL(join(KIT_DIR, rel)).href);
export const k = await load("kit/iso-kit.mjs");
export const G = await load("kit/lathe.mjs");
export const { kitScript } = await load("scripts/inline-kit.mjs");

/* Live scripts run once per figure with `root` set to the figure's wrapper, so several figures can share one page. */
export const wrapLive = (id, live) => `(function(root){if(!root)return;\n${live}\n})(document.querySelector('[data-fig="${id}"]'));`;

export function emit({ dir, id, title, plate, live }) {
  mkdirSync(join(dir, "out"), { recursive: true });
  for (const theme of ["dark", "light"]) {
    const page = k.pageHtml({ title, theme, body: `<div data-fig="${id}">${plate}</div>`, script: kitScript() + "\n" + wrapLive(id, live) });
    writeFileSync(join(dir, "out", `${id}${theme === "light" ? "-light" : ""}.html`), page);
  }
  writeFileSync(join(dir, "out", `${id}.frag.html`), `<div class="iso fig-embed" data-theme="dark" data-fig="${id}">${plate}</div>`);
  writeFileSync(join(dir, "out", `${id}.live.js`), wrapLive(id, live));
  console.log("wrote", id);
}

/* Shared live helpers, inlined into each figure's script. */
export const LIVE_HELPERS = `
const still = matchMedia("(prefers-reduced-motion: reduce)");
const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));
const ease = (cur, target, dt, tau) => still.matches ? target : cur + (target - cur) * (1 - Math.exp(-dt / tau));
function looper(stage, tick) {
  let frame = 0, last = 0, visible = false;
  const step = (now) => { const dt = last ? Math.min((now - last) / 1000, 1 / 30) : 1 / 60; last = now; const more = tick(dt); frame = visible && more !== false ? requestAnimationFrame(step) : 0; };
  const run = () => { if (!frame && visible) { last = 0; frame = requestAnimationFrame(step); } };
  new IntersectionObserver((es) => { visible = es[es.length - 1].isIntersecting; if (visible) run(); }, { rootMargin: "80px 0px" }).observe(stage);
  return run;
}
function floorAt(P, svg, clientX, clientY, z) {
  const box = svg.getBoundingClientRect(), vb = svg.viewBox.baseVal;
  const sx = vb.x + (clientX - box.left) / box.width * vb.width, sy = vb.y + (clientY - box.top) / box.height * vb.height;
  const o = iso([0, 0, z], P), ex = axisVector(P, [1, 0, 0]), ey = axisVector(P, [0, 1, 0]);
  const bx = sx - o[0], by = sy - o[1], det = ex[0] * ey[1] - ey[0] * ex[1];
  return [(bx * ey[1] - ey[0] * by) / det, (ex[0] * by - bx * ex[1]) / det];
}
`;
