// Companion 2D SVG renderer for Part 1's remaining 11 steps in #/learn/software/<step>:
//   Scene 2: 2.1 (Process), 2.3 (Files), 2.4 (Devices/Drivers), 2.5 (Security), 2.6 (Networking), 2.7 (Error handling)
//   Scene 3: 3.1 (GUI vs CLI: 1 folder or 30)
//   Scene 4: 4.1–4.4 (Utilities: Protect, Clean & speed up, Keep copies, Watch & update)
// Every label comes from src/content/learn.ts. Real screens keep fixed light/dark screen colours in both themes.
import {
  SOFTWARE as T,
  type DriverMode,
  type ErrorState,
  type NetMode,
  type SecurityTab,
  type ShellKind,
  type SoftwareStep,
  type UiTask,
  type UtilityKind,
} from '../content/learn.ts';
import { esc } from './common.ts';
import { flowPath, laptopSide, panel, person } from './learn-kit.ts';

export interface ExtraState {
  s: SoftwareStep;
  cpuIdx: number;
  fileSaved: boolean;
  driver: DriverMode;
  secTab: SecurityTab;
  netMode: NetMode;
  errState: ErrorState;
  uiTask: UiTask;
  shell: ShellKind;
  utilSolved: Record<'4.1' | '4.2' | '4.3' | '4.4', boolean>;
  utilWrong: UtilityKind | null;
}

const chair = (x: number, f: 1 | -1) => {
  const bx = f > 0 ? x - 26 : x + 20;
  const sx = f > 0 ? x - 26 : x - 18;
  return (
    `<rect x="${bx}" y="160" width="6" height="68" rx="2" fill="var(--sunken)" stroke="var(--edge)" stroke-width="1.6"/>` +
    `<rect x="${sx}" y="224" width="44" height="6" rx="2" fill="var(--sunken)" stroke="var(--edge)" stroke-width="1.6"/>` +
    `<path d="M${x} 230 L${x} 254 M${x - 14} 264 L${x + 14} 264 M${x} 254 L${x - 14} 264 M${x} 254 L${x + 14} 264" stroke="var(--edge)" stroke-width="2" fill="none"/>`
  );
};

const winFrame = (x: number, y: number, w: number, h: number, title: string, body: string, border = '#9AA4AE', sw = 1.2) =>
  `<g><rect x="${x}" y="${y}" width="${w}" height="${h}" rx="4" fill="#FFFFFF" stroke="${border}" stroke-width="${sw}"/>` +
  `<rect x="${x}" y="${y}" width="${w}" height="17" rx="4" fill="#EEF1F4"/><rect x="${x}" y="${y + 13}" width="${w}" height="4" fill="#EEF1F4"/>` +
  `<text x="${x + 7}" y="${y + 12}" class="s-scr" fill="#1D2329">${esc(title)}</text>${body}</g>`;

function daraDeskBase(opts: {
  night?: boolean;
  music?: boolean;
  printer?: DriverMode;
  router?: boolean;
  usbBackup?: boolean;
  loudFan?: boolean;
}) {
  let g = '';
  const sky = opts.night ? '--sky-night' : '--sky-day';
  g += `<rect x="44" y="46" width="96" height="66" rx="3" fill="var(${sky})" stroke="var(--edge)" stroke-width="1.8"/>` +
       `<line x1="92" y1="46" x2="92" y2="112" stroke="var(--edge)" stroke-width="1.5"/>`;
  if (opts.night) {
    g += `<circle cx="116" cy="68" r="7.5" fill="#F2E6B8"/><circle cx="120" cy="65" r="6.5" fill="var(--sky-night)"/>`;
  }
  if (opts.router) {
    const rx = 294, ry = 76;
    g += `<line x1="274" y1="90" x2="366" y2="90" stroke="var(--edge)" stroke-width="2"/>` +
         `<rect x="${rx}" y="${ry}" width="44" height="12" rx="3" fill="var(--role-communicate)" stroke="var(--edge)" stroke-width="1.6"/>` +
         `<line x1="${rx + 8}" y1="${ry}" x2="${rx + 4}" y2="${ry - 16}" stroke="var(--edge)" stroke-width="2" stroke-linecap="round"/>` +
         `<line x1="${rx + 36}" y1="${ry}" x2="${rx + 40}" y2="${ry - 16}" stroke="var(--edge)" stroke-width="2" stroke-linecap="round"/>` +
         `<path d="M${rx + 14} ${ry - 14} A 11 11 0 0 1 ${rx + 30} ${ry - 14}" fill="none" stroke="var(--ok)" stroke-width="2" stroke-linecap="round"/>` +
         `<path d="M${rx + 8} ${ry - 21} A 18 18 0 0 1 ${rx + 36} ${ry - 21}" fill="none" stroke="var(--ok)" stroke-width="1.8" stroke-linecap="round"/>` +
         `<text class="s-scr-mono" x="${rx + 22}" y="104" text-anchor="middle" fill="var(--ink)">Wi-Fi router</text>`;
  }
  g += `<rect x="158" y="212" width="8" height="52" fill="var(--sunken)" stroke="var(--edge)" stroke-width="1.6"/>` +
       `<rect x="358" y="212" width="8" height="52" fill="var(--sunken)" stroke="var(--edge)" stroke-width="1.6"/>`;
  g += chair(106, 1);
  g += person({ x: 106, y: 220, f: 1, pose: 'sitType', who: 'dara', name: T.names.dara, floor: 264 });
  g += `<rect x="150" y="206" width="222" height="8" rx="2" fill="var(--sunken)" stroke="var(--edge)" stroke-width="2"/>`;
  const lap = laptopSide([164, 204], -1);
  g += lap.svg;
  if (opts.music) {
    g += `<text class="s-lbl" x="234" y="160" fill="var(--marker-text)">♪  ♫</text>`;
  }
  if (opts.loudFan) {
    g += `<path d="M174 196 Q 168 186 176 178 M186 196 Q 180 186 188 178" fill="none" stroke="var(--warn)" stroke-width="2" stroke-linecap="round"/>` +
         `<text class="s-scr-mono" x="180" y="170" text-anchor="middle" fill="var(--warn)">FAN LOUD</text>`;
  }
  if (opts.usbBackup) {
    g += `<path d="M222 204 C 244 204, 250 198, 272 198" fill="none" stroke="var(--edge)" stroke-width="2"/>` +
         `<rect x="272" y="188" width="46" height="18" rx="3" fill="var(--role-storage)" stroke="var(--edge)" stroke-width="1.8"/>` +
         `<circle cx="308" cy="197" r="2.5" fill="var(--ok)"/>` +
         `<text class="s-scr-mono" x="295" y="182" text-anchor="middle" fill="var(--ink)">USB backup</text>`;
  }
  if (opts.printer) {
    const px = 276, py = 176;
    g += `<path d="M222 204 C 246 204, 252 196, 276 196" fill="none" stroke="var(--edge)" stroke-width="2"/>` +
         `<rect x="${px}" y="${py}" width="64" height="30" rx="4" fill="var(--sheet)" stroke="var(--edge)" stroke-width="1.8"/>` +
         `<rect x="${px + 10}" y="${py + 12}" width="44" height="12" rx="2" fill="var(--sunken)" stroke="var(--edge)" stroke-width="1.2"/>` +
         `<circle cx="${px + 54}" cy="${py + 7}" r="3" fill="${opts.printer === 'ok' ? 'var(--ok)' : 'var(--warn)'}"/>`;
    if (opts.printer === 'ok') {
      g += `<rect x="${px + 16}" y="${py - 22}" width="32" height="24" rx="1.5" fill="#FFFFFF" stroke="var(--edge)" stroke-width="1.4"/>` +
           `<line x1="${px + 21}" y1="${py - 15}" x2="${px + 42}" y2="${py - 15}" stroke="#5C6670" stroke-width="1.6"/>` +
           `<line x1="${px + 21}" y1="${py - 9}" x2="${px + 38}" y2="${py - 9}" stroke="#9AA4AE" stroke-width="1.4"/>`;
    } else if (opts.printer === 'wrong') {
      g += `<rect x="${px + 16}" y="${py - 22}" width="32" height="24" rx="1.5" fill="#FBF2EE" stroke="var(--bad)" stroke-width="1.4"/>` +
           `<text class="s-scr-mono" x="${px + 32}" y="${py - 8}" text-anchor="middle" fill="#B3261E">@#?!</text>`;
    }
    g += `<text class="s-scr-mono" x="${px + 32}" y="${py + 44}" text-anchor="middle" fill="var(--ink)">USB printer</text>`;
  } else if (!opts.usbBackup) {
    // Desk lamp on right
    g += `<path d="M320 206 L334 206 M327 206 L319 180 L333 166" stroke="var(--edge)" stroke-width="2.2" fill="none" stroke-linecap="round"/>` +
         `<path d="M323 170 L343 162 L347 174 Z" fill="var(--sunken)" stroke="var(--edge)" stroke-width="1.8"/>`;
  }
  const linkY = opts.printer || opts.usbBackup ? 148 : lap.screen[1];
  return { g, sx: lap.screen[0] + 18, sy: linkY, bx: lap.base[0] };
}

/* ---------------------------------------------------------------- Panel A dispatcher */
function drawPanelA(st: ExtraState) {
  const d = T.steps[st.s];
  let g = panel(0, 0, 400, 292) + `<text class="s-ph" x="16" y="24">${esc(d.where)}</text>`;
  g += `<clipPath id="sm-pa"><rect x="2" y="32" width="396" height="258" rx="10"/></clipPath><g clip-path="url(#sm-pa)">`;
  g += `<line x1="0" y1="264" x2="400" y2="264" stroke="var(--edge)" stroke-width="2"/>`;

  let sx = 246, sy = 152, bx = 200;

  if (st.s === '2.5') {
    if (st.secTab === 'lock') {
      // Younger sibling trying to open Dara's laptop
      g += `<rect x="44" y="46" width="96" height="66" rx="3" fill="var(--sky-night)" stroke="var(--edge)" stroke-width="1.8"/>` +
           `<rect x="168" y="212" width="8" height="52" fill="var(--sunken)" stroke="var(--edge)" stroke-width="1.6"/>` +
           `<rect x="348" y="212" width="8" height="52" fill="var(--sunken)" stroke="var(--edge)" stroke-width="1.6"/>` +
           `<rect x="160" y="206" width="202" height="8" rx="2" fill="var(--sunken)" stroke="var(--edge)" stroke-width="2"/>`;
      const lap = laptopSide([186, 204], -1);
      g += lap.svg;
      g += person({ x: 118, y: 187, f: 1, pose: 'standType', who: 'sibling', name: T.names.sibling, floor: 264, scale: 0.86 });
      sx = lap.screen[0] + 16; sy = lap.screen[1]; bx = lap.base[0];
    } else if (st.secTab === 'encrypt') {
      // Removed M.2 SSD beside another computer
      g += `<rect x="52" y="138" width="126" height="44" rx="5" fill="var(--role-storage)" stroke="var(--edge)" stroke-width="2"/>` +
           `<rect x="64" y="148" width="26" height="24" rx="2" fill="var(--edge)" opacity=".75"/>` +
           `<rect x="98" y="148" width="32" height="24" rx="2" fill="var(--edge)" opacity=".75"/>` +
           `<rect x="138" y="148" width="30" height="24" rx="2" fill="var(--edge)" opacity=".75"/>` +
           `<text class="s-lbl" x="115" y="128" text-anchor="middle">Dara's removed SSD</text>` +
           `<text class="s-scr-mono" x="115" y="200" text-anchor="middle" fill="var(--ok)">Encrypted (key required)</text>` +
           `<path d="M186 160 L236 160" stroke="var(--path)" stroke-width="2" stroke-dasharray="4 3"/>` +
           `<rect x="242" y="128" width="128" height="84" rx="6" fill="var(--sheet)" stroke="var(--edge)" stroke-width="1.8"/>` +
           `<text class="s-lbl" x="306" y="152" text-anchor="middle">Another PC</text>` +
           `<text class="s-scr-mono" x="306" y="176" text-anchor="middle" fill="var(--bad)">9F 4A C2 E1...</text>` +
           `<text class="s-scr-xs" x="306" y="196" text-anchor="middle" fill="var(--muted)">Cannot read files</text>`;
      sx = 370; sy = 152; bx = 196;
    } else {
      // Vannak holding smartphone
      g += `<rect x="44" y="46" width="96" height="66" rx="3" fill="var(--sky-night)" stroke="var(--edge)" stroke-width="1.8"/>`;
      g += chair(216, -1);
      g += person({ x: 216, y: 220, f: -1, pose: 'sitPhone', who: 'vannak', name: T.names.vannak, floor: 264, phone: true });
      sx = 236; sy = 176; bx = 200;
    }
  } else if (st.s === '3.1') {
    // Split room: Dara at home (left) vs School IT admin in server room (right)
    g += `<line x1="200" y1="36" x2="200" y2="264" stroke="var(--line)" stroke-width="2" stroke-dasharray="4 4"/>` +
         `<text class="s-scr-mono" x="100" y="52" text-anchor="middle" fill="var(--muted)">HOME · GUI</text>` +
         `<text class="s-scr-mono" x="300" y="52" text-anchor="middle" fill="var(--muted)">SCHOOL SERVER · CLI</text>`;
    // Left: Dara at small desk
    g += chair(54, 1);
    g += person({ x: 54, y: 220, f: 1, pose: 'sitType', who: 'dara', name: T.names.dara, floor: 264 });
    g += `<rect x="96" y="206" width="92" height="7" rx="2" fill="var(--sunken)" stroke="var(--edge)" stroke-width="1.8"/>` +
         `<rect x="102" y="213" width="6" height="51" fill="var(--sunken)" stroke="var(--edge)" stroke-width="1.4"/>` +
         `<rect x="176" y="213" width="6" height="51" fill="var(--sunken)" stroke="var(--edge)" stroke-width="1.4"/>`;
    g += laptopSide([106, 204], -1).svg;
    // Right: IT admin + school server rack
    g += `<rect x="344" y="96" width="42" height="168" rx="4" fill="var(--sunken)" stroke="var(--edge)" stroke-width="1.8"/>`;
    for (let u = 0; u < 6; u++) {
      g += `<rect x="350" y="${108 + u * 22}" width="30" height="14" rx="2" fill="var(--role-storage)" stroke="var(--edge)" stroke-width="1"/>` +
           `<circle cx="374" cy="${115 + u * 22}" r="2" fill="var(--ok)"/>`;
    }
    g += chair(242, 1);
    g += person({ x: 242, y: 220, f: 1, pose: 'sitType', who: 'admin', name: T.names.admin, floor: 264 });
    g += `<rect x="278" y="206" width="60" height="7" rx="2" fill="var(--sunken)" stroke="var(--edge)" stroke-width="1.8"/>` +
         `<rect x="284" y="213" width="6" height="51" fill="var(--sunken)" stroke="var(--edge)" stroke-width="1.4"/>`;
    g += laptopSide([280, 204], -1).svg;
    sx = 384; sy = 148; bx = 200;
  } else {
    const r = daraDeskBase({
      night: true,
      music: st.s === '2.1' || st.s === '2.7',
      printer: st.s === '2.4' ? st.driver : undefined,
      router: st.s === '2.6',
      usbBackup: st.s === '4.3',
      loudFan: st.s === '4.4' && !st.utilSolved['4.4'],
    });
    g += r.g;
    sx = r.sx; sy = r.sy; bx = r.bx;
  }

  g += `</g>`;
  return { g, sx, sy, bx };
}

/* ---------------------------------------------------------------- Panel B: Generic Realistic Screens */
function drawPanelB(st: ExtraState) {
  const X = 434, Y = 38, W = 406, H = 240;
  const heading = st.s === '2.5' && st.secTab === 'perm' ? T.links.phone
    : st.s === '3.1' ? 'GUI window (left) vs CLI terminal (right)'
      : T.panels.screen;
  let inner = '';

  if (st.s === '2.1') {
    const cur = T.process.programs[st.cpuIdx]!;
    inner = `<rect x="${X + 10}" y="${Y + 10}" width="${W - 20}" height="${H - 20}" fill="#3D6B8A"/>` +
      winFrame(X + 18, Y + 18, 178, 102, 'Biology slides', `<rect x="${X + 28}" y="${Y + 42}" width="158" height="68" fill="#FBFBFB" stroke="#DDE3E8"/><rect x="${X + 38}" y="${Y + 54}" width="94" height="6" rx="2" fill="#7D8894"/><rect x="${X + 38}" y="${Y + 68}" width="128" height="4" rx="1.5" fill="#C4CBD2"/>`, cur.id === 'slides' ? '#3C8A47' : '#9AA4AE', cur.id === 'slides' ? 2.6 : 1.2) +
      winFrame(X + 204, Y + 18, 184, 92, 'Results (Spreadsheet)', `<rect x="${X + 214}" y="${Y + 42}" width="164" height="58" fill="#FFFFFF" stroke="#DDE3E8"/><text class="s-scr-mono" x="${X + 222}" y="${Y + 62}" fill="#23703F">=AVERAGE(B2:B5)</text><text class="s-scr-xs" x="${X + 222}" y="${Y + 82}" fill="#505B66">4 open windows</text>`, cur.id === 'sheet' ? '#3C8A47' : '#9AA4AE', cur.id === 'sheet' ? 2.6 : 1.2) +
      winFrame(X + 18, Y + 128, 224, 78, 'Browser · Science sources', `<rect x="${X + 28}" y="${Y + 152}" width="140" height="6" rx="2" fill="#8C97A3"/><rect x="${X + 28}" y="${Y + 166}" width="184" height="4" rx="1.5" fill="#C4CBD2"/><rect x="${X + 28}" y="${Y + 178}" width="160" height="4" rx="1.5" fill="#C4CBD2"/>`, cur.id === 'browser' ? '#3C8A47' : '#9AA4AE', cur.id === 'browser' ? 2.6 : 1.2) +
      winFrame(X + 250, Y + 120, 138, 86, 'Music · playing ♪', `<path d="M${X + 264} ${Y + 152} l11 7 l-11 7 z" fill="#23703F"/><rect x="${X + 282}" y="${Y + 157}" width="92" height="4" rx="2" fill="#C4CBD2"/><rect x="${X + 282}" y="${Y + 157}" width="54" height="4" rx="2" fill="#3C8A47"/><text class="s-scr-xs" x="${X + 264}" y="${Y + 188}" fill="#23703F">Audio uninterrupted</text>`, cur.id === 'music' ? '#3C8A47' : '#9AA4AE', cur.id === 'music' ? 2.6 : 1.2) +
      `<rect x="${X + 10}" y="${Y + H - 28}" width="${W - 20}" height="18" fill="#E8ECF0"/><text class="s-scr-mono" x="${X + 20}" y="${Y + H - 16}" fill="#1D2329">CPU core turn: ${esc(cur.name)}</text>`;
  } else if (st.s === '2.3') {
    const saved = st.fileSaved;
    inner = `<rect x="${X + 10}" y="${Y + 10}" width="${W - 20}" height="${H - 20}" fill="#FFFFFF"/>` +
      `<rect x="${X + 10}" y="${Y + 10}" width="${W - 20}" height="24" fill="#EEF1F4"/>` +
      `<text class="s-scr-b" x="${X + 20}" y="${Y + 26}" fill="#1D2329">${esc(saved ? 'Biology_Slides.pptx' : 'Biology_Slides.pptx • Unsaved')}</text>` +
      `<rect x="${X + W - 92}" y="${Y + 14}" width="72" height="16" rx="4" fill="${saved ? '#DCEFD8' : '#3C7AE0'}"/>` +
      `<text class="s-scr-mono" x="${X + W - 56}" y="${Y + 26}" text-anchor="middle" fill="${saved ? '#1E1B17' : '#FFFFFF'}">${saved ? 'Saved ✓' : 'Save'}</text>` +
      `<rect x="${X + 24}" y="${Y + 46}" width="${W - 48}" height="122" rx="4" fill="#FBFBFB" stroke="#CFD6DD"/>` +
      `<text class="s-scr-h" x="${X + 42}" y="${Y + 80}" fill="#1D2329">Biology Project — Slide 6</text>` +
      `<rect x="${X + 42}" y="${Y + 94}" width="210" height="6" rx="2" fill="#8C97A3"/>` +
      `<rect x="${X + 42}" y="${Y + 110}" width="184" height="5" rx="2" fill="#C4CBD2"/>` +
      `<rect x="${X + 42}" y="${Y + 124}" width="196" height="5" rx="2" fill="#C4CBD2"/>` +
      `<rect x="${X + 24}" y="${Y + 180}" width="${W - 48}" height="38" rx="5" fill="${saved ? '#DCEFD8' : '#F8E2BF'}" stroke="${saved ? '#23703F' : '#8F4E05'}" stroke-width="1.4"/>` +
      `<text class="s-scr-b" x="${X + W / 2}" y="${Y + 198}" text-anchor="middle" fill="#1E1B17">${esc(saved ? 'Written to Users/Dara/School/Biology_Slides.pptx' : 'New edits sit only in RAM until you press Save')}</text>` +
      `<text class="s-scr-xs" x="${X + W / 2}" y="${Y + 212}" text-anchor="middle" fill="#3D4650">${esc(saved ? 'Owner recorded by OS: Dara' : 'Click "Press Save" on the right')}</text>`;
  } else if (st.s === '2.4') {
    const m = st.driver;
    const statusBg = m === 'ok' ? '#DCEFD8' : '#F7D7D2';
    const statusBd = m === 'ok' ? '#23703F' : '#B3261E';
    const statusTitle = m === 'none' ? 'Driver unavailable · Job stuck in queue'
      : m === 'ok' ? 'Printing Biology_Handout.pdf — OK'
        : 'Wrong driver active — garbled output';
    inner = `<rect x="${X + 10}" y="${Y + 10}" width="${W - 20}" height="${H - 20}" fill="#FFFFFF"/>` +
      `<rect x="${X + 10}" y="${Y + 10}" width="${W - 20}" height="24" fill="#EEF1F4"/>` +
      `<text class="s-scr-b" x="${X + 20}" y="${Y + 26}" fill="#1D2329">Print · USB Desk Printer</text>` +
      `<rect x="${X + 24}" y="${Y + 44}" width="${W - 48}" height="34" rx="5" fill="${statusBg}" stroke="${statusBd}" stroke-width="1.5"/>` +
      `<text class="s-scr-b" x="${X + W / 2}" y="${Y + 66}" text-anchor="middle" fill="#1E1B17">${esc(statusTitle)}</text>`;
    // Preview box showing paper result
    inner += `<rect x="${X + 24}" y="${Y + 90}" width="174" height="126" rx="5" fill="#F8FAFC" stroke="#CFD6DD"/>` +
             `<text class="s-scr-xb" x="${X + 36}" y="${Y + 110}" fill="#2A3138">Print queue</text>` +
             `<text class="s-scr-xs" x="${X + 36}" y="${Y + 132}" fill="#3D4650">File: Biology_Handout</text>` +
             `<text class="s-scr-xs" x="${X + 36}" y="${Y + 150}" fill="${statusBd}">${esc(m === 'none' ? 'State: Waiting (no driver)' : m === 'ok' ? 'State: Sent via driver ✓' : 'State: Wrong commands ⚠')}</text>` +
             `<text class="s-scr-xs" x="${X + 36}" y="${Y + 178}" fill="#525D68">Port: USB001</text>` +
             `<rect x="${X + 210}" y="${Y + 90}" width="172" height="126" rx="5" fill="#FBFBFB" stroke="#CFD6DD"/>` +
             `<text class="s-scr-xb" x="${X + 222}" y="${Y + 110}" fill="#2A3138">Page coming out</text>`;
    if (m === 'none') {
      inner += `<text class="s-scr-s" x="${X + 296}" y="${Y + 160}" text-anchor="middle" fill="#7A838C">(Nothing prints)</text>`;
    } else if (m === 'ok') {
      inner += `<rect x="${X + 246}" y="${Y + 120}" width="100" height="84" fill="#FFFFFF" stroke="#23703F" stroke-width="1.4"/>` +
               `<text class="s-scr-xb" x="${X + 256}" y="${Y + 138}" fill="#1D2329">Biology Lab</text>` +
               `<rect x="${X + 256}" y="${Y + 148}" width="76" height="4" rx="1.5" fill="#9AA4AE"/>` +
               `<rect x="${X + 256}" y="${Y + 158}" width="64" height="4" rx="1.5" fill="#9AA4AE"/>` +
               `<rect x="${X + 256}" y="${Y + 170}" width="44" height="22" rx="2" fill="#DCEFD8"/>`;
    } else {
      inner += `<rect x="${X + 246}" y="${Y + 120}" width="100" height="84" fill="#FBF2EE" stroke="#B3261E" stroke-width="1.4"/>` +
               `<text class="s-scr-mono" x="${X + 254}" y="${Y + 142}" fill="#B3261E">@#%*?!&amp;^</text>` +
               `<text class="s-scr-mono" x="${X + 254}" y="${Y + 160}" fill="#B3261E">~[]\\|+=$</text>` +
               `<text class="s-scr-mono" x="${X + 254}" y="${Y + 178}" fill="#B3261E">!@#??%**+</text>`;
    }
  } else if (st.s === '2.5') {
    if (st.secTab === 'lock') {
      inner = `<rect x="${X + 10}" y="${Y + 10}" width="${W - 20}" height="${H - 20}" fill="#2C3E50"/>` +
        // Left half: Lock screen
        `<rect x="${X + 22}" y="${Y + 26}" width="174" height="188" rx="6" fill="#3B536B" stroke="#7A95B0"/>` +
        `<circle cx="${X + 109}" cy="${Y + 66}" r="20" fill="#E8ECF0"/>` +
        `<text class="s-scr-b" x="${X + 109}" y="${Y + 104}" text-anchor="middle" fill="#FFFFFF">Dara's account</text>` +
        `<rect x="${X + 36}" y="${Y + 118}" width="146" height="24" rx="4" fill="#FFFFFF"/>` +
        `<text class="s-scr-mono" x="${X + 109}" y="${Y + 134}" text-anchor="middle" fill="#525D68">Enter PIN / fingerprint</text>` +
        `<text class="s-scr-xs" x="${X + 109}" y="${Y + 168}" text-anchor="middle" fill="#D5E2EE">Sibling cannot sign in</text>` +
        // Right half: Sibling account blocked from Dara's folder
        `<rect x="${X + 208}" y="${Y + 26}" width="176" height="188" rx="6" fill="#FFFFFF" stroke="#CFD6DD"/>` +
        `<rect x="${X + 208}" y="${Y + 26}" width="176" height="22" rx="5" fill="#EEF1F4"/>` +
        `<text class="s-scr-xb" x="${X + 216}" y="${Y + 41}" fill="#1D2329">Signed in: Sibling</text>` +
        `<text class="s-scr-mono" x="${X + 218}" y="${Y + 72}" fill="#3D4650">Users/Dara/School</text>` +
        `<rect x="${X + 218}" y="${Y + 86}" width="156" height="72" rx="5" fill="#F7D7D2" stroke="#B3261E" stroke-width="1.4"/>` +
        `<text class="s-scr-b" x="${X + 296}" y="${Y + 112}" text-anchor="middle" fill="#8F1D18">Access denied</text>` +
        `<text class="s-scr-xs" x="${X + 296}" y="${Y + 132}" text-anchor="middle" fill="#3D4650">You do not have permission</text>` +
        `<text class="s-scr-xs" x="${X + 296}" y="${Y + 146}" text-anchor="middle" fill="#3D4650">to open Dara's folder.</text>`;
    } else if (st.secTab === 'encrypt') {
      inner = `<rect x="${X + 10}" y="${Y + 10}" width="${W - 20}" height="${H - 20}" fill="#FFFFFF"/>` +
        `<rect x="${X + 10}" y="${Y + 10}" width="${W - 20}" height="24" fill="#EEF1F4"/>` +
        `<text class="s-scr-b" x="${X + 20}" y="${Y + 26}" fill="#1D2329">Storage Encryption Settings</text>` +
        `<rect x="${X + 24}" y="${Y + 48}" width="${W - 48}" height="52" rx="6" fill="#DCEFD8" stroke="#23703F" stroke-width="1.5"/>` +
        `<text class="s-scr-b" x="${X + 38}" y="${Y + 70}" fill="#1E1B17">SSD encryption: ON</text>` +
        `<text class="s-scr-xs" x="${X + 38}" y="${Y + 88}" fill="#2A3138">Windows: Device encryption / BitLocker · macOS: FileVault</text>` +
        `<rect x="${X + 24}" y="${Y + 114}" width="${W - 48}" height="96" rx="6" fill="#171B20"/>` +
        `<text class="s-scr-mono" x="${X + 38}" y="${Y + 136}" fill="#92B8E6">Raw bytes on SSD if stolen:</text>` +
        `<text class="s-mono12" x="${X + 38}" y="${Y + 162}" fill="#F2B866">9F 4A C2 E1 7B 03 88 D4 A1 6E</text>` +
        `<text class="s-mono12" x="${X + 38}" y="${Y + 184}" fill="#F2B866">5C 19 F0 B2 34 7E C8 01 9D 44</text>` +
        `<text class="s-scr-xs" x="${X + 38}" y="${Y + 202}" fill="#97D27E">Unreadable in another PC without Dara's key.</text>`;
    } else {
      // Vannak's phone permission prompt
      inner = `<rect x="${X + 10}" y="${Y + 10}" width="${W - 20}" height="${H - 20}" fill="#F2F5F8"/>` +
        `<rect x="${X + 126}" y="${Y + 18}" width="154" height="204" rx="16" fill="#1A1A1A"/>` +
        `<rect x="${X + 134}" y="${Y + 28}" width="138" height="184" rx="8" fill="#E8EEF3"/>` +
        `<rect x="${X + 134}" y="${Y + 28}" width="138" height="16" rx="6" fill="#2D3640"/>` +
        `<text x="${X + 144}" y="${Y + 39}" class="s-scr-mono" fill="#FFFFFF">9:20</text>` +
        `<rect x="${X + 144}" y="${Y + 62}" width="118" height="114" rx="8" fill="#FFFFFF" stroke="#8C96A0" stroke-width="1.4"/>` +
        `<text x="${X + 203}" y="${Y + 84}" text-anchor="middle" class="s-scr-b" fill="#1D2329">Allow New App</text>` +
        `<text x="${X + 203}" y="${Y + 100}" text-anchor="middle" class="s-scr-b" fill="#1D2329">access to your</text>` +
        `<text x="${X + 203}" y="${Y + 116}" text-anchor="middle" class="s-scr-b" fill="#1D2329">photos?</text>` +
        `<rect x="${X + 154}" y="${Y + 126}" width="98" height="20" rx="4" fill="#DCEFD8" stroke="#23703F" stroke-width="1.4"/>` +
        `<text x="${X + 203}" y="${Y + 140}" text-anchor="middle" class="s-scr-xb" fill="#1E1B17">✓ Don't allow</text>` +
        `<rect x="${X + 154}" y="${Y + 150}" width="98" height="18" rx="4" fill="#EEF1F4" stroke="#B6C0C9"/>` +
        `<text x="${X + 203}" y="${Y + 163}" text-anchor="middle" class="s-scr-xs" fill="#525D68">Allow</text>`;
    }
  } else if (st.s === '2.6') {
    const webOn = st.netMode !== 'mail';
    const mailOn = st.netMode !== 'web';
    inner = `<rect x="${X + 10}" y="${Y + 10}" width="${W - 20}" height="${H - 20}" fill="#3D6B8A"/>` +
      winFrame(X + 20, Y + 22, 180, 174, 'Browser · Science site',
        `<rect x="${X + 30}" y="${Y + 48}" width="160" height="22" rx="4" fill="#EEF3F8"/>` +
        `<text class="s-scr-xs" x="${X + 38}" y="${Y + 63}" fill="#2A3138">Loading leaf diagram...</text>` +
        `<rect x="${X + 30}" y="${Y + 82}" width="160" height="62" rx="4" fill="${webOn ? '#DCEFD8' : '#EEF1F4'}" stroke="${webOn ? '#23703F' : '#B6C0C9'}"/>` +
        `<text class="s-scr-b" x="${X + 110}" y="${Y + 116}" text-anchor="middle" fill="#1E1B17">${webOn ? 'Sharing Wi-Fi ✓' : 'Idle'}</text>`,
        webOn ? '#3C8A47' : '#9AA4AE', webOn ? 2.4 : 1.2) +
      winFrame(X + 208, Y + 22, 180, 174, 'Email · Group project',
        `<rect x="${X + 218}" y="${Y + 48}" width="160" height="22" rx="4" fill="#EEF3F8"/>` +
        `<text class="s-scr-xs" x="${X + 226}" y="${Y + 63}" fill="#2A3138">To: Sora, Vannak</text>` +
        `<rect x="${X + 218}" y="${Y + 82}" width="160" height="62" rx="4" fill="${mailOn ? '#DCEFD8' : '#EEF1F4'}" stroke="${mailOn ? '#23703F' : '#B6C0C9'}"/>` +
        `<text class="s-scr-b" x="${X + 298}" y="${Y + 116}" text-anchor="middle" fill="#1E1B17">${mailOn ? 'Sharing Wi-Fi ✓' : 'Idle'}</text>`,
        mailOn ? '#3C8A47' : '#9AA4AE', mailOn ? 2.4 : 1.2) +
      `<rect x="${X + 10}" y="${Y + H - 28}" width="${W - 20}" height="18" fill="#E8ECF0"/>` +
      `<text class="s-scr-mono" x="${X + 20}" y="${Y + H - 16}" fill="#23703F">Wi-Fi: Connected · OS manages one link for both apps</text>`;
  } else if (st.s === '2.7') {
    const e = st.errState;
    inner = `<rect x="${X + 10}" y="${Y + 10}" width="${W - 20}" height="${H - 20}" fill="#3D6B8A"/>` +
      winFrame(X + 18, Y + 18, 174, 118, 'Biology slides · OK',
        `<rect x="${X + 28}" y="${Y + 44}" width="154" height="54" fill="#FBFBFB" stroke="#DDE3E8"/>` +
        `<text class="s-scr-xs" x="${X + 36}" y="${Y + 74}" fill="#23703F">Still open &amp; editable ✓</text>`, '#23703F', 2) +
      winFrame(X + 18, Y + 144, 174, 62, 'Music · playing ♪',
        `<path d="M${X + 30} ${Y + 174} l9 6 l-9 6 z" fill="#23703F"/><rect x="${X + 46}" y="${Y + 178}" width="128" height="4" rx="2" fill="#C4CBD2"/><rect x="${X + 46}" y="${Y + 178}" width="72" height="4" rx="2" fill="#23703F"/>`, '#23703F', 2);
    if (e === 'normal') {
      inner += winFrame(X + 202, Y + 18, 186, 188, 'Spreadsheet · OK',
        `<text class="s-scr-b" x="${X + 295}" y="${Y + 114}" text-anchor="middle" fill="#23703F">Running normally</text>`, '#23703F', 1.6);
    } else if (e === 'frozen') {
      inner += winFrame(X + 202, Y + 18, 186, 188, 'Spreadsheet (Not Responding)',
        `<rect x="${X + 203}" y="${Y + 35}" width="184" height="170" fill="#FFFFFF" opacity=".82"/>` +
        `<rect x="${X + 214}" y="${Y + 62}" width="162" height="104" rx="6" fill="#FFFFFF" stroke="#B3261E" stroke-width="1.8"/>` +
        `<text class="s-scr-b" x="${X + 295}" y="${Y + 86}" text-anchor="middle" fill="#8F1D18">Spreadsheet is not</text>` +
        `<text class="s-scr-b" x="${X + 295}" y="${Y + 102}" text-anchor="middle" fill="#8F1D18">responding</text>` +
        `<rect x="${X + 224}" y="${Y + 118}" width="142" height="20" rx="4" fill="#F7D7D2" stroke="#B3261E"/>` +
        `<text class="s-scr-xb" x="${X + 295}" y="${Y + 132}" text-anchor="middle" fill="#1E1B17">Close the program</text>` +
        `<rect x="${X + 224}" y="${Y + 142}" width="142" height="18" rx="4" fill="#EEF1F4" stroke="#9AA4AE"/>` +
        `<text class="s-scr-xs" x="${X + 295}" y="${Y + 155}" text-anchor="middle" fill="#3D4650">Wait for program</text>`, '#B3261E', 2.2);
    } else {
      inner += `<rect x="${X + 202}" y="${Y + 18}" width="186" height="188" rx="6" fill="#2B526E" stroke="#97D27E" stroke-width="1.8" stroke-dasharray="5 4"/>` +
               `<text class="s-scr-b" x="${X + 295}" y="${Y + 104}" text-anchor="middle" fill="#FFFFFF">Spreadsheet closed</text>` +
               `<text class="s-scr-xs" x="${X + 295}" y="${Y + 124}" text-anchor="middle" fill="#DCEFD8">OS &amp; other apps kept running</text>`;
    }
  } else if (st.s === '3.1') {
    const is30 = st.uiTask === '30';
    const cmdLines = st.shell === 'bash'
      ? (is30 ? ['mkdir Student_{01..30}', 'ls'] : ['mkdir Biology_Project', 'ls'])
      : (is30 ? ['1..30 | ForEach-Object {', '  mkdir ("Student_{0:D2}"', '    -f $_) }; dir'] : ['mkdir Biology_Project', 'dir']);
    const prompt = st.shell === 'bash' ? 'admin@school:~$ ' : 'PS C:\\School> ';
    inner = `<rect x="${X + 10}" y="${Y + 10}" width="${W - 20}" height="${H - 20}" fill="#F3F5F7"/>` +
      // Left: GUI file window
      winFrame(X + 16, Y + 18, 178, 204, 'GUI · School folder',
        `<rect x="${X + 24}" y="${Y + 44}" width="162" height="40" rx="4" fill="#EEF3F8" stroke="#9AA4AE"/>` +
        `<text class="s-scr-xs" x="${X + 32}" y="${Y + 60}" fill="#1D2329">Right-click → New folder</text>` +
        `<text class="s-scr-xb" x="${X + 32}" y="${Y + 75}" fill="#23703F">${is30 ? 'Student_01 ... (× 30!)' : 'Biology_Project'}</text>` +
        `<rect x="${X + 24}" y="${Y + 94}" width="162" height="118" rx="4" fill="${is30 ? '#F8E2BF' : '#DCEFD8'}" stroke="${is30 ? '#8F4E05' : '#23703F'}" stroke-width="1.3"/>` +
        `<text class="s-scr-b" x="${X + 105}" y="${Y + 124}" text-anchor="middle" fill="#1E1B17">${is30 ? '30× repeated clicks' : 'Visual &amp; quick'}</text>` +
        `<text class="s-scr-xs" x="${X + 105}" y="${Y + 146}" text-anchor="middle" fill="#3D4650">${is30 ? 'New folder → type name' : 'Drag a photo straight in.'}</text>` +
        `<text class="s-scr-xs" x="${X + 105}" y="${Y + 164}" text-anchor="middle" fill="#3D4650">${is30 ? 'thirty times by hand.' : 'No command to memorise.'}</text>`,
        is30 ? '#8F4E05' : '#23703F', 2) +
      // Right: Dark CLI terminal
      `<rect x="${X + 202}" y="${Y + 18}" width="190" height="204" rx="5" fill="#171B20" stroke="${is30 ? '#3C8A47' : '#6A737D'}" stroke-width="2"/>` +
      `<rect x="${X + 202}" y="${Y + 18}" width="190" height="19" rx="4" fill="#252C34"/>` +
      `<text class="s-scr-mono" x="${X + 210}" y="${Y + 31}" fill="#E6ECF2">CLI · ${st.shell === 'bash' ? 'bash' : 'PowerShell'}</text>` +
      `<text class="s-scr-mono" x="${X + 210}" y="${Y + 54}" fill="#97D27E">${esc(prompt)}</text>` +
      cmdLines.map((ln, idx) => `<text class="s-scr-mono" x="${X + 210}" y="${Y + 70 + idx * 14}" fill="#FFFFFF">${esc(ln)}</text>`).join('') +
      `<text class="s-scr-mono" x="${X + 210}" y="${Y + 124}" fill="#92B8E6">${is30 ? 'Student_01  Student_02' : 'Biology_Project/'}</text>` +
      (is30 ? `<text class="s-scr-mono" x="${X + 210}" y="${Y + 140}" fill="#92B8E6">Student_03 ... Student_30</text><text class="s-scr-xb" x="${X + 210}" y="${Y + 168}" fill="#97D27E">✓ 30 folders in 1 line</text>`
        : `<text class="s-scr-xs" x="${X + 210}" y="${Y + 150}" fill="#D0D7DE">Works fast once you</text><text class="s-scr-xs" x="${X + 210}" y="${Y + 166}" fill="#D0D7DE">know the command.</text>`);
  } else {
    // Scene 4: 4.1..4.4 utility alert -> fixed screens
    const k = st.s as '4.1' | '4.2' | '4.3' | '4.4';
    const solved = st.utilSolved[k];
    const hdr = T.utilities.steps[k].alert;
    inner = `<rect x="${X + 10}" y="${Y + 10}" width="${W - 20}" height="${H - 20}" fill="#FFFFFF"/>` +
      `<rect x="${X + 10}" y="${Y + 10}" width="${W - 20}" height="24" fill="${solved ? '#DCEFD8' : '#F7D7D2'}"/>` +
      `<text class="s-scr-b" x="${X + 20}" y="${Y + 26}" fill="#1E1B17">${esc(solved ? 'Problem fixed ✓' : hdr)}</text>`;

    if (k === '4.1') {
      inner += solved
        ? `<rect x="${X + 26}" y="${Y + 54}" width="${W - 52}" height="122" rx="6" fill="#DCEFD8" stroke="#23703F" stroke-width="1.8"/>` +
          `<text class="s-scr-h" x="${X + W / 2}" y="${Y + 86}" text-anchor="middle" fill="#1E1B17">Antivirus: File quarantined</text>` +
          `<text class="s-scr-s" x="${X + W / 2}" y="${Y + 114}" text-anchor="middle" fill="#2A3138">Detected hidden .exe program inside:</text>` +
          `<text class="s-scr-mono" x="${X + W / 2}" y="${Y + 136}" text-anchor="middle" fill="#8F1D18">Slides_Template.pdf.exe</text>` +
          `<text class="s-scr-xs" x="${X + W / 2}" y="${Y + 160}" text-anchor="middle" fill="#23703F">Moved to locked quarantine where it cannot run.</text>`
        : `<rect x="${X + 26}" y="${Y + 48}" width="${W - 52}" height="74" rx="6" fill="#F8FAFC" stroke="#CFD6DD"/>` +
          `<text class="s-scr-xb" x="${X + 38}" y="${Y + 68}" fill="#1D2329">Group Chat · Classmate (hacked account)</text>` +
          `<text class="s-scr-s" x="${X + 38}" y="${Y + 88}" fill="#3D4650">"Here is the slides template:"</text>` +
          `<text class="s-scr-mono" x="${X + 38}" y="${Y + 108}" fill="#1D2329">Attachment shown: Slides_Template.pdf</text>` +
          `<rect x="${X + 26}" y="${Y + 132}" width="${W - 52}" height="74" rx="6" fill="#F7D7D2" stroke="#B3261E" stroke-width="1.6"/>` +
          `<text class="s-scr-b" x="${X + 38}" y="${Y + 156}" fill="#8F1D18">Real file name: Slides_Template.pdf.exe</text>` +
          `<text class="s-scr-xs" x="${X + 38}" y="${Y + 176}" fill="#3D4650">Windows hides known extensions by default (.exe hidden).</text>` +
          `<text class="s-scr-xs" x="${X + 38}" y="${Y + 194}" fill="#3D4650">Pick the utility on the right to stop it.</text>`;
    } else if (k === '4.2') {
      inner += `<text class="s-scr-b" x="${X + 28}" y="${Y + 66}" fill="#1D2329">Laptop SSD (C:)</text>` +
        `<rect x="${X + 28}" y="${Y + 78}" width="${W - 56}" height="28" rx="5" fill="#EEF1F4" stroke="#8C96A0" stroke-width="1.4"/>` +
        `<rect x="${X + 28}" y="${Y + 78}" width="${solved ? (W - 56) * 0.54 : (W - 56) * 0.96}" height="28" rx="5" fill="${solved ? '#7CB368' : '#D9534F'}"/>` +
        `<text class="s-scr-b" x="${X + 28}" y="${Y + 128}" fill="${solved ? '#23703F' : '#8F1D18'}">${esc(solved ? 'Space freed cleanly' : 'Storage almost full — cannot export video')}</text>` +
        `<rect x="${X + 28}" y="${Y + 142}" width="${W - 56}" height="64" rx="5" fill="${solved ? '#DCEFD8' : '#F8E2BF'}" stroke="${solved ? '#23703F' : '#8F4E05'}"/>` +
        `<text class="s-scr-xs" x="${X + 40}" y="${Y + 166}" fill="#1E1B17">${esc(solved ? '✓ Disk cleanup deleted old temporary files' : '• Temporary files piling up in cache')}</text>` +
        `<text class="s-scr-xs" x="${X + 40}" y="${Y + 188}" fill="#1E1B17">${esc(solved ? '✓ Uninstaller removed unused game cleanly' : '• Large game Dara no longer plays still installed')}</text>`;
    } else if (k === '4.3') {
      inner += solved
        ? `<rect x="${X + 26}" y="${Y + 54}" width="${W - 52}" height="128" rx="6" fill="#DCEFD8" stroke="#23703F" stroke-width="1.8"/>` +
          `<text class="s-scr-h" x="${X + W / 2}" y="${Y + 86}" text-anchor="middle" fill="#1E1B17">Backup restored ✓</text>` +
          `<text class="s-scr-mono" x="${X + W / 2}" y="${Y + 114}" text-anchor="middle" fill="#23703F">USB Backup → Users/Dara/School/Biology_Slides.pptx</text>` +
          `<text class="s-scr-xs" x="${X + W / 2}" y="${Y + 144}" text-anchor="middle" fill="#2A3138">Last week's backup copy is back on the SSD.</text>` +
          `<text class="s-scr-xs" x="${X + W / 2}" y="${Y + 164}" text-anchor="middle" fill="#525D68">A backup helps only if it was made before the deletion.</text>`
        : `<rect x="${X + 26}" y="${Y + 52}" width="${W - 52}" height="148" rx="6" fill="#F8FAFC" stroke="#B3261E" stroke-width="1.6"/>` +
          `<text class="s-scr-h" x="${X + W / 2}" y="${Y + 86}" text-anchor="middle" fill="#8F1D18">Biology_Slides.pptx is gone</text>` +
          `<text class="s-scr-s" x="${X + W / 2}" y="${Y + 114}" text-anchor="middle" fill="#3D4650">Recycle Bin: Empty</text>` +
          `<text class="s-scr-xs" x="${X + W / 2}" y="${Y + 146}" text-anchor="middle" fill="#525D68">Dara made a backup on the external USB drive last week.</text>` +
          `<text class="s-scr-xs" x="${X + W / 2}" y="${Y + 170}" text-anchor="middle" fill="#525D68">Pick the utility on the right to restore it.</text>`;
    } else {
      inner += `<text class="s-scr-b" x="${X + 26}" y="${Y + 56}" fill="#1D2329">System monitor (Task Manager / Activity Monitor)</text>` +
        `<rect x="${X + 26}" y="${Y + 68}" width="${W - 52}" height="32" rx="4" fill="${solved ? '#EEF1F4' : '#F7D7D2'}" stroke="${solved ? '#CFD6DD' : '#B3261E'}"/>` +
        `<text class="s-scr-xb" x="${X + 36}" y="${Y + 88}" fill="#1D2329">${solved ? 'Runaway background app · Ended ✓' : 'Runaway background app · Using most of CPU!'}</text>` +
        `<rect x="${X + 26}" y="${Y + 110}" width="${W - 52}" height="28" rx="4" fill="#EEF3F8" stroke="#CFD6DD"/>` +
        `<text class="s-scr-xs" x="${X + 36}" y="${Y + 128}" fill="#2A3138">Biology slides · normal CPU use</text>` +
        `<rect x="${X + 26}" y="${Y + 146}" width="${W - 52}" height="28" rx="4" fill="#EEF3F8" stroke="#CFD6DD"/>` +
        `<text class="s-scr-xs" x="${X + 36}" y="${Y + 164}" fill="#2A3138">Operating system · normal CPU use</text>` +
        `<text class="s-scr-xb" x="${X + 26}" y="${Y + 200}" fill="${solved ? '#23703F' : '#8F4E05'}">${esc(solved ? '✓ Fan quiet again — laptop responsive' : 'Laptop sluggish and fan spinning loud')}</text>`;
    }
  }

  return (
    panel(416, 0, 441, 292) +
    `<text class="s-ph" x="432" y="24">${esc(heading)}</text>` +
    `<rect x="${X}" y="${Y}" width="${W}" height="${H}" rx="10" fill="#1A1A1A" stroke="var(--edge)" stroke-width="2"/>` +
    inner
  );
}

/* ---------------------------------------------------------------- Panel C: Inside the laptop / detail view */
function drawPanelC(st: ExtraState) {
  let heading = T.panels.inside;
  let hint = '';
  let body = '';

  if (st.s === '2.1') {
    hint = T.process.panelHint;
    const cur = T.process.programs[st.cpuIdx]!;
    // Left: CPU core
    body += `<rect x="24" y="362" width="236" height="196" rx="10" fill="var(--role-process)" stroke="var(--edge)" stroke-width="2"/>` +
            `<text class="s-box-t" x="142" y="388" text-anchor="middle">CPU · 1 core shown</text>` +
            `<rect x="44" y="406" width="196" height="86" rx="8" fill="var(--sheet)" stroke="var(--edge)" stroke-width="1.8"/>` +
            `<text class="s-scr-mono" x="142" y="428" text-anchor="middle" fill="var(--muted)">RUNNING RIGHT NOW</text>` +
            `<text class="s-pct" x="142" y="456" text-anchor="middle">${esc(cur.name)}</text>` +
            `<text class="s-scr-xs" x="142" y="478" text-anchor="middle" fill="var(--muted)">switches rapidly to next app</text>` +
            `<text class="s-scr-xs" x="142" y="540" text-anchor="middle" fill="var(--ink)">Real CPUs have several cores</text>`;
    // Middle arrow
    body += flowPath('M386 450 L264 450', 'OS gives turn', [325, 430], false);
    // Right: 5-row Ready Queue
    body += `<text class="s-lbl" x="394" y="366">Programs waiting in RAM (OS picks next turn)</text>`;
    T.process.programs.forEach((p, idx) => {
      const y = 378 + idx * 39;
      const on = idx === st.cpuIdx;
      body += `<rect x="394" y="${y}" width="444" height="33" rx="6" fill="${on ? 'var(--marker)' : 'var(--sheet)'}" stroke="${on ? 'var(--marker-strong)' : 'var(--edge)'}" stroke-width="${on ? 2.2 : 1.4}"/>` +
              `<text class="s-row" x="408" y="${y + 21}" fill="${on ? 'var(--marker-ink)' : 'var(--ink)'}">${esc(p.name)}</text>` +
              `<text class="s-scr-mono" x="826" y="${y + 21}" text-anchor="end" fill="${on ? 'var(--marker-ink)' : 'var(--muted)'}">${on ? 'ON CPU NOW' : 'Waiting in RAM'}</text>`;
    });
  } else if (st.s === '2.3') {
    hint = T.files.panelHint;
    const saved = st.fileSaved;
    body += `<rect x="22" y="368" width="214" height="190" rx="9" fill="var(--sheet)" stroke="var(--edge)" stroke-width="1.8"/>` +
            `<rect x="22" y="368" width="214" height="36" rx="8" fill="var(--role-memory)"/>` +
            `<text class="s-box-t" x="34" y="391">RAM (open slides)</text>` +
            `<text class="s-row" x="34" y="434">Biology_Slides.pptx</text>` +
            `<text class="s-scr-xs" x="34" y="456" fill="var(--muted)">Latest slide edits live here</text>` +
            `<text class="s-scr-xs" x="34" y="474" fill="var(--muted)">while Dara is typing.</text>`;
    body += `<rect x="310" y="394" width="186" height="136" rx="9" fill="var(--sheet)" stroke="var(--edge)" stroke-width="1.8"/>` +
            `<rect x="310" y="394" width="186" height="34" rx="8" fill="var(--marker-soft)"/>` +
            `<text class="s-box-t" x="322" y="416">OS File System</text>` +
            `<text class="s-scr-xs" x="322" y="452" fill="var(--ink)">1. Checks Dara's permission</text>` +
            `<text class="s-scr-xs" x="322" y="474" fill="var(--ink)">2. Finds free SSD blocks</text>` +
            `<text class="s-scr-xs" x="322" y="496" fill="var(--ink)">3. Stamps Owner: Dara</text>`;
    body += `<rect x="572" y="368" width="266" height="190" rx="9" fill="var(--sheet)" stroke="var(--edge)" stroke-width="1.8"/>` +
            `<rect x="572" y="368" width="266" height="36" rx="8" fill="var(--role-storage)"/>` +
            `<text class="s-box-t" x="584" y="391">SSD · Folder tree</text>` +
            `<text class="s-scr-mono" x="586" y="428" fill="var(--ink)">Users /</text>` +
            `<text class="s-scr-mono" x="604" y="448" fill="var(--ink)">└─ Dara /</text>` +
            `<text class="s-scr-mono" x="622" y="468" fill="var(--ink)">└─ School /</text>` +
            `<rect x="630" y="480" width="194" height="58" rx="6" fill="${saved ? 'var(--ok-soft)' : 'none'}" stroke="${saved ? 'var(--ok)' : 'var(--muted)'}" stroke-width="1.6" stroke-dasharray="${saved ? 'none' : '4 3'}"/>` +
            `<text class="s-scr-mono" x="640" y="502" fill="var(--ink)">${saved ? 'Biology_Slides.pptx ✓' : '(not saved yet)'}</text>` +
            `<text class="s-scr-xs" x="640" y="524" fill="var(--muted)">${saved ? T.files.owner : 'Press Save to write file'}</text>`;
    body += flowPath('M238 462 L308 462', 'Save', [273, 442], !saved);
    body += flowPath('M498 462 L570 462', saved ? 'writes file' : 'waiting', [534, 442], !saved);
  } else if (st.s === '2.4') {
    hint = T.device.panelHint;
    const m = st.driver;
    const boxes: [number, number, string, string, string][] = [
      [18, 168, 'Slides app', 'Sends "Print page"', 'var(--sunken)'],
      [226, 174, 'Operating system', 'Passes job to driver', 'var(--role-process)'],
      [440, 186, 'Printer driver', m === 'none' ? 'Missing (unavailable)' : m === 'ok' ? 'Translates commands ✓' : 'Wrong printer model ⚠', m === 'ok' ? 'var(--ok-soft)' : 'var(--bad-soft)'],
      [666, 172, 'USB printer', m === 'none' ? 'Waiting (idle)' : m === 'ok' ? 'Prints clean handout' : 'Prints @#%?! symbols', 'var(--role-output)'],
    ];
    boxes.forEach(([x, w, t, sub, hdr]) => {
      body += `<rect x="${x}" y="388" width="${w}" height="136" rx="9" fill="var(--sheet)" stroke="var(--edge)" stroke-width="1.8"/>` +
              `<rect x="${x}" y="388" width="${w}" height="38" rx="8" fill="${hdr}"/>` +
              `<text class="s-box-t" x="${x + 12}" y="412">${esc(t)}</text>` +
              `<text class="s-row" x="${x + 12}" y="468">${esc(sub)}</text>`;
    });
    body += flowPath('M188 456 L224 456', 'ask', [206, 438], false);
    body += flowPath('M402 456 L438 456', 'job', [420, 438], m === 'none');
    body += flowPath('M628 456 L664 456', m === 'none' ? 'blocked' : m === 'ok' ? 'USB' : 'garbled', [646, 438], m === 'none');
    body += `<text class="s-hint" x="18" y="564">Note: often the OS finds and installs the driver automatically, or uses a general driver built into the OS.</text>`;
  } else if (st.s === '2.5') {
    hint = T.security.panelHint;
    const col = (x: number, title: string, active: boolean, role: string, lines: string[]) => {
      let c = `<g opacity="${active ? '1' : '.48'}"><rect x="${x}" y="356" width="266" height="222" rx="9" fill="var(--sheet)" stroke="${active ? 'var(--marker-strong)' : 'var(--edge)'}" stroke-width="${active ? 2.5 : 1.5}"/>` +
              `<rect x="${x}" y="356" width="266" height="38" rx="8" fill="var(${role})"/>` +
              `<text class="s-box-t" x="${x + 12}" y="380">${esc(title)}</text>`;
      lines.forEach((ln, i) => {
        c += `<text class="s-box-row" x="${x + 14}" y="${422 + i * 32}">${esc(ln)}</text>`;
      });
      return c + `</g>`;
    };
    body += col(18, '1. Accounts & lock screen', st.secTab === 'lock', '--role-process', [
      '• Lock asks for PIN or fingerprint',
      '• Separate login per family member',
      '• Sibling account cannot open',
      '  Users/Dara/School (Access denied)',
    ]);
    body += col(296, '2. SSD encryption', st.secTab === 'encrypt', '--role-storage', [
      '• SSD files scrambled on flash chips',
      '• Windows: Device encryption / BitLocker',
      '• macOS: FileVault',
      '• Stolen SSD unreadable in another PC',
    ]);
    body += col(574, '3. Phone app permissions', st.secTab === 'perm', '--role-communicate', [
      '• Mobile OS asks per app (photos, GPS)',
      '• Vannak chooses "Don’t allow"',
      '• Most Windows desktop programs read',
      '  your user folders without asking',
    ]);
  } else if (st.s === '2.6') {
    hint = T.network.panelHint;
    const webOn = st.netMode !== 'mail';
    const mailOn = st.netMode !== 'web';
    body += `<rect x="20" y="366" width="212" height="84" rx="8" fill="${webOn ? 'var(--marker-soft)' : 'var(--sheet)'}" stroke="${webOn ? 'var(--marker-strong)' : 'var(--edge)'}" stroke-width="1.8"/>` +
            `<text class="s-box-t" x="34" y="396">Browser</text><text class="s-scr-xs" x="34" y="420" fill="var(--muted)">Requests web page</text>` +
            `<rect x="20" y="476" width="212" height="84" rx="8" fill="${mailOn ? 'var(--marker-soft)' : 'var(--sheet)'}" stroke="${mailOn ? 'var(--marker-strong)' : 'var(--edge)'}" stroke-width="1.8"/>` +
            `<text class="s-box-t" x="34" y="506">Email app</text><text class="s-scr-xs" x="34" y="530" fill="var(--muted)">Sends team message</text>`;
    body += `<rect x="316" y="388" width="224" height="150" rx="9" fill="var(--sheet)" stroke="var(--edge)" stroke-width="2"/>` +
            `<rect x="316" y="388" width="224" height="40" rx="8" fill="var(--role-process)"/>` +
            `<text class="s-box-t" x="330" y="413">OS Network Protocols</text>` +
            `<text class="s-box-row" x="330" y="454">• Splits data into packets</text>` +
            `<text class="s-box-row" x="330" y="482">• Adds IP addresses &amp; rules</text>` +
            `<text class="s-box-row" x="330" y="510">• Shares 1 link safely</text>`;
    body += `<rect x="620" y="396" width="218" height="134" rx="9" fill="var(--sheet)" stroke="var(--edge)" stroke-width="2"/>` +
            `<rect x="620" y="396" width="218" height="40" rx="8" fill="var(--role-communicate)"/>` +
            `<text class="s-box-t" x="634" y="421">Wi-Fi chip · Main board</text>` +
            `<text class="s-box-row" x="634" y="466">Sends radio waves to</text>` +
            `<text class="s-box-row" x="634" y="492">home Wi-Fi router</text>`;
    body += flowPath('M234 408 L314 438', 'HTTP', [274, 404], !webOn);
    body += flowPath('M234 518 L314 488', 'Email', [274, 524], !mailOn);
    body += flowPath('M542 463 L618 463', 'packets', [580, 444], false);
  } else if (st.s === '2.7') {
    hint = T.error.panelHint;
    const e = st.errState;
    const slots: [string, string, string, boolean][] = [
      ['Operating system', 'Protected core · keeps running', 'var(--ok-soft)', false],
      ['Music player', 'Own memory area · keeps playing ♪', 'var(--ok-soft)', false],
      ['Slides app', 'Own memory area · still editable', 'var(--ok-soft)', false],
      ['Spreadsheet', e === 'normal' ? 'Own memory area · running' : e === 'frozen' ? 'Stopped responding (isolated!)' : 'Closed · RAM freed for other apps', e === 'frozen' ? 'var(--bad-soft)' : e === 'closed' ? 'var(--sunken)' : 'var(--ok-soft)', e === 'closed'],
    ];
    body += `<text class="s-lbl" x="22" y="368">RAM — each program stays inside its own memory boundary</text>`;
    slots.forEach(([name, status, bg, dashed], i) => {
      const x = 22 + i * 206;
      body += `<rect x="${x}" y="382" width="194" height="186" rx="9" fill="${dashed ? 'none' : bg}" stroke="${i === 3 && e === 'frozen' ? 'var(--bad)' : 'var(--edge)'}" stroke-width="2" stroke-dasharray="${dashed ? '5 4' : 'none'}"/>` +
              `<text class="s-box-t" x="${x + 97}" y="418" text-anchor="middle">${esc(name)}</text>` +
              `<line x1="${x + 18}" y1="436" x2="${x + 176}" y2="436" stroke="var(--line)" stroke-width="1.5"/>` +
              `<text class="s-scr-xb" x="${x + 97}" y="476" text-anchor="middle" fill="var(--ink)">${esc(status.split(' · ')[0]!)}</text>` +
              `<text class="s-scr-xs" x="${x + 97}" y="500" text-anchor="middle" fill="var(--muted)">${esc(status.split(' · ')[1] ?? '')}</text>` +
              `<text class="s-scr-mono" x="${x + 97}" y="548" text-anchor="middle" fill="var(--muted)">${i === 3 ? 'Isolated space' : 'Untouched ✓'}</text>`;
    });
  } else if (st.s === '3.1') {
    heading = 'Comparing GUI and CLI for this task';
    hint = T.ui.panelHint;
    const is30 = st.uiTask === '30';
    body += `<rect x="18" y="356" width="402" height="222" rx="9" fill="var(--sheet)" stroke="${!is30 ? 'var(--marker-strong)' : 'var(--edge)'}" stroke-width="${!is30 ? 2.5 : 1.5}"/>` +
            `<rect x="18" y="356" width="402" height="42" rx="8" fill="var(--role-output)"/>` +
            `<text class="s-box-t" x="32" y="382">GUI · Graphical User Interface (Dara at home)</text>` +
            `<text class="s-row" x="32" y="428">• Visual menus, icons and dragging — easy for beginners</text>` +
            `<text class="s-row" x="32" y="462">• 1 folder: right-click → New folder → Biology_Project</text>` +
            `<text class="s-row" x="32" y="496">• 30 folders: repeat the same clicks 30 times by hand</text>` +
            `<rect x="32" y="524" width="374" height="36" rx="6" fill="${!is30 ? 'var(--ok-soft)' : 'var(--warn-soft)'}"/>` +
            `<text class="s-scr-b" x="219" y="546" text-anchor="middle" fill="var(--ink)">${!is30 ? 'Best fit for 1 quick folder' : 'Slow and repetitive for 30 folders'}</text>`;
    body += `<rect x="438" y="356" width="402" height="222" rx="9" fill="var(--sheet)" stroke="${is30 ? 'var(--marker-strong)' : 'var(--edge)'}" stroke-width="${is30 ? 2.5 : 1.5}"/>` +
            `<rect x="438" y="356" width="402" height="42" rx="8" fill="var(--role-process)"/>` +
            `<text class="s-box-t" x="452" y="382">CLI · Command-Line Interface (School IT admin)</text>` +
            `<text class="s-row" x="452" y="428">• Text commands in a terminal — needs learning first</text>` +
            `<text class="s-row" x="452" y="462">• 1 folder: type mkdir Biology_Project</text>` +
            `<text class="s-row" x="452" y="496">• 30 folders: one line creates Student_01 .. Student_30</text>` +
            `<rect x="452" y="524" width="374" height="36" rx="6" fill="${is30 ? 'var(--ok-soft)' : 'var(--sunken)'}"/>` +
            `<text class="s-scr-b" x="639" y="546" text-anchor="middle" fill="var(--ink)">${is30 ? 'Best fit: 30 folders created in one line' : 'Requires knowing the command first'}</text>`;
  } else {
    // Scene 4: Utility group details & live hardware effect
    const k = st.s as '4.1' | '4.2' | '4.3' | '4.4';
    const solved = st.utilSolved[k];
    const info = T.utilities.steps[k];
    heading = 'What happens inside, and other tools in this group';
    hint = solved ? 'problem resolved' : 'choose a utility on the right';
    // Left half: live hardware/SSD/CPU box
    body += `<rect x="18" y="356" width="402" height="222" rx="9" fill="var(--sheet)" stroke="${solved ? 'var(--ok)' : 'var(--bad)'}" stroke-width="2"/>` +
            `<rect x="18" y="356" width="402" height="38" rx="8" fill="${solved ? 'var(--ok-soft)' : 'var(--bad-soft)'}"/>` +
            `<text class="s-box-t" x="32" y="380">${esc(k === '4.4' ? 'CPU & fan inside laptop' : 'SSD & drives inside laptop')}</text>`;
    if (k === '4.1') {
      body += `<rect x="36" y="414" width="168" height="140" rx="6" fill="var(--sunken)" stroke="var(--edge)"/>` +
              `<text class="s-lbl" x="120" y="440" text-anchor="middle">Downloads folder</text>` +
              `<text class="s-scr-mono" x="120" y="486" text-anchor="middle" fill="${solved ? 'var(--ok)' : 'var(--bad)'}">${solved ? 'Clean ✓' : 'Slides_Template.pdf.exe'}</text>` +
              `<rect x="242" y="414" width="160" height="140" rx="6" fill="${solved ? 'var(--ok-soft)' : 'none'}" stroke="${solved ? 'var(--ok)' : 'var(--muted)'}" stroke-dasharray="${solved ? 'none' : '4 3'}"/>` +
              `<text class="s-lbl" x="322" y="440" text-anchor="middle">Quarantine vault</text>` +
              `<text class="s-scr-xs" x="322" y="486" text-anchor="middle" fill="var(--ink)">${solved ? 'File locked here (cannot run)' : 'Empty'}</text>`;
      if (solved) body += flowPath('M206 484 L240 484', 'moved', [223, 462], false);
    } else if (k === '4.2') {
      body += `<text class="s-lbl" x="36" y="424">SSD blocks</text>` +
              `<rect x="36" y="440" width="366" height="34" rx="5" fill="var(--sunken)" stroke="var(--edge)"/>` +
              `<rect x="36" y="440" width="196" height="34" rx="5" fill="var(--role-storage)"/>` +
              `<text class="s-scr-xb" x="134" y="461" text-anchor="middle" fill="var(--ink)">OS &amp; school files</text>`;
      if (!solved) {
        body += `<rect x="232" y="440" width="76" height="34" fill="var(--warn-soft)" stroke="var(--edge)"/>` +
                `<text class="s-scr-xs" x="270" y="461" text-anchor="middle" fill="var(--ink)">Temp</text>` +
                `<rect x="308" y="440" width="84" height="34" fill="var(--bad-soft)" stroke="var(--edge)"/>` +
                `<text class="s-scr-xs" x="350" y="461" text-anchor="middle" fill="var(--ink)">Old game</text>`;
      } else {
        body += `<text class="s-scr-b" x="318" y="461" text-anchor="middle" fill="var(--ok)">Free space ✓</text>`;
      }
      body += `<text class="s-box-row" x="36" y="514">• Hard disks: defragmentation rearranges split files</text>` +
              `<text class="s-box-row" x="36" y="540">• SSDs: no moving head, so defrag is not needed</text>`;
    } else if (k === '4.3') {
      body += `<rect x="34" y="422" width="144" height="122" rx="6" fill="var(--role-storage)" stroke="var(--edge)"/>` +
              `<text class="s-lbl" x="106" y="448" text-anchor="middle">USB backup drive</text>` +
              `<text class="s-scr-mono" x="106" y="484" text-anchor="middle" fill="var(--ink)">Biology_Slides.pptx</text>` +
              `<text class="s-scr-xs" x="106" y="508" text-anchor="middle" fill="var(--muted)">Saved last week</text>` +
              `<rect x="260" y="422" width="144" height="122" rx="6" fill="${solved ? 'var(--ok-soft)' : 'none'}" stroke="${solved ? 'var(--ok)' : 'var(--bad)'}" stroke-dasharray="${solved ? 'none' : '4 3'}"/>` +
              `<text class="s-lbl" x="332" y="448" text-anchor="middle">Laptop SSD</text>` +
              `<text class="s-scr-mono" x="332" y="484" text-anchor="middle" fill="var(--ink)">${solved ? 'Biology_Slides.pptx ✓' : '(deleted)'}</text>`;
      body += flowPath('M180 484 L258 484', solved ? 'restores' : 'ready', [219, 464], !solved);
    } else {
      body += `<text class="s-lbl" x="36" y="426">CPU load right now</text>` +
              `<rect x="36" y="440" width="366" height="28" rx="5" fill="var(--sunken)" stroke="var(--edge)"/>` +
              `<rect x="36" y="440" width="${solved ? 84 : 352}" height="28" rx="5" fill="${solved ? 'var(--ok)' : 'var(--bad)'}"/>` +
              `<text class="s-row" x="36" y="502">${solved ? 'CPU load normal · cooling fan quiet' : 'One runaway app saturating the CPU · fan loud'}</text>` +
              `<text class="s-box-row" x="36" y="538">Microsoft does not support third-party registry cleaners.</text>`;
    }

    // Right half: All tools in this utility group
    body += `<rect x="438" y="356" width="402" height="222" rx="9" fill="var(--sheet)" stroke="var(--edge)" stroke-width="1.8"/>` +
            `<rect x="438" y="356" width="402" height="38" rx="8" fill="var(--role-process)"/>` +
            `<text class="s-box-t" x="452" y="380">Utility tools in this group</text>`;
    info.extras.forEach((ln, i) => {
      body += `<rect x="452" y="${410 + i * 52}" width="374" height="40" rx="6" fill="var(--sunken)" stroke="var(--line)"/>` +
              `<text class="s-row" x="466" y="${435 + i * 52}">${esc(ln)}</text>`;
    });
  }

  return (
    panel(0, 310, 857, 287) +
    `<text class="s-ph" x="16" y="333">${esc(heading)}</text>` +
    `<text class="s-hint" x="840" y="333" text-anchor="end">${esc(hint)}</text>` +
    body
  );
}

/** Render full 860x600 SVG content + mobile crops for steps 2.1, 2.3–2.7, 3.1, and 4.1–4.4. */
export function renderExtraSoftwareStep(st: ExtraState): { svg: string; cropBoxes: string[]; alt: string } {
  const A = drawPanelA(st);
  const ly = Math.min(Math.max(A.sy, 110), 178);
  const topLabel = st.s === '2.5' && st.secTab === 'perm' ? T.links.phone : T.links.screen;
  const botLabel = st.s === '3.1' ? T.links.compare : T.links.inside;
  const svg =
    A.g +
    drawPanelB(st) +
    drawPanelC(st) +
    `<path class="s-link" d="M${A.sx} ${A.sy} L416 ${ly}"/><circle class="s-link-dot" cx="416" cy="${ly}" r="4"/>` +
    `<text class="s-link-t" x="410" y="${ly - 7}" text-anchor="end">${esc(topLabel)}</text>` +
    `<path class="s-link" d="M${A.bx} 292 L${A.bx} 310"/><circle class="s-link-dot" cx="${A.bx}" cy="310" r="4"/>` +
    `<text class="s-link-t" x="${A.bx + 8}" y="305">${esc(botLabel)}</text>`;

  const cropBoxes =
    st.s === '2.4' || st.s === '2.5' || st.s === '2.7'
      ? ['0 0 404 296', '412 0 448 296', '0 306 860 294']
      : ['0 0 404 296', '412 0 448 296', '0 306 436 294', '424 306 436 294'];
  return { svg, cropBoxes, alt: T.steps[st.s].alt };
}
