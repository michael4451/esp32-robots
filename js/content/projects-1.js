/* wiring rows: [module, module pin, ESP32 pin, note]. Rows with a non-numeric ESP32 pin are power. */
proj({id:'first-light',title:'Site traffic light',level:1,time:'2 hours',cost:'$12',
sum:'Three LEDs and a button. A small build that teaches wiring, timing and state machines.',
what:`<p>A pedestrian crossing light: green until someone presses the button, then amber, red, and back. It is simple on purpose. The same structure of states and timers runs the sandwich maker later.</p>`,
learn:['1.1','1.4','2.2','2.3','3.4'],
bom:[['ESP32 DevKit V1','1','$6'],['Breadboard and jumper wires','1','$5'],['LEDs: red, amber, green','3','$0.30'],['220 Ω resistors','3','$0.10'],['Push button','1','$0.20']],
wiring:[['Red LED','long leg via 220 Ω','25','Short leg to GND'],['Amber LED','long leg via 220 Ω','26','Short leg to GND'],['Green LED','long leg via 220 Ω','27','Short leg to GND'],['Button','one side','32','Other side to GND'],['All','short legs, button','GND','Use the blue rail']],
power:'USB cable only.',
steps:['Place the ESP32 on the breadboard with one row of pins on each side of the centre gap','Connect GND to the blue rail and check it with the continuity beep','Wire one LED with its resistor and test it with the blink program, changing LED to 25','Add the other two LEDs and test each','Add the button','Upload the full program and press the button'],
code:[['traffic_light.ino',String.raw`
const int RED = 25, AMBER = 26, GREEN = 27, BUTTON = 32;

enum State { GO, WARN, STOP_, READY };
State state = GO;
uint32_t enteredAt = 0;
bool request = false;

void lights(bool r, bool a, bool g) {
  digitalWrite(RED, r); digitalWrite(AMBER, a); digitalWrite(GREEN, g);
}
void go(State s) { state = s; enteredAt = millis(); }

void setup() {
  pinMode(RED, OUTPUT); pinMode(AMBER, OUTPUT); pinMode(GREEN, OUTPUT);
  pinMode(BUTTON, INPUT_PULLUP);
}

void loop() {
  if (digitalRead(BUTTON) == LOW) request = true;    // remembered until served
  uint32_t t = millis() - enteredAt;

  switch (state) {
    case GO:                                         // at least 5 s of green
      lights(0, 0, 1);
      if (request && t > 5000) go(WARN);
      break;
    case WARN:
      lights(0, 1, 0);
      if (t > 2000) go(STOP_);
      break;
    case STOP_:
      lights(1, 0, 0);
      request = false;
      if (t > 6000) go(READY);
      break;
    case READY:
      lights(1, 1, 0);
      if (t > 1500) go(GO);
      break;
  }
}
`]],
tests:['Pressing during green changes the light only after the 5 s minimum','Pressing five times quickly has the same effect as once','With no press the light stays green'],
faults:[['An LED never lights','Turn it round: the long leg faces the resistor. Check the resistor is in the same column'],['Button triggers by itself','INPUT_PULLUP is missing, or the button is rotated by 90°'],['Red is very dim','Resistor value is too high: check colour bands or measure it']],
next:['Add a buzzer for the crossing phase','Add a second traffic light that is never green at the same time']});

proj({id:'vibration',title:'Floor vibration and tilt meter',level:2,time:'1 day',cost:'$15',
sum:'Shows live tilt, peak acceleration and dominant frequency of a floor or beam on your phone.',
what:`<p>Place the box on a floor, footbridge or staircase, jump once, and read its dominant frequency between 1 and 25 Hz. You know what the result should be from hand calculation, so this project lets you check the sensor against theory.</p>
<p>The MPU6050 noise limits it to vibration you can feel, above about 10 mg. Compare it with a hand calculation, not with code limits.</p>`,
learn:['4.2','4.4','4.6','9.1'],
bom:[['ESP32 DevKit V1','1','$6'],['MPU6050 module (GY-521)','1','$4'],['Heavy metal plate or small steel block as a base','1','-'],['USB power bank','1','-']],
wiring:[['MPU6050','VCC','3V3',''],['MPU6050','GND','GND',''],['MPU6050','SDA','21',''],['MPU6050','SCL','22','']],
power:'USB power bank. Some switch off at low current. If yours does, use one with a low-current mode.',
steps:['Run the I²C scan from lesson 4.2 and confirm address 0x68','Glue or screw the sensor rigidly to the steel base, chip side up','Upload the program and join the Wi-Fi network VibroMeter','Open http://192.168.4.1','Lay the box on its side and check that tilt changes by 90°','Test on a wooden plank supported at both ends: tap it and compare the frequency with your calculation'],
code:[['vibration.ino',String.raw`
#include <Wire.h>
#include <WiFi.h>
#include <WebServer.h>

const int IMU = 0x68;
const int N = 256;                 // samples per block
const float FS = 100;              // samples per second, so a block is 2.56 s
float buf[N];
int n = 0;
float peakMg = 0, rmsMg = 0, domHz = 0, tiltDeg = 0;
uint32_t nextUs;
WebServer server(80);

const char PAGE[] = R"HTML(
<!doctype html><meta name=viewport content="width=device-width">
<style>body{font:20px system-ui;margin:24px;background:#10281f;color:#fff}b{font-size:44px;display:block}</style>
<p>Dominant frequency<b id=f></b><p>Peak<b id=p></b><p>RMS<b id=r></b><p>Tilt from vertical<b id=t></b>
<script>setInterval(async()=>{try{const d=await(await fetch('/data')).json();
f.textContent=d.f.toFixed(1)+' Hz';p.textContent=d.p.toFixed(0)+' mg';
r.textContent=d.r.toFixed(1)+' mg';t.textContent=d.t.toFixed(1)+' deg'}catch(e){}},700)</script>
)HTML";

void writeReg(uint8_t reg, uint8_t val) {
  Wire.beginTransmission(IMU); Wire.write(reg); Wire.write(val); Wire.endTransmission();
}
int16_t read16() { int hi = Wire.read(); int lo = Wire.read(); return (int16_t)((hi << 8) | lo); }

void analyse() {
  float mean = 0;
  for (int i = 0; i < N; i++) mean += buf[i] / N;
  float sum = 0, peak = 0;
  for (int i = 0; i < N; i++) {
    buf[i] -= mean;                              // remove gravity
    sum += buf[i] * buf[i];
    peak = max(peak, (float)fabs(buf[i]));
  }
  rmsMg = sqrt(sum / N) * 1000;
  peakMg = peak * 1000;

  float best = 0;                                // discrete Fourier transform, 1 to 25 Hz
  for (int k = 3; k <= 64; k++) {
    float re = 0, im = 0;
    for (int i = 0; i < N; i++) {
      float w = 0.5 - 0.5 * cos(2 * PI * i / (N - 1));       // Hann window
      re += w * buf[i] * cos(2 * PI * k * i / N);
      im += w * buf[i] * sin(2 * PI * k * i / N);
    }
    float power = re * re + im * im;
    if (power > best) { best = power; domHz = k * FS / N; }  // resolution 0.39 Hz
  }
}

void setup() {
  Serial.begin(115200);
  Wire.begin(21, 22, 400000);
  writeReg(0x6B, 0);                             // wake up
  writeReg(0x1A, 3);                             // 44 Hz low-pass filter, against aliasing
  WiFi.softAP("VibroMeter", "change-me-123");
  server.on("/", []() { server.send(200, "text/html", PAGE); });
  server.on("/data", []() {
    char s[96];
    snprintf(s, sizeof(s), "{\"f\":%.2f,\"p\":%.1f,\"r\":%.2f,\"t\":%.2f}", domHz, peakMg, rmsMg, tiltDeg);
    server.send(200, "application/json", s);
  });
  server.begin();
  nextUs = micros();
}

void loop() {
  if ((int32_t)(micros() - nextUs) >= 0) {
    nextUs += 1000000 / (uint32_t)FS;
    Wire.beginTransmission(IMU); Wire.write(0x3B); Wire.endTransmission(false);
    Wire.requestFrom(IMU, 6);
    float ax = read16() / 16384.0, ay = read16() / 16384.0, az = read16() / 16384.0;
    tiltDeg += 0.05 * (atan2(sqrt(ax * ax + ay * ay), az) * 57.2958 - tiltDeg);
    buf[n++] = az;
    if (n == N) { analyse(); n = 0; nextUs = micros(); }
  } else {
    server.handleClient();
  }
}
`]],
tests:['On a table at rest, RMS stays below about 5 mg','Tapping a simply supported plank gives a repeatable frequency within 0.4 Hz','Frequency falls when you add mass in the middle of the plank'],
faults:[['Frequency jumps at rest','Normal: with no signal it reports the highest noise. Read it only when RMS rises'],['All values are zero','Run the I²C scan and check SDA and SCL'],['Frequency reads low for fast vibration','Signals above 25 Hz are outside the search range. Raise the 64 limit up to 100 and the filter setting accordingly']],
next:['Swap in an ADXL355 for low-level structural vibration','Log to an SD card with time stamps','Use three boxes with ESP-NOW to estimate mode shapes']});

proj({id:'maturity',title:'Concrete maturity logger',level:2,time:'1 day + curing',cost:'$20',
sum:'Buried temperature probes estimate early strength gain, using the Nurse-Saul maturity method.',
what:`<p>Concrete gains strength with time and temperature together. The Nurse-Saul method adds up temperature above a datum over time:</p>${Q('M = Σ (T − T0) × Δt        T0 is often taken as 0 °C or −10 °C')}<p>With a calibration curve from cubes of <b>the same mix</b>, maturity gives an estimate of strength. This is an established method, described for example in ASTM C1074. It is an ideal first sensor project for you, because you can judge the result.</p>`,
learn:['4.1','3.3','9.1','9.3'],
bom:[['ESP32 DevKit V1','1','$6'],['DS18B20 waterproof probe, 1 to 3 m cable','3','$2 each'],['4.7 kΩ resistor','1','$0.05'],['IP65 box with cable glands','1','$5'],['USB power bank or 5 V supply','1','-']],
wiring:[['DS18B20 (all three)','red (VDD)','3V3',''],['DS18B20 (all three)','black (GND)','GND',''],['DS18B20 (all three)','yellow (DATA)','4','4.7 kΩ from DATA to 3V3']],
power:'About 1 W with Wi-Fi on. A 10 Ah power bank gives roughly one to two days, so use a 5 V supply for longer curing.',
steps:['Connect one probe and read a sensible room temperature','Test all probes in ice water: each should read close to 0 °C. Note the offset of each','Put two probes in the element, one near the core and one near the surface, tied to reinforcement but not touching it. Leave one in the air','Fix the cable so it survives pouring and vibration. The probe stays in the concrete','Start logging at the time of pouring','Download the data from http://192.168.4.1/csv'],
code:[['maturity.ino',String.raw`
#include <WiFi.h>
#include <WebServer.h>
#include <OneWire.h>
#include <DallasTemperature.h>
#include <Preferences.h>

const float DATUM = 0.0;                    // T0 in deg C: use the value of your calibration
const uint32_t STEP_MS = 10UL * 60 * 1000;  // one record every 10 minutes
const int MAXREC = 2100;                    // about 14 days
OneWire bus(4);
DallasTemperature probes(&bus);
WebServer server(80);
Preferences prefs;

struct Rec { int16_t t[3]; };               // hundredths of a degree
Rec logBuf[MAXREC];
int count = 0, nProbes = 0;
float maturity[3] = {0, 0, 0};              // deg C x hours
uint32_t last = 0;

void record() {
  probes.requestTemperatures();
  Rec r;
  for (int i = 0; i < 3; i++) {
    float c = i < nProbes ? probes.getTempCByIndex(i) : NAN;
    if (isnan(c) || c < -50) { r.t[i] = -9999; continue; }     // disconnected probe
    r.t[i] = c * 100;
    if (count > 0 && c > DATUM) maturity[i] += (c - DATUM) * STEP_MS / 3600000.0;
  }
  if (count < MAXREC) logBuf[count++] = r;
  prefs.putBytes("m", maturity, sizeof(maturity));             // survives a power cut
}

void setup() {
  Serial.begin(115200);
  probes.begin();
  nProbes = min((int)probes.getDeviceCount(), 3);
  Serial.printf("%d probes found\n", nProbes);
  prefs.begin("maturity", false);
  prefs.getBytes("m", maturity, sizeof(maturity));

  WiFi.softAP("Maturity", "change-me-123");
  server.on("/", []() {
    String h = "<meta name=viewport content='width=device-width'><meta http-equiv=refresh content=30><h1>Maturity</h1>";
    for (int i = 0; i < nProbes; i++) {
      float t = count ? logBuf[count - 1].t[i] / 100.0 : NAN;
      h += "<p>Probe " + String(i + 1) + ": " + String(t, 1) + " C, " + String(maturity[i], 0) + " C.h</p>";
    }
    h += "<p>" + String(count) + " records. <a href=/csv>Download CSV</a></p>";
    h += "<form method=post action=/reset><button>Start new pour</button></form>";
    server.send(200, "text/html", h);
  });
  server.on("/csv", []() {
    server.setContentLength(CONTENT_LENGTH_UNKNOWN);
    server.send(200, "text/csv", "");
    server.sendContent("hours,probe1,probe2,probe3\n");
    char line[64];
    for (int i = 0; i < count; i++) {
      snprintf(line, sizeof(line), "%.3f,%.2f,%.2f,%.2f\n", i * (STEP_MS / 3600000.0),
               logBuf[i].t[0] / 100.0, logBuf[i].t[1] / 100.0, logBuf[i].t[2] / 100.0);
      server.sendContent(line);
    }
    server.sendContent("");
  });
  server.on("/reset", HTTP_POST, []() {
    count = 0;
    for (float &m : maturity) m = 0;
    record();
    last = millis();
    server.sendHeader("Location", "/");
    server.send(303);
  });
  server.begin();
  record();
  last = millis();
}

void loop() {
  server.handleClient();
  if (millis() - last >= STEP_MS) { last += STEP_MS; record(); }
}
`]],
tests:['Ice water gives 0 ± 0.5 °C on each probe','A constant 20 °C for 24 hours gives about 480 °C·h with a datum of 0 °C','After unplugging and reconnecting, maturity continues from the saved value'],
faults:[['Temperature −99.99 in the file','A probe is disconnected or its cable is damaged'],['No probes found','The 4.7 kΩ resistor is missing or on the wrong wire'],['Probe order changes','Order follows the internal serial number. Mark each one by warming it in your hand']],
next:['Calibrate with your own cubes at 1, 3, 7 and 28 days','Alarm when the core to surface difference exceeds 20 °C','Send data through MQTT to your office'],
warn:'Decisions about striking formwork or post-tensioning need a calibrated method accepted by the responsible engineer. Treat this device as an additional source of information.'});

proj({id:'wifi-car',title:'Phone-controlled car',level:2,time:'1 weekend',cost:'$45',
sum:'Two driven wheels, a caster and a joystick on your phone. The base for every mobile robot here.',
what:`<p>The car creates its own Wi-Fi network. Your phone shows a joystick. Release it, lose the signal or lock the phone, and the car stops.</p>`,
learn:['2.4','5.2','5.3','6.2','9.1'],fig:['diff','Differential drive layout. Put the battery near the driven wheels for traction.'],
bom:[['ESP32 DevKit V1','1','$6'],['Two-wheel chassis with TT gear motors and caster','1','$15'],['TB6612FNG driver module','1','$5'],['2S Li-ion pack with BMS, 2 Ah or more, and matching charger','1','$18'],['Buck converter, 5 V 3 A','1','$4'],['Fuse holder with 5 A fuse','1','$1'],['Switch, 470 µF 16 V capacitor, two 100 nF capacitors','1 set','$2'],['Resistors 100 kΩ, 33 kΩ, 10 kΩ','1 each','$0.10']],
wiring:[['TB6612','PWMA','25','Left motor speed'],['TB6612','AIN1','26',''],['TB6612','AIN2','27',''],['TB6612','PWMB','33','Right motor speed'],['TB6612','BIN1','18',''],['TB6612','BIN2','19',''],['TB6612','STBY','23','10 kΩ to GND'],['TB6612','VCC','3V3','Logic supply'],['TB6612','VM','BAT+','After fuse and switch. 470 µF to GND'],['TB6612','GND','GND',''],['Battery divider','100k / 33k midpoint','32','Top of 100k to BAT+, bottom of 33k to GND'],['Buck converter','OUT+ 5 V','5V','Set to 5.0 V before connecting']],
power:'Battery → fuse → switch → splits to TB6612 VM and buck input. Motors connect to AO1/AO2 and BO1/BO2. All grounds meet at the driver’s GND. Unplug the buck from the ESP32 5V pin while programming by USB.',
steps:['Assemble the chassis with motors, wheels and caster','Solder a 100 nF capacitor across each motor’s terminals','Set the buck converter to 5.0 V with the multimeter','Wire the power path. Check for shorts. Measure 5 V at the output','Wire the driver according to the table','Put the car on a block with its wheels in the air','Upload, join the network RobotCar, open http://192.168.4.1','If one wheel turns the wrong way, swap that motor’s two wires','Test the dead-man stop: move the joystick, then switch off the phone’s Wi-Fi. The wheels must stop at once','Drive on the floor'],
code:[['wifi_car.ino',String.raw`
#include <WiFi.h>
#include <WebServer.h>

const int STBY = 23, VBAT = 32;
const int MAXPWM = 180;                 // of 255: about 6 V from a full 8.4 V battery
const uint32_t DEADMAN_MS = 400;

struct Motor {
  int pwm, in1, in2;
  void begin() {
    pinMode(in1, OUTPUT); pinMode(in2, OUTPUT);
    ledcAttach(pwm, 20000, 8);
    drive(0);
  }
  void drive(int s) {                   // -255..255
    s = constrain(s, -MAXPWM, MAXPWM);
    digitalWrite(in1, s > 0);
    digitalWrite(in2, s < 0);
    ledcWrite(pwm, abs(s));
  }
};
Motor left = {25, 26, 27}, right = {33, 18, 19};

WebServer server(80);
int wantL = 0, wantR = 0;               // from the phone
int nowL = 0, nowR = 0;                 // after ramping
uint32_t lastCmd = 0, lastTick = 0;

const char PAGE[] = R"HTML(
<!doctype html><meta name=viewport content="width=device-width,user-scalable=no">
<style>body{margin:0;background:#0a1c16;color:#fff;font:18px system-ui;text-align:center;touch-action:none}
#pad{width:80vmin;height:80vmin;margin:5vmin auto;border-radius:50%;background:#17412f;position:relative;touch-action:none}
#k{width:24vmin;height:24vmin;border-radius:50%;background:#eba36c;position:absolute;left:28vmin;top:28vmin}</style>
<p>Battery <span id=v>-</span> V <span id=s></span></p><div id=pad><div id=k></div></div>
<script>
let x=0,y=0,busy=false;
function set(e){const r=pad.getBoundingClientRect(),h=r.width/2;x=(e.clientX-r.left-h)/h;y=(h-(e.clientY-r.top))/h;
 const m=Math.hypot(x,y);if(m>1){x/=m;y/=m}k.style.transform='translate('+x*h*.7+'px,'+(-y*h*.7)+'px)'}
function stop(){x=y=0;k.style.transform=''}
pad.onpointerdown=e=>{pad.setPointerCapture(e.pointerId);set(e)};
pad.onpointermove=e=>{if(e.buttons)set(e)};
pad.onpointerup=pad.onpointercancel=stop;document.onvisibilitychange=stop;
setInterval(async()=>{if(busy)return;busy=true;
 const l=Math.round(180*(y+x*.6)),r=Math.round(180*(y-x*.6));
 try{const c=new AbortController();setTimeout(()=>c.abort(),350);
  v.textContent=await(await fetch('/d?l='+l+'&r='+r,{signal:c.signal})).text();s.textContent=''}
 catch(e){s.textContent='- no link'}busy=false},100);
</script>)HTML";

float batteryVolts() {
  uint32_t mv = 0;
  for (int i = 0; i < 8; i++) mv += analogReadMilliVolts(VBAT);
  return mv / 8 / 1000.0 * 133.0 / 33.0;
}

int ramp(int now, int want, int step) { return now + constrain(want - now, -step, step); }

void setup() {
  Serial.begin(115200);
  pinMode(STBY, OUTPUT);
  digitalWrite(STBY, LOW);
  left.begin(); right.begin();
  WiFi.softAP("RobotCar", "change-me-123");
  server.on("/", []() { server.send(200, "text/html", PAGE); });
  server.on("/d", []() {
    wantL = server.arg("l").toInt();
    wantR = server.arg("r").toInt();
    lastCmd = millis();
    server.send(200, "text/plain", String(batteryVolts(), 1));
  });
  server.begin();
  digitalWrite(STBY, HIGH);
}

void loop() {
  server.handleClient();
  if (millis() - lastTick >= 20) {
    lastTick = millis();
    if (millis() - lastCmd > DEADMAN_MS) wantL = wantR = nowL = nowR = 0;   // no command: stop
    nowL = ramp(nowL, wantL, 15);
    nowR = ramp(nowR, wantR, 15);
    left.drive(nowL);
    right.drive(nowR);
  }
}
`]],
tests:['Wheels stop within half a second when the phone’s Wi-Fi is switched off','Battery reading agrees with the multimeter within 0.2 V','Driver chip stays below about 60 °C after 5 minutes'],
faults:[['Nothing moves','STBY low, or VM has no voltage'],['ESP32 restarts when driving','Capacitor missing, thin wires, or weak battery. See lesson 1.5'],['Car curves','Normal without encoders. The next project corrects it'],['Page does not load','Phone switched to mobile data. Disable it for the test']],
next:['Add a camera board for a live view','Build a hand-held ESP-NOW remote','Continue with the autonomous car']});

proj({id:'auto-car',title:'Autonomous car',level:3,time:'2 weekends',cost:'+$15 on the car',
sum:'Drives straight using encoders, sees obstacles, turns by a measured angle and tracks its position.',
what:`<p>It uses the same car with three new senses: two wheel encoders and a forward distance sensor. Instead of a speed loop it tells each wheel where it <b>should be</b> at this moment, like a moving target, and corrects the gap. This works well even with coarse 5 mm encoder ticks.</p>`,
learn:['4.3','4.5','8.1','8.2','8.4','11.2'],fig:['pid','Each wheel has its own loop of this kind.'],
bom:[['Complete phone-controlled car','1','-'],['Slotted encoder sensors (LM393) and 20-slot discs','2','$2 each'],['VL53L0X distance sensor','1','$5'],['Small mounting bracket','1','-']],
wiring:[['TB6612','PWMA','25','As in the phone-controlled car'],['TB6612','AIN1','26',''],['TB6612','AIN2','27',''],['TB6612','PWMB','33',''],['TB6612','BIN1','18',''],['TB6612','BIN2','19',''],['TB6612','STBY','23',''],['Left encoder','D0','34','VCC to 3V3'],['Right encoder','D0','35','VCC to 3V3'],['VL53L0X','SDA','21',''],['VL53L0X','SCL','22',''],['VL53L0X, encoders','VCC','3V3',''],['All','GND','GND',''],['Start button','one side','4','Other side to GND']],
power:'Same as the phone-controlled car.',
steps:['Mount discs and sensors so each disc turns freely in its slot','Test the encoders with the counter from lesson 3.6: one wheel turn should give 40 counts','Mount the distance sensor at the front, 5 to 8 cm above the floor and level','Enter your wheel diameter, track and counts at the top of the program','Test on a block first: press start, both wheels should turn forward','Hold a hand in front of the sensor: the wheels should reverse, then turn','Test on the floor and calibrate with a 2 m straight run'],
code:[['auto_car.ino',String.raw`
#include <Wire.h>
#include <VL53L0X.h>

// ---- measure these on your car ----
const float WHEEL_DIA = 65.0, TRACK = 130.0;     // mm
const int   TICKS_REV = 40;                      // 20 slots, both edges
const float CRUISE = 220;                        // mm/s
const float FEEDFWD = 0.45, KP = 3.0;            // PWM per mm/s, PWM per mm
const int   MAXPWM = 180;
const float MM_TICK = PI * WHEEL_DIA / TICKS_REV;

const int STBY = 23, START = 4;
enum State { WAIT, DRIVE, BACK, TURN, FAULT };
VL53L0X tof;

struct Wheel {
  int pwm, in1, in2;
  volatile long ticks;                           // signed
  volatile int dir;                              // direction we command
  float target;                                  // where the wheel should be, mm
  float rate;                                    // mm/s

  void begin() {
    pinMode(in1, OUTPUT); pinMode(in2, OUTPUT);
    ledcAttach(pwm, 20000, 8);
  }
  float pos() { return ticks * MM_TICK; }
  void raw(int s) {
    s = constrain(s, -MAXPWM, MAXPWM);
    if (s != 0) dir = s > 0 ? 1 : -1;
    digitalWrite(in1, s > 0); digitalWrite(in2, s < 0);
    ledcWrite(pwm, abs(s));
  }
  void control(float dt) {
    target += rate * dt;
    raw(rate * FEEDFWD + KP * (target - pos()));
  }
  void hold() { raw(0); rate = 0; target = pos(); }
};
Wheel L = {25, 26, 27, 0, 1, 0, 0};
Wheel R = {33, 18, 19, 0, 1, 0, 0};
void IRAM_ATTR isrL() { L.ticks = L.ticks + L.dir; }
void IRAM_ATTR isrR() { R.ticks = R.ticks + R.dir; }

float x = 0, y = 0, th = 0, lastL = 0, lastR = 0;
void odometry() {
  float l = L.pos(), r = R.pos();
  float d = ((l - lastL) + (r - lastR)) / 2, dth = ((r - lastR) - (l - lastL)) / TRACK;
  x += d * cos(th + dth / 2); y += d * sin(th + dth / 2); th += dth;
  lastL = l; lastR = r;
}

State state = WAIT;
uint32_t enteredAt = 0;
float startL = 0, startR = 0;
int turnSide = 1;

void go(State s) {
  L.hold(); R.hold();
  startL = L.pos(); startR = R.pos();
  state = s; enteredAt = millis();
}
void rates(float l, float r) { L.rate = l; R.rate = r; }

void setup() {
  Serial.begin(115200);
  pinMode(STBY, OUTPUT); digitalWrite(STBY, LOW);
  pinMode(START, INPUT_PULLUP);
  pinMode(34, INPUT); pinMode(35, INPUT);
  L.begin(); R.begin();
  attachInterrupt(digitalPinToInterrupt(34), isrL, CHANGE);
  attachInterrupt(digitalPinToInterrupt(35), isrR, CHANGE);
  Wire.begin(21, 22);
  tof.setTimeout(60);
  if (!tof.init()) { Serial.println("Distance sensor missing"); while (true) delay(1000); }
  tof.startContinuous(20);
  digitalWrite(STBY, HIGH);
}

void loop() {
  static uint32_t last = millis(), lastOk = millis(), lastPrint = 0;
  static int dist = 9999;
  uint32_t now = millis();
  if (now - last < 20) return;
  float dt = (now - last) / 1000.0;
  last = now;

  int mm = tof.readRangeContinuousMillimeters();
  if (!tof.timeoutOccurred()) { dist = mm; lastOk = now; }
  odometry();
  bool moving = (state == DRIVE || state == BACK || state == TURN);

  if (moving && now - lastOk > 300) { Serial.println("Sensor lost"); go(FAULT); }
  float lag = max(fabs(L.target - L.pos()), fabs(R.target - R.pos()));
  if (moving && lag > 80) { Serial.println("Wheel blocked"); go(FAULT); }

  switch (state) {
    case WAIT:
    case FAULT:
      if (digitalRead(START) == LOW && now - enteredAt > 1000) go(DRIVE);
      break;
    case DRIVE:
      rates(CRUISE, CRUISE);
      if (dist < 250) go(BACK);
      break;
    case BACK:
      rates(-CRUISE / 2, -CRUISE / 2);
      if (startL - L.pos() > 100) { turnSide = -turnSide; go(TURN); }
      break;
    case TURN: {                                 // 90 degrees: arc = angle x track / 2
      rates(-turnSide * CRUISE / 2, turnSide * CRUISE / 2);
      float turned = (fabs(L.pos() - startL) + fabs(R.pos() - startR)) / 2;
      if (turned > PI / 2 * TRACK / 2) go(DRIVE);
      break;
    }
  }
  if (state == WAIT || state == FAULT) { L.raw(0); R.raw(0); }
  else { L.control(dt); R.control(dt); }

  if (now - lastPrint > 200) {
    lastPrint = now;
    Serial.printf("%d  x=%.0f y=%.0f th=%.0f  dist=%d lag=%.0f\n", state, x, y, th * 57.3, dist, lag);
  }
}
`]],
tests:['A 2 m run ends within 5 cm of a straight line','Blocking a wheel by hand stops the car in under a second','Covering or unplugging the sensor stops the car','Four 90° turns bring it back to within about 15° of the starting direction'],
faults:[['Stops at once with “Wheel blocked”','Encoder not counting, or FEEDFWD too low for your motors. Raise it in steps of 0.1'],['Wheels jerk','KP too high. Try 1.5'],['Runs away at full speed','Encoder of that wheel is not counting, or left and right are swapped'],['Sees obstacles everywhere','Sensor tilted down and seeing the floor. Tilt it up a little']],
next:['Follow a wall with a second sensor on the side','Send x, y to a phone and draw the path','Add an RPLIDAR and a Raspberry Pi for real mapping']});
