// Paired captures of the gate and its interaction post on the three authored harbor plans.
const batch=require('./combat-popup-batch.cjs'),prior=require('./quay-review.cjs');
exports.buildPlugins=prior.buildPlugins;
exports.entry=prior.entry+`
import {holdRestoreCost as harborRepairCost} from './data/harborholds';
window.harborRepairCost=harborRepairCost;`;
const stages={
 call:['At the muster horn','A brass horn hangs in its cradle. The mouth of the horn sends three short calls toward the approach.'],
 trail:['Finding the horn','A length of the harbor’s ground tackle pays out toward the actual muster post from the defender’s approach.'],
 bar:['Barred from the quay','The fastenings take the strain across the sealed gate as the party lands outside.'],
 ash:['Returning to ashes','The fastening hangs broken between scorched ends. Ash drifts out of the damaged joint.'],
 siege:['Siege returns','Boarding hooks dig into the two flanks of the entrance as the camp watch takes its positions.'],
 burn:['The walls are overrun','A line of embers catches the fastenings. The two ends part as the harbor falls.'],
 refuse:['An insufficient purse','The offered essence falls short of the counterweight. It slides back to the purse and the repair stays unpaid.'],
 restore:['Paying for the repairs','Essence moves from an open purse to the fitting as the damaged joint is drawn tight.'],
 rebuild:['The town rebuilds','A marlinspike splices the landing’s rope. Riveting blows seat the harbor town’s master link or the freeport’s boom plate. The repaired harbor still needs defending.'],
};
const cases=Object.entries({landing:'hawser',harbortown:'chain',freeport:'boom'}).flatMap(([port,rig])=>Object.entries(stages).map(([mode,[label,note]])=>({port,rig,mode,label,note,id:'harbor-gate-'+port+'-'+mode})));
for(const parent of [...cases].filter(c=>['burn','siege','rebuild'].includes(c.mode))){
  const note={burn:'A length of scorched gate tackle parts on the side of the defender facing the fallen harbor.',
    siege:'A boarding hook takes hold and draws its line toward the harbor now under siege.',
    rebuild:'The two ends of the matching tackle are spliced on the side facing the rebuilt harbor.'}[parent.mode];
  cases.push({...parent,id:parent.id+'-distant',label:parent.label+' · distant defender',remote:true,note});
}
for(const parent of [...cases].filter(c=>c.mode==='refuse')){
  cases.push({...parent,id:parent.id+'-empty',empty:true,label:'An empty purse',note:'Only the fixed counterweight tips the scale. No essence changes hands.'});
}
function encounter({id,port,rig,mode,label,note,before,remote=false,empty=false}){
  const {makeSimWorld,seedGlobalRandom}=window.familyReview;
  const {HOLD_CLASSES,HOLD_COMPOSITIONS,mintHoldState,holdGateDoor,holdStructureIn,holdGateApron}=window.harborCourse;
  const r=__game.renderer,settings=__game.settings(),ctx=document.getElementById('game').getContext('2d'),fill=ctx.fillText;
  const previous=[settings.floatKinds,settings.noticeChannels,r.worldOnly,r.directorCinematic],restoreRng=seedGlobalRandom(84233);
  const check=(ok,msg)=>{if(!ok)throw Error(id+' '+msg);};
  try{
    const w=makeSimWorld('warrior',34791),p=w.player,home=w.zone.id,cls=HOLD_CLASSES[port];p.invulnerable=true;
    const arrival=mode==='bar'||mode==='ash',entry=arrival||mode==='call'||mode==='trail';
    const pay=mode==='restore'||mode==='refuse',initial=mode==='ash'||pay||mode==='rebuild'?'fallen':mode==='siege'?'open':'besieged';
    let gate,z;
    for(const seed of [43557,9199,550631,7742]){
      const zid=w.devMintTileset('grassland',0,8,{seed});check(zid,'mint failed');w.loadZone(home);z=w.zoneMap[zid];
      z.compositions=[{composition:HOLD_COMPOSITIONS[port],chance:1}];z.harborhold={...mintHoldState(cls),state:initial};z.portTier='haven';
      w.zoneMemory.delete(zid);w.loadZone(zid);const structure=holdStructureIn(w.structures,cls.structure);gate=structure&&holdGateDoor(structure);if(gate)break;
    }
    check(gate,'missing town plan');const zId=z.id,hold=z.harborhold,price=window.harborRepairCost(cls,z.level);
    const gateAt={...gate.pos},normal={...gate.normal},apron=holdGateApron(gate,64),horn=()=>w.doodads.find(d=>d.kind==='muster_horn');
    check(horn(),'missing horn');const post={...horn().pos};
    if(arrival){
      const qId=w.devMintTileset('grassland',0,8,{seed:332371,layoutType:'harborcove'});check(qId,'paired quay missing');
      const q=w.zoneMap[qId];q.kind='port';q.holdAnchor=zId;z.holdPort=qId;w.notarizeRoad(q,z);
      const road=z.exits.find(e=>e.to===qId);check(road,'paired road missing');road.lock='harborhold';
    }
    const primary=mode==='call'?post:gateAt;
    const near=(a,dx,dy)=>w.findFreeSpot(w.clampPos({x:a.x+dx,y:a.y+dy},p.radius),p.radius);
    if(!entry){
      p.pos=near(gateAt,normal.x*40+26,normal.y*40);w.zoneEnteredAt=w.time-8;
      if(mode==='siege'){check(gate.door.open,'gate not open before resiege');hold.siegeAt=1e9;}
      if(mode==='burn')hold.fallAt=1e9;
      if(mode==='rebuild')hold.rebuildAt=1e9;
      if(pay){for(const k of Object.keys(w.meta.essences))w.meta.essences[k]=0;w.meta.essences.coarse=mode==='restore'?price+13:empty?0:price-1;}
      if(remote){
        const pts=[0,1.57,3.14,4.71].map(a=>near(gateAt,440*Math.cos(a),440*Math.sin(a)));
        p.pos=pts.reduce((a,b)=>Math.hypot(a.x-gateAt.x,a.y-gateAt.y)>Math.hypot(b.x-gateAt.x,b.y-gateAt.y)?a:b);
        check(Math.hypot(p.pos.x-gateAt.x,p.pos.y-gateAt.y)>300,'too close for distant view');
      }
      for(let j=0;j<30;j++)w.update(1/60);
    }
    const caption=({call:z.name+' stands besieged — sound the horn at the gate to break it',trail:z.name+' stands besieged — sound the horn at the gate to break it',
      bar:'the garrison bars the causeway behind you — sound the horn to break the siege',ash:'the garrison bars the causeway behind you — sound the horn to break the siege',
      siege:z.name+' is besieged — sound the horn!',burn:'the siege overruns the walls — the harbor burns',
      refuse:'the restoration asks essence worth '+price+' — beyond your carry',restore:z.name+' is raised from its ashes — break the siege to open its gates',rebuild:z.name+' stands rebuilt — and besieged anew'})[mode];
    const isNotice=['call','trail','siege','restore','rebuild'].includes(mode);
    settings.floatKinds=Object.fromEntries(window.popupBatch.floatKinds().map(k=>[k.id,before]));
    settings.noticeChannels=Object.fromEntries(['world','war','civic','events'].map(k=>[k,before]));
    const emitted=[],ink=new Set(),say=w.text.bind(w),notice=w.notice.bind(w);w.text=(...a)=>{emitted.push(a[1]);return say(...a);};w.notice=(...a)=>{emitted.push(a[0]);return notice(...a);};
    ctx.fillText=function(s,...args){ink.add(s);return fill.call(this,s,...args);};w.texts=[];w.notices=[];w.flashes=[];
    const key='world:harborGate_'+rig+'_'+(remote?mode+'Bearing':mode),cam=window.pairedCombat.camera(w,r,before,480,300,false),tiles=[],frames=[];
    const born=entry?0:18;let point,focus,original;
    for(let i=0;i<=174;i++){
      const reset=seedGlobalRandom(77071+i);
      try{
        if(i===born){
          if(entry){
            if(!arrival)w.loadZone(home);
            // Stage a close road arrival for the horn shot. The distant road and quay shots use
            // their own loadZone landing. Boot, signal dispatch and state all remain native.
            const boot=w.bootHarborhold.bind(w);
            if(mode==='call')w.bootHarborhold=def=>{if(def.id===zId)p.pos=near(post,38,11);return boot(def);};
            try{w.loadZone(zId,arrival?z.holdPort:home);}finally{w.bootHarborhold=boot;}
            gate=holdGateDoor(holdStructureIn(w.structures,cls.structure));
            check(gate&&!gate.door.open,'arrival gate open');check(horn(),'no post on return');
            if(arrival){const exit=w.exits.find(e=>e.to===z.holdPort);check(exit&&w.isExitLocked(exit),'barred quay not locked');check(Math.hypot(p.pos.x-gateAt.x,p.pos.y-gateAt.y)<240,'wrong party landing');}
            if(mode==='trail')check(Math.hypot(p.pos.x-post.x,p.pos.y-post.y)>180,'road entrance too close');
          }else if(pay){w.buyHoldRestore();check(w.mortalValueOf()===(mode==='restore'?13:empty?0:price-1),'wrong wallet');}
          else {w.holdSweepAt=w.time;if(mode==='burn')hold.fallAt=w.time;else if(mode==='siege')hold.siegeAt=w.time;else hold.rebuildAt=w.time;w.updateHarborholds();}
          const expected=mode==='burn'||mode==='refuse'||mode==='ash'?'fallen':'besieged';
          check(w.zone.harborhold.state===expected,'wrong state '+w.zone.harborhold.state);
          if(mode==='burn')check(!gate.door.open&&hold.falls&&hold.rebuildAt>w.time,'missing aftermath');
          if(mode==='siege')check(gate.door.open,'resealed under the player');
          if(pay||mode==='rebuild')check(!gate.door.open,'repair incorrectly opened the port');
          const source=remote||mode==='trail'||mode==='refuse'?p.pos:mode==='call'?horn().pos:gateAt;
          point={...source};
          if(!before){
            const cues=w.flashes.filter(f=>f.fx===key);check(cues.length===1,'missing or duplicate '+key+' '+w.flashes.map(f=>f.fx));const f=cues[0];
            const d=Math.hypot(f.pos.x-source.x,f.pos.y-source.y);check(remote||mode==='trail'||mode==='refuse'?d>15&&d<60:d<2,'misplaced cue '+d);
            if(remote)check(Math.cos(f.facing-Math.atan2(gateAt.y-p.pos.y,gateAt.x-p.pos.x))>.98,'incorrect distant bearing');
            if(mode==='trail')check(Math.cos(f.facing-Math.atan2(post.y-p.pos.y,post.x-p.pos.x))>.98,'wrong shore bearing');
            const copy=window.roadReview.roadSnapshot(w,1).flashes.find(s=>s.fx===key);check(copy&&copy.recoveryCueTier===f.recoveryCueTier,'signal absent on wire');
            if(arrival)check(!w.flashes.some(f=>f.fx?.endsWith('_call')),'double call at disembarkation');
            if(mode==='refuse')check(Math.hypot(f.pos.x-horn().pos.x,f.pos.y-horn().pos.y)>horn().radius+13,'scale overlaps the muster post');
            if(mode==='refuse')check(Math.abs(f.harborOffer-(empty?0:(price-1)/price))<.001&&copy.harborOffer===f.harborOffer,'wrong amount on scale');
            if(mode==='refuse')check(!w.flashes.some(f=>f.fx?.endsWith('_restore')),'false payment');
          }
        }
        for(const a of w.actors)if(a!==p&&!a.dead&&a.tag==='hold_camp')window.popupBatch.updateAI(a,w,1/60);
        w.update(1/60);
      }finally{reset();}
      if(i%3)continue;
      if(!focus||i===born){const source=point??(remote||mode==='refuse'?p.pos:primary);
        if(remote||mode==='trail'){
          const target=remote?gateAt:post,angle=Math.atan2(target.y-source.y,target.x-source.x);
          focus={x:source.x+19*Math.cos(angle),y:source.y+19*Math.sin(angle)};
        }else focus={x:source.x,y:source.y+(mode==='refuse'||mode==='call'?0:8)};
      }
      const span=remote||mode==='call'||mode==='refuse'||mode==='trail'?166:235;
      r.worldOnly=true;r.directorCinematic=false;r.setBaseZoom(2);ink.clear();
      const rows=w.texts;if(before)w.texts=rows.filter(t=>t.text!==caption);
      let tile;try{tile=cam.render(focus,span);}finally{w.texts=rows;}
      if(before&&emitted.includes(caption)){
        window.pairedCombat.originalCaption(r,settings,w,tile,focus,span,isNotice,caption,ink);
        if(!original&&ink.has(caption))original=cam.still('Original announcement',caption,tile);
      }
      if(!before)check(!emitted.includes(caption)&&!ink.has(caption),'retired words visible');
      if([0,30,63,105,174].includes(i))frames.push(cam.still(({0:'At the harbor',30:'First movement',63:'The fastening',105:'Follow-through',174:'Aftermath'})[i],note,tile));tiles.push({tile});
    }
    check(point&&(before?!!original:!w.flashes.some(f=>f.fx===key)),'missing original or signal did not retire '+emitted);
    const sites=({call:[28325],trail:[28325],bar:[28303],ash:[28303],siege:[28925],burn:[28864,28934],refuse:[28880],restore:[28889],rebuild:[28910]})[mode].map(line=>({file:'src/engine/world.ts',line}));
    const motion=cam.pack(tiles,[{label,seconds:born/60}]),pairing={port,mode,gateAt,post,normal,point,focus,price,seed:z.seed};
    if(before)return {id,paired:true,pairing,original,motion};
    return {id,paired:true,pairing,motion,frames,defaultFrame:2,previousCaption:caption,name:cls.label+' · '+label,note,archiveOwner:id,archiveSites:sites,recordedAt:sites};
  }finally{ctx.fillText=fill;[settings.floatKinds,settings.noticeChannels,r.worldOnly,r.directorCinematic]=previous;restoreRng();}
}
exports.inspectBatches=(win,base,refresh)=>{
  const allow=process.env.POPUP_REVIEW_CASE?.split(','),selected=cases.filter(c=>!allow||allow.includes(c.id));if(!selected.length)throw Error('No matching harbor gate');
  return batch.captureEncounters(win,base,refresh,process.argv.includes('--harbor-gates-before'),selected,encounter);
};
