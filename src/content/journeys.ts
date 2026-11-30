// Journeys (SPEC section 4, M2): one everyday action followed step by step, from a finger to a data centre and back.
// Plain words, no invented numbers (no times or speeds). Each step names where it happens, what signal travels, and why it matters.
import type { Placed } from './props.ts';
import type { Role, Topic } from './types.ts';

/** What carries the signal on a step, so the 3D board draws the matching medium (bus, cable, fibre, radio or near-field). */
export type LinkMedium = 'bus' | 'cable' | 'fibre' | 'radio' | 'field';

/** A thing on the journey's board: a part inside a device, a device, or a building. */
export interface JNode extends Placed {
  id: string;
  label: string;
  role: Role;
  /** Which place (a plate on the board) it stands in. */
  place: number;
  /** Position on the board (board units; x runs along the trip, z across it). */
  x: number;
  z: number;
  /** The same part in a device's anatomy, if it has one. */
  part?: { device: string; part: string };
}

export interface JStep {
  place: number;
  title: string;
  text: string;
  /** The packet moves from one thing to the next (the same id twice: work happens in one place). */
  from: string;
  to: string;
  /** Medium style for the 3D conduit & packet animation. */
  kind?: LinkMedium;
  /** Short name of what moves along the path right now (shown on the map pill and narration badge). */
  signal?: string;
  /** One crisp takeaway explaining why this step matters. */
  why?: string;
}

export interface Journey {
  id: string;
  title: string;
  topic: Topic;
  summary: string;
  places: string[];
  nodes: JNode[];
  steps: JStep[];
}

export const JOURNEYS: Journey[] = [
  {
    id: 'press-a-key', title: 'Press a key', topic: 'Input and output',
    summary: 'From your finger on the keyboard to a letter on the screen, inside one laptop.',
    places: ['Inside the laptop'],
    nodes: [
      { id: 'kb', label: 'Keyboard', role: 'input', prop: 'keyboard', place: 0, x: 0, z: 65, part: { device: 'laptop', part: 'lap-keyboard' } },
      { id: 'kchip', label: 'Keyboard chip', role: 'process', prop: 'chip', place: 0, x: 85, z: 65 },
      { id: 'cpu', label: 'CPU', role: 'process', prop: 'soc', place: 0, x: 170, z: 20, part: { device: 'laptop', part: 'lap-cpu' } },
      { id: 'ram', label: 'RAM', role: 'memory', prop: 'ram', place: 0, x: 170, z: -60, part: { device: 'laptop', part: 'lap-ram' } },
      { id: 'gpu', label: 'Graphics', role: 'process', prop: 'gpu', place: 0, x: 260, z: 20 },
      { id: 'screen', label: 'Screen', role: 'output', prop: 'screen', place: 0, x: 350, z: -15, part: { device: 'laptop', part: 'lap-screen' } },
    ],
    steps: [
      { place: 0, from: 'kb', to: 'kb', kind: 'bus', signal: 'Key switch closes', title: 'You press A',
        text: 'Under the keycap, two thin conductive layers press together and complete a tiny electrical circuit. The keyboard is an input device: it turns physical movement into an electrical signal.',
        why: 'Every key sits on a row-and-column grid so the laptop can tell which exact switch closed.' },
      { place: 0, from: 'kb', to: 'kchip', kind: 'bus', signal: 'Key scan code', title: 'A chip notices which key',
        text: 'A small controller chip scans the key grid constantly and detects the closed A switch. It converts that position into a numeric scan code and sends an alert down the ribbon cable.',
        why: 'Offloading key scanning to its own tiny chip leaves the main CPU free for your apps.' },
      { place: 0, from: 'kchip', to: 'cpu', kind: 'bus', signal: 'Interrupt + code', title: 'The code reaches the CPU',
        text: 'An interrupt tells the CPU to pause briefly and read the scan code. The operating system translates the code into the letter A (checking whether Shift is held) and hands it to your app.',
        why: 'The same physical key produces different characters depending on your keyboard layout.' },
      { place: 0, from: 'cpu', to: 'ram', kind: 'bus', signal: 'Memory write', title: 'The letter goes into memory',
        text: 'Your open document lives in RAM, the fast working memory, so the CPU adds the letter A there. It is not yet written to permanent storage until you or the app saves.',
        why: 'RAM is volatile: if power cuts before saving, changes held only here disappear.' },
      { place: 0, from: 'ram', to: 'gpu', kind: 'bus', signal: 'Font + layout data', title: 'Graphics works out the picture',
        text: 'The graphics processor reads the updated text and font shapes from memory and calculates the exact colour of every tiny pixel needed to draw the letter A.',
        why: 'Drawing smooth curves on a grid of square pixels is handled by dedicated graphics circuits.' },
      { place: 0, from: 'gpu', to: 'screen', kind: 'bus', signal: 'Video frame signal', title: 'You see the letter',
        text: 'The finished frame travels through the display cable to the screen, which lights those pixels so an A appears. The screen is an output device: it turns numbers back into light.',
        why: 'This whole input-process-memory-output loop finishes faster than a blink.' },
    ],
  },
  {
    id: 'save-a-photo', title: 'Save a photo to the cloud', topic: 'Memory and storage',
    summary: 'From the camera to your phone\'s storage, then over Wi-Fi to a data centre far away.',
    places: ['Inside your phone', 'Your home', 'Your internet provider', 'A data centre'],
    nodes: [
      { id: 'cam', label: 'Camera', role: 'input', prop: 'camera', place: 0, x: 0, z: 45, part: { device: 'iphone', part: 'phone-camera' } },
      { id: 'proc', label: 'Processor', role: 'process', prop: 'soc', place: 0, x: 80, z: -5, part: { device: 'iphone', part: 'phone-board' } },
      { id: 'store', label: 'Phone storage', role: 'storage', prop: 'flash', place: 0, x: 80, z: 90 },
      { id: 'router', label: 'Wi-Fi router', role: 'communicate', prop: 'router', place: 1, x: 215, z: 45, part: { device: 'router', part: 'rt-antenna' } },
      { id: 'isp', label: 'Internet provider', role: 'communicate', prop: 'exchange', place: 2, x: 340, z: 45 },
      { id: 'server', label: 'Cloud server', role: 'process', prop: 'rack', place: 3, x: 475, z: -5 },
      { id: 'cloud', label: 'Cloud storage', role: 'storage', prop: 'storage', place: 3, x: 475, z: 95 },
    ],
    steps: [
      { place: 0, from: 'cam', to: 'proc', kind: 'bus', signal: 'Raw sensor numbers', title: 'Light becomes numbers',
        text: 'Light passes through the lens onto millions of tiny light-sensing cells on the camera sensor, which turn brightness and colour into numbers. The processor cleans up noise and packs them into an image file.',
        why: 'Every digital photo is simply a huge grid of numbers describing pixel colours.' },
      { place: 0, from: 'proc', to: 'store', kind: 'bus', signal: 'Compressed image file', title: 'Saved on the phone',
        text: 'The processor writes the photo into the phone\'s flash storage chip. Unlike RAM, flash keeps your picture safely even when the phone is turned off.',
        why: 'Saving locally first ensures you never lose a photo when you have no signal.' },
      { place: 1, from: 'store', to: 'router', kind: 'radio', signal: 'Encrypted Wi-Fi waves', title: 'A copy leaves by Wi-Fi',
        text: 'Your cloud backup app splits a copy of the photo into small encrypted packets. The phone\'s Wi-Fi antenna transmits them as radio waves across the room to your home router.',
        why: 'Encryption scrambles the packets so nobody nearby can view your photo over the air.' },
      { place: 2, from: 'router', to: 'isp', kind: 'fibre', signal: 'Fibre light pulses', title: 'Into the internet',
        text: 'Your router sends the packets out over your home cable or fibre line to your internet provider\'s local exchange building, which links your street to wider networks.',
        why: 'Your home router is the gateway between your private home Wi-Fi and the public internet.' },
      { place: 3, from: 'isp', to: 'server', kind: 'fibre', signal: 'Routed data packets', title: 'It reaches a data centre',
        text: 'Routers across the internet forward the packets along optical fibres until they arrive at the cloud provider\'s data centre: a secure building packed with racks of servers.',
        why: '"The cloud" is not in the sky — it is real servers running inside real data centres.' },
      { place: 3, from: 'server', to: 'cloud', kind: 'cable', signal: 'Replicated file blocks', title: 'Saved again, far away',
        text: 'A cloud server verifies your account and writes the photo onto its storage cabinets, usually copying it across more than one drive so a single failed drive cannot destroy it.',
        why: 'Storing extra copies on separate drives protects your memories against hardware failure.' },
      { place: 0, from: 'server', to: 'proc', kind: 'radio', signal: 'Backup confirmation', title: 'Your phone gets a tick',
        text: 'The cloud server sends back a short confirmation message, and your phone marks the photo as backed up. Any other device signed into your account can now fetch it.',
        why: 'Two-way confirmations let apps retry automatically if the connection drops mid-upload.' },
    ],
  },
  {
    id: 'open-a-website', title: 'Open a website', topic: 'Networks and the internet',
    summary: 'From pressing Enter to a page on your screen: Wi-Fi, your provider, DNS, a web server, and back.',
    places: ['Inside the laptop', 'Your home', 'Your internet provider', 'The internet', 'A data centre'],
    nodes: [
      { id: 'kb', label: 'Keyboard', role: 'input', prop: 'keyboard', place: 0, x: 0, z: 75, part: { device: 'laptop', part: 'lap-keyboard' } },
      { id: 'cpu', label: 'CPU', role: 'process', prop: 'soc', place: 0, x: 70, z: 20, part: { device: 'laptop', part: 'lap-cpu' } },
      { id: 'screen', label: 'Screen', role: 'output', prop: 'screen', place: 0, x: 0, z: -40, part: { device: 'laptop', part: 'lap-screen' } },
      { id: 'wifi', label: 'Wi-Fi card', role: 'communicate', prop: 'wifi-card', place: 0, x: 140, z: 40, part: { device: 'laptop', part: 'lap-wifi' } },
      { id: 'router', label: 'Wi-Fi router', role: 'communicate', prop: 'router', place: 1, x: 265, z: 40, part: { device: 'router', part: 'rt-antenna' } },
      { id: 'isp', label: 'Internet provider', role: 'communicate', prop: 'exchange', place: 2, x: 390, z: 40 },
      { id: 'dns', label: 'DNS server', role: 'communicate', prop: 'rack', place: 3, x: 515, z: -20 },
      { id: 'web', label: 'Web server', role: 'process', prop: 'rack', place: 4, x: 645, z: 25 },
      { id: 'disk', label: 'Storage', role: 'storage', prop: 'storage', place: 4, x: 645, z: 115 },
    ],
    steps: [
      { place: 0, from: 'kb', to: 'cpu', kind: 'bus', signal: 'Web address text', title: 'You type the address',
        text: 'You type www.wikipedia.org and press Enter. Your browser on the CPU reads the web address and prepares a request for that page.',
        why: 'A URL names both the server you want and the specific page on it.' },
      { place: 0, from: 'cpu', to: 'wifi', kind: 'bus', signal: 'Request packets', title: 'The request is ready',
        text: 'The CPU packages the request into small network packets, each carrying a destination label, and passes them to the laptop\'s Wi-Fi card.',
        why: 'Cutting messages into standard packets lets many apps share one connection at once.' },
      { place: 1, from: 'wifi', to: 'router', kind: 'radio', signal: 'Wi-Fi radio waves', title: 'Radio to the router',
        text: 'The Wi-Fi card turns those digital packets into radio waves and beams them through the air. Your home router\'s antennas receive them.',
        why: 'Wi-Fi lets laptops move freely around a room without trailing a network cable.' },
      { place: 2, from: 'router', to: 'isp', kind: 'fibre', signal: 'Uplink fibre light', title: 'Out of your home',
        text: 'The router sees the destination is outside your home and forwards the packets down your provider\'s cable or fibre line.',
        why: 'Your ISP connects your home network to the wider global internet.' },
      { place: 3, from: 'isp', to: 'dns', kind: 'fibre', signal: 'DNS name lookup', title: 'A DNS server finds the address',
        text: 'Networks route by numeric IP addresses, not human words. A DNS server acts like an internet phone book, looking up the numeric address for www.wikipedia.org.',
        why: 'Without DNS, you would have to memorise long strings of numbers for every site.' },
      { place: 4, from: 'dns', to: 'web', kind: 'fibre', signal: 'HTTPS page request', title: 'The request reaches the web server',
        text: 'Armed with the numeric address, your encrypted HTTPS request travels over fibre backbones to the data centre housing the website\'s servers.',
        why: 'HTTPS keeps both your request and the page private as they cross public networks.' },
      { place: 4, from: 'web', to: 'disk', kind: 'cable', signal: 'Read page & images', title: 'The server finds the page',
        text: 'The web server fetches the page\'s HTML text, styles and images from its storage array and prepares them as a stream of reply packets.',
        why: 'One web page is often built from dozens of separate files sent back together.' },
      { place: 1, from: 'web', to: 'router', kind: 'fibre', signal: 'Reply page packets', title: 'The page comes back',
        text: 'The reply packets race back across fibre links through your internet provider to your home router, then hop over Wi-Fi into your laptop.',
        why: 'Each reply packet carries your router\'s public address so it finds its way home.' },
      { place: 0, from: 'cpu', to: 'screen', kind: 'bus', signal: 'Rendered web page', title: 'You see the page',
        text: 'Your browser reassembles the packets in order, turns the HTML and images into pixels, and displays the finished website on your screen.',
        why: 'Opening a single link exercises hardware inside your laptop and servers across the world.' },
    ],
  },
  {
    id: 'pay-with-qr', title: 'Pay with a QR code', topic: 'Networks and the internet',
    summary: 'From pointing your camera at a shop\'s code to "payment received" on the shop\'s phone.',
    places: ['Inside your phone', 'The mobile network', 'Your bank\'s data centre', 'The shop'],
    nodes: [
      { id: 'cam', label: 'Camera', role: 'input', prop: 'camera', place: 0, x: 0, z: 45, part: { device: 'galaxy', part: 'phone-camera' } },
      { id: 'proc', label: 'Banking app', role: 'process', prop: 'soc', place: 0, x: 85, z: 45, part: { device: 'galaxy', part: 'phone-board' } },
      { id: 'tower', label: 'Phone tower', role: 'communicate', prop: 'mast', place: 1, x: 225, z: 45 },
      { id: 'bank', label: 'Bank server', role: 'process', prop: 'rack', place: 2, x: 360, z: 15 },
      { id: 'ledger', label: 'Accounts', role: 'storage', prop: 'storage', place: 2, x: 360, z: 105 },
      { id: 'shop', label: 'Shop\'s phone', role: 'output', prop: 'phone', place: 3, x: 495, z: 45 },
    ],
    steps: [
      { place: 0, from: 'cam', to: 'proc', kind: 'bus', signal: 'Decoded QR text', title: 'The camera reads the code',
        text: 'You point your camera at the shop\'s printed QR code. Its black-and-white grid encodes the shop\'s account identifier so the banking app can read it without typos.',
        why: 'A QR code is just machine-readable text — the money itself never lives in the sticker.' },
      { place: 0, from: 'proc', to: 'proc', kind: 'bus', signal: 'PIN / biometric check', title: 'You confirm',
        text: 'The banking app shows the shop\'s name so you can check it matches the sign on the counter. You enter the amount and approve with your PIN or fingerprint.',
        why: 'Checking the recipient name before confirming protects you from tampered QR stickers.' },
      { place: 1, from: 'proc', to: 'tower', kind: 'radio', signal: 'Encrypted 4G/5G radio', title: 'Off to the bank',
        text: 'Your phone encrypts the signed payment instruction and beams it by cellular radio to the nearest mobile tower (or over local Wi-Fi).',
        why: 'End-to-end encryption prevents anyone listening on the radio channel from reading or changing the amount.' },
      { place: 2, from: 'tower', to: 'bank', kind: 'fibre', signal: 'Payment request', title: 'The bank checks',
        text: 'The mobile network routes the request over fibre to your bank\'s data centre. The bank server verifies your identity, signature and available balance.',
        why: 'Your bank\'s server — never the phone alone — is the authority that approves a transfer.' },
      { place: 2, from: 'bank', to: 'ledger', kind: 'cable', signal: 'Atomic ledger update', title: 'The money moves',
        text: 'The bank updates its central accounts database in one indivisible step: subtracting the amount from your balance and adding it to the shop\'s account.',
        why: 'Updating both balances together ensures money is never deducted without being credited.' },
      { place: 3, from: 'bank', to: 'shop', kind: 'radio', signal: 'Payment alert', title: 'The shop hears about it',
        text: 'The bank sends an instant notification across the network to the shop\'s phone or speaker box, which announces or displays "payment received".',
        why: 'The shop trusts its own bank alert rather than relying only on a screenshot on your screen.' },
      { place: 0, from: 'bank', to: 'proc', kind: 'radio', signal: 'Digital receipt', title: 'You get a receipt',
        text: 'At the same moment, the bank returns a digital receipt to your app showing the transaction ID, time and amount.',
        why: 'Both sides receive matching records straight from the bank\'s ledger.' },
    ],
  },
  {
    id: 'tap-to-pay', title: 'Tap to pay (NFC)', topic: 'Networks and the internet',
    summary: 'From holding your phone near a card reader to the beep: two coils, a secret code and your bank.',
    places: ['Inside your phone', 'The shop\'s card reader', 'Payment network and bank'],
    nodes: [
      { id: 'wallet', label: 'Wallet app', role: 'process', prop: 'chip', place: 0, x: 0, z: 65, part: { device: 'iphone', part: 'phone-board' } },
      { id: 'nfc', label: 'NFC chip', role: 'communicate', prop: 'chip', place: 0, x: 75, z: 65 },
      { id: 'pcoil', label: 'Phone\'s coil', role: 'communicate', prop: 'coil', place: 0, x: 145, z: 10 },
      { id: 'rcoil', label: 'Reader\'s coil', role: 'communicate', prop: 'coil', place: 1, x: 245, z: 10 },
      { id: 'reader', label: 'Card reader', role: 'output', prop: 'card-reader', place: 1, x: 320, z: 65 },
      { id: 'net', label: 'Payment network', role: 'communicate', prop: 'office', place: 2, x: 425, z: 65 },
      { id: 'bank', label: 'Bank server', role: 'process', prop: 'rack', place: 2, x: 515, z: 10 },
    ],
    steps: [
      { place: 0, from: 'wallet', to: 'wallet', kind: 'bus', signal: 'Biometric unlock', title: 'You wake the wallet',
        text: 'You unlock the phone with your face or fingerprint and bring it near the terminal. Your wallet stores a protected stand-in token instead of your real card number.',
        why: 'Using a stand-in token means the shop never sees or stores your actual bank card number.' },
      { place: 1, from: 'rcoil', to: 'pcoil', kind: 'field', signal: 'Near-field radio waves', title: 'The reader\'s field reaches your coil',
        text: 'The card reader creates a tiny magnetic radio field around its copper coil. When your phone\'s coil comes within a few centimetres, it picks up both power and signal by induction.',
        why: 'The ultra-short range is deliberate: a reader across the room cannot accidentally charge you.' },
      { place: 0, from: 'pcoil', to: 'nfc', kind: 'bus', signal: 'Reader challenge', title: 'The NFC chip wakes up',
        text: 'The phone\'s coil feeds the signal to the dedicated NFC controller chip, which decodes the reader\'s request for a payment credential.',
        why: 'Plastic contactless cards use this exact same coil-and-chip trick with no battery inside.' },
      { place: 0, from: 'nfc', to: 'wallet', kind: 'bus', signal: 'One-time cryptogram', title: 'The wallet makes a one-time code',
        text: 'A hardened secure element chip signs this single purchase with a fresh cryptographic code that works only once. Even if copied, that code cannot be replayed.',
        why: 'A unique code per tap stops card-skimming fraud.' },
      { place: 1, from: 'nfc', to: 'reader', kind: 'field', signal: 'Signed payment token', title: 'The code goes to the reader',
        text: 'The NFC chip sends the one-time token back across the tiny air gap to the card reader\'s coil. No Bluetooth pairing or Wi-Fi password is needed.',
        why: 'Two-way NFC communication completes in a fraction of a second.' },
      { place: 2, from: 'reader', to: 'net', kind: 'fibre', signal: 'Authorisation request', title: 'The reader asks the payment network',
        text: 'The shop\'s terminal sends the token, amount and shop ID over its internet link to the card payment network, which routes it to your issuing bank.',
        why: 'The payment network links millions of shops to thousands of different banks.' },
      { place: 2, from: 'net', to: 'bank', kind: 'fibre', signal: 'Balance & code check', title: 'Your bank decides',
        text: 'Your bank checks the one-time cryptographic signature and confirms you have enough funds, then replies with an approval or decline.',
        why: 'Only your bank holds the matching secret key to verify that one-time code.' },
      { place: 1, from: 'bank', to: 'reader', kind: 'fibre', signal: 'Approved response', title: 'The reader beeps',
        text: 'The approval travels back to the terminal, which beeps and shows a green tick while your phone gives a confirming tap.',
        why: 'The beep confirms the bank itself authorised the payment, not just the local tap.' },
    ],
  },
  {
    id: 'borrow-a-book', title: 'Borrow a library book (RFID)', topic: 'Input and output',
    summary: 'A tag with no battery wakes up at the desk and tells the library which book you are borrowing.',
    places: ['The book', 'The checkout desk', 'The library\'s computer'],
    nodes: [
      { id: 'tag', label: 'RFID tag', role: 'memory', prop: 'rfid-tag', place: 0, x: 0, z: 65 },
      { id: 'tcoil', label: 'Tag\'s aerial', role: 'communicate', prop: 'coil', place: 0, x: 80, z: 10 },
      { id: 'rcoil', label: 'Reader\'s aerial', role: 'communicate', prop: 'coil', place: 1, x: 185, z: 10 },
      { id: 'reader', label: 'RFID reader', role: 'input', prop: 'rfid-reader', place: 1, x: 260, z: 65 },
      { id: 'lib', label: 'Library computer', role: 'process', prop: 'tower-server', place: 2, x: 375, z: 10 },
      { id: 'cat', label: 'Catalogue', role: 'storage', prop: 'storage', place: 2, x: 375, z: 100 },
    ],
    steps: [
      { place: 1, from: 'reader', to: 'rcoil', kind: 'bus', signal: 'Radio field power', title: 'The desk makes a field',
        text: 'The checkout kiosk drives an antenna hidden under its flat pad, radiating a gentle continuous radio field waiting for tagged books.',
        why: 'The reader supplies all the energy so the tiny tag inside the book needs no battery.' },
      { place: 0, from: 'rcoil', to: 'tcoil', kind: 'field', signal: 'Induced radio energy', title: 'The book enters the field',
        text: 'You lay the book on the pad. The paper-thin foil antenna stuck inside the cover harvests a sliver of electrical power straight from the reader\'s radio waves.',
        why: 'Radio waves can pass right through paper and cardboard, unlike a barcode laser.' },
      { place: 0, from: 'tcoil', to: 'tag', kind: 'bus', signal: 'Chip power-up', title: 'The tag wakes up',
        text: 'This is a passive RFID tag: it stays completely dormant on the shelf and powers up its grain-sized microchip only while inside the desk\'s field.',
        why: 'With no battery to wear out, passive tags can last as long as the book itself.' },
      { place: 1, from: 'tag', to: 'reader', kind: 'field', signal: 'Unique book ID', title: 'It answers with its ID number',
        text: 'The awakened chip beams back its unique copy ID number. Because radio does not need line of sight, the pad can identify a whole stack of books at once.',
        why: 'The tag stores only an ID number — the full title and borrower live safely in the database.' },
      { place: 2, from: 'reader', to: 'lib', kind: 'cable', signal: 'Book + card IDs', title: 'The computer looks the number up',
        text: 'The checkout kiosk sends the book ID and your scanned library card number over a network cable to the library\'s server.',
        why: 'Separating the ID from the catalogue lets libraries update loan rules without rewriting every tag.' },
      { place: 2, from: 'lib', to: 'cat', kind: 'cable', signal: 'Loan record write', title: 'The catalogue is updated',
        text: 'The server marks that exact copy as borrowed by you with a return due date, so anyone searching the catalogue sees it is out on loan.',
        why: 'Central storage keeps every desk and online search screen showing the same stock.' },
      { place: 1, from: 'lib', to: 'reader', kind: 'cable', signal: 'Loan confirmed', title: 'The desk says "borrowed"',
        text: 'The kiosk displays a green tick, disarms the tag\'s security flag so the exit gate stays silent, and offers a receipt.',
        why: 'The same tiny RFID tag handles both fast checkout and exit-gate security.' },
    ],
  },
  {
    id: 'packet-trip', title: 'A packet\'s trip', topic: 'Networks and the internet',
    summary: 'How a web page is cut into packets, passed router to router, and put back together far away.',
    places: ['Your home', 'Your provider', 'Across the internet', 'The website\'s data centre'],
    nodes: [
      { id: 'laptop', label: 'Your laptop', role: 'process', prop: 'laptop', place: 0, x: 0, z: 55, part: { device: 'laptop', part: 'lap-wifi' } },
      { id: 'home', label: 'Home router', role: 'communicate', prop: 'router', place: 0, x: 115, z: 55, part: { device: 'router', part: 'rt-antenna' } },
      { id: 'isp', label: 'Provider\'s router', role: 'communicate', prop: 'core-router', place: 1, x: 245, z: 55 },
      { id: 'ra', label: 'Router A', role: 'communicate', prop: 'core-router', place: 2, x: 365, z: -5 },
      { id: 'rb', label: 'Router B', role: 'communicate', prop: 'core-router', place: 2, x: 480, z: -5 },
      { id: 'rc', label: 'Router C', role: 'communicate', prop: 'core-router', place: 2, x: 422, z: 110 },
      { id: 'dc', label: 'Web server', role: 'process', prop: 'rack', place: 3, x: 610, z: 55 },
    ],
    steps: [
      { place: 0, from: 'laptop', to: 'laptop', kind: 'bus', signal: 'Packet headers added', title: 'The request is cut into packets',
        text: 'Your laptop slices its message into small pieces called packets. Each packet gets a sequence number plus a header with two IP addresses: "from" and "to".',
        why: 'Small packets let thousands of conversations share the same cables without blocking each other.' },
      { place: 0, from: 'laptop', to: 'home', kind: 'radio', signal: 'Wi-Fi packets', title: 'First hop: your router',
        text: 'A hop is one jump from one network device to the next. Your packets make their first hop over Wi-Fi or Ethernet to your home router.',
        why: 'Your home router translates your private home address into your public internet address.' },
      { place: 1, from: 'home', to: 'isp', kind: 'fibre', signal: 'Fibre uplink packets', title: 'Second hop: your provider',
        text: 'Your home router forwards the packets to your internet provider\'s core router. It does not need a map of the whole world — only where to send the next hop.',
        why: 'Default gateways keep home routers simple while core routers handle global routes.' },
      { place: 2, from: 'isp', to: 'ra', kind: 'fibre', signal: 'IP header lookup', title: 'A router reads the label',
        text: 'Router A inspects only the destination IP address on the outer header, never the encrypted contents inside. Using its routing table, it picks the best outgoing link.',
        why: 'Checking only the address label lets core routers forward enormous streams of traffic.' },
      { place: 2, from: 'ra', to: 'rb', kind: 'fibre', signal: 'Backbone fibre hop', title: 'Hop after hop',
        text: 'Each router along the backbone makes its own independent next-hop decision, handing the packet closer to the destination network.',
        why: 'Because no single computer controls the whole path, the internet keeps working even when links fail.' },
      { place: 3, from: 'rb', to: 'dc', kind: 'fibre', signal: 'Final delivery hop', title: 'The last hop',
        text: 'The final router delivers the packets straight into the website\'s data centre and onto the waiting web server.',
        why: 'Even a short web request routinely crosses many independent routers.' },
      { place: 3, from: 'dc', to: 'dc', kind: 'bus', signal: 'Reassemble & check', title: 'Packets are put back in order',
        text: 'The server uses each packet\'s sequence number to rebuild the original message in exact order. If a packet was lost along the way, it asks for only that piece again.',
        why: 'Reliable protocols like TCP turn an unpredictable network into a lossless stream.' },
      { place: 2, from: 'dc', to: 'rc', kind: 'fibre', signal: 'Alternate return route', title: 'The reply takes another road',
        text: 'The server replies with its own packets. Because traffic shifts or links get busy, routers may steer the return packets through Router C instead.',
        why: 'Dynamic routing automatically routes around congestion and broken cables.' },
      { place: 0, from: 'rc', to: 'laptop', kind: 'radio', signal: 'Rebuilt web page', title: 'Home again',
        text: 'The reply packets reach your home router and hop onto your laptop, which sorts them by sequence number so the page renders cleanly.',
        why: 'Packets from a single page can travel completely different paths and still fit back together.' },
    ],
  },
  {
    id: 'cross-the-ocean', title: 'Across the ocean', topic: 'Networks and the internet',
    summary: 'How a message gets from one continent to another: light in glass, on the seabed.',
    places: ['A data centre', 'A landing station', 'The seabed', 'The far shore'],
    nodes: [
      { id: 'dc', label: 'Data centre', role: 'process', prop: 'datacentre', place: 0, x: 0, z: 55 },
      { id: 'land', label: 'Landing station', role: 'communicate', prop: 'landing', place: 1, x: 130, z: 55 },
      { id: 'cable', label: 'Cable on the seabed', role: 'communicate', prop: 'sea-cable', place: 2, x: 260, z: 55 },
      { id: 'rep', label: 'Repeater', role: 'power', prop: 'repeater', place: 2, x: 370, z: 55 },
      { id: 'land2', label: 'Landing station', role: 'communicate', prop: 'landing', place: 3, x: 500, z: 55 },
      { id: 'dc2', label: 'Data centre', role: 'process', prop: 'datacentre', place: 3, x: 605, z: 55 },
    ],
    steps: [
      { place: 0, from: 'dc', to: 'land', kind: 'fibre', signal: 'Terrestrial fibre', title: 'From the data centre to the shore',
        text: 'Your packets travel overland through underground fibre cables to a coastal landing station: a secured building where a submarine cable comes ashore.',
        why: 'Landing stations bridge national inland networks onto deep-ocean cables.' },
      { place: 1, from: 'land', to: 'land', kind: 'fibre', signal: 'Laser + DC feed', title: 'Electricity turns into light',
        text: 'Optical transmitters convert data into rapid pulses of laser light. At the same time, power-feeding equipment injects high-voltage DC into the cable\'s copper layer.',
        why: 'One cable carries both light for data and electricity to power submerged amplifiers.' },
      { place: 2, from: 'land', to: 'cable', kind: 'fibre', signal: 'Laser light in glass', title: 'Light runs through glass',
        text: 'Hair-thin strands of pure glass guide pulses of light along the ocean floor. Thick steel armour protects the cable near shallow coasts where ship anchors drop.',
        why: 'Over almost all intercontinental internet traffic rides undersea glass fibres, not satellites.' },
      { place: 2, from: 'cable', to: 'rep', kind: 'fibre', signal: 'Optical boost', title: 'A repeater boosts the light',
        text: 'Even through ultra-pure glass, light gradually dims over long ocean spans. Pressure-proof submerged repeaters boost the optical signal directly using power from the copper layer.',
        why: 'Without repeaters spaced along the seabed, signals would fade out mid-ocean.' },
      { place: 3, from: 'rep', to: 'land2', kind: 'fibre', signal: 'Shore arrival', title: 'It comes ashore',
        text: 'On the far continent, the cable emerges through a beach manhole into a second landing station, where optical receivers turn the flashes of light back into electrical data.',
        why: 'Multiple landing stations and cables keep countries connected if one route is cut.' },
      { place: 3, from: 'land2', to: 'dc2', kind: 'fibre', signal: 'Inland fibre handoff', title: 'On to its destination',
        text: 'From the coastal station, local routers carry your packets overland straight to the destination data centre or recipient.',
        why: 'Light in glass crosses entire oceans smoothly with far lower delay than distant satellites.' },
    ],
  },
  {
    id: 'repair-a-cable', title: 'Repairing a cable', topic: 'Networks and the internet',
    summary: 'A cable breaks on the seabed. How a ship finds the fault, lifts the cable and mends it.',
    places: ['The landing station', 'The cable ship', 'The seabed'],
    nodes: [
      { id: 'landing', label: 'Landing station', role: 'communicate', prop: 'landing', place: 0, x: -25, z: 55 },
      { id: 'test', label: 'Test equipment', role: 'input', prop: 'test-gear', place: 0, x: 25, z: 55 },
      { id: 'ship', label: 'Cable ship', role: 'process', prop: 'ship', place: 1, x: 145, z: 55 },
      { id: 'hook', label: 'Grapnel', role: 'input', prop: 'grapnel', place: 2, x: 280, z: 5 },
      { id: 'fault', label: 'The break', role: 'power', prop: 'break', place: 2, x: 280, z: 95 },
      { id: 'spare', label: 'Spare cable', role: 'storage', prop: 'cable-drum', place: 1, x: 145, z: 135 },
    ],
    steps: [
      { place: 0, from: 'test', to: 'fault', kind: 'fibre', signal: 'OTDR test pulse', title: 'Light stops arriving',
        text: 'Alarms trigger at the landing station when light cuts off. Engineers fire optical test pulses into the glass fibre and measure the echo reflection to pinpoint how far out the break lies.',
        why: 'Measuring light reflections lets crews locate a fault in the middle of an ocean.' },
      { place: 1, from: 'ship', to: 'ship', kind: 'bus', signal: 'Dispatch & reroute', title: 'A cable ship sets out',
        text: 'While internet traffic automatically reroutes over other cables, a specialised cable ship sails to the fault coordinates carrying drums of matching spare cable.',
        why: 'Dragging ship anchors and fishing trawlers cause the majority of undersea cable breaks.' },
      { place: 2, from: 'ship', to: 'hook', kind: 'cable', signal: 'Lower recovery hook', title: 'A grapnel goes down',
        text: 'The crew lowers a heavy steel grapnel on a long tow line and sweeps carefully across the seabed until tension sensors show it has hooked the damaged cable.',
        why: 'Deep-ocean cables can lie far below the surface in total darkness.' },
      { place: 2, from: 'hook', to: 'ship', kind: 'cable', signal: 'Winch cable aboard', title: 'The cable is lifted',
        text: 'Powerful winches haul each broken end slowly over the ship\'s giant bow sheaves, keeping the bend wide so the glass fibres inside do not snap.',
        why: 'Bending a fibre cable too tightly cracks the hair-thin glass strands.' },
      { place: 1, from: 'spare', to: 'ship', kind: 'fibre', signal: 'Precision glass splice', title: 'The break is cut out and replaced',
        text: 'Inside a clean onboard lab, technicians cut away the flooded section and fuse-splice a fresh length of spare cable, aligning every glass strand under a microscope.',
        why: 'Waterproof armour and copper insulation are rebuilt over the splice to withstand deep-sea pressure.' },
      { place: 0, from: 'ship', to: 'test', kind: 'fibre', signal: 'End-to-end light test', title: 'Test, then lower it back',
        text: 'The landing station sends test light all the way through the mended cable. Once signals pass cleanly, the crew lowers the splice back onto the seabed and traffic resumes.',
        why: 'Repair ships stay on standby around the world to keep the global internet resilient.' },
    ],
  },
];

/** The journeys that belong to the Under the sea tab on the home page, with the scene 'undersea'. */
export const SEA_JOURNEYS = ['cross-the-ocean', 'repair-a-cable'];

export const journeyById = (id: string) => JOURNEYS.find((j) => j.id === id);
