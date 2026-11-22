// The network scene board (SPEC 14.1, 7b): a journey board without steps, plus the links between things, drawn in layers
// the learner turns on one at a time. Cables are real cables (decision 20): in a room they leave the back of a device,
// drop to the floor, run along a duct line and climb to the other end, with a plug at each end; fibre is yellow; radio
// is a dashed arc from aerial to aerial. Addresses are added to the labels; the Packets layer sends a packet along the
// scene's trip, riding the cables, hop by hop, and stands still on the last hop under reduced motion.
import * as THREE from 'three';
import type { Journey } from '../content/journeys.ts';
import type { Scene, SceneLayerId, SLink } from '../content/scenes.ts';
import { type Hop, JourneyBoard } from './journey.ts';
import { REDUCE } from './stage.ts';

/** A scene as a journey whose steps are the hops of its trip, so the journey board can draw it. */
function asJourney(sc: Scene): Journey {
  const place = (id: string) => sc.nodes.find((n) => n.id === id)!.place;
  return {
    id: sc.id, title: sc.title, topic: 'Networks and the internet', summary: sc.summary, places: sc.places,
    nodes: sc.nodes.map((n) => ({ id: n.id, label: n.label, role: n.role, prop: n.prop, turn: n.turn, y: n.y, enlarge: n.enlarge, place: n.place, x: n.x, z: n.z })),
    steps: sc.trip.slice(1).map((to, i) => ({ place: place(to), from: sc.trip[i]!, to, title: '', text: '' })),
  };
}

const CAT6 = 0x2f6fd6, FIBRE = 0xe8c13a, RADIO = 0x4aa3d6, SEA = 0x23262b;

/** Straight runs joined by rounded corners. */
function rounded(points: THREE.Vector3[], r: number): THREE.CurvePath<THREE.Vector3> {
  const pts = points.filter((p, i) => !i || p.distanceTo(points[i - 1]!) > 0.01);
  const path = new THREE.CurvePath<THREE.Vector3>();
  let from = pts[0]!.clone();
  for (let i = 1; i < pts.length - 1; i++) {
    const p = pts[i]!, a = pts[i - 1]!, b = pts[i + 1]!;
    const ra = Math.min(r, p.distanceTo(a) / 2, p.distanceTo(b) / 2);
    const inP = p.clone().add(a.clone().sub(p).normalize().multiplyScalar(ra)), outP = p.clone().add(b.clone().sub(p).normalize().multiplyScalar(ra));
    if (from.distanceTo(inP) > 0.01) path.add(new THREE.LineCurve3(from, inP));
    path.add(new THREE.QuadraticBezierCurve3(inP, p.clone(), outP));
    from = outP;
  }
  path.add(new THREE.LineCurve3(from, pts[pts.length - 1]!.clone()));
  return path;
}

export class SceneBoard extends JourneyBoard {
  private cables = new THREE.Group();
  private radio = new THREE.Group();
  private names = new Map<string, string>();
  private addrs = new Map<string, string | undefined>();
  private paths = new Map<SLink, THREE.Curve<THREE.Vector3>>();
  private hopNo = 0;
  private timer = 0;

  constructor(host: HTMLElement, private sc: Scene) {
    super(host, asJourney(sc), { room: sc.room, scenery: sc.scenery, ground: sc.ground });
    for (const n of sc.nodes) { this.names.set(n.id, n.label); this.addrs.set(n.id, n.addr); }
  }

  protected override onBuilt() {
    const used = new Map<string, number>(), room = this.sc.room, u = this.u;
    const port = (id: string) => { const ps = this.ports.get(id)!, k = used.get(id) ?? 0; used.set(id, k + 1); return ps[k % ps.length]!.clone(); };
    const wired = this.sc.links.filter((l) => l.kind !== 'radio');
    wired.forEach((l, i) => {
      const a = port(l.from), b = port(l.to);
      const r = room ? 1.4 : l.kind === 'fibre' ? 1.6 : 2;
      let curve: THREE.Curve<THREE.Vector3>;
      if (room) {
        // In a room: down to the floor, along the duct line (each cable in its own lane), across, and up to the port.
        const lane = (i - (wired.length - 1) / 2) * 3.4, vz = (l.via ?? b.z) + lane, fy = r + 0.2;
        curve = rounded([a, new THREE.Vector3(a.x, fy, a.z), new THREE.Vector3(a.x, fy, vz), new THREE.Vector3(b.x, fy, vz), new THREE.Vector3(b.x, fy, b.z), b], 8);
      } else if (this.sc.ground === 'sea') {
        // On the seabed, bending a little so two routes between the same coasts do not lie on top of each other.
        const ya = -6 + r, mid = a.clone().add(b).multiplyScalar(0.5), side = new THREE.Vector3(-(b.z - a.z), 0, b.x - a.x).normalize().multiplyScalar(((i % 3) - 1) * 18);
        curve = new THREE.CatmullRomCurve3([a.clone().setY(ya + 2), mid.add(side).setY(ya), b.clone().setY(ya + 2)]);
      } else {
        // Between buildings: along the ground.
        curve = new THREE.CatmullRomCurve3([a, a.clone().setY(r), b.clone().setY(r), b], false, 'centripetal');
      }
      this.paths.set(l, curve);
      const m = new THREE.MeshStandardMaterial({ color: this.sc.ground === 'sea' ? SEA : l.kind === 'fibre' ? FIBRE : CAT6, roughness: 0.5 });
      const tube = new THREE.Mesh(new THREE.TubeGeometry(curve, 160, r, 10, false), m); tube.castShadow = true; this.cables.add(tube);
      // A plug at each end (an RJ45 or a fibre connector), lined up with the cable.
      for (const t of [0, 1]) {
        const p = curve.getPointAt(t), dir = curve.getTangentAt(t).multiplyScalar(t ? 1 : -1);
        const plug = new THREE.Mesh(new THREE.BoxGeometry(r * 2.3, r * 2.3, r * 4.5), new THREE.MeshStandardMaterial({ color: l.kind === 'fibre' ? 0x2f7fd0 : 0xdfe4ea, roughness: 0.35, transparent: l.kind !== 'fibre', opacity: 0.9 }));
        plug.position.copy(p).add(dir.clone().multiplyScalar(-r * 1.6)); plug.lookAt(p.clone().add(dir)); this.cables.add(plug);
      }
    });
    for (const l of this.sc.links.filter((x) => x.kind === 'radio')) {
      // Wireless: a dashed arc through the air, from aerial to aerial.
      const a = this.air.get(l.from)!, b = this.air.get(l.to)!;
      const mid = a.clone().add(b).multiplyScalar(0.5); mid.y = Math.max(a.y, b.y) + 30 * u;
      const curve = new THREE.QuadraticBezierCurve3(a, mid, b); this.paths.set(l, curve);
      const line = new THREE.Line(new THREE.BufferGeometry().setFromPoints(curve.getPoints(40)), new THREE.LineDashedMaterial({ color: RADIO, dashSize: 5 * u, gapSize: 4 * u }));
      line.computeLineDistances(); this.radio.add(line);
      for (const p of [a, b]) { const dot = new THREE.Mesh(new THREE.SphereGeometry(2.4 * u, 12, 8), new THREE.MeshBasicMaterial({ color: RADIO })); dot.position.copy(p); this.radio.add(dot); }
    }
    this.scene.add(this.cables, this.radio);
    this.host.dataset.boardCables = String(wired.length);
    this.route.visible = false;
  }

  /** A hop rides the link between the two things (the cable, or the radio arc). */
  protected override hop(from: string, to: string): Hop {
    const l = this.sc.links.find((x) => (x.from === from && x.to === to) || (x.from === to && x.to === from));
    const c = l && this.paths.get(l);
    if (!c) return super.hop(from, to);
    const pts = c.getPoints(80);
    if (l.from !== from) pts.reverse();
    const curve = new THREE.CatmullRomCurve3(pts);
    return { curve, line: pts };
  }

  /** Show exactly these layers. */
  setLayers(on: ReadonlySet<SceneLayerId>) {
    window.clearInterval(this.timer);
    this.when(() => {
      for (const [id, el] of this.labelEls) {
        const addr = on.has('addresses') ? this.addrs.get(id) : undefined;
        el.innerHTML = '<i></i>'; el.append(addr ? `${this.names.get(id)} · ${addr}` : this.names.get(id)!);
      }
      this.cables.visible = on.has('cables');
      this.radio.visible = on.has('radio');
      this.renderer.shadowMap.needsUpdate = true;
      const packets = on.has('packets');
      for (const o of [this.packet, this.ring, this.active]) o.visible = packets;
      window.clearInterval(this.timer);
      const hops = Math.max(1, this.sc.trip.length - 1);
      if (packets) {
        if (REDUCE) this.step(hops - 1);
        else { this.hopNo = 0; this.step(0); this.timer = window.setInterval(() => { this.hopNo = (this.hopNo + 1) % hops; this.step(this.hopNo); }, 1500); }
      } else this.lit(new Set());
      this.dirty = true;
    });
  }

  override dispose() { window.clearInterval(this.timer); super.dispose(); }
}
