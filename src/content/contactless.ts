import type { Device, Part, Role, Source } from './types.ts';

const reference = (name: string, url: string): Source => ({ name, url });
export const references = {
  card: reference('CR80 card dimensions', 'https://shopnfc.com/en/nfc-kits/361-kit-of-nfc-cards.html'),
  desfire: reference('NXP MIFARE DESFire EV3', 'https://www.nxp.com/products/MF3DHx3'),
  badge: reference('HID ISOProx II', 'https://www.hidglobal.com/products/1386'),
  clock: reference('HID ThinLine II reader', 'https://www.hidglobal.com/products/5395'),
  sticker: reference('NTAG213 label dimensions', 'https://shopnfc.com/en/nfc-stickers/892-nfc-label-ntag213-in-black-pet-25mm-round.html'),
  ntag: reference('NXP NTAG213 data sheet', 'https://www.nxp.com/docs/en/data-sheet/NTAG213_215_216.pdf'),
  uhf: reference('Avery Dennison AD Dogbone U9', 'https://rfid.averydennison.com/en/home/product-finder/dogbone.html'),
  rain: reference('Impinj RAIN RFID operation', 'https://www.impinj.com/products/technology/how-do-rain-rfid-systems-work'),
  lock: reference('ASSA ABLOY Aperio C100 single-knob dimensions', 'https://www.assaabloy.com/dk/da/documents/support-og-kontakt/downloads/product-sheets/access-control/aperio/datasheet-aperio-c100-euro-single.pdf'),
};

export type ContactDevice = 'nfc-card' | 'lf-badge' | 'nfc-sticker' | 'uhf-inlay' | 'smart-lock';
type Piece = [id: string, name: string, role: Role, plain: string, example: string];
interface Spec {
  id: ContactDevice; name: string; product: string; size: string; blurb: string; sources: Source[]; pieces: Piece[];
}

const specs: Spec[] = [
  { id: 'nfc-card', name: 'Contactless smart card', product: 'DESFire EV3 · 13.56 MHz', size: '85.60 × 53.98 × 0.76 mm',
    blurb: 'Lift the laminate to find the loop antenna and secure chip in a wallet-sized access or transit pass.',
    sources: [references.card, references.desfire], pieces: [
      ['face', 'Printed overlay', 'power', 'Two laminated faces protect the inlay and carry the printed design.', 'The print can show a campus name or transit network.'],
      ['coil', 'Loop antenna', 'communicate', 'The flat winding collects energy from a nearby reader and couples the chip’s reply back to it.', 'A pass can work through a thin plastic wallet.'],
      ['chip', 'Secure IC', 'process', 'The chip authenticates a compatible reader and manages application data in protected memory.', 'A transit validator can check a pass before admitting a rider.'],
      ['core', 'Inlay carrier', 'power', 'A thin insulating sheet holds the antenna and chip in position inside the laminated card.', 'The carrier keeps the winding flat when the card is handled.'],
    ] },
  { id: 'lf-badge', name: 'Proximity ID badge', product: 'HID ISOProx II · 125 kHz', size: 'about 85.6 × 54.0 × 0.76 mm',
    blurb: 'See the many-turn wire coil inside a low-frequency staff badge.', sources: [references.badge, references.clock], pieces: [
      ['face', 'Badge skins', 'power', 'Printable plastic faces enclose the badge electronics.', 'The office can print a photograph on the outside.'],
      ['coil', 'Wire winding', 'communicate', 'A winding of fine insulated wire couples to the magnetic field of a compatible low-frequency reader.', 'A staff badge responds near a 125 kHz wall reader.'],
      ['chip', 'Proximity IC', 'process', 'The passive chip returns its encoded credential when the reader supplies energy.', 'Attendance software associates the returned code with a staff record.'],
      ['core', 'Card core', 'power', 'The core supports the wire and keeps the assembly thin enough for a badge holder.', 'It protects the winding when the badge slides into its sleeve.'],
    ] },
  { id: 'nfc-sticker', name: 'NFC sticker', product: 'NTAG213 · 13.56 MHz', size: '25 mm disc · 21 mm antenna',
    blurb: 'Peel back a round NFC label to see its etched copper loop and tiny memory chip.', sources: [references.sticker, references.ntag], pieces: [
      ['face', 'Face film', 'power', 'A thin cover protects the etched inlay.', 'The exposed side marks the spot to tap on an exhibit.'],
      ['coil', 'Etched loop', 'communicate', 'Copper tracks on the PET carrier form a flat spiral antenna.', 'A nearby phone supplies the energy needed for a read.'],
      ['chip', 'Tag IC', 'storage', 'The NTAG213 has 144 bytes of user memory. A short web address fits in an NFC data record.', 'A museum tag can hold the address of an audio guide.'],
      ['core', 'Adhesive carrier', 'power', 'A thin PET substrate supports the copper, with adhesive underneath for mounting.', 'It sticks the tag to an exhibit panel.'],
    ] },
  { id: 'uhf-inlay', name: 'UHF inventory tag', product: 'AD Dogbone U9 · RAIN RFID', size: '97 × 27 mm die cut · 94 × 24 mm antenna',
    blurb: 'Separate the radio antenna from the label on a carton or race bib.', sources: [references.uhf, references.rain], pieces: [
      ['face', 'Printable label', 'power', 'A label converter can add a printable face over the RFID inlay.', 'A parcel can carry a visible barcode and a radio tag together.'],
      ['coil', 'Dipole antenna', 'communicate', 'Two wide metal arms feed the central chip. The chip changes the reflected radio signal to send its reply.', 'A warehouse reader can identify a tagged carton at a distance.'],
      ['chip', 'UCODE 9 IC', 'storage', 'This passive chip stores the item’s electronic product code and responds to a UHF inventory query.', 'The timing system can associate a race bib’s code with a runner.'],
      ['core', 'Inlay carrier', 'power', 'The thin substrate supports the patterned antenna and its chip attachment.', 'It holds the long antenna flat against cardboard.'],
    ] },
  { id: 'smart-lock', name: 'Contactless door cylinder', product: 'Aperio C100 reference', size: '44 mm long × 32 mm diameter reader knob',
    blurb: 'Open an electronic cylinder and trace the path from a credential read to mechanical engagement.', sources: [references.lock], pieces: [
      ['cap', 'Reader cap', 'power', 'The front cover lets the reader field reach a card held near the knob.', 'A visitor presents the card to the end of the knob.'],
      ['reader', 'Reader board', 'communicate', 'The antenna exchanges data with a compatible credential. Reader electronics pass the result to the access system.', 'A configured access card can request entry to the room.'],
      ['cell', 'CR2 battery', 'power', 'A replaceable lithium cell supplies the reader and the electronic locking mechanism.', 'The cylinder can operate without a power cable through the door.'],
      ['shell', 'Knob sleeve', 'power', 'The metal sleeve surrounds the battery and transfers the user’s turning motion.', 'After approval, a person still turns the knob.'],
      ['cam', 'Cylinder cam', 'output', 'When the mechanism engages, rotation is transmitted to the cam that operates the door hardware.', 'Turning an authorized knob moves the lock mechanism.'],
      ['body', 'Cylinder body', 'power', 'The profiled housing locates the cylinder in the door and supports its moving parts.', 'The body stays fixed while the cam turns.'],
    ] },
];

export const contactDevices: (Device & { id: ContactDevice })[] = specs.map(s => {
  const parts = s.pieces.map(([id]) => s.id + '-' + id);
  return { id: s.id, name: s.name, product: s.product, blurb: s.blurb,
    size: { text: s.size, source: s.sources[0]!.name }, parts, layers: parts.map(id => [id]),
    labelled: parts.slice(0, 5), first: parts[1]!, view: [0.48, 1, 0.85] };
});
export const contactParts: Part[] = specs.flatMap(s => s.pieces.map(([id, name, role, plain, example]) => ({
  id: s.id + '-' + id, name, role, plain, example, topic: role === 'communicate' ? 'Networks and the internet' : 'How it fits together',
  closeup: ['chip', 'coil', 'reader'].includes(id) ? 'contactless' : undefined,
  specs: { 'Assembled size': s.size, 'Model': 'Reference exterior dimensions with illustrative internal geometry.' }, sources: s.sources,
})));
export function isContactDevice(id: string): id is ContactDevice { return specs.some(s => s.id === id); }

export interface ContactCase {
  id: string; title: string; reader: string; carrier: string; device: Exclude<ContactDevice, 'smart-lock'>;
  band: string; gap: number; query: string; reply: string; result: string; outcome: string; sources: Source[];
  readAction: string; applyAction: string; received: [string, string]; display: string; record: [string, string][];
}
export function exampleGap(c: ContactCase, step: number) {
  return c.gap + (step === 0 ? (c.device === 'uhf-inlay' ? 130 : 70) : 0);
}
// Gap is an example face-to-face separation in millimetres, not a maximum read range.
export const contactCases: ContactCase[] = [
  { id: 'door', title: 'Door access', reader: 'Door cylinder', carrier: 'Access card', device: 'nfc-card', band: 'HF · 13.56 MHz', gap: 24,
    query: 'The cylinder powers the card and challenges it to prove it holds the enrolled credential for Lab 2.',
    readAction: 'Authenticate the card', received: ['Card response', 'Authentication proof verified'],
    reply: 'The card returns its proof. The access controller verifies it, finds permission for Lab 2 and engages the knob. The door is still closed.',
    applyAction: 'Turn knob and open door', result: 'Lab 2 opens', display: 'Door controller', record: [['Permission','Lab 2 granted'],['Door','Open']],
    outcome: 'Turning the engaged knob rotates the cam and releases the latch. The door swings open.', sources: [references.lock, references.desfire] },
  { id: 'attendance', title: 'Staff check-in', reader: 'Proximity reader', carrier: 'Staff badge', device: 'lf-badge', band: 'LF · 125 kHz', gap: 65,
    query: 'The wall reader energizes the badge. The attendance terminal is waiting for a credential code.',
    readAction: 'Read the badge code', received: ['Badge code', '041'],
    reply: 'The badge returns code 041. The terminal matches it to staff member S-12 and supplies the local time, 08:42.',
    applyAction: 'Record check-in', result: 'Check-in recorded', display: 'Attendance log', record: [['Staff','S-12'],['Badge','041'],['Clock-in','08:42']],
    outcome: 'The attendance application adds one clock-in entry for S-12 at 08:42.', sources: [references.clock, references.badge] },
  { id: 'transit', title: 'Transit fare', reader: 'Fare validator', carrier: 'Transit pass', device: 'nfc-card', band: 'HF · 13.56 MHz', gap: 30,
    query: 'The validator selects the pass’s transit application and requests its remaining trips in an authenticated exchange.',
    readAction: 'Read the trip balance', received: ['Pass balance','3 trips'],
    reply: 'Pass T-14 reports three trips remaining. The validator now has enough information to charge one boarding.',
    applyAction: 'Use one trip', result: 'Boarding accepted', display: 'Fare receipt', record: [['Pass','T-14'],['Trips used','1'],['Trips left','2']],
    outcome: 'The validator commits the updated balance to the pass and displays boarding approval. Three trips become two.', sources: [references.desfire] },
  { id: 'museum', title: 'Museum audio guide', reader: 'NFC phone', carrier: 'Exhibit sticker', device: 'nfc-sticker', band: 'NFC · 13.56 MHz', gap: 15,
    query: 'The phone powers the sticker and requests the NFC record for exhibit 12.',
    readAction: 'Read the exhibit link', received: ['NFC link','museum.example/guide/12'],
    reply: 'The sticker returns the exhibit’s web address. The phone presents the link for the visitor to open.',
    applyAction: 'Open the exhibit guide', result: 'Exhibit 12 opens', display: 'Museum guide', record: [['Exhibit 12','The bronze bell'],['Guide transcript','The bell vibrates when struck. Its shape determines which tones ring out.']],
    outcome: 'Opening the link displays the bronze bell guide on the phone. The example guide includes a transcript.', sources: [references.ntag, references.sticker] },
  { id: 'warehouse', title: 'Warehouse inventory', reader: 'Portal antenna', carrier: 'Carton label', device: 'uhf-inlay', band: 'UHF · 860–960 MHz', gap: 600,
    query: 'The reader at Dock 2 sends an inventory query as the carton reaches the portal.',
    readAction: 'Read the carton tag', received: ['EPC suffix','0427'],
    reply: 'The tag backscatters its electronic product code. The receiving system matches the code ending in 0427 to carton C-427.',
    applyAction: 'Receive the carton', result: 'Carton received', display: 'Receiving log', record: [['Carton','C-427'],['Location','Dock 2'],['Received','1 carton']],
    outcome: 'The carton moves through Dock 2. The inventory application posts its receipt and changes the delivery count from zero to one.', sources: [references.uhf, references.rain] },
  { id: 'race', title: 'Race timing', reader: 'Timing antenna', carrier: 'Bib tag', device: 'uhf-inlay', band: 'UHF · 860–960 MHz', gap: 450,
    query: 'The reader at the 5 km checkpoint interrogates the bib tag as the runner crosses the timing line.',
    readAction: 'Capture the bib read', received: ['EPC suffix','9A17'],
    reply: 'The tag returns its code. The timing reader timestamps the crossing at 00:24:18, and the timing application matches code 9A17 to bib 208.',
    applyAction: 'Save the 5 km split', result: 'Split time recorded', display: 'Checkpoint results', record: [['Bib','208'],['Checkpoint','5 km'],['Split','00:24:18']],
    outcome: 'Bib 208 continues past the line. The results entry uses the time captured when the reader saw the tag.', sources: [references.uhf, references.rain] },
];
