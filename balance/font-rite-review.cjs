// Native Sacrificial Font comparisons. All rows use the station's own buttons.
const assert=require('node:assert/strict');
function roster(api){
  const rows=[];
  const arts='cleave war_cry spear_recall frost_nova chain_lightning flame_arrow summon_bone_golem tame_beast ballista_sentry shadow_step consecration trumpet_peal cinder_writ silvered_speculum leyden_needle rootstock_bulb hollow_star doom_bell'.split(' ');
  const add=(id,name,row)=>rows.push({id:'font-'+id.replaceAll('_','-'),name,...row});
  for(const rarity of Object.keys(api.SKILL_RARITIES)){
    for(const [i,skill] of arts.entries()){
      const emp=rarity==='legendary';
      add(rarity+'-'+skill,(emp?'Empower':'Reforge '+api.SKILL_RARITIES[rarity].label)+' · '+api.SKILLS[skill].name,
        {kind:emp?'empower':'reforge',tab:'merge',rarity,skill,i});
    }
  }
  for(const [i,skill] of arts.entries())
    add('unmake-'+skill,'Unmake · '+api.SKILLS[skill].name,{kind:'unmake',tab:'reset',skill,i});
  for(const dir of ['up','down'])for(const tier of api.ABILITY_ESSENCES.map(d=>d.tier)){
    const next=tier+(dir==='up'?1:-1);
    if(next>=1&&next<=api.ABILITY_ESSENCES.length)
      add(dir+'-'+tier,(dir==='up'?'Refine':'Break')+' · '+api.abilityEssenceOfTier(tier).label,{kind:dir,tab:'convert',tier,next});
  }
  return rows;
}

function prepare(row,api,check){
  const w=api.makeSimWorld('warrior',63207),p=w.player,s=w.localSeat,m=s.meta;
  const {kind,skill,rarity,tab,i,tier,next}=row;
  const def=api.SKILLS[skill],cfg=api.FONT_CFG;
  const emp=kind==='empower',merge=tab==='merge',reset=tab==='reset';
  w.account.features.add(api.FEATURE.UNLOCK_ALL_GEMS);
  w.loadZone('lastlight');
  const font=w.fonts[0];
  check(font,'missing Font');
  p.pos={x:font.pos.x,y:font.pos.y+54};p.tier=font.tier??0;
  check(w.nearFont(s),'out of reach');
  p.level=80;
  m.items=[];m.abilityEssences={};
  const plant=(inst,count)=>{
    const graph=api.treeGraph(inst.def);
    check(graph,'no tree '+skill);
    for(let j=0;j<count;j++){
      const choices=graph.order.filter(id=>!inst.treeNodes?.includes(id)&&!api.treeNodeRefusal(inst,id));
      if(!choices.length)break;
      const node=choices[(i+j*2)%choices.length];
      (inst.treeNodes??=[]).push(node);
    }
    check(inst.treeNodes?.length,'no valid start '+skill);
  };
  const put=inst=>{
    const it=api.makeSkillGemItem(inst);
    check(api.autoPlace(m.items,it),'bag full');return it;
  };
  const evidence={action:row.id},events=[],captions=[];
  let note,selector,ask,verifyResult;
  if(merge){
    const need=api.skillMergePlan([],skill,rarity).need;
    const inputs=[],legendary=api.SKILL_EMPOWERMENT;
    for(let j=0;j<need;j++){
      const inst=api.makeSkillGem(def,j?6+j:16,rarity);
      if(!j||emp)plant(inst,j?1:2);
      if(emp)inst.empowermentRank=j?i%3:1+i%5;
      if(j<2){
        const compatible=Object.values(api.SUPPORTS).filter(d=>!d.noDrop&&api.supportFitsInst(d,inst));
        if(compatible.length){
          const support=compatible[(i*13+j)%compatible.length];
          inst.sockets[0]=api.mintSupportInstance(support,1);
        }
      }
      inputs.push(put(inst));
    }
    const locked=put(api.makeSkillGem(def,1,rarity));locked.locked=true;
    const free=api.makeSkillGem(def,1,rarity);free.granted=true;
    const grant=put(free);
    const plan=api.skillMergePlan(m.items,skill,rarity);
    check(plan.result&&plan.barred===2&&plan.taken.length===need,'bad preview '+plan.refusal);
    const final=plan.result, keeper=api.skillOfGemItem(plan.taken[0]);
    const returned=plan.returnSockets.flatMap(it=>api.skillOfGemItem(it).sockets.filter(Boolean).map(g=>g.def.id));
    const rank=api.empowermentRank(final);
    if(emp)check(rank===api.empowermentRank(keeper)+legendary.ranksPerMerge+(legendary.preserveDonorRanks?plan.taken.slice(1).reduce((n,it)=>n+api.empowermentRank(api.skillOfGemItem(it)),0):0),'rank');
    Object.assign(evidence,{need,rank,rarity:final.rarity,level:final.level,returned,kept:keeper.treeNodes});
    selector='[data-fontmerge="'+skill+':'+rarity+'"]';
    captions.push(api.skillInstanceName(final)+' reforged — '+api.SKILL_RARITIES[final.rarity].label);events.push(24741);
    note=(emp?'Legendary rank '+rank+'. The keeper retains its sockets.':'The Font takes '+need+' copies and returns one '+api.SKILL_RARITIES[final.rarity].label+' Art.')+
      ' The tree stays. '+returned.length+' Inscriptions return to the bag.';
    ask=()=>w.requestMeta({t:'fontMerge',skillId:skill,rarity});
    verifyResult=cue=>{
      check(m.items.includes(locked)&&m.items.includes(grant)&&inputs.every(it=>!m.items.includes(it)),'barred copy consumed or donor left');
      const bag=m.items.filter(it=>it!==locked&&it!==grant);
      const copies=bag.map(api.skillOfGemItem).filter(Boolean);
      const result=copies[0];
      check(copies.length===1&&result.def.id===skill&&result.rarity===final.rarity&&result.level===16,'wrong output');
      check(api.empowermentRank(result)===rank&&JSON.stringify(result.treeNodes)===JSON.stringify(keeper.treeNodes),'rank or tree lost');
      const cargo=bag.map(api.supportOfGemItem).filter(Boolean).map(g=>g.def.id);
      check(JSON.stringify(cargo.sort())===JSON.stringify([...returned].sort()),'Inscription return');
      const kept=emp?keeper.sockets[0]?.def.id:undefined;
      check(result.sockets[0]?.def.id===kept,'keeper socket');
      if(cue)check(cue.copies===need&&cue.result===result.rarity&&cue.rank===rank&&cue.held[0]===kept&&
        JSON.stringify(cue.returned)===JSON.stringify(returned),'bad merge cue');
    };
  }else if(reset){
    const level=Math.max(def.tree.level,api.SKILL_LEVEL_BANDS[i%api.SKILL_LEVEL_BANDS.length]);
    const inst=api.makeSkillGem(def,level,'legendary');
    m.knownSkills.set(skill,inst);
    check(!w.memorySecondaryRefusal(skill),'sealed '+skill);
    plant(inst,1+i%4);
    const picked=[...inst.treeNodes],from=api.abilityEssenceOfTier(api.essenceTierForLevel(level));
    Object.assign(evidence,{picked,from:from.id});
    m.abilityEssences[from.id]=cfg.reset.count+2;
    selector='[data-fontreset="'+skill+'"]';
    captions.push('the font unmakes the choice');events.push(24812);
    note='All '+picked.length+' spent '+(picked.length===1?'point returns':'points return')+' to the Art. The Font charges '+cfg.reset.count+' × '+from.label+'.';
    ask=()=>w.requestMeta({t:'fontReset',skillId:skill});
    verifyResult=cue=>{
      check(m.knownSkills.get(skill)===inst&&inst.level===level&&!inst.treeNodes?.length&&m.abilityEssences[from.id]===2,'refund failed');
      if(cue)check(JSON.stringify(cue.nodes)===JSON.stringify(picked)&&cue.tier===from.tier,'wrong branch');
    };
  }else{
    const up=kind==='up',from=api.abilityEssenceOfTier(tier),to=api.abilityEssenceOfTier(next);
    const paid=up?cfg.convertUp:1,gain=up?1:cfg.convertDown;
    Object.assign(evidence,{paid,gain,from:from.id,to:to.id});
    m.abilityEssences[from.id]=paid;m.abilityEssences[to.id]=4;
    selector='[data-fontconv="'+tier+':'+kind+'"]';
    captions.push(paid+'× '+from.glyph+' → '+gain+'× '+to.glyph+' '+to.label);events.push(up?24765:24775);
    note=paid+' × '+from.label+' becomes '+gain+' × '+to.label+'. The exchange rate stays on the row.';
    ask=()=>w.requestMeta({t:'fontConvert',tier,dir:kind});
    verifyResult=cue=>{
      check(m.abilityEssences[from.id]===0&&m.abilityEssences[to.id]===4+gain,'wallet');
      if(cue)check(cue.from===tier&&cue.to===next&&cue.paid===paid&&cue.gain===gain,'conversion');
    };
  }
  const calls=[],normal=w.text.bind(w);
  w.text=(pos,msg,...args)=>{calls.push(msg);return normal(pos,msg,...args);};
  w.flashes=[];w.notices=[];w.texts=[];
  function verify(prior){
    const cue=prior?null:w.lastFont.get(s);
    check(prior||(cue?.kind===kind&&cue.skill===skill),'wrong cue '+JSON.stringify(cue)+' '+calls);
    check(calls.length===(prior?1:0)&&(!prior||calls[0]===captions[0]),'unexpected caption '+JSON.stringify(calls));
    verifyResult(cue);
  }
  return {w,p,s,evidence,selector,ask,verify,events,captions,note};
}
const modules={
  'sim/arena':'makeSimWorld','meta/account':'FEATURE','data/skills':'SKILLS','data/supports':'SUPPORTS',
  'engine/skills':'makeSkillGem SKILL_RARITIES SKILL_LEVEL_BANDS essenceTierForLevel treeNodeRefusal supportFitsInst',
  'engine/skilltree':'treeGraph','engine/skillMerge':'skillMergePlan','engine/supportbase':'mintSupportInstance',
  'engine/skillEmpowerment':'skillInstanceName empowermentRank','data/skillEmpowerment':'SKILL_EMPOWERMENT',
  'engine/inventory':'autoPlace','engine/gemitems':'makeSkillGemItem skillOfGemItem supportOfGemItem',
  'data/essences':'ABILITY_ESSENCES FONT_CFG abilityEssenceOfTier',
};
const imports=Object.entries(modules).map(([from,keys])=>'import { '+keys.split(' ').map(k=>k+' as fontRite_'+k).join(',')+' } from "./'+from+'";').join('\n');
const bindings=Object.values(modules).join(' ').split(' ').map(k=>k+':fontRite_'+k).join(',');
exports.entry=require('./ascent-review.cjs').entry+'\n'+imports+'\nwindow.fontReview={'+bindings+',roster:'+roster.toString()+',prepare:'+prepare.toString()+'};';

function stage(row,prior){
  const api=window.fontReview,r=__game.renderer,ui=__game.ui,opt=__game.settings();
  const check=(ok,msg)=>{if(!ok)throw Error(row.id+' '+msg);};
  const restore=window.familyReview.seedGlobalRandom(63207);
  const saved=[ui.getWorld,ui.getAccount,opt.floatKinds,opt.noticeChannels,r.directorFocus,r.directorCinematic,r.worldOnly,r.baseZoom];
  const f=api.prepare(row,api,check),{w,p,selector}=f;
  ui.getWorld=()=>w;ui.getAccount=()=>w.account;
  opt.floatKinds=Object.fromEntries(window.popupBatch.floatKinds().map(k=>[k.id,prior]));
  opt.noticeChannels=Object.fromEntries(['world','events','war','civic'].map(k=>[k,prior]));
  r.directorCinematic=false;r.worldOnly=true;r.setBaseZoom(1.3);
  const cam=window.pairedCombat.camera(w,r,prior,480,106,true);
  const focus={x:p.pos.x,y:p.pos.y-36};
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
  ui.fontTab='merge';ui.showFont(w.localSeat.id);
  const panel=ui.fontMenu;
  const tab=panel.querySelector('[data-fonttab="'+row.tab+'"]');
  check(tab,'missing tab '+row.tab);tab.click();
  const target=()=>panel.querySelector(selector);
  check(target()&&!target().disabled,'missing action '+selector+' '+panel.innerText.slice(-160));
  target().scrollIntoView({block:'center',inline:'nearest',behavior:'instant'});
  let origin;
  function anchor(){
    if(origin)return origin;
    const b=target().getBoundingClientRect();
    check(b.width&&b.height,'hidden action');
    return {x:Math.round(b.left+b.width/2-38),y:Math.round(b.top+b.height/2),rise:68};
  }
  function act(){
    origin=anchor();target().click();
    f.verify(prior);return origin;
  }
  api.live={...f,cam,focus,draw,check,prior,row,anchor,act,motion:ui.fontRiteMotion,
    selector:'canvas[data-font-rite-motion]',match:f.evidence,stop(){
      ui.fontRiteMotion?.stop();ui.hideAll();
      [ui.getWorld,ui.getAccount,opt.floatKinds,opt.noticeChannels,r.directorFocus,r.directorCinematic,r.worldOnly]=saved;
      r.setBaseZoom(saved[7]);restore();delete api.live;
    }};
  return anchor();
}
function describeTake(take){
  const aliases={
    24741:'‹skillInstanceName(plan.result)› reforged — ‹SKILL_RARITIES[plan.result.rarity!].label›',
    24765:'‹FONT_CFG.convertUp›× ‹from.glyph› → 1× ‹to.glyph› ‹to.label›',
    24775:'1× ‹from.glyph› → ‹FONT_CFG.convertDown›× ‹to.glyph› ‹to.label›',
  };
  const src=take.recordedAt[0].line;
  if(aliases[src])take.relatedCaptions.push(aliases[src]);
  const names=src===24765?['Before','Gather','Refine','Higher tier','Settled']:
    src===24775?['Before','Fracture','Split','Lower tier','Settled']:
    src===24812?['Before','Branch','Unmake','Refund','Settled']:
    take.id.startsWith('font-legendary-')?['Before','Keeper','Empower','Crown','Settled']:
    ['Before','Copies','Reforge','Rarity','Settled'];
  take.frames.forEach((f,i)=>{f.title=names[i];});
  return take;
}
exports.inspectBatches=require('./panel-comparison.cjs').panelComparison('font',stage,describeTake);
// Restore the original notifications only for the before recording.
const original=[
  [
    "    this.lastFont.set(seat, {\n      kind: rarity === 'legendary' ? 'empower' : 'reforge', skill: skillId,\n      copies: plan.taken.length, source: rarity, result: plan.result.rarity!,\n      rank: empowermentRank(plan.result), held: plan.result.sockets.flatMap(g => g ? [g.def.id] : []),\n      returned: pried.map(g => g.def.id), tilt: rand(-10, 10),\n    });",
    "    this.text(vec(p.pos.x, p.pos.y - 40),\n      skillInstanceName(plan.result) + ' reforged — ' + SKILL_RARITIES[plan.result.rarity!].label,\n      SKILL_RARITIES[plan.result.rarity!].color, 14);"
  ],
  [
    "      this.lastFont.set(seat, { kind: dir, from: tier, to: to.tier,\n        paid: FONT_CFG.convertUp, gain: 1, tilt: rand(-10, 10) });",
    "      this.text(p.pos, `${FONT_CFG.convertUp}× ${from.glyph} → 1× ${to.glyph} ${to.label}`, to.color, 12);"
  ],
  [
    "      this.lastFont.set(seat, { kind: dir, from: tier, to: to.tier,\n        paid: 1, gain: FONT_CFG.convertDown, tilt: rand(-10, 10) });",
    "      this.text(p.pos, `1× ${from.glyph} → ${FONT_CFG.convertDown}× ${to.glyph} ${to.label}`, to.color, 12);"
  ],
  [
    "    this.lastFont.set(seat, { kind: 'unmake', skill: skillId, nodes: refundedNodes,\n      tier: cost.tier, paid: cost.count, tilt: rand(-10, 10) });",
    "    this.text(vec(p.pos.x, p.pos.y - 20), 'the font unmakes the choice', '#b06bd4', 13);"
  ]
];
exports.buildPlugins=mode=>mode.endsWith('-before')?[{
  name:'font-rite-original',enforce:'pre',
  transform(src,id){
    if(!id.replaceAll('\\','/').endsWith('/src/engine/world.ts'))return;
    src=src.replaceAll('\r\n','\n');
    for(const [now,old] of original){
      if(src.split(now).length!==2)throw Error('Font baseline drift');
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
  const prior=process.argv.includes('--original');
  for(const row of rows){
    const restore=seedGlobalRandom(63207);
    try{
      const f=prepare(row,api,assert.ok);
      for(let i=0;i<35;i++)f.w.update(1/60);
      f.ask();f.verify(prior);
      if(!prior){
        const cue=f.w.lastFont.get(f.s);
        f.ask(); // exhausted inputs or already unmade
        assert.equal(f.w.lastFont.get(f.s),cue,'rejected action replayed');
      }
    }catch(e){if(!failed.length)console.log(e.stack.slice(0,510));failed.push(row.id+': '+e.message);}
    finally{restore();}
  }
  if(failed.length){console.log(failed);throw Error(failed.length+' failed');}
  console.log(rows.length+' Font actions verified.');
}