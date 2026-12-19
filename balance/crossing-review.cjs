// Seeded native crossings and clock edges, recorded in the original and current game.
const batch=require('./combat-popup-batch.cjs'),shared=require('./saga-review.cjs');
const fs=require('node:fs'),path=require('node:path');
exports.buildPlugins=shared.buildPlugins;
exports.entry=shared.entry+`
import {PIT_CFG} from './engine/pitfall';
import {serializeSnapshot as crossingPacket} from './net/snapshot';
window.crossingReview={PIT_CFG,crossingPacket};`;
const cases=[["raft","drift","galestream","Riding a Galestream cloud","The scalloped bank travels with its rider, while the trailing vapor peels away from the standing surface.",62799],
["ferry","drift","aether_drift","Crossing on a Driftways ferry","The bright upper rim and shaded underside stay with the moving cloud as the landing recedes.",62799],
["geyser","sky_launch","meadow","Geyser launch","Twin jets gather at the boots, then break into droplets as the body lifts.",62655],
["ascent","firmament_ascent","aether_spires","The Firmament receives you","Four threads of warm light fold upward to cradle the rising body.",62655],
["cloudfall","sky_fall","aether","The cloud gives way","A ragged cloud edge parts underfoot as pale wisps drop through the opening.",62655],
["chasm","chasm_fall","meadow","The chasm lip breaks","Two jagged lips part. Loose grit falls into the widening seam.",62655],
["causeway","causeway","aether","Causeway erosion","The seam runs along the path in sequence and sheds pieces from the trailing edge.",62717],
["stormshoal","causeway","aether","The Stormshoal causeway erodes","The first scheduled stretch of this storm shelf buckles from its entry toward the goal.",62717,"stormshoal"],
["drift","drift","aether_drift","The Driftways come loose","Two cloud banks shear apart, leaving frayed strands in the growing gap.",62799],
["stream","drift","galestream","The Galestream starts to run","The split banks mark the end of the crossing’s warmup.",62799],
["gust","gust","galestream","The Galestream takes a breath","Wind threads over the crossing in the direction of the impending shove.",62823],
["gust-drift","gust","aether_drift","A gust finds the Driftways","Wind combs across the ground during the actual warning window.",62823,"racing gale"],
["scramble","scramble","meadow","Scramble onto standing ground","Four short furrows catch and shed grit where the player regains purchase.",62950],
["bedrock","bedrock","meadow","The pit bottoms out","Opposing stone lips knock together, shedding dust across the closed seam.",63037],
["bedrock-span","bedrockSpan","meadow","The failed span meets bedrock","The last crack pinches shut at the surviving lip as the player scrambles out.",62973],
["touchdown","touchdown","aether","The land below catches you","Two low banks of displaced dust roll away from the landing as the travel veil clears.",63012],
["hollow","hollow","meadow","The hollow catches you","Chalk and grit fall from the vault. Small puffs of dust rise where they strike the floor.",63120]].map(([key,beat,terrain,name,note,line,variant])=>({id:'crossing-'+key,beat,terrain,name,note,line,variant}));
function encounter({id,beat,terrain,name,note,line,variant,before,reference}){
  const {makeSimWorld,seedGlobalRandom}=window.familyReview,{PIT_CFG,crossingPacket}=window.crossingReview;
  const {camera,arenaStage,originalCaption}=window.pairedCombat;
  const check=(v,msg)=>{if(!v)throw Error(id+' '+msg);};
  const undo=seedGlobalRandom(87321),r=__game.renderer,opt=__game.settings(),ctx=document.getElementById('game').getContext('2d'),fill=ctx.fillText;
  const saved=[r.worldOnly,r.directorCinematic,r.directorFocus,opt.floatKinds,opt.noticeChannels];
  try{
    const w=makeSimWorld('warrior',87321),p=w.player;
    w.clientActionHook=()=>{};w.meta.xpNeeded=1e8;p.level=20;
    check(w.devMintTileset(terrain,0,16,{seed:id==='crossing-ferry'?17741:63033,variant}),'missing field');w.update(1/60);
    const z=w.zone,zoneId=z.id,at=reference?.at??(terrain==='meadow'?arenaStage(w):{...w.zoneEntry});
    w.actors=w.actors.filter(a=>a.team!=='enemy');
    const riding=id==='crossing-raft'||id==='crossing-ferry';
    const carriers=riding?w.flux.lanes.flatMap(l=>l.carriers.map(c=>{
      const end=w.flux.carrierPosAt(l,c,w.flux.warmup+2.5);
      return {c,travel:Math.hypot(c.x-end.x,c.y-end.y),clear:!w.pointInSolid(c.x,c.y,p.radius,p.tier)&&w.walk.isWalkable(c.x,c.y)};
    })).filter(row=>row.clear).sort((a,b)=>b.travel-a.travel):[];
    const carrier=carriers[0]?.c;
    if(riding)check(carrier,'no moving carrier');
    const berth=carrier?{x:carrier.x,y:carrier.y}:at;
    p.pos={...berth};r.directorCinematic=true;r.worldOnly=true;r.setBaseZoom(2);
    opt.floatKinds=Object.fromEntries(window.popupBatch.floatKinds().map(k=>[k.id,before]));
    opt.noticeChannels=Object.fromEntries(['events','world','war','civic'].map(k=>[k,before]));
    const patterns={sky_launch:/the geyser takes/,firmament_ascent:/Firmament receives/,sky_fall:/cloud gives way/,chasm_fall:/lip gives way/,causeway:/causeway is failing/,drift:/the drift begins/,gust:/the wind rises/,scramble:/scramble back/,bedrock:/crack narrows/,bedrockSpan:/crack narrows/,touchdown:/sky lets you go/,hollow:/dark catches you/};
    const motif=({sky_launch:'geyser',firmament_ascent:'ascent',sky_fall:'cloudfall',chasm_fall:'chasm',bedrockSpan:'bedrock'})[beat]??beat;
    const fx='world:crossing_'+motif,pattern=patterns[beat],tiles=[],frames=[],ink=new Set();
    const cam=camera(w,r,before,480,300,before),start=21;
    const late=beat==='touchdown'||beat==='hollow',travel=['sky_launch','firmament_ascent','sky_fall','chasm_fall'].includes(beat);
    const end=late?264:travel?249:183;
    let focus={...at},origin,original,caption,birth=-1,painted=0,hold=false,swaps=0,done=0;
    const expected=()=>{
      if(beat==='causeway'){
        const cf=w.collapse;check(cf&&isFinite(cf.spineStart),'no eroding spine');
        let tile=-1,earliest=Infinity;
        for(const k of cf.spine)if(cf.decayAt[k]<earliest){earliest=cf.decayAt[k];tile=k;}
        check(tile>=0,'spine has no meltable surface');const {cols,cell}=cf.walk;
        return {x:(tile%cols+.5)*cell,y:(Math.floor(tile/cols)+.5)*cell};
      }
      if(beat==='drift'){
        const ff=w.flux;check(ff,'no shifting cloud');
        const pts=[...ff.pads.map(pad=>({x:pad.cx,y:pad.cy})),...ff.lanes.flatMap(l=>l.carriers)];
        pts.sort((a,b)=>Math.hypot(a.x-p.pos.x,a.y-p.pos.y)-Math.hypot(b.x-p.pos.x,b.y-p.pos.y));
        check(pts.length,'empty field');return {x:pts[0].x,y:pts[0].y};
      }
      return {...p.pos};
    };
    if(['drift','causeway'].includes(beat))focus=expected();
    const trigger=()=>{
      origin=expected();
      if(travel){check(w.beginTraversal(beat,{swap:()=>swaps++,done:()=>done++}),'crossing refused');return;}
      if(beat==='causeway'){const cf=w.collapse;cf.armed=true;cf.clock=cf.spineStart-.005;return;}
      if(beat==='drift'){check(w.flux.clock<w.flux.warmup,'drift already active');w.flux.clock=w.flux.warmup-.005;return;}
      if(beat==='gust'){const ff=w.flux;check(ff?.spec.gusts,'no gust '+z.variant);ff.clock=ff.gustAt-.005;return;}
      if(beat==='bedrock'||beat==='bedrockSpan')z.pitChain=PIT_CFG.dropCave.maxChain;
      if(beat==='bedrock'){w.routePitFall(p,{},p.pos,false);return;}
      if(beat==='bedrockSpan'){z.theme={...z.theme,flux:undefined,collapse:undefined,pitfall:{kind:'descend'}};w.beginSkyfall();return;}
      if(beat==='scramble'){z.theme={...z.theme,collapse:{...z.theme.collapse,fall:{kind:'eject',damageFrac:.04}}};w.beginSkyfall();return;}
      if(beat==='touchdown'){z.below=undefined;w.beginSkyfall();return;}
      if(beat==='hollow')w.beginPitDescent({});
    };
    w.flashes=[];w.texts=[];w.notices=[];ctx.fillText=function(s,...args){ink.add(s);return fill.call(this,s,...args);};
    let ridingFrames=0;
    for(let i=0;i<=end;i++){
      const restore=seedGlobalRandom(87131+i);
      try{if(i===start)trigger();w.update(1/60);}finally{restore();}
      const f=w.flashes.find(v=>v.fx===fx),row=w.texts.find(v=>pattern.test(v.text));
      if(birth<0&&(before?row:f)){
        birth=i;caption=before?row.text:reference.caption;
        if(beat==='gust')check(w.flux.gustNow()?.phase==='warn','warning did not precede shove');
        if(beat==='causeway')check(w.collapse.causewayFailing,'spine never failed');
        if(beat==='drift')check(w.flux.driftBegunFlag,'drift never started');
        if(late)check(w.zone.id!==zoneId,'arrival did not change zones');
        if(!before){
          const packet=crossingPacket(w,1).flashes.find(v=>v.fx===fx);
          check(packet,'crossing lost on the wire');
          if(beat==='sky_launch'||beat==='firmament_ascent'){r.render(w);check(r.raisedMoments.includes(f),'ascent is behind the traveler');}
          if(beat==='gust'){const g=w.flux.gustNow();check(Math.abs(Math.cos(f.facing)*g.x+Math.sin(f.facing)*g.y-1)<.001&&Math.abs(f.maxLife-w.flux.spec.gusts.warn)<.001,'incorrect shove warning');}
          if(!late&&beat!=='scramble'&&beat!=='bedrockSpan')check(Math.hypot(f.pos.x-origin.x,f.pos.y-origin.y)<3,'misplaced source');
          check(birth===reference.birth,'timing mismatch '+birth+'/'+reference.birth);
          r.worldOnly=false;ink.clear();r.render(w);check(![...ink].some(s=>pattern.test(s)),'caption painted on HUD');r.worldOnly=true;
        }
      }
      if(beat==='gust'&&w.flux?.gustNow()?.phase==='hold')hold=true;
      if(!before)check(!row,'old text emitted');
      if(carrier&&i>start&&Math.hypot(carrier.x-berth.x,carrier.y-berth.y)>12&&Math.hypot(carrier.x-p.pos.x,carrier.y-p.pos.y)<carrier.r)ridingFrames++;
      if(i%3)continue;
      if(late)focus={...p.pos};
      if(carrier)focus={x:carrier.x,y:carrier.y};
      r.directorFocus=focus;r.setBaseZoom(2);
      const span=carrier?carrier.r*4.8:beat==='gust'||beat==='drift'?185:158;
      const draw=()=>{const back=seedGlobalRandom(6421+i);try{return cam.render(focus,span);}finally{back();}};
      ink.clear();const tile=draw();
      if(before&&row){originalCaption(r,opt,w,tile,focus,span,false,row.text,ink);if(!original&&ink.has(row.text))original=cam.still('Original crossing',row.text,tile);}
      if(!before&&f&&birth>=0&&i-birth>=6&&(i-birth)%9<=2){
        const keep=w.flashes;let control;try{w.flashes=keep.filter(v=>v!==f);control=draw();}finally{w.flashes=keep;}
        const bytes=c=>c.getContext('2d').getImageData(0,0,480,300).data,a=bytes(tile),b=bytes(control);
        let n=0;for(let j=0;j<a.length;j+=4)if(Math.max(Math.abs(a[j]-b[j]),Math.abs(a[j+1]-b[j+1]),Math.abs(a[j+2]-b[j+2]))>18)n++;
        if(n>70)painted++;
      }
      tiles.push({tile});
      const tick=birth<0?-1:i-birth;
      if(i===0||[9,24,48].some(k=>tick>=k&&tick<k+3)||i===end)frames.push(cam.still(i===0?'Approach':i===end?'Aftermath':tick<15?'Onset':tick<30?'The crossing':'Release',note,tile));
    }
    if(carrier)check(Math.hypot(carrier.x-berth.x,carrier.y-berth.y)>8 && w.zone.id===zoneId && ridingFrames>=18 && Math.hypot(p.pos.x-berth.x,p.pos.y-berth.y)>20 && w.walk.isWalkable(p.pos.x,p.pos.y),'ferry or rider failed to travel '+JSON.stringify([berth,carrier.x,carrier.y,p.pos,w.zone.id,zoneId]));
    check(birth>=0,'trigger never fired '+JSON.stringify(w.texts.map(v=>v.text)));
    check(!travel||swaps===1&&done===1,'incomplete traversal');check(beat!=='gust'||hold,'shove never followed the warning');
    check(before?original:painted>=2&&!w.flashes.some(v=>v.fx===fx),'unreadable or unexpired '+painted);
    const motion=cam.pack(tiles,[{label:name,seconds:birth/60}]),pairing={at,birth};
    if(before)return {id,paired:true,pairing,motion,original};
    const sites=[{file:'src/engine/world.ts',line}];
    return {id,paired:true,pairing,motion,frames,defaultFrame:2,name,note,previousCaption:reference.caption,recordedAt:sites,archiveSites:sites,archiveOwner:id};
  }finally{ctx.fillText=fill;[r.worldOnly,r.directorCinematic,r.directorFocus,opt.floatKinds,opt.noticeChannels]=saved;undo();}
}
exports.inspectBatches=(win,base,refresh)=>{
  const before=process.argv.includes('--crossings-before'),keys=process.env.POPUP_REVIEW_CASE?.split(',');
  const selected=cases.filter(c=>!keys||keys.includes(c.id));
  if(!selected.length)throw Error('No matching crossings');
  if(!before)for(const c of selected){
    const old=JSON.parse(fs.readFileSync(path.join(base,'combat-popup-review',c.id+'.original.json'),'utf8'));
    c.reference={...old.pairing,caption:old.original.cue};
  }
  return batch.captureEncounters(win,base,refresh,before,selected,encounter);
};