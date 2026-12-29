// Rekordbox'ın USB'ye yazdığı export.pdb ve ANLZ dosyalarını okur.
// Biçim: Deep Symmetry'nin herkese açık rekordbox export çözümlemesi (djl-analysis.deepsymmetry.org).
const u16=(v,o)=>v.getUint16(o,true),u32=(v,o)=>v.getUint32(o,true);
function str(v,o){const f=v.getUint8(o);if(f&1){let s='';for(let i=1;i<f>>1;i++)s+=String.fromCharCode(v.getUint8(o+i));return s}const n=u16(v,o+1)-4;if(n<=0||n>8192)return'';if(f===0x90){let s='';for(let i=0;i+1<n+1;i+=2)s+=String.fromCharCode(u16(v,o+4+i));return s.replace(/[\0-\x03]/g,'')}let s='';for(let i=0;i<n;i++)s+=String.fromCharCode(v.getUint8(o+4+i));return s}
export function pdb(buf){const v=new DataView(buf),ps=u32(v,4),nt=u32(v,8);if(!ps||nt>64||buf.byteLength<ps)throw Error('pdb');
 const rows=(type,fn)=>{for(let i=0;i<nt;i++){const h=28+i*16;if(u32(v,h)!==type)continue;let p=u32(v,h+8);const last=u32(v,h+12),seen=new Set();while(!seen.has(p)&&(p+1)*ps<=buf.byteLength){seen.add(p);const b=p*ps;if(u32(v,b+8)===type&&!(v.getUint8(b+27)&0x40)){const n=(v.getUint8(b+24)|v.getUint8(b+25)<<8)&0x1fff;for(let k=0;k<n;k++){const g=b+ps-Math.floor(k/16)*36,j=k%16;if(u16(v,g-4)>>j&1)try{fn(b+40+u16(v,g-6-2*j))}catch{}}}if(p===last)break;p=u32(v,b+12)}}};
 const G=new Map(),A=new Map(),K=new Map(),T=new Map(),N=new Map(),E=[];
 rows(1,o=>G.set(u32(v,o),str(v,o+4)));rows(2,o=>A.set(u32(v,o+4),str(v,o+(u16(v,o)&4?u16(v,o+10):v.getUint8(o+9)))));rows(5,o=>K.set(u32(v,o),str(v,o+8)));
 rows(0,o=>{const s=i=>str(v,o+u16(v,o+0x5e+i*2));T.set(u32(v,o+0x48),{n:s(17),a:A.get(u32(v,o+0x44))||'',g:G.get(u32(v,o+0x3c))||'',k:K.get(u32(v,o+0x20))||'',b:u32(v,o+0x38)/100,s:u16(v,o+0x54),path:s(20),anlz:s(14)})});
 rows(7,o=>N.set(u32(v,o+12),{id:u32(v,o+12),up:u32(v,o),so:u32(v,o+8),f:u32(v,o+16)>0,n:str(v,o+20)}));rows(8,o=>E.push([u32(v,o+8),u32(v,o),u32(v,o+4)]));
 E.sort((a,b)=>a[1]-b[1]);const lists=[];const walk=(up,pre,d)=>{if(d>12)return;[...N.values()].filter(x=>x.up===up).sort((a,b)=>a.so-b.so).forEach(x=>{if(x.f)walk(x.id,pre+x.n+' / ',d+1);else lists.push({n:pre+x.n,t:E.filter(e=>e[0]===x.id).map(e=>T.get(e[2])).filter(Boolean)})})};walk(0,'',0);
 return{tracks:[...T.values()],lists}}
export function anlz(buf){const v=new DataView(buf),r={beats:[],hot:Array(8).fill(null)};const tag=o=>String.fromCharCode(...new Uint8Array(buf,o,4));if(tag(0)!=='PMAI')return r;let o=v.getUint32(4);while(o+12<=buf.byteLength){const k=tag(o),h=v.getUint32(o+4),len=v.getUint32(o+8);if(!len)break;
  if(k==='PQTZ'){const n=v.getUint32(o+20);for(let i=0;i<n&&o+h+i*8+8<=buf.byteLength;i++){const b=o+h+i*8;r.beats.push([v.getUint16(b),v.getUint16(b+2)/100,v.getUint32(b+4)/1000])}}
  else if((k==='PCOB'||k==='PCO2')&&v.getUint32(o+12)===1){let c=o+h;while(c+36<=o+len){const L=v.getUint32(c+8),hc=v.getUint32(c+12);if(!L)break;if(hc>=1&&hc<=8)r.hot[hc-1]=v.getUint32(c+(k==='PCO2'?20:32))/1000;c+=L}}o+=len}return r}
