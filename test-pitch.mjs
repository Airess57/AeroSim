import {initial,step} from './flight.mjs';
import assert from 'node:assert/strict';

// Short pull to neutral, then a separate sustained reversal like the 3.3s input in the clip.
for(const jet of [false,true,2])for(const hz of [60,90,120])for(const stick of [false,true]){
 for(const reverse of [false,true]){
  const f={...initial(jet),x:0,h:74,s:-900},hold=reverse?2.4:.75;
  let high=-Infinity,peakTime=0,levelTime=0,maxDrop=0;
  for(let n=0;n<7*hz;n++){
   const y=n/hz<hold?1:reverse?-1:0,before=f.pitch;
   step(f,new Set(stick||!y?[]:[y>0?'KeyW':'KeyS']),1/hz,{y:stick?y:0,x:0});
   if(f.pitch>high){high=f.pitch;peakTime=f.t-hold}
   if(f.t>hold&&f.vy<=0&&!levelTime)levelTime=f.t-hold;
   maxDrop=Math.max(maxDrop,(before-f.pitch)*hz);
  }
  if(reverse){
   assert(peakTime>.8&&peakTime<1.3);
   assert(levelTime>1.85&&levelTime<2.55);
   assert(maxDrop<=(jet?.2551:.2801)&&f.pitch<-.16&&f.vy<(jet?-18:-9));
  }else assert(peakTime>1.1&&peakTime<1.8);
  if(hz===120&&!stick)console.log(jet,reverse?'W-S':'W-neutral',peakTime.toFixed(2),'s', (maxDrop*57.296).toFixed(2),'deg/s');
 }
}
for(const jet of [false,true,2]){
 const f={...initial(jet),x:0,h:45,s:-700};
 let top=0;
 for(let i=0;i<900;i++){
  step(f,new Set(i<48?['KeyW']:[]),1/90);
  if(i===48)top=f.pitch;
  if(i===160)assert(f.pitch>top);
  if(i===350)top=f.pitch;
 }
 assert(f.pitch<top&&f.vy<0);
}
const near={...initial(2),x:0,h:8,s:20};
for(let i=0;i<720;i++){
 const t=i/120;
 step(near,new Set(t<.4||t>=1.9&&t<2.02?['KeyW']:[]),1/120);
 if(i===420)assert(near.vy>.2&&near.vy<.55)
}
assert(!near.ground&&near.vy<0);
