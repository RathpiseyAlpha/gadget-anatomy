// #/learn/software/<step>: How software runs a computer (design/software-illustration-plan.md Part 1, Scenes 1–4;
// SPEC decision 21). Three views of one moment: the situation, screen, and inside the laptop.
import {
  SOFTWARE as T,
  SOFTWARE_ORDER as ORDER,
  type DriverMode,
  type ErrorState,
  type NetMode,
  type SecurityTab,
  type ShellKind,
  type SoftwareStep,
  type SoftwareStepText,
  type UiTask,
  type UtilityKind,
} from '../content/learn.ts';
import { backTo, topicOf } from '../content/topics.ts';
import { href } from '../router.ts';
import { backLink, esc, topBar, wireTopBar, type View } from './common.ts';
import { ARROW_DEFS, COUNTER, crops, flowPath, frame, laptopSide, panel, person, SCENE_T, sc, shopCounter, textW, wordsHtml } from './learn-kit.ts';
import { renderExtraSoftwareStep } from './learn-software-more.ts';

type Pt = [number, number];
type RamRow = { label: string; n: number; moved: number };
type SsdRow = { label: string; empty?: boolean; partial?: boolean; dim?: boolean; page?: boolean; chips?: string[]; none?: string };
type Flow = 'starts' | 'looks' | 'copies' | 'loads' | 'runs';
interface State {
  key: SoftwareStep; d: SoftwareStepText; screen: 'firmware' | 'installer' | 'two' | 'four'; usb: boolean;
  cpu: string; ram: RamRow[]; ssd: SsdRow[]; flows: Flow[]; movesOut: boolean; pageHere: boolean; alt: string;
}

const CAP = 24, MAX_TABS = 6;   // RAM in indicative units; up to six browser tabs
const FLOWS: Record<Flow, [string, Pt, boolean?]> = {
  starts: ['M185 514 L185 450', [128, 482]],
  looks: ['M222 432 Q 244 446 262 466', [336, 456], true],
  copies: ['M58 481 C 120 481, 180 487, 246 487', [150, 470]],
  loads: ['M380 468 L380 432', [352, 454]],
  runs: ['M256 428 Q 240 444 226 440', [236, 460]],
};

export function learnSoftware(root: HTMLElement, first: SoftwareStep): View {
  const S = {
    s: first,
    os: true,
    tabs: 3,
    sheetUsed: false,
    moved: {} as Record<string, number>,
    last: '',
    justMoved: [] as string[],
    backFrom: false,
    cpuIdx: 1, // starts on Music player so playback while editing slides is immediate
    fileSaved: false,
    driver: 'none' as DriverMode,
    secTab: 'lock' as SecurityTab,
    netMode: 'both' as NetMode,
    errState: 'normal' as ErrorState,
    uiTask: '1' as UiTask,
    shell: 'bash' as ShellKind,
    utilSolved: { '4.1': false, '4.2': false, '4.3': false, '4.4': false } as Record<'4.1' | '4.2' | '4.3' | '4.4', boolean>,
    utilWrong: null as UtilityKind | null,
  };
  const isCoreStep = (k: SoftwareStep) => k === '1.1' || k === '1.2' || k === '1.3' || k === '2.2';

  /* RAM in step 2.2: each program's memory in units. When RAM is full the OS moves parts of the memory of programs not
     in use right now to the page file: never all of a program, and never the one in use. */
  const ramItems = () => {
    const it = [{ id: 'os', n: 7, can: 0 }, { id: 'music', n: 2, can: 0 }, { id: 'slides', n: 2, can: S.sheetUsed ? 1 : 0 },
                { id: 'sheet', n: 3, can: S.sheetUsed ? 0 : 2 }, { id: 'browser', n: 3, can: 0 }];
    for (let i = 1; i <= S.tabs; i++) it.push({ id: `t${i}`, n: 2, can: i === S.tabs ? 0 : 1 });
    return it;
  };
  const inRam = (x: { id: string; n: number }) => x.n - (S.moved[x.id] ?? 0);
  const ramUsed = () => ramItems().reduce((a, x) => a + inRam(x), 0);
  const rebalance = () => {
    const items = ramItems(), moved: string[] = [];
    for (const x of [...items.filter((x) => x.id === 'sheet' || x.id === 'slides'), ...items.filter((x) => x.id[0] === 't')]) {
      while (ramUsed() > CAP && (S.moved[x.id] ?? 0) < x.can) {
        S.moved[x.id] = (S.moved[x.id] ?? 0) + 1;
        if (!moved.includes(x.id)) moved.push(x.id);
      }
    }
    return moved;
  };
  const movedIds = () => ramItems().map((x) => x.id).filter((id) => (S.moved[id] ?? 0) > 0);
  const listText = (ids: string[]) => {
    const n = T.memory.names, out: string[] = [];
    if (ids.includes('sheet')) out.push(n.sheet);
    if (ids.includes('slides')) out.push(n.slides);
    if (ids.some((id) => id[0] === 't')) out.push(n.tabs);
    return out.length < 2 ? out.join('') : `${out.slice(0, -1).join(', ')} and ${out[out.length - 1]}`;
  };

  /* ---------------------------------------------------------------- one state of the step, read by every view */
  const state = (): State => {
    const key = S.s, d = T.steps[key];
    const st: State = { key, d, screen: 'firmware', usb: false, cpu: '', ram: [], ssd: [], flows: [], movesOut: false, pageHere: false, alt: d.alt };
    const rows = (a: [string, number][]) => a.map(([label, n]) => ({ label, n, moved: 0 }));
    if (key === '1.1') Object.assign(st, { cpu: T.running.firmware, ram: rows([[T.ramFirmware, 4]]), ssd: [{ empty: true, label: T.ssd.empty }], flows: ['starts', 'looks'] });
    else if (key === '1.2') Object.assign(st, { screen: 'installer', usb: true, cpu: T.running.installer, ram: rows([[T.ramInstaller, 4]]), ssd: [{ label: T.ssd.copying, partial: true }], flows: ['copies'] });
    else if (key === '1.3') {
      if (S.os) Object.assign(st, { screen: 'two', cpu: T.running.two, ram: rows(T.ram13), ssd: [{ label: T.ssd.os }, { label: T.ssd.word }, { label: T.ssd.sheet }], flows: ['loads', 'runs'] });
      else Object.assign(st, { cpu: T.running.firmware, ram: rows([[T.ramFirmware, 4]]), alt: T.remove.alt, flows: ['starts', 'looks'],
        ssd: [{ empty: true, label: T.ssd.noOs }, { label: T.ssd.word + T.ssd.cannot, dim: true }, { label: T.ssd.sheet + T.ssd.cannot, dim: true }] });
    } else {
      const items = ramItems(), m = T.memory;
      st.ram = items.filter((x) => x.id[0] !== 't').map((x) => ({ label: m.seg[x.id] ?? x.id, n: inRam(x), moved: S.moved[x.id] ?? 0 }));
      const tabs = items.filter((x) => x.id[0] === 't');
      st.ram.push({ label: m.tabs(S.tabs), n: tabs.reduce((a, x) => a + inRam(x), 0), moved: tabs.reduce((a, x) => a + (S.moved[x.id] ?? 0), 0) });
      const chips: string[] = [];
      if (S.moved.sheet) chips.push(m.pf.sheet);
      if (S.moved.slides) chips.push(m.pf.slides);
      const tabsMoved = tabs.filter((x) => S.moved[x.id]).length;
      if (tabsMoved) chips.push(m.pf.tabs(tabsMoved));
      Object.assign(st, { screen: 'four', cpu: T.running.four, ssd: [{ label: m.rows.all }, { page: true, label: m.rows.page, chips, none: m.rows.empty }],
        flows: ['loads', 'runs'], movesOut: chips.length > 0, pageHere: true });
    }
    return st;
  };

  /* ---------------------------------------------------------------- the situation */
  const panelA = (st: State) => {
    let g = panel(0, 0, 400, 292) + `<text class="s-ph" x="16" y="24">${esc(st.d.where)}</text>`;
    g += `<clipPath id="s-pa"><rect x="2" y="32" width="396" height="258" rx="10"/></clipPath><g clip-path="url(#s-pa)"><g transform="${SCENE_T}">`;
    g += `<line x1="0" y1="268" x2="400" y2="268" stroke="var(--edge)" stroke-width="2"/>`;
    let lap;
    if (st.d.place === 'shop') {
      g += shopCounter();
      g += person({ x: 306, y: 191, f: -1, pose: st.key === '1.2' ? 'standType' : 'stand', who: 'tech', name: T.names.tech, floor: 268 });
      g += COUNTER;
      lap = laptopSide([232, 178], 1);
      g += lap.svg;
      if (st.key === '1.2') g += `<rect x="290" y="175" width="14" height="5" rx="1.5" fill="var(--metal)" stroke="var(--edge)" stroke-width="1.4"/>` +
                                 `<text class="s-lbl" x="300" y="210" text-anchor="middle">${esc(T.parts.usbStick)}</text><path class="s-leader" d="M298 198 L297 182"/>`;
      g += person({ x: 110, y: 189, f: 1, pose: 'stand', who: 'dara', name: T.names.dara, floor: 268 });
    } else {
      g += `<rect x="236" y="60" width="110" height="80" rx="3" fill="var(${st.d.night ? '--sky-night' : '--sky-day'})" stroke="var(--edge)" stroke-width="2"/>` +
           `<line x1="291" y1="60" x2="291" y2="140" stroke="var(--edge)" stroke-width="2"/>`;
      if (st.d.night) g += `<circle cx="322" cy="84" r="9" fill="#F2E6B8"/><circle cx="327" cy="80" r="8" fill="var(--sky-night)"/><path d="M350 206 L320 176 L366 168 Z" fill="var(--lamp)"/>`;
      g += `<rect x="186" y="214" width="8" height="54" fill="var(--sunken)" stroke="var(--edge)" stroke-width="1.6"/><rect x="368" y="214" width="8" height="54" fill="var(--sunken)" stroke="var(--edge)" stroke-width="1.6"/>`;
      g += `<rect x="96" y="150" width="7" height="78" rx="2" fill="var(--sunken)" stroke="var(--edge)" stroke-width="1.6"/>` +
           `<rect x="96" y="224" width="72" height="7" rx="2" fill="var(--sunken)" stroke="var(--edge)" stroke-width="1.6"/>` +
           `<path d="M132 231 L132 256 M112 266 L152 266 M132 256 L112 266 M132 256 L152 266" stroke="var(--edge)" stroke-width="2.4" fill="none"/>`;
      g += person({ x: 146, y: 221, f: 1, pose: 'sitType', who: 'dara', name: T.names.dara, floor: 268 });
      g += `<rect x="180" y="208" width="200" height="8" rx="2" fill="var(--sunken)" stroke="var(--edge)" stroke-width="2"/>`;
      lap = laptopSide([194, 204], -1);
      g += lap.svg + `<rect x="290" y="202" width="22" height="4" rx="1.5" fill="var(--edge)"/>` +
           `<path d="M336 206 L348 206 M342 206 L334 182 L348 168" stroke="var(--edge)" stroke-width="2.4" fill="none" stroke-linecap="round"/>` +
           `<path d="M338 172 L358 164 L362 176 Z" fill="var(--sunken)" stroke="var(--edge)" stroke-width="1.8"/>`;
    }
    g += `</g></g>`;
    return { g, screen: sc(lap.screen), base: sc(lap.base) };
  };

  /* ---------------------------------------------------------------- the screen, drawn generic (no copied interface) */
  const screen = (kind: State['screen']) => {
    const X = 444, Y = 46, W = 388, H = 226, s = T.screens;
    const win = (x: number, y: number, w: number, h: number, title: string, body: string) =>
      `<g><rect x="${x}" y="${y}" width="${w}" height="${h}" rx="4" fill="#FFFFFF" stroke="#9AA4AE" stroke-width="1.2"/>` +
      `<rect x="${x}" y="${y}" width="${w}" height="18" rx="4" fill="#EEF1F4"/><rect x="${x}" y="${y + 14}" width="${w}" height="4" fill="#EEF1F4"/>` +
      `<text x="${x + 8}" y="${y + 13}" class="s-scr" fill="#2A3138">${esc(title)}</text>` +
      `<path d="M${x + w - 34} ${y + 9} h6 M${x + w - 22} ${y + 6} h6 v6 h-6 z M${x + w - 10} ${y + 6} l6 6 M${x + w - 4} ${y + 6} l-6 6" stroke="#5F6A75" stroke-width="1.2" fill="none"/>${body}</g>`;
    const lines = (x: number, y: number, w: number, n: number, gap = 9) => Array.from({ length: n }, (_, i) => `<rect x="${x}" y="${y + i * gap}" width="${w * (i % 3 === 2 ? 0.6 : 1)}" height="3.5" rx="1.5" fill="#C3CAD1"/>`).join('');
    const desktop = `<rect x="${X}" y="${Y}" width="${W}" height="${H}" fill="#3D6B8A"/><path d="M${X} ${Y + 170} C ${X + 120} ${Y + 130}, ${X + 250} ${Y + 190}, ${X + W} ${Y + 150} L${X + W} ${Y + H} L${X} ${Y + H} Z" fill="#4F7F9E"/>`;
    const taskbar = (n: number) => `<rect x="${X}" y="${Y + H - 20}" width="${W}" height="20" fill="#E8ECF0"/><circle cx="${X + 14}" cy="${Y + H - 10}" r="6" fill="#5A6670"/>` +
      Array.from({ length: n }, (_, i) => `<rect x="${X + 30 + i * 22}" y="${Y + H - 17}" width="15" height="14" rx="3" fill="#B8C1CA"/><rect x="${X + 34 + i * 22}" y="${Y + H - 2.5}" width="7" height="2" rx="1" fill="#3C7AE0"/>`).join('');
    if (kind === 'firmware') {
      return `<rect x="${X}" y="${Y}" width="${W}" height="${H}" fill="#0C0C0C"/>` +
        s.firmware.map((t, i) => `<text x="${X + 22}" y="${Y + 42 + i * 24}" class="s-mono15" fill="#E6E6E6">${esc(t)}</text>`).join('') +
        `<rect class="s-cursor" x="${X + 22}" y="${Y + 98}" width="9" height="16" fill="#E6E6E6"/>`;
    }
    if (kind === 'installer') {
      const i = s.installer;
      return `<rect x="${X}" y="${Y}" width="${W}" height="${H}" fill="#DDE4EA"/><rect x="${X + 34}" y="${Y + 22}" width="${W - 68}" height="${H - 44}" rx="6" fill="#FFFFFF" stroke="#9AA4AE" stroke-width="1.2"/>` +
        `<text x="${X + 54}" y="${Y + 54}" class="s-scr-h" fill="#1D2329">${esc(i.title)}</text>` +
        i.items.map((t, k) => `<text x="${X + 54}" y="${Y + 86 + k * 22}" class="${k === 1 ? 's-scr-b' : 's-scr-m'}" fill="${k === 0 ? '#2F7D4A' : k === 1 ? '#1D2329' : '#7A838C'}">${k === 0 ? '✓ ' : k === 1 ? '› ' : '  '}${esc(t)}</text>`).join('') +
        `<rect x="${X + 54}" y="${Y + 152}" width="${W - 108}" height="9" rx="4.5" fill="#DFE4E9"/><rect x="${X + 54}" y="${Y + 152}" width="${(W - 108) * 0.55}" height="9" rx="4.5" fill="#3C7AE0"/>` +
        `<text x="${X + 54}" y="${Y + 182}" class="s-scr-s" fill="#5C6670">${esc(i.hint)}</text>`;
    }
    if (kind === 'two') {
      let cells = '';
      for (let r = 0; r < 5; r++) for (let c = 0; c < 4; c++) cells += `<rect x="${X + 200 + c * 40}" y="${Y + 82 + r * 14}" width="40" height="14" fill="${r === 0 ? '#EEF1F4' : '#FFFFFF'}" stroke="#D3D9DF" stroke-width=".8"/>`;
      return desktop + win(X + 14, Y + 12, 222, 176, s.report, `<rect x="${X + 28}" y="${Y + 36}" width="194" height="144" fill="#FBFBFB" stroke="#E1E5EA"/><rect x="${X + 40}" y="${Y + 46}" width="110" height="6" rx="2" fill="#7D8894"/>${lines(X + 40, Y + 62, 168, 12)}`) +
        win(X + 190, Y + 58, 186, 140, s.results, `${cells}<rect x="${X + 212}" y="${Y + 176}" width="12" height="14" fill="#5B8FD6"/><rect x="${X + 230}" y="${Y + 166}" width="12" height="24" fill="#5B8FD6"/><rect x="${X + 248}" y="${Y + 158}" width="12" height="32" fill="#5B8FD6"/>`) + taskbar(2);
    }
    const n = S.tabs, bx = X + 22, bw = 344, tw = Math.min(70, (bw - 10) / n);
    let tabs = '';
    for (let i = 0; i < n; i++) tabs += `<rect x="${bx + 6 + i * tw}" y="${Y + 52}" width="${tw - 3}" height="15" rx="3" fill="${i === n - 1 ? '#FFFFFF' : '#D5DCE3'}" stroke="#9AA4AE" stroke-width=".8"/>`;
    return desktop + win(X + 8, Y + 8, 170, 100, s.slides, `<rect x="${X + 20}" y="${Y + 34}" width="146" height="66" fill="#FBFBFB" stroke="#E1E5EA"/>`) +
      win(X + 196, Y + 6, 184, 80, s.sheet, lines(X + 206, Y + 34, 160, 5)) +
      `<rect x="${bx}" y="${Y + 48}" width="${bw}" height="152" rx="4" fill="#FFFFFF" stroke="#9AA4AE" stroke-width="1.2"/><rect x="${bx}" y="${Y + 48}" width="${bw}" height="22" rx="4" fill="#EEF1F4"/>${tabs}` +
      `<rect x="${bx + 8}" y="${Y + 74}" width="${bw - 16}" height="12" rx="6" fill="#EEF1F4"/><text x="${bx + 18}" y="${Y + 84}" class="s-scr-xs" fill="#5C6670">${esc(s.browser)}</text>` +
      `<rect x="${bx + 14}" y="${Y + 96}" width="150" height="7" rx="2" fill="#7D8894"/>${lines(bx + 14, Y + 112, 170, 8)}<rect x="${bx + 200}" y="${Y + 96}" width="128" height="80" rx="3" fill="#D5DCE3"/>` +
      win(X + 262, Y + 146, 118, 52, s.music, `<path d="M${X + 274} ${Y + 172} l9 5.5 l-9 5.5 z" fill="#2A3138"/><rect x="${X + 292}" y="${Y + 176}" width="78" height="3" rx="1.5" fill="#C3CAD1"/><rect x="${X + 292}" y="${Y + 176}" width="34" height="3" rx="1.5" fill="#3C7AE0"/>`) +
      taskbar(4);
  };
  const panelB = (st: State) => panel(416, 0, 441, 292) + `<text class="s-ph" x="432" y="24">${esc(T.panels.screen)}</text>` +
    `<rect x="432" y="34" width="412" height="250" rx="10" fill="#1A1A1A" stroke="var(--edge)" stroke-width="2"/>` +
    `<clipPath id="s-disp"><rect x="444" y="46" width="388" height="226"/></clipPath><g clip-path="url(#s-disp)">${screen(st.screen)}</g>`;

  /* ---------------------------------------------------------------- inside the laptop, and what its parts hold */
  const panelC = (st: State) => {
    let g = panel(0, 310, 857, 287) + `<text class="s-ph" x="16" y="333">${esc(T.panels.inside)}</text><text class="s-hint" x="190" y="333">${esc(T.panels.insideHint)}</text>`;
    g += `<rect x="40" y="344" width="430" height="244" rx="8" fill="var(--role-power)" stroke="var(--edge)" stroke-width="2"/>`;
    for (const [x, y] of [[80, 380], [80, 392], [80, 404], [226, 524], [232, 524], [420, 470], [432, 470], [100, 540], [112, 540]] as const)
      g += `<rect x="${x}" y="${y}" width="5" height="3" fill="var(--edge)" opacity=".55"/>`;
    g += `<path d="M220 388 L250 384 M220 414 L250 414 M200 442 L200 456 L250 478" stroke="var(--edge)" stroke-width="1" opacity=".3" fill="none"/>`;
    g += `<rect x="40" y="470" width="16" height="22" fill="var(--metal)" stroke="var(--edge)" stroke-width="1.6"/><text class="s-lbl" x="44" y="508">${esc(T.parts.usbPort)}</text>`;
    if (st.usb) g += `<rect x="12" y="474" width="30" height="14" rx="3" fill="var(--sunken)" stroke="var(--edge)" stroke-width="1.6"/><rect x="40" y="476" width="10" height="10" fill="var(--metal)" stroke="var(--edge)" stroke-width="1.2"/>` +
                     `<text class="s-lbl" x="12" y="464">${esc(T.parts.usbStick)}</text>`;
    g += `<rect x="150" y="372" width="70" height="70" rx="4" fill="var(--role-process)" stroke="var(--edge)" stroke-width="2"/><rect x="168" y="390" width="34" height="34" rx="2" fill="var(--sheet)" stroke="var(--edge)" stroke-width="1.6" opacity=".8"/>` +
         `<text class="s-lbl" x="150" y="364">${esc(T.parts.cpu)}</text>`;
    for (const y of [372, 402]) {
      g += `<rect x="250" y="${y}" width="150" height="24" rx="2" fill="var(--role-memory)" stroke="var(--edge)" stroke-width="1.8"/>`;
      for (let i = 0; i < 4; i++) g += `<rect x="${262 + i * 34}" y="${y + 4}" width="24" height="11" rx="1" fill="var(--edge)" opacity=".75"/>`;
      g += `<rect x="254" y="${y + 18}" width="142" height="4" fill="var(--gold)"/>`;
    }
    g += `<text class="s-lbl" x="270" y="442">${esc(T.parts.ram)}</text>`;
    g += `<path d="M250 470 L406 470 L406 504 L250 504 L250 490 L254 490 L254 484 L250 484 Z" fill="var(--role-storage)" stroke="var(--edge)" stroke-width="1.8"/>` +
         `<rect x="264" y="477" width="24" height="20" rx="1" fill="var(--edge)" opacity=".75"/><rect x="302" y="476" width="40" height="22" rx="1" fill="var(--edge)" opacity=".75"/><rect x="350" y="476" width="40" height="22" rx="1" fill="var(--edge)" opacity=".75"/>` +
         `<circle cx="406" cy="487" r="5" fill="var(--metal)" stroke="var(--edge)" stroke-width="1.4"/><text class="s-lbl" x="250" y="520">${esc(T.parts.ssd)}</text>`;
    g += `<rect x="174" y="520" width="22" height="14" rx="1.5" fill="var(--role-storage)" stroke="var(--edge)" stroke-width="1.6"/>`;
    for (let i = 0; i < 4; i++) g += `<rect x="${177 + i * 5}" y="517" width="2" height="3" fill="var(--edge)"/><rect x="${177 + i * 5}" y="534" width="2" height="3" fill="var(--edge)"/>`;
    g += `<text class="s-lbl" x="60" y="556">${esc(T.parts.chip)}</text>`;
    if (st.pageHere) g += `<rect x="298" y="472" width="96" height="30" rx="3" fill="none" stroke="var(--path)" stroke-width="1.8" stroke-dasharray="4 3"/>` +
                          `<path d="M330 503 L330 526" stroke="var(--path)" stroke-width="1.5"/>` +
                          `<text class="s-lbl" x="296" y="540">${esc(T.pageHere[0]!)}</text><text class="s-lbl" x="296" y="554">${esc(T.pageHere[1]!)}</text>`;
    g += `<text class="s-lbl dim" x="462" y="582" text-anchor="end">${esc(T.parts.board)}</text>`;

    // readouts on the right, joined to their parts
    g += `<path class="s-leader" d="M250 360 L484 360"/><text class="s-lbl" x="490" y="364">${esc(T.readouts.cpu)}</text><text class="s-val" x="${490 + T.readouts.cpu.length * 7.6 + 8}" y="364">${esc(st.cpu)}</text>`;
    const RU = 11, GW = 150, used = st.ram.reduce((a, r) => a + r.n, 0), pct = Math.round(used / CAP * 100);
    g += `<path class="s-leader" d="M402 399 L484 398"/><text class="s-lbl" x="490" y="386">${esc(T.readouts.ram)}</text>`;
    st.ram.forEach((r, i) => {
      const y = 394 + i * 15;
      g += `<text class="s-seg" x="490" y="${y + 10}">${esc(r.label)}</text><rect x="600" y="${y}" width="${r.n * RU}" height="11" rx="2" fill="var(--role-memory)" stroke="var(--edge)" stroke-width="1.2"/>`;
      if (r.moved) g += `<rect x="${600 + r.n * RU + 1}" y="${y}" width="${r.moved * RU - 1}" height="11" rx="2" fill="none" stroke="var(--path)" stroke-width="1.4" stroke-dasharray="3 2"/>`;
    });
    const gy = 394 + st.ram.length * 15;   // RAM in use: the whole of RAM, filled to the share in use (from the same indicative units)
    g += `<text class="s-lbl" x="490" y="${gy + 10}">${esc(T.readouts.inUse)}</text>` +
         `<rect x="600" y="${gy - 1}" width="${GW}" height="13" rx="2" fill="var(--sheet)" stroke="var(--edge)" stroke-width="1.2"/>` +
         `<rect x="600" y="${gy - 1}" width="${GW * pct / 100}" height="13" rx="2" fill="${pct >= 90 ? 'var(--warn)' : 'var(--role-memory)'}" stroke="var(--edge)" stroke-width="1.2"/>` +
         `<text class="s-pct${pct >= 90 ? ' hot' : ''}" id="ram-pct" x="${606 + GW}" y="${gy + 10}">${pct}%${pct >= 100 ? ` · ${esc(T.readouts.full)}` : ''}</text>`;
    const yS = gy + 15 + 18;
    let pageMid = 0;
    g += `<path class="s-leader" d="M412 487 L484 ${yS - 4}"/><text class="s-lbl" x="490" y="${yS}">${esc(T.readouts.ssd)}</text>`;
    st.ssd.forEach((r, i) => {
      const y = yS + 8 + i * 28, w = 356;
      if (r.empty) g += `<rect x="490" y="${y}" width="${w}" height="24" rx="4" fill="none" stroke="var(--muted)" stroke-width="1.5" stroke-dasharray="5 4"/><text class="s-row dim" x="500" y="${y + 16}">${esc(r.label)}</text>`;
      else if (r.page) {
        pageMid = y + 12;
        g += `<rect x="490" y="${y}" width="${w}" height="24" rx="4" fill="var(--role-storage)" stroke="var(--edge)" stroke-width="1.5"/><text class="s-row" x="500" y="${y + 16}">${esc(r.label)}</text>`;
        let px = 564;
        if (!r.chips?.length) g += `<text class="s-row dim" x="${px}" y="${y + 16}">${esc(r.none ?? '')}</text>`;
        for (const c of r.chips ?? []) {
          const cw = textW(c) + 14;
          g += `<rect class="s-chip" x="${px}" y="${y + 3}" width="${cw}" height="18" rx="3" fill="none" stroke="var(--path)" stroke-width="1.4" stroke-dasharray="3 2"/><text class="s-seg" x="${px + cw / 2}" y="${y + 16}" text-anchor="middle">${esc(c)}</text>`;
          px += cw + 4;
        }
      } else {
        const op = r.dim ? 0.55 : 1;
        g += `<rect x="490" y="${y}" width="${w}" height="24" rx="4" fill="var(--sheet)" stroke="var(--edge)" stroke-width="1.5" opacity="${op}"/>` +
             `<rect x="490" y="${y}" width="${r.partial ? w * 0.55 : w}" height="24" rx="4" fill="var(--role-storage)" stroke="var(--edge)" stroke-width="1.5" opacity="${op}"/>` +
             `<text class="s-row${r.dim ? ' dim' : ''}" x="500" y="${y + 16}">${esc(r.label)}</text>`;
      }
    });
    for (const f of st.flows) { const [d, at, looks] = FLOWS[f]; g += flowPath(d, T.flows[f], at, looks); }
    if (st.movesOut) g += flowPath(`M486 446 L478 446 L478 ${pageMid} L484 ${pageMid}`, T.flows.moves, [440, 456]);
    return g;
  };

  /* ---------------------------------------------------------------- render */
  const home = topicOf((c) => c.kind === 'learn' && c.page === 'software');
  const backHref = home ? href({ view: 'shelf', topic: home.topic.id }) : '#/';
  const backLabel = home ? backTo(home.topic) : 'Back to Home';
  root.innerHTML = `${topBar(`<h1 class="title">${esc(T.title)}</h1>`, backLink(backHref, backLabel), false, home ? home.topic.name : 'Software')}${frame({ ribbonLabel: 'Scenes', note: T.note })}`;
  wireTopBar(root);
  const $ = <E extends HTMLElement = HTMLElement>(id: string) => root.querySelector<E>(`#${id}`)!;

  const render = (focusTitle = false) => {
    const d: SoftwareStepText = T.steps[S.s];
    if (isCoreStep(S.s)) {
      const st = state();
      const A = panelA(st);
      let svg = A.g + panelB(st) + panelC(st);
      const [sx, sy] = A.screen, [bx, by] = A.base, ly = Math.min(sy, 150);
      svg += `<circle cx="${sx}" cy="${sy}" r="14" fill="none" stroke="var(--marker-strong)" stroke-width="2.5"/><path class="s-link" d="M${sx + 14} ${sy} L416 ${ly}"/><circle class="s-link-dot" cx="416" cy="${ly}" r="4"/>` +
             `<path class="s-link" d="M${bx} ${by + 2} L${bx} 310"/><circle class="s-link-dot" cx="${bx}" cy="310" r="4"/>` +
             `<text class="s-link-t" x="410" y="${ly - 8}" text-anchor="end">${esc(T.links.screen)}</text><text class="s-link-t" x="${bx + 8}" y="305">${esc(T.links.inside)}</text>`;
      $('pic').innerHTML = `<title id="pic-title">${esc(st.alt)}</title>${ARROW_DEFS}<g id="s-art">${svg}</g>`;
      $('crops').innerHTML = crops(['0 0 404 296', '412 0 448 296', '0 306 478 294', '478 340 382 260']);
    } else {
      const extra = renderExtraSoftwareStep(S);
      $('pic').innerHTML = `<title id="pic-title">${esc(extra.alt)}</title>${ARROW_DEFS}<g id="s-art">${extra.svg}</g>`;
      $('crops').innerHTML = crops(extra.cropBoxes);
    }

    const scene = T.scenes.find((s) => s.steps.includes(S.s))!;
    $('ribbon').innerHTML = T.scenes
      .map(
        (s) =>
          `<li><button type="button" data-go="${s.steps[0]}"${s === scene ? ' aria-current="step"' : ''}>${s.n} · ${esc(s.name)}</button></li>`,
      )
      .join('');
    $('count').textContent = `Scene ${scene.n} · step ${scene.steps.indexOf(S.s) + 1} of ${scene.steps.length}`;
    $('title').textContent = d.title;
    $('what').textContent = d.what;
    $('example').textContent = d.example ?? ''; $('example').hidden = !d.example;
    $('hook').hidden = !d.hook; $('hook').innerHTML = d.hook ? `<b>${esc(d.hook[0])}</b>${esc(d.hook[1])}` : '';
    $('words').innerHTML = S.s.startsWith('4.') || S.s === '3.1' ? '' : wordsHtml(d.words);

    let controls = '', readout = '', warn = false, ok = false;
    if (d.more) controls = `<a class="btn" href="${href({ view: 'learn', page: 'install', step: '1' })}">${esc(d.more)}</a>`;
    if (S.s === '1.3') {
      controls = `<button class="btn" type="button" id="c-os" aria-pressed="${!S.os}">${esc(S.os ? T.remove.on : T.remove.off)}</button>`;
      if (!S.os) { readout = T.remove.said; warn = true; }
    } else if (S.s === '2.1') {
      const cur = T.process.programs[S.cpuIdx]!;
      controls = `<button class="btn btn--pick" type="button" id="c-turn">${esc(T.process.nextBtn)}</button>`;
      readout = T.process.readout(cur.name, cur.job);
    } else if (S.s === '2.2') {
      const m = T.memory;
      controls = `<button class="btn" type="button" id="c-tab"${S.tabs >= MAX_TABS ? ' disabled' : ''}>${esc(m.openTab)}</button>` +
                 `<button class="btn" type="button" id="c-close"${S.tabs > 3 ? '' : ' disabled'}>${esc(m.closeTabs)}</button>` +
                 `<button class="btn" type="button" id="c-sheet">${esc(m.useSheet)}</button>`;
      if (S.last === 'close') readout = m.closed;
      else if (S.last === 'sheet') readout = S.backFrom ? m.back(listText(S.justMoved)) : m.ready;
      else if (movedIds().length) { readout = m.moved(listText(movedIds())); warn = true; }
      else readout = ramUsed() >= CAP ? m.full : m.room;
    } else if (S.s === '2.3') {
      controls = `<button class="btn btn--pick" type="button" id="c-save" aria-pressed="${S.fileSaved}">${esc(S.fileSaved ? T.files.resetBtn : T.files.saveBtn)}</button>`;
      readout = S.fileSaved ? T.files.savedReadout : T.files.unsavedReadout;
      ok = S.fileSaved;
    } else if (S.s === '2.4') {
      controls = T.device.buttons
        .map((b) => `<button class="btn btn--pick" type="button" data-driver="${b.id}" aria-pressed="${S.driver === b.id}">${esc(b.label)}</button>`)
        .join('');
      readout = T.device.readout[S.driver];
      warn = S.driver !== 'ok';
      ok = S.driver === 'ok';
    } else if (S.s === '2.5') {
      controls = T.security.buttons
        .map((b) => `<button class="btn btn--pick" type="button" data-sec="${b.id}" aria-pressed="${S.secTab === b.id}">${esc(b.label)}</button>`)
        .join('');
      readout = T.security.readout[S.secTab];
    } else if (S.s === '2.6') {
      controls = T.network.buttons
        .map((b) => `<button class="btn btn--pick" type="button" data-net="${b.id}" aria-pressed="${S.netMode === b.id}">${esc(b.label)}</button>`)
        .join('');
      readout = T.network.readout[S.netMode];
    } else if (S.s === '2.7') {
      const label = S.errState === 'normal' ? T.error.freezeBtn : S.errState === 'frozen' ? T.error.closeBtn : T.error.resetBtn;
      controls = `<button class="btn" type="button" id="c-err" aria-pressed="${S.errState === 'frozen'}">${esc(label)}</button>`;
      readout = T.error.readout[S.errState];
      warn = S.errState === 'frozen';
      ok = S.errState === 'closed';
    } else if (S.s === '3.1') {
      controls =
        `<div class="lr-match-grid">${T.ui.taskBtns
          .map((b) => `<button class="btn btn--pick" type="button" data-ui-task="${b.id}" aria-pressed="${S.uiTask === b.id}">${esc(b.label)}</button>`)
          .join('')}${T.ui.shellBtns
          .map((b) => `<button class="btn btn--pick" type="button" data-shell="${b.id}" aria-pressed="${S.shell === b.id}">${esc(b.label)}</button>`)
          .join('')}</div>`;
      readout = T.ui.readout[S.uiTask];
      $('words').innerHTML = wordsHtml(d.words);
    } else if (S.s.startsWith('4.')) {
      const k = S.s as '4.1' | '4.2' | '4.3' | '4.4';
      const solved = S.utilSolved[k];
      const info = T.utilities.steps[k];
      controls =
        `<div class="lr-match-grid">${T.utilities.choices
          .map(
            (c) =>
              `<button class="btn btn--pick" type="button" data-util="${c.id}" data-matched="${solved && c.id === info.answer ? '1' : '0'}">${solved && c.id === info.answer ? '✓ ' : ''}${esc(c.label)}</button>`,
          )
          .join('')}</div>` +
        (solved ? `<button class="btn btn--ghost" type="button" id="c-util-reset">${esc(T.utilities.resetBtn)}</button>` : '');
      if (S.utilWrong) {
        readout = T.utilities.wrong[S.utilWrong];
        warn = true;
      } else if (solved) {
        readout = info.solved;
        ok = true;
      } else {
        readout = info.unsolved;
        warn = true;
      }
    }
    $('controls').innerHTML = controls;
    $('readout').textContent = readout;
    $('readout').dataset.warn = warn ? '1' : '0';
    $('readout').dataset.ok = ok ? '1' : '0';
    const dotsEl = $('dots');
    dotsEl.className = `lr-dots${scene.steps.length > 5 ? ' lr-dots--many' : ''}`;
    dotsEl.innerHTML = scene.steps.map((k) => `<button type="button" data-go="${k}"${k === S.s ? ' aria-current="step"' : ''} aria-label="Step ${k}">${k}</button>`).join('');
    $<HTMLButtonElement>('back').disabled = ORDER.indexOf(S.s) === 0;
    $<HTMLButtonElement>('next').disabled = ORDER.indexOf(S.s) === ORDER.length - 1;
    if (focusTitle) $('title').focus();
  };

  const go = (k: string | undefined) => {
    const step = ORDER.find((x) => x === k);
    if (!step || step === S.s) return;
    Object.assign(S, {
      s: step, os: true, last: '', justMoved: [], tabs: 3, moved: {}, sheetUsed: false,
      fileSaved: false, errState: 'normal', utilWrong: null,
    });
    history.replaceState(null, '', href({ view: 'learn', page: 'software', step }));
    render(true);
  };
  const onClick = (e: Event) => {
    const b = (e.target as HTMLElement).closest<HTMLButtonElement>('button');
    if (!b || !root.contains(b)) return;
    const i = ORDER.indexOf(S.s);
    if (b.dataset.go) go(b.dataset.go);
    else if (b.id === 'back') go(ORDER[i - 1]);
    else if (b.id === 'next') go(ORDER[i + 1]);
    else if (b.id === 'c-os') { S.os = !S.os; render(); $('c-os').focus(); }
    else if (b.id === 'c-turn') { S.cpuIdx = (S.cpuIdx + 1) % T.process.programs.length; render(); $('c-turn').focus(); }
    else if (b.id === 'c-save') { S.fileSaved = !S.fileSaved; render(); $('c-save').focus(); }
    else if (b.dataset.driver) { S.driver = b.dataset.driver as DriverMode; render(); root.querySelector<HTMLButtonElement>(`[data-driver="${S.driver}"]`)?.focus(); }
    else if (b.dataset.sec) { S.secTab = b.dataset.sec as SecurityTab; render(); root.querySelector<HTMLButtonElement>(`[data-sec="${S.secTab}"]`)?.focus(); }
    else if (b.dataset.net) { S.netMode = b.dataset.net as NetMode; render(); root.querySelector<HTMLButtonElement>(`[data-net="${S.netMode}"]`)?.focus(); }
    else if (b.id === 'c-err') {
      S.errState = S.errState === 'normal' ? 'frozen' : S.errState === 'frozen' ? 'closed' : 'normal';
      render(); $('c-err').focus();
    } else if (b.dataset.uiTask) { S.uiTask = b.dataset.uiTask as UiTask; render(); root.querySelector<HTMLButtonElement>(`[data-ui-task="${S.uiTask}"]`)?.focus(); }
    else if (b.dataset.shell) { S.shell = b.dataset.shell as ShellKind; render(); root.querySelector<HTMLButtonElement>(`[data-shell="${S.shell}"]`)?.focus(); }
    else if (b.dataset.util && S.s.startsWith('4.')) {
      const k = S.s as '4.1' | '4.2' | '4.3' | '4.4';
      const pick = b.dataset.util as UtilityKind;
      if (pick === T.utilities.steps[k].answer) { S.utilSolved[k] = true; S.utilWrong = null; }
      else { S.utilWrong = pick; }
      render();
      root.querySelector<HTMLButtonElement>(`[data-util="${pick}"]`)?.focus();
    } else if (b.id === 'c-util-reset' && S.s.startsWith('4.')) {
      const k = S.s as '4.1' | '4.2' | '4.3' | '4.4';
      S.utilSolved[k] = false; S.utilWrong = null; render();
    } else if (b.id === 'c-tab') { S.tabs++; S.last = 'open'; S.justMoved = rebalance(); render(); ($<HTMLButtonElement>('c-tab').disabled ? $('c-close') : $('c-tab')).focus(); }
    else if (b.id === 'c-close') {
      S.tabs = 3; for (const id of Object.keys(S.moved)) if (id[0] === 't' && +id.slice(1) > 3) delete S.moved[id];
      S.last = 'close'; S.justMoved = []; render(); $('c-sheet').focus();
    } else if (b.id === 'c-sheet') {
      S.backFrom = (S.moved.sheet ?? 0) > 0; S.moved.sheet = 0; S.sheetUsed = true; S.last = 'sheet';
      S.justMoved = rebalance(); render(); $('c-sheet').focus();
    }
  };
  const onKey = (e: KeyboardEvent) => {
    if (e.altKey || e.ctrlKey || e.metaKey || (e.target as HTMLElement).closest('input, textarea, [role="tablist"], .bar')) return;
    const i = ORDER.indexOf(S.s);
    if (e.key === 'ArrowRight') go(ORDER[i + 1]);
    if (e.key === 'ArrowLeft') go(ORDER[i - 1]);
  };
  root.addEventListener('click', onClick);
  document.addEventListener('keydown', onKey);
  render();
  return { dispose: () => { root.removeEventListener('click', onClick); document.removeEventListener('keydown', onKey); } };
}
