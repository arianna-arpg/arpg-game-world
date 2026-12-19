// Lastlight Claim Shelf, bench and vendor, with isolated accounts and staged
// stock. Rewards use the real payout path and all inventory tests use real cells.
const assert=require('node:assert/strict');
const modules={'sim/arena':['makeSimWorld','bootSimEngine'],'meta/account':['FEATURE'],'data/itembases':['ITEM_BASES'],
  'data/bountyboard':['BOUNTY_BOARD_CFG','bountyUniquePool'],'engine/itemgen':['nextItemUid','itemGridSize','forgeItem'],'quests/brandt':['brandtQuestDefs'],
  'engine/inventory':['autoPlace','placeAt','bagBoard'],'engine/memories':['makeMemoryItem','MEMORY_CFG']};
function roster(api){
  const rows=[];
  function add(action,kind,extra={}){
    const title={take:'Collect',discard:'Discard',full:'Pack full',shape:'No contiguous space',merge:'Merge into full pack',
      choose:'Choose one',more:'First of two',last:'Last of two',reject:'Keep choice when full',dismiss:'Discard choice group',
      sweep:'Take all',partial:'Partial collection',jam:'No rewards fit',lock:'Locked at the hammer',sell:'Locked at the counter',
      protect:'Pouch protected',return:'Quest cargo',host:'Relic away from home'}[action];
    rows.push({id:'stow-'+action+'-'+kind,name:title+' · '+(kind==='gem'?'Art Memory':kind.replaceAll('-',' ')),action,kind,...extra});
  }
  const categories=api.BOUNTY_BOARD_CFG.lanes.lot.categories.filter(k=>Object.values(api.ITEM_BASES).some(b=>b.category===k&&b.dropWeight>0));
  for(const kind of [...categories,'unique','gem','writ','rough']){
    for(const verb of ['take','full','discard'])add(verb,kind);
    if(['weapon','boots','gloves','chest','helmet','belt','offhand'].includes(kind))add('shape',kind);
  }
  add('merge','rough');
  for(const pool of ['craft','gear','gem','unique']){
    for(const verb of ['choose','more','last','reject','dismiss'])add(verb,pool,{pool});
  }
  for(const action of ['sweep','partial','jam']){
    for(const kind of ['pair','trio','mixed'])add(action,kind,{batch:true});
  }
  for(const kind of [...categories,'gem','writ','rough']){
    add('lock',kind,{station:'break'});add('sell',kind,{station:'sell'});
  }
  for(const k of ['rough','preformed'])add('protect',k,{station:'break'});
  for(const station of ['break','sell']){
    add('return',station,{station});add('host',station,{station});
  }
  return rows;
}
function prepare(api,row,check){
  const {action,kind,station,batch,pool}=row;
  const w=api.makeSimWorld('warrior',40582),p=w.player,s=w.localSeat,m=s.meta;
  w.account.features.add(api.FEATURE.BOUNTY_BOARD);
  w.account.features.add(api.FEATURE.SALVAGE_STATION);
  w.loadZone('crossroads');w.loadZone('lastlight');
  const board=w.bountyBoardsHere()[0],boardId=board.id;
  const site=station==='break'?w.stationAnchor('salvage'):station?w.actors.find(a=>w.hasNpcRole(a,'vendor')&&!a.dead):board;
  p.pos={x:site.pos.x+(station==='break'?0:26),y:site.pos.y+(station==='break'?55:12)};p.tier=site.tier;p.invulnerable=true;
  w.classClaimNextAt=w.omenNextAt=1e8;w.bountyGate.consume();
  for(let i=0;i<12;i++)w.update(1/60);
  check(station==='break'?w.stationReach('salvage'):station?w.nearScrapVendor(s):w.nearBountyBoard(s,boardId),'out of reach');
  w.bountyOffers=[];w.bountyHands=[];w.bountyRewards=[];m.items=[];
  const stock=(type,choices)=>{
    const pay=choices?{choices:[choices]}:type==='writ'?{craft:{category:'helmet',complexity:2}}:
      type==='gem'?{gem:{id:'firebolt'}}:type==='unique'?{unique:{id:api.bountyUniquePool(45)[0].id}}:
      type==='rough'||type==='preformed'?{pouch:{kind:type,count:4}}:{lot:{category:type,count:1}};
    const id='shelf_'+w.bountyRewards.length;
    w.payBountyLanes({kind:'charge',boardId,id,zoneId:'crossroads',beat:0,pay:{...pay,level:45}},s);
  };
  if(pool){
    stock(null,{pool,pick:action==='more'||action==='last'?2:1,of:3});
    check(w.bountyRewards.length===3&&w.bountyRewards[0].group,'no choice '+kind);
    if(action==='last')check(w.claimBountyReward(w.bountyRewards[0].item.uid,s),'prior pick');
  }else if(batch){
    for(const name of kind==='pair'?['gem','writ']:kind==='trio'?['writ','gem','rough']:['gem','chest','rough'])stock(name);
    if(kind==='mixed')stock(null,{pool:'craft',pick:1,of:3});
  }else if(action==='host'){
    const charm=api.forgeItem({ilvl:1,baseId:'relic_charm',rarity:'magic',affixes:[{id:'relic_life'}],quality:1});
    w.postBountyReward(boardId,'Relic', 'gear',charm);
  }else if(action==='return'){
    const q=api.brandtQuestDefs()[station==='break'?0:1];
    const item={...q.collect,questId:q.id,uid:api.nextItemUid(),rarity:'common',ilvl:1,tier:1,baseRoll:0,implicitRolls:[],affixes:[]};
    w.postBountyReward(boardId,'Errand','gear',item);
  }else stock(kind);
  const reward=w.bountyRewards[0],it=reward.item,uid=it.uid,group=reward.group;
  let selector='[data-bounty-take="'+uid+'"]',intent={t:'bountyClaimReward',uid};
  if(station){
    w.bountyRewards=[];
    check(api.placeAt(m.items,it,4,1),'station placement');
    if(action==='lock'||action==='sell')it.locked=true;
    if(action==='host'){it.relicKey='stow_test';w.canRetireRelics=()=>false;}
    selector='[data-bag-item][data-item-uid="'+uid+'"]';
    intent={t:'salvageItem',uid,lane:station};
  }else if(action==='discard'){
    selector='[data-bounty-discard="'+uid+'"]';intent={t:'bountyDiscardReward',uid};
  }else if(action==='dismiss'){
    selector='[data-bounty-discard-group="'+group.id+'"]';intent={t:'bountyDiscardGroup',groupId:group.id};
  }else if(batch){selector='[data-bounty-take-all]';intent={t:'bountyClaimAll',boardId};}
  const size=api.itemGridSize(it),boardSize=api.bagBoard();
  let existing;
  if(action==='merge'){
    existing=api.makeMemoryItem('rough',[{d:'zombie',s:912}]);check(api.autoPlace(m.items,existing),'merge base');
  }
  if(['shape','full','merge','reject','jam','partial'].includes(action)){
    const open=action==='partial'?(kind==='pair'?1:2):0;
    for(let y=0;y<boardSize.h;y++)for(let x=0;x<boardSize.w;x++){
      if(y===0&&x<open||action==='shape'&&(x+2*y)%5===2)continue;
      const filler=api.makeMemoryItem('preformed',[{d:'zombie',s:x+y*20}]);
      api.placeAt(m.items,filler,x,y);
    }
    if(action==='shape')check(size.w*size.h>1,'one-cell gear '+kind);
  }
  const beforeCount=m.items.length,shelf=w.bountyRewards.slice();
  const blocked=['full','shape','reject','jam'].includes(action),partial=action==='partial';
  const n=batch?shelf.filter(e=>!e.group).length:1;
  const received=station||blocked||action==='dismiss'||action==='discard'?0:partial?(kind==='pair'?1:2):n;
  const expected=batch?(blocked?'blocked':partial?'partial':'sweep'):blocked?'blocked':
    action==='dismiss'?'dismiss':pool?'choose':action==='sell'?'lock':action;
  const events=[],captions=[],calls=[];
  if(blocked||partial){events.push(27062);captions.push('Make room in your inventory to take this reward.');}
  if(partial){
    events.push(27109);
    captions.push('Took '+received+' reward'+(received===1?'':'s')+' — '+(n-received)+' remain on the board (inventory full).');
  }
  if(action==='return'){events.push(57302);captions.push('Bring this back to its quest giver.');}
  if(action==='host'){events.push(57300);captions.push('Account Relics can be sold or salvaged in your own hosted journey.');}
  for(const key of ['text','notice']){
    const fn=w[key].bind(w);
    w[key]=(...args)=>{calls.push(args[key==='text'?1:0]);return fn(...args);};
  }
  function arm(){w.texts=[];w.notices=[];w.flashes=[];calls.length=0;w.failNoteAt.clear();}
  function verify(prior,authority=false){
    const old=authority&&action==='protect'?[api.MEMORY_CFG.strings.noSalvage]:
      authority&&['lock','sell'].includes(action)?['locked — the hammer passes it by']:captions;
    if(existing)check(calls.shift()==='Rough Memory ×4','pickup feed missing');
    check(JSON.stringify(calls)===JSON.stringify(prior?old:[]),'captions '+JSON.stringify(calls));
    check(m.items.length===beforeCount+(existing?0:received),'inventory '+[m.items.length,beforeCount,received]);
    if(existing)check(existing.mem.length===5,'merge lost');
    if(station)check(m.items.includes(it),'protected item lost');
    else if(pool){
      check(w.bountyRewards.length===(blocked?3:action==='more'?2:0),'nest size');
      check(w.bountyRewards.every(e=>e.group.remaining===1),'pick count changed');
    }else if(batch){
      check(w.bountyRewards.length===shelf.length-received,'wrong bulk count');
      check(shelf.filter(e=>e.group).every(e=>w.bountyRewards.includes(e)),'choice consumed');
      if(partial)check(w.newsLog.some(e=>e.text===captions[1]),'missing summary');
    }else check(w.bountyRewards.length===(blocked?1:0),'shelf changed');
    if(!station&&!existing&&received)check(m.items.includes(it),'wrong piece moved');
    if(!prior){
      const cue=w.lastCargo.get(s);check(cue?.action===expected,'wrong cue '+cue?.action+' expected '+expected);
      check(cue.received===received,'incorrect transfer');
      if(batch||blocked)check(cue.blocked===n-received,'incorrect overflow');
      if(action==='shape'){
        const mask=cue.obstruction;
        check(mask&&mask.used.length===boardSize.w*boardSize.h&&mask.used.reduce((a,b)=>a+b,0)===beforeCount,'wrong grid');
      }
      if(existing)check(cue.destination===existing.uid,'merge destination');
      if(action==='more'||action==='last')check(cue.remaining===group.remaining-1,'choice progress');
    }
  }
  return {w,p,s,boardId,selector,arm,ask:()=>w.requestMeta(intent),verify,captions,events,station,uid,expected,received,size};
}

const imports=Object.entries(modules).map(([file,keys])=>'import { '+keys.map(k=>k+' as stow_'+k).join(',')+' } from "./'+file+'";').join('\n');
const bindings=Object.values(modules).flat().map(k=>k+':stow_'+k).join(',');
exports.entry=require('./ascent-review.cjs').entry+'\n'+imports+'\nwindow.stowReview={'+bindings+',roster:'+roster.toString()+',prepare:'+prepare.toString()+'};';

function stage(row,prior){
  const api=window.stowReview,ui=__game.ui,opt=__game.settings(),r=__game.renderer;
  const check=(ok,msg)=>{if(!ok)throw Error(row.id+' '+msg);};
  const saved=[ui.getWorld,ui.getAccount,opt.floatKinds,opt.noticeChannels,r.directorFocus,r.worldOnly,r.baseZoom];
  const restore=window.familyReview.seedGlobalRandom(40582);
  const f=api.prepare(api,row,check),{w,p,s,boardId,captions,events,station}=f;
  ui.getWorld=()=>w;ui.getAccount=()=>w.account;
  opt.floatKinds=Object.fromEntries(window.popupBatch.floatKinds().map(k=>[k.id,prior]));
  opt.noticeChannels=Object.fromEntries(['world','events','war','civic'].map(k=>[k,prior]));
  r.worldOnly=true;r.setBaseZoom(1.2);
  const cam=window.pairedCombat.camera(w,r,prior,480,106,true);
  const focus={x:p.pos.x,y:p.pos.y-14};
  const draw=i=>{
    const revert=window.familyReview.seedGlobalRandom(7246+i);
    try{return cam.render(focus,430);}finally{revert();}
  };
  for(let i=0;i<5;i++)draw(0);
  ui.bountyPosesLoaded=true;ui.bountyTornScraps=[];ui.bountyNotePoses.clear();
  const menu=station?ui.inventory:ui.bountyMenu;
  if(station){
    if(station==='break'){
      ui.salvageTab='salvage';ui.showSalvage();ui.benchBreakMode=true;ui.refreshSalvage();
    }else{
      w.vendorStock=[];ui.showVendor();ui.scrapMode=true;ui.refreshVendor();
    }
    if(!ui.inventoryOpen)ui.openInventory(s.id);
    ui.refreshInventory();
  }else{
    ui.showBounties(s.id,boardId);
    window.clearInterval(ui.bountyTicker);ui.bountyTicker=null;
  }
  const button=menu.querySelector(f.selector);
  check(button&&!button.disabled,'no button '+f.selector);
  button.scrollIntoView({block:'center',behavior:'instant'});
  let origin;
  function anchor(){
    if(origin)return origin;
    const b=button.getBoundingClientRect();check(b.width&&b.height,'invisible button');
    return {x:Math.round(b.left+b.width/2),y:Math.round(b.top+b.height/2),rise:68};
  }
  function act(){
    origin=anchor();f.arm();button.click();f.verify(prior);
  }
  function paintNotice(g,ink){
    const tile=document.createElement('canvas');tile.width=480;tile.height=300;
    window.pairedCombat.originalCaption(r,opt,w,tile,focus,430,false,captions[0],ink);
    g.drawImage(tile,0,-79);
    if(captions[1])window.pairedCombat.originalCaption(r,opt,w,g.canvas,focus,430,true,captions[1],ink);
  }
  api.live={f,relativeContact:true,w,p,cam,focus,draw,check,prior,row,anchor,captions,note:row.name,act,events,
    motion:ui.cargoMotion,match:{size:f.size,action:row.action,received:f.received},selector:'canvas[data-cargo-motion]',
    paintNotice:captions.length?paintNotice:null,stop(){
      ui.cargoMotion?.stop();ui.hideAll();ui.benchBreakMode=ui.scrapMode=false;
      [ui.getWorld,ui.getAccount,opt.floatKinds,opt.noticeChannels,r.directorFocus,r.worldOnly]=saved;
      r.setBaseZoom(saved[6]);restore();delete api.live;
    }};
}
function describe(take){
  const [,action,kind]=take.id.split('-');
  if(!take.recordedAt.length){
    delete take.archiveOwner;
    take.previousCaption=['lock','sell','protect'].includes(action)?'Protected tile stayed in place':
      action==='merge'?'Existing pickup count':'Shelf refreshed';
  }
  if(action==='partial')take.relatedCaptions.push('Took ‹claimed› reward'+(kind==='pair'?'':'s')+' — ‹blocked› remain on the board (inventory full).');
  const notes={
    take:'The item slips into the pack, then the brass buckle closes.',
    discard:'The single unwanted reward falls through a red trapdoor.',
    full:'A packed inventory turns the item away. It remains on the shelf.',
    shape:'There are empty cells but no connected space for the whole footprint. The item stays on the shelf.',
    merge:'A full pack can accept four more Memories in an existing Rough pouch. The usual pickup count is preserved.',
    choose:'One chosen card slides forward while the alternatives fold away.',
    more:'The first of two picks leaves a choice open. The remaining options stay on the shelf.',
    last:'The last pick closes the group and releases its other cards.',
    reject:'The item cannot fit. The player keeps the pick and all three options.',
    dismiss:'The whole fan of unclaimed options drops away together.',
    sweep:'Take All gathers every eligible reward. Unresolved choices stay on the board.',
    partial:'The pack accepts what fits and returns the rest. The journal keeps the exact counts.',
    jam:'None of the eligible rewards fits. The shelf stays intact.',
    lock:'The keeper’s padlock catches the salvage hammer before it strikes.',
    sell:'The keeper’s lock stops a sale before any essence changes hands.',
    protect:'The pouch draws in a wisp and closes. The bench cannot salvage a Memory.',
    return:'The sealed quest parcel points back to its giver. Quest ownership is staged.',
    host:'The relic stays behind its home threshold. Hosted permission is staged.',
  };
  take.note=(['lock','sell','protect','return','host'].includes(action)?'Inventory':'Claim shelf')+' · '+notes[action];
  take.frames.forEach((f,i)=>{f.title=['At rest','Approach','Contact','Release','Settled'][i];f.cue=take.note;});
  return take;
}
// Check the destination as well as the shelf. Open the real inventory
// before the transfer and confirm the highlight is on the receiving tile.
async function arrivals(win){
  if(!process.argv.includes('--stow-after')||process.env.STOW_ARRIVALS!=='1')return;
  const run=(fn,...args)=>win.webContents.executeJavaScript('('+fn.toString()+')(...'+JSON.stringify(args)+')');
  const rows=await run(()=>window.stowReview.roster(window.stowReview));
  for(const id of ['stow-take-chest','stow-merge-rough','stow-take-writ','stow-more-gem','stow-partial-mixed','stow-reject-gear']){
    try{
      await run(stage,rows.find(row=>row.id===id),false);
      await run(()=>{
        const {f,w,check}=window.stowReview.live,ui=__game.ui;
        if(!ui.inventoryOpen)ui.openInventory(f.s.id);
        ui.refreshInventory();
        const button=ui.bountyMenu.querySelector(f.selector);
        check(ui.inventoryOpen&&ui.bountiesOpen&&button,'counter not open');
        f.arm();
        if(f.expected==='take')button.closest('[data-bounty-reward-uid]').click();
        else button.click();
        f.verify(false);
        const cue=w.lastCargo.get(f.s);
        const expected=cue.destinations??(cue.received?[cue.destination]:[]);
        const lit=[...ui.inventory.querySelectorAll('[data-bag-item].memflash')].map(tile=>Number(tile.dataset.itemUid));
        check(expected.length===f.received&&lit.length===expected.length&&expected.every(uid=>lit.includes(uid)),'wrong highlights '+[lit,expected]);
        if(f.expected==='take'){
          w.requestMeta({t:'bountyClaimReward',uid:f.uid});
          check(w.lastCargo.get(f.s)===cue,'stale item replay');
        }
      });
      console.log(id,'arrival verified');
    }finally{await run(()=>window.stowReview.live?.stop());}
  }
}
exports.inspectBatches=require('./panel-comparison.cjs').panelComparison('stow',stage,describe,arrivals);
if(require.main===module){
  const api=Object.assign({},...Object.keys(modules).map(key=>require('../src/'+key)));api.bootSimEngine();const {seedGlobalRandom}=require('../src/sim/rng');const rows=roster(api);
  if(process.argv.includes('--ids')){console.log(JSON.stringify(rows));process.exit(0);}
  const bad=[];for(const row of rows){const undo=seedGlobalRandom(40582);let f;try{f=prepare(api,row,assert.ok);f.arm();f.ask();f.verify(process.argv.includes('--previous'),true);}catch(e){bad.push(row.id+' '+e.message);if(bad.length===1)console.log(e.stack.slice(0,500));}finally{undo();}}
  if(bad.length){console.log(bad.slice(0,25));throw Error(bad.length+' broken transactions');}console.log(rows.length+' transactions verified');
  // Exercise cell-directed claims independently of the shelf's auto-fit path.
  // A denied landing cannot spend a pick, and dragging the same entry twice
  // cannot create a second destination or replay the old animation.
  if(!process.argv.includes('--previous')){
    const undo=seedGlobalRandom(40582);
    try{
      const {s,w,uid,arm}=prepare(api,rows.find(r=>r.id==='stow-more-gem'),assert.ok);
      const occupant=api.makeMemoryItem('rough',[{d:'zombie',s:41}]);
      assert.ok(api.placeAt(s.meta.items,occupant,1,1));
      arm();
      assert.equal(w.claimBountyReward(uid,s,1,1),false);
      assert.equal(w.bountyRewards[0].group.remaining,2);
      const landing=w.lastCargo.get(s);
      assert.equal(landing.obstruction.left,1);
      assert.equal(landing.obstruction.top,1);
      assert.equal(landing.obstruction.used[landing.obstruction.cols+1],1);
      assert.equal(w.claimBountyReward(uid,s,2,1),true);
      const cue=w.lastCargo.get(s);
      assert.equal(cue.remaining,1);
      assert.equal(cue.destination,uid);
      const tile=s.meta.items.find(i=>i.uid===uid);
      assert.deepEqual([tile.x,tile.y],[2,1]);
      assert.equal(w.claimBountyReward(uid,s,2,1),false);
      assert.equal(w.lastCargo.get(s),cue);
      assert.equal(w.claimAllBountyRewards(w.bountyBoardsHere()[0].id,s),0);
      assert.equal(w.lastCargo.get(s),cue);
      assert.equal(w.bountyRewards.length,2);
      console.log('Positioned claim, blocked placement, stale click and protected choice verified');
    }finally{undo();}
  }
}

// Restore the old emitters and the client-side guards for repeatable
// comparisons. The rest of the panel observes no cargo events in this mode.
exports.buildPlugins=mode=>mode.endsWith('-before')?[{
  name:'original-shelf',enforce:'pre',
  transform(source,id){
    const path=id.split('?')[0].replaceAll('\\','/');
    const changes=path.endsWith('/src/engine/world.ts')?[
      ["      // Preserve the former floater's throttled jitter draw on the simulation stream.\n      if (this.takeFailNote(seat.actor, 'bountyClaim')) void rand(-10, 10);\n      this.lastCargo.set(seat, {\n        action: 'blocked', piece: cargoPiece(r.item), received: 0, blocked: 1,\n        obstruction: cargoObstruction(seat.meta.items, r.item, x, y),\n        remaining: r.group?.remaining,\n      });","      this.failNote(seat.actor, 'bountyClaim', 'Make room in your inventory to take this reward.');"],
      ["    const merged = r.kind === 'pouch' && r.item.x === undefined;\n    this.lastCargo.set(seat, {\n      action: r.group ? 'choose' : merged ? 'merge' : 'take',\n      piece: cargoPiece(r.item), received: 1, blocked: 0,\n      remaining: r.group ? Math.max(0, r.group.remaining - 1) : undefined,\n      destination: merged ? findMemoryItem(seat.meta.items, memoryKindOf(r.item)!)?.uid : uid,\n    });\n    this.bountyRewards.splice(idx, 1);\n    if (r.group) {","    this.bountyRewards.splice(idx, 1);\n    if (r.group) {"],
      ["    // One result for one click. Preserve both a delivered and a refused\n    // piece even when a smaller reward fits after a larger one bounced.\n    let claimed = 0, blocked = 0;\n    let accepted: CargoCue | undefined, refused: CargoCue | undefined;\n    const delivered: CargoCue['piece'][] = [], destinations = new Set<number>();\n    for (const uid of uids) {\n      const previous = this.lastCargo.get(seat);\n      const received = this.claimBountyReward(uid, seat);\n      const cue = this.lastCargo.get(seat);\n      if (received) {\n        claimed++;\n        accepted ??= cue;\n        if (cue?.destination !== undefined) destinations.add(cue.destination);\n        if (cue && delivered.length < 3) delivered.push(cue.piece);\n      } else if (cue && cue !== previous) { blocked++; refused ??= cue; }\n    }\n    const first = accepted ?? refused;\n    if (first) this.lastCargo.set(seat, {\n      action: !blocked ? 'sweep' : claimed ? 'partial' : 'blocked', piece: first.piece,\n      batch: true, received: claimed, blocked, refused: refused?.piece, delivered, destinations: [...destinations],\n      obstruction: refused?.obstruction,\n    });\n    if (blocked > 0 && claimed > 0) {\n      this.rememberNews(`Took ${claimed} reward${claimed === 1 ? '' : 's'} — ${blocked} remain on the board (inventory full).`);\n    }","    let claimed = 0;\n    let blocked = 0;\n    for (const uid of uids) {\n      if (this.claimBountyReward(uid, seat)) claimed++;\n      else blocked++;\n    }\n    if (blocked > 0 && claimed > 0) {\n      this.notice(`Took ${claimed} reward${claimed === 1 ? '' : 's'} — ${blocked} remain on the board (inventory full).`,\n        BOUNTY_BOARD_CFG.accent, 14, 'civic');\n    }"],
      ["    this.bountyRewards.splice(idx, 1);\n    this.lastCargo.set(seat, { action: 'discard', piece: cargoPiece(r.item), received: 0, blocked: 0 });\n    this.charDirty = true;","    this.bountyRewards.splice(idx, 1);\n    this.charDirty = true;"],
      ["    this.bountyRewards = this.bountyRewards.filter(r => r.group?.id !== groupId);\n    this.lastCargo.set(seat, { action: 'dismiss', piece: cargoPiece(first.item), received: 0, blocked: 0 });","    this.bountyRewards = this.bountyRewards.filter(r => r.group?.id !== groupId);"],
      ["  private protectCargo(seat: Seat, item: ItemInstance, mode: 'sell' | 'break',\n    reason: Parameters<typeof cargoGuard>[1], key?: string): void {\n    if (!key || this.takeFailNote(seat.actor, key)) void rand(-10, 10);\n    this.lastCargo.set(seat, cargoGuard(item, reason, mode));\n  }","  /** The keeper's-mark refusal floater — one voice for every locked thing. */\n  private lockedRefusal(seat: Seat): void {\n    this.text(vec(seat.actor.pos.x, seat.actor.pos.y - 26),\n      'locked — the hammer passes it by', '#8a8678', 12);\n  }"],
      ["      this.protectCargo(seat, item, mode, 'host', 'relicSale'); return;","      this.failNote(seat.actor, 'relicSale', 'Account Relics can be sold or salvaged in your own hosted journey.'); return;"],
      ["    if (item.questId) { this.protectCargo(seat, item, mode, 'return', 'questCargo'); return; }\n    if (item.locked) { this.protectCargo(seat, item, mode, 'lock'); return; }","    if (item.questId) { this.failNote(seat.actor, 'questCargo', 'Bring this back to its quest giver.'); return; }\n    if (item.locked) { this.lockedRefusal(seat); return; }"],
      ["        this.protectCargo(seat, item, mode, 'protect');","        this.text(seat.actor.pos, MEMORY_CFG.strings.noSalvage, '#c08a68', 12);"],
    ]:path.endsWith('/src/ui/panels.ts')?[
      ["      // Pouches outside the sell lane have no salvage verb. Keep them\n      // protected locally and explain that protection at the tile.\n      q<HTMLElement>('[data-salv-uid], [data-bag-item]').forEach(el => el.addEventListener('click', e => {","      q<HTMLElement>('[data-salv-uid]').forEach(el => el.addEventListener('click', e => {"],
      ["        const uid = Number(el.dataset.salvUid ?? el.dataset.itemUid);\n        const item = seatMeta().items.find(i => i.uid === uid);\n        if (!item) return;\n        if (item.locked || (item.mem && salv === 'break')) {\n          this.onCargo(this.inventory, el, () => {\n            world.lastCargo.set(this.panelSeat(this.inventory), cargoGuard(item, item.locked ? 'lock' : 'protect', salv));\n          });\n          return;\n        }\n        if (!el.dataset.salvUid) return;","        const uid = Number(el.dataset.salvUid);\n        const item = seatMeta().items.find(i => i.uid === uid);\n        if (!item || item.locked) return; // pip + tooltip explain the refusal"],
    ]:null;
    if(!changes)return;
    let code=source.replaceAll('\r\n','\n');
    for(const [now,then] of changes){
      assert.equal(code.split(now).length,2,'claim shelf baseline out of date '+now.slice(0,46));
      code=code.replace(now,()=>then);
    }
    return code;
  }
}]:[];
