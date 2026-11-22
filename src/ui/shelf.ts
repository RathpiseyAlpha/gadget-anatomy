// The device shelf (home): the devices, each pictured from its 3D model, and the two-phone comparison.
import { DEVICES } from '../content/devices.ts';
import { JOURNEYS, SEA_JOURNEYS } from '../content/journeys.ts';
import { SCENES } from '../content/scenes.ts';

// The undersea cable material has its own tab: a map of example routes and two journeys.
const SEA_SCENE = 'undersea';
import { PARTS } from '../content/parts.ts';
import type { Device, Role } from '../content/types.ts';
import { href } from '../router.ts';
import { buildDevice } from '../three/models.ts';
import { snapshot, webglAvailable } from '../three/stage.ts';
import { esc, FOOT, topBar, wireTopBar, type View } from './common.ts';

// Thumbnails are drawn once per visit (and again when the theme changes, for the outlines).
const thumbs = new Map<string, string>();
const THUMB_VIEW: Record<Device['id'], { view: [number, number, number]; apart: number }> = {
  iphone: { view: [-0.35, -1, -0.65], apart: 0 },   // from the back: the camera layouts differ
  galaxy: { view: [-0.35, -1, -0.65], apart: 0 },
  laptop: { view: [0.8, 0.75, 1], apart: 0.35 },
  legion: { view: [0.8, 0.75, 1], apart: 0 },
  pc: { view: [0.6, 0.8, 1], apart: 0.4 },
  router: { view: [0.9, 0.8, 1], apart: 0 },
};
function thumb(d: Device) {
  if (!thumbs.has(d.id)) { const t = THUMB_VIEW[d.id]; thumbs.set(d.id, snapshot(buildDevice(d.id), t.view, 300, 180, t.apart)); }
  return thumbs.get(d.id)!;
}
window.addEventListener('ga-theme', () => thumbs.clear());

function roles(d: Device): Role[] {
  const seen = new Set<Role>();
  for (const id of d.parts) seen.add(PARTS[id]!.role);
  return [...seen];
}

export function shelf(root: HTMLElement): View {
  const gl = webglAvailable();
  root.innerHTML = `${topBar('', `<a class="btn btn--sm btn--ghost" href="#/credits">Credits</a>`, true)}
  <main class="shelf" id="main" tabindex="-1">
    <section class="hello">
      <h1>Open it up.</h1>
      <p class="lede">Take apart the devices you use every day, then follow what they do out to the internet.</p>
    </section>
    <section aria-labelledby="h-dev"><h2 id="h-dev">Devices</h2>
      <ul class="devices">${DEVICES.map((d) => `<li><a class="device" href="${href({ view: 'device', device: d.id, part: null, photo: !gl })}">
        <span class="thumb">${gl ? `<img alt="" data-thumb="${d.id}">` : ''}</span>
        <span class="txt"><b>${esc(d.name)}</b><span class="product" title="${esc(d.product ?? '')}">${esc(d.product ?? '')}</span><span>${esc(d.blurb)}</span>
        <span class="count">${d.parts.length} parts · ${roles(d).length} jobs</span></span></a></li>`).join('')}</ul>
    </section>
    <section aria-labelledby="h-jrn" id="journeys">
      <div class="tabs-row"><h2 id="h-jrn">Follow it out</h2>
        <div class="tabs" role="tablist" aria-label="What to follow">
          <button class="tab" role="tab" type="button" id="tab-j" aria-selected="true" aria-controls="panel-j">Journeys</button>
          <button class="tab" role="tab" type="button" id="tab-n" aria-selected="false" aria-controls="panel-n" tabindex="-1">Networks</button>
          <button class="tab" role="tab" type="button" id="tab-s" aria-selected="false" aria-controls="panel-s" tabindex="-1">Under the sea</button></div></div>
      <div id="panel-j" role="tabpanel" aria-labelledby="tab-j"><ul class="journeys">${JOURNEYS.filter((j) => !SEA_JOURNEYS.includes(j.id)).map((j) => `<li><a class="jcard" href="${href({ view: 'journey', journey: j.id, step: 1 })}">
        <span class="jhead"><span class="tag">${esc(j.topic)}</span><span class="count">${j.steps.length} steps</span></span><b>${esc(j.title)}</b><span>${esc(j.summary)}</span></a></li>`).join('')}
        <li><a class="jcard jcard--cmp" href="${href({ view: 'compare', part: null })}"><span class="jhead"><span class="tag">How it fits together</span><span class="count">Compare</span></span><b>Two phones, same parts</b><span>An iPhone and an Android phone taken apart side by side. Pick a part and it lights up on both.</span></a></li></ul></div>
      <div id="panel-n" role="tabpanel" aria-labelledby="tab-n" hidden><ul class="journeys">${SCENES.filter((sc) => sc.id !== SEA_SCENE).map((sc) => `<li><a class="jcard" href="${href({ view: 'scene', scene: sc.id, layers: [] })}">
        <span class="jhead"><span class="tag">${esc(sc.size.split(',')[0]!)}</span><span class="count">${sc.layers.length} layers</span></span><b>${esc(sc.title)}</b><span>${esc(sc.summary)}</span></a></li>`).join('')}</ul></div>
      <div id="panel-s" role="tabpanel" aria-labelledby="tab-s" hidden><ul class="journeys">${SCENES.filter((sc) => sc.id === SEA_SCENE).map((sc) => `<li><a class="jcard" href="${href({ view: 'scene', scene: sc.id, layers: [] })}">
        <span class="jhead"><span class="tag">Map</span><span class="count">${sc.layers.length} layers</span></span><b>${esc(sc.title)}</b><span>${esc(sc.summary)}</span></a></li>`).join('')}${JOURNEYS.filter((j) => SEA_JOURNEYS.includes(j.id)).map((j) => `<li><a class="jcard" href="${href({ view: 'journey', journey: j.id, step: 1 })}">
        <span class="jhead"><span class="tag">${esc(j.topic)}</span><span class="count">${j.steps.length} steps</span></span><b>${esc(j.title)}</b><span>${esc(j.summary)}</span></a></li>`).join('')}</ul></div>
    </section>
  </main>${FOOT}`;
  wireTopBar(root);
  // Draw the thumbnails after the page is on screen, one per frame, so the shelf shows at once.
  let cancelled = false;
  const imgs = [...root.querySelectorAll<HTMLImageElement>('img[data-thumb]')];
  const next = () => {
    if (cancelled) return;
    const img = imgs.shift(); if (!img) return;
    const d = DEVICES.find((x) => x.id === img.dataset.thumb)!;
    img.src = thumb(d);
    requestAnimationFrame(next);
  };
  if (gl) requestAnimationFrame(next);
  // Journeys and Networks share one row of cards, so the page stays one screen: two tabs, arrow keys move between them.
  const tabs = [...root.querySelectorAll<HTMLButtonElement>('.tab')];
  const pick = (t: HTMLButtonElement, focus = false) => {
    for (const x of tabs) {
      const on = x === t;
      x.setAttribute('aria-selected', String(on)); x.tabIndex = on ? 0 : -1;
      root.querySelector<HTMLElement>(`#${x.getAttribute('aria-controls')}`)!.hidden = !on;
    }
    if (focus) t.focus();
  };
  tabs.forEach((t, k) => {
    t.addEventListener('click', () => pick(t));
    t.addEventListener('keydown', (e) => {
      const to = e.key === 'ArrowRight' ? tabs[(k + 1) % tabs.length] : e.key === 'ArrowLeft' ? tabs[(k + tabs.length - 1) % tabs.length] : null;
      if (to) { e.preventDefault(); pick(to, true); }
    });
  });
  if (location.hash.startsWith('#/networks')) pick(tabs[1]!);
  if (location.hash.startsWith('#/undersea')) pick(tabs[2]!);
  if (location.hash.startsWith('#/journeys') || location.hash.startsWith('#/networks') || location.hash.startsWith('#/undersea')) { if (document.documentElement.scrollHeight > innerHeight + 1) root.querySelector('#journeys')?.scrollIntoView(); }
  return { dispose: () => { cancelled = true; } };
}
