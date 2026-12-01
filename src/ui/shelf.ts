// The home page (SPEC decisions 22 & 24): a first-visit path, the devices to take apart, and every other lesson grouped
// by topic in ordered sequence. One screen from 1280 x 720 up: the topics are tabs, one topic's cards at a time.
import { DEVICES } from '../content/devices.ts';
import { cardMeta, HOME, KIND_NAME, START_HERE, TOPICS, type Topic, type TopicCard } from '../content/topics.ts';
import { PARTS } from '../content/parts.ts';
import type { Device, Role } from '../content/types.ts';
import { href } from '../router.ts';
import { buildDevice } from '../three/models.ts';
import { snapshot, webglAvailable } from '../three/stage.ts';
import { esc, FOOT, roleColor, topBar, wireTopBar, type View } from './common.ts';

// Thumbnails are drawn once per visit (and again when the theme changes).
const thumbs = new Map<string, string>();
const THUMB_VIEW: Partial<Record<Device['id'], { view: [number, number, number]; apart: number }>> = {
  iphone: { view: [-0.35, -1, -0.65], apart: 0 },   // from the back: the camera layouts differ
  galaxy: { view: [-0.35, -1, -0.65], apart: 0 },
  laptop: { view: [0.8, 0.75, 1], apart: 0.35 },
  legion: { view: [0.8, 0.75, 1], apart: 0 },
  pc: { view: [0.6, 0.8, 1], apart: 0.4 },
  router: { view: [0.9, 0.8, 1], apart: 0 },
  printer: { view: [0.75, 0.72, 1], apart: 0 },
  laser: { view: [0.75, 0.68, 1], apart: 0 },
};
function thumb(d: Device) {
  if (!thumbs.has(d.id)) { const t = THUMB_VIEW[d.id]; thumbs.set(d.id, snapshot(buildDevice(d.id), t?.view ?? d.view, 300, 180, t?.apart ?? 0)); }
  return thumbs.get(d.id)!;
}
window.addEventListener('ga-theme', () => thumbs.clear());

function roles(d: Device): Role[] {
  const seen = new Set<Role>();
  for (const id of d.parts) seen.add(PARTS[id]!.role);
  return [...seen];
}

/** One ordered lesson card: its sequence number, kind, length, title, and plain summary. */
function card(c: TopicCard, idx: number): string {
  const m = cardMeta(c);
  if (!m) return '';
  return `<li><a class="jcard" data-kind="${c.kind}" href="${m.href}"><span class="jhead"><span class="tag">${idx + 1} · ${esc(KIND_NAME[c.kind])}</span>${m.count ? `<span class="count">${esc(m.count)}</span>` : ''}</span>` +
    `<b title="${esc(m.title)}">${esc(m.title)}</b><span title="${esc(m.summary)}">${esc(m.summary)}</span></a></li>`;
}

// A job's colour for its topic; a topic that is not a job (Software, Cloud) has a hollow dot and the app's green when picked.
const topicColor = (t: Topic) => (t.role ? roleColor(t.role) : 'var(--sheet)');
const topicPicked = (t: Topic) => (t.role ? roleColor(t.role) : 'var(--marker)');

export function shelf(root: HTMLElement, topic: string | null = null, section: 'devices' | null = null): View {
  const gl = webglAvailable();
  const chosen = TOPICS.find((t) => t.id === topic) ?? TOPICS[0]!;
  const startHref = (to: (typeof START_HERE)[number]['to']) =>
    'device' in to ? href({ view: 'device', device: to.device, part: null, photo: !gl })
      : 'journey' in to ? href({ view: 'journey', journey: to.journey, step: 1 })
      : href({ view: 'learn', page: to.learn, step: '1.1' });

  root.innerHTML = `${topBar('', `<a class="btn btn--sm btn--ghost" href="#/credits">Credits</a>`, true)}
  <main class="shelf" id="main" tabindex="-1">
    <section class="hello">
      <div class="hello-txt"><h1>${esc(HOME.title)}</h1><p class="lede">${esc(HOME.lede)}</p></div>
      <nav class="start" aria-labelledby="h-start"><h2 id="h-start">${esc(HOME.start)}</h2>
        <ol>${START_HERE.map((s, i) => `<li><a href="${startHref(s.to)}"><span class="n" aria-hidden="true">${i + 1}</span>${esc(s.label)}</a></li>`).join('')}</ol></nav>
    </section>
    <section aria-labelledby="h-dev" id="devices">
      <div class="sec-head"><h2 id="h-dev">${esc(HOME.devices)}</h2><a class="btn btn--sm" href="${href({ view: 'compare', part: null })}">${esc(HOME.compare)}</a></div>
      <ul class="devices">${DEVICES.map((d) => `<li><a class="device" href="${href({ view: 'device', device: d.id, part: null, photo: !gl })}" title="${esc(d.blurb)}">
        <span class="thumb">${gl ? `<img alt="" data-thumb="${d.id}">` : ''}</span>
        <span class="txt"><b>${esc(d.name)}</b><span class="product">${esc(d.product ?? '')}</span>
        <span class="count">${d.parts.length} parts · ${roles(d).length} jobs</span></span></a></li>`).join('')}</ul>
    </section>
    <section aria-labelledby="h-top" id="topics" class="topics">
      <div class="tabs-row"><h2 id="h-top">${esc(HOME.topics)}</h2>
        <div class="tabs topic-tabs" role="tablist" aria-label="${esc(HOME.topics)}">${TOPICS.map((t) => `<button class="tab" role="tab" type="button" id="tab-${t.id}"
          aria-controls="panel-${t.id}" aria-selected="${t === chosen}" tabindex="${t === chosen ? 0 : -1}" style="--c: ${topicColor(t)}; --sel: ${topicPicked(t)}"><i aria-hidden="true"></i>${esc(t.name)}<span class="n">${t.cards.length}</span></button>`).join('')}</div></div>
      ${TOPICS.map((t) => `<div class="topic-panel" id="panel-${t.id}" role="tabpanel" aria-labelledby="tab-${t.id}"${t === chosen ? '' : ' hidden'}>
        <p class="topic-intro">${esc(t.intro)}</p><ul class="journeys">${t.cards.map((c, i) => card(c, i)).join('')}</ul></div>`).join('')}
    </section>
  </main>${FOOT}`;
  wireTopBar(root);

  // Draw the thumbnails after the page is on screen, one per frame, so the home page shows at once.
  let cancelled = false;
  const imgs = [...root.querySelectorAll<HTMLImageElement>('img[data-thumb]')];
  const next = () => {
    if (cancelled) return;
    const img = imgs.shift(); if (!img) return;
    img.src = thumb(DEVICES.find((x) => x.id === img.dataset.thumb)!);
    requestAnimationFrame(next);
  };
  if (gl) requestAnimationFrame(next);

  // The topics are tabs: a click or the arrow keys pick one; the address follows, so a topic can be linked to.
  const tabs = [...root.querySelectorAll<HTMLButtonElement>('.topic-tabs .tab')];
  const pick = (t: HTMLButtonElement, focus = false) => {
    for (const x of tabs) {
      const on = x === t;
      x.setAttribute('aria-selected', String(on)); x.tabIndex = on ? 0 : -1;
      root.querySelector<HTMLElement>(`#${x.getAttribute('aria-controls')}`)!.hidden = !on;
    }
    history.replaceState(null, '', href({ view: 'shelf', topic: t.id.slice(4) }));
    if (focus) t.focus();
  };
  tabs.forEach((t, k) => {
    t.addEventListener('click', () => pick(t));
    t.addEventListener('keydown', (e) => {
      const to = e.key === 'ArrowRight' ? tabs[(k + 1) % tabs.length] : e.key === 'ArrowLeft' ? tabs[(k + tabs.length - 1) % tabs.length]
        : e.key === 'Home' ? tabs[0] : e.key === 'End' ? tabs[tabs.length - 1] : null;
      if (to) { e.preventDefault(); pick(to, true); }
    });
  });
  // On phones (where the page scrolls), land on the requested section.
  if (section === 'devices' && document.documentElement.scrollHeight > innerHeight + 1) root.querySelector('#devices')?.scrollIntoView();
  if (topic && document.documentElement.scrollHeight > innerHeight + 1) root.querySelector('#topics')?.scrollIntoView();
  return { dispose: () => { cancelled = true; } };
}
