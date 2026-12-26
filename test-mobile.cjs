const fs=require('fs'),assert=require('node:assert/strict');
const source=fs.readFileSync('main.js','utf8');
function exercise(native){
 const listeners=new Map();
 function target(){return {style:{},classList:{add(){},remove(){}},addEventListener(name,fn){if(!listeners.has(this))listeners.set(this,{});(listeners.get(this)[name]??=[]).push(fn)},emit(name,event){for(const fn of listeners.get(this)?.[name]||[])fn(event)},getBoundingClientRect:()=>({top:0,bottom:100,left:0,height:100,width:100})}}
 const window=target(),els={},$=id=>els[id]??=target(),keys=new Set(),stick={x:0,y:0},mode='fly',f={throttle:45},hud=()=>{},clamp=(n,a,b)=>Math.max(a,Math.min(n,b));
 let braking=false;
 if(native)window.ontouchstart=null;
 const pad=$('stick'),lever=$('lever');
 function point(id,x,y){return {identifier:id,pointerId:id,clientX:x,clientY:y,button:0,pointerType:'touch',cancelable:true,preventDefault(){this.prevented=true}}}
 const fingers=new Map();
 function send(el,name,p){
  fingers.set(p.identifier,p);
  if(name==='end'||name==='cancel')fingers.delete(p.identifier);
  if(native){
   const e={...p,touches:[...fingers.values()],changedTouches:[p]};
   if(name==='start'||name==='move'){el.emit('touch'+name,e);assert(e.prevented)}
   else window.emit('touch'+name,e)
  }else if(name==='start')el.onpointerdown(p);
  else window.emit('pointer'+(name==='end'?'up':name),p)
 }
 eval(source.slice(source.indexOf('const activeDrags='),source.indexOf("bind('trainer'"))+`
 for(let n=0;n<15;n++){
 send(pad,'start',point(0,100,50));send(lever,'start',point(7,0,30));
 assert.equal(stick.x,1);assert.equal(f.throttle,70);
 for(let i=0;i<250;i++)send(pad,'move',point(0,-100,50));
 assert.equal(stick.x,-1);send(lever,'move',point(7,0,130));assert(braking);assert.equal(f.throttle,0);
 send(lever,'move',point(7,0,20));assert(!braking);assert.equal(f.throttle,80);
 send(pad,'cancel',point(0,0,0));assert.equal(stick.x,0);
 send(lever,'move',point(7,0,145));assert(braking);
 send(lever,'end',point(7,0,145));assert(!braking);assert.equal(activeDrags.size,0);
 }
 send(pad,'start',point(2,90,50));send(lever,'start',point(3,0,135));
 window.emit('pagehide');assert.equal(stick.x,0);assert(!braking);
 pad.onpointerdown({...point(8,99,50),pointerType:'mouse'});assert.equal(stick.x,1);
 window.emit('pointermove',{...point(8,99,50),pointerType:'mouse',buttons:0});assert.equal(stick.x,0);
 `)
}
exercise(true);exercise(false);
console.log('Dual touch, long drag, throttle / brake, cancellation, release, mouse fallback OK')
