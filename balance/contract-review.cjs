// Native bounty field transitions. Stage a held posting at its last step,
// then use the game credit, arrival, settlement and field-watch paths.
// node --require tsx/cjs balance/contract-review.cjs
// node balance/debuff-coverage.cjs --contract-before (then --contract-after)
const batch=require('./combat-popup-batch.cjs');
const rows=[
  ["charge","clear","Last of the pack","A scatter of tracks converges under a closing laurel."],
  ["charge","waves","Assault survived","Three crests break against the standing shield."],
  ["charge","boss","Lair ruler defeated","A thorn crown splits at its central gem."],
  ["charge","spawners","Nests destroyed","A split nest sheds its last hollow eggs."],
  ["charge","beacon","Survey complete","A crystal lights the spire and its rays sweep the sky."],
  ["charge","procession","Caravan escorted","A loaded cart rolls through the finish posts."],
  ["charge","bounty","Quarry board cleared","A fan of wanted sheets closes under a brass tack."],
  ["charge","offering","Altar fed","A red offering drains into the chalice and lights its rim."],
  ["charge","puzzle","Riddle ground cleared","Four stone tiles rotate into a single diamond."],
  ["charge","leyline","Siphon destroyed","Broken shackles drop away from the relit waypoint."],
  ["charge","rifts","Rifts sealed","Silver stitches pull shut a violet split."],
  ["charge","pyres","Pyres kindled","Three cold braziers catch from left to right."],
  ["charge","unearth","Caches uncovered","Earth falls from a rising strongbox as its lid opens."],
  ["charge","lair","Den reclaimed","Teeth drop from the arch of an empty den."],
  ["charge","package","Roaming power resolved","A wandering star folds its long tail around the posting."],
  ["charge","venture","Venture concluded","The pennant unfurls above the cleared ridge."],
  ["gather","amberbole","Amberbole","Honey-colored sap gathers at the cut end of a branch."],
  ["gather","gloomcap","Gloomcap","Speckled mushroom caps lift and release a cloud of spores."],
  ["gather","geode","Geode","The rock splits open to show a violet crystal fan."],
  ["gather","sunstone","Sunstone","A little sun turns inside two sandstone facets."],
  ["gather","frostvein","Frostvein","An ice vein branches through a blue stone as frost grows."],
  ["gather","marrowheap","Marrowheap","Ivory bones slide into a tied bundle."],
  ["gather","cinderbloom","Cinderbloom","A coal opens into curled petals and sheds hot sparks."],
  ["gather","tideglass","Tideglass","A curl of foam leaves a piece of polished sea glass."],
  ["gather","cropstone","Cropstone","Twin ears of grain rise out of the split stone."],
  ["gather","aetherbloom","Aetherbloom","Pale petals drift apart around a suspended star."],
  ["errand","omen","Errand · Omen","An open eye resolves in parted mist."],
  ["errand","lift","Errand · Lift","A pin emerges as the veil rolls off a map."],
  ["cull","cull","Last marked kill","The marks close like a sight around the final claw print."],
  ["survey","survey","New ground charted","A brass divider steps across three linked landmarks."],
  ["trail","trail","Final crossing","Two boot prints follow a winding trail to a flag."],
  ["puzzle","key","Puzzle commission","The key turns and the padlock opens."],
  ["expedition","expedition","Expedition cleared","A folded map opens into a mountain panorama."],
  ["passage","passage","Passage commission","A brass key rises in front of a closed portcullis. Collect at the board to open it."],
  ["summons","summons","Summoned fracture sealed","An invocation circle collapses into a closed fist."],
  ["answer","hunt","Hunt answered","Two antlers grow around a beast print."],
  ["answer","fractures","Fracture answered","Separated shards join around a blue seam."],
  ["answer","worldboss","World boss decree","A colossal horned skull bows as its eyes go dark."],
  ["answer","harborhold","Siege broken","The port gates open and a sea-green flag rises."],
  ["answer","fallen","Harborhold lost","The battlements buckle. A broken red seal remains on the failed posting."],
  ["answer","lostHunt","Hunt departed","The quarry tracks fade into a torn edge."],
  ["answer","lostRift","Fracture departed","The split in the parchment widens and scatters into shards."],
  ["answer","lostBoss","World boss departed","The horned silhouette vanishes in smoke."],
  ["summons","lostSummons","Summons expired","The invocation unravels and the posting disintegrates."],
  ["passage","lostGate","Gate no longer sealed","An empty gate swings wide as the commission tears apart."]
];
const cases=rows.map(([kind,mark,title,detail])=>{
  const lapse=mark.startsWith('lost'),failed=mark==='fallen';
  const state=lapse?'void':failed?'failed':'ready';
  const id='contract-'+mark.replace(/[A-Z]/g,s=>'-'+s.toLowerCase());
  const name=(lapse?'Cancelled':failed?'Failed':kind==='gather'?'Gather':kind==='charge'?'Charge':'Bounty')+' · '+title;
  const note=detail+(lapse?' The posting is gone. No return is needed.':failed?' Take it back to the board without payment.':' Return to the issuing board to collect.');
  return {kind,mark,id,state,name,note,line:lapse?26741:26106};
});

function prepare(row,api,check){
  const {kind,mark,state,before}=row,seed=64813,hit=12,end=144;
  const w=api.makeSimWorld('warrior',seed),p=w.player;
  w.loadZone('crossroads');p.invulnerable=true;w.actors=[p];
  w.classClaimNextAt=w.omenNextAt=1e7;w.objectiveDone=true;
  const z=w.zone,center=api.clearing(w,p,100,[],300);
  check(center,'no clearing');p.pos={...center};
  const a=w.createMonster(mark==='boss'?'tomb_regent':'goblin_skirmisher',8,'enemy');
  a.pos={x:center.x+52,y:center.y-8};a.tier=p.tier;a.facing=Math.PI;
  a.aiTargetId=p.id;a.aggroed=true;w.actors.push(a);
  const b={kind,boardId:'lastlight',zoneId:z.id,id:'bounty_review_'+mark,acceptAt:0,beat:0,pay:{xp:75}};
  if(kind==='cull'){b.cull={count:3,claimed:2};a.tag='bounty_mark';}
  if(kind==='gather')b.gather={count:3,claimed:2};
  if(kind==='survey')b.survey={count:2,zones:['wilds'],minLevel:1};
  if(kind==='trail')b.trail={path:['lastlight',z.id],crossed:0,peak:3};
  if(kind==='errand'){b.face=mark;w.visited.delete(z.id);}
  if(kind==='expedition'){
    const map=api.authoredMapDefs().find(m=>m.bounty);
    check(map,'missing expedition map');b.expedition={map:map.id,anchor:'lastlight',level:5,seed};
  }
  if(kind==='passage')z.complex={...z.complex,bountyPassage:{to:'lastlight',opened:false}};
  if(kind==='puzzle')z.objective={kind:'puzzle'};
  const source=({lostHunt:'hunt',lostBoss:'worldboss',lostRift:'fractures',lostSummons:'fractures',
    summons:'fractures',fallen:'harborhold'})[mark]??mark;
  if(kind==='answer'||kind==='summons'){
    const ledger=({fractures:'fractures_sealed',hunt:'hunt_beasts_slain',worldboss:'worldboss_slain_primeval_wyrm'})[source];
    if(source==='harborhold'){
      const zone=Object.values(w.zoneMap).find(x=>x.id!==z.id&&x.id!=='lastlight'&&!x.boundless);
      b.zoneId=zone.id;zone.harborhold=api.mintHoldState(Object.values(api.HOLD_CLASSES)[0]);
      zone.harborhold.state='besieged';zone.veiled=false;
    }
    b.answer={source,key:source==='harborhold'?'hold:'+b.zoneId:source+':review',name:({hunt:'the Gorehorn Behemoth',fractures:'the fracture',worldboss:'Thessara, the Rimeheart'})[source]??row.name,ask:'Field watch',ledger,base:w.ledger[ledger]??0};
  }
  const aq={questId:b.id,zoneId:b.zoneId,fieldDone:false};
  const ready='Bounty complete. Return to the board.';
  const lostReason=kind==='passage'?'the passage is no longer sealed':kind==='summons'?'the summoned ask is gone — the world moved on':b.answer?.name+' is gone — the world moved on';
  const caption=state==='ready'?ready:state==='failed'?'The ask has failed — return to the bounty board to hand the posting back.':'The bounty is annulled — '+lostReason+'. The hand is free.';
  const fx='world:contract_'+mark;
  const inkEvents=[],news=[],notice=w.notice.bind(w),remember=w.rememberNews.bind(w);
  w.notice=(msg,...args)=>{inkEvents.push(msg);return notice(msg,...args);};
  w.rememberNews=msg=>{news.push(msg);return remember(msg);};
  w.flashes=[];w.texts=[];w.notices=[];
  const gather=api.HARVEST_NODES.find(x=>x.id===mark);
  if(gather){
    const pos={x:p.pos.x-25,y:p.pos.y-10};
    const doodad={kind:gather.kind,pos,radius:13,rot:.2,tier:p.tier};
    w.doodads.push(doodad);w.markDoodadsChanged();
    w.harvestNodes.push({def:gather,doodad,pos,spent:false});
  }
  const focus=()=>({x:p.pos.x-4,y:p.pos.y+12});
  function finish(){
    w.bountyHands.push(b);w.activeQuests.push(aq);
    check(w.handState(b)==='afield','already resolved');
    if(kind==='cull')w.kill(a,false,p);
    else if(gather){
      w.harvestArm(w.localSeat,w.harvestNodes.length-1);
      const session=w.harvestSessions.at(-1);
      for(const slot of session.seq){
        const edge=[];edge[slot]=true;w.harvestFeed(w.localSeat,{edge});
      }
    }else if(['survey','trail','errand'].includes(kind)){
      w.visited.add(z.id);w.noteBountyArrivals(z,true,'lastlight');
    }else if(state==='void'||b.answer){
      // The census and ledgers are shared-world input. The field watch
      // must distinguish a vanished target from a win and a fallen hold.
      if(mark==='lostGate')z.complex.bountyPassage.opened=true;
      if(state!=='void'){
        if(source==='harborhold')w.zoneMap[b.zoneId].harborhold.state=state==='failed'?'fallen':'open';
        else w.ledger[b.answer.ledger]=b.answer.base+1;
      }
      w.watchBountyHands(2,false);
    }else{
      // Exercise the objective payout boundary on an already resolved
      // field. The separate objective-specific finishes have their own clips.
      w.objectiveDone=false;
      if(kind==='charge')z.objective={kind:mark,id:a.defId};
      if(['boss','clear','bounty','leyline'].includes(mark)){
        if(mark==='bounty')a.tag='bounty_mark';
        if(mark==='leyline')a.tag='ley_siphon';
        w.kill(a,false,p);w.updateObjective(1/60);
      }else w.completeObjective(row.name);
    }
  }
  function tick(i){
    if(i===hit)finish();
    if(!a.dead&&i>hit)api.updateAI(a,w,1/60);
    w.update(1/60);
    return w.flashes.find(m=>m.fx===fx);
  }
  function verify(sign){
    check((state==='void'?!w.bountyHands.includes(b)&&!w.activeQuests.includes(aq):
      w.handState(b)===state&&aq.fieldDone&&w.bountyHands.includes(b)),'wrong standing '+w.handState(b));
    if(!before && state==='ready' && ['charge','puzzle','passage','expedition'].includes(kind)){
      const bonus=40+w.zone.level*30;
      check(w.texts.some(t=>t.kind==='xp'&&t.text==='+'+bonus+' xp'),'missing standalone XP');
      check(!w.texts.some(t=>t.text.includes(' +'+bonus+' xp')),'duplicate objective caption');
    }
    check(news.includes(caption),'missing journal line '+news.join('/'));
    check(inkEvents.includes(caption)===before,'wrong notice');
    check(before?!sign:sign?.arrivalActorId===p.id,'wrong cue '+w.flashes.map(f=>f.fx));
    if(!before)check(state==='void'?sign.chartBearing===undefined:Number.isFinite(sign.chartBearing),'wrong bearing');
  }
  return {w,a,p,b,aq,seed,hit,end,caption,fx,news,issued:inkEvents,focus,tick,verify,span:254};
}

exports.entry=require('./ascent-review.cjs').entry+`
import { HARVEST_NODES as contractNodes } from './data/harvest';
import { mintHoldState as contractHold, HOLD_CLASSES as contractHolds } from './data/harborholds';
import { authoredMapDefs as contractMaps } from './engine/authoredMaps';
window.contractCourse={HARVEST_NODES:contractNodes,mintHoldState:contractHold,HOLD_CLASSES:contractHolds,authoredMapDefs:contractMaps,prepare:${prepare.toString()}};`;

const originalDelivery=[
  ["    // Only strip the mixed objective caption when banking THIS clear\n    // makes an active posting ready. Unrelated marks and harvests can\n    // share the same map. Keep the XP, its jitter and its own UI toggle.\n    const pending = !visualResolution && isQuestZone ? this.bountyHands.filter(p =>\n      p.zoneId === this.zone.id && this.activeQuests.some(q => q.questId === p.id && !q.fieldDone)\n      && this.handState(p) === 'afield') : undefined;\n    this.completedObjectives.add(this.zone.id);\n    const xpOnly = visualResolution || pending?.some(p => this.handState(p) === 'ready');\n    const bonus = 40 + this.zone.level * 30;","    this.completedObjectives.add(this.zone.id);\n    const bonus = 40 + this.zone.level * 30;"],
  ["      xpOnly ? `+${bonus} xp` : `${label} +${bonus} xp`, '#ffd700', 18, xpOnly ? 'xp' : undefined);","      visualResolution ? `+${bonus} xp` : `${label} +${bonus} xp`, '#ffd700', 18, visualResolution ? 'xp' : undefined);"],
  [
    "    this.presentContract(p, standing, standing === 'ready'\n      ? (this.questDefOf(p.id)?.turnIn?.prompt ?? 'The ask is met — return to the bounty board to claim the pay.')\n      : 'The ask has failed — return to the bounty board to hand the posting back.', resource);",
    "    this.notice(standing === 'ready'\n      ? (this.questDefOf(p.id)?.turnIn?.prompt ?? 'The ask is met — return to the bounty board to claim the pay.')\n      : 'The ask has failed — return to the bounty board to hand the posting back.',\n    BOUNTY_BOARD_CFG.accent, 16, 'civic');"
  ],
  [
    "      this.presentContract(p,'void',`The bounty is annulled — ${reason}. The hand is free.`);",
    "      this.notice(`The bounty is annulled — ${reason}. The hand is free.`, BOUNTY_BOARD_CFG.accent, 15, 'civic');"
  ]
];
exports.buildPlugins=mode=>mode.endsWith('-before')?[{
  name:'original-bounty-notice',enforce:'pre',
  transform(src,id){
    if(!id.replaceAll('\\','/').endsWith('/src/engine/world.ts'))return;
    src=src.replaceAll('\r\n','\n');
    for(const [current,prior] of originalDelivery){
      if(src.split(current).length!==2)throw Error('Bounty notice baseline changed');
      src=src.replace(current,()=>prior);
    }
    return src;
  }
}]:[];

function encounter(row){
  const {id,name,before,line,note,state}=row;
  const {camera,originalCaption}=window.pairedCombat;
  const {ground}=window.ascentCourse,{asyncUpload,bakeBudgetMs}=ground;
  const r=__game.renderer,s=__game.settings(),ctx=document.getElementById('game').getContext('2d'),fill=ctx.fillText;
  const saved=[r.directorFocus,r.directorCinematic,r.worldOnly,r.baseZoom,s.noticeChannels,s.floatKinds];
  const undo=window.familyReview.seedGlobalRandom(64813);
  const check=(ok,msg)=>{if(!ok)throw Error(id+' '+msg);};
  try{
    ground.asyncUpload=false;ground.bakeBudgetMs=5000;
    const f=window.contractCourse.prepare(row,{...window.familyReview,...window.contractCourse,updateAI:window.popupBatch.updateAI,clearing:window.pairedCombat.clearing},check);
    const {w,a,p,hit,tick,end,verify,span,fx,focus,issued,caption}=f;
    const ink=new Set();
    ctx.fillText=function(txt,...a){ink.add(txt);return fill.call(this,txt,...a);};
    s.floatKinds=Object.fromEntries(window.popupBatch.floatKinds().map(k=>[k.id,before]));
    s.noticeChannels=Object.fromEntries(['civic','world','events','war'].map(k=>[k,before]));
    r.directorCinematic=false;r.worldOnly=true;r.setBaseZoom(Math.min(2,1100/span));
    const cam=camera(w,r,before,480,300,true),tiles=[],frames=[];
    const draw=i=>{
      const restore=window.familyReview.seedGlobalRandom(9737+i);
      try{return cam.render(focus(),span);}finally{restore();}
    };
    let original,seen=0;
    const samples=[hit-6,hit+18,hit+48,hit+90,end-3];
    const trajectory=[];
    for(let i=0;i<=end;i++){
      tick(i);
      if(!i)for(let j=0;j<7;j++)draw(-j);
      const sign=w.flashes.find(m=>m.fx===fx);
      if(i===hit){
        verify(sign);
        if(sign){
          const restore=window.familyReview.seedGlobalRandom(7153+i);
          let wire;
          try{wire=window.odysseyCourse.campaignPacket(w,1).flashes.find(m=>m.fx===fx);}finally{restore();}
          check(wire&&wire.arrivalActorId===p.id&&wire.chartBearing===sign.chartBearing,'signal missing from snapshot');
        }
      }
      if(i%3)continue;
      trajectory.push([a.pos.x,a.pos.y,a.life,p.pos.x,p.pos.y]);
      ink.clear();const tile=draw(i);
      if(before&&i>=hit){
        const restore=window.familyReview.seedGlobalRandom(1311+i);
        try{originalCaption(r,s,w,tile,focus(),span,true,caption,ink);}finally{restore();}
        if(!original&&ink.has(caption))original=cam.still('Original popup',caption,tile);
      }
      if(!before&&i>=hit){
        check(!issued.includes(caption)&&!ink.has(caption),'old text survived');
        check(!w.eyecatch||!ink.has(w.eyecatch.title),'overlapping Ultimate title');
        if(sign&&i%6===0){
          const all=w.flashes;let control;
          try{w.flashes=all.filter(m=>m!==sign);control=draw(i);}finally{w.flashes=all;}
          const bytes=c=>c.getContext('2d').getImageData(0,0,480,300).data,a=bytes(tile),b=bytes(control);
          let pixels=0;
          for(let j=0;j<a.length;j+=4)if(Math.max(Math.abs(a[j]-b[j]),Math.abs(a[j+1]-b[j+1]),Math.abs(a[j+2]-b[j+2]))>20)pixels++;
          if(pixels>160)seen++;
        }
      }
      const k=samples.indexOf(i);
      if(k>=0)frames.push(cam.still(['Afield','Unfold','Deed',state==='void'?'Released':state==='failed'?'Broken seal':'Return','Aftermath'][k],note,tile));
      tiles.push({tile});
    }
    check(frames.length===5&&(before?original:seen>=8&&!w.flashes.some(m=>m.fx===fx)),'visibility '+seen);
    const motion=cam.pack(tiles,[{label:name,seconds:hit/60}]);
    const pairing={seed:f.seed,zone:w.zone.id,trajectory,span,caption};
    if(before)return{id,paired:true,pairing,motion,original};
    const sites=[{file:'src/engine/world.ts',line}];
    return{id,paired:true,pairing,motion,name,note,previousCaption:caption,defaultFrame:2,
      frames,archiveSites:sites,recordedAt:sites,archiveOwner:id,relatedCaptions:state==='ready'?['The ask is met — return to the bounty board to claim the pay.']:[]};
  }finally{Object.assign(ground,{asyncUpload,bakeBudgetMs});ctx.fillText=fill;[r.directorFocus,r.directorCinematic,r.worldOnly,r.baseZoom,s.noticeChannels,s.floatKinds]=saved;undo();}
}
exports.inspectBatches=(win,dir,refresh)=>{
  const ids=process.env.POPUP_REVIEW_CASE?.split(',');
  return batch.captureEncounters(win,dir,refresh,process.argv.includes('--contract-before'),
    cases.filter(c=>!ids||ids.includes(c.id)),encounter);
};

if(require.main===module){
  const assert=require('node:assert/strict');
  const {makeSimWorld,bootSimEngine}=require('../src/sim/arena');
  const {seedGlobalRandom}=require('../src/sim/rng');
  const {HARVEST_NODES}=require('../src/data/harvest');
  const {mintHoldState,HOLD_CLASSES}=require('../src/data/harborholds');
  const {authoredMapDefs}=require('../src/engine/authoredMaps');
  const {updateAI}=require('../src/engine/ai');
  bootSimEngine();
  const clearing=Function('window',require('./paired-combat-camera.cjs').entry+';return window.pairedCombat.clearing;')({});
  const api={makeSimWorld,mintHoldState,HOLD_CLASSES,authoredMapDefs,HARVEST_NODES,updateAI,clearing};
  const filter=process.env.POPUP_REVIEW_CASE?.split(',');
  let ok=0,failed=0;
  if(!filter){
    const {BOUNTY_KINDS,BOUNTY_SOURCES}=require('../src/data/bountyboard');
    const {OBJECTIVE_READS}=require('../src/data/zones');
    const {CONTRACT_MOMENTS,contractMark}=require('../src/data/contractArt');
    const {paintContract}=require('../src/render/vis/contractArt');
    const marks=kind=>new Set(cases.filter(c=>c.kind===kind&&c.state==='ready').map(c=>c.mark));
    assert.deepEqual(new Set(Object.keys(BOUNTY_KINDS)),new Set(cases.map(c=>c.kind)));
    assert.deepEqual(new Set(Object.keys(BOUNTY_SOURCES)),marks('answer'));
    assert.deepEqual(new Set(HARVEST_NODES.map(n=>n.id)),marks('gather'));
    assert.deepEqual(new Set(Object.keys(OBJECTIVE_READS).filter(k=>!['safe','none','escape'].includes(k))),marks('charge'));
    assert.equal(new Set(cases.map(c=>c.mark)).size,cases.length);
    for(const {state,mark} of cases)assert.equal(CONTRACT_MOMENTS['contract_'+mark].outcome,state);
    assert.equal(contractMark({kind:'unknown'},'ready'),'sealed');
    assert.equal(contractMark({kind:'unknown'},'void'),'lost');
    assert.equal(contractMark({kind:'gather'},'ready',undefined,'constructor'),'gather');
    // Two deeds may close on one tick. Regression must clear only the
    // affected scroll, then crossing the same threshold may announce again.
    const undo=seedGlobalRandom(64813);
    try{
      const row=cases.find(r=>r.kind==='cull');
      const f=prepare({...row,before:false},api,assert.ok);
      for(let i=0;i<=f.hit;i++)f.tick(i);
      const {w,b,aq}=f;
      const second={...b,id:b.id+'-two',kind:'errand',face:'omen'};
      w.bountyHands.push(second);
      w.activeQuests.push({...aq,questId:second.id,fieldDone:false});
      w.visited.add(second.zoneId);
      w.noteBountyReady(second);
      const marks=w.flashes.filter(m=>m.fx?.startsWith('world:contract_'));
      assert.equal(marks.length,2);
      assert.notEqual(marks[0].facing,marks[1].facing);
      b.cull.claimed--;w.noteBountyReady(b);
      assert.equal(aq.fieldDone,false);
      assert.ok(marks[0].life<=.14&&marks[1].life>1);
      b.cull.claimed++;w.noteBountyReady(b);w.noteBountyReady(b);
      assert.equal(f.news.filter(x=>x===f.caption).length,3);
      assert.equal(f.issued.filter(x=>x===f.caption).length,0);

      // A posting on the same ground is not proof of a related objective.
      const other=prepare({...row,before:false},api,assert.ok);
      const map=other.w;
      map.bountyHands.push(other.b);map.activeQuests.push(other.aq);
      map.objectiveDone=false;
      map.zone.objective={kind:'clear'};
      map.completeObjective('Independent objective');
      assert.ok(map.texts.some(t=>t.text==='Independent objective +'+(40+map.zone.level*30)+' xp'));
      assert.equal(other.aq.fieldDone,false);
      assert.ok(!map.flashes.some(m=>m.fx===other.fx));
    }finally{undo();}
    let depth=0;
    const ink=new Proxy({save(){depth++},restore(){assert.ok(depth>0);depth--},
      createRadialGradient(){return {addColorStop(){}}},ellipse(x,y,rx,ry){assert.ok(rx>=0&&ry>=0);}},{
      get(o,k){return k in o?o[k]:(...v)=>{for(const n of v)if(typeof n==='number')assert.ok(Number.isFinite(n));}}
    });
    for(const art of Object.values(CONTRACT_MOMENTS)){
      for(let i=0;i<=40;i++){
        paintContract(ink,{pos:{x:0,y:1},radius:13,color:'#f1de98',chartBearing:i%2?undefined:-1.1},i/40,art);
        assert.equal(depth,0,art.mark);
      }
    }
    console.log('PASS roster, resources, charges, verdicts and canvas transforms');
  }
  const before=false;
  for(const row of cases){
    if(filter&&!filter.includes(row.id))continue;
    const undo=seedGlobalRandom(64813);
    try{
      const check=(cond,msg)=>assert.ok(cond,row.id+' '+msg);
      const f=prepare({...row,before},api,check);
      let prev,seen=0;
      for(let i=0;i<=f.end;i++){
        const m=f.tick(i);
        if(i===f.hit)f.verify(m);
        if(m&&!prev)seen++;
        prev=m;
      }
      check(seen===Number(!before)&&!prev,'lifetime');
      check(f.news.filter(x=>x===f.caption).length===1,'replayed or lost');
      ok++;
    }catch(e){console.error('FAIL',row.id,e.message,e.stack.split('\n')[1]);failed++;}
    finally{undo();}
  }
  console.log({ok,failed});assert.ok(ok&&!failed);
}
