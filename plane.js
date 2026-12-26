import * as T from 'three';
export function aircraft(){
 const body=new T.Group(),white=0xf5f4ec,blue=0x102852,gold=0xffae16,black=0x1d2329,glass=0x294059;
 const materials=new Map(),legs=[],gear=new T.Group();body.add(gear);let mount=body;
 function mesh(geo,color){
 if(!materials.has(color))materials.set(color,new T.MeshStandardMaterial({color,roughness:.47,metalness:.12,side:T.DoubleSide}));
 const m=new T.Mesh(geo,materials.get(color));mount.add(m);return m
 }
 function model(points,faces,col,smooth=false){
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(points.flat(),3));g.setIndex(faces);
 const a=smooth?g:g.toNonIndexed();a.computeVertexNormals();return mesh(a,col)
 }
 function ell(x,y,z,w,h,l,col){const m=mesh(new T.SphereGeometry(1,24,14),col);m.position.set(x,y,z);m.scale.set(w,h,l);return m}
 function rod(a,b,r,col){
 const start=new T.Vector3(...a),end=new T.Vector3(...b),diff=end.clone().sub(start);
 const m=mesh(new T.CylinderGeometry(r,r,diff.length(),10),col);m.position.copy(start).lerp(end,.5);
 m.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),diff.normalize());return m
 }
 const stations=[[-3.04,.28,.27,-.07],[-2.85,.48,.42,-.08],[-1.53,.56,.49,-.07],[-.92,.64,.73,.1],[.31,.64,.76,.11],[1.35,.54,.49,.025],[2.1,.41,.365,.04],[4.25,.16,.175,.18],[4.78,.08,.095,.21]];
 // Longitudinal panels around the fuselage, including the glazing and gold trim.
 function band(lo,hi,color,start=0,end=8){
 const points=[],faces=[],n=16;
 for(let i=start;i<=end;i++){
 const [z,w,h,y]=stations[i];
 for(let j=0;j<=n;j++){
 let a=lo+(hi-lo)*j/n;
 points.push([w*Math.sin(a),y+h*Math.cos(a),z]);
 if(i>start&&j>0){const k=points.length-1;faces.push(k-n-2,k-n-1,k,k-n-2,k,k-1)}
 }}
 model(points,faces,color,true)
 }
 band(1.92,2*Math.PI-1.92,blue);
 for(let s of [-1,1]){
 band(1.78*s,1.92*s,gold);
 band(1.35*s,1.78*s,white);
 band(0,1.35*s,white,0,2);band(0,1.35*s,glass,2,5);band(0,1.35*s,white,5,8);
 rod([s*.55,.18,-1.54],[s*.64,.27,.4],.04,white);rod([s*.635,.23,-.72],[s*.36,.8,-.72],.036,white);
 rod([s*.637,.25,.25],[s*.4,.82,.25],.043,white);rod([s*.53,.12,1.35],[s*.44,.71,.36],.04,white);
 rod([s*.52,.15,1.35],[0,.53,1.35],.031,white);
 rod([s*.545,-.32,-.62],[s*3.68,.79,-.19],.045,white);
 const strut=new T.Group();gear.add(strut);legs.push({strut,s});mount=strut;
 rod([s*.46,-.28,.04],[s*1.15,-1.03,.38],.061,white);
 for(let j=0;j<2;j++)ell(s*1.15,-1.02,.38,j?.107:.09,j?.101:.23,j?.101:.23,j?white:black);
 ell(s*1.15,-.935,.36,.124,.164,.39,white);mount=body;
 }
 function wing(s,span,y,z,depth,color){
 const points=[],faces=[],n=18;
 for(let [r,w] of [[0,1],[.58,.98],[.98,.74],[1,.62]]){
 for(let j=0;j<=n;j++){
 let a=j*2*Math.PI/n;
 points.push([s*span*r,y+r*span*.022+depth*.059*Math.sin(a)*w,z+depth*(.49*Math.cos(a)*w+r*.115)]);
 if(r>0&&j>0){let k=points.length-1;faces.push(k-n-2,k-n-1,k,k-n-2,k,k-1)}
 }}
 model(points,faces,color,true)
 }
 for(let s of [-1,1]){
 for(let i=0;i<2;i++){
 rod([s*.06,.198+i*.025,4.66],[s*1.82,.293+i*.025,4.5],.012,i?gold:blue)
 }
 wing(s,5.5,.82,-.27,1.62,white);wing(s,1.94,.265,4.08,.96,white);
 ell(s*5.49,.938,-.08,.066,.075,.51,blue);ell(s*5.51,.94,.12,.047,.052,.098,s===1?0x14ec93:0xff2810);
 rod([s*5.19,.99,-.625],[s*5.19,.99,.452],.028,gold);
 rod([s*4.99,.987,-.625],[s*4.99,.987,.452],.064,blue);
 rod([s*.74,.874,.36],[s*3.12,.928,.4],.01,0x939ca2);rod([s*3.13,.936,.4],[s*5.27,.974,.36],.011,0x83909b);
 rod([s*.23,.307,4.34],[s*1.83,.347,4.45],.009,0x68717b)
 }
 function fin(y1,y2,a,b,c,d,w,k,col){
 let pts=[];for(let s of [-1,1])pts.push([s*w,y1,a],[s*w,y1,b],[s*k,y2,d],[s*k,y2,c]);
 model(pts,[0,1,2,0,2,3,4,5,6,4,6,7,3,2,6,3,6,7,0,3,7,0,7,4,1,5,6,1,6,2],col)
 }
 fin(.21,.55,2.84,4.74,3.66,4.78,.105,.09,white);
 fin(.55,1.66,3.66,4.78,4.23,4.9,.09,.045,blue);
 fin(1.66,1.86,4.23,4.9,4.31,4.925,.045,.034,gold);
 ell(0,1.891,4.73,.048,.049,.086,0xff2200);
 mount=gear;rod([0,-.27,-2.32],[0,-1.066,-2.22],.05,white);ell(0,-1.06,-2.22,.084,.19,.19,black);mount=body;
 ell(0,-.06,-3.13,.25,.25,.35,white);body.userData.prop=ell(0,-.06,-3.15,.07,.99,.02,black);
 const surfaces=[];
 for(const s of [-1,1]){
  const ail=mesh(new T.BoxGeometry(1.84,.041,.32),0xc6d3de);
  ail.position.set(s*4.13,.91,.46);
  const tail=mesh(new T.BoxGeometry(1.43,.032,.24),0xe0e5ed);
  tail.position.set(s*1.01,.285,4.622);
  const flap=mesh(new T.BoxGeometry(2.34,.055,.34),0xcad2dc);flap.position.set(s*1.97,.815,.59);flap.rotation.x=.38;
  surfaces.push(f=>{ail.rotation.x=-s*f.ail*.32;ail.position.y=.91-.13*Math.sin(ail.rotation.x);tail.rotation.x=-f.elev*.34;tail.position.y=.285-.12*Math.sin(tail.rotation.x)})
 }
 body.userData.move=f=>{gear.visible=!!f.brokenSide||!f.skid||f.t-f.touch.t<.16;gear.position.y=f.compression||0;
  const k=f.collapse||0;
  for(const {strut,s} of legs){
   strut.visible=!f.brokenSide||s!==f.brokenSide||f.t-f.touch.t<.16;
   strut.scale.y=f.flat===s?.88:1;
   const a=f.brokenSide&&s!==f.brokenSide?0:k*.86;
   strut.rotation.z=s*a;
   strut.position.set(s*(1.15+.44*k-1.15*Math.cos(a)-1.02*Math.sin(a)),-1.02-1.15*Math.sin(a)+1.02*Math.cos(a),k*.42)
  }surfaces.forEach(fn=>fn(f));if(!f.end)body.userData.prop.rotation.z=f.t*64};
 return body
}
