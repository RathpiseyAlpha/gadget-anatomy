// Week 1 Cloud Computing — Interactive Isometric Shared-Responsibility Cabinet
// (On-Premises vs. IaaS vs. PaaS vs. SaaS) built with the Anatomy skill kit.
import { mkdirSync, writeFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const HERE = dirname(fileURLToPath(import.meta.url));
const SKILL = resolve(HERE, "../../../.agents/skills/anatomy");
const OUT_DIR = resolve(HERE, "../../public");
const SHOTS_DIR = resolve(HERE, "shots");

const k = await import(`file:///${join(SKILL, "kit/iso-kit.mjs").replace(/\\/g, "/")}`);
const { kitScript } = await import(`file:///${join(SKILL, "scripts/inline-kit.mjs").replace(/\\/g, "/")}`);

const WIDTH = 680;
const HEIGHT = 430;

// World dimensions: bench plate, 7-drawer vertical stack cabinet, left sliding provider lock bar, right control dial.
const PLATE = { x: -158, y: -64, w: 316, d: 128, r: 8 };
const PLATE_H = 12;
const FOOT_H = 5;

const CAB = { x: -76, y: -38, w: 124, d: 68, r: 4 };
const DRAWER_COUNT = 7;
const DRAWER_H = 15;
const DRAWER_GAP = 3;
const DRAWER_Z0 = 10;
const CAB_TOP = DRAWER_Z0 + DRAWER_COUNT * (DRAWER_H + DRAWER_GAP) + 8; // 144

const DIAL = [108, 22];
const DIAL_R = 20;
const DIAL_Z = 0;
const DIAL_H = 9;

// 7 layers from bottom (index 0) to top (index 6)
const LAYERS = [
  { id: 0, name: "Networking", sub: "Cables, switches & routers" },
  { id: 1, name: "Storage", sub: "Disk arrays & backups" },
  { id: 2, name: "Servers", sub: "Physical rack machines" },
  { id: 3, name: "Virtualisation", sub: "Hypervisor splitting hardware" },
  { id: 4, name: "Operating System", sub: "Linux / Windows updates" },
  { id: 5, name: "Runtime & Tools", sub: "Python, Node, databases" },
  { id: 6, name: "App & Data", sub: "Your files, code & work" },
];

const MODELS = [
  {
    id: "onprem",
    label: "1 · On-Premises",
    audience: "Your own server room",
    providerCount: 0,
    control: 100,
    examples: "A university or hospital server room you buy and maintain yourself.",
    summary: "You buy and manage all 7 layers — from power and cables to the apps on top.",
  },
  {
    id: "iaas",
    label: "2 · IaaS",
    audience: "IT administrators",
    providerCount: 4,
    control: 43,
    examples: "AWS EC2, Google Compute Engine, Microsoft Azure VMs.",
    summary: "Infrastructure as a Service: you rent virtual machines and manage the OS, runtime, and apps (3 drawers open).",
  },
  {
    id: "paas",
    label: "3 · PaaS",
    audience: "Software developers",
    providerCount: 6,
    control: 14,
    examples: "Google App Engine, Render, Heroku, Azure App Service.",
    summary: "Platform as a Service: the provider runs the servers, OS and runtime — you bring only your application and data (1 drawer open).",
  },
  {
    id: "saas",
    label: "4 · SaaS",
    audience: "End users (everyone)",
    providerCount: 7,
    control: 0,
    examples: "Gmail, Google Drive, Google Docs, Moodle, YouTube, Canva.",
    summary: "Software as a Service: the provider manages all 7 layers behind the locked gate — you just open a browser and use it.",
  },
];

const P = k.fitProjection(
  [
    ...k.boxCorners(PLATE, -PLATE_H - FOOT_H, 0),
    [CAB.x - 42, CAB.y, CAB_TOP + 12],
    [CAB.x + CAB.w + 20, CAB.y + CAB.d + 40, CAB_TOP + 12],
    [DIAL[0] + DIAL_R + 8, DIAL[1] + DIAL_R + 8, 20],
  ],
  WIDTH,
  HEIGHT,
  { pad: 24, azimuth: 46, elevation: 27 },
);

const at = (p) => k.iso(p, P);
const S = (paths, style) => k.solidSvg(paths, style);
const L = (d, style) => k.lineSvg(d, style);
const D = (points, style) => k.dotsSvg(points, style);
const byDepth = (pts) => [...pts].sort((a, b) => k.depthOf([a[0], a[1], 0], P) - k.depthOf([b[0], b[1], 0], P));

function basePlate() {
  const out = [`<path class="iso-halo" d="${k.haloOf(PLATE, -PLATE_H - FOOT_H, PLATE_H, P)}"/>`];
  for (const [x, y] of byDepth(k.corners(PLATE, 22))) {
    out.push(S(k.cylinder(x, y, 7.5, -PLATE_H - FOOT_H, 1.8, P, 28), { tone: "lo" }));
    out.push(S(k.cylinder(x, y, 5.6, -PLATE_H - FOOT_H + 1.8, FOOT_H - 1.8, P, 28), { tone: "mid" }));
  }
  const seam = k.sideSeam(PLATE, -6, P, 8);
  out.push(S(k.slabOf(PLATE, -PLATE_H, PLATE_H, P, 8, 1.5), { tone: "mid", inner: L(seam, { tone: "faint" }) }));
  out.push(L(k.planOutline(k.insetPlan(PLATE, 5), 0, P, 6), { tone: "faint" }));
  const screws = k.corners(PLATE, 10);
  out.push(L(screws.map(([x, y]) => k.ring(x, y, 2.2, 0, P, 16)).join(""), { tone: "lo" }));
  out.push(D(screws.map(([x, y]) => at([x, y, 0])), { size: 0.5 }));

  // Front calibration ruler strip
  const strip = { x: -132, y: PLATE.y + PLATE.d - 14, w: 196, d: 7, r: 1 };
  out.push(S(k.slabOf(strip, 0, 0.8, P, 3), { tone: "lo", crease: "none" }));
  const ticks = k.topTicks(strip.x + 6, strip.x + strip.w - 6, 4.5, 5, strip.y + 0.6, 0.8, [1.8, 3.6], P);
  out.push(L(ticks.minor, { tone: "lo" }), L(ticks.major, { tone: "mid" }));
  out.push(D([at([strip.x + 2.5, strip.y + 3.5, 0.8]), at([strip.x + strip.w - 2.5, strip.y + 3.5, 0.8])], { size: 0.45 }));

  // Bench specification plaque
  const plaque = { x: -146, y: -44, w: 46, d: 18, r: 1.5 };
  out.push(S(k.slabOf(plaque, 0, 0.9, P, 3), { tone: "lo", crease: "none" }));
  out.push(L(k.planOutline(k.insetPlan(plaque, 1.8), 0.9, P, 2), { tone: "faint" }));
  out.push(L(k.lineOnTop([plaque.x + 5, plaque.y + 5.5], [plaque.x + 34, plaque.y + 5.5], 0.9, P), { tone: "lo", free: true }));
  out.push(L(k.lineOnTop([plaque.x + 5, plaque.y + 9], [plaque.x + 26, plaque.y + 9], 0.9, P), { tone: "lo", free: true }));
  out.push(L(k.lineOnTop([plaque.x + 5, plaque.y + 12.5], [plaque.x + 38, plaque.y + 12.5], 0.9, P), { tone: "lo", free: true }));
  out.push(D([at([plaque.x + 2.5, plaque.y + 9, 0.9]), at([plaque.x + plaque.w - 2.5, plaque.y + 9, 0.9])], { size: 0.4 }));
  return out.join("");
}

function cabinetShellBack() {
  const out = [];
  // Plinth base under cabinet
  out.push(S(k.slabOf(k.insetPlan(CAB, -4), 0, DRAWER_Z0, P, 5, 0.7), { tone: "lo" }));
  // Rear wall & left side panel of the 7-drawer rack cabinet (open at front +Y so drawers slide cleanly out!)
  out.push(S(k.slabOf({ x: CAB.x - 4, y: CAB.y - 4, w: CAB.w + 8, d: 8, r: 2 }, DRAWER_Z0, CAB_TOP - DRAWER_Z0, P, 3, 0.5), { tone: "mid" }));
  out.push(S(k.slabOf({ x: CAB.x - 4, y: CAB.y - 2, w: 7, d: CAB.d + 4, r: 2 }, DRAWER_Z0, CAB_TOP - DRAWER_Z0, P, 3, 0.5), { tone: "mid" }));
  // Guide post rail on the far left for the Provider Lock Bar
  const postX = CAB.x - 19, postY = CAB.y + CAB.d - 8;
  out.push(S(k.cylinder(postX, postY, 6, 0, 5, P, 24), { tone: "mid" }));
  out.push(S(k.cylinder(postX, postY, 3, 5, CAB_TOP - 2, P, 24), { tone: "mid", crease: "none" }));
  out.push(S(k.cylinder(postX, postY, 4.2, CAB_TOP + 3, 3, P, 24), { tone: "mid" }));
  return out.join("");
}

function oneDrawer(i) {
  const z = DRAWER_Z0 + i * (DRAWER_H + DRAWER_GAP);
  const dPlan = { x: CAB.x + 4, y: CAB.y + 5, w: CAB.w - 11, d: CAB.d - 8, r: 2 };
  const out = [];
  // Main machined drawer body
  out.push(S(k.slabOf(dPlan, z, DRAWER_H - 1.5, P, 4, 0.6), { tone: "hi", className: "drawer-box" }));
  // Recessed inner compartment tray on top of drawer (visible when pulled open!)
  const inner = k.insetPlan(dPlan, 4.5);
  out.push(L(k.planOutline(inner, z + DRAWER_H - 1.5, P, 3), { tone: "faint" }));
  // Small internal hardware blocks inside each drawer (unique detail per layer!)
  if (i <= 2) {
    // Hardware layers: twin drive/rack modules
    out.push(S(k.slabOf({ x: dPlan.x + 12, y: dPlan.y + 20, w: 36, d: 24, r: 1.5 }, z + DRAWER_H - 1.5, 2.2, P, 2), { tone: "mid" }));
    out.push(S(k.slabOf({ x: dPlan.x + 58, y: dPlan.y + 20, w: 36, d: 24, r: 1.5 }, z + DRAWER_H - 1.5, 2.2, P, 2), { tone: "mid" }));
  } else {
    // Software layers: modular code/data cartridges
    for (let c = 0; c < 3; c++) {
      out.push(S(k.slabOf({ x: dPlan.x + 12 + c * 30, y: dPlan.y + 22, w: 22, d: 22, r: 1.5 }, z + DRAWER_H - 1.5, 2.2, P, 2), { tone: "mid" }));
    }
  }
  // Front drawer faceplate + machined handle bar + twin rivets
  const frontY = dPlan.y + dPlan.d;
  out.push(S(k.slabOf({ x: dPlan.x + 30, y: frontY - 0.5, w: 4.5, d: 5.5, r: 1 }, z + 4.5, 4.5, P, 2), { tone: "mid", crease: "none" }));
  out.push(S(k.slabOf({ x: dPlan.x + dPlan.w - 34.5, y: frontY - 0.5, w: 4.5, d: 5.5, r: 1 }, z + 4.5, 4.5, P, 2), { tone: "mid", crease: "none" }));
  out.push(S(k.slabOf({ x: dPlan.x + 28, y: frontY + 4, w: dPlan.w - 56, d: 3.6, r: 1.2 }, z + 4.5, 4.5, P, 3, 0.4), { tone: "hi", className: "drawer-pull" }));
  // Engraved layer number on top-front lip
  out.push(k.faceTextSvg(k.topMatrix([dPlan.x + dPlan.w / 2, frontY - 5], z + DRAWER_H - 1.5, P, "x"), LAYERS[i].name.toUpperCase(), { size: 3.1, tone: "mid", anchor: "middle" }));
  return `<g data-drawer="${i}" class="drawer-grp">${out.join("")}</g>`;
}

function cabinetShellFrontAndLock() {
  const out = [];
  // Right structural cabinet cheek wall (drawn after drawers so drawers nest cleanly inside!)
  const rWall = { x: CAB.x + CAB.w - 3, y: CAB.y - 2, w: 7, d: CAB.d + 4, r: 2 };
  const rSeam = k.sideSeam(rWall, 74, P, 3);
  out.push(S(k.slabOf(rWall, DRAWER_Z0, CAB_TOP - DRAWER_Z0, P, 3, 0.5), { tone: "mid", inner: L(rSeam, { tone: "faint" }) }));
  // Cabinet top crown lid with cooling perforation grid + corner screws
  const lid = { x: CAB.x - 5, y: CAB.y - 5, w: CAB.w + 10, d: CAB.d + 10, r: 4 };
  out.push(S(k.slabOf(lid, CAB_TOP, 7, P, 5, 0.8), { tone: "mid" }));
  out.push(L(k.planOutline(k.insetPlan(lid, 5), CAB_TOP + 7, P, 4), { tone: "faint" }));
  out.push(D(k.dotGrid(CAB.x + 14, CAB.y + 10, 9, 5, 11, CAB_TOP + 7, P), { size: 0.5, tone: "lo" }));
  const lidScrews = k.corners(lid, 8);
  out.push(D(lidScrews.map(([x, y]) => at([x, y, CAB_TOP + 7])), { size: 0.5 }));

  // Sliding Provider Lock Collar on the left post (moves vertically to mark the provider-managed boundary!)
  const postX = CAB.x - 19, postY = CAB.y + CAB.d - 8;
  const collar = [
    S(k.slabOf({ x: postX - 7, y: postY - 7, w: 14, d: 14, r: 2.5 }, 0, 10, P, 3, 0.5), { tone: "hi", lit: true }),
    // Pointer arm reaching cleanly to the cabinet's front edge
    S(k.slabOf({ x: postX + 6, y: postY - 2.5, w: 15, d: 5, r: 1.2 }, 2.5, 5, P, 3, 0.3), { tone: "hi", lit: true }),
    // Knurled thumb screw locking the collar onto the post
    S(k.cylinder(postX - 9, postY, 3, 2, 6, P, 18), { tone: "mid" }),
  ].join("");
  out.push(`<g data-part="lock-collar" transform="${k.translateAlong(P, [0, 0, DRAWER_Z0])}">${collar}</g>`);
  return out.join("");
}

function controlDial() {
  const out = [];
  const [x, y] = DIAL;
  // Machined control gauge pedestal on the right deck
  out.push(S(k.cylinder(x, y, DIAL_R + 3, 0, 2.5, P, 56), { tone: "lo" }));
  out.push(S(k.cylinder(x, y, DIAL_R, DIAL_Z + 2.5, DIAL_H, P, 64, 0.8), { tone: "hi", crease: "lo" }));
  out.push(L(k.knurl(x, y, DIAL_R, DIAL_Z + DIAL_H - 0.5, DIAL_Z + DIAL_H + 2.5, 76, P, 0.3), { tone: "lo" }));
  out.push(L(k.sideArc(x, y, DIAL_R, DIAL_Z + DIAL_H - 0.5, P, 36), { tone: "faint" }));
  const topZ = DIAL_Z + DIAL_H + 2.5;
  out.push(L(k.ring(x, y, DIAL_R - 2.2, topZ, P, 64), { tone: "lo" }));
  const ticks = k.radialTicks(x, y, DIAL_R - 3, 40, 5, topZ, [1.3, 2.8], P);
  out.push(L(ticks.minor, { tone: "lo" }), L(ticks.major, { tone: "mid" }));
  out.push(L(k.ring(x, y, 1.8, topZ, P, 16), { tone: "mid" }));
  out.push(k.faceTextSvg(k.topMatrix([x, y + 9], topZ, P, "x"), "CTRL %", { size: 2.5, tone: "lo", anchor: "middle" }));
  out.push(`<path data-part="ctrl-needle" class="iso-line" data-tone="lit" data-free="start" d="${k.lineOnTop([x, y], [x, y - (DIAL_R - 4)], topZ + 0.2, P)}" style="stroke-width:1.25"/>`);

  // Small 4-position detent switch beside the dial
  const sw = { x: x - 18, y: y - 48, w: 36, d: 22, r: 2.5 };
  out.push(S(k.slabOf(sw, 0, 5, P, 4, 0.5), { tone: "mid" }));
  out.push(L(k.planOutline(k.insetPlan(sw, 2.5), 5, P, 3), { tone: "faint" }));
  for (let i = 0; i < 4; i++) {
    out.push(S(k.cylinder(sw.x + 6.5 + i * 7.6, sw.y + 11, 2.4, 5, 3, P, 16), { tone: i === 0 ? "hi" : "lo" }));
  }
  return out.join("");
}

const drawers = [];
for (let i = 0; i < DRAWER_COUNT; i++) drawers.push(oneDrawer(i));

const svg = k.figureSvg({
  width: WIDTH,
  height: HEIGHT,
  label:
    "Interactive 7-drawer cloud server stack cabinet comparing On-Premises, IaaS, PaaS and SaaS. Drawers you manage slide open toward the viewer while provider-managed layers retract behind the sliding lock bar; the right-hand dial measures how much control you keep.",
  body: [
    basePlate(),
    cabinetShellBack(),
    ...drawers,
    cabinetShellFrontAndLock(),
    controlDial(),
  ],
});

const EXTRA_CSS = `
  body { background: var(--anatomy-bg, #f4f1ea); }
  .iso-top-nav { max-width: 720px; margin: 14px auto 0; padding: 0 18px; display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 8px; font: 500 13px/1.4 ui-monospace, SFMono-Regular, Menlo, monospace; }
  .iso-top-nav .nav-links { display: flex; gap: 8px; flex-wrap: wrap; }
  .iso-top-nav a, .iso-top-nav button { color: inherit; background: transparent; border: 1.5px solid currentColor; border-radius: 8px; padding: 5px 11px; text-decoration: none; cursor: pointer; font: inherit; opacity: .82; }
  .iso-top-nav a:hover, .iso-top-nav button:hover { opacity: 1; }
  .iso { max-width: 720px !important; }
  .mode-bar { display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); gap: 6px; margin: 12px 0 8px; }
  .mode-btn { font: 600 12px/1.3 ui-monospace, SFMono-Regular, Menlo, monospace; padding: 8px 6px; border-radius: 7px; border: 1px solid var(--anatomy-lo); background: var(--anatomy-paper); color: var(--anatomy-mid); cursor: pointer; text-align: center; }
  .mode-btn:hover { color: var(--anatomy-hi); border-color: var(--anatomy-mid); }
  .mode-btn[aria-pressed="true"] { border-color: var(--anatomy-lit); color: var(--anatomy-lit); background: var(--anatomy-face); font-weight: 700; }
  .info-grid { display: grid; grid-template-columns: 1.35fr 1fr; gap: 8px; margin: 6px 0 4px; }
  @media (max-width: 600px) { .info-grid { grid-template-columns: 1fr; } .mode-bar { grid-template-columns: repeat(2, 1fr); } }
  .info-card { padding: 10px 12px; border-radius: 8px; border: 1px solid var(--anatomy-faint); background: var(--anatomy-face); font: 400 13px/1.5 system-ui, -apple-system, sans-serif; color: var(--anatomy-hi); }
  .info-card b { font-family: ui-monospace, SFMono-Regular, Menlo, monospace; font-size: 12px; }
  .info-card .ex { display: block; margin-top: 4px; font-size: 12px; color: var(--anatomy-mid); }
  .layer-list { list-style: none; margin: 0; padding: 0; display: grid; gap: 3px; font: 500 11.5px/1.35 ui-monospace, SFMono-Regular, Menlo, monospace; }
  .layer-list li { display: flex; justify-content: space-between; gap: 6px; padding: 2px 7px; border-radius: 4px; }
  .layer-list li[data-owner="you"] { background: color-mix(in srgb, #2e7d32 16%, transparent); color: var(--anatomy-hi); }
  .layer-list li[data-owner="provider"] { background: color-mix(in srgb, #1565c0 14%, transparent); color: var(--anatomy-mid); }
  .iso .drawer-grp[data-owner="you"] .drawer-box .iso-top { fill: color-mix(in srgb, #2e7d32 22%, var(--anatomy-top)); }
  .iso .drawer-grp[data-owner="you"] .drawer-box .iso-edge { stroke: var(--anatomy-lit); stroke-width: 0.9; }
  .iso .drawer-grp[data-owner="provider"] .drawer-box .iso-top { fill: color-mix(in srgb, #1565c0 16%, var(--anatomy-top)); }
`;

const live = `
const P = ${JSON.stringify(P)};
const MODELS = ${JSON.stringify(MODELS)};
const LAYERS = ${JSON.stringify(LAYERS)};
const DIAL = ${JSON.stringify(DIAL)};
const DIAL_R = ${DIAL_R}, DIAL_TOP = ${DIAL_Z + DIAL_H + 2.5};
const DRAWER_Z0 = ${DRAWER_Z0}, DRAWER_STEP = ${DRAWER_H + DRAWER_GAP};

const root = document.querySelector(".iso");
const stageEl = document.querySelector(".iso-stage");
const svg = stageEl.querySelector("svg");
const drawers = LAYERS.map((l) => svg.querySelector('[data-drawer="' + l.id + '"]'));
const collar = svg.querySelector('[data-part="lock-collar"]');
const needle = svg.querySelector('[data-part="ctrl-needle"]');
const readout = document.querySelector("[data-readout]");
const summaryEl = document.getElementById("modelSummary");
const listEl = document.getElementById("layerList");
const btns = [...document.querySelectorAll(".mode-btn")];
const still = matchMedia("(prefers-reduced-motion: reduce)");

let activeIdx = 1; // start on IaaS so both open & locked drawers are immediately visible!
const openState = LAYERS.map(() => 0);
let collarZ = DRAWER_Z0 + 4 * DRAWER_STEP;
let ctrlVal = 43;
let frame = 0, last = 0, clock = 0, touring = false, visible = true;

function drawNeedle(pct) {
  const angle = -2.15 + (pct / 100) * 4.3;
  const [x, y] = DIAL;
  needle.setAttribute("d", lineOnTop(
    [x - Math.sin(angle) * 3, y + Math.cos(angle) * 3],
    [x + Math.sin(angle) * (DIAL_R - 4), y - Math.cos(angle) * (DIAL_R - 4)],
    DIAL_TOP + 0.2,
    P,
  ));
}

function updateCopy() {
  const m = MODELS[activeIdx];
  const youCount = 7 - m.providerCount;
  btns.forEach((b, i) => b.setAttribute("aria-pressed", String(i === activeIdx)));
  const rText = m.label.slice(4) + " · You: " + youCount + "/7 · Provider: " + m.providerCount + "/7 · Control " + m.control + "%";
  if (readout.textContent !== rText) readout.textContent = rText;
  summaryEl.innerHTML = "<b>" + m.label + " (" + m.audience + ")</b><br>" + m.summary + '<span class="ex">Examples: ' + m.examples + "</span>";
  listEl.innerHTML = [...LAYERS].reverse().map((l) => {
    const owner = l.id < m.providerCount ? "provider" : "you";
    return '<li data-owner="' + owner + '"><span>' + l.name + "</span><span>" + (owner === "you" ? "YOU" : "PROVIDER") + "</span></li>";
  }).join("");
  drawers.forEach((g, i) => g.setAttribute("data-owner", i < m.providerCount ? "provider" : "you"));
  stageEl.setAttribute("aria-valuenow", String(activeIdx + 1));
  stageEl.setAttribute("aria-valuetext", rText);
}

function tick(now) {
  const dt = last ? Math.min((now - last) / 1000, 1 / 24) : 1 / 60;
  last = now;
  const calm = still.matches;
  const m = MODELS[activeIdx];
  const wantCollar = DRAWER_Z0 + Math.min(6.3, m.providerCount) * DRAWER_STEP - 4;
  let moving = false;
  const kEase = calm ? 1 : 1 - Math.exp(-dt / 0.22);
  LAYERS.forEach((_, i) => {
    const want = i < m.providerCount ? 0 : 28;
    openState[i] += (want - openState[i]) * kEase;
    if (Math.abs(want - openState[i]) < 0.08) openState[i] = want; else moving = true;
    drawers[i].setAttribute("transform", translateAlong(P, [0, openState[i], 0]));
  });
  collarZ += (wantCollar - collarZ) * kEase;
  if (Math.abs(wantCollar - collarZ) < 0.08) collarZ = wantCollar; else moving = true;
  collar.setAttribute("transform", translateAlong(P, [0, 0, collarZ]));

  ctrlVal += (m.control - ctrlVal) * kEase;
  if (Math.abs(m.control - ctrlVal) < 0.1) ctrlVal = m.control; else moving = true;
  drawNeedle(ctrlVal);

  frame = visible && moving ? requestAnimationFrame(tick) : 0;
}

const run = () => { if (!frame && visible) { last = 0; frame = requestAnimationFrame(tick); } };
const pick = (i) => { activeIdx = Math.max(0, Math.min(3, i)); updateCopy(); run(); };

btns.forEach((b, i) => b.addEventListener("click", () => pick(i)));
stageEl.addEventListener("keydown", (e) => {
  if (e.key === "ArrowRight" || e.key === "ArrowDown") { e.preventDefault(); pick((activeIdx + 1) % 4); }
  else if (e.key === "ArrowLeft" || e.key === "ArrowUp") { e.preventDefault(); pick((activeIdx + 3) % 4); }
  else if (e.key >= "1" && e.key <= "4") { e.preventDefault(); pick(Number(e.key) - 1); }
});
document.getElementById("themeToggle").addEventListener("click", () => {
  const next = root.dataset.theme === "light" ? "dark" : "light";
  root.dataset.theme = next;
  document.documentElement.style.colorScheme = next;
  document.body.style.background = next === "light" ? "#f4f1ea" : "#111210";
  document.body.style.color = next === "light" ? "#1e1b17" : "#eceae4";
});
new IntersectionObserver((es) => { visible = es[es.length - 1].isIntersecting; if (visible) run(); }, { rootMargin: "120px 0px" }).observe(stageEl);
updateCopy();
// Snap initial pose on load
LAYERS.forEach((_, i) => { openState[i] = i < MODELS[activeIdx].providerCount ? 0 : 28; drawers[i].setAttribute("transform", translateAlong(P, [0, openState[i], 0])); });
collar.setAttribute("transform", translateAlong(P, [0, 0, DRAWER_Z0 + MODELS[activeIdx].providerCount * DRAWER_STEP - 4]));
drawNeedle(MODELS[activeIdx].control);
`;

const controlsHtml = `
<div class="mode-bar" role="group" aria-label="Cloud service models">${MODELS.map(
  (m, i) => `<button type="button" class="mode-btn" aria-pressed="${i === 1}">${m.label}</button>`,
).join("")}</div>
<div class="info-grid">
  <div class="info-card" id="modelSummary"></div>
  <div class="info-card"><ul class="layer-list" id="layerList"></ul></div>
</div>`;

const plate = k.plateHtml({
  fig: "Fig 1",
  title: "Cloud service models — IaaS, PaaS, SaaS",
  hint: "Click 1–4 or use arrow keys",
  readout: "IaaS · You: 3/7 · Provider: 4/7 · Control 43%",
  keys: [
    { mark: "green", label: "Open drawers — layers YOU manage" },
    { mark: "blue", label: "Closed drawers — layers the CLOUD PROVIDER manages" },
    { mark: "lit", label: "Responsibility lock bar & control percentage dial" },
  ],
  caption:
    "The more layers the cloud provider manages behind the lock bar, the less maintenance you do — and the less low-level control you keep. Switch between On-Premises, IaaS (IT admins), PaaS (developers), and SaaS (end users).",
  body: `<div class="iso-stage" tabindex="0" role="slider" aria-label="Cloud service model selector: On-Premises, IaaS, PaaS, SaaS" aria-valuemin="1" aria-valuemax="4" aria-valuenow="2">${svg}</div>${controlsHtml}`,
});

const topNav = `<nav class="iso-top-nav"><div class="nav-links"><a href="./#/cloud/services">Back to 3D service models</a><a href="./#/t/cloud">Back to Cloud</a></div><button type="button" id="themeToggle">Switch light / dark</button></nav>`;

const html = k
  .pageHtml({
    title: "Cloud Service Models (IaaS, PaaS, SaaS)",
    theme: "light",
    width: 720,
    body: topNav + plate,
    script: kitScript() + live,
  })
  .replace("</style>", `${EXTRA_CSS}\n</style>`);

mkdirSync(OUT_DIR, { recursive: true });
mkdirSync(SHOTS_DIR, { recursive: true });
const outFile = join(OUT_DIR, "week1-cloud-services.html");
writeFileSync(outFile, html, "utf8");
console.log("wrote", outFile);
