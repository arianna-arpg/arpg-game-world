// Cold preflight, changed field, authoritative attempt. These are the
// transactions behind the controls, not a second pass on disabled buttons.
const assert=require('node:assert/strict');
function roster(api){
  const rows=[];
  const actions={
    place:['Set Inscription','socketSupportAt',31632,'whyIn'],
    replace:['Replace Inscription','socketSupportAt',31629,'whyOut'],
    auto:['First open socket','socketSupport',31752,'why'],
    reorder:['Reorder sockets','moveSocketSupport',31697,'why'],
    move:['Move between Arts','moveSocketSupport',31708,'whyFrom'],
    exchange:['Exchange between Arts','moveSocketSupport',31708,'whyFrom'],
    transfer:['From stored Memory','transferBagSupport',31949,'whyFrom'],
    trade:['Exchange from Memory','transferBagSupport',31949,'whyFrom'],
    lift:['Remove from Art','unsocketSupport',31788,'why'],
    recall:['Recover from Memory','unsocketBagSkill',31908,'why'],
    drop:['Art to pack cell','unsocketSupport',31793,'inventory full'],
    unpack:['Memory to pack cell','unsocketBagSkill',31912,'inventory full'],
  };
  for(const [skill,support] of [['cleave','brutality'],['firebolt','splitting']]){
    for(const [action,[label,owner,source,expression]] of Object.entries(actions)){
      const cell=['drop','unpack'].includes(action);
      const pack=['lift','recall','trade'].includes(action);
      for(const reason of cell?['occupied']:['hot','foe',...(pack?['full']:[])]){
        for(const guest of [false,true]){
          const condition={hot:'Combat resumes',foe:'A foe approaches',full:'Last space taken',occupied:'Cell taken'}[reason];
          const cause={
            hot:'The field heats up during the request. The last embers cool over the binding.',
            foe:'A wolf closes in during the request. Two profiles press toward the binding.',
            full:'The last space fills before the Inscription can land. The pack strains against its buckle.',
            occupied:'The chosen space fills while another remains open. The crossed tile identifies the blocked cell.',
          }[reason];
          const id='rebind-'+skill+'-'+action+'-'+reason+(guest?'-guest':'');
          const name=api.SKILLS[skill].name+' · '+label+' · '+condition+(guest?' · Guest':'');
          const popup=!guest&&reason!=='full';
          if(guest && !['place','replace','reorder','move','transfer','lift','recall','drop','unpack'].includes(action))continue;
          rows.push({id,name,note:cause+(guest?' The guest sees the host decision after prediction. The original response was silent.':' The request reaches the game after a valid preview.'),
            skill,support,guest,action,reason,cell,owner,source,expression,popup,liveBaseline:guest});
        }
      }
    }
  }
  return rows;
}
exports.roster=roster;
exports.entry=require('./unbind-review.cjs').entry+`
import { serializeSnapshot as replyPacket, applySnapshot as replyApply } from './net/snapshot';
import { NullInput as ReplyInput } from './net/intent';
import { CLASSES as replyClasses } from './data/classes';
window.rebindReview={...window.unbindReview,replyPacket,replyApply,ReplyInput,replyClasses,roster:${roster.toString()}};`;
async function stage(row,prior){
  const api=window.rebindReview,r=__game.renderer,ui=__game.ui,opt=__game.settings();
  const check=(ok,msg)=>{if(!ok)throw Error(row.id+' '+msg);};
  const restore=window.familyReview.seedGlobalRandom(421044);
  const saved=[ui.getWorld,ui.getAccount,opt.floatKinds,opt.noticeChannels,r.directorCinematic,r.worldOnly,r.baseZoom,r.directorFocus];
  const {skill,support,action,reason,guest,cell,popup}=row;
  const cls=skill==='cleave'?'warrior':'magician';
  const host=api.makeSimWorld(cls,47001);
  host.loadZone('crossroads');
  const s=guest?host.addSeat('p1',api.replyClasses.find(c=>c.id===cls),new api.ReplyInput()):host.localSeat;
  const p=s.actor,m=s.meta;
  host.actors=host.actors.filter(a=>a.team!=='enemy');p.invulnerable=true;
  const w=guest?api.makeSimWorld(cls,47001):host;
  if(guest){
    w.loadZone('crossroads');w.clientSeatId=s.id;
    host.player.pos={x:p.pos.x-156,y:p.pos.y+45};
  }
  let tick=0,order;
  const snap=()=>{
    const pack=JSON.parse(JSON.stringify(api.replyPacket(host,++tick)));
    host.metaDirty.clear();
    api.replyApply(w,pack);return pack;
  };
  opt.floatKinds=Object.fromEntries(window.popupBatch.floatKinds().map(k=>[k.id,prior]));
  opt.noticeChannels=Object.fromEntries(['world','events','war','civic'].map(k=>[k,prior]));
  r.directorCinematic=false;r.worldOnly=true;r.setBaseZoom(1.12);
  const cam=window.pairedCombat.camera(host,r,prior,480,114,true),focus={x:p.pos.x,y:p.pos.y-29};
  const draw=i=>{
    const reset=window.familyReview.seedGlobalRandom(17213+i);
    try{return cam.render(focus,480);}finally{reset();}
  };
  for(let i=0;i<6;i++){for(let j=0;j<45;j++)host.update(1/60);draw(0);}
  host.lastCombatAt=-999;
  p.skills.fill(null);m.knownSkills.clear();m.items.length=0;
  const art=api.makeSkillGem(api.SKILLS[skill],4,'rare');
  const gem={def:api.supports[support],level:2};
  const other=Object.values(api.supports).find(d=>d.id!==support&&host.canSocketFitAt(art,0,{def:d,level:1}));
  check(other&&art.sockets.length>=2&&host.canSocketFitAt(art,0,gem),'bad art');
  const spare={def:other,level:1};
  const bag=['transfer','trade','recall','unpack'].includes(action);
  const cross=['move','exchange'].includes(action);
  const lift=['lift','recall','drop','unpack'].includes(action);
  const swap=['replace','exchange','trade'].includes(action);
  const slot=action==='reorder'?1:0;
  let item,cmd,src;
  const bind=(a,i)=>{p.skills[i]=a;m.knownSkills.set(a.def.id,a);};
  if(!bag||!lift)bind(art,0);
  if(swap)art.sockets[0]=spare;
  if(cross){
    for(const d of Object.values(api.SKILLS)){
      if(d.id===skill||d.ultimate||!d.name)continue;
      const trial=api.makeSkillGem(d,4,'rare');
      if(host.canSocketFitAt(trial,0,gem)&&host.canSocketFitAt(trial,0,spare)){src=trial;break;}
    }
    check(src,'no donor');src.sockets[0]=gem;bind(src,1);
    cmd={t:'moveSocket',fromSkillId:src.def.id,fromSocket:0,toSkillId:skill,toSocket:0};
  }else if(bag){
    const stored=api.makeSkillGem(api.SKILLS[skill],4,'rare');stored.sockets[0]=gem;
    item=host.grantSkillGemItem(s,stored);
    cmd=lift?{t:'unsocketBagSkill',uid:item.uid,socket:0}:
      {t:'transferBagSupport',uid:item.uid,bagSocket:0,skillId:skill,socket:0};
  }else if(lift||action==='reorder'){
    art.sockets[0]=gem;
    cmd=lift?{t:'unsocket',skillId:skill,socket:0}:
      {t:'moveSocket',fromSkillId:skill,fromSocket:0,toSkillId:skill,toSocket:1};
  }else{
    item=host.grantSupportGemItem(s,gem);
    cmd={t:'socket',uid:item.uid,skillId:skill,...(action==='auto'?{}:{socket:0})};
  }
  const room=()=>api.room(m.items);
  if(reason==='full')while(room()>1)check(host.grantSupportGemItem(s,spare),'fill');
  let plug,foe;
  if(cell){
    plug=host.grantSupportGemItem(s,spare);cmd.x=plug.x;cmd.y=plug.y;
    m.items.splice(m.items.indexOf(plug),1);
  }
  host.markMetaDirty(s);
  if(guest){w.clientActionHook=a=>{order=a;};snap();}
  const view=w.localSeat;
  check(!host.swapRefusal(s,'socket')&&room()>=1,'not ready');
  if(cross||action==='reorder')check(host.canMoveSocketSupport(cmd.fromSkillId,0,skill,slot,s),'move preflight');
  else if(!lift)check(bag?host.canTransferBagSupport(item.uid,0,skill,0,s):host.canSocketSupportAt(item.uid,skill,0,s),'place preflight');
  const signature=seat=>JSON.stringify([
    seat.meta.items.map(i=>[i.uid,i.x,i.y,i.gem?.supportId,api.read(i,0)?.def.id]),
    [...seat.meta.knownSkills.values()].map(a=>[a.def.id,a.sockets.map(g=>g?.def.id)])]);
  const root=cell?ui.inventory:ui.buildPanel;
  const selector=cell?'[data-drop="bagCell:'+cmd.x+':'+cmd.y+'"]':lift?
    (bag?'button[data-unsocket-bag="'+item.uid+':0"]':'button[data-unsocket="'+skill+':0"]'):
    '[data-drop="gemSlot:'+skill+':'+slot+'"]';
  const button=()=>root.querySelector(selector);
  await api.warm(src?[skill,src.def.id]:[skill]);
  ui.getWorld=()=>w;ui.getAccount=()=>w.account;
  if(cell)ui.toggleInventory();else ui.toggleBuildPanel();
  check(button(),'missing '+selector);
  const motion=ui.inscriptionMotion;
  const inkCanvas=()=>document.querySelector('canvas[data-inscription-refusal]');
  const tiles=[],frames=[],ink=new Set(),calls=[],hit=5;
  const line=reason==='hot'?'the blood is still hot':reason==='foe'?'foes press too near':'inventory full';
  const speak=host.text.bind(host);
  host.text=(pt,msg,...args)=>{calls.push(msg);return speak(pt,msg,...args);};
  let rect,lastImage,contact,active=0,original;
  api.live={
    rect(){
      const btn=button();
      btn.scrollIntoView({behavior:'instant',block:'center'});
      const b=btn.getBoundingClientRect(),x=Math.round(b.left+b.width/2),y=Math.round(b.top+b.height/2);
      check(b.width>0&&x>0&&x<innerWidth&&y>0&&y<innerHeight,'off screen '+[x,y]);
      contact=[x,y];
      rect={width:480,height:240,x:Math.max(0,Math.min(innerWidth-480,x-(bag&&lift?180:258))),y:Math.max(0,Math.min(innerHeight-240,y-138))};
      return rect;
    },
    click(){
      calls.length=host.texts.length=host.notices.length=0;
      if(guest){
        const initial=signature(view);
        w.lastCombatAt=-999;
        w.requestMeta(cmd);
        check(order&&initial!==signature(view),'client prediction failed');
      }
      if(reason==='hot')host.lastCombatAt=host.time;
      if(reason==='foe'){
        foe=host.createMonster('dire_wolf',1,'enemy');foe.tier=p.tier;
        foe.pos={x:p.pos.x+95,y:p.pos.y};host.actors.push(foe);
      }
      if(reason==='full')plug=host.grantSupportGemItem(s,spare);
      if(cell)m.items.push(plug);
      original=signature(s);
      if(guest)host.applyAction(s,order);else host.requestMeta(cmd);
      check(signature(s)===original,'changed on rejection');
      check(JSON.stringify(calls)===JSON.stringify(prior&&popup?[line]:[]),'wrong popup '+calls);
      if(guest){
        const packet=snap();api.replyApply(w,packet);
        check(signature(view)===original,'bad rollback '+signature(view).slice(0,115)+' vs '+original.slice(0,115));
        if(!prior)check(!packet.seats[host.localSeat.id].inscription&&packet.seats[s.id].inscription?.block===reason,'incorrect recipient');
      }
      ui.refreshInventory(true);
      ui.menuBarSync(.05,true);
      if(!prior){
        check(inkCanvas()?.dataset.inscriptionRefusal===reason,'no response '+inkCanvas()?.dataset.inscriptionRefusal);
        check(!host.texts.length&&!host.notices.length,'unexpected text');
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
      const tile=document.createElement('canvas');tile.width=480;tile.height=356;
      const g=tile.getContext('2d'),strip=draw(i);
      if(prior&&popup&&i>=hit){
        const c=strip.getContext('2d'),ff=c.fillText,reader=Object.create(r);reader.ctx=c;
        c.fillText=function(str,...args){ink.add(str);return ff.call(this,str,...args);};
        c.save();c.translate(240-focus.x,57-focus.y);
        try{reader.drawTexts({...host,player:p,texts:host.texts.filter(t=>t.text===line)});}
        finally{c.restore();c.fillText=ff;}
      }
      g.drawImage(strip,0,0);g.fillStyle='#b18a50';g.fillRect(0,114,480,2);g.drawImage(lastImage,0,116);
      tiles.push({tile});
      const j=[4,11,20,28,49].indexOf(i);
      if(j>=0)frames.push(cam.still(['Before','Approach','Contact','Release','Settled'][j],row.note,tile));
      if(i>=hit)for(let j=0;j<3;j++)host.update(1/60);
    },
    finish(){
      if(prior&&popup)check(ink.has(line),'unseen original '+[...ink]);
      if(!prior){
        check(active>=12,'insufficient motion '+active);
        const pixels=i=>tiles[i].tile.getContext('2d').getImageData(0,116,480,240).data;
        const a=pixels(20),b=pixels(49);
        let change=0;for(let j=0;j<a.length;j+=4)if(Math.abs(a[j]-b[j])+Math.abs(a[j+1]-b[j+1])+Math.abs(a[j+2]-b[j+2])>85)change++;
        check(change>100,'invisible overlay '+change);
      }


      const pairing={contact,line,zone:host.zone.id,action,guest,skill,support};
      const motion=window.pairedCombat.camera(host,r,prior,480,356).pack(tiles,[{label:row.name,seconds:hit/20}]);
      const previousCaption=popup?line:guest?'Silent guest rollback':'Pack refusal in the field';
      if(prior)return {original:cam.still('Original',previousCaption,tiles[10].tile),originalMotion:motion,pairing};
      const events=popup?[{file:'src/engine/world.ts',line:row.source}]:[];
      return {id:row.id,name:row.name,note:row.note,previousCaption,frames,defaultFrame:2,motion,pairing,recordedAt:events,archiveSites:events,
        ...(popup?{archiveOwner:row.owner}:{}),relatedCaptions:popup&&!cell?['‹'+row.expression+'›']:[]};
    },
    checkRetry(){
      if(foe)foe.dead=true;
      host.lastCombatAt=-999;
      if(plug)m.items.splice(m.items.indexOf(plug),1);
      const pre=signature(s);
      host.applyAction(s,cmd);
      check(signature(s)!==pre,'unblock failed');
      if(guest)snap();
      ui.menuBarSync(.05,true);
      check(!inkCanvas(),'replayed');
    },
    stop(){
      motion.stop();ui.hideAll();
      [ui.getWorld,ui.getAccount,opt.floatKinds,opt.noticeChannels,r.directorCinematic,r.worldOnly]=saved;
      r.setBaseZoom(saved[6]);r.directorFocus=saved[7];restore();delete api.live;
    }
  };
}
exports.inspectBatches=require('./controller-capture.cjs').controllerCapture('rebind',stage,(row,take,base)=>{
  assert.deepEqual(take.pairing,base.pairing,row.id+' different action');
});

// Compare against the original emission at the same guarded transactions.
// Field drops already used a pack effect. Old guests were silent since
// takeFailNote only accepted the host's own actor.
exports.buildPlugins=mode=>!mode.endsWith('-before')?[]:[{
  name:'previous-inscription-replies',enforce:'pre',
  transform(src,id){
    if(!id.split('?')[0].replaceAll('\\','/').endsWith('/src/engine/world.ts'))return;
    const patch=(from,to)=>{
      assert.equal(src.split(from).length,2,'Inscription baseline drift '+from);
      src=src.replace(from,()=>to);
    };
    patch('if (oldKey && this.takeFailNote(seat.actor, oldKey)) void rand(-10, 10);',
      "if (oldKey) this.failNote(seat.actor,oldKey,oldKey==='bagfull'?'inventory full':this.swapRefusal(seat,'socket')!);");
    patch('if (!this.clientActionHook) this.inscriptionReplies.reject(seat, this.time, this.zone.id, target, block);','');
    patch("if (!freeCellCount(seat.meta.items)) return this.inscriptionBlocked(seat, target, 'full', 'bagfull');",'');
    return src;
  }
}];
