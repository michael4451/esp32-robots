// Local preview: node tools/serve.js  then open http://localhost:8123
const http=require('http'),fs=require('fs'),path=require('path'),root=path.join(__dirname,'..');
const T={'.html':'text/html','.js':'text/javascript','.css':'text/css','.svg':'image/svg+xml','.png':'image/png','.webmanifest':'application/manifest+json'};
http.createServer((q,r)=>{let p=path.normalize(path.join(root,decodeURIComponent(q.url.split('?')[0])));if(!p.startsWith(root))return r.writeHead(403).end();if(p.endsWith(path.sep))p+='index.html';
fs.readFile(p,(e,d)=>{if(e)return r.writeHead(404).end('Not found');r.writeHead(200,{'Content-Type':(T[path.extname(p)]||'text/plain')+';charset=utf-8','Cache-Control':'no-store'}).end(d)})}).listen(8123,'127.0.0.1');
