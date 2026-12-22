#!/usr/bin/env node
'use strict';
// Verify the review index independently of the original build tools. No files written.
const a=require('./archive.cjs'),assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path');
const stats=require('./catalog/summary.json');
const meta=JSON.parse(a.bytes('sources/index.json'));
const uses=new Map(),families=new Map(),images=new Set(),names=new Set(),targets=new Set();
const cats={},runs=new Map(),hashes=new Map();
let records=0,imageCount=0,comparisons=0,carried=0;
const count=(map,key)=>map.set(key,(map.get(key)||0)+1);
const letters=i=>i<=26?String.fromCharCode(64+i):letters(Math.floor((i-1)/26))+letters((i-1)%26+1);
a.records(r=>{
 const id='W'+String(++records).padStart(6,'0');
 assert.equal(r.id,id);assert.equal(a.files.get(r.file)?.sha,r.sha,id);
 assert(r.label.includes('Option '+r.option),id);
 const group=JSON.stringify([r.family,r.region||'']);
 if(!families.has(group))families.set(group,new Map());
 const g=families.get(group);if(!g.has(r.sha))g.set(r.sha,letters(g.size+1));
 assert.equal(g.get(r.sha),r.option,id);
 if(r.carriedFrom){assert.equal(r.carriedFrom,'Edition 44');carried++}
 if(r.image){
  assert(a.files.has(r.source),id+' lost source '+r.source);
  imageCount++;images.add(r.sha);names.add(r.file)
 }
 for(const item of r.comparison||[]){assert(a.files.has(item.file),id+' lost comparison '+item.frame);comparisons++}
 count(runs,r.run||r.kind);targets.add(r.target);count(uses,r.file);count(hashes,r.sha);cats[r.category]=(cats[r.category]||0)+1
});
assert.equal(imageCount,stats.images);assert.equal(records,stats.appearances);
assert.equal(targets.size,stats.targets);assert.equal(images.size,stats.distinctImageHashes);
assert.equal(names.size,stats.imagePaths);assert.equal(families.size,stats.groups);assert.deepEqual(cats,stats.categories);
assert.equal(a.files.size,stats.files);assert.equal([...a.files.values()].reduce((v,r)=>v+r.bytes,0),stats.totalOriginalBytes);
for(const file of a.files.keys())if(/\.(?:webp|png|gif|jpe?g)$/i.test(file))assert(names.has(file),file);
for(const folder of ['relations']){
 for(const key of fs.readdirSync(path.join(__dirname,folder)))if(key.endsWith('.csv')){
  assert.equal(a.sha(fs.readFileSync(path.join(__dirname,folder,key))),a.files.get('world/'+key)?.sha,key)
 }
}
for(const list of Object.values(meta.filesByPath))for(const s of list)assert.equal(a.files.get(s.file)?.sha,s.sha256,s.file);
for(const row of meta.patchStates)assert.equal(a.files.get(row.patch)?.sha,row.patchSha256,row.id);
let rules=0;
for(const [name,row]of Object.entries(meta.inventory))if(!targets.has(name)){assert.equal(row.collection,'Rules',name);rules++}
for(const [file,hash] of require('./catalog/guide-checksums.json')){
 assert.equal(a.sha(fs.readFileSync(path.join(__dirname,file))),hash,file)
}
console.log({records,imageCount,distinctImages:images.size,comparisons,carried,inventoryKeys:Object.keys(meta.inventory).length,rulesWithoutDirectPreview:rules,allVerified:true});
