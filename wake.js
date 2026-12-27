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
 const geo=new T.CylinderGeometry(.46,.05,1,48,1,true);
 geo.translate(0,-.5,0);geo.rotateX(-Math.PI/2);
 const fire=new T.Mesh(geo,new T.ShaderMaterial({side:T.DoubleSide,transparent:true,blending:T.AdditiveBlending,depthWrite:false,
 uniforms:{heat:{value:0},seconds:{value:0}},
 vertexShader:`varying vec2 st;
 void main(){st=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
 fragmentShader:`uniform float heat,seconds;varying vec2 st;
 void main(){
  float x=1.-st.y;
  float cell=pow(abs(cos(13.5*x+.2*sin(seconds*24.))),7.);
  float flicker=.86+.14*cos(55.*x-39.*seconds+sin(31.416*st.x));
  vec3 c=mix(vec3(.18,.39,1.),vec3(1.,.37,.104),smoothstep(.05,.49,x));
  gl_FragColor=vec4(c+cell*vec3(1.,.78,.66),heat*(1.-x)*(.23+.29*cell)*flicker);
 }`}));
 fire.position.z=7.39;root.add(fire);
 const cores=[];
 for(let i=0;i<4;i++){
  let core=new T.Mesh(new T.OctahedronGeometry(1),new T.MeshBasicMaterial({color:i?0xffac69:0xbed7ff,transparent:true,depthWrite:false,blending:T.AdditiveBlending}));
  cores.push(core);root.add(core)
 }
 return f=>{
  const heat=f.end||f.ground?0:clamp((f.power-75)/23,0,1);
  const len=heat*(3.65+.13*Math.sin(f.t*47));
  fire.visible=heat>0;fire.scale.z=len;fire.material.uniforms.heat.value=heat;fire.material.uniforms.seconds.value=f.t;
  cores.forEach((core,i)=>{
   core.visible=heat>0;core.material.opacity=heat*(.51-.105*i);
   core.position.z=7.44+len*(.09+i*.218);core.scale.set(.32-i*.05,.32-i*.05,.12*len)
  })
 }
}
