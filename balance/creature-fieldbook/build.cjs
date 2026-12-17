const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const {execFileSync} = require('node:child_process');
const {gzipSync,gunzipSync} = require('node:zlib');
const esbuild = require('esbuild');
const dir=__dirname;
const review=path.join(dir,'review.html');
const snapshot=require('./coverage.json');
const previousRadii=require('./previous-radii.json');
const preGiantRadii=require('./pre-giant-radii.json');
const ids=new Set(snapshot.rows.filter(r=>r.status==='3D only').map(r=>r.id));

// A checkout includes the reference images and catalog text in the offline
// viewer. Reuse only that data. Rebuild every drawing and radius from source.
function references(library){
  if(!library){
    const data=fs.readFileSync(review,'utf8').match(/<script type="application\/octet-stream" id="data">([\w+/=]+)<\/script>/);
    assert(data,'Pass the Hollow Wake Assets directory to refresh missing fieldbook references');
    const {creatures:rows,thumbnails}=JSON.parse(gunzipSync(Buffer.from(data[1],'base64')));
    return {rows,thumbnails};
  }
  library=path.resolve(library);
  const source=require(path.join(library,'catalog/actor-additions.json')).entries.filter(r=>ids.has(r.id));
  const rows=source.map(row=>{
    const recipe=JSON.parse(fs.readFileSync(path.join(library,row.adaptation.folder,'recipe.json'),'utf8'));
    return {id:row.id,name:row.name,family:row.faction,group:row.hostName||row.faction,
      role:row.ecology?.diet||row.combatRole||row.ecologicalRole||row.encounterTier||row.kind,
      habitat:row.ecology?.habitat||recipe.habitat||'',tell:row.identity||recipe.identity||'',response:row.actionRole||recipe.action||'',
      temperament:row.ecology?.temperament||'',review:!!row.factionFitReview};
  });
  const thumbnails=JSON.parse(execFileSync(process.env.FIELDBOOK_PYTHON||'python',[path.join(dir,'thumbnails.py'),library],{
    input:JSON.stringify(source.map(({id,preview})=>({id,preview}))),encoding:'utf8',maxBuffer:12*1024*1024
  }));
  return {rows,thumbnails};
}
const {rows,thumbnails}=references(process.argv[2]||process.env.HOLLOW_WAKE_ASSETS);
assert.deepEqual(rows.map(r=>r.id).sort(),[...ids].sort(),'Refresh the reference catalog from Hollow Wake Assets');
for(const id of ids)assert(thumbnails[id]?.startsWith('data:image/'),'Missing thumbnail '+id);

// Keep the original hand-built studies and validate their real skill references.
const validate=esbuild.buildSync({stdin:{contents:
  "export { CLASSES } from '../../src/data/classes'; export { fieldNotes } from './creatures'; export { looks,glyphs,originalFaceStudies,originalFaceGlyphs } from './anatomy'; export { MONSTERS } from '../../src/data/monsters'; export { drawings,study,faceRevisions,forms } from './expansion'; export { SKILLS } from '../../src/data/skills';",
  resolveDir:dir},platform:'node',format:'cjs',bundle:true,write:false}).outputFiles[0].text;
const mod={exports:{}};
new Function('module','exports','require',validate)(mod,mod.exports,require);
const {fieldNotes,looks,glyphs,originalFaceStudies,originalFaceGlyphs,drawings,study,faceRevisions,forms,SKILLS}=mod.exports;
const labels={},approved=new Set(fieldNotes.map(n=>n.creature.id));
const drawnIds=Object.keys(drawings);
assert.deepEqual([...approved,...drawnIds].sort(),[...ids].sort(),'Each current gap needs exactly one study');
for(const {creature:d} of fieldNotes){
  const row=rows.find(s=>s.id===d.id);
  assert.equal(d.name,row.name);
  for(const part of [...looks[d.id].parts,...(looks[d.id].live??[])])assert(glyphs[part.kind],part.kind);
  for(const skill of d.skills){assert(SKILLS[skill],skill);labels[skill]=SKILLS[skill].name;}
}
for(const glyph of Object.values({...glyphs,...originalFaceGlyphs}))assert(glyph.ops.length&&glyph.ops.length<=128);
for(const [id,{look,revision}] of Object.entries(originalFaceStudies)){
  const prior=looks[id];
  assert(approved.has(id));
  assert.deepEqual(look,{...prior,parts:prior.parts.map(p=>({...p,kind:revision.parts[p.kind]??p.kind}))});
  for(const kind of Object.values(revision.parts))assert(originalFaceGlyphs[kind],kind);
}
for(const id of Object.keys(faceRevisions))assert(drawings[id]||originalFaceStudies[id],'Unknown face study '+id);
for(const [edition,group] of [['faces',drawnIds],['after',Object.keys(forms)]])for(const id of group){
  const {look,glyphs}=study(id,edition);
  if(edition==='faces'&&faceRevisions[id]){
    const before=study(id,'before');
    assert.equal(look.parts.length,before.look.parts.length,id+' must retain its original anatomy');
    for(const [i,part] of look.parts.entries()){
      const prior=before.look.parts[i];
      assert.deepEqual({...part,kind:prior.kind},prior,id+' changed the original placement or pose');
      if(part.kind===prior.kind)assert.deepEqual(glyphs[part.kind],before.glyphs[prior.kind]);
    }
  }
  assert(look.parts.some(p=>p.action),id+' needs an articulated feature');
  for(const part of look.parts){
    const ops=glyphs[part.kind]?.ops;
    assert(ops?.length && ops.length<=128,id+' invalid part '+part.kind);
  }
}

for(const id of Object.keys(preGiantRadii))assert(ids.has(id),'Unknown scale study '+id);
const creatures=rows.map(row=>{
  const prior=drawings[row.id]?.radius??fieldNotes.find(n=>n.creature.id===row.id).creature.radius;
  const radius=forms[row.id]?.radius??prior;
  const previousRadius=previousRadii[row.id]??prior;
  assert([radius,previousRadius].every(r=>Number.isFinite(r)&&r>0),'Invalid body size '+row.id);
  const preGiantRadius=preGiantRadii[row.id];
  if(preGiantRadius!==undefined)assert(Number.isFinite(preGiantRadius)&&preGiantRadius>0&&preGiantRadius<radius,'Invalid scale revision '+row.id);
  return {...row,radius,previousRadius,preGiantRadius};
});
// Variants have a game counterpart. Keep them out of the 3D-only census.
assert(!ids.has('wickling'));
thumbnails.wickling='data:image/webp;base64,'+fs.readFileSync(path.join(dir,'wickling.webp')).toString('base64');
const variants=[{id:'wickling',name:'Wickling',family:'wax',group:'Wax court',role:'Scuttling candle',
  habitat:'',temperament:'',review:false,radius:12,previousRadius:mod.exports.MONSTERS.wickling.radius,
  tell:'Four thin legs of wax carry a single burning stub. The light trembles as the legs change stride.',
  response:'The flame pulls back as the front legs reach, then flares as the body follows.'}];
const ledger=snapshot.rows.map(({id,name,faction,status,factionReview,visual})=>{
  if(ids.has(id))assert.equal(visual,approved.has(id)?'Approved study':'New study','Refresh the audit for '+id);
  return {id,name,faction,status,review:!!factionReview,visual};
});
const {look,color}=mod.exports.CLASSES.find(c=>c.id==='warrior');
const goblin=mod.exports.MONSTERS.goblin_skirmisher;
const payload={creatures,variants,ledger,labels,thumbnails,warrior:{look,color},
  goblin:{look:goblin.look,color:goblin.color,radius:goblin.radius,shape:goblin.shape}};
const compressed=gzipSync(JSON.stringify(payload),{level:9}).toString('base64');
const app=esbuild.buildSync({entryPoints:[path.join(dir,'fieldbook.ts')],format:'iife',bundle:true,minify:true,write:false}).outputFiles[0].text;
const code=fs.readFileSync(path.join(dir,'template.html'),'utf8')
  .replace('/*DATA*/',()=>compressed).replace('/*APP*/',()=>app.replace(/<\/script/gi,'<\\/script'));
fs.writeFileSync(review,code);
console.log(rows.length+' visual identities, '+drawnIds.length+' redrawn articulated studies, '+(Buffer.byteLength(code)/1048576).toFixed(2)+' MiB offline fieldbook.');
