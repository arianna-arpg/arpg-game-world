const batch=require('./combat-popup-batch.cjs');
const previous=require('./road-approach-review.cjs');
exports.buildPlugins=previous.buildPlugins;
exports.entry=previous.entry+`
import {BRIGANDS as reviewBrigands} from './packages/defs/brigands';
window.roadRaidField=seed=>reviewBrigands.world.overlay({seed,dimension:'surface',biomeSeed:1,gate:()=>({active:false,share:1,pressure:1,ignitionMul:0,severityMul:1,concurrencyMul:1})});`;
const kits={column:'pennon',party:'grapnel',outlaws:'kerchief'};
const modes=['arrival','bearing','robbery','scattered','departure','intercept','threshold'];
const cases=Object.entries(kits).flatMap(([variant,kit])=>modes.map(mode=>({id:'highway-'+variant+'-'+mode,variant,kit,mode})));
function encounter({id,variant,kit,mode,before}){
  const check=(condition,why)=>{if(!condition)throw Error(id+' '+why);};
  const {makeSimWorld,seedGlobalRandom,makeSkillInstance,SKILLS}=window.familyReview;
  const {camera,arenaStage,originalCaption}=window.pairedCombat;
  const restore=seedGlobalRandom(85172),r=__game.renderer,c=document.getElementById('game').getContext('2d'),fill=c.fillText,settings=__game.settings();
  const saved=[settings.floatKinds,settings.noticeChannels,settings.rewardLabelAvoidance];
  try{
    const w=makeSimWorld('warrior',3991),p=w.player;p.invulnerable=true;w.clientActionHook=()=>{};
    check(w.devMintTileset('meadow',0,16,{seed:773311}),'no review ground');w.update(1/60);
    const z=w.zone,view=w.devOverlayView(),stage=arenaStage(w),at=(x,y)=>w.findFreeSpot(w.clampPos({x:stage.x+x,y:stage.y+y},22),18);
    let field,info,definition;
    for(let seed=21;seed<180;seed++){
      field=window.roadRaidField(seed);field.update(.001,view);
      definition=field.surge().variants.find(v=>v.id===variant);
      check(field.devIgnite(view,z.id),'map could not field the raid');info=field.brigandOn(z.id);
      if(info?.variant===definition.name)break;
    }
    check(info?.variant===definition.name,'variant roll');const cfg=field.surge(),entry=at(0,0);
    let far=[at(-470,90),at(440,50),at(-30,-480),at(0,530)].sort((a,b)=>Math.hypot(b.x-entry.x,b.y-entry.y)-Math.hypot(a.x-entry.x,a.y-entry.y))[0];
    const near=at(-72,20),distance=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
    if(mode==='departure'){
      const exit=w.nearestExitPos(entry)??far, bearing=Math.atan2(exit.y-entry.y,exit.x-entry.x);
      const options=[1,-1,1.25,-1.25].map(k=>at(389*Math.cos(bearing+k*Math.PI/2),389*Math.sin(bearing+k*Math.PI/2)));
      const clear=options.find(q=>distance(q,entry)>360&&w.lineOfSight(entry,q,p.tier,p.tier));
      if(clear)far=clear;
    }
    check(distance(far,entry)>350,'no standoff');
    const pack=()=>w.actors.filter(a=>!a.dead&&a.tag==='brigand');
    // Both versions use the same entry clearing and real raid field, formation rolls and exit navigation.
    w.bandFlow=()=>({entry:{...entry},dest:{...far}});p.pos={...far};
    function arrive(){w.sim.brigandField=field;w.updateBrigandRaid(1/60);check(!field.brigandOn(z.id)&&pack().length===info.packSize,'native arrival');}
    const arrival=mode==='arrival'||mode==='bearing',depart=mode==='departure',intercept=mode==='intercept',tie=mode==='threshold';
    const close=!arrival&&!depart,beat=arrival?'arrive':depart?'leave':'close';
    const key=v=>'world:highway_'+kit+'_'+v;
    if(!arrival){
      arrive();const members=pack();
      for(const [i,m] of members.entries()){
        const a=2*Math.PI*i/members.length;m.pos=at(Math.cos(a)*38,Math.sin(a)*24);
        m.aiFleeGoal=at(Math.cos(a)*120,Math.sin(a)*72);
      }
      if(mode==='scattered'){
        const old=members.find(a=>a.squadLeader),hit=makeSkillInstance(SKILLS.cleave,1);
        for(let j=0;j<12&&!old.dead;j++)w.resolveHit(p,hit,old,1,0,{physical:old.maxLife()*200},true);
        check(old.dead,'leader did not fall');for(const a of pack())a.aiAwakened=false;
      }
    }
    const label={arrival:'At the road',bearing:'Beyond the player’s view',robbery:'The band closes in',scattered:'The surviving brigands turn',departure:'The band moves on',intercept:'A departing band is intercepted',threshold:'Spotted as the prowl expires'}[mode];
    const capArrival='Brigands fall upon '+z.name+' — a '+info.variant+' from the '+w.compassFrom(entry)+'!';
    const capLeave='The brigands drift on, seeking easier marks…',capClose='The brigands close in!',caption=arrival?capArrival:depart||tie?capLeave:capClose;
    const notes={pennon:{arrive:'The standard-bearer raises a weathered forked guidon from a leather sling.',close:'The pennon dips forward; the two tails pull straight as the column turns.',leave:'The bearer furls the split cloth and slings the standard for the road.'},grapnel:{arrive:'A coil of hemp and a three-tined grapnel settle against the raider’s pack.',close:'The hook clears its wrap. A length of rope feeds out, ready in the raider’s hand.',leave:'The raider winds in the slack and stows the hook beneath its leather keeper.'},kerchief:{arrive:'A road-worn scarf loosens beneath the outlaw’s chin, exposing its stitched edge.',close:'The outlaw draws the kerchief across the face and its loose tails snap back.',leave:'The face covering drops from the cheek and its ends hang loose for travel.'}};
    const note=mode==='bearing'?'The shape of the approaching bootprints identifies the band. They arrive from its actual bearing.':
      intercept?notes[kit].leave+' When the band spots the player, its departure gives way to the robbery.':notes[kit][beat];
    settings.floatKinds=Object.fromEntries(window.popupBatch.floatKinds().map(k=>[k.id,before]));
    settings.noticeChannels=Object.fromEntries(['events','world','war','civic'].map(k=>[k,before]));settings.rewardLabelAvoidance=true;
    w.texts=[];w.notices=[];w.flashes=[];const ink=new Set(),spoken=[],say=w.text.bind(w),notice=w.notice.bind(w);
    w.text=(...a)=>{spoken.push(a[1]);return say(...a);};w.notice=(...a)=>{spoken.push(a[0]);return notice(...a);};
    c.fillText=function(word,...args){ink.add(word);return fill.call(this,word,...args);};
    const birth=intercept?48:24,markers=intercept?[{label:'The band starts to leave',seconds:.2},{label,seconds:birth/60}]:[{label,seconds:birth/60}],cam=camera(w,r,before,480,300,false),tiles=[],frames=[];
    const bearingMark={x:far.x+12*(entry.x-far.x)/distance(far,entry),y:far.y+12*(entry.y-far.y)/distance(far,entry)};
    const floor=mode==='bearing'?bearingMark:entry, pan={...floor};let anchor,original,contact,observed=false;
    function nativeStep(){
      for(const a of w.actors)if(a!==p&&!a.dead)window.popupBatch.updateAI(a,w,1/60);
      w.update(1/60);
    }
    for(let tick=0;tick<=210;tick++){
      const seed=seedGlobalRandom(70903+tick);
      try{
        if(intercept&&tick===12){
          w.brigandLingerLeft=.001;w.updateBrigands(cfg,1/60);
          check(w.brigandsDrifting,'no departure to interrupt');anchor=pack().find(a=>a.squadLeader);
          if(!before)check(w.flashes.some(f=>f.fx===key('leave')),'departure not visible before interception');
        }
        if(tick===birth){
          if(arrival){arrive();anchor=pack().find(a=>a.squadLeader);}
          else{
            if(intercept){
              const leading=pack().find(a=>a.squadLeader)??pack()[0];check(leading&&!leading.aiAwakened,'the road must still be clear before interception');
              contact=w.findFreeSpot(w.clampPos({x:leading.pos.x-66,y:leading.pos.y+19},20),p.radius);p.pos={...contact};
            }else if(close)p.pos={...near};
            if(depart||tie)w.brigandLingerLeft=.001;
            const lead=pack().find(a=>a.squadLeader);anchor=depart?lead:pack().slice().reverse().find(a=>!a.aiAwakened&&distance(a.pos,p.pos)<=cfg.aggroRadius);
            check(anchor,'no actual encounter witness');w.updateBrigands(cfg,1/60);
          }
          if(close)check(pack().some(a=>a.aiAwakened),'no robbery');
          if(!before&&(tie||intercept))check(!w.brigandsDrifting,'band was still leaving on the robbery tick');
          if(depart)check(w.brigandsDrifting&&pack().every(a=>!a.aiAwakened),'no quiet departure');
          if(!before){
            const body=w.flashes.find(f=>f.fx===key(beat)),who=body&&w.actorById(body.arrivalActorId);
            check(who&&!who.dead&&who.tag==='brigand'&&who.id===anchor.id,'wrong bearer or recording focus');
            check(!close||who.aiAwakened,'calm actor advertised hostility');
            const snap=window.roadReview.roadSnapshot(w,1);
            check(snap.flashes.some(f=>f.fx===body.fx&&f.arrivalActorId===who.id&&f.color===info.color),'missing co-op attachment');
            if(arrival||depart){
              const guide=w.flashes.find(f=>f.fx===key(arrival?'approach':'away'));
              check(guide&&Math.cos(guide.facing-Math.atan2(who.pos.y-p.pos.y,who.pos.x-p.pos.x))>.985,'wrong remote bearing');
            }
            if(close){const rush=w.flashes.find(f=>f.fx===key('rush'));
              check(rush&&Math.cos(rush.facing-Math.atan2(who.pos.y-p.pos.y,who.pos.x-p.pos.x))>.985,'wrong robbery bearing');}
            if(intercept)check(w.flashes.filter(f=>f.fx===key('leave')||f.fx===key('away')).every(f=>f.life<=f.maxLife*.14),'departure persists through interception');
            if(tie)check(!w.flashes.some(f=>f.fx===key('leave'))&&!w.newsLog.some(e=>e.text===capLeave),'false departure');
            check(w.newsLog.some(e=>e.text===(arrival?info.variant+' sighted to the '+w.compassFrom(entry)+' in '+z.name+'.':depart?capLeave:capClose)),'missing event history');observed=true;
          }
        }
        nativeStep();
      }finally{seed();}
      if(tick%3)continue;
      const x=Math.max(0,Math.min(1,(tick-birth)/28)),ease=x*x*(3-2*x);
      const tracked=mode==='bearing'?bearingMark:anchor?.pos??floor;
      pan.x+=(tracked.x-pan.x)*.5;pan.y+=(tracked.y-pan.y)*.5;
      const center=intercept||depart?{x:pan.x,y:pan.y-3}:{x:floor.x+(tracked.x-floor.x)*ease,y:floor.y+(tracked.y-floor.y)*ease-3},span=mode==='bearing'?180:arrival?205:178;
      r.worldOnly=false;r.directorCinematic=false;r.setBaseZoom(2);ink.clear();
      const renderSeed=seedGlobalRandom(7055+tick);let tile;try{tile=cam.render(center,span);}finally{renderSeed();}
      if(before&&intercept&&tick<birth&&spoken.includes(capLeave))originalCaption(r,settings,w,tile,center,span,true,capLeave,ink);
      if(before&&mode==='bearing'&&tick===birth+30&&spoken.includes(caption)) original=cam.still('Original view from the player', 'The band announces itself beyond the player’s view.',tile);
      if(before&&mode!=='bearing'&&spoken.includes(caption)){
        originalCaption(r,settings,w,tile,center,span,depart||tie,caption,ink);
        if(!original&&ink.has(caption))original=cam.still('Original combat announcement',caption,tile);
      }
      if(!before)check(![capArrival,capLeave,capClose].some(s=>ink.has(s))&&!w.texts.some(x=>!x.kind&&ink.has(x.text)),'combat text painted: '+w.texts.filter(s=>!s.kind&&ink.has(s.text)).map(s=>s.text));
      tiles.push({tile});if([0,45,81,126,204].includes(tick))frames.push(cam.still(({0:'Approach',45:'First movement',81:'Gesture',126:'Settling',204:'Aftermath'})[tick],note,tile));
    }
    check(before?original:observed&&!spoken.some(s=>[capClose,capLeave,capArrival].includes(s))&&!w.flashes.some(f=>f.fx===key(beat)),'comparison or expiry: '+spoken);
    const motion=cam.pack(tiles,markers),pairing={zone:z.id,variant,mode,birth,entry,near,far,packSize:info.packSize,...(mode==='bearing'?{bearingMark,span:180}:intercept?{contact,follow:'bearer'}:depart?{follow:'bearer'}:{})};
    if(before)return {id,paired:true,pairing,motion,original};
    const sites=((tie||intercept)?[23273,23286]:[arrival?23240:depart?23273:23286]).map(line=>({file:'src/engine/world.ts',line}));
    return {id,paired:true,pairing,motion,frames,defaultFrame:2,name:'Brigands · '+definition.name+' · '+label,note,previousCaption:caption,recordedAt:sites,archiveSites:sites,archiveOwner:id};
  }finally{c.fillText=fill;[settings.floatKinds,settings.noticeChannels,settings.rewardLabelAvoidance]=saved;restore();}
}
exports.inspectBatches=(win,base,refresh)=>{
  const ids=process.env.POPUP_REVIEW_CASE?.split(',');
  return batch.captureEncounters(win,base,refresh,process.argv.includes('--highway-before'),cases.filter(c=>!ids||ids.includes(c.id)),encounter);
};
