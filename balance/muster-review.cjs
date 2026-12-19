// Seed matched native enrollment, garrison and captain interactions.
const batch=require('./combat-popup-batch.cjs');
const cases=[
  {"key":"cinderkin","name":"Stoke the Cinderkin","note":"A handful of coals flares into five tongues of fire at the new body.","source":"gather_cinderkin","id":"muster-cinderkin","seed":14711,"line":34503},
  {"key":"palewisp","name":"Gather the Palewisps","note":"Threads of frost carry twin lights into a single star.","source":"beckon_palewisps","id":"muster-palewisp","seed":14712,"line":34503},
  {"key":"gnatling","name":"Raise the Gnatveil","note":"A ring of darting wings folds into the gathered veil.","source":"raise_gnatveil","id":"muster-gnatling","seed":14713,"line":34503},
  {"key":"marrowgrub","name":"Loose the Marrowgrubs","note":"Ivory segments curl up through the ground in pairs.","source":"loose_marrowgrubs","id":"muster-marrowgrub","seed":14714,"line":34503},
  {"key":"vermin_tide","name":"Bottled Swarm","note":"Two long-tailed rats scurry into the new pack.","source":"bottled_swarm","id":"muster-vermin-tide","seed":14715,"line":34503},
  {"key":"husk_swarmer","name":"Brood Eclipse","note":"Amber wing cases lift, then clasp over the new swarmer.","source":"brood_eclipse","id":"muster-husk-swarmer","seed":14716,"line":34503},
  {"key":"abyssal_broodling","name":"Abyssal Brood","note":"Three pairs of luminous tendrils curl in from the abyss.","source":"abyssal_brood","id":"muster-abyssal-broodling","seed":14717,"line":34503},
  {"key":"phantasm","name":"Oath of the Pale Watch","note":"Two empty helms rise from streaming mist as the watch replenishes itself.","source":"pale_watch","id":"muster-phantasm","seed":14718,"line":34907},
  {"key":"cinderkin","name":"Gleaned Cinderkin","note":"A Palewisp find yields a Cinderkin. The flame belongs to the recruit.","source":"beckon_palewisps","morph":"cinders","id":"muster-gleaned-cinderkin","seed":14719,"line":34503},
  {"key":"palewisp","name":"Gleaned Palewisp","note":"A Marrowgrub find yields a Palewisp. Frost lights trace the change.","source":"loose_marrowgrubs","morph":"wisps","id":"muster-gleaned-palewisp","seed":14720,"line":34503},
  {"key":"gnatling","name":"Gleaned Gnatling","note":"A Cinderkin find yields a Gnatling. The new wings keep their own form.","source":"gather_cinderkin","morph":"gnats","id":"muster-gleaned-gnatling","seed":14721,"line":34503},
  {"key":"duty","name":"The captain / Unfinished business","note":"The captain seals an unfinished order until the objective is settled.","id":"muster-duty","seed":14722,"line":29823},
  {"key":"company","name":"The captain / Hostiles near","note":"Blades cross above the captain when an enemy is too close.","id":"muster-company","seed":14723,"line":29823},
  {"key":"cooling","name":"The captain / Recent combat","note":"A blood-red hourglass turns while the fighting cools.","id":"muster-cooling","seed":14724,"line":29823},
  {"key":"tower","name":"Watchtower / Gnoll Longshot","note":"The parapet locks around a raised pennant as the archer takes the perch.","source":"gnoll_longshot","id":"muster-gnoll-longshot","seed":14725,"line":62389},
  {"key":"tower","name":"Watchtower / Demonkin Darter","note":"The Darter plants its colors only when the tower grants its defenses.","source":"demonkin_darter","id":"muster-demonkin-darter","seed":14726,"line":62389}
];
function prepare(row,api,check){
  const {key,seed,source,morph}=row;
  const {makeSimWorld,FIXTURE_IDS,mod,makeSkillInstance,SKILLS}=api;
  const w=makeSimWorld('warrior',seed),p=w.player;
  const tower=key==='tower',captain=!source;
  let at={x:p.pos.x+53,y:p.pos.y},caption='+1',fx='world:recruit_'+key;
  let fire,ready;
  if(tower){
    const z={...w.zone,id:'watch_test',size:{w:1200,h:1200},fixtures:[{structure:'watchtower',x:500,y:500}]};
    w.zoneMap[z.id]=z;w.loadZone(z.id);
    const slot=w.structures.flatMap(s=>s.slots).find(s=>s.kind==='tower');
    check(slot,'watchtower slot');
    at={...slot.pos};
    p.pos={x:at.x-139,y:at.y+54};
    w.actors=w.actors.filter(a=>a===p||a.passive);
    slot.occupants.length=0;
    const archer=w.createMonster(source,5,'enemy');
    archer.pos={x:at.x+111,y:at.y+25};archer.passive=true;w.actors.push(archer);
    fire=()=>{check(w.claimGarrisonSlot(archer,300,['tower']),'claim tower');archer.passive=false;};
    ready=()=>archer.anchored&&archer.garrison?.slotId===slot.id&&slot.occupants.includes(archer.id);
    caption='takes the tower!';fx='world:towerOccupant';
  }else if(captain){
    at.x+=23;
    const c=w.createMonster(FIXTURE_IDS.merc_captain,1,'enemy');c.pos={...at};w.actors.push(c);
    w.doodads.push({pos:{x:at.x+40,y:at.y-18},radius:9,kind:'merc_banner',rot:0});
    if(key==='company'||key==='duty'){
      const foe=w.createMonster('zombie',1,'enemy');foe.pos={x:at.x-172,y:at.y+7};w.actors.push(foe);
    }
    caption={duty:'Settle this ground’s business first.',company:'Not with company like that about.',cooling:'Let the blood cool a moment.'}[key];
    fire=()=>{
      w.mercOutpost={captain:c,offers:[]};w.objectiveDone=key!=='duty';
      if(key==='duty')w.zone={...w.zone,objective:{kind:'clear',all:true}};
      if(key==='cooling')w.lastCombatAt=w.time;
      check(w.mercParley().why===caption,'parley '+JSON.stringify(w.mercParley()));
    };
    ready=()=>w.mercHintAt>=0;
    fx='world:captain_'+key;
  }else{
    const equipment=source==='pale_watch'||source==='abyssal_brood';
    if(equipment)p.sheet.setSource('testGear',[mod('wornThrong_'+source,'flat',1)]);
    if(morph)p.sheet.setSource('testGleaner',[mod('throngMorph_'+morph,'flat',1)]);
    const inst=equipment?w.wornThrongAnchorsOf(p)[0].inst:makeSkillInstance(SKILLS[source],1);
    if(!equipment)p.skills[p.skills.length-1]=inst;
    const foe=w.createMonster('zombie',1,'enemy');foe.pos={x:p.pos.x+195,y:p.pos.y+40};w.actors.push(foe);
    at.x=p.pos.x+78;
    if(key==='phantasm'){
      fire=()=>{inst.state??={};inst.state.throngTrickleAt=w.time;};
    }else{
      const husk=w.mintThrongFind(p,inst,at,{tier:p.tier},()=>.01);
      check(husk?.defId===key&&husk.throngWild===inst.def.throng.monsterId,'find '+husk?.defId);
      fire=()=>{p.pos.x=at.x-36;};
    }
    ready=()=>w.throngRosterCount(p,inst)>0;
  }
  p.invulnerable=true;w.classClaimNextAt=1e7;
  w.notices=[];w.texts=[];w.flashes=[];
  const approach=i=>{
    if(!tower&&!captain&&key!=='phantasm'&&i>=18&&i<36)
      p.pos.x=at.x-78+42*(i-18)/18;
    if(i===36){w.throngScan=0;fire();}
  };
  return {w,p,approach,ready,caption,fx,focus:{x:at.x-(tower?16:captain?48:key==='phantasm'?78:36),y:at.y-(tower?6:captain?17:0)},span:tower?370:captain?294:244};
}
exports.entry=require('./ascent-review.cjs').entry+`
import {FIXTURE_IDS as musterFixtures} from './data/monsters';
import {mod as musterMod} from './engine/stats';
window.musterCourse={FIXTURE_IDS:musterFixtures,mod:musterMod,prepare:${prepare.toString()}};`;

// Replay the old calls in the baseline build only. Fail closed on source drift.
exports.buildPlugins=mode=>mode.endsWith('-before')?[{
  name:'original-enrollment-captions',enforce:'pre',
  transform(src,id){
    if(!id.split('?')[0].replaceAll('\\','/').endsWith('/src/engine/world.ts'))return;
    const changes=[
      ["    this.showRecruit(bodyKind,at,radius,keeper);","    this.text(vec(at.x, at.y - 14), '+1', THRONG_CFG.joinColor, 11);\n    this.flashes.push({\n      fx: worldMoment('throngRecruits'),\n      pos: vec(at.x, at.y), radius: radius + 8,\n      color: THRONG_CFG.joinColor, life: 0.35, maxLife: 0.35,\n    });"],
      ["                this.showRecruit(b.defId,b.pos,b.radius,keeper);","                this.text(vec(b.pos.x, b.pos.y - 14), '+1', THRONG_CFG.joinColor, 11);"],
      ["    void rand(-10,10); // Retired caption jitter.\n    this.stagedMoment('towerOccupant',a.pos,25,'#e6c28d',1.48,-Math.PI/2,a.tier,a.id,'tower:'+a.id);","    this.text(vec(a.pos.x, a.pos.y - 22), 'takes the tower!', '#d0a0ff', 12);"],
      ["        if(parley.sign){\n          const sign=PARLEY_SIGNS[parley.sign],captain=post.captain;\n          const span=parley.sign==='cooling'?Math.min(sign.seconds,cfg.calmSec-(this.time-this.lastCombatAt)):sign.seconds;\n          if(span>0)this.stagedMoment(`captain_${parley.sign}`,captain.pos,27,sign.ink,span,\n            -Math.PI/2,captain.tier,captain.id,'captain:'+parley.sign);\n        }","        this.text(vec(post.captain.pos.x, post.captain.pos.y - 34), parley.why, '#c8b048', 12);"]
    ];
    src=src.replaceAll('\r\n','\n');
    for(const [current,prior] of changes){
      if(src.split(current).length!==2)throw Error('Enrollment source changed: '+current);
      src=src.replace(current,prior);
    }
    return src.replace('if(due){this.mercHintAt=this.time;void rand(-10,10);}', 'if(due)this.mercHintAt=this.time;').replace('if(changed||due){','if(due){');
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
    const {w,p,approach,ready,caption,fx,focus,span}=window.musterCourse.prepare(row,{...window.familyReview,...window.musterCourse},check);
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
    const draw=i=>{const restore=seedGlobalRandom(6308+i);try{return cam.render(focus,span);}finally{restore();}};
    for(let i=0;i<7;i++)draw(i);
    let seen=0,original,birth=-1,contact;
    const end=153;
    for(let i=0;i<=end;i++){
      const reset=seedGlobalRandom(7500+i);
      try{approach(i);w.update(1/60);}finally{reset();}
      const art=w.flashes.filter(f=>f.fx===fx);
      if(before||i<36)check(!art.length,'unexpected art');
      if(i===36){
        check(ready(),'mechanic did not fire');
        if(!row.source)check(w.mercParley().sign===row.key,'stale gate');
        birth=i;contact={...p.pos};
        check(issued.includes(caption)===before,'wrong caption '+issued.join(' '));
        if(!before) {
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
          try{w.flashes=all.filter(f=>f.fx!==fx);control=draw(i);}finally{w.flashes=all;}
          const bytes=c=>c.getContext('2d').getImageData(0,0,480,300).data,a=bytes(tile),b=bytes(control);let n=0;
          for(let j=0;j<a.length;j+=4)if(Math.max(Math.abs(a[j]-b[j]),Math.abs(a[j+1]-b[j+1]),Math.abs(a[j+2]-b[j+2]))>20)n++;
          if(n>68)seen++;
        }
      }
      const title=({0:'Approach',48:'Contact',60:'Formation',78:'Release',153:'Aftermath'})[i];
      if(title)frames.push(cam.still(title,note,tile));tiles.push({tile});
    }
    check(birth===36&&(before?original:seen>=4&&!w.flashes.some(f=>f.fx===fx)),'timing or visibility '+JSON.stringify({birth,seen}));
    const pairing={seed,focus,contact,zone:w.zone.id,birth,span,ready:ready(),end:{...p.pos}};
    const motion=cam.pack(tiles,[{label:name,seconds:birth/60}]);
    if(before)return{id,paired:true,pairing,motion,original};
    const sites=[{file:'src/engine/world.ts',line}];
    return{id,paired:true,pairing,motion,name,note,previousCaption:caption,defaultFrame:2,frames,archiveSites:sites,recordedAt:sites,archiveOwner:id};
  }finally{Object.assign(ground,{asyncUpload,bakeBudgetMs});ctx.fillText=fill;[r.directorFocus,r.directorCinematic,r.worldOnly,s.noticeChannels,s.floatKinds]=saved;undo();}
}
exports.inspectBatches=(win,dir,refresh)=>{
  const ids=process.env.POPUP_REVIEW_CASE?.split(',');
  return batch.captureEncounters(win,dir,refresh,process.argv.includes('--muster-before'),
    cases.filter(c=>!ids||ids.includes(c.id)),encounter);
};

if(require.main===module){
  const assert=require('node:assert/strict');
  const {makeSimWorld}=require('../src/sim/arena');
  const {seedGlobalRandom}=require('../src/sim/rng');
  const {SKILLS}=require('../src/data/skills');
  const {makeSkillInstance}=require('../src/engine/skills');
  const {mod}=require('../src/engine/stats');
  const {FIXTURE_IDS}=require('../src/data/monsters');
  const {WORN_THRONGS}=require('../src/engine/throng');
  const {THRONG_SUBSTITUTIONS}=require('../src/engine/fieldgrants');
  const {RECRUIT_LOOKS,recruitKind}=require('../src/data/musterArt');
  const undo=seedGlobalRandom(14711);
  try{
    makeSimWorld('warrior',14711);
    const native=new Set([...Object.values(SKILLS).flatMap(s=>s.throng?[s.throng.monsterId]:[]),
      ...Object.values(WORN_THRONGS).map(v=>v.monsterId),...Object.values(THRONG_SUBSTITUTIONS).map(v=>v.monsterId)]);
    assert.deepEqual(native,new Set(Object.keys(RECRUIT_LOOKS).filter(k=>k!=='companion')));
    assert.deepEqual(native,new Set(cases.filter(c=>c.line===34503||c.line===34907).map(c=>c.key)));
    assert.equal(recruitKind('third-party'),'companion');
    const api={makeSimWorld,FIXTURE_IDS,mod,makeSkillInstance,SKILLS};
    for(const row of cases){
      const {w,approach,ready,fx,caption}=prepare(row,api,assert.ok);
      for(let i=0;i<=36;i++){approach(i);w.update(1/60);}
      assert.ok(ready(),row.id);
      assert.equal(w.flashes.filter(f=>f.fx===fx).length,1,row.id);
      assert.ok(!w.texts.some(f=>f.text===caption),row.id);
      if(row.key==='duty'){
        w.objectiveDone=true;w.update(1/60);
        assert.ok(w.flashes.some(f=>f.fx==='world:captain_company'));
        assert.ok(w.flashes.find(f=>f.fx===fx).life<=.14);
        w.actors.find(a=>a.defId==='zombie').dead=true;
        w.lastCombatAt=w.time;w.update(1/60);
        assert.ok(w.flashes.some(f=>f.fx==='world:captain_cooling'));
      }
    }
    const baseline=exports.buildPlugins('--muster-before')[0].transform(
      require('node:fs').readFileSync('src/engine/world.ts','utf8'),'/src/engine/world.ts');
    assert.ok(baseline.includes('takes the tower!')&&baseline.includes("at.y - 14), '+1'"));
    console.log('PASS',native.size,'native recruit bodies, substitutions, both towers, all captain gates and rapid gate changes.');
  }finally{undo();}
}
