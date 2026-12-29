// A local preview. npm run preview serves the web build; npm start serves the
// single-file build. Nothing here publishes anything.
import http from 'node:http';import fs from 'node:fs';import path from 'node:path';import {gzipSync} from 'node:zlib';
const port=Number(process.env.PORT||4267),web=process.argv.includes('--web'),root=path.resolve(import.meta.dirname,web?'web-dist':'.');
const mime={'.js':'text/javascript','.html':'text/html; charset=utf-8','.geojson':'application/geo+json','.txt':'text/plain; charset=utf-8','.jpg':'image/jpeg','.webp':'image/webp','.png':'image/png','.svg':'image/svg+xml','.bin':'application/octet-stream','.webmanifest':'application/manifest+json'};
http.createServer((req,res)=>{
  const end=(code,headers={},body)=>{res.writeHead(code,headers);res.end(body)};
  let p;try{p=decodeURIComponent(new URL(req.url,'http://localhost').pathname)}catch{return end(400)}
  const f=path.resolve(root,'.'+(p==='/'?'/index.html':p)),ext=path.extname(f);
  if(!f.startsWith(root+path.sep)||!mime[ext]||(!web&&p!=='/'&&p!=='/index.html')||!fs.existsSync(f))return end(404,{},'Not found. Run npm run build first.');
  let body=fs.readFileSync(f);const headers={'Content-Type':mime[ext],'Cache-Control':'no-store'};
  if(!/\.(jpg|webp|png)$/.test(ext)&&/gzip/.test(req.headers['accept-encoding']||'')){body=gzipSync(body);headers['Content-Encoding']='gzip'}
  end(200,headers,body);
}).listen(port,'127.0.0.1',()=>console.log(`http://127.0.0.1:${port}/`));
