#!/usr/bin/env node
'use strict';
const fs=require('node:fs'),path=require('node:path'),z=require('node:zlib'),crypto=require('node:crypto'),assert=require('node:assert/strict');
const root=__dirname,cat=path.join(root,'catalog');
const load=(name,cb)=>{for(const line of fs.readFileSync(path.join(cat,name+'.jsonl'),'utf8').split('\n'))if(line)cb(JSON.parse(line))};
const packs=new Map(),blocks=new Map(),files=new Map();
load('blocks',([id,b])=>{assert(!blocks.has(id));blocks.set(id,b)});
load('files',f=>{assert(!files.has(f.path));files.set(f.path,f)});
const sha=b=>crypto.createHash('sha256').update(b).digest('hex');
function block(id){
 const [num,offset,len,raw,codec]=blocks.get(id);
 if(!packs.has(num))packs.set(num,fs.openSync(path.join(root,'packs',String(num).padStart(4,'0')+'.bin'),'r'));
 let b=Buffer.allocUnsafe(len);if(len)assert.equal(fs.readSync(packs.get(num),b,0,len,offset),len);
 if(codec==='deflate')b=z.inflateRawSync(b);else assert.equal(codec,'raw');
 assert.equal(b.length,raw);assert.equal(sha(b),id);
 return b
}
function stream(name,cb){
 const f=files.get(name);if(!f)throw Error('Unknown archive path '+name);
 const h=crypto.createHash('sha256');let n=0;
 for(const part of f.parts){
  const data=Array.isArray(part)?Buffer.from(block(part[0]).toString('base64'),'ascii'):block(part);
  cb(data);n+=data.length;h.update(data);
 }
 assert.equal(n,f.bytes,name);assert.equal(h.digest('hex'),f.sha,name)
}
function bytes(name){
 const arr=[];stream(name,b=>arr.push(b));return Buffer.concat(arr)
}
function records(cb){for(const n of fs.readdirSync(cat).filter(f=>/^variants-\d+\.jsonl$/.test(f)).sort())load(n.slice(0,-6),cb)}
function unpack(prefix,folder){
 if(!folder)throw Error('Specify a new destination directory');
 const base=path.resolve(folder);
 const targets=[...files.keys()].filter(k=>k===prefix||k.startsWith(prefix));
 if(!targets.length)throw Error('No matching archive path');
 if(fs.existsSync(base))throw Error('Destination already exists. Use an unused directory.');
 fs.mkdirSync(base,{recursive:true});
 for(const n of targets){
  const p=path.resolve(base,n);assert(p.startsWith(base+path.sep)&&!n.includes(':')&&!n.includes('\\')&&!n.split('/').some(v=>v==='..'||v==='.git'));
  fs.mkdirSync(path.dirname(p),{recursive:true});
  const fd=fs.openSync(p,'wx');
  try{stream(n,b=>assert.equal(fs.writeSync(fd,b),b.length))}finally{fs.closeSync(fd)}
 }
 console.log(targets.length+' files restored to '+base);
}
function verify(){
 const packsizes=new Map(),used=new Set(),visuals=new Set();let entries=0,n=0;
 for(const [k,[p,off,len]]of blocks){assert.equal(off,packsizes.get(p)||0,k);packsizes.set(p,off+len)}
 for(const [p,sz] of packsizes)assert.equal(fs.statSync(path.join(root,'packs',String(p).padStart(4,'0')+'.bin')).size,sz);
 assert.equal(fs.readdirSync(path.join(root,'packs')).filter(f=>f.endsWith('.bin')).length,packsizes.size);
 for(const f of files.values()){
  stream(f.path,()=>{});for(const a of f.parts)used.add(Array.isArray(a)?a[0]:a);
  if(++n%10000===0)console.log(n+' files checked')
 }
 assert.equal(used.size,blocks.size);
 if(fs.existsSync(path.join(cat,'variants-0001.jsonl'))){
  const ids=new Set();records(r=>{assert(files.has(r.file),r.file);assert.equal(files.get(r.file).sha,r.sha,r.id);assert(!ids.has(r.id));ids.add(r.id);if(r.image)visuals.add(r.file);entries++});
  for(const f of files.keys())if(/\.(?:webp|jpe?g|png|gif)$/i.test(f))assert(visuals.has(f),f);
 }
 console.log(JSON.stringify({files:n,blocks:used.size,packs:packsizes.size,uses:entries,imagePaths:visuals.size}));
}
module.exports={stream,bytes,files,records,sha};
if(require.main===module){
 const [cmd,a='',b]=process.argv.slice(2);
 if(cmd==='verify')verify();
 else if(cmd==='extract')unpack(a,b);
 else if(cmd==='record'||cmd==='save'){
  let match;
  records(r=>{if(r.id===a)match=r});
  if(!match)throw Error('Unknown record '+a);
  if(cmd==='record') console.log(JSON.stringify(match,null,2));
  else {
   if(!b)throw Error('Specify a new output filename');
   fs.writeFileSync(b,bytes(match.file),{flag:'wx'});
   console.log(match.id+' '+match.sha+' '+b);
  }
 }
 else if(cmd==='list'){for(const n of files.keys())if(n.toLowerCase().includes(a.toLowerCase()))process.stdout.write(n+'\n')}
 else if(cmd==='find')records(r=>{if(JSON.stringify(r).toLowerCase().includes(a.toLowerCase()))process.stdout.write(JSON.stringify(r)+'\n')});
 else if(cmd==='cat')stream(a,b=>fs.writeSync(1,b));
 else console.log('node archive.cjs verify | record <ID> | save <ID> <new file> | list [substring] | find [text] | cat <file> | extract <prefix> <new directory>')
}
