// Addresses (in the hash, so the static site works from any folder, GitHub Pages included):
//   #/                      the home page (devices and topics)
//   #/devices               the home page focused on devices
//   #/d/<device>[/<part>]   a device in 3D, a part selected; ?photo for photo view, ?in=<assembly> for depth 2,
//                           ?from=<source> for context-aware Back navigation (SPEC decision 24)
//   #/compare[/<part>]      the two phones side by side
//   #/x/<part>              one part up close (?from=d:<device> remembers which device opened it)
//   #/show/<device>[/<part>] the projector view
//   #/j/<journey>/<step>    one journey, at a step (1 is the first)
//   #/n/<scene>[?l=a,b]     one network scene, with the layers a,b turned on (devices is always on)
//   #/cloud/<lab>           cloud 3D lab (services | deployment)
//   #/lab/<lab>             interactive 3D lab (io-station | io-display | storage-drives | storage-enterprise)
//   #/learn/software/<step> how software runs a computer (2D scenes; steps 1.1, 1.2, 1.3, 2.2); #/lab/sw-os comes here
//   #/learn/software-types/<step> apps, platforms, licences and 10 kinds of application (2D Scenes 5–7); #/lab/sw-apps comes here
//   #/learn/install/<step>  install an operating system, step 1 to 12
//   #/t/<topic>             the home page with one topic open (#/networks, #/journeys, #/cloud-tab and #/undersea still work)
//   #/credits               photos, sizes and licences
export type Route =
  | { view: 'shelf'; section?: 'devices' }
  | { view: 'device'; device: string; part: string | null; photo: boolean; in?: string | null; from?: string }
  | { view: 'compare'; part: string | null; from?: string }
  | { view: 'closeup'; part: string; from?: string }
  | { view: 'show'; device: string; part: string | null }
  | { view: 'journey'; journey: string; step: number }
  | { view: 'scene'; scene: string; layers: string[] }
  | { view: 'cloud'; lab: 'services' | 'deployment' }
  | { view: 'lab'; lab: import('./content/labs.ts').LabId; application?: string }
  | { view: 'learn'; page: 'software' | 'software-types' | 'install'; step: string }
  | { view: 'shelf'; topic: string }
  | { view: 'credits' };

const SOFTWARE_STEPS = [
  '1.1', '1.2', '1.3',
  '2.1', '2.2', '2.3', '2.4', '2.5', '2.6', '2.7',
  '3.1',
  '4.1', '4.2', '4.3', '4.4',
];
const SOFTWARE_TYPES_STEPS = ['5.1', '5.2', '6.1', '7.1', '7.2'];
/** Old addresses of the home page's tabs, now topics. */
const TOPIC_ALIAS: Record<string, string> = { networks: 'networks', journeys: 'input-output', 'cloud-tab': 'cloud', undersea: 'undersea' };

export function parse(hash: string): Route {
  const [path = '', query = ''] = hash.replace(/^#/, '').split('?');
  const seg = path.split('/').filter(Boolean).map((s) => decodeURIComponent(s));
  const q = new URLSearchParams(query), photo = q.has('photo'), inside = q.get('in'), from = q.get('from') || undefined;
  if (seg[0] === 'd' && seg[1]) {
    const out: Extract<Route, { view: 'device' }> = { view: 'device', device: seg[1], part: seg[2] ?? null, photo };
    if (inside) out.in = inside;
    if (from) out.from = from;
    return out;
  }
  if (seg[0] === 'compare') {
    const out: Extract<Route, { view: 'compare' }> = { view: 'compare', part: seg[1] ?? null };
    if (from) out.from = from;
    return out;
  }
  if (seg[0] === 'x' && seg[1]) {
    const out: Extract<Route, { view: 'closeup' }> = { view: 'closeup', part: seg[1] };
    if (from) out.from = from;
    return out;
  }
  if (seg[0] === 'show' && seg[1]) return { view: 'show', device: seg[1], part: seg[2] ?? null };
  if (seg[0] === 'j' && seg[1]) return { view: 'journey', journey: seg[1], step: Math.max(1, Number(seg[2]) || 1) };
  if (seg[0] === 'n' && seg[1]) return { view: 'scene', scene: seg[1], layers: (q.get('l') ?? '').split(',').filter(Boolean) };
  if (seg[0] === 'cloud') return { view: 'cloud', lab: seg[1] === 'deployment' ? 'deployment' : 'services' };
  if (
    seg[0] === 'lab' &&
    (seg[1] === 'io-station' ||
      seg[1] === 'io-display' ||
      seg[1] === 'storage-drives' ||
      seg[1] === 'storage-enterprise')
  ) {
    return { view: 'lab', lab: seg[1] };
  }
  if (seg[0] === 'lab' && seg[1] === 'contactless') return { view: 'lab', lab: 'contactless', ...(q.has('case') ? { application: q.get('case')! } : {}) };
  if (seg[0] === 'lab' && seg[1] === 'sw-os') return { view: 'learn', page: 'software', step: '1.1' };   // the old 3D software board
  if (seg[0] === 'lab' && seg[1] === 'sw-apps') return { view: 'learn', page: 'software-types', step: '5.1' };   // replaced by 2D Scenes 5–7
  if (seg[0] === 'learn' && seg[1] === 'software') return { view: 'learn', page: 'software', step: SOFTWARE_STEPS.includes(seg[2] ?? '') ? seg[2]! : '1.1' };
  if (seg[0] === 'learn' && seg[1] === 'software-types') return { view: 'learn', page: 'software-types', step: SOFTWARE_TYPES_STEPS.includes(seg[2] ?? '') ? seg[2]! : '5.1' };
  if (seg[0] === 'learn' && seg[1] === 'install') { const n = Number(seg[2]); return { view: 'learn', page: 'install', step: String(n >= 1 && n <= 12 ? Math.floor(n) : 1) }; }
  if (seg[0] === 'devices') return { view: 'shelf', section: 'devices' };
  if (seg[0] === 't' && seg[1]) return { view: 'shelf', topic: seg[1] };
  if (seg[0] && TOPIC_ALIAS[seg[0]]) return { view: 'shelf', topic: TOPIC_ALIAS[seg[0]]! };
  if (seg[0] === 'credits') return { view: 'credits' };
  return { view: 'shelf' };
}

export function href(r: Route): string {
  const e = encodeURIComponent;
  switch (r.view) {
    case 'shelf': return 'topic' in r ? `#/t/${e(r.topic)}` : r.section === 'devices' ? '#/devices' : '#/';
    case 'device': {
      const q = [r.photo ? 'photo' : '', r.in ? `in=${e(r.in)}` : '', r.from ? `from=${e(r.from)}` : ''].filter(Boolean).join('&');
      return `#/d/${e(r.device)}${r.part ? `/${e(r.part)}` : ''}${q ? `?${q}` : ''}`;
    }
    case 'compare': return `#/compare${r.part ? `/${e(r.part)}` : ''}${r.from ? `?from=${e(r.from)}` : ''}`;
    case 'closeup': return `#/x/${e(r.part)}${r.from ? `?from=${e(r.from)}` : ''}`;
    case 'show': return `#/show/${e(r.device)}${r.part ? `/${e(r.part)}` : ''}`;
    case 'journey': return `#/j/${e(r.journey)}/${r.step}`;
    case 'scene': return `#/n/${e(r.scene)}${r.layers.length ? `?l=${r.layers.map(e).join(',')}` : ''}`;
    case 'cloud': return `#/cloud/${r.lab}`;
    case 'lab': return `#/lab/${r.lab}` + (r.lab === 'contactless' && r.application ? '?case=' + e(r.application) : '');
    case 'learn': return `#/learn/${r.page}/${r.step}`;
    case 'credits': return '#/credits';
  }
}
