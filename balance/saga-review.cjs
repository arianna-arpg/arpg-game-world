// Paired native encounters. Only the seed, the starting positions, and the camera are staged.
const batch = require('./combat-popup-batch.cjs');
const shared = require('./riftwork-review.cjs');
exports.entry = shared.entry + `
import {touchSaga,formNemesis,sagaKey} from './meta/nemesis';
import {NEMESIS_RANKS,GRUDGE_TIERS} from './data/nemesis';
import {FACTIONS} from './data/monsters';
window.sagaReview={touchSaga,formNemesis,sagaKey,NEMESIS_RANKS,GRUDGE_TIERS,FACTIONS};`;
exports.buildPlugins = shared.buildPlugins;
const ranks = ['marked','risen','dreaded','tyrant','deathless'];
const beats = ['hunter','self','hireling','cheated','ended'];
const cases = ranks.flatMap((rank,i)=>beats.map(beat=>({id:'saga-'+rank+'-'+beat,rank:i,beat})));
for(const faction of ['undead','goblin'])for(const [index,beat] of ['known','hated','hunted'].entries()){
  cases.push({id:'saga-'+faction+'-'+beat,faction,index,beat});
}

function encounter({id,rank=0,beat,faction,index,before,reference}){
  const {makeSimWorld,seedGlobalRandom,SKILLS,makeSkillInstance}=window.familyReview;
  const {touchSaga,formNemesis,sagaKey,NEMESIS_RANKS,GRUDGE_TIERS,FACTIONS}=window.sagaReview;
  const {arenaStage,camera,originalCaption}=window.pairedCombat,r=__game.renderer,opt=__game.settings();
  const ctx=document.getElementById('game').getContext('2d'),fill=ctx.fillText;
  const saved=[r.worldOnly,r.directorCinematic,r.directorFocus,opt.floatKinds,opt.noticeChannels],reset=seedGlobalRandom(687311);
  const check=(v,msg)=>{if(!v)throw Error(id+' '+msg);};
  // Control one decision roll; subsequent combat, loot and movement consume their normal seeded stream.
  function firstRoll(value,run){const random=Math.random;let first=true;Math.random=()=>{if(!first)return random();first=false;return value;};try{return run();}finally{Math.random=random;}}
  try{
    const w=makeSimWorld('warrior',2951),p=w.player;p.level=35;p.invulnerable=true;w.meta.xpNeeded=1e7;w.clientActionHook=()=>{};
    w.devMintTileset('meadow',0,16,{seed:773311});w.update(1/60);
    const z=w.zone,at=reference?.at??arenaStage(w),remote=beat==='self'||beat==='hireling',death=beat==='cheated'||beat==='ended';
    w.actors=w.actors.filter(a=>a.team!=='enemy');
    p.pos=w.findFreeSpot(w.clampPos({x:at.x-(remote?193:58),y:at.y+18},24),p.radius);
    const observer={...p.pos},name=beat==='hireling'?'Orris':w.meta.name;
    if(beat==='hireling'){
      w.restoreHiredMerc({name,snapshot:{classId:'warrior',level:8,baseAttrs:{str:12,dex:8,int:8},allocated:[],vocations:[],knownSkills:[],bar:[],equipped:{}}});
      check(w.hiredMercs.some(m=>m.name===name),'missing hired blade');
    }
    const saga=touchSaga(w.account,name),row=NEMESIS_RANKS[rank],tier=GRUDGE_TIERS[index??0];
    const defId=rank%2?'goblin_brute':'zombie',clan=faction??(rank%2?'goblin':'undead');
    let record,mob,companion,impact,caption='',nativeLabel='',fx,seen=false,pixels=0;
    if(!faction){record=formNemesis(saga,defId,clan,'escaped',Math.random,{name:'Vesper Ash-Tooth'});record.rank=rank;}
    else{
      const monster=clan==='undead'?'zombie':'goblin_brute';
      const ally=offset=>{const a=w.createMonster(monster,12,'enemy');a.faction=clan;
        a.pos=w.findFreeSpot({x:at.x+offset,y:at.y+(offset?30:0)},a.radius);w.actors.push(a);return a;};
      mob=ally(0);companion=ally(33);saga.grudges[clan]=tier.kills;
    }
    const manifest=()=>{
      const free=w.findFreeSpot.bind(w);
      try{w.findFreeSpot=(_pos,radius)=>free(at,radius);
        firstRoll(.01,()=>w.manifestNemeses(z));}finally{w.findFreeSpot=free;}
      mob=w.actors.find(a=>a.nemesis?.id===record.id);
      check(mob&&record.encounters===2,'native manifestation missing');
    };
    if(death)manifest();
    const cut=row.mask??['notch','tusk','horn','crown','shroud'][rank];
    const key='world:'+(faction?'grudge_'+beat+'_'+(faction==='undead'?'relic':'hook'):'saga_'+cut+'_'+beat);
    const notice=!!faction||remote,birth=24,tiles=[],frames=[],ink=new Set();
    const detail={
      hunter:'The lacquered death mask draws together and fastens to the hunter. Its silhouette remains after the arrival.',
      self:'A single mantle is pinned by a hunting blade. Its point follows the remembered foe.',
      hireling:'A pair of contract coins hangs beneath the hunting blade. The hunter has come for the hired blade’s name.',
      cheated:'The burial ribbon draws the intact mask away inside a shroud. This enemy survives in the saga.',
      ended:'The mortuary mask breaks across the bridge and the two pieces settle apart. The saga records a trophy.',
      known:'An eye opens in the faction’s dyed pennant as its fighters recognize the name.',
      hated:'A red iron thorn pierces the unfurling pennant as the faction takes up its grudge.',
      hunted:'The toothed jaws of a trap close around the quarry mark under the faction’s device.'
    }[beat];
    const label={hunter:'The hunter takes shape',self:'A hunter remembers you',hireling:'A hireling is hunted',cheated:'The foe cheats death',ended:'The grudge ends',known:'Known to the faction',hated:'Hated by the faction',hunted:'Hunted by the faction'}[beat];
    opt.floatKinds=Object.fromEntries(window.popupBatch.floatKinds().map(k=>[k.id,before]));
    opt.noticeChannels=Object.fromEntries(['events','world','war','civic'].map(k=>[k,before]));
    const cam=camera(w,r,before,480,300,false);
    w.flashes=[];w.texts=[];w.notices=[];
    ctx.fillText=function(s,...args){ink.add(s);return fill.call(this,s,...args);};
    let original;
    for(let i=0;i<=174;i++){
      const undo=seedGlobalRandom(67931+i);
      try{
        if(i===birth){
          if(faction){
            w.applyGrudgeEffects(z);const fac=(FACTIONS[clan]?.name??clan).replace(/^the /,'');
            caption=tier.entryLine.replace('{faction}',fac).replace('{name}',w.meta.name);
            check([mob,companion].every(a=>a.sheet.getSourceMods('grudge')?.some(m=>m.stat==='damage'&&m.value===tier.damageMore)),'grudge bonus missing');
          }else if(death){
            impact={...mob.pos};
            const note=w.noteNemesisKill.bind(w);
            w.noteNemesisKill=v=>firstRoll(beat==='cheated'?.01:.99,()=>note(v));
            try{
              const strike=makeSkillInstance(SKILLS.cleave,1);
              for(let j=0;j<20&&!mob.dead;j++)w.resolveHit(p,strike,mob,1,0,{physical:mob.maxLife()*300},true);
            }finally{w.noteNemesisKill=note;}
            check(mob.dead&&(beat==='cheated'?saga.nemeses.includes(record)&&record.marks.includes('cheated_death'):!saga.nemeses.includes(record)&&saga.slainNemeses.includes(mob.name)),'wrong native fate');
            caption=beat==='cheated'?mob.name+' will not die so easily…':'The grudge dies with '+mob.name+'.';
          }else{
            check(!w.actors.some(a=>a.nemesis?.id===record.id),'early manifestation');
            manifest();nativeLabel=mob.name+' '+(beat==='hireling'?'hunts your hireling, ':'remembers the name ')+name+'.';
            caption=remote?nativeLabel:'…found you.';
          }
        }
        w.update(1/60);
      }finally{undo();}
      if(i===birth){
        const present=(notice?w.notices:w.texts).some(v=>v.text===caption);
        if(before)check(present,'missing original '+caption);
        else{
          fx=w.flashes.find(f=>f.fx===key);
          const snap=window.roadReview.roadSnapshot(w,1),wire=snap.flashes.find(f=>f.fx===key);
          check(fx&&wire&&!present&&!w.notices.some(n=>n.text===caption)&&!w.texts.some(n=>n.text===caption),'missing cue or surviving words');
          if(!death&&!faction){
            check(snap.actors.some(a=>a.nemesis?.mask===cut),'missing network rank');
            if(remote)check(fx.arrivalActorId===p.id&&fx.bearingActorId===mob.id,'wrong hunter or witness');
            else check(fx.arrivalActorId===mob.id,'detached mask');
          }
          if(death)check(Math.hypot(fx.pos.x-impact.x,fx.pos.y-impact.y)<1,'fate lost the corpse');
          if(faction)check(fx.arrivalActorId===mob.id&&w.newsLog.filter(n=>n.text===caption).length===1,'wrong faction or repeated alert');
          check(w.newsLog.some(n=>n.text===(nativeLabel||caption)),'history missing');
          r.worldOnly=false;ink.clear();const restore=seedGlobalRandom(319);try{r.render(w);}finally{restore();}
          check(!ink.has(caption),'retired words on HUD');seen=true;
        }
      }
      if(i%3)continue;
      const focus=remote?{x:p.pos.x-10,y:p.pos.y+9}:impact??mob?.pos??at,span=remote?148:163;
      r.worldOnly=true;r.directorCinematic=false;r.setBaseZoom(2);
      const shot=()=>{const undo=seedGlobalRandom(4217+i);try{return cam.render(focus,span);}finally{undo();}};
      ink.clear();const tile=shot();
      if(!before&&([42,72,99,120].includes(i)||beat==='hunter'&&i===174)){
        const flashes=w.flashes,tag=mob.nemesis;
        let control;try{w.flashes=flashes.filter(f=>f.fx!==key);if(beat==='hunter')mob.nemesis=undefined;control=shot();}
        finally{w.flashes=flashes;mob.nemesis=tag;}
        const rgba=c=>c.getContext('2d').getImageData(0,0,480,300).data,a=rgba(tile),b=rgba(control);let changed=0;
        for(let j=0;j<a.length;j+=4)if(Math.max(Math.abs(a[j]-b[j]),Math.abs(a[j+1]-b[j+1]),Math.abs(a[j+2]-b[j+2]))>22)changed++;
        if(i===174)check(changed>100,'mask no longer visible');else pixels=Math.max(pixels,changed);
      }
      if(before&&caption&&(notice?w.notices:w.texts).some(n=>n.text===caption)){
        originalCaption(r,opt,w,tile,focus,span,notice,caption,ink);
        if(!original&&ink.has(caption))original=cam.still('Original announcement',caption,tile);
      }
      if(!before&&caption)check(!ink.has(caption),'retired camera caption');
      tiles.push({tile});if([0,39,72,108,174].includes(i))frames.push(cam.still(({0:'Before',39:'First movement',72:'The sign',108:'Settling',174:'Aftermath'})[i],detail,tile));
    }
    check(before?original:seen&&pixels>=100&&!w.flashes.some(f=>f.fx===key),'no visible transition '+pixels);
    if (!before && death) {
      w.manifestNemeses(z);
      check(!w.actors.some(a=>!a.dead&&a.nemesis?.id===record.id),'hunter reappeared in the same run');
      const later=makeSimWorld('warrior',2952);
      later.devMintTileset('meadow',0,16,{seed:773311});
      later.meta.name=name;
      later.account.sagas=JSON.parse(JSON.stringify(w.account.sagas));
      firstRoll(.01,()=>later.manifestNemeses(later.zone));
      const returned=later.actors.find(a=>a.nemesis?.id===record.id);
      check(beat==='cheated'?returned?.nemesis.mask===cut:!returned,'visual fate disagrees with the next run');
    }
    const pairing={at,observer,rank,beat,faction:faction??null,birth},motion=cam.pack(tiles,[{label,seconds:birth/60}]);
    if(before)return {id,paired:true,pairing,motion,original};
    const line=faction?30436:beat==='hunter'?30415:remote?30414:beat==='cheated'?30281:30286,sites=[{file:'src/engine/world.ts',line}];
    return {id,paired:true,pairing,motion,frames,defaultFrame:2,name:(faction?(FACTIONS[clan]?.name??clan):row.title)+' · '+label,note:detail,previousCaption:caption,recordedAt:sites,archiveSites:sites,archiveOwner:id};
  }finally{ctx.fillText=fill;[r.worldOnly,r.directorCinematic,r.directorFocus,opt.floatKinds,opt.noticeChannels]=saved;reset();}
}
exports.inspectBatches=(win,base,refresh)=>{
  const filter=process.env.POPUP_REVIEW_CASE?.split(','),selected=cases.filter(c=>!filter||filter.includes(c.id));
  const before=process.argv.includes('--saga-before');
  if(!selected.length)throw Error('No matching saga encounter');
  if(!before){const fs=require('node:fs'),path=require('node:path');
    for(const c of selected)c.reference=JSON.parse(fs.readFileSync(path.join(base,'combat-popup-review',c.id+'.original.json'),'utf8')).pairing;}
  return batch.captureEncounters(win,base,refresh,before,selected,encounter);
};
