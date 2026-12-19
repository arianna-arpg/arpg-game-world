// Native Fracture chambers, encounter AI, and original/revised game rendering.
const batch = require('./combat-popup-batch.cjs');
const family = require('./family-art-review.cjs');
// The original six captions were recorded from this revision. Keep the comparison replayable after landing.
const originalRevision = '9cb3544183ddc0dfb97fc888fc02eccc41faa19f';
exports.buildPlugins = mode => mode.endsWith('-before') ? family.buildPlugins('--family-arts-before',originalRevision) : [];
exports.entry = batch.entry + `
import { FRACTURES as popupFractures } from './packages/defs/fractures';
import { VIS_CFG as popupVisCfg } from './render/vis/visConfig';
window.phaseReviewDrops = popupVisCfg.drops;
window.fractureReviewVariants = popupFractures.world.overlay({seed:819,gate:()=>true}).cfg.variants;`;

const cases = [
  ['abyssal_seer','It lunges from the dark!','seerSlipstream','The iris narrows into a forward slit and two pale streamers trail from the shell.'],
  ['abyssal_vanguard','The Vanguard recoils to range!','vanguardVanes','The shell opens sideways into fluted fans, exposing their pale joints.'],
  ['abyssal_horror','The Horror surges!','horrorGape','Two toothed jawbones swing out beyond the lips of the maw.'],
  ['abyssal_tyrant','It lunges from the void!','tyrantShears','A pair of hooked violet shear blades points forward from the Tyrant’s shoulders.'],
  ['leyline_sovereign','It surges close to discharge!','sovereignFork','Two crystal electrodes extend ahead of the crown. A short, branching arc joins their tips.'],
  ['hellion_tyrant','It charges through the flames!','hellionExhaust','Two gold and vermilion jets stream behind the demon from its shoulder vents.'],
].map(([monster,caption,part,cue])=>({id:monster.replaceAll('_','-')+'-stance',monster,caption,part,cue}));

const phaseCases = [
  {
    id: 'abyssal-tyrant-66', monster: 'abyssal_tyrant', phase: 0, part: 'riftMantle',
    title: 'Riven mantle', caption: 'The Tyrant rends the veil!',
    cue: 'Overlapping violet plates close around a bright seam in the Tyrant’s back.',
    note: 'The plates mark stronger attacks and reduced incoming damage.',
  },
  {
    id: 'abyssal-tyrant-40', monster: 'abyssal_tyrant', phase: 1, part: 'rimeSails',
    title: 'Rime sails', caption: 'The Abyss recoils, and answers in frost!',
    cue: 'Two broad, translucent ice sails fan out sideways.',
    note: 'The Tyrant moves faster and takes up a strafing stance.',
  },
  {
    id: 'abyssal-tyrant-18', monster: 'abyssal_tyrant', phase: 2, part: 'sternumMaw',
    title: 'Open maw', caption: 'The Maw yawns wide: it ALL ENDS!',
    cue: 'A dark, red-lined mouth yawns down the Tyrant’s torso, with teeth on both sides.',
    note: 'The Tyrant returns to close combat with more damage and speed.',
  },
  {
    id: 'leyline-sovereign-66', monster: 'leyline_sovereign', phase: 0, part: 'leyHeart',
    title: 'Ley heart', caption: 'The Sovereign draws on the ley!',
    cue: 'Three gold conductor nodes feed a luminous amber crystal at the center of the crown.',
    note: 'The awakened core marks increased movement and damage.',
  },
  {
    id: 'leyline-sovereign-40', monster: 'leyline_sovereign', phase: 1, part: 'prismSight',
    title: 'Prism sight', caption: 'The Leyline surges: it floods the vault with power!',
    cue: 'Three aligned lenses form a long crystal sight along the crown.',
    note: 'The Sovereign adopts its long-range artillery stance.',
  },
  {
    id: 'leyline-sovereign-18', monster: 'leyline_sovereign', phase: 2, part: 'unwovenLattice',
    title: 'Unwoven lattice', caption: 'The weave unravels, and it lashes out!',
    cue: 'The crown’s braid separates into wavering, loose-ended threads.',
    note: 'The Sovereign closes distance in a faster swarm stance.',
  },
  {
    id: 'hellion-tyrant-66', monster: 'hellion_tyrant', phase: 0, part: 'riftCrust',
    title: 'Rift crust', caption: 'The Hellion erupts from the rift!',
    cue: 'Black basalt scutes spread across the back, split by branching orange fissures.',
    note: 'The Hellion gains speed and damage.',
  },
  {
    id: 'hellion-tyrant-40', monster: 'hellion_tyrant', phase: 1, part: 'brimstoneMortars',
    title: 'Brimstone mortars', caption: 'Brimstone Rain',
    cue: 'Two soot-dark mortar throats open on the shoulders, each with a glowing sulfur core.',
    note: 'The Hellion adopts its artillery stance. Individual meteor casts keep their own ground warnings.',
  },
  {
    id: 'hellion-tyrant-18', monster: 'hellion_tyrant', phase: 2, part: 'forgeBellows',
    title: 'Forge bellows', caption: 'The rift collapses inward, and it charges!',
    cue: 'Copper ribs fold around a narrow white-hot furnace down the Hellion’s spine.',
    note: 'The Hellion switches to a faster close pursuit with increased damage.',
  },
];

function encounter({id, monster, caption, part, cue, before, phase, title, note, motionOnly, inCrossroads=false, impulseType='swarm'}) {
  const {makeSimWorld,seedGlobalRandom,makeSkillInstance,SKILLS}=window.familyReview;
  const {floatKinds,updateAI}=window.popupBatch;
  const restore=seedGlobalRandom(819);
  const drops=window.phaseReviewDrops;
  const {labelHoldSec,labelFadeSec}=drops;
  // Reward objects stay in the world. Quiet only their temporary names in the text-free frames.
  if((phase!==undefined || motionOnly) && !before){drops.labelHoldSec=0;drops.labelFadeSec=0;}
  const check=(v,why)=>{if(!v)throw Error(id+' '+why);};
  try {
    const w=makeSimWorld('warrior',819),hero=w.player,r=__game.renderer;
    const variants=window.fractureReviewVariants;
    const variant=variants.find(v=>v.capstone.boss===monster) ?? variants.find(v=>v.variant==='abyssal');
    w.loadZone('crossroads');
    if(!inCrossroads)w.enterFractureRift({id:'stance_'+variant.variant,pos:{...hero.pos},level:14,cap:variant.capstone,
      faction:variant.faction,variant:variant.variant,color:'#a97ad3'});
    const isBoss=!inCrossroads && variant.capstone.boss===monster;
    const subject=isBoss?w.actors.find(a=>a.tag==='fracture_boss'):w.createMonster(monster,14,'enemy');
    check(subject?.defId===monster,'expected native creature');
    if(!isBoss)w.actors.push(subject);
    const bystanders=w.actors.filter(a=>a!==subject && a!==hero && !a.dead);
    let place,best=-1;
    for(let y=155;y<w.arena.h-155;y+=70)for(let x=165;x<w.arena.w-165;x+=70){
      const points=[{x,y},{x:x-110,y:y+16},{x:x+48,y},{x,y:y-46},{x,y:y+46}];
      if(points.some(p=>(w.walk && !w.walk.isWalkable(p.x,p.y))||w.pointInSolid(p.x,p.y,subject.radius,hero.tier)))continue;
      if(!w.lineOfSight(points[0],points[1],hero.tier,hero.tier))continue;
      let score=Math.min(...bystanders.map(a=>Math.hypot(x-a.pos.x,y-a.pos.y)));
      if(phase!==undefined){
        // The boss needs floor to kite in every direction during the later phases.
        let open=0;
        for(let i=0;i<12;i++){
          const angle=i*Math.PI/6,edge={x:x+175*Math.cos(angle),y:y+175*Math.sin(angle)};
          if((!w.walk||w.walk.isWalkable(edge.x,edge.y))&&!w.pointInSolid(edge.x,edge.y,32,hero.tier)
            &&w.lineOfSight(points[0],edge,hero.tier,hero.tier))open++;
        }
        score=open*150 + Math.min(score,450) - .17*Math.hypot(x-w.arena.w/2,y-w.arena.h/2);
      }
      if(score>best){best=score;place=points;}
    }
    check(place,'no clearing');
    subject.pos=place[0];subject.tier=hero.tier;hero.pos=place[1];hero.invulnerable=true;
    const isPhase=monster==='abyssal_vanguard';
    subject.aiImpulseNext=w.time+(phase===undefined ? .82 : 60);
    const frames=[],messages=new Set(),game=document.getElementById('game');
    __game.settings().floatKinds=Object.fromEntries(floatKinds().map(k=>[k.id,before]));
    r.worldOnly=false;r.directorCinematic=false;r.setBaseZoom(1.7);
    const text=w.text.bind(w);
    w.text=(...args)=>{messages.add(args[1]);return text(...args);};
    let ticks=0, clipTick=-1, count=0;
    const markers=[], fps=20, stride=60/fps, cols=8, width=320, height=180;
    let atlas,ctx;
    const record=()=>{
      const saved=w.texts;
      try{w.texts=[];r.render(w);}finally{w.texts=saved;}
      const point=r.toScreen(subject.pos), span=Math.max(164,subject.radius*8.6)*r.zoom;
      const h=span*height/width;
      check(count<120,'clip too long');
      ctx.drawImage(game,point.x-span/2,point.y-h*.52,span,h,
        count%cols*width,Math.floor(count/cols)*height,width,height);
      count++;
    };
    const startClip=()=>{
      atlas=document.createElement('canvas');atlas.width=width*cols;atlas.height=height*15;
      ctx=atlas.getContext('2d');clipTick=ticks;r.directorFocus={...subject.pos};record();
    };
    const mark=label=>markers.push({label,seconds:(ticks-clipTick)/60});
    const finish=()=>{
      check(!messages.has(caption),'caption emitted during motion capture');
      const cut=document.createElement('canvas');cut.width=atlas.width;cut.height=Math.ceil(count/cols)*height;
      cut.getContext('2d').drawImage(atlas,0,0);
      return {id,motion:{fps,cols,width,height,count,markers,image:cut.toDataURL('image/webp',.88)}};
    };
    const tick=()=>{
      for(const a of [...w.actors])if(a!==hero&&!a.dead)updateAI(a,w,1/60);
      w.update(1/60);r.directorFocus={...subject.pos};
      ticks++;
      if(clipTick>=0){if((ticks-clipTick)%stride===0)record();}
      else if(ticks%5===0)r.render(w);
    };
    const step=n=>{for(let i=0;i<n;i++)tick();};
    const until=(test,limit,why)=>{for(let i=0;i<limit&&!test();i++)tick();check(test(),why);};
    const frame=(title,description,original=false,wide=false)=>{
      // Crowds may voice the same line. Follow the caption nearest the featured body.
      const originalText=original ? w.texts.filter(t=>t.text===caption).sort((a,b)=>
        Math.hypot(a.pos.x-subject.pos.x,a.pos.y-subject.pos.y+24)-
        Math.hypot(b.pos.x-subject.pos.x,b.pos.y-subject.pos.y+24))[0] : undefined;
      const focus=original?originalText?.pos:subject.pos;
      check(focus,'original caption missing from game');r.directorFocus={...focus};
      const saved=w.texts;
      try{if(!before)w.texts=[];r.render(w);}finally{w.texts=saved;}
      const canvas=document.createElement('canvas');canvas.width=480;canvas.height=270;
      const point=r.toScreen(focus);
      const span=wide?480:original?Math.max(245,caption.length*12):Math.max(165,subject.radius*8.6);
      const width=span*r.zoom,height=width*canvas.height/canvas.width;
      canvas.getContext('2d').drawImage(game,point.x-width/2,point.y-height*.52,width,height,0,0,canvas.width,canvas.height);
      frames.push({title,cue:description,image:canvas.toDataURL('image/webp',.93)});
    };
    const index=subject.tellSpecs.findIndex(s=>s.channel.part?.kind===part);
    if(phase!==undefined){
      const phases=subject.brain.phases;
      const phaseLabel=i=>Math.round(phases[i].atLifeFrac*100)+'% life';
      const partOn=kind=>subject.tells?.[subject.tellSpecs.findIndex(s=>s.channel.part?.kind===kind)]===1;
      const checkForm=i=>{
        for(const [j,p] of phases.entries()){
          check(!!p.wornPart && partOn(p.wornPart.kind)===(i===j),'incorrect phase artwork at '+i);
        }
      };
      const cross=i=>{
        const limit=phases[i].atLifeFrac*subject.maxLife();
        subject.life=limit+1;
        hero.pos=w.findFreeSpot({x:subject.pos.x-hero.radius-subject.radius-2,y:subject.pos.y},hero.radius,subject.tier);
        const swing=makeSkillInstance(SKILLS.cleave,1);
        for(let n=0;n<8 && subject.life>limit;n++)w.resolveHit(hero,swing,subject,1,0,{physical:subject.maxLife()*.026},true);
        check(!subject.dead && subject.life<=limit,'Cleave did not cross '+phaseLabel(i));
        until(()=>subject.aiPhaseIdx===i,45,'phase failed to latch at '+phaseLabel(i));
        if(!before)checkForm(i);
        hero.pos=w.findFreeSpot({x:subject.pos.x-105,y:subject.pos.y+15},hero.radius,subject.tier);
      };
      step(12);
      for(let i=0;i<phase;i++){cross(i);step(96);}
      // Reuse the clear lane for each crossing, after advancing prior thresholds through real combat.
      subject.pos={...place[0]};hero.pos={...place[1]};step(2);
      if(!before){
        checkForm(phase-1);
        frame('Before the change',phase===0?'The boss enters with its ordinary silhouette.':'The preceding phase is still visible before the next threshold is crossed.');
      }
      if(motionOnly){
        startClip();step(12);cross(phase);mark('Threshold crossed');
        const edge=subject.tellMotion?.find(e=>e.row===index);
        check(edge?.to===1 && edge.from===0,'missing phase opening');
        if(phase>0)check(subject.tellMotion.some(e=>e.to===0 && e.from===1),'missing preceding phase release');
        until(()=>w.time>=edge.at+edge.seconds,48,'phase opening stalled');mark('Form settled');
        step(21);checkForm(phase);return finish();
      }
      cross(phase);step(before?22:44);
      if(before)frame('Original encounter',caption,true);
      else{
        frame(title,cue);
        frame('Combat scale',cue,false,true);
        step(18);checkForm(phase);
        // The short pursuit can layer over any latched phase. Verify both its edges.
        subject.aiImpulseNext=w.time+.10;
        until(()=>subject.aiImpulseType==='swarm',180,'missing pursuit in this phase');
        const pursuit=subject.tellSpecs.find(s=>s.source==='impulsePose:swarm')?.channel.part.kind;
        check(partOn(pursuit),'pursuit part missing');checkForm(phase);
        step(15);frame('During pursuit','The short pursuit overlaps the phase. Both cues remain on the same body.');
        until(()=>!subject.aiImpulseType,200,'pursuit failed to end');checkForm(phase);
        check(!partOn(pursuit),'pursuit part persisted');
        frame('Phase held',cue+' The temporary pursuit cue has cleared.');
        subject.life=subject.maxLife();step(18);checkForm(phase);
      }
      check(messages.has(caption)===before,'wrong phase caption emission');
      return {id,name:subject.name.replace(/^the /i,'')+' · '+phaseLabel(phase)+' · '+title,
        previousCaption:caption,archiveOwner:monster,frames,defaultFrame:4,note};
    }
    const active=()=>isPhase?subject.aiPhaseIdx===0:subject.aiImpulseType===impulseType;
    step(12);check(!active(),'behavior started early');
    if(!before){
      check(index>=0&&!subject.tells?.[index],'cue visible before trigger or not registered');
      frame(isPhase?'Holding the line':'Before pursuit',isPhase?'Above half life the shell is tucked close.':'The creature in its ordinary fighting posture.');
    }
    if(motionOnly){startClip();step(12);}
    if(isPhase){
      const half=subject.maxLife()/2;subject.life=half+1;
      const swing=makeSkillInstance(SKILLS.cleave,1);
      hero.pos=w.findFreeSpot({x:subject.pos.x-hero.radius-subject.radius-2,y:subject.pos.y},hero.radius,subject.tier);
      for(let i=0;i<8&&subject.life>half;i++)w.resolveHit(hero,swing,subject,1,0,{physical:half*.15},true);
      check(!subject.dead&&subject.life<=half,'Cleave missed the threshold');
    }
    if(motionOnly){
      if(!isPhase){
        until(()=>!!subject.aiImpulsePending,150,'no advance warning');mark(inCrossroads?'Inhale':'Preparation');
        const pending=subject.aiImpulsePending;
        check(!active() && subject.tells[index]===.5,'prediction did not precede pursuit');
        until(active,100,'impulse never committed');mark(inCrossroads?'Dirge begins':'Pursuit begins');
        check(w.time>=pending.commitAt && markers[1].seconds-markers[0].seconds>=subject.brain.impulseWindup-1/60,'short warning');
        until(()=>!active(),260,'impulse never finished');mark(inCrossroads?'Dirge ends':'Pursuit ends');
        const edge=subject.tellMotion?.find(e=>e.row===index);
        check(edge?.to===0 && edge.from===1,'missing recovery motion');
        until(()=>w.time>=edge.at+edge.seconds,40,'recovery stalled');mark('At rest');
      }else{
        until(active,60,'stance never entered');mark('Half life');
        const edge=subject.tellMotion?.find(e=>e.row===index);
        check(edge?.to===1 && edge.from===0,'missing shell opening');
        until(()=>w.time>=edge.at+edge.seconds,45,'shell remained folded');mark('Shell open');
        subject.life=subject.maxLife();step(3);check(active(),'lost healed stance');
      }
      step(18);return finish();
    }
    until(active,200,'behavior never triggered');
    if(!before)check(subject.tells[index]===1,'cue missed first active tick');
    step(5);
    if(before)frame('Original encounter',caption,true);
    else{
      check(subject.tells[index]===1,'active cue missing');frame(isPhase?'Shell opens':'Pursuit begins',cue);
      frame('Combat scale','The active silhouette at one world unit per displayed pixel, with the surrounding chamber in view.',false,true);
      if(isPhase){
        subject.life=subject.maxLife();step(20);
        check(active()&&subject.tells[index]===1,'lost the stance on healing');
        frame('After healing','The shell stays fanned open after healing above half life. The Vanguard keeps its ranged stance.');
      }else{
        const end=subject.aiImpulseUntil;
        until(()=>w.time>=end-.24,140,'pursuit stalled');
        check(active()&&subject.tells[index]===1,'cue ended early');frame('During pursuit',cue);
        until(()=>!active(),60,'pursuit never expired');
        check(!subject.tells[index],'cue persisted');frame('Recovery','The pursuit ends and the ordinary silhouette returns.');
      }
    }
    check(messages.has(caption)===before,'incorrect caption emission');
    return {id,name:subject.name.replace(/^the /i,'')+(isPhase?' · ranged stance':' · pursuit'),previousCaption:caption,
      frames,defaultFrame:isPhase?1:3,note:isPhase?'A Cleave hit crosses half life. The ranged stance stays active after healing.':
        'The body changes for the duration of its close-pursuit behavior. Its attacks retain their own cast and impact cues.'};
  }finally{drops.labelHoldSec=labelHoldSec;drops.labelFadeSec=labelFadeSec;restore();}
}
exports.inspectBatches=(win,base,refresh)=>{
  if(process.argv.includes('--choir-motion')){
    return batch.captureEncounters(win,base,refresh,false,[{id:'hollow-dirge',monster:'deadwake_hollow_choir',
      part:'dirgeThroats',caption:'A dirge rises…',motionOnly:true,inCrossroads:true,impulseType:'strafer'}],encounter);
  }
  const phases=process.argv.some(arg=>arg.startsWith('--fracture-phases'));
  return batch.captureEncounters(win,base,refresh,process.argv.some(arg=>arg.endsWith('-before')),
    process.argv.includes('--fracture-motion')?[...phaseCases,...cases].map(c=>({...c,motionOnly:true})):phases?phaseCases:cases,encounter);
};
