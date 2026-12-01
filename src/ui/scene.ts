// A network scene: 45-degree isometric board on the left, and on the right one idea at a time with key takeaways,
// medium legend, and a live synchronized hop trail when Packets is turned on.
import { LAYER_NAMES, sceneById, type SceneLayerId } from '../content/scenes.ts';
import { backTo, topicOf } from '../content/topics.ts';
import { href } from '../router.ts';
import { SceneBoard } from '../three/scene.ts';
import { webglAvailable } from '../three/stage.ts';
import { backLink, esc, NOTE, topBar, topicStepper, wireTopBar, type View } from './common.ts';

export function scene(root: HTMLElement, id: string, asked: string[]): View {
  const sc = sceneById(id);
  if (!sc) { location.hash = '#/networks'; return { dispose() {} }; }
  const home = topicOf((c) => c.kind === 'scene' && c.id === sc.id);   // back to the topic it sits in (SPEC decisions 22 & 24)
  const back = home ? { hash: href({ view: 'shelf', topic: home.topic.id }), text: backTo(home.topic) } : { hash: '#/', text: 'Back to Home' };
  const crumb = home ? home.topic.name : 'Networks';
  const order = sc.layers.map((l) => l.id);
  const on = new Set<SceneLayerId>(['devices']);
  for (const l of asked) if ((order as string[]).includes(l)) on.add(l as SceneLayerId);
  let focus: SceneLayerId = [...order].reverse().find((l) => on.has(l)) ?? 'devices';
  const dupLabels = new Set(sc.nodes.map((n) => n.label).filter((l, idx, a) => a.indexOf(l) !== idx));
  const nodeLabel = (nid: string) => {
    const n = sc.nodes.find((x) => x.id === nid);
    if (!n) return nid;
    return dupLabels.has(n.label) ? (sc.places[n.place] ?? n.label) : n.label;
  };

  root.innerHTML = `${topBar(`<h1 class="title">${esc(sc.title)}<small>${esc(sc.size)}</small></h1>`, backLink(back.hash, back.text), false, crumb)}
  <main class="journey" id="main" tabindex="-1">
    <ol class="ribbon" aria-label="Where this network reaches">${sc.places.map((p) => `<li>${esc(p)}</li>`).join('')}</ol>
    <div class="journey-body">
      <section class="board" aria-label="Map of the network"><div class="stage" id="board"></div></section>
      <aside class="side"><div class="narr">
        <p class="step-count" id="count" aria-live="polite"></p>
        <h2 id="stitle" tabindex="-1"></h2>
        <p class="what" id="stext"></p>
        <div class="why-box" id="why" hidden></div>
        <div class="scene-legend" id="legend" hidden></div>
        <div class="at-work" id="hops" hidden></div>
        <div class="at-work"><p class="tag">Turn on a layer</p>
          <div class="layer-row" role="group" aria-label="Layers">${sc.layers.map((l) => `<button class="btn btn--sm" type="button" data-layer="${l.id}" aria-pressed="false"${l.id === 'devices' ? ' disabled' : ''}>${LAYER_NAMES[l.id]}</button>`).join('')}</div>
        </div>
        <div class="row nav-row"><button class="btn" type="button" id="back">Hide the last layer</button><button class="btn btn--primary" type="button" id="next"></button></div>
        ${topicStepper(home)}
        ${NOTE}
      </div></aside>
    </div>
  </main>`;
  wireTopBar(root);

  const hopsEl = root.querySelector<HTMLElement>('#hops')!;
  const updateHops = (hopIndex: number) => {
    if (!on.has('packets')) { hopsEl.hidden = true; return; }
    hopsEl.hidden = false;
    const fromN = nodeLabel(sc.trip[hopIndex]!), toN = nodeLabel(sc.trip[hopIndex + 1]!);
    hopsEl.innerHTML = `<p class="tag">Packet hop ${hopIndex + 1} of ${sc.trip.length - 1}</p><div class="hop-trail"><span class="hop-node on">${esc(fromN)}</span><span class="hop-arr" aria-hidden="true">→</span><span class="hop-node on">${esc(toN)}</span></div>`;
  };

  let board: SceneBoard | null = null;
  const host = root.querySelector<HTMLElement>('#board')!;
  if (webglAvailable()) board = new SceneBoard(host, sc, (hopIdx) => updateHops(hopIdx));
  else host.innerHTML = '<p class="nogl">This browser cannot draw the map. Each layer is written out on the right: use the buttons to follow it.</p>';

  const hasCable = sc.links.some((l) => l.kind === 'cable');
  const hasFibre = sc.links.some((l) => l.kind === 'fibre');
  const hasRadio = sc.links.some((l) => l.kind === 'radio');

  const show = (focusOn = false) => {
    const layer = sc.layers.find((l) => l.id === focus)!;
    const n = order.filter((l) => on.has(l)).length;
    root.querySelector('#count')!.textContent = `Layer ${order.indexOf(focus) + 1} of ${order.length} · ${LAYER_NAMES[focus]}`;
    root.querySelector('#stitle')!.textContent = layer.title;
    root.querySelector('#stext')!.textContent = layer.text;
    const whyEl = root.querySelector<HTMLElement>('#why')!;
    if (layer.why) { whyEl.hidden = false; whyEl.innerHTML = `<b>Key idea</b>${esc(layer.why)}`; }
    else { whyEl.hidden = true; whyEl.innerHTML = ''; }
    const legend = root.querySelector<HTMLElement>('#legend')!;
    const items: string[] = [];
    if (on.has('cables') && hasCable) items.push('<span><i style="background:#2f6fd6"></i>Copper Ethernet</span>');
    if (on.has('cables') && hasFibre) items.push(`<span><i style="background:${sc.ground === 'sea' ? '#23262b' : '#e8c13a'}"></i>${sc.ground === 'sea' ? 'Undersea fibre' : 'Optical fibre'}</span>`);
    if (on.has('radio') && hasRadio) items.push('<span><svg class="legend-radio" viewBox="0 0 20 10" aria-hidden="true"><path d="M1 5 C3 0 5 0 7 5 S11 10 13 5 S17 0 19 5"/></svg>Radio link</span>');
    if (on.has('packets')) items.push('<span><b class="legend-packet" aria-hidden="true">➜</b>Packet direction</span>');
    legend.hidden = !items.length;
    legend.innerHTML = items.join('');
    if (on.has('packets')) updateHops(0); else hopsEl.hidden = true;

    root.querySelectorAll<HTMLButtonElement>('[data-layer]').forEach((b) => b.setAttribute('aria-pressed', String(on.has(b.dataset.layer as SceneLayerId))));
    const nextId = order.find((l) => !on.has(l));
    (root.querySelector('#next') as HTMLButtonElement).textContent = nextId ? `Add ${LAYER_NAMES[nextId].toLowerCase()}` : 'Start again';
    (root.querySelector('#back') as HTMLButtonElement).disabled = n <= 1;
    board?.setLayers(on);
    history.replaceState(null, '', href({ view: 'scene', scene: sc.id, layers: order.filter((l) => l !== 'devices' && on.has(l)) }));
    if (focusOn) (root.querySelector('#stitle') as HTMLElement).focus();
  };
  const toggle = (l: SceneLayerId) => {
    if (l === 'devices') return;
    if (on.has(l)) { on.delete(l); focus = [...order].reverse().find((x) => on.has(x)) ?? 'devices'; } else { on.add(l); focus = l; }
    show();
  };
  const forward = () => {
    const nextId = order.find((l) => !on.has(l));
    if (nextId) { on.add(nextId); focus = nextId; } else { on.clear(); on.add('devices'); focus = 'devices'; }
    show();
  };
  const backward = () => {
    const last = [...order].reverse().find((l) => l !== 'devices' && on.has(l));
    if (last) { on.delete(last); focus = [...order].reverse().find((x) => on.has(x)) ?? 'devices'; show(); }
  };
  root.querySelectorAll<HTMLButtonElement>('[data-layer]').forEach((b) => b.addEventListener('click', () => toggle(b.dataset.layer as SceneLayerId)));
  root.querySelector('#next')!.addEventListener('click', forward);
  root.querySelector('#back')!.addEventListener('click', backward);
  const onKey = (e: KeyboardEvent) => {
    if ((e.target instanceof HTMLInputElement || e.target instanceof HTMLSelectElement) || e.ctrlKey || e.metaKey || e.altKey) return;
    if (e.key === 'ArrowRight') { e.preventDefault(); forward(); } else if (e.key === 'ArrowLeft') { e.preventDefault(); backward(); }
  };
  window.addEventListener('keydown', onKey);
  show();
  return { dispose: () => { board?.dispose(); window.removeEventListener('keydown', onKey); } };
}
