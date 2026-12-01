// The network scene board (SPEC 14.1, 7b): a 45-degree isometric journey board with real cables, yellow optical fibre,
// radio waveforms, address badges, and continuous multi-packet traffic streaming hop-by-hop along the scene's trip.
import * as THREE from 'three';
import type { Journey, LinkMedium } from '../content/journeys.ts';
import type { Scene, SceneLayerId, SLink } from '../content/scenes.ts';
import { type Hop, JourneyBoard, orthoCurve, roundedPath } from './journey.ts';
import { REDUCE } from './stage.ts';
import { radioWaveCurve, trafficLine } from './traffic.ts';

function asJourney(sc: Scene): Journey {
  const place = (id: string) => sc.nodes.find((n) => n.id === id)!.place;
  return {
    id: sc.id, title: sc.title, topic: 'Networks and the internet', summary: sc.summary, places: sc.places,
    nodes: sc.nodes.map((n) => ({ id: n.id, label: n.label, role: n.role, prop: n.prop, turn: n.turn, y: n.y, place: n.place, x: n.x, z: n.z })),
    steps: sc.trip.slice(1).map((to, i) => ({ place: place(to), from: sc.trip[i]!, to, title: '', text: '' })),
  };
}

const CAT6 = 0x2f6fd6, FIBRE = 0xe8c13a, RADIO = 0x38a8e8, SEA = 0x23262b;

export class SceneBoard extends JourneyBoard {
  private cables = new THREE.Group();
  private radio = new THREE.Group();
  private names = new Map<string, string>();
  private addrs = new Map<string, string | undefined>();
  private paths = new Map<SLink, THREE.Curve<THREE.Vector3>>();
  private hopNo = 0;
  private timer = 0;
  private onHop?: (hopIndex: number, fromId: string, toId: string, kind: SLink['kind']) => void;

  constructor(
    host: HTMLElement,
    private sc: Scene,
    onHop?: (hopIndex: number, fromId: string, toId: string, kind: SLink['kind']) => void,
  ) {
    super(host, asJourney(sc), { room: sc.room, scenery: sc.scenery, ground: sc.ground });
    this.onHop = onHop;
    for (const n of sc.nodes) { this.names.set(n.id, n.label); this.addrs.set(n.id, n.addr); }
  }

  protected override onBuilt() {
    const used = new Map<string, number>(), room = this.sc.room, u = this.u;
    const port = (id: string) => { const ps = this.ports.get(id)!, k = used.get(id) ?? 0; used.set(id, k + 1); return ps[k % ps.length]!.clone(); };
    const wired = this.sc.links.filter((l) => l.kind !== 'radio');
    wired.forEach((l, i) => {
      const a = port(l.from), b = port(l.to);
      const r = room ? 0.38 : l.kind === 'fibre' ? 0.55 : 0.6;
      let curve: THREE.Curve<THREE.Vector3>;
      if (room) {
        // In a room: down to the floor, along the duct line (each cable in its own lane), across, and up to the port.
        const lane = (i - (wired.length - 1) / 2) * 3.4, vz = (l.via ?? b.z) + lane, fy = r + 0.25;
        curve = roundedPath([a, new THREE.Vector3(a.x, fy, a.z), new THREE.Vector3(a.x, fy, vz), new THREE.Vector3(b.x, fy, vz), new THREE.Vector3(b.x, fy, b.z), b], 8);
      } else if (this.sc.ground === 'sea') {
        // On the seabed, bending cleanly so parallel routes between coasts never overlap.
        const ya = -6.5 + r, mid = a.clone().add(b).multiplyScalar(0.5);
        const side = new THREE.Vector3(-(b.z - a.z), 0, b.x - a.x).normalize().multiplyScalar(((i % 3) - 1) * 20);
        curve = new THREE.CatmullRomCurve3([a.clone().setY(ya + 2.2), mid.add(side).setY(ya), b.clone().setY(ya + 2.2)]);
      } else {
        // Between buildings / campuses: orthogonal grid-axis conduit matching Archboard's look!
        curve = orthoCurve(a, b, r + 0.5, 14 * u);
      }
      this.paths.set(l, curve);
      const color = this.sc.ground === 'sea' ? SEA : l.kind === 'fibre' ? FIBRE : CAT6;
      this.cables.add(trafficLine(curve, color, { width: 2.0, opacity: 0.9 }));
      if (room) {
        for (const t of [0, 1]) {
          const p = curve.getPointAt(t), dir = curve.getTangentAt(t).multiplyScalar(t ? 1 : -1);
          const plug = new THREE.Mesh(
            new THREE.BoxGeometry(r * 2.3, r * 2.3, r * 4.5),
            new THREE.MeshStandardMaterial({ color, roughness: 0.45 }),
          );
          plug.position.copy(p).addScaledVector(dir, -r * 1.6);
          plug.lookAt(p.clone().add(dir));
          this.cables.add(plug);
        }
      }
    });
    for (const l of this.sc.links.filter((x) => x.kind === 'radio')) {
      const a = this.air.get(l.from)!, b = this.air.get(l.to)!;
      const mid = a.clone().add(b).multiplyScalar(0.5); mid.y = Math.max(a.y, b.y) + 32 * u;
      const curve = radioWaveCurve(new THREE.QuadraticBezierCurve3(a, mid, b));
      this.paths.set(l, curve);
      this.radio.add(trafficLine(curve, RADIO, { width: 1.8, opacity: 0.82 }));
    }
    this.scene.add(this.cables, this.radio);
    this.host.dataset.boardCables = String(wired.length);
    this.route.visible = false;
  }

  protected override hop(from: string, to: string, _kind?: LinkMedium): Hop {
    const l = this.sc.links.find((x) => (x.from === from && x.to === to) || (x.from === to && x.to === from));
    const c = l && this.paths.get(l);
    if (!c || !l) return super.hop(from, to);
    return { curve: c, kind: l.kind, reverse: l.from !== from };
  }

  private playHop(idx: number) {
    this.hopNo = idx;
    this.step(idx);
    const from = this.sc.trip[idx]!, to = this.sc.trip[idx + 1]!;
    for (const [id, label] of this.labelEls) {
      if (id === from || id === to) label.dataset.flowRole = id === from ? 'From' : 'To';
      else delete label.dataset.flowRole;
    }
    const l = this.sc.links.find((x) => (x.from === from && x.to === to) || (x.from === to && x.to === from));
    this.onHop?.(idx, from, to, l?.kind ?? 'cable');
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
      window.clearInterval(this.timer);
      const hops = Math.max(1, this.sc.trip.length - 1);
      if (packets) {
        if (REDUCE) this.playHop(hops - 1);
        else {
          this.playHop(0);
          if (hops > 1) this.timer = window.setInterval(() => this.playHop((this.hopNo + 1) % hops), 3200);
        }
      } else {
        this.clearTraffic();
        for (const label of this.labelEls.values()) delete label.dataset.flowRole;
        this.lit(new Set());
      }
      this.dirty = true;
    });
  }

  override dispose() { window.clearInterval(this.timer); super.dispose(); }
}
