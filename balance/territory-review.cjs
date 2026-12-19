// Play the native territorial muster and kill doors on both revisions, from the same seeded approach.
const batch=require('./combat-popup-batch.cjs'),native=require('./reinforcement-review.cjs');
exports.entry=native.entry;
exports.buildPlugins=native.buildPlugins;
const families={warren:'verminfall',candle:'longcandle',winter:'deepwinter',fungus:'mycelia'};
const cases=[
  ["warren","warren","The warren stirs","Earth heaves at the occupied nest. Rats slip out of the newly opened runs.",21146],
  ["warren","split","A nest splits","Two side runs shed spoil. More than one occupied nest survives.",114],
  ["warren","oneTunnel","One nest remains","One narrow side run and a single trail survive the collapse.",114],
  ["warren","ratRise","The last nest gives way","The cap of the last nest lifts. Rats scatter around the rising King.",112],
  ["warren","ratReturn","The King still walks","Braided tails and a circling escort identify the King on a return visit.",21143],
  ["warren","ratGone","The warren empties","The escort scatters to the edges and the open run silts shut.",135],
  ["candle","vigil","The Wax Court processes","Staggered votives rise from pools of wax around a lit shrine.",21205],
  ["candle","convene","The Parliament convenes","Folded shadows approach from separate seats and stand up into a dark assembly.",21205],
  ["candle","feud","Two courts claim the night","Wax flames recoil as a rival bank of shadows reaches across the light.",21205],
  ["candle","snuff","A shrine is snuffed","The last wick gutters, curls smoke, and the surrounding shadows lean into its place.",107],
  ["winter","frost","The front holds","Frost ferns branch outward beneath the nearest member of the winter court.",21078],
  ["winter","thaw","The rearguard withdraws","The frost fronds draw back into separate beads of meltwater under the rearguard.",21078],
  ["winter","throne","The King takes the ice","Tall, faceted ice blades climb into an open throne behind the Winter King.",21075],
  ["winter","dethrone","The winter breaks","The ice throne shears outward in sequence and melts where the King fell.",149],
  ["fungus","thread","The web advances","Fine branches fork along the floor and release spores at their growing tips.",21331],
  ["fungus","bloom","The heart opens","A whorl of stalks swells into spore-bearing fruiting bodies around the rooted Heartbloom.",21328],
  ["fungus","wither","The web pulls back","Fruiting heads buckle and their pale connecting threads draw back toward the severed root.",209],
  ["fungus","recede","The living web retreats","On a return visit during withdrawal, the thinning threads curl back from the outer tips. The fungal rearguard still occupies the ground.",21331],
].map(([family,sign,title,note,line])=>({
  family,sign,title,note,id:'territory-'+sign.replace(/[A-Z]/g,ch=>'-'+ch.toLowerCase()),
  sites:[{file:line>20000?'src/engine/world.ts':'src/packages/defs/'+families[family]+'.ts',line}]
}));
function encounter({id,family,sign,title,note,sites,before}){
  const {makeSimWorld,seedGlobalRandom}=window.familyReview,undo=seedGlobalRandom(796214);
  const r=__game.renderer,settings=__game.settings(),old=[settings.floatKinds,settings.noticeChannels];
  const canvas=document.getElementById('game'),ctx=canvas.getContext('2d'),realFill=ctx.fillText;
  const assert=(ok,msg)=>{if(!ok)throw Error(id+' '+msg);};
  try{
    const w=makeSimWorld('warrior',796215),p=w.player;p.invulnerable=true;w.clientActionHook=()=>{};
    for(let i=1;i<22;i++)w.grantXp(w.meta.xpNeeded-w.meta.xp);
    const tileset={warren:'farmland',candle:'crypt',winter:'tundra',fungus:'mycelia'}[family];
    const zid=w.devMintTileset(tileset,0,5,{seed:702205});
    assert(zid,'no native zone');
    for(let i=0;i<3;i++)w.update(1/60);
    const at=window.pairedCombat.arenaStage(w);
    const coord=(x,y)=>({x:at.x+x,y:at.y+y});
    const guard=w.createMonster('goblin_skirmisher',4,'enemy');guard.pos=w.findFreeSpot(coord(-178,142),guard.radius);
    assert(w.objectiveCountable(guard),'no resident');const objectives=w.livingSpawners();w.actors=[p,guard,...objectives];p.pos=w.findFreeSpot(coord(-62,48),p.radius);
    const approach=sign==='warren'||sign==='feud';
    if(approach)p.pos=w.findFreeSpot(coord(-248,48),p.radius);
    const onFrontier=['throne','thread','recede','frost','thaw'].includes(sign);
    if(onFrontier)p.pos=w.findFreeSpot(coord(-440,94),p.radius);
    if(w.cull)w.cull.need=Math.max(24,w.cull.need);
    const {verminfallField:v,longCandleField:c,deepwinterField:d,myceliaField:m}=w.sim;
    const view=w.devOverlayView(),def=w.zone;
    const fields={warren:v,candle:c,winter:d,fungus:m};
    const local=fields[family];assert(local,'missing overlay');
    const isKill=['oneTunnel','split','ratRise','ratGone','snuff','dethrone','wither'].includes(sign);
    const tag=({warren:'warren_nest',oneTunnel:'warren_nest',split:'warren_nest',ratRise:'warren_nest',ratReturn:'rat_king_manifest',ratGone:'rat_king_manifest',
      vigil:'candle_shrine',convene:'umbral_parliament',feud:'candle_shrine',snuff:'candle_shrine',frost:'deepwinter',thaw:'deepwinter',throne:'winter_king',dethrone:'winter_king',
      thread:'mycelia',recede:'mycelia',bloom:'mycelia_heart',wither:'mycelia_heart'})[sign];
    let target,remaining=0;
    // Stage a charted save state when reviewing a frontier/return. The normal
    // zone muster still reads the real field and actually spawns all its bodies.
    function muster(){
      const rollback=seedGlobalRandom(74444);
      try{
        if(family==='candle'){
          if(sign!=='convene')assert(c.devIgnite(view,zid,'vigil'),'wax claim');
          if(['convene','feud'].includes(sign))assert(c.devIgnite(view,zid,'convene'),'parliament claim');
        }else assert(local.devIgnite(view,zid),'native claim');
        if(family==='winter'){
          assert(d.frostOn(zid),'front failed to occupy the current zone');
          if(sign==='frost'){d.front.heartZoneId='crossroads';}
          if(sign==='thaw')assert(d.onWinterKingSlain(),'no native thaw');
          if(sign==='throne'||sign==='dethrone')assert(d.kingIn(zid),'no winter seat');
          d.consumeNews();
        }
        if(family==='fungus'&&sign==='recede')assert(m.onHeartbloomSlain(),'no native withdrawal');
        if(family==='fungus'&&sign==='thread'){
          const save=m.snapshot();save.bloom.homeZoneId='crossroads';save.claims[0].hops=1;save.claims[0].via='crossroads';
          save.claims.push({zid:'crossroads',density:1,hops:0,via:null});m.restore(save);
        }
        if(family==='warren'){
          if(sign==='split'&&v.infestOn(zid).nestsTotal<3){
            const save=v.snapshot();save.infestations[0].nestsTotal=3;v.restore(save);
          }
          const desired=sign==='oneTunnel'?2:sign==='ratRise'?1:['ratReturn','ratGone'].includes(sign)?0:Infinity;
          while(v.infestOn(zid).nestsRemaining>desired)v.onNestBroken(zid);
          remaining=v.infestOn(zid).nestsRemaining;
        }
        const far=w.farPoint;let site=0;
        w.farPoint=(distance,exact)=>{
          if(exact)return coord(0,-1);
          // Only compose the encounter under review. Leave other native packs at
          // normal muster distances, where they can still enter the fighting.
          const n=site++,boss=['throne','dethrone','ratReturn','ratGone','bloom','wither'].includes(sign);
          if(n===0)return boss?coord(238,-120):coord(0,0);
          if(sign==='feud' && distance===460 && !w.actors.some(a=>a.tag==='umbral_parliament'))return coord(n%2?76:135,n%2?-48:82);
          return far.call(w,distance,exact);
        };
        try{
          const materialize={candle:'materializeCandle',fungus:'materializeMycelia',winter:'materializeDeepwinter',warren:'materializeInfestation'}[family];
          w[materialize](def);
        }finally{w.farPoint=far;}
        target=w.actors.filter(a=>!a.dead&&a.tag===tag).sort((a,b)=>Math.hypot(a.pos.x-p.pos.x,a.pos.y-p.pos.y)-Math.hypot(b.pos.x-p.pos.x,b.pos.y-p.pos.y))[0];
        assert(target,'no '+tag);
      }finally{rollback();}
    }
    const swing=window.familyReview.makeSkillInstance(window.familyReview.SKILLS.cleave,1);
    if(isKill){
      muster();
      p.pos=w.findFreeSpot({x:target.pos.x-target.radius-p.radius-3,y:target.pos.y+3},p.radius);
      p.facing=Math.atan2(target.pos.y-p.pos.y,target.pos.x-p.pos.x);
    }
    const originalSeat=isKill?{...target.pos}:undefined;
    const strings={warren:'The ground here is riddled with warrens…',ratRise:'The warren SCREAMS, and the RAT KING rises!',
      ratGone:'The King is dead. The warren empties, and the town breathes easier.',vigil:'The Wax Court processes here — candle-shrines hold the dark open.',
      convene:'The Parliament convenes — the dark here is a chamber in session.',feud:'Wax and shadow war over this ground — the candles say whose night it is.',
      snuff:'The candle gutters out. The dark leans in…',frost:'The winter holds this land — the air itself bites…',
      thaw:'The frost here is in retreat — the court covers its withdrawal…',dethrone:'The Winter King falls, and the frost begins its retreat!',
      thread:'Spores choke the air — the Bloom has taken this ground…',recede:'Spores choke the air — the Bloom has taken this ground…',wither:'The Heartbloom bursts, and the web withers back into its root!'};
    const caption=()=>strings[sign]??(sign==='ratReturn'?target.name+' still walks the broken warren!':sign==='throne'?target.name+' holds his court here — break the winter!':
      sign==='bloom'?target.name+" pulses at the bloom's heart — strike it to collapse the spread!":'The nest splits; '+(remaining-1)+' warren'+(remaining===2?'':'s')+' still seethe'+(remaining===2?'s':'')+'…');
    const isNotice=!['ratReturn','throne','bloom','split','oneTunnel'].includes(sign);
    w.notices=[];w.texts=[];w.flashes=[];
    const seen=[],ink=new Set(),addText=w.text.bind(w),notice=w.notice.bind(w);
    w.text=(...args)=>{seen.push(args[1]);return addText(...args);};
    w.notice=(...args)=>{seen.push(args[0]);return notice(...args);};
    ctx.fillText=function(s,...args){ink.add(s);return realFill.call(this,s,...args);};
    settings.floatKinds=Object.fromEntries(window.popupBatch.floatKinds().map(k=>[k.id,before]));
    settings.noticeChannels=Object.fromEntries(['events','world','civic','war'].map(k=>[k,before]));
    const cam=window.pairedCombat.camera(w,r,before,480,300,before&&!isNotice),tiles=[],birth=21,markers=[{label:title,seconds:birth/60}];
    r.worldOnly=false;r.directorCinematic=false;
    if(approach)markers.push({label:'At the source',seconds:(birth+39)/60});
    let original,poster,proof=false,start,approachFrame;
    for(let tick=0;tick<=171;tick++){
      if(tick===birth){
        if(isKill){
          assert(!target.dead,'target fell before the strike');
          for(let n=0;n<4&&!target.dead;n++)w.resolveHit(p,swing,target,1,0,{physical:target.maxLife()*20},true);
          assert(target.dead,'finishing hit failed');
        }else muster();
        start=originalSeat??{...target.pos};
        if(isKill)assert(Math.hypot(target.pos.x-start.x,target.pos.y-start.y)<55,'strike left the shared camera');
        proof=w.flashes.some(f=>f.fx==='world:claim_'+sign&&(isKill||f.arrivalActorId===target.id));
        if(!before&&approach)assert(w.flashes.some(f=>f.fx==='world:claimTrace_'+sign&&Math.hypot(f.pos.x-p.pos.x,f.pos.y-p.pos.y)<1),'no sign on the approach');
        if(!before&&sign==='feud')assert(w.flashes.some(f=>f.fx==='world:claim_convene'),'no rival assembly');
        if(sign==='ratRise')assert(w.actors.some(a=>!a.dead&&a.tag==='rat_king_manifest'),'no King from final nest');
        if(sign==='ratGone')assert(!v.infestOn(zid)&&w.ledger.infestations_cleared>0,'warren still occupied');
        if(sign==='dethrone')assert(d.frostOn(zid)?.thawing,'front did not withdraw');
        if(sign==='wither')assert(m.activeBloom()?.state==='withdraw','network did not retract');
        if(sign==='split'||sign==='oneTunnel')assert(v.infestOn(zid).nestsRemaining===remaining-1,'wrong standing nests');
        if(sign==='snuff')assert(w.ledger.candle_shrines_snuffed>0,'uncredited shrine');
      }
      if(onFrontier&&target&&tick>birth+65){
        const dx=target.pos.x-p.pos.x,dy=target.pos.y-p.pos.y;
        w.moveActor(p,dx,dy,1/60);
      }
      for(const a of [...w.actors])if(a!==p&&!a.dead)window.popupBatch.updateAI(a,w,1/60);
      w.update(1/60);
      if(tick%3)continue;
      const anchor=originalSeat??target?.pos??at,lead=isKill?1:Math.min(1,Math.max(0,(tick-birth)/18));
      const pan=lead*lead*(3-2*lead);
      const focus={x:at.x+(anchor.x-at.x)*pan,y:at.y-12+(anchor.y-at.y)*pan};
      if(approach && tick<birth+39){focus.x=p.pos.x+14;focus.y=p.pos.y-8;}
      r.setBaseZoom(2);ink.clear();
      const stable=seedGlobalRandom(29010+tick);
      let tile;try{tile=cam.render(focus,224);}finally{stable();}
      if(approach&&tick<birth+39)approachFrame=tile;
      if(approach&&tick>=birth+39&&tick<birth+54&&approachFrame){
        const g=tile.getContext('2d'),q=(tick-birth-39)/15;
        g.save();g.globalAlpha=1-q*q*(3-2*q);g.drawImage(approachFrame,0,0);g.restore();
      }
      if(before && tick>=birth && seen.includes(caption())){
        const text=caption();
        window.pairedCombat.originalCaption(r,settings,w,tile,focus,224,isNotice,text,ink);
        if(ink.has(text)&&!original)original=cam.still('Original combat message',text,tile);
      }
      if(!before && tick>=birth){assert(!ink.has(caption()),'retired text painted');assert(!w.texts.some(x=>!x.kind&&ink.has(x.text)),'unexpected text '+w.texts.map(x=>x.text));}
      tiles.push({tick,tile});
      if(tick===birth+(approach?60:45))poster=cam.still(title,note,tile);
    }
    const previousCaption=caption();
    assert(seen.includes(previousCaption)===before,'incorrect emission '+previousCaption+' / '+seen);
    assert(before?original:proof,'missing '+(before?'original frame':'native visual'));
    const pairing={zid,tag,body:target.defId,start,remaining},motion=cam.pack(tiles,markers);
    if(before)return {id,paired:true,pairing,motion,original};
    return {id,paired:true,pairing,motion,name:({warren:'Verminfall',candle:'The Long Candle',winter:'Deepwinter',fungus:'Mycelia'})[family]+' · '+title,
      previousCaption,archiveOwner:id,archiveSites:sites,recordedAt:sites,note,frames:[cam.still('Before', 'The ground immediately before the transition.',tiles[0].tile),poster,cam.still('Settled',note,tiles.at(-1).tile)],defaultFrame:1};
  }finally{ctx.fillText=realFill;[settings.floatKinds,settings.noticeChannels]=old;undo();}
}
exports.inspectBatches=(win,base,refresh)=>{const filter=process.env.POPUP_REVIEW_CASE?.split(',');
  return batch.captureEncounters(win,base,refresh,process.argv.includes('--territory-before'),cases.filter(c=>!filter||filter.includes(c.id)),encounter);};
