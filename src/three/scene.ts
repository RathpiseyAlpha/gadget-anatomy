// The network scene board (SPEC 14.1, 7b): a journey board without steps, plus the links between things, drawn in layers
// the learner turns on one at a time. Cables and fibre are one layer, radio another; addresses are added to the labels;
// the Packets layer sends a packet along the scene's trip, hop by hop, and stands still on the last hop under reduced motion.
import * as THREE from 'three';
import type { Journey } from '../content/journeys.ts';
import type { Scene, SceneLayerId } from '../content/scenes.ts';
import { JourneyBoard } from './journey.ts';
import { REDUCE } from './stage.ts';

/** A scene as a journey whose steps are the hops of its trip, so the journey board can draw it. */
function asJourney(sc: Scene): Journey {
  const place = (id: string) => sc.nodes.find((n) => n.id === id)!.place;
  return {
    id: sc.id, title: sc.title, topic: 'Networks and the internet', summary: sc.summary, places: sc.places,
    nodes: sc.nodes.map((n) => ({ id: n.id, label: n.label, role: n.role, shape: n.shape, icon: n.icon, place: n.place, x: n.x, z: n.z })),
    steps: sc.trip.slice(1).map((to, i) => ({ place: place(to), from: sc.trip[i]!, to, title: '', text: '' })),
  };
}

const CABLE = 0x8d8578, FIBRE = 0xe8b73b, RADIO = 0x4aa3d6;

export class SceneBoard extends JourneyBoard {
  private cables = new THREE.Group();
  private radio = new THREE.Group();
  private names = new Map<string, string>();
  private addrs = new Map<string, string | undefined>();
  private hop = 0;
  private timer = 0;

  constructor(host: HTMLElement, private sc: Scene) {
    super(host, asJourney(sc));
    for (const n of sc.nodes) { this.names.set(n.id, n.label); this.addrs.set(n.id, n.addr); }
    for (const l of sc.links) {
      const a = this.ground(l.from), b = this.ground(l.to);
      if (l.kind === 'radio') {
        // Wireless: a dashed arc through the air.
        const mid = a.clone().add(b).multiplyScalar(0.5).setY(34);
        const pts = new THREE.QuadraticBezierCurve3(a.clone().setY(14), mid, b.clone().setY(14)).getPoints(28);
        const line = new THREE.Line(new THREE.BufferGeometry().setFromPoints(pts), new THREE.LineDashedMaterial({ color: RADIO, dashSize: 5, gapSize: 4 }));
        line.computeLineDistances(); this.radio.add(line);
        for (const p of [pts[0]!, pts[pts.length - 1]!]) { const dot = new THREE.Mesh(new THREE.SphereGeometry(2.6, 10, 8), new THREE.MeshBasicMaterial({ color: RADIO })); dot.position.copy(p); this.radio.add(dot); }
      } else {
        // A cable lies on the ground; fibre is thinner and a different colour.
        const len = a.distanceTo(b), thick = l.kind === 'cable' ? 3 : 2;
        const bar = new THREE.Mesh(new THREE.BoxGeometry(len, thick, thick), new THREE.MeshBasicMaterial({ color: l.kind === 'cable' ? CABLE : FIBRE }));
        bar.position.copy(a).add(b).multiplyScalar(0.5).setY(thick / 2 + 1);
        bar.rotation.y = -Math.atan2(b.z - a.z, b.x - a.x);
        this.cables.add(bar);
      }
    }
    this.scene.add(this.cables, this.radio);
    this.setLayers(new Set(['devices']));
  }

  /** Show exactly these layers. */
  setLayers(on: ReadonlySet<SceneLayerId>) {
    this.cables.visible = on.has('cables');
    this.radio.visible = on.has('radio');
    for (const [id, el] of this.labelEls) {
      const addr = on.has('addresses') ? this.addrs.get(id) : undefined;
      el.innerHTML = '<i></i>'; el.append(addr ? `${this.names.get(id)} · ${addr}` : this.names.get(id)!);
    }
    const packets = on.has('packets');
    for (const o of [this.packet, this.ring, this.active, this.route]) o.visible = packets;
    window.clearInterval(this.timer);
    const hops = Math.max(1, this.sc.trip.length - 1);
    if (packets) {
      if (REDUCE) this.step(hops - 1);
      else { this.hop = 0; this.step(0); this.timer = window.setInterval(() => { this.hop = (this.hop + 1) % hops; this.step(this.hop); }, 1500); }
    } else this.lit(new Set());
    this.dirty = true;
  }

  override dispose() { window.clearInterval(this.timer); super.dispose(); }
}
