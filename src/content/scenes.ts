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
  /** Short takeaway or visual cue for the current layer. */
  why?: string;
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
    room: { x0: -30, z0: -70, x1: 200, z1: 105, floor: 'wood', wall: 220 },
    scenery: [{ kind: 'desk', x: 60, z: 0 }, { kind: 'plant', x: 168, z: -40 }, { kind: 'window', x: 60, z: -68 }],
    nodes: [
      { id: 'phone', label: 'Phone', role: 'process', prop: 'phone', y: 80, place: 0, x: 72, z: 12, addr: '"My phone"' },
      { id: 'buds', label: 'Earbuds', role: 'output', prop: 'earbuds', y: 80, place: 0, x: 22, z: -18, addr: '"My earbuds"' },
      { id: 'watch', label: 'Watch', role: 'input', prop: 'watch', y: 80, place: 0, x: 18, z: 18, addr: '"My watch"' },
      { id: 'speaker', label: 'Speaker', role: 'output', prop: 'speaker', y: 80, place: 0, x: 104, z: -20, addr: '"Desk speaker"' },
    ],
    links: [{ from: 'phone', to: 'buds', kind: 'radio' }, { from: 'phone', to: 'watch', kind: 'radio' }, { from: 'phone', to: 'speaker', kind: 'radio' }],
    layers: [
      { id: 'devices', title: 'Your own devices',
        text: 'A personal area network (PAN) links the gadgets belonging to one person within arm\'s reach. Your phone acts as the central hub while the earbuds, watch and speaker each handle one job.',
        why: 'No router or internet line is required — the devices connect directly to each other.' },
      { id: 'radio', title: 'Bluetooth links',
        text: 'They talk over Bluetooth, a low-power, short-range radio designed for pocket batteries. Because it uses little energy, the signal only reaches across a room.',
        why: 'The blue waveform marks a direct wireless link between antennas.' },
      { id: 'addresses', title: 'Names, not numbers',
        text: 'Instead of IP numbers, personal gadgets show friendly names. Pairing lets two devices exchange a secret key once so they reconnect automatically later.',
        why: 'Pairing prevents a stranger\'s phone nearby from hijacking your earbuds or speaker.' },
      { id: 'packets', title: 'Small packets of sound',
        text: 'Music streams from your phone to the earbuds as a continuous chain of tiny compressed audio packets, arriving smoothly enough that your ears hear unbroken sound.',
        why: 'The ripples spread out from the phone. The packet arrows point toward the earbuds.' },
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
      { id: 'phone', label: 'Phone', role: 'process', prop: 'phone', y: 39, place: 0, x: 150, z: -30, addr: '192.168.1.20' },
      { id: 'laptop', label: 'Laptop', role: 'process', prop: 'laptop', y: 80, turn: 1, place: 0, x: -212, z: 80, addr: '192.168.1.21' },
      { id: 'tv', label: 'Smart TV', role: 'output', prop: 'tv', y: 68, place: 0, x: 120, z: -195, addr: '192.168.1.30' },
      { id: 'printer', label: 'Printer', role: 'output', prop: 'printer', y: 55, turn: 1, place: 0, x: -205, z: 190, addr: '192.168.1.40' },
    ],
    links: [
      { from: 'ont', to: 'router', kind: 'cable', via: -214 }, { from: 'router', to: 'tv', kind: 'cable', via: -214 },
      { from: 'router', to: 'phone', kind: 'radio' }, { from: 'router', to: 'laptop', kind: 'radio' }, { from: 'router', to: 'printer', kind: 'radio' },
    ],
    layers: [
      { id: 'devices', title: 'Everything at home',
        text: 'A local area network (LAN) connects every device inside one home. The Wi-Fi router sits in the middle so phones, laptops, TVs and printers share one internet line.',
        why: 'The fibre box brings the outside line in; the router distributes it to every room.' },
      { id: 'cables', title: 'Cables where it matters',
        text: 'Copper Ethernet cables link the fibre box to the router and run neatly along the wall to the smart TV. Wired cables stay fast and steady for heavy video streaming.',
        why: 'Unlike Wi-Fi, a dedicated Ethernet cable never slows down from walls or interference.' },
      { id: 'radio', title: 'Wi-Fi for the rest',
        text: 'Phones, laptops and wireless printers connect over Wi-Fi radio waves so you can carry them freely around the room without plugging in a wire.',
        why: 'Home LANs combine cables for fixed devices and Wi-Fi for mobile ones.' },
      { id: 'addresses', title: 'Every device has an address',
        text: 'The router automatically assigns each home device a private IP address (such as 192.168.1.21). Private addresses work inside your house and repeat in other homes.',
        why: 'The router itself usually takes .1 and acts as the doorway to the internet.' },
      { id: 'packets', title: 'A packet to the printer',
        text: 'When you print from the laptop, packets travel over Wi-Fi to the router, which reads the printer\'s local address (192.168.1.40) and forwards them straight to the printer.',
        why: 'Local traffic stays inside your home LAN — it never needs to touch the internet.' },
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
      { id: 'devices', title: 'A room of computers',
        text: 'Eight desktop workstations are shown here, though a school lab often holds dozens. Every student PC connects to a shared lab server for sign-ins, homework folders and printing.',
        why: 'This star layout keeps the room tidy and easy for technicians to maintain.' },
      { id: 'cables', title: 'One cable each, to a switch',
        text: 'Each PC has its own blue Ethernet cable running through a floor duct to the wall network cabinet. If one cable unplugs, every other computer keeps working normally.',
        why: 'Wired switches give every desk full speed even when an entire class downloads at once.' },
      { id: 'addresses', title: 'Addresses follow a pattern',
        text: 'All devices share the same network prefix (10.0.0.x), telling them they live in the same room. Only the last number changes from one PC to the next.',
        why: 'A basic switch works by hardware MAC port addresses, so it needs no IP of its own.' },
      { id: 'packets', title: 'A switch sends it only where it belongs',
        text: 'A file request from PC 1 travels up to the switch, which remembers which port holds the lab server and sends the frames down that single cable alone.',
        why: 'Sending frames only to the target port avoids collisions and keeps traffic private.' },
    ],
    trip: ['pc1', 'switch', 'server'],
  },
  {
    id: 'campuses', title: 'Two campuses, one network', size: 'WAN, a wide area network',
    summary: 'Two sites far apart joined through a provider, as if they were in one building.',
    places: ['Campus A', 'The provider\'s network', 'Campus B'],
    nodes: [
      { id: 'a-pc', label: 'PC at campus A', role: 'process', prop: 'pc', place: 0, x: 0, z: 60, addr: '10.1.0.11' },
      { id: 'a-router', label: 'Campus A router', role: 'communicate', prop: 'core-router', place: 0, x: 95, z: 60, addr: '10.1.0.1' },
      { id: 'p1', label: 'Provider router 1', role: 'communicate', prop: 'exchange', place: 1, x: 225, z: 60 },
      { id: 'p2', label: 'Provider router 2', role: 'communicate', prop: 'exchange', place: 1, x: 345, z: 60 },
      { id: 'b-router', label: 'Campus B router', role: 'communicate', prop: 'core-router', place: 2, x: 475, z: 60, addr: '10.2.0.1' },
      { id: 'b-server', label: 'Server at campus B', role: 'storage', prop: 'rack', place: 2, x: 570, z: 60, addr: '10.2.0.2' },
    ],
    links: [
      { from: 'a-pc', to: 'a-router', kind: 'cable' }, { from: 'a-router', to: 'p1', kind: 'fibre' }, { from: 'p1', to: 'p2', kind: 'fibre' },
      { from: 'p2', to: 'b-router', kind: 'fibre' }, { from: 'b-router', to: 'b-server', kind: 'cable' },
    ],
    layers: [
      { id: 'devices', title: 'Two sites and the middle',
        text: 'A wide area network (WAN) links separate LANs across towns or cities — like two school campuses or bank branches. Telecom providers own and run the long-distance middle.',
        why: 'You cannot lay your own cable across public streets, so organisations link via providers.' },
      { id: 'cables', title: 'Fibre between the sites',
        text: 'Inside each campus, blue copper cables work well over short distances. Between sites, yellow optical fibre carries pulses of laser light much farther with minimal loss.',
        why: 'Notice copper Ethernet inside the buildings switching to yellow glass fibre across the city.' },
      { id: 'addresses', title: 'Each site has its own network',
        text: 'Campus A uses 10.1.0.x while Campus B uses 10.2.0.x. Each campus router watches for addresses in the other range and forwards them across the WAN link.',
        why: 'Distinct address prefixes let routers tell local traffic apart from remote-site traffic.' },
      { id: 'packets', title: 'A private line, or a tunnel',
        text: 'Packets ride copper to the edge router, turn into laser light across the provider\'s fibre exchanges, and arrive at Campus B\'s server. A VPN encrypts them if crossing shared lines.',
        why: 'Watch orange copper packets shift to golden light pulses across the provider backbone.' },
    ],
    trip: ['a-pc', 'a-router', 'p1', 'p2', 'b-router', 'b-server'],
  },
  {
    id: 'internet', title: 'The internet', size: 'a network of networks',
    summary: 'Thousands of networks, joined at exchange points, from your home to a data centre.',
    places: ['Your home', 'Your provider', 'An exchange point', 'A data centre'],
    nodes: [
      { id: 'home', label: 'Home router', role: 'communicate', prop: 'router', place: 0, x: 0, z: 55, addr: 'one public address' },
      { id: 'isp1', label: 'Your provider', role: 'communicate', prop: 'exchange', place: 1, x: 120, z: 55 },
      { id: 'ixp', label: 'Exchange point', role: 'communicate', prop: 'datacentre', place: 2, x: 250, z: 55 },
      { id: 'isp2', label: 'Another provider', role: 'communicate', prop: 'exchange', place: 2, x: 370, z: -5 },
      { id: 'dc', label: 'Data centre', role: 'process', prop: 'datacentre', place: 3, x: 500, z: 55, addr: 'a public address' },
    ],
    links: [
      { from: 'home', to: 'isp1', kind: 'fibre' }, { from: 'isp1', to: 'ixp', kind: 'fibre' }, { from: 'ixp', to: 'isp2', kind: 'fibre' }, { from: 'isp2', to: 'dc', kind: 'fibre' },
    ],
    layers: [
      { id: 'devices', title: 'A network of networks',
        text: 'The internet is not owned by one company. It is thousands of independent networks — homes, schools, providers and data centres — agreeing to pass each other\'s packets along.',
        why: 'Shared open standards (IP) let every independent network speak the same language.' },
      { id: 'cables', title: 'Mostly glass',
        text: 'High-capacity optical fibre connects providers, exchange points and data centres across land and seabed. Your home line is only the final local link into this glass web.',
        why: 'Glass fibre carries huge streams of simultaneous traffic using flashes of light.' },
      { id: 'addresses', title: 'Public addresses are unique',
        text: 'While private addresses repeat inside different homes, every public IP address on the open internet is globally unique so routers everywhere know which network owns it.',
        why: 'Your home router shares one public address for all the devices inside your house.' },
      { id: 'packets', title: 'Passing the packet along',
        text: 'Your provider hands your packet to another network at an Internet Exchange Point (IXP), a shared meeting building where networks interconnect directly, before reaching the data centre.',
        why: 'Exchange points keep traffic fast and local instead of detouring around the globe.' },
    ],
    trip: ['home', 'isp1', 'ixp', 'isp2', 'dc'],
  },
  {
    id: 'undersea', title: 'Under the sea', size: 'a sketch of the cables between continents',
    summary: 'Eight example routes that join the continents. Simplified, not to scale, not real cables.',
    places: ['North America', 'Europe', 'Africa', 'South-East Asia', 'Australia'],
    nodes: [
      { id: 'na', label: 'Landing station', role: 'communicate', prop: 'landing', place: 0, x: 0, z: 0 },
      { id: 'eu', label: 'Landing station', role: 'communicate', prop: 'landing', place: 1, x: 205, z: -85 },
      { id: 'af', label: 'Landing station', role: 'communicate', prop: 'landing', place: 2, x: 205, z: 115 },
      { id: 'as', label: 'Landing station', role: 'communicate', prop: 'landing', place: 3, x: 410, z: -10 },
      { id: 'au', label: 'Landing station', role: 'communicate', prop: 'landing', place: 4, x: 410, z: 135 },
    ],
    links: [
      { from: 'na', to: 'eu', kind: 'fibre' }, { from: 'na', to: 'as', kind: 'fibre' }, { from: 'eu', to: 'af', kind: 'fibre' }, { from: 'eu', to: 'as', kind: 'fibre' },
      { from: 'af', to: 'as', kind: 'fibre' }, { from: 'as', to: 'au', kind: 'fibre' }, { from: 'na', to: 'af', kind: 'fibre' }, { from: 'af', to: 'au', kind: 'fibre' },
    ],
    layers: [
      { id: 'devices', title: 'Where the cables come ashore',
        text: 'Each green land tile stands for a continent with a coastal landing station where submarine fibres meet inland networks. This sketch shows connectivity, not real geography.',
        why: 'Almost every international video call and website crosses coastal stations like these.' },
      { id: 'cables', title: 'Eight example routes',
        text: 'Most global internet data crosses oceans inside armoured fibre cables resting on the seabed. This simplified sketch draws eight example routes (not real cables) to show how multiple paths create a resilient mesh.',
        why: 'Redundant seabed routes keep continents online even when a ship anchor severs one cable.' },
      { id: 'packets', title: 'A message takes the shortest road it can',
        text: 'Packets from South-East Asia to North America can travel via Europe or hop directly across the ocean. If one cable breaks, routers automatically steer light pulses onto another path.',
        why: 'Watch the golden optical light pulses stream along the seabed from landing station to landing station.' },
    ],
    trip: ['as', 'eu', 'na'],
    ground: 'sea',
  },
];

export const sceneById = (id: string) => SCENES.find((s) => s.id === id);
