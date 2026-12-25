mod(8,'Control and geometry','Making motion accurate: feedback, wheels and arms.');
mod(9,'Connection','Phone control, robot-to-robot links, updates and data.');
mod(10,'Seeing in 3D','Cameras, small AI models, point clouds, mapping and rebar.');
mod(11,'Engineering the whole machine','From an idea to something that works every day.');

les('8.1','Open loop and closed loop',6,'Telling a motor what to do is not the same as knowing that it did it.',`
<p><b>Open loop:</b> set 60% power for two seconds and hope the car travels 1 m. The result changes with battery charge, floor and load.</p><p><b>Closed loop:</b> measure how far it has gone, compare with 1 m and correct. The result depends mainly on the sensor.</p>
${F('pid','The feedback loop. Whatever disturbs the motor shows up in the measurement and is corrected.')}
<p>Two motors of the same type differ by 5 to 15%. In open loop your car always curves. This surprises everyone on the first day.</p>
${T(['Use open loop when','Use closed loop when'],['The result is not critical, as for a fan','Load or friction varies'],['A stepper is well inside its torque','Two wheels must match'],['You are testing hardware','Position or force matters'])}
${N('Open loop is a camber calculated in the office. Closed loop is jacking while you read the level. The second reaches the target even when your estimate of E was wrong.')}`,
[['Your two-motor car curves left with identical commands. The proper solution is:',['Trim numbers by hand each morning','Encoders and speed control on each wheel','A bigger battery'],1,'Trim values change with battery and floor. Feedback does not.']]);

les('8.2','PID, a spring and a damper',14,'The controller used in most machines in the world. You already know its physics.',`
${Q('error  = target − measured\noutput = Kp·error + Ki·∫error dt + Kd·d(error)/dt')}
${T(['Term','Acts on','Mechanical equivalent','Too much gives'],['P','Present error','Spring stiffness','Oscillation'],['I','Accumulated error','Slowly added load until the offset disappears','Overshoot, slow swinging'],['D','Rate of change','Viscous damper','Jitter from sensor noise'])}
${N('For position control of a mass, Kp is <b>k</b> and Kd is <b>c</b> in m·ẍ + c·ẋ + k·x = 0. The damping ratio is ζ = c / (2√(km)), and you aim for 0.7 to 1. Under a constant load a pure spring deflects by F/k. The I term removes that remaining offset.')}
<h2>Tune one yourself</h2><p>Start with Ki and Kd at zero. Raise Kp until it swings, add Kd until it settles, then add a little Ki to remove the offset caused by the load.</p>
${L('pid')}
${C(String.raw`
struct PID {
  float kp, ki, kd, outMax;
  float integral = 0, lastMeas = 0;
  bool first = true;

  PID(float p, float i, float d, float m) : kp(p), ki(i), kd(d), outMax(m) {}

  float update(float target, float meas, float dt) {
    float err = target - meas;
    float deriv = first ? 0 : -(meas - lastMeas) / dt;  // on measurement: no kick
    first = false;
    lastMeas = meas;
    float trial = integral + err * dt;
    float out = kp * err + ki * trial + kd * deriv;
    if (fabs(out) < outMax) integral = trial;           // stop adding when saturated
    return constrain(out, -outMax, outMax);
  }
  void reset() { integral = 0; first = true; }
};
`,'pid.h')}
<h2>Practical points</h2><ul><li>Run it at a fixed interval, such as every 10 or 20 ms.</li><li><b>Integral windup:</b> if a wheel is blocked, the I term grows without limit and the robot leaps when released. The code above stops adding once the output is at its limit.</li><li>For wheel speed, PI is usually enough. For position, start with PD.</li></ul>`,
[['Your axis settles 3 mm short of its target under a constant load. Which term removes this?',['P','I','D'],1,'It keeps adding output for as long as any error remains.'],['The axis swings several times before stopping. You add:',['More I','More D, or less P','A longer cable'],1,'Damping ratio is too low.']]);

les('8.3','Smooth motion',6,'Jerky commands shake the structure, spill the food and lose steps.',`
<p>Do not command a jump from 0 to full speed. Use a <b>trapezoidal profile</b>: constant acceleration, cruise, constant deceleration.</p>
${Q('time to accelerate  t = v / a\ndistance used       s = v² / (2a)')}
<p>Example: to reach 0.2 m/s at 0.5 m/s² takes 0.4 s and 40 mm. If the whole move is shorter than twice 40 mm, the axis never reaches cruise speed and the profile becomes a triangle.</p>
<p>AccelStepper does this for steppers. For servos and motors, limit how fast the command may change:</p>
${C(String.raw`
float ramp(float current, float target, float maxStep) {
  return current + constrain(target - current, -maxStep, maxStep);
}
// every 20 ms:  speed = ramp(speed, wantedSpeed, 5);
`)}
${N('A sudden step load has a dynamic factor of 2. Applied slowly compared with the natural period, the factor approaches 1. Make the ramp longer than two or three natural periods and the arm arrives without ringing.')}`,
[['A cup of soup on a tray spills at each start. The first thing to change is:',['Maximum speed','Acceleration','Tray colour'],1,'Slosh is driven by acceleration.']]);

les('8.4','Driving and knowing where you are',12,'Two wheels, three equations, and an error that never stops growing.',`
${F('diff','Differential drive. Different wheel speeds make the car follow an arc.')}
${Q('v = (vR + vL) / 2            forward speed\nω = (vR − vL) / b            turning rate, rad/s\nR = v / ω                    turning radius')}
<p><b>Odometry</b> adds many small movements to estimate position:</p>
${C(String.raw`
float x = 0, y = 0, th = 0;              // mm, mm, radians
const float TRACK = 130;                 // distance between wheels, mm

void odometry(float dL, float dR) {      // wheel travel since last call, mm
  float d   = (dL + dR) / 2;
  float dth = (dR - dL) / TRACK;
  x += d * cos(th + dth / 2);
  y += d * sin(th + dth / 2);
  th += dth;
}
`,'odometry.ino')}
${L('diff')}
<p>Try a 3% wheel mismatch and watch the believed path part from the real one.</p>
<h2>Calibrate</h2><ol><li>Drive 2 m straight, measure with a tape and correct the wheel diameter.</li><li>Turn on the spot 10 times, compare with the count and correct the track width.</li></ol>
${N('Odometry is an open traverse without closure. Errors accumulate, and heading error is the worst: 1° costs 17 mm for each metre driven. You close the traverse by observing something fixed, such as a wall, a marker or a known column. That is the core idea of '+A('10.5','SLAM')+'.')}`,
[['vL = −vR. What does the car do?',['Drives straight','Turns on the spot','Stops'],1,'Forward speed is zero and turning rate is not.'],['Odometry error over distance:',['Averages out','Keeps growing unless corrected by an external reference','Is always zero with good encoders'],1,'Each step adds to the previous estimate, including its error.']]);

les('8.5','Moving an arm to a point',11,'Forward kinematics is easy. Inverse kinematics is one application of the cosine rule.',`
${F('ik','A two-link arm in a vertical plane. Base rotation is a third, independent angle.')}
<p><b>Forward:</b> from joint angles to tip position.</p>${Q('x = L1·cos(q1) + L2·cos(q1 + q2)\ny = L1·sin(q1) + L2·sin(q1 + q2)')}
<p><b>Inverse:</b> from a wanted position to joint angles.</p>${Q('cos(q2) = (x² + y² − L1² − L2²) / (2·L1·L2)\nq1 = atan2(y, x) − atan2(L2·sin q2, L1 + L2·cos q2)')}
<p>Drag the target. Notice the two solutions, elbow up and elbow down, and the ring outside which no solution exists.</p>
${L('ik')}
${C(String.raw`
bool solveIK(float x, float y, float L1, float L2, float &q1, float &q2) {
  float c = (x * x + y * y - L1 * L1 - L2 * L2) / (2 * L1 * L2);
  if (c < -1 || c > 1) return false;                // out of reach
  q2 = -acos(c);                                    // minus: elbow up
  q1 = atan2(y, x) - atan2(L2 * sin(q2), L1 + L2 * cos(q2));
  return true;                                      // radians
}
`,'ik.h')}
<p>Close to full stretch, a small tip movement needs very large joint speeds. This is a <b>singularity</b>. Plan the workspace so that the arm works at 30 to 85% of its reach.</p>
${N('Joint moments come from statics as usual: the shoulder carries payload × horizontal reach plus the weight of both links. Always check the horizontal, stretched position.')}`,
[['L1 = 120 mm, L2 = 100 mm. Can it reach a point 230 mm away?',['Yes','No','Only elbow up'],1,'Maximum reach is 220 mm.']]);

les('9.1','Control it from your phone',10,'The ESP32 creates its own Wi-Fi network and serves the control page. No internet, no app store.',`
${T(['Mode','Meaning','Use'],['Access point (AP)','ESP32 makes its own network','Robot on site with no Wi-Fi'],['Station (STA)','ESP32 joins your network','Machine at home, data to a server'])}
${C(String.raw`
#include <WiFi.h>
#include <WebServer.h>
WebServer server(80);

const char PAGE[] = R"HTML(
<!doctype html><meta name=viewport content="width=device-width">
<h1>Lamp</h1>
<button onclick="fetch('/set?on=1')">On</button>
<button onclick="fetch('/set?on=0')">Off</button>
)HTML";

void setup() {
  Serial.begin(115200);
  pinMode(2, OUTPUT);
  WiFi.softAP("MyRobot", "change-me-123");          // password: 8 characters or more
  Serial.println(WiFi.softAPIP());                  // usually 192.168.4.1

  server.on("/", []() { server.send(200, "text/html", PAGE); });
  server.on("/set", []() {
    digitalWrite(2, server.arg("on") == "1");
    server.send(200, "text/plain", "ok");
  });
  server.begin();
}

void loop() { server.handleClient(); }
`,'web_lamp.ino')}
<p>Connect your phone to <b>MyRobot</b> and open <code>http://192.168.4.1</code>. Some phones switch back to mobile data because the network has no internet. Choose “stay connected”.</p>
${W('Every remote-controlled machine needs a <b>dead-man rule</b>: if no command arrives for 400 ms, stop. Phones lock, batteries die and people walk out of range.')}`,
[['The phone loses connection while the car drives. What should the car do?',['Continue the last command','Stop when no command has arrived for about 0.4 s','Reverse'],1,'Silence must mean stop.']]);

les('9.2','ESP-NOW, Bluetooth, MQTT and long range',8,'Choose the radio by distance, delay and who is listening.',`
${T(['Link','Range outdoors','Best for'],['Wi-Fi web page','30 to 100 m','Phone control, dashboards'],['ESP-NOW','up to about 200 m in open air','ESP32 to ESP32 with delays of a few ms: remote controls, sensor groups'],['Bluetooth LE','10 to 50 m','Phone apps, very low power'],['MQTT over Wi-Fi','Anywhere with internet','Many devices reporting to one server'],['LoRa (extra module)','1 to 10 km','Tiny messages from remote sensors'])}
<p>Reinforced concrete weakens 2.4 GHz strongly. Expect one or two walls or a single slab. On a site, place a relay or store data on the device and collect it when you pass.</p>
<h2>ESP-NOW sender</h2>
${C(String.raw`
#include <WiFi.h>
#include <esp_now.h>

uint8_t peer[] = {0x24, 0x6F, 0x28, 0x00, 0x00, 0x00};   // receiver's MAC address
struct Msg { int16_t left, right; bool stop; } msg;

void setup() {
  Serial.begin(115200);
  WiFi.mode(WIFI_STA);
  Serial.println(WiFi.macAddress());                     // run once on each board
  esp_now_init();
  esp_now_peer_info_t info = {};
  memcpy(info.peer_addr, peer, 6);
  esp_now_add_peer(&info);
}

void loop() {
  msg.left  = analogRead(34) / 8 - 256;
  msg.right = analogRead(35) / 8 - 256;
  msg.stop  = digitalRead(0) == LOW;
  esp_now_send(peer, (uint8_t *)&msg, sizeof(msg));
  delay(50);
}
`,'remote.ino')}`,
[['You want a hand-held remote with low delay and no router. Choose:',['MQTT','ESP-NOW','LoRa'],1,'It connects boards directly and is fast.']]);

les('9.3','Storing data and updating over the air',7,'For machines that live out of reach of your laptop.',`
<h2>Settings that survive power loss</h2>
${C(String.raw`
#include <Preferences.h>
Preferences prefs;

void setup() {
  Serial.begin(115200);
  prefs.begin("robot", false);
  float scale = prefs.getFloat("scale", 1.0);      // 1.0 if never saved
  int starts = prefs.getInt("starts", 0) + 1;
  prefs.putInt("starts", starts);
  Serial.printf("Start number %d, scale %.3f\n", starts, scale);
}
void loop() {}
`,'settings.ino')}
<p>Flash memory wears out after roughly 100,000 writes to the same place. Save settings when they change, not in every loop. For long logs use an SD card or the LittleFS file system.</p>
<h2>Over-the-air updates</h2><p>With the <code>ArduinoOTA</code> library the board appears as a network port in the Arduino IDE. Call <code>ArduinoOTA.begin()</code> in setup and <code>ArduinoOTA.handle()</code> in loop, set a password, and stop all motors when an update starts.</p>
<h2>Deep sleep</h2><p>A battery sensor that measures every 10 minutes should sleep in between. The chip itself needs about 10 µA asleep and over 100 mA awake with Wi-Fi. DevKit boards waste several milliamps through their USB chip and power light, so use a low-power board for long life.</p>
${C(String.raw`
esp_sleep_enable_timer_wakeup(10ULL * 60 * 1000000);   // 10 minutes in microseconds
esp_deep_sleep_start();                                // restarts from setup()
`)}`,
[['After deep sleep, the program:',['Continues at the next line','Starts again from setup()','Must be uploaded again'],1,'Store anything you need in Preferences or RTC memory.']]);

les('10.1','What a camera gives you',8,'An image is a table of numbers. Vision means finding structure in that table.',`
<p>A 320 × 240 greyscale image is 76,800 numbers from 0 (black) to 255 (white). Colour triples that. An ESP32-S3 with PSRAM can capture larger images, but processing is limited to small ones.</p>
${T(['Task','Method','Runs on'],['Follow a dark line','Compare average brightness left and right','ESP32'],['Find a red ball','Threshold on colour, take the centroid','ESP32'],['Read an AprilTag marker','Tag library','Laptop or Pi comfortably, S3 slowly'],['Is there a bar crossing here?','Small neural network','ESP32-S3'],['Label 80 kinds of object','YOLO-class network','Laptop, Jetson, phone'])}
<h2>From pixels to millimetres</h2>${Q('size on object = pixels × distance / focal length in pixels')}
<p>With a focal length of 600 pixels, one pixel at 1.5 m covers 2.5 mm. A single image has no scale unless you know the distance or include an object of known size. Put a printed marker of known size in the scene and you have both scale and orientation.</p>
<h2>Light matters more than software</h2><p>Use diffuse light, avoid shadows from behind, and fix the exposure. A ten-dollar lamp often improves results more than a week of coding.</p>
${N('A camera is a projection. Like a drawing, one view loses depth. Two views from known positions give it back, exactly as in surveying by intersection.')}`,
[['One photo of a rebar mat, no other information. Can you measure spacing in mm?',['Yes, count pixels','No, you need a scale: known distance or a reference object','Only in colour'],1,'A small near object and a large far one look identical.']]);

les('10.2','Teaching an ESP32 to recognise things',11,'You do not program the rule. You collect examples, and training finds the rule.',`
<ol><li><b>Define a narrow question.</b> “Bar crossing or not” works. “Understand the site” does not.</li><li><b>Collect images</b> with the same camera, height and light you will use. Begin with 100 to 200 per class, and include difficult ones: wet, rusty, shaded, blurred.</li><li><b>Label</b> them.</li><li><b>Split</b> into training and test sets. Keep photos from one location entirely in the test set.</li><li><b>Train</b>, for example with Edge Impulse in a browser, choosing FOMO for object positions.</li><li><b>Export</b> as an Arduino library and run it on the ESP32-S3.</li><li><b>Add failures</b> to the training set and repeat.</li></ol>
${T(['Model type','Answers','On ESP32-S3'],['Classification','What is in this image?','Good at 96 × 96'],['FOMO detection','Where are the centres of the objects?','Good, several images a second'],['YOLO detection','Boxes for many classes','Small versions only, slow'],['Segmentation','Which pixels belong to it?','No, use a computer'])}
<h2>Two numbers to judge it</h2><ul><li><b>Precision:</b> of everything it reported, how much was right?</li><li><b>Recall:</b> of everything that was there, how much did it find?</li></ul>
<p>For a safety check, a missed defect is worse than a false alarm, so favour recall and let a person review the alarms. A single “95% accuracy” means little if 95% of your images contain no defect.</p>
${N('A model is an empirical formula. It is valid inside the range of the tests behind it and unpredictable outside. A model trained on clean Ø16 bars has no opinion worth hearing about rusty Ø8 mesh.')}`,
[['100 real defects exist. The model reports 80 items, 60 of them correct. Recall is:',['75%','60%','80%'],1,'60 of 100 real defects were found. Precision is 60 of 80, or 75%.'],['The best test images are:',['Copies of training images','Photos from a place not used in training','The clearest ones'],1,'That shows whether it learned the object or just the location.']]);

les('10.3','Four ways to measure 3D',9,'Each 3D method is a surveying method you already know, automated.',`
${T(['Method','Surveying equivalent','Accuracy near 1 m','Cost'],['Rotating rangefinder','Total station: angle, angle, distance','10 to 40 mm (cheap sensors)','$30'],['Laser line triangulation','Intersection from a known baseline','0.5 to 2 mm','$40'],['Stereo or depth camera','Two theodolites','5 to 20 mm','$150 to 400'],['Photogrammetry','Aerial survey from many photos','1 to 5 mm with good photos','Phone + software'],['Survey-grade scanner','Total station, a million times a second','2 to 6 mm at site range','$20,000+'])}
<h2>Rangefinder on two servos</h2><p>Each reading becomes a point:</p>${Q('x = r·cos(tilt)·cos(pan)\ny = r·cos(tilt)·sin(pan)\nz = r·sin(tilt)')}
<h2>Laser line triangulation</h2>${F('tri','The laser and camera sit a known distance apart. Height appears as sideways shift of the line.')}
<p>It gives the best precision for little money and needs movement along the third axis: roll the scanner past the bars and record encoder position with each profile. It works best in shade, with a filter matching the laser colour.</p>
<p>Depth error of triangulation grows with the <b>square</b> of distance and falls with baseline length. Short range and long baseline are best.</p>`,
[['The depth error of a stereo camera is 4 mm at 1 m. At 2 m expect about:',['8 mm','16 mm','4 mm'],1,'It grows with distance squared.']]);

les('10.4','Working with point clouds',10,'A point cloud is a list of x, y, z. The value comes from what you extract from it.',`
<ol><li><b>Remove outliers.</b> Points with few neighbours are noise or mixed pixels.</li><li><b>Thin it out.</b> Keep one point per small cube, called voxel downsampling.</li><li><b>Find planes with RANSAC.</b> Pick three random points, form a plane, count how many points lie close to it, repeat, keep the best. This finds floors, walls and formwork.</li><li><b>Remove the plane.</b> What remains is the interesting part.</li><li><b>Cluster</b> neighbouring points into objects.</li><li><b>Fit shapes.</b> A bar is a cylinder with an axis and a radius.</li><li><b>Compare with the design</b> and report differences.</li></ol>
<h2>Try it on a rebar mat</h2><p>The simulator below fires real rays with a finite beam width at a virtual mat. Choose a sensor and see whether the bars survive.</p>
${L('scan')}
<h2>Tools</h2><p><b>CloudCompare</b> is free and works offline: open a cloud, measure, fit planes, compare with a model. <b>Open3D</b> is a Python library with all the steps above. You can also load a CSV or PLY file into the ${`<a href="#/labs/viewer">cloud viewer</a>`} in this app.</p>
${N('RANSAC is what you do by eye when you draw a best-fit line through scattered test results and ignore the obvious outliers, only repeated 1,000 times.')}`,
[['Why remove the formwork plane first?',['It saves colour','Bars then stand out as separate clusters','It improves the sensor'],1,'Otherwise bars and formwork merge into one connected cluster.']]);

les('10.5','SLAM: mapping while moving',9,'You need a map to know where you are, and your position to draw the map. SLAM solves both together.',`
<p><b>Simultaneous localisation and mapping</b> repeats four steps:</p>
<ol><li><b>Predict</b> the new position from wheels and IMU.</li><li><b>Match</b> the new scan against the map and correct the position.</li><li><b>Add</b> the scan to the map.</li><li><b>Close the loop:</b> on recognising a known place, distribute the accumulated error over the whole path.</li></ol>
${N('Loop closure is a traverse adjustment. You return to a known station, find a misclosure and distribute it by least squares over all legs. Modern SLAM is a very large least-squares adjustment.')}
<h2>Who does what</h2>${F('arch','A sensible architecture. The ESP32 keeps the machine safe and synchronous. The computer thinks.')}
${T(['Route','Hardware','Difficulty'],['Phone scan (iPhone Pro lidar, or photogrammetry app)','Phone','Low. Do this first to learn what you need'],['2D floor map','RPLIDAR A1, Raspberry Pi 5, ROS 2 with slam_toolbox','Medium'],['3D colour map','RealSense or OAK-D, laptop, RTAB-Map','Medium to high'],['3D lidar map','Livox Mid-360, Jetson, FAST-LIO','High'])}
<p><b>ROS 2</b> is a widely used framework that connects sensors, mapping and motors. <b>micro-ROS</b> lets an ESP32 take part directly. Learn it after you have built a car with working odometry.</p>
${W('Construction sites are hard for SLAM. Things move daily, corridors look alike, and dust and sun disturb sensors. Printed AprilTags at surveyed positions make it far more robust.')}`,
[['Loop closure is most like:',['Load combination','Adjusting a closed traverse','A pull-out test'],1,'It spreads the misclosure over the path.']]);

les('10.6','Mapping rebar: מוטות זיון',13,'What works, what does not, and the order in which to build it.',`
<h2>Define the question first</h2>${T(['Question','Needed accuracy','Suitable approach'],['How many bars? At what spacing, top layer?','±5 mm','Rolling inductive cart, or photo with scale marker'],['Bar diameter, Ø12 or Ø14?','better than ±1 mm','Laser line close up, or a calliper. Very hard from a distance'],['Concrete cover before pouring','±3 mm','Laser line, or depth camera close to formwork'],['Bars missing in a cage','±20 mm','Depth camera or photogrammetry'],['Bars hidden inside concrete','±5 to 10 mm depth','Commercial cover meter or GPR. Not a hobby project'])}
<h2>Why cheap lidar cannot see bars</h2><p>At 1.5 m a 2° beam makes a spot 52 mm wide. A Ø12 bar covers less than a quarter of it. You receive a blend of bar and formwork. Load the TF-Luna preset, move the distance slider and watch the bars disappear.</p>
${L('scan')}
<h2>Build it in four stages</h2>
<ol><li><b>${P('rebar-cart','Rebar spacing cart')}</b>: an ESP32, an encoder and an inductive sensor. Accurate, useful on site, a few weekends.</li><li><b>${P('scanner','Room scanner')}</b>: learn point clouds with a pan-tilt rangefinder. Maps rooms and openings, not bars.</li><li><b>${P('rebar-map','Rebar vision mapper')}</b>: camera detection on an ESP32-S3, then a depth camera and laptop for 3D.</li><li><b>Mount it on the ${P('auto-car','autonomous car')}</b> or on a rail along the formwork.</li></ol>
<h2>Turning a cloud into a report</h2><ol><li>Fit the formwork plane and rotate the data so it is horizontal.</li><li>Keep points 20 to 150 mm above it, according to cover and layers.</li><li>Split into two directions and fit lines.</li><li>Sort lines by offset. Differences are spacings.</li><li>Compare with the bar schedule. Flag gaps beyond tolerance, and state the measurement uncertainty.</li></ol>
${W('A home-built device is an aid for finding places that deserve a closer look. It is not a certified inspection instrument and does not replace the inspection your code and the responsible engineer require.')}`,
[['You need top-layer spacing to ±5 mm next month. Start with:',['A SLAM rover','The inductive cart with encoder','A room scanner with VL53L1X'],1,'It touches the problem directly, is accurate and quick to build.'],['A 2° beam at 1.5 m has a spot of about:',['5 mm','52 mm','300 mm'],1,'2 × 1500 × tan(1°) = 52 mm.']]);

les('11.1','From idea to specification',9,'“A robot that makes sandwiches” is a wish. Turn it into numbers before you buy anything.',`
<ol><li><b>Write one sentence</b> on what goes in, what comes out and how you know it worked. “Takes sliced bread and a filled spread bag, delivers a closed sandwich in under 90 s, 9 times out of 10.”</li><li><b>List functions</b> as verbs: separate a slice, move it, spread, place, close.</li><li><b>Find the riskiest function.</b> For sandwiches it is separating one soft slice from a stack. Build <b>only that</b> first, from cardboard.</li><li><b>Choose the simplest principle</b> for each function. Gravity is free and never fails.</li><li><b>Fill the budgets:</b> mass, torque, current, pins, money, time.</li><li><b>Build in stages</b>, each one working and tested.</li></ol>
<h2>Try it on your own idea</h2>${L('planner')}
<h2>Scope down</h2>${T(['Wish','First version worth building'],['Makes any sandwich','Spreads one sauce on one slice'],['Maps a construction site','Measures spacing along one line'],['Tidies the house','Pushes toys to one corner'])}
${N('This is concept design. You would not size bolts before choosing the structural system. The first prototype is your trial pit: small, cheap and aimed at the greatest uncertainty.')}`,
[['Which part of a new machine should you build first?',['The nicest one','The one most likely to fail','The enclosure'],1,'If it cannot work, you want to know before paying for everything else.']]);

les('11.2','Failure modes and safe states',8,'Robustness is designed, not added later.',`
<p>For each part ask three questions: how can it fail, what happens then, and how would the machine notice? Then rank by severity times likelihood.</p>
${T(['Part','Failure','Effect','Design answer'],['Wi-Fi link','Drops','Car keeps driving','Stop after 400 ms of silence'],['Limit switch wire','Breaks','Axis hits its end','Normally closed switch'],['Encoder','Stops counting','Controller applies full power','If power is high and count is still for 300 ms, stop'],['ESP32','Hangs','Motors stay on','Watchdog, plus pull-down on motor enable'],['Battery','Runs low','Random resets','Measure voltage, warn, then stop'],['Bread','Sticks','Empty sandwich','Sensor after each feed, then FAULT'])}
<h2>The watchdog</h2><p>A watchdog restarts the chip if your loop stops reporting. For the main loop:</p>
${C(String.raw`
void setup() {
  enableLoopWDT();     // resets the chip if loop() stops returning for several seconds
}
`)}
<h2>Safe state</h2><p>Decide for each machine what “safe” means. For a car it is motors off. For a lift it is <b>brake on</b>, because motor off would drop the load. Hardware must reach this state when power fails.</p>
${N('These are your limit states and robustness check. Assume that any single member can be lost, and make sure the result is a stop, not a collapse.')}`,
[['The safe state for a vertical lift is:',['Motor power off, load free','Brake engaged, motor off','Full speed down'],1,'Gravity still acts after power is removed.']]);

les('11.3','Testing and commissioning',7,'Test as you would accept work on site: against written criteria.',`
<ol><li><b>Component test:</b> each sensor and motor alone with a tiny program.</li><li><b>Subsystem test:</b> one station or one axis, 50 cycles.</li><li><b>Integration:</b> add one subsystem at a time and repeat the test after each.</li><li><b>Endurance:</b> run for two hours. Look for heat, loose screws and drift.</li><li><b>Abuse:</b> pull the plug, block the wheel, cover the sensor, turn off the phone.</li><li><b>Acceptance:</b> compare with the sentence you wrote at the start.</li></ol>
<h2>How many trials?</h2><p>Ten successes in a row do not prove 99% reliability. If you see no failures in n trials, the failure rate is, with 95% confidence, below about <b>3 / n</b>. After 10 clean runs it could still be as high as 26%. After 300 runs it is below 1%.</p>
<h2>Keep a log</h2><p>Record date, version, what you changed and what happened. Save every working version of the code. Git is ideal, and dated folders are fine. When something breaks, compare it with the last version that worked.</p>
${N('Eurocode and Israeli Standards rest on characteristic values from many tests. Hold your robot to the same way of thinking: report the number of trials with the result.')}
<h2>What next?</h2><p>Go to <a href="#/build">Build</a> and pick a project one step beyond what feels comfortable. After three finished builds you will be designing your own.</p>`,
[['30 runs, no failures. The true failure rate is probably:',['Zero','Below about 10%','Below 0.1%'],1,'3 / 30 = 10%.']]);
