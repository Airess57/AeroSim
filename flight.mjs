import {wingHit} from './collision.mjs';
// SI coordinates. s increases down the centerline from the threshold.
export const clamp=(x,a,b)=>Math.max(a,Math.min(x,b));
export const goal=jet=>jet===3?575:jet===2?400:jet?453:205;
export const initial=(jet=false,side=1,entry=0)=>({jet,side,entry,gear:1,
 x:entry?side*((jet===3?23:jet===2?27:jet?19:11)+entry*2):jet===2?32*side:4,s:jet===3?-1320:jet===2?-1080:jet?-1240:-820,h:jet===3?78:jet===2?64:jet?74:49,vy:jet===3?-3.94:jet===2?-3.26:jet?-3.71:-1.78,vx:entry?side*(jet?1.8:1.15)*entry:0,v:jet===3?75:jet===2?62.25:jet?71:34,roll:entry?side*.022*entry:0,rollRate:0,dive:0,pitchDrive:0,pitchHold:0,pitch:0,throttle:45,ground:false,t:0,ail:0,elev:0,rudder:0,power:45,stall:false,reverse:0,brakeStart:null,spoiler:0,wind:0,windy:false});
const damp=(x,y,k,dt)=>x+(y-x)*(1-Math.exp(-dt*k));
const smooth=x=>{x=clamp(x,0,1);return x*x*(3-2*x)};
export function step(f,keys,dt,stick={x:0,y:0}){
 if(f.end)return;
 if(f.skid){
  const t=f.touch;
  f.t+=dt;
  const p=clamp((f.t-t.t)/f.skid,0,1);
  f.v=t.v*(1-p)**1.45;
  f.s=t.s+t.v*f.skid*(1-(1-p)**2.45)/2.45;
  f.x=t.x+t.drift*(1-(1-p)**2);
  f.pitch=t.pitch*(1-smooth(p*3));
  f.roll=t.bank*(1-p);
  f.power*=Math.exp(-dt*3);
  if(p===1)f.end='gear';
  return
 }
 const j=f.jet;
 const axis=(a,b)=>Number(keys.has(a))-Number(keys.has(b));
 const side=clamp(stick.x+axis('KeyD','KeyA'),-1,1), up=clamp(stick.y+axis('KeyW','KeyS'),-1,1);
 const rate=j===3?5.8:j===2?2.25:j?1.95:2.9;
 f.t+=dt;
 f.ail=damp(f.ail,f.ground?0:side,rate*2.7,dt);
 f.elev=damp(f.elev,f.ground?0:up,rate*2.1,dt);
 f.wind=f.windKt!==undefined?f.windKt:f.windy?8.3+Math.sin(f.t*1.24)*.82+.42*Math.cos(f.t*2.7):0;
 const cross=f.wind*(f.side||1)*(.22+.055*Math.sin(f.t*1.3)+.025*Math.sin(3*f.t));
 f.cross=cross;
 const thrust=axis('ArrowUp','ArrowDown');
 if(!f.ground)f.throttle=clamp(f.throttle+thrust*dt*36,0,100);
 f.power=damp(f.power,f.throttle,j?1.16:2.3,dt);
 f.rudder=damp(f.rudder,side,3.5,dt);
 if(f.bouncing){
  f.vy-=dt*(8.4-up*2.2);f.h+=dt*f.vy;
  f.pitch=damp(f.pitch,.045+.09*up,2,dt);
  f.roll=damp(f.roll,.12*side,3,dt);
  if(f.h<=0){f.bouncing=false;f.landedAt=f.t;f.h=f.vy=0;f.ground=true}
 }else if(!f.ground){
  // Command roll rate. Let angular momentum decay before changing direction.
  const maxRate=j===3?1.12:j===2?.48:j?.44:.51, limit=j?1.14:.92;
  const command=f.ail*(.72+.28*f.ail*f.ail);
  const level=clamp(-f.roll*(j?.88:1.14),-maxRate*.8,maxRate*.8);
  const restoring=(1-smooth(Math.abs(f.ail)/.32))*(1-.72*Math.abs(side));
  // Short inputs pick up sooner, with progressively less gain at larger banks.
  const pickup=(j?.19:.66)*(1-smooth(Math.abs(f.roll)/.64));
  const reversing=smooth(-f.ail*f.roll/.18);
  const desired=command*(maxRate+(j?.065:.025)*reversing+pickup-(j?.08:.22)*smooth(Math.abs(f.roll)/.58))+level*restoring;
  const room=limit-Math.sign(desired)*f.roll;
  f.rollRate=damp(f.rollRate,desired*smooth(room/(j?.19:.29)),j===3?7.6:j?3.35:4.15,dt);
  f.roll=clamp(f.roll+f.rollRate*dt,-limit,limit);
  // Lateral travel builds after the bank, including during a reversal.
  f.vx=damp(f.vx,Math.sin(f.roll)*(j?15:11)+cross,j?.87:1.13,dt);
  const extra=(f.power-45)/55, flare=smooth(((j?9:5.8)-f.h)/(j?3:1.6));
  f.v=damp(f.v,(j===3?75:j===2?62.25:j?71:34)+extra*(j?25:13)-f.elev*(j?4:2.6),j?.26:.42,dt);
  const minimum=(j===3?60:j===2?49:j?56:25.7)+Math.abs(f.roll)*4;
  f.stall=f.v<minimum+(f.stall?1.4:0);
  if(f.stall)f.roll+=Math.sin(f.t*7)*.045*dt;
  const sink=Math.max(0,minimum-f.v)*.75;
  // At high thrust, pushing over redirects energy into speed instead of climb.
  const push=clamp(-f.elev,0,1),unload=1-.88*smooth(push);
  const climbPower=extra>0?extra*unload:extra;
  // Sustained full back pressure in the flare raises the tail-strike risk.
  f.pull=f.h<6.2&&up>.92?(f.pull||0)+dt:0;
  const overpull=.124*smooth((f.pull-(j?3.7:6.05))/1.08);
  // Signed elevator demand: opposite input drains the existing pitch momentum
  // continuously, without jumping from a held climb into full nose-down.
  const responseRate=j===3?3.25:j===2?.79:j?.78:.86;
  // Short corrections stay gentle. Sustained forward pressure cancels
  // residual lift and progressively steepens the flight path.
  f.dive=clamp(f.dive+dt*(up<-.12?-up:-2.5),0,4);
  const dive=push*smooth(j===3?(f.dive-.52)/2.65:(f.dive-.8)/3.1);
  const reversingPitch=up<0&&f.pitchDrive>0;
  f.pitchDrive=damp(f.pitchDrive,up,reversingPitch&&j!==3?responseRate*(.74+.85*dive):responseRate,dt);
  f.pitchHold=damp(f.pitchHold,f.pitchDrive,responseRate+.65*dive,dt);
  const response=1.49*Math.tanh(Math.max(0,f.pitchHold)*4.05);
  const down=Math.tanh(Math.min(0,f.pitchHold)*1.7)-.55*Math.max(0,-f.elev)*Math.max(smooth((f.power-55)/45),flare*smooth(-f.pitchHold/.27));
  const pulled=Math.max(0,f.elev);
  const nearLift=pulled+(1-pulled)*response*(j?2.95:1.72);
  const nose=(response*.65+.84*Math.max(0,f.pitchHold))*(1-flare)+flare*(pulled+(1-pulled)*response*.86)+down*.86;
  // Limit nose-down motion through a reversal, including a held S in the flare.
  f.noseCommand=damp(f.noseCommand??0,nose,j===3?5:2.38,dt);
  const filtered=nose+(f.noseCommand-nose)*smooth((Math.max(nose,f.noseCommand)-.86)/.36)*(1-flare);
  const before=f.pitch;
  f.pitch=damp(f.pitch,overpull+(j?.025:0)+filtered*(j?.088:.119)-dive*(j?.29:.225)+climbPower*.037+flare*(j?.025:.042)*unload-Math.min(.09,sink*.017),rate,dt);
  f.pitch=Math.max(f.pitch,before-((j===3?.245:j?.095:.12)+dive*.16)*dt);
  const lift=(1-flare)*response*(j?7.18:4.1)+flare*nearLift*(j?1.1:1.24)+down*(j?4.6:3.28);
  const bankSink=(j?11:3.5)*Math.max(0,.985-Math.cos(f.roll));
  const target=(j===3?-3.94+1.95*flare:j===2?-3.26+1.55*flare:j?-3.71+1.7*flare:-1.78)+climbPower*(j?5.8:3.05)*(1-(extra<0?.91:0)*flare)+lift-dive*(j?18:10)-sink-bankSink-Math.abs(f.roll)*.65;
  f.vy=damp(f.vy,target,j===3?3.35:j?2.05:2.4,dt);
  f.h+=f.vy*dt;
 }else{
  const brake=keys.has('Space')||(keys.has('ArrowDown')&&f.throttle<=1);
  if(brake&&f.brakeStart==null)f.brakeStart=f.s;
  f.reverse=damp(f.reverse,j!==3&&j&&brake&&f.v>30.86?1:0,brake&&f.v>30.86?1.65:4,dt);
  const water=f.precip===1?smooth((f.v-(j?24:13))/(j?29:16)):0;
  f.wet=water;
  const drag=(f.flat?.94:0)+(j?.5:.59)+f.v*f.v*(j?.00032+.00012*f.spoiler:.00072);
  const braking=brake?(1-.64*water)*(j?4.8+.7*f.spoiler:4.1):0;
  f.v=Math.max(0,f.v-dt*(drag+braking+1.85*f.reverse));
  f.vx=damp(f.vx,(f.rudder*(1-.58*water)+(f.flat||0)*.38+cross*(.045+.24*water))*Math.min(3,f.v*.17),4.4-2*water,dt);
  f.rollRate=0;
  if(f.touch){
   const elapsed=f.t-(f.landedAt??f.touch.t);
   // Elevator authority fades as the mains slow down and the nose settles.
   const authority=smooth((f.v/f.touch.v-.63)/.28);
   const back=brake?0:smooth((up-.35)/.65)*authority;
   if(!f.noseDown&&back>0){
    f.pitch+=dt*back*(j?.082:.106);
    if(f.pitch*180/Math.PI>=11.5){
     f.tailAngle=f.pitch*180/Math.PI;f.end='tail';f.butter=false;return
    }
   }
   const settle=smooth((elapsed-(j?.63:.38))/(j?1.94:1.32));
   const lower=(1-back)*Math.max(settle,clamp(-up,0,1));
   f.pitch=Math.max(0,f.pitch-lower*dt*(j?.171:.24));
   if(f.pitch===0&&elapsed>.12)f.noseDown=true
  }f.roll=damp(f.roll,0,4,dt);
  f.spoiler=damp(f.spoiler,j&&f.v>10?1:0,2.8,dt);
 }
 f.s+=dt*(f.v-(f.ground?0:f.wind*.30));f.x+=dt*f.vx;
 if(f.s>(j===true?2400:1200)*(f.map===2?.75:1)){f.end='overrun';return}
 const hit=wingHit(f);
 if(hit){f.strike=hit;f.end='wing';return}
 if(Math.abs(f.x)>52){f.end='course';return}
 if(!f.ground&&!f.bouncing&&f.h<=0){
  f.h=0;
  f.touch={angle:f.pitch*180/Math.PI,bank:f.roll,drift:clamp(f.vx*.6,-2,2),pitch:Math.max(0,f.pitch),x:f.x,v:f.v,g:1-f.vy/(9.81*(j?.32:.24)),sink:-f.vy,offset:Math.abs(f.x),s:f.s,t:f.t};
  // Game limits in m/s. Excess forward speed reduces the remaining impact margin.
  const fastLimit=j===3?88:j===2?74:j?83:43;
  const overspeed=smooth((f.v-fastLimit*.94)/(fastLimit*.13));
  const gearLimit=(j===3?4.35:j===2?3.85:j?4.8:4)*(1-.36*overspeed);
  if(Math.abs(f.roll)>(j?.205:.30))f.end='wing';
  else if(f.s<0) f.end='short';
  else if(Math.abs(f.x)>17) f.end='outside';
  else if(f.touch.angle>=11.5)f.end='tail';
  else if(f.touch.sink>=gearLimit||f.v>=fastLimit*1.055){
   f.brokenSide=Math.abs(f.roll)>.06?Math.sign(f.roll):0;
   f.gearSpeed=f.v>=fastLimit;
   f.skid=clamp(f.v/19,1.9,3.55);
   f.ground=true;f.vy=0;f.throttle=0;f.vx=0;f.stall=false;
   return
  }
  else if(f.v>fastLimit) f.end='fast';
  else {f.pitch=f.touch.pitch;f.hard=f.touch.sink>=(j===3?2.55:j===2?2.3:j?3.15:2.65);f.butter=-f.vy*196.85<=150&&Math.abs(f.x)<=5&&!f.stall;f.ground=true;f.throttle=0;f.vy=0;f.stall=false;
   if(f.hard){
    if(f.touch.sink>=gearLimit*.86||Math.abs(f.roll)>.08)f.flat=Math.sign(f.roll||f.x||1);
    f.bouncing=true;f.ground=false;f.vy=f.touch.sink*.66;f.h=.002
   }
  }
 }
 if(f.ground){
  if(Math.abs(f.x)>17)f.end='excursion';
  else if(f.v===0){
   const {offset,sink}=f.touch;
   f.score=Math.max(0,Math.round(100-(Math.max(0,f.s-(goal(j)))*(j?.04:.068)+offset*1.7+Math.max(0,sink-.6)*(j===3?18:j===2?17:13))));
   f.end='ok';
  }
 }
}
export const levels=[100,90,80,70,60,50,40,30,20,10,5,0];
export function cues(){
 let next=0,lastStall=-10,retard=false;
 return f=>{
  const events=[];
  if(f.vy>0){
   while(next>0&&f.h*3.28084>levels[next-1]+4)next--;
   if(f.h>9)retard=false;
   if(f.stall&&f.t-lastStall>=1.9){events.push('stall');lastStall=f.t}
   return events
  }
  while(next<levels.length&&f.h*3.28084<=levels[next])events.push(levels[next++]);
  if(!f.ground&&!f.end&&f.stall&&f.t-lastStall>=1.9){events.push('stall');lastStall=f.t}
  if(!retard&&f.jet!==3&&f.jet&&!f.ground&&!f.end&&!f.stall&&f.h<5.8&&f.vy<0&&f.throttle>5){events.push('retard');retard=true}
  return events
 }
}




