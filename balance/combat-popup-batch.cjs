// Native before/after course for the vault flood, the Choir and three underfoot deaths.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const family=require('./family-art-review.cjs');
exports.entry=family.entry+`
import {updateAI as popupAI} from './engine/ai';
import {floatKinds as popupKinds} from './world/bulletins';
import {Q_UNMADE as popupVault} from './quests/defs';
window.popupBatch={updateAI:popupAI,floatKinds:popupKinds,vault:popupVault};`;
exports.buildPlugins=mode=>mode==='--combat-batch-before'?family.buildPlugins('--family-arts-before'):[];
function run({id,before}){
  const {makeSimWorld,seedGlobalRandom}=window.familyReview;
  const {updateAI,floatKinds,vault}=window.popupBatch;
  const restore=seedGlobalRandom(81577),r=__game.renderer;
  try{
    const w=makeSimWorld('warrior',81577),p=w.player,game=document.getElementById('game');
    p.invulnerable=true;
    const defs={
      'flooding-vault':['Flooding vault','The vault FLOODS: the walls close in!'],
      'hollow-dirge':['The Hollow Choir’s dirge','A dirge rises…'],
      'skipper-tread':['Mudpot Skipper','splat!','mudpot_skipper','mudSpatter'],
      'scorpion-tread':['Sand Scorpion','crunch!','sand_scorpion','shellFracture'],
      'ant-tread':['Ant Trail','squish!','ant_trail','amberPress'],
    };
    const [name,caption,monster,moment]=defs[id];
    const frames=[],seen=new Set();
    if(id!=='flooding-vault')w.loadZone('crossroads');
    let renderTicks=0;
    const assert=(value,message)=>{if(!value)throw Error(id+': '+message);};
    __game.settings().floatKinds=Object.fromEntries(floatKinds().map(k=>[k.id,before]));
    const tick=()=>{
      if(w.timeflow.worldScale()>0) for(const a of [...w.actors])if(a!==p&&!a.dead)updateAI(a,w,1/60);
      w.update(1/60);
      if(++renderTicks%5===0)r.render(w);
      for(const t of w.texts)seen.add(t.text);
    };
    const advance=n=>{for(let i=0;i<n;i++)tick();};
    const until=(ok,max,why)=>{for(let i=0;i<max&&!ok();i++)tick();assert(ok(),why);};
    const frame=(title,cue,focus,span,zoom=1.5)=>{
      r.setBaseZoom(zoom);r.directorFocus={...focus};r.worldOnly=!before && id==='flooding-vault' && span>650;
      r.directorCinematic=r.worldOnly;
      const texts=w.texts;
      try{if(!before)w.texts=[];r.render(w);}finally{w.texts=texts;}
      const tile=document.createElement('canvas');tile.width=480;tile.height=270;
      const pt=r.toScreen(focus),width=span*r.zoom,height=width*tile.height/tile.width;
      tile.getContext('2d').drawImage(game,pt.x-width/2,pt.y-height/2,width,height,0,0,tile.width,tile.height);
      frames.push({title,cue,image:tile.toDataURL('image/webp',.94)});
    };
    const original=()=>{
      const text=w.texts.find(t=>t.text===caption);assert(text,'archived caption failed to fire');
      frame('Original encounter',caption,text.pos,Math.max(240,caption.length*14));
    };
    let note='';
    if(id==='flooding-vault'){
      w.enrollOdysseyQuest(vault,true);w.loadZone('quest_'+vault.id);
      const boss=w.actors.find(a=>a.defId==='unmade_chronophage');assert(boss&&w.bossRun,'quest arena not seated');
      const center={...w.bossRun.anchor};
      p.pos={x:center.x-90,y:center.y+30};r.directorFocus=center;advance(75);
      const extent=Math.min(w.bossRun.rect.x1-w.bossRun.rect.x0,w.bossRun.rect.y1-w.bossRun.rect.y0);
      const span=Math.max(420,.3*extent)*2.32;
      const overview=title=>frame(title,'The center dais stays dry. Pale surf separates the breathing pockets from deep water and the drop.',center,span,.63);
      if(!before)frame('Dry vault','The stone floor before the Unmade crosses 66% life.',center,span,.63);
      boss.life=.64*boss.maxLife();until(()=>w.airPockets.length===6,180,'missing native flood');
      assert(w.timeflow.worldScale()===0,'flood missed its held reveal');
      if(before)original();
      else{
        assert(!w.timeflow.overlay()?.label,'the time hold still shows its caption');
        overview('Vault floods');
        const pocket=w.airPockets[0],initial=pocket.r;
        assert(w.walk.regionAt(pocket.x,pocket.y)==='air_pocket','missing breathable pocket');
        until(()=>w.timeflow.worldScale()===1,100,'reveal never released');
        const shoreline= {x:pocket.x,y:pocket.y};
        p.pos={...shoreline};advance(12);
        frame('Air pocket','Bubbles rise inside the pocket. Watch its foamy edge against the water.',shoreline,initial*3.2);
        until(()=>pocket.r<initial,550,'relief pocket did not contract');
        frame('First contraction','The outer strip is submerged. The bubbles and foam now border the smaller pocket.',shoreline,initial*3.2);
        assert(pocket.r===initial-14,'wrong contraction');
        assert(w.flashes.some(f=>f.fx==='world:breakingSurf' && f.edgeFrac<1),'contraction missed its wet-side foam');
        const wet=Array.from({length:24},(_,i)=>({x:pocket.x+(pocket.r+50)*Math.cos(i*Math.PI/12),y:pocket.y+(pocket.r+50)*Math.sin(i*Math.PI/12)}))
          .find(pt=>w.walk.regionAt(pt.x,pt.y)==='deep_water');
        assert(wet,'no adjoining deep water');
        p.pos=wet;advance(36);
        const spent=p.survival?.get('breath');
        assert(spent!==undefined,'standing in water failed to drain breath');
        frame('On the waterline','The hero is in deep water just outside the pocket. Crossing the foam into the pocket restores breath.',{x:(wet.x+pocket.x)/2,y:(wet.y+pocket.y)/2},initial*3.1);
        p.pos={...shoreline};advance(36);
        assert((p.survival?.get('breath')??Infinity)>spent,'the air pocket did not restore breath');
        assert(!seen.has('The Crown remembers it is prey, and it BOLTS!'),'duplicate phase caption');
        note='At 66% life the Unmade retreats and the floor floods immediately. The six breathing pockets contract from '+initial+' to '+pocket.r+' on the first three-second beat.';
      }
    }else if(id==='hollow-dirge'){
      const a=w.createMonster('deadwake_hollow_choir',15,'enemy');
      a.pos=w.findFreeSpot({x:p.pos.x+145,y:p.pos.y},a.radius,p.tier);a.tier=p.tier;w.actors.push(a);r.directorFocus=a.pos;
      // Start between impulses and let the normal AI select and expire its next strafe.
      a.aiImpulseNext=w.time+.65;
      if(!before){advance(18);frame('Artillery','The Choir holds its three cowls close while lining up its shots.',a.pos,190);}
      until(()=>a.aiImpulseType==='strafer',180,'strafe never activated');advance(12);
      if(before)original();
      else{
        const idx=a.tellSpecs.findIndex(s=>s.source==='impulsePose:strafer');assert(a.tells[idx]===1,'dirge cue failed to open');
        frame('Dirge rises','Three ivory throats open and violet sound ribbons flare sideways from the cowls.',a.pos,190);
        until(()=>!a.aiImpulseType,260,'strafe never expired');advance(12);
        assert(a.tells[idx]===0,'dirge still visible after the impulse');
        frame('Dirge ends','The throats close and the lateral ribbons disappear when artillery resumes.',a.pos,190);
        note='The cue follows the active strafing impulse, including its variable duration.';
      }
    }else{
      const a=w.createMonster(monster,6,'enemy');
      a.pos=w.findFreeSpot({x:p.pos.x+75,y:p.pos.y},a.radius,p.tier);a.tier=p.tier;w.actors.push(a);r.directorFocus=a.pos;
      // Let the file settle before stepping on the head or a trailing segment.
      advance(2);assert(!a.dead,'early death');
      const contact={...(a.worm?.segments?.at(-1)??a.pos)};
      if(!before)frame('Before the step','The creature is still alive before contact.',a.pos,128,2);
      p.pos={...contact};until(()=>a.dead,8,'tread did not kill');
      if(!before)for(let i=0;i<4;i++){w.moveActor(p,1,0,1/60);tick();}
      else advance(4);
      if(before)original();
      else{
        const flash=w.flashes.find(f=>f.fx==='world:'+moment);
        assert(flash,'missing material impact');
        assert(Math.hypot(flash.pos.x-contact.x,flash.pos.y-contact.y)<p.radius+a.radius+5,'impact missed the foot');
        const focus={...flash.pos};frame('Contact','The impact spreads from the point the foot actually touched.',focus,128,2);
        for(let i=0;i<9;i++){w.moveActor(p,1,0,1/60);tick();}frame('Settling',id==='skipper-tread'?'Wet mud lands in low beads.':id==='scorpion-tread'?'Split shell plates settle in the sand.':'Amber traces remain where the foot crossed the file.',focus,128,2);
        until(()=>!w.flashes.some(f=>f.fx==='world:'+moment),90,'visual failed to expire');
        note='A credited underfoot kill on the normal weight and contact checks.';
      }
    }
    assert(before?seen.has(caption):!seen.has(caption),'incorrect caption emission');
    return {id,name,previousCaption:caption,relatedCaptions:id==='flooding-vault'?['The Crown remembers it is prey, and it BOLTS!','the hour is devoured']:undefined,frames,defaultFrame:1,note};
  }finally{restore();}
}
exports.inspectBatches=(win,base,refresh)=>exports.captureEncounters(win,base,refresh,
  process.argv.includes('--combat-batch-before'),
  ['flooding-vault','hollow-dirge','skipper-tread','scorpion-tread','ant-tread'].map(id=>({id})),run);

exports.captureEncounters=async(win,base,refresh,before,cases,inspect)=>{
  const dir=path.join(base,'combat-popup-review');
  fs.mkdirSync(dir,{recursive:true});
  await win.webContents.executeJavaScript('__game.hydrated()');
  await win.webContents.executeJavaScript("window.requestAnimationFrame=()=>0;__game.account().ledger.prologue_lived=1;__game.devStartRun('warrior');__game.ui.hideAll();__game.step(90);__game.hold(true);");
  for(const entry of cases){
    const {id}=entry;
    refresh();
    const src='(()=>{try{return ('+inspect.toString()+')('+JSON.stringify({...entry,before})+')}catch(e){return {error:e.stack}}})()';
    const result=await win.webContents.executeJavaScript(src);assert.ok(!result.error,result.error);
    if (result.paired) {
      const first=path.join(dir,id+'.original.json');
      if(before)fs.writeFileSync(first,JSON.stringify({original:result.original,originalMotion:result.motion,pairing:result.pairing}));
      else{
        const prior=JSON.parse(fs.readFileSync(first,'utf8'));
        assert.equal(result.motion.count,prior.originalMotion.count,'comparison duration');
        assert.deepEqual(result.motion.markers,prior.originalMotion.markers,'comparison timing');
        assert.deepEqual(result.pairing,prior.pairing,'comparison spawn positions and camera path');
        delete result.pairing;delete prior.pairing;
        delete result.paired;
        fs.writeFileSync(path.join(dir,id+'.encounter.json'),JSON.stringify({...result,...prior}));
      }
      console.log(id+' · '+result.motion.count+' '+(before?'original':'text-off')+' frames');
      continue;
    }
    if (result.motion) {
      fs.writeFileSync(path.join(dir,id+'.motion.json'),JSON.stringify(result));
      console.log(id+' · '+result.motion.count+' native frames · '+result.motion.markers.map(m=>m.label+' '+m.seconds.toFixed(2)+'s').join(', '));
      continue;
    }
    const archive=path.join(dir,id+'.before.json');
    if(before)fs.writeFileSync(archive,JSON.stringify(result.frames[0]));
    else{
      result.original=JSON.parse(fs.readFileSync(archive,'utf8'));
      fs.writeFileSync(path.join(dir,id+'.encounter.json'),JSON.stringify(result));
    }
    console.log(id+' · '+result.frames.length+' native '+(before?'before':'text-free')+' frames');
  }
  assert.equal(await win.webContents.executeJavaScript('__game.crash().fatal'),null);
};