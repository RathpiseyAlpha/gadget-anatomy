# Plan: Software scenes from real life (no analogies)

- **Status:** `COMPLETE — ALL 7 SCENES BUILT IN THE APP` (2026-12-01, branch `feat/software-2d-scenes-part1`):
  - **Part 1 (`#/learn/software/<step>`, 15 steps):** Scene 1 (`1.1–1.3`), all 7 OS jobs of Scene 2 (`2.1–2.7`), Scene 3
    GUI vs CLI (`3.1`), and all 4 utility software challenges of Scene 4 (`4.1–4.4`), plus the 12-step OS install at
    `#/learn/install/<step>`.
  - **Part 2 (`#/learn/software-types/<step>`, 5 steps):** Scene 5 (`5.1–5.2`: Desktop vs Mobile OS & 4 app formats with
    Turn off Wi-Fi), Scene 6 (`6.1`: all 5 licences with Jump past trial & Show source code), and Scene 7 (`7.1–7.2`: all
    10 kinds of application software interactive checklist), retiring `src/three/software-boards.ts` and redirecting
    `#/lab/sw-apps`.
  - All sources verified and recorded in `design/SOURCES.md`; home page organised by topic (SPEC 15, decisions 21–24).
    The trial pages in `design/` are kept as the record of the review rounds (section 6).
- **Topic:** Software: how software runs a computer, and the kinds, formats, licences and jobs of applications. General
  use: no course name or week number appears in the app.
- **Target project:** `gadget-anatomy`, replacing the boards behind `#/lab/sw-os` and `#/lab/sw-apps`.
- **Coverage checklist:** `../ICT/decks/lecture-04/gen.py` (one course's software lecture). Used only to check that
  every idea is covered (section 5). The app never names the course.
- **Being replaced:** `src/three/software-boards.ts` and the software parts of `src/content/labs.ts` and
  `src/ui/labs.ts`.

## Hard constraints

1. **No analogies or metaphors.** No kitchens, chefs, factories, floating slabs or museum pedestals. This applies to
   words as well as pictures: no "the OS is a manager", no "bridge", no "X-ray".
2. **A real situation with everyone and everything involved**, clear to a 15-year-old with no computing background.
3. **Gadget Anatomy rules** (`SPEC.md`, `CLAUDE.md`): plain words (age 12 and up), every technical word explained the
   first time, no invented numbers, one screen with no page scrolling from 1280 × 720 up (under 768 px the page may
   scroll, SPEC decision 10), controls at least 44 px, a keyboard path, reduced motion, light and dark themes,
   non-commercial.
4. **General use.** Topic names, never a course's week numbers: in content, file names and code comments.
5. **Our own look.** Screens, windows and dialogs are drawn in a generic style, not copies of Windows, macOS, Office,
   Chrome or Spotify (as SPEC 12.6 already says: "our own look, not copied screens"). Product names appear only in the
   text, as real examples. No logos anywhere.
6. **True on the systems students use.** Where a behaviour differs between systems, the scene puts it on a device where
   it is true (section 3 notes each case).

---

## 1. Problem with the current implementation

The software topic is two abstract 3D boards in `src/three/software-boards.ts`:

- **`SoftwareOsBoard` (`#/lab/sw-os`)**: three floating slabs (hardware, a green "OS" glass slab, WORD / EXCEL /
  BROWSER blocks), a glowing cylinder for utilities, and two monitors for GUI vs CLI.
- **`SoftwareAppsBoard` (`#/lab/sw-apps`)**: devices on glowing rings (OS types, app formats) and four museum pedestals
  (a padlock vault, amber countdown bars, a blue cube, a glass box) for licences.

Why this fails a beginner:

- A green block labelled "Operating System" does not show what an OS does, or why apps stop working without it.
- No people (a student, teammates, an IT admin, software makers) and no real things (a harmful file, a printer driver),
  so the ideas read as vocabulary cards, not cause and effect.
- Pedestals do not show the real rules that separate commercial software, shareware, freeware, open source and public
  domain.

Also found in the review (fixed as part of this work, section 7):

- The six `#/lab/*` pages are untracked in git and not recorded in `SPEC.md`.
- `tools/check.py` has no checks for `sw-os` or `sw-apps`, so "keep check.py passing" checks nothing for them yet.
- The no-course-words test in `src/content/content.test.ts` scans only parts and devices, not lab content.
  `src/three/software-boards.ts` line 1 says "Week 4".
- `src/content/labs.ts` uses analogies ("acts as the manager", "break that bridge"), lists VLC as freeware (it is GPL
  open source), and has no public domain card.

---

## 2. Core idea: the real situation, and inside the laptop

Each step shows two things side by side:

- **The situation**: the people, their devices and what appears on their screens.
- **Inside the laptop**: what the hardware and software are doing at that moment: which program the CPU is running,
  how full RAM is, which file is written where, what the driver sends to the printer.

The same event, seen from outside and from inside. Nothing stands in for anything else.

### Setting: the group project is due at 8:00 AM on Monday

Dara (15) and two teammates finish a science presentation, a data table and a short video the night before it is due.
Scene 1 happens the day before, when Dara's laptop is new. Scene 3 also shows the school's IT admin getting ready for
Monday.

Dara's laptop runs **Windows** (named in the text, drawn in our generic look), because several steps are only true
there: the opening question's answer, desktop programs reading folders without asking (Scene 2, step 5), hidden file
extensions and the `.exe` file (Scene 4). macOS and Linux appear as examples on the cards.

### Cast

| Group | Who or what | Role in the story |
|---|---|---|
| People | **Dara** (15, at a desk at home) | Main user: sets up the laptop, works in several apps, saves, prints, meets a harmful file, chooses a video editor |
| | **Sora** (teammate, Chromebook) | Chrome OS (a desktop OS) and web apps |
| | **Vannak** (teammate, smartphone) | A mobile OS, mobile app vs mobile web app, app permissions |
| | **Dara's younger sibling** | Tries to open Dara's laptop: the lock screen and separate accounts |
| | **Shop technician** | Installs the operating system on the new laptop (Scene 1) |
| | **School IT admin** (30 lab PCs and a file server) | Uses a command line; has to update desktop apps on every PC |
| | **Software makers and an open-source volunteer** | Own the copyright, choose the licence, publish or keep the source code, fix bugs |
| | **A classmate whose chat account was hacked** | Sends the harmful file in the group chat (how such files usually arrive) |
| Hardware | Laptop (inside: CPU, RAM, SSD, Wi-Fi chip, battery), Chromebook, smartphone, USB printer, external USB drive | Hardware that does nothing on its own, then runs the OS and the apps |
| Software | Firmware, operating system, device driver, utilities, applications | Shown as what they are: programs stored on the SSD, loaded into RAM, run by the CPU |

How the people appear on screen is an open decision (section 6, decision 2).

---

## 3. Seven scenes

Each scene is a short set of steps with Back and Next: one idea per step.

### Part 1 — How software runs a computer (`#/lab/sw-os`, Scenes 1–4)

#### Scene 1 · "A laptop with no operating system" — hardware, software, system vs application

- **Situation:** Saturday, at a computer shop. Dara buys a laptop sold without an operating system (shops sell some
  models this way, for less). Switched on, the screen, keyboard, CPU, RAM and SSD all have power, but only the
  **firmware** runs: a small start-up program kept on a chip on the main board. It checks the hardware, looks on the
  SSD for an operating system, finds none and shows a message such as "No bootable device" (the wording varies by
  maker; draw a generic one).
- **System software:** the technician installs an operating system. The laptop now starts into a desktop with a
  pointer, Wi-Fi and the battery level.
- **Application software:** Dara installs and opens a word processor and a spreadsheet for the lab report and the
  chart. This answers the opening question, "Is Excel the same kind of software as Windows?": Windows runs the
  computer; Excel does a job for the user.
- **Interactive test, Remove the OS:** the laptop goes back to the firmware message. The apps cannot start: nothing is
  there to load them into memory and run them, and apps are written to ask the operating system for every use of the
  screen, keyboard, files and network.
- Words explained here: software, hardware, firmware, operating system, application.

#### Scene 2 · "9:00 PM, four apps open" — the operating system's jobs, one per step

Dara has a music player, a browser with many tabs, a slides app and a spreadsheet open (text examples: Spotify, Chrome,
PowerPoint, Excel; the windows are drawn generic). Seven steps, one job each; the eighth job, the user interface, is
Scene 3. Inside the laptop shows only the part that matters for the current step.

1. **Process management.** Each CPU core runs one program at a time and switches between them very quickly. The OS
   decides which program goes next, starts programs and ends them. Draw one core for clarity, and say that a real CPU
   has several, each taking turns the same way. The music keeps playing while Dara edits slides. No times or speeds.
2. **Memory management.** A RAM bar shows the space used by the OS and by each app (indicative, and marked so).
   **Open more tabs** fills it. The OS then moves parts of memory that are not in use right now to a reserved area on
   the SSD: **virtual memory** (the page file on Windows, swap on macOS and Linux). It is slower when that part is
   needed again, but nothing crashes. Closing tabs frees RAM at once. No tab count is shown.
3. **File management.** Dara presses Save. The OS writes `Biology_Slides.pptx` into `Users/Dara/School/` on the SSD
   and records Dara's account as its owner.
4. **Device management.** Dara plugs in a USB printer. Three states:
   - *No driver:* the OS cannot use the printer. It shows as "Driver unavailable", the print job waits in the queue,
     and nothing prints.
   - *Driver installed:* the driver turns the slides app's print request into the commands this printer model
     understands. The handout prints.
   - *Wrong driver (optional):* pages of strange symbols.
   - Card note: often the OS finds and installs the driver itself when the printer is plugged in, or uses a general
     driver built into the OS.
5. **Security and access control.**
   - The sibling opens the laptop: the lock screen asks for a PIN or a fingerprint. Signed in to the sibling's own
     account, Dara's School folder will not open.
   - **Encryption:** the laptop's SSD is encrypted (examples: Device encryption or BitLocker on Windows, depending on
     the edition; FileVault on macOS), so a thief who puts the SSD in another computer cannot read the files.
   - **Permissions:** on Vannak's phone, a new app asks "Allow access to your photos?" and Vannak chooses Don't allow.
     This happens on the phone because phones ask for every app; most Windows desktop programs can read your folders
     without asking.
6. **Networking.** The OS runs the Wi-Fi chip and the network **protocols** (agreed rules for sending data), so the
   browser and the email app share one connection and neither has to build its own.
7. **Error handling.** The spreadsheet stops responding. The OS notices and offers "Close the program, or wait". The
   music keeps playing and the slides stay open, because each program has its own area of memory; the OS keeps running
   when one program fails.

#### Scene 3 · "1 folder or 30" — GUI vs CLI (the eighth OS job: the user interface)

- **Left, Dara at home (GUI, graphical user interface):** right-click, New folder, type `Biology_Project`, drag a photo
  in. Visual and easy to learn.
- **Right, the school IT admin (CLI, command-line interface):** in a **terminal** (a window for typing commands), the
  admin makes one folder for each of 30 students on the school's file server with one command, then lists them:
  - bash (Linux, macOS): `mkdir Student_{01..30}`, then `ls`.
  - PowerShell (Windows): `1..30 | ForEach-Object { mkdir ("Student_{0:D2}" -f $_) }`, then `dir`.
  - Both tested on 2026-11-30 (bash 5.3, Windows PowerShell 5.1): 30 folders, `Student_01` to `Student_30`.
- **Interactive toggle:** *Task: 1 folder* (the GUI is easy; the CLI needs the command learnt first) and *Task: 30
  folders* (the GUI repeats the same steps 30 times; the CLI is one line).

#### Scene 4 · "Four problems" — utility software

Utilities are system software that help look after the computer; some come with the OS. Four steps, each an alert and
the tool that fixes it:

1. **Protect.** A file named `Slides_Template.pdf.exe` arrives in the group chat from a classmate whose account was
   hacked. Windows hides known file extensions by default, so Dara sees `Slides_Template.pdf`. The **antivirus** scans
   it, finds harmful code and **quarantines** it (moves it where it cannot run). The card also names the **firewall**
   (blocks unwanted network connections) and the **password manager** (one strong, different password for each site).
2. **Clean and speed up.** "Storage almost full" (no percentage shown). **Disk cleanup** deletes temporary files; the
   **uninstaller** removes a game Dara no longer plays. Card note: **defragmentation** rearranges files on a hard disk;
   an SSD does not need it.
3. **Keep copies.** Dara deleted the slides by mistake and emptied the recycle bin. Last week's **backup** on the
   external USB drive brings the file back. A backup helps only if it was made before the problem.
4. **Watch and update.** The laptop is slow and the fan is loud. The **system monitor** (Task Manager on Windows,
   Activity Monitor on macOS) shows one program using most of the CPU; Dara ends it. **System information** shows the
   laptop's CPU, RAM and OS version. **Driver updates** come through the OS's own update tool or the laptop maker's
   site. Card note: separate "registry cleaner" and "driver updater" programs are not needed, and some install unwanted
   software; Microsoft's support policy says it does not support registry cleaners.

- **Interactive challenge:** trigger any of the four alerts and pick the utility that fixes it. A wrong pick explains
  why it does not help.

---

### Part 2 — Platforms, formats, licences and jobs (`#/lab/sw-apps`, Scenes 5–7)

#### Scene 5 · "Three teammates, three devices" — desktop vs mobile OS, four app formats

- **Desktop OS** (Dara's laptop: Windows; Sora's Chromebook: Chrome OS; macOS and Linux named on the card): a large screen with several
  windows side by side, a keyboard and a mouse or touchpad, folders you organise yourself, programs installed from many
  places.
- **Mobile OS** (Vannak's phone: Android, iOS, HarmonyOS): a touch screen, small and usually upright, sensors (camera,
  GPS), strict battery saving, apps mostly from one app store, and each app asks permission for the camera, photos or
  location. The card also names KaiOS, Tizen and Sailfish OS.
- **Four app formats:**
  - *Desktop app* (Dara): installed on the laptop's SSD; works without the internet; each computer must be updated
    (the IT admin's 30 lab PCs).
  - *Web app* (Sora): stored on a web server and used through a browser; nothing to install; everyone gets the newest
    version; needs the internet (some web apps keep an offline copy; this one does not).
  - *Mobile app* (Vannak, a notes app): downloaded from an app store, built for touch.
  - *Mobile web app* (Vannak): a website made for phone screens, opened in the phone's browser; nothing to install.
- **Interactive test, Turn off Wi-Fi:** the desktop app keeps working; the web app and the mobile web app cannot reach
  their server; the mobile notes app still opens the notes saved on the phone.

#### Scene 6 · "Which video editor?" — licences

Dara needs to trim a short clip. Five cards: the lecture's four groups plus commercial software, the usual starting
point.

| Card | What you may do | Copyright | Real examples |
|---|---|---|---|
| **Commercial** | Buy it, or pay a subscription | Yes; source code not published | Adobe Premiere Pro, Microsoft 365 |
| **Shareware** | Use it free for a trial period, then pay to keep using it | Yes; source code not published | Trial versions of paid video editors |
| **Freeware** | Use it free with no time limit; the owner keeps all other rights | Yes; source code not published | DaVinci Resolve (free version), Google Chrome, Adobe Acrobat Reader |
| **Open source** | Use, read, change and share the code, under the licence's terms | **Yes**; the licence gives these rights | Shotcut and Kdenlive (video editors), LibreOffice, Firefox, VLC, Linux, Python, Blender |
| **Public domain** | Copy, change and share it freely | None | SQLite (a small database inside phones and browsers). No common video editor is public domain; the card says so. |

Card note: one program can fit more than one group (an open-source program can also be sold); the cards show the
lecture's groups.

Two switches:

1. **Jump past the trial:** the shareware card shows "Trial ended: buy a licence to keep using it". Freeware, open
   source and public domain still cost nothing.
2. **Show the source code:** commercial, shareware and freeware show "Source code not published: you get only the
   finished program". Open source shows the code with its licence named (Shotcut: GPL) and a volunteer's fix or
   translation added to it. Public domain shows the code with "No copyright: no licence needed".

#### Scene 7 · "Checklist before 8:00 AM" — ten kinds of application software

Each task on Dara's checklist is matched to its kind of software (all ten from the lecture):

| Task | Kind of software | Examples |
|---|---|---|
| Write the lab report | Word processing | Word, Google Docs |
| Work out the experiment averages | Spreadsheet | Excel, Google Sheets |
| Build the talk | Presentation | PowerPoint, Google Slides |
| Find a reference book in the school library's catalogue | Database (the library keeps every book's record in one) | Access, MySQL |
| Keep sketches, photos and notes on one page | Note taking | OneNote, Google Keep |
| Set a 7:00 AM reminder; save Sora's and Vannak's numbers | Calendar and contacts | Google Calendar, Outlook |
| Split the tasks and deadlines between the three | Project management | Trello, Asana |
| Word processor, spreadsheet and slides installed together | Software suite | Microsoft 365, LibreOffice |
| Record the money spent on printing and paper | Personal finance | A budgeting app on the phone |
| The shop where Dara buys paper records the sale | Accounting | QuickBooks, Xero |

- **Interactive:** pick the kind of software for each task (mouse or keyboard). A wrong pick explains why.

---

## 4. Visual direction and delivery

### Visual medium (needs a SPEC decision, section 6)

- **2D SVG and HTML** for the scenes. They are mostly screens, dialogs, terminal text, source code and file paths,
  which 3D renders poorly. This is a new visual language beside SPEC principle 5 and decision 20, so it is recorded as
  a SPEC decision before building.
- **Alternative that keeps decision 20:** reuse the "Around you" desk scene in 3D with the real Legion 5 and iPhone 13
  Pro models, with the 2D screen and the Inside the laptop panel beside it. Costs more per scene, but keeps one look.
- **Tokens** from `src/styles/tokens.css`: job colours (`--role-process` for the CPU, `--role-memory` for RAM,
  `--role-storage` for the SSD, `--role-output` for the screen and printer, `--role-communicate` for Wi-Fi), IBM Plex
  Sans and JetBrains Mono, both themes.
- **Words in data:** all text comes from typed data in `src/content/`, never baked into the SVG, so it can be
  corrected without touching drawings and translated later (Khmer).
- **Reduced motion:** CPU turns, RAM filling and printing appear as still states.
- **No invented numbers:** no speeds, times or tab counts; the RAM bar is marked indicative; the storage alert has no
  percentage. Story details (the 8:00 AM deadline, 30 students) belong to the situation; they are not measurements.

### Delivery

- **Replace the boards inside `#/lab/sw-os` and `#/lab/sw-apps`, on the journey frame**: a ribbon of scenes, the
  picture on the left, one step card on the right, Back and Next, the arrow keys, numbered step buttons. That gives the
  guided classroom walk-through (draft 1's Option C) with no extra work, and students can still click freely. Each step
  gets its own address (for example `#/lab/sw-os/2.4`) so a teacher can link to one step.
- **Not a standalone page in `public/`** (draft 1's Option A): it would skip the tokens, the router and
  `tools/check.py`, and an "Episode 2" beside `ict-story-ep1.html` (built on a pizza analogy) would mix the two
  approaches.
- **Projector:** the step view works as it is. It shows fictional people only, nothing about a real student.

### Build order

1. Housekeeping (section 7).
2. **Sign-off slice:** Scene 1 and Scene 2 step 2 (memory), with their checks. The instructor looks at it before more
   is built.
3. The rest of Part 1 (Scenes 2 to 4).
4. Part 2 (Scenes 5 to 7).

---

## 5. Coverage of the lecture

| Lecture item | Where |
|---|---|
| Hook: "Is Excel the same kind of software as Windows?" | Scene 1 |
| Software (definition); system vs application software | Scene 1 |
| Operating system (definition) | Scene 1 |
| Process management, job scheduling | Scene 2, step 1 |
| Memory management, virtual memory | Scene 2, step 2 |
| Files | Scene 2, step 3 |
| Devices and drivers | Scene 2, step 4 |
| Security: access control, encryption | Scene 2, step 5 |
| Networking | Scene 2, step 6 |
| Error handling, fault tolerance | Scene 2, step 7 |
| User interface: CLI vs GUI (quick check 1) | Scene 3 |
| Utilities: four groups and all eleven tools (quick check 2) | Scene 4 (defragmentation, registry cleaners and driver updaters with honest notes) |
| Desktop OS: Windows, macOS, Linux, Chrome OS | Scene 5 |
| Mobile OS: Android, iOS, HarmonyOS, others (quick check 3) | Scene 5 |
| App formats: desktop, web, mobile, mobile web | Scene 5 |
| Licences: shareware, freeware, open source, public domain (quick check 4) | Scene 6 |
| Productivity software and the ten kinds of application | Scene 7 |

---

## 6. Decisions (instructor, 2026-11-30)

1. **The medium: explore 2D first.** The first slice is tried in 2D (SVG and HTML) before anything goes into the app;
   the 3D desk stays the fallback. Once the trial is approved, record it in SPEC as decision 21: "the software scenes
   are 2D (SVG and HTML) because they are mostly screens, dialogs and text. They use the same tokens and job colours,
   draw no copied interfaces and no logos."
2. **People: simple human bodies, drawn by us.** Stick figures, an existing skill or a popular one were all allowed.
   Options looked at (2026-11-30):

   | Option | Verdict |
   |---|---|
   | **Simple body drawn in code** (round head, rounded torso, thick limbs with round ends; posed from joint angles) | **Chosen for the trial.** Any pose we need (sitting and typing, standing at a counter, holding a phone), one consistent look, both themes from the tokens, no licence, no file to download. Built like the app's 3D models: in code. |
   | **Stick figure drawn in code** (the same skeleton, thin lines) | In the trial as a second style to compare. Cheapest, but reads younger and is harder to tell apart at small sizes. |
   | Open Peeps (Pablo Stanley, openpeeps.com) | Usable later if the drawn people look too plain: described as CC0 by its site and by DiceBear, but the licence text itself has not been read yet (read it before use); hand-drawn ink style close to our outlines. Fixed poses only, so a pose we need may not exist. |
   | Humaaans | Not used: sources disagree on its licence; read the licence page first if wanted. |
   | The installed `anatomy` skill | Not used for people: it draws no people, and its method turns each idea into a stand-in machine (a lock for a cache), which breaks the no-analogy rule. Its literal desk-computer example could help draw hardware later. |
   | Community Claude Code skills (sprite-forge, baybee, illo, svg-illustration) | Not installed: none is made for people, and their instructions would have to be read first. |
   | AI image generators (Figma, Canva) | Not used: the same person would look different in every scene, and poses cannot be set exactly. |

   People never use the job colours (those mean a part's job); they are told apart by name labels, hair and one item
   (the technician's lanyard). **After the trial (2026-11-30) the instructor kept the simple body**; the stick-figure
   switch was removed from the trial.
3. **Licences: all five cards** (commercial, shareware, freeware, open source, public domain), as in Scene 6.
4. **First slice: as recommended**, Scene 1 and the memory step of Scene 2, tried in 2D first.

### 6.1 The 2D trial (built 2026-11-30, waiting for the instructor's look)

`design/software-scenes-2d.html` (open it in a browser; it reads `tokens.css` beside it). A throwaway page: it answers
whether this look reads clearly before the app version is built in `src/` with its checks.

- **Three linked views of one moment:** the situation (top left), "On Dara's screen" (top right) and "Inside Dara's
  laptop" (below: the main board seen from above, with what the CPU runs, what RAM holds and what the SSD holds). Green
  links join the small laptop in the scene to the other two, so they read as one laptop.
- **Memory drawn honestly:** one row per program; the operating system is the largest single program; when RAM is
  full the OS moves only *parts* of programs not in use (an empty dashed piece in the row, a dashed piece in the page
  file), never the program in use; using the spreadsheet again reads its part back and moves part of the slides out.
- **States, each with its own link** (add `&fig=stick` for stick figures, `&theme=dark` or `&theme=light`):
  `?s=1.1` no OS · `?s=1.2` installing from the USB stick · `?s=1.3` both apps · `?s=1.3&os=off` OS removed ·
  `?s=2.2` memory · `?s=2.2&tabs=6` RAM full. `&do=` replays button presses, for example
  `?s=2.2&do=c-tab,c-sheet` (open a tab, then use the spreadsheet). Back, Next and the arrow keys move through the steps.
- **Checked (headless Chrome):** no page scroll and the card fits in 9 states at 1280 × 720, 1366 × 768 and
  1920 × 1080 (`&check=1` shows the measurements); every button path run, with its readout; no sideways scroll at
  390 px; the states looked at in both themes and both figure styles; no analogy words in the text.
- **Found:** at phone width the combined picture is too small to read. The app version must stack the three views
  under 768 px and rearrange the inside view (board above, readouts below).
- **To judge:** the figure style (simple body or stick figure), whether the three views read as one laptop, and
  whether the inside view is clear enough for a 15-year-old.
- **Round 2 (instructor's feedback, 2026-11-30):** simple body kept. Arrows: a solid line, a small tip, chevrons along
  the way and two dots travelling from source to destination (chevrons only under reduced motion), so the direction of
  the data is clear. A live **RAM in use** percentage (from the same indicative sizes as the rows, turning amber at 90 %).
  **Where the page file is:** the SSD's flash chips are outlined ("page file is stored in these flash chips") and the
  card says it is a hidden file, `C:\pagefile.sys`, on Windows. The green links are labelled "its screen" and
  "inside it", so the three views read as one laptop. Step 1.2 links to the install page (6.2). Checked again: 24
  state/size pairs fit, every button path run, phone width without sideways scroll.

### 6.2 Install an operating system (trial built 2026-11-30)

`design/install-os-2d.html`, asked for by the instructor: every step from the downloaded disk image, through a bootable
USB stick made with Rufus, to the Windows desktop. It expands Scene 1, step 1.2, with the same frame, people and arrows.
The bottom view is **Where the files are**: four real drives (Microsoft's download servers, the shop PC, the USB stick,
Dara's laptop), what each holds at this step, and the arrow of what is being copied.

- **Steps (`?s=1` to `?s=12`):** 1 download the disk image · 2 plug in a USB stick and open Rufus · 3 choose the image
  and settings · 4 press Start: the Windows User Experience question, then the warning (`?s=4&q=2`, or the Press OK
  button) · 5 Rufus writes the stick (READY) · 6 start the laptop from the stick (boot menu) · 7 install or repair ·
  8 product key, edition and licence · 9 choose the drive (Drive 0 Unallocated Space) · 10 Windows is copied to the SSD ·
  11 first setup (country or region) · 12 the desktop.
- **Words on the screens:** real only where a source gives them. Rufus's labels, buttons, statuses, the warning and
  the Windows User Experience options are copied from Rufus's own English text file (`res/loc/rufus.loc`, read
  2026-11-30): "Drive Properties", "Device", "Boot selection", "Disk or ISO image (Please select)", "Image Option",
  "Standard Windows installation", "Partition scheme" GPT, "Target system" "UEFI (non CSM)", "Format Options", "Status",
  "READY", "Select", "Start", "Close", "WARNING: ALL DATA ON DEVICE '%s' WILL BE DESTROYED.". Microsoft's page heading
  "Download Windows 11 Disk Image (ISO) for x64 devices" and the 8 GB minimum are from Microsoft's download page. The
  setup buttons ("Install Windows 11", "I agree everything will be deleted including files, apps, and settings",
  "I don't have a product key", "Accept", "Drive 0 Unallocated Space", "Install") are from Pureinfotech's clean-install
  guide. Setup screen **headings are our own words** (no source gives the redesigned setup's titles), and the boot-menu
  key is written as "often F12 or Esc; it differs by maker".
- **Honest about the licence:** step 8 says the copy is not activated until a bought product key is entered. Rufus's
  options to remove Windows 11's requirements are shown cleared, never used.
- **Example values:** the ISO name `Win11_26H2_English_x64.iso` is marked as an example (the real name changes with each
  version; Microsoft's page showed version 26H2 on 2026-11-30); `rufus-4.16.exe` is the file name on rufus.ie that day.
- **Checked:** 13 states (12 steps and the warning) fit at 1280 × 720, 1366 × 768 and 1920 × 1080; the Press OK path,
  Next, Back and the part buttons run; phone width without sideways scroll; both themes looked at; no analogy words.
- **Sources:** [Rufus](https://rufus.ie/en/) (GPL 3, Pete Batard, version 4.16 of 2026-11-17);
  [Rufus English strings](https://raw.githubusercontent.com/pbatard/rufus/master/res/loc/rufus.loc);
  [Microsoft: Download Windows 11](https://www.microsoft.com/en-us/software-download/windows11);
  [Pureinfotech: Rufus bootable USB for Windows 11](https://pureinfotech.com/rufus-create-bootable-windows-11-usb);
  [Pureinfotech: clean install Windows 11](https://pureinfotech.com/clean-install-windows-11/).
- **Open:** on a phone, both pages still need the three views stacked (as 6.1 says).

---

## 7. Housekeeping, before or with the first slice

- Record the labs in `SPEC.md` (they exist, but no decision describes them), together with decision 1 above.
- Remove "Week 4" from `src/three/software-boards.ts` (or delete the file when its boards are replaced), and any course
  words from lab content and file names.
- Extend the no-course-words test in `src/content/content.test.ts` to the lab content.
- Step addresses (`#/lab/sw-os/2.4`) need a change in `src/router.ts` (today a lab address has no step) and a case in
  the address round-trip test in `src/content/content.test.ts`.
- Facts not yet checked against their sources: SQLite is public domain, Shotcut's licence is GPL, the free version of
  DaVinci Resolve is freeware, and Microsoft's support policy on registry cleaners. Read each source and add it to
  `design/SOURCES.md` when the content is written.
- Add `tools/check.py` checks for every new interaction, each able to fail. For example: Remove the OS shows the
  firmware message and no app opens; each printer driver state shows its own result; Turn off Wi-Fi leaves only the
  desktop app and the mobile app working; Jump past the trial locks only shareware; Show the source code reveals code
  only for open source and public domain; Back, Next and the arrow keys move through the steps; no page scroll at
  1280 × 720, 1366 × 768 and 1920 × 1080; axe in both themes.
- Fix now, whatever is decided: move VLC from freeware to open source in `src/content/labs.ts`, add public domain, and
  remove the analogy wording.
- `ict-story-ep1.html` (built on a pizza analogy) was removed on 2026-11-30.
- Under SPEC Decision 23 (`design/realistic-3d-labs-and-nav-plan.md`), `#/lab/sw-apps` receives an interim realistic
  office-desk 3D upgrade (removing bare-floor devices and pedestals) until 2D Scenes 5–7 replace it under Decision 21.

---

## 8. Changes from draft 1 (review, 2026-11-30)

- **Framing:** course and week names removed; the lecture is a coverage checklist only (constraint 4).
- **Wording:** "X-ray" renamed "Inside the laptop" (no metaphor).
- **Facts:** real CLI commands, tested in both shells; open source is copyrighted; a missing driver is not a wrong
  driver; firmware named in Scene 1; virtual memory moves memory, not tabs; the program that stops responding is one
  already open; the permission prompt moved to the phone; "wall power" removed from the desktop OS; WinRAR and the
  Google Slides offline example replaced with generic ones; a real public-domain example (SQLite); real video editors
  for each licence where one exists.
- **Coverage:** calendar and contacts, software suite, personal finance and accounting now have tasks; encryption
  added; all eleven utility tools placed, with honest notes on defragmentation, registry cleaners and driver updaters;
  the eighth OS job (user interface) stated; a more realistic database task.
- **Scenario:** a laptop sold without an OS (a real situation) instead of a blank new laptop the night before; the
  harmful file comes from a hacked classmate's account, not a "scammer"; Dara's laptop runs Windows, so every
  Windows-only behaviour is true where it is shown.
- **Delivery:** replace the boards on the journey frame (includes the guided mode); the standalone page dropped; a
  sign-off slice first.
- **Process:** open decisions collected in section 6; housekeeping in section 7.
