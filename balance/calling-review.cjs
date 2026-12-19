// Paired in-game discoveries and hand-ins. Select one with POPUP_REVIEW_CASE.
const batch=require('./combat-popup-batch.cjs');
const cases=[
  {"id":"calling-greenwarden-heard","key":"greenwarden","mode":"heard","name":"Greenwarden / First discovery","note":"A bud swells above the warden, opens into a crown and sends a leaf toward the visitor.","biome":"forest","line":542,"site":"heartwood_warden"},
  {"id":"calling-greenwarden-silent","key":"greenwarden","mode":"silent","name":"Greenwarden / Dormant shrine","note":"The shoot bends back on itself. A faded leaf drops at the roots.","biome":"forest","line":542,"site":"heartwood_warden"},
  {"id":"calling-stonewrought-heard","key":"stonewrought","mode":"heard","name":"Stonewrought / First discovery","note":"Lodged stones rise around the menhir as gold seams climb the face.","biome":"highland","line":1238,"site":"stonefather_menhir"},
  {"id":"calling-stonewrought-silent","key":"stonewrought","mode":"silent","name":"Stonewrought / Dormant shrine","note":"The slabs strain, grind shut and shed a little grit.","biome":"highland","line":1238,"site":"stonefather_menhir"},
  {"id":"calling-packwarden-heard","key":"packwarden","mode":"heard","name":"Packwarden / First discovery","note":"Paired pawprints come out of hiding and circle the pack stone.","biome":"taiga","line":1406,"site":"pack_stone"},
  {"id":"calling-packwarden-silent","key":"packwarden","mode":"silent","name":"Packwarden / Dormant shrine","note":"A pair of watchful eyes narrows. The short trail turns back.","biome":"taiga","line":1406,"site":"pack_stone"},
  {"id":"calling-swordsaint-heard","key":"swordsaint","mode":"heard","name":"Swordsaint / First discovery","note":"The barrow doors open a sliver. A silver edge passes through the opening.","biome":"ossuary","line":1530,"site":"barrow_stone"},
  {"id":"calling-swordsaint-silent","key":"swordsaint","mode":"silent","name":"Swordsaint / Dormant shrine","note":"The barrow doors close on a sliver of steel and the crossbar settles.","biome":"ossuary","line":1530,"site":"barrow_stone"},
  {"id":"calling-enginewright-heard","key":"enginewright","mode":"heard","name":"Enginewright / First discovery","note":"A pair of gears engages in the wreck. The escapement ticks into motion.","biome":"jungle","line":1695,"site":"gearwright_wreck"},
  {"id":"calling-enginewright-silent","key":"enginewright","mode":"silent","name":"Enginewright / Dormant shrine","note":"A rusty gear catches on its pawl and recoils to rest.","biome":"jungle","line":1695,"site":"gearwright_wreck"},
  {"id":"calling-stillmind-heard","key":"stillmind","mode":"heard","name":"Stillmind / First discovery","note":"Two breaths of mist settle into the basin. Its reflection sends a pearl across the surface.","biome":"foothills","line":1904,"site":"stillwater_basin"},
  {"id":"calling-swarmlord-heard","key":"swarmlord","mode":"heard","name":"Swarmlord / First discovery","note":"Cells open in succession and a flight of small wings turns toward the caller.","biome":"hivesands","line":1954,"site":"brood_heart"},
  {"id":"calling-swarmlord-silent","key":"swarmlord","mode":"silent","name":"Swarmlord / Dormant shrine","note":"The brood folds its wings and amber shutters close over the cells.","biome":"hivesands","line":1954,"site":"brood_heart"},
  {"id":"calling-harborwarden-heard","key":"harborwarden","mode":"heard","name":"Harborwarden / First discovery","note":"A mooring rope curls toward the visitor while foam breaks against the stone.","biome":"beach","line":1320,"site":"mooring_stone"},
  {"id":"calling-warbringer-crest","key":"warbringer","mode":"crest","name":"Warbringer / Vocation unlocked","note":"A war horn throws out two answering brass waves. Red strips snap out from the rim.","biome":"town","site":null},
  {"id":"calling-gravebinder-crest","key":"gravebinder","mode":"crest","name":"Gravebinder / Vocation unlocked","note":"Soul lights slip free of the grave and wind back between ivory ribs.","biome":"town","site":null},
  {"id":"calling-wildstalker-crest","key":"wildstalker","mode":"crest","name":"Wildstalker / Vocation unlocked","note":"A green bow flexes. Twin flights of fletching fan away on the release.","biome":"town","site":null},
  {"id":"calling-archmage-crest","key":"archmage","mode":"crest","name":"Archmage / Vocation unlocked","note":"Nested blue runes turn at different speeds, then align on the central seal.","biome":"town","site":null},
  {"id":"calling-spellblade-crest","key":"spellblade","mode":"crest","name":"Spellblade / Vocation unlocked","note":"A bright edge sweeps out of an arcane filament, leaving a violet afterimage.","biome":"town","site":null},
  {"id":"calling-hierophant-crest","key":"hierophant","mode":"crest","name":"Hierophant / Vocation unlocked","note":"Incense streams from a pair of swinging censers into a sunburst.","biome":"town","site":null},
  {"id":"calling-greenwarden-crest","key":"greenwarden","mode":"crest","name":"Greenwarden / Vocation unlocked","note":"A sapling pushes up through its roots and unfolds a green canopy.","biome":"forest","site":"heartwood_warden"},
  {"id":"calling-plaguelord-crest","key":"plaguelord","mode":"crest","name":"Plaguelord / Vocation unlocked","note":"Swollen pods open into a cloud of drifting yellow-green spores.","biome":"town","site":null},
  {"id":"calling-shadowdancer-crest","key":"shadowdancer","mode":"crest","name":"Shadowdancer / Vocation unlocked","note":"Two shadow silhouettes step apart and slip back beneath one hood.","biome":"town","site":null},
  {"id":"calling-bloodreaver-crest","key":"bloodreaver","mode":"crest","name":"Bloodreaver / Vocation unlocked","note":"Twin crescent edges turn through red ribbons and lock into a cross.","biome":"town","site":null},
  {"id":"calling-stormweaver-crest","key":"stormweaver","mode":"crest","name":"Stormweaver / Vocation unlocked","note":"Forked lightning stitches two rising banks of thundercloud together.","biome":"town","site":null},
  {"id":"calling-bastion-crest","key":"bastion","mode":"crest","name":"Bastion / Vocation unlocked","note":"Side plates slide home and rivets catch the light one by one.","biome":"town","site":null},
  {"id":"calling-corsair-crest","key":"corsair","mode":"crest","name":"Corsair / Vocation unlocked","note":"A billowing triangular sail catches a gust above two curling wakes.","biome":"town","site":null},
  {"id":"calling-ashborn-crest","key":"ashborn","mode":"crest","name":"Ashborn / Vocation unlocked","note":"A black cinder opens and a phoenix fan lifts from the embers.","biome":"town","site":null},
  {"id":"calling-exsanguinator-crest","key":"exsanguinator","mode":"crest","name":"Exsanguinator / Vocation unlocked","note":"Ruby drops trace finely drawn vessels, flowing inward to a single point.","biome":"town","site":null},
  {"id":"calling-stonewrought-crest","key":"stonewrought","mode":"crest","name":"Stonewrought / Vocation unlocked","note":"Granite knuckles interlock around the crest. Amber seams light up from below.","biome":"highland","site":"stonefather_menhir"},
  {"id":"calling-packwarden-crest","key":"packwarden","mode":"crest","name":"Packwarden / Vocation unlocked","note":"Two spectral tracks circle a wolf crest, leaving a short trail of pawprints.","biome":"taiga","site":"pack_stone"},
  {"id":"calling-groundbreaker-crest","key":"groundbreaker","mode":"crest","name":"Groundbreaker / Vocation unlocked","note":"A hammer stroke splits a low shelf of rock into rising stone teeth.","biome":"town","site":null},
  {"id":"calling-spearhead-crest","key":"spearhead","mode":"crest","name":"Spearhead / Vocation unlocked","note":"A line of spear points springs up together behind a broad shield.","biome":"town","site":null},
  {"id":"calling-swordsaint-crest","key":"swordsaint","mode":"crest","name":"Swordsaint / Vocation unlocked","note":"A narrow edge draws a silver cut across the crest and returns to its sheath.","biome":"ossuary","site":"barrow_stone"},
  {"id":"calling-pitfighter-crest","key":"pitfighter","mode":"crest","name":"Pitfighter / Vocation unlocked","note":"Two bound fists close from opposite sides. The impact sheds gold dust.","biome":"town","site":null},
  {"id":"calling-thornwall-crest","key":"thornwall","mode":"crest","name":"Thornwall / Vocation unlocked","note":"A thorny hedge grows from the base and closes into a living rampart.","biome":"town","site":null},
  {"id":"calling-impaler-crest","key":"impaler","mode":"crest","name":"Impaler / Vocation unlocked","note":"A row of barbs rises on alternating beats, then fans outward.","biome":"town","site":null},
  {"id":"calling-enginewright-crest","key":"enginewright","mode":"crest","name":"Enginewright / Vocation unlocked","note":"Meshing wheels wind a brass escapement. Its spring lets go in a quick tick.","biome":"jungle","site":"gearwright_wreck"},
  {"id":"calling-bannerlord-crest","key":"bannerlord","mode":"crest","name":"Bannerlord / Vocation unlocked","note":"Two pennants unroll from their crossbars and take the wind.","biome":"town","site":null},
  {"id":"calling-warchanter-crest","key":"warchanter","mode":"crest","name":"Warchanter / Vocation unlocked","note":"A drum answers with a pair of pulses, lifting small notes on the second beat.","biome":"town","site":null},
  {"id":"calling-veilweaver-crest","key":"veilweaver","mode":"crest","name":"Veilweaver / Vocation unlocked","note":"Two veils cross, parting to reveal opposing masks in the folds.","biome":"town","site":null},
  {"id":"calling-chronarch-crest","key":"chronarch","mode":"crest","name":"Chronarch / Vocation unlocked","note":"Sand runs between the bulbs while the clock hand sweeps back.","biome":"town","site":null},
  {"id":"calling-stillmind-crest","key":"stillmind","mode":"crest","name":"Stillmind / Vocation unlocked","note":"Open palms lift a pearl from the water and settle into stillness.","biome":"foothills","site":"stillwater_basin"},
  {"id":"calling-swarmlord-crest","key":"swarmlord","mode":"crest","name":"Swarmlord / Vocation unlocked","note":"A beetle spreads its wing cases and a brood spirals up around it.","biome":"hivesands","site":"brood_heart"},
  {"id":"calling-harborwarden-crest","key":"harborwarden","mode":"crest","name":"Harborwarden / Vocation unlocked","note":"An anchor catches a mooring line and the last swell breaks against the flukes.","biome":"beach","site":"mooring_stone"},
];
function prepare(row,api,check){
  const {key,mode,site,biome}=row;
  const {makeSimWorld,VOCATIONS,VOCATION_CFG,discoveryKey,ledgerKey,stepKey,QUESTS,START_ZONE,FEATURE,placeZoneAt}=api;
  const v=VOCATIONS[key],crest=mode==='crest',seed=57193+Object.keys(VOCATIONS).indexOf(key)*47;
  const w=makeSimWorld(mode==='silent'?'warrior':v.classId,seed),p=w.player;
  w.account.features.add(FEATURE.QUEST_GIVER);
  w.loadZone(START_ZONE);
  const q=Object.values(QUESTS).find(x=>x.reward?.grantVocation===key);
  check(q,'missing chain reward');
  const found=discoveryKey(key);
  delete w.ledger[found];delete w.account.ledger[ledgerKey(key)];
  if(crest){
    // Begin at the real hand-in, after the field deed. Do not grant the vocation directly.
    for(let i=1;i<v.quest.steps.length;i++)w.ledger[stepKey(key,i)]=1;
    if(site)w.ledger[found]=1;
    w.enrollOdysseyQuest(q,true);
    const aq=w.activeQuests.find(x=>x.questId===q.id);
    check(aq,'missing active quest');
    aq.fieldDone=true;w.completedObjectives.add(aq.zoneId);
  }
  let giver;
  if(site){
    const anchor=w.zone;
    const z=placeZoneAt({x:anchor.map.x+4,y:anchor.map.y+1},anchor,w.zoneMap,w.nextGenId++,{
      tileset:biome,level:12,seed,objectivePool:['clear'],noWeave:true
    });
    w.zoneMap[z.id]=z;w.devMintedZones.add(z.id);w.loadZone(z.id);
    const existing=w.vocationSites.find(s=>s.vocId===key);
    if(!existing){
      p.pos=api.clearing(w,p,180,w.exits.map(e=>e.pos))??api.arenaStage(w);
      p.pos.x-=140;
      check(w.devForceVocationSite(key),'missing shrine');
    }
    giver=w.vocationSites.find(s=>s.vocId===key).npc;
  }else giver=w.actors.find(a=>a.defId===VOCATION_CFG.giver&&!a.dead);
  check(giver,'missing giver');
  p.invulnerable=true;w.meta.xpNeeded=1e8;
  const reach=crest?68:VOCATION_CFG.discoveryRadius;
  let spot;
  for(let i=0;i<16&&!spot;i++){
    const a=(i%2?-1:1)*Math.ceil(i/2)*Math.PI/8;
    const at={x:giver.pos.x+reach*Math.cos(a),y:giver.pos.y+reach*Math.sin(a)};
    if(!w.lineOfSight(at,giver.pos,p.tier,giver.tier)||w.pointInSolid(at,p.radius,p.tier))continue;
    if(crest){
      p.pos={...at};
      if(!w.pendingTurnIns().some(a=>a.questId===q.id))continue;
    }
    spot={...at,a};
  }
  check(spot,'no clear approach');
  const at=d=>({x:giver.pos.x+Math.cos(spot.a)*d,y:giver.pos.y+Math.sin(spot.a)*d});
  p.pos=at(crest?reach:reach+32);p.facing=p.facingPrev=spot.a+Math.PI;
  w.flashes=[];w.texts=[];w.notices=[];w.questGiverDwell=0;
  return {w,p,v,q,giver,found,reach,at,seed};
}
exports.entry=require('./field-dispatch-review.cjs').entry+`
import {placeZoneAt as callingZone} from './engine/worldgen';
import {VOCATIONS as callingProfiles,VOCATION_CFG as callingConfig,vocationDiscoveryKey as callingDiscovery,vocationLedgerKey as callingLedger,vocationStepKey as callingStep,vocationRootId as callingRoot} from './data/vocations';
import {FEATURE as callingFeatures} from './meta/account';
import {VIS_CFG as callingVisuals} from './render/vis/visConfig';
window.callingCourse={ground:callingVisuals.ground,FEATURE:callingFeatures,placeZoneAt:callingZone,
  VOCATIONS:callingProfiles,VOCATION_CFG:callingConfig,discoveryKey:callingDiscovery,ledgerKey:callingLedger,stepKey:callingStep,root:callingRoot,prepare:${prepare.toString()}};`;
exports.buildPlugins=mode=>mode.endsWith('-before')?[{
  name:'original-vocation-captions',enforce:'pre',
  transform(src,id){
    if(!id.split('?')[0].replaceAll('\\','/').endsWith('/src/engine/world.ts'))return;
    const changes=[
      ["    this.callingMoment(vocId, 'crest', seat.actor);","    this.text(vec(seat.actor.pos.x, seat.actor.pos.y - 40),\n      `VOCATION: ${v.name}!`, v.color, 24);\n    this.text(vec(seat.actor.pos.x, seat.actor.pos.y - 12),\n      'Its tree awakens at the heart of the star (P).', '#d8d4c8', 13);"],
      ["          this.callingMoment(site.vocId, 'silent', site.npc);","          this.text(vec(site.npc.pos.x, site.npc.pos.y - 40),\n            'It does not stir for you.', '#8a8678', 13);"],
      ["      this.callingMoment(site.vocId, 'heard', site.npc);","      this.text(vec(site.npc.pos.x, site.npc.pos.y - 44),\n        v.secret.discoveryText ?? `A calling takes notice of you. (${v.name})`, v.color, 16);"],
      ["      const callingAwarded = q.reward.grantVocation && this.grantVocation(q.reward.grantVocation);","      if (q.reward.grantVocation) this.grantVocation(q.reward.grantVocation);"],
      ["        this.rememberNews(headline);\n      }\n      queueWaystar(this.waystars, q, this.time,\n        !posting && !callingAwarded && !campaignIllustrated && q.fieldCue?.kind !== 'trail');","        if (campaignIllustrated || q.fieldCue?.kind==='trail') this.rememberNews(headline);\n        else this.notice(headline, '#ffd700', 18, 'civic');\n      }"],
    ];
    return changes.reduce((source,[now,then])=>source.replace(now,then),src.replaceAll('\r\n','\n'));
  }
}]:[];

function encounter(row){
  const {key,mode,id,name,note,before,line}=row;
  const {camera,originalCaption}=window.pairedCombat,{seedGlobalRandom,makeSimWorld}=window.familyReview;
  const api=window.callingCourse,{ground}=api,{asyncUpload,bakeBudgetMs}=ground;
  const r=__game.renderer,s=__game.settings(),ctx=document.getElementById('game').getContext('2d'),fill=ctx.fillText;
  const saved=[r.directorFocus,r.directorCinematic,r.worldOnly,s.noticeChannels,s.floatKinds];
  const undo=seedGlobalRandom(65000+Object.keys(api.VOCATIONS).indexOf(key));
  const check=(ok,msg)=>{if(!ok)throw Error(id+' '+msg);};
  try{
    ground.asyncUpload=false;ground.bakeBudgetMs=5000;
    const {w,p,v,q,giver,found,at,reach,seed}=api.prepare(row,{...api,...window.pairedCombat,...window.odysseyCourse,makeSimWorld},check);
    const crest=mode==='crest',silent=mode==='silent',tick=crest?53:36,subject=crest?p:giver;
    const caption=crest?'VOCATION: '+v.name+'!':silent?'It does not stir for you.':v.secret.discoveryText;
    const hint='Its tree awakens at the heart of the star (P).',headline='Quest complete: '+q.offerLabel+'!';
    const fx='world:calling_'+mode+'_'+key,issued=[],ink=new Set(),say=w.text.bind(w);
    w.text=(at,txt,...args)=>{issued.push(txt);return say(at,txt,...args);};
    ctx.fillText=function(txt,...args){ink.add(txt);return fill.call(this,txt,...args);};
    s.floatKinds=Object.fromEntries(window.popupBatch.floatKinds().map(k=>[k.id,before]));
    s.noticeChannels=Object.fromEntries(['civic','world','events','war'].map(k=>[k,before]));
    r.directorCinematic=true;r.worldOnly=true;r.setBaseZoom(2);
    const from={...p.pos},site={...giver.pos},aim=at(crest?reach:reach*.39);
    const focus=crest?{x:from.x-12,y:from.y-18}:{x:aim.x,y:aim.y-8};
    const span=crest?219:Math.max(292,3.2*(Math.abs(from.y-focus.y)+20));
    const cam=camera(w,r,before,480,300,true),tiles=[],frames=[];
    const draw=i=>{const restore=seedGlobalRandom(6308+i);try{return cam.render(focus,span);}finally{restore();}};
    const words=crest?[caption,hint]:[caption];
    for(let i=0;i<9;i++)draw(i);
    let seen=0,original,birth=-1,contact;
    for(let i=0;i<=222;i++){
      if(!crest)p.pos=at(Math.max(76,reach+35.5-i));
      const reset=seedGlobalRandom(5570+i);
      try{w.update(1/60);}finally{reset();}
      const ready=crest?w.completedQuests.has(q.id):silent?w.vocationSites.find(s=>s.npc===giver).silentNoted:w.ledger[found];
      const art=w.flashes.filter(f=>f.fx===fx);
      if(before||!ready)check(!art.length,'unexpected art');
      if(ready&&birth<0){
        birth=i;contact={...p.pos};
        check(birth===tick,'expected tick '+tick+' got '+birth);
        if(crest){
          check(w.meta.vocations.includes(key)&&w.meta.allocated.has(api.root(key))&&w.meta.vocationPoints>=q.reward.vocationPoints,'missing unlock');
          check(issued.some(x=>x.includes('vocation point'))===!!q.reward.vocationPoints,'wrong point award');
          if(!before)check(!w.notices.some(e=>e.text===headline),'stacked reward popups');
        }else check(!!w.ledger[found]===!silent,'wrong discovery');
        if(before)check(words.every(x=>issued.includes(x)),'missing original '+JSON.stringify(issued));
        else {
          const wire=window.odysseyCourse.campaignPacket(w,1).flashes.filter(f=>f.fx===fx);
          check(art.length===1&&wire.length===1&&wire[0].arrivalActorId===subject.id,'wrong owner on wire');
        }
      }
      if(i%3)continue;
      ink.clear();const tile=draw(i);
      if(before&&birth>=0){
        for(const word of words)originalCaption(r,s,w,tile,focus,span,false,word,ink);
        if(!original&&words.every(x=>ink.has(x)))original=cam.still('Original popup',caption,tile);
      }
      if(!before){
        check(words.every(x=>!issued.includes(x)&&!ink.has(x)),'old text survived');
        if(art.length&&i%12===0){
          const all=w.flashes;let control;
          try{w.flashes=all.filter(f=>f.fx!==fx);control=draw(i);}finally{w.flashes=all;}
          const bytes=c=>c.getContext('2d').getImageData(0,0,480,300).data,a=bytes(tile),b=bytes(control);let n=0;
          for(let j=0;j<a.length;j+=4)if(Math.max(Math.abs(a[j]-b[j]),Math.abs(a[j+1]-b[j+1]),Math.abs(a[j+2]-b[j+2]))>20)n++;
          if(n>115)seen++;
        }
      }
      const title=({0:crest?'Hand-in':'Approach',72:'Response',99:'Signature',147:'Settling',222:'Aftermath'})[i];
      if(title)frames.push(cam.still(title,note,tile));tiles.push({tile});
    }
    check(birth===tick&&(before?original:seen>=4&&!w.flashes.some(f=>f.fx===fx)),'timing or visibility '+JSON.stringify({birth,seen}));
    const pairing={seed,site,focus,from,contact,zone:w.zone.id,birth,span};
    const motion=cam.pack(tiles,[{label:name,seconds:birth/60}]);
    if(before)return{id,paired:true,pairing,motion,original};
    const sites=(crest?[30708,30710]:silent?[30808]:[30814]).map(line=>({file:'src/engine/world.ts',line}));
    if(!crest&&!silent)sites.push({file:'src/data/vocations.ts',line});
    return{id,paired:true,pairing,motion,name,note,previousCaption:caption,relatedCaptions:words.slice(1),defaultFrame:2,frames,archiveSites:sites,recordedAt:sites,archiveOwner:id};
  }finally{Object.assign(ground,{asyncUpload,bakeBudgetMs});ctx.fillText=fill;[r.directorFocus,r.directorCinematic,r.worldOnly,s.noticeChannels,s.floatKinds]=saved;undo();}
}
exports.inspectBatches=(win,dir,refresh)=>{
  const ids=process.env.POPUP_REVIEW_CASE?.split(',');
  return batch.captureEncounters(win,dir,refresh,process.argv.includes('--calling-before'),
    cases.filter(c=>!ids||ids.includes(c.id)),encounter);
};

// node --require tsx/cjs balance/calling-review.cjs
// Derive the expected roster from gameplay, independently of the gallery.
if(require.main===module){
  const assert=require('node:assert/strict');
  const {VOCATIONS,vocationRootId,vocationLedgerKey,vocationDiscoveryKey}=require('../src/data/vocations');
  const {VOCATION_NODE_ART}=require('../src/data/vocationNodeArt');
  const {ICON_SUBJECTS}=require('../src/render/skillIconArt');
  const {CALLING_MOMENTS,callingKey}=require('../src/data/callingArt');
  const {WORLD_MOMENTS,witnessMomentGaps}=require('../src/data/worldMoments');
  const {FIELD_PERSONAL}=require('../src/data/questFieldArt');
  const {makeSimWorld}=require('../src/sim/arena');
  const {seedGlobalRandom}=require('../src/sim/rng');
  const expected=[];
  for(const v of Object.values(VOCATIONS)){
    const modes=['crest'];
    if(v.secret){
      modes.push('heard');
      if(v.secret.classLockedDiscovery??true)modes.push('silent');
    }
    assert.ok(ICON_SUBJECTS[VOCATION_NODE_ART[v.id].emblem]?.length,v.id);
    for(const mode of modes){
      const k=callingKey(mode,v.id),id='calling-'+v.id+'-'+mode;
      assert.ok(k,id);expected.push(k);
      const rows=cases.filter(c=>c.id===id&&c.key===v.id&&c.mode===mode);
      assert.equal(rows.length,1,id);
      assert.equal(rows[0].site??null,v.secret?.site.npc??null,id);
      assert.equal(WORLD_MOMENTS[k]?.device,v.id,id);
      assert.equal(WORLD_MOMENTS[k]?.stage,mode,id);
      assert.equal(FIELD_PERSONAL.has('world:'+k),mode==='crest',id);
      assert.ok(witnessMomentGaps.has('world:'+k),id);
    }
  }
  assert.deepEqual(expected.sort(),Object.keys(CALLING_MOMENTS).sort());
  assert.equal(cases.length,expected.length);
  const restore=seedGlobalRandom(978);
  try{
    const w=makeSimWorld('warrior',978);
    const count=stage=>w.flashes.filter(f=>f.fx==='world:'+callingKey(stage,'greenwarden')).length;
    const found=vocationDiscoveryKey('greenwarden'),owned=vocationLedgerKey('greenwarden');
    delete w.ledger[found];delete w.account.ledger[owned];
    assert.ok(w.devForceVocationSite('greenwarden'));
    const giver=w.vocationSites.find(s=>s.vocId==='greenwarden').npc;
    w.player.pos={...giver.pos};
    w.updateVocationSites();w.updateVocationSites();
    assert.equal(count('silent'),1);assert.equal(count('heard'),0);assert.ok(!w.ledger[found]);
    w.account.ledger[owned]=1;
    w.updateVocationSites();w.updateVocationSites();
    assert.equal(count('heard'),1);assert.equal(w.ledger[found],1);
    assert.equal(w.grantVocation('greenwarden'),true);
    assert.equal(w.grantVocation('greenwarden'),false);
    assert.equal(count('crest'),1);assert.ok(w.meta.allocated.has(vocationRootId('greenwarden')));
  } finally {restore();}
  console.log('PASS',expected.length,'registered encounters, emblems, attachment, eligibility and duplicate suppression');
}
