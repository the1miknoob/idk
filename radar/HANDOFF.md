# Arduino Radar: hand-off for a Claude session on my PC

Paste this whole file into a new Claude session on my PC (Claude Code in the desktop app, running on my Windows PC).
It explains what I'm building, what's done, and what to do next.

## Who I am / how to help
- I'm a beginner with Arduino. Explain steps simply, one at a time, and check with me before anything big.
- Do things directly when I ask. You're running on my PC, so you can install tools, find files and upload code for me.
- My PC: **Alienware Aurora R12 desktop, Windows**. It has USB-A ports on the front.

## The project
A **portable, military-style radar**. A servo swings an ultrasonic distance sensor back and forth like a radar dish.
It shows a green radar sweep with numbered tracks (T01, T02…), CLOSING/OPENING status, THREAT warnings, and
**lock-on** (SEARCH → ACQUIRE with slow beeps → LOCK with a fast tone and red brackets).

Two versions:
1. **Computer version (do this first):** the Uno is plugged into the PC, and a web page shows the radar.
   Sketch: `radar/arduino/radar/radar.ino`. Web page: `radar/index.html`.
2. **Portable handheld version (later):** a 2.8" screen on top of the Uno, powered by a power bank.
   Sketch: `radar/arduino/radar_tft/radar_tft.ino`.

## Where the code is
GitHub repo **the1miknoob/idk**, branch **`ccr-f3b4dca5-n35gwq`** (not merged into `main` yet, so it's not on my live site).
- Computer sketch: https://raw.githubusercontent.com/the1miknoob/idk/ccr-f3b4dca5-n35gwq/radar/arduino/radar/radar.ino
- Handheld sketch: https://raw.githubusercontent.com/the1miknoob/idk/ccr-f3b4dca5-n35gwq/radar/arduino/radar_tft/radar_tft.ino
- Radar web page: https://raw.githubusercontent.com/the1miknoob/idk/ccr-f3b4dca5-n35gwq/radar/index.html
  (it also needs `games/shared.css`, `games/shared.js` and `site.js` from the same branch, so clone the repo rather than downloading one file)

To get everything: `git clone -b ccr-f3b4dca5-n35gwq https://github.com/the1miknoob/idk.git`

## Parts I have (all arrived)
- **ELEGOO UNO R3 Basic Starter Kit.** Contents: UNO R3, USB cable (USB-A to USB-B), breadboard, 65 jumper wires,
  5 female-to-male wires, 5 buttons, **1 ACTIVE buzzer**, LEDs (red/yellow/blue/green/white, 2 RGB), 120 resistors,
  74HC595, photoresistor, **tilt ball switch**. ⚠️ There is **no capacitor** in this kit. The small black cylinder is the
  tilt ball switch: never put it across 5V and GND (it would short them when it tips).
- **HC-SR04 ultrasonic sensors** (2 pack), with clear acrylic brackets, screws and jumper wires.
- **SG90 micro servos** (3 pack), with arms and screws.
- **ELEGOO 2.8" TFT touch screen** (UNO shield, 320x240, ILI9341, 8-bit parallel, SD slot, stylus).
- **DEVMO Proto Screw Shield V2** (2 pack, red): goes between the Uno and the screen so every pin has a screw terminal.
- **INIU 10000 mAh power bank** (has a USB-A port; currently charging).

## Where we are right now
- ✅ All parts unboxed. The Uno is plugged into the PC: the green ON light and the L light come on.
- ⏳ **Next:** install the Arduino IDE (or `arduino-cli`), check the PC can upload (Blink), then wire up and upload the radar.
  The Arduino IDE download page opened a tab and closed it, and I wasn't sure the file downloaded.
  Options: https://downloads.arduino.cc/arduino-ide/arduino-ide_2.3.11_Windows_64bit.exe , the Microsoft Store
  ("Arduino IDE" by Arduino LLC), or `winget install ArduinoSA.IDE.stable`.
  You can also use `arduino-cli` (`winget install ArduinoSA.CLI`), then
  `arduino-cli core install arduino:avr` and `arduino-cli board list` to find the COM port.
- If no COM port appears, the board may need the CH340 USB driver.

## Step 1: computer version
### Wiring (unplug USB while wiring)
- Uno **5V** → breadboard **+ rail**, Uno **GND** → breadboard **− rail**
- HC-SR04: VCC → + rail, **Trig → pin 10**, **Echo → pin 11**, GND → − rail
- SG90 servo: brown → − rail, red → + rail, **orange → pin 12**
- Optional: buzzer + (longer leg) → **pin 8**, − → GND. Red LED long leg → 220 Ω resistor → **pin 7**, short leg → GND.
- Test with the sensor lying flat first. Mount it on the servo arm (bracket + screws, hot glue or double-sided tape) after it works.
- If the servo makes readings jumpy or the Uno resets, add a 100–470 µF electrolytic capacitor across + and −
  (stripe = −). It's not in the kit (about $1).

### Upload and run
1. Upload `radar.ino` (board: Arduino Uno). Serial is **115200 baud**. It prints lines like `90,34` (angle, cm; 0 = nothing)
   and accepts `A<cm>` (alarm distance) and `B0`/`B1` (buzzer off/on).
2. **Close the Serial Monitor** (only one program can use the COM port).
3. Open the Radar page in **Chrome or Edge** (Web Serial needs one of those, on http://localhost or https).
   Easiest: serve the cloned repo locally (for example `python -m http.server 8000` in the repo folder) and open
   http://localhost:8000/radar/ . Pick **🔌 My Arduino → Connect** and choose the COM port.
4. Wave a hand in front of the sensor: dots, then a track box, then ACQUIRE/LOCK. The page has a full-screen button (⛶ or F).

## Step 2: portable handheld version (after step 1 works)
Stack: **Uno → Proto Screw Shield → ELEGOO 2.8" screen**, powered by the power bank through the USB cable.
- Put electrical tape on top of the Uno's metal USB socket first.
- Do the screw terminal wiring **before** the screen goes on (it covers the screws):
  - HC-SR04: VCC → 5V, GND → GND, **Trig → 11**, **Echo → 12**
  - Servo: brown → GND, red → 5V, **orange (signal) → 10**
  - Active buzzer: **+ → pin 13**, − → GND
  - Push button (range change): **one side → A5**, other side → GND (put it on a bit of breadboard, since its legs are short)
  - Twist two wires together where they share a terminal (5V, GND).
- **Leave the SD card slot empty** (pins 10–13 are the SD slot's pins).
- Libraries: **MCUFRIEND_kbv** and **Adafruit GFX Library** (`arduino-cli lib install MCUFRIEND_kbv "Adafruit GFX Library"`).
- Upload `radar_tft.ino`. Settings at the top: `ACTIVE_BUZZER = true` (the kit's buzzer is active), `ALARM_CM`, `LOCK_CM`, `RANGES`.
- If the screen stays white, the ID detection may be off. Print `tft.readID()` over Serial, or try ELEGOO's own library.
- The button cycles the range: 50 cm → 1 m → 2 m → 4 m.

## Things that were NOT tested yet
- Neither sketch has been compiled for a real Uno or run on hardware. They only passed a syntax check against stand-in
  Arduino functions. **Please compile both first and fix any errors.** Also check the handheld sketch fits in the Uno's
  flash (32 KB); MCUFRIEND_kbv is large.
- The "Real planes" mode on the page uses the OpenSky Network API and wasn't tested live.
