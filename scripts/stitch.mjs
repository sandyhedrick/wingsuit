// Joins the swisstopo tiles into one 11 x 8 km height grid and one colour image (2 m per pixel).
import fs from 'fs';import path from 'path';import {fromFile} from 'geotiff';import sharp from 'sharp';
const D=process.argv[2];const E0=2617,N0=1145,NX=11,NY=8,T=500,W=NX*T,H=NY*T;
const h=new Float32Array(W*H),c=Buffer.alloc(W*H*3);
const jobs=[];
for(let e=0;e<NX;e++)for(let n=0;n<NY;n++){const k=`${E0+e}-${N0+n}`,ox=e*T,oy=(NY-1-n)*T;
 jobs.push((async()=>{const im=await (await fromFile(path.join(D,'dem2',k+'.tif'))).getImage();const [d]=await im.readRasters();
  for(let y=0;y<T;y++)for(let x=0;x<T;x++)h[(oy+y)*W+ox+x]=d[y*T+x];
  const im2=await (await fromFile(path.join(D,'img2',k+'.tif'))).getImage();const r=await im2.readRGB({interleave:true});const w2=im2.getWidth();
  for(let y=0;y<T;y++)for(let x=0;x<T;x++)for(let q=0;q<3;q++)c[((oy+y)*W+ox+x)*3+q]=r[(y*w2+x)*3+q];})())}
await Promise.all(jobs);
let lo=1e9,hi=-1e9,bad=0,hx=0;for(let i=0;i<h.length;i++){const v=h[i];if(!(v>0&&v<5000)){bad++;continue}if(v<lo)lo=v;if(v>hi){hi=v;hx=i}}
console.log({W,H,lo,hi,bad,peak:[hx%W,hx/W|0]});
fs.writeFileSync(path.join(D,'height.f32'),Buffer.from(h.buffer));
await sharp(c,{raw:{width:W,height:H,channels:3}}).png({compressionLevel:2}).toFile(path.join(D,'color.png'));
// overview: photo multiplied by slope, with steep cells in red and 1 km grid
const S=4,ow=W/S,oh=H/S,o=Buffer.alloc(ow*oh*3);
for(let y=0;y<oh;y++)for(let x=0;x<ow;x++){const X=Math.min(W-9,Math.max(8,x*S)),Y=Math.min(H-9,Math.max(8,y*S)),i=Y*W+X;const gx=(h[i+4]-h[i-4])/16,gy=(h[i+4*W]-h[i-4*W])/16,s=Math.hypot(gx,gy);
 const g=(x%125==0||y%125==0);for(let q=0;q<3;q++)o[(y*ow+x)*3+q]=g?255:s>2.2&&q==0?255:c[i*3+q]}
await sharp(o,{raw:{width:ow,height:oh,channels:3}}).jpeg().toFile(path.join(D,'overview.jpg'));
// steepest tall drops: height lost within 200 m
const f=[];for(let y=100;y<H-100;y+=25)for(let x=100;x<W-100;x+=25){const a=h[y*W+x];let m=0,dir=0;for(let t=0;t<16;t++){const b=h[Math.round(y+Math.sin(t*Math.PI/8)*100)*W+Math.round(x+Math.cos(t*Math.PI/8)*100)];if(a-b>m){m=a-b;dir=t*22.5}}f.push({x,y,h:a|0,drop:m|0,dir})}
f.sort((a,b)=>b.drop-a.drop);const p=[];for(const q of f){if(p.every(r=>Math.hypot(r.x-q.x,r.y-q.y)>200))p.push(q);if(p.length>14)break}console.table(p);
