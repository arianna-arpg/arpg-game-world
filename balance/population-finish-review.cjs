const batch=require('./combat-popup-batch.cjs');
exports.entry=require('./field-dispatch-review.cjs').entry+`
import { MONSTERS as populationMonsters } from './data/monsters';
window.populationMonsters=populationMonsters;`;
exports.buildPlugins=mode=>mode.endsWith('-before')?[{
  name:'original-population-objectives',enforce:'pre',
  transform(src,id){
    if(!id.split('?')[0].replaceAll('\\','/').endsWith('/src/engine/world.ts'))return;
    const body='if (!art) return undefined;';
    if(!src.includes(body))throw Error('Population finish writer moved');
    return src.replace(body,'return undefined;');
  }
}]:[];
const cases=[
 {
  "key": "bone_altar",
  "form": "ossuary",
  "name": "Bone Altar",
  "note": "The brow splits at its sutures. The two halves of the skull and its rune teeth settle into the altar bed.",
  "id": "population-bone-altar",
  "mode": "spawners",
  "line": 74662
 },
 {
  "key": "ember_rift",
  "form": "cinders",
  "name": "Ember Rift",
  "note": "The coal-red throat folds in on itself. The last tongues of flame shorten to a bed of cinders.",
  "id": "population-ember-rift",
  "mode": "spawners",
  "line": 74662
 },
 {
  "key": "breach_scar",
  "form": "scar",
  "name": "Breach Scar",
  "note": "Barbed edges draw a green breach shut from its ends, leaving a dark, stitched scar.",
  "id": "population-breach-scar",
  "mode": "spawners",
  "line": 74662
 },
 {
  "key": "hell_trebuchet",
  "form": "sling",
  "name": "Bale Trebuchet",
  "note": "The throwing arm sinks into the carriage, the sling falls slack and its counterweight comes to rest.",
  "id": "population-hell-trebuchet",
  "mode": "spawners",
  "line": 74662
 },
 {
  "key": "hell_trebuchet",
  "form": "sling",
  "name": "Bale Trebuchet, disarmed",
  "note": "With its throwing arm already broken, only the carriage settles. Its empty axle stays visible.",
  "id": "population-trebuchet-disarmed",
  "mode": "spawners",
  "line": 74662,
  "disarmed": true
 },
 {
  "key": "rime_stone",
  "form": "rime",
  "name": "Rime Stone",
  "note": "The frozen crown cleaves into broad blue slabs that tip outward and settle.",
  "id": "population-rime-stone",
  "mode": "spawners",
  "line": 74662
 },
 {
  "key": "resonant_stone",
  "form": "resonance",
  "name": "Resonant Stone",
  "note": "Three crystal tines ring at different pitches. Their vibrations narrow and the last overtone dies.",
  "id": "population-resonant-stone",
  "mode": "spawners",
  "line": 74662
 },
 {
  "key": "spore_sac",
  "form": "gills",
  "name": "Spore Sac",
  "note": "The cap sags over its gills. A few spent spores peel off and drop close to the husk.",
  "id": "population-spore-sac",
  "mode": "spawners",
  "line": 74662
 },
 {
  "key": "grub_clutch",
  "form": "clutch",
  "name": "Grub Clutch",
  "note": "The empty shells part along their seams and roll apart in the nest.",
  "id": "population-grub-clutch",
  "mode": "spawners",
  "line": 74662
 },
 {
  "key": "corpse_bloom",
  "form": "wilt",
  "name": "Corpse Bloom",
  "note": "The maw closes. Its fleshy petals curl inward and wilt.",
  "id": "population-corpse-bloom",
  "mode": "spawners",
  "line": 74662
 },
 {
  "key": "birthing_pod",
  "form": "caul",
  "name": "Birthing Pod",
  "note": "The caul loses tension, its pleats sag and its feed cords curl back underneath it.",
  "id": "population-birthing-pod",
  "mode": "spawners",
  "line": 74662
 },
 {
  "key": "soul_wellspring",
  "form": "well",
  "name": "Soul Wellspring",
  "note": "Pale streams spiral back down the lip and the well’s light drains away.",
  "id": "population-soul-wellspring",
  "mode": "spawners",
  "line": 74662
 },
 {
  "key": "marrow_midden",
  "form": "ribs",
  "name": "Marrow Midden",
  "note": "A row of pale ribs tips into the soil in sequence, folding the hollow mound flat.",
  "id": "population-marrow-midden",
  "mode": "spawners",
  "line": 74662
 },
 {
  "key": "tick_reliquary",
  "form": "jar",
  "name": "Tick Reliquary",
  "note": "The verdigris lid slips from its seat. The urn opens along a diagonal fracture.",
  "id": "population-tick-reliquary",
  "mode": "spawners",
  "line": 74662
 },
 {
  "key": "formic_burrow",
  "form": "tunnel",
  "name": "Formic Burrow",
  "note": "The earthen lip caves inward in sections until loose dirt covers the tunnel.",
  "id": "population-formic-burrow",
  "mode": "spawners",
  "line": 74662
 },
 {
  "key": "hive_node",
  "form": "comb",
  "name": "Hive Node",
  "note": "Wax partitions buckle in sequence. The brood cells flatten behind the falling shell.",
  "id": "population-hive-node",
  "mode": "spawners",
  "line": 74662
 },
 {
  "key": "cull",
  "form": "quota",
  "name": "Cull quota reached",
  "note": "A hunter’s tally takes its final cut, then the notched stick settles. Other enemies can still be alive.",
  "id": "population-cull",
  "mode": "cull",
  "line": 74550
 },
 {
  "key": "cull",
  "form": "quota",
  "name": "Cull quota, fifteen kills",
  "note": "The fifteenth kill scores the crosscut on the third tally stick. A living bystander keeps fighting.",
  "id": "population-cull-fifteen",
  "mode": "cull",
  "line": 74550,
  "quota": 15
 },
 {
  "key": "clear",
  "form": "allClear",
  "name": "Ground cleared",
  "note": "A small field standard rises where the last counted foe fell and unfurls its pale pennon.",
  "id": "population-clear",
  "mode": "clear",
  "line": 74552
 },
 {
  "key": "bounty",
  "form": "writBook",
  "name": "Final bounty writ",
  "note": "Loose leaves fold into a packet of claimed writs. A wax seal closes the bundle.",
  "id": "population-bounty",
  "mode": "bounty",
  "line": 74845
 }
];
function encounter({id,key,form,name,note,mode,line,before,spawners,disarmed,quota=2}){
  const {camera,arenaStage,originalCaption}=window.pairedCombat,{makeSimWorld,seedGlobalRandom}=window.familyReview;
  const r=__game.renderer,s=__game.settings(),ctx=document.getElementById('game').getContext('2d'),fill=ctx.fillText;
  const saved=[r.directorFocus,r.directorCinematic,r.worldOnly,s.noticeChannels,s.floatKinds],undo=seedGlobalRandom(64688);
  const check=(ok,msg)=>{if(!ok)throw Error(id+' '+msg);};
  try{
    const catalog=window.populationMonsters;
    const shipped=Object.values(catalog).filter(d=>d.spawner);
    check(shipped.every(d=>d.spawnerFinish&&spawners.includes(d.id)),'spawner catalog drift: '+shipped.filter(d=>!spawners.includes(d.id)||!d.spawnerFinish).map(d=>d.id));
    const w=makeSimWorld('warrior',64688),p=w.player,home=w.zone.id;
    const zone=w.devMintTileset('grassland',0,3,{seed:54155});
    w.loadZone(home);w.caveReturn=null;w.caveStack=[];
    const obj=mode==='spawners'?{kind:mode,spawnerId:key,count:[2,2]}:
      mode==='bounty'?{kind:mode,count:[2,2]}:mode==='cull'?{kind:'clear',need:quota}:{kind:'clear',all:true};
    w.zoneMap[zone].objective=obj;w.zoneMemory.delete(zone);w.completedObjectives.delete(zone);w.loadZone(zone);
    check(!w.objectiveDone,'already done');
    p.invulnerable=true;w.meta.xpNeeded=1e8;
    const members=mode==='spawners'?w.actors.filter(a=>!a.dead&&a.defId===key):
      mode==='bounty'?w.actors.filter(a=>!a.dead&&a.tag==='bounty_mark'):w.actors.filter(a=>!a.dead&&w.objectiveCountable(a));
    check(members.length>=2,'missing minted population '+members.length);
    const [first,subject]=members,stage=arenaStage(w),ground=(x,y,radius)=>w.findFreeSpot(w.clampPos({x:stage.x+x,y:stage.y+y},radius),radius);
    w.actors=w.actors.filter(a=>a===p||a===first||a===subject);
    subject.pos=ground(-7,0,subject.radius);first.pos=ground(-135,38,first.radius);
    p.pos=ground(42,24,p.radius);let bystander;
    if(mode!=='clear'){bystander=w.createMonster('zombie',3,'enemy');bystander.pos=ground(87,-36,bystander.radius);w.actors.push(bystander);}
    const skill=p.skills.find(k=>k?.def.baseDamage)??p.skills.find(Boolean),fx='world:fieldFinish_'+form;
    const strike=a=>{
      p.aimPos={...a.pos};p.facing=Math.atan2(a.pos.y-p.pos.y,a.pos.x-p.pos.x);
      for(let j=0;j<16&&!a.dead;j++)w.resolveHit(p,skill,a,1,0,{physical:1e7},true);
      check(a.dead,'hit did not kill '+a.defId);
    };
    for(let i=2;mode==='cull'&&i<quota;i++){
      const quarry=w.createMonster('zombie',3,'enemy');quarry.pos={...first.pos};w.actors.push(quarry);strike(quarry);
    }
    strike(first);for(let j=0;j<4;j++)w.update(1/60);
    check(!w.objectiveDone&&!w.flashes.some(f=>f.fx===fx),'early completion');
    if(mode==='cull')check(w.cull?.kills===quota-1,'lost first tally');
    if(key==='hell_trebuchet'){
      const arm=subject.partActors?.find(a=>!a.dead&&a.defId==='trebuchet_arm');
      check(arm,'missing live throwing arm');
      if(disarmed){strike(arm);w.update(1/60);check(!subject.dead&&subject.aiSkillBans?.has('hellshot_volley')&&!w.objectiveDone,'disarm failed');}
    }
    const anchor={...subject.pos},focus={x:anchor.x+4,y:anchor.y-4},span=mode==='spawners'?218:248;
    const issued=[],ink=new Set(),speak=w.text.bind(w);
    w.text=(at,txt,...args)=>{issued.push({txt,kind:args[2]});return speak(at,txt,...args);};
    ctx.fillText=function(txt,...args){ink.add(txt);return fill.call(this,txt,...args);};
    s.floatKinds=Object.fromEntries(window.popupBatch.floatKinds().map(k=>[k.id,before]));
    s.noticeChannels=Object.fromEntries(['civic','world','events','war'].map(k=>[k,before]));
    r.directorCinematic=true;r.worldOnly=true;r.setBaseZoom(2);
    const cam=camera(w,r,before,480,300,true),draw=i=>{const state=seedGlobalRandom(9913+i);try{return cam.render(focus,span);}finally{state();}};
    w.flashes=[];w.notices=[];w.texts=[];for(let j=0;j<8;j++)draw(j);
    const label=mode==='spawners'?'Spawners destroyed!':mode==='bounty'?'Every writ is claimed!':w.zone.name+(mode==='cull'?' culled!':' cleared!');
    const xp='+'+(40+w.zone.level*30)+' xp',caption=label+' '+xp,frames=[],tiles=[];
    let original,birth=-1,seen=0,deathAt;
    for(let i=0;i<=222;i++){
      const state=seedGlobalRandom(55491+i);
      try{if(i===36){strike(subject);deathAt={...subject.pos};}w.update(1/60);}finally{state();}
      const art=w.flashes.filter(f=>f.fx===fx);
      if(w.objectiveDone&&birth<0){
        birth=i;check(subject.dead&&w.completedObjectives.has(zone),'not banked');
        if(bystander)check(!bystander.dead,'remaining ordinary enemy died');
        check(before?issued.some(e=>e.txt===caption):issued.some(e=>e.txt===xp&&e.kind==='xp'),'XP/caption mismatch '+JSON.stringify(issued));
        if(!before){
          check(art.length===1,'expected one finish');
          const wire=window.odysseyCourse.campaignPacket(w,1).flashes.find(f=>f.fx===fx);
          check(wire&&Math.hypot(wire.p[0]-deathAt.x,wire.p[1]-deathAt.y)<1,'misplaced remote finish');
          if(mode==='cull')check(wire.objectiveQuota===quota,'incorrect notch count');
          if(mode==='spawners')check(wire.apparitionBody?.look===subject.look&&wire.apparitionBody.radius===subject.radius,'lost body skin');
          if(key==='hell_trebuchet')check((wire.apparitionBody.parts?.length??0)===(disarmed?0:1),'restored or lost a machine part');
          if(mode==='bounty')check(!w.flashes.some(f=>f.fx==='world:fieldStudy_bounty'&&Math.hypot(f.pos.x-deathAt.x,f.pos.y-deathAt.y)<1)
            &&w.newsLog.some(n=>n.text.includes(subject.name)),'duplicate writ or missing history');
        }else check(!art.length,'new finish in baseline');
      }
      if(i%3)continue;
      ink.clear();const tile=draw(i);
      if(before&&birth>=0){originalCaption(r,s,w,tile,focus,span,false,caption,ink);if(!original&&ink.has(caption))original=cam.still('Original objective message',caption,tile);}
      if(!before){
        check(!issued.some(e=>e.txt.includes(label))&&!ink.has(caption),'completion narration returned');
        if(art.length&&i%12===0){
          const all=w.flashes;let control;try{w.flashes=all.filter(f=>f.fx!==fx);control=draw(i);}finally{w.flashes=all;}
          const bytes=c=>c.getContext('2d').getImageData(0,0,480,300).data,a=bytes(tile),b=bytes(control);let n=0;
          for(let j=0;j<a.length;j+=4)if(Math.max(Math.abs(a[j]-b[j]),Math.abs(a[j+1]-b[j+1]),Math.abs(a[j+2]-b[j+2]))>20)n++;
          if(n>90)seen++;
        }
      }
      const title=({0:'Last target standing',54:'The killing blow',84:'Resolution',120:'Settling',222:'Aftermath'})[i];
      if(title)frames.push(cam.still(title,note,tile));tiles.push({tile});
    }
    check(birth===36&&(before?original:seen>=3&&!w.flashes.some(f=>f.fx===fx)),'timing or readability '+JSON.stringify({birth,seen,remaining:w.livingSpawners().map(a=>a.defId),issued}));
    const pairing={zone,focus,span,deathAt,birth,target:subject.defId},motion=cam.pack(tiles,[{label:name,seconds:birth/60}]);
    if(before)return{id,paired:true,pairing,motion,original};
    const sites=[{file:'src/engine/world.ts',line}];
    return{id,paired:true,pairing,motion,name,note,previousCaption:caption,defaultFrame:2,frames,archiveSites:sites,recordedAt:sites,archiveOwner:id};
  }finally{ctx.fillText=fill;[r.directorFocus,r.directorCinematic,r.worldOnly,s.noticeChannels,s.floatKinds]=saved;undo();}
}
exports.inspectBatches=(win,dir,refresh)=>{
  const ids=process.env.POPUP_REVIEW_CASE?.split(','),spawners=cases.filter(c=>c.mode==='spawners').map(c=>c.key);
  return batch.captureEncounters(win,dir,refresh,process.argv.includes('--population-finish-before'),cases.filter(c=>!ids||ids.includes(c.id)).map(c=>({...c,spawners})),encounter);
};
