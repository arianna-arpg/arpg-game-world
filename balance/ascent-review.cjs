// Real combat credit and the class claim sweep, recorded with matched seeds and cameras.
const batch=require('./combat-popup-batch.cjs');
const cases=[
  ...["Warrior","Magician","Rogue","Berserker","Sorcerer","Ranger","Guardian","Summoner","Swashbuckler","Juggernaut","Pyromancer","Assassin","Necromancer","Cleric","Tamer","Breaker","Vanguard","Blademaster","Brawler","Sentinel","Lancer","Trapper","Warlord","Skald","Beguiler","Chronomancer","Ascetic","Hivecaller","Wallwright","Matador","Flagellant","Falconer","Sharper","Firebrand","Runeweaver","Resonator","Spellblade","Cryomancer","Apothecary"].map((name,i)=>[name.toLowerCase(),'level',name+' / Level gained',
    'The same golden point rises above twin chevrons for every class.',12501+i]),
  ["berserker","discover","Berserker / Class discovered","The vault doors part to reveal a new class. Twin hatchets scissor through a red flare.",12540],
  ["sorcerer","discover","Sorcerer / Class discovered","The vault doors part to reveal a new class. Three satellites spiral into the violet core.",12541],
  ["ranger","discover","Ranger / Class discovered","The vault doors part to reveal a new class. Fletchings spread into a volley.",12542],
  ["guardian","discover","Guardian / Class discovered","The vault doors part to reveal a new class. A golden hammer calls down a shaft of light.",12543],
  ["summoner","discover","Summoner / Class discovered","The vault doors part to reveal a new class. A pair of little spirits gathers in the summoning fold.",12544],
  ["swashbuckler","discover","Swashbuckler / Class discovered","The vault doors part to reveal a new class. A buckler rolls out through a curling wake.",12545],
  ["juggernaut","discover","Juggernaut / Class discovered","The vault doors part to reveal a new class. Blue stone blocks seat themselves around a heavy core.",12546],
  ["pyromancer","discover","Pyromancer / Class discovered","The vault doors part to reveal a new class. A firebird rises through a fan of embers.",12547],
  ["assassin","discover","Assassin / Class discovered","The vault doors part to reveal a new class. Twin edges meet behind a narrow flash.",12548],
  ["necromancer","discover","Necromancer / Class discovered","The vault doors part to reveal a new class. Bone fragments draw a pair of souls inward.",12549],
  ["cleric","discover","Cleric / Class discovered","The vault doors part to reveal a new class. Two wisps of incense rise through an opening halo.",12550],
  ["tamer","discover","Tamer / Class discovered","The vault doors part to reveal a new class. Pawprints bound up from alternating sides.",12551],
  ["breaker","discover","Breaker / Class discovered","The vault doors part to reveal a new class. A split ridge pitches stone chips upward.",12552],
  ["vanguard","discover","Vanguard / Class discovered","The vault doors part to reveal a new class. A wall of overlapping shields surges forward.",12553],
  ["blademaster","discover","Blademaster / Class discovered","The vault doors part to reveal a new class. A silver draw leaves a thinning crescent.",12554],
  ["brawler","discover","Brawler / Class discovered","The vault doors part to reveal a new class. Two wrapped fists meet in a golden spark.",12555],
  ["sentinel","discover","Sentinel / Class discovered","The vault doors part to reveal a new class. Hooked briars grow into a defensive hedge.",12556],
  ["lancer","discover","Lancer / Class discovered","The vault doors part to reveal a new class. A fan of points thrusts out from a common shaft.",12557],
  ["trapper","discover","Trapper / Class discovered","The vault doors part to reveal a new class. Toothed jaws swing together on a brass pivot.",12558],
  ["warlord","discover","Warlord / Class discovered","The vault doors part to reveal a new class. A standard unfurls in the wind.",12559],
  ["skald","discover","Skald / Class discovered","The vault doors part to reveal a new class. Two notes rise over a rippling stave.",12560],
  ["beguiler","discover","Beguiler / Class discovered","The vault doors part to reveal a new class. Twin faces slip out of a folded veil.",12561],
  ["chronomancer","discover","Chronomancer / Class discovered","The vault doors part to reveal a new class. A hand sweeps back through glowing hour marks.",12562],
  ["ascetic","discover","Ascetic / Class discovered","The vault doors part to reveal a new class. Lotus petals unfurl in still water.",12563],
  ["hivecaller","discover","Hivecaller / Class discovered","The vault doors part to reveal a new class. Wing cases part as the brood takes flight.",12564],
  ["wallwright","discover","Wallwright / Class discovered","The vault doors part to reveal a new class. Interlocking courses of masonry climb into place.",12565],
  ["matador","discover","Matador / Class discovered","The vault doors part to reveal a new class. A scarlet cape rolls past a pair of horns.",12566],
  ["flagellant","discover","Flagellant / Class discovered","The vault doors part to reveal a new class. Red beads travel the length of a curling lash.",12567],
  ["falconer","discover","Falconer / Class discovered","The vault doors part to reveal a new class. A diving falcon spreads its flight feathers.",12568],
  ["sharper","discover","Sharper / Class discovered","The vault doors part to reveal a new class. A hand of cards fans open behind the ace.",12569],
  ["firebrand","discover","Firebrand / Class discovered","The vault doors part to reveal a new class. A brass call scatters sparks above a red pennon.",12570],
  ["runeweaver","discover","Runeweaver / Class discovered","The vault doors part to reveal a new class. Woven filaments lock into a bright lattice.",12571],
  ["resonator","discover","Resonator / Class discovered","The vault doors part to reveal a new class. A tuning fork sets off alternating sound waves.",12572],
  ["spellblade","discover","Spellblade / Class discovered","The vault doors part to reveal a new class. Lightning runs from guard to tip.",12573],
  ["cryomancer","discover","Cryomancer / Class discovered","The vault doors part to reveal a new class. Faceted frost grows outward in six branches.",12574],
  ["apothecary","discover","Apothecary / Class discovered","The vault doors part to reveal a new class. A vial bubbles over in green and gold.",12575],
  ["gold_tint","cloth","Wardrobe / Dawn Gold","A spool unwinds into a golden wash.",12576,3],
  ["ember_crown","cloth","Wardrobe / Ember Crown","Sparks wheel over a silk crown.",12577,5],
  ["ember_steps","cloth","Wardrobe / Cinder Steps","A trail of smouldering footprints climbs the cloth.",12578,10],
  ["astral_kin","cloth","Wardrobe / Astral Kin","A winged constellation appears on the cloth.",12579,1],
  ["ember_sigil","cloth","Wardrobe / Lastlight Ember","The stitched avatar catches a single living ember.",12580,1]
].map(([key,mode,name,note,seed,n])=>({key,mode,name,note,seed,n,id:'ascent-'+mode+'-'+key}));
cases.push(
  {"key":"falconer","mode":"discover","name":"Forest / Ranger and Falconer","note":"One hit earns a level on the left and a new class on the right.","id":"ascent-pair-forest","seed":15114,"hero":"ranger","zone":"forest"},
  {"key":"cryomancer","mode":"discover","name":"Cinderlands / Fire and frost","note":"One hit earns a level on the left and a new class on the right.","id":"ascent-pair-cinderlands","seed":15115,"hero":"pyromancer","zone":"cinderlands"},
  {"key":"spellblade","mode":"discover","name":"Taiga / Warrior and Spellblade","note":"One hit earns a level on the left and a new class on the right.","id":"ascent-pair-taiga","seed":15116,"hero":"warrior","zone":"taiga"},
  {"key":"wallwright","mode":"discover","name":"Highlands / Guardian and Wallwright","note":"One hit earns a level on the left and a new class on the right.","id":"ascent-pair-highland","seed":15117,"hero":"guardian","zone":"highland"},
  {"key":"ember_steps","mode":"cloth","name":"Hivesands / Hivecaller and Cinder Steps","note":"One hit earns a level on the left and a Wardrobe reward on the right.","n":10,"id":"ascent-pair-hivesands","seed":15118,"hero":"hivecaller","zone":"hivesands"},
  {"key":"gold_tint","mode":"cloth","name":"Jungle / Apothecary and Dawn Gold","note":"One hit earns a level on the left and a Wardrobe reward on the right.","n":3,"id":"ascent-pair-jungle","seed":15119,"hero":"apothecary","zone":"jungle"}
);
for(const c of cases)if(c.zone==='taiga'||c.zone==='forest'){
  c.triple=true;
  c.note='The level and Dawn Gold arrive together. The class discovery follows as the cloth rolls away.';
}
for (const [finish,name,note] of [
  ['lunar','Moonrise','Silver light gathers in a crescent around the rising point.'],
  ['petal','Wild Rose','Rose petals unfold beneath the rising point.']
])cases.push({...cases[0],finish,id:'ascent-finish-'+finish,name:'Level-up / '+name,note});
for(const [key,name,seed] of [['berserker','Berserker',12540],['spellblade','Spellblade',12574]]){
  cases.push({key,name:'Tracking a rumor / '+name,seed,mode:'discover',id:'ascent-rail-'+key,track:true,
    note:'The gold gauge beside XP follows the pinned rumor. Progress is staged in steps. A melee kill completes the deed and opens the Vault doors.'});
}
// Exercise the same Journal and Wardrobe controls used during play. Render
// off the main document to avoid disturbing the captured battlefield.
function pinCourse(w,api,row,check){
  const a=w.account,root=document.createElement('div');
  const gate=api.CLASS_BUNDLES.find(b=>b.classId===row.key).unlock.objectives[0];
  const panel={worldMap:root,getSettings:()=>__game.settings(),mapTabsHtml:()=>'',closeGlyphHtml:()=>'',
    wireMapTabs(){},setPanelHtml(el,html){el.innerHTML=html;return true;},
    refreshMap(){api.UI.prototype.renderQuestsTab.call(panel,w);}};
  const cloth=document.createElement('div');
  api.renderWardrobe(cloth,{account:a,body:{shape:'circle',radius:16,color:'#ddeeff'},skills:[],save(){},back(){}});
  cloth.querySelector('[data-wd-slot="levelUp"]').click();
  for(const finish of ['level_petal','level_lunar','']){
    cloth.querySelector('[data-wd-id="'+finish+'"]').click();
    cloth.querySelector('[data-wd-equip]').click();
    check((a.cosmetics.loadout.slots.levelUp??'')===finish,'Wardrobe did not switch');
  }
  const revived=api.deserializeAccount(api.serializeAccount(a));
  check(!revived.cosmetics.loadout.slots.levelUp,'default did not restore');
  const set=frac=>a.ledger[gate.ledger]=Math.floor(frac*gate.n);
  set(.23);panel.refreshMap();
  const target=()=>root.querySelector('[data-track-rumor]');
  check(target()&&!root.innerHTML.toLowerCase().includes(row.key),'rumor exposed identity');
  root.querySelector('details[data-class-rumors]').open=true;
  if(!row.before){
    target().click();check(a.trackedClass===row.key,'not pinned');
    check(root.querySelector('details[data-class-rumors]').open,'collapsed during refresh');
    target().click();check(!a.trackedClass,'pinned after cancel');target().click();
    check(api.deserializeAccount(api.serializeAccount(a)).trackedClass===row.key,'lost on save');
  }
  return i=>{
    if(i===21)set(.62);
    if(i===48)a.ledger[gate.ledger]=gate.n-1;
    if(i===79) {
      check(a.ledger[gate.ledger]===gate.n,'melee finish credit');
      check(!a.trackedClass&&a.pendingClassUnlocks.has(row.key),'stale tracking');
      panel.refreshMap();
      check(!target()&&root.textContent.includes('New classes'),'pending Journal');
    }
  };
}
function appendHud(w,r,tile){
  const hud=document.createElement('canvas');hud.width=960;hud.height=300;
  const reader=Object.create(r);
  Object.assign(reader,{ctx:hud.getContext('2d'),uiW:960,uiH:300,
    hudOrbRects:[],hudMetaRects:[],hudSlotRects:[],hudClusterRects:[],statusIconRects:[]});
  reader.drawHudCluster(w,w.localSeat,'center',false);
  tile.getContext('2d').drawImage(hud,0,142,960,158,0,221,480,79);
}
function prepare(row,api,check){
  const {seed,key,mode,n}=row;
  const {CLASSES,CLASS_BUNDLES,makeSimWorld,isVaultAvailable}=api;
  const level=mode==='level',cloth=mode==='cloth';
  const w=makeSimWorld(level?key:row.hero??'warrior',seed),p=w.player,a=w.account;
  if(row.finish)check(api.equipCosmetic(a,'levelUp','level_'+row.finish),'equip finish');
  if(row.hero){
    w.loadZone(api.START_ZONE);
    const base=w.zone;
    const zone=api.placeZoneAt({x:base.map.x+4,y:base.map.y+2},base,w.zoneMap,w.nextGenId++,{
      tileset:row.zone,seed,level:3,objectivePool:['clear'],noWeave:true,
    });
    w.zoneMap[zone.id]=zone;w.devMintedZones.add(zone.id);w.loadZone(zone.id);
    p.pos=api.clearing(w,p,124,w.exits.map(e=>e.pos))??api.arenaStage(w);
    for(const id of ['zombie','goblin_brute']){
      const extra=w.createMonster(id,1,'enemy');
      extra.pos={x:p.pos.x-104,y:p.pos.y+(id==='zombie'?-46:52)};w.actors.push(extra);
    }
  }
  p.invulnerable=true;
  w.classClaimNextAt=1e7;
  if(!(level||row.hero))w.meta.xpNeeded=1e7;
  if(level||row.hero)w.meta.xp=w.meta.xpNeeded-1;
  const points=w.meta.passivePoints,start=p.level;
  const foe=w.createMonster('zombie',1,'enemy');
  foe.pos={x:p.pos.x+58,y:p.pos.y+12};foe.life=1;
  const pack=w.createMonster('goblin_brute',1,'enemy');
  pack.pos={x:p.pos.x+141,y:p.pos.y-34};
  w.actors.push(foe,pack);p.facing=0;
  const cls=CLASSES.find(c=>c.id===key);
  if(!level){
    check(w.metaProgressionActive(),'sealed ledger');
    if(!cloth){
      if(row.hero&&!row.triple)a.cosmetics.grants.push({id:'gold_tint',source:'achievement',reference:'gold_tint'});
      a.unlockedClasses.delete(key);
      a.features.add('bounty_board');a.features.add('quest_giver');
      if(seed%2)a.ledger.account_deaths=1;
    }else{
      // The paired quest rewards also have independent acquisition histories.
      for(const id of ['astral_kin','ember_sigil','gold_tint','ember_crown','ember_steps']){
        if(id!==key)a.cosmetics.grants.push({id,source:'achievement',reference:id});
      }
    }
  }
  const caption=level?'LEVEL UP!':cloth?'New cosmetics unlocked in your Wardrobe.':
    'The '+cls.name+' '+(isVaultAvailable(a)?'is ready in the Vault':'has been discovered')+'. Its arts can now be found, and a new vessel awaits your next waking.';
  w.notices=[];w.texts=[];w.flashes=[];
  const earn=()=>{
    if(!level&&!row.track){
      if(cloth)w.ledger[n===1?'quests_completed':'zones_explored']=n;
      else{
        const gate=CLASS_BUNDLES.find(b=>b.classId===key).unlock.objectives[0];
        w.ledger[gate.ledger]=gate.n??1;
      }
      w.classClaimNextAt=0;
    }
    if(row.track)w.classClaimNextAt=0;
    w.resolveHit(p,row.track?api.makeSkillInstance(api.SKILLS.cleave):p.skills[0],foe,1,0,{physical:120},true);
    check(foe.dead,'hit did not land');
  };
  const ready=()=>level?p.level>start:cloth?a.cosmetics.grants.some(g=>g.id===key):a.pendingClassUnlocks.has(key);
  return {w,p,points,start,foe,caption,earn,ready};
}
exports.entry=require('./field-dispatch-review.cjs').entry+`
import {equipCosmetic as ascentEquip} from './meta/cosmetics';
import {placeZoneAt as ascentZone} from './engine/worldgen';
import {CLASSES as ascentRoster} from './data/classes';
import {CLASS_BUNDLES as ascentGates} from './meta/unlocks';
import {isVaultAvailable as ascentVault} from './meta/account';
import {VIS_CFG as ascentVisuals} from './render/vis/visConfig';
import {UI as ascentUI} from './ui/panels';
import {renderWardrobe as ascentWardrobe} from './ui/wardrobe';
import {serializeAccount as ascentSave,deserializeAccount as ascentRestore} from './meta/account';
window.ascentCourse={pinCourse:${pinCourse.toString()},appendHud:${appendHud.toString()},UI:ascentUI,renderWardrobe:ascentWardrobe,serializeAccount:ascentSave,deserializeAccount:ascentRestore,equipCosmetic:ascentEquip,placeZoneAt:ascentZone,ground:ascentVisuals.ground,CLASSES:ascentRoster,CLASS_BUNDLES:ascentGates,isVaultAvailable:ascentVault,prepare:${prepare.toString()}};`;
exports.buildPlugins=mode=>mode.endsWith('-before')?[{
  name:'original-reward-captions',enforce:'pre',
  transform(src,id){
    if(!id.split('?')[0].replaceAll('\\','/').endsWith('/src/engine/world.ts'))return;
    const changes=[
      ["      void rand(-10,10); // Preserve the retired floater's draw on the simulation stream.\n      const finish=levelFinish(cosmeticPick(cosmeticLoadoutFor(this,seat.home??seat.actor),'levelUp')?.paint);\n      this.ascentMoment(seat.actor,'level',finish.device,finish.color);","      this.text(seat.actor.pos, 'LEVEL UP!', '#ffd700', 24);"],
      ["      this.rememberNews('New cosmetics unlocked in your Wardrobe.');\n      for (const id of cosmeticRewards) this.ascentMoment(this.player,'cloth',id,'#c4b2f2');","      this.notice('New cosmetics unlocked in your Wardrobe.', '#c4b2f2', 16, 'world');"],
      ["      this.rememberNews(`The ${name} ${isVaultAvailable(this.account) ? 'is ready in the Vault' : 'has been discovered'}. Its arts can now be found, and a new vessel awaits your next waking.`);\n      this.ascentMoment(this.player,'discover',u.payload.classId,CLASSES.find(c=>c.id===u.payload.classId)?.color ?? '#8fa8d8');","      this.notice(`The ${name} ${isVaultAvailable(this.account) ? 'is ready in the Vault' : 'has been discovered'}. Its arts can now be found, and a new vessel awaits your next waking.`, '#8fa8d8', 18, 'world');"]
    ];
    return changes.reduce((source,[now,then])=>source.replace(now,then),src.replaceAll('\r\n','\n'));
  }
}]:[];

function encounter(row){
  const {key,mode,id,seed,name,note,before}=row;
  const {camera,originalCaption}=window.pairedCombat,{seedGlobalRandom,makeSimWorld}=window.familyReview;
  const api=window.ascentCourse,{ground}=api,{asyncUpload,bakeBudgetMs}=ground;
  const r=__game.renderer,s=__game.settings(),ctx=document.getElementById('game').getContext('2d'),fill=ctx.fillText;
  const saved=[r.directorFocus,r.directorCinematic,r.worldOnly,s.noticeChannels,s.floatKinds];
  const undo=seedGlobalRandom(seed);
  const check=(ok,msg)=>{if(!ok)throw Error(id+' '+msg);};
  try{
    ground.asyncUpload=false;ground.bakeBudgetMs=5000;
    const {w,p,points,start,foe,caption,ready,earn}=api.prepare(row,{...window.pairedCombat,...window.odysseyCourse,...api,...window.familyReview,makeSimWorld},check);
    const pin=row.track?api.pinCourse(w,api,row,check):null;
    const level=mode==='level',fx='world:ascent_'+mode+'_'+(level?row.finish??'dawn':key),ink=new Set(),issued=[];
    for(const kind of ['text','notice']){
      const say=w[kind].bind(w);
      w[kind]=(...args)=>{issued.push(args[kind==='notice'?0:1]);return say(...args);};
    }
    ctx.fillText=function(txt,...args){ink.add(txt);return fill.call(this,txt,...args);};
    s.floatKinds=Object.fromEntries(window.popupBatch.floatKinds().map(k=>[k.id,before]));
    s.noticeChannels=Object.fromEntries(['civic','world','events','war'].map(k=>[k,before]));
    r.directorCinematic=true;r.worldOnly=true;r.setBaseZoom(2);
    const focus={x:p.pos.x+7,y:p.pos.y-4},span=row.hero?323:278;
    const cam=camera(w,r,before,480,300,true),tiles=[],frames=[];
    const draw=i=>{const restore=seedGlobalRandom(6308+i);try{return cam.render(focus,span);}finally{restore();}};
    for(let i=0;i<7;i++)draw(i);
    let seen=0,original,birth=-1,contact;
    const trigger=row.track?78:36,end=row.triple?339:row.track?258:222,clothFX='world:ascent_cloth_gold_tint';
    const clothText='New cosmetics unlocked in your Wardrobe.';
    let second=-1;
    for(let i=0;i<=end;i++){
      const reset=seedGlobalRandom(7500+i);
      try{pin?.(i);if(i===trigger)earn();w.update(1/60);}finally{reset();}
      const art=w.flashes.filter(f=>f.fx===fx);
      if(before||!ready())check(!art.length,'unexpected art');
      if(ready()&&birth<0){
        birth=i;contact={...p.pos};
        check(birth===trigger&&foe.dead,'wrong threshold '+birth);
        check(issued.some(x=>x==='+'+foe.xpValue+' xp'),'missing kill XP');
        if(level||row.hero)check(p.level===start+1&&w.meta.passivePoints>points,'no point granted');
        if(row.hero)check(issued.includes('LEVEL UP!')===before,'level text');
        if(before)check(issued.includes(caption),'missing original '+issued.join(' '));
        else {
          if(row.hero)check(w.flashes.some(f=>f.fx==='world:ascent_level_dawn'&&f.arrivalActorId===p.id),'missing level art');
          const wire=window.odysseyCourse.campaignPacket(w,1).flashes.filter(f=>f.fx===(row.triple?clothFX:fx));
          check(wire.length===1&&wire[0].arrivalActorId===p.id,'wrong owner on wire');
          check(row.triple?!art.length:art.length===1,'award timing');
          if(row.triple)check(!issued.includes(clothText),'Wardrobe notice survived');
        }
      }
      if(row.triple&&art.length){
        check(!w.flashes.some(f=>f.fx===clothFX),'overlapping rewards');
        if(second<0){
          second=i;
          check(i>160&&i<174&&window.odysseyCourse.campaignPacket(w,1).flashes.some(f=>f.fx===fx&&f.arrivalActorId===p.id),'missing queued class');
        }
      }
      if(i%3)continue;
      ink.clear();const tile=draw(i);
      if(before&&birth>=0){
        originalCaption(r,s,w,tile,focus,span,!level,caption,ink);
        if(row.hero)originalCaption(r,s,w,tile,focus,span,false,'LEVEL UP!',ink);
        if(row.triple){
          const paint=tile.getContext('2d');
          paint.save();paint.translate(0,26);
          originalCaption(r,s,w,tile,focus,span,true,clothText,ink);paint.restore();
          if(i===36)check(ink.has(clothText),'missing third caption');
        }
        if(!original&&ink.has(caption))original=cam.still('Original popup',caption,tile);
      }
      if(!before){
        check(!issued.includes(caption)&&!ink.has(caption),'old text survived');
        if(art.length&&i%12===0){
          const all=w.flashes;let control;
          try{w.flashes=all.filter(f=>f.fx!==fx);control=draw(i);}finally{w.flashes=all;}
          const bytes=c=>c.getContext('2d').getImageData(0,0,480,300).data,a=bytes(tile),b=bytes(control);let n=0;
          for(let j=0;j<a.length;j+=4)if(Math.max(Math.abs(a[j]-b[j]),Math.abs(a[j+1]-b[j+1]),Math.abs(a[j+2]-b[j+2]))>20)n++;
          if(n>115)seen++;
        }
      }
      if(row.track)api.appendHud(w,r,tile);
      const title=i===end?'Aftermath':row.track?({0:'Pinned',39:'Progress',72:'Last deed',141:'Discovery'})[i]:row.triple?({0:'Encounter',60:'Level',93:'Dawn Gold',192:'Vault doors',249:'Class'})[i]:({0:'Encounter',60:'Rising',93:'Signature',126:'Settling'})[i];
      if(title)frames.push(cam.still(title,note,tile));tiles.push({tile});
    }
    check(birth===trigger&&(before?original:seen>=4&&!w.flashes.some(f=>f.fx===fx)),'timing or visibility '+JSON.stringify({birth,seen}));
    const pairing={seed,focus,contact,zone:w.zone.id,birth,span,xp:w.meta.xp,level:p.level,points:w.meta.passivePoints};
    const motion=cam.pack(tiles,[{label:name,seconds:birth/60}]);
    if(before)return{id,paired:true,pairing,motion,original};
    const sites=[{file:'src/engine/world.ts',line:level?24249:mode==='cloth'?6253:6261}];
    if(row.hero)sites.push({file:'src/engine/world.ts',line:24249});
    if(row.triple)sites.push({file:'src/engine/world.ts',line:6253});
    return{id,paired:true,pairing,motion,name,note,previousCaption:caption,relatedCaptions:row.triple?['LEVEL UP!',clothText]:row.hero?['LEVEL UP!']:[],defaultFrame:2,frames,archiveSites:sites,recordedAt:sites,archiveOwner:id};
  }finally{Object.assign(ground,{asyncUpload,bakeBudgetMs});ctx.fillText=fill;[r.directorFocus,r.directorCinematic,r.worldOnly,s.noticeChannels,s.floatKinds]=saved;undo();}
}
exports.inspectBatches=(win,dir,refresh)=>{
  const ids=process.env.POPUP_REVIEW_CASE?.split(',');
  return batch.captureEncounters(win,dir,refresh,process.argv.includes('--ascent-before'),
    cases.filter(c=>!ids||ids.includes(c.id)),encounter);
};

// node --require tsx/cjs balance/ascent-review.cjs
// Derive the full set independently from the playback cases and art registry.
if(require.main===module){
  const assert=require('node:assert/strict');
  const {CLASSES}=require('../src/data/classes');
  const {CLASS_BUNDLES}=require('../src/meta/unlocks');
  const {COSMETICS}=require('../src/engine/cosmetics');
  const {ASCENT_SIGNS,ASCENT_MOMENTS,ascentKey}=require('../src/data/ascentArt');
  const {FIELD_PERSONAL}=require('../src/data/questFieldArt');
  const {witnessMomentGaps,WORLD_MOMENTS}=require('../src/data/worldMoments');
  const {ICON_SUBJECTS}=require('../src/render/skillIconArt');
  const {makeSimWorld}=require('../src/sim/arena');
  const {seedGlobalRandom}=require('../src/sim/rng');
  const roster=[
    ['level','dawn'],...Object.values(COSMETICS).filter(c=>c.slot==='levelUp').map(c=>['level',c.paint.levelFinish]),
    ...CLASS_BUNDLES.map(c=>['discover',c.classId]),
    ...Object.values(COSMETICS).filter(c=>c.acquire.kind==='achievement').map(c=>['cloth',c.id]),
  ];
  const expected=roster.map(([stage,id])=>{
    const key=ascentKey(stage,id);
    assert.ok(key,stage+' / '+id);
    assert.ok(FIELD_PERSONAL.has('world:'+key)&&witnessMomentGaps.has('world:'+key),key);
    assert.equal(WORLD_MOMENTS[key].device,id);
    if(stage==='discover')assert.ok(ICON_SUBJECTS[ASCENT_SIGNS[id]]?.length,id);
    return key;
  }).sort();
  assert.deepEqual(Object.keys(ASCENT_MOMENTS).sort(),expected);
  assert.deepEqual([...new Set(cases.filter(c=>!c.hero).map(c=>ascentKey(c.mode,c.mode==='level'?c.finish??'dawn':c.key)))].sort(),expected);
  assert.equal(new Set(Object.values(ASCENT_SIGNS)).size,CLASSES.length);
  const restore=seedGlobalRandom(4194);
  try{
    const w=makeSimWorld('warrior',4194),p=w.player;
    const guest=w.addSeat('probe',CLASSES.find(c=>c.id==='rogue'),w.localSeat.input);
    guest.actor.cosmeticLoadout={slots:{levelUp:'level_lunar'},skills:{}};
    const points=w.meta.passivePoints;
    const level=p.level;
    const popups=()=>w.flashes.filter(f=>f.fx?.startsWith('world:ascent_'));
    w.grantXp(w.meta.xpNeeded*6);
    assert.ok(p.level>level+1&&w.meta.passivePoints>points+1);
    assert.equal(popups().length,2);
    assert.ok(popups().some(f=>f.fx==='world:ascent_level_dawn'&&f.arrivalActorId===p.id));
    assert.ok(popups().some(f=>f.fx==='world:ascent_level_lunar'&&f.arrivalActorId===guest.actor.id));
    assert.ok(!w.texts.some(x=>x.text==='LEVEL UP!'));
    const solo=makeSimWorld('warrior',4195);
    solo.ledger.quests_completed=1;
    solo.sweepClassClaims();
    const rewarded=solo.account.cosmetics.grants.map(g=>g.id);
    assert.ok(rewarded.includes('ember_sigil')&&rewarded.includes('astral_kin'));
    const seen=new Set();
    for(let i=0;i<320;i++){
      const cloth=solo.flashes.filter(f=>f.fx?.startsWith('world:ascent_cloth_'));
      assert.ok(cloth.length<=1,'overlapping cloth');
      for(const f of cloth)seen.add(f.fx);
      solo.update(1/60);
    }
    assert.deepEqual([...seen].sort(),['world:ascent_cloth_astral_kin','world:ascent_cloth_ember_sigil']);
    assert.ok(!solo.notices.some(n=>n.text.includes('Wardrobe')));
  }finally{restore();}
  const {serializeAccount,deserializeAccount}=require('../src/meta/account');
  const {rumorFraction}=require('../src/render/vis/rumorRail');
  const {equipCosmetic}=require('../src/meta/cosmetics');
  const {classUnlockFor,classRumorRead,classUnlockProgress}=require('../src/meta/unlocks');
  const tracked=makeSimWorld('warrior',4196);
  const account=tracked.account;
  for(const b of CLASS_BUNDLES){
    const id=b.classId;
    const u=classUnlockFor(id);
    account.unlockedClasses.delete(id);
    account.trackedClass=id;
    const view=tracked.ledgerView();
    assert.equal(rumorFraction(tracked),classUnlockProgress(account,u,view).frac);
    assert.ok(!classRumorRead(account,u,view).title.toLowerCase().includes(id));
    account.unlockedClasses.add(id);
  }
  const id='berserker',gates=CLASS_BUNDLES.find(b=>b.classId===id).unlock.objectives;
  account.unlockedClasses.delete(id);
  account.trackedClass=id;
  account.ledger[gates[0].ledger]=1;
  account.ledger[gates[1].ledger]=gates[1].n-1;
  assert.equal(rumorFraction(tracked),(gates[1].n-1)/gates[1].n,'best avenue');
  assert.ok(equipCosmetic(account,'levelUp','level_petal'));
  const saved=serializeAccount(account),restored=deserializeAccount(saved);
  assert.equal(restored.trackedClass,id);
  assert.equal(restored.cosmetics.loadout.slots.levelUp,'level_petal');
  assert.equal(deserializeAccount({...saved,trackedClass:'unknown-class'}).trackedClass,undefined);
  account.ledger[gates[1].ledger]++;
  tracked.sweepClassClaims();
  assert.ok(account.pendingClassUnlocks.has(id)&&!account.trackedClass);
  assert.equal(rumorFraction(tracked),undefined);
  console.log('PASS',expected.length,'milestones, unique emblems, co-op leveling, multi-level credit, and paired quest rewards');
}
