// The iPhone 13 Pro at depth 2 (SPEC section 13), built with PC Anatomy's toolkit and notebook helpers (through the
// `pc-anatomy` adapter) so it shares the reused laptop's look. Our own model: PC Anatomy has no phone.
//
// Facts: design/research/iphone13pro.md. Outside 146.7 × 71.5 × 7.65 mm (Apple); the Taptic Engine's volume, the
// L-shaped battery, the three-lobed camera bracket and the stacked board from iFixit's teardown and chip ID. Where
// each part sits, and the shapes of small parts, were read from iFixit's photos and are approximate. The phone lies
// face up: x across as seen from the front, z from the top (-) to the bottom (+), y from the back glass (0) up to
// the screen. Sizes in millimetres (the helpers convert, 20 mm a scene unit).
//
// Each assembly (screen, cameras, Face ID, battery, main board) is a level of its own, and the whole phone installs
// the same level with `tools.assembly`, so the detail is drawn once.
import * as THREE from 'three';
import { notebookKit, registerKitLevel, type ModelTools, type Vec3 } from 'pc-anatomy';

type Kit = ReturnType<typeof notebookKit>;
const W = 71.5, L = 146.7, T = 7.65;
const GLASS = '#9fb4cc', STEEL = '#b9c3cd', DARK = '#23272d', GOLD = '#c9a24a', SHIELD = '#aeb4ba';

function setup(tools: ModelTools) {
  const kit = notebookKit(tools);
  const add = (id: string, o: THREE.Object3D, at: Vec3, lift: Vec3) => tools.add(id, o, kit.v(...at), kit.v(...lift));
  return { kit, add, ...kit };
}

/** A flat outline (x, z in millimetres) extruded upwards by h, with softened edges. */
function outline(kit: Kit, tools: ModelTools, points: [number, number][], h: number, color: string, metal = 0.15, rough = 0.55) {
  const shape = new THREE.Shape(points.map(([x, z]) => new THREE.Vector2(kit.mm(x), -kit.mm(z))));
  const g = new THREE.ExtrudeGeometry(shape, { depth: kit.mm(h), bevelEnabled: true, bevelThickness: kit.mm(0.25), bevelSize: kit.mm(0.5), bevelSegments: 2 });
  g.rotateX(-Math.PI / 2);
  return new THREE.Mesh(g, tools.material(color, metal, rough));
}

/** A rounded rectangle (centred, w across, d long, corner radius r) as a path, in millimetres. */
function rounded(kit: Kit, path: THREE.Shape | THREE.Path, w: number, d: number, r: number) {
  const x = kit.mm(w / 2), z = kit.mm(d / 2), k = kit.mm(r);
  path.moveTo(-x + k, -z); path.lineTo(x - k, -z); path.quadraticCurveTo(x, -z, x, -z + k);
  path.lineTo(x, z - k); path.quadraticCurveTo(x, z, x - k, z); path.lineTo(-x + k, z);
  path.quadraticCurveTo(-x, z, -x, z - k); path.lineTo(-x, -z + k); path.quadraticCurveTo(-x, -z, -x + k, -z);
}
/** A flat rounded slab (glass) or, with a wall, a rounded ring (the steel band), h tall, sitting on y = 0. */
function roundSlab(kit: Kit, tools: ModelTools, w: number, d: number, r: number, h: number, color: string, metal: number, rough: number, wall = 0) {
  const shape = new THREE.Shape(); rounded(kit, shape, w, d, r);
  if (wall) { const hole = new THREE.Path(); rounded(kit, hole, w - 2 * wall, d - 2 * wall, Math.max(0.5, r - wall)); shape.holes.push(hole); }
  const g = new THREE.ExtrudeGeometry(shape, { depth: kit.mm(h), bevelEnabled: true, bevelThickness: kit.mm(Math.min(0.35, h / 4)), bevelSize: kit.mm(0.35), bevelSegments: 3, curveSegments: 16 });
  g.rotateX(-Math.PI / 2);
  return new THREE.Mesh(g, tools.material(color, metal, rough));
}

/** The corner radius of the outline, read from iFixit's photos (approximate). */
const CORNER = 11;

/** A board-to-board cable connector: a black housing with a row of gold pins. */
function connector(kit: Kit, w = 5, d = 2) {
  const g = new THREE.Group();
  kit.put(g, kit.slab([w, 0.7, d], '#16181b', 0.1, 0.2), [0, 0.35, 0]);
  kit.put(g, kit.slab([w - 0.8, 0.12, d - 0.9], GOLD, 0.8, 0.05), [0, 0.76, 0]);
  return g;
}

// ---------------------------------------------------------------- rear camera module (iFixit T12, T13)
const LENSES: [number, number][] = [[-6.5, -7], [-6.5, 8], [7.5, 0]];
function camera(tools: ModelTools) {
  const { kit, add, put, slab, cylinder, ribbon } = setup(tools);
  const bracket = new THREE.Group();                                        // the three-lobed stainless bracket
  for (const [x, z] of LENSES) put(bracket, cylinder(8.2, 1.6, STEEL, 40), [x, 0, z]);
  put(bracket, slab([12, 1.6, 15], STEEL, 0.85, 1), [-1, 0, 0.5]);
  add('iphonecam-bracket', bracket, [0, 0, 0], [0, 10, 0]);
  const cams = new THREE.Group();                                           // three cameras: barrel, glass, ring, sensor
  for (const [x, z] of LENSES) {
    put(cams, cylinder(5.6, 4.6, '#15171a', 40), [x, -2.9, z]);
    put(cams, cylinder(6.3, 0.7, '#c9ced4', 40), [x, -1.0, z]);
    put(cams, cylinder(4.1, 0.35, '#0f2438', 40), [x, -5.3, z]);
    put(cams, slab([10.5, 2.6, 10.5], '#2b3036', 0.4, 1.2), [x, 2.1, z]);
  }
  add('iphonecam-cameras', cams, [0, 0, 0], [0, -14, 0]);
  const mags = new THREE.Group();                                           // stabilising magnets around the sensors (T2)
  for (const [x, z] of LENSES) for (const [dx, dz] of [[-5.8, 0], [5.8, 0], [0, -5.8], [0, 5.8]] as const)
    put(mags, slab(dx ? [0.9, 2.2, 4.2] : [4.2, 2.2, 0.9], '#6c737b', 0.8, 0.2), [x + dx, 2.1, z + dz]);
  add('iphonecam-stabiliser', mags, [0, 0, 0], [0, 26, 0]);
  const lidar = new THREE.Group();                                          // the LiDAR module beside the cameras (T5)
  put(lidar, slab([8, 3.6, 7], DARK, 0.3, 1), [0, 0, 0]);
  put(lidar, cylinder(2.1, 0.3, '#b77aa6'), [-1.5, -1.9, 0]);
  put(lidar, cylinder(1.4, 0.3, '#1a1d22'), [2, -1.9, 0]);
  add('iphonecam-lidar', lidar, [9.5, -0.6, -13], [14, 0, -10]);
  const flex = new THREE.Group();                                           // its own flex cable to the board
  const r = ribbon(5, 20, '#c58a3c'); r.rotation.y = Math.PI / 2; put(flex, r, [0, 0, 0]);
  put(flex, connector(kit, 6, 2.5), [-10.5, 0.2, 0]);
  add('iphonecam-flex', flex, [-19, 1, 2], [-12, 6, 0]);
}

// ---------------------------------------------------------------- TrueDepth: Face ID and the front camera (T9, T10)
function truedepth(tools: ModelTools) {
  const { kit, add, put, slab, cylinder, ribbon } = setup(tools);
  add('iphonetd-bracket', slab([24, 1.2, 6.4], STEEL, 0.85, 0.6), [0, -1.4, 0], [0, -6, 0]);
  const front = new THREE.Group();
  put(front, slab([6, 2.4, 6], DARK, 0.3, 0.8), [0, 0, 0]);
  put(front, cylinder(1.9, 0.4, '#0f2438'), [0, 1.3, 0]);
  add('iphonetd-frontcam', front, [-8, 0, 0], [-6, 8, 0]);
  const proj = new THREE.Group();                                           // dot projector and flood illuminator, one module
  put(proj, slab([5, 2.6, 5], '#1b1e23', 0.3, 0.8), [0, 0, 0]);
  put(proj, slab([2.2, 0.3, 2.2], '#3a2a3e', 0.3, 0.3), [0, 1.4, 0]);
  add('iphonetd-projector', proj, [0, 0, 0], [0, 10, 0]);
  const ir = new THREE.Group();
  put(ir, slab([5, 2.4, 5], DARK, 0.3, 0.8), [0, 0, 0]);
  put(ir, cylinder(1.5, 0.4, '#170d14'), [0, 1.3, 0]);
  add('iphonetd-ircam', ir, [7.5, 0, 0], [6, 8, 0]);
  const flex = new THREE.Group(); put(flex, ribbon(4, 14, '#c58a3c'), [0, 0, 0]); put(flex, connector(kit, 5, 2), [0, 0.2, 7]);
  add('iphonetd-flex', flex, [-2, -0.6, 10], [0, 2, 10]);
}

// ---------------------------------------------------------------- battery: L-shaped (T2, T6, T17)
const BATTERY_L: [number, number][] = [[-29, 58], [-29, 2], [3, 2], [3, -30], [31, -30], [31, 58]];
function battery(tools: ModelTools) {
  const { kit, add, put, slab, ribbon } = setup(tools);
  const cell = new THREE.Group();
  cell.add(outline(kit, tools, BATTERY_L, 4.1, '#2a2d33', 0.2, 0.62));
  tools.label(cell, 'Li-ion', kit.v(14, 4.25, 30), kit.mm(16), '#8a929b');
  add('iphonebat-cell', cell, [0, 0, 0], [0, 12, 0]);
  const bms = new THREE.Group();                                            // the small board that watches the cell
  put(bms, tools.pcb(kit.v(26, 0.6, 3.2), 'small'), [0, 0, 0]);
  for (const x of [-8, -2, 5]) put(bms, slab([2.4, 0.6, 1.6], '#16181b', 0.1, 0.2), [x, 0.6, 0]);
  add('iphonebat-bms', bms, [17, 2.2, -32], [0, 6, -10]);
  const flex = new THREE.Group();                                           // the gold connector flex at the inner corner
  put(flex, ribbon(4.5, 9, '#c58a3c'), [0, 0, 0]);
  put(flex, slab([5.5, 0.8, 3], GOLD, 0.7, 0.3), [0, 0.3, -5]);
  add('iphonebat-flex', flex, [-0.5, 3.6, -2], [-8, 14, -6]);
  const glue = new THREE.Group();                                           // stretch-release adhesive strips (T6)
  for (const x of [-22, -10, 12, 24]) put(glue, slab([5, 0.2, 48], '#e8e6df', 0, 0.3), [x, 0, 30]);
  put(glue, slab([5, 0.2, 26], '#e8e6df', 0, 0.3), [17, 0, -16]);
  add('iphonebat-adhesive', glue, [0, -0.3, 0], [0, -10, 0]);
}

// ---------------------------------------------------------------- display assembly (T3, T4, T10)
function display(tools: ModelTools) {
  const { kit, add, put, slab, ribbon } = setup(tools);
  const glass = new THREE.Group(); glass.add(roundSlab(kit, tools, W - 1.4, L - 1.4, CORNER - 0.7, 0.55, '#0a0c10', 0.35, 0.12));
  add('iphonedisp-glass', glass, [0, 0.65, 0], [0, 14, 0]);
  const oled = new THREE.Group();
  oled.add(roundSlab(kit, tools, W - 2.6, L - 2.6, CORNER - 1.3, 0.3, '#141a26', 0.2, 0.4));
  add('iphonedisp-oled', oled, [0, 0.45, 0], [0, 7, 0]);
  const back = new THREE.Group();                                           // backing: graphite and a copper foil patch
  back.add(roundSlab(kit, tools, W - 3, L - 3, CORNER - 1.5, 0.3, '#1d1f23', 0.2, 0.6));
  put(back, slab([24, 0.12, 30], '#b07a52', 0.7, 0.5), [-17, -0.2, -50]);
  add('iphonedisp-backing', back, [0, 0.1, 0], [0, 0, 0]);
  const flex = new THREE.Group();                                           // one combined display and touch cable (T3)
  const r = ribbon(6, 24, '#2a2420'); r.rotation.y = Math.PI / 2; put(flex, r, [0, 0, 0]);
  add('iphonedisp-flex', flex, [W / 2 + 4, -0.2, 8], [14, -4, 0]);
}

// ---------------------------------------------------------------- main board: two boards and an interposer (T7, T8, C1–C9)
const BOARD: [number, number][] = [[-13, -32], [13, -32], [13, 18], [3, 18], [3, 32], [-13, 32]];
function board(tools: ModelTools) {
  const { kit, add, put, slab, chip, screw } = setup(tools);
  const lower = new THREE.Group();
  put(lower, kit.board([[-13, -32], [13, -32], [13, 32], [-13, 32]]), [0, 0, 0]);
  add('iphoneboard-lower', lower, [0, 0, 0], [0, -10, 0]);
  const ring = new THREE.Group();                                           // the interposer: a frame of contacts
  for (const [w, d, x, z] of [[24, 1.6, 0, -31], [24, 1.6, 0, 17], [1.6, 49, -12, -7], [1.6, 49, 12, -7]] as const) put(ring, slab([w, 2.2, d], '#2f4a35', 0.1, 0.3), [x, 0, z]);
  add('iphoneboard-interposer', ring, [0, 1.7, 0], [0, 6, 0]);
  const upper = new THREE.Group();
  put(upper, kit.board(BOARD), [0, 0, 0]);
  for (const [x, z] of [[-11, -30], [11, -30], [-11, 16], [11, 16]] as const) put(upper, screw(0.8), [x, 0.6, z]);
  add('iphoneboard-upper', upper, [0, 3.4, 0], [0, 12, 0]);
  const sim = new THREE.Group();                                            // SIM reader, part of the board (T7)
  put(sim, slab([11, 1.2, 13], '#c8ccd0', 0.85, 0.5), [0, 0, 0]);
  for (let i = 0; i < 6; i++) put(sim, slab([1.4, 0.15, 2.4], GOLD, 0.8, 0.05), [-2.5 + (i % 2) * 5, 0.68, -3.6 + Math.floor(i / 2) * 3.6]);
  add('iphoneboard-sim', sim, [-5, 1.2, 25], [-10, 6, 6]);
  // Side 1, outside: the A15 with its RAM on top, power chips, connectors along the edges.
  const out = new THREE.Group();
  put(out, chip('', [12.5, 0.8, 12.5], '#22262c'), [1, 0, -12]);
  put(out, chip('SoC', [11.5, 0.7, 11.5], '#14171b'), [1, 0.75, -12]);
  for (const [x, z, w] of [[-7, 4, 5], [6, 4, 4], [-7, 11, 3], [5, 11, 3], [9, -27, 3], [-9, -26, 2.4]] as const) put(out, chip('', [w, 0.6, w], '#191c20'), [x, 0, z]);
  for (const [x, z] of [[-10, -21], [-10, -15], [-10, -9], [10, -21], [10, -3], [-10, 0], [8, 14], [-8, 14]] as const) put(out, connector(kit, 4.5, 1.8), [x, -0.2, z]);
  add('iphone-outside', out, [0, 4.1, 0], [0, 20, 0]);
  const shields = new THREE.Group();                                        // metal cans over the radio chips
  put(shields, slab([10, 0.8, 9], SHIELD, 0.85, 0.3), [-5, 0, 24]);
  put(shields, slab([8, 0.8, 7], SHIELD, 0.85, 0.3), [6, 0, -26]);
  add('iphoneboard-shields', shields, [0, 4.4, 0], [0, 28, 0]);
  // Sides 2 and 3, inside the sandwich: shown on the lower board's inner face (which face each is on: see the level).
  const inside = new THREE.Group();
  for (const [x, z, w, d] of [[-4, -22, 10, 12], [6, -20, 7, 7], [-6, -6, 8, 8], [6, -6, 6, 6], [-6, 8, 5, 5], [6, 8, 6, 8]] as const) put(inside, chip('', [w, 0.7, d], '#191c20'), [x, 0, z]);
  add('iphone-inside', inside, [0, 0.9, 0], [16, 2, 0]);
}

// ---------------------------------------------------------------- the whole phone
function iphone(tools: ModelTools) {
  const { kit, add, put, slab, cylinder, ribbon, screw } = setup(tools);

  // Back and frame: frosted glass back with the camera plateau, flash and LiDAR window; the stainless steel band with
  // its antenna gaps and buttons; the inside of the frame. It stays put.
  const back = new THREE.Group();
  back.add(roundSlab(kit, tools, W - 1.2, L - 1.2, CORNER - 0.6, 0.8, GLASS, 0.05, 0.6));
  put(back, slab([33, 1.3, 35], GLASS, 0.05, 6), [17.5, -0.6, -52]);
  for (const [x, z] of LENSES) put(back, cylinder(6.6, 1.6, STEEL, 40), [17.5 + x, -0.9, -52 + z]);
  put(back, cylinder(2.4, 1.5, '#e9e1c8'), [27, -0.9, -63]);                                               // flash
  put(back, cylinder(2.4, 1.5, '#1a1d22'), [27, -0.9, -41]);                                               // LiDAR window
  back.add(roundSlab(kit, tools, W, L, CORNER, T - 0.7, STEEL, 0.9, 0.22, 1.7));                           // the stainless steel band
  for (const [x, z] of [[-W / 2 + 0.6, -60], [W / 2 - 0.6, -60], [-W / 2 + 0.6, 58], [W / 2 - 0.6, 58]] as const) put(back, slab([1.6, T - 1.4, 1.2], '#d9dde2', 0, 0.2), [x, T / 2, z]);  // antenna gaps
  put(back, slab([0.8, 1.8, 14], STEEL, 0.9, 0.3), [W / 2 + 0.2, 4, -32]);                                // side button
  for (const z of [-37, -24]) put(back, slab([0.8, 1.8, 9], STEEL, 0.9, 0.3), [-W / 2 - 0.2, 4, z]);     // volume
  put(back, slab([0.8, 1.2, 5], STEEL, 0.9, 0.3), [-W / 2 - 0.2, 4, -48]);                                // silent switch
  const inner = roundSlab(kit, tools, W - 3.6, L - 3.6, CORNER - 1.8, 0.5, '#8d949b', 0.7, 0.4); inner.position.y = kit.mm(0.8); back.add(inner);  // inside of the frame
  add('phone-back', back, [0, 0, 0], [0, 0, 0]);

  // MagSafe: a flat coil with a ring of magnets, inside the back, under the battery; its flex runs to the board.
  const mag = new THREE.Group();
  put(mag, cylinder(22, 0.5, '#4a3b31', 48), [0, 0, 0]);
  for (let k = 0; k < 6; k++) put(mag, cylinder(20 - k * 2.2, 0.08, '#b87b4e', 48), [0, 0.3, 0]);
  put(mag, cylinder(8, 0.6, '#2b2f35', 40), [0, 0.05, 0]);
  for (let i = 0; i < 18; i++) { const a = (i / 18) * Math.PI * 2; put(mag, slab([3, 0.6, 5], '#5b6168', 0.8, 0.4), [Math.cos(a) * 25, 0, Math.sin(a) * 25], [0, -a, 0]); }
  put(mag, ribbon(5, 26, '#2a2420'), [-12, 0.3, -30]);
  add('iphone-magsafe', mag, [0, 1.6, 12], [0, 6, 0]);

  // The assemblies that open on their own, installed whole.
  add('phone-battery', tools.assembly('iphonebattery'), [0, 1.8, 0], [42, 10, 34]);
  add('phone-board', tools.assembly('iphoneboard'), [-21, 1.6, -32], [-48, 12, 0]);
  add('phone-camera', tools.assembly('iphonecamera'), [17.5, 3.0, -52], [44, 18, -10]);
  add('iphone-truedepth', tools.assembly('iphonetruedepth'), [-6, 5.4, -68], [-44, 16, -22]);
  add('phone-screen', tools.assembly('iphonedisplay'), [0, T - 1.0, 0], [0, 42, -118]);

  // SIM tray: in the left edge, beside the SIM reader.
  const tray = new THREE.Group();
  put(tray, slab([2, 1.2, 15.5], STEEL, 0.9, 0.4), [0, 0, 0]);
  put(tray, slab([0.6, 0.6, 12], '#3c4148', 0.2, 0.3), [0.8, 0.4, 0]);
  add('phone-sim', tray, [-W / 2 + 0.6, 4.2, -6], [-40, 0, 0]);

  // The earpiece speaker at the top, its "snoot" towards the slot above the screen (T9).
  const ear = new THREE.Group();
  put(ear, slab([12, 2, 4.5], '#2b2f35', 0.2, 1), [0, 0, 0]);
  put(ear, slab([4, 1.2, 3], '#2b2f35', 0.2, 0.6), [-3, 0.9, -3]);
  put(ear, slab([1.6, 0.4, 1.6], GOLD, 0.8, 0.2), [4, 1.1, 0.6]);
  add('iphone-earpiece', ear, [13, 5.6, -69], [40, 20, -26]);

  // At the bottom: the Taptic Engine (869.4 mm³, iFixit), the loudspeaker, the Lightning port and its microphones.
  const taptic = new THREE.Group();
  put(taptic, slab([26, 4, 8.4], '#3b4047', 0.7, 1.2), [0, 0, 0]);
  put(taptic, slab([20, 0.3, 6], '#8d939a', 0.8, 0.5), [0, 2.1, 0]);
  put(taptic, connector(kit, 4, 1.8), [11, 2, -2]);
  add('iphone-taptic', taptic, [-17, 3.4, 63], [-16, 16, 40]);
  const spk = new THREE.Group();
  put(spk, slab([19, 4, 10], '#24282d', 0.2, 1.5), [0, 0, 0]);
  for (let i = 0; i < 6; i++) put(spk, slab([1, 1.2, 0.4], '#0c0e11', 0.1, 0.1), [-5 + i * 2, -0.6, 5.1]);
  put(spk, slab([16, 0.3, 7], '#3a3f46', 0.4, 0.6), [0, 2.1, 0]);
  add('iphone-speaker', spk, [19, 3.4, 64], [16, 16, 40]);
  const port = new THREE.Group();
  put(port, slab([9, 3, 3.2], STEEL, 0.85, 0.8), [0, 0, 0]);
  put(port, slab([6.6, 1.2, 0.4], '#0b0d10', 0.1, 0.4), [0, 0, 1.5]);
  for (const x of [-9, 9]) put(port, cylinder(0.7, 0.6, '#0b0d10'), [x, 0, 1.4]);
  put(port, ribbon(6, 14, '#c58a3c'), [0, -0.5, -9]);
  add('iphone-port', port, [0, 3.8, 70.6], [0, 10, 46]);

  // Screws and the small brackets that hold the cable connectors down.
  const fix = new THREE.Group();
  for (const [x, z] of [[-31, -60], [-11, -60], [-31, -40], [-11, -22], [-31, -6], [12, -40], [26, -66], [-6, -60]] as const) put(fix, screw(0.9), [x, 0, z]);
  put(fix, slab([10, 0.3, 7], '#9aa1a8', 0.85, 0.4), [-21, -0.1, -48]);
  put(fix, slab([10, 0.3, 6], '#9aa1a8', 0.85, 0.4), [-21, -0.1, -30]);
  add('iphone-screws', fix, [0, 6.4, 0], [0, 30, 0]);
}

registerKitLevel('iphone', iphone);
registerKitLevel('iphoneboard', board);
registerKitLevel('iphonecamera', camera);
registerKitLevel('iphonetruedepth', truedepth);
registerKitLevel('iphonebattery', battery);
registerKitLevel('iphonedisplay', display);

// ---------------------------------------------------------------- the chips, as iFixit's chip ID names them (C1–C9)
// Which side each chip is on is iFixit's; where on that side was read from its photos and is approximate. A part
// that iFixit gives as several chips (power, radio) is drawn as a few chips under one name.
type Chip = [id: string, x: number, z: number, w: number, d: number, h?: number, mark?: string];
function chips(tools: ModelTools, list: Chip[], up = 9) {
  const { add, put, chip } = setup(tools);
  for (const [id, x, z, w, d, h = 0.7, mark = ''] of list) {
    const g = new THREE.Group();
    put(g, chip(mark, [w, h, d], '#171a1e'), [0, 0, 0]);
    add(id, g, [x, 0.9 + h / 2, z], [0, up + (Math.abs(x) + Math.abs(z)) * 0.08, 0]);
  }
}

/** Outside the sandwich (side 1): the board's outer face, as it sits in the phone. */
function outside(tools: ModelTools) {
  const { kit, add, put } = setup(tools);
  const b = new THREE.Group();
  put(b, kit.board(BOARD), [0, 0, 0]);
  for (const [x, z] of [[-10, -21], [-10, -15], [-10, -9], [10, -21], [10, -3], [-10, 0], [8, 14], [-8, 14]] as const) put(b, connector(kit, 4.5, 1.8), [x, 0.4, z]);
  add('iphoneboard-upper', b, [0, 0, 0], [0, 0, 0]);
  chips(tools, [
    ['iphonechip-a15', 1, -12, 12.5, 12.5, 0.8], ['iphonechip-power1', -7, 4, 5, 5], ['iphonechip-power1', 6, 4, 4, 4], ['iphonechip-power1', -7, 11, 3, 3],
    ['iphonechip-display', 5, 11, 3, 3], ['iphonechip-vcsel', 9, -27, 3, 3], ['iphonechip-usb', -9, -26, 2.4, 2.4], ['iphonechip-u1', -3, 25, 3.2, 3.2],
    ['iphonechip-frontend1', 7, 24, 6, 5], ['iphonechip-frontend1', 7, -4, 5, 4], ['iphonechip-compass', -9, 21, 1.8, 1.8],
  ]);
  const ram = new THREE.Group(); put(ram, kit.chip('RAM', [11.5, 0.7, 11.5], '#14171b'), [0, 0, 0]);
  add('iphonechip-ram', ram, [1, 2.1, -12], [0, 22, 0]);
}

/** Inside the sandwich (sides 2 and 3): the two inner faces, opened side by side as iFixit photographed them. */
function inside(tools: ModelTools) {
  const { kit, add, put } = setup(tools);
  const b = new THREE.Group();
  put(b, kit.board([[-13, -32], [13, -32], [13, 32], [-13, 32]]), [-15, 0, 0]);
  put(b, kit.board([[-13, -32], [13, -32], [13, 32], [-13, 32]]), [15, 0, 0]);
  add('iphoneinside-boards', b, [0, 0, 0], [0, 0, 0]);
  chips(tools, [
    // one inner face (iFixit C5, C7: the face under the A15)
    ['iphonechip-nand', -15, 14, 11, 13, 0.9], ['iphonechip-wifi', -15, -8, 12, 12, 1.2], ['iphonechip-audio', -22, -24, 3, 3], ['iphonechip-audio', -17, -26, 2.6, 2.6], ['iphonechip-audio', -11, -24, 2.6, 2.6],
    ['iphonechip-esim', -8, -26, 3, 3], ['iphonechip-wireless', -22, 2, 4, 4], ['iphonechip-haptic', -22, 26, 2.6, 2.6], ['iphonechip-transceiver', -7, 26, 6, 6],
    // the other inner face (C6, C7, C8, C9: the face beside the SIM reader)
    ['iphonechip-modem', 10, -20, 9, 9, 0.9], ['iphonechip-nfc', 21, 18, 4, 4], ['iphonechip-power2', 21, -6, 5, 5], ['iphonechip-power2', 11, -2, 4, 4], ['iphonechip-power2', 21, -18, 3, 3],
    ['iphonechip-amps', 10, 12, 5, 5], ['iphonechip-amps', 15, 24, 4, 4], ['iphonechip-amps', 21, 6, 3.5, 3.5], ['iphonechip-motion', 9, 25, 2.5, 3],
  ]);
}
registerKitLevel('iphoneoutside', outside);
registerKitLevel('iphoneinside', inside);
