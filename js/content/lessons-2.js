mod(4,'Sensing','Turning the physical world into numbers you can trust.');
mod(5,'Motion','Motors, drivers, gears, and how to size them.');
mod(6,'Power','Batteries, converters, fuses and quiet wiring.');
mod(7,'Structure at small scale','Your home ground, with a few surprises.');

les('4.1','Choosing a sensor',8,'Data sheets advertise resolution. What you need is accuracy, field of view and rate.',`
${T(['Term','Meaning','Trap'],['Range','Smallest to largest value','Maximum range is quoted for a white target indoors'],['Resolution','Smallest step it can display','1 mm resolution does not mean 1 mm accuracy'],['Accuracy','Difference from the true value','Often ±3% or ±30 mm, whichever is larger'],['Repeatability','Scatter when nothing changes','Can be reduced by averaging. A constant offset cannot'],['Field of view','Width of the area it averages over','Decides whether it can see a 12 mm bar'],['Rate','Readings per second','Limits how fast you can move'])}
<h2>Choose backwards from the decision</h2><p>Suppose you must decide whether rebar spacing is within ±15 mm. A common rule is to measure about 5 to 10 times finer than the tolerance, so you need an error of 2 to 3 mm. That rules out ultrasonic sensors immediately, and also most cheap time-of-flight sensors.</p>
${N('You would not check a 3 mm deflection limit with a tape measure read from across the room. The same judgement applies here, and it saves more projects than any clever software.')}
<h2>What it plugs into</h2><p>Check three lines on the seller’s page: supply voltage (3.3 or 5 V), signal voltage (must be 3.3 V or reduced), and interface (digital, analog, I²C, SPI, UART).</p>`,
[['A sensor has 1 mm resolution and ±30 mm accuracy. Can it verify a ±15 mm tolerance?',['Yes, 1 mm is fine enough','No, its error is larger than the tolerance','Only in the dark'],1,'Fine steps do not help if the whole scale is shifted.']]);

les('4.2','How sensors talk: I²C, SPI, UART',9,'Three wiring conventions cover almost every module you will buy.',`
${T(['','I²C','SPI','UART (serial)'],['Wires','2, shared by all','3 shared + 1 per device','2 per device, crossed'],['Speed','Low to medium','High','Medium'],['Typical use','Distance, IMU, small displays','Colour displays, SD cards','GPS, TF-Luna lidar, computers'],['ESP32 pins','SDA 21, SCL 22','18, 19, 23 + any CS','RX 16, TX 17'],['Common failure','Wrong address, missing pull-ups, long wires','Wrong CS pin','RX and TX not crossed'])}
${F('i2c','Every I²C device listens on the same two wires and answers only to its own address.')}
<h2>Always run a scan first</h2><p>Before using an I²C sensor’s library, ask the bus who is present. If your sensor is missing here, no library will find it.</p>
${C(String.raw`
#include <Wire.h>

void setup() {
  Serial.begin(115200);
  Wire.begin(21, 22);                 // SDA, SCL
}

void loop() {
  int found = 0;
  for (int a = 1; a < 127; a++) {
    Wire.beginTransmission(a);
    if (Wire.endTransmission() == 0) { Serial.printf("Found 0x%02X\n", a); found++; }
  }
  if (!found) Serial.println("Nothing answered: check power, SDA and SCL");
  delay(3000);
}
`,'i2c_scan.ino')}
<p>Common addresses: VL53L0X <code>0x29</code>, MPU6050 <code>0x68</code>, OLED display <code>0x3C</code>, PCA9685 servo board <code>0x40</code>. Keep I²C wires under about 30 cm. Two identical sensors share an address, so hold one in reset and give the other a new address at start-up, or add a TCA9548A multiplexer.</p>`,
[['An I²C scan shows nothing. What do you check first?',['The library version','Power, ground, and whether SDA and SCL are swapped','Wi-Fi password'],1,'The scan tests only wiring and power, so the fault must be there.']]);

les('4.3','Measuring distance',10,'Each type fails in its own way. Pick the failure you can live with.',`
${T(['Sensor','Range','Beam','Good for','Fails on'],
['HC-SR04 ultrasonic','2 cm to 4 m','about 15 to 30°','Large flat obstacles, glass','Soft or angled surfaces, thin bars'],
['VL53L0X / VL53L1X laser time-of-flight','up to 1.2 m / 4 m','25 to 27°','Obstacle avoidance, level','Sunlight, small targets'],
['VL53L5CX','4 m','8 × 8 zones over 45°','Coarse depth image','Sunlight, detail'],
['TF-Luna','0.2 to 8 m','2°','Room scanning','Bars thinner than the beam'],
['RPLIDAR A1 / LD19','12 m','below 1°, 360° sweep','2D floor maps','Glass, black surfaces, one plane only'],
['Laser line + camera','0.1 to 1 m','about 1 mm','Profiles of bars, cracks','Strong sun, needs calibration'],
['Depth camera (RealSense, OAK-D)','0.3 to 5 m','full image','Objects, dense 3D','Needs a larger computer'])}
${F('beam','Field of view decides everything for thin objects.')}
<p>Beam width at a distance is easy to estimate:</p>${Q('spot width = 2 × distance × tan(cone angle / 2)')}
<p>For TF-Luna at 2 m this gives 70 mm. A 12 mm bar fills about a fifth of that, so the reported distance lies somewhere between bar and background. These false in-between values are called <b>mixed pixels</b>. For a 27° sensor at 1 m the spot is nearly half a metre wide.</p>
${C(String.raw`
#include <Wire.h>
#include <VL53L0X.h>            // library: VL53L0X by Pololu
VL53L0X tof;

void setup() {
  Serial.begin(115200);
  Wire.begin(21, 22);
  tof.setTimeout(100);
  if (!tof.init()) { Serial.println("Sensor not found"); while (true) delay(1000); }
  tof.startContinuous(30);      // one reading every 30 ms
}

void loop() {
  int mm = tof.readRangeContinuousMillimeters();
  if (tof.timeoutOccurred()) Serial.println("timeout");
  else if (mm > 2000)        Serial.println("nothing in range");
  else                       Serial.println(mm);
}
`,'distance.ino')}`,
[['Which sensor could measure the profile of 12 mm bars at 0.5 m?',['HC-SR04','VL53L1X','Laser line with camera'],2,'Only the laser line has a spot much smaller than the bar.']]);

les('4.4','Tilt, rotation and vibration',9,'An inertial sensor costs a few dollars and measures what an inclinometer and an accelerograph do, only more roughly.',`
<p>An <b>IMU</b> such as the MPU6050 contains an <b>accelerometer</b>, which feels gravity and motion, and a <b>gyroscope</b>, which measures rotation rate in degrees per second.</p>
<ul><li>Accelerometer tilt is correct on average, but every bump disturbs it.</li><li>Gyroscope angle, found by adding up rotation rate, is smooth but slowly drifts.</li></ul>
<p>The <b>complementary filter</b> trusts the gyro for quick changes and the accelerometer in the long run:</p>
${C(String.raw`
#include <Wire.h>
const int IMU = 0x68;
float angle = 0, gyroBias = 0;
uint32_t last;

void writeReg(uint8_t reg, uint8_t val) {
  Wire.beginTransmission(IMU); Wire.write(reg); Wire.write(val); Wire.endTransmission();
}
int16_t read16() { int hi = Wire.read(); int lo = Wire.read(); return (int16_t)((hi << 8) | lo); }

void readIMU(float &ay, float &az, float &gx) {
  Wire.beginTransmission(IMU); Wire.write(0x3B); Wire.endTransmission(false);
  Wire.requestFrom(IMU, 14);
  read16();                               // ax, not used
  ay = read16() / 16384.0;                // in g
  az = read16() / 16384.0;
  read16();                               // temperature
  gx = read16() / 131.0;                  // in degrees per second
  read16(); read16();
}

void setup() {
  Serial.begin(115200);
  Wire.begin(21, 22);
  writeReg(0x6B, 0);                      // wake up
  float ay, az, gx;
  for (int i = 0; i < 500; i++) { readIMU(ay, az, gx); gyroBias += gx / 500; delay(2); }
  last = micros();                        // keep the sensor still until here
}

void loop() {
  float ay, az, gx;
  readIMU(ay, az, gx);
  float dt = (micros() - last) / 1e6; last = micros();
  float accAngle = atan2(ay, az) * 57.2958;
  angle = 0.98 * (angle + (gx - gyroBias) * dt) + 0.02 * accAngle;
  Serial.println(angle);
  delay(5);
}
`,'tilt.ino')}
<h2>Heading is different</h2><p>Gravity gives no information about rotation around the vertical axis, so heading from a 6-axis IMU always drifts. Magnetometers should correct it, but near reinforcement steel they are useless. On a site, correct heading with wheel encoders and lidar.</p>
${N('The MPU6050 is fine for tilt to about 0.5° and for floor vibration that people can feel. Ambient building vibration is far below its noise. For structural monitoring use a low-noise part such as the ADXL355.')}`,
[['Why combine gyro and accelerometer?',['To save power','One is smooth but drifts, the other is noisy but does not drift','They measure the same thing'],1,'Each covers the other’s weakness.'],['Why avoid a compass sensor near a rebar cage?',['Steel distorts the magnetic field','It is too dusty','Rebar blocks Wi-Fi'],0,'Local distortion can be tens of degrees.']]);

les('4.5','Encoders: how far did it turn?',7,'Without encoders a car guesses. With them it measures.',`
<p>An encoder produces pulses as a shaft turns. Count pulses to get rotation, and count pulses per second to get speed.</p>
${T(['Type','Direction?','Typical use'],['Slotted disc with optical sensor','No','Cheap TT motor cars'],['Hall quadrature, two channels A and B','Yes','N20 and JGA25 gear motors'],['AS5600 magnetic angle sensor','Yes, absolute','Robot joints'])}
${Q('distance = ticks / ticks per revolution × π × wheel diameter')}
<p>With 40 ticks per revolution and a 65 mm wheel, each tick is 5.1 mm. That is your position resolution, and at low speeds it also limits speed control.</p>
<p>In a quadrature encoder the two signals are shifted by a quarter period. On a rising edge of A, the level of B gives the direction:</p>
${C(String.raw`
const int ENC_A = 34, ENC_B = 35;
volatile long position = 0;

void IRAM_ATTR onA() {
  if (digitalRead(ENC_B)) position--;
  else                    position++;
}

void setup() {
  Serial.begin(115200);
  pinMode(ENC_A, INPUT);          // these pins have no internal pull-up:
  pinMode(ENC_B, INPUT);          // add 10k to 3.3 V if the encoder is open-collector
  attachInterrupt(digitalPinToInterrupt(ENC_A), onA, RISING);
}

void loop() { Serial.println(position); delay(100); }
`,'quadrature.ino')}
${W('Encoders measure wheel rotation, not travel. When a wheel slips on dust or gravel, the count still rises.')}`,
[['A slotted single-channel encoder cannot tell you:',['Speed','Direction','That the wheel moved'],1,'Take the direction from the command you gave to the motor.']]);

les('4.6','Noise, filtering and calibration',9,'Raw readings jump about. Here is how to make them honest.',`
<h2>Random noise: filter it</h2>
${T(['Filter','How','Use when'],['Average of N','Reduces random noise by √N','The machine stands still'],['Median of 5','Sort, take the middle','Occasional wild values, as with ultrasonic'],['Exponential','<code>f = f + a*(x - f)</code>, a = 0.1 to 0.5','Moving machine, little memory'])}
${C(String.raw`
float smooth(float x) {                 // exponential filter
  static float f = NAN;
  if (isnan(f)) f = x;
  f += 0.2 * (x - f);
  return f;
}

int median5(int v[5]) {                 // sorts the array in place
  for (int i = 1; i < 5; i++)
    for (int j = i; j > 0 && v[j - 1] > v[j]; j--) { int t = v[j]; v[j] = v[j - 1]; v[j - 1] = t; }
  return v[2];
}
`,'filters.ino')}
<p>Every filter adds delay. A heavily filtered distance reading tells a moving car where the wall used to be.</p>
<h2>Systematic error: calibrate it</h2><p>Measure at least three known distances, plot reading against truth, and fit a line. Apply <code>true = a × reading + b</code>. Averaging never removes a constant offset.</p>
<h2>Sampling rate</h2><p>To see a vibration at 10 Hz you must sample faster than 20 Hz, and in practice at 50 to 100 Hz. Sampling too slowly does not just miss detail. It invents a false slow signal, called aliasing.</p>
${N('Noise is scatter in cube tests. Offset is a press that has not been calibrated. More cubes improve the first and do nothing for the second.')}`,
[['A sensor always reads 12 mm too long. The remedy is:',['Average 100 readings','Calibrate and subtract the offset','Use a median filter'],1,'The error is systematic, so repeating it does not remove it.'],['Averaging 16 readings reduces random noise by about:',['4 times','16 times','2 times'],0,'√16 = 4.']]);

les('4.7','Force, contact and presence',6,'Know when you touch something, and how hard.',`
${T(['Sensor','Measures','Notes'],['Microswitch','Contact','Simple, reliable. Use for homing and limits'],['Load cell + HX711 amplifier','Weight, force','Full Wheatstone bridge of strain gauges. Good to about 0.1%'],['FSR pad','Rough pressure','Grip detection only, ±20% or worse'],['IR break-beam','Object in a gap','Bread present, bar passing'],['Inductive proximity sensor','Metal within 4 to 8 mm','Ignores concrete dust, water and wood. Excellent for rebar'],['INA219 current sensor','Motor current','Rising current means a jam or stall'])}
<p>A load cell is the instrument you know from the lab, shrunk to a 5 dollar bar. Its millivolt signal needs the HX711 amplifier. Subtract the empty reading (tare), then divide by a scale factor found with a known weight.</p>
${W('Industrial inductive sensors run from 6 to 36 V. Choose the <b>NPN normally open</b> type: its output only pulls to ground, so a pull-up to 3.3 V makes it safe for the ESP32. A PNP type outputs its full supply voltage and would destroy the pin.')}`,
[['Which sensor detects rebar reliably in dust and rain at 5 mm?',['Ultrasonic','Inductive proximity','FSR pad'],1,'It responds only to metal.']]);

les('5.1','Which motor?',8,'Four families cover small machines. The question is what you want to command: speed, angle, steps or on/off.',`
${T(['Motor','You command','Strength','Weakness','Use in'],
['Brushed DC gear motor','Voltage, roughly speed','Cheap, powerful for its size','No position without encoder','Wheels, conveyors, pumps'],
['Hobby servo','Angle, 0 to 180°','Position control built in','Limited travel, some play','Arms, gates, grippers'],
['Stepper','Exact steps','Precise without a sensor','Draws current when still, can lose steps silently','Rails, turntables, printers'],
['Brushless (BLDC)','Speed or torque','Efficient, fast, durable','More complex controller','Drones, larger rovers'],
['Linear actuator','Extend, retract','Large force, holds without power','Slow','Presses, lifts'],
['Solenoid','On/off','Fast','Short stroke, hot if held','Latches, ejectors'])}
<h2>Choose in one minute</h2><ul><li>Must it travel along the ground? DC gear motor with encoder.</li><li>Must it swing to an angle? Servo.</li><li>Must it move to accurate positions along a rail? Stepper with belt or screw, plus a home switch.</li><li>Must it hold a load with no power? Lead screw or worm gear.</li></ul>`,
[['A tray must stop at four exact points on a 500 mm rail. The best first choice is:',['Hobby servo','Stepper with belt and home switch','Solenoid'],1,'Repeatable positions over a long travel are what steppers do best.']]);

les('5.2','Sizing a drive motor',12,'Free-body diagram first, shopping second.',`
<p>A DC motor gives maximum torque at zero speed (<b>stall</b>) and zero torque at maximum speed (<b>no-load</b>), with nearly a straight line between them. Work in the lower third of the torque range, where it is efficient and stays cool.</p>
<h2>Forces on a small vehicle</h2>
${Q('F = m·g·sin(slope) + Crr·m·g·cos(slope) + m·a\nT per wheel = F × wheel radius / driven wheels\nrpm = 60 × speed / (π × wheel diameter)')}
<p>Rolling resistance Crr is about 0.02 on a hard floor, 0.05 to 0.1 on compacted soil and up to 0.3 on loose sand.</p>
<h2>Example</h2><p>A 1.2 kg car with 65 mm wheels climbs 15° at 0.4 m/s and accelerates at 0.5 m/s². Slope force is 3.05 N, rolling 0.23 N, acceleration 0.6 N, total 3.9 N. With two driven wheels each needs 0.063 N·m, about 0.64 kg·cm, at 118 rpm. Allowing a factor of 3 against stall torque, you want about 1.9 kg·cm at stall.</p>
${L('drive')}
${W('Traction is a separate check. Wheels can push only μ × the normal force on the <b>driven</b> wheels. Beyond that, a stronger motor simply spins the tyres.')}
${N('Data sheets quote torque in kg·cm. 1 kg·cm = 0.0981 N·m. It is the moment of 1 kg hung on a 1 cm lever, so you can check it in your head.')}`,
[['Why choose a motor whose stall torque is about 3 times the need?',['It looks better','Motors run cool and efficiently in the lower third of their torque range','Gears require it'],1,'Near stall, almost all electrical power becomes heat.']]);

les('5.3','Motor drivers and H-bridges',7,'Four switches let you run a motor forward, backward, or brake it.',`
${F('hbridge','Close opposite corners and current flows one way. Close the other two and it reverses.')}
${T(['Driver','Current per motor','Motor supply','Use'],['TB6612FNG','1.2 A, 3 A peak','4.5 to 13.5 V','Small cars'],['DRV8871','up to 3.6 A','6.5 to 45 V','One medium motor'],['BTS7960 module','about 20 A with cooling','6 to 27 V','Large rovers, winches'],['L298N','2 A, loses about 2 V','7 to 35 V','Avoid for battery use'])}
<h2>TB6612FNG truth table</h2>${T(['IN1','IN2','PWM','Motor'],['1','0','duty','Forward'],['0','1','duty','Backward'],['1','1','any','Brake (short circuit across motor)'],['0','0','any','Coast'])}
<p>The pin <b>STBY</b> must be HIGH or nothing moves. This is the most frequent beginner fault with this driver. Tie it to an ESP32 pin with a 10 kΩ resistor to ground, and motors stay off while the ESP32 starts.</p>
${W('Size the driver for <b>stall current</b>, since every motor passes through stall each time it starts, and stays there when the robot meets a wall.')}`,
[['A TB6612 is wired correctly but no motor moves. First suspect:',['STBY is not HIGH','PWM frequency too high','Battery too large'],0,'With STBY low the outputs are switched off.']]);

les('5.4','Servos',8,'Tell it an angle and it goes there. Its torque rating is a moment capacity.',`
<p>A hobby servo contains a motor, gears, an angle sensor and a small controller. You send a pulse every 20 ms, and its width gives the target: about 500 µs for 0° and 2400 µs for 180°, depending on the model.</p>
${C(String.raw`
#include <ESP32Servo.h>
Servo s;

void setup() {
  s.setPeriodHertz(50);
  s.attach(13, 500, 2400);
  s.write(90);
}

void loop() {                                  // slow sweep instead of a jump
  for (int a = 40; a <= 140; a++) { s.write(a); delay(15); }
  for (int a = 140; a >= 40; a--) { s.write(a); delay(15); }
}
`,'servo.ino')}
<h2>Sizing: it is a cantilever</h2>${Q('M = g × (m_payload × L + m_arm × L / 2)      worst case: arm horizontal')}
${L('arm')}
<p>Use no more than a third of the advertised torque. Advertised values are stall values at the highest voltage, often optimistic, and an accelerating arm adds dynamic load.</p>
${T(['Servo','Advertised torque','Realistic working moment'],['SG90','1.8 kg·cm','0.5 kg·cm'],['MG90S','2.2 kg·cm','0.7 kg·cm'],['MG996R','about 10 kg·cm','3 kg·cm'],['DS3225','about 25 kg·cm','8 kg·cm'])}
${W('Power servos from a separate 5 to 6 V supply sized for peak current, never from the ESP32’s 3V3 pin. Join the grounds.')}
${N('Do not hang the arm directly on the servo shaft if you can avoid it. Its small bearing then takes bending as well as torque. Support the far side of the joint with a bearing, giving you a simply supported pin in place of a cantilevered one.')}`,
[['An arm of 20 cm lifts 200 g, own weight neglected. The moment is:',['4 kg·cm','0.4 kg·cm','40 kg·cm'],0,'0.2 kg × 20 cm = 4 kg·cm. Choose a servo rated at 12 or more.']]);

les('5.5','Steppers',9,'Precise steps with no feedback, as long as you never overload them.',`
<p>A common NEMA 17 stepper makes 200 full steps per turn. A driver such as the TMC2209 splits each into 16 microsteps, giving 3200 per turn. Send one pulse on STEP and it moves one microstep. DIR sets the direction.</p>
${C(String.raw`
#include <AccelStepper.h>
const int STEP_PIN = 25, DIR_PIN = 26, EN_PIN = 27, HOME_PIN = 32;
AccelStepper axis(AccelStepper::DRIVER, STEP_PIN, DIR_PIN);
const float STEPS_PER_MM = 80;           // 3200 / (20 teeth x 2 mm belt)

bool home() {
  axis.setSpeed(-1500);
  uint32_t t0 = millis();
  while (digitalRead(HOME_PIN) == LOW) {      // normally closed switch: LOW = not hit
    if (millis() - t0 > 15000) return false;  // never search forever
    axis.runSpeed();
  }
  axis.setCurrentPosition(0);
  axis.moveTo(3 * STEPS_PER_MM);              // back off 3 mm
  axis.runToPosition();
  return true;
}

void setup() {
  Serial.begin(115200);
  pinMode(HOME_PIN, INPUT_PULLUP);
  pinMode(EN_PIN, OUTPUT);
  digitalWrite(EN_PIN, LOW);                  // LOW = driver on
  axis.setMaxSpeed(8000);                     // steps per second
  axis.setAcceleration(12000);
  if (!home()) { digitalWrite(EN_PIN, HIGH); Serial.println("Homing failed"); while (true) delay(1000); }
  axis.moveTo(200 * STEPS_PER_MM);            // go to 200 mm
}

void loop() { axis.run(); }                   // call as often as possible
`,'stepper.ino')}
<h2>Things to know</h2><ul><li><b>Homing.</b> At power-up a stepper has no idea where it is. It must find a switch first.</li><li><b>Lost steps.</b> If overloaded it skips, and the controller never knows. Accelerate gently and stay below half the holding torque.</li><li><b>Torque falls with speed.</b> Above about 600 rpm little remains. A 24 V supply helps.</li><li><b>Current limit.</b> Set it on the driver before use, following the board’s guide.</li></ul>
${W('Never disconnect a stepper motor while its driver is powered. The voltage spike destroys the driver. Fit a 100 µF capacitor across the driver’s motor supply.')}`,
[['After a power cut, a stepper axis must first:',['Continue from its last position','Find its home switch','Run at full speed'],1,'It has no memory of shaft position.']]);

les('5.6','Gears, belts and screws',9,'Levers that rotate: trade speed for torque.',`
${Q('T_out = T_in × ratio × efficiency        speed_out = speed_in / ratio')}
${T(['Transmission','Typical efficiency','Character'],['Spur gears','90 to 97% per stage','Some backlash'],['Planetary gearbox','80 to 90%','Compact, coaxial'],['Worm gear','30 to 70%','Large ratio, usually cannot be driven backwards'],['GT2 timing belt','95%+','Quiet, light, ideal for rails'],['Lead screw T8','25 to 50%','Large force, holds position, slow'],['Ball screw','90%','Precise, falls under load when unpowered'])}
<h2>Steps per millimetre</h2>${Q('belt:   steps/mm = steps per turn × microsteps / (pulley teeth × 2 mm)\nscrew:  steps/mm = steps per turn × microsteps / lead\nscrew force ≈ 2π × torque × efficiency / lead')}
${L('gear')}
${N('<b>Backlash</b> is connection slip. A joint with 1° of play at the shoulder moves the tip of a 300 mm arm by 5 mm. Always approach a target from the same side, or add a light spring so the gears stay loaded one way.')}
${W('A long slender screw buckles in compression and whips when it turns fast. You know Euler’s formula, so use it. Support both ends, and put the axial load in tension where possible.')}`,
[['A 1:20 gearbox at 80% efficiency receives 0.05 N·m. The output is:',['1.0 N·m','0.8 N·m','0.04 N·m'],1,'0.05 × 20 × 0.8.']]);

les('6.1','Batteries',9,'The heaviest and most dangerous part of a small robot. Choose it with numbers.',`
${T(['Type','Cell voltage','Good','Bad'],['Li-ion 18650','3.0 to 4.2 V, 3.6 nominal','High energy, reusable','Needs protection and care'],['LiPo pouch','3.0 to 4.2 V','Very high current','Easily damaged, fire risk'],['LiFePO₄','2.5 to 3.65 V','Safest lithium, long life','Heavier'],['NiMH AA','1.2 V','Safe, easy to buy','Heavy, sags under load'],['Alkaline AA','1.5 V falling to 0.9','Everywhere','Poor at motor currents'])}
<p><b>S</b> counts cells in series and raises voltage. <b>P</b> counts parallel cells and raises capacity. 2S means 7.4 V nominal and 8.4 V fully charged. <b>C</b> is the discharge rating: 2.6 Ah at 10C can deliver 26 A.</p>
${L('budget')}
<h2>Rules</h2><ul><li>Use packs with a <b>BMS</b> or protected cells, and never mix old and new cells.</li><li>Fuse within 10 cm of the positive terminal, at about 1.5 to 2 times normal peak current and below what the wire can carry.</li><li>Stop at about 3.2 V per cell under load. Below 2.5 V a cell is permanently damaged and unsafe to recharge.</li><li>Do not charge below 0 °C, or in a closed car in summer.</li><li>Store at about half charge.</li></ul>
${W('A 9 V block battery cannot run motors or an ESP32 with Wi-Fi. It gives a few hundred milliamps at best. It is in many beginner kits and causes endless trouble.')}`,
[['A 2S lithium pack, fully charged, measures:',['7.4 V','8.4 V','6.0 V'],1,'4.2 V per cell when full. Design for this value, not the nominal one.']]);

les('6.2','Converters and power rails',8,'One battery, several voltages, and a wall between motors and electronics.',`
${F('powertree','A power tree for a small car. Draw one for every machine.')}
${T(['Converter','Does','Efficiency'],['Linear regulator (AMS1117)','Burns the difference as heat','V<sub>out</sub> / V<sub>in</sub>'],['Buck','Steps down','85 to 95%'],['Boost','Steps up','80 to 92%'],['Buck-boost','Either','80 to 92%'])}
<p>The DevKit has a linear regulator on its 5 V pin. Feeding it 12 V at 250 mA makes it burn 2.2 W, and it overheats. Feed 5 V from a buck converter.</p>
<h2>Before connecting a new adjustable converter</h2><ol><li>Connect only its input.</li><li>Measure the output and turn the screw until it shows 5.0 V. This can take many turns.</li><li>Secure the screw with a drop of varnish.</li><li>Only then connect the ESP32.</li></ol>
${W('Unadjusted converters often arrive giving nearly the full input voltage. This is one of the most common ways to destroy a board.')}
${N('This is your load path in reverse: supply at the bottom, consumers above. Check each member for the sum of everything it carries, and check peaks, not averages.')}`,
[['Best way to supply an ESP32 from a 12 V battery:',['12 V straight to the 5V pin','Buck converter set to 5 V','Voltage divider'],1,'It is efficient and stays cool. A divider cannot supply power.']]);

les('6.3','Wiring, grounds and noise',8,'Why it works on the bench and fails on the robot.',`
<h2>Wire size</h2>${L('wire')}
<h2>Grounding</h2><p>Motor current returning through a shared thin ground wire creates a voltage along it. The ESP32’s zero then shifts each time the motor moves, and sensors go wrong. Run separate ground wires for motors and electronics, and join them at <b>one point</b> near the battery. This is a star ground.</p>
<h2>Checklist for a quiet robot</h2><ul><li>100 nF capacitor soldered across each brushed motor.</li><li>Twist motor wires together and keep them away from sensor wires.</li><li>Large capacitor at the motor driver’s supply.</li><li>Short I²C wires.</li><li>Solder or crimp everything that vibrates. Breadboards are for desks.</li><li>Strain relief on each cable: fix it to the frame before the connector.</li></ul>
<h2>Connectors</h2><p>Use polarised connectors: XT30 or XT60 for batteries, JST-XH for signals. Use a female connector on the live side, so that no bare pins carry battery voltage.</p>
${N('A cable without strain relief is a cantilever with a stress concentration at the solder joint, loaded cyclically. It fails by fatigue exactly where you expect it to.')}`,
[['Sensor readings jump whenever the motor starts. A likely cause is:',['Shared thin ground wire','Too much sunlight','Wrong baud rate'],0,'Motor current lifts the common ground. Use a star ground and capacitors.']]);

les('7.1','What changes when structures get small',8,'Strength is rarely the problem. Stiffness, play and vibration are.',`
<p>By the square-cube law, weight falls with L³ and section area with L². A 200 mm robot arm therefore has an enormous strength reserve. What spoils accuracy is something else:</p>
${T(['Effect','Typical size on a 300 mm hobby arm','Remedy'],['Gear play in servos','3 to 8 mm at the tip','Preload spring, better servos, shorter arm'],['Joint slop in screws and horns','1 to 3 mm','Two bearings per joint, clamped shafts'],['Bending of printed parts','1 to 3 mm','Deeper section, closed box shape'],['Plastic creep','Grows over weeks','PETG or aluminium for sustained load, avoid PLA in heat'],['Vibration after a stop','Several mm for up to 1 s','Smooth acceleration, less tip mass'])}
<h2>Useful material values</h2>${T(['Material','E (GPa)','Density (kg/m³)','Comment'],['PLA print','2 to 3','1240','Stiff, but softens near 55 °C'],['PETG print','1.5 to 2','1270','Tougher, better outdoors'],['Plywood','6 to 10','600','Underrated, cheap, quick'],['Aluminium 6061','69','2700','2020 extrusion is the standard frame'],['Carbon tube','60 to 130','1550','Light long arms'])}
<p>Printed parts are weak between layers, at roughly half the in-plane strength. Orient prints so that tension runs along the layers.</p>
<h2>First mode check</h2>${Q('f ≈ (1 / 2π) × √(k / m)        cantilever: k = 3EI / L³')}
<p>Keep the first natural frequency at least 3 to 5 times higher than your control loop’s bandwidth. A servo arm that moves at 1 Hz wants a structure above 5 Hz.</p>
${N('You are now designing for serviceability only. Think of a laboratory floor, not a warehouse.')}`,
[['A printed bracket carries a constant load in a hot car. The risk is:',['Brittle fracture','Creep and softening, especially in PLA','Corrosion'],1,'PLA loses stiffness near 55 °C and creeps under sustained load.']]);

les('7.2','Making parts',8,'Four ways to turn an idea into a frame.',`
${T(['Method','Good for','Tolerance'],['Aluminium extrusion and brackets','Frames, rails, gantries','±0.5 mm'],['3D printing','Brackets, housings, gears','±0.2 mm'],['Laser-cut plywood or acrylic','Flat plates, chassis','±0.1 mm'],['Plywood, drill, hand tools','First prototypes','±1 mm'])}
<h2>Free CAD tools</h2><p>Onshape and Fusion have free personal plans, FreeCAD is fully free and works offline. If you know Revit or Tekla, expect to feel at home after a weekend. The key idea is the constrained sketch: draw roughly, then fix it with dimensions.</p>
<h2>Print design rules</h2><ul><li>Hole for a sliding M3 screw: 3.4 mm. For a heat-set M3 insert: about 4.0 mm, check the maker’s value.</li><li>Clearance between moving parts: 0.3 to 0.4 mm.</li><li>Walls of 3 or 4 lines matter more than infill. This is a section modulus argument: material belongs at the outside.</li><li>Fillet inner corners.</li><li>Avoid overhangs above 45°.</li></ul>
<h2>Fasteners</h2><p>Standardise on M3, with M5 for extrusion. Use nylon-insert nuts or thread lock wherever there is vibration.</p>
${N('Make a cardboard mock-up at full scale first. It is quicker than CAD and shows collisions, cable routes and places your hand cannot reach.')}`,
[['To stiffen a printed beam with the same plastic, you should:',['Increase infill to 100%','Make the section deeper with more wall lines','Print it faster'],1,'Second moment of area grows with the cube of depth.']]);

les('7.3','Degrees of freedom',8,'A structure must not be a mechanism. A robot must be one, in exactly the right directions.',`
<p>A free rigid body has 6 degrees of freedom: 3 translations and 3 rotations. A joint removes some of them. A hinge leaves 1, a linear rail leaves 1, a ball joint leaves 3.</p>
${Q('planar mechanism (Grübler):  DOF = 3(n − 1) − 2j\nn = links including the ground,  j = simple joints')}
<p>For a four-bar linkage n = 4 and j = 4, giving DOF = 1, so one motor controls it completely. DOF = 0 means it is a structure, and a negative value means it is over-constrained.</p>
<h2>How many motors does the task need?</h2>${T(['Task','DOF'],['Drive on a floor and turn','2 motors for x, y and heading (no sideways motion)'],['Move a tray along a line','1'],['Place objects flat on a table','4: x, y, z and rotation'],['Reach any position at any angle','6'])}
<p>Each extra degree of freedom adds a motor, cable, play and a source of failure. The cheapest joint is the one you remove. The ${P('sandwich','sandwich maker')} uses one moving tray instead of a 6-axis arm for this reason.</p>
<h2>Over-constraint</h2><p>Two parallel rails that are not perfectly aligned will bind. Fix one rail firmly and let the other float sideways. Two shaft bearings are right, a third is trouble.</p>
${N('This is static determinacy. A determinate machine tolerates imprecise manufacturing. An indeterminate one builds in stress as soon as something is 0.2 mm out.')}`,
[['A carriage on two rigidly bolted rails jams at one end. Best fix:',['A stronger motor','Let one rail float sideways','More grease'],1,'The rails are not quite parallel, and releasing one restraint removes the locked-in force.']]);
