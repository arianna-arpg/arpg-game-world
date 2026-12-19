// Supplements Art encounters with zone arrivals and native field lettering on the shared battle plate.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const encounters=require('./combat-popup-review.cjs'), {retired,options,samplesFor,inventoryKey,describeRuntimeRows}=require('./popup-review-data.cjs');
exports.entry=encounters.entry+"\nimport {MONSTERS} from './data/monsters'; window.reviewMonsters=MONSTERS; import {rollItem as reviewRoll} from './engine/itemgen'; window.reviewRoll=reviewRoll; import {updateAI as reviewEnemyAI} from './engine/ai'; window.reviewCombatStep=(w,dt)=>{if(!w.gameOver)for(const a of w.actors)reviewEnemyAI(a,w,dt); w.update(dt);};";
exports.buildPlugins=encounters.buildPlugins;
function tour(ids) {
  const w=__game.world(),r=__game.renderer,visited=[];
  for (const id of ids) {
    window.popupScene='Zone · '+(w.zoneMap[id].name || id);
    try {
      w.loadZone(id);
      for(let f=0;f<30;f++) {window.reviewCombatStep(w,1/30);window.reviewFrame?.(w,r);}
      r.directorFocus=w.player.pos;r.render(w);
      visited.push({id,arrived:w.zone.id===id});
    } catch(err) {visited.push({id,error:String(err)});}
    finally {window.popupScene=null;}
  }
  return visited;
}
function playMonsters(ids) {
  const r=__game.renderer,{makeSimWorld,seedGlobalRandom}=window.familyReview,results=[];
  for(const id of ids){
    const restore=seedGlobalRandom(7225);
    try {
      const w=makeSimWorld('warrior',7225),p=w.player;
      p.sheet.setSource('review-stamina',[{stat:'life',kind:'override',value:1000000}]);p.fillResources();
      const enemy=w.createMonster(id,12,'enemy');enemy.pos={x:p.pos.x+65,y:p.pos.y};w.actors.push(enemy);
      window.popupScene='Enemy · '+window.reviewMonsters[id].name;
      // The normal AI reads these health thresholds and decides whether to transition.
      for(const fraction of [1,.76,.51,.35,.20,.08]){
        enemy.life=Math.max(1,Math.floor(enemy.maxLife()*fraction));
        const ticks=fraction===1 && (enemy.brain?.impulses?.length || enemy.brain?.script) ? 300 : 30;
        for(let t=0;t<ticks&&!enemy.dead;t++){window.reviewCombatStep(w,1/30);window.reviewFrame?.(w,r);}
        if(fraction===.35){r.directorFocus=p.pos;r.render(w);}
        if(enemy.dead)break;
      }
      results.push({id,phase:enemy.aiPhaseIdx,script:enemy.aiScriptIdx});
    } catch(err){results.push({id,error:String(err)});}
    finally {window.popupScene=null;restore();}
  }
  return results;
}
exports.tour=tour;
exports.playMonsters=playMonsters;
function lootEncounter(){
  const {makeSimWorld,seedGlobalRandom}=window.familyReview,restore=seedGlobalRandom(9302);
  try{
    const w=makeSimWorld('warrior',9302),r=__game.renderer,p=w.player;
    const foe=w.createMonster('zombie',1,'enemy');foe.pos={x:p.pos.x+110,y:p.pos.y};w.actors.push(foe);
    window.popupScene='Equipment · manual pickup, equip and automatic pickup';
    const capture=()=>{window.reviewFrame(w,r);w.texts.length=0;};
    const first=window.reviewRoll({ilvl:5,category:'helmet',rarity:'rare',rng:Math.random});
    const other=window.reviewRoll({ilvl:5,category:'boots',rarity:'magic',rng:Math.random});
    w.dropGearAt(p.pos,first,undefined,true);w.pickupNearestGear(w.localSeat);capture();
    w.equipItem(w.localSeat,first.uid);capture();
    // Exercise the normal low-level refusal first, then meet the item's equipping requirement.
    p.level=20;w.equipItem(w.localSeat,first.uid);capture();
    if(!Object.values(w.localSeat.meta.equipped).some(it=>it?.uid===first.uid))throw Error('Manual pickup/equip fixture failed');
    w.gearVacuum=true;w.dropGearAt(p.pos,other,undefined,true);
    for(let t=0;t<40;t++){window.reviewCombatStep(w,1/30);window.reviewFrame(w,r);}
    if(w.drops.some(d=>d.item?.item?.uid===other.uid))throw Error('Automatic pickup fixture failed');
    window.popupScene='Portal · sealed in the proving grounds';w.castTownPortal(w.localSeat);capture();
  } finally{window.popupScene=null;restore();}
}
function plates(batch) {
  const w=__game.world(),r=__game.renderer,settings=__game.settings(),save=r.ctx;
  const canvas=document.createElement('canvas'),ctx=canvas.getContext('2d',{willReadFrequently:true});
  const at=w.player.pos, res=[];
  try {
    r.ctx=ctx;
    for(const sample of batch) {
      ctx.font='bold '+sample.size+'px Verdana';
      canvas.width=Math.min(2600,Math.ceil(ctx.measureText(r.resolveText(sample.value)).width)+16);
      canvas.height=50;
      ctx.setTransform(1,0,0,1,canvas.width/2-at.x,32-at.y);
      if (sample.kind) settings.floatKinds[sample.kind]=true;
      w.texts.length=0;
      w.text({x:at.x,y:at.y+16},sample.value,sample.color,sample.size,sample.kind,1,undefined,0);
      r.drawTexts(w);
      if (!ctx.getImageData(0,0,canvas.width,canvas.height).data.some((v,i)=>i%4===3&&v>0))
        throw Error('No native lettering for '+sample.id);
      res.push([sample.id,canvas.toDataURL('image/webp',.94)]);
    }
  } finally {r.ctx=save;w.texts.length=0;}
  return res;
}
exports.inspectBatches=async(win,dir,refresh)=>{
  const output=path.join(dir,'combat-popup-review'), read=(base,name)=>JSON.parse(fs.readFileSync(path.join(base,name),'utf8'));
  const js=async(f,arg)=>{
    const record=await win.webContents.executeJavaScript('(()=>{try{return {value:('+f.toString()+')('+JSON.stringify(arg??null)+')}}catch(e){return {error:String(e.stack||e)}}})()');
    if(record.error)throw Error(record.error);
    return record.value;
  };
  await win.webContents.executeJavaScript('__game.hydrated()');
  await js(encounters.begin);
  const rows=read(path.join(dir,'gameplay-text-audit'),'inventory.json').rows, key=inventoryKey(rows);
  const arts=read(output,'encounters.json');
  assert.equal(arts.key,key,'Repeat --popup-encounters for this source inventory');
  let visited,monsters,zoneSamples,frames={};
  await js(require('./popup-live-frames.cjs').arm,rows.flatMap((row,id)=>row.category==='floater'?[id]:[]));
  if(process.env.POPUP_REUSE_OBSERVATIONS==='1') {
    const previous=read(output,'zones.json');assert.equal(previous.key,key,'Zone observations are stale');
    ({visited,monsters,observed:zoneSamples,frames={}}=previous);
  } else {
    const ids=await js(()=>Object.keys(__game.world().zoneMap));visited=[];
    for(let i=0;i<ids.length;i+=4) {refresh();visited.push(...await js(tour,ids.slice(i,i+4)));}
    const monsterIds=await js(()=>Object.keys(window.reviewMonsters));monsters=[];
    for(let i=0;i<monsterIds.length;i+=12){refresh();monsters.push(...await js(playMonsters,monsterIds.slice(i,i+12)));}
    zoneSamples={};
  }
  await js(lootEncounter);
  frames={...frames,...await js(()=>window.popupFrames)};
  const painted=Object.fromEntries(Object.entries(frames).map(([id,{value,scene}])=>[id,[{value,scene}]]));
  zoneSamples=samplesFor(zoneSamples,await js(()=>window.popupSamples),painted);
  fs.writeFileSync(path.join(output,'zones.json'),JSON.stringify({key,visited,monsters,observed:zoneSamples,frames}));
  const all=samplesFor(arts.observed,zoneSamples),batch=[];
  for(const [index,row] of [...describeRuntimeRows(rows,all),...retired].entries()) {
    if (!['retired','floater'].includes(row.category)) continue;
    const color=row.color?.match(/^['"](#[a-f\d]{3,8})['"]$/i)?.[1] || '#f1e8cb';
    const size=Number(row.size)>0 ? Number(row.size) : 13;
    const kind=row.kind?.match(/^['"]([\w-]+)['"]$/)?.[1];
    for(const [j,reading] of options(row,all[index]).entries()) {
      if (!reading.value.trim()) continue;
      batch.push({id:index+'-'+j,value:reading.value,color,size,kind});
    }
  }
  await js(()=>{const w=__game.world(),r=__game.renderer,s=__game.settings();
    w.loadZone('crossroads');w.player.aims=false;s.damageEffectLabels=false;s.floatingTextAvoidance=false;
    r.directorFocus=w.player.pos;r.render(w);});
  const ink={};
  for(let i=0;i<batch.length;i+=24) {refresh();Object.assign(ink,Object.fromEntries(await js(plates,batch.slice(i,i+24))));}
  fs.writeFileSync(path.join(output,'ink.json'),JSON.stringify(ink));
  assert.equal(await js(()=>__game.crash().fatal),null);
  assert.deepEqual(visited.filter(v=>!v.arrived),[],'Zone fixtures that failed');
  assert.deepEqual(monsters.filter(v=>v.error),[],'Monster fixtures that failed');
  console.log(visited.filter(v=>v.arrived).length+'/'+visited.length+' zone arrivals; '+monsters.filter(m=>!m.error).length+'/'+monsters.length+' enemy fixtures; '+Object.keys(ink).length+' native field lettering specimens.');
};
