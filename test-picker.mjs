import {modes} from './modes.js'
import assert from 'node:assert/strict'
class E{
 children=[];style={};dataset={};
 replaceChildren(){this.children=[]}
 append(e){this.children.push(e)}
 insertBefore(e,b){this.children.splice(this.children.indexOf(b),0,e)}
 get lastChild(){return this.children.at(-1)}
 focus(){}setAttribute(k,v){this[k]=v}
 getContext(){return new Proxy({},{get:()=>()=>{}})}
 showModal(){this.open=true}close(){this.open=false}
}
globalThis.document={body:new E(),createElement:()=>new E()}
globalThis.cancelAnimationFrame=()=>{}
globalThis.matchMedia=()=>({matches:true})
for(const fighter of [false,true])for(const en of [0,1]){
 let result;
 const picker=modes((a,b)=>en?b:a,v=>result=v,()=>fighter)
 picker.show()
 const p=document.body.lastChild,[head,cards,hero,opts,next]=p.children
 assert(hero.hidden&&opts.hidden&&next.hidden)
 assert.equal(cards.children.length,fighter?9:8);if(fighter)assert.equal(picker.resolve().map,8);
 for(let map=0;map<cards.children.length;map++){
 cards.children[map].onclick()
 assert(!hero.hidden&&!opts.hidden&&cards.hidden)
 for(let time=0;time<5;time++)for(let rain=0;rain<4;rain++)for(let wind=0;wind<3;wind++){
 ;[time,rain,wind].forEach((v,i)=>opts.children[i].children[1].children[v].onclick())
 if(time)assert.equal(hero.dataset.time,['','dawn','day','dusk','night'][time])
 if(rain)assert.equal(hero.dataset.rain,rain-1)
 assert.equal(opts.lastChild.lastChild.hidden,wind!==2)
 }
 head.lastChild.onclick();assert(!cards.hidden&&hero.hidden&&opts.hidden)
 }
 cards.children[1].onclick();next.onclick();assert.deepEqual(result,{map:1,clock:2,precip:2,wind:9})
}
console.log('2040 combinations, back and flight settings passed')
