// Class-sheet rescue, the Skill Graft picker and the timed shop refresh.
// This course never writes a save or spends a real account charge.
const assert=require('node:assert/strict');
function roster(api){
  const rows=[];
  const add=(key,name,data)=>rows.push({id:'arrival-'+key.replaceAll('_','-'),name,...data});
  for(const c of api.CLASSES)for(const skill of c.bar.filter(Boolean)){
    add('return-'+c.id+'-'+skill,'Rekindle · '+c.name+' · '+api.SKILLS[skill].name,
        {hero:c.id,kind:'return',skill});
  }
  for(const [i,c] of api.CLASSES.entries()){
    const skill=c.bar.find(id=>id&&api.SKILLS[id]&&!api.SKILLS[id].noDrop);
    if(!skill)continue;
    const hero=i%4===0?c.id:'warrior';
    add('graft-'+c.id+'-'+skill,'Graft · '+api.SKILLS[skill].name+' · '+(hero===c.id?'spare':'Warrior'),
      {kind:'graft',hero,skill});
  }
  for(const key of ['brandt','chandler'])for(const held of [false,true])
    add('stock-'+key+(held?'-reserved':''),'Restock · '+(key==='brandt'?'Brandt':'Cormac')+(held?' · reserved ware':' · open shelf'),
      {kind:'stock',hero:'warrior',key,held});
  return rows;
}

function prepare(row,api,check){
  const {kind,hero,skill,key,held}=row;
  const w=api.makeSimWorld(hero,49711),s=w.localSeat,p=w.player,m=s.meta,a=w.account;
  const def=api.SKILLS[skill],events=[],captions=[],calls=[],evidence={action:row.id};
  for(const k of ['UNLOCK_ALL_GEMS','VENDOR_GEMS','VENDOR_LOCK_1','BRANDT_SELL_SUPPORTS'])a.features.add(api.FEATURE[k]);
  w.loadZone('lastlight');
  let note,ask,test,selector,subject=p;
  if(kind==='return'){
    check(m.opening.includes(skill)&&m.knownSkills.has(skill),'missing starter');
    check(w.unlearnSkill(skill,s),'starter still attached');
    const item=api.findBagGem(m.items,'skill',skill);
    check(item,'missing bag wrapper');
    m.items.splice(m.items.indexOf(item),1);
    check(!m.knownSkills.has(skill)&&!api.findBagGem(m.items,'skill',skill),'not lost');
    selector='[data-reacquire="'+skill+'"]';
    events.push(31570);captions.push(def.name+' re-kindled');
    note='A lost '+def.name+' returns to the pack as a granted starter. The hotbar stays unchanged.';
    ask=()=>w.requestMeta({t:'reacquireSkill',skillId:skill});
    test=prior=>{
      const gem=api.findBagGem(m.items,'skill',skill);
      check(gem?.gem.granted&&gem.gem.level===1&&gem.gem.rarity===api.CLASS_KIT_RARITY,'wrong grant');
      check(!m.knownSkills.has(skill)&&!p.skills.some(g=>g?.def.id===skill),'silently equipped');
      if(!prior)check(w.lastRekindle.get(s)?.skill===skill,'no return');
    };
  }else if(kind==='graft'){
    a.skillGraft=true;a.unlockedSkills.add(skill);
    const spare=m.knownSkills.has(skill),ready=w.meetsRequirements(skill,s);
    const dest=spare?'spare':ready?'bar':'requirements';
    evidence.dest=dest;
    selector='[data-graft-skill="'+skill+'"]';
    if(dest==='requirements')captions.push('requirements unmet');
    captions.push(def.name+' rides with you — the graft takes');events.push(24568);
    note=def.name+(spare?' is already known. A second copy goes into the pack.':
      ready?' takes a free seat. Look for the young shoot rooting in the new slot.':
      ' stays in the pack until the hero meets its requirements.');
    ask=()=>{check(a.skillGraft&&w.applySkillGraft(skill),'not grafted');a.skillGraft=false;};
    test=prior=>{
      const stock=api.findBagGem(m.items,'skill',skill),slot=p.skills.findIndex(g=>g?.def.id===skill);
      check(!a.skillGraft&&!!stock===(dest!=='bar')&&(slot>=0)===(dest!=='requirements'),'wrong destination '+dest+' '+slot+' '+!!stock);
      if(!prior){
        const cue=w.lastGraft.get(s);
        check(cue?.skill===skill&&cue.dest===dest,'wrong graft cue '+JSON.stringify(cue));
      }
    };
  }else{
    a.features.add(api.FEATURE.SALVAGE_STATION);
    const v=api.VENDORS.find(v=>v.id===key),smith=w.actors.find(x=>w.hasNpcRole(x,'vendor')&&!x.dead);
    check(smith,'no stall');
    subject=smith;
    if(key==='chandler'){
      subject=w.createMonster('townsfolk_chandler',1,smith.team);
      subject.pos={...smith.pos};subject.tier=smith.tier;
      w.actors=w.actors.filter(x=>x!==smith);w.actors.push(subject);
      w.chandlerStock=w.armVendorStock('chandler');
    }
    p.pos={x:subject.pos.x+37,y:subject.pos.y+4};p.tier=subject.tier;
    check(v.near(w,s)&&v.stock(w).length,'empty shop '+key);
    const holdKey=w.vendorHoldKey(v),stock=v.stock(w);
    if(held)w.requestMeta({t:'vendorLock',vendor:key,index:0,on:true});
    const pinned=()=>w.vendorHolds[holdKey]?.locks[0];
    if(held)check(pinned(),'missing reserve');
    const first=stock[0];
    const beat=w.restockSeconds();
    w.time=beat-1;w.vendorRestockAt=beat;
    selector='[data-vheadline="'+key+'"]';
    events.push(key==='brandt'?57839:57846);
    captions.push((subject.name??(key==='brandt'?'The vendor':'The chandler'))+' restocks the wares.');
    note=(key==='brandt'?'Brandt opens a fresh tool chest.':'Cormac lands the new cargo at the counter.')+
      (held?' The reserved piece stays pinned.':' The free shelf turns over.');
    ask=()=>{
      w.time=beat-.005;w.vendorRestockAt=beat;
      w.update(1/60);
    };
    test=prior=>{
      check(v.stock(w)!==stock&&v.stock(w).length&&w.vendorRestockAt===beat*2,'no stock turn '+w.vendorRestockAt);
      if(held)check(pinned()&&v.stock(w).includes(first),'lost reserve');
      if(!prior){
        const cue=w.lastRestock.get(key);
        check(cue?.key===key&&cue.held===Number(held),'wrong restock '+JSON.stringify(cue));
      }
    };
  }
  const normal=w.text.bind(w);
  w.text=(pos,msg,...args)=>{calls.push(msg);return normal(pos,msg,...args);};
  w.notices=[];w.flashes=[];w.texts=[];
  function verify(prior){
    check(JSON.stringify(calls)===JSON.stringify(prior?captions:[]),'unexpected captions '+JSON.stringify(calls)+' expected '+captions);
    test(prior);
  }
  return {w,p,s,selector,subject,events,captions,evidence,note,ask,verify};
}
const modules={
  'sim/arena':'makeSimWorld','meta/account':'FEATURE','data/skills':'SKILLS','data/classes':'CLASSES',
  'engine/skills':'CLASS_KIT_RARITY','engine/gemitems':'findBagGem','data/vendors':'VENDORS',
};
const imports=Object.entries(modules).map(([from,keys])=>'import { '+keys.split(' ').map(k=>k+' as arrival_'+k).join(',')+' } from "./'+from+'";').join('\n');
const bindings=Object.values(modules).join(' ').split(' ').map(k=>k+':arrival_'+k).join(',');
exports.entry=require('./ascent-review.cjs').entry+'\n'+imports+'\nwindow.homecomingReview={'+bindings+',roster:'+roster.toString()+',prepare:'+prepare.toString()+'};';
// Offscreen capture advances 50 HUD frames without yielding to the image
// decoder. Warm both the outgoing kit and chosen portrait before filming.
exports.entry+='\nimport { loadAbilityArtwork as loadArrivalArt } from "./render/abilityArtworkCache";'
  +'\nimport { abilityArtworkUrl as arrivalUrl } from "./render/abilityArtwork";'
  +'\nwindow.homecomingReview.warm=ids=>Promise.all(ids.map(id=>loadArrivalArt(arrivalUrl("skill",id))));';

async function stage(row,prior){
  const api=window.homecomingReview,r=__game.renderer,ui=__game.ui,opt=__game.settings();
  const check=(ok,msg)=>{if(!ok)throw Error(row.id+' '+msg);};
  const restore=window.familyReview.seedGlobalRandom(63207);
  const saved=[ui.getWorld,ui.getAccount,opt.floatKinds,opt.noticeChannels,r.directorFocus,r.directorCinematic,r.worldOnly,r.baseZoom];
  const f=api.prepare(row,api,check),{w,p,selector}=f;
  ui.getWorld=()=>w;ui.getAccount=()=>w.account;
  opt.floatKinds=Object.fromEntries(window.popupBatch.floatKinds().map(k=>[k.id,prior]));
  opt.noticeChannels=Object.fromEntries(['world','events','war','civic'].map(k=>[k,prior]));
  r.directorCinematic=false;r.worldOnly=true;r.setBaseZoom(row.kind==='stock'?1.05:1.3);
  const cam=window.pairedCombat.camera(w,r,prior,480,106,true);
  const focus={x:f.subject.pos.x,y:f.subject.pos.y-33};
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
  const graft=row.kind==='graft',stock=row.kind==='stock';
  if(graft){
    ui.showSkillGraftPick(choice=>{
      check(choice===row.skill,'wrong choice');
      f.ask();
    });
  }else if(stock)ui.showVendor(w.localSeat.id);
  else ui.toggleCharSheet(w.localSeat.id);
  const panel=graft?ui.accountScreen:stock?ui.vendorMenu:ui.charSheet;
  const target=()=>panel.querySelector(selector);
  check(target()&&!target().disabled,'no control '+selector+' '+panel.innerText.slice(0,80));
  target().scrollIntoView({block:'center',inline:'nearest',behavior:'instant'});
  if(graft){
    target().click();
    const skills=[...new Set([row.skill,...p.skills.filter(Boolean).map(g=>g.def.id)])];
    const paintings=await api.warm(skills);
    check(paintings[0],'graft portrait did not load '+row.skill);
  }
  let origin;
  function anchor(){
    if(origin)return origin;
    if(graft)return {x:480,y:208,hud:true};
    const b=target().getBoundingClientRect();
    check(b.width&&b.height,'hidden action');
    return {x:Math.round(b.left+b.width/2),y:Math.round(b.top+b.height/2),rise:71};
  }
  function act(){
    origin=anchor();
    if(graft)panel.querySelector('#graft-go').click();
    else if(stock){f.ask();ui.refreshVendor();}
    else target().click();
    f.verify(prior);return origin;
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
    const cue=w.lastGraft.get(w.localSeat);
    const before=ctx.getImageData(240,102,480,192).data;
    w.lastGraft.delete(w.localSeat);
    try{
      ctx.fillStyle='#10141c';ctx.fillRect(0,0,960,300);
      reader.drawHudCluster(w,w.localSeat,'center',false);
    }finally{w.lastGraft.set(w.localSeat,cue);}
    const after=ctx.getImageData(240,102,480,192).data;
    let d=0;for(let k=0;k<before.length;k+=4)if(Math.abs(before[k]-after[k])+Math.abs(before[k+1]-after[k+1])+Math.abs(before[k+2]-after[k+2])>90)d++;
    if(i===21)check(d>120,'graft missing '+d);
    if(i===49)check(d<50,'graft did not fade '+d);
    return d>100;
  }
  api.live={...f,cam,focus,draw,check,prior,row,anchor,act,motion:ui.homecomingMotion,
    hud:graft?hud:null,selector:'canvas[data-homecoming-motion]',match:f.evidence,stop(){
      ui.homecomingMotion?.stop();ui.hideAll();
      [ui.getWorld,ui.getAccount,opt.floatKinds,opt.noticeChannels,r.directorFocus,r.directorCinematic,r.worldOnly]=saved;
      r.setBaseZoom(saved[7]);restore();delete api.live;
    }};
  return anchor();
}
function describeTake(take){
  const aliases={
    31570:'‹def.name› re-kindled',24568:'‹def.name› rides with you — the graft takes',
    57839:'The vendor restocks the wares.',57846:'The chandler restocks the wares.',
  };
  const src=take.recordedAt[0].line;
  if(!take.relatedCaptions.includes(aliases[src]))take.relatedCaptions.push(aliases[src]);
  const names=src===31570?['Before','Kindle','Recover','Packed','Settled']:
    src===24568?['Before','Bud','Graft','Destination','Settled']:
    src===57839?['Before','Open','Stock','Display','Settled']:['Before','Arrival','Land','Unload','Settled'];
  take.frames.forEach((f,i)=>{f.title=names[i];});
  return take;
}
exports.inspectBatches=require('./panel-comparison.cjs').panelComparison('homecoming',stage,describeTake,
  async win=>{
    // Let the folio complete its one-time entrance before a crop, including
    // when a subset of the course starts directly at the character page.
    await win.webContents.executeJavaScript('__game.ui.toggleCharSheet()');
    await new Promise(resolve=>setTimeout(resolve,850));
    await win.webContents.executeJavaScript('__game.ui.hideAll()');
  });

// The comparison build alone reinstates the original captions and auto-pack refusal.
const original=[
  ["    this.lastRekindle.set(seat, { skill: skillId, tilt: rand(-10, 10) });","    this.text(seat.actor.pos, `${def.name} re-kindled`, '#b06bd4', 13);"],
  [
    "    let dest: ArtGraft['dest'] = item ? 'spare' : 'spill';\n    if (item && !m.knownSkills.has(skillId)) {\n      // Auto-placement isn't a failed player command. Fold the reason into\n      // the pack animation, retaining the jitter draw of the old refusal.\n      const seated = this.learnSkill(item.uid, seat, undefined, () => { void rand(-10, 10); });\n      dest = seated ? 'bar' : this.meetsRequirements(skillId, seat) ? 'full' : 'requirements';\n    }\n    this.recalcSeat(seat);\n    this.markMetaDirty(seat);\n    this.lastGraft.set(seat, { skill: skillId, dest, at: this.time, tilt: rand(-10, 10) });",
    "    if (item && !m.knownSkills.has(skillId)) this.learnSkill(item.uid, seat);\n    this.recalcSeat(seat);\n    this.markMetaDirty(seat);\n    this.text(vec(seat.actor.pos.x, seat.actor.pos.y - 30),\n      `${def.name} rides with you — the graft takes`, '#7fe0d8', 14);"
  ],
  [
    "      this.noteStockTurn('brandt', smith, this.vendorStock, rand(-10, 10));",
    "      this.text(smith.pos, `${smith.name ?? 'The vendor'} restocks the wares.`, '#e8c87a', 13);"
  ],
  [
    "      this.noteStockTurn('chandler', chandler, this.chandlerStock, smith ? 0 : rand(-10, 10));",
    "      if (!smith) this.text(chandler.pos, `${chandler.name ?? 'The chandler'} restocks the wares.`, '#c8b06e', 13);"
  ]
];
exports.buildPlugins=mode=>mode.endsWith('-before')?[{
  name:'homecoming-original',enforce:'pre',
  transform(src,id){
    if(!id.replaceAll('\\','/').endsWith('/src/engine/world.ts'))return;
    src=src.replaceAll('\r\n','\n');
    for(const [now,old] of original){
      if(src.split(now).length!==2)throw Error('Homecoming baseline drift');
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
  const prior=process.argv.includes('--original');
  for(const row of rows){
    const restore=seedGlobalRandom(63207);
    try{
      const f=prepare(row,api,assert.ok);
      for(let i=0;i<35;i++)f.w.update(1/60);
      f.ask();f.verify(prior);
      if(!prior&&row.kind==='return'){
        const cue=f.w.lastRekindle.get(f.s);
        f.ask(); // a second copy must not be issued
        assert.equal(f.w.lastRekindle.get(f.s),cue,'rejected action replayed');
      }
    }catch(e){if(!failed.length)console.log(e.stack.slice(0,510));failed.push(row.id+': '+e.message);}
    finally{restore();}
  }
  if(failed.length){console.log(failed);throw Error(failed.length+' failed');}
  // These unusual inventory states are exercised separately from the
  // normal picker recordings. Keep manual learn failures independent.
  if(!prior){
    const restore=seedGlobalRandom(76401);
    try{
      const {makeSkillGem}=require('../src/engine/skills');
      const {freeCellCount}=require('../src/engine/gemitems');
      const w=api.makeSimWorld('warrior',76401),s=w.localSeat,m=s.meta,p=s.actor;
      const names=['heavy_strike','reckoning','piledriver','stone_skin','sunder_maul'];
      for(const id of names){
        const inst=makeSkillGem(api.SKILLS[id],1,'common'),slot=p.skills.indexOf(null);
        if(slot<0)break;
        p.skills[slot]=inst;m.knownSkills.set(id,inst);
      }
      assert.equal(p.skills.indexOf(null),-1);
      const calls=[],text=w.text.bind(w);
      w.text=(pos,msg,...args)=>{calls.push(msg);text(pos,msg,...args);};
      const skill='rend';
      assert.ok(w.meetsRequirements(skill,s));
      assert.ok(w.applySkillGraft(skill));
      assert.equal(w.lastGraft.get(s).dest,'full');
      assert.deepEqual(calls,[]);
      const packed=api.findBagGem(m.items,'skill',skill);
      assert.ok(packed);
      w.time+=2;
      assert.equal(w.learnSkill(packed.uid,s),false);
      assert.deepEqual(calls,['every seat is taken']);
      calls.length=0;
      while(freeCellCount(m.items)>0)
        assert.ok(w.grantSkillGemItem(s,makeSkillGem(api.SKILLS[skill],1,'common')));
      const before=w.drops.length;
      assert.ok(w.applySkillGraft(skill));
      assert.equal(w.lastGraft.get(s).dest,'spill');
      assert.equal(w.drops.length,before+1);
      assert.deepEqual(calls,[]);
      const cue=w.lastGraft.get(s);
      assert.equal(w.applySkillGraft('unregistered_graft_fixture'),false);
      assert.equal(w.lastGraft.get(s),cue);
      const market=api.makeSimWorld('warrior',311);
      market.loadZone('lastlight');
      const smith=market.actors.find(a=>market.hasNpcRole(a,'vendor'));
      const chandler=market.createMonster('townsfolk_chandler',1,smith.team);
      market.actors.push(chandler);
      market.restockVendor();
      assert.equal(market.lastRestock.get('brandt').keeper,smith.id);
      assert.equal(market.lastRestock.get('chandler').keeper,chandler.id);
      console.log('Full bar, manual refusal, overflow, invalid choice and two-merchant checks passed.');
    }finally{restore();}
  }
  console.log(rows.length+' homecoming actions verified.');
}