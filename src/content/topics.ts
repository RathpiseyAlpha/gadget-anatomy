// The home page's topics (SPEC decisions 22 & 24): everything that is not a device, grouped by what it teaches, in the
// order a beginner meets it. A topic named after a part's job (input and output, storage, networks) takes that job's
// colour; Software and Cloud are not jobs, so they stay neutral. Each topic holds at most eight cards, so its cards fit
// two rows.
import { JOURNEYS } from './journeys.ts';
import { SCENES } from './scenes.ts';
import type { Role } from './types.ts';
import { href } from '../router.ts';

export type TopicCard =
  | { kind: 'journey'; id: string }
  | { kind: 'scene'; id: string }
  | { kind: 'learn'; page: 'software' | 'software-types' | 'install'; title: string; summary: string; count: string }
  | { kind: 'lab'; lab: import('./labs.ts').LabId; title: string; summary: string }
  | { kind: 'cloud'; lab: 'services' | 'deployment'; title: string; summary: string };

export interface Topic { id: string; name: string; role: Role | null; intro: string; cards: TopicCard[] }

/** What each kind of card is, in the words on the card. */
export const KIND_NAME: Record<TopicCard['kind'], string> = {
  journey: 'Journey', scene: 'Network map', learn: 'Step by step', lab: '3D lab', cloud: '3D lab',
};

export const TOPICS: Topic[] = [
  {
    id: 'input-output', name: 'Input and output', role: 'input',
    intro: 'How things get into a computer and come back out: keys, screens, pixels and scanners.',
    cards: [
      { kind: 'journey', id: 'press-a-key' },
      { kind: 'lab', lab: 'io-station', title: 'The 4 steps of computing', summary: 'Follow the four steps every computer repeats, then sort real devices by what they do.' },
      { kind: 'lab', lab: 'io-display', title: 'Pixels and scanners', summary: 'Zoom from a 4 × 4 grid of pixels to a 4K screen, and see how scanners read marks, letters and QR codes.' },
      { kind: 'journey', id: 'pay-with-qr' },
      { kind: 'journey', id: 'borrow-a-book' },
      { kind: 'lab', lab: 'contactless', title: 'NFC and RFID in use', summary: 'Follow a pass, badge or tag through six real-world reader interactions.' },
    ],
  },
  {
    id: 'storage', name: 'Memory and storage', role: 'storage',
    intro: 'Where a computer keeps things: RAM that forgets when the power goes off, and drives that remember.',
    cards: [
      { kind: 'lab', lab: 'storage-drives', title: 'RAM, hard disks and SSDs', summary: 'Switch the power off: RAM forgets, storage remembers. Then look inside a hard disk and an SSD.' },
      { kind: 'journey', id: 'save-a-photo' },
      { kind: 'lab', lab: 'storage-enterprise', title: 'Keeping company files safe', summary: 'Several drives working as one, storage shared over a network, tape, and cards with a chip.' },
    ],
  },
  {
    id: 'software', name: 'Software', role: null,
    intro: 'What makes the hardware do anything: the operating system, the apps, and how they get onto a laptop.',
    cards: [
      { kind: 'learn', page: 'software', title: 'How software runs a computer', summary: 'From a blank laptop to seven OS jobs, GUI vs command line, and four utility problems.', count: '15 steps' },
      { kind: 'learn', page: 'install', title: 'Install an operating system', summary: 'From downloading Windows to the desktop: a USB stick made with Rufus, the boot menu, Setup.', count: '12 steps' },
      { kind: 'learn', page: 'software-types', title: 'Apps, platforms and licences', summary: 'Desktop and mobile systems, four ways to get an app, five licences, and ten kinds of application.', count: '5 steps' },
    ],
  },
  {
    id: 'networks', name: 'Networks', role: 'communicate',
    intro: 'How devices talk to each other: from earbuds to a home, a school lab and the whole internet.',
    cards: [
      { kind: 'scene', id: 'pan' }, { kind: 'scene', id: 'home' }, { kind: 'scene', id: 'school-lab' },
      { kind: 'scene', id: 'campuses' }, { kind: 'scene', id: 'internet' },
      { kind: 'journey', id: 'open-a-website' }, { kind: 'journey', id: 'packet-trip' }, { kind: 'journey', id: 'tap-to-pay' },
    ],
  },
  {
    id: 'undersea', name: 'Under the sea', role: 'communicate',
    intro: 'The cables on the sea floor that carry the internet from one country to the next.',
    cards: [{ kind: 'scene', id: 'undersea' }, { kind: 'journey', id: 'cross-the-ocean' }, { kind: 'journey', id: 'repair-a-cable' }],
  },
  {
    id: 'cloud', name: 'Cloud', role: null,
    intro: 'Computers you rent over the internet, and who looks after which part.',
    cards: [
      { kind: 'cloud', lab: 'services', title: 'Who looks after what', summary: 'Three ways to rent a computer in a data centre, from the bare machine to a finished app.' },
      { kind: 'cloud', lab: 'deployment', title: 'Your own, rented, or both', summary: 'A private server room, a public cloud and a mix. Cut the internet and see what still works.' },
    ],
  },
];

/** The first visit, in order: one device, one journey, how software runs it, the internet. */
export const START_HERE = [
  { label: 'Take apart a phone', to: { device: 'iphone' } },
  { label: 'Press a key', to: { journey: 'press-a-key' } },
  { label: 'How software runs', to: { learn: 'software' } },
  { label: 'Open a website', to: { journey: 'open-a-website' } },
] as const;

export const HOME = {
  title: 'Open it up.',
  lede: 'Take apart the devices you use every day, then follow what they do, out to the internet and back.',
  start: 'New here? Start with these',
  devices: 'Take a device apart',
  compare: 'Compare two phones',
  topics: 'Explore a topic',
  menu: 'Topics',
};

/** Canonical link and display title for any topic card. */
export function cardMeta(c: TopicCard): { href: string; title: string; summary: string; count: string } | null {
  if (c.kind === 'journey') {
    const j = JOURNEYS.find((x) => x.id === c.id);
    return j ? { href: href({ view: 'journey', journey: j.id, step: 1 }), title: j.title, summary: j.summary, count: `${j.steps.length} steps` } : null;
  }
  if (c.kind === 'scene') {
    const s = SCENES.find((x) => x.id === c.id);
    return s ? { href: href({ view: 'scene', scene: s.id, layers: [] }), title: s.title, summary: s.summary, count: `${s.layers.length} layers` } : null;
  }
  if (c.kind === 'learn') {
    const first = c.page === 'software' ? '1.1' : c.page === 'software-types' ? '5.1' : '1';
    return { href: href({ view: 'learn', page: c.page, step: first }), title: c.title, summary: c.summary, count: c.count };
  }
  if (c.kind === 'lab') return { href: href({ view: 'lab', lab: c.lab }), title: c.title, summary: c.summary, count: '' };
  return { href: href({ view: 'cloud', lab: c.lab }), title: c.title, summary: c.summary, count: '' };
}

/** The topic a lesson belongs to, so its page can lead back there, carry its title, and step in order (SPEC decision 24). */
export function topicOf(match: (c: TopicCard) => boolean): {
  topic: Topic;
  card: TopicCard;
  index: number;
  total: number;
  prev: { title: string; href: string } | null;
  next: { title: string; href: string } | null;
} | null {
  for (const topic of TOPICS) {
    const idx = topic.cards.findIndex(match);
    if (idx >= 0) {
      const prevC = idx > 0 ? cardMeta(topic.cards[idx - 1]!) : null;
      const nextC = idx + 1 < topic.cards.length ? cardMeta(topic.cards[idx + 1]!) : null;
      return {
        topic,
        card: topic.cards[idx]!,
        index: idx + 1,
        total: topic.cards.length,
        prev: prevC ? { title: prevC.title, href: prevC.href } : null,
        next: nextC ? { title: nextC.title, href: nextC.href } : null,
      };
    }
  }
  return null;
}
export const backTo = (t: Topic) => `Back to ${t.name}`;
