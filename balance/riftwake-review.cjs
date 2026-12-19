// Native game comparisons. Start a fresh encounter per outcome, and use
// controlled approach, time and progress to hold the cameras in lockstep.
const batch=require('./combat-popup-batch.cjs');
exports.entry=require('./chamber-review.cjs').entry+`
import {placeZoneAt as riftWakeZone} from './engine/worldgen';
import {serializeSnapshot as riftPacket} from './net/snapshot';
import {newOdyssey as newWake} from './world/odyssey';
import {odysseyQuestId as wakeQuest,odysseyFaction as wakeSide} from './data/odyssey';
import {QUESTS as wakeQuests} from './quests/defs';
window.wakeCampaign={newOdyssey:newWake,odysseyQuestId:wakeQuest,odysseyFaction:wakeSide,QUESTS:wakeQuests};
window.riftWakeZone=riftWakeZone;window.riftPacket=riftPacket;`;
const cases=[];
const turns=[
 ['faultBloom','Chasm opens','Chasing the head tears the banks apart. The new opening starts to spill foes.'],
 ['faultTurn','Next breach','The banks close behind the escaping vein. The hunt stays on this ground.'],
 ['faultFlight','Diversion','The vein leaps toward the next zone. Survival counts locally while the Fracture continues.'],
 ['faultHush','Fissure lost','The last thread gutters and recoils along the chase path. Survival still counts.'],
 ['faultSink','Chasm lost','The open banks cave inward. The hunt expires but the local survival objective stands.'],
 ['faultSeal','Final seal','The two banks interlock. The Fracture ends here and pays the final reward.'],
 ['faultGate','Rift opens','The last seal unlocks a separate passage to the champion. This view follows the new entrance.']
];
for(const variant of ['abyssal','leyline','hellion'])for(const [form,title,note] of turns){
 const banks=['faultFlight','faultHush','faultSink'].includes(form);
 for(const repeat of banks?[false,true]:[false])cases.push({
   id:'riftwake-'+variant+'-'+form.slice(5).toLowerCase()+(repeat?'-repeat':''),variant,form,repeat,banks,
   name:variant[0].toUpperCase()+variant.slice(1)+' · '+title+(banks?(repeat?' · repeat':' · first clear'):''),
   note:note+(repeat?' The previous clear prevents a second zone bonus.':'')
 });
}

for(const circuit of [false,true])for(let n=0;n<=10;n++){
 const form=circuit?'circuit':'spire',repeat=!!(n%2)===circuit;
 cases.push({id:'riftwake-'+form+'-'+n,name:(circuit?'Waystone circuit':'Survey spire')+' · '+n+' new '+(n===1?'place':'places'),
   form,count:n,repeat,note:(circuit?'Two live filaments trace the survey. ':'The rotating sightline charts its surroundings. ')+
     (n?'Each new map location lights one star on its actual bearing.':'No new ground lights up on a spent survey.')+(repeat?' This is a repeat clear.':'')});
}
for(const [preset,form,title] of [['ice_slide','iceLatch','Ice Slide'],['glacial_slide','iceLattice','Glacial Slide']])
 for(let j=0;j<4;j++)cases.push({id:'riftwake-'+form.toLowerCase()+'-'+(j+1),name:title+' · rink '+(j+1)+(j%2?' · repeat':' · first clear'),
   preset,form,repeat:!!(j%2),banks:true,seed:78121+j,note:preset==='ice_slide'?'The seated block locks into its socket. A branching snow crystal grows across the ice.':
   'Paired sockets fold their ice fins inward. A frost seam joins the two secured blocks.'});

const leaders=[
 ['goblin','keystone','Grask','The hinges give way. A split iron coffer spills its siege weights.'],
 ['bandit','dispatch','Veyra','A torn dispatch unfurls and its wax seal splits in two.'],
 ['beastkin','antler','Orun','A pair of antlers loses its bindings and falls into the grass.'],
 ['demon','crucible','Azrath','The iron furnace cracks. A stream of hot slag gutters in its ruins.'],
 ['carven','burl','Root-Crowned Sovereign','The crown splits at the growth rings. Its roots curl and the leaves fall.'],
 ['chitin','amber','Amber Matriarch','An amber carapace sheds its mirrored wing cases and crumbles.'],
 ['gnoll','horn','Rakh','The hunting horn breaks and its last call fades across the ground.']
];
for(const [leader,relic,title,description] of leaders)for(const repeat of [false,true])cases.push({
 id:'riftwake-leader-'+leader+(repeat?'-repeat':''),name:title+' · '+(repeat?'prior zone credit':'first victory'),
 form:'fallen_'+relic,leader,repeat,banks:true,note:description+(repeat?' Prior-credit test. The campaign still advances without a duplicate zone payout.':' The campaign shard still travels to the compass.')
});

function encounter(row){
 const {id,name,note,before,variant,form,repeat,banks}=row;
 const {makeSimWorld,seedGlobalRandom}=window.familyReview,{camera,originalCaption,arenaStage}=window.pairedCombat;
 const check=(ok,msg)=>{if(!ok)throw Error(id+' '+msg);};
 const reset=seedGlobalRandom(5193),r=__game.renderer,opt=__game.settings();
 const saved=[r.directorFocus,r.directorCinematic,r.worldOnly,opt.floatKinds,opt.noticeChannels,r.baseZoom];
 try{
   const w=makeSimWorld('warrior',2951),p=w.player;
   p.invulnerable=true;p.level=21;w.meta.xpNeeded=1e8;
   let zone,z,victory;
   if(row.leader){
     const {newOdyssey,odysseyQuestId,odysseyFaction,QUESTS}=window.wakeCampaign;
     w.loadZone('lastlight');
     const f=row.leader,def=odysseyFaction(f),s=w.odyssey.state=newOdyssey(39761,{});
     s.initialized=true;s.roster=[...new Set([f,'goblin','bandit','undead','carven'])].slice(0,4);
     s.defeated=[];s.leads=s.roster.slice();s.nextScoutAt=s.nextSiegeAt=1e7;
     p.level=34;w.clientActionHook=()=>{};
     for(const side of s.roster)for(const step of ['operation','leader'])w.enrollOdysseyQuest(QUESTS[odysseyQuestId(side,step)],true);
     const quest=odysseyQuestId(f,'leader');
     zone='quest_'+quest;w.loadZone(zone);z=w.zone;
     const actor=w.actors.find(a=>a.defId===def.leader&&!a.dead);
     check(actor,'missing campaign leader');
     for(const a of [...w.actors])if(a!==actor&&a.team==='enemy'&&!a.dead&&!a.invulnerable)w.kill(a,true,p);
     p.pos=w.findFreeSpot(w.clampPos({x:actor.pos.x-99,y:actor.pos.y+25},p.radius),p.radius);
     victory={actor,quest,s,def};
   }else{
     zone=w.devMintTileset('meadow',0,14,{seed:row.seed??773311});z=w.zone;
     w.actors=w.actors.filter(a=>a.team!=='enemy');
     w.zone={...z,objective:{kind:'none'}};w.objectiveDone=false;
   }
   let at,focus,trigger,verify,fx,label='',span=308,report='',action=36;
   const xp='+'+(40+w.zone.level*30)+' xp';
   function addGround(j){
     const d=.54+j*2.4,distance=5+Math.floor(j/4);
     const next=window.riftWakeZone({x:z.map.x+Math.round(distance*Math.cos(d)),y:z.map.y+Math.round(distance*Math.sin(d))},
       z,w.zoneMap,w.nextGenId++,{tileset:'grassland',level:14,seed:97735+j,objectivePool:['clear'],noWeave:true});
     w.zoneMap[next.id]=next;
     return next;
   }
   if(victory){
     const {actor,def,s,quest}=victory;
     fx='world:fieldFinish_'+form;
     label=def.leaderName+' slain!';
     focus={x:(p.pos.x+actor.pos.x)/2,y:actor.pos.y-24};span=Math.max(335,Math.abs(p.pos.x-actor.pos.x)+180);
     trigger=()=>{w.clientActionHook=undefined;w.kill(actor,false,p);};
     verify=()=>check(actor.dead&&w.completedQuests.has(quest)&&s.defeated.includes(def.id),'campaign victory not recorded');
   }else if(variant){
     const field=window.chamberReview.fractures(),v=field.surge().variants.find(x=>x.variant===variant);
     w.sim.fractureField=field;
     const seal=form==='faultSeal',gate=form==='faultGate',hush=form==='faultHush',sink=form==='faultSink',opens=form==='faultBloom';
     const key='riftwake-'+variant;
     field.restore({fracture:{id:key,zoneId:z.id,faction:v.faction,variant,span:gate?4:2,hopsRemaining:seal||gate?0:1,diverted:gate||seal}});
     const point=arenaStage(w);
     const origin={x:point.x-109,y:point.y+14};
     w.farPoint=()=>({...origin});
     w.placeFractureContent(w.zone);
     const run=w.fractureView();
     check(run&&run.variant===variant,'no fracture seat');
     if(banks) {
       w.zone.objective={kind:'package',pkg:'fractures',key,title:'the fracture'};
       label='the fracture is seen through!';
     }
     if(run.phase==='dormant'){p.pos={...origin};w.triggerFracture();}
     p.pos={x:point.x-82,y:point.y+48};
     run.endpoint={...point};run.trickle=99;
     const stop=opens||hush?40:145;
     for(let j=0;j<stop&&run.phase==='fissure';j++)w.update(1/60);
     check(run.phase===(opens||hush?'fissure':'chasm'),'approach '+run.phase);
     if(banks)check(w.packageAskEngaged,'unseen engagement');
     at={...run.head};focus={x:point.x-12,y:point.y-8};
     if(form==='faultFlight'){
       // The dev arena has no onward door. Give it a real charted neighbor.
       const dest=addGround(variant==='hellion'?2:variant==='leyline'?1:0);
       w.exits.push({pos:{x:point.x+149,y:point.y+50},to:dest.id,defIndex:w.zone.exits.length,radius:18});
       w.zone.exits=[...w.zone.exits,{to:dest.id,side:'e',at:.5}];
     }
     if(opens){
       run.endpoint={x:run.head.x+56,y:run.head.y-5};
       at={...run.endpoint};
     }else if(hush||sink){
       if(hush)p.pos=w.findFreeSpot({x:at.x+233,y:at.y+86},p.radius);
       run.timer=.6;run.chasmSpawn=99;
       if(sink)w.spawnFractureFoes(at,2,52);
     }else{
       run.chasmsSealed=form==='faultTurn'?0:run.chasmsTarget-1;
       run.chasmSpawn=99;w.spawnFractureFoes(at,1,40);
       const victims=w.actors.filter(a=>!a.dead&&a.tag==='fracture_foe');
       check(victims.length>0,'no last foe');
       run.chasmClear=run.chasmSpawned.size;
       if(gate){
         const gateAt={x:point.x+110,y:point.y-12};
         w.farPoint=()=>({...gateAt});
         w.fractureRng.chance=()=>true;
         focus={x:point.x+60,y:point.y-8};
       }
       trigger=()=>{for(const a of victims)if(!a.dead)w.kill(a,true);};
     }
     fx='world:fieldFinish_'+form;
     verify=()=>{
       if(opens)check(run.phase==='chasm','no chasm');
       if(form==='faultTurn')check(run.chasmsSealed===1&&run.phase==='fissure','no chase');
       if(sink||hush)check(!field.peek()&&!w.fractureView()&&!w.fractureFoeCount()&&!w.ledger.fractures_sealed,'timeout paid or stuck');
       if(form==='faultFlight')check(field.peek()?.hopsRemaining===0&&!w.fractureView()&&!w.ledger.fractures_sealed,'no divert');
       if(gate||seal)check(w.ledger.fractures_sealed===1&&!!field.peekRift()===gate,'wrong capstone');
     };
   }else if(row.preset){
     w.zone={...w.zone,objective:{kind:'puzzle',puzzle:row.preset,seal:true},puzzles:[]};
     w.bootPuzzles(w.zone,[arenaStage(w)]);
     const court=w.puzzles.find(a=>a.isObjective);
     check(court&&!court.done&&court.state.blockCells,'no rink');
     const s=court.state,blocks=s.blockCells,skill=p.skills.find(x=>x?.def.baseDamage)??p.skills.find(Boolean);
     // Search the dealt board, then deliver each solution strike through resolveHit.
     const seen=new Set(),todo=[[blocks.slice(),[]]];let answer;
     for(let h=0;h<todo.length;h++){
       const [cells,path]=todo[h],key=cells.join('/');
       if(seen.has(key))continue;seen.add(key);
       if(s.sockets.every(a=>cells.includes(a))){answer=path;break;}
       for(const [k,cell] of cells.entries())for(const [dx,dy] of [[1,0],[0,1],[-1,0],[0,-1]]){
         let x=cell%s.w,y=Math.floor(cell/s.w);
         for(;;){
           const u=x+dx,v=y+dy,idx=v*s.w+u;
           if(u<0||v<0||u>=s.w||v>=s.h)break;
           if(s.rocks.includes(idx)||cells.includes(idx)){
             if(y*s.w+x!==cell){const b=cells.slice();b[k]=y*s.w+x;todo.push([b,path.concat([[k,dx,dy]])]);}
             break;
           }
           x=u;y=v;
         }
       }
     }
     check(answer?.length,'no solution');
     const position=([k,dx,dy])=>{const a=court.nodes[k];p.pos={x:a.pos.x-dx*52,y:a.pos.y-dy*52};p.facing=Math.atan2(dy,dx);return a;};
     const hit=step=>{const a=position(step);w.resolveHit(p,skill,a,1,0,{physical:500},true);w.update(1/60);if(!s.sliding){w.knockFixtures(p,position(step),'physical',true);w.update(1/60);}check(s.sliding,'block failed to slide');};
     for(const step of answer.slice(0,-1)){
       w.knockFixtures(p,position(step),'physical',true);w.update(1/60);check(s.sliding,'setup stroke');for(let i=0;i<130&&s.sliding;i++)w.update(1/60);for(let i=0;i<60;i++)w.update(1/60);
     }
     const last=answer.at(-1);
     position(last);
     trigger=()=>hit(last);action=18;
     fx='world:puzzleFinish_'+form;label=court.spec.label+' resolved!';
     focus={...court.at};span=Math.max(315,s.w*s.pitch+69,(s.h*s.pitch+36)*1.6);
     verify=()=>check(court.done&&s.sockets.every(a=>blocks.includes(a)),'ice still unseated');
   }else{
     const circuit=form==='circuit',need=.68,home=Object.keys(w.zoneMap).find(k=>w.zoneMap[k].objective.kind==='safe');
     w.loadZone(home);w.caveReturn=null;w.caveStack=[];
     const def=w.zoneMap[zone];
     def.objective={kind:'beacon',count:circuit?2:1,seal:true,chargeSec:need,revealCount:row.count};
     w.zoneMemory.delete(zone);w.completedObjectives.delete(zone);w.loadZone(zone);
     w.actors=w.actors.filter(a=>a.team!=='enemy'||a.fixture);
     for(let j=0;j<row.count+3;j++)addGround(j);
     const last=w.spires.at(-1);
     check(w.spires.length===(circuit?2:1),'missing spires');
     for(const f of w.spires.slice(0,-1)){
       p.pos={x:f.pos.x+30,y:f.pos.y};for(let i=0;i<100&&f.charge<need;i++)w.update(1/60);
       check(f.charge>=need&&!w.objectiveDone,'early survey');
     }
     at=last.pos;p.pos=w.findFreeSpot({x:at.x+48,y:at.y+22},p.radius);
     focus={x:at.x,y:at.y-24};span=282;
     fx='world:fieldFinish_'+form;
     const old=new Set(w.surveyed);
     verify=()=>{
       const chart=[...w.surveyed].filter(x=>!old.has(x));
       check(chart.length===row.count&&w.objectiveDone,'map count '+chart.length);
       if(row.count)check(w.newsLog.some(e=>e.text===row.count+' new '+(row.count===1?'place':'places')+' charted'),'lost exact report');
       check(issued.filter(v=>v.kind==='xp'&&v.txt===xp).length===(repeat?0:1),'survey xp');
       if(!before)check(!issued.some(v=>/charted|surveyed/.test(v.txt)),'survey prose');
     };
   }
   if(repeat)w.completedObjectives.add(zone);else w.completedObjectives.delete(zone);
   const issued=[],ink=new Set(),say=w.text.bind(w);
   w.text=(pt,txt,...args)=>{issued.push({txt,kind:args[2]});return say(pt,txt,...args);};
   opt.floatKinds=Object.fromEntries(window.popupBatch.floatKinds().map(k=>[k.id,before]));
   opt.noticeChannels=Object.fromEntries(['civic','world','events','war'].map(k=>[k,before]));
   r.worldOnly=true;r.directorCinematic=true;r.setBaseZoom(2);
   const cam=camera(w,r,before,480,300,true),draw=i=>{const end=seedGlobalRandom(7427+i);try{return cam.render(focus,span);}finally{end();}};
   w.flashes=[];w.notices=[];w.texts=[];
   for(let i=0;i<5;i++)draw(i);
   const frames=[],tiles=[],caption=label?(repeat?label+' (already cleared)':label+' '+xp):'';
   let birth=-1,visible=0,original,stage;
   const old={faultBloom:'chasmOpens',faultSeal:'chasmSeals',faultFlight:'fractureDiverts',faultHush:'fractureFades',faultSink:'fractureFades',faultTurn:'chasmSeals',faultGate:'fractureRift'};
   for(let i=0;i<180;i++){
     const restore=seedGlobalRandom(83091+i);
     try{if(i===action)trigger?.();
       if(victory&&i<action)w.time+=1/60;else w.update(1/60);
     }finally{restore();}
     const find=before&&victory?'world:odyssey_atlas':before&&variant?'world:'+old[form]:before&&row.preset?'world:puzzleSolved':fx;
     const cues=w.flashes.filter(f=>f.fx===find);
     if(cues.length&&birth<0){
       birth=i;stage=row.preset||victory?focus:{...cues[0].pos};
       if(!before){
         const wire=window.riftPacket(w,1).flashes.find(f=>f.fx===fx);
         check(wire,'missing guest cue');
         if(victory){
           const chart=w.flashes.find(f=>f.odysseyAtlas?.kind==='victory');
           check(chart,'missing atlas');
           for(const f of w.flashes)if(f.momentGroup==='discovery:'+p.id&&f.life>0)
             check(Math.cos(f.facing-chart.facing)<.35,'unlock covers the atlas');
         }
         if(variant)check(wire.faultTrace?.variant===variant,'lost material');
         if(row.preset)check(cues.length===(form==='iceLatch'?1:2),'missing block');
         else check(cues.length===1,'duplicate finish');
         if(row.count!==undefined)check(wire.surveyMarks?.length===row.count,'guest count');
       }
     }
     if(i%3)continue;
     const tile=draw(i);
     if(before&&caption){
       originalCaption(r,opt,w,tile,focus,span,false,caption,ink);
       if(!original&&ink.has(caption))original=cam.still('Original objective',caption,tile);
     }
     if(!before&&cues.length&&i%12===0){
       const all=w.flashes;let control;try{w.flashes=all.filter(f=>f.fx!==fx);control=draw(i);}finally{w.flashes=all;}
       const pix=c=>c.getContext('2d').getImageData(0,0,480,300).data,a=pix(tile),b=pix(control);
       let pixels=0;
       for(let j=0;j<a.length;j+=4)if(Math.abs(a[j]-b[j])+Math.abs(a[j+1]-b[j+1])+Math.abs(a[j+2]-b[j+2])>60)pixels++;
       if(pixels>55)visible++;
     }
     const k=[15,48,69,96,177].indexOf(i);
     if(k>=0)frames.push(cam.still(['Approach','Contact','Resolution','Settling','Aftermath'][k],note,tile));
     tiles.push({tile});
   }
   verify();
   if(banks){
     check(w.objectiveDone&&w.completedObjectives.has(zone),'no local credit');
     check(issued.filter(v=>v.txt===caption).length===(before?1:0),'caption '+JSON.stringify(issued));
     check(issued.filter(v=>v.txt===xp&&v.kind==='xp').length===(!before&&!repeat?1:0),'wrong XP presentation '+JSON.stringify(issued));
   }
   check(birth>=0&&(before?(!caption||original):visible>=3&&!w.flashes.some(f=>f.fx===fx)),'visibility '+JSON.stringify({birth,visible,stage,issued}));
   const pairing={zone,focus,span,birth,stage},motion=cam.pack(tiles,[{label:name,seconds:birth/60}]);
   if(before)return {id,paired:true,pairing,motion,original:original??frames[1]};
   const sites=banks?[repeat?74518:74526,...(variant?[74609]:[])].map(line=>({file:'src/engine/world.ts',line})):[];
   return {id,paired:true,pairing,motion,frames,defaultFrame:form==='faultBloom'?1:row.count!==undefined||form==='faultGate'||form==='faultSeal'||form==='iceLattice'?3:2,name,note,previousCaption:caption||'Existing field effect',
     archiveSites:sites,recordedAt:sites,...(sites.length?{archiveOwner:'completeObjective',relatedCaptions:[caption,label,repeat?'‹label› (already cleared)':'‹label› +‹bonus› xp']}:{} )};
 }finally{[r.directorFocus,r.directorCinematic,r.worldOnly,opt.floatKinds,opt.noticeChannels]=saved;r.setBaseZoom(saved[5]);reset();}
}

// Comparison build only. Reconstruct the old chase markers, spire and
// unillustrated clears without touching any reward, target or timer.
const original=[
  [
    "    run.openedAt = this.time;\n    this.riftWake(run,'faultBloom',run.chasm);",
    "    this.flashes.push({\n      fx: worldMoment('chasmOpens'),\n      pos: vec(run.chasm.x, run.chasm.y), radius: surge.chasm.radius,\n      color: run.color, life: 0.6, maxLife: 0.6,\n    });"
  ],
  [
    "        this.riftWake(run,'faultFlight',at,angleTo(this.zone.map,this.zoneMap[dest].map));",
    "        this.flashes.push({ fx: worldMoment('fractureDiverts'), pos: vec(at.x, at.y), radius: 130, color: run.color, life: 0.7, maxLife: 0.7 });"
  ],
  [
    "    this.riftWake(run,'faultSeal',at);",
    "    this.flashes.push({ fx: worldMoment('chasmSeals'), pos: vec(at.x, at.y), radius: 150, color: run.color, life: 0.7, maxLife: 0.7 });"
  ],
  [
    "    this.riftWake(run,'faultGate',p);",
    "    this.flashes.push({ fx: worldMoment('fractureRift'), pos: vec(p.x, p.y), radius: 150, color: run.color, life: 1.1, maxLife: 1.1 });"
  ],
  [
    "    this.riftWake(run,run.phase==='fissure'?'faultHush':'faultSink',at);",
    "    this.flashes.push({ fx: worldMoment('fractureFades'), pos: vec(at.x, at.y), radius: 90, color: '#5a3a8a', life: 0.5, maxLife: 0.5 });"
  ],
  [
    "    bumpLedger(this.ledger, 'fracture_chasms_cleared');",
    "    bumpLedger(this.ledger, 'fracture_chasms_cleared');\n    this.flashes.push({ fx: worldMoment('chasmSeals'), pos: vec(at.x, at.y), radius: surge.chasm.radius, color: run.color, life: 0.5, maxLife: 0.5 });"
  ],
  [
    "      this.riftWake(run,'faultTurn',at,angleTo(at,next));",
    ""
  ]
];
exports.buildPlugins=mode=>!mode.endsWith('-before')?[]:[{
  name:'previous-field-objectives',enforce:'pre',
  transform(src,id){
    const file=id.split('?')[0].replaceAll('\\','/');
    const replace=(a,b)=>{
      if(src.split(a).length!==2)throw Error('Baseline changed in '+file+' '+a.slice(0,72));
      src=src.replace(a,()=>b);
    };
    if(!file.includes('/src/'))return;
    src=src.replaceAll('\r\n','\n');
    if(file.endsWith('/src/engine/world.ts'))for(const [a,b] of original)replace(a,b);
    else if(file.endsWith('/src/packages/overlays/fractures.ts'))replace("pkg: 'fractures', visualResolution: true,","pkg: 'fractures',");
    else if(file.endsWith('/src/engine/odyssey.ts'))replace("      // A leader can award cosmetics and a campaign shard on the same tick.\n      // Pick a clear quadrant once, so a fading reward never moves the chart.\n      if (cue.kind === 'victory') {\n        const occupied = this.w.flashes.filter(f => f.arrivalActorId === seat.actor.id && f.life > 0 &&\n          f.fx && witnessMomentGaps.has(f.fx) && f.facing !== undefined);\n        const choices = [facing, facing === -.72 ? -2.42 : -.72, .72, 2.42];\n        facing = choices.find(a => occupied.every(f => Math.cos(a - f.facing!) < .35)) ?? facing;\n      }\n",'');
    else if(file.endsWith('/src/data/odyssey.ts'))replace('    bossFinish: base.bossFinish ?? fallenSign(f.campaignRelic),','');
    else if(file.endsWith('/src/data/puzzles.ts'))for(const form of ['iceLatch','iceLattice'])replace("    solveArt: '"+form+"',",'');
    else if(file.endsWith('/src/render/vis/fieldFinish.ts')){
      const start=src.indexOf('function survey('), end=src.indexOf('function freedLey(');
      if(start<0||end<=start)throw Error('Survey painter moved');
      src=src.slice(0,start)+"function survey(c:Brush,t:number,r:number,circuit:boolean) {\n  const lit=ramp(t,.06,.58), cast=ramp(t,.30,.92), tip=-2.9*r;\n  if(circuit){\n    for(const side of [-1,1]){\n      const x=side*r;\n      thread(c,x,2,x*.24,tip*.48,0,tip*lit,'#96f0ce',2);\n      const dx=side*(r*.4+44*cast),dy=tip+17*cast;\n      thread(c,0,tip,x*2,tip-9*cast,dx,dy,'#75d8c2',2.1);\n      thread(c,0,tip,x*2,tip+5*cast,dx,dy,'#d0ffe0',1.1);\n      oval(c,dx,dy,2.7,1.55,'#e7ffe1');\n    }\n  }else{\n    const angle=-2.45+1.8*cast, reach=11+38*lit;\n    const p=(a:number)=>[Math.cos(a)*reach,tip+Math.sin(a)*reach*.66];\n    panel(c,[0,tip,...p(angle-.40),...p(angle-.18),...p(angle)],'rgba(132,210,244,.24)','rgba(176,236,255,.40)',.7);\n    line(c,[0,tip,...p(angle)],'#dcf7ff',1.8);\n    for(const bearing of [-2.34,-1.63,-.85]){\n      if(bearing>angle)continue;\n      const [x,y]=p(bearing);\n      line(c,[x-3,y,x,y-3,x+3,y,x,y+3,x-3,y],'#c6edff',1.3);\n    }\n  }\n}\n"+src.slice(end);
    }else return;
    return src;
  }
}];

exports.inspectBatches=(win,dir,refresh)=>{
 const selected=process.env.POPUP_REVIEW_CASE?.split(',');
 return batch.captureEncounters(win,dir,refresh,process.argv.includes('--riftwake-before'),cases.filter(c=>!selected||selected.includes(c.id)),encounter);
};
