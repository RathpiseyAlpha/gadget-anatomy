// Week 1 Cloud Computing — Interactive Isometric Deployment & Failure Lab
// (Private vs. Public vs. Hybrid — Mina's Phone Shop, Cut Internet, & Broken Laptop)
// built with the Anatomy skill kit.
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
const HEIGHT = 420;

const PLATE = { x: -168, y: -64, w: 336, d: 128, r: 8 };
const PLATE_H = 12;
const FOOT_H = 5;

const P = k.fitProjection(
  [
    ...k.boxCorners(PLATE, -PLATE_H - FOOT_H, 0),
    [-162, -62, 118],
    [162, 62, 118],
    [162, -62, 0],
    [-162, 62, 0],
  ],
  WIDTH,
  HEIGHT,
  { pad: 24, azimuth: 44, elevation: 28 },
);

const at = (p) => k.iso(p, P);
const S = (paths, style) => k.solidSvg(paths, style);
const L = (d, style) => k.lineSvg(d, style);
const D = (points, style) => k.dotsSvg(points, style);
const byDepth = (pts) => [...pts].sort((a, b) => k.depthOf([a[0], a[1], 0], P) - k.depthOf([b[0], b[1], 0], P));

const MODES = [
  {
    id: "private",
    label: "1 · Private Cloud",
    caseName: "Hospital patient records",
    desc: "Dedicated servers owned and managed by one organisation alone. Maximum privacy and control, and works on the local LAN even if the Internet drops — but costly to buy and maintain.",
  },
  {
    id: "public",
    label: "2 · Public Cloud",
    caseName: "Google Photos / Gmail / Drive",
    desc: "Shared datacenter servers run by a cloud provider over the Internet. Your laptop and phone both reach the same files anywhere — so a broken laptop does not lose your work, though you need Internet access.",
  },
  {
    id: "hybrid",
    label: "3 · Hybrid Cloud",
    caseName: "Local retail shop",
    desc: "Combines both models: the shop keeps private customer records on its own locked server while hosting the public shop catalogue on the public cloud so anyone can browse it online.",
  },
];

function basePlate() {
  const out = [`<path class="iso-halo" d="${k.haloOf(PLATE, -PLATE_H - FOOT_H, PLATE_H, P)}"/>`];
  for (const [x, y] of byDepth(k.corners(PLATE, 22))) {
    out.push(S(k.cylinder(x, y, 7.5, -PLATE_H - FOOT_H, 1.8, P, 28), { tone: "lo" }));
    out.push(S(k.cylinder(x, y, 5.6, -PLATE_H - FOOT_H + 1.8, FOOT_H - 1.8, P, 28), { tone: "mid" }));
  }
  const seam = k.sideSeam(PLATE, -6, P, 8);
  out.push(S(k.slabOf(PLATE, -PLATE_H, PLATE_H, P, 8, 1.4), { tone: "mid", inner: L(seam, { tone: "faint" }) }));
  out.push(L(k.planOutline(k.insetPlan(PLATE, 4.5), 0, P, 6), { tone: "faint" }));
  const screws = k.corners(PLATE, 10);
  out.push(L(screws.map(([x, y]) => k.ring(x, y, 2.2, 0, P, 16)).join(""), { tone: "lo" }));
  out.push(D(screws.map(([x, y]) => at([x, y, 0])), { size: 0.5 }));

  // Zone bay floor plates (Local Desk, Private Vault, Public Datacenter)
  out.push(S(k.slabOf({ x: -152, y: 2, w: 124, d: 52, r: 4 }, 0, 1.8, P, 4), { tone: "lo" }));
  out.push(S(k.slabOf({ x: -152, y: -54, w: 112, d: 46, r: 4 }, 0, 1.8, P, 4), { tone: "lo", className: "zone-priv" }));
  out.push(S(k.slabOf({ x: 46, y: -54, w: 110, d: 108, r: 4 }, 0, 1.8, P, 4), { tone: "lo", className: "zone-pub" }));
  return out.join("");
}

function privateVault() {
  const out = [];
  // Locked dedicated server rack (back-left)
  const rack = { x: -134, y: -46, w: 56, d: 34, r: 3 };
  out.push(`<g data-part="private-vault" class="station">`);
  out.push(S(k.slabOf(rack, 1.8, 72, P, 4, 0.7), { tone: "mid", className: "vault-body" }));
  // Four recessed server blades visible on the front face via sideSeam lines
  for (let i = 1; i <= 3; i++) {
    out.push(L(k.sideSeam(rack, 1.8 + i * 17, P, 4), { tone: "faint" }));
  }
  // Security top cap & physical padlock shackle + key cylinder
  out.push(S(k.slabOf(k.insetPlan(rack, 2), 73.8, 5, P, 4, 0.5), { tone: "hi" }));
  out.push(D(k.dotGrid(rack.x + 10, rack.y + 8, 5, 3, 9, 78.8, P), { size: 0.45, tone: "lo" }));
  // Padlock block mounted on the front face
  out.push(S(k.slabOf({ x: rack.x + 20, y: rack.y + rack.d - 1, w: 14, d: 5, r: 1.5 }, 32, 14, P, 3, 0.4), { tone: "hi", className: "vault-lock" }));
  // Wall-mounted local LAN switch box beside the vault
  out.push(S(k.slabOf({ x: -68, y: -38, w: 22, d: 18, r: 2 }, 1.8, 12, P, 3, 0.4), { tone: "mid" }));
  out.push(D([at([-63, -29, 13.8]), at([-57, -29, 13.8]), at([-51, -29, 13.8])], { size: 0.5, tone: "hi" }));
  out.push(k.faceTextSvg(k.topMatrix([rack.x + 28, rack.y + 17], 78.8, P, "x"), "PRIVATE", { size: 3.8, tone: "mid", anchor: "middle" }));
  out.push(`</g>`);
  return out.join("");
}

function internetGate() {
  const out = [];
  // Central insulating switch base bridging between local network (x=-26) and public cloud (x=+46)
  const base = { x: -16, y: -14, w: 46, d: 34, r: 3 };
  out.push(S(k.slabOf(base, 0, 8, P, 4, 0.6), { tone: "mid" }));
  out.push(L(k.planOutline(k.insetPlan(base, 3), 8, P, 3), { tone: "faint" }));
  // Two brass terminal posts on left & right of knife switch
  out.push(S(k.cylinder(-6, 3, 4.5, 8, 10, P, 20), { tone: "hi" }));
  out.push(S(k.cylinder(20, 3, 4.5, 8, 10, P, 20), { tone: "hi" }));
  // Live knife-switch blade (rebuilt in JS to flip closed horizontally or swing open 62°!)
  out.push(`<g data-part="net-blade"></g>`);
  out.push(k.faceTextSvg(k.topMatrix([7, 13], 8, P, "x"), "INTERNET", { size: 3.0, tone: "lo", anchor: "middle" }));
  return out.join("");
}

function publicDatacenter() {
  const out = [];
  out.push(`<g data-part="public-cloud" class="station">`);
  // Twin multi-tenant cloud datacenter towers standing on the right pad
  const towers = [
    { x: 60, y: -44, w: 38, d: 40, h: 86 },
    { x: 106, y: -44, w: 38, d: 40, h: 102 },
    { x: 82, y: 8, w: 52, d: 34, h: 68 },
  ];
  for (const t of towers) {
    const plan = { x: t.x, y: t.y, w: t.w, d: t.d, r: 3 };
    out.push(S(k.slabOf(plan, 1.8, t.h, P, 4, 0.7), { tone: "mid", className: "cloud-rack" }));
    for (let z = 22; z < t.h - 10; z += 18) {
      out.push(L(k.sideSeam(plan, 1.8 + z, P, 4), { tone: "faint" }));
    }
    // Rooftop chiller fan ring
    const cx = t.x + t.w / 2, cy = t.y + t.d / 2;
    out.push(S(k.cylinder(cx, cy, 9, 1.8 + t.h, 5, P, 28, 0.4), { tone: "hi" }));
    out.push(L(k.ring(cx, cy, 6.2, 6.8 + t.h, P, 24), { tone: "lo" }));
  }
  out.push(k.faceTextSvg(k.topMatrix([108, 25], 69.8, P, "x"), "CLOUD", { size: 3.8, tone: "mid", anchor: "middle" }));
  out.push(`</g>`);
  return out.join("");
}

function userDesk() {
  const out = [];
  // Laptop on stand (front-left)
  out.push(`<g data-part="laptop" class="station">`);
  const lap = { x: -138, y: 12, w: 48, d: 34, r: 2.5 };
  out.push(S(k.slabOf(lap, 1.8, 5, P, 3, 0.5), { tone: "hi", className: "lap-base" }));
  out.push(D(k.dotGrid(lap.x + 8, lap.y + 12, 8, 3, 4.6, 6.8, P), { size: 0.4, tone: "lo" }));
  // Upright laptop lid
  out.push(S(k.slabOf({ x: lap.x, y: lap.y, w: lap.w, d: 5, r: 1.5 }, 6.8, 34, P, 3, 0.5), { tone: "hi", className: "lap-lid" }));
  // Screen status indicator & crack overlay (shown only when Break Laptop is active!)
  out.push(`<g data-part="lap-crack" opacity="0">${L(k.segment([lap.x + 12, lap.y + 5.2, 34], [lap.x + 36, lap.y + 5.2, 12], P), { tone: "red", free: true })}${L(k.segment([lap.x + 36, lap.y + 5.2, 34], [lap.x + 12, lap.y + 5.2, 12], P), { tone: "red", free: true })}</g>`);
  out.push(`</g>`);

  // Smartphone on charging pad beside the laptop (proves cloud files survive broken laptop!)
  out.push(`<g data-part="phone" class="station">`);
  const pad = { x: -74, y: 18, w: 30, d: 24, r: 3 };
  out.push(S(k.slabOf(pad, 1.8, 3, P, 3, 0.4), { tone: "mid" }));
  const ph = { x: -68, y: 21, w: 18, d: 10, r: 2 };
  out.push(S(k.slabOf(ph, 4.8, 22, P, 3, 0.4), { tone: "hi", className: "phone-body" }));
  out.push(L(k.planOutline(k.insetPlan(ph, 2), 26.8, P, 2), { tone: "faint" }));
  out.push(`</g>`);
  return out.join("");
}

function conduits() {
  // Static floor conduit grooves + animated data packet wires rebuilt/toggled cleanly
  const out = [];
  // Local LAN: Laptop (-114, 12) -> Private Switch (-57, -20) -> Private Vault (-78, -29)
  const privPts = [[-114, 12, 2.4], [-114, -12, 2.4], [-57, -12, 2.4], [-57, -20, 2.4]];
  const privPath = privPts.slice(1).map((q, i) => k.segment(privPts[i], q, P)).join("");
  out.push(`<g data-part="link-private" class="link-priv">${L(privPath, { tone: "lo" })}<path class="flow-line" d="${privPath}"/></g>`);

  // Desk -> Internet Gate (-6, 3)
  const toNetPts = [[-90, 28, 2.4], [-34, 28, 2.4], [-34, 3, 2.4], [-10, 3, 2.4]];
  const toNetPath = toNetPts.slice(1).map((q, i) => k.segment(toNetPts[i], q, P)).join("");
  // Phone (-59, 26) -> branch into Desk-to-Internet line at (-34, 28)
  const phNetPath = k.segment([-59, 26, 2.4], [-34, 26, 2.4], P) + k.segment([-34, 26, 2.4], [-34, 28, 2.4], P);
  // Internet Gate (24, 3) -> Public Cloud Datacenter (60, 3) & (82, 25)
  const pubPts = [[24, 3, 2.4], [52, 3, 2.4], [52, -20, 2.4], [60, -20, 2.4]];
  const pubPath = pubPts.slice(1).map((q, i) => k.segment(pubPts[i], q, P)).join("") + k.segment([52, 3, 2.4], [52, 25, 2.4], P) + k.segment([52, 25, 2.4], [82, 25, 2.4], P);
  out.push(`<g data-part="link-public-left" class="link-pub">${L(toNetPath, { tone: "lo" })}<path class="flow-line" d="${toNetPath}"/></g>`);
  out.push(`<g data-part="link-phone" class="link-pub">${L(phNetPath, { tone: "lo" })}<path class="flow-line" d="${phNetPath}"/></g>`);
  out.push(`<g data-part="link-public-right" class="link-pub">${L(pubPath, { tone: "lo" })}<path class="flow-line" d="${pubPath}"/></g>`);

  // Hybrid bridge: Private Switch (-46, -29) -> Internet Gate (-6, 3)
  const hybPts = [[-46, -29, 2.4], [-22, -29, 2.4], [-22, 3, 2.4], [-10, 3, 2.4]];
  const hybPath = hybPts.slice(1).map((q, i) => k.segment(hybPts[i], q, P)).join("");
  out.push(`<g data-part="link-hybrid" class="link-hyb">${L(hybPath, { tone: "lo" })}<path class="flow-line" d="${hybPath}"/></g>`);
  return out.join("");
}

const svg = k.figureSvg({
  width: WIDTH,
  height: HEIGHT,
  label:
    "Interactive isometric lab comparing Private, Public and Hybrid cloud deployment models, with live Cut Internet and Break Laptop fault switches showing cloud dependence on Internet access and how cloud storage protects files when a device breaks.",
  body: [
    basePlate(),
    conduits(),
    privateVault(),
    internetGate(),
    publicDatacenter(),
    userDesk(),
  ],
});

const EXTRA_CSS = `
  body { background: var(--anatomy-bg, #f4f1ea); }
  .iso-top-nav { max-width: 720px; margin: 14px auto 0; padding: 0 18px; display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 8px; font: 500 13px/1.4 ui-monospace, SFMono-Regular, Menlo, monospace; }
  .iso-top-nav .nav-links { display: flex; gap: 8px; flex-wrap: wrap; }
  .iso-top-nav a, .iso-top-nav button { color: inherit; background: transparent; border: 1.5px solid currentColor; border-radius: 8px; padding: 5px 11px; text-decoration: none; cursor: pointer; font: inherit; opacity: .82; }
  .iso-top-nav a:hover, .iso-top-nav button:hover { opacity: 1; }
  .iso { max-width: 720px !important; }
  .ctrl-row { display: flex; flex-wrap: wrap; gap: 6px; margin: 12px 0 8px; align-items: center; justify-content: space-between; }
  .ctrl-grp { display: flex; flex-wrap: wrap; gap: 6px; }
  .mode-btn, .fault-btn { font: 600 12px/1.3 ui-monospace, SFMono-Regular, Menlo, monospace; padding: 7px 11px; border-radius: 7px; border: 1px solid var(--anatomy-lo); background: var(--anatomy-paper); color: var(--anatomy-mid); cursor: pointer; }
  .mode-btn[aria-pressed="true"] { border-color: var(--anatomy-lit); color: var(--anatomy-lit); background: var(--anatomy-face); font-weight: 700; }
  .fault-btn[aria-pressed="true"] { border-color: #c62828; color: #c62828; background: color-mix(in srgb, #c62828 12%, var(--anatomy-paper)); font-weight: 700; }
  .iso[data-theme="dark"] .fault-btn[aria-pressed="true"] { border-color: #ff6b6b; color: #ff6b6b; }
  .status-box { margin: 6px 0 4px; padding: 10px 12px; border-radius: 8px; border: 1px solid var(--anatomy-faint); background: var(--anatomy-face); font: 400 13px/1.5 system-ui, -apple-system, sans-serif; color: var(--anatomy-hi); }
  .status-box b { font-family: ui-monospace, SFMono-Regular, Menlo, monospace; font-size: 12px; }
  .status-alert { margin-top: 6px; padding: 6px 9px; border-radius: 6px; font: 600 12px/1.4 ui-monospace, SFMono-Regular, Menlo, monospace; background: color-mix(in srgb, #2e7d32 14%, transparent); color: var(--anatomy-hi); }
  .status-alert[data-warn="1"] { background: color-mix(in srgb, #c62828 14%, transparent); color: #b71c1c; }
  .iso[data-theme="dark"] .status-alert[data-warn="1"] { color: #ff8a80; }

  .iso .zone-priv .iso-top { fill: color-mix(in srgb, #2e7d32 12%, var(--anatomy-top)); }
  .iso .zone-pub .iso-top { fill: color-mix(in srgb, #1565c0 12%, var(--anatomy-top)); }
  .iso .station[data-active="1"] .iso-edge { stroke: var(--anatomy-lit); stroke-width: 1; }
  .iso .station[data-dead="1"] .iso-top, .iso .station[data-dead="1"] .iso-shade { fill: color-mix(in srgb, #c62828 24%, var(--anatomy-top)); }
  .iso .flow-line { fill: none; stroke-width: 2.1; stroke-linecap: round; stroke-dasharray: 5 6; opacity: 0; }
  .iso [data-flow="ok"] .flow-line { stroke: #2e7d32; opacity: 0.95; animation: cloud-flow 1.1s linear infinite; }
  .iso [data-flow="pub"] .flow-line { stroke: #1565c0; opacity: 0.95; animation: cloud-flow 1.1s linear infinite; }
  .iso [data-flow="err"] .flow-line { stroke: #c62828; opacity: 0.75; stroke-dasharray: 2 5; animation: none; }
  .iso[data-theme="dark"] [data-flow="ok"] .flow-line { stroke: #66bb6a; }
  .iso[data-theme="dark"] [data-flow="pub"] .flow-line { stroke: #64b5f6; }
  .iso[data-theme="dark"] [data-flow="err"] .flow-line { stroke: #ff6b6b; }
  @keyframes cloud-flow { to { stroke-dashoffset: -22; } }
  @media (prefers-reduced-motion: reduce) { .iso .flow-line { animation: none !important; } }
`;

const live = `
const P = ${JSON.stringify(P)};
const MODES = ${JSON.stringify(MODES)};

const root = document.querySelector(".iso");
const stageEl = document.querySelector(".iso-stage");
const svg = stageEl.querySelector("svg");
const bladeEl = svg.querySelector('[data-part="net-blade"]');
const privEl = svg.querySelector('[data-part="private-vault"]');
const pubEl = svg.querySelector('[data-part="public-cloud"]');
const lapEl = svg.querySelector('[data-part="laptop"]');
const lapCrack = svg.querySelector('[data-part="lap-crack"]');
const phoneEl = svg.querySelector('[data-part="phone"]');
const lPriv = svg.querySelector('[data-part="link-private"]');
const lPubL = svg.querySelector('[data-part="link-public-left"]');
const lPhone = svg.querySelector('[data-part="link-phone"]');
const lPubR = svg.querySelector('[data-part="link-public-right"]');
const lHyb = svg.querySelector('[data-part="link-hybrid"]');
const readout = document.querySelector("[data-readout]");
const boxEl = document.getElementById("statusBox");
const modeBtns = [...document.querySelectorAll(".mode-btn")];
const btnNet = document.getElementById("btnCutNet");
const btnLap = document.getElementById("btnBreakLap");
const still = matchMedia("(prefers-reduced-motion: reduce)");

let modeIdx = 2; // Start on Hybrid (Mina's Phone Shop) to show both Private & Public working together!
let netCut = false;
let lapBroken = false;
let bladeAngle = 0; // 0 = closed (connected), 1.05 rad = open (Internet cut)
let frame = 0, last = 0;

function drawBlade(ang) {
  // Draw brass knife-switch blade pivoting from left post (-6, 3, 18) toward right post (20, 3, 18)
  const L = 26;
  const x1 = -6 + Math.cos(ang) * L;
  const z1 = 18 + Math.sin(ang) * L;
  const pivot = cylinder(-6, 3, 1.6, 18, 3.0, P, 16);
  const d1 = segment([-6, 1.5, 18], [x1, 1.5, z1], P);
  const d2 = segment([-6, 4.5, 18], [x1, 4.5, z1], P);
  const rivets = dotsSvg([iso([-6, 1.5, 18], P), iso([-6, 4.5, 18], P)], { size: 0.9, tone: "lit" });
  const handle = cylinder(x1, 3, 2.8, z1 - 1.5, 4.5, P, 16);
  const tone = ang > 0.3 ? "red" : "lit";
  bladeEl.innerHTML =
    solidSvg(pivot, { tone: "hi", lit: ang <= 0.3 }) +
    rivets +
    lineSvg(d1 + d2, { tone, className: "blade-bar" }) +
    solidSvg(handle, { tone: "hi", lit: ang <= 0.3 });
}

function updateState() {
  const m = MODES[modeIdx];
  modeBtns.forEach((b, i) => b.setAttribute("aria-pressed", String(i === modeIdx)));
  btnNet.setAttribute("aria-pressed", String(netCut));
  btnLap.setAttribute("aria-pressed", String(lapBroken));

  const usePriv = m.id === "private" || m.id === "hybrid";
  const usePub = m.id === "public" || m.id === "hybrid";
  const pubLive = usePub && !netCut;
  const privLive = usePriv && !lapBroken;

  privEl.setAttribute("data-active", usePriv ? "1" : "0");
  pubEl.setAttribute("data-active", pubLive ? "1" : "0");
  lapEl.setAttribute("data-active", !lapBroken ? "1" : "0");
  lapEl.setAttribute("data-dead", lapBroken ? "1" : "0");
  lapCrack.setAttribute("opacity", lapBroken ? "1" : "0");
  phoneEl.setAttribute("data-active", pubLive ? "1" : "0");

  lPriv.setAttribute("data-flow", privLive ? "ok" : usePriv && lapBroken ? "err" : "");
  lPubL.setAttribute("data-flow", usePub ? (!lapBroken && !netCut ? "pub" : "err") : "");
  lPhone.setAttribute("data-flow", pubLive ? "pub" : usePub && netCut ? "err" : "");
  lPubR.setAttribute("data-flow", pubLive ? "pub" : usePub && netCut ? "err" : "");
  lHyb.setAttribute("data-flow", m.id === "hybrid" ? (netCut ? "err" : "pub") : "");

  let alertMsg = "";
  let warn = false;
  if (netCut && usePub) {
    warn = true;
    alertMsg = m.id === "hybrid"
      ? "INTERNET CUT: Public shop page is unreachable (cloud needs Internet), while private customer records still work locally!"
      : "INTERNET CUT: Cloud files are unreachable offline — a key disadvantage of public cloud storage.";
  } else if (netCut && m.id === "private") {
    alertMsg = "INTERNET CUT: Local private servers keep running normally inside the building because they do not rely on the public Internet.";
  } else if (lapBroken && usePub) {
    alertMsg = "LAPTOP BROKEN: Local desktop files are lost — but your smartphone still opens the saved cloud copy straight from the datacenter!";
  } else if (lapBroken && m.id === "private") {
    warn = true;
    alertMsg = "LAPTOP BROKEN: Local files on the laptop are lost unless they were backed up onto the organisation's server or cloud.";
  } else {
    alertMsg = m.id === "private"
      ? "NORMAL: Dedicated local server active · only authorised staff inside the organisation can reach it."
      : m.id === "public"
      ? "NORMAL: Laptop and phone both sync to the shared public datacenter over the Internet."
      : "NORMAL (Local retail shop): Private customer records stay in the locked server room; the public shop storefront serves everyone via the cloud.";
  }

  const rText = m.label.slice(4) + (netCut ? " · INTERNET CUT" : "") + (lapBroken ? " · LAPTOP BROKEN" : "") + (!netCut && !lapBroken ? " · " + m.caseName : "");
  if (readout.textContent !== rText) readout.textContent = rText;
  boxEl.innerHTML = "<b>" + m.label + " — " + m.caseName + "</b><br>" + m.desc + '<div class="status-alert" data-warn="' + (warn ? "1" : "0") + '">' + alertMsg + "</div>";
  stageEl.setAttribute("aria-valuetext", rText);
  run();
}

function tick(now) {
  const dt = last ? Math.min((now - last) / 1000, 1 / 24) : 1 / 60;
  last = now;
  const want = netCut ? 1.05 : 0;
  const kEase = still.matches ? 1 : 1 - Math.exp(-dt / 0.14);
  bladeAngle += (want - bladeAngle) * kEase;
  const done = Math.abs(want - bladeAngle) < 0.01;
  if (done) bladeAngle = want;
  drawBlade(bladeAngle);
  frame = done ? 0 : requestAnimationFrame(tick);
}

const run = () => { if (!frame) { last = 0; frame = requestAnimationFrame(tick); } };

modeBtns.forEach((b, i) => b.addEventListener("click", () => { modeIdx = i; updateState(); }));
btnNet.addEventListener("click", () => { netCut = !netCut; updateState(); });
btnLap.addEventListener("click", () => { lapBroken = !lapBroken; updateState(); });
stageEl.addEventListener("keydown", (e) => {
  if (e.key >= "1" && e.key <= "3") { e.preventDefault(); modeIdx = Number(e.key) - 1; updateState(); }
  else if (e.key.toLowerCase() === "i") { netCut = !netCut; updateState(); }
  else if (e.key.toLowerCase() === "b") { lapBroken = !lapBroken; updateState(); }
});
document.getElementById("themeToggle").addEventListener("click", () => {
  const next = root.dataset.theme === "light" ? "dark" : "light";
  root.dataset.theme = next;
  document.documentElement.style.colorScheme = next;
  document.body.style.background = next === "light" ? "#f4f1ea" : "#111210";
  document.body.style.color = next === "light" ? "#1e1b17" : "#eceae4";
});

drawBlade(0);
updateState();
`;

const controlsHtml = `
<div class="ctrl-row">
  <div class="ctrl-grp" role="group" aria-label="Cloud deployment models">${MODES.map(
    (m, i) => `<button type="button" class="mode-btn" aria-pressed="${i === 2}">${m.label}</button>`,
  ).join("")}</div>
  <div class="ctrl-grp" role="group" aria-label="Failure simulation breakers">
    <button type="button" class="fault-btn" id="btnCutNet" aria-pressed="false">Cut Internet (I)</button>
    <button type="button" class="fault-btn" id="btnBreakLap" aria-pressed="false">Break Laptop (B)</button>
  </div>
</div>
<div class="status-box" id="statusBox"></div>`;

const plate = k.plateHtml({
  fig: "Fig 2",
  title: "Cloud deployment & failure lab",
  hint: "Switch Private / Public / Hybrid · flip fault breakers",
  readout: "Hybrid Cloud · Local retail shop",
  keys: [
    { mark: "green", label: "Private local LAN & locked on-premise server vault" },
    { mark: "blue", label: "Public cloud traffic through the Internet fibre link" },
    { mark: "red", label: "Broken link or failed device (fault breaker active)" },
  ],
  caption:
    "Compare Private (hospital servers), Public (Google Photos / Drive), and Hybrid (local retail shop). Flip 'Cut Internet' to test offline dependence, or 'Break Laptop' to watch your phone recover saved cloud work.",
  body: `<div class="iso-stage" tabindex="0" role="region" aria-label="Cloud deployment and failure simulator">${svg}</div>${controlsHtml}`,
});

const topNav = `<nav class="iso-top-nav"><div class="nav-links"><a href="./#/cloud/deployment">Back to 3D deployment lab</a><a href="./#/t/cloud">Back to Cloud</a></div><button type="button" id="themeToggle">Switch light / dark</button></nav>`;

const html = k
  .pageHtml({
    title: "Private, Public & Hybrid Cloud Lab",
    theme: "light",
    width: 720,
    body: topNav + plate,
    script: kitScript() + live,
  })
  .replace("</style>", `${EXTRA_CSS}\n</style>`);

mkdirSync(OUT_DIR, { recursive: true });
mkdirSync(SHOTS_DIR, { recursive: true });
const outFile = join(OUT_DIR, "week1-cloud-deployment.html");
writeFileSync(outFile, html, "utf8");
console.log("wrote", outFile);
