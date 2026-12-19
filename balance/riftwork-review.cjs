// Original and revised clients enter the same seeded ground and invoke the same native event runtime.
const batch=require('./combat-popup-batch.cjs'),prior=require('./faction-entrance-review.cjs');
exports.entry=prior.entry+`
import {DEMON_INVASION as reviewInvasion} from './packages/defs/demonInvasion';
window.makeInvasionReviewField=(dimension)=>reviewInvasion.world.overlay({seed:76209,dimension,biomeSeed:1,gate:()=>({active:false,share:1,pressure:1,ignitionMul:0,severityMul:1,concurrencyMul:1})});
`;
exports.buildPlugins=require('./reinforcement-review.cjs').buildPlugins;
const forms = [
  ['imp_incursion', 'steppe', 'Imp Incursion'],
  ['hell_host', 'foundry', 'Hell-Host'],
  ['flame_tide', 'river', 'Flame Tide'],
  ['balor_rite', 'sanctum', 'Balor’s Rite'],
];
const cases = [];
function addCase(key, kind, index, rank, extra = {}) {
  const [type, form, label] = forms[index];
  cases.push({id: 'riftwork-' + key, kind, type, form, rank, label, ...extra});
}
forms.forEach(([, form], rank) => {
  for (const kind of ['erupt', 'occupied', 'repel', 'threshold']) {
    addCase(form + '-' + kind, kind, rank, rank);
  }
});
const marshals = [
  ['surtash', 2], ['vormaul', 1], ['morgrath', 0], ['vethriss', 3],
  ['ozrimoth', 3], ['nyxara', 0], ['bhorog', 1], ['molochai', 2],
];
marshals.forEach(([lord, index], i) => {
  for (const kind of ['erupt', 'occupied']) {
    addCase(lord + '-' + kind, kind, index, (i + 1) % 4, {lord});
  }
});
addCase('underworld-repel', 'repel', 3, 2, {fixture: 'below'});
addCase('crossing-storms', 'occupied', 0, 0, {fixture: 'rim'});
addCase('overlapping-seats', 'repel', 1, 3, {fixture: 'overlap'});
addCase('stranded-champion', 'repel', 2, 1, {fixture: 'stale'});
function encounter({id,kind,type,form,rank,label,lord,fixture,before}){
  const {makeSimWorld,seedGlobalRandom,SKILLS,makeSkillInstance}=window.familyReview;
  const {camera,originalCaption,arenaStage}=window.pairedCombat;
  const restore=seedGlobalRandom(765807),r=__game.renderer,settings=__game.settings(),ctx=document.getElementById('game').getContext('2d'),fill=ctx.fillText;
  const saved=[settings.floatKinds,settings.noticeChannels,settings.rewardLabelAvoidance],check=(v,s)=>{if(!v)throw Error(id+' '+s);};
  try{
    const w=makeSimWorld('warrior',3991),p=w.player;p.invulnerable=true;w.clientActionHook=()=>{};
    for(let i=0;i<44;i++)w.grantXp(w.meta.xpNeeded-w.meta.xp);
    if(fixture==='below')w.enterUnderworld();
    else check(w.devMintTileset('meadow',0,16,{seed:773311}),'no test ground');
    w.update(1/60);
    const z=w.zone,dim=z.dimension??'surface';
    const makeField=(d)=>{
      const f=window.makeInvasionReviewField(d);
      f.dimension=d;
      if(d==='surface')w.sim.demonField=f;
      w.sim.overlays=w.sim.overlays.filter(o=>!(o.id==='demon_invasion'&&(o.dimension??'surface')===d));w.sim.overlays.push(f);
      return f;
    };
    const field=makeField(dim),surface=dim!=='surface'?makeField('surface'):field,cfg=field.surge();
    const at=arenaStage(w),gateAt=w.clearTransitSpot(w.clampPos({x:at.x+93,y:at.y+66},30));
    const delta=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
    const approach=kind==='erupt'||kind==='occupied';
    p.pos=w.findFreeSpot({x:at.x-(approach?168:90),y:at.y+28},p.radius);
    w.farPoint=(d)=>d===420?{...gateAt}:{...at};
    const hold=w.zoneRuntimes.find(s=>s.id==='demon_invasion');
    hold.reset();const native=w.spawnEpicenter.bind(w);let allow=false;
    w.spawnEpicenter=(...args)=>{if(allow)native(...args);};
    const row=(key,t,lev,zid=z.id)=>({id:key,typeId:t,coord:{...z.map},anchorZoneId:z.id,zoneId:zid,age:cfg.stages[lev].atSeconds+.1,radius:150,minted:true,lordId:null});
    const owner={...row('review-primary',type,rank),lordId:lord??null},other=row('review-neighbour','flame_tide',fixture==='rim'?3:0,fixture==='rim'?'other-zone':z.id);
    const place=rows=>{field.restore({invasions:rows,seq:30});field.update(.001,w.devOverlayView());};
    const cueKey=beat=>'world:riftwork_'+form+'_'+beat,live=kind==='erupt',gate=kind==='threshold';
    const opening=fixture==='rim'?[owner,other]:[owner];
    place(approach?[]:opening);if(dim!=='surface')surface.restore({invasions:[],seq:9});
    const xstage=cfg.types.find(t=>t.id===type),sender=lord?window.entryReview.entryLord(lord):null;
    const sourceCaption=live?xstage.label+' ERUPTS — '+(sender?sender.short+"'s marshal":'the Balor')+' descends in a storm of fire!':
      sender?xstage.label+' — '+sender.short+', '+sender.epithet+', sends his marshal!':xstage.label+' — the Balor holds court!';
    let target;
    function spawn(){allow=true;hold.enter(z,live);allow=false;target=w.actors.find(a=>a.tag==='balor_epicenter'&&!a.dead);}
    if(!approach){
      spawn();check(target,'no champion to challenge');
      for(let i=0;i<160;i++)w.update(1/60);
      check(!target.untargetable&&!target.dead,'champion not ready');
      if(fixture==='overlap')place([other,owner]);
      if(fixture==='stale')place([other]);
      if(gate){w.maybeOpenDemonPortal();check(w.demonPortalsView().some(g=>g.invId===owner.id),'no usable gate');
        if(!before)check(window.roadReview.roadSnapshot(w,0).demonGates.some(g=>g.invId===owner.id&&g.form===form),'wrong network gate');}
    }
    const stageMul=cfg.stages[rank].rewardMul;
    const oldMul=fixture==='below'||fixture==='overlap'||fixture==='stale'?1:stageMul;
    const caption=approach?sourceCaption:'The invasion is broken! (×'+oldMul.toFixed(1)+' spoils)';
    const quiet=fixture==='rim',spoken=[],originalNotice=w.notice.bind(w),originalText=w.text.bind(w),ink=new Set();
    w.notice=(...args)=>{spoken.push(args[0]);return originalNotice(...args);};w.text=(...args)=>{spoken.push(args[1]);return originalText(...args);};
    w.texts=[];w.notices=[];w.flashes=[];
    ctx.fillText=function(s,...a){ink.add(s);return fill.call(this,s,...a);};
    settings.floatKinds=Object.fromEntries(window.popupBatch.floatKinds().map(k=>[k.id,before]));
    settings.noticeChannels=Object.fromEntries(['events','world','war','civic'].map(k=>[k,before]));settings.rewardLabelAvoidance=true;
    const cam=camera(w,r,before,480,300,false),tiles=[],frames=[],birth=24;
    const title=({erupt:'The host erupts',occupied:'The champion holds ground',repel:'The champion falls',threshold:'The passage closes'})[kind];
    const notes={steppe:['Imp claws rake up through the scorched track in quick succession.','Imp spoor and ragged standards mark the held ground.','The ash funnels cave in and their pennants sag.','The fanged burrow sinks into a pair of splayed tusks, then settles into the earth.'],
      foundry:['Riveted rails rise and a furnace press drives home.','The glowing jaws work between two iron guide rails.','The press slumps off its guides and the furnace cools.','Iron shutters travel along rails across the passage.'],
      river:['A tongue of lava flows between two uneven basalt banks.','The advancing crust splits, exposing a current beneath the occupied ground.','The flow recedes, stranding islands of cooling basalt.','Opposing banks of cooling basalt meet over the opening.'],
      sanctum:['Cut stone leaves lift and the binding threads catch light in sequence.','Four low seals hold a taut weave of scarlet bindings.','The threads snap and the seal leaves sink in sequence.','The broken bindings draw back as the four seal leaves come to rest.']};
    const note=fixture==='stale'?'The stranded champion falls. The other invasion keeps its storm and pays no repel bounty.':notes[form][['erupt','occupied','repel','threshold'].indexOf(kind)];
    const markers=[{label:title,seconds:birth/60}],hit=makeSkillInstance(SKILLS.cleave,1);
    const focus=gate?{...gateAt}:{...at},playerMark={...p.pos};let original,observed=false,guided=false,identified=false,mirrored=false;
    const prev=w.ledger.demon_invasions_repelled??0;
    const rewardLine=xstage.label+' repelled (×'+stageMul.toFixed(1)+' spoils).';
    for(let tick=0;tick<=210;tick++){
      const seed=seedGlobalRandom(66267+tick);
      try{
        if(tick===birth){
          if(approach){place(opening);spawn();if(!(quiet&&before)){
            check(target?.defId===(sender?.marshal??cfg.portal.champion.monsterId),'wrong champion');
            const group=w.actors.filter(a=>!a.dead&&a.faction===target.faction&&delta(a.pos,at)<130);
            check(group.length>=6,'honor guard missing');
            if(!before){const arrival=w.emergeOf(target);identified=arrival?.spec.art===(sender?.entrances?.front??'pitBrand')&&!arrival.held&&!target.untargetable;}
          }else check(!target,'old rim did not mask the epicenter');
          }else{
            for(let j=0;j<12&&!target.dead;j++)w.resolveHit(p,hit,target,1,0,{physical:target.maxLife()*200},true);
            check(target.dead&&delta(target.pos,at)<70,'kill outside the matched frame');
            const active=field.peek().map(i=>i.id);
            const credited=(before||fixture!=='stale');
            check((w.ledger.demon_invasions_repelled??0)===prev+Number(credited),'repel bounty');
            if(fixture==='stale')check(active.includes(other.id)===!before,'stale champion resolved new invasion');
            else if(fixture==='overlap')check(active.includes(owner.id)===before&&active.includes(other.id)===!before,'wrong overlapping seat');
            else check(active.includes(owner.id)===(fixture==='below'&&before),'wrong dimension or owner');
            if(!before&&credited)check(w.newsLog.some(e=>e.text===rewardLine),'incorrect stage bounty');
            if(gate)w.maybeOpenDemonPortal();
          }
        }
        if(tick>=birth&&!before){
          const f=w.flashes.find(k=>k.fx===cueKey(kind));
          if(f){
            observed=true;const position=gate?gateAt:approach?at:target.pos;
            check(delta(f.pos,position)<1,'wrong effect position');
            if(!mirrored)mirrored=window.roadReview.roadSnapshot(w,1).flashes.some(k=>k.fx===f.fx&&k.color===f.color);
          }
          if(approach){const b=w.flashes.find(k=>k.fx===cueKey('bearing'));if(b&&Math.cos(b.facing-Math.atan2(at.y-b.pos.y,at.x-b.pos.x))>.99)guided=true;}
        }
        for(const a of w.actors)if(a!==p&&!a.dead)window.popupBatch.updateAI(a,w,1/60);w.update(1/60);
      }finally{seed();}
      if(tick%3)continue;
      let center=focus,span=gate?180:230;
      if(approach){
        const s=Math.min(1,Math.max(0,(tick-birth-14)/44)),k=s*s*(3-2*s);
        center={x:at.x+(playerMark.x-at.x)*.55*(1-k),y:at.y+(playerMark.y-at.y)*.55*(1-k)+6};span=345-100*k;
      }
      r.worldOnly=false;r.directorCinematic=false;r.setBaseZoom(2);ink.clear();
      const stable=seedGlobalRandom(11794+tick);let tile;try{tile=cam.render(center,span);}finally{stable();}
      if(before&&!quiet&&spoken.includes(caption)){
        originalCaption(r,settings,w,tile,center,span,live||!approach,caption,ink);
        if(ink.has(caption)&&!original)original=cam.still('Original combat notice',caption,tile);
      }
      if(before&&quiet&&tick===birth+33)original=cam.still('Original encounter','The neighboring storm masks the local epicenter.',tile);
      if(!before)check(!ink.has(caption)&&!w.texts.some(x=>!x.kind&&ink.has(x.text)),'combat text painted: '+w.texts.filter(x=>!x.kind&&ink.has(x.text)).map(x=>x.text));
      tiles.push({tile});if([0,45,81,126,204].includes(tick))frames.push(cam.still(({0:'Before',45:'First movement',81:'Taking shape',126:'Settling',204:'Aftermath'})[tick],note,tile));
    }
    if(gate){check(w.demonPortalsView().some(g=>g.invId===owner.id)===before,'gate lingered or was removed early');
      if(!before)check(!(window.roadReview.roadSnapshot(w,2).demonGates??[]).some(g=>g.invId===owner.id),'removed gate still replicated');}
    if(before)check(original,'old encounter not captured: '+spoken);
    else{
      if(fixture==='stale')check(!observed&&!w.newsLog.some(e=>e.text===rewardLine),'false victory cue');
      else check(observed&&mirrored,'missing effect or co-op snapshot');
      if(approach)check(identified&&guided,'sender identity or direction missing '+identified+'/'+guided);
      check(!spoken.includes(caption)&&!w.flashes.some(k=>k.fx===cueKey(kind)),'old notice or lingering cue');
    }
    const motion=cam.pack(tiles,markers),pairing={zone:z.id,at,gateAt,playerMark,focus,birth,kind,rank,type,...(lord?{lord}:{}),...(fixture?{fixture}:{})};
    if(before)return {id,paired:true,pairing,motion,original};
    const sites=[approach?{file:'src/engine/world.ts',line:live?20230:20232}:{file:'src/packages/defs/demonInvasion.ts',line:227}];
    const details={below:'Underworld repel',rim:'An epicenter inside another storm',overlap:'Two invasions on the same ground',stale:'A stranded champion'};
    return {id,paired:true,pairing,motion,frames,defaultFrame:2,name:'Demon Invasions · '+(sender?sender.short+' · ':'')+label+' · '+(details[fixture]??title),
      note,previousCaption:quiet?undefined:caption,originalDescription:quiet?'The same ground with its epicenter masked.':undefined,recordedAt:sites,archiveSites:sites,archiveOwner:id};
  }finally{ctx.fillText=fill;[settings.floatKinds,settings.noticeChannels,settings.rewardLabelAvoidance]=saved;restore();}
}
exports.inspectBatches=(win,base,refresh)=>{
  const ids=process.env.POPUP_REVIEW_CASE?.split(',');
  return batch.captureEncounters(win,base,refresh,process.argv.includes('--riftwork-before'),cases.filter(c=>!ids||ids.includes(c.id)),encounter);
};
