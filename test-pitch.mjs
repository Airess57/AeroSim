import {initial,step} from './flight.mjs';
import assert from 'node:assert/strict';

// Observed G550 approach: pull at ~11.75 s, center ~12.5, push ~14.4–15.25.
for(const hz of [60,90,120])for(const stick of [false,true]){
 const f={...initial(2),x:0,h:45,s:-700};
 let peak=-Infinity,peakTime,high=-Infinity,highTime;
 for(let n=0;n<hz*6;n++){
  const t=n/hz,y=t<.75?1:t>=2.65&&t<3.5?-1:0;
  step(f,new Set(stick||!y?[]:[y>0?'KeyW':'KeyS']),1/hz,{y:stick?y:0,x:0});
  if(f.vy>peak){peak=f.vy;peakTime=f.t}
  if(f.pitch>high){high=f.pitch;highTime=f.t}
  if(n===hz*4)assert(f.vy>0&&f.vy<1.6);
 }
 assert(Math.abs(peak-4.2)<.25&&Math.abs(peakTime-2.75)<.2);
 assert(Math.abs(highTime-2.75)<.25&&f.vy< -3);
 console.log(hz,stick?'stick':'keys','peak V/S',peak.toFixed(2),'pitch peak after release',(highTime-.75).toFixed(2));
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
