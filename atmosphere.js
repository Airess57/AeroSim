// Coordinates in each 768 x 341 panel of the landscape sheet.
const strips=[
 [[434,340,648,122],[609,340,664,122]],
 [[207,259,640,98],[283,258,654,98]],
 [[221,234,496,111],[279,234,511,111]],
 [[226,248,500,112],[300,248,514,112]],
 [[327,337,699,82],[437,337,713,82]],
 [[228,310,630,94],[339,310,650,94]],
 [[437,187,258,75],[454,187,268,75]]
];
export function atmosphere(canvas){
 const g=canvas.getContext('2d'),dots=Array.from({length:350},()=>[Math.random(),Math.random(),Math.random()]);
 let state,frame,last=0,elapsed=0;
 function tick(now){
  if(!state)return;
  if(now-last>=33){elapsed+=Math.min(.08,(now-last)/1000);last=now;paint()}
  frame=requestAnimationFrame(tick)
 }
 function paint(){
  const {map,clock,precip,wind}=state,w=canvas.width,h=canvas.height;
  const night=clock===2,day=clock===0;
  g.clearRect(0,0,w,h);
  if(!day){
   g.save();g.scale(w/768,h/341);
   if(night&&!precip){
    for(const [x,y,k] of dots){if(y>.10)continue;g.fillStyle='rgba(236,246,255,'+(.28+.7*k)+')';g.fillRect(x*768,y*341,1,1)}
   }
   g.shadowBlur=5;g.shadowColor='#ffca71';
   for(const [x,y,X,Y] of strips[map===8?6:map===7?3:map-1]){
    for(let i=0;i<=25;i++){
     const t=i/(11+.56*i),r=1.55-t*1.02;
     g.fillStyle=i===0?'#60ffac':i===25?'#ff5446':'#fff4d2';
     g.beginPath();g.arc(x+(X-x)*t,y+(Y-y)*t,r,0,7);g.fill()
    }
   }
   g.restore()
  }
  const snow=precip===2;
  if(!precip&&!wind)return;
  g.lineCap='round';g.strokeStyle='#def3ff';g.fillStyle='#f8fdff';
  for(const [x,y,k] of dots){
   if(!precip&&k>.085)continue;
   const speed=.5+k;
   const a=((x+elapsed*wind*.012*speed)%1)*w;
   const b=((y+elapsed*(snow?.19:precip?1.3:0)*speed)%1)*h;
   g.globalAlpha=precip?.26+.48*k:.23;
   g.beginPath();
   if(snow){g.arc(a+Math.sin(elapsed*2+x*20)*5,b,1+k*3,0,7);g.fill()}
   else{g.lineWidth=precip?1.4:2;g.moveTo(a,b);g.lineTo(a+(precip?wind*.45:wind*3)*speed,b+(precip?24*speed:0));g.stroke()}
  }
  g.globalAlpha=1
 }
 return next=>{
  cancelAnimationFrame(frame);state=next;
  if(!state)return;
  paint();
  if((state.wind||state.precip)&&!matchMedia('(prefers-reduced-motion: reduce)').matches)frame=requestAnimationFrame(tick)
 }
}
