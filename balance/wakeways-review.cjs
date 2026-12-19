// Original news and text-off recordings of the same native world transitions.
const batch=require('./combat-popup-batch.cjs');
const cases=[
  {"id":"wake-gorehorn-bolt","kind":"hunt","monster":"wilds_behemoth","phase":0,"key":"gorehornHooves","name":"Gorehorn · breaking cover · pursuit","note":"Turf breaks away from the front hooves in two short bursts.","line":15428},
  {"id":"wake-gorehorn-plough","kind":"hunt","monster":"wilds_behemoth","phase":1,"key":"gorehornFurrows","name":"Gorehorn · ploughing retreat · pursuit","note":"Two heavy furrows peel back under the charging shoulders.","line":15428},
  {"id":"wake-chimera-break","kind":"hunt","monster":"hunt_chimera","phase":0,"key":"chimeraSpoor","name":"Chimera · threefold retreat · pursuit","note":"Three wakes divide into claw marks, a curling horn and a forked tongue.","line":15428},
  {"id":"wake-chimera-cinder","kind":"hunt","monster":"hunt_chimera","phase":1,"key":"chimeraCinders","name":"Chimera · burning flank · pursuit","note":"Uneven jets of cinder peel away from the burning flank.","line":15428},
  {"id":"wake-knucker-uncoil","kind":"hunt","monster":"hunt_knucker","phase":0,"key":"knuckerScales","name":"Knucker · uncoiling · pursuit","note":"Loose scales spiral out along the Knucker’s body.","line":15428},
  {"id":"wake-knucker-wake","kind":"hunt","monster":"hunt_knucker","phase":1,"key":"knuckerWake","name":"Knucker · deep-water flight · pursuit","note":"A broad wake splits into two curling banks of foam.","line":15428},
  {"id":"wake-barghest-vanish","kind":"hunt","monster":"hunt_barghest","phase":0,"key":"barghestSoot","name":"Barghest · shadow flight · pursuit","note":"The hound slips into a rolling mantle of soot.","line":15428},
  {"id":"wake-barghest-wide","kind":"hunt","monster":"hunt_barghest","phase":1,"key":"barghestRake","name":"Barghest · wide retreat · pursuit","note":"Three pale claw cuts sweep down each side of the hound.","line":15428},
  {"id":"wake-barghest-limp","kind":"hunt","monster":"hunt_barghest","phase":2,"key":"barghestDrag","name":"Barghest · limping retreat · pursuit","note":"One side kicks up ash while a trailing paw drags along the other.","line":15428},
  {"id":"wake-wendigo-withdraw","kind":"hunt","monster":"hunt_wendigo","phase":0,"key":"wendigoDigits","name":"Wendigo · hungry retreat · pursuit","note":"Long, jointed fingers open and draw back into the run.","line":15428},
  {"id":"wake-wendigo-gaunt","kind":"hunt","monster":"hunt_wendigo","phase":1,"key":"wendigoGouges","name":"Wendigo · gaunt retreat · pursuit","note":"Ice sparks fly from the ends of three bone-deep gouges.","line":15428},
  {"id":"wake-roc-high-wind","kind":"hunt","monster":"hunt_roc","phase":0,"key":"rocDownwash","name":"Roc · high wind · pursuit","note":"Two feather fans open and sweep back together.","line":15428},
  {"id":"wake-roc-broken-wing","kind":"hunt","monster":"hunt_roc","phase":1,"key":"rocBrokenQuills","name":"Roc · broken wingbeat · pursuit","note":"One fan folds short and a broken feather tumbles off the injured side.","line":15428},
  {"id":"wake-draugr-barrow","kind":"hunt","monster":"hunt_draugr","phase":0,"key":"draugrHeel","name":"Draugr Colossus · return to the barrow · pursuit","note":"Two lengths of cold chain pull taut and break away behind the heels.","line":15428},
  {"id":"wake-first-dock","key":"dock","kind":"first","name":"First dock","note":"A two-sailed boat takes the wind above the dock.","line":7047},
  {"id":"wake-first-cove","key":"cove","kind":"first","name":"First cove","note":"A turquoise shore boat raises its sail and dips an oar.","line":7047},
  {"id":"wake-first-haven","key":"haven","kind":"first","name":"First haven","note":"A beacon rises on a rocky spit and sweeps the water.","line":7047},
  {"id":"wake-first-ferry","key":"ferry","kind":"first","name":"River of Souls","note":"A ferryman gathers four soul lights into a spectral skiff.","line":7059},
  {"id":"wake-landing-besieged","kind":"quay","port":"landing","key":"besieged","rig":"hawser","name":"Landing · besieged","note":"Shutters close beneath a siege pennant and a braided hawser bars the counter.","line":28245},
  {"id":"wake-landing-fallen","kind":"quay","port":"landing","key":"fallen","rig":"hawser","name":"Landing · fallen","note":"The roof splits, embers rise and a braided hawser hangs loose.","line":28248},
  {"id":"wake-harbortown-besieged","kind":"quay","port":"harbortown","key":"besieged","rig":"chain","name":"Harbor town · besieged","note":"Shutters close beneath a siege pennant and an iron chain bars the counter.","line":28245},
  {"id":"wake-harbortown-fallen","kind":"quay","port":"harbortown","key":"fallen","rig":"chain","name":"Harbor town · fallen","note":"The roof splits, embers rise and an iron chain hangs loose.","line":28248},
  {"id":"wake-freeport-besieged","kind":"quay","port":"freeport","key":"besieged","rig":"boom","name":"Freeport · besieged","note":"Shutters close beneath a siege pennant and a striped boom bars the counter.","line":28245},
  {"id":"wake-freeport-fallen","kind":"quay","port":"freeport","key":"fallen","rig":"boom","name":"Freeport · fallen","note":"The roof splits, embers rise and a striped boom hangs loose.","line":28248},
  {"id":"wake-pier-rift","kind":"pier","key":"rift","instance":"-5_-7","index":3,"name":"Pale Ferry · rift","note":"On a resumed voyage, spirits cross to a newly surveyed landing. A violet seam opens between twin basalt plates.","line":66372},
  {"id":"wake-pier-steppes","kind":"pier","key":"steppes","instance":"-7_-8","index":3,"name":"Pale Ferry · steppes","note":"On a resumed voyage, spirits cross to a newly surveyed landing. Grass leans into the wind beyond the last board.","line":66372},
  {"id":"wake-pier-warfront","kind":"pier","key":"warfront","instance":"-8_-8","index":0,"name":"Pale Ferry · warfront","note":"On a resumed voyage, spirits cross to a newly surveyed landing. Two pennants cross behind a raised shield.","line":66372},
  {"id":"wake-pier-volcanic","kind":"pier","key":"volcanic","instance":"-8_-8","index":2,"name":"Pale Ferry · volcanic","note":"On a resumed voyage, spirits cross to a newly surveyed landing. A basalt vent throws sparks as lava runs down its sides.","line":66372},
  {"id":"wake-pier-flesh","kind":"pier","key":"flesh","instance":"-8_-8","index":6,"name":"Pale Ferry · flesh","note":"On a resumed voyage, spirits cross to a newly surveyed landing. The lobes of a red heart close around a bright pulse.","line":66372},
  {"id":"wake-pier-caul","kind":"pier","key":"caul","instance":"-7_-8","index":1,"name":"Pale Ferry · caul","note":"On a resumed voyage, spirits cross to a newly surveyed landing. Three eggs move under the silken skin of a pod.","line":66372},
  {"id":"wake-pier-durance","kind":"pier","key":"durance","instance":"-8_-8","index":3,"name":"Pale Ferry · durance","note":"On a resumed voyage, spirits cross to a newly surveyed landing. Twin chains lower a prison lock onto the dock.","line":66372},
  {"id":"wake-pier-grave","kind":"pier","key":"grave","instance":"-4_-8","index":0,"name":"Pale Ferry · grave","note":"On a resumed voyage, spirits cross to a newly surveyed landing. Two ghost lights kindle beside the central headstone.","line":66372},
  {"id":"wake-dock-loose","kind":"hoist","key":"cancel","name":"Dock · interrupted cast-off","note":"The sail rises while the hero waits, then folds back as movement interrupts departure."},
  {"id":"wake-dock-underway","kind":"hoist","key":"cast","name":"Dock · leaving port","note":"The hoist completes on the actual sailing timer. The water parts under the departing ship."}
];
function prepare(row,api,check){
  const {kind,key,phase,monster,port,rig,instance,index}=row;
  const {makeSimWorld,makeSkillInstance,SKILLS,wakePlan,wakeInstance,wakePose,wakeClasses,wakeHold,updateAI}=api;
  const hunt=kind==='hunt',river=kind==='pier'||key==='ferry';
  const w=hunt?api.startHuntReview(1907):makeSimWorld('warrior',32751),p=w.player,home=w.zone;
  p.invulnerable=true;
  let fx,caption,target,landing,subject,span=286,hit=0,fire=()=>{},verify=()=>{},tick=()=>w.update(1/60);
  const notice=hunt||kind==='first';
  if(hunt){
    const hf=w.sim.huntField,row=hf.surge().beasts.find(b=>b.defId===monster);
    const zone='crossroads';
    hf.restore({seq:1,hunt:{id:'hunt_review',beastDefId:monster,faction:row.faction,
      lairZoneId:zone,lairCoord:{x:0,y:0},currentZoneId:zone,revealed:true,tracksTotal:1,tracksFound:1,
      lifeFrac:1,phaseIdx:phase-1}});
    w.loadZone(zone);w.spawnHuntBeast(hf.beastIn(zone));
    const a=w.huntBeast;check(a?.tag==='hunt_beast'&&a.aiPhaseIdx===phase-1,'hunt did not resume');
    const radius=a.radius,ph=a.brain.phases[phase],gate=ph.atLifeFrac,open=pos=>!w.pointInSolid(pos.x,pos.y,radius,p.tier)&&(!w.walk||w.walk.isWalkable(pos.x,pos.y));
    let at,score=-Infinity;
    for(let y=270;y<w.arena.h-270;y+=70)for(let x=270;x<w.arena.w-270;x+=70){
      const point={x,y},goal=w.nearestExit(point)?.pos;
      if(!goal||!open(point)||!open({x:x-66,y})||!w.lineOfSight(point,{x:x-66,y},p.tier,p.tier))continue;
      const len=Math.hypot(goal.x-x,goal.y-y);
      if(len<520)continue;
      let free=0;
      for(let j=24;j<=420;j+=24){if(!open({x:x+(goal.x-x)*j/len,y:y+(goal.y-y)*j/len}))break;free++;}
      const quiet=Math.min(360,...w.actors.filter(b=>b!==p&&b!==a&&!b.dead).map(b=>Math.hypot(b.pos.x-x,b.pos.y-y)));
      const s=free*500+quiet+Math.min(1,Math.abs(goal.x-x)/len)*80;
      if(s>score){score=s;at=point;}
    }
    check(at,'no pursuit lane');
    a.pos={...at};a.tier=p.tier;p.pos={x:at.x-66,y:at.y};p.invulnerable=true;

    a.life=a.maxLife()*(gate+.015);subject=a;
    fx='world:huntBreak_'+key;caption='Beast Fleeing';
    hit=18;span=Math.max(305,10.5*radius);
    check(ph.fleeTrack===key,'wrong track');
    fire=()=>{
      check(!a.aiFleeing,'premature retreat');
      p.pos=w.findFreeSpot({x:a.pos.x-a.radius-p.radius-2,y:a.pos.y},p.radius,p.tier);
      const strike=makeSkillInstance(SKILLS.cleave,1);a.es=0;
      for(let n=0;n<10&&a.life>a.maxLife()*gate;n++)w.resolveHit(p,strike,a,1,0,{physical:a.maxLife()*.043},true);
      check(!a.dead&&a.life<=a.maxLife()*gate,'missed phase');
    };
    tick=()=>{
      if(a.aiFleeing){
        const dx=a.pos.x-p.pos.x,dy=a.pos.y-p.pos.y,d=Math.hypot(dx,dy),k=d>90?1/d:0;
        w.applyInputs(new Map([[w.localSeat.id,{dx:dx*k,dy:dy*k,aim:a.pos,held:[],edge:[]}]]),1/60);
      }
      for(const body of [...w.actors])if(body!==p&&!body.dead)updateAI(body,w,1/60);
      w.update(1/60);
    };
    verify=()=>check(a.aiFleeing&&a.aiFleeGoal&&a.aiPhaseIdx===phase,'retreat did not start');
  }else if(river){
    const rid='soul_river_'+(instance??'-8_-8');
    const inst=wakeInstance(rid,w.sim.biomeField.fieldSeed);
    const z=w.mintSoulriverZone({...home,dimension:'underworld'},inst);
    const plan=wakePlan(z.seed,z.size.w,z.size.h,z.layoutParams.dockBiomes);
    if(kind==='first'){
      fx='world:portMark_ferry';
      caption='the River of Souls — board the Pale Ferry; the dead pour this way through every country of the deep';
      fire=()=>{w.loadZone(rid);target={...p.pos};};
      verify=()=>check(w.ledger.soul_river_found,'river discovery');
    }else{
      w.loadZone(rid);
      const d=plan.docks[index],dest=w.zoneMap['soul_dock_'+instance+'_'+index];
      check(dest&&d.landing&&d.biome===key,'wrong landing');
      const lane=w.tracks.find(t=>t.spec.tag==='pale_ferry'),r=lane.riders.find(r=>r.def.carry);
      check(lane.armed,'unarmed ferry');
      let t=w.time;
      for(;t<2.5*lane.periodSec;t+=.1){
        const pose=wakePose(lane,t,r.phase,r.def);
        if(!pose.pending&&pose.paused&&Math.hypot(pose.x-d.pier.x,pose.y-d.pier.y)<3)break;
      }
      check(t<lane.periodSec*2.5,'no stop');
      w.time=t+.21;p.pos={...d.pier};p.tier=0;w.soulriverAcc=2;
      target={x:(d.pier.x+d.apron.x)/2,y:(d.pier.y+d.apron.y)/2-10};span=358;
      fx='world:ferryCall_'+key;caption='the ship calls at '+dest.name;hit=18;landing=d;
      fire=()=>{
        // As in probe_soulriver, a resumed voyage can restore an undiscovered
        // landing. An ordinary fresh load may already have lifted this veil.
        dest.veiled=true;check(!w.surveyed.has(dest.id),'already surveyed');
        w.soulriverAcc=0;
      };
      verify=()=>check(!dest.veiled&&w.surveyed.has(dest.id),'no survey');
    }
  }else{
    let zid;
    if(kind==='quay'){
      const anchor=w.devMintTileset('grassland',0,8,{seed:43557}),z=w.zoneMap[anchor];
      z.harborhold={...wakeHold(wakeClasses[port]),state:key};z.portTier='haven';
      zid=w.devMintTileset('grassland',0,8,{seed:332371,layoutType:'harborcove'});
      const q=w.zoneMap[zid];w.loadZone(home.id);q.kind='port';q.port=true;
      q.portTier='haven';q.holdAnchor=anchor;z.holdPort=zid;w.notarizeRoad(q,z);
      w.ledger.first_port_found=1;
      fx='world:quaySignal_'+rig+'_'+key;
      caption=key==='besieged'?q.name+' waits under a besieged hold — break the siege at the gate to open its counters':
        'the hold above '+q.name+' lies burned — its counters stand shut';
      verify=()=>check(w.zone===q&&z.harborhold.state===key&&!w.actors.some(a=>a.tag?.startsWith('hold_svc:')&&!a.dead),'open counter');
    }else{
      zid=w.devMintTileset('grassland',0,8,{seed:332371,layoutType:'harborcove'});
      const q=w.zoneMap[zid];w.loadZone(home.id);q.port=true;q.portTier=key==='dock'?undefined:key;
      fx='world:portMark_'+key;
      caption='you have found '+(w.seaNameOf(q)??'the sea')+' — the dock casts off, the board knows the water';
      verify=()=>check(w.ledger.first_port_found&&w.doodads.some(d=>d.kind==='dock'),'no dock');
    }
    w.zoneMemory.delete(zid);
    const hoist=kind==='hoist';
    if(hoist){
      w.zoneMap[zid].portTier='cove';w.ledger.first_port_found=1;
      caption='Linger at the dock to cast off…';fx='hoist';span=264;
      verify=()=>check(w.sailHoist>0&&!w.voyage,'no live departure timer');
    }
    fire=()=>{
      w.loadZone(zid);target={x:p.pos.x+(hoist?44:22),y:p.pos.y-22};
      if(hoist)w.localSeat.lastActedAt=-999;
    };
    let frame=0;
    tick=()=>{
      // Keep the hero active on the quay while inspecting the counters.
      // In the two hoist cases let the real dwell run or interrupt it.
      if(!hoist)w.localSeat.lastActedAt=w.time;
      if(hoist&&key==='cancel'&&frame>=34){
        w.applyInputs(new Map([[w.localSeat.id,{dx:-1,dy:0,aim:p.pos,held:[],edge:[]}]]),1/60);
      }
      w.update(1/60);
      if(w.voyage)target={...p.pos};
      frame++;
    };
  }
  if(!hunt)w.classClaimNextAt=1e7;
  w.texts=[];w.notices=[];w.flashes=[];
  const focus=()=>subject?{x:subject.pos.x-12,y:subject.pos.y-5}:target;
  return {w,p,subject,fx,caption,notice,hit,fire,tick,span,focus,verify,landing};
}
exports.entry=require('./ascent-review.cjs').entry+`
import {World as HuntWorld} from './engine/world';
import {buildManifest as huntManifest} from './packages/manifest';
import {makeAccount as huntAccount} from './meta/account';
import {bootSimEngine as huntBoot,classById as huntClass} from './sim/arena';
import {resetActorIdCounter as resetHuntIds} from './engine/actor';
window.startHuntReview=(seed)=>{
  huntBoot();resetHuntIds();
  const account=huntAccount(),manifest=huntManifest(account,seed);
  for(const pack of manifest.packages)pack.enabled=pack.id==='hunt';
  const world=new HuntWorld(account,Object.freeze(manifest));
  world.createPlayer(huntClass('warrior'),{startingCompanions:false});
  world.player.level=14;return world;
};
import {soulriverInstanceOf as wakeInstance,soulriverPlan as wakePlan} from './world/soulriver';
import {trackPose as wakePose} from './engine/tracks';
import {HOLD_CLASSES as wakeClasses,mintHoldState as wakeHold} from './data/harborholds';
window.wakeCourse={prepare:${prepare.toString()},wakeInstance,wakePlan,wakePose,wakeClasses,wakeHold,startHuntReview:window.startHuntReview};`;

// Original gameplay callers only, with the current art, AI, contacts and map.
exports.buildPlugins=mode=>mode.endsWith('-before')?[{
  name:'original-wakeway-captions',enforce:'pre',
  transform(src,id){
    if(id.split('?')[0].replaceAll('\\','/').endsWith('/src/render/vis/painters.ts')){
      const now="    if (world.sailHoist > 0) paintDockHoist(ctx, o.pos.x, o.pos.y, o.radius, world.sailHoist, time);",then="    const sp = !world.clientActionHook && world.zone.port && world.portDock() && Math.hypot(world.player.pos.x-world.portDock().pos.x,world.player.pos.y-world.portDock().pos.y)<=110 ? 'Linger at the dock to cast off…' : null;\n    if (sp) {\n      ctx.textAlign = 'center';\n      ctx.font = 'bold 11px Verdana';\n      ctx.strokeStyle = 'rgba(0,0,0,0.85)';\n      ctx.lineWidth = 3;\n      ctx.strokeText(sp, o.pos.x, o.pos.y - o.radius - 20);\n      ctx.fillStyle = '#9ad0e8';\n      ctx.fillText(sp, o.pos.x, o.pos.y - o.radius - 20);\n    }";
      if(src.split(now).length!==2)throw Error('Dock prompt changed');
      return src.replace(now,then);
    }
    if(!id.split('?')[0].replaceAll('\\','/').endsWith('/src/engine/world.ts'))return;
    src=src.replaceAll('\r\n','\n');
    for(const [current,prior] of [
      ["  private onBeastFleeBegin(actor: Actor, exit: ZoneExit | null, track?: QuarryTrack): void {\n    if (actor.tag !== 'hunt_beast' || !exit) return;\n    this.rememberNews('Beast Fleeing');\n    if (!track) return; // Unprofiled beasts already have the generic launch in onBrainPhaseEnter.\n    const heading = angleTo(actor.pos, exit.pos);\n    const group = 'huntBreak:' + actor.id;\n    this.retireMoments(group);\n    // A zero-gap witness follows the moving body's leading edge, without\n    // replacing its appearance or the prints left on the ground.\n    this.stagedMoment(huntBreak(track), witnessMomentPoint(actor,heading,0), actor.radius,\n      HUNT_BREAKS[track], 1.32, heading, actor.tier, actor.id, group);\n  }","  private onBeastFleeBegin(actor: Actor, _exit: ZoneExit | null): void {\n    if (actor.tag !== 'hunt_beast') return;\n    this.notice('Beast Fleeing', '#d8a83a', 15, 'events');\n  }"],
      ["      this.onBeastFleeBegin(actor, exit, phase.fleeTrack); // Hunt hook (no-op unless it's the beast)","      this.onBeastFleeBegin(actor, exit); // Hunt hook (no-op unless it's the beast)"],
      ["      const seaName = this.seaNameOf(def);\n      if (!this.ledger.first_port_found) {\n        bumpLedger(this.ledger, 'first_port_found');\n        firstPort = true;\n        this.rememberNews(`you have found ${seaName ?? 'the sea'} — the dock casts off, the board knows the water`);\n      }","      const seaName = this.seaNameOf(def);\n      if (!this.ledger.first_port_found) {\n        bumpLedger(this.ledger, 'first_port_found');\n        this.notice(`you have found ${seaName ?? 'the sea'} — the dock casts off, the board knows the water`, '#7fd0ff', 16, 'world');\n      }"],
      ["    if (isSoulriverId(def.id) && !this.ledger.soul_river_found) {\n      bumpLedger(this.ledger, 'soul_river_found');\n      firstRiver = true;\n      this.rememberNews('the River of Souls — board the Pale Ferry; the dead pour this way through every country of the deep');\n    }","    if (isSoulriverId(def.id) && !this.ledger.soul_river_found) {\n      bumpLedger(this.ledger, 'soul_river_found');\n      this.notice('the River of Souls — board the Pale Ferry; the dead pour this way through every country of the deep', '#9fd8ec', 16, 'world');\n    }"],
      ["    if (hold.state === 'open') return;\n    void rand(-10, 10); // Same random draw as the former announcement.\n    const rig = holdClassOf(hold).gateRig ?? 'hawser';\n    const road = this.exits.find(e => e.to === def.holdAnchor);\n    const bearing = road ? angleTo(this.player.pos, road.pos) : -Math.PI/2;\n    const at = witnessMomentPoint(this.player, bearing, 45);\n    this.stagedMoment(quaySignal(rig, hold.state), at, 30, '#e8a050', 2.35, bearing, this.player.tier);","    if (hold.state === 'besieged') {\n      this.text(vec(this.player.pos.x, this.player.pos.y - 106),\n        `${def.name} waits under a besieged hold — break the siege at the gate to open its counters`, '#e8a050', 14);\n    } else if (hold.state === 'fallen') {\n      this.text(vec(this.player.pos.x, this.player.pos.y - 106),\n        `the hold above ${def.name} lies burned — its counters stand shut`, '#e8a050', 14);\n    }"],
      ["          void rand(-10, 10);\n          const shore = shoreOf(atDock.biome);\n          // Join the ferry to this stop's actual apron. Only the survey\n          // transition lights it, never a wild strand or a repeat stop.\n          this.stagedMoment(ferryCall(shore), atDock.pier, Math.hypot(atDock.pier.x-atDock.apron.x,atDock.pier.y-atDock.apron.y),\n            FERRY_SHORES[shore], 2.4, angleTo(atDock.pier,atDock.apron), 0);","          this.text(vec(deck.x, deck.y - 90), `the ship calls at ${dest.name}`, '#9fd8ec', 15);"]
    ]){
      if(src.split(current).length!==2)throw Error('Wakeway source changed: '+current);
      src=src.replace(current,()=>prior);
    }
    return src;
  }
}]:[];

function encounter(row){
  const {id,name,note,before,line}=row, hunt=row.kind==='hunt',seed=hunt?1907:32751;
  const {camera,originalCaption}=window.pairedCombat,{seedGlobalRandom}=window.familyReview;
  const {ground}=window.ascentCourse,{asyncUpload,bakeBudgetMs}=ground;
  const r=__game.renderer,s=__game.settings(),ctx=document.getElementById('game').getContext('2d'),fill=ctx.fillText;
  const saved=[r.directorFocus,r.directorCinematic,r.worldOnly,s.noticeChannels,s.floatKinds];
  const undo=seedGlobalRandom(seed);
  const check=(ok,msg)=>{if(!ok)throw Error(id+' '+msg);};
  try{
    ground.asyncUpload=false;ground.bakeBudgetMs=5000;
    const {w,p,fx,subject,verify,fire,hit,tick,notice,caption,focus,span}=window.wakeCourse.prepare(
      row,{...window.familyReview,...window.wakeCourse,updateAI:window.popupBatch.updateAI},check);
    const ink=new Set(),issued=[];
    for(const kind of ['text','notice']){
      const say=w[kind].bind(w);
      w[kind]=(...args)=>{issued.push(args[kind==='notice'?0:1]);return say(...args);};
    }
    ctx.fillText=function(txt,...args){ink.add(txt);return fill.call(this,txt,...args);};
    s.floatKinds=Object.fromEntries(window.popupBatch.floatKinds().map(k=>[k.id,before]));
    s.noticeChannels=Object.fromEntries(['civic','world','events','war'].map(k=>[k,before]));
    r.directorCinematic=true;r.worldOnly=true;r.setBaseZoom(2);
    const cam=camera(w,r,before,480,300,true),tiles=[],frames=[];
    let born,contact,original,seen=0,tracks=0;
    const draw=i=>{
      const reset=seedGlobalRandom(6328+i);
      try{return cam.render(focus(),span);}finally{reset();}
    };
    // Warm the real world layer at its actual arrival point, without
    // advancing combat. Deterministic draw seeds isolate the comparison.
    for(let i=0;i<310;i++){
      if(i===hit)fire();
      tick();
      if(!i)for(let j=0;j<7;j++)draw(-j);
      const hoist=fx==='hoist';
      const art=hoist?(!before&&w.sailHoist>0?[w.sailHoist]:[]):w.flashes.filter(f=>f.fx===fx);
      if(before)check(!art.length,'unexpected art');
      const due=hunt?subject.aiFleeing:hoist?w.sailHoist>0:i===hit;
      if(born===undefined&&due){
        born=i;contact={...focus()};verify();
        if(!hoist)check(issued.includes(caption)===before,'wrong caption '+issued.join(' '));
        if(!before&&!hoist){
          const wire=window.odysseyCourse.campaignPacket(w,1).flashes.filter(f=>f.fx===fx);
          check(wire.length&&art.length===wire.length,'missing cue on wire');
          if(hunt)check(art[0].arrivalActorId===subject.id&&wire[0].arrivalActorId===subject.id,'wrong body');
        }
      }
      if(hunt&&w.flashes.some(f=>f.fx==='world:'+row.key))tracks++;
      if(i%3)continue;
      ink.clear();const tile=draw(i);
      if(before&&born!==undefined){
        if(!hoist)originalCaption(r,s,w,tile,focus(),span,notice,caption,ink);
        if(!original&&ink.has(caption))original=cam.still('Original popup',caption,tile);
      }
      if(!before){
        check(!issued.includes(caption)&&!ink.has(caption),'old text survived');
        if(art.length&&i%6===0){
          const all=w.flashes;let control;
          const level=w.sailHoist;
          try{w.sailHoist=hoist?0:level;w.flashes=all.filter(f=>f.fx!==fx);control=draw(i);}
          finally{w.flashes=all;w.sailHoist=level;}
          const bytes=c=>c.getContext('2d').getImageData(0,0,480,300).data,a=bytes(tile),b=bytes(control);let n=0;
          for(let j=0;j<a.length;j+=4)if(Math.max(Math.abs(a[j]-b[j]),Math.abs(a[j+1]-b[j+1]),Math.abs(a[j+2]-b[j+2]))>20)n++;
          if(n>70)seen++;
        }
      }
      const elapsed=born===undefined?-1:i-born;
      if(i===0)frames.push(cam.still(hit?'Approach':'Arrival',note,tile));
      const sample=hunt?[15,33,54,93]:hoist?[12,30,48,93]:[30,69,96,153];
      if(elapsed>=0)for(let k=0;k<sample.length;k++){
        if(elapsed>=sample[k]&&elapsed<sample[k]+3)frames.push(cam.still(['Onset','Formation','Release','Aftermath'][k],note,tile));
      }
      tiles.push({tile});
      if(elapsed>=sample[3])break;
    }
    check(born!==undefined&&frames.length===5&&(!hunt||tracks>5),'missing phase or prints');
    check(before?original:seen>=4&&!w.flashes.some(f=>f.fx===fx),'timing or visibility '+JSON.stringify({born,seen}));
    if(fx==='hoist')check(!!w.voyage===(row.key==='cast')&&!w.sailHoist,'departure mismatch');
    else if(!hunt)check(!w.voyage,'sailed away');
    const pairing={seed,contact,zone:w.zone.id,born,span,end:{...p.pos},...(subject?{subject:subject.pos}:{})};
    const motion=cam.pack(tiles,[{label:name,seconds:born/60}]);
    if(before)return{id,paired:true,pairing,motion,original};
    // The dock prompt was drawn directly on the canvas. Only indexed popup sites have archive owners.
    const sites=line?[{file:'src/engine/world.ts',line}]:[];
    return{id,paired:true,pairing,motion,name,note,previousCaption:caption,defaultFrame:2,frames,archiveSites:sites,recordedAt:line?sites:[{file:'src/render/vis/painters.ts',line:2847}],archiveOwner:line?id:undefined};
  }finally{Object.assign(ground,{asyncUpload,bakeBudgetMs});ctx.fillText=fill;[r.directorFocus,r.directorCinematic,r.worldOnly,s.noticeChannels,s.floatKinds]=saved;undo();}
}
exports.inspectBatches=(win,dir,refresh)=>{
  const ids=process.env.POPUP_REVIEW_CASE?.split(',');
  return batch.captureEncounters(win,dir,refresh,process.argv.includes('--wakeways-before'),
    cases.filter(c=>!ids||ids.includes(c.id)),encounter);
};


if(require.main===module){
  const assert=require('node:assert/strict');
  const {makeSimWorld,bootSimEngine:huntBoot,classById:huntClass}=require('../src/sim/arena');
  const {World:HuntWorld}=require('../src/engine/world');
  const {makeAccount:huntAccount}=require('../src/meta/account');
  const {buildManifest:huntManifest}=require('../src/packages/manifest');
  const {resetActorIdCounter:resetHuntIds}=require('../src/engine/actor');
  const {seedGlobalRandom}=require('../src/sim/rng');
  const {SKILLS}=require('../src/data/skills');
  const {makeSkillInstance}=require('../src/engine/skills');
  const {updateAI}=require('../src/engine/ai');
  const {soulriverInstanceOf:wakeInstance,soulriverPlan:wakePlan}=require('../src/world/soulriver');
  const {trackPose:wakePose}=require('../src/engine/tracks');
  const {HOLD_CLASSES:wakeClasses,mintHoldState:wakeHold}=require('../src/data/harborholds');
  const startHuntReview=(seed)=>{
  huntBoot();resetHuntIds();
  const account=huntAccount(),manifest=huntManifest(account,seed);
  for(const pack of manifest.packages)pack.enabled=pack.id==='hunt';
  const world=new HuntWorld(account,Object.freeze(manifest));
  world.createPlayer(huntClass('warrior'),{startingCompanions:false});
  world.player.level=14;return world;
};

  const api={makeSimWorld,startHuntReview,makeSkillInstance,SKILLS,updateAI,wakePlan,wakeInstance,wakePose,wakeClasses,wakeHold};
  const base=exports.buildPlugins('--wakeways-before')[0].transform(
    require('node:fs').readFileSync('src/engine/world.ts','utf8'),'/src/engine/world.ts');
  assert.ok(base.includes("this.notice('Beast Fleeing'"));
  const {HUNT_BREAKS,FERRY_SHORES}=require('../src/data/wakeways');
  for(const [kind,defs] of [['hunt',HUNT_BREAKS],['pier',FERRY_SHORES]])
    assert.deepEqual(new Set(cases.filter(c=>c.kind===kind).map(c=>c.key)),new Set(Object.keys(defs).filter(s=>s!=='strand')));
  let ok=0;
  for(const row of cases){
    const reset=seedGlobalRandom(row.kind==='hunt'?1907:32751);
    const check=(b,msg)=>assert.ok(b,row.id+' '+msg);
    try{
      const {w,fx,hit,tick,verify,fire,caption,subject,landing}=prepare(row,api,check);
      let birth;
      for(let i=0;i<270;i++){
        if(i===hit)fire();
        tick();
        const mark=fx==='hoist'?w.sailHoist:w.flashes.find(f=>f.fx===fx);
        if(mark&&birth===undefined){
          birth=i;verify();
          if(subject)check(mark.arrivalActorId===subject.id,'wrong owner');
          if(landing)check(Math.abs(mark.radius-Math.hypot(landing.pier.x-landing.apron.x,landing.pier.y-landing.apron.y))<.1,'pier length');
        }
        check(!w.notices.some(n=>n.text===caption)&&!w.texts.some(n=>n.text===caption),'old caption');
        if(birth!==undefined&&i>birth+155){check(!mark,'did not fade');break;}
      }
      if(fx==='hoist')check(!!w.voyage===(row.key==='cast'),'cast off outcome');
      check(birth>=hit,'missing '+fx+' '+w.flashes.slice(0,3).map(f=>f.fx));
      if(landing){
        w.updateSoulriver(10);check(!w.flashes.some(f=>f.fx===fx),'repeat call');
        const z=w.zone,plan=wakePlan(z.seed,z.size.w,z.size.h,z.layoutParams.dockBiomes);
        const wild=plan.docks.find(d=>!d.landing);
        const tr=w.tracks.find(t=>t.spec.tag==='pale_ferry'),hull=tr.riders.find(r=>r.def.carry);
        let tested=false;
        for(let t=w.time+.1;t<w.time+tr.periodSec*2.5;t+=.1){
          const pose=wakePose(tr,t,hull.phase,hull.def);
          if(pose.pending||!pose.paused||Math.hypot(pose.x-wild.pier.x,pose.y-wild.pier.y)>3)continue;
          w.time=t;w.player.pos={...wild.pier};w.updateSoulriver(10);tested=true;break;
        }
        check(tested&&!w.flashes.some(f=>f.fx?.startsWith('world:ferryCall_')),'false wild landing');
      }
      ok++;
    }catch(e){console.error('FAIL',row.id,e.stack.split('\n').slice(0,3).join(' '));}
    finally{reset();}
  }
  console.log('PASS',ok,'of',cases.length,'native retreat, landfall and ferry calls');
  assert.equal(ok,cases.length);
}
