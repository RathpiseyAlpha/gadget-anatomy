// Interactive isometric cutaway of a laser printer's 6-stage xerographic drum & fuser cycle,
// built with the Anatomy skill kit (iso-kit, lathe, tube, audit).
import { mkdirSync, writeFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const HERE = dirname(fileURLToPath(import.meta.url));
const SKILL = resolve(HERE, "../../../.agents/skills/anatomy");
const OUT_DIR = resolve(HERE, "../../public");
const SHOTS_DIR = resolve(HERE, "shots");

const k = await import(`file:///${join(SKILL, "kit/iso-kit.mjs").replace(/\\/g, "/")}`);
const G = await import(`file:///${join(SKILL, "kit/lathe.mjs").replace(/\\/g, "/")}`);
const { kitScript } = await import(`file:///${join(SKILL, "scripts/inline-kit.mjs").replace(/\\/g, "/")}`);

const WIDTH = 680;
const HEIGHT = 420;

// World coordinates: X = paper flow left (-155) to right (+155), Y = roller width (-54..+54), Z = height up (0..146).
const PLATE = { x: -164, y: -56, w: 328, d: 112, r: 7 };
const PLATE_H = 12;
const FOOT_H = 5;

// Roller & optical station centres (X, Z)
const PICKUP = { x: -102, z: 24, r: 8.5 };
const DEV = { x: -56, z: 45, r: 8.5 };
const PCR = { x: -35, z: 68, r: 6.2 };
const DRUM = { x: -12, z: 49, r: 21 };
const TRANSFER = { x: -12, z: 18, r: 7.5 };
const WIPER = { x: 14, z: 66 };
const FUSER_HOT = { x: 76, z: 42, r: 12 };
const FUSER_PRESS = { x: 76, z: 17, r: 9.5 };
const LASER_Z = 114;
const DIAL = [132, 34];
const DIAL_R = 13.5;
const DIAL_Z = 0;
const DIAL_H = 7;

const ROLLER_Y0 = -36;
const ROLLER_Y1 = 28;
const ROLLER_YC = (ROLLER_Y0 + ROLLER_Y1) / 2;

const P = k.fitProjection(
  [
    ...k.boxCorners(PLATE, -PLATE_H - FOOT_H, 0),
    [-160, -56, 144],
    [160, 56, 144],
    [-160, 56, 0],
    [160, -56, 0],
  ],
  WIDTH,
  HEIGHT,
  { pad: 24, azimuth: 54, elevation: 27 },
);

const at = (p) => k.iso(p, P);
const S = (paths, style) => k.solidSvg(paths, style);
const L = (d, style) => k.lineSvg(d, style);
const D = (points, style) => k.dotsSvg(points, style);
const byDepth = (pts) => [...pts].sort((a, b) => k.depthOf([a[0], a[1], 0], P) - k.depthOf([b[0], b[1], 0], P));

// Frame for horizontal rollers running along +Y from ROLLER_Y0 to ROLLER_Y1
const rollerFrame = (x, z) => G.frameOf([x, ROLLER_Y0, z], [0, 1, 0], [1, 0, 0], [0, 0, 1]);

/** Draw a turned horizontal roller with machined end caps, axle stubs, and optional helical/axial ribs. */
function hRoller(x, z, r, len, { tone = "mid", lit = false, className = "", ribs = 0, gear = false, stripes = false } = {}) {
  const F = rollerFrame(x, z);
  const out = [];
  const cap = 2.6;
  // Far steel axle stub into rear bulkhead
  out.push(S(G.disc(-10, 0, Math.min(3.2, r * 0.36), F, P, { steps: 20 }), { tone: "lo" }));
  // Main roller drum body with machined end shoulders
  const prof = [
    [0, r * 0.86],
    [cap, r * 0.86],
    [cap, r],
    [len - cap, r],
    [len - cap, r * 0.86],
    [len, r * 0.86],
  ];
  const inner = [];
  if (ribs > 0) {
    const rb = G.ribsOf(F, cap + 1, len - cap - 1, r, ribs, P, { fade: [0.1, 0.52], seams: true });
    inner.push(k.fadedSvg(rb, { tone: "lo" }));
  } else {
    inner.push(L(G.arcOf(F, cap + 2, r, P), { tone: "faint" }));
    inner.push(L(G.arcOf(F, len - cap - 2, r, P), { tone: "faint" }));
  }
  if (stripes) {
    inner.push(L(G.arcOf(F, len * 0.35, r, P), { tone: "faint" }));
    inner.push(L(G.arcOf(F, len * 0.65, r, P), { tone: "faint" }));
  }
  out.push(S(G.solidOf(prof, F, P, { steps: Math.max(36, Math.round(r * 2.6)) }), {
    tone,
    lit,
    className,
    inner: inner.join(""),
  }));
  // Near brass bushing collar + drive gear or axle journal
  if (gear) {
    const gF = G.frameOf([x, ROLLER_Y0 + len, z], [0, 1, 0], [1, 0, 0], [0, 0, 1]);
    const gRibs = G.ribsOf(gF, 0.4, 3.6, r * 0.68, 18, P, { fade: [0.08, 0.45], seams: true });
    out.push(S(G.disc(0, 4, r * 0.68, gF, P, { steps: 32 }), { tone: "mid", inner: k.fadedSvg(gRibs, { tone: "lo" }) }));
    out.push(S(G.disc(4, 9.5, Math.min(3.4, r * 0.34), gF, P, { steps: 20 }), { tone: "lo" }));
  } else {
    out.push(S(G.disc(len, len + 7.5, Math.min(3.2, r * 0.34), F, P, { steps: 20 }), { tone: "lo" }));
  }
  return out.join("");
}

function basePlate() {
  const out = [`<path class="iso-halo" d="${k.haloOf(PLATE, -PLATE_H - FOOT_H, PLATE_H, P)}"/>`];
  for (const [x, y] of byDepth(k.corners(PLATE, 22))) {
    out.push(S(k.cylinder(x, y, 7.5, -PLATE_H - FOOT_H, 1.8, P, 28), { tone: "lo" }));
    out.push(S(k.cylinder(x, y, 5.6, -PLATE_H - FOOT_H + 1.8, FOOT_H - 1.8, P, 28), { tone: "mid" }));
  }
  const seam = k.sideSeam(PLATE, -6, P, 8);
  out.push(S(k.slabOf(PLATE, -PLATE_H, PLATE_H, P, 8, 1.4), { tone: "mid", inner: L(seam, { tone: "faint" }) }));
  out.push(L(k.planOutline(k.insetPlan(PLATE, 4.5), 0, P, 6), { tone: "faint" }));
  const screws = k.corners(PLATE, 9.5);
  out.push(L(screws.map(([x, y]) => k.ring(x, y, 2.2, 0, P, 16)).join(""), { tone: "lo" }));
  out.push(D(screws.map(([x, y]) => at([x, y, 0])), { size: 0.5 }));

  // Front 6-stage calibration ruler strip rooted on its own slab edge
  const strip = { x: -138, y: PLATE.y + PLATE.d - 14, w: 236, d: 7.5, r: 1.2 };
  out.push(S(k.slabOf(strip, 0, 0.8, P, 3), { tone: "lo", crease: "none" }));
  const ticks = k.topTicks(strip.x + 6, strip.x + strip.w - 6, 4.5, 8, strip.y + 0.6, 0.8, [2, 4], P);
  out.push(L(ticks.minor, { tone: "lo" }), L(ticks.major, { tone: "mid" }));
  out.push(D([at([strip.x + 3, strip.y + 3.8, 0.8]), at([strip.x + strip.w - 3, strip.y + 3.8, 0.8])], { size: 0.45 }));

  // Engraved bench specification plate
  const plaque = { x: -146, y: 24, w: 38, d: 14, r: 1.4 };
  out.push(S(k.slabOf(plaque, 0, 0.9, P, 3), { tone: "lo", crease: "none" }));
  out.push(L(k.planOutline(k.insetPlan(plaque, 1.6), 0.9, P, 2), { tone: "faint" }));
  out.push(L(k.lineOnTop([plaque.x + 4, plaque.y + 4.5], [plaque.x + 28, plaque.y + 4.5], 0.9, P), { tone: "lo", free: true }));
  out.push(L(k.lineOnTop([plaque.x + 4, plaque.y + 7.5], [plaque.x + 22, plaque.y + 7.5], 0.9, P), { tone: "lo", free: true }));
  out.push(L(k.lineOnTop([plaque.x + 4, plaque.y + 10.5], [plaque.x + 31, plaque.y + 10.5], 0.9, P), { tone: "lo", free: true }));
  out.push(D([at([plaque.x + 2.2, plaque.y + 7, 0.9]), at([plaque.x + plaque.w - 2.2, plaque.y + 7, 0.9])], { size: 0.4 }));
  return out.join("");
}

function rearBulkhead() {
  const out = [];
  // Rear chassis wall holding all shaft bearings and optical gantry posts
  const wall = { x: -148, y: -50, w: 296, d: 9, r: 2 };
  const wallSeam = k.sideSeam(wall, 62, P, 4);
  out.push(S(k.slabOf(wall, 0, 124, P, 4, 0.9), { tone: "lo", inner: L(wallSeam, { tone: "faint" }) }));
  // Top stiffening rail on rear wall
  out.push(S(k.slabOf({ x: -150, y: -51, w: 300, d: 11, r: 2 }, 124, 5, P, 4, 0.7), { tone: "mid" }));
  out.push(D([-140, -70, 0, 70, 140].map((x) => at([x, -45.5, 129])), { size: 0.45 }));

  // Vertical gantry columns supporting the laser scan deck at left and right of drum bay
  for (const x of [-90, 44]) {
    out.push(S(k.slabOf({ x: x - 4, y: -44, w: 8, d: 8, r: 1.5 }, 0, 114, P, 3, 0.5), { tone: "mid" }));
  }

  // Rear paper feed guide deck & fuser cradle base
  out.push(S(k.slabOf({ x: -152, y: -38, w: 66, d: 68, r: 2.5 }, 0, 14, P, 4, 0.6), { tone: "mid" }));
  // Paper stack inside left input tray
  out.push(S(k.slabOf({ x: -148, y: -33, w: 54, d: 58, r: 1 }, 14, 9, P, 2, 0.3), { tone: "hi", crease: "lo" }));
  // Paper guide rails across the lower bed (between pickup, transfer, and fuser)
  for (const y of [-34, 22]) {
    out.push(S(k.slabOf({ x: -92, y, w: 204, d: 5, r: 1 }, 0, 8, P, 2, 0.3), { tone: "lo" }));
  }
  // Right output catch tray
  out.push(S(k.slabOf({ x: 108, y: -36, w: 46, d: 64, r: 2.5 }, 0, 16, P, 4, 0.6), { tone: "mid" }));
  out.push(S(k.slabOf({ x: 149, y: -34, w: 4, d: 60, r: 1 }, 16, 8, P, 2, 0.3), { tone: "mid" }));
  return out.join("");
}

function lowerPath() {
  const out = [];
  const len = ROLLER_Y1 - ROLLER_Y0;
  // Left pickup & registration rollers (below sheet plane z=26.8)
  out.push(hRoller(PICKUP.x, PICKUP.z, PICKUP.r, len, { tone: "mid", ribs: 12 }));
  out.push(hRoller(PICKUP.x + 22, 21.5, 5.2, len, { tone: "lo" }));
  // Conductive Transfer Roller sitting directly beneath the OPC drum (Stage 4)
  out.push(`<g data-part="transfer" data-stage="4" class="stage-part">${hRoller(TRANSFER.x, TRANSFER.z, TRANSFER.r, len, { tone: "mid" })}</g>`);
  // Rear fuser end-plate + lower silicone pressure roller (below sheet plane z=26.8)
  out.push(S(k.slabOf({ x: FUSER_HOT.x - 24, y: ROLLER_Y0 - 6, w: 48, d: 6, r: 2 }, 6, 56, P, 3, 0.5), { tone: "mid" }));
  out.push(`<g data-stage="5" class="stage-part">${hRoller(FUSER_PRESS.x, FUSER_PRESS.z, FUSER_PRESS.r, len, { tone: "mid", gear: true })}</g>`);
  return out.join("");
}

function upperDrumAndFuser() {
  const out = [];
  const len = ROLLER_Y1 - ROLLER_Y0;

  // 1. Toner Hopper & Magnetic Developer Roller on left of drum (Stage 3)
  const hopper = { x: DEV.x - 24, y: ROLLER_Y0 - 2, w: 22, d: len + 4, r: 2.5 };
  out.push(`<g data-part="developer" data-stage="3" class="stage-part">`);
  out.push(S(k.slabOf(hopper, 34, 30, P, 4, 0.6), { tone: "mid" }));
  out.push(S(k.slabOf(k.insetPlan(hopper, 2.8), 64, 1.4, P, 3), { tone: "lo", className: "toner-bed" }));
  out.push(S(k.slabOf({ x: DEV.x - 4, y: ROLLER_Y0, w: 4, d: len, r: 0.6 }, 53, 3, P, 2), { tone: "hi" }));
  out.push(hRoller(DEV.x, DEV.z, DEV.r, len, { tone: "hi", ribs: 14, gear: true }));
  out.push(`</g>`);

  // 2. Primary Charge Roller (PCR) at upper-left of OPC drum (Stage 1)
  out.push(`<g data-part="pcr" data-stage="1" class="stage-part">${hRoller(PCR.x, PCR.z, PCR.r, len, { tone: "hi", stripes: true })}</g>`);

  // 3. Wiper Cleaning Blade & Waste Toner Bin at upper-right of OPC drum (Stage 6)
  out.push(`<g data-part="wiper" data-stage="6" class="stage-part">`);
  out.push(S(k.slabOf({ x: WIPER.x + 3, y: ROLLER_Y0 - 2, w: 20, d: len + 4, r: 2.2 }, 52, 24, P, 3, 0.6), { tone: "mid" }));
  out.push(S(k.slabOf({ x: WIPER.x - 5, y: ROLLER_Y0, w: 9, d: len, r: 0.8 }, 61, 4.5, P, 2, 0.3), { tone: "hi" }));
  out.push(`</g>`);

  // 4. Central OPC Photoconductor Drum (above sheet nip at z=26.8 — sheet cleanly passes underneath!)
  out.push(`<g data-part="opc-drum" data-stage="drum" class="stage-part opc-drum">`);
  out.push(hRoller(DRUM.x, DRUM.z, DRUM.r, len, { tone: "hi", gear: true, stripes: true }));
  out.push(`<g data-part="drum-marks"></g>`);
  out.push(`</g>`);

  // 5. Front cutaway bearing pillow block for the OPC drum & transfer shaft
  const frontBlock = { x: DRUM.x - 16, y: ROLLER_Y1 + 5, w: 32, d: 7, r: 2 };
  out.push(S(k.slabOf(frontBlock, 0, 26, P, 3, 0.5), { tone: "mid" }));
  out.push(D([at([frontBlock.x + 5, frontBlock.y + 3.5, 26]), at([frontBlock.x + frontBlock.w - 5, frontBlock.y + 3.5, 26])], { size: 0.45 }));

  // 6. Upper Heated Teflon Fuser Roller (above sheet nip at z=26.8 — sheet cleanly threads through!)
  out.push(`<g data-part="fuser-hot" data-stage="5" class="stage-part fuser-hot">${hRoller(FUSER_HOT.x, FUSER_HOT.z, FUSER_HOT.r, len, { tone: "hi", stripes: true, gear: true })}</g>`);
  // Fuser top vented thermal hood (cut away on near end so rollers stay clearly visible)
  const hood = { x: FUSER_HOT.x - 22, y: ROLLER_Y0 - 3, w: 44, d: 34, r: 3 };
  out.push(S(k.slabOf(hood, 56, 9, P, 4, 0.6), { tone: "mid" }));
  out.push(D(k.dotGrid(hood.x + 8, hood.y + 7, 5, 3, 6.5, 65, P), { size: 0.5, tone: "lo" }));
  // Near cutaway bearing cheek block holding both fuser roller journals
  const cheek = { x: FUSER_HOT.x - 22, y: ROLLER_Y1 + 2, w: 44, d: 6.5, r: 2 };
  out.push(S(k.slabOf(cheek, 6, 48, P, 3, 0.5), { tone: "mid" }));
  out.push(D([at([cheek.x + 6, cheek.y + 3.2, 54]), at([cheek.x + cheek.w - 6, cheek.y + 3.2, 54])], { size: 0.45 }));
  // Exit roller
  out.push(hRoller(104, 29, 4.5, len, { tone: "lo" }));
  return out.join("");
}

function paperSheet() {
  // Moving sheet of A4 paper built at x = 0 (width 42, depth 52, height 1.2) and translated along X at Z = 26.8
  const plan = { x: -22, y: ROLLER_Y0 + 6, w: 44, d: ROLLER_Y1 - ROLLER_Y0 - 12, r: 0.8 };
  const out = [];
  out.push(S(k.slabOf(plan, 0, 1.2, P, 2, 0.2), { tone: "hi", className: "paper-sheet" }));
  // Crisp text rule lines on the paper surface (hidden until after transfer nip, darkened after fuser)
  const rows = [];
  for (let i = 0; i < 6; i++) {
    const x = plan.x + 6 + i * 5.8;
    const len = i % 2 === 0 ? plan.d - 14 : plan.d - 22;
    rows.push(L(k.lineOnTop([x, plan.y + 7], [x, plan.y + 7 + len], 1.25, P), { tone: "hi", free: true }));
  }
  out.push(`<g data-part="sheet-print" opacity="0">${rows.join("")}</g>`);
  return out.join("");
}

function laserScanUnit() {
  const out = [];
  // Two overhead gantry side arms bridging from rear wall out over the drum
  for (const x of [-86, 40]) {
    out.push(S(k.slabOf({ x, y: -42, w: 6, d: 68, r: 1.5 }, LASER_Z - 4, 5, P, 3, 0.4), { tone: "mid" }));
  }
  // Cutaway optical bench deck holding laser diode, spinning 6-sided polygon mirror, and deflection mirror
  const deck = { x: -86, y: -38, w: 132, d: 62, r: 3 };
  out.push(`<g data-part="laser-unit" data-stage="2" class="stage-part">`);
  out.push(S(k.slabOf(deck, LASER_Z, 7, P, 4, 0.7), { tone: "mid" }));
  out.push(L(k.planOutline(k.insetPlan(deck, 3.5), LASER_Z + 7, P, 3), { tone: "faint" }));
  // Laser diode barrel (left side of optical deck, pointing +X toward polygon mirror)
  const dF = G.frameOf([-72, -6, LASER_Z + 14], [1, 0, 0], [0, 1, 0], [0, 0, 1]);
  out.push(S(G.solidOf([[0, 5.5], [14, 5.5], [14, 3.5], [20, 3.5]], dF, P, { steps: 24 }), { tone: "hi" }));
  // Laser diode mounting collar
  out.push(S(k.slabOf({ x: -75, y: -13, w: 10, d: 14, r: 1.8 }, LASER_Z + 7, 13, P, 3, 0.4), { tone: "mid" }));
  // 6-sided polygon mirror motor base + spinning mirror (rebuilt live for spin!)
  out.push(S(k.cylinder(-22, -6, 11, LASER_Z + 7, 3.5, P, 32, 0.4), { tone: "mid" }));
  out.push(`<g data-part="polygon-mirror"></g>`);
  // F-theta focusing lens slab
  out.push(S(k.slabOf({ x: -30, y: 10, w: 36, d: 5, r: 1.4 }, LASER_Z + 7, 10, P, 3, 0.4), { tone: "hi" }));
  // Long deflection mirror bar angled down toward the OPC drum
  out.push(S(k.slabOf({ x: -34, y: 18, w: 46, d: 5.5, r: 1.2 }, LASER_Z + 7, 12, P, 3, 0.4), { tone: "hi" }));
  out.push(D([at([-80, -32, LASER_Z + 7]), at([40, -32, LASER_Z + 7]), at([-80, 18, LASER_Z + 7]), at([40, 18, LASER_Z + 7])], { size: 0.45 }));
  out.push(`</g>`);

  // Live animated laser beam (diode -> polygon -> lens -> mirror -> down onto OPC drum!)
  out.push(`<g data-part="laser-beam" class="laser-beam" opacity="0.2"></g>`);
  return out.join("");
}

function pyrometerDial() {
  const out = [];
  const [x, y] = DIAL;
  out.push(S(k.cylinder(x, y, DIAL_R, DIAL_Z, DIAL_H, P, 56, 0.7), { tone: "hi", crease: "lo" }));
  out.push(L(k.knurl(x, y, DIAL_R, DIAL_Z + DIAL_H - 2.6, DIAL_Z + DIAL_H, 64, P, 0.3), { tone: "lo" }));
  out.push(L(k.sideArc(x, y, DIAL_R, DIAL_Z + DIAL_H - 2.6, P, 32), { tone: "faint" }));
  out.push(L(k.ring(x, y, DIAL_R - 1.8, DIAL_Z + DIAL_H, P, 56), { tone: "lo" }));
  const ticks = k.radialTicks(x, y, DIAL_R - 2.4, 36, 6, DIAL_Z + DIAL_H, [1.1, 2.4], P);
  out.push(L(ticks.minor, { tone: "lo" }), L(ticks.major, { tone: "mid" }));
  out.push(L(k.ring(x, y, 1.4, DIAL_Z + DIAL_H, P, 16), { tone: "mid" }));
  out.push(k.faceTextSvg(k.topMatrix([x, y + 6], DIAL_Z + DIAL_H, P, "x"), "°C", { size: 2.6, tone: "lo", anchor: "middle" }));
  out.push(`<path data-part="dial-needle" class="iso-line" data-tone="lit" data-free="start" d="${k.lineOnTop([x, y], [x, y - (DIAL_R - 3.5)], DIAL_Z + DIAL_H + 0.2, P)}" style="stroke-width:1.15"/>`);
  return out.join("");
}

const svg = k.figureSvg({
  width: WIDTH,
  height: HEIGHT,
  label:
    "Interactive isometric cutaway of a laser printer xerographic drum and fuser cycle: paper travels left to right from the pickup rollers under the charged OPC photoconductor drum, exposed by the overhead laser polygon mirror, dusted by the toner developer roller, transferred electrically onto the sheet, and melted permanently by the 195 °C heated fuser roller.",
  body: [
    basePlate(),
    rearBulkhead(),
    lowerPath(),
    `<g data-part="sheet" transform="${k.translateAlong(P, [-114, 0, 26.8])}">${paperSheet()}</g>`,
    upperDrumAndFuser(),
    laserScanUnit(),
    pyrometerDial(),
  ],
});

const EXTRA_CSS = `
  body { background: var(--anatomy-bg, #f4f1ea); }
  .iso-top-nav { max-width: 720px; margin: 14px auto 0; padding: 0 18px; display: flex; align-items: center; justify-content: space-between; gap: 12px; font: 500 13px/1.4 ui-monospace, SFMono-Regular, Menlo, monospace; }
  .iso-top-nav a, .iso-top-nav button { color: inherit; background: transparent; border: 1.5px solid currentColor; border-radius: 8px; padding: 5px 12px; text-decoration: none; cursor: pointer; font: inherit; opacity: .82; }
  .iso-top-nav a:hover, .iso-top-nav button:hover { opacity: 1; }
  .iso { max-width: 720px !important; }
  .stage-bar { display: grid; grid-template-columns: repeat(6, minmax(0, 1fr)); gap: 6px; margin: 12px 0 6px; }
  .stage-btn { font: 600 11.5px/1.3 ui-monospace, SFMono-Regular, Menlo, monospace; padding: 7px 6px; border-radius: 7px; border: 1px solid var(--anatomy-lo); background: var(--anatomy-paper); color: var(--anatomy-mid); cursor: pointer; text-align: center; transition: border-color .15s, color .15s, background .15s; }
  .stage-btn:hover { color: var(--anatomy-hi); border-color: var(--anatomy-mid); }
  .stage-btn[aria-pressed="true"] { border-color: var(--anatomy-lit); color: var(--anatomy-lit); background: var(--anatomy-face); font-weight: 700; }
  .stage-desc { margin: 8px 0 4px; padding: 10px 12px; border-radius: 8px; border: 1px solid var(--anatomy-faint); background: var(--anatomy-face); font: 400 13px/1.55 system-ui, -apple-system, sans-serif; color: var(--anatomy-hi); }
  .stage-desc b { font-family: ui-monospace, SFMono-Regular, Menlo, monospace; font-size: 12px; letter-spacing: .02em; }
  .iso .opc-drum .iso-top, .iso .opc-drum .iso-shade { fill: color-mix(in srgb, #1f8a58 24%, var(--anatomy-top)); }
  .iso[data-theme="dark"] .opc-drum .iso-top, .iso[data-theme="dark"] .opc-drum .iso-shade { fill: color-mix(in srgb, #28b06e 22%, var(--anatomy-top)); }
  .iso .fuser-hot .iso-top, .iso .fuser-hot .iso-shade { fill: color-mix(in srgb, #d84315 16%, var(--anatomy-top)); }
  .iso .fuser-hot[data-active="1"] .iso-edge { stroke: #d84315; stroke-width: 1.15; }
  .iso .fuser-hot[data-active="1"] .iso-top, .iso .fuser-hot[data-active="1"] .iso-shade { fill: color-mix(in srgb, #e65100 34%, var(--anatomy-top)); }
  .iso .stage-part[data-active="1"] .iso-edge { stroke: var(--anatomy-lit); stroke-width: 1.05; }
  .iso .laser-beam path { stroke: #e53935; stroke-width: 1.35; fill: none; stroke-linecap: round; }
  .iso[data-theme="dark"] .laser-beam path { stroke: #ff5252; }
  .iso .paper-sheet .iso-top { fill: #ffffff; }
  .iso[data-theme="dark"] .paper-sheet .iso-top { fill: #dedad0; }
`;

const STAGES = [
  {
    id: 1,
    name: "Charge",
    metric: "PCR −600 V · drum charging",
    sheetX: -116,
    temp: 140,
    desc: "The Primary Charge Roller (PCR) coats the spinning emerald OPC drum with a uniform −600 V negative electrostatic charge.",
  },
  {
    id: 2,
    name: "Expose",
    metric: "Laser −600 V → −100 V",
    sheetX: -94,
    temp: 162,
    desc: "The laser diode bounces a beam off the spinning 6-sided polygon mirror and deflection mirror, discharging only the image pixels on the drum to −100 V.",
  },
  {
    id: 3,
    name: "Develop",
    metric: "Toner bias −350 V",
    sheetX: -60,
    temp: 175,
    desc: "Negatively charged dry black toner powder (−350 V) on the magnetic developer sleeve is repelled by the −600 V background and jumps onto the −100 V laser image.",
  },
  {
    id: 4,
    name: "Transfer",
    metric: "Transfer +1200 V · loose powder",
    sheetX: -10,
    temp: 184,
    desc: "The sheet glides between the drum and the +1200 V transfer roller, pulling the negative toner powder cleanly onto the paper surface.",
  },
  {
    id: 5,
    name: "Fuse",
    metric: "Fuser 195 °C · 240 kPa nip",
    sheetX: 74,
    temp: 195,
    desc: "The heated Teflon roller (195 °C) and pressure roller squeeze the sheet, melting thermoplastic toner permanently into the paper fibres.",
  },
  {
    id: 6,
    name: "Clean",
    metric: "Wiper clears drum · 195 °C ready",
    sheetX: 118,
    temp: 172,
    desc: "The polyurethane wiper blade scrapes residual toner specks into the waste chamber while the finished smudge-proof sheet lands in the output tray.",
  },
];

const live = `
const P = ${JSON.stringify(P)};
const STAGES = ${JSON.stringify(STAGES)};
const DRUM = ${JSON.stringify(DRUM)};
const DIAL = ${JSON.stringify(DIAL)};
const DIAL_R = ${DIAL_R}, DIAL_TOP = ${DIAL_Z + DIAL_H}, LASER_Z = ${LASER_Z};
const Y0 = ${ROLLER_Y0}, Y1 = ${ROLLER_Y1};

const root = document.querySelector(".iso");
const stageEl = document.querySelector(".iso-stage");
const svg = stageEl.querySelector("svg");
const sheet = svg.querySelector('[data-part="sheet"]');
const sheetPrint = svg.querySelector('[data-part="sheet-print"]');
const polyEl = svg.querySelector('[data-part="polygon-mirror"]');
const beamEl = svg.querySelector('[data-part="laser-beam"]');
const drumMarks = svg.querySelector('[data-part="drum-marks"]');
const needleEl = svg.querySelector('[data-part="dial-needle"]');
const readout = document.querySelector("[data-readout]");
const descEl = document.getElementById("stageDesc");
const stageBtns = [...document.querySelectorAll(".stage-btn")];
const stageGroups = [...svg.querySelectorAll("[data-stage]")];
const still = matchMedia("(prefers-reduced-motion: reduce)");

const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));
const lerp = (a, b, t) => a + (b - a) * t;

function drawPolygon(angle) {
  const cx = -22, cy = -6, r = 9.2, z0 = LASER_Z + 10.5, h = 7.5;
  const ring = [];
  for (let i = 0; i < 6; i++) {
    const a = angle + (i * Math.PI) / 3;
    ring.push([cx + Math.cos(a) * r, cy + Math.sin(a) * r]);
  }
  const paths = extrude(ring, z0, h, P, { convex: true, bevel: 0.4 });
  polyEl.innerHTML = solidSvg(paths, { tone: "hi", lit: activeStage === 2 });
}

function drawBeam(phase, on) {
  if (!on) { beamEl.setAttribute("opacity", "0"); return; }
  const sweepY = lerp(Y0 + 10, Y1 - 10, 0.5 + 0.45 * Math.sin(phase * 3.8));
  const d1 = segment([-52, -6, LASER_Z + 14], [-22, -6, LASER_Z + 14], P);
  const d2 = segment([-22, -6, LASER_Z + 14], [-12, 18, LASER_Z + 13], P);
  const d3 = segment([-12, 18, LASER_Z + 13], [DRUM.x, sweepY, DRUM.z + DRUM.r], P);
  beamEl.innerHTML = '<path d="' + d1 + '"/><path d="' + d2 + '"/><path d="' + d3 + '"/>';
  beamEl.setAttribute("opacity", "0.95");
}

function drawDrumTicks(spin) {
  const segs = [];
  for (let i = 0; i < 8; i++) {
    const a = (spin + (i * Math.PI) / 4) % (Math.PI * 2);
    // Only draw on the front-upper visible arc of the OPC drum
    if (Math.cos(a) > -0.25 && Math.sin(a) > -0.35) {
      const x = DRUM.x + Math.cos(a) * DRUM.r;
      const z = DRUM.z + Math.sin(a) * DRUM.r;
      segs.push(segment([x, Y0 + 4, z], [x, Y1 - 4, z], P));
    }
  }
  drumMarks.innerHTML = lineSvg(segs.join(""), { tone: activeStage === 1 || activeStage === 3 ? "lit" : "lo" });
}

function drawNeedle(temp) {
  const frac = clamp((temp - 100) / 120, 0, 1);
  const angle = -2.1 + frac * 4.2;
  const [x, y] = DIAL;
  const d = lineOnTop([x - Math.sin(angle) * 2.2, y + Math.cos(angle) * 2.2], [x + Math.sin(angle) * (DIAL_R - 3), y - Math.cos(angle) * (DIAL_R - 3)], DIAL_TOP + 0.2, P);
  needleEl.setAttribute("d", d);
}

let activeStage = 1;
let pos = 0;       // continuous 0..5 index across STAGES
let target = 0;
let spin = 0;
let frame = 0, last = 0, clock = 0, touring = !still.matches, visible = true, idleTimer = 0;

function sampleModel(u) {
  const i = Math.min(STAGES.length - 2, Math.max(0, Math.floor(u)));
  const f = clamp(u - i, 0, 1);
  const a = STAGES[i], b = STAGES[i + 1];
  return {
    stage: STAGES[Math.round(clamp(u, 0, 5))],
    sheetX: lerp(a.sheetX, b.sheetX, f),
    temp: lerp(a.temp, b.temp, f),
  };
}

function render(now) {
  const m = sampleModel(pos);
  activeStage = m.stage.id;
  sheet.setAttribute("transform", translateAlong(P, [m.sheetX, 0, 26.8]));
  // Print appears once sheet crosses the transfer nip (x > -24), darkens solid after fuser (x > 62)
  const pOp = m.sheetX < -24 ? 0 : m.sheetX < 62 ? 0.45 : 0.95;
  sheetPrint.setAttribute("opacity", pOp.toFixed(2));
  drawPolygon(spin * (activeStage === 2 ? 2.4 : 0.4));
  drawBeam(now / 260, activeStage === 2);
  drawDrumTicks(spin);
  drawNeedle(m.temp);

  for (const g of stageGroups) {
    const st = g.getAttribute("data-stage");
    const on = st === String(activeStage) || (st === "drum" && (activeStage === 1 || activeStage === 2 || activeStage === 3 || activeStage === 6));
    g.setAttribute("data-active", on ? "1" : "0");
  }
  stageBtns.forEach((b, idx) => b.setAttribute("aria-pressed", String(idx + 1 === activeStage)));
  const text = "Stage " + m.stage.id + "/6 · " + m.stage.name + " — " + m.stage.metric;
  if (readout.textContent !== text) readout.textContent = text;
  const html = "<b>Stage " + m.stage.id + " · " + m.stage.name + "</b> — " + m.stage.desc;
  if (descEl.innerHTML !== html) descEl.innerHTML = html;
  stageEl.setAttribute("aria-valuenow", String(activeStage));
  stageEl.setAttribute("aria-valuetext", text);
}

function tick(now) {
  const dt = last ? Math.min((now - last) / 1000, 1 / 24) : 1 / 60;
  last = now;
  const calm = still.matches;
  if (touring && !calm) {
    clock += dt;
    target = Math.floor(clock / 2.6) % STAGES.length;
  }
  pos = calm ? target : pos + (target - pos) * (1 - Math.exp(-dt / 0.34));
  if (Math.abs(target - pos) < 0.004) pos = target;
  if (!calm) spin += dt * (activeStage === 2 ? 2.2 : 0.85);
  render(now);
  const settled = calm && pos === target;
  frame = visible && !settled ? requestAnimationFrame(tick) : 0;
}

const run = () => { if (!frame && visible) { last = 0; frame = requestAnimationFrame(tick); } };
const go = (idx) => {
  touring = false;
  target = clamp(idx, 0, STAGES.length - 1);
  clearTimeout(idleTimer);
  idleTimer = setTimeout(() => { touring = !still.matches; clock = target * 2.6; run(); }, 7000);
  run();
};

stageBtns.forEach((b, i) => b.addEventListener("click", () => go(i)));
stageEl.addEventListener("pointermove", (e) => {
  const r = svg.getBoundingClientRect();
  const share = clamp(((e.clientX - r.left) / r.width - 0.12) / 0.76, 0, 1);
  go(Math.round(share * (STAGES.length - 1)));
});
stageEl.addEventListener("keydown", (e) => {
  if (e.key === "ArrowRight" || e.key === "ArrowUp") { e.preventDefault(); go(Math.min(5, Math.round(target) + 1)); }
  else if (e.key === "ArrowLeft" || e.key === "ArrowDown") { e.preventDefault(); go(Math.max(0, Math.round(target) - 1)); }
  else if (e.key >= "1" && e.key <= "6") { e.preventDefault(); go(Number(e.key) - 1); }
});

document.getElementById("themeToggle").addEventListener("click", () => {
  const next = root.dataset.theme === "light" ? "dark" : "light";
  root.dataset.theme = next;
  document.documentElement.style.colorScheme = next;
  document.body.style.background = next === "light" ? "#f4f1ea" : "#111210";
  document.body.style.color = next === "light" ? "#1e1b17" : "#eceae4";
});

new IntersectionObserver((es) => { visible = es[es.length - 1].isIntersecting; if (visible) run(); }, { rootMargin: "120px 0px" }).observe(stageEl);
render(performance.now());
run();
`;

const stageButtonsHtml = `<div class="stage-bar" role="group" aria-label="Xerographic print cycle stages">${STAGES.map(
  (s, i) => `<button type="button" class="stage-btn" aria-pressed="${i === 0}">${s.id} · ${s.name}</button>`,
).join("")}</div><p class="stage-desc" id="stageDesc"><b>Stage 1 · Charge</b> — ${STAGES[0].desc}</p>`;

const plate = k.plateHtml({
  fig: "Fig 1",
  title: "Laser printer — drum & fuser cycle",
  hint: "Hover, click 1–6, or use arrow keys",
  readout: "Stage 1/6 · Charge — PCR −600 V · drum charging",
  keys: [
    { mark: "raised", label: "OPC photoconductor drum (24 mm) & optical laser deck" },
    { mark: "lit", label: "Active stage mechanism & 195 °C fuser pyrometer needle" },
    { mark: "red", label: "Laser beam discharging −600 V surface to −100 V" },
  ],
  caption:
    "Cutaway of the six-stage xerographic cycle. Paper feeds left to right from the cassette rollers under the charged OPC drum, picks up electrostatically developed dry toner powder at +1200 V, and passes through the 195 °C heated fuser nip before exiting permanent and dry.",
  body: `<div class="iso-stage" tabindex="0" role="slider" aria-label="Laser printer 6-stage drum and fuser cycle" aria-valuemin="1" aria-valuemax="6" aria-valuenow="1">${svg}</div>${stageButtonsHtml}`,
});

const topNav = `<nav class="iso-top-nav"><a href="./#/d/laser/ls-toner">Back to the laser printer</a><button type="button" id="themeToggle">Switch light / dark</button></nav>`;

const html = k
  .pageHtml({
    title: "Laser Printer — Drum & Fuser Cycle Cutaway",
    theme: "light",
    width: 720,
    body: topNav + plate,
    script: kitScript() + live,
  })
  .replace("</style>", `${EXTRA_CSS}\n</style>`);

mkdirSync(OUT_DIR, { recursive: true });
mkdirSync(SHOTS_DIR, { recursive: true });
const outFile = join(OUT_DIR, "laser-cycle.html");
writeFileSync(outFile, html, "utf8");
console.log("wrote", outFile);
