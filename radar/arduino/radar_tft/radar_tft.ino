// Portable Radar: a handheld, military-style radar on a 2.8" TFT screen shield
// (the ELEGOO 2.8" touch screen, or any "MCUFRIEND" style 2.8" shield with an ILI9341 chip).
//
// What it does:
//   - a servo sweeps an ultrasonic sensor across 150 degrees, painting a green radar picture
//   - echoes that belong together become numbered TRACKS (T01, T02...) with a square symbol
//   - it works out if each track is CLOSING (coming at you), OPENING (moving away) or HOLDING
//   - a track inside the alarm ring, or closing in near it, becomes a THREAT: red diamond + alarm beeps
//   - LOCK-ON: the most important track gets ACQUIRED (slow beeps), then LOCKED (fast, almost solid
//     tone and red brackets around it on the screen), like a fighter jet's radar
//   - a push button changes the range (50 cm / 1 m / 2 m / 4 m)
//   - it also sends "angle,distance" lines over USB, so the Radar page on the site works with it too
//
// Libraries (Arduino IDE: Tools -> Manage Libraries...): "MCUFRIEND_kbv" and "Adafruit GFX Library".
//
// The screen uses almost every pin, so the radar parts go on the few that are left.
// Reach them with a Proto Screw Shield between the Uno and the screen (each pin has a screw terminal):
//   HC-SR04 sensor:     VCC -> 5V, GND -> GND, Trig -> pin 11, Echo -> pin 12
//   SG90 servo:         brown -> GND, red -> 5V, orange -> pin 10
//   Buzzer (kit):       + -> pin 13, - -> GND
//   Push button (kit):  one side -> A5, the other side -> GND   (changes the range)
// Pins 10-13 are the screen's SD card slot, so leave the SD card out.
// A sweep takes about 3 seconds: the screen only redraws what changed, and the servo moves on while it draws.
// Power it with a USB power bank (best) or a 9V battery on the barrel jack, so it's portable.

#include <Adafruit_GFX.h>
#include <MCUFRIEND_kbv.h>

// ✏️ EDIT: pins
const int SERVO_PIN  = 10;   // must stay on pin 10: the servo pulse comes from Timer1's hardware output there (see servoBegin)
const int TRIG_PIN   = 11;
const int ECHO_PIN   = 12;
const int BUZZER_PIN = 13;   // pin 13 also goes to the screen's SD slot, which is fine for an output
const int BUTTON_PIN = A5;   // A5 is the one pin the screen doesn't touch at all, so the button reads cleanly

// ✏️ EDIT: how it sweeps and warns
const int MIN_ANGLE     = 15;
const int MAX_ANGLE     = 165;
const int STEP          = 2;
const int STEP_DELAY_MS = 30;
const int ALARM_CM      = 50;     // a track this close is a THREAT
const bool SOUND        = true;
const int LOCK_CM       = 100;    // a confirmed track this close (or any THREAT) gets LOCKED
// The kit's buzzer is an "active" one (one fixed pitch): leave this true.
// With a passive buzzer (it can play different pitches) set it to false for real lock-on tones.
const bool ACTIVE_BUZZER = true;
const int RANGES[]      = { 50, 100, 200, 400 };   // the button steps through these (cm)
int rangeIdx            = 2;                        // start at 2 m

// Colors (RGB565)
const uint16_t COL_BLACK  = 0x0000;
const uint16_t COL_GREEN  = 0x07E0;
const uint16_t COL_TEXT   = 0x2FE6;
const uint16_t COL_DIM    = 0x0180;  // the painted area behind the sweep
const uint16_t COL_RING   = 0x0420;
const uint16_t COL_RED    = 0xF800;
const uint16_t COL_ORANGE = 0xFB00;
const uint16_t COL_YELLOW = 0xFFE0;
const uint16_t COL_WHITE  = 0xFFFF;

// Where the radar sits on the 320x240 screen
const int CX = 160, CY = 226, R = 150;

// The screen. One addition to the library: while `cell` is set, drawing a letter fills this 6x8 pixel
// buffer instead of the screen, so the whole letter can then be sent in one go (see putChar). On its own
// the library sends text pixel by pixel, which made the text lines the slowest part of each step.
class RadarTFT : public MCUFRIEND_kbv {
 public:
  uint16_t *cell = nullptr;
  int16_t cellX = 0, cellY = 0;
  void writeFillRect(int16_t x, int16_t y, int16_t w, int16_t h, uint16_t c) override {
    if (!cell) { fillRect(x, y, w, h, c); return; }
    for (int16_t j = y - cellY; j < y - cellY + h; j++)
      for (int16_t i = x - cellX; i < x - cellX + w; i++)
        if (i >= 0 && i < 6 && j >= 0 && j < 8) cell[j * 6 + i] = c;
  }
  void writePixel(int16_t x, int16_t y, uint16_t c) override { if (cell) writeFillRect(x, y, 1, 1, c); else drawPixel(x, y, c); }
  void writeFastVLine(int16_t x, int16_t y, int16_t h, uint16_t c) override { if (cell) writeFillRect(x, y, 1, h, c); else drawFastVLine(x, y, h, c); }
};
RadarTFT tft;

const int STEPS = (MAX_ANGLE - MIN_ANGLE) / STEP + 1;
int dist[STEPS];               // the last reading at every step (0 = nothing)
int idx = 0, dir = 1;

// ---------- Tracks ----------
struct Track { bool used; uint8_t id; float x, y, vx, vy; unsigned long t; uint8_t hits; };
const int MAX_TRACKS = 6;
Track tracks[MAX_TRACKS];
uint8_t nextId = 1;

// Lock-on: SEARCH (nothing to follow), ACQUIRE (following a track), LOCKED (locked on)
enum LockState { SEARCH, ACQUIRE, LOCKED };
LockState lockState = SEARCH;
uint8_t lockId = 0;

// a blob = echoes next to each other in one sweep (one object)
bool inBlob = false;
float blobSumA = 0, blobSumCm = 0; int blobN = 0, blobLast = 0, blobMin = 0;

// Drawing is the slow part, so the loop remembers what's already on the screen
int lineIdx = -1;                             // the step the bright sweep line is drawn at (-1: none)
unsigned long servoAt = 0;                    // when the servo was last sent to a new angle
unsigned long sweepAt = 0, sweepMs = 5000;    // when the last sweep ended, and how long one takes (measured)

// The three text lines at the top. Each remembers what it shows, so only the letters that change get redrawn.
struct TextField { int16_t x, y; uint8_t n; char *old; uint16_t fg, bg; };
char oldInfo[37], oldLock[14], oldTarget[52];
TextField fInfo = { 4, 24, 37, oldInfo, 1, 1 }, fLock = { 226, 24, 14, oldLock, 1, 1 }, fTarget = { 4, 38, 52, oldTarget, 1, 1 };

int rangeCm() { return RANGES[rangeIdx]; }

// ---------- Servo ----------
// Not the Servo library: it makes the pulse by flipping pin 10 from an interrupt, and the screen library
// rewrites all of pins 8-13 at once thousands of times a second, which can undo that flip and make the
// servo twitch. Pin 10 is Timer1's hardware output (OC1B), so the chip makes the pulse itself and the
// screen can't disturb it.
// (Keep every function below the Track struct: Arduino adds declarations above the first function.)
static_assert(SERVO_PIN == 10, "the servo must be on pin 10 (Timer1 output OC1B)");
void servoBegin() {
  pinMode(SERVO_PIN, OUTPUT);
  TCCR1A = _BV(COM1B1) | _BV(WGM11);              // fast PWM with ICR1 as the top, pin 10 high at the start of each period
  TCCR1B = _BV(WGM13) | _BV(WGM12) | _BV(CS11);   // 16 MHz / 8 = one tick every 0.5 microseconds
  ICR1 = 39999;                                   // 40000 ticks = a pulse every 20 ms, what servos expect
}
void servoWrite(int deg) {
  OCR1B = map(constrain(deg, 0, 180), 0, 180, 544, 2400) * 2;   // 544-2400 us pulse, the same as the Servo library
}

int readDistanceCm() {
  digitalWrite(TRIG_PIN, LOW);
  delayMicroseconds(2);
  digitalWrite(TRIG_PIN, HIGH);
  delayMicroseconds(10);
  digitalWrite(TRIG_PIN, LOW);
  unsigned long us = pulseIn(ECHO_PIN, HIGH, 25000UL);
  if (us == 0) return 0;
  int cm = us / 58;
  if (cm < 2 || cm > 400) return 0;
  return cm;
}

// A point on the radar: angle in degrees (0 = right, 90 = straight ahead), r in pixels.
// ax/ay take the angle's cos or sin instead, when it's already worked out (cos and sin are slow on an Uno).
int ax(float c, float r) { return (int)(CX + r * c + 0.5); }
int ay(float s, float r) { return (int)(CY - r * s + 0.5); }
int px(float deg, float r) { return ax(cos(deg * DEG_TO_RAD), r); }
int py(float deg, float r) { return ay(sin(deg * DEG_TO_RAD), r); }

// One straight run of pixels: a column (cols = true) or a row
void spanRun(bool cols, int along, int from, int to, uint16_t color) {
  if (cols) tft.drawFastVLine(along, from, to - from + 1, color);
  else tft.drawFastHLine(from, along, to - from + 1, color);
}

// Fill a triangle a row at a time, or a column at a time with cols = true (far fewer of them for a thin
// slice pointing up the screen). It steps along the edges by adding, so there's no slow division per row.
void fillTri(int x0, int y0, int x1, int y1, int x2, int y2, bool cols, uint16_t color) {
  auto sw = [](int &a, int &b) { int t = a; a = b; b = t; };
  if (cols) { sw(x0, y0); sw(x1, y1); sw(x2, y2); }   // columns: the same job with x and y swapped
  if (y0 > y1) { sw(y0, y1); sw(x0, x1); }             // sort the corners top to bottom
  if (y1 > y2) { sw(y1, y2); sw(x1, x2); }
  if (y0 > y1) { sw(y0, y1); sw(x0, x1); }
  if (y0 == y2) { spanRun(cols, y0, min(x0, min(x1, x2)), max(x0, max(x1, x2)), color); return; }
  long xa = x0 * 65536L, da = (x2 - x0) * 65536L / (y2 - y0);                 // the long edge, 0 -> 2
  long xb = xa, db = y1 > y0 ? (x1 - x0) * 65536L / (y1 - y0) : 0;            // the short edges, 0 -> 1 -> 2
  for (int y = y0; y <= y2; y++) {
    if (y == y1) { xb = x1 * 65536L; db = y2 > y1 ? (x2 - x1) * 65536L / (y2 - y1) : 0; }
    int a = (xa + 32768) >> 16, b = (xb + 32768) >> 16;
    spanRun(cols, y, min(a, b), max(a, b), color);
    xa += da; xb += db;
  }
}

// Fill the slice of the radar between radius r0 and r1, given the cos and sin of its two edges
void wedge(float ca, float sa, float cb, float sb, float r0, float r1, bool cols, uint16_t color) {
  int x3 = ax(cb, r1), y3 = ay(sb, r1), x4 = ax(ca, r1), y4 = ay(sa, r1);
  if (r0 <= 0) { fillTri(CX, CY, x3, y3, x4, y4, cols, color); return; }   // from the centre: one triangle
  int x1 = ax(ca, r0), y1 = ay(sa, r0), x2 = ax(cb, r0), y2 = ay(sb, r0);
  fillTri(x1, y1, x2, y2, x3, y3, cols, color);
  fillTri(x1, y1, x3, y3, x4, y4, cols, color);
}

// Redraw one step of the radar from what the sensor found there
void paintStep(int i) {
  float deg = MIN_ANGLE + i * STEP;
  float a = (deg - STEP / 2.0 - 0.3) * DEG_TO_RAD, b = (deg + STEP / 2.0 + 0.3) * DEG_TO_RAD;
  float ca = cos(a), sa = sin(a), cb = cos(b), sb = sin(b);
  bool cols = deg > 45 && deg < 135;   // a slice pointing up the screen fills faster in columns
  int d = dist[i];
  if (d == 0 || d > rangeCm()) {
    wedge(ca, sa, cb, sb, 0, R, cols, COL_DIM);
  } else {
    float rd = (float)d * R / rangeCm();
    wedge(ca, sa, cb, sb, 0, rd, cols, COL_DIM);
    wedge(ca, sa, cb, sb, rd, R, cols, d <= ALARM_CM ? COL_RED : COL_ORANGE);   // the area hidden behind the object
  }
  // put the range rings (and the dashed alarm ring) back where the slice covered them
  bool dash = ALARM_CM < rangeCm() && ((int)deg / 4) % 2 == 0;
  float ra = (float)ALARM_CM * R / rangeCm();
  for (float t = deg - STEP / 2.0 - 0.3; t <= deg + STEP / 2.0 + 0.3; t += 0.4) {
    float c = cos(t * DEG_TO_RAD), s = sin(t * DEG_TO_RAD);
    for (int k = 1; k <= 4; k++) tft.drawPixel(ax(c, R * k / 4.0), ay(s, R * k / 4.0), COL_RING);
    if (dash && abs(t - deg) <= STEP / 2.0) tft.drawPixel(ax(c, ra), ay(s, ra), COL_RED);
  }
}

// Draw the bright sweep line at step i, or (erase = true) rub it out again by putting back what's under it:
// the slice's colours, the range rings and the alarm ring. Drawn as straight runs, not pixel by pixel.
void sweepLine(int i, bool erase) {
  float deg = MIN_ANGLE + i * STEP;
  int ex = px(deg, R), ey = py(deg, R);
  int sx = ex < CX ? -1 : 1, dx = abs(ex - CX), dy = CY - ey;
  bool steep = dy > dx;
  int L = steep ? dy : dx, M = steep ? dx : dy;
  // what's under the line, as squared distances from the centre (so no square roots per pixel)
  unsigned hit2 = 0xFFFF, alo = 1, ahi = 0, rlo[4], rhi[4];
  uint16_t behind = COL_DIM;
  int d = dist[i];
  if (d > 0 && d <= rangeCm()) {
    float rd = (float)d * R / rangeCm();
    hit2 = rd * rd;
    behind = d <= ALARM_CM ? COL_RED : COL_ORANGE;
  }
  if (ALARM_CM < rangeCm() && ((int)deg / 4) % 2 == 0) {
    float ra = (float)ALARM_CM * R / rangeCm();
    alo = (ra - 0.7) * (ra - 0.7); ahi = (ra + 0.7) * (ra + 0.7);
  }
  for (int j = 0; j < 4; j++) { float rr = R * (j + 1) / 4.0; rlo[j] = (rr - 0.7) * (rr - 0.7); rhi[j] = (rr + 0.7) * (rr + 0.7); }

  // walk the line (Bresenham), drawing each run of same-coloured pixels in one go
  int err = L / 2, k = 0, x0 = CX, y0 = CY, x1 = CX, y1 = CY;   // the run so far goes from (x0,y0) to (x1,y1)
  uint16_t runCol = COL_GREEN;
  auto flush = [&]() {
    if (steep) spanRun(true, x0, min(y0, y1), max(y0, y1), runCol);
    else spanRun(false, y0, min(x0, x1), max(x0, x1), runCol);
  };
  for (int m = 0; m <= L; m++) {
    int x = CX + sx * (steep ? k : m), y = CY - (steep ? m : k);
    uint16_t c = COL_GREEN;
    if (erase) {
      int ox = x - CX, oy = y - CY;
      unsigned r2 = (unsigned)(ox * ox) + (unsigned)(oy * oy);
      c = r2 > hit2 ? behind : COL_DIM;
      for (int j = 0; j < 4; j++) if (r2 >= rlo[j] && r2 <= rhi[j]) c = COL_RING;
      if (r2 >= alo && r2 <= ahi) c = COL_RED;
    }
    if (m > 0 && (c != runCol || (steep ? x != x0 : y != y0))) { flush(); x0 = x; y0 = y; }
    runCol = c; x1 = x; y1 = y;
    err -= M;
    if (err < 0) { err += L; k++; }
  }
  flush();
}

void drawFrame() {
  tft.fillScreen(COL_BLACK);
  tft.setTextSize(1);
  tft.setTextColor(COL_RING);
  for (int k = 1; k <= 4; k++) {
    float rr = R * k / 4.0;
    for (float t = 0; t <= 180; t += 0.25) tft.drawPixel(px(t, rr), py(t, rr), COL_RING);
    int v = rangeCm() * k / 4;
    tft.setCursor(CX + (int)rr - 12, CY + 4);
    if (v >= 100 && v % 100 == 0) { tft.print(v / 100); tft.print("m"); } else { tft.print(v); tft.print("cm"); }
  }
  tft.drawFastHLine(CX - R, CY, 2 * R + 1, COL_RING);
  for (int a = 30; a <= 150; a += 30) tft.drawLine(CX, CY, px(a, R), py(a, R), COL_RING);
  // title bar
  tft.fillRect(0, 0, 320, 18, 0x0120);
  tft.setTextSize(2);
  tft.setTextColor(COL_GREEN);
  tft.setCursor(4, 2);
  tft.print("PORTABLE RADAR");
  tft.setTextSize(1);
  tft.setTextColor(COL_TEXT, 0x0120);
  tft.setCursor(250, 6);
  tft.print("RNG ");
  if (rangeCm() >= 100) { tft.print(rangeCm() / 100); tft.print("M  "); } else { tft.print(rangeCm()); tft.print("CM"); }
  fInfo.fg = fLock.fg = fTarget.fg = 1;   // the screen was wiped: the text lines must redraw every letter
  lineIdx = -1;                           // and there's no sweep line to rub out
}

// ---------- Tracking ----------
void drawTrackSymbol(Track &t, bool threat) {
  float d = sqrt(t.x * t.x + t.y * t.y);
  if (d > rangeCm()) return;
  float ang = atan2(t.y, t.x) * RAD_TO_DEG;
  if (ang < 0 || ang > 180) return;
  int x = px(ang, d * R / rangeCm()), y = py(ang, d * R / rangeCm());
  uint16_t c = threat ? COL_RED : (t.hits < 2 ? COL_TEXT : COL_YELLOW);
  if (threat) {
    tft.drawLine(x, y - 8, x + 8, y, c); tft.drawLine(x + 8, y, x, y + 8, c);
    tft.drawLine(x, y + 8, x - 8, y, c); tft.drawLine(x - 8, y, x, y - 8, c);
  } else {
    tft.drawRect(x - 6, y - 6, 13, 13, c);
  }
  if (lockState == LOCKED && t.id == lockId) {   // lock brackets: four red corners around the target
    const int b = 12, l = 5;
    tft.drawFastHLine(x - b, y - b, l, COL_RED); tft.drawFastVLine(x - b, y - b, l, COL_RED);
    tft.drawFastHLine(x + b - l + 1, y - b, l, COL_RED); tft.drawFastVLine(x + b, y - b, l, COL_RED);
    tft.drawFastHLine(x - b, y + b, l, COL_RED); tft.drawFastVLine(x - b, y + b - l + 1, l, COL_RED);
    tft.drawFastHLine(x + b - l + 1, y + b, l, COL_RED); tft.drawFastVLine(x + b, y + b - l + 1, l, COL_RED);
  }
  tft.setTextSize(1);
  tft.setTextColor(c);
  tft.setCursor(x + 14, y - 3);
  tft.print('T');
  if (t.id < 10) tft.print('0');
  tft.print(t.id);
}

// moving toward you (cm/s, negative = closer)
float radialSpeed(Track &t) {
  float d = sqrt(t.x * t.x + t.y * t.y);
  return d > 0 ? (t.x * t.vx + t.y * t.vy) / d : 0;
}
bool isThreat(Track &t) {
  if (t.hits < 2) return false;
  float d = sqrt(t.x * t.x + t.y * t.y);
  return d <= ALARM_CM || (radialSpeed(t) < -10 && d <= ALARM_CM * 2.5);
}

void blobEnd();   // below

void blobFeed(float deg, int cm) {
  bool hit = cm > 0;
  if (inBlob && (!hit || abs(cm - blobLast) > 30)) blobEnd();
  if (hit) {
    if (!inBlob) { inBlob = true; blobSumA = 0; blobSumCm = 0; blobN = 0; blobMin = cm; }
    blobSumA += deg; blobSumCm += cm; blobN++; blobLast = cm;
    if (cm < blobMin) blobMin = cm;
  }
}

void blobEnd() {
  if (!inBlob) return;
  inBlob = false;
  if (blobN < 1) return;
  float a = blobSumA / blobN * DEG_TO_RAD, cm = (blobSumCm / blobN + blobMin) / 2;
  float x = cm * cos(a), y = cm * sin(a);
  unsigned long now = millis();
  // match it to the closest predicted track
  int best = -1; float bd = 70;
  for (int i = 0; i < MAX_TRACKS; i++) {
    if (!tracks[i].used) continue;
    float dt = (now - tracks[i].t) / 1000.0;
    float ex = tracks[i].x + tracks[i].vx * dt, ey = tracks[i].y + tracks[i].vy * dt;
    float d = sqrt((ex - x) * (ex - x) + (ey - y) * (ey - y));
    if (d < bd) { bd = d; best = i; }
  }
  if (best >= 0) {
    Track &t = tracks[best];
    float dt = (now - t.t) / 1000.0;
    if (dt < 0.4) { t.x = (t.x + x) / 2; t.y = (t.y + y) / 2; t.t = now; }
    else {
      float ex = t.x + t.vx * dt, ey = t.y + t.vy * dt, rx = x - ex, ry = y - ey;
      t.x = ex + 0.65 * rx; t.y = ey + 0.65 * ry;
      t.vx = constrain(t.vx + 0.35 * rx / dt, -300, 300);
      t.vy = constrain(t.vy + 0.35 * ry / dt, -300, 300);
      t.t = now; if (t.hits < 250) t.hits++;
    }
    drawTrackSymbol(t, isThreat(t));
  } else {
    for (int i = 0; i < MAX_TRACKS; i++) {
      if (tracks[i].used) continue;
      tracks[i] = { true, nextId, x, y, 0, 0, now, 1 };
      nextId = nextId % 99 + 1;
      drawTrackSymbol(tracks[i], false);
      break;
    }
  }
}

// Forget a track that hasn't echoed for 2.4 sweeps (3.2 once it's confirmed). The sweep goes both ways, so
// an object can go almost two sweeps between echoes. sweepMs is measured, so this fits any drawing speed.
void dropOldTracks() {
  unsigned long now = millis();
  for (int i = 0; i < MAX_TRACKS; i++)
    if (tracks[i].used && now - tracks[i].t > sweepMs * (tracks[i].hits < 2 ? 12 : 16) / 5) tracks[i].used = false;
}

// The sweep turned round: time it, and close the object it was in the middle of
void sweepDone() {
  unsigned long now = millis();
  sweepMs = now - sweepAt;
  sweepAt = now;
  blobEnd();
}

// ---------- Buzzer ----------
// Works with the kit's active buzzer (switch it on and off) or a passive one (play a pitch).
bool buzzOn = false;
unsigned long buzzAt = 0, beepOffAt = 0;
void buzz(bool on, int freq) {
  if (!SOUND) on = false;
  if (on == buzzOn) return;
  buzzOn = on; buzzAt = millis();
  if (ACTIVE_BUZZER) digitalWrite(BUZZER_PIN, on ? HIGH : LOW);
  else if (on) tone(BUZZER_PIN, freq); else noTone(BUZZER_PIN);
}
void beep(int ms, int freq) { buzz(true, freq); beepOffAt = millis() + ms; }

// called every step: the lock-on sounds
void lockSound() {
  unsigned long now = millis();
  if (beepOffAt && now >= beepOffAt) { beepOffAt = 0; buzz(false, 0); }
  if (beepOffAt) return;                                   // a one-off beep is playing
  if (lockState == ACQUIRE) {                              // slow beeps: following a target
    if (!buzzOn && now - buzzAt >= 500) beep(60, 1000);
  } else if (lockState == LOCKED) {                        // fast, almost solid tone: locked on
    if (buzzOn && now - buzzAt >= 250) buzz(false, 0);
    else if (!buzzOn && now - buzzAt >= 40) buzz(true, 1800);
  } else if (buzzOn) buzz(false, 0);
}

float trackDist(Track &t) { return sqrt(t.x * t.x + t.y * t.y); }

// Pick the track to follow (threats first, then the closest confirmed one) and work out the lock state
int updateLock() {
  int target = -1; float best = 1e9;
  for (int i = 0; i < MAX_TRACKS; i++) {
    if (!tracks[i].used || tracks[i].hits < 2 || trackDist(tracks[i]) > rangeCm()) continue;
    float score = trackDist(tracks[i]) - (isThreat(tracks[i]) ? 10000 : 0) - (tracks[i].id == lockId ? 30 : 0);   // stick with the current target
    if (score < best) { best = score; target = i; }
  }
  LockState was = lockState;
  if (target < 0) lockState = SEARCH;
  else {
    Track &t = tracks[target];
    lockId = t.id;
    lockState = (isThreat(t) || (t.hits >= 3 && trackDist(t) <= LOCK_CM)) ? LOCKED : ACQUIRE;
  }
  if (lockState == LOCKED && was != LOCKED) {
    Serial.print("# LOCK T"); Serial.println(lockId);
    drawTrackSymbol(tracks[target], isThreat(tracks[target]));   // draw the brackets straight away
  }
  if (was == LOCKED && lockState != LOCKED) { buzz(false, 0); beep(200, 400); Serial.println("# LOCK LOST"); }   // low beep: lock lost
  return target;
}

// ---------- The text lines at the top ----------
// One letter (6x8 pixels, with its background), sent to the screen in one go
void putChar(int x, int y, char ch, uint16_t fg, uint16_t bg) {
  uint16_t pix[48];
  tft.cell = pix; tft.cellX = x; tft.cellY = y;   // the library draws the letter into pix...
  tft.drawChar(x, y, ch, fg, bg, 1);
  tft.cell = nullptr;
  tft.setAddrWindow(x, y, x + 5, y + 7);         // ...and it goes to the screen all at once
  tft.pushColors(pix, 48, true);
}

// Show s in a text line, redrawing only the letters that differ from what's there (all of them if the colours changed)
void putText(TextField &f, const char *s, uint16_t fg, uint16_t bg) {
  bool all = fg != f.fg || bg != f.bg;
  f.fg = fg; f.bg = bg;
  for (uint8_t i = 0; i < f.n; i++) {
    char c = *s ? *s++ : ' ';   // blanks after the end of s
    if (all || c != f.old[i]) { f.old[i] = c; putChar(f.x + 6 * i, f.y, c, fg, bg); }
  }
}

// Two tiny text builders (snprintf would be simpler, but it's too big to fit next to everything else).
// add: put s on the end of the text at p. addNum: put n there, at least w digits wide, padded with zeros
// (zero = true) or spaces. Both return the new end, so they can be chained.
char *add(char *p, const char *s) { while (*s) *p++ = *s++; *p = 0; return p; }
char *addNum(char *p, int n, uint8_t w, bool zero) {
  char t[6]; uint8_t k = 0;
  unsigned u = n < 0 ? 0 : n;
  do { t[k++] = '0' + u % 10; u /= 10; } while (u);
  while (k < w) t[k++] = zero ? '0' : ' ';
  while (k) *p++ = t[--k];
  *p = 0;
  return p;
}

void drawInfo(int deg, int d) {
  char buf[56], *p;
  int count = 0;
  for (int i = 0; i < MAX_TRACKS; i++) if (tracks[i].used) count++;
  int target = updateLock();

  // "BRG 090   ECHO  85CM   TRK 2"
  p = addNum(add(buf, "BRG "), deg, 3, true);
  p = add(p, "   ECHO ");
  p = d > 0 ? add(addNum(p, d, 3, false), "CM") : add(p, " --- ");
  addNum(add(p, "   TRK "), count, 1, false);
  putText(fInfo, buf, COL_TEXT, COL_BLACK);

  // lock status (blinks when locked)
  if (lockState == LOCKED) {
    add(addNum(add(buf, ">> LOCK T"), lockId, 2, true), " <<");
    if ((millis() / 300) % 2 == 0) putText(fLock, buf, COL_WHITE, COL_RED); else putText(fLock, buf, COL_RED, COL_BLACK);
  } else if (lockState == ACQUIRE) {
    addNum(add(buf, " ACQUIRE T"), lockId, 2, true);
    putText(fLock, buf, COL_YELLOW, COL_BLACK);
  } else {
    putText(fLock, "  SEARCHING", COL_TEXT, COL_BLACK);
  }

  // the target (or "scanning"): "T01 CLOSING  RNG  85CM BRG 090 SPD  12CM/S"
  if (target >= 0) {
    Track &t = tracks[target];
    float dd = trackDist(t), rs = radialSpeed(t), sp = sqrt(t.vx * t.vx + t.vy * t.vy);
    const char *st = rs < -10 ? "CLOSING " : rs > 10 ? "OPENING " : sp > 10 ? "CROSSING" : "HOLDING ";
    int brg = (int)(atan2(t.y, t.x) * RAD_TO_DEG);
    p = add(add(addNum(add(buf, "T"), t.id, 2, true), " "), st);
    p = add(addNum(add(p, " RNG "), (int)dd, 3, false), "CM BRG ");
    p = add(addNum(p, brg, 3, true), " SPD ");
    add(addNum(p, (int)sp, 3, false), "CM/S");
    putText(fTarget, buf, isThreat(t) ? COL_RED : COL_YELLOW, COL_BLACK);
  } else {
    putText(fTarget, "SCANNING... NO TRACKS", COL_TEXT, COL_BLACK);
  }
  lockSound();
}

// ---------- Range button ----------
bool lastBtn = HIGH; unsigned long btnAt = 0;
void checkButton() {
  bool b = digitalRead(BUTTON_PIN);
  if (b != lastBtn && millis() - btnAt > 60) {
    btnAt = millis(); lastBtn = b;
    if (b == LOW) {
      rangeIdx = (rangeIdx + 1) % 4;
      for (int i = 0; i < STEPS; i++) dist[i] = 0;
      drawFrame();
      beep(30, 2400);
    }
  }
}

void setup() {
  Serial.begin(115200);
  pinMode(TRIG_PIN, OUTPUT);
  pinMode(ECHO_PIN, INPUT);
  pinMode(BUTTON_PIN, INPUT_PULLUP);
  pinMode(BUZZER_PIN, OUTPUT);

  uint16_t id = tft.readID();
  if (id == 0xD3D3) id = 0x9486;                    // some shields can't be read; this is the usual fix
  if (id == 0x0000 || id == 0xFFFF) id = 0x9341;    // couldn't tell: the ELEGOO 2.8" screen uses an ILI9341
  tft.begin(id);
  tft.setRotation(3);              // landscape: 320 x 240 (if the picture is upside down, use 1 instead of 3)
  drawFrame();

  servoWrite(MIN_ANGLE);
  servoBegin();
  delay(500);
  sweepAt = millis();
  Serial.println("# Portable Radar ready");
}

void loop() {
  checkButton();

  int deg = MIN_ANGLE + idx * STEP;
  // The servo was sent to this angle at the end of the last reading and has been moving while the
  // screen drew, so only wait for whatever is left of its settling time.
  while (millis() - servoAt < STEP_DELAY_MS) lockSound();
  lockSound();
  int d = readDistanceCm();
  dist[idx] = d;
  servoWrite(MIN_ANGLE + (idx + dir) * STEP);   // send it on to the next angle now: it moves while we draw
  servoAt = millis();

  Serial.print(deg);
  Serial.print(',');
  Serial.println(d);

  // rub out the old bright sweep line, paint this step, then draw the new line
  if (lineIdx >= 0) sweepLine(lineIdx, true);
  paintStep(idx);
  sweepLine(idx, false);
  lineIdx = idx;

  blobFeed(deg, d);
  dropOldTracks();
  drawInfo(deg, d);

  idx += dir;
  if (idx >= STEPS - 1) { idx = STEPS - 1; dir = -1; sweepDone(); }
  if (idx <= 0) { idx = 0; dir = 1; sweepDone(); }
}
