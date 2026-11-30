# Plan: Realistic 3D Lab Scenes & Site-Wide Page Reorganization

- **Branch:** `revise/realistic-3d-labs-and-nav`
- **Status:** `PLAN — READY FOR REVIEW` (2026-11-30)
- **Scope:**
  1. **Part 1 — Realistic, Living 3D Lab Scenarios:** Rebuild all **7** 3D labs (`io-station`, `io-display`, `storage-drives`, `storage-enterprise`, `cloud/services`, `cloud/deployment`, `sw-apps`) inside true **1:1 centimetre rooms** using the project's real **`office-desk.glb`** (`200 × 79 × 95 cm`) and **`school-chair.glb`** (`57 × 101 × 68 cm`), true-to-scale realistic objects, and continuous/interactive motion (no stationary abstract props on bare plates).
  2. **Part 2 — Site-Wide Page Organization, Categorization & Navigation:** Establish one canonical category hierarchy, readable routes (with 100% backwards-compatible aliases), an explicit **`← Back to <Parent>`** button + breadcrumb trail on **every** page, and remove cluttered sideways jump links from top bars.

---

## Part 1: Revising All 7 3D Lab Scenarios

### 1.1 Audit of Current 3D Labs (What Is Broken Today)

Right now, the 3D network rooms (`src/content/scenes.ts` — *Around you*, *A home network*, *A school computer lab*) already look grounded and real (`1 unit = 1 cm`, tiled/wood floors, cutaway walls, real furniture). By contrast, all **7** 3D labs inherit from `CloudBoardBase` (`src/three/cloud-board.ts`) and suffer from four shared flaws:

| Flaw | Concrete Examples Found in Current Code |
|---|---|
| **Bare symbolic plates, no room or furniture** | `io-station`, `io-display`, `storage-drives`, `storage-enterprise`, `sw-apps` scatter keyboards, laptops, phones, scanners, and loose CPU/RAM/SSD chips directly on bare floating plates with **no office desk, no chair, and no room**. |
| **Broken / toy relative sizes** | `cloud-board.ts` shrinks desks to `0.5`–`0.55` scale while putting a `48`-unit laptop on top; puts an entire `datacentre` building (`105`) next to a single `rack` (`64`); `io-display` draws a flatbed scanner (`92 × 114`) **bigger than a whole PC + desk (`66`)**; `storage-enterprise` draws a smart card (`82 × 52`) **bigger than the card reader (`52`)**; `io-station` draws a RAM stick (`32`) half the size of a full PC workstation (`68`). |
| **Stationary / cartoonish props** | Giant Frankenstein power lever (`storage-drives`), giant brass knife-switch + spinning red `X`s (`cloud/deployment`), 4 static museum pedestals (`sw-apps`), frozen monitor screens that don't react to typing, scanning, power cuts, or drive failures. |
| **Floating abstract icons** | Floating purple/green cubes above RAM/SSD (`storage-drives`), giant glowing R/G/B pillars on a floor pedestal (`io-display`), glowing rings on the floor (`sw-apps`). |

### 1.2 Shared Foundation: `LabRoomBase` (`src/three/lab-room.ts`)

Instead of floating plates, all 7 3D labs will build on a shared realistic room engine (`1 unit = 1 cm`) reusing the assets already in `public/models/` (zero new external downloads required):

- **Verified real furniture sizes (`public/models/*.glb`, already CC0 from Poly Haven):**
  - `office-desk.glb` (Metal Office Desk): **`200 cm W × 79 cm H × 95 cm D`** — wide enough for real-size monitor, keyboard, mouse, laptop, printer/scanner, or test mat side by side!
  - `school-chair.glb` (School Chair 01): **`57 cm W × 101 cm H × 68 cm D`** — placed naturally tucked/slightly angled (`~8–12°`) in front of each office desk.
  - Supporting real props already loaded: `side-table.glb` (`55 × 55 × 45 cm`), `plant.glb` (`70 × 63 × 66 cm`), `projector-screen.glb`, `aircon.glb`, plus code-built walls, tiled/wood floors, baseboards, windows, whiteboards, shelves, and wall-mounted `net-cabinet`.
- **Dynamic cutaway walls:** Reuses `JourneyBoard.updateWalls()` so the two walls closest to the camera automatically hide as the user orbits or presses `Rotate view (R)`.
- **Exact tabletop placement helper (`placeOfficeDesk`):** Dynamically measures `topOf(desk)` (`≈ 79 cm`) so every monitor, keyboard, mouse, laptop, printer, scanner, phone, and drive rests **flush on the desktop** with realistic shadows and zero floating/clipping.
- **Camera Focus Presets (`Overview` / `Close-up`):** Rather than inflating tiny real-world parts (like an M.2 SSD `2.2 × 8 cm`, SD card `2.4 × 3.2 cm`, or smart card `8.56 × 5.4 cm`) to giant cartoonish proportions, every object stays **true to real size** on the desk, and the board offers smooth camera focus pills (e.g., `Whole room` · `Zoom to desk` · `Zoom to drives`, instant under `prefers-reduced-motion`).
- **Reusable Living Hardware Components (so nothing is dead/stationary):**
  - **`LiveScreen`:** Dynamic HTML5 Canvas screen textures for monitors, laptops, tablets, phones, and POS terminals that actively redraw when state changes (live typing, scan decode, power cut, RAID degraded alert, offline banner, trial countdown, source code view).
  - **`LivePcTower`:** Glass-windowed ATX desktop tower (`21 × 44 × 43 cm`) with **physically spinning intake/CPU fans** (which accelerate on load and coast down to a stop on Power OFF), visible motherboard/CPU/RAM/M.2 SSD inside, and pulsing activity LEDs.
  - **`DeskPowerStrip`:** Realistic 6-outlet surge protector (`28 × 6 × 4 cm`) on the desk/floor with a clickable illuminated rocker switch (replaces the cartoon lever!).
  - **`WallFibreOnt`:** Wall-mounted fibre box (`18 × 22 × 4.4 cm`) with a yellow SC optical patch cord that physically unplugs/snaps open and turns its LOS LED blinking red when Internet is cut (replaces the giant knife-switch!).
  - **`DeskCables`:** Real curved cables leaving device rear ports, dropping neatly off the back lip of the office desk into the PC tower, wall outlet, or baseboard cable duct.

### 1.3 Detailed Revision Plan for All 7 3D Labs

| # | Lab (`file` / `id`) | Realistic Room & Furniture (`1 unit = 1 cm`) | True-Scale Real Objects | Living / Animated Mechanics (Not Stationary!) |
|---|---|---|---|---|
| **1** | **The 4 steps of computing** (`io-station`, `src/three/io-boards.ts`) | Sunlit **Office / Study Room** (`340 × 260 cm`, wood floor, window, plant, baseboard power outlet). One **`office-desk.glb` + `school-chair.glb`** centered, plus `side-table.glb` beside the desk for the laser printer. | On the office desk (`y = 79`): 24" monitor (`56 × 34 cm`), keyboard (`43 × 14 cm`) + sculpted mouse (`6.4 × 10.5 cm`) on desk mat, compact desktop scanner (`26 × 38 cm`), tablet on stand (`25 × 17 cm`), wireless game controller (`16 × 10 cm`), desktop speaker (`18 cm`). Beside/on desk corner: glass-sided `LivePcTower` (`21 × 44 × 43 cm`). On side table (`y = 55`): laser printer (`44 × 21 × 36 cm`). Real USB/DisplayPort/power cables routed cleanly off the back of the desk. | **Step 1 (Input):** Keycaps physically depress in a typing ripple, mouse subtly glides, scanner lamp sweeps, green signal pulses travel down the USB cable into the PC tower.<br>**Step 2 (Process):** PC tower fans spin faster, internal CPU & RAM LEDs pulse blue/violet inside the glass side window.<br>**Step 3 (Output):** Monitor screen **live-types text & draws a chart**, laser printer **feeds a real printed sheet out onto the catch tray**, speaker cone pulses with subtle sound rings.<br>**Step 4 (Storage):** Data streams to the internal M.2 NVMe SSD (blinking green LED) and monitor shows a `"Saved"` badge.<br>**Both I/O:** Tablet shows touch-ripple feedback; game controller vibrates subtly when inspected. |
| **2** | **Pixels and scanners** (`io-display`, `src/three/io-boards.ts`) | **Office Workstation Room** (`320 × 240 cm`, tiled floor, window, whiteboard, plant). Full **`office-desk.glb` + `school-chair.glb`** holding both stations cleanly at real size. | **Left desk zone:** 27" studio monitor (`61 × 37 cm`) wired to a `LivePcTower` under/beside the desk, plus a sleek articulated **desktop optical magnifier lens** positioned over the screen corner revealing real glowing R·G·B sub-pixel elements (replacing the giant floor pillars!).<br>**Right desk zone:** Real-size desktop flatbed optical scanner (`30 × 44 × 7 cm` with propped lid showing glass + moving lamp carriage) and a desktop barcode/QR stand beside it. | **Resolution switch (`4×4 → 480p → 1080p → 4K`):** Monitor screen switches live pixel density AND the magnifier lens zooms/updates its glowing R·G·B sub-pixel triad.<br>**Reader switch (`OMR / OCR / MICR / QR`):** Real paper sheet (exam bubble sheet, book page, bank cheque, QR card) **physically slides onto the glass bed**, the glowing optical carriage sweeps smoothly across the document, pulses run down the USB cable to the PC, and the **PC monitor updates live** showing the decoded output (exam score, extracted text, routing digits, or QR link).<br>**Camera presets:** `Whole desk` · `Zoom: Monitor & RGB` · `Zoom: Scanner`. |
| **3** | **RAM, hard disks and SSDs** (`storage-drives`, `src/three/storage-boards.ts`) | **IT Technician's Workbench Room** (`340 × 250 cm`, tiled floor, wall storage shelf with drive boxes, wall power outlet). Full **`office-desk.glb` + `school-chair.glb`**. | **Left half of desk:** Working PC workstation (`24"` `LiveScreen` monitor + keyboard/mouse + glass-side `LivePcTower` with clearly visible glowing DDR4 DIMM sticks & M.2 SSD inside) plugged into a real **`DeskPowerStrip`** on the desk corner.<br>**Right half of desk:** Blue ESD anti-static repair mat (`60 × 45 cm`) holding a **true-scale cutaway 3.5" HDD** (`10.2 × 14.7 × 2.6 cm`), an **open 2.5" SATA SSD** (`7.0 × 10.0 × 0.7 cm`), and an **M.2 2280 NVMe stick** (`2.2 × 8.0 cm`) wired into a real USB/SATA test dock (no cartoon lever, no floating blocks!). | **Power ON / OFF (`P`):** Clicking `DeskPowerStrip` physically toggles the rocker switch! Monitor snaps black, PC fans coast to a halt, RAM LEDs go dark (**unsaved draft disappears!**), HDD platter spins down and **actuator arm smoothly swings onto its parking ramp**. Restoring power reboots the monitor showing saved SSD files still intact while the unsaved RAM draft is gone!<br>**Seek & Read (`S`):** HDD actuator arm mechanically seeks back and forth across the spinning tracks while SSD NAND chips flash instantly and complete a live file-load progress bar on the monitor much faster!<br>**Camera presets:** `Whole desk` · `Zoom: Drive mat (HDD vs SSD)`. |
| **4** | **Keeping company files safe** (`storage-enterprise`, `src/three/storage-boards.ts`) | Dedicated **real-scale rooms** per mode (no bare single plate!). | **1. RAID:** Small office IT corner — **`office-desk.glb` + `school-chair.glb`** with admin PC monitor + real **4-bay desktop RAID/NAS tower** (`22 × 18 × 24 cm`) on the desk right corner.<br>**2. DAS & NAS:** Two-desk office room — two **`office-desk.glb` + `school-chair.glb`** setups + wall `net-cabinet`. External **DAS drive** (`14 × 18 × 22 cm`) wired directly to PC 1 on Desk 1; shared **NAS** beside the wall switch serving both desks + laptop + phone over floor-duct Cat6 & Wi-Fi.<br>**3. SAN:** Raised-floor **Data Centre Aisle** (`200 cm` tall server & storage racks + yellow Fibre Channel SAN switch + overhead fibre trays).<br>**4. Tape & Optical:** Archive Office — **`office-desk.glb` + `school-chair.glb`** with PC having a **motorized sliding DVD/Blu-ray tray** beside a compact **LTO Tape Drive** with clear inspection window.<br>**5. Portable & Cards:** **Office Desk Close-up** (`office-desk.glb` + `school-chair.glb` + laptop) at true real cm sizes: 2.5" external HDD (`8 × 11.5 cm`), USB drive (`2 × 6 cm`), SD card (`2.4 × 3.2 cm`), ISO ID-1 magstripe & gold-chip smart cards (`8.56 × 5.4 cm`), and a real counter POS Smart Card terminal (`9 × 18 cm`). | **RAID (`F`):** Failing Drive #2 physically unlatches & pops Bay #2 tray out, turns Bay #2 LED blinking red, switches admin monitor to `DEGRADED — Mirror OK (0 files lost)`, while mirrored traffic stays online.<br>**DAS/NAS:** Simultaneous live traffic streams differentiate direct USB/Thunderbolt DAS path vs. shared LAN NAS traffic.<br>**SAN:** Spinning rack fans, blinking FC port LEDs, high-speed yellow optical pulses.<br>**Tape & Optical:** Motorized optical tray glides, disc spins, red laser sled tracks radially; LTO tape reels wind sequentially past the head.<br>**Portable & Cards:** Smart card **physically slides into the POS chip slot**, lighting up the terminal LCD (`Chip Verified`); USB drive blinks transfer LED beside laptop! |
| **5** | **Who looks after what** (`cloud/services`, `src/three/cloud-board.ts`) | **Two-Room Architectural Cutaway at Consistent 1:1 Scale** (`Your Office` beside `Provider's Data Centre Hall`, separated by a real partition & fibre wall conduit — removes the out-of-scale miniature building!). | **Left Room (Your Office):** Full **`office-desk.glb` + `school-chair.glb`**, real Legion laptop (`36 cm`) with `LiveScreen`, office router on wall shelf, potted plant, plus a back-wall **office server closet** (active in On-Premises, empty/idle in SaaS).<br>**Right Room (Data Centre Hall):** Matching 1:1 tiled raised-floor interior with real `200 cm` server/storage racks and a central **42U 7-tier interactive rack** whose real 2U/4U chassis modules ride telescopic rails behind a **sliding tinted-glass provider security door**. | **Switch On-Premises / IaaS / PaaS / SaaS (`1`–`4`):** The glass provider security door slides smoothly to enclose provider-managed tiers, user-managed server drawers glide forward on telescopic rails, rack cooling fans & LEDs run continuously, and the **office laptop screen updates live** (showing server hardware console → VM OS terminal → app deploy dashboard → browser SaaS app). Clicking any chassis highlights it cleanly without floating wireframe clutter. |
| **6** | **Your own, rented, or both** (`cloud/deployment`, `src/three/cloud-board.ts`) | **Small Business Office + Locked Glass Server Closet + Cloud Data Centre Hall** (1:1 human-room scale, cutaway walls). | **Front-left (Office):** Full **`office-desk.glb` + `school-chair.glb`**, Mina's laptop (`LiveScreen` POS + cloud dashboard), smartphone on desk stand, router + **`WallFibreOnt`** mounted on wall.<br>**Back-left (Private Closet):** Glass-walled closet with company's private server rack, storage unit, and patch panel.<br>**Right (Public Cloud Hall):** 1:1 server hall racks connected via yellow street fibre. | **Cut Internet (`I`):** Yellow SC fibre plug at the wall ONT **physically disconnects**, ONT LOS LED blinks red, cloud link stops, and laptop's Public storefront panel shows `Offline` — while local Private LAN keeps billing cleanly in Hybrid/Private modes.<br>**Break Laptop (`B`):** Laptop lid partially closes, screen flickers dark (`Hardware fault`), keyboard LEDs extinguish — while the **smartphone on the desk wakes up with an active cloud-sync screen** rescuing invoices over mobile/Wi-Fi! |
| **7** | **Apps, platforms and licences** (`sw-apps`, `src/three/software-boards.ts`) | **Modern Office & Study Workspace** (`360 × 250 cm`, wood floor, window, shelf, plant) with **`office-desk.glb` + `school-chair.glb`** (removes all bare-floor devices & abstract museum pedestals!). | **Mode 1 (Desktop vs. Mobile OS):** Full office desk + chair with Desktop PC (24" monitor + keyboard/mouse) and Laptop on left/center, Smartphone & Tablet on angled desk stands on right — all at real cm scale!<br>**Mode 2 (App Formats):** Same office desk showing Desktop PC (local SSD app), Laptop (Web App via desk router → adjacent Data Centre server bay), and Smartphone (App Store mobile app) — plus a live **`Cut Wi-Fi`** switch.<br>**Mode 3 (Software Licences):** Four real software displays/workstations or realistic desk setup (retail box + license key card, trial timer monitor, free download monitor, open-source code monitor) — **zero abstract glowing cubes or padlocks!** | **Mode 1:** Desktop monitors show live multi-window cursor movement; phone/tablet show touch ripples & portrait apps.<br>**Mode 2:** Clicking **`Cut Wi-Fi`** pauses the Laptop's Web App (`Offline`) while the Desktop PC's local SSD app keeps editing smoothly.<br>**Mode 3:** Interactive **`Fast-Forward 30 Days`** button locks the Shareware monitor (`Trial Expired — Buy Key`) while Freeware & Open Source keep running; **`Inspect Source Code`** opens real code lines on the Open Source screen while showing `Closed Source` on Commercial/Shareware/Freeware. *(Also fixes factual bug in `src/content/labs.ts`: moves `VLC` from Freeware to Open Source.)* |

---

## Part 2: Reorganizing Pages, Categories, Routes & Back Navigation

### 2.1 Audit of Current Navigation Problems

Reading every UI file (`src/router.ts`, `src/ui/common.ts`, `src/ui/shelf.ts`, `src/ui/viewer.ts`, `src/ui/pages.ts`, `src/ui/journey.ts`, `src/ui/scene.ts`, `src/ui/cloud.ts`, `src/ui/labs.ts`, `src/ui/learn-software.ts`, `src/ui/learn-install.ts`, and `public/*.html`) revealed **five concrete UX issues**:

1. **Missing Back buttons on 6+ pages:**
   - Top-level **Device Viewer** (`#/d/iphone`) has NO back button to Devices/Home.
   - **Compare Two Phones** (`#/compare`) has NO back button at all.
   - **Part Close-up** (`#/x/pc-ram`) has NO top-bar back button (its sidebar button hardcodes `DEVICES.find(...)`, returning you to the wrong device if you came from Compare or Legion!).
   - **`#/learn/software`** (`learn-software.ts`) and **`#/learn/install`** (`learn-install.ts`) have **ZERO `Back to Software` button** — only sideways links between each other!
   - **Credits** (`#/credits`) has NO back button.
2. **Too many competing sideways links in top bars ("click to many relevant pages"):**
   - Cloud labs (`src/ui/cloud.ts`) cram **4** links into the top bar (`See your own, rented, or both` + `▶ Story Film` + `See it in 2D` + `Back to Cloud`) alongside the `Topics` dropdown.
   - Every 3D lab (`io-station`, `io-display`, `storage-drives`, `storage-enterprise`, `sw-apps`) puts a sideways jump (`See ...`) beside `Back to ...`, and standalone HTML files (`ict-story-ep1.html`, `week1-cloud-*.html`, `laser-cycle.html`) jump completely out of the SPA shell with inconsistent headers and a broken legacy link (`./#/cloud-tab` → `"← Back to Labs"`).
   - Journey steps link directly into 3D Devices (`See the CPU in the Desktop PC`), stranding the user with no way back to the Journey step they were reading.
3. **Six unrelated route prefixes with no hierarchy:**
   - `#/d/...`, `#/compare`, `#/x/...`, `#/show/...`, `#/j/...`, `#/n/...`, `#/cloud/...`, `#/lab/...`, `#/learn/...`, `#/t/...`, plus 4 standalone `.html` files — the URL gives no clue which category a page belongs to.
4. **Uncategorized / orphaned content:**
   - `"Watch the story film"` (`ict-story-ep1.html`, which is a **Cloud** story) sits in the global Home top bar instead of inside the **Cloud** topic.
   - Devices on Home aren't given a clean category hub (`#/devices`), and lessons inside topics mix formats without clear sequence numbers.
5. **No visible Breadcrumb / Location Trail:**
   - Once you click 2–3 levels deep, nothing in the header clearly says `Home › Software › Install an operating system` or `Home › Devices › Legion 5 › System board`.

### 2.2 Clean Categorized Hierarchy (Every Page Belongs to ONE Home)

```text
Home  (#/)
├── Devices  (#/devices)
│   ├── Phones:       iPhone 13 Pro · Samsung Galaxy S23 · Compare two phones
│   ├── Computers:    IdeaPad 3 · Legion 5 (depth 2) · Desktop PC (depth 2)
│   ├── Peripherals:  Wi-Fi Router · Inkjet Printer · Laser Printer (+ Print cycle)
│   └── Sub-views:    Assembly (?in=<asm>) · Part close-up · Present mode
│
├── Input & Output  (#/topics/input-output)
│   ├── 1. Press a key                 [Journey]
│   ├── 2. The 4 steps of computing    [3D Lab · io-station]
│   ├── 3. Pixels and scanners         [3D Lab · io-display]
│   ├── 4. Pay with a QR code          [Journey]
│   └── 5. Borrow a library book       [Journey]
│
├── Memory & Storage  (#/topics/storage)
│   ├── 1. RAM, hard disks & SSDs      [3D Lab · storage-drives]
│   ├── 2. Save a photo to the cloud   [Journey]
│   └── 3. Keeping company files safe  [3D Lab · storage-enterprise]
│
├── Software  (#/topics/software)
│   ├── 1. How software runs           [Step by step · 2D]
│   ├── 2. Install an operating system [Step by step · 2D]
│   └── 3. Apps, platforms & licences  [3D Lab · sw-apps]
│
├── Networks  (#/topics/networks)
│   ├── Maps:     Around you (PAN) · Home LAN · School Lab · Two Campuses (WAN) · The Internet
│   └── Journeys: Open a website · A packet's trip · Tap to pay (NFC)
│
├── Under the Sea  (#/topics/undersea)
│   ├── 1. Under the sea               [Network map]
│   ├── 2. Across the ocean            [Journey]
│   └── 3. Repairing a cable           [Journey]
│
├── Cloud  (#/topics/cloud)
│   ├── 1. Who looks after what        [3D Lab · services]
│   ├── 2. Your own, rented, or both   [3D Lab · deployment]
│   └── 3. Cloud in daily life         [Story film · ict-story-ep1.html]
│       (2D SVG views week1-cloud-*.html kept cleanly as WebGL-off fallback & subtle 2D switch inside each Cloud lab, not top-bar clutter)
│
└── Credits  (#/credits)
```

### 2.3 Unified Navigation & Route Rules

1. **Canonical Hierarchical Routes (100% Backwards-Compatible):**
   - `#/` → Home
   - `#/devices` → Home focused on Devices (or dedicated Devices section)
   - `#/devices/<device>[/<part>][?in=<assembly>&photo]` *(legacy `#/d/...` still parses!)*
   - `#/devices/compare[/<part>]` *(legacy `#/compare` still parses!)*
   - `#/devices/<device>/closeup/<part>` *(carries the exact source device; legacy `#/x/<part>` still parses!)*
   - `#/devices/<device>/present[/<part>]` *(legacy `#/show/...` still parses!)*
   - `#/topics/<topic>` *(legacy `#/t/<topic>`, `#/networks`, `#/journeys`, `#/cloud-tab`, `#/undersea` still parse!)*
   - `#/topics/<topic>/<slug>[/<step>]` for every Journey, Network Map, 3D Lab, and 2D Step-by-Step page *(all legacy `#/j/...`, `#/n/...`, `#/lab/...`, `#/cloud/...`, `#/learn/...` hashes continue working seamlessly!)*
   - `#/credits` → Credits & Licences

2. **Consistent Header Architecture on EVERY Non-Home Page (`src/ui/common.ts`):**
   ```text
   [Mark · Gadget Anatomy]  [← Back to <Exact Parent>]  |  Category › Page Title    ...    [At most 1 page action] [Topics ▾] [Theme]
   ```
   - **Rule 1 — Guaranteed Explicit Back Button:** Every single sub-page (including Devices, Compare, Close-up, Journeys, Network Maps, 3D Labs, Software 2D, Install 2D, Credits, and standalone HTML pages) displays a crisp **`← <Parent Name>`** button in the exact same left-hand position, naming *exactly* where it goes (`← Devices`, `← Legion 5`, `← Software`, `← Cloud`, `← Memory & Storage`, `← Home`).
   - **Rule 2 — Visible Breadcrumb Trail:** Compact `Category › Current Page` (or `Devices › Legion 5 › System board`) sits right above/beside the page title so students never wonder where they are.
   - **Rule 3 — Context-Aware Return (`?from=`):** When a learner follows a deep-link inside a lesson (e.g., clicking *"See the CPU in the Desktop PC"* from *Press a key · Step 2*, or *"Look closer"* from *Compare phones*), the destination URL carries `?from=...` and the Back button automatically reads **`← Back to Press a key (Step 2)`** or **`← Back to Compare phones`**!
   - **Rule 4 — Declutter Top Bar Actions:** Remove all sideways lesson-jumping buttons from the top bar (`See pixels and scanners`, `See your own, rented, or both`, `▶ Story Film`, `See it in 2D`, `See the install, step by step`, `See how software runs`). Keep **at most 1 true utility action** in the top bar (e.g., `Present` on Device viewer; `Compare phones` on Home Devices header).
   - **Rule 5 — Ordered In-Category Progression:** Inside the right-hand panel footer of topic lessons (just above `NOTE`), provide a compact, predictable **in-category stepper** (e.g., `Lesson 1 of 3 in Software  ·  Next: Install an operating system →`) so learners can move cleanly through a category in sequence without random jumping.
   - **Rule 6 — Clean Up Standalone HTML Pages:**
     - Move `ict-story-ep1.html` out of the Home top bar and place it as Card #3 inside the **Cloud** topic. Fix its header link from stale `./#/cloud-tab` (`← Back to Labs`) to `./#/topics/cloud` (`← Back to Cloud`).
     - Update `week1-cloud-services.html`, `week1-cloud-deployment.html`, and `laser-cycle.html` headers to match the same explicit `← Back to <Parent>` pattern.

---

## Part 3: Staged Implementation Roadmap (After Plan Approval)

Each phase will be type-checked (`tsc`), unit-tested (`vitest`), built (`vite build`), and browser-verified (`python -I tools/check.py` + real visual screenshot inspection at desktop `1280×720` and mobile `390px` in both light and dark themes).

| Phase | Deliverable | Key Files |
|---|---|---|
| **Phase 1 — IA, Routing & Universal Navigation** | Single catalog registry, canonical routes + legacy aliases, universal `topBar` with explicit `← Back to <Parent>` + breadcrumb + `?from=` context return, remove top-bar sideways clutter, ordered in-category `Prev/Next` footer, fix standalone HTML back links, update `content.test.ts` & `tools/check.py`. | `src/content/topics.ts`, `src/router.ts`, `src/ui/common.ts`, `src/ui/shelf.ts`, `src/ui/viewer.ts`, `src/ui/pages.ts`, `src/ui/journey.ts`, `src/ui/scene.ts`, `src/ui/cloud.ts`, `src/ui/labs.ts`, `src/ui/learn-software.ts`, `src/ui/learn-install.ts`, `public/*.html` |
| **Phase 2 — Shared `LabRoomBase` Engine** | Reusable `1 unit = 1 cm` room engine with cutaway walls, `office-desk.glb` + `school-chair.glb` workstation builder, camera focus presets, `LiveScreen`, `LivePcTower`, `DeskPowerStrip`, `WallFibreOnt`, and `DeskCables`. | `src/three/lab-room.ts`, `src/three/props.ts` |
| **Phase 3 — Realistic I/O & Storage 3D Labs** | Rebuild `io-station`, `io-display`, `storage-drives`, and `storage-enterprise` on `LabRoomBase` with true-scale furniture, animated hardware, and camera presets; visually inspect every mode. | `src/three/io-boards.ts`, `src/three/storage-boards.ts`, `src/ui/labs.ts`, `src/content/labs.ts` |
| **Phase 4 — Realistic Cloud & Software 3D Labs** | Rebuild `cloud/services`, `cloud/deployment`, and `sw-apps` on `LabRoomBase` (two-room 1:1 scale cutaways, realistic office desk & chair, live fault/licence animations; fix VLC Open Source entry); full regression check via `tools/check.py` and `SPEC.md` update. | `src/three/cloud-board.ts`, `src/three/software-boards.ts`, `src/ui/cloud.ts`, `src/ui/labs.ts`, `SPEC.md` |

---

## Decisions to Confirm Before Implementation

1. **Implementation order:** Start with **Phase 1 (Page Organization, Routes & Back Navigation)** first so every page has a clean home, then build **Phase 2–4 (Realistic 3D Lab Rooms)** — or build one showcase 3D lab (`io-station` or `storage-drives`) right away to approve the office-desk room look first?
2. **Scope of `sw-apps` (`Apps, platforms and licences`):** Keep it as a realistic 3D office-desk lab (as planned in Phase 4 above) so all 7 3D labs share the realistic office-desk room look, or keep only Modes 1–2 in 3D and move Licences to 2D `#/learn/software` later?
3. **Standalone HTML pages (`ict-story-ep1.html`, `week1-cloud-*.html`, `laser-cycle.html`):** Confirm placing `ict-story-ep1.html` inside the **Cloud** category (removing it from the Home top bar) and demoting the 2D Cloud SVG pages to clean WebGL-fallback / subtle secondary links rather than primary top-bar buttons?
4. **Git hygiene on `revise/realistic-3d-labs-and-nav`:** Notice `main` currently has uncommitted working-tree changes from earlier sessions (depth-2 PC, 2D software/install pages, topic tabs). Before Phase 1 edits begin, would you like a clean baseline commit of those existing changes first, or keep working directly on top of them on this branch?
