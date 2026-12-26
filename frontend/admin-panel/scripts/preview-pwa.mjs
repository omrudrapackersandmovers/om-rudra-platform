// Local-only browser review fixture. It cannot access real customer data or send pushes.
import http from "node:http";
import { readFile, stat } from "node:fs/promises";
import path from "node:path";
const root = path.resolve(".pwa-preview");
const send = (res, body, status=200) => {res.writeHead(status,{"Content-Type":"application/json"});res.end(JSON.stringify(body));};
const server=http.createServer(async(req,res)=>{
  const url=new URL(req.url,"http://127.0.0.1:4175");
  if(url.pathname.startsWith("/api/admin")){
    const route=url.pathname.slice("/api/admin".length);
    if(route==="/auth/login"){req.resume();return send(res,{token:"local-preview-session",admin:{id:1,username:"Mobile preview"}});}
    if(route==="/settings")return send(res,{settings:{name:"Om Rudra Packers and Movers",phone:"",email:""}});
    if(req.headers.authorization!=="Bearer local-preview-session")return send(res,{error:"Preview sign-in required"},401);
    if(route==="/auth/me")return send(res,{admin:{id:1,username:"Mobile preview"}});
    if(route==="/push/config")return send(res,{configured:false,publicKey:null});
    if(route==="/settings")return send(res,{settings:{name:"Om Rudra Packers and Movers",phone:"",email:""}});
    if(route.startsWith("/leads"))return send(res,{leads:[]});
    if(route.startsWith("/jobs"))return send(res,{jobs:[]});
    if(route.startsWith("/quotations"))return send(res,{quotations:[]});
    return send(res,{});
  }
  try{
    let file=path.resolve(root,"."+decodeURIComponent(url.pathname));
    if(!file.startsWith(root+path.sep)&&file!==root)throw new Error("Invalid path");
    try{if((await stat(file)).isDirectory())file=path.join(file,"index.html");}catch{file=path.join(root,"index.html");}
    const mime={".html":"text/html",".js":"text/javascript",".css":"text/css",".json":"application/json",".webmanifest":"application/manifest+json",".png":"image/png",".svg":"image/svg+xml",".ico":"image/x-icon"};
    res.writeHead(200,{"Content-Type":mime[path.extname(file)]||"application/octet-stream","Cache-Control":"no-store"});res.end(await readFile(file));
  }catch{res.writeHead(404);res.end("Not found");}
});server.listen(4175,"127.0.0.1",()=>console.log("Local PWA review at http://127.0.0.1:4175 — fake records only."));
