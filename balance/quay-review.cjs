// Chartable rumors, failed crossings and quay writs on generated shores.
// The native course uses real controls and isolates each port in its own account.
const assert=require('node:assert/strict');
const way=require('./wayfinding-review.cjs');

function roster(api){
  const rows=[];
  function add(key,name,kind,info={}){rows.push({id:'quay-'+key.replaceAll('_','-'),name,kind,...info});}
  for(const [mark,title,detail,pack] of api.chartSources){
    for(const [turn,wind] of ['East','South-east','South','South-west','West','North-west','North','North-east'].entries()){
      add('chart-'+mark+'-'+wind.toLowerCase(),title+' · '+wind+' chart','chart',{mark,pack,wind,turn,detail});
    }
  }
  const factions=new Map();
  for(const [id,m] of Object.entries(api.MONSTERS)){
    if(!m.faction||m.noObjective||m.passive||m.boss||m.unique||m.rarity==='unique'||m.rarity==='boss'||m.worm||m.parts?.length)continue;
    const list=factions.get(m.faction)??[];list.push(id);factions.set(m.faction,list);
  }
  for(const [key,list] of [...factions].sort(([a],[b])=>a.localeCompare(b))){
    const id=list.sort((a,b)=>Math.abs(api.MONSTERS[a].radius-17)-Math.abs(api.MONSTERS[b].radius-17))[0];
    add('writ-'+key,'Coast writ · '+api.MONSTERS[id].name+' · '+key,'writs',{ids:[id]});
  }
  const [wolf,bones,imp]=['beast','undead','goblin'].map(k=>factions.get(k)[0]);
  add('pair','Coast writs · two marks','writs',{ids:[wolf,bones]});
  add('trio','Coast writs · three marks','writs',{ids:[wolf,bones,imp]});
  add('quiet','Coast writs · empty cove','quiet',{ids:[]});
  add('alone','Set sail · only harbor on this water','alone');
  add('dry','Set sail · no open water','dry');
  add('barred','Set sail · shore objective unfinished','barred');
  add('blind','Set sail · find the pier','pier');
  add('lane','Known passage · find the pier','pier',{lane:true});
  return rows;
}

function prepare(row,api,check){
  const {kind,mark,pack}=row;
  const w=api.boot(api,0x40b711,pack),p=w.player,s=w.localSeat;
  const field=w.sim.biomeField.fieldSeed,alone=kind==='alone',course=alone||kind==='dry'||kind==='barred';
  const sea=api.seaOfCell(0,alone?-2:1,api.continentSeedFrom(field));
  const info=w.devEnsureSea(sea.ports[0].shore);
  const port=info.ports.find(z=>z.tier==='haven')??info.ports[0];
  const z=w.zoneMap[port.id],base=w.zoneMap[z.holdAnchor];
  check(!!base?.harborhold,'missing anchor');
  const hold=base.harborhold;
  w.devSetHoldState(base.id,'open');
  hold.prosperity=api.HOLD_CLASSES[hold.cls].prosperityCap;
  w.loadZone(port.id);w.objectiveDone=true;w.sailGate.consume();
  const dock=w.portDock(),board=row.ids?w.bountyBoardsHere()[0]:w.doodads.find(d=>d.kind==='harbor_board');
  check(dock&&board,'missing counter '+[kind,hold.cls,z.id,hold.state,hold.prosperity]);
  const loc=course?dock:board;
  p.pos={x:loc.pos.x,y:loc.pos.y+27};p.tier=loc.tier??0;
  check(row.ids?w.nearBountyBoard(s,board.id):course?w.canSail():w.nearHarborBoard(),'remote button');
  w.classClaimNextAt=w.omenNextAt=1e8;
  for(const a of w.countedEnemies())a.dead=true;
  const calls=[],events=[],captions=[],evidence={action:row.id},notice=kind==='chart'||!!row.ids;
  let ask,selector,note,verifyResult;
  function record(line,msg){events.push(line);captions.push(msg);}
  if(kind==='chart'){
    const angle=row.turn*Math.PI/4,dist=430+row.turn*15;
    const delta={x:Math.cos(angle)*dist,y:Math.sin(angle)*dist};
    const fort={lantern:'landing',bell:'harbortown',flags:'freeport'}[mark];
    let zoneId='quay_target',coord={x:z.map.x+delta.x,y:z.map.y+delta.y};
    if(mark==='harbor'){
      const spot=api.seaSpotsNear(z.map,4800,field).find(v=>!w.zoneMap[v.id]);
      check(spot,'no unknown harbor');zoneId=spot.id;coord={...spot.coord};
      z.map={x:coord.x-delta.x,y:coord.y-delta.y};
    }
    const target=w.zoneMap[zoneId]={...w.zoneMap.crossroads,id:zoneId,map:coord,veiled:true,concealed:true,exits:[]};
    const seat={id:'review',zoneId,coord,latent:true,ttlLeft:90,converted:mark==='court'};
    if(fort)target.harborhold={...api.mintHoldState(api.HOLD_CLASSES[fort]),state:'besieged',fallAt:w.time+api.HOLD_CLASSES[fort].fallAfterSec};
    if(mark==='writ')w.bountyHands.push({kind:'errand',id:'review',face:'omen',boardId:'review',beat:0,pay:{},zoneId,acceptAt:w.time});
    if(pack==='contagion'){
      const cf=w.sim.contagionField;
      cf.restore({outbreaks:[{id:'review',sourceZoneId:zoneId,seen:true,strainId:mark,
        zero:{zoneId,hops:0,name:'The Crooked Piper'}}]});
      w.simNodesCache=null;cf.update(0,w.simView());
    }else if(pack){
      const [key,list]=({haunting:['hauntField','haunts'],drove:['droveField','droves'],
        long_night:['longNightField','grounds'],straying:['strayField','strayings'],wisplight:['wisplightField','lights']})[pack];
      w.sim[key].restore({[list]:[seat]});
    }
    const all=api.collectOmens(w);
    const omen=all.find(o=>o.zoneId===zoneId&&o.bearingArt===mark);
    check(omen,'missing '+mark+' '+all.map(o=>o.bearingArt));
    for(const o of all)if(o!==omen)w.omenRevealed.add(o.id);
    const sale=w.harborHearsay().find(h=>h.id===omen.id&&h.canChart);
    check(sale&&target.veiled,'no chart');
    const wallet=s.meta.essences;wallet.coarse=sale.price+5;
    const start=w.mortalValueOf(s);
    w.pendingBearings.push({id:omen.id,mark,angle,band:2,mapped:false,color:omen.color});
    w.nextBearingAt=1e8;
    selector='[data-sail-hearsay="'+omen.id+'"]';
    record(28193,'The chart is inked — far country is marked on your map.');
    Object.assign(evidence,{zoneId,angle,mark,price:sale.price});
    note=row.detail+' Follow the compass '+row.wind.toLowerCase()+'. The pin marks surveyed ground. The party stays at the board.';
    ask=()=>w.requestMeta({t:'harborChart',omen:omen.id});
    verifyResult=cue=>{
      check(w.chartsBought.has(omen.id)&&w.omenRevealed.has(omen.id)&&w.surveyed.has(zoneId)&&!target.veiled&&!target.concealed,'incomplete survey');
      check(w.mortalValueOf(s)===start-sale.price&&!w.harborHearsay().some(h=>h.id===omen.id),'payment or offer');
      check(!w.pendingBearings.some(x=>x.id===omen.id),'stale whisper');
      if(cue)check(cue.mark===mark&&Math.cos(cue.angle-angle)>.99999,'wrong compass');
    };
  }else if(row.ids){
    const marks=[];
    for(const [i,id] of row.ids.entries()){
      check(api.MONSTERS[id],'unknown monster '+id);
      const a=w.createMonster(id,Math.max(1,z.level),'enemy');
      a.tag=undefined;a.pos={x:p.pos.x+355+i*36,y:p.pos.y+300};a.tier=p.tier;
      a.aiCooldown=99;w.actors.push(a);marks.push(a);
    }
    const count=marks.length;
    selector='[data-bounty-writs]';
    if(count)record(28599,count+' writ'+(count===1?'':'s')+' posted — the coast wants clearing');
    else record(28575,'the coast is quiet — no quarry worth a writ');
    evidence.quarry=row.ids;
    note=count?'One pinned likeness per named quarry, farthest first. The board now rests.':'The searchlight sweeps an empty shore. No marks, no cooldown.';
    ask=()=>w.requestMeta({t:'bountyCoastWrits'});
    verifyResult=cue=>{
      const actual=w.actors.filter(x=>x.tag==='bounty_mark'&&!x.dead);
      check(actual.length===count&&marks.every(m=>actual.includes(m)&&m.name&&m.rarity==='rare'),'wrong writs '+actual.length);
      check(count?hold.writsAt>w.time:hold.writsAt===undefined,'wrong rest');
      if(cue&&count)check(cue.targets.join(',')===marks.slice().reverse().map(m=>m.defId).join(','),'wrong posters');
    };
  }else{
    if(kind==='barred'){
      z.objective={kind:'waves',waves:2};w.objectiveDone=false;
    }
    if(kind==='dry'){
      // Legacy fixture with a dock but no water within the course search.
      z.map=w.zoneMap.crossroads.map;
    }
    if(alone)record(28069,sea.name+' keeps no other harbor');
    if(kind==='dry')record(28059,'no farther harbor on this water');
    const dest=row.lane?w.sailMenuPorts()[0]?.id:null;
    check(!row.lane||dest,'no lane');
    selector=dest?'[data-sail-port="'+dest+'"]':'[data-sail-chart]';
    note=kind==='barred'?'A staged wave objective still holds the harbor. The chain stays locked.':
      alone?'A lone beacon sweeps its own cove. No second port answers.':
      kind==='dry'?'A legacy dock faces inland. Breaking shoals stop the keel.':
      'The board is out of sailing range. The original closed silently. Follow the footprints toward the real pier.';
    const angle=Math.atan2(dock.pos.y-p.pos.y,dock.pos.x-p.pos.x);
    ask=()=>dest?w.sailTo(dest):w.chartCourse();
    verifyResult=cue=>{if(cue&&kind==='pier')check(Math.cos(cue.angle-angle)>.9999,'wrong dock bearing');};
  }
  const original=w.text.bind(w),feed=w.notice.bind(w);
  w.text=(pt,msg,...args)=>{calls.push(msg);return original(pt,msg,...args);};
  w.notice=(msg,...args)=>{calls.push(msg);return feed(msg,...args);};
  function reset(){
    calls.length=0;w.texts=[];w.notices=[];w.flashes=[];
    // This encounter cursor rolls three on the configured 2–3 range.
    if(row.ids?.length===3)w.encRng=new w.encRng.constructor(1);
  }
  reset();
  function verify(prior){
    const cue=prior?null:w.lastQuay?.get(s);
    check(w.zone.id===z.id,'unexpected sailing');
    check(JSON.stringify(calls)===JSON.stringify(prior?captions:[]),'captions '+JSON.stringify(calls));
    if(notice)check(w.newsLog.some(n=>n.text===captions[0]),'lost history');
    check(prior||cue?.kind===kind,'wrong cue '+cue?.kind);
    verifyResult(cue);
  }
  return {w,s,p,board,selector,ask,verify,reset,captions,events,evidence,notice,note};
}

const extras={'world/seas':'seaOfCell','world/continents':'continentSeedFrom','data/monsters':'MONSTERS'};
const modules=['sim/arena','meta/account','engine/world','engine/actor','packages/manifest','world/omens','world/voyage','data/harborholds',...Object.keys(extras)];
const imports=Object.entries(extras).map(([file,key])=>'import { '+key+' as quay_'+key+' } from "./'+file+'";').join('\n');
exports.entry=way.entry+'\n'+imports+'\nwindow.quayReview={...window.bearings,'+
  Object.values(extras).map(key=>key+':quay_'+key).join(',')+',chartSources:'+JSON.stringify(way.chartSources)+
  ',boot:'+way.boot.toString()+',roster:'+roster.toString()+',prepare:'+prepare.toString()+'};';

async function stage(row,prior){
  const api=window.quayReview,r=__game.renderer,ui=__game.ui,opt=__game.settings();
  const check=(ok,msg)=>{if(!ok)throw Error(row.id+' '+msg);};
  const restore=window.familyReview.seedGlobalRandom(312104);
  const saved=[ui.getWorld,ui.getAccount,opt.floatKinds,opt.noticeChannels,r.directorFocus,r.directorCinematic,r.worldOnly,r.baseZoom];
  const f=api.prepare(row,api,check),{w,p,selector}=f;
  ui.getWorld=()=>w;ui.getAccount=()=>w.account;
  opt.floatKinds=Object.fromEntries(window.popupBatch.floatKinds().map(k=>[k.id,prior]));
  opt.noticeChannels=Object.fromEntries(['world','events','war','civic'].map(k=>[k,prior]));
  r.directorCinematic=false;r.worldOnly=true;r.setBaseZoom(1.12);
  const cam=window.pairedCombat.camera(w,r,prior,480,106,true);
  const focus={x:p.pos.x,y:p.pos.y-28};
  const draw=i=>{
    const reset=window.familyReview.seedGlobalRandom(17213+i);
    try{return cam.render(focus,480);}finally{reset();}
  };
  for(let i=0;i<7;i++){
    for(let j=0;j<5;j++)w.update(1/60);
    draw(0);
  }
  if(row.ids)ui.showBounties(w.localSeat.id,f.board.id);else ui.showSail();
  const panel=row.ids?ui.bountyMenu:ui.sailMenu;
  const target=()=>panel.querySelector(selector);
  check(target()&&!target().disabled,'missing action '+selector+' '+panel.innerText.slice(0,98));
  target().scrollIntoView({block:'center',inline:'nearest',behavior:'instant'});
  let origin;
  function anchor(){
    if(origin)return origin;
    const b=target().getBoundingClientRect();
    check(b.width&&b.height,'hidden action');
    return {x:Math.round(b.left+b.width/2),y:Math.round(b.top+b.height/2),rise:76};
  }
  function act(){
    origin=anchor();
    f.reset();
    target().click();
    f.verify(prior);
    if(row.kind==='chart')check(!target(),'spent chart still offered');
    if(row.ids)check(target()?.disabled===(row.kind==='writs'),'wrong cooldown');
    if(!row.ids&&row.kind!=='chart')check(ui.sailOpen===!prior,'wrong passage panel state');
  }
  function notice(g,ink){
    const line=document.createElement('canvas');line.width=800;line.height=190;
    const ctx=line.getContext('2d'),fill=ctx.fillText.bind(ctx);
    ctx.fillText=(word,...args)=>{ink.add(word);fill(word,...args);};
    const env={ctx,uiW:800,uiH:190,getSettings:()=>({...opt,noticeSec:4,noticeAnchor:'top'})};
    r.drawNoticeFeed.call(env,{time:w.time,notices:w.notices.filter(n=>f.captions.includes(n.text))});
    ctx.font='bold '+(w.notices.find(n=>f.captions.includes(n.text))?.size??15)+'px Verdana';
    const scale=Math.min(1,466/(ctx.measureText(f.captions[0]).width+7));
    g.save();g.fillStyle='#0d131dc9';g.fillRect(0,0,480,26);
    g.drawImage(line,0,40,800,32,240-400*scale,13-16*scale,800*scale,32*scale);g.restore();
  }
  api.live={...f,draw,cam,focus,check,prior,row,anchor,act,motion:ui.quayMotion,
    selector:'canvas[data-quay-motion]',match:f.evidence,paintNotice:f.notice?notice:null,stop(){
      ui.quayMotion?.stop();ui.hideAll();
      [ui.getWorld,ui.getAccount,opt.floatKinds,opt.noticeChannels,r.directorFocus,r.directorCinematic,r.worldOnly]=saved;
      r.setBaseZoom(saved[7]);restore();delete api.live;
    }};
  return anchor();
}
function describeTake(take){
  const src=take.recordedAt[0]?.line;
  if(!src){
    delete take.archiveOwner;
    take.previousCaption='No popup · the menu closed without passage';
  }else if(src===28069)take.relatedCaptions.push('‹sea.name› keeps no other harbor');
  else if(src===28599)take.relatedCaptions.push('‹posted› writs posted — the coast wants clearing');
  const steps=src===28193?['Hearsay','Unfold','Bearing','Surveyed','Paid']:
    src===28599?['Quay','Unroll','Quarry','Pinned','Resting']:
    src===28575?['Board','Lookout','Sweep','Quiet','Ready']:
    ['Harbor','Attempt','Signal','Held','Settled'];
  take.frames.forEach((f,i)=>f.title=steps[i]);
  return take;
}
exports.inspectBatches=require('./panel-comparison.cjs').panelComparison('quay',stage,describeTake);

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

// Restore earlier presentations only for the comparison build.
const restore={
  "engine/world.ts": [
    [
      "  sailTo(portId: string): void {\n    if (!this.atPassage()) return;",
      "  sailTo(portId: string): void {\n    if (!this.canSail()) return;"
    ],
    [
      "  chartCourse(): string | null {\n    if (!this.atPassage()) return null;",
      "  chartCourse(): string | null {\n    if (!this.canSail()) return null;"
    ],
    [
      "  /** Keep the dwell predicate pure. Only an actual passage request\n   * should point from a remote harbor board to the required pier. */\n  private atPassage(): boolean {\n    if (this.canSail()) return true;\n    const dock = this.portDock();\n    this.lastQuay.set(this.localSeat, dock && dist(this.player.pos, dock.pos) > PORT_CFG.sailReach\n      ? { kind: 'pier', angle: angleTo(this.player.pos, dock.pos) } : { kind: 'barred' });\n    return false;\n  }\n\n  /** Sail to a discovered port: record the sea route both ways (the map's",
      "  /** Sail to a discovered port: record the sea route both ways (the map's"
    ],
    [
      "if (!dock || dist(this.player.pos, dock.pos) > PORT_CFG.sailReach) return false;",
      "if (!dock || dist(this.player.pos, dock.pos) > 140) return false;"
    ],
    [
      "      this.lastQuay.set(this.localSeat, { kind: 'dry', pitch: rand(-10, 10) });",
      "      this.text(vec(this.player.pos.x, this.player.pos.y - 30), 'no farther harbor on this water', '#9ab8cc', 13);"
    ],
    [
      "      this.lastQuay.set(this.localSeat, { kind: 'alone', pitch: rand(-10, 10) });",
      "      this.text(vec(this.player.pos.x, this.player.pos.y - 30),\n        `${sea.name} keeps no other harbor`, '#9ab8cc', 13);"
    ],
    [
      "    this.rememberNews('The chart is inked — far country is marked on your map.');\n    this.lastQuay.set(seat, { kind: 'chart', mark: o.bearingArt ?? 'lodestone', angle: angleTo(this.zone.map, o.at) });",
      "    this.notice('The chart is inked — far country is marked on your map.', '#7fd0ff', 15, 'civic');"
    ],
    [
      "  private postHoldWrits(seat: Seat = this.localSeat): void {",
      "  private postHoldWrits(): void {"
    ],
    [
      "if (this.bountyBoardsHere().some(b => b.id !== BOUNTY_BOARD_CFG.boardId)) this.postHoldWrits(seat);",
      "if (this.bountyBoardsHere().some(b => b.id !== BOUNTY_BOARD_CFG.boardId)) this.postHoldWrits();"
    ],
    [
      "      this.rememberNews('the coast is quiet — no quarry worth a writ');\n      this.lastQuay.set(seat, { kind: 'quiet' });",
      "      this.notice('the coast is quiet — no quarry worth a writ', '#c8b048', 13, 'civic');"
    ],
    [
      "    const targets: string[] = [];\n    for (let i = 0; i < n; i++) {\n      // Farthest-first:",
      "    let posted = 0;\n    for (let i = 0; i < n; i++) {\n      // Farthest-first:"
    ],
    [
      "      m.tag = 'bounty_mark';\n      targets.push(m.defId ?? '');\n    }\n    const posted = targets.length;\n    if (!posted) return;",
      "      m.tag = 'bounty_mark';\n      posted++;\n    }\n    if (!posted) return;"
    ],
    [
      "    this.rememberNews(`${posted} writ${posted === 1 ? '' : 's'} posted — the coast wants clearing`);\n    this.lastQuay.set(seat, { kind: 'writs', targets });",
      "    this.notice(`${posted} writ${posted === 1 ? '' : 's'} posted — the coast wants clearing`, '#e8a84a', 15, 'civic');\n    this.flashes.push({ fx: worldMoment('writPosted'), pos: vec(this.player.pos.x, this.player.pos.y), radius: 90, color: '#e8a84a', life: 0.5, maxLife: 0.5 });"
    ]
  ],
  "ui/panels.ts": [
    [
      "    this.sailMenu.querySelectorAll<HTMLButtonElement>('button[data-sail-port],button[data-sail-chart],button[data-sail-hearsay]').forEach(btn => {\n      btn.addEventListener('click', () => {\n        const { sailHearsay, sailPort } = btn.dataset;\n        const prior = world.lastQuay?.get(world.localSeat), contact = btn.getBoundingClientRect();\n        if (sailHearsay) {\n          // A visibly unavailable chart may explain its price but never\n          // silently spend a newly replenished wallet on this press.\n          if (btn.getAttribute('aria-disabled') === 'true') {\n            if (!world.previewChartShortfall(sailHearsay)) { this.refreshSail(); return; }\n          } else world.requestMeta({ t: 'harborChart', omen: sailHearsay });\n        }\n        else if (sailPort) world.sailTo(sailPort);\n        else world.chartCourse();\n        const cue = world.lastQuay?.get(world.localSeat);\n        // The harbor is a station. A failed crossing leaves the chart\n        // visible, so the pointer toward the actual pier has a home.\n        if (!sailHearsay && (!cue || cue === prior)) { this.closeSail(); return; }\n        if (sailHearsay && cue?.kind === 'short' && cue !== prior) {\n          btn.setAttribute('aria-disabled', 'true');\n          btn.style.opacity = '.62';\n          btn.title = 'Essence carried ' + cue.carried + ' / ' + cue.price;\n          this.quayMotion.show(cue, this.sailMenu, contact, () => this.sailOpen && this.folioDrawn(this.sailMenu)\n            && this.getWorld() === world && world.lastQuay.get(world.localSeat) === cue, btn);\n          return;\n        }\n        if (sailHearsay) this.refreshSail();\n        if (cue && cue !== prior) {\n          // Keep the original contact even when the paid rumor disappears.\n          this.quayMotion.show(cue, this.sailMenu, contact, () => this.sailOpen && this.folioDrawn(this.sailMenu)\n            && this.getWorld() === world && world.lastQuay.get(world.localSeat) === cue);\n        }\n      });\n    });",
      "    this.sailMenu.querySelectorAll<HTMLButtonElement>('button[data-sail-port]').forEach(btn => {\n      btn.addEventListener('click', () => {\n        world.sailTo(btn.dataset.sailPort!);\n        this.closeSail();\n      });\n    });\n    this.sailMenu.querySelector<HTMLButtonElement>('button[data-sail-chart]')?.addEventListener('click', () => {\n      world.chartCourse();\n      this.closeSail();\n    });\n    this.sailMenu.querySelectorAll<HTMLButtonElement>('button[data-sail-hearsay]').forEach(btn => {\n      btn.addEventListener('click', () => {\n        world.requestMeta({ t: 'harborChart', omen: btn.dataset.sailHearsay! });\n        this.refreshSail(); // the row leaves the board; the map gained the mark\n      });\n    });"
    ],
    [
      "      const seat = this.panelSeat(this.bountyMenu);\n      const contact = (event.currentTarget as HTMLButtonElement).getBoundingClientRect();\n      const prior = world.lastQuay?.get(seat), board = this.bountyBoardId;\n      world.requestMeta({ t: 'bountyCoastWrits' });\n      this.refreshBounties();\n      const cue = world.lastQuay?.get(seat);\n      if (cue && cue !== prior) this.quayMotion.show(cue, this.bountyMenu, contact,\n        () => this.bountiesOpen && this.bountyBoardId === board && this.folioDrawn(this.bountyMenu)\n          && this.getWorld() === world && this.panelSeat(this.bountyMenu) === seat && world.lastQuay.get(seat) === cue);",
      "      world.requestMeta({ t: 'bountyCoastWrits' });\n      this.refreshBounties();"
    ]
  ],
  "render/renderer.ts": [
    [
      "    ctx.save();ctx.scale(z,z);ctx.translate(-this.cam.x+shx,-this.cam.y+shy);\n    this.counterSigns.paint(ctx, world, !!this.quietHud?.matches);\n    ctx.restore();\n",
      ""
    ],
    [
      "    if (borough) drawArmOffer(this.ctx, borough.pos, world.time, borough.reach, borough.dwell);",
      "    if (borough) drawArmOffer(this.ctx, borough.pos, world.time, borough.reach, borough.dwell);\n    const hints: { h: { pos: Vec2; text: string } | null; ink: string }[] = [\n      { h: world.salvageHint(), ink: '#aac0f0' },\n      { h: world.bountyBoardHint(), ink: '#f0d8a0' },\n      { h: world.oracleHint(), ink: '#d0a8e8' },\n    ];\n    const { ctx } = this;\n    for (const { h, ink } of hints) {\n      if (!h) continue;\n      ctx.save();\n      ctx.textAlign = 'center';\n      ctx.font = 'bold 11px Verdana';\n      ctx.strokeStyle = 'rgba(0,0,0,0.85)';\n      ctx.lineWidth = 3;\n      ctx.strokeText(h.text, h.pos.x, h.pos.y - 36);\n      ctx.fillStyle = ink;\n      ctx.fillText(h.text, h.pos.x, h.pos.y - 36);\n      ctx.restore();\n    }"
    ]
  ]
};
exports.buildPlugins=mode=>!mode.endsWith('-before')?[]:[{
  name:'quay-original',enforce:'pre',
  transform(src,id){
    const file=Object.keys(restore).find(key=>id.replaceAll('\\','/').endsWith('/src/'+key));
    if(!file)return;
    src=src.replaceAll('\r\n','\n');
    for(const [now,old] of restore[file]){
      if(src.split(now).length!==2)throw Error('Quay comparison drift in '+file+': '+now.slice(0,50));
      src=src.replace(now,()=>old);
    }
    return src;
  }
}];

if(require.main===module){
  const {seedGlobalRandom}=require('../src/sim/rng');
  const api={boot:way.boot,chartSources:way.chartSources};
  for(const src of modules)Object.assign(api,require('../src/'+src));
  api.bootSimEngine();
  const all=roster(api);
  if(process.argv.includes('--ids')){console.log(JSON.stringify(all.map(r=>r.id)));process.exit(0);}
  const rows=process.argv.includes('--fast')?all.filter(r=>!r.mark||!r.turn):all;
  const failed=[];
  for(const row of rows){
    const restore=seedGlobalRandom(312104);
    try{
      const f=prepare(row,api,assert.ok);
      for(let i=0;i<35;i++)f.w.update(1/60);
      f.reset();f.ask();f.verify(false);
      const {w,s}=f;
      const receipt=w.lastQuay.get(s);
      if(row.kind==='chart'||row.kind==='writs'){
        const paid=w.mortalValueOf(s);
        const quarry=()=>w.actors.filter(a=>a.tag==='bounty_mark').map(a=>[a.id,a.name]);
        const posted=quarry();
        f.ask();
        assert.equal(w.mortalValueOf(s),paid,'charged twice');
        assert.deepEqual(quarry(),posted,'reposted during rest');
        assert.equal(w.lastQuay.get(s),receipt,'replayed a stale receipt');
      }
      if(row.lane){
        const dock=w.portDock(),destination=w.sailMenuPorts()[0].id;
        f.p.pos={...dock.pos};
        w.sailTo(destination);
        assert.equal(w.zone.id,destination,'failed to leave once at pier');
        assert.equal(w.lastQuay.get(s),receipt,'success drew another refusal');
      }
    }catch(e){if(!failed.length)console.log(e.stack.slice(0,420));failed.push(row.id+': '+e.message);}
    finally{restore();}
  }
  if(failed.length){console.log(failed.slice(0,25));throw Error(failed.length+' failed');}
  console.log(rows.length+' harbor transactions verified.');
}