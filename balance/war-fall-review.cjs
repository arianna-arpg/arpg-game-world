// Both reels run the War Below zone runtime and credit a native killing hit.
const batch=require('./combat-popup-batch.cjs'),entrances=require('./faction-entrance-review.cjs');
exports.entry=entrances.entry;
exports.buildPlugins=require('./reinforcement-review.cjs').buildPlugins;
const houses=[
 [
  "surtash",
  "pyre",
  "Coals slide from a tipped marching brazier. Its last flame gutters along the ground.",
  "The furnace crown buckles outward. Fire sinks down the exposed flues until one ember remains."
 ],
 [
  "vormaul",
  "chain",
  "The chain stretched across the front parts at its middle. Both lengths recoil and sag.",
  "A heavy iron yoke splits across its sockets; the suspended chains slip loose."
 ],
 [
  "morgrath",
  "carrion",
  "The carrion hook slips from its pole. Dark pinions wheel away from the abandoned hook.",
  "The ribs of the Middenthrone splay into the dirt as scavengers scatter."
 ],
 [
  "vethriss",
  "door",
  "A brass field key shears at the bit and drops out of its turning ward.",
  "Three nested doors swing shut in succession, briefly leaving a violet seam in the innermost sill."
 ],
 [
  "ozrimoth",
  "edict",
  "The field writ splits at the wax seal. Its halves curl away from one another.",
  "The Last Sermon folds shut on its lectern. The stamp falls loose as the stand sinks."
 ],
 [
  "nyxara",
  "hush",
  "The bronze clapper drops out of a split field chime. Each remaining vibration is shorter.",
  "The Hushed Court’s veil parts from the middle. Its weighted hems pool on opposite sides."
 ],
 [
  "bhorog",
  "siege",
  "The wheel loses its chock and rolls out of the siege line. The axle settles into the ground.",
  "Counterweights fall through the broken trestle. The throwing arm swings down and comes to rest."
 ],
 [
  "molochai",
  "tithe",
  "The tally rod snaps. Brass counters run off the open end one by one.",
  "One pan loses its hoard. The balance tips, spills its coins, and rocks to a stop."
 ]
];
const cases=houses.flatMap(([lord,house,front,throne])=>['marshal','lord'].map(rank=>({
  id:'warfall-'+lord+'-'+rank,lord,house,rank,note:rank==='marshal'?front:throne
})));
function record({id,lord,house,rank,note,before}){
  const {makeSimWorld,seedGlobalRandom,SKILLS,makeSkillInstance}=window.familyReview;
  const {camera,originalCaption,clearing}=window.pairedCombat;
  const restore=seedGlobalRandom(42141),r=__game.renderer,settings=__game.settings();
  const saved=[settings.floatKinds,settings.noticeChannels,settings.rewardLabelAvoidance],ctx=document.getElementById('game').getContext('2d'),draw=ctx.fillText;
  const check=(v,s)=>{if(!v)throw Error(id+' '+s);};
  let zone,oldMap;
  try{
    const w=makeSimWorld('warrior',12398),p=w.player;p.invulnerable=true;w.clientActionHook=()=>{};
    for(let i=0;i<44;i++)w.grantXp(w.meta.xpNeeded-w.meta.xp);
    w.enterUnderworld();w.update(1/60);zone=w.zone;oldMap=zone.map;
    const at=clearing(w,p,105);check(at,'no open battlefield');p.pos=w.findFreeSpot({x:at.x-90,y:at.y+34},p.radius,p.tier);
    w.farPoint=()=>({...at});
    const court=rank==='lord',l=window.entryReview.entryLord(lord),tag=court?'hell_lord':'hell_marshal';
    window.entryReview.seatWar(w,lord,court);const field=w.sim.hellWarField;
    zone.map={...field.nodeById(zone.id).map};
    const existing=new Set(w.actors);w.zoneRuntimes.find(row=>row.id==='underworld_war').enter(zone,true);
    const target=w.actors.find(a=>!existing.has(a)&&a.tag===tag&&a.eventKey==='hellwar:'+lord);
    check(target&&target.defId===l[rank],'wrong war body');
    // Let the real entrance release and its artwork settle before the fatal hit.
    for(let n=0;n<180;n++)w.update(1/60);
    check(!target.untargetable&&!target.dead,'entrance never released');
    // Open a sight line to the slain officer while its actual honor guard fights on the flanks.
    const escorts=w.actors.filter(a=>!existing.has(a)&&a!==target&&!a.dead&&!a.partLink);
    escorts.forEach((a,i)=>{
      const side=i%2?1:-1,row=Math.floor(i/2);
      a.pos=w.findFreeSpot({x:target.pos.x+side*(70+row*17),y:target.pos.y-42-row*12},a.radius,a.tier);
    });
    // Use the generated staging point as the fixed camera mark for both builds.
    const anchor={...at},pre=field.snapshot(),seat=pre.seats.find(s=>s.lord===lord);
    const caption=court?'CAST DOWN, and the war does not even pause.':'The push collapses!';
    const fullNews=court?l.name+' is CAST DOWN, and the war does not even pause.':l.short+"'s marshal falls, and the push collapses. For now.";
    const title=l.short+(court?' · the seat of power falls':' · the local push collapses');
    const cue='world:warFall_'+house+'_'+rank,spoken=[],painted=new Set(),notice=w.notice.bind(w);
    w.notice=(...a)=>{spoken.push(a[0]);return notice(...a);};
    settings.floatKinds=Object.fromEntries(window.popupBatch.floatKinds().map(k=>[k.id,before]));
    settings.noticeChannels=Object.fromEntries(['events','world','civic','war'].map(k=>[k,before]));
    settings.rewardLabelAvoidance=true;
    w.texts=[];w.notices=[];w.flashes=[];field.bulletins.length=0;
    const ink=new Set();ctx.fillText=function(s,...a){ink.add(s);painted.add(s);return draw.call(this,s,...a);};
    r.worldOnly=false;r.directorCinematic=false;
    const cam=camera(w,r,before,480,300,false),tiles=[],birth=24,markers=[{label:title,seconds:birth/60}];
    const hit=makeSkillInstance(SKILLS.cleave,1),frames=[];
    const focus={x:anchor.x,y:anchor.y+7},span=court?232:195;
    let original,observed=false,synced=false;
    for(let tick=0;tick<=210;tick++){
      const seed=seedGlobalRandom(57392+tick);
      try{
        if(tick===birth){
          for(let n=0;n<12&&!target.dead;n++)w.resolveHit(p,hit,target,1,0,{physical:target.maxLife()*200},true);
          check(target.dead&&Math.hypot(target.pos.x-anchor.x,target.pos.y-anchor.y)<span*.35,'native kill or framing failed');
          check(field.bulletins.some(b=>b.text===fullNews)===before,'wrong second announcement');
          const snap=field.snapshot(),now=snap.seats.find(s=>s.lord===lord);
          check(now.power<seat.power,'ownership did not weaken');
          if(court)check(now.manifestAt>seat.manifestAt&&snap.mods.length===pre.mods.length,'throne cooldown');
          else{const mod=snap.mods.at(-1);check(snap.mods.length===pre.mods.length+1&&mod.at.x===Math.round(zone.map.x)&&mod.at.y===Math.round(zone.map.y),'wrong front');}
          if(!before){
            const f=w.flashes.find(s=>s.fx===cue);
            check(f&&Math.hypot(f.pos.x-target.pos.x,f.pos.y-target.pos.y)<1&&f.recoveryCueTier===target.tier,'wrong kill placement '+JSON.stringify([f?.pos,target.pos,f?.recoveryCueTier,target.tier]));observed=true;
            const wire=window.roadReview.roadSnapshot(w,1);synced=wire.flashes.some(s=>s.fx===cue&&s.color===l.color);
            check(w.newsLog.filter(s=>s.text===fullNews).length===1,'missing or duplicate history');
          }
        }
        for(const a of w.actors)if(a!==p&&a!==target&&!a.dead)window.popupBatch.updateAI(a,w,1/60);
        w.update(1/60);
      }finally{seed();}
      if(tick%3)continue;
      r.setBaseZoom(2);ink.clear();const stable=seedGlobalRandom(53861+tick);let tile;
      try{tile=cam.render(focus,span);}finally{stable();}
      if(before&&spoken.includes(caption)){originalCaption(r,settings,w,tile,focus,span,true,caption,ink);if(!original&&ink.has(caption))original=cam.still('Original combat notice',caption,tile);}
      if(!before)check(!ink.has(caption)&&!ink.has(fullNews)&&!w.texts.some(x=>!x.kind&&ink.has(x.text)),'combat lettering painted: '+w.texts.filter(x=>!x.kind&&ink.has(x.text)).map(x=>x.text));
      tiles.push({tile});
      if([0,42,81,126,201].includes(tick))frames.push(cam.still(({0:'Approach',42:'Giving way',81:'Collapse',126:'Settling',201:'Aftermath'})[tick],note,tile));
    }
    check((w.ledger[court?'hell_lords_slain':'hell_marshals_slain']??0)>=1,'kill was not credited');
    check(before?original&&spoken.includes(caption):observed&&synced&&!spoken.includes(caption)&&!w.notices.some(x=>x.text===fullNews)&&!w.flashes.some(x=>x.fx===cue),'caption, snapshot or expiry');
    const motion=cam.pack(tiles,markers),pairing={lord,rank,monster:target.defId,zone:zone.id,anchor,birth,span};
    if(before)return {id,paired:true,pairing,original,motion};
    const sites=[{file:'src/packages/defs/underworldWar.ts',line:court?309:295},{file:'src/packages/overlays/hellWar.ts',line:court?544:530}];
    return {id,paired:true,pairing,motion,frames,defaultFrame:2,name:'War Below · '+title,note,previousCaption:caption,relatedCaptions:[fullNews],recordedAt:sites,archiveSites:sites,archiveOwner:id};
  }finally{if(zone&&oldMap)zone.map=oldMap;ctx.fillText=draw;[settings.floatKinds,settings.noticeChannels,settings.rewardLabelAvoidance]=saved;restore();}
}
exports.inspectBatches=(win,base,refresh)=>{
  const ids=process.env.POPUP_REVIEW_CASE?.split(',');
  return batch.captureEncounters(win,base,refresh,process.argv.includes('--war-fall-before'),cases.filter(c=>!ids||ids.includes(c.id)),record);
};
