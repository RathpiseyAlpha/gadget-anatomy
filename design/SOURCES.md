# Sources

## Photos

Show the author, licence and link under every photo. Resized copies keep the original licence.

### iFixit teardowns (CC BY-NC-SA 3.0)

iFixit's content is licensed [CC BY-NC-SA 3.0](https://www.ifixit.com/Info/Licensing): credit with a link, non-commercial
use only, and changed versions under the same licence ([Teardown FAQ](https://www.ifixit.com/Info/Teardown_FAQ)).
Commercial use needs iFixit's permission. Images were read through iFixit's public API on 2026-11-21 (`large` size,
resized to 760 px wide).

| File here | Teardown | Step | Author |
|---|---|---|---|
| `photos/iphone13pro-parts.jpg` | [iPhone 13 Pro Teardown](https://www.ifixit.com/Teardown/iPhone+13+Pro+Teardown/144928) | 13 | Tobias Isakeit (iFixit) |
| `photos/iphone13pro-board.jpg` | [iPhone 13 Pro Teardown](https://www.ifixit.com/Teardown/iPhone+13+Pro+Teardown/144928) | 7 | Tobias Isakeit (iFixit) |
| `photos/galaxys23-parts.jpg` | [Galaxy S23 Teardown](https://www.ifixit.com/Teardown/Galaxy+S23+Teardown/158006) | 13 | Andrea Alfani |
| `photos/galaxys23-battery.jpg` | [Galaxy S23 Teardown](https://www.ifixit.com/Teardown/Galaxy+S23+Teardown/158006) | 11 | Andrea Alfani |
| `photos/ideapad3-inside.jpg` | [Full teardown. Lenovo IdeaPad 3-15IAU7](https://www.ifixit.com/Guide/Full+teardown.+Lenovo+IdeaPad+3-15IAU7+Lenovo+IdeaPad+3-15IAU7/176784) | 3 | DanielAdvancedDeviceRepair |
| `photos/ideapad3-ssd.jpg` | [Full teardown. Lenovo IdeaPad 3-15IAU7](https://www.ifixit.com/Guide/Full+teardown.+Lenovo+IdeaPad+3-15IAU7+Lenovo+IdeaPad+3-15IAU7/176784) | 6 | DanielAdvancedDeviceRepair |

### Wikimedia Commons

Read through the Commons API (`extmetadata`) on 2026-11-21.

| File here | Commons file | Author | Licence |
|---|---|---|---|
| `photos/ram-ddr4.jpg` | [RAM Module (SDRAM-DDR4).jpg](https://commons.wikimedia.org/wiki/File:RAM_Module_(SDRAM-DDR4).jpg) | ElooKoN | [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0) |
| `photos/cpu-i7-12700k.jpg` | [Intel CPU Core i7 12700K Alder Lake top.jpg](https://commons.wikimedia.org/wiki/File:Intel_CPU_Core_i7_12700K_Alder_Lake_top.jpg) | Eric Gaba (Sting - fr:Sting) | [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0) |
| `photos/board-uatx.jpg` | [Gigabyte GA-H87M-D3H motherboard µATX with Intel Socket 1150.jpg](https://commons.wikimedia.org/wiki/File:Gigabyte_GA-H87M-D3H_motherboard_%C2%B5ATX_with_Intel_Socket_1150.jpg) | Smial | [Free Art License](http://artlibre.org/licence/lal/en) |

## Sizes (3D models)

| Size | Source |
|---|---|
| iPhone 13 Pro 146.7 × 71.5 × 7.65 mm | [Apple, iPhone 13 Pro technical specifications](https://apple.com/by/iphone-13-pro/specs) |
| Galaxy S23 146.3 × 70.9 × 7.6 mm | [Samsung, Galaxy S23 specifications](https://www.samsung.com/global/galaxy/galaxy-s23/specs/) |
| Lenovo IdeaPad 3 15IAU7 359.2 × 236.5 × 19.9 mm | [Lenovo PSREF, IdeaPad 3 15IAU7](https://psref.lenovo.com/syspool/Sys/PDF/IdeaPad/IdeaPad_3_15IAU7/IdeaPad_3_15IAU7_Spec.PDF) |
| DIMM 133.35 mm long, 31.25 mm high; 288 pins for DDR4 and DDR5; SO-DIMM about 67.6 mm | [Wikipedia "DIMM"](https://en.wikipedia.org/wiki/DIMM), citing JEDEC MO-309E |
| ATX 305 × 244 mm; microATX 244 × 244 mm | [Wikipedia "ATX"](https://en.wikipedia.org/wiki/ATX) |
| M.2 2280: 22 × 80 mm | [Wikipedia "M.2"](https://en.wikipedia.org/wiki/M.2) |
| LGA 1700 package 37.5 × 45 mm | [Wikipedia "LGA 1700"](https://en.wikipedia.org/wiki/LGA_1700) |

Read 2026-11-21. Approximate on the design page (to be measured before M1): where parts sit inside the phones and the
laptop, chip sizes, the DIMM notch position, slot lengths, the graphics card, part heights.

## Trademarks

iPhone, Apple, Galaxy, Samsung, IdeaPad, Lenovo and iFixit are their owners' trademarks, used only to name the devices
and the photos' source. No logos are drawn on our models. Not affiliated with any of them.

## Software licences (2D software scenes, SPEC decision 21)

Checked 2026-12-01 for Scene 6 ("Which video editor?"):

| Software | Licence / status | Source |
|---|---|---|
| SQLite | Dedicated to the public domain by its authors (no copyright claimed) | [SQLite Copyright](https://www.sqlite.org/copyright.html) |
| Shotcut | GNU General Public License v3.0 or later (GPLv3+); copyrighted open source | [mltframework/shotcut on GitHub](https://github.com/mltframework/shotcut) |
| DaVinci Resolve (free version) | Proprietary closed-source freeware (free with no time limit under Blackmagic Design's EULA) | [Blackmagic Design: DaVinci Resolve](https://www.blackmagicdesign.com/products/davinciresolve) |
| VLC media player | GNU General Public License v2.0 or later (open source, not freeware) | [VideoLAN: VLC](https://www.videolan.org/vlc/) |
| Registry cleaners | Microsoft does not support registry cleaning utilities; Windows manages its registry automatically and recommends built-in Disk Cleanup instead | [Microsoft Support: Policy for registry cleaning utilities (KB2563254)](https://support.microsoft.com/en-us/topic/microsoft-support-policy-for-the-use-of-registry-cleaning-utilities-0485f4df-9520-3691-2468-7c0f74d0d08f) |

## Code

- Three.js 0.170.0 (MIT), with its OrbitControls and RoundedBoxGeometry add-ons, from cdn.jsdelivr.net on the design page.
- The journey and network boards keep Archboard's grid floor and view controls (`../system-design-editor`, the same author's project). Its line icons were used until decision 20 and are no longer in the app.

## 3D models on the boards (SPEC decision 20)

Free-licence models in `public/models/`, packed as one GLB each with textures shrunk to 512 px (glTF Transform), listed
in `src/three/assets.ts`. All from Poly Haven under CC0 1.0 (licence read 2026-11-22: https://polyhaven.com/license),
downloaded with its public API:

| File | Model | Author | Page |
|---|---|---|---|
| school-chair.glb | School Chair 01 | Ethan Place | https://polyhaven.com/a/SchoolChair_01 |
| office-desk.glb | Metal Office Desk | Ulan Cabanilla | https://polyhaven.com/a/metal_office_desk |
| sofa.glb | Sofa 01 | Kirill Sannikov | https://polyhaven.com/a/Sofa_01 |
| coffee-table.glb | Modern Coffee Table 01 | Amin | https://polyhaven.com/a/modern_coffee_table_01 |
| tv-cabinet.glb | Modern Wooden Cabinet | Patrik Pangerl | https://polyhaven.com/a/modern_wooden_cabinet |
| side-table.glb | Side Table 01 | James Ray Cock | https://polyhaven.com/a/side_table_01 |
| plant.glb | Potted Plant 02 (simplified) | Rico Cilliers | https://polyhaven.com/a/potted_plant_02 |
| projector-screen.glb | Projector Screen | PeterM | https://polyhaven.com/a/projector_screen |
| aircon.glb | Exterior Aircon Unit (simplified) | Monsta3D | https://polyhaven.com/a/exterior_aircon_unit |
| table.glb | Wooden Table 02 | Serhii Khromov | https://polyhaven.com/a/wooden_table_02 |

Waiting for the instructor: the Sketchfab CC BY 4.0 electronics in `design/research/model-shortlist.md` (section B),
which need a signed-in download. Until then the electronics, parts, buildings and sea things are built in code
(`src/three/props.ts`) from typical sizes, all **approximate** (except the phone and the laptop, which are the shelf's own
iPhone 13 Pro and Legion 5 models at their published sizes): a 24-inch monitor (about 53 × 30 cm screen), a mid-tower
PC (about 20 × 44 × 42 cm), a 42U server cabinet (about 60 × 200 × 100 cm; 1U = 44.45 mm, 19-inch rails 482.6 mm), a
wall cabinet (60 × 50 × 45 cm), a 55-inch TV, a home router, a 6.1-inch phone, an M.2 2230 Wi-Fi card (22 × 30 mm), a
SO-DIMM (about 70 × 30 mm). Buildings, the cable ship and the sea things are not to scale. In the rooms, cables are
drawn thicker than real (about 3 cm across) so they can be seen, and small things on the desk are drawn larger
(`enlarge` in `src/content/scenes.ts`).

### Physical references for room and inspection views

- Storage workbench dimensions use the [Seagate Exos 3.5-inch drive](https://www.seagate.com/files/www-content/datasheets/pdfs/exos-7-e8-data-sheet-DS1957-1-1709-GB-en_GB.pdf), [Kingston 2.5-inch SATA SSD](https://www.kingston.com/en/ssd/a400-solid-state-drive/), [Kingston M.2 2280 form factor](https://www.kingston.com/en/ssd/ssd-faq), and the [SD Association full-size card](https://www.sdcard.org/ja/developers-2/sd-standard-overview/capacity-sd-sdhc-sdxc-sduc/).
- The 64-bit register example uses the [Intel architecture manual](https://cdrdv2-public.intel.com/812382/253665-sdm-vol-1.pdf).
- Mixed-scale maps use square-root compression with a minimum symbol size. Ship length, cable diameter, and antenna length are based on the [Orange Marine vessel sheet](https://marine.orange.com/wp-content/uploads/sites/17/2025/03/pierre-de-fermat_en.pdf), [Nexans 34 mm armoured cable range](https://www.nexans.se/en/products/Telecom---LAN---security/Fibre-optic-cables/Submarine-cables/Underwater-536929515.html), and [CommScope panel-antenna size guide](https://es.commscope.com/globalassets/digizuite/2098-bsa-model-number-guide-tp-102449.pdf). The 3D models show representative equipment. The cable sample enlarges the exposed fibres for visibility.
