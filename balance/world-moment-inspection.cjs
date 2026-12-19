// node balance/debuff-coverage.cjs --world
exports.entry = require('./mechanic-visual-inspection.cjs').entry + [
  "", "import { WORLD_MOMENTS } from './data/worldMoments';",
  "import { runAIActions } from './engine/aiActions';",
  "import { PUZZLE_KINDS } from './engine/puzzles';",
  "import { HARVEST_NODES } from './data/harvest';",
  "import { PAINTERS as qaDoodads } from './render/vis/painters';",
  "import { drawSurvivalDistress } from './render/vis/survivalDistress';",
  "import { drawHotbarSlotRefusal, drawOrbRefusalPulse, drawHotbarScrambleArc, slotRefusalShakeX } from './render/vis/skillRefusal';",
  "import { serializeSnapshot as worldQAEncode, applySnapshot as worldQADecode } from './net/snapshot';",
  "Object.assign(window.mechanicInspection,{WORLD_MOMENTS,runAIActions,PUZZLE_KINDS,HARVEST_NODES,paintDoor:qaDoodads.door,paintLever:qaDoodads.watcherStone,paintMouth:qaDoodads.caveMouth,drawDistress:drawSurvivalDistress,drawSlotRefusal:drawHotbarSlotRefusal,drawOrbRefusal:drawOrbRefusalPulse,drawScrambleArc:drawHotbarScrambleArc,slotRefusalShakeX,serializeSnapshot:worldQAEncode,applySnapshot:worldQADecode});",
].join('\n');

exports.inspect = function inspectWorldMoments() {
  window.requestAnimationFrame = () => 0;
  __game.account().ledger.prologue_lived = 1;
  __game.devStartRun('warrior'); __game.ui.hideAll(); __game.step(120); __game.hold(true);
  const q = window.mechanicInspection, r = __game.renderer, original = r.ctx;
  const canvas = document.createElement('canvas'); canvas.width = 840; canvas.height = 768;
  const tile = document.createElement('canvas'); tile.width = 210; tile.height = 152;
  const c = tile.getContext('2d',{willReadFrequently:true}), sheet = canvas.getContext('2d');
  const failures = []; let samples = 0, panels = 0;
  function check(ok, message) { if (!ok) failures.push(message); }
  function frame(label, f, scale, body) {
    if (!f || !q.voice(f.fx)) throw Error(label + ' has no registered effect');
    c.resetTransform(); c.fillStyle='#263038'; c.fillRect(0,0,210,152);
    c.save(); c.translate(105,76); c.scale(scale,scale); c.translate(-f.pos.x,-f.pos.y);
    if (body) r.drawActor(body,w);
    r.drawFlash({...f,life:f.maxLife*.72}); c.restore();
    stamp(label);
  }
  function stamp(label) {
    const x=panels%4*210,y=Math.floor(panels/4)*192;
    sheet.drawImage(tile,x,y); sheet.fillStyle='#111a21'; sheet.fillRect(x,y+152,210,40);
    sheet.font='14px Verdana'; sheet.fillStyle='#f2e9d9'; sheet.fillText(label,x+10,y+177);
    panels++;
  }
  const w = q.world('warrior', 5819), p = w.player, mirror = q.world('warrior', 5819);
  try {
    r.ctx = c;
    for (const [id, art] of Object.entries(q.WORLD_MOMENTS)) {
      const key='world:'+id;
      if (!q.voice(key)) throw Error('Missing painter '+key);
      // A held-world arrival can start as a faint imprint; ordinary arrivals and
      // outward repulses start bare. Verify the imprint gains opacity on release.
      const imprint=art.kind==='arrival'&&art.entryOpacity>0;
      let firstAlpha=0;
      const easesIn=art.kind==='arrival'||art.kind==='quarryTrack'||art.kind==='repulse';
      for (const t of (easesIn?[1,.9,.55,.2]:[1,.2])) {
        c.resetTransform(); c.clearRect(0,0,210,152);
        r.drawFlash({pos:{x:105,y:76},radius:54,color:'#dbbc8f',life:t,maxLife:1,fx:key,edgeFrac:art.kind==='rim' ? .94 : undefined});
        const d=c.getImageData(0,0,210,152).data; let ink=0, inside=0, rim=0;
        for(let i=3;i<d.length;i+=4) if(d[i]>32) {
          ink++; const n=(i-3)/4, distance=Math.hypot(n%210-105,Math.floor(n/210)-76);
          if(distance<47) inside++; if(distance>=51 && distance<=55) rim++;
        }
        if(imprint&&(t===1||t===.55)){
          let alpha=0;for(let px=3;px<d.length;px+=4)alpha+=d[px];
          if(t===1){firstAlpha=alpha;check(ink>8,key+' missing held imprint');}
          else check(alpha>firstAlpha*1.2,key+' did not emerge from the held imprint');
        }else if(easesIn && t===1)check(ink===0,key+' appeared fully at birth');
        else check(ink>8,key+' missing ink at '+t);
        if(art.kind==='rim') check(rim>150 && inside===0,key+' lost its edge or obscured its safe centre');
        if(art.kind==='sign'||art.kind==='fleck') check(rim===0,key+' incorrectly painted a damage boundary');
      }
      samples++;
    }
    const a=w.createMonster('zombie',1,'enemy'); a.pos={x:p.pos.x+72,y:p.pos.y};
    a.spawnedAt=-30; a.tier=p.tier; a.brain=undefined; a.skills=[]; w.actors=[p,a]; w.flashes=[];
    const take=fx=>{ const f=w.flashes.find(f=>f.fx===fx); if(!f) throw Error('Missing native '+fx); return f; };
    a.burrow={phase:'emerge',t:.55,to:{...a.pos},speed:150,damageFrac:.01,emergeRadius:64,dustAcc:.1,color:'#d7b979'};
    w.stepBurrow(a,.01);
    const warning=take('world:burrowWarning'); check(warning.radius===64,'burrow hid part of its danger zone');
    frame('Burrow warning',warning,1);
    q.applySnapshot(mirror,q.serializeSnapshot(w,2));
    const remote=mirror.flashes.find(f=>f.fx===warning.fx);
    check(remote && remote.radius===64 && remote.recoveryCueTier===a.tier,'co-op lost the burrow footprint');
    w.flashes=[]; w.stepBurrow(a,.56);
    const blast=take('mechanic:burrowEruption');
    check(w.flashes.length===1 && blast.radius===64,'burrow produced a second or oversized blast');
    frame('Burrow eruption',blast,1);
    w.flashes=[]; w.executeSkill(p,q.instance(q.skills.hellshot_volley),a.pos);
    const scatter=take('world:storm_fire'); check(scatter.edgeFrac===.94,'scatter warning lost its clear centre');
    frame('Hellshot scatter boundary',scatter,64/scatter.radius);
    w.flashes=[]; a.fillResources(); q.runAIActions(w,a,[{do:'heal',frac:.2}]);
    check(!w.flashes.length,'a full-life heal showed a payout'); a.life*=.5;
    q.runAIActions(w,a,[{do:'heal',frac:.2}]); frame('Healing received',take('world:healed'),2,a);
    a.puzzleNode={idx:0}; const run={state:{phase:'answer',seq:[0,1],progress:0},nodes:[a]};
    w.flashes=[]; q.PUZZLE_KINDS.refrain.struck(run,a,w.puzzleHost());
    frame('Refrain answered',take('world:puzzleAnswer'),2);
    w.flashes=[]; q.PUZZLE_KINDS.refrain.struck(run,a,w.puzzleHost());
    frame('Refrain faltered',take('world:puzzleFalter'),2);
    for(const [id,label] of [['gloomcap','Gloomcap harvest'],['marrowheap','Marrowheap harvest']]){
      const def=q.HARVEST_NODES.find(n=>n.id===id), d={kind:def.kind,pos:{...a.pos},radius:20,tier:a.tier};
      w.harvestNodes=[{pos:d.pos,def,doodad:d,spent:true}]; w.doodads.push(d);
      const session={ix:0,held:false,seatId:w.localSeat.id,seq:[0],done:0,misses:1};
      w.harvestSessions=[session]; w.flashes=[]; w.harvestSettle(session,'expiry');
      const receipt=take(def.breakFx);
      check(w.flashes.filter(f=>f.fx===def.chipFx).length===3,id+' lost its harvest material');
      frame(label,receipt,2);
    }
    w.flashes=[]; w.collapseFloor([{x:a.pos.x,y:a.pos.y,r:37}],.5,undefined,true,1);
    const floor=take('world:floorWarning');
    check(floor.radius===37 && floor.recoveryCueTier===1,'collapsing floor warning disagreed with the hole');
    // A brand paints the bodies it actually injured, even with an overlapping upper floor.
    const field=q.world('warrior',914), source=field.createMonster('zombie',1,'enemy');
    const ally=field.createMonster('zombie',1,'enemy'), upper=field.createMonster('zombie',1,'enemy');
    for(const [idx,body] of [source,ally,upper].entries()) {
      body.pos={x:field.player.pos.x+64+idx*8,y:field.player.pos.y}; body.spawnedAt=-30;
      body.tier=field.player.tier+(body===upper?1:0); body.brain=undefined; body.skills=[]; body.anchored=true;
      body.sheet.setSource('inspection',[q.mod('life','override',10000)]); body.fillResources();
    }
    field.actors=[field.player,source,ally,upper]; source.applyStatus('fulgur_brand',0,1,'inspection');
    source.statuses.find(s=>s.id==='fulgur_brand').zapAt=field.time;
    const hp=upper.life; field.update(.01);
    const arcs=field.flashes.filter(f=>f.mechanicLink?.kind==='fulgurArc');
    check(arcs.length===1 && arcs[0].mechanicLink.to===ally.id && ally.life<ally.maxLife() && upper.life===hp,
      'Fulgurweb disagreed with its victims or floor');
    const timber = () => ({kind:'door',radius:24,dir:-Math.PI/2,pos:{x:105,y:66},door:{id:'inspection-jamb',mode:'both'}});
    const door=timber(), guestDoor=timber();
    w.doodads.push(door); mirror.doodads.push(guestDoor);
    w.flashes=[]; w.texts=[]; w.notices=[];
    function doorFrame(body,world,label,painter=q.paintDoor) {
      c.resetTransform(); c.fillStyle='#394147'; c.fillRect(0,0,tile.width,tile.height);
      painter({ctx:c,world,time:world.time,theme:world.zone.theme},[body],{});
      if (label) stamp(label);
      return tile.toDataURL();
    }
    const shut=doorFrame(door,w,'Closed door');
    w.setDoorState(door.door.id,'open',{from:{x:105,y:40}});
    const swing=w.flashes.find(f=>f.doorId===door.door.id);
    check(swing?.fx==='world:doorOpens' && door.door.swing===1,'latch lost its door identity or +normal swing');
    swing.life=swing.maxLife*0.56;
    const half=doorFrame(door,w,'Hinge in motion');
    q.applySnapshot(mirror,q.serializeSnapshot(w,3));
    check(guestDoor.door.open && doorFrame(guestDoor,mirror)===half,'co-op hinge disagreed with the host');
    w.flashes=[]; const open=doorFrame(door,w,'Passage clear');
    const reverseDoor={kind:'door',radius:24,dir:-Math.PI/2,pos:{x:105,y:66},door:{id:'inspection-jamb-out',mode:'dwell'}};
    const guestReverse={kind:'door',radius:24,dir:-Math.PI/2,pos:{x:105,y:66},door:{id:'inspection-jamb-out',mode:'dwell'}};
    w.doodads.push(reverseDoor); mirror.doodads.push(guestReverse);
    w.setDoorState(reverseDoor.door.id,'open',{from:{x:105,y:92}});
    w.flashes=[];
    const openReverse=doorFrame(reverseDoor,w,'Opposite push');
    q.applySnapshot(mirror,q.serializeSnapshot(w,4));
    check(reverseDoor.door.swing===-1 && openReverse!==open && doorFrame(guestReverse,mirror)===openReverse,
      'opposite-side push or co-op failed to swing away from the opener');
    w.setDoorState(door.door.id,'broken');
    const fracture=w.flashes.find(f=>f.doorId===door.door.id);
    fracture.life=fracture.maxLife*0.5; const broken=doorFrame(door,w,'Broken gate');
    w.flashes=[]; const stubs=doorFrame(door,w);
    check(new Set([shut,half,open,openReverse,broken,stubs]).size===6,'door poses collapsed to the same drawing');
    w.setDoorState(door.door.id,'broken');
    check(!w.flashes.length && !w.texts.length && !w.notices.length,'door replayed or narrated a transition');
    const lever={kind:'ruin_lever',pos:door.pos,radius:11,door:{id:'inspection-lever',mode:'pull'}};
    w.doodads.push(lever);
    const pending=doorFrame(lever,w,undefined,q.paintLever);
    w.setDoorState(lever.door.id,'open');
    const pullFlash=w.flashes.find(f=>f.doorId===lever.door.id);
    check(pullFlash?.fx==='world:trapActuates','lever throw lost its motion clock');
    pullFlash.life=pullFlash.maxLife*0.5;
    const midThrow=doorFrame(lever,w,'Lever mid-throw',q.paintLever);
    w.flashes=[];
    const thrown=doorFrame(lever,w,undefined,q.paintLever);
    check(lever.door.open && new Set([pending,midThrow,thrown]).size===3 && !w.texts.length,
      'the thrown lever did not animate cleanly across pending, mid-throw and settled poses');
    const mouthBody={kind:'lone_crypt_door',pos:{x:105,y:76},radius:24};
    w.caveEntrances=[{pos:mouthBody.pos,seed:1,kind:'lone_crypt_door'}];
    mirror.caveEntrances=[{pos:mouthBody.pos,seed:1,kind:'lone_crypt_door'}];
    const mouthOpen=doorFrame(mouthBody,w,undefined,q.paintMouth);
    w.netMouthSeals={lone_crypt_door:'seal'};
    const mouthSealed=doorFrame(mouthBody,w,'Sealed crypt mouth',q.paintMouth);
    q.applySnapshot(mirror,q.serializeSnapshot(w,5));
    check(mouthSealed!==mouthOpen && doorFrame(mouthBody,mirror,undefined,q.paintMouth)===mouthSealed,
      'sealed sidezone mouth lost its ward or co-op parity');
    w.netMouthSeals={lone_crypt_door:'hour'};
    const mouthShuttered=doorFrame(mouthBody,w,'Shuttered barrow',q.paintMouth);
    w.netMouthSeals=null;
    check(new Set([mouthOpen,mouthSealed,mouthShuttered]).size===3,'sidezone mouth seals collapsed');
    w.flashes=[]; w.texts=[]; w.onFleeArrive(a);
    const escape=take('world:beastFlees');
    check(!w.actors.includes(a) && !w.texts.length && escape.pos.x===a.pos.x && escape.pos.y===a.pos.y
      && escape.recoveryCueTier===a.tier,'fleeing body lost its exit or narrated it');
    const shapes=[];
    for(const resource of ['breath','light','soul']){
      p.survival=new Map([[resource,0]]); p.lastGaspAt=undefined; p.invulnerable=false;
      const hp=p.life; w.drainSurvival(p,resource,1,.02);
      check(p.life<hp && p.lastGaspAt?.[resource]===w.time && !w.texts.length,'underflow lost damage/cue or narrated '+resource);
      const snap=q.serializeSnapshot(w,6);
      q.applySnapshot(mirror,snap);
      const remote=mirror.actors[snap.actors.findIndex(act=>act.id===p.id)];
      check(remote?.lastGaspAt?.[resource]===w.time,'co-op lost underflow '+resource);
      c.resetTransform(); c.clearRect(0,0,tile.width,tile.height); const blank=tile.toDataURL();
      c.translate(105,76); q.drawDistress(c,p.lastGaspAt,20,w.time,p.id); shapes.push(tile.toDataURL());
      check(shapes.at(-1)!==blank,'missing damage cue for '+resource);
      c.clearRect(-105,-76,tile.width,tile.height); q.drawDistress(c,p.lastGaspAt,20,w.time+1,p.id);
      check(tile.toDataURL()===blank,'damage cue persisted after recovery '+resource);
    }
    check(new Set(shapes).size===3,'survival damage shapes overlap');
    const refusalFrames=[];
    c.resetTransform(); c.clearRect(0,0,tile.width,tile.height); const blankTile=tile.toDataURL();
    for(const kind of ['mana','life','target','roster','bank','locked']){
      p.skillRefusal={skillId:'slash',kind,at:w.time};
      const snapRef=q.serializeSnapshot(w,7);
      q.applySnapshot(mirror,snapRef);
      const remRef=mirror.actors[snapRef.actors.findIndex(act=>act.id===p.id)];
      check(remRef?.skillRefusal?.kind===kind && remRef?.skillRefusal?.skillId==='slash','co-op lost skillRefusal '+kind);
      check(Math.abs(q.slotRefusalShakeX(p,'slash',undefined,w.time+0.05))>0.5,'missing recoil shake for '+kind);
      c.resetTransform(); c.clearRect(0,0,tile.width,tile.height);
      q.drawSlotRefusal(c,p.skillRefusal,'slash',undefined,80,50,48,w.time+0.06);
      refusalFrames.push(tile.toDataURL());
      check(refusalFrames.at(-1)!==blankTile,'missing slot refusal cue for '+kind);
      c.clearRect(0,0,tile.width,tile.height);
      q.drawSlotRefusal(c,p.skillRefusal,'slash',undefined,80,50,48,w.time+1);
      check(tile.toDataURL()===blankTile,'slot refusal cue persisted for '+kind);
    }
    check(new Set(refusalFrames).size===6,'slot refusal diagnostic kinds collapsed');
    p.skillRefusal={skillId:'slash',kind:'mana',at:w.time};
    c.resetTransform(); c.clearRect(0,0,tile.width,tile.height);
    q.drawOrbRefusal(c,p.skillRefusal,'mana',105,76,34,w.time+0.08);
    check(tile.toDataURL()!==blankTile,'missing mana orb refusal pulse');
    c.clearRect(0,0,tile.width,tile.height);
    q.drawOrbRefusal(c,p.skillRefusal,'life',105,76,34,w.time+0.08);
    check(tile.toDataURL()===blankTile,'mana refusal leaked onto life orb');
    p.slotScramble={fromId:'slash',toId:'leap_slam',at:w.time};
    const snapScr=q.serializeSnapshot(w,8);
    q.applySnapshot(mirror,snapScr);
    const remScr=mirror.actors[snapScr.actors.findIndex(act=>act.id===p.id)];
    check(remScr?.slotScramble?.fromId==='slash' && remScr?.slotScramble?.toId==='leap_slam','co-op lost slotScramble');
    c.resetTransform(); c.clearRect(0,0,tile.width,tile.height);
    q.drawScrambleArc(c,p.slotScramble,[{id:'slash',x:55,y:100},{id:'leap_slam',x:155,y:100}],48,w.time+0.1);
    check(tile.toDataURL()!==blankTile,'missing scramble arc');
    return {count:samples+panels+6,samples:canvas.toDataURL(),failures,fatal:__game.crash().fatal};
  } finally { r.ctx=original; }
};
