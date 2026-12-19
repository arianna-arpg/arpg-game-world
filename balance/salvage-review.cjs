// Salvage mysteries: live bag, sweep controls and confirmations at Lastlight.
const assert=require('node:assert/strict');
function roster(api) {
  const out=[];
  const add=(id,name,props)=>out.push({id:'salvage-'+id.replaceAll('_','-'),name,...props});
  const families='life mana armor_flat evasion_flat es_flat poise_flat endurance_flat insight_flat thorns minion_life dmg_fire dmg_cold dmg_lightning dmg_chaos dmg_physical dmg_melee dmg_projectile dmg_spell dmg_aoe dmg_channel dmg_conjure dmg_construct dmg_writ dmg_optic dmg_armature dmg_cultivar dmg_leyden dmg_syzygy dmg_song dmg_tether'.split(' ');
  families.forEach((id,i)=>{
    const def=api.ITEM_AFFIXES[id];
    const rank=1+i%Math.min(5,def.tiers.filter(t=>!t.magicOnly).length);
    add('study-'+id,'Study · '+id.replaceAll('_',' ')+' · Rank '+rank,{type:'study',lane:'break',idAffix:id,rank});
  });
  for(const lane of ['break','sell']){
    const title=lane==='break'?'Break':'Sell';
    for(const cat of ['item','skill','support']){
      const filters=cat==='support'?['all']:['all','common','magic','rare',cat==='item'?'unique':'legendary'];
      for(const filter of filters){
        const rarity=filter==='all'?undefined:filter;
        add(lane+'-'+cat+'-'+filter,title+' · '+({item:'Gear',skill:'Arts',support:'Inscriptions'})[cat]+' · '+filter,
          {type:'sweep',lane,cat,rarity});
      }
    }
    for(const art of ['cleave','war_cry','frost_storm','flame_imbuement'])
      add(lane+'-spark-'+art,title+' · Granted '+api.SKILLS[art].name,{type:'spark',lane,art});
  }
  for(const kind of api.MEMORY_KIND_IDS)for(const count of [1,6]){
    add('pouch-'+kind+'-'+count,'Sell · '+api.MEMORY_KINDS[kind].name+' ×'+count,{type:'pouch',kind,count,lane:'sell'});
  }
  return out;
}

function prepare(row,api,check){
  const w=api.makeSimWorld('warrior',63207),p=w.player,s=w.localSeat,m=s.meta;
  const {type,lane,cat,rarity,idAffix,rank,art,kind,count}=row;
  const bench=lane==='break';
  w.account.features.add(api.FEATURE.SALVAGE_STATION);
  if(type==='study')w.account.features.add(api.FEATURE.UNLOCK_ALL_GEMS);
  w.loadZone('lastlight');
  const site=bench?w.stationAnchor('salvage'):w.actors.find(a=>w.hasNpcRole(a,'vendor')&&!a.dead);
  check(site,'missing station');
  p.pos={x:site.pos.x+(bench?0:25),y:site.pos.y+(bench?55:0)};p.tier=site.tier;
  check(bench?w.stationReach('salvage'):w.nearScrapVendor(s),'out of reach');
  m.items=[];w.account.craftLore={};
  const stock=[],retained=[],captions=[],events=[],ranks=[],paid={};
  const put=(it,keep=false)=>{
    check(it&&api.autoPlace(m.items,it),'cannot fit item');
    (keep?retained:stock).push(it);return it;
  };
  const grant=pay=>{if(pay)paid[pay.essence]=(paid[pay.essence]??0)+pay.count;};
  const roll=(baseId,rarity,ids=[])=>api.forgeItem({baseId,rarity,ilvl:55,quality:.73,affixes:ids.map(id=>({id})),sockets:0});
  const book=(id,n)=>{
    const family=api.ITEM_AFFIXES[id].family;
    w.account.craftLore[family]={rank:n-1,progress:api.CRAFT_CFG.stepsPerRank[n-1]-1};
    ranks.push({family,rank:n});
  };
  const skill=(id,r='common',free=false)=>{
    const inst=api.makeSkillGem(api.SKILLS[id],1,r);if(free)inst.granted=true;
    return api.makeSkillGemItem(inst);
  };
  if(type==='study'){
    const def=api.ITEM_AFFIXES[idAffix];
    const base=Object.values(api.ITEM_BASES).find(b=>b.dropWeight>0&&['chest','helmet','boots','belt','ring','gloves','amulet','legs'].includes(b.category)&&api.affixPoolsFor(b,w.account)[def.kind].includes(def));
    check(base,'no eligible base '+idAffix);
    const it=put(roll(base.id,'magic',[idAffix]));
    check(it.affixes[0]?.id===idAffix,'illegal '+idAffix);
    book(idAffix,rank);grant(api.salvageItemYield(it));events.push(57330);
  }else if(type==='pouch'){
    put(api.makeMemoryItem(kind,Array.from({length:count},(_,i)=>({d:'zombie',s:250+i}))));
    grant(api.sellMemoryYield(kind,count));
    captions.push(count+' '+api.MEMORY_CFG.strings.sold);events.push(57319);
  }else if(type==='spark'){
    put(skill(art,'common',true));
    captions.push('the granted spark breaks into nothing');events.push(57278);
  }else{
    if(cat==='item'){
      const ids=['chest_armor','gloves_armor','helmet_armor'];
      const choices=rarity?[rarity,rarity]:['common','magic','rare','unique'];
      for(const [i,r] of choices.entries()){
        const affixes=r==='common'||r==='unique'?[]:[r==='magic'?'life':'mana'];
        const it=put(r==='unique'?api.forgeItem({uniqueId:'aegis_of_the_drowned',ilvl:55}):roll(ids[i],r,affixes));
        check(it.rarity===r,'gear rarity');
        grant((bench?api.salvageItemYield:api.sellItemYield)(it));
        if(bench&&affixes.length&&!rarity)book(affixes[0],1);
      }
      put(roll('belt_poise','common'),true).locked=true;
    }else if(cat==='skill'){
      const tiers=rarity?[rarity,rarity]:['common','magic','rare','legendary'];
      for(const [i,r] of tiers.entries()){
        const it=put(skill(['cleave','war_cry','frost_storm','flame_imbuement'][i],r));
        grant((bench?api.salvageSkillYield:api.sellSkillYield)(api.skillOfGemItem(it)));
      }
      put(skill('cleave','common',true),true);
      put(skill('war_cry'),true).locked=true;
    }else{
      for(const id of ['building_rhythm','chambered_casting','ravening']){
        const gem=api.mintSupportInstance(api.SUPPORTS[id],1);
        put(api.makeSupportGemItem(gem));grant((bench?api.salvageSupportYield:api.sellSupportYield)(gem));
      }
      put(api.makeSupportGemItem(api.mintSupportInstance(api.SUPPORTS.arcing,1)),true).locked=true;
    }
    const chips=api.ESSENCE_IDS.filter(id=>paid[id]>0).map(id=>paid[id]+api.ESSENCES[id].glyph).join(' ');
    captions.push('the hammer falls: '+stock.length+' broken → '+(chips||'nothing'));
    events.push(57391);if(ranks.length)events.push(57394);
  }
  for(const r of ranks)captions.push('craft expertise deepens: '+r.family);
  const focus=stock[0];if(type!=='sweep'){focus.x=5;focus.y=2;}
  const funds={...m.essences},calls=[],normal=w.text.bind(w);
  w.text=(pos,msg,...args)=>{calls.push(msg);return normal(pos,msg,...args);};
  w.flashes=[];w.notices=[];w.texts=[];
  const ask=()=>w.requestMeta(type==='sweep'?{t:'salvageBulk',cat,rarity,lane}:{t:'salvageItem',uid:focus.uid,lane});
  function verify(prior){
    check(stock.every(it=>!m.items.includes(it))&&retained.every(it=>m.items.includes(it)),'wrong removals '+calls);
    for(const k of api.ESSENCE_IDS)check((m.essences[k]??0)-(funds[k]??0)===(paid[k]??0),'payout '+k);
    for(const r of ranks)check(w.account.craftLore[r.family]?.rank===r.rank,'rank '+r.family);
    check(calls.length===(prior?captions.length:0)&&captions.every(c=>calls.includes(c)===prior),'captions '+JSON.stringify(calls));
    if(!prior){
      const cue=w.lastSalvage.get(s);
      check(cue?.type===type&&cue.lane===lane&&cue.count===(count??stock.length),'receipt '+JSON.stringify(cue));
      check(JSON.stringify(cue.ranks)===JSON.stringify(ranks),'rank report');
      if(type==='sweep')check(cue.cat===cat&&cue.rarity===rarity,'filter');
      if(type==='pouch')check(cue.memory===kind,'pouch kind');
      if(type==='spark')check(cue.art===art,'spark identity');
      for(const k of api.ESSENCE_IDS)check((cue.paid[k]??0)===(paid[k]??0),'reported yield '+k);
    }
  }
  const note=type==='spark'?'A granted spark is spent without paying essence.':type==='pouch'?'The whole pouch sells for coarse essence.':
    type==='study'?'Salvaging a natural line crosses an expertise threshold. Lit marks show the new rank.':
    (bench?'The bench returns essence by rarity.':'The counter pays in coarse essence.')+' Locked items stay in the bag.';
  return {w,p,s,focus,stock,retained,paid,calls,ask,verify,captions,events,note};
}
const modules={
  'sim/arena':'makeSimWorld','meta/account':'FEATURE','engine/itemgen':'forgeItem affixPoolsFor',
  'engine/skills':'makeSkillGem','engine/supportbase':'mintSupportInstance','data/skills':'SKILLS','data/supports':'SUPPORTS',
  'data/itemaffixes':'ITEM_AFFIXES','data/itembases':'ITEM_BASES','data/essences':'ESSENCE_IDS ESSENCES',
  'engine/inventory':'autoPlace','engine/gemitems':'makeSkillGemItem makeSupportGemItem skillOfGemItem',
  'engine/memories':'makeMemoryItem MEMORY_CFG MEMORY_KIND_IDS MEMORY_KINDS',
  'engine/crafting':'CRAFT_CFG salvageItemYield sellItemYield salvageSkillYield sellSkillYield salvageSupportYield sellSupportYield sellMemoryYield',
};
const imports=Object.entries(modules).map(([from,keys])=>'import { '+keys.split(' ').map(k=>k+' as salvage_'+k).join(',')+' } from "./'+from+'";').join('\n');
const bindings=Object.values(modules).join(' ').split(' ').map(k=>k+':salvage_'+k).join(',');
exports.entry=require('./ascent-review.cjs').entry+'\n'+imports+'\nwindow.salvageReview={'+bindings+',roster:'+roster.toString()+',prepare:'+prepare.toString()+'};';

// Use the bench and scrap wheel and its click listeners. A fresh world for each purchase.
function stage(row,prior){
  const api=window.salvageReview,r=__game.renderer,ui=__game.ui,opt=__game.settings();
  const check=(ok,msg)=>{if(!ok)throw Error(row.id+' '+msg);};
  const restore=window.familyReview.seedGlobalRandom(63207);
  const saved=[ui.getWorld,ui.getAccount,opt.floatKinds,opt.noticeChannels,r.directorFocus,r.directorCinematic,r.worldOnly,r.baseZoom];
  const f=api.prepare(row,api,check),{w,p,focus:it}=f;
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
  const sweep=row.type==='sweep',bench=row.lane==='break';
  const confirm=opt.confirmMemorySale;opt.confirmMemorySale=true;
  if(bench){
    ui.salvageTab='salvage';ui.showSalvage();ui.benchBreakMode=true;ui.refreshSalvage();
  }else{
    w.vendorStock=[];ui.showVendor();ui.scrapMode=true;ui.refreshVendor();
  }
  if(!ui.inventoryOpen)ui.openInventory(w.localSeat.id);
  ui.refreshInventory();
  const panel=sweep?(bench?ui.salvageMenu:ui.vendorMenu):ui.inventory;
  const sel=sweep?'[data-bulk="'+row.cat+(row.rarity?':'+row.rarity:'')+'"]':'[data-salv-uid="'+it.uid+'"]';
  const btn=()=>panel.querySelector(sel);
  check(btn()&&!btn().disabled,'control unavailable '+sel+' '+panel.className+' '+panel.innerText.slice(0,100));
  btn().scrollIntoView({block:'center',inline:'nearest',behavior:'instant'});
  let origin;
  function anchor(){
    if(origin)return origin;
    const b=btn().getBoundingClientRect();
    check(b.width&&b.height,'panel hidden');
    return {x:Math.round(b.left+b.width/2),y:Math.round(b.top+b.height/2),rise:68};
  }
  function act(){
    origin=anchor();btn().click();
    if(row.count>=api.MEMORY_CFG.sell.confirmFrom){
      check(ui.memorySellPopup&&w.meta.items.includes(it),'confirm first');
      ui.memorySellPopup.querySelector('[data-memsell-go]').click();
    }
    f.verify(prior);
    return origin;
  }
  api.live={...f,cam,focus,draw,check,prior,row,anchor,act,motion:ui.salvageMotion,
    selector:'canvas[data-salvage-motion]',match:{paid:f.paid,action:row.id},stop(){
      ui.salvageMotion?.stop();ui.closeMemorySellPrompt();ui.hideAll();
      opt.confirmMemorySale=confirm;
      [ui.getWorld,ui.getAccount,opt.floatKinds,opt.noticeChannels,r.directorFocus,r.directorCinematic,r.worldOnly]=saved;
      r.setBaseZoom(saved[7]);restore();delete api.live;
    }};
  return anchor();
}
function describeTake(take) {
  const archive={57319:'‹count› ‹MEMORY_CFG.strings.sold›',57330:'craft expertise deepens: ‹t.family›',
    57391:'the hammer falls: ‹broke› broken → nothing',57394:'craft expertise deepens: ‹family›'};
  for(const s of take.recordedAt)if(archive[s.line])take.relatedCaptions.push(archive[s.line]);
  const names=take.id.includes('study-')?['Before','Open','Study','Rank','Settled']:
    take.id.includes('-spark-')?['Before','Release','Extinguish','Ash','Settled']:
    ['Before','Gather','Exchange','Yield','Settled'];
  take.frames.forEach((f,i)=>{f.title=names[i];});
  return take;
}
exports.inspectBatches=require('./panel-comparison.cjs').panelComparison('salvage',stage,describeTake);

// Old emitters live only in the in-memory comparison build.
const original=[
  [
    "      else this.lastSalvage.set(seat, salvageReceipt(\n        { type: 'spark', art: inst.def.id }, mode, 1, {}, this.account.craftLore, [], () => rand(-10, 10)));",
    "      else this.text(seat.actor.pos, 'the granted spark breaks into nothing', '#8a8678', 12);"
  ],
  [
    "      const pay = sellMemoryYield(kind, count);\n      this.grantEssence(seat, pay);\n      this.lastSalvage.set(seat, salvageReceipt(\n        { type: 'pouch', memory: kind }, mode, count, { [pay.essence]: pay.count }, this.account.craftLore, [], () => rand(-10, 10)));",
    "      this.grantEssence(seat, sellMemoryYield(kind, count));\n      this.text(vec(seat.actor.pos.x, seat.actor.pos.y - 26), `${count} ${MEMORY_CFG.strings.sold}`, MEMORY_KINDS[kind].color, 12);"
  ],
  [
    "    const taught = this.breakOneItem(seat, item, mode);\n    const advanced = taught.filter(t => t.rankedUp).map(t => t.family);\n    if (advanced.length) {\n      const pay = salvageItemYield(item);\n      this.lastSalvage.set(seat, salvageReceipt(\n        { type: 'study' }, mode, 1, { [pay.essence]: pay.count }, this.account.craftLore, advanced, () => rand(-10, 10)));\n    }",
    "    const taught = this.breakOneItem(seat, item, mode);\n    for (const t of taught.filter(x => x.rankedUp)) {\n      this.text(vec(seat.actor.pos.x, seat.actor.pos.y - 26),\n        `craft expertise deepens: ${t.family}`, '#c8a84b', 12);\n    }"
  ],
  [
    "    if (broke > 0) {\n      const paid: Partial<Record<EssenceId, number>> = {};\n      for (const id of ESSENCE_IDS) {\n        const gain = (m.essences[id] ?? 0) - (before[id] ?? 0);\n        if (gain > 0) paid[id] = gain;\n      }\n      this.lastSalvage.set(seat, salvageReceipt(\n        { type: 'sweep', cat, rarity }, mode, broke, paid, this.account.craftLore, ranked, () => rand(-10, 10)));\n    }",
    "    if (broke > 0) {\n      const chips = ESSENCE_IDS\n        .map(id => ({ id, n: (m.essences[id] ?? 0) - (before[id] ?? 0) }))\n        .filter(g => g.n > 0)\n        .map(g => `${g.n}${ESSENCES[g.id].glyph}`)\n        .join(' ');\n      this.text(vec(seat.actor.pos.x, seat.actor.pos.y - 26),\n        `the hammer falls: ${broke} broken → ${chips || 'nothing'}`, '#c8a84b', 12);\n      for (const family of [...new Set(ranked)]) {\n        this.text(vec(seat.actor.pos.x, seat.actor.pos.y - 40),\n          `craft expertise deepens: ${family}`, '#c8a84b', 12);\n      }\n    }"
  ]
];
exports.buildPlugins=mode=>mode.endsWith('-before')?[{
  name:'salvage-original',enforce:'pre',
  transform(src,id){
    if(!id.replaceAll('\\','/').endsWith('/src/engine/world.ts'))return;
    src=src.replaceAll('\r\n','\n');
    for(const [now,old] of original){
      if(src.split(now).length!==2)throw Error('Salvage baseline drift');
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
      const random=Math.random;
      let draws=0;
      Math.random=()=>{draws++;return random();};
      try{f.ask();}finally{Math.random=random;}
      f.verify(prior);
      assert.equal(draws,f.captions.length,'transaction jitter budget');
      if(prior)continue;
      const {w,s}=f, receipt=w.lastSalvage.get(s);
      f.ask(); // stale tile or empty sweep
      assert.equal(w.lastSalvage.get(s),receipt,'empty action replayed');
      if(row.type==='sweep'){
        const locked=f.retained.find(it=>it.locked);
        w.salvageItem(s,locked.uid,row.lane);
        assert.ok(s.meta.items.includes(locked));
        assert.equal(w.lastSalvage.get(s),receipt,'refusal replayed');
      }
      if(row.type==='study'){
        const plain=api.forgeItem({baseId:'chest_armor',rarity:'common',ilvl:5,affixes:[],sockets:0});
        assert.ok(api.autoPlace(s.meta.items,plain));
        w.salvageItem(s,plain.uid,'break');
        assert.ok(!s.meta.items.includes(plain)&&!w.lastSalvage.has(s),'stale expertise');
      }
    }catch(e){if(!failed.length)console.log(e.stack.slice(0,510));failed.push(row.id+': '+e.message);}
    finally{restore();}
  }
  if(failed.length){console.log(failed.slice(0,5),failed.slice(-3));throw Error(failed.length+' failed');}
  console.log(rows.length+' salvage actions verified.');
}