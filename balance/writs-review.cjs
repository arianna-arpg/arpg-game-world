const fs=require('node:fs'),path=require('node:path');
const batch=require('./combat-popup-batch.cjs'),shared=require('./road-approach-review.cjs');
exports.buildPlugins=shared.buildPlugins;
exports.entry=shared.entry+`
import {VENDETTA as reviewWrit} from './packages/defs/vendetta';
import {FACTIONS as reviewPeoples} from './data/monsters';
window.writReview={peoples:reviewPeoples,encounter(seed){
  let armed=false;
  const field=reviewWrit.world.overlay({seed,dimension:'surface',biomeSeed:1,gate:()=>({active:armed,share:1,pressure:1,ignitionMul:0,severityMul:1,concurrencyMul:1})});
  return {field,roll(fn){armed=true;try{return fn();}finally{armed=false;}}};
}};`;
const factions={
  "goblin": [
    "Goblin Warband",
    "iron",
    "notched iron tally"
  ],
  "undead": [
    "Risen Host",
    "bone",
    "carved jawbone"
  ],
  "rootwild": [
    "Rootwild",
    "bark",
    "split-bark covenant"
  ],
  "freehold": [
    "Freeholds",
    "wax",
    "sealed parchment"
  ]
};
const modes={
  "posted": [
    "The writ is posted",
    1,
    "issue"
  ],
  "hunt": [
    "A hunting party is sworn",
    2,
    "raise"
  ],
  "alliance": [
    "The highest bounty is sworn",
    3,
    "raise"
  ],
  "abandon": [
    "The hunters abandon their claim",
    3,
    "expire"
  ],
  "posse": [
    "The posse springs its ambush",
    1,
    "display"
  ],
  "party": [
    "The hunt springs its ambush",
    2,
    "display"
  ],
  "host": [
    "The full host springs its ambush",
    3,
    "display"
  ],
  "bearing": [
    "The hunt approaches from offscreen",
    2,
    "track"
  ],
  "settled": [
    "The warrant-holder falls",
    3,
    "settle"
  ]
};
const cases=Object.entries(factions).flatMap(([faction,[name,rig,object]])=>Object.entries(modes).map(([mode,[label,tier,beat]])=>({id:'writ-'+faction+'-'+mode,faction,name,rig,object,mode,label,tier,beat})));
function encounter({id,faction,name,rig,object,mode,label,tier,beat,before,course}){
  const check=(ok,why)=>{if(!ok)throw Error(id+' '+why);};
  const {camera,arenaStage,originalCaption}=window.pairedCombat,{makeSimWorld,seedGlobalRandom,makeSkillInstance,SKILLS}=window.familyReview;
  const r=__game.renderer,settings=__game.settings(),ctx=document.getElementById('game').getContext('2d'),fill=ctx.fillText;
  const saved=[settings.floatKinds,settings.noticeChannels,r.worldOnly,r.directorCinematic],restore=seedGlobalRandom(77821);
  try{
    const w=makeSimWorld('warrior',3991),p=w.player;p.invulnerable=true;p.level=38;p.xpNeeded=120000;w.clientActionHook=()=>{};
    const biome={undead:'crypt',freehold:'farmland',rootwild:'meadow',goblin:'grassland'}[faction];
    check(w.devMintTileset(biome,0,16,{seed:773311}),'no encounter ground');w.update(1/60);
    const stage=arenaStage(w),at=(dx,dy)=>w.findFreeSpot(w.clampPos({x:stage.x+dx,y:stage.y+dy},22),16);
    const near=at(0,0),far=[at(440,30),at(-455,70),at(0,-455)].sort((a,b)=>Math.hypot(b.x-near.x,b.y-near.y)-Math.hypot(a.x-near.x,a.y-near.y))[0];
    const group=['display','track','settle'].includes(beat),stageWrit=window.writReview.encounter(24),field=stageWrit.field,view=w.devOverlayView(),cfg=field.surge(),people=window.writReview.peoples[faction];
    const post=()=>{field.setGrudges([[faction,1]]);check(field.devIgnite(view,w.zone.id)&&field.writsView()[0]?.faction===faction,'issuer');};
    const raise=()=>field.update(cfg.escalateSeconds+.001,view);
    w.sim.vendettaField=field;
    // The close camera needs a witness within the crypt’s actual lantern light.
    // The offscreen take keeps the player across the clearing for the same native ambush.
    p.pos={...(beat==='display'?at(-47,23):group?far:near)};
    if(beat!=='issue'){post();const start=beat==='raise'?tier-1:tier;for(let n=1;n<start;n++)raise();field.drainNotices();}
    const pack=()=>w.actors.filter(a=>a.eventKey==='writ_0'&&a.tag?.startsWith('vendetta_'));
    let bearer,spawn,ordinary;
    function spring(){
      check(pack().length===0,'a squad sprang before its scheduled encounter');
      const original=w.farPoint;w.farPoint=()=>({...near});
      try{stageWrit.roll(()=>{for(let k=0;k<64&&!pack().length;k++)w.springVendettaAmbush(w.zone);});}finally{w.farPoint=original;}
      bearer=pack().find(a=>a.tag==='vendetta_warrant');check(bearer&&pack().every(a=>a.aiAwakened)&&pack().length>=cfg.tiers[tier-1].size[0],'no native squad; '+w.zone.id);
      spawn={...bearer.pos};check(Math.hypot(spawn.x-near.x,spawn.y-near.y)<105,'squad missed the entry clearing');ordinary=pack().find(a=>a!==bearer);
    }
    if(beat==='settle'){spring();p.pos=w.findFreeSpot(w.clampPos({x:spawn.x-45,y:spawn.y+14},18),14);}
    if(!group){
      const enemy=w.spawnEventActor(people.table,12,'enemy',faction,'review_opponent');enemy.pos=at(68,25);enemy.aiAwakened=true;
    }
    const band=cfg.tiers[tier-1].label,who=people.name.replace(/^the /,'');
    const caption={issue:who+' post a WRIT OF REPRISAL; hunters take the road.',raise:who+' raise the bounty: '+band+'!',expire:who+' abandon their writ; the hunters go home.',display:band+' — hunters spring the ambush!',track:band+' — hunters spring the ambush!',settle:'The warrant-holder falls, and the writ is settled!'}[beat];
    const duplicate='The writ is settled; '+who+' let the matter die.';
    const detail={
      iron:['A notched scrap of iron turns to catch the light.', 'brass tally tab'],
      bone:['A carved jaw turns its teeth toward the light.', 'ivory tooth'],
      bark:['A strip of split bark turns to show its leaf and cut grain.', 'seed pod'],
      wax:['A folded letter turns to show its red wax seal.', 'wax counterseal'],
    }[rig];
    const note={issue:detail[0]+' A single fastening marks the opening bounty.',
      raise:'A new '+detail[1]+' draws tight on the '+object+'. The bearer now carries '+tier+' fastenings.',
      expire:'The cord loosens and the '+object+' draws away whole as the writ expires.',
      display:'The warrant-holder lifts the '+object+' on its cord. It settles back into a visible shoulder clasp.',
      track:'Three small impressions arrive from the warrant-holder’s actual bearing.',
      settle:'The '+object+' lifts from the fallen bearer and splits in two as the spoils drop.'}[beat];
    const key='world:writ_'+rig+'_'+beat+'_'+tier,birth=24;
    const cam=camera(w,r,before,480,300,false),ink=new Set(),tiles=[],frames=[],cameraPath=[];let original,observed=false,point,focus;
    settings.floatKinds=Object.fromEntries(window.popupBatch.floatKinds().map(k=>[k.id,before]));
    settings.noticeChannels=Object.fromEntries(['world','events','civic','war'].map(k=>[k,before]));
    w.notices=[];w.flashes=[];w.texts=[];ctx.fillText=function(s,...a){ink.add(s);return fill.call(this,s,...a);};
    const strike=actor=>{const hit=makeSkillInstance(SKILLS.cleave,1);for(let j=0;j<16&&!actor.dead;j++)w.resolveHit(p,hit,actor,1,0,{physical:actor.maxLife()*300},true);check(actor.dead,'hit failed');};
    for(let i=0;i<=174;i++){
      const undo=seedGlobalRandom(28054+i);
      try{
        if(i<birth)check(!w.notices.some(n=>n.text===caption),'original notice preceded its trigger');
        if(i===birth){
          if(beat==='issue')post();
          else if(beat==='raise')raise();
          else if(beat==='expire')field.update(cfg.lifeSeconds,view);
          else if(beat==='settle'){
            point={...bearer.pos};strike(bearer);check((w.ledger.writs_settled??0)===1&&field.activeCount()===0,'no native payment');
          }else spring();
        }
        for(const a of w.actors)if(a!==p&&!a.dead)window.popupBatch.updateAI(a,w,1/60);
        w.update(1/60);
      }finally{undo();}
      if(i===birth){
        const entry=w.flashes.find(f=>f.fx===key);
        if(!before){
          check(entry&&entry.life>=entry.maxLife-.035,'new transition did not fire on its scheduled frame: '+key);observed=true;
          const snap=window.roadReview.roadSnapshot(w,1);
          check(snap.flashes.some(f=>f.fx===key),'snapshot lost the transition');
          if(beat==='display'||beat==='track'){
            check(bearer.writToken?.rank===tier&&pack().filter(a=>a.writToken).length===1,'bearer is ambiguous');
            check(snap.actors.some(a=>a.writToken?.rig===rig&&a.writToken.rank===tier),'snapshot lost the warrant');
            if(beat==='track')check(Math.cos(entry.facing-Math.atan2(spawn.y-far.y,spawn.x-far.x))>.99,'wrong approach direction');
          }
          if(beat==='settle')check(Math.hypot(entry.pos.x-point.x,entry.pos.y-point.y)<1,'settlement displaced');
          if(['settle','raise','expire'].includes(beat))check(w.flashes.every(f=>f===entry||f.momentGroup!=='writ_0'||f.life<=.121),'obsolete warrant signal persists');
          check(w.newsLog.some(n=>n.text===caption),'missing history');
          if(!group){
            check(entry.arrivalActorId===p.id&&snap.flashes.some(f=>f.fx===key&&f.arrivalActorId===p.id),'notice lost its moving witness');
          }
          // Verify the normal HUD with the player's text options off before taking the review crop.
          r.worldOnly=false;r.directorCinematic=false;ink.clear();
          const hudSeed=seedGlobalRandom(900+i);
          try{r.render(w);}finally{hudSeed();}
          check(!ink.has(caption)&&!ink.has(duplicate),'announcement leaked onto the gameplay HUD');
        }
      }
      if(i%3)continue;
      // Both cameras start on the same clearing. Only the bearer shot follows the squad.
      const u=Math.max(0,Math.min(1,(i-birth)/27)),follow=u*u*(3-2*u);
      const chase=bearer?{x:near.x+(bearer.pos.x-near.x)*follow,y:near.y+(bearer.pos.y-near.y)*follow}:near;
      focus=beat==='track'?far:beat==='settle'?(point??spawn):beat==='display'?chase:near;
      const proposed={x:focus.x+(group?0:-8),y:focus.y-(group?2:0)};
      const center=course?.cameraPath[i/3]??proposed;cameraPath.push(center);
      const dx=Math.abs(center.x-proposed.x),dy=Math.abs(center.y-proposed.y);
      // Leave room for the raised warrant inside the shared 185 × 116 world-unit close crop.
      check(dx<54&&dy<34,'subject left the shared camera at tick '+i+' by '+dx.toFixed(1)+', '+dy.toFixed(1));
      const span=beat==='display'?185:beat==='settle'?162:152;
      r.worldOnly=true;r.directorCinematic=false;r.setBaseZoom(2);ink.clear();
      const seed=seedGlobalRandom(i+2494);let tile;try{tile=cam.render(center,span);}finally{seed();}
      if(before&&w.notices.some(n=>n.text===caption)){
        originalCaption(r,settings,w,tile,center,span,true,caption,ink);
        if(!original&&ink.has(caption))original=cam.still('Original combat announcement',caption,tile);
      }
      if(!before)check(![caption,duplicate].some(s=>ink.has(s)||w.notices.some(n=>n.text===s)),'combat announcement leaked');
      tiles.push({tile});if([0,36,60,99,174].includes(i))frames.push(cam.still(({0:'Approach',36:'First movement',60:'The warrant',99:'Follow-through',174:'Aftermath'})[i],note,tile));
    }
    check(before?original:observed&&!w.flashes.some(f=>f.fx===key),'missing comparison or lingering transition: '+w.notices.map(n=>n.text));
    if(course?.point)check(point&&Math.hypot(point.x-course.point.x,point.y-course.point.y)<2,'settlement moved on the replay');
    const initialCount=pack().length;
    if(!before&&beat==='issue'){
      // Two live issuers can post before the first notification finishes. Both must remain visible.
      const other=faction==='undead'?'rootwild':'undead';
      field.setGrudges([[other,1]]);check(field.devIgnite(view,w.zone.id),'second issuer could not post');
      for(const news of field.drainNotices())w.showWritNews(news,field.tokenFor(news.faction,news.tier));
      // Re-arm a fresh notice from the first issuer on the very same seat and tick.
      raise();w.update(1/60);
      const current=w.flashes.filter(f=>f.arrivalActorId===p.id&&f.fx?.startsWith('world:writ_')&&f.life>0);
      check(current.length>=2&&new Set(current.map(f=>f.facing)).size===current.length,'simultaneous notices obscured one another');
    }
    if(!before&&beat==='display'){
      // Exercise the payout exclusions through the same combat and bulletin paths after filming.
      strike(ordinary);check(!w.ledger.writs_settled&&!!bearer.writToken,'ordinary hunter settled a writ');
      field.update(cfg.lifeSeconds+1,view);w.update(1/60);
      check(!bearer.writToken&&field.activeCount()===0,'expired warrant still marks a payable target');
      strike(bearer);check(!w.ledger.writs_settled&&!w.flashes.some(f=>f.fx?.includes('_settle_')),'expired bearer paid out');
    }
    const pairing={faction,mode,tier,near,far,...(spawn?{spawn}:{}),...(point?{point:course?.point??point}:{}),cameraPath,birth,count:initialCount,label},motion=cam.pack(tiles,[{label,seconds:birth/60}]);
    if(before)return {id,paired:true,pairing,motion,original};
    const sites=group?(beat==='settle'?[{file:'src/packages/defs/vendetta.ts',line:123},...[253,254].map(line=>({file:'src/packages/overlays/vendetta.ts',line}))]:[{file:'src/engine/world.ts',line:8778}]):({issue:[377,378],raise:[164,165],expire:[173,174]})[beat].map(line=>({file:'src/packages/overlays/vendetta.ts',line}));
    return {id,paired:true,pairing,motion,frames,defaultFrame:2,name:name+' · '+label,note,previousCaption:caption,recordedAt:sites,archiveSites:sites,archiveOwner:id};
  }finally{ctx.fillText=fill;[settings.floatKinds,settings.noticeChannels,r.worldOnly,r.directorCinematic]=saved;restore();}
}
exports.inspectBatches=(win,base,refresh)=>{
  const allow=process.env.POPUP_REVIEW_CASE?.split(','),selected=cases.filter(c=>!allow||allow.includes(c.id));if(!selected.length)throw Error('No matching writ');
  const before=process.argv.includes('--writs-before');
  if(!before)for(const c of selected)c.course=JSON.parse(fs.readFileSync(path.join(base,'combat-popup-review',c.id+'.original.json'),'utf8')).pairing;
  return batch.captureEncounters(win,base,refresh,before,selected,encounter);
};