import assert from 'node:assert/strict';
import {initial,step} from './flight.mjs';
import {verify} from './board.mjs';
const advance=(f,...keys)=>step(f,new Set(keys),1/90);
for(const jet of [false,true,2]){
 const hit=(opts={})=>{
  const f={...initial(jet),h:.001,s:40,x:0,vy:-1,...opts};
  advance(f);return f
 };
 let a=hit(),b=hit({precip:1});
 for(let i=0;i<120;i++){advance(a,'Space');advance(b,'Space')}
 assert(b.wet>0&&b.s>a.s&&b.v>a.v);
 const bounce=hit({vy:jet===2?-3.55:jet?-4.45:-3.75,roll:.1});
 assert(bounce.bouncing&&bounce.flat===1);
 for(let n=0;n<12;n++)advance(bounce);
 assert(bounce.h>.09);
 for(let n=0;n<90;n++)advance(bounce);
 assert(bounce.ground&&bounce.landedAt>bounce.touch.t);
 for(const side of [-1,1]){
  const broken=hit({roll:side*.11,vy:-6});assert.equal(broken.brokenSide,side);
  const w={...initial(jet,side),x:0,windKt:13};
  for(let n=0;n<200;n++)advance(w);
  assert(w.x*side>2);
 }
 const f={...initial(jet,1,1),windKt:4,map:4,precip:1},log=[];
 for(let n=0;!f.end&&n<8000;n++){
  const bits=f.ground?64:0;
  const x=Math.max(-1,Math.min(1,-f.x*.05-f.vx*.16-f.roll*2.1));
  log.push([1/90,bits,x,0,f.throttle]);
  step(f,new Set(bits?['Space']:[]),1/90,{x,y:0});

 }
 assert.equal(f.end,'ok');assert.equal(verify(jet,true,log,4,4,1,1,1)[0],f.score)
}
for(const j of [false,true,2]){
 const f=initial(j,1,1),normal={...f};
 for(let n=0;n<280;n++){advance(f,'KeyG','KeyT');advance(normal)}
 assert.deepEqual(f,normal);assert.equal(f.gear,1)
}
console.log('Bounce, rain, wind, fixed gear and ranked approaches passed')