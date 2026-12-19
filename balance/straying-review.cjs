// Paired native pasture encounters, including each animal's own conversion and rescue.
const batch=require('./combat-popup-batch.cjs'), native=require('./reinforcement-review.cjs');
exports.entry=native.entry;
exports.buildPlugins=native.buildPlugins;
const animals={sheep:'wool_sheep',hen:'dooryard_hen',ox:'plow_ox'};
const labels={found:'The distant bell calls',feral:'A broken fold',raid:'The court begins its march',withdraw:'The court takes the fold',
  broken:'The last caller falls',held:'The march is repelled',gathered:'The last stray comes home',empty:'The fold falls silent',
  touch:'The shepherd turns it home',assist:'A farmhand turns it home',home:'Back in the pasture',turn:'The bell claims a stray',lost:'A head is lost'};
const cases=Object.entries(animals).flatMap(([species,monster])=>['touch','assist','home','turn','lost'].map(stage=>({id:'straying-'+species+'-'+stage,monster,stage,label:labels[stage]})));
for(const stage of ['found','feral','raid','withdraw','broken','held','gathered','empty'])cases.push({id:'straying-'+stage,stage,label:labels[stage]});
function encounter({id,stage,monster,label,before}){
  const {makeSimWorld,seedGlobalRandom}=window.familyReview,seed=0xbe1102,restore=seedGlobalRandom(0xbe1107);
  const r=__game.renderer,settings=__game.settings(),saved=[settings.floatKinds,settings.noticeChannels];
  const ctx=document.getElementById('game').getContext('2d'),paint=ctx.fillText;
  const assert=(x,m)=>{if(!x)throw Error(id+' '+m);};
  try{
    const w=makeSimWorld('warrior',seed),p=w.player;w.clientActionHook=()=>{};
    for(let j=1;j<22;j++)w.grantXp(w.meta.xpNeeded-w.meta.xp);
    const zid=w.devMintTileset('farmland',0,5,{seed:771177}),sf=w.sim.strayField,cfg=sf.surge();
    assert(zid&&sf,'no native farm');
    const ground=window.pairedCombat.clearing(w,p,85,[],300);
    const resident=w.createMonster('goblin_skirmisher',5,'enemy');
    assert(ground&&resident,'no farm clearing');
    w.actors=[p,resident];if(w.cull)w.cull.need=Math.max(24,w.cull.need);
    resident.pos=w.findFreeSpot({x:ground.x-175,y:ground.y+135},resident.radius);p.invulnerable=true;
    assert(w.objectiveCountable(resident),'off-camera pack does not keep the farm objective open');
    const loc=(dx,dy)=>({x:ground.x+dx,y:ground.y+dy});
    // Two grazing animals set the fold anchor through the production pasture census.
    for(const dx of [-8,8]){const a=w.createMonster('wool_sheep',5,'enemy');a.pos=loc(dx,0);w.actors.push(a);}
    p.pos=loc(-190,35);
    const weighted=w.weightedPick.bind(w);let nth=0;
    w.weightedPick=(table,...args)=>table===cfg.strayTable?cfg.strayTable[nth++%cfg.strayTable.length].id:weighted(table,...args);
    assert(sf.devIgnite(w.devOverlayView(),zid),'call failed');
    const info=()=>sf.strayingOn(zid),key=info().id;
    if(stage==='feral')sf.markOverrun(key);
    const enter=()=>{const undo=seedGlobalRandom(19271);try{w.updateStrayingScene(.001);}finally{undo();}};
    let sc,target,helper,original,proof=false,warn=false;
    const birth=stage==='turn'?90:24,end=birth+117;
    if(stage!=='found'&&stage!=='feral'){
      enter();sc=w.strayScene;assert(sc,'no scene');
      target=monster?sc.strays.find(s=>s.a.defId===monster):sc.strays[0];assert(target,'species missing');
      for(const [i,s] of sc.strays.entries()){
        s.bellLeft=200;s.a.pos=loc(215+i*9,120);s.a.aiPost={...s.a.pos};
      }
      target.a.pos=loc(stage==='touch'||stage==='assist'?295:115,5);target.a.aiPost={...target.a.pos};
      if(stage==='assist'){helper=w.createMonster('croft_warden',5,'enemy');helper.pos=loc(-155,-35);w.actors.push(helper);}
      if(stage==='home'){p.pos={...target.a.pos};w.updateStrayingScene(.21);assert(target.state==='homing','did not turn home');p.pos=loc(-190,35);target.a.pos=loc(cfg.arriveRadius+57,0);}
      if(['raid','withdraw','held'].includes(stage)){
        const n=stage==='raid'?cfg.raidAt-1:cfg.raidAt;
        for(let j=0;j<n;j++){const s=sc.strays.at(-1);s.bellLeft=0;w.updateStrayingScene(.21);}
        if(stage!=='raid')w.updateStrayingScene(.21);
        assert(sc.thralls.length===n,'no actual changed herd');
        for(const [i,a] of [...sc.callers,...sc.thralls].entries())a.pos={x:sc.rally.x+(i-2)*19,y:sc.rally.y+12+i%2*8};
        if(stage==='held')for(const a of [...sc.callers,...sc.thralls].slice(1))w.kill(a,false,p);
      }
      if(stage==='broken')for(const a of sc.callers.slice(1))w.kill(a,false,p);
      if(stage==='empty'||stage==='gathered'){
        for(const s of [...sc.strays].filter(s=>s!==target)){
          if(stage==='empty')w.kill(s.a,false,p);
          else {s.a.pos={...sc.fold};p.pos={...sc.fold};w.updateStrayingScene(.21);}
          w.updateStrayingScene(.21);
        }
        p.pos=loc(-190,35);
      }
    }
    if(stage==='touch'||stage==='assist'){
      const herder=helper??p;herder.pos={x:target.a.pos.x+(helper?cfg.assistRadius:cfg.herdRadius)+24,y:target.a.pos.y+2};herder.facing=Math.PI;
    }
    if(stage==='turn'||stage==='lost')p.pos={x:target.a.pos.x,y:target.a.pos.y+106};
    if(['broken','held','withdraw','raid'].includes(stage))p.pos={x:sc.rally.x,y:sc.rally.y+98};
    if(stage==='feral'||stage==='found')p.pos=loc(52,62);
    const stageText={found:'The fold has gone astray in '+w.zone.name+' — a bell calls it away. Walk the strays home.',
      feral:w.zone.name+' has gone feral — the fold is broken here.',raid:'THE BELL TURNS — the changed march on the steading!',
      withdraw:'The bell recedes — the changed go with it. The fields run feral.',broken:'The call breaks — the strays remember themselves.',
      gathered:'The call breaks — the strays remember themselves.',empty:'The call breaks — the strays remember themselves.',
      held:'The fold holds. The drovers breathe.',touch:target?.a.name+' remembers the fold',assist:target?.a.name+' remembers the fold',
      turn:'a head goes to the bell…',lost:'a head is lost…',home:'home safe'};
    const caption=stageText[stage],isNotice=!monster;
    const note={found:'The bell-court and loose livestock appear at their pasture seats.',feral:'The lost fold is still feral when revisited.',
      raid:'The third conversion wakes the court and starts its march.',withdraw:'The raid clock expires and the surviving changed leave the field.',
      broken:'The last caller falls during gathering. The living strays regain their pasture posts.',held:'The last marching enemy falls. The drovers award relief.',
      gathered:'Every head has reached the fold. The call ends and the drovers pay out.',empty:'All the loose animals were lost before the court could muster.',
      touch:'The player enters herding range. The animal starts its own trek home.',assist:'A freehold farmhand finds the loose animal and sends it home.',
      home:'Crossing the fold threshold banks one return and its XP.',turn:'The clock runs out. The native conversion table supplies the body that walks to the bell.',
      lost:'The stray dies in the field. Its loss is recorded and it cannot be returned.'}[stage];
    const sites=[{file:'src/engine/world.ts',line:({found:21633,feral:21633,raid:21707,withdraw:21717,broken:21870,held:21870,gathered:21870,empty:21870,touch:21799,assist:21799,home:21830,turn:21819,lost:21771})[stage]}];
    const cam=window.pairedCombat.camera(w,r,before,480,300,false),tiles=[],frames=[],seen=[],ink=new Set();
    const say=w.text.bind(w),notice=w.notice.bind(w);
    w.text=(...args)=>{seen.push(args[1]);return say(...args);};w.notice=(...args)=>{seen.push(args[0]);return notice(...args);};
    ctx.fillText=function(t,...args){ink.add(t);return paint.call(this,t,...args);};
    w.flashes=[];w.texts=[];w.notices=[];
    settings.floatKinds=Object.fromEntries(window.popupBatch.floatKinds().map(k=>[k.id,before]));
    settings.noticeChannels=Object.fromEntries(['events','world','war','civic'].map(k=>[k,before]));
    r.worldOnly=false;r.directorCinematic=false;
    const origin=target?{...target.a.pos}:ground;
    const fold=sc?.fold??ground;
    let focus=['raid','withdraw','broken','held'].includes(stage)?sc.rally:['gathered','empty','feral','found'].includes(stage)?fold:origin;
    let fired=-1,changed,cutFrame;
    const beforeInfo=info(),bank=w.ledger.strays_returned??0;
    for(let tick=0;tick<=end;tick++){
      // Stage only the approach and the event clocks. The normal event driver performs each result.
      if(stage==='turn'&&tick===0)target.bellLeft=birth/60;
      if(stage==='touch'||stage==='assist'){
        const herder=helper??p;
        if(tick<birth+31)w.moveActor(herder,-1,0,1/60);
      }
      if(tick===birth){
        if(stage==='found'||stage==='feral')enter();
        if(stage==='lost'||stage==='empty')w.kill(target.a,false,p);
        if(stage==='raid')sc.strays.at(-1).bellLeft=0;
        if(stage==='withdraw'){const record=sf.strayings.find(s=>s.id===key);record.clock=0;sf.update(1/60,w.devOverlayView());}
        if(stage==='held'||stage==='broken')w.kill(sc.callers[0],false,p);
        if(stage==='gathered'){p.pos={...sc.fold};target.a.pos={...sc.fold};}
        if(sc)sc.sweepAcc=.2;
      }
      // Discovery is a once-per-visit event. Keep the world running while it approaches.
      if(tick<birth&&(stage==='found'||stage==='feral')){
        w.time+=1/60;
      }else w.update(1/60);
      if(stage==='found'&&w.strayScene)focus=w.strayScene.fold;
      if(stage==='feral')focus=ground;
      if(stage==='turn')changed=sc.thralls.find(a=>a.defId===cfg.convertTo[monster]);
      const firedNow=monster?stage==='turn'?!!changed:stage==='home'?info()?.returned>beforeInfo.returned:
        stage==='lost'?!sc.strays.includes(target):target.state==='homing':stage==='found'||stage==='feral'?w.materializedStrayings.has(key):
        stage==='raid'?sc.phase==='raid':stage==='withdraw'?!w.strayScene:!info();
      if(firedNow&&fired<0)fired=tick;
      if(w.flashes.some(f=>f.fx==='world:fold_warning'))warn=true;
      if(w.flashes.some(f=>f.fx==='world:fold_'+(stage==='assist'?'touch':stage)))proof=true;
      if(tick%3)continue;
      const center={x:focus.x,y:focus.y-15};if(stage==='home'){center.x=(target.a.pos.x+sc.fold.x)/2-5;center.y=(target.a.pos.y+sc.fold.y)/2-9;}
      if(stage==='touch'||stage==='assist'){const q=Math.max(0,Math.min(1,tick/(birth+30)));center.x=target.a.pos.x+22*(1-q);center.y=target.a.pos.y-10;}
      if(stage==='turn'&&changed){
        const progress=Math.min(1,(tick-fired)/16),follow=progress*progress*(3-2*progress);
        center.x+=(changed.pos.x-center.x)*follow;center.y+=(changed.pos.y-12-center.y)*follow;
        assert(Math.abs(changed.pos.x-center.x)<72&&Math.abs(changed.pos.y-center.y)<54,'converted animal left the shot');
      }
      const span=stage==='home'?210:monster?Math.max(192,caption.length*8.7):255;r.setBaseZoom(Math.min(3,730/span));
      ink.clear();const undo=seedGlobalRandom(9305+tick);let tile;
      // Let the first action read, then show its other end: an opening call
      // leads out to the bell, and a finished march cuts back to the fold.
      const second=stage==='found'?w.strayScene?.rally:['held','withdraw','broken'].includes(stage)?fold:null;
      const cut=second && tick>=birth+60;
      try{tile=cam.render(cut?{x:second.x,y:second.y-12}:center,span);}finally{undo();}
      if(second && !cut)cutFrame=tile;
      if(cut && cutFrame && tick<birth+75){
        const g=tile.getContext('2d'),q=(tick-birth-60)/15;g.save();g.globalAlpha=1-q*q*(3-2*q);g.drawImage(cutFrame,0,0);g.restore();
      }
      if(before&&isNotice&&seen.includes(caption)){
        const strip=document.createElement('canvas');strip.width=900;strip.height=90;
        const g=strip.getContext('2d'),orig=g.fillText.bind(g);
        g.fillText=(s,...a)=>{ink.add(s);orig(s,...a);};
        r.drawNoticeFeed.call({ctx:g,uiW:900,uiH:200,getSettings:()=>({...settings,noticeAnchor:'top',noticeSec:4})},{time:w.time,notices:w.notices.filter(n=>n.text===caption)});
        const overlay=tile.getContext('2d');overlay.fillStyle='rgba(22,18,16,.83)';overlay.fillRect(0,3,480,22);overlay.drawImage(strip,0,41,900,32,0,4,480,20);
      }
      if(!before){assert(!ink.has(caption),'retired caption painted');assert(!w.texts.some(t=>!t.kind&&ink.has(t.text)),'unclassified text '+w.texts.map(x=>x.text));}
      tiles.push({tick,tile});
      if(before&&!original&&ink.has(caption)&&fired>=0)original=cam.still(isNotice?'Original event bulletin':'Original combat caption',caption,tile);
      if(fired>=0&&!frames.length&&tick-fired>=32)frames.push(cam.still(label,note,tile));
    }
    assert((stage==='touch'||stage==='assist'||stage==='home'?fired>=3:fired>=birth-2),'incorrect trigger tick '+fired);
    assert(seen.includes(caption)===before,'incorrect caption emission '+seen);
    assert(before?original:proof,'missing '+(before?'original '+caption:'revised motion'));
    if(!before&&stage==='turn')assert(warn,'no warning before conversion');
    if(stage==='home')assert((w.ledger.strays_returned??0)===bank+1,'wrong rescue ledger');
    if(stage==='turn')assert(info().converted===beforeInfo.converted+1&&changed.tag==='drove_thrall','wrong conversion');
    if(stage==='withdraw')assert(info()?.phase==='overrun','no feral hold');
    if(stage==='held'||stage==='broken'||stage==='gathered'||stage==='empty')assert((w.ledger.strayings_relieved??0)>0,'no resolution credit');
    const pairing={fold,focus,origin,fired,zid,...(changed?{changed:changed.defId}:{})},markers=[{label,seconds:fired/60}];
    if(['found','held','withdraw','broken'].includes(stage))markers.push({label:stage==='found'?'At the bell-court':'Back at the fold',seconds:(birth+60)/60});
    const motion=cam.pack(tiles,markers);
    if(before)return {id,paired:true,pairing,motion,original};
    const name=monster?target.a.name:'The Straying';
    return {id,paired:true,pairing,motion,name:name+' · '+label,previousCaption:caption,archiveOwner:'straying-'+stage,archiveSites:sites,recordedAt:sites,note,
      frames:[cam.still('Before the transition','The pasture before the event.',tiles[0].tile),...frames,cam.still('After the transition',note,tiles.at(-1).tile)],defaultFrame:1};
  }finally{ctx.fillText=paint;[settings.floatKinds,settings.noticeChannels]=saved;restore();}
}
exports.inspectBatches=(win,base,refresh)=>{const filter=process.env.POPUP_REVIEW_CASE?.split(',');
  return batch.captureEncounters(win,base,refresh,process.argv.includes('--straying-before'),cases.filter(c=>!filter||filter.includes(c.id)),encounter);};
