// Capture the live upper HUD and world together. Compare one deterministic
// mixed group at three field densities, then exercise target ownership.
const batch=require('./combat-popup-batch.cjs');
exports.entry=require('./saga-review.cjs').entry+`
import { CLASSES as targetClasses } from './data/classes';
import { NullInput as TargetInput } from './net/intent';
window.targetTest={targetClasses,TargetInput};`;
const cases=[["rings","Mixed ranks · Fine rings","rings","crowd","A thin rim keeps the bodies open. The upper bar follows the cursor from a crowned foe to a common one."],
  ["marks","Mixed ranks · Side marks","marks","crowd","Compare the same fight with rank symbols attached to overhead life bars."],
  ["quiet","Mixed ranks · HUD only","off","crowd","Only the selected rank is shown. Gameplay warnings stay on the field."],
  ["crowned","Crowned · Five affixes","rings","crowned","The name, species and five affixes travel with the life bar. The target takes damage midway through the clip."],
  ["siphon","Siphon Court · Bearer and donors","rings","siphon","Follow the siphoner and a donor. Links, power and the vulnerable bearer remain visible at every rank setting."],
  ["siphon-quiet","Siphon Court · HUD only","off","siphon","All decorative ranks are hidden. The exposed body, connections and active power remain."],
  ["common","Common enemy · Mouse","rings","common","A common enemy gets the same life scale, without an empty affix strip. The pointer leaves at the end."],
  ["controller","Champion · Controller lock","marks","controller","The locked foe owns the bar, even as another monster crosses the reticle."],
  ["boss","Boss and escort · Target swap","rings","boss","The boss keeps its own bar. A second readout appears only while aiming at the escort."],
  ["nemesis","Nemesis · Returning hunter","rings","nemesis","The mask stays on the hunter. Aiming reveals its name in the upper bar."],
  ["weakpoint","Exposed · Weak-point window","marks","weakpoint","The diagonal band spans the same life interval on both bars. Watch the fill enter that window and drop through it."],
  ["couch","Shared screen · Two targets","marks","couch","The two local players follow different enemies. The guest’s reticle colour marks the second bar."]].map(([key,name,mode,scene,note])=>({id:'quarrybar-'+key,name,mode,scene,note}));
// Keep the actual pre-change hover implementation confined to the before build.
exports.buildPlugins=flag=>flag!=='--quarrybar-before'?[]:[{
 name:'previous-cursor-plate',enforce:'pre',transform(src,id){
   if(!id.split('?')[0].replaceAll('\\','/').endsWith('/src/render/renderer.ts'))return;
   function swap(a,b,text){
     const first=src.indexOf(a),end=src.indexOf(b,first+a.length);
     if(first<0||end<0)throw Error('Previous hover baseline needs a refresh');
     src=src.slice(0,first)+text+src.slice(end);
   }
   swap('  private drawEliteNameHover(', '  private drawPinPrompts(',"  /** D2-style hover nameplate: the DISTINCTLY-NAMED foe nearest the cursor\n   *  (one at a time — no label storms) shows its minted name over a tier/genus\n   *  subtitle (\"Goresnap the Bilious\" / \"Rare Goblin\"). Nemeses are skipped —\n   *  they wear their own permanent mark. Drawn on the post-fade layer so a\n   *  crown never covers the plate of a foe you can see — and CONCEALED foes\n   *  never bid at all: the cursor must not become a canopy probe.\n   *  Settings.hoverNameplates 'all' widens the BID, never the laws: every\n   *  def-carrying actor on any team — minions, NPCs, critters, scenery\n   *  bodies — shows the same plate, an unnamed common leading with the def\n   *  name itself (an exactly-duplicate subtitle stays unprinted; the two\n   *  line seats never move). The identification lens: name the entity under\n   *  the cursor, skip the bestiary recall. */\n  private drawEliteNameHover(world: World): void {\n    const allMode = (this.getSettings?.().hoverNameplates ?? 'named') === 'all';\n    // \"The cursor\" is wherever aim truly lives: the pad's reticle when the\n    // pad owns it, else the mouse — nameplates follow the same point skills do.\n    const cur = this.padAim ?? this.toWorld(this.hudMouse);\n    let best: Actor | null = null;\n    let bestReveal = 0;\n    let bd = 80;\n    for (const a of world.actors) {\n      if (a.dead || !a.defId) continue;\n      const hasAffixes = !!a.eliteAffixes?.length;\n      if (a.nemesis && !hasAffixes) continue;\n      if (!allMode && !a.nemesis && a.team !== 'enemy') continue;\n      const dx = a.pos.x - cur.x, dy = a.pos.y - cur.y;\n      const maxReach = bd + a.radius;\n      if (dx >= maxReach || dx <= -maxReach || dy >= maxReach || dy <= -maxReach) continue;\n      const d = Math.hypot(dx, dy) - a.radius;\n      if (d >= bd) continue;\n      const def = MONSTERS[a.defId];\n      if (!def) continue;\n      if (!allMode && !a.nemesis) {\n        if (!hasAffixes && a.name === def.name) continue;\n        const label = a.rarity ? RARITY_DEFS[a.rarity].label : '';\n        if (!hasAffixes && label && a.name === `${label} ${def.name}`) continue; // tier-prefixed, not minted\n      }\n      const reveal = this.labelRevealAt(world, a.pos); // hidden foes don't bid\n      if (reveal <= 0.02) continue;\n      bd = d; best = a; bestReveal = reveal;\n    }\n    if (!best) return;\n    const { ctx } = this;\n    const def = MONSTERS[best.defId!];\n    const affixTags = best.eliteAffixes?.map(id => ELITE_AFFIXES[id]?.name).filter(Boolean).join(' · ');\n    if (best.nemesis) {\n      if (!affixTags) return;\n      ctx.save();\n      ctx.textAlign = 'center';\n      ctx.globalAlpha = 0.85 * bestReveal;\n      ctx.fillStyle = '#e8dcc8';\n      ctx.font = '9px Verdana';\n      ctx.fillText(affixTags, best.pos.x, best.pos.y - best.radius - 30);\n      ctx.restore();\n      return;\n    }\n    const tint = (best.rarity ? RARITY_DEFS[best.rarity].ring : '') || '#e8dcc8';\n    const sub = best.magicPack ? undefined : (best.rarity && RARITY_DEFS[best.rarity].label\n      ? `${RARITY_DEFS[best.rarity].label} ${def.name}` : def.name);\n    const subShown = !!(sub && sub !== best.name);\n    const baseLift = affixTags ? (subShown ? 31 : 20) : 20;\n    ctx.save();\n    ctx.textAlign = 'center';\n    ctx.globalAlpha = bestReveal;\n    ctx.fillStyle = tint;\n    ctx.font = 'bold 12px Verdana';\n    ctx.fillText(best.name, best.pos.x, best.pos.y - best.radius - baseLift);\n    // Pack identity is the only caption; its world effects explain the mechanic.\n    // Named Rare/Empowered foes add a concise species subtitle + keyword addendum.\n    if (subShown) {\n      ctx.globalAlpha = 0.75 * bestReveal;\n      ctx.font = '10px Verdana';\n      ctx.fillText(sub!, best.pos.x, best.pos.y - best.radius - (affixTags ? 19 : 8));\n    }\n    if (affixTags) {\n      ctx.globalAlpha = 0.85 * bestReveal;\n      ctx.fillStyle = '#e8dcc8';\n      ctx.font = '9px Verdana';\n      ctx.fillText(affixTags, best.pos.x, best.pos.y - best.radius - 8);\n    }\n    ctx.restore();\n  }\n\n");
   swap('    // Holding Inspect intentionally','\n  }',"    const aim = this.padAim ?? (this.hudMouse.x >= 0 ? this.toWorld(this.hudMouse) : null);\n    const near = (p:Vec2) => Math.hypot(p.x-a.pos.x,p.y-a.pos.y) <= a.radius+8;\n    if (inspectionGestureHeld() || (aim && near(aim)) || this.padAim?.lockId===a.id ||\n        this.couchAims.some(p=>p.lockId===a.id || near(p))) {\n      this.queueLabel(a, a.name, tint, 16, { font:'bold 12px Verdana' });\n    }");
   swap('      // Use the same side clearance','      const bx = w / 2 - bw2 / 2;', '      const bw2 = Math.min(520, w - 200);\n');
   swap('      enemyLife(ctx,boss,','      // Phase pips',"      ctx.fillStyle = 'rgba(0,0,0,0.7)';\n      ctx.fillRect(bx, 24 + oy, bw2, 14);\n      ctx.fillStyle = warded ? '#5a5a66' : '#c03030';\n      ctx.fillRect(bx, 24 + oy, bw2 * clamp(boss.life / boss.maxLife(), 0, 1), 14);\n      ctx.strokeStyle = '#3a3a52';\n      ctx.strokeRect(bx, 24 + oy, bw2, 14);\n      const anatomyState = anatomyCueState(boss);\n      drawWeakPointBar(ctx, anatomyState.weakpoints, bx, 24 + oy, bw2, 14, boss.life / boss.maxLife());\n      drawAnatomyMeters(ctx, anatomyState, w / 2, 13 + oy, bw2, true);\n      if (warded) drawWardBar(ctx, bx, 24 + oy, bw2, 14, boss.wardCueProfile);\n");
   return src.replace('drawWardBody, drawWardLinks }','drawWardBody, drawWardLinks, drawWardBar }');
 }
}];
exports.encounter=encounter;
exports.cases=cases;
exports.inspectBatches=(win,dir,refresh)=>{
 const filter=process.env.POPUP_REVIEW_CASE?.split(',');
 const rows=cases.filter(c=>!filter||filter.includes(c.id));
 if(!rows.length)throw Error('No matching encounter');
 return batch.captureEncounters(win,dir,refresh,process.argv.includes('--quarrybar-before'),rows,encounter);
};

async function encounter({id,name,mode,scene,note,before,template,skill,sightline}){
 const {makeSimWorld,seedGlobalRandom}=window.familyReview;
 const {formNemesis,touchSaga,NEMESIS_RANKS}=window.sagaReview;
 const {camera,arenaStage}=window.pairedCombat;
 const r=__game.renderer,opt=__game.settings(),check=(ok,msg)=>{if(!ok)throw Error(id+' '+msg);};
 const save=[r.directorFocus,r.directorCinematic,r.worldOnly,opt.floatKinds,opt.noticeChannels,r.baseZoom,r.padAim,r.hudMouse,r.directorClean];
 const reset=seedGlobalRandom(8611);
 const prior=[opt.enemyRankStyle,opt.uiScale,r.captureViewport,opt.hoverNameplates,r.couchAims,opt.targetFocus];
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
   opt.targetFocus=scene==='couch'?'persistent':'brief';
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
   if(art){
     p.pos={x:at.x-60,y:at.y};
     add('goblin_brute',-12,0,'rare',['iron_poise']);
     add('skeleton_warrior',-20,-28);
     add('skeleton_warrior',-18,32);
     add('skeleton_warrior',35,-35);
     add('zombie',100,12);
     add('zombie',-117,-8);
   }else if(scene==='couch'){
     const {targetClasses,TargetInput}=window.targetTest;
     const guest=w.addSeat('c1',targetClasses.find(c=>c.id==='magician')??targetClasses[1],new TargetInput());
     guest.couch={pad:1,side:'right'};guest.actor.invulnerable=true;
     guest.actor.pos={x:at.x+123,y:at.y+17};
     add('goblin_brute',-38,0,'crowned',five,'Ragtooth');
     add('skeleton_warrior',54,-21,'champion',champ,'Blackbriar');
   }else if(scene==='weakpoint'){
     add('goblin_brute',-10,0,'rare',['iron_poise']).applyStatus('exposed',0,1,p.name);
   }else if(scene==='nemesis'){
     const rec=formNemesis(touchSaga(w.account,w.meta.name),'zombie','undead','escaped',Math.random,{name:'Vesper Ash-Tooth'});
     rec.rank=4;rec.bornRarity='crowned';rec.bornAffixes=['bull_rush'];
     w.spawnNemesisActor(rec,{name:w.meta.name,role:'self'},w.zone);
     enemies.push(w.actors.find(a=>a.nemesis?.id===rec.id));slots.push([12,0]);
   }else if(scene==='boss'){
     add('conclave_eldritch_horror',67,-18);
     add('goblin_brute',-8,14,'rare',['iron_poise','thorn_vent']);
   }else if(scene==='siphon'){
     for(const [x,y] of [[-8,-10],[68,-40],[31,36],[113,19]])add('goblin_skirmisher',x,y);
     check(w.promoteMagicPack(enemies,'siphon'),'missing pack');
   }else if(scene==='controller'){
     add('goblin_brute',-11,5,'champion',champ,'Blackbriar');
     add('goblin_skirmisher',58,-21);
   }else if(scene==='common'){
     add('skeleton_warrior',0,0);
   }else{
     add('goblin_brute',-12,0,'crowned',five,'Ragtooth');
     if(scene==='crowd'){
       add('goblin_skirmisher',30,15);
       add('skeleton_warrior',76,-30,'champion',champ,'Shiver');
       add('goblin_brute',-28,-45,'rare',['iron_poise']);
       add('skeleton_warrior',72,33);
       add('zombie',15,-44,'rare',['thorn_vent']);
       add('zombie',-50,39);
       add('goblin_skirmisher',-4,49);
     }
   }
   const tr=[],tiles=[],frames=[];
   const pose=t=>enemies.forEach((a,j)=>{
     const [x,y]=slots[j];a.pos={x:at.x+x+20*(.5-t),y:at.y+y+6*Math.sin(j+t*4)};
     a.facing=Math.atan2(p.pos.y-a.pos.y,p.pos.x-a.pos.x);
   });
   pose(0);
   for(let j=0;j<10;j++){r.render(w);await new Promise(resolve=>setTimeout(resolve,45));}
   const spy=fn=>function(s,...args){shown.add(s);return fn.call(this,s,...args);};
   ctx.fillText=spy(fill);priorOverlay.fillText=spy(overlayFill);
   let original;
   for(let i=0;i<48;i++){
     const restore=seedGlobalRandom(212+i);
     try{
       for(let j=0;j<2;j++){pose((2*i+j)/95);w.update(1/60);}
       if(i===18||i===31)enemies.forEach((a,j)=>a.life=a.maxLife()*((i===18?(scene==='weakpoint'?.88:.73):.46)+.023*j));
       let focus=i<5||i>=43?-1:0;
       if(['crowd','siphon','boss'].includes(scene)&&i>=26&&i<43)focus=1;
       const a=enemies[focus];
       if(scene==='controller')r.padAim=a?{...enemies[1].pos,lockId:a.id}:null;
       else r.hudMouse=a?r.toScreen(a.pos):{x:-1,y:-1};
       if(scene==='couch'){
         const b=enemies[1];
         const seat=w.couchSeats()[0];
         r.couchAims=[{...(a?b.pos:p.pos),lockId:a?b.id:null,color:seat.meta.classDef.color,seatId:seat.id}];
       }
       if(art){
         const aim={x:at.x+14,y:at.y};
         p.facing=0;
         p.casting=i>=8&&i<=38?{inst:art,aim,lockedAim:aim,mode:'cast',elapsed:(i-8)/24,total:1.32,held:false,baseMult:1}:undefined;
       }
       shown.clear();w.texts=[];r.render(w);
       if(sightline&&!before){
         const outlines=enemies.flatMap((e,j)=>r.bodyFocus.has(e.pos)?[j]:[]);
         if(i===21){
           const wanted=({cleave:'012',showstopper:'013',mocking_refrain:'01235',ironbell_step:'01234'})[skill]??(scene==='couch'?'01':'0');
           check(outlines.join('')===wanted,'wrong silhouette set '+outlines+' want '+wanted);
           check(r.bodyFocus.get(a.pos)?.primary,'no primary outline');
           if(art)check(outlines.slice(1).every(j=>!r.bodyFocus.get(enemies[j].pos).primary),'multiple primary outlines');
         }
         if(art&&(i===7||i===39))check(outlines.join('')==='0','cast edge lingered');
         if(i===47){
           if(scene==='couch'){
             check(outlines.join('')==='1'&&!r.guestTargets[0].pointed,'guest lost sticky focus or free aim');
           }else check(outlines.length===0,'stale focus');
         }
       }
       if(art)p.casting=undefined;
       const tile=document.createElement('canvas');tile.width=width;tile.height=height;
       const g=tile.getContext('2d');
       g.drawImage(r.canvas,0,0,r.canvas.width,r.canvas.height,(width-1024)/2,0,1024,508);
       if(r.pixelScale!==1)g.drawImage(r.overlay,(width-1024)/2,0);
       tr.push([focus,...enemies.map(e=>[e.pos.x,e.pos.y,e.rarity??null,e.life,e.magicPackPower,e.eliteAffixes??[]])]);
       if(!before){
         if(i===16||i===38){
           check(r.targetReadout.target===a,'wrong target '+i+' '+r.targetReadout.target?.name+' wanted '+a?.name);
           if(scene!=='boss'||focus===1)check([...shown].some(s=>s.split('  ·  ')[0]===a.name.replace(/^(Rare|Crowned|Champion|Magic) /,'')),'missing name '+a.name+' in '+[...shown].join('|').slice(-260));
           if(scene==='couch')check(r.guestTargets[0]?.target===enemies[1]&&(shown.has('Blackbriar')||shown.has('Blackbriar  ·  Skeleton Warrior')),'guest aim '+r.guestTargets[0]?.target?.name+' '+[...shown].join('|').slice(-330));
           if(scene==='weakpoint'&&i===16)check(a.statuses.some(s=>s.id==='exposed'&&s.window),'missing wound');
           if(scene==='crowned')check(a.eliteAffixes.length===5&&['Stampeding','Soul-Bound','Carapaced','Spined','Soul-Gorged'].every(t=>shown.has(t)),'five affixes '+[...shown].join(' ').slice(-320));
         }
         if(i===47)check(!r.targetReadout.target,'stale target');
       }
       if(i===21)original=cam.still('Previous rank and cursor labels',name,tile);
       if([0,12,21,36,47].includes(i))frames.push(cam.still(name,(i/24).toFixed(2)+' s',tile));
       tiles.push({tile});
     }finally{restore();}
   }
   // Exercise the scaled crest, hidden-body rejection and input handoff
   // separately from the paired timeline. All changes are on the test world.
   if(!before&&scene==='controller'){
     const oldScale=r.pixelScale;
     try{
       r.setRenderScale(.5);r.hudMouse={x:-1,y:-1};r.render(w);
       const a=enemies[1];
       r.hudMouse=r.toScreen(a.pos);r.render(w);
       check(r.targetReadout.target===a,'scaled mouse missed the body');
       const oldPoint=a.pos;
       a.pos={x:a.pos.x+40,y:a.pos.y};a.life=a.maxLife()*.36;
       shown.clear();r.render(w);
       check(r.targetReadout.target===a&&!r.targetReadout.pointed&&shown.has('36%'),'sticky target lost live life');
       check(r.bodyFocus.get(a.pos)?.primary&&!r.bodyFocus.has(oldPoint),'outline did not follow moving target');
       r.hudMouse=r.toScreen(p.pos);r.render(w);
       check(!r.targetReadout.active&&!r.bodyFocus.size,'brief focus stayed after aiming away');
       const ui=__game.ui,root=document.createElement('div'),tab=ui.optionsTab;
       root.id='qa-target-options';document.body.append(root);
       try{
         ui.optionsTab='visuals';ui.renderOptions(root,()=>{});
         const toggle=()=>root.querySelector('#opt-targetfocus');
         check(toggle()?.textContent==='BRIEF','missing brief target option');
         toggle().click();
         check(toggle().textContent==='PERSISTENT'&&opt.targetFocus==='persistent','target mode did not change');
         r.hudMouse=r.toScreen(a.pos);r.render(w);
         r.padAim={...p.pos,lockId:null};r.render(w);
         check(r.targetReadout.target===a&&!r.targetReadout.pointed,'free aim lost its cursor');
         toggle().click();
         check(opt.targetFocus==='brief','target mode did not reset');
       }finally{ui.optionsTab=tab;root.remove();}
       r.padAim={...a.pos,lockId:enemies[0].id};r.render(w);
       check(r.targetReadout.target===enemies[0],'scaled lock');
       r.padAim={...enemies[0].pos,lockId:enemies[0].id};
       enemies[0].burrow={};r.render(w);
       check(!r.targetReadout.active,'burrow leaked the last identity');
       if(sightline){
         r.padAim={...a.pos,lockId:enemies[0].id};r.render(w);
         check(!r.targetReadout.active&&!r.bodyFocus.size,'hidden lock redirected');
         const see=w.lineOfSight;
         try{
           w.lineOfSight=()=>false;r.padAim={...a.pos,lockId:a.id};r.render(w);
           check(!r.targetReadout.active&&!r.bodyFocus.size,'line of sight leak');
         }finally{w.lineOfSight=see;}
         window.sightQA.wardrobe(opt.interfaceStyle,check);
       }
     }finally{r.setRenderScale(oldScale);}
   }
   if(!before&&scene==='couch'){
     // The first guest leaving the aim list must not transfer their target.
     const {targetClasses,TargetInput}=window.targetTest;
     const other=w.addSeat('c2',targetClasses[1],new TargetInput());
     other.couch={pad:2,side:'left'};other.actor.pos={...p.pos};
     r.couchAims.push({...enemies[0].pos,lockId:enemies[0].id,color:'#beebfe',seatId:other.id});
     r.render(w);
     check(r.guestTargets[0].target===enemies[1]&&r.guestTargets[1].target===enemies[0],'mixed guest selections');
     r.couchAims=[{...p.pos,lockId:null,color:'#beebfe',seatId:other.id}];r.render(w);
     check(r.guestTargets.length===1&&r.guestTargets[0].target===enemies[0],'sticky target changed seats');
     r.couchAims=[];r.render(w);
     check(!r.guestTargets.length&&!r.bodyFocus.size,'guest focus outlived the seat');
   }
   const motion=cam.pack(tiles,[{label:name,seconds:21/24}]);motion.fps=24;
   const pairing={tr};
   if(before)return {id,paired:true,pairing,motion,original};
   return {id,paired:true,pairing,motion,name,frames,defaultFrame:2,previousCaption:sightline?'Previous hover treatment':'Field crests and cursor labels',note};
 }catch(e){return {error:id+' '+e.stack};}
 finally{
   opt.interfaceStyle=priorStyle;
   ctx.fillText=fill;priorOverlay.fillText=overlayFill;
   [r.directorFocus,r.directorCinematic,r.worldOnly,opt.floatKinds,opt.noticeChannels,r.baseZoom,r.padAim,r.hudMouse,r.directorClean]=save;
   [opt.enemyRankStyle,opt.uiScale,,opt.hoverNameplates,r.couchAims,opt.targetFocus]=prior;r.setCaptureViewport(prior[2]);reset();
 }
}
