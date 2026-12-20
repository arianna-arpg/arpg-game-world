// Native camera. Capture --facet-before on the original build with this fixture installed.
const base=require('./sightline-review.cjs');
const batch=require('./combat-popup-batch.cjs');
exports.entry=base.entry+`
import { HARVEST_NODES as facetPlants } from './data/harvest';
window.facetPlants=facetPlants;`;
const labels=['Amberbole','Gloomcap','Geode','Sunstone','Frostvein','Marrowheap','Cinderbloom','Tideglass','Cropstone','Aetherbloom'];
const cases=["facet-bolt","facet-pierce","facet-snipe","facet-blast","facet-target","facet-long","facet-shared","facet-boss","facet-warden","facet-roots","facet-sticks","facet-amberbole","facet-gloomcap","facet-geode","facet-sunstone","facet-frostvein","facet-marrowheap","facet-cinderbloom","facet-tideglass","facet-cropstone","facet-aetherbloom"].map((id,i)=>({
 id,slot:i-11,skill:['firebolt','seraph_lance','snipe','fireball','judgement'][i],
 scene:i<5?'shot':i===5?'long':i===6?'couch':i<9?'boss':i<11?'pin':'harvest',
 name:['Firebolt · First contact','Seraph Lance · Through one','Snipe · Piercing line','Fireball · Blast radius','Judgement · Single victim',
 'Crowned · Long name','Co-op · Long titles','Boss · Long title and escort','Crypt Lich · Marquee override','Roots · Keyboard escape','Roots · Stick escape'][i]??labels[i-11]+' · Harvest rite',
 note:i===0||i===4?'The cursor leaves the brute after the Art locks in. Watch the committed target as the inspection bar fades.':i<5?'The cursor stays on the brute. A slowed windup previews coverage against the same stationary group.':
 i<9?'The name, life and affixes share the same space. Watch the escort take focus in the boss scenes.':
 i<11?'An alternating escape uses the real breakaway counter. A repeated direction does not count twice.':
 'The resource shows the next cut, a missed stroke and the remaining window. The control faces follow the live bindings.',
 template:['aether','brass-ledger','midnight-atlas','field-kit'][i%4]
}));
// Same replay toggling only secondary contours. The primary highlight
// and the projectile itself remain in both takes.
for(const skill of ["chain_lightning","pyroclast_bolt","ice_spear","ball_lightning","orbital_blades","whirlaxe"])cases.push({
 id:'facet-'+skill.replaceAll('_','-'),name:skill.replaceAll('_',' ').replace(/\b\w/g,v=>v.toUpperCase())+' · In flight',
 slot:-1,skill,scene:'flight',template:'aether',
 note:'The same Art resolves against stationary targets. Only the additional outlines are switched off in the first take.'
});
exports.cases=cases;
exports.inspectBatches=(win,dir,refresh)=>{
 const filter=process.env.POPUP_REVIEW_CASE?.split(',');
 const rows=cases.filter(c=>!filter||filter.includes(c.id));
 if(!rows.length)throw Error('No matching encounter');
 return batch.captureEncounters(win,dir,refresh,process.argv.includes('--facet-before'),rows,encounter);
};
async function encounter({id,name,note,before,template,skill,scene,slot}){
 const single=id==='facet-bolt'||id==='facet-target';
 const flight=scene==='flight',sightline=true,mode='rings',priorPad=__game.renderer.getMovementPadActive;
 const {makeSimWorld,seedGlobalRandom}=window.familyReview;
 const {formNemesis,touchSaga,NEMESIS_RANKS}=window.sagaReview;
 const {camera,arenaStage}=window.pairedCombat;
 const r=__game.renderer,opt=__game.settings(),check=(ok,msg)=>{if(!ok)throw Error(id+' '+msg);};
 const save=[r.directorFocus,r.directorCinematic,r.worldOnly,opt.floatKinds,opt.noticeChannels,r.baseZoom,r.padAim,r.hudMouse,r.directorClean];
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
   const at=arenaStage(w);p.pos={x:at.x-95,y:at.y+19};

   opt.enemyRankStyle=before&&!sightline?'crests':mode;
   if(sightline){
     const preset=window.sightQA.templates.find(t=>t.id===template);
     opt.interfaceStyle={...priorStyle,...preset.appearance};
   }
   opt.hoverNameplates='named';opt.uiScale=1;
   const width=scene==='couch'?1024:696,height=372,cam=camera(w,r,before,width,height,true);
   r.setCaptureViewport({w:1024,h:508});r.setBaseZoom(1.36);
   r.padAim=null;r.hudMouse={x:-1,y:-1};r.worldOnly=false;
   r.directorClean=r.directorCinematic=false;
   r.directorFocus={x:at.x,y:at.y+13};
   const enemies=[],slots=[];
   function add(key,x,y,tier,affixes=[],distinctName){
     const a=w.createMonster(key,100,'enemy');
     a.pos={x:at.x+x,y:at.y+y};w.actors.push(a);
     if(tier)w.promoteRarity(a,tier,{affixes,distinctName});
     enemies.push(a);slots.push([x,y]);
     return a;
   }
   const five=['bull_rush','soul_conduit','plated_plies','thorn_vent','soul_eater'];
   const champ=['frost_wake','iron_poise','volatile_ember'];
   const art=skill&&window.sightQA.skill(skill);

   const title='Ragtooth the Unrepentant, Last Warden of the Hollow Crown';
   const pos=(x,y)=>({x:at.x+x,y:at.y+y});
   w.harvestNodes=[];w.harvestSessions=[];
   if(art){
     p.pos=pos(-127,0);
     add('goblin_brute',-49,0,'rare',['iron_poise']);
     add('skeleton_warrior',18,0);
     add('zombie',95,0);
     add('goblin_skirmisher',-54,-40);
     add('goblin_skirmisher',-40,48);
     add('zombie',95,82);
     if(skill==='orbital_blades'){
       p.pos=pos(0,-19);
       enemies.forEach((e,k)=>{const t=k*Math.PI/3;e.pos=pos(85*Math.cos(t),85*Math.sin(t)-19);});
     }
     if(skill==='whirlaxe'){
       p.pos=pos(-70,-27);
       enemies.forEach((e,k)=>{const [x,y]=[[8,-27],[-35,45],[87,-27],[-72,-78],[96,44],[-160,20]][k];e.pos=pos(x,y);});
     }
   }else if(scene==='pin'){
     p.pos=pos(0,0);r.getMovementPadActive=()=>id.endsWith('sticks');
     add('skeleton_warrior',102,-42);add('zombie',-112,4);
   }else if(slot>=0){
     p.pos=pos(-5,4);
     const def=window.facetPlants[slot],where=pos(34,5);
     const doodad={kind:def.kind,pos:where,radius:15,rot:.2,tier:p.tier};
     w.doodads.push(doodad);w.harvestNodes.push({def,doodad,pos:where,spent:false});w.markDoodadsChanged(doodad);
   }else if(scene==='boss'){
     add(id.endsWith('warden')?'crypt_lich':'conclave_eldritch_horror',70,-18);
     add('goblin_brute',-8,14,'rare',['iron_poise','thorn_vent']);
     if(!id.endsWith('warden'))enemies[0].name='The Harbinger of the Drowned Cathedral, Keeper of the Last Silent Vigil';
   }else{
     add('goblin_brute',-36,0,'crowned',five,title);
     if(scene==='couch'){
       const {targetClasses,TargetInput}=window.targetTest;
       const guest=w.addSeat('c1',targetClasses.find(c=>c.id==='magician')??targetClasses[1],new TargetInput());
       guest.couch={pad:1,side:'right'};guest.actor.invulnerable=true;guest.actor.pos=pos(140,10);
       add('skeleton_warrior',54,-21,'champion',champ,'Blackbriar the Unbroken, Seneschal of Ash and Thorn');
     }
   }
   const contacts=new Set(),outlined=new Set();
   if(flight){
     const hit=w.resolveHit.bind(w);
     w.resolveHit=(...args)=>{
       if(args[0]===p&&enemies.includes(args[2]))contacts.add(args[2]);
       return hit(...args);
     };
     enemies.forEach(e=>{e.stationary=true;e.invulnerable=true;});
   }
   if((flight||single)&&before){
       const prepare=r.prepareEnemyFocus.bind(r);
       r.prepareEnemyFocus=world=>{
         prepare(world);for(const [key,v] of r.bodyFocus)if(!v.primary)r.bodyFocus.delete(key);
       };
   }
   const tr=[],tiles=[],frames=[];
   for(let j=0;j<9;j++){r.render(w);await new Promise(resolve=>setTimeout(resolve,43));}
   const spy=fn=>function(s,...args){shown.add(s);return fn.call(this,s,...args);};
   ctx.fillText=spy(fill);priorOverlay.fillText=spy(overlayFill);
   let original;
   for(let i=0;i<48;i++){
     const restore=seedGlobalRandom(212+i);
     try{
       if(flight){
         if(i===6)w.executeSkill(p,art,{x:at.x+146,y:p.pos.y},{noCooldown:true,noRepeat:true});
         const speed=skill==='ball_lightning'||skill==='orbital_blades'?3:1;
         for(let j=0;j<speed;j++){
           w.time+=1/60;
           for(const a of enemies)a.hitFlash=Math.max(0,a.hitFlash-1/60);
           w.updateProjectiles(1/60);
           w.flashes=w.flashes.filter(f=>(f.life-=1/60)>0);
         }
       }else w.time+=1/24;
       if(i===18||i===31)enemies.forEach((a,j)=>a.life=a.maxLife()*(i===18?.73:.46));
       const a=i<3||i>=45||(single&&i>=10)||scene==='pin'?undefined:enemies[scene==='boss'&&i>=26?1:0];
       r.hudMouse=a?r.toScreen(a.pos):{x:-1,y:-1};
       if(scene==='couch')r.couchAims=[{...enemies[1].pos,lockId:enemies[1].id,color:'#7dbeff',seatId:'c1'}];
       if(art&&!flight){
         const aim=scene==='shot'&&skill==='judgement'?enemies[0].pos:pos(155,0);
         p.facing=0;
         p.casting=i>=7&&i<=39?{inst:art,aim,lockedAim:aim,mode:'cast',elapsed:(i-7)/24,total:1.4,held:false,baseMult:1}:undefined;
       }
       if(scene==='pin'){
         if(i===3)p.applyStatus('rooted',0,1,'Tangle');
         if([12,17,20,29,38].includes(i))p.struggleAgainstPin([12,17,29].includes(i)?-1:1);
       }
       if(slot>=0){
         if(i<8)w.harvestDwell.set(w.localSeat.id,{ix:0,t:i*.04,blocked:false});
         if(i===8)w.harvestArm(w.localSeat,0);
         const s=w.harvestSessions[0];
         if(s){
           w.tickHarvestWindow(s.window/40);
           const feed=ix=>{const edge=[];edge[ix]=true;w.harvestFeed(w.localSeat,{edge});};
           if(i===25)feed((s.seq[s.done]+1)%6);
           if(i===Math.floor(15+s.done*26/s.seq.length))feed(s.seq[s.done]);
         }
       }
       shown.clear();w.texts=[];r.render(w);
       if(!before){
         if(i===21&&a)check(r.targetReadout.target===a,'focus mismatch');
         if(flight)for(const e of enemies)if(r.bodyFocus.has(e.pos))outlined.add(e);
         if(i===21&&art&&!flight){
           const hits=enemies.flatMap((e,j)=>r.bodyFocus.has(e.pos)?[j]:[]).join('');
           check(hits===({firebolt:'0',seraph_lance:'01',snipe:'012',fireball:'034',judgement:'0'})[skill],skill+' contacts '+hits);
         }
         if(scene==='boss'&&i===21)check(r.lastBossActor===enemies[0]&&[...shown].some(s=>s.includes(enemies[0].name.split(' ')[0])),'missing boss');
         if(scene==='pin'&&i===21)check(Math.abs(p.statuses.find(s=>s.id==='rooted').breakaway)===2,'escape');
         if(scene==='harvest'&&i===21)check(w.harvestSessions[0]?.done>0,'missing rite');
         if(scene==='harvest'&&i===47)check(!w.harvestSessions.length,'stuck rite');
       }
       const tile=document.createElement('canvas');tile.width=width;tile.height=height;
       const g=tile.getContext('2d');
       g.drawImage(r.canvas,0,0,r.canvas.width,r.canvas.height,(width-1024)/2,0,1024,508);
       if(r.pixelScale!==1)g.drawImage(r.overlay,(width-1024)/2,0);
       tr.push([i,enemies.indexOf(a),...(flight?w.projectiles.map(b=>[b.pos.x,b.pos.y,b.dir]):[]),...enemies.map(e=>[e.pos.x,e.pos.y,e.life]),w.harvestSessions[0]?.done??-1]);
       if(i===21)original=cam.still('Previous treatment',name,tile);
       if([0,12,21,29,40].includes(i))frames.push(cam.still(name,(i/24).toFixed(2)+' s',tile));
       tiles.push({tile});
     }finally{restore();}
   }
   if(flight){
     check(contacts.size>0,'no impact');
     if(!before)for(const a of contacts)check(outlined.has(a),'missed contact '+a.name);
   }
   const motion=cam.pack(tiles,[{label:name,seconds:21/24}]);motion.fps=24;
   const pairing={tr};
   if(before)return {id,paired:true,pairing,motion,original};
   return {id,paired:true,pairing,motion,name,frames,defaultFrame:2,previousCaption:flight||single?'Secondary outlines disabled':'Previous treatment',note};
 }catch(e){return {error:id+' '+e.stack};}
 finally{
   if((flight||single)&&before)delete r.prepareEnemyFocus;
   opt.interfaceStyle=priorStyle;r.getMovementPadActive=priorPad;
   ctx.fillText=fill;priorOverlay.fillText=overlayFill;
   [r.directorFocus,r.directorCinematic,r.worldOnly,opt.floatKinds,opt.noticeChannels,r.baseZoom,r.padAim,r.hudMouse,r.directorClean]=save;
   [opt.enemyRankStyle,opt.uiScale,,opt.hoverNameplates,r.couchAims]=prior;r.setCaptureViewport(prior[2]);reset();
 }
}
