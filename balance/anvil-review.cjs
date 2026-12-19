// Closed fittings, the craft budget and the Oracle's protected lines.
// A changed condition arrives after the panel opens or during real strikes.
const assert=require('node:assert/strict');
function roster(api) {
  const rows=[];
  function add(kind,reason,title,note,props) {
    const id='anvil-'+kind+'-'+reason+'-'+(props.quest?.collect.baseId.replace('quest_','')??props.slot??(props.worn?'worn':'bag'))+(props.disabled?'-early':'');
    rows.push({id,kind,reason,name:title,note,...props});
  }
  for(const {id:slot,label} of api.EQUIP_SLOTS.filter(s=>s.enabled)){
    add('aim','level',label+' · Aimed fitting','The level gate follows the chosen slot. The piece stays in its original cell.',{slot});
    add('gear','level',label+' · Too early','The fitting stops at the required level. The piece stays in the bag.',{slot});
    add('gear','pack',label+' · Pack full','The fastenings pull tight. There is no space to take this piece off.',{slot,worn:true});
    add('gear','cell',label+' · Occupied cells','The blocked footprint recoils at the attempted landing. The piece stays equipped.',{slot,worn:true});
    add('gear','lock',label+' · Keeper’s mark','The lock closes on the worn piece. The ground drop is cancelled.',{slot,worn:true});
  }
  add('gear','lock','Keeper’s mark · Bag','The lock catches on the bag tile when a drop is attempted.',{});
  for(const quest of api.quests())add('gear','quest',quest.collect.name+' · Return to Brandt',
    'A sealed writ unfurls on the quest item. The return curl points back to its giver.',{quest:{id:quest.id,collect:quest.collect}});
  for(const worn of [false,true]){
    const tag=worn?' · Worn':' · Bag';
    for(const [kind,reason,label,note] of [
      ['chisel','sockets','Socket limit','The last opening closes. The row shows the actual socket limit.'],
      ['chisel','budget','Chisel · Craft limit','Crafted lines and added sockets share the same allowance. The hammer meets a full bench.'],
      ['chisel','funds','Chisel · Short purse','There is too little Essence to cut a socket.'],
      ['smith','budget','Smithing · Craft limit','The last craft space was taken before the strike landed.'],
      ['smith','funds','Smithing · Short purse','There is too little Essence to complete this line.'],
      ['oracle','funds','Oracle · Short purse','The Essence required for Communion is missing.'],
      ['oracle','spoken','Oracle · Spoken','A shackle catches on the line the Oracle already reshaped.'],
      ['oracle','sealed','Oracle · Seventh line','The strands interlock around the sealed weave.'],
      ['oracle','exalted','Oracle · Exalted','An amethyst crown rises over the protected mark.'],
      ['oracle','crafted','Oracle · Bench work','A hammer stamp identifies a line made at the bench.'],
      ['oracle','runes','Oracle · No eligible tier','A broken rune fails to align. This defensive case uses a staged affix outside its legal item level.']
    ]){
      for(const disabled of (kind==='chisel'||reason==='funds')?[false,true]:[false]){
        const timing=disabled?'Already disabled':kind==='chisel'?'Changed after opening':reason==='runes'?'Invalid tier':'Changed during the minigame';
        add(kind,reason,label+tag+' · '+timing,note+' '+timing+'.',{worn,disabled});
      }
    }
  }
  return rows;
}

exports.entry=require('./workshop-review.cjs').entry+
  '\nimport { socketCap as avCap } from "./engine/items";'+
  '\nimport { itemLevelReq as avLevel,eligibleTiers as avTiers } from "./engine/itemgen";'+
  '\nimport { brandtQuestDefs as avQuests } from "./quests/brandt";'+
  '\nimport { ESSENCES as avEssences } from "./data/essences";'+
  '\nimport { dndCarried as avCarry } from "./ui/dnd";'+
  '\nwindow.anvilReview={...window.workshopReview,cap:avCap,level:avLevel,tiers:avTiers,quests:avQuests,ess:avEssences,carry:avCarry,roster:'+roster+'};';

function stage(row,prior){
  const api=window.anvilReview,r=__game.renderer,ui=__game.ui,opt=__game.settings();
  const check=(ok,msg)=>{if(!ok)throw Error(row.id+' '+msg);};
  const restore=window.familyReview.seedGlobalRandom(63207);
  const saved=[ui.getWorld,ui.getAccount,opt.floatKinds,opt.noticeChannels,r.directorCinematic,r.worldOnly,r.baseZoom,r.directorFocus];
  const {kind,reason,slot,worn,quest,disabled}=row;
  const aimed=kind==='aim',gear=kind==='gear'||aimed,oracle=kind==='oracle',smith=kind==='smith',chisel=kind==='chisel',drag=reason==='cell'||aimed;
  const w=api.makeSimWorld('warrior',77695),p=w.player,s=w.localSeat,m=s.meta;
  for(const name of ['SALVAGE_STATION','ORACLE_STONE','UNLOCK_ALL_GEMS'])w.account.features.add(api.FEATURE[name]);
  w.loadZone('lastlight');
  const station=oracle?'oracle':'salvage',site=w.stationAnchor(station);
  p.pos={x:site.pos.x,y:site.pos.y+48};p.tier=site.tier;
  check(w.stationReach(station,s),'out of range');
  m.items=[];m.equipped={};w.account.craftLore={};p.level=reason==='level'?1:80;
  const seat=slot??'chest',cat=api.EQUIP_SLOTS.find(x=>x.id===seat).accepts[0];
  const base=Object.values(api.ITEM_BASES).find(b=>b.dropWeight>0&&b.category===cat);
  const forge=(baseId,affixes=[])=>api.forgeItem({baseId,rarity:'rare',ilvl:55,quality:.43,affixes:affixes.map(id=>({id})),sockets:0});
  const it=aimed?api.forgeItem({baseId:base.id,rarity:'rare',quality:.43,
    ilvl:5+4*(api.EQUIP_SLOTS.findIndex(x=>x.id===slot)%5)}):forge(base.id,oracle?['life','armor_flat']:[]);
  if(slot==='ring2'&&!aimed&&reason==='level')m.equipped.ring1=forge(base.id);
  if(quest)Object.assign(it,quest.collect,{questId:quest.id,tier:1,rarity:'common'});
  if(reason==='lock')it.locked=true;
  if(reason==='runes'){
    const d=Object.values(api.ITEM_AFFIXES).find(a=>!api.tiers(a,1,'rare').length&&api.tiers(a,55,'rare').length);
    it.ilvl=1;it.affixes[0]={id:d.id,tier:d.tiers.length-1,rolls:d.lines.map(()=>.48)};
  }
  if(worn)m.equipped[seat]=it;else check(api.autoPlace(m.items,it),'bag');
  if(reason==='pack'||drag){
    const id=cat==='ring'?'amulet_amber':'ring_coral';
    for(let i=0;i<180&&api.autoPlace(m.items,forge(id));i++);
  }
  if(smith)w.account.craftLore[api.ITEM_AFFIXES.life.family]={rank:1,progress:0};
  w.recalcSeat(s);
  const cost=gear?null:chisel?api.CRAFT_CFG.socketCost:smith?api.CRAFT_CFG.cost(1):api.oracleRerollCost(it.rarity);
  if(cost)m.essences[cost.essence]=cost.count+10;
  const late=()=>{
    if(reason==='funds')m.essences[cost.essence]=0;
    else if(reason==='budget'){
      if(chisel)it.affixes=Array.from({length:w.craftSlots()},()=>({...forge(base.id,['life']).affixes[0],crafted:true}));
      else {it.craftedSockets=w.craftSlots();it.sockets=Array(it.craftedSockets).fill(null);}
    }else if(reason==='sockets')it.sockets=Array(api.cap(cat)).fill(null);
    else if(oracle&&reason!=='runes')it.affixes[0][reason==='spoken'?'locked':reason]=true;
  };
  if(disabled)late();
  const receipt={
    level:[56890,'equipItem','requires level '+api.level(it)],pack:[56927,'unequipItem','no room in the bag'],
    quest:[57016,'dropGearFromBag','Bring this back to its quest giver.'],
    sockets:[57147,'craftSocket','this piece can hold no more sockets'],
    budget:[smith?57434:57151,smith?'craftAffix':'craftSocket','this piece holds no more craft'],
    funds:[24881,'spendEssence',cost&&'needs '+cost.count+'× '+api.ess[cost.essence].label],
    spoken:[27878,'rerollAffix','the stone has spoken on this line'],sealed:[27878,'rerollAffix','the stone has spoken on this line'],
    exalted:[27878,'rerollAffix','the stone cannot reshape an exalted mark'],crafted:[27878,'rerollAffix','the stone will not touch bench-work'],
    runes:[27891,'rerollAffix','the runes refuse this line']
  }[reason];
  const popup=receipt&&!disabled,line=popup?receipt[2]:null;
  ui.getWorld=()=>w;ui.getAccount=()=>w.account;
  opt.floatKinds=Object.fromEntries(window.popupBatch.floatKinds().map(k=>[k.id,prior]));
  opt.noticeChannels=Object.fromEntries(['world','events','war','civic'].map(k=>[k,prior]));
  r.directorCinematic=false;r.worldOnly=true;r.setBaseZoom(1.12);
  const cam=window.pairedCombat.camera(w,r,prior,480,114,true);
  const focus={x:p.pos.x,y:p.pos.y-25};
  const draw=i=>{
    const reset=window.familyReview.seedGlobalRandom(17213+i);
    try{return cam.render(focus,480);}finally{reset();}
  };
  for(let i=0;i<5;i++){for(let j=0;j<40;j++)w.update(1/60);draw(0);}
  if(gear)ui.openInventory(s.id);
  else if(oracle)ui.showOracle();
  else{ui.showSalvage();ui.salvageMenu.querySelector('[data-stab="craft"]').click();}
  const panel=gear?ui.inventory:oracle?ui.oracleMenu:ui.salvageMenu;
  if(!gear)panel.querySelector('[data-'+(oracle?'otar':'ctar')+'="'+it.uid+'"]').click();
  const selector=gear?(worn?'[data-doll="'+seat+'"]':'[data-bag-item][data-item-uid="'+it.uid+'"]'):
    chisel?'[data-chisel="'+it.uid+'"]':smith?'[data-craft="'+it.uid+':life"]':'[data-commune="'+it.uid+':0"]';
  const button=()=>panel.querySelector(selector);
  check(button()&&!!button().disabled===!!disabled,'missing action '+selector+' '+panel.innerText.slice(-220));
  const motion=ui.workshopBlockMotion,inkCanvas=()=>document.querySelector('canvas[data-workshop-block]');
  const tiles=[],frames=[],ink=new Set(),calls=[],hit=5;
  let rect,lastImage,contact,active=0,initial;
  const speak=w.text.bind(w);
  w.text=(pt,msg,...args)=>{calls.push(msg);return speak(pt,msg,...args);};
  const state=()=>JSON.stringify([m.items,m.equipped,m.essences]);
  const fire=(el,type,x,y)=>el.dispatchEvent(new PointerEvent(type,{bubbles:true,cancelable:true,button:0,buttons:type==='pointerup'?0:1,clientX:x,clientY:y,pointerId:1,pointerType:'mouse'}));
  api.live={
    rect(){
      document.getAnimations().forEach(a=>{if(a.effect?.getComputedTiming().iterations!==Infinity)try{a.finish();}catch{}});
      button().scrollIntoView({block:'nearest',behavior:'instant'});
      let b=button().getBoundingClientRect();
      if(drag){
        const sx=Math.round(b.left+b.width/2),sy=Math.round(b.top+b.height/2);
        fire(button(),'pointerdown',sx,sy);fire(button(),'pointermove',sx+15,sy);
        check(api.carry()?.kind==='gearItem','no lift');
        b=panel.querySelector(aimed?'[data-doll="'+slot+'"]':'[data-cell="5:2"]').getBoundingClientRect();
      }
      const x=Math.round(b.left+b.width/2),y=Math.round(b.top+b.height/2);
      check(b.width>0&&x>0&&x<innerWidth&&y>0&&y<innerHeight,'not visible '+[x,y]);
      contact=[x,y];
      if(drag){
        fire(button(),'pointermove',x,y);
        check(document.elementFromPoint(x,y)?.closest('[data-drop]')?.dataset.drop===(aimed?'equipSlot:'+slot:'bagCell:5:2'),'wrong destination');
      }
      rect={width:480,height:222,x:Math.max(0,Math.min(innerWidth-480,x-240)),y:Math.max(0,Math.min(innerHeight-222,y-105))};
      return rect;
    },
    click(){
      calls.length=w.texts.length=w.notices.length=0;
      initial=state();
      if(drag){fire(button(),'pointerup',...contact);check(!api.carry(),'still dragging');}
      else if(gear){
        const shift=reason==='lock'||reason==='quest';
        button().dispatchEvent(new MouseEvent(shift?'click':'dblclick',{bubbles:true,shiftKey:shift,clientX:contact[0],clientY:contact[1]}));
      }else if(disabled){
        fire(button(),'pointerdown',...contact);fire(button(),'pointerup',...contact);button().click();
      }else if(chisel){late();initial=state();button().click();}
      else api.playStationGame(api,ui,button,smith,check,()=>{late();initial=state();});
      check(initial===state(),'item or wallet changed on refusal');
      check(JSON.stringify(calls)===JSON.stringify(prior&&popup?[line]:[]),'wrong popup '+calls+' expected '+line);
      if(!prior){
        check(inkCanvas()&&!w.texts.length&&!w.notices.length,'missing feedback');
        check(inkCanvas().dataset.workshopBlock===reason,'wrong reason '+inkCanvas().dataset.workshopBlock);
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
      if(prior&&popup&&i>=hit){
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


      const pairing={contact,zone:w.zone.id,action:row.id,line};
      const motion=window.pairedCombat.camera(w,r,prior,480,338).pack(tiles,[{label:row.name,seconds:hit/20}]);
      const previousCaption=popup?line:disabled?'Unavailable control':drag?'Blocked landing preview':'Drop cancelled silently';
      if(prior)return {original:cam.still('Original',previousCaption,tiles[11].tile),originalMotion:motion,pairing};
      const events=popup?[{file:'src/engine/world.ts',line:receipt[0]}]:[];
      return {id:row.id,name:row.name,note:row.note,previousCaption,frames,defaultFrame:2,motion,pairing,
        recordedAt:events,archiveSites:events,...(popup?{archiveOwner:receipt[1]}:{}),relatedCaptions:popup?[line,...(reason==='level'?['requires level ‹req›']:
          reason==='funds'?['needs ‹cost.count›× ‹ESSENCES[cost.essence].label›']:[])]:[]};
    },
    checkRetry(){
      check(!inkCanvas()&&initial===state(),'rejection did not settle');
      if(quest){
        const prompt=w.questDefOf(quest.id)?.turnIn?.prompt;
        check(prompt,'no turn-in detail');
        for(const lane of [null,'sell','break']){
          const hint=ui.itemTooltip(it.uid,false,s,lane)?.description;
          check(hint?.includes(prompt)&&!hint.includes('Click to sell')&&!hint.includes('Click to break'),'misleading quest tooltip');
        }
      }else if(reason==='level'){
        p.level=api.level(it);
        if(aimed) {
          const b=button().getBoundingClientRect(),x=b.left+b.width/2,y=b.top+b.height/2;
          fire(button(),'pointerdown',x,y);fire(button(),'pointermove',x+16,y);
          fire(button(),'pointermove',...contact);fire(button(),'pointerup',...contact);
        }else button().dispatchEvent(new MouseEvent('dblclick',{bubbles:true}));
        check(m.equipped[slot]===it,'equip retry');
      }else if(reason==='pack'){
        m.items=[];button().dispatchEvent(new MouseEvent('dblclick',{bubbles:true}));
        check(m.items.includes(it),'pack retry');
      }else if(reason==='funds'){
        m.essences[cost.essence]=cost.count;
        if(oracle)ui.refreshOracle();else ui.refreshSalvage();
        if(chisel)button().click();else api.playStationGame(api,ui,button,smith,check);
        check(!m.essences[cost.essence]&&!inkCanvas(),'funded retry');
      }
    },
    stop(){
      ui.workshopMotion?.stop();ui.inlayMotion?.stop();
      motion?.stop();ui.hideAll();
      [ui.getWorld,ui.getAccount,opt.floatKinds,opt.noticeChannels,r.directorCinematic,r.worldOnly]=saved;
      r.setBaseZoom(saved[6]);r.directorFocus=saved[7];restore();delete api.live;
    }
  };
}
exports.inspectBatches=require('./controller-capture.cjs').controllerCapture('anvil',stage,(row,take,base)=>{
  assert.deepEqual(take.pairing,base.pairing,row.id+' different action');
});

// Restore only the former emitters and silent local refusals in the baseline build.
const originals=[
  [
    "this.blockWorkshop(seat, 'oracle:' + uid, { uid, index: affixIdx,\n        kind: a?.sealed ? 'sealed' : a?.locked ? 'spoken' : a?.exalted ? 'exalted' : 'crafted' });",
    "this.failNote(\n        seat.actor,\n        'oracle:' + uid,\n        a?.locked || a?.sealed ? 'the stone has spoken on this line'\n          : a?.exalted ? 'the stone cannot reshape an exalted mark'\n            : 'the stone will not touch bench-work',\n      );"
  ],
  [
    "this.blockWorkshop(seat, 'oracle:' + uid, { kind: 'runes', uid, index: affixIdx });",
    "this.failNote(seat.actor, 'oracle:' + uid, 'the runes refuse this line');"
  ],
  [
    "this.blockWorkshop(seat, 'equip:' + uid, { kind: 'level', uid, required: req, slot: slotId });",
    "this.failNote(p, 'equip:' + uid, `requires level ${req}`);"
  ],
  [
    "this.blockWorkshop(seat, 'unequip:' + slotId, { kind: 'cell', uid: item.uid, x, y, ...itemGridSize(item) });",
    "this.failNote(seat.actor, 'unequip:' + slotId, 'no room there');"
  ],
  [
    "this.blockWorkshop(seat, 'unequip:' + slotId, { kind: 'pack', uid: item.uid });",
    "this.failNote(seat.actor, 'unequip:' + slotId, 'no room in the bag');"
  ],
  [
    "this.blockWorkshop(seat, 'drop:' + uid, { kind: 'quest', uid });",
    "this.failNote(seat.actor, 'drop:' + uid, 'Bring this back to its quest giver.');"
  ],
  [
    "this.blockWorkshop(seat, 'drop:' + uid, { kind: 'lock', uid });",
    "this.failNote(seat.actor, 'drop:' + uid, 'locked — hold right-click to unlock');"
  ],
  [
    "this.blockWorkshop(seat, 'chisel:' + uid, { kind: 'sockets', uid, cap });",
    "this.failNote(seat.actor, 'chisel:' + uid, 'this piece can hold no more sockets');"
  ],
  [
    "this.blockWorkshop(seat, 'chisel:' + uid, { kind: 'budget', uid, cap: this.craftSlots() });",
    "this.failNote(seat.actor, 'chisel:' + uid, 'this piece holds no more craft');"
  ],
  [
    "this.blockWorkshop(seat, 'craft:' + uid, { kind: 'budget', uid, from: 'smith', cap: this.craftSlots() });",
    "this.failNote(seat.actor, 'craft:' + uid, 'this piece holds no more craft');"
  ],
  [
    "this.payWorkshop(seat, oracleRerollCost(item.rarity), 'oracle:' + uid, { uid, index: affixIdx })",
    "this.spendEssence(seat, oracleRerollCost(item.rarity), 'oracle:' + uid)"
  ],
  [
    "this.payWorkshop(seat, CRAFT_CFG.socketCost, 'chisel:' + uid, { uid })",
    "this.spendEssence(seat, CRAFT_CFG.socketCost, 'chisel:' + uid)"
  ],
  [
    "this.payWorkshop(seat, CRAFT_CFG.cost(rank), 'craft:' + affixId, { uid, affix: affixId })",
    "this.spendEssence(seat, CRAFT_CFG.cost(rank), 'craft:' + affixId)"
  ]
];
exports.buildPlugins=mode=>!mode.endsWith('-before')?[]:[{
  name:'before-anvil',enforce:'pre',
  transform(src,id){
    const path=id.replaceAll('\\','/');
    if(path.endsWith('/src/ui/panels.ts')){
      const point='private showWorkshopBlock(panel: HTMLElement, block: WorkshopBlock): void {';
      assert(src.includes(point),'Workshop feedback method drift');
      return src.replace(point,point+' return;');
    }
    if(!path.endsWith('/src/engine/world.ts'))return;
    src=src.replaceAll('\r\n','\n');
    for(const [now,old] of originals){
      assert.equal(src.split(now).length,2,'Original workshop path drift '+now);
      src=src.replace(now,()=>old);
    }
    return src;
  }
}];

// Normally intercepted by the bag before they reach the engine. Exercise
// those last two guards directly as well, including rapid rejections.
if(require.main===module){
  const {bootSimEngine,makeSimWorld}=require('../src/sim/arena');
  bootSimEngine();
  const {forgeItem,itemGridSize}=require('../src/engine/itemgen');
  const {autoPlace}=require('../src/engine/inventory');
  const w=makeSimWorld('warrior',77695),s=w.localSeat,m=s.meta;
  const item=forgeItem({baseId:'chest_armor',ilvl:55,rarity:'rare'});
  const blocker=forgeItem({baseId:'ring_coral',ilvl:1,rarity:'common'});
  m.items=[];m.equipped={chest:item};item.locked=true;
  assert(autoPlace(m.items,blocker));
  const before=JSON.stringify([m.items,m.equipped,m.essences]);
  const speak=w.text;
  w.text=(_pt,msg)=>assert.fail('unexpected field text '+msg);
  try{
    for(const [action,expected] of [
      [{t:'dropItem',uid:item.uid},{kind:'lock',uid:item.uid}],
      [{t:'unequipItem',slot:'chest',x:0,y:0},{kind:'cell',uid:item.uid,x:0,y:0,...itemGridSize(item)}]
    ])for(let retry=0;retry<2;retry++){
      const prev=w.lastWorkshopBlock.get(s);
      w.requestMeta(action);
      const next=w.lastWorkshopBlock.get(s);
      assert.notEqual(next,prev);
      assert.deepEqual(next,expected);
      assert.equal(JSON.stringify([m.items,m.equipped,m.essences]),before);
    }
    m.items=[];
    w.requestMeta({t:'unequipItem',slot:'chest',x:0,y:0});
    assert.equal(m.items[0],item);
    assert.equal(item.locked,true);
  }finally{w.text=speak;}
  console.log('Direct drop and aimed removal guards, repeated input and retry passed.');
}
