// Exercise the registered source, normal world cadence and native renderer.
// The two recordings differ only at the original presentation sites.
const batch=require('./combat-popup-batch.cjs');
const sources=[["miasma","Patient Zero · miasmal","A plague mask breathes a curling bank of spores.","contagion"],
  ["adrenal","Patient Zero · adrenal","A straining heart squeezes twice and sends out a sharp pulse.","contagion"],
  ["mutant","Patient Zero · mutant","A second eye opens among twisting purple growths.","contagion"],
  ["drove","The loose fold","A lamb vaults through the broken rails of its pen.","drove"],
  ["haunt","The Wailing One","A mourning veil lifts around two tearful eyes.","haunting"],
  ["coach","The Long Night · visitors","A lantern rocks on the axle of a rolling night coach.","long_night"],
  ["court","The Long Night · conversion","Bat wings unfurl around a blood-filled chalice.","long_night"],
  ["stray","The Straying","A brass sheep bell swings between curled horns.","straying"],
  ["wisp","Wisplight","Blue flames drift out of a stand of reeds.","wisplight"],
  ["lantern","Besieged landing","A storm lantern swings beneath a burning timber."],
  ["bell","Besieged harbor town","The watch bell tolls inside a smoking stone tower."],
  ["flags","Besieged freeport","Twin alarm flags snap above a burning wall."],
  ["writ","Bounty · the board’s mark","A wax seal takes the imprint of the board on a curling writ."],
  ["harbor","Hidden harbor","An anchor sinks between two breaking waves."],
  ["gulls","Uncharted coast","A pair of gulls banks over a silver breaker.",null,true],
  ["island","Uncharted island","A palm unfolds above a ring of surf.",null,true],
  ["rootway","Garden · hidden rootway","Two great roots part to expose a dark arch under the garden.",null,true]];
const cases=sources.flatMap(([mark,title,detail,pack,only],i)=>
  (only?[false]:[false,true]).map(mapped=>({
    id:'bearing-'+mark+(mapped?'-chart':'-whisper'),mark,pack,mapped,seed:14107+i,
    name:title+(mapped?' · charted':' · whisper'),
    note:detail+(mapped?' The chart unrolls and a red pin fixes the discovery.':
      mark==='rootway'?' The opening is here, so no compass trail appears.':' The drifting lights carry the bearing. The map stays unchanged.'),
    line:mapped?11704:11722,angle:[-.48,.18,2.68,-2.8,.76,2.93,-.68,-2.55,.4,2.5,-.32,-2.64,.57,2.85,-.55,2.36,0][i]
  })));

// The harbor course uses the same source names and isolated account.
exports.chartSources=sources.filter(row=>!row[4]);
exports.boot=boot;

function boot(api,seed,pack){
  api.bootSimEngine();api.resetActorIdCounter();
  const account=api.makeAccount(),manifest=api.buildManifest(account,seed);
  for(const p of manifest.packages)p.enabled=p.id===pack;
  const w=new api.World(account,Object.freeze(manifest));
  w.createPlayer(api.classById('warrior'),{startingCompanions:false});
  w.player.level=14;w.loadZone('crossroads');w.player.invulnerable=true;
  // Choose an open stretch of the actual map away from unrelated interactions.
  const p=w.player;
  let score=-Infinity;
  for(let x=290;x<w.arena.w-290;x+=74)for(let y=250;y<w.arena.h-250;y+=74){
    const at={x,y};
    if(w.pointInSolid(x,y,28,p.tier)||w.walk&&!w.walk.isWalkable(at.x,at.y))continue;
    const room=Math.min(450,...[...w.doodads,...w.actors,...w.exits].filter(a=>a!==p).map(a=>Math.hypot(x-a.pos.x,y-a.pos.y)-(a.radius||0)));
    if(room>score){p.pos=at;score=room;}
  }
  w.classClaimNextAt=w.omenNextAt=1e8;
  w.flashes=[];w.texts=[];w.notices=[];
  return w;
}

function prepare(row,api,check) {
  const {mark,pack,mapped,seed,angle}=row;
  const w=boot(api,seed,pack),p=w.player,z=w.zone,field=w.sim.biomeField.fieldSeed;
  const hit=15,span=342,focus=()=>({x:p.pos.x,y:p.pos.y-5});
  const fx='world:wayfinding_'+mark+(mapped?'_chart':'_whisper');
  let target,caption,at,dist;
  function fire(){
    const hold={lantern:'landing',bell:'harbortown',flags:'freeport'}[mark];
    const range=hold?[500,185]:pack==='contagion'?[236,112]:[113,42];
    dist=range[+mapped];if(mark==='rootway')dist=0;
    let zoneId='bearing_target',coord={x:z.map.x+dist*Math.cos(angle),y:z.map.y+dist*Math.sin(angle)};
    if(mark==='island'||mark==='gulls'||mark==='harbor'){
      const isle=mark==='island';
      const spot=(isle?api.islandsNear:api.seaSpotsNear)(z.map,4800,field).find(s=>!w.zoneMap[s.id]);
      check(spot,'no geographic seed');
      zoneId=spot.id;coord={...spot.coord};dist=mapped?196:isle?382:493;
      z.map={x:coord.x-dist*Math.cos(angle),y:coord.y-dist*Math.sin(angle)};
      if(isle)z.seaId='test_sea';
    }
    const node={...z,id:zoneId,map:coord,veiled:true,concealed:true,exits:[]};
    if(mark!=='island'&&mark!=='gulls')w.zoneMap[zoneId]=node;
    const seat={id:'review',zoneId,coord,latent:true,ttlLeft:90,converted:mark==='court'};
    if(hold)node.harborhold={...api.mintHoldState(api.HOLD_CLASSES[hold]),state:'besieged',fallAt:w.time+api.HOLD_CLASSES[hold].fallAfterSec};
    if(mark==='writ')w.bountyHands.push({kind:'errand',id:'review',face:'omen',boardId:'review',beat:0,pay:{},zoneId,acceptAt:w.time});
    if(mark==='rootway'){
      z.biome='garden';z.underways=[{span:'review',to:zoneId}];w.visited.add(z.id);
    }
    if(pack==='contagion'){
      const cf=w.sim.contagionField;
      cf.restore({outbreaks:[{id:'review',sourceZoneId:zoneId,seen:true,strainId:mark,
        zero:{zoneId,hops:0,name:'The Crooked Piper'}}]});
      w.simNodesCache=null;cf.update(0,w.simView());
    }else if(pack){
      const [key,list]=({haunting:['hauntField','haunts'],drove:['droveField','droves'],
        long_night:['longNightField','grounds'],straying:['strayField','strayings'],wisplight:['wisplightField','lights']})[pack];
      w.sim[key].restore({[list]:[seat]});
    }
    const all=api.collectOmens(w);
    target=all.find(o=>o.bearingArt===mark&&Math.hypot(o.at.x-coord.x,o.at.y-coord.y)<.01);
    check(target,'missing source '+mark+' '+all.map(o=>o.bearingArt));
    const reach=api.omenReach(target);
    check(dist<=reach.whisper && (!!target.zoneId&&reach.reveal>0&&dist<=reach.reveal)===mapped,'unexpected reach '+JSON.stringify(reach));
    for(const o of all)if(o.id!==target.id){w.omenWhisperedAt.set(o.id,w.time);w.omenRevealed.add(o.id);}
    let hash=0x811c9dc5;
    for(const letter of target.id+':0')hash=Math.imul(hash^letter.charCodeAt(0),0x01000193);
    const ordinal=(hash>>>0)%target.lines.length;
    caption=api.omenLine(target,target.lines[mapped?0:ordinal],z.map)+(mapped?' — it is marked on your map.':'');
    at={...p.pos};
    w.omenNextAt=0;
  }
  function tick(i){
    const dx=i>=hit+16&&i<hit+40?.6:0;
    w.applyInputs(new Map([[w.localSeat.id,{dx,dy:0,aim:{x:p.pos.x+32,y:p.pos.y},held:[],edge:[]}]]),1/60);
    w.update(1/60);
  }
  function verify(sign){
    check((mapped?w.omenRevealed:w.omenWhisperedAt).has(target.id),'no native trigger '+target.id);
    if(mapped)check(w.surveyed.has(target.zoneId)&&!w.zoneMap[target.zoneId].veiled&&!w.zoneMap[target.zoneId].concealed,'missing survey');
    else if(target.zoneId&&mark!=='rootway')check(w.zoneMap[target.zoneId].veiled,'false reveal');
    if(!sign)return;
    check(sign.arrivalActorId===p.id,'unanchored');
    check(dist?Math.cos(sign.chartBearing-angle)>.999999:sign.chartBearing===undefined,'bad direction '+sign.chartBearing);
    check(sign.radius===22+5*(dist===0?0:dist<=220?1:dist<=460?2:3),'wrong distance');
  }
  return {w,p,focus,span,fx,fire,tick,verify,hit,get caption(){return caption},get origin(){return at}};
}

exports.entry=require('./ascent-review.cjs').entry+`
import { bootSimEngine as way_bootSimEngine, classById as way_classById } from './sim/arena';
import { makeAccount as way_makeAccount } from './meta/account';
import { World as way_World } from './engine/world';
import { resetActorIdCounter as way_resetActorIdCounter } from './engine/actor';
import { buildManifest as way_buildManifest } from './packages/manifest';
import { collectOmens as way_collectOmens, omenReach as way_omenReach, omenLine as way_omenLine } from './world/omens';
import { islandsNear as way_islandsNear } from './world/voyage';
import { seaSpotsNear as way_seaSpotsNear } from './world/seas';
import { mintHoldState as way_mintHoldState, HOLD_CLASSES as way_HOLD_CLASSES } from './data/harborholds';
window.bearings={bootSimEngine:way_bootSimEngine,classById:way_classById,makeAccount:way_makeAccount,World:way_World,resetActorIdCounter:way_resetActorIdCounter,buildManifest:way_buildManifest,collectOmens:way_collectOmens,omenReach:way_omenReach,omenLine:way_omenLine,islandsNear:way_islandsNear,seaSpotsNear:way_seaSpotsNear,mintHoldState:way_mintHoldState,HOLD_CLASSES:way_HOLD_CLASSES,
  prepare:(()=>{const boot=${boot.toString()};return ${prepare.toString()};})()};
`;

// Restore only the two old presentations, including the off-stream ordinal.
exports.buildPlugins=mode=>mode.endsWith('-before')?[{
  name:'original-bearings',enforce:'pre',
  transform(src,id){
    if(!id.split('?')[0].replaceAll('\\','/').endsWith('/src/engine/world.ts'))return;
    src=src.replaceAll('\r\n','\n');
    const from=src.indexOf('          this.rememberNews(`'+ '${line} — it is marked on your map.');
    const to=src.indexOf('\n  }',from);
    if(from<0||to<0||!src.slice(from,to).includes('this.signalOmen(o,false,d);'))throw Error('Omen presentation moved');
    return (src.slice(0,from)+"          this.notice(`${line} — it is marked on your map.`, o.color ?? OMEN_CFG.color, OMEN_CFG.size + 1, 'world');\n        }\n        continue;\n      }\n      // THE WHISPER: a murmured bearing, cooled per omen so it never nags.\n      if (d <= reach.whisper && o.lines.length) {\n        const last = this.omenWhisperedAt.get(o.id);\n        if (last !== undefined && this.time - last < OMEN_CFG.whisperCooldownSec) continue;\n        this.omenWhisperedAt.set(o.id, this.time);\n        // The line pick AND the toast's own position jitter are keyed on\n        // (omen id, whisper ordinal) — an always-on geographic source must\n        // never move the global stream, or every seeded rig near its\n        // geography re-rolls its stream lottery (THE OFF-STREAM LAW;\n        // probe_straying H8 was the casualty).\n        const n = this.omenWhisperN.get(o.id) ?? 0;\n        this.omenWhisperN.set(o.id, n + 1);\n        const key = hashStr(`${o.id}:${n}`);\n        const line = omenLine(o, o.lines[key % o.lines.length], here);\n        withSeededRandom(key, () => this.text(\n          vec(this.player.pos.x, this.player.pos.y - 110),\n          line, o.color ?? OMEN_CFG.color, OMEN_CFG.size));\n      }\n    }"+src.slice(to))
      .replace('  private omenNextAt = 0;', '  private omenWhisperN=new Map<string,number>();\n  private omenNextAt = 0;');
  }
}]:[];

function encounter(row){
  const {id,name,note,before,line,mapped}=row;
  const {camera,originalCaption}=window.pairedCombat;
  const {ground}=window.ascentCourse,{asyncUpload,bakeBudgetMs}=ground;
  const r=__game.renderer,s=__game.settings(),ctx=document.getElementById('game').getContext('2d'),fill=ctx.fillText;
  const saved=[r.directorFocus,r.directorCinematic,r.worldOnly,s.noticeChannels,s.floatKinds];
  const undo=window.familyReview.seedGlobalRandom(row.seed);
  const check=(ok,msg)=>{if(!ok)throw Error(id+' '+msg);};
  try{
    ground.asyncUpload=false;ground.bakeBudgetMs=5000;
    const f=window.bearings.prepare(row,window.bearings,check);
    const {w,p,hit,tick,fire,verify,span,fx,focus}=f;
    const ink=new Set(),issued=[];
    for(const kind of ['text','notice']){
      const say=w[kind].bind(w);
      w[kind]=(...args)=>{issued.push(args[kind==='notice'?0:1]);return say(...args);};
    }
    ctx.fillText=function(txt,...a){ink.add(txt);return fill.call(this,txt,...a);};
    s.floatKinds=Object.fromEntries(window.popupBatch.floatKinds().map(k=>[k.id,before]));
    s.noticeChannels=Object.fromEntries(['civic','world','events','war'].map(k=>[k,before]));
    r.directorCinematic=true;r.worldOnly=true;r.setBaseZoom(2);
    const cam=camera(w,r,before,480,300,true),tiles=[],frames=[];
    const draw=i=>{
      const restore=window.familyReview.seedGlobalRandom(9737+i);
      try{return cam.render(focus(),span);}finally{restore();}
    };
    let original,seen=0;
    const duration=mapped?156:132;
    const samples=[hit-6,hit+21,hit+60,hit+duration-42,hit+duration+3];
    for(let i=0;i<=hit+duration+9;i++){
      if(i===hit)fire();
      tick(i);
      if(!i)for(let j=0;j<7;j++)draw(-j);
      const sign=w.flashes.find(m=>m.fx===fx);
      if(i===hit){
        check(!!sign!==before&&issued.includes(f.caption)===before,'wrong presentation '+f.caption+' '+issued.join(' '));
        verify(sign);
        if(sign){
          const wire=window.odysseyCourse.campaignPacket(w,1).flashes.find(m=>m.fx===fx);
          check(wire&&wire.arrivalActorId===p.id&&wire.chartBearing===sign.chartBearing,'network bearing lost');
        }
      }
      if(i%3)continue;
      ink.clear();const tile=draw(i);
      if(before&&i>=hit){
        originalCaption(r,s,w,tile,focus(),span,mapped,f.caption,ink);
        if(!original&&ink.has(f.caption))original=cam.still('Original popup',f.caption,tile);
      }
      if(!before&&i>=hit){
        check(!issued.includes(f.caption)&&!ink.has(f.caption),'old text survived');
        if(sign&&i%9===0){
          const all=w.flashes;let control;
          try{w.flashes=all.filter(m=>m!==sign);control=draw(i);}finally{w.flashes=all;}
          const bytes=c=>c.getContext('2d').getImageData(0,0,480,300).data,a=bytes(tile),b=bytes(control);
          let pixels=0;
          for(let j=0;j<a.length;j+=4)if(Math.max(Math.abs(a[j]-b[j]),Math.abs(a[j+1]-b[j+1]),Math.abs(a[j+2]-b[j+2]))>20)pixels++;
          if(pixels>120)seen++;
        }
      }
      const k=samples.indexOf(i);
      if(k>=0)frames.push(cam.still(['Approach','First sign','Discovery','Settling','Aftermath'][k],note,tile));
      tiles.push({tile});
    }
    check(frames.length===5&&(before?original:seen>=7&&!w.flashes.some(m=>m.fx===fx)),'visibility '+seen);
    const motion=cam.pack(tiles,[{label:name,seconds:hit/60}]);
    const pairing={seed:row.seed,zone:w.zone.id,origin:f.origin,end:{...p.pos},span,caption:f.caption};
    if(before)return{id,paired:true,pairing,motion,original};
    const sites=[{file:'src/engine/world.ts',line}];
    return{id,paired:true,pairing,motion,name,note,previousCaption:f.caption,defaultFrame:2,
      frames,archiveSites:sites,recordedAt:sites,archiveOwner:id};
  }finally{Object.assign(ground,{asyncUpload,bakeBudgetMs});ctx.fillText=fill;[r.directorFocus,r.directorCinematic,r.worldOnly,s.noticeChannels,s.floatKinds]=saved;undo();}
}
exports.inspectBatches=(win,dir,refresh)=>{
  const ids=process.env.POPUP_REVIEW_CASE?.split(',');
  return batch.captureEncounters(win,dir,refresh,process.argv.includes('--wayfinding-before'),
    cases.filter(c=>!ids||ids.includes(c.id)),encounter);
};

if(require.main===module){
  const assert=require('node:assert/strict');
  const {seedGlobalRandom}=require('../src/sim/rng');
  const api={...require('../src/sim/arena'),
    ...require('../src/meta/account'),
    ...require('../src/engine/world'),
    ...require('../src/engine/actor'),
    ...require('../src/packages/manifest'),
    ...require('../src/world/omens'),
    ...require('../src/world/voyage'),
    ...require('../src/world/seas'),
    ...require('../src/data/harborholds')};
  const filter=process.env.POPUP_REVIEW_CASE?.split(',');
  let ok=0,failed=0;
  for(const row of cases){
    if(filter&&!filter.includes(row.id))continue;
    const undo=seedGlobalRandom(row.seed);
    try{
      const check=(test,msg)=>assert.ok(test,row.id+' '+msg);
      const f=prepare(row,api,check),{w,fx,hit}=f;
      let start=0,prev;
      for(let i=0;i<205;i++){
        if(i===hit)f.fire();
        f.tick(i);
        const sign=w.flashes.find(m=>m.fx===fx);
        if(sign&&!prev){start++;f.verify(sign);}
        if(i===hit)check(!!sign,'missing '+fx+' '+w.flashes.map(m=>m.fx));
        if(i>=hit)check(!w.texts.concat(w.notices).some(t=>t.text===f.caption),'old caption');
        prev=sign;
      }
      check(start===1&&!prev,'repeated or stuck');
      ok++;
    }catch(e){console.error('FAIL',row.id,e.stack.split('\n').slice(0,2).join(' '));failed++;}
    finally{undo();}
  }
  if(!filter){
    const {paintWayfinding}=require('../src/render/vis/wayfinding');
    const {BEARINGS,BEARING_ART,WAYFINDING_MOMENTS}=require('../src/data/wayfinding');
    assert.deepEqual(new Set(sources.map(s=>s[0])),new Set(BEARING_ART.filter(s=>s!=='lodestone')));
    // A leaked save/transform on the canvas can hide every effect drawn after it.
    let depth=0;
    const brush=new Proxy({
      save(){depth++},restore(){assert.ok(depth>0,'unmatched restore');depth--},
      createRadialGradient(){return {addColorStop(){}}},
    },{get(o,k){return k in o?o[k]:()=>{}}});
    for(const art of Object.values(WAYFINDING_MOMENTS)){
      for(const t of [.04,.18,.28,.43,.53,.72,.88,.99]){
        for(const chartBearing of [undefined,-.75]){
          paintWayfinding(brush,{pos:{x:25,y:55},radius:37,color:'#eaffa0',chartBearing},t,art);
          assert.equal(depth,0,'canvas stack '+art.mark);
        }
      }
    }
    // Two events on the same compass point, a separate bearing, and a
    // duplicated whisper. The discovery goes first and no cue may collide.
    const undo=seedGlobalRandom(2178);
    try{
      const w=boot(api,2178),x=w.zone.map.x,y=w.zone.map.y;
      const tell=(id,bearingArt,dx,mapped=false)=>w.signalOmen({id,bearingArt,at:{x:x+dx,y}},mapped,Math.abs(dx));
      tell('a','wisp',100);tell('b','wisp',101);tell('c','coach',130);tell('d','writ',-40,true);
      const order=new Set();
      for(let i=0;i<500;i++){
        w.update(1/60);
        const active=w.flashes.filter(f=>f.fx?.startsWith('world:wayfinding_'));
        assert.ok(active.length<=BEARINGS.concurrent);
        for(const a of active){
          order.add(a.fx);
          for(const b of active)if(a!==b)assert.ok(Math.cos(a.facing-b.facing)<=Math.cos(BEARINGS.separation));
        }
      }
      assert.deepEqual([...order],['world:wayfinding_writ_chart','world:wayfinding_wisp_whisper','world:wayfinding_coach_whisper']);
      tell('old','flags',100);w.loadZone('crossroads');
      assert.equal(w.pendingBearings.length,0);
    }finally{undo();}
    console.log('PASS canvas balance, simultaneous discovery, separation, duplicate and zone reset');
  }
  console.log({ok,failed});assert.ok(ok&&!failed);
}
