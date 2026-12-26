require('./build.cjs');
const fs=require('fs');
fs.mkdirSync('dist/.openai',{recursive:true});
if(fs.existsSync('.openai/hosting.json')) fs.copyFileSync('.openai/hosting.json','dist/.openai/hosting.json');
require('esbuild').buildSync({entryPoints:['worker.js'],loader:{'.html':'text'},bundle:true,format:'esm',outfile:'dist/server/index.js',target:'es2022'});
fs.unlinkSync('dist/index.html')

