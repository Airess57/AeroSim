const clamp=(x,lo,hi)=>Math.max(lo,Math.min(x,hi));
import obstacles from './obstacles.mjs';
const grids=new Map();
function nearby(map,jet,s){
 const key=map*2+Number(jet===true);
 if(!grids.has(key)){
  const bins=new Map();
  for(const [x,y,z,w,h,l,layer,type] of obstacles[map]){
   const scale=(jet===true?2:1)*(layer===2&&map===2?.75:1);
   const obj={x,y,z:z*scale,w,h,l:l*scale,type};
   for(let n=Math.floor((-obj.z-obj.l-16)/32);n<=Math.floor((-obj.z+obj.l+16)/32);n++){
    if(!bins.has(n))bins.set(n,[]);
    bins.get(n).push(obj)
   }
  }
  grids.set(key,bins)
 }
 return grids.get(key).get(Math.floor(s/32))||[]
}
// Sample both swept wing chords in the aircraft's yaw, pitch and bank frame.
export function wingHit(f){
 if(f.h>34)return;
 const j=f.jet,g=j===2,span=j===3?5:g?14.25:j?17.9:5.53;
 const cr=Math.cos(f.roll),sr=Math.sin(f.roll),yaw=-Math.atan2(f.vx,Math.max(f.v,20))*.72;
 const cy=Math.cos(yaw),sy=Math.sin(yaw);
 for(const b of nearby(f.map||4,j,f.s)){
  if(Math.abs(b.x-f.x)>b.w+span+3||Math.abs(b.z+f.s)>b.l+12||b.y+b.h<f.h-span*Math.abs(sr))continue;
  const side=b.x<f.x?-1:1;
  for(let i=0,n=Math.ceil(span/.32);i<=n;i++){
   const t=i/n,r=side*t*span;
   if(Math.abs(r)<(j===3?.54:g?1.2:j?1.95:.5))continue;
   const offset=j===3?.153-.08*t:g?-.75+1.2*t:j?-1.2+2.17*t:.94;
   const u=r*cr+offset*sr,depth=j===3?.55+2.3*t:g?6.1*t:j?6*t:.2;
   const y=f.h+(j===3?1.63:g?2.52:j?4.1:1.25)+offset*cr-r*sr-depth*f.pitch;
   if(y<b.y-.17||y>b.y+b.h+.17)continue;
   const taper=b.type?clamp(1-(y-b.y)/b.h,0,1):1;
   const z=-f.s+depth*cy-u*sy;
   const chord=j===3?2.98-2.03*t:g?3.4-2.65*t:j?4-3*t:.84;
   if(Math.abs(z-b.z)>b.l*taper+chord+.15)continue;
   const x=f.x+u*cy+sy*(depth+clamp(b.z-z,-chord,chord));
   if(Math.abs(x-b.x)<=b.w*taper+.18)return {side,tree:b.type===1}
  }
 }
}
