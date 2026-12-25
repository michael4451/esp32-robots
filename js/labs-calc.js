/* Calculators. Each lab: {title, desc, group, mount(el)} */
const LAB=(id,title,group,desc,mount)=>APP.labs[id]={id,title,group,desc,mount};
const f=(x,d=1)=>Number.isFinite(x)?x.toLocaleString('en-US',{maximumFractionDigits:d,minimumFractionDigits:0}):'–';
const css=n=>getComputedStyle(document.documentElement).getPropertyValue(n).trim();
let labUid=0;
/* sliders: [key,label,min,max,step,value,unit] */
function sliders(el,defs,fn,opt={}){
  const u='l'+(++labUid),v={},c=document.createElement('div');c.className='ctl';
  c.innerHTML=defs.map(([k,l,a,b,s,x,un])=>`<label for="${u+k}">${l} <output id="${u+k}o"></output><input type="range" id="${u+k}" min="${a}" max="${b}" step="${s}" value="${x}"></label>`).join('');
  const out=document.createElement('div');out.className='out';if(opt.live!==false)out.setAttribute('aria-live','polite');
  el.append(c,out);
  const show=()=>defs.forEach(([k,,,,s,,un])=>{const i=c.querySelector('#'+u+k);v[k]=+i.value;c.querySelector('#'+u+k+'o').textContent=f(v[k],s<.1?2:s<1?1:0)+(un?' '+un:'')});
  const run=()=>{show();fn(v,out)};
  c.addEventListener('input',run);run();
  return{v,out,run,set(o){for(const k in o){const i=c.querySelector('#'+u+k);if(i)i.value=o[k]}run()}};
}
const dl=(...r)=>`<dl>${r.map(([a,b])=>`<div><dt>${a}</dt><dd>${b}</dd></div>`).join('')}</dl>`;
const say=t=>`<p class="verdict">${t}</p>`;

LAB('ohm','LED resistor','Electricity','Find the series resistor and see how much current flows.',el=>sliders(el,[['V','Supply',3,24,.1,3.3,'V'],['U','LED forward voltage',1.6,3.4,.1,2,'V'],['I','Wanted current',1,20,1,6,'mA']],(v,o)=>{
  if(v.V<=v.U){o.innerHTML=say('Supply is below the LED’s forward voltage, so it will not light properly.');return}
  const R=(v.V-v.U)/v.I*1000,E=[100,120,150,180,220,270,330,390,470,560,680,820],all=[.1,1,10,100].flatMap(m=>E.map(e=>e*m)),std=all.find(x=>x>=R-.01)||R,I=(v.V-v.U)/std*1000,P=(v.V-v.U)*I;
  o.innerHTML=dl(['Exact resistance',f(R,0)+' Ω'],['Next standard value',f(std,0)+' Ω'],['Actual current',f(I)+' mA'],['Heat in resistor',f(P,0)+' mW'])+say(P>200?'More than a normal ¼ W resistor should carry. Use a larger one.':v.I>12&&v.V<=3.4?'Fine for one LED, though an ESP32 pin is happier below 12 mA.':'A normal ¼ W resistor is enough.')}));

LAB('divider','Voltage divider','Electricity','Bring a sensor or battery voltage down to what an ESP32 pin accepts.',el=>sliders(el,[['V','Highest input',3.3,30,.1,8.4,'V'],['a','R1, top',1,220,1,100,'kΩ'],['b','R2, bottom',1,220,1,33,'kΩ']],(v,o)=>{
  const x=v.V*v.b/(v.a+v.b),I=v.V/(v.a+v.b);
  o.innerHTML=dl(['Output',f(x,2)+' V'],['Drain on source',f(I,2)+' mA'],['Multiply reading by',f((v.a+v.b)/v.b,3)])+say(x>3.3?'<b>Too high.</b> This would damage the pin. Raise R1 or lower R2.':x>2.8?'Safe for a digital pin. For an analog reading keep it below 2.8 V, where the converter is accurate.':x<1?'Safe, but you use only a small part of the range. Raise R2 for finer readings.':'Good for both digital and analog use.')}));

LAB('drive','Drive motor sizing','Motion','Torque and speed for a wheeled robot, from a free-body diagram.',el=>{
  const s=document.createElement('div');s.innerHTML='<svg viewBox="0 0 400 130" role="img" aria-label="Vehicle on a slope" style="width:100%;max-height:150px"></svg>';el.append(s);
  sliders(el,[['m','Total mass',.2,30,.1,1.2,'kg'],['slope','Slope',0,35,1,15,'°'],['crr','Rolling resistance',.01,.3,.01,.02,''],['v','Speed',.05,2,.05,.4,'m/s'],['a','Acceleration',.1,2,.1,.5,'m/s²'],['d','Wheel diameter',30,250,5,65,'mm'],['n','Driven wheels',1,4,1,2,''],['mu','Friction, tyre on ground',.2,1,.05,.6,'']],(v,o)=>{
  const r=SIM.drive(v),x=v.slope;
  s.firstChild.innerHTML=`<g transform="rotate(${-x} 60 112)" fill="none" stroke="var(--ink)" stroke-width="2"><path d="M20 112H380" /><rect x="150" y="64" width="80" height="28" fill="var(--mask)" stroke="none"/><circle cx="168" cy="99" r="12" fill="var(--bg)"/><circle cx="212" cy="99" r="12" fill="var(--bg)"/><path stroke="var(--copper)" stroke-width="3" d="M235 78h${Math.min(110,20+r.F*4)}m-9 -6l9 6l-9 6"/></g>`;
  const grip=v.mu*v.m*9.81*Math.cos(x*Math.PI/180)*(v.n>=4?1:.6);
  o.innerHTML=dl(['Force needed',f(r.F,2)+' N'],['Torque per wheel',f(r.kgcm,2)+' kg·cm'],['Stall torque to buy (×3)',f(r.kgcm*3)+' kg·cm'],['Speed under load',f(r.rpm,0)+' rpm'],['Mechanical power',f(r.P)+' W'])+say(r.F>grip?`<b>The wheels will slip.</b> Grip is only about ${f(grip)} N. Drive all wheels, use better tyres or reduce the slope.`:r.kgcm*3<=1.0&&r.rpm<=180?'A common TT gear motor (about 1 kg·cm at stall) can do this.':r.kgcm*3<=12?'Look for a metal gear motor such as N20 for the low end or JGA25-370 for the high end.':'You need a 37 mm or larger gear motor and a driver rated for its stall current.')+`<p class="verdict" style="color:var(--muted)">Grip assumes 60% of the weight on driven wheels unless all four are driven.</p>`})});

LAB('arm','Arm moment and servo size','Motion','A cantilever check for the shoulder joint, in servo units.',el=>{
  const s=document.createElement('div');s.innerHTML='<svg viewBox="0 0 400 120" role="img" aria-label="Horizontal arm with moment diagram" style="width:100%;max-height:150px"></svg>';el.append(s);
  sliders(el,[['L','Reach to payload',40,600,5,240,'mm'],['p','Payload and gripper',0,1500,10,150,'g'],['w','Arm weight',10,1500,10,140,'g'],['e','Elbow servo weight',0,200,5,55,'g'],['x','Elbow position',0,100,5,50,'%'],['j','Dynamic factor',1,2,.1,1.3,'']],(v,o)=>{
  const Ms=(v.p*v.L+v.w*v.L/2+v.e*v.L*v.x/100)/1e4,M=Ms*v.j,b=M*3,l=60+v.L/600*300;
  s.firstChild.innerHTML=`<path d="M60 20v40" stroke="var(--ink)" stroke-width="5"/><path d="M60 40H${l}" stroke="var(--mask)" stroke-width="7"/><circle cx="${60+(l-60)*v.x/100}" cy="40" r="7" fill="var(--copper)"/><path d="M${l} 40v22m-6 -8l6 8l6 -8" stroke="var(--copper)" stroke-width="3" fill="none"/><path d="M60 75H${l}L60 ${Math.min(116,75+M*3)}z" fill="var(--copper)" opacity=".45"/><text x="${l+10}" y="80" font-size="12" fill="var(--muted)">moment</text>`;
  const S=[['SG90',1.8],['MG996R',10],['DS3225',25],['60 kg class servo',60]].find(x=>x[1]>=b);
  o.innerHTML=dl(['Static moment',f(Ms,2)+' kg·cm'],['With dynamics',f(M,2)+' kg·cm'],['Buy at least',f(b)+' kg·cm'],['In N·m',f(M*.0980665,3)])+say(S?`<b>${S[0]}</b> (advertised ${S[1]} kg·cm) is a suitable class.`:'Beyond hobby servos. Use a geared stepper, or balance the arm with a spring or counterweight.')})});

LAB('gear','Steps, belts and screws','Motion','Resolution, speed and force of a linear axis.',el=>{
  const k=document.createElement('p');k.innerHTML='<label>Drive <select><option value="belt">GT2 belt and pulley</option><option value="screw">Lead screw</option></select></label>';el.append(k);const sel=k.querySelector('select');
  const S=sliders(el,[['m','Microsteps',1,32,1,16,''],['t','Pulley teeth (belt)',12,60,1,20,''],['p','Lead (screw)',1,20,1,8,'mm'],['T','Motor torque used',.05,1.5,.05,.2,'N·m'],['r','Motor speed',30,900,10,300,'rpm']],(v,o)=>{
  const belt=sel.value==='belt',lead=belt?v.t*2:v.p,sp=200*v.m/lead,F=2*Math.PI*v.T*(belt?.95:.35)/(lead/1000),mm=v.r/60*lead;
  o.innerHTML=dl(['Steps per mm',f(sp,2)],['One microstep',f(1000/sp,1)+' µm'],['Linear speed',f(mm,0)+' mm/s'],['Push force',f(F,0)+' N'],['Pulse rate',f(mm*sp/1000,1)+' kHz'])+say(belt?'A belt is fast but does not hold a vertical load when power is off.':'A T8 screw with lead 2 to 4 mm holds its load without power. With lead 8 mm it may slip down.')+(v.r>600?say('Above 600 rpm most steppers have little torque left.'):'')});
  sel.onchange=S.run});

LAB('wire','Wire voltage drop','Power','Is this wire thick enough for the motor?',el=>sliders(el,[['V','Supply',3.3,24,.1,7.4,'V'],['I','Current',.1,30,.1,3,'A'],['L','Length, one way',.05,5,.05,.5,'m'],['A','Copper area',.05,4,.05,.25,'mm²']],(v,o)=>{
  const R=.0175*2*v.L/v.A,U=R*v.I,p=U/v.V*100,j=v.I/v.A;
  o.innerHTML=dl(['Resistance, both ways',f(R*1000,0)+' mΩ'],['Voltage lost',f(U,2)+' V'],['Share of supply',f(p)+' %'],['Current density',f(j,1)+' A/mm²'])+say(j>12?'<b>Too thin.</b> It may overheat.':j>7?'Warm in continuous use. Go one size up, especially in a bundle.':p>5?'Heat is fine, but the voltage drop is large. Use a thicker or shorter wire.':'Good. A thin breadboard jumper is only about 0.1 mm².')}));

LAB('budget','Battery and power budget','Power','Add your parts, get running time, peak current and fuse size.',el=>{
  const items=[['ESP32 with Wi-Fi',5,.18,.5,1],['Small sensors',3.3,.03,.05,1],['TT gear motor',6,.25,1.5,2],['SG90 / MG90S servo',5,.15,.7,0],['MG996R servo',6,.6,2.5,0],['NEMA 17 + driver',12,.8,1.5,0],['Camera board',5,.3,.5,0],['LED light 5 W',5,1,1,0],['Raspberry Pi 5',5,1.4,5,0]];
  const d=document.createElement('div');d.className='ctl';d.innerHTML=items.map((x,i)=>`<label>${x[0]}<input type="number" min="0" max="20" value="${x[4]}" data-i="${i}"></label>`).join('');el.append(d);
  const S=sliders(el,[['s','Li-ion cells in series',1,6,1,2,'S'],['c','Capacity',.5,20,.1,2.6,'Ah']],(v,o)=>{
   let W=0,Wp=0;d.querySelectorAll('input').forEach(n=>{const x=items[n.dataset.i],q=Math.max(0,+n.value||0);W+=q*x[1]*x[2];Wp+=q*x[1]*x[3]});W/=.88;Wp/=.88;
   const V=v.s*3.6,E=V*v.c*.8,Ip=Wp/V;
   o.innerHTML=dl(['Average power',f(W)+' W'],['Running time',W?E/W>=1?f(E/W)+' h':f(E/W*60,0)+' min':'–'],['Peak current',f(Ip)+' A'],['Discharge rate',f(Ip/v.c)+' C'],['Fuse',(([1,2,3,5,7.5,10,15,20,25,30].find(x=>x>=Ip*1.25))||'over 30')+' A'],['Full voltage',f(v.s*4.2)+' V'])+say(Ip/v.c>10?'Peak demand is high for ordinary Li-ion cells. Use high-drain cells or a LiPo pack.':'Within reach of ordinary quality cells, if their data sheet confirms the current.')+`<p class="verdict" style="color:var(--muted)">Assumes 88% converter efficiency, 80% usable capacity and all peaks at once.</p>`});
  d.addEventListener('input',S.run)});

const PINS=(()=>{const o={},ok='Safe for anything. Recommended.',a=(k,n,t)=>n.forEach(x=>o[x]=[k,t]);
 a('ok',[16,17,18,19,21,22,23],ok);a('ok',[25,26,27],'Safe for input and output. Analog reading (ADC2) does not work while Wi-Fi is on.');a('ok',[32,33],'Safe for anything, including analog reading with Wi-Fi on (ADC1).');
 a('ok',[4],'Safe. Analog reading does not work while Wi-Fi is on.');a('ok',[13],'Safe. Analog reading does not work while Wi-Fi is on.');a('care',[14],'Usable, but gives a short signal during start-up. Avoid it for motors and relays.');
 a('in',[34,35,36,39],'Input only, with no internal pull-up. Good for analog with Wi-Fi on. Add an external resistor for buttons.');
 a('care',[0],'Connected to the BOOT button. LOW at power-up enters upload mode.');a('care',[2],'Boot pin, and often the on-board LED. Must not be held HIGH during upload.');a('care',[5],'Boot pin that is HIGH at start-up. Common as SPI chip select.');a('care',[12],'Boot pin. If held HIGH at power-up, the board does not start. Avoid.');a('care',[15],'Boot pin that is HIGH at start-up. Usable afterwards.');
 a('care',[1,3],'Serial link used for uploading and Serial Monitor (1 = TX, 3 = RX). Leave free.');a('no',[6,7,8,9,10,11],'Connected to the internal flash memory. Never use.');
 o[21][1]+=' Default I²C data (SDA).';o[22][1]+=' Default I²C clock (SCL).';o[18][1]+=' Default SPI clock.';o[19][1]+=' Default SPI MISO.';o[23][1]+=' Default SPI MOSI.';o[16][1]='Safe on WROOM modules. Taken by PSRAM on WROVER modules. Often serial port 2 RX.';o[17][1]='Safe on WROOM modules. Taken by PSRAM on WROVER modules. Often serial port 2 TX.';return o})();
LAB('pins','Pin explorer','Board','Which GPIO can do what on the classic ESP32 DevKit.',el=>{
  const w=document.createElement('div');w.innerHTML=`<div class="key"><span><i style="background:var(--mask)"></i>Free to use</span><span><i style="background:var(--blue)"></i>Input only</span><span><i style="background:var(--copper)"></i>With conditions</span><span><i style="background:var(--red)"></i>Never use</span></div><div class="pins">${Object.keys(PINS).map(p=>`<button type="button" class="${PINS[p][0]}" data-p="${p}" aria-pressed="false">${p}</button>`).join('')}</div><p class="out verdict" aria-live="polite">Choose a pin.</p>`;el.append(w);
  w.querySelector('.pins').onclick=e=>{const b=e.target.closest('button');if(!b)return;w.querySelectorAll('button').forEach(x=>x.setAttribute('aria-pressed',x===b));w.querySelector('.out').innerHTML=`<b>GPIO ${b.dataset.p}.</b> ${PINS[b.dataset.p][1]}`}});

LAB('planner','Machine planner','Design','Tick what your machine must do. Get parts, lessons and the first test to run.',el=>{
  const O=[
  ['drive','Drive around on wheels','Two DC gear motors with encoders, TB6612 or larger driver',7,'drive','Drive 2 m straight with the final weight on board',['5.2','8.4']],
  ['rail','Move accurately along a line','NEMA 17 stepper, TMC2209, belt or screw, home switch',4,'gear','100 moves, still within 1 mm of the start',['5.5','5.6']],
  ['arm','Reach and pick things up','3 to 4 servos, separate 6 V supply',4,'arm','Hold the heaviest object fully stretched for one minute',['5.4','8.5']],
  ['feed','Separate single items from a stack','Magazine, slot, flat pusher, break-beam sensor',2,'sandwich','20 single items in a row, by hand, in cardboard',['3.4','7.3']],
  ['pour','Dispense liquid or paste','Peristaltic pump, MOSFET, load cell to check the amount',3,null,'Weigh ten portions and compare',['1.6','4.7']],
  ['avoid','Avoid obstacles','VL53L0X or VL53L1X distance sensors',2,null,'Stop from full speed before a dark box',['4.3']],
  ['tilt','Measure tilt or vibration','MPU6050, or ADXL355 for low levels',2,null,'Compare with a known angle or a plank of known frequency',['4.4']],
  ['weigh','Weigh or feel force','Load cell and HX711',2,null,'Three known weights, straight line fit',['4.7']],
  ['metal','Find or count steel bars','NPN inductive sensor and measuring wheel',3,null,'Ten passes over the same bars within ±2 mm',['4.7','10.6']],
  ['recognise','Recognise objects','ESP32-S3 camera board and a FOMO model, or a laptop for many classes',0,null,'50 photos from a new place, count what it missed',['10.1','10.2']],
  ['map','Make a 3D map','Rangefinder on pan-tilt for rooms. Depth camera and laptop for detail',4,'scan','Scan a flat wall and measure how flat it appears',['10.3','10.4','10.5']],
  ['phone','Be controlled from a phone','Built-in Wi-Fi, nothing to buy',0,null,'Turn off the phone while moving: it must stop',['9.1']],
  ['outdoor','Work outdoors or on site','IP65 box, cable glands, LiFePO₄ battery, larger wheels',0,'budget','Two hours in sun and dust, then inspect',['6.1','6.3','11.2']]];
  const w=document.createElement('div');w.innerHTML=`<div class="checks">${O.map(o=>`<label><input type="checkbox" value="${o[0]}">${o[1]}</label>`).join('')}</div><div class="out" aria-live="polite"></div>`;el.append(w);
  const run=()=>{const on=O.filter(o=>w.querySelector(`[value=${o[0]}]`).checked),out=w.querySelector('.out');if(!on.length){out.innerHTML=say('Tick one or more functions. For a sandwich maker, try the line, single items and paste.');return}
   const pins=on.reduce((s,o)=>s+o[3],0)+2,has=k=>on.some(o=>o[0]===k);
   out.innerHTML=T(['Function','What to use','Prove this first','Read'],...on.map(o=>[o[1],o[2]+(o[4]?` (<a href="#/labs/${o[4]}">size it</a>)`:''),o[5],o[6].map(i=>A(i,i)).join(', ')]))+dl(['Pins, about',pins+' of 20 usable'],['Motion systems',on.filter(o=>['drive','rail','arm'].includes(o[0])).length])+
   (pins>18?say('<b>Short of pins.</b> Use a PCA9685 board for servos, an MCP23017 for buttons, or two ESP32 boards linked by ESP-NOW.'):'')+(has('map')||has('recognise')?say('Plan for a laptop or Raspberry Pi beside the ESP32. See '+A('0.2','what the ESP32 cannot do')+'.'):'')+(on.length>4?say('That is a large first version. Choose the two functions with the greatest doubt and build only those.'):'')+say('Every machine also needs a fuse, a switch, a safe state and an emergency stop if it can pinch, cut or run away.')};
  w.addEventListener('change',run);run()});
