const assert=require('node:assert/strict');
// Live Art tree clicks, with both ordinary locked nodes and stale views.
// A second validation runs the host gate directly on the same build.
function roster(api){
  const cases=[];
  const lanes=["cleave","frost_nova","silvered_speculum","rootstock_bulb","leyden_needle","summon_skeleton_mage","doom_bell","spear_recall"];
  const reasons={
    bind:['Choosing a branch','The chosen node lights as the opposite branch closes under parchment. The root and usable links stay clear.'],
    path:['Missing prerequisite','A thread runs back up the unwalked links. Its first available ancestor catches the light.'],
    fork:['Opposing branch','The sealed side takes on the paper texture from the Passive tree. The chosen branch remains clear.'],
    sealed:['Sealed descendant','The paper brightens over the whole closed branch, including its unreachable descendants.'],
    level:['Tree asleep','The next stair never seats. The root stays dim until the Art reaches its opening level.'],
    next:['Next Ability point','The empty socket reaches toward the next milestone. No point has been earned yet.'],
    full:['Point budget spent','The filled rack shuts against another point. Every ordinary Ability point is already committed.'],
    passive:['Empowerment only','A green shoot returns to the passive socket. The remaining point cannot buy this branch.'],
    hot:['Still in combat','The control glows red and recoils. Let combat cool before allocating the point.'],
    foe:['Foes nearby','The control glows red and recoils. An enemy is close enough to block the allocation.'],
    dormant:['Awakening unavailable','A veiled eye closes over the node. This Art no longer has access to its tree.'],
  };
  for(const [i,skill] of lanes.entries()){
    const def=api.SKILLS[skill],g=api.treeGraph(def);
    const roots=g.rootChildren.map(id=>g.nodes.get(id));
    const fork=roots.filter(n=>n.excludes.size)[i%2],other=[...fork.excludes][0];
    const plain=roots.find(n=>api.empowermentPassive(def,n.id));
    const child=g.order.map(k=>g.nodes.get(k)).find(n=>n.links.includes(fork.id));
    const tip=g.order.map(k=>g.nodes.get(k)).find(n=>n.links.includes(child.id));
    for(const [reason,[title,note]] of Object.entries(reasons)){
      const route=['path','sealed'].includes(reason),deep=route&&i%2===0;
      const node=deep?tip:route||reason==='passive'?child:fork;
      const need=deep?[fork.id,child.id]:node===child?[fork.id]:[];
      const pre=['fork','sealed'].includes(reason)?[other]:reason==='passive'?[fork.id]:
        reason==='next'?[plain.id]:reason==='full'?Array(api.SKILL_LEVEL_BANDS.length).fill(plain.id):[];
      const level=reason==='level'?def.tree.level-1:['next','passive'].includes(reason)?def.tree.level:api.MAX_SKILL_LEVEL;
      // Render an affordable choice first for the stale-intent course.
      // The standing course instead starts in its actual locked state.
      const stale=i%2===0&&!['bind','hot','foe'].includes(reason);
      cases.push({id:'branch-'+reason+'-'+skill.replaceAll('_','-'),name:def.name+' · '+title,reason,skill,node:node.id,level,pre,need,stale,
        note:node.node.name+' · '+note+(reason==='dormant'?' Access changes after opening.':stale?' The panel was open when eligibility changed.':'')});
    }
  }
  for(const [i,def] of Object.values(api.SKILLS).filter(d=>d.tree&&!d.tree.nodes).entries()){
    const g=api.treeGraph(def),fork=g.rootChildren.map(k=>g.nodes.get(k)).find(n=>n.excludes.size);
    const reason=['hot','foe','fork','dormant','next'][i%5],first=g.rootChildren.find(k=>!g.nodes.get(k).excludes.size);
    cases.push({id:'branch-chooser-'+def.id.replaceAll('_','-'),name:def.name+' · '+reasons[reason][0]+' / chooser',
      reason,node:fork.id,skill:def.id,level:reason==='next'?def.tree.level:api.MAX_SKILL_LEVEL,stale:true,chooser:true,need:[],
      pre:reason==='fork'?[[...fork.excludes][0]]:reason==='next'?[first]:[],note:(reason==='fork'?'The sealed row takes on the Passive tree paper.':reasons[reason][1])+' The blocked choice stays open.'});
  }
  return cases;
}
exports.entry=require('./oath-review.cjs').entry+
  '\nimport { SKILL_LEVEL_BANDS as branchBands } from "./engine/skills";'+
  '\nimport { empowermentPassive as branchPassive } from "./engine/skillEmpowerment";'+
  '\nwindow.branchReview={...window.oathReview,SKILL_LEVEL_BANDS:branchBands,empowermentPassive:branchPassive,roster:'+roster.toString()+'};';

async function stage(row,prior){
  const api=window.branchReview,r=__game.renderer,ui=__game.ui,opt=__game.settings();
  const check=(ok,msg)=>{if(!ok)throw Error(row.id+' '+msg);};
  const restore=window.familyReview.seedGlobalRandom(63207);
  const saved=[ui.getWorld,ui.getAccount,opt.floatKinds,opt.noticeChannels,opt.treePrompt,r.directorCinematic,r.worldOnly,r.baseZoom];
  const {reason,skill,node,chooser,pre,need,level,stale}=row;
  const field=['hot','foe'].includes(reason),bind=reason==='bind';
  const w=api.makeSimWorld('warrior',57431),s=w.localSeat,m=s.meta,p=s.actor;
  w.loadZone(field?'crossroads':'lastlight');
  p.invulnerable=true;
  const def=api.SKILLS[skill],inst=api.makeSkillGem(def,api.MAX_SKILL_LEVEL,'legendary');
  m.knownSkills.clear();p.skills.fill(null);m.knownSkills.set(skill,inst);p.skills[3]=inst;
  inst.treeNodes=[...need];
  const restrict=()=>{
    inst.treeNodes=[...pre];inst.level=level;
    if(reason==='passive')inst.empowermentRank=1;
    if(reason==='dormant')w.netMemoryAccess={progression:true,tree:[]};
    if(reason==='hot')w.lastCombatAt=w.time;
    if(reason==='foe'){
      const foe=w.createMonster('zombie',1,'enemy');foe.tier=p.tier;
      foe.pos={x:p.pos.x+78,y:p.pos.y};w.actors.push(foe);
      check(w.isPressingFoe(foe,p.pos,p.tier),'foe not in range');
    }
    w.recalcSeat(s);
  };
  w.recalcSeat(s);
  ui.getWorld=()=>w;ui.getAccount=()=>w.account;opt.treePrompt=true;
  opt.floatKinds=Object.fromEntries(window.popupBatch.floatKinds().map(k=>[k.id,prior]));
  opt.noticeChannels=Object.fromEntries(['world','events','war','civic'].map(k=>[k,prior]));
  r.directorCinematic=false;r.worldOnly=true;r.setBaseZoom(1.18);
  const cam=window.pairedCombat.camera(w,r,prior,480,90,true);
  const focus={x:p.pos.x,y:p.pos.y-18};
  const draw=i=>{
    const reset=window.familyReview.seedGlobalRandom(57213+i);
    try{return cam.render(focus,480);}finally{reset();}
  };
  for(let i=0;i<5;i++){for(let j=0;j<4;j++)w.update(1/60);draw(0);}
  if(!stale&&reason!=='dormant')restrict();
  await api.warm([skill]);
  if(chooser)ui.showTreePopup(s.id,skill);else ui.openSkillTree(skill,s.id);
  const panel=chooser?ui.treePopup:ui.skillTreePanes.get(skill)?.el;
  const target=()=>panel?.querySelector(chooser?'[data-poppick="'+node+'"]':'.st-node[data-node="'+node+'"]');
  const button=target();check(button,'missing node');
  button.scrollIntoView({block:'nearest',inline:'nearest',behavior:'instant'});
  const source=()=>{const b=target().getBoundingClientRect();return [Math.round(b.x+b.width/2),Math.round(b.y+b.height/2)];};
  const popup=chooser||stale&&!field&&reason!=='dormant';
  const tiles=[],frames=[],ink=new Set(),calls=[];
  let engravings=[];
  const paper=()=>panel.querySelector('canvas[data-branch-paper]');
  const lock=reason==='sealed'||reason==='fork';
  let left=false,right=false,firstSheet;
  const hit=5,stop=49;
  let reasonText,contact,lastImage,active=0;
  const original=w.text.bind(w);
  w.text=(at,msg,...rest)=>{calls.push(msg);return original(at,msg,...rest);};
  api.live={
    rect(){
      const [x,y]=contact=source(),b=panel.getBoundingClientRect();
      check(x>=0&&x<innerWidth&&y>=0&&y<innerHeight,'clipped node '+contact);
      // Leave more room in the direction of the root and point ledger.
      if(bind){
        const svg=panel.querySelector('.st-svg').getBoundingClientRect();
        return {width:480,height:264,x:Math.round(svg.x+svg.width/2-240),y:Math.round(svg.y+svg.height/2-132)};
      }
      const dx=chooser?0:Math.max(-126,Math.min(126,b.left+b.width/2-x));
      const dy=chooser?0:Math.max(-60,Math.min(60,b.top+b.height/2-y));
      return {width:480,height:264,x:Math.round(Math.max(0,Math.min(innerWidth-480,x+dx-240))),y:Math.round(Math.max(0,Math.min(innerHeight-264,y+dy-132)))};
    },
    click(){
      if(stale||reason==='dormant')restrict();
      reasonText=w.memorySecondaryRefusal(skill)??api.treeNodeRefusal(inst,node)??w.swapRefusal(s,'socket');
      if(bind){
        check(!reasonText&&button.classList.contains('available'),'fork was not open');
        calls.length=w.texts.length=w.notices.length=0;
        button.dispatchEvent(new MouseEvent('click',{bubbles:true,cancelable:true}));
        check(!calls.length&&!w.texts.length&&!w.notices.length,'unexpected selection popup');
        check(inst.treeNodes?.length===1&&inst.treeNodes[0]===node&&w.lastOath.get(s)?.node===node,'selection lost');
        check(api.treeSealedSet(def,inst.treeNodes).size>0,'no opposition');
        if(!prior)check(source().every((v,j)=>Math.abs(v-contact[j])<2),'chart jumped on selection');
        engravings=panel.getAnimations({subtree:true}).filter(a=>a.effect?.target?.closest('.arts-cue'));
        for(const a of engravings)a.pause();
        return;
      }
      check(reasonText,'eligible on click');
      check(!field||w.swapReadiness(s,'socket').remaining>0===(reason==='hot'),'wrong combat gate');
      check(!stale||chooser||button.classList.contains('available'),'not armed');
      calls.length=w.texts.length=w.notices.length=0;
      button.dispatchEvent(new MouseEvent('click',{bubbles:true,cancelable:true}));
      check(calls.length===(prior&&popup?1:0)&&(!calls.length||calls[0]===reasonText),'wrong message '+JSON.stringify(calls)+' '+reasonText);
      check(JSON.stringify(inst.treeNodes??[])===JSON.stringify(pre)&&!w.lastOath?.get(s),'spent a point');
      if(prior)return;
      check(!Object.values(opt.floatKinds).some(Boolean)&&!Object.values(opt.noticeChannels).some(Boolean),'combat text enabled');
      check(!w.texts.length&&!w.notices.length,'unexpected text');
      const live=ui.branchMotion;
      check(target()?.isConnected&&live?.reason===reason,'expected '+reason+', got '+live?.reason);
      // Confirm a rejected packet is silent and cannot mutate the same seat.
      w.pickTreeNode(skill,node,s);
      check(!calls.length&&JSON.stringify(inst.treeNodes??[])===JSON.stringify(pre),'host refusal');
    },
    advance(i){
      if(i<hit)return;
      const elapsed=(i-hit)*50;
      if(!prior) {
        ui.branchVeil.frame(panel,elapsed);
        if((bind||lock)&&!chooser){
          const sheet=paper();
          check(sheet,'missing parchment');
          const {box}=api.treeGraph(def);
          if(i===hit)firstSheet=sheet.toDataURL();
          if(i===hit+12)check(firstSheet!==sheet.toDataURL(),'sheet motion missing');
          if(i===stop){
            const blocked=api.treeSealedSet(def,inst.treeNodes);
            const alpha=({x,y})=>sheet.getContext('2d').getImageData(Math.floor((x-box.minX)/box.w*sheet.width),Math.floor((y-box.minY)/box.h*sheet.height),1,1).data[3];
            check(!alpha({x:0,y:0}),'root covered');
            for(const point of api.treeGraph(def).nodes.values())
              check(blocked.has(point.id)?alpha(point)>130:!alpha(point),'wrong side '+point.id);
          }
        }
      }
      if(bind){
        for(const a of engravings)a.currentTime=elapsed;
        ui.oathMotion.frame(elapsed);
        if(i===stop)check(!document.querySelector('[data-oath-motion]'),'selection did not finish');
        return;
      }
      if(prior)return;
      ui.branchMotion.frame(elapsed);
      const c=document.querySelector('[data-branch-motion]');
      if(i===stop)check(!c,'cue leaked');
      if(field){
        const delta=source()[0]-contact[0];
        if(delta<0)left=true;
        if(delta>0)right=true;
        if(elapsed>=450)check(!delta,'recoil remained');
        if(i===stop)check(left&&right,'missing horizontal recoil');
      }
      if(!c)return;
      const [cx,y]=source(),b=c.getBoundingClientRect(),sx=c.width/b.width,sy=c.height/b.height;
      const x=chooser?(field||lock?target().getBoundingClientRect().right:Math.min(innerWidth-20,target().getBoundingClientRect().right+10)):cx;
      const ctx=c.getContext('2d');
      const data=ctx.getImageData(Math.round((x-b.x-31)*sx),Math.round((y-b.y-31)*sy),Math.round(sx*62),Math.round(sy*62)).data;
      let n=0;for(let j=3;j<data.length;j+=4)if(data[j]>65)n++;
      if(n>120)active++;
      if(i===hit+(field?3:lock?8:15))check(n>140,'ink missed action '+n);
    },
    async collect(i,src){
      if(src){lastImage=new Image();lastImage.src=src;await lastImage.decode();}
      const tile=document.createElement('canvas');tile.width=480;tile.height=356;
      const g=tile.getContext('2d'),strip=draw(i);
      if(i>=hit&&prior&&popup){
        const c=strip.getContext('2d'),ff=c.fillText,reader=Object.create(r);reader.ctx=c;
        c.fillText=function(str,...args){ink.add(str);return ff.call(this,str,...args);};
        c.save();c.translate(240-focus.x,45-focus.y);
        try{reader.drawTexts({...w,player:p,texts:w.texts.filter(t=>t.text===reasonText)});}
        finally{c.restore();c.fillText=ff;}
      }
      g.drawImage(strip,0,0);g.fillStyle='#b18a50';g.fillRect(0,90,480,2);
      g.drawImage(lastImage,0,92,480,264);tiles.push({tile});
      const j=(field?[4,6,8,13,49]:[4,11,20,30,49]).indexOf(i);
      if(j>=0)frames.push(cam.still(['Before','Approach','Reason','Release','Settled'][j],row.note,tile));
      if(i>=hit)for(let j=0;j<3;j++)w.update(1/60);
    },
    checkRetry(){
      if(prior)return;
      if(row.id==='branch-bind-cleave'){
        const sheet=paper(),image=sheet.toDataURL(),width=sheet.getBoundingClientRect().width;
        panel.querySelector('[data-stz="in"]').click();
        check(paper()===sheet&&sheet.getBoundingClientRect().width>width&&sheet.toDataURL()===image,'texture slid on zoom');
        ui.closeSkillTree(skill);check(!paper(),'paper remained while closed');
        ui.openSkillTree(skill,s.id);check(paper()?.toDataURL()===image,'reopen changed the paper');
        inst.treeNodes=[];w.recalcSeat(s);ui.refreshSkillTree(skill);
        check(!paper()&&!panel.querySelector('.st-node.sealed'),'stale paper after reset');
        // A future Art is a definition, with no renderer registration.
        // Drive the first choice through the authority and the nested
        // fork through the real pane. The bridge remains reachable.
        const id='review_crosslink';
        const nodes=[
          ['north',0,-135,[],['south']],['south',0,135],['delta',140,220,['south']],
          ['west',-175,-190,['north'],['east']],['east',175,-190,['north']],
          ['cape',310,-160,['east']],['bridge',310,15,['east','delta','north']],
          ['isle',-215,55],
        ].map(([id,x,y,links,excludes])=>({id,x,y,name:id,links,excludes}));
        const future={...def,id,name:'Test chart',tree:{level:5,nodes}};
        check(!api.SKILLS[id],'test id collision');
        api.SKILLS[id]=future;
        try{
          ui.closeSkillTree(skill);
          const a=api.makeSkillGem(future,20,'legendary');
          m.knownSkills.set(id,a);
          w.account.memorySecondary.add('skill:'+id);
          w.account.memoryProven.add('skill:'+id);
          check(!w.memorySecondaryRefusal(id),'test tree not unlocked');
          ui.openSkillTree(id,s.id);
          const el=ui.skillTreePanes.get(id).el;
          const sheet=()=>el.querySelector('canvas[data-branch-paper]');
          const graph=api.treeGraph(future);
          const sample=key=>{
            const node=graph.nodes.get(key),c=sheet(),b=graph.box;
            return c.getContext('2d').getImageData(Math.floor((node.x-b.minX)*c.width/b.w),Math.floor((node.y-b.minY)*c.height/b.h),1,1).data[3];
          };
          check(!sheet(),'new graph started covered');
          w.pickTreeNode(id,'north',s);ui.refreshSkillTree(id);
          check(sheet()&&sample('south')===0,'remote allocation skipped the transition');
          ui.branchVeil.frame(el,1100);
          check(sample('south')>160&&sample('delta')>160&&!sample('east')&&!sample('bridge'),'wrong first exclusion');
          el.querySelector('[data-node="west"]').dispatchEvent(new MouseEvent('click',{bubbles:true}));
          check(sample('south')>160&&!sample('east'),'earlier fork flickered or new fork snapped');
          ui.branchVeil.frame(el,1100);
          check(a.treeNodes.join(',')==='north,west'&&sample('east')>160&&sample('cape')>160&&
            sample('delta')>160&&!sample('bridge')&&!sample('isle')&&!sample('north'),'bad nested exclusion');
          ui.refreshSkillTree(id);check(sample('east')>160,'refresh replayed the transition');
        }finally{
          ui.oathMotion.stop();ui.closeSkillTree(id);m.knownSkills.delete(id);delete api.SKILLS[id];
        }
        return;
      }
      if(!['branch-path-cleave','branch-hot-cleave','branch-fork-cleave','branch-chooser-grave-tide'].includes(row.id))return;
      const dispatch=el=>el.dispatchEvent(new MouseEvent('click',{bubbles:true,cancelable:true}));
      const live=ui.branchMotion,canvas=()=>document.querySelector('[data-branch-motion]');
      const media=window.matchMedia;
      window.matchMedia=query=>query.includes('prefers-reduced-motion')?{matches:true}:media.call(window,query);
      try{
        if(field)w.lastCombatAt=w.time;
        if(field||lock){
          const at=source(),rest=paper()?.toDataURL();
          dispatch(target());live.frame(50);ui.branchVeil.frame(panel,50);
          const edge=canvas()?.toDataURL();
          check(edge&&live.reason===reason,'missing reduced feedback');
          live.frame(350);ui.branchVeil.frame(panel,350);
          check(source().every((v,i)=>v===at[i])&&canvas().toDataURL()===edge,'reduced-motion recoil');
          check(paper()?.toDataURL()===rest,'reduced-motion paper');
          live.frame(1250);check(!canvas(),'stuck reduced feedback');
          return;
        }
        dispatch(target());live.frame(250);
        const image=canvas().toDataURL();
        live.frame(800);check(canvas().toDataURL()===image,'reduced motion moved');
        const tile=target(),prev=tile.style.translate;
        tile.style.translate='30px';live.frame(800);
        check(canvas().toDataURL()!==image,'lost the moving target');
        tile.style.translate=prev;
        ui.closeSkillTree(skill);live.frame(800);check(!canvas(),'detached ink');
      }finally{window.matchMedia=media;}
      ui.openSkillTree(skill,s.id);
      dispatch(target());live.frame(350);
      check(live.reason==='path','retry path');
      const root=panel.querySelector('.st-node[data-node="'+need[0]+'"]');
      check(root?.classList.contains('available'),'no reachable prerequisite');
      dispatch(root);
      check(!canvas()&&inst.treeNodes.length===1&&inst.treeNodes[0]===need[0],'retry spent wrong point');
      check(w.lastOath.get(s)?.node===need[0]&&document.querySelector('[data-oath-motion]'),'missing selection light');
      ui.oathMotion.stop();
      check(!calls.length,'unexpected retry popup');
    },
    finish(){
      if(prior&&popup)check(ink.has(reasonText),'original caption invisible');
      if(!prior&&!bind){
        check(active>=(field?7:lock?11:14),'motion too short '+active);
        const bytes=i=>tiles[i].tile.getContext('2d').getImageData(0,92,480,264).data;
        const a=bytes(field?8:20),b=bytes(49);let changed=0;
        for(let i=0;i<a.length;i+=4)if(Math.abs(a[i]-b[i])+Math.abs(a[i+1]-b[i+1])+Math.abs(a[i+2]-b[i+2])>85)changed++;
        check(changed>(field?62:128),'animation absent in native capture '+changed);
      }
      const pairing={contact,reasonText,level,selected:inst.treeNodes??[],zone:w.zone.id};
      const motion=window.pairedCombat.camera(w,r,prior,480,356).pack(tiles,[{label:row.name,seconds:hit/20}]);
      if(prior)return {original:cam.still('Original',bind?'Branch selected':popup?reasonText:'Unavailable choice',tiles[7].tile),originalMotion:motion,pairing};
      return {id:row.id,name:row.name,previousCaption:bind?'Branch selected':popup?reasonText:'Unavailable choice',popup,
        note:row.note,frames,defaultFrame:!chooser&&['path','passive'].includes(reason)?3:2,motion,pairing};
    },stop(){
      ui.branchMotion?.stop();ui.oathMotion.stop();ui.closeTreePopup();ui.hideAll();
      [ui.getWorld,ui.getAccount,opt.floatKinds,opt.noticeChannels,opt.treePrompt,r.directorCinematic,r.worldOnly]=saved;
      r.setBaseZoom(saved[7]);restore();delete api.live;
    },
  };
}
// These two rows belong to the frozen source inventory in the original
// offline review. Avoid matching an unrelated refusal with the same text.
function archiveLinks(reason,popup){
  if(!popup)return {recordedAt:[],archiveSites:[],relatedCaptions:[]};
  const field=reason==='hot'||reason==='foe';
  const sealed="‹treeSealName(inst.def, spent, nodeId)›'s path is sealed";
  const template={
    level:'the path opens at level ‹tree.level›',path:'‹missing› comes first',
    fork:sealed,sealed,next:'no Ability point free — the next comes at level ‹next›',
    dormant:'Reach Level ‹MEMORY_UNLOCK_CFG.secondary.provenLevel› with this art and obtain a Legendary copy to awaken it.',
    hot:'‹why›',foe:'‹why›',
  }[reason];
  const events=[{file:'src/engine/world.ts',line:field?37063:37059}];
  return {recordedAt:events,archiveSites:events,archiveOwner:'pickTreeNode',relatedCaptions:template?[template]:[]};
}
exports.archiveLinks=archiveLinks;
exports.inspectBatches=require('./controller-capture.cjs').controllerCapture('branch',stage,(row,take,base)=>{
  const before=base.pairing.contact,after=take.pairing.contact;
  if(!row.chooser&&['passive','sealed','fork'].includes(row.reason)){
    // The old route label could collapse one ledger line. Crops are
    // centred on the same live node, allowing only this vertical offset.
    assert.equal(before[0],after[0]);
    assert(Math.abs(before[1]-after[1])<=24,row.id+' shifted by more than one line');
    assert.deepEqual({...take.pairing,contact:before},base.pairing,row.id+' different gate');
  }else assert.deepEqual(take.pairing,base.pairing,row.id+' changed mechanics or anchor');
  Object.assign(take,archiveLinks(row.reason,take.popup));
  delete take.popup;
});

// Rebuild the previous input handlers in the isolated comparison bundle.
// No caption toggle, gallery fixtures or scripted cases ship with the game.
exports.buildPlugins=mode=>mode.endsWith('-before')?[{
  name:'original-branch',enforce:'pre',
  transform(source,id){
    const file=id.split('?')[0].replaceAll('\\','/');
    if(file.endsWith('/src/ui/branchVeil.ts'))return 'export class BranchVeil {sync(){} close(){} hide(){} frame(){}}';
    const edits=file.endsWith('/src/engine/world.ts')?[
      ["    const block = this.treePickBlock(seat, inst, nodeId);\n    if (block) {\n      // Stale or remote intents still use the old refusal cadence and\n      // consume its jitter draw. The clicked control owns the visual.\n      if ((block.reason !== 'hot' && block.reason !== 'foe') || this.takeFailNote(seat.actor, skillId + ':treepick')) void rand(-10, 10);\n      return;\n    }","    const at = seat.actor.pos;\n    const sealed = this.memorySecondaryRefusal(skillId) ?? treeNodeBlock(inst, nodeId)?.line;\n    if (sealed) {\n      this.text(vec(at.x, at.y - 20), sealed, '#8a8678', 11);\n      return;\n    }\n    const why = this.swapRefusal(seat, 'socket');\n    if (why) { this.failNote(seat.actor, skillId + ':treepick', why); return; }"],
    ]:file.endsWith('/src/ui/panels.ts')?[
      ["        // One lock at the actual exclusion. The paper carries its descendants.\n        if (spent.some(key => graph.nodes.get(key)?.excludes.has(id))) {\n          circles += `<g transform=\"translate(${gn.x} ${gn.y}) scale(${r / 14})\" pointer-events=\"none\" aria-hidden=\"true\">\n            <path d=\"M-5 0V-4a5 5 0 0 1 10 0V0\" fill=\"none\" stroke=\"var(--inv-light)\" stroke-width=\"2.7\"/>\n            <path d=\"M-7 -2H7V6L0 9L-7 6Z\" fill=\"var(--inv-light)\"/>\n            <path d=\"M0 1V5\" stroke=\"var(--inv-surface)\" stroke-width=\"3\" stroke-linecap=\"round\"/>\n          </g>`;\n        }","        circles += `<text x=\"${gn.x}\" y=\"${gn.y + r * 0.42}\" text-anchor=\"middle\" font-size=\"${Math.max(9, r * 1.1)}\" fill=\"#6a6478\" style=\"pointer-events:none\">🔒</text>`;"],
      ["        ${open && limbs.length > 1 ? `<span style=\"flex-basis:100%\">${status}</span>` : status}","        <span style=\"color:#5a5668\">·</span>${status}"],
      ["          const circle = follow();","          const follow = () => pane.el.querySelector<SVGCircleElement>('.st-node[data-node=\"' + CSS.escape(node.id) + '\"]');\n          const circle = follow();"],
      ["        if (!current || !node) return;\n        const choices = node.over?.summon?.arts;\n        const have = treeSpentCount(current.treeNodes, node.id);\n        const editable = have > 0 && (choices?.balanceSchools || node.choiceActions?.length);\n        const spend = el.classList.contains('available');\n        const follow = () => pane.el.querySelector<SVGCircleElement>('.st-node[data-node=\"' + CSS.escape(node.id) + '\"]');\n        // A spent node can still own a chooser. Never turn an edit into\n        // another purchase, or play a refusal over an ordinary capped node.\n        if (!spend && editable) {\n          if (currentWorld.memorySecondaryRefusal(pane.skillId) || currentWorld.swapRefusal(owner, 'socket')) return;\n        } else {\n          if (have >= treeInstanceNodeRanks(current, node.id)) return;\n          const block = currentWorld.treePickBlock(owner, current, node.id);\n          if (block) {\n            if (spend && block.reason !== 'dormant') this.refreshSkillTree(pane.skillId);\n            if (block.reason === 'fork' || block.reason === 'sealed') this.branchVeil.close(pane.el, node.id);\n            this.branchMotion.show(pane.el, follow, current, node.id, block, () =>\n              this.getWorld() === currentWorld && this.panelSeat(pane.el) === owner && this.folioDrawn(pane.el) &&\n              owner.meta.knownSkills.get(pane.skillId) === current);\n            return;\n          }\n          if (!spend) { this.refreshSkillTree(pane.skillId); return; }\n        }\n        this.branchMotion.stop();","        if (!current || !node || currentWorld.memorySecondaryRefusal(pane.skillId) || currentWorld.swapRefusal(owner, 'socket')) return;\n        const chosen = current.treeNodes?.includes(node.id);\n        const choices = node.over?.summon?.arts;\n        if (!el.classList.contains('available') && (!chosen || !(choices?.balanceSchools || node.choiceActions?.length))) return;"],
      ["      const current = seat.meta.knownSkills.get(skillId);\n      const block = current && world.treePickBlock(seat, current, nodeId);\n      if (block && current && treeSpentCount(current.treeNodes, nodeId) < treeInstanceNodeRanks(current, nodeId)) {\n        this.branchMotion.show(container, () => btn, current, nodeId, block,\n          () => this.getWorld() === world && this.panelSeat(container) === seat && this.folioDrawn(container));\n        return;\n      }\n      this.branchMotion.stop();\n      const contact = btn.getBoundingClientRect();\n      world.requestMeta({ t: 'pickTreeNode', skillId, nodeId });","      const contact = btn.getBoundingClientRect();\n      world.requestMeta({ t: 'pickTreeNode', skillId, nodeId });"],
      ["        const nodeId = btn.dataset.poppick!;\n        const current = seat.meta.knownSkills.get(skillId);\n        if (!current || this.getWorld() !== world || this.treePopup !== pop) return;\n        const block = world.treePickBlock(seat, current, nodeId);\n        if (block && treeSpentCount(current.treeNodes, nodeId) < treeInstanceNodeRanks(current, nodeId)) {\n          this.branchMotion.show(pop, () => btn, current, nodeId, block,\n            () => this.treePopup === pop && this.getWorld() === world && seat.meta.knownSkills.get(skillId) === current);\n          return;\n        }\n        this.branchMotion.stop();\n        const prior = world.lastOath?.get(seat);\n        world.requestMeta({ t: 'pickTreeNode', skillId, nodeId });","        const prior = world.lastOath?.get(seat);\n        world.requestMeta({ t: 'pickTreeNode', skillId, nodeId: btn.dataset.poppick! });"],
      ["  private readonly oathMotion = new OathMotion();\n  private readonly branchMotion = new BranchMotion();","  private readonly oathMotion = new OathMotion();"],
      ["import { OathMotion } from './oathMotion';\nimport { BranchMotion } from './branchMotion';","import { OathMotion } from './oathMotion';"],
    ]:null;
    if(!edits)return;
    let code=source.replaceAll('\r\n','\n');
    for(const [current,old] of edits){
      assert.equal(code.split(current).length,2,'Original handler changed '+current.slice(0,72));
      code=code.replace(current,()=>old);
    }
    return code;
  }
}]:[];
