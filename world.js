import {sky,sea,environment} from './weather.js';
import {chaseCamera} from './solo.mjs';
import {vortices} from './wake.js';
import {cockpit} from './cockpit.js';
import {fracture} from './fracture.js';
import {lights,groundMaterial} from './lights.js';
import * as T from 'three';
import {clamp} from './flight.mjs';
import {falcon,outline} from './falcon.js';
import {airbus} from './airbus.js';
import {aircraft} from './plane.js';
const C=hex=>new T.Color(hex);
let seed=771;
const rnd=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
const sin=Math.sin,cos=Math.cos,abs=Math.abs;
const V=(...args)=>new T.Vector3(...args);
// Bake the static valley into a small set of unlit, vertex-coloured meshes.
function valley(scene,u,terrain,map,obstacle){
 let layer=0;
 seed=771+map;
 const baseField=map===8,island=map===3,ice=map===7,sand=map===6,flat=[1,2,5].includes(map),city=map===5||map===4;
 let p=[],c=[];
 function tri(a,b,d,col,k=1){p.push(...a,...b,...d);for(let i=0;i<3;i++)c.push(col.r*k,col.g*k,col.b*k)}
 function quad(a,b,d,e,col,k=1){tri(a,b,d,col,k);tri(a,d,e,col,k)}
 function finish(){
 layer++;
 let g=new T.BufferGeometry();
 g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.setAttribute('color',new T.Float32BufferAttribute(c,3));
 const tile=new T.Mesh(g,groundMaterial(u));scene.add(tile);terrain.push(tile);p=[];c=[];
 }
 function strip(x,y,z,w,l,col){quad([x-w/2,y,z-l/2],[x+w/2,y,z-l/2],[x+w/2,y,z+l/2],[x-w/2,y,z+l/2],col)}
 function box(x,y,z,w,h,l,col){
 obstacle?.(x,y,z,w,h,l,layer,0);
 const a=[x-w/2,y,z+l/2],b=[x+w/2,y,z+l/2],d=[x+w/2,y,z-l/2],e=[x-w/2,y,z-l/2];
 const top=([x,y,z])=>[x,y+h,z],u=top(a),v=top(b),m=top(d),n=top(e);
 quad(a,b,v,u,col,.62);quad(b,d,m,v,col,.88);quad(e,a,u,n,col,.45);quad(d,e,n,m,col,.75);quad(u,v,m,n,col,1.06);
 }
 const grass=C(ice?0xe8f5ff:sand?0xdab47a:map===2?0x978344:map===5?0x548039:0x78964a),snow=C(0xf5f2e9),rock=C(0x6c7784),fir=C(0x264d3c);
 function height(x,z){
 if(baseField){
  // The bay floods the basin below the embankment, leaving a flat runway shelf.
  const coast=79+16*sin(x*.012)+13*sin(x*.031)-116*Math.exp(-(((x+414)/135)**2));
  const shore=Math.max(abs(x+100)-650-1.27*Math.max(0,z-1200)+56*sin(.01*z),coast-z);
  const ridge=Math.min(3100,Math.max(0,abs(x)-360+sin(z*.007)*68,(-z-1390)*.36));
  const relief=.206+.052*sin(.003*x+.003*z)+.037*cos(.006*z-.004*x)+.009*sin(.018*x+.016*z)+.002*cos(.042*z-.04*x);
  return Math.max(-22,Math.min(0,shore*.28))+Math.max(0,Math.min(1,shore/110))*ridge*relief*Math.min(1,Math.max(0,(abs(x)-762)/140+(z<0?-z/90:0)+(x>0?1:0)));
 }
 const r=Math.max(0,Math.max(abs(x)-480,(-z-2000)*.145));
 const h=r*(.30+.09*sin(.0045*z+.004*x)+.07*cos(.011*x+.001*z)+.09*sin(.0024*x-.0028*z)+.035*cos(.018*z+.021*x)+.015*sin(.058*x-.026*z));
 return flat?h*.075:sand?Math.round(h*.25/32)*32:island?0:h;
 }
 if(!baseField&&!island&&!flat&&!sand)for(let i=0;i<3;i++){
 const n=150, lines=[];let base=3900+i*820;
 for(let j=0;j<=n;j++){
 const a=(j/n-.5)*2.5;let max=base*(.056+i*.028+.016*sin(j*.39+i*8)+.008*sin(j*.71)+rnd()*.021);
 let arr=[];
 for(let k=0;k<13;k++){
 let h=k/12, r=base-(1-h)*(base-2380-i*630)+rnd()*120;
 arr.push([sin(a)*r,Math.max(-45,max*(h-.04+rnd()*.068)),-cos(a)*r]);
 }
 lines.push(arr);
 }
 for(let j=0;j<n;j++)for(let k=0;k<12;k++){
 const a=lines[j][k],b=lines[j+1][k],d=lines[j+1][k+1],e=lines[j][k+1];
 const col=a[1]>444+rnd()*106?snow:a[1]>270?rock:fir;
 const shade=(.54+.36*rnd()+clamp((b[1]-a[1])/200,-.35,.26));
 tri(a,b,d,col,shade);tri(a,d,e,e[1]>530?snow:col,shade*.88);
 }}
 const step=baseField?30:60;
 const expand=(v,edge)=>Math.sign(v)*(Math.abs(v)+Math.max(0,Math.abs(v)-edge)*9);
 terrain.heightAt=height;
 for(let x=-3000;x<3000;x+=step)for(let z=-5100;z<(baseField?2130:1260);z+=step){
 let pt=(a,b)=>{
  if(baseField){a=expand(a,1750);b=expand(b,b>0?1250:3950)}
  return [a,island?-5:height(a,b)-.45,b]
 };
 let a=pt(x,z),b=pt(x+step,z),d=pt(x+step,z+step),e=pt(x,z+step);
 const col=baseField?(a[1]<-1?C(0xa5805c):a[1]>155?C(0x746d67):a[1]>32?C(0x46543a):C(0x7e8654)):island?C(0x198ea1):sand?grass:ice?snow:a[1]>680+rnd()*180?snow:a[1]>430?rock:a[1]>50?fir:grass;
 let s=clamp(.77+.34*(b[1]-a[1])/60-.3*(e[1]-a[1])/60+rnd()*.19,.3,1.3);
 tri(a,b,d,col,s);tri(a,d,e,col,s*.95);
 }
 if(island){
 strip(0,-.32,-615,280,1330,C(0xe3cc87));strip(0,-.25,-615,243,1290,grass);

 }else if(!baseField)strip(0,-.28,-260,960,2920,grass);
 if(sand)for(let i=0;i<110;i++){
 const x=(i%2?1:-1)*(310+rnd()*1100),z=920-rnd()*3900,h=32+rnd()*110,w=65+rnd()*120;
 for(let k=0;k<4;k++)box(x,k*h/4-1,z,w*(1-k*.12),h/4+1,w*(1-k*.12),C([0xb7764e,0xca8958,0xb66842,0xdc9c6c][k]))
 }
 if(ice||map===2){
 strip(-315,-.16,-280,455,2900,C(ice?0x4d829b:0x418298));
 if(ice)for(let i=0;i<600;i++)strip(-110-rnd()*410,-.12,1100-rnd()*2800,5+rnd()*35,6+rnd()*24,snow)
 }
 let colors=[0x9ba956,0x9caa5e,0xb7ad62,0x829c48,0x748e46,0xbcbc78,0x718f4f,0x85994e].map(C);
 if(map===4||map===1)for(let i=-6;i<6;i++)for(let j=-14;j<10;j++){
 let x=i*80+40,z=j*120+60;
 if(abs(x)<80&&z<120)continue;
 const col=colors[Math.floor(rnd()*colors.length)];
 strip(x,-.21,z,79,118,col);
 for(let r=0;r<16;r++)strip(x-36+r*4.8,-.19,z,2,116,col.clone().multiplyScalar(.89));
 }
 strip(0,-.15,-615,166,baseField?1320:island?1260:1450,grass);
 const river=z=>-360+sin(z*.008)*62+sin(z*.002)*67;
 if(map===4)for(let z=-1680;z<1100;z+=20){
 let x=river(z),b=river(z+20);
 for(const [w,y,col] of [[32,-.13,0xb6af86],[28,-.12,0x5199ac],[23,-.11,0x39889e]]){
 quad([x-w,y,z],[x+w,y,z],[b+w,y,z+20],[b-w,y,z+20],C(col),.97+rnd()*.07)}
 }
 finish();
 const forest=map===2?[0xd36b23,0xb44116,0xf2aa28,0x865027,0x584321].map(C):ice?[0x648486,0x4a686e,0xc2d9da,0x698788,0x304a52].map(C):[0x274e35,0x315739,0x3e6031,0x314e35,0x496937].map(C);
 function tree(x,z,h){
 if(baseField&&(height(x,z)<0||abs(x)<310||x>350&&z<175))return;
 if(abs(x)<70&&z<0&&z>-1200)return;
 if(city&&((x<0&&x>-225&&z<15&&z>-1210)||(map===5&&z>255&&abs(x)<440)))return;
 if(sand||(island&&(abs(x)>110||z>0||z< -1230))||((ice||map===2)&&x< -82)||(flat&&map!==2&&rnd()>(map===5?.67:.14)))return;
 let y=height(x,z)-.65;
 const col=forest[Math.floor(rnd()*5)],w=h*.215;
 obstacle?.(x,y,z,2*w,h,2*w,layer,1);
 if(map===5&&x< -235&&z<220&&z>-1400&&h>9){
  const trunk=C(0x523c28);
  box(x,y,z,.65,h*.4,.65,trunk);
  const rim=(j,t,k)=>[x+w*k*cos(j*1.257),y+h*t,z+w*k*sin(j*1.257)];
  for(let j=0;j<5;j++){
   quad(rim(j,.28,.65),rim(j+1,.28,.65),rim(j+1,.57,1.27),rim(j,.57,1.27),col,.75);
   tri(rim(j,.57,1.27),rim(j+1,.57,1.27),[x,y+h,z],col,1.42+.33*sin(j*1.257))
  }
  return
 }
 const a=[x-w,y,z+w],b=[x+w,y,z+w],d=[x+w,y,z-w],e=[x-w,y,z-w],tip=[x,y+h,z];
 tri(a,b,tip,col,.76);tri(b,d,tip,col,1.28);tri(d,e,tip,col,.95);tri(e,a,tip,col,.49);
 if(y<0)tri([x-w,-.05,z-w],[x+w,-.05,z+w],[x-h*.95,-.05,z+h*.4],C(0x445627));
 }
 
 if(map===5)for(let i=0;i<1050;i++)tree(-242-rnd()*225,175-rnd()*1540,6+rnd()*9);
 if(!sand&&!island)for(let i=0;i<500;i++){
  const x=(i%2?1:-1)*(47+rnd()*12),z=-rnd()*1195;
  if(city&&(x>0||[-8,-313,-593,-883,-1192].some(a=>abs(z-a)<16)))continue;
  const r=.64+rnd()*1.86,col=forest[i%5];
  for(let j=0;j<7;j++){
   const a=j*.898,b=(j+1)*.898;
   const point=(a,k,y)=>[x+cos(a)*r*k,y*r,z+sin(a)*r*k];
   quad(point(a,1,0),point(b,1,0),point(b,.68,.58),point(a,.68,.58),col,.85+.3*sin(a));
   tri(point(a,.68,.58),point(b,.68,.58),[x,.85*r,z],col,1.36)
  }
 }
 if(map===2||island)for(let i=0;i<3900;i++)tree((i%2?1:-1)*(43+rnd()*(island?65:160)),780-rnd()*2200,6+rnd()*10);
 for(let i=0;i<24000;i++){
 const x=(rnd()-.5)*2900,z=960-rnd()*3250;
 if(abs(x)<480&&(abs(x-river(z))<32||abs(x)<82||x>0&&x<340&&z<110&&z>-1340||sin(x*.022+z*.025)+sin(z*.03)<.38))continue;
 if(height(x,z)<325)tree(x,z,5+rnd()*13);
 }
 for(let i=0;i<1800;i++){
 const z=rnd()*2480-1640,x=(i%2?1:-1)*(75+rnd()*71);
 if((x>0&&z<64)||Math.abs(z-460)<14||Math.abs(x-river(z))<35||sin(z*.031)<-.1)continue;
 tree(x,z,5+rnd()*10);
 }
 for(let i=0;i<450;i++){let z=rnd()*2180-1360;tree(river(z)+(i%2?1:-1)*(34+rnd()*16),z,4+rnd()*8)}
 if(map===4||map===2)for(const s of [-1,1])for(let n=0;n<48;n++)
  tree(s*(36+4*sin(n*3.1)+rnd()*8),116+n*9,6+rnd()*6);
 finish();
 const turf=map===1;
 const dark=C(turf?0x507937:ice?0x788696:0x626469),paint=C(0xf7f6ed),edge=C(0x51545a),yellow=C(0xffc02b);
 const taxi=C(0x797c7e),black=C(0x151921);
 function path(x,z,X,Z,w,y,color){
  const len=Math.hypot(X-x,Z-z),a=(Z-z)*w/(2*len),b=(x-X)*w/(2*len);
  quad([x-a,y,z-b],[x+a,y,z+b],[X+a,y,Z+b],[X-a,y,Z-b],color)
 }
 const segments=['abcdef','bc','abdeg','abcdg','bcfg','acdfg','acdefg','abc','abcdefg','abcdfg'];
 function marker(s,z,n){
  const x=s*25;
  box(x,.02,z,1.65,1.96,.18,black);
  for(const [i,key] of [...'abcdefg'].entries())if(segments[n].includes(key)){
   const [dx,dy]=[[0,.72],[.44,.36],[.44,-.36],[0,-.72],[-.44,-.36],[-.44,.36],[0,0]][i];
   box(x+dx,1+dy,z+.102,dx?.16:1,dx?.73:.16,.04,paint)
  }
 }
 strip(0,-.025,-600,40,1200,edge);strip(0,0,-600,36,1200,dark);
 if(!turf){
  strip(0,0,30,40,60,edge);
  for(const s of [-1,1])for(const z of [12,40])path(0,z,s*15,z+12,.78,.013,yellow)
 }
 for(const s of [-1,1]){
  strip(17.3*s,.013,-600,.38,1200,paint);
  for(let j=0;j<6;j++)for(const z of [-17,-1183])strip(s*(1.65+2.55*j),.014,z,1.42,25,paint);
  for(const z of [95,185,270,360,840,930,1015,1105]){
   if(z===185||z===1015)strip(s*9,.014,-z,3.8,32,paint);
   else for(let k=0;k<(z===95||z===1105?3:z===360||z===840?1:2);k++)strip(s*(7.35+1.75*k),.014,-z,1.08,18,paint)
  }
  for(let z=0;z>-1200;z-=30){
   box(s*18.8,0,z,.29,.38,.29,edge);box(s*18.8,.38,z,.36,.19,.36,C(0xffefa5))
  }
  for(let j=0;j<8;j++)box(s*(2+j*2.25),0,0,.49,.32,.39,C(0x64ff9d));
  for(let n=1;n<=9;n++)marker(s,-120*(10-n),n)
 }
 for(let z=-78;z>-1130;z-=36)strip(0,.013,z,.48,19,paint);
 // 09 at the approach end, reciprocal 27 at the far end.
 for(const sign of [1,-1])for(const i of [0,1]){
  const x=sign*(i?4:-4),z=sign===1?-48:-1152;
  const digit=sign===1?(i?9:0):(i?7:2);
  for(const [k,key] of [...'abcdefg'].entries())if(segments[digit].includes(key)){
   const [dx,dz]=[[0,-8],[2.55,-4],[2.55,4],[0,8],[-2.55,4],[-2.55,-4],[0,0]][k];
   strip(x+sign*dx,.014,z+sign*dz,dx?1.22:6.3,dx?8:1.28,paint)
  }
 }
 for(let z=30;z<=600;z+=30){
  for(let i=-2;i<=2;i++)box(i*1.35,0,z,.32,.65,.27,edge);
  if(z<=120)for(const s of [-1,1])for(let i=0;i<3;i++)box(s*(11+1.5*i),0,z,.31,.56,.29,edge)
 }
 if(city){
  strip(-111,-.082,-600,16,1200,taxi);
  strip(-111,-.044,-600,.27,1200,yellow);
  strip(-163,-.091,-581,92,762,taxi);
  for(const z of [-8,-313,-593,-883,-1192]){
   strip(-65,-.062,z,94,16,taxi);
   strip(-62,-.02,z,87,.28,yellow);
   for(const x of [-27,-28,-29,-30])strip(x,-.015,z,.28,15,yellow);
   for(const d of [-1,1]){
    if(z+d*22>0||z+d*22< -1200)continue;
    let X=-91,Z=z;
    for(let k=1;k<=10;k++){
     const a=k*Math.PI/20,x=-91-20*sin(a),b=z+d*20*(1-cos(a));
     tri([X,-.069,Z],[x,-.069,b],[-111,-.069,z],taxi);
     path(X,Z,x,b,.32,-.013,yellow);X=x;Z=b
    }
   }
  }
  for(let i=0;i<8;i++){
   const z=-265-i*87;
   strip(-145,-.04,z,54,.32,yellow);strip(-171,-.04,z,.35,12,yellow)
  }
  for(let i=0;i<3;i++){
   const z=-385-i*13;
   box(30,.4,z,2.9,2.3,7,C(0xcf281d));box(30,1.55,z+2.65,3,.84,1.84,black);
   box(30,2.73,z+1.8,2,.29,.48,C(0x449cff));box(30,1,z,3,.3,7.1,paint);
   for(const s of [-1,1])for(const dz of [-2,2])box(30+1.42*s,.02,z+dz,.4,1.08,1.14,black)
  }
 }
 if(baseField){
  const concrete=C(0x878780),slate=C(0x414a48),shade=C(0x1e2528),cream=C(0xd9d6b9);
  // Shelters, apron, taxi links and a glazed control tower.
  strip(140,-.105,-594,173,1155,concrete);
  strip(75,-.054,-598,1,1120,yellow);
  for(const z of [-78,-482,-913,-1139]){
   strip(56,-.036,z,73,15,edge);strip(55,-.012,z,72,.44,yellow)
  }
  for(let j=0;j<10;j++){
   const z=-124-j*103;
   strip(130,-.05,z,110,.38,yellow);
   box(180,0,z,57,6,44,slate);
   for(let k=0;k<12;k++){
    const arch=i=>[6+15*sin(i*Math.PI/12),z+22*cos(i*Math.PI/12)];
    let [y,a]=arch(k),[Y,b]=arch(k+1);
    quad([151,y,a],[210,y,a],[210,Y,b],[151,Y,b],slate,1.1+.38*cos(k*.38));
    tri([151,6,z],[151,y,a],[151,Y,b],concrete)
   }
   box(150,0,z,2,10,29,shade);
   for(const s of [-1,1])box(150,0,z+s*17,3,11,1,cream)
  }
  box(-78,-.4,-146,11,27,11,concrete);
  for(const [y,w,h,col] of [[24,16,2,slate],[26,18,6,C(0x254457)],[32,20,1.5,cream],[33.5,9,2,slate],[34,.7,11,paint]])box(-78,y,-146,w,h,w,col);
  for(const x of [-86,-82,-78,-74,-70])box(x,26,-136.85,.46,6,.46,cream);
  box(-78,45,-146,2,1,2,C(0xee4232));
  for(let i=0;i<6;i++){
   const z=-220-i*101;
   box(-128,-.5,z,65,8,37,slate);box(-128,8,z,67,1,39,concrete);
   for(let j=0;j<5;j++)box(-95,0,z-14+j*7,1,6,5,shade)
  }
  // Suspension bridge with a central span across the western inlet.
  const red=C(0xb5432e);
  function bridge(t,y,w=0){return [-171-690*t+w*.55,y,-55+472*t+w*.83]}
  function rail(t,a,h,H,w,r,col){
   let A=bridge(t,h,w),B=bridge(a,H,w);
   quad(A,B,bridge(a,H+r,w),bridge(t,h+r,w),col);
   quad(A,B,bridge(a,H,w+r),bridge(t,h,w+r),col)
  }
  for(let i=0;i<100;i++){
   const t=i/100,b=t+.01;
   const deck=t=>.18+28*sin(t*Math.PI),cable=t=>t<.2?4+535*t:t>.8?4+535*(1-t):44+745*(t-.5)**2;
   const y=deck(t),Y=deck(b);
   quad(bridge(t,y,-9),bridge(t,y,9),bridge(b,Y,9),bridge(b,Y,-9),slate);
   for(let side of [-1,1]){
    const w=9*side;
    rail(t,b,y-4,Y-4,w,4,red);rail(t,b,cable(t),cable(b),w,1.5,cream);
    const [x,,z]=bridge(t,y,w);
    if(i%2===0)box(x,y,z,.7,cable(t)-y,.7,cream);
    if(i===20||i===80){box(x,-15,z,7,134,7,red);box(x,119,z,2,2,2,paint)}
   }
  }
  path(-171,-55,-86,-113,18,.18,slate);
  path(-86,-113,-86,-1025,18,.18,slate);
  path(-170,-55,-86,-113,.4,.2,yellow);
  path(-86,-113,-86,-1025,.4,.2,yellow);
  for(let t of [.2,.8])for(let y of [47,87,107]){
   let [x,,z]=bridge(t,y);box(x,y,z,15,4,19,red)
  }
  // Dense, repeatable hillside districts. Keep the flight corridor clear.
  for(let row=0;row<48;row++)for(let column=0;column<48;column++){
   const x=402+column*25+(column>>2)*9+4*sin(row*4.3+column),z=127-row*34;
   const y=height(x,z);
   if(y<0||y>365||column%13===7||row%8===6)continue;
   const h=10+Math.pow(.5+.5*sin(x*13+z*41),3)*33;
   const tint=[0xb6a793,0xd4c2a9,0x9ca19c,0xc5b9ad,0x99958b][(column*7+row)%5];
   box(x,y-12,z,16,12+h,23,C(tint));
   if(column<18){
    box(x,y+h,z,17,1.3,24,slate);
    for(let k=4;k<h;k+=5)quad([x-8.1,y+k,z-9],[x-8.1,y+k,z+9],[x-8.1,y+k+2,z+9],[x-8.1,y+k+2,z-9],C(0x324657))
   }
  }
  // Light gantries continue on piles across the water.
  for(let z=90;z<=600;z+=30){
   box(0,-.4,z,7,.47,.4,slate);
   for(let s of [-1,1])box(2.5*s,-12,z,.5,12,.5,concrete)
  }
 }
 if(map===5){
  function planeShadow(x,z,w,l,h){
   const dx=h*.61,dz=h*.39;
   quad([x-w/2,-.058,z-l/2],[x+w/2,-.058,z-l/2],[x+w/2-dx,-.058,z-l/2-dz],[x-w/2-dx,-.058,z-l/2-dz],C(0x324727));
   quad([x-w/2,-.058,z+l/2],[x-w/2,-.058,z-l/2],[x-w/2-dx,-.058,z-l/2-dz],[x-w/2-dx,-.058,z+l/2-dz],C(0x324727))
  }
  const road=C(0x454951),roof=C(0xa94124),glass=C(0x273948);
  for(let i=-5;i<=5;i++)strip(i*85,-.104,715,8,902,road);
  for(let j=0;j<11;j++)strip(0,-.1,290+j*85,865,8,road);
  for(let i=-5;i<5;i++)for(let j=0;j<10;j++){
   const X=i*85+42.5,Z=332.5+j*85;
   if(abs(X)>50&&rnd()<.23){
    planeShadow(X,Z,59,44,6);box(X,0,Z,59,6,44,C(0xa1a8a8));box(X,6,Z,60,.58,45,paint);
    for(let k=-2;k<=2;k++)box(X+k*10,0,Z+22,6,4.4,.35,glass);
    box(X-10,6.6,Z,7,1.6,9,edge);
    continue
   }
   for(let a=-1;a<=1;a++)for(let b=-1;b<=1;b++){
    if(rnd()<.27)continue;
    const x=X+a*23+rnd()*3,z=Z+b*23+rnd()*3,h=4+rnd()*2.8;
    if(abs(x)<23&&z<625)continue;
    planeShadow(x,z,11,10,h);
    obstacle?.(x,h,z,12,3,12,layer,2);
    box(x,0,z,11,h,10,C(0xe2d4b8));
    const top=[x,h+3,z],p=[[x-6,h,z+6],[x+6,h,z+6],[x+6,h,z-6],[x-6,h,z-6]];
    for(let k=0;k<4;k++)tri(p[k],p[(k+1)%4],top,roof,[.82,1.22,.7,.55][k]);
    for(let k=-1;k<=1;k++)box(x+3*k,h*.46,z+5,1.4,1.7,.12,glass)
   }
  }
 }
 if(city){strip(116,-.03,-600,92,1130,edge);
 for(let z of [-65,-530,-1115]){strip(52,-.015,z,67,16,edge);strip(54,.008,z,70,.3,yellow)}
 for(let z=-190;z>-1060;z-=118){
 box(130,0,z,43,12,72,C(0x9babb6));box(130,12,z,45,1,74,paint);
 box(108,0,z,1,9,57,C(0x384458));box(130,0,z+36,38,1.6,1,C(0x1b4272));
 }
 box(95,0,-140,9,29,9,paint);box(95,25,-140,15,2,15,dark);box(95,27,-140,14,5,14,C(0x254361));box(95,32,-140,16,1.4,16,paint);box(95,33,-140,.6,8,.6,dark);
 
 for(let i=0;i<125;i++){
 let x=200+rnd()*165,z=-1400*rnd(),w=7+rnd()*7,h=4+rnd()*6;
 box(x,0,z,w,h,10,paint);box(x,h,z,w+1,1.6,11,rnd()<.55?C(0xab5938):rock);
 }
 for(let i=0;i<13;i++){
 const z=-100-i*90;
 box(65,0,z,.3,7,.3,dark);box(65,7,z,.5,.25,1.35,paint);
 }
 for(let i=0;i<5;i++){
 const z=-117-i*4;
 box(92,0,z,1.65,.9,3,colors[i]);box(92,.9,z,1.5,.56,1.8,dark)
 }
 }
 box(-45,0,-45,.18,8,.18,paint);
 for(let i=0;i<6;i++)box(-45-i*.49,7.8-i*.16,-45,.52,.8-i*.07,.8-i*.07,i%2?paint:C(0xf45125));
 if(city){strip(185,-.03,-680,11,1870,edge);if(map!==5)strip(0,-.023,463,948,9,edge);
 for(let z=-1150;z<250;z+=18)strip(185,-.01,z,.3,9,paint);}
 // Graded shoulders, drainage and mown safety strips stay clear of taxiway exits.
 const verge=C(ice?0xd2e4ef:sand?0xcfa46a:map===2?0x8f903a:0x749345);
 const gravel=C(ice?0xa1b3bf:sand?0xb99362:turf?0x819952:0x888578);
 const stopRed=C(0xda3425),metal=C(0x74818b);
 for(const s of [-1,1]){
  const exits=baseField&&s>0?[78,482,913,1139]:city?(s<0?[8,313,593,883,1192]:[65,530,1115]):[];
  for(let i=0;i<120;i++){
   const z=-5-i*10;
   if(exits.some(v=>abs(z+v)<13))continue;
   strip(32*s,-.118,z,24,10,verge.clone().multiplyScalar(i%2?1:.88));
   strip(21.2*s,-.066,z,2.4,10,gravel.clone().multiplyScalar(.91+.10*sin(i*12.31)));
   if(!turf){
    strip(22.65*s,-.084,z,.52,10,metal);
    strip(22.65*s,-.058,z,.28,10,black);
    if(i%3===0)for(let k=0;k<6;k++)strip(22.65*s,-.035,z+1-k*.25,.55,.108,metal)
   }
   // Low vegetation, with snow banks or scattered stones on dry maps.
   for(let k=0;k<6;k++){
    const x=s*(27+15*rnd()),d=z+4-rnd()*8,h=.1+rnd()*(ice?.62:sand?.45:.28);
    const tint=ice?snow:sand?gravel:verge;
    const w=h*(ice?2.8:sand?1.3:.55);
    tri([x-w,-.12,d],[x+w,-.12,d],[x,h,d+.17],tint,.86+rnd()*.49);
    tri([x,-.12,d-w],[x,-.12,d+w],[x+.08,h,d],tint,1.12)
   }
  }
  for(let z=-30;z>-1200;z-=30){
   if(exits.some(v=>abs(v+z)<10))continue;
   strip(18.8*s,-.008,z,1.14,1.14,metal);
   box(18.8*s,.03,z,.51,.18,.51,yellow);
   if(turf||ice)box(20.4*s,0,z,.16,.78,.16,stopRed)
  }
  for(const d of exits){
   const z=-d+(d<40?-13:13),x=33*s;
   box(x,0,z,5.4,.26,1,metal);box(x,.26,z,5,1.34,.34,black);
   box(x-1.47,.33,z+.18,1.91,1.19,.04,yellow);
   box(x+1,.33,z+.18,2.88,1.19,.04,stopRed);
   for(const dx of [-.32,.32])box(x-1.47+dx,.51,z+.22,.13,.82,.04,black);
   for(const y of [.83,1.28])box(x-1.47,y,z+.22,.72,.12,.04,black);
   for(const dx of [0,1])for(const [n,key] of [...'abcdefg'].entries())if(segments[dx?9:0].includes(key)){
    const [a,b]=[[0,.42],[.28,.21],[.28,-.21],[0,-.42],[-.28,-.21],[-.28,.21],[0,0]][n];
    box(x+.43+dx+a,.94+b,z+.23,a?.1:.63,a?.42:.1,.04,paint)
   }
  }
 }
 // Striped equipment hut, anemometer mast and perimeter fence.
 for(const s of [-1,1]){
  const x=s*39,z=s>0?-242:-752;
  strip(x,-.024,z,13,11,taxi);
  box(x,0,z,7,3.1,5,paint);box(x,3.1,z,7.5,.27,5.5,metal);
  for(let i=0;i<6;i++)for(let k=0;k<3;k++)if((i+k)%2)box(x-2.9+i*1.16,k*1.02,z+2.51,1.16,1.02,.05,stopRed);
  for(let i=0;i<6;i++)box(x+5,i*1.35,z,.23,1.35,.23,i%2?paint:stopRed);
  box(x+5,8.1,z,1.95,.1,.14,metal);
  for(const d of [-1,1])box(x+5+d*.92,8.14,z,.26,.27,.26,black);
  if(!city&&!(baseField&&s>0))for(let i=0;i<100;i++){
   const a=67*s,b=-12*i;
   box(a,-.16,b,.13,1.95,.13,metal);
   for(const y of [.52,1.62])box(a,y,b-6,.08,.07,12,metal)
  }
 }
 for(let i=0;i<4;i++)box(-28-i*4,0,-125,2,1.2,1.3,dark);
 finish();
}
export {valley};
export function createWorld(canvas){
 const renderer=new T.WebGLRenderer({canvas,antialias:true,alpha:false,powerPreference:'high-performance'});
 renderer.toneMapping=T.ACESFilmicToneMapping;renderer.toneMappingExposure=1.04;
 const panels=new Map(),damage=fracture(renderer);
 const scene=new T.Scene(),camera=new T.PerspectiveCamera(39,1,.72,12500);
 scene.fog=new T.FogExp2(0xb8d0e0,.000241);
 const u={paved:{value:1},stretch:{value:1},dusk:{value:1},eye:{value:V(0,0,0)},beam:{value:V(0,0,-1)}};
 const lean=matchMedia('(pointer:coarse)').matches||navigator.hardwareConcurrency<=4;
 Object.assign(u,{seconds:{value:0},baseMap:{value:0},weather:{value:0},windSpeed:{value:0},solar:{value:V(0,1,0)},samples:{value:lean?5:10}});
 const dome=sky(scene,u),water=sea(scene,u),trail=vortices(scene);
 environment(scene,renderer);
 const sun=new T.DirectionalLight(0xffecd1,2.25);sun.position.set(6,9,4);const hemi=new T.HemisphereLight(0xe2f3ff,0xbca786,1.77);scene.add(sun,hemi);
 const coneGeo=new T.ConeGeometry(12,86,32,1,true);coneGeo.translate(0,-43,0);coneGeo.rotateX(Math.PI/2);
 const shaft=new T.Mesh(coneGeo,new T.ShaderMaterial({uniforms:{strength:{value:0}},transparent:true,depthWrite:false,side:T.DoubleSide,blending:T.AdditiveBlending,
 vertexShader:'varying float v; void main(){v=uv.y;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
 fragmentShader:'uniform float strength;varying float v; void main(){gl_FragColor=vec4(.86,.94,1.,.044*v*v*strength);}' }));
 scene.add(shaft);
 const terrain=[],cells=new Map();let currentMap=0;
 function register(x,y,z,w,h,l){
  if(h<1.2)return;
  for(let i=Math.floor((x-w/2-5)/64);i<=Math.floor((x+w/2+5)/64);i++)
   for(let j=Math.floor((z-l/2-5)/64);j<=Math.floor((z+l/2+5)/64);j++){
    const id=i*1024+j;if(!cells.has(id))cells.set(id,[]);
    cells.get(id).push({x,z,w:w/2+2,l:l/2+2,h:y+h})
   }
 }
 draw.surface=(x,z)=>{
  let y=Math.max(-3,terrain.heightAt(x,z));
  for(const o of cells.get(Math.floor(x/64)*1024+Math.floor(z/64))||[])
   if(Math.abs(x-o.x)<o.w&&Math.abs(z-o.z)<o.l)y=Math.max(y,o.h);
  return y
 };
 const drops=new T.BufferGeometry(),coords=new Float32Array(900*6);
 const noise=Float32Array.from(coords,Math.random);
 drops.setAttribute('position',new T.BufferAttribute(coords,3));
 const rain=new T.LineSegments(drops,new T.LineBasicMaterial({color:0xc8e4ff,transparent:true,opacity:.41,depthWrite:false}));
 const flakes=new T.Points(drops,new T.PointsMaterial({size:.105,color:0xffffff,transparent:true,opacity:.84,depthWrite:false}));
 rain.frustumCulled=flakes.frustumCulled=false;scene.add(rain,flakes);
 const cessna=aircraft(),jet=airbus(),gulf=airbus(true),fighter=falcon();scene.add(cessna,jet,gulf,fighter);
 const illuminate=lights(scene,cessna,jet,gulf,fighter);
 const shadow=new T.Group(),mat=new T.MeshBasicMaterial({color:0x121724,transparent:true,depthWrite:false});
 for(const [w,l,z] of [[10.9,1.5,0],[1.4,7,.4],[3.8,.9,4]]){
 const m=new T.Mesh(new T.PlaneGeometry(w,l),mat);m.rotation.x=-Math.PI/2;m.position.z=z;shadow.add(m)}
 scene.add(shadow);
 const mask=document.createElement('canvas');mask.width=mask.height=1024;
 const ink=mask.getContext('2d');ink.translate(512,512);ink.scale(24,24);ink.fillStyle='#000000';ink.shadowColor='#000000';ink.shadowBlur=6;
 for(let sign of [1,-1]){
  ink.save();ink.scale(sign,1);ink.beginPath();ink.moveTo(-.04,-18.8);
  ink.bezierCurveTo(1.52,-18.8,2,-16.36,2,-13.5);
  for(const [x,z] of [[2,-4.3],[4.54,-3.1],[4.54,-5],[7.08,-5],[7.08,-1.7],[17.6,3.7],[17.9,7.3],[16.8,6.65],[6.6,4.91],[2,4.55],[1.95,10.1],[1.71,12.56],[6.22,15.8],[6.22,17.2],[1.02,16.42],[.24,18.81],[-.04,18.81]])ink.lineTo(x,z);
  ink.fill();ink.restore();
 }
 const jetShade=new T.Mesh(new T.PlaneGeometry(1024/24,1024/24),new T.MeshBasicMaterial({map:new T.CanvasTexture(mask),transparent:true,depthWrite:false,fog:false}));
 jetShade.rotation.x=-Math.PI/2;scene.add(jetShade);
 const busMask=jetShade.material.map,canvasG=mask.cloneNode(),gc=canvasG.getContext('2d');
 gc.translate(512,512);gc.scale(24,24);gc.shadowBlur=6;gc.shadowColor='black';
 for(const sign of [-1,1]){
  gc.save();gc.scale(sign,1);gc.beginPath();gc.moveTo(-.04,-14.7);gc.bezierCurveTo(1,-14.6,1.24,-12,1.24,-10);
  for(const [x,z] of [[1.24,-2.3],[14.25,5.45],[14.25,6.94],[1.24,4],[1.24,6],[1.65,6],[1.65,5.3],[3.21,5.3],[3.21,8.4],[2.42,10.3],[1.74,9],[1,9],[.69,12],[4.29,13.42],[4.29,14.42],[-.04,14.7]])gc.lineTo(x,z);
  gc.fill();gc.restore()
 }
 const gulfMask=new T.CanvasTexture(canvasG);
 const canvasF=mask.cloneNode(),fc=canvasF.getContext('2d');
 fc.translate(512,512);fc.scale(48,48);fc.shadowBlur=5;fc.shadowColor='black';
 for(const side of [-1,1]){
  fc.beginPath();for(const [x,z] of outline)fc.lineTo(side*x,z);fc.fill()
 }
 const falconMask=new T.CanvasTexture(canvasF);
 // A fixed pool, positioned from the recorded contact so replay follows the same tracks.
 const puff=document.createElement('canvas');puff.width=puff.height=96;
 const ctx2=puff.getContext('2d'),fade=ctx2.createRadialGradient(48,48,0,48,48,48);
 fade.addColorStop(0,'#fff');fade.addColorStop(.48,'#ffffff77');fade.addColorStop(1,'#ffffff00');
 ctx2.fillStyle=fade;ctx2.fillRect(0,0,96,96);
 const smokeMap=new T.CanvasTexture(puff);
 const clouds=Array.from({length:60},()=>{
  const sprite=new T.Sprite(new T.SpriteMaterial({map:smokeMap,depthWrite:false}));
  scene.add(sprite);return sprite
 });
 function tyreSmoke(f,age,night){
  const t=f.touch,broken=f.end==='gear';
  const speed=t?clamp(f.v/Math.max(1,t.v),0,1):0;
  clouds.forEach((p,i)=>{
   const side=i%2?1:-1,k=i>>1,burst=k<10;
   // Fixed touchdown plume plus recycled puffs along each rolling wheel track.
   const a=burst?age:(age+(k-10)*.055)%1.1;
   p.visible=age>=0&&!f.belly&&(f.ground||broken||f.bouncing)&&(burst?a<1.65:!broken&&a<=age&&speed>0);
   if(!p.visible)return;
   const size=(f.jet?1:.55)*(side===f.flat?1.9:1)*(1+(f.wet||0)*.64),axle=f.jet===3?.98:f.jet===2?1.74:f.jet?1.98:.38;
   const track=f.jet===3?1.18:f.jet===2?2.33:f.jet?3.79:1.15;
   const spread=Math.sin(i*13.73),drift=Math.cos(i*7.1);
   const radius=size*(burst?1.18+Math.sqrt(a)*5.4:(.66+3.1*a)*(.6+.4*speed))*(1+.16*spread);
   const trail=burst?-t.s-t.v*.16*(1-Math.exp(-3*a)):-f.s+f.v*a*.91;
   p.position.set((burst?t.x:f.x-f.vx*a)+side*(track+a*.66)+a*(f.wind*.11+drift*.95)+spread*.24,
     size*(.31+a*(1.47+.61*spread)),trail+axle+.21+drift*(burst?.75+a*2:.32));
   p.scale.set(radius*1.35,radius,1);
   p.material.color.set(night?0xa6b4cd:0xf2f5f8);
   p.material.opacity=burst?(.49+Math.min(.32,t.sink*.12))*(1-a/1.65)**2:
     .31*speed**1.25*(1-a/1.1)**1.6*(.9+.1*drift)
  })
 }
 // Deterministic debris and scrape trails for live playback and recorded flights.
 const debris=new T.Group();scene.add(debris);
 const rubber=new T.MeshStandardMaterial({color:0x15171c,roughness:.91});
 const steel=new T.MeshStandardMaterial({color:0xa7b0bc,metalness:.45});
 const rim=new T.CylinderGeometry(.49,.49,.64,14);
 const tyre=new T.CylinderGeometry(1,1,.57,22);
 const wheels=Array.from({length:6},()=>{
  const assembly=new T.Group();debris.add(assembly);
  for(const [shape,mat] of [[tyre,rubber],[rim,steel]]){
   const m=new T.Mesh(shape,mat);m.rotation.z=Math.PI/2;assembly.add(m)
  }
  return assembly
 });
 const shaftGeo=new T.CylinderGeometry(.085,.11,1,8);
 const axles=Array.from({length:3},()=>{const a=new T.Mesh(shaftGeo,steel);debris.add(a);return a});
 const sparks=Array.from({length:44},()=>{
  const sprite=new T.Sprite(new T.SpriteMaterial({map:smokeMap,color:0xffbd48,blending:T.AdditiveBlending,depthWrite:false}));
  debris.add(sprite);return sprite
 });
 const scars=[-1,1].map(()=>{
  const m=new T.Mesh(new T.PlaneGeometry(1,1),new T.MeshBasicMaterial({color:0x201d19,transparent:true,opacity:.54,depthWrite:false}));
  m.rotation.x=-Math.PI/2;debris.add(m);return m
 });
 function wreckage(f,age){
  debris.visible=!!f.skid;
  if(!debris.visible)return;
  const j=f.jet,g=j===2,t=f.touch,track=j===3?1.18:g?2.33:j?3.79:1.15,mainZ=j===3?.98:g?1.74:j?1.98:.38;
  function loose(m,i,leg){
   const nose=leg?i===2:i>=4,side=i%2?1:-1;
   const dt=age-(nose?.38:.12)-.024*(i%3);
   m.visible=!f.belly&&(!f.brokenSide||!nose&&side===f.brokenSide)&&dt>=0&&(leg||j&&j!==3||i<2||i===4);
   if(!m.visible)return;
   const r=leg?.13:nose?(j===3?.232:g?.265:j?.37:.19):(j===3?.323:g?.405:j?.578:.23);
   const duration=1.4+.22*i+(leg?.35:0),p=Math.min(1,dt/duration);
   const travel=duration*(p-.5*p*p);
   const bounce=Math.abs(Math.sin(dt*(6.7+i*.65)))*Math.exp(-dt*1.53);
   const x=t.x+side*((nose?0:track)+(leg?3:4+i*.75)*travel);
   const z=-t.s+(nose?(j===3?-3.42:g?-10.05:j?-13.12:-2.22):mainZ)-t.v*((age-dt)+travel*(leg?.51:.66));
   m.rotation.set(travel*(leg?12:28),p*i*2,side*(leg?Math.PI/2+4*Math.PI*p:Math.PI*.5*p+4*Math.PI*p));
   if(leg)m.scale.y=j?1.5:.65;else m.scale.setScalar(r);
   m.position.set(x,r*(leg?1:1-.66*p)+bounce*(leg?1.4:2.6),z)
  }
  wheels.forEach((m,i)=>loose(m,i,false));axles.forEach((m,i)=>loose(m,i,true));
  const fraction=f.v/t.v;
  sparks.forEach((m,i)=>{
   const a=(age+i*.173)% .56,side=i%2?1:-1;
   m.visible=a<=age&&fraction>0;
   if(!m.visible)return;
   m.position.set(f.x+side*((j?1.08:.4)+a*(1.5+2*Math.sin(i))),.11+Math.max(0,a*(2+i%5-10*a)),-f.s+mainZ+f.v*a*.81);
   m.scale.setScalar((j?.74:.42)*(1-a)*(.85+.32*Math.cos(i+age*38)));
   m.material.opacity=Math.sqrt(fraction)*(1-a/.56);
   m.material.color.set(i%3?0xffbb36:0xffffcc)
  });
  scars.forEach((m,i)=>{
   m.position.set(t.x+(i?1:-1)*(j?1.03:.43)+(f.x-t.x)*.5,.028,-(f.s+t.s)*.5+mainZ);
   m.scale.set(j?.26:.13,Math.hypot(f.s-t.s,f.x-t.x),1);
   m.rotation.order='YXZ';m.rotation.y=-Math.atan2(f.x-t.x,f.s-t.s)
  })
 }
 let W=0,H=0;
 function draw(f,first,dusk=true,finish=-1){
 if(W!==innerWidth||H!==innerHeight){
  W=innerWidth;H=innerHeight;renderer.setPixelRatio(Math.min(lean?1.1:1.55,devicePixelRatio));renderer.setSize(W,H,false);camera.aspect=W/H;camera.updateProjectionMatrix()
 }
 const {x,h,s,pitch,roll,vx}=f;
 const j=f.jet,g=j===2,plane=j===3?fighter:g?gulf:j?jet:cessna,scale=j===3?1.05:g?2.63:j?3.28:1;
 fighter.visible=!first&&j===3;cessna.visible=!first&&!j;jet.visible=!first&&j===true;gulf.visible=!first&&g;
 if(currentMap!==(f.map||4)){
 for(const tile of terrain){scene.remove(tile);tile.geometry.dispose();tile.material.dispose()}
 terrain.length=0;cells.clear();currentMap=f.map||4;valley(scene,u,terrain,currentMap,currentMap===8?register:undefined)
 }
 u.paved.value=currentMap===1?0:1;
 u.stretch.value=(j===true?2:1)*(currentMap===2?.75:1);
 terrain.forEach((tile,i)=>tile.scale.z=(j===true?2:1)*(i===2&&currentMap===2?.75:1));
 scene.fog.density=f.precip===1?.00092:f.precip===2?.00112:.000241;
 const age=f.touch?f.t-f.touch.t:-1;
 tyreSmoke(f,age,dusk===2);
 const broken=!!f.skid;
 wreckage(f,age);
 const crush=clamp(age/.54,0,1);
 const collapse=broken?crush*crush*(3-2*crush)+.14*Math.sin(14*age)*Math.exp(-3*age):0;
 const compression=broken?(j===3?.56:g?.98:j?.92:.64)*collapse:f.ground&&f.touch?(j?.135:.047)*(1-Math.exp(-10*age))+
  Math.min(j?.31:.085,f.touch.sink*(j?.23:.078))*Math.exp(-4.5*age)*Math.sin(11*age):0;
 plane.position.set(x,h+(j===3?1.63:g?2.52:j?4.1:1.25)-compression+(f.ground?(j===3?.98:g?1.74:j?1.98:.38)*Math.sin(pitch):0),-s);
 if(f.free)plane.quaternion.copy(f.orientation);else plane.rotation.set(pitch,-Math.atan2(vx,Math.max(f.v,20))*.72,-roll,'YXZ');
 plane.userData.move({...f,compression,collapse});
 shadow.visible=!j;jetShade.visible=!!j&&!f.free&&!(currentMap===8&&s< -78);jetShade.scale.setScalar(j===3?.5:1);jetShade.material.map=j===3?falconMask:g?gulfMask:busMask;
 jetShade.position.set(x-(h+3.4)*.55,.041,-s-(h+3.4)*.32);
 jetShade.rotation.order='YXZ';jetShade.rotation.y=plane.rotation.y;
 jetShade.material.opacity=(dusk===2?.35:.78)*Math.exp(-h*.052);
 shadow.scale.set(1,1,1);
 shadow.position.set(x-h*.5,.037,-s+h*.25);mat.opacity=.42*Math.exp(-h*.045);
 const distance=Math.max(24,19/camera.aspect)*scale;
 const impact=finish>=0&&['short','gear','tail','outside','fast','wing'].includes(f.end);
 const night=dusk===2;u.dusk.value=Number(dusk);
 u.seconds.value=f.t;u.windSpeed.value=f.wind||0;u.weather.value=f.precip||0;
 u.baseMap.value=Number(currentMap===8);
 water.visible=currentMap===8||currentMap===3;
 water.position.y=currentMap===8?-3:-1.7;
 water.scale.set(f.free?8:1,1,f.free?6:1);
 if(f.free)scene.fog.density=.000175;
 u.solar.value.set(night?-.16:dusk===.52?-.21:dusk?.24:.29,night?.15:dusk===.52?.066:dusk?.094:.182,-1).normalize();
 sun.position.copy(u.solar.value).multiplyScalar(12);
 scene.environmentIntensity=night?.14:dusk?.6:1.04;
 trail(f,plane,night);
 hemi.intensity=night?.62:1.77;sun.color.set(night?0x8faeff:0xffecd1);
 u.eye.value.set(x,impact?-300:h+1.48*scale,-s-2*scale);
 u.beam.value.set(vx*.02,(night?-.12:-.19)+pitch*1.6,impact?1:-1).normalize();
 shaft.visible=night&&!first&&!impact&&h>8;shaft.material.uniforms.strength.value=clamp((h-8)/12,0,1);shaft.position.copy(u.eye.value);shaft.scale.setScalar(j?1.65:1);
 shaft.quaternion.setFromUnitVectors(V(0,0,-1),u.beam.value);
 scene.fog.color.set(night?0x162442:dusk?0xad989e:0xb8d0e0);
 sun.intensity=night?.51:dusk?1.25:2.25;
 illuminate(f,renderer,dusk,impact?finish:-1);
 if(broken){
  plane.rotation.z=-(f.brokenSide||Math.sign(roll||x||1))*(f.brokenSide?.17:.085)*collapse;
  plane.rotation.x=pitch*(1-collapse);
 }
 const fall=f.strike?Math.max(0,h-4.9*finish*finish):0;
 if(f.end==='tail'){
  plane.rotation.x=pitch;
  plane.position.y=(j===3?1.63:g?2.52:j?4.1:1.25)+(j===3?.98:g?1.74:j?1.98:.38)*Math.sin(pitch);
 }else if(impact&&!broken){
  plane.position.y=fall+.78*scale;
  plane.rotation.z=f.end==='wing'?-(f.strike?.side||Math.sign(roll)||1)*.38:.17;plane.rotation.x=-.115;
 }
 if(finish>=0){
 const portrait=camera.aspect<1.09;
 const r=Math.max(j?41:35,(j?31:25)/camera.aspect)*scale;
 const a=-1.72+finish*.142;
 const look=V(x,(f.strike?fall:h)+scale,-s);
 camera.position.copy(look).add(V(Math.sin(a),.34+.06*Math.cos(a*.82),Math.cos(a)).multiplyScalar(r));
 camera.lookAt(look);
 camera.rotateX(portrait?-.163:-.174);
 if(impact&&finish<2){
  const blend=clamp((finish-.32)/1.68,0,1),k=blend*blend*(3-2*blend);
  const from=V(x+Math.sin(finish*47)*(broken?.035:.16)*scale,fall+.95*scale+distance*(.236+finish*.09),-s+distance);
  const rotation=camera.quaternion.clone();
  if(broken){
   const arc=1-Math.exp(-finish*5);
   from.set(x-distance*(.82-.14*arc),scale*(2.62+2.1*arc),-s+distance*(.13-.27*arc))
  }
  camera.position.lerp(from,1-k);camera.lookAt(look);camera.quaternion.slerp(rotation,k);
 }
 }else if(first){
 camera.position.set(x,h+(j===3?2.58:g?3.1:j?5.5:1.87),-s-(j===3?3.9:g?11.8:j?15:1.3));camera.rotation.set(-.072+pitch*.7,-vx*.017,-roll*.73,'YXZ');
 }else{
 camera.position.set(x-vx*.25,h+1.25*scale+distance*.236,-s+distance);
 camera.rotation.set(-.128+pitch*.48,-vx*.009,-roll*.21,'YXZ');
 }
 if(f.free){
  if(first){
   camera.position.copy(plane.position).add(V(0,.95,-3.95).applyQuaternion(f.orientation));
   camera.quaternion.copy(f.orientation);
   camera.rotateX(-.061);
  }else chaseCamera(camera,plane.position,f,distance);
  const floor=Math.max(terrain.heightAt(camera.position.x,camera.position.z)+1.4,-1);
  if(camera.position.y<floor){
   camera.position.y=floor;
   if(!first&&f.look)camera.lookAt(plane.position);
  }
 }else if(finish<0&&!first&&f.sweep){
  const aim=V(x,h+1.25*scale,-s);
  camera.position.sub(aim).applyAxisAngle(V(0,1,0),f.sweep).add(aim);
  camera.lookAt(aim);camera.rotateX(.084);
 }
 if(broken&&finish<0&&!first&&!f.orbit&&Math.abs(f.sweep||0)<.001){
  const u=clamp(age/1.65,0,1),arc=u*u*(3-2*u);
  const target=plane.position.clone();
  camera.position.set(x-distance*.83*Math.sin(arc*1.44),scale*(6.9-4.28*arc),-s+distance*Math.cos(arc*1.44));
  camera.lookAt(target);camera.rotateX(.1*(1-arc))
 }
 if(f.orbit){
  const {az,el,zoom}=f.orbit;
  const target=plane.position.clone();
  const radius=Math.max(7.7*scale,distance*zoom);
  const elevation=Math.max(el,Math.asin(clamp((.75-target.y)/radius,-1,1)));
  camera.position.copy(target).add(V(Math.sin(az)*Math.cos(elevation),Math.sin(elevation),Math.cos(az)*Math.cos(elevation)).multiplyScalar(radius));
  camera.lookAt(target);
  camera.clearViewOffset()
 }else if(f.inspect){
  const {az,el,zoom}=f.inspect;
  const dist=Math.max(38,66/camera.aspect,78*Math.sin(el)+12*Math.cos(el))*zoom*(j===3?.415:g?.81:1);
  camera.position.set(x+dist*Math.sin(az)*Math.cos(el),(j===3?1.94:g?2.8:4.3)+dist*Math.sin(el),-s+dist*Math.cos(az)*Math.cos(el));
  camera.lookAt(x,j===3?1.94:g?2.8:4.3,-s);
  camera.clearViewOffset();
 }else if(f.preview){
  const wide=camera.aspect>1.12;
  camera.setViewOffset(W,H,wide?-W*.17:0,wide?0:H*.447,W,H);
 }else if(camera.view?.enabled)camera.clearViewOffset();
 rain.visible=f.precip===1;flakes.visible=f.precip===2;
 if(f.precip){
 const speed=rain.visible?24:4,time=f.t;
 for(let i=0;i<coords.length;i+=6){
 const y=(noise[i]*48+time*speed)%48;
 coords[i]=camera.position.x+((noise[i+1]*74+time*f.wind*.27)%74)-37;
 coords[i+1]=camera.position.y+24-y;
 coords[i+2]=camera.position.z+noise[i+2]*74-37;
 coords[i+3]=coords[i]-.012*f.wind;coords[i+4]=coords[i+1]+.84;coords[i+5]=coords[i+2]-.09
 }
 drops.attributes.position.needsUpdate=true
 }
 // Decaying roll and pitch impulse in camera space, including cockpit and replay.
 if(f.flat&&f.ground&&finish<0)camera.rotateZ(.009*Math.sin(f.s*2)*Math.min(1,f.v/20));
 if((broken||f.hard)&&age>=0&&age<1.6){
  const kick=(broken?.139:.049)*Math.exp(-(broken?3.25:5.6)*age);
  camera.rotateZ(Math.sign(roll||f.touch.x||1)*kick*Math.sin(17*age));
  camera.rotateX(kick*.57*Math.sin(26*age));
 }
 dome.position.copy(camera.position);damage(plane,f,finish);
 renderer.render(scene,camera);
 if(first){
  if(!panels.has(j))panels.set(j,cockpit(j));
  panels.get(j)(renderer,f,camera.aspect)
 }
 }
 return draw;
}


