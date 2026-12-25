// Content checks: node tools/check.js
const fs=require('fs'),path=require('path'),vm=require('vm'),R=path.join(__dirname,'..'),src=['core','figures','content/lessons-1','content/lessons-2','content/lessons-3','content/projects-1','content/projects-2','content/reference','sim','labs-calc','labs-sim'].map(f=>fs.readFileSync(path.join(R,'js',f+'.js'),'utf8')).join('\n;');
const c={console};vm.createContext(c);vm.runInContext(src+';this.X={APP,PINS,SIM}',c);const{APP,PINS}=c.X;let bad=0;const err=m=>{bad++;console.log('  x '+m)};
const L=new Set(APP.lessons.map(l=>l.id)),B=new Set(APP.projects.map(p=>p.id)),labs=new Set(Object.keys(APP.labs));
const text=(w,h)=>{if(/undefined|missing figure|NaN<|\[object/.test(h))err(w+': broken text');for(const m of h.matchAll(/#\/(learn|build|labs)\/([\w.-]+)/g))if(!{learn:L,build:B,labs}[m[1]].has(m[2]))err(w+': dead link '+m[0]);for(const m of h.matchAll(/data-lab="([^"]+)"/g))if(!labs.has(m[1]))err(w+': no lab '+m[1])};
for(const l of APP.lessons){text(l.id,l.body);l.q.forEach(q=>{if(q.length!==4||!(q[2]<q[1].length))err(l.id+': quiz')})}
const codes=[];for(const p of APP.projects){text(p.id,p.what);p.learn.forEach(i=>L.has(i)||err(p.id+': lesson '+i));if(p.fig&&!APP.figs[p.fig[0]])err(p.id+' figure');if(p.lab&&!labs.has(p.lab))err(p.id+' lab');
 const used={};for(const[m,mp,g]of p.wiring)if(/^\d+$/.test(g)){if(!PINS[g]||PINS[g][0]==='no')err(`${p.id}: GPIO ${g}`);if(used[g])err(`${p.id}: GPIO ${g} used twice`);used[g]=1;
  if(!new RegExp('\\b'+g+'\\b').test(p.code[0][1]))err(`${p.id}: GPIO ${g} (${m} ${mp}) is not in the program`);if(PINS[g][0]==='care')err(`${p.id}: GPIO ${g} has conditions`)}
 p.code.forEach(x=>codes.push([p.id,x[1]]))}
for(const f of['1','2','3'])for(const m of fs.readFileSync(path.join(R,'js/content/lessons-'+f+'.js'),'utf8').matchAll(/C\(String\.raw`([\s\S]*?)`/g))codes.push(['lesson',m[1]]);
for(const[w,s]of codes){const t=s.replace(/R"HTML\([\s\S]*?\)HTML"/g,'""').replace(/\/\/[^\n]*/g,'').replace(/"(\\.|[^"\\])*"/g,'""').replace(/'(\\.|[^'\\])'/g,"0");for(const[a,b]of['()','[]','{}'])if(t.split(a).length!==t.split(b).length)err(`${w}: unbalanced ${a}${b} in ${s.trim().slice(0,40)}`);if(/ledcSetup|ledcAttachPin/.test(s))err(w+': old PWM functions');
 for(const h of s.matchAll(/<script>([\s\S]*?)<\/script>/g))try{new vm.Script(h[1])}catch(e){err(w+': page script '+e.message)}}
const sw=fs.readFileSync(path.join(R,'sw.js'),'utf8'),html=fs.readFileSync(path.join(R,'index.html'),'utf8');for(const m of html.matchAll(/(?:src|href)="((?:js|css|icons)[^"]+|manifest[^"]+)"/g)){if(!sw.includes(`'${m[1]}'`))err('not cached offline: '+m[1]);if(!fs.existsSync(path.join(R,m[1])))err('missing file '+m[1])}
console.log(`${APP.lessons.length} lessons, ${APP.projects.length} builds, ${labs.size} labs, ${codes.length} programs, ${APP.glossary.length} terms. Problems: ${bad}`);process.exit(bad?1:0);
