// Paired replays of the native boundary gate, its payment path and both slaughter outcomes.
const batch = require('./combat-popup-batch.cjs'), prior = require('./reinforcement-review.cjs');
exports.buildPlugins = prior.buildPlugins;
exports.entry = prior.entry + `
import { bootSimEngine,classById } from './sim/arena';
import { resetActorIdCounter } from './engine/actor';
import { World as GateWorld } from './engine/world';
import { makeAccount as gateAccount } from './meta/account';
import { buildManifest as gateManifest } from './packages/manifest';
import { holdfastHostable } from './world/zonePolicy';
import { holdfastTollCost,holdfastTollLabel } from './packages/holdfast';
import { ESSENCES } from './data/essences';
import { gateThroatAt } from './engine/layoutRecipes';
import { boundaryGateOf } from './data/boundaryGates';
window.holdfastReview={holdfastHostable,holdfastTollCost,holdfastTollLabel,ESSENCES,gateThroatAt,boundaryGateOf,
create(seed){bootSimEngine();resetActorIdCounter();const account=gateAccount(),manifest=gateManifest(account,seed);
for(const p of manifest.packages)p.enabled=p.id==='holdfast';
const w=new GateWorld(account,Object.freeze(manifest));w.createPlayer(classById('warrior'));return w;}};`;
const gates={road:'bandit_tollgate',tithe:'durance_tithegate',gilded:'gilded_tollgate',sovereign:'sovereign_tollgate'};
const actions={found:'The toll stand',short:'The offering is refused',paid:'The toll is paid',sealed:'The lock falls shut',burst:'The barrier gives way'};
const cases=Object.entries(gates).flatMap(([name,gate])=>Object.entries(actions).map(([stage,label])=>({id:'holdfast-'+name+'-'+stage,gate,stage,label})));
for(const stage of ['short','paid']) cases.push({id:'holdfast-gem-'+stage,gate:gates.road,stage,label:actions[stage],gem:true});
function encounter({id,gate,stage,label,before,gem=false}){
  const lib=window.holdfastReview,seed=7317,seedRandom=window.familyReview.seedGlobalRandom,restore=seedRandom(seed);
  const r=__game.renderer,settings=__game.settings(),saved=[settings.floatKinds,settings.noticeChannels];
  const ctx=document.getElementById('game').getContext('2d'),fillText=ctx.fillText;
  const check=(v,m)=>{if(!v)throw Error(id+' '+m);};
  try{
    const w=lib.create(seed),p=w.player;w.clientActionHook=()=>{};p.invulnerable=true;
    for(let i=1;i<22;i++)w.grantXp(w.meta.xpNeeded-w.meta.xp);
    w.devTravelTo('crossroads');
    const plane=gate==='durance_tithegate'?'underworld':'surface';
    if(plane==='underworld')w.devTravelToDimension(plane);
    const visited=new Set();
    for(let i=0;i<10&&!lib.holdfastHostable(w.zone);i++){
      visited.add(w.zone.id);
      const next=w.zone.exits.find(e=>!e.lock&&!visited.has(e.to)&&w.zoneMap[e.to]&&(w.zoneMap[e.to].dimension??'surface')===plane);
      check(next,'no host past '+w.zone.id);w.devTravelTo(next.to);
    }
    const hf=w.sim.holdfastField,info=hf.devForce(w.zone);check(info,'no gate on '+w.zone.id);
    info.defId=gate;
    if(gem){
      // No shipped gate asks for a Memory. Configure the engine's existing random-take
      // contract on a private copy so authors can verify both branches in combat.
      const authored=hf.def.bind(hf);
      const custom={...authored(gate),name:'Roadwarden Memory Toll',tollStand:'gemClaw',unlock:{kind:'pay-gem',payment:'random-take',gemKind:'support'}};
      hf.def=id=>id===gate?custom:authored(id);
    }
    const place=w.placeHoldfast.bind(w);let enter;
    w.placeHoldfast=def=>{enter=()=>place(def);};
    check(w.devForceHoldfast()&&enter,'no native placement');w.placeHoldfast=place;
    const def=hf.def(gate),portal=w.exits.find(e=>w.zone.exits[e.defIndex]?.lock===info.lockId);
    const throat=lib.gateThroatAt(w.arena,portal.pos,lib.boundaryGateOf(def.gate)),inner=throat.inner,n=throat.inward;
    const stand=w.clampPos({x:inner.x+n.x*64,y:inner.y+n.y*64},30);
    const at={x:inner.x+n.x*33,y:inner.y+n.y*33-12};
    // Both builds muster the same cast, independent of incidental idle draws.
    const muster=()=>{const end=seedRandom(5423);try{enter();}finally{end();}};
    if(stage!=='found')muster();
    let site=w.holdfastSite,keeper=site&&w.actorById(site.keeperId);
    const keeperPos=keeper?.pos??stand;
    p.pos=w.clampPos({x:keeperPos.x+80,y:keeperPos.y+7},p.radius);
    const battle=stage==='sealed'||stage==='burst',isPay=stage==='paid'||stage==='short';
    const cost=lib.holdfastTollCost(def,w.zone.level),ask=lib.holdfastTollLabel(def,w.zone.level),tint=def.unlock.tint;
    const wallet=w.localSeat.meta.essences;for(const k of Object.keys(lib.ESSENCES))wallet[k]=0;
    let offered;
    if(gem){
      w.localSeat.meta.items=w.localSeat.meta.items.filter(it=>it.gem?.kind!=='support');
      if(stage==='paid'){
        const sup=Object.values(window.familyReview.SUPPORTS)[0];
        offered=w.grantSupportGemItem(w.localSeat,{def:sup,level:1});
        check(offered,'no loose support');
      }
    }else if(stage==='paid')wallet[tint??'coarse']=cost;
    if(stage==='short'&&tint)wallet.coarse=cost*6;
    const roster=()=>site.banditIds.map(aid=>{const a=w.actorById(aid);return [a.defId,Math.round(a.pos.x),Math.round(a.pos.y)];});
    let cast=site?roster():null;
    if(battle)for(const aid of site.banditIds.slice(1)){const a=w.actorById(aid);w.kill(a,false,p);}
    w.texts=[];w.notices=[];w.flashes=[];
    const beforeWallet={...wallet},seen=[],ink=new Set(),say=w.text.bind(w);
    w.text=(...args)=>{seen.push(args[1]);return say(...args);};
    let lettering;
    ctx.fillText=function(t,x,y,...args){
      ink.add(t);
      if(before&&t===caption){
        const m=this.getTransform(),box=this.measureText(t),px=x*m.a+y*m.c+m.e,py=x*m.b+y*m.d+m.f;
        lettering={left:px-box.actualBoundingBoxLeft*m.a,right:px+box.actualBoundingBoxRight*m.a,
          top:py-box.actualBoundingBoxAscent*m.d,bottom:py+box.actualBoundingBoxDescent*m.d};
      }
      return fillText.call(this,t,x,y,...args);
    };
    settings.floatKinds=Object.fromEntries(window.popupBatch.floatKinds().map(k=>[k.id,before]));
    settings.noticeChannels=Object.fromEntries(['world','events','war','civic'].map(k=>[k,before]));
    const caption=stage==='found'?def.name:stage==='sealed'?'the wardens are dead — the gate stays shut':
      stage==='short'?gem?'the wardens sneer — you carry nothing worth taking':tint?'the wardens take only '+lib.ESSENCES[tint].label+' — '+ask+', counted out':'the wardens want essence worth '+cost+' — come back richer':
      stage==='paid'?gem?'the wardens take your '+Object.values(window.familyReview.SUPPORTS)[0].name:'the wardens take '+ask:'';
    const note={found:'The crew takes its posts at the sealed gate.',short:'The keeper refuses the offering. The purse and lock hold.',
      paid:gem?'The warden takes one loose Inscription Memory and releases the bar.':'The keeper takes '+ask+' and releases the bar.',sealed:'The last warden falls. The route remains sealed for the run.',
      burst:'The last warden falls and the rolled breach opens this route.'}[stage];
    const cam=window.pairedCombat.camera(w,r,before,480,300,false),tiles=[],frames=[];
    let original,proof=false;const birth=18;
    r.worldOnly=false;r.directorCinematic=false;
    for(let tick=0;tick<=147;tick++){
      if(tick===birth){
        if(stage==='found'){muster();site=w.holdfastSite;keeper=w.actorById(site.keeperId);}
        if(isPay)check(w.payHoldfastToll(-1)===(stage==='paid'),'payment outcome');
        if(battle){w.kill(keeper,false,p);const random=Math.random;try{Math.random=()=>stage==='burst'?.001:.99;w.updateHoldfastSite();}finally{Math.random=random;}}
        if(!cast)cast=roster();
      }
      // The player stands beyond automatic dwell range while the native driver advances.
      w.update(1/60);
      if(tick>=birth && w.flashes.some(f=>f.fx===(before?(stage==='burst'?'world:passageOpened':''):'world:holdfast_'+stage)))proof=true;
      if(tick%3)continue;
      const k=Math.max(0,Math.min(1,(tick-birth-25)/32)),smooth=k*k*(3-2*k);
      const subject=stage==='found'?stand:stage==='paid'?keeperPos:stage==='burst'?inner:p.pos;
      const textY=subject.y-16-(stage==='found'?54:stage==='sealed'?40:0);
      const half=caption.length*4.65+21;
      const left=Math.min(at.x-99,subject.x-half),right=Math.max(at.x+99,subject.x+half);
      const entryX=(left+right)/2,entryY=(at.y+textY)/2;
      const wide=Math.max(250,right-left,1.64*(Math.abs(at.y-textY)+83)),span=wide+(235-wide)*smooth;
      const center={x:entryX+(at.x-entryX)*smooth,y:entryY+(at.y-entryY)*smooth};
      r.setBaseZoom(Math.min(3,730/span));ink.clear();
      const undo=seedRandom(3000+tick);let tile;try{tile=cam.render(center,span);}finally{undo();}
      tiles.push({tile,tick});
      if(before&&!original&&tick>=birth+3){
        const screen=r.toScreen(center),halfW=span*r.zoom/2,halfH=halfW*300/480;
        const visible=lettering&&ink.has(caption)&&lettering.left>=screen.x-halfW&&lettering.right<=screen.x+halfW&&
          lettering.top>=screen.y-halfH&&lettering.bottom<=screen.y+halfH;
        if(caption?visible:proof)original=cam.still(caption?'Original caption':'Original breach',caption||'The native passage flash.',tile);
      }
      if(!before){
        if(caption)check(!ink.has(caption),'caption painted');
        check(![...ink].some(t=>typeof t==='string'&&(t.startsWith('dwell to pay')||t==='LEVEL UP!')),'unrelated caption in frame');
        check(!w.texts.some(f=>!f.kind&&ink.has(f.text)),'unclassified floater in capture: '+w.texts.map(f=>f.text));
      }
      if(tick===birth+42)frames.push(cam.still(label,note,tile));
    }
    check(cast, 'no trigger');
    if(caption)check(seen.includes(caption)===before,'caption emission: '+seen);
    check(before?original:proof,'no '+(before?'original '+caption:'revised motion'));
    check(info.locked===(stage!=='paid'&&stage!=='burst'),'lock state');
    if(battle)check(info.resolved===(stage==='burst'?'open':'failed'),'slaughter result');
    if(stage==='short')check(Object.keys(wallet).every(k=>wallet[k]===beforeWallet[k]),'wallet changed on refusal');
    if(stage==='paid')check(gem?!w.localSeat.meta.items.some(it=>it.uid===offered.uid):wallet[tint??'coarse']===0,'wrong debit');
    const pairing={at,tender:{...p.pos},cast,level:w.zone.level,plane:w.zone.dimension??'surface',zone:w.zone.id,cost,stage,birth};
    const motion=cam.pack(tiles,[{label,seconds:birth/60}]);
    if(before)return {id,paired:true,pairing,original,motion};
    const line={found:16347,short:gem?16450:tint?16427:16436,paid:gem?16458:16442,sealed:16362}[stage];
    const sites=line?[{file:'src/engine/world.ts',line}]:[];
    return {id,paired:true,pairing,motion,name:def.name+(gem?' (configured example)':'')+' · '+label,previousCaption:caption||'Original passage flash',originalDescription:caption?undefined:'The original passage flash on the broken gate.',archiveOwner:line?'holdfast-'+stage:undefined,
      recordedAt:sites,archiveSites:sites,note,frames:[cam.still('Before the transition','The native gate before the trigger.',tiles[0].tile),...frames,cam.still('After the transition',note,tiles.at(-1).tile)],defaultFrame:1};
  }finally{ctx.fillText=fillText;[settings.floatKinds,settings.noticeChannels]=saved;restore();}
}
exports.inspectBatches=(win,base,refresh)=>{const ids=process.env.POPUP_REVIEW_CASE?.split(',');
  return batch.captureEncounters(win,base,refresh,process.argv.includes('--holdfast-before'),cases.filter(c=>!ids||ids.includes(c.id)),encounter);};
