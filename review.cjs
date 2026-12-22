#!/usr/bin/env node
'use strict';
// Read-only viewer. File paths come exclusively from the catalog, never from URLs.
const http=require('node:http'), fs=require('node:fs'), crypto=require('node:crypto');
const {records,files,bytes}=require('./archive.cjs');
const html=fs.readFileSync(__dirname+'/review.html','utf8').replace(/\r\n/g,'\n');
const hash=crypto.createHash('sha256').update(html.match(/<script>([\s\S]+?)<\/script>/)[1]).digest('base64');
const rows=[], byID=new Map(), pictures=new Map(), families=new Map();
const facets={category:new Map(),kind:new Map(),run:new Map(),region:new Map()};
const normal=s=>String(s??'').toLowerCase().replace(/[_\s-]+/g,' ');
const media={png:'image/png',webp:'image/webp',jpg:'image/jpeg',jpeg:'image/jpeg',gif:'image/gif'};
records(r=>{
 const f=files.get(r.file);
 if(!f||f.sha!==r.sha||byID.has(r.id))throw Error('Catalog mismatch at '+r.id);
 const type=media[r.file.split('.').pop().toLowerCase()];
 if(type&&r.image)pictures.set(r.sha,{name:r.file,type});
 for(const [p,map] of Object.entries(facets))if(r[p])map.set(String(r[p]),(map.get(String(r[p]))||0)+1);
 if(r.family)families.set(r.family,(families.get(r.family)||0)+1);
 rows.push({r,index:normal(JSON.stringify(r))});
 byID.set(r.id,r);
});
if(!rows.length)throw Error('Missing catalog/variants-*.jsonl. Use the completed archive.');
const stats={total:rows.length,images:pictures.size,families:families.size,facets:{}};
const order=new Intl.Collator('en',{numeric:true,sensitivity:'base'});
for(const [p,m]of Object.entries(facets))stats.facets[p]=[...m].sort((a,b)=>order.compare(a[0],b[0]));
function brief(r){
 const {id,name,target,label,variant,kind,category,family,option,date,run,region,sha}=r;
 return {id,name,target,label,variant,kind,category,family,option,date,run,region,sha,
   image:!!r.image&&pictures.has(sha),familySize:families.get(family)||0};
}
function query(params){
 const limit=24, terms=normal((params.get('q')||'').slice(0,300)).trim().split(' ').filter(Boolean);
 const field=params.get('field'), filters=Object.keys(facets).concat('family','target').filter(k=>params.get(k)).map(k=>[k,params.get(k)]);
 const hits=[],groups=new Map();const grouped=params.get('group')==='bytes';
 for(const {r,index} of rows){
  if(filters.some(([k,v])=>String(r[k]??'')!==v))continue;
  if(terms.length){
   let text=index;
   switch(field){
    case 'family': case 'target': text=normal(r[field]);break;
    case 'label': text=normal([r.label,r.name,r.variant].join(' '));break;
    case 'source': text=normal([r.file,r.source,r.run,...(r.sourcePaths||[])].join(' '));break;
    case 'related': text=normal(JSON.stringify([r.related,r.subject,r.recipe,r.card,r.reference,r.metadata?.original]));break;
    case 'id': text=normal([r.id,r.sha,r.sourceId,r.frameId,r.metadata?.id].join(' '));break;
   }
   if(!terms.every(t=>text.includes(t)))continue;
  }
  if(grouped){const key=JSON.stringify([r.family,r.region||'',r.sha]);if(groups.has(key)){groups.get(key).uses++;continue}const item={...brief(r),uses:1};groups.set(key,item);hits.push(item)}else hits.push(r);
 }
 const pages=Math.ceil(hits.length/limit)||1,page=Math.max(1,Math.min(pages,Math.floor(+params.get('page')||1)));
 return {total:hits.length,page,pages,limit,rows:hits.slice((page-1)*limit,page*limit).map(r=>grouped?r:brief(r))};
}
function serve(req,res){
 res.setHeader('X-Content-Type-Options','nosniff');
 res.setHeader('Referrer-Policy','no-referrer');
 res.setHeader('Cross-Origin-Resource-Policy','same-origin');
 res.setHeader('Content-Security-Policy',"default-src 'none'; img-src 'self'; script-src 'sha256-"+hash+"'; style-src 'unsafe-inline'; connect-src 'self'; frame-ancestors 'none'; base-uri 'none'; form-action 'self'");
 function send(status,mime,b){
  res.writeHead(status,{'Content-Type':mime,'Content-Length':Buffer.byteLength(b)});
  res.end(req.method==='HEAD'?undefined:b);
 }
 const json=x=>send(200,'application/json; charset=utf-8',JSON.stringify(x));
 try{
  if(req.method!=='GET'&&req.method!=='HEAD')return send(405,'text/plain','Read only');
  if(!/^(?:127\.0\.0\.1|localhost)(?::\d+)?$/i.test(req.headers.host||''))return send(403,'text/plain','Local access only');
  const {pathname:p,searchParams:s}=new URL(req.url,'http://127.0.0.1');
  if(p==='/')return send(200,'text/html; charset=utf-8',html);
  if(p==='/stats')return json(stats);
  if(p==='/search')return json(query(s));
  if(p.startsWith('/record/')&&byID.has(p.slice(8)))return json(byID.get(p.slice(8)));
  if(p.startsWith('/text/')&&byID.has(p.slice(6))){
   const item=byID.get(p.slice(6));
   if(!item.image&&item.category==='Source and recovery')return send(200,'text/plain; charset=utf-8',bytes(item.file));
  }
  if(p.startsWith('/img/')&&pictures.has(p.slice(5))){
   const {name,type}=pictures.get(p.slice(5));
   const image=bytes(name);
   res.setHeader('Cache-Control','private, max-age=31536000, immutable');
   return send(200,type,image);
  }
  send(404,'text/plain','No matching resource');
 }catch(e){console.error(e);send(500,'text/plain','Unable to read the archive. Run node archive.cjs verify.')}
}
module.exports=serve;
if(require.main===module)http.createServer(serve).listen(5210,'127.0.0.1',()=>console.log(rows.length+' records · http://127.0.0.1:5210/'));
