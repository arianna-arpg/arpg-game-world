// Matched, seeded inputs in the native game. Keep the legacy route in
// this recorder only. No review mode or fake input in the shipped UI.
const assert = require('node:assert/strict');
function roster(api) {
  const out=[];
  const specs=[
    ['breach','warbringer','meter','The broken wall exposes an empty Breach bank.'],
    ['pack','packwarden','companions','The fading paw calls for a nearby companion.'],
    ['swarm','swarmlord','minions','The formation scatters without nearby minions.'],
    ['quarry','stonewrought','cairn','The capstone slips off an unfinished cairn.'],
    ['grove','greenwarden','sprout','The young shoots fold back toward the ground.'],
  ];
  for(const [id,vocation,block,note] of specs) {
    const d=api.doctrines.find(d=>d.id===id);
    for(const lost of [false,true])out.push({id:'answer-'+id+(lost?'-grant':''),skill:d.skill,vocation,
      reason:lost?'grant':block,name:d.name+(lost?' · grant lost':' · prerequisite missing'),
      note:lost?'A stale binding outlives the grant. The banner tears on the pressed slot.':note,canvasOnly:true});
  }
  for(const pending of [false,true])for(let i=0;i<3;i++){
    const w=api.makeSimWorld('warrior',47001);
    api.setupMu(w,api);
    const c=pending?api.CLASSES[6+i]:api.deal(w.account).veiled[i];
    out.push({id:'answer-mu-'+c.id,cls:c.id,pending,canvasOnly:true,
      name:'Mu · '+c.name+(pending?' · Vault pending':' · unavailable'),
      note:pending?'The veil parts around a rising Vault key. The discovery still needs activation.':'The shroud draws shut. This vessel is outside the current hand.'});
  }
  return out;
}
function setupMu(w,api) {
  w.account.ledger.prologue_lived=1;
  w.account.unlockedClasses=new Set(api.CLASSES.slice(0,9).map(c=>c.id));
  w.account.pendingClassUnlocks=new Set(api.CLASSES.slice(6,9).map(c=>c.id));
}
exports.entry=require('./oath-review.cjs').entry+
  '\nimport { BATTLE_DOCTRINES as answerDefs } from "./data/battleDoctrines";'+
  '\nimport { VOCATIONS as answerVocations } from "./data/vocations";'+
  '\nimport { sceneBegin as answerBegin } from "./engine/scenes";'+
  '\nimport { muDeal as answerDeal } from "./engine/muDeal";'+
  '\nimport { apparitionDefId as answerId, MU_CFG as answerMu } from "./data/mu";'+
  '\nwindow.answerReview={...window.oathReview,doctrines:answerDefs,vocations:answerVocations,begin:answerBegin,deal:answerDeal,appId:answerId,mu:answerMu,setupMu:'+setupMu+',roster:'+roster.toString()+'};';
async function stage(row,prior) {
  const api=window.answerReview,r=__game.renderer,ui=__game.ui,opt=__game.settings();
  const check=(ok,msg)=>{if(!ok)throw Error(row.id+' '+msg);};
  const restore=window.familyReview.seedGlobalRandom(53614);
  const saved=[ui.getWorld,ui.getAccount,opt.floatKinds,opt.noticeChannels,r.directorCinematic,r.worldOnly,r.baseZoom,r.directorFocus];
  const mu=!!row.cls,w=api.makeSimWorld(mu?'warrior':api.vocations[row.vocation].classId,mu?47001:58149);
  const s=w.localSeat,p=s.actor,slot=3;
  let art,foe,v,focus,line;
  if(mu){
    api.setupMu(w,api);
    check(api.begin(w,'mu'),'scene');
    for(let i=0;i<20;i++)w.update(1/60);
    v=w.actors.find(a=>a.defId===api.appId(row.cls));
    check(v?.statuses.some(s=>s.id==='mu_veiled'),'vessel '+row.cls);
    line=row.pending?api.mu.pendingLine:api.mu.veiledLine;
    focus={x:v.pos.x,y:v.pos.y-14};
    p.pos={x:v.pos.x,y:v.pos.y+v.radius+api.mu.dwell.radius+8};
  }else{
    w.loadZone('crossroads');
    p.invulnerable=true;
    check(w.grantVocation(row.vocation),'vocation');
    // Greenwarden's first saplings can mature during the crest. Take
    // the node after the crest instead, so this is a genuinely early press.
    if(row.vocation==='greenwarden')for(let j=0;j<198;j++)w.update(1/60);
    w.meta.vocationPoints=30;
    check(w.allocateNode('voc_'+row.vocation+'_s1',s),'grant node');
    art=s.grantedInsts?.get(row.skill);check(art,'no grant');
    const keys=['cleave','firebolt','ground_slam',row.skill,'renew','tide_lash','shield_charge','stone_skin','sparklattice','invisibility','shamans_call','summon_cherub'];
    await api.warm(keys);
    for(let i=0;i<p.skills.length;i++){
      if(i===slot){p.skills[i]=art;continue;}
      if(keys[i]){const inst=api.makeSkillGem(api.SKILLS[keys[i]],1,'common');s.meta.knownSkills.set(keys[i],inst);p.skills[i]=inst;}
    }
    // Let the Vocation acquisition banner finish before the test press.
    if(row.vocation!=='greenwarden')for(let j=0;j<198;j++)w.update(1/60);
    focus={x:p.pos.x,y:p.pos.y-21};
    foe=w.createMonster('zombie',1,'enemy');foe.tier=p.tier;
    foe.pos={x:p.pos.x+90,y:p.pos.y+12};w.actors.push(foe);
  }
  ui.getWorld=()=>w;ui.getAccount=()=>w.account;
  opt.floatKinds=Object.fromEntries(window.popupBatch.floatKinds().map(k=>[k.id,prior]));
  opt.noticeChannels=Object.fromEntries(['world','events','war','civic'].map(k=>[k,prior]));
  r.directorCinematic=false;r.worldOnly=true;r.setBaseZoom(1.18);
  const cam=window.pairedCombat.camera(w,r,prior,480,mu?338:196,true);
  const field=i=>{
    const reset=window.familyReview.seedGlobalRandom(9321+i);
    try{return cam.render(focus,480);}finally{reset();}
  };
  for(let i=0;i<6;i++){for(let j=0;j<5;j++)w.update(1/60);field(0);}
  if(!mu) {
    if(row.reason==='grant'){
      // A cached bar during grant loss. Withdraw the granting stat without
      // rebuilding bindings, so the real stale-press guard is exercised.
      const d=api.doctrines.find(d=>d.skill===row.skill);
      p.sheet.setSource('review:expired',[{stat:d.stat,kind:'override',value:0}]);
    }
    line=w.castReqRefusal(p,art);
    check(line&&w.battleDoctrines.issue(p,art)?.kind===row.reason,'wrong refusal '+line);
  }
  const hud=document.createElement('canvas');hud.width=960;hud.height=300;
  const c=hud.getContext('2d',{willReadFrequently:true}),bar=Object.create(r);
  Object.assign(bar,{ctx:c,uiW:960,uiH:300,uiScale:1});
  const drawHud=()=>{
    c.fillStyle='#10141c';c.fillRect(0,0,960,300);
    Object.assign(bar,{hudOrbRects:[],hudMetaRects:[],hudSlotRects:[],hudClusterRects:[],statusIconRects:[]});
    bar.drawHudCluster(w,s,'center',false);
  };
  const ink=new Set(),calls=[],tiles=[],frames=[],hit=5,speak=w.text.bind(w);
  w.text=(pt,msg,...args)=>{calls.push(msg);return speak(pt,msg,...args);};
  const origin={id:row.id,slot:mu?null:slot,zone:w.zone.id,focus};
  let changed=0;
  api.live={
    rect(){return null;},
    click(){
      w.texts.length=w.notices.length=calls.length=0;
      if(mu){
        p.pos={x:v.pos.x,y:v.pos.y+v.radius+api.mu.dwell.radius-1};w.update(1/60);
        check(w.scene.prompt===line&&!w.scene.bar,'tutorial or dwell '+w.scene.prompt);
        if(!prior)check(v.vesselAnswer?.pending===row.pending,'wrong veil');
      }else{
        const mana=p.mana,life=p.life;
        check(w.isPressingFoe(foe,p.pos,p.tier)&&p.skills[slot]===art,'combat staging');
        check(!w.useSkill(p,art,foe.pos,true)&&!p.casting&&p.mana===mana&&life===p.life,'cast paid');
        if(!prior){
          check(p.skillRefusal?.skillId===row.skill&&p.skillRefusal.doctrine?.kind===row.reason,'wrong slot');
          check(ui.hotbarSkillTooltip(p,art).description.includes(line),'hover');
        }
      }
      check(JSON.stringify(calls)===JSON.stringify(prior?[line]:[]),'caption '+calls);
    },
    collect(i){
      if(mu){
        const elapsed=Math.max(0,Math.min(1,(i-hit)/12));
        p.pos.y=v.pos.y+v.radius+api.mu.dwell.radius+(i<hit?8-i*1.5:-1-45*(1-(1-elapsed)**2));
      }
      const tile=document.createElement('canvas');tile.width=480;tile.height=338;
      const g=tile.getContext('2d'),strip=field(i);
      if(prior&&i>=hit){
        const ctx=strip.getContext('2d'),ff=ctx.fillText,reader=Object.create(r);reader.ctx=ctx;
        ctx.fillText=function(str,...args){ink.add(str);return ff.call(this,str,...args);};
        ctx.save();ctx.translate(240-focus.x,(mu?169:98)-focus.y);
        try{reader.drawTexts({...w,player:p,texts:w.texts.filter(t=>t.text===line)});}
        finally{ctx.restore();ctx.fillText=ff;}
      }
      g.drawImage(strip,0,0);
      if(!mu){
        g.fillStyle='#b18a50';g.fillRect(0,196,480,2);drawHud();
        g.drawImage(hud,240,156,480,140,0,198,480,140);
      }
      if(!prior&&i>=hit&&(!mu||[12,15,21,25,49].includes(i))){
        const read=()=>mu?strip.getContext('2d').getImageData(200,140,80,84).data:c.getImageData(240,156,480,140).data;
        const a=read(),obj=mu?v:p,key=mu?'vesselAnswer':'skillRefusal',cue=obj[key];
        let b;obj[key]=undefined;
        try{if(mu)b=field(i).getContext('2d').getImageData(200,140,80,84).data;else{drawHud();b=read();}}finally{obj[key]=cue;}
        let diff=0;
        for(let j=0;j<a.length;j+=4)if(Math.abs(a[j]-b[j])+Math.abs(a[j+1]-b[j+1])+Math.abs(a[j+2]-b[j+2])>90)diff++;
        if(diff>100)changed++;
        if(i===15)check(diff>(mu?140:350),'no mark '+diff);
        if(i===49)check(diff<45,'mark stuck '+diff);
      }
      tiles.push({tile});
      const j=[4,9,15,23,49].indexOf(i);
      if(j>=0)frames.push(cam.still(['Before','Onset','Answer','Release','Settled'][j],row.note,tile));
      for(let j=0;j<3;j++)w.update(1/60);
    },
    finish(){
      check(prior?ink.has(line):changed>=(mu?4:14),'unseen refusal '+changed);
      const motion=window.pairedCombat.camera(w,r,prior,480,338).pack(tiles,[{label:row.name,seconds:hit/20}]);
      if(prior)return {original:cam.still('Original',line,tiles[15].tile),originalMotion:motion,pairing:origin};
      const events=[mu?{file:'src/engine/scenes.ts',line:1204}:{file:'src/engine/world.ts',line:37443}];
      return {id:row.id,name:row.name,note:row.note,frames,defaultFrame:2,motion,pairing:origin,
        recordedAt:events,archiveSites:events,archiveOwner:mu?'update':'useSkill',relatedCaptions:[mu?'‹line›':'‹why›']};
    },
    checkRetry(){
      if(mu){
        check(!w.scene.bar&&w.time-v.vesselAnswer.at>2,'approach latch');
        const previous=v.vesselAnswer;
        p.pos.y+=140;for(let i=0;i<5;i++)w.update(1/60);
        p.pos={x:v.pos.x,y:v.pos.y+v.radius+20};for(let i=0;i<5;i++)w.update(1/60);
        check(v.vesselAnswer!==previous&&w.time-v.vesselAnswer.at<.12,'re-entry');
      }else{
        p.skillRefusal=undefined;w.useSkill(p,art,foe.pos,false);
        check(!p.skillRefusal&&!calls.includes(line),'automated cue');
      }
    },
    stop(){
      [ui.getWorld,ui.getAccount,opt.floatKinds,opt.noticeChannels,r.directorCinematic,r.worldOnly]=saved;
      r.setBaseZoom(saved[6]);r.directorFocus=saved[7];restore();delete api.live;
    }
  };
}
exports.inspectBatches=require('./controller-capture.cjs').controllerCapture('answer',stage,(row,take,base)=>{
  assert.deepEqual(take.pairing,base.pairing,row.id+' changed input');
  take.previousCaption=base.original.cue;
});
exports.buildPlugins=mode=>!mode.endsWith('-before')?[]:[{
  name:'original-replies',enforce:'pre',
  transform(src,id){
    const files={
    "src/engine/world.ts": [
        "        if (seatPress) this.refuseSkill(caster, inst, 'locked', undefined, undefined, key, issue.missing, issue.doctrine);",
        "        if (!issue.missing) this.failNote(caster, key, issue.why); // separate doctrine laws\n        else if (seatPress) this.refuseSkill(caster, inst, 'locked', undefined, undefined, key, issue.missing);"
    ],
    "src/engine/scenes.ts": [
        "        a.vesselAnswer = { at: w.time, pending };\n        void rand(-10, 10); // keep the former float's seeded drift draw",
        "        w.text(vec(a.pos.x, a.pos.y - a.radius - 18), line, '#8a86a0', 12);"
    ]
};
    const file=Object.keys(files).find(path=>id.replaceAll('\\','/').endsWith('/'+path));
    if(id.replaceAll('\\','/').endsWith('/src/engine/battleDoctrines.ts'))return src
      .replace(/`No mature [^`]+`/,"'No mature owned growths in reach.'")
      .replace(/`No available [^`]+`/,"'No available allies in reach.'");
    if(!file)return;
    const [now,old]=files[file];
    src=src.replaceAll('\r\n','\n');
    assert.equal(src.split(now).length,2,'Original feedback drift '+file);
    return src.replace(now,()=>old);
  }
}];
