// #/learn/install/<step>: Install an operating system, from the downloaded disk image, through a bootable USB stick made
// with Rufus, to the Windows desktop (design/software-illustration-plan.md 6.2; SPEC decision 21). It expands step 1.2 of
// How software runs a computer. The bottom view is where the files are: four real drives and what each holds.
import { INSTALL as T, INSTALL_STEPS, ISO, type InstallStepText } from '../content/learn.ts';
import { backTo, topicOf } from '../content/topics.ts';
import { href } from '../router.ts';
import { backLink, esc, topBar, wireTopBar, type View } from './common.ts';
import { ARROW_DEFS, COUNTER, crops, flowPath, frame, laptopSide, panel, person, SCENE_T, sc, shopCounter, textW, wordsHtml } from './learn-kit.ts';

type Pt = [number, number];
type BoxId = 'server' | 'pc' | 'usb' | 'laptop';
type Row = { t: string; k: 'storage' | 'memory' | 'empty' | 'old'; hot?: boolean; partial?: boolean; warn?: boolean };
type Screen = 'ms' | 'rufus-empty' | 'rufus-set' | 'rufus-done' | 'rufus-ux' | 'rufus-warn' | 'boot' | 'setup-start' | 'setup-key' | 'setup-where' | 'setup-copy' | 'oobe' | 'desktop';
interface State {
  s: number; d: InstallStepText; screen: Screen; active: BoxId[]; box: Record<BoxId, { sub: string; rows: Row[] }>;
  flows: { from: number; to: number; label: keyof typeof T.flows }[]; internal: boolean;
}

const BOXES: BoxId[] = ['server', 'pc', 'usb', 'laptop'];
const BOX_W = 196, BOX_GAP = 16, BOX_Y = 344, BOX_H = 222, ROW_Y = 448;
const BX = (i: number) => 16 + i * (BOX_W + BOX_GAP);
const X = 444, Y = 46, W = 388, H = 226;   // the display inside the screen panel

/* ---------------------------------------------------------------- screen pieces (our own look; the words are the real ones) */
const tx = (x: number, y: number, t: string, cls = 's-scr', fill = '#2A3138', anchor = 'start') =>
  `<text x="${x}" y="${y}" text-anchor="${anchor}" class="${cls}" fill="${fill}">${esc(t)}</text>`;
const field = (x: number, y: number, w: number, val: string, hot = false, dim = false) =>
  `<rect x="${x}" y="${y}" width="${w}" height="15" rx="2" fill="${dim ? '#F1F3F5' : '#FFFFFF'}" stroke="${hot ? 'var(--path)' : '#9AA4AE'}" stroke-width="${hot ? 2 : 1}"/>` +
  (val ? tx(x + 5, y + 11, val, 's-scr-xs', dim ? '#8A939C' : '#1D2329') : '') + `<path d="M${x + w - 10} ${y + 6} l3 3 l3 -3" stroke="#5F6A75" stroke-width="1.1" fill="none"/>`;
const btn = (x: number, y: number, w: number, label: string, primary = false, hot = false) =>
  `<rect x="${x}" y="${y}" width="${w}" height="16" rx="3" fill="${primary ? '#2B66C8' : '#EEF1F4'}" stroke="${hot ? 'var(--path)' : '#8A939C'}" stroke-width="${hot ? 2 : 1}"/>` +
  tx(x + w / 2, y + 11.5, label, 's-scr-xb', primary ? '#FFFFFF' : '#1D2329', 'middle');

function rufus(stage: 'empty' | 'set' | 'done'): string {
  const r = T.screens.rufus, x0 = X + 64, w = 260, set = stage !== 'empty';
  const head = (y: number, t: string) => tx(x0 + 10, y, t, 's-scr-b', '#1D2329') +
    `<line x1="${x0 + 16 + textW(t, '700 11.5px "IBM Plex Sans"')}" y1="${y - 4}" x2="${x0 + w - 10}" y2="${y - 4}" stroke="#C3CAD1"/>`;
  const lab = (x: number, y: number, t: string) => tx(x, y, t, 's-scr-xs', '#4A535C');
  let g = `<rect x="${x0}" y="${Y + 4}" width="${w}" height="218" rx="3" fill="#F7F8FA" stroke="#8A939C" stroke-width="1.2"/>` +
          `<rect x="${x0}" y="${Y + 4}" width="${w}" height="18" rx="3" fill="#E4E8EC"/>` + tx(x0 + 8, Y + 17, r.title);
  g += head(Y + 36, r.drive);
  g += lab(x0 + 10, Y + 48, r.device) + field(x0 + 10, Y + 51, w - 20, r.deviceVal, stage === 'empty');
  g += lab(x0 + 10, Y + 78, r.boot) + field(x0 + 10, Y + 81, w - 80, set ? ISO : r.bootEmpty, stage === 'set') + btn(x0 + w - 64, Y + 80, 54, r.select, false, stage === 'set');
  g += lab(x0 + 10, Y + 108, r.image) + field(x0 + 10, Y + 111, w - 20, set ? r.imageVal : '', stage === 'set', !set);
  g += lab(x0 + 10, Y + 138, r.part) + field(x0 + 10, Y + 141, 112, set ? r.partVal : '', stage === 'set', !set) +
       lab(x0 + 134, Y + 138, r.target) + field(x0 + 134, Y + 141, w - 144, set ? r.targetVal : '', stage === 'set', !set);
  g += head(Y + 168, r.format) + `<rect x="${x0 + 10}" y="${Y + 172}" width="${w - 20}" height="5" rx="2" fill="#E4E8EC"/>`;   // its fields, left as Rufus sets them
  g += head(Y + 188, r.status);
  const done = stage === 'done';
  g += `<rect x="${x0 + 10}" y="${Y + 191}" width="${w - 20}" height="13" rx="2" fill="${done ? '#3FA55B' : '#FFFFFF'}" stroke="#8A939C"/>` +
       tx(x0 + w / 2, Y + 201.5, r.ready, 's-scr-mono', done ? '#FFFFFF' : '#1D2329', 'middle');
  return g + btn(x0 + w - 128, Y + 205, 56, r.start, false, stage === 'set') + btn(x0 + w - 66, Y + 205, 56, r.close);
}

function screen(kind: Screen): string {
  const s = T.screens, setup = s.setup;
  const frameSetup = (h: string) => `<rect x="${X}" y="${Y}" width="${W}" height="${H}" fill="#DCE6F0"/>` +
    `<rect x="${X + 24}" y="${Y + 14}" width="${W - 48}" height="${H - 28}" rx="6" fill="#FFFFFF" stroke="#9AA4AE" stroke-width="1.2"/>` +
    tx(X + 36, Y + 30, setup.win, 's-scr-xs', '#5C6670') + tx(X + 36, Y + 54, h, 's-scr-h', '#1D2329');
  const blue = `<rect x="${X}" y="${Y}" width="${W}" height="${H}" fill="#3D6B8A"/>`;
  switch (kind) {
    case 'ms':
      return `<rect x="${X}" y="${Y}" width="${W}" height="${H}" fill="#FFFFFF"/><rect x="${X}" y="${Y}" width="${W}" height="38" fill="#EEF1F4"/>` +
        `<rect x="${X + 8}" y="${Y + 4}" width="150" height="14" rx="3" fill="#FFFFFF"/>` + tx(X + 14, Y + 15, s.ms.tab, 's-scr-xs') +
        `<rect x="${X + 8}" y="${Y + 21}" width="${W - 16}" height="13" rx="6" fill="#FFFFFF" stroke="#D3D9DF"/>` + tx(X + 18, Y + 31, s.ms.url, 's-scr-xs', '#5C6670') +
        tx(X + 16, Y + 62, s.ms.h, 's-scr-b', '#1D2329') +
        field(X + 16, Y + 76, 270, s.ms.edition) + btn(X + 294, Y + 75, 64, s.ms.confirm, true) +
        field(X + 16, Y + 100, 140, s.ms.lang) + btn(X + 164, Y + 99, 64, s.ms.confirm, true) +
        [0, 1, 2, 3].map((i) => `<rect x="${X + 16}" y="${Y + 130 + i * 10}" width="${i === 3 ? 200 : 340}" height="4" rx="2" fill="#D3D9DF"/>`).join('') +
        `<rect x="${X}" y="${Y + H - 36}" width="${W}" height="36" fill="#F7F8FA" stroke="#D3D9DF"/>` + tx(X + 16, Y + H - 21, ISO, 's-scr', '#1D2329') +
        tx(X + W - 16, Y + H - 21, s.ms.downloading, 's-scr-xs', '#5C6670', 'end') +
        `<rect x="${X + 16}" y="${Y + H - 13}" width="${W - 32}" height="5" rx="2.5" fill="#DFE4E9"/><rect x="${X + 16}" y="${Y + H - 13}" width="${(W - 32) * 0.6}" height="5" rx="2.5" fill="#3C7AE0"/>`;
    case 'rufus-empty': return blue + rufus('empty');
    case 'rufus-set': return blue + rufus('set');
    case 'rufus-done': return blue + rufus('done');
    case 'rufus-ux': {
      const u = s.ux, x0 = X + 22, w = W - 44;
      return blue + rufus('set') + `<rect x="${X}" y="${Y}" width="${W}" height="${H}" fill="#000" opacity=".35"/>` +
        `<rect x="${x0}" y="${Y + 22}" width="${w}" height="${H - 40}" rx="4" fill="#FFFFFF" stroke="#8A939C"/><rect x="${x0}" y="${Y + 22}" width="${w}" height="18" rx="4" fill="#E4E8EC"/>` +
        tx(x0 + 8, Y + 35, u.title) + tx(x0 + 12, Y + 58, u.q, 's-scr-b', '#1D2329') +
        u.opts.map((o, i) => `<rect x="${x0 + 12}" y="${Y + 68 + i * 18}" width="10" height="10" rx="2" fill="#FFFFFF" stroke="var(--path)" stroke-width="1.6"/>` + tx(x0 + 28, Y + 77 + i * 18, o, 's-scr-xs')).join('') +
        btn(x0 + w - 130, Y + H - 40, 56, u.ok, true, true) + btn(x0 + w - 66, Y + H - 40, 56, u.cancel);
    }
    case 'rufus-warn': {
      const v = s.warn, x0 = X + 34, w = W - 68;
      return blue + rufus('set') + `<rect x="${X}" y="${Y}" width="${W}" height="${H}" fill="#000" opacity=".35"/>` +
        `<rect x="${x0}" y="${Y + 50}" width="${w}" height="122" rx="4" fill="#FFFFFF" stroke="#8A939C"/><rect x="${x0}" y="${Y + 50}" width="${w}" height="18" rx="4" fill="#E4E8EC"/>` +
        tx(x0 + 8, Y + 63, v.title) + `<path d="M${x0 + 26} ${Y + 80} l12 21 h-24 z" fill="#F2B23A" stroke="#8F4E05" stroke-width="1.2"/>` + tx(x0 + 26, Y + 98, '!', 's-scr-b', '#1D2329', 'middle') +
        tx(x0 + 48, Y + 88, v.l1, 's-scr-xb', '#1D2329') + tx(x0 + 48, Y + 102, v.l2, 's-scr-xb', '#1D2329') + tx(x0 + 48, Y + 120, v.l3, 's-scr-xs') + tx(x0 + 48, Y + 134, v.l4, 's-scr-xs') +
        btn(x0 + w - 130, Y + 148, 56, s.ux.ok, true, true) + btn(x0 + w - 66, Y + 148, 56, s.ux.cancel);
    }
    case 'boot': {
      const b = s.bootMenu;
      return `<rect x="${X}" y="${Y}" width="${W}" height="${H}" fill="#0C0C0C"/>` + tx(X + W / 2, Y + 40, b.title, 's-mono15', '#E6E6E6', 'middle') +
        b.items.map((t, i) => (i === 0 ? `<rect x="${X + 60}" y="${Y + 62}" width="${W - 120}" height="24" fill="#E6E6E6"/>` : '') +
          tx(X + 76, Y + 79 + i * 30, `${i + 1}. ${t}`, 's-mono13', i === 0 ? '#0C0C0C' : '#E6E6E6')).join('') +
        tx(X + W / 2, Y + H - 24, b.hint, 's-mono12', '#9A9A9A', 'middle');
    }
    case 'setup-start': {
      const u = setup.start;
      const radio = (y: number, t: string, on: boolean) => `<circle cx="${X + 46}" cy="${y - 4}" r="6" fill="#FFFFFF" stroke="#5F6A75" stroke-width="1.4"/>` +
        (on ? `<circle cx="${X + 46}" cy="${y - 4}" r="3.2" fill="#2B66C8"/>` : '') + tx(X + 60, y, t, on ? 's-scr-b' : 's-scr');
      return frameSetup(u.h) + radio(Y + 84, u.a, true) + radio(Y + 106, u.b, false) +
        `<rect x="${X + 40}" y="${Y + 124}" width="12" height="12" rx="2" fill="#2B66C8" stroke="var(--path)" stroke-width="1.6"/><path d="M${X + 43} ${Y + 130} l3 3 l5 -6" stroke="#FFFFFF" stroke-width="1.8" fill="none"/>` +
        tx(X + 60, Y + 134, u.agree[0]!) + tx(X + 60, Y + 148, u.agree[1]!) + btn(X + W - 104, Y + H - 40, 66, setup.next, true, true);
    }
    case 'setup-key': {
      const u = setup.key;
      return frameSetup(u.h) + `<rect x="${X + 40}" y="${Y + 72}" width="${W - 80}" height="22" rx="3" fill="#FFFFFF" stroke="#9AA4AE"/>` + tx(X + 48, Y + 87, u.box, 's-scr', '#8A939C') +
        `<rect x="${X + 36}" y="${Y + 106}" width="${textW(u.none) + 10}" height="20" rx="3" fill="none" stroke="var(--path)" stroke-width="2"/>` + tx(X + 41, Y + 120, u.none, 's-scr-b', '#2B66C8') +
        btn(X + W - 104, Y + H - 40, 66, setup.next, true);
    }
    case 'setup-where': {
      const u = setup.where;
      return frameSetup(u.h) + `<rect x="${X + 40}" y="${Y + 70}" width="${W - 80}" height="18" fill="#EEF1F4"/>` + tx(X + 48, Y + 83, u.col, 's-scr-xb', '#4A535C') +
        `<rect x="${X + 40}" y="${Y + 88}" width="${W - 80}" height="22" fill="#D6E4F7" stroke="var(--path)" stroke-width="2"/>` + tx(X + 48, Y + 103, u.row, 's-scr-b', '#1D2329') +
        btn(X + W - 176, Y + H - 40, 66, setup.next) + btn(X + W - 104, Y + H - 40, 66, setup.install, true, true);
    }
    case 'setup-copy': {
      const u = setup.copy;
      return frameSetup(u.h) + `<rect x="${X + 40}" y="${Y + 82}" width="${W - 80}" height="8" rx="4" fill="#DFE4E9"/><rect x="${X + 40}" y="${Y + 82}" width="${(W - 80) * 0.42}" height="8" rx="4" fill="#2B66C8"/>` +
        tx(X + 40, Y + 114, u.sub, 's-scr', '#5C6670');
    }
    case 'oobe': {
      const o = s.oobe;
      return `<rect x="${X}" y="${Y}" width="${W}" height="${H}" fill="#EAF0F7"/>` + tx(X + 30, Y + 44, o.h, 's-scr-h', '#1D2329') +
        o.list.map((t, i) => (i === 1 ? `<rect x="${X + 30}" y="${Y + 86}" width="200" height="22" rx="3" fill="#D6E4F7" stroke="var(--path)" stroke-width="2"/>` : '') +
          tx(X + 40, Y + 75 + i * 26, t, i === 1 ? 's-scr-b' : 's-scr', '#1D2329')).join('') + btn(X + W - 96, Y + H - 34, 66, o.yes, true, true);
    }
    case 'desktop':
      return blue + `<path d="M${X} ${Y + 170} C ${X + 120} ${Y + 130}, ${X + 250} ${Y + 190}, ${X + W} ${Y + 150} L${X + W} ${Y + H} L${X} ${Y + H} Z" fill="#4F7F9E"/>` +
        `<rect x="${X + 14}" y="${Y + 14}" width="22" height="22" rx="3" fill="#D5DCE3"/><rect x="${X}" y="${Y + H - 20}" width="${W}" height="20" fill="#E8ECF0"/>` +
        `<circle cx="${X + W / 2 - 40}" cy="${Y + H - 10}" r="6" fill="#5A6670"/>` +
        [0, 1, 2].map((i) => `<rect x="${X + W / 2 - 24 + i * 22}" y="${Y + H - 17}" width="15" height="14" rx="3" fill="#B8C1CA"/>`).join('');
  }
}

/* ---------------------------------------------------------------- the drives and what they hold */
function drawing(id: BoxId, x: number, s: number): string {
  const cx = x + BOX_W / 2;
  if (id === 'server') {   // a rack server's front: drive bays and lights
    let g = `<rect x="${cx - 62}" y="392" width="124" height="40" rx="3" fill="var(--sunken)" stroke="var(--edge)" stroke-width="1.8"/>`;
    for (let r = 0; r < 2; r++) for (let c = 0; c < 4; c++) g += `<rect x="${cx - 54 + c * 22}" y="${398 + r * 15}" width="18" height="11" rx="1.5" fill="var(--sheet)" stroke="var(--edge)" stroke-width="1.2"/>`;
    return g + `<circle cx="${cx + 44}" cy="403" r="3" fill="#3FBF6F"/><circle cx="${cx + 54}" cy="403" r="3" fill="#3FBF6F"/>`;
  }
  if (id === 'pc') {       // a tower's front, with the stick in its port while it is plugged in
    return `<rect x="${cx - 22}" y="384" width="44" height="56" rx="3" fill="var(--sunken)" stroke="var(--edge)" stroke-width="1.8"/>` +
      `<circle cx="${cx}" cy="396" r="4" fill="none" stroke="var(--edge)" stroke-width="1.4"/><rect x="${cx - 6}" y="408" width="12" height="4" fill="var(--metal)" stroke="var(--edge)"/>` +
      (s >= 2 && s <= 5 ? `<rect x="${cx - 5}" y="412" width="10" height="16" rx="2" fill="var(--sheet)" stroke="var(--edge)" stroke-width="1.4"/>` : '');
  }
  if (id === 'usb') return `<rect x="${cx - 40}" y="400" width="62" height="24" rx="5" fill="var(--sunken)" stroke="var(--edge)" stroke-width="1.8"/>` +
    `<rect x="${cx + 22}" y="405" width="20" height="14" fill="var(--metal)" stroke="var(--edge)" stroke-width="1.4"/><circle cx="${cx - 28}" cy="412" r="2.5" fill="${s >= 2 && s <= 10 ? '#3FBF6F' : 'var(--muted)'}"/>`;
  // Dara's laptop, top-down: CPU, two RAM sticks, SSD, firmware chip, each in its job's colour
  return `<rect x="${cx - 64}" y="386" width="128" height="50" rx="4" fill="var(--role-power)" stroke="var(--edge)" stroke-width="1.8"/>` +
    `<rect x="${cx - 54}" y="394" width="20" height="20" rx="2" fill="var(--role-process)" stroke="var(--edge)" stroke-width="1.3"/>` +
    `<rect x="${cx - 24}" y="393" width="44" height="7" rx="1" fill="var(--role-memory)" stroke="var(--edge)" stroke-width="1.2"/><rect x="${cx - 24}" y="403" width="44" height="7" rx="1" fill="var(--role-memory)" stroke="var(--edge)" stroke-width="1.2"/>` +
    `<rect x="${cx + 24}" y="416" width="32" height="12" rx="1" fill="var(--role-storage)" stroke="var(--edge)" stroke-width="1.2"/>` +
    `<rect x="${cx - 50}" y="422" width="10" height="7" rx="1" fill="var(--role-storage)" stroke="var(--edge)" stroke-width="1.2"/>`;
}

function state(s: number, q: boolean): State {
  const d = T.steps[s - 1]!, R = T.rows;
  const screens: Screen[] = ['ms', 'rufus-empty', 'rufus-set', q ? 'rufus-warn' : 'rufus-ux', 'rufus-done', 'boot', 'setup-start', 'setup-key', 'setup-where', 'setup-copy', 'oobe', 'desktop'];
  const active: BoxId[] = s === 1 ? ['server', 'pc'] : s === 2 ? ['server', 'pc', 'usb'] : s <= 5 ? ['pc', 'usb'] : s <= 10 ? ['usb', 'laptop'] : ['laptop'];
  const box: State['box'] = {
    server: { sub: '', rows: [{ t: R.isoServer, k: 'storage', hot: s === 1 }, { t: R.rufusServer, k: 'storage', hot: s === 2 }] },
    pc: { sub: '', rows: s === 1 ? [{ t: ISO, k: 'storage', partial: true, hot: true }] : [{ t: ISO, k: 'storage', hot: s === 3 || s === 5 }, { t: R.rufusFile, k: 'storage', hot: s === 2 }] },
    usb: { sub: s >= 11 ? R.unplugged : '', rows: s === 1 ? [{ t: R.notIn, k: 'empty' }]
      : s <= 4 ? [{ t: s === 4 && q ? R.oldErase : R.old, k: 'old', warn: s === 4 && q }]
      : [{ t: R.installer, k: 'storage', hot: s === 5 || s === 6 || s === 10 }] },
    laptop: { sub: s >= 11 ? R.installed : '', rows: [{ t: R.fw, k: 'storage', hot: s === 6 },
      s < 6 ? { t: R.ramEmpty, k: 'empty' } : s <= 10 ? { t: R.ramSetup, k: 'memory', hot: s === 6 } : { t: R.ramWin, k: 'memory', hot: true },
      s < 10 ? { t: R.ssdEmpty, k: 'empty', hot: s === 9 } : s === 10 ? { t: R.ssdCopy, k: 'storage', partial: true, hot: true } : { t: R.ssdWin, k: 'storage', hot: true }] },
  };
  const flows: State['flows'] = s <= 2 ? [{ from: 0, to: 1, label: 'download' }] : s === 5 ? [{ from: 1, to: 2, label: 'writes' }]
    : s === 6 ? [{ from: 2, to: 3, label: 'starts' }] : s === 10 ? [{ from: 2, to: 3, label: 'copies' }] : [];
  return { s, d, screen: screens[s - 1]!, active, box, flows, internal: s >= 11 };
}

export function learnInstall(root: HTMLElement, first: number): View {
  const S = { s: Math.min(INSTALL_STEPS, Math.max(1, first || 1)), q: false };

  const panelA = (st: State) => {
    let g = panel(0, 0, 400, 292) + `<text class="s-ph" x="16" y="24">${esc(T.where[st.d.place])}</text>`;
    g += `<clipPath id="s-pa"><rect x="2" y="32" width="396" height="258" rx="10"/></clipPath><g clip-path="url(#s-pa)"><g transform="${SCENE_T}">`;
    g += `<line x1="0" y1="268" x2="400" y2="268" stroke="var(--edge)" stroke-width="2"/>`;
    let screenAt: Pt, filesAt: Pt;
    if (st.d.place === 'pc') {
      // the shop PC: a tower on the floor, a desk with a monitor and keyboard; the technician types, Dara watches
      g += `<rect x="20" y="172" width="40" height="96" rx="3" fill="var(--sunken)" stroke="var(--edge)" stroke-width="2"/>` +
           `<circle cx="40" cy="186" r="4" fill="none" stroke="var(--edge)" stroke-width="1.6"/><path d="M28 228 h24 M28 236 h24 M28 244 h24" stroke="var(--edge)" stroke-width="1.2" opacity=".5"/>` +
           `<rect x="48" y="197" width="9" height="5" fill="var(--metal)" stroke="var(--edge)" stroke-width="1.2"/>`;
      if (st.s >= 2) g += `<rect x="57" y="196" width="16" height="7" rx="2" fill="var(--sunken)" stroke="var(--edge)" stroke-width="1.4"/>` +
                         `<text class="s-lbl" x="96" y="248">${esc(T.usbStick)}</text><path class="s-leader" d="M100 238 L72 206"/>`;
      g += `<rect x="76" y="216" width="8" height="52" fill="var(--sunken)" stroke="var(--edge)" stroke-width="1.6"/><rect x="220" y="216" width="8" height="52" fill="var(--sunken)" stroke="var(--edge)" stroke-width="1.6"/>`;
      g += `<rect x="292" y="150" width="7" height="78" rx="2" fill="var(--sunken)" stroke="var(--edge)" stroke-width="1.6"/>` +
           `<rect x="226" y="224" width="73" height="7" rx="2" fill="var(--sunken)" stroke="var(--edge)" stroke-width="1.6"/>` +
           `<path d="M262 231 L262 256 M242 266 L282 266 M262 256 L242 266 M262 256 L282 266" stroke="var(--edge)" stroke-width="2.4" fill="none"/>`;
      g += person({ x: 252, y: 221, f: -1, pose: 'sitType', who: 'tech', name: T.names.tech, floor: 268 });
      g += `<rect x="70" y="208" width="164" height="8" rx="2" fill="var(--sunken)" stroke="var(--edge)" stroke-width="2"/>` +
           `<rect x="160" y="203" width="46" height="5" rx="1.5" fill="var(--metal)" stroke="var(--edge)" stroke-width="1.4"/>` +
           `<rect x="96" y="203" width="30" height="5" rx="1.5" fill="var(--sunken)" stroke="var(--edge)" stroke-width="1.4"/><rect x="109" y="182" width="4" height="22" fill="var(--edge)"/>` +
           `<rect x="106" y="126" width="8" height="58" rx="2" fill="var(--edge)"/><path d="M116 130 L116 180" stroke="#7FB2E5" stroke-width="2.2" stroke-linecap="round"/>`;
      g += person({ x: 344, y: 189, f: -1, pose: 'stand', who: 'dara', name: T.names.dara, floor: 268 });
      screenAt = sc([111, 155]); filesAt = sc([40, 268]);
    } else {
      // the counter: Dara's laptop; the technician works on it, then Dara does the first setup
      const daraTypes = !!st.d.dara;
      g += shopCounter();
      g += person({ x: 306, y: 191, f: -1, pose: daraTypes ? 'stand' : 'standType', who: 'tech', name: T.names.tech, floor: 268 });
      g += COUNTER;
      const lap = daraTypes ? laptopSide([196, 178], -1) : laptopSide([232, 178], 1);
      g += lap.svg;
      g += st.s <= 10
        ? `<rect x="290" y="175" width="14" height="5" rx="1.5" fill="var(--sunken)" stroke="var(--edge)" stroke-width="1.4"/><text class="s-lbl" x="296" y="212" text-anchor="middle">${esc(T.usbStick)}</text><path class="s-leader" d="M296 200 L297 182"/>`
        : `<rect x="296" y="176" width="16" height="4" rx="1.5" fill="var(--sunken)" stroke="var(--edge)" stroke-width="1.4"/>`;   // unplugged, lying on the counter
      g += person({ x: daraTypes ? 150 : 110, y: 189, f: 1, pose: daraTypes ? 'standType' : 'stand', who: 'dara', name: T.names.dara, floor: 268 });
      screenAt = sc(lap.screen); filesAt = sc(lap.base);
    }
    g += `</g></g>`;
    return { g, screenAt, filesAt };
  };

  const panelB = (st: State) => panel(416, 0, 441, 292) +
    `<text class="s-ph" x="432" y="24">${esc(st.d.place === 'pc' ? T.panels.screenPc : T.panels.screenLaptop)}</text>` +
    `<rect x="432" y="34" width="412" height="250" rx="10" fill="#1A1A1A" stroke="var(--edge)" stroke-width="2"/>` +
    `<clipPath id="s-disp"><rect x="${X}" y="${Y}" width="${W}" height="${H}"/></clipPath><g clip-path="url(#s-disp)">${screen(st.screen)}</g>`;

  const panelC = (st: State) => {
    let g = panel(0, 310, 857, 287) + `<text class="s-ph" x="16" y="333">${esc(T.panels.files)}</text><text class="s-hint" x="190" y="333">${esc(T.panels.filesHint)}</text>`;
    BOXES.forEach((id, i) => {
      const x = BX(i), b = st.box[id], on = st.active.includes(id), names = T.boxes[id]!;
      g += `<g class="s-box${on ? ' on' : ''}" opacity="${on ? 1 : 0.42}"><rect x="${x}" y="${BOX_Y}" width="${BOX_W}" height="${BOX_H}" rx="8" fill="var(--sheet)" stroke="var(--edge)" stroke-width="${on ? 2 : 1.5}"/>`;
      g += `<text class="s-box-t" x="${x + 10}" y="${BOX_Y + 18}">${esc(names[0])}</text><text class="s-box-s" x="${x + 10}" y="${BOX_Y + 33}">${esc(b.sub || names[1])}</text>`;
      g += drawing(id, x, st.s);
      b.rows.forEach((r, k) => {
        const y = ROW_Y + k * 27, w = BOX_W - (id === 'laptop' ? 34 : 20);
        if (r.k === 'empty') g += `<rect x="${x + 10}" y="${y}" width="${w}" height="22" rx="4" fill="none" stroke="${r.hot ? 'var(--path)' : 'var(--muted)'}" stroke-width="${r.hot ? 2 : 1.4}" stroke-dasharray="4 3"/>`;
        else {
          const fill = r.k === 'memory' ? 'var(--role-memory)' : r.k === 'old' ? 'var(--sunken)' : 'var(--role-storage)';
          g += `<rect x="${x + 10}" y="${y}" width="${w}" height="22" rx="4" fill="var(--sheet)" stroke="var(--edge)" stroke-width="1.3"/>` +
               `<rect x="${x + 10}" y="${y}" width="${r.partial ? w * 0.55 : w}" height="22" rx="4" fill="${fill}" stroke="${r.hot ? 'var(--path)' : 'var(--edge)'}" stroke-width="${r.hot ? 2 : 1.3}"/>`;
        }
        g += `<text class="s-box-row${r.k === 'empty' ? ' dim' : ''}${r.hot ? ' hot' : ''}${r.warn ? ' warn' : ''}" x="${x + 17}" y="${y + 15}">${esc(r.t)}</text>`;
      });
      g += `</g>`;
    });
    for (const f of st.flows) {   // between drives, along the bottom
      const a = BX(f.from) + BOX_W / 2, b = BX(f.to) + BOX_W / 2, y = BOX_Y + BOX_H + 16;
      g += flowPath(`M${a} ${BOX_Y + BOX_H} L${a} ${y} L${b} ${y} L${b} ${BOX_Y + BOX_H + 2}`, T.flows[f.label], [(a + b) / 2, y]);
    }
    if (st.internal) {            // inside the laptop: from its SSD to its RAM
      const x = BX(3) + BOX_W - 14, yRam = ROW_Y + 27 + 11, ySsd = ROW_Y + 54 + 11;
      g += flowPath(`M${x} ${ySsd} L${x + 6} ${ySsd} L${x + 6} ${yRam} L${x} ${yRam}`, T.flows.boots, [BX(3) + BOX_W / 2, BOX_Y + BOX_H - 12]);
    }
    return g;
  };

  const home = topicOf((c) => c.kind === 'learn' && c.page === 'install');
  const backHref = home ? href({ view: 'shelf', topic: home.topic.id }) : '#/';
  const backLabel = home ? backTo(home.topic) : 'Back to Home';
  root.innerHTML = `${topBar(`<h1 class="title">${esc(T.title)}</h1>`, backLink(backHref, backLabel), false, home ? home.topic.name : 'Software')}${frame({ ribbonLabel: 'Parts of the installation', note: T.note })}`;
  wireTopBar(root);
  const $ = <E extends HTMLElement = HTMLElement>(id: string) => root.querySelector<E>(`#${id}`)!;

  const render = (focusTitle = false) => {
    const st = state(S.s, S.q), d = st.d;
    const A = panelA(st);
    const [sx, sy] = A.screenAt, [fx, fy] = A.filesAt;
    const ly = st.d.place === 'pc' ? 50 : Math.min(sy, 150);
    const toScreen = st.d.place === 'pc' ? `M${sx} ${sy - 14} L${sx} ${ly} L416 ${ly}` : `M${sx + 14} ${sy} L416 ${ly}`;
    const target = BX(st.d.place === 'pc' ? 1 : 3) + BOX_W / 2;
    $('pic').innerHTML = `<title id="pic-title">${esc(`${d.title}. ${d.what}`)}</title>${ARROW_DEFS}<g id="s-art">` + A.g + panelB(st) + panelC(st) +
      `<circle cx="${sx}" cy="${sy}" r="14" fill="none" stroke="var(--marker-strong)" stroke-width="2.5"/><path class="s-link" d="${toScreen}"/><circle class="s-link-dot" cx="416" cy="${ly}" r="4"/>` +
      `<text class="s-link-t" x="410" y="${ly - 8}" text-anchor="end">${esc(T.links.screen)}</text>` +
      `<path class="s-link" d="M${fx} ${fy + 2} L${fx} 302 L${target} 302 L${target} 310"/><circle class="s-link-dot" cx="${target}" cy="310" r="4"/>` +
      `<text class="s-link-t" x="${target + 8}" y="306">${esc(T.links.files)}</text></g>`;
    $('crops').innerHTML = crops(['0 0 404 296', '412 0 448 296', '0 306 432 294', '420 306 440 294']);

    const part = T.parts.find((p) => p.steps.includes(S.s))!;
    $('ribbon').innerHTML = T.parts.map((p) => `<li><button type="button" data-go="${p.steps[0]}"${p === part ? ' aria-current="step"' : ''}>${p.n} · ${esc(p.name)}</button></li>`).join('');
    $('count').textContent = `Step ${S.s} of ${INSTALL_STEPS} · ${part.name}`;
    $('title').textContent = d.title;
    $('what').textContent = d.what;
    $('example').hidden = true; $('hook').hidden = true;
    $('words').innerHTML = wordsHtml(d.words);
    let controls = '', readout = '', warn = false;
    if (S.s === 4) { controls = `<button class="btn" type="button" id="c-ok">${esc(S.q ? T.again : T.ok)}</button>`; if (S.q) { readout = T.warnSay; warn = true; } }
    if (d.note) { readout = d.note; warn = true; }
    if (d.more) controls = `<a class="btn" href="${href({ view: 'learn', page: 'software', step: '1.3' })}">${esc(d.more)}</a>`;
    $('controls').innerHTML = controls;
    $('readout').textContent = readout; $('readout').dataset.warn = warn ? '1' : '0';
    $('dots').innerHTML = part.steps.map((k) => `<button type="button" data-go="${k}"${k === S.s ? ' aria-current="step"' : ''} aria-label="Step ${k}">${k}</button>`).join('');
    $<HTMLButtonElement>('back').disabled = S.s === 1;
    $<HTMLButtonElement>('next').disabled = S.s === INSTALL_STEPS;
    if (focusTitle) $('title').focus();
  };

  const go = (k: number) => {
    if (!(k >= 1 && k <= INSTALL_STEPS) || k === S.s) return;
    S.s = k; S.q = false;
    history.replaceState(null, '', href({ view: 'learn', page: 'install', step: String(k) }));
    render(true);
  };
  const onClick = (e: Event) => {
    const b = (e.target as HTMLElement).closest<HTMLButtonElement>('button');
    if (!b || !root.contains(b)) return;
    if (b.dataset.go) go(Number(b.dataset.go));
    else if (b.id === 'back') go(S.s - 1);
    else if (b.id === 'next') go(S.s + 1);
    else if (b.id === 'c-ok') { S.q = !S.q; render(); $('c-ok').focus(); }
  };
  const onKey = (e: KeyboardEvent) => {
    if (e.altKey || e.ctrlKey || e.metaKey || (e.target as HTMLElement).closest('input, textarea, [role="tablist"], .bar')) return;
    if (e.key === 'ArrowRight') go(S.s + 1);
    if (e.key === 'ArrowLeft') go(S.s - 1);
  };
  root.addEventListener('click', onClick);
  document.addEventListener('keydown', onKey);
  render();
  return { dispose: () => { root.removeEventListener('click', onClick); document.removeEventListener('keydown', onKey); } };
}
