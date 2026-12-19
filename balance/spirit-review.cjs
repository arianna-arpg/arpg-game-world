// Native, time-aligned excerpts of fen-light possession and the grief's wound ledger.
const batch=require('./combat-popup-batch.cjs'), native=require('./reinforcement-review.cjs');
exports.entry=native.entry;
exports.buildPlugins=native.buildPlugins;
const kinds=[
  ['pale_light','frost','Pale light','A cupped cold flame breaks into overlapping shield plates.'],
  ['fen_flame','flame','Fen-flame','Separate coals unfurl into a wreath of hooked fire.'],
  ['grave_light','grave','Grave-light','Burial pennies turn on edge and settle into a votive chain.'],
  ['gloam_light','gloam','Gloam-light','Violet lantern glass closes around a warm, sheltered wick.'],
];
const cases=[];
function add(stage,title,note,line,kind='',form=''){
  const family=kind?'Wisplight':'The Haunting';
  cases.push({id:'spirit-'+(kind?kind.replaceAll('_','-'):'haunt')+'-'+stage,stage,title,note,kind,form,family,
    sites:[{file:line>20000?'src/engine/world.ts':'src/packages/defs/haunting.ts',line}]});
}
add('found','Lights in the reeds','Four sleeping vessels rise into view among the reeds. Each carries its own silhouette.',22348,'gathering');
for(const [kind,form,name,gift] of kinds){
  add('seek',name+' chooses a host','The light draws into its traveling form and points its gift toward the living body it chooses.',22459,kind,form);
  add('ride',name+' takes a body',gift+' Breaking the host releases its hoard.',22652,kind,form);
  add('returned',name+' on a return visit',gift+' The gift is already in the body when the party returns.',22348,kind,form);
}
add('spent','A light finds no host','The traveling light loses its shape and extinguishes where it runs out of time.',22459,'pale_light','frost');
for(const [stage,title,note,line] of [
  ['intact','The grief has an anchor','Burial bands draw tight around a standing stone.',21557],
  ['cracked','A damaged anchor returns','The bands strain apart at an open fault in the stone. The break persists after the arrival.',21557],
  ['walks','The Wailing One walks','A mourning veil draws up around the moving spirit.',21546],
  ['wounded','The Wailing One returns wounded','A torn veil hangs from the moving body. The missing cloth follows its surviving wound.',21546],
  ['shatter','The anchor gives way','The binding snaps outwards and splinters fall as the Wailing One takes the stone’s place.',98],
  ['release','The grief releases the ground','The binding unthreads and rises as the Wailing One falls and its bounty drops.',115],
  ['dawn','Dawn takes the grief','Standing apparitions thin where they stood. Their wounds travel with them into the next night.',21588],
])add(stage,title,note,line);
function encounter({id,stage,title,note,kind,form,family,sites,before}){
  const {makeSimWorld,seedGlobalRandom,makeSkillInstance,SKILLS}=window.familyReview;
  const {arenaStage,camera,originalCaption}=window.pairedCombat;
  const undo=seedGlobalRandom(39511),r=__game.renderer,settings=__game.settings(),saved=[settings.floatKinds,settings.noticeChannels];
  const ctx=document.getElementById('game').getContext('2d'),fill=ctx.fillText;
  const assert=(condition,msg)=>{if(!condition)throw Error(id+' '+msg);};
  try{
    const w=makeSimWorld('warrior',39611),p=w.player;p.invulnerable=true;w.clientActionHook=()=>{};
    for(let i=1;i<22;i++)w.grantXp(w.meta.xpNeeded-w.meta.xp);
    const zid=w.devMintTileset(kind?(form==='gloam'?'gloamwood':'marsh'):'crypt',0,8,{seed:909909});
    assert(zid,'zone missing');for(let i=0;i<3;i++)w.update(1/60);
    const at=arenaStage(w),coord=(x,y)=>({x:at.x+x,y:at.y+y}),place=(a,x,y)=>{a.pos=w.findFreeSpot(coord(x,y),a.radius);};
    const guard=w.createMonster('goblin_skirmisher',3,'enemy');place(guard,-420,245);guard.untargetable=true;
    w.actors=[p,guard,...w.livingSpawners()];place(p,stage==='found'?-150:-100,stage==='found'?59:30);
    if(w.cull)w.cull.need=Math.max(24,w.cull.need);
    const wf=w.sim.wisplightField,hf=w.sim.hauntField,cfg=wf.surge(),row=cfg.kinds.find(x=>x.id===kind);
    const isNotice=!['seek','ride','spent'].includes(stage),shatters=stage==='shatter',ends=stage==='release',dawns=stage==='dawn';
    const returns=stage==='returned',seeks=stage==='seek',rides=stage==='ride',expires=stage==='spent';
    const visiting=stage==='found'||returns||(!kind&&!shatters&&!ends&&!dawns);
    const caption=kind?(returns?'Something ridden waits in '+w.zone.name+' — a light found a body here.':stage==='found'?'Lights wait in the reeds of '+w.zone.name+'. Touch one, and see.':rides?row.line:'the light grows purposeful…'):
      shatters?'The anchor shatters, and the WAILING ONE manifests!':ends?'The wailing stills. The grief releases this ground.':dawns?'The light comes — the grief and its shades fade from this ground…':
      ['intact','cracked'].includes(stage)?'A grief holds '+w.zone.name+' — find its anchor'+(stage==='cracked'?' (already cracked)':'')+'.':
      'An unfinished grief holds '+w.zone.name+' — the WAILING ONE walks'+(stage==='wounded'?', still wounded':'')+'.';
    const fx=s=>'world:'+(kind?'fen_'+form+'_':'grief_')+s;
    const sight=w.farPoint.bind(w);w.farPoint=(n,...args)=>n===520||n===420?coord(5,-2):n===600&&dawns?coord(46,-18):sight(n,...args);
    let lamps=0;const mint=w.mintWispBody.bind(w);
    w.mintWispBody=(...args)=>{const a=mint(...args);if(a){const pts=stage==='found'?[[-63,-10],[-21,13],[19,-14],[61,8]]:[[-26,0]];place(a,...pts[lamps++%pts.length]);}return a;};
    let light,host,weaker,subject,haunt,origin,spent,selected=false,ridden=false,freed=false,proof=false;
    const hostDef='fen_hound',swing=makeSkillInstance(SKILLS.cleave,1),kill=a=>{
      assert(!a.dead,'already dead');for(let i=0;i<6&&!a.dead;i++)w.resolveHit(p,swing,a,1,0,{physical:a.maxLife()*30},true);assert(a.dead,'strike failed');
    };
    function begin(){
      const view=w.devOverlayView();
      if(kind){
        assert(wf.devIgnite(view,zid),'no gathering');
        const id=wf.wisplightOn(zid).id;
        wf.noteStaged(id,stage==='found'?cfg.kinds.map(x=>x.id):[kind]);
        if(returns){wf.noteKindled(id,0);wf.noteRidden(id,0,hostDef);}
        w.updateWispScene(.001);
        light=w.wispScene.wisps[0];host=w.wispScene.hosts[0]?.a;
        subject=host??light?.a;assert(subject,'no local light or host');
        if(!visiting){
          p.pos={x:light.a.pos.x-4,y:light.a.pos.y+2};w.updateWispScene(.21);
          assert(light.state==='kindled','did not kindle on touch');
          if(rides)place(p,-88,30);else place(p,-135,34);light.route=[coord(110,0)];light.routeAt=0;light.wanderLeft=100;
          if(!expires){
            host=w.createMonster(hostDef,18,'enemy');place(host,rides?43:147,3);w.actors.push(host);
            weaker=w.createMonster('hex_weaver',3,'enemy');place(weaker,81,-69);w.actors.push(weaker);
          }
        }
      }else{
        assert(hf.devIgnite(view,zid),'no haunt');haunt=hf.hauntOn(zid).id;
        if(['walks','wounded','release'].includes(stage))hf.onAnchorBroken(haunt);
        if(stage==='wounded')hf.setBossLife(haunt,.42);
        if(stage==='cracked'||dawns)hf.setAnchorLife(haunt,.43);
        w.hauntStreamTimer=dawns?0:12;w.updateHauntStream(.001);
        subject=w.actors.find(a=>a.tag===('walks wounded release'.split(' ').includes(stage)?'wailing_one':'haunt_anchor'));
        assert(subject,'missing haunted body');if(shatters||ends)place(p,-24,14);
      }
      origin={...subject.pos};
    }
    if(!visiting)begin();
    w.texts=[];w.notices=[];w.flashes=[];
    const seen=[],ink=new Set(),seenFx=new Set(),textCall=w.text.bind(w),notice=w.notice.bind(w);
    w.text=(...args)=>{seen.push(args[1]);return textCall(...args);};w.notice=(...args)=>{seen.push(args[0]);return notice(...args);};
    ctx.fillText=function(s,...args){ink.add(s);return fill.call(this,s,...args);};
    settings.floatKinds=Object.fromEntries(window.popupBatch.floatKinds().map(k=>[k.id,before]));
    settings.noticeChannels=Object.fromEntries(['events','world','civic','war'].map(k=>[k,before]));
    const cam=camera(w,r,before,480,300,before&&!isNotice),tiles=[],markers=[{label:title,seconds:.35}];
    if(rides)markers.push({label:'Break the ridden host',seconds:2.4});
    r.worldOnly=false;r.directorCinematic=false;
    let original,poster,last;
    for(let tick=0;tick<=204;tick++){
      const restore=seedGlobalRandom(85421+tick);
      try{
        if(tick===21){
          if(visiting)begin();
          else if(shatters||ends)kill(subject);
          else if(dawns){
            hf.restore(hf.snapshot());hf.update(.02,{...w.devOverlayView(),time:1});w.updateHauntStream(.001);
            assert(!hf.hauntOn(zid)&&!w.actors.some(a=>['haunt_anchor','haunt_spawn'].includes(a.tag)),'dawn did not banish the haunt');
            assert(hf.snapshot().carried.length>0&&!w.ledger.haunts_lifted,'dawn did not carry the wound');
            if(!before)assert(w.flashes.some(f=>f.departure?.woundPose?.loss>.5),'departing stone lost its fracture');
          }else if(seeks||rides||expires){
            light.wanderLeft=0;w.updateWispScene(.001);w.updateWispScene(.2);
            selected=light.target===host&&!!host;
            if(expires){assert(!light.target,'unexpected host '+light.target?.name);light.seekLeft=.8;}
            else assert(selected,'did not choose the stronger host '+light.target?.defId);
          }
        }
        if(rides&&tick===144){assert(ridden,'host did not take the gift '+JSON.stringify([light.state,light.a.pos,host.pos,light.target?.defId,w.wispScene?.id]));kill(host);}
        for(const a of [...w.actors])if(a!==p&&!a.dead)window.popupBatch.updateAI(a,w,1/60);
        w.update(1/60);
        for(const f of w.flashes)if(f.life>0){seenFx.add(f.fx);if(f.departure)seenFx.add(f.departure.fx);}
        if(host&&!host.dead&&row&&host.statuses.some(s=>s.id===row.rideStatus)){
          assert(host.name.startsWith(row.epithet)&&(row.grantSkills??[]).every(id=>host.skills.some(s=>s?.def.id===id)),'wrong host gift');
          ridden=true;
        }
        if(expires&&light&&!w.actors.includes(light.a))spent=true;
        if(rides&&w.ledger.wisplight_hosts_slain===1)freed=true;
      }finally{restore();}
      if(tick%3)continue;
      let focus=at,span=stage==='found'?222:176;
      if(stage==='found')focus=coord(0,-5);
      else if(dawns)focus=coord(17,-10);
      else if(seeks||rides){
        const a=light.a.pos,b=host.pos;
        focus=rides&&ridden?b:{x:(a.x+b.x)/2,y:(a.y+b.y)/2};
        span=seeks?Math.max(190,Math.min(252,Math.abs(a.x-b.x)+78)):190;
      }else focus=subject?.pos??coord(5,-2);
      focus={x:focus.x,y:focus.y-7};
      r.setBaseZoom(2);ink.clear();const stable=seedGlobalRandom(5471+tick);
      let tile;try{tile=cam.render(focus,span);}finally{stable();}
      if(before&&seen.includes(caption)){
        originalCaption(r,settings,w,tile,focus,span,isNotice,caption,ink);
        if(ink.has(caption)&&!original)original=cam.still('Original combat message',caption,tile);
      }
      if(!before)assert(!ink.has(caption)&&!w.texts.some(x=>!x.kind&&ink.has(x.text)),'retired or unclassified text painted');
      tiles.push({tick,tile});if(tick===72)poster=cam.still(title,note,tile);last=tile;
    }
    if(stage==='found')proof=cfg.kinds.every(x=>seenFx.has('world:fen_'+x.visual+'_found'));
    else proof=seenFx.has(fx(stage));
    if(seeks||rides)assert(selected&&(before||seenFx.has(fx('aim'))||rides),'no directional seek');
    if(rides)assert(ridden&&freed&&(before||seenFx.has(fx('freed'))),'gift or bounty missing');
    if(returns)assert(ridden,'return lost its gift');
    if(expires)assert(spent&&!w.ledger.wisplight_hosts_slain,'unsuccessful seek paid out');
    if(shatters)assert(w.actors.some(a=>a.tag==='wailing_one'&&!a.dead)&&w.ledger.haunt_anchors_broken===1,'broken anchor did not manifest');
    if(ends)assert(!hf.hauntOn(zid)&&w.ledger.haunts_lifted===1,'grief was not lifted');
    if(['wounded','cracked'].includes(stage))assert(subject.life/subject.maxLife()<.5,'wound lost');
    assert(seen.includes(caption)===before,'wrong caption emission: '+caption+' / '+seen.join(' | '));
    assert(before?original:proof,'missing '+(before?'archived painted caption':'native '+fx(stage))+' / '+[...seenFx]);
    if(!before&&stage==='found')assert(w.wispScene.wisps.every(s=>s.state==='standing')&&Math.hypot(light.a.pos.x-origin.x,light.a.pos.y-origin.y)<.5,'untouched lights left their stand');
    const pairing={zid,kind,stage,origin,body:subject.defId,selected,...(rides||returns?{ridden}:{})};
    const motion=cam.pack(tiles,markers);
    if(before)return {id,paired:true,pairing,motion,original};
    return {id,paired:true,pairing,motion,name:family+' · '+title,previousCaption:caption,archiveOwner:id,archiveSites:sites,recordedAt:sites,note,
      frames:[cam.still('Before','The encounter just before the transition.',tiles[0].tile),poster,cam.still('Settled',note,last)],defaultFrame:1};
  }finally{ctx.fillText=fill;[settings.floatKinds,settings.noticeChannels]=saved;undo();}
}
exports.inspectBatches=(win,base,refresh)=>{const filter=process.env.POPUP_REVIEW_CASE?.split(',');
  return batch.captureEncounters(win,base,refresh,process.argv.includes('--spirit-before'),cases.filter(c=>!filter||filter.includes(c.id)),encounter);};
