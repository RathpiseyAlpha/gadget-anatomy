# Plan: Realistic 3D Lab Scenes & Site-Wide Page Reorganization

- **Branch:** `revise/realistic-3d-labs-and-nav`
- **SPEC reference:** `SPEC.md` Section 16 (Decisions 23 & 24), reconciled with Decisions 10, 20, 21, and 22.
- **Status:** `COMPLETE — VERIFIED` (2026-12-01)
- **Scope:**
  1. **Part 1 — Realistic, Living 3D Lab Scenarios (Decision 23):** Rebuilt all **6** active 3D labs (`io-station`, `io-display`, `storage-drives`, `storage-enterprise`, `cloud/services`, `cloud/deployment`) inside true **1:1 centimetre rooms** using the project's real **`office-desk.glb`** (`200 × 79 × 95 cm`) and **`school-chair.glb`** (`57 × 101 × 68 cm`), true-to-scale realistic objects, continuous/interactive motion, **zero analogies**, and **one-screen no-scroll fit** from `1280 × 720` up. (`#/lab/sw-apps` was superseded by 2D Scenes 5–7 at `#/learn/software-types/<step>` under Decision 21, keeping `#/lab/sw-apps` as a redirect.)
  2. **Part 2 — Site-Wide Page Organization, Categorization & Navigation (Decision 24):** Kept existing concise canonical routes (`#/t/<topic>`, `#/d/...`, `#/j/...`, `#/n/...`, `#/cloud/...`, `#/lab/...`, `#/learn/...`, `#/compare`, `#/x/...`, `#/show/...`, `#/credits`) plus `#/devices` alias and `?from=` return context; added a visible **`Category › Page`** breadcrumb and one explicit verb-led **`Back to <Exact Parent>`** button (no arrow glyphs, preserving Decisions 10 & 22) to **every** non-home page; decluttered top bars; added an ordered in-category stepper.

---

## Spec Conflict Resolutions (Recorded in `SPEC.md` Section 16)

1. **`#/lab/sw-apps` vs. Decision 21:** Decision 21 still governs software screens, dialogs and licences (2D Scenes 3–7 in `#/learn/software` remain the long-term target). Until Scenes 5–7 are built in 2D, `#/lab/sw-apps` is upgraded right now as an interim realistic 3D office-desk lab (no bare-floor devices, no museum pedestals, VLC moved from Freeware to Open Source).
2. **Verb-led buttons without arrows (Decisions 10 & 22):** All Back and stepper buttons start with a verb and use **no literal `←` or `→` arrow characters** in button text (`Back to Devices`, `Back to Software`, `Back to Cloud`, `Back to Home`, `Previous lesson`, `Next lesson`). Any directional icon uses `aria-hidden="true"` SVG so `textContent` stays clean and passes `tools/check.py` (`startsWith('Back to')`).
3. **Keep canonical short routes (Decisions 9, 21, 22):** Rather than renaming all hashes to `#/topics/...`, keep the existing short canonical routes (`#/t/<topic>`, `#/d/...`, `#/j/...`, `#/n/...`, `#/cloud/...`, `#/lab/...`, `#/learn/...`, `#/compare`, `#/x/...`, `#/show/...`, `#/credits`) and add `#/devices` (alias for home Devices section) + `?from=` query parameter for context-aware back navigation.
4. **One-screen fit for all 7 3D labs (Decision 10):** Compact all seven 3D lab and cloud lab sidebars so **no page and no `.side` panel scrolls at `1280 × 720`, `1366 × 768`, or `1920 × 1080`**, and add all seven routes to `tools/check.py`'s `FIT` check.
5. **Zero analogies anywhere (Principle 3 & Decision 23):** Remove the remaining analogies in `src/content/cloud.ts` (cow, kitchen, meal kit, milk) and `src/ui/labs.ts` (Desk vs. Filing Cabinet), drop leftover story-film references (`ict-story-ep1.html` already removed), and extend `src/content/content.test.ts` to guard `cloud.ts` and `labs.ts`.

---

## Part 1: Revising All 7 3D Lab Scenarios (Decision 23)

### 1.1 Shared Foundation: `LabRoomBase` (`src/three/lab-room.ts`)

All 7 3D labs share a realistic `1 unit = 1 cm` room engine reusing the Poly Haven CC0 GLBs already cached in `public/models/`:

- **Measured furniture sizes (`public/models/*.glb`):**
  - `office-desk.glb` (Metal Office Desk): **`200 cm W × 79 cm H × 95 cm D`**
  - `school-chair.glb` (School Chair 01): **`57 cm W × 101 cm H × 68 cm D`**
  - Supporting CC0 models: `side-table.glb` (`55 × 55 × 45 cm`), `plant.glb` (`70 × 63 × 66 cm`), `aircon.glb`, plus tiled/wood floors, baseboards, cutaway walls (`updateWalls()`), windows, whiteboards, shelves, and wall-mounted `net-cabinet`.
- **Exact tabletop placement (`placeOfficeDesk`):** Measures `topOf(desk)` (`≈ 79 cm`) so every monitor, keyboard, mouse, laptop, scanner, printer, phone, and drive mat sits **flush** with zero floating or clipping.
- **Camera Focus Presets (`Whole room` / `Zoom to desk` / `Zoom to drives`):** Tiny real-world objects (M.2 SSD `2.2 × 8 cm`, SD card `2.4 × 3.2 cm`, smart card `8.56 × 5.4 cm`, optical magnifier) remain **true to proportion** in the room while smooth camera presets (instant under `prefers-reduced-motion`) let students inspect them clearly.
- **Reusable Living Hardware Components:**
  - `LiveScreen`: Canvas-backed monitor, laptop, tablet, phone, and POS terminal displays that actively redraw on every state change.
  - `LivePcTower`: Glass-windowed ATX tower (`21 × 44 × 43 cm`) with **physically spinning intake/CPU fans** (accelerate under load, coast down on power cut) and visible internal CPU, RAM, and SSD LEDs.
  - `DeskPowerStrip`: Realistic 6-outlet surge bar with a clickable physical rocker switch and LED (replaces the cartoon lever).
  - `WallFibreOnt`: Wall-mounted fibre box (`18 × 22 × 4.4 cm`) with a yellow SC fibre plug that physically unplugs and flashes a red LOS LED on Internet cut (replaces the knife-switch).
  - `DeskCables`: Real curved cables leaving device rear ports and routing neatly off the back edge of the desk to the PC tower, wall outlet, or baseboard duct.

### 1.2 Detailed Revision for All 7 3D Labs

| # | Lab (`route` / `file`) | Realistic Room & Furniture (`1 unit = 1 cm`) | True-Scale Real Objects | Living / Animated Mechanics |
|---|---|---|---|---|
| **1** | **The 4 steps of computing** (`#/lab/io-station`, `src/three/io-boards.ts`) | Sunlit **Office Room** (`340 × 260 cm`, wood floor, window, plant). Centered **`office-desk.glb` + `school-chair.glb`** (`200 × 79 × 95 cm`), plus `side-table.glb` (`55 × 55 × 45 cm`) beside the desk for the laser printer. | On desk (`y = 79`): 24" `LiveScreen` monitor (`56 × 34 cm`), keyboard (`43 × 14 cm`) + mouse (`6.4 × 10.5 cm`) on desk mat, compact desktop scanner (`26 × 38 cm`), tablet on stand (`25 × 17 cm`), game controller (`16 × 10 cm`), speaker (`18 cm`). Desk/floor corner: glass-sided `LivePcTower`. Side table (`y = 55`): laser printer (`44 × 21 × 36 cm`). Real routed cables. | **Input:** Keycaps depress in a typing ripple, mouse glides subtly, scanner lamp sweeps, green pulses travel down the USB cable.<br>**Process:** PC tower fans spin faster, internal CPU & RAM LEDs pulse.<br>**Output:** Monitor live-draws text & chart, laser printer feeds a printed page out onto the catch tray, speaker pulses sound rings.<br>**Storage:** Data streams into the internal M.2 SSD (blinking LED); monitor displays `"Saved"`.<br>**Both I/O:** Tablet shows touch ripples; game controller subtly vibrates. |
| **2** | **Pixels and scanners** (`#/lab/io-display`, `src/three/io-boards.ts`) | **Office Workstation Room** (`320 × 240 cm`, tiled floor, window, whiteboard, plant). Full **`office-desk.glb` + `school-chair.glb`**. | **Left desk zone:** 27" `LiveScreen` monitor (`61 × 37 cm`) + `LivePcTower` beside desk + articulated **desktop optical magnifier lens** showing glowing R·G·B sub-pixels beside the screen corner (replaces floor pillars).<br>**Right desk zone:** Realistic desktop flatbed scanner (`30 × 44 × 7 cm`, propped lid + glass + optical carriage) & desktop QR stand. | **Resolution (`4×4 → 480p → 1080p → 4K`):** Monitor redraws live pixel grid AND magnifier updates its R·G·B sub-pixel triad.<br>**Readers (`OMR / OCR / MICR / QR`):** Real sheet physically slides onto the scanner glass, optical carriage sweeps smoothly across it, pulses run down the USB cable, and the **PC monitor displays the live decoded result**.<br>**Camera presets:** `Whole desk` · `Zoom to pixels` · `Zoom to scanner`. |
| **3** | **RAM, hard disks and SSDs** (`#/lab/storage-drives`, `src/three/storage-boards.ts`) | **IT Workbench Room** (`340 × 250 cm`, tiled floor, wall shelf, window). Full **`office-desk.glb` + `school-chair.glb`**. | **Left desk zone:** Working PC workstation (`24"` `LiveScreen` monitor showing an open unsaved draft + saved folder, keyboard/mouse, glass-sided `LivePcTower` with glowing RAM DIMMs & M.2 SSD) plugged into a real **`DeskPowerStrip`**.<br>**Right desk zone:** Blue ESD anti-static mat (`64 × 44 cm`) holding a **true-scale cutaway 3.5" HDD** (`10.2 × 14.7 × 2.6 cm`), **open 2.5" SATA SSD** (`7.0 × 10.0 × 0.7 cm`), and **M.2 2280 NVMe SSD** (`2.2 × 8.0 cm`) connected to a SATA/USB test dock. | **Switch Power OFF (`P`):** Rocker switch flips, monitor goes dark, PC fans spin down, RAM loses unsaved data, HDD platter coasts to a stop and **actuator arm parks smoothly**. Restoring power brings back saved SSD files while the unsaved RAM draft is gone.<br>**Seek & Read (`S`):** HDD arm mechanically hunts tracks while SSD NAND chips flash instantly and finish the live read bar first.<br>**Camera presets:** `Whole desk` · `Zoom to drive mat`. |
| **4** | **Keeping company files safe** (`#/lab/storage-enterprise`, `src/three/storage-boards.ts`) | Dedicated **1:1 cm realistic room** per architecture mode. | **RAID:** Office corner with **`office-desk.glb` + `school-chair.glb`**, admin `LiveScreen` PC, and desktop **4-bay RAID enclosure** on the desk.<br>**DAS & NAS:** Two-desk office (`2 × office-desk + school-chair`) + wall `net-cabinet`, direct USB/Thunderbolt **DAS** on Desk 1 vs. shared **NAS** on LAN.<br>**SAN:** Raised-floor **Data Centre Aisle** (`200 cm` tall server & storage racks + Fibre Channel switch + overhead yellow fibre tray).<br>**Tape & Optical:** Archive office (`office-desk + school-chair`) with motorized PC **optical disc tray** beside a windowed **LTO tape drive**.<br>**Portable & Cards:** **Office Desk** (`office-desk + school-chair` + laptop) at real cm sizes: 2.5" external HDD (`8 × 11.5 cm`), USB flash (`2 × 6 cm`), SD card (`2.4 × 3.2 cm`), ISO ID-1 magstripe & smart cards (`8.56 × 5.4 cm`), and counter POS terminal. | **RAID (`F`):** Bay #2 latch pops open, tray slides out, bay LED blinks red, monitor shows `DEGRADED — Mirrored copy online`.<br>**DAS & NAS:** Distinct direct cable traffic vs. shared router/NAS traffic.<br>**SAN:** Spinning rack fans, blinking FC LEDs, high-speed yellow fibre pulses.<br>**Tape & Optical:** Motorized optical tray glides, disc spins with tracking red laser sled; tape reels wind sequentially.<br>**Portable & Cards:** Smart card dips into POS chip reader and lights up the LCD; USB transfer LED blinks.<br>**Camera presets** on Portable & Cards (`Whole desk` / `Zoom to cards`). |
| **5** | **Who looks after what** (`#/cloud/services`, `src/three/cloud-board.ts`) | **Two-Room Architectural Cutaway at Consistent 1:1 Scale** (`Your Office` beside `Provider's Data Centre Hall`). | **Left Room:** **`office-desk.glb` + `school-chair.glb`**, Legion laptop (`36 cm`) with `LiveScreen`, wall router, plant, plus local office server closet (active in On-Premises).<br>**Right Room:** Matching 1:1 raised-floor data centre hall with `200 cm` compute/storage racks and central **42U 7-tier interactive rack** whose chassis modules slide on telescopic rails behind a **sliding tinted-glass provider door**. | **On-Premises / IaaS / PaaS / SaaS (`1`–`4`):** Provider glass security door slides smoothly over provider-managed tiers, user-managed drawers glide out, rack fans & LEDs stay active, and the **office laptop `LiveScreen` updates live** for each tier. All cow/kitchen/meal-kit/milk analogies removed from `src/content/cloud.ts`. |
| **6** | **Your own, rented, or both** (`#/cloud/deployment`, `src/three/cloud-board.ts`) | **Small Business Office + Glass-Walled Private Server Closet + Public Cloud Data Centre Hall** (1:1 cm human scale). | **Front-Left:** **`office-desk.glb` + `school-chair.glb`**, laptop (`LiveScreen` shop billing + web status), smartphone on desk stand, router + **`WallFibreOnt`**.<br>**Back-Left:** Glass-walled private server room with dedicated rack & storage.<br>**Right:** Matching 1:1 public cloud hall racks joined by yellow street fibre. | **Cut Internet (`I`):** Yellow SC fibre plug at `WallFibreOnt` physically unplugs, ONT LOS LED blinks red, cloud fibre stops, laptop web storefront shows `Offline` while local private LAN keeps billing.<br>**Break Laptop (`B`):** Laptop lid partially tilts shut with dark error screen while the **smartphone on the desk wakes up** syncing cloud records over mobile/Wi-Fi. |
| **7** | **Apps, platforms and licences** *(interim 3D under Decision 23 until 2D Scenes 5–7)* (`#/lab/sw-apps`, `src/three/software-boards.ts`) | **Office & Study Workspace** (`360 × 250 cm`, wood floor, window, shelf, plant) with **`office-desk.glb` + `school-chair.glb`**. | **OS Types:** Desktop PC + Laptop + Tablet + Smartphone arranged naturally on the office desk at true cm sizes.<br>**App Formats:** Desktop PC (local SSD app) + Laptop (Web App via router to adjacent server rack) + Smartphone (App Store) + **`Cut Wi-Fi`** switch.<br>**Licences:** Real desktop monitors / packaged media on the desk (no museum pedestals, no floating padlocks/cubes) with **`Jump 30 days`** and **`Show source code`** controls. | Live multi-window desktop vs. touch ripple screens; **`Cut Wi-Fi`** pauses Web App while local Desktop App keeps running; **`Jump 30 days`** locks Shareware while Freeware/Open Source continue; **`Show source code`** reveals code on Open Source only. Fixes VLC → Open Source in `src/content/labs.ts`. |

---

## Part 2: Unified Categorization, Breadcrumbs & Back Navigation (Decision 24)

### 2.1 Canonical Routes (Preserved — Zero Breaking Changes)

| Category | Canonical Route(s) | Parent Back Target |
|---|---|---|
| Home | `#/` (and `#/devices` focuses Devices) | — |
| Devices | `#/d/<device>[/<part>][?in=<asm>&photo]` | Top-level: `Back to Devices` (`#/devices`) · Assembly: `Back to the <parent>` |
| Compare phones | `#/compare[/<part>]` | `Back to Devices` (`#/devices`) |
| Part close-up | `#/x/<part>[?from=<device>]` | `Back to the <device>` (remembers exact `?from=` source device!) |
| Projector | `#/show/<device>[/<part>]` | `Stop presenting` (`#/d/<device>/<part>`) |
| Topic tabs | `#/t/<topic>` *(aliases: `#/networks`, `#/journeys`, `#/cloud-tab`, `#/undersea`)* | — |
| Journeys | `#/j/<journey>/<step>` | `Back to <Topic>` (`#/t/<topic>`) |
| Network maps | `#/n/<scene>[?l=...]` | `Back to <Topic>` (`#/t/<topic>`) |
| 3D labs | `#/lab/<lab>` (`io-station`, `io-display`, `storage-drives`, `storage-enterprise`, `sw-apps`) | `Back to <Topic>` (`#/t/<topic>`) |
| Cloud 3D labs | `#/cloud/<lab>` (`services`, `deployment`) | `Back to Cloud` (`#/t/cloud`) |
| 2D Learn pages | `#/learn/software/<step>`, `#/learn/install/<step>` | `Back to Software` (`#/t/software`) *(previously missing!)* |
| Credits | `#/credits` | `Back to Home` (`#/`) *(previously missing!)* |

### 2.2 Universal Header & In-Category Stepper Rules

1. **Consistent Top Bar (`src/ui/common.ts`):**
   - Non-home pages show: compact Brand (`#/`) · **explicit verb-led Back link (`Back to <Exact Parent>`)** · compact **breadcrumb trail (`<Category> › <Title>`)** · at most **1 focused utility action** (e.g., `Present` on Device view) · `Topics` menu · Theme button.
   - No arrow glyphs (`←`, `→`) in button text — verb-led plain labels everywhere (preserving Decisions 10 & 22 and `tools/check.py`).
2. **Context-Aware Return (`?from=`):**
   - Deep-links from a Journey step (`See the CPU in the laptop`), Compare phones (`Open the iPhone in 3D`), or a Device (`Look closer`) carry `?from=...` so the destination page's Back button returns the learner directly to where they came from (e.g., `Back to Press a key` or `Back to Compare phones`).
3. **Declutter Top Bars + Add In-Category Stepper:**
   - Remove sideways cross-jump links from top bars across `cloud.ts`, `labs.ts`, `learn-software.ts`, and `learn-install.ts` (`See pixels and scanners`, `See your own, rented, or both`, `See it in 2D`, `See the install, step by step`, `See how software runs`).
   - Add a compact, ordered **in-category stepper** (`Previous` / `Next` within the same topic, showing `1 of 3 in Software`) in the lesson panel footer — keeping every page within `1280 × 720` with zero scroll.
   - Standalone 2D SVG pages (`public/week1-cloud-services.html`, `public/week1-cloud-deployment.html`, `public/laser-cycle.html`) use clean verb-led `Back to <Parent>` links without arrows or stale hashes.

---

## Part 3: Implementation & Verification Sequence

1. **Phase 1 — IA, Navigation, Analogies & One-Screen Fit Prep:** `src/router.ts`, `src/content/topics.ts`, `src/content/cloud.ts`, `src/content/labs.ts`, `src/ui/common.ts`, `src/ui/shelf.ts`, `src/ui/viewer.ts`, `src/ui/pages.ts`, `src/ui/journey.ts`, `src/ui/scene.ts`, `src/ui/cloud.ts`, `src/ui/labs.ts`, `src/ui/learn-software.ts`, `src/ui/learn-install.ts`, `src/styles/app.css`, `public/*.html`.
2. **Phase 2 — Shared `LabRoomBase` Engine:** `src/three/lab-room.ts` (1:1 cm cutaway rooms, `office-desk.glb` + `school-chair.glb`, camera focus presets, `LiveScreen`, `LivePcTower`, `DeskPowerStrip`, `WallFibreOnt`, `DeskCables`).
3. **Phase 3 — Realistic I/O & Storage 3D Labs:** Rebuild `src/three/io-boards.ts` and `src/three/storage-boards.ts`.
4. **Phase 4 — Realistic Cloud & Software 3D Labs:** Rebuild `src/three/cloud-board.ts` and `src/three/software-boards.ts`.
5. **Phase 5 — Tests & Visual Verification:** Update `src/content/content.test.ts` and `tools/check.py` (including one-screen `FIT` checks and `office-desk`/`school-chair` model checks for all 7 3D labs), run `tsc`, `vitest`, `vite build`, `python -I tools/check.py`, and visually inspect screenshots of every single revised 3D lab room and reorganized page in both themes.
