const batch=require('./combat-popup-batch.cjs');
exports.entry=require('./field-dispatch-review.cjs').entry+`
import {allEncounterSpecs as defeatSpecs} from './packages/registry';
import {transitRadius as sealRadius,transitReach as sealReach} from './data/transit';
import {QUESTS as defeatQuests} from './quests/defs';
import {WRAITHSAIL as defeatShip} from './packages/defs/wraithsail';
window.defeatCourse={defeatSpecs,sealRadius,sealReach,defeatQuests,defeatShip};`;
const rewrites=[
  [
    "src/packages/defs/titans.ts",
    "    showBossDefeat(ctx, d.defeatArt ?? 'sunderRest', `${d.name} falls. Its wake releases the land.`, d.color);",
    "    ctx.notice(`${d.name} falls. Its wake releases the land.`, d.color, 17, 'titans');"
  ],
  [
    "src/packages/defs/breach.ts",
    "    const lord = allCourtLords().find(owner => owner.vessel === ctx.actor.defId);\n    showBossDefeat(ctx, lord?.defeatArt ?? 'stillVeil', 'The vessel shatters, and its lord recoils behind the veil!', lord?.color ?? '#d9a3ff');",
    "    ctx.notice('The vessel shatters, and its lord recoils behind the veil!', '#d9a3ff', 18, 'events');"
  ],
  [
    "src/packages/defs/wraithsail.ts",
    "    const form = sank ? (aboard ? 'shipFounders' : 'distantFoundering') : 'tideReleases';\n    showBossDefeat(ctx, form, sank\n      ? 'The Tidebound Regent falls, and the Wraithsail goes down with him!'\n      : 'The Tidebound Regent falls; the tide finally lets him go.', WRAITHSAIL_SURGE.color);",
    "    ctx.flash(ctx.actor.pos, 180, WRAITHSAIL_SURGE.color, 0.9, worldMoment('captainFalls'));\n    ctx.notice(sank\n        ? 'The Tidebound Regent falls, and the Wraithsail goes down with him!'\n        : 'The Tidebound Regent falls; the tide finally lets him go.', '#bfe8ec', 19, 'events');"
  ],
  [
    "src/packages/defs/wraithsail.ts",
    "import { showBossDefeat } from '../../engine/bossDefeat';",
    "import { worldMoment } from '../../data/worldMoments';"
  ]
];
exports.buildPlugins=mode=>mode.endsWith('-before')?[{name:'original-boss-defeat-writers',enforce:'pre',transform(src,id){
  const filename=id.split('?')[0].replaceAll('\\','/');
  const edits=rewrites.filter(([p])=>filename.endsWith('/'+p));
  if(!edits.length)return;
  for(const [,now,then] of edits){if(!src.includes(now))throw Error('Defeat writer moved in '+filename);src=src.replace(now,then);}
  return src;
}}]:[];
const cases=[
  {
    "key": "vhorun",
    "id": "defeat-vhorun",
    "form": "sunderRest",
    "name": "Vhorun releases the land",
    "note": "Split banks of earth settle together. Roots stitch the last open fault.",
    "family": "titan"
  },
  {
    "key": "cindergait",
    "id": "defeat-cindergait",
    "form": "quenchedCaldera",
    "name": "Cindergait’s last heat",
    "note": "A river of coals cools under plates of basalt. The last two vents breathe out.",
    "family": "titan"
  },
  {
    "key": "istral",
    "id": "defeat-istral",
    "form": "whiteThaw",
    "name": "Istral’s thaw",
    "note": "A procession of ice spires leans, breaks and flattens into running meltwater.",
    "family": "titan"
  },
  {
    "key": "ashkarra",
    "id": "defeat-ashkarra",
    "form": "roseCinders",
    "name": "Ashkarra’s Rose Pyre",
    "note": "Scorched rose petals close over a coal. Loose embers drift out as it goes dark.",
    "family": "court"
  },
  {
    "key": "thulvane",
    "id": "defeat-thulvane",
    "form": "stillVeil",
    "name": "Thulvane draws the veil",
    "note": "Two translucent curtains of rime draw shut over a last cold breath.",
    "family": "court"
  },
  {
    "key": "vexira",
    "id": "defeat-vexira",
    "form": "brokenCircuit",
    "name": "Vexira breaks contact",
    "note": "The contacts of the Arclight Span pull apart. Its last strand of current breaks between them.",
    "family": "court"
  },
  {
    "key": "nulgrave",
    "id": "defeat-nulgrave",
    "form": "emptyMaw",
    "name": "Nulgrave withdraws",
    "note": "Two ranks of teeth fold back into the skin, sealing the Hunger behind it.",
    "family": "court"
  },
  {
    "key": "foundering",
    "id": "defeat-foundering",
    "form": "shipFounders",
    "name": "The Wraithsail founders",
    "note": "The ghost ship heels over. Her broken sail follows the keel beneath its wake.",
    "family": "regent"
  },
  {
    "key": "unbound",
    "id": "defeat-unbound",
    "form": "tideReleases",
    "name": "The tide releases the Regent",
    "note": "The undertow unwinds from a salt-worn crown and carries it out of sight.",
    "family": "regent"
  },
  {
    "key": "distant",
    "id": "defeat-distant",
    "form": "distantFoundering",
    "name": "The Regent falls ashore with the Wraithsail at sea",
    "note": "The Regent’s crown comes free in the marsh. Beyond it a small listing sail slips below a distant tide line.",
    "family": "regent"
  }
];
function encounter({id,form,key,name,note,family,before}){
 const {makeSimWorld,seedGlobalRandom,makeSkillInstance,SKILLS}=window.familyReview;
 const {camera,originalCaption}=window.pairedCombat;
 const {defeatSpecs,sealRadius,sealReach,defeatQuests,defeatShip}=window.defeatCourse;
 const r=__game.renderer,s=__game.settings(),ctx=document.getElementById('game').getContext('2d'),oldText=ctx.fillText;
 const prev=[r.directorFocus,r.directorCinematic,r.worldOnly,s.noticeChannels,s.floatKinds],undo=seedGlobalRandom(10893);
 const check=(v,m)=>{if(!v)throw Error(id+' '+m);};
 try{
  const w=makeSimWorld('warrior',10893),p=w.player;
  p.level=24;p.invulnerable=true;w.meta.xpNeeded=1e8;
  let subject,caption,verify,deathAt;
  if(family==='court'){
   w.loadZone('crossroads');
   w.enterCourtDomain({def:defeatSpecs().find(e=>e.id==='breach'),lordId:key,phase:'door',doorAt:{...p.pos}});
   const ward=w.arenaWard;
   if(ward)for(const seal of [...ward.seals]){
    w.actors=[p];const kind='ward_seal:'+seal.kind, reach=sealRadius(kind,30)+p.radius-1;
    let spot;
    for(let ring=0;ring<=6&&!spot;ring++)for(let j=0;j<36&&!spot;j++){
     const a=j*Math.PI/18,len=reach*ring/6,q={x:seal.pos.x+Math.cos(a)*len,y:seal.pos.y+Math.sin(a)*len};
     if((!w.walk||w.walk.isWalkable(q.x,q.y))&&!w.pointInSolid(q.x,q.y,p.radius,0)&&w.dwellReachable(q,seal.pos,sealReach(kind),{from:0,to:0}))spot=q;
    }
    check(spot,'no reachable seal');p.pos=spot;p.tier=0;
    const count=ward.seals.length;for(let f=0;f<95&&ward.seals.length===count;f++)w.update(1/60);
    check(ward.seals.length===count-1,'seal did not release');
   }
   subject=w.actors.find(a=>a.tag==='court_vessel');
   caption='The vessel shatters, and its lord recoils behind the veil!';
   verify=()=>check(w.ledger.breach_vessels_slain===1,'no vessel credit');
  }else if(family==='titan'){
   const field=w.devMintTileset(({vhorun:'meadow',cindergait:'magma_gallery',istral:'rime_gallery'})[key],0,12,{seed:6081});check(w.devTravelTo(field),'no Titan terrain');
   const wf=w.titans.field();check(wf,'no Titan overlay');
   const edges=w.zone.exits.map(e=>e.to),jid='titan:review:'+key;
   wf.journeys.push({id:jid,defId:key,path:[edges[0]??'a',w.zone.id,edges[1]??'b','c'],head:1.55,tail:.6,life:1,seen:[]});
   w.titans.update(.25);w.time+=3;w.titans.update(.25);
   subject=w.actors.find(a=>a.tag==='titan_head');
   const def=wf.def(wf.journeys.find(j=>j.id===jid));
   caption=def.name+' falls. Its wake releases the land.';
   verify=()=>check(w.ledger['titans_slain_'+key]===1&&!wf.journeys.some(j=>j.id===jid),'wake still active');
  }else{
   const ship=defeatShip.world.overlay({seed:812,gate:()=>({active:true,pressure:1,ignitionMul:1,share:1,severityMul:1,concurrencyMul:1})});
   const sank=key!=='unbound';
   if(key==='foundering'){
    const port=w.devMintTileset('beach',0,16,{seed:45419});w.zoneMap[port].port=true;w.zoneMap[port].objective={kind:'clear'};
    w.zoneMemory.delete(port);w.loadZone(port);p.pos={...w.portDock().pos};w.enterSailing();check(w.voyage,'no voyage');
    ship.restore({ship:{id:'review_regent',coord:w.nodeFromSea(p.pos),heading:0,mode:'running'}});
    w.sim.wraithsailField=ship;w.beginWraithsailBoarding();check(w.ledger.wraithsail_boarded===1,'boarding failed');
    w.loadZone(w.zone.id.replace(/_deck$/,'_cabin'));
   }else{
    w.loadZone('crossroads');
    const quest=Object.values(defeatQuests).find(x=>x.vocation==='harborwarden'&&x.zone?.objective?.id==='tidebound_regent');
    check(quest,'no Harborwarden final hunt');w.acceptQuest(quest);
    const issued=w.activeQuests.find(q=>q.questId===quest.id);check(issued,'hunt did not mint');
    w.loadZone(issued.zoneId);
    ship.restore(sank?{ship:{id:'review_offshore_regent',coord:{x:w.zone.map.x+50,y:w.zone.map.y+20},heading:0,mode:'running'}}:{respawnLeft:999});
    w.sim.wraithsailField=ship;
   }
   subject=w.actors.find(a=>a.defId==='tidebound_regent');check(!!ship.shipInfo()===sank,'ship precondition');
   caption=sank?'The Tidebound Regent falls, and the Wraithsail goes down with him!':'The Tidebound Regent falls; the tide finally lets him go.';
   verify=()=>check(w.ledger.tidebound_regent_slain===1&&!ship.shipInfo(),'wrong ship outcome');
  }
  check(subject&&!subject.dead,'no native boss in '+w.zone.id);
  const origin=w.zone.id,at={...subject.pos},fx='world:defeat_'+form;
  p.pos=w.findFreeSpot(w.clampPos({x:at.x-subject.radius-27,y:at.y+13},p.radius),p.radius,subject.tier);
  p.tier=subject.tier;const strike=makeSkillInstance(SKILLS.cleave,1);
  const fire=()=>{deathAt={...subject.pos};subject.life=Math.max(1,subject.maxLife()*.16);
   for(let j=0;j<12&&!subject.dead;j++)w.resolveHit(p,strike,subject,1,0,{physical:1e7},true);
   check(subject.dead,'lethal hit failed');
  };
  const collected=[],ink=new Set(),push=w.notice.bind(w);
  w.notice=(txt,...args)=>{collected.push(txt);return push(txt,...args);};
  ctx.fillText=function(txt,...args){ink.add(txt);return oldText.call(this,txt,...args);};
  s.noticeChannels=Object.fromEntries(['world','war','events','civic','titans'].map(k=>[k,before]));
  s.floatKinds=Object.fromEntries(window.popupBatch.floatKinds().map(k=>[k.id,before]));
  w.flashes=[];w.notices=[];w.texts=[];w.newsLog=[];
  const cam=camera(w,r,before,480,300,true),focus={x:at.x-5,y:at.y-6},span=Math.max(182,subject.radius*4.3);
  r.worldOnly=true;r.directorCinematic=true;r.directorFocus=focus;r.setBaseZoom(2);
  const draw=i=>{const restore=seedGlobalRandom(11320+i);try{return cam.render(focus,span);}finally{restore();}};
  for(let k=0;k<8;k++)draw(k);
  const frames=[],tiles=[];let trigger=-1,shown=0,original;
  for(let i=0;i<=222;i++){
   const restore=seedGlobalRandom(22100+i);try{if(i===30)fire();w.update(1/60);}finally{restore();}
   const cues=w.flashes.filter(f=>f.fx===fx);
   if(trigger<0&&(before?collected.includes(caption):cues.length)){
    trigger=i;verify();check(w.zone.id===origin,'wrong viewing zone');
    if(!before){
     const packet=window.odysseyCourse.campaignPacket(w,1).flashes.find(f=>f.fx===fx);
     check(cues.length===1&&packet&&w.newsLog.some(n=>n.text===caption),'missing replicated signal or history');
     check(Math.hypot(packet.p[0]-deathAt.x,packet.p[1]-deathAt.y)<2,'replicated cue misplaced');
    }
   }
   if(i%3)continue;
   ink.clear();const tile=draw(i);const rel=i-trigger;
   if(before&&trigger>=0){
    originalCaption(r,s,w,tile,focus,span,true,caption,ink);
    if(!original&&ink.has(caption))original=cam.still('Original defeat notice',caption,tile);
   }else if(!before){
    check(!collected.includes(caption)&&!ink.has(caption),'caption visible');
    if(cues.length&&rel>12&&i%15===0){
     const all=w.flashes;let other;try{w.flashes=all.filter(f=>f.fx!==fx);other=draw(i);}finally{w.flashes=all;}
     const a=tile.getContext('2d').getImageData(0,0,480,300).data,b=other.getContext('2d').getImageData(0,0,480,300).data;
     let delta=0;for(let j=0;j<a.length;j+=4)if(Math.max(Math.abs(a[j]-b[j]),Math.abs(a[j+1]-b[j+1]),Math.abs(a[j+2]-b[j+2]))>24)delta++;
     if(delta>75)shown++;
    }
   }
   const title=({0:'Before',48:'First movement',84:'Fully expressed',126:'Settling',222:'Aftermath'})[i];
   if(title)frames.push(cam.still(title,note,tile));tiles.push({tile});
  }
  check(trigger===30&&(before?original:shown>=3&&!w.flashes.some(f=>f.fx===fx)),'trigger or visible lifetime '+JSON.stringify({trigger,shown,collected,form}));
  const motion=cam.pack(tiles,[{label:name,seconds:trigger/60}]),pairing={origin,at,focus,span,trigger};
  if(before)return{id,paired:true,pairing,motion,original};
  const sites=[{file:'src/packages/defs/'+({titan:'titans',court:'breach',regent:'wraithsail'})[family]+'.ts',line:({titan:40,court:231,regent:89})[family]}];
  return{id,name,note,previousCaption:caption,archiveOwner:id,archiveSites:sites,recordedAt:sites,frames,defaultFrame:2,paired:true,pairing,motion};
 }finally{ctx.fillText=oldText;[r.directorFocus,r.directorCinematic,r.worldOnly,s.noticeChannels,s.floatKinds]=prev;undo();}
}
exports.inspectBatches=(win,dir,refresh)=>{
 const filter=process.env.POPUP_REVIEW_CASE?.split(',');
 return batch.captureEncounters(win,dir,refresh,process.argv.includes('--boss-defeat-before'),cases.filter(c=>!filter||filter.includes(c.id)),encounter);
};
