import * as T from 'three';
// Cockpit kept in its own near-field pass so the distant terrain retains depth precision.
export function cockpit(j){
 const scene=new T.Scene(),cam=new T.PerspectiveCamera(43.6,1,.05,12),panel=new T.Group();
 cam.position.z=5;scene.add(panel,new T.HemisphereLight(0xf4f9ff,0x48566a,1.7));
 const key=new T.DirectionalLight(0xfff2dc,1.8);key.position.set(-4,5,4);scene.add(key);
 const charcoal=0x151c24,base=j===3?0x2a3036:j===2?0x343641:j?0x465d75:0x706c61;
 function box(x,y,z,w,h,d,color,parent=panel){
  const o=new T.Mesh(new T.BoxGeometry(w,h,d),new T.MeshStandardMaterial({color,roughness:.64}));
  parent.add(o);o.position.set(x,y,z);return o
 }
 box(0,-1.73,-.24,15,1.38,.36,base);
 box(0,-1.04,-.13,15,.10,.56,charcoal);
 box(0,-.98,-.25,15,.032,.36,base);
 const posts=[];
 for(const s of [-1,1]){
  const p=box(0,.6,-.35,j?.17:.093,4.8,.36,base,scene);
  p.rotation.z=s*(j===2?.33:j?.23:.14);p.visible=j!==3;posts.push(p);
  box(s*2,-1.44,0,.42,.6,.14,charcoal);
  for(let n=0;n<3;n++)box(s*2,-1.26-n*.17,.09,.29,.078,.06,[0x72b2c5,0x59b891,0xd8a052][n])
 }
 const helm=new T.Group();panel.add(helm);
 helm.position.set(j===3?1.79:j===true?-1.79:0,-1.77,.47);
 if(j===true||j===3){
  box(0,0,0,.12,.55,.15,charcoal,helm);box(.03,.28,0,.075,.058,.12,0xc34634,helm)
 }else{
  box(0,-.07,0,1,.092,.13,charcoal,helm);
  box(0,-.07,0,.24,.18,.18,base,helm);
  for(const s of [-1,1])box(.47*s,.014,0,.105,.27,.14,charcoal,helm).rotation.z=-s*.18
 }
 const screens=[];
 const n=j===2?4:j?3:5,w=j===2?.84:j?1.09:.635;
 for(let i=0;i<n;i++){
  const x=(i-(n-1)/2)*(w+.056),h=j?.70:.63;
  const canvas=document.createElement('canvas');canvas.width=Math.round(w*360);canvas.height=Math.round(h*360);
  const map=new T.CanvasTexture(canvas);map.colorSpace=T.SRGBColorSpace;map.generateMipmaps=false;map.minFilter=T.LinearFilter;
  const face=new T.Mesh(j?new T.PlaneGeometry(w,h):new T.CircleGeometry(.31,48),new T.MeshBasicMaterial({map}));
  face.position.set(x,-1.49,.022);panel.add(face);
  box(x,-1.49,-.025,w+.042,h+.05,.08,charcoal);
  const knob=new T.Mesh(new T.CylinderGeometry(.033,.037,.07,16),new T.MeshStandardMaterial({color:0xaeb7bf}));
  knob.position.set(x+w*.43,-1.49-h*.42,.06);knob.rotation.x=Math.PI/2;panel.add(knob);
  screens.push([canvas.getContext('2d'),map])
 }
 function refresh(f){
  const speed=Math.round(f.v*1.944),alt=Math.round(f.h*3.281),vs=Math.round(f.vy*196.85),power=Math.round(f.power);
  const track=Math.round(f.heading??(90+Math.atan2(f.vx,Math.max(1,f.v))*57.3));
  const white='#eef6ff',green='#72ffb1',blue='#70ddff';
  screens.forEach(([c,map],i)=>{
   const w=c.canvas.width,h=c.canvas.height;
   c.setTransform(1,0,0,1,w/2,h/2);c.fillStyle='#07111b';c.fillRect(-w/2,-h/2,w,h);
   const text=(v,x,y,size=20,col=white)=>{c.fillStyle=col;c.font='bold '+size+'px monospace';c.textAlign='center';c.fillText(v,x,y)};
   const bar=(x,y,a,b,col=white)=>{c.fillStyle=col;c.fillRect(x,y,a,b)};
   if(i===(j?0:2)){
    c.save();c.rotate(-f.roll);c.translate(0,f.pitch*360);
    bar(-350,-400,700,400,'#25689f');bar(-350,0,700,400,'#98592f');bar(-350,-1,700,3);
    for(let k=-3;k<=3;k++)if(k)bar(-22,k*31,44,2);c.restore();
    for(let s of [-1,1])bar(s*36-24,-2,48,5,'#ffdf4f');
    if(j)for(const s of [-1,1]){bar(s*w*.375-37,-22,74,42,'#081523');text(s<0?speed:alt,s*w*.375,9,26,green)}
    text(track+'°',0,-h*.35,20);
   }else if(j&&i===1){
    c.save();c.rotate((90-track)*.01745);
    for(let r of [55,92]){c.beginPath();c.arc(0,0,r,0,Math.PI*2);c.strokeStyle='#4c687e';c.lineWidth=2;c.stroke()}
    bar(-f.x*1.6,-99,4,186,'#ee82ff');c.restore();
    text('✈',0,13,36);text('RWY 09',0,-93,21,blue);text(Math.abs(Math.round(f.s))+' M',0,75,23,green)
   }else if(j){
    const systems=i===3;
    text(systems?'LANDING':'ENG  N1',0,-87,23,blue);
    const value=systems?f.gear:power/100;
    c.beginPath();c.arc(0,0,64,Math.PI*.78,Math.PI*(.78+1.44*value));c.strokeStyle=green;c.lineWidth=8;c.stroke();
    text(Math.round(value*100)+'%',0,10,32);text(systems?(f.gear===1?'DOWN':'GEAR'):vs+' FPM',0,76,23,green)
   }else{
    const v=[speed,alt,0,vs,power][i],a=v/[160,1000,1,4000,100][i];
    for(let k=0;k<40;k++){c.save();c.rotate(k*Math.PI/20);bar(-1,-103,3,k%5?7:15);c.restore()}
    text(['KTS','FT','','FPM','PWR'][i],0,-49,19,blue);text(v,0,61,25);
    c.save();c.rotate(a*Math.PI*2);bar(-2,-84,5,93,'#ffd485');c.restore()
   }
   map.needsUpdate=true
  })
 }
 let last=-1;
 return (renderer,f,aspect)=>{
  if(Math.abs(last-f.t)>.045){refresh(f);last=f.t}
  cam.aspect=aspect;cam.updateProjectionMatrix();
  panel.scale.x=Math.min(1,aspect*.95);
  posts.forEach((p,i)=>p.position.x=(i?1:-1)*aspect*1.77);
  helm.rotation.z=-f.ail*.6;helm.position.z=.45+f.elev*.095;
  const auto=renderer.autoClear;renderer.autoClear=false;renderer.clearDepth();renderer.render(scene,cam);renderer.autoClear=auto
 }
}
