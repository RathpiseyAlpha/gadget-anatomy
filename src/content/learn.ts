// The words of the two "learn" pages (SPEC decision 21, design/software-illustration-plan.md):
//   #/learn/software/<step>  How software runs a computer: Scene 1 (no operating system) and the memory step of Scene 2
//   #/learn/install/<step>   Install an operating system: from the disk image to the desktop, with Rufus
// Real situations only, no comparisons. Wording is changed here, never in the drawing code (src/ui/learn-*.ts).
// Screen words are real only where a source gives them: Rufus's own text file (res/loc/rufus.loc), Microsoft's Download
// Windows 11 page, the Pureinfotech setup guides (all read 2026-11-30, listed in the plan, section 6.2). Setup headings
// are our own words, because no source gives the redesigned setup's titles.

export type Words = [term: string, meaning: string][];

/* ---------------------------------------------------------------- How software runs a computer */
export type SoftwareStep = '1.1' | '1.2' | '1.3' | '2.2';
export const SOFTWARE_ORDER: SoftwareStep[] = ['1.1', '1.2', '1.3', '2.2'];

export interface SoftwareStepText {
  place: 'shop' | 'home';
  night?: boolean;
  where: string;
  title: string;
  what: string;
  example?: string;
  hook?: [question: string, answer: string];
  more?: string;
  words: Words;
  alt: string;
}

export const SOFTWARE = {
  title: 'How software runs a computer',
  scenes: [
    { n: 1, name: 'No operating system', steps: ['1.1', '1.2', '1.3'] as SoftwareStep[] },
    { n: 2, name: 'Four apps open', steps: ['2.2'] as SoftwareStep[] },
    { n: 3, name: '1 folder or 30', steps: [] as SoftwareStep[] },
    { n: 4, name: 'Four problems', steps: [] as SoftwareStep[] },
  ],
  later: 'coming later',
  links: { screen: 'its screen', inside: 'inside it' },
  panels: { screen: "On Dara's screen", inside: "Inside Dara's laptop", insideHint: 'seen from above, bottom cover off, simplified' },
  parts: {
    cpu: 'CPU · Process', ram: 'RAM · Memory', ssd: 'SSD · Storage', chip: 'Firmware chip · Storage',
    board: 'Main board · Connect and power', usbPort: 'USB port', usbStick: 'USB stick',
  },
  readouts: { cpu: 'CPU is running', ram: 'What RAM holds (indicative)', inUse: 'RAM in use', ssd: 'What the SSD holds', full: 'full' },
  screens: {
    firmware: ['No bootable device found.', 'Insert a startup disk', 'and press any key.'],
    installer: { title: 'Installing the operating system', items: ['Copying files', 'Setting up the system', 'Finishing'], hint: 'Do not turn off the laptop.' },
    report: 'Lab report', results: 'Results', browser: 'Science sources', music: 'Music', slides: 'Biology slides', sheet: 'Results',
  },
  names: { dara: 'Dara', tech: 'Technician' },
  flows: { starts: 'starts first', looks: 'looks for an OS', copies: 'copies the OS', loads: 'loads', runs: 'runs', moves: 'moves out' },
  ram13: [['Operating system', 7], ['Word processor', 4], ['Spreadsheet', 3]] as [string, number][],
  ssd: {
    empty: 'Empty: no operating system', copying: 'Operating system (being copied)', os: 'Operating system', word: 'Word processor',
    sheet: 'Spreadsheet', cannot: ' (cannot start)', noOs: 'No operating system',
  },
  running: { firmware: 'firmware', installer: 'the installer', two: 'the OS and two apps, in turns', four: 'the OS and four apps, in turns' },
  ramFirmware: 'Firmware', ramInstaller: 'Installer',
  pageHere: ['page file is stored', 'in these flash chips'],
  remove: {
    on: 'Remove the OS', off: 'Put the OS back',
    said: 'No OS: the firmware finds nothing to start. The apps are still on the SSD, but nothing loads them into RAM, and they need the OS to use the screen, keyboard and files.',
    alt: 'The operating system is removed: the screen shows the firmware message again, and inside the apps sit unused on the SSD.',
  },
  memory: {
    openTab: 'Open a tab', closeTabs: 'Close extra tabs', useSheet: 'Use spreadsheet',
    room: 'RAM has room for everything open. Open more tabs to fill it.',
    full: 'RAM is full. Open one more tab and see what the OS does.',
    moved: (list: string) => `RAM was full, so the OS moved parts of memory not in use right now, from ${list}, to the page file. Nothing closed, but using them again is slower.`,
    closed: 'Closing tabs gave their RAM back at once. What sits in the page file comes back when Dara next uses it.',
    back: (moved: string) => `The OS read the spreadsheet back from the SSD into RAM: this is the moment it feels slower.${moved ? ` To make room, it moved part of ${moved} out.` : ''}`,
    ready: 'The spreadsheet is already in RAM, so it is ready at once.',
    seg: { os: 'Operating system', music: 'Music player', slides: 'Slides app', sheet: 'Spreadsheet', browser: 'Browser' } as Record<string, string>,
    tabs: (n: number) => `Browser tabs (${n})`,
    names: { sheet: 'the spreadsheet', slides: 'the slides', tabs: 'older tabs' },
    pf: { sheet: 'spreadsheet (part)', slides: 'slides (part)', tabs: (n: number) => n === 1 ? '1 older tab (part)' : `${n} older tabs (parts)` },
    rows: { all: 'Operating system and apps', page: 'Page file', empty: 'empty' },
  },
  steps: {
    '1.1': {
      place: 'shop', where: 'Computer shop · Saturday', title: 'A laptop with no operating system',
      what: 'Dara buys a laptop sold without an operating system. It has power, but only the firmware runs: it finds no operating system on the SSD and stops with a message (the wording differs between makers).',
      words: [['Firmware', 'a small start-up program kept on a chip on the main board. It runs first, every time.'],
              ['Operating system (OS)', 'the set of programs that runs the computer and lets other programs use its hardware.'],
              ['SSD', "the laptop's storage. It keeps programs and files when the power is off."]],
      alt: 'At a shop counter, a technician and Dara look at a new laptop. Its screen says no bootable device was found. Inside, the firmware chip starts the CPU, which finds the SSD empty.',
    },
    '1.2': {
      place: 'shop', where: 'Computer shop · Saturday', title: 'The technician installs an operating system',
      what: 'The technician plugs in a bootable USB stick, and the firmware starts the installer on it. The installer copies the operating system onto the SSD.',
      more: 'See every step of an install',
      words: [['Bootable USB stick', 'a USB stick holding a program the firmware can start: here, an installer.'],
              ['Installer', 'a program that copies software onto a computer and sets it up.']],
      alt: 'The technician types on the laptop with a USB stick plugged in. The screen shows the installer. Inside, the operating system is copied from the USB stick onto the SSD.',
    },
    '1.3': {
      place: 'home', night: false, where: 'At home · Saturday evening', title: 'System software and application software',
      what: 'Now the firmware starts the operating system every time, and Dara installs a word processor and a spreadsheet for the lab report.',
      hook: ['Is Excel the same kind of software as Windows?', 'No. Windows is an operating system: system software that runs the computer. Excel is an application: it does a job for the user.'],
      words: [['System software', 'runs and looks after the computer: the operating system and utility programs.'],
              ['Application software (app)', 'does a job for the user.']],
      alt: 'Dara types at a desk at home. The screen shows a word processor and a spreadsheet. Inside, the SSD holds the operating system and both apps; they are loaded into RAM and run by the CPU.',
    },
    '2.2': {
      place: 'home', night: true, where: 'At home · Sunday, 9:00 PM', title: 'Memory management: sharing RAM',
      what: 'Every open program needs space in RAM, the fast memory the CPU works from. The OS gives each program its space and takes it back when the program closes.',
      example: 'Example: Spotify, Chrome, PowerPoint and Excel all open.',
      words: [['RAM', 'fast working memory. It empties when the power goes off.'],
              ['Virtual memory', 'space on the SSD used as extra memory when RAM is full. On Windows it is the page file, a hidden file: C:\\pagefile.sys.']],
      alt: 'Dara works at night with four apps open. Inside, a list shows what RAM holds; when it is full, the OS moves parts of memory to the page file on the SSD.',
    },
  } satisfies Record<SoftwareStep, SoftwareStepText>,
  note: 'Product names are examples only. Not affiliated with Microsoft, Google or Spotify.',
};

/* ---------------------------------------------------------------- Install an operating system */
export const INSTALL_STEPS = 12;
export const ISO = 'Win11_26H2_English_x64.iso';    // an example name: the real one changes with each version

export interface InstallStepText {
  title: string;
  place: 'pc' | 'laptop';
  dara?: boolean;
  what: string;
  note?: string;
  more?: string;
  words: Words;
}

export const INSTALL = {
  title: 'Install an operating system',
  parts: [
    { n: 1, name: 'Make a bootable USB stick', steps: [1, 2, 3, 4, 5] },
    { n: 2, name: 'Install Windows', steps: [6, 7, 8, 9, 10] },
    { n: 3, name: 'First start', steps: [11, 12] },
  ],
  where: { pc: "Computer shop · the technician's PC", laptop: "Computer shop · Dara's new laptop" },
  panels: { screenPc: "On the shop PC's screen", screenLaptop: "On Dara's laptop screen", files: 'Where the files are', filesHint: 'what each drive holds at this step' },
  links: { screen: 'its screen', files: 'its files' },
  names: { dara: 'Dara', tech: 'Technician' },
  usbStick: 'USB stick',
  boxes: {
    server: ['Download servers', 'on the internet'],
    pc: ['Shop PC', "the technician's computer"],
    usb: ['USB stick', 'at least 8 GB'],
    laptop: ["Dara's laptop", 'sold without an OS'],
  } as Record<string, [string, string]>,
  rows: {
    isoServer: 'Windows 11 disk image', rufusServer: 'Rufus (from rufus.ie)', rufusFile: 'rufus-4.16.exe',
    notIn: 'not plugged in yet', old: 'old files', oldErase: 'old files: will be erased', installer: 'Windows installer (bootable)',
    fw: 'Firmware chip', ramEmpty: 'RAM: empty', ramSetup: 'RAM: Windows Setup', ramWin: 'RAM: Windows 11',
    ssdEmpty: 'SSD: empty', ssdCopy: 'SSD: Windows 11 (copying)', ssdWin: 'SSD: Windows 11', unplugged: 'unplugged', installed: 'Windows 11 installed',
  },
  flows: { download: 'download', writes: 'Rufus writes', starts: 'starts Setup', copies: 'copies Windows', boots: 'starts Windows' },
  screens: {
    ms: { tab: 'Download Windows 11', url: 'microsoft.com/software-download/windows11', h: 'Download Windows 11 Disk Image (ISO) for x64 devices',
          edition: 'Windows 11 (multi-edition ISO for x64 devices)', lang: 'English', confirm: 'Confirm', downloading: 'Downloading' },
    rufus: { title: 'Rufus 4.16', drive: 'Drive Properties', device: 'Device', deviceVal: 'USB stick (E:)', boot: 'Boot selection',
             bootEmpty: 'Disk or ISO image (Please select)', select: 'Select', image: 'Image Option', imageVal: 'Standard Windows installation',
             part: 'Partition scheme', partVal: 'GPT', target: 'Target system', targetVal: 'UEFI (non CSM)', format: 'Format Options',
             status: 'Status', ready: 'READY', start: 'Start', close: 'Close' },
    ux: { title: 'Windows User Experience', q: 'Customize Windows installation?', ok: 'OK', cancel: 'Cancel',
          opts: ['Remove requirement for 4GB+ RAM, Secure Boot and TPM 2.0', 'Remove requirement for an online Microsoft account',
                 'Create a local account with username:', "Set regional options to the same values as this user's",
                 'Disable data collection (Skip privacy questions)', 'Disable BitLocker automatic device encryption'] },
    warn: { title: 'Rufus', l1: "WARNING: ALL DATA ON DEVICE 'USB stick (E:)'", l2: 'WILL BE DESTROYED.', l3: 'To continue with this operation, click OK.', l4: 'To quit click CANCEL.' },
    bootMenu: { title: 'Boot Menu', items: ['USB stick (UEFI)', 'Internal SSD (empty)'], hint: '↑ ↓ to choose   Enter to start' },
    setup: { win: 'Windows 11 Setup', next: 'Next', install: 'Install',
             start: { h: 'Install or repair?', a: 'Install Windows 11', b: 'Repair my PC', agree: ['I agree everything will be deleted including', 'files, apps, and settings'] },
             key: { h: 'Product key', box: 'Product key', none: "I don't have a product key" },
             where: { h: 'Choose a drive', col: 'Name', row: 'Drive 0 Unallocated Space' },
             copy: { h: 'Installing Windows 11', sub: 'Your PC will restart several times.' } },
    oobe: { h: 'Choose your country or region', list: ['Cabo Verde', 'Cambodia', 'Cameroon', 'Canada'], yes: 'Yes' },
  },
  ok: 'Press OK', again: 'See the first question again',
  warnSay: 'Then a warning: everything on the USB stick will be erased. The technician checks it is the right stick and presses OK.',
  steps: [
    { title: 'Download the disk image', place: 'pc',
      what: `On a working computer, the technician opens Microsoft's Download Windows 11 page and downloads the disk image for x64 devices. It is saved in Downloads (for example ${ISO}; the name changes with each version).`,
      words: [['Disk image (ISO file)', 'one file that holds everything an installation disc would hold.'], ['x64', 'the 64-bit processors in most Windows laptops and desktop PCs.']] },
    { title: 'Plug in a USB stick and open Rufus', place: 'pc',
      what: "The technician plugs in a USB stick of at least 8 GB (Microsoft's minimum for installation media) and opens Rufus. Under Device, Rufus shows the stick.",
      words: [['Rufus', 'a program that turns a disk image into a USB stick a computer can start from. Free and open source (GPL 3), for Windows, from rufus.ie.']] },
    { title: 'Choose the image and the settings', place: 'pc',
      what: "Under Boot selection, Select opens the disk image. Rufus fills in the rest: Standard Windows installation, the GPT partition scheme and the UEFI (non CSM) target system, which suit today's laptops.",
      words: [['UEFI', "the kind of firmware in today's computers."], ['GPT', 'the way of dividing a drive into parts that UEFI firmware expects.']] },
    { title: 'Press Start: two questions', place: 'pc',
      what: 'First Rufus offers to change how Windows will install. The technician clears every box and presses OK, so Windows installs unchanged.',
      words: [] },
    { title: 'Rufus writes the stick', place: 'pc',
      what: 'Rufus erases the stick, copies the installer onto it and shows READY. The stick is now bootable.',
      words: [['Bootable', 'a firmware can start a program from it, here Windows Setup.']] },
    { title: "Start Dara's laptop from the stick", place: 'laptop',
      what: "The technician plugs the stick into Dara's laptop, switches it on and presses the boot-menu key (often F12 or Esc; it differs by maker). Choosing the USB stick starts Windows Setup.",
      words: [['Boot menu', 'a list, shown by the firmware, of the drives it can start from.']] },
    { title: 'Install or repair?', place: 'laptop',
      what: 'Windows Setup asks for the language and the keyboard, then whether to install or repair. The technician chooses Install Windows 11 and ticks the box agreeing that everything on the drive will be deleted.',
      words: [['Windows Setup', 'the installer program on the USB stick.']] },
    { title: 'Product key, edition and licence', place: 'laptop',
      what: "Dara's laptop came without Windows, so it has no product key: the technician chooses I don't have a product key, then the edition, then Accept for the licence terms.",
      note: 'Windows still needs a licence: until a bought product key is entered, this copy is not activated.',
      words: [['Product key', 'a code that proves a copy of Windows was paid for.'], ['Activated', 'Windows has checked that its product key is genuine.']] },
    { title: 'Choose where to install', place: 'laptop',
      what: "Setup lists the laptop's drives. The empty SSD shows as Drive 0 Unallocated Space: the technician selects it, presses Next, then Install.",
      words: [['Unallocated space', 'part of a drive not yet set up to hold files.']] },
    { title: 'Windows is copied to the SSD', place: 'laptop',
      what: 'Setup copies Windows from the stick to the SSD and sets it up. The laptop restarts on its own, now from the SSD: the boot-menu choice was for one start only.',
      words: [] },
    { title: 'First setup', place: 'laptop', dara: true,
      what: "Windows starts from the SSD for the first time and asks a few questions: country or region, keyboard, Wi-Fi, Dara's account and PIN, and privacy settings. The USB stick is no longer needed.",
      words: [['PIN', 'a short number code to sign in to this one laptop.']] },
    { title: 'Done: the Windows desktop', place: 'laptop', dara: true,
      what: 'Windows is installed. From now on the firmware starts Windows from the SSD every time, as in Scene 1.',
      more: 'Back to how software runs a computer',
      words: [] },
  ] satisfies InstallStepText[] as InstallStepText[],
  note: 'Product names identify the software only. Not affiliated with Microsoft or the Rufus project.',
};
