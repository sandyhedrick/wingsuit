// Writes the game's height files. Laser scans leave a noisy staircase on near-vertical walls and at the waterline:
// smoothing only there removes it, and keeps the wall angle because blurring a straight slope does not change it.
import fs from 'fs';import path from 'path';import {fromFile} from 'geotiff';import {packHeights} from './lib.mjs';import {walls} from '../src/carve.ts';
const [,,D,which]=process.argv,O='public/data/',LAKE=1577.6;
function blur(a,W,H,s){const r=Math.ceil(s*2.5),k=[];let t=0;for(let i=-r;i<=r;i++){const g=Math.exp(-i*i/(2*s*s));k.push(g);t+=g}for(let i=0;i<k.length;i++)k[i]/=t;const b=new Float32Array(W*H),o=new Float32Array(W*H);
 for(let y=0;y<H;y++)for(let x=0;x<W;x++){let v=0;const q=y*W;if(x>=r&&x<W-r)for(let i=-r;i<=r;i++)v+=a[q+x+i]*k[i+r];else for(let i=-r;i<=r;i++)v+=a[q+Math.min(W-1,Math.max(0,x+i))]*k[i+r];b[q+x]=v}
 for(let y=0;y<H;y++)for(let i=-r;i<=r;i++){const q=Math.min(H-1,Math.max(0,y+i))*W,g=k[i+r],p=y*W;for(let x=0;x<W;x++)o[p+x]+=b[q+x]*g}return o}
function clean(h,W,H,cell,sig,lakeBox){const g=blur(h,W,H,sig),m=new Float32Array(W*H);const ss=(a,b,x)=>{x=Math.min(1,Math.max(0,(x-a)/(b-a)));return x*x*(3-2*x)};
 for(let y=1;y<H-1;y++)for(let x=1;x<W-1;x++){const i=y*W+x,s=Math.hypot(g[i+1]-g[i-1],g[i+W]-g[i-W])/(2*cell);let v=ss(.9,1.7,s);if(lakeBox(x,y)){const d=Math.abs(g[i]-LAKE);v=Math.max(v,1-ss(3,9,d))}m[i]=v}
 const w=blur(m,W,H,sig*.6);let worst=0;for(let i=0;i<h.length;i++){const d=(g[i]-h[i])*w[i];if(Math.abs(d)>worst)worst=Math.abs(d);h[i]+=d}console.log(which,'largest change',worst.toFixed(1)+'m')}
if(which==='base'){const W=5500,H=4000,b=fs.readFileSync(D+'/height.f32'),h=new Float32Array(b.buffer.slice(b.byteOffset,b.byteOffset+b.length));
 clean(h,W,H,2,1.3,(x,y)=>x>1900&&x<3100&&y>1275&&y<2175);console.log('wall points',walls(h,W,H,2,-6100,-3450));console.log('base MB',packHeights(h,W,H,900,.05,O+'height.bin')/1e6)}
else{const T=2000,W=4000,H=4000,h=new Float32Array(W*H);await Promise.all([[2622,1149,0,0],[2623,1149,T,0],[2622,1148,0,T],[2623,1148,T,T]].map(async([e,n,ox,oy])=>{const f=await fromFile(path.join(D,'dem05',e+'-'+n+'.tif'));const[d]=await(await f.getImage()).readRasters();for(let y=0;y<T;y++)h.set(d.subarray(y*T,y*T+T),(oy+y)*W+ox)}));
 clean(h,W,H,.5,4.5,(x,y)=>x<2400&&y<2700);console.log('wall points',walls(h,W,H,.5,-1100,-450));let lo=1e9;for(const v of h)if(v<lo)lo=v;lo=Math.floor(lo)-1;console.log('hero MB',packHeights(h,W,H,lo,.03,O+'hero.bin')/1e6);fs.writeFileSync(O+'hero.json',JSON.stringify({W,H,cell:.5,lo,step:.03,x:-1100,z:-450}))}
