import assert from 'node:assert/strict';
import {PerspectiveCamera,Vector3} from 'three';
import {initial,step} from './flight.mjs';
import {freeFlight,flyFree,chaseCamera} from './solo.mjs';
const level=()=>0;
const run=(f,k,n,x=0,y=0)=>{
 for(let i=0;i<n;i++)flyFree(f,new Set([k]),1/90,{x,y},level);
 assert(Math.abs(f.orientation.length()-1)<1e-6)
};
for(let key of ['KeyA','KeyD','KeyW','KeyS']){
 const f=freeFlight({});
 const half=key==='KeyW'||key==='KeyS'?259:87;
 run(f,key,half);
 assert(Math.abs(f.roll)>2.65);
 run(f,key,half);run(f,'',70);
 assert(!f.reset&&Math.abs(f.roll)<.15&&Math.abs(f.pitch)<.15)
}
const cam=new PerspectiveCamera(),origin=new Vector3();
for(const key of ['KeyA','KeyD','KeyW','KeyS']){
 const jet=freeFlight({});
 for(let i=0;i<550;i++){
  run(jet,key,1);
  chaseCamera(cam,origin,jet,24);
  assert(Math.abs(new Vector3(1,0,0).applyQuaternion(cam.quaternion).y)<1e-8);
  if(i===86 && ['KeyA','KeyD'].includes(key)){
   assert(Math.abs(cam.position.y-5.1)<1e-6);
   assert(new Vector3(0,1,0).applyQuaternion(jet.orientation).y<-.9);
  }
 }
}
const f=freeFlight({});run(f,'',65,1);assert(f.roll>1.6);
f.x=8100;run(f,'',1);assert.equal(f.reset,'limit');
const a=freeFlight({});run(a,'KeyS',260);run(a,'',1);assert(!a.reset);
const b=freeFlight({});b.h=3;run(b,'KeyS',30);assert.equal(b.reset,'hit');
const jet=freeFlight({});
chaseCamera(cam,origin,jet,24);
const start=cam.position.clone();
jet.look={az:Math.PI/2,el:0,zoom:.5};
chaseCamera(cam,origin,jet,24);
assert(Math.abs(cam.position.z)<1e-6&&Math.abs(cam.position.length()-start.length()*.5)<1e-6);
jet.look={az:2*Math.PI,el:0,zoom:1};
chaseCamera(cam,origin,jet,24);
assert(cam.position.distanceTo(start)<1e-6);
for(const hz of [60,90,120]){
 for(const key of ['KeyW','KeyS','KeyA']){
  const landing=initial(3);
  for(let i=0;i<hz;i++)step(landing,new Set([key]),1/hz,{x:0,y:0});
  assert(key==='KeyW'?landing.pitch>.12:key==='KeyS'?landing.pitch<-.04:landing.roll<-.8);
 }
}
console.log('Free flight rolls, loops, stick, limits and terrain passed');
