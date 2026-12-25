proj({id:'arm',title:'Three-axis robot arm',level:3,time:'2 weekends',cost:'$65',
sum:'Moves its gripper to coordinates in millimetres, using the inverse kinematics from lesson 8.5.',
what:`<p>A rotating base, shoulder, elbow and gripper. You type a position such as <code>150 0 60</code>, and the arm works out the angles, checks that it can reach the point and moves smoothly.</p>`,
learn:['5.4','7.1','7.3','8.5'],fig:['ik','Geometry used in the program. q1 is measured from horizontal.'],lab:'arm',
bom:[['ESP32 DevKit V1','1','$6'],['MG996R metal gear servo','3','$6 each'],['MG90S servo for the gripper','1','$3'],['6 V supply, 8 A or more','1','$15'],['Buck converter, 5 V 2 A','1','$3'],['1000 µF 16 V capacitor','1','$0.50'],['Printed, plywood or aluminium arm kit','1','$20'],['608 or flanged bearings for the free side of each joint','3','$3']],
wiring:[['Base servo','signal','13',''],['Shoulder servo','signal','25',''],['Elbow servo','signal','26',''],['Gripper servo','signal','27',''],['All servos','red','6V+','Straight from the 6 V supply, not through a breadboard'],['All servos','brown','GND','Join with ESP32 GND'],['Buck converter','OUT+ 5 V','5V','']],
power:'6 V supply feeds the servos directly. A buck converter makes 5 V for the ESP32. Place the 1000 µF capacitor where the servo wires meet the supply. Three MG996R servos can briefly draw 7 A, so use at least 1 mm² wire and a 10 A fuse.',
steps:['Size the shoulder using the lab above with your own dimensions','Before mounting any horn, command each servo to 90° and leave it there','Mount links so that at 90° the base points forward, the upper arm is vertical and the elbow is bent at a right angle, forearm forward','Measure L1, L2 and the shoulder height between joint centres','Enter them, upload, and keep your hand on the power switch','Send <code>120 0 100</code> in Serial Monitor with line ending “Newline”','Check with a ruler and adjust the offsets until the error is below 5 mm','Pick up a light cube: g0 opens, g1 closes'],
code:[['robot_arm.ino',String.raw`
#include <ESP32Servo.h>

// ---- measure these on your arm (mm) ----
const float L1 = 120, L2 = 120, BASE_H = 70;
// ---- trim until 90 degrees looks right ----
float offBase = 0, offShoulder = 0, offElbow = 0;

Servo sBase, sShoulder, sElbow, sGrip;
float cur[3] = {90, 90, 90};                       // servo angles now

bool solve(float x, float y, float z, float out[3]) {
  float base = atan2(y, x);
  float r = sqrt(x * x + y * y), h = z - BASE_H;
  float c = (r * r + h * h - L1 * L1 - L2 * L2) / (2 * L1 * L2);
  if (c < -1 || c > 1) return false;               // out of reach
  float q2 = -acos(c);                             // elbow up
  float q1 = atan2(h, r) - atan2(L2 * sin(q2), L1 + L2 * cos(q2));
  out[0] = 90 + degrees(base) + offBase;
  out[1] = degrees(q1) + offShoulder;              // 90 = upper arm vertical
  out[2] = 180 + degrees(q2) + offElbow;           // 180 = straight, 90 = right angle
  for (int i = 0; i < 3; i++) if (out[i] < 5 || out[i] > 175) return false;
  return true;
}

void writeAll() {
  sBase.write(cur[0]); sShoulder.write(cur[1]); sElbow.write(cur[2]);
}

void moveTo(const float t[3], float degPerSec) {   // joints start and finish together
  float s[3], span = 0;
  for (int i = 0; i < 3; i++) { s[i] = cur[i]; span = max(span, (float)fabs(t[i] - s[i])); }
  int steps = max(1, (int)(span / degPerSec * 50));
  for (int k = 1; k <= steps; k++) {
    float u = (float)k / steps;
    u = u * u * (3 - 2 * u);                       // smooth start and stop
    for (int i = 0; i < 3; i++) cur[i] = s[i] + (t[i] - s[i]) * u;
    writeAll();
    delay(20);
  }
}

void setup() {
  Serial.begin(115200);
  Servo *all[] = {&sBase, &sShoulder, &sElbow, &sGrip};
  int pins[] = {13, 25, 26, 27};
  for (int i = 0; i < 4; i++) {
    all[i]->setPeriodHertz(50);
    all[i]->attach(pins[i], 500, 2400);
    all[i]->write(90);
    delay(400);                                    // one at a time keeps the current low
  }
  Serial.println("Send: x y z   or  g0 (open)  g1 (close)");
}

void loop() {
  if (!Serial.available()) return;
  String line = Serial.readStringUntil('\n');
  line.trim();
  if (line == "g0") { sGrip.write(60);  return; }
  if (line == "g1") { sGrip.write(120); return; }
  float x, y, z, target[3];
  if (sscanf(line.c_str(), "%f %f %f", &x, &y, &z) != 3) { Serial.println("Format: x y z"); return; }
  if (!solve(x, y, z, target)) { Serial.println("Out of reach"); return; }
  Serial.printf("Joints %.0f %.0f %.0f\n", target[0], target[1], target[2]);
  moveTo(target, 45);
}
`]],
tests:['Ten returns to the same point fall within a 5 mm circle','An unreachable point such as <code>400 0 0</code> is refused without motion','After 5 minutes of holding, servos are warm but can be touched'],
faults:[['Jitters or resets','Supply too weak or thin wires. Measure voltage at the servo while it moves'],['Moves in mirror image','That servo is mounted the other way round. Replace angle by 180 − angle'],['Accurate near, wrong far away','L1 or L2 is wrong, or gears have play. Add a light spring at the shoulder'],['Shoulder cannot lift','Moment is too large. Shorten the arm or add a counterweight or spring']],
next:['Teach positions and replay them','Control it from a phone page','Replace servos with steppers and belts for accuracy below 1 mm']});

proj({id:'sandwich',title:'Sandwich maker',level:4,time:'6 to 10 weekends',cost:'$150 to 220',
sum:'A tray passes four stations that feed bread, spread sauce, add a slice and press. Built one station at a time.',
what:`<p>It would be natural to imagine an arm with hands. A line is far easier: one precise axis moves a tray, and each station does one simple action. Factories work this way for the same reason.</p>
<p>The difficult part is not the code. It is <b>separating one soft slice from a stack</b>. Prove that with cardboard before buying anything else.</p>`,
learn:['3.4','5.5','5.6','7.3','8.3','11.1','11.2'],fig:['sandwich','The line. The tray returns to the bread station for the second slice.'],lab:'sandwich',
bom:[['ESP32 DevKit V1','1','$6'],['NEMA 17 stepper and TMC2209 driver','1','$18'],['GT2 belt, 20-tooth pulley, idler','1 set','$8'],['2020 extrusion and one MGN12 rail, 600 mm','1','$35'],['MG996R servos: bread, filling, press','3','$6 each'],['12 V peristaltic pump with food-grade silicone tube','1','$14'],['Logic-level MOSFET module','1','$2'],['IR break-beam sensors, 3.3 V compatible','2','$3 each'],['Microswitch for home','1','$1'],['Emergency stop with two normally closed contacts','1','$6'],['12 V 6 A enclosed supply','1','$16'],['Buck converters: 6 V 5 A and 5 V 2 A','2','$9'],['Food-grade tray, guides and magazine (stainless, HDPE or PP)','1','$25']],
wiring:[['TMC2209','STEP','25',''],['TMC2209','DIR','26',''],['TMC2209','EN','27','10 kΩ to 3V3 keeps it off at start'],['Home switch','NC contact','32','Other side to GND'],['Bread beam','OUT','33','LOW = slice present'],['Filling beam','OUT','17','LOW = slice present'],['Bread servo','signal','13',''],['Filling servo','signal','4',''],['Press servo','signal','16',''],['Pump MOSFET','IN','23','10 kΩ to GND'],['Start button','one side','18','Other side to GND'],['Emergency stop','second NC contact','19','Other side to GND'],['TMC2209, sensors','VIO / VCC','3V3',''],['TMC2209, pump','VM / +','12V','After emergency stop'],['Buck converter','OUT+ 5 V','5V','Before emergency stop'],['All','GND','GND','']],
power:'12 V supply → fuse → splits. Branch 1: 5 V buck → ESP32, always on. Branch 2: emergency stop contact 1 → stepper driver, pump and 6 V servo buck. Pressing the stop removes all motion power, while the ESP32 stays awake to report it. Add 100 µF at the stepper driver and 1000 µF at the servo supply. Flyback diode across the pump.',
steps:['<b>Stage 1, cardboard.</b> Build the bread magazine: a chute with a slot one slice high and a flat pusher. Aim for 20 single slices in a row by hand. Toast bread is much easier than fresh bread','<b>Stage 2, axis.</b> Rail, belt, tray, stepper and home switch. Repeat 100 moves and check it still returns to within 1 mm','<b>Stage 3, bread station.</b> Add the servo pusher and break-beam sensor. Fifty cycles','<b>Stage 4, spread.</b> Pump first with water, then with thinned sauce. Weigh the result of ten runs','<b>Stage 5, filling.</b> Pre-cut cheese works. Paper between slices helps separation','<b>Stage 6, press</b> with a gentle, slow lid','<b>Stage 7, integrate</b> with the program below. First run without food','<b>Stage 8, clean.</b> Everything touching food must come off without tools and be washed'],
code:[['sandwich.ino',String.raw`
#include <AccelStepper.h>
#include <ESP32Servo.h>

// ---- pins ----
const int STEP_PIN = 25, DIR_PIN = 26, EN_PIN = 27, HOME_PIN = 32;
const int BREAD_BEAM = 33, FILL_BEAM = 17, PUMP = 23, START = 18, ESTOP = 19;

// ---- positions in mm from home: measure on your machine ----
const float X_BREAD = 20, X_SPREAD_A = 150, X_SPREAD_B = 240, X_FILL = 330, X_PRESS = 470, X_OUT = 540;
const float STEPS_MM = 80;                         // 3200 / (20 teeth x 2 mm)

AccelStepper axis(AccelStepper::DRIVER, STEP_PIN, DIR_PIN);
Servo breadServo, fillServo, pressServo;

enum State { IDLE, HOMING, TO_BREAD, PUSH, RETRACT, TO_SPREAD, SPREAD, TO_FILL,
             FILL, FILL_BACK, TO_PRESS, PRESS, RELEASE, TO_OUT, FAULT };
const char *NAMES[] = {"IDLE", "HOMING", "TO_BREAD", "PUSH", "RETRACT", "TO_SPREAD", "SPREAD", "TO_FILL",
             "FILL", "FILL_BACK", "TO_PRESS", "PRESS", "RELEASE", "TO_OUT", "FAULT"};
State state = IDLE;
uint32_t enteredAt = 0;
int slices = 0;
bool seen = false;                                 // did the beam break in this state?
String why;

uint32_t t() { return millis() - enteredAt; }
void go(State s) {
  state = s; enteredAt = millis(); seen = false;
  Serial.println(NAMES[s]);
}
void fault(const char *msg) {
  digitalWrite(PUMP, LOW);
  digitalWrite(EN_PIN, HIGH);                      // stepper off
  breadServo.detach(); fillServo.detach(); pressServo.detach();   // no pulses, no motion
  axis.setCurrentPosition(0);                      // position is no longer trusted
  why = msg;
  go(FAULT);
  Serial.println(why);
}
void parkServos() {
  breadServo.attach(13, 500, 2400);  breadServo.write(20);
  fillServo.attach(4, 500, 2400);    fillServo.write(20);
  pressServo.attach(16, 500, 2400);  pressServo.write(20);
}
void moveMm(float mm, float mmPerS) {
  axis.setMaxSpeed(mmPerS * STEPS_MM);
  axis.moveTo(lround(mm * STEPS_MM));
}
bool arrived() { return axis.distanceToGo() == 0; }

void setup() {
  Serial.begin(115200);
  pinMode(PUMP, OUTPUT);   digitalWrite(PUMP, LOW);
  pinMode(EN_PIN, OUTPUT); digitalWrite(EN_PIN, HIGH);
  for (int p : {HOME_PIN, BREAD_BEAM, FILL_BEAM, START, ESTOP}) pinMode(p, INPUT_PULLUP);
  parkServos();
  axis.setMaxSpeed(100 * STEPS_MM);
  axis.setAcceleration(250 * STEPS_MM);            // gentle, so the slice stays in place
}

void loop() {
  if (digitalRead(ESTOP) == HIGH && state != FAULT) fault("Emergency stop");

  switch (state) {
    case IDLE:
      if (digitalRead(START) == LOW) {
        slices = 0;
        digitalWrite(EN_PIN, LOW);
        go(HOMING);
      }
      break;

    case HOMING:                                   // LOW = switch not pressed yet
      axis.setSpeed(-25 * STEPS_MM);
      axis.runSpeed();
      if (digitalRead(HOME_PIN) == HIGH) {
        axis.setCurrentPosition(0);
        moveMm(X_BREAD, 80);
        go(TO_BREAD);
      } else if (t() > 30000) fault("Home switch not found");
      return;                                      // do not call run() while homing

    case TO_BREAD:
      if (arrived()) { breadServo.write(150); go(PUSH); }
      break;
    case PUSH:
      if (digitalRead(BREAD_BEAM) == LOW) seen = true;
      if (t() > 900) {
        breadServo.write(20);
        if (seen) { slices++; go(RETRACT); }
        else fault("No bread: magazine empty or jammed");
      }
      break;
    case RETRACT:
      if (t() > 700) {
        if (slices == 1) { moveMm(X_SPREAD_A, 80); go(TO_SPREAD); }
        else             { moveMm(X_PRESS, 80);    go(TO_PRESS); }
      }
      break;

    case TO_SPREAD:
      if (arrived()) { digitalWrite(PUMP, HIGH); moveMm(X_SPREAD_B, 20); go(SPREAD); }
      break;
    case SPREAD:                                   // the tray moves slowly under the nozzle
      if (arrived()) { digitalWrite(PUMP, LOW); moveMm(X_FILL, 80); go(TO_FILL); }
      else if (t() > 10000) fault("Spread took too long");
      break;

    case TO_FILL:
      if (arrived()) { fillServo.write(150); go(FILL); }
      break;
    case FILL:
      if (digitalRead(FILL_BEAM) == LOW) seen = true;
      if (t() > 900) {
        fillServo.write(20);
        if (seen) go(FILL_BACK); else fault("No filling");
      }
      break;
    case FILL_BACK:
      if (t() > 700) { moveMm(X_BREAD, 80); go(TO_BREAD); }   // back for slice two
      break;

    case TO_PRESS:
      if (arrived()) { pressServo.write(110); go(PRESS); }
      break;
    case PRESS:
      if (t() > 1500) { pressServo.write(20); go(RELEASE); }
      break;
    case RELEASE:
      if (t() > 800) { moveMm(X_OUT, 80); go(TO_OUT); }
      break;
    case TO_OUT:
      if (arrived()) { Serial.println("Enjoy"); go(IDLE); }
      break;

    case FAULT:                                    // clear the cause, release stop, press start
      if (t() > 1000 && digitalRead(ESTOP) == LOW && digitalRead(START) == LOW) { parkServos(); go(IDLE); }
      return;
  }
  axis.run();
}
`]],
tests:['Emergency stop during motion halts everything at once, and releasing it does not restart motion','An empty bread magazine gives a fault, not a sauce puddle','A pulled home switch wire stops homing instead of driving into the end','18 good sandwiches out of 20'],
faults:[['Two slices drop','Slot too high or bread too soft. Set the slot to 1.2 × slice thickness'],['Tray loses position','Acceleration too high, belt loose or driver current too low'],['Sauce drips after stopping','Run the pump backwards briefly with an H-bridge, or use a shorter tube'],['Servos twitch at start','Servo supply dips. Add capacitance and move them one after the other']],
next:['Weigh sauce with a load cell under the tray','Choose recipes from a phone page','Add a chilled filling magazine'],
warn:'Food safety: this machine does not cool food. Load it just before use, throw away leftovers and wash all contact parts after each session. Do not use ordinary 3D prints where food touches.'});

proj({id:'scanner',title:'3D room scanner',level:3,time:'2 weekends',cost:'$55',
sum:'A pan-tilt laser rangefinder that maps a room and gives you a point cloud file.',
what:`<p>Two servos aim a TF-Luna rangefinder across the room. Each reading becomes an x, y, z point. Download the CSV and open it in this app’s <a href="#/labs/viewer">cloud viewer</a> or in CloudCompare.</p><p>Expect walls, doors, columns and furniture with an error of a few centimetres. At room distances it does <b>not</b> resolve individual bars. The lab below shows why.</p>`,
learn:['4.3','10.3','10.4'],lab:'scan',
bom:[['ESP32 DevKit V1','1','$6'],['TF-Luna lidar module','1','$22'],['MG90S servos','2','$3 each'],['Pan-tilt bracket','1','$5'],['5 V 3 A supply or power bank','1','$10'],['470 µF capacitor','1','$0.30'],['Camera tripod','1','-']],
wiring:[['TF-Luna','pin 1, VCC 5 V','5V',''],['TF-Luna','pin 2, RXD','17','ESP32 TX'],['TF-Luna','pin 3, TXD','16','ESP32 RX, 3.3 V level'],['TF-Luna','pin 4, GND','GND',''],['TF-Luna','pin 5, mode','-','Leave open for serial mode'],['Pan servo','signal','13',''],['Tilt servo','signal','25',''],['Both servos','red','5V','470 µF across supply'],['Both servos','brown','GND','']],
power:'One 5 V 3 A supply feeds the servos, sensor and the ESP32’s 5V pin. Do not run the servos through the laptop’s USB port.',
steps:['Test the TF-Luna alone and print distances against a tape measure','Command both servos to 90°, then mount the bracket so that it looks straight ahead and level','Put the sensor’s front face as close as possible to both rotation axes','Fix the base to a tripod so nothing shakes','Upload, join the network Scanner, open http://192.168.4.1 and press Scan. It takes several minutes','Download the CSV, reconnect to your normal network if you wish, and open the cloud viewer','Compare the distance between two walls with a tape measure, then correct the scale and angle offsets'],
code:[['room_scanner.ino',String.raw`
#include <WiFi.h>
#include <WebServer.h>
#include <ESP32Servo.h>

const float PAN0 = 0, PAN1 = 180, TILT0 = 60, TILT1 = 140;   // servo degrees, 90 = level
const float STEP = 1.5;                                       // degrees between points
const uint32_t SETTLE_MS = 25;                                // wait after each small move
const int MAXP = 9000;

struct Pt { int16_t x, y, z; };                               // mm
Pt pts[MAXP];
int count = 0;
bool scanning = false;
float pan = PAN0, tilt = TILT0;
int dir = 1;
uint32_t movedAt = 0;
Servo sPan, sTilt;
WebServer server(80);

void aim(Servo &s, float deg) { s.writeMicroseconds(500 + deg / 180.0 * 1900); }

// TF-Luna frame: 59 59 distL distH strengthL strengthH tempL tempH checksum
bool readLidar(int &mm, int &strength) {
  static uint8_t f[9];
  static int n = 0;
  while (Serial2.available()) {
    uint8_t b = Serial2.read();
    if (n < 2 && b != 0x59) { n = 0; continue; }
    f[n++] = b;
    if (n == 9) {
      n = 0;
      uint8_t sum = 0;
      for (int i = 0; i < 8; i++) sum += f[i];
      if (sum != f[8]) continue;
      mm = (f[2] | f[3] << 8) * 10;                           // sensor reports cm
      strength = f[4] | f[5] << 8;
      return true;
    }
  }
  return false;
}

void store(int mm, int strength) {
  if (strength < 100 || strength == 65535 || mm < 200 || mm > 8000) return;   // unreliable
  if (count >= MAXP) return;
  float p = radians(pan - 90), e = radians(tilt - 90);
  pts[count++] = {(int16_t)(mm * cos(e) * cos(p)), (int16_t)(mm * cos(e) * sin(p)), (int16_t)(mm * sin(e))};
}

void nextAim() {                                              // back and forth: no long jumps
  pan += dir * STEP;
  if (pan > PAN1 || pan < PAN0) {
    dir = -dir;
    pan += dir * STEP;
    tilt += STEP;
    if (tilt > TILT1) { scanning = false; Serial.println("Scan complete"); return; }
    aim(sTilt, tilt);
  }
  aim(sPan, pan);
  movedAt = millis();
}

void setup() {
  Serial.begin(115200);
  Serial2.begin(115200, SERIAL_8N1, 16, 17);                  // RX, TX
  sPan.setPeriodHertz(50);  sPan.attach(13, 500, 2400);
  sTilt.setPeriodHertz(50); sTilt.attach(25, 500, 2400);
  aim(sPan, 90); aim(sTilt, 90);

  WiFi.softAP("Scanner", "change-me-123");
  server.on("/", []() {
    float done = scanning ? (tilt - TILT0) / (TILT1 - TILT0) * 100 : (count ? 100 : 0);
    server.send(200, "text/html",
      "<meta name=viewport content='width=device-width'><meta http-equiv=refresh content=5><h1>Scanner</h1><p>" +
      String(count) + " points, " + String(done, 0) + "%</p><p><a href=/scan>Scan</a></p><p><a href=/csv>Download CSV</a></p>");
  });
  server.on("/scan", []() {
    count = 0; pan = PAN0; tilt = TILT0; dir = 1;
    aim(sPan, pan); aim(sTilt, tilt);
    movedAt = millis() + 800;                                 // the first move is long
    scanning = true;
    server.sendHeader("Location", "/");
    server.send(303);
  });
  server.on("/csv", []() {
    server.sendHeader("Content-Disposition", "attachment; filename=scan.csv");
    server.setContentLength(CONTENT_LENGTH_UNKNOWN);
    server.send(200, "text/csv", "");
    String chunk = "x,y,z\n";
    for (int i = 0; i < count; i++) {
      chunk += String(pts[i].x) + "," + pts[i].y + "," + pts[i].z + "\n";
      if (chunk.length() > 1200) { server.sendContent(chunk); chunk = ""; }
    }
    if (chunk.length()) server.sendContent(chunk);
    server.sendContent("");
  });
  server.begin();
}

void loop() {
  server.handleClient();
  int mm, strength;
  bool fresh = readLidar(mm, strength);
  if (scanning && fresh && (int32_t)(millis() - movedAt) > (int32_t)SETTLE_MS) {
    store(mm, strength);
    nextAim();
  }
}
`]],
tests:['A flat wall looks flat, with scatter below about 30 mm','Room width agrees with a tape measure within 3%','Repeated scans from the same place overlap'],
faults:[['Walls curve or a double image appears','The sensor is not on the rotation axis, or the servo pulse range differs from 500 to 2400 µs'],['No points','Swap RX and TX. Mode pin must be open'],['Stripes shift between rows','Servo play. Scan in one direction only, or increase SETTLE_MS'],['Points missing on dark or shiny surfaces','Normal: too little light returns']],
next:['Replace servos with small steppers for 0.1° aim','Scan from two places and align the clouds in CloudCompare','Use an RPLIDAR on a tilting base for speed']});

proj({id:'rebar-cart',title:'Rebar spacing cart (מוטות זיון)',level:3,time:'2 to 3 weekends',cost:'$70',
sum:'Roll it along the top mat. It records the centre of each bar and flags spacing out of tolerance.',
what:`<p>This is the most useful site tool in the app. A measuring wheel gives position to a fraction of a millimetre. An inductive sensor switches as it passes over steel. The middle between switching on and off is the bar’s centre.</p>
<p>Why it is accurate: the sensor switches slightly early or late, but by the same amount at each similar bar. Spacing is a <b>difference</b> between positions, so this constant error cancels.</p>
<p>It ignores dust, water, sun and formwork, since it reacts only to metal.</p>`,
learn:['3.1','3.6','4.5','4.7','10.6'],
bom:[['ESP32 DevKit V1','1','$6'],['Rotary encoder, 600 pulses/rev, NPN open collector, A and B','1','$16'],['Measuring wheel with 200 mm circumference, rubber edge','1','$6'],['Inductive sensor LJ18A3-8-Z/BX (NPN, normally open, 8 mm)','1','$5'],['3S Li-ion pack with BMS (11.1 V) and matching charger','1','$20'],['Buck converter, 5 V 2 A','1','$3'],['4.7 kΩ resistors','3','$0.10'],['Straightedge or light aluminium channel, 2 m, as a rail','1','$10'],['Cart body and rollers','1','$8']],
wiring:[['Encoder','A','32','4.7 kΩ to 3V3'],['Encoder','B','33','4.7 kΩ to 3V3'],['Encoder','VCC','5V','Check the label: 5 to 24 V'],['Inductive sensor','black (output)','27','4.7 kΩ to 3V3. NPN only'],['Inductive sensor','brown','BAT+','6 to 36 V'],['Inductive sensor','blue','GND',''],['Button (new line)','one side','4','Other side to GND'],['Buck converter','OUT+ 5 V','5V',''],['All','GND','GND','']],
power:'3S pack → 2 A fuse → switch → sensor (direct) and buck converter (5 V for ESP32 and encoder).',
steps:['Before connecting the sensor to the ESP32, power it with its 4.7 kΩ pull-up to 3.3 V and measure the black wire: about 3.3 V in air, near 0 V beside steel. If you see battery voltage, you have a PNP type. Do not connect it','Test the encoder: 1 m along a tape measure must read 1000 mm. Adjust CIRC until it does','Mount the sensor facing down, 3 to 4 mm above the top of the upper bars','Check that it ignores the lower layer, which lies at least one bar diameter deeper','Lay the rail across the upper bars, along a line midway between two lower bars, so that no lower bar runs under the sensor','Press the button at the start, roll slowly and steadily to the end, below 0.3 m/s','Join the network RebarCart and open http://192.168.4.1','Compare ten spacings with a tape measure before trusting it'],
code:[['rebar_cart.ino',String.raw`
#include <WiFi.h>
#include <WebServer.h>

const int ENC_A = 32, ENC_B = 33, SENSOR = 27, BUTTON = 4;
const float CIRC = 200.0;                     // wheel circumference in mm: calibrate over 1 m
const float MM_PER_COUNT = CIRC / 1200.0;     // 600 pulses, both edges of A
const float MIN_WIDTH = 4.0;                  // shorter signals are tie wire or noise
const int MAXBARS = 200;

float designMm = 200, tolMm = 15;             // change on the web page
volatile long pos = 0;
volatile long edgeOn = 0, edgeOff = 0;
volatile bool gotBar = false, over = false;
float bars[MAXBARS];
int nBars = 0;
WebServer server(80);

void IRAM_ATTR onA() {                        // both edges of A, direction from B
  if (digitalRead(ENC_A) == digitalRead(ENC_B)) pos = pos + 1;
  else                                          pos = pos - 1;
}
void IRAM_ATTR onSensor() {                   // LOW = steel under the sensor
  if (digitalRead(SENSOR) == LOW) { if (!over) { edgeOn = pos; over = true; } }
  else if (over) { edgeOff = pos; over = false; gotBar = true; }
}

void report() {
  String h = "<!doctype html><meta name=viewport content='width=device-width'>"
             "<style>body{font:18px system-ui;margin:20px}td,th{padding:6px 14px;border-bottom:1px solid #ccc}.x{background:#f6d5c8;font-weight:700}</style>";
  h += "<h1>Rebar spacing</h1><form action=/set>Design <input name=d size=4 value=" + String(designMm, 0) +
       "> mm, tolerance <input name=t size=3 value=" + String(tolMm, 0) + "> mm <button>Set</button></form>";
  int bad = 0;
  float sum = 0;
  String rows;
  for (int i = 1; i < nBars; i++) {
    float s = bars[i] - bars[i - 1];
    bool out = fabs(s - designMm) > tolMm;
    bad += out;
    sum += s;
    rows += String(out ? "<tr class=x><td>" : "<tr><td>") + i + " to " + (i + 1) + "<td>" + String(s, 1) +
            "<td>" + String(s - designMm, 1) + (out ? "<td>CHECK" : "<td>ok");
  }
  h += "<p>" + String(nBars) + " bars";
  if (nBars > 1) h += ", mean " + String(sum / (nBars - 1), 1) + " mm, " + bad + " out of tolerance";
  h += "</p><table><tr><th>Bars<th>Spacing<th>Difference<th>" + rows + "</table>";
  h += "<p><a href=/>Refresh</a> | <a href=/csv>CSV</a> | <a href=/new>New line</a></p>";
  server.send(200, "text/html", h);
}

void newLine() {
  noInterrupts();
  pos = 0; gotBar = false; over = false;
  interrupts();
  nBars = 0;
}

void setup() {
  Serial.begin(115200);
  pinMode(ENC_A, INPUT_PULLUP); pinMode(ENC_B, INPUT_PULLUP);
  pinMode(SENSOR, INPUT_PULLUP); pinMode(BUTTON, INPUT_PULLUP);
  attachInterrupt(digitalPinToInterrupt(ENC_A), onA, CHANGE);
  attachInterrupt(digitalPinToInterrupt(SENSOR), onSensor, CHANGE);

  WiFi.softAP("RebarCart", "change-me-123");
  server.on("/", report);
  server.on("/new", []() { newLine(); server.sendHeader("Location", "/"); server.send(303); });
  server.on("/set", []() {
    designMm = server.arg("d").toFloat();
    tolMm = server.arg("t").toFloat();
    server.sendHeader("Location", "/");
    server.send(303);
  });
  server.on("/csv", []() {
    String c = "bar,position_mm,spacing_mm\n";
    for (int i = 0; i < nBars; i++)
      c += String(i + 1) + "," + String(bars[i], 1) + "," + (i ? String(bars[i] - bars[i - 1], 1) : String("")) + "\n";
    server.send(200, "text/csv", c);
  });
  server.begin();
}

void loop() {
  server.handleClient();
  if (digitalRead(BUTTON) == LOW) newLine();

  if (gotBar) {
    noInterrupts();
    long a = edgeOn, b = edgeOff;
    gotBar = false;
    interrupts();
    float width = fabs((b - a) * MM_PER_COUNT);
    float centre = fabs((a + b) / 2.0 * MM_PER_COUNT);
    bool isNew = nBars == 0 || centre - bars[nBars - 1] > 25;   // rolling back adds nothing
    if (width >= MIN_WIDTH && isNew && nBars < MAXBARS) {
      bars[nBars++] = centre;
      Serial.printf("Bar %d at %.1f mm, signal width %.1f mm\n", nBars, centre, width);
    }
  }
}
`]],
tests:['1 m by tape reads 1000 ± 2 mm','Five passes over the same ten bars repeat within ±2 mm','Tie wires do not create false bars','A bar moved by 25 mm on purpose is flagged'],
faults:[['Position counts down','Swap encoder wires A and B. The program accepts either direction, but keep one'],['Bars are missed','Sensor too high. Lower it to 3 mm above the bars'],['Extra bars appear','Sensor detects the lower layer, tie wire or laps. Raise it a little, or raise MIN_WIDTH'],['Lapped bars count as one','Expected: they touch. The large signal width in the log shows a lap']],
next:['Two sensors side by side to check bar skew','A second cart direction for the full mat','Store each line with location and time, and export a report'],
warn:'This is an aid to find places to re-measure. The formal reinforcement inspection remains with the responsible engineer. Do not walk on or roll over an unsecured mat.'});

proj({id:'rebar-map',title:'Rebar vision mapper',level:5,time:'2 to 4 months of evenings',cost:'$35, later $250+',
sum:'Object detection on an ESP32-S3 camera, then a depth camera and laptop for a 3D map of the reinforcement.',
what:`<p>This is the project from your original idea, split into phases that each give a usable result. The first two need only a camera board. The later ones need a computer, because dense 3D mapping is beyond any ESP32.</p>`,
learn:['10.1','10.2','10.4','10.5','10.6'],fig:['arch','Final architecture. Begin with the camera alone.'],lab:'viewer',
bom:[['ESP32-S3 camera board with OV2640 and 8 MB PSRAM (code uses the Freenove S3 WROOM CAM pins)','1','$18'],['Diffuse LED light','1','$10'],['Printed scale marker, matt, known size','4','-'],['Pole or trolley that holds the camera at a fixed height','1','$10'],['Phase 3: depth camera (RealSense D435i or OAK-D Lite)','1','$150 to 350'],['Phase 4: Raspberry Pi 5 or laptop on the rover','1','$90+']],
wiring:[['Camera','ribbon cable','-','Already connected on the board'],['Board','USB-C','-','Power and data']],
power:'USB power bank. The camera with Wi-Fi draws 300 to 500 mA.',
steps:['<b>Phase 1, collect.</b> Upload the camera server. Hold it at a fixed height, parallel to the mat, and take 200 photos of real reinforcement on different days. Ask permission on site and avoid photographing people','<b>Phase 1, label.</b> Mark every bar crossing. Keep one whole site apart as the test set','<b>Phase 2, train.</b> In Edge Impulse create an object detection project, 96 × 96 greyscale, FOMO model. Aim for recall above 90% on the test set','<b>Phase 2, run.</b> Export the Arduino library, open its ESP32 camera example and enter the pin list below','<b>Phase 2, measure.</b> At fixed height, calibrate mm per pixel with the marker. Distances between crossings give spacing in both directions','<b>Phase 3, 3D.</b> Record the mat with the depth camera in RTAB-Map on a laptop, moving slowly at 0.4 to 0.8 m from the steel. Export a PLY file','<b>Phase 3, analyse.</b> Open the PLY in the viewer below or in CloudCompare: fit the formwork plane, keep the slab of points above it and read bar positions','<b>Phase 4, automate.</b> Mount the camera on the autonomous car or on a rail along the formwork. The ESP32 drives and reports odometry, the computer maps','<b>Phase 5, compare with design.</b> Export the bar layout from Revit or Tekla, align it with the cloud and list deviations'],
code:[['camera_server.ino',String.raw`
// Board: ESP32S3 Dev Module.  Tools > PSRAM: OPI PSRAM
#include "esp_camera.h"
#include <WiFi.h>
#include <WebServer.h>
WebServer server(80);

bool startCamera() {
  camera_config_t c = {};
  c.ledc_channel = LEDC_CHANNEL_0; c.ledc_timer = LEDC_TIMER_0;
  // pins of Freenove ESP32-S3 WROOM CAM and ESP32-S3-EYE: check yours
  c.pin_pwdn = -1; c.pin_reset = -1; c.pin_xclk = 15;
  c.pin_sccb_sda = 4; c.pin_sccb_scl = 5;
  c.pin_d7 = 16; c.pin_d6 = 17; c.pin_d5 = 18; c.pin_d4 = 12;
  c.pin_d3 = 10; c.pin_d2 = 8;  c.pin_d1 = 9;  c.pin_d0 = 11;
  c.pin_vsync = 6; c.pin_href = 7; c.pin_pclk = 13;
  c.xclk_freq_hz = 20000000;
  c.pixel_format = PIXFORMAT_JPEG;
  c.frame_size = FRAMESIZE_SVGA;               // 800 x 600
  c.jpeg_quality = 10;                         // lower number = better image
  c.fb_count = 2;
  c.fb_location = CAMERA_FB_IN_PSRAM;
  c.grab_mode = CAMERA_GRAB_LATEST;
  return esp_camera_init(&c) == ESP_OK;
}

const char PAGE[] = R"HTML(
<!doctype html><meta name=viewport content="width=device-width">
<style>body{margin:0;background:#111;color:#fff;font:20px system-ui;text-align:center}img{width:100%}button{font:inherit;padding:16px 32px;margin:12px}</style>
<img id=i><br><button onclick="save()">Save photo</button><p id=n>0 saved</p>
<script>let k=0,url;
async function next(){try{const b=await(await fetch('/jpg?'+Date.now())).blob();if(url)URL.revokeObjectURL(url);url=URL.createObjectURL(b);i.src=url}catch(e){}setTimeout(next,150)}
function save(){const a=document.createElement('a');a.href=url;a.download='rebar_'+Date.now()+'.jpg';a.click();n.textContent=++k+' saved'}
next()</script>
)HTML";

void setup() {
  Serial.begin(115200);
  if (!startCamera()) { Serial.println("Camera failed: check PSRAM setting and pins"); while (true) delay(1000); }
  WiFi.softAP("RebarCam", "change-me-123");
  server.on("/", []() { server.send(200, "text/html", PAGE); });
  server.on("/jpg", []() {
    camera_fb_t *fb = esp_camera_fb_get();
    if (!fb) { server.send(503, "text/plain", "no frame"); return; }
    server.setContentLength(fb->len);
    server.send(200, "image/jpeg", "");
    server.client().write(fb->buf, fb->len);
    esp_camera_fb_return(fb);
  });
  server.begin();
}

void loop() { server.handleClient(); }
`]],
tests:['Phase 1: 200 sharp, labelled photos from at least three places','Phase 2: spacing agrees with a tape measure within ±10 mm on ten crossings','Phase 3: a flat formwork panel appears flat within ±8 mm','Phase 5: a bar removed on purpose appears in the report'],
faults:[['Camera failed','PSRAM not set to OPI, or pins for a different board'],['Model finds shadows','Add photos with hard shadows, and use the diffuse light'],['Spacing is wrong at the image edge','Lens distortion. Use only the middle 60% or calibrate the lens'],['3D map tears apart','Move more slowly, keep overlap high, and add AprilTags']],
next:['Try the free phone route first: record the same mat with a photogrammetry app','Learn ROS 2 for phase 4','Fuse cart measurements with the 3D map as control points'],
warn:'Not an inspection instrument. Always state measurement uncertainty and confirm deviations with a tape measure.'});
