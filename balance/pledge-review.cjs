// The real journal, dialogue and coast board in a seeded, isolated game.
const assert=require('node:assert/strict');
function roster(api){
  const rows=[];
  const add=(id,name,kind,route,info)=>rows.push({id:'pledge-'+id.replaceAll('_','-')+'-'+route,name:name+' · '+route,kind,route,...info});
  const roll=api.QUESTS.brandt_hammer.reward.imbue;
  const offers=api.mintQuestImbue('brandt_hammer',9274,roll.level,roll.choices).offers;
  const count={};
  for(const [base,picks] of Object.entries(offers)){
    if(!picks.length)continue;
    const def=api.ITEM_BASES[base],n=count[def.category]??0;
    count[def.category]=n+1;
    add('brandt-'+base,'Brandt’s promise · '+def.name,'imbue',n%2?'conversation':'journal',{base,quest:'brandt_hammer',slot:n%picks.length});
  }
  for(const route of ['journal','conversation']){
    for(const c of api.QUESTS.relic_east_l8.reward.choices)
      add('charm-'+c.id,'Full pack · '+c.name,'pack',route,{quest:'relic_east_l8',choice:c.id});
    for(const [i,q] of Object.values(api.QUESTS).filter(q=>q.id.startsWith('oracle_commander_')).entries()){
      const enemy=q.id.slice('oracle_commander_'.length),c=api.QUESTS.relic_east_l8.reward.choices[i%3];
      const choice=['cleave','frost_storm','war_cry','flame_imbuement','cleave','war_cry','frost_storm'][i%7];
      add('rescue-'+enemy,'Rescue · '+enemy+' · '+c.name,'pack',route,{quest:'revenge_commander_'+enemy,choice:c.id});
      add('memory-'+enemy,'Remembrance · '+enemy+' · '+api.SKILLS[choice].name,'pack',route,{quest:q.id,choice,art:true});
    }
  }
  for(const early of [false,true])for(let minute=1;minute<=Math.ceil(api.HARBORHOLD_CFG.writs.cooldownSec/60);minute++)
    add('coast-'+minute,'Coast writ · '+minute+' min left','rest',early?'resting':'stale',{early,minute});
  return rows;
}
const sources={'quests/defs':'QUESTS','data/oracle':'ORACLE_RESCUED','data/itembases':'ITEM_BASES','data/skills':'SKILLS',
  'data/harborholds':'HARBORHOLD_CFG','engine/itemgen':'forgeItem affixPoolsFor','engine/questImbue':'mintQuestImbue imbueOptions',
  'engine/inventory':'autoPlace','engine/gemitems':'freeCellCount','sim/arena':'makeSimWorld'};
const bindings=Object.values(sources).join(' ').split(' ').map(k=>k+':pledge_'+k).join(',');
exports.entry=require('./quay-review.cjs').entry+'\n'+Object.entries(sources).map(([path,keys])=>
  'import { '+keys.split(' ').map(k=>k+' as pledge_'+k).join(',')+' } from "./'+path+'";').join('\n')+
  '\nwindow.pledgeReview={'+bindings+',roster:'+roster.toString()+'};';

function stage(row,prior){
  const api=window.pledgeReview,r=__game.renderer,ui=__game.ui,opt=__game.settings();
  const check=(ok,msg)=>{if(!ok)throw Error(row.id+' '+msg);};
  const restore=window.familyReview.seedGlobalRandom(72411);
  const saved=[ui.getWorld,ui.getAccount,opt.floatKinds,opt.noticeChannels,r.directorCinematic,r.worldOnly,r.baseZoom,r.directorFocus];
  const {quest,choice,base,early,minute}=row,forge=row.kind==='imbue',rest=row.kind==='rest',talk=row.route==='conversation';
  const coast=rest&&window.quayReview.prepare({kind:'writs',ids:[],id:row.id},window.quayReview,check);
  const w=coast?coast.w:api.makeSimWorld('warrior',9274),p=w.player,m=w.meta,a=w.account;
  const dialogue=ui.conversation,ws=dialogue.workspace,host=ws.host;
  const hold=rest?w.holdStateFor(w.zone):null;
  let keeper,item,affix,original,query;
  const offer=api.QUESTS[quest];
  if(!rest){
    a.ledger[api.ORACLE_RESCUED]=1;
    w.loadZone('lastlight');
    keeper=w.actors.find(a=>a.defId===(forge?'townsfolk_smith':'townsfolk_oracle')&&!a.dead);
    check(keeper,'no giver');p.pos={x:keeper.pos.x+12,y:keeper.pos.y};p.tier=keeper.tier;p.level=14;
    m.items.length=0;
  }
  ui.getWorld=()=>w;ui.getAccount=()=>w.account;
  opt.floatKinds=Object.fromEntries(window.popupBatch.floatKinds().map(k=>[k.id,prior]));
  opt.noticeChannels=Object.fromEntries(['world','events','war','civic'].map(k=>[k,prior]));
  r.directorCinematic=false;r.worldOnly=true;r.setBaseZoom(1.12);
  const cam=window.pairedCombat.camera(w,r,prior,480,114,true);
  const focus={x:p.pos.x,y:p.pos.y-29};
  const draw=i=>{
    const reset=window.familyReview.seedGlobalRandom(17213+i);
    try{return cam.render(focus,480);}finally{reset();}
  };

  for(let i=0;i<6;i++){for(let j=0;j<5;j++)w.update(1/60);draw(0);}
  w.lastCombatAt=-999;
  const cool=()=>{hold.writsAt=w.time+minute*60-15;};
  if(rest){
    if(early)cool();
    ui.showBounties(w.localSeat.id,coast.board.id);
  }else{
    if(forge){
      const config=offer.reward.imbue;
      const reward=api.mintQuestImbue(quest,9274,config.level,config.choices);
      w.questImbues.push(reward);
      const pool=api.affixPoolsFor(api.ITEM_BASES[base]);
      for(const {id} of [...pool.prefix,...pool.suffix]){
        const candidate=api.forgeItem({baseId:base,ilvl:10,rarity:'magic',affixes:[{id}],rng:()=>.5});
        if(!candidate||candidate.affixes.length!==1)continue;
        const opts=api.imbueOptions(reward,candidate);
        if(!opts.length)continue;
        item=candidate;affix=opts[row.slot%opts.length].id;break;
      }
      check(item&&api.autoPlace(m.items,item),'no legal offer');
      original=JSON.stringify(item.affixes);
    }else{
      if(row.art)a.unlockedSkills.add(choice);
      w.activeQuests=w.activeQuests.filter(e=>e.questId!==quest);
      w.activeQuests.push({questId:quest,zoneId:'quest_'+quest,fieldDone:true});
      while(api.freeCellCount(m.items)>0)check(api.autoPlace(m.items,api.forgeItem({baseId:'ring_coral',rarity:'common',ilvl:1})),'fill');
    }
    if(talk){
      ws.host={...host,world:()=>w,available:()=>dialogue.open,shopAvailable:()=>false};
      dialogue.setAvailable(true);
      dialogue.sync(w,{a:keeper,text:keeper.name,color:'#f9ce97'},keeper.id);
      const topic=dialogue.root.querySelector('[data-conversation-activity="'+(forge?'imbue:':'reward:')+quest+'"]');
      check(topic&&dialogue.open&&ws.valid(),'no conversation '+[!!topic,dialogue.open,ws.valid()]);
      topic.click();
    }else {
      // Fresh world on every trial. Identical cards must have fresh listeners.
      ui.panelHtml.delete(ui.worldMap);
      ui.showQuestReward();
    }
  }
  const panel=rest?ui.bountyMenu:talk?dialogue.root:ui.worldMap;
  const selector=rest?'[data-bounty-writs]':forge?(talk?'[data-conversation-imbue][data-affix="'+affix+'"]':
    '[data-quest-imbue][data-affix-id="'+affix+'"]'):(talk?'[data-conversation-reward="'+quest+'"][data-choice="'+choice+'"]':
    '[data-quest-reward="'+quest+'"][data-reward-choice="'+choice+'"]');
  const button=()=>panel.querySelector(selector),el=button();
  check(el,'missing '+selector+' '+panel.innerText.slice(-74));
  if(forge)el.closest('details').open=true;
  if(row.art&&!talk){
    query=el.closest('section').querySelector('input');query.value=api.SKILLS[choice].name;
    query.dispatchEvent(new Event('input',{bubbles:true}));
  }
  const calls=[],text=w.text.bind(w),feed=w.notice.bind(w);
  w.text=(pt,msg,...args)=>{calls.push(msg);return text(pt,msg,...args);};
  w.notice=(msg,...args)=>{calls.push(msg);return feed(msg,...args);};
  const owner=forge?'claimQuestImbue':rest?'postHoldWrits':'onQuestZoneCleared';
  const site=forge?31302:rest?28569:31116;
  const popup=!early;
  let line=rest?'the board rests — fresh writs in '+minute+' minute'+(minute===1?'':'s'):'Make room in your pack, then choose your reward again.';
  const template=forge?'‹result.name› — the giver’s promise is kept.':rest?'the board rests — fresh writs in ‹left› minutes':null;
  row.note=rest?'The wax hourglass shows the remaining share of the board’s rest. The earlier post and its timer stay intact.':
    forge?'Brandt works the existing magic item into a rare. The roll stays fixed and the selected affix is added.':
    'The reward cannot fit. The offer stays ready, with no experience or quest credit spent.';
  const motion=talk?ws.pledgeMotion:ui.pledgeMotion,inkCanvas=()=>document.querySelector('canvas[data-pledge]');
  const tiles=[],frames=[],ink=new Set(),hit=5;
  let rect,lastImage,contact,initial,active=0;
  const state=()=>JSON.stringify([m.items.map(i=>i.uid),w.completedQuests.has(quest),m.xp,m.passivePoints,
    hold?.writsAt,w.actors.filter(a=>a.tag==='bounty_mark').map(a=>a.id)]);
  function notice(g,ink,lineText){
    const line=document.createElement('canvas');line.width=800;line.height=190;
    const ctx=line.getContext('2d'),fill=ctx.fillText.bind(ctx);
    ctx.fillText=(word,...args)=>{ink.add(word);fill(word,...args);};
    const env={ctx,uiW:800,uiH:190,getSettings:()=>({...opt,noticeSec:4,noticeAnchor:'top'})};
    r.drawNoticeFeed.call(env,{time:w.time,notices:w.notices.filter(n=>n.text===lineText)});
    ctx.font='bold '+(w.notices.find(n=>n.text===lineText)?.size??15)+'px Verdana';
    const scale=Math.min(1,466/(ctx.measureText(lineText).width+7));
    g.save();g.fillStyle='#0d131dc9';g.fillRect(0,0,480,26);
    g.drawImage(line,0,40,800,32,240-400*scale,13-16*scale,800*scale,32*scale);g.restore();
  }
  api.live={
    rect(){
      document.getAnimations().forEach(a=>{if(a.effect?.getComputedTiming().iterations!==Infinity)try{a.finish();}catch{}});
      el.scrollIntoView({behavior:'instant',block:'center',inline:'nearest'});
      const b=el.getBoundingClientRect();
      if(!prior&&row.kind==='pack'){
        const icon=el.querySelector('[data-reward-face]').getBoundingClientRect();
        const name=el.querySelector('strong').getBoundingClientRect();
        check(icon.right+7<=name.left,'reward label overlaps icon '+[icon.right,name.left]);
      }
      const x=Math.round(b.left+b.width/2),y=Math.round(b.top+b.height/2);
      check(b.width>0&&y>0&&y<innerHeight&&x>0&&x<innerWidth,'no visible offer '+[b.left,b.top,b.width]);
      contact=[x,y];
      rect={width:480,height:222,x:Math.max(0,Math.min(innerWidth-480,row.kind==='pack'?Math.round(b.left)-20:x-240)),y:Math.max(0,Math.min(innerHeight-222,y-110))};
      return rect;
    },
    click(){
      if(rest&&!early)cool();
      initial=state();calls.length=w.texts.length=w.notices.length=0;
      if(early){
        check(el.disabled,'board still active');
        el.dispatchEvent(new PointerEvent('pointerdown',{button:0,bubbles:true,pointerId:1,pointerType:'mouse'}));
      }else el.click();
      if(forge){
        const result=m.items.find(i=>i.uid===item.uid);
        check(result?.rarity==='rare'&&result.affixes.at(-1)?.id===affix&&
          JSON.stringify(result.affixes.slice(0,-1))===original&&!w.questImbues.length,'lost temper');
        line=result.name+' — '+keeper.name+'’s promise is kept.';
      }else check(initial===state(),'rejected action changed state');
      check(JSON.stringify(calls)===JSON.stringify(prior&&popup?[line]:[]),'calls '+calls+' wanted '+line);
      if(!prior){
        check(inkCanvas()?.dataset.pledge===row.kind&&!w.texts.length&&!w.notices.length,'missing local cue');
        if(rest)check(button()?.disabled&&button().innerText.includes(minute+'m'),'no time left');
        if(!rest&&!forge)check(button()===el&&(!query||query.value===api.SKILLS[choice].name),'selection or search lost');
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
        check((j>>2)%c.width>1 && (j>>2)%c.width<c.width-2 && j>c.width*8 && j<a.length-c.width*8,'mark cropped by overlay');
        check(x>=rect.x&&x<rect.x+rect.width&&y>=rect.y&&y<rect.y+rect.height,'clipped '+[x,y,rect.x,rect.y]);
      }
      if(n>65)active++;
    },
    async collect(i,src){
      if(src){lastImage=new Image();lastImage.src=src;await lastImage.decode();}
      const tile=document.createElement('canvas');tile.width=480;tile.height=338;
      const g=tile.getContext('2d'),strip=draw(i);
      if(prior&&popup&&i>=hit&&(forge||rest))notice(strip.getContext("2d"),ink,line);
      else if(prior&&popup&&i>=hit){
        const c=strip.getContext('2d'),ff=c.fillText,reader=Object.create(r);reader.ctx=c;
        c.fillText=function(str,...args){ink.add(str);return ff.call(this,str,...args);};
        // As in the shared comparison camera, keep a long legacy
        // explanation inside the field excerpt. Draw the original kind and
        // style and keep the full caption in the text of the review.
        c.save();c.translate(240,57);
        const text=w.texts.find(t=>t.text===line);
        if(text){
          c.font='bold '+text.size+'px Verdana';
          const zoom=Math.min(1,452/(c.measureText(line).width+8));
          c.scale(zoom,zoom);
        }
        c.translate(-focus.x,-focus.y);
        try{reader.drawTexts({...w,player:p,texts:w.texts.filter(t=>t.text===line)});}
        finally{c.restore();c.fillText=ff;}
      }
      g.drawImage(strip,0,0);g.fillStyle='#b18a50';g.fillRect(0,114,480,2);g.drawImage(lastImage,0,116);
      tiles.push({tile});
      const j=[4,11,20,28,49].indexOf(i);
      if(j>=0)frames.push(cam.still(['Before','Approach','Contact','Release','Settled'][j],row.note,tile));
      if(i>=hit)for(let j=0;j<3;j++)w.update(1/60);
    },
    finish(){
      if(prior&&popup)check(ink.has(line),'unseen original '+[...ink]);
      if(!prior){
        check(active>=12,'insufficient motion '+active);
        const pixels=i=>tiles[i].tile.getContext('2d').getImageData(0,116,480,222).data;
        const a=pixels(20),b=pixels(49);
        let change=0;for(let j=0;j<a.length;j+=4)if(Math.abs(a[j]-b[j])+Math.abs(a[j+1]-b[j+1])+Math.abs(a[j+2]-b[j+2])>85)change++;
        check(change>100,'invisible overlay '+change);
      }


      // The icon gutter can wrap an extra line. Match the actual choice and
      // center that row on both sides, even if its absolute height changes.
      const pairing={contact:row.kind==='pack'?choice:contact,zone:w.zone.id,action:row.id,line,affix};
      const motion=window.pairedCombat.camera(w,r,prior,480,338).pack(tiles,[{label:row.name,seconds:hit/20}]);
      const previousCaption=popup?line:'Unavailable control';
      if(prior)return {original:cam.still('Original',previousCaption,tiles[11].tile),originalMotion:motion,pairing};
      const events=popup?[{file:'src/engine/world.ts',line:site}]:[];
      return {id:row.id,name:row.name,note:row.note,previousCaption,frames,defaultFrame:2,motion,pairing,
        recordedAt:events,archiveSites:events,...(popup?{archiveOwner:owner}:{}),relatedCaptions:popup?[line,template].filter(Boolean):[]};
    },

    checkRetry(){
      check(!inkCanvas(),'lingering visual');
      if(forge){
        check(!w.claimQuestImbue(quest,item.uid,affix),'duplicate reward');
      }else if(rest){
        check(hold.writsAt>w.time,'timer lost');
        hold.writsAt=w.time;
        ui.refreshBounties();check(!button().disabled,'timer never ends');
        button().click();check(w.lastQuay.get(w.localSeat)?.kind==='quiet','empty coast retry');
      }else{
        check(state()===initial,'failed choice consumed');
        m.items.length=0;
        button().click();
        check(w.completedQuests.has(quest)&&m.items.length===1,'retry delivery');
      }
    },
    stop(){
      motion?.stop();ui.quayMotion.stop();ui.hideAll();ws.host=host;dialogue.reset();
      [ui.getWorld,ui.getAccount,opt.floatKinds,opt.noticeChannels,r.directorCinematic,r.worldOnly]=saved;
      r.setBaseZoom(saved[6]);r.directorFocus=saved[7];restore();delete api.live;
    }
  };
}
exports.inspectBatches=require('./controller-capture.cjs').controllerCapture('pledge',stage,(row,take,base)=>{
  assert.deepEqual(take.pairing,base.pairing,row.id+' different action');
});

// Restore the old cards and emissions only in the isolated comparison build.
const baseline=[
  [
    "        if (this.takeFailNote(this.player, 'questReward')) void rand(-10, 10);\n        this.lastPledge.set(this.localSeat, { kind: 'pack', base: questReward.baseId });",
    "        this.failNote(this.player, 'questReward', 'Make room in your pack, then choose your reward again.');"
  ],
  [
    "    this.rememberNews(`${result.name} — ${giver.name ?? 'the giver'}’s promise is kept.`);\n    this.lastPledge.set(seat, { kind: 'imbue', base: result.baseId });",
    "    this.notice(`${result.name} — ${giver.name ?? 'the giver'}’s promise is kept.`, ITEM_RARITIES.rare.color, 16, 'civic');"
  ],
  [
    "      this.rememberNews(`the board rests — fresh writs in ${left} minute${left === 1 ? '' : 's'}`);\n      this.lastPledge.set(seat, { kind: 'rest', remaining: hold.writsAt - this.time });",
    "      this.notice(`the board rests — fresh writs in ${left} minute${left === 1 ? '' : 's'}`, '#c8b048', 13, 'civic');"
  ]
];
exports.buildPlugins=mode=>!mode.endsWith('-before')?[]:[{
  name:'original-quest-promises',enforce:'pre',
  transform(src,id){
    const file=id.replaceAll('\\','/');
    if(file.endsWith('/src/ui/pledgeMotion.ts')){
      const point='// Draw the pledge.';
      assert(src.includes(point));
      return src.replace(point,'return;');
    }
    // Leave the original card width, wrapping and title alignment intact.
    const cards={"/src/ui/npcConversation.ts":[["[data-conversation-reward]{display:block;width:100%;text-align:left;margin:6px 0;white-space:normal}","[data-conversation-reward]{display:block;width:100%;text-align:left;margin:6px 0;white-space:normal;position:relative;min-height:48px}"],["        + '\"><strong>' + esc(c.name)","        + '\">' + questRewardFace(c) + '<span style=\"display:block;margin-left:42px\"><strong>' + esc(c.name)"],["c.lines.map(esc).join(' · ') + '</small></button>'","c.lines.map(esc).join(' · ') + '</small></span></button>'"]],"/src/ui/questRewards.ts":[["margin:8px 0;padding:12px;line-height:1.5\">\n      <strong","margin:8px 0;padding:12px 12px 12px 52px;position:relative;line-height:1.5\">\n      ${questRewardFace(c)}<strong"]]};
    for(const [path,pairs] of Object.entries(cards))if(file.endsWith(path)){
      src=src.replaceAll('\r\n','\n');
      for(const [old,now] of pairs){
        assert.equal(src.split(now).length,2,'Reward card changed '+path);
        src=src.replace(now,()=>old);
      }
      return src;
    }
    if(!file.endsWith('/src/engine/world.ts'))return;
    src=src.replaceAll('\r\n','\n');
    for(const [now,old] of baseline){
      assert.equal(src.split(now).length,2,'Reward emitter changed '+old);
      src=src.replace(now,()=>old);
    }
    return src;
  }
}];
