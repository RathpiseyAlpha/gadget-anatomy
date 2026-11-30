# PC Anatomy code in Gadget Anatomy

Copied from [PC Anatomy](https://github.com/Yoosseph/pc-anatomy) by Yoseph, MIT licence (`LICENSE`, kept with the
code as the licence requires), at commit `f2cc58a2effc0e620bebfaacc1218ba8690b005d` (2026-11-21) and updated with its
desktop PC builders (2026-11-24). SPEC decision 15.

## Copied as they were, from `lib/`

- Notebooks: `notebook-kit.ts`, `notebook-chassis.ts`, `notebook-hardware.ts`, `notebook-display.ts`, `notebooks.ts`,
  `nvme.ts`, `parts.ts`, `chassis.ts`, `materials.ts`, `surfaces.ts`, `geometry-cache.ts`, `pcb.ts` (except the chip
  diagrams `notebook-architecture.ts`, depth 3).
- Desktop PC: `machine.ts`, `mainboard.ts`, `graphics-card.ts`, `gpu-card.ts` (copied from `hardware.ts` to avoid
  colliding with our `hardware.ts` shim), `memory-module.ts`, `cooler.ts`, `power-supply.ts`, `ssd.ts`, `fan-unit.ts`.

## Changed

Every change is also marked in the code with a `Gadget Anatomy:` comment.

- `notebooks.ts`: the import of `notebook-architecture.ts` removed; a logical (chip diagram) level throws instead.
- No brand marks on the models (Gadget Anatomy's rule):
  - Notebooks: "LEGION" marks (`notebook-chassis.ts`, `notebook-display.ts`) removed; chip markings "RYZEN 7",
    "RTX 3060" and "M1 PRO" changed to "CPU", "GPU" and "SoC" (`notebook-hardware.ts`); screen artwork says
    "Gadget Anatomy" and "Open it up." (`notebook-display.ts`).
  - Desktop PC: "TUF GAMING", "GET TUF. GAME TOUGH.", "GEFORCE RTX", "ASUS", "NVIDIA", "GB202", "AMD RYZEN",
    "intel CORE ULTRA 9", "KINGSTON FURY", "BEAST" replaced with generic component markings (`mainboard.ts`,
    `gpu-card.ts`, `graphics-card.ts`, `memory-module.ts`, `power-supply.ts`).
- `mainboard.ts` and `machine.ts`: installed RAM sticks (`ram`) and M.2 NVMe drives (`nvme`) marked on `userData` and
  lifted off the board assembly alongside the processor so they can be picked and opened directly from the desktop tower.
  The 60×60 invisible `ShadowMaterial` ground plane in `machine.ts` is omitted so `Stage.fit()` frames the tower tightly.
- `materials.ts`: `temperedGlass()` has no `transmission` (nor its `thickness` and `ior`). A transmissive surface makes
  three.js draw the whole scene a second time behind it on every frame: the desktop PC went from 795 to 1,588 draw
  calls and about 16 frames a second on a laptop's built-in graphics (Intel UHD), and to about 68 after the change.
  At the pane's low opacity it looks the same; only the bending of the parts seen through it is gone.
- `pcb.ts` and `power-supply.ts`: procedural canvas texture dimensions halved (cutting texture memory by 75% and speeding up
  initial build without losing crispness at stage zoom).

## Written for Gadget Anatomy (not from PC Anatomy)

- `hardware.ts`, `layout.ts`, `notebook-levels.ts`, `desktop-build.ts`, `concepts/psu.ts`, `airflow.ts`,
  `power-flow.ts`, `compact-card.ts`: small stand-ins holding only the types and configuration tables the copied
  builders use (PC Anatomy's comparison catalogue, interface and power-flow/airflow overlays are not copied).
- `kit.ts`: the adapter. Builds one notebook or desktop level with PC Anatomy's builders and returns plain pieces for
  Gadget Anatomy's stage. Supports `instances` (using individual shared-geometry meshes for small counts and an
  `InstancedMesh` for large arrays), caches label textures, merges static same-material sub-meshes per assembly via
  `mergeGeometries` (`bakeAssembly`) to keep GPU draw calls low, and supports `registerKitLevel` for Gadget Anatomy's own
  devices (the iPhone).
- `api.d.ts`, `api-check.ts`, `tsconfig.json`: Gadget Anatomy's code sees this folder only through the `pc-anatomy`
  alias and the types in `api.d.ts`; the folder is type-checked on its own with PC Anatomy's settings
  (`node node_modules/typescript/bin/tsc --noEmit -p src/vendor/pc-anatomy`).

The licence text also ships with the built site, as `public/licences/pc-anatomy-LICENSE.txt` (linked from the
credits page), because the build drops the source comments and this folder.

The part texts shown in Gadget Anatomy are our own, written from PC Anatomy's descriptions and keeping its sources.
