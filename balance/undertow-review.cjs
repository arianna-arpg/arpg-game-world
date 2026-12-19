// Use the authored rule, death hook, HP threshold or scripted cadence. Before
// and after compare the actual entrances. No historical caption is fabricated.
const batch=require('./combat-popup-batch.cjs');
exports.entry=require('./chamber-review.cjs').entry+`
import {updateAI as wakeAI} from './engine/ai';
import {serializeSnapshot as wakeWire} from './net/snapshot';
window.underReview={wakeAI,wakeWire};`;
const cases=[
 {"unit":"vile_broodmother","when":"onDeath","child":"vile_spawn","count":2,"form":"silkPod","name":"Vile Broodmother · death","note":"A toxic sac splits between slack strands of silk."},
 {"unit":"spider_nest","when":"rules","child":"spiderling","count":2,"form":"spinneret","name":"Spider Nest · summons","note":"Silver spokes unravel from the hatchling’s landing."},
 {"unit":"seep_burrower","when":"rules","ground":"sand","form":"dune","name":"Seep Burrower · sand","note":"Sand combs into ridges along the underground route. The teeth close toward the strike point as the escape window runs out."},
 {"unit":"seep_burrower","when":"rules","ground":"mud","form":"mire","name":"Seep Burrower · mud","note":"Wet clods well up along the underground route. The teeth close toward the strike point as the escape window runs out."},
 {"unit":"seep_burrower","when":"rules","ground":"bog","form":"peat","name":"Seep Burrower · bog","note":"Peat blisters burst along the underground route. The teeth close toward the strike point as the escape window runs out."},
 {"unit":"seep_burrower","when":"rules","ground":"swamp","form":"reed","name":"Seep Burrower · swamp","note":"Broken reed fans part along the underground route. The teeth close toward the strike point as the escape window runs out."},
 {"unit":"rift_maw","when":"rules","child":"ash_whelp","count":2,"form":"ashJaw","name":"Rift Maw · summons","note":"A coal-red cleft spits embers from its hooked jaws."},
 {"unit":"bat_roost","when":"rules","child":"cave_bat","count":2,"form":"belfry","name":"Bat Roost · summons","note":"Leathery wings fold out of a dark roost."},
 {"unit":"viscous_ooze","when":"onDeath","child":"lesser_ooze","count":2,"form":"gelDrop","name":"Viscous Ooze · death","note":"A green drop stretches and ripples into a smaller body."},
 {"unit":"galvanic_ooze","when":"onDeath","child":"galvanic_globule","count":2,"form":"arcDrop","name":"Galvanic Ooze · death","note":"A split globule discharges forked arcs between its poles."},
 {"unit":"amnion_creeper","when":"onDeath","child":"caul_tick","count":2,"form":"skinPeel","name":"Amnion Creeper · death","note":"Translucent skin rolls away in loose ribbons."},
 {"unit":"chrysalid_broodmother","when":"rules","child":"caul_tick","count":2,"form":"clutch","name":"Chrysalid Broodmother · summons","note":"A cluster of veined eggs hatches in quick succession."},
 {"unit":"chrysalid_broodmother","when":"onDeath","child":"amnion_creeper","count":2,"form":"placenta","name":"Chrysalid Broodmother · death","note":"A web of capillaries unknots around each new creeper."},
 {"unit":"birthing_pod","when":"rules","child":"caul_tick","count":2,"form":"umbilical","name":"Birthing Pod · summons","note":"An elastic cord snaps away from a newborn tick."},
 {"unit":"bloodwing_nest","when":"rules","child":"bloodwing","count":2,"form":"redSail","name":"Bloodwing Nest · summons","note":"Blood-red wing membranes fan open and shed droplets."},
 {"unit":"wax_footman","when":"onDeath","child":"wax_pool","count":1,"form":"tallow","name":"Wax Footman · death","note":"A wick gutters into a spreading pool of wax."},
 {"unit":"wax_chandler","when":"onDeath","child":"wax_pool","count":1,"form":"pouredWax","name":"Court Chandler · death","note":"A tilted taper pours hot wax into a pale puddle."},
 {"unit":"chandler_queen","when":"onDeath","child":"wax_pool","count":2,"form":"crownWax","name":"The Chandler-Queen · death","note":"A crown of wicks melts into twin pools."},
 {"unit":"magma_swimmer","when":"rules","ground":"lava","form":"magma","name":"Magma Swimmer · lava","note":"A black crust splits around molten seams along the underground route. The teeth close toward the strike point as the escape window runs out."},
 {"unit":"snow_swimmer","when":"rules","ground":"snowdrift","form":"powder","name":"Snow Swimmer · snowdrift","note":"Powder rises along a cornice along the underground route. The teeth close toward the strike point as the escape window runs out."},
 {"unit":"snow_swimmer","when":"rules","ground":"ice","form":"glacier","name":"Snow Swimmer · ice","note":"Fractures race across a sheet of ice along the underground route. The teeth close toward the strike point as the escape window runs out."},
 {"unit":"quag_gel","when":"onDeath","child":"quag_gelling","count":3,"form":"peatDrop","name":"Quag Gel · death","note":"Silt bubbles lift and burst among reeds."},
 {"unit":"bloat_mother","when":"onDeath","child":"blood_mite","count":5,"form":"pinprick","name":"Bloat Mother · death","note":"A cluster of tiny punctures throws crimson beads outward."},
 {"unit":"scree_shambler","when":"onDeath","child":"scree_skitter","count":2,"form":"screeFlake","name":"Scree Shambler · death","note":"Shale plates lift in a staggered rockfall."},
 {"unit":"wailing_one","when":"rules","child":"gloomling","count":2,"form":"lament","name":"the Wailing One · summons","note":"Echoes draw a hollow face out of deep shadow."},
 {"unit":"sand_wyrm","when":"rules","ground":"sand","form":"dune","name":"Sand Wyrm · sand","note":"Sand combs into ridges along the underground route. The teeth close toward the strike point as the escape window runs out."},
 {"unit":"sand_wyrm","when":"rules","ground":"mud","form":"mire","name":"Sand Wyrm · mud","note":"Wet clods well up along the underground route. The teeth close toward the strike point as the escape window runs out."},
 {"unit":"mire_burrower","when":"rules","ground":"mud","form":"mire","name":"Mire Burrower · mud","note":"Wet clods well up along the underground route. The teeth close toward the strike point as the escape window runs out."},
 {"unit":"gnoll_trapper","when":"rules","child":"jaw_snare","count":1,"form":"snareSet","name":"Gnoll Trapper · summons","note":"Two rows of iron teeth swing open as the trap sets."},
 {"unit":"sarcophagus_warden","when":"onDeath","child":"risen_husk","count":1,"form":"sarcophagus","name":"Sarcophagus Warden · death","note":"A split lid sheds bands of linen."},
 {"unit":"sand_regent","when":"phases","child":"risen_husk","count":2,"life":0.65,"form":"sandGuard","name":"Sand Regent · first guard","note":"A sandstone arch opens around the first guard."},
 {"unit":"sand_regent","when":"phases","child":"risen_husk","count":3,"life":0.3,"form":"lastGuard","name":"Sand Regent · final guard","note":"Three sun crests break out of the dunes with the final guard."},
 {"unit":"muck_sow","when":"onDeath","child":"muck_farrow","count":3,"form":"rooting","name":"Muck Sow · death","note":"Cloven tracks burst from a furrow of dark earth."},
 {"unit":"formic_porter","when":"onDeath","child":"formic_worker","count":2,"form":"gallery","name":"Formic Porter · death","note":"Clay pellets spill from a hexagonal gallery."},
 {"unit":"brood_coiler","when":"rules","child":"marsh_adder","count":2,"form":"shedScale","name":"Brood Coiler · summons","note":"A scale-patterned coil slips out of the reeds."},
 {"unit":"crowfeather_piper","when":"rules","child":"carrion_crow","count":2,"form":"quill","name":"Crowfeather Piper · summons","note":"Black quills fan out from a slash of grey light."},
 {"unit":"ember_shepherd","when":"rules","child":"emberwisp","count":2,"form":"coalSpiral","name":"Ember Shepherd · summons","note":"Charred flakes spiral up a column of fire."},
 {"unit":"blood_cortege","when":"rules","child":"feeding_thrall","count":2,"form":"chalice","name":"Blood Cortege · summons","note":"Paired streams spill out of a blood chalice."},
 {"unit":"season_king","when":"script","child":"sylvan_sapling","count":3,"form":"seasonBud","name":"the Season-King · summons","note":"Petals turn from spring to amber around a new sapling."},
 {"unit":"heartwood_shepherd","when":"rules","child":"sylvan_sapling","count":2,"form":"greenShoot","name":"Heartwood Shepherd · summons","note":"A green shoot uncurls from branching roots."},
 {"unit":"morthessa_unburied","when":"script","child":"barrow_shambler","count":3,"form":"barrow","name":"Morthessa, the Unburied Tide · summons","note":"Bone fingers part the grave soil."},
 {"unit":"first_dynast","when":"script","child":"ushabti_file","count":3,"form":"faience","name":"the First Dynast · summons","note":"Glazed blue and gold plates assemble into a burial servant."},
].flatMap(row=>(row.ground?[false,true]:[false]).map(dodge=>({
 ...row,dodge,name:row.name+(row.ground?(dodge?' · escape':' · impact'):''),
 id:'undertow-'+row.unit.replaceAll('_','-')+'-'+(row.ground?row.ground+(dodge?'-escape':'-impact'):row.form.toLowerCase())
})));
function encounter(row) {
 const {id,unit,name,note,form,ground,before,dodge}=row, {camera,clearing}=window.pairedCombat;
 const {makeSimWorld,seedGlobalRandom}=window.familyReview, {wakeAI,wakeWire}=window.underReview;
 const check=(ok,msg)=>{if(!ok)throw Error(id+' '+msg);};
 const seed=seedGlobalRandom(71611),r=__game.renderer,opt=__game.settings();
 const saved=[r.directorFocus,r.directorCinematic,r.worldOnly,opt.floatKinds,opt.noticeChannels,r.baseZoom];
 try{
   const w=makeSimWorld('warrior',9137),p=w.player;
   w.loadZone('crossroads');w.classClaimNextAt=1e6;p.invulnerable=true;w.meta.xpNeeded=1e8;
   w.actors=w.actors.filter(m=>m===p);w.zone={...w.zone,objective:{kind:'none'}};
   const a=w.createMonster(unit,ground?4:12,'enemy'),at=clearing(w,p,145,[...w.shrines,...w.altars].map(x=>x.pos),320);
   check(at,'no clearing');
   a.tier=p.tier;w.actors.push(a);a.pos={...at};p.pos={x:at.x+120,y:at.y};w.time+=3;
   const brain=a.brain,action=row.when==='onDeath'?brain.onDeath[0]:
     row.when==='phases'?brain.phases.find(x=>x.atLifeFrac===row.life).onEnter[0]:
     row.when==='script'?brain.script[0].cadences[0].actions[0]:brain.rules[0].actions[0];
   check(action&& (ground?action.kinds.includes(ground):action.monster===row.child&&action.count===row.count),'content changed');
   const radius=action.emergeRadius??70,target={...p.pos},ring=action.ring??140;
   if(ground){
     w.doodads=w.doodads.filter(d=>!action.kinds.includes(d.kind));
     for(const pos of [at,target])w.doodads.push({kind:ground,pos:{...pos},radius:61});
   }
   if(row.when==='script'){
     a.aiTargetId=p.id;wakeAI(a,w,1/60);check(a.aiCadenceAt,'script missing');
     w.time=a.aiCadenceAt[0]-.49;
   }
   const issued=[],say=w.text.bind(w);
   w.text=(pos,text,...rest)=>{issued.push(text);return say(pos,text,...rest);};
   let landed,contact,lastCenter,warning,impact,hit,fxFrames=0,born=[],start,spots;
   const burst=w.burstDamage.bind(w);
   w.burstDamage=(pos,size,...args)=>{
     if(!ground||size!==radius)return burst(pos,size,...args);
     check(!contact,'double impact');contact={...pos};
     const life=p.life;p.invulnerable=false;
     try{burst(pos,size,...args);}finally{p.invulnerable=true;}
     hit=p.life<life;
   };
   opt.floatKinds=Object.fromEntries(window.popupBatch.floatKinds().map(k=>[k.id,false]));
   opt.noticeChannels=Object.fromEntries(['civic','world','events','war'].map(k=>[k,false]));
   r.worldOnly=true;r.directorCinematic=true;r.setBaseZoom(2);
   w.flashes=[];w.notices=[];w.texts=[];
   const cam=camera(w,r,before,480,300,true),tiles=[],frames=[];
   let focus={x:at.x+(ground?88:20),y:at.y-6},span=ground?354:Math.max(282,(ring+38)*3.25);
   const draw=i=>{const end=seedGlobalRandom(9500+i);try{return cam.render(focus,span);}finally{end();}};
   for(let i=0;i<4;i++)draw(i);
   const key='world:entry_'+form,old='world:summoned',trip='world:under_'+form+'_';
   const owned=f=>ground?f.fx?.startsWith(trip):f.fx===key;
   for(let i=0;i<180;i++){
     const end=seedGlobalRandom(3850+i);
     try{
       if(i<30)w.time+=1/60;
       else{
         if(i===30){
           a.aiTargetId=p.id;
           if(row.life||unit==='wailing_one')a.life=a.maxLife()*((row.life??.5)-.02);
           if(row.when==='onDeath')w.kill(a,false,p);
           else wakeAI(a,w,1/60);
           if(ground){
             check(a.burrow?.phase==='submerge','did not dive');
             landed={...a.burrow.to};check(Math.hypot(landed.x-target.x,landed.y-target.y)<1,'off target');
           }else{
             born=w.actors.filter(m=>m.noBounty&&m.defId===row.child&&!m.dead);
             check(born.length===row.count,'wrong spawns '+born.length);
             const marks=w.flashes.filter(f=>f.fx===(before?old:key));
             check(marks.length===born.length,'arrival count '+w.flashes.map(f=>f.fx));
             spots=born.map(m=>({...m.pos}));
             check(born.every(m=>marks.some(f=>f.pos.x===m.pos.x&&f.pos.y===m.pos.y&&f.recoveryCueTier===m.tier)),'birth positions');
             if(!before)check(wakeWire(w,1).flashes.filter(owned).length===born.length,'guest arrivals');
             const xs=[at.x,target.x,...spots.map(p=>p.x)],ys=[at.y,...spots.map(p=>p.y)];
             const l=Math.min(...xs),top=Math.min(...ys),rt=Math.max(...xs),b=Math.max(...ys);
             start={x:(l+rt)/2,y:(top+b)/2-7,span:Math.max(204,rt-l+100,(b-top+85)*1.6)};
           }
         }
         if(dodge&&warning!=null)p.pos.x=landed.x+Math.min(1,(i-warning)/27)*(radius+p.radius+14);
         if(i>30)for(const m of w.actors)if(m!==p&&!m.dead)wakeAI(m,w,1/60);
         w.update(1/60);
         if(ground){
           if(a.burrow?.phase==='emerge'){
             if(warning==null)warning=i;
             lastCenter={...a.pos};
             if(!before){
               const active=w.flashes.filter(f=>f.fx===trip+'rise');
               check(active.length===1&&active[0].radius===radius&&active[0].pos.x===lastCenter.x&&active[0].pos.y===lastCenter.y,'missing or duplicated warning '+i);
               if(i===warning)check(wakeWire(w,1).flashes.some(f=>f.fx===trip+'rise'&&f.radius===radius),'guest warning');
             }
           }
           if(contact&&impact==null){
             impact=i;
             check(!a.burrow&&Math.hypot(contact.x-lastCenter.x,contact.y-lastCenter.y)<1&&hit===!dodge,'burst failed '+[hit,dodge,i]);
             if(!before)check(w.flashes.some(f=>f.fx===trip+'break'&&f.radius===radius)&&!w.flashes.some(f=>f.fx===trip+'rise'),'release mismatch');
           }
         }
       }
     }finally{end();}
     if(i%3)continue;
     if(start){
       const q=Math.min(1,(i-30)/21),u=q*q*(3-2*q);
       focus={x:at.x+20+(start.x-at.x-20)*u,y:at.y-6+(start.y-at.y+6)*u};
       const wide=Math.max(282,(ring+38)*3.25);span=wide+(start.span-wide)*u;
     }
     const tile=draw(i);
     if(!before&&w.flashes.some(owned)&&i%6===0){
       const all=w.flashes;let control;
       try{w.flashes=all.filter(f=>!owned(f));control=draw(i);}finally{w.flashes=all;}
       const pixels=c=>c.getContext('2d').getImageData(0,0,480,300).data,one=pixels(tile),other=pixels(control);
       let n=0;for(let j=0;j<one.length;j+=4)if(Math.abs(one[j]-other[j])+Math.abs(one[j+1]-other[j+1])+Math.abs(one[j+2]-other[j+2])>54)n++;
       if(n>48)fxFrames++;
     }
     const k=ground?(i===15?0:i===63?1:warning!=null&&i===Math.ceil((warning+20)/3)*3?2:impact!=null&&i===Math.ceil((impact+5)/3)*3?3:i===177?4:-1):[15,39,54,69,177].indexOf(i);
     if(k>=0)frames.push(cam.still((ground?['Approach','Trail','Warning','Eruption','Aftermath']:['Approach','First motion','Arrival','Settling','Aftermath'])[k],note,tile));
     tiles.push({tile});
   }
   if(ground)check(impact>warning&&Math.abs(impact-warning-33)<=1,'escape window changed '+[impact,warning]);
   check(frames.length===5,'missing frames');
   check(!action.announce||!issued.includes(action.announce),'unexpected caption');
   if(!before)check(fxFrames>2&&!w.flashes.some(owned),'poor contrast or lingering cue '+fxFrames);
   const markers=[{label:name,seconds:.5}];
   if(ground)markers.push({label:'Warning',seconds:warning/60},{label:'Eruption',seconds:impact/60});
   const pairing=JSON.parse(JSON.stringify({at,spots,landed,contact,warning,impact,hit,focus,span}));
   const result={id,paired:true,pairing,motion:cam.pack(tiles,markers)};
   if(before)return {...result,original:frames[ground?2:1]};
   return {...result,name,note,frames,defaultFrame:2,previousCaption:ground?'Shared burrow warning':'Shared summon effect',archiveSites:[],recordedAt:[]};
 }finally{[r.directorFocus,r.directorCinematic,r.worldOnly,opt.floatKinds,opt.noticeChannels]=saved;r.setBaseZoom(saved[5]);seed();}
}
// Rebuild only the old presentation for a comparison recording. Fail closed
// on a changed action instead of silently comparing two copies of current art.
const previous={
  "src/engine/world.ts": [
    [
      "      dustAcc: 0, color: '#c8b070',\n      start:burrowSurface(on.kind), end:burrowSurface(best.kind),\n    };\n    this.flashes.push({fx:worldMoment(burrowMoment(a.burrow.start,'dive')),pos:{...a.pos},\n      recoveryCueTier:a.tier,radius:a.radius*1.75,color:a.burrow.color,life:a.burrow.t,maxLife:a.burrow.t});\n    a.untargetable = true;",
      "      dustAcc: 0, color: '#c8b070',\n    };\n    a.untargetable = true;"
    ],
    [
      "        fx: worldMoment(burrowMoment(b.phase==='submerge'?b.start:b.end,'trail')), recoveryCueTier: a.tier,\n        facing: angleTo(a.pos,b.to),",
      "        fx: worldMoment('burrowDust'), recoveryCueTier: a.tier,"
    ],
    [
      "        b.phase = 'emerge'; b.t = 0.55;\n        this.flashes.push({fx:worldMoment(burrowMoment(b.end,'rise')),burrowOwner:a.id,recoveryCueTier:a.tier,\n          pos:{...a.pos},radius:b.emergeRadius,color:b.color,life:b.t,maxLife:b.t});",
      "        b.phase = 'emerge'; b.t = 0.55; b.dustAcc = 0.1;"
    ],
    [
      "    b.t -= dt;\n    if (b.t > 0) return;",
      "    // Show the full danger zone while the body is committed to emerging.\n    // Short renewals also retire the warning promptly if the burrower disappears.\n    b.t -= dt;\n    if (b.t > 0) {\n      if (b.dustAcc >= 0.08) {\n        b.dustAcc = 0;\n        const life = Math.min(b.t, 0.12);\n        this.flashes.push({ fx: worldMoment('burrowWarning'), recoveryCueTier: a.tier,\n          pos: vec(a.pos.x, a.pos.y), radius: b.emergeRadius, color: b.color, life, maxLife: life });\n      }\n      return;\n    }"
    ],
    [
      "undefined, undefined, worldMoment(burrowMoment(b.end,'break')));",
      "undefined, undefined, mechanicBurst('burrowEruption'));"
    ],
    [
      "        const f = this.flashes[i];\n        if (f.burrowOwner !== undefined) {\n          // Separation can move the buried body after its travel step. Keep\n          // one continuous tell tied to the exact live blast, even on cancel.\n          const owner = this.actorById(f.burrowOwner);\n          if (!owner || owner.dead || owner.burrow?.phase !== 'emerge') continue;\n          f.pos.x = owner.pos.x; f.pos.y = owner.pos.y;\n          f.life = owner.burrow.t;\n        } else f.life -= dt;\n        if (f.life > 0) this.flashes[w++] = f;",
      "        const f = this.flashes[i];\n        f.life -= dt;\n        if (f.life > 0) this.flashes[w++] = f;"
    ]
  ],
  "src/engine/aiActions.ts": [
    ["arrivalActorId: act.fxAnchor === 'summon' || (art && mobileEntries.has(art)) ? m.id : undefined,","arrivalActorId: act.fxAnchor === 'summon' ? m.id : undefined,"],
    [
      "    const art = act.fx === undefined ? resolveEntrance(act.monster,act.entryArt) : undefined;\n    const duration = act.fxDuration ?? (art && ENTRY_SECONDS[art]);",
      "    const duration = act.fxDuration;"
    ],
    [
      "fx: act.fx ?? worldMoment(art ? entryMoment(art) : 'summoned'),",
      "fx: act.fx ?? worldMoment('summoned'),"
    ]
  ]
};
exports.buildPlugins=mode=>!mode.endsWith('-before')?[]:[{
  name:'previous-monster-entrances',enforce:'pre',
  transform(src,id){
    const file=id.split('?')[0].replaceAll('\\','/');
    const key=Object.keys(previous).find(f=>file.endsWith('/'+f));
    if(!key)return;
    src=src.replaceAll('\r\n','\n');
    for(const [after,before] of previous[key]){
      if(src.split(after).length!==2)throw Error('Entrance implementation changed in '+key);
      src=src.replace(after,()=>before);
    }
    return src;
  }
}];
exports.cases=cases;
exports.inspectBatches=(win,dir,refresh)=>{
 const selected=process.env.POPUP_REVIEW_CASE?.split(',');
 return batch.captureEncounters(win,dir,refresh,process.argv.includes('--undertow-before'),cases.filter(c=>!selected||selected.includes(c.id)),encounter);
};
