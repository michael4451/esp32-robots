/* Shared helpers for content files. */
const APP={modules:[],lessons:[],projects:[],labs:{},figs:{},glossary:[],parts:[],faults:[]};
const esc=s=>String(s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
function hl(src){
  const re=/(\/\/[^\n]*|\/\*[\s\S]*?\*\/)|("(?:\\.|[^"\\\n])*"|'(?:\\.|[^'\\\n])*'|^\s*#include[^\n]*)|\b(void|int|float|bool|char|const|constexpr|unsigned|long|if|else|for|while|return|switch|case|break|default|struct|enum|class|static|volatile|true|false|uint8_t|uint16_t|uint32_t|int16_t|int32_t|String|auto|sizeof|public|private|define|continue|do)\b|\b(\d+\.?\d*f?|0x[0-9A-Fa-f]+)\b/gm;
  let o='',i=0,m;
  while((m=re.exec(src))){o+=esc(src.slice(i,m.index));const t=m[1]?'c':m[2]?'s':m[3]?'k':'n';o+=`<span class="${t}">${esc(m[0])}</span>`;i=re.lastIndex}
  return o+esc(src.slice(i));
}
/* C: code, N: structural comparison, W: warning, F: figure, L: lab, T: table, Q: equation */
const C=(src,name='sketch.ino')=>`<div class="code"><header><span>${esc(name)}</span><button type="button" data-copy>Copy</button></header><pre tabindex="0"><code>${hl(src.replace(/^\n/,'').trimEnd())}</code></pre></div>`;
const N=(t,title='In structural terms')=>`<div class="note"><b>${title}</b><p>${t}</p></div>`;
const W=(t,title='Watch out')=>`<div class="note warn"><b>${title}</b><p>${t}</p></div>`;
const F=(id,cap)=>`<figure>${APP.figs[id]||'missing figure '+id}<figcaption>${cap}</figcaption></figure>`;
const L=id=>`<div data-lab="${id}"></div>`;
const T=(head,...rows)=>`<div class="tw"><table><thead><tr>${head.map(h=>`<th>${h}</th>`).join('')}</tr></thead><tbody>${rows.map(r=>`<tr>${r.map(c=>`<td>${c}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`;
const Q=t=>`<div class="eq" tabindex="0">${esc(t)}</div>`;
const A=(id,t)=>`<a href="#/learn/${id}">${t}</a>`;
const P=(id,t)=>`<a href="#/build/${id}">${t}</a>`;
const mod=(n,title,blurb)=>APP.modules.push({n,title,blurb});
/* q: [question, [options], correctIndex, explanation] */
const les=(id,title,min,lede,body,q=[])=>APP.lessons.push({id,title,min,lede,body,q,m:+id.split('.')[0]});
const proj=p=>APP.projects.push(p);
