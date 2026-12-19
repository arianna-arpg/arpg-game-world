// Spend legal tree points and sign/dismiss genuine merc seats. Isolated
// accounts only. Each clip uses the enabled control on its live panel.
const assert=require('node:assert/strict');
function roster(api){
  const out=[];
  const add=(id,name,data)=>out.push({id:'oath-'+id.replaceAll('_','-'),name,...data});
  function contract(who,vet){
    const cls=api.CLASSES.find(c=>c.id===who.classId);
    for(const kind of ['hire','leave']){
      add(kind+'-'+(vet?'veteran-':'')+who.refId,(kind==='hire'?'Hire':'Dismiss')+' · '+(vet?'Veteran ':'')+cls.name+' · '+who.name,{kind,who});
    }
  }
  for(const t of api.MERC_TEMPLATES)
    contract({kind:'template',refId:t.id,classId:t.classId,name:t.names[0],blurb:t.blurb},false);
  for(const c of api.CLASSES)
    contract({kind:'retired',refId:c.id,classId:c.id,name:'Rowan',blurb:c.description,retiredLevel:24},true);

  function choice(skill,style,i){
    const def=api.SKILLS[skill],graph=def&&api.treeGraph(def);
    if(!graph)throw Error('No tree for '+skill);
    const nodes=graph.order.map(id=>graph.nodes.get(id));
    const choices=nodes.filter(n=>style==='fork'?n.excludes.size>0&&!n.links.length:
      style==='rank'||style==='finish'?n.ranks>1:
      style==='limb'?n.depth===2:style==='tip'?n.depth===3:!n.links.length&&n.excludes.size>0);
    const gn=choices[i%choices.length];
    if(!gn)throw Error('No '+style+' on '+skill);
    const pre=[];
    for(let b=gn;b.links.length;){b=graph.nodes.get(b.links[0]);pre.unshift(b.id);}
    const rank=style==='finish'?gn.ranks:style==='rank'?2:1;
    for(let j=1;j<rank;j++)pre.push(gn.id);
    const kind=style==='prompt'?'prompt':'tree';
    add(style+'-'+skill,def.name+' · '+gn.node.name+(gn.ranks>1?' · '+rank+'/'+gn.ranks:'')+(kind==='prompt'?' · chooser':''),
      {kind,skill,style,node:gn.id,pre,rank});
  }
  const ready=api.CLASSES.filter(c=>api.SKILLS[c.bar[0]]?.tree);
  for(const [i,c] of ready.entries()){
    choice(c.bar[0],'fork',i%2);
    choice(c.bar[1],['rank','finish','limb','tip'][i%4],i);
  }
  for(const [i,id] of 'silvered_speculum rootstock_bulb leyden_needle summon_skeleton_mage cinder_writ doom_bell hollow_star frost_nova spear_recall cleave war_cry flame_arrow'.split(' ').entries())
    choice(id,['tip','limb','finish','rank'][i%4],i);
  for(const d of Object.values(api.SKILLS))if(d.tree&&!d.tree.nodes)choice(d.id,'prompt',0);
  return out;
}
function prepare(row,api,check){
  const w=api.makeSimWorld('warrior',57431),s=w.localSeat,m=s.meta,p=s.actor,a=w.account;
  const {kind,skill,node,who,rank,pre}=row;
  const field=kind==='tree'||kind==='prompt';
  m.charId='oath-patron';
  if(!field)a.features.add(api.FEATURE.MERC_RECRUITER);
  w.loadZone('lastlight');
  const captions=[],events=[],calls=[],evidence={action:row.id};
  let selector,ask,verifyResult,note;
  if(field){
    const def=api.SKILLS[skill],g=api.treeGraph(def),n=g.nodes.get(node).node;
    const inst=api.makeSkillGem(def,api.MAX_SKILL_LEVEL,'legendary');
    m.knownSkills.clear();p.skills.fill(null);
    m.knownSkills.set(skill,inst);p.skills[3]=inst;
    for(const id of pre){
      check(!api.treeNodeRefusal(inst,id),'illegal precondition '+id);
      (inst.treeNodes??=[]).push(id);
    }
    w.recalcSeat(s);
    check(!w.memorySecondaryRefusal(skill)&&!api.treeNodeRefusal(inst,node),'not available '+node);
    const cap=api.treeInstanceNodeRanks(inst,node);
    const sealed=api.treeSealedSet(def,pre);
    const next=api.treeSealedSet(def,[...pre,node]);
    const closed=[...next].filter(id=>!sealed.has(id));
    Object.assign(evidence,{node,skill,pre,cap,rank,closed});
    selector=kind==='prompt'?'[data-poppick="'+node+'"]':'.st-node.available[data-node="'+node+'"]';
    events.push(37073);captions.push(n.name+(cap>1?' '+rank+'/'+cap:''));
    note=def.name+' · '+n.name+'. '+(closed.length?'Committing closes '+closed.length+' rival nodes.':
      cap>1?'Rank '+rank+' of '+cap+(rank===cap?'. The last stone closes the setting.':'. Room remains for more points.'):
      'The point follows its active branch to the chosen node.');
    ask=()=>w.requestMeta({t:'pickTreeNode',skillId:skill,nodeId:node});
    verifyResult=cue=>{
      check(JSON.stringify(inst.treeNodes)===JSON.stringify([...pre,node]),'lost or duplicate spend');
      for(const id of closed)check(api.treeNodeRefusal(inst,id),'rival not sealed');
      if(cue)check(cue.node===node&&cue.skill===skill&&cue.rank===rank&&cue.cap===cap&&cue.closed===closed.length,'wrong tree result');
    };
  }else{
    const vet=who.kind==='retired',hire=kind==='hire';
    const post=w.mercOutpost;
    check(post,'no officer');
    p.pos={x:post.captain.pos.x+32,y:post.captain.pos.y+1};p.tier=post.captain.tier;
    post.port=!vet;
    if(vet){
      post.title='The Mercenary Outpost';delete post.pitch;
      a.mercRoster.push({schema:api.MERC_SCHEMA,mercId:who.refId,name:who.name,classId:who.classId,
        retiredLevel:who.retiredLevel,retiredAt:0,snapshot:w.templateSnapshot({classId:who.classId},who.retiredLevel)});
    }
    const spare=post.offers.find(o=>o.refId!==who.refId);
    post.offers.splice(0,post.offers.length,who,...(spare?[spare]:[]));
    const cost=w.mercHireCost(who),tint=vet&&api.MERC_CFG.retiredTint||'coarse',paid=api.essenceUnitsForValue(tint,cost);
    m.essences[tint]=paid+10;
    if(!hire){check(w.hireMercenary(0),'setup hire failed '+w.mercOfferBlocked(who));w.texts=[];}
    selector=hire?'[data-merc-hire="0"]':'[data-merc-dismiss="0"]';
    events.push(hire?30129:30167);captions.push(who.name+(hire?' takes your coin.':' takes their leave.'));
    Object.assign(evidence,{classId:who.classId,vet,tint,paid});
    note=(vet?'Veteran ':'')+api.CLASSES.find(c=>c.id===who.classId).name+(hire?' · '+who.name+' takes a place in the company. Payment is '+paid+' × '+tint+'.':' · '+who.name+' leaves the company.'+(vet?' The roster releases the veteran.':' The offer stays spent.'));
    ask=()=>hire?w.hireMercenary(0):w.dismissMercenary(captions[0],0);
    verifyResult=cue=>{
      check(m.essences[tint]===10,'wallet '+m.essences[tint]+' paid '+paid);
      check(!post.offers.includes(who)&&(!spare||post.offers[0]===spare),'wrong row struck');
      check(w.hiredMercs.length===Number(hire)&&w.seats.filter(x=>x.merc).length===Number(hire),'seat mismatch');
      if(hire)check(w.hiredMercs[0].seat.meta.classDef.id===who.classId,'wrong class');
      if(vet)check(a.mercRoster[0].engagedBy===(hire?m.charId:undefined),'engagement');
      if(cue)check(cue.classId===who.classId&&cue.veteran===vet,'wrong contract');
    };
  }
  const normal=w.text.bind(w);
  w.text=(pos,msg,...args)=>{calls.push(msg);return normal(pos,msg,...args);};
  w.flashes=[];w.notices=[];w.texts=[];
  function verify(prior){
    const cue=prior?null:w.lastOath?.get(s);
    check(JSON.stringify(calls)===JSON.stringify(prior?captions:[]),'captions '+JSON.stringify(calls)+' expected '+captions);
    check(prior||cue?.kind===(field?'tree':kind),'missing cue');
    verifyResult(cue);
  }
  return {w,s,p,selector,events,captions,evidence,ask,note,verify};
}
const modules={
  'sim/arena':'makeSimWorld','meta/account':'FEATURE','data/skills':'SKILLS','data/classes':'CLASSES',
  'engine/skills':'makeSkillGem MAX_SKILL_LEVEL treeNodeRefusal',
  'engine/skilltree':'treeGraph treeSealedSet','engine/skillEmpowerment':'treeInstanceNodeRanks',
  'data/mercenaries':'MERC_TEMPLATES','meta/mercs':'MERC_SCHEMA MERC_CFG','data/essences':'essenceUnitsForValue',
};
const imports=Object.entries(modules).map(([from,keys])=>'import { '+keys.split(' ').map(k=>k+' as panelOath_'+k).join(',')+' } from "./'+from+'";').join('\n');
const bindings=Object.values(modules).join(' ').split(' ').map(k=>k+':panelOath_'+k).join(',');
exports.entry=require('./ascent-review.cjs').entry+'\n'+imports+'\nwindow.oathReview={'+bindings+',roster:'+roster.toString()+',prepare:'+prepare.toString()+'};';
// Offscreen capture advances 50 HUD frames without yielding to the image
// decoder. Warm both the chooser hotbar and chosen portrait before filming.
exports.entry+='\nimport { loadAbilityArtwork as loadArrivalArt } from "./render/abilityArtworkCache";'
  +'\nimport { abilityArtworkUrl as arrivalUrl } from "./render/abilityArtwork";'
  +'\nwindow.oathReview.warm=ids=>Promise.all(ids.map(id=>loadArrivalArt(arrivalUrl("skill",id))));';

async function stage(row,prior){
  const api=window.oathReview,r=__game.renderer,ui=__game.ui,opt=__game.settings();
  const check=(ok,msg)=>{if(!ok)throw Error(row.id+' '+msg);};
  const restore=window.familyReview.seedGlobalRandom(63207);
  const saved=[ui.getWorld,ui.getAccount,opt.floatKinds,opt.noticeChannels,r.directorFocus,r.directorCinematic,r.worldOnly,r.baseZoom];
  const f=api.prepare(row,api,check),{w,p,selector}=f;
  ui.getWorld=()=>w;ui.getAccount=()=>w.account;
  opt.floatKinds=Object.fromEntries(window.popupBatch.floatKinds().map(k=>[k.id,prior]));
  opt.noticeChannels=Object.fromEntries(['world','events','war','civic'].map(k=>[k,prior]));
  r.directorCinematic=false;r.worldOnly=true;r.setBaseZoom(1.18);
  const cam=window.pairedCombat.camera(w,r,prior,480,106,true);
  const focus={x:p.pos.x,y:p.pos.y-33};
  const draw=i=>{
    const reset=window.familyReview.seedGlobalRandom(57213+i);
    try{return cam.render(focus,480);}finally{reset();}
  };
  // Warm both the simulation and the renderer. A zero-delta render doesn't
  // uncover the interior or the hero from behind the room veil.
  for(let i=0;i<7;i++){
    for(let j=0;j<5;j++)w.update(1/60);
    draw(0);
  }
  const tree=row.kind==='tree',prompt=row.kind==='prompt';
  const lastPrompt=opt.treePrompt;
  if(tree){
    ui.openSkillTree(row.skill,w.localSeat.id);
    await api.warm([row.skill]);
  }
  else if(prompt){
    opt.treePrompt=true;
    ui.showTreePopup(w.localSeat.id,row.skill);
    await api.warm([row.skill]);
  }else ui.showMercMenu();
  const panel=tree?ui.skillTreePanes.get(row.skill)?.el:prompt?ui.treePopup:ui.mercMenu;
  const target=()=>panel?.querySelector(selector);
  check(target()&&!target().disabled,'missing action '+selector+' '+panel?.innerText.slice(0,98));
  target().scrollIntoView({block:'nearest',inline:'nearest',behavior:'instant'});
  let origin;
  function anchor(){
    if(origin)return origin;
    if(prompt)return {x:480,y:208,hud:true};
    const b=target().getBoundingClientRect();
    check(b.width&&b.height,'hidden action');
    return {x:Math.round(b.left+b.width/2),y:Math.round(b.top+b.height/2),rise:72};
  }
  // The available-points header and graph centering can change on commit.
  // Reframe both sides of the comparison around the selected, settled node.
  function settled(){
    const circle=panel.querySelector('.st-node[data-node="'+row.node+'"]');
    check(circle,'spent node disappeared');
    const b=circle.getBoundingClientRect();
    origin.settled={x:Math.round(b.left+b.width/2),y:Math.round(b.top+b.height/2)};
    if(!prior&&(row.style==='tip'||row.style==='limb')){
      const assertFollows=()=>{
        ui.oathMotion.frame(800);
        const overlay=document.querySelector('canvas[data-oath-motion]')?.getBoundingClientRect();
        const at=circle.getBoundingClientRect();
        check(overlay&&Math.abs(overlay.left+overlay.width/2-at.left-at.width/2)<1,'drifting node');
      };
      assertFollows();
      const translate=circle.style.translate;
      try{circle.style.translate='8px';assertFollows();}
      finally{circle.style.translate=translate;ui.oathMotion.frame(0);}
    }
    return origin.settled;
  }
  function act(){
    origin=anchor();
    const old=window.confirm;
    let confirmed=false;
    try{
      if(row.kind==='leave')window.confirm=msg=>confirmed=msg.includes(row.who.name);
      target().dispatchEvent(new MouseEvent('click',{bubbles:true,cancelable:true}));
    }finally{window.confirm=old;}
    if(row.kind==='leave')check(confirmed,'missing confirmation');
    f.verify(prior);
    if(prompt)check(!ui.treePopup,'open chooser');
    // Scrub the existing path trace along with the new painting when the
    // shell has enabled engraving. Never freeze a mid-animation still.
    const live=api.live;
    const effects=tree?panel.getAnimations({subtree:true}).filter(a=>a.effect?.target?.closest('.arts-cue')):[];
    const paper=tree&&f.evidence.closed.length&&panel.querySelector('canvas[data-branch-paper]');
    if(effects.length||paper){
      const end=Math.max(paper?ui.branchVeil.duration:0,...effects.map(a=>a.effect.getComputedTiming().endTime));
      live.scrub=ms=>{
        for(const a of effects){a.pause();a.currentTime=ms;}
        if(paper)ui.branchVeil.frame(panel,ms);
      };
      live.scrub(0);live.engraving=Number.isFinite(end)?Math.ceil(end/50):0;
    }
    return origin;
  }
  function hud(tile,i){
    const canvas=document.createElement('canvas');canvas.width=960;canvas.height=300;
    const ctx=canvas.getContext('2d'),reader=Object.create(r);
    ctx.fillStyle='#10141c';ctx.fillRect(0,0,960,300);
    Object.assign(reader,{ctx,uiW:960,uiH:300,uiScale:1,
      hudOrbRects:[],hudMetaRects:[],hudSlotRects:[],hudClusterRects:[],statusIconRects:[]});
    reader.drawHudCluster(w,w.localSeat,'center',false);
    const g=tile.getContext('2d');
    g.drawImage(canvas,240,102,480,192,0,108,480,192);
    if(prior||i<5)return false;
    // Compare the full hotbar with a second draw at the same time and
    // state, omitting only this receipt. Ordinary skill art cannot pass.
    const cue=w.lastOath.get(w.localSeat);
    const before=ctx.getImageData(240,102,480,192).data;
    w.lastOath.delete(w.localSeat);
    try{
      ctx.fillStyle='#10141c';ctx.fillRect(0,0,960,300);
      reader.drawHudCluster(w,w.localSeat,'center',false);
    }finally{w.lastOath.set(w.localSeat,cue);}
    const after=ctx.getImageData(240,102,480,192).data;
    let d=0;for(let k=0;k<before.length;k+=4)if(Math.abs(before[k]-after[k])+Math.abs(before[k+1]-after[k+1])+Math.abs(before[k+2]-after[k+2])>90)d++;
    if(i===21)check(d>120,'prompt missing '+d);
    if(i===49)check(d<50,'prompt did not fade '+d);
    return d>100;
  }
  api.live={...f,cam,focus,draw,check,prior,row,anchor,act,settled:tree?settled:null,motion:ui.oathMotion,
    hud:prompt?hud:null,selector:'canvas[data-oath-motion]',match:f.evidence,stop(){
      ui.oathMotion?.stop();ui.closeTreePopup();ui.hideAll();opt.treePrompt=lastPrompt;
      // Exercise the same branch through the full graph, independently of
      // the chooser clip. Legacy paths used to draw, then ignore the click.
      if(prompt&&!prior){
        const inst=w.localSeat.meta.knownSkills.get(row.skill);
        inst.treeNodes=[...row.pre];
        w.recalcSeat(w.localSeat);
        const previous=w.lastOath.get(w.localSeat);
        ui.openSkillTree(row.skill,w.localSeat.id);
        const panel=ui.skillTreePanes.get(row.skill).el;
        const target=panel.querySelector('.st-node.available[data-node="'+row.node+'"]');
        check(target,'legacy node missing');
        target.dispatchEvent(new MouseEvent('click',{bubbles:true,cancelable:true}));
        check(w.lastOath.get(w.localSeat)!==previous,'legacy click ignored');
        f.verify(false);
        ui.oathMotion.stop();ui.hideAll();
      }
      [ui.getWorld,ui.getAccount,opt.floatKinds,opt.noticeChannels,r.directorFocus,r.directorCinematic,r.worldOnly]=saved;
      r.setBaseZoom(saved[7]);restore();delete api.live;
    }};
  return anchor();
}
function describeTake(take){
  const src=take.recordedAt[0].line;
  const {POPUP_PAINTING_COMMIT:rev,POPUP_PAINTING_SKILL:id}=process.env;
  if(rev&&take.id.endsWith('-'+id.replaceAll('_','-'))){
    take.note+=' The revised clip uses the painting from '+rev.slice(0,8)+'. Earlier design shows the local painting.';
  }
  take.relatedCaptions.push(src===30129?'‹offer.name› takes your coin.':
    src===30167?'‹name› takes their leave.':'‹node.name› ‹treeSpentCount(inst.treeNodes, nodeId)›/‹ranks›');
  const names=src===30129?['Offer','Payment','Seal','Sworn','Settled']:
    src===30167?['Contract','Unfasten','Release','Part','Settled']:
    ['Before','Trace','Choice','Set','Settled'];
  take.frames.forEach((f,i)=>{f.title=names[i];});
  return take;
}
exports.inspectBatches=require('./panel-comparison.cjs').panelComparison('oath',stage,describeTake,
  async win=>{
    // Let the folio complete its one-time entrance before a crop, including
    // when a subset of the course starts directly at the character page.
    await win.webContents.executeJavaScript('__game.ui.toggleCharSheet()');
    await new Promise(resolve=>setTimeout(resolve,850));
    await win.webContents.executeJavaScript('__game.ui.hideAll()');
  });

// Restore captions only in the original comparison build.
const original=[
  [
    "    this.lastOath.set(seat, { kind: 'hire', classId: mercSeat.meta.classDef.id,\n      veteran: offer.kind === 'retired', tilt: rand(-10, 10) });",
    "    this.text(vec(this.player.pos.x, this.player.pos.y - 34),\n      `${offer.name} takes your coin.`, '#c8b048', 15);"
  ],
  [
    "    if (note) this.lastOath.set(this.localSeat, { kind: 'leave', classId: struck[0].seat.meta.classDef.id,\n      veteran: !!struck[0].mercId, tilt: rand(-10, 10) });",
    "    if (note) this.text(vec(this.player.pos.x, this.player.pos.y - 48), note, '#c8b048', 13);"
  ],
  [
    "    const closed = point.excludes.size ? treeSealedSet(inst.def, inst.treeNodes).size - before : 0;\n    this.lastOath.set(seat, { kind: 'tree', skill: skillId, node: nodeId, grade: point.kind,\n      rank: treeSpentCount(inst.treeNodes, nodeId), cap: ranks, children: point.children.length,\n      closed: Math.max(0, closed), tilt: rand(-10, 10) });",
    "    this.text(vec(seat.actor.pos.x, seat.actor.pos.y - 20),\n      ranks > 1 ? `${node.name} ${treeSpentCount(inst.treeNodes, nodeId)}/${ranks}` : node.name,\n      inst.def.color, 12);"
  ]
];
// Optional art-only check against a specific local commit. Never check
// out another tree or change the source manifest to preview a painting.
function previewPainting(commit,skill){
  assert.match(commit,/^[a-f0-9]{40}$/);
  assert.match(skill,/^[a-z0-9_]+$/);
  const read=file=>require('node:child_process').execFileSync('git',
    ['show',commit+':site/'+file],{maxBuffer:16*1024*1024,windowsHide:true});
  const {entries}=JSON.parse(read('assets/art/icons/manifest.json'));
  const entry=entries.find(x=>x.key==='skill:'+skill);
  assert(entry,'Missing painting for '+skill);
  assert.equal(entry.src,'assets/art/icons/skill/'+skill+'.'+entry.imageSha256.slice(0,12)+'.webp');
  const bytes=read(entry.src);
  assert.equal(require('node:crypto').createHash('sha256').update(bytes).digest('hex'),entry.imageSha256);
  const url=JSON.stringify('data:image/webp;base64,'+bytes.toString('base64'));
  return {name:'oath-painting',enforce:'pre',
    transform(src,id){
      if(!id.replaceAll('\\','/').endsWith('/src/render/abilityArtworkCatalog.ts'))return;
      assert(src.includes(JSON.stringify(entry.key)),'Inactive painting');
      return src+'\nABILITY_ARTWORK_URLS['+JSON.stringify(entry.key)+']='+url+';';
    }};
}
exports.buildPlugins=mode=>!mode.endsWith('-before')&&process.env.POPUP_PAINTING_COMMIT
  ?[previewPainting(process.env.POPUP_PAINTING_COMMIT,process.env.POPUP_PAINTING_SKILL)]
  :mode.endsWith('-before')?[{
  name:'oath-original',enforce:'pre',
  transform(src,id){
    if(!id.replaceAll('\\','/').endsWith('/src/engine/world.ts'))return;
    src=src.replaceAll('\r\n','\n');
    for(const [now,old] of original){
      if(src.split(now).length!==2)throw Error('Oath baseline drift');
      src=src.replace(now,()=>old);
    }
    return src;
  }
}]:[];

if(require.main===module){
  const {seedGlobalRandom}=require('../src/sim/rng');
  require('../src/sim/arena').bootSimEngine();
  const api={};
  for(const [from,keys] of Object.entries(modules)){
    const mod=require('../src/'+from);
    for(const k of keys.split(' '))api[k]=mod[k];
  }
  const rows=roster(api),failed=[];
  if(process.argv.includes('--ids')){console.log(JSON.stringify(rows.map(r=>r.id)));process.exit(0);}
  // Original captions are restored only by the recording build.
  for(const row of rows){
    const restore=seedGlobalRandom(63207);
    try{
      const f=prepare(row,api,assert.ok);
      for(let i=0;i<35;i++)f.w.update(1/60);
      f.ask();f.verify(false);
      const last=f.w.lastOath.get(f.s);
      if(row.kind==='hire'){
        assert.equal(f.w.hireMercenary(-1),false);
        f.w.dismissMercenary(undefined,0); // end of run, no manual release
      }else if(row.kind==='leave')f.ask(); // no contract left to strike
      else if(f.evidence.closed.length){
        const inst=f.s.meta.knownSkills.get(row.skill);
        f.w.requestMeta({t:'pickTreeNode',skillId:row.skill,nodeId:f.evidence.closed[0]});
        assert.deepEqual(inst.treeNodes,[...row.pre,row.node]);
      }else if(row.style==='finish')f.ask(); // already capped
      assert.equal(f.w.lastOath.get(f.s),last,'replayed success');
    }catch(e){if(!failed.length)console.log(e.stack.slice(0,410));failed.push(row.id+': '+e.message);}
    finally{restore();}
  }
  if(failed.length){console.log(failed.slice(0,9));throw Error(failed.length+' failed');}
  console.log(rows.length+' choices and contracts verified.');
}