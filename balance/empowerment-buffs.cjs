// Observe the live recipient and its timed equipment in a native AI encounter.
const batch=require('./combat-popup-batch.cjs'), phases=require('./warlord-phase-review.cjs');
exports.entry=phases.entry;
exports.buildPlugins=phases.buildPlugins;
function encounter({id,monster,buff,part,caption,name,cue,note,before}){
  const {makeSimWorld,seedGlobalRandom,makeSkillInstance,SKILLS}=window.familyReview;
  const {updateAI,floatKinds}=window.popupBatch,{camera,clearing}=window.pairedCombat;
  const restore=seedGlobalRandom(1913),check=(ok,msg)=>{if(!ok)throw Error(id+' '+msg);};
  try{
    const w=makeSimWorld('warrior',1913),p=w.player,r=__game.renderer;
    w.loadZone('crossroads');p.invulnerable=true;
    const a=w.createMonster(monster,14,'enemy'),at=clearing(w,p,85);
    check(at,'missing clearing');a.tier=p.tier;a.pos={...at};p.pos={x:at.x-64,y:at.y+8};w.actors.push(a);
    const rules=a.brain.rules,idx=rules.findIndex(row=>row.actions?.some(v=>v.buff?.id===buff)),rule=rules[idx];
    check(rule,'missing buff rule');
    const helpers=[];
    for(let j=0;j<(rule.when.alliesWithin?.count??0);j++){
      const ally=w.createMonster('zombie',a.level,'enemy');
      ally.faction=a.faction;ally.tier=a.tier;
      ally.pos=w.findFreeSpot({x:at.x+50+j*29,y:at.y+34-j*41},ally.radius,a.tier);
      helpers.push(ally);w.actors.push(ally);
    }
    a.aiTargetId=p.id;
    a.aiRuleState=rules.map((_,i)=>({until:0,readyAt:w.time+(i===idx ? .63 : 90),fired:false}));
    if(rule.when.lifeBelow)a.life=a.maxLife()*(rule.when.lifeBelow+.012);
    __game.settings().floatKinds=Object.fromEntries(floatKinds().map(k=>[k.id,before]));
    const seen=new Set(),say=w.text.bind(w);w.text=(...args)=>{seen.add(args[1]);args[7]??=0;return say(...args);};
    const poseRow=()=>a.tellSpecs?.findIndex(s=>s.channel.part?.kind===part)??-1;
    const tick=()=>{for(const body of [...w.actors])if(body!==p&&!body.dead)updateAI(body,w,1/60);w.update(1/60);};
    r.worldOnly=false;r.directorCinematic=false;
    const cam=camera(w,r,before),tiles=[],frames=[],markers=[],pairing={camera:[]};
    let began,original,open,source;
    const ease=x=>{const u=Math.max(0,Math.min(1,x));return u*u*(3-2*u);};
    for(let i=0;i<=(began??170)+68;i++){
      if(rule.when.lifeBelow&&i===18){
        const hit=makeSkillInstance(SKILLS.cleave,1);a.es=0;
        for(let n=0;n<8&&a.life>=a.maxLife()*rule.when.lifeBelow;n++)w.resolveHit(p,hit,a,1,0,{physical:a.maxLife()*.042},true);
        check(a.life>0&&a.life<a.maxLife()*rule.when.lifeBelow,'health gate not crossed by Cleave');
      }
      tick();
      const active=a.buffs.get(buff);
      if(active&&began===undefined){began=i;source={...a.pos};markers.push({label:'Buff applied',seconds:i/60});}
      check(began!==undefined||i<170,'AI did not apply buff');
      check(!helpers.some(h=>h.buffs.has(buff))&&!p.buffs.has(buff),'buff jumped to a bystander');
      if(!before&&began===undefined)check(!a.tells?.[poseRow()],'worn art showed early');
      if(!before&&began!==undefined&&!open)open=a.tellMotion?.find(e=>e.row===poseRow()&&e.to===1);
      if(i%3)continue;
      const since=began===undefined?-120:i-began,m=ease((since-11)/27);
      const wide=Math.max(290,caption.length*10.6),span=wide+(Math.max(142,a.radius*7)-wide)*m;
      const focus={x:a.pos.x+((source?.x??a.pos.x)-a.pos.x)*(1-m),y:a.pos.y-9+((source?.y??a.pos.y)-a.pos.y)*(1-m)};
      const resume=seedGlobalRandom(81000+i);
      let tile;try{r.setBaseZoom(Math.min(3,620/span));tile=cam.render(focus,span);}finally{resume();}
      pairing.camera.push([i,Math.round(focus.x*100),Math.round(focus.y*100),Math.round(span*100)]);
      tiles.push({tick:i,tile});
      if(i===9&&!before)frames.push(cam.still('Before the call','The caller before the buff takes effect.',tile));
      if(since>=8&&since<11&&before){
        const line=w.texts.find(t=>t.text===caption);
        check(line&&Math.abs(line.pos.x-focus.x)<span*.40&&Math.abs(line.pos.y-focus.y)<span*.27,'caption outside original frame');
        original=cam.still('Original call',caption,tile);
      }
      if(!before&&since>=20&&since<23)frames.push(cam.still('Opening',cue,tile));
      if(!before&&since>=49&&since<52)frames.push(cam.still('While active',note,tile));
    }
    check(seen.has(caption)===before,'unexpected caption emission');check(!!a.buffs.get(buff),'buff failed to persist');
    if(!before){
      check(open?.from===0&&a.tells?.[poseRow()]===1,'art failed to open and hold');
      if(a.buffs.get(buff).remaining<10){
        for(let j=0;j<450&&a.buffs.has(buff);j++)tick();
        check(!a.buffs.has(buff)&&!a.dead,'buff did not expire on a living caller');
        let closed=false;
        for(let j=0;j<60;j++){tick();if(a.tellMotion?.some(e=>e.row===poseRow()&&e.from===1&&e.to===0))closed=true;}
        check(closed&&!a.tells?.[poseRow()],'art did not fold away on expiry');
      }
    }
    const motion=cam.pack(tiles,markers);
    return before?{id,original,motion,pairing,paired:true}:{id,name,previousCaption:caption,archiveOwner:monster,frames,defaultFrame:2,note,motion,pairing,paired:true};
  }finally{restore();}
}
exports.inspectBatches=(win,base,refresh)=>{
  const rows=require('./empowerment-cases.cjs').buffs,id=process.env.POPUP_REVIEW_CASE;
  return batch.captureEncounters(win,base,refresh,process.argv.includes('--empowerment-buffs-before'),id?rows.filter(r=>r.id===id):rows,encounter);
};
