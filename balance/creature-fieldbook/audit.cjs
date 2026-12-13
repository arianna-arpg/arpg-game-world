/** Compare the current actor library with two committed game registries.
 * Reads Git objects in memory so neither a branch switch nor a second install is needed. */
const fs = require('node:fs');
const path = require('node:path');
const { execFileSync } = require('node:child_process');
const { createHash } = require('node:crypto');
const esbuild = require('esbuild');
const assert = require('node:assert/strict');
const library = process.argv[2] || process.env.HOLLOW_WAKE_ASSETS;
if (!library) throw Error('Pass the Hollow Wake Assets directory or set HOLLOW_WAKE_ASSETS.');
const refs = process.argv.slice(3);
if (!refs.length) refs.push('origin/main', 'origin/codex/seamless-world-foundation');
const git = (...args) => execFileSync('git', args, {cwd: path.resolve(__dirname, "../.."), maxBuffer: 160 * 1024 * 1024});
const read = file => JSON.parse(fs.readFileSync(path.join(library, file), 'utf8'));
const normalize = s => s.toLowerCase().replace(/^the\s+/, '').replace(/[^a-z0-9]/g, '');

async function loadActors(ref) {
  const revision = git('rev-parse', ref).toString().trim();
  const tar = git('archive', '--format=tar', revision, 'src');
  const files = new Map();
  for (let offset = 0; tar[offset];) {
    const header = tar.subarray(offset, offset + 512);
    const name = header.toString('utf8', 0, 100).replace(/\0.*/, '');
    const size = parseInt(header.toString('ascii', 124, 136), 8);
    if (size) files.set(name, tar.subarray(offset + 512, offset + 512 + size));
    offset += 512 + 512 * Math.ceil(size / 512);
  }
  const code = [
    ...['mu','commanders','innfolk','odyssey'].map(s => "import './src/data/" + s + "';"),
    "import {MONSTERS} from './src/data/monsters';",
    "import {CLASSES} from './src/data/classes';",
    "export const actors = [...Object.values(MONSTERS), ...CLASSES].map(({id,name,look}) => ({id,name,look}));"
  ].join('\n');
  const result = await esbuild.build({stdin:{contents:code}, bundle:true, platform:'node', format:'cjs', write:false,
    plugins:[{ name:'committed-source', setup(build) {
      build.onResolve({filter:/^\./}, ({path: request, importer}) => {
        const base=path.posix.join(path.posix.dirname(importer), request);
        const file=[base,base+'.ts',base+'/index.ts',base+'.js'].find(k=>files.has(k));
        if (!file) throw Error('Missing source: '+base);
        return {path:file, namespace:'revision'};
      });
      build.onLoad({filter:/.*/,namespace:'revision'}, ({path:p})=>({contents:files.get(p),loader:p.endsWith('.json')?'json':'ts'}));
    }}]});
  const mod={exports:{}};
  new Function('module','exports','require',result.outputFiles[0].text)(mod,mod.exports,require);
  return {ref,revision,actors:mod.exports.actors};
}

async function main() {
  const branches=await Promise.all(refs.map(loadActors));
  const additions=read('catalog/actor-additions.json').entries;
  const mapped=read('catalog/hollow-wake/roster.json').entries.filter(a=>a.adaptation?.model);
  const indexed=new Set([...mapped,...additions].map(row=>row.adaptation.model));
  for(const asset of read('catalog/assets.json').filter(r=>r.category?.startsWith('actors/'))) {
    assert(indexed.has(asset.model),'Actor model missing from the census: '+asset.model);
  }
  const rows=[...mapped,...additions].map(row=>{
    assert(fs.statSync(path.join(library,row.adaptation.model)).size>20,row.id);
    const matches=branches.flatMap(({ref,actors})=>actors.filter(a=>a.id===row.id || normalize(a.name)===normalize(row.name)).map(a=>({ref,id:a.id})));
    const lookAliases=branches.flatMap(({ref,actors})=>actors.filter(a=>a.look===row.id&&a.id!==row.id).map(a=>({ref,id:a.id})));
    const status=matches.length?'existing':row.scope==='retained'?'retained concept':lookAliases.length?'review shared look':'3D only';
    return {id:row.id,name:row.name,faction:row.faction,model:row.adaptation.model,status,matches,lookAliases,...(row.factionFitReview?{factionReview:true}:{})};
  });
  // Keep game-registry presence separate from review art so a completed
  // portrait can never accidentally imply an implemented encounter.
  const notes=esbuild.buildSync({stdin:{contents:"export {fieldNotes} from './creatures'; export {drawings} from './expansion';",resolveDir:__dirname},bundle:true,platform:'node',format:'cjs',write:false}).outputFiles[0].text;
  const mod={exports:{}};
  new Function('module','exports',notes)(mod,mod.exports);
  const approved=new Set(mod.exports.fieldNotes.map(n=>n.creature.id));
  const drawings=mod.exports.drawings;
  for(const row of rows){
    row.visual=row.status==='existing'?'Existing counterpart':row.status==='retained concept'?'Retained concept':
      approved.has(row.id)?'Approved study':drawings[row.id]?'New study':'Pending';
  }
  const ledger={source:'Hollow Wake Assets · current mapped actors and authored additions',catalogSHA256:createHash('sha256').update(fs.readFileSync(path.join(library,'catalog/actor-additions.json'))).digest('hex'),branches:branches.map(({ref,revision,actors})=>({ref,revision,count:actors.length})),rows};
  fs.writeFileSync(path.join(__dirname,'coverage.json'),JSON.stringify(ledger,null,1)+'\n');
  console.log(ledger.branches, Object.fromEntries([...new Set(rows.map(r=>r.status))].map(s=>[s,rows.filter(r=>r.status===s).length])));
  console.log('Addition matches:',rows.slice(mapped.length).filter(r=>r.matches.length).map(r=>[r.id,r.matches[0].id]));
}
main().catch(e=>{console.error(e);process.exitCode=1;});
