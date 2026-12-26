import {step,initial,cues,levels} from './flight.mjs';
import assert from 'node:assert/strict';
function run(label,pilot,expected){
 let f=initial();
 for(let n=0;n<15000&&!f.end;n++)step(f,new Set(pilot(f)),1/90);
 console.log(label,f.end,f.score,f.touch,Math.round(f.s),f.t.toFixed(1));
 assert(f.end?.includes(expected));
}
run('ease into landing',f=>[f.h<4?'KeyW':'',f.t<.7?'KeyA':'',f.ground?'Space':''],'ok');
run('no control',()=>[],'ok');
run('low',()=>['KeyS'],'short');
run('gear collapse',f=>f.s>0?['KeyS']:[],'gear');
run('off course',()=>['KeyD'],'course');
run('too high',()=>['ArrowUp'],'overrun');
run('runway excursion',f=>f.ground?['KeyD']:[],'excursion');
run('outside',f=>f.t<3?['KeyD']:[],'outside');
const g=initial(),k=new Set();
for(let n=0;n<90;n++) step(g,k,1/90,{x:-.5,y:.6});
assert(g.roll<0 && g.vx<0 && g.pitch>0 && g.vy>-1.78);
const terminal=initial();
for(let n=0;n<7000 && !terminal.end;n++)step(terminal,new Set(terminal.ground?['Space']:[]),1/90);
assert.equal(terminal.end,'ok');
assert(terminal.s<260);
console.log('Analog stick and braking tests passed');

function approach(jet, pilot) {
 const f=initial(jet),poll=cues(),events=[];
 for(let n=0;n<12000&&!f.end;n++){
  step(f,new Set(f.ground?['Space']:pilot(f)),1/90);
  events.push(...poll(f));
 }
 return {f,events}
}
assert.deepEqual(levels,[100,90,80,70,60,50,40,30,20,10,5,0]);
for(const jet of [false,true]){
 const {f,events}=approach(jet,()=>[]);
 assert.equal(f.end,'ok');
 assert.equal(f.v,0);
 assert.deepEqual(events.filter(Number.isFinite),levels);
 assert.deepEqual(events.filter(x=>typeof x==='string'),jet?['retard']:[]);
 const slow=approach(jet,()=>['ArrowDown']);
 assert(slow.events.includes('stall'));
 assert(!slow.events.includes('retard'));
 const a=initial(jet),keys=new Set(['KeyD','KeyW','ArrowUp']);
 step(a,keys,1/90);
 assert(a.ail>0&&a.ail<.1&&a.elev>0&&a.elev<.1&&a.power<a.throttle);
 assert(Math.abs(a.roll)<.001&&Math.abs(a.pitch)<.002);
 console.log(jet?'A320':'C172','braking, countdown, stall and damping passed');
}
const flare=approach(true,f=>f.h<6?['KeyW','ArrowDown']:[]);
assert.equal(flare.f.end,'ok');
assert(flare.f.touch.sink<1.5);
assert(flare.f.s<2400);
assert(flare.events.indexOf(20)<flare.events.indexOf('retard'));
assert(flare.events.indexOf('retard')<flare.events.indexOf(10));
const idle=cues();
assert(!idle({...initial(true),h:5,throttle:0}).includes('retard'));
console.log('A320 flare, thrust reduction and warning timing passed');
for(const jet of [false,true]){
 const f=initial(jet),s=new Set(['KeyS']);
 for(let i=0;i<30;i++)step(f,s,1/90);
 assert(f.elev<0&&f.throttle===45);
 for(let i=0;i<150;i++)step(f,s,1/90);
 assert.equal(f.throttle,45);
 const down=new Set(["ArrowDown"]);
 const a=initial(jet);
 for(let i=0;i<6000&&!a.end;i++)step(a,a.ground?down:new Set(),1/90);
 assert.equal(a.end,'ok');assert(a.s<(jet?900:300));
 const b=initial(jet);
 step(b,new Set(['ArrowUp']),1/60);
 assert(b.throttle>45&&b.elev===0);
 step(b,new Set(['ArrowDown']),1/60);
 assert.equal(b.throttle,45);
 const c=initial(jet);c.windy=true;
 for(let i=0;i<6000&&!c.end;i++)step(c,c.ground?down:new Set(),1/90,{x:c.ground?0:Math.max(-1,Math.min(1,-c.x*.05-c.vx*.16-c.roll*2.1)),y:0});
 assert.equal(c.end,'ok');
}
console.log('Pitch only S, down arrow, braking and arrow throttle passed');
const again=cues(), levelAt=h=>again({...initial(),h:h/3.28084});
levelAt(28);again({...initial(),vy:2,h:24});
assert.deepEqual(levelAt(48),[70,60,50]);
for(const jet of [true,false]){
 const ground={...initial(jet),ground:true,h:0,throttle:0,s:150,v:24,t:22};
 const s={...ground},arrow={...ground};
 step(ground,new Set(),.1);
 step(s,new Set(['KeyS']),.1);
 step(arrow,new Set(['ArrowDown']),.1);
 assert.equal(s.v,ground.v);assert(arrow.v<s.v);
}
console.log('Repeat descent and separate brake passed');
for(const jet of [true,false]){
 const a={...initial(jet),h:.001,roll:.34,s:60};
 step(a,new Set(),1/90);
 assert.equal(a.end,'wing');
}
console.log('Wing strikes passed');
for(const jet of [false,true]){
 const a={...initial(jet),h:.001,vy:-.45,x:1,s:80};
 step(a,new Set(),1/90);
 assert(a.butter&&a.touch.g>1);
 const coast={...a};
 for(let i=0;i<180;i++){
  step(a,new Set(['Space']),1/90);
  step(coast,new Set(),1/90);
 }
 assert.equal(a.reverse>.8,jet);assert.equal(a.spoiler>.8,jet);
 assert(a.v<coast.v&&a.brakeStart===a.touch.s&&coast.reverse===0);
 for(let i=0;i<2000&&!a.end;i++)step(a,new Set(['ArrowDown']),1/90);
 assert.equal(a.end,'ok');assert(a.reverse<.01);
 const firm={...initial(jet),h:.001,vy:-1.8,s:140};step(firm,new Set(),1/90);
 assert.equal(firm.butter,false);
}
console.log('Touchdown, load, braking and reverse passed')

for(const jet of [true,false]){
 for(const hz of [60,90,120]){
  const f=initial(jet),mirror=initial(jet),none=new Set(),right=new Set(['KeyD']),left=new Set(['KeyA']);
  function steer(dir,seconds){
   for(let i=0;i<Math.round(hz*seconds);i++){
    step(f,dir===1?right:dir===-1?left:none,1/hz);
    step(mirror,none,1/hz,{x:-dir,y:0});
    assert(Math.abs(f.roll+mirror.roll)<1e-6);
   }
  }
  steer(1,.2);assert(f.roll>0&&f.roll<.032);
  steer(1,1.8);const bank=f.roll;
  assert(bank>.61&&bank<.91);
  steer(-1,.2);assert(f.roll>bank&&f.rollRate>0);
  steer(-1,.4);assert(f.rollRate<0&&f.vx>0);
  steer(-1,2);assert(f.roll<0);
  steer(0,3);assert(Math.abs(f.roll)<.025);
 }
}
console.log('Bank inertia, reversal, stick symmetry and leveling passed')

for(const jet of [false,true,2]){
 for(const [vy,expected] of [[-1,'normal'],[-3.6,'hard'],[-5.5,'gear']]){
  const f={...initial(jet),h:.001,x:0,vy,s:100};
  step(f,new Set(),1/90);
  if(f.skid)while(!f.end)step(f,new Set(),1/90);
  assert.equal(f.end||(f.hard?'hard':'normal'),expected);
  if(expected!=='gear'){
   while(!f.end)step(f,new Set(['Space']),1/90);
   assert.equal(f.end,'ok')
  }
 }
}
for(const side of [-1,1]){
 const f=initial(2,side);
 while(!f.end)step(f,new Set(),1/90);
 assert.equal(f.end,'wing');assert.equal(f.strike.side,side);
}
console.log('Normal, hard, collapsed gear and both offset approaches passed');

for(const jet of [false,true,2]){
 for(const h of [5,60])for(const mouse of [false,true]){
  const f={...initial(jet),h,vy:2,throttle:100,power:100};
  for(let n=0;n<90;n++)step(f,new Set(mouse?[]:['KeyS']),1/90,{x:0,y:mouse?-1:0});
  assert(f.vy< -1 && f.pitch<0 && f.power===100)
 }
}
for(const [sink,result] of [[2,'normal'],[2.5,'hard'],[4,'gear']]){
 const f={...initial(2),s:30,x:0,h:.001,vy:-sink};
 step(f,new Set(),1/90);if(f.skid)while(!f.end)step(f,new Set(),1/90);
 assert.equal(f.end||(f.hard?'hard':'normal'),result)
}
console.log('Full thrust descent and hard mode limits passed')

const treeRun=initial();
while(!treeRun.end)step(treeRun,new Set(treeRun.t<3.2?['KeyD']:[]),1/90);
assert.equal(treeRun.end,'wing');assert(treeRun.strike.tree);
for(const j of [false,true,2]){
 const f={...initial(j),h:.001,vy:-1,pitch:.08,x:0,s:100};
 step(f,new Set(),1/90);
 const pitch=f.pitch;
 assert(f.ground);
 for(let i=0;i<30;i++)step(f,new Set(['Space']),1/90);
 assert.equal(f.pitch,pitch);
 for(let i=0;i<90;i++)step(f,new Set(['Space']),1/90);
 assert(f.pitch>0&&f.pitch<pitch);
 for(let i=0;i<120;i++)step(f,new Set(['Space']),1/90);
 assert.equal(f.pitch,0)
}
console.log('Tree and equipment strikes and delayed nose wheel contact OK')

for(const jet of [false,true,2]){
 const f={...initial(jet),x:0};while(!f.end&&f.t<90)step(f,new Set(f.h<(jet===2?4:jet?6:5)?['KeyW']:[]),1/90);
 assert.equal(f.end,'tail');assert(f.touch.angle>=11.5);
 const g={...initial(jet),x:0,s:100,h:.001,vy:-6};step(g,new Set(),1/90);assert(g.skid&&!g.end);while(!g.end&&g.t<10){const s=g.s,v=g.v;step(g,new Set(),1/90);assert(g.s>=s&&g.v<=v)}assert.equal(g.end,'gear');assert(g.s>120&&g.v===0)
}

for(const jet of [false,true,2]){
 const limit=jet===2?74:jet?83:43;
 function land(v,sink=1){
  const f={...initial(jet),x:0,s:100,h:.001,vy:-sink,v,pitch:.139};
  step(f,new Set(),1/90);return f
 }
 const fast=land(limit*1.08);
 assert(fast.skid&&fast.gearSpeed);
 const sink=jet===2?3:jet?3.7:3.1;
 assert(!land(limit*.85,sink).skid);
 assert(land(limit*1.025,sink).skid);
 for(const input of ['neutral','KeyS','KeyW','touch']){
  const f=land(limit*.85);
  for(let n=0;n<300&&!f.end;n++)step(f,new Set([input]),1/90,{x:0,y:input==='touch'?1:0});
  if(input==='KeyW'||input==='touch'){
   assert.equal(f.end,'tail');assert(f.tailAngle>=11.5&&f.touch.angle<10);
  }else assert(!f.end&&f.pitch===0)
 }
}
console.log('Main gear speed, sink rate, delayed tail strike and recovery passed')
