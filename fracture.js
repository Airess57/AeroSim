import * as T from 'three';
// Split at the outer spar in body coordinates. Keep original materials for restart.
export function fracture(renderer){
 let active,parts=[];
 function reset(){
  for(const [mesh,original,tip] of parts){
   mesh.material.dispose();mesh.material=original;
   tip.removeFromParent();tip.material.dispose()
  }
  parts=[];active=null;renderer.localClippingEnabled=false
 }
 return (plane,f,time)=>{
  if(active&&(plane!==active||f.end!=='wing'))reset();
  if(f.end!=='wing')return;
  const side=f.strike?.side||Math.sign(f.roll)||1;
  const cut=f.jet===3?2.86:f.jet===2?7.2:f.jet?9.5:2.6;
  plane.updateWorldMatrix(true,true);
  const inverse=plane.matrixWorld.clone().invert();
  if(!active){
   renderer.localClippingEnabled=true;active=plane;
   plane.traverse(m=>{
    if(!m.isMesh||!m.visible||Array.isArray(m.material))return;
    const rel=inverse.clone().multiply(m.matrixWorld);
    if(!m.geometry.boundingBox)m.geometry.computeBoundingBox();
    const b=m.geometry.boundingBox.clone().applyMatrix4(rel);
    if((side>0?b.max.x:-b.min.x)<cut)return;
    const mat=m.material,tip=new T.Mesh(m.geometry,mat.clone());
    m.material=mat.clone();tip.matrixAutoUpdate=false;
    for(const o of [m,tip])o.material.clippingPlanes=[new T.Plane()];
    parts.push([m,mat,tip])
   });
   for(const p of parts)plane.add(p[2])
  }
  const k=1-Math.exp(-Math.max(0,time)*4);
  const hinge=new T.Matrix4().makeTranslation(side*(cut+k*.48),-.42*k,cut*.47+k*cut*.43)
   .multiply(new T.Matrix4().makeRotationY(-side*k*.94))
   .multiply(new T.Matrix4().makeRotationZ(side*.52*k))
   .multiply(new T.Matrix4().makeTranslation(-side*cut,0,-cut*.47));
  const section=new T.Plane(new T.Vector3(-side,0,0),cut);
  const detached=plane.matrixWorld.clone().multiply(hinge);
  for(const [m,,tip] of parts){
   m.material.clippingPlanes[0].copy(section).applyMatrix4(plane.matrixWorld);
   tip.matrix.copy(hinge).multiply(inverse).multiply(m.matrixWorld);tip.matrixWorldNeedsUpdate=true;
   tip.material.clippingPlanes[0].copy(section).negate().applyMatrix4(detached)
  }
 }
}
