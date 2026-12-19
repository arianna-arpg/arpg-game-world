// Two matched native takes per pickup. The reference uses the earlier game renderer.
const base=require('./aftercast-review.cjs');
const batch=require('./combat-popup-batch.cjs');
exports.entry=base.entry;
const cases=[
  ["life","Life · Heartbeat","life","Follow the blood drop to the left vessel."],
  ["mana","Mana · Confluence","mana","Two blue streams braid into the right vessel."],
  ["shield","Shield · Plates","es","Overlapping plates rebuild the crown of the life vessel."],
  ["vigil","Wakeflame · Kindling","wakeflame","The new flame rises from the charge in the buff bar."],
  ["last-life","Life · Last few points","life","Only the missing life returns. Watch the smaller bead.",{"missing":4}],
  ["last-mana","Mana · Last few points","mana","Only the missing mana returns.",{"missing":3}],
  ["last-shield","Shield · Last few points","es","The facets soften near the cap.",{"missing":5}],
  ["life-flask","Life Flask · A second use","life","The left vessel drinks and the Life Flask fills.",{"skills":["life_flask"]}],
  ["mana-flask","Mana Flask · Fresh charge","mana","Mana returns and the Mana Flask gains a charge.",{"skills":["mana_flask"]}],
  ["full-life","Life Flask · Full life","life","Life is full. Only the flask receives the drop.",{"skills":["life_flask"],"missing":0}],
  ["full-mana","Mana Flask · Full mana","mana","Mana is full. Only the flask receives the drop.",{"skills":["mana_flask"],"missing":0}],
  ["full-flask","Life · Sealed flask","life","The flask is full. Only the life vessel responds.",{"skills":["life_flask"],"fullFlask":true}],
  ["catalyst","Catalyst · Shield caught","es","Shield plates return while the Catalyst Flask takes the charge.",{"skills":["catalyst_flask"]}],
  ["founts","Flasks · Shared source","life","Life Flask, Catalyst and Mercury drink. Mana Flask stays still.",{"skills":["life_flask","mana_flask","catalyst_flask","quicksilver_flask"]}],
  ["cindershell","Cindershell · Time returned","wakeflame","The flame is banked. Cindershell recovers one second and stays on cooldown.",{"skills":["cindershell"],"cd":5}],
  ["requiem","Requiem · Ready","wakeflame","The last of the cooldown falls away.",{"skills":["requiem"],"cd":1.6}],
  ["full-vigil","Wakeflame · Full bank","wakeflame","The capped bank stays quiet. Requiem and Cindershell still recover time.",{"skills":["requiem","cindershell"],"cd":1.8,"fullFlame":true}],
  ["siphon","Siphon · Returning life","life","The vessel responds on arrival, even after a long flight.",{"home":true}],
  ["double","Sustain · Two vessels","life mana","Life and mana arrive together. Each flask answers its own source.",{"skills":["life_flask","mana_flask"]}],
  ["cascade","Sustain · Mixed haul","es mana life wakeflame","Watch the three resources and the Wakeflame bank resolve separately.",{"skills":["life_flask","mana_flask","catalyst_flask"],"spread":4}],
  ["ward","Covenant · Excess healing","life","Life is full. A silver knot closes at the foot of the vessel as Ward forms.",{"ward":true,"missing":0}],
  ["split","Covenant · Healing and Ward","life","The red drop restores the missing life. Silver strands bind the overflow into Ward.",{"ward":true,"missing":14}],
  ["full-shield","Catalyst · Full shield","es","Shield stays full while the Catalyst Flask takes a charge.",{"missing":0,"skills":["catalyst_flask"]}],
  ["reserved","Mana · Reserved capacity","mana","The unreserved portion is full. Mercury Flask receives the charge.",{"reserve":true,"missing":0,"skills":["quicksilver_flask"]}]
].map(([key,name,kind,note,extra])=>({id:'orbfall-'+key,name,kind,note,...extra}));
// Restore just the old nominal amount in the in-memory comparison build.
// Both takes still resolve the same native pickups and use the game's own HUD.
exports.buildPlugins=mode=>mode!=='--orbfall-before'?[]:[{
  name:'orbfall-reference',enforce:'pre',
  transform(source,id){
    if(!id.replaceAll('\\','/').endsWith('/src/engine/world.ts'))return;
    const start=source.indexOf('  private pourOrb(');
    const end=source.indexOf("    this.tapCharges(a, 'orbPickup'",start);
    const original=source.slice(start,end);
    const changed=original.replace(/if\s*\(actual\s*>\s*0\)\s*gained\.push\([^\n]+/, "gained.push('+'+orb.amount+' '+def.label);");
    if(start<0||end<start||changed===original)throw Error('Orb comparison path changed');
    return source.slice(0,start)+changed+source.slice(end);
  }
}];
exports.cases=cases;
exports.inspectBatches=(win,dir,refresh)=>{
  const filter=process.env.POPUP_REVIEW_CASE?.split(',');
  const rows=cases.filter(c=>!filter||filter.includes(c.id));
  if(!rows.length)throw Error('No matching encounter');
  return batch.captureEncounters(win,dir,refresh,process.argv.includes('--orbfall-before'),rows,encounter);
};
async function encounter({id,name,note,before,kind,skills=[],cd=0,missing=64,fullFlask,fullFlame,spread=0,home,ward,reserve}){
  const {makeSimWorld,seedGlobalRandom}=window.familyReview;
  const {camera,arenaStage}=window.pairedCombat;
  const opt=__game.settings(),r=__game.renderer;
  const restore=seedGlobalRandom(8611),check=(ok,msg)=>{if(!ok)throw Error(id+' '+msg);};
  const saved=Object.fromEntries(['floatKinds','noticeChannels','uiScale','pickupFeed','pickupFeedSec','pickupSymbolsOnly'].map(k=>[k,opt[k]]));
  const visual=Object.fromEntries(['directorFocus','directorCinematic','worldOnly','padAim','hudMouse','directorClean','couchAims','baseZoom'].map(k=>[k,r[k]]));
  const viewport=r.captureViewport;
  const ctx=r.ctx,overlay=r.overlay.getContext('2d'),fill=ctx.fillText,extraFill=overlay.fillText;
  const shown=new Set(),paint=new Set();
  const spy=fn=>function(s,...args){shown.add(String(s));return fn.call(this,s,...args);};
  try{
    const w=makeSimWorld('warrior',2951),p=w.player;
    p.level=45;w.meta.xpNeeded=1e7;w.nextBearingAt=w.classClaimNextAt=Infinity;
    check(w.devMintTileset('meadow',0,16,{seed:773311}),'arena');
    w.update(1/60);w.actors=[p];w.encounters=[];w.zone.objective={kind:'none'};
    w.exits=[];w.shrines=[];w.altars=[];w.orbs=[];w.drops=[];w.texts=[];w.flashes=[];
    const at=arenaStage(w);p.pos={...at};
    const held=window.sightQA.skill;
    p.skills.fill(null);
    for(const [i,skill] of [...skills,'cleave','fireball'].entries()){
      if(i>=p.skills.length)break;
      p.skills[i]=held(skill);check(p.skills[i]?.def,'unknown Art '+skill);
    }
    p.sheet.setSource('orbfall',[{stat:'energyShield',kind:'flat',value:125},{stat:'life',kind:'flat',value:120},{stat:'mana',kind:'flat',value:110}]);
    if(ward)p.sheet.setSource('covenant',[{stat:'overhealToWard',kind:'override',value:.65}]);
    p.fillResources();
    if(reserve){p.reservedMana=45;p.mana=p.availableMaxMana();}
    p.life-=missing;p.mana-=missing;p.es-=missing;p.esDelay=8;
    if(fullFlame)p.charges.set('wakeflame',5);
    if(fullFlask)p.charges.set('flask_life',3);
    if(id==='orbfall-life-flask')p.charges.set('flask_life',1);
    if(cd)for(const skill of skills)p.cooldowns.set(skill,cd);
    for(const [dx,dy] of [[113,-17],[-119,25],[76,53],[-66,-38]]){
      const a=w.createMonster('skeleton_warrior',16,'enemy');a.invulnerable=true;
      a.pos={x:p.pos.x+dx,y:p.pos.y+dy};a.stationary=true;a.brain=undefined;w.actors.push(a);
    }
    opt.floatKinds=Object.fromEntries(window.popupBatch.floatKinds().map(k=>[k.id,before&&k.id==='gains']));
    opt.noticeChannels=Object.fromEntries(['civic','world','events','war'].map(k=>[k,false]));
    opt.uiScale=1;
    const width=884,height=376,cam=camera(w,r,before,width,height);
    r.couchAims=[];r.setCaptureViewport({w:960,h:500});r.setBaseZoom(1.32);
    r.worldOnly=r.directorCinematic=r.directorClean=false;r.padAim=null;
    r.hudMouse={x:-1,y:-1};r.directorFocus={x:at.x,y:at.y+5};
    if(!home)p.pos.x=at.x-96;
    for(let i=0;i<10;i++){r.render(w);await new Promise(res=>setTimeout(res,37));}
    ctx.fillText=spy(fill);overlay.fillText=spy(extraFill);
    if(id==='orbfall-life'){
      // Exercise the real controls and renderer in this run's disposable profile.
      const ui=__game.ui,root=document.createElement('div'),tab=ui.optionsTab;
      root.id='qa-options';document.body.append(root);
      try{
        ui.optionsTab='news';ui.renderOptions(root,()=>{});
        const feed=()=>root.querySelector('#opt-pickupfeed'),names=()=>root.querySelector('#opt-pickup-symbols');
        const timer=()=>root.querySelector('#opt-pickupsec');
        const checkFeed=(on,text)=>{
          check(feed().textContent===(on?'ON':'OFF')&&names().textContent===(text?'ON':'OFF'),'toggle state');
          check(names().disabled===!on&&timer().disabled===!on,'disabled controls');
          shown.clear();r.render(w);
          check(shown.has('×47')===on&&shown.has('Probe item')===(on&&text),'feed visibility '+on+' '+text);
        };
        w.pickupFeed=[{seatId:w.localSeat.id,label:'Probe item',emblem:'ring',color:'#dfa977',count:47,bornAt:w.time-.2}];
        checkFeed(true,true);timer().value=55;timer().dispatchEvent(new Event('input'));
        names().click();checkFeed(true,false);feed().click();checkFeed(false,false);
        feed().click();checkFeed(true,false);names().click();checkFeed(true,true);
        feed().click();checkFeed(false,true);feed().click();checkFeed(true,true);
        check(opt.pickupFeedSec===5.5&&!opt.floatKinds.pickup,'unrelated settings');
      }finally{ui.optionsTab=tab;root.remove();w.pickupFeed=[];}
    }
    const tr=[],tiles=[],frames=[],kinds=kind.split(' '),collected=[];
    let original,first=-1;
    const pour=w.pourOrb.bind(w);
    w.pourOrb=(a,o)=>{check(a===p,'wrong recipient');collected.push(o.kind);pour(a,o);if(before)a.orbPours=undefined;};
    for(let i=0;i<48;i++){
      const reset=seedGlobalRandom(300+i);
      try{
        // Follow a fixed path past the drops. Magnet movement, collision,
        // payout, cooldowns and the HUD run on the native clock.
        if(!home)p.pos.x=at.x-96+Math.min(i,12+spread*(kinds.length-1))*8;
        if(i===0)for(const [j,k] of kinds.entries())w.orbs.push({
          pos:{x:at.x+(home?-171:j*8*spread),y:at.y+9-j*6},kind:k,tier:p.tier,
          bob:j,amount:k==='wakeflame'?0:36,life:8,homeTo:home?p:undefined,
        });
        w.update(1/48);w.update(1/48);
        if(first<0&&collected.length)first=i;
        for(const row of p.orbPours??[])paint.add(row.lane+'/'+row.target);
        shown.clear();r.render(w);
        const gainText=w.texts.filter(t=>t.kind==='gains').some(t=>shown.has(t.text));
        if(gainText)paint.add('text');
        const tile=document.createElement('canvas');tile.width=width;tile.height=height;
        const g=tile.getContext('2d');
        g.drawImage(r.canvas,0,0,r.canvas.width,r.canvas.height,-38,-115,960,500);
        if(r.pixelScale!==1)g.drawImage(r.overlay,-38,-115);
        tr.push([i,p.life,p.mana,p.es,...(ward||reserve?[p.ward,p.reservedMana]:[]),[...p.charges],[...p.cooldowns],w.orbs.map(o=>[o.kind,o.pos.x,o.pos.y])]);
        if(i===16)original=cam.still('Original pickup',name,tile);
        if([3,11,16,21,32].includes(i))frames.push(cam.still(name,(i/24).toFixed(2)+' s',tile));
        tiles.push({tile});
      }finally{reset();}
    }
    check(collected.length===kinds.length,'missed pickup '+collected);
    check(paint.has('text')===(before&&!fullFlame),'floating text '+[...paint]);
    if(!before){
      if(ward)check(paint.has('pool/ward')&&p.ward>0,'ward gain');
      if(reserve)check(p.reservedMana>0&&p.mana===p.availableMaxMana(),'reservation');
      for(const k of kinds){
        if(k==='wakeflame')check(paint.has('charge/wakeflame')===!fullFlame,'bank feedback '+[...paint]);
        else check(paint.has('pool/'+k)===(missing>0),'pool feedback '+[...paint]);
      }
      for(const skill of skills){
        if(cd)check(paint.has('clock/'+skill),'cooldown '+skill);
        else check(paint.has('charge/flask_'+skill.replace('_flask',''))===(!fullFlask&&
          (skill!=='mana_flask'||kinds.includes('mana'))),'flask '+skill+' '+[...paint]);
      }
      check(!(p.orbPours?.length),'lingering cue');
    }
    const motion=cam.pack(tiles,[{label:name,seconds:first/24}]);motion.fps=24;
    const pairing={tr,collected};
    if(before)return {id,paired:true,pairing,motion,original};
    return {id,paired:true,pairing,motion,name,frames,defaultFrame:2,previousCaption:'Original pickup',note};
  }catch(e){return {error:id+' '+e.stack};}
  finally{
    ctx.fillText=fill;overlay.fillText=extraFill;
    Object.assign(opt,saved);Object.assign(r,visual);r.setCaptureViewport(viewport);restore();
  }
}
