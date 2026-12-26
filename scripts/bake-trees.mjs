// Finds forest in the cleaned aerial photo and writes one record per tree: x, z (0.25 m units), height, tint.
import fs from 'fs';import sharp from 'sharp';import {lin} from './lib.mjs';
const D=process.argv[2],W=5500,H=4000;const b=fs.readFileSync(D+'/height.f32'),h=new Float32Array(b.buffer.slice(b.byteOffset,b.byteOffset+b.length));
const c=await sharp('public/data/color.webp').raw().toBuffer();let s=3;const R=()=>(s=(s*1664525+1013904223)>>>0)/4294967296;const out=[];
for(let y=3;y<H-3;y+=3)for(let x=3;x<W-3;x+=3){const X=x+R()*2.6|0,Y=y+R()*2.6|0,i=Y*W+X;if(h[i]>2050)continue;let r=0,g=0,l=0,dark=0;for(let q=-1;q<2;q++)for(let p=-1;p<2;p++){const k=(i+q*W+p)*3,a=lin[c[k]],e=lin[c[k+1]],f=lin[c[k+2]];r+=a;g+=e;l+=(a+e+f)/27;if((a+e+f)/3<.085)dark++}
 if(dark<4||g<r*1.03||l>.13)continue;const gx=(h[i+1]-h[i-1])/4,gz=(h[i+W]-h[i-W])/4;if(Math.hypot(gx,gz)>1.5||Math.abs(h[i]-1574.9)<.6)continue;
 const alt=Math.min(1,Math.max(0,(h[i]-1500)/550));out.push([X*8+R()*8|0,Y*8+R()*8|0,Math.min(255,(9+R()*R()*22+R()*8)*(1-alt*.5)*6)|0,R()*255|0])}
const o=Buffer.alloc(out.length*6);out.forEach((t,i)=>{o.writeUInt16LE(t[0],i*6);o.writeUInt16LE(t[1],i*6+2);o[i*6+4]=t[2];o[i*6+5]=t[3]});fs.writeFileSync('public/data/trees.bin',o);console.log(out.length,'trees',(o.length/1e6).toFixed(2)+'MB');
