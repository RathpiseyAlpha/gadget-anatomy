// Network scenes (SPEC 14.1, slice 7b): one picture per size of network, from your pocket to the whole internet. The
// learner turns on one idea at a time (Devices, Cables, Radio, Addresses, Packets). Plain words, no invented numbers:
// the addresses are ordinary private or documentation addresses, shown as examples; counts say "a few" or "many".
import type { Placed, Room, Scenery } from './props.ts';
import type { Role } from './types.ts';

export type SceneLayerId = 'devices' | 'cables' | 'radio' | 'addresses' | 'packets';

/** A thing on the scene's board, drawn as the real thing (three/props.ts). */
export interface SNode extends Placed {
  id: string;
  label: string;
  role: Role;
  place: number;
  x: number;
  z: number;
  /** Shown on the Addresses layer. */
  addr?: string;
}

export interface SLink {
  from: string;
  to: string;
  /** A cable (copper), a fibre (light in glass) or a radio link (Wi-Fi, Bluetooth). */
  kind: 'cable' | 'fibre' | 'radio';
  /** In a room, the line across the floor (a z value) the cable runs along, like a cable duct; default: the far end's z. */
  via?: number;
}

export interface SceneLayer {
  id: SceneLayerId;
  /** One short sentence on what this layer shows. */
  title: string;
  text: string;
}

export interface Scene {
  id: string;
  title: string;
  /** The size of network, e.g. PAN. */
  size: string;
  summary: string;
  places: string[];
  nodes: SNode[];
  links: SLink[];
  /** The layers this scene offers, in the order they are meant to be turned on; Devices is always first. */
  layers: SceneLayer[];
  /** The path a packet follows on the Packets layer (node ids, each pair joined by a link). */
  trip: string[];
  /** A room at real size (positions in centimetres) instead of plates; its furniture. */
  room?: Room;
  scenery?: Scenery[];
  /** The plates stand in the sea (the undersea sketch). */
  ground?: 'sea';
}

export const LAYER_NAMES: Record<SceneLayerId, string> = { devices: 'Devices', cables: 'Cables', radio: 'Radio', addresses: 'Addresses', packets: 'Packets' };

export const SCENES: Scene[] = [
  {
    id: 'pan', title: 'Around you', size: 'PAN, a personal area network',
    summary: 'A phone, earbuds and a watch talking to each other by radio.',
    places: ['Within arm\'s reach'],
    room: { x0: -30, z0: -70, x1: 200, z1: 105, floor: 'wood', wall: 160 },
    scenery: [{ kind: 'desk', x: 60, z: 0 }, { kind: 'plant', x: 168, z: -40 }, { kind: 'window', x: 60, z: -68 }],
    nodes: [
      { id: 'phone', label: 'Phone', role: 'process', prop: 'phone', y: 80, enlarge: 1.6, place: 0, x: 72, z: 12, addr: '"My phone"' },
      { id: 'buds', label: 'Earbuds', role: 'output', prop: 'earbuds', y: 80, enlarge: 2.2, place: 0, x: 22, z: -18, addr: '"My earbuds"' },
      { id: 'watch', label: 'Watch', role: 'input', prop: 'watch', y: 80, enlarge: 2.2, place: 0, x: 18, z: 18, addr: '"My watch"' },
      { id: 'speaker', label: 'Speaker', role: 'output', prop: 'speaker', y: 80, enlarge: 1.4, place: 0, x: 104, z: -20, addr: '"Desk speaker"' },
    ],
    links: [{ from: 'phone', to: 'buds', kind: 'radio' }, { from: 'phone', to: 'watch', kind: 'radio' }, { from: 'phone', to: 'speaker', kind: 'radio' }],
    layers: [
      { id: 'devices', title: 'Your own devices', text: 'A personal area network is the few devices that belong to one person and stay close to them. The phone is the hub; the others each do one job.' },
      { id: 'radio', title: 'Bluetooth links', text: 'They talk by Bluetooth, a short-range radio. It is made for small, low-power gadgets, so it only reaches a few metres.' },
      { id: 'addresses', title: 'Names, not numbers', text: 'Devices in a personal network are known by names, not numbers. Pairing is how two of them agree to trust each other: you pick a name from a list once, and they remember each other afterwards.' },
      { id: 'packets', title: 'Small packets of sound', text: 'Music travels from the phone to the earbuds as a steady stream of small packets, each carrying a little piece of the sound.' },
    ],
    trip: ['phone', 'buds'],
  },
  {
    id: 'home', title: 'A home network', size: 'LAN, a local area network',
    summary: 'The router at the heart of a home: Wi-Fi for phones, a cable for the TV, one line out to the internet.',
    places: ['Your home'],
    room: { x0: -260, z0: -220, x1: 420, z1: 240, floor: 'wood', wall: 220 },
    scenery: [
      { kind: 'side-table', x: -100, z: -192 }, { kind: 'tv-cabinet', x: 120, z: -192 }, { kind: 'coffee-table', x: 120, z: -30 },
      { kind: 'sofa', x: 120, z: 95, turn: 2 }, { kind: 'desk', x: -205, z: 80, turn: 1 }, { kind: 'side-table', x: -205, z: 190 },
      { kind: 'plant', x: 370, z: -180 }, { kind: 'window', x: -258, z: -70, turn: 1 },
    ],
    nodes: [
      { id: 'ont', label: 'Fibre box', role: 'communicate', prop: 'ont', y: 120, place: 0, x: -185, z: -212, addr: 'a public address' },
      { id: 'router', label: 'Wi-Fi router', role: 'communicate', prop: 'router', y: 55, place: 0, x: -100, z: -192, addr: '192.168.1.1' },
      { id: 'phone', label: 'Phone', role: 'process', prop: 'phone', y: 39, enlarge: 2, place: 0, x: 150, z: -30, addr: '192.168.1.20' },
      { id: 'laptop', label: 'Laptop', role: 'process', prop: 'laptop', y: 80, enlarge: 1.4, turn: 1, place: 0, x: -212, z: 80, addr: '192.168.1.21' },
      { id: 'tv', label: 'Smart TV', role: 'output', prop: 'tv', y: 68, place: 0, x: 120, z: -195, addr: '192.168.1.30' },
      { id: 'printer', label: 'Printer', role: 'output', prop: 'printer', y: 55, turn: 1, place: 0, x: -205, z: 190, addr: '192.168.1.40' },
    ],
    links: [
      { from: 'ont', to: 'router', kind: 'cable', via: -214 }, { from: 'router', to: 'tv', kind: 'cable', via: -214 },
      { from: 'router', to: 'phone', kind: 'radio' }, { from: 'router', to: 'laptop', kind: 'radio' }, { from: 'router', to: 'printer', kind: 'radio' },
    ],
    layers: [
      { id: 'devices', title: 'Everything at home', text: 'A local area network (LAN) joins the devices in one place. The router is the middle; every other device talks through it or to it.' },
      { id: 'cables', title: 'Cables where it matters', text: 'The line from your provider comes in through the fibre box and a cable to the router. A cable to the TV gives a steady connection for video.' },
      { id: 'radio', title: 'Wi-Fi for the rest', text: 'Phones, laptops and many printers join by Wi-Fi, so nothing needs a cable and you can move around.' },
      { id: 'addresses', title: 'Every device has an address', text: 'The router hands each device a private address, like a house number that only works inside your street. These are examples; yours will differ.' },
      { id: 'packets', title: 'A packet to the printer', text: 'A print job goes from the laptop to the router, which looks at the address and passes it to the printer, without leaving your home.' },
    ],
    trip: ['laptop', 'router', 'printer'],
  },
  {
    id: 'school-lab', title: 'A school computer lab', size: 'LAN, a local area network',
    summary: 'Many PCs on cables joined by a switch, with a shared server.',
    places: ['The computer lab'],
    room: { x0: -240, z0: -220, x1: 640, z1: 370, floor: 'tiles', wall: 220 },
    scenery: [
      { kind: 'whiteboard', x: 200, z: -218 }, { kind: 'teacher-desk', x: 460, z: -130, turn: 2 }, { kind: 'window', x: 520, z: -218 },
      { kind: 'plant', x: 600, z: -40 }, { kind: 'shelf', x: -222, z: 260, turn: 1 }, { kind: 'projector-screen', x: 20, z: -185 },
    ],
    nodes: [
      { id: 'server', label: 'Lab server', role: 'storage', prop: 'tower-server', place: 0, x: -80, z: -183, addr: '10.0.0.2' },
      { id: 'switch', label: 'Network switch', role: 'communicate', prop: 'net-cabinet', y: 150, place: 0, x: -170, z: -197, addr: 'no address needed' },
      { id: 'pc1', label: 'PC 1', role: 'process', prop: 'pc', place: 0, x: 0, z: 0, addr: '10.0.0.11' },
      { id: 'pc2', label: 'PC 2', role: 'process', prop: 'pc', place: 0, x: 150, z: 0, addr: '10.0.0.12' },
      { id: 'pc3', label: 'PC 3', role: 'process', prop: 'pc', place: 0, x: 300, z: 0, addr: '10.0.0.13' },
      { id: 'pc4', label: 'PC 4', role: 'process', prop: 'pc', place: 0, x: 450, z: 0, addr: '10.0.0.14' },
      { id: 'pc5', label: 'PC 5', role: 'process', prop: 'pc', place: 0, x: 0, z: 210, addr: '10.0.0.15' },
      { id: 'pc6', label: 'PC 6', role: 'process', prop: 'pc', place: 0, x: 150, z: 210, addr: '10.0.0.16' },
      { id: 'pc7', label: 'PC 7', role: 'process', prop: 'pc', place: 0, x: 300, z: 210, addr: '10.0.0.17' },
      { id: 'pc8', label: 'PC 8', role: 'process', prop: 'pc', place: 0, x: 450, z: 210, addr: '10.0.0.18' },
    ],
    links: [
      { from: 'server', to: 'switch', kind: 'cable', via: 100 },
      { from: 'switch', to: 'pc1', kind: 'cable', via: 100 },
      { from: 'switch', to: 'pc2', kind: 'cable', via: 100 },
      { from: 'switch', to: 'pc3', kind: 'cable', via: 100 },
      { from: 'switch', to: 'pc4', kind: 'cable', via: 100 },
      { from: 'switch', to: 'pc5', kind: 'cable', via: 100 },
      { from: 'switch', to: 'pc6', kind: 'cable', via: 100 },
      { from: 'switch', to: 'pc7', kind: 'cable', via: 100 },
      { from: 'switch', to: 'pc8', kind: 'cable', via: 100 },
    ],
    layers: [
      { id: 'devices', title: 'A room of computers', text: 'Eight PCs are drawn, but a real lab may have many more. They all share one server for files and printing.' },
      { id: 'cables', title: 'One cable each, to a switch', text: 'Each PC has its own cable to a network switch, so one broken cable cuts off only one PC. Cables are faster and steadier than Wi-Fi when many people work at once.' },
      { id: 'addresses', title: 'Addresses follow a pattern', text: 'The addresses share their first part, which tells every device "we are on the same network". Only the last number changes from one PC to the next.' },
      { id: 'packets', title: 'A switch sends it only where it belongs', text: 'A packet from PC 1 to the server goes to the switch, which knows which cable the server is on and sends it only there, not to the other PCs.' },
    ],
    trip: ['pc1', 'switch', 'server'],
  },
  {
    id: 'campuses', title: 'Two campuses, one network', size: 'WAN, a wide area network',
    summary: 'Two sites far apart joined through a provider, as if they were in one building.',
    places: ['Campus A', 'The provider\'s network', 'Campus B'],
    nodes: [
      { id: 'a-pc', label: 'PC at campus A', role: 'process', prop: 'pc', place: 0, x: 0, z: 60, addr: '10.1.0.11' },
      { id: 'a-router', label: 'Campus A router', role: 'communicate', prop: 'core-router', place: 0, x: 80, z: 60, addr: '10.1.0.1' },
      { id: 'p1', label: 'Provider router 1', role: 'communicate', prop: 'exchange', place: 1, x: 190, z: 60 },
      { id: 'p2', label: 'Provider router 2', role: 'communicate', prop: 'exchange', place: 1, x: 290, z: 60 },
      { id: 'b-router', label: 'Campus B router', role: 'communicate', prop: 'core-router', place: 2, x: 400, z: 60, addr: '10.2.0.1' },
      { id: 'b-server', label: 'Server at campus B', role: 'storage', prop: 'rack', place: 2, x: 480, z: 60, addr: '10.2.0.2' },
    ],
    links: [
      { from: 'a-pc', to: 'a-router', kind: 'cable' }, { from: 'a-router', to: 'p1', kind: 'fibre' }, { from: 'p1', to: 'p2', kind: 'fibre' },
      { from: 'p2', to: 'b-router', kind: 'fibre' }, { from: 'b-router', to: 'b-server', kind: 'cable' },
    ],
    layers: [
      { id: 'devices', title: 'Two sites and the middle', text: 'A wide area network (WAN) joins places that are far apart: two campuses, or a head office and its branches. The link between them belongs to a provider.' },
      { id: 'cables', title: 'Fibre between the sites', text: 'Between sites the link is usually fibre, a thin glass thread that carries light. It reaches much farther and carries more than copper cable.' },
      { id: 'addresses', title: 'Each site has its own network', text: 'Campus A and campus B each use their own range of addresses. A router at each site is the door to the other network.' },
      { id: 'packets', title: 'A private line, or a tunnel', text: 'A packet crosses the provider\'s network from one router to the next. Sites can rent a private line, or use a VPN, a tunnel that scrambles the packets so the shared internet cannot read them.' },
    ],
    trip: ['a-pc', 'a-router', 'p1', 'p2', 'b-router', 'b-server'],
  },
  {
    id: 'internet', title: 'The internet', size: 'a network of networks',
    summary: 'Thousands of networks, joined at exchange points, from your home to a data centre.',
    places: ['Your home', 'Your provider', 'An exchange point', 'A data centre'],
    nodes: [
      { id: 'home', label: 'Home router', role: 'communicate', prop: 'router', place: 0, x: 0, z: 50, addr: 'one public address' },
      { id: 'isp1', label: 'Your provider', role: 'communicate', prop: 'exchange', place: 1, x: 100, z: 50 },
      { id: 'ixp', label: 'Exchange point', role: 'communicate', prop: 'datacentre', place: 2, x: 210, z: 50 },
      { id: 'isp2', label: 'Another provider', role: 'communicate', prop: 'exchange', place: 2, x: 310, z: 0 },
      { id: 'dc', label: 'Data centre', role: 'process', prop: 'datacentre', place: 3, x: 420, z: 50, addr: 'a public address' },
    ],
    links: [
      { from: 'home', to: 'isp1', kind: 'fibre' }, { from: 'isp1', to: 'ixp', kind: 'fibre' }, { from: 'ixp', to: 'isp2', kind: 'fibre' }, { from: 'isp2', to: 'dc', kind: 'fibre' },
    ],
    layers: [
      { id: 'devices', title: 'A network of networks', text: 'The internet is not one network. It is many networks, each run by a different company or school, agreeing to pass each other\'s packets on.' },
      { id: 'cables', title: 'Mostly glass', text: 'Between buildings the links are mostly fibre, and between continents the fibre runs under the sea. Your home line is the last, thinnest part.' },
      { id: 'addresses', title: 'Public addresses are unique', text: 'Inside your home, addresses repeat from house to house. On the internet, a public address belongs to one place at a time, so a packet always knows where to go.' },
      { id: 'packets', title: 'Passing the packet along', text: 'Your provider hands the packet to another network at an exchange point, a building where many networks plug together. That network passes it on until it reaches the data centre.' },
    ],
    trip: ['home', 'isp1', 'ixp', 'isp2', 'dc'],
  },
  {
    id: 'undersea', title: 'Under the sea', size: 'a sketch of the cables between continents',
    summary: 'Eight example routes that join the continents. Simplified, not to scale, not real cables.',
    places: ['North America', 'Europe', 'Africa', 'South-East Asia', 'Australia'],
    nodes: [
      { id: 'na', label: 'Landing station', role: 'communicate', prop: 'landing', place: 0, x: 0, z: 0 },
      { id: 'eu', label: 'Landing station', role: 'communicate', prop: 'landing', place: 1, x: 190, z: -80 },
      { id: 'af', label: 'Landing station', role: 'communicate', prop: 'landing', place: 2, x: 190, z: 110 },
      { id: 'as', label: 'Landing station', role: 'communicate', prop: 'landing', place: 3, x: 380, z: -10 },
      { id: 'au', label: 'Landing station', role: 'communicate', prop: 'landing', place: 4, x: 380, z: 130 },
    ],
    links: [
      { from: 'na', to: 'eu', kind: 'fibre' }, { from: 'na', to: 'as', kind: 'fibre' }, { from: 'eu', to: 'af', kind: 'fibre' }, { from: 'eu', to: 'as', kind: 'fibre' },
      { from: 'af', to: 'as', kind: 'fibre' }, { from: 'as', to: 'au', kind: 'fibre' }, { from: 'na', to: 'af', kind: 'fibre' }, { from: 'af', to: 'au', kind: 'fibre' },
    ],
    layers: [
      { id: 'devices', title: 'Where the cables come ashore', text: 'Each tile stands for a part of the world and has one landing station. The tiles are drawn to show who is joined to whom, not where anything really is.' },
      { id: 'cables', title: 'Eight example routes', text: 'Most data between continents crosses the sea in cables on the seabed. This sketch shows eight example routes; the real map has many more, and none of these is a real cable. Several routes between the same places mean that if one breaks, traffic can use another.' },
      { id: 'packets', title: 'A message takes the shortest road it can', text: 'A message from South-East Asia to North America might cross Europe on the way, or go straight over the Pacific. Routers choose, and if a cable breaks they choose another.' },
    ],
    trip: ['as', 'eu', 'na'],
    ground: 'sea',
  },
];

export const sceneById = (id: string) => SCENES.find((s) => s.id === id);
