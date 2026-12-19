// Native Great Hunt battles. Each saved hunt resumes immediately before one retreat threshold.
const batch=require('./combat-popup-batch.cjs'), phases=require('./warlord-phase-review.cjs');
exports.buildPlugins=phases.buildPlugins;
exports.entry=phases.entry+`
import {World as HuntWorld} from './engine/world';
import {buildManifest as huntManifest} from './packages/manifest';
import {makeAccount as huntAccount} from './meta/account';
import {bootSimEngine as huntBoot,classById as huntClass} from './sim/arena';
import {resetActorIdCounter as resetHuntIds} from './engine/actor';
window.startHuntReview=(seed)=>{
  huntBoot();resetHuntIds();
  const account=huntAccount(),manifest=huntManifest(account,seed);
  for(const pack of manifest.packages)pack.enabled=pack.id==='hunt';
  const world=new HuntWorld(account,Object.freeze(manifest));
  world.createPlayer(huntClass('warrior'),{startingCompanions:false});
  world.player.level=14;return world;
};`;
const cases=[
  {
    id:"gorehorn-bolt", monster:"wilds_behemoth", phase:0, fx:"gorehornHooves",
    caption:"The Behemoth bolts for cover!", name:"Gorehorn · breaking cover",
    label:"Split hoofprints", cue:"Paired cloven heels press into the soil. An ochre edge lifts off each print.",
  },
  {
    id:"gorehorn-plough", monster:"wilds_behemoth", phase:1, fx:"gorehornFurrows",
    caption:"The Behemoth crashes deeper into the wilds!", name:"Gorehorn · ploughing retreat",
    label:"Furrowed hoofprints", cue:"The hooves dig in and throw two wedges of earth backward.",
  },
  {
    id:"chimera-break", monster:"hunt_chimera", phase:0, fx:"chimeraSpoor",
    caption:"The Chimera breaks — three throats howling!", name:"Chimera · threefold retreat",
    label:"Mixed spoor", cue:"A padded paw and a split hoof straddle a serpentine furrow.",
  },
  {
    id:"chimera-cinder", monster:"hunt_chimera", phase:1, fx:"chimeraCinders",
    caption:"The Chimera drags its burning flank to new ground!", name:"Chimera · burning flank",
    label:"Cinder rub", cue:"A one-sided charcoal scrape sheds cooling coals alongside the paw.",
  },
  {
    id:"knucker-uncoil", monster:"hunt_knucker", phase:0, fx:"knuckerScales",
    caption:"The Knucker unknots and pours away!", name:"Knucker · uncoiling",
    label:"Scale loops", cue:"Overlapping green crescents open off a sinuous scale impression.",
  },
  {
    id:"knucker-wake", monster:"hunt_knucker", phase:1, fx:"knuckerWake",
    caption:"The Knucker carves for deeper water!", name:"Knucker · deep-water flight",
    label:"Parted wake", cue:"Two sleek banks peel away from a narrow, dark water groove.",
  },
  {
    id:"barghest-vanish", monster:"hunt_barghest", phase:0, fx:"barghestSoot",
    caption:"The Barghest melts into the dark!", name:"Barghest · shadow flight",
    label:"Soot paws", cue:"Soot-dark pads briefly catch a cool rim before fading into the ground.",
  },
  {
    id:"barghest-wide", monster:"hunt_barghest", phase:1, fx:"barghestRake",
    caption:"The Barghest circles wide — it is not done with you!", name:"Barghest · wide retreat",
    label:"Raking claws", cue:"Swept claw scratches open alongside the hound’s pads.",
  },
  {
    id:"barghest-limp", monster:"hunt_barghest", phase:2, fx:"barghestDrag",
    caption:"The Barghest limps for the barrows!", name:"Barghest · limping retreat",
    label:"Dragged paw", cue:"A single planted pad pairs with an elongated heel drag.",
  },
  {
    id:"wendigo-withdraw", monster:"hunt_wendigo", phase:0, fx:"wendigoDigits",
    caption:"The Wendigo withdraws — to feed!", name:"Wendigo · hungry retreat",
    label:"Grasping digits", cue:"Long, splayed finger impressions taper to hooked ivory tips.",
  },
  {
    id:"wendigo-gaunt", monster:"hunt_wendigo", phase:1, fx:"wendigoGouges",
    caption:"The Wendigo flees gaunt and screaming!", name:"Wendigo · gaunt retreat",
    label:"Gouged earth", cue:"Three long claw cuts drag back from a bony knuckle ridge.",
  },
  {
    id:"roc-high-wind", monster:"hunt_roc", phase:0, fx:"rocDownwash",
    caption:"The Roc takes the high wind!", name:"Roc · high wind",
    label:"Paired downwash", cue:"Paired wingtip currents unfurl behind a feather settling out of the slipstream.",
  },
  {
    id:"roc-broken-wing", monster:"hunt_roc", phase:1, fx:"rocBrokenQuills",
    caption:"The Roc drags a broken wingbeat over the ridge!", name:"Roc · broken wingbeat",
    label:"Uneven wingbeat", cue:"One short wing curl and a low sweep shed two uneven, barred quills.",
  },
  {
    id:"draugr-barrow", monster:"hunt_draugr", phase:0, fx:"draugrHeel",
    caption:"The Draugr turns for its barrow — unhurried, unbowed!", name:"Draugr Colossus · return to the barrow",
    label:"Iron heel", cue:"A broad, square-nailed heel presses down, leaving a cold metal tread and displaced chips.",
  }
];

function encounter({id,monster,phase,caption,fx,name,cue,label,before}){
  const {seedGlobalRandom,makeSkillInstance,SKILLS}=window.familyReview;
  const {floatKinds,updateAI}=window.popupBatch;
  const restore=seedGlobalRandom(1907),check=(ok,why)=>{if(!ok)throw Error(id+' '+why);};
  try{
    const w=window.startHuntReview(1907),p=w.player,r=__game.renderer;
    const hf=w.sim.huntField,row=hf.surge().beasts.find(b=>b.defId===monster);
    const zone='crossroads';
    hf.restore({seq:1,hunt:{id:'hunt_review',beastDefId:monster,faction:row.faction,
      lairZoneId:zone,lairCoord:{x:0,y:0},currentZoneId:zone,revealed:true,tracksTotal:1,tracksFound:1,
      lifeFrac:1,phaseIdx:phase-1}});
    w.loadZone(zone);w.spawnHuntBeast(hf.beastIn(zone));
    const a=w.huntBeast;check(a?.tag==='hunt_beast'&&a.aiPhaseIdx===phase-1,'hunt did not resume');
    const radius=a.radius,ph=a.brain.phases[phase],gate=ph.atLifeFrac,open=pos=>!w.pointInSolid(pos.x,pos.y,radius,p.tier)&&(!w.walk||w.walk.isWalkable(pos.x,pos.y));
    let at,score=-Infinity;
    for(let y=270;y<w.arena.h-270;y+=70)for(let x=270;x<w.arena.w-270;x+=70){
      const point={x,y},goal=w.nearestExit(point)?.pos;
      if(!goal||!open(point)||!open({x:x-66,y})||!w.lineOfSight(point,{x:x-66,y},p.tier,p.tier))continue;
      const len=Math.hypot(goal.x-x,goal.y-y);
      if(len<520)continue;
      let free=0;
      for(let j=24;j<=420;j+=24){if(!open({x:x+(goal.x-x)*j/len,y:y+(goal.y-y)*j/len}))break;free++;}
      const quiet=Math.min(360,...w.actors.filter(b=>b!==p&&b!==a&&!b.dead).map(b=>Math.hypot(b.pos.x-x,b.pos.y-y)));
      const s=free*500+quiet+Math.min(1,Math.abs(goal.x-x)/len)*80;
      if(s>score){score=s;at=point;}
    }
    check(at,'no pursuit lane');
    a.pos={...at};a.tier=p.tier;p.pos={x:at.x-66,y:at.y};p.invulnerable=true;
    w.texts.length=0;w.flashes.length=0;
    const settings=__game.settings();settings.floatKinds=Object.fromEntries(floatKinds().map(k=>[k.id,before]));
    r.worldOnly=false;r.directorCinematic=false;
    const {render,pack,still}=window.pairedCombat.camera(w,r,before);
    const emitted=[],write=w.text.bind(w);w.text=(...args)=>{emitted.push(args[1]);return write(...args);};
    const tick=()=>{for(const body of [...w.actors])if(body!==p&&!body.dead)updateAI(body,w,1/60);w.update(1/60);};
    const tiles=[],frames=[],marks=new Set(),markers=[],hitAt=12;
    const missedRetreat=before&&monster==='hunt_roc';
    let origin,entered,original,goal;
    a.life=a.maxLife()*(gate+.015);
    for(let i=0;i<=(entered??hitAt+180)+99;i++){
      if(i===hitAt){
        check(!a.aiFleeing&&a.aiPhaseIdx===phase-1,'retreated before the threshold');
        p.pos=w.findFreeSpot({x:a.pos.x-a.radius-p.radius-2,y:a.pos.y},p.radius,p.tier);
        const strike=makeSkillInstance(SKILLS.cleave,1);a.es=0;
        for(let n=0;n<10&&a.life>a.maxLife()*gate;n++)w.resolveHit(p,strike,a,1,0,{physical:a.maxLife()*.043},true);
        check(!a.dead&&a.life<=a.maxLife()*gate,'Cleave did not cross retreat threshold');
        markers.push({label:Math.round(gate*100)+'% life crossed',seconds:i/60});
      }
      if(entered===undefined)origin={...a.pos};
      if(entered!==undefined && i-entered>15){
        const dx=a.pos.x-p.pos.x,dy=a.pos.y-p.pos.y,distance=Math.hypot(dx,dy);
        const scale=distance>96?1/distance:0;
        w.applyInputs(new Map([[w.localSeat.id,{dx:dx*scale,dy:dy*scale,aim:a.pos,held:[],edge:[]}]]),1/60);
      }
      tick();
      if(missedRetreat){
        check(!a.aiFleeing&&a.aiPhaseIdx===phase-1,'baseline unexpectedly entered its retreat');
        if(i===hitAt)entered=i;
      }
      if(entered===undefined&&a.aiFleeing){
        entered=i;goal={...a.aiFleeGoal};
        check(i>=hitAt&&a.aiPhaseIdx===phase&&Number.isFinite(goal.x),'incorrect flee state');
        if(i!==hitAt)markers.push({label:'Retreat begins',seconds:i/60});
      }
      check(entered!==undefined||i<hitAt+180,'threshold did not trigger a retreat');
      const found=w.flashes.filter(f=>f.fx==='world:'+fx);
      if(!before)for(const f of found){
        check(entered!==undefined&&f.recoveryCueTier===a.tier&&Number.isFinite(f.facing),'invalid track placement');
        marks.add(f);
      }
      if(i%3)continue;
      const elapsed=entered===undefined?-100:i-entered;
      const u=Math.max(0,Math.min(1,(elapsed-14)/33)),mix=u*u*(3-2*u);
      const wide=Math.max(300,caption.length*10.8),narrow=Math.max(265,radius*8.5);
      const span=wide+(narrow-wide)*mix;
      const behind={x:a.pos.x-origin.x,y:a.pos.y-origin.y},dist=Math.hypot(behind.x,behind.y);
      const follow=Math.max(0,dist-51)/Math.max(1,dist)*mix;
      const focus={x:origin.x+behind.x*follow,y:origin.y-7+behind.y*follow};
      r.setBaseZoom(Math.min(3,620/span));const tile=render(focus,span);tiles.push({tick:i,tile});
      if(!before&&i===6)frames.push(still('Before the hit','The quarry is still fighting.',tile));
      if(before&&elapsed>=12&&elapsed<15){
        const line=w.texts.find(t=>t.text===caption);
        if(!missedRetreat)check(line&&Math.abs(line.pos.x-focus.x)<span*.45&&Math.abs(line.pos.y-focus.y)<span*.27,'original caption outside the frame');
        original=still(missedRetreat?'Untriggered retreat':'Original caption',missedRetreat?'The Roc continues its flight cycle after the hit.':caption,tile);
      }
      if(!before&&elapsed>=69&&elapsed<72){
        frames.push(still(label,cue,tile));
        const active=found.filter(f=>f.life/f.maxLife>.27&&f.life/f.maxLife<.81);
        if(active.length){
          const clearance=f=>Math.min(...w.actors.filter(b=>!b.dead).map(b=>Math.hypot(b.pos.x-f.pos.x,b.pos.y-f.pos.y)-b.radius));
          const mark=active.reduce((best,f)=>clearance(f)>clearance(best)?f:best);
          r.setBaseZoom(3);
          frames.push(still('Trail detail',cue,render(mark.pos,Math.max(127,mark.radius*5.5))));
        }
      }
      if(!before&&elapsed>=90&&elapsed<93)frames.push(still('In pursuit','The tracks follow the route the beast actually takes.',tile));
    }
    const displacement=Math.hypot(a.pos.x-origin.x,a.pos.y-origin.y);
    if(!missedRetreat)check(displacement>55&&Math.hypot(goal.x-a.pos.x,goal.y-a.pos.y)<Math.hypot(goal.x-origin.x,goal.y-origin.y),'quarry did not retreat toward its exit: '+displacement);
    check(emitted.includes(caption)===(before&&!missedRetreat),'unexpected caption emission');
    if(!before){
      check(marks.size>=2,'retreat did not leave a trail');
      const first=[...marks][0],last=[...marks].at(-1);
      check(Math.hypot(last.pos.x-first.pos.x,last.pos.y-first.pos.y)>30&&!w.flashes.includes(first),'trail did not advance and fade');
    }
    const motion=pack(tiles,markers);
    const note='At '+Math.round(gate*100)+'% life the quarry gains movement speed and damage reduction while it retreats toward an exit.';
    const originalDescription=monster==='hunt_roc'?'The Roc continues its flight cycle after the threshold. Its authored retreat never starts.':undefined;
    return before?{id,paired:true,motion,original}:{id,name,originalDescription,previousCaption:caption,archiveOwner:monster,paired:true,motion,frames,defaultFrame:1,note};
  }finally{restore();}
}
exports.inspectBatches=(win,base,refresh)=>{
  const before=process.argv.includes('--hunt-retreats-before'),id=process.env.POPUP_REVIEW_CASE;
  const selected=id?cases.filter(c=>c.id===id):cases;
  if(!selected.length)throw Error('Unknown hunt encounter '+id);
  return batch.captureEncounters(win,base,refresh,before,selected,encounter);
};
