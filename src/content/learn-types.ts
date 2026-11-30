// The words for #/learn/software-types/<step> (SPEC decision 21, design/software-illustration-plan.md Part 2, Scenes 5–7):
//   Scene 5 · "Three teammates, three devices" — Desktop vs Mobile OS (5.1) and Four app formats + Wi-Fi test (5.2)
//   Scene 6 · "Which video editor?" — Commercial, Shareware, Freeware, Open source, Public domain (6.1)
//   Scene 7 · "Checklist before 8:00 AM" — Ten kinds of application software in two interactive rounds (7.1, 7.2)
// Real situations only, zero analogies, no course names or week numbers. Every label shown in SVG lives here.
import type { Words } from './learn.ts';

export type SoftwareTypesStep = '5.1' | '5.2' | '6.1' | '7.1' | '7.2';
export const SOFTWARE_TYPES_ORDER: SoftwareTypesStep[] = ['5.1', '5.2', '6.1', '7.1', '7.2'];

export type OsFocus = 'both' | 'desktop' | 'mobile';
export type LicenceId = 'commercial' | 'shareware' | 'freeware' | 'open-source' | 'public-domain';
export type AppKindId =
  | 'word'
  | 'spreadsheet'
  | 'presentation'
  | 'database'
  | 'notes'
  | 'calendar'
  | 'project'
  | 'suite'
  | 'finance'
  | 'accounting';

export interface TypesStepText {
  where: string;
  title: string;
  what: string;
  example?: string;
  words: Words;
  alt: string;
}

export interface LicenceCard {
  id: LicenceId;
  name: string;
  short: string;
  rule: string;
  copyright: string;
  code: string;
  whatYouMayDo: string;
  examples: string;
  screenTitle: string;
  screenNormal: string[];
  screenTrialExpired: string[];
  screenCode: string[];
  expiresTrial: boolean;
  openCode: boolean;
  publicDomain?: boolean;
}

export interface ChecklistTask {
  id: AppKindId;
  round: '7.1' | '7.2';
  task: string;
  shortTask: string;
  who: 'dara' | 'team' | 'clerk';
  kindName: string;
  shortKind: string;
  examples: string;
  whyRight: string;
  whyOther: string;
  screenTitle: string;
}

export const SOFTWARE_TYPES = {
  title: 'Apps, platforms and licences',
  scenes: [
    { n: 5, name: 'Three teammates', steps: ['5.1', '5.2'] as SoftwareTypesStep[] },
    { n: 6, name: 'Which video editor?', steps: ['6.1'] as SoftwareTypesStep[] },
    { n: 7, name: 'Checklist before 8:00 AM', steps: ['7.1', '7.2'] as SoftwareTypesStep[] },
  ],
  names: { dara: 'Dara', sora: 'Sora', vannak: 'Vannak', clerk: 'Shop clerk', maker: 'Maker', volunteer: 'Volunteer' },
  links: { screens: 'their screens', compare: 'what differs', screen: 'its screen', detail: 'all five', checklist: 'the checklist' },
  panels: {
    s51Screens: 'Their screens, side by side',
    s51Bottom: 'Desktop OS and mobile OS: what differs',
    s51Hint: 'each OS is built around the hardware it runs on',
    s52Screens: 'What appears on each screen',
    s52Bottom: 'Where each app lives, and whether it needs Wi-Fi',
    s52Hint: 'turn off Wi-Fi to see which apps keep running',
    s61Screen: "On Dara's screen",
    s61Bottom: 'Five licence groups (click one to inspect)',
    s61Hint: 'one program can fit more than one group',
    s7Screen: 'The software for this task',
    s7Bottom: "Dara's checklist before 8:00 AM",
    s7Hint: 'pick the kind of software that fits the highlighted task',
  },
  os: {
    controls: [
      { id: 'both' as OsFocus, label: 'Compare both' },
      { id: 'desktop' as OsFocus, label: 'Desktop OS' },
      { id: 'mobile' as OsFocus, label: 'Mobile OS' },
    ],
    readout: {
      both: 'Dara (Windows) and Sora (Chrome OS) run desktop operating systems; Vannak runs a mobile operating system built for touch, sensors and battery life.',
      desktop: 'Desktop OS (Windows, macOS, Linux, Chrome OS): large screen with several windows side by side, keyboard and mouse/touchpad, folders you organise yourself, apps from many places.',
      mobile: 'Mobile OS (Android, iOS, HarmonyOS; also KaiOS, Tizen, Sailfish OS): upright touch screen, camera and GPS sensors, strict battery saving, apps mostly from one store, and per-app permissions.',
    },
    desktopBox: {
      title: 'Desktop OS',
      sub: 'Windows · macOS · Linux · Chrome OS',
      rows: [
        'Screen: large, several windows side by side',
        'Input: keyboard and mouse or touchpad',
        'Files: folders you organise yourself',
        'Apps: from websites, stores or installers',
      ],
    },
    mobileBox: {
      title: 'Mobile OS',
      sub: 'Android · iOS · HarmonyOS · KaiOS · Tizen · Sailfish',
      rows: [
        'Screen: upright touch screen, one app at a time',
        'Hardware: camera, GPS, strict battery saving',
        'Apps: mostly downloaded from one app store',
        'Permissions: each app asks before reading photos or location',
      ],
    },
    desktopScreen: { win1: 'Biology slides', win2: 'Users/Dara/School', caption: 'Desktop OS · laptop' },
    mobileScreen: { title: 'New photo editor', ask: 'Allow access to', ask2: 'your photos?', deny: "Don't allow", allow: 'Allow', caption: 'Mobile OS · phone' },
  },
  formats: {
    wifiOff: 'Turn off Wi-Fi',
    wifiOn: 'Turn Wi-Fi back on',
    routerOn: 'Wi-Fi ON',
    routerOff: 'Wi-Fi OFF',
    readoutOn: 'Wi-Fi is on: all four formats work. Notice that Sora and the school IT admin never have to update a web app on every computer—the server updates once for everyone.',
    readoutOff: "Wi-Fi is off: Dara's desktop app keeps running from the SSD and Vannak's mobile notes app still opens saved notes. Sora's web app and Vannak's mobile web app cannot reach their server (some web apps keep an offline copy; this one does not).",
    altOff: 'Wi-Fi is switched off. Dara’s desktop app and Vannak’s installed mobile notes app still work from local storage; Sora’s web app and Vannak’s mobile web app show no internet connection.',
    cards: [
      { id: 'desktop', title: 'Desktop app', who: "Dara's laptop", onOk: 'Runs from laptop SSD', offText: 'Still works offline', worksOffline: true },
      { id: 'web', title: 'Web app', who: "Sora's Chromebook", onOk: 'Runs in browser from server', offText: 'No internet · server unreachable', worksOffline: false },
      { id: 'mobile', title: 'Mobile app', who: "Vannak's phone", onOk: 'From app store · touch UI', offText: 'Saved notes still open', worksOffline: true },
      { id: 'mweb', title: 'Mobile web app', who: "Vannak's browser", onOk: 'Phone site · no install', offText: 'No internet · page unreachable', worksOffline: false },
    ],
    boxes: {
      local: ['On the devices', 'installed on SSD / phone flash'],
      localRows: ['Dara: desktop slides app (updates per PC)', 'Vannak: mobile notes app + saved notes', 'School IT: 30 lab PCs each need updates'],
      wifi: ['Wi-Fi router', 'local connection'],
      server: ['Remote web server', 'on the internet'],
      serverRows: ['Web app (Sora): nothing to install', 'Mobile web app (Vannak): in phone browser', 'One server update reaches every user'],
    },
    flows: { local: 'local storage', live: 'loads live', blocked: 'blocked' },
  },
  licences: {
    trialOn: 'Jump past the trial',
    trialOff: 'Back to Day 1',
    codeOn: 'Show the source code',
    codeOff: 'Hide source code',
    day1: 'Day 1',
    day31: 'Day 31 · trial ended',
    badgeFree: 'Free',
    badgePaid: 'Paid',
    badgeLocked: 'Trial ended',
    badgeClosed: 'Code private',
    badgeOpen: 'Code public',
    badgeCopy: 'Copyrighted',
    badgeNoCopy: 'No copyright',
    note: 'One program can fit more than one group (an open-source program can also be sold); these five show the main licence rules.',
    readoutTrial: 'Past the trial period: Shareware stops and asks for a paid licence. Freeware, open source and public domain still cost nothing.',
    readoutCode: 'Source code view: commercial, shareware and freeware publish only the finished program. Open source publishes the code under a licence (Shotcut: GPL); public domain has no copyright at all.',
    items: [
      {
        id: 'commercial',
        name: 'Commercial',
        short: 'Commercial',
        rule: 'Buy or subscribe',
        copyright: 'Yes',
        code: 'Not published',
        whatYouMayDo: 'Buy a licence or pay a subscription to use it. Copyrighted; source code is kept private.',
        examples: 'Adobe Premiere Pro, Microsoft 365.',
        screenTitle: 'Commercial video editor',
        screenNormal: ['Subscription active', 'Full export & editing tools unlocked.', 'Licence: paid commercial software.'],
        screenTrialExpired: ['Subscription active', 'Paid plan continues until cancelled.', 'Cost: monthly or yearly fee.'],
        screenCode: ['Source code not published.', 'You receive only the finished program', '(compiled binary). Editing the code', 'is not allowed by the licence.'],
        expiresTrial: false,
        openCode: false,
      },
      {
        id: 'shareware',
        name: 'Shareware',
        short: 'Shareware',
        rule: 'Free trial, then pay',
        copyright: 'Yes',
        code: 'Not published',
        whatYouMayDo: 'Use it free for a trial period, then pay to keep using it. Copyrighted; source code is private.',
        examples: 'Trial versions of paid video editors.',
        screenTitle: 'Shareware video editor',
        screenNormal: ['Free trial active (Day 1)', 'Edit and test the program before buying.', 'Export works during the trial period.'],
        screenTrialExpired: ['Trial ended', 'Buy a licence key to keep using', 'this video editor.', '[ Buy licence ]   [ Quit ]'],
        screenCode: ['Source code not published.', 'You receive only the finished program.', 'Paying unlocks full use, not the', 'underlying source code.'],
        expiresTrial: true,
        openCode: false,
      },
      {
        id: 'freeware',
        name: 'Freeware',
        short: 'Freeware',
        rule: 'Free, no time limit',
        copyright: 'Yes',
        code: 'Not published',
        whatYouMayDo: 'Use it free with no time limit; the owner keeps copyright and all other rights, and keeps source code private.',
        examples: 'DaVinci Resolve (free version), Google Chrome, Adobe Acrobat Reader.',
        screenTitle: 'Freeware video editor',
        screenNormal: ['Free with no time limit', 'Use indefinitely without paying.', 'Copyrighted by its maker.'],
        screenTrialExpired: ['Day 31 · Still free', 'Freeware never expires into a paid lock.', 'Owner keeps all copyright rights.'],
        screenCode: ['Source code not published.', 'Free to use does not mean open source:', 'you get only the finished program,', 'and cannot inspect or change its code.'],
        expiresTrial: false,
        openCode: false,
      },
      {
        id: 'open-source',
        name: 'Open source',
        short: 'Open source',
        rule: 'Read, edit & share code',
        copyright: 'Yes (open licence)',
        code: 'Published',
        whatYouMayDo: 'Copyrighted under an open licence that lets anyone use, read, change and share the source code under its terms.',
        examples: 'Shotcut (GPL), Kdenlive, LibreOffice, Firefox, VLC, Linux, Python, Blender.',
        screenTitle: 'Open-source video editor',
        screenNormal: ['Free & open source (Shotcut · GPL)', 'Trim clip, export MP4, no trial limit.', 'Licence grants rights to share & improve.'],
        screenTrialExpired: ['Day 31 · Still free', 'No trial lock or subscription.', 'Copyrighted under GNU GPL v3+.'],
        screenCode: ['/* Shotcut — GNU GPL v3+ (copyrighted) */', 'void trimClip(Clip c, int inPt, int outPt)', '+ // volunteer fix: subtitle timing', 'Anyone may read, edit & share under GPL.'],
        expiresTrial: false,
        openCode: true,
      },
      {
        id: 'public-domain',
        name: 'Public domain',
        short: 'Public domain',
        rule: 'No copyright at all',
        copyright: 'None',
        code: 'Published',
        whatYouMayDo: 'No copyright restrictions at all: anyone may copy, change and share it freely. No common video editor is public domain.',
        examples: 'SQLite (small database inside phones and browsers).',
        screenTitle: 'Public-domain software (SQLite)',
        screenNormal: ['No common video editor is public domain.', 'Real example: SQLite, the database', 'engine built into phones and browsers.'],
        screenTrialExpired: ['Day 31 · Always unrestricted', 'Authors disclaimed all copyright.', 'No licence fee or expiry ever applies.'],
        screenCode: ['/* SQLite — Public Domain */', '/* The author disclaims copyright. */', 'No copyright: no licence needed.', 'Copy, modify or include freely.'],
        expiresTrial: false,
        openCode: true,
        publicDomain: true,
      },
    ] as LicenceCard[],
  },
  checklist: {
    pickPrompt: 'Pick the kind of software for the highlighted task:',
    reset: 'Reset round',
    showAll: 'Show all answers',
    progress: (done: number, total: number) => `${done} of ${total} matched`,
    allDone: 'All 5 tasks in this round are matched. Click any task on the checklist to review its screen and examples.',
    tasks: [
      {
        id: 'word',
        round: '7.1',
        task: 'Write the lab report',
        shortTask: 'Write the lab report',
        who: 'dara',
        kindName: 'Word processing',
        shortKind: 'Word processing',
        examples: 'Word, Google Docs',
        whyRight: 'Word processing software creates, formats and edits text documents like reports and essays (Word, Google Docs).',
        whyOther: 'Word processing is for writing and formatting text documents, not this task.',
        screenTitle: 'Lab_Report.docx · Word processor',
      },
      {
        id: 'spreadsheet',
        round: '7.1',
        task: 'Work out the experiment averages',
        shortTask: 'Work out experiment averages',
        who: 'dara',
        kindName: 'Spreadsheet',
        shortKind: 'Spreadsheet',
        examples: 'Excel, Google Sheets',
        whyRight: 'Spreadsheet software organises numbers in rows and columns and runs formulas like averages and charts (Excel, Google Sheets).',
        whyOther: 'A spreadsheet calculates numbers in rows and columns with formulas, not this task.',
        screenTitle: 'Results.xlsx · Spreadsheet',
      },
      {
        id: 'presentation',
        round: '7.1',
        task: 'Build the talk',
        shortTask: 'Build the talk',
        who: 'dara',
        kindName: 'Presentation',
        shortKind: 'Presentation',
        examples: 'PowerPoint, Google Slides',
        whyRight: 'Presentation software arranges headings, diagrams and photos across slides to project during a talk (PowerPoint, Google Slides).',
        whyOther: 'Presentation software builds slide decks for a talk, not this task.',
        screenTitle: 'Biology_Talk.pptx · Presentation',
      },
      {
        id: 'database',
        round: '7.1',
        task: "Find a reference book in the school library's catalogue",
        shortTask: 'Search school library catalogue',
        who: 'dara',
        kindName: 'Database',
        shortKind: 'Database',
        examples: 'Access, MySQL',
        whyRight: 'Database software stores thousands of structured records—like every book in the school library—so queries find one in a moment (Access, MySQL).',
        whyOther: 'A database stores and queries structured collections of records, not this task.',
        screenTitle: 'Library_Catalogue · Database query',
      },
      {
        id: 'notes',
        round: '7.1',
        task: 'Keep sketches, photos and notes on one page',
        shortTask: 'Keep sketches, photos & notes',
        who: 'dara',
        kindName: 'Note taking',
        shortKind: 'Note taking',
        examples: 'OneNote, Google Keep',
        whyRight: 'Note-taking software mixes quick typed notes, sketches, checklists and clipped photos freely on one page (OneNote, Google Keep).',
        whyOther: 'Note-taking software captures mixed sketches, photos and quick notes, not this task.',
        screenTitle: 'Lab_Notebook · Note taking',
      },
      {
        id: 'calendar',
        round: '7.2',
        task: "Set a 7:00 AM reminder; save Sora's and Vannak's numbers",
        shortTask: '7:00 AM reminder & contacts',
        who: 'dara',
        kindName: 'Calendar and contacts',
        shortKind: 'Calendar & contacts',
        examples: 'Google Calendar, Outlook',
        whyRight: 'Calendar and contacts software tracks appointments, alarms and people’s phone numbers and email addresses (Google Calendar, Outlook).',
        whyOther: 'Calendar and contacts software manages reminders, dates and phone numbers, not this task.',
        screenTitle: 'Monday 7:00 AM · Calendar & contacts',
      },
      {
        id: 'project',
        round: '7.2',
        task: 'Split the tasks and deadlines between the three',
        shortTask: 'Split tasks & deadlines for 3',
        who: 'team',
        kindName: 'Project management',
        shortKind: 'Project management',
        examples: 'Trello, Asana',
        whyRight: 'Project management software assigns each person’s tasks, due dates and progress columns so a team stays coordinated (Trello, Asana).',
        whyOther: 'Project management software tracks who owns each task and deadline across a team, not this task.',
        screenTitle: 'Science_Project · Task board',
      },
      {
        id: 'suite',
        round: '7.2',
        task: 'Word processor, spreadsheet and slides installed together',
        shortTask: 'Word, sheet & slides bundled',
        who: 'dara',
        kindName: 'Software suite',
        shortKind: 'Software suite',
        examples: 'Microsoft 365, LibreOffice',
        whyRight: 'A software suite bundles related apps—word processor, spreadsheet and presentation—together with matching menus and file formats (Microsoft 365, LibreOffice).',
        whyOther: 'A software suite is a bundle of several apps installed together, not this single-purpose task.',
        screenTitle: 'Office_Suite · Bundled apps',
      },
      {
        id: 'finance',
        round: '7.2',
        task: 'Record the money spent on printing and paper',
        shortTask: 'Track own printing & paper spend',
        who: 'dara',
        kindName: 'Personal finance',
        shortKind: 'Personal finance',
        examples: 'A budgeting app on the phone',
        whyRight: 'Personal finance software tracks one person’s own spending, allowance and budget (a phone budgeting app).',
        whyOther: 'Personal finance software tracks an individual’s own spending and budget, not a business ledger or non-money task.',
        screenTitle: 'My_Budget · Personal finance',
      },
      {
        id: 'accounting',
        round: '7.2',
        task: 'The shop where Dara buys paper records the sale',
        shortTask: 'Paper shop records the sale',
        who: 'clerk',
        kindName: 'Accounting',
        shortKind: 'Accounting',
        examples: 'QuickBooks, Xero',
        whyRight: 'Accounting software records a business’s sales, invoices, stock and tax accounts—here, the print shop recording Dara’s purchase (QuickBooks, Xero).',
        whyOther: 'Accounting software records business sales, invoices and ledgers for a company, not this task.',
        screenTitle: 'Shop_Ledger · Accounting',
      },
    ] as ChecklistTask[],
  },
  steps: {
    '5.1': {
      where: "Dara's study room · Sunday, 7:30 PM",
      title: 'Desktop OS and mobile OS',
      what: 'Dara (Windows laptop), Sora (Chromebook) and Vannak (smartphone) finish their science project together. Each device runs an operating system built for its screen, input and hardware.',
      words: [
        ['Desktop OS', 'runs laptops and desktop PCs with large screens, keyboards, mice and user-managed folders.'],
        ['Mobile OS', 'runs phones and tablets with touch screens, sensors, strict battery saving and per-app permissions.'],
      ],
      alt: 'Dara with a laptop, Sora with a Chromebook and Vannak holding a phone work around a study table. Beside them, a desktop screen with overlapping windows sits next to an upright phone screen asking for photo permission.',
    },
    '5.2': {
      where: "Dara's study room · Wi-Fi router on the wall",
      title: 'Four ways to get an app',
      what: 'Apps reach a device in four formats: desktop apps, web apps, mobile apps and mobile web apps. Switch off Wi-Fi to see which ones run from local storage and which need a web server.',
      words: [
        ['Desktop / mobile app', 'installed on the device’s storage; works with local files offline, but each device must be updated.'],
        ['Web / mobile web app', 'runs in a browser from a web server; nothing to install and everyone gets the newest version automatically.'],
      ],
      alt: 'Three teammates with a Wi-Fi router on the wall. Four miniature screens show a desktop app, a web app, a mobile notes app and a mobile web app, with arrows linking browser apps to a remote web server.',
    },
    '6.1': {
      where: "Dara's desk · Sunday, 8:15 PM",
      title: 'Which video editor? Five licences',
      what: 'Dara needs to trim a short clip. Licence rules say whether you pay, whether a trial ends, and whether source code is published.',
      words: [
        ['Copyright', 'the legal right of a program’s maker to decide who may copy, change or distribute it.'],
        ['Source code', 'the human-readable instructions programmers write before turning a program into runnable machine code.'],
      ],
      alt: 'Dara sits at a desk comparing five software licence groups: Commercial, Shareware, Freeware, Open source and Public domain, with switches for trial expiry and source code visibility.',
    },
    '7.1': {
      where: "Dara's desk · Sunday, 9:45 PM",
      title: 'Checklist: writing & research',
      what: 'Match Dara’s first five project tasks to the right kind of application software.',
      words: [
        ['Application software', 'programs built to do a specific job for people—writing, calculating, presenting, searching or organising.'],
        ['Database', 'organised collection of records that can be searched, sorted and updated quickly.'],
      ],
      alt: 'Dara works through five project tasks on a checklist: lab report, averages, talk slides, library book search and combined notes, matching each to its kind of application software.',
    },
    '7.2': {
      where: 'Study room & local paper shop · Monday morning',
      title: 'Checklist: planning & money',
      what: 'Match five more tasks—from reminders and team planning to the paper shop recording Dara’s sale.',
      words: [
        ['Software suite', 'several related apps packaged together with matching menus and file formats.'],
        ['Accounting software', 'business software that tracks sales, invoices, expenses and tax records.'],
      ],
      alt: 'Dara, Sora, Vannak and the local paper-shop clerk complete five tasks: reminders and contacts, team task board, office suite, personal budget and shop accounting ledger.',
    },
  } satisfies Record<SoftwareTypesStep, TypesStepText>,
  note: 'Product names are examples only. Not affiliated with Microsoft, Apple, Google, Adobe or Blackmagic Design.',
};
