import { existsSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { DEVICES } from './devices.ts';
import { ALL_PARTS, PARTS } from './parts.ts';
import { PHOTOS } from './photos.ts';
import { ROLES } from './roles.ts';
import { INSTALL, INSTALL_STEPS, SOFTWARE, SOFTWARE_ORDER } from './learn.ts';
import { SOFTWARE_TYPES, SOFTWARE_TYPES_ORDER } from './learn-types.ts';
import { HOME, TOPICS, cardMeta, topicOf } from './topics.ts';
import { JOURNEYS } from './journeys.ts';
import { SCENES } from './scenes.ts';
import * as CLOUD from './cloud.ts';
import * as LABS from './labs.ts';
import { href, parse } from '../router.ts';
import { buildCPU, buildRAM } from '../three/models.ts';
import { COLUMN, layerProgress, playSeconds } from '../three/stage.ts';

const sentences = (s: string) => s.split(/(?<=[.!?])\s+/).filter(Boolean).length;

describe('content', () => {
  it('every part has a known role, plain words of one or two sentences, and one example', () => {
    for (const p of ALL_PARTS) {
      expect(ROLES[p.role], p.id).toBeDefined();
      expect(sentences(p.plain), `${p.id}: ${p.plain}`).toBeLessThanOrEqual(2);
      expect(sentences(p.example), p.id).toBe(1);
      expect(p.plain.length, p.id).toBeLessThan(220);
    }
  });

  it('part ids are unique, and every device lists only parts that exist, with its labels and first part among them', () => {
    expect(new Set(ALL_PARTS.map((p) => p.id)).size).toBe(ALL_PARTS.length);
    for (const d of DEVICES) {
      for (const id of [...d.parts, ...d.labelled, d.first]) expect(PARTS[id], `${d.id}: ${id}`).toBeDefined();
      for (const id of d.labelled) expect(d.parts, `${d.id}: ${id}`).toContain(id);
      for (const pin of d.photo?.pins ?? []) {
        expect(d.parts, `${d.id} pin ${pin.part}`).toContain(pin.part);
        expect(pin.x).toBeGreaterThan(0); expect(pin.x).toBeLessThan(100); expect(pin.y).toBeGreaterThan(0); expect(pin.y).toBeLessThan(100);
      }
    }
  });

  it('both phones share the same main parts: the same anatomy, another maker (the iPhone, at depth 2, has more)', () => {
    const [a, b] = ['iphone', 'galaxy'].map((id) => DEVICES.find((d) => d.id === id)!);
    for (const id of b!.parts) expect(a!.parts, id).toContain(id);
    expect(a!.photo!.pins.map((p) => p.part).sort()).toEqual(b!.photo!.pins.map((p) => p.part).sort());
  });

  it('every photo file exists, with an author, a licence, a link and a description', () => {
    for (const ph of Object.values(PHOTOS)) {
      expect(existsSync(`public/${ph.file}`), ph.file).toBe(true);
      expect(ph.author && ph.url.startsWith('https://') && ph.alt.length > 20, ph.file).toBe(true);
    }
  });

  it('every size says where it comes from', () => {
    for (const d of DEVICES) expect(d.size.source.length, d.id).toBeGreaterThan(5);
    for (const p of ALL_PARTS) if (p.size) expect(p.size.source.length, p.id).toBeGreaterThan(5);
  });

  it('no course week numbers in the content (general use)', () => {
    const text = JSON.stringify([ALL_PARTS, DEVICES, SOFTWARE, SOFTWARE_TYPES, INSTALL, TOPICS, HOME, CLOUD, LABS]);
    expect(text).not.toMatch(/\bWeek \d|\bLecture \d|\bICT\b/);
  });

  it('no analogies anywhere in lessons, cloud or labs (no OS-as-manager, bridge, brain, x-ray, kitchen, chef, cow, meal kit, filing cabinet)', () => {
    const text = JSON.stringify([SOFTWARE, SOFTWARE_TYPES, INSTALL, TOPICS, HOME, CLOUD, LABS]).toLowerCase();
    expect(text).not.toMatch(/(?<!task |password )\bmanager\b|\bbridge\b|\bbrain\b|x-ray|\bkitchen\b|\bchef\b|\bcow\b|meal kit|filing cabinet|\bmilk\b/);
  });

  it('software Part 1 covers all four scenes and all 15 steps with no placeholders', () => {
    expect(SOFTWARE_ORDER).toEqual([
      '1.1', '1.2', '1.3',
      '2.1', '2.2', '2.3', '2.4', '2.5', '2.6', '2.7',
      '3.1',
      '4.1', '4.2', '4.3', '4.4',
    ]);
    expect(SOFTWARE.scenes.flatMap((s) => s.steps)).toEqual(SOFTWARE_ORDER);
    for (const k of SOFTWARE_ORDER) {
      expect(SOFTWARE.steps[k].title.length, k).toBeGreaterThan(0);
      expect(SOFTWARE.steps[k].what.length, k).toBeLessThan(240);
    }
  });

  it('software licences include all five models (VLC in Open source, SQLite in Public domain) and checklist covers all ten kinds of application', () => {
    expect(SOFTWARE_TYPES_ORDER).toEqual(['5.1', '5.2', '6.1', '7.1', '7.2']);
    expect(SOFTWARE_TYPES.licences.items.map((l) => l.id)).toEqual(['commercial', 'shareware', 'freeware', 'open-source', 'public-domain']);
    const freeware = SOFTWARE_TYPES.licences.items.find((l) => l.id === 'freeware')!;
    const openSrc = SOFTWARE_TYPES.licences.items.find((l) => l.id === 'open-source')!;
    const pubDom = SOFTWARE_TYPES.licences.items.find((l) => l.id === 'public-domain')!;
    expect(freeware.examples).not.toMatch(/\bVLC\b/i);
    expect(openSrc.examples).toMatch(/\bVLC\b/i);
    expect(openSrc.examples).toMatch(/\bShotcut\b/i);
    expect(pubDom.examples).toMatch(/\bSQLite\b/i);
    expect(SOFTWARE_TYPES.checklist.tasks.map((t) => t.id)).toEqual([
      'word', 'spreadsheet', 'presentation', 'database', 'notes',
      'calendar', 'project', 'suite', 'finance', 'accounting',
    ]);
  });

  it('the install page has one text per step, and its parts cover steps 1 to 12 in order', () => {
    expect(INSTALL.steps.length).toBe(INSTALL_STEPS);
    expect(INSTALL.parts.flatMap((x) => x.steps)).toEqual(Array.from({ length: INSTALL_STEPS }, (_, i) => i + 1));
    for (const st of INSTALL.steps) expect(st.what.length, st.title).toBeLessThan(260);
  });

  it('every journey and network map is in a topic, every card points at something real, no topic has more than eight cards', () => {
    const cards = TOPICS.flatMap((t) => t.cards);
    for (const j of JOURNEYS) expect(cards.some((c) => c.kind === 'journey' && c.id === j.id), j.id).toBe(true);
    for (const sc of SCENES) expect(cards.some((c) => c.kind === 'scene' && c.id === sc.id), sc.id).toBe(true);
    for (const c of cards) {
      if (c.kind === 'journey') expect(JOURNEYS.some((j) => j.id === c.id), c.id).toBe(true);
      if (c.kind === 'scene') expect(SCENES.some((x) => x.id === c.id), c.id).toBe(true);
    }
    for (const t of TOPICS) {
      expect(t.cards.length, t.id).toBeLessThanOrEqual(8);
      for (const c of t.cards) {
        const meta = cardMeta(c);
        expect(meta, t.id).not.toBeNull();
        expect(meta!.title.length, t.id).toBeGreaterThan(0);
        expect(meta!.href.startsWith('#/'), t.id).toBe(true);
      }
    }
    const sw1 = topicOf((c) => c.kind === 'learn' && c.page === 'software');
    expect(sw1?.index).toBe(1);
    expect(sw1?.total).toBe(3);
    expect(sw1?.prev).toBeNull();
    expect(sw1?.next?.href).toBe('#/learn/install/1');
    expect(new Set(TOPICS.map((t) => t.id)).size).toBe(TOPICS.length);
  });
});

describe('addresses', () => {
  it('read and write every view', () => {
    const routes = [
      { view: 'shelf' }, { view: 'device', device: 'iphone', part: 'phone-battery', photo: false },
      { view: 'device', device: 'laptop', part: null, photo: true }, { view: 'device', device: 'legion', part: 'legionstorage-nand', photo: false, in: 'legionstorage' }, { view: 'compare', part: 'phone-board' },
      { view: 'closeup', part: 'pc-ram' }, { view: 'show', device: 'pc', part: 'pc-cpu' }, { view: 'journey', journey: 'open-a-website', step: 5 }, { view: 'credits' },
      { view: 'learn', page: 'software', step: '2.2' }, { view: 'learn', page: 'software', step: '3.1' }, { view: 'learn', page: 'software', step: '4.4' }, { view: 'learn', page: 'software-types', step: '6.1' }, { view: 'learn', page: 'install', step: '7' }, { view: 'shelf', topic: 'networks' },
      { view: 'shelf', section: 'devices' }, { view: 'device', device: 'laptop', part: 'lap-cpu', photo: false, from: 'j:open-a-website:1' },
      { view: 'closeup', part: 'pc-ram', from: 'd:pc:pc-ram' },
    ] as const;
    for (const r of routes) expect(parse(href(r))).toEqual(r);
    expect(parse('')).toEqual({ view: 'shelf' });
    expect(parse('#/devices')).toEqual({ view: 'shelf', section: 'devices' });
    expect(parse('#/nowhere')).toEqual({ view: 'shelf' });
    expect(parse('#/lab/sw-os')).toEqual({ view: 'learn', page: 'software', step: '1.1' });   // the old 3D software board
    expect(parse('#/lab/sw-apps')).toEqual({ view: 'learn', page: 'software-types', step: '5.1' });   // replaced by 2D Scenes 5–7
    expect(parse('#/networks')).toEqual({ view: 'shelf', topic: 'networks' });                // the home page's old tabs
    expect(parse('#/learn/install/99')).toEqual({ view: 'learn', page: 'install', step: '1' });
  });
});

describe('journeys', () => {
  it('every step names a place and things that exist; a step is at most three sentences; no invented numbers', async () => {
    const { JOURNEYS } = await import('./journeys.ts');
    expect(JOURNEYS.map((j) => j.id)).toEqual(['press-a-key', 'save-a-photo', 'open-a-website', 'pay-with-qr', 'tap-to-pay', 'borrow-a-book', 'packet-trip', 'cross-the-ocean', 'repair-a-cable']);
    for (const j of JOURNEYS) {
      const ids = new Set(j.nodes.map((n) => n.id));
      expect(ids.size, j.id).toBe(j.nodes.length);
      for (const n of j.nodes) {
        expect(n.place, `${j.id} ${n.id}`).toBeLessThan(j.places.length);
        if (n.part) expect(DEVICES.find((d) => d.id === n.part!.device)?.parts, `${j.id} ${n.id}`).toContain(n.part.part);
      }
      j.places.forEach((_, k) => expect(j.nodes.some((n) => n.place === k), `${j.id} place ${k} is empty`).toBe(true));
      for (const s of j.steps) {
        expect(ids.has(s.from) && ids.has(s.to), `${j.id}: ${s.title}`).toBe(true);
        expect(s.place, s.title).toBeLessThan(j.places.length);
        expect(sentences(s.text), s.title).toBeLessThanOrEqual(3);
        expect(s.text, s.title).not.toMatch(/\d+\s?(ms|seconds?|minutes?|%|Mbps|km|times)/i);
      }
    }
  });
});

describe('network scenes (SPEC 14.1)', () => {
  it('every node sits in a place, every link and trip hop joins real nodes, layers start with Devices, and the words stay plain', async () => {
    const { SCENES, LAYER_NAMES } = await import('./scenes.ts');
    expect(SCENES.map((s) => s.id)).toEqual(['pan', 'home', 'school-lab', 'campuses', 'internet', 'undersea']);
    for (const sc of SCENES) {
      const ids = new Set(sc.nodes.map((n) => n.id));
      expect(ids.size, sc.id).toBe(sc.nodes.length);
      for (const n of sc.nodes) expect(n.place, `${sc.id} ${n.id}`).toBeLessThan(sc.places.length);
      sc.places.forEach((_, k) => expect(sc.nodes.some((n) => n.place === k), `${sc.id} place ${k} is empty`).toBe(true));
      const joined = (a: string, b: string) => sc.links.some((l) => (l.from === a && l.to === b) || (l.from === b && l.to === a));
      for (const l of sc.links) expect(ids.has(l.from) && ids.has(l.to), `${sc.id}: ${l.from}-${l.to}`).toBe(true);
      expect(sc.trip.length, sc.id).toBeGreaterThanOrEqual(2);
      sc.trip.forEach((id, i) => { expect(ids.has(id), `${sc.id} trip ${id}`).toBe(true); if (i) expect(joined(sc.trip[i - 1]!, id), `${sc.id} trip ${sc.trip[i - 1]}-${id}`).toBe(true); });
      expect(sc.layers[0]!.id, sc.id).toBe('devices');
      expect(new Set(sc.layers.map((l) => l.id)).size, sc.id).toBe(sc.layers.length);
      for (const l of sc.layers) {
        expect(LAYER_NAMES[l.id], l.id).toBeTruthy();
        expect(sentences(l.text), `${sc.id} ${l.id}`).toBeLessThanOrEqual(4);
        expect(l.text, `${sc.id} ${l.id}`).not.toMatch(/\d+\s?(ms|seconds?|minutes?|%|Mbps|Gbps|km|miles|times)/i);
      }
      // A layer is only offered when the scene has something for it.
      if (sc.layers.some((l) => l.id === 'cables')) expect(sc.links.some((l) => l.kind !== 'radio'), sc.id).toBe(true);
      if (sc.layers.some((l) => l.id === 'radio')) expect(sc.links.some((l) => l.kind === 'radio'), sc.id).toBe(true);
      if (sc.layers.some((l) => l.id === 'addresses')) expect(sc.nodes.some((n) => n.addr), sc.id).toBe(true);
    }
  });
  it('every thing on a board is a known prop; furniture is known; a room holds its things and furniture', async () => {
    const { SCENES } = await import('./scenes.ts');
    const { JOURNEYS } = await import('./journeys.ts');
    const { PROP_KINDS, SCENERY_KINDS } = await import('./props.ts');
    for (const n of [...JOURNEYS.flatMap((j) => j.nodes), ...SCENES.flatMap((s) => s.nodes)]) expect(PROP_KINDS, n.id).toContain(n.prop);
    for (const sc of SCENES) {
      for (const s of sc.scenery ?? []) expect(SCENERY_KINDS, `${sc.id} ${s.kind}`).toContain(s.kind);
      const r = sc.room;
      if (!r) { expect(sc.scenery ?? [], sc.id).toEqual([]); continue; }
      expect(sc.places.length, `${sc.id}: a room is one place`).toBe(1);
      for (const p of [...sc.nodes, ...(sc.scenery ?? [])]) {
        expect(p.x, `${sc.id} ${'id' in p ? p.id : p.kind}`).toBeGreaterThanOrEqual(r.x0); expect(p.x).toBeLessThanOrEqual(r.x1);
        expect(p.z, `${sc.id} ${'id' in p ? p.id : p.kind}`).toBeGreaterThanOrEqual(r.z0); expect(p.z).toBeLessThanOrEqual(r.z1);
      }
    }
  });
  it('the undersea sketch says it is simplified and uses no real cable names', async () => {
    const { SCENES } = await import('./scenes.ts');
    const sea = SCENES.find((s) => s.id === 'undersea')!;
    expect(sea.summary).toMatch(/not to scale/i);
    expect(JSON.stringify(sea)).not.toMatch(/SEA-ME-WE|MAREA|FASTER|Grace Hopper|AAE-1|TAT-|APG|SMW/);
  });
});

describe('taking apart (.claude/skills/take-apart)', () => {
  it('every level (a device, or an assembly that opens) lists each of its parts in exactly one layer; parts exist', () => {
    for (const d of DEVICES) for (const lv of [d, ...Object.values(d.assemblies ?? {})]) {
      for (const id of lv.parts) expect(PARTS[id], `${lv.name}: ${id}`).toBeDefined();
      expect(lv.parts, lv.name).toContain(lv.first);
      for (const id of lv.labelled) expect(lv.parts, `${lv.name}: ${id}`).toContain(id);
      expect(lv.labelled.length + 1, lv.name).toBeLessThanOrEqual(COLUMN.maxLabels);
      const flat = lv.layers.flat();
      expect(new Set(flat).size, lv.name).toBe(flat.length);
      expect([...flat].sort(), lv.name).toEqual([...lv.parts].sort());
      expect(lv.layers.length, lv.name).toBeLessThanOrEqual(8);
      expect(lv.parts.length, `${lv.name}: one screen holds about 13 rows`).toBeLessThanOrEqual(13);
    }
    for (const d of DEVICES) for (const key of Object.keys(d.assemblies ?? {})) {
      const holders = [d, ...Object.values(d.assemblies!)].filter((lv) => lv.parts.includes(key));
      expect(holders.length, `${d.id}: ${key} opens from exactly one level`).toBe(1);
    }
  });

  it('every device lists each of its parts in exactly one layer, outermost first', () => {
    for (const d of DEVICES) {
      const flat = d.layers.flat();
      expect(new Set(flat).size, d.id).toBe(flat.length);
      expect([...flat].sort(), d.id).toEqual([...d.parts].sort());
      expect(d.layers.length, d.id).toBeLessThanOrEqual(8);
    }
  });

  it('the label column holds every label: at most five kept on (six with the selected part), names and notes short', () => {
    for (const d of DEVICES) {
      expect(d.labelled.length + 1, d.id).toBeLessThanOrEqual(COLUMN.maxLabels);
      for (const id of d.parts) {
        expect(PARTS[id]!.name.length, id).toBeLessThanOrEqual(COLUMN.name);
        expect(ROLES[PARTS[id]!.role].short.length, id).toBeLessThanOrEqual(COLUMN.note);
      }
    }
    for (const g of [buildRAM('dimm'), buildRAM('sodimm'), buildCPU()]) {
      const labels = g.userData.labels as { text: string; note?: string }[];
      expect(labels.length).toBeLessThanOrEqual(COLUMN.maxLabels);
      for (const l of labels) {
        expect(l.text.length, l.text).toBeLessThanOrEqual(COLUMN.name);
        expect((l.note ?? '').length, l.text).toBeLessThanOrEqual(COLUMN.note);
      }
    }
  });

  it('the timeline: each layer starts after the one before, overlaps it, and lands by the end', () => {
    for (const n of [1, 3, 6, 7]) {
      for (let k = 0; k < n; k++) {
        expect(layerProgress(0, k, n)).toBe(0);
        expect(layerProgress(1, k, n)).toBe(1);
        if (k) {
          // When a layer starts, the one before is halfway; when the one before lands, this one is halfway.
          expect(layerProgress(k / (n + 1), k - 1, n)).toBeCloseTo(0.5);
          expect(layerProgress(k / (n + 1), k, n)).toBeCloseTo(0);
        }
      }
    }
    expect(playSeconds(7)).toBeLessThanOrEqual(3.4);
    expect(playSeconds(1)).toBeGreaterThan(0.9);
  });
});
