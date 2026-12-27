const assert=require('node:assert/strict'),src=require('fs').readFileSync('main.js','utf8');
const window=new EventTarget(),surface=Object.assign(new EventTarget(),{clientWidth:400,setPointerCapture(){},closest(){return null}});
const clamp=(x,a,b)=>Math.max(a,Math.min(x,b));
const orbit=eval(src.slice(src.indexOf('function replayOrbit('),src.indexOf('let activeOrbit;'))+';replayOrbit(surface,()=>0)');
function send(type,id,x,y=20,more={}){
 surface.dispatchEvent(Object.assign(new Event(type),{pointerId:id,button:0,buttons:1,pointerType:'touch',clientX:x,clientY:y,...more}))
}
send('pointerdown',1,0);send('pointermove',1,400,20,{pointerType:'mouse'});
assert(Math.abs(orbit.pose.az+2*Math.PI)<1e-6);
send('pointerup',1,400);send('wheel',0,0,0,{deltaY:-100});assert(orbit.pose.zoom<1);
orbit.reset();
send('pointerdown',1,50);send('pointerdown',2,150);
send('pointermove',2,250);assert.equal(orbit.pose.zoom,.5);
send('pointermove',2,100);assert.equal(orbit.pose.zoom,2);
send('pointercancel',2,100);send('pointermove',1,100,100);assert(orbit.pose.el>.23);
send('lostpointercapture',1,100);const az=orbit.pose.az;send('pointermove',1,190);assert.equal(orbit.pose.az,az);
orbit.reset();orbit.dispose();send('pointerdown',1,200);send('pointermove',1,250);assert.equal(orbit.pose,null);
const free=eval(src.slice(src.indexOf('function replayOrbit('),src.indexOf('let activeOrbit;'))+';replayOrbit(surface,()=>0,0)');
send('pointerdown',3,0);send('pointermove',3,200);assert.equal(free.pose.el,0);assert.equal(free.pose.az,-Math.PI);
send('pointerdown',4,300);send('pointermove',4,400);assert.equal(free.pose.zoom,.5);
free.dispose();
console.log('360 drag, wheel, pinch, finger release and replay cleanup passed');
