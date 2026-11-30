// #/learn/software-types/<step>: Apps, platforms and licences (design/software-illustration-plan.md Part 2, Scenes 5–7;
// SPEC decision 21). Three linked 2D SVG views per step: the real-life situation, realistic generic screens, and
// structured comparison / architecture / interactive checklist below. Every word comes from src/content/learn-types.ts.
import {
  SOFTWARE_TYPES as T,
  SOFTWARE_TYPES_ORDER as ORDER,
  type AppKindId,
  type ChecklistTask,
  type LicenceId,
  type OsFocus,
  type SoftwareTypesStep,
} from '../content/learn-types.ts';
import { backTo, topicOf } from '../content/topics.ts';
import { href } from '../router.ts';
import { backLink, esc, topBar, wireTopBar, type View } from './common.ts';
import { ARROW_DEFS, COUNTER, crops, flowPath, frame, laptopSide, panel, person, shopCounter, wordsHtml } from './learn-kit.ts';

function wrapLines(text: string, maxChars: number): string[] {
  const words = text.split(' ');
  const out: string[] = [];
  let line = '';
  for (const w of words) {
    const next = line ? `${line} ${w}` : w;
    if (next.length > maxChars && line) {
      out.push(line);
      line = w;
    } else line = next;
  }
  if (line) out.push(line);
  return out;
}

export function learnSoftwareTypes(root: HTMLElement, first: SoftwareTypesStep): View {
  const S = {
    s: first,
    osFocus: 'both' as OsFocus,
    wifiOn: true,
    lic: 'shareware' as LicenceId,
    trialExpired: false,
    showCode: false,
    activeTask: 'word' as AppKindId,
    matched: new Set<AppKindId>(),
    wrongMsg: '',
  };

  const roundTasks = (step: '7.1' | '7.2') => T.checklist.tasks.filter((t) => t.round === step);
  const currentTask = (): ChecklistTask => {
    const step = S.s === '7.2' ? '7.2' : '7.1';
    const list = roundTasks(step);
    return list.find((t) => t.id === S.activeTask) ?? list[0]!;
  };

  /* ---------------------------------------------------------------- Panel A: 2D Scenario Room */
  const drawChair = (x: number, f: 1 | -1) => {
    const bx = f > 0 ? x - 26 : x + 20;
    const sx = f > 0 ? x - 26 : x - 18;
    return (
      `<rect x="${bx}" y="160" width="6" height="68" rx="2" fill="var(--sunken)" stroke="var(--edge)" stroke-width="1.6"/>` +
      `<rect x="${sx}" y="224" width="44" height="6" rx="2" fill="var(--sunken)" stroke="var(--edge)" stroke-width="1.6"/>` +
      `<path d="M${x} 230 L${x} 254 M${x - 14} 264 L${x + 14} 264 M${x} 254 L${x - 14} 264 M${x} 254 L${x + 14} 264" stroke="var(--edge)" stroke-width="2" fill="none"/>`
    );
  };

  const drawStudyTeam = (showRouter: boolean) => {
    let g = '';
    // Evening window
    g += `<rect x="132" y="44" width="114" height="68" rx="3" fill="var(--sky-night)" stroke="var(--edge)" stroke-width="1.8"/>` +
         `<line x1="189" y1="44" x2="189" y2="112" stroke="var(--edge)" stroke-width="1.6"/>` +
         `<circle cx="216" cy="66" r="8" fill="#F2E6B8"/><circle cx="220" cy="63" r="7" fill="var(--sky-night)"/>`;
    if (showRouter) {
      const rx = 316, ry = 76;
      g += `<line x1="296" y1="90" x2="378" y2="90" stroke="var(--edge)" stroke-width="2"/>` +
           `<rect x="${rx}" y="${ry}" width="42" height="12" rx="3" fill="var(--role-communicate)" stroke="var(--edge)" stroke-width="1.6"/>` +
           `<line x1="${rx + 8}" y1="${ry}" x2="${rx + 4}" y2="${ry - 18}" stroke="var(--edge)" stroke-width="2" stroke-linecap="round"/>` +
           `<line x1="${rx + 34}" y1="${ry}" x2="${rx + 38}" y2="${ry - 18}" stroke="var(--edge)" stroke-width="2" stroke-linecap="round"/>`;
      if (S.wifiOn) {
        g += `<path d="M${rx + 12} ${ry - 16} A 12 12 0 0 1 ${rx + 30} ${ry - 16}" fill="none" stroke="var(--ok)" stroke-width="2" stroke-linecap="round"/>` +
             `<path d="M${rx + 6} ${ry - 22} A 19 19 0 0 1 ${rx + 36} ${ry - 22}" fill="none" stroke="var(--ok)" stroke-width="1.8" stroke-linecap="round"/>` +
             `<text class="s-scr-mono" x="${rx + 21}" y="104" text-anchor="middle" fill="var(--ok)">${esc(T.formats.routerOn)}</text>`;
      } else {
        g += `<path d="M${rx + 13} ${ry - 24} L${rx + 29} ${ry - 8} M${rx + 29} ${ry - 24} L${rx + 13} ${ry - 8}" stroke="var(--bad)" stroke-width="2.6" stroke-linecap="round"/>` +
             `<text class="s-scr-mono" x="${rx + 21}" y="104" text-anchor="middle" fill="var(--bad)">${esc(T.formats.routerOff)}</text>`;
      }
    }
    // Chairs & table legs
    g += drawChair(52, 1) + drawChair(264, -1) + drawChair(352, -1);
    g += `<rect x="98" y="212" width="7" height="52" fill="var(--sunken)" stroke="var(--edge)" stroke-width="1.5"/>` +
         `<rect x="226" y="212" width="7" height="52" fill="var(--sunken)" stroke="var(--edge)" stroke-width="1.5"/>`;
    // Teammates
    g += person({ x: 52, y: 220, f: 1, pose: 'sitType', who: 'dara', name: T.names.dara, floor: 264 });
    g += person({ x: 264, y: 220, f: -1, pose: 'sitType', who: 'sora', name: T.names.sora, floor: 264 });
    g += person({ x: 352, y: 220, f: -1, pose: 'sitPhone', who: 'vannak', name: T.names.vannak, floor: 264, phone: true });
    // Study table top + two laptops
    g += `<rect x="92" y="206" width="146" height="8" rx="2" fill="var(--sunken)" stroke="var(--edge)" stroke-width="1.8"/>`;
    const lapDara = laptopSide([98, 204], -1);
    const lapSora = laptopSide([168, 204], 1);
    g += lapDara.svg + lapSora.svg;
    return { g, linkScreen: [376, 126] as [number, number], linkBottom: [165, 292] as [number, number] };
  };

  const drawDaraDesk = (mode: 'licence' | 'night' | 'morning') => {
    let g = '';
    const sky = mode === 'morning' ? '--sky-day' : '--sky-night';
    g += `<rect x="34" y="46" width="96" height="66" rx="3" fill="var(${sky})" stroke="var(--edge)" stroke-width="1.8"/>` +
         `<line x1="82" y1="46" x2="82" y2="112" stroke="var(--edge)" stroke-width="1.5"/>`;
    if (mode !== 'morning') {
      g += `<circle cx="106" cy="68" r="7.5" fill="#F2E6B8"/><circle cx="110" cy="65" r="6.5" fill="var(--sky-night)"/>`;
    }
    if (mode === 'licence') {
      // Wall calendar showing Day 1 vs Day 31
      const calFill = S.trialExpired ? 'var(--warn-soft)' : 'var(--sheet)';
      const calHdr = S.trialExpired ? 'var(--bad)' : 'var(--edge)';
      g += `<rect x="150" y="46" width="112" height="58" rx="5" fill="${calFill}" stroke="var(--edge)" stroke-width="1.8"/>` +
           `<rect x="150" y="46" width="112" height="16" rx="4" fill="${calHdr}"/>` +
           `<text class="s-scr-mono" x="206" y="58" text-anchor="middle" fill="#FFFFFF">CALENDAR</text>` +
           `<text class="s-lbl" x="206" y="84" text-anchor="middle">${esc(S.trialExpired ? 'Day 31' : T.licences.day1)}</text>` +
           `<text class="s-scr-xs" x="206" y="98" text-anchor="middle" fill="var(--muted)">${esc(S.trialExpired ? 'trial ended' : 'fresh install')}</text>`;
      // Small note plaque on right wall about code visibility
      const card = T.licences.items.find((l) => l.id === S.lic)!;
      const open = card.openCode;
      g += `<rect x="278" y="46" width="108" height="58" rx="5" fill="${open ? 'var(--ok-soft)' : 'var(--sunken)'}" stroke="var(--edge)" stroke-width="1.6"/>` +
           `<text class="s-scr-mono" x="332" y="64" text-anchor="middle" fill="var(--ink)">${esc(card.short)}</text>` +
           `<text class="s-scr-xs" x="332" y="80" text-anchor="middle" fill="var(--ink)">${esc(card.publicDomain ? T.licences.badgeNoCopy : T.licences.badgeCopy)}</text>` +
           `<text class="s-scr-xs" x="332" y="94" text-anchor="middle" fill="var(--muted)">${esc(open ? T.licences.badgeOpen : T.licences.badgeClosed)}</text>`;
    } else {
      // Clock showing deadline reminder
      g += `<rect x="158" y="48" width="122" height="44" rx="5" fill="var(--sheet)" stroke="var(--edge)" stroke-width="1.6"/>` +
           `<text class="s-scr-mono" x="219" y="66" text-anchor="middle" fill="var(--muted)">DUE MONDAY</text>` +
           `<text class="s-lbl" x="219" y="83" text-anchor="middle">${mode === 'morning' ? '7:00 AM' : '9:45 PM'}</text>`;
    }
    // Desk + chair + Dara
    g += `<rect x="166" y="212" width="8" height="52" fill="var(--sunken)" stroke="var(--edge)" stroke-width="1.6"/>` +
         `<rect x="342" y="212" width="8" height="52" fill="var(--sunken)" stroke="var(--edge)" stroke-width="1.6"/>`;
    g += drawChair(116, 1);
    g += person({ x: 116, y: 220, f: 1, pose: 'sitType', who: 'dara', name: T.names.dara, floor: 264 });
    g += `<rect x="158" y="206" width="198" height="8" rx="2" fill="var(--sunken)" stroke="var(--edge)" stroke-width="2"/>`;
    const lap = laptopSide([174, 204], -1);
    g += lap.svg;
    // Desk lamp
    g += `<path d="M312 206 L326 206 M319 206 L311 180 L325 166" stroke="var(--edge)" stroke-width="2.2" fill="none" stroke-linecap="round"/>` +
         `<path d="M315 170 L335 162 L339 174 Z" fill="var(--sunken)" stroke="var(--edge)" stroke-width="1.8"/>`;
    return { g, linkScreen: [lap.screen[0] + 18, lap.screen[1]] as [number, number], linkBottom: [204, 292] as [number, number] };
  };

  const drawPaperShop = () => {
    let g = shopCounter();
    g += person({ x: 296, y: 191, f: -1, pose: 'standType', who: 'clerk', name: T.names.clerk, floor: 268 });
    g += COUNTER;
    const pos = laptopSide([222, 178], 1);
    g += pos.svg;
    // Stack of printed paper on counter
    g += `<rect x="192" y="170" width="22" height="10" rx="1.5" fill="var(--sheet)" stroke="var(--edge)" stroke-width="1.4"/>` +
         `<line x1="194" y1="174" x2="212" y2="174" stroke="var(--muted)" stroke-width="1"/>`;
    g += person({ x: 112, y: 189, f: 1, pose: 'stand', who: 'dara', name: T.names.dara, floor: 268 });
    return { g, linkScreen: [pos.screen[0] + 18, pos.screen[1]] as [number, number], linkBottom: [204, 292] as [number, number] };
  };

  const panelA = () => {
    const d = T.steps[S.s];
    const floorY = S.s === '7.2' && currentTask().who === 'clerk' ? 268 : 264;
    let g = panel(0, 0, 400, 292) + `<text class="s-ph" x="16" y="24">${esc(d.where)}</text>`;
    g += `<clipPath id="st-pa"><rect x="2" y="32" width="396" height="258" rx="10"/></clipPath><g clip-path="url(#st-pa)">`;
    g += `<line x1="0" y1="${floorY}" x2="400" y2="${floorY}" stroke="var(--edge)" stroke-width="2"/>`;
    let res;
    if (S.s === '5.1') res = drawStudyTeam(false);
    else if (S.s === '5.2') res = drawStudyTeam(true);
    else if (S.s === '6.1') res = drawDaraDesk('licence');
    else {
      const task = currentTask();
      if (task.who === 'team') res = drawStudyTeam(false);
      else if (task.who === 'clerk') res = drawPaperShop();
      else res = drawDaraDesk(S.s === '7.2' ? 'morning' : 'night');
    }
    g += res.g + `</g>`;
    return { g, linkScreen: res.linkScreen, linkBottom: res.linkBottom };
  };

  /* ---------------------------------------------------------------- Panel B: Generic Realistic Screens */
  const winChrome = (x: number, y: number, w: number, h: number, title: string, body: string) =>
    `<g><rect x="${x}" y="${y}" width="${w}" height="${h}" rx="4" fill="#FFFFFF" stroke="#9AA4AE" stroke-width="1.2"/>` +
    `<rect x="${x}" y="${y}" width="${w}" height="17" rx="4" fill="#EEF1F4"/><rect x="${x}" y="${y + 13}" width="${w}" height="4" fill="#EEF1F4"/>` +
    `<text x="${x + 7}" y="${y + 12}" class="s-scr" fill="#2A3138">${esc(title)}</text>` +
    `<path d="M${x + w - 26} ${y + 8.5} h5 M${x + w - 16} ${y + 6} h5 v5 h-5 z M${x + w - 8} ${y + 6} l5 5 M${x + w - 3} ${y + 6} l-5 5" stroke="#5F6A75" stroke-width="1.1" fill="none"/>${body}</g>`;

  const panelB51 = () => {
    const o = T.os;
    const dDim = S.osFocus === 'mobile' ? ' opacity=".42"' : '';
    const mDim = S.osFocus === 'desktop' ? ' opacity=".42"' : '';
    const dRing = S.osFocus === 'desktop' ? ' stroke="var(--marker-strong)" stroke-width="3"' : ' stroke="var(--edge)" stroke-width="1.8"';
    const mRing = S.osFocus === 'mobile' ? ' stroke="var(--marker-strong)" stroke-width="3"' : ' stroke="var(--edge)" stroke-width="1.8"';

    // Desktop OS wide screen (left side of Panel B)
    let g = `<g${dDim}><rect x="430" y="42" width="246" height="196" rx="8" fill="#1A1A1A"${dRing}/>` +
            `<rect x="439" y="51" width="228" height="178" fill="#3D6B8A"/>` +
            winChrome(447, 59, 146, 118, o.desktopScreen.win1,
              `<rect x="456" y="84" width="128" height="84" fill="#FBFBFB" stroke="#DDE3E8"/>` +
              `<rect x="466" y="94" width="76" height="7" rx="2" fill="#7C8794"/>` +
              `<rect x="466" y="108" width="106" height="4" rx="1.5" fill="#C4CBD2"/>` +
              `<rect x="466" y="118" width="92" height="4" rx="1.5" fill="#C4CBD2"/>` +
              `<rect x="466" y="132" width="44" height="26" rx="2" fill="#A9C5EB"/>`) +
            winChrome(522, 108, 138, 96, o.desktopScreen.win2,
              `<rect x="532" y="132" width="118" height="12" rx="2" fill="#EEF3F8"/>` +
              `<text x="537" y="141" class="s-scr-xs" fill="#2A3138">Lab_Report.docx</text>` +
              `<text x="537" y="157" class="s-scr-xs" fill="#505B66">Results.xlsx</text>` +
              `<text x="537" y="172" class="s-scr-xs" fill="#505B66">Biology_Talk.pptx</text>`) +
            // Taskbar & pointer
            `<rect x="439" y="213" width="228" height="16" fill="#E8ECF0"/>` +
            `<circle cx="450" cy="221" r="4.5" fill="#5A6670"/>` +
            `<rect x="462" y="216" width="12" height="10" rx="2" fill="#B8C1CA"/>` +
            `<rect x="479" y="216" width="12" height="10" rx="2" fill="#B8C1CA"/>` +
            `<path d="M510 156 L510 170 L514 166 L518 171 L520 170 L516 165 L521 165 Z" fill="#1E1B17" stroke="#FFFFFF" stroke-width="1"/>` +
            `<text class="s-lbl" x="553" y="258" text-anchor="middle">${esc(o.desktopScreen.caption)}</text></g>`;

    // Mobile OS upright screen (right side of Panel B)
    g += `<g${mDim}><rect x="700" y="38" width="136" height="204" rx="16" fill="#1A1A1A"${mRing}/>` +
         `<rect x="708" y="48" width="120" height="184" rx="8" fill="#E8EEF3"/>` +
         // Top status bar
         `<rect x="708" y="48" width="120" height="16" rx="6" fill="#2D3640"/>` +
         `<text x="716" y="59" class="s-scr-mono" fill="#FFFFFF">7:30</text>` +
         `<rect x="802" y="53" width="16" height="6" rx="1.5" fill="#97D27E"/>` +
         // App header dimmed behind permission sheet
         `<text x="768" y="82" text-anchor="middle" class="s-scr-b" fill="#505B66">${esc(o.mobileScreen.title)}</text>` +
         // Permission dialog
         `<rect x="716" y="96" width="104" height="96" rx="8" fill="#FFFFFF" stroke="#8C96A0" stroke-width="1.4"/>` +
         `<text x="768" y="118" text-anchor="middle" class="s-scr-b" fill="#1D2329">${esc(o.mobileScreen.ask)}</text>` +
         `<text x="768" y="133" text-anchor="middle" class="s-scr-b" fill="#1D2329">${esc(o.mobileScreen.ask2)}</text>` +
         `<rect x="723" y="144" width="90" height="19" rx="4" fill="#E4F1D6" stroke="#3C8A47" stroke-width="1.3"/>` +
         `<text x="768" y="157" text-anchor="middle" class="s-scr-xb" fill="#1E1B17">${esc(o.mobileScreen.deny)}</text>` +
         `<rect x="723" y="167" width="90" height="19" rx="4" fill="#EEF1F4" stroke="#B6C0C9" stroke-width="1"/>` +
         `<text x="768" y="180" text-anchor="middle" class="s-scr-xs" fill="#3D4650">${esc(o.mobileScreen.allow)}</text>` +
         // Home indicator
         `<rect x="748" y="224" width="40" height="3.5" rx="2" fill="#7D8894"/>` +
         `<text class="s-lbl" x="768" y="258" text-anchor="middle">${esc(o.mobileScreen.caption)}</text></g>`;
    return g;
  };

  const panelB52 = () => {
    const pos: [number, number][] = [[432, 40], [642, 40], [432, 164], [642, 164]];
    let g = '';
    T.formats.cards.forEach((c, i) => {
      const [x, y] = pos[i]!;
      const w = 198, h = 112;
      const alive = S.wifiOn || c.worksOffline;
      const bg = alive ? '#FFFFFF' : '#FBF2EE';
      const bd = alive ? '#23703F' : '#B3261E';
      const status = S.wifiOn ? c.onOk : c.offText;
      const badgeFill = alive ? '#DCEFD8' : '#F7D7D2';
      g += `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="8" fill="${bg}" stroke="${bd}" stroke-width="2"/>` +
           `<rect x="${x}" y="${y}" width="${w}" height="24" rx="7" fill="#EEF1F4"/>` +
           `<text class="s-scr-b" x="${x + 10}" y="${y + 16}" fill="#1D2329">${esc(c.title)}</text>` +
           `<text class="s-scr-xs" x="${x + w - 8}" y="${y + 16}" text-anchor="end" fill="#525D68">${esc(c.who)}</text>`;
      if (alive) {
        g += `<rect x="${x + 12}" y="${y + 34}" width="72" height="28" rx="3" fill="${c.worksOffline ? '#E4F1D6' : '#DCEAF8'}" stroke="#B4C0CC" stroke-width="1"/>` +
             `<rect x="${x + 92}" y="${y + 36}" width="92" height="6" rx="2" fill="#8A95A2"/>` +
             `<rect x="${x + 92}" y="${y + 47}" width="74" height="5" rx="2" fill="#C4CCD4"/>` +
             `<rect x="${x + 92}" y="${y + 56}" width="60" height="5" rx="2" fill="#C4CCD4"/>`;
      } else {
        g += `<circle cx="${x + 30}" cy="${y + 48}" r="11" fill="#F7D7D2" stroke="#B3261E" stroke-width="1.6"/>` +
             `<path d="M${x + 25} ${y + 43} L${x + 35} ${y + 53} M${x + 35} ${y + 43} L${x + 25} ${y + 53}" stroke="#B3261E" stroke-width="2" stroke-linecap="round"/>` +
             `<text class="s-scr-b" x="${x + 49}" y="${y + 46}" fill="#8F1D18">Offline</text>` +
             `<text class="s-scr-xs" x="${x + 49}" y="${y + 60}" fill="#5F3431">Cannot load web app</text>`;
      }
      g += `<rect x="${x + 10}" y="${y + 76}" width="${w - 20}" height="24" rx="5" fill="${badgeFill}" stroke="${bd}" stroke-width="1.2"/>` +
           `<text class="s-scr-xb" x="${x + w / 2}" y="${y + 92}" text-anchor="middle" fill="#1E1B17">${esc(status)}</text>`;
    });
    return g;
  };

  const panelB61 = () => {
    const item = T.licences.items.find((l) => l.id === S.lic)!;
    const X = 434, Y = 38, W = 406, H = 240;
    let body = '';
    if (S.showCode) {
      // Dark source-code viewer
      body = `<rect x="${X + 10}" y="${Y + 10}" width="${W - 20}" height="${H - 20}" fill="#171B20"/>` +
             `<rect x="${X + 10}" y="${Y + 10}" width="${W - 20}" height="24" fill="#232A32"/>` +
             `<text class="s-scr-mono" x="${X + 20}" y="${Y + 26}" fill="#E6ECF2">${esc(item.name)} · ${esc(item.openCode ? 'Source code viewer' : 'Compiled binary only')}</text>`;
      item.screenCode.forEach((line, idx) => {
        const isDiff = line.startsWith('+ ');
        const isComment = line.startsWith('/*');
        const fill = isDiff ? '#97D27E' : isComment ? '#92B8E6' : item.openCode ? '#E9EEF3' : '#F2B866';
        if (isDiff) {
          body += `<rect x="${X + 16}" y="${Y + 52 + idx * 28 - 14}" width="${W - 32}" height="22" rx="3" fill="#233726"/>`;
        }
        body += `<text class="s-mono12" x="${X + 22}" y="${Y + 52 + idx * 28}" fill="${fill}">${esc(line)}</text>`;
      });
      body += `<rect x="${X + 20}" y="${Y + H - 56}" width="${W - 40}" height="32" rx="5" fill="${item.openCode ? '#1E3524' : '#3A2A1A'}" stroke="${item.openCode ? '#7CD69A' : '#F2B866'}" stroke-width="1.2"/>` +
              `<text class="s-scr-b" x="${X + W / 2}" y="${Y + H - 36}" text-anchor="middle" fill="#FFFFFF">${esc(item.openCode ? (item.publicDomain ? 'Public domain: no copyright, no licence needed' : 'Open source: copyrighted, code published under licence') : 'Closed source: source code is kept private by its maker')}</text>`;
    } else {
      const locked = S.trialExpired && item.expiresTrial;
      const lines = S.trialExpired ? item.screenTrialExpired : item.screenNormal;
      body = `<rect x="${X + 10}" y="${Y + 10}" width="${W - 20}" height="${H - 20}" fill="#F6F8FA"/>` +
             `<rect x="${X + 10}" y="${Y + 10}" width="${W - 20}" height="24" fill="#E3E8EE"/>` +
             `<text class="s-scr-b" x="${X + 20}" y="${Y + 26}" fill="#1D2329">${esc(item.screenTitle)}</text>` +
             `<text class="s-scr-mono" x="${X + W - 20}" y="${Y + 26}" text-anchor="end" fill="${locked ? '#B3261E' : '#23703F'}">${esc(S.trialExpired ? 'DAY 31' : 'DAY 1')}</text>`;
      // Generic video-editor preview + timeline bar
      body += `<rect x="${X + 22}" y="${Y + 44}" width="142" height="78" rx="4" fill="${locked ? '#42474D' : '#2B3E52'}"/>` +
              `<path d="M${X + 86} ${Y + 72} l16 11 l-16 11 z" fill="${locked ? '#8D959E' : '#EED98F'}"/>` +
              `<rect x="${X + 22}" y="${Y + 130}" width="${W - 44}" height="18" rx="3" fill="#DDE3EA"/>` +
              `<rect x="${X + 26}" y="${Y + 134}" width="110" height="10" rx="2" fill="${locked ? '#A9B2BC' : '#5B8FD6'}"/>` +
              `<rect x="${X + 142}" y="${Y + 134}" width="84" height="10" rx="2" fill="${locked ? '#A9B2BC' : '#7CB368'}"/>`;
      // Right-hand info / lock box
      const boxFill = locked ? '#FDEAE6' : '#FFFFFF';
      const boxStroke = locked ? '#B3261E' : '#AEB8C2';
      body += `<rect x="${X + 174}" y="${Y + 44}" width="210" height="78" rx="5" fill="${boxFill}" stroke="${boxStroke}" stroke-width="1.6"/>`;
      lines.slice(0, 3).forEach((ln, idx) => {
        body += `<text class="${idx === 0 ? 's-scr-b' : 's-scr-xs'}" x="${X + 184}" y="${Y + 64 + idx * 20}" fill="${locked && idx === 0 ? '#B3261E' : '#1D2329'}">${esc(ln)}</text>`;
      });
      // Bottom examples bar
      body += `<rect x="${X + 22}" y="${Y + 158}" width="${W - 44}" height="60" rx="5" fill="#FFFFFF" stroke="#C8D0D8" stroke-width="1.2"/>` +
              `<text class="s-scr-xb" x="${X + 32}" y="${Y + 176}" fill="#2A3138">Real examples:</text>`;
      wrapLines(item.examples, 46).slice(0, 2).forEach((ln, idx) => {
        body += `<text class="s-scr-s" x="${X + 32}" y="${Y + 195 + idx * 16}" fill="#3D4650">${esc(ln)}</text>`;
      });
    }
    return `<rect x="${X}" y="${Y}" width="${W}" height="${H}" rx="10" fill="#1A1A1A" stroke="var(--edge)" stroke-width="2"/>${body}`;
  };

  const panelB7 = () => {
    const task = currentTask();
    const isMatched = S.matched.has(task.id);
    const X = 434, Y = 38, W = 406, H = 240;
    let body = `<rect x="${X + 10}" y="${Y + 10}" width="${W - 20}" height="${H - 20}" fill="#FFFFFF"/>` +
               `<rect x="${X + 10}" y="${Y + 10}" width="${W - 20}" height="24" fill="#E6ECF2"/>` +
               `<text class="s-scr-b" x="${X + 20}" y="${Y + 26}" fill="#1D2329">${esc(isMatched ? task.screenTitle : 'Pick the kind of software for this task')}</text>`;

    if (!isMatched) {
      // Prompt screen waiting for match
      body += `<rect x="${X + 28}" y="${Y + 56}" width="${W - 56}" height="128" rx="8" fill="#F5F7FA" stroke="#BAC4CE" stroke-width="1.5" stroke-dasharray="5 4"/>` +
              `<text class="s-scr-mono" x="${X + W / 2}" y="${Y + 84}" text-anchor="middle" fill="#5C6670">TASK ON DARA'S CHECKLIST</text>`;
      wrapLines(task.task, 34).forEach((ln, idx) => {
        body += `<text class="s-scr-h" x="${X + W / 2}" y="${Y + 114 + idx * 22}" text-anchor="middle" fill="#1D2329">${esc(ln)}</text>`;
      });
      body += `<text class="s-scr-s" x="${X + W / 2}" y="${Y + 166}" text-anchor="middle" fill="#525D68">Choose one of the five software kinds on the right.</text>` +
              `<text class="s-scr-xs" x="${X + W / 2}" y="${Y + 210}" text-anchor="middle" fill="#6B7480">The matching app screen appears here once picked.</text>`;
    } else {
      // Draw a bespoke miniature generic UI for each of the 10 application types!
      const bx = X + 22, by = Y + 42, bw = W - 44;
      if (task.id === 'word') {
        body += `<rect x="${bx}" y="${by}" width="${bw}" height="18" rx="3" fill="#EEF1F4"/>` +
                `<text class="s-scr-mono" x="${bx + 10}" y="${by + 13}" fill="#2A3138">B   I   U   Heading   Align</text>` +
                `<rect x="${bx + 36}" y="${by + 24}" width="${bw - 72}" height="114" fill="#FBFBFB" stroke="#CFD6DD"/>` +
                `<text class="s-scr-b" x="${bx + 48}" y="${by + 44}" fill="#1D2329">Biology Lab Report</text>` +
                `<rect x="${bx + 48}" y="${by + 54}" width="210" height="5" rx="2" fill="#B5BFC9"/>` +
                `<rect x="${bx + 48}" y="${by + 65}" width="194" height="5" rx="2" fill="#B5BFC9"/>` +
                `<rect x="${bx + 48}" y="${by + 76}" width="204" height="5" rx="2" fill="#B5BFC9"/>` +
                `<rect x="${bx + 48}" y="${by + 92}" width="160" height="5" rx="2" fill="#B5BFC9"/>` +
                `<rect x="${bx + 48}" y="${by + 103}" width="186" height="5" rx="2" fill="#B5BFC9"/>`;
      } else if (task.id === 'spreadsheet') {
        body += `<rect x="${bx}" y="${by}" width="${bw}" height="18" rx="3" fill="#EEF1F4"/>` +
                `<text class="s-scr-mono" x="${bx + 10}" y="${by + 13}" fill="#23703F">fx  =AVERAGE(B2:B5)</text>`;
        const cols = ['Trial', 'Plant A', 'Plant B', 'Avg'];
        for (let r = 0; r < 5; r++) {
          for (let c = 0; c < 4; c++) {
            const cx = bx + c * 62, cy = by + 24 + r * 20;
            body += `<rect x="${cx}" y="${cy}" width="62" height="20" fill="${r === 0 ? '#EEF1F4' : '#FFFFFF'}" stroke="#CFD6DD" stroke-width="0.9"/>`;
            if (r === 0) body += `<text class="s-scr-xb" x="${cx + 6}" y="${cy + 14}" fill="#2A3138">${cols[c]}</text>`;
            else if (c === 0) body += `<text class="s-scr-xs" x="${cx + 6}" y="${cy + 14}" fill="#4A5560">Day ${r}</text>`;
            else body += `<text class="s-scr-mono" x="${cx + 8}" y="${cy + 14}" fill="#1D2329">${(10 + r * 2 + c).toFixed(1)}</text>`;
          }
        }
        // Small bar chart beside grid
        body += `<rect x="${bx + 260}" y="${by + 24}" width="102" height="100" rx="4" fill="#F8FAFC" stroke="#CFD6DD"/>` +
                `<rect x="${bx + 274}" y="${by + 84}" width="16" height="32" fill="#5B8FD6"/>` +
                `<rect x="${bx + 298}" y="${by + 68}" width="16" height="48" fill="#5B8FD6"/>` +
                `<rect x="${bx + 322}" y="${by + 52}" width="16" height="64" fill="#7CB368"/>`;
      } else if (task.id === 'presentation') {
        body += `<rect x="${bx}" y="${by}" width="78" height="134" rx="4" fill="#EEF1F4" stroke="#CFD6DD"/>`;
        for (let i = 0; i < 3; i++) {
          body += `<rect x="${bx + 8}" y="${by + 10 + i * 40}" width="62" height="32" rx="3" fill="#FFFFFF" stroke="${i === 0 ? '#3C8A47' : '#B8C2CC'}" stroke-width="${i === 0 ? 2 : 1}"/>` +
                  `<text class="s-scr-mono" x="${bx + 14}" y="${by + 28 + i * 40}" fill="#505B66">Slide ${i + 1}</text>`;
        }
        body += `<rect x="${bx + 88}" y="${by}" width="${bw - 88}" height="134" rx="4" fill="#FBFBFB" stroke="#B8C2CC"/>` +
                `<text class="s-scr-h" x="${bx + 104}" y="${by + 34}" fill="#1D2329">Light &amp; Plant Growth</text>` +
                `<rect x="${bx + 104}" y="${by + 48}" width="110" height="6" rx="2" fill="#9AA5B1"/>` +
                `<rect x="${bx + 104}" y="${by + 62}" width="96" height="6" rx="2" fill="#C4CCD4"/>` +
                `<rect x="${bx + 234}" y="${by + 46}" width="108" height="70" rx="4" fill="#DCEFD8" stroke="#3C8A47"/>` +
                `<text class="s-scr-xs" x="${bx + 288}" y="${by + 84}" text-anchor="middle" fill="#1E1B17">Result chart</text>`;
      } else if (task.id === 'database') {
        body += `<rect x="${bx}" y="${by}" width="${bw}" height="22" rx="4" fill="#EEF3F8" stroke="#9AA5B1"/>` +
                `<text class="s-scr-mono" x="${bx + 10}" y="${by + 15}" fill="#1D2329">Search catalogue: "plant biology"</text>`;
        const rows = [['ID', 'Book title', 'Shelf', 'Status'], ['B-104', 'Plant Biology', '580 A', 'On shelf'], ['B-219', 'Cell & Leaf Lab', '571 C', 'Borrowed'], ['B-312', 'Photosynthesis', '581 P', 'On shelf']];
        rows.forEach((r, idx) => {
          const ry = by + 28 + idx * 26;
          body += `<rect x="${bx}" y="${ry}" width="${bw}" height="24" fill="${idx === 0 ? '#EEF1F4' : idx === 1 ? '#E4F1D6' : '#FFFFFF'}" stroke="#D3D9DF"/>` +
                  `<text class="s-scr-mono" x="${bx + 8}" y="${ry + 16}" fill="#2A3138">${r[0]}</text>` +
                  `<text class="s-scr-xs" x="${bx + 68}" y="${ry + 16}" fill="#1D2329">${r[1]}</text>` +
                  `<text class="s-scr-mono" x="${bx + 218}" y="${ry + 16}" fill="#505B66">${r[2]}</text>` +
                  `<text class="s-scr-xb" x="${bx + 286}" y="${ry + 16}" fill="${r[3] === 'On shelf' ? '#23703F' : '#8F4E05'}">${r[3]}</text>`;
        });
      } else if (task.id === 'notes') {
        body += `<rect x="${bx}" y="${by}" width="${bw}" height="134" rx="5" fill="#FFFEF8" stroke="#D2C8A8"/>` +
                `<text class="s-scr-b" x="${bx + 14}" y="${by + 22}" fill="#1D2329">Project notes &amp; sketches</text>` +
                `<text class="s-scr-xs" x="${bx + 14}" y="${by + 42}" fill="#3D4650">• Check soil moisture at 7:00</text>` +
                `<text class="s-scr-xs" x="${bx + 14}" y="${by + 58}" fill="#3D4650">• Add leaf close-up photo</text>` +
                `<rect x="${bx + 14}" y="${by + 72}" width="144" height="50" rx="4" fill="#EEF5E3" stroke="#7CB368"/>` +
                `<path d="M${bx + 44} ${by + 114} Q ${bx + 76} ${by + 74} ${bx + 128} ${by + 106}" fill="none" stroke="#2B6A35" stroke-width="2.4"/>` +
                `<text class="s-scr-xs" x="${bx + 86}" y="${by + 116}" text-anchor="middle" fill="#2B6A35">hand sketch</text>` +
                `<rect x="${bx + 180}" y="${by + 30}" width="166" height="92" rx="4" fill="#DCEAF8" stroke="#7C9AC0"/>` +
                `<text class="s-scr-b" x="${bx + 263}" y="${by + 80}" text-anchor="middle" fill="#2A3138">Clipped lab photo</text>`;
      } else if (task.id === 'calendar') {
        body += `<rect x="${bx}" y="${by}" width="218" height="134" rx="4" fill="#FFFFFF" stroke="#CFD6DD"/>` +
                `<rect x="${bx}" y="${by}" width="218" height="22" rx="4" fill="#EEF1F4"/>` +
                `<text class="s-scr-b" x="${bx + 10}" y="${by + 15}" fill="#1D2329">Monday schedule</text>` +
                `<rect x="${bx + 10}" y="${by + 32}" width="198" height="36" rx="4" fill="#E4F1D6" stroke="#3C8A47" stroke-width="1.4"/>` +
                `<text class="s-scr-mono" x="${bx + 18}" y="${by + 47}" fill="#23703F">07:00 AM · Reminder</text>` +
                `<text class="s-scr-xs" x="${bx + 18}" y="${by + 61}" fill="#1D2329">Pack slides &amp; print handouts</text>` +
                `<rect x="${bx + 10}" y="${by + 76}" width="198" height="34" rx="4" fill="#EEF3F8" stroke="#9AA5B1"/>` +
                `<text class="s-scr-mono" x="${bx + 18}" y="${by + 91}" fill="#2A3138">08:00 AM · Science class</text>` +
                `<text class="s-scr-xs" x="${bx + 18}" y="${by + 105}" fill="#505B66">Group presentation due</text>` +
                // Contacts sidebar
                `<rect x="${bx + 228}" y="${by}" width="134" height="134" rx="4" fill="#F8FAFC" stroke="#CFD6DD"/>` +
                `<text class="s-scr-b" x="${bx + 238}" y="${by + 20}" fill="#1D2329">Contacts</text>` +
                `<text class="s-scr-xb" x="${bx + 238}" y="${by + 48}" fill="#2A3138">Sora</text>` +
                `<text class="s-scr-xs" x="${bx + 238}" y="${by + 62}" fill="#525D68">Phone · Email</text>` +
                `<text class="s-scr-xb" x="${bx + 238}" y="${by + 92}" fill="#2A3138">Vannak</text>` +
                `<text class="s-scr-xs" x="${bx + 238}" y="${by + 106}" fill="#525D68">Phone · Email</text>`;
      } else if (task.id === 'project') {
        const cols: [string, string, string][] = [
          ['To do', 'Print handouts', 'Dara · 7 AM'],
          ['Doing', 'Trim video clip', 'Vannak · Sun'],
          ['Done', 'Check averages', 'Sora · ✓'],
        ];
        cols.forEach(([h, t, sub], i) => {
          const cx = bx + i * 123;
          body += `<rect x="${cx}" y="${by}" width="115" height="134" rx="5" fill="#F2F5F8" stroke="#CFD6DD"/>` +
                  `<text class="s-scr-b" x="${cx + 10}" y="${by + 19}" fill="#1D2329">${h}</text>` +
                  `<rect x="${cx + 8}" y="${by + 28}" width="99" height="58" rx="4" fill="#FFFFFF" stroke="${i === 2 ? '#3C8A47' : '#B4C0CC'}" stroke-width="1.3"/>` +
                  `<text class="s-scr-xb" x="${cx + 14}" y="${by + 48}" fill="#1D2329">${t}</text>` +
                  `<text class="s-scr-xs" x="${cx + 14}" y="${by + 66}" fill="#525D68">${sub}</text>`;
        });
      } else if (task.id === 'suite') {
        const apps: [string, string, string][] = [
          ['Word processor', '.docx / .odt', '#A9C5EB'],
          ['Spreadsheet', '.xlsx / .ods', '#B8DA9B'],
          ['Presentation', '.pptx / .odp', '#EED98F'],
        ];
        body += `<rect x="${bx}" y="${by}" width="${bw}" height="24" rx="4" fill="#E4F1D6" stroke="#3C8A47"/>` +
                `<text class="s-scr-b" x="${bx + bw / 2}" y="${by + 16}" text-anchor="middle" fill="#1E1B17">One installer · shared menus &amp; compatible files</text>`;
        apps.forEach(([a, ext, col], i) => {
          const ax = bx + i * 123;
          body += `<rect x="${ax}" y="${by + 34}" width="115" height="98" rx="6" fill="#FFFFFF" stroke="#B4C0CC" stroke-width="1.4"/>` +
                  `<rect x="${ax + 14}" y="${by + 46}" width="87" height="32" rx="4" fill="${col}" stroke="#1E1B17" stroke-width="1.2"/>` +
                  `<text class="s-scr-xb" x="${ax + 57}" y="${by + 98}" text-anchor="middle" fill="#1D2329">${a}</text>` +
                  `<text class="s-scr-mono" x="${ax + 57}" y="${by + 114}" text-anchor="middle" fill="#525D68">${ext}</text>`;
        });
      } else if (task.id === 'finance') {
        body += `<rect x="${bx + 96}" y="${by}" width="170" height="134" rx="10" fill="#F8FAFC" stroke="#1E1B17" stroke-width="2"/>` +
                `<text class="s-scr-b" x="${bx + 181}" y="${by + 20}" text-anchor="middle" fill="#1D2329">My project budget</text>` +
                `<text class="s-scr-xs" x="${bx + 110}" y="${by + 44}" fill="#2A3138">Printing handouts</text>` +
                `<text class="s-scr-xs" x="${bx + 110}" y="${by + 64}" fill="#2A3138">Colour paper pack</text>` +
                `<text class="s-scr-xs" x="${bx + 110}" y="${by + 84}" fill="#2A3138">Folder clips</text>` +
                `<rect x="${bx + 110}" y="${by + 98}" width="142" height="10" rx="4" fill="#DFE4EA"/>` +
                `<rect x="${bx + 110}" y="${by + 98}" width="84" height="10" rx="4" fill="#7CB368"/>` +
                `<text class="s-scr-xs" x="${bx + 181}" y="${by + 123}" text-anchor="middle" fill="#23703F">Personal spending on track</text>`;
      } else {
        // accounting
        body += `<rect x="${bx}" y="${by}" width="${bw}" height="134" rx="5" fill="#FFFFFF" stroke="#B4C0CC"/>` +
                `<rect x="${bx}" y="${by}" width="${bw}" height="24" rx="4" fill="#EEF1F4"/>` +
                `<text class="s-scr-b" x="${bx + 12}" y="${by + 16}" fill="#1D2329">Paper Shop · Sales Ledger &amp; Invoices</text>` +
                `<text class="s-scr-mono" x="${bx + 12}" y="${by + 48}" fill="#23703F">Invoice #1042  ·  Printing &amp; paper  ·  Paid</text>` +
                `<line x1="${bx + 12}" y1="${by + 58}" x2="${bx + bw - 12}" y2="${by + 58}" stroke="#DCE2E8"/>` +
                `<text class="s-scr-xs" x="${bx + 12}" y="${by + 76}" fill="#3D4650">Revenue ledger: updated automatically</text>` +
                `<text class="s-scr-xs" x="${bx + 12}" y="${by + 94}" fill="#3D4650">Paper stock count: updated automatically</text>` +
                `<text class="s-scr-xs" x="${bx + 12}" y="${by + 112}" fill="#3D4650">Tax report: ready for monthly filing</text>`;
      }
      // Matched banner at bottom of screen
      body += `<rect x="${X + 22}" y="${Y + 190}" width="${W - 44}" height="30" rx="5" fill="#E4F1D6" stroke="#3C8A47" stroke-width="1.3"/>` +
              `<text class="s-scr-b" x="${X + W / 2}" y="${Y + 209}" text-anchor="middle" fill="#1E1B17">✓ ${esc(task.kindName)} — Examples: ${esc(task.examples)}</text>`;
    }
    return `<rect x="${X}" y="${Y}" width="${W}" height="${H}" rx="10" fill="#1A1A1A" stroke="var(--edge)" stroke-width="2"/>${body}`;
  };

  const panelB = () => {
    const heading =
      S.s === '5.1' ? T.panels.s51Screens
        : S.s === '5.2' ? T.panels.s52Screens
          : S.s === '6.1' ? T.panels.s61Screen
            : T.panels.s7Screen;
    const inner =
      S.s === '5.1' ? panelB51()
        : S.s === '5.2' ? panelB52()
          : S.s === '6.1' ? panelB61()
            : panelB7();
    return panel(416, 0, 441, 292) + `<text class="s-ph" x="432" y="24">${esc(heading)}</text>${inner}`;
  };

  /* ---------------------------------------------------------------- Panel C: Bottom Comparison / Architecture / Interactive Cards */
  const panelC51 = () => {
    const drawCol = (x: number, box: typeof T.os.desktopBox, active: boolean, dim: boolean, roleVar: string) => {
      const stroke = active ? 'var(--marker-strong)' : 'var(--edge)';
      const sw = active ? 2.6 : 1.8;
      let g = `<g${dim ? ' opacity=".45"' : ''}><rect x="${x}" y="352" width="402" height="228" rx="10" fill="var(--sheet)" stroke="${stroke}" stroke-width="${sw}"/>` +
              `<rect x="${x}" y="352" width="402" height="48" rx="9" fill="var(${roleVar})"/>` +
              `<line x1="${x}" y1="400" x2="${x + 402}" y2="400" stroke="var(--edge)" stroke-width="1.5"/>` +
              `<text class="s-box-t" x="${x + 14}" y="373">${esc(box.title)}</text>` +
              `<text class="s-box-s" x="${x + 14}" y="391">${esc(box.sub)}</text>`;
      box.rows.forEach((r, i) => {
        g += `<circle cx="${x + 18}" cy="${424 + i * 38}" r="4" fill="var(--edge)"/>` +
             `<text class="s-row" x="${x + 30}" y="${429 + i * 38}">${esc(r)}</text>`;
      });
      return g + `</g>`;
    };
    return (
      panel(0, 310, 857, 287) +
      `<text class="s-ph" x="16" y="333">${esc(T.panels.s51Bottom)}</text><text class="s-hint" x="348" y="333">${esc(T.panels.s51Hint)}</text>` +
      drawCol(18, T.os.desktopBox, S.osFocus === 'desktop', S.osFocus === 'mobile', '--role-process') +
      drawCol(438, T.os.mobileBox, S.osFocus === 'mobile', S.osFocus === 'desktop', '--role-communicate')
    );
  };

  const panelC52 = () => {
    const b = T.formats.boxes;
    const drawBox = (x: number, y: number, w: number, h: number, title: string, sub: string, hdr: string, rows: string[], dim = false) => {
      let g = `<g${dim ? ' opacity=".6"' : ''}><rect x="${x}" y="${y}" width="${w}" height="${h}" rx="9" fill="var(--sheet)" stroke="var(--edge)" stroke-width="1.8"/>` +
              `<rect x="${x}" y="${y}" width="${w}" height="44" rx="8" fill="${hdr}"/>` +
              `<line x1="${x}" y1="${y + 44}" x2="${x + w}" y2="${y + 44}" stroke="var(--edge)" stroke-width="1.4"/>` +
              `<text class="s-box-t" x="${x + 12}" y="${y + 20}">${esc(title)}</text>` +
              `<text class="s-box-s" x="${x + 12}" y="${y + 36}">${esc(sub)}</text>`;
      rows.forEach((r, i) => {
        g += `<rect x="${x + 10}" y="${y + 56 + i * 50}" width="${w - 20}" height="40" rx="5" fill="var(--sunken)" stroke="var(--line)" stroke-width="1"/>`;
        wrapLines(r, 31).slice(0, 2).forEach((ln, li) => {
          g += `<text class="s-box-row" x="${x + 18}" y="${y + 73 + i * 50 + li * 14}">${esc(ln)}</text>`;
        });
      });
      return g + `</g>`;
    };
    const wfHdr = S.wifiOn ? 'var(--role-communicate)' : 'var(--bad-soft)';
    let g = panel(0, 310, 857, 287) +
            `<text class="s-ph" x="16" y="333">${esc(T.panels.s52Bottom)}</text><text class="s-hint" x="424" y="333">${esc(T.panels.s52Hint)}</text>`;
    g += drawBox(18, 350, 260, 228, b.local[0]!, b.local[1]!, 'var(--role-storage)', b.localRows, false);
    // Middle Wi-Fi router box
    g += `<rect x="344" y="402" width="168" height="118" rx="9" fill="var(--sheet)" stroke="${S.wifiOn ? 'var(--edge)' : 'var(--bad)'}" stroke-width="2"/>` +
         `<rect x="344" y="402" width="168" height="42" rx="8" fill="${wfHdr}"/>` +
         `<line x1="344" y1="444" x2="512" y2="444" stroke="var(--edge)" stroke-width="1.4"/>` +
         `<text class="s-box-t" x="356" y="421">${esc(b.wifi[0]!)}</text>` +
         `<text class="s-box-s" x="356" y="437">${esc(b.wifi[1]!)}</text>` +
         `<text class="s-lbl" x="428" y="478" text-anchor="middle" fill="${S.wifiOn ? 'var(--ok)' : 'var(--bad)'}">${esc(S.wifiOn ? 'Connected to internet' : 'Switched OFF')}</text>` +
         `<text class="s-scr-xs" x="428" y="498" text-anchor="middle" fill="var(--muted)">${esc(S.wifiOn ? 'Browser apps reach server' : 'Web apps cannot connect')}</text>`;
    g += drawBox(578, 350, 260, 228, b.server[0]!, b.server[1]!, 'var(--role-process)', b.serverRows, !S.wifiOn);

    // Flow arrows
    if (S.wifiOn) {
      g += flowPath('M280 460 L342 460', T.formats.flows.live, [311, 440], false);
      g += flowPath('M514 460 L576 460', T.formats.flows.live, [545, 440], false);
    } else {
      g += flowPath('M280 460 L340 460', T.formats.flows.blocked, [311, 440], true);
      g += flowPath('M516 460 L576 460', T.formats.flows.blocked, [545, 440], true);
    }
    return g;
  };

  const panelC61 = () => {
    let g = panel(0, 310, 857, 287) +
            `<text class="s-ph" x="16" y="333">${esc(T.panels.s61Bottom)}</text><text class="s-hint" x="840" y="333" text-anchor="end">${esc(T.panels.s61Hint)}</text>`;
    T.licences.items.forEach((item, i) => {
      const x = 16 + i * 167, y = 348, w = 158, h = 234;
      const sel = item.id === S.lic;
      const locked = S.trialExpired && item.expiresTrial;
      const hdrFill = sel ? 'var(--marker)' : 'var(--sunken)';
      const border = sel ? 'var(--marker-strong)' : locked ? 'var(--bad)' : 'var(--edge)';
      const sw = sel ? 2.6 : 1.6;
      const costText = locked ? T.licences.badgeLocked : item.id === 'commercial' ? T.licences.badgePaid : item.id === 'shareware' ? 'Free trial' : T.licences.badgeFree;
      const costBg = locked ? 'var(--bad-soft)' : item.id === 'commercial' ? 'var(--warn-soft)' : 'var(--ok-soft)';
      const codeBg = item.openCode ? 'var(--ok-soft)' : 'var(--sunken)';
      const copyBg = item.publicDomain ? 'var(--ok-soft)' : 'var(--sunken)';
      g += `<g class="s-hit" data-lic="${item.id}">` +
           `<rect class="s-hit-box" x="${x}" y="${y}" width="${w}" height="${h}" rx="9" fill="var(--sheet)" stroke="${border}" stroke-width="${sw}"/>` +
           `<rect x="${x}" y="${y}" width="${w}" height="32" rx="8" fill="${hdrFill}"/>` +
           `<line x1="${x}" y1="${y + 32}" x2="${x + w}" y2="${y + 32}" stroke="var(--edge)" stroke-width="1.3"/>` +
           `<text class="s-lbl" x="${x + w / 2}" y="${y + 21}" text-anchor="middle" fill="${sel ? 'var(--marker-ink)' : 'var(--ink)'}">${esc(item.name)}</text>` +
           `<text class="s-scr-xb" x="${x + w / 2}" y="${y + 52}" text-anchor="middle" fill="var(--ink)">${esc(item.rule)}</text>` +
           // 3 live status pills
           `<rect x="${x + 10}" y="${y + 64}" width="${w - 20}" height="24" rx="5" fill="${costBg}" stroke="${locked ? 'var(--bad)' : 'var(--line)'}" stroke-width="1.2"/>` +
           `<text class="s-scr-mono" x="${x + w / 2}" y="${y + 80}" text-anchor="middle" fill="var(--ink)">${esc(costText)}</text>` +
           `<rect x="${x + 10}" y="${y + 94}" width="${w - 20}" height="24" rx="5" fill="${copyBg}" stroke="var(--line)" stroke-width="1.2"/>` +
           `<text class="s-scr-mono" x="${x + w / 2}" y="${y + 110}" text-anchor="middle" fill="var(--ink)">${esc(item.publicDomain ? T.licences.badgeNoCopy : T.licences.badgeCopy)}</text>` +
           `<rect x="${x + 10}" y="${y + 124}" width="${w - 20}" height="24" rx="5" fill="${codeBg}" stroke="${S.showCode && item.openCode ? 'var(--ok)' : 'var(--line)'}" stroke-width="${S.showCode ? 1.8 : 1.2}"/>` +
           `<text class="s-scr-mono" x="${x + w / 2}" y="${y + 140}" text-anchor="middle" fill="var(--ink)">${esc(item.openCode ? T.licences.badgeOpen : T.licences.badgeClosed)}</text>`;
      // Short examples at bottom of card
      const shortEx = item.id === 'commercial' ? 'Premiere Pro, MS 365'
        : item.id === 'shareware' ? 'Paid video-editor trials'
          : item.id === 'freeware' ? 'DaVinci (free), Chrome'
            : item.id === 'open-source' ? 'Shotcut, VLC, Blender'
              : 'SQLite (no video editor)';
      wrapLines(shortEx, 19).slice(0, 2).forEach((ln, li) => {
        g += `<text class="s-scr-xs" x="${x + w / 2}" y="${y + 174 + li * 15}" text-anchor="middle" fill="var(--muted)">${esc(ln)}</text>`;
      });
      g += `<text class="s-scr-mono" x="${x + w / 2}" y="${y + 220}" text-anchor="middle" fill="${sel ? 'var(--marker-text)' : 'var(--muted)'}">${sel ? 'Inspecting now' : 'Click to inspect'}</text></g>`;
    });
    return g;
  };

  const panelC7 = () => {
    const step = S.s === '7.2' ? '7.2' : '7.1';
    const list = roundTasks(step);
    const done = list.filter((t) => S.matched.has(t.id)).length;
    let g = panel(0, 310, 857, 287) +
            `<text class="s-ph" x="16" y="333">${esc(T.panels.s7Bottom)}</text>` +
            `<text class="s-hint" x="304" y="333">${esc(T.panels.s7Hint)}</text>` +
            `<text class="s-pct" x="840" y="333" text-anchor="end">${esc(T.checklist.progress(done, list.length))}</text>`;
    list.forEach((task, i) => {
      const y = 346 + i * 47;
      const isAct = task.id === S.activeTask;
      const isDone = S.matched.has(task.id);
      const fill = isAct ? 'var(--marker-soft)' : 'var(--sheet)';
      const stroke = isAct ? 'var(--marker-strong)' : isDone ? 'var(--ok)' : 'var(--line)';
      const sw = isAct ? 2.4 : 1.4;
      const num = step === '7.1' ? i + 1 : i + 6;
      g += `<g class="s-hit" data-task="${task.id}">` +
           `<rect class="s-hit-box" x="18" y="${y}" width="821" height="41" rx="8" fill="${fill}" stroke="${stroke}" stroke-width="${sw}"/>` +
           `<rect x="30" y="${y + 9}" width="23" height="23" rx="5" fill="${isDone ? 'var(--ok)' : 'var(--sheet)'}" stroke="${isDone ? 'var(--ok)' : 'var(--edge)'}" stroke-width="1.6"/>` +
           `<text class="s-scr-mono" x="41.5" y="${y + 25}" text-anchor="middle" fill="${isDone ? '#FFFFFF' : 'var(--ink)'}">${isDone ? '✓' : String(num)}</text>` +
           `<text class="s-row" x="64" y="${y + 25}">${esc(task.task)}</text>`;
      if (isDone) {
        g += `<rect x="520" y="${y + 6}" width="308" height="29" rx="6" fill="var(--ok-soft)" stroke="var(--ok)" stroke-width="1.2"/>` +
             `<text class="s-scr-b" x="674" y="${y + 25}" text-anchor="middle" fill="var(--ink)">${esc(task.kindName)} · ${esc(task.examples)}</text>`;
      } else {
        g += `<rect x="646" y="${y + 6}" width="182" height="29" rx="6" fill="var(--sheet)" stroke="${isAct ? 'var(--marker-strong)' : 'var(--muted)'}" stroke-width="1.3" stroke-dasharray="4 3"/>` +
             `<text class="s-scr-mono" x="737" y="${y + 25}" text-anchor="middle" fill="${isAct ? 'var(--marker-text)' : 'var(--muted)'}">${isAct ? 'Pick kind on right' : 'Click to select'}</text>`;
      }
      g += `</g>`;
    });
    return g;
  };

  const panelC = () => {
    if (S.s === '5.1') return panelC51();
    if (S.s === '5.2') return panelC52();
    if (S.s === '6.1') return panelC61();
    return panelC7();
  };

  /* ---------------------------------------------------------------- Page shell & render */
  const home = topicOf((c) => c.kind === 'learn' && c.page === 'software-types');
  const backHref = home ? href({ view: 'shelf', topic: home.topic.id }) : '#/';
  const backLabel = home ? backTo(home.topic) : 'Back to Home';
  root.innerHTML = `${topBar(`<h1 class="title">${esc(T.title)}</h1>`, backLink(backHref, backLabel), false, home ? home.topic.name : 'Software')}${frame({ ribbonLabel: 'Scenes', note: T.note })}`;
  wireTopBar(root);
  const $ = <E extends HTMLElement = HTMLElement>(id: string) => root.querySelector<E>(`#${id}`)!;

  const render = (focusTitle = false) => {
    const d = T.steps[S.s];
    const A = panelA();
    const [sx, sy] = A.linkScreen;
    const [bx] = A.linkBottom;
    const ly = Math.min(Math.max(sy, 110), 180);
    const linkTopLabel = S.s === '5.1' || S.s === '5.2' ? T.links.screens : T.links.screen;
    const linkBotLabel = S.s === '5.1' || S.s === '5.2' ? T.links.compare : S.s === '6.1' ? T.links.detail : T.links.checklist;

    const svg =
      A.g +
      panelB() +
      panelC() +
      `<path class="s-link" d="M${sx} ${sy} L416 ${ly}"/><circle class="s-link-dot" cx="416" cy="${ly}" r="4"/>` +
      `<text class="s-link-t" x="410" y="${ly - 7}" text-anchor="end">${esc(linkTopLabel)}</text>` +
      `<path class="s-link" d="M${bx} 292 L${bx} 310"/><circle class="s-link-dot" cx="${bx}" cy="310" r="4"/>` +
      `<text class="s-link-t" x="${bx + 8}" y="305">${esc(linkBotLabel)}</text>`;

    const alt = S.s === '5.2' && !S.wifiOn ? T.formats.altOff : d.alt;
    $('pic').innerHTML = `<title id="pic-title">${esc(alt)}</title>${ARROW_DEFS}<g id="s-art">${svg}</g>`;
    $('crops').innerHTML = crops(
      S.s === '6.1'
        ? ['0 0 404 296', '412 0 448 296', '0 306 860 294']
        : ['0 0 404 296', '412 0 448 296', '0 306 436 294', '424 306 436 294'],
    );

    const scene = T.scenes.find((sc) => sc.steps.includes(S.s))!;
    $('ribbon').innerHTML = T.scenes
      .map(
        (sc) =>
          `<li><button type="button" data-go="${sc.steps[0]}"${sc === scene ? ' aria-current="step"' : ''}>${sc.n} · ${esc(sc.name)}</button></li>`,
      )
      .join('');

    $('count').textContent = `Scene ${scene.n} · step ${scene.steps.indexOf(S.s) + 1} of ${scene.steps.length}`;
    $('title').textContent = d.title;
    $('what').textContent = d.what;
    $('example').hidden = true;
    $('hook').hidden = true;

    let controls = '';
    let readout = '';
    let warn = false;
    let ok = false;

    if (S.s === '5.1') {
      controls = T.os.controls
        .map(
          (c) =>
            `<button class="btn btn--pick" type="button" data-os="${c.id}" aria-pressed="${S.osFocus === c.id}">${esc(c.label)}</button>`,
        )
        .join('');
      readout = T.os.readout[S.osFocus];
      $('words').innerHTML = wordsHtml(d.words);
    } else if (S.s === '5.2') {
      controls = `<button class="btn" type="button" id="c-wifi" aria-pressed="${!S.wifiOn}">${esc(S.wifiOn ? T.formats.wifiOff : T.formats.wifiOn)}</button>`;
      readout = S.wifiOn ? T.formats.readoutOn : T.formats.readoutOff;
      warn = !S.wifiOn;
      $('words').innerHTML = wordsHtml(d.words);
    } else if (S.s === '6.1') {
      const item = T.licences.items.find((l) => l.id === S.lic)!;
      controls =
        `<div class="lr-lic-grid">${T.licences.items
          .map(
            (l) =>
              `<button class="btn btn--pick" type="button" data-lic="${l.id}" aria-pressed="${S.lic === l.id}">${esc(l.short)}</button>`,
          )
          .join('')}</div>` +
        `<button class="btn" type="button" id="c-trial" aria-pressed="${S.trialExpired}">${esc(S.trialExpired ? T.licences.trialOff : T.licences.trialOn)}</button>` +
        `<button class="btn btn--pick" type="button" id="c-code" aria-pressed="${S.showCode}">${esc(S.showCode ? T.licences.codeOff : T.licences.codeOn)}</button>`;
      if (S.trialExpired && item.expiresTrial) {
        readout = `${item.name}: ${T.licences.readoutTrial}`;
        warn = true;
      } else if (S.showCode) {
        readout = `${item.name}: ${T.licences.readoutCode}`;
        ok = item.openCode;
      } else {
        readout = `${item.name} — ${item.whatYouMayDo} Examples: ${item.examples}`;
      }
      $('words').innerHTML = '';
    } else {
      const step = S.s === '7.2' ? '7.2' : '7.1';
      const list = roundTasks(step);
      const task = currentTask();
      const done = list.filter((t) => S.matched.has(t.id)).length;
      const num = step === '7.1' ? list.indexOf(task) + 1 : list.indexOf(task) + 6;
      $('hook').hidden = false;
      $('hook').innerHTML = `<b>Task ${num}: ${esc(task.task)}</b>${esc(T.checklist.pickPrompt)}`;
      const nextUnmatched = list.find((t) => !S.matched.has(t.id) && t.id !== task.id);
      const utilLabel = S.matched.has(task.id) && nextUnmatched
        ? 'Next task'
        : done === list.length
          ? T.checklist.reset
          : T.checklist.showAll;
      controls =
        `<div class="lr-match-grid">${list
          .map(
            (t) =>
              `<button class="btn btn--pick" type="button" data-pick="${t.id}" data-matched="${S.matched.has(t.id) ? '1' : '0'}">${S.matched.has(t.id) ? '✓ ' : ''}${esc(t.shortKind)}</button>`,
          )
          .join('')}` +
        `<button class="btn btn--ghost" type="button" id="c-round-util">${esc(utilLabel)}</button></div>`;
      if (S.wrongMsg) {
        readout = S.wrongMsg;
        warn = true;
      } else if (S.matched.has(task.id)) {
        readout = task.whyRight;
        ok = true;
      } else if (done === list.length) {
        readout = T.checklist.allDone;
        ok = true;
      } else {
        readout = `${T.checklist.progress(done, list.length)}. Pick a kind of software above, or click any row on the checklist.`;
      }
      $('words').innerHTML = '';
    }

    $('controls').innerHTML = controls;
    $('readout').textContent = readout;
    $('readout').dataset.warn = warn ? '1' : '0';
    $('readout').dataset.ok = ok ? '1' : '0';
    $('dots').innerHTML = ORDER.map(
      (k) => `<button type="button" data-go="${k}"${k === S.s ? ' aria-current="step"' : ''} aria-label="Step ${k}">${k}</button>`,
    ).join('');
    $<HTMLButtonElement>('back').disabled = ORDER.indexOf(S.s) === 0;
    $<HTMLButtonElement>('next').disabled = ORDER.indexOf(S.s) === ORDER.length - 1;
    if (focusTitle) $('title').focus();
  };

  const go = (k: string | undefined) => {
    const step = ORDER.find((x) => x === k);
    if (!step || step === S.s) return;
    S.s = step;
    S.wrongMsg = '';
    if (step === '7.1') S.activeTask = 'word';
    if (step === '7.2') S.activeTask = 'calendar';
    history.replaceState(null, '', href({ view: 'learn', page: 'software-types', step }));
    render(true);
  };

  const onClick = (e: Event) => {
    const target = e.target as HTMLElement;
    const hitLic = target.closest<SVGElement>('[data-lic]');
    if (hitLic && hitLic.tagName.toLowerCase() === 'g' && root.contains(hitLic)) {
      S.lic = hitLic.dataset.lic as LicenceId;
      render();
      return;
    }
    const hitTask = target.closest<SVGElement>('[data-task]');
    if (hitTask && root.contains(hitTask)) {
      S.activeTask = hitTask.dataset.task as AppKindId;
      S.wrongMsg = '';
      render();
      return;
    }
    const b = target.closest<HTMLButtonElement>('button');
    if (!b || !root.contains(b)) return;
    const i = ORDER.indexOf(S.s);
    if (b.dataset.go) go(b.dataset.go);
    else if (b.id === 'back') go(ORDER[i - 1]);
    else if (b.id === 'next') go(ORDER[i + 1]);
    else if (b.dataset.os) {
      S.osFocus = b.dataset.os as OsFocus;
      render();
      root.querySelector<HTMLButtonElement>(`[data-os="${S.osFocus}"]`)?.focus();
    } else if (b.id === 'c-wifi') {
      S.wifiOn = !S.wifiOn;
      render();
      $('c-wifi').focus();
    } else if (b.dataset.lic) {
      S.lic = b.dataset.lic as LicenceId;
      render();
      root.querySelector<HTMLButtonElement>(`.lr-controls [data-lic="${S.lic}"]`)?.focus();
    } else if (b.id === 'c-trial') {
      S.trialExpired = !S.trialExpired;
      if (S.trialExpired) S.lic = 'shareware';
      render();
      $('c-trial').focus();
    } else if (b.id === 'c-code') {
      S.showCode = !S.showCode;
      if (S.showCode && S.lic === 'commercial') S.lic = 'open-source';
      render();
      $('c-code').focus();
    } else if (b.dataset.pick) {
      const picked = b.dataset.pick as AppKindId;
      const task = currentTask();
      if (picked === task.id) {
        S.matched.add(task.id);
        S.wrongMsg = '';
        render();
        root.querySelector<HTMLButtonElement>(`[data-pick="${picked}"]`)?.focus();
      } else {
        const pickedInfo = T.checklist.tasks.find((t) => t.id === picked)!;
        S.wrongMsg = `Not ${pickedInfo.kindName}: ${pickedInfo.whyOther}`;
        render();
        root.querySelector<HTMLButtonElement>(`[data-pick="${picked}"]`)?.focus();
      }
    } else if (b.id === 'c-round-util') {
      const step = S.s === '7.2' ? '7.2' : '7.1';
      const list = roundTasks(step);
      const task = currentTask();
      const nextUnmatched = list.find((t) => !S.matched.has(t.id) && t.id !== task.id);
      const allDone = list.every((t) => S.matched.has(t.id));
      if (S.matched.has(task.id) && nextUnmatched) {
        S.activeTask = nextUnmatched.id;
      } else if (allDone) {
        list.forEach((t) => S.matched.delete(t.id));
        S.activeTask = list[0]!.id;
      } else {
        list.forEach((t) => S.matched.add(t.id));
      }
      S.wrongMsg = '';
      render();
      $('c-round-util').focus();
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
  return {
    dispose: () => {
      root.removeEventListener('click', onClick);
      document.removeEventListener('keydown', onKey);
    },
  };
}
