// Project watermark: Vishnu Shetty | Silly Sensei
import http from 'node:http';
import {readFile,stat} from 'node:fs/promises';
import path from 'node:path';
import {gzipSync,gunzipSync,brotliDecompressSync,inflateSync} from 'node:zlib';
const root=path.resolve('frontend');
const port=Number(process.env.PORT || 4173);
const apiPort=Number(process.env.API_PORT || 3000);
const types={'.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8','.css':'text/css; charset=utf-8','.svg':'image/svg+xml','.png':'image/png','.webp':'image/webp','.jpg':'image/jpeg','.json':'application/json','.webmanifest':'application/manifest+json; charset=utf-8','.xml':'application/xml; charset=utf-8','.txt':'text/plain; charset=utf-8'};

// Local-only: force the About page on for this dev server without touching
// the store settings saved in the database. Opt out with LOCAL_ABOUT=off.
const forceLocalAbout=String(process.env.LOCAL_ABOUT||'on').toLowerCase()!=='off';

function proxyPublicStoreWithAbout(req,res){
  const headers={...req.headers,host:`127.0.0.1:${apiPort}`,'x-forwarded-host':req.headers.host||`localhost:${port}`};
  delete headers['if-none-match'];delete headers['if-modified-since'];
  const upstream=http.request({hostname:'127.0.0.1',port:apiPort,path:req.url,method:req.method,headers},upRes=>{
    const chunks=[];
    upRes.on('data',c=>chunks.push(c));
    upRes.on('end',()=>{
      let body=Buffer.concat(chunks);
      const outHeaders={...upRes.headers};
      try{
        const enc=String(upRes.headers['content-encoding']||'').toLowerCase();
        if(enc==='gzip')body=gunzipSync(body);else if(enc==='br')body=brotliDecompressSync(body);else if(enc==='deflate')body=inflateSync(body);
        const data=JSON.parse(body.toString('utf8'));
        if(data&&typeof data==='object'){
          data.settings={...(data.settings||{}),aboutVisible:true,aboutAdminOnly:false};
          body=Buffer.from(JSON.stringify(data));
          delete outHeaders['content-encoding'];delete outHeaders.etag;
          outHeaders['content-length']=String(body.length);
          outHeaders['cache-control']='no-store';
        }
      }catch{body=Buffer.concat(chunks);}
      res.writeHead(upRes.statusCode||502,outHeaders);
      res.end(req.method==='HEAD'?undefined:body);
    });
  });
  upstream.on('error',()=>{
    if(!res.headersSent)res.writeHead(502,{'Content-Type':'application/json; charset=utf-8'});
    res.end(JSON.stringify({error:{code:'unavailable',message:'Local backend on port '+apiPort+' is not reachable.'}}));
  });
  req.pipe(upstream);
}

function proxyToBackend(req,res){
  if(forceLocalAbout&&req.method!=='POST'&&req.url.split('?')[0]==='/public-store'){proxyPublicStoreWithAbout(req,res);return;}
  const upstream=http.request({
    hostname:'127.0.0.1',
    port:apiPort,
    path:req.url,
    method:req.method,
    headers:{...req.headers,host:`127.0.0.1:${apiPort}`,'x-forwarded-host':req.headers.host||`localhost:${port}`}
  },upRes=>{
    res.writeHead(upRes.statusCode||502,upRes.headers);
    upRes.pipe(res);
  });
  upstream.on('error',()=>{
    if(!res.headersSent)res.writeHead(502,{'Content-Type':'application/json; charset=utf-8'});
    res.end(JSON.stringify({error:{code:'unavailable',message:'Local backend on port '+apiPort+' is not reachable.'}}));
  });
  req.pipe(upstream);
}

async function sendNotFound(req,res){
  const wantsHtml=req.headers.accept?.includes('text/html')||!path.extname(req.url.split('?')[0]);
  if(wantsHtml){
    try{
      const html=await readFile(path.join(root,'404.html'));
      const headers={'Content-Type':'text/html; charset=utf-8','Cache-Control':'no-store','X-Content-Type-Options':'nosniff','Referrer-Policy':'strict-origin-when-cross-origin'};
      if(req.method==='HEAD'){res.writeHead(404,headers);res.end();return;}
      res.writeHead(404,headers);res.end(html);return;
    }catch{}
  }
  res.writeHead(404,{'Content-Type':'text/plain; charset=utf-8'});res.end('Not found');
}

http.createServer(async(req,res)=>{
  try{
    const url=new URL(req.url,'http://localhost');let relative=decodeURIComponent(url.pathname);
    if(relative.startsWith('/api/')||relative.startsWith('/share/')||relative.startsWith('/backup-image/')||['/config','/sitemap.xml','/feed.xml','/llms-full.txt','/health','/status-data','/public-store','/site-track','/cart-track','/stock-refresh-check','/auth-password-reset','/auth-email-status'].includes(relative)||relative.startsWith('/health/')||relative.startsWith('/webhooks/')){
      proxyToBackend(req,res);
      return;
    }
    if(!['GET','HEAD'].includes(req.method)){res.writeHead(405,{'Allow':'GET, HEAD'});res.end();return;}
    if(['/manager','/manager/','/manager/index.html'].includes(relative.toLowerCase())){await sendNotFound(req,res);return;}
    if(relative==='/')relative='/index.html';
    else if(['/shop','/admin','/checkout','/status','/auth-action'].includes(relative.toLowerCase()))relative+='.html';
    else if(relative.endsWith('/'))relative+='index.html';
    let filename=path.resolve(root,'.'+relative);
    let lower=relative.toLowerCase(),segments=lower.split('/');
    let ext=path.extname(lower);
    if(!ext){
      try{
        const htmlCandidate=path.resolve(root,'.'+relative+'.html');
        if(htmlCandidate.startsWith(root+path.sep)){
          const htmlInfo=await stat(htmlCandidate);
          if(htmlInfo.isFile()){relative+='.html';filename=htmlCandidate;lower=relative.toLowerCase();ext='.html';}
        }
      }catch{}
    }
    if(!ext){
      try{
        const dirInfo=await stat(filename);
        if(dirInfo.isDirectory()){
          res.writeHead(302,{Location:`${relative}/${url.search}`});
          res.end();
          return;
        }
      }catch{}
      await sendNotFound(req,res);
      return;
    }
    // Windows resolves case and backslashes differently from URL paths.
    if(!filename.startsWith(root+path.sep)||/[\\:]/.test(relative)||segments.some(part=>part.startsWith('.')||/[. ]$/.test(part))||['functions','scripts','node_modules','test-results','tests'].some(part=>segments.includes(part))||/\.(?:rules|log|md)$/.test(lower)||/\/(?:package[^/]*|firebase|firestore[^/]*|storage-cors)\.json$/.test(lower)){res.writeHead(403);res.end();return;}
    if(!['.html','.js','.css','.svg','.png','.webp','.jpg','.jpeg','.gif','.ico','.woff','.woff2','.ttf','.eot','.webmanifest','.xml','.txt'].includes(ext)){res.writeHead(403);res.end();return;}
    const info=await stat(filename);if(!info.isFile())throw new Error('not found');
    const etag='"'+info.size+'-'+Math.round(info.mtimeMs)+'"',asset=lower.startsWith('/assets/');
    const headers={'Content-Type':types[ext]||'application/octet-stream','Cache-Control':asset?'public, max-age=3600':'no-cache','ETag':etag,'X-Content-Type-Options':'nosniff','Referrer-Policy':'strict-origin-when-cross-origin','Vary':'Accept-Encoding'};
    if(req.headers['if-none-match']===etag){res.writeHead(304,headers);res.end();return;}
    let data=await readFile(filename);if(/gzip/.test(req.headers['accept-encoding']||'')&&['.js','.css','.html','.svg'].includes(ext)){data=gzipSync(data);headers['Content-Encoding']='gzip';}
    if(req.method==='HEAD'){res.writeHead(200,headers);res.end();return;}
    res.writeHead(200,headers);res.end(data);
  }catch{await sendNotFound(req,res);}
}).listen(port,()=>console.log(`hehe.cafe: http://localhost:${port}/ (and http://127.0.0.1:${port}/)`));
