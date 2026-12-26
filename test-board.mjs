import {DatabaseSync} from 'node:sqlite';
import {readFileSync} from 'node:fs';
import {board,verify} from './board.mjs';
import {initial,step} from './flight.mjs';
import assert from 'node:assert/strict';
const sql=new DatabaseSync(':memory:');sql.exec(readFileSync('drizzle/0000_landings.sql','utf8'));
export const DB={prepare:s=>({bind:(...a)=>()=>({results:sql.prepare(s).all(...a)})}),batch:ops=>ops.map(op=>op())};
const request=async body=>(await board(new Request('https://example.com/api/board',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify(body)}),DB)).json();
function fly(f,log){
 while(!f.end){
  if(f.windKt){
   const x=f.ground?0:Math.max(-1,Math.min(1,-f.x*.05-f.vx*.16-f.roll*2.1));
   log.push([1/90,f.ground?64:0,x,0,f.throttle]);step(f,new Set(f.ground?['Space']:[]),1/90,{x,y:0});continue
  }
  const steer=f.jet===2&&f.t<10&&f.t%4<.85;
  const bits=f.ground?64:steer?(f.side>0?1:2):0;
  log.push([1/90,bits,0,0,f.throttle]);
  step(f,new Set(bits?[bits===64?'Space':bits===1?'KeyA':'KeyD']:[]),1/90)
 }
}
for(const jet of [false,true,2]){
 const f=initial(jet),log=[];
 fly(f,log);
 const result=verify(jet,false,log);
 assert.equal(result[0],f.score);
 const a={jet,player:'a'.repeat(32),name:'Pilot A',windy:false,log},b={...a,player:'b'.repeat(32),name:'Pilot B'};
 assert.equal((await request(a)).rows.length,1);
 assert.equal((await request(b)).rows.length,2);
 assert.equal((await request(a)).rows.length,2);
 assert.equal((await request({...b,log:[]})).error,'invalid flight');
 assert.equal((await request({jet,player:a.player})).rows.filter(x=>x.mine).length,1);
}
for(let map=1;map<=7;map++)for(const jet of [true,false,2]){
 const side=map%2?1:-1;const f={...initial(jet,side),map,windKt:5,windy:true},log=[];
 fly(f,log);
 assert.equal(f.end,'ok');assert.equal(verify(jet,true,log,map,5,side)[0],f.score)
}
sql.exec('DELETE FROM landings');
console.log('Ranked flights, two pilots, duplicates, validation, aircraft separation OK')

for(const jet of [false,true,2])for(const entry of [1,2,3])for(const side of [-1,1]){
 const f=initial(jet,side,entry),log=[];
 while(!f.end&&log.length<9000){let x=f.ground?0:Math.max(-1,Math.min(1,-f.x*.05-f.vx*.16-f.roll*2.1));const lower=jet===2&&!log.length;log.push([1/90,f.ground?64:lower?128:0,x,0,f.throttle]);step(f,new Set(f.ground?['Space']:lower?['KeyG']:[]),1/90,{x,y:0})}
 assert.equal(f.end,'ok');assert.equal(verify(jet,false,log,4,undefined,side,entry)[0],f.score)
}
