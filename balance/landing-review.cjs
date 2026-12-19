// Use real pointer capture, the live target under the cursor, and real Art
// compatibility checks. A refused preview should send no transaction.
const assert=require('node:assert/strict');
function roster(api){
  const rows=[];
  for(const [skill,other,match,wrong] of [['cleave','firebolt','brutality','splitting'],['firebolt','cleave','splitting','brutality']]){
    for(const [source,where,reason] of [
      ['bag','slot','fit'],['bag','slot','duplicate'],['bag','slot','hot'],['bag','slot','foe'],
      ['bag','rack','capacity'],['bag','empty','unbound'],['bag','card','fit'],
      ['seated','slot','fit'],['seated','slot','hot'],['seated','slot','foe'],['seated','reorder','foe'],
      ['stored','slot','duplicate'],['stored','slot','full'],['stored','slot','hot'],
      ['stored','cell','foe'],['seated','cell','hot']
    ]){
      const support=reason==='fit'?wrong:source==='seated'||reason==='capacity'?'efficiency':match;
      const [title,detail]={
        fit:['Incompatible','The two halves recoil without joining.'],
        duplicate:['Already inscribed','Twin impressions repel the duplicate.'],
        hot:['Combat delay','The character entered combat during the drag.'],
        foe:['Foes nearby','A foe closed in before the drop.'],
        capacity:['Choose a socket','All sockets are filled. Target a specific Inscription to replace it.'],
        unbound:['Empty seat','Bind an Art before adding an Inscription.'],
        full:['Full pack','The displaced Inscription has no empty cell to return to.']
      }[reason];
      const loc={slot:'Socket',card:'Card',rack:'Rack',reorder:'Reorder',empty:'Rack',cell:'Bag'}[where];
      const name=api.SKILLS[skill].name+' · '+loc+' · '+title+' · '+source;
      const note=api.supports[support].name+' · '+detail+' The original contents stay in place.';
      rows.push({id:['tension',skill,source,where,reason].join('-'),name,note,source,where,skill,other,reason,support,match});
    }
  }
  return rows;
}
exports.entry=require('./oath-review.cjs').entry+
  '\nimport {SUPPORTS as landDefs} from "./data/supports";'+
  '\nimport {dndCarried as landCarry} from "./ui/dnd";'+
  '\nimport {freeCellCount as landRoom} from "./engine/gemitems";'+
  '\nwindow.landingReview={...window.oathReview,supports:landDefs,carry:landCarry,room:landRoom,roster:'+roster.toString()+'};';
async function stage(row,prior){
  const api=window.landingReview,r=__game.renderer,ui=__game.ui,opt=__game.settings();
  const check=(ok,msg)=>{if(!ok)throw Error(row.id+' '+msg);};
  const restore=window.familyReview.seedGlobalRandom(312104);
  const saved=[ui.getWorld,ui.getAccount,opt.floatKinds,opt.noticeChannels,r.directorCinematic,r.worldOnly,r.baseZoom,r.directorFocus];
  const {skill,other,source,where,reason,support,match}=row;
  const w=api.makeSimWorld(skill==='cleave'?'warrior':'magician',47001),p=w.player,s=w.localSeat,m=s.meta;
  w.loadZone('crossroads');
  w.actors=w.actors.filter(a=>a.team!=='enemy');p.invulnerable=true;
  p.skills.fill(null);m.knownSkills.clear();
  const art=api.makeSkillGem(api.SKILLS[skill],4,'rare');
  p.skills[0]=art;m.knownSkills.set(skill,art);
  const gem=id=>({def:api.supports[id],level:2});
  const put=(a,i,id)=>{
    check(w.canSocketFitAt(a,i,gem(id)),'incompatible setup '+id);
    a.sockets[i]=gem(id);
  };
  check(art.sockets.length>=2,'few sockets');
  const duplicate=reason==='duplicate',full=reason==='full';
  if(duplicate)put(art,1,match);
  if(full||reason==='hot'&&where==='slot'||reason==='foe'&&where==='slot')put(art,0,support===match?'efficiency':match);
  if(reason==='capacity'){
    for(let i=0;i<art.sockets.length;i++){
      const pool=w.supportDropPool(100);
      const def=pool.find(d=>d.id!==support&&w.canSocketFitAt(art,i,gem(d.id)));
      check(def,'pool');put(art,i,def.id);
    }
  }
  const index=where==='reorder'?1:0;
  let origin;
  if(source==='bag'){
    const item=w.grantSupportGemItem(s,gem(support));
    origin='gearItem:'+item.uid;
  }else if(source==='stored'){
    const stored=api.makeSkillGem(api.SKILLS[skill],4,'rare');put(stored,0,support);
    const item=w.grantSkillGemItem(s,stored);
    origin='bagSockGem:'+item.uid+':0';
  }else{
    const a=where==='reorder'||where==='cell'?art:api.makeSkillGem(api.SKILLS[other],4,'rare');
    if(a!==art){p.skills[1]=a;m.knownSkills.set(other,a);}
    put(a,0,support);origin='sockGem:'+a.def.id+':0';
  }
  if(full)while(api.room(m.items)>0)check(w.grantSupportGemItem(s,gem('efficiency')),'room');
  const dest=where==='rack'?'rackSeat:0':where==='empty'?'rackSeat:1':where==='card'?'gemSock:'+skill:
    where==='cell'?'bagCell:3:2':'gemSlot:'+skill+':'+index;
  const button=()=>document.querySelector('[data-drop="'+dest+'"]');
  await api.warm([skill]);
  ui.getWorld=()=>w;ui.getAccount=()=>w.account;
  opt.floatKinds=Object.fromEntries(window.popupBatch.floatKinds().map(k=>[k.id,prior]));
  opt.noticeChannels=Object.fromEntries(['world','events','war','civic'].map(k=>[k,prior]));
  r.directorCinematic=false;r.worldOnly=true;r.setBaseZoom(1.12);
  const cam=window.pairedCombat.camera(w,r,prior,480,114,true),focus={x:p.pos.x,y:p.pos.y-20};
  const draw=i=>{
    const reset=window.familyReview.seedGlobalRandom(17213+i);
    try{return cam.render(focus,480);}finally{reset();}
  };
  for(let i=0;i<4;i++){for(let j=0;j<48;j++)w.update(1/60);draw(0);}

  w.lastCombatAt=-999;
  ui.toggleBuildPanel();
  const src=document.querySelector('[data-drag="'+origin+'"]');
  check(src&&button(),'missing '+origin+' -> '+dest);
  const motion=ui.inscriptionMotion,inkCanvas=()=>document.querySelector('canvas[data-inscription-refusal]');
  const tiles=[],frames=[],calls=[],hit=5;
  let rect,lastImage,contact,active=0,orders=0;
  const speak=w.text.bind(w),request=w.requestMeta.bind(w);
  w.text=(pt,msg,...args)=>{calls.push(msg);return speak(pt,msg,...args);};
  w.requestMeta=a=>{orders++;return request(a);};
  const state=()=>JSON.stringify([m.items,Array.from(m.knownSkills.values(),a=>a.sockets.map(x=>x?.def.id))]);
  const fire=(elem,event,x,y)=>elem.dispatchEvent(new PointerEvent(event,{bubbles:true,cancelable:true,button:0,buttons:event==='pointerup'?0:1,clientX:x,clientY:y,pointerId:1,pointerType:'mouse'}));
  const before=state();
  api.live={
    rect(){
      document.getAnimations().forEach(a=>{if(a.effect?.getComputedTiming().iterations!==Infinity)try{a.finish();}catch{}});
      src.scrollIntoView({behavior:'instant',block:'nearest'});
      const a=src.getBoundingClientRect(),sx=Math.round(a.left+a.width/2),sy=Math.round(a.top+a.height/2);
      fire(src,'pointerdown',sx,sy);fire(src,'pointermove',sx+15,sy);
      check(api.carry()?.kind===origin.split(':')[0],'no lift '+origin);
      const t=button();
      t.scrollIntoView({behavior:'instant',block:'center'});
      const b=t.getBoundingClientRect();
      let x=Math.round(b.left+b.width/2),y=Math.round(b.top+b.height/2);
      if(where==='card'){x=Math.round(b.left+12);y=Math.round(b.top+18);}
      const actual=()=>document.elementFromPoint(x,y)?.closest('[data-drop]')?.dataset.drop;
      if(actual()!==dest){
        const trail=[];
        for(let e=t;e;e=e.parentElement)trail.push([e.id||e.className?.slice?.(0,14),getComputedStyle(e).pointerEvents,e.inert].join('/'));
        check(false,'landing '+dest+' vs '+actual()+' '+[x,y,b.width,b.height]+' '+trail);
      }
      fire(t,'pointermove',x,y);
      contact=[x,y];
      rect={width:480,height:222,x:Math.max(0,Math.min(innerWidth-480,x-240)),y:Math.max(0,Math.min(innerHeight-222,y-124))};
      return rect;
    },
    click(){
      if(reason==='hot')w.lastCombatAt=w.time;
      if(reason==='foe'){
        const foe=w.createMonster('dire_wolf',1,'enemy');foe.tier=p.tier;
        foe.pos={x:p.pos.x+95,y:p.pos.y};w.actors.push(foe);
      }
      calls.length=w.texts.length=w.notices.length=0;
      fire(button(),'pointerup',...contact);
      check(!api.carry()&&!orders&&before===state(),'commit '+orders);
      check(!calls.length,'unexpected caption '+calls);
      if(!prior){
        check(inkCanvas()&&!w.texts.length&&!w.notices.length,'no rejection');
        check(inkCanvas().dataset.inscriptionRefusal===reason,'expected '+reason+' got '+inkCanvas().dataset.inscriptionRefusal);
      }
    },
    advance(i){
      if(prior||i<hit)return;
      motion.frame((i-hit)*50);
      const c=inkCanvas();
      if(i===49)check(!c,'ink stuck');
      if(!c)return;
      const b=c.getBoundingClientRect(),a=c.getContext('2d').getImageData(0,0,c.width,c.height).data;
      let n=0;
      for(let j=3;j<a.length;j+=4)if(a[j]>90){
        n++;
        const x=b.x+((j>>2)%c.width)*b.width/c.width,y=b.y+Math.floor((j>>2)/c.width)*b.height/c.height;
        check(x>=rect.x&&x<rect.x+rect.width&&y>=rect.y&&y<rect.y+rect.height,'clipped '+[x,y,rect.x,rect.y]);
      }
      if(n>65)active++;
    },
    async collect(i,src){
      if(src){lastImage=new Image();lastImage.src=src;await lastImage.decode();}
      const tile=document.createElement('canvas');tile.width=480;tile.height=338;
      const g=tile.getContext('2d'),strip=draw(i);
      g.drawImage(strip,0,0);g.fillStyle='#b18a50';g.fillRect(0,114,480,2);g.drawImage(lastImage,0,116);
      tiles.push({tile});
      const j=[4,11,20,28,49].indexOf(i);
      if(j>=0)frames.push(cam.still(['Before','Approach','Contact','Release','Settled'][j],row.note,tile));
      if(i>=hit)for(let j=0;j<3;j++)w.update(1/60);
    },
    finish(){

      if(!prior){
        check(active>=12,'insufficient motion '+active);
        const pixels=i=>tiles[i].tile.getContext('2d').getImageData(0,116,480,222).data;
        const a=pixels(20),b=pixels(49);
        let change=0;for(let j=0;j<a.length;j+=4)if(Math.abs(a[j]-b[j])+Math.abs(a[j+1]-b[j+1])+Math.abs(a[j+2]-b[j+2])>85)change++;
        check(change>100,'invisible overlay '+change);
      }


      const pairing={contact,zone:w.zone.id,skill,support,source,dest};
      const motion=window.pairedCombat.camera(w,r,prior,480,338).pack(tiles,[{label:row.name,seconds:hit/20}]);
      const previousCaption='Drop declined without a caption';
      if(prior)return {original:cam.still('Original',previousCaption,tiles[10].tile),originalMotion:motion,pairing};
      return {id:row.id,name:row.name,note:row.note,previousCaption,frames,defaultFrame:2,motion,pairing,recordedAt:[],archiveSites:[],relatedCaptions:[]};
    },
    checkRetry(){check(!api.carry()&&state()===before,'cargo changed');},
    stop(){
      motion?.stop();ui.hideAll();
      [ui.getWorld,ui.getAccount,opt.floatKinds,opt.noticeChannels,r.directorCinematic,r.worldOnly]=saved;
      r.setBaseZoom(saved[6]);r.directorFocus=saved[7];restore();delete api.live;
    }
  };
}
exports.inspectBatches=require('./controller-capture.cjs').controllerCapture('landing',stage,(row,take,base)=>{
  assert.deepEqual(take.pairing,base.pairing,row.id+' different action');
});

// Retain the original release path for comparison. The new UI only
// responds to the optional refused hook, absent from this control build.
exports.buildPlugins=mode=>!mode.endsWith('-before')?[]:[{
  name:'original-landing',enforce:'pre',
  transform(src,id){
    if(!id.replaceAll('\\','/').endsWith('/src/ui/dnd.ts'))return;
    src=src.replaceAll('\r\n','\n');
    for(const [old,now] of [
    [
        "  accepts(payload: DragPayload, arg: string): boolean;",
        "  accepts(payload: DragPayload, arg: string, committing?: boolean): boolean;\n  /** Only on an attempted landing, never during hover, cancellation, or\n   * a new mark sweep. True consumes a click without consuming the carry. */\n  refused?(payload: DragPayload, arg: string, el: HTMLElement): boolean;"
    ],
    [
        "function acceptingTarget(t: ReturnType<typeof parseAttr>):",
        "function acceptingTarget(t: ReturnType<typeof parseAttr>, committing = false):"
    ],
    [
        "def?.accepts(carried, t.arg) ?",
        "def?.accepts(carried, t.arg, committing) ?"
    ],
    [
        "/** The accepting target under a viewport point, or null. */\nfunction targetAt(x: number, y: number): { def: DropTargetDef; arg: string; el: HTMLElement } | null {\n  if (!carried) return null;\n  return acceptingTarget(parseAttr(document.elementFromPoint(x, y), 'data-drop'));\n}",
        "/** Recheck the live target on release. A preview can predate a new\n * attacker, a removed item, or a change to the destination socket. */\nfunction landingAt(x: number, y: number) {\n  const under = document.elementFromPoint(x, y);\n  const t = parseAttr(under, 'data-drop');\n  const hit = acceptingTarget(t, true);\n  if (hit || !carried || !t) return { hit, refused: false };\n  const source = parseAttr(under, 'data-drag');\n  if (source?.kind === carried.kind && source.arg === carried.arg) return { hit, refused: false };\n  return { hit, refused: TARGETS.get(t.kind)?.refused?.(carried, t.arg, t.el) };\n}"
    ],
    [
        "    drop(targetAt(e.clientX, e.clientY));",
        "    drop(landingAt(e.clientX, e.clientY).hit);"
    ],
    [
        "      const hit = targetAt(e.clientX, e.clientY);",
        "      const { hit, refused } = landingAt(e.clientX, e.clientY);\n      if (refused) { e.preventDefault(); e.stopPropagation(); return; }"
    ]
]){
      assert.equal(src.split(now).length,2,'Original drop path drift');
      src=src.replace(now,()=>old);
    }
    return src;
  }
}];
