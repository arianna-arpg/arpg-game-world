// Matched game captures for field omens and Mireille's station.
// node --require tsx/cjs balance/threshold-review.cjs
// node balance/debuff-coverage.cjs --threshold-before (then --threshold-after)
const batch=require('./combat-popup-batch.cjs');
const bearings=['east','south-east','south','south-west','west','north-west','north','north-east'];
const care=['life','mana','life founts','mana founts','+5% xp'];
const cases=[];
function add(key,name,note,line,params={}){
  cases.push({id:'threshold-'+key,name,note,line,key,...params});
}
for(const [i,b] of bearings.entries())add('winter-'+b,'Deepwinter · '+b,
  'A cold front gathers on the '+b+' side of the compass. The rime points back to its origin on the world map.',21390,{winter:i});
add('winter-here','Deepwinter · Local ignition','The local test ignition freezes outward in branching ice instead of pointing to a distant front.',21390,{winter:8});
add('underworld','Hellgate · The Underworld','Split basalt and glowing seams expose the breach beneath the arrival point.',10944,{realm:'underworld'});
add('aetherial','Firmament · The Aetherial','Feathered spandrels part in a wash of cloud at the gate.',10944,{realm:'aetherial'});
add('pit','The Pit · Experience alone','The chest locks. Only experience rises from the sealed coffer.',7300);
for(const paid of [false,true])add(paid?'tithe':'sworn',paid?'Immortal · Mortal Essence banked':'Immortal · Sworn becomes Undying',
  'Sand reverses inside a winged hourglass as its chain breaks. '+(paid?'A gold offering rises as the hero returns. The exact amount uses the gains setting.':'The last links fall away in Lastlight.'),6492,{wake:true,paid});
for(const [gift,title,desc] of [
  ['both','Welcome gift','Red and blue flasks settle into the satchel.'],
  ['life','Life flask owed','Only the red flask goes into the bag.'],
  ['mana','Mana flask owed','Only the blue flask goes into the bag.'],
  ['full','No room','The overfilled pack strains against its clasp and refuses the gift.'],
  ['lesson','Lesson complete','Both bottles fill and their stoppers settle.']
])add('gift-'+gift,'Mireille · '+title,desc,gift==='full'?25307:gift==='lesson'?25399:25319,{gift});
for(let mask=1;mask<32;mask++){
  const parts=care.filter((_,i)=>mask&(1<<i));
  const signs=['a beating ruby heart','a sapphire drop','a filling red flask','a filling blue flask','a rising gold star over a book'];
  add('care-'+mask,'Mireille · '+parts.join(' / '),'At her station, '+signs.filter((_,i)=>mask&(1<<i)).join(', ')+'.',25352,{mask,parts});
}
for(const kind of ['life','mana']){
  add('gift-lesson-'+kind,'Mireille · Only the '+kind+' flask remains',
    'One flask was traded away. Only the retained '+kind+' flask brims when the lesson ends.',25399,
    {gift:'lesson',retained:kind});
}
exports.cases=cases;

function prepare(row,api,check){
  const {key,winter,realm,gift,mask,wake,paid,before}=row;
  const seed=24601,hit=wake?120:12,end=wake?297:156,atInn=!!(gift||mask);
  const w=api.makeSimWorld('tamer',seed),p=w.player;
  w.classClaimNextAt=w.omenNextAt=1e7;
  const captions=[],calls=[],journal=[];
  const notice=w.notice.bind(w),text=w.text.bind(w),news=w.rememberNews.bind(w);
  w.notice=(msg,...args)=>{calls.push(msg);return notice(msg,...args);};
  w.text=(pos,msg,...args)=>{calls.push(msg);return text(pos,msg,...args);};
  w.rememberNews=msg=>{journal.push(msg);return news(msg);};
  let focus=()=>({x:p.pos.x,y:p.pos.y+(winter!==undefined?10:key==='pit'?-42:-12)}),owner=p,newsOnly=false;
  let motif=key;
  let action;
  const life='life_flask',mana='mana_flask';
  const grant=id=>w.grantSkillGemItem(w.localSeat,api.makeSkillInstance(api.SKILLS[id],1,0));
  if(atInn){
    // Use the live innkeeper and dwell. Approach the counter from her right.
    w.loadZone('lastlight');
    owner=w.actors.find(a=>a.defId==='townsfolk_innkeep');
    if(!owner){owner=w.createMonster('townsfolk_innkeep',1,'player');owner.pos={x:p.pos.x-70,y:p.pos.y};w.actors.push(owner);}
    for(const x of [76,-76,58,-58,34,-34,0]){
      p.pos={x:owner.pos.x+x,y:owner.pos.y+10};p.tier=owner.tier;
      if(w.nearMireille())break;
    }
    check(w.nearMireille(),'counter unreachable');
    focus=()=>({x:(p.pos.x+owner.pos.x)/2,y:owner.pos.y-26});
    if(gift==='full'){
      while(api.freeCellCount(w.meta.items)>1)if(!grant('fireball'))break;
      captions.push('Your pack is full, love — make room and come back.');
    }else if(gift==='lesson'||mask){
      for(const sid of [life,mana]){
        const item=grant(sid);
        if(row.retained && row.retained+'_flask'!==sid){
          check(item,'missing gift');
          w.meta.items.splice(w.meta.items.indexOf(item),1);
        }else check(item&&w.learnSkill(item.uid),'could not seat '+sid);
      }
      if(gift)captions.push('Mireille: there, love — full to the brim.');
      else{
        w.ledger.mireille_flasks_given=w.ledger.mireille_flasks_filled=1;
        captions.push('Mireille: '+row.parts.join(', '));
      }
    }else{
      if(gift!=='both')grant(gift==='life'?mana:life);
      captions.push('Open your inventory ({bind:panelInv}), love.', 'Mireille: two flasks, into your pack');
    }
    w.mireilleCd=10;
    action=()=>{
      w.mireilleCd=0;w.mireilleDwell=.8;
      if(gift==='lesson')w.ledger.mireille_flasks_given=1;
      if(mask){
        for(const flag of ['mireille_heal_mana','mireille_heal_life','mireille_xp_buff'])w.account.features.add(flag);
        w.mireilleXpBuff=mask&16?0:285;
        p.life=p.maxLife()*(mask&1 ? .4 : 1);
        p.mana=p.maxMana()*(mask&2 ? .4 : 1);
      }
      if(mask||gift==='lesson'){
        p.charges.set('flask_life',gift||mask&4?0:3);
        p.charges.set('flask_mana',gift||mask&8?0:3);
      }
      w.updateMireille(1/60);
    };
  }else if(winter!==undefined){
    w.loadZone('crossroads');p.invulnerable=true;
    const open=api.clearing(w,p,100,[],300);
    if(open)p.pos={...open};
    const local=winter===8;
    newsOnly=true;
    motif=local?'frost':'winter';
    captions.push(local?'A deep winter stirs; the frost is claiming this very ground.':
      'A deep winter stirs in the '+row.key.slice(7)+'; the frost is on the march.');
    // Stage a land corridor in the selected sector. The package still has
    // to find eligible cold terrain and issue its own ignition report.
    const ctx={seed,biomeSeed:1,gate:()=>({active:true,pressure:1,share:1,ignitionMul:1,severityMul:1,concurrencyMul:1})};
    const cfg=api.DEEPWINTER.world.overlay(ctx).surge();
    const town=w.zoneMap.lastlight,tc=town.map;
    const nodes=[town,w.zone];
    const view={nodes,allNodes:nodes,byId:w.zoneMap,currentZoneId:w.zone.id,time:0,census:{},charLevel:20,gates:new Map(),
      visited:new Set(nodes.map(n=>n.id)),surveyed:new Set(),
      terrain:v=>local||(Math.round(Math.atan2(v.y-tc.y,v.x-tc.x)*4/Math.PI)+8)%8===winter?'land':'ocean'};
    action=()=>{
      let field;
      for(let n=1;n<=40;n++){
        field=new api.DeepwinterField({...ctx,biomeSeed:n},{...cfg,igniteChance:1,igniteSearchMargin:1100});
        if(local)field.devIgnite(view,w.zone.id);else field.update(.5,view);
        if(field.eyeWarp())break;
      }
      check(field.eyeWarp(),'winter failed to ignite');
      w.sim.deepwinterField=field;
      w.reconcileDeepwinter();
    };
  }else if(wake){
    w.loadZone('crossroads');w.meta.modeId='immortal';w.meta.modeStage=0;
    for(const k in w.meta.essences)w.meta.essences[k]=0;
    if(paid)w.meta.essences.coarse=500;
    p.dead=true;w.beginModeRespawn();
    check(!!w.lastRespawnPayout===paid,'wrong tithe '+w.lastRespawnPayout);
    captions.push(w.modeStageDef().wakeText);
    if(paid)captions.push('+'+w.lastRespawnPayout+" Mortal Essence — the crossing's tithe");
    // Start near the end of the fade-out. The engine performs the swap.
    w.pendingRespawn.t=3.5-hit/60+.001;
    action=()=>{};
  }else if(realm){
    newsOnly=true;
    captions.push('the world tears open…');
    action=()=>w.enterDimension(realm);
  }else{
    captions.push('this ground keeps no spoils — it pays in experience alone');
    action=()=>w.enterSidezone({kind:'pit_entrance',pos:{...p.pos},seed});
  }
  const fx='world:threshold_'+motif.replaceAll('-','_');
  w.texts=[];w.notices=[];w.flashes=[];calls.length=journal.length=0;
  function tick(i){
    if(i===hit&&!wake)action();
    if(i!==0||!wake)w.update(1/60);
    return w.flashes.find(m=>m.fx===fx);
  }
  function verify(sign){
    check(before?!sign:!!sign,'wrong signal '+fx+' '+w.flashes.map(m=>m.fx));
    for(const c of captions)check(calls.includes(c)===before,'unexpected text events '+JSON.stringify(calls)+' for '+c);
    if(!before&&newsOnly)check(journal.includes(captions[0]),'missing news');
    if(realm)check(w.zone.dimension===realm,'wrong gate');
    if(key==='pit')check(w.zone.spoils==='none','wrong room');
    if(wake)check(!p.dead&&w.zone.id==='lastlight'&&w.meta.modeStage===1,'wrong wake');
    if(wake&&paid&&!before)check(w.texts.some(v=>v.kind==='gains'&&v.text==='+'+w.lastRespawnPayout+' Mortal Essence'),'missing account amount');
    if(gift==='full')check(w.mireilleGiftOwed(),'incorrect payment');
    else if(gift)check(!w.mireilleGiftOwed(),'gift not delivered');
    if(mask||gift==='lesson'){
      for(const name of ['life','mana']){
        const expected=!row.retained||row.retained===name;
        check((p.charges.get('flask_'+name)>=3)===expected,'wrong bank '+name);
      }
      if(mask)check(p.life===p.maxLife()&&p.mana===p.maxMana()&&w.mireilleXpBuff>0,'incomplete care');
    }
  }
  return {w,p,owner,fx,focus,seed,tick,verify,calls,captions,newsOnly,hit,end,span:atInn?234:wake?278:300};
}

exports.entry=require('./ascent-review.cjs').entry+`
import { DEEPWINTER as winterPkg } from './packages/defs/deepwinter';
import { DeepwinterField as WinterSheet } from './packages/overlays/deepwinter';
import { makeSkillInstance as thresholdSkill } from './engine/skills';
import { SKILLS as thresholdSkills } from './data/skills';
import { freeCellCount as roomForGift } from './engine/gemitems';
window.thresholdCourse={DEEPWINTER:winterPkg,DeepwinterField:WinterSheet,makeSkillInstance:thresholdSkill,SKILLS:thresholdSkills,freeCellCount:roomForGift,prepare:${prepare.toString()}};
`;

// Rebuild the previous delivery in-memory for the original side. A moved
// emitter must be checked again rather than silently recording two new sides.
const prior={
  "src/engine/world.ts": [
    [
      "      if (this.getMireille()) {\n        // The end-state latch also closes when a gift was traded away.\n        // Celebrate only the banks this lesson could actually replenish.\n        const tilt=rand(-10,10);\n        const life=this.meta.knownSkills.has('life_flask'), mana=this.meta.knownSkills.has('mana_flask');\n        if (life || mana) this.innMoment(life && mana ? 'gift_lesson' : life ? 'gift_lesson_life' : 'gift_lesson_mana', tilt);\n      }",
      "      if (this.getMireille()) this.text(p.pos, 'Mireille: there, love — full to the brim.', '#a0d8a0', 14);"
    ],
    [
      "    this.rememberNews('the world tears open…');\n    this.loadZone(gateId);\n    // Zone loading clears flashes. Only place the threshold on the far side.\n    if (this.zone.id === gateId) this.atThreshold(gateArrival.get(dim.id) ?? 'breach', this.player, dim.color);",
      "    this.notice('the world tears open…', dim.color, 15, 'events');\n    this.loadZone(gateId);"
    ],
    [
      "      this.rememberNews(line);\n      const eye = df.eyeWarp();\n      if (!eye) continue;\n      const home = this.zoneMap[START_ZONE]?.map;\n      // The same town-relative direction as the map bulletin. A remote\n      // ignition never freezes the player's ground.\n      if (dist(eye,this.zone.map) < .001 && (this.zone.dimension ?? 'surface') === 'surface') {\n        this.atThreshold('frost',this.player,df.surge().color);\n      } else {\n        for (const {actor} of this.seats) if (!actor.dead) {\n          const key = thresholdKey('winter');\n          const mark = this.witnessedMoment(actor,key,df.surge().color,THRESHOLDS[key].seconds,'winter:'+actor.id);\n          mark.chartBearing = angleTo(home ?? vec(0,0),eye);\n        }\n      }",
      "      this.notice(line, df.surge().color, 16, 'events');"
    ],
    [
      "      this.atThreshold('pit', p, '#eabd67', rand(-10,10));",
      "      this.text(vec(p.pos.x, p.pos.y - 96),\n        'this ground keeps no spoils — it pays in experience alone', '#c8b070', 14);"
    ],
    [
      "    const tithe = this.lastRespawnPayout;\n    this.atThreshold(tithe > 0 ? 'tithe' : 'sworn', p, '#b8a0e0', rand(-10,10));\n    if (tithe > 0) {\n      this.text(vec(p.pos.x, p.pos.y - 28), `+${tithe} ${META_CURRENCY_LABEL}`, '#d8b048', 13, 'gains', 2.4);\n    }",
      "    this.text(vec(p.pos.x, p.pos.y - 52), stage.wakeText ?? 'You wake in the sanctuary.', '#b8a0e0', 16);\n    if (this.lastRespawnPayout > 0) {\n      this.text(vec(p.pos.x, p.pos.y - 28),\n        `+${this.lastRespawnPayout} ${META_CURRENCY_LABEL} — the crossing's tithe`, '#d8b048', 13);\n    }\n    this.flashes.push({\n      fx: worldMoment('respawn'), recoveryCueTier: p.tier,\n      pos: vec(p.pos.x, p.pos.y), radius: p.radius * 2.4,\n      color: '#b8a0e0', life: 0.5, maxLife: 0.5,\n    });"
    ],
    [
      "    for (const s of this.seats) {\n      s.actor.woundHistory?.reset();",
      "    const stage = this.modeStageDef();\n    for (const s of this.seats) {\n      s.actor.woundHistory?.reset();"
    ],
    [
      "    let care = 0;\n    let parcel: Welcome | undefined;\n    let tilt = 0;",
      "    const parts: string[] = [];"
    ],
    [
      "        parcel = 'gift_full';\n        tilt = rand(-10,10);",
      "        this.text(vec(p.pos.x, p.pos.y - 22),\n          'Your pack is full, love — make room and come back.', '#d8b87a', 13);"
    ],
    [
      "        did = true;\n        parcel = owed.length > 1 ? 'gift_both' : owed[0] === 'life_flask' ? 'gift_life' : 'gift_mana';\n        tilt = rand(-10,10);",
      "        did = true; parts.push('two flasks, into your pack');\n        this.text(vec(p.pos.x, p.pos.y - 22), 'Open your inventory ({bind:panelInv}), love.', '#d8b87a', 13);"
    ],
    [
      "      p.refillLife(); did = true; care |= REST.life;",
      "      p.refillLife(); did = true; parts.push('life');"
    ],
    [
      "      p.mana = p.maxMana(); did = true; care |= REST.mana;",
      "      p.mana = p.maxMana(); did = true; parts.push('mana');"
    ],
    [
      "      did = true; care |= REST.lifeBank;",
      "      did = true; parts.push('life founts');"
    ],
    [
      "      did = true; care |= REST.manaBank;",
      "      did = true; parts.push('mana founts');"
    ],
    [
      "      this.mireilleXpBuff = MIREILLE_XP_BUFF_SEC; did = true; care |= REST.study;",
      "      this.mireilleXpBuff = MIREILLE_XP_BUFF_SEC; did = true; parts.push('+5% xp');"
    ],
    [
      "    // Preserve the previous delivery's RNG budget, including a combined\n    // hand-off and treatment. Each tray has its own place at the counter.\n    const sway = did ? rand(-10,10) : 0;\n    if (parcel) this.innMoment(parcel, tilt + sway*.2, care ? -1 : 0);\n    if (care) this.innMoment(`care_${care}`, sway, parcel ? 1 : 0);",
      "    if (did) this.text(p.pos, `Mireille: ${parts.join(', ')}`, '#a0d8a0', 14);"
    ]
  ],
  "src/render/renderer.ts": [
    [
      "    const mode = world.modeDef();\n    if (mode.crossingArt && world.pendingRespawn) {\n      const fx = mode.respawnFx ?? FADE_DEFAULTS;\n      const wake = world.pendingRespawn;\n      const elapsed = wake.phase === 'out' ? wake.t : fx.fadeOutSec + fx.holdSec + wake.t;\n      const start = fx.fadeOutSec*.64;\n      const span = fx.fadeOutSec + fx.holdSec + fx.fadeInSec*.52 - start;\n      paintSoulGlass(ctx,canvas.width/2,canvas.height/2,(elapsed-start)/Math.max(.01,span),\n        Math.min(1.45,canvas.height/320));\n    }",
      "    const line = world.modeDef().crossingText;\n    if (line && world.screenFade > 0.85) {\n      ctx.globalAlpha = clamp((world.screenFade - 0.85) / 0.15, 0, 1) * 0.9;\n      ctx.fillStyle = '#b8a0e0';\n      ctx.font = '20px Georgia';\n      ctx.textAlign = 'center';\n      ctx.fillText(line, canvas.width / 2, canvas.height / 2);\n    }"
    ]
  ]
};
exports.buildPlugins=mode=>mode.endsWith('-before')?[{
  name:'threshold-original',enforce:'pre',
  transform(src,id){
    const path=Object.keys(prior).find(p=>id.replaceAll('\\','/').endsWith('/'+p));
    if(!path)return;
    src=src.replaceAll('\r\n','\n');
    for(const [now,old] of prior[path]){
      if(src.split(now).length!==2)throw Error('Changed '+path+' delivery: '+now.slice(0,80));
      src=src.replace(now,()=>old);
    }
    return src;
  }
}]:[];
function encounter(row){
  const {id,name,before,line,note,wake,gift,paid}=row;
  const {camera,originalCaption}=window.pairedCombat;
  const {ground}=window.ascentCourse,{asyncUpload,bakeBudgetMs}=ground;
  const r=__game.renderer,s=__game.settings(),ctx=document.getElementById('game').getContext('2d'),fill=ctx.fillText;
  const saved=[r.directorFocus,r.directorCinematic,r.worldOnly,r.baseZoom,s.noticeChannels,s.floatKinds];
  const undo=window.familyReview.seedGlobalRandom(24601);
  const check=(ok,msg)=>{if(!ok)throw Error(id+' '+msg);};
  try{
    ground.asyncUpload=false;ground.bakeBudgetMs=5000;
    const f=window.thresholdCourse.prepare(row,{...window.familyReview,...window.thresholdCourse,clearing:window.pairedCombat.clearing},check);
    const {w,p,hit,tick,end,verify,span,fx,focus,calls,captions,newsOnly}=f;
    const ink=new Set(),caption=captions[0];
    ctx.fillText=function(txt,...a){ink.add(txt);return fill.call(this,txt,...a);};
    s.floatKinds=Object.fromEntries(window.popupBatch.floatKinds().map(k=>[k.id,before]));
    s.noticeChannels=Object.fromEntries(['civic','world','events','war'].map(k=>[k,before]));
    r.directorCinematic=false;r.worldOnly=true;r.setBaseZoom(Math.min(2,1100/span));
    const cam=camera(w,r,before,480,300,true),tiles=[],frames=[];
    const draw=i=>{
      const restore=window.familyReview.seedGlobalRandom(9737+i);
      try{return cam.render(focus(),span);}finally{restore();}
    };
    function fade(tile){
      if(!wake)return;
      const g=tile.getContext('2d'),orig=g.fillText;
      g.fillText=function(msg,...args){ink.add(msg);return orig.call(this,msg,...args);};
      try{r.drawModeFade.call({canvas:tile,ctx:g},w);}finally{g.fillText=orig;}
    }
    let original,seen=0;
    const samples=wake?[9,hit-54,hit-6,hit+90,end-3]:[hit-6,hit+18,hit+48,hit+87,end-3];
    const trajectory=[];
    for(let i=0;i<=end;i++){
      const sign=tick(i);
      if(!i||i===hit)for(let j=0;j<6;j++)draw(-j);
      if(i===hit){
        verify(sign);
        if(sign){
          const restore=window.familyReview.seedGlobalRandom(7153+i);
          let wire;
          try{wire=window.odysseyCourse.campaignPacket(w,1).flashes.find(m=>m.fx===fx);}finally{restore();}
          check(wire&&wire.chartBearing===sign.chartBearing,'signal missing from snapshot');
        }
      }
      if(i%3)continue;
      trajectory.push([w.zone.id,p.pos.x,p.pos.y,p.life,p.mana,focus().x,focus().y]);
      ink.clear();const tile=draw(i);
      if(before&&i>=hit){
        const restore=window.familyReview.seedGlobalRandom(1311+i);
        try{for(const c of captions)originalCaption(r,s,w,tile,focus(),span,newsOnly,c,ink);}finally{restore();}
      }
      fade(tile);
      if(before&&i>=hit+(wake?30:0)&&!original&&captions.some(c=>ink.has(c)))
        original=cam.still('Original popup',caption,tile);
      if(!before){
        for(const c of captions)check(!calls.includes(c)&&!ink.has(c),'old text survived');
        if(wake)check(!ink.has(w.modeDef().crossingText),'old crossing title survived');
        if(sign&&i%6===0){
          const all=w.flashes;let control;
          try{w.flashes=all.filter(m=>m!==sign);control=draw(i);fade(control);}finally{w.flashes=all;}
          const bytes=c=>c.getContext('2d').getImageData(0,0,480,300).data,a=bytes(tile),b=bytes(control);
          let pixels=0;
          for(let j=0;j<a.length;j+=4)if(Math.max(Math.abs(a[j]-b[j]),Math.abs(a[j+1]-b[j+1]),Math.abs(a[j+2]-b[j+2]))>20)pixels++;
          if(pixels>160)seen++;
        }
      }
      const k=samples.indexOf(i);
      if(k>=0)frames.push(cam.still(['Approach','Onset','Reveal','Release','Aftermath'][k],note,tile));
      tiles.push({tile});
    }
    check(frames.length===5&&(before?original:seen>=8&&!w.flashes.some(m=>m.fx===fx)),'visibility '+seen+' '+caption);
    const motion=cam.pack(tiles,[{label:name,seconds:hit/60}]);
    const pairing={seed:f.seed,trajectory,span,captions};
    if(before)return{id,paired:true,pairing,motion,original};
    const sites=[{file:'src/engine/world.ts',line}];
    if(gift&&line===25319)sites.push({file:'src/engine/world.ts',line:25352});
    if(wake)sites.push({file:'src/render/renderer.ts',line:1724});
    if(paid)sites.push({file:'src/engine/world.ts',line:6494});
    return{id,paired:true,pairing,motion,name,note,previousCaption:caption,defaultFrame:2,
      frames,archiveSites:sites,recordedAt:sites,archiveOwner:id,relatedCaptions:captions.slice(1).concat(wake?[w.modeDef().crossingText]:[])};
  }finally{Object.assign(ground,{asyncUpload,bakeBudgetMs});ctx.fillText=fill;[r.directorFocus,r.directorCinematic,r.worldOnly,r.baseZoom,s.noticeChannels,s.floatKinds]=saved;undo();}
}
exports.inspectBatches=(win,dir,refresh)=>{
  const ids=process.env.POPUP_REVIEW_CASE?.split(',');
  return batch.captureEncounters(win,dir,refresh,process.argv.includes('--threshold-before'),
    cases.filter(c=>!ids||ids.includes(c.id)),encounter);
};

if(require.main===module){
  const assert=require('node:assert/strict');
  const {makeSimWorld,bootSimEngine}=require('../src/sim/arena');
  const {seedGlobalRandom}=require('../src/sim/rng');
  bootSimEngine();
  const {DeepwinterField}=require('../src/packages/overlays/deepwinter');
  const {DEEPWINTER}=require('../src/packages/defs/deepwinter');
  const {SKILLS}=require('../src/data/skills');
  const {makeSkillInstance}=require('../src/engine/skills');
  const {freeCellCount}=require('../src/engine/gemitems');
  const clearing=Function('window',require('./paired-combat-camera.cjs').entry+';return window.pairedCombat.clearing;')({});
  const api={makeSimWorld,DeepwinterField,DEEPWINTER,SKILLS,makeSkillInstance,freeCellCount,clearing};
  const filter=process.env.POPUP_REVIEW_CASE?.split(',');
  let ok=0,failed=0;
  const before=process.argv.includes('--original');
  if(!filter&&!before){
    const {THRESHOLDS,REST}=require('../src/data/thresholdArt');
    const {paintThreshold,paintSoulGlass}=require('../src/render/vis/thresholdArt');
    const {dimensionDef}=require('../src/world/dimensions');
    const {gateArrival}=require('../src/data/thresholdArt');
    const masks=cases.filter(r=>r.mask).map(r=>r.mask);
    assert.equal(masks.length,2**Object.keys(REST).length-1);
    for(const n of masks)assert.equal(THRESHOLDS['threshold_care_'+n]?.mask,n);
    for(const [realm] of gateArrival){
      assert.ok(dimensionDef(realm).entry.gate&&cases.some(r=>r.realm===realm));
    }
    let depth=0;
    const ink=new Proxy({save(){depth++},restore(){assert.ok(depth>0);depth--},
      createRadialGradient(){return {addColorStop(){}}},ellipse(x,y,rx,ry){assert.ok(rx>=0&&ry>=0);}},{
      get(o,k){return k in o?o[k]:(...v)=>{for(const n of v)if(typeof n==='number')assert.ok(Number.isFinite(n));}}
    });
    for(const art of Object.values(THRESHOLDS)){
      for(let i=0;i<=40;i++){
        paintThreshold(ink,{pos:{x:0,y:1},color:'#f1de98',chartBearing:-1.1},i/40,art);
        paintSoulGlass(ink,100,200,i/40,1);
        assert.equal(depth,0,art.beat);
      }
    }
    const restore=seedGlobalRandom(24601);
    try{
      const lesson=cases.find(r=>r.gift==='lesson');
      const f=prepare({...lesson,retained:'none'},api,assert.ok);
      for(let i=0;i<=f.hit;i++)f.tick(i);
      assert.ok(f.w.ledger.mireille_flasks_filled);
      assert.ok(!f.w.flashes.some(s=>s.fx?.startsWith('world:threshold_gift_')));
      assert.ok(!f.calls.some(s=>s.includes('brim')));
      const mixed=prepare(cases.find(r=>r.gift==='both'),api,assert.ok);
      mixed.w.account.features.add('mireille_heal_life');
      mixed.p.life=1;
      for(let i=0;i<=mixed.hit;i++)mixed.tick(i);
      const trays=mixed.w.flashes.filter(s=>s.fx?.startsWith('world:threshold_'));
      assert.equal(trays.length,2);
      assert.ok(Math.abs(trays[0].pos.x-trays[1].pos.x)>80);
    }finally{restore();}
  }
  for(const row of cases){
    if(filter&&!filter.includes(row.id))continue;
    const undo=seedGlobalRandom(24601);
    try{
      const check=(cond,msg)=>assert.ok(cond,row.id+' '+msg);
      const f=prepare({...row,before},api,check);
      let prev,seen=0;
      for(let i=0;i<=f.end;i++){
        const m=f.tick(i);
        if(i===f.hit)f.verify(m);
        if(m&&!prev)seen++;
        prev=m;
      }
      check(seen===Number(!before)&&!prev,'lifetime');
      ok++;
    }catch(e){console.error('FAIL',row.id,e.message,e.stack.split('\n')[1]);failed++;}
    finally{undo();}
  }
  console.log({ok,failed});assert.ok(ok&&!failed);
}
