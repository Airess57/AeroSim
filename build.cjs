const fs=require('fs'), esbuild=require('esbuild');
require('./obstacles.cjs');
const read=p=>fs.readFileSync(p,'utf8');
const url=(p,m)=>'data:'+m+';base64,'+fs.readFileSync(p).toString('base64');
const roots=['node_modules/@fontsource-variable/manrope','node_modules/@fontsource/barlow-condensed'];
let css='';
for(let i=0;i<2;i++) for(const lang of ['latin','latin-ext']){
const name=i?'barlow-condensed-'+lang+'-700-italic':'manrope-'+lang+'-wght-normal';
css+='@font-face{font-family:'+(i?'Display':'Text')+';font-weight:'+(i?'700':'200 800')+';font-style:'+(i?'italic':'normal')+';src:url('+url(roots[i]+'/files/'+name+'.woff2','font/woff2')+') format("woff2");'+(lang==='latin-ext'?'unicode-range:U+0100-02FF,U+1E00-1EFF;':'')+'}';
}
for(const lang of ['latin','latin-ext']){
 css+='@font-face{font-family:Score;font-weight:700;src:url('+url(roots[1]+'/files/barlow-condensed-'+lang+'-700-normal.woff2','font/woff2')+') format("woff2");'+(lang==='latin-ext'?'unicode-range:U+0100-02FF,U+1E00-1EFF;':'')+'}';
}
const audio=Object.fromEntries(fs.readdirSync('assets').filter(x=>x.endsWith('.wav')).map(x=>[x.slice(0,-4),fs.readFileSync('assets/'+x).toString('base64')]));
fs.mkdirSync('dist',{recursive:true});fs.writeFileSync('dist/audio.json',JSON.stringify(audio));
const js=esbuild.buildSync({entryPoints:['main.js'],alias:{'recorded-sounds':'./dist/audio.json'},bundle:true,format:'iife',minify:true,write:false,target:'es2020'}).outputFiles[0].text;
const page=read('page.html').replace('FLIGHT_STYLE',read('flight.css')+read('maps.css').replace('BASE_ART',url('base.jpg','image/jpeg')).replace('MAP_ART',url('map.jpg','image/jpeg'))+read('hangar.css').replace('FALCON_ART',url('falcon.jpg','image/jpeg')).replace('GULF_ART',url('gulf.jpg','image/jpeg'))).replace('FONTS',css).replace('JET_ART',url('airbus.png','image/png')).replace('HERO',url('hero.png','image/png')).replace('CODE',()=>js.replaceAll('</script','<\\/script'))+'\n<!--'+[...roots,'node_modules/three'].map(d=>read(d+'/LICENSE')).join('\n').replaceAll('--','—')+'-->';
fs.mkdirSync('dist',{recursive:true});fs.writeFileSync('dist/index.html',page);
