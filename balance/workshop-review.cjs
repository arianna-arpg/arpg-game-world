// Gear fitting, Smithing and Communion. The comparison course uses real
// item rolls, station positions, metagame actions and panel listeners.
const assert=require('node:assert/strict');
function roster(api){
  const rows=[];
  const families='life mana armor_flat evasion_flat es_flat poise_flat endurance_flat insight_flat thorns minion_life dmg_fire dmg_cold dmg_lightning dmg_chaos dmg_physical dmg_melee dmg_projectile dmg_spell dmg_aoe dmg_channel dmg_conjure dmg_construct dmg_writ dmg_optic dmg_armature dmg_cultivar dmg_leyden dmg_syzygy dmg_song dmg_tether'.split(' ');
  const add=(id,name,props)=>rows.push({id:'workshop-'+id.replaceAll('_','-'),name,...props});
  for(const kind of ['smith','oracle'])families.forEach((affix,i)=>{
    const title=kind==='smith'?'Inscribe':'Commune';
    add(kind+'-'+affix,title+' · '+affix.replace(/^dmg_/,'').replaceAll('_',' '),{kind,affix,worn:i%2===1,rank:1+i%api.maxRankFor(api.ITEM_AFFIXES[affix])});
  });
  for(const swap of [false,true])for(const slot of api.EQUIP_SLOTS.filter(s=>s.enabled))
    add((swap?'swap-':'fit-')+slot.id,(swap?'Replace':'Equip')+' · '+slot.label,{kind:'fit',swap,slot:slot.id});
  return rows;
}

function prepare(row,api,check){
  const w=api.makeSimWorld('warrior',77695),p=w.player,s=w.localSeat,m=s.meta;
  const {kind,affix,rank,swap}=row,fit=kind==='fit',smith=kind==='smith';
  for(const name of ['SALVAGE_STATION','ORACLE_STONE','UNLOCK_ALL_GEMS'])w.account.features.add(api.FEATURE[name]);
  w.loadZone('lastlight');
  const station=kind==='oracle'?'oracle':'salvage';
  const site=w.stationAnchor(station);
  check(site,'missing station');p.pos={x:site.pos.x,y:site.pos.y+48};p.tier=site.tier;
  check(w.stationReach(station,s),'station range');
  m.items=[];m.equipped={};w.account.craftLore={};p.level=80;
  const def=api.ITEM_AFFIXES[affix];
  const slotDef=api.EQUIP_SLOTS.find(x=>x.id===row.slot);
  const base=Object.values(api.ITEM_BASES).find(b=>b.dropWeight>0&&
    (fit?slotDef.accepts.includes(b.category):
    api.EQUIP_SLOTS.some(x=>x.enabled&&x.accepts.includes(b.category))&&api.affixPoolsFor(b,w.account)[def.kind].includes(def)));
  check(base,'missing eligible base');
  const slot=row.slot??api.EQUIP_SLOTS.find(x=>x.enabled&&x.accepts.includes(base.category)).id;
  const gear=(rarity,ids=[])=>api.forgeItem({baseId:base.id,rarity,ilvl:55,quality:.45,affixes:ids.map(id=>({id})),sockets:0});
  const item=fit?gear(swap?'rare':'magic',['life']):smith?gear('common'):gear('magic',[affix]);
  check(item,'missing target');
  if(kind==='oracle')check(item.affixes[0]?.id===affix,'no natural line');
  const prev=swap?gear('common'):null;
  if(prev)m.equipped[slot]=prev;
  if(slot==='ring2'||(swap&&slot==='ring1'))m.equipped[slot==='ring1'?'ring2':'ring1']=gear('common');
  if(row.worn)m.equipped[slot]=item;else check(api.autoPlace(m.items,item),'cannot fit');
  if(smith)w.account.craftLore[def.family]={rank,progress:0};
  w.recalcSeat(s);
  const cost=fit?null:smith?api.CRAFT_CFG.cost(rank):api.oracleRerollCost(item.rarity);
  if(cost)m.essences[cost.essence]=cost.count+10;
  const events=[fit?56911:smith?57447:27897],calls=[],normal=w.text.bind(w);
  const captions=[fit?item.name:smith?'crafted: '+(def.names.at(-1)??def.id):'the stone reshapes it — and seals it'];
  w.text=(pos,msg,...args)=>{calls.push(msg);return normal(pos,msg,...args);};
  w.flashes=[];w.notices=[];w.texts=[];
  const original=item.affixes[0];
  const ask=()=>w.requestMeta(fit?{t:'equipItem',uid:item.uid,slot}:smith?
    {t:'craftAffix',uid:item.uid,affixId:affix,score:1}:{t:'rerollAffix',uid:item.uid,affix:0,score:1});
  function verify(prior){
    if(fit){
      check(m.equipped[slot]===item&&!m.items.includes(item),'wrong slot '+slot+' '+calls);
      if(prev)check(m.items.includes(prev),'displaced gear missing');
    }else{
      check(m.essences[cost.essence]===10,'payment '+JSON.stringify(cost)+' '+calls);
      const line=item.affixes[0];
      check(line&&line!==original&&line.id===affix&&item.affixes.length===1,'line not rolled');
      check(smith?line.crafted&&!line.locked:line.locked&&!line.crafted&&!line.sealed,'wrong binding');
      check(row.worn?m.equipped[slot]===item:m.items.includes(item),'moved piece');
    }
    check(calls.length===(prior?1:0)&&(!prior||calls[0]===captions[0]),'unexpected captions '+JSON.stringify(calls));
    if(!prior){
      const cue=w.lastWorkshop.get(s);
      check(cue?.kind===kind&&cue.uid===item.uid&&cue.rarity===item.rarity,'missing receipt');
      if(fit)check(cue.slot===slot&&cue.swap===swap&&cue.category===base.category,'wrong fitting');
      else check(cue.affix===affix&&cue.tier===item.affixes[0].tier,'wrong roll feedback');
    }
  }
  const note=fit?(swap?'The previous piece returns to the bag. ':'')+'The fitting closes on the new piece in its actual slot.':
    (smith?'Heat inscribes a crafted line.':'The Oracle rerolls a natural line and locks it against further Communion.')+
    (row.worn?' The piece is worn.':' The piece stays in the bag.');
  return {w,p,s,item,slot,prev,ask,verify,events,captions,note};
}
const modules={
  'sim/arena':'makeSimWorld','meta/account':'FEATURE','engine/itemgen':'forgeItem affixPoolsFor',
  'data/itemaffixes':'ITEM_AFFIXES','data/itembases':'ITEM_BASES','data/essences':'oracleRerollCost',
  'engine/inventory':'autoPlace','engine/items':'EQUIP_SLOTS','engine/crafting':'CRAFT_CFG maxRankFor',
};
const imports=Object.entries(modules).map(([from,keys])=>'import { '+keys.split(' ').map(k=>k+' as workshop_'+k).join(',')+' } from "./'+from+'";').join('\n');
const bindings=Object.values(modules).join(' ').split(' ').map(k=>k+':workshop_'+k).join(',');
exports.entry=require('./ascent-review.cjs').entry+'\n'+imports+'\nwindow.workshopReview={'+bindings+',roster:'+roster.toString()+',prepare:'+prepare.toString()+'};';

// Run the actual mini-game with a local deterministic clock. Finish by
// dispatching timed strikes or moving over each displayed rune.
function playStationGame(api,ui,button,smith,check,atStart){
  const interval=window.setInterval,clear=window.clearInterval,timeout=window.setTimeout;
  let clock=performance.now(),step,active=true;
  const timers=[];
  window.setInterval=fn=>{step=fn;return -42;};
  window.clearInterval=id=>{if(id===-42)active=false;else clear(id);};
  window.setTimeout=(fn,ms,...args)=>{
    if(!smith&&(ms===90||ms===140)){timers.push([fn,ms]);return -1;}
    return timeout(fn,ms,...args);
  };
  Object.defineProperty(performance,'now',{configurable:true,value:()=>clock});
  try{
    button().click();
    check(step&&ui.minigameActive,'mini-game never opened');
    atStart?.();
    if(smith){
      const box=document.querySelector('#smith-fill').closest('.interface-dialog');
      let next=0;
      for(let tick=0;active&&tick<1500;tick++){
        if(tick*.02>=next){
          box.dispatchEvent(new MouseEvent('mousedown',{bubbles:true}));
          next+=api.CRAFT_CFG.smith.sweepPeriod/2;
        }
        clock+=20;step();
      }
    }else{
      const field=document.querySelector('#rune-field');
      for(let i=0;i<api.CRAFT_CFG.runes.count;i++){
        const b=field.lastElementChild.getBoundingClientRect();
        clock+=175;
        field.dispatchEvent(new MouseEvent('mousemove',{bubbles:true,clientX:b.x+b.width/2,clientY:b.y+b.height/2}));
        check(timers.length===2,'missed rune '+i);
        for(const [fn] of timers.splice(0))fn();
      }
    }
    check(!active&&!ui.minigameActive,'mini-game did not close');
  }finally{
    delete performance.now;
    window.setInterval=interval;window.clearInterval=clear;window.setTimeout=timeout;
  }
}

exports.entry+='\nwindow.workshopReview.playStationGame='+playStationGame.toString()+';';
function stage(row,prior){
  const api=window.workshopReview,r=__game.renderer,ui=__game.ui,opt=__game.settings();
  const check=(ok,msg)=>{if(!ok)throw Error(row.id+' '+msg);};
  const restore=window.familyReview.seedGlobalRandom(63207);
  const saved=[ui.getWorld,ui.getAccount,opt.floatKinds,opt.noticeChannels,r.directorFocus,r.directorCinematic,r.worldOnly,r.baseZoom];
  const f=api.prepare(row,api,check),{w,p,item:it,slot}=f;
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
  const fit=row.kind==='fit',smith=row.kind==='smith';
  if(fit)ui.openInventory(w.localSeat.id);
  else if(smith){ui.showSalvage();ui.salvageMenu.querySelector('[data-stab="craft"]').click();}
  else ui.showOracle();
  const panel=fit?ui.inventory:smith?ui.salvageMenu:ui.oracleMenu;
  const selector=fit?'[data-doll="'+slot+'"]':'[data-'+(smith?'ctar':'otar')+'="'+it.uid+'"]';
  const target=()=>panel.querySelector(selector);
  check(target(),'missing target '+selector);
  if(!fit)target().click();
  const button=()=>panel.querySelector(fit?'[data-bag-item][data-item-uid="'+it.uid+'"]':smith?'[data-craft="'+it.uid+':'+row.affix+'"]':'[data-commune="'+it.uid+':0"]');
  check(button()&&!button().disabled,'missing action '+panel.innerText.slice(-190));
  target().scrollIntoView({block:'center',inline:'nearest',behavior:'instant'});
  let origin;
  function anchor(){
    if(origin)return origin;
    const b=target().getBoundingClientRect();
    check(b.width&&b.height,'hidden target');
    return {x:Math.round(b.left+b.width/2),y:Math.round(b.top+b.height/2),rise:68};
  }
  function act(){
    origin=anchor();
    // Both rings filled: double-click picks the first slot. Target the right
    // one explicitly with the same request and repaint as the aimed drop.
    if(fit&&row.swap&&slot==='ring2'){f.ask();ui.refreshInventory();ui.refreshCharSheet();}
    else if(fit)button().dispatchEvent(new MouseEvent('dblclick',{bubbles:true}));else api.playStationGame(api,ui,button,smith,check);
    f.verify(prior);
    return origin;
  }
  api.live={...f,cam,focus,draw,check,prior,row,anchor,act,motion:ui.workshopMotion,
    selector:'canvas[data-workshop-motion]',match:{action:row.id,slot,line:fit?null:it.affixes},stop(){
      ui.workshopMotion?.stop();ui.hideAll();
      [ui.getWorld,ui.getAccount,opt.floatKinds,opt.noticeChannels,r.directorFocus,r.directorCinematic,r.worldOnly]=saved;
      r.setBaseZoom(saved[7]);restore();delete api.live;
    }};
  return anchor();
}
function describeTake(take){
  if(take.id.includes('-smith-'))take.relatedCaptions.push('crafted: ‹option.def.names[option.def.names.length - 1] ?? option.def.id›');
  else if(!take.id.includes('-oracle-'))take.relatedCaptions.push('Blood Brand');
  const names=take.id.includes('-smith-')?['Before','Temper','Engrave','Cool','Settled']:
    take.id.includes('-oracle-')?['Before','Commune','Reshape','Lock','Settled']:
    ['Before',take.id.includes('-swap-')?'Exchange':'Fit','Fasten','Polish','Settled'];
  take.frames.forEach((f,i)=>{f.title=names[i];});
  return take;
}
exports.inspectBatches=require('./panel-comparison.cjs').panelComparison('workshop',stage,describeTake);
// The old calls exist only in the comparison build.
const original=[
  [
    "    this.lastWorkshop.set(seat, { kind: 'oracle', uid, rarity: item.rarity,\n      affix: rolled.id, index: affixIdx, tier: rolled.tier, tilt: rand(-10, 10) });",
    "    this.text(seat.actor.pos, 'the stone reshapes it — and seals it', '#b06bd4', 13);"
  ],
  [
    "    this.lastWorkshop.set(seat, { kind: 'fit', uid, rarity: item.rarity,\n      slot: slot.id, category: base.category, swap: !!prev, tilt: rand(-10, 10) });",
    "    this.text(p.pos, item.name, ITEM_RARITIES[item.rarity].color, 13);"
  ],
  [
    "    this.lastWorkshop.set(seat, { kind: 'smith', uid, rarity: item.rarity,\n      affix: rolled.id, index: item.affixes.length - 1, tier: rolled.tier, tilt: rand(-10, 10) });",
    "    this.text(seat.actor.pos, `crafted: ${option.def.names[option.def.names.length - 1] ?? option.def.id}`, '#b06bd4', 13);"
  ]
];
exports.buildPlugins=mode=>mode.endsWith('-before')?[{
  name:'workshop-original',enforce:'pre',
  transform(src,id){
    if(!id.replaceAll('\\','/').endsWith('/src/engine/world.ts'))return;
    src=src.replaceAll('\r\n','\n');
    for(const [now,old] of original){
      if(src.split(now).length!==2)throw Error('Workshop baseline drift');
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
        const cue=f.w.lastWorkshop.get(f.s);
        f.ask(); // already equipped, already inscribed, or already locked
        assert.equal(f.w.lastWorkshop.get(f.s),cue,'rejected action replayed');
      }
    }catch(e){if(!failed.length)console.log(e.stack.slice(0,510));failed.push(row.id+': '+e.message);}
    finally{restore();}
  }
  if(failed.length){console.log(failed.slice(0,5),failed.slice(-3));throw Error(failed.length+' failed');}
  console.log(rows.length+' workshop actions verified.');
}