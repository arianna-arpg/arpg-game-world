// Film real script transitions. The pre-change game and current renderer run identical
// encounters, including earned thresholds, actual reinforcements and the last ward keeper.
const batch=require('./combat-popup-batch.cjs'), phases=require('./warlord-phase-review.cjs');
exports.entry=phases.entry+`
import * as floorReviewNetwork from './net/snapshot';
window.arenaReviewNet=floorReviewNetwork;`;
exports.buildPlugins=phases.buildPlugins;
function encounter({id,monster,act,caption,part,name,cue,note,before}){
  const {makeSimWorld,seedGlobalRandom,makeSkillInstance,SKILLS}=window.familyReview;
  const {updateAI,floatKinds}=window.popupBatch,{camera,clearing}=window.pairedCombat;
  const restore=seedGlobalRandom(1987),check=(ok,why)=>{if(!ok)throw Error(id+' '+why);};
  const ink=document.getElementById('game').getContext('2d'),fillText=ink.fillText,painted=new Set();
  try{
    // Observe the native canvas. Forward every draw, including any labels that regress.
    if(!before)ink.fillText=function(word,...args){painted.add(word);return fillText.call(this,word,...args);};
    const w=makeSimWorld('warrior',1987),p=w.player,r=__game.renderer;
    // A collapsing floor needs a real tile grid. Seat the requested boss through
    // the native arena objective so its anchor, safe dais and pockets are genuine.
    const maw=id==='maw-flood',dynast=id==='dynast-dust';
    const winter=monster==='the_long_winter',winterFloor=winter&&(act==='freeze'||act==='no_thaw');
    const unmade=monster==='unmade_chronophage',echo=unmade&&act==='apex';
    const firstSlay=echo?151:77,lastSlay=echo?166:90;
    const flooded=act==='flood',tiled=flooded||winter||unmade||['graves','tide','dust'].includes(act);
    let a;
    if(tiled){
      const vault=structuredClone(window.popupBatch.vault);
      if(!unmade){vault.id='review_'+monster;vault.zone.objective.id=monster;}
      w.enrollOdysseyQuest(vault,true);w.loadZone('quest_'+vault.id);
      a=w.actors.find(body=>body.defId===monster);check(a&&w.bossRun,'arena objective missing');
      if(!flooded&&!unmade){
        // Prepare traversable ground around the dais before the encounter. A
        // recorded crack must remove footing that was actually available.
        const {x0,y0,x1,y1}=w.bossRun.rect;w.walk.fillRegion(x0,y0,x1,y1,'ground');
      }
    }else{
      w.loadZone('crossroads');a=w.createMonster(monster,14,'enemy');
    }
    p.invulnerable=true;
    const script=a.brain.script,index=script.findIndex(s=>s.id===act);
    check(index>0,'unknown script transition');const dest=script[index],summons=dest.onEnter?.filter(e=>e.do==='summon')??[];
    const ward=dest.onEnter?.find(e=>e.do==='ward'),blink=dest.onEnter?.some(e=>e.do==='teleport');
    const at=tiled?w.bossRun.anchor:clearing(w,p,Math.max(115,...summons.map(e=>e.ring??140)),[...w.shrines,...w.altars].map(s=>s.pos));
    check(at,'no encounter clearing');
    const reset=()=>{a.pos={...at};p.pos=w.findFreeSpot({x:at.x-72,y:at.y+12},p.radius,p.tier);a.aiTargetId=p.id;};
    a.tier=p.tier;reset();a.aiAnchor={...at};if(!tiled)w.actors.push(a);
    const say=w.text.bind(w),seen=new Set();
    w.text=(...args)=>{seen.add(args[1]);args[7]??=0;return say(...args);};
    const settings=__game.settings();settings.rewardLabelAvoidance=true;
    settings.floatKinds=Object.fromEntries(floatKinds().map(k=>[k.id,before]));
    // Field view retains native overhead meters, sight, telegraphs, wards and zone lighting.
    // A spell-title pane or landmark name should not obscure the text-off comparison.
    r.worldOnly=!before;r.directorCinematic=false;
    const cam=camera(w,r,before,480,300,unmade?false:!before),swing=makeSkillInstance(SKILLS.cleave,1);
    const tick=()=>{if(w.timeflow.worldScale()>0)for(const actor of [...w.actors])if(actor!==p&&!actor.dead)updateAI(actor,w,1/60);w.update(1/60);};
    const run=n=>{for(let i=0;i<n;i++)tick();};
    const edge=i=>script[i-1].goto.find(g=>g.to===script[i].id||g.to===i).atLifeFrac;
    const threshold=i=>a.maxLife()*edge(i);
    const hit=(body,damage)=>w.resolveHit(p,swing,body,1,0,{physical:damage},true);
    const approach=body=>{p.pos=w.findFreeSpot({x:body.pos.x-body.radius-p.radius-2,y:body.pos.y},p.radius,p.tier);};
    const cross=i=>{approach(a);a.es=0;for(let j=0;j<12&&a.life>threshold(i);j++)hit(a,a.maxLife()*.048);
      check(!a.dead&&a.life<=threshold(i),'native hit did not cross '+script[i].id);};
    const slay=body=>{approach(body);for(let j=0;j<28&&!body.dead;j++)hit(body,body.maxLife()*3);check(body.dead,'keeper survived');};
    const clearGuard=()=>{if(!a.aiWardTag)return;for(const m of w.actors.filter(m=>!m.dead&&m.tag===a.aiWardTag))slay(m);
      for(let i=0;i<120&&a.aiWardTag;i++)tick();check(!a.aiWardTag,'old ward remained '+a.aiWardTag);};
    run(12);
    if(a.ambushArmed||(a.emergeUntil??0)>w.time){
      approach(a);for(let i=0;i<240&&(a.ambushArmed||(a.emergeUntil??0)>w.time);i++)tick();
      check(!a.ambushArmed&&!(a.emergeUntil>w.time),'emergence did not finish');
    }
    for(let i=0;i<120&&a.aiScriptIdx<0;i++)tick();
    check(a.aiScriptIdx===0,'opening act missing '+JSON.stringify([a.aiScriptIdx,a.ambushArmed,a.emergeUntil,a.dead,a.untargetable,w.time]));
    for(let i=1;i<index;i++){
      clearGuard();a.life=threshold(i)*1.025;cross(i);run(55);
      check(a.aiScriptIdx===i,'prior act not entered');reset();
    }
    clearGuard();reset();a.life=threshold(index)*1.025;
    const previousPart=script[index-1].wornPart?.kind,slot=k=>a.tellSpecs?.findIndex(v=>v.channel.part?.kind===k)??-1;
    const crack=dest.onEnter?.find(s=>s.do==='voidCrack');
    if(crack&&!unmade){
      const radius=Math.max(crack.ring.min,Math.min(w.bossRun.rect.x1-w.bossRun.rect.x0,w.bossRun.rect.y1-w.bossRun.rect.y0)*.5*crack.ring.frac);
      for(let j=0;j<crack.count;j++){
        const angle=j*2*Math.PI/crack.count+.5;
        check(w.walk.isWalkable(at.x+radius*Math.cos(angle),at.y+radius*Math.sin(angle)),'floor already broken before trigger');
      }
    }
    const birth=24,wide=Math.max(300,caption.length*10.5,...summons.map(e=>(e.ring*2+65)*1.56),blink?580:0);
    // Establish the actual camera and sight fade before recording the first pre-hit frame.
    r.setBaseZoom(Math.min(3,620/wide));
    for(let warm=0;warm<24;warm++){
      tick();if(warm%3===0){const resume=seedGlobalRandom(72000+warm);try{cam.render(a.pos,wide);}finally{resume();}}
    }
    const marks=[],tiles=[],frames=[],keepers=[],beforeBodies=new Set(w.actors),pairing={camera:[],sites:[]};
    let entered,origin,arrival,original,edgeMotion,exitMotion,afterMarks=[],closeShot,wardFell=false;
    const ease=n=>{const u=Math.max(0,Math.min(1,n));return u*u*(3-2*u);};
    const tide=act==='tide';let raised,previewGuest,shoreKind,volleyTick,volleyCleared=false,brimstoneImpact=false;
    const mawRadius=maw?Math.max(360,.45*Math.min(w.bossRun.rect.x1-w.bossRun.rect.x0,w.bossRun.rect.y1-w.bossRun.rect.y0)/2):0;
    const shore={x:at.x-.43*mawRadius,y:at.y-.57*mawRadius};
    if(maw)shoreKind=w.walk.regionAt(shore.x,shore.y);
    for(let i=0;i<=(maw?258:tide?448:echo?235:unmade?382:ward?150:dynast||winterFloor?165:111);i++){
      if(i===birth){check(a.aiScriptIdx===index-1,'changed early');if(!before)check(slot(part)>=0&&!a.tells?.[slot(part)],'form showed early');
        cross(index);marks.push({label:Math.round(edge(index)*100)+'% life crossed',seconds:i/60});}
      if(i>=birth&&entered===undefined)origin={...a.pos};
      if(entered!==undefined&&ward&&i===entered+firstSlay){check(keepers.length===summons.filter(s=>s.tag===ward.tag).reduce((n,s)=>n+s.count,0),'ward keeper count');for(const m of keepers.slice(0,-1))slay(m);}
      if(entered!==undefined&&ward&&i===entered+lastSlay){check(a.aiWardTag===ward.tag,'single keeper failed to hold the ward');slay(keepers.at(-1));}
      tick();
      if(i>=birth&&a.aiScriptIdx===index&&entered===undefined){
        entered=i;arrival={...a.pos};
        if(i!==birth)marks.push({label:'Act begins',seconds:i/60});
        for(const s of summons){
          const adds=w.actors.filter(m=>!beforeBodies.has(m)&&m.defId===s.monster&&m.noBounty);
          check(adds.length===s.count,'wrong reinforcement count for '+s.monster);
          const flashes=w.flashes.filter(f=>f.fx===(before?'world:summoned':s.fx));
          for(const m of adds){
            const f=flashes.find(f=>f.recoveryCueTier===m.tier&&Math.hypot(m.pos.x-f.pos.x,m.pos.y-f.pos.y)<9&&!afterMarks.includes(f));
            check(f,'arrival missing at '+m.defId);afterMarks.push(f);pairing.sites.push([m.defId,Math.round(f.pos.x),Math.round(f.pos.y)]);
          }
          if(ward)keepers.push(...adds.filter(m=>m.tag===ward.tag));
        }
        if(echo)check(w.timeflow.worldScale()===0&&(before?w.timeflow.overlay()?.label==='the devoured hour, spent':!w.timeflow.overlay()?.label),'echo tableau failed to hold');
        if(maw&&!before){
          const rise=w.arenaFloorUpdates.at(-1)?.rise;
          check(rise?.sink.lining==='gullet'&&rise.pockets.length===5&&!w.airPockets.length,'ascent forecast missing');
          const net=window.arenaReviewNet;previewGuest=makeSimWorld('warrior',774);
          net.applyZone(previewGuest,structuredClone(net.serializeZone(w)));
          check(previewGuest.arenaFloorUpdates.at(-1)?.rise?.sink.openedAt===rise.sink.openedAt,'joining guest missed the ascent');
        }else if(flooded){
          check(w.arenaSinks.get(a.id)?.mode==='deep_water'&&w.airPockets.length===5,'arena failed to flood');
        }
        const tear=dest.onEnter?.find(s=>s.do==='voidCrack');
        if(tear){
          const cracks=w.arenaSinks.get(a.id)?.cracks??[];
          if(unmade&&!before)check(cracks.every(p=>p.lining==='sulfurVent'),'missing sulfur vent lining');
          check(cracks.length>0&&cracks.every(p=>w.walk.regionAt(p.x,p.y)==='void'),'graves or pits missing');
        }
        if(act==='tide')check(w.arenaSinks.get(a.id)?.mode==='ground','barrow did not collapse');
        if(ward)check(a.untargetable&&a.aiWardTag===ward.tag,'missing ward');
        if(blink)check(Math.hypot(origin.x-arrival.x,origin.y-arrival.y)>30,'blink did not move');
      }
      if(entered!==undefined&&!before){
        edgeMotion??=a.tellMotion?.find(e=>e.row===slot(part)&&e.to===1);
        if(previousPart)exitMotion??=a.tellMotion?.find(e=>e.row===slot(previousPart)&&e.to===0);
      }
      if(entered!==undefined&&ward&&!wardFell&&i>=entered+lastSlay&&!a.aiWardTag){
        wardFell=true;
        marks.push({label:'Last guardian falls',seconds:(entered+lastSlay)/60});
        approach(a);
      }
      if(tide&&entered!==undefined&&!raised){
        const dead=w.actors.filter(b=>!beforeBodies.has(b)&&b.defId==='zombie'&&b.noBounty);
        if(dead.length){check(dead.length===4,'incomplete tide');raised=dead;
          marks.push({label:'Four dead rise',seconds:i/60});}
      }
      if(maw&&!before&&entered!==undefined){
        if(i-entered<143)check(!w.airPockets.length&&w.walk.regionAt(shore.x,shore.y)===shoreKind,'terrain changed before the jaw rose');
        if(i-entered===146){
          const net=window.arenaReviewNet;net.applySnapshot(previewGuest,structuredClone(net.serializeSnapshot(w,1)));
          check([w,previewGuest].every(v=>v.walk.regionAt(shore.x,shore.y)==='air_pocket'&&v.airPockets.length===5&&!v.arenaFloorUpdates.at(-1).rise),'mouth failed to settle on both peers');
        }
      }
      if(winter&&entered!==undefined){
        if(act==='still'&&i-entered===14&&keepers.length)approach(keepers[0]);
        if(winterFloor&&i-entered===86){
          const f=w.arenaSinks.get(a.id),q=act==='freeze'?{x:f.anchor.x+f.radius-50,y:f.anchor.y+16}:{x:f.cracks[0].x-f.cracks[0].r-30,y:f.cracks[0].y};
          p.pos=w.findFreeSpot(q,p.radius,p.tier);
        }
      }
      if(unmade&&!echo&&entered!==undefined){
        const meteors=w.zones.filter(z=>z.caster===a&&z.inst.def.id==='magma_glob'&&z.meteor&&!z.exploded);
        if(volleyTick===undefined&&meteors.length===16){
          if(!before){const view=window.arenaReviewNet.serializeSnapshot(w,1).skillFields.filter(f=>f.forecastFx==='world:fallingBrimstone');check(view.length===16&&view.every(f=>f.radius===82&&[1,1.5].includes(f.delay0)),'guest forecast or fuse mismatch');}
          volleyTick=i;marks.push({label:'Two brimstone rings forecast',seconds:i/60});}
        if(volleyTick!==undefined&&meteors.length===0)volleyCleared=true;
        if(!before&&w.flashes.some(f=>f.fx==='world:brokenBrimstone'&&f.radius===82))brimstoneImpact=true;
      }
      if(i%3)continue;
      const since=entered===undefined?-100:i-entered,focusMix=ease((since-13)/32);
      const wideFocus=origin??a.pos,wideMid=blink&&arrival?{x:(wideFocus.x+arrival.x)/2,y:(wideFocus.y+arrival.y)/2}:wideFocus;
      const travel=blink?ease((since-7)/17):1;
      const x0=wideFocus.x+(wideMid.x-wideFocus.x)*travel,y0=wideFocus.y+(wideMid.y-wideFocus.y)*travel;
      const bodySpan=tide&&since>290 ? Math.max(152,a.radius*7.7)+590*ease((since-290)/47) : wide+(Math.max(152,a.radius*7.7)-wide)*focusMix;
      const floor=flooded&&entered!==undefined?w.arenaSinks.get(a.id):null;
      const overview=floor?ease((since-9)/15)*(1-ease((since-38)/19)):0;
      let span=maw?mawRadius*3.95:bodySpan+(floor?floor.radius*3.25-bodySpan:0)*overview;
      const at={x:x0+(a.pos.x-x0)*focusMix,y:y0+(a.pos.y-7-y0)*focusMix};
      if(floor){at.x+=(floor.anchor.x-at.x)*overview;at.y+=(floor.anchor.y-at.y)*overview;}
      if(winter&&act==='still'&&since>=10&&since<72&&keepers.length){
        const follow=ease((since-10)/12)*(1-ease((since-46)/25)),site=keepers[0].pos;
        at.x+=(site.x-at.x)*follow;at.y+=(site.y-at.y)*follow;span+=(200-span)*follow;
      }
      if(unmade&&act==='herald'&&since>66&&since<210){
        const vent=w.arenaSinks.get(a.id).cracks[0],pan=ease((since-66)/42)*(1-ease((since-159)/45));
        const shore={x:vent.x-vent.r,y:vent.y};
        p.pos=w.findFreeSpot({x:shore.x-34,y:shore.y},p.radius,p.tier);
        at.x+=(shore.x-at.x)*pan;at.y+=(shore.y-at.y)*pan;span+=(220-span)*pan;
      }
      if(unmade&&!echo&&since>=175){
        const u=ease((since-175)/53),center=w.bossRun.anchor;
        p.pos=w.findFreeSpot({x:center.x-72,y:center.y+12},p.radius,p.tier);
        at.x+=(center.x-at.x)*u;at.y+=(center.y-at.y)*u;span+=(1340-span)*u;
      }
      if(echo&&since>=48&&since<=141&&keepers.length){
        const pan=ease((since-48)/18)*(1-ease((since-115)/26)),site=keepers[0].pos;
        if(since<110)approach(keepers[0]);at.x+=(site.x-at.x)*pan;at.y+=(site.y-at.y)*pan;span+=(215-span)*pan;
      }
      if(winterFloor&&since>65){
        const floor=w.arenaSinks.get(a.id),view=act==='freeze'?{x:floor.anchor.x+floor.radius,y:floor.anchor.y}:floor.cracks[0];
        const pan=ease((since-65)/43);at.x+=(view.x-at.x)*pan;at.y+=(view.y-at.y)*pan;span+=(230-span)*pan;
        if(!before){
          if(act==='freeze')check(floor.lining==='iceShelf'&&w.walk.isWalkable(view.x-45,view.y)&&w.walk.regionAt(view.x+45,view.y)==='void','ice shelf did not mark lost footing');
          else check(floor.cracks.every(p=>p.lining==='crevasse'&&w.walk.regionAt(p.x,p.y)==='void'),'crevasses missed the void cells');
        }
      }
      if(maw){at.x=w.bossRun.anchor.x;at.y=w.bossRun.anchor.y;}
      const resume=seedGlobalRandom(73000+i);
      let tile;try{r.setBaseZoom(Math.min(3,620/span));tile=cam.render(at,span);}finally{resume();}
      tiles.push({tick:i,tile});pairing.camera.push([i,Math.round(at.x),Math.round(at.y),Math.round(span)]);
      if(i===12&&!before)frames.push(cam.still('Before the hit','The preceding act, just before the hit crosses the threshold.',tile));
      if(since>=8&&since<11&&before){
        const label=w.texts.find(v=>v.text===caption);
        check(label&&Math.abs(label.pos.x-at.x)<span*.46&&Math.abs(label.pos.y-at.y)<span*.29,'caption outside frame');
        if(maw){r.setBaseZoom(1.05);original=cam.still('Original call',caption,cam.render(label.pos,540));}
        else original=cam.still('Original call',caption,tile);
      }
      if(!before&&volleyTick!==undefined&&i-volleyTick>=21&&i-volleyTick<24)frames.push(cam.still('Brimstone rings','Seven inner and nine outer impacts are forecast in succession.',tile));
      if(!before&&unmade&&!echo&&since>=130&&since<133)frames.push(cam.still('Sulfur vent',cue,tile));
      if(!before&&echo&&since>=90&&since<93)frames.push(cam.still('An echo emerges',cue,tile));
      if(!before&&since>=12&&since<15)frames.push(cam.still('Transition',cue,tile));
      if(!before&&winter&&act==='still'&&since>=29&&since<32)frames.push(cam.still('A giant takes its footing','Blue blocks rise beneath a frost giant while the living guards hold the ward.',tile));
      if(!before&&winterFloor&&since>=119&&since<122)frames.push(cam.still(act==='freeze'?'At the ice shelf':'Inside the crevasse',cue,tile));
      if(!before&&maw&&[60,108,144].includes(since))frames.push(cam.still(since===60?'The floor parts':since===108?'The jaws surface':'The mouth opens',cue,tile));
      if(!before&&dynast&&[39,81].includes(since))frames.push(cam.still(since===39?'Lid lifting':'Lid open',cue,tile));
      if(!before&&(maw?since>=158&&since<161:since>=27&&since<30)&&flooded){
        const pocket=w.airPockets[0],anchor=w.arenaSinks.get(a.id).anchor;
        check(w.walk.regionAt(pocket.x,pocket.y)==='air_pocket','air pocket not breathable');
        const extent=Math.hypot(pocket.x-anchor.x,pocket.y-anchor.y)+pocket.r;
        const state=seedGlobalRandom(99665);try{
          const swallowed=w.arenaSinks.get(a.id).lining==='gullet';
          const view=swallowed?w.arenaSinks.get(a.id).radius*3.95:extent*3.2;
          r.setBaseZoom(Math.min(3,620/view));
          const overview=cam.still(swallowed?'Inside the Maw':'Flooded arena',swallowed?cue:'The boss keeps its dry dais. Five breathing pockets remain beyond the flooded floor.',cam.render(anchor,view));
          frames.push(overview);
        }finally{state();}
      }
      if(!before&&since>=27&&since<30&&dest.onEnter?.some(s=>s.do==='voidCrack')){
        const pit=w.arenaSinks.get(a.id).cracks[0],inspect=seedGlobalRandom(99666);
        try{const view=pit.r*4.7;r.setBaseZoom(Math.min(3,620/view));
          frames.push(cam.still('At the broken floor',cue,cam.render(pit,view)));}finally{inspect();}
      }
      if(!before&&(maw?since>=175&&since<178:dynast?since>=98&&since<101:winter&&ward?since>=74&&since<77:since>=59&&since<62)){closeShot=cam.still('Established form',cue,tile);frames.push(closeShot);}
      if(!before&&tide&&since>=45&&since<48){
        const bank=w.arenaSinks.get(a.id);
        check(bank?.lining==='barrowBank','burial bank missing');
        const edge={x:bank.anchor.x+bank.radius,y:bank.anchor.y};
        const state=seedGlobalRandom(99668);
        try{r.setBaseZoom(2);frames.push(cam.still('The exposed barrow','Coffin ends protrude from the earth along the collapsed edge.',cam.render(edge,280)));}finally{state();}
      }
      if(!before&&tide&&raised&&since>=382&&since<385)frames.push(cam.still('The unburied rise',cue,tile));
      if(!before&&wardFell&&since>=110&&since<113)frames.push(cam.still('Ward broken','The phase form stays on the boss after the last guardian falls.',tile));
    }
    check(entered!==undefined&&seen.has(caption)===before,'incorrect phase caption');
    if(ward)check(wardFell,'ward survived final keeper '+JSON.stringify([a.aiWardTag,a.untargetable,a.dead,a.leap?.remaining,w.actors.filter(b=>!b.dead&&b.tag===ward.tag).map(b=>b.defId)]));
    if(unmade&&!echo)check(volleyTick!==undefined&&volleyCleared&&(before||brimstoneImpact),'missing two-wave brimstone volley or impact');
    if(tide)check(raised?.length===4,'missing summoned tide');
    check(afterMarks.every(f=>!w.flashes.includes(f)),'arrival continued after settlement');
    if(!before){
      check(edgeMotion&&a.tells[slot(part)]===1&&w.time>=edgeMotion.at+edgeMotion.seconds,'new form did not open and hold');
      if(previousPart)check(exitMotion&&!a.tells[slot(previousPart)],'previous form failed to retract');
      check(closeShot,'missing settled view');
      // Keep the paired movie intact. For the detail plate the player backs off
      // after the hit, allowing impact cues to expire on the same living boss.
      const direction={x:p.pos.x-a.pos.x,y:p.pos.y-a.pos.y};
      const length=Math.hypot(direction.x,direction.y)||1;
      p.pos=w.findFreeSpot({x:a.pos.x+160*direction.x/length,y:a.pos.y+160*direction.y/length},p.radius,p.tier);
      let detail,clearance=-Infinity;
      for(let i=0;i<100;i++){
        tick();if(i<42||i%8||a.dead||a.aiScriptIdx!==index)continue;
        const space=Math.min(...w.actors.filter(b=>b!==a&&!b.dead&&!b.partLink).map(b=>Math.hypot(b.pos.x-a.pos.x,b.pos.y-a.pos.y)-b.radius));
        if(space<clearance)continue;
        clearance=space;
        const span=Math.max(130,a.radius*5.8);
        r.setBaseZoom(Math.min(3,620/span));detail=cam.render(a.pos,span);
      }
      if(detail){
        const portrait=cam.still('After the hit',cue,detail);frames.push(portrait);
        if(!ward&&!flooded)closeShot=portrait;
      }
      if(flooded&&w.arenaSinks.get(a.id)?.lining==='gullet'){
        const floor=w.arenaSinks.get(a.id),anchor=floor.anchor,pocket=w.airPockets[0];
        const start=dest.onEnter.find(s=>s.do==='arenaSink').pockets.radius;
        const net=window.arenaReviewNet,zone=structuredClone(net.serializeZone(w));
        const guest=makeSimWorld('warrior',1988);net.applyZone(guest,zone);
        check(guest.arenaFloorUpdates.some(v=>v.sink?.lining==='gullet'),'joining player missed the lining');
        const t0=w.time;let pulled=false;
        const shove=w.pushActor.bind(w);
        w.pushActor=(target,angle,strength,...rest)=>{
          const toward=(anchor.x-target.pos.x)*Math.cos(angle)+(anchor.y-target.pos.y)*Math.sin(angle);
          if(target===p&&rest[0]===a&&toward*strength>0)pulled=true;
          return shove(target,angle,strength,...rest);
        };
        p.pos=w.findFreeSpot({x:anchor.x+155,y:anchor.y},p.radius,p.tier);
        while(w.time-t0<5&&(!pulled||w.airPockets[0].r>=start))tick();
        check(pulled&&w.airPockets.every(f=>f.surface==='breathingFold'&&f.r<start&&w.walk.regionAt(f.x,f.y)==='air_pocket'),'contraction or inward pull absent');
        net.applySnapshot(guest,structuredClone(net.serializeSnapshot(w,1)));
        check(guest.airPockets[0].r===pocket.r&&guest.arenaFloorUpdates.some(f=>f.sink?.lining==='gullet'&&f.pockets[0].r===pocket.r),'guest missed contraction');
        r.setBaseZoom(2);frames.push(cam.still('A breathing sac contracts','The inflated lobes mark breathable tissue. The maroon tissue beyond the shrinking lip is dangerous.',cam.render(pocket,pocket.r*3.4)));
        slay(a);run(5);
        net.applySnapshot(guest,structuredClone(net.serializeSnapshot(w,2)));
        check([w,guest].every(v=>!v.arenaFloorUpdates.some(f=>f.sink?.lining==='gullet')&&!v.airPockets.length),'lining survived the Maw');
        // Replay an interrupted ascent over deliberately uneven terrain. A death
        // before emergence must leave both the original void and ground intact.
        const next=w.createMonster(monster,14,'enemy');next.pos={...anchor};next.aiAnchor={...anchor};w.actors.push(next);
        const tile={x:anchor.x+190,y:anchor.y};w.walk.fillDisc(tile.x,tile.y,40,'void');
        const opts=dest.onEnter.find(s=>s.do==='arenaSink');w.sinkArena(next,opts);
        const witness=makeSimWorld('warrior',780);net.applyZone(witness,structuredClone(net.serializeZone(w)));
        check(witness.arenaFloorUpdates.at(-1)?.rise,'no warning for late join before cancellation');
        next.dead=true;run(Math.ceil(opts.riseSeconds*60)+4);
        net.applySnapshot(witness,structuredClone(net.serializeSnapshot(w,3)));
        check([w,witness].every(v=>!v.arenaFloorUpdates.at(-1)?.rise&&!v.airPockets.length&&v.walk.regionAt(tile.x,tile.y)==='void'),'cancelled ascent changed footing');
      }
      for(const text of [caption,'Rough Memory','Preformed Memory',...w.shrines.map(s=>s.def.name),...w.altars.map(a=>a.def.name)]){
        check(!painted.has(text),'field-view text painted: '+text);
      }
    }else check(original,'original call missing');
    const motion=cam.pack(tiles,marks);
    const featured=unmade?(echo?'An echo emerges':'Sulfur vent'):maw?'Inside the Maw':winter&&ward?'A giant takes its footing':undefined;
    const featuredIndex=frames.findIndex(f=>f.title===featured);
    return before?{id,original,motion,pairing,paired:true}:{id,name,previousCaption:caption,archiveOwner:monster,relatedCaptions:echo?['the devoured hour, spent']:undefined,frames,defaultFrame:featuredIndex>=0?featuredIndex:frames.indexOf(closeShot),note,motion,pairing,paired:true};
  }finally{if(!before)ink.fillText=fillText;restore();}
}
exports.inspectBatches=(win,base,refresh)=>{
  const rows=require('./sovereign-act-cases.cjs'),filter=process.env.POPUP_REVIEW_CASE;
  const selected=filter?rows.filter(r=>filter.split(',').includes(r.id)):rows;
  if(!selected.length)throw Error('No matching sovereign act');
  return batch.captureEncounters(win,base,refresh,process.argv.includes('--sovereign-acts-before'),selected,encounter);
};
