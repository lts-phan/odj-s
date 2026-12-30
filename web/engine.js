// ODJ-S ses motoru. AudioWorklet içinde ya da (destek yoksa) ScriptProcessor ile çalışır.
const FXN=['DLY','ECH','PNG','SPR','REV','TRN','FLT','FLG','PHS','PIT','SLP','ROL','BRK','HLX','SHM','GAT'];
class LP2{constructor(){this.a=0;this.b=0;this.set(1000,48000)}
 set(f,sr,q=.7071){const w=Math.tan(Math.PI*Math.min(f,sr*.45)/sr),n=1/(1+w/q+w*w);this.g=w;this.k=1/q;this.n=n}
 // durum değişkenli filtre: this.lo ve this.hi üretir
 run(x){const g=this.g,h=(x-(this.k+g)*this.a-this.b)*this.n,bp=g*h+this.a;this.a=g*h+bp;const lo=g*bp+this.b;this.b=g*bp+lo;this.hi=h;this.bp=bp;return this.lo=lo}}
class Split{constructor(sr){this.f=[0,1,2,3].map(()=>new LP2());this.f[0].set(240,sr);this.f[1].set(240,sr);this.f[2].set(2600,sr);this.f[3].set(2600,sr);this.o=[0,0,0,0,0,0]}
 run(l,r){const o=this.o,f=this.f;o[0]=f[0].run(l);o[1]=f[1].run(r);f[2].run(l);f[3].run(r);o[4]=f[2].hi;o[5]=f[3].hi;o[2]=l-o[0]-o[4];o[3]=r-o[1]-o[5];return o}}
// dört bantlı kanal EQ'su: 90, 240 ve 2600 Hz'de Linkwitz-Riley ayrım, düğmeler ortadayken düz
class Eq4{constructor(sr){this.f=[240,240,240,90,90,90,2600,2600,2600,2600,90].map(f=>{const x=new LP2();x.set(f,sr);return x})}
 run(x,e){const f=this.f,s=(i,x)=>{const a=f[i];a.run(x);const h=a.hi;this.l=f[i+1].run(a.lo);f[i+2].run(h);this.h=f[i+2].hi},ap=(a,x)=>{a.run(x);return x-2*a.k*a.bp};
  s(0,x);const L=ap(f[9],this.l),H=ap(f[10],this.h);s(3,L);const lo=this.l*e[3]+this.h*e[0];s(6,H);return lo+this.l*e[1]+this.h*e[2]}}
class Verb{constructor(sr){const k=sr/44100,m=d=>new Float32Array(Math.round(d*k));this.c=[1116,1188,1277,1356,1422,1491].map(d=>[m(d),m(d+23)]);this.a=[556,441,341].map(d=>[m(d),m(d+23)]);this.i=new Int32Array(9);this.lp=new Float32Array(12);this.l=0;this.r=0;this.fb=.86}
 run(x){let L=0,R=0;for(let j=0;j<6;j++){const[p,q]=this.c[j],a=this.i[j]%p.length,b=this.i[j]%q.length,u=p[a],v=q[b];this.lp[j]+=.72*(u-this.lp[j]);this.lp[6+j]+=.72*(v-this.lp[6+j]);p[a]=x+this.lp[j]*this.fb;q[b]=x+this.lp[6+j]*this.fb;this.i[j]++;L+=u;R+=v}
  for(let j=0;j<3;j++){const[p,q]=this.a[j],a=this.i[6+j]%p.length,b=this.i[6+j]%q.length,u=p[a],v=q[b];p[a]=L+u*.5;L=u-L*.5;q[b]=R+v*.5;R=v-R*.5;this.i[6+j]++}
  this.l=L*.12;this.r=R*.12}}
class Deck{constructor(sr){this.sr=sr;this.pos=0;this.len=0;this.play=false;this.tempo=1;this.vel=0;this.nudge=0;this.hold=false;this.sv=0;this.cue=0;this.preview=false;this.loop=null;this.slip=false;this.ghost=0;this.rev=0;this.bpm=120;this.off=0;this.lock=false;this.ph=0;this.kr=1;this.S=null;this.sg=[1,1,1,1];this.ss=[1,1,1,1];this.sa=false;this.trim=1;this.eq=[1,1,1,1];this.eqs=[1,1,1,1];this.eq4=[new Eq4(sr),new Eq4(sr)];this.col=0;this.cols=0;this.vol=1;this.vols=1;this.lv=0;this.f=[0,1,2,3].map(()=>new LP2());this.crL=0;this.crR=0;this.crn=0;this.n=0;this.brake=.0009}
 get beat(){return 60/this.bpm*this.sr}
 // kanal örneği; stem ayarı varsa davul, bas, vokal kazançları melodinin kazancına göre eklenir
 rs(c,p){let v=this.rd(c?this.R:this.L,p);if(this.sa){const g=this.ss,m=g[1],S=this.S;v*=m;const k=1/32768;if(g[3]!==m)v+=this.rd(S[c],p)*k*(g[3]-m);if(g[2]!==m)v+=this.rd(S[2+c],p)*k*(g[2]-m);if(g[0]!==m)v+=this.rd(S[4+c],p)*k*(g[0]-m)}return v}
 rd(ch,p){if(p<1||p>=this.len-3)return 0;const i=p|0,t=p-i,a=ch[i-1],b=ch[i],c=ch[i+1],d=ch[i+2];return b+.5*t*(c-a+t*(2*a-5*b+4*c-d+t*(3*(b-c)+d-a)))}}
class Engine{
 constructor(sr){this.sr=sr;this.d=[0,1,2,3].map(()=>new Deck(sr));this.x=0;this.xs=0;this.as=[-1,-1,1,1].map(()=>0);this.xc=1;this.master=.85;this.ms=.85;this.booth=1;this.split=false;this.cue=[0,0,0,0];this.mcue=0;this.mix=.5;this.ph=.8;this.cmode='FILTER';this.par=.5;
  this.v=new Verb(sr);this.N=1<<19;this.bl=new Float32Array(this.N);this.br=new Float32Array(this.N);this.w=0;this.db=[new Float32Array(1<<17),new Float32Array(1<<17)];this.dw=0;this.dT=sr*.375;
  this.fx={type:1,on:false,depth:.5,beats:.5,fine:0,ch:4,band:[1,1,1],bpm:120,g:0,t:0,cap:0,T:1000,ph:0};this.fv=new Verb(sr);this.fv.fb=.9;this.fs=new Split(sr);this.ap=new Float32Array(24);this.ff=[new LP2(),new LP2()];this.lvl=[0,0];this.cnt=0;this.vs=.5;this.jf=.5;this.le=0;this.te=0;this.tl=[0,0,0,0]}
 load(i,m){const d=this.d[i];d.L=m.L;d.R=m.R;d.len=m.L.length;d.bpm=m.bpm;d.off=m.off;d.wrap=m.wrap||0;d.pos=d.cue=m.off;d.play=false;d.hold=false;d.vel=0;d.loop=null;d.preview=false;d.S=null;d.kr=1;d.sg=[1,1,1,1];d.ss=[1,1,1,1];d.sa=false}
 rate(d){return d.tempo}
 sync(i,j){const a=this.d[i],b=this.d[j];if(!a.len||!b.len||i===j)return;let r=b.bpm*b.tempo/a.bpm;while(r>1.45)r/=2;while(r<.7)r*=2;a.tempo=r;const p=((b.pos-b.off)/b.beat)%1,q=((a.pos-a.off)/a.beat)%1;let e=p-q;if(b.bpm*b.tempo/(a.bpm*r)<.75)e=((b.pos-b.off)/b.beat*2)%1-q;if(e>.5)e-=1;if(e<-.5)e+=1;if(a.play&&b.play){if(a.pos+e*a.beat<0)e+=1;a.pos+=e*a.beat}return r}
 snap(d,p){return Math.max(0,d.off+Math.round((p-d.off)/d.beat)*d.beat)}
 jump(d,to,q){let p=to;if(q&&d.play){let f=((d.pos-d.off)/d.beat)%1;if(f>.5)f-=1;p=to+f*d.beat}d.pos=Math.max(0,p);d.ghost=d.pos;if(d.loop&&(p<d.loop[0]||p>d.loop[1]))d.loop=null}
 msg(m){const d=m.d!=null?this.d[m.d]:null;switch(m.k){
  case'load':this.load(m.d,m);break;
  case'play':d.play=m.v;d.preview=false;if(m.v){d.ghost=d.pos;if(m.sync!=null&&this.d[m.sync].play)this.sync(m.d,m.sync)}break;
  case'cueDown':if(d.play&&!d.preview){d.play=false;d.pos=d.cue;d.vel=0}else if(Math.abs(d.pos-d.cue)<d.sr*.012){d.play=true;d.preview=true}else{d.cue=m.q?this.snap(d,d.pos):d.pos;d.pos=d.cue}break;
  case'cueUp':if(d.preview){d.preview=false;d.play=false;d.pos=d.cue;d.vel=0}break;
  case'tempo':d.tempo=m.v;break;case'nudge':d.nudge=m.v;break;case'lock':d.lock=m.v;break;case'slip':d.slip=m.v;d.ghost=d.pos;break;case'rev':d.rev=m.v;if(!m.v&&m.s){d.pos=d.ghost}else d.ghost=d.pos;break;
  case'hold':if(m.v&&!d.hold)d.ghost=d.pos;if(!m.v&&d.hold&&d.slip&&d.play)d.pos=d.ghost;d.hold=m.v;if(m.v)d.sv=0;break;case'sv':d.sv=m.v;break;
  case'jump':this.jump(d,m.p,m.q);if(m.play){d.play=true;d.preview=false}break;case'rel':this.jump(d,d.pos+m.b*d.beat,false);if(d.loop){d.loop=null}break;
  case'loop':if(m.v==null)d.loop=null;else if(m.v==='in')d.li=m.q?this.snap(d,d.pos):d.pos;else if(m.v==='out'){if(d.li!=null){let e=m.q?this.snap(d,d.pos):d.pos;if(e<=d.li+d.beat*.2)e=d.li+d.beat;d.loop=[d.li,e]}}else if(m.v==='re'){if(d.loop){d.last=d.loop;d.loop=null}else if(d.last){d.loop=d.last;d.pos=d.last[0]}}else if(m.v==='half'){if(d.loop){d.loop=[d.loop[0],d.loop[0]+(d.loop[1]-d.loop[0])/2]}}else if(m.v==='dbl'){if(d.loop)d.loop=[d.loop[0],d.loop[0]+(d.loop[1]-d.loop[0])*2]}else{const u=d.beat*Math.min(1,m.v),a=m.q?d.off+Math.floor((d.pos-d.off)/u+.02)*u:d.pos;d.loop=[a,a+m.v*d.beat];d.last=d.loop}if(d.loop)d.last=d.loop;break;
  case'sync':this.sync(m.d,m.to);break;case'stems':d.S=m.s;break;case'sg':d.sg=m.v;break;case'ks':d.kr=Math.pow(2,m.v/12);break;
  case'set':Object.assign(m.d!=null?d:this,m.v);break;case'fx':{const f=this.fx,on=f.on,ty=f.type;Object.assign(f,m.v);if(f.on&&!on||f.type!==ty||(m.v.beats&&f.type===10)){f.cap=this.w;f.t=0;f.ph=0}break}
  case'grid':d.bpm=m.bpm;d.off=m.off;break}}
 fxrun(l,r,o){const f=this.fx,N=this.N-1,bl=this.bl,br=this.br,sr=this.sr;f.g+=((f.on?1:0)-f.g)*.002;const T=f.T+=(Math.min(this.N-9,60/f.bpm*f.beats*(1+f.fine)*sr)-f.T)*.0008;const w=this.w&N,rd=(b,t)=>{const p=this.w-t,i=Math.floor(p),k=p-i;return b[i&N]*(1-k)+b[(i+1)&N]*k};
  const y=f.type,D=f.depth;let wl=0,wr=0,dry=1,g=f.g;f.t++;const lf=((this.w%(T*2))/(T*2));
  const sh=(ratio,G)=>{f.ph=(f.ph+(1-ratio)/G+1)%1;let a=0,b=0;for(let j=0;j<2;j++){const p=(f.ph+j*.5)%1,e=Math.sin(Math.PI*p);a+=rd(bl,p*G+2)*e*e;b+=rd(br,p*G+2)*e*e}o[0]=a;o[1]=b};
  if(y<=3||y===13){const fb=y===0?.3:y===13?.72:.62;let t=T;if(y===3)t=T*(1+.012*Math.sin(this.w/sr*2.2));let dl,dr;if(y===13){const G=sr*.06;f.ph=(f.ph+(1-1.12)/G+1)%1;dl=dr=0;for(let j=0;j<2;j++){const p=(f.ph+j*.5)%1,e=Math.sin(Math.PI*p)**2;dl+=rd(bl,T+p*G)*e;dr+=rd(br,T+p*G)*e}}else{dl=rd(bl,t);dr=rd(br,t)}
   if(y===2){bl[w]=(l+r)*.6*g+dr*fb;br[w]=dl*fb}else{bl[w]=l*g+dl*fb;br[w]=r*g+dr*fb}wl=dl*D*1.2;wr=dr*D*1.2;dry=1-g*D*.25}
  else if(y===4||y===14){bl[w]=l;br[w]=r;let i=(l+r)*.5*g;if(y===14){sh(2,sr*.07);i=i*.6+(o[0]+o[1])*.4*g}this.fv.run(i);wl=this.fv.l*D*2;wr=this.fv.r*D*2;dry=1-g*D*.4}
  else{const roll=y===10||y===11||y===12;if(!(roll&&f.on&&f.t>(y===12?0:T)&&f.t<sr*30)){bl[w]=l;br[w]=r}
   const M=g*D;
   if(y===5||y===15){let s;if(y===5)s=(this.w%T)/T<.5?1:0;else s=[1,0,1,1,0,1,1,0][Math.floor((this.w%(T*4))/(T/2))%8];f.s=(f.s||0)+(s-(f.s||0))*.01;dry=1-M*(1-f.s)}
   else if(y===6){const c=180*Math.pow(60,.5+.5*Math.cos(2*Math.PI*lf));if((this.w&15)===0){this.ff[0].set(c,sr,2.2);this.ff[1].set(c,sr,2.2)}this.ff[0].run(l);this.ff[1].run(r);wl=this.ff[0].lo*M;wr=this.ff[1].lo*M;dry=1-M}
   else if(y===7){const t=sr*(.0008+.0045*(.5+.5*Math.sin(2*Math.PI*lf)));const a=rd(bl,t),b=rd(br,t*1.05);bl[w]+=a*.55*g;br[w]+=b*.55*g;wl=a*M*.8;wr=b*M*.8;dry=1-M*.3}
   else if(y===8){const c=.15+.7*(.5+.5*Math.sin(2*Math.PI*lf));let a=l,b=r;for(let j=0;j<6;j++){let u=-c*a+this.ap[j];this.ap[j]=a+c*u;a=u;let v=-c*b+this.ap[12+j];this.ap[12+j]=b+c*v;b=v}wl=a*M;wr=b*M;dry=1-M*.15}
   else if(y===9){sh(Math.pow(2,(D-.5)*2),sr*.08);wl=o[0]*g;wr=o[1]*g;dry=1-g}
   else if(roll){if(f.on){if(y===12){const L=T*2,t=Math.min(f.t,L),p=t-t*t/(2*L);wl=rd(bl,f.t-p);wr=rd(br,f.t-p);const e=f.t<L?1:0;wl=wl*e*g;wr=wr*e*g;dry=1-g;if(f.t<this.N-9){bl[w]=l;br[w]=r}}
     else if(f.t>T){const p=(f.t-T)%T,i=f.cap+p,k=Math.min(1,p/90,(T-p)/90);wl=bl[Math.floor(i)&N]*k*D*g*1.0;wr=br[Math.floor(i)&N]*k*D*g;dry=1-D*g}}}}
  this.w++;o[0]=l*dry+wl;o[1]=r*dry+wr}
 process(outL,outR){const n=outL.length,sr=this.sr,o=[0,0],ch=[0,0,0,0,0,0,0,0];const st=.0002*Math.pow(60,this.vs),hc=.009*Math.pow(.12,this.jf),t4=this.tl;
  for(let i=0;i<4;i++){const d=this.d[i],t=d.col;if(this.cmode==='FILTER'){const c=d.cols;const a=Math.abs(c);if(c<0){const f=Math.pow(10,Math.log10(18000)-a*2.35);d.f[0].set(f,sr,.7+this.par*1.6*a);d.f[1].set(f,sr,.7+this.par*1.6*a)}else{const f=Math.pow(10,1.2+a*2.55);d.f[2].set(f,sr,.7+this.par*1.6*a);d.f[3].set(f,sr,.7+this.par*1.6*a)}}}
  for(let s=0;s<n;s++){let mL=0,mR=0,cL=0,cR=0,send=0,ds=0;this.xs+=(this.x-this.xs)*.004;this.ms+=(this.master-this.ms)*.002;
   for(let i=0;i<4;i++){const d=this.d[i];let l=0,r=0;if(d.len){const tgt=d.hold?d.sv:(d.play?(d.tempo+d.nudge)*(d.rev?-1:1):0);d.vel+=(tgt-d.vel)*(d.hold?hc:d.play?st*6:st);if(!d.play&&!d.hold&&Math.abs(d.vel)<.002)d.vel=0;
     if(d.vel!==0){const v=d.vel;let g=1;if(d.S){let z=false;for(let k=0;k<4;k++){const u=d.sg[k]-d.ss[k];if(Math.abs(u)>1e-4)d.ss[k]+=u*.003;else d.ss[k]=d.sg[k];if(d.ss[k]!==1)z=true}d.sa=z}const kr=(d.lock?1:v)*d.kr;if(!d.hold&&!d.rev&&v>.5&&v<1.6&&Math.abs(kr-v)>.0006){const G=sr*.075;d.ph=(d.ph+1/G)%1;for(let j=0;j<2;j++){const p=(d.ph+j*.5)%1,e=Math.sin(Math.PI*p)**2,q=d.pos+(p-.5)*G*(kr-v);l+=d.rs(0,q)*e;r+=d.rs(1,q)*e}}else{l=d.rs(0,d.pos);r=d.rs(1,d.pos);const a=Math.abs(v);if(a<.12)g=a/.12}l*=g;r*=g;d.pos+=v;if(d.play)d.ghost+=d.tempo;
      if(d.loop&&!d.hold&&d.pos>=d.loop[1])d.pos-=d.loop[1]-d.loop[0];if(d.wrap&&!d.hold&&d.pos>=Math.min(d.off+d.wrap-1,d.len-5))d.pos-=d.wrap;if(d.pos>=d.len-4){d.pos=d.len-4;if(!d.hold){d.play=false;d.preview=false;d.vel=0}}if(d.pos<0)d.pos=0}}
    const e=d.eqs;for(let k=0;k<4;k++)e[k]+=(d.eq[k]-e[k])*.004;l=d.eq4[0].run(l*d.trim,e);r=d.eq4[1].run(r*d.trim,e);
    d.cols+=(d.col-d.cols)*.002;const c=d.cols,a=Math.abs(c);
    if(a>.02){if(this.cmode==='FILTER'){if(c<0){l=d.f[0].run(l);r=d.f[1].run(r)}else{d.f[2].run(l);d.f[3].run(r);l=d.f[2].hi;r=d.f[3].hi}}
     else if(this.cmode==='SPACE'){send+=(l+r)*.5*a*d.vols;l*=1-a*.3;r*=1-a*.3}else if(this.cmode==='DUB'){ds+=(l+r)*.5*a*d.vols}
     else{const h=1+Math.floor(a*26);if(++d.crn>=h){d.crn=0;const q=Math.pow(2,10-a*7);d.crL=Math.round(l*q)/q;d.crR=Math.round(r*q)/q}l=l*(1-Math.min(1,a*3))+d.crL*Math.min(1,a*3);r=r*(1-Math.min(1,a*3))+d.crR*Math.min(1,a*3)}}
    if(this.cue[i]){cL+=l;cR+=r}d.vols+=(d.vol-d.vols)*.005;const z=d.vols;const lv=Math.abs(l)*Math.min(1,z*4>0?1:0);d.lv=lv>d.lv?lv:d.lv*.99993;l*=z;r*=z;
    if(this.fx.ch===i){const q=this.fs.run(l,r),B=this.fx.band;this.fxrun(q[0]*B[0]+q[2]*B[1]+q[4]*B[2],q[1]*B[0]+q[3]*B[1]+q[5]*B[2],o);l=o[0]+q[0]*(1-B[0])+q[2]*(1-B[1])+q[4]*(1-B[2]);r=o[1]+q[1]*(1-B[0])+q[3]*(1-B[1])+q[5]*(1-B[2])}
    const A=this.as[i];let xg=1;if(A){const u=(this.xs*A+1)/2;xg=this.xc===0?Math.min(1,u*14):this.xc===1?Math.min(1,u*2.0):Math.sin(u*Math.PI/2)}mL+=l*xg;mR+=r*xg}
   const M=this.db,w=this.dw&131071,t=(this.dw-(this.dT|0))&131071,p=M[0][t],q=M[1][t];M[0][w]=ds+q*(.35+.5*this.par);M[1][w]=p*(.6+.35*this.par)*.95;this.dw++;mL+=p*.7;mR+=q*.7;this.v.fb=.78+.17*this.par;this.v.run(send);mL+=this.v.l*1.6;mR+=this.v.r*1.6;
   if(this.fx.ch===4){const q=this.fs.run(mL,mR),B=this.fx.band;this.fxrun(q[0]*B[0]+q[2]*B[1]+q[4]*B[2],q[1]*B[0]+q[3]*B[1]+q[5]*B[2],o);mL=o[0]+q[0]*(1-B[0])+q[2]*(1-B[1])+q[4]*(1-B[2]);mR=o[1]+q[1]*(1-B[0])+q[3]*(1-B[1])+q[5]*(1-B[2])}
   t4[0]+=(mL-t4[0])*.018;t4[1]+=(mR-t4[1])*.018;t4[2]+=(mL-t4[2])*.35;t4[3]+=(mR-t4[3])*.35;mL=(mL+t4[0]*this.le+(mL-t4[2])*this.te)*this.ms;mR=(mR+t4[1]*this.le+(mR-t4[3])*this.te)*this.ms;if(this.split){const c=(cL+cR)*.5+(this.mcue?(mL+mR)*.5:0),m=(mL+mR)*.5;mL=(c*(1-this.mix)*2*.5+m*this.mix)*this.ph*1.2;mR=m}
   const S=x=>{const a=Math.abs(x);return a<.7?x:Math.sign(x)*(.7+.29*Math.tanh((a-.7)/.29))};mL=S(mL);mR=S(mR);outL[s]=mL;outR[s]=mR;const a=Math.abs(mL),b=Math.abs(mR);this.lvl[0]=a>this.lvl[0]?a:this.lvl[0]*.99993;this.lvl[1]=b>this.lvl[1]?b:this.lvl[1]*.99993}
  this.cnt+=n}
 state(){return{p:this.d.map(d=>d.pos),v:this.d.map(d=>d.vel),pl:this.d.map(d=>d.play),pv:this.d.map(d=>d.preview),lp:this.d.map(d=>d.loop),cu:this.d.map(d=>d.cue),t:this.d.map(d=>d.tempo),l:this.d.map(d=>d.lv),m:[...this.lvl]}}
}
if(typeof registerProcessor==='function')registerProcessor('odjs',class extends AudioWorkletProcessor{constructor(){super();this.e=new Engine(sampleRate);this.q=0;this.port.onmessage=e=>{if(e.data.k==='rec'){if(!e.data.v)this.flush(true);this.rec=e.data.v?new Int16Array(16384):null;this.rn=0}else this.e.msg(e.data)}}
 // miks kaydı: ana çıkışı 16 bit stereo parçalar halinde gönderir
 flush(end){if(this.rec){const b=this.rec.slice(0,this.rn);this.port.postMessage({rec:b,end},[b.buffer]);this.rn=0}}process(_,o){this.e.process(o[0][0],o[0][1]||o[0][0]);if(this.rec){const l=o[0][0],r=o[0][1]||l;for(let i=0;i<l.length;i++){this.rec[this.rn++]=Math.max(-1,Math.min(1,l[i]))*32767;this.rec[this.rn++]=Math.max(-1,Math.min(1,r[i]))*32767}if(this.rn>=this.rec.length)this.flush(false)}if(++this.q%6===0)this.port.postMessage(this.e.state());return true}});
else globalThis.OdjsEngine=Engine;
