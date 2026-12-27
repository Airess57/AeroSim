import * as T from 'three';

// A repeatable, trilinearly sampled density volume shared by all flight conditions.
function densityVolume(){
 const n=64, data=new Uint8Array(n*n*n),field=new Float32Array(data.length);
 let seed=2027;
 for(let size=4;size<=64;size*=2){
  const v=Float32Array.from({length:size**3},()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296));
  const mask=size-1,lerp=(a,b,f)=>a+(b-a)*f;
  const at=(x,y,z)=>v[(x&mask)+size*((y&mask)+size*(z&mask))];
  const fade=t=>t*t*(3-2*t);
  for(let k=0;k<data.length;k++){
   const x=(k%64)*size/n,y=((k>>6)%64)*size/n,z=(k>>12)*size/n;
   const a=x|0,b=y|0,c=z|0,u=fade(x-a),w=fade(y-b);
   const layer=d=>lerp(lerp(at(a,b,d),at(a+1,b,d),u),lerp(at(a,b+1,d),at(a+1,b+1,d),u),w);
   field[k]+=lerp(layer(c),layer(c+1),fade(z-c))*2.04/size
  }
 }
 for(let i=0;i<data.length;i++)data[i]=field[i]*255;
 const t=new T.Data3DTexture(data,n,n,n);
 t.format=T.RedFormat;t.minFilter=t.magFilter=T.LinearFilter;
 t.wrapS=t.wrapT=t.wrapR=T.RepeatWrapping;t.needsUpdate=true;
 return t
}
export function sky(scene,u){
 u.cloudVolume={value:densityVolume()};
 const material=new T.ShaderMaterial({uniforms:u,side:T.BackSide,depthWrite:false,
 vertexShader:`varying vec3 ray;
 void main(){ray=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
 fragmentShader:`uniform float dusk,seconds,weather,windSpeed,samples;
 uniform vec3 solar;uniform highp sampler3D cloudVolume;varying vec3 ray;
 float hash(vec2 p){vec3 p3=fract(vec3(p.xyx)*.1031);p3+=dot(p3,p3.yzx+33.33);return fract((p3.x+p3.y)*p3.z);}
 float field(vec3 p){
  return texture(cloudVolume,p).r*.79+texture(cloudVolume,p*3.43).r*.21;
 }
 void main(){
  vec3 d=normalize(ray);
  bool night=dusk>1.5;
  float y=max(0.,d.y),mu=dot(d,solar),day=max(0.,solar.y);
  // Single scattering approximation. Rayleigh extinction and a forward Mie lobe.
  float path=1./(y+.082);
  vec3 beta=vec3(.052,.118,.246);
  vec3 extinction=exp(-beta*path);
  vec3 sunlight=exp(-beta*.92/(day+.044));
  float mie=.079/pow(max(.018,1.69-1.66*mu),1.5);
  vec3 air=mix(vec3(.36,.44,.63),vec3(.72,.94,1.35),smoothstep(.02,.42,day));
  vec3 color=(1.-extinction)*air*(.68+.32*mu*mu)+extinction*vec3(.022,.102,.255);
  color+=sunlight*(mie*.125+exp(-y*8.)*.31)+vec3(.8,.205,.047)*exp(-day*7.-y*8.);
  color+=mix(vec3(1.,.42,.14),vec3(1.),day)*12.*(1.-smoothstep(.009,.012,length(d-solar)));
  if(night){
   color=mix(vec3(.045,.065,.128),vec3(.002,.004,.018),1.-exp(-y*7.));
   vec2 p=vec2(atan(d.x,-d.z),asin(min(.9999,y)))*115.;
   color+=vec3(.7,.8,1.)*smoothstep(.976,1.,hash(floor(p)))*(1.-smoothstep(.025,.185,length(fract(p)-.5)))*smoothstep(.05,.22,y);
   color+=vec3(.6,.75,1.)*(1.-smoothstep(.01,.012,length(d-solar))+.2*exp(-length(d-solar)*19.));
  }
  float overcast=min(1.,weather);
  color=mix(color,night?vec3(.02,.034,.067):vec3(.28,.34,.43),overcast*.56);
  if(y>.008){
   float trans=1.;vec3 sum=vec3(0.);
   float dz=1./samples;
   vec3 origin=(vec3(cameraPosition.x,min(1100.,cameraPosition.y),cameraPosition.z)+vec3((6.+windSpeed)*seconds,0.,1.4*seconds))*.00023;
   for(int i=0;i<12;i++){
    if(float(i)>=samples||trans<.035)break;
    float h=(float(i)+.5)*dz;
    vec3 p=origin+d*((1450.+740.*h-min(1100.,cameraPosition.y))/max(.04,y))*.00023;
    p.y+=.215*h;
    float v=field(p)-.48+.096*overcast-.39*(h-.49)*(h-.49);
    if(v<.0)continue;
    float a=1.-exp(-v*dz*29./(.54+y));
    float sun=clamp(.57+3.9*(field(p)-field(p+solar*.067)),0.,1.);
    vec3 lit=night?vec3(.033,.05,.097):mix(vec3(.23,.29,.41),vec3(.79,.81,.86)+sunlight*.89,sun);
    if(!night)lit=mix(lit,lit*vec3(1.03,.56,.48),exp(-day*6.));
    sum+=trans*a*lit*(.66+.46*h)*(1.-.45*overcast);trans*=1.-a;
   }
   color=mix(color,color*trans+sum,smoothstep(.012,.13,y));
  }
  gl_FragColor=vec4(color,1.);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
 }`});
 const mesh=new T.Mesh(new T.SphereGeometry(10500,40,25),material);
 mesh.renderOrder=5;scene.add(mesh);return mesh
}

export function sea(scene,u){
 const g=new T.PlaneGeometry(2700,3600,216,288);g.rotateX(-Math.PI/2);
 const mesh=new T.Mesh(g,new T.ShaderMaterial({uniforms:u,side:T.DoubleSide,
 vertexShader:`uniform float seconds,windSpeed,baseMap;
 varying vec3 wp,N;
 void wave(vec2 dir,float lengthWave,float slope,vec2 origin,inout vec3 p,inout vec3 t,inout vec3 b){
  vec2 d=normalize(dir);float k=6.283185/lengthWave;
  float a=slope/k,phase=k*dot(d,origin)-sqrt(9.81*k)*seconds;
  float s=sin(phase),c=cos(phase);
  p+=a*vec3(d.x*c,s,d.y*c);
  vec3 grad=slope*vec3(-d.x*s,c,-d.y*s);
  t+=grad*d.x;b+=grad*d.y;
 }
 void main(){
  vec3 pos=(modelMatrix*vec4(position,1.)).xyz;
  vec2 orig=pos.xz;vec3 t=vec3(1.,0.,0.),b=vec3(0.,0.,1.);
  float shore=(1.-smoothstep(95.,240.,abs(orig.x)))*smoothstep(-1520.,-1250.,orig.y)*(1.-smoothstep(18.,185.,orig.y));
  float scale=(.58+.021*windSpeed)*(1.-shore);
  wave(vec2(.8,-1.),99.,.056*scale,orig,pos,t,b);
  wave(vec2(-.34,-1.),61.,.043*scale,orig,pos,t,b);
  wave(vec2(1.,.23),44.,.036*scale,orig,pos,t,b);
  N=normalize(cross(b,t));wp=pos;
  gl_Position=projectionMatrix*viewMatrix*vec4(pos,1.);
 }`,
 fragmentShader:`uniform vec3 solar;uniform float seconds,dusk,weather,baseMap;
 varying vec3 wp,N;
 void main(){
  vec3 v=normalize(cameraPosition-wp);
  vec2 p=wp.xz;
  float fine=1.-smoothstep(60.,370.,length(cameraPosition-wp));
  vec2 drift=vec2(sin(.082*p.y-.046*p.x+seconds*.69),cos(.053*p.x+.084*p.y+seconds*.84));
  p+=drift*3.4;
  vec2 slope=vec2(sin(p.x*.63+p.y*.13-seconds*2.)+.62*sin(dot(p,vec2(1.4,.6))+seconds*2.2),sin(p.y*.74+p.x*.16+seconds*1.84)+.59*sin(p.x-1.5*p.y+seconds*3.));
  slope=slope*(.19+.81*fine)+.35*drift;
  vec3 n=normalize(N+vec3(slope.x,0.,slope.y)*.068);
  float fres=.67*pow(1.-clamp(dot(n,v),0.,1.),4.);
  float glint=max(0.,dot(reflect(-v,n),solar));
  vec3 deep=mix(vec3(.008,.24,.262),vec3(.012,.081,.117),baseMap);
  vec3 sky=mix(vec3(.34,.59,.79),vec3(.97,.46,.25),min(1.,dusk));
  vec3 c=mix(deep,sky,.08+.65*fres);
  c+=vec3(1.,.81,.55)*(pow(glint,156.)*.66+.14*pow(glint,21.));
  c=mix(c,sky*.9,1.-exp(-length(cameraPosition-wp)*.00052));
  c*=dusk>1.5?vec3(.042,.071,.114):vec3(1.-.29*min(1.,weather));
  if(dusk>1.5)c+=vec3(.34,.43,.57)*pow(glint,117.);
  gl_FragColor=vec4(c,1.);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
 }`}));
 mesh.position.set(0,-3,180);scene.add(mesh);return mesh
}

// Small analytic horizon panorama for roughness-dependent PBR reflections.
export function environment(scene,renderer){
 const pixels=new Uint8Array(256*128*4);
 for(let i=0;i<pixels.length/4;i++){
  let h=(i>>8)/128,x=i%256;
  let sky=h<.5?[78,84,74]:[110,160,211];
  let k=Math.exp(-Math.abs(h-.5)*12),sun=Math.exp(-((x-113)**2+(h*128-85)**2)/58);
  for(let c=0;c<3;c++)pixels[4*i+c]=Math.min(255,sky[c]+k*95+sun*175);
  pixels[4*i+3]=255
 }
 const image=new T.DataTexture(pixels,256,128);image.mapping=T.EquirectangularReflectionMapping;
 image.colorSpace=T.SRGBColorSpace;image.needsUpdate=true;
 const generator=new T.PMREMGenerator(renderer);
 scene.environment=generator.fromEquirectangular(image).texture;generator.dispose();image.dispose()
}
