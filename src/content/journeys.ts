// Journeys (SPEC section 4, M2): one everyday action followed step by step, from a finger to a data centre and back.
// Plain words, no invented numbers (no times or speeds). Each step names where it happens and which things are at work.
import type { Role, Topic } from './types.ts';

/** A thing on the journey's board: a part inside a device, a device, or a building. */
export interface JNode {
  id: string;
  label: string;
  role: Role;
  /** How it is drawn: a flat chip, a box, a tall server, a storage drum, a tower with an antenna, a router. */
  shape: 'chip' | 'box' | 'server' | 'disk' | 'tower' | 'router' | 'building' | 'coil' | 'tag';
  /** The line icon on the block's sticker, if it should differ from the shape's usual one (names in three/lineicons.ts). */
  icon?: string;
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
      { id: 'kb', label: 'Keyboard', role: 'input', shape: 'box', icon: 'cube', place: 0, x: 0, z: 60, part: { device: 'laptop', part: 'lap-keyboard' } },
      { id: 'kchip', label: 'Keyboard chip', role: 'process', shape: 'chip', place: 0, x: 70, z: 60 },
      { id: 'cpu', label: 'CPU', role: 'process', shape: 'chip', place: 0, x: 140, z: 20, part: { device: 'laptop', part: 'lap-cpu' } },
      { id: 'ram', label: 'RAM', role: 'memory', shape: 'box', icon: 'layers', place: 0, x: 140, z: -50, part: { device: 'laptop', part: 'lap-ram' } },
      { id: 'gpu', label: 'Graphics', role: 'process', shape: 'chip', place: 0, x: 220, z: 20 },
      { id: 'screen', label: 'Screen', role: 'output', shape: 'box', place: 0, x: 300, z: -10, part: { device: 'laptop', part: 'lap-screen' } },
    ],
    steps: [
      { place: 0, from: 'kb', to: 'kb', title: 'You press A', text: 'Under the key, two thin layers touch and close a tiny switch. The keyboard is an input: it takes something in from you.' },
      { place: 0, from: 'kb', to: 'kchip', title: 'A chip notices which key', text: 'A small chip checks the switches many times a second. It turns "the A switch closed" into a short code made of numbers.' },
      { place: 0, from: 'kchip', to: 'cpu', title: 'The code reaches the CPU', text: 'The CPU stops for a moment, reads the code, and passes it to the app you are typing in.' },
      { place: 0, from: 'cpu', to: 'ram', title: 'The letter goes into memory', text: 'Your document is open in RAM, so the CPU adds the letter there. It is not saved yet: that happens when you save to storage.' },
      { place: 0, from: 'ram', to: 'gpu', title: 'Graphics works out the picture', text: 'The graphics chip works out which dots on the screen must change to draw the letter A in your font.' },
      { place: 0, from: 'gpu', to: 'screen', title: 'You see the letter', text: 'The screen lights those dots, and an A appears. The screen is an output: it gives something back to you.' },
    ],
  },
  {
    id: 'save-a-photo', title: 'Save a photo to the cloud', topic: 'Memory and storage',
    summary: 'From the camera to your phone\'s storage, then over Wi-Fi to a data centre far away.',
    places: ['Inside your phone', 'Your home', 'Your internet provider', 'A data centre'],
    nodes: [
      { id: 'cam', label: 'Camera', role: 'input', shape: 'box', place: 0, x: 0, z: 40, part: { device: 'iphone', part: 'phone-camera' } },
      { id: 'proc', label: 'Processor', role: 'process', shape: 'chip', place: 0, x: 70, z: 0, part: { device: 'iphone', part: 'phone-board' } },
      { id: 'store', label: 'Phone storage', role: 'storage', shape: 'disk', place: 0, x: 70, z: 80 },
      { id: 'router', label: 'Wi-Fi router', role: 'communicate', shape: 'router', place: 1, x: 190, z: 40, part: { device: 'router', part: 'rt-antenna' } },
      { id: 'isp', label: 'Internet provider', role: 'communicate', shape: 'building', place: 2, x: 300, z: 40 },
      { id: 'server', label: 'Cloud server', role: 'process', shape: 'server', place: 3, x: 420, z: 0 },
      { id: 'cloud', label: 'Cloud storage', role: 'storage', shape: 'disk', place: 3, x: 420, z: 90 },
    ],
    steps: [
      { place: 0, from: 'cam', to: 'proc', title: 'Light becomes numbers', text: 'Light lands on the camera\'s sensor, which turns it into numbers. The processor turns those numbers into a photo.' },
      { place: 0, from: 'proc', to: 'store', title: 'Saved on the phone', text: 'The photo is written to the phone\'s storage, so it is still there after the phone is switched off.' },
      { place: 1, from: 'store', to: 'router', title: 'A copy leaves by Wi-Fi', text: 'Your cloud app sends a copy. The phone\'s antenna turns it into radio waves that reach the Wi-Fi router.' },
      { place: 2, from: 'router', to: 'isp', title: 'Into the internet', text: 'The router passes it along the cable or fibre to your internet provider, the company you pay for internet.' },
      { place: 3, from: 'isp', to: 'server', title: 'It reaches a data centre', text: 'Your provider sends it across the internet to the cloud company\'s data centre: a building full of computers.' },
      { place: 3, from: 'server', to: 'cloud', title: 'Saved again, far away', text: 'A server there saves the photo on its storage, usually on more than one drive, so it survives if one breaks.' },
      { place: 0, from: 'server', to: 'proc', title: 'Your phone gets a tick', text: 'The data centre sends back a short message, and the app shows that the photo is backed up. You can now see it on any of your devices.' },
    ],
  },
  {
    id: 'open-a-website', title: 'Open a website', topic: 'Networks and the internet',
    summary: 'From pressing Enter to a page on your screen: Wi-Fi, your provider, DNS, a web server, and back.',
    places: ['Inside the laptop', 'Your home', 'Your internet provider', 'The internet', 'A data centre'],
    nodes: [
      { id: 'kb', label: 'Keyboard', role: 'input', shape: 'box', place: 0, x: 0, z: 70, part: { device: 'laptop', part: 'lap-keyboard' } },
      { id: 'cpu', label: 'CPU', role: 'process', shape: 'chip', place: 0, x: 60, z: 20, part: { device: 'laptop', part: 'lap-cpu' } },
      { id: 'screen', label: 'Screen', role: 'output', shape: 'box', place: 0, x: 0, z: -30, part: { device: 'laptop', part: 'lap-screen' } },
      { id: 'wifi', label: 'Wi-Fi card', role: 'communicate', shape: 'chip', place: 0, x: 120, z: 40, part: { device: 'laptop', part: 'lap-wifi' } },
      { id: 'router', label: 'Wi-Fi router', role: 'communicate', shape: 'router', place: 1, x: 230, z: 40, part: { device: 'router', part: 'rt-antenna' } },
      { id: 'isp', label: 'Internet provider', role: 'communicate', shape: 'building', place: 2, x: 340, z: 40 },
      { id: 'dns', label: 'DNS server', role: 'communicate', shape: 'server', place: 3, x: 450, z: -10 },
      { id: 'web', label: 'Web server', role: 'process', shape: 'server', place: 4, x: 570, z: 30 },
      { id: 'disk', label: 'Storage', role: 'storage', shape: 'disk', place: 4, x: 570, z: 110 },
    ],
    steps: [
      { place: 0, from: 'kb', to: 'cpu', title: 'You type the address', text: 'You type www.wikipedia.org and press Enter. The browser on the CPU gets ready to ask for the page.' },
      { place: 0, from: 'cpu', to: 'wifi', title: 'The request is ready', text: 'The CPU wraps the request in small packets, each with the address it must go to, and hands them to the Wi-Fi card.' },
      { place: 1, from: 'wifi', to: 'router', title: 'Radio to the router', text: 'The Wi-Fi card sends the packets as radio waves. The router in your home picks them up.' },
      { place: 2, from: 'router', to: 'isp', title: 'Out of your home', text: 'The router sends them along the cable or fibre to your internet provider, which connects you to the rest of the internet.' },
      { place: 3, from: 'isp', to: 'dns', title: 'A DNS server finds the address', text: 'Computers find each other by numbers, not names. A DNS server looks up the number that belongs to www.wikipedia.org.' },
      { place: 4, from: 'dns', to: 'web', title: 'The request reaches the web server', text: 'With the number, the packets travel across the internet to a data centre, to the computer that keeps the website.' },
      { place: 4, from: 'web', to: 'disk', title: 'The server finds the page', text: 'The web server reads the page and its pictures from its storage and sends them back as packets.' },
      { place: 1, from: 'web', to: 'router', title: 'The page comes back', text: 'The packets travel back through the internet and your provider to your router, and by radio to your laptop.' },
      { place: 0, from: 'cpu', to: 'screen', title: 'You see the page', text: 'The browser puts the packets back together, the graphics draw the page, and it appears on your screen.' },
    ],
  },
  {
    id: 'pay-with-qr', title: 'Pay with a QR code', topic: 'Networks and the internet',
    summary: 'From pointing your camera at a shop\'s code to "payment received" on the shop\'s phone.',
    places: ['Inside your phone', 'The mobile network', 'Your bank\'s data centre', 'The shop'],
    nodes: [
      { id: 'cam', label: 'Camera', role: 'input', shape: 'box', icon: 'search', place: 0, x: 0, z: 40, part: { device: 'galaxy', part: 'phone-camera' } },
      { id: 'proc', label: 'Banking app', role: 'process', shape: 'chip', place: 0, x: 70, z: 40, part: { device: 'galaxy', part: 'phone-board' } },
      { id: 'tower', label: 'Phone tower', role: 'communicate', shape: 'tower', place: 1, x: 190, z: 40 },
      { id: 'bank', label: 'Bank server', role: 'process', shape: 'server', place: 2, x: 310, z: 20 },
      { id: 'ledger', label: 'Accounts', role: 'storage', shape: 'disk', place: 2, x: 310, z: 100 },
      { id: 'shop', label: 'Shop\'s phone', role: 'output', shape: 'box', icon: 'phone', place: 3, x: 430, z: 40 },
    ],
    steps: [
      { place: 0, from: 'cam', to: 'proc', title: 'The camera reads the code', text: 'You point the camera at the shop\'s QR code. The pattern of squares holds the shop\'s account details.' },
      { place: 0, from: 'proc', to: 'proc', title: 'You confirm', text: 'The banking app shows who you are paying. You type the amount and confirm with your PIN or fingerprint.' },
      { place: 1, from: 'proc', to: 'tower', title: 'Off to the bank', text: 'The phone sends the payment, scrambled so no one else can read it, by radio to the nearest phone tower (or over Wi-Fi).' },
      { place: 2, from: 'tower', to: 'bank', title: 'The bank checks', text: 'Your bank\'s servers check that it is really you and that the money is there.' },
      { place: 2, from: 'bank', to: 'ledger', title: 'The money moves', text: 'The bank takes the amount from your account and adds it to the shop\'s account, in its records.' },
      { place: 3, from: 'bank', to: 'shop', title: 'The shop hears about it', text: 'The bank sends a message to the shop\'s phone, which shows or says "payment received".' },
      { place: 0, from: 'bank', to: 'proc', title: 'You get a receipt', text: 'Your app shows that the payment worked, with the time and the amount. Both of you know at once.' },
    ],
  },
  {
    id: 'tap-to-pay', title: 'Tap to pay (NFC)', topic: 'Networks and the internet',
    summary: 'From holding your phone near a card reader to the beep: two coils, a secret code and your bank.',
    places: ['Inside your phone', 'The shop\'s card reader', 'Payment network and bank'],
    nodes: [
      { id: 'wallet', label: 'Wallet app', role: 'process', shape: 'chip', icon: 'lock', place: 0, x: 0, z: 60, part: { device: 'iphone', part: 'phone-board' } },
      { id: 'nfc', label: 'NFC chip', role: 'communicate', shape: 'chip', place: 0, x: 60, z: 60 },
      { id: 'pcoil', label: 'Phone\'s coil', role: 'communicate', shape: 'coil', place: 0, x: 120, z: 10 },
      { id: 'rcoil', label: 'Reader\'s coil', role: 'communicate', shape: 'coil', place: 1, x: 210, z: 10 },
      { id: 'reader', label: 'Card reader', role: 'output', shape: 'box', icon: 'radio', place: 1, x: 280, z: 60 },
      { id: 'net', label: 'Payment network', role: 'communicate', shape: 'building', place: 2, x: 370, z: 60 },
      { id: 'bank', label: 'Bank server', role: 'process', shape: 'server', place: 2, x: 450, z: 10 },
    ],
    steps: [
      { place: 0, from: 'wallet', to: 'wallet', title: 'You wake the wallet', text: 'You unlock the phone and hold it close to the reader. Your card is stored as a secret stand-in code, not as your real card number.' },
      { place: 1, from: 'rcoil', to: 'pcoil', title: 'The reader\'s field reaches your coil', text: 'The reader makes a weak radio field around its coil. Your phone\'s coil, a loop of wire, picks up a little of that energy when the two are a few centimetres apart.' },
      { place: 0, from: 'pcoil', to: 'nfc', title: 'The NFC chip wakes up', text: 'The energy and the signal pass to the NFC chip, which understands the reader\'s short question: "Which card do you have?"' },
      { place: 0, from: 'nfc', to: 'wallet', title: 'The wallet makes a one-time code', text: 'The wallet\'s protected chip signs this one payment with a code that works only once. If someone copied it, it would be useless.' },
      { place: 1, from: 'nfc', to: 'reader', title: 'The code goes to the reader', text: 'The answer travels back the same way, by radio, over those few centimetres. No pairing and no Wi-Fi are needed for this part.' },
      { place: 2, from: 'reader', to: 'net', title: 'The reader asks the payment network', text: 'The reader sends the code and the amount over its internet connection to the payment network, which passes them on to your bank.' },
      { place: 2, from: 'net', to: 'bank', title: 'Your bank decides', text: 'Your bank checks the code and that the money is there, then answers yes or no.' },
      { place: 1, from: 'bank', to: 'reader', title: 'The reader beeps', text: 'The answer comes back to the reader, which beeps or shows a tick. Your phone usually buzzes too.' },
    ],
  },
  {
    id: 'borrow-a-book', title: 'Borrow a library book (RFID)', topic: 'Input and output',
    summary: 'A tag with no battery wakes up at the desk and tells the library which book you are borrowing.',
    places: ['The book', 'The checkout desk', 'The library\'s computer'],
    nodes: [
      { id: 'tag', label: 'RFID tag', role: 'memory', shape: 'tag', place: 0, x: 0, z: 60 },
      { id: 'tcoil', label: 'Tag\'s aerial', role: 'communicate', shape: 'coil', place: 0, x: 70, z: 10 },
      { id: 'rcoil', label: 'Reader\'s aerial', role: 'communicate', shape: 'coil', place: 1, x: 160, z: 10 },
      { id: 'reader', label: 'RFID reader', role: 'input', shape: 'box', icon: 'radio', place: 1, x: 230, z: 60 },
      { id: 'lib', label: 'Library computer', role: 'process', shape: 'server', place: 2, x: 330, z: 10 },
      { id: 'cat', label: 'Catalogue', role: 'storage', shape: 'disk', place: 2, x: 330, z: 90 },
    ],
    steps: [
      { place: 1, from: 'reader', to: 'rcoil', title: 'The desk makes a field', text: 'The reader at the checkout desk keeps a weak radio field switched on around its aerial, all day, waiting for a tag.' },
      { place: 0, from: 'rcoil', to: 'tcoil', title: 'The book enters the field', text: 'You put the book on the desk. The tag inside its cover has a thin coil of wire, and the field gives that coil a little electricity.' },
      { place: 0, from: 'tcoil', to: 'tag', title: 'The tag wakes up', text: 'This is a passive tag: it has no battery of its own. The tiny chip in it works only while the reader\'s field is close.' },
      { place: 1, from: 'tag', to: 'reader', title: 'It answers with its ID number', text: 'The tag sends back its ID number by radio. The number does not hold the title, only which copy this is, and a reader can hear many tags at once, even without seeing them.' },
      { place: 2, from: 'reader', to: 'lib', title: 'The computer looks the number up', text: 'The reader passes the number to the library\'s computer, which finds the book it belongs to, and links it to your library card, which you scanned too.' },
      { place: 2, from: 'lib', to: 'cat', title: 'The catalogue is updated', text: 'The catalogue marks that copy as on loan to you, with a date to bring it back, so the next person sees it is out.' },
      { place: 1, from: 'lib', to: 'reader', title: 'The desk says "borrowed"', text: 'The desk shows that the loan worked, and an anti-theft gate can now let the book through without an alarm.' },
    ],
  },
  {
    id: 'packet-trip', title: 'A packet\'s trip', topic: 'Networks and the internet',
    summary: 'How a web page is cut into packets, passed router to router, and put back together far away.',
    places: ['Your home', 'Your provider', 'Across the internet', 'The website\'s data centre'],
    nodes: [
      { id: 'laptop', label: 'Your laptop', role: 'process', shape: 'box', place: 0, x: 0, z: 50, part: { device: 'laptop', part: 'lap-wifi' } },
      { id: 'home', label: 'Home router', role: 'communicate', shape: 'router', place: 0, x: 100, z: 50, part: { device: 'router', part: 'rt-antenna' } },
      { id: 'isp', label: 'Provider\'s router', role: 'communicate', shape: 'router', place: 1, x: 220, z: 50 },
      { id: 'ra', label: 'Router A', role: 'communicate', shape: 'router', place: 2, x: 320, z: 0 },
      { id: 'rb', label: 'Router B', role: 'communicate', shape: 'router', place: 2, x: 420, z: 0 },
      { id: 'rc', label: 'Router C', role: 'communicate', shape: 'router', place: 2, x: 370, z: 100 },
      { id: 'dc', label: 'Web server', role: 'process', shape: 'server', place: 3, x: 540, z: 50 },
    ],
    steps: [
      { place: 0, from: 'laptop', to: 'laptop', title: 'The request is cut into packets', text: 'Your laptop cuts what it wants to send into small pieces called packets. Each gets a number and a label with two addresses: where it is from and where it must go.' },
      { place: 0, from: 'laptop', to: 'home', title: 'First hop: your router', text: 'A hop is one jump from one router to the next. The packets reach your home router by radio or cable.' },
      { place: 1, from: 'home', to: 'isp', title: 'Second hop: your provider', text: 'Your home router sends them to your internet provider\'s router. It does not know the whole way, only the next hop.' },
      { place: 2, from: 'isp', to: 'ra', title: 'A router reads the label', text: 'Each router looks only at the "to" address on the label, never inside the packet. It picks the next hop that gets the packet closer.' },
      { place: 2, from: 'ra', to: 'rb', title: 'Hop after hop', text: 'The packet is passed on again and again, each router choosing one step. No router plans the whole journey.' },
      { place: 3, from: 'rb', to: 'dc', title: 'The last hop', text: 'The last router hands the packets to the web server\'s data centre, the building that holds the website.' },
      { place: 3, from: 'dc', to: 'dc', title: 'Packets are put back in order', text: 'The server uses the numbers to put the packets in order. If one is missing, it asks for that one again, so nothing is lost.' },
      { place: 2, from: 'dc', to: 'rc', title: 'The reply takes another road', text: 'The server answers with packets of its own. A road can be busy or broken, so routers may send the reply another way, here through Router C.' },
      { place: 0, from: 'rc', to: 'laptop', title: 'Home again', text: 'The packets reach your laptop, which puts them in order too, and the page appears. Packets of one page may arrive by different roads and still fit together.' },
    ],
  },
  {
    id: 'cross-the-ocean', title: 'Across the ocean', topic: 'Networks and the internet',
    summary: 'How a message gets from one continent to another: light in glass, on the seabed.',
    places: ['A data centre', 'A landing station', 'The seabed', 'The far shore'],
    nodes: [
      { id: 'dc', label: 'Data centre', role: 'process', shape: 'server', place: 0, x: 0, z: 50 },
      { id: 'land', label: 'Landing station', role: 'communicate', shape: 'building', place: 1, x: 110, z: 50 },
      { id: 'cable', label: 'Cable on the seabed', role: 'communicate', shape: 'tag', icon: 'wave', place: 2, x: 220, z: 50 },
      { id: 'rep', label: 'Repeater', role: 'power', shape: 'chip', icon: 'bolt', place: 2, x: 300, z: 50 },
      { id: 'land2', label: 'Landing station', role: 'communicate', shape: 'building', place: 3, x: 410, z: 50 },
      { id: 'dc2', label: 'Data centre', role: 'process', shape: 'server', place: 3, x: 490, z: 50 },
    ],
    steps: [
      { place: 0, from: 'dc', to: 'land', title: 'From the data centre to the shore', text: 'Your packets leave a data centre over fibre and reach a landing station: a building on the coast where an undersea cable comes ashore.' },
      { place: 1, from: 'land', to: 'land', title: 'Electricity turns into light', text: 'The landing station turns the data into flashes of light. It also feeds electricity into the cable to power the equipment far out at sea.' },
      { place: 2, from: 'land', to: 'cable', title: 'Light runs through glass', text: 'Inside the cable are glass threads about as thin as a hair, and light flashes through them. Around them are layers of plastic, copper and steel, thickest near the shore where ships and anchors can reach it.' },
      { place: 2, from: 'cable', to: 'rep', title: 'A repeater boosts the light', text: 'Light fades as it travels, so every so often a repeater, a small waterproof box on the cable, boosts it again. Without repeaters the signal would be too weak to read on the other side.' },
      { place: 3, from: 'rep', to: 'land2', title: 'It comes ashore', text: 'On the far coast the cable reaches another landing station, which turns the light back into ordinary data.' },
      { place: 3, from: 'land2', to: 'dc2', title: 'On to its destination', text: 'From there the packets travel over land to the data centre that holds the website or the person you are messaging. Most data that crosses an ocean travels this way, not by satellite.' },
    ],
  },
  {
    id: 'repair-a-cable', title: 'Repairing a cable', topic: 'Networks and the internet',
    summary: 'A cable breaks on the seabed. How a ship finds the fault, lifts the cable and mends it.',
    places: ['The landing station', 'The cable ship', 'The seabed'],
    nodes: [
      { id: 'test', label: 'Test equipment', role: 'input', shape: 'box', icon: 'gauge', place: 0, x: 0, z: 50 },
      { id: 'ship', label: 'Cable ship', role: 'process', shape: 'building', icon: 'layers', place: 1, x: 120, z: 50 },
      { id: 'hook', label: 'Grapnel', role: 'input', shape: 'chip', icon: 'plug', place: 2, x: 230, z: 10 },
      { id: 'fault', label: 'The break', role: 'power', shape: 'tag', icon: 'alert', place: 2, x: 230, z: 80 },
      { id: 'spare', label: 'Spare cable', role: 'storage', shape: 'disk', place: 1, x: 120, z: 120 },
    ],
    steps: [
      { place: 0, from: 'test', to: 'fault', title: 'Light stops arriving', text: 'The landing station sees the signal stop. It sends test pulses down the cable, and the time the echo takes to return shows roughly how far away the break is.' },
      { place: 1, from: 'ship', to: 'ship', title: 'A cable ship sets out', text: 'A ship built to lay and mend cables sails to the spot, carrying spare cable. Anchors and fishing gear cause many breaks; earthquakes and landslides under the sea cause others.' },
      { place: 2, from: 'ship', to: 'hook', title: 'A grapnel goes down', text: 'The ship drags a grapnel, a heavy hook, along the seabed until it catches the cable. A cable can lie very deep, so this takes patience.' },
      { place: 2, from: 'hook', to: 'ship', title: 'The cable is lifted', text: 'The ship lifts the cable on board, slowly, so it does not bend too sharply and crack the glass inside.' },
      { place: 1, from: 'spare', to: 'ship', title: 'The break is cut out and replaced', text: 'The crew cuts out the damaged piece and joins in a length of spare cable, matching each glass thread to its partner.' },
      { place: 0, from: 'ship', to: 'test', title: 'Test, then lower it back', text: 'Light is sent through the repaired cable to check that it passes. If it does, the cable goes back on the seabed and the data flows again.' },
    ],
  },
];

/** The journeys that belong to the Under the sea tab on the home page, with the scene 'undersea'. */
export const SEA_JOURNEYS = ['cross-the-ocean', 'repair-a-cable'];

export const journeyById = (id: string) => JOURNEYS.find((j) => j.id === id);
