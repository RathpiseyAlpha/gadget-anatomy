// The journey board: places as plates, things as blocks in Archboard's isometric look (orthographic camera, ink
// outlines, colours from the role tokens), the route as a dashed line, and a packet that travels the current step.
// Under reduced motion the packet stands still at the end of its step.
import * as THREE from 'three';
import type { Journey } from '../content/journeys.ts';
import { ROLES } from '../content/roles.ts';
import { INK } from './models.ts';
import { buildNode, H } from './nodes.ts';
import { REDUCE } from './stage.ts';

const token = (n: string) => getComputedStyle(document.documentElement).getPropertyValue(n).trim() || '#cccccc';

export class JourneyBoard {
  readonly renderer: THREE.WebGLRenderer;
  readonly scene = new THREE.Scene();
  readonly camera = new THREE.OrthographicCamera(-1, 1, 1, -1, -5000, 5000);
  protected fitBox = new THREE.Box3();
  private grid!: THREE.GridHelper;
  private tools: HTMLElement;
  private flat = false;
  private turns = 0;
  protected themed: [THREE.MeshStandardMaterial, string][] = [];
  protected nodeMeshes = new Map<string, THREE.Object3D>();
  protected top = new Map<string, THREE.Vector3>();
  protected labelEls = new Map<string, HTMLElement>();
  private placeEls: { el: HTMLElement; at: THREE.Vector3 }[] = [];
  protected packet: THREE.Mesh;
  protected ring: THREE.Mesh;
  protected route: THREE.Line;
  protected active: THREE.Line;
  private seg: [THREE.Vector3, THREE.Vector3] = [new THREE.Vector3(), new THREE.Vector3()];
  private segStart = 0;
  private center = new THREE.Vector3();

  private layer: HTMLElement;
  private raf = 0;
  private observers: { disconnect(): void }[] = [];
  private onTheme = () => { this.paint(); this.dirty = true; };
  dirty = true;

  constructor(protected host: HTMLElement, protected j: Journey) {
    this.renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
    this.renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
    const c = this.renderer.domElement;
    c.setAttribute('role', 'img');
    c.setAttribute('aria-label', `A map of the journey "${j.title}": ${j.places.join(', ')}.`);
    host.prepend(c);
    this.layer = document.createElement('div'); this.layer.className = 'labels'; this.layer.setAttribute('aria-hidden', 'true'); host.append(this.layer);
    // Archboard's view controls: 3D or Flat (straight down), and Rotate view (a quarter turn each press).
    this.tools = document.createElement('div'); this.tools.className = 'board-tools';
    this.tools.innerHTML = '<div class="seg" role="group" aria-label="View"><button type="button" data-view="3d" aria-pressed="true">3D</button><button type="button" data-view="flat" aria-pressed="false">Flat</button></div>'
      + '<button class="btn" type="button" data-rotate>Rotate view</button>';
    host.append(this.tools);
    this.tools.addEventListener('click', (e) => {
      const b = (e.target as HTMLElement).closest<HTMLButtonElement>('button'); if (!b) return;
      if (b.dataset.view) this.setFlat(b.dataset.view === 'flat'); else if (b.hasAttribute('data-rotate')) this.rotate();
    });
    this.scene.add(new THREE.HemisphereLight(0xffffff, 0x8a8070, 1.7));
    const sun = new THREE.DirectionalLight(0xffffff, 1.6); sun.position.set(-200, 400, 300); this.scene.add(sun);
    const mat = (v: string) => { const m = new THREE.MeshStandardMaterial({ roughness: 0.85 }); this.themed.push([m, v]); return m; };
    const box = (w: number, h: number, d: number, m: THREE.Material, x: number, y: number, z: number) => {
      const g = new THREE.BoxGeometry(w, h, d), mesh = new THREE.Mesh(g, m); mesh.position.set(x, y, z);
      mesh.add(new THREE.LineSegments(new THREE.EdgesGeometry(g, 25), INK)); return mesh;
    };
    // Plates: one per place, around its things, side by side along x.
    j.places.forEach((name, i) => {
      const ns = j.nodes.filter((n) => n.place === i);
      const x0 = Math.min(...ns.map((n) => n.x)) - 40, x1 = Math.max(...ns.map((n) => n.x)) + 40;
      const z0 = Math.min(...ns.map((n) => n.z)) - 45, z1 = Math.max(...ns.map((n) => n.z)) + 45;
      this.scene.add(box(x1 - x0, 4, z1 - z0, mat(i % 2 ? '--sunken' : '--sheet'), (x0 + x1) / 2, -2, (z0 + z1) / 2));
      const el = document.createElement('span'); el.className = 'place-tag'; el.textContent = name; this.layer.append(el);
      this.placeEls.push({ el, at: new THREE.Vector3(x0 + 4, 0, z1 - 4) });
    });
    // Things.
    for (const n of j.nodes) {
      const h = H[n.shape], m = mat(n.shape === 'server' ? '--role-process' : ROLES[n.role].token);
      const g = buildNode(n.shape, m, n.icon, () => { this.dirty = true; });
      g.position.set(n.x, 0, n.z);
      this.scene.add(g);
      this.nodeMeshes.set(n.id, g);
      this.top.set(n.id, new THREE.Vector3(n.x, h + (n.shape === 'router' ? 24 : 0), n.z));
      const el = document.createElement('span'); el.className = 'lbl'; el.style.setProperty('--c', `var(${ROLES[n.role].token})`);
      el.innerHTML = '<i></i>'; el.append(n.label); this.layer.append(el); this.labelEls.set(n.id, el);
    }
    // The whole route, faint; the current step, bold; the packet and a ring where work happens.
    const pts: THREE.Vector3[] = [];
    for (const s of j.steps) { for (const id of [s.from, s.to]) { const p = this.ground(id); if (!pts.length || !pts[pts.length - 1]!.equals(p)) pts.push(p); } }
    this.route = new THREE.Line(new THREE.BufferGeometry().setFromPoints(pts), new THREE.LineDashedMaterial({ color: 0x9e4316, dashSize: 6, gapSize: 6, transparent: true, opacity: 0.35 }));
    this.route.computeLineDistances(); this.scene.add(this.route);
    this.active = new THREE.Line(new THREE.BufferGeometry(), new THREE.LineBasicMaterial({ color: 0xe0703a }));
    this.scene.add(this.active);
    this.packet = new THREE.Mesh(new THREE.SphereGeometry(8, 20, 14), new THREE.MeshStandardMaterial({ color: 0xe0703a, emissive: 0xe0703a, emissiveIntensity: 0.3 }));
    this.scene.add(this.packet);
    this.ring = new THREE.Mesh(new THREE.TorusGeometry(26, 2.5, 8, 40), new THREE.MeshBasicMaterial({ color: 0xe0703a }));
    this.ring.rotation.x = Math.PI / 2; this.scene.add(this.ring);
    this.paint();
    this.fitBox.setFromObject(this.scene);
    this.center.copy(this.fitBox.getBoundingSphere(new THREE.Sphere()).center);
    // The room: a grid floor under the plates, as in Archboard. It is left out of the fit, so the board keeps its size.
    this.grid = new THREE.GridHelper(2400, 60, 0xffffff, 0xffffff);
    this.grid.position.set(this.center.x, -4.5, this.center.z); this.scene.add(this.grid); this.paintGrid();
    // The trip runs left to right across the screen (a front-top view a little to the side), using the wide board well.
    this.look();
    window.addEventListener('ga-theme', this.onTheme);
    window.addEventListener('keydown', this.onKey);
    const ro = new ResizeObserver(() => this.resize()); ro.observe(host); this.observers.push(ro);
    this.resize();
    const loop = () => { this.frame(); this.raf = requestAnimationFrame(loop); };
    this.raf = requestAnimationFrame(loop);
  }

  protected ground(id: string) { const t = this.top.get(id)!; return new THREE.Vector3(t.x, 3, t.z); }

  private paint() {
    for (const [m, v] of this.themed) m.color.set(token(v));
    INK.color.set(token('--edge'));
    if (this.grid) this.paintGrid();
  }

  private paintGrid() {
    // The grid's own colours are white; the material tints them to the theme's line colour.
    (this.grid.material as THREE.LineBasicMaterial).color.set(token('--line'));
    (this.grid.material as THREE.LineBasicMaterial).transparent = true;
    (this.grid.material as THREE.LineBasicMaterial).opacity = 0.7;
  }

  /** Put the camera where the view says: a front-top view from the side, or straight down; turned a quarter at a time. */
  private look() {
    const up = new THREE.Vector3(0, 1, 0), a = (this.turns * Math.PI) / 2;
    const dir = (this.flat ? new THREE.Vector3(0, 1, 0.0001) : new THREE.Vector3(0.32, 1.05, 1)).normalize().applyAxisAngle(up, a);
    this.camera.up.copy(this.flat ? new THREE.Vector3(0, 0, -1).applyAxisAngle(up, a) : up);
    this.camera.position.copy(this.center).add(dir.multiplyScalar(1000));
    this.camera.lookAt(this.center);
    this.camera.updateMatrixWorld();
    // The stickers turn with the view, so their icons stay upright on the screen.
    for (const g of this.nodeMeshes.values()) g.traverse((o) => { if (o.userData.sticker) o.rotation.z = a; });
    this.host.dataset.boardView = this.flat ? 'flat' : '3d'; this.host.dataset.boardTurns = String(this.turns % 4);
  }

  setFlat(flat: boolean) {
    this.flat = flat; this.look(); this.resize();
    this.tools.querySelectorAll<HTMLButtonElement>('[data-view]').forEach((b) => b.setAttribute('aria-pressed', String((b.dataset.view === 'flat') === flat)));
  }

  rotate() { this.turns += 1; this.look(); this.resize(); }

  private onKey = (e: KeyboardEvent) => {
    if (e.key.toLowerCase() !== 'r' || e.ctrlKey || e.metaKey || e.altKey || e.target instanceof HTMLInputElement) return;
    this.rotate();
  };

  resize() {
    const w = this.host.clientWidth, h = this.host.clientHeight;
    if (!w || !h) return;
    this.renderer.setSize(w, h, false);
    // Fit the board's projected box (with room for labels) into the canvas.
    const box = this.fitBox, corners: THREE.Vector3[] = [];
    for (const x of [box.min.x, box.max.x]) for (const y of [box.min.y, box.max.y + 30]) for (const z of [box.min.z, box.max.z]) corners.push(new THREE.Vector3(x, y, z));
    this.camera.updateMatrixWorld();
    const inv = this.camera.matrixWorldInverse, pts = corners.map((c) => c.clone().applyMatrix4(inv));
    const minX = Math.min(...pts.map((p) => p.x)), maxX = Math.max(...pts.map((p) => p.x)), minY = Math.min(...pts.map((p) => p.y)), maxY = Math.max(...pts.map((p) => p.y));
    const cx = (minX + maxX) / 2, cy = (minY + maxY) / 2, a = w / h, pad = 1.12;
    let hw = ((maxX - minX) / 2) * pad, hh = ((maxY - minY) / 2) * pad;
    if (hw / hh > a) hh = hw / a; else hw = hh * a;
    this.camera.left = cx - hw; this.camera.right = cx + hw; this.camera.top = cy + hh; this.camera.bottom = cy - hh;
    this.camera.updateProjectionMatrix();
    this.dirty = true;
  }

  /** Show one step: its things lit, its line drawn, the packet on its way. */
  step(i: number) {
    const s = this.j.steps[i]!;
    this.seg = [this.top.get(s.from)!.clone().setY(this.top.get(s.from)!.y + 10), this.top.get(s.to)!.clone().setY(this.top.get(s.to)!.y + 10)];
    this.active.geometry.dispose();
    this.active.geometry = new THREE.BufferGeometry().setFromPoints([this.ground(s.from), this.ground(s.to)]);
    this.segStart = performance.now();
    this.lit(new Set([s.from, s.to]));
    this.ring.position.copy(this.ground(s.to)).setY(2);
    this.dirty = true;
  }

  /** Light these things (label and block); everything else is plain. */
  protected lit(on: Set<string>) {
    for (const [id, el] of this.labelEls) el.classList.toggle('sel', on.has(id));
    for (const [id, g] of this.nodeMeshes) {
      g.traverse((o) => {
        const m = o as THREE.Mesh, mat = m.material as THREE.MeshStandardMaterial;
        if (!m.isMesh || !mat?.emissive) return;
        if (!m.userData.own) { m.material = mat.clone(); m.userData.own = true; this.themed.forEach((t) => { if (t[0] === mat) this.themed.push([m.material as THREE.MeshStandardMaterial, t[1]]); }); }
        const own = m.material as THREE.MeshStandardMaterial;
        own.emissive.set(on.has(id) ? 0xe0703a : 0x000000); own.emissiveIntensity = on.has(id) ? 0.28 : 0;
      });
    }
    this.dirty = true;
  }

  private frame() {
    const [a, b] = this.seg;
    const t = REDUCE ? 1 : Math.min(1, (performance.now() - this.segStart) / 1200);
    this.packet.position.lerpVectors(a, b, t);
    if (!REDUCE && t >= 1) this.ring.scale.setScalar(1 + 0.12 * Math.sin((performance.now() - this.segStart) / 260));
    if (t < 1 || !REDUCE) this.dirty = true;
    if (!this.dirty) return;
    this.dirty = false;
    this.renderer.render(this.scene, this.camera);
    const w = this.host.clientWidth, h = this.host.clientHeight, v = new THREE.Vector3();
    const place = (el: HTMLElement, p: THREE.Vector3, dy: number) => {
      v.copy(p).project(this.camera);
      el.style.left = `${((v.x + 1) / 2) * w}px`; el.style.top = `${((1 - v.y) / 2) * h + dy}px`;
    };
    for (const [id, el] of this.labelEls) { el.style.display = ''; el.classList.remove('below'); place(el, this.top.get(id)!, -12); }
    for (const { el, at } of this.placeEls) { el.style.display = ''; place(el, at, 18); }
    // A label that would cover another is hidden: the step's own things first, then the places, then the rest.
    const order = [...[...this.labelEls.values()].filter((e) => e.classList.contains('sel')), ...this.placeEls.map((p) => p.el), ...[...this.labelEls.values()].filter((e) => !e.classList.contains('sel'))];
    const kept: DOMRect[] = [];
    const hits = (r: DOMRect) => kept.some((k) => r.left < k.right + 4 && r.right > k.left - 4 && r.top < k.bottom + 2 && r.bottom > k.top - 2);
    const idOf = new Map([...this.labelEls].map(([id, el]) => [el, id]));
    for (const el of order) {
      let r = el.getBoundingClientRect();
      if (hits(r) && el.classList.contains('sel')) {
        // The step's own label never disappears: it moves below its thing instead.
        const id = idOf.get(el)!, t = this.top.get(id)!;
        el.classList.add('below'); place(el, new THREE.Vector3(t.x, 0, t.z), 12); r = el.getBoundingClientRect();
      }
      if (hits(r)) el.style.display = 'none'; else kept.push(r);
    }
  }

  dispose() {
    cancelAnimationFrame(this.raf);
    window.removeEventListener('ga-theme', this.onTheme);
    window.removeEventListener('keydown', this.onKey);
    this.observers.forEach((o) => o.disconnect());
    this.renderer.dispose(); this.renderer.forceContextLoss(); this.renderer.domElement.remove(); this.layer.remove(); this.tools.remove();
  }
}
