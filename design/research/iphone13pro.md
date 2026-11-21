# iPhone 13 Pro: facts for depth 2 (researched 2026-11-22)

Every fact below says where it comes from. Anything not found is marked so, and the app must not show a number for
it. Sources:

- **[A]** Apple, iPhone 13 Pro technical specifications, https://support.apple.com/kb/SP852 (the page is shared with
  the 13 Pro Max; its size block matches the 13 Pro). Not https://support.apple.com/en-us/111872, which is the base
  iPhone 13.
- **[T]** iFixit, iPhone 13 Pro Teardown (Tobias Isakeit and others, 24 September 2021),
  https://www.ifixit.com/Teardown/iPhone+13+Pro+Teardown/144928 (steps T1 to T13).
- **[C]** iFixit, iPhone 13 Pro Full Chip ID (Craig Lloyd and others, 27 September 2021),
  https://www.ifixit.com/Teardown/iPhone+13+Pro+Full+Chip+ID/144993 (steps C1 to C9).
- iFixit's text licence was not in the fetched text; we cite and paraphrase, never copy. Our existing iFixit photos
  are CC BY-NC-SA 3.0 (design/SOURCES.md).

## Outside [A]

146.7 × 71.5 × 7.65 mm; 204 g.

## Opening it [T]

The display comes off first, "like opening a book" (T3); the digitizer and display cables are joined, the upper
sensor cable is separate near the top. The loudspeaker and Taptic Engine come out "to get at the battery" (T6, Moray
driver kit). The battery is held by stretch-release adhesive (T6). Tools listed: heat gun, suction handle, opening
picks, spudger, tweezers, Moray driver kit. Not found: back-glass removal, rear-camera removal, Lightning port,
screw types and counts ("a multitude of screw types").

## Parts named [T]

- Display assembly: touch-integrated OLED ("we think", T4); one combined digitizer and display cable.
- Taptic Engine: 6.3 g, 869.4 mm³ (T3).
- Loudspeaker: removed with the Taptic Engine (T6); location not stated.
- Battery: L-shaped (T2, T6, T13); 11.97 Wh (T6); stretch-release adhesive. mAh: not found.
- Logic board: layered, a "silicon sandwich" (T7, T8); the SIM card reader is "baked onto the board" (T7).
- Earpiece speaker: at the top, with a "snoot" between the front camera and the Face ID parts sending sound out of
  the top of the display; spring contacts; one standoff screw under the logic board (T9).
- TrueDepth: the dot projector moved to the centre of the module and the flood illuminator joined it in one
  module (T4, T10); the notch is 20% narrower; Face ID still worked with the front sensor assembly unplugged (T10).
- Rear: three cameras and a LiDAR module beside them (T1, T5); stabilising magnets for the image sensors (T2).
- Ultra Wideband antenna: a cut-out in the case metal (iFixit's guess, T9).
- Frame and back: "double glass"; no easy way to replace the rear glass (final thoughts).
- Not found by name: MagSafe coil, Lightning port, brackets, other antennas, infrared camera, proximity sensor
  position. (Apple lists MagSafe, a Lightning connector, a proximity sensor and Face ID in [A].)

## Logic board chips [C] (and [T] where marked)

Side 1:
- Apple APL1W07 A15 Bionic, with most likely 6 GB SK Hynix LPDDR4X layered on it [T7, C1]
- Power management: Apple APL1098 [T7, C1], Apple 338S00762-A1 [C1], STMicroelectronics STB601A05 [T7, C1],
  Apple 338S00770-B0 [T7, C1]; Texas Instruments TPS65657B0 display power management [C1]
- NXP CBTL1616A0 display port multiplexer [C1]
- Texas Instruments CD3710A1 VCSEL array driver [C2] (drives the Face ID light emitters)
- Texas Instruments USB 2.0 dual repeater [C2]; ON Semiconductor DC-DC converter [C2]
- Apple/USI U1 ultra-wideband chip [T7, C3]
- Radio front end: Skyworks SKY58271-19 and SKY58276-17 front-end modules [T7, C3]; likely Broadcom AFEM-8225,
  likely Skyworks SKY59723 power amplifier, likely Murata RF switch, likely Broadcom filters [C3]
- Alps HSCDTD00xA electronic compass [C4]

Sides 2 and 3 (inside the sandwich):
- 128 GB Kioxia NAND flash [T8, C5]
- STMicroelectronics ST33Jxxx secure microcontroller with eSIM [C5]
- Audio: possibly Apple/Cirrus Logic 338S00817 audio processor, Apple/Cirrus Logic 338S00739 audio codec,
  338S00537 audio amplifier [C5]
- Broadcom BCM59365 wireless power receiver [C5]
- Likely an Analog Devices haptic driver [C5]
- Power: Qualcomm PMX60 [C6], Apple 338S00616 [C6]; Texas Instruments LM3567A1 LED flash driver [C6]; DC-DC
  converters, Nexperia level translators [C6]
- USI 339S00761 Wi-Fi/Bluetooth module [T8, C7]
- Qualcomm SDX60M 5G modem [T8, C7]; most likely a Qualcomm SDR868 5G RF transceiver [T8, C7]
- Broadcom AFEM-8215 front-end module [T8, C7]; possibly Skyworks SKY53838-17 [C7]; likely Skyworks SKY57217 power
  amplifier [C7]
- NXP SN210V NFC controller with secure element [T8, C7]
- Envelope trackers Qualcomm QET510 and QET5100, likely a Qorvo one; RF, antenna and tuning switches [C8]
- Bosch Sensortec 6-axis accelerometer and gyroscope [C9]

## Cameras [A]

"Pro 12MP camera system: Telephoto, Wide, and Ultra Wide cameras." Telephoto ƒ/2.8, 3x optical zoom in, 2x out, 6x
range. Wide ƒ/1.5, 7-element lens, 100% Focus Pixels, sensor-shift optical image stabilization. Ultra Wide ƒ/1.8,
120° field of view, 6-element lens. Dual optical image stabilization (Telephoto and Wide). LiDAR Scanner (no
specification given). Per-camera megapixels: Apple says only "12MP camera system". [T1] gives the same apertures.

## Front [A]

TrueDepth camera, 12MP, ƒ/2.2. Proximity sensor listed under sensors.

## Display [A]

Super Retina XDR with ProMotion; 6.1-inch OLED; 2532 × 1170 at 460 ppi; adaptive refresh up to 120 Hz; 1000 nits
typical, 1200 nits HDR. Lower refresh bound: not found in [A].

## Battery [A]

Built-in rechargeable lithium-ion; up to 22 hours of video playback.

## Layout read from iFixit's photos (approximate; for placing the 3D parts)

Seen from the front with the screen off (iFixit T15, T19): the rear cameras top right; the logic board a strip down
the left side from the top to about the middle, the SIM reader at its foot beside the SIM tray in the left edge; the
L-shaped battery fills the rest (the right side under the cameras and the whole lower part); the MagSafe coil is the
big ring in the middle of the back; the Taptic Engine and the loudspeaker at the bottom. The screen opens like a book
(T7). The camera module is a three-lobed stainless bracket, one lens per lobe, with its own flex cable (T12, T13).
The battery's connector is a gold flex at the inside corner of the L (T17). The board is two boards with a ring of
contacts between them (the interposer); side 1 (outside) carries the A15 and the cable connectors, sides 2 and 3 are
the two inner faces (C1 to C11).

## Plan for the levels (depth 2)

- Phone (13 parts). Opens: screen, rear cameras, Face ID module, battery, main board.
- Main board: the two boards, the interposer, the SIM reader, the shields, and two groups that open:
  - "Chips outside the sandwich" (side 1): A15 Bionic, RAM layered on it, power chips, display switch, Face ID
    driver (VCSEL driver), USB chip, U1 chip, radio front end, compass.
  - "Chips inside the sandwich" (sides 2 and 3): flash storage, eSIM chip, audio chips, wireless charging chip,
    haptic driver, power chips (with the LED flash driver), Wi-Fi and Bluetooth, 5G modem, RF transceiver, radio
    amplifiers and switches, NFC chip, motion sensor (accelerometer and gyroscope).
- iFixit's "likely", "possibly" and "most likely" stay in the cards. Which side a chip is on is from iFixit's chip ID;
  where on that side is read from its photos and marked approximate.
