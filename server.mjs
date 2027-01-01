import {modelAssets} from './tools/mesh-assets.mjs';
import {createServer} from 'node:http';
import {readFile} from 'node:fs/promises';
import {evaluate} from './api/quote.mjs';
import {spawn} from 'node:child_process';
import {fileURLToPath} from 'node:url';
import {retrieve,current,search} from './backend/market.mjs';
import {openStore,lookup} from './backend/store.mjs';
const db=openStore();
const meshes=modelAssets();
const assets=['index.html','style.css','data.js','script.js','pricing.js','logos.js','mesh-worker.js','gear.js','sculpts.js','pickup.js','handover.js','boot.js'];
const port=Number(process.env.PORT||4173);
createServer(async(req,res)=>{
  res.setHeader('Cache-Control','no-store');
  res.setHeader('Referrer-Policy','no-referrer');
  res.setHeader('Permissions-Policy','camera=(), microphone=(), geolocation=(self), payment=()');
  res.setHeader('Content-Security-Policy', "default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob:; frame-src https://maps.google.com https://www.google.com; frame-ancestors 'none'; base-uri 'none'; object-src 'none'; form-action 'self'; connect-src 'self'");

  res.setHeader('X-Content-Type-Options','nosniff');
  const fail=status=>{res.writeHead(status);res.end()};
  if(!['localhost:'+port,'127.0.0.1:'+port].includes(req.headers.host)) return fail(403);
  if(req.method==='POST' && req.headers.origin && req.headers.origin!=='http://'+req.headers.host)return fail(403);
  if(req.headers['sec-fetch-site']==='cross-site' && req.url.startsWith('/api/'))return fail(403);
  const path=req.url.split('?')[0].slice(1)||'index.html';
  try {
    if(path==='api/market' && req.method==='GET'){
      res.setHeader('Content-Type','application/json');
      return res.end(JSON.stringify(current(db).map(({vector,...item})=>item)));
    }
    if(path==='api/quote'||path==='api/search'){
      if(req.method!=='POST') return fail(405);
      if(req.headers['content-type']?.split(';')[0].trim()!=='application/json') return fail(415);
      let raw='';
      req.setEncoding('utf8');
      for await(const chunk of req){ raw+=chunk; if(raw.length>4096) return fail(413); }
      const body=JSON.parse(raw);
      if(path==='api/search'){
        if(typeof body?.query!=='string'||!body.query.trim()||body.query.length>90) return fail(400);
        res.setHeader('Content-Type','application/json');
        return res.end(JSON.stringify(await search(db,body.query.trim())));
      }
      const result=await evaluate(body,input=>retrieve(db,input).catch(()=>lookup(db,input)));
      res.setHeader('Content-Type','application/json');
      return res.end(JSON.stringify(result));
    }
    if(meshes.has(path)){
      res.setHeader('Content-Type',path.endsWith('.js')?'text/javascript':'application/octet-stream');
      if(path.startsWith('geometry/'))res.setHeader('Cache-Control','public,max-age=31536000,immutable');
      return res.end(meshes.get(path));
    }
    if(!assets.includes(path)) return fail(404);
    const body=await readFile(new URL(path,import.meta.url));
    res.setHeader('Content-Type',path.endsWith('.svg')?'image/svg+xml':path.endsWith('.js')?'text/javascript':path.endsWith('.css')?'text/css':'text/html');
    res.end(body);
  }catch(error){fail(error instanceof SyntaxError || error instanceof TypeError?400:500)}
}).listen(port,'127.0.0.1',()=>console.log('Wealthora at http://127.0.0.1:'+port));

// Refresh in a separate process so reading prices never blocks a visitor.
let worker;
function refresh(){
  if(worker) return;
  worker=spawn(process.execPath,[fileURLToPath(new URL('backend/refresh.mjs',import.meta.url))],{stdio:'inherit'});
  worker.on('error',err=>console.error('Price update failed',err.message));
  worker.on('close',()=>{worker=null});
}
if(process.env.WEALTHORA_OFFLINE!=='1'){
  refresh();
  setInterval(refresh,3600000).unref();
}
