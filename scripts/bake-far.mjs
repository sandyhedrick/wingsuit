// Distant Alps: 40 m heights, 64 x 56 km around the valley, read as a window from the large swisstopo file.
import fs from 'fs';import {fromUrl} from 'geotiff';import {packHeights} from './lib.mjs';
const t=await fromUrl('https://data.geo.admin.ch/ch.swisstopo.swissaltiregio/swissaltiregio/swissaltiregio_2056_5728.tif'),m=await t.getImage(1);
const E0=2590000,N1=1178000,w=1600,h=1400,x=(E0-2385000)/40,y=(1404000-N1)/40;const [d]=await m.readRasters({window:[x,y,x+w,y+h]});const a=Float32Array.from(d,v=>v>0&&v<5000?v:400);let lo=9e9,hi=0;for(const v of a){lo=Math.min(lo,v);hi=Math.max(hi,v)}
const o={W:w,H:h,cell:40,lo:0,step:.25,x:E0-2617000-6100,z:1153000-N1-3450};console.log(lo,hi,packHeights(a,w,h,0,.25,'public/data/far.bin')/1e6+'MB',o);fs.writeFileSync('public/data/far.json',JSON.stringify(o));
