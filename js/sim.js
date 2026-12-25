/* Numeric models with no page access, so they can be tested in Node. */
const SIM={
G:9.81,
drive({m,slope,crr,a,v,d,n}){const s=slope*Math.PI/180,F=m*9.81*(Math.sin(s)+crr*Math.cos(s))+m*a,T=F*d/2000/n;return{F,T,kgcm:T/0.0980665,rpm:60*v/(Math.PI*d/1000),P:F*v}},
ik(x,y,L1,L2,up=true){const c=(x*x+y*y-L1*L1-L2*L2)/(2*L1*L2);if(c<-1||c>1)return null;const q2=(up?-1:1)*Math.acos(c);return[Math.atan2(y,x)-Math.atan2(L2*Math.sin(q2),L1+L2*Math.cos(q2)),q2]},
fk(q1,q2,L1,L2){return[L1*Math.cos(q1)+L2*Math.cos(q1+q2),L1*Math.sin(q1)+L2*Math.sin(q1+q2)]},
/* unit mass on a linear axis, light friction, constant load, limited actuator */
pid({kp,ki,kd,load},T=6){const dt=.002,out=[];let x=0,v=0,I=0,max=0;for(let t=0;t<T;t+=dt){const e=1-x,tr=I+e*dt;let u=kp*e+ki*tr-kd*v;if(Math.abs(u)<30)I=tr;u=Math.max(-30,Math.min(30,u));v+=(u-.4*v-load)*dt;x+=v*dt;if(!isFinite(x)||Math.abs(x)>50)break;max=Math.max(max,x);out.push([t,x])}
 let settle=null;for(let i=out.length-1;i>=0;i--)if(Math.abs(out[i][1]-1)>.02){settle=i===out.length-1?null:out[i+1][0];break}
 return{out,over:Math.max(0,(max-1)*100),settle,final:out[out.length-1][1],zeta:kp>0?(.4+kd)/(2*Math.sqrt(kp)):0}},
diffStep(p,vl,vr,b,dt){const v=(vl+vr)/2,w=(vr-vl)/b;return{x:p.x+v*Math.cos(p.th+w*dt/2)*dt,y:p.y+v*Math.sin(p.th+w*dt/2)*dt,th:p.th+w*dt}},
rng(seed){let s=seed>>>0;return()=>{s=(s+0x6D2B79F5)|0;let t=Math.imul(s^(s>>>15),1|s);t=(t+Math.imul(t^(t>>>7),61|t))^t;return((t^(t>>>14))>>>0)/4294967296}},
/* Scan a rebar mat standing vertically in front of the sensor (origin, looking along +y).
   Vertical bars in the front layer, horizontal bars touching behind, formwork 40 mm behind those. */
scan({D,dia,s,step,beam,noise,seed=7,W=600,H=350}){
 const rnd=SIM.rng(seed),gs=()=>Math.sqrt(-2*Math.log(rnd()+1e-12))*Math.cos(6.283185*rnd()),r=dia/2,y1=D,y2=D+dia,yp=D+dia*1.5+40,rad=Math.PI/180,pts=[],us=[];
 const cast=(p,t)=>{const ct=Math.cos(t),dx=Math.sin(p)*ct,dy=Math.cos(p)*ct,dz=Math.sin(t);let best=yp/dy;
  const hit=(u,yc,off)=>{/* bar axis at (k*s, yc) in the plane (u,y) */const a=u*u+dy*dy,c0=u*yc/dy,k0=Math.round((c0-off)/s);for(let k=k0-1;k<=k0+1;k++){const c=k*s+off,b=u*c+dy*yc,q=c*c+yc*yc-r*r,disc=b*b-a*q;if(disc>=0){const R=(b-Math.sqrt(disc))/a;if(R>0&&R<best)best=R}}};
  hit(dx,y1,0);hit(dz,y2,s/2);return best};
 const h=beam/2*rad,rays=[[0,0]];if(beam>.02)for(const f of[.45,.85])for(let i=0;i<8;i++)rays.push([f*h*Math.cos(i*Math.PI/4),f*h*Math.sin(i*Math.PI/4)]);
 const pm=Math.atan(W/D)/rad,tm=Math.atan(H/D)/rad;let n=0;
 for(let t=-tm;t<=tm;t+=step)for(let p=-pm;p<=pm;p+=step){let R=0;const P=p*rad,Tt=t*rad;for(const[a,b]of rays)R+=cast(P+a,Tt+b);R=R/rays.length+gs()*noise;n++;pts.push([R*Math.cos(Tt)*Math.sin(P),R*Math.cos(Tt)*Math.cos(P),R*Math.sin(Tt)]);us.push(D*Math.tan(P))}
 const f=pts.map(p=>p[1]<y1+r+2?1:0),found=SIM.bars(us,f,-W+15,W-15,dia*1.5,Math.max(3,D*step*rad*1.02));let expect=0;for(let k=-20;k<=20;k++)if(Math.abs(k*s)<W-25)expect++;
 return{pts,front:f,found,expect,n,yFront:D-r,yPanel:yp,spot:2*D*Math.tan(h)}},
/* Find peaks along coordinate u among points that stand clearly in front of the background. */
bars(us,ws,lo,hi,minGap,bin=3,raw=false){/* us: coordinate, ws: 1 if in front layer else 0 */
 const N=Math.ceil((hi-lo)/bin),c=new Float64Array(N),f=new Float64Array(N);us.forEach((u,i)=>{const k=Math.floor((u-lo)/bin);if(k>=0&&k<N){c[k]++;f[k]+=ws[i]}});
 const sm=a=>{const o=new Float64Array(N);for(let i=0;i<N;i++){let s=0;for(let j=-4;j<=4;j++)if(i+j>=0&&i+j<N)s+=a[i+j]*Math.exp(-j*j/6);o[i]=s}return o};
 const C=sm(c),S=sm(f),med=[...C].sort((a,b)=>a-b)[N>>1],/* raw clouds have shadows behind bars, so compare counts of raised points, not shares */ q=raw?[...S].sort((a,b)=>a-b)[Math.floor(N*.97)]||1:1,h=Array.from(C,(x,i)=>raw?Math.min(1.2,S[i]/q):x>med*.25?S[i]/x:0),so=[...h].sort((a,b)=>a-b),base=so[Math.floor(N*.4)],top=so[Math.floor(N*.985)],peaks=[];
 if(top-base>(raw?.5:.25)){const th=base+(top-base)*.5;for(let i=0;i<N;){if(h[i]<th){i++;continue}let a=0,b=0,j=i;while(j<N&&h[j]>=th){a+=h[j]*j;b+=h[j];j++}const x=lo+(a/b+.5)*bin;if(!peaks.length||x-peaks[peaks.length-1]>minGap)peaks.push(x);i=j}}
 const gaps=peaks.slice(1).map((x,i)=>x-peaks[i]);return{h,peaks,gaps,mean:gaps.length?gaps.reduce((a,b)=>a+b)/gaps.length:null}},
plane(pts,tol,seed=3){const rnd=SIM.rng(seed);let best={n:-1};const st=Math.max(1,Math.floor(pts.length/3000));
 for(let k=0;k<250;k++){const[a,b,c]=[0,0,0].map(()=>pts[Math.floor(rnd()*pts.length)]),u=[0,1,2].map(i=>b[i]-a[i]),v=[0,1,2].map(i=>c[i]-a[i]);let N=[u[1]*v[2]-u[2]*v[1],u[2]*v[0]-u[0]*v[2],u[0]*v[1]-u[1]*v[0]];const l=Math.hypot(...N);if(l<1e-6)continue;N=N.map(x=>x/l);const d=N[0]*a[0]+N[1]*a[1]+N[2]*a[2];let n=0;for(let i=0;i<pts.length;i+=st){const p=pts[i];if(Math.abs(N[0]*p[0]+N[1]*p[1]+N[2]*p[2]-d)<tol)n++}if(n>best.n)best={n,N,d,share:n*st/pts.length}}
 return best.n<0?null:best},
/* spacing of regular lines standing in front of plane P, along both in-plane axes */
lines(pts,P){const n=P.N,dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2],X=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];let u=X(Math.abs(n[2])<.9?[0,0,1]:[1,0,0],n);const l=Math.hypot(...u);u=u.map(q=>q/l);
 const near=pts.map(q=>{const d=Math.abs(dot(n,q)-P.d);return d<12?0:d<200?1:2});
 return[u,X(n,u)].map(ax=>{const U=[],K=[];pts.forEach((q,i)=>{if(near[i]<2){U.push(dot(ax,q));K.push(near[i])}});const so=[...U].sort((a,b)=>a-b),lo=so[Math.floor(so.length*.01)],hi=so[Math.floor(so.length*.99)];return hi-lo>100&&hi-lo<2e4?SIM.bars(U,K,lo,hi,20,Math.max(3,(hi-lo)/400),true):null}).filter(q=>q&&q.gaps.length>1)},
parse(text){/* CSV / TXT / ASCII PLY */let lines=text.split(/\r?\n/),scale=1;if(/^ply/.test(lines[0])){if(!/format ascii/.test(lines.slice(0,5).join('\n')))throw Error('This PLY is binary. Save it as ASCII PLY or CSV, for example with CloudCompare.');lines=lines.slice(lines.indexOf('end_header')+1)}
 const P=[];for(const l of lines){const a=l.trim().split(/[\s,;]+/).map(Number);if(a.length>=3&&a.slice(0,3).every(Number.isFinite)&&l.trim())P.push([a[0],a[1],a[2]])}
 if(P.length<10)throw Error('Fewer than 10 points found. Each line needs three numbers: x, y, z.');
 let m=0;for(const p of P)m=Math.max(m,Math.abs(p[0]),Math.abs(p[1]),Math.abs(p[2]));if(m<100){scale=1000;for(const p of P)for(let i=0;i<3;i++)p[i]*=1000}return{pts:P,scaled:scale===1000}}
};
if(typeof module!=='undefined')module.exports=SIM;
