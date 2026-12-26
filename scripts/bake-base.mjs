import fs from 'fs';import sharp from 'sharp';import {lin,enc,packHeights,shadowSweep,skyVis,sunDir,cached,unshade} from './lib.mjs';
const D=process.argv[2],O='public/data';fs.mkdirSync(O,{recursive:true});const W=5500,H=4000,N=W*H;
const b=fs.readFileSync(D+'/height.f32');const h=new Float32Array(b.buffer.slice(b.byteOffset,b.byteOffset+b.length));
const c=await sharp(D+'/color.png').raw().toBuffer();const T=Date.now(),log=(...a)=>console.log(((Date.now()-T)/1000).toFixed(1)+'s',...a);
const lake=h[1640*W+2560];log('lake level',lake);
// find the sun direction the aerial photo was taken with
const s8=[];for(let y=16;y<H-16;y+=16)for(let x=16;x<W-16;x+=16){const i=y*W+x;if(Math.abs(h[i]-lake)<.5)continue;const gx=(h[i+4]-h[i-4])/16,gz=(h[i+4*W]-h[i-4*W])/16,k=1/Math.hypot(gx,1,gz);s8.push([-gx*k,k,-gz*k,lin[c[i*3+1]]])}
let best=[-1];for(let az=90;az<=240;az+=5)for(let el=30;el<=66;el+=6){const s=sunDir(az,el);let a=0,q=0,aa=0,qq=0,aq=0;for(const p of s8){const d=Math.max(0,p[0]*s[0]+p[1]*s[1]+p[2]*s[2]),v=p[3];a+=d;q+=v;aa+=d*d;qq+=v*v;aq+=d*v}const n=s8.length,r=(aq/n-a*q/n/n)/Math.sqrt((aa/n-(a/n)**2)*(qq/n-(q/n)**2));if(r>best[0])best=[r,az,el]}
log('photo sun (corr, az, el)',best);fs.writeFileSync(D+'/photosun.json',JSON.stringify(best));
const s=sunDir(best[1],best[2]),sh=shadowSweep(h,W,H,2,s);
const w8=W/4,h8=H/4,g=new Float32Array(w8*h8);for(let y=0;y<h8;y++)for(let x=0;x<w8;x++)g[y*w8+x]=h[y*4*W+x*4];
const sv=cached(D+'/sv8.f32',()=>skyVis(g,w8,h8,8,16,[1,2,3,5,8,12,18,27,40,60,90,130,190]));log('sky visibility');
const o=Buffer.alloc(N*3),m=Buffer.alloc(w8*h8*3);
const {a:al,slope}=unshade(c,h,W,H,2,sh,s);
for(let i=0;i<N*3;i++)o[i]=enc(al[i]);
for(let y=0;y<h8;y++)for(let x=0;x<w8;x++){const i=y*4*W+x*4,j=(y*w8+x)*3,R=al[i*3],G=al[i*3+1],B=al[i*3+2],L=(R+G+B)/3;m[j]=255*sv[y*w8+x];
 m[j+1]=255*Math.min(1,Math.max(0,(G/(R+1e-3)-1)*5));m[j+2]=255*(h[i]>2250&&slope[i]>.6?Math.min(1,Math.max(0,(L-.45)/.15)):0)}
log('albedo');
await Promise.all([sharp(o,{raw:{width:W,height:H,channels:3}}).webp({quality:78,effort:3}).toFile(O+'/color.webp'),
 sharp(m,{raw:{width:w8,height:h8,channels:3}}).webp({quality:88,effort:3}).toFile(O+'/mask.webp'),
 sharp(o,{raw:{width:W,height:H,channels:3}}).resize(1375).jpeg().toFile(D+'/albedo_preview.jpg')]);
fs.writeFileSync(O+'/meta.json',JSON.stringify({W,H,cell:2,lo:900,step:.05,lake:+lake.toFixed(2),ox:3050,oy:1725}));log('done');
