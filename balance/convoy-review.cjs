// Native caravan objectives. Ordinary freight and both authored Vocation escorts share the same road course.
const batch=require('./combat-popup-batch.cjs'),prior=require('./road-approach-review.cjs');
exports.buildPlugins=prior.buildPlugins;
exports.entry=prior.entry+`
import {PROGRESSION as convoyProgression} from './data/classes';
import {PROCESSION_CFG as convoyConfig} from './data/processions';
import {VOCATIONS as convoyVocations} from './data/vocations';
window.convoyCourse={cfg:convoyConfig,vocations:convoyVocations,progression:convoyProgression};`;
const convoys=[
  ['freight','Road freight','grassland',null,['cutthroat','bruiser','fusilier','grenadier','matchlock']],
  ['relief','Spearhead relief column','grassland','spearhead',['cutthroat','bruiser','fusilier']],
  ['colors','Bannerlord’s colors','downs','bannerlord',['matchlock','cutthroat','grenadier']],
];
const labels={depart:'The wheels are freed',resume:'Rallying a returning cart',wreck:'The wagon is lost',bearing:'A distant wreck',deliver:'The first delivery',repeat:'An already-paid crossing'};
const raidNames={cutthroat:'A cut screen',bruiser:'A toppled barricade',fusilier:'A folding gun rest',grenadier:'A smoking clay pot',matchlock:'A kindled slow match'};
const cases=convoys.flatMap(([load,title,tileset,voc,roster])=>[...Object.keys(labels),...roster].map(mode=>({
  id:'wagon-'+load+'-'+mode,load,title,tileset,voc,mode,label:labels[mode]??raidNames[mode],raid:roster.includes(mode)
})));
function encounter({id,load,title,tileset,voc,mode,label,raid,before,archivedCamera}){
  const {makeSimWorld,seedGlobalRandom,makeSkillInstance,SKILLS}=window.familyReview,{cfg,vocations}=window.convoyCourse;
  const r=__game.renderer,ctx=document.getElementById('game').getContext('2d'),fill=ctx.fillText,settings=__game.settings(),previous=[settings.floatKinds,settings.noticeChannels,r.worldOnly,r.directorCinematic];
  const restore=seedGlobalRandom(8964),check=(ok,msg)=>{if(!ok)throw Error(id+' '+msg);};
  try{
    const w=makeSimWorld('warrior',771003),p=w.player,home=w.zone.id; p.invulnerable=true;
    p.level=12;w.localSeat.meta.xp=0;w.localSeat.meta.xpNeeded=window.convoyCourse.progression.xpForLevel(p.level);
    const deed=voc?vocations[voc].quest.steps.map(s=>s.zone).find(z=>z?.objective?.kind==='procession'):null;
    if(voc)check(deed?.tileset===tileset,'wrong Vocation quest');
    const zid=w.devMintTileset(tileset,0,8,{seed:335819});check(zid,'mint failed');w.loadZone(home);
    const def=w.zoneMap[zid];def.objective={...(deed?.objective??{kind:'procession'})};
    if(raid){
      const robber=(def.objective.robbers??cfg.robbers).find(x=>x.id==='bandit_'+mode);
      check(robber,'robber missing from native table');def.objective.robbers=[robber];
    }
    w.zoneMemory.delete(zid);w.completedObjectives.delete(zid);w.loadZone(zid);
    const {clearing,camera,originalCaption}=window.pairedCombat,last=174;let birth=18;
    const departure=mode==='depart'||mode==='resume',delivery=mode==='deliver'||mode==='repeat',remote=mode==='bearing',loss=remote||mode==='wreck';
    const note=({depart:'Axle chocks rock backwards as the harness takes the weight and the laden wheels roll free.',resume:'The stored load is rallied at its saved position. A fresh turn of the wheels pulls it back onto the road.',bearing:'The broken straps and an identifiable piece of cargo fall on the side facing the distant wreck.',wreck:'The axle gives way, the wheels roll out and the actual cargo spills from the broken bed.',deliver:'The intact load passes the crossing; a pressed tally marks the first paid delivery.',repeat:'The intact load clears the crossing again. The closed tally stays tied; this crossing pays no second bounty.'})[mode]??({
      cutthroat:'A knife parts a woven screen and the two cut edges spring away from the robber.',bruiser:'Loose boards fall outward from a kicked timber barricade.',fusilier:'The fusilier opens the legs of a wooden shooting rest toward the cargo.',grenadier:'A cracked clay smoke-pot vents a low trail as the grenadier comes out of cover.',matchlock:'A lit slow match snakes out from a leather wrap, leaving a thin strand of ember smoke.'})[mode];
    function clear(){w.actors=w.actors.filter(a=>a===p||a.tag==='procession_cart');}
    clear();let pr=w.procession,cart=w.actorById(pr.cartId);check(cart&&cart.invulnerable&&!pr.rolling,'no dormant cart');
    function settle(){for(let j=0;j<80;j++)w.update(1/60);}
    settle();
    const at=clearing(w,p,110)??window.pairedCombat.arenaStage(w);
    const spot=(x,y,rad=18)=>w.findFreeSpot(w.clampPos({x,y},rad),rad,p.tier);
    const stage=spot(at.x,at.y); cart.pos={...stage};
    // Pick a real, open road bearing for the combat shot. Unrelated packs are cleared so the timing
    // of this particular ambush or crossing is reproducible. The objective still owns its gameplay.
    const angles=[-.34,.28,2.8,-2.82,1.2,-1.38];
    const route=angles.map(a=>spot(stage.x+Math.cos(a)*360,stage.y+Math.sin(a)*360)).sort((a,b)=>Number(w.lineOfSight(stage,b,p.tier,p.tier))-Number(w.lineOfSight(stage,a,p.tier,p.tier)))[0];
    check(Math.hypot(route.x-stage.x,route.y-stage.y)>160,'short road');
    const heading=Math.atan2(route.y-stage.y,route.x-stage.x),ux=Math.cos(heading),uy=Math.sin(heading);
    const crossing={...pr.dest};pr.dest=delivery?crossing:{...route};pr.heading=heading;cart.facing=heading;
    p.pos=spot(stage.x-uy*52-ux*14,stage.y+ux*52-uy*14,p.radius);w.zoneEnteredAt=w.time-8;
    function rally(){pr.dwellStart=w.time-1;if(pr.dwellStart===0)pr.dwellStart=-1;w.updateObjective(1/60);check(pr.rolling&&!cart.invulnerable,'rally failed');}
    if(mode!=='depart'){
      rally();pr.puffAt=1e12;
      if(mode==='resume'){
        cart.pos=spot(stage.x+ux*36,stage.y+uy*36);const saved={...cart.pos},hp=cart.life=cart.maxLife()*.67;
        w.loadZone(home);w.loadZone(zid);clear();settle();pr=w.procession;cart=w.actorById(pr.cartId);
        check(pr.started&&!pr.rolling&&Math.hypot(cart.pos.x-saved.x,cart.pos.y-saved.y)<20&&Math.abs(cart.life-hp)<1,'resume did not restore a waiting wounded cart');
        pr.dest={...route};pr.heading=heading;cart.facing=heading;
        p.pos=spot(cart.pos.x-uy*44,cart.pos.y+ux*44,p.radius);w.zoneEnteredAt=w.time-8;
      }
    }
    if(mode==='repeat')w.completedObjectives.add(zid);
    if(delivery){
      check(pr.destIdx!==null&&w.exits.some(e=>Math.hypot(e.pos.x-crossing.x,e.pos.y-crossing.y)<1),'missing native crossing');
      const inward=Math.atan2(stage.y-crossing.y,stage.x-crossing.x);
      const candidates=[0,.25,-.25,.5,-.5,.85,-.85,1.4,-1.4].map(d=>spot(crossing.x+Math.cos(inward+d)*94,crossing.y+Math.sin(inward+d)*94));
      const approach=candidates.find(s=>{const d=Math.hypot(s.x-crossing.x,s.y-crossing.y);return d>88&&d<106&&w.lineOfSight(s,crossing,p.tier,p.tier);});
      check(approach,'no gate approach');cart.pos=approach;
      pr.heading=cart.facing=Math.atan2(crossing.y-approach.y,crossing.x-approach.x);
      p.pos=spot(approach.x+18*Math.cos(inward)-32*Math.sin(inward),approach.y+18*Math.sin(inward)+32*Math.cos(inward),p.radius);
    }
    if(remote){
      const options=[0,1.57,3.14,4.71].map(a=>spot(stage.x+395*Math.cos(a),stage.y+395*Math.sin(a),p.radius));
      p.pos=options.reduce((a,b)=>Math.hypot(b.x-stage.x,b.y-stage.y)>Math.hypot(a.x-stage.x,a.y-stage.y)?b:a);
      check(Math.hypot(p.pos.x-cart.pos.x,p.pos.y-cart.pos.y)>300,'wreck still nearby');
    }
    const source={...cart.pos},target={...pr.dest};
    const caption=raid?'an ambush — they want the goods!':departure?'The procession sets out — see it through!':loss?'The caravan is lost — its bounty with it.':
      'The caravan arrives — the road held!'+(mode==='repeat'?' (already cleared)':' +'+(40+w.zone.level*30)+' xp');
    settings.floatKinds=Object.fromEntries(window.popupBatch.floatKinds().map(k=>[k.id,before]));settings.noticeChannels=Object.fromEntries(['world','war','civic','events'].map(k=>[k,before]));
    w.texts=[];w.flashes=[];w.notices=[];const emitted=[],ink=new Set(),say=w.text.bind(w),notice=w.notice.bind(w);
    w.text=(...a)=>{emitted.push(a[1]);return say(...a);};w.notice=(...a)=>{emitted.push(a[0]);return notice(...a);};
    ctx.fillText=function(s,...args){ink.add(s);return fill.call(this,s,...args);};
    const cam=camera(w,r,before,480,300,false),frames=[],tiles=[],key='world:convoy_'+(raid?'raid_'+mode:load+'_'+(departure?'depart':remote?'lossBearing':mode));
    let original,witness,place,spawns,paid=0,pan;const views=[],carried=mode==='fusilier'||mode==='matchlock';
    const grant=w.grantXp.bind(w);w.grantXp=(n,...a)=>{paid+=n;return grant(n,...a);};
    for(let i=0;i<=last;i++){
      const reset=seedGlobalRandom(24991+i);
      try{
        if(i===birth&&!delivery){
          if(departure)rally();
          else if(raid){pr.puffAt=w.time;w.updateObjective(1/60);const mobs=w.actors.filter(a=>a.tag==='procession_robber');
            check(mobs.length>=2&&mobs.every(a=>a.defId==='bandit_'+mode&&a.aiTargetId===cart.id),'wrong ambush or target');
            witness=mobs[0];spawns=mobs.map(m=>({...m.pos}));}
          else if(loss){
            const enemy=w.createMonster('bandit_bruiser',8,'enemy');enemy.pos=spot(cart.pos.x-ux*42,cart.pos.y-uy*42);w.actors.push(enemy);
            const hit=makeSkillInstance(SKILLS.cleave,1);for(let k=0;k<12&&!cart.dead;k++)w.resolveHit(enemy,hit,cart,1,0,{physical:cart.maxLife()*150},true);
            check(cart.dead,'combat did not destroy cargo');w.updateObjective(1/60);check(w.objectiveLost&&!w.objectiveDone,'cargo not lost');
          }
        }
        for(const a of [...w.actors])if(a!==p&&!a.dead)window.popupBatch.updateAI(a,w,1/60);
        w.update(1/60);
        if(!place&&(delivery?w.objectiveDone:i===birth)){
          if(delivery){birth=i;check(i>0&&i<=43&&pr.cartId===null&&cart.dead,'arrival outside recording window '+i);
            check(paid===(mode==='repeat'?0:40+w.zone.level*30),'bounty '+paid);}
          place={...(raid?spawns[0]:cart.pos)};
          if(!before){
            const cues=w.flashes.filter(f=>f.fx===key);check(cues.length===(raid?spawns.length:1),'wrong number of '+key+' '+cues.length);
            check(cues.every(f=>f.recoveryCueTier===cart.tier),'wrong floor');
            if(raid){
              check(cues.every((f,j)=>Math.hypot(f.pos.x-spawns[j].x,f.pos.y-spawns[j].y)<1),'cover misplaced');
              check(cues.every(f=>carried?w.actorById(f.arrivalActorId)?.defId===witness.defId:f.arrivalActorId===undefined),'wrong attachment');
            }else if(remote){const fx=cues[0];check(Math.hypot(fx.pos.x-p.pos.x,fx.pos.y-p.pos.y)<65&&Math.cos(fx.facing-Math.atan2(place.y-p.pos.y,place.x-p.pos.x))>.98,'wrong loss bearing');}
            else if(!departure)check(Math.hypot(cues[0].pos.x-cart.pos.x,cues[0].pos.y-cart.pos.y)<1,'wrong cart');
            const copies=window.roadReview.roadSnapshot(w,1).flashes.filter(f=>f.fx===key);
            check(copies.length===cues.length,'co-op signs missing');
            if(delivery)check(copies[0].convoyCrossing?.[0]===target.x&&copies[0].convoyCrossing[1]===target.y,'wrong co-op crossing');
            if(loss)check(w.newsLog.some(n=>n.text===caption),'loss omitted from history');
            if(departure)check(cart.look==='procession_'+load,'chocks still under moving cart');
          }
        }
      }finally{reset();}
      if(i%3)continue;
      const cameraGoal=raid?((carried?witness?.pos:spawns?.[0])??{x:source.x+ux*cfg.puffLead,y:source.y+uy*cfg.puffLead}):
        remote?p.pos:delivery?{x:(source.x+target.x)/2,y:(source.y+target.y)/2}:departure?cart.pos:place??source;
      if(!pan)pan={...cameraGoal};pan.x+=(cameraGoal.x-pan.x)*.32;pan.y+=(cameraGoal.y-pan.y)*.32;
      const view=archivedCamera?.[i/3]??{x:pan.x,y:pan.y-4,span:raid?216:departure?185:delivery?258:remote?168:190};
      views.push(view);const focus={x:view.x,y:view.y},span=view.span;
      r.directorCinematic=false;r.worldOnly=true;r.setBaseZoom(2);ink.clear();
      // The archive draws the old prompt once, through the native text/feed painter at this crop's scale.
      const oldRows=w.texts;
      if(before)w.texts=oldRows.filter(t=>t.text!==caption);
      let tile;try{tile=cam.render(focus,span);}finally{w.texts=oldRows;}
      if(before&&emitted.includes(caption)){
        originalCaption(r,settings,w,tile,focus,span,loss,caption,ink);
        if(!original&&ink.has(caption))original=cam.still('Original announcement',caption,tile);
      }
      if(!before)check(!ink.has(caption)&&!emitted.includes(caption)&&!ink.has('LEVEL UP!')&&!ink.has('Rough Memory'),'combat text obscures the visual');
      if([0,36,66,108,174].includes(i))frames.push(cam.still(({0:'Before',36:'First movement',66:'Cargo and road',108:'Settling',174:'Aftermath'})[i],note,tile));
      tiles.push({tile});
    }
    check(before?original:!w.flashes.some(f=>f.fx===key),'missing original or unretired cue: '+caption+' '+emitted);
    check(place,'native encounter did not fire');
    const motion=cam.pack(tiles,[{label,seconds:birth/60}]),pairing={load,mode,source,target,place,views,...(spawns?{spawns}:{})};
    if(before)return {id,paired:true,pairing,original,motion};
    const sites=(raid?[62299]:departure?[74913]:loss?[74893]:[74958,mode==='repeat'?74518:74526]).map(line=>({file:'src/engine/world.ts',line}));
    return {id,paired:true,pairing,motion,frames,defaultFrame:2,previousCaption:caption,name:title+' · '+label,note,archiveOwner:id,archiveSites:sites,recordedAt:sites};
  }finally{ctx.fillText=fill;[settings.floatKinds,settings.noticeChannels,r.worldOnly,r.directorCinematic]=previous;restore();}
}
exports.inspectBatches=(win,base,refresh)=>{
  const ids=process.env.POPUP_REVIEW_CASE?.split(','),selected=cases.filter(c=>!ids||ids.includes(c.id));
  if(!selected.length)throw Error('Unknown convoy encounter');
  const before=process.argv.includes('--convoy-before'),fs=require('node:fs'),path=require('node:path');
  const entries=selected.map(c=>{
    if(before)return c;
    const archivedCamera=JSON.parse(fs.readFileSync(path.join(base,'combat-popup-review',c.id+'.original.json'),'utf8')).pairing.views;
    if(archivedCamera?.length!==59)throw Error('Missing original camera '+c.id);
    return {...c,archivedCamera};
  });
  return batch.captureEncounters(win,base,refresh,before,entries,encounter);
};
