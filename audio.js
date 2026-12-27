// All buffers come from edited recordings in assets/. No network or system TTS.
import samples from 'recorded-sounds';
import {clamp,cues} from './flight.mjs';
let pass,high,horn,ctx,alarm,master,engine,rolling,playing=false,nextCue,until=0,queue=[],bounced=false,lastGround=false,spoken;
const buffers={},active=new Set();
export function volume(on){
 if(alarm)alarm.gain.value=.48;
 if(master)master.gain.setTargetAtTime(on?.78:0,ctx.currentTime,.025)
}
function init(){
 if(ctx)return;
 ctx=new AudioContext();master=ctx.createGain();master.connect(ctx.destination);alarm=ctx.createGain();alarm.connect(ctx.destination);
 for(const [key,encoded] of Object.entries(samples)){
  const raw=atob(encoded),pcm=Uint8Array.from(raw,c=>c.charCodeAt(0)),data=new Int16Array(pcm.buffer,44);
  let b=ctx.createBuffer(1,data.length,24000),dst=b.getChannelData(0);
  for(let i=0;i<data.length;i++)dst[i]=data[i]/32768;
  buffers[key]=b
 }
}
function play(key,rate=1,gain=1,loop=false){
 const src=ctx.createBufferSource(),level=ctx.createGain();
 src.buffer=buffers[key];src.loop=loop;src.playbackRate.value=rate;level.gain.value=gain;
 src.connect(level).connect(key==='beep'?alarm:master);active.add(src);
 src.onended=()=>{active.delete(src);src.disconnect();level.disconnect()};
 src.start();return {src,level,d:src.buffer.duration/rate}
}
export function stop(){
 pass=high=horn=null;playing=false;queue=[];until=0;bounced=false;lastGround=false;rolling=engine=spoken=null;
 for(const src of active)src.stop();active.clear()
}
export function startSound(jet,on){
 stop();nextCue=cues();
 try{init();ctx.resume().catch(()=>{});master.gain.cancelScheduledValues(ctx.currentTime);master.gain.value=on?.78:0;volume(on);engine=play(jet?'jet':'prop',1,0,true);if(jet){high=play('jetHigh',1,0,true);pass=play('flyby',1,0,true)}playing=true}
 catch(err){console.warn('Audio unavailable',err)}
}
export function impactSound(jet){if(ctx&&buffers.impact)play(jet?'jetImpact':'impact',1,.91)}
export function silence(){if(alarm)alarm.gain.value=0;if(master)master.gain.setTargetAtTime(0,ctx.currentTime,.012)}
export function tick(f){
 const events=f.free?[]:nextCue(f);
 if(!playing)return events;
 const now=ctx.currentTime,rpm=Math.max(f.power/100,f.reverse*.89);
 engine.src.playbackRate.setTargetAtTime(f.jet===3?.91+rpm*.74:.73+rpm*.64,now,.19);
 engine.level.gain.setTargetAtTime(f.jet?.13+.19*rpm:.18+rpm*.49,now,.14);
 if(high){
  const drive=Math.max(.94*f.reverse,clamp((.76*f.power+.24*f.throttle)/100,0,1));
  high.src.playbackRate.setTargetAtTime(f.jet===3?.76+drive*.68:.67+drive*.55,now,.12);
  high.level.gain.setTargetAtTime(.65*drive**1.65,now,.11);
  pass.src.playbackRate.setTargetAtTime(.77+drive*(f.jet===3?.52:.28),now,.22);
  pass.level.gain.setTargetAtTime((f.jet===3?.84:.57)*(.11+drive**1.6),now,.14)
 }
 if(f.stall&&!f.ground&&!f.end){
  if(!horn)horn=play('beep',1,.62,true)
 }else if(horn){horn.src.stop();horn=null}
 if(f.bouncing&&!bounced)play('touch',f.jet?1.18:1.42,.76);
 bounced=!!f.bouncing;
 if(f.ground&&!lastGround&&!f.belly){
  lastGround=true;play('touch',f.jet?1.18:1.42,f.jet?.62:.44);rolling=play('wheels',1,0,true)
 }
 if(rolling){
  const k=clamp(f.v/(f.jet?68:34),0,1);
  rolling.level.gain.setTargetAtTime(.55*Math.sqrt(k),now,.1);rolling.src.playbackRate.setTargetAtTime(.55+.68*k,now,.14)
 }
 for(const code of events){
  if(code==='stall')continue;
  if(code==='retard')queue.unshift(code);
  else if(!f.stall||code===0)queue.push(code)
 }
 if(queue.length>2)queue=queue.filter((c,i)=>typeof c==='string'||i===queue.length-1);
 if(now>=until&&queue.length){
  const cue=queue.shift();
  spoken=play(cue,cue==='retard'?1.16:cue==='stall'?1.06:f.jet?1.26:1.09,.95);
  until=now+spoken.d+.015
 }
 return events
}
