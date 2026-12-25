(()=>{
const $=s=>document.querySelector(s),main=$('#main'),shell=$('.shell'),side=$('#side');
const store={get(k,d){try{return JSON.parse(localStorage.getItem('lp.'+k))??d}catch(e){return d}},set(k,v){try{localStorage.setItem('lp.'+k,JSON.stringify(v))}catch(e){}}};
let done=store.get('done',{}),steps=store.get('steps',{});
const byId=(a,i)=>a.find(x=>x.id===i),count=m=>APP.lessons.filter(l=>l.m===m&&done[l.id]).length,total=m=>APP.lessons.filter(l=>l.m===m).length;
const level=['','First build','Easy','Medium','Demanding','Long project'];
const nextLesson=()=>APP.lessons.find(l=>!done[l.id]);

function sidebar(cur){
  side.innerHTML=cur.kind==='build'?`<h2>Builds</h2><ul>${APP.projects.map(p=>`<li><a href="#/build/${p.id}" ${cur.id===p.id?'aria-current="page"':''}>${p.title}</a></li>`).join('')}</ul>`:
  APP.modules.map(m=>`<h2>${m.n}. ${m.title}</h2><ul>${APP.lessons.filter(l=>l.m===m.n).map(l=>`<li><a href="#/learn/${l.id}" ${cur.id===l.id?'aria-current="page"':''}><span class="dot ${done[l.id]?'on':''}" ${done[l.id]?'role="img" aria-label="done"':''}></span>${l.title}</a></li>`).join('')}</ul>`).join('');
  const a=side.querySelector('[aria-current]');if(a)side.scrollTop=a.offsetTop-side.clientHeight/2;
}
function page(html,{title,tab,nav,wide}){
  main.innerHTML=html;shell.classList.toggle('wide',!nav);$('#menuBtn').style.visibility=nav?'':'hidden';if(nav)sidebar(nav);
  document.querySelectorAll('[data-tab]').forEach(a=>a.dataset.tab===tab?a.setAttribute('aria-current','page'):a.removeAttribute('aria-current'));
  document.title=(title?title+' | ':'')+'Load Path to Logic';side.classList.remove('open');$('#menuBtn').setAttribute('aria-expanded','false');
  main.querySelectorAll('[data-lab]').forEach(e=>mountLab(e,e.dataset.lab));
}
function mountLab(e,id,head=true){const l=APP.labs[id];if(!l)return;e.className='lab';if(head)e.innerHTML=`<h3>${l.title}</h3><div class="d">${l.desc}</div>`;l.mount(e)}

/* pages */
function home(){
  const n=nextLesson(),started=Object.keys(done).length>0;
  page(`<section class="hero"><canvas id="heroC" role="img" aria-label="A reinforcement mat being scanned point by point"></canvas><p class="cap">Simulated laser scan, Ø16 at 150 mm</p><div>
  <h1>Learn to build machines that move, sense and decide</h1><p>A complete ESP32 course for a structural engineer. It starts at Ohm’s law and ends with a car, a robot arm, a sandwich maker and a scanner for rebar. It works without internet.</p>
  <div class="row">${n?`<a class="btn" href="#/learn/${n.id}">${started?'Continue: '+n.title:'Start the first lesson'}</a>`:'<a class="btn" href="#/build">All lessons done: choose a build</a>'}<a class="btn quiet" href="#/build">See the builds</a></div></div></section>
  <div class="page w"><h2>The course</h2>${modTable()}<h2>What you will build</h2>${builds(APP.projects.filter(p=>['wifi-car','sandwich','rebar-cart','rebar-map'].includes(p.id)))}<p style="margin-top:18px"><a href="#/build">All ${APP.projects.length} builds</a></p>
  <h2>Keep it on your phone</h2><p style="max-width:62ch">Open this site once while online. Then use “Install app” in Chrome or Edge, or Share → Add to Home Screen on iPhone. <span id="off"></span></p></div>`,{tab:''});
  hero();offline();
}
function hero(){const c=$('#heroC'),x=c.getContext('2d'),r=SIM.scan({D:750,dia:16,s:150,step:.55,beam:.05,noise:1.2,W:900,H:480}),still=matchMedia('(prefers-reduced-motion:reduce)').matches;
  let W,H,t=still?1:.35,ya=.45;const fit=()=>{const d=Math.min(2,devicePixelRatio||1);W=c.clientWidth;H=c.clientHeight;c.width=W*d;c.height=H*d;x.setTransform(d,0,0,d,0,0);draw()};
  const draw=()=>{x.clearRect(0,0,W,H);const n=Math.floor(r.pts.length*t),k=Math.max(W/1500,H/900),cy=Math.cos(ya),sy=Math.sin(ya),cx=W>800?W*.62:W*.5;for(let q=0;q<2;q++){x.fillStyle=q?'#eba36c':'#2f6b54';for(let i=0;i<n;i++){const p=r.pts[i],bar=p[1]<r.yPanel-18?1:0;if(bar!==q)continue;const a=p[0],b=p[1]-750;x.fillRect(cx+(a*cy+b*sy)*k,H*.45-p[2]*k,q?2:1.4,q?2:1.4)}}
   if(t<1&&n){const p=r.pts[n-1];x.strokeStyle='#ff8a7d';x.lineWidth=1.5;x.beginPath();x.moveTo(cx,H*1.05);x.lineTo(cx+(p[0]*cy+(p[1]-750)*sy)*k,H*.45-p[2]*k);x.stroke()}};
  new ResizeObserver(fit).observe(c);if(!still)loop(c,dt=>{if(t<1){t=Math.min(1,t+dt/7);draw()}})}
const modTable=()=>`<table class="reg"><tbody>${APP.modules.map(m=>{const f=APP.lessons.find(l=>l.m===m.n&&!done[l.id])||APP.lessons.find(l=>l.m===m.n),c=count(m.n),n=total(m.n);return`<tr data-href="#/learn/${f.id}"><td>${m.n}</td><td><a href="#/learn/${f.id}">${m.title}</a><small>${m.blurb}</small></td><td class="num">${c} of ${n}<div class="bar"><i style="width:${c/n*100}%"></i></div></td></tr>`}).join('')}</tbody></table>`;
const builds=a=>a.map(p=>{const n=p.steps.length,k=(steps[p.id]||[]).length;return`<div class="build"><div><h3><a href="#/build/${p.id}">${p.title}</a></h3><p>${p.sum}</p></div><div class="meta">${level[p.level]}<br>${p.time}, ${p.cost}${k?`<br>${k} of ${n} steps done`:''}</div></div>`}).join('');
function learn(){page(`<div class="page w"><h1>Learn</h1><p class="lede">${APP.lessons.length} short lessons, about ${Math.round(APP.lessons.reduce((s,l)=>s+l.min,0)/60)} hours of reading. Take them in order the first time.</p>${modTable()}
  ${APP.modules.map(m=>`<h2>${m.n}. ${m.title}</h2><table class="reg"><tbody>${APP.lessons.filter(l=>l.m===m.n).map(l=>`<tr data-href="#/learn/${l.id}"><td>${l.id}</td><td><a href="#/learn/${l.id}">${l.title}</a><small>${l.lede}</small></td><td class="num opt">${done[l.id]?'Done':l.min+' min'}</td></tr>`).join('')}</tbody></table>`).join('')}</div>`,{title:'Learn',tab:'learn'})}
function lesson(id){
  const i=APP.lessons.findIndex(l=>l.id===id);if(i<0)return missing();const l=APP.lessons[i],m=APP.modules[l.m],a=APP.lessons[i-1],b=APP.lessons[i+1];
  page(`<article class="page"><div class="block"><div>Lesson <b>${l.id}</b></div><div>${m.title}</div><div>${l.min} min</div><div id="st">${done[id]?'Done':'Not done yet'}</div></div>
  <h1>${l.title}</h1><p class="lede">${l.lede}</p>${l.body}
  ${l.q.length?`<section class="quiz"><h2 style="margin-top:1em">Check yourself</h2>${l.q.map((q,n)=>`<fieldset data-q="${n}"><legend>${q[0]}</legend>${q[1].map((o,k)=>`<label><input type="radio" name="q${n}" value="${k}">${esc(o)}</label>`).join('')}<p class="why" aria-live="polite"></p></fieldset>`).join('')}</section>`:''}
  <div class="row"><button class="btn ${done[id]?'quiet':''}" id="mark">${done[id]?'Mark as not done':b?'Done, next lesson':'Mark as done'}</button></div>
  <nav class="pager" aria-label="Lessons">${a?`<a href="#/learn/${a.id}">← ${a.title}</a>`:'<span></span>'}${b?`<a href="#/learn/${b.id}">${b.title} →</a>`:'<a href="#/build">Go to the builds →</a>'}</nav></article>`,{title:l.title,tab:'learn',nav:{kind:'learn',id}});
  main.querySelectorAll('fieldset').forEach(fs=>fs.onchange=e=>{const q=l.q[fs.dataset.q],v=+e.target.value;fs.querySelectorAll('label').forEach((x,k)=>x.className=k===v?(v===q[2]?'right':'wrong'):'');fs.querySelector('.why').innerHTML=v===q[2]?`<b>Correct.</b> ${q[3]}`:'<b>Not this one.</b> Try another answer.'});
  $('#mark').onclick=()=>{const was=done[id];if(was)delete done[id];else done[id]=1;store.set('done',done);if(!was&&b)location.hash='#/learn/'+b.id;else{const y=scrollY;lesson(id);scrollTo(0,y)}};
}
function wiring(p){
  const col=['--mask','--copper','--blue','--red'],mods=[];p.wiring.forEach(r=>{let m=mods.find(x=>x.n===r[0]);if(!m)mods.push(m={n:r[0],r:[]});m.r.push(r)});
  let y=34,s='',i=0;const rows=[];for(const m of mods){const h=m.r.length*24+30;s+=`<rect x="430" y="${y}" width="320" height="${h}" fill="var(--bg)" stroke="var(--ink)" stroke-width="1.5" rx="3"/><text x="442" y="${y+19}" font-weight="600">${m.n}</text>`;m.r.forEach((r,k)=>{const yy=y+38+k*24;rows.push([r,yy,i]);s+=`<text x="452" y="${yy+4}" font-size="13">${r[1]}</text><circle cx="430" cy="${yy}" r="4" fill="var(--ink)"/>`});y+=h+14;i++}
  const H=y+2;s=`<rect x="20" y="16" width="170" height="${H-34}" fill="var(--mask-soft)" stroke="var(--mask)" stroke-width="2" rx="3"/><text x="105" y="42" text-anchor="middle" font-weight="600">ESP32 and power</text>`+s;
  rows.forEach(([r,yy,m])=>{const pw=!/^\d+$/.test(r[2]),g=r[2]==='GND',c=pw?(g?'--ink':'--red'):col[m%3];if(r[2]==='-')return;s+=`<path d="M190 ${yy}H430" stroke="var(${c})" stroke-width="2" fill="none" ${g?'stroke-dasharray="6 4"':''}/><circle cx="190" cy="${yy}" r="4" fill="var(${c})"/><text x="180" y="${yy+4}" text-anchor="end" font-size="13" font-weight="600">${pw?r[2]:'GPIO '+r[2]}</text>`});
  return`<figure style="overflow-x:auto"><svg class="wire" viewBox="0 0 770 ${H}" style="max-height:none" role="img" aria-label="Wiring diagram, same content as the table below" font-family="var(--body)" font-size="14" fill="var(--ink)">${s}</svg><figcaption>Red: supply. Dashed: ground. Other colours: signals.</figcaption></figure>`}
function project(id){
  const p=byId(APP.projects,id);if(!p)return missing();const k=new Set(steps[id]||[]);
  page(`<article class="page"><div class="block"><div>${level[p.level]}</div><div>${p.time}</div><div>${p.cost}</div><div id="pc"></div></div><h1>${p.title}</h1><p class="lede">${p.sum}</p>${p.what}${p.warn?W(p.warn,'Limits of this build'):''}
  <h2>Read first</h2><ul>${p.learn.map(i=>`<li><a href="#/learn/${i}">${i} ${byId(APP.lessons,i).title}</a>${done[i]?' (done)':''}</li>`).join('')}</ul>${p.fig?F(...p.fig):''}${p.lab?L(p.lab):''}
  <h2>Parts</h2>${T(['Part','Quantity','Approx. price'],...p.bom)}
  <h2>Wiring</h2>${wiring(p)}${T(['Module','Its pin','ESP32','Note'],...p.wiring.map(r=>[r[0],r[1],/^\d+$/.test(r[2])?'<b>GPIO '+r[2]+'</b>':r[2],r[3]]))}${N(p.power,'Power')}
  <h2>Build it</h2><ol class="steps">${p.steps.map((s,i)=>`<li><input type="checkbox" id="s${i}" value="${i}" ${k.has(i)?'checked':''}><label for="s${i}">${s}</label></li>`).join('')}</ol>
  <h2>Program</h2>${p.code.map(c=>C(c[1],c[0])).join('')}
  <h2>Accept it only when</h2><ul>${p.tests.map(t=>`<li>${t}</li>`).join('')}</ul>
  <h2>If it does not work</h2>${T(['What you see','What to do'],...p.faults)}<h2>Take it further</h2><ul>${p.next.map(t=>`<li>${t}</li>`).join('')}</ul></article>`,{title:p.title,tab:'build',nav:{kind:'build',id}});
  const pc=()=>$('#pc').textContent=`${k.size} of ${p.steps.length} steps`;pc();
  $('.steps').onchange=e=>{const v=+e.target.value;e.target.checked?k.add(v):k.delete(v);steps[id]=[...k];store.set('steps',steps);pc()};
}
const build=()=>page(`<div class="page w"><h1>Build</h1><p class="lede">Each build has a parts list, wiring, full program, acceptance tests and a fault table. They are in a sensible order.</p>${builds(APP.projects)}
  <h2>Your own machine</h2><p>Tick what it must do. You get a starting list of parts and the first experiment to run.</p>${L('planner')}</div>`,{title:'Build',tab:'build'});
function labs(){const g=[...new Set(Object.values(APP.labs).map(l=>l.group))];page(`<div class="page w"><h1>Labs</h1><p class="lede">Calculators and simulators to use before you spend money.</p>${g.map(x=>`<h2>${x}</h2><div class="labindex">${Object.values(APP.labs).filter(l=>l.group===x).map(l=>`<a href="#/labs/${l.id}"><b>${l.title}</b><span>${l.desc}</span></a>`).join('')}</div>`).join('')}</div>`,{title:'Labs',tab:'labs'})}
function lab(id){const l=APP.labs[id];if(!l)return missing();page(`<div class="page w"><p><a href="#/labs">← All labs</a></p><h1>${l.title}</h1><p class="lede">${l.desc}</p><div id="lb"></div></div>`,{title:l.title,tab:'labs'});mountLab($('#lb'),id,false)}
const ref=()=>page(`<div class="page w"><h1>Reference</h1><p class="lede">For when you are at the bench. <a href="#/ref/faults">Faults</a>, <a href="#/ref/pins">pins</a>, <a href="#/ref/parts">parts</a>, <a href="#/ref/glossary">glossary</a>, <a href="#/ref/units">units</a>.</p>
  <h2 id="faults">Symptoms and causes</h2>${T(['What you see','Check in this order'],...APP.faults)}<h2 id="pins">Pins of the classic ESP32</h2>${L('pins')}<h2 id="parts">Common parts</h2>${T(['Part','Purpose','Supply','Connects by','Note'],...APP.parts)}
  <h2 id="glossary">Glossary, English and Hebrew</h2><dl class="gloss">${APP.glossary.map(g=>`<dt>${g[0]}</dt><dd lang="he" dir="auto">${g[1]}</dd><dd class="def">${g[2]}</dd>`).join('')}</dl>
  <h2 id="units">Units and quick numbers</h2>${T(['Quantity','Conversion'],['Torque','1 kg·cm = 0.0981 N·m, and 1 N·m = 10.2 kg·cm'],['Acceleration','1 g = 9.81 m/s², and 1 mg = 0.00981 m/s²'],['Energy','1 Wh = 3600 J, and Wh = V × Ah'],['Speed','mm/s = rpm × π × diameter in mm / 60'],['Beam spot','2 × distance × tan(cone / 2)'],['Li-ion cell','3.0 V empty, 3.6 V nominal, 4.2 V full'],['ESP32 pin','0 to 3.3 V, up to about 20 mA'])}
  <h2>Your progress</h2><p>Progress is stored only in this browser.</p><button class="btn quiet" id="reset">Clear my progress</button></div>`,{title:'Reference',tab:'ref'});
const missing=()=>page('<div class="page"><h1>Nothing here</h1><p>This address does not match a page. <a href="#/">Go to the start</a> or use Search.</p></div>',{title:'Not found'});

let first=true;
function route(){const[,a,b]=(location.hash||'#/').split('/');if(a==='learn')b?lesson(b):learn();else if(a==='build')b?project(b):build();else if(a==='labs')b?lab(b):labs();else if(a==='ref')ref();else if(!a)home();else missing();
  const t=a==='ref'&&b&&document.getElementById(b);t?t.scrollIntoView():scrollTo(0,0);if(!first)main.focus({preventScroll:true});first=false}
addEventListener('hashchange',route);

/* actions */
let tt;function toast(m,act,fn){const e=$('#toast');e.innerHTML=`<span>${m}</span>`;if(act){const b=document.createElement('button');b.textContent=act;b.onclick=()=>{e.hidden=true;fn()};e.append(b)}e.hidden=false;clearTimeout(tt);if(!act||act==='Undo')tt=setTimeout(()=>e.hidden=true,act?8000:2500)}
document.addEventListener('click',async e=>{
  const c=e.target.closest('[data-copy]');if(c){const t=c.closest('.code').querySelector('code').textContent;try{await navigator.clipboard.writeText(t);c.textContent='Copied';setTimeout(()=>c.textContent='Copy',1500)}catch(x){const r=document.createRange();r.selectNodeContents(c.closest('.code').querySelector('code'));getSelection().removeAllRanges();getSelection().addRange(r);toast('Selected. Press Ctrl+C to copy.')}return}
  const r=e.target.closest('tr[data-href]');if(r&&!e.target.closest('a')&&!getSelection().toString())location.hash=r.dataset.href;
  if(e.target.id==='reset'){const o=[done,steps];done={};steps={};store.set('done',done);store.set('steps',steps);toast('Progress cleared.','Undo',()=>{[done,steps]=o;store.set('done',done);store.set('steps',steps)})}
});
$('#menuBtn').onclick=e=>{const o=side.classList.toggle('open');e.currentTarget.setAttribute('aria-expanded',o)};
$('#themeBtn').onclick=()=>{const h=document.documentElement,d=h.dataset.theme?h.dataset.theme==='dark':matchMedia('(prefers-color-scheme:dark)').matches;h.dataset.theme=d?'light':'dark';try{localStorage.setItem('lp.theme',h.dataset.theme)}catch(e){}dispatchEvent(new Event('themechange'))};

/* search */
const strip=h=>h.replace(/<svg[\s\S]*?<\/svg>/g,' ').replace(/<[^>]+>/g,' ').replace(/&[a-z]+;/g,' ').replace(/\s+/g,' ');
let index;const mk=()=>index||(index=[...APP.lessons.map(l=>['Lesson '+l.id,l.title,'#/learn/'+l.id,strip(l.lede+' '+l.body)]),...APP.projects.map(p=>['Build',p.title,'#/build/'+p.id,strip(p.sum+p.what+p.bom.join(' ')+p.steps.join(' ')+p.code.map(c=>c[1]).join(' '))]),...Object.values(APP.labs).map(l=>['Lab',l.title,'#/labs/'+l.id,l.desc]),...APP.glossary.map(g=>['Term',g[0]+' · '+g[1],'#/ref/glossary',g[2]]),...APP.parts.map(p=>['Part',p[0],'#/ref/parts',p.slice(1).join('. ')]),...APP.faults.map(p=>['Fault',p[0],'#/ref/faults',p[1]])].map(x=>[...x,(x[1]).toLowerCase(),x[3].toLowerCase()]));
function search(){const w=$('#q').value.toLowerCase().trim().split(/\s+/).filter(Boolean),R=$('#results');if(!w.length){R.innerHTML='<p>Try “torque”, “rebar”, “מנוע” or “brownout”.</p>';return}
  const r=mk().map(x=>{let s=0;for(const k of w){const a=x[4].includes(k),b=x[5].includes(k);if(!a&&!b)return null;s+=(a?10:0)+(b?1:0)+(x[4].startsWith(k)?5:0)}return[s,x]}).filter(Boolean).sort((a,b)=>b[0]-a[0]).slice(0,25);
  R.innerHTML=r.length?r.map(([,x])=>{const i=Math.max(0,x[5].indexOf(w[0])-40);return`<a href="${x[2]}"><b>${esc(x[1])}</b> <span style="color:var(--muted)">${x[0]}</span><small>${i?'… ':''}${esc(x[3].slice(i,i+130))}</small></a>`}).join(''):'<p>No match. Try a shorter word, or the English term.</p>'}
const dlg=$('#searchDlg'),openS=()=>{dlg.showModal();$('#q').select();search()};
$('#searchBtn').onclick=openS;$('#q').oninput=search;$('#results').onclick=e=>{if(e.target.closest('a'))dlg.close()};
dlg.querySelector('form').onsubmit=e=>{if(e.submitter&&document.activeElement===$('#q')){e.preventDefault();const a=$('#results a');if(a)a.click()}};
dlg.onclick=e=>{if(e.target===dlg)dlg.close()};
addEventListener('keydown',e=>{if(e.key==='/'&&!dlg.open&&!/INPUT|TEXTAREA|SELECT/.test(document.activeElement.tagName)){e.preventDefault();openS()}if(e.key==='Escape')side.classList.remove('open')});

/* offline */
async function offline(){const e=$('#off');if(!e)return;const r='serviceWorker'in navigator&&await navigator.serviceWorker.getRegistration();e.textContent=r&&r.active?'This device already has the full course stored for offline use.':'Offline storage is not ready yet.'}
if('serviceWorker'in navigator&&/^https?:$/.test(location.protocol)){
  const had=!!navigator.serviceWorker.controller;let re=false;
  navigator.serviceWorker.register('sw.js').then(r=>{
    const ask=w=>toast('A new version is ready.','Update',()=>w.postMessage('skip'));
    if(r.waiting&&had)ask(r.waiting);
    r.addEventListener('updatefound',()=>{const w=r.installing;w.addEventListener('statechange',()=>{if(w.state==='installed'&&had)ask(w);if(w.state==='activated'){offline();if(!had)toast('Saved for offline use.')}})});
  }).catch(()=>{});
  navigator.serviceWorker.addEventListener('controllerchange',()=>{if(had&&!re){re=true;location.reload()}});
}
route();
})();
