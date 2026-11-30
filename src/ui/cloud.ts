// Interactive realistic 3D Cloud Computing views (SPEC decisions 23 & 24):
//   #/cloud/services    — On-Premises, IaaS, PaaS, SaaS (office + 7-layer data centre hall)
//   #/cloud/deployment  — Private, Public, Hybrid + live fibre ONT & broken laptop tests
import {
  DEPLOYMENT_MODES,
  SERVICE_MODELS,
  STACK_LAYERS,
  deploymentStatus,
  type CloudLabId,
  type DeploymentModeId,
  type ServiceModelId,
} from '../content/cloud.ts';
import { backTo, topicOf } from '../content/topics.ts';
import { href } from '../router.ts';
import { CloudDeploymentBoard, CloudServicesBoard } from '../three/cloud-board.ts';
import { webglAvailable } from '../three/stage.ts';
import { backLink, esc, NOTE, topBar, topicStepper, wireTopBar, type View } from './common.ts';

const cloudInfo = (lab: CloudLabId) => topicOf((c) => c.kind === 'cloud' && c.lab === lab);
const cloudTitle = (lab: CloudLabId) => { const f = cloudInfo(lab); return f && 'title' in f.card ? f.card.title : lab; };

export function cloudView(root: HTMLElement, lab: CloudLabId): View {
  return lab === 'deployment' ? renderDeployment(root) : renderServices(root);
}

function renderServices(root: HTMLElement): View {
  let modelId: ServiceModelId = 'iaas';
  let selectedLayer = 0;
  const home = cloudInfo('services');
  const backHref = home ? href({ view: 'shelf', topic: home.topic.id }) : '#/';
  const backText = home ? backTo(home.topic) : 'Back to Home';

  root.innerHTML = `${topBar(
    `<h1 class="title">${esc(cloudTitle('services'))}<small>Your own server room, or three ways to rent one</small></h1>`,
    backLink(backHref, backText),
    false,
    home ? home.topic.name : 'Cloud',
  )}
  <main class="journey" id="main" tabindex="-1">
    <div class="ribbon ribbon--tabs" role="group" aria-label="Choose a cloud service model">
      ${SERVICE_MODELS.map(
        (m) =>
          `<button class="ribbon-tab" type="button" data-model="${m.id}" aria-pressed="${m.id === modelId}">${m.num} · ${esc(m.name)}</button>`,
      ).join('')}
    </div>
    <div class="journey-body">
      <section class="board" aria-label="3D Cloud service models"><div class="stage" id="board"></div></section>
      <aside class="side"><div class="narr cloud-side">
        <p class="step-count" id="c-meta"></p>
        <h2 id="c-title" tabindex="-1"></h2>
        <p class="what" id="c-desc"></p>
        <div class="cloud-meter">
          <div class="cloud-meter-head"><span class="tag">Layers you manage</span><b id="c-pct">43%</b></div>
          <div class="cloud-meter-track"><div class="cloud-meter-fill" id="c-bar" style="width:43%"></div></div>
        </div>
        <div class="at-work">
          <p class="tag">Click any layer in the rack or list</p>
          <div class="cloud-stack" id="c-stack" role="group" aria-label="Seven infrastructure layers"></div>
          <div class="cloud-layer-detail" id="c-detail"></div>
        </div>
        ${topicStepper(home)}
        <p class="note">Not affiliated with Apple, Samsung, Lenovo or iFixit. <a href="week1-cloud-services.html">Open 2D diagram</a> · <a href="#/credits">Credits</a></p>
      </div></aside>
    </div>
  </main>`;
  wireTopBar(root);

  const host = root.querySelector<HTMLElement>('#board')!;
  let board: CloudServicesBoard | null = null;

  const paintUI = () => {
    const m = SERVICE_MODELS.find((x) => x.id === modelId) ?? SERVICE_MODELS[1]!;
    root.querySelector('#c-meta')!.textContent = `Model ${m.num}/4 · ${m.audience}`;
    root.querySelector('#c-title')!.textContent = `${m.name} — ${m.full}`;
    root.querySelector('#c-desc')!.textContent = m.summary;
    root.querySelector('#c-pct')!.textContent = `${m.controlPct}% (${m.youCount} of 7)`;
    (root.querySelector('#c-bar') as HTMLElement).style.width = `${m.controlPct}%`;

    root.querySelectorAll<HTMLButtonElement>('[data-model]').forEach((b) => {
      b.setAttribute('aria-pressed', String(b.dataset.model === modelId));
    });

    const stackEl = root.querySelector<HTMLElement>('#c-stack')!;
    stackEl.innerHTML = STACK_LAYERS.map((l, idx) => {
      const you = idx < m.youCount;
      const sel = idx === selectedLayer;
      return `<button type="button" class="cloud-row ${you ? 'is-you' : 'is-prov'}${sel ? ' is-sel' : ''}" data-layer="${idx}" aria-pressed="${sel}">
        <span>${idx + 1}. ${esc(l.name)}</span><em>${you ? 'YOU' : 'PROVIDER'}</em>
      </button>`;
    }).join('');
    stackEl.querySelectorAll<HTMLButtonElement>('[data-layer]').forEach((b) => {
      b.addEventListener('click', () => {
        selectedLayer = Number(b.dataset.layer);
        board?.setSelectedLayer(selectedLayer);
        paintUI();
      });
    });

    const cur = STACK_LAYERS[selectedLayer]!;
    const curYou = selectedLayer < m.youCount;
    root.querySelector('#c-detail')!.innerHTML =
      `<b>${esc(cur.name)} (${curYou ? 'Managed by YOU' : 'Managed by PROVIDER'})</b>` +
      `<span>${esc(cur.what)}</span>`;

    board?.setModel(modelId);
  };

  if (webglAvailable()) {
    board = new CloudServicesBoard(host, (idx) => {
      selectedLayer = idx;
      paintUI();
    });
  } else {
    host.innerHTML = '<p class="nogl">WebGL is unavailable. <a href="week1-cloud-services.html">Open the 2D diagram</a> instead.</p>';
  }

  root.querySelectorAll<HTMLButtonElement>('[data-model]').forEach((b) => {
    b.addEventListener('click', () => {
      modelId = b.dataset.model as ServiceModelId;
      paintUI();
    });
  });

  const onKey = (e: KeyboardEvent) => {
    if ((e.target instanceof HTMLInputElement || e.target instanceof HTMLSelectElement) || e.ctrlKey || e.metaKey || e.altKey) return;
    if (e.key >= '1' && e.key <= '4') {
      e.preventDefault();
      modelId = SERVICE_MODELS[Number(e.key) - 1]!.id;
      paintUI();
    } else if (e.key === 'ArrowRight') {
      e.preventDefault();
      const idx = SERVICE_MODELS.findIndex((x) => x.id === modelId);
      modelId = SERVICE_MODELS[(idx + 1) % SERVICE_MODELS.length]!.id;
      paintUI();
    } else if (e.key === 'ArrowLeft') {
      e.preventDefault();
      const idx = SERVICE_MODELS.findIndex((x) => x.id === modelId);
      modelId = SERVICE_MODELS[(idx + SERVICE_MODELS.length - 1) % SERVICE_MODELS.length]!.id;
      paintUI();
    }
  };
  window.addEventListener('keydown', onKey);
  paintUI();

  return {
    dispose: () => {
      board?.dispose();
      window.removeEventListener('keydown', onKey);
    },
  };
}

function renderDeployment(root: HTMLElement): View {
  let modeId: DeploymentModeId = 'hybrid';
  let netCut = false;
  let lapBroken = false;
  const home = cloudInfo('deployment');
  const backHref = home ? href({ view: 'shelf', topic: home.topic.id }) : '#/';
  const backText = home ? backTo(home.topic) : 'Back to Home';

  root.innerHTML = `${topBar(
    `<h1 class="title">${esc(cloudTitle('deployment'))}<small>Private server closet, public cloud, or both</small></h1>`,
    backLink(backHref, backText),
    false,
    home ? home.topic.name : 'Cloud',
  )}
  <main class="journey" id="main" tabindex="-1">
    <div class="ribbon ribbon--tabs" role="group" aria-label="Choose a cloud deployment model">
      ${DEPLOYMENT_MODES.map(
        (m) =>
          `<button class="ribbon-tab" type="button" data-dep="${m.id}" aria-pressed="${m.id === modeId}">${m.num} · ${esc(m.name)}</button>`,
      ).join('')}
    </div>
    <div class="journey-body">
      <section class="board" aria-label="3D Cloud deployment and failure lab"><div class="stage" id="board"></div></section>
      <aside class="side"><div class="narr cloud-side">
        <p class="step-count" id="d-meta"></p>
        <h2 id="d-title" tabindex="-1"></h2>
        <p class="what" id="d-desc"></p>
        <div class="cloud-alert" id="d-alert" data-warn="0"></div>
        <div class="at-work">
          <p class="tag">Test live hardware and fibre faults</p>
          <div class="cloud-grid-2" role="group" aria-label="Simulate failures">
            <button class="btn btn--sm cloud-fault-btn" type="button" id="btn-cut-net" aria-pressed="false">Unplug fibre (I)</button>
            <button class="btn btn--sm cloud-fault-btn" type="button" id="btn-break-lap" aria-pressed="false">Break laptop (B)</button>
          </div>
        </div>
        <div class="why-box" id="d-pros"></div>
        <div class="scene-legend">
          <span><i style="background:#2ea043"></i>Private LAN</span>
          <span><i style="background:#e8b931"></i>Fibre</span>
          <span><i style="background:#22b8cf"></i>Phone</span>
          <span><i style="background:#d9383a"></i>Fault</span>
        </div>
        ${topicStepper(home)}
        <p class="note">Not affiliated with Apple, Samsung, Lenovo or iFixit. <a href="week1-cloud-deployment.html">Open 2D diagram</a> · <a href="#/credits">Credits</a></p>
      </div></aside>
    </div>
  </main>`;
  wireTopBar(root);

  const host = root.querySelector<HTMLElement>('#board')!;
  let board: CloudDeploymentBoard | null = null;
  if (webglAvailable()) board = new CloudDeploymentBoard(host);
  else host.innerHTML = '<p class="nogl">WebGL is unavailable. <a href="week1-cloud-deployment.html">Open the 2D diagram</a> instead.</p>';

  const btnNet = root.querySelector<HTMLButtonElement>('#btn-cut-net')!;
  const btnLap = root.querySelector<HTMLButtonElement>('#btn-break-lap')!;

  const paintUI = () => {
    const m = DEPLOYMENT_MODES.find((x) => x.id === modeId) ?? DEPLOYMENT_MODES[2]!;
    const st = deploymentStatus(m, netCut, lapBroken);
    root.querySelector('#d-meta')!.textContent =
      `Deployment ${m.num} of 3 · ${m.caseStudy}` +
      (netCut ? ' · FIBRE UNPLUGGED' : '') +
      (lapBroken ? ' · LAPTOP BROKEN' : '');
    root.querySelector('#d-title')!.textContent = `${m.name} — ${m.caseStudy}`;
    root.querySelector('#d-desc')!.textContent = m.summary;
    const alertEl = root.querySelector<HTMLElement>('#d-alert')!;
    alertEl.dataset.warn = st.warn ? '1' : '0';
    alertEl.textContent = st.text;
    root.querySelector('#d-pros')!.innerHTML =
      `<b>Trade-off</b>${esc(m.pros)} <span class="cloud-con">Watch out: ${esc(m.cons)}</span>`;

    root.querySelectorAll<HTMLButtonElement>('[data-dep]').forEach((b) => {
      b.setAttribute('aria-pressed', String(b.dataset.dep === modeId));
    });
    btnNet.setAttribute('aria-pressed', String(netCut));
    btnNet.textContent = netCut ? 'Reconnect fibre (I)' : 'Unplug fibre (I)';
    btnLap.setAttribute('aria-pressed', String(lapBroken));
    btnLap.textContent = lapBroken ? 'Restore laptop (B)' : 'Break laptop (B)';
    board?.setState(modeId, netCut, lapBroken);
  };

  root.querySelectorAll<HTMLButtonElement>('[data-dep]').forEach((b) => {
    b.addEventListener('click', () => {
      modeId = b.dataset.dep as DeploymentModeId;
      paintUI();
    });
  });
  btnNet.addEventListener('click', () => { netCut = !netCut; paintUI(); });
  btnLap.addEventListener('click', () => { lapBroken = !lapBroken; paintUI(); });

  const onKey = (e: KeyboardEvent) => {
    if ((e.target instanceof HTMLInputElement || e.target instanceof HTMLSelectElement) || e.ctrlKey || e.metaKey || e.altKey) return;
    if (e.key >= '1' && e.key <= '3') {
      e.preventDefault();
      modeId = DEPLOYMENT_MODES[Number(e.key) - 1]!.id;
      paintUI();
    } else if (e.key.toLowerCase() === 'i') {
      e.preventDefault();
      netCut = !netCut;
      paintUI();
    } else if (e.key.toLowerCase() === 'b') {
      e.preventDefault();
      lapBroken = !lapBroken;
      paintUI();
    }
  };
  window.addEventListener('keydown', onKey);
  paintUI();

  return {
    dispose: () => {
      board?.dispose();
      window.removeEventListener('keydown', onKey);
    },
  };
}

export { NOTE };
