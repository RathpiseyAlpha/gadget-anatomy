// Realistic 3D Interactive Lab content for:
//   - Input & Output: IPOS Cycle + Input/Output/Both Workstation, Pixels/Resolution + Optical Readers
//   - Secondary Storage: RAM vs Storage (Power Cut) + Cutaway HDD vs SSD, Enterprise RAID/DAS/NAS/SAN/Tape + Cards
//   (Software scenes are 2D under SPEC decision 21: src/content/learn.ts and src/content/learn-types.ts)

export type LabId = 'io-station' | 'io-display' | 'storage-drives' | 'storage-enterprise' | 'contactless';

/* ======================== INPUT & OUTPUT: IPOS & SORT ======================== */
export type IoCategory = 'all' | 'input' | 'output' | 'both';
export type IposStageId = 'input' | 'process' | 'output' | 'storage';

export interface IposStage {
  id: IposStageId;
  num: number;
  name: string;
  title: string;
  summary: string;
  example: string;
}

export const IPOS_STAGES: IposStage[] = [
  {
    id: 'input',
    num: 1,
    name: 'Input',
    title: 'Step 1 · Input — Data enters the computer',
    summary: 'Input devices turn human actions, text, sound, or scans into digital signals the computer can understand.',
    example: 'Typing on a keyboard, tapping a touchscreen, or scanning a document.',
  },
  {
    id: 'process',
    num: 2,
    name: 'Process',
    title: 'Step 2 · Process — CPU & RAM work on the data',
    summary: 'The processor runs instructions on the input data using fast temporary working memory (RAM).',
    example: 'Calculating totals, formatting your document, or rendering graphics.',
  },
  {
    id: 'output',
    num: 3,
    name: 'Output',
    title: 'Step 3 · Output — Softcopy & hardcopy results',
    summary: 'Output devices turn processed data back into information people can see or hear: softcopy on a screen, or hardcopy printed on paper.',
    example: 'Showing a slide on a monitor (softcopy) or printing a page on a laser printer (hardcopy).',
  },
  {
    id: 'storage',
    num: 4,
    name: 'Storage',
    title: 'Step 4 · Storage — Saved permanently for later',
    summary: 'Storage devices keep your work safely even after the computer switches off, ready to open again tomorrow.',
    example: 'Saving the finished document onto an internal SSD or external drive.',
  },
];

export interface IoDeviceItem {
  id: string;
  name: string;
  category: 'input' | 'output' | 'both' | 'process';
  copyKind?: 'Softcopy' | 'Hardcopy' | 'Audio' | 'Softcopy + Touch Input';
  what: string;
  example: string;
}

export const IO_DEVICES: IoDeviceItem[] = [
  { id: 'keyboard', name: 'Keyboard & Mouse', category: 'input', what: 'Enter text, commands, and pointer clicks into the computer.', example: 'Typing an essay or clicking a link (arrow pointer changes to a hand).' },
  { id: 'scanner', name: 'Optical Scanner', category: 'input', what: 'Uses light to read printed pages, marks, or codes into digital data.', example: 'Scanning a printed exam sheet or photo into a PDF.' },
  { id: 'touchscreen', name: 'Touchscreen Tablet', category: 'both', copyKind: 'Softcopy + Touch Input', what: 'Takes finger taps as input AND displays the visual result as output on the same glass.', example: 'Smartphones, tablets, and 2-in-1 laptops.' },
  { id: 'controller', name: 'Game Controller', category: 'both', what: 'Sends button and thumbstick moves as input AND vibrates (haptic feedback) as output.', example: 'Console gamepad rumbling when your car hits gravel.' },
  { id: 'pc', name: 'CPU, RAM & SSD', category: 'process', what: 'The computer core: processes input, holds active work in RAM, and saves files to storage.', example: 'Turning keystrokes into pixels and saving them to disk.' },
  { id: 'monitor', name: '4K Monitor', category: 'output', copyKind: 'Softcopy', what: 'Displays temporary visual output (softcopy) using millions of tiny lit pixels.', example: 'Viewing slides, videos, or spreadsheets on screen.' },
  { id: 'printer', name: 'Laser Printer', category: 'output', copyKind: 'Hardcopy', what: 'Produces permanent printed output on paper (hardcopy) fast and cheaply per page.', example: 'A school office printing 500 pages of text every day.' },
  { id: 'speaker', name: 'Speaker', category: 'output', copyKind: 'Audio', what: 'Converts digital audio signals back into sound waves you can hear.', example: 'Playing music, alerts, or video narration.' },
];

/* ======================== INPUT & OUTPUT: PIXELS & READERS ======================== */
export type ResolutionId = 'grid4' | 'sd' | 'fhd' | 'uhd4k';
export type ReaderId = 'omr' | 'ocr' | 'micr' | 'qr';

export interface ResolutionPreset {
  id: ResolutionId;
  num: number;
  name: string;
  dims: string;
  total: string;
  gridN: number;
  summary: string;
  why: string;
}

export const RESOLUTION_PRESETS: ResolutionPreset[] = [
  {
    id: 'grid4',
    num: 1,
    name: '4×4 Grid',
    dims: '4 × 4 pixels',
    total: '16 pixels',
    gridN: 4,
    summary: 'A tiny 4-by-4 square grid — just enough squares to sketch a blocky letter. Every individual pixel is clearly visible.',
    why: 'A pixel (picture element) is the smallest single dot of colour on a display.',
  },
  {
    id: 'sd',
    num: 2,
    name: 'SD (480p)',
    dims: '640 × 480 pixels',
    total: '307,200 pixels',
    gridN: 12,
    summary: 'Standard definition packs far more dots into the screen, though diagonal curves and small letters still look visibly jagged.',
    why: 'Resolution counts horizontal × vertical pixels across the screen.',
  },
  {
    id: 'fhd',
    num: 3,
    name: 'Full HD (1080p)',
    dims: '1920 × 1080 pixels',
    total: '2,073,600 pixels',
    gridN: 24,
    summary: 'Over two million tiny RGB pixels make everyday documents, photos, and videos crisp and comfortable to read.',
    why: 'Each pixel blends Red, Green, and Blue sub-pixels to produce millions of colours.',
  },
  {
    id: 'uhd4k',
    num: 4,
    name: '4K UHD',
    dims: '3840 × 2160 pixels',
    total: '8,294,400 pixels',
    gridN: 48,
    summary: 'Four times as many pixels as 1080p in the exact same screen size — curves and tiny text look razor-sharp.',
    why: 'More pixels packed into the same physical size always produces a sharper image.',
  },
];

export interface ReaderPreset {
  id: ReaderId;
  name: string;
  full: string;
  summary: string;
  example: string;
}

export const READER_PRESETS: ReaderPreset[] = [
  {
    id: 'omr',
    name: 'OMR',
    full: 'Optical Mark Recognition',
    summary: 'Shines light onto a printed sheet and detects dark filled-in pencil bubbles by measuring reflected light.',
    example: 'Grading multiple-choice exam answer sheets automatically.',
  },
  {
    id: 'ocr',
    name: 'OCR',
    full: 'Optical Character Recognition',
    summary: 'Reads printed or typed letter shapes on paper and turns them into editable computer text.',
    example: 'Scanning a printed book page or passport into searchable text.',
  },
  {
    id: 'micr',
    name: 'MICR',
    full: 'Magnetic Ink Character Recognition',
    summary: 'Reads special numbers printed in magnetic iron-oxide ink — fast and hard to forge even if smudged.',
    example: 'Processing account and routing numbers at the bottom of bank cheques.',
  },
  {
    id: 'qr',
    name: 'QR Code',
    full: 'Quick Response 2D Code',
    summary: 'Stores text, payment IDs, or web links inside a square black-and-white pattern readable from any angle.',
    example: 'Shop payment stickers, boarding passes, and inventory tracking.',
  },
];

/* ======================== STORAGE: RAM VS STORAGE + HDD VS SSD ======================== */
export interface StorageUnit {
  unit: string;
  approx: string;
  holds: string;
}

export const STORAGE_UNITS: StorageUnit[] = [
  { unit: '1 KB', approx: '~1,000 bytes', holds: 'A short plain-text paragraph' },
  { unit: '1 MB', approx: '~1,000 KB', holds: 'A small book or 1 compressed song' },
  { unit: '1 GB', approx: '~1,000 MB', holds: '~300 smartphone photos (at ~3 MB each)' },
  { unit: '1 TB', approx: '~1,000 GB', holds: '~300,000 photos or hundreds of HD movies' },
];

export interface DriveComparisonRow {
  feature: string;
  hdd: string;
  ssd: string;
}

export const DRIVE_COMPARE: DriveComparisonRow[] = [
  { feature: 'Inside', hdd: 'Spinning magnetic platters + moving arm', ssd: 'Solid-state NAND flash chips (no moving parts)' },
  { feature: 'Speed', hdd: 'Slower (must spin & seek track)', ssd: 'Much faster instant electronic access' },
  { feature: 'Noise & Heat', hdd: 'Hums, clicks, warmer', ssd: 'Completely silent & cooler' },
  { feature: 'Shock safety', hdd: 'Fragile if dropped while spinning', ssd: 'Durable against bumps and drops' },
  { feature: 'Best for', hdd: 'Cheap huge archives (e.g. 2 TB+ photos)', ssd: 'Fast OS boot, apps, laptops & phones' },
];

/* ======================== STORAGE: ENTERPRISE, TAPE & CARDS ======================== */
export type EnterpriseModeId = 'raid' | 'nas' | 'san' | 'tape' | 'cards';

export interface EnterpriseMode {
  id: EnterpriseModeId;
  num: number;
  name: string;
  full: string;
  summary: string;
  takeaway: string;
  example: string;
}

export const ENTERPRISE_MODES: EnterpriseMode[] = [
  {
    id: 'raid',
    num: 1,
    name: 'RAID',
    full: 'Redundant Array of Independent Disks',
    summary: 'Combines multiple drives together and mirrors or protects copies across them. Even if one physical drive fails completely, the array keeps serving your files safely.',
    takeaway: 'Test it: click "Fail Drive #2" to watch the faulty drive drop out while traffic stays online!',
    example: 'Office servers and databases that cannot afford downtime.',
  },
  {
    id: 'nas',
    num: 2,
    name: 'DAS & NAS',
    full: 'Direct Attached Storage vs. Network Attached Storage',
    summary: 'DAS plugs directly into a single computer (fastest simple cable, one user at a time). NAS connects to your LAN router or switch so every laptop, PC, and phone shares one central network folder.',
    takeaway: 'DAS = directly wired to 1 PC; NAS = shared over the office or home LAN.',
    example: 'One external USB/SAS box on an editing PC (DAS) vs. shared studio folders on a NAS.',
  },
  {
    id: 'san',
    num: 3,
    name: 'SAN',
    full: 'Storage Area Network',
    summary: 'A dedicated, ultra-fast Fibre Channel network linking enterprise servers directly to giant storage cabinets — separate from everyday office LAN traffic.',
    takeaway: 'High-speed optical fibre backbone built for massive databases and cloud data centres.',
    example: 'Banks, airlines, and large universities serving thousands of users at once.',
  },
  {
    id: 'tape',
    num: 4,
    name: 'Tape & Optical',
    full: 'Magnetic Tape & Optical Discs (CD / DVD)',
    summary: 'Magnetic tape cartridges wind long ribbons past a read/write head sequentially — slow to search, but ultra-cheap for long-term cold archives. Optical drives use a laser beam to read tiny pits spun on a polycarbonate disc.',
    takeaway: 'Sequential access (tape winds spool-to-spool to find files) vs. laser optical disc reading.',
    example: 'Bank/hospital multi-year tape archives and software or film distribution on DVD.',
  },
  {
    id: 'cards',
    num: 5,
    name: 'Portable & Cards',
    full: 'External HDD, USB, SD, Magnetic Stripe & Smart Cards',
    summary: 'Portable non-volatile storage built to carry anywhere: high-capacity External HDDs for 2 TB+ photo archives, USB & SD flash storage, passive Magnetic Stripe cards, and Smart Cards with an embedded gold microprocessor chip.',
    takeaway: 'Photographers choose a high-capacity HDD for cheap 2 TB archives; SIM & bank chip cards are Smart Cards.',
    example: '2 TB photographer external HDD, camera SD card, hotel stripe key, SIM/bank smart card.',
  },
];
