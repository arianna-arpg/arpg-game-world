const batch=require('./combat-popup-batch.cjs');
exports.entry=require('./field-dispatch-review.cjs').entry;
exports.buildPlugins=mode=>mode.endsWith('-before')?[{name:'original-crystal-courts',enforce:'pre',transform(src,id){
  if(!id.split('?')[0].replaceAll('\\','/').endsWith('/src/data/puzzles.ts'))return;
  const old=src.replace(/^    solveArt: '[a-z]+',\r?\n/gm,'');
  if(old===src)throw Error('Court preset authoring moved');return old;
}}]:[];
const cases=[["great_chord","harp","Each tuned crystal draws a vibrating string back to the heart."],["shatter_chord","mute","The strings slacken into broken lengths. Their last vibrations die at the stones."],["singing_refrain","song","Paired notes retrace the last phrase around the singing stones."],["glimmer_refrain","flies","Fireflies lift from the answered lamps and pass their light along the remembered phrase."],["rising_tempo","tempo","A bright striker taps successive bars in the order the player mastered."],["twin_accord","accord","Two filaments approach from the matched stones and weave into a clasp."],["ember_ring","ember","Each coal passes a low trail of sparks to the next until the circle catches."],["grave_exhumation","grave","Loose earth falls from each opened grave as a pale grave light rises."],["charged_lattice","rail","Copper rails conduct a final spark between adjacent crystals."],["kindled_wheel","wheel","A brass rim runs through the ring of stones, seating a tooth at each joint."],["crossed_lattice","cross","Riveted braces lock along the four arms of the cross."],["diamond_lattice","facet","Glass facets catch a running highlight around the cutout."],["hollow_lattice","stitch","Strands draw taut between connected stones, leaving the missing cells open."]].map(([preset,form,note])=>({id:'court-'+preset.replaceAll('_','-'),preset,form,note}));
function encounter({id,preset,form,note,before}){
  const {makeSimWorld,seedGlobalRandom}=window.familyReview,{camera,arenaStage,originalCaption}=window.pairedCombat;
  const r=__game.renderer,s=__game.settings(),ctx=document.getElementById('game').getContext('2d'),fill=ctx.fillText;
  const prev=[r.directorFocus,r.directorCinematic,r.worldOnly,s.noticeChannels,s.floatKinds],undo=seedGlobalRandom(66803);
  const check=(ok,msg)=>{if(!ok)throw Error(id+' '+msg);};
  try{
    const w=makeSimWorld('warrior',66803),p=w.player;p.invulnerable=true;w.meta.xpNeeded=1e8;
    const zone=w.devMintTileset('meadow',0,8,{seed:77712});
    w.zone={...w.zone,objective:{kind:'puzzle',puzzle:preset,seal:true},puzzles:[]};w.objectiveDone=false;
    w.bootPuzzles(w.zone,[arenaStage(w)]);const run=w.puzzles.find(a=>a.isObjective);
    check(run?.spec.label&&!run.done,'missing live court');
    const st=run.state,ns=run.nodes,at=run.at;
    const name=run.spec.label.replace(/^the /i,'').replace(/^./,c=>c.toUpperCase()),caption=run.spec.label+' resolved! +'+(40+w.zone.level*30)+' xp';
    const fx='world:puzzleFinish_'+form,ability=p.skills.find(inst=>inst?.def.baseDamage)??p.skills.find(inst=>inst);
    p.pos={...at};const advance=n=>{for(let i=0;i<n;i++)w.update(1/60);};
    let order=[];
    if(run.kind.id==='chord')order=ns.map((n,i)=>n.tone===st.goal?-1:i).filter(i=>i>=0);
    else if(run.kind.id==='refrain'){
      for(let i=0;i<1200&&st.phase!=='answer';i++)w.update(1/60);
      check(st.phase==='answer','ring never yielded to player');order=[...st.seq];
    }else if(run.kind.id==='tempo')order=[...st.order];
    else if(run.kind.id==='accord'){const half=ns.length/2;for(let j=0;j<half;j++)order.push(j,j+half);}
    else if(run.kind.id==='ember')order=ns.map((_,i)=>i);
    else if(run.kind.id==='exhumation'){for(let d=0;d<st.need;d++)ns.forEach((_,i)=>order.push(i));}
    else if(run.kind.id==='lattice'){
      const N=ns.length,lit=st.lit.reduce((bits,v,i)=>bits|(Number(!v)<<i),0);
      const masks=ns.map((_,i)=>{
        const w=st.w,neighbors=st.adj?.[i]??[i%w>0?i-1:-1,i%w<w-1?i+1:-1,i-w,i+w];
        return neighbors.filter(j=>j>=0&&j<N).reduce((bits,j)=>bits|(1<<j),1<<i);
      });
      for(let bits=1;bits<(1<<N);bits++){
        let state=lit;for(let j=0;j<N;j++)if(bits&(1<<j))state^=masks[j];
        if(!state){order=ns.map((_,i)=>bits&(1<<i)?i:-1).filter(i=>i>=0);break;}
      }
    }
    check(order.length,'no legal solution');
    const idx=order.pop(),last=ns[idx],tone=run.kind.id==='chord'?st.goal:'physical';
    for(const i of order){w.knockFixtures(p,ns[i],tone,true);advance(2);}
    check(!run.done,'court completed before last strike');
    const gap=Math.hypot(at.x-last.pos.x,at.y-last.pos.y)||1;
    p.pos=w.findFreeSpot(w.clampPos({x:last.pos.x+28*(at.x-last.pos.x)/gap,y:last.pos.y+28*(at.y-last.pos.y)/gap},p.radius),p.radius);
    const guard=w.createMonster('yoke_mauler',2,'enemy');
    guard.pos=w.findFreeSpot(w.clampPos({x:p.pos.x+64,y:p.pos.y+22},guard.radius),guard.radius);w.actors.push(guard);
    const issued=[],ink=new Set(),speak=w.text.bind(w);w.text=(pt,txt,...args)=>{issued.push(txt);return speak(pt,txt,...args);};
    ctx.fillText=function(txt,...rest){ink.add(txt);return fill.call(this,txt,...rest);};
    s.floatKinds=Object.fromEntries(window.popupBatch.floatKinds().map(k=>[k.id,before]));s.noticeChannels=Object.fromEntries(['civic','world','events','war'].map(x=>[x,before]));
    r.worldOnly=true;r.directorCinematic=true;
    const x=ns.map(n=>n.pos.x),y=ns.map(n=>n.pos.y);
    const focus={x:(Math.max(...x)+Math.min(...x))/2,y:(Math.max(...y)+Math.min(...y))/2};
    const span=Math.max(245, Math.max(...x)-Math.min(...x)+75,(Math.max(...y)-Math.min(...y)+66)*1.6);
    const cam=camera(w,r,before,480,300,true);r.setBaseZoom(2);r.directorFocus=focus;
    const draw=i=>{const restore=seedGlobalRandom(3191+i);try{return cam.render(focus,span);}finally{restore();}};
    w.flashes=[];w.texts=[];w.notices=[];for(let j=0;j<8;j++)draw(j);
    const frames=[],tiles=[];let birth=-1,original,visible=0;
    for(let i=0;i<=222;i++){
      const restore=seedGlobalRandom(9011+i);
      try{
        if(i===30){p.aimPos={...last.pos};p.facing=Math.atan2(last.pos.y-p.pos.y,last.pos.x-p.pos.x);
          w.resolveHit(p,ability,last,1,0,{[tone]:500},true);}
        w.update(1/60);
      }finally{restore();}
      const art=w.flashes.filter(f=>f.fx===fx);
      if(birth<0&&run.done&&w.objectiveDone){
        birth=i;check(w.objectiveDone&&w.completedObjectives.has(zone),'objective not banked');
        check(before?issued.includes(caption):!issued.includes(caption)&&issued.includes('+'+(40+w.zone.level*30)+' xp'),'payout or caption '+JSON.stringify(issued));
        if(!before){
          const wire=window.odysseyCourse.campaignPacket(w,1).flashes.filter(f=>f.fx===fx);
          check(wire.length===art.length&&art.length>0,'did not replicate complete finish');
          check(art.every(f=>ns.some(n=>Math.hypot(n.pos.x-f.pos.x,n.pos.y-f.pos.y)<1&&n.tier===f.recoveryCueTier)),'floating endpoints');
          if(run.kind.id==='accord')check(art.length===ns.length/2,'duplicate pair');
        }
      }
      if(i%3)continue;
      ink.clear();const tile=draw(i);
      if(before&&birth>=0){originalCaption(r,s,w,tile,focus,span,false,caption,ink);if(!original&&ink.has(caption))original=cam.still('Original objective message',caption,tile);}
      if(!before){
        check(!issued.includes(caption)&&!ink.has(caption),'narration returned');
        if(art.length&&i%12===0){
          const all=w.flashes;let control;try{w.flashes=all.filter(f=>f.fx!==fx);control=draw(i);}finally{w.flashes=all;}
          const bytes=c=>c.getContext('2d').getImageData(0,0,480,300).data,a=bytes(tile),b=bytes(control);let n=0;
          for(let j=0;j<a.length;j+=4)if(Math.max(Math.abs(a[j]-b[j]),Math.abs(a[j+1]-b[j+1]),Math.abs(a[j+2]-b[j+2]))>20)n++;
          if(n>70)visible++;
        }
      }
      const label=({0:'Final stroke pending',48:'First response',84:'The court answers',120:'Settling',222:'Aftermath'})[i];
      if(label)frames.push(cam.still(label,note,tile));tiles.push({tile});
    }
    check((birth===30||birth===31)&&(before?original:visible>=2&&!w.flashes.some(f=>f.fx===fx)),'failed solve or visibility '+JSON.stringify({birth,visible,tone,target:last.tone,order,idx,state:st,issued}));
    const pairing={focus,span,idx,at,birth,zone},motion=cam.pack(tiles,[{label:name,seconds:birth/60}]);
    if(before)return{id,paired:true,pairing,original,motion};
    const sites=[{file:'src/engine/world.ts',line:74675}];
    return{id,paired:true,pairing,motion,name,note,previousCaption:caption,defaultFrame:2,frames,archiveSites:sites,recordedAt:sites,archiveOwner:id};
  }finally{ctx.fillText=fill;[r.directorFocus,r.directorCinematic,r.worldOnly,s.noticeChannels,s.floatKinds]=prev;undo();}
}
exports.inspectBatches=(win,dir,refresh)=>{
  const ids=process.env.POPUP_REVIEW_CASE?.split(',');
  return batch.captureEncounters(win,dir,refresh,process.argv.includes('--puzzle-finish-before'),cases.filter(c=>!ids||ids.includes(c.id)),encounter);
};
