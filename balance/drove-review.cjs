// Paired native farm encounters. Stage an actual saved herd, play the field and read its ledger.
const batch=require('./combat-popup-batch.cjs'),native=require('./reinforcement-review.cjs');
exports.entry=native.entry;exports.buildPlugins=native.buildPlugins;
const stock=[
 ['ewe','wool_sheep','fleece','Ewe','small cloven tracks and pale tufts'],
 ['hen','dooryard_hen','claw','Hen','three-toed scratches and copper feathers'],
 ['goose','greylag_goose','web','Goose','broad webbed prints and slate flight feathers'],
 ['ox','plow_ox','hoof','Ox','deep paired hoofprints and a wooden yoke'],
];
const cases=[],add=(stage,title,note,line,k='',monster='',form='plain')=>cases.push({
  id:'drove-'+(k?k+'-':'')+stage.replace('setDown','set-down'),stage,title,note,monster,form,sites:[{file:'src/engine/world.ts',line}]
});
add('wreck','The pen gives way','The lashings spring at the broken mouth of the actual pen. On a distant approach, hoofprints lead back to it.',21948);
for(const [k,m,f,n,read] of stock){
  add('penned',n+' driven home','Pressure moves the animal into the penning ground. Its track ends in pressed straw as the reeve counts it.',22093,k,m,f);
  add('setDown',n+' carried to safety','Crossing the penning ground in a grip earns nothing. Bedding settles under the animal when it is released.',22093,k,m,f);
  add('lost',n+' lost outside the fold','A predator cuts the track short. This animal reads by '+read+'.',22083,k,m,f);
}
add('scavenged','Returning to a scavenged pasture','Pawprints cross the empty ground. A single loose feather turns in their wake.',21948);
add('abandoned','The last head is lost','The final animal falls. The pen mouth gives way and scavenger prints cross the abandoned entrance.',22022);
add('purse','The reeve pays for the survivors','A leather purse opens beside the reeve, and coins roll toward the payment. The settlement reflects the heads that survived.',22136);
add('flawless','The whole fold comes home','A pleated silver rosette and its two ribbons distinguish the extra payment for a flawless return.',22127);
add('reeve','The reeve points out the pay','The reeve extends an open hand toward the dropped pay.',22130);
add('mended','The pen is mended','Fresh lashings draw tight around the splintered ends when the drove resolves. The opening through the pen remains clear.',22136);
function encounter({id,stage,title,note,monster,form,sites,before}){
  const {seedGlobalRandom,makeSimWorld,SKILLS,makeSkillInstance}=window.familyReview,{camera,arenaStage,originalCaption}=window.pairedCombat;
  const undo=seedGlobalRandom(16419),r=__game.renderer,settings=__game.settings(),old=[settings.floatKinds,settings.noticeChannels];
  const ctx=document.getElementById('game').getContext('2d'),fill=ctx.fillText;
  const assert=(ok,msg)=>{if(!ok)throw Error(id+' '+msg);};
  try{
    const w=makeSimWorld('warrior',77331),p=w.player;p.invulnerable=true;w.clientActionHook=()=>{};
    for(let i=1;i<16;i++)w.grantXp(w.meta.xpNeeded-w.meta.xp);
    const zid=w.devMintTileset('farmland',0,5,{seed:771177});assert(zid,'no farm');
    for(let i=0;i<3;i++)w.update(1/60);
    const at=arenaStage(w),pos=(x,y)=>({x:at.x+x,y:at.y+y});
    const dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y),point=(center,d,a)=>({x:center.x+d*Math.cos(a),y:center.y+d*Math.sin(a)});
    const move=(a,spot)=>{a.pos=w.findFreeSpot(w.clampPos(spot,a.radius),a.radius);};
    const guard=w.createMonster('goblin_skirmisher',3,'enemy');move(guard,pos(-430,240));guard.untargetable=true;
    w.actors=[p,guard,...w.livingSpawners()];if(w.cull)w.cull.need=Math.max(24,w.cull.need);
    const df=w.sim.droveField,cfg=df.surge(),found=stage==='wreck'||stage==='scavenged',pay=['mended','purse','flawless','reeve'].includes(stage);
    const held=pay||stage==='setDown',lost=stage==='lost'||stage==='abandoned',isNotice=found||['mended','purse','abandoned'].includes(stage);
    const gateDir=w.droveGapDir(at),mouth=point(at,cfg.penRingR,gateDir),bearing=gateDir+1.05;
    // A real carried animal can cross the outer acceptance boundary without
    // being counted. Use a legal heavyweight carrier, including for the ox.
    p.sheet.setSource('farm-carrier',[{stat:'weight',kind:'flat',value:18},{stat:'gripPower',kind:'flat',value:3}]);
    const seize=makeSkillInstance(SKILLS.seize,1),grip=seize.def.effects.find(f=>f.type==='grabSeize').grab,swing=makeSkillInstance(SKILLS.cleave,1);
    const strings={wreck:'A pen gave way in '+w.zone.name+' — drive the fold back to it ALIVE.',scavenged:'The fold of '+w.zone.name+' is gone — scavengers range the shires.',
      lost:'a head is lost…',penned:'penned!',setDown:'penned!',abandoned:'The last head is lost. The fold is gone — scavengers range the shires.',
      purse:'The fold is gathered — the reeve settles up.',mended:'The fold is gathered — the reeve settles up.',flawless:'every head alive — the flawless rate',reeve:'That’s the lot. Dig in the chest.'};
    const caption=strings[stage],info=()=>df.droveOn(zid),partial=stage==='purse'||stage==='reeve',fx='world:stockyard_'+stage+'_'+form;
    let target,animal,start,fox,key,sc,alreadyPenned=0,initialDropped=0,paidCount=0,penMark=0;
    const override=w.weightedPick.bind(w);w.weightedPick=(table,...rest)=>table===cfg.headTable?(monster||'wool_sheep'):override(table,...rest);
    const prepare=()=>{
      assert(df.devIgnite(w.devOverlayView(),zid),'no spill');key=info().id;
      df.noteStaged(key,6,at.x,at.y);
      if(stage==='scavenged')for(let i=0;i<6;i++)df.noteLost(key);
      if(stage==='abandoned')for(let i=0;i<5;i++)df.noteLost(key);
      if(pay){if(partial)df.noteLost(key);for(let i=0;i<(partial?4:5);i++)df.notePenned(key);}
      alreadyPenned=info().penned;
      w.updateDroveScene(.001);
      sc=w.droveScene;
      if(stage==='scavenged'){assert(info().phase==='scattered'&&!sc,'scavenger ground not active');return;}
      assert(sc&&sc.reeve,'missing pen or reeve');target=sc.heads[0];animal=target.a;
      for(const [i,h] of sc.heads.entries()){
        if(h===target)continue;move(h.a,point(at,300+i*11,bearing+.9+i*.28));h.a.aiPost={...h.a.pos};
      }
      if(found)return;
      move(animal,point(at,cfg.penRadius+(lost?109:stage==='setDown'?27:held?-72:21),bearing));animal.aiPost={...animal.pos};
      if(held){
        p.facing=bearing+Math.PI;move(p,point(animal.pos,p.radius+animal.radius,bearing));
        assert(w.grabSeize(p,seize,animal,grip),'native carry refused '+animal.defId);
        w.updateGrabs(.016);w.updateDroveScene(.21);
        assert(animal.heldBy===p.id && info().penned===alreadyPenned,'carried animal counted early');
      }else if(lost){
        fox=w.createMonster('red_fox',12,'enemy');move(fox,point(animal.pos,28,bearing+Math.PI-.24));w.actors.push(fox);
        move(p,point(at,211,bearing+Math.PI*.85));
      }else move(p,point(animal.pos,cfg.driveRadius+4,bearing));
      start={...animal.pos};initialDropped=w.drops.length;penMark=w.ledger.drove_heads_penned??0;
    };
    move(p,point(at,found?220:290,bearing));if(!found)prepare();
    w.texts=[];w.flashes=[];w.notices=[];
    const seen=[],ink=new Set(),fxs=new Set(),textFn=w.text.bind(w),notice=w.notice.bind(w);
    w.text=(...args)=>{seen.push(args[1]);return textFn(...args);};w.notice=(...args)=>{seen.push(args[0]);return notice(...args);};
    ctx.fillText=function(s,...args){ink.add(s);return fill.call(this,s,...args);};
    settings.floatKinds=Object.fromEntries(window.popupBatch.floatKinds().map(k=>[k.id,before]));
    settings.noticeChannels=Object.fromEntries(['events','world','civic','war'].map(k=>[k,before]));
    const cam=camera(w,r,before,480,300,before&&!isNotice),tiles=[],markers=[{label:title,seconds:.35}];
    r.worldOnly=false;r.directorCinematic=false;
    let original,poster,fired=-1,stop,closed=false,approach,released=false,insideHeld=false;
    for(let tick=0;tick<=174;tick++){
      const reset=seedGlobalRandom(55930+tick);
      try{
        if(tick===21){
          if(found)prepare();
          if(lost){
            assert(!animal.dead,'predator arrived too early');
            for(let i=0;i<5&&!animal.dead;i++)w.resolveHit(fox,fox.skills.find(s=>s?.def.hit)||fox.skills.find(Boolean)||swing,animal,1,0,{physical:animal.maxLife()*24},true);
            assert(animal.dead,'predator did not fell its prey');sc.sweepAcc=.2;
          }
        }
        if(held&&!released){
          assert(animal.heldBy===p.id&&info().penned===alreadyPenned,'early penning or lost grip');
          const d=dist(animal.pos,at);
          if(tick>=21 && insideHeld && d<cfg.penRadius-3){
            w.grabRelease(p);sc.sweepAcc=.2;released=true;
          }else if(d>=cfg.penRadius-9){
            p.facing=Math.atan2(at.y-p.pos.y,at.x-p.pos.x);
            w.moveActor(p,at.x-p.pos.x,at.y-p.pos.y,1/60);
          }
        }
        if(stage==='penned' && (info()?.penned??0)===alreadyPenned){
          // Walk around the animal and press from the outside, as in play.
          const want=point(animal.pos,43,Math.atan2(animal.pos.y-at.y,animal.pos.x-at.x));
          if(dist(p.pos,want)>4)w.moveActor(p,want.x-p.pos.x,want.y-p.pos.y,1/60);
        }
        for(const a of [...w.actors])if(a!==p&&!a.dead)window.popupBatch.updateAI(a,w,1/60);
        w.update(1/60);
        if(held&&!released)insideHeld=animal.heldBy===p.id&&dist(animal.pos,at)<=cfg.penRadius;
        for(const f of w.flashes)if(f.life>0)fxs.add(f.fx);
        const hit=found?!!key:pay?!!w.ledger.droves_gathered:stage==='abandoned'?!!w.ledger.droves_scattered:
          lost?(info()?.lost??0)>0:(w.ledger.drove_heads_penned??0)>penMark;
        if(hit&&fired<0){fired=tick;stop=animal?{...animal.pos}:null;paidCount=w.drops.length-initialDropped;}
        if(pay&&hit)closed=!info()&&w.doodads.some(d=>d.eventDress==='drove'&&d.evap);
      }finally{reset();}
      if(tick%3)continue;
      let focus=animal?.pos??mouth,span=184;
      if(stage==='wreck'){
        // Show the cue on approach, then the mouth it points towards.
        focus=tick<52?p.pos:mouth;span=tick<52?196:226;
      }else if(stage==='scavenged'){focus=p.pos;span=182;}
      else if(stage==='mended')focus=mouth;
      else if(stage==='reeve')focus=sc.reeve.pos;
      else if(stage==='purse'||stage==='flawless'){
        const bag=point(sc.reeve.pos,24,gateDir+Math.PI/2),towardDrops=Math.min(1,Math.max(0,(tick-111)/42)),q=towardDrops*towardDrops*(3-2*towardDrops);
        focus={x:bag.x+(at.x-bag.x)*q,y:bag.y+(at.y-bag.y)*q};span=183;
      }
      else if(stage==='abandoned'){focus=tick<30?animal.pos:mouth;span=190;}
      else if(stop)focus=stop;
      focus={x:focus.x,y:focus.y-8};
      r.setBaseZoom(2);ink.clear();const stable=seedGlobalRandom(56510+tick);let tile;
      try{tile=cam.render(focus,span);}finally{stable();}
      if(stage==='wreck'||stage==='abandoned'){
        const cut=stage==='wreck'?52:30;
        if(tick<cut)approach=tile;
        else if(tick<cut+15 && approach){
          const g=tile.getContext('2d'),q=(tick-cut)/15;g.save();g.globalAlpha=1-q*q*(3-2*q);g.drawImage(approach,0,0);g.restore();
        }
      }
      if(before&&seen.includes(caption)){originalCaption(r,settings,w,tile,focus,span,isNotice,caption,ink);if(!original&&ink.has(caption))original=cam.still('Original combat message',caption,tile);}
      if(!before)assert(!ink.has(caption)&&!w.texts.some(x=>!x.kind&&ink.has(x.text)),'unexpected combat caption');
      tiles.push({tick,tile});
      if(fired>=0&&tick>=Math.max(fired+36,stage==='wreck'?81:0)&&!poster)poster=cam.still(title,note,tile);
    }
    assert(fired>=0&&poster,'event never fired '+JSON.stringify([start,animal?.pos,at,p.pos,info()]));
    if(stage==='penned'||stage==='setDown')assert(info().penned===alreadyPenned+1&&(w.ledger.drove_heads_penned??0)===penMark+1,'wrong head count');
    if(!before&&(stage==='penned'||stage==='setDown'))assert(fxs.has('world:stockyard_counted_'+form),'missing counted-animal tie');
    if(stage==='lost')assert(info().lost===1,'wrong loss');
    if(pay)assert(closed&&paidCount>0,'unpaid settlement');
    if(stage==='abandoned')assert(info().phase==='scattered'&&!w.ledger.droves_gathered,'scattered fold paid');
    assert(seen.includes(caption)===before,'caption emission '+caption+' / '+seen.join(' | '));
    assert(before?original:fxs.has(fx),'no '+(before?'original frame':fx)+' / '+[...fxs]);
    if(!before&&stage==='wreck')assert(fxs.has('world:stockyard_approach_plain'),'missing approach');
    const pairing={zid,at,bearing:Math.round(bearing*1000),body:monster,prior:alreadyPenned,paidCount,fired};
    markers[0].seconds=fired/60;
    const motion=cam.pack(tiles,markers);
    if(before)return {id,paired:true,pairing,motion,original};
    return {id,paired:true,pairing,motion,name:'The Drove · '+title,note,previousCaption:caption,archiveOwner:id,archiveSites:sites,recordedAt:sites,
      frames:[cam.still('Before','The moment before the transition.',tiles[0].tile),poster,cam.still('Settled',note,tiles.at(-1).tile)],defaultFrame:1};
  }finally{ctx.fillText=fill;[settings.floatKinds,settings.noticeChannels]=old;undo();}
}
exports.inspectBatches=(win,base,refresh)=>{const filter=process.env.POPUP_REVIEW_CASE?.split(',');
  return batch.captureEncounters(win,base,refresh,process.argv.includes('--drove-before'),cases.filter(c=>!filter||filter.includes(c.id)),encounter);};
