// Run --family-arts-before and --family-art-routes first for the optional comparisons and specialization results.
// node balance/debuff-coverage.cjs --family-arts
// Capture the same stage, authoritative cast path and renderer used in the in-game Codex.
const fs = require('node:fs');
const path = require('node:path');
const assert = require('node:assert/strict');

// Supply the committed game modules to Vite for the matched baseline. The local
// checkout and its uncommitted changes stay in place for the revised run.
function git(...args) {
  const repo = path.resolve(__dirname,'..');
  return require('node:child_process').execFileSync('git',['-c','safe.directory='+repo.replaceAll('\\','/'),...args],
    {cwd:repo,encoding:'utf8',maxBuffer:16*1024*1024,windowsHide:true});
}
exports.buildPlugins = (mode, baseline='HEAD') => {
  if (mode !== '--family-arts-before') return [];
  const repo=path.resolve(__dirname,'..'), ref=git('rev-parse',baseline).trim();
  const sources=new Set(git('diff','--name-only','--diff-filter=MD',ref,'--','src').trim().split(/\r?\n/));
  return [{name:'committed-family-art',enforce:'pre',load(id) {
    const rel=path.relative(repo,id).replaceAll('\\','/');
    if (sources.has(rel)) return git('show',ref+':'+rel);
  }}];
};

exports.entry = [
  "import {SKILLS} from './data/skills'; import {SUPPORTS} from './data/supports';",
  "import {MEMORY_BANNERS} from './data/memoryBanners'; import {makeSkillInstance} from './engine/skills';",
  "import {OPTIC_TREES} from './data/opticTrees'; import {CULTIVAR_TREES} from './data/cultivarTrees'; import {LEYDEN_TREES} from './data/leydenTrees';",
  "import {buildStage} from './showcase/stage'; import {planStage} from './showcase/stagePlan';",
  "import {makeSimWorld} from './sim/arena'; import {seedGlobalRandom} from './sim/rng';",
  "window.familyReview={SKILLS,SUPPORTS,MEMORY_BANNERS,makeSkillInstance,buildStage,planStage,makeSimWorld,seedGlobalRandom,trees:[OPTIC_TREES,CULTIVAR_TREES,LEYDEN_TREES]};",
].join('\n');

// Index the observable consequence of each native inscription under its current game name.
const inscriptionCues = {
  polished_quicksilver:'Look at the catching face of the construct. The silver dulls on a bank and plates back in as it recharges.',
  birefringent_cut:'Follow a projectile through its first pierce. Two narrow, parallel shafts carry on from that point.',
  observatory_array:'Watch the line joining the two fixtures, then the axes of the aimed panes. The crossing glint acquires a target and the line dims during recharge.',
  collimated_beam:'Trace the width along the whole beam, including its reflected leg. The tip is the narrow, strong end.',
  catoptric_volley:'Aim at terrain to see the bank and its exit bearing before release. The shot follows that bank in flight.',
  solar_aperture:'Follow the outgoing line to its ember. Its shrinking edge shows how long a second shot can still collect it.',
  glint_transom:'Watch the construct as an allied shot passes through. The narrow lightning glint comes from the construct and travels to its target.',
  forcing_bell:'Read the host’s stage silhouette and its remaining lifetime. The modifier changes how quickly those existing cues advance.',
  scion_wax:'Read the graft on the host plant and the pollen on the struck foe. The inscription scales those workings and the status chance.',
  runner_rhizome:'Follow the branching runner. The local thorn prick marks where a crossing actually dealt damage.',
  thorned_bark:'A pollen emission begins at the living object on its tending beat. Nearby objects gain growth and wounded recipients recover life.',
  epiphyte_spores:'Look for the opening pod at impact, then the pollen cluster on the foe. A seed already carried by that foe keeps its own silhouette.',
  alchemical_mulch:'Read the elemental graft on the body or field. A physical shot removes the imprint and restores its native appearance.',
  dehiscent_husk:'At death or expiry, the departing object scatters a seedfall over the area that can nourish nearby objects.',
  taproot_prowler:'Watch the small ridge of raised earth tracking the target. The eruption marks where the physical hit lands.',
  vacuum_aperture:'The inward marks run around the space outside the weapon swing. Watch a rear foe move while a foe in the swing holds its position.',
  overcharged_filament:'On a plant, read the downward cuts beside its stage silhouette. For held Overcharge, watch the starting stages unwind on the cast indicator.',
  auxiliary_jar_rack:'With an empty bank, watch the socket flash when the reserve pays, then read the Art’s cooldown. An earned charge has its own bank indication.',
  dielectric_lining:'Watch the socket and the Ward meter on a lightning hit that actually pays Ward.',
  vortex_guard_rim:'Look for the beveled half-ring, then the transverse marks on a hostile shot after it crosses the edge.',
  galvanic_refirer:'Read the bind prompts during the cast. The follow-up changes from short jabs to a sweeping kick with the completed input.',
  meridian_sight:'Watch the side of the target that carries the small point. The owning player sees it rupture at the struck location.',
};

function roster() {
  const api = window.familyReview;
  return ['glassworks_of_the_speculum','glasshouses_of_the_cultivar','vessels_of_the_leyden_aegis'].map((id,i) => {
    const b=api.MEMORY_BANNERS.find(x=>x.id===id);
    return { name:b.title, native:Object.keys(api.trees[i]), arts:b.featured.filter(x=>x.kind==='skill').map(x=>x.id),
      inscriptions:b.featured.filter(x=>x.kind==='support').map(x=>({id:x.id,name:api.SUPPORTS[x.id].name,description:api.SUPPORTS[x.id].description})) };
  });
}

function treeRoutes(id) {
  const nodes=window.familyReview.SKILLS[id].tree.nodes;
  const paths=[];
  const visit=(n,parents)=>{
    const path=[...parents,n.id], next=nodes.filter(c=>c.links?.includes(n.id));
    if (next.length) next.forEach(child=>visit(child,path)); else paths.push(path);
  };
  nodes.filter(n=>!n.links?.length).forEach(root=>visit(root,[]));
  if (new Set(paths.flat()).size!==nodes.length) throw Error('Unreachable tree nodes for '+id);
  return paths;
}

function stageFrames(input) {
  const id=typeof input==='string'?input:input.id, nodes=typeof input==='string'?undefined:input.nodes;
  const {SKILLS,buildStage,planStage,makeSimWorld,seedGlobalRandom}=window.familyReview;
  const def=SKILLS[id], plan=planStage(def), r=__game.renderer, seed=20261206;
  const restore=seedGlobalRandom(seed);
  try {
    const w=makeSimWorld(plan.classId,seed), stage=buildStage(w,plan,{skillId:id,level:nodes?20:undefined});
    if (nodes) for (const node of nodes) {
      w.pickTreeNode(id,node);
      if (!w.player.skills[2]?.treeNodes?.includes(node)) throw Error('Allocation failed for '+id+' / '+node);
    }
    const game=document.querySelector('#game');
    const tile=document.createElement('canvas'); tile.width=408; tile.height=198;
    const ink=tile.getContext('2d');
    r.worldOnly=true; r.directorFocus=stage.focus;
    const span=Math.max(200, Math.min(plan.span, Math.max(220,Math.abs(plan.aim.x-plan.hero.x)*1.9)));
    r.setBaseZoom(Math.max(1.3,408/span));
    const frames=[], life=new Map(w.actors.filter(a=>a.team==='enemy').map(a=>[a,a.life]));
    const start={...w.player.pos}; let moved=0, first=-1;
    for(let tick=0;tick<180;tick++) {
      stage.tick(1/30);
      const report=stage.report();
      moved=Math.max(moved,Math.hypot(w.player.pos.x-start.x,w.player.pos.y-start.y));
      if(first<0 && report.casts>0) first=tick;
      if(first<0 || ![1,5,16].includes(tick-first)) continue;
      r.render(w);
      const focus=r.toScreen(stage.focus), width=span*r.zoom, height=width*tile.height/tile.width;
      ink.drawImage(game,focus.x-width/2,focus.y-height/2,width,height,0,0,tile.width,tile.height);
      frames.push(nodes ? tick : tile.toDataURL('image/webp',.92));
    }
    const rep=stage.report();
    if(!rep.casts || frames.length!==3) throw Error(def.name+' did not deliver three combat frames: '+JSON.stringify(rep));
    const mechanical=def.leyden?.kind==='step' ? moved>=50 :
      def.leyden?.kind==='riposte' ? [...life].some(([a,v])=>a.life<v) && w.player.leydenCharges>0 : rep.dealt>0;
    return {id,name:def.name,frames,mechanical,casts:rep.casts,damage:rep.dealt};
  } finally { restore(); }
}

function makeOverview(rows) {
  return (async()=>{
    const cols=rows[0].frames.length, width=cols===2?830:900;
    const cell=Math.floor((width-12)/cols), imageW=cell-6, imageH=Math.round(imageW*198/408), rowH=imageH+53;
    const sheet=document.createElement('canvas'); sheet.width=width;sheet.height=rows.length*rowH;
    const ctx=sheet.getContext('2d');ctx.fillStyle='#181d20';ctx.fillRect(0,0,sheet.width,sheet.height);
    for(const [i,row] of rows.entries()) {
      ctx.fillStyle='#eee4cf';ctx.font='bold 15px Georgia';ctx.fillText(row.name,14,23+i*rowH);
      for(let j=0;j<cols;j++){
        const img=new Image();img.src=row.frames[j];await img.decode();
        ctx.drawImage(img,8+cell*j,32+i*rowH,imageW,imageH);
        ctx.fillStyle='#dbc590';ctx.font='13px system-ui';ctx.fillText(row.labels[j],8+cell*j,46+imageH+i*rowH);
      }
    }
    return sheet.toDataURL();
  })();
}

exports.inspectBatches=async function(win,reports,refresh) {
  const js=(fn,arg)=>win.webContents.executeJavaScript('('+fn.toString()+')('+ (arg===undefined?'':JSON.stringify(arg)) +')');
  await win.webContents.executeJavaScript('__game.hydrated()');
  await win.webContents.executeJavaScript("window.requestAnimationFrame=()=>0;__game.account().ledger.prologue_lived=1;__game.devStartRun('warrior');__game.ui.hideAll();__game.step(90);__game.hold(true);");
  const dir=path.join(reports,'family-art-review');fs.mkdirSync(dir,{recursive:true});
  const revision=git('rev-parse','HEAD').trim();
  const baselinePath=path.join(dir,'baseline.json');
  if (process.argv.includes('--family-arts-before')) {
    const rows=await js(require('./family-art-interactions.cjs').capture,true);
    fs.writeFileSync(baselinePath,JSON.stringify({revision,rows}));
    console.log('Captured three committed encounters at '+revision);
    return;
  }
  const families=await js(roster), seen=new Map();
  if (process.argv.includes('--family-art-routes')) {
    const routes=[];
    for (const f of families) {
      for (const id of f.native) {
        for (const nodes of await js(treeRoutes,id)) {
          refresh();
          const result=await js(stageFrames,{id,nodes});
          routes.push({family:f.name,id,nodes,casts:result.casts,damage:result.damage,mechanical:result.mechanical,renderedFrames:result.frames.length});
        }
      }
      console.log(f.name+' · tree routes rendered');
    }
    assert.equal(await js(()=>__game.crash().fatal),null);
    fs.writeFileSync(path.join(dir,'tree-routes.json'),JSON.stringify({revision,routes},null,2));
    assert.deepEqual(routes.filter(x=>!x.mechanical).map(x=>x.id+' / '+x.nodes.at(-1)),[],'Unconfirmed tree encounters');
    console.log(routes.length+' specialization encounters, '+new Set(routes.flatMap(x=>x.nodes)).size+' distinct nodes');
    return;
  }
  const details=await js(require('./family-art-interactions.cjs').capture);
  for(const f of families) {
    for(const id of f.arts) {
      refresh();
      if(!seen.has(id)) seen.set(id,await js(stageFrames,id));
      if(f.native.includes(id)) assert.ok(seen.get(id).mechanical,id+' failed to demonstrate its mechanic');
    }
    console.log(f.name+' · '+f.native.length+' native Arts · '+f.arts.length+' Banner Arts');
  }
  const listed=new Set(families.flatMap(f=>f.inscriptions.map(s=>s.id)));
  for (const id of Object.keys(inscriptionCues)) assert.ok(listed.has(id),'Missing inscription on Banner: '+id);
  const overview=await js(makeOverview,details.slice(0,3));
  fs.writeFileSync(path.join(dir,'contact-sheet.png'),Buffer.from(overview.split(',')[1],'base64'));
  const esc=s=>String(s).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');
  const strip=(row,labels)=>'<article><h3>'+esc(row.name)+'</h3><div class="strip">'+row.frames.map((src,i)=>'<figure><img loading="lazy" width="408" height="198" src="'+src+'" alt="'+esc(row.name+' · '+labels[i])+'"><figcaption>'+esc(labels[i])+'</figcaption></figure>').join('')+'</div></article>';
  const baseline=fs.existsSync(baselinePath) && JSON.parse(fs.readFileSync(baselinePath,'utf8'));
  if (baseline && baseline.revision===revision) {
    const paired=baseline.rows.map((old,i)=>{
      const now=details[i], moment=[2,1,2][i];
      return {name:now.name+' · '+now.labels[moment],labels:['Main · '+revision.slice(0,8),'Revised'],
        frames:[old.frames[moment],now.frames[moment]]};
    });
    const picture=await js(makeOverview,paired);
    fs.writeFileSync(path.join(dir,'before-after.png'),Buffer.from(picture.split(',')[1],'base64'));
  }
  const pairs=baseline && baseline.revision===revision ? baseline.rows.map((old,i)=>{
    const now=details[i], at=[2,1,2][i];
    assert.equal(old.name,now.name); assert.notEqual(old.frames[at],now.frames[at],old.name+' comparison is identical');
    return '<article><h3>'+esc(now.name)+' · '+esc(now.labels[at])+'</h3><div class="strip pair">'+[old,now].map((r,j)=>
      '<figure><img width="408" height="198" src="'+r.frames[at]+'" alt="'+esc((j?'Revised ':'Previous ')+r.name)+'"><figcaption>'+(j?'Revised':'Main · '+esc(revision.slice(0,8)))+'</figcaption></figure>').join('')+'</div></article>';
  }).join('') : '';
  const routePath=path.join(dir,'tree-routes.json');
  const log=fs.existsSync(routePath) && JSON.parse(fs.readFileSync(routePath,'utf8'));
  const verified=log && log.revision===revision && log.routes.every(r=>r.mechanical && r.casts>0 && r.renderedFrames===3) ? log.routes : [];
  const routeNotes=verified.length ? '<h2>Specialization encounters</h2><p>'+verified.length+
    ' builds reached combat across '+new Set(verified.flatMap(r=>r.nodes)).size+' distinct nodes. Each ran in its Art’s playable encounter and rendered three frames after the cast. The test checked damage, movement or a successful counter, as appropriate to the Art.</p>'+
    families.map(f=>'<details><summary>'+esc(f.name)+'</summary><dl>'+f.native.map(id=>{
      const bySkill=verified.filter(r=>r.id===id);
      return '<dt>'+esc(seen.get(id).name)+'</dt><dd>'+bySkill.length+' encounters · '+bySkill.reduce((n,r)=>n+r.casts,0)+' casts</dd>';
    }).join('')+'</dl></details>').join('') : '';
  const opticSheet=path.join(reports,'glassworks-inscription-frames.png');
  const optical=fs.existsSync(opticSheet) ? '<details><summary>Eight optical inscription close-ups</summary><img style="max-width:650px" alt="Polished face, spent silver, collimated ray, focal ember, transom glint, observatory sightlines, split shafts and bank guide" src="data:image/png;base64,'+fs.readFileSync(opticSheet).toString('base64')+'"></details>' : '';
  const fromStage=id=>strip(seen.get(id),['Release + 1 frame','Release + 5 frames','Release + 16 frames']);
  const html='<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width"><title>Hollow Wake · Art family fieldbook</title><style>*{box-sizing:border-box}body{margin:0;background:#181d20;color:#ece4d2;font:16px/1.5 system-ui}main{max-width:1320px;margin:auto;padding:24px clamp(12px,4vw,58px) 60px}h1,h2,h3,summary{font-family:Georgia,serif}h1{font-size:clamp(32px,5vw,64px);line-height:1.05;margin:24px 0}h2{margin:42px 0 12px;border-bottom:1px solid #5d625a}h3{font-size:20px;margin:1.4em 0 .35em}a{color:#b1dfd4}nav{display:flex;gap:18px;flex-wrap:wrap}.strip{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:6px}.strip.pair{grid-template-columns:repeat(2,minmax(0,1fr))}figure{margin:0}img{display:block;width:100%;height:auto;background:#282d2d}figcaption,dt{color:#dbc590}figcaption{font-size:13px}summary{cursor:pointer;font-size:22px;color:#bbdbcf}details{margin:20px 0}dt{font-weight:650}dd{margin:0 0 10px}article{break-inside:avoid}@media(max-width:600px){.strip{grid-template-columns:repeat(3,minmax(160px,1fr));overflow-x:auto}}</style><main><h1>Art family fieldbook</h1><p>Combat captures from the game renderer. The first studies hold the camera on a mechanic as its state changes. Each family then shows three moments after a native cast in its playable Codex encounter.</p><nav>'+families.map((f,i)=>'<a href="#f'+i+'">'+esc(f.name)+'</a>').join('')+'</nav>'+(pairs?'<h2>Before and after</h2><p>Same seed, camera and combat moment on both builds.</p>'+pairs:'')+'<h2>Interaction studies</h2>'+details.map(x=>strip(x,x.labels)).join('')+optical+families.map((f,i)=>'<section id="f'+i+'"><h2>'+esc(f.name)+'</h2>'+f.native.map(fromStage).join('')+'<details><summary>Other Arts featured on this Banner</summary>'+f.arts.filter(id=>!f.native.includes(id)).map(fromStage).join('')+'</details><details><summary>Inscriptions featured on this Banner</summary><dl>'+f.inscriptions.map(x=>'<dt>'+esc(x.name)+'</dt><dd>'+esc(x.description)+(inscriptionCues[x.id]?'<p>'+esc(inscriptionCues[x.id])+'</p>':'')+'</dd>').join('')+'</dl></details></section>') .join('')+routeNotes+'</main></html>';
  assert.equal(await js(()=>__game.crash().fatal),null);
  fs.writeFileSync(path.join(dir,'index.html'),html);
  console.log(seen.size+' distinct Banner Arts, '+details.length+' state studies; '+[...seen.values()].reduce((sum,r)=>sum+r.casts,0)+' casts');
};
