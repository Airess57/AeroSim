import * as T from 'three';
import {clamp} from './flight.mjs';

// Sample the aircraft in world space so the ribbons stay behind during rolls and orbits.
export function vortices(scene){
 const n=46,rows=7,trails=[];
 for(let side of [-1,1]){
  const geo=new T.PlaneGeometry(1,1,rows-1,n-1);
  geo.attributes.position.setUsage(T.DynamicDrawUsage);
  const m=new T.ShaderMaterial({side:T.DoubleSide,depthWrite:false,transparent:true,uniforms:{alpha:{value:1}},
   vertexShader:`varying vec2 st;
    void main(){st=uv;gl_Position=projectionMatrix*viewMatrix*vec4(position,1.);}`,
   fragmentShader:`uniform float alpha;varying vec2 st;
    void main(){float a=exp(-15.*pow(abs(st.x-.5),2.))*smoothstep(.0,.16,1.-st.y)*st.y;
    gl_FragColor=vec4(.87,.94,1.,alpha*a);}`});
  const mesh=new T.Mesh(geo,m);mesh.frustumCulled=false;scene.add(mesh);
  trails.push({mesh,side,history:[]})
 }
 let last=-1,aircraft;
 return (f,plane,night)=>{
  const reset=f.t<last||f.t-last>.22||aircraft!==f.jet||f.preview||f.inspect||f.end;
  const span=f.jet===3?4.89:f.jet===2?13.64:f.jet?17.39:5.42;
  const rear=f.jet===3?3.69:f.jet===2?6.14:f.jet?5.71:.29;
  const rise=f.jet===3?.081:f.jet===2?.51:f.jet?1.11:.954;
  const load=clamp(Math.max(0,f.elev)*.72+Math.abs(f.roll)*.85+Math.abs(f.ail)*.21+(f.precip?.48:0)+.09,0,1);
  for(const {mesh,side,history} of trails){
   if(reset)history.length=0;
   mesh.visible=false;
   if(reset||f.ground||f.skid||f.v<27){history.length=0;continue}
   const tip=new T.Vector3(side*span,rise,rear).applyQuaternion(plane.quaternion).add(plane.position);
   if(!history.length||f.t>history[0].t+.008)history.unshift({tip,t:f.t});
   while(history.length>n||history.length&&f.t-history.at(-1).t>.89)history.pop();
   if(history.length<3)continue;
   const attr=mesh.geometry.attributes.position;
   mesh.material.uniforms.alpha.value=load*(night?.24:.52);
   mesh.visible=true;
   for(let i=0;i<n;i++){
    const sample=history[Math.min(i,history.length-1)],age=f.t-sample.t;
    const p=sample.tip,w=.018+age*(f.jet===3?.41:.6),twist=age*12;
    for(let k=0;k<rows;k++){
     const a=k/(rows-1)*Math.PI*1.75;
     attr.setXYZ(i*rows+k,p.x+w*Math.cos(a+twist)+age*(f.cross||0)*.42-side*age*.34,p.y+side*w*Math.sin(a+twist)-age*.84,p.z)
    }
   }
   attr.needsUpdate=true
  }
  last=f.t;aircraft=f.jet
 }
}

export function exhaust(root){
 const canvas=document.createElement('canvas');canvas.width=canvas.height=128;
 const context=canvas.getContext('2d'),gradient=context.createRadialGradient(64,64,0,64,64,64);
 for(const [radius,alpha] of [[0,1],[.22,.86],[.42,.41],[.72,.09],[1,0]])gradient.addColorStop(radius,'rgba(255,255,255,'+alpha+')');
 context.fillStyle=gradient;context.fillRect(0,0,128,128);
 const texture=new T.CanvasTexture(canvas);
 function glow(color,z){
  const sprite=new T.Sprite(new T.SpriteMaterial({map:texture,color,transparent:true,depthWrite:false,blending:T.AdditiveBlending,toneMapped:false}));
  sprite.position.z=z;root.add(sprite);return sprite
 }
 const halo=glow(0xff730e,7.57),core=glow(0xffec92,7.55);
 const geo=new T.CylinderGeometry(.463,.055,1,48,1,true);
 geo.translate(0,-.5,0);geo.rotateX(-Math.PI/2);
 const fire=new T.Mesh(geo,new T.ShaderMaterial({side:T.DoubleSide,transparent:true,blending:T.AdditiveBlending,depthWrite:false,
 uniforms:{heat:{value:0},seconds:{value:0}},
 vertexShader:`varying vec2 st;
 void main(){st=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
 fragmentShader:`uniform float heat,seconds;varying vec2 st;
 void main(){
  float x=1.-st.y,cell=pow(abs(cos(16.*x+.14*sin(seconds*21.))),7.);
  vec3 c=mix(vec3(1.,.57,.13),vec3(.52,.18,1.),smoothstep(.04,.36,x));
  c=mix(c,vec3(.13,.34,1.),smoothstep(.38,.96,x));
  float noise=.88+.12*cos(54.*x-34.*seconds+sin(31.416*st.x));
  gl_FragColor=vec4(c+cell*vec3(.4,.36,.5),heat*(1.-x)*(.39+.19*cell)*noise);
 }`}));
 fire.position.z=7.39;root.add(fire);
 const rings=Array.from({length:16},(_,i)=>glow(i<3?0xff9f44:i<8?0xc881ff:0x665bff,7.5));
 return f=>{
  const fade=clamp(f.v/70,0,1)*(f.free?1:.18+.82*clamp(f.h/30,0,1));
  const heat=f.end||f.reset||f.skid?0:fade*Math.pow(clamp(f.power/93,0,1),1.15);
  const len=heat*(10.8+.23*Math.sin(f.t*47));
  fire.visible=heat>.015;fire.scale.z=len;fire.material.uniforms.heat.value=heat;fire.material.uniforms.seconds.value=f.t;
  halo.scale.setScalar(2.2+heat*2.6);core.scale.setScalar(1.5+heat*.66);
  halo.material.opacity=heat*.98;core.material.opacity=Math.min(1,heat*2.6);
  rings.forEach((p,i)=>{
   const a=(i+1)/17;
   p.position.z=7.49+a*len;
   p.position.x=.067*a*Math.sin(f.t*14-9*a);
   p.scale.setScalar((1.5+.43*Math.cos(a*29))*(1.-a*.57));
   p.material.opacity=heat*(1-a)*.34;p.visible=heat>.04
  })
 }
}
