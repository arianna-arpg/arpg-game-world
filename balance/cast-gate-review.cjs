// Record real casts on the field with a learned Art still bound after a
// change of attributes. Use the renderer's hotbar and slot layout.
const assert=require('node:assert/strict');
const words=process.argv.some(arg=>arg.startsWith('--cast-words-'));
function roster(api){
  const cases=[
    ['ground_slam','strength'],['shield_charge','fortitude'],['iai_strike','prowess'],
    ['mirage_knife','dexterity'],['invisibility','finesse'],['summon_cherub','charisma'],
    ['sparklattice','intelligence'],['shamans_call','wisdom'],['renew','willpower'],['stone_skin','vitality'],
    ['tide_lash','strength','dexterity'],['halo_of_light','intelligence','willpower'],
    ['invoke_lampad','willpower','charisma'],['thousand_cuts','dexterity','prowess'],
  ];
  return cases.map(([skill,...keys])=>{
    const label=keys.map(k=>api.attributes[k].label).join(' and ');
    return {id:(api.words?'requirement-':'held-cast-')+keys.join('-'),canvasOnly:true,skill,keys,
      name:(api.words?'Requirements · ':'')+api.SKILLS[skill].name+' · '+label,
      note:api.words?'The same blocked press with Art Requirements off and on. Hovering the Art gives the full requirement in either mode.':'A change in '+label+' blocks this learned Art. The pressed slot recalls the missing attributes. No resource is spent.'};
  });
}
exports.entry=require('./oath-review.cjs').entry+
  '\nimport {ATTRIBUTES as gateAttrs} from "./engine/stats";'+
  '\nwindow.castGateReview=window["cast-gateReview"]=window["cast-wordsReview"]={...window.oathReview,words:'+words+',attributes:gateAttrs,roster:'+roster.toString()+'};';
async function stage(row,prior){
  const api=window.castGateReview,r=__game.renderer,ui=__game.ui,opt=__game.settings();
  const check=(ok,msg)=>{if(!ok)throw Error(row.id+' '+msg);};
  const restore=window.familyReview.seedGlobalRandom(53614);
  const saved=[ui.getWorld,ui.getAccount,opt.floatKinds,opt.noticeChannels,r.directorCinematic,r.worldOnly,r.baseZoom];
  const w=api.makeSimWorld('warrior',51832),s=w.localSeat,m=s.meta,p=s.actor;
  w.loadZone('crossroads');
  p.invulnerable=true;
  const slot=3,art=api.makeSkillGem(api.SKILLS[row.skill],1,'common');
  const others=['cleave','firebolt','ground_slam','renew','tide_lash','shield_charge','stone_skin','sparklattice','invisibility','shamans_call','summon_cherub','iai_strike'].filter(k=>k!==row.skill);
  const keys=p.skills.map((_,i)=>i===slot?row.skill:others[i]);
  await api.warm(keys.filter(Boolean));
  p.skills.fill(null);
  for(const [i,k] of keys.entries())if(k){
    const a=i===slot?art:api.makeSkillGem(api.SKILLS[k],1,'common');
    m.knownSkills.set(k,a);p.skills[i]=a;
  }
  const build=below=>{
    for(const k of Object.keys(api.attributes))m.baseAttrs[k]=below&&row.keys.includes(k)?0:40;
    w.recalcSeat(s);
  };
  build(false);check(!w.castReqRefusal(p,art),'initial build');
  build(true);
  const legacy=prior&&!api.words, showWords=api.words&&!prior;
  const expected='Requires '+Object.entries(art.def.requirements).filter(([k])=>row.keys.includes(k))
    .map(([k,n])=>n+' '+api.attributes[k].label).join(' and ')+'.';
  const line=w.castReqRefusal(p,art);
  check(line&&row.keys.every(k=>line.includes(api.attributes[k].short)),'wrong attribute '+line);
  ui.getWorld=()=>w;ui.getAccount=()=>w.account;
  opt.floatKinds=Object.fromEntries(window.popupBatch.floatKinds().map(k=>[k.id,legacy]));
  opt.floatKinds.artRequirements=showWords;
  opt.noticeChannels=Object.fromEntries(['world','events','war','civic'].map(k=>[k,legacy]));
  r.directorCinematic=false;r.worldOnly=true;r.setBaseZoom(1.18);
  const cam=window.pairedCombat.camera(w,r,prior,480,196,true);
  const focus={x:p.pos.x,y:p.pos.y-21};
  const foe=w.createMonster('zombie',1,'enemy');foe.tier=p.tier;
  foe.pos={x:p.pos.x+90,y:p.pos.y+12};w.actors.push(foe);
  const field=i=>{
    const reset=window.familyReview.seedGlobalRandom(9321+i);
    try{return cam.render(focus,480);}finally{reset();}
  };
  for(let i=0;i<6;i++){for(let j=0;j<5;j++)w.update(1/60);field(0);}
  const hud=document.createElement('canvas');hud.width=960;hud.height=300;
  const c=hud.getContext('2d',{willReadFrequently:true}),bar=Object.create(r);
  Object.assign(bar,{ctx:c,uiW:960,uiH:300,uiScale:1});
  const written=[],paint=c.fillText.bind(c);
  c.fillText=(text,...args)=>{if(text.startsWith?.('Requires '))written.push(text);paint(text,...args);};
  const drawHud=()=>{
    written.length=0;
    c.fillStyle='#10141c';c.fillRect(0,0,960,300);
    Object.assign(bar,{hudOrbRects:[],hudMetaRects:[],hudSlotRects:[],hudClusterRects:[],statusIconRects:[]});
    bar.drawHudCluster(w,s,'center',false);
  };
  const ink=new Set(),calls=[],tiles=[],frames=[],hit=5;
  const speak=w.text.bind(w);
  w.text=(pt,msg,...args)=>{calls.push(msg);return speak(pt,msg,...args);};
  const origin={line,skill:row.skill,slot,zone:w.zone.id};
  let changed=0;
  api.live={
    rect(){return null;},
    click(){
      w.texts.length=w.notices.length=calls.length=0;
      const mana=p.mana,life=p.life;
      check(w.isPressingFoe(foe,p.pos,p.tier)&&p.skills[slot]===art,'combat staging');
      check(!w.useSkill(p,p.skills[slot],foe.pos,true)&&!p.casting&&p.mana===mana&&life===p.life,'cast paid');
      check(JSON.stringify(calls)===JSON.stringify(legacy?[line]:[]),'caption '+calls);
      if(!legacy){
        const cue=p.skillRefusal;
        check(cue?.skillId===row.skill&&cue.missing?.length===row.keys.length&&row.keys.every(k=>cue.missing.includes(k)),'wrong slot or stats');
        check(ui.hotbarSkillTooltip(p,art).description.includes(expected),'no hover detail');
        if(api.words){
          w.vendorStock[0]={kind:'skill',inst:art};
          check(ui.vendorGemTooltip('brandt:0')?.description.includes(expected),'no vendor detail');
        }
      }
    },
    collect(i){
      const tile=document.createElement('canvas');tile.width=480;tile.height=338;
      const g=tile.getContext('2d'),strip=field(i);
      if(legacy&&i>=hit){
        const ctx=strip.getContext('2d'),ff=ctx.fillText,reader=Object.create(r);reader.ctx=ctx;
        ctx.fillText=function(str,...args){ink.add(str);return ff.call(this,str,...args);};
        ctx.save();ctx.translate(240-focus.x,98-focus.y);
        try{reader.drawTexts({...w,player:p,texts:w.texts.filter(t=>t.text===line)});}
        finally{ctx.restore();ctx.fillText=ff;}
      }
      g.drawImage(strip,0,0);g.fillStyle='#b18a50';g.fillRect(0,196,480,2);
      drawHud();
      if(!showWords||i<hit||i===49)check(written.length===0,'unexpected caption '+written);
      if(showWords&&i===15)check(written.length===1&&written[0]===expected,'wrong HUD words '+written);
      g.drawImage(hud,240,156,480,140,0,198,480,140);
      if(!legacy&&i>=hit){
        const cue=p.skillRefusal;
        const read=()=>c.getImageData(240,156,480,140).data;
        const a=read();p.skillRefusal=undefined;
        try{drawHud();}finally{p.skillRefusal=cue;}
        const b=read();
        let diff=0;
        for(let j=0;j<a.length;j+=4)if(Math.abs(a[j]-b[j])+Math.abs(a[j+1]-b[j+1])+Math.abs(a[j+2]-b[j+2])>90)diff++;
        if(diff>100)changed++;
        if(i===15)check(diff>350,'no hotbar mark '+diff);
        if(i===49)check(diff<45,'mark stuck '+diff);
      }
      tiles.push({tile});
      const j=[4,7,15,23,49].indexOf(i);
      if(j>=0)frames.push(cam.still(['Before','Recoil','Shortfall','Release','Settled'][j],row.note,tile));
      for(let j=0;j<3;j++)w.update(1/60);
    },
    finish(){
      check(legacy?ink.has(line):changed>14,'unseen refusal '+changed);
      const motion=window.pairedCombat.camera(w,r,prior,480,338).pack(tiles,[{label:row.name,seconds:hit/20}]);
      if(prior)return {original:cam.still('Original',legacy?line:'Art Requirements off',tiles[15].tile),originalMotion:motion,pairing:origin};
      if(api.words)return {id:row.id,name:row.name,note:row.note,previousCaption:'Art Requirements off',frames,defaultFrame:2,
        motion,pairing:origin,recordedAt:[],archiveSites:[],relatedCaptions:[]};
      const events=[{file:'src/engine/world.ts',line:37443}];
      return {id:row.id,name:row.name,note:row.note,previousCaption:line,frames,defaultFrame:2,motion,pairing:origin,
        recordedAt:events,archiveSites:events,archiveOwner:'useSkill',relatedCaptions:['‹why›']};
    },
    checkRetry(){
      if(api.words){
        // Narrow couch seats, both sides, reduced motion. Read what the
        // actual HUD paints and make sure no word reaches the other seat.
        const orig=c.fillText;
        bar.uiW=480;bar.uiH=300;bar.quietHud={matches:true};
        p.skillRefusal.at=w.time-.35;
        for(const anchor of ['left','right']){
          const left=anchor==='left'?0:240,parts=[];
          c.fillText=(text,x,y,maxWidth)=>{
            if(c.fillStyle==='#ffead4'){
              const half=Math.min(c.measureText(text).width,maxWidth)/2;
              check(x-half>=left&&x+half<=left+240&&y>0&&y<208,'text escaped '+anchor);
              parts.push(text);
            }
            return orig(text,x,y,maxWidth);
          };
          bar.drawHudCluster(w,s,anchor,true);
          check(parts.join(' ')===expected,'split seat '+anchor+' '+parts);
        }
        c.fillText=orig;
      }
      build(false);
      if(api.words)check(!ui.vendorGemTooltip('brandt:0')?.description.includes(expected),'stale vendor detail');
      check(!w.castReqRefusal(p,art)&&!ui.hotbarSkillTooltip(p,art).description.includes(expected),'stale card');
    },
    stop(){
      [ui.getWorld,ui.getAccount,opt.floatKinds,opt.noticeChannels,r.directorCinematic,r.worldOnly]=saved;
      r.setBaseZoom(saved[6]);restore();delete api.live;
    }
  };
}
exports.inspectBatches=require('./controller-capture.cjs').controllerCapture(words?'cast-words':'cast-gate',stage,(row,take,base)=>{
  assert.deepEqual(take.pairing,base.pairing,row.id+' different press');
});
exports.buildPlugins=mode=>words||!mode.endsWith('-before')?[]:[{
  name:'cast-requirements-before',enforce:'pre',
  transform(src,id){
    if(!id.replaceAll('\\','/').endsWith('/src/engine/world.ts'))return;
    const [now,old]=["      const issue = this.castRequirementIssue(caster, inst);\n      if (issue) {\n        const key = inst.def.id + ':req';\n        if (seatPress) this.refuseSkill(caster, inst, 'locked', undefined, undefined, key, issue.missing, issue.doctrine);\n        else if (this.takeFailNote(caster, key)) void rand(-10, 10); // no recoil for automation\n        return false;\n      }","      const why = this.castReqRefusal(caster, inst);\n      if (why) { this.failNote(caster, inst.def.id + ':req', why); return false; }"];
    src=src.replaceAll('\r\n','\n');
    assert.equal(src.split(now).length,2,'Cast gate drift');
    return src.replace(now,()=>old);
  }
}];
