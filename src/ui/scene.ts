// A network scene: the board on the left, and on the right one idea at a time. Layer buttons turn Devices, Cables, Radio,
// Addresses and Packets on and off; Add and Hide step through them in order; the card explains the layer last turned on.
import { LAYER_NAMES, sceneById, type SceneLayerId } from '../content/scenes.ts';
import { href } from '../router.ts';
import { SceneBoard } from '../three/scene.ts';
import { webglAvailable } from '../three/stage.ts';
import { esc, NOTE, topBar, wireTopBar, type View } from './common.ts';

export function scene(root: HTMLElement, id: string, asked: string[]): View {
  const sc = sceneById(id);
  if (!sc) { location.hash = '#/networks'; return { dispose() {} }; }
  const back = sc.id === 'undersea' ? { hash: '#/undersea', text: 'Under the sea' } : { hash: '#/networks', text: 'All networks' };
  const order = sc.layers.map((l) => l.id);
  const on = new Set<SceneLayerId>(['devices']);
  for (const l of asked) if ((order as string[]).includes(l)) on.add(l as SceneLayerId);
  let focus: SceneLayerId = [...order].reverse().find((l) => on.has(l)) ?? 'devices';

  root.innerHTML = `${topBar(`<h1 class="title">${esc(sc.title)}<small>${esc(sc.size)}</small></h1>`, `<a class="btn btn--sm btn--ghost" href="${back.hash}">${back.text}</a>`)}
  <main class="journey" id="main" tabindex="-1">
    <ol class="ribbon" aria-label="Where this network reaches">${sc.places.map((p) => `<li>${esc(p)}</li>`).join('')}</ol>
    <div class="journey-body">
      <section class="board" aria-label="Map of the network"><div class="stage" id="board"></div></section>
      <aside class="side"><div class="narr">
        <p class="step-count" id="count" aria-live="polite"></p>
        <h2 id="stitle" tabindex="-1"></h2>
        <p class="what" id="stext"></p>
        <div class="at-work"><p class="tag">Turn on a layer</p>
          <div class="layer-row" role="group" aria-label="Layers">${sc.layers.map((l) => `<button class="btn btn--sm" type="button" data-layer="${l.id}" aria-pressed="false"${l.id === 'devices' ? ' disabled' : ''}>${LAYER_NAMES[l.id]}</button>`).join('')}</div>
        </div>
        <div class="row nav-row"><button class="btn" type="button" id="back">Hide the last layer</button><button class="btn btn--primary" type="button" id="next"></button></div>
        ${NOTE}
      </div></aside>
    </div>
  </main>`;
  wireTopBar(root);

  let board: SceneBoard | null = null;
  const host = root.querySelector<HTMLElement>('#board')!;
  if (webglAvailable()) board = new SceneBoard(host, sc);
  else host.innerHTML = '<p class="nogl">This browser cannot draw the map. Each layer is written out on the right: use the buttons to follow it.</p>';

  const show = (focusOn = false) => {
    const layer = sc.layers.find((l) => l.id === focus)!;
    const n = order.filter((l) => on.has(l)).length;
    root.querySelector('#count')!.textContent = `Layer ${order.indexOf(focus) + 1} of ${order.length} · ${LAYER_NAMES[focus]}`;
    root.querySelector('#stitle')!.textContent = layer.title;
    root.querySelector('#stext')!.textContent = layer.text;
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
    if (e.target instanceof HTMLInputElement || e.ctrlKey || e.metaKey || e.altKey) return;
    if (e.key === 'ArrowRight') { e.preventDefault(); forward(); } else if (e.key === 'ArrowLeft') { e.preventDefault(); backward(); }
  };
  window.addEventListener('keydown', onKey);
  show();
  return { dispose: () => { board?.dispose(); window.removeEventListener('keydown', onKey); } };
}
