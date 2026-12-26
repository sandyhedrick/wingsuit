// Each scan becomes two images: colour relative to its own average + height, and normal + roughness + occlusion.
import fs from 'fs';import sharp from 'sharp';import {lin} from './lib.mjs';
const D=process.argv[2]+'/tex/',O='public/tex/',S=2048;fs.mkdirSync(O,{recursive:true});
await Promise.all(['marble_cliff_05','marble_cliff_04','marble_cliff_06','rocks_ground_01','snow_02','sparse_grass'].map(async(s,li)=>{
 const f=m=>D+fs.readdirSync(D).find(x=>x.startsWith(s+'_'+m+'.'));const rd=(m,n)=>sharp(f(m)).resize(S,S).toColourspace('srgb').removeAlpha().raw().toBuffer({resolveWithObject:true}).then(r=>({b:r.data,c:r.info.channels}));
 const[c,n,a,d]=await Promise.all(['Diffuse','nor_gl','arm','Displacement'].map(m=>rd(m)));
 const K=32,k=S/K,low=new Float32Array(K*K*3),mean=[0,0,0];for(let y=0;y<S;y++)for(let x=0;x<S;x++)for(let q=0;q<3;q++){const v=lin[c.b[(y*S+x)*c.c+q]]/(k*k);low[((y/k|0)*K+(x/k|0))*3+q]+=v;mean[q]+=v/(K*K)}
 const bl=new Float32Array(low.length);for(let y=0;y<K;y++)for(let x=0;x<K;x++)for(let q=0;q<3;q++){let t=0,w=0;for(let j=-5;j<=5;j++)for(let i=-5;i<=5;i++){const g=Math.exp(-(i*i+j*j)/12);t+=g*low[(((y+j+K)%K)*K+(x+i+K)%K)*3+q];w+=g}bl[(y*K+x)*3+q]=t/w}
 const A=Buffer.alloc(S*S*3),B=Buffer.alloc(S*S*3),C=Buffer.alloc(S*S*3);let dl=255,dh=0;for(let i=0;i<S*S;i++){const v=d.b[i*d.c];if(v<dl)dl=v;if(v>dh)dh=v}
 for(let y=0;y<S;y++)for(let x=0;x<S;x++){const i=y*S+x;const u=((x+.5)/k-.5+K)%K,v=((y+.5)/k-.5+K)%K,x0=u|0,y0=v|0,fx=u-x0,fy=v-y0,x1=(x0+1)%K,y1=(y0+1)%K;const r=[0,0,0];
  for(let q=0;q<3;q++){const lo=(bl[(y0*K+x0)*3+q]*(1-fx)+bl[(y0*K+x1)*3+q]*fx)*(1-fy)+(bl[(y1*K+x0)*3+q]*(1-fx)+bl[(y1*K+x1)*3+q]*fx)*fy;r[q]=lin[c.b[i*c.c+q]]/(lo*.8+mean[q]*.2)}
  const l=(r[0]+r[1]+r[2])/3;for(let q=0;q<3;q++)A[i*3+q]=Math.min(255,255*Math.sqrt((l+(r[q]-l)*.6)/4));
  C[i*3]=255*(d.b[i*d.c]-dl)/(dh-dl);B[i*3]=n.b[i*n.c];B[i*3+1]=n.b[i*n.c+1];B[i*3+2]=128;C[i*3+1]=a.b[i*a.c+1];C[i*3+2]=a.b[i*a.c]}
 const w=(b,p)=>sharp(b,{raw:{width:S,height:S,channels:3}}).webp({quality:p=='b'?86:78,effort:3,smartSubsample:true}).toFile(O+li+p+'.webp');const r=await Promise.all([w(A,'a'),w(B,'b'),w(C,'c')]);
 console.log(li,s,mean.map(v=>+v.toFixed(3)).join(),r.map(q=>(q.size/1e6).toFixed(1)+'MB').join('+'))}));
