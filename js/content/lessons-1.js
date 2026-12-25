mod(0,'Start here','What a robot is, what the ESP32 can do, what to buy, how not to get hurt.');
mod(1,'Electricity','Volts, amps and ohms, taught through springs and equilibrium.');
mod(2,'The board','Pins, first upload, buttons, dimming and analog readings.');
mod(3,'Code','Enough C++ to run a machine that does several things at once.');

les('0.1','Every machine is one loop',6,'A line-following car, a sandwich maker and a rebar scanner share the same skeleton. Learn it once and every project gets easier.',`
<p>Every robot repeats one cycle: it <b>senses</b> something, <b>decides</b> what that means, and <b>acts</b>. Acting changes the world, so it senses again. A small car does this about 100 times a second.</p>
${F('loop','The three working blocks, and the two that carry them. Beginners concentrate on the top row. Most failures come from the bottom row.')}
${T(['Machine','Sense','Think','Act'],
['Small car','Distance ahead, wheel rotation','Is the path clear? Am I drifting?','Two wheel motors'],
['Sandwich maker','Is the tray home? Is there bread?','Which step comes next?','Conveyor, pusher, pump'],
['Rebar scanner','Distance at thousands of angles','Which points are bars? At what spacing?','Pan and tilt motors, screen'])}
<p>When you look at any machine from now on, ask five questions: what does it sense, what does it decide, what does it move, what feeds it, and what holds it together? If you can answer all five, you can design it.</p>
${N('You already design systems by following a load from slab to beam to column to footing. Here you follow two paths instead of one: <b>energy</b> from battery to motor, and <b>information</b> from sensor to decision. A machine fails where either path is broken.')}
<h2>How this course is arranged</h2>
<p><b>Learn</b> has short lessons in order. <b>Build</b> has complete projects with parts, wiring and code. <b>Labs</b> are calculators and simulators you can use before spending money. A good rhythm is to read modules 0 to 3, do the first build, and then alternate.</p>`,
[['A robot car drives into a wall although its distance sensor reads correctly. Where do you look first?',['The sense block','The think or act block','The structure'],1,'Sensing works, so the fault lies in how the reading is used, or in the motors not obeying. Splitting a fault by block is the fastest way to debug.']]);

les('0.2','What the ESP32 can and cannot do',7,'It is a computer the size of a stamp that costs about as much as a sandwich. It is excellent at some jobs and hopeless at others.',`
<p>The ESP32 is a <b>microcontroller</b>: a processor, memory, radio and input/output pins on one chip. It has no Windows and no Linux. It runs one program, yours, from the moment it gets power.</p>
${T(['Job','ESP32 alone?','Comment'],
['Drive motors, read sensors, keep precise timing','Yes','This is what it is for'],
['Serve a control page to your phone','Yes','Wi-Fi and Bluetooth are built in'],
['Recognise a spoken word, or find simple objects in a small image','Yes, on an ESP32-S3 with a camera','Small models at about 96 × 96 pixels'],
['Recognise many object types in detailed photos','No','Send images to a laptop, phone, Raspberry Pi or Jetson'],
['Build a dense 3D map while moving','No','The ESP32 collects data and moves the machine. A larger computer builds the map'])}
<h2>Which board to buy</h2>
${T(['Board','Buy it for'],
['<b>ESP32 DevKit V1</b> (ESP32-WROOM-32)','Learning, cars, arms, sandwich maker. All wiring in this app uses it unless stated'],
['<b>ESP32-S3 with camera and PSRAM</b>','Camera and object detection work'],
['ESP32-C3 / C6','Tiny battery sensors. Fewer pins. The C6 adds Wi-Fi 6 and Thread'],
['Arduino Uno','Nothing here. It is slower, has no radio on the classic version, and uses 5 V logic'])}
${N('The ESP32 is the site foreman: quick reactions, always present, coordinates the crew. It is not the design office. Heavy analysis such as 3D mapping goes to a bigger computer, and the foreman sends measurements and receives instructions.')}
${W('Pin numbers and some code differ between the original ESP32, S3 and C3. If you use another board, check every pin before wiring.')}`,
[['You want live 3D mapping of a room. What is the sensible split?',['ESP32 does everything','ESP32 moves the sensor and streams data; a laptop builds the map','A laptop drives the motors directly'],1,'The ESP32 gives reliable timing and motor control. Mapping needs far more memory and arithmetic than it has.']]);

les('0.3','Your first bench',8,'Buy a small, sensible kit. You can build the first four projects with it.',`
<p>Prices are rough guides for ordinary online shops and will vary.</p>
${T(['Item','Qty','Approx. USD','Why'],
['ESP32 DevKit V1, 30 or 38 pin','2','6 each','You will damage one eventually, and a spare proves whether the board is the fault'],
['Breadboards (830 holes) and jumper wires','2 + set','10','Build without soldering'],
['Resistor assortment, LEDs, push buttons','1 set','10','Basic circuits'],
['Multimeter with continuity beep','1','20','The most important tool you will own'],
['SG90 or MG90S servo','2','3 each','First motion'],
['VL53L0X distance sensor','1','5','First useful sensor'],
['MPU6050 motion sensor','1','4','Tilt and vibration'],
['TB6612FNG motor driver','1','5','Drives two small motors'],
['Two-wheel car chassis with TT motors','1','15','The car project'],
['Buck converter set to 5 V, at least 3 A','2','4 each','Steady supply for servos and ESP32'],
['Soldering iron with temperature control','1','35','Permanent joints'],
['Micro-USB or USB-C <b>data</b> cable','1','4','Many cheap cables only carry power'])}
<h2>Buy later</h2><p>3D printer, stepper motors, camera board, lidar. Get each when a project calls for it.</p>
${W('A computer that never shows your board usually has a charge-only cable or a missing USB driver (CP2102 or CH340). Try another cable before anything else.')}`,
[['Why buy two ESP32 boards at the start?',['To run twice as fast','To swap one in and find out whether a fault is in the board or the circuit','One is needed for Wi-Fi'],1,'Replacing one component with a known good one is a basic diagnostic move.']]);

les('0.4','Working safely',7,'At these voltages the danger is rarely shock. It is fire, eyes, fingers and food.',`
<h2>Batteries</h2>
<p>A lithium cell can deliver tens of amps into a short circuit. A loose wire turns red hot in a second. Always fit a <b>fuse</b> next to the battery, use a proper lithium charger, do not leave charging unattended, and stop using any cell that is swollen, dented or hot.</p>
<h2>Mains</h2><p>Nothing in this course needs you to touch 230 V. Buy certified 5, 12 or 24 V power supplies with an enclosed mains side. If a machine must switch a heater or a mains motor, use a certified smart plug or an enclosed contactor installed by an electrician.</p>
<h2>Moving parts</h2><p>A strong hobby servo can trap a finger. A 1.5 kW spindle can remove one. Add an emergency stop that physically cuts <b>motor power</b>. A stop button that only informs the software will not help when the software has crashed.</p>
<h2>Eyes, food and site</h2>
<ul><li>Laser: use modules marked Class 1 or Class 2 at eye level. Buy from sellers who state the class.</li><li>Soldering: ventilate, wear glasses, wash hands.</li><li>Food machines: anything that touches food must be food-grade, removable and washable. Ordinary 3D prints hold bacteria in their layer lines.</li><li>Construction site: your prototype is one more hazard. Tell the site manager, keep it out of walkways, and never use it over people.</li></ul>
${N('Treat an emergency stop as you treat a guardrail: passive, independent and always there. It must work even if every other assumption in the design is wrong.')}`,
[['Where should an emergency stop act?',['On an ESP32 input pin only','In the wire that powers the motors','On the Wi-Fi link'],1,'Cutting motor power works even when code hangs. You can also tell the ESP32, so that it does not restart motion when power returns.']]);

les('1.1','Voltage, current, resistance',10,'You know this equation already. It is flexibility analysis with different letters.',`
<p><b>Voltage</b> (V, volts) is the push between two points. <b>Current</b> (I, amperes) is the flow of charge through a wire. <b>Resistance</b> (R, ohms, Ω) is how strongly a component opposes that flow. They are linked by Ohm’s law:</p>
${Q('V = I × R        I = V / R        R = V / I')}
${N('Compare δ = F × f, displacement equals force times flexibility. Let displacement be voltage, force be current and flexibility be resistance. Springs in series carry the <b>same force</b> and their flexibilities add. Resistors in series carry the <b>same current</b> and their resistances add. Parallel springs share force. Parallel resistors share current. The arithmetic is identical.')}
<p>Two facts prevent most confusion:</p>
<ul><li>Voltage is always <b>between two points</b>. “This pin is at 3.3 V” means 3.3 V above ground, the agreed zero, like a site datum.</li><li>Current needs a <b>closed loop</b>. No return path, no current. This is why every module needs a ground wire.</li></ul>
<h2>Worked example: an LED</h2>
<p>An LED holds roughly 2 V across itself and is damaged by too much current. From a 3.3 V pin at a target of 6 mA:</p>
${Q('R = (3.3 − 2.0) / 0.006 = 217 Ω  →  use 220 Ω')}
${F('led','The resistor sets the current. Its position before or after the LED does not matter, because series elements carry the same current.')}
${L('ohm')}
<p>Get used to scale: an LED uses 5 to 20 mA, an ESP32 with Wi-Fi averages 100 to 250 mA with short peaks near 500 mA, a small motor runs at 200 mA and stalls near 1.5 A.</p>`,
[['Two 100 Ω resistors in series across 5 V. What current flows?',['25 mA','50 mA','100 mA'],0,'Total is 200 Ω, and 5 / 200 = 0.025 A.'],['What happens to an LED wired directly across a strong 5 V supply without a resistor?',['It is slightly brighter','It passes excessive current and fails','Nothing, it needs 5 V'],1,'Above its forward voltage an LED conducts very steeply, so something else must limit the current.']]);

les('1.2','Circuits as equilibrium',9,'Kirchhoff’s two laws are joint equilibrium and compatibility.',`
<ul><li><b>Current law:</b> currents entering a node equal currents leaving it. This is ΣF = 0 at a joint.</li><li><b>Voltage law:</b> voltage changes around any closed loop sum to zero. This is compatibility: walk around a frame, add the displacements, and you return to where you started.</li></ul>
<h2>The voltage divider</h2><p>This is the circuit you will use most. Two resistors in series split a voltage in proportion to their size:</p>
${Q('Vout = Vin × R2 / (R1 + R2)')}
${F('divider','A 5 V signal reduced to a level the ESP32 accepts.')}
<p>Use it to protect a pin from a 5 V sensor output, to measure a battery that is above 3.3 V, or to read a sensor whose resistance changes, such as a thermistor or light sensor.</p>
${L('divider')}
${W('A divider is for <b>signals</b>, never for power. If you connect a motor to Vout, the motor becomes a resistor in parallel with R2 and the voltage collapses. Use a buck converter to supply power.')}
${W('ESP32 pins accept 0 to 3.3 V. Feeding 5 V into one can destroy the chip, sometimes days later.','The most important rule in this course')}`,
[['An ultrasonic sensor returns a 5 V echo pulse. What do you put between it and the ESP32?',['Nothing','A 10 kΩ / 20 kΩ divider','A larger battery'],1,'It lowers 5 V to about 3.3 V.'],['Kirchhoff’s current law corresponds to which idea?',['Joint equilibrium','Buckling','Creep'],0,'What enters a node must leave it.']]);

les('1.3','Power, heat and energy',7,'Undersized parts do not crack. They get hot, then they fail.',`
${Q('P = V × I  = I² × R          Energy (Wh) = P × hours')}
<p>Power in watts tells you two things: how much work you get, and how much heat you must remove. Heat in a wire or driver grows with the <b>square</b> of current, so doubling current gives four times the heat.</p>
<h2>Example</h2><p>An old L298N motor driver loses about 2 V internally. At 1 A it turns 2 W into heat, and a 6 V supply leaves only 4 V for the motor. A TB6612FNG has about 0.5 Ω of on-resistance, so at 1 A it loses about 0.5 W. That is why this course uses the second.</p>
${T(['Load','Typical','Peak to design for'],['ESP32 with Wi-Fi','0.1 to 0.25 A at 5 V','0.5 A'],['SG90 servo','0.1 to 0.25 A','0.7 A'],['MG996R servo','0.5 to 0.9 A','2.5 A'],['TT gear motor at 6 V','0.2 A','1.5 A stalled'],['NEMA 17 stepper','1 to 1.7 A per phase','Constant, even when still'])}
${N('Average current is your service load and sizes the battery. Peak current is your ultimate load and sizes wires, fuses, drivers and regulators. As a first rule, choose parts rated for at least 1.5 times the peak you expect.')}
<p>Batteries store energy. A pack marked 7.4 V and 2.6 Ah holds about 19 Wh. A machine drawing 6 W in theory runs 3.2 hours. Plan on 80% of that.</p>`,
[['Current in a wire triples. Heat in it becomes:',['3 times larger','6 times larger','9 times larger'],2,'P = I²R, and 3² = 9.']]);

les('1.4','Breadboard, schematic, multimeter',10,'How to read the drawing, build from it, and check what you built.',`
<h2>Schematic</h2><p>A schematic shows <b>connections</b>, not positions, much like a structural line model. Lines are wires. A dot where lines cross means they are joined. All ground symbols are the same node even when drawn apart.</p>
<h2>Breadboard</h2>${F('bread','What is connected under the plastic.')}
<p>Many long breadboards have power rails that are split halfway. Check with the continuity beep.</p>
<h2>Multimeter: three measurements</h2>
<ol><li><b>Continuity</b> (power off): touch both ends of a wire. A beep means connected. Always check that supply and ground do <b>not</b> beep before the first power-up.</li><li><b>Voltage</b> (power on): black probe on ground, red probe on the point you want.</li><li><b>Current</b>: the meter must become part of the loop. Move the red lead to the A socket, break the wire and put the meter in the gap. Move the lead back immediately after.</li></ol>
${W('A meter in current mode is almost a plain wire. Placing it across a battery is a short circuit and blows the fuse in the meter.')}
<h2>First power-up routine</h2>
<ol><li>Compare each wire with the wiring table and tick it off.</li><li>Check for a short between supply and ground.</li><li>Power up without the ESP32 and measure 5 V and 3.3 V where you expect them.</li><li>Insert the ESP32. Touch-test for heat after ten seconds.</li><li>Connect motors last.</li></ol>
${N('This is a pre-pour inspection. It takes five minutes, and it is much cheaper than demolition.')}`,
[['You want to measure supply voltage. How do you connect the meter?',['Across the two points, in voltage mode','In series, in current mode','With power off, in continuity mode'],0,'Voltage exists between two points, so the meter goes across them.']]);

les('1.5','Capacitors and diodes',7,'Two small parts that solve many mysterious resets.',`
<h2>Capacitor: a local reservoir</h2><p>A capacitor stores a little charge and releases it quickly. When a motor starts, it demands current faster than the battery and wires can supply. The voltage dips, and the ESP32 restarts. A capacitor beside the load covers the dip.</p>
${T(['Value','Place it','Purpose'],['100 nF ceramic','Across motor terminals and beside each chip','Absorbs fast electrical noise'],['470 to 1000 µF electrolytic','Across the servo or motor supply','Covers start-up dips'],['10 µF','Between EN and GND on a stubborn board','Helps automatic upload mode'])}
${W('Electrolytic capacitors have polarity. The stripe marks the negative leg. Choose a voltage rating at least 1.5 times your supply. Connected backwards, they can burst.')}
<h2>Diode: a one-way valve</h2><p>A diode passes current in one direction, losing about 0.7 V, or 0.3 V for a Schottky type. The stripe marks the exit, called the cathode.</p>
<p>Its main job here is the <b>flyback diode</b>. A motor, relay or solenoid is a coil, and current in a coil has inertia. If you cut it suddenly, the coil generates a high-voltage spike that destroys transistors. A diode across the coil gives the current a path to die out safely. Motor driver boards include them. A bare transistor does not.</p>
${N('Capacitor: a water tank on the roof that covers the morning peak. Coil: a heavy moving mass, where a sudden stop creates a large impact force. The flyback diode is the buffer at the end of the track.')}`,
[['Your ESP32 restarts each time a servo moves. What is the most likely cause?',['A bug in the loop','The supply voltage dips when the servo starts','Too much memory in use'],1,'Give the servo its own 5 V supply, add a large capacitor and join the grounds.']]);

les('1.6','Switching big loads',8,'A pin can signal. It cannot lift. You need a muscle between the two.',`
<p>An ESP32 pin should deliver no more than about 20 mA in normal use. A small motor needs 10 to 100 times that. The pin therefore controls a switch, and the switch controls the load.</p>
${F('mosfet','A MOSFET as a low-side switch. The 10 kΩ resistor keeps it off while the ESP32 is starting.')}
${T(['Switch','Use for','Note'],['Logic-level MOSFET (IRLZ44N, AO3400)','Pumps, fans, LED strips, solenoids','Silent and fast, can dim'],['Relay module','Occasional on/off, isolated circuits','Slow, clicks, cannot dim'],['H-bridge driver (TB6612FNG, DRV8871, BTS7960)','DC motors in both directions','See '+A('5.3','motor drivers')],['Stepper driver (TMC2209, A4988)','Stepper motors','Sets coil current for you'])}
${W('The popular IRF520 module is not properly switched on by 3.3 V and will overheat. Look for a part whose data sheet gives R<sub>DS(on)</sub> at a gate voltage of 2.5 V to 4.5 V.')}
<p>Remember <b>common ground</b>: the ESP32 ground and the motor supply ground must be joined. Without this shared zero, the 3.3 V signal means nothing to the switch.</p>`,
[['Motor supply and ESP32 supply are separate. What must they share?',['Positive wire','Ground wire','Nothing'],1,'A signal voltage is measured relative to ground, so both sides need the same reference.']]);

les('2.1','Anatomy and pins',9,'About half the pins are safe for anything. The rest have conditions. Learn which before you wire.',`
<p>On the DevKit you will find the metal-covered ESP32 module, a USB connector, a 3.3 V regulator and two buttons: <b>EN</b> restarts the board and <b>BOOT</b> forces upload mode.</p>
<h2>Power pins</h2><ul><li><b>5V / VIN</b>: feed regulated 5 V here when not on USB. Do not connect a second supply here while USB is plugged in unless your board has protection.</li><li><b>3V3</b>: an <b>output</b> for sensors, up to roughly 300 mA in total.</li><li><b>GND</b>: the zero reference. All are the same.</li></ul>
<h2>Explore the pins</h2>${L('pins')}
<h2>Short version</h2><ul><li>Use first: <b>16, 17, 18, 19, 21, 22, 23, 25, 26, 27, 32, 33</b>, then 4, 13 and 14.</li><li>Input only, with no internal pull-up: <b>34, 35, 36, 39</b>.</li><li>Decide how the chip boots: <b>0, 2, 5, 12, 15</b>. GPIO 12 pulled high at power-up can stop the board from starting.</li><li>Never touch: <b>6 to 11</b>, which connect to internal flash memory.</li><li>Analog reading while Wi-Fi is on works only on <b>32 to 39</b>.</li></ul>
${N('Treat it as a connection schedule. Assign every pin on paper first, check for conflicts, then wire. Changing a pin in a table costs nothing.')}`,
[['You need an analog battery reading in a Wi-Fi robot. Which pin?',['GPIO 34','GPIO 26','GPIO 8'],0,'GPIO 34 belongs to ADC1, which works with Wi-Fi. GPIO 26 is ADC2, and GPIO 8 belongs to the flash memory.']]);

les('2.2','Install the tools and upload your first program',12,'Do this once while online. Afterwards writing and uploading code also works offline.',`
<ol><li>Install <b>Arduino IDE 2</b> from arduino.cc.</li><li>Open Boards Manager, search for <b>esp32</b> and install “esp32 by Espressif Systems”, version 3 or newer. This is a large download.</li><li>Connect the board with a data cable.</li><li>Choose Tools → Board → <b>ESP32 Dev Module</b>, then select the port that appears when you plug in the board.</li><li>Paste the program below and press Upload.</li><li>If you see “Connecting…..” and then an error, hold <b>BOOT</b> until the upload starts.</li><li>Open Serial Monitor and set it to <b>115200 baud</b>.</li></ol>
${C(String.raw`
const int LED = 2;            // on-board LED on most DevKit boards

void setup() {                // runs once at power-up
  Serial.begin(115200);       // open the text link to the computer
  pinMode(LED, OUTPUT);
  Serial.println("Hello from the ESP32");
}

void loop() {                 // runs again and again, forever
  digitalWrite(LED, HIGH);
  delay(500);                 // milliseconds
  digitalWrite(LED, LOW);
  delay(500);
}
`,'blink.ino')}
<p>Change 500 to 100 and upload again. You have just completed the whole development cycle: edit, compile, upload, observe.</p>
<h2>Install these libraries while online</h2><p>Library Manager → <b>ESP32Servo</b>, <b>AccelStepper</b>, <b>VL53L0X</b> (by Pololu), <b>OneWire</b>, <b>DallasTemperature</b>. The builds in this app use no others.</p>
${W('Code in this app targets ESP32 Arduino core <b>3.x</b>. Many older tutorials use <code>ledcSetup</code> and <code>ledcAttachPin</code>, which were removed in 3.x and replaced by <code>ledcAttach</code>.')}`,
[['Serial Monitor shows random symbols. What is the likely reason?',['The board is broken','The baud rate differs from the one in Serial.begin','The LED is on the wrong pin'],1,'Both sides must use the same speed, here 115200.']]);

les('2.3','Digital inputs and pull-ups',7,'A pin connected to nothing does not read zero. It reads noise.',`
<p>A digital pin reads HIGH or LOW. If a button is open and nothing else is connected, the pin <b>floats</b> and picks up random values from your hand or nearby wires. A <b>pull-up resistor</b> ties it gently to 3.3 V, and pressing the button overrides that by connecting it to ground.</p>
${F('pullup','The logic is inverted: pressed means LOW. This is the normal way to wire a button.')}
${C(String.raw`
const int BUTTON = 27;
const int LED = 2;

void setup() {
  pinMode(BUTTON, INPUT_PULLUP);   // turn on the internal pull-up
  pinMode(LED, OUTPUT);
}

void loop() {
  bool pressed = (digitalRead(BUTTON) == LOW);
  digitalWrite(LED, pressed ? HIGH : LOW);
}
`,'button.ino')}
<h2>Bounce</h2><p>Metal contacts bounce for a few milliseconds, so one press can look like five. Accept a change only when the signal has stayed the same for about 25 ms.</p>
${C(String.raw`
bool readButton(int pin) {          // returns the debounced state of one button
  static bool stable = false, last = false;
  static uint32_t changedAt = 0;
  bool now = (digitalRead(pin) == LOW);
  if (now != last) { last = now; changedAt = millis(); }
  if (millis() - changedAt > 25) stable = now;
  return stable;
}
`,'debounce.ino')}
${N('A floating pin is a mechanism: an unrestrained node with no stiffness, where any tiny load gives a large displacement. The pull-up is a soft spring support. The button is a rigid support that overrides it.')}
<p>For limit switches on machines, wire the <b>normally closed</b> contact to ground and use the pull-up. A cut wire then reads the same as a hit switch, so the machine stops. This is called fail-safe wiring.</p>`,
[['With INPUT_PULLUP and a button to ground, a pressed button reads:',['HIGH','LOW','Random'],1,'The button connects the pin to ground.'],['Why use a normally closed limit switch?',['It is cheaper','A broken wire causes a stop instead of an unseen failure','It bounces less'],1,'The healthy state is an active signal. Losing it means stop.']]);

les('2.4','PWM and analog input',9,'How a pin that is only on or off can dim a light, and how to read a voltage in between.',`
<h2>PWM: switching fast enough to look smooth</h2><p>Pulse-width modulation switches a pin thousands of times a second. The fraction of time it is on is the <b>duty cycle</b>. At 60% duty a motor behaves as if it had 60% of the voltage, because its inductance and inertia smooth the pulses.</p>
${L('pwm')}
${C(String.raw`
const int PIN = 25;

void setup() {
  ledcAttach(PIN, 20000, 10);   // pin, 20 kHz (silent for motors), 10-bit: 0..1023
}

void loop() {
  for (int d = 0; d <= 1023; d += 8) { ledcWrite(PIN, d); delay(10); }
}
`,'pwm.ino')}
<h2>ADC: reading a voltage</h2><p>The analog-to-digital converter turns 0 to about 3.1 V into 0 to 4095. The ESP32’s converter is noisy and bends near both ends, so use <code>analogReadMilliVolts</code>, average several readings, and keep signals between 0.2 and 2.8 V.</p>
${C(String.raw`
// 2S battery through 100k (top) and 33k (bottom): 8.4 V becomes 2.08 V
float batteryVolts() {
  uint32_t mv = 0;
  for (int i = 0; i < 16; i++) mv += analogReadMilliVolts(34);
  return (mv / 16) / 1000.0 * (100.0 + 33.0) / 33.0;
}
`,'battery.ino')}
${N('A motor filters PWM the way a heavy floor filters a high-frequency machine. If excitation is far above the natural frequency, only the mean load matters.')}`,
[['A motor on a 6 V supply gets 50% duty. It behaves roughly as if supplied with:',['6 V','3 V','12 V'],1,'The average voltage is duty times supply.']]);

les('3.1','C++ in one sitting',12,'If you have written a spreadsheet formula with IF, you already understand most of this.',`
<p>A program is a list of instructions carried out from top to bottom. Each instruction ends with <code>;</code>. Braces <code>{ }</code> group instructions. Anything after <code>//</code> is a comment.</p>
<h2>Variables: named cells with a type</h2>
${T(['Type','Holds','Example'],['<code>int</code>','Whole number','<code>int barCount = 12;</code>'],['<code>float</code>','Decimal number','<code>float spacing = 198.5;</code>'],['<code>bool</code>','True or false','<code>bool doorOpen = false;</code>'],['<code>uint32_t</code>','Whole number, never negative','<code>uint32_t startTime = millis();</code>'],['<code>String</code>','Text','<code>String name = "Ø12";</code>'],['<code>const</code>','A value that must not change','<code>const int MOTOR = 25;</code>'])}
${W('In C++ <code>5 / 2</code> is 2, because dividing two whole numbers gives a whole number. Write <code>5.0 / 2</code> to get 2.5. This error is very common.')}
<h2>Decide and repeat</h2>
${C(String.raw`
float spacings[5] = {198, 203, 187, 224, 201};   // five values, numbered 0 to 4
const float DESIGN = 200, TOL = 15;

void setup() {
  Serial.begin(115200);
  int bad = 0;
  for (int i = 0; i < 5; i++) {                  // i = 0, 1, 2, 3, 4
    float error = spacings[i] - DESIGN;
    if (abs(error) > TOL) {
      bad++;                                     // same as bad = bad + 1
      Serial.printf("Gap %d: %.0f mm, off by %+.0f mm\n", i + 1, spacings[i], error);
    }
  }
  if (bad == 0) Serial.println("All spacings within tolerance");
  else          Serial.printf("%d gaps out of tolerance\n", bad);
}

void loop() {}
`,'spacing_check.ino')}
<p><code>==</code> asks “is it equal?” while <code>=</code> stores a value. <code>&amp;&amp;</code> means and, <code>||</code> means or, <code>!</code> means not. <code>%.1f</code> prints a decimal with one digit, <code>%d</code> a whole number, and <code>\\n</code> starts a new line.</p>
<p>Upload this to a bare ESP32 and read the output. Then change the tolerance. It is a real quality check that you will reuse in the ${P('rebar-cart','rebar spacing cart')}.</p>`,
[['What does 7 / 2 give in C++?',['3.5','3','4'],1,'Both are whole numbers, so the fraction is dropped.'],['Which line tests whether x is 10?',['if (x = 10)','if (x == 10)','if x is 10'],1,'A single = would store 10 in x and always count as true.']]);

les('3.2','Functions and structs',8,'Name things well and a 300-line program stays readable.',`
<p>A <b>function</b> packages a calculation. It takes inputs and may return a result.</p>
${C(String.raw`
// input: ticks counted, output: distance in mm
float ticksToMm(long ticks) {
  const float WHEEL_DIA = 65.0;
  const int TICKS_PER_REV = 40;
  return ticks * PI * WHEEL_DIA / TICKS_PER_REV;
}
`)}
<p>A <b>struct</b> bundles related values, like one row in a schedule. A robot with two motors then needs one description, not two sets of loose variables.</p>
${C(String.raw`
struct Motor {
  int pwmPin, in1, in2;

  void begin() {
    pinMode(in1, OUTPUT);
    pinMode(in2, OUTPUT);
    ledcAttach(pwmPin, 20000, 8);          // 8-bit: 0..255
  }
  void drive(int speed) {                  // -255 (back) to 255 (forward)
    speed = constrain(speed, -255, 255);
    digitalWrite(in1, speed > 0);
    digitalWrite(in2, speed < 0);
    ledcWrite(pwmPin, abs(speed));
  }
};

Motor left  = {25, 26, 27};
Motor right = {33, 18, 19};

void setup() { left.begin(); right.begin(); }

void loop() {
  left.drive(150); right.drive(150); delay(1000);
  left.drive(0);   right.drive(0);   delay(1000);
}
`,'motor_struct.ino')}
<p>A <b>library</b> is a set of functions and structs someone else has written. <code>#include &lt;Wire.h&gt;</code> makes one available.</p>
<h2>Good habits</h2><ul><li>Put units in names: <code>distMm</code>, <code>timeoutMs</code>.</li><li>Put every pin and tunable number at the top.</li><li>One function, one job.</li></ul>
${N('A struct with functions is a standard detail. Draw it once, give it parameters and use it at every location.')}`,
[['What is the benefit of the Motor struct?',['Motors run faster','The same tested code serves every motor, only pins differ','It saves battery'],1,'Fix a bug once and it is fixed everywhere.']]);

les('3.3','Doing several things at once',9,'This is the step that separates blinking lights from real machines.',`
<p><code>delay(1000)</code> freezes the program for one second. During that second the robot cannot see a wall, read a button or answer your phone. Machines should <b>never wait blindly</b>. They should check the clock and move on.</p>
${C(String.raw`
uint32_t lastBlink = 0, lastRead = 0, lastPrint = 0;
bool led = false;

void setup() { Serial.begin(115200); pinMode(2, OUTPUT); }

void loop() {
  uint32_t now = millis();                    // ms since power-up

  if (now - lastBlink >= 500) {               // twice per second
    lastBlink = now;
    led = !led;
    digitalWrite(2, led);
  }
  if (now - lastRead >= 20) {                 // 50 times per second
    lastRead = now;
    // read sensors and update motors here
  }
  if (now - lastPrint >= 1000) {              // once per second
    lastPrint = now;
    Serial.println(now / 1000);
  }
}
`,'multitask.ino')}
<p>The loop now spins thousands of times a second, and each job runs when it is due. Always write the test as <code>now - last &gt;= interval</code> with <code>uint32_t</code>. It stays correct even when the counter wraps around after 49 days.</p>
${N('<code>delay</code> is a crew that stands still while concrete cures. A good foreman writes down when it was poured, works on other floors and comes back when the time is up.')}`,
[['Why is delay(2000) dangerous in a moving car?',['It uses more battery','The car keeps moving but cannot react for two seconds','It damages the motor'],1,'Outputs keep their last value while the program is frozen.']]);

les('3.4','State machines',11,'The single most useful pattern for machines that follow a sequence.',`
<p>A sandwich maker is always in exactly one situation: waiting, homing, dropping bread, spreading. Each is a <b>state</b>. A <b>transition</b> moves it to another state when a condition is met. If you can draw the states and arrows, you can write the program.</p>
<p>Try it: start the line, then jam the bread, then press the emergency stop.</p>
${L('sandwich')}
${C(String.raw`
enum State { IDLE, HOMING, FEED, DONE, FAULT };
State state = IDLE;
uint32_t enteredAt = 0;

const int START = 27, HOME = 32, BREAD = 33, MOTOR = 25;

void go(State s) { state = s; enteredAt = millis(); Serial.printf("-> %d\n", s); }
uint32_t inState() { return millis() - enteredAt; }

void setup() {
  Serial.begin(115200);
  pinMode(START, INPUT_PULLUP);
  pinMode(HOME, INPUT_PULLUP);
  pinMode(BREAD, INPUT_PULLUP);
  pinMode(MOTOR, OUTPUT);
}

void loop() {
  switch (state) {
    case IDLE:
      digitalWrite(MOTOR, LOW);
      if (digitalRead(START) == LOW) go(HOMING);
      break;
    case HOMING:
      digitalWrite(MOTOR, HIGH);
      if (digitalRead(HOME) == LOW) go(FEED);
      else if (inState() > 5000)    go(FAULT);     // every wait has a time limit
      break;
    case FEED:
      digitalWrite(MOTOR, LOW);
      if (digitalRead(BREAD) == LOW) go(DONE);
      else if (inState() > 3000)     go(FAULT);
      break;
    case DONE:
      if (inState() > 1000) go(IDLE);
      break;
    case FAULT:
      digitalWrite(MOTOR, LOW);                    // safe outputs first
      break;                                       // leave only by reset
  }
}
`,'state_machine.ino')}
<h2>Three rules</h2><ol><li>Every state that waits for something has a <b>timeout</b> that leads to FAULT.</li><li>FAULT sets every output to safe.</li><li>Movement is confirmed by a <b>sensor</b>, not assumed because time has passed.</li></ol>
${N('This is a construction sequence with hold points. The next pour starts only when the inspection is signed, and if the signature does not arrive you escalate.')}`,
[['Bread does not arrive at the sensor. What should happen?',['Continue after a delay','Move to FAULT after a timeout','Wait forever'],1,'An unbounded wait hides the problem, and continuing wastes the rest of the sandwich.']]);

les('3.5','Finding faults',8,'Debugging is an inspection method, not a talent.',`
<ol><li><b>Reproduce it.</b> Find the action that always triggers the fault.</li><li><b>Split the system in half.</b> Does the sensor give correct numbers with a tiny test program? If yes, the fault is downstream.</li><li><b>Change one thing at a time</b> and write down the result.</li><li><b>Believe measurements</b>, not expectations.</li></ol>
<h2>Print what the machine believes</h2>
${C(String.raw`
Serial.printf("t=%lu dist=%d speed=%d state=%d batt=%.2f\n",
              millis(), distMm, speed, state, volts);
`)}
<p>Tools → Serial Plotter draws printed numbers as live graphs, which is ideal for tuning control loops.</p>
<h2>Messages you will meet</h2>
${T(['Message','Meaning'],['<code>Brownout detector was triggered</code>','Supply voltage dipped. Fix power, not code'],['<code>Guru Meditation Error … LoadProhibited</code>','Code used an invalid memory address, often an array index out of range'],['<code>Task watchdog got triggered</code>','Something blocked for too long'],['<code>rst:0x10 (RTCWDT_RTC_RESET)</code> repeating','Often a boot pin held at the wrong level, such as GPIO 12 high'],['<code>was not declared in this scope</code>','Spelling mistake, missing library, or a variable used outside its braces'],['<code>Failed to connect to ESP32</code>','Hold BOOT, check cable, port and driver'])}
<p>The <a href="#/ref">Reference</a> page has a longer symptom table.</p>`,
[['The log says “Brownout detector was triggered”. You should:',['Rewrite the loop','Improve the power supply','Replace the sensor'],1,'The chip reset itself because its supply went too low.']]);

les('3.6','Interrupts and two cores',9,'For events that are too fast or too important to wait for the loop.',`
<h2>Interrupts</h2><p>An interrupt pauses the program the moment a pin changes, runs a very short function, then resumes. Use it to count wheel encoder pulses that would otherwise be missed.</p>
${C(String.raw`
const int ENC = 34;                 // sensor board drives this pin HIGH and LOW
volatile long ticks = 0;            // volatile: may change at any moment

void IRAM_ATTR onTick() { ticks++; }   // short: no printing, no delay, no floats

void setup() {
  Serial.begin(115200);
  pinMode(ENC, INPUT);
  attachInterrupt(digitalPinToInterrupt(ENC), onTick, CHANGE);
}

void loop() {
  noInterrupts();                   // copy safely
  long t = ticks;
  interrupts();
  Serial.println(t);
  delay(200);
}
`,'encoder_count.ino')}
<h2>Two cores</h2><p>The ESP32 has two processors. Wi-Fi mostly uses core 0 and your loop runs on core 1. For smooth control you can run a <b>task</b> at a fixed rate, independent of the web server.</p>
${C(String.raw`
void controlTask(void *) {
  TickType_t next = xTaskGetTickCount();
  while (true) {
    // read encoders, compute PID, set motors
    vTaskDelayUntil(&next, pdMS_TO_TICKS(10));   // exactly every 10 ms
  }
}

void setup() {
  xTaskCreatePinnedToCore(controlTask, "control", 4096, nullptr, 2, nullptr, 1);
}

void loop() { delay(10); }                       // web server, printing, slow jobs
`,'task.ino')}
${W('Two tasks changing the same variable can corrupt it. Let one task write and others read, and keep shared values to single numbers. You do not need tasks for the first projects.')}`,
[['What belongs inside an interrupt function?',['Printing the count','Adding 1 to a counter','A 10 ms delay'],1,'Keep it to microseconds. Do everything else in the loop.']]);
