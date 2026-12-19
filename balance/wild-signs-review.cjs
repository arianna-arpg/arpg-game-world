const batch=require('./combat-popup-batch.cjs');
exports.entry=require('./field-dispatch-review.cjs').entry+`
import {MigrationField as SignHerd} from './packages/overlays/migration';
import {MIGRATION as SignMigration} from './packages/defs/migration';
import {DEMON_INVASION as SignInvasion} from './packages/defs/demonInvasion';
window.wildCourse={SignHerd,SignMigration,SignInvasion};`;
const rewrites=[
  [
    "src/engine/titans.ts",
    "        if (unread) {\n          const gap = dist(w.player.pos, pos);\n          if (gap < f.tuning.discoveryRadius && gap < nearestGap) {\n            if (nearestGap === Infinity) void rand(-10,10); // retain the retired text jitter in seeded worlds\n            nearestGap = gap; trailAt = pos; trailFraction = fraction;\n          }\n        }",
    "        if (dist(w.player.pos, pos) < f.tuning.discoveryRadius && f.discover(j.id, w.zone.id)) {\n          bumpLedger(w.ledger, 'titans_seen');\n          w.text(w.player.pos, `The wake of ${def.name}. Follow the devastation.`, def.color, 16);\n        }"
  ],
  [
    "src/engine/titans.ts",
    "      if (nearestGap < Infinity && f.discover(j.id, w.zone.id)) {\n        bumpLedger(w.ledger, 'titans_seen');\n        const back = route.point(Math.max(0,trailFraction-.01)), ahead = route.point(Math.min(1,trailFraction+.01));\n        w.discoverTitanWake(def.wakeSign ?? 'fault', trailAt, Math.atan2(ahead.y-back.y,ahead.x-back.x),\n          def.color, `The wake of ${def.name}. Follow the devastation.`);\n      }\n    }\n    for (const [key, p] of this.pieces) if (!wanted.has(key)) {",
    "    }\n    for (const [key, p] of this.pieces) if (!wanted.has(key)) {"
  ],
  [
    "src/engine/world.ts",
    "      const sign = mf.surge().variants.find(v => v.name === info.variant)?.crossingSign ?? 'amble';\n      const flow = this.bandFlow(info.dir), heading = angleTo(flow.entry,flow.dest);\n      for (const {actor} of this.seats) {\n        if (actor.dead) continue;\n        // Set the first impressions beside the witness and carry them downstream.\n        const at = vec(actor.pos.x + Math.sin(heading)*26, actor.pos.y - Math.cos(heading)*26);\n        this.stagedMoment(wildSignKey(sign),at,30,info.color,WILD_SIGN_SECONDS.crossing,heading,actor.tier);\n      }\n      this.rememberNews(`A great herd crosses ${this.zone.name} — give them room…`);",
    "      this.flashes.push({\n        fx: worldMoment('migration'),\n        pos: vec(this.player.pos.x, this.player.pos.y), radius: 140,\n        color: info.color, life: 0.7, maxLife: 0.7,\n      });\n      this.notice(`A great herd crosses ${this.zone.name} — give them room…`, info.color, 17, 'events');"
  ],
  [
    "src/engine/world.ts",
    "          const invasion = dfi.invasionOn(req.zoneKey, req.invId);\n          if (invasion) {\n            const sign = wildSignKey(invasion.type.breachArt ?? 'scar');\n            this.rememberNews('A demon-blighted rift tears open in the distance!');\n            for (const {actor} of this.seats) if (!actor.dead) {\n              this.witnessedMoment(actor,sign,invasion.color,WILD_SIGN_SECONDS.horizon,req.invId);\n            }\n          }",
    "          this.notice('A demon-blighted rift tears open in the distance!', '#e8503c', 15, 'events');"
  ],
  [
    "src/render/vis/creatureTerrain.ts",
    "    if (p.warning && d.titanWarning) {\n      paintWakeWarning(ctx,d,d.titanWarning,time,outlines?.get(d) ?? fullCircle);\n      ctx.restore();continue;\n    }\n",
    ""
  ],
  [
    "src/render/vis/creatureTerrain.ts",
    "  const outlines = p.warning ? warningOutlines(group) : undefined;\n",
    ""
  ]
];
exports.buildPlugins=mode=>mode.endsWith('-before')?[{name:'original-wilderness-signs',enforce:'pre',transform(src,id){
  const path=id.split('?')[0].replaceAll('\\','/');
  const edits=rewrites.filter(([p])=>path.endsWith('/'+p));
  if(!edits.length)return;
  for(const [,now,then] of edits){if(!src.includes(now))throw Error('Wilderness writer moved in '+path);src=src.replace(now,then);}
  return src;
}}]:[];
const cases=[
  {
    "id": "wildsign-wyrm",
    "key": "vhorun",
    "form": "fault",
    "name": "Vhorun’s wake",
    "note": "A stony ridge unzips along the Wyrm’s trail. Rounded plates tip in succession and sift soil into the furrow.",
    "family": "titan"
  },
  {
    "id": "wildsign-caldera",
    "key": "cindergait",
    "form": "clinker",
    "name": "Cindergait’s wake",
    "note": "Heat travels down a chain of basalt vents. Each mouth exhales and exposes the next glowing clinker.",
    "family": "titan"
  },
  {
    "id": "wildsign-procession",
    "key": "istral",
    "form": "rime",
    "name": "Istral’s wake",
    "note": "Hoarfrost branches along the route of the White Procession. Loose ice needles shear away on the wind.",
    "family": "titan"
  },
  {
    "id": "wildsign-great",
    "key": "Great Migration",
    "form": "broad",
    "name": "The Great Migration crosses",
    "note": "Three offset files of heavy split hooves press through a broad front of dust.",
    "family": "herd"
  },
  {
    "id": "wildsign-roaming",
    "key": "Roaming Herd",
    "form": "amble",
    "name": "The Roaming Herd crosses",
    "note": "Two ambling files part the grass, with uneven, alternating hoof placements.",
    "family": "herd"
  },
  {
    "id": "wildsign-drove",
    "key": "Small Drove",
    "form": "file",
    "name": "A Small Drove crosses",
    "note": "A single narrow trail winds through bent stems. Small prints follow the larger leader.",
    "family": "herd"
  },
  {
    "id": "wildsign-steppe",
    "key": "imp_incursion",
    "form": "steppe",
    "name": "Far rift · Imp Incursion",
    "note": "A scorched chart unfolds. Three forked imp standards rise in quick succession along its broken ridgeline.",
    "family": "rift"
  },
  {
    "id": "wildsign-foundry",
    "key": "hell_host",
    "form": "foundry",
    "name": "Far rift · Hell-Host",
    "note": "A foundry chimney rises from the chart. A suspended hammer drops over a white-hot trough and scatters sparks.",
    "family": "rift"
  },
  {
    "id": "wildsign-river",
    "key": "flame_tide",
    "form": "river",
    "name": "Far rift · Flame Tide",
    "note": "Two molten streams break through the banks drawn on the chart. A bright current follows their joining channel.",
    "family": "rift"
  },
  {
    "id": "wildsign-sanctum",
    "key": "balor_rite",
    "form": "sanctum",
    "name": "Far rift · Balor’s Rite",
    "note": "A horned ritual arch rises from the chart. Four votive flames answer across its threshold.",
    "family": "rift"
  },
  {
    "id": "wildsign-wyrm-distant",
    "key": "vhorun",
    "form": "fault",
    "name": "Vhorun’s wake · beyond view",
    "note": "Loose soil and tipped stones step toward the still-distant fault. The actual wake keeps its own trail direction.",
    "family": "titan",
    "far": true
  },
  {
    "id": "wildsign-caldera-distant",
    "key": "cindergait",
    "form": "clinker",
    "name": "Cindergait’s wake · beyond view",
    "note": "A short chain of cooling clinkers leads the eye toward the wake, even while its lava vents are out of view.",
    "family": "titan",
    "far": true
  },
  {
    "id": "wildsign-procession-distant",
    "key": "istral",
    "form": "rime",
    "name": "Istral’s wake · beyond view",
    "note": "Wind-blown needles of rime point toward the distant ice trail.",
    "family": "titan",
    "far": true
  }
];
function encounter({id,key,form,family,name,note,before,far=false}){
 const {makeSimWorld,seedGlobalRandom}=window.familyReview;
 const {camera,arenaStage,originalCaption}=window.pairedCombat;
 const {SignHerd,SignMigration,SignInvasion}=window.wildCourse;
 const r=__game.renderer,s=__game.settings(),ctx=document.getElementById('game').getContext('2d'),oldText=ctx.fillText;
 const prev=[r.directorFocus,r.directorCinematic,r.worldOnly,s.noticeChannels,s.floatKinds],undo=seedGlobalRandom(31679);
 const check=(v,m)=>{if(!v)throw Error(id+' '+m);};
 try{
  const w=makeSimWorld('warrior',31679),p=w.player;p.invulnerable=true;w.meta.xpNeeded=1e8;
  const origin=w.devMintTileset('meadow',0,12,{seed:69122});check(origin&&origin===w.zone.id,'no meadow');
  const at=arenaStage(w),fx='world:wildSign_'+form, settings={seed:812,biomeSeed:1,gate:()=>({active:false,share:1,pressure:1,ignitionMul:0,severityMul:1,concurrencyMul:1})};
  let fire,verify,verifyArt,verifyEnd,caption,verifyPeer;
  p.pos={...at};
  if(family==='titan'){
    const wf=w.titans.field(),edge=w.zone.exits.map(e=>e.to);
    const j={id:'titan:sign:'+key,defId:key,path:[edge[0]??'west',origin,edge[1]??'east','beyond'],head:2.7,tail:1.88,life:1,seen:[]};
    const def=wf.def(j),route=w.titans.route(j),center=route.point(.46);
    p.pos=w.findFreeSpot(w.clampPos({x:center.x+16,y:center.y+17},p.radius),p.radius);
    if(far){
      const lane=Array.from({length:31},(_,n)=>route.point(n/30));
      const next=route.point(.48),angle=Math.atan2(next.y-center.y,next.x-center.x);
      const probes=[1,-1].flatMap(side=>[310,410,245,520].map(offset=>{
        const q=w.clampPos({x:center.x-side*Math.sin(angle)*offset,y:center.y+side*Math.cos(angle)*offset},p.radius);
        return w.findFreeSpot(q,p.radius);
      }));
      const spot=probes.find(q=>{const gap=Math.min(...lane.map(z=>Math.hypot(z.x-q.x,z.y-q.y)));return gap>185&&gap<520;});
      check(spot,'no distant approach');p.pos=spot;
    }
    Object.assign(at,{x:p.pos.x,y:p.pos.y-5});caption='The wake of '+def.name+'. Follow the devastation.';
    fire=()=>{wf.journeys.push(j);w.titans.update(.25);};
    verify=()=>check(w.ledger.titans_seen===1&&j.seen.includes(origin),'discovery missing');
    verifyArt=(cues)=>{
      const source=cues[0],wire=window.odysseyCourse.campaignPacket(w,1).titans;
      const patch=wire?.find(row=>row.kind==='titan_warning'&&row.warning?.form===form);
      check(patch && patch.warning.born<=w.time && Math.abs(patch.warning.seconds-wf.tuning.warningSeconds)<.001,'guest lost the material warning');
      verifyPeer=()=>{
        const peer=makeSimWorld('warrior',990);peer.titans.applyNet(JSON.parse(JSON.stringify(wire)));
        check(peer.doodads.some(d=>d.kind==='titan_warning'&&d.titanWarning?.form===form&&d.titanWarning.born===patch.warning.born),'late join lost warning clock');
      };
      check(cues.length===(far?2:1)&&w.doodads.some(d=>w.titans.owns(d)&&Math.hypot(d.pos.x-source.pos.x,d.pos.y-source.pos.y)<2),'signal detached from wake');
      if(far)check(Math.cos(cues[1].facing-Math.atan2(source.pos.y-p.pos.y,source.pos.x-p.pos.x))>.99,'distant sign points away from scar');
    };
    verifyEnd=()=>{verify();check(w.doodads.some(d=>w.titans.owns(d)&&d.kind!=='titan_warning'),'warning never became terrain');};
  }else if(family==='herd'){
    const cfg=SignMigration.world.overlay(settings).surge(),v=cfg.variants.find(v=>v.name===key);
    const field=new SignHerd(settings,{...cfg,variants:[v]});
    w.sim.overlays=w.sim.overlays.filter(o=>o.id!=='migration');w.sim.overlays.push(field);w.sim.migrationField=field;
    const view=w.simView();field.update(0,view);check(field.devIgnite(view,origin),'no crossing');
    let info=field.migrationOn(origin);check(info,'no migration at site');
    const flow=w.bandFlow(info.dir),bearing=Math.atan2(flow.dest.y-flow.entry.y,flow.dest.x-flow.entry.x);
    field.consume(info.id);
    const center=w.findFreeSpot(w.clampPos({x:flow.entry.x+Math.cos(bearing)*45,y:flow.entry.y+Math.sin(bearing)*45},p.radius),p.radius);
    p.pos=center;Object.assign(at,{x:center.x+Math.sin(bearing)*9,y:center.y-Math.cos(bearing)*9});
    caption='A great herd crosses '+w.zone.name+' — give them room…';
    fire=()=>{check(field.devIgnite(w.simView(),origin),'no migration');info=field.migrationOn(origin);};
    verify=()=>check(w.ledger.migration_seen===1&&info?.variant===key,'wrong active herd');
    verifyArt=(cues,packet)=>check(cues.length===1&&Math.cos(packet.facing-bearing)>.99,'crossing reversed');
    verifyEnd=()=>{verify();check(w.actors.some(a=>a.tag==='migrant'&&a.aiFleeGoal),'no actual walkers');};
  }else{
    const sealed=SignInvasion.world.overlay(settings);w.sim.overlays=w.sim.overlays.filter(o=>o.id!=='demon_invasion');w.sim.overlays.push(sealed);w.sim.demonField=sealed;
    const invId='sign_'+key,zoneKey='demon_'+invId,coord={x:w.zone.map.x+930,y:w.zone.map.y+136},cfg=sealed.surge();
    const row={id:invId,typeId:key,coord,anchorZoneId:origin,zoneId:null,age:0,radius:cfg.startRadius,minted:false};
    const request={invId,coord,anchorZoneId:origin,zoneKey,tileset:cfg.epicenterTileset,level:12};
    caption='A demon-blighted rift tears open in the distance!';
    fire=()=>{sealed.restore({invasions:[row],mintRequests:[request]});};
    verify=()=>check(w.zoneMap[zoneKey]?.eventOwned&&sealed.ownsEpicenter(zoneKey,invId)&&sealed.invasionOn(zoneKey,invId)?.type.id===key,'distant invasion did not mint');
    verifyArt=(cues,packet)=>check(cues.length===1&&packet.arrivalActorId===p.id&&packet.chartBearing===undefined,'incorrect witness or concealed bearing');
    verifyEnd=()=>{
      verify();check(!w.actors.some(a=>a.tag==='balor_epicenter')&&!w.flashes.some(f=>f.fx?.startsWith('world:riftwork_')),'false local invasion');
      if(!before){
        // A replayed mint and a fresh rift on another plane must both stay quiet here.
        sealed.mintRequests.push(request);
        const hidden=SignInvasion.world.overlay({...settings,dimension:'underworld'});hidden.dimension='underworld';
        w.sim.overlays.push(hidden);
        const otherId=invId+'_below',otherKey='demon_'+otherId;
        hidden.restore({invasions:[{...row,id:otherId}],mintRequests:[{...request,invId:otherId,zoneKey:otherKey}]});
        w.update(1/60);
        check(w.zoneMap[otherKey]?.dimension==='underworld'&&hidden.ownsEpicenter(otherKey,otherId),'other plane did not actually mint');
        check(!w.flashes.some(f=>f.fx===fx)&&w.newsLog.filter(e=>e.text===caption).length===1,'duplicate or off-plane news');
      }
    };
  }
  const guard=w.createMonster('yoke_mauler',3,'enemy');
  guard.pos=w.findFreeSpot(w.clampPos({x:p.pos.x+85,y:p.pos.y+28},guard.radius),guard.radius);
  w.actors.push(guard);
  const collected=[],ink=new Set(),push=w.notice.bind(w);
  w.notice=(txt,...args)=>{collected.push(txt);return push(txt,...args);};
  const float=w.text.bind(w);w.text=(pt,txt,...args)=>{collected.push(txt);return float(pt,txt,...args);};
  ctx.fillText=function(txt,...args){ink.add(txt);return oldText.call(this,txt,...args);};
  s.noticeChannels=Object.fromEntries(['world','war','events','civic','titans'].map(k=>[k,before]));
  s.floatKinds=Object.fromEntries(window.popupBatch.floatKinds().map(k=>[k.id,before]));
  w.flashes=[];w.notices=[];w.texts=[];w.newsLog=[];
  const cam=camera(w,r,before,480,300,true),focus={...at},span=family==='titan'?238:210;
  r.worldOnly=true;r.directorCinematic=true;r.directorFocus=focus;r.setBaseZoom(2);
  const draw=i=>{const restore=seedGlobalRandom(11320+i);try{return cam.render(focus,span);}finally{restore();}};
  for(let k=0;k<8;k++)draw(k);
  const frames=[],tiles=[];let trigger=-1,shown=0,original;
  for(let i=0;i<=222;i++){
   const restore=seedGlobalRandom(22100+i);try{if(i===30)fire();w.update(1/60);}finally{restore();}
   const cues=w.flashes.filter(f=>f.fx===fx);
   if(trigger<0&&(before?collected.includes(caption):cues.length)){
    trigger=i;verify();check(w.zone.id===origin,'wrong viewing zone');
    if(!before){
     const packet=window.odysseyCourse.campaignPacket(w,1).flashes.find(f=>f.fx===fx);
     check(packet&&w.newsLog.filter(n=>n.text===caption).length===1,'missing replicated signal or history');
     check(Math.hypot(packet.p[0]-cues[0].pos.x,packet.p[1]-cues[0].pos.y)<2,'replicated cue misplaced'); verifyArt(cues,packet);
    }
   }
   if(i%3)continue;
   ink.clear();const tile=draw(i);const rel=i-trigger;
   if(before&&trigger>=0){
    originalCaption(r,s,w,tile,focus,span,family!=='titan',caption,ink);
    if(!original&&ink.has(caption))original=cam.still('Original field message',caption,tile);
   }else if(!before){
    check(!collected.includes(caption)&&!ink.has(caption),'caption visible');
    if(cues.length&&rel>12&&i%15===0){
     const all=w.flashes;let other;try{w.flashes=all.filter(f=>f.fx!==fx);other=draw(i);}finally{w.flashes=all;}
     const a=tile.getContext('2d').getImageData(0,0,480,300).data,b=other.getContext('2d').getImageData(0,0,480,300).data;
     let delta=0;for(let j=0;j<a.length;j+=4)if(Math.max(Math.abs(a[j]-b[j]),Math.abs(a[j+1]-b[j+1]),Math.abs(a[j+2]-b[j+2]))>24)delta++;
     if(delta>75)shown++;
    }
   }
   const title=({0:'Before',48:'First movement',84:'Fully expressed',126:'Settling',222:'Aftermath'})[i];
   if(title)frames.push(cam.still(title,note,tile));tiles.push({tile});
  }
  verifyEnd();verifyPeer?.();
  check(trigger===30&&(before?original:shown>=3&&!w.flashes.some(f=>f.fx===fx)),'trigger or visible lifetime '+JSON.stringify({trigger,shown,collected,form}));
  const motion=cam.pack(tiles,[{label:name,seconds:trigger/60}]),pairing={origin,at,focus,span,trigger};
  if(before)return{id,paired:true,pairing,motion,original};
  const sites=[family==='titan'?{file:'src/engine/titans.ts',line:169}:{file:'src/engine/world.ts',line:family==='herd'?22937:58655}];
  return{id,name,note,previousCaption:caption,archiveOwner:id,archiveSites:sites,recordedAt:sites,frames,defaultFrame:2,paired:true,pairing,motion};
 }finally{ctx.fillText=oldText;[r.directorFocus,r.directorCinematic,r.worldOnly,s.noticeChannels,s.floatKinds]=prev;undo();}
}
exports.inspectBatches=(win,dir,refresh)=>{
 const keys=process.env.POPUP_REVIEW_CASE?.split(',');
 return batch.captureEncounters(win,dir,refresh,process.argv.includes('--wild-signs-before'),cases.filter(c=>!keys||keys.includes(c.id)),encounter);
};
