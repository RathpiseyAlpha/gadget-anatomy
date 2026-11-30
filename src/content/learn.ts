// The words of the two "learn" pages (SPEC decision 21, design/software-illustration-plan.md):
//   #/learn/software/<step>  How software runs a computer: Scene 1 (no operating system) and the memory step of Scene 2
//   #/learn/install/<step>   Install an operating system: from the disk image to the desktop, with Rufus
// Real situations only, no comparisons. Wording is changed here, never in the drawing code (src/ui/learn-*.ts).
// Screen words are real only where a source gives them: Rufus's own text file (res/loc/rufus.loc), Microsoft's Download
// Windows 11 page, the Pureinfotech setup guides (all read 2026-11-30, listed in the plan, section 6.2). Setup headings
// are our own words, because no source gives the redesigned setup's titles.

export type Words = [term: string, meaning: string][];

/* ---------------------------------------------------------------- How software runs a computer */
export type SoftwareStep =
  | '1.1' | '1.2' | '1.3'
  | '2.1' | '2.2' | '2.3' | '2.4' | '2.5' | '2.6' | '2.7'
  | '3.1'
  | '4.1' | '4.2' | '4.3' | '4.4';

export const SOFTWARE_ORDER: SoftwareStep[] = [
  '1.1', '1.2', '1.3',
  '2.1', '2.2', '2.3', '2.4', '2.5', '2.6', '2.7',
  '3.1',
  '4.1', '4.2', '4.3', '4.4',
];

export type DriverMode = 'none' | 'ok' | 'wrong';
export type SecurityTab = 'lock' | 'encrypt' | 'perm';
export type NetMode = 'both' | 'web' | 'mail';
export type ErrorState = 'normal' | 'frozen' | 'closed';
export type UiTask = '1' | '30';
export type ShellKind = 'bash' | 'ps';
export type UtilityKind = 'protect' | 'clean' | 'backup' | 'watch';

export interface SoftwareStepText {
  place: 'shop' | 'home' | 'split';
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
    { n: 2, name: 'Four apps open', steps: ['2.1', '2.2', '2.3', '2.4', '2.5', '2.6', '2.7'] as SoftwareStep[] },
    { n: 3, name: '1 folder or 30', steps: ['3.1'] as SoftwareStep[] },
    { n: 4, name: 'Four problems', steps: ['4.1', '4.2', '4.3', '4.4'] as SoftwareStep[] },
  ],
  links: { screen: 'its screen', inside: 'inside it', compare: 'both ways', phone: "Vannak's screen" },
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
  names: { dara: 'Dara', tech: 'Technician', sibling: 'Younger sibling', vannak: 'Vannak', admin: 'School IT admin' },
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
  process: {
    nextBtn: 'Switch CPU turn',
    programs: [
      { id: 'os', name: 'Operating system', job: 'checks keyboard, battery & schedules the next turn' },
      { id: 'music', name: 'Music player', job: 'decodes the next slice of audio so playback stays smooth' },
      { id: 'slides', name: 'Slides app', job: 'draws the heading Dara just typed onto the slide' },
      { id: 'browser', name: 'Browser', job: 'loads a science diagram in the background tab' },
      { id: 'sheet', name: 'Spreadsheet', job: 'recalculates averages in the open data table' },
    ],
    panelHint: 'one CPU core shown for clarity; real CPUs have several, each taking turns the same way',
    readout: (name: string, job: string) => `Running on this core now: ${name} (${job}). Because the OS switches rapidly, the music keeps playing while Dara edits slides.`,
  },
  files: {
    saveBtn: 'Press Save',
    resetBtn: 'Edit slide again',
    path: 'Users/Dara/School/Biology_Slides.pptx',
    owner: 'Owner: Dara',
    unsavedReadout: 'Changes to Biology_Slides.pptx exist only in RAM right now. Press Save to ask the OS to write the file to the SSD.',
    savedReadout: 'Saved: the OS wrote Biology_Slides.pptx into Users/Dara/School/ on the SSD and recorded Dara’s account as its owner.',
    panelHint: 'the OS turns Save into exact writes on the SSD and tracks folder paths and ownership',
  },
  device: {
    buttons: [
      { id: 'none' as DriverMode, label: 'No driver' },
      { id: 'ok' as DriverMode, label: 'Driver installed' },
      { id: 'wrong' as DriverMode, label: 'Wrong driver' },
    ],
    readout: {
      none: 'No driver: Windows lists "Driver unavailable". The print job waits in the queue and nothing prints because the OS does not know this printer’s commands.',
      ok: 'Driver installed: the printer driver turns the slides app’s print request into commands this printer model understands. The handout prints cleanly. (Often the OS installs the driver itself or uses a built-in general driver.)',
      wrong: 'Wrong driver: the driver sends commands meant for a different printer model, so the printer outputs pages of strange symbols.',
    },
    panelHint: 'a device driver translates app requests into commands a specific hardware model understands',
  },
  security: {
    buttons: [
      { id: 'lock' as SecurityTab, label: 'Lock & accounts' },
      { id: 'encrypt' as SecurityTab, label: 'SSD encryption' },
      { id: 'perm' as SecurityTab, label: 'Phone permissions' },
    ],
    readout: {
      lock: 'Dara’s younger sibling opens the laptop: the lock screen asks for a PIN or fingerprint. Signed in to the sibling’s own account, Dara’s School folder will not open.',
      encrypt: 'The SSD is encrypted (Device encryption or BitLocker on Windows, depending on edition; FileVault on macOS). A thief who moves the SSD into another computer cannot read the files.',
      perm: 'On Vannak’s phone, a new app asks "Allow access to your photos?" and Vannak chooses Don’t allow. Phones ask per app; most Windows desktop programs can read your folders without asking.',
    },
    panelHint: 'separate accounts, disk encryption and per-app permissions protect files in different ways',
  },
  network: {
    buttons: [
      { id: 'both' as NetMode, label: 'Browser + Email' },
      { id: 'web' as NetMode, label: 'Browser only' },
      { id: 'mail' as NetMode, label: 'Email only' },
    ],
    readout: {
      both: 'Both the browser and the email app hand their data to the OS. The OS runs the Wi-Fi chip and network protocols so both apps share one connection without building their own.',
      web: 'Browser sends a page request through the OS network protocols to the Wi-Fi chip—the browser never talks to the radio hardware directly.',
      mail: 'Email app sends a message to Dara’s teammates through the same OS network protocols and Wi-Fi chip.',
    },
    panelHint: 'apps hand data to the OS network stack; the OS runs protocols and the Wi-Fi chip',
  },
  error: {
    freezeBtn: 'Freeze spreadsheet',
    closeBtn: 'Close the program',
    resetBtn: 'Open spreadsheet again',
    readout: {
      normal: 'All four apps run in separate areas of RAM. Click "Freeze spreadsheet" to see what happens when one program stops responding.',
      frozen: 'Spreadsheet stopped responding! The OS offers "Close the program, or wait". Music keeps playing and slides stay open because each program has its own area of memory.',
      closed: 'The OS ended only the frozen spreadsheet and reclaimed its RAM. The operating system, music player and slides app never crashed.',
    },
    panelHint: 'memory isolation keeps one failed app from taking down the OS or other open apps',
  },
  ui: {
    taskBtns: [
      { id: '1' as UiTask, label: 'Task: 1 folder' },
      { id: '30' as UiTask, label: 'Task: 30 folders' },
    ],
    shellBtns: [
      { id: 'bash' as ShellKind, label: 'bash (Linux / macOS)' },
      { id: 'ps' as ShellKind, label: 'PowerShell (Windows)' },
    ],
    cmd: {
      bash1: 'mkdir Biology_Project && ls',
      bash30: 'mkdir Student_{01..30} && ls',
      ps1: 'mkdir Biology_Project; dir',
      ps30: '1..30 | ForEach-Object { mkdir ("Student_{0:D2}" -f $_) }; dir',
    },
    readout: {
      '1': 'For 1 folder, the GUI (right-click → New folder → type Biology_Project) is visual and easy to learn without memorising a command. The CLI still works, once you know the command.',
      '30': 'For 30 student folders on the school file server, the GUI repeats the same clicks 30 times. In a CLI terminal, one tested line creates Student_01 to Student_30 at once.',
    },
    panelHint: '8th OS job: visual (GUI) or typed commands (CLI)',
  },
  utilities: {
    choices: [
      { id: 'protect' as UtilityKind, label: 'Antivirus' },
      { id: 'clean' as UtilityKind, label: 'Cleanup & uninstall' },
      { id: 'backup' as UtilityKind, label: 'Backup' },
      { id: 'watch' as UtilityKind, label: 'System monitor' },
    ],
    resetBtn: 'Trigger alert again',
    wrong: {
      protect: 'Antivirus scans and quarantines harmful files—it does not solve this problem.',
      clean: 'Disk cleanup and the uninstaller free up storage space—they do not fix this problem.',
      backup: 'Backup restores copies saved earlier on another drive—it does not fix this alert.',
      watch: 'System monitor inspects CPU/RAM usage and ends runaway apps—it does not fix this alert.',
    },
    steps: {
      '4.1': {
        answer: 'protect' as UtilityKind,
        alert: 'Chat file: Slides_Template.pdf (really .pdf.exe)',
        unsolved: 'A hacked classmate’s account sent Slides_Template.pdf.exe. Windows hides known extensions, so Dara sees Slides_Template.pdf. Pick the utility that protects the laptop.',
        solved: 'Fixed: Antivirus scanned the file, found harmful code and quarantined it where it cannot run. Also in this group: Firewall (blocks unwanted network connections) and Password manager (one strong password per site).',
        extras: ['Antivirus: scans & quarantines harmful files', 'Firewall: blocks unwanted network connections', 'Password manager: one strong password per site'],
      },
      '4.2': {
        answer: 'clean' as UtilityKind,
        alert: 'Warning: Storage almost full',
        unsolved: 'Dara sees "Storage almost full" while exporting slides. Pick the utility that frees space safely.',
        solved: 'Fixed: Disk cleanup deleted temporary files and the uninstaller removed an unused game. Note: defragmentation rearranges files on a hard disk; an SSD does not need it.',
        extras: ['Disk cleanup: removes temporary files', 'Uninstaller: removes apps you no longer use', 'Defragmentation: hard disks only (SSDs do not need it)'],
      },
      '4.3': {
        answer: 'backup' as UtilityKind,
        alert: 'Biology_Slides.pptx deleted (Recycle Bin empty)',
        unsolved: 'Dara deleted Biology_Slides.pptx by mistake and emptied the Recycle Bin. Pick the utility that brings the file back.',
        solved: 'Fixed: Backup restored last week’s saved copy from the external USB drive back onto Dara’s SSD. A backup helps only if it was made before the problem.',
        extras: ['External USB drive: keeps copies separate from the laptop', 'Rule: a backup helps only if made before loss', 'Cloud backup works the same way over the internet'],
      },
      '4.4': {
        answer: 'watch' as UtilityKind,
        alert: 'Laptop slow · cooling fan running loud',
        unsolved: 'Dara’s laptop turns sluggish and the fan spins loudly. Pick the utility that shows what is using the CPU and ends it.',
        solved: 'Fixed: System monitor (Task Manager on Windows, Activity Monitor on macOS) ended the runaway app. System info lists hardware/OS; official OS updates handle drivers. Separate registry cleaners are unsupported by Microsoft and unnecessary.',
        extras: ['System monitor: Task Manager / Activity Monitor', 'System info & OS updates: hardware specs & safe drivers', 'Avoid registry cleaners (unsupported by Microsoft)'],
      },
    },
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
    '2.1': {
      place: 'home', night: true, where: 'At home · Sunday, 9:00 PM', title: 'Process management: sharing the CPU',
      what: 'Each CPU core runs one program at a time and switches between them rapidly. The OS decides which program goes next, starts programs and ends them.',
      example: 'Example: Spotify, Chrome, PowerPoint and Excel open at once.',
      words: [['Process', 'a running program loaded into memory.'],
              ['Scheduling', 'the OS choosing which program gets the CPU next.']],
      alt: 'Dara works at night with four apps open. Inside, a single CPU core takes rapid turns running the OS, music player, slides app, browser and spreadsheet.',
    },
    '2.2': {
      place: 'home', night: true, where: 'At home · Sunday, 9:00 PM', title: 'Memory management: sharing RAM',
      what: 'Every open program needs space in RAM, the fast memory the CPU works from. The OS gives each program its space and takes it back when the program closes.',
      example: 'Example: Spotify, Chrome, PowerPoint and Excel all open.',
      words: [['RAM', 'fast working memory. It empties when the power goes off.'],
              ['Virtual memory', 'space on the SSD used as extra memory when RAM is full. On Windows it is the page file, a hidden file: C:\\pagefile.sys.']],
      alt: 'Dara works at night with four apps open. Inside, a list shows what RAM holds; when it is full, the OS moves parts of memory to the page file on the SSD.',
    },
    '2.3': {
      place: 'home', night: true, where: 'At home · Sunday, 9:10 PM', title: 'File management: saving to folders',
      what: 'When Dara presses Save, the slides app asks the OS to write the file. The OS places it in folders on the SSD and records who owns it.',
      words: [['File system', 'how the OS organises files into folders on a drive and tracks who owns each file.'],
              ['Path', 'the folder route to a file, such as Users/Dara/School/Biology_Slides.pptx.']],
      alt: 'Dara saves Biology_Slides.pptx at her desk. Inside, the OS writes the file from RAM into the Users/Dara/School folder on the SSD and stamps Dara as owner.',
    },
    '2.4': {
      place: 'home', night: true, where: 'At home · Sunday, 9:15 PM', title: 'Device management: printer drivers',
      what: 'Dara plugs in a USB printer to print handouts. The OS uses a device driver to translate the app’s print request into commands this printer understands.',
      words: [['Device driver', 'system software that lets the OS control a specific piece of hardware.'],
              ['Print queue', 'the waiting list of documents ready to be sent to a printer.']],
      alt: 'Dara connects a USB printer to her laptop. Toggling between No driver, Driver installed and Wrong driver shows queued errors, a clean handout or garbled symbols.',
    },
    '2.5': {
      place: 'home', night: true, where: 'At home · Sunday, 9:20 PM', title: 'Security and access control',
      what: 'The OS checks who is using the device, keeps each account’s folders private, encrypts the SSD and—on phones—asks before an app reads personal data.',
      words: [['Access control', 'checking who signed in before opening accounts or folders.'],
              ['Encryption', 'scrambling stored files so they cannot be read without the key.']],
      alt: 'Dara’s younger sibling hits the laptop lock screen; an encrypted SSD shows scrambled bytes; Vannak’s phone asks for photo permission and Vannak selects Don’t allow.',
    },
    '2.6': {
      place: 'home', night: true, where: 'At home · Sunday, 9:25 PM', title: 'Networking: sharing one Wi-Fi chip',
      what: 'The OS operates the Wi-Fi chip and runs the network protocols, so the browser and email app share one connection without building their own networking code.',
      words: [['Network protocol', 'agreed rules for addressing, splitting and sending data across a network.'],
              ['Wi-Fi chip', 'radio hardware on the main board operated by the OS and its driver.']],
      alt: 'Dara uses a browser and an email app together. Inside, both apps send requests through the OS network protocols to the single Wi-Fi chip on the main board.',
    },
    '2.7': {
      place: 'home', night: true, where: 'At home · Sunday, 9:30 PM', title: 'Error handling: one app stops responding',
      what: 'The spreadsheet freezes, but the music keeps playing and the slides stay open. Because each program has its own area of RAM, the OS can close the failed app alone.',
      words: [['Fault isolation', 'keeping each program in its own area of memory so one failure does not crash the OS.'],
              ['Not responding', 'a program has stopped answering the OS’s checks.']],
      alt: 'The spreadsheet freezes on Dara’s screen with a Close or Wait dialog. Inside RAM, the music player and slides app keep running in separate memory spaces.',
    },
    '3.1': {
      place: 'split', night: false, where: 'Home (GUI) & school server room (CLI)', title: '1 folder or 30: GUI and CLI',
      what: 'The user interface is the eighth job of the OS: a graphical interface (GUI) with windows and clicks, or a command-line interface (CLI) where commands are typed in a terminal.',
      words: [['GUI', 'graphical user interface: windows, icons, menus and a pointer—visual and easy to learn.'],
              ['CLI', 'command-line interface: typing text commands in a terminal—fast for repeating tasks.']],
      alt: 'Left: Dara creates one folder using a graphical window. Right: the school IT admin types one terminal command to create thirty student folders Student_01 to Student_30.',
    },
    '4.1': {
      place: 'home', night: true, where: 'At home · Utility 1 of 4: Protect', title: 'A harmful file in the group chat',
      what: 'Utilities are system software that help look after the computer. A classmate’s hacked account sends Slides_Template.pdf.exe—pick the utility that stops it.',
      words: [['Utility software', 'system software that protects, cleans, backs up or monitors a computer.'],
              ['Quarantine', 'moving a harmful file into a locked area where it cannot run.']],
      alt: 'A disguised Slides_Template.pdf.exe file arrives in Dara’s group chat. Choosing Antivirus scans and quarantines it safely; Firewall and Password manager are shown alongside.',
    },
    '4.2': {
      place: 'home', night: true, where: 'At home · Utility 2 of 4: Clean & speed up', title: 'Storage almost full',
      what: 'Dara’s laptop warns that storage is almost full right before exporting slides. Pick the utility that frees space safely.',
      words: [['Disk cleanup', 'removes temporary files and caches that programs no longer need.'],
              ['Defragmentation', 'rearranges split files on a spinning hard disk; an SSD does not need it.']],
      alt: 'Dara’s screen warns Storage almost full. Choosing Disk cleanup and uninstaller clears temporary files and removes an unused game to free SSD space.',
    },
    '4.3': {
      place: 'home', night: true, where: 'At home · Utility 3 of 4: Keep copies', title: 'Deleted slides and empty Recycle Bin',
      what: 'Dara accidentally deleted Biology_Slides.pptx and emptied the Recycle Bin. Pick the utility that recovers the presentation.',
      words: [['Backup', 'a spare copy of files kept on another drive or online before trouble happens.']],
      alt: 'Dara’s Recycle Bin is empty and Biology_Slides.pptx is missing. Choosing Backup copies last week’s saved file back from the external USB drive onto the SSD.',
    },
    '4.4': {
      place: 'home', night: true, where: 'At home · Utility 4 of 4: Watch & update', title: 'Slow laptop and loud cooling fan',
      what: 'The laptop suddenly slows down and its cooling fan spins loudly. Pick the utility that shows which program is using the CPU and ends it.',
      words: [['System monitor', 'shows live CPU and RAM use per program (Task Manager / Activity Monitor).'],
              ['Driver updates', 'get them from the OS update tool or maker’s site—skip third-party cleaners.']],
      alt: 'Dara’s laptop fan spins loudly. Choosing System monitor identifies a runaway program using most of the CPU and ends it; system info and official update notes sit below.',
    },
  } satisfies Record<SoftwareStep, SoftwareStepText>,
  note: 'Product names are examples only. Not affiliated with Microsoft, Apple, Google or Spotify.',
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
