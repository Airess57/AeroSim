import {DB} from './test-board.mjs';
import {createServer} from 'node:http';
import worker from './dist/server/index.js';
createServer(async(req,res)=>{
 const body=[];for await(const c of req)body.push(c);
 const r=await worker.fetch(new Request('http://127.0.0.1:8482'+req.url,{method:req.method,headers:req.headers,body:body.length?Buffer.concat(body):undefined}),{DB});
 res.writeHead(r.status,Object.fromEntries(r.headers));res.end(Buffer.from(await r.arrayBuffer()))
}).listen(8482,'127.0.0.1',()=>console.log('http://127.0.0.1:8482/'))
