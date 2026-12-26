import {DatabaseSync} from 'node:sqlite';
import {readFileSync} from 'node:fs';
import {board,verify} from './board.mjs';
import {initial,step} from './flight.mjs';
import assert from 'node:assert/strict';
const sql=new DatabaseSync(':memory:');sql.exec(readFileSync('drizzle/0000_landings.sql','utf8'));
export const DB={prepare:s=>({bind:(...a)=>()=>({results:sql.prepare(s).all(...a)})}),batch:ops=>ops.map(op=>op())};
const request=async body=>(await board(new Request('https://example.com/api/board',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify(body)}),DB)).json();
for(const jet of [false,true,2]){
 const f=initial(jet),log=[];
 while(!f.end){log.push([1/90,f.ground?64:0,0,0,f.throttle]);step(f,new Set(f.ground?['Space']:[]),1/90)}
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
 const f={...initial(jet),map,windKt:5,windy:true},log=[];
 while(!f.end){log.push([1/90,f.ground?64:0,0,0,f.throttle]);step(f,new Set(f.ground?['Space']:[]),1/90)}
 assert.equal(f.end,'ok');assert.equal(verify(jet,true,log,map,5)[0],f.score)
}
sql.exec('DELETE FROM landings');
console.log('Ranked flights, two pilots, duplicates, validation, aircraft separation OK')
