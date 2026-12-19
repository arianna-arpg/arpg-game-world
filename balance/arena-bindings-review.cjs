// Replays the arena entry, seal dwell and crowd health gates against the original and working game.
const batch=require('./combat-popup-batch.cjs'), previous=require('./reinforcement-review.cjs');
exports.buildPlugins=previous.buildPlugins;
exports.entry=previous.entry+`
import {courtLord} from './packages/courts';
import {CRUSADE_SURGE} from './packages/defs/crusade';
import {DEMON_INVASION} from './packages/defs/demonInvasion';
import {FACTIONS} from './data/monsters';
window.reviewArena={courtLord,sanctum:CRUSADE_SURGE.sanctum,fac:id=>FACTIONS[id].table,
  rite:()=>DEMON_INVASION.world.overlay({seed:11}).surge().types.find(t=>t.id==='balor_rite').realm};`;
const cases=[
  {
    "id": "arena-furnace-raised",
    "arena": "furnace",
    "phase": "raised",
    "name": "Rose Furnace · the bindings rise",
    "cap": "{total} seals bind this place — break them all",
    "cue": "Cast-iron shutters close across the furnace mouth. Hot rivets show how many seals bind the vessel.",
    "fx": "kilnBind",
    "sites": [
      {
        "file": "src/engine/world.ts",
        "line": 20487
      }
    ]
  },
  {
    "id": "arena-furnace-broken",
    "arena": "furnace",
    "phase": "broken",
    "name": "Rose Furnace · one seal breaks",
    "cap": "A seal cracks. {n} of {total} still hold the Furnace shut!",
    "cue": "A shutter splits and vents sideways. One rivet goes dark as the guards emerge.",
    "fx": "kilnBreak",
    "sites": [
      {
        "file": "src/engine/world.ts",
        "line": 20520
      }
    ]
  },
  {
    "id": "arena-furnace-released",
    "arena": "furnace",
    "phase": "released",
    "name": "Rose Furnace · the last seal breaks",
    "cap": "The last seal breaks, and the Rose Pyre pours into its vessel!",
    "cue": "The furnace throat opens fully, pouring a plume through the last grate.",
    "fx": "kilnFree",
    "sites": [
      {
        "file": "src/engine/world.ts",
        "line": 20526
      },
      {
        "file": "src/packages/defs/breach.ts",
        "line": 80
      }
    ]
  },
  {
    "id": "arena-hunger-raised",
    "arena": "hunger",
    "phase": "raised",
    "name": "Gnawing Dark · the bindings rise",
    "cap": "{total} seals bind this place — break them all",
    "cue": "Pale teeth knit across a fleshy valve. Each live fang along its lip represents a binding.",
    "fx": "palateBind",
    "sites": [
      {
        "file": "src/engine/world.ts",
        "line": 20487
      }
    ]
  },
  {
    "id": "arena-hunger-broken",
    "arena": "hunger",
    "phase": "broken",
    "name": "Gnawing Dark · one seal breaks",
    "cap": "A seal is chewed away. {n} of {total} remain!",
    "cue": "The palate opens on one side. A fang pulls free and the ward releases its guard.",
    "fx": "palateBreak",
    "sites": [
      {
        "file": "src/engine/world.ts",
        "line": 20520
      }
    ]
  },
  {
    "id": "arena-hunger-released",
    "arena": "hunger",
    "phase": "released",
    "name": "Gnawing Dark · the last seal breaks",
    "cap": "The last seal parts, and the Hunger uncoils into its vessel!",
    "cue": "The last jaw folds back and the throat exhales a ribbon of the imprisoned Hunger.",
    "fx": "palateFree",
    "sites": [
      {
        "file": "src/engine/world.ts",
        "line": 20526
      },
      {
        "file": "src/packages/defs/breach.ts",
        "line": 154
      }
    ]
  },
  {
    "id": "arena-rite-raised",
    "arena": "rite",
    "phase": "raised",
    "name": "Balor’s Rite · the bindings rise",
    "cap": "{total} seals bind this place — break them all",
    "cue": "Black iron staples draw crossed chains tight. Live brands mark the number of bindings.",
    "fx": "fettersBind",
    "sites": [
      {
        "file": "src/engine/world.ts",
        "line": 20487
      }
    ]
  },
  {
    "id": "arena-rite-broken",
    "arena": "rite",
    "phase": "broken",
    "name": "Balor’s Rite · one seal breaks",
    "cap": "A seal shatters. {n} of {total} still bind the Rite!",
    "cue": "A chain snaps and its ends whip back toward their staples. One brand cools.",
    "fx": "fettersBreak",
    "sites": [
      {
        "file": "src/engine/world.ts",
        "line": 20520
      }
    ]
  },
  {
    "id": "arena-rite-released",
    "arena": "rite",
    "phase": "released",
    "name": "Balor’s Rite · the last seal breaks",
    "cap": "The last seal breaks, and the Balor manifests!",
    "cue": "The final pair of shackles tears apart and the broken chain falls slack.",
    "fx": "fettersFree",
    "sites": [
      {
        "file": "src/engine/world.ts",
        "line": 20526
      },
      {
        "file": "src/packages/defs/demonInvasion.ts",
        "line": 78
      }
    ]
  },
  {
    "id": "arena-crusade-vault",
    "arena": "crusade",
    "phase": "vault",
    "name": "Crusade · Challengers vault the rail",
    "cap": "The Leader beckons, and challengers vault the rail!",
    "cue": "A scuffed rail springs back and ochre bootprints clear it toward each fighter’s landing.",
    "fx": "railVault",
    "sites": [
      {
        "file": "src/engine/world.ts",
        "line": 20592
      },
      {
        "file": "src/packages/defs/crusade.ts",
        "line": 171
      }
    ]
  },
  {
    "id": "arena-crusade-rally",
    "arena": "crusade",
    "phase": "rally",
    "name": "Crusade · The faithful answer",
    "cap": "A last cry to the stands, and the faithful answer!",
    "cue": "Crimson standards unfurl and lean into the arena as the second group leaves its benches.",
    "fx": "pledgeStandard",
    "sites": [
      {
        "file": "src/engine/world.ts",
        "line": 20592
      },
      {
        "file": "src/packages/defs/crusade.ts",
        "line": 172
      }
    ]
  },
  {
    "id": "arena-crusade-disperse",
    "arena": "crusade",
    "phase": "disperse",
    "name": "Crusade · The stands empty",
    "cap": "The stands fall silent; the crowd melts away from a fallen crown.",
    "cue": "The standards drop and fold against their poles as the crowd leaves each bench.",
    "fx": "standardLowered",
    "sites": [
      {
        "file": "src/engine/world.ts",
        "line": 20557
      }
    ]
  }
];
function encounter({id,arena,phase,name,cap,cue,fx,sites,before}) {
  const {makeSimWorld,seedGlobalRandom,SKILLS,makeSkillInstance}=window.familyReview, lib=window.reviewArena;
  const seed=arena==='furnace'&&phase!=='raised'?32711:10893;
  const reset=seedGlobalRandom(seed), settings=__game.settings(), r=__game.renderer;
  const old=[settings.floatKinds,settings.noticeChannels,settings.statusFalter];
  const game=document.getElementById('game'),ink=game.getContext('2d'),nativeText=ink.fillText;
  const check=(ok,why)=>{if(!ok)throw Error(id+' '+why);};
  try {
    const w=makeSimWorld('warrior',seed);w.loadZone('crossroads');const p=w.player;p.invulnerable=true;
    const crowd=arena==='crusade',raise=phase==='raised',partial=phase==='broken',last=phase==='released',exit=phase==='disperse';
    const lord=arena==='furnace'?'ashkarra':'nulgrave';
    let ward, seal, approach, boss, row, entrance, savedRaise;
    if(raise){
      const real=w.raiseArenaWards.bind(w);
      w.raiseArenaWards=(spec,who)=>{savedRaise=()=>real(spec,who);};
    }
    if(crowd){
      const s=lib.sanctum,fac='goblin',lead=w.sim.warlord.bossId(fac)??'goblin_warboss';
      w.enterRealmArena({caveId:'cave_crusade_review',tileset:s.tileset,arena:s.arena,packs:s.packs,rosterTable:lib.fac(fac).filter(m=>m.id!==lead),returnPos:{...p.pos},
        boss:{monsterId:lead,faction:fac,tag:'crusade_leader',levelBonus:s.levelBonus,bossBump:s.bossBump,garrison:s.garrison}});
      boss=w.actors.find(a=>a.tag==='crusade_leader');check(boss&&w.arenaCrowd,'missing leader or stands');
      // Select thresholds through the real crowd driver. The second call starts after the first wave.
      if(phase==='rally'){boss.life=boss.maxLife()*.45;w.update(1/60);check(w.arenaCrowd.callIdx===1,'first call did not fire');}
      const rows=w.doodads.filter(d=>d.kind==='crowd_row'&&!w.transientDoodads.some(t=>t.d===d));
      rows.sort((a,b)=>Math.hypot(a.pos.x-boss.pos.x,a.pos.y-boss.pos.y)-Math.hypot(b.pos.x-boss.pos.x,b.pos.y-boss.pos.y));
      row=rows[0];check(row,'no live audience row');
      p.pos=w.findFreeSpot({x:boss.pos.x-45,y:boss.pos.y+25},p.radius,boss.tier)??{...boss.pos};p.tier=boss.tier;
      if(!exit)boss.life=boss.maxLife()*((phase==='rally'?.22:.55)+.02);
    }else if(arena==='rite'){
      const def=lib.rite(),fac='demon',lead='balor_warlord';
      w.enterRealmArena({caveId:'cave_realm_review',tileset:def.tileset,arena:def,packs:def.packs,rosterTable:lib.fac(fac).filter(m=>m.id!==lead),returnPos:{...p.pos},
        boss:{monsterId:lead,faction:fac,tag:'balor_realm',garrison:{count:[6,10],squad:true},announce:'The Balor awaits in its infernal demesne!'}});
    }else{
      const def=window.reviewBreach();
      w.enterCourtDomain({lordId:lord,phase:'door',doorAt:{...p.pos},def});
    }
    entrance={...p.pos};
    // Move background packs off the featured objective; keeping them alive also
    // preserves the realm's separate zone-clear and experience thresholds.
    if(!crowd&&!raise){
      ward=w.arenaWard;check(ward,'no ward');
      // A point that is legal for a seal's center may lie against a chasm or shelf.
      // Pick an actual visited seal with room for the hero to stand on the same side.
      const landmark={furnace:[825,645],hunger:[655.5,417.2],rite:[1118.6,271.9]}[arena];
      const distance=s=>Math.hypot(s.pos.x-landmark[0],s.pos.y-landmark[1]);
      // The furnace's narrow galleries can stack an entire guard pack over its shutters.
      // Use an open native gallery for this comparison, with room to see both vents.
      const room=s=>{
        let free=0;
        for(const radius of [40,76,110])for(let i=0;i<16;i++){
          const a=i*Math.PI/8,x=s.pos.x+radius*Math.cos(a),y=s.pos.y+radius*Math.sin(a);
          if(!w.pointInSolid(x,y,p.radius,0)&&(!w.walk||w.walk.isWalkable(x,y)))free++;
        }
        return free;
      };
      const candidates=[...ward.seals].map(s=>({s,rank:arena==='furnace'?room(s):-distance(s)}));
      for(const {s:candidate} of candidates.sort((a,b)=>b.rank-a.rank)){
        if(w.pointInSolid(candidate.pos.x,candidate.pos.y,p.radius+7,candidate.tier??0))continue;
        for(let step=0;step<24&&!approach;step++){
          const a=step*Math.PI/12, reach=p.radius*.65;
          const at={x:candidate.pos.x+Math.cos(a)*reach,y:candidate.pos.y+Math.sin(a)*reach};
          if(!w.pointInSolid(at.x,at.y,p.radius,candidate.tier??0)&&(!w.walk||w.walk.isWalkable(at.x,at.y))
              &&w.dwellReachable(at,candidate.pos,undefined,{from:candidate.tier??0,to:candidate.tier??0})){
            seal=candidate;approach=at;
          }
        }
        if(approach)break;
      }
      check(approach,'no reachable native seal');
      if(last)for(const other of [...ward.seals])if(other!==seal)w.breakArenaSeal(other);
      p.pos={x:approach.x+(approach.x-seal.pos.x)*2,y:approach.y+(approach.y-seal.pos.y)*2};p.tier=seal.tier??0;
    }
    if(!crowd){
      const site=seal?.pos??entrance;
      for(const [i,a] of w.actors.entries())if(a!==p && !a.isPlayerKind() && Math.hypot(a.pos.x-site.x,a.pos.y-site.y)<180){
        const angle=i*2.4;
        a.pos=w.findFreeSpot({x:site.x+325*Math.cos(angle),y:site.y+325*Math.sin(angle)},a.radius,a.tier);
      }
    }
    const originalBreak=w.breakArenaSeal.bind(w);
    w.breakArenaSeal=(s)=>{
      const undo=seedGlobalRandom(73451);try{return originalBreak(s);}finally{undo();}
    };
    const target=crowd?row.pos:raise?{x:entrance.x+30,y:entrance.y+8}:seal.pos;
    const beforePos=crowd?{...boss.pos}:raise?entrance:target;
    const round=n=>Math.round(n*10)/10, projection=[round(target.x),round(target.y)];
    const seen=[],notices=[],say=w.text.bind(w),notice=w.notice.bind(w);
    w.texts=[];w.notices=[];
    w.text=(...args)=>{seen.push(args[1]);return say(...args);};
    w.notice=(...args)=>{notices.push(args[0]);return notice(...args);};
    const painted=new Set();ink.fillText=function(t,...args){painted.add(t);return nativeText.call(this,t,...args);};
    settings.floatKinds=Object.fromEntries(window.popupBatch.floatKinds().map(k=>[k.id,before]));
    settings.noticeChannels=Object.fromEntries(['events','world','war','civic'].map(k=>[k,before]));
    settings.statusFalter=false;r.worldOnly=false;r.directorCinematic=false;
    const cam=window.pairedCombat.camera(w,r,before,480,300,false),tiles=[],frames=[],markers=[];
    let tick=0,birth=-1,caption=cap,original,proof=false,spawnPos,priorChallengers=w.actors.filter(a=>a.tag==='arena_challenger').length;
    let localTile,remoteShot=false;
    const pre=[],ease=v=>{const t=Math.min(1,Math.max(0,v));return t*t*(3-2*t);};
    function draw(at,width){
      r.setBaseZoom(Math.min(3,745/width));const undo=seedGlobalRandom(7323+tick);
      // Combat can pay a level, spoils or zone-completion XP during the shot.
      // Isolate those progression rewards while leaving the actual arena emitter observable.
      const all=w.texts;
      if(!before)w.texts=all.filter(t=>t.text!=='LEVEL UP!' && !/^The Crusade is broken!/.test(t.text) && !/ (cleared|culled)! \+\d+ xp$/.test(t.text));
      const drops=w.drops;
      if(exit&&!before)w.drops=drops.map(d=>({...d,bornAt:w.time-60})); // show the loot with its normal labels already faded
      try{return cam.render(at,width);}finally{w.texts=all;w.drops=drops;undo();}
    }
    for(tick=0;tick<395;tick++){
      if(tick===21){
        if(raise){savedRaise();ward=w.arenaWard;}
        if(partial||last){p.pos={...approach};}
        if(exit){w.kill(boss,false,p);}
        if(phase==='rally'||phase==='vault'){
          boss.es=0;const gate=phase==='rally'?.22:.55,hit=makeSkillInstance(SKILLS.cleave,1);
          for(let n=0;n<16&&boss.life>boss.maxLife()*gate;n++)w.resolveHit(p,hit,boss,1,0,{physical:boss.maxLife()*.12},true);
          check(!boss.dead&&boss.life<=boss.maxLife()*gate,'failed to cross the call threshold');
        }
      }
      // Keep the fighting around the objective moving while leaving the reviewing hero free to dwell.
      for(const a of w.actors)if(a!==p&&!a.dead&&a!==boss&&(crowd||(!raise&&birth>=0))&&Math.hypot(a.pos.x-target.x,a.pos.y-target.y)<360)window.popupBatch.updateAI(a,w,1/60);
      if((partial||last)&&birth>=0&&tick-birth<29){
        const ax=approach.x-seal.pos.x,ay=approach.y-seal.pos.y,dl=Math.hypot(ax,ay)||1;
        w.moveActor(p,ax/dl,ay/dl,1/60);
      }
      if(last&&birth>=0&&tick===birth+58&&spawnPos){
        const exposed=w.findFreeSpot({x:spawnPos.x-60,y:spawnPos.y+25},p.radius);
        p.pos={...exposed};remoteShot=true;
      }
      w.update(1/60);
      if(ward)caption=cap.replace('{total}',ward.total).replace('{n}',ward.seals.length);
      const fired=raise?!!ward:last?!w.arenaWard:partial?seal.kind.endsWith('_broken'):exit?w.arenaCrowd.dispersed:w.arenaCrowd.callIdx===(phase==='rally'?2:1);
      if(fired&&birth<0){
        birth=tick;
        if(last){const a=w.actors.find(a=>a.tag==='court_vessel'||a.tag==='balor_realm');check(a&&!a.dead,'no freed boss');spawnPos={...a.pos};}
        if(partial||last)check(w.actors.some(a=>a!==p&&!a.dead&&Math.hypot(a.pos.x-seal.pos.x,a.pos.y-seal.pos.y)<160),'no seal guards');
        if(crowd&&!exit)check(w.actors.filter(a=>a.tag==='arena_challenger').length>priorChallengers,'no new challengers');
      }
      if(birth>=0&&w.flashes.some(f=>f.fx==='world:'+fx))proof=true;
      if(!before&&ward&&birth>=0){
        const displays=ward.displays;check(displays?.length===ward.total+1 && displays.every(d=>d.wardCount?.held===ward.seals.length&&d.wardCount?.total===ward.total),'incorrect installed seal count');
        if(last)check(w.actors.some(a=>a.tag==='court_vessel'||a.tag==='balor_realm'),'freed boss missing');
      }
      if(tick%3!==0)continue;
      const elapsed=tick-birth,wide=Math.max(490,caption.length*11.8),close=birth<0?0:ease((elapsed-10)/26);
      const at={x:beforePos.x+(target.x-beforePos.x)*close,y:beforePos.y+(target.y-beforePos.y)*close-8};
      const width=wide+((crowd?264:raise?220:245)-wide)*close;painted.clear();
      const tile=remoteShot?draw(spawnPos,270):draw(at,width),g=tile.getContext('2d');
      if(last&&birth>=0&&!remoteShot)localTile=tile;
      if(remoteShot&&elapsed<74&&localTile){
        g.save();g.globalAlpha=1-ease((elapsed-58)/16);g.drawImage(localTile,0,0);g.restore();
      }
      if(last&&birth>=0){
        // The release bulletin lived in the HUD. Reuse its native painter for a legible crop.
        if(before&&notices.includes(caption)){
          const line=document.createElement('canvas');line.width=860;line.height=93;
          const ctx=line.getContext('2d'),env={ctx,uiW:860,uiH:200,getSettings:()=>({...settings,noticeAnchor:'top',noticeSec:4})};
          const paint=ctx.fillText.bind(ctx);ctx.fillText=(word,...args)=>{painted.add(word);paint(word,...args);};
          r.drawNoticeFeed.call(env,{time:w.time,notices:w.notices.filter(n=>n.text===caption)});
          g.fillStyle='rgba(21,19,24,.83)';g.fillRect(0,3,480,21);g.drawImage(line,0,42,860,29,0,5,480,17);
        }
        if(remoteShot&&!markers.some(m=>m.label==='At the released vessel'))markers.push({label:'At the released vessel',seconds:(tick-tiles[0].tick)/60});
      }
      if(!before)check(!w.texts.some(t=>!t.kind&&t.text&&painted.has(t.text)),'uncategorized combat text: '+[...painted].filter(t=>w.texts.some(s=>!s.kind&&s.text===t)).join(','));
      if(birth<0){pre.push({tick,tile});if(pre.length>7)pre.shift();continue;}
      if(!tiles.length){tiles.push(...pre);markers.push({label:raise?'Ward raised':partial?'Seal broken':last?'Vessel released':exit?'Leader falls':'Challengers called',seconds:(birth-tiles[0].tick)/60});}
      tiles.push({tick,tile});
      if(before&&!original&&elapsed>=7&&painted.has(caption))original=cam.still(last?'Original event bulletin':'Original combat caption',caption,tile);
      if(!before&&elapsed>=39&&!frames.length)frames.push(cam.still('The transition',cue,tile));
      if(elapsed>=(exit?202:102))break;
    }
    check(birth>=0,'event never fired '+JSON.stringify({zone:w.zone.id,seal:seal?.pos,me:p.pos,same:p===w.player,dwell:w.wardDwellView(),state:w.arenaWard?.seals.length,grace:w.caveExitGrace,idle:w.playerIdle(),traversal:!!w.traversal,tier:p.tier,alive:!p.dead&&!p.downed}));
    check((last?notices:seen).includes(caption)===before,'incorrect caption emission: '+caption);
    check(before?!!original:proof,'missing '+(before?'visible caption '+caption:'visual '+fx));
    const motion=cam.pack(tiles,markers),pairing={birth,projection,...(ward?{total:ward.total,remaining:ward.seals.length}:{}),...(spawnPos?{spawnPos}:{})};
    if(before)return {id,paired:true,pairing,original,motion};
    const note=raise?'The number of live fittings matches the rolled seal count.':partial?'A guard pack enters. The remaining fittings stay lit until their own seals break.':last?'The second camera angle joins the released boss at its actual spawn point.':exit?'Each occupied row lowers its colors over its own departure interval.':'Only the rows that supply new fighters respond to the call.';
    frames.unshift(cam.still('Before the transition','The same arena immediately before the event.',tiles[0].tile));
    frames.push(cam.still('After the transition',note,tiles.at(-1).tile));
    return {id,name,previousCaption:cap,relatedCaptions:caption===cap?[]:[caption],archiveOwner:arena,archiveSites:sites,recordedAt:sites,paired:true,pairing,motion,note,frames,defaultFrame:1};
  }finally{ink.fillText=nativeText;[settings.floatKinds,settings.noticeChannels,settings.statusFalter]=old;reset();}
}
exports.entry+=`import {allEncounterSpecs} from './packages/registry';window.reviewBreach=()=>allEncounterSpecs().find(d=>d.id==='breach');`;
exports.inspectBatches=(win,base,refresh)=>{
  const ids=process.env.POPUP_REVIEW_CASE?.split(',');
  return batch.captureEncounters(win,base,refresh,process.argv.includes('--arena-bindings-before'),cases.filter(c=>!ids||ids.includes(c.id)),encounter);
};
