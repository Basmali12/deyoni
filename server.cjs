const http=require('node:http'),fs=require('node:fs'),path=require('node:path');
const root=__dirname, port=Number(process.env.PORT||5195);
const mime={'.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8','.css':'text/css; charset=utf-8','.json':'application/json','.webmanifest':'application/manifest+json','.svg':'image/svg+xml','.png':'image/png','.webp':'image/webp'};
http.createServer((req,res)=>{
  try{
    let name=decodeURIComponent(new URL(req.url,'http://localhost').pathname);if(name.endsWith('/'))name+='index.html';
    const file=path.resolve(root,'.'+name),segments=name.split('/');
    if((path.extname(file)==='.json'&&!/^\/(?:merchant\/|customer\/)?version\.json$/.test(name))||!file.startsWith(root+path.sep)||segments.some(x=>x.startsWith('.')||['node_modules','convex','server','src','tests'].includes(x))||!mime[path.extname(file)]){res.writeHead(403);return res.end('Forbidden');}
    fs.readFile(file,(err,data)=>{if(err){res.writeHead(404);return res.end('Not found');}res.writeHead(200,{'Content-Type':mime[path.extname(file)],'Cache-Control':'no-store','X-Content-Type-Options':'nosniff'});res.end(data);});
  }catch{res.writeHead(400);res.end();}
}).listen(port,'127.0.0.1',()=>console.log('Preview: http://127.0.0.1:'+port));
