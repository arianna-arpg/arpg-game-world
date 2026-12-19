const batch = require('./combat-popup-batch.cjs');
exports.entry = require('./field-dispatch-review.cjs').entry;
exports.buildPlugins = mode => mode.endsWith('-before') ? [{
  name:'archived-field-finishes', enforce:'pre',
  transform(src,id) {
    if (!id.split('?')[0].replaceAll('\\','/').endsWith('/src/data/fieldFinish.ts')) return;
    const old = src.replace('form && FIELD_FINISH_SECONDS[form]', 'undefined');
    if(old===src) throw Error('Field finish registry moved');
    return old;
  }
}] : [];
const cases = [
 {
  "id": "field-finish-spire",
  "form": "spire",
  "name": "Survey spire",
  "note": "The crown opens a fan of survey light. Its moving sightline picks out three bearings.",
  "kind": "beacon",
  "line": 74722,
  "label": "The spire flares — the land is surveyed!"
 },
 {
  "id": "field-finish-circuit",
  "form": "circuit",
  "name": "Attunement circuit",
  "note": "Parallel threads run up the last waystone, braid at its cap, and conduct outward.",
  "kind": "beacon",
  "line": 74722,
  "label": "The circuit hums as one — the land is surveyed!"
 },
 {
  "id": "field-finish-ley",
  "form": "ley",
  "name": "Besieged waypoint",
  "note": "Violet restraints part at the stone. Aqua light returns along the released channels.",
  "kind": "leyline",
  "line": 74750,
  "label": "The siphon is broken — the waypoint is freed!"
 },
 {
  "id": "field-finish-seam",
  "form": "seam",
  "name": "Final rift",
  "note": "The two banks of the violet tear draw together, squeezing the last light into a hairline.",
  "kind": "rifts",
  "line": 74773,
  "label": "The last rift is sealed — the ground rests!"
 },
 {
  "id": "field-finish-pyre",
  "form": "pyre",
  "name": "Last watchfire",
  "note": "Fire takes from the coals in the bowl, curls up through the existing flame, and sheds sparks.",
  "kind": "pyres",
  "line": 74793,
  "label": "Every pyre burns — the dark gives ground!"
 },
 {
  "id": "field-finish-cache",
  "form": "cache",
  "name": "Buried cache",
  "note": "A bronze-bound lid lifts through the mound. Earth tumbles off the rim as the cache opens.",
  "kind": "unearth",
  "line": 74834,
  "label": "Every cache is unearthed!"
 },
 {
  "id": "field-finish-wrath",
  "form": "wrath",
  "name": "Altar of Wrath",
  "note": "Two tempered blades flare from the runner, cross at the hilt and cool back into the stone.",
  "kind": "offering",
  "line": 74867,
  "label": "The altar is sated!"
 },
 {
  "id": "field-finish-haste",
  "form": "haste",
  "name": "Altar of Haste",
  "note": "Wing vanes unfold beside the slab and sweep back in quick succession.",
  "kind": "offering",
  "line": 74867,
  "label": "The altar is sated!"
 },
 {
  "id": "field-finish-bulwark",
  "form": "bulwark",
  "name": "Altar of the Bulwark",
  "note": "Interlocking shield plates rise from the altar, overlap and settle behind a central boss.",
  "kind": "offering",
  "line": 74867,
  "label": "The altar is sated!"
 },
 {
  "id": "field-finish-blood",
  "form": "blood",
  "name": "Altar of Blood",
  "note": "Blood gathers into two streams and drains into a chalice on the slab.",
  "kind": "offering",
  "line": 74867,
  "label": "The altar is sated!"
 },
 {
  "id": "field-finish-storm",
  "form": "storm",
  "name": "Altar of the Gathering Storm",
  "note": "A short fork of captive lightning travels between two copper terminals on the stone.",
  "kind": "offering",
  "line": 74867,
  "label": "The altar is sated!"
 },
 {
  "id": "field-finish-gilded",
  "form": "gilded",
  "name": "Gilded Altar",
  "note": "A fan of hammered gold coins tips on edge, catches the light and stacks on the runner.",
  "kind": "offering",
  "line": 74867,
  "label": "The altar is sated!"
 },
 {
  "id": "field-finish-mending",
  "form": "mending",
  "name": "Altar of Mending",
  "note": "Living sutures draw a rent in the cloth together. Paired leaves open along the healed seam.",
  "kind": "offering",
  "line": 74867,
  "label": "The altar is sated!"
 },
 {
  "id": "field-finish-still",
  "form": "still",
  "name": "Altar of Still Hours",
  "note": "An hourglass turns on its trunnions. A narrowing stream of sand comes to rest inside.",
  "kind": "offering",
  "line": 74867,
  "label": "The altar is sated!"
 }
];

function encounter({id,form,name,note,kind,line,label,before}) {
  const {makeSimWorld,seedGlobalRandom}=window.familyReview;
  const {camera,originalCaption}=window.pairedCombat;
  const undo=seedGlobalRandom(66044),r=__game.renderer,s=__game.settings();
  const ctx=document.getElementById('game').getContext('2d'),fill=ctx.fillText;
  const saved=[r.directorFocus,r.directorCinematic,r.worldOnly,s.noticeChannels,s.floatKinds];
  const check=(ok,msg)=>{if(!ok)throw Error(id+' '+msg);};
  try {
    const w=makeSimWorld('warrior',66044), home=w.zone.id, p=w.player;
    const zone=w.devMintTileset('grassland',0,3,{seed:form==='spire'?73918:73913});
    w.loadZone(home); w.caveReturn=null; w.caveStack=[];
    const def=w.zoneMap[zone], obj={kind,seal:true};
    const holdRows={beacon:['spires','chargeSec'],rifts:['rifts','sealSec'],pyres:['pyres','kindleSec'],unearth:['digs','digSec']};
    const hold=holdRows[kind], need=.52;
    if(hold){obj[hold[1]]=need;obj.count=kind==='beacon'?(form==='circuit'?2:1):[2,2];}
    if(kind==='offering'){obj.altarId=form+'_altar';obj.need=[2,2];}
    if(kind==='leyline')def.waypoint=true;
    def.objective=obj; w.zoneMemory.delete(zone);w.completedObjectives.delete(zone);w.loadZone(zone);
    p.invulnerable=true;w.meta.xpNeeded=1e8;
    const fixtures=hold?w[hold[0]]:[],last=fixtures.at(-1),al=kind==='offering'?w.altars[w.offering.altarIdx]:null;
    const target=kind==='leyline'?w.actors.find(a=>!a.dead&&a.tag==='ley_siphon'):null;
    check(!hold||fixtures.length===Number(obj.count===1?1:2),'missing fixture');
    check(!al||al.def.id===obj.altarId,'wrong altar');check(kind!=='leyline'||target,'no siphon to free');
    const at=last?.pos??al?.pos??w.waypointPos,fx='world:fieldFinish_'+form;
    const free=(dx,dy,rad)=>w.findFreeSpot(w.clampPos({x:at.x+dx,y:at.y+dy},rad),rad);
    // Clear native opposition at the stand so the timed hold can finish; place
    // two local combatants below. The encounter still uses normal hold and kill rules.
    w.actors=w.actors.filter(a=>a.team!=='enemy'||a===target||a.fixture);
    if(hold) {
      for(const f of fixtures.slice(0,-1)){
        p.pos={x:f.pos.x+22,y:f.pos.y};for(let j=0;j<90&&f.charge<need;j++)w.update(1/60);
        check(f.charge>=need&&!w.objectiveDone&&!w.flashes.some(q=>q.fx===fx),'intermediate fixture used the final animation');
      }
    }
    p.pos=free(38,22,p.radius);
    const monster=(dx,dy)=>{const a=w.createMonster('zombie',3,'enemy');a.pos=free(dx,dy,a.radius);w.actors.push(a);return a;};
    const foe=al?monster(44,-13):target;
    if(target)target.pos=free(49,-10,target.radius);
    const spectator=monster(-75,32);
    if(hold)spectator.pos=free(-215,42,spectator.radius); // outside the contest radius
    const skill=p.skills.find(k=>k?.def.baseDamage)??p.skills.find(Boolean);
    const strike=a=>{p.facing=Math.atan2(a.pos.y-p.pos.y,a.pos.x-p.pos.x);p.aimPos={...a.pos};
      for(let n=0;n<12&&!a.dead;n++)w.resolveHit(p,skill,a,1,0,{physical:1e7},true);
      check(a.dead,'strike failed');};
    const first=al?monster(-41,-21):null;
    const issued=[],ink=new Set(),speak=w.text.bind(w);
    w.text=(pt,txt,...args)=>{issued.push({txt,kind:args[2]});return speak(pt,txt,...args);};
    ctx.fillText=function(txt,...args){ink.add(txt);return fill.call(this,txt,...args);};
    s.floatKinds=Object.fromEntries(window.popupBatch.floatKinds().map(k=>[k.id,before]));
    s.noticeChannels=Object.fromEntries(['civic','world','events','war'].map(k=>[k,before]));
    r.worldOnly=true;r.directorCinematic=true;
    const focus={x:at.x+8,y:at.y-(form==='spire'?24:11)},span=form==='spire'?259:230;
    const cam=camera(w,r,before,480,300,true);r.setBaseZoom(2);
    const draw=i=>{const state=seedGlobalRandom(7011+i);try{return cam.render(focus,span);}finally{state();}};
    w.flashes=[];w.notices=[];w.texts=[];
    for(let i=0;i<8;i++)draw(i);
    const xp='+'+(40+w.zone.level*30)+' xp',caption=label+' '+xp;
    const surveyedBefore=w.surveyed.size,tiles=[],frames=[];let birth=-1,original,visible=0,charted=0;
    for(let i=0;i<=222;i++){
      const state=seedGlobalRandom(59031+i);
      try {
        if(i===4&&first){
          strike(first);
          check(w.offering.offered===1&&!w.objectiveDone,'first offering completed the altar');
          if(!before){
            const transfer=w.flashes.find(f=>f.fx==='world:offeringTransfer');
            check(transfer&&Math.hypot(transfer.pos.x-first.pos.x,transfer.pos.y-first.pos.y)<1&&
              Math.hypot(transfer.pos.x+transfer.radius*Math.cos(transfer.facing)-at.x,
                transfer.pos.y+transfer.radius*Math.sin(transfer.facing)-at.y)<1,'offering missed its source or receiver');
          }
        }
        if(i===(al?49:30)&&foe)strike(foe);
        w.update(1/60);
      }finally{state();}
      const art=w.flashes.filter(f=>f.fx===fx);
      if(birth<0&&w.objectiveDone){
        birth=i;check(w.completedObjectives.has(zone),'missing objective credit');
        check(!last||last.charge===need,'incomplete final hold');
        if(kind==='beacon'){
          charted=w.surveyed.size-surveyedBefore;
          if(charted){
            const report=charted+' new '+(charted===1?'place':'places')+' charted';
            check(before?issued.some(e=>e.txt===report):w.newsLog.some(e=>e.text===report),'missing survey count');
          }
        }
        check(!al||w.offering.offered===w.offering.need,'altar still hungry');
        check(!target||!w.waypointBesieged(),'siphon still bound');
        check(before?issued.some(e=>e.txt===caption):issued.some(e=>e.txt===xp&&e.kind==='xp'),'reward/caption '+JSON.stringify(issued));
        check(before?art.length===0:art.length===1,'wrong number of finishes '+art.length);
        if(!before){
          const wire=window.odysseyCourse.campaignPacket(w,1).flashes.find(f=>f.fx===fx);
          check(wire&&Math.hypot(wire.p[0]-at.x,wire.p[1]-at.y)<1,'finish missed the fixture on the guest');
        }
      }
      if(i%3)continue;
      ink.clear();const tile=draw(i);
      if(before&&birth>=0){
        originalCaption(r,s,w,tile,focus,span,false,caption,ink);
        if(!original&&ink.has(caption))original=cam.still('Original objective message',caption,tile);
      }
      if(!before){
        check(!issued.some(e=>e.txt.includes(label)||/new places? charted/.test(e.txt))&&!ink.has(caption),'prose returned');
        if(art.length&&i%12===0){
          const all=w.flashes;let control;try{w.flashes=all.filter(f=>f.fx!==fx);control=draw(i);}finally{w.flashes=all;}
          const bytes=c=>c.getContext('2d').getImageData(0,0,480,300).data,a=bytes(tile),b=bytes(control);let count=0;
          for(let j=0;j<a.length;j+=4)if(Math.max(Math.abs(a[j]-b[j]),Math.abs(a[j+1]-b[j+1]),Math.abs(a[j+2]-b[j+2]))>20)count++;
          if(count>90)visible++;
        }
      }
      const title=(al?{0:'Before the offering',21:'First offering',81:'The altar answers',117:'Settling',222:'Aftermath'}:{0:'Before the finish',51:'Taking shape',81:'Resolution',117:'Settling',222:'Aftermath'})[i];
      if(title)frames.push(cam.still(title,note,tile));
      tiles.push({tile});
    }
    check(birth>=18&&birth<=50&&(before?original:visible>=2&&!w.flashes.some(f=>f.fx===fx)),
      'timing/visibility '+JSON.stringify({birth,visible,charge:last?.charge,feet:p.pos,at,held:w.heldFixture?.charge,reported:issued}));
    const pairing={zone,at,focus,span,birth,...(kind==='beacon'?{charted}:{}),need:al?w.offering.need:hold?need:1},motion=cam.pack(tiles,[...(al?[{label:'First offering',seconds:4/60}]:[]),{label:name,seconds:birth/60}]);
    if(before)return{id,paired:true,pairing,original,motion};
    const sites=[{file:'src/engine/world.ts',line}];
    if(charted)sites.push({file:'src/engine/world.ts',line:74726});
    return{id,paired:true,pairing,motion,name,note,previousCaption:caption,defaultFrame:2,frames,archiveSites:sites,recordedAt:sites,archiveOwner:id};
  }finally{ctx.fillText=fill;[r.directorFocus,r.directorCinematic,r.worldOnly,s.noticeChannels,s.floatKinds]=saved;undo();}
}
exports.inspectBatches=(win,dir,refresh)=>{
  const selected=process.env.POPUP_REVIEW_CASE?.split(',');
  return batch.captureEncounters(win,dir,refresh,process.argv.includes('--field-finish-before'),cases.filter(c=>!selected||selected.includes(c.id)),encounter);
};
