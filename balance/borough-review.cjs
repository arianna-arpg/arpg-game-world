// Matched native game replays for the borough siege and its arming interactions.
const batch=require('./combat-popup-batch.cjs'), previous=require('./reinforcement-review.cjs');
exports.buildPlugins=previous.buildPlugins;
exports.entry=previous.entry+`
import { allEncounterSpecs } from './packages/registry';
import { rollItem } from './engine/itemgen';
import { BASE_LIST } from './data/itembases';
import { ESSENCES } from './data/essences';
window.boroughReview={def:()=>allEncounterSpecs().find(d=>d.borough),rollItem,bases:BASE_LIST,ess:ESSENCES};`;
const phases=['muster','assault','held','lost'];
const cases=['hamlet','village','borough'].flatMap((scale,rank)=>phases.map(stage=>({id:'borough-'+scale+'-'+stage,rank,stage})));
cases.push({id:'borough-arming-approach',stage:'approach',rank:0});
for(const slot of ['helmet','chest','legs','gloves','boots','belt','amulet','ring'])cases.push({id:'borough-gift-'+slot,stage:'gift',slot,rank:0});
for(const tint of ['coarse','glimmering','brilliant','pristine'])for(const n of ['first','last'])cases.push({id:'borough-'+tint+'-'+n,stage:'essence',tint,full:n==='last',rank:0});
for(const stage of ['locked','packFull','sated','short'])cases.push({id:'borough-refusal-'+stage.toLowerCase(),stage,rank:0});
function encounter({id,rank,stage,slot,tint='brilliant',full=false,before}){
  const {makeSimWorld,seedGlobalRandom}=window.familyReview,lib=window.boroughReview;
  const seed=82463+rank*37,restore=seedGlobalRandom(seed),settings=__game.settings(),r=__game.renderer;
  const saved=[settings.floatKinds,settings.noticeChannels],ctx=document.getElementById('game').getContext('2d'),native=ctx.fillText;
  const check=(ok,msg)=>{if(!ok)throw Error(id+' '+msg);};
  try{
    const w=makeSimWorld('warrior',seed),p=w.player;
    for(let i=1;i<12;i++)w.grantXp(w.meta.xpNeeded-w.meta.xp);
    w.loadZone('crossroads');p.invulnerable=true;
    // Keep a native pack alive away from the camp so entering our shot cannot complete the zone.
    const resident=w.actors.find(a=>a.team==='enemy'&&!a.dead);
    check(resident,'no resident pack');w.actors=[p,resident];w.encounters=[];
    // Record the native host actions without saving this fixture to a character slot.
    w.clientActionHook=()=>{};
    const at=window.pairedCombat.clearing(w,p,96,[],stage==='assault'?515:0),def=lib.def(),spec=def.borough,scale=def.scales[rank];
    const e={def,scale,pos:{...at},phase:'dormant',radius:scale.startRadius,timer:0,maxTimer:0,spawnTimer:0,kills:0,bonusUsed:0,spawned:new Set()};
    w.encounters.push(e);w.materializeBorough(e);w.markDoodadsChanged();
    const folk=w.boroughFolkAlive(e),f=folk[0],nFolk=folk.length;
    const personal=!['muster','assault','held','lost'].includes(stage);
    const stand={x:at.x-94,y:at.y+19},outside={x:at.x-spec.muster.discoverRadius-28,y:at.y};
    p.pos=stage==='muster'?outside:stand;
    if(stage!=='muster'){w.update(1/60);check(e.phase==='open','muster not reached');}
    if(stage==='assault'){
      e.timer=.38;
      // Pin the wave's entry jitter independently of earlier ambient draws in
      // the two historical builds. The native director still chooses and spawns it.
      const spawn=w.spawnBoroughWave.bind(w);let wave=0;
      w.spawnBoroughWave=(enc,count)=>{const end=seedGlobalRandom(seed+731+wave++);try{return spawn(enc,count);}finally{end();}};
    }
    if(stage==='held'||stage==='lost'){
      e.timer=.02;for(let i=0;i<100;i++)w.update(1/60);
      check(e.bo.stage==='assault' && e.spawned.size>0,'no native raid');
      if(stage==='held'){e.timer=.01;w.update(1/60);check(e.bo.stage==='grace','no grace');e.bo.graceUntil=w.time+.4;}
    }
    if(personal)p.pos=stage==='approach'?{x:f.pos.x-180,y:f.pos.y}:{x:f.pos.x-27,y:f.pos.y+17};
    // Place the donors near the recipient and keep the original pack and dressing in shot.
    const pkg=spec.arming.essence[tint],wallet=w.localSeat.meta.essences;
    const makeItem=()=>{
      const base=lib.bases.find(b=>b.category===(slot??'helmet')&&!b.mi && !b.relicKey);
      const item=lib.rollItem({baseId:base.id,ilvl:15,rarity:'common',rng:()=>.48});
      w.localSeat.meta.items.push(item);return item;
    };
    let item;const arms=()=>w.boroughArmView(f.id),ess=()=>w.armFolkWithEssence(f.id,tint),gift=it=>w.armFolkWithItem(f.id,it.uid);
    if(stage==='gift'||stage==='locked'||stage==='packFull')item=makeItem();
    if(stage==='locked')item.locked=true;
    if(stage==='packFull')for(let i=0;i<spec.arming.maxGifts;i++)check(gift(makeItem()),'could not fill gear');
    if(stage==='essence'||stage==='sated'||stage==='short'){
      wallet[tint]=pkg.cost*(pkg.maxStacks+2);
      const count=stage==='sated'?pkg.maxStacks:full?pkg.maxStacks-1:0;
      for(let i=0;i<count;i++)check(ess(),'could not apply setup essence');
      if(stage==='short')wallet[tint]=0;
    }
    // The advance occurs during muster, away from the assault clock; settle setup flourishes.
    if(personal&&stage!=='approach')for(let i=0;i<111;i++)w.update(1/60);
    const cap=stage==='gift'?f.name+' takes up '+item.name+'!':stage==='essence'?lib.ess[tint].glyph+' '+f.name+' strengthens!':
      stage==='locked'?'that piece is locked':stage==='packFull'?f.name+' carries all they can':stage==='sated'?f.name+' can hold no more '+lib.ess[tint].label:
      stage==='short'?'needs '+pkg.cost+'× '+lib.ess[tint].label:stage==='approach'?f.name:spec.text[({muster:'found',assault:'assault',held:'held',lost:'lost'})[stage]];
    const labels={muster:'The settlement musters',assault:'The raid begins',held:'The road opens',lost:'The last hearth goes out',
      approach:'Offer equipment',gift:'Receive '+(item?.name??''),essence:lib.ess[tint].label+(full?' · final stack':' · first stack'),
      locked:'A locked gift',packFull:'The pack is full',sated:'The essence channel is full',short:'An empty essence pouch'};
    const site=({muster:10062,assault:10076,held:10141,lost:10141,approach:10258,gift:10352,essence:10384,locked:10326,packFull:10334,sated:10374,short:24881})[stage];
    const sites=[{file:'src/engine/world.ts',line:site}];
    if(!personal)sites.push({file:'src/packages/defs/borough.ts',line:({muster:169,assault:170,held:171,lost:172})[stage]});
    if(stage==='gift'||stage==='essence'&&!full)sites.push({file:'src/engine/world.ts',line:10285});
    const notes={muster:'The villagers become vulnerable and their preparation clock starts.',assault:'The raid timer starts and its first wave enters after the warning.',
      held:'The surviving villagers take the road to Lastlight.',lost:'The last villager falls. No refugees leave.',approach:'The arming dwell selects a living villager and opens their equipment panel.',
      gift:'The donated item leaves the bag and its modifiers go onto this villager.',essence:pkg.label+' · '+(full?pkg.maxStacks:1)+' of '+pkg.maxStacks+' applications.',
      locked:'The lock holds. The item stays with the donor.',packFull:'All gear spaces remain occupied. The offered item stays in the bag.',
      sated:'The filled channel turns the offering back without spending essence.',short:'The donor lacks the essence for this application.'};
    const expect=stage==='essence'?tint:stage,focus=personal?f.pos:at,aim={x:focus.x+(personal?-5:9),y:focus.y-8};
    const cam=window.pairedCombat.camera(w,r,before,480,300,false),pre=[],tiles=[],seen=[],painted=new Set(),frames=[];
    let raider, waveTick=-1, receipt=false;
    const wavePath=[];let campFrame;
    w.texts=[];w.notices=[];const say=w.text.bind(w);w.text=(...args)=>{seen.push(args[1]);return say(...args);};
    ctx.fillText=function(t,...args){painted.add(t);return native.call(this,t,...args);};
    settings.floatKinds=Object.fromEntries(window.popupBatch.floatKinds().map(k=>[k.id,before]));
    settings.noticeChannels=Object.fromEntries(['events','world','war','civic'].map(k=>[k,before]));
    r.worldOnly=false;r.directorCinematic=false;let birth=-1,original,proof=false,acted=false;
    const funds=wallet[tint],priorGifts=arms()?.gifts,priorStacks=arms()?.stacks[tint]??0;
    for(let tick=0;tick<225;tick++){
      if(tick===21){
        if(stage==='muster')p.pos={...stand};
        if(stage==='approach')p.pos={...f.pos};
        if(stage==='lost')for(const villager of folk)w.kill(villager,false,w.actorById([...e.spawned][0]));
        if(stage==='gift'||stage==='locked'||stage==='packFull'){check(gift(item)===(stage==='gift'),'incorrect gift result');acted=true;}
        if(stage==='essence'||stage==='sated'||stage==='short'){check(ess()===(stage==='essence'),'incorrect essence result');acted=true;}
      }
      if(raider && !raider.dead)window.popupBatch.updateAI(raider,w,1/60);
      w.update(1/60);
      const fired=personal?(stage==='approach'?tick>=21:acted):stage==='muster'?e.phase==='open':stage==='assault'?e.bo.stage==='assault':e.bo.settled===stage;
      if(fired&&birth<0)birth=tick;
      if(!before&&birth>=0){
        if(stage==='approach'){if(w.boroughArmRequested && w.boroughArmFolkId===f.id)proof=true;}
        else if(w.flashes.some(flash=>flash.fx==='world:borough_'+expect))proof=true;
      }
      if(stage==='assault' && !raider && e.spawned.size){
        raider=w.actorById([...e.spawned][0]);waveTick=tick;
        check(raider?.tag==='borough_raider' && e.bo.folkIds.includes(e.bo.quarry.get(raider.id)),'wave has no villager quarry');
      }
      if(tick%3)continue;
      const elapsed=tick-birth;const wide=personal?Math.max(195,cap.length*8.8):300;
      let close=birth<0?0:Math.max(0,Math.min(1,(elapsed-8)/23));close=close*close*(3-2*close);
      let span=wide+((personal?154:206)-wide)*close, center=aim;
      if(raider){
        // Frame the common entry lane. Live bodies may choose a different first
        // dodge in the two builds. Both cameras hold the same bounds for it.
        const entry=e.bo.entries.get(raider.id),heading=Math.atan2(at.y-entry.y,at.x-entry.x);
        const stride=Math.min(36,(tick-waveTick)*.72);
        center={x:entry.x+Math.cos(heading)*stride,y:entry.y+Math.sin(heading)*stride};
        span=292;
        wavePath.push([Math.round(center.x),Math.round(center.y)]);
        check(Math.abs(raider.pos.x-center.x)<span*.45 && Math.abs(raider.pos.y-center.y)<span*.27,'raider left the shared camera: '+JSON.stringify([raider.pos,center]));
      }
      r.setBaseZoom(Math.min(3,730/span));
      const undo=seedGlobalRandom(9293+tick);painted.clear();let tile;
      try{tile=cam.render(center,span);}finally{undo();}
      if(stage==='assault'){
        if(!raider)campFrame=tile;
        else if(campFrame && tick-waveTick<12){
          const g=tile.getContext('2d'),fade=(tick-waveTick)/12;
          g.save();g.globalAlpha=1-fade*fade*(3-2*fade);g.drawImage(campFrame,0,0);g.restore();
        }
      }
      if(!before){check(!painted.has(cap),'retired caption painted '+cap);check(!w.texts.some(t=>!t.kind && t.text && painted.has(t.text)),'uncategorized text '+w.texts.map(t=>t.text).join(','));}
      if(birth<0){pre.push({tick,tile});if(pre.length>7)pre.shift();continue;}
      if(!tiles.length)tiles.push(...pre);
      tiles.push({tick,tile});if(before&&!original&&elapsed>=3&&painted.has(cap))original=cam.still('Original caption',cap,tile);
      if(!before&&!frames.length&&elapsed>=34)frames.push(cam.still(labels[stage],notes[stage],tile));
      if(!before && personal && stage!=='approach' && !receipt && elapsed>=34){
        // Exercise the actual centered arming panel as well as the world camera.
        const ui=__game.ui, getWorld=ui.getWorld;ui.getWorld=()=>w;
        try{
          ui.showBorough(f.id);ui.paintBoroughReceipt();
          const el=document.querySelector('[data-borough-receipt]'),g=el?.getContext('2d');
          check(g && g.getImageData(0,0,el.width,el.height).data.some((v,i)=>i%4===3 && v>40),'native arming panel has no handoff');
          receipt=true;
        }finally{ui.closeBorough();ui.getWorld=getWorld;}
      }
      if(stage==='assault' ? waveTick>=0 && tick-waveTick>=44 : elapsed>=(personal?97:122))break;
    }
    check(birth>=0,'no trigger');
    if(stage!=='approach')check(seen.includes(cap)===before,'caption emission '+cap+' / '+seen);
    check(before?!!original:proof,'missing '+(before?'original '+cap:'revised '+expect));
    if(stage==='gift'||stage==='essence'&&!full)check(seen.includes('armed!')===before,'first arm caption');
    if(stage==='gift'||stage==='locked'||stage==='packFull'){check(w.meta.items.includes(item)===(stage!=='gift'),'bag result');check(arms().gifts===priorGifts+(stage==='gift'?1:0),'gift count');}
    if(stage==='essence'||stage==='sated'||stage==='short'){check((arms().stacks[tint]??0)===priorStacks+(stage==='essence'?1:0),'stack count');check(wallet[tint]===funds-(stage==='essence'?pkg.cost:0),'wallet result');}
    if(stage==='held')check((w.ledger[spec.ledgerRefugees]??0)===nFolk*spec.refugees.populationPer,'survivor credit');
    if(stage==='lost')check(!w.ledger[spec.ledgerRefugees],'loss credited refugees');
    if(stage==='assault')check(raider && waveTick>birth,'raid failed to arrive after the warning');
    if(!before && personal && stage!=='approach')check(receipt,'unverified panel');
    const markers=[{label:labels[stage],seconds:(birth-tiles[0].tick)/60}];
    if(raider)markers.push({label:'The first raiders enter',seconds:(waveTick-tiles[0].tick)/60});
    const motion=cam.pack(tiles,markers);
    const pairing={at,birth,aim,nFolk,scale:scale.id,folk:folk.map(a=>a.defId),
      ...(raider?{raider:raider.defId,entry:e.bo.entries.get(raider.id),wavePath}:{})};
    if(before)return {id,pairing,paired:true,original,motion};
    return {id,name:(personal?'Borough':scale.label)+' · '+labels[stage],previousCaption:cap,relatedCaptions:(stage==='gift'||stage==='essence'&&!full)?['armed!']:[],
      archiveOwner:'borough-'+(personal?stage:scale.id),recordedAt:sites,archiveSites:sites,paired:true,pairing,motion,note:notes[stage],
      frames:[cam.still('Before the transition','Just before the native trigger.',tiles[0].tile),...frames,cam.still('After the transition',notes[stage],tiles.at(-1).tile)],defaultFrame:1};
  }finally{ctx.fillText=native;[settings.floatKinds,settings.noticeChannels]=saved;restore();}
}
exports.inspectBatches=(win,base,refresh)=>{
  const ids=process.env.POPUP_REVIEW_CASE?.split(',');
  return batch.captureEncounters(win,base,refresh,process.argv.includes('--borough-before'),cases.filter(c=>!ids||ids.includes(c.id)),encounter);
};
