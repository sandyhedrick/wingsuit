import fs from 'fs';import zlib from 'zlib';
export const lin=Float32Array.from({length:256},(_,i)=>{const v=i/255;return v<=.04045?v/12.92:((v+.055)/1.055)**2.4});
export const enc=v=>{v=v<0?0:v>1?1:v;return Math.round(255*(v<=.0031308?v*12.92:1.055*v**(1/2.4)-.055))};
/** 16-bit heights, plane-predicted, split into low/high byte planes, gzipped. */
export function packHeights(h,W,H,lo,step,file){
 const q=new Uint16Array(W*H);for(let i=0;i<q.length;i++)q[i]=Math.max(0,Math.min(65535,Math.round((h[i]-lo)/step)));
 const o=Buffer.alloc(W*H*2),n=W*H;
 for(let y=0,i=0;y<H;y++)for(let x=0;x<W;x++,i++){const a=x?q[i-1]:0,b=y?q[i-W]:0,c=x&&y?q[i-W-1]:0;const p=!y?a:!x?b:a+b-c;let d=(q[i]-p)<<16>>16;d=(d<<1)^(d>>31);d&=65535;o[i]=d&255;o[n+i]=d>>8}
 const z=zlib.gzipSync(o,{level:6});fs.writeFileSync(file,z);return z.length}
/** Height below which a point is in shadow, for sun direction s=(x east,y up,z south). */
export function shadowSweep(h,W,H,cell,s){
 const r=Float32Array.from(h),ax=Math.abs(s[0]),az=Math.abs(s[2]);const major=ax>az;const m=major?ax:az;
 const drop=s[1]/m*cell,sl=(major?s[2]:s[0])/m,sg=Math.sign(major?s[0]:s[2]);
 const A=major?W:H,B=major?H:W;const id=major?(a,b)=>b*W+a:(a,b)=>a*W+b;
 for(let k=1;k<A;k++){const a=sg>0?A-1-k:k,p=a+sg;for(let b=0;b<B;b++){const f=b+sl;const f0=Math.floor(f),t=f-f0;if(f0<0||f0+1>=B)continue;
  const v=r[id(p,f0)]*(1-t)+r[id(p,f0+1)]*t-drop;const i=id(a,b);if(v>r[i])r[i]=v}}
 return r}
/** Cosine-weighted sky visibility from horizon angles. */
export function skyVis(h,W,H,cell,dirs,radii){const o=new Float32Array(W*H);
 for(let d=0;d<dirs;d++){const t=(d+.5)/dirs*Math.PI*2;const st=radii.map(r=>[Math.round(Math.cos(t)*r),Math.round(Math.sin(t)*r),1/(Math.hypot(Math.round(Math.cos(t)*r),Math.round(Math.sin(t)*r))*cell)]);
  for(let y=0;y<H;y++)for(let x=0;x<W;x++){const i=y*W+x,a=h[i];let m=0;for(const[dx,dy,inv]of st){const X=x+dx,Y=y+dy;if(X<0||Y<0||X>=W||Y>=H)break;const g=(h[Y*W+X]-a)*inv;if(g>m)m=g}o[i]+=1/(1+m*m)}}
 for(let i=0;i<o.length;i++)o[i]/=dirs;return o}
export const sunDir=(az,el)=>{az*=Math.PI/180;el*=Math.PI/180;return[Math.sin(az)*Math.cos(el),Math.sin(el),-Math.cos(az)*Math.cos(el)]};
/** Reuse a slow Float32 result between runs. */
export function cached(file,fn){if(fs.existsSync(file)){const b=fs.readFileSync(file);return new Float32Array(b.buffer.slice(b.byteOffset,b.byteOffset+b.length))}const r=fn();fs.writeFileSync(file,Buffer.from(r.buffer));return r}
/** Removes sunlight and shadow from an aerial photo; shaded ground is matched to lit ground nearby. */
export function delight(c,h,W,H,cell,sh,sv,sw,ds,s){
 const N=W*H,a=new Float32Array(N*3),wS=new Float32Array(N),C=Math.round(24/cell),gw=Math.ceil(W/C),gh=Math.ceil(H/C);const acc=[0,1,2,3].map(()=>new Float32Array(gw*gh));const slope=new Float32Array(N);
 const e=.5/cell,soft=6;
 for(let y=0;y<H;y++)for(let x=0;x<W;x++){const i=y*W+x,x0=x?x-1:x,x1=x<W-1?x+1:x,y0=y?y-1:y,y1=y<H-1?y+1:y;
  const gx=(h[y*W+x1]-h[y*W+x0])*e,gz=(h[y1*W+x]-h[y0*W+x])*e,k=1/Math.sqrt(gx*gx+1+gz*gz);slope[i]=k;
  const cs=Math.max(0,(-gx*s[0]+s[1]-gz*s[2])*k),vis=1-Math.min(1,Math.max(0,(sh[i]-h[i])/soft)),lit=Math.min(1,cs/.3)*vis,d=cs*vis,v=sv[(y/ds|0)*sw+(x/ds|0)];
  wS[i]=1-lit;const R=lin[c[i*3]]/(.92*d+.10*v+.05),G=lin[c[i*3+1]]/(.90*d+.13*v+.05),B=lin[c[i*3+2]]/(.86*d+.20*v+.05);a[i*3]=R;a[i*3+1]=G;a[i*3+2]=B;
  const L=(R+G+B)/3,g=(y/C|0)*gw+(x/C|0);if(L<.7){if(lit<.25){acc[0][g]+=L;acc[1][g]++}else if(lit>.8){acc[2][g]+=L;acc[3][g]++}}}
 for(const q of acc)for(let p=0;p<3;p++)for(const[dx,n,m,st]of[[1,gw,gh,gw],[gw,gh,gw,1]])for(let j=0;j<m;j++){const r=5,t=new Float32Array(n);for(let i=0;i<n;i++){let z=0;for(let o=-r;o<=r;o++){const u=i+o;if(u>=0&&u<n)z+=q[j*st+u*dx]}t[i]=z/(2*r+1)}for(let i=0;i<n;i++)q[j*st+i*dx]=t[i]}
 const gain=new Float32Array(gw*gh);for(let i=0;i<gain.length;i++){const S=(acc[0][i]+.02)/(acc[1][i]+.08),L=(acc[2][i]+.02)/(acc[3][i]+.08);gain[i]=Math.min(5,Math.max(.35,L/S))}
 for(let y=0;y<H;y++)for(let x=0;x<W;x++){const i=y*W+x,u=Math.min(gw-1.001,Math.max(0,x/C-.5)),v=Math.min(gh-1.001,Math.max(0,y/C-.5)),X=u|0,Y=v|0,fx=u-X,fy=v-Y;
  const g=(gain[Y*gw+X]*(1-fx)+gain[Y*gw+X+1]*fx)*(1-fy)+(gain[(Y+1)*gw+X]*(1-fx)+gain[(Y+1)*gw+X+1]*fx)*fy,w=wS[i],m=1+(g-1)*w;let R=a[i*3]*m,G=a[i*3+1]*m,B=a[i*3+2]*m;const L=(R+G+B)/3+1e-5;
  // compress extremes, and make deep-shade and near-vertical colours neutral limestone
  const steep=Math.min(1,Math.max(0,(.6-slope[i])/.3)),q=Math.max(w*.7,steep*.8);let l=L>.45?.45+.4*(1-Math.exp(-(L-.45)/.4)):L;l+=(Math.min(.38,Math.max(.14,l))-l)*q;const f=l/L;R*=f;G*=f;B*=f;
  const green=Math.min(1,Math.max(0,(G/(Math.max(R,B)+1e-4)-1.02)*6)),n=q*(1-green*.8);a[i*3]=R+(l*1.03-R)*n;a[i*3+1]=G+(l-G)*n;a[i*3+2]=B+(l*.94-B)*n}
 return{a,slope}}
/** Gentle shadow removal: keeps the photo as it is in sunlight, and lifts shaded ground to match lit ground nearby
 *  while keeping its own fine texture. Nothing is replaced by a flat colour. */
export function unshade(c,h,W,H,cell,sh,s){
 const N=W*H,a=new Float32Array(N*3),w=new Float32Array(N),slope=new Float32Array(N),L=new Float32Array(N),e=.5/cell,ss=(p,q,x)=>{x=Math.min(1,Math.max(0,(x-p)/(q-p)));return x*x*(3-2*x)};
 for(let y=0;y<H;y++)for(let x=0;x<W;x++){const i=y*W+x,x0=x?x-1:x,x1=x<W-1?x+1:x,y0=y?y-1:y,y1=y<H-1?y+1:y,gx=(h[y*W+x1]-h[y*W+x0])*e,gz=(h[y1*W+x]-h[y0*W+x])*e,k=1/Math.sqrt(gx*gx+1+gz*gz);slope[i]=k;
  const cs=Math.max(0,(-gx*s[0]+s[1]-gz*s[2])*k),vis=1-Math.min(1,Math.max(0,(sh[i]-h[i])/5)),R=lin[c[i*3]],G=lin[c[i*3+1]],B=lin[c[i*3+2]],l=L[i]=R*.3+G*.6+B*.1;
  // shade as the terrain predicts it, confirmed by the photo itself: shade is dark and bluish
  const geo=1-Math.min(1,cs/.25)*vis,blue=ss(.72,1.02,B/(G+1e-4)),dark=ss(.13,.045,l);w[i]=Math.min(1,Math.max(geo*ss(.22,.10,l),blue*dark*.95));if(Math.abs(h[i]-1574.9)<.7)w[i]=0}
 const blur=(f,r)=>{const t=new Float32Array(N),n=2*r+1;for(let p=0;p<2;p++){for(let y=0;y<H;y++){let z=0;const q=y*W;for(let o=-r;o<=r;o++)z+=f[q+Math.min(W-1,Math.max(0,o))];for(let x=0;x<W;x++){t[q+x]=z/n;z+=f[q+Math.min(W-1,x+r+1)]-f[q+Math.max(0,x-r)]}}const z=new Float32Array(W);for(let o=-r;o<=r;o++){const q=Math.min(H-1,Math.max(0,o))*W;for(let x=0;x<W;x++)z[x]+=t[q+x]}for(let y=0;y<H;y++){const q=y*W,u=Math.min(H-1,y+r+1)*W,v=Math.max(0,y-r)*W;for(let x=0;x<W;x++){f[q+x]=z[x]/n;z[x]+=t[u+x]-t[v+x]}}}return f};
 const soft=blur(Float32Array.from(w),Math.max(1,Math.round(1/cell))),C=Math.round(16/cell),gw=Math.ceil(W/C),gh=Math.ceil(H/C),acc=[0,1,2,3,4,5,6].map(()=>new Float32Array(gw*gh));let gs=0,ns=0,gl=0,nl=0;const cS=[0,0,0],cL=[0,0,0];
 for(let y=0;y<H;y++)for(let x=0;x<W;x++){const i=y*W+x,g=(y/C|0)*gw+(x/C|0),l=L[i];if(l>.6)continue;if(w[i]>.75){acc[0][g]+=l;acc[1][g]++;if(slope[i]<.8){gs+=l;ns++;for(let k=0;k<3;k++)cS[k]+=lin[c[i*3+k]]}}else if(w[i]<.1){if(Math.abs(h[i]-1574.9)<.7)continue;acc[2][g]+=l;acc[3][g]++;for(let k=0;k<3;k++)acc[4+k][g]+=lin[c[i*3+k]];if(slope[i]<.8){gl+=l;nl++;for(let k=0;k<3;k++)cL[k]+=lin[c[i*3+k]]}}}
 const G0=gl/nl/(gs/ns),tint=[0,1,2].map(k=>(cL[k]/gl)/(cS[k]/gs));console.log('shade lift',G0.toFixed(2),'tint',tint.map(v=>v.toFixed(2)).join(' '));
 for(const q of acc)for(let p=0;p<3;p++)for(const[dx,n,m,st]of[[1,gw,gh,gw],[gw,gh,gw,1]])for(let j=0;j<m;j++){const r=4,t=new Float32Array(n);for(let i=0;i<n;i++){let z=0;for(let o=-r;o<=r;o++){const u=i+o;if(u>=0&&u<n)z+=q[j*st+u*dx]}t[i]=z/(2*r+1)}for(let i=0;i<n;i++)q[j*st+i*dx]=t[i]}
 const mS=gs/ns,mL=gl/nl,g1=new Float32Array(gw*gh),g2=new Float32Array(gw*gh);for(let i=0;i<g1.length;i++){const S=(acc[0][i]+mS*6)/(acc[1][i]+6),K=(acc[2][i]+mL*3)/(acc[3][i]+3);g2[i]=K;g1[i]=Math.min(15,Math.max(1.3,K/S));for(let k=0;k<3;k++)acc[4+k][i]=(acc[4+k][i]+cL[k]/nl*2)/((acc[3][i]+2)*K)}
 const grid=(g,x,y)=>{const u=Math.min(gw-1.001,Math.max(0,x/C-.5)),v=Math.min(gh-1.001,Math.max(0,y/C-.5)),X=u|0,Y=v|0,fx=u-X,fy=v-Y,q=Y*gw+X;return(g[q]*(1-fx)+g[q+1]*fx)*(1-fy)+(g[q+gw]*(1-fx)+g[q+gw+1]*fx)*fy};
 for(let y=0;y<H;y++)for(let x=0;x<W;x++){const i=y*W+x,k=soft[i],l=L[i]+1e-5,K=grid(g2,x,y);let g=grid(g1,x,y);const lim=K*.95;if(l*g>lim)g=Math.max(1,(lim+(l*g-lim)*.18)/l);const m=1+(g-1)*k,o=l*m*1.12,cap=o>.5?.5+.35*(1-Math.exp(-(o-.5)/.35)):o;
  const A=[0,0,0];for(let q=0;q<3;q++){const own=lin[c[i*3+q]]*tint[q]/l,near=grid(acc[4+q],x,y),t=lin[c[i*3+q]]/l;A[q]=(t+(own*.3+near*.7-t)*k)*cap}
  // hold back over-vivid greens
  const v=A[1]/(Math.max(A[0],A[2])+1e-4);if(v>1.32){const z=A[0]*.3+A[1]*.6+A[2]*.1,f=1-Math.min(.55,(v-1.32)*.9);for(let q=0;q<3;q++)A[q]=z+(A[q]-z)*f}
  a[i*3]=A[0];a[i*3+1]=A[1];a[i*3+2]=A[2]}
 return{a,slope}}
