import {board} from './board.mjs';
import html from './dist/index.html';
export default {async fetch(request,env){
 const path=new URL(request.url).pathname;
 if(path==='/api/board')return board(request,env.DB);
 if(path!=='/'&&path!=='/index.html')return new Response('Not found',{status:404});
 return new Response(html,{headers:{'content-type':'text/html; charset=utf-8','cache-control':'no-cache'}})
}}
