import {exhaust} from './wake.js';
import * as T from 'three';
const V=(...p)=>new T.Vector3(...p);
export const outline=[[0,-7.55],[.49,-5.4],[.61,-3.1],[1.3,-.75],[4.8,2.13],[4.8,.95],[5,.95],[5,3.86],[4.8,3.86],[4.8,3.56],[1.11,3.56],[1.07,4.86],[2.93,6.37],[2.66,7.22],[1.11,7.22],[.98,6.25],[.67,6.25],[.54,7.48],[0,7.5]];
export function falcon(){
 const root=new T.Group(),updateExhaust=exhaust(root);
 const alloy=(color,metalness=.23,roughness=.55)=>new T.MeshStandardMaterial({color,metalness,roughness,side:T.DoubleSide});
 const iron=alloy(0x454850),rim=alloy(0xb7bec5,.58),dark=alloy(0x181c22),black=alloy(0x080a0e),stone=alloy(0x838689),white=alloy(0xdaddde);
 const canvas=document.createElement('canvas');canvas.width=1024;canvas.height=1536;
 const ctx=canvas.getContext('2d');
 ctx.fillStyle='#929599';ctx.fillRect(0,0,1024,1536);
 let seed=99;
 const random=()=> (seed=seed*16807%2147483647)/2147483647;
 for(let i=0;i<23;i++){
  let y=i*68+random()*35;
  ctx.beginPath();ctx.moveTo(-5,y);
  for(let x=0;x<=1040;x+=16)ctx.lineTo(x,y+Math.sin(x*.022+i)*8-54*Math.cos((x-520)*.006)+random()*3);
  for(let x=1040;x>=0;x-=16)ctx.lineTo(x,y+Math.sin(x*.022+i)*8-54*Math.cos((x-520)*.006)+random()*3+(17+15*Math.sin(x*.014+i))*Math.sin(Math.PI*x/1040));
  ctx.fillStyle=['#52565d','#686a6d','#41444a','#60646a'][i%4];ctx.fill()
 }
 for(let i=0;i<52000;i++){ctx.fillStyle=i%2?'#ffffff13':'#00000015';ctx.fillRect(random()*1024,random()*1536,1+random()*2,2)}
 ctx.strokeStyle='#191f2855';ctx.lineWidth=1.2;
 for(let z of [306,451,616,733,815,967,1059,1103,1258,1380])ctx.strokeRect(415,z,194,2);
 for(let i=0;i<14;i++)ctx.strokeRect(475+random()*60,590+random()*660,12+random()*18,30);
 const skin=alloy(0xffffff);skin.map=new T.CanvasTexture(canvas);skin.map.colorSpace=T.SRGBColorSpace;skin.map.anisotropy=4;
 function mesh(geo,mat,x=0,y=0,z=0,parent=root){
  const m=new T.Mesh(geo,mat);parent.add(m);m.position.set(x,y,z);return m
 }
 function box(mat,x,y,z,w,h,d,p){return mesh(new T.BoxGeometry(w,h,d),mat,x,y,z,p)}
 function ball(mat,x,y,z,w,h,d,p){let m=mesh(new T.SphereGeometry(1,64,32),mat,x,y,z,p);m.scale.set(w,h,d);return m}
 function rod(mat,a,b,r,p){
  let v=V(...a),u=V(...b),d=u.clone().sub(v),m=mesh(new T.CylinderGeometry(r,r,d.length(),12),mat,0,0,0,p);
  m.position.copy(v.lerp(u,.5));m.quaternion.setFromUnitVectors(V(0,1,0),d.normalize());return m
 }
 function surface(mat,points,indices,p=root,fin=false){
  let geo=new T.BufferGeometry();
  geo.setAttribute('position',new T.Float32BufferAttribute(points.flat(),3));
  geo.setAttribute('uv',new T.Float32BufferAttribute(points.flatMap(([x,y,z])=>[.5+(fin?z-5:x)/10,.5-(fin?y*1.85:z+p.position.z)/15.5]),2));
  geo.setIndex(indices);geo.computeVertexNormals();return mesh(geo,mat,0,0,0,p)
 }
 // Rings follow the aircraft longitudinal axis, with a separate centreline for the intake.
 function shell(mat,rows,n=96){
  // Smooth the long lofts, preserving the hard lips at the engine and intake.
  if(rows.length>=4&&rows.every((r,i)=>!i||r[0]>rows[i-1][0])){
   const profile=new T.CatmullRomCurve3(rows.map(([z,w,h])=>V(z,w,h)));
   const offset=new T.CatmullRomCurve3(rows.map(([z,,,y=0])=>V(z,y,0)));
   rows=profile.getPoints(8*(rows.length-1)).map((p,i,a)=>[p.x,p.y,p.z,offset.getPoint(i/(a.length-1)).y])
  }
  let pts=[],idx=[];
  for(let [z,w,h,y=0] of rows){
   let start=pts.length;
   for(let k=0;k<n;k++){
    const a=k*2*Math.PI/n,i=start+k,l=start+(k+1)%n;
    pts.push([w*Math.cos(a),y+h*Math.sin(a),z]);
    if(start)idx.push(i-n,l-n,i,l-n,l,i)
   }
  }return surface(mat,pts,idx)
 }
 function panel(mat,pts,h,p=root,fin=false){
  let n=pts.length,vs=[],ix=[];
  for(let d of [-h,h])for(let [x,y,z] of pts)vs.push([x+(fin?d:0),y+(fin?0:d),z]);
  for(let i=1;i<n-1;i++)ix.push(0,i+1,i,n,n+i,n+i+1);
  surface(mat,vs,ix,p,fin);
  for(let i=0;i<n;i++){let k=(i+1)%n;surface(mat,[vs[i],vs[k],vs[n+i],vs[n+k]],[0,1,2,2,1,3],p,fin)}
 }
 shell(iron,[[-7.54,.008,.008,-.18],[-7.18,.16,.16,-.13],[-6.6,.346,.346,-.065],[-5.79,.476,.473,0]]);
 rod(dark,[0,-.18,-7.85],[0,-.18,-7.46],.014);
 shell(skin,[[-5.8,.476,.473],[-5.2,.519,.516],[-4.1,.57,.54],[-2.85,.64,.59],[-1.6,.78,.68],[.4,.885,.839],[2,.897,.86],[3.75,.848,.82],[5.1,.753,.74],[5.94,.713,.68],[6.4,.65,.624]]);
 shell(skin,[[-3.3,.593,.33,-.74],[-3.08,.65,.408,-.73],[-2.3,.686,.473,-.67],[-.4,.772,.489,-.523],[1.7,.72,.39,-.434]]);
 shell(rim,[[-3.18,.61,.36,-.74],[-3.34,.592,.333,-.74],[-3.345,.548,.289,-.74],[-3.1,.521,.29,-.74]]);
 ball(black,0,-.74,-3.14,.552,.3,.067);
 // Raised canopy, coaming, seat and aft fairing
 shell(skin,[[-3.25,.43,.32,.48],[-2.6,.462,.415,.48],[-1.6,.37,.318,.55],[.5,.19,.13,.751],[2,.045,.06,.82]]);
 ball(dark,0,.52,-3.93,.472,.215,1.684);
 box(iron,0,.732,-3.64,.46,.706,.29).rotation.x=-.28;
 box(black,0,1.024,-3.526,.32,.239,.219);
 ball(dark,0,.72,-4.812,.345,.166,.327);
 const glass=new T.MeshPhysicalMaterial({color:0x283743,roughness:.088,metalness:.27,clearcoat:1,clearcoatRoughness:.06,ior:1.49,transparent:true,opacity:.69});
 ball(glass,0,.592,-3.94,.455,.695,1.55);
 for(let z of [-3.056,-2.881]){
  const factor=Math.sqrt(1-((z+3.94)/1.55)**2);
  let hoop=mesh(new T.TorusGeometry(.46*factor,.023,8,40,Math.PI),dark,0,.598,z);hoop.scale.y=1.526
 }
 for(let i=-1.5;i<=1.5;i++)box(iron,i*.107,.49-i*i*.011,-5.51,.024,.069,.267);
 // Fin and rudder
 panel(skin,[[0,.63,1.99],[0,1.18,3.55],[0,3.34,5.44],[0,3.34,6.6],[0,.95,6.14],[0,.59,6.14]],.071,root,true);
 panel(iron,[[0,3.26,5.36],[0,3.43,5.51],[0,3.43,6.65],[0,3.26,6.6]],.079,root,true);
 shell(skin,[[1.41,.03,.04,.85],[3.27,.24,.36,.86],[5.62,.21,.323,.795],[6.54,.155,.188,.754],[6.83,.055,.073,.727]]);
 const elevators=[],ailerons=[],brakes=[],legs=[];
 for(let s of [-1,1]){
  const wing=(points,h=.055,p=root,mat=skin)=>panel(mat,points.map(([x,y,z])=>[s*x,y,z]),h,p);
  wing([[.356,.17,-4.35],[.65,.153,-3.24],[1.32,.126,-.72],[1.1,.12,4.6],[.52,.146,5.9]],.096);
  wing([[.66,.148,-1.32],[1.34,.13,-.75],[4.855,.077,2.138],[4.855,.077,3.1],[.74,.147,2.805]]);
  let flap=new T.Group();root.add(flap);flap.position.z=2.92;
  wing([[1.086,.126,-.096],[4.832,.077,.196],[4.832,.077,.633],[1.069,.126,.633]],.044,flap);ailerons.push([s,flap]);
  for(let [x,y,z,X,Y,Z] of [[1.346,.19,-.42,4.8,.136,2.45],[1.23,.19,2.81,4.81,.138,3.12],[3.45,.168,2.99,3.45,.16,3.51],[1.22,.19,.66,1.22,.19,2.74]])rod(iron,[s*x,y,z],[s*X,Y,Z],.009);
  for(let u of [-1,0])for(let v of [-1,0])box(u===v?white:dark,s*(3.78+u*.16),.166,2.647+v*.16,.16,.013,.16);
  box(iron,s*4.908,.075,2.57,.151,.18,2.574);
  rod(rim,[s*4.936,.08,.94],[s*4.936,.08,3.817],.055);
  rod(dark,[s*4.936,.08,1.3],[s*4.936,.08,1.86],.07);
  let stab=new T.Group();root.add(stab);stab.position.z=5.84;
  wing([[.747,-.026,-1.33],[2.91,-.16,.53],[2.66,-.16,1.38],[1.096,-.06,1.38]],.054,stab);elevators.push([s,stab]);
  box(skin,s*.847,0,4.226,.405,.321,2.372);
  for(let d of [-1,1]){
   const brake=new T.Group();root.add(brake);brake.position.set(s*.851,d*.077,5.41);box(iron,0,0,.465,.375,.083,.934,brake);brakes.push([d,brake])
  }
  panel(iron,[[s*.58,-.46,3.37],[s*.86,-1.098,4.663],[s*.855,-1.095,5.15],[s*.56,-.44,4.95]],.03,root,true);
  rod(dark,[s*.079,1.32,5.967],[s*.079,3.249,6.148],.014)
 }
 // Canopy seal and frame, hydraulic actuators, vents and access fasteners.
 for(let s of [-1,1]){
  for(let i=0;i<24;i++){
   const edge=a=>[s*.461*Math.sin(a),.602,-3.94+1.556*Math.cos(a)];
   rod(iron,edge(i*Math.PI/24),edge((i+1)*Math.PI/24),.016)
  }
  for(let i=0;i<9;i++)box(dark,s*.845,.22,1.6+i*.098,.033,.129,.035).rotation.x=.22;
  for(let i=0;i<21;i++)ball(rim,s*(1.38+.157*i),.186-.0026*i,-.3+.128*i,.013,.011,.013)
 }
 // Variable nozzle petals and recessed turbine
 shell(iron,[[6.38,.656,.63],[6.62,.681,.66],[7.441,.516,.511],[7.46,.478,.478],[6.42,.461,.46]]);
 for(let i=0;i<18;i++){
  let a=i*Math.PI/9;
  const pt=(d,r,z)=>[r*Math.cos(a+d),r*Math.sin(a+d),z];
  surface(i%2?iron:alloy(0x636369,.61),[pt(0,.691,6.62),pt(.323,.691,6.62),pt(.33,.53,7.426),pt(0,.53,7.426)],[0,1,2,2,3,0])
 }
 ball(black,0,0,6.52,.55,.55,.08);
 const burner=new T.MeshBasicMaterial({color:0xff9c52,transparent:true});
 mesh(new T.TorusGeometry(.35,.05,8,40),burner,0,0,6.68);
 for(let s of [-1,0,1]){
  const leg=new T.Group();root.add(leg);legs.push([s,leg]);
  const x=s*1.18,z=s?.98:-3.42,r=s?.323:.232,y=-1.63+r;
  rod(rim,[s*.39,-.5,s?.21:-2.96],[x,y,z],.071,leg);
  rod(iron,[s*.51,-.53,s?1.57:-2.62],[x*.807,y+.18,z+.036],.044,leg);
  let tyre=mesh(new T.TorusGeometry(r*.71,r*.29,12,32),dark,x,y,z,leg);tyre.rotation.y=Math.PI/2;
  rod(rim,[x-.108,y,z],[x+.108,y,z],r*.469,leg);
  rod(iron,[x-.113,y,z],[x+.113,y,z],r*.22,leg);
  if(s)box(stone,s*.756,-.836,.48,.064,.64,1.25,leg).rotation.z=s*.41
 }
 root.userData.move=f=>{
  updateExhaust(f);
  for(let [s,p] of elevators)p.rotation.x=-f.elev*.27+s*f.ail*.095;
  for(let [s,p] of ailerons)p.rotation.x=.19-s*f.ail*.24;
  for(let [s,p] of brakes)p.rotation.x=-s*.76*f.spoiler;
  for(let [s,p] of legs){
   p.visible=f.free?f.gear>.05:!f.skid||f.t-f.touch.t<(s?.12:.38)||!!f.brokenSide&&s!==f.brokenSide;
   p.scale.y=f.free?f.gear:1;
   p.position.y=f.compression||0;p.rotation.x=s?0:Math.min(0,f.pitch)*.4
  }
  burner.opacity=f.end?0:Math.min(1,f.power/65)*Math.min(1,f.v/65)
 };
 return root
}
