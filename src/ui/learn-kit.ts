// What the two "learn" pages share (SPEC decision 21): people drawn as simple bodies from joint angles, a laptop seen
// from the side, arrows that show which way data moves, the panel frames, and the page frame (ribbon, picture, card).
// The drawing is SVG in a fixed 860 x 600 box, scaled to fit; every word comes from src/content/learn.ts.
// SVG classes start with "s-" so they never meet the app's own .lbl, .board or .ribbon.
import { esc } from './common.ts';

export const REDUCED = () => matchMedia('(prefers-reduced-motion: reduce)').matches;

/* ---------------------------------------------------------------- measuring */
const meas = document.createElement('canvas').getContext('2d');
/** The width of a label in its own font, so chips and boxes fit their words. */
export function textW(t: string, font = '700 12px "IBM Plex Sans", "Segoe UI", sans-serif'): number {
  if (!meas) return t.length * 7;
  meas.font = font;
  return meas.measureText(t).width;
}
let measurer: SVGPathElement | null = null;
function pathTool(): SVGPathElement {   // an off-screen path, to find points and directions along an arrow
  if (measurer?.isConnected) return measurer;
  const NS = 'http://www.w3.org/2000/svg', svg = document.createElementNS(NS, 'svg'), path = document.createElementNS(NS, 'path');
  svg.setAttribute('width', '0'); svg.setAttribute('height', '0'); svg.setAttribute('aria-hidden', 'true');
  svg.style.position = 'absolute';
  svg.append(path); document.body.append(svg);
  return (measurer = path);
}

/* ---------------------------------------------------------------- arrows: a line, a small tip, chevrons, travelling dots */
export const ARROW_DEFS = `<defs><marker id="s-ah" viewBox="0 0 10 10" refX="9" refY="5" markerUnits="userSpaceOnUse" markerWidth="8" markerHeight="8" orient="auto-start-reverse"><path d="M0 0 L10 5 L0 10 z" style="fill: var(--path)"/></marker></defs>`;
/** An arrow along the path d with its label in a pill at `at`. A check ("looks") is dotted and carries no data, so no dots travel on it. */
export function flowPath(d: string, label: string, at: [number, number], looks = false): string {
  const w = label.length * 7.4 + 14, p = pathTool();
  p.setAttribute('d', d);
  const len = p.getTotalLength();
  let marks = '';
  for (const f of len < 70 ? [0.45] : len < 200 ? [0.33, 0.66] : [0.3, 0.5, 0.7]) {   // chevrons show the direction even without motion
    const a = p.getPointAtLength(len * f), b = p.getPointAtLength(len * f + 1);
    const ang = Math.atan2(b.y - a.y, b.x - a.x) * 180 / Math.PI;
    marks += `<path class="s-chev" d="M-3 -4 L2 0 L-3 4" transform="translate(${a.x.toFixed(1)} ${a.y.toFixed(1)}) rotate(${ang.toFixed(1)})"/>`;
  }
  if (!looks && !REDUCED())   // two dots travel from the source to the destination
    for (const b of ['0s', '-0.9s']) marks += `<circle class="s-dot" r="3"><animateMotion dur="1.8s" begin="${b}" repeatCount="indefinite" path="${d}"/></circle>`;
  return `<path class="s-flow${looks ? ' looks' : ''}" d="${d}" marker-end="url(#s-ah)"/>${marks}` +
         `<rect class="s-pill" x="${at[0] - w / 2}" y="${at[1] - 11}" width="${w}" height="18" rx="9"/><text class="s-pill-t" x="${at[0]}" y="${at[1] + 2}" text-anchor="middle">${esc(label)}</text>`;
}

/* ---------------------------------------------------------------- frames */
export const panel = (x: number, y: number, w: number, h: number) =>
  `<rect class="s-drop" x="${x + 3}" y="${y + 3}" width="${w}" height="${h}" rx="12"/><rect class="s-panel" x="${x}" y="${y}" width="${w}" height="${h}" rx="12"/>`;

/* ---------------------------------------------------------------- people: a skeleton posed from joint angles */
type Pt = [number, number];
const L = { torso: 50, neck: 5, head: 12, ua: 27, fa: 25, th: 37, sh: 40 };
const POSES = {
  stand:     { torso: 0,  arm: [8, 4],   farArm: [-8, -12], leg: [4, 0],  farLeg: [-5, -3] },
  standType: { torso: 12, arm: [32, 82], farArm: [26, 76],  leg: [3, 0],  farLeg: [-4, -2] },
  sitType:   { torso: 14, arm: [38, 78], farArm: [32, 72],  leg: [88, 6], farLeg: [84, 2] },
  sitPhone:  { torso: 6,  arm: [26, 108], farArm: [20, 102], leg: [86, 8], farLeg: [80, 4] },
} satisfies Record<string, { torso: number; arm: Pt; farArm: Pt; leg: Pt; farLeg: Pt }>;
export type Pose = keyof typeof POSES;
export type CastWho = 'dara' | 'tech' | 'sora' | 'vannak' | 'clerk' | 'volunteer' | 'sibling' | 'admin';
const rad = (d: number) => d * Math.PI / 180;

const CAST_COLORS: Record<CastWho, { s: string; sf: string; l: string; lf: string }> = {
  dara:      { s: '--p-dara',   sf: '--p-dara-far',   l: '--p-dara-legs',   lf: '--p-dara-legs-far' },
  tech:      { s: '--p-tech',   sf: '--p-tech-far',   l: '--p-tech-legs',   lf: '--p-tech-legs-far' },
  sora:      { s: '--p-sora',   sf: '--p-sora-far',   l: '--p-sora-legs',   lf: '--p-sora-legs-far' },
  vannak:    { s: '--p-vannak', sf: '--p-vannak-far', l: '--p-vannak-legs', lf: '--p-vannak-legs-far' },
  clerk:     { s: '--p-tech',   sf: '--p-tech-far',   l: '--p-dara-legs',   lf: '--p-dara-legs-far' },
  volunteer: { s: '--p-sora',   sf: '--p-sora-far',   l: '--p-tech-legs',   lf: '--p-tech-legs-far' },
  sibling:   { s: '--p-sora',   sf: '--p-sora-far',   l: '--p-vannak-legs', lf: '--p-vannak-legs-far' },
  admin:     { s: '--p-tech',   sf: '--p-tech-far',   l: '--p-tech-legs',   lf: '--p-tech-legs-far' },
};

const CAST_HAIR: Record<CastWho, string> = {
  dara:      'M -13 3 C -15 -9 -7 -16 1 -15 C 9 -14 14 -8 13 -2 C 8 -6 3 -8 -2 -7 C -4 -2 -5 4 -6 11 C -10 12 -13 8 -13 3 Z',
  tech:      'M -12 -1 C -13 -10 -6 -15 1 -14.5 C 8 -14 12 -10 12.5 -5 C 6 -9 -1 -9 -5 -6 C -7 -4 -8 -2 -9 1 Z',
  sora:      'M -13 5 C -14 -8 -7 -15 1 -15 C 9 -14 13 -9 12 -3 C 7 -7 2 -8 -3 -6 C -6 -2 -7 5 -7 12 C -11 12 -13 9 -13 5 Z',
  vannak:    'M -12 -1 C -13 -11 -7 -16 0 -16 L 5 -13 L 9 -15 C 12 -12 13 -8 12 -4 C 7 -8 1 -9 -4 -6 C -7 -4 -8 -2 -9 1 Z',
  clerk:     'M -12 0 C -13 -10 -6 -15 1 -15 C 8 -14 12 -9 12 -4 C 6 -8 0 -8 -5 -5 C -7 -3 -8 -1 -9 2 Z',
  volunteer: 'M -13 1 C -14 -10 -7 -15 1 -15 C 9 -14 13 -8 12 -3 C 6 -7 0 -8 -5 -5 C -8 -2 -9 2 -10 5 Z',
  sibling:   'M -12 2 C -14 -9 -7 -15 1 -15 C 9 -14 13 -8 12 -2 C 7 -6 1 -7 -4 -5 C -7 -2 -8 2 -9 6 Z',
  admin:     'M -12 -1 C -13 -10 -6 -15 1 -14.5 C 8 -14 12 -10 12.5 -5 C 6 -9 -1 -9 -5 -6 C -7 -4 -8 -2 -9 1 Z',
};

/** A person in profile: x, y is the hip; f is the way they face (1 right, -1 left); the name stands under the floor. */
export function person(o: { x: number; y: number; f: 1 | -1; pose: Pose; who: CastWho; name: string; floor: number; phone?: boolean; scale?: number }): string {
  const p = POSES[o.pose], f = o.f, P: Pt = [o.x, o.y];
  const up = (t: number, len: number, from: Pt): Pt => [from[0] + Math.sin(rad(t)) * len * f, from[1] - Math.cos(rad(t)) * len];
  const dn = (a: number, len: number, from: Pt): Pt => [from[0] + Math.sin(rad(a)) * len * f, from[1] + Math.cos(rad(a)) * len];
  const Sh = up(p.torso, L.torso, P), H = up(p.torso, L.torso + L.neck + L.head, P);
  const limb = (from: Pt, a: Pt, l1: number, l2: number): Pt[] => { const m = dn(a[0], l1, from); return [from, m, dn(a[1], l2, m)]; };
  const arm = limb(Sh, p.arm, L.ua, L.fa), farArm = limb(Sh, p.farArm, L.ua, L.fa);
  const leg = limb(P, p.leg, L.th, L.sh), farLeg = limb(P, p.farLeg, L.th, L.sh);
  const end = (a: Pt[]) => a[a.length - 1]!;
  const pts = (a: Pt[]) => a.map((q) => q.map((v) => v.toFixed(1)).join(' ')).join(' L');
  const c = CAST_COLORS[o.who];
  const cap = (a: Pt[], col: string, w: number) =>
    `<path d="M${pts(a)}" fill="none" stroke="var(--edge)" stroke-width="${w + 3.5}" stroke-linecap="round" stroke-linejoin="round"/>` +
    `<path d="M${pts(a)}" fill="none" stroke="var(${col})" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"/>`;
  const shoe = (q: Pt) => `<ellipse cx="${q[0] + 5 * f}" cy="${q[1] + 3}" rx="8" ry="4" fill="var(--edge)"/>`;
  const hand = (q: Pt) => `<circle cx="${q[0]}" cy="${q[1]}" r="4.6" fill="var(--p-skin)" stroke="var(--edge)" stroke-width="1.6"/>`;
  let body = shoe(end(farLeg)) + cap(farLeg, c.lf, 9) + cap(farArm, c.sf, 8.5) + hand(end(farArm));
  body += cap([Sh, P], c.s, 24) + shoe(end(leg)) + cap(leg, c.l, 9.5);
  body += `<circle cx="${H[0]}" cy="${H[1]}" r="${L.head}" fill="var(--p-skin)" stroke="var(--edge)" stroke-width="2"/>`;
  body += `<path d="${CAST_HAIR[o.who]}" transform="translate(${H[0]} ${H[1]}) scale(${f} 1)" fill="var(--p-hair)" stroke="var(--edge)" stroke-width="1.4"/>`;
  if (o.who === 'sora') {   // small hair tie / ponytail dot
    body += `<circle cx="${H[0] - 13 * f}" cy="${H[1] + 3}" r="4.5" fill="var(--p-hair)" stroke="var(--edge)" stroke-width="1.4"/>`;
  }
  if (o.who === 'volunteer' || o.who === 'admin') {   // simple glasses
    body += `<circle cx="${H[0] + 6 * f}" cy="${H[1] - 1}" r="3.8" fill="none" stroke="var(--edge)" stroke-width="1.3"/>`;
  }
  const hEnd = end(arm);
  body += cap(arm, c.s, 9) + hand(hEnd);
  if (o.phone) {
    const px = hEnd[0] + 5 * f, py = hEnd[1] - 10;
    body += `<rect x="${px - 3}" y="${py}" width="6" height="19" rx="1.8" transform="rotate(${f > 0 ? -14 : 14} ${px} ${py + 9})" fill="var(--edge)"/>` +
            `<rect x="${px - 1.5}" y="${py + 2.5}" width="3" height="13" rx="0.8" transform="rotate(${f > 0 ? -14 : 14} ${px} ${py + 9})" fill="#7FB2E5"/>`;
  }
  body += `<circle cx="${H[0] + 6 * f}" cy="${H[1] - 1}" r="1.6" fill="var(--edge)"/>`;
  if (o.who === 'tech' || o.who === 'clerk' || o.who === 'admin') {   // lanyard badge tells staff/admin apart
    const a = up(p.torso, 3, Sh), b: Pt = [Sh[0] + 9 * f, Sh[1] + 15];
    body += `<path d="M${a[0]} ${a[1]} L${b[0]} ${b[1] - 4}" stroke="var(--edge)" stroke-width="1.6"/>` +
            `<rect x="${b[0] - 4}" y="${b[1] - 4}" width="8" height="11" rx="1.5" fill="var(--sheet)" stroke="var(--edge)" stroke-width="1.6"/>`;
  }
  const inner = o.scale && o.scale !== 1
    ? `<g transform="translate(${o.x} ${o.floor}) scale(${o.scale}) translate(${-o.x} ${-o.floor})">${body}</g>`
    : body;
  return `<g>${inner}<text class="s-lbl" x="${o.x}" y="${o.floor + 15}" text-anchor="middle">${esc(o.name)}</text></g>`;
}

/** A laptop seen from the side: a thin base and a screen tilted back; dir is the side the screen faces. */
export function laptopSide(base: Pt, dir: 1 | -1): { svg: string; screen: Pt; base: Pt } {
  const [x0, y0] = base, w = 58, hingeX = dir > 0 ? x0 : x0 + w;
  const top: Pt = [hingeX - Math.sin(rad(12)) * 46 * dir, y0 - Math.cos(rad(12)) * 46];
  return {
    svg: `<rect x="${x0}" y="${y0 - 2}" width="${w}" height="6" rx="2" fill="var(--metal)" stroke="var(--edge)" stroke-width="1.6"/>` +
         `<path d="M${hingeX} ${y0} L${top[0]} ${top[1]}" stroke="var(--edge)" stroke-width="5" stroke-linecap="round"/>` +
         `<path d="M${hingeX + 3 * dir} ${y0 - 4} L${top[0] + 3 * dir} ${top[1] + 4}" stroke="#7FB2E5" stroke-width="2" stroke-linecap="round"/>`,
    screen: [(hingeX + top[0]) / 2, (y0 + top[1]) / 2], base: [x0 + w / 2, y0 + 4],
  };
}

/** The situation panel's scene is drawn 12 % larger about the floor's middle; sc() maps a point to the picture. */
const K = 1.12, C: Pt = [200, 268];
export const SCENE_T = `translate(${C[0]} ${C[1]}) scale(${K}) translate(${-C[0]} ${-C[1]})`;
export const sc = (q: Pt): Pt => [C[0] + (q[0] - C[0]) * K, C[1] + (q[1] - C[1]) * K];

/** The computer-shop counter with its shelf (both pages start there). */
export function shopCounter(): string {
  let g = `<line x1="40" y1="96" x2="212" y2="96" stroke="var(--edge)" stroke-width="3"/>`;
  for (const [x, w, h] of [[46, 34, 30], [86, 44, 22], [136, 30, 34], [172, 34, 26]] as const)
    g += `<rect x="${x}" y="${96 - h}" width="${w}" height="${h}" rx="2" fill="var(--sunken)" stroke="var(--edge)" stroke-width="1.6"/>`;
  return g;
}
export const COUNTER = `<rect x="186" y="186" width="144" height="82" fill="var(--sheet)" stroke="var(--edge)" stroke-width="2"/>` +
  `<rect x="180" y="180" width="156" height="8" rx="2" fill="var(--sunken)" stroke="var(--edge)" stroke-width="2"/>`;

/* ---------------------------------------------------------------- the page frame */
export interface FrameText { ribbonLabel: string; note: string }
/** The working area: a ribbon of parts, the picture on the left, one step's card on the right. */
export function frame(t: FrameText): string {
  return `<main class="learn" id="main" tabindex="-1">
    <ol class="lr-ribbon" id="ribbon" aria-label="${esc(t.ribbonLabel)}"></ol>
    <div class="lr-stage">
      <section class="lr-board" aria-label="The picture"><svg id="pic" viewBox="0 0 860 600" role="img" aria-labelledby="pic-title"><title id="pic-title"></title></svg>
        <div class="lr-crops" id="crops" aria-hidden="true"></div></section>
      <aside class="lr-card">
        <p class="lr-count" id="count"></p>
        <h2 id="title" tabindex="-1"></h2>
        <p class="lr-what" id="what"></p>
        <p class="lr-example" id="example" hidden></p>
        <div class="lr-hook" id="hook" hidden></div>
        <div class="lr-controls" id="controls"></div>
        <p class="lr-readout" id="readout" aria-live="polite"></p>
        <dl class="lr-words" id="words"></dl>
        <nav class="lr-nav" aria-label="Steps">
          <button class="btn" type="button" id="back">Back</button>
          <div class="lr-dots" id="dots"></div>
          <button class="btn btn--primary" type="button" id="next">Next</button>
        </nav>
        <p class="note">${esc(t.note)} <a href="#/credits">Photos, sizes and licences</a></p>
      </aside>
    </div>
  </main>`;
}
/** On a phone the one drawing is shown as full-width crops (each an SVG that reuses the drawing), so its words stay readable. */
export const crops = (boxes: string[]) => boxes.map((vb) => `<svg viewBox="${vb}"><use href="#s-art"/></svg>`).join('');
export const wordsHtml = (w: [string, string][]) => w.map(([t, m]) => `<div><dt>${esc(t)}</dt><dd>${esc(m)}</dd></div>`).join('');
