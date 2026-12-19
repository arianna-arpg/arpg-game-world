// Native, staged merchant transactions. Only stock, access and funds are arranged.
// Run with node --require tsx/cjs balance/counter-review.cjs for the action probes.
const assert=require('node:assert/strict');
function roster(api) {
  const rows=[];
  const gear=['chest_armor','helmet_armor','gloves_armor','boots_armor','legs_armor','belt_poise','ring_ruby','amulet_amber'];
  const arts=['cleave','frost_storm','war_cry','flame_imbuement'];
  const inks=['building_rhythm','chambered_casting','ravening','skewering_blows'];
  for(const [key,title,base] of [['brandt','Brandt',25076],['chandler','Cormac',58220],['delver','Delver',17427]]){
    function add(kind,id,action='sale'){
      const def=kind==='item'?api.ITEM_BASES[id]:kind==='skill'?api.SKILLS[id]:api.SUPPORTS[id];
      const verb=action==='order'?'Order':action==='fulfill'?'Collect':kind==='skill'?'Art':kind==='support'?'Inscription':'Gear';
      const sites=action==='order'?[58069]:[base+['skill','support','item'].indexOf(kind)*2];
      if(action==='fulfill')sites.unshift(58167);
      rows.push({id:['counter',key,action,id.replaceAll('_','-')].join('-'),name:title+' · '+verb+' · '+def.name,
        key,kind,ware:id,action,sites,title});
    }
    for(const id of gear)add('item',id);
    for(const id of arts)add('skill',id);
    for(const id of inks)add('support',id);
    if(key!=='delver')for(const verb of ['order','fulfill']){
      add('skill','cleave',verb);add('support','arcing',verb);
    }
  }
  return rows;
}
function prepare(row,api,check) {
  const {key,kind,ware,action}=row;
  const w=api.makeSimWorld('warrior',72411),p=w.player,s=w.localSeat,m=s.meta,a=w.account;
  const vendor=api.VENDORS.find(v=>v.id===key);
  for(const id of ['SALVAGE_STATION','VENDOR_GEMS','VENDOR_COMMISSION','BRANDT_SELL_SUPPORTS'])a.features.add(api.FEATURE[id]);
  const stock=()=>vendor.stock(w);
  if(kind!=='item'){
    (kind==='support'?a.unlockedSupports:a.unlockedSkills).add(ware);
    a.ledger[api.gemDropKey(ware)]=api.VENDOR_CFG.commission.need;
    if(kind==='skill')a.memoryProven.add('skill:'+ware);
  }
  w.loadZone('lastlight');
  // All keepers stand at the same test stall so the panel and field can be
  // compared. The Delver has a resolved shaft, with its depth gate intact.
  const smith=w.actors.find(a=>w.hasNpcRole(a,'vendor')&&!a.dead);
  check(smith,'missing smith');
  let host=smith;
  if(key!=='brandt'){
    host=w.createMonster(key==='chandler'?'townsfolk_chandler':'descent_delver',1,smith.team);
    host.pos={...smith.pos};host.tier=smith.tier;
    w.actors=w.actors.filter(a=>a!==smith);w.actors.push(host);
    if(key==='delver'){
      w.descentSite={delverId:host.id,platform:{...host.pos}};
      w.descentSpent.add(w.zone.id);w.descentDeepest.set(w.zone.id,5);
    }
  }
  p.pos={x:host.pos.x+25,y:host.pos.y};p.tier=host.tier;
  check(vendor.near(w,s),'out of reach');
  m.items=[];
  for(const k of api.ESSENCE_IDS)m.essences[k]=9999;
  const mint=id=>api.forgeItem({baseId:id,ilvl:1,rarity:'common',quality:.64,sockets:0});
  const entry=kind==='skill'?{kind,inst:api.makeSkillGem(api.SKILLS[ware],1,'common')}:
    kind==='support'?{kind,gem:api.mintSupportInstance(api.SUPPORTS[ware],1)}:{kind,item:mint(ware)};
  if(key==='delver')entry.depthReq=3;
  const name=kind==='support'?entry.gem.def.name:kind==='item'?entry.item.name:api.skillInstanceName(entry.inst);
  // Neighbours are real shelf entries. A sale repacks the shelf immediately.
  const items=['belt_poise','ring_lapis','helmet_armor','boots_armor','amulet_jade'].filter(x=>x!==ware);
  const offers=items.map(id=>({kind:'item',item:mint(id)}));
  const index=2;
  if(action!=='order')offers.splice(index,0,entry);
  stock().splice(0,stock().length,...offers);
  const order={kind,id:ware};
  if(action==='fulfill'){
    check(w.setVendorCommission(key,order,s),'could not open watch');
    w.vendorHolds[key].locks.push({entry,idx:index,commission:true});
  }
  const cost=w.vendorPrice(entry),funds={...m.essences};
  const captions=action==='order'?['standing order: '+name]:[...(action==='fulfill'?['the standing order is fulfilled']:[]),'bought '+name];
  const calls=[],normal=w.text.bind(w);
  w.text=(pos,msg,...args)=>{calls.push(msg);return normal(pos,msg,...args);};
  w.flashes=[];w.notices=[];w.texts=[];
  const ask=()=>w.requestMeta(action==='order'?{t:'vendorCommission',vendor:key,gem:order}:{t:vendor.buyT,index});
  const verify=prior=>{
    const hold=w.vendorHolds[key];
    if(action==='order'){
      check(hold?.commission?.id===ware&&hold.commission.kind===kind,'watch failed '+calls);
      check(!m.items.length,'watch spent a ware');
    }else{
      check(!stock().includes(entry)&&m.items.length===1,'no delivery '+calls);
      if(action==='fulfill')check(!hold.commission&&!hold.locks.length,'hold not released');
    }
    for(const k of api.ESSENCE_IDS) check(m.essences[k]===funds[k]-(action==='order'?0:cost.filter(v=>v.essence===k).reduce((n,c)=>n+c.count,0)),'price '+k);
    check(calls.length===(prior?captions.length:0)&&captions.every(c=>calls.includes(c)===prior),'captions '+JSON.stringify(calls));
    if(!prior){
      const cue=w.lastCounterSale.get(s);
      check(cue?.vendor===key&&cue.action===action&&cue.kind===kind&&cue.id===ware,'wrong receipt '+JSON.stringify(cue));
    }
  };
  const note=(action==='order'?'The watch is opened. No stock or essence changes hands.':
    action==='fulfill'?'The reserved Memory is delivered and the order closes.':'The shelf repacks as the purchase enters the bag.')+
    ' Staged at the Lastlight test stall with '+row.title+'.';
  return {w,p,s,stock,index,entry,ask,verify,host,captions,calls,note,name};
}
const modules={
  'sim/arena':'makeSimWorld','data/vendors':'VENDORS VENDOR_CFG','meta/account':'FEATURE gemDropKey',
  'engine/itemgen':'forgeItem','engine/skills':'makeSkillGem','engine/supportbase':'mintSupportInstance',
  'data/skills':'SKILLS','data/supports':'SUPPORTS','data/itembases':'ITEM_BASES','data/essences':'ESSENCE_IDS',
  'engine/skillEmpowerment':'skillInstanceName',
};
const imports=Object.entries(modules).map(([from,keys])=>'import { '+keys.split(' ').map(k=>k+' as counter_'+k).join(',')+' } from "./'+from+'";').join('\n');
const bindings=Object.values(modules).join(' ').split(' ').map(k=>k+':counter_'+k).join(',');
exports.entry=require('./ascent-review.cjs').entry+'\n'+imports+'\nwindow.counterReview={'+bindings+',roster:'+roster.toString()+',prepare:'+prepare.toString()+'};';

// Use the live shelf and its click listeners. A fresh world for each purchase.
function stage(row,prior){
  const api=window.counterReview,r=__game.renderer,ui=__game.ui,opt=__game.settings();
  const check=(ok,msg)=>{if(!ok)throw Error(row.id+' '+msg);};
  const restore=window.familyReview.seedGlobalRandom(72411);
  const saved=[ui.getWorld,ui.getAccount,opt.floatKinds,opt.noticeChannels,r.directorFocus,r.directorCinematic,r.worldOnly,r.baseZoom];
  const f=api.prepare(row,api,check),{w,p,index,name}=f;
  ui.getWorld=()=>w;ui.getAccount=()=>w.account;
  opt.floatKinds=Object.fromEntries(window.popupBatch.floatKinds().map(k=>[k.id,prior]));
  opt.noticeChannels=Object.fromEntries(['world','events','war','civic'].map(k=>[k,prior]));
  r.directorCinematic=false;r.worldOnly=true;r.setBaseZoom(1.3);
  const cam=window.pairedCombat.camera(w,r,prior,480,106,true);
  const focus={x:p.pos.x,y:p.pos.y-31};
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
  ui.showVendor();
  const panel=ui.vendorMenu;
  if(row.action==='order'){
    panel.querySelector('[data-vcomm-open="'+row.key+'"]')?.click();
    ui.vendorCommQuery=name;ui.refreshVendor();
  }
  const sel=row.action==='order'?'[data-vcomm-pick="'+row.key+':'+row.kind+':'+row.ware+'"]':'[data-vbuy="'+row.key+':'+index+'"]';
  const btn=()=>panel.querySelector(sel);
  check(btn()&&!btn().disabled,'no enabled trade '+sel+' '+panel.innerText.slice(0,155));
  btn().scrollIntoView({block:'center',inline:'nearest',behavior:'instant'});
  let origin;
  function anchor(){
    if(origin)return origin;
    const b=btn().getBoundingClientRect();
    check(b.width&&b.height,'counter hidden');
    return {x:Math.round(b.left+b.width/2),y:Math.round(b.top+b.height/2),rise:74};
  }
  function act(){
    origin=anchor();btn().click();
    f.verify(prior);
    return origin;
  }
  api.live={...f,cam,focus,draw,check,prior,row,anchor,act,events:row.sites,motion:ui.counterMotion,
    selector:'canvas[data-counter-motion]',match:{key:row.key,ware:row.ware,action:row.action},stop(){
      ui.counterMotion?.stop();ui.closeVendor();ui.hideAll();
      [ui.getWorld,ui.getAccount,opt.floatKinds,opt.noticeChannels,r.directorFocus,r.directorCinematic,r.worldOnly]=saved;
      r.setBaseZoom(saved[7]);restore();delete api.live;
    }};
  return anchor();
}
function describeTake(take) {
  const order=take.recordedAt.some(s=>s.line===58069);
  const fulfilled=take.recordedAt.some(s=>s.line===58167);
  const names=order?['Before','Unfold','Seal','Watching','Settled']:
    ['Before',fulfilled?'Open seal':'Lift','Exchange','Collected','Settled'];
  take.frames.forEach((f,i)=>{f.title=names[i];});
  const lines=[25076,58220,17427];
  for(const s of take.recordedAt){
    if(s.line===58069)take.relatedCaptions.push('standing order: ‹def.name›');
    for(const base of lines){
      const index=[base,base+2,base+4].indexOf(s.line);
      if(index>=0)take.relatedCaptions.push('bought ‹'+['skillInstanceName(entry.inst)','entry.gem.def.name','entry.item.name'][index]+'›');
    }
  }
  return take;
}
exports.inspectBatches=require('./panel-comparison.cjs').panelComparison('counter',stage,describeTake);

// Restore the old emissions only for an in-memory baseline build.
const original=[
  [
    "    this.vendorBought('delver', entry, seat, this.descentStock); // holdless — the market stamp alone",
    "    this.vendorBought('delver', entry, seat, this.descentStock); // holdless — the market stamp alone\n    if (entry.kind === 'skill') {\n      this.text(seat.actor.pos, `bought ${skillInstanceName(entry.inst)}`, '#7fe0d8', 13);\n    } else if (entry.kind === 'support') {\n      this.text(seat.actor.pos, `bought ${entry.gem.def.name}`, '#7fe0d8', 13);\n    } else {\n      this.text(seat.actor.pos, `bought ${entry.item.name}`, ITEM_RARITIES[entry.item.rarity].color, 13);\n    }"
  ],
  [
    "    this.vendorBought('brandt', entry, seat, this.vendorStock);",
    "    this.vendorBought('brandt', entry, seat, this.vendorStock);\n    if (entry.kind === 'skill') {\n      this.text(seat.actor.pos, `bought ${skillInstanceName(entry.inst)}`, '#e8c87a', 13);\n    } else if (entry.kind === 'support') {\n      this.text(seat.actor.pos, `bought ${entry.gem.def.name}`, '#e8c87a', 13);\n    } else {\n      this.text(seat.actor.pos, `bought ${entry.item.name}`, ITEM_RARITIES[entry.item.rarity].color, 13);\n    }"
  ],
  [
    "    this.vendorBought('chandler', entry, seat, this.chandlerStock);",
    "    this.vendorBought('chandler', entry, seat, this.chandlerStock);\n    if (entry.kind === 'skill') {\n      this.text(seat.actor.pos, `bought ${skillInstanceName(entry.inst)}`, '#e8c87a', 13);\n    } else if (entry.kind === 'support') {\n      this.text(seat.actor.pos, `bought ${entry.gem.def.name}`, '#e8c87a', 13);\n    } else {\n      this.text(seat.actor.pos, `bought ${entry.item.name}`, ITEM_RARITIES[entry.item.rarity].color, 13);\n    }"
  ],
  [
    "    this.lastCounterSale.set(seat, { vendor: vendorId, kind: gem.kind, id: gem.id, action: 'order', tilt: rand(-10, 10) });",
    "    this.text(seat.actor.pos, `standing order: ${def.name}`, '#e8c87a', 13);"
  ],
  [
    "    const at = hold?.locks.findIndex(r => r.entry === entry) ?? -1;\n    const fulfilled = !!(hold?.commission && hold.locks[at]?.commission);\n    this.lastCounterSale.set(seat, counterSale(key, entry, fulfilled, () => rand(-10, 10)));\n    if (!hold || at < 0) return;\n    hold.locks.splice(at, 1);\n    if (fulfilled) hold.commission = undefined;",
    "    if (!hold) return;\n    const at = hold.locks.findIndex(r => r.entry === entry);\n    if (at < 0) return;\n    const [row] = hold.locks.splice(at, 1);\n    if (row.commission && hold.commission) {\n      this.text(seat.actor.pos, 'the standing order is fulfilled', '#e8c87a', 13);\n      hold.commission = undefined;\n    }"
  ]
];
exports.buildPlugins=mode=>mode.endsWith('-before')?[{
  name:'counter-original',enforce:'pre',
  transform(src,id){
    if(!id.replaceAll('\\','/').endsWith('/src/engine/world.ts'))return;
    src=src.replaceAll('\r\n','\n');
    for(const [now,old] of original){
      if(src.split(now).length!==2)throw Error('Merchant baseline drift');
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
  const rows=roster(api);
  assert.equal(new Set(rows.map(r=>r.id)).size,rows.length);
  const failed=[];
  for(const row of rows){
    const restore=seedGlobalRandom(72411);
    try{
      const f=prepare(row,api,assert.ok);
      for(let i=0;i<35;i++)f.w.update(1/60);
      const {w,s,entry}=f, before=w.lastCounterSale.get(s);
      if(row.action==='order'){
        // An unrecognized order cannot create a seal.
        assert.equal(w.setVendorCommission(row.key,{kind:row.kind,id:'missing-commission'},s),false);
      }else{
        // Exercise real refusal paths before the accepted action.
        const original={...s.meta.essences};
        for(const k of api.ESSENCE_IDS)s.meta.essences[k]=0;
        f.ask();
        assert.ok(f.stock().includes(entry));assert.equal(s.meta.items.length,0);
        Object.assign(s.meta.essences,original);
        if(row.key==='delver'){
          w.descentDeepest.set(w.zone.id,1);f.ask();
          assert.ok(f.stock().includes(entry));
          w.descentDeepest.set(w.zone.id,5);
        }
      }
      assert.equal(w.lastCounterSale.get(s),before);
      f.calls.length=0;
      f.ask();f.verify(false);
      const committed=w.lastCounterSale.get(s);
      w.requestMeta({t:api.VENDORS.find(v=>v.id===row.key).buyT,index:999});
      assert.equal(w.lastCounterSale.get(s),committed);
      if(row.action!=='order'){
        let draws=0;
        require('../src/engine/counterSale').counterSale(row.key,entry,row.action==='fulfill',()=>++draws);
        assert.equal(draws,f.captions.length);
      }
    }catch(e){if(!failed.length)console.log(e.stack.slice(0,500));failed.push(row.id+': '+e.message);}
    finally{restore();}
  }
  if(failed.length){console.log(failed.slice(-5));throw Error(failed.length+' failed');}
  console.log(rows.length+' merchant actions verified.');
}