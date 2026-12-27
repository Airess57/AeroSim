import assert from 'node:assert/strict';
import {freeFlight,flyFree} from './solo.mjs';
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
const f=freeFlight({});run(f,'',65,1);assert(f.roll>1.6);
f.x=8100;run(f,'',1);assert.equal(f.reset,'limit');
const a=freeFlight({});run(a,'KeyS',260);run(a,'',1);assert(!a.reset);
const b=freeFlight({});b.h=3;run(b,'KeyS',30);assert.equal(b.reset,'hit');
console.log('Free flight rolls, loops, stick, limits and terrain passed');
