// Compare the game's own pickup feed and player-owned contact contours.
const base=require('./sightline-review.cjs');
const batch=require('./combat-popup-batch.cjs');
exports.entry=base.entry+`
import { ITEM_BASES as haulBases } from './data/itembases';
import { forgeItem as haulForge } from './engine/itemgen';
import { makeMemoryItem as haulMemory } from './engine/memories';
import { SUPPORTS as haulSupports } from './data/supports';
import { updateAI as haulAI } from './engine/ai';
window.aftercast={haulBases,haulForge,haulMemory,haulSupports,haulAI};`;
const cases=[
 {
  "key": "helmet",
  "name": "Pickup · Visor",
  "id": "aftercast-helmet",
  "combat": false,
  "wind": false,
  "template": "aether",
  "note": "Follow the pickup on the right. Repeated gains of the same kind share a count."
 },
 {
  "key": "chest",
  "name": "Pickup · Breastplate",
  "id": "aftercast-chest",
  "combat": false,
  "wind": false,
  "template": "aether",
  "note": "Follow the pickup on the right. Repeated gains of the same kind share a count."
 },
 {
  "key": "gloves",
  "name": "Pickup · Gauntlets",
  "id": "aftercast-gloves",
  "combat": false,
  "wind": false,
  "template": "aether",
  "note": "Follow the pickup on the right. Repeated gains of the same kind share a count."
 },
 {
  "key": "legs",
  "name": "Pickup · Greaves",
  "id": "aftercast-legs",
  "combat": false,
  "wind": false,
  "template": "aether",
  "note": "Follow the pickup on the right. Repeated gains of the same kind share a count."
 },
 {
  "key": "boots",
  "name": "Pickup · Footfall",
  "id": "aftercast-boots",
  "combat": false,
  "wind": false,
  "template": "aether",
  "note": "Follow the pickup on the right. Repeated gains of the same kind share a count."
 },
 {
  "key": "belt",
  "name": "Pickup · Buckle",
  "id": "aftercast-belt",
  "combat": false,
  "wind": false,
  "template": "aether",
  "note": "Follow the pickup on the right. Repeated gains of the same kind share a count."
 },
 {
  "key": "amulet",
  "name": "Pickup · Pendant",
  "id": "aftercast-amulet",
  "combat": false,
  "wind": false,
  "template": "aether",
  "note": "Follow the pickup on the right. Repeated gains of the same kind share a count."
 },
 {
  "key": "ring",
  "name": "Pickup · Signet",
  "id": "aftercast-ring",
  "combat": false,
  "wind": false,
  "template": "aether",
  "note": "Follow the pickup on the right. Repeated gains of the same kind share a count."
 },
 {
  "key": "relic",
  "name": "Pickup · Relic",
  "id": "aftercast-relic",
  "combat": false,
  "wind": false,
  "template": "aether",
  "note": "Follow the pickup on the right. Repeated gains of the same kind share a count."
 },
 {
  "key": "skill",
  "name": "Pickup · Art Memory",
  "id": "aftercast-skill",
  "combat": false,
  "wind": false,
  "template": "aether",
  "note": "Follow the pickup on the right. Repeated gains of the same kind share a count."
 },
 {
  "key": "support",
  "name": "Pickup · Inscription Memory",
  "id": "aftercast-support",
  "combat": false,
  "wind": false,
  "template": "aether",
  "note": "Follow the pickup on the right. Repeated gains of the same kind share a count."
 },
 {
  "key": "rough",
  "name": "Pickup · Rough Memory",
  "id": "aftercast-rough",
  "combat": false,
  "wind": false,
  "template": "aether",
  "note": "Follow the pickup on the right. Repeated gains of the same kind share a count."
 },
 {
  "key": "preformed",
  "name": "Pickup · Preformed Memory",
  "id": "aftercast-preformed",
  "combat": false,
  "wind": false,
  "template": "aether",
  "note": "Follow the pickup on the right. Repeated gains of the same kind share a count."
 },
 {
  "key": "vestige",
  "name": "Pickup · Vestige",
  "id": "aftercast-vestige",
  "combat": false,
  "wind": false,
  "template": "aether",
  "note": "Follow the pickup on the right. Repeated gains of the same kind share a count."
 },
 {
  "key": "essence",
  "name": "Pickup · Mortal Essence",
  "id": "aftercast-essence",
  "combat": false,
  "wind": false,
  "template": "aether",
  "note": "Follow the pickup on the right. Repeated gains of the same kind share a count."
 },
 {
  "key": "abilityEssence",
  "name": "Pickup · Memory Essence",
  "id": "aftercast-abilityessence",
  "combat": false,
  "wind": false,
  "template": "aether",
  "note": "Follow the pickup on the right. Repeated gains of the same kind share a count."
 },
 {
  "key": "bundle",
  "name": "Pickup · Mixed haul",
  "id": "aftercast-bundle",
  "combat": false,
  "wind": false,
  "template": "aether",
  "note": "Follow the pickup on the right. Repeated gains of the same kind share a count."
 },
 {
  "key": "named",
  "name": "Pickup · Names and counts",
  "id": "aftercast-named",
  "combat": false,
  "wind": false,
  "template": "aether",
  "note": "The standard pickup feed retains exact names and amounts."
 },
 {
  "key": "judgement",
  "name": "Contact · Forked Focus",
  "id": "aftercast-judgement",
  "combat": true,
  "wind": true,
  "template": "aether",
  "note": "The same locked cast with secondary highlighting disabled and enabled."
 },
 {
  "key": "flash_freeze",
  "name": "Contact · Flash Freeze",
  "id": "aftercast-flash-freeze",
  "combat": true,
  "wind": true,
  "template": "aether",
  "note": "The same locked cast with secondary highlighting disabled and enabled."
 },
 {
  "key": "whirlaxe",
  "name": "Contact · Whirlaxe with piercing",
  "id": "aftercast-whirlaxe",
  "combat": true,
  "wind": true,
  "template": "aether",
  "note": "The same locked cast with secondary highlighting disabled and enabled."
 },
 {
  "key": "frost_trap",
  "name": "Contact · Frost Trap",
  "id": "aftercast-frost-trap",
  "combat": true,
  "wind": false,
  "template": "aether",
  "note": "The same deployed ally or device. Watch the outline on the enemy it strikes."
 },
 {
  "key": "summon_skeleton_archer",
  "name": "Contact · Summoned archer",
  "id": "aftercast-summon-skeleton-archer",
  "combat": true,
  "wind": false,
  "template": "aether",
  "note": "The same deployed ally or device. Watch the outline on the enemy it strikes."
 },
 {
  "key": "detonate_mines",
  "name": "Contact · Mine detonation",
  "id": "aftercast-detonate-mines",
  "combat": true,
  "wind": false,
  "template": "aether",
  "note": "The same deployed ally or device. Watch the outline on the enemy it strikes."
 }
];
cases.push(...[
 {
  "key": "shambler_horde",
  "name": "Contact · Grave Shambler",
  "id": "aftercast-shambler-horde",
  "combat": true,
  "template": "aether",
  "note": "Watch the enemies caught by the detonation. The original has the same blast with the owner’s outline disabled."
 },
 {
  "key": "infernal_bombardment",
  "name": "Contact · Bombard Demons",
  "id": "aftercast-infernal-bombardment",
  "combat": true,
  "template": "aether",
  "note": "Watch the enemies caught by the detonation. The original has the same blast with the owner’s outline disabled."
 }
]);
exports.cases=cases;
exports.inspectBatches=(win,dir,refresh)=>{
 const filter=process.env.POPUP_REVIEW_CASE?.split(',');
 const rows=cases.filter(c=>!filter||filter.includes(c.id));
 if(!rows.length)throw Error('No matching encounter');
 return batch.captureEncounters(win,dir,refresh,process.argv.includes('--aftercast-before'),rows,encounter);
};
async function encounter({id,name,note,before,template,key,combat,wind}){
 const {haulBases,haulForge,haulMemory,haulSupports,haulAI}=window.aftercast;
 const scene='field',mode='rings',sightline=true;
 const {makeSimWorld,seedGlobalRandom}=window.familyReview;
 const {formNemesis,touchSaga,NEMESIS_RANKS}=window.sagaReview;
 const {camera,arenaStage}=window.pairedCombat;
 const r=__game.renderer,opt=__game.settings(),check=(ok,msg)=>{if(!ok)throw Error(id+' '+msg);};
 const save=[r.directorFocus,r.directorCinematic,r.worldOnly,opt.floatKinds,opt.noticeChannels,r.baseZoom,r.padAim,r.hudMouse,r.directorClean];
 const previous=[opt.pickupFeed,opt.pickupFeedSec,opt.pickupSymbolsOnly,r.uiMouse];
 const reset=seedGlobalRandom(8611);
 const prior=[opt.enemyRankStyle,opt.uiScale,r.captureViewport,opt.hoverNameplates,r.couchAims];
 r.couchAims=[];
 const priorStyle=opt.interfaceStyle;
 const ctx=r.ctx,fill=ctx.fillText,shown=new Set();
 const priorOverlay=r.overlay.getContext('2d'),overlayFill=priorOverlay.fillText;
 try{
   opt.floatKinds=Object.fromEntries(window.popupBatch.floatKinds().map(k=>[k.id,false]));
   opt.noticeChannels=Object.fromEntries(['civic','world','events','war'].map(k=>[k,false]));
   const w=makeSimWorld('warrior',2951),p=w.player;
   p.level=45;p.invulnerable=true;w.clientActionHook=()=>{};
   w.meta.xpNeeded=1e7;w.nextBearingAt=w.classClaimNextAt=Infinity;
   const zid=w.devMintTileset('meadow',0,16,{seed:773311});check(zid,'no arena');w.update(1/60);
   w.actors=[p];w.encounters=[];w.zone.objective={kind:'none'};w.objectiveDone=false;
   w.exits=[];w.shrines=[];w.altars=[];
   const at=arenaStage(w);p.pos={x:at.x+(combat?-65:40),y:at.y};

   opt.enemyRankStyle=before&&!sightline?'crests':mode;
   if(sightline){
     const preset=window.sightQA.templates.find(t=>t.id===template);
     opt.interfaceStyle={...priorStyle,...preset.appearance};
   }
   opt.hoverNameplates='named';opt.uiScale=1;
   const width=scene==='couch'?1024:696,height=322,cam=camera(w,r,before,width,height,true);
   r.setCaptureViewport({w:1024,h:508});r.setBaseZoom(1.36);
   r.padAim=null;r.hudMouse={x:-1,y:-1};r.worldOnly=false;
   r.directorClean=r.directorCinematic=false;
   r.directorFocus={x:at.x,y:at.y+13};

   opt.pickupFeed=true;opt.pickupFeedSec=1.65;opt.pickupSymbolsOnly=!before&&key!=='named';
   w.gearVacuum=true;w.drops=[];w.pickupFeed=[];w.texts=[];w.flashes=[];
   const held=window.sightQA.skill;
   const add=(x,y)=>{
     const a=w.createMonster('skeleton_warrior',16,'enemy');a.invulnerable=true;
     a.pos={x:p.pos.x+x,y:p.pos.y+y};a.stationary=true;a.brain=undefined;w.actors.push(a);return a;
   };
   const bomber=key==='shambler_horde'||key==='infernal_bombardment';
   const pack=combat?[[55,0],[126,-15],[172,8],[116,53],[80,-64],[-53,0]].map(([x,y])=>add(x,y)):[add(100,-36),add(-69,57)];
   const beforePrepare=r.prepareEnemyFocus;
   const art=combat?held(key):null;
   const outlined=new Set(),landed=new Set();
   if(combat){
     if(bomber){
       for(const a of pack){
         a.invulnerable=false;
         a.sheet.setSource('coverage',[{stat:'life',kind:'flat',value:5000},{stat:'evasion',kind:'override',value:0}]);
         a.fillResources();
       }
       const burst=w.burstDamage.bind(w);
       w.burstDamage=(...args)=>{
         const hp=pack.map(e=>e.life);
         burst(...args);
         if(args[7]?.owner===p)pack.forEach((e,i)=>{if(e.life<hp[i])landed.add(e);});
       };
     }
     const source=w.resolveHit.bind(w);
     w.resolveHit=(...args)=>{
       if(args[0].owner===p&&pack.includes(args[2]))landed.add(args[2]);
       return source(...args);
     };
     p.skills[0]=art;
     if(wind){
       const sockets=key==='whirlaxe'?['piercing']:['forked_focus'];
       art.sockets=sockets.map(k=>({def:haulSupports[k],level:1}));
       if(key==='flash_freeze')for(const j of [0,2,4])pack[j].applyStatus('chill',0,4,'Test');
     }
     if(before)r.prepareEnemyFocus=world=>{
       beforePrepare.call(r,world);
       for(const [point,item] of r.bodyFocus)if(!item.primary)r.bodyFocus.delete(point);
     };
   }
   const haul=k=>{
     if(k==='skill')return {kind:k,inst:held('fireball')};
     if(k==='support')return {kind:k,gem:{def:haulSupports.splitting,level:1}};
     if(k==='essence')return {kind:k,essence:'brilliant',count:4};
     if(k==='abilityEssence')return {kind:k,tier:3,count:2};
     if(k==='vestige')return {kind:k,id:'kessa',count:1};
     if(['preformed','rough'].includes(k))return {kind:'gear',item:haulMemory(k,[{d:'zombie',s:123}])};
     const base=Object.values(haulBases).find(e=>e.category===k);
     check(base,'unknown equipment '+k);
     return {kind:'gear',item:haulForge({ilvl:30,baseId:base.id,rarity:'magic',quality:1})};
   };
   const picks=combat?[]:['bundle','named'].includes(key)?['helmet','support','essence','ring','rough']: [key];
   const rowItems=picks.map(haul);
   const pos={...pack[0].pos};
   if(key==='detonate_mines'){
     const mine=p.skills[1]=held('fire_mine');
     w.executeSkill(p,mine,pos,{noCooldown:true,noRepeat:true});
     for(let j=0;j<72;j++)w.update(1/60);
   }
   const tr=[],tiles=[],frames=[];
   for(let j=0;j<9;j++){r.render(w);await new Promise(resolve=>setTimeout(resolve,43));}
   const spy=fn=>function(s,...args){shown.add(s);return fn.call(this,s,...args);};
   ctx.fillText=spy(fill);priorOverlay.fillText=spy(overlayFill);
   let original;
   for(let i=0;i<48;i++){
     const restore=seedGlobalRandom(212+i);
     try{

       if(wind){
         w.time+=1/24;
         const aim=key==='whirlaxe'?{x:at.x+160,y:p.pos.y}:pos;
         p.casting=i>=8&&i<40?{inst:art,aim,lockedAim:aim,mode:'cast',elapsed:(i-8)/24,total:1.4,held:false,baseMult:1,
             targetInfo:art.def.targeting?w.resolveTargeting(p,art,aim):undefined}:null;
       }else if(combat){
         if(i===5)w.executeSkill(p,art,pos,{noCooldown:true,noRepeat:true});
         for(let j=0;j<(key==='summon_skeleton_archer'||bomber?4:2);j++){
           for(const a of w.actors)if(a.owner===p)haulAI(a,w,1/60);
           w.update(1/60);
         }
       }else{
         w.time+=1/24;
         for(const [j,item] of rowItems.entries()){
           if(i===2+5*j)w.drops.push({pos:{x:p.pos.x+23+j*12,y:p.pos.y-4},item,bob:0,bornAt:w.time,tier:p.tier});
           if(i===7+5*j){
             const drop=w.drops.find(d=>d.item===item);check(drop,'missing loot');
             drop.pos={...p.pos};w.updateDrops(1/24);
             check(!w.drops.includes(drop),'pickup failed');
           }
         }
         if(i===23&&['essence','abilityEssence','vestige'].includes(key)){
           w.drops.push({pos:{...p.pos},item:haul(key),bob:0,bornAt:w.time,tier:p.tier});
           w.updateDrops(1/24);
           check(w.pickupFeed.length===1&&w.pickupFeed[0].count===2*rowItems[0].count,'merged count');
         }
       }
       if(key==='bundle')r.hudMouse=i>=31&&i<38?
         {x:(r.uiW-29)*r.canvas.width/r.uiW,y:(r.uiH*.34+30)*r.canvas.height/r.uiH}:{x:-1,y:-1};
       shown.clear();r.render(w);
       if(!before&&key==='bundle'&&i===33)check([...shown].some(s=>String(s).includes('Inscription Memory')),'hover label '+JSON.stringify([r.uiW,r.uiH,r.uiMouse,[...shown].slice(-8)]));
       if(combat){
         for(const e of pack)if(r.bodyFocus.has(e.pos))outlined.add(e);
         if(wind&&!before&&i===21){
           const ix=pack.flatMap((e,j)=>r.bodyFocus.has(e.pos)?[j]:[]).join('');
           check(ix.includes('0')&&(key==='whirlaxe'?ix==='0':ix.length>=3),'targets '+ix);
         }
       }else if(i===21){
         const e=w.pickupFeed[0];check(e,'missing feed');
         const label=[...shown].some(line=>String(line).includes(e.label));
         check(label===(before||key==='named'),'name visibility');
         if(!before)check(e.emblem,'missing pickup shape');
       }
       const tile=document.createElement('canvas');tile.width=width;tile.height=height;
       const g=tile.getContext('2d'),x=combat?-164:-328;
       g.drawImage(r.canvas,0,0,r.canvas.width,r.canvas.height,x,-63,1024,508);
       if(r.pixelScale!==1)g.drawImage(r.overlay,x,-63);
       tr.push([i,w.pickupFeed.map(e=>[e.label,e.count]),...pack.map(e=>[e.pos.x,e.pos.y,e.life])]);
       if(i===21)original=cam.still('Previous treatment',name,tile);
       if([0,10,21,key==='bundle'?33:29,40].includes(i))frames.push(cam.still(name,(i/24).toFixed(2)+' s',tile));
       tiles.push({tile});
     }finally{restore();}
   }
   if(combat&&!wind){
     check(landed.size>0,'no impact');
     if(!before)for(const a of landed)check(outlined.has(a),'missing owner cue');
   }
   const motion=cam.pack(tiles,[{label:name,seconds:21/24}]);motion.fps=24;
   const pairing={tr};
   if(before)return {id,paired:true,pairing,motion,original};
   return {id,paired:true,pairing,motion,name,frames,defaultFrame:2,previousCaption:combat?'Secondary outlines disabled':'Previous treatment',note};
 }catch(e){return {error:id+' '+e.stack};}
 finally{
   if(combat&&before)delete r.prepareEnemyFocus;
   [opt.pickupFeed,opt.pickupFeedSec,opt.pickupSymbolsOnly,r.uiMouse]=previous;
   opt.interfaceStyle=priorStyle;
   ctx.fillText=fill;priorOverlay.fillText=overlayFill;
   [r.directorFocus,r.directorCinematic,r.worldOnly,opt.floatKinds,opt.noticeChannels,r.baseZoom,r.padAim,r.hudMouse,r.directorClean]=save;
   [opt.enemyRankStyle,opt.uiScale,,opt.hoverNameplates,r.couchAims]=prior;r.setCaptureViewport(prior[2]);reset();
 }
}