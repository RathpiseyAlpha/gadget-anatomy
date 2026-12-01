// Interactive realistic 3D lab views (SPEC decisions 23 & 24 — one-screen 1280 x 720 fit, zero analogies, unified Back nav):
//   #/lab/io-station         — IPOS Cycle & Input / Output / Both office desk room
//   #/lab/io-display         — Pixels, Resolution (4x4 -> 4K) & Optical Readers on an office desk
//   #/lab/storage-drives     — RAM vs Storage (Desk Power Strip) + Cutaway HDD vs SSD on workbench mat
//   #/lab/storage-enterprise — RAID, DAS/NAS, SAN, Tape/Optical, and Portable / Smart Cards
//   (#/lab/sw-os -> #/learn/software; #/lab/sw-apps -> #/learn/software-types under SPEC decision 21)
import {
  DRIVE_COMPARE,
  ENTERPRISE_MODES,
  IO_DEVICES,
  IPOS_STAGES,
  READER_PRESETS,
  RESOLUTION_PRESETS,
  STORAGE_UNITS,
  type EnterpriseModeId,
  type IoCategory,
  type IposStageId,
  type LabId,
  type ReaderId,
  type ResolutionId,
} from '../content/labs.ts';
import { backTo, topicOf } from '../content/topics.ts';
import { href } from '../router.ts';
import { IoDisplayBoard, IoStationBoard } from '../three/io-boards.ts';
import { StorageDrivesBoard, StorageEnterpriseBoard } from '../three/storage-boards.ts';
import { contactlessLab } from './contactless.ts';
import { webglAvailable } from '../three/stage.ts';
import { backLink, esc, NOTE, topBar, topicStepper, wireTopBar, type View } from './common.ts';

const labInfo = (lab: LabId) => topicOf((c) => c.kind === 'lab' && c.lab === lab);
const labTitle = (lab: LabId) => { const f = labInfo(lab); return f && 'title' in f.card ? f.card.title : lab; };
const labBack = (lab: LabId): [string, string, string] => {
  const f = labInfo(lab);
  return f ? [href({ view: 'shelf', topic: f.topic.id }), backTo(f.topic), f.topic.name] : ['#/', 'Back to Home', 'Gadget Anatomy'];
};

export function labView(root: HTMLElement, id: LabId, application?: string): View {
  if (id === 'contactless') return contactlessLab(root, application);
  if (id === 'io-station') return renderIoStation(root);
  if (id === 'io-display') return renderIoDisplay(root);
  if (id === 'storage-drives') return renderStorageDrives(root);
  return renderStorageEnterprise(root);
}

/* ======================== 1. IPOS & INPUT / OUTPUT / BOTH ======================== */
function renderIoStation(root: HTMLElement): View {
  let stage: IposStageId = 'input';
  let filter: IoCategory = 'all';
  let selectedId = 'keyboard';
  const home = labInfo('io-station');
  const [backUrl, backText, crumb] = labBack('io-station');

  root.innerHTML = `${topBar(
    `<h1 class="title">${esc(labTitle('io-station'))}<small>Input, process, output and storage at a real desk</small></h1>`,
    backLink(backUrl, backText),
    false,
    crumb,
  )}
  <main class="journey" id="main" tabindex="-1">
    <div class="ribbon ribbon--tabs" role="group" aria-label="IPOS steps">
      ${IPOS_STAGES.map(
        (s) => `<button class="ribbon-tab" type="button" data-stage="${s.id}" aria-pressed="${s.id === stage}">${s.num} · ${esc(s.name)}</button>`,
      ).join('')}
    </div>
    <div class="journey-body">
      <section class="board" aria-label="3D IPOS office workstation"><div class="stage" id="board"></div></section>
      <aside class="side"><div class="narr cloud-side">
        <p class="step-count" id="io-meta"></p>
        <h2 id="io-title" tabindex="-1"></h2>
        <p class="what" id="io-desc"></p>
        <div class="at-work">
          <p class="tag">Filter desk devices by job</p>
          <div class="cloud-grid-4" role="group" aria-label="Filter devices">
            ${([['all', 'All'], ['input', 'Input'], ['output', 'Output'], ['both', 'Both I/O']] as const).map(
              ([id, label]) => `<button class="btn btn--sm cloud-mode-btn" type="button" data-filter="${id}" aria-pressed="${id === filter}">${label}</button>`,
            ).join('')}
          </div>
        </div>
        <div class="cloud-layer-detail" id="io-device"></div>
        <div class="scene-legend">
          <span><i style="background:#2ea043"></i>Input</span>
          <span><i style="background:#2563eb"></i>Process</span>
          <span><i style="background:#e8b931"></i>Output</span>
          <span><i style="background:#22b8cf"></i>Both I/O</span>
        </div>
        ${topicStepper(home)}
        ${NOTE}
      </div></aside>
    </div>
  </main>`;
  wireTopBar(root);

  const host = root.querySelector<HTMLElement>('#board')!;
  let board: IoStationBoard | null = null;

  const paintUI = () => {
    const st = IPOS_STAGES.find((s) => s.id === stage)!;
    const dev = IO_DEVICES.find((d) => d.id === selectedId) ?? IO_DEVICES[0]!;
    root.querySelector('#io-meta')!.textContent = `Step ${st.num} of 4 (keys 1–4) · Click any device on the desk`;
    root.querySelector('#io-title')!.textContent = st.title;
    root.querySelector('#io-desc')!.textContent = `${st.summary} Example: ${st.example}`;
    root.querySelector('#io-device')!.innerHTML =
      `<b>Selected: ${esc(dev.name)} (${esc(dev.category.toUpperCase())}${dev.copyKind ? ` · ${esc(dev.copyKind)}` : ''})</b>` +
      `<span>${esc(dev.what)} <em>e.g. ${esc(dev.example)}</em></span>`;

    root.querySelectorAll<HTMLButtonElement>('[data-stage]').forEach((b) => {
      b.setAttribute('aria-pressed', String(b.dataset.stage === stage));
    });
    root.querySelectorAll<HTMLButtonElement>('[data-filter]').forEach((b) => {
      b.setAttribute('aria-pressed', String(b.dataset.filter === filter));
    });
    board?.setState(stage, filter, selectedId);
  };

  if (webglAvailable()) {
    board = new IoStationBoard(host, (id) => {
      selectedId = id;
      paintUI();
    });
  } else {
    host.innerHTML = '<p class="nogl">WebGL is unavailable in this browser.</p>';
  }

  root.querySelectorAll<HTMLButtonElement>('[data-stage]').forEach((b) => {
    b.addEventListener('click', () => { stage = b.dataset.stage as IposStageId; filter = 'all'; paintUI(); });
  });
  root.querySelectorAll<HTMLButtonElement>('[data-filter]').forEach((b) => {
    b.addEventListener('click', () => { filter = b.dataset.filter as IoCategory; paintUI(); });
  });

  const onKey = (e: KeyboardEvent) => {
    if ((e.target instanceof HTMLInputElement || e.target instanceof HTMLSelectElement) || e.ctrlKey || e.metaKey || e.altKey) return;
    if (e.key >= '1' && e.key <= '4') {
      e.preventDefault();
      stage = IPOS_STAGES[Number(e.key) - 1]!.id;
      filter = 'all';
      paintUI();
    }
  };
  window.addEventListener('keydown', onKey);
  paintUI();
  return { dispose: () => { board?.dispose(); window.removeEventListener('keydown', onKey); } };
}

/* ======================== 2. PIXELS, RESOLUTION & OPTICAL READERS ======================== */
function renderIoDisplay(root: HTMLElement): View {
  let resId: ResolutionId = 'grid4';
  let readerId: ReaderId = 'omr';
  const home = labInfo('io-display');
  const [backUrl, backText, crumb] = labBack('io-display');

  root.innerHTML = `${topBar(
    `<h1 class="title">${esc(labTitle('io-display'))}<small>Screen pixels and optical scanners on an office desk</small></h1>`,
    backLink(backUrl, backText),
    false,
    crumb,
  )}
  <main class="journey" id="main" tabindex="-1">
    <div class="ribbon ribbon--tabs" role="group" aria-label="Resolution presets">
      ${RESOLUTION_PRESETS.map(
        (r) => `<button class="ribbon-tab" type="button" data-res="${r.id}" aria-pressed="${r.id === resId}">${r.num} · ${esc(r.name)}</button>`,
      ).join('')}
    </div>
    <div class="journey-body">
      <section class="board" aria-label="3D Pixels and Optical Readers"><div class="stage" id="board"></div></section>
      <aside class="side"><div class="narr cloud-side">
        <p class="step-count">Screen resolution (keys 1–4) &amp; flatbed optical scanner</p>
        <h2 id="res-title" tabindex="-1"></h2>
        <p class="what" id="res-desc"></p>
        <div class="why-box" id="res-why"></div>
        <div class="at-work">
          <p class="tag">Place a document on the desk scanner</p>
          <div class="cloud-grid-4" role="group" aria-label="Optical reader modes">
            ${READER_PRESETS.map(
              (r) => `<button class="btn btn--sm cloud-mode-btn" type="button" data-rdr="${r.id}" aria-pressed="${r.id === readerId}">${esc(r.id === 'qr' ? 'QR' : r.name)}</button>`,
            ).join('')}
          </div>
        </div>
        <div class="cloud-layer-detail" id="rdr-detail"></div>
        ${topicStepper(home)}
        ${NOTE}
      </div></aside>
    </div>
  </main>`;
  wireTopBar(root);

  const host = root.querySelector<HTMLElement>('#board')!;
  let board: IoDisplayBoard | null = null;
  if (webglAvailable()) board = new IoDisplayBoard(host);
  else host.innerHTML = '<p class="nogl">WebGL is unavailable in this browser.</p>';

  const paintUI = () => {
    const r = RESOLUTION_PRESETS.find((x) => x.id === resId)!;
    const rd = READER_PRESETS.find((x) => x.id === readerId)!;
    root.querySelector('#res-title')!.textContent = `${r.name} · ${r.dims} (${r.total})`;
    root.querySelector('#res-desc')!.textContent = r.summary;
    root.querySelector('#res-why')!.innerHTML = `<b>Key idea</b>${esc(r.why)}`;
    root.querySelector('#rdr-detail')!.innerHTML =
      `<b>${esc(rd.name)} — ${esc(rd.full)}</b>` +
      `<span>${esc(rd.summary)} <em>Use: ${esc(rd.example)}</em></span>`;

    root.querySelectorAll<HTMLButtonElement>('[data-res]').forEach((b) => {
      b.setAttribute('aria-pressed', String(b.dataset.res === resId));
    });
    root.querySelectorAll<HTMLButtonElement>('[data-rdr]').forEach((b) => {
      b.setAttribute('aria-pressed', String(b.dataset.rdr === readerId));
    });
    board?.setState(resId, readerId);
  };

  root.querySelectorAll<HTMLButtonElement>('[data-res]').forEach((b) => {
    b.addEventListener('click', () => { resId = b.dataset.res as ResolutionId; paintUI(); });
  });
  root.querySelectorAll<HTMLButtonElement>('[data-rdr]').forEach((b) => {
    b.addEventListener('click', () => { readerId = b.dataset.rdr as ReaderId; paintUI(); });
  });

  const onKey = (e: KeyboardEvent) => {
    if ((e.target instanceof HTMLInputElement || e.target instanceof HTMLSelectElement) || e.ctrlKey || e.metaKey || e.altKey) return;
    if (e.key >= '1' && e.key <= '4') {
      e.preventDefault();
      resId = RESOLUTION_PRESETS[Number(e.key) - 1]!.id;
      paintUI();
    }
  };
  window.addEventListener('keydown', onKey);
  paintUI();
  return { dispose: () => { board?.dispose(); window.removeEventListener('keydown', onKey); } };
}

/* ======================== 3. RAM VS STORAGE + CUTAWAY HDD VS SSD ======================== */
function renderStorageDrives(root: HTMLElement): View {
  let powerOn = true;
  let infoTab: 'ram' | 'compare' | 'units' = 'ram';
  const home = labInfo('storage-drives');
  const [backUrl, backText, crumb] = labBack('storage-drives');

  root.innerHTML = `${topBar(
    `<h1 class="title">${esc(labTitle('storage-drives'))}<small>Power-cut test, cutaway HDD, and solid-state SSD on a desk</small></h1>`,
    backLink(backUrl, backText),
    false,
    crumb,
  )}
  <main class="journey" id="main" tabindex="-1">
    <div class="ribbon ribbon--tabs" role="group" aria-label="Workbench reference panels">
      <button class="ribbon-tab" type="button" data-stab="ram" aria-pressed="true">1 · Volatile RAM vs. Storage</button>
      <button class="ribbon-tab" type="button" data-stab="compare" aria-pressed="false">2 · Compare HDD &amp; SSD</button>
      <button class="ribbon-tab" type="button" data-stab="units" aria-pressed="false">3 · File sizes (KB to TB)</button>
    </div>
    <div class="journey-body">
      <section class="board" aria-label="3D RAM vs Storage and HDD vs SSD"><div class="stage" id="board"></div></section>
      <aside class="side"><div class="narr cloud-side">
        <div class="at-work">
          <p class="tag">Desk power strip &amp; drive read tests</p>
          <div class="cloud-grid-2" role="group" aria-label="Power and seek controls">
            <button class="btn btn--sm cloud-fault-btn" type="button" id="btn-power" aria-pressed="false">Switch power off (P)</button>
            <button class="btn btn--sm cloud-mode-btn" type="button" id="btn-seek">Read a file (S)</button>
          </div>
        </div>
        <div class="cloud-alert" id="st-alert" data-warn="0"></div>
        <div class="why-box" id="st-ram">
          <b>Volatile RAM vs. non-volatile storage</b>
          RAM holds what is open right now and clears the moment power cuts. Storage keeps saved files on magnetic platters (HDD) or flash chips (SSD) after a restart, so rebooting a phone never frees full storage.
        </div>
        <details class="why-box">
          <summary>Look inside the CPU</summary>
          <p>A register holds a value the CPU core is using. This example shows the number 42 in one 64-bit register.</p>
          <code class="register-bits" aria-label="64 bits showing the value 42 in binary">00000000 00000000 00000000 00000000 00000000 00000000 00000000 00101010</code>
          <p>Each group shows eight bits. The diagram shows capacity in bits.</p>
          <a class="btn btn--sm" href="${href({ view: 'device', device: 'pc', part: 'pcboard-socket', in: 'pc-board', photo: false, from: 'lab:storage-drives' })}">Open the 3D motherboard</a>
        </details>
        <div class="cloud-table" id="st-compare" hidden>
          ${DRIVE_COMPARE.map(
            (row) => `<div class="cloud-trow"><b>${esc(row.feature)}</b><span><em>HDD:</em> ${esc(row.hdd)} · <em>SSD:</em> ${esc(row.ssd)}</span></div>`,
          ).join('')}
        </div>
        <div class="cloud-units" id="st-units" hidden>
          ${STORAGE_UNITS.map((u) => `<div class="cloud-unit"><b>${esc(u.unit)}</b><span>${esc(u.approx)} · ${esc(u.holds)}</span></div>`).join('')}
        </div>
        ${topicStepper(home)}
        ${NOTE}
      </div></aside>
    </div>
  </main>`;
  wireTopBar(root);

  const host = root.querySelector<HTMLElement>('#board')!;
  let board: StorageDrivesBoard | null = null;
  if (webglAvailable()) board = new StorageDrivesBoard(host);
  else host.innerHTML = '<p class="nogl">WebGL is unavailable in this browser.</p>';

  const btnPower = root.querySelector<HTMLButtonElement>('#btn-power')!;
  const btnSeek = root.querySelector<HTMLButtonElement>('#btn-seek')!;
  const alertEl = root.querySelector<HTMLElement>('#st-alert')!;
  const ramEl = root.querySelector<HTMLElement>('#st-ram')!;
  const cmpEl = root.querySelector<HTMLElement>('#st-compare')!;
  const unitsEl = root.querySelector<HTMLElement>('#st-units')!;

  const paintUI = () => {
    btnPower.setAttribute('aria-pressed', String(!powerOn));
    btnPower.textContent = powerOn ? 'Switch power off (P)' : 'Switch power on (P)';
    btnSeek.disabled = !powerOn;
    alertEl.dataset.warn = powerOn ? '0' : '1';
    alertEl.textContent = powerOn
      ? 'POWER ON: PC runs open work in RAM; HDD platter spins while SSD NAND chips serve files electronically.'
      : 'POWER OFF: Monitor shuts off and volatile RAM clears unsaved work. Saved files stay intact on the HDD and SSD.';
    ramEl.hidden = infoTab !== 'ram';
    cmpEl.hidden = infoTab !== 'compare';
    unitsEl.hidden = infoTab !== 'units';
    root.querySelectorAll<HTMLButtonElement>('[data-stab]').forEach((b) => {
      b.setAttribute('aria-pressed', String(b.dataset.stab === infoTab));
    });
    board?.setPower(powerOn);
  };

  btnPower.addEventListener('click', () => { powerOn = !powerOn; paintUI(); });
  btnSeek.addEventListener('click', () => {
    board?.triggerSeek();
    alertEl.dataset.warn = '0';
    alertEl.textContent = 'READING FILE: Watch the HDD actuator arm seek mechanically across spinning tracks while SSD NAND chips finish first.';
  });
  root.querySelectorAll<HTMLButtonElement>('[data-stab]').forEach((b) => {
    b.addEventListener('click', () => { infoTab = b.dataset.stab as 'ram' | 'compare' | 'units'; paintUI(); });
  });

  const onKey = (e: KeyboardEvent) => {
    if ((e.target instanceof HTMLInputElement || e.target instanceof HTMLSelectElement) || e.ctrlKey || e.metaKey || e.altKey) return;
    if (e.key.toLowerCase() === 'p') { e.preventDefault(); powerOn = !powerOn; paintUI(); }
    else if (e.key.toLowerCase() === 's' && powerOn) { e.preventDefault(); btnSeek.click(); }
    else if (e.key === '1') { e.preventDefault(); infoTab = 'ram'; paintUI(); }
    else if (e.key === '2') { e.preventDefault(); infoTab = 'compare'; paintUI(); }
    else if (e.key === '3') { e.preventDefault(); infoTab = 'units'; paintUI(); }
  };
  window.addEventListener('keydown', onKey);
  paintUI();
  return { dispose: () => { board?.dispose(); window.removeEventListener('keydown', onKey); } };
}

/* ======================== 4. ENTERPRISE STORAGE (RAID / DAS & NAS / SAN / TAPE / CARDS) ======================== */
function renderStorageEnterprise(root: HTMLElement): View {
  let mode: EnterpriseModeId = 'raid';
  let driveFailed = false;
  const home = labInfo('storage-enterprise');
  const [backUrl, backText, crumb] = labBack('storage-enterprise');

  root.innerHTML = `${topBar(
    `<h1 class="title">${esc(labTitle('storage-enterprise'))}<small>RAID, DAS/NAS, SAN, tape, optical drives, and smart cards</small></h1>`,
    backLink(backUrl, backText),
    false,
    crumb,
  )}
  <main class="journey" id="main" tabindex="-1">
    <div class="ribbon ribbon--tabs" role="group" aria-label="Choose storage architecture">
      ${ENTERPRISE_MODES.map(
        (m) => `<button class="ribbon-tab" type="button" data-ent="${m.id}" aria-pressed="${m.id === mode}">${m.num} · ${esc(m.name)}</button>`,
      ).join('')}
    </div>
    <div class="journey-body">
      <section class="board" aria-label="3D Enterprise and Portable Storage"><div class="stage" id="board"></div></section>
      <aside class="side"><div class="narr cloud-side">
        <p class="step-count" id="ent-meta"></p>
        <h2 id="ent-title" tabindex="-1"></h2>
        <p class="what" id="ent-desc"></p>
        <div class="at-work" id="raid-ctrl">
          <p class="tag">RAID fault test</p>
          <button class="btn btn--sm cloud-fault-btn" type="button" id="btn-fail-drive" aria-pressed="false">Fail drive 2 (F)</button>
        </div>
        <div class="cloud-alert" id="ent-alert" data-warn="0"></div>
        <div class="why-box" id="ent-ex"></div>
        ${topicStepper(home)}
        ${NOTE}
      </div></aside>
    </div>
  </main>`;
  wireTopBar(root);

  const host = root.querySelector<HTMLElement>('#board')!;
  let board: StorageEnterpriseBoard | null = null;
  if (webglAvailable()) board = new StorageEnterpriseBoard(host);
  else host.innerHTML = '<p class="nogl">WebGL is unavailable in this browser.</p>';

  const btnFail = root.querySelector<HTMLButtonElement>('#btn-fail-drive')!;
  const raidCtrl = root.querySelector<HTMLElement>('#raid-ctrl')!;

  const paintUI = () => {
    const m = ENTERPRISE_MODES.find((x) => x.id === mode)!;
    root.querySelector('#ent-meta')!.textContent = `Setup ${m.num} of 5 (keys 1–5) · ${m.full}`;
    root.querySelector('#ent-title')!.textContent = `${m.name} — ${m.full}`;
    root.querySelector('#ent-desc')!.textContent = m.summary;
    root.querySelector('#ent-ex')!.innerHTML = `<b>Real-world use</b>${esc(m.example)}`;

    raidCtrl.hidden = mode !== 'raid';
    btnFail.setAttribute('aria-pressed', String(driveFailed));
    btnFail.textContent = driveFailed ? 'Replace drive 2 (F)' : 'Fail drive 2 (F)';

    const alertEl = root.querySelector<HTMLElement>('#ent-alert')!;
    if (mode === 'raid' && driveFailed) {
      alertEl.dataset.warn = '1';
      alertEl.textContent = 'DRIVE 2 FAILED: Bay 2 unlatched and went red, while the mirrored drive keeps serving files with zero data loss.';
    } else {
      alertEl.dataset.warn = '0';
      alertEl.textContent = m.takeaway;
    }

    root.querySelectorAll<HTMLButtonElement>('[data-ent]').forEach((b) => {
      b.setAttribute('aria-pressed', String(b.dataset.ent === mode));
    });
    board?.setState(mode, driveFailed);
  };

  root.querySelectorAll<HTMLButtonElement>('[data-ent]').forEach((b) => {
    b.addEventListener('click', () => { mode = b.dataset.ent as EnterpriseModeId; paintUI(); });
  });
  btnFail.addEventListener('click', () => { driveFailed = !driveFailed; paintUI(); });

  const onKey = (e: KeyboardEvent) => {
    if ((e.target instanceof HTMLInputElement || e.target instanceof HTMLSelectElement) || e.ctrlKey || e.metaKey || e.altKey) return;
    if (e.key >= '1' && e.key <= '5') {
      e.preventDefault();
      mode = ENTERPRISE_MODES[Number(e.key) - 1]!.id;
      paintUI();
    } else if (e.key.toLowerCase() === 'f' && mode === 'raid') {
      e.preventDefault();
      driveFailed = !driveFailed;
      paintUI();
    }
  };
  window.addEventListener('keydown', onKey);
  paintUI();
  return { dispose: () => { board?.dispose(); window.removeEventListener('keydown', onKey); } };
}
