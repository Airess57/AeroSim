const fs=require('fs'),assert=require('node:assert/strict'),T=require('three')
const src=fs.readFileSync('world.js','utf8')
const clamp=(x,a,b)=>Math.max(a,Math.min(x,b)),groundMaterial=()=>new T.MeshBasicMaterial()
eval(src.slice(src.indexOf('const C='),src.indexOf('export function createWorld'))+`
for(let i=1;i<=7;i++){
 let tiles=[];valley(new T.Scene(),{},tiles,i);assert.equal(tiles.length,3);
 for(let tile of tiles)for(let attribute of Object.values(tile.geometry.attributes))assert(attribute.array.every(Number.isFinite))
 console.log('Map',i,tiles.map(t=>t.geometry.attributes.position.count))
}
`)
