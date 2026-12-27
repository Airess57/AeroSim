import * as T from 'three';
import {clamp} from './flight.mjs';

// Runway lights share one draw call. Preserve small points of light at a distance.
export function lights(scene,plane,jet,gulf,fighter){
 const points=[],colors=[],sizes=[],kinds=[],papi=[];
 function add(x,y,z,color,size,kind=0){
  points.push(x,y,z);colors.push(...new T.Color(color).toArray());sizes.push(size);kinds.push(kind);
 }
 for(let side of [-1,1]){
  for(let s=0;s<1200;s+=30)add(side*18.8,.65,-s,s<900?0xfff4db:0xffbf25,1);
  for(let j=0;j<8;j++){
   add(side*(2+j*2.25),.56,0,0x14ff77,1.45);
   add(side*(2+j*2.25),.36,-1199,0xff3522,1.3)
  }
  for(let z=30;z<=120;z+=30)for(let i=0;i<3;i++)add(side*(11+i*1.5),.64,z,0xff2513,1.2);
  for(let z=150;z<=300;z+=150)for(let i=0;i<8;i++)add(side*(4+i*1.6),.68,z,0xfff7ce,1.14);
 }
 for(let z=30;z<=600;z+=30){
  for(let j=-2;j<=2;j++)add(j*1.35,.72,z,0xfff7ce,1.12);
  if(z>=300)add(0,1,z,0xffffff,2.75,z)
 }
 for(let i=0;i<4;i++){papi.push(sizes.length);add(-28-i*4,1.36,-125,0xff2409,1.6)}
 for(let s=12;s<1200;s+=20)add(0,.055,-s,s<900?0xfafaff:0xff3222,.7);
 for(const side of [-1,1])add(side*39+5,8.49,side>0?-242:-752,0xff3724,.78,-1);
 const airfieldStart=sizes.length;
 for(const side of [-1,1])for(const d of side<0?[8,313,593,883,1192]:[65,530,1115]){
  for(let x=23;x<64;x+=8)add(side*x,.095,-d,0x21ed9b,.52);
  add(side*33,1.75,-d+(d<40?-13:13),0xffc542,.53)
 }
 for(let z=0;z<=1200;z+=24)for(const x of [-119,-103])add(x,.34,-z,0x467fff,.77);
 for(const z of [-8,-313,-593,-883,-1192])for(let x=-94;x<-20;x+=12)for(const s of [-1,1])add(x,.29,z+s*8,0x478aff,.74);
 for(let i=0;i<3;i++)add(30,3,-383.2-i*13,0x448aff,1.2,-1);
 for(let s=20;s<1150;s+=38)add(72,.5,-s,0x4287ff,.8);
 add(95,41.2,-140,0xff220d,1.6,-1);
 for(let i=0;i<13;i++)add(65,7.25,-100-i*90,0xffdb8c,1);
 for(let i=0;i<200;i++)add(190+Math.sin(i*547)*45+68,4.5,-(i*53%1300),i%3?0xffca79:0xffe6bd,.44);
 for(let i=0;i<170;i++){
  const z=-(i*37%1200),x=365+Math.sin(i*3.75)*52;
  add(x,12+Math.sin(i*.57)*5,z,0xffcf84,.83);
 }
 const baseStart=sizes.length;
 for(let k=1;k<100;k++){
  const t=k/100;
  for(let side of [-1,1]){
   const w=side*9;
   add(-171-690*t+w*.55,1.04+28*Math.sin(t*Math.PI),-55+472*t+w*.83,0xffbf76,.52);
   if(k===20||k===80)add(-171-690*t+w*.55,121,-55+472*t+w*.83,0xff2833,1.48,-1)
  }
 }
 add(-78,47,-146,0xff342a,1.65,-1);
 for(let z=-55;z>-1150;z-=20)add(75,.23,z,0x4e9aff,.79);
 for(const z of [-78,-482,-913,-1139])for(let x=24;x<79;x+=7)add(x,.17,z,0x46ffae,.54);
 for(let j=0;j<10;j++)for(let side of [-1,1])add(149,11,-124-j*103+side*17,0xffca82,.78);
 const geo=new T.BufferGeometry();
 for(const [name,arr,n] of [['position',points,3],['tint',colors,3],['size',sizes,1],['kind',kinds,1]])geo.setAttribute(name,new T.Float32BufferAttribute(arr,n));
  geo.setAttribute('district',new T.Float32BufferAttribute(sizes.map((_,i)=>i<airfieldStart?0:i<baseStart?1:2),1));
 const uniforms={districtId:{value:0},time:{value:0},height:{value:720},fade:{value:1}};
 const mat=new T.ShaderMaterial({uniforms,transparent:true,depthWrite:false,blending:T.AdditiveBlending,
 vertexShader:`
 uniform float time,height,districtId;
 attribute float district;
 attribute vec3 tint;
 attribute float size,kind;
 varying vec3 vColor;
 varying float alpha;
 void main(){
 vec4 mv=modelViewMatrix*vec4(position,1.);
 gl_Position=projectionMatrix*mv;
 float d=max(1.,-mv.z);
 gl_PointSize=size*clamp(height*(.009+1.85/d),5.,85.);
 vColor=tint;
 alpha=1.-smoothstep(1100.,2000.,d);
 if(district>0.&&district!=districtId)alpha=0.;
 if(kind>0.)alpha*=1.-smoothstep(0.,35.,abs(kind-(620.-fract(time*1.5)*370.)));
 if(kind<0.)alpha*=step(.72,fract(time));
 }`,
 fragmentShader:`
 uniform float fade;
 varying float alpha;
 varying vec3 vColor;
 void main(){
 float r=2.*length(gl_PointCoord-.5);
 float g=.95*exp(-r*r*34.)+.4*exp(-r*r*6.)+.10*max(0.,1.-r);
 gl_FragColor=vec4(vColor,g*alpha*fade);
 }`});
 const runway=new T.Points(geo,mat);runway.renderOrder=3;scene.add(runway);
 const canvas=document.createElement('canvas');canvas.width=canvas.height=128;
 const ctx=canvas.getContext('2d'),gradient=ctx.createRadialGradient(64,64,0,64,64,64);
 for(const [t,a] of [[0,1],[.1,1],[.21,.78],[.36,.32],[.67,.10],[1,0]])gradient.addColorStop(t,'rgba(255,255,255,'+a+')');
 ctx.fillStyle=gradient;ctx.fillRect(0,0,128,128);
 const map=new T.CanvasTexture(canvas);
 function glow(parent,x,y,z,color,size,blend=T.AdditiveBlending){
  const m=new T.SpriteMaterial({map,color,blending:blend,transparent:true,depthWrite:false,fog:false});
  const sprite=new T.Sprite(m);sprite.position.set(x,y,z);sprite.scale.setScalar(size);sprite.renderOrder=5;parent.add(sprite);return sprite;
 }
 const aircraftLights=[];
 for(const [craft,isJet] of [[plane,false],[jet,true],[gulf,2],[fighter,3]]){
 const strobe=[],biz=isJet===2,fighterJet=isJet===3,size=fighterJet?.8:biz?2.32:isJet?3.15:1;
 const wingX=fighterJet?4.94:biz?13.7:isJet?17.38:5.53,wingY=fighterJet?.145:biz?.5:isJet?1.09:.955,wingZ=fighterJet?2.18:biz?6.12:isJet?5.59:.23;
 for(let side of [-1,1]){
  const x=side*wingX, color=side<0?0xff1710:0x00ff6a;
  glow(craft,x,wingY,wingZ,color,.64*size);
  glow(craft,x,wingY,wingZ,0xfffce8,.16*size);
  strobe.push(glow(craft,x,wingY,wingZ+.1,0xe0f2ff,.82*size));
 }
 const tz=fighterJet?6.56:biz?14.7:isJet?18.91:4.82,ty=fighterJet?3.39:biz?.56:isJet?1.1:.21;
 glow(craft,0,ty,tz,0xfff7d6,.65*size);
 glow(craft,0,ty,tz,0xffffff,.26*size);
 const beacon=glow(craft,0,fighterJet?.921:biz?1.32:isJet?2.075:1.94,isJet?0:4.75,0xff1b0b,.7*size);
 aircraftLights.push({strobe,beacon});
 }
 const fire=new T.Group();scene.add(fire);
 const embers=[],fragments=[];
 const burst=glow(fire,0,1,0,0xffa525,10);
 for(let i=0;i<26;i++){
  const chip=new T.Mesh(new T.DodecahedronGeometry(.05+.15*(i%4)/4),new T.MeshBasicMaterial({color:i%3?0x151820:0x717477}));
  const radius=1.8+Math.abs(Math.sin(i*18))*5.6;
  chip.position.set(Math.sin(i*2.4)*radius,-.36,Math.cos(i*2.4)*radius);chip.scale.set(1.7,.8,1);fragments.push([chip,chip.position.clone()]);fire.add(chip)
 }
 for(let i=0;i<55;i++){
  const smoke=i>32;
  const particle=glow(fire,0,0,0,smoke?0x342f32:i%2?0xff5a06:0xffc126,1,smoke?T.NormalBlending:T.AdditiveBlending);
  embers.push(particle)
 }
 return (f,renderer,dusk,impact)=>{
  const t=f.t;
  const {strobe,beacon}=aircraftLights[+f.jet];
  uniforms.districtId.value=f.map===8?2:(f.map===5||f.map===4?1:0);
  geo.setDrawRange(0,uniforms.districtId.value===2?sizes.length:uniforms.districtId.value===1?baseStart:airfieldStart);runway.scale.z=(f.jet===true?2:1)*(f.map===2?.75:1);
  fire.scale.setScalar(f.jet?3.2:1);
  uniforms.time.value=t;uniforms.height.value=renderer.domElement.height;uniforms.fade.value=dusk?1:.84;
  const angle=Math.atan2(f.h+1.2,Math.max(1,(125*runway.scale.z)-f.s))*180/Math.PI;
  papi.forEach((n,i)=>{
   let white=angle>[3.48,3.16,2.84,2.52][i];
   geo.attributes.tint.setXYZ(n,1,white?.99:.015,white?.86:.006)
  });
  geo.attributes.tint.needsUpdate=true;
  const beat=t%1.28;
  for(const light of strobe) light.visible=beat<.075||(beat>.16&&beat<.23);
  beacon.material.opacity=.16+.84*Math.pow(.5+.5*Math.cos(t*5.23),5);
  fire.visible=impact>=0;
  if(fire.visible){
   fire.position.set(f.x,.45*fire.scale.x+(f.strike?Math.max(0,f.h-4.9*impact*impact):0),-f.s);
   burst.scale.setScalar(6+impact*13);burst.material.opacity=Math.max(0,1-impact*1.55);
   fragments.forEach(([chip,dest],i)=>{
    const k=Math.min(1,impact/(.68+i%7*.12));chip.position.copy(dest).multiplyScalar(k);
    chip.position.y+=(1-k)*(1+k*(4+i%11));chip.rotation.set(k*12,k*i,k*9);
   });
   embers.forEach((p,i)=>{
    const smoke=i>32,age=(i*.217+impact*(smoke?.32:.91))%1;
    p.position.set(Math.sin(i*12.4)*(smoke?.7+age:1.9),age*(smoke?6:2.2),Math.cos(i*2.9)*1.55+age*(smoke?2:0));
    p.scale.setScalar(smoke?2.3+age*4.9:1.6+2*Math.sin(age*Math.PI));
    p.material.opacity=(smoke?.56:.83)*(1-age);
   })
  }
 }
}

// Calculate illumination in world space on terrain, trees and runway.
export function groundMaterial(u){
 const m=new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide});
 m.onBeforeCompile=shader=>{
  Object.assign(shader.uniforms,u);
  shader.vertexShader='varying vec3 wp;\n'+shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nwp=(modelMatrix*vec4(position,1.)).xyz;');
  shader.fragmentShader='uniform vec3 eye,beam; uniform float dusk,stretch,paved,seconds,weather,baseMap; varying vec3 wp;\n'+shader.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
    vec3 delta=wp-eye;
    float dist=length(delta);
    float spread=dot(normalize(delta),beam);
    float spot=smoothstep(.962,.999,spread)*(1.-smoothstep(18.,155.,dist));
    float pavement=step(abs(wp.x),18.1)*step(0.,-wp.z)*step(-wp.z,1200.*stretch)*step(abs(wp.y),.035);
    // Filter paving joints by projected pixel size so distant lines fade cleanly.
    if(pavement>.5 && abs(wp.y)<.005 && paved>.5){
      vec2 uv=vec2(wp.x+18.,-wp.z/stretch);
      vec2 grid=uv/vec2(4.5,6.);
      vec2 gap=abs(fract(grid+.5)-.5);
      vec2 pixel=max(fwidth(grid),vec2(.00001));
      vec2 joint=(1.-smoothstep(vec2(.002),vec2(.004)+pixel,gap))*min(vec2(1.),.023/pixel);
      vec3 h3=fract(floor(grid).xyx*.1031);
      h3+=dot(h3,h3.yzx+33.33);
      float slab=fract((h3.x+h3.y)*h3.z);
      float nearEnd=min(uv.y,1200.-uv.y);
      float band=smoothstep(38.,145.,nearEnd)*(1.-smoothstep(245.,465.,nearEnd));
      float wheel=abs(abs(wp.x+.16*sin(uv.y*.08))-2.75);
      float tracks=(.55+.20*sin(wp.x*18.+sin(uv.y*.034))+.15*sin(wp.x*7.+uv.y*.022))*(1.-smoothstep(.16,1.76,wheel));
      float wear=band*(.39*exp(-wp.x*wp.x*.035)+tracks*.78);
      diffuseColor.rgb*= (.88+.19*slab)*(1.-.52*max(joint.x,joint.y))*(1.-wear);
    }
    float dz=(mod(-wp.z/stretch+15.,30.)-15.)*stretch;
    vec2 lamp=vec2(abs(wp.x)-18.8,dz);
    float pool=exp(-dot(lamp,lamp)*.028);
    float grass=.94+.06*sin(wp.x*3.1+sin(wp.z*4.5))*cos(wp.z*4.2);
    if(diffuseColor.g>diffuseColor.r*1.08&&diffuseColor.g>diffuseColor.b*1.14){
     grass*=.97+.072*sin(wp.x*.54+sin(wp.z*.32))*cos(wp.z*.52)+.048*cos(wp.x*.17+wp.z*.33);
    }
    bool glassBand=diffuseColor.b>diffuseColor.r*1.5&&diffuseColor.r<.05;
    diffuseColor.rgb*=grass*mix(vec3(1.),vec3(.22,.245,.31),min(dusk,1.));
    if(dusk>1.5)diffuseColor.rgb*=vec3(.19,.32,.54);
    float grain=sin(wp.x*2.4+sin(wp.z*.13))*cos(wp.z*.8);
    diffuseColor.rgb+=pavement*(.009+.0018*grain+pool*(dusk>1.5?.19:.04))*vec3(1.,.93,.8);
    vec3 lampColor=dusk>1.5?mix(vec3(.34,.42,.36),vec3(.115,.123,.14),pavement):vec3(.26,.24,.19)*mix(.32,.9,dusk);
    diffuseColor.rgb+=lampColor*spot;
    if(baseMap>.5&&wp.x>375.&&dusk>.1&&glassBand){
     vec2 win=floor(wp.zy*vec2(.32,.27));
     float lit=step(.66,fract(sin(dot(win,vec2(25.34,28.56)))*12674.21));
     diffuseColor.rgb+=lit*vec3(.44,.24,.084)*smoothstep(.12,.25,fract(wp.z*.32));
    }
    // Integrate varying mist density along sight lines into the low coastal layer.
    if(baseMap>.5||weather>.5){
     vec3 line=wp-cameraPosition;
     float haze=0.;
     for(int i=0;i<5;i++){
      vec3 p=cameraPosition+line*((float(i)+.5)*.2);
      float bank=.64+.19*sin(.016*p.x+.12*seconds)+.17*cos(.014*p.z+.09*seconds);
      haze+=bank*exp(-max(p.y,0.)*.032)*(.32+.68*smoothstep(42.,350.,abs(p.x)));
     }
     float fog=1.-exp(-haze*length(line)*(.00022+.00012*min(1.,weather)));
     diffuseColor.rgb=mix(diffuseColor.rgb,dusk>1.5?vec3(.026,.045,.089):dusk>.1?vec3(.52,.35,.28):vec3(.56,.68,.76),min(.81,fog));
    }
  `);
 };
 return m
}
