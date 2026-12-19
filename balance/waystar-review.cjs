// Isolated field turn-ins. Optional Vocation awards are test-only data.
const assert=require('node:assert/strict');
function roster(api){
  return Object.values(api.QUESTS).filter(q=>q.turnIn).map((q,i)=>{
    const v=api.VOCATIONS[q.vocation],test=!!q.reward.grantVocation&&!q.reward.vocationPoints;
    const n=test?1+(i+v.quest.steps.length)%3:q.reward.vocationPoints??0;
    const legion=api.factions.find(f=>f.commander===q.zone?.objective?.id);
    const title=test?'Optional · '+v.name+' · '+n+' Vocation point'+(n>1?'s':''):
      v?v.name+' · '+q.offerLabel:legion?(q.rescue?'Oracle freed':'Memory chosen')+' · '+legion.banner:q.offerLabel;
    return {id:'waystar-'+q.id.replaceAll('_','-'),quest:q.id,name:title,test,n,dock:i%5!==4,side:i%2?'left':'right',
      note:test?'Configured reward test only. The current chain awards its crest without points. This compares the same unlock with '+n+' extra Vocation point'+(n>1?'s':'')+'.':
      q.reward.passivePoints?'The hand-in lights the Passive Tree. The exact unspent balance remains on the menu.':
      v?'The completed deed folds into the Journal. The lit marks show progress through the calling.':
      'The hand-in seals the returned proof at the Journal.'};
  });
}
exports.entry=require('./pledge-review.cjs').entry+`
import {VOCATIONS as wayVocations,vocationDiscoveryKey as wayFound,vocationStepKey as wayStep} from './data/vocations';
import {FEATURE as wayFeatures} from './meta/account';
import {TUTORIAL_FACTIONS as wayFactions} from './data/commanders';
window.waystarReview={...window.pledgeReview,factions:wayFactions,VOCATIONS:wayVocations,FEATURE:wayFeatures,
  found:wayFound,step:wayStep,roster:${roster.toString()}};`;
function stage(row,prior){
  const api=window.waystarReview,r=__game.renderer,ui=__game.ui,opt=__game.settings();
  const check=(ok,msg)=>{if(!ok)throw Error(row.id+' '+msg);};
  const restore=window.familyReview.seedGlobalRandom(72411);
  const saved=[ui.getWorld,ui.getAccount,opt.floatKinds,opt.noticeChannels,r.directorCinematic,r.worldOnly,r.baseZoom,r.directorFocus,opt.menuBar];

  const {quest,n,dock,side}=row,def=api.QUESTS[quest],v=api.VOCATIONS[def.vocation];
  const q=row.test?{...def,reward:{...def.reward,vocationPoints:n}}:def;
  const w=api.makeSimWorld(v?.classId??'warrior',9274),p=w.player,m=w.meta,a=w.account;
  a.features.add(api.FEATURE.QUEST_GIVER);a.ledger[api.ORACLE_RESCUED]=1;
  w.loadZone('lastlight');
  const keeper=w.actors.find(a=>a.defId===[q.turnIn.giver].flat().at(-1)&&!a.dead);
  check(keeper,'no giver');
  p.pos={x:keeper.pos.x+52,y:keeper.pos.y};p.tier=keeper.tier;p.level=14;p.invulnerable=true;
  m.xpNeeded=1e8;m.items.length=0;
  opt.menuBar={...opt.menuBar,dock,anchor:side};
  ui.getWorld=()=>w;ui.getAccount=()=>w.account;
  opt.floatKinds=Object.fromEntries(window.popupBatch.floatKinds().map(k=>[k.id,prior]));
  opt.noticeChannels=Object.fromEntries(['world','events','war','civic'].map(k=>[k,prior]));
  r.directorCinematic=false;r.worldOnly=true;r.setBaseZoom(1.12);
  const cam=window.pairedCombat.camera(w,r,prior,480,114,true);
  const focus={x:p.pos.x,y:p.pos.y-18};
  const draw=i=>{
    const reset=window.familyReview.seedGlobalRandom(17213+i);
    try{return cam.render(focus,480);}finally{reset();}
  };

  for(let i=0;i<6;i++){for(let j=0;j<5;j++)w.update(1/60);draw(0);}
  w.lastCombatAt=-999;

  if(v){
    w.ledger[api.found(q.vocation)]=1;
    for(let i=1;i<Number(q.id.split('_').at(-1));i++)w.ledger[api.step(q.vocation,i)]=1;
  }
  if(row.test){
    const read=w.questDefOf.bind(w);
    w.questDefOf=id=>id===q.id?q:read(id);
  }
  if(q.collect){
    const item=api.forgeItem({baseId:q.collect.baseId,rarity:'common',ilvl:1});
    item.questId=q.id;check(api.autoPlace(m.items,item),'lost cargo');
  }
  if(q.reward.skillChoice)a.unlockedSkills.add('cleave');
  const aq={questId:quest,zoneId:'quest_'+quest,fieldDone:true};
  w.activeQuests=[aq];w.completedQuests.delete(quest);
  const offer=w.questRewardOffers()[0],choice=offer?.choices[0]?.id;
  check(w.pendingTurnIns().includes(aq),'not in range');
  const menu=ui.menuBar;
  menu.invalidate();ui.menuBarSync(.5,true);
  const gain=q.reward.passivePoints??0, entry=n||gain?'passives':'journal';
  const headline='Quest complete: '+q.offerLabel+'!';
  const award=n?'+'+n+' vocation point'+(n>1?'s':''):gain?'+'+gain+' passive point':'';
  const caption=q.reward.grantVocation?'':headline;
  const previousCaption=[caption,award].filter(Boolean).join(' · ');
  const start=[m.passivePoints,m.vocationPoints],inkCanvas=()=>document.querySelector('canvas[data-waystar]');
  const settled=()=>w.completedQuests.has(quest)&&!w.activeQuests.includes(aq)&&
    m.passivePoints===start[0]+gain&&m.vocationPoints===start[1]+n;
  const calls=[],text=w.text.bind(w),feed=w.notice.bind(w);
  w.text=(pt,msg,...args)=>{calls.push(msg);return text(pt,msg,...args);};
  w.notice=(msg,...args)=>{calls.push(msg);return feed(msg,...args);};

  const tiles=[],frames=[],ink=new Set(),hit=5;
  let rect,lastImage,contact,initial,active=0;

  function notice(g,ink,lineText){
    const line=document.createElement('canvas');line.width=2400;line.height=190;
    const ctx=line.getContext('2d'),fill=ctx.fillText.bind(ctx);
    ctx.fillText=(word,...args)=>{ink.add(word);fill(word,...args);};
    const env={ctx,uiW:2400,uiH:190,getSettings:()=>({...opt,noticeSec:4,noticeAnchor:'top'})};
    r.drawNoticeFeed.call(env,{time:w.time,notices:w.notices.filter(n=>n.text===lineText)});
    ctx.font='bold '+(w.notices.find(n=>n.text===lineText)?.size??15)+'px Verdana';
    const scale=Math.min(1,466/(ctx.measureText(lineText).width+7));
    g.save();g.fillStyle='#0d131dc9';g.fillRect(0,0,480,26);
    g.drawImage(line,0,40,2400,32,240-1200*scale,13-16*scale,2400*scale,32*scale);g.restore();
  }
  api.live={
    rect(){
      document.getAnimations().forEach(a=>{if(a.effect?.getComputedTiming().iterations!==Infinity)try{a.finish();}catch{}});

      const el=[...menu.root.querySelectorAll('[data-menu-entry="'+entry+'"],[data-menu-toggle]')]
        .filter(e=>e.getClientRects().length).sort((a,b)=>Number(!!b.dataset.menuEntry)-Number(!!a.dataset.menuEntry))[0];
      check(el,'no menu target');
      const b=el.getBoundingClientRect(),x=Math.round(b.left+b.width/2),y=Math.round(b.top+b.height/2);
      contact=[x,y];
      rect={width:480,height:276,x:Math.max(0,Math.min(innerWidth-480,x-240)),y:Math.max(0,Math.min(innerHeight-276,y-(y>innerHeight/2?220:56)))};
      return rect;
    },
    click(){
      calls.length=w.notices.length=w.texts.length=0;
      if(choice)w.requestMeta({t:'questReward',questId:quest,choiceId:choice});
      else w.updateQuestGiver(4);
      w.questGiverDwell=-999;
      check(settled(),'no turn-in '+[choice,...calls,start,m.passivePoints,m.vocationPoints]);
      check(w.newsLog.some(e=>e.text===headline),'missing history '+calls);
      if(q.reward.grantVocation)check(m.vocations.includes(q.reward.grantVocation),'missing crest');
      const expected=prior?[caption,award].filter(Boolean).sort():[];
      check(JSON.stringify(calls.filter(t=>t===headline||t===award).sort())===JSON.stringify(expected),'messages '+calls+' vs '+expected);
      if(!prior){
        const receipt=w.waystars[0];
        check(w.waystars.length===1&&receipt.entry===entry&&receipt.amount===(n||gain)&&receipt.quest===quest,'missing award');
        if(v)check(receipt.total===v.quest.steps.length&&receipt.step===Number(q.id.split('_').at(-1)),'wrong chain progress');
      }
    },
    advance(i){
      if(i<hit)return;
      ui.menuBarSync(.05,true);
      if(prior)return;
      const c=inkCanvas();
      if(i===49)check(!c,'ink stuck');
      if(!c)return;
      const b=c.getBoundingClientRect(),a=c.getContext('2d').getImageData(0,0,c.width,c.height).data;
      let n=0;
      for(let j=3;j<a.length;j+=4)if(a[j]>90){
        n++;
        const x=b.x+((j>>2)%c.width)*b.width/c.width,y=b.y+Math.floor((j>>2)/c.width)*b.height/c.height;
        check((j>>2)%c.width>1 && (j>>2)%c.width<c.width-2 && j>c.width*8 && j<a.length-c.width*8,'mark cropped by overlay');
        check(x>=rect.x&&x<rect.x+rect.width&&y>=rect.y&&y<rect.y+rect.height,'clipped '+[x,y,rect.x,rect.y]);
      }
      if(n>65)active++;
    },
    async collect(i,src){
      if(src){lastImage=new Image();lastImage.src=src;await lastImage.decode();}
      const tile=document.createElement('canvas');tile.width=480;tile.height=392;
      const g=tile.getContext('2d'),strip=draw(i);

      if(prior&&i>=hit&&caption)notice(strip.getContext("2d"),ink,caption);
      if(prior&&i>=hit&&award){
        const c=strip.getContext('2d'),ff=c.fillText,reader=Object.create(r);reader.ctx=c;
        c.fillText=function(str,...args){ink.add(str);return ff.call(this,str,...args);};
        c.save();c.translate(240,n?100:120);c.translate(-focus.x,-focus.y);
        try{reader.drawTexts({...w,player:p,texts:w.texts.filter(t=>t.text===award)});}
        finally{c.restore();c.fillText=ff;}
      }
      g.drawImage(strip,0,0);g.fillStyle='#b18a50';g.fillRect(0,114,480,2);g.drawImage(lastImage,0,116);
      tiles.push({tile});
      const j=[4,11,20,28,49].indexOf(i);
      if(j>=0)frames.push(cam.still(['Before','Approach','Contact','Release','Settled'][j],row.note,tile));
      if(i>=hit)for(let j=0;j<3;j++)w.update(1/60);
    },
    finish(){
      if(prior)for(const msg of [caption,award])if(msg)check(ink.has(msg),'unseen original '+[...ink]);
      if(!prior){
        check(active>=12,'insufficient motion '+active);
        const pixels=i=>tiles[i].tile.getContext('2d').getImageData(0,116,480,276).data;
        const a=pixels(20),b=pixels(49);
        let change=0;for(let j=0;j<a.length;j+=4)if(Math.abs(a[j]-b[j])+Math.abs(a[j+1]-b[j+1])+Math.abs(a[j+2]-b[j+2])>85)change++;
        check(change>100,'invisible overlay '+change);
      }



      const pairing={contact,zone:w.zone.id,action:row.id,previousCaption,choice};
      const motion=window.pairedCombat.camera(w,r,prior,480,392).pack(tiles,[{label:row.name,seconds:hit/20}]);
      if(prior)return {original:cam.still('Original',previousCaption,tiles[11].tile),originalMotion:motion,pairing};
      const events=[gain&&31192,n&&31198,caption&&31205].filter(Boolean).map(line=>({file:'src/engine/world.ts',line}));
      return {id:row.id,name:row.name,note:row.note,previousCaption,frames,defaultFrame:2,motion,pairing,
        recordedAt:events,archiveSites:events,archiveOwner:'onQuestZoneCleared',
        relatedCaptions:[caption,award,caption&&'Quest complete: ‹q.offerLabel›!',gain&&'+‹q.reward.passivePoints› passive point',
          n&&'+‹q.reward.vocationPoints› vocation point'+(n>1?'s':'')].filter(Boolean)};
    },
    checkRetry(){
      w.onQuestZoneCleared(aq,choice);
      check(settled()&&!inkCanvas()&&!w.waystars.length,'duplicate receipt');
    },
    stop(){
      ui.menuBarSync(0,false);
      [ui.getWorld,ui.getAccount,opt.floatKinds,opt.noticeChannels,r.directorCinematic,r.worldOnly,,r.directorFocus,opt.menuBar]=saved;
      menu.invalidate();r.setBaseZoom(saved[6]);restore();delete api.live;
    }
  };
}
exports.inspectBatches=require('./controller-capture.cjs').controllerCapture('waystar',stage,(row,take,base)=>{
  assert.deepEqual(take.pairing,base.pairing,row.id+' different hand-in');
});
// Restore only the former emissions in the comparison build.
const baseline=[
  [
    "      if (q.reward.passivePoints) {\n        this.meta.passivePoints += q.reward.passivePoints;\n        void rand(-10, 10); // preserve the retired floater's draw\n      }\n      if (q.reward.vocationPoints) {\n        this.meta.vocationPoints += q.reward.vocationPoints;\n        void rand(-10, 10);\n        this.markMetaDirty(this.localSeat);\n      }\n      const callingAwarded = q.reward.grantVocation && this.grantVocation(q.reward.grantVocation);\n      if (!posting) {\n        const headline = `Quest complete: ${q.offerLabel}!`;\n        if (q.fieldCue?.kind==='trail')showQuestFieldCue(this,q.fieldCue);\n        this.rememberNews(headline);\n      }\n      queueWaystar(this.waystars, q, this.time,\n        !posting && !callingAwarded && !campaignIllustrated && q.fieldCue?.kind !== 'trail');",
    "      if (q.reward.passivePoints) {\n        this.meta.passivePoints += q.reward.passivePoints;\n        this.text(vec(this.player.pos.x, this.player.pos.y - 64),\n          `+${q.reward.passivePoints} passive point`, '#a0e0ff', 16);\n      }\n      if (q.reward.vocationPoints) {\n        this.meta.vocationPoints += q.reward.vocationPoints;\n        const vocColor = q.vocation ? VOCATIONS[q.vocation]?.color : undefined;\n        this.text(vec(this.player.pos.x, this.player.pos.y - 44),\n          `+${q.reward.vocationPoints} vocation point${q.reward.vocationPoints > 1 ? 's' : ''}`,\n          vocColor ?? '#e8c860', 16);\n        this.markMetaDirty(this.localSeat);\n      }\n      const callingAwarded = q.reward.grantVocation && this.grantVocation(q.reward.grantVocation);\n      if (!posting) {\n        const headline = `Quest complete: ${q.offerLabel}!`;\n        if (q.fieldCue?.kind==='trail')showQuestFieldCue(this,q.fieldCue);\n        if (callingAwarded || campaignIllustrated || q.fieldCue?.kind==='trail') this.rememberNews(headline);\n        else this.notice(headline, '#ffd700', 18, 'civic');\n      }"
  ]
];
exports.buildPlugins=mode=>!mode.endsWith('-before')?[]:[{
  name:'original-quest-payouts',enforce:'pre',
  transform(src,id){
    const file=id.replaceAll('\\','/');
    if(!file.endsWith('/src/engine/world.ts'))return;
    src=src.replaceAll('\r\n','\n');
    for(const [now,old] of baseline){
      if(!src.includes(now)&&src.includes(old))continue;
      assert.equal(src.split(now).length,2,'Reward emitter changed '+old);
      src=src.replace(now,()=>old);
    }
    return src;
  }
}];
