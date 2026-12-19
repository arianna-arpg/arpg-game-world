// Exercise real board controls in isolated Lastlight sessions. Targets, offer
// mixes and races are staged. The payout, readiness and slate paths are live.
const assert=require('node:assert/strict');
const modules={'sim/arena':['makeSimWorld','bootSimEngine'],'meta/account':['FEATURE'],'data/bountyboard':['BOUNTY_BOARD_CFG','BOUNTY_KINDS','BOUNTY_SOURCES','bountyPayLane','bountyUniquePool','describeBountyPay'],'engine/authoredMaps':['expeditionMaps'],'data/contractArt':['contractMark']};
function roster(api){
  const rows=[];
  const lanes=['essence','xp','craft','passive','lot','unique','gem','pouch'];
  const roles=['charge','lift','omen','cull','gather','survey','trail','puzzle','passage','expedition','summons','hunt'];
  function add(action,role,lane,title,extra={}){
    const kind=role==='lift'||role==='omen'?'errand':
      ['worldboss','hunt','fractures','harborhold'].includes(role)?'answer':
      api.BOUNTY_KINDS[role]?role:'charge';
    const id='slate-'+action+'-'+role+(extra.suffix?'-'+extra.suffix:'');
    const face=role==='lift'?'Revealed errand':role==='omen'?'Hidden errand':role==='charge'?'Clear the ground':
      role==='worldboss'?'World boss':role[0].toUpperCase()+role.slice(1);
    rows.push({id,kind,action,role,lane,name:title+' · '+face,...extra});
  }
  for(const [i,role] of [...roles,'waves','boss','spawners','beacon','procession','bounty','offering','riddle','leyline','rifts','pyres','unearth','lair','package','venture','worldboss','fractures','harborhold'].entries()){
    const lane=lanes[i%lanes.length];
    add('take',role,lane,'Take');
    add('forfeit',role,lane,'Forfeit');
    if(i<roles.length){add('pin',role,lane,'Reserve');add('release',role,lane,'Release');}
  }
  for(const lane of [...lanes,'choose-gear','choose-gem','choose-craft','choose-unique']){
    const label=lane==='gem'?'Collect Art Memory':lane==='choose-gem'?'Choose an Art Memory':'Collect '+lane.replace('-',' ');
    add('paid','charge',lane,label,{suffix:lane});
  }
  add('paid','charge','restitution','Lost Memory paid in essence',{suffix:'restitution'});
  add('failed','cull','xp','Return a failed posting');
  add('busy','cull','xp','Another posting in hand');
  add('vanished','omen','gem','Already explored');
  add('barred','charge','lot','Route beyond reach');
  add('reprice','gather','passive','Point ceiling reached');
  add('broken','trail','essence','Required crossing lost');
  add('doused','summons','essence','Summons refused');
  add('unowned','charge','craft','Reserve service lost');
  add('full','cull','pouch','Last pin in use');
  add('unfinished','gather','xp','Work still outstanding');
  return rows;
}

function prepare(api,row,check){
  const {role,kind,action,lane}=row;
  const w=api.makeSimWorld('warrior',40582),p=w.player,s=w.localSeat;
  const cfg=api.BOUNTY_BOARD_CFG;
  w.account.features.add(api.FEATURE.BOUNTY_BOARD);
  const flag=cfg.lock.ladder[0].flag;
  w.account.features.add(flag);
  w.loadZone('crossroads');w.loadZone('lastlight');
  const board=w.bountyBoardsHere()[0],boardId=board.id;
  p.pos={x:board.pos.x+42,y:board.pos.y+20};p.tier=board.tier;p.invulnerable=true;
  w.classClaimNextAt=w.omenNextAt=1e8;
  w.bountyGate.consume();
  for(let i=0;i<12;i++)w.update(1/60);
  const target=Object.keys(w.zoneMap).find(z=>!w.visited.has(z)&&w.bountyApproaches(boardId,false).has(z));
  const z=w.zoneMap[target],id='bounty_slate_study';
  check(z&&w.nearBountyBoard(s,boardId),'no destination or remote board');
  const pay=lane.startsWith('choose-')?{choices:[{pool:lane.slice(7),pick:1,of:3}]}:{
    essence:{essence:[{essence:'coarse',count:7}]},xp:{xp:19},craft:{craft:{category:'helmet',complexity:1}},
    passive:{passivePoints:1},lot:{lot:{count:2,category:'boots'}},unique:{unique:{id:api.bountyUniquePool(15)[0].id}},
    restitution:{gem:{id:'firebolt'}},gem:{gem:{id:'firebolt'}},pouch:{pouch:{kind:'rough',count:5}},
  }[lane];
  const post={id,kind,zoneId:target,boardId,beat:0,pay};
  if(kind==='charge')z.objective={kind:role==='charge'?'clear':role==='riddle'?'puzzle':role};
  if(kind==='errand'){post.face=role;z.veiled=true;}
  if(kind==='cull')post.cull={count:3,claimed:0};
  if(kind==='gather')post.gather={count:3,claimed:1};
  if(kind==='survey')post.survey={count:3,zones:[],minLevel:1};
  if(kind==='trail')post.trail={path:['lastlight','crossroads',target],peak:z.level,crossed:0};
  if(kind==='puzzle')z.objective={kind:'puzzle'};
  if(kind==='passage')z.complex={...z.complex,bountyPassage:{to:'crossroads',label:'Underpass',opened:false}};
  if(kind==='expedition'){
    post.expedition={map:api.expeditionMaps(5)[0].id,anchor:target,level:5,seed:31};
    post.zoneId='slate_yard';
  }
  let restore=()=>{};
  if(kind==='answer'||kind==='summons'){
    const source=kind==='summons'?'fractures':role;
    const original=api.BOUNTY_SOURCES[source],census=[];
    const ref={zoneId:target,key:'review',name:source,ask:'Reach '+z.name,ledger:'slate_resolved'};
    if(kind==='answer')census.push(ref);
    const face={...ref,source,base:0};post.answer=face;
    api.BOUNTY_SOURCES[source]={...original,census:()=>census,resolved:()=>false,failed:()=>false,summons:{
      name:source,ledger:ref.ledger,headroom:()=>true,
      ignite:()=>{if(action==='doused')return false;census.push(ref);return true;},
    }};
    restore=()=>{api.BOUNTY_SOURCES[source]=original;};
  }
  const take=['take','vanished','barred','busy','doused','broken','reprice'].includes(action);
  const pin=['pin','release','unowned','full'].includes(action);
  const turn=['paid','failed','unfinished'].includes(action);
  if(action==='release')post.locked=true;
  if(action==='barred')pay.level=1;
  if(take||pin)w.bountyOffers=[post];
  else{
    if(kind==='expedition')w.zoneMap[post.zoneId]={...z,id:post.zoneId};
    post.acceptAt=w.time;
    w.bountyHands=[post];w.bountyOffers=[];
    w.activeQuests.push({questId:id,zoneId:post.zoneId,fieldDone:turn});
    if(action==='failed')post.failed=true;
    if(action==='paid')w.completedObjectives.add(target);
    if(action==='unfinished')post.gather.claimed=post.gather.count;
  }
  const initialLane=api.bountyPayLane(post.pay);
  const key=take?'accept':pin?'lock':turn?'turnin':'abandon';
  const selector='[data-bounty-'+key+'="'+id+'"]';
  const ask=()=>w.requestMeta(take?{t:'bountyAccept',id}:pin?{t:'bountyLock',id,locked:action!=='release'}:
    turn?{t:'bountyTurnIn',id}:{t:'bountyAbandon',id});
  const calls=[],say=w.notice.bind(w);
  w.notice=(msg,...args)=>{calls.push(msg);say(msg,...args);};
  function arm(){
    // Commit intervening state after the visible button was laid out.
    w.flashes=[];w.notices=[];w.texts=[];calls.length=0;
    if(lane==='restitution')pay.gem.id='removed_memory';
    if(action==='busy')w.bountyHands.push({...post,id:'active'});
    if(action==='vanished')w.visited.add(target);
    if(action==='barred')w.bountyApproaches=()=>new Map();
    if(action==='reprice')w.ledger[cfg.passives.ledgerKey]=cfg.passives.maxPoints;
    if(action==='broken')post.trail.path=['lastlight',target];
    if(action==='unowned')w.account.features.delete(flag);
    if(action==='full')w.bountyOffers.push({...post,id:'pinned',boardId:'other',locked:true});
    if(action==='unfinished')post.gather.claimed=1;
  }
  const captions={
    busy:'One bounty in hand at a time — see the taken work through first.',
    barred:'The approach is blocked or beyond this board’s travel budget. The posting remains on the slate.',
    reprice:'Passive point bounty limit reached — this posting now offers standard rewards.',
    broken:'The posting is struck — a required crossing is blocked.',
    doused:'The posting is struck — the summons failed to take.',
    unowned:'The board holds no reserve pins — the Vault sells the service.',
    full:'Every reserve pin is spoken for — release one first.',
    forfeit:'The posting is forfeit — the board keeps its silence.',
    failed:'The board takes the failed posting back — no pay, no debt.',
    unfinished:'The work stands unfinished — the ask is printed on the card.',
  };
  function verify(before){
    const held=w.bountyHands.find(h=>h.id===id),standing=w.bountyOffers.find(o=>o.id===id);
    const taken=action==='take'||before&&action==='reprice';
    const title=api.BOUNTY_KINDS[kind].copy(w,post).title;
    const msg=lane==='restitution'?'The promised piece is gone from the world — the board pays in essence.':taken?'Bounty taken: '+title+'. Pay on return: '+api.describeBountyPay(post.pay)+'.':captions[action];
    check(calls.length===(before&&msg?1:0)&&(!calls.length||calls[0]===msg),'unexpected feed '+JSON.stringify(calls)+' expected '+msg);
    if(msg)check(w.newsLog.some(n=>n.text===msg),'lost history');
    check(!!held===(taken||action==='unfinished'),'wrong hand');
    check(!!standing===(pin||action==='busy'||action==='barred'||!before&&action==='reprice'),'wrong offer');
    if(pin)check(!!post.locked===(action==='pin'),'wrong pin');
    if(taken&&kind==='errand')check(!!z.veiled===(role==='omen'),'wrong veil');
    if(action==='reprice')check(!post.pay.passivePoints,'did not reprice');
    const settled=action==='paid'||action==='failed';
    check(!!w.bountyReceipt===settled,'unexpected receipt');
    if(settled)check(w.bountyReceipt.failed===(action==='failed'),'wrong receipt state');
    if(action==='paid'){
      const r=w.bountyReceipt;
      if(lane==='restitution')check(r.fallbackNote&&r.essence.some(e=>e.count>0)&&!r.items.length,'missing substitute');
      else if(pay.choices?.length||pay.craft||pay.lot||pay.gem||pay.pouch||pay.unique)check(r.items.length&&w.bountyRewards.length,'missing shelf '+lane);
      if(pay.passivePoints)check(r.passivePoints===1,'no passive');
      if(pay.essence)check(r.essence[0].count===7,'wrong essence');
      if(pay.xp)check(r.xp===19,'wrong xp');
    }
    if(!before){
      const cue=w.lastSlate.get(s);
      check(cue?.action===action&&cue.boardId===boardId&&cue.id===id,'wrong action '+cue?.action);
      if(action==='paid')check(cue.choice===!!pay.choices,'choice mismatch '+lane);
      if(action!=='reprice')check(cue.lane===initialLane,'wrong lane');
      check(!w.flashes.some(f=>f.fx==='world:bountyPaid'),'obsolete player burst');
    }
    return msg;
  }
  return {w,p,s,post,boardId,selector,ask,arm,restore,verify,initialLane,take,turn};
}

const imports=Object.entries(modules).map(([file,keys])=>'import { '+keys.map(k=>k+' as slate_'+k).join(',')+' } from "./'+file+'";').join('\n');
const bindings=Object.values(modules).flat().map(k=>k+':slate_'+k).join(',');
exports.entry=require('./ascent-review.cjs').entry+'\n'+imports+'\nwindow.slateReview={'+bindings+',roster:'+roster.toString()+',prepare:'+prepare.toString()+'};';

function stage(row,prior){
  const api=window.slateReview,ui=__game.ui,opt=__game.settings(),r=__game.renderer;
  const check=(ok,msg)=>{if(!ok)throw Error(row.id+' '+msg);};
  const saved=[ui.getWorld,ui.getAccount,opt.floatKinds,opt.noticeChannels,r.directorFocus,r.worldOnly,r.baseZoom];
  const restore=window.familyReview.seedGlobalRandom(40582);
  const f=api.prepare(api,row,check),{w,p,s,boardId,post}=f;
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
  ui.bountyNotePoses.set(boardId+':'+post.id,{nx:.4,ny:.34,rot:0,z:16});
  ui.showBounties(s.id,boardId);
  window.clearInterval(ui.bountyTicker);ui.bountyTicker=null;
  const button=ui.bountyMenu.querySelector(f.selector);
  check(button&&!button.disabled,'no button '+f.selector);
  button.scrollIntoView({block:'center',behavior:'instant'});
  let origin,spoken;
  const captions=[],action=row.action;
  function anchor(){
    if(origin)return origin;
    const b=button.getBoundingClientRect();check(b.width&&b.height,'invisible button');
    return {x:Math.round(b.left+b.width/2),y:Math.round(b.top+b.height/2),rise:67};
  }
  function act(){
    origin=anchor();f.arm();button.click();spoken=f.verify(prior);
    if(spoken&&action!=='reprice')captions.push(spoken);
    if(w.bountyReceipt)ui.bountyMenu.querySelector('.bounty-receipt').scrollIntoView({block:'nearest',behavior:'instant'});
  }
  function settled(){
    const b=ui.bountyMenu.querySelector('.bounty-payout-dismiss').getBoundingClientRect();
    return origin={x:Math.round(b.left-73),y:Math.round(b.top+b.height/2+12),rise:67};
  }
  function notice(g,ink){
    if(!spoken)return;
    const line=document.createElement('canvas');line.width=1700;line.height=190;
    const ctx=line.getContext('2d'),fill=ctx.fillText.bind(ctx);
    ctx.fillText=(word,...args)=>{ink.add(word);fill(word,...args);};
    const env={ctx,uiW:1700,uiH:190,getSettings:()=>({...opt,noticeSec:4,noticeAnchor:'top'})};
    r.drawNoticeFeed.call(env,{time:w.time,notices:w.notices.filter(n=>n.text===spoken)});
    ctx.font='bold '+(w.notices.find(n=>n.text===spoken)?.size??15)+'px Verdana';
    const scale=Math.min(1,466/(ctx.measureText(spoken).width+7));
    g.save();g.fillStyle='#0d131dc9';g.fillRect(0,0,480,26);
    g.drawImage(line,0,40,1700,32,240-850*scale,13-16*scale,1700*scale,32*scale);g.restore();
  }
  const line=row.lane==='restitution'?27383:{busy:26777,barred:26792,reprice:26829,broken:26805,doused:26805,take:26829,unowned:26874,full:26874,forfeit:26893,failed:26919,unfinished:26931}[action];
  api.live={f,relativeContact:true,w,p,cam,focus,draw,check,prior,row,anchor,captions,note:row.name,act,events:line?[line]:[],
    motion:ui.slateMotion,match:{role:row.role,lane:f.initialLane,action},selector:'canvas[data-slate-motion]',
    paintNotice:notice,settled:action==='paid'||action==='failed'?settled:null,stop(){
      ui.slateMotion?.stop();ui.hideAll();f.restore();
      [ui.getWorld,ui.getAccount,opt.floatKinds,opt.noticeChannels,r.directorFocus,r.worldOnly]=saved;
      r.setBaseZoom(saved[6]);restore();delete api.live;
    }};
}
function annotate(take){
  const [,action,role,...tail]=take.id.split('-'),lane=tail.join('-');
  const payment={
    essence:'Essence droplets',xp:'An open book',craft:'A hammer and writ',passive:'A constellation of passive nodes',
    lot:'A pair of boots',unique:'A jeweled crown',gem:'An Art Memory wisp',pouch:'A cinched purse',
  };
  const note={
    take:'The posting unrolls where the tear strip was pulled. A wax check seals the illustrated objective once the hand accepts it.',
    forfeit:'The illustrated posting splits and burns away. The player gives up the work without collecting a reward.',
    pin:'The miniature posting lands on the card’s new tack and unfurls a green ribbon. The brass tack stays in place across deals.',
    release:'The tack lifts and its ribbon folds away. The posting stays available until the next deal.',
    paid:lane==='restitution'?'A staged missing Memory breaks into equivalent essence above the receipt. No item lands on the shelf.':
      lane.startsWith('choose-')?'A fan of '+(lane==='choose-gem'?'Art Memory':lane.slice(7))+' cards rises from the chest. The player still makes the selection on the claim shelf.':
      payment[lane]+' rises from the receipt chest. The receipt keeps the exact reward details.',
    failed:'The board strikes out the failed posting and swallows it through the return slot. The hand is free with no payment.',
    busy:'The clasp holds one writ shut and turns the next away. A second job filled the hand after the button appeared.',
    vanished:'A prior visit voids the hidden errand. The old offer silently disappeared. The revised slip scatters into paper scraps.',
    barred:'A striped barrier drops across the route. The destination went out of reach after the board opened, so the posting stays available.',
    reprice:'The passive cap changed after the offer appeared. The old click silently accepted XP. The revised board shows the exchange and waits for a new decision.',
    broken:'The required crossing disappears while the posting is open. The bridge buckles into the current and the invalid trail leaves the board.',
    doused:'The staged source refuses to ignite. A cap drops onto the summoning brazier and the board strikes the posting.',
    unowned:'The reserve service disappeared after the card was dealt. A barred brass tack marks the lost service.',
    full:'A second board used the last free pin. The occupied rack turns the extra tack away.',
    unfinished:'The gather count changed before collection. An hourglass turns beside the unfinished posting. The work remains in hand.',
  };
  if(lane==='essence')note.paid=note.paid.replace('rises','rise');
  take.note='Bounty board · '+note[action];
  if(['worldboss','fractures','harborhold','hunt','summons'].includes(role)&&action!=='doused')take.note+=' The source is staged for this recording.';
  for(const frame of take.frames){frame.cue=take.note;delete frame.note;}
  return take;
}

function describe(take){
  const lines={"27383":["The promised piece is gone from the world — the board pays in essence."],"26777":["One bounty in hand at a time — see the taken work through first."],"26783":["The posting is struck — ‹reason›."],"26792":["The approach is blocked or beyond this board’s travel budget. The posting remains on the slate."],"26798":["Passive point bounty limit reached — this posting now offers standard rewards."],"26805":["The posting is struck — ‹actRefusal›."],"26829":["Bounty taken: ‹c.title›. Pay on return: ‹describeBountyPay(p.pay)›."],"26874":["The board holds no reserve pins — the Vault sells the service.","Every reserve pin is spoken for — release one first."],"26893":["The posting is forfeit — the board keeps its silence."],"26919":["The board takes the failed posting back — no pay, no debt."],"26931":["The work stands unfinished — the ask is printed on the card."]};
  const action=take.id.split('-')[1];
  if(!take.recordedAt.length){
    delete take.archiveOwner;
    take.previousCaption={pin:'Brass tack',release:'Tack removed',paid:'Receipt and field burst',vanished:'Offer disappeared'}[action];
  }
  if(action==='reprice')take.previousCaption=lines[26829][0];
  for(const {line} of take.recordedAt)if(line!==26874&&lines[line][0]!==take.previousCaption)take.relatedCaptions.push(lines[line][0]);
  take.frames.forEach((f,i)=>f.title=['Posting','Approach','Contact','Release','Settled'][i]);
  return annotate(take);
}
// Also exercise the trusted pointer delay and the automatic counter path.
// Opt in with SLATE_GESTURES=1 on the revised build. No files are recorded here.
async function gestures(win){
  if(process.env.SLATE_GESTURES!=='1'||!process.argv.includes('--slate-after'))return;
  const run=(fn,...args)=>win.webContents.executeJavaScript('('+fn.toString()+')(...'+JSON.stringify(args)+')');
  const wait=ms=>new Promise(done=>setTimeout(done,ms));
  const rows=await run(()=>window.slateReview.roster(window.slateReview));
  for(const id of ['slate-take-lift','slate-paid-charge-xp','slate-failed-cull']){
    try{
      await run(stage,rows.find(x=>x.id===id),false);
      await wait(550);
      const take=id==='slate-take-lift';
      if(take){
        const {x,y}=await run(()=>{
          const {anchor,f,check}=window.slateReview.live;
          f.arm();
          const pos=anchor(),btn=document.elementFromPoint(pos.x,pos.y);
          check(btn?.matches(f.selector),'pointer misses '+btn?.className);
          btn.addEventListener('click',e=>window.slateReview.live.trusted=e.isTrusted);
          return pos;
        });
        for(const type of ['mouseMove','mouseDown','mouseUp'])win.webContents.sendInputEvent({type,x,y,button:'left',clickCount:1});
        await wait(420);
      }else await run(()=>{
        const {w,p,f,check}=window.slateReview.live,ui=__game.ui;
        ui.closeBounties();f.arm();
        const pos={...p.pos};p.pos={x:pos.x+700,y:pos.y+400};w.update(1/30);p.pos=pos;
        for(let i=0;i<90&&!w.bountyDwellRequested;i++)w.update(1/30);
        check(w.bountyDwellRequested,'no auto-return');
        ui.showBounties(w.bountyDwellSeatId,w.bountyDwellBoardId);
      });
      await run(take=>{
        const {f,check,motion,selector,trusted}=window.slateReview.live,ui=__game.ui;
        if(take)check(trusted&&!ui.bountiesOpen,'trusted tear missed');
        f.verify(false);
        motion.frame(800);check(document.querySelector(selector),'no gesture animation');
        motion.frame(2000);check(!document.querySelector(selector),'stale gesture animation');
        if(!take){
          ui.closeBounties();ui.showBounties(f.s.id,f.boardId);
          motion.frame(800);check(!document.querySelector(selector),'receipt replayed');
        }
      },take);
      console.log(id,'gesture verified');
    }finally{await run(()=>window.slateReview.live?.stop());}
  }
}
exports.inspectBatches=require('./panel-comparison.cjs').panelComparison('slate',stage,describe,gestures);
if(require.main===module){
  const api=Object.assign({},...Object.keys(modules).map(key=>require('../src/'+key)));api.bootSimEngine();const {seedGlobalRandom}=require('../src/sim/rng');const rows=roster(api);
  if(process.argv.includes('--ids')){console.log(JSON.stringify(rows));process.exit(0);}
  const bad=[];for(const row of rows){const undo=seedGlobalRandom(40582);let f;try{f=prepare(api,row,assert.ok);f.arm();f.ask();f.verify(process.argv.includes('--previous'));}catch(e){bad.push(row.id+' '+e.message);if(bad.length===1)console.log(e.stack.slice(0,500));}finally{f?.restore();undo();}}
  if(bad.length){console.log(bad.slice(0,25));throw Error(bad.length+' broken transactions');}console.log(rows.length+' transactions verified');
}

// Rebuild the archived behavior in memory only. Restore the pre-check
// ordering too, so the changed-terms comparison records the old acceptance.
exports.buildPlugins=mode=>mode.endsWith('-before')?[{
  name:'original-board',enforce:'pre',
  transform(source,id){
    if(!id.split('?')[0].replaceAll('\\','/').endsWith('/src/engine/world.ts'))return;
    let s=source.replaceAll('\r\n','\n');
    const changes=[
      ["this.rememberNews('The promised piece is gone from the world — the board pays in essence.');","this.notice('The promised piece is gone from the world — the board pays in essence.', BOUNTY_BOARD_CFG.accent, 14, 'civic');"],
      ["  acceptBounty(id: string, _seat: Seat = this.localSeat): boolean {\n    // Reconciliation can strike a stale card or change the printed terms.\n    const requested = this.bountyOffers.find(p => p.id === id);\n    const printedPoints = requested?.pay.passivePoints;\n    this.reconcileBounties();\n    const i = this.bountyOffers.findIndex(p => p.id === id);\n    if (i < 0) {\n      if (requested) this.signSlate(requested, _seat, 'vanished');\n      return false;\n    }","  acceptBounty(id: string, _seat: Seat = this.localSeat): boolean {\n    this.reconcileBounties();\n    const i = this.bountyOffers.findIndex(p => p.id === id);\n    if (i < 0) return false;"],
      ["    if ((printedPoints && !p.pay.passivePoints) || (p.pay.passivePoints\n      && this.bountyPassivePointsEarned() + this.bountyPassivePointsInHand() + p.pay.passivePoints > BOUNTY_BOARD_CFG.passives.maxPoints)) {\n      if (p.pay.passivePoints) this.downgradeBountyPassiveOffer(p);","    if (p.pay.passivePoints\n      && this.bountyPassivePointsEarned() + this.bountyPassivePointsInHand() + p.pay.passivePoints > BOUNTY_BOARD_CFG.passives.maxPoints) {\n      this.downgradeBountyPassiveOffer(p);"],
      ["this.signSlate(p, _seat, 'busy', 'One bounty in hand at a time — see the taken work through first.');","this.notice('One bounty in hand at a time — see the taken work through first.', BOUNTY_BOARD_CFG.accent, 14, 'civic');"],
      ["this.signSlate(p, _seat, 'vanished', `The posting is struck — ${reason}.`);","this.notice(`The posting is struck — ${reason}.`, BOUNTY_BOARD_CFG.accent, 14, 'civic');"],
      ["this.signSlate(p, _seat, 'barred', 'The approach is blocked or beyond this board’s travel budget. The posting remains on the slate.');","this.notice('The approach is blocked or beyond this board’s travel budget. The posting remains on the slate.', BOUNTY_BOARD_CFG.accent, 14, 'civic');"],
      ["this.signSlate(p, _seat, 'reprice', 'Passive point bounty limit reached — this posting now offers standard rewards.');","this.notice('Passive point bounty limit reached — this posting now offers standard rewards.', BOUNTY_BOARD_CFG.accent, 14, 'civic');"],
      ["this.signSlate(p, _seat, p.kind === 'summons' ? 'doused' : 'broken', `The posting is struck — ${actRefusal}.`);","this.notice(`The posting is struck — ${actRefusal}.`, BOUNTY_BOARD_CFG.accent, 14, 'civic');"],
      ["this.signSlate(p, _seat, 'take', `Bounty taken: ${c.title}. Pay on return: ${describeBountyPay(p.pay)}.`);","this.notice(`Bounty taken: ${c.title}. Pay on return: ${describeBountyPay(p.pay)}.`, BOUNTY_BOARD_CFG.accent, 16, 'civic');"],
      ["this.signSlate(p, _seat, this.bountyLockCapacity() === 0 ? 'unowned' : 'full', this.bountyLockCapacity() === 0\n        ? 'The board holds no reserve pins — the Vault sells the service.'\n        : 'Every reserve pin is spoken for — release one first.');","this.notice(this.bountyLockCapacity() === 0\n        ? 'The board holds no reserve pins — the Vault sells the service.'\n        : 'Every reserve pin is spoken for — release one first.', BOUNTY_BOARD_CFG.accent, 14, 'civic');"],
      ["this.signSlate(p, _seat, 'forfeit', 'The posting is forfeit — the board keeps its silence.');","this.notice('The posting is forfeit — the board keeps its silence.', BOUNTY_BOARD_CFG.accent, 14, 'civic');"],
      ["      this.charDirty = true;\n      this.bountyReceipt = {","      this.notice('The board takes the failed posting back — no pay, no debt.', BOUNTY_BOARD_CFG.accent, 15, 'civic');\n      this.charDirty = true;\n      this.bountyReceipt = {"],
      ["      this.signSlate(p, seat, 'failed', 'The board takes the failed posting back — no pay, no debt.', this.bountyReceipt);\n      // The fail lane resolves LIKE a turn-in","      // The fail lane resolves LIKE a turn-in"],
      ["this.signSlate(p, seat, 'unfinished', 'The work stands unfinished — the ask is printed on the card.');","this.notice('The work stands unfinished — the ask is printed on the card.', BOUNTY_BOARD_CFG.accent, 14, 'civic');"],
      ["if (p.locked) { delete p.locked; this.charDirty = true; this.signSlate(p, _seat, 'release'); }","if (p.locked) { delete p.locked; this.charDirty = true; }"],
      ["    p.locked = true;\n    this.signSlate(p, _seat, 'pin');\n    this.charDirty = true;","    p.locked = true;\n    this.charDirty = true;"],
      ["    this.signSlate(p, seat, 'paid', undefined, receipt);\n","    // Celebratory world-space burst on successful claim so the turn-in lands\n    // both in the world and in the Payout Showcase.\n    const topItem = receipt.items.find(it => it.rarity === 'unique' || it.rarity === 'legendary');\n    const burstColor = topItem ? topItem.color : grantPassives > 0 ? '#7ee8ff' : BOUNTY_BOARD_CFG.accent;\n    this.flashes.push({\n      fx: worldMoment('bountyPaid'),\n      pos: vec(seat.actor.pos.x, seat.actor.pos.y),\n      radius: 78, color: burstColor, life: 0.65, maxLife: 0.65,\n    });\n"],
    ];
    for(const [now,then] of changes){
      assert.equal(s.split(now).length,2,'slate baseline out of date '+now.slice(0,44));
      s=s.replace(now,()=>then);
    }
    return s;
  }
}]:[];
