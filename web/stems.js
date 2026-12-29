// Parçayı davul, bas ve vokal olarak ayırır. Kalan kısım (melodi) = asıl ses - üçü, yani dördü toplanınca parça aynen geri gelir.
// Yapay zekâ modeli kullanmaz: vurmalı/tınılı ayrımı (medyan süzgeç), ölçü ölçü tekrar eden altyapı ve stereo orta kanal bilgisi.
const N=4096,H=1024,B=N/2+1,PI2=Math.PI*2;
const cos=new Float64Array(N/2),sin=new Float64Array(N/2),rev=new Uint16Array(N),win=new Float32Array(N);
for(let i=0;i<N/2;i++){cos[i]=Math.cos(PI2*i/N);sin[i]=-Math.sin(PI2*i/N)}
for(let i=0,b=Math.log2(N);i<N;i++){let r=0;for(let j=0;j<b;j++)r|=(i>>j&1)<<(b-1-j);rev[i]=r;win[i]=.5-.5*Math.cos(PI2*i/N)}
function fft(re,im){for(let i=0;i<N;i++){const j=rev[i];if(j>i){let t=re[i];re[i]=re[j];re[j]=t;t=im[i];im[i]=im[j];im[j]=t}}
 for(let s=2;s<=N;s*=2){const h=s/2,k=N/s;for(let i=0;i<N;i+=s)for(let j=0,t=0;j<h;j++,t+=k){const a=i+j,b=a+h,c=cos[t],d=sin[t],x=re[b]*c-im[b]*d,y=re[b]*d+im[b]*c;re[b]=re[a]-x;im[b]=im[a]-y;re[a]+=x;im[a]+=y}}}
// kayan medyan: sıralı küçük pencere
class Med{constructor(n){this.a=new Uint8Array(n);this.n=0}clear(){this.n=0}
 add(v){let i=this.n++;const a=this.a;while(i>0&&a[i-1]>v){a[i]=a[i-1];i--}a[i]=v}
 del(v){const a=this.a;let i=0;while(a[i]!==v)i++;this.n--;for(;i<this.n;i++)a[i]=a[i+1]}
 get(q=.5){return this.a[this.n*q|0]}}
const LOG=new Float32Array(256);for(let i=0;i<256;i++)LOG[i]=i?Math.pow(10,(i-200)/20*.55):0;// 0,55 dB adım
const q8=p=>{if(p<1e-12)return 0;const v=200+Math.log10(p)*10/.55;return v<0?0:v>255?255:v|0};
export function*separate(L,R,sr,bpm){
 const n=L.length,F=Math.ceil(n/H)+4,M=new Uint8Array(F*B),re=new Float64Array(N),im=new Float64Array(N);
 const load=f=>{const o=(f-3)*H;for(let i=0;i<N;i++){const j=o+i,w=win[i];if(j>=0&&j<n){re[i]=L[j]*w;im[i]=R[j]*w}else re[i]=im[i]=0}fft(re,im)};
 for(let f=0;f<F;f++){load(f);const o=f*B;for(let k=0;k<B;k++){const j=(N-k)&(N-1);M[o+k]=q8((re[k]*re[k]+im[k]*im[k]+re[j]*re[j]+im[j]*im[j])*.5)}if(f%60===0)yield f/F*.25}
 // zaman yönünde medyan (tınılı kısım)
 const T=8,Hm=new Uint8Array(F*B),md=new Med(2*T+2);
 for(let k=0;k<B;k++){const lo=k*sr/N<180?.25:.5;md.clear();for(let f=0;f<=T&&f<F;f++)md.add(M[f*B+k]);for(let f=0;f<F;f++){Hm[f*B+k]=md.get(lo);if(f+T+1<F)md.add(M[(f+T+1)*B+k]);if(f-T>=0)md.del(M[(f-T)*B+k])}if(k%64===0)yield .25+k/B*.2}
 const out=[0,1,2,3,4,5].map(()=>new Int16Array(n)),acc=[0,1,2,3,4,5].map(()=>new Float32Array(N)),mk=[0,1,2].map(()=>new Float32Array(B)),a=new Float64Array(N),b=new Float64Array(N),Pm=new Uint8Array(B);
 const hz=sr/N,bar=240/bpm*sr/H,W=8,rep=[-4,-2,-1,1,2,4],ms=new Med(8),G=1/(1.5*N);
 const low=new Float32Array(B),voc=new Float32Array(B);for(let k=0;k<B;k++){const h=k*hz;low[k]=h<160?1:h>260?0:(260-h)/100;voc[k]=h<200?0:h<300?(h-200)/100:h<7000?1:h<11000?(11000-h)/4000:0}
 for(let f=0;f<F;f++){load(f);const o=f*B;
  // frekans yönünde medyan (vurmalı kısım)
  md.clear();for(let k=0;k<=W;k++)md.add(M[o+k]);for(let k=0;k<B;k++){Pm[k]=md.get();if(k+W+1<B)md.add(M[o+k+W+1]);if(k-W>=0)md.del(M[o+k-W])}
  for(let k=0;k<B;k++){const m=LOG[M[o+k]],h=Math.min(m,LOG[Hm[o+k]]),p=Math.max(k*hz<250?0:Math.min(m,LOG[Pm[k]]),m-h),dr=p*p/(p*p+h*h+1e-12),ha=1-dr,bs=ha*low[k];let v=0;
   if(voc[k]>0){const j=N-k,lr=(re[k]+re[j])*.5,li=(im[k]-im[j])*.5,rr=(im[k]+im[j])*.5,ri=(re[j]-re[k])*.5,c=2*(lr*rr+li*ri)/(lr*lr+li*li+rr*rr+ri*ri+1e-12);
    if(c>.8){ms.clear();for(const r of rep){const g=Math.round(f+r*bar);if(g>=3&&g<F)ms.add(M[g*B+k])}let fg=1;if(ms.n){const w=Math.min(m,LOG[ms.get()]);const e=m-w;fg=e*e/(e*e+w*w*.35+1e-12)}v=(ha-bs)*voc[k]*fg*Math.min(1,(c-.8)/.15)}}
   mk[0][k]=dr;mk[1][k]=bs;mk[2][k]=v}
  for(let s=0;s<3;s++){const g=mk[s];// ters dönüşüm: sanal ve gerçek yer değiştirince ileri FFT tersi verir
   for(let k=0;k<N;k++){const w=g[k<B?k:N-k];a[k]=im[k]*w;b[k]=re[k]*w}fft(a,b);const x=acc[s*2],y=acc[s*2+1];for(let i=0;i<N;i++){const w=win[i]*G;x[i]+=b[i]*w;y[i]+=a[i]*w}}
  const p0=(f-3)*H;for(let s=0;s<6;s++){const x=acc[s],q=out[s];for(let i=0;i<H;i++){const j=p0+i;if(j>=0&&j<n){const v=x[i]*32768;q[j]=v>32767?32767:v<-32768?-32768:v}}x.copyWithin(0,H);x.fill(0,N-H)}
  if(f%30===0)yield .45+f/F*.55}
 return out}
if(typeof WorkerGlobalScope!=='undefined'&&self instanceof WorkerGlobalScope)self.onmessage=e=>{const{L,R,sr,bpm}=e.data,g=separate(L,R,sr,bpm);let r,t=0;for(;;){r=g.next();if(r.done)break;const n=performance.now();if(n-t>120){t=n;self.postMessage({p:r.value})}}self.postMessage({s:r.value},r.value.map(a=>a.buffer))};
