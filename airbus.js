import * as T from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';

// Unwrapped fuselage. X is longitudinal station, Y is angular distance from the crown.
function paint(){
 const canvas=document.createElement('canvas');canvas.width=4096;canvas.height=1536;
 const g=canvas.getContext('2d');
 g.fillStyle='#f5f9ff';g.fillRect(0,0,4096,1536);
 for(const side of [-1,1]){
  g.save();g.translate(2048,768);g.scale(4096/37.6,side*768/Math.PI);
  function path(points,fill,line,w=.01){
   g.beginPath();points.forEach(([x,y],i)=>i?g.lineTo(x,y):g.moveTo(x,y));g.closePath();
   if(fill){g.fillStyle=fill;g.fill()}
   if(line){g.lineWidth=w;g.strokeStyle=line;g.stroke()}
  }
  function rect(x,y,w,h,r,c,edge,width=.009){
   g.beginPath();g.roundRect(x-w/2,y-h/2,w,h,[{x:r,y:r*.5}]);
   if(c){g.fillStyle=c;g.fill()}
   if(edge){g.strokeStyle=edge;g.lineWidth=width;g.stroke()}
  }
  // A swept band rises from the belly to the fin.
  for(const [delta,c] of [[-.46,'#1979cc'],[-.19,'#c9ebff'],[0,'#082955']]){
   const line=Array.from({length:100},(_,i)=>{let a=i*Math.PI/99;return [8.0+2.86*Math.cos(a)+delta,a]});
   path([[19,-.02],[19,3.16],...line.reverse(),[10.86+delta,-.02]],c)
  }
  for(let z=-13.7;z<14;z+=1.56)rect(z,1.56,.012,3.14,0,'#18385318');
  for(let y of [.63,1.88,2.34])rect(0,y,31,.005,0,'#52688525');
  for(const z of [-13.84,-.59,.53,10.38]){
   const small=Math.abs(z)<2, dark=z>9;
   rect(z,small?1.48:1.52,small?.82:.96,small?.58:1.01,.15,null,dark?'#6887a6':'#a9b6c1',.014);
   rect(z,1.57,.18,.032,.02,dark?'#607289':'#8291a0');
   rect(z,1.39,.16,.095,.07,'#102237','#afc3d4')
  }
  for(let i=0;i<=39;i++){
   const z=-12.8+i*.557;
   if(Math.abs(z)<1.14)continue;
   rect(z,1.39,.313,.209,.135,'#b7c6d3');
   rect(z,1.393,.25,.176,.11,'#112a42');
   rect(z,1.427,.206,.072,.06,'#203c55')
  }
  for(let z of [-10.7,5.85,8.3])rect(z,2.19,1.66,.65,.1,null,'#7e93a6',.009);
  for(let a of [2.35,2.41,2.47])rect(-15,a,.42,.015,.01,'#98a4ab');
  // Six separate windscreen panes with pale structural mullions.
  const glass=g.createLinearGradient(-16.6,0,-15.6,0);glass.addColorStop(0,'#0b1b2e');glass.addColorStop(.65,'#20415e');glass.addColorStop(1,'#0a1a2c');
  for(let pts of [
    [[-16.92,.023],[-16.64,.61],[-15.94,.55],[-16.15,.018]],
    [[-16.60,.65],[-16.13,.982],[-15.48,.881],[-15.91,.585]],
    [[-16.07,1.01],[-15.3,1.204],[-14.91,1.17],[-15.02,1.01],[-15.45,.91]]
  ])path(pts,glass,'#627b91',.013);
  g.restore()
 }
 const tex=new T.CanvasTexture(canvas);tex.colorSpace=T.SRGBColorSpace;tex.anisotropy=8;return tex
}

export function airbus(){
 const body=new T.Group(),moving=[],fixed=new Map(),pi=Math.PI;
 const V=(...p)=>new T.Vector3(...p);
 const material=(color,roughness=.43,metalness=.13)=>new T.MeshStandardMaterial({color,side:T.DoubleSide,metalness,roughness});
 const white=material(0xf0f5fc),wing=material(0xd9e2ee),navy=material(0x092b5c,.27),azure=material(0x147bd0,.29),alloy=material(0xbacada,.29,.46),titanium=material(0x667681,.36,.5),tyre=material(0x161c22,.83),black=material(0x08131f),line=material(0x7e909f);
 let mount=body;
 function add(geo,mat,parent=mount){
  const m=new T.Mesh(geo,mat);parent.add(m);
  if(parent===body){if(!fixed.has(mat))fixed.set(mat,[]);fixed.get(mat).push(m)}
  return m
 }
 function geom(vertices,indices,uv){
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(vertices,3));
  if(uv)g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setIndex(indices);g.computeVertexNormals();return g
 }
 function orb(x,y,z,w,h,l,mat,parent){
  const m=add(new T.SphereGeometry(1,20,12),mat,parent);m.position.set(x,y,z);m.scale.set(w,h,l);return m
 }
 function rod(a,b,r,mat,r2=r){
  const d=V(...b).sub(V(...a)),m=add(new T.CylinderGeometry(r2,r,d.length(),12),mat);
  m.position.copy(V(...a).lerp(V(...b),.5));m.quaternion.setFromUnitVectors(V(0,1,0),d.normalize());return m
 }
 // Closed circular cross-sections about the longitudinal axis.
 function shell(rows,mat,x=0,y=0,n=48,skin=false){
  const p=[],idx=[],uv=[];
  for(const [z,w,h=w,cy=0] of rows){
   const base=p.length/3;
   for(let i=0;i<=n;i++){
    const a=(i/n*2-1)*pi;
    p.push(w*Math.sin(a),cy+h*Math.cos(a),z);uv.push(z/37.6+.5,1-i/n);
    const b=base+i;
    if(base&&i)idx.push(b-n-2,b-1,b,b-n-2,b,b-n-1)
   }
  }
  const g=geom(p,idx,skin?uv:null),norm=g.attributes.normal;
  for(let i=0;i<norm.count;i+=n+1){
   const avg=V().fromBufferAttribute(norm,i).add(V().fromBufferAttribute(norm,i+n)).normalize();
   norm.setXYZ(i,...avg);norm.setXYZ(i+n,...avg)
  }
  const m=add(g,mat);m.position.set(x,y,0);return m
 }
 const skin=material(0xffffff,.35,.075);skin.map=paint();
 shell([[-18.8,.005,.005,-.49],[-18.74,.32,.24,-.49],[-18.57,.59,.44,-.48],[-18.31,.84,.61,-.46],[-17.97,1.07,.79,-.43],[-17.49,1.31,.96,-.38],[-16.96,1.52,1.14,-.31],[-16.58,1.64,1.33,-.24],[-16.13,1.75,1.55,-.16],[-15.61,1.84,1.75,-.087],[-14.91,1.93,1.9,-.04],[-14.08,1.966,1.975],[-13,1.978,2.002],[8.7,1.978,2.002],[10.3,1.956,1.935,.047],[11.5,1.9,1.82,.13],[12.9,1.78,1.65,.28],[14.3,1.51,1.365,.47],[15.8,1.13,.995,.71],[17.1,.75,.64,.9],[18.25,.365,.315,1.055],[18.8,.216,.204,1.09]],skin,0,0,80,true);
 shell([[18.79,.217],[18.83,.205],[18.84,.14]],alloy,0,1.09);
 orb(0,1.09,18.82,.16,.15,.035,black);
 orb(0,-1.39,.55,2.56,.86,6.75,white);
 orb(0,1.98,-6.2,.29,.142,1.04,white);
 for(let z of [-10.6,3.3,6.8])rod([0,1.91,z],[0,2.28,z+.14],.088,white,.039);
 // Tapered aerofoil sections. Chord goes from the leading edge to the hinge.
 function foil(rows,mat,vertical=false,parent=body){
  const p=[],idx=[],N=28;
  for(const [x,y,front,rear,r] of rows){
   let base=p.length/3;
   for(let k=0;k<N;k++){
    const a=k*2*pi/N,t=(1-Math.cos(a))*.5,b=r*Math.sin(a)*(1.23-.79*t);
    p.push(x+(vertical?b:0),y+(vertical?0:b),front+(rear-front)*t);
    if(base){let i=base+k,j=base+(k+1)%N;idx.push(i-N,j-N,j,i-N,j,i)}
   }
  }
  for(let k=1;k<N-1;k++){let i=p.length/3-N;idx.push(0,k+1,k,i,i+k,i+k+1)}
  return add(geom(p,idx),mat,parent)
 }
 // Vertical fin, swept accent and rudder.
 foil([[0,1.19,7.4,17.31,.255],[0,2.1,9.37,17.46,.255],[0,2.65,10.68,17.55,.226],[0,7.45,15,18.38,.103],[0,7.65,15.29,18.41,.085],[0,7.69,15.43,18.36,.051]],navy,true);
 for(let s of [-1,1]){
  const finBand=[[.211,1.67,14,15.26],[.181,2.68,14.71,15.96],[.092,7.61,17.15,18.17]];
  const pts=finBand.flatMap(([w,y,a,b])=>[s*w,y,a,s*w*.8,y,b]);
  add(geom(pts,[0,1,2,1,3,2,2,3,4,3,5,4]),azure);
 }

 function engine(s){
  const x=s*5.84,y=-1.93;
  const ring=(rows,m)=>shell(rows,m,x,y);
  // Pylon joins the intake cowl to the wing spar.
  foil([[x,-1.12,-4.07,1.62,.245],[x,-.68,-3.52,1.95,.205],[x,-.22,-1.2,1.4,.135]],wing);
  ring([[-4.78,1.27],[-4.44,1.35],[-3.67,1.385],[-2.4,1.35]],navy);
  ring([[-2.41,1.32],[-1.58,1.14]],black);
  for(let i=0;i<6;i++)ring([[-2.4+i*.117,1.338-i*.026],[-2.376+i*.117,1.33-i*.026]],titanium);
  const sleeve=new T.Group();body.add(sleeve);mount=sleeve;
  ring([[-2.4,1.35],[-2.28,1.34],[-1.46,1.20],[-1.21,1.12]],navy);
  ring([[-1.21,1.122],[-1.12,1.08],[-1.11,.72]],alloy);
  mount=body;
  moving.push(f=>sleeve.position.z=.71*f.reverse);
  ring([[-4.66,1.31],[-4.54,1.343]],azure);
  ring([[-4.79,1.273],[-4.91,1.224],[-4.94,1.17],[-4.9,1.12],[-4.73,1.089],[-4.56,1.08]],alloy);
  ring([[-4.56,1.08],[-4.28,1.06]],titanium);
  ring([[-2.4,1.354],[-2.37,1.351]],titanium);
  
  ring([[-1.1,.94],[-1.1,.002]],black);
  ring([[-1.11,.794],[-.67,.72],[.39,.53],[.4,.45]],titanium);
  ring([[.4,.46],[.4,.002]],black);
  ring([[.38,.31],[.89,.06],[.91,.001]],alloy);
  orb(x,y,-4.22,1.095,1.095,.08,black);
  const rotor=new T.Group();body.add(rotor);rotor.position.set(x,y,-4.37);
  let p=[],idx=[];
  for(let i=0;i<22;i++){
   let k=p.length/3;
   for(const [r,b,z] of [[.17,0,0],[.54,.17,.025],[.9,.28,.018],[1.063,.26,.039]]){
    for(let j=0;j<2;j++){
     const a=i*2*pi/22+b+j*.227;
     p.push(r*Math.cos(a),r*Math.sin(a),z+j*.069)
    }
   }
   for(let j=k;j<k+6;j+=2)idx.push(j,j+1,j+2,j+1,j+3,j+2)
  }
  add(geom(p,idx),titanium,rotor);
  orb(0,0,0,.244,.244,.326,black,rotor);orb(0,.048,-.319,.031,.041,.01,white,rotor);
  let spin=0,last=0;
  moving.push(f=>{spin=(spin+Math.min(.06,Math.max(0,f.t-last))*(f.end?0:4+.26*Math.max(f.power,89*f.reverse)))%(pi*2);rotor.rotation.z=spin;last=f.t})
 }
 function landingGear(x,z,r,gap,side){
  const y=-4.1+r,main=!!x;
  rod([x,-1.54,z-.05],[x,y+.54,z],main?.148:.104,alloy);
  const leg=new T.Group();body.add(leg);mount=leg;
  moving.push(f=>leg.position.y=f.compression||0);
  rod([x,y+.64,z],[x,y,z],main?.113:.089,titanium);
  rod([x,y+.35,z],[x,y,z],.098,titanium);
  rod([x,y+.59,z],[main?side*1.69:0,-1.78,z+(main?-.78:1.09)],.077,alloy);
  rod([x-gap,y,z],[x+gap,y,z],.123,titanium);
  for(const sign of [-1,1]){
   const cx=x+sign*gap;
   const tyreGeo=new T.TorusGeometry(r*.718,r*.282,14,30);
   const wheel=add(tyreGeo,tyre);wheel.rotation.y=pi/2;wheel.position.set(cx,y,z);wheel.scale.z=1.26;
   rod([cx-r*.26,y,z],[cx+r*.26,y,z],r*.49,alloy);
   orb(cx+sign*r*.27,y,z,r*.055,r*.346,r*.346,titanium);
   orb(cx+sign*r*.31,y,z,r*.064,r*.19,r*.19,alloy);
  }
  mount=body;
 }
 landingGear(0,-13.12,.37,.165,0);
 for(const s of [-1,1]){
  engine(s);landingGear(3.79*s,1.98,.578,.298,s);
  // The root is thick and blends into the belly, the outer wing rises toward the sharklet.
  const stations=[[1.25,-1.08,-4.46,2.98,.39],[2.48,-.95,-3.96,3.10,.356],[6.62,-.44,-1.92,3.58,.241],[12.85,.29,1.21,5.14,.14],[16.88,.84,3.31,6.18,.079],[17.08,.88,3.43,6.21,.07]];
  foil(stations.map(([x,...rest])=>[s*x,...rest]),wing);
  foil([[s*17.04,.87,3.42,6.21,.071],[s*17.32,.99,3.73,6.3,.078],[s*17.51,1.22,4.04,6.39,.071],[s*17.64,1.55,4.43,6.57,.06],[s*17.89,3.08,5.79,7.26,.046],[s*17.9,3.23,6.06,7.3,.028]],navy,true);
  foil([[s*17.49,1.21,4.03,6.41,.081],[s*17.56,1.37,4.22,6.48,.082]],azure,true);
  for(let i=1;i<stations.length;i++){
   const a=stations[i-1],b=stations[i];
   for(let t of [.11,.65]){
    const point=([x,y,z,end,r])=>[s*x,y+r*2*Math.sqrt(t*(1-t))*(1.23-.79*t),z+t*(end-z)];
    rod(point(a),point(b),.013,line)
   }
   const front=([x,y,z,end,r])=>[s*x,y,z+.009];
   rod(front(a),front(b),.029,alloy)
  }
  // Separate hinges follow the sweep and dihedral of each panel.
  function control(a,b,mat,deflection){
   const start=V(s*a[0],a[1],a[2]),end=V(s*b[0],b[1],b[2]),axis=end.clone().sub(start).normalize().multiplyScalar(s);
   const group=new T.Group();group.position.copy(start);body.add(group);
   const panel=foil([a,b].map(([x,y,z,chord])=>[s*x-start.x,y-start.y,z-start.z,z-start.z+chord,.068]),mat,false,group);
   moving.push(f=>group.quaternion.setFromAxisAngle(axis,deflection(f)));
  }
  const flap=()=>.284;
  control([2.13,-.98,3.08,1.45],[6.57,-.47,3.56,1.26],white,flap);
  control([6.67,-.46,3.6,1.26],[12.78,.27,5.14,.9],white,flap);
  control([12.9,.29,5.13,.84],[16.91,.84,6.14,.45],white,f=>-s*f.ail*.36);
  for(const [x,y,z,r] of [[3.64,-1.13,3.35,.18],[7.29,-.68,3.92,.153],[10.4,-.28,4.69,.117],[12.68,.024,5.21,.094]])
   orb(s*x,y,z,r,r*1.06,1.49,white);
  for(let i=0;i<5;i++){
   const spoiler=x=>[x,-.56+(x-3)*.091,(x<6.62?3.58+(x-6.62)*.116:3.58+(x-6.62)*.25)-.9,.877];
   control(spoiler(3+i*1.91),spoiler(4.86+i*1.91),wing,f=>-.89*f.spoiler)
  }
  foil([[s*.72,.84,11.98,15.35,.24],[s*5.96,1.59,15.57,16.74,.085],[s*6.23,1.63,15.89,16.74,.05]],white);
  control([1.04,.88,15.39,1.02],[6.15,1.62,16.75,.49],wing,f=>-f.elev*.34);
 }
 // Batch stationary parts by finish, preserving the articulated surfaces.
 for(const [mat,meshes] of fixed){
  if(meshes.length<2)continue;
  const list=meshes.map(m=>{
   m.updateMatrix();m.geometry.applyMatrix4(m.matrix);m.geometry.deleteAttribute('uv');body.remove(m);return m.geometry
  });
  body.add(new T.Mesh(mergeGeometries(list),mat));
  list.forEach(g=>g.dispose())
 }
 body.userData.move=f=>moving.forEach(fn=>fn(f));
 return body
}
