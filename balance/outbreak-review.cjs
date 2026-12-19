// Real contagion materialization, infection sweep and Patient Zero kill, played twice on the same ground.
const batch = require('./combat-popup-batch.cjs'), prior = require('./road-approach-review.cjs');
exports.buildPlugins = prior.buildPlugins;
exports.entry = prior.entry + `
import {CONTAGION} from './packages/defs/contagion';
import {strainOf} from './packages/contagionStrains';
window.outbreakReview={strainOf,field:()=>CONTAGION.world.overlay({seed:191,dimension:'surface',biomeSeed:1,gate:()=>({active:false,share:1,pressure:1,ignitionMul:0,severityMul:1,concurrencyMul:1})})};`;
const phases=['fringe','heart','source','walk','cut','wane','plant'];
const cases=['miasma','adrenal','mutant'].flatMap(strain=>phases.map(phase=>({id:'outbreak-'+strain+'-'+phase,strain,phase})));
function record({id,strain,phase,before}){
  const check=(v,why)=>{if(!v)throw Error(id+' '+why);};
  const {makeSimWorld,seedGlobalRandom,SKILLS,makeSkillInstance}=window.familyReview;
  const {arenaStage,camera,originalCaption}=window.pairedCombat, r=__game.renderer, settings=__game.settings();
  const ctx=document.getElementById('game').getContext('2d'),fill=ctx.fillText,reset=seedGlobalRandom(15113);
  const saved=[settings.floatKinds,settings.noticeChannels,settings.rewardLabelAvoidance];
  try{
    const w=makeSimWorld('warrior',3991),p=w.player;p.invulnerable=true;w.clientActionHook=()=>{};
    for(let j=0;j<32;j++)w.grantXp(w.meta.xpNeeded-w.meta.xp);
    check(w.devMintTileset('meadow',0,16,{seed:773311}),'missing battlefield');w.update(1/60);
    const z=w.zone, field=window.outbreakReview.field(), cfg=field.surge(), data=window.outbreakReview.strainOf(strain);
    w.sim.contagionField=field;w.sim.overlays=w.sim.overlays.filter(o=>o.id!=='contagion');w.sim.overlays.push(field);
    const stage=arenaStage(w),place=(dx,dy)=>w.findFreeSpot(w.clampPos({x:stage.x+dx,y:stage.y+dy},24),20);
    const source=phase==='source'||phase==='walk',cut=phase==='cut',wane=phase==='wane',plant=phase==='plant';
    const home=place(source||cut?-120:0,0),seat=place(source||cut?65:85,0),pack=place(source||cut?5:75,-20);
    // Stage pack origins on separate flanks, as independent farPoint rolls do in play.
    // Keep a nearer pack in the excerpt and let reinforcements approach from the far side.
    const flanks=[pack,place(-126,82),place(154,-54)],normalFar=w.farPoint.bind(w);let packIndex=0;
    p.pos={...home};w.farPoint=(d,...rest)=>d===520?{...seat}:d===460?{...flanks[packIndex++%flanks.length]}:normalFar(d,...rest);
    const name='Maruch, the First Host',owner='review-fever',elsewhere='review-outer-road';
    const hops=phase==='fringe'?cfg.maxHops:phase==='heart'?0:phase==='wane'?3:1;
    function set(where,curing){
      const seed={id:owner,sourceZoneId:phase==='heart'?z.id:elsewhere,strainId:strain,seen:curing,revealed:[],curing,carriers:[],
        zero:curing?undefined:{zoneId:where,hops:1,name},zeroBeat:0,seenAgeSec:0,spreadAcc:0,cureAcc:0,curedThrough:curing?0:-1};
      field.restore({seq:3,outbreaks:[seed],infected:[{zid:z.id,hops,runId:owner},{zid:elsewhere,hops:1,runId:owner}]});
    }
    const runtime=w.zoneRuntimes.find(s=>s.id==='contagion');check(runtime,'no contagion runtime');
    const enter=()=>runtime.enter(z),boss=()=>w.actors.find(a=>!a.dead&&a.tag==='patient_zero');
    if(cut||plant||phase==='walk'){set(cut?z.id:elsewhere,false);enter();check(Boolean(boss())===cut,'wrong initial quarry');}
    const initial=cut?boss():plant?w.actors.find(a=>a.tag==='contagion'&&!a.dead):null,champAt=initial?{...initial.pos}:seat,focus=(source||cut||plant)?champAt:home;
    const span=source?255:cut?205:200,caption=plant?'The pox takes the ground!':source?name+' festers here — cut out the source!':cut?'Patient Zero falls, and the contagion begins to recede!':data.arrive;
    const beat=phase==='walk'?'walk':phase==='source'?'source':cut?'cut':wane?'wane':plant?'plant':'exposure',fx='world:outbreak_'+strain+'_'+beat;
    const names={fringe:'The faint outer fringe',heart:'Virulent ground',source:'Patient Zero holds the ground',walk:'The roaming host arrives',cut:'The source is cut',wane:'Ground in recovery',plant:'A corpse seeds poxrot'};
    const notes={
      miasma:{plant:'A sac folds into the corpse and olive veins take hold beneath the first patch of poxrot.',fringe:'A few low blisters let out wisps that lean across the road.',heart:'A chain of swollen blisters vents overlapping folds of heavy vapor.',source:'A mantle of sacs rises about the host and releases slow hanging vapor.',walk:'Vapor spills behind the moving host before its swollen mantle opens.',cut:'The reservoirs crumple in succession and their last vapor lifts off the corpse.',wane:'Spent husks slump and a last thin layer of vapor thins above the ground.'},
      adrenal:{plant:'A final tendon recoil draws yellow sap into the green poxrot veins.',fringe:'An isolated pair of sinews tightens with a quick double beat.',heart:'A succession of yellow pulses travels along strained cords across the ground.',source:'A beating paired heart catches in stretched bands around the host.',walk:'A double beat races up trailing sinews until it reaches the moving host.',cut:'The last heartbeat stalls; taut cords recoil into separate ends.',wane:'Slack cords settle apart and their residual light dies away.'},
      mutant:{plant:'Empty violet hooks fold back into the green seams of the new patch.',fringe:'A small split sheath uncurls at the roadside and shows its hooked tip.',heart:'Several split sheaths flex at different times across the ground.',source:'Layered shoulder sheaths unfurl around the host in hooked arcs.',walk:'A sequence of bent spurs unfurls from the trail up to the moving shoulder.',cut:'The sheaths fold inward joint by joint and shed their pale tips.',wane:'Shed, hollow sheaths curl down and disappear into the soil.'}
    };
    settings.floatKinds=Object.fromEntries(window.popupBatch.floatKinds().map(v=>[v.id,before]));
    settings.noticeChannels=Object.fromEntries(['events','world','war','civic'].map(k=>[k,before]));settings.rewardLabelAvoidance=true;
    w.flashes=[];w.texts=[];w.notices=[];
    const ink=new Set(),spoken=[],notice=w.notice.bind(w),text=w.text.bind(w);
    ctx.fillText=function(line,...args){ink.add(line);return fill.call(this,line,...args);};
    w.notice=(...a)=>{spoken.push(a[0]);return notice(...a);};w.text=(...a)=>{spoken.push(a[1]);return text(...a);};
    const cam=camera(w,r,before,480,300,false),birth=24,markers=[{label:names[phase],seconds:birth/60}],frames=[],tiles=[];
    const hit=makeSkillInstance(SKILLS.cleave,1),old=w.ledger.contagion_cleansed??0;let original,seen=false,target;
    for(let tick=0;tick<=210;tick++){
      const seeded=seedGlobalRandom(71024+tick);
      try{
        if(tick===birth){
          if(cut){
            for(let i=0;i<12&&!initial.dead;i++)w.resolveHit(p,hit,initial,1,0,{physical:initial.maxLife()*200},true);
            check(initial.dead&&field.contagionOn(z.id)?.curing&&(w.ledger.contagion_cleansed??0)===old+1,'native cut failed');
          }else if(plant){
            for(let i=0;i<12&&!initial.dead;i++)w.resolveHit(p,hit,initial,1,0,{physical:initial.maxLife()*200},true);
            check(initial.dead&&w.creep?.sources.some(s=>s.def.id==='poxrot'&&Math.hypot(s.pos.x-initial.pos.x,s.pos.y-initial.pos.y)<2),'native corpse patch missing');
          }else if(phase==='walk'){
            set(z.id,false);w.contagionSweepAt=0;w.updateContagionInfection();
          }else{set(source?z.id:elsewhere,wane);enter();}
          target=boss();check(Boolean(target)===source,'quarry presence');
          const group=w.actors.filter(a=>a.tag==='contagion'&&!a.dead);
          check(group.length>=(plant?1:2),'plague packs missing');
          if(wane)check(!group.some(a=>a.statuses.some(s=>s.id===data.statusId))&&!field.patientZeroIn(z.id),'reinfected a recovering pack');
          if(!before){
            const f=w.flashes.find(x=>x.fx===fx);check(f,'missing '+fx);
            if(source){
              check(f.arrivalActorId===target.id,'quarry cue not attached');
              const bearing=w.flashes.find(x=>x.fx==='world:outbreak_'+strain+'_bearing');
              if(Math.hypot(p.pos.x-target.pos.x,p.pos.y-target.pos.y)>=140)check(bearing&&Math.cos(bearing.facing-Math.atan2(target.pos.y-p.pos.y,target.pos.x-p.pos.x))>.99,'incorrect offscreen warning');
            }
            if(cut)check(!w.flashes.some(x=>x.fx==='world:outbreak_'+strain+'_plant'),'false hazard on cure');
            const pos=source?target.pos:(cut||plant)?initial.pos:p.pos;
            check(Math.hypot(f.pos.x-pos.x,f.pos.y-pos.y)<2,'cue on wrong ground');
            if(!cut&&!source&&!plant)check(Math.abs(f.radius-(26+field.contagionOn(z.id).intensity*26))<.001,'intensity mismatch');
            check(window.roadReview.roadSnapshot(w,1).flashes.some(v=>v.fx===fx&&v.color===data.color),'no matching co-op cue');
            check(w.newsLog.some(e=>e.text===(wane?'The contagion here is receding.':caption)),'missing history');seen=true;
          }
        }
        for(const a of w.actors)if(a!==p&&!a.dead&&!((cut||plant)&&a===initial&&tick<birth))window.popupBatch.updateAI(a,w,1/60);
        w.update(1/60);
      }finally{seeded();}
      if(tick%3)continue;
      const tracking=source&&target&&!target.dead?target.pos:focus,center={x:tracking.x,y:tracking.y-(source?10:0)};
      r.worldOnly=false;r.directorCinematic=false;r.setBaseZoom(2);ink.clear();
      const stable=seedGlobalRandom(15831+tick);let tile;try{tile=cam.render(center,span);}finally{stable();}
      if(before&&spoken.includes(caption)){originalCaption(r,settings,w,tile,center,span,!source&&!plant,caption,ink);if(ink.has(caption)&&!original)original=cam.still('Original combat announcement',caption,tile);}
      if(!before)check(!ink.has(caption)&&!w.texts.some(s=>!s.kind&&ink.has(s.text)),'unexpected combat lettering: '+w.texts.filter(s=>!s.kind&&ink.has(s.text)).map(s=>s.text));
      tiles.push({tile});if([0,45,81,126,204].includes(tick))frames.push(cam.still(({0:'Before',45:'First movement',81:'Fully formed',126:'Settling',204:'Aftermath'})[tick],notes[strain][phase],tile));
    }
    check(before?!!original:seen&&!spoken.includes(caption)&&!w.flashes.some(f=>f.fx===fx),'missing original, leftover caption or lingering effect: '+spoken);
    const pairing={zone:z.id,strain,phase,birth,hops,home,seat,flanks,focus,span},motion=cam.pack(tiles,markers);
    if(before)return {id,paired:true,pairing,motion,original};
    const sites=plant?[{file:'src/packages/defs/contagion.ts',line:213},{file:'src/engine/creep.ts',line:1771}]:[cut?{file:'src/packages/defs/contagion.ts',line:238}:{file:'src/engine/world.ts',line:source?20803:20775}];
    return {id,paired:true,pairing,motion,frames,defaultFrame:2,name:'Contagion · '+data.label+' · '+names[phase],note:notes[strain][phase],previousCaption:caption,recordedAt:sites,archiveSites:sites,archiveOwner:id};
  }finally{ctx.fillText=fill;[settings.floatKinds,settings.noticeChannels,settings.rewardLabelAvoidance]=saved;reset();}
}
exports.inspectBatches=(win,base,refresh)=>{
  const ids=process.env.POPUP_REVIEW_CASE?.split(',');
  return batch.captureEncounters(win,base,refresh,process.argv.includes('--outbreak-before'),cases.filter(c=>!ids||ids.includes(c.id)),record);
};
