import {initial,step} from './flight.mjs';
export const day=()=>new Date(Date.now()+14400000).toISOString().slice(0,10);
export const keys=['KeyA','KeyD','KeyW','KeyS','ArrowUp','ArrowDown','Space'];
export function verify(jet,windy,log,map=4,windKt=undefined,side=1,entry=0,precip=0){
 if(![0,1,2].includes(precip))return;
 if(!Number.isInteger(map)||map<1||map>(jet===3?8:7)||(windKt!==undefined&&(!Number.isInteger(windKt)||windKt<0||windKt>25)))return;
 if(!Array.isArray(log)||log.length>24000||typeof windy!=='boolean')return;
 if(side!==1&&side!==-1)return;
 if(!Number.isInteger(entry)||entry<0||entry>3)return;
 const f=initial(jet,side,entry);f.windy=windy;f.map=map;f.precip=precip;f.windKt=windKt;
 let mask=-1,input;
 for(const entry of log){
  if(f.end||!Array.isArray(entry)||(entry.length!==5&&entry.length!==7)||!entry.every(Number.isFinite))return;
  const [dt,bits,x,y,gas,wind,rain]=entry;
  if(entry.length===7){
   if(!Number.isInteger(wind)||wind<0||wind>25||![0,1,2].includes(rain))return;
   f.windKt=wind;f.windy=wind>0;f.precip=rain;
  }
  if(dt<=0||dt>1/90||!Number.isInteger(bits)||bits<0||bits>127||Math.abs(x)>1||Math.abs(y)>1||gas<0||gas>100)return;
  if(mask!==bits){mask=bits;input=new Set(keys.filter((_,i)=>bits&(1<<i)))}
  if(!f.ground)f.throttle=gas;
  step(f,input,dt,{x,y});
 }
 if(f.end==='ok')return [f.score,Math.round(f.s),Math.round(f.touch.sink*196.85)]
}
const bad=()=>Response.json({error:'invalid flight'},{status:400});
export async function board(req,db){
 if(req.method!=='POST'||!req.headers.get('content-type')?.startsWith('application/json')||+req.headers.get('content-length')>1800000)return bad();
 const payload=await req.text();
 if(payload.length>1800000)return bad();
 let v;try{v=JSON.parse(payload)}catch{return bad()}
 if((typeof v?.jet!=='boolean'&&v?.jet!==2&&v?.jet!==3)||typeof v.player!=='string'||!/^[a-f0-9]{32}$/.test(v.player))return bad();
 const {player,name,log}=v,jet=+v.jet,d=day();
 const ops=[];
 if(log!==undefined||name!==undefined){
  if(typeof name!=='string'||!/^[-\p{L}\p{N}_ ]{1,16}$/u.test(name)||!name.trim())return bad();
  // The pilot has one daily display name. Renaming cannot create a score
  // or alter the timestamp used to break ties.
  ops.push(db.prepare('UPDATE landings SET name=? WHERE day=? AND player=? AND name<>?').bind(name.trim(),d,player,name.trim()))
 }
 if(log!==undefined){
  const result=verify(v.jet,v.windy,log,v.map,v.windKt,v.side,v.entry,v.precip);
  if(!result)return bad();
  ops.push(db.prepare(`INSERT INTO landings VALUES(?,?,?,?,?,?,?,?)
   ON CONFLICT(day,jet,player) DO UPDATE SET score=excluded.score,dist=excluded.dist,sink=excluded.sink,stamp=excluded.stamp
   WHERE excluded.score>score OR (excluded.score=score AND (excluded.sink<sink OR (excluded.sink=sink AND excluded.dist<dist)))`).bind(d,jet,player,name.trim(),...result,Date.now()));
  ops.push(db.prepare('DELETE FROM landings WHERE day < ?').bind(d))
 }
 ops.push(db.prepare(`WITH ranked AS (SELECT name,score,dist,sink,player=? AS mine,
 row_number() OVER(ORDER BY score DESC,sink,dist,stamp,player) AS pos FROM landings WHERE day=? AND jet=?)
 SELECT * FROM ranked WHERE pos<=50 OR mine ORDER BY pos`).bind(player,d,jet));
 const results=await db.batch(ops);
 return Response.json({day:d,rows:results.at(-1).results},{headers:{'cache-control':'no-store'}})
}
