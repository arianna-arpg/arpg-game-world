// Matched encounters on the proving floor. Stage the lock, node or full bag, then drive World.update.
const batch=require('./combat-popup-batch.cjs');
const cases=[
  {"key":"boss","name":"The living warden","note":"Horns spread over the chains. The sockets kindle while the boss still lives.","line":61613,"kind":"road","id":"barrier-road-boss","seed":15211},
  {"key":"procession","name":"Waiting for relief","note":"A canvas cart rolls up against the clasp while the convoy is still out.","line":61613,"kind":"road","id":"barrier-road-procession","seed":15212},
  {"key":"bounty","name":"The commissioned road","note":"The contract unfurls and its red wax seal pins the road shut.","line":61613,"kind":"road","id":"barrier-road-bounty","seed":15213},
  {"key":"besieged","name":"The besieged quay","note":"Sharpened stakes rise under a red siege flag.","line":61613,"kind":"road","id":"barrier-road-besieged","seed":15214},
  {"key":"fallen","name":"A fallen harbor","note":"The battlements split and hot embers show through the breach.","line":61613,"kind":"road","id":"barrier-road-fallen","seed":15215},
  {"key":"weighbeam","name":"Roadwarden toll","note":"The keeper’s brass scales swing under the weight of the missing toll.","gate":"bandit_tollgate","line":61613,"kind":"road","id":"barrier-road-weighbeam","seed":15216},
  {"key":"thurible","name":"Durance tithe","note":"The cantor’s censer swings low and exhales a trail of green incense.","gate":"durance_tithegate","line":61613,"kind":"road","id":"barrier-road-thurible","seed":15217},
  {"key":"assay","name":"Brilliant Essence","note":"A yellow stone settles into the gilded gate’s assay jaws.","gate":"gilded_tollgate","line":61613,"kind":"road","id":"barrier-road-assay","seed":15218},
  {"key":"crown","name":"Pristine Essence","note":"The sovereign crown closes around a fire-orange stone.","gate":"sovereign_tollgate","line":61613,"kind":"road","id":"barrier-road-crown","seed":15219},
  {"key":"broken","name":"Failed toll","note":"The last key splits at the teeth. The gate can no longer be bought open.","gate":"bandit_tollgate","line":61613,"kind":"road","id":"barrier-road-broken","seed":15220},
  {"key":"amberbole","name":"Amberbole · pause held","note":"The twigs close over the controls and beads of resin gather at their tips. The barred pause sign leaves the timer and input sequence clear.","line":72923,"kind":"rite","id":"barrier-rite-amberbole","seed":15221},
  {"key":"gloomcap","name":"Gloomcap · pause held","note":"Paired caps lift on pale stems and release their spores. The barred pause sign leaves the timer and input sequence clear.","line":72923,"kind":"rite","id":"barrier-rite-gloomcap","seed":15222},
  {"key":"geode","name":"Geode · pause held","note":"Amethyst points fan out from the ends of the sequence. The barred pause sign leaves the timer and input sequence clear.","line":72923,"kind":"rite","id":"barrier-rite-geode","seed":15223},
  {"key":"sunstone","name":"Sunstone · pause held","note":"Two sharp suns turn on hammered gold centers. The barred pause sign leaves the timer and input sequence clear.","line":72923,"kind":"rite","id":"barrier-rite-sunstone","seed":15224},
  {"key":"frostvein","name":"Frostvein · pause held","note":"Ice branches fork outward as the crystals turn. The barred pause sign leaves the timer and input sequence clear.","line":72923,"kind":"rite","id":"barrier-rite-frostvein","seed":15225},
  {"key":"marrowheap","name":"Marrowheap · pause held","note":"Ribs uncurl from two short spines along the bindings. The barred pause sign leaves the timer and input sequence clear.","line":72923,"kind":"rite","id":"barrier-rite-marrowheap","seed":15226},
  {"key":"cinderbloom","name":"Cinderbloom · pause held","note":"Ember petals flicker up from both ends of the rite. The barred pause sign leaves the timer and input sequence clear.","line":72923,"kind":"rite","id":"barrier-rite-cinderbloom","seed":15227},
  {"key":"tideglass","name":"Tideglass · pause held","note":"Twin crests turn around pearls of sea glass. The barred pause sign leaves the timer and input sequence clear.","line":72923,"kind":"rite","id":"barrier-rite-tideglass","seed":15228},
  {"key":"cropstone","name":"Cropstone · pause held","note":"Ears of grain ripen and bow away from the controls. The barred pause sign leaves the timer and input sequence clear.","line":72923,"kind":"rite","id":"barrier-rite-cropstone","seed":15229},
  {"key":"aetherbloom","name":"Aetherbloom · pause held","note":"Seven pale petals open around each violet eye. The barred pause sign leaves the timer and input sequence clear.","line":72923,"kind":"rite","id":"barrier-rite-aetherbloom","seed":15230},
  {"key":"skill","kind":"spill","line":24413,"name":"Art at your feet","note":"A bright wisp leaps from the overflowing pack and lands at the new Art.","id":"barrier-spill-skill","seed":15231},
  {"key":"support","kind":"spill","line":24432,"name":"Inscription at your feet","note":"A curling stroke of light slips from the pack and arcs to the loose Inscription.","id":"barrier-spill-support","seed":15232},
  {"key":"skill","kind":"refuse","line":24416,"name":"No room for an Art","note":"The buckle snaps. A cross catches the Art wisp beside it and nothing falls.","id":"barrier-refuse-skill","seed":15233},
  {"key":"support","kind":"refuse","line":24435,"name":"No room for an Inscription","note":"The refused spiral stays crossed out beside the clasp.","id":"barrier-refuse-support","seed":15234},
  {"key":"rough","kind":"bounce","line":69478,"name":"Rough Memory","note":"A violet whorl rises, strikes the clasp and drifts back.","id":"barrier-bounce-rough","seed":15235},
  {"key":"preformed","kind":"bounce","line":69478,"name":"Preformed Memory","note":"Three golden wisps turn together as the pouch rebounds.","id":"barrier-bounce-preformed","seed":15236},
  {"key":"relic","kind":"bounce","line":69496,"name":"Relic left behind","note":"A blue tablet tumbles back to the actual relic.","id":"barrier-bounce-relic","seed":15237},
  {"key":"support","kind":"bounce","line":69516,"name":"Loose Inscription","note":"A stroke of light rebounds from a closed buckle and stays on the ground.","id":"barrier-bounce-support","seed":15238},
  {"key":"skill","kind":"bounce","line":69525,"name":"Loose Art","note":"An Art wisp lifts from the floor and bounces back to its drop.","id":"barrier-bounce-skill","seed":15239},
  {"key":"relic","kind":"manual","line":57189,"name":"Hand pickup · relic","note":"Fingers lift the relic and open as it hits the latch.","id":"barrier-manual-relic","seed":15240},
  {"key":"helmet","kind":"bounce","name":"Helm · full pack","note":"The helm lifts, hits the closed pack and returns to its drop in the item’s own rarity color.","line":69496,"id":"barrier-bounce-helmet","seed":15241},
  {"key":"chest","kind":"bounce","name":"Breastplate · full pack","note":"The breastplate lifts, hits the closed pack and returns to its drop in the item’s own rarity color.","line":69496,"id":"barrier-bounce-chest","seed":15242},
  {"key":"legs","kind":"bounce","name":"Legguards · full pack","note":"The legguards lifts, hits the closed pack and returns to its drop in the item’s own rarity color.","line":69496,"id":"barrier-bounce-legs","seed":15243},
  {"key":"gloves","kind":"bounce","name":"Gauntlet · full pack","note":"The gauntlet lifts, hits the closed pack and returns to its drop in the item’s own rarity color.","line":69496,"id":"barrier-bounce-gloves","seed":15244},
  {"key":"boots","kind":"bounce","name":"Boot · full pack","note":"The boot lifts, hits the closed pack and returns to its drop in the item’s own rarity color.","line":69496,"id":"barrier-bounce-boots","seed":15245},
  {"key":"belt","kind":"bounce","name":"Belt · full pack","note":"The belt lifts, hits the closed pack and returns to its drop in the item’s own rarity color.","line":69496,"id":"barrier-bounce-belt","seed":15246},
  {"key":"amulet","kind":"bounce","name":"Pendant · full pack","note":"The pendant lifts, hits the closed pack and returns to its drop in the item’s own rarity color.","line":69496,"id":"barrier-bounce-amulet","seed":15247},
  {"key":"ring","kind":"bounce","name":"Ring · full pack","note":"The ring lifts, hits the closed pack and returns to its drop in the item’s own rarity color.","line":69496,"id":"barrier-bounce-ring","seed":15248}
];
function prepare(row,api,check){
  const {key,seed,gate,kind}=row;
  const {makeSimWorld,SKILLS,SUPPORTS,makeSkillGem,makeMemoryItem,freeCellCount,forgeItem,
    HARVEST_NODES,HOLDFAST_SURGE,HoldfastField,HARBORHOLD_CFG,PORTAL_RADIUS}=api;
  const w=makeSimWorld('warrior',seed),p=w.player,seat=w.localSeat,home={...p.pos};
  w.classClaimNextAt=1e7;p.invulnerable=true;
  const focus={x:home.x,y:home.y-30};
  let caption,fx,ready,approach,session,span=243;
  if(kind==='road'){
    const at={x:home.x+65,y:home.y},ed={to:'crossroads',side:'e',at:.5};
    const e={defIndex:0,label:'',pos:at,radius:PORTAL_RADIUS,to:ed.to};
    w.zone={...w.zone,exits:[ed],objective:{kind:'safe'}};
    w.zoneMap[w.zone.id]=w.zone;w.exits=[e];
    w.entryFrom=null;w.objectiveDone=false;
    caption='sealed — finish the objective';
    if(gate){
      ed.lock='review_toll';
      const field=w.sim.holdfastField=new HoldfastField({seed,gate:()=>true},HOLDFAST_SURGE);
      const info={lockId:ed.lock,defId:gate,locked:true,side:ed.side,at:.5,exitAppended:true,
        exitDefIndex:0,resolved:key==='broken'?'failed':'sealed'};
      field.infos.set(w.zone.id,info);
      if(key!=='broken'){
        const keeper=w.createMonster('zombie',5,'enemy');
        keeper.pos={x:home.x-280,y:home.y};keeper.passive=true;w.actors.push(keeper);
        w.holdfastSite={zoneId:w.zone.id,lockId:ed.lock,defId:gate,keeperId:keeper.id,banditIds:[],gateDoodads:[],sighted:true};
        caption=field.def(gate).sealedHint;
      }
    }else if(key==='besieged'||key==='fallen'){
      ed.lock='harborhold';w.zone.harborhold={state:key};caption=HARBORHOLD_CFG.quay.lockHint[key];
    }else if(key==='bounty'){
      w.zone.complex={bountyPassage:{to:ed.to,label:'West passage',opened:false}};
      caption='West passage is sealed by a bounty commission';
    }else{
      w.zone.objective=key==='boss'?{kind:key,id:'zombie'}:{kind:key,seal:true};
      const foe=w.createMonster('zombie',5,'enemy');
      foe.passive=true;foe.pos={x:home.x-300,y:home.y};w.actors.push(foe);
    }
    fx='world:barrier_'+key;focus.x=at.x-10;focus.y=at.y-20;
    approach=i=>{
      const walk=Math.max(0,Math.min(1,(i-1)/49,(149-i)/49));
      p.pos.x=home.x+walk*49;
    };
    ready=()=>w.isExitLocked(e)&&w.exits.includes(e)&&Math.abs(p.pos.x-at.x)<=e.radius;
  }else if(kind==='rite'){
    const def=HARVEST_NODES.find(d=>d.id===key);
    const d={pos:{x:home.x+47,y:home.y+4},kind:def.kind,radius:13,rot:0};
    w.doodads.push(d);w.harvestNodes=[{pos:d.pos,def,doodad:d,spent:false}];
    for(let i=0;i<65&&!w.harvestPauseLocked();i++)w.update(1/60);
    session=w.harvestSessions[0];check(session?.held,'no held rite');
    const frozen=w.time;
    focus.y=home.y-46;span=285;
    caption='the rite holds your hands — see it through';
    approach=i=>{
      if(i===36)w.harvestPauseRefused();
      if(i===104)check(w.time===frozen&&session.left<session.window-1.5,'wrong clock');
      if(i>=108&&i%6===0&&w.harvestPauseLocked()){
        const edge=[];edge[session.seq[session.done]]=true;w.harvestFeed(seat,{edge});
      }
    };
    ready=()=>w.harvestPauseLocked()&&session.left>0;
  }else{
    const gem={def:SUPPORTS.multistrike,level:2},inst=makeSkillGem(SKILLS.fireball,5,'rare');
    for(let i=0;i<200&&freeCellCount(w.meta.items)>0;i++)
      check(w.grantSupportGemItem(seat,{def:SUPPORTS.splitting,level:1}),'filling inventory');
    check(!freeCellCount(w.meta.items),'pack not full');
    const base=Object.values(api.ITEM_BASES).find(d=>d.category===key);
    check(base||['rough','preformed','skill','support'].includes(key),'no matching item');
    const item=base?forgeItem({ilvl:30,baseId:base.id,rarity:'magic',quality:1}):
      key==='rough'||key==='preformed'?makeMemoryItem(key,[{d:'zombie',s:123}]):null;
    const loot=item?{kind:'gear',item}:key==='support'?{kind:key,gem}:{kind:key,inst};
    const spill=kind==='spill',grant=spill||kind==='refuse';
    w.gearVacuum=kind!=='manual';
    if(!grant)w.drops.push({pos:{x:home.x+12,y:home.y},item:loot,bob:0,bornAt:w.time,tier:p.tier});
    caption=spill?'your pack is full — it falls at your feet':'inventory full';
    fx='world:pack_'+kind+'_'+key;
    approach=i=>{
      const offset=grant?0:p.radius+api.ITEM_CFG.pickupTouch[item&&!item.mem?'gear':'gem']-12;
      const step=grant?0:Math.max(-Math.min(12,offset),Math.min(55,(36-i)*1.65));
      p.pos.x=home.x-Math.min(78,offset+step+Math.max(0,i-72)*2.3);
      if(i!==36)return;
      if(grant){
        const result=key==='skill'?w.grantSkillGemItem(seat,inst,spill):w.grantSupportGemItem(seat,gem,spill);
        check(result===null,'grant succeeded');
      }else if(kind==='manual')w.pickupNearestGear(seat);
    };
    ready=()=>!freeCellCount(w.meta.items)&&w.drops.length===(kind==='refuse'?0:1);
  }
  w.notices=[];w.flashes=[];w.texts=[];
  return {w,p,caption,fx,approach,ready,focus,span,session};
}

exports.entry=require('./ascent-review.cjs').entry+`
import './data/bountyPassages';
import {makeSkillGem as fieldmakeSkillGem} from './engine/skills';
import {freeCellCount as fieldfreeCellCount} from './engine/gemitems';
import {forgeItem as fieldforgeItem} from './engine/itemgen';
import {makeMemoryItem as fieldmakeMemoryItem} from './engine/memories';
import {HARVEST_NODES as fieldHARVEST_NODES} from './data/harvest';
import {HOLDFAST_SURGE as fieldHOLDFAST_SURGE} from './packages/holdfast';
import {HoldfastField as fieldHoldfastField} from './packages/overlays/holdfast';
import {HARBORHOLD_CFG as fieldHARBORHOLD_CFG} from './data/harborholds';
import {PORTAL_RADIUS as fieldPORTAL_RADIUS} from './engine/worldgen';
import {ITEM_BASES as fieldBases} from './data/itembases';
import {ITEM_CFG as fieldItems} from './engine/items';
window.fieldCourse={ITEM_BASES:fieldBases,ITEM_CFG:fieldItems,makeSkillGem:fieldmakeSkillGem,freeCellCount:fieldfreeCellCount,forgeItem:fieldforgeItem,makeMemoryItem:fieldmakeMemoryItem,HARVEST_NODES:fieldHARVEST_NODES,HOLDFAST_SURGE:fieldHOLDFAST_SURGE,HoldfastField:fieldHoldfastField,HARBORHOLD_CFG:fieldHARBORHOLD_CFG,PORTAL_RADIUS:fieldPORTAL_RADIUS,prepare:${prepare.toString()}};`;

// Replay the old calls in the baseline build only. Fail closed on source drift.
exports.buildPlugins=mode=>mode.endsWith('-before')?[{
  name:'original-barrier-captions',enforce:'pre',
  transform(src,id){
    if(!id.split('?')[0].replaceAll('\\','/').endsWith('/src/engine/world.ts'))return;
    const changes=[
      ["      this.showExitBarrier(onExit ? null : lockedExit);","      if (!onExit && lockedExit && this.lockHint <= 0) {\n        this.lockHint = 1.5;\n        // A HOLDFAST exit shows its guardian's bespoke hint (a toll, not the\n        // objective); a road held by a living EVENT names its holder instead.\n        const led = this.zone.exits[lockedExit.defIndex];\n        const gdef = led?.lock && this.holdfastSite ? this.sim.holdfastField?.def(this.holdfastSite.defId) : null;\n        const eb = led && led.to !== '?' ? edgeBlockAt(this, this.zone.id, led.to) : null;\n        // The harborhold causeway names its own ask (break the siege / raise\n        // the ruin) — the quay beyond is the hold's reward, and the door\n        // says so (HARBORHOLD_CFG.quay.lockHint).\n        const holdHint = led?.lock === 'harborhold' && this.zone.harborhold\n          ? (this.zone.harborhold.state === 'fallen'\n            ? HARBORHOLD_CFG.quay.lockHint.fallen : HARBORHOLD_CFG.quay.lockHint.besieged)\n          : null;\n        this.text(vec(lockedExit.pos.x, lockedExit.pos.y - 40),\n          eb ? eb.reason : holdHint ?? (gdef ? gdef.sealedHint : 'sealed — finish the objective'),\n          eb?.color ?? '#d05050', 13);\n      }"],
      ["    if (!s) return;\n    void rand(-10, 10);\n    if (s.pauseStarted === undefined || s.pauseStarted - s.left >= 1.12) s.pauseStarted = s.left;","    const seat = s ? this.seats.find(x => x.id === s.seatId) : undefined;\n    const at = seat?.actor.pos ?? this.player.pos;\n    this.text(vec(at.x, at.y - 34), 'the rite holds your hands — see it through', '#c8e8c0', 12);"],
      ["          item: { kind: 'skill', inst }, bob: rand(0, Math.PI * 2), bornAt: this.time, tier: seat.actor.tier, // THE SPOILS STORY: at the seat's feet\n        });\n        this.packBarrier(seat.actor, 'skill', 'spill', this.drops[this.drops.length-1]);\n        return null;\n      }\n      this.packBarrier(seat.actor, 'skill', 'refuse', undefined, inst.def.color);","          item: { kind: 'skill', inst }, bob: rand(0, Math.PI * 2), bornAt: this.time, tier: seat.actor.tier, // THE SPOILS STORY: at the seat's feet\n        });\n        this.text(seat.actor.pos, 'your pack is full — it falls at your feet', '#c08a68', 12);\n        return null;\n      }\n      this.failNote(seat.actor, 'bagfull', 'inventory full');"],
      ["          item: { kind: 'support', gem }, bob: rand(0, Math.PI * 2), bornAt: this.time, tier: seat.actor.tier,\n        });\n        this.packBarrier(seat.actor, 'support', 'spill', this.drops[this.drops.length-1]);\n        return null;\n      }\n      this.packBarrier(seat.actor, 'support', 'refuse', undefined, gem.def.color);","          item: { kind: 'support', gem }, bob: rand(0, Math.PI * 2), bornAt: this.time, tier: seat.actor.tier,\n        });\n        this.text(seat.actor.pos, 'your pack is full — it falls at your feet', '#c08a68', 12);\n        return null;\n      }\n      this.failNote(seat.actor, 'bagfull', 'inventory full');"],
      ["      this.packBarrier(p, item.mem ? memoryKindOf(item) ?? 'rough' : ITEM_BASES[item.baseId]?.category ?? 'gem', 'manual', drop);","      this.failNote(p, 'bagfull', 'inventory full');"],
      ["        if (this.tryMergeMemoryItem(seat, item)) { this.drops.splice(i, 1); continue; }\n        if (!autoPlace(seat.meta.items, item)) {\n          this.packBarrier(seat.actor, memoryKindOf(item) ?? 'rough', 'bounce', drop);","        if (this.tryMergeMemoryItem(seat, item)) { this.drops.splice(i, 1); continue; }\n        if (!autoPlace(seat.meta.items, item)) {\n          this.failNote(seat.actor, 'bagfull', 'inventory full');"],
      ["        if (drop.item.item.questId && seat !== this.localSeat) continue;\n        if (!autoPlace(seat.meta.items, drop.item.item)) {\n          this.packBarrier(seat.actor, ITEM_BASES[drop.item.item.baseId]?.category ?? 'gem', 'bounce', drop);","        if (drop.item.item.questId && seat !== this.localSeat) continue;\n        if (!autoPlace(seat.meta.items, drop.item.item)) {\n          this.failNote(seat.actor, 'bagfull', 'inventory full');"],
      ["        const wrapped = makeSupportGemItem(item.gem);\n        if (!autoPlace(seat.meta.items, wrapped)) {\n          this.packBarrier(seat.actor, 'support', 'bounce', drop);","        const wrapped = makeSupportGemItem(item.gem);\n        if (!autoPlace(seat.meta.items, wrapped)) {\n          this.failNote(seat.actor, 'bagfull', 'inventory full');"],
      ["        const wrapped = makeSkillGemItem(item.inst);\n        if (!autoPlace(seat.meta.items, wrapped)) {\n          this.packBarrier(seat.actor, 'skill', 'bounce', drop);","        const wrapped = makeSkillGemItem(item.inst);\n        if (!autoPlace(seat.meta.items, wrapped)) {\n          this.failNote(seat.actor, 'bagfull', 'inventory full');"]
    ];
    src=src.replaceAll('\r\n','\n');
    for(const [current,prior] of changes){
      if(src.split(current).length!==2)throw Error('Barrier source changed: '+current);
      src=src.replace(current,()=>prior);
    }
    return src;
  }
}]:[];


function encounter(row){
  const {id,seed,name,note,before,line}=row;
  const {camera,originalCaption}=window.pairedCombat,{seedGlobalRandom}=window.familyReview;
  const {ground}=window.ascentCourse,{asyncUpload,bakeBudgetMs}=ground;
  const r=__game.renderer,s=__game.settings(),ctx=document.getElementById('game').getContext('2d'),fill=ctx.fillText;
  const saved=[r.directorFocus,r.directorCinematic,r.worldOnly,s.noticeChannels,s.floatKinds];
  const undo=seedGlobalRandom(seed);
  const check=(ok,msg)=>{if(!ok)throw Error(id+' '+msg);};
  try{
    ground.asyncUpload=false;ground.bakeBudgetMs=5000;
    const {w,p,approach,ready,caption,fx,focus,span,session}=window.fieldCourse.prepare(row,{...window.familyReview,...window.fieldCourse},check);
    const ink=new Set(),issued=[];
    for(const kind of ['text','notice']){
      const say=w[kind].bind(w);
      w[kind]=(...args)=>{issued.push(args[kind==='notice'?0:1]);return say(...args);};
    }
    ctx.fillText=function(txt,...args){ink.add(txt);return fill.call(this,txt,...args);};
    s.floatKinds=Object.fromEntries(window.popupBatch.floatKinds().map(k=>[k.id,before]));
    s.noticeChannels=Object.fromEntries(['civic','world','events','war'].map(k=>[k,before]));
    r.directorCinematic=true;r.worldOnly=true;r.setBaseZoom(2);
    const cam=camera(w,r,before,480,300,true),tiles=[],frames=[];
    const draw=i=>{const restore=seedGlobalRandom(6308+i);try{
      const tile=cam.render(focus,span);
      if(session){
        // worldOnly excludes the key binding overlay. Use the game's own
        // rite pass in world coordinates on the same crop in both builds.
        const reader=Object.create(r),g=reader.ctx=tile.getContext('2d');
        g.save();g.translate(240,150);g.scale(480/span,480/span);g.translate(-focus.x,-focus.y);
        reader.drawHarvest(w);g.restore();
      }
      return tile;
    }finally{restore();}};
    for(let i=0;i<7;i++)draw(i);
    let seen=0,original,birth=-1,contact;
    const end=159;
    for(let i=0;i<=end;i++){
      const reset=seedGlobalRandom(7500+i);
      try{approach(i);w.update(1/60);}finally{reset();}
      const rite=w.harvestView()?.rites[0];
      const art=session?(rite?.pausePulse!==undefined?[rite]:[]):w.flashes.filter(f=>f.fx===fx);
      if(before||i<36)check(!art.length,'unexpected art');
      if(i===36){
        check(ready(),'mechanic did not fire');
        birth=i;contact={...p.pos};
        check(issued.includes(caption)===before,'wrong caption '+issued.join(' '));
        if(!before&&!session) {
          const wire=window.odysseyCourse.campaignPacket(w,1).flashes.filter(f=>f.fx===fx);
          check(wire.length===1&&art.length===1,'cue or replication missing');
          check(wire[0].arrivalActorId===art[0].arrivalActorId,'wrong owner on wire');
        }
      }
      if(i%3)continue;
      ink.clear();const tile=draw(i);
      if(before&&birth>=0){
        originalCaption(r,s,w,tile,focus,span,false,caption,ink);
        if(!original&&ink.has(caption))original=cam.still('Original popup',caption,tile);
      }
      if(!before){
        check(!issued.includes(caption)&&!ink.has(caption),'old text survived');
        if(art.length&&i%6===0){
          const all=w.flashes;let control;
          const prev=session?.pauseStarted;
          try{
            if(session)session.pauseStarted=undefined;
            else w.flashes=all.filter(f=>f.fx!==fx);
            control=draw(i);
          }finally{w.flashes=all;if(session)session.pauseStarted=prev;}
          const bytes=c=>c.getContext('2d').getImageData(0,0,480,300).data,a=bytes(tile),b=bytes(control);let n=0;
          for(let j=0;j<a.length;j+=4)if(Math.max(Math.abs(a[j]-b[j]),Math.abs(a[j+1]-b[j+1]),Math.abs(a[j+2]-b[j+2]))>20)n++;
          if(n>68)seen++;
        }
      }
      const title=({0:'Approach',48:'Contact',66:'Held',93:'Settle',159:'Aftermath'})[i];
      if(title)frames.push(cam.still(title,note,tile));tiles.push({tile});
    }
    check(birth===36&&(before?original:seen>=4&&(session?!w.harvestPauseLocked():!w.flashes.some(f=>f.fx===fx))),'timing or visibility '+JSON.stringify({birth,seen}));
    const pairing={seed,focus,contact,zone:w.zone.id,birth,span,ready:ready(),end:{...p.pos}};
    const motion=cam.pack(tiles,[{label:name,seconds:birth/60}]);
    if(before)return{id,paired:true,pairing,motion,original};
    const sites=[{file:'src/engine/world.ts',line}];
    return{id,paired:true,pairing,motion,name,note,previousCaption:caption,defaultFrame:2,frames,archiveSites:sites,recordedAt:sites,archiveOwner:id};
  }finally{Object.assign(ground,{asyncUpload,bakeBudgetMs});ctx.fillText=fill;[r.directorFocus,r.directorCinematic,r.worldOnly,s.noticeChannels,s.floatKinds]=saved;undo();}
}
exports.inspectBatches=(win,dir,refresh)=>{
  const ids=process.env.POPUP_REVIEW_CASE?.split(',');
  return batch.captureEncounters(win,dir,refresh,process.argv.includes('--barriers-before'),
    cases.filter(c=>!ids||ids.includes(c.id)),encounter);
};

if(require.main===module){
  const assert=require('node:assert/strict');
  const {seedGlobalRandom}=require('../src/sim/rng');
  const api={...require('../src/sim/arena'),...require('../src/data/skills'),...require('../src/data/supports'),
    ...require('../src/data/itembases'),...require('../src/engine/items'),
    ...require('../src/engine/skills'),
    ...require('../src/engine/gemitems'),
    ...require('../src/engine/itemgen'),
    ...require('../src/engine/memories'),
    ...require('../src/data/harvest'),
    ...require('../src/packages/holdfast'),
    ...require('../src/packages/overlays/holdfast'),
    ...require('../src/data/harborholds'),
    ...require('../src/engine/worldgen'),
  };
  require('../src/data/bountyPassages');
  const undo=seedGlobalRandom(15211);
  try{
    const baseline=exports.buildPlugins('--barriers-before')[0].transform(
      require('node:fs').readFileSync('src/engine/world.ts','utf8'),'/src/engine/world.ts');
    assert.ok(baseline.includes('the rite holds your hands'));
    assert.deepEqual(new Set(cases.filter(c=>c.kind==='rite').map(c=>c.key)),new Set(api.HARVEST_NODES.map(d=>d.id)));
    for(const row of cases){
      const check=(ok,msg)=>assert.ok(ok,row.id+' '+msg);
      const {w,p,approach,ready,fx,caption,session}=prepare(row,api,check);
      for(let i=0;i<=159;i++){
        approach(i);w.update(1/60);
        const active=session?session.pauseStarted!==undefined:w.flashes.some(f=>f.fx===fx);
        if(i<36)check(!active,'early cue');
        if(i===36){
          check(ready(),'not ready '+JSON.stringify([p.pos,w.objectiveDone,w.drops.length]));
          check(active,'missing '+fx+' '+w.flashes.map(f=>f.fx).join(' '));
          check(!w.texts.some(f=>f.text===caption),'caption emitted');
          if(row.kind==='spill')check(!w.flashes.some(f=>f.fx?.startsWith('world:pack_bounce_')),'double pickup cue');
          if(session){
            const start=session.pauseStarted;w.harvestPauseRefused();
            check(session.pauseStarted===start,'restarted on repeat');
          }
        }
        if(row.kind==='road'&&i===90)check(w.flashes.filter(f=>f.fx===fx).length===1,'lost contact');
      }
      check(!w.harvestPauseLocked()&&!w.flashes.some(f=>f.fx===fx),'cue outlived interaction');
      if(!session&&row.kind!=='road')check(ready(),'changed contents');
      if(row.kind==='road'){
        p.pos={...w.exits[0].pos};
        for(let i=0;i<175;i++)w.update(1/60);
        check(w.flashes.filter(f=>f.fx===fx).length===1,'held exit repeated or lost its clasp');
      }
      if(row.kind==='spill'){
        p.pos={...w.drops[0].pos};w.update(1/60);
        check(w.flashes.some(f=>f.fx==='world:pack_bounce_'+row.key),'pickup did not resume after spill');
      }
      if(row.key==='besieged'){
        p.pos={...w.exits[0].pos};w.update(1/60);
        w.zone.harborhold.state='fallen';w.update(1/60);
        check(w.flashes.some(f=>f.fx==='world:barrier_fallen'),'lock change');
        w.zone.harborhold.state='open';w.update(1/60);
        check(!w.isExitLocked(w.exits[0])&&!w.exitBarrierCue,'unlock');
      }
      if(session)check(session.done===session.seq.length,'did not complete');
    }
    console.log('PASS',cases.length,'barrier, harvest and inventory encounters');
  }finally{undo();}
}
