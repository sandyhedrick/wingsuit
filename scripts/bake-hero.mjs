import fs from 'fs';import path from 'path';import sharp from 'sharp';import {fromFile} from 'geotiff';import {lin,enc,packHeights,shadowSweep,skyVis,sunDir,cached,unshade} from './lib.mjs';
const D=process.argv[2],O='public/data';fs.mkdirSync(O,{recursive:true});const T=2000,W=4000,H=4000;const h=new Float32Array(W*H),c=Buffer.alloc(W*H*3);
await Promise.all([[2622,1149,0,0],[2623,1149,T,0],[2622,1148,0,T],[2623,1148,T,T]].map(async([e,n,ox,oy])=>{const k=e+'-'+n;
 const f=await fromFile(path.join(D,'dem05',k+'.tif'));const[d]=await(await f.getImage()).readRasters();for(let y=0;y<T;y++)h.set(d.subarray(y*T,y*T+T),(oy+y)*W+ox);
 const g=await fromFile(path.join(D,'img01',k+'.tif'));let im=await g.getImage();for(let i=0,m=await g.getImageCount();i<m;i++){const q=await g.getImage(i);if(q.getWidth()>=T&&q.getWidth()<im.getWidth())im=q}
 const r=await im.readRGB({interleave:true});const p=await sharp(Buffer.from(r.buffer,r.byteOffset,r.byteLength),{raw:{width:im.getWidth(),height:im.getHeight(),channels:3}}).resize(T,T).raw().toBuffer();
 for(let y=0;y<T;y++)p.copy(c,((oy+y)*W+ox)*3,y*T*3,(y+1)*T*3)}));
let lo=1e9,hi=0;for(const v of h){if(v<lo)lo=v;if(v>hi)hi=v}console.log({lo,hi});lo=Math.floor(lo)-1;const step=.03;
const s=sunDir(155,42),sh=shadowSweep(h,W,H,.5,s);
const w2=W/2,g=new Float32Array(w2*w2);for(let y=0;y<w2;y++)for(let x=0;x<w2;x++)g[y*w2+x]=h[y*2*W+x*2];
const sv=cached(D+'/svh.f32',()=>skyVis(g,w2,w2,1,10,[1,2,4,7,12,20,34]));const o=Buffer.alloc(W*H*3),m=Buffer.alloc(w2*w2);
const {a:al}=unshade(c,h,W,H,.5,sh,s);for(let i=0;i<W*H*3;i++)o[i]=enc(al[i]);for(let i=0;i<m.length;i++)m[i]=255*sv[i];
await Promise.all([sharp(o,{raw:{width:W,height:H,channels:3}}).webp({quality:78,effort:2}).toFile(O+'/herocolor.webp'),sharp(m,{raw:{width:w2,height:w2,channels:1}}).webp({quality:85,effort:2}).toFile(O+'/heroao.webp'),
 sharp(o,{raw:{width:W,height:H,channels:3}}).resize(1000).jpeg().toFile(D+'/hero_preview.jpg')]);
