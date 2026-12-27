import {Quaternion,Vector3,Euler} from 'three';
import {initial,clamp} from './flight.mjs';
const turn=new Quaternion(),angles=new Euler(),forward=new Vector3(),up=new Vector3();
export function freeFlight(weather){
 return {...initial(3),...weather,free:true,map:8,h:640,x:0,s:-3100,v:174,vy:0,throttle:86,power:86,
  orientation:new Quaternion(),heading:90,chaseYaw:0,sweep:0,gear:0};
}
export function chaseCamera(camera,position,f,distance){
 // Rotate the camera boom around world up so rolling only rotates the aircraft.
 const az=f.sweep+(f.look?.az??0);
 const elevation=clamp(f.pitch*Math.cos(az)-(f.look?.el??0),-1.39,1.39);
 camera.rotation.set(elevation,f.chaseYaw+az,0,'YXZ');
 camera.position.set(0,5.1,distance*1.25).multiplyScalar(f.look?.zoom??1).applyQuaternion(camera.quaternion).add(position);
 camera.rotateX(-.068);
}
export function flyFree(f,keys,dt,stick,terrain){
 f.t+=dt;
 const axis=(a,b)=>+keys.has(a)-keys.has(b);
 const smooth=(a,b,k)=>a+(b-a)*(1-Math.exp(-dt*k));
 f.throttle=clamp(f.throttle+axis('ArrowUp','ArrowDown')*48*dt,0,100);
 f.power=smooth(f.power,f.throttle,2.8);
 f.ail=smooth(f.ail,clamp(stick.x+axis('KeyD','KeyA'),-1,1),9.8);
 f.elev=smooth(f.elev,clamp(stick.y+axis('KeyW','KeyS'),-1,1),7.6);
 f.wind=f.windKt||0;
 const q=f.orientation;

 // Body-relative controls keep pitch continuous through a vertical climb and inversion.
 const roll=-f.ail*3.24,pitch=f.elev*1.09;
 q.multiply(turn.setFromEuler(angles.set(pitch*dt,0,roll*dt,'YXZ')));
 q.premultiply(turn.setFromAxisAngle(up.set(0,1,0),-Math.sin(f.roll)*.34*Math.cos(f.pitch)*dt)).normalize();
 forward.set(0,0,-1).applyQuaternion(q);
 angles.setFromQuaternion(q,'YXZ');
 // Track course independently of bank. Ease through the heading reversal at loop apexes.
 const delta=angles.y-f.chaseYaw;
 const weight=Math.min(1,Math.hypot(forward.x,forward.z)*5);
 f.chaseYaw+=clamp(Math.atan2(Math.sin(delta),Math.cos(delta)),-4*dt,4*dt)*weight;
 f.roll=-angles.z;f.pitch=angles.x;
 f.heading=(450-angles.y*180/Math.PI)%360;
 f.v=smooth(f.v,55+1.48*f.power-23*forward.y, .52);
 f.vy=forward.y*f.v;f.vx=forward.x*f.v+f.wind*.32;
 f.x+=dt*f.vx;f.s-=dt*forward.z*f.v;f.h+=dt*f.vy;
 f.gear=smooth(f.gear,f.h<100&&f.v<105?1:0,3);
 const radius=Math.hypot(f.x,f.s);
 f.homeAngle=Math.atan2(-f.x,520-f.s)*180/Math.PI+90-f.heading;
 f.homeAngle=((f.homeAngle%360)+540)%360-180;
 f.range=Math.hypot(f.x,520-f.s);
 if(radius>7900||f.h>3700)f.reset='limit';
 if(f.h<=terrain(f.x,-f.s)+.5){
  f.reset=Math.abs(f.x)<17&&f.s>=0&&f.s<=1200&&f.gear>.9&&f.v<95&&Math.abs(f.roll)<.18&&f.vy> -5&&Math.abs(forward.z)>.985?'landed':'hit'
 }
}
