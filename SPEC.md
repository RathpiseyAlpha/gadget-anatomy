# Gadget Anatomy — plan

Status: **M1, M2, M3 (Legion 5, iPhone 13 Pro, Desktop PC, Inkjet & Laser printers at depth 2), M7 (9 journeys, 6 network
scenes with real rooms and furniture), 2D software/install lessons (Decision 21) and topic-organised home (Decision 22)
are built.** **Next (Section 16, Decisions 23–24, branch `revise/realistic-3d-labs-and-nav`):** rebuild all seven 3D lab
pages in realistic 1:1 cm rooms with `office-desk.glb` and `school-chair.glb`, remove remaining analogies, enforce
one-screen fit on every lab, and unify breadcrumbs, explicit `Back to <Parent>` buttons, and decluttered top bars across
every page.
Repository: https://github.com/RathpiseyAlpha/gadget-anatomy.

## 1. What it is

A free, standalone web app for anyone who wants to know how the devices they use every day work, mostly young
students. Two halves:

- **Anatomy**: a real device in 3D that comes apart: an iPhone, an Android phone, an ordinary laptop, a desktop PC, a
  Wi-Fi router. Click (or Tab to) a part to see what it is, what it does, a real photo of it, and its job: input,
  process, output, storage.
- **Journeys**: step-through stories that follow one everyday action from a finger to a data centre and back: press a
  key and the letter appears; save a photo to the cloud; open a website; pay with a QR code. Each step says, in plain
  words, which part or which piece of infrastructure is working now.

## 2. Who uses it

| Who | Where | What they need |
|---|---|---|
| Anyone curious (students, parents, adults learning; decision 14) | Any browser | Find a part on a device they own, read what it does in plain words, open it to see what is inside, as deep as they want to go |
| A student (about 12 and up) | Their own phone, a school computer, home | The same, plus a journey at their own pace; every technical word explained the first time it appears |
| A teacher | A classroom projector | A large, clean view of one part or one journey step to talk over; nothing about any student on screen |

No accounts and nothing to install. It is not tied to any one course: topics use the names every school computing
course uses (input and output, processing, memory and storage, networks and the internet). A teacher who wants to
map topics to their own course's weeks can do it later with an optional course map (section 4, Later), the way
Archboard's learning mode is an add-on.

## 3. Principles

1. **One simple frame.** Every part is tagged with its job: Input, Process, Output, Storage (the model school
   computing courses teach), plus Memory, Communicate, and Connect and power. Colour follows the job, so the same
   colour means the same job on every device.
2. **Real, then simple.** Real devices at their makers' published sizes, beside photos of the same devices taken
   apart. Then two short sentences and one example from a student's day.
3. **Plain words for about age 12 and up — no analogies.** Short sentences; every technical word explained the first
   time; no analogies or metaphors to unrelated things (no kitchens, chefs, cows, filing cabinets, managers or bridges —
   show the real people, devices and parts directly); no invented numbers. Written so it can be translated (Khmer later)
   with no code change.
4. **Different makers, same anatomy.** An iPhone and an Android phone side by side, the same parts lighting up on
   both. Brands change; the parts and their jobs do not.
5. **Two scales, one look.** Inside the device is 3D (Three.js). Outside it, the room, the internet provider and the
   data centre are drawn in Archboard's isometric style with the same tokens.
6. **Works on the devices students have.** An old phone or a school computer without good WebGL gets the same content
   as photos with pinned parts (the photo view). Keyboard, reduced motion and both themes everywhere.

## 4. Scope

### First release (M1): anatomy
- **Devices, in this order** (recommended; section 10, decision 5):
  1. **Smartphone: iPhone 13 Pro and Samsung Galaxy S23.** What young students own; the pair shows that different
     makers build the same anatomy.
  2. **Laptop: Lenovo IdeaPad 3 15IAU7**, an ordinary 15-inch consumer laptop.
  3. **Desktop PC**: a standard ATX motherboard with what plugs into it.
  4. **Wi-Fi router**: where a home meets the internet; it leads into the journeys.
- **Device shelf** (home page), **anatomy viewer** (3D, Take apart, parts list by job, part card), **part close-up**
  (one part turned and labelled), **compare** (two phones, same parts), **photo view** (no WebGL, printing, the
  projector when 3D is too busy), **projector view** for teachers.

### Second release (M2): journeys
- **Press a key**: keyboard → controller → CPU → RAM → graphics → screen. Inside one device.
- **Save a photo to the cloud**: camera → storage → Wi-Fi → router → internet → data-centre storage.
- **Open a website**: keyboard → CPU → Wi-Fi card → router → internet provider → DNS → web server → back.
- **Pay with a QR code**: camera → app → mobile network → bank → the shop's phone.
- Each journey: a ribbon of places (inside the phone, your room, your internet provider, the internet, a data centre),
  a scene, a moving packet, Back and Next, and a narration card naming the part or place at work.

### Later
The future plan is section 12. Also: a quiz for the projector ("Which part is this?", never scored per student),
Khmer, an optional course map (topics → a course's weeks) for teachers, more phones and laptops.

### Not doing
Prices, buying advice, brand rankings, accounts. Real repair advice for a student's own device: the assembly and repair
material (section 12) is a safe simulation, and says so.

## 5. Content model

Content is data, not code: one file per device and per journey, so wording can be corrected without a build.

```text
device: { id, name, maker, size: {mm: [l, w, t], source}, model: <3D part list>,
          photos: [{file, author, licence, url}], pins: [{part, x, y}], parts: [part ids] }
part:   { id, name, role: input|process|memory|storage|output|communicate|power,
          plain: "two sentences", example: "one example from a student's day", topic,
          size: {mm, source} | "approximate", photo: {file, author, licence, url} }
journey:{ id, title, topic, steps: [{ place, actor (a part or a place), text, path: [from, to] }] }
```

## 6. Real sizes (each from a published source; recorded in `design/SOURCES.md`)

| Device or part | Size used | Source |
|---|---|---|
| iPhone 13 Pro | 146.7 × 71.5 × 7.65 mm | Apple, iPhone 13 Pro technical specifications |
| Samsung Galaxy S23 | 146.3 × 70.9 × 7.6 mm | Samsung, Galaxy S23 specifications |
| Lenovo IdeaPad 3 15IAU7 | 359.2 × 236.5 × 19.9 mm | Lenovo PSREF |
| Desktop RAM (DDR4/DDR5 DIMM) | 133.35 × 31.25 mm, 288 contacts | Wikipedia "DIMM", citing JEDEC MO-309E |
| Laptop RAM (SO-DIMM) | about 67.6 mm long | Wikipedia "DIMM" |
| ATX motherboard | 305 × 244 mm | Wikipedia "ATX" (Intel ATX specification) |
| M.2 2280 SSD | 22 × 80 mm | Wikipedia "M.2" |
| CPU package, Intel LGA 1700 | 45 × 37.5 mm | Wikipedia "LGA 1700" |

Approximate, and marked so on screen: where each part sits inside a phone or laptop (read from the teardown photos),
chip sizes, the DIMM notch position, slot lengths, the graphics card, part heights. To be measured before M1 from
the standard drawings, the makers' repair manuals, or a real device.

## 7. Pictures and 3D models

- **3D models are built in code** from the sizes above (rounded boxes, cylinders, instanced contacts). No model files
  to license; every part explodes and labels cleanly; the look stays consistent.
- **Photos, main source: iFixit teardowns** (iPhone 13 Pro, Galaxy S23, Lenovo IdeaPad 3), licensed CC BY-NC-SA 3.0:
  credit and a link under every photo, and **the app stays non-commercial** (free, no ads, no fees). Commercial use
  would need iFixit's permission.
- **Photos, second source: Wikimedia Commons**, only files whose own page gives a free licence (RAM, CPU, motherboard
  close-ups), credited the same way.
- **Later: our own photos** of devices taken apart, which would remove the non-commercial limit.
- Product names identify the devices; **no logos are drawn or shown on our models**. A line on every page: "Not
  affiliated with Apple, Samsung, Lenovo or iFixit."
- Unsplash or Pexels only for outside shots with no visible logos (their licences do not cover trademarks).

## 8. Screens (design page, `design/design-system.html`)

A: device shelf (home). B: anatomy viewer (desktop PC). C: part close-up (RAM). D: journey step (open a website).
E: phone layout (iPhone and Galaxy). F: projector. G: photo view (the laptop). H: two phones, same parts.

## 9. Stack (proposed)

- Vite 7 + TypeScript, Three.js 0.170.0 for the 3D, plain DOM for the panels (no UI framework: the pages are small);
  fonts bundled with @fontsource (no third-party requests). The content is typed data in `src/content/`, checked by
  `content.test.ts` (every part's job, sentence count, photos with credits, sizes with sources, no course weeks).
- Journeys outside the device: Archboard's isometric look, through its read-only embed or the same geometry in Three.js
  with an orthographic camera (decided in M2).
- **A static site: no server, no accounts.** Hosted on **GitHub Pages** from the repository (free, and the repository
  is already there); a custom domain later if wanted.

## 10. Decisions

| # | Decision | Reason |
|---|---|---|
| 1 | **A separate, standalone app** (instructor, 2026-11-21), not part of Archboard or labsite. It shares Archboard's tokens and look, and may show Archboard diagrams through its embed. | Different job (exploring fixed content vs drawing your own), different engine (WebGL 3D vs SVG); Archboard's core stays course-neutral. |
| 2 | **For general use, mostly young students** (instructor, 2026-11-21), not one course. Topics, not lecture weeks; an optional course map later. | Anyone may study with it; a course can still point its students to it. |
| 3 | **Organised by input, process, output, storage**, with memory, communicate, and connect and power added. | The model every school computing course teaches; one frame on every device. |
| 4 | **3D built in code from published sizes**, photos beside them. | Real proportions, no model licences, parts that come apart cleanly. |
| 5 | **Devices: iPhone 13 Pro and Galaxy S23 first, then the IdeaPad 3 laptop, the desktop PC and the router** (instructor asked for a recommendation). | Phones are what young students own and carry; the pair teaches "same anatomy"; the laptop is the common school and home computer; the PC and router follow. |
| 6 | **iFixit teardown photos (CC BY-NC-SA 3.0) as the main photo source**; the app stays non-commercial. | The only large, real, legally reusable set of phones and laptops taken apart; Wikimedia has few. |
| 7 | **Hosting: GitHub Pages**, static, no accounts. | Free; the repository is already on GitHub; nothing to run. |
| 9 | **As built (M1)**: addresses in the hash (`#/d/iphone/phone-battery`, `#/compare`, `#/x/pc-ram`, `#/show/laptop`, `#/credits`) so links to one part can be shared and the site runs from any folder; each device opens partly taken apart (the laptop fully: its top half lifts off and moves back, so the inside lies open); a device's own photo of a part wins over the general one; without WebGL every device opens in the photo view (the router, with no photo, as its list and cards). | Shareable links for teachers; the inside must be visible at once; a photo must show the device on screen; nothing is lost on old machines. |
| 8 | **Body text in IBM Plex Sans at 17 px**, interface and part names in JetBrains Mono (Archboard's faces). | Young readers need a comfortable prose face; the mono keeps the family look. |
| 11 | **Journeys as built (M2)**: `#/j/<journey>/<step>`; a ribbon of the places the journey crosses (where it is now, ticks where it has been); a board in Archboard's isometric look with the trip running left to right, one plate per place, blocks coloured by job, the whole route faint and the current step bold with a travelling packet (still at its end under reduced motion); one step at a time on the right (what happens, the things at work, a link to the part in 3D), Back and Next, the arrow keys, numbered step buttons; without WebGL the steps are all still there in words. Four journeys: press a key (6 steps), save a photo to the cloud (7), open a website (9), pay with a QR code (7); no times or speeds anywhere. The home page fits one screen at 1280 × 720 with the devices and the journeys. | The instructor hates scrolling; one idea per step; every part on a journey links back to its anatomy. |
| 12 | **Take-apart after the `/breakdown` method (2026-11-22)**, from Artem Novitckii's MIT-licensed Claude Code animation skill, played live instead of rendered to video: each device lists its parts in **layers**, outermost first; opening a device plays them coming off one layer at a time (each starting while the one before is halfway), and the slider scrubs the same timeline; labels sit in a **numbered column** at the right (the number is the order the part comes off in this model, captioned "Order in this 3D model" and written in the part card for readers without the 3D view; it starts where a real repair starts, the laptop's bottom cover and the Galaxy's back, but the real teardown sequence is M4), joined to their parts by leader lines with one bend that never cross; at most six labels, names up to 18 characters, a note (the part's job, or one fact on a close-up) up to 22; the model moves left to give the column room; phones keep floating labels. `tools/check.py` scrubs every device to six points, fails on a label outside the stage, two labels touching or two lines crossing, and saves the six frames as a **contact sheet** (`tools/check-sheet-<device>.png`) to look at for lines ending on hidden parts. The projector view's **Save a clip** records the model coming apart, with its labels, as a video to download. Not taken from `/breakdown`: its tall phone-video format, its fixed dark backdrop and its jokey notes. The router's case now moves back as it lifts, and the phones' cameras slide out sideways, so every line ends on a part you can see. | The skill's planning, timing and label rules teach one part at a time and keep labels readable; the frame check makes them testable; a clip lets teachers share the take-apart without other software. |
| 10 | **Layout rules after the UX audit (2026-11-21)**: working pages (viewer, compare, close-up, projector) fit one screen from 1280 × 720 up and never scroll as a page (checked at 1280 × 720, 1366 × 768 and 1920 × 1080); one compact parts row each, the job written under the name; every control at least 44 px; one breakpoint (narrow, under 768 px), where panels stack, the page may scroll and the page's actions move into a menu; the footer only on the home and credits pages, the "not affiliated" line under every part card; the job shown as a colour dot and a word, not a pill. Kept on purpose from the Archboard look: hard offset shadows and an 800-weight display headline. | The instructor asked for less clutter and no scrolling; the VectorLab UX audit (19 rule sets) set the touch-target, breakpoint, label, verb, weight and motion rules. |

| 13 | **Depth 2 first, depth 3 later** (instructor, 2026-11-22). Depth 1 is what M1 built (6 to 13 parts a device, one level). **Depth 2** is a teardown: every visible part of the device and of each assembly you can open (the board, cooling, battery, display, storage, the memory stick), 40 to 80 parts a device, each with a source. **Depth 3** goes inside the chips (CPU cores, memory die, bank, cell), built once per kind of chip and shared by every device that has one. Section 13 has the plan and the cost estimate. | The instructor wants detail "down to the last component" (PC Anatomy's level); depth 2 gives most of it for a third of the cost, and depth 3 is cheaper once shared. |
| 14 | **The audience is general** (instructor, 2026-11-22: "students would be ok, they can explore"). Every part still opens with one plain sentence; below it, the proper technical words and real specifications are welcome, each technical word explained the first time it appears. | Deeper levels need real terms; students can go as deep as they like. |
| 15 | **Reuse PC Anatomy, with credit** (instructor, 2026-11-22). [PC Anatomy](https://github.com/Yoosseph/pc-anatomy) by Yoseph, MIT licence, © 2026: its laptop, Mac and desktop models are built in TypeScript with three.js, as ours are. Its code is copied into `src/vendor/pc-anatomy/` with its licence and a note of every change, connected to our stage through a small adapter for its builder toolkit (`add`, `instances`, `box`, `pcb`, `material`, `label`, `assembly`). We keep our own interface (one screen, plain DOM, our tokens), write our own card text, and keep its source citations. Credited on the credits page and in the README. | Its models are the most detailed free set there is, and the licence allows reuse; its interface does not fit our one-screen rules, and its texts are written for enthusiasts. |
| 16 | **One realistic look for every device** (instructor, 2026-11-22, after comparing the outlined IdeaPad with PC Anatomy's Legion): no ink outlines on device models; PC Anatomy's studio lighting (filmic tone mapping, a room reflected in metal, key, rim and kick lights) on every 3D view and thumbnail; metals reflect, matte parts reflect little. The journey maps keep their outlined diagram look (they are diagrams, not devices). Our five simpler models look plain in it until each is rebuilt at depth 2; reusing PC Anatomy's circuit-board and surface textures for them is part of that rebuild. | Fine detail reads better without outlines, and one look keeps reused and our own devices consistent. |

## 11. Open

- Your own photos later (they would lift the non-commercial limit of the iFixit photos).
- Which Android phone matters most to your students (a Samsung A-series or a Xiaomi may be more common than the S23;
  iFixit has fewer teardowns of those).
- Khmer: in the first release or later.
- A custom domain, or the GitHub Pages address.

## 12. Future plan (after M2)

Asked for by the instructor on 2026-11-21. These are plans, not commitments; each becomes a milestone with its own design
pass first. The same rules hold throughout: plain words, real sizes with sources, credited pictures, no invented
numbers, keyboard and no-WebGL paths, both themes, and nothing about a student on the projector.

### 12.1 More devices (the input, output and storage devices school ICT courses cover)

| Job | Devices to add |
|---|---|
| Input | keyboard (keys, switches, controller), mouse (sensor, buttons, wheel), touch screen layers, flatbed scanner, barcode and QR scanner, webcam, microphone, game controller, fingerprint reader, smart card and NFC reader |
| Output | monitor (LCD and OLED layers, backlight), projector, inkjet and laser printers (ink, toner, drum), 3D printer, speakers and headphones, smartwatch |
| Storage | hard disk (platters, head, motor: the clearest "moving parts" anatomy), 2.5-inch SSD, USB flash drive, SD card, optical disc |
| Communicate | modem and fibre box (ONT), network switch, Wi-Fi access point, Ethernet cable and RJ45 plug, fibre-optic cable, SIM and eSIM, a mobile phone tower |
| Everyday | game console, point-of-sale card terminal, smart speaker, a home IoT sensor |

Each follows the M1 pattern: a model built in code from a published size, its parts by job, a teardown photo with pins
(iFixit or our own), cards in plain words.

### 12.2 Networks you can see: LAN, WAN and the internet

Scenes in Archboard's isometric style that grow from small to large, each with a "what is inside" layer:

- **PAN**: a phone, earbuds and a watch over Bluetooth.
- **LAN**: a home (router, Wi-Fi, a printer, a TV) and a school lab (a switch, a server, 30 PCs on cables).
- **WAN**: two school campuses joined through internet providers; why a VPN or a leased line.
- **The internet**: providers, exchange points, data centres and the undersea cables between continents.

The learner turns on layers (devices, cables, radio, addresses, packets) one at a time rather than seeing everything at
once.

### 12.3 How things work: scenes and journeys

Short, step-through scenes with the M2 journey controls (Back, Next, a moving packet or signal, one narration card):

- **The internet**: a packet's trip, DNS, routers, why pages load in pieces.
- **Undersea cables**: a globe with the real cable routes and landing stations, the cables that reach the learner's own
  country, what is inside a cable (fibre, copper, armour), how a ship repairs one. Map data from a published dataset whose
  licence is checked first (TeleGeography's Submarine Cable Map is the usual source; its terms must be read before use).
- **NFC**: tap to pay; two coils a few centimetres apart; why the card needs no battery.
- **RFID**: a library or shop tag woken up by the reader's field; passive and active tags.
- **Also**: Bluetooth pairing, GPS (satellites and timing), QR codes, mobile networks (cells and towers), Wi-Fi radio,
  fibre (light in glass), cloud storage in a data centre, how a touch screen senses a finger.

### 12.4 The Device Lab: a simple sandbox simulator (recommendation)

**Aim:** basic digital and computer literacy by doing, at the level of Tinkercad Circuits: drag real-looking everyday
devices onto a desk, connect them, and complete short missions. It is not a network engineer's tool; nothing typed at a
command line is needed at the first levels.

**Recommended design**

- **The bench**: an isometric room (the same look as the journeys) with a device tray: phone, laptop, desktop, router,
  modem, printer, smart TV, speaker, USB drive, power strip.
- **Connections a beginner can see**: power, USB, Ethernet, HDMI, Wi-Fi (join a named network with a password),
  Bluetooth (pair), mobile data, hotspot. Each connection shows whether it works, and why not, in plain words.
- **Missions of five to ten minutes**, each checked automatically by a rule engine like Archboard's, with a hint after a
  wrong try and an explanation after success. Nothing can break for real, and every mistake explains itself.
- **Levels** (each unlocks the next; teachers can open any level):

| Level | The learner can... | Example missions |
|---|---|---|
| 1. Connect | power devices, plug cables into the right port, join Wi-Fi | Get the laptop online; connect a monitor |
| 2. Share | print over Wi-Fi, pair Bluetooth, share a hotspot, move files with a USB drive | Print homework from a phone |
| 3. Fix it | find why something does not work, in a safe order | "No internet": check the lights, airplane mode, the password, restart the router |
| 4. Understand | see addresses, DNS and speed; compare Wi-Fi and cable | Why is the video slow in the bedroom? |
| 5. Build a small network | a switch, IP addresses, a shared printer, a guest network | Set up a school lab of 6 PCs |

- **Safety and privacy missions** alongside: strong Wi-Fi passwords, guest networks, updates, spotting fake Wi-Fi names.

**Where the ideas come from** (paraphrased, never copied; links in the app's teacher notes):

- **Cisco Networking Academy** free courses: *Digital Literacy* (digital awareness, communicating online, digital
  safety), *Computer Hardware Basics* (PC, laptop and mobile parts), *Networking Basics*, *Getting Started with Cisco
  Packet Tracer* (the model for level 5: a guided sandbox before a free one), and *IT Essentials* (assembly and
  operating-system installation, which feed 12.5 and 12.6). Packet Tracer is Cisco's software: we link to it and do not
  imitate its interface.
- **Code.org CS Principles, unit "The Internet"**: its *Internet Simulator* adds one layer at a time (sending bits, then
  addresses, then routers, then DNS and HTTP), and its *How the Internet Works* videos (wires, cables and Wi-Fi; IP
  addresses and DNS; packets and routing; HTTP; encryption) set a clear order. The Device Lab borrows that teaching
  approach: start with one connection, add one idea per level, try it before reading about it.
- **Tinkercad Circuits**: the feel of a sandbox, with real-looking parts, drag to connect, run it and see what happens,
  and lessons that start from a ready-made build.

### 12.5 Detailed assembly of each device

- **Step-by-step disassembly and reassembly** for every device, in the order of its real teardown: covers, screws (count
  and type), clips, cables and connectors, adhesive, thermal paste, shields. Each step names the tool (Phillips #00,
  spudger, suction cup, anti-static strap) and why the order matters.
- **More detail in the models**: screws, ribbon cables and connectors, the CPU cooler and thermal paste, the RAM latches,
  the M.2 screw, standoffs, the battery adhesive. Sizes from repair manuals and measured parts, marked approximate where
  they are not.
- **Animation approach** (built, decision 12): the `/breakdown` method played live, with layers outermost first, a
  staggered take-apart, a numbered leader-line label column, a six-frame contact-sheet check, and a clip to download.
  M4 adds the steps between: each layer split into its real teardown steps (screws, clips, cables), one step per
  press, with the tool named. The skill itself (Mac or Linux, renders video) is not needed by the app.
- The steps teach how a device is built, and say "practise here, not on your own device".

### 12.6 Game scenarios: learn by doing it yourself

A **game mode** with a real game's structure (a scene, a goal, an inventory, a list of actions, feedback, stars), first
shown step by step, then played by the learner alone:

- **Build a PC**: a workbench and a box of parts. The learner chooses each action from a set of commands ("Lift the
  socket lever", "Line up the CPU's triangle", "Add thermal paste", "Click the RAM into slot 2", "Screw in the M.2
  drive", "Fit the standoffs", "Connect the 24-pin power", "Connect the 8-pin CPU power"...). Mistakes have visible,
  explained results: RAM the wrong way round does not fit (the notch), no standoffs shorts the board, no paste overheats
  the CPU, a missing cable means no power. It ends with a power-on test.
- **Install an operating system**: a generic installer (our own look, not copied screens): a bootable USB, the boot menu
  and boot order, language and keyboard, the disk and its partitions, a user account and password, privacy choices,
  drivers and updates. A second track uses a simulated terminal with a short list of commands for a Linux install.
- **Fix it** missions: a laptop that will not turn on, a slow PC (RAM, a full disk), no Wi-Fi, a phone that charges
  slowly.
- **Modes**: Watch (the steps played and narrated), Guided (a hint after a wrong choice), Solo (no hints, stars for
  accuracy, an optional timer). Progress is kept in the browser only: no accounts, and no ranking of students on the
  projector.
- Content sources: the same teardowns (iFixit) and course outlines (Cisco *IT Essentials*), paraphrased.

### 12.7 Suggested order

1. **M2** journeys (done).
2. **M3** depth 2 (section 13): the Legion 5 pilot (reused from PC Anatomy), then the iPhone 13 Pro (built new), then
   the MacBook Pro and the desktop PC (reused), then the IdeaPad, the Galaxy and the router. More input, output and
   storage devices (12.1: hard disk, keyboard, mouse, printer, monitor) follow at depth 2 directly.
3. **M4** detailed assembly timelines (12.5) for the PC and the laptop, on the take-apart already built (decision 12):
   screws, cables, tools and real teardown order per step.
4. **M5** the Build a PC game (12.6).
5. **M6** Device Lab levels 1 to 3 (12.4).
6. **M7** network scenes (12.2) and how-things-work scenes (12.3): LAN and WAN, the internet, undersea cables, NFC, RFID.
7. **M8** the Install an OS game, Device Lab levels 4 and 5, Khmer.

Open for these: which devices the instructor's classes meet first; whether a light teacher view (assign a mission, see
class progress) is wanted, which would need accounts; and the undersea cable data's licence.

## 13. Depth 2 and 3 (plan, 2026-11-22)

### 13.1 What each depth means

| Depth | What you see | Parts a device | When |
|---|---|---|---|
| 1 | The device and its main parts, one level (M1) | 6 to 13 | Built |
| **2** | A **teardown**: every visible part, and each assembly opens into its own parts (the laptop's board, cooling, battery, display, storage, memory stick) | 40 to 80 | **M3, now** |
| 3 | **Inside the chips**: CPU and GPU cores, the memory chip's die, bank and cell, the storage chip | shared, built once per kind of chip | Later |

### 13.2 How depth 2 works in the app

- **Levels.** A device has a top level (the whole device) and assemblies that open (`open` on a part). Opening one
  shows that assembly alone, taken apart, with its own parts list, layers and labels; a breadcrumb ("Legion 5 ›
  System board") and "Back to the laptop" lead up. Address: `#/d/<device>/<part>?in=<assembly>`.
- **One screen still.** Each level lists at most about 13 parts, so the list never scrolls; a level with more is split
  into assemblies.
- **Every part** has a role, one plain sentence, an example, its specifications where published, and its sources
  (titles and links). Text marked as adapted from PC Anatomy where it is.
- **The take-apart** (decision 12) works per level: layers, at most six labels, the contact-sheet check per level.
- **Engine work, once:** levels and the breadcrumb; the adapter for PC Anatomy's builder toolkit; three.js upgraded
  from 0.170 to 0.186 (theirs); sources per part; fast picking (`three-mesh-bvh`) only if large models make clicking
  slow.

### 13.3 Order

1. **Lenovo Legion 5 15ACH6H**, a new device (a gaming laptop, next to the IdeaPad): the pilot. **Built 2026-11-22.** PC Anatomy's models
   for the laptop, board, cooling, battery, display, storage and memory stick, about 50 parts at depth 2. Measures the
   real cost.
2. **iPhone 13 Pro** at depth 2, built new from the iFixit teardown with the same toolkit (PC Anatomy has no phone).
   **Built 2026-11-22**: 13 parts at the top level, seven levels that open (screen, rear cameras, Face ID module, battery,
   main board, and the board's two chip groups, outside and inside the sandwich), facts and sources in
   `design/research/iphone13pro.md`, model in `src/three/iphone.ts`. Nothing the sources do not give is shown (no
   screw counts, no battery mAh).
3. MacBook Pro 14 (reused), the desktop PC (reused, one build), then the IdeaPad, the Galaxy and the router.

### 13.4 Cost estimate (Claude tokens, ranges, 2026-11-22)

Measured: PC Anatomy is about 39,000 lines of TypeScript plus tests and docs (about 1.7 MB, 400 to 500 thousand
tokens), with more than 590 parts; its two laptops add about 4,400 lines on top of its shared engine. Most of the cost
of building is context read again on every step (research, checks, screenshots), not the code written.

| Per device | Written by Claude | Processed in total |
|---|---|---|
| Depth 1 | 20 to 40 thousand | 1 to 3 million |
| Depth 2 | 60 to 120 thousand | 8 to 20 million |
| Depth 3 | 150 to 300 thousand | 30 to 60 million |
| Engine work, once | 150 to 300 thousand | 40 to 80 million |

About 15 devices: all at depth 2, 150 to 350 million processed; all at depth 3, 0.5 to 1 billion; depth 2 everywhere
plus shared depth-3 chips, 250 to 400 million. Reused devices (Legion, MacBook, PC) cost less to model, not less to
write. The Legion pilot replaces these estimates with a measurement (`/usage` or `/cost`).

## 14. M7, M4 and M5: design pass (2026-11-22, PROPOSED, nothing built)

Asked for by the instructor ("move on to M4 and M5, and M7 first"). Order: **M7, then M4, then M5**. Each needs this
pass approved before code, as section 12 says. What the code already gives us: the journey board (`JourneyBoard`:
places as plates, nodes as blocks, a travelling packet, Back and Next; content is plain typed data in
`src/content/journeys.ts`) and the take-apart per level (`layers`, `labelled`).

### 14.1 M7 in three slices

| Slice | What | Engine work | Content work |
|---|---|---|---|
| **7a How things work** | Three new journeys: *Tap to pay (NFC)*, *Borrow a library book (RFID)*, *A packet's trip* (hop by hop through routers; goes deeper than *Open a website*). | Two new shapes (`coil`, `tag`) and a `show`-this-link line style; otherwise none. | About 6 to 8 steps each, plain words, no invented numbers. |
| **7b Networks you can see** | One scene per size, same board look: **PAN** (phone, earbuds, watch), **home LAN**, **school lab LAN** (switch, server, many PCs), **WAN** (two campuses and a provider), **the internet** (providers, exchange points, data centres). Layer chips turn on one idea at a time: Devices, Cables, Radio, Addresses, Packets. Address `#/n/<scene>`. | A `Scene` type: nodes plus `links` (cable or radio) and per-layer visibility; a layer chip row; labels for addresses. Roughly the size of `journey.ts` again. | Five scenes. Addresses are the documentation ranges (192.0.2.x, 198.51.100.x, 203.0.113.x), never real ones. |
| **7c Undersea cables** | Where the internet crosses oceans: what is inside a cable, how a ship repairs one, and a map of routes. | Reuses 7a (the first two as journeys). The map needs a globe or flat map: new. | See licence below. |

**Undersea cable data: not usable yet.** The licence of TeleGeography's Submarine Cable Map could not be read on
2026-11-22 (the site is script-rendered; the GitHub address I tried returned 404; the JSON endpoint answers without
saying under what terms). So nothing in the app depends on it. 7c starts with the two journeys (inside a cable, a
repair) and a **simplified, hand-drawn map of about eight example routes marked "simplified, not to scale"**. Real
routes come only after you or I read their terms in a browser and they allow non-commercial use with credit.

### 14.2 M4: assembly timelines

For each level that already takes apart, add **steps**: each layer split into its real teardown steps, one per press
(Back, Next, like a journey): what comes off, the tool, why the order matters, and a caution ("practise here, not on
your own device"). Data: `Device.steps` per level, `{ layer, title, tool, why, source }`. Screw counts and types appear
only where a repair guide states them, with the guide named; otherwise the step says "several screws". Devices with
sources in hand: the iPhone 13 Pro (iFixit teardown, steps listed in `design/research/iphone13pro.md`) and the Legion 5
(iFixit guides, to be read). The desktop PC comes with its port. Engine: a step bar on the viewer (the same Back and
Next as journeys), the stage plays one step's lift at a time.

### 14.3 M5: Build a PC

Needs the **desktop PC from PC Anatomy** ported first (SPEC 13.3 item 3, not done). Then: workbench, a box of parts, a
list of actions (12.6), explained mistakes, a power-on test; modes Watch, Guided and Solo; progress in the browser only.
Reuses the M4 steps as its answer key, so M4 for the PC comes first.

### 14.4 What I need from you

1. **Approve 7a first?** It is the smallest slice, needs almost no engine work, and can be built and checked in one
   pass. 7b follows after 7a is done, then 7c.
2. **Undersea map:** the simplified drawn map for now (my recommendation), or wait for the real data?
3. **Desktop PC:** port it before M4 and M5 (my recommendation, it is also depth-2 item 3), or build a smaller PC only
   for M5?

### 14.5 What was decided and built (2026-11-22)

The instructor followed all three recommendations (7a first, a drawn undersea map, the desktop PC port before M4 and M5), then
asked to reuse Archboard's more realistic nodes.

- **7a built:** *Tap to pay (NFC)*, *Borrow a library book (RFID)*, *A packet's trip* (`src/content/journeys.ts`); two new
  block shapes, `coil` and `tag`.
- **7b built:** six network scenes in `src/content/scenes.ts` (*Around you*, *A home network*, *A school computer lab*,
  *Two campuses, one network*, *The internet*, *Under the sea*); layers Devices, Cables, Radio, Addresses, Packets, turned on
  one at a time (buttons, Add and Hide, the arrow keys; the address `#/n/<scene>?l=cables,radio` keeps them). The board is
  the journey board with links and layers added (`src/three/scene.ts`); the page is `src/ui/scene.ts`. The home page has
  three tabs, Journeys, Networks and Under the sea, in one row of cards, so it still fits one screen.
  Addresses are ordinary private ranges (192.168.1.x, 10.x.x.x) shown as examples.
- **7c built:** *Across the ocean* and *Repairing a cable* (journeys) and *Under the sea* (a scene: five tiles and eight
  example routes, stated to be a simplified sketch, not to scale, with no real cable named; a unit test guards that).
  **Decision 17:** no real cable data until its licence has been read (TeleGeography's terms could not be read on
  2026-11-22).
- **Decision 18 (instructor, 2026-11-22): reuse Archboard's block style.** Journey and scene blocks now have a light sticker
  with a generic line icon on the top face, rack servers with status lights, drive bays and vents, routers with lights,
  cylinders for storage (`src/three/nodes.ts`); the 32 line icons are copied from Archboard (`src/three/lineicons.ts`,
  credited). Generic icons only: no AWS or product logos, as before. Archboard's code is copied, not imported.
- **Decision 19 (instructor, 2026-11-22, "reuse everything"): the boards also take Archboard's room and view controls.**
  A grid floor under the plates, a 3D / Flat switch (Flat looks straight down), Rotate view (a quarter turn per press, also
  the R key), icons on the stickers staying upright as the view turns (`src/three/journey.ts`, shared by journeys and scenes).
  Left out on purpose because a fixed lesson does not need them: the text view and editing, auto-layout, Simulate, accounts
  and saving. Present mode (P) could be added for classroom use if wanted.
- **Not done:** step-through narration of a packet inside the network scenes beyond the Packets loop; the undersea map
  from real data; the globe. Next: the desktop PC port, then M4, then M5.
- **Decision 20 (instructor, 2026-11-22): the boards show the real things, not blocks; free-licence 3D models where good
  ones exist.** Replaces decision 18 (the stickers and line icons are gone); decision 19's grid floor and view controls stay.
  - Every journey and scene node names a `prop` (`src/content/props.ts`: 40 kinds, from a PC station to a cable ship);
    `src/three/props.ts` builds the electronics, parts, buildings and sea things in code at typical real sizes (approximate,
    `design/SOURCES.md`), with PBR materials and lit screens; the phone and the laptop are the shelf's own iPhone 13 Pro
    and Legion 5 models, put together and merged into one mesh per material; furniture is Poly Haven CC0 models (`src/three/assets.ts`,
    `public/models/`, about 4 MB, loaded only by the boards that use them).
  - Three scenes are rooms at real size in centimetres (`room`, `scenery`): *Around you* (a desk), *A home network* (a
    living room) and *A school computer lab* (eight PC stations in two rows, a wall network cabinet with patch panel and
    switch, a tower server, whiteboard, teacher's desk). The two walls nearest the viewer hide as the view turns.
  - Cables are real cables: in a room they leave the back of a device, drop to the floor, run along a duct line in their
    own lane and climb to the other end, with a plug at each end; fibre is yellow; undersea cables lie on a seabed under
    see-through water. The packet rides the cable or the radio arc.
  - The job colour (CLAUDE.md rule) stays on every thing as a soft pad under it and the label's dot; the pad glows when
    the thing is at work. Studio lighting (decision 16) with soft shadows.
  - The instructor chose to download the better Sketchfab electronics (CC BY 4.0, sign-in needed;
    `design/research/model-shortlist.md`, section B) into `design/models-inbox/`; they then replace the code-built ones,
    credited by name.

## 15. Software, and a home page organised by topic (2026-11-30)

Asked for by the instructor: redo the software topic with no comparisons at all (real situations with everyone involved),
then integrate it and reorganise the home page for young learners. Plan, reviews and sources:
`design/software-illustration-plan.md` (trials kept in `design/software-scenes-2d.html` and `design/install-os-2d.html`).

- **Decision 21: the software lessons are 2D (SVG and HTML)**, because they are mostly screens, dialogs and text, which
  3D renders poorly. Three linked views of one moment: the situation (people drawn as simple bodies from joint angles,
  never in a job colour), the screen (our own generic look; real words only where a source gives them), and the inside
  (the main board from above with what the CPU runs, what RAM holds and what the SSD holds; or, for the install, the four
  drives the files pass through). Arrows show which way data moves: a line, a small tip, chevrons and two travelling dots
  (chevrons only under reduced motion). Same tokens and job colours as the rest of the app; no logos.
  Built: `#/learn/software/<step>` (Scene 1 and the memory step of Scene 2: no OS, installing, system and application
  software with Remove the OS, RAM shared by four apps with a live RAM-in-use percentage and the page file) and
  `#/learn/install/<step>` (12 steps: disk image, Rufus 4.16, boot menu, Windows Setup, first setup, desktop). Words in
  `src/content/learn.ts`; drawing in `src/ui/learn-kit.ts`, `learn-software.ts`, `learn-install.ts`. The old 3D software
  board (`#/lab/sw-os`, floating slabs) is gone; its address opens the new page. Not built yet: Scenes 3 to 7 of the plan
  (GUI and CLI, utilities, platforms and formats, licences, productivity), and the phone layout that stacks the three views.
- **Decision 22: the home page is organised by topic.** Top: the title and a numbered first-visit path (take apart a
  phone, press a key, how software runs, open a website). Middle: the eight devices, four to a row with the picture beside
  the name, so no name is cut short (the device's one-line description is the tile's tooltip). Bottom: six topics as tabs
  (Input and output, Memory and storage, Software, Networks, Under the sea, Cloud), one topic's cards at a time, at most
  eight; a topic named after a part's job wears that job's colour, Software and Cloud are neutral and take the green
  highlighter when picked. Cards say what kind they are (Journey, Network map, Step by step, 3D lab) and how long. Cards
  are written for young readers (no course jargon). `#/t/<topic>` opens a topic; the old `#/networks`, `#/journeys`,
  `#/cloud-tab` and `#/undersea` still work. A **Topics** menu in every page's top bar reaches every topic. Still one
  screen at 1280 × 720, 1366 × 768 and 1920 × 1080. Replaces the home layout of decisions 11 and 14.5 (one row of
  Journeys, Networks, 3D Labs and Under the sea tabs). The story film (`ict-story-ep1.html`) was removed on 2026-11-30.
- **Also with decision 22:** every lab, cloud lab, journey and network map is titled as its card and leads "Back to
  <topic>" (`topicOf` in `src/content/topics.ts`); lab buttons are verbs, not arrows. **Resolved in section 16 below:**
  the five 3D lab pages and two cloud labs (`7` total, since `sw-os` was retired) did not fit one screen at 1280 × 720,
  still used floating plates and analogies, and several pages still lacked explicit back links or had cluttered top bars.

## 16. Realistic 3D lab rooms and unified page navigation (2026-11-30, branch `revise/realistic-3d-labs-and-nav`)

Asked for by the instructor: revise all 3D lab scenarios to realistic, living 1:1 scenes with `office-desk.glb` and
`school-chair.glb`, remove the story film (`ict-story-ep1.html`), and reorganise every page with clear categories,
predictable routes, and explicit back navigation. Plan: `design/realistic-3d-labs-and-nav-plan.md`.

- **Decision 23: all six 3D labs run in realistic 1:1 cm rooms with living hardware and zero analogies.**
  - Shared `LabRoomBase` (`src/three/lab-room.ts`, `1 unit = 1 cm`): tiled or wood floors, dynamic cutaway walls
    (`updateWalls()`), Poly Haven CC0 `office-desk.glb` (200 × 79 × 95 cm) and `school-chair.glb` (57 × 101 × 68 cm),
    real cables, and smooth camera focus presets (`Overview` / `Close-up`) so small real-size objects (M.2 SSD, SD card,
    smart card, optical magnifier) stay true to scale while remaining easy to inspect.
  - Living motion (honouring `prefers-reduced-motion`): spinning ATX PC fans, live-updating canvas screens, depressing
    keys, feeding printer paper, sweeping scanner carriage, desk power-strip rocker switch (replacing the lever),
    wall-mounted fibre ONT SC plug with LOS LED (replacing the knife-switch), seeking/parking HDD arm, sliding optical
    tray, dipping smart card, and sliding RAID/datacentre bays.
  - **Relationship to Decision 21 (`#/learn/software/<step>` & `#/learn/software-types/<step>`):** Decision 21 governs
    all software screens, dialogs, licences and application-type scenarios. **All seven 2D scenes are now built:** Part 1
    (`#/learn/software/<step>`, 15 steps covering Scene 1, all 7 OS jobs of Scene 2, Scene 3 GUI vs CLI, and Scene 4
    Utility software) and Part 2 (`#/learn/software-types/<step>`, 5 steps covering Scene 5 Desktop vs Mobile OS & 4 app
    formats, Scene 6 all 5 licences, and Scene 7 the 10-kind application checklist), replacing `#/lab/sw-os` and
    `#/lab/sw-apps` (both kept as redirects) and retiring `src/three/software-boards.ts`.
  - **One-screen fit (Decision 10) & zero analogies:** Every 3D lab, cloud lab, and 2D learn page (`#/cloud/services`,
    `#/cloud/deployment`, `#/lab/io-station`, `#/lab/io-display`, `#/lab/storage-drives`, `#/lab/storage-enterprise`,
    `#/learn/software/<step>`, `#/learn/software-types/<step>`, `#/learn/install/<step>`) must fit `1280 × 720`,
    `1366 × 768` and `1920 × 1080` with zero page scroll and zero `.side` / `.lr-card` scroll, enforced by
    `tools/check.py`. Remaining analogies in `src/content/cloud.ts` (cow, kitchen, meal kit, milk) and `src/ui/labs.ts`
    (desk vs. filing cabinet) are replaced with plain real-world descriptions, guarded by `src/content/content.test.ts`.
- **Decision 24: unified breadcrumbs, explicit verb-led Back buttons, and decluttered top bars — keeping canonical routes.**
  - **Keep existing concise canonical routes** (Decisions 9, 11, 14.5, 21, 22): `#/`, `#/t/<topic>`, `#/d/<device>[/<part>]`,
    `#/compare`, `#/x/<part>`, `#/show/<device>`, `#/j/<journey>/<step>`, `#/n/<scene>`, `#/cloud/<lab>`, `#/lab/<lab>`,
    `#/learn/<page>/<step>`, `#/credits` (plus `#/devices` alias and optional `?from=` return context). No breaking route
    renames.
  - **Every non-home page** displays a visible `Category › Page` breadcrumb and **one explicit verb-led Back button**
    naming its exact parent (`Back to Devices`, `Back to Legion 5`, `Back to Software`, `Back to Cloud`, `Back to Home`,
    or `Back to <Source Lesson>` when arriving via `?from=`). Button text starts with a verb and never uses arrow glyphs
    (`←` / `→`), preserving Decisions 10 and 22.
  - **Declutter top bars:** Remove competing sideways lesson-jumping buttons (`See pixels and scanners`, `See your own,
    rented, or both`, `See it in 2D`, `See the install, step by step`, `See how software runs`) from top bars; keep at
    most one focused utility action (such as `Present` on a device). Move ordered lesson-to-lesson navigation to a compact
    in-category stepper (`Previous` / `Next` within the current topic) in the side panel footer.
  - **Standalone 2D SVG pages** (`public/week1-cloud-services.html`, `public/week1-cloud-deployment.html`,
    `public/laser-cycle.html`) use the same verb-led `Back to <Parent>` links without arrows or stale hashes; the 2D Cloud
    pages stay as clean WebGL-off fallback / secondary view rather than competing top-bar buttons.
