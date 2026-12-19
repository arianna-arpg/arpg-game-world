// Matched local counter interactions. Stage access and stock, then use the native panel.
const assert=require('node:assert/strict');
function roster(){
  const rows=[];
  const wares=[['item','chest_armor','Plate'],['item','ring_ruby','Ruby ring'],['skill','cleave','Cleave'],
    ['support','arcing','Arcing'],['item','memory','Ephemeral Memories'],['support','building_rhythm','Building Rhythm']];
  const labels={
    cost:['Short payment','A missing tint rolls out of reach. The shortfall uses the live price and balance.'],
    full:['Pack full','The drawstring tightens. Neither the stock nor the wallet changes.'],
    raid:['Raided stores','A pair of goblin eyes peer over the closing barricade in Lastlight.'],
    trade:['Trade locked','A bar falls across the scales until the Salvage Station opens.'],
    depth:['Deeper dive required','A descent lantern stops above the required shaft depth.'],
    tier:['Broader wares','The ladder catches at the last owned rung. The tier stays locked.'],
    service:['Memory Counter','The shutters close over an unavailable Memory service.'],
    ledger:['Reserve ledger sealed','The unopened ledger stays bound.'],
    reserve:['All reserves in use','A full row of bookmarks blocks a new reservation.'],
    awakening:['Awakening required','The Odyssey crest stays sealed. The current order survives.'],
    proof:['Unproven Art','The Art has yet to reach its commissioning level.'],
    finds:['More finds needed','The index opens to the actual number of recorded finds.'],
    odds:['Unavailable here','A barred casting die turns away. The shelf cannot roll this Memory.'],
  };
  for(const [key,keeper] of [['brandt','Brandt'],['chandler','Cormac'],['delver','Delver']]){
    function add(action,tuple,reason,early=false,tier=0){
      const [kind,ware,name]=tuple;
      const id=['bourse',key,action,ware.replaceAll('_','-'),tier,reason,early?'early':''].filter(Boolean).join('-');
      const label=action==='lock'?'Reserve '+name:action==='order'?'Order '+name:name;
      rows.push({key,action,kind,ware,tier,early,reason,id,name:keeper+' · '+label+' · '+labels[reason][0]+(early?' · Already blocked':''),
        note:labels[reason][1]+' Staged at the Lastlight test stall.'});
    }
    for(const ware of wares){
      add('buy',ware,'cost');add('buy',ware,'cost',true);add('buy',ware,'full');
    }
    const restriction=key==='brandt'?'raid':'trade';
    for(const early of [false,true]){
      for(const ware of wares.slice(0,4)){
        add('buy',ware,restriction,early);
        if(key==='delver')add('buy',ware,'depth',early);
      }
      const essence=['item','ring_ruby','Memory Essence'];
      for(let i=1;i<=4;i++){
        const tierRow=[essence[0],essence[1],essence[2]+' '+['I','II','III','IV'][i-1]];
        add('essence',tierRow,'cost',early,i);
        if(key==='brandt'&&i>=3)add('essence',tierRow,'tier',early,i);
      }
      add('essence',essence,restriction,early,1);
      if(!early&&key==='brandt')add('essence',essence,'service',false,2);
      if(key==='delver')continue;
      for(const [i,ware] of wares.slice(0,4).entries())add('lock',ware,i?'reserve':'ledger',early,i);
      for(const reason of ['proof','finds','odds','awakening']){
        if(early&&reason==='awakening')continue;
        const kind=reason==='proof'||reason==='awakening'?'skill':'support';
        add('order',kind==='skill'?wares[2]:wares[3],reason,early);
      }
    }
  }
  return rows;
}
exports.entry=require('./counter-review.cjs').entry+
 '\nimport { ESSENCES as bTints, ABILITY_ESSENCE_CFG as bRates } from "./data/essences";'+
 '\nimport { makeMemoryItem as bPouch } from "./engine/memories";'+
 '\nimport { autoPlace as bPack } from "./engine/inventory";'+
 '\nimport { freeCellCount as bSpace } from "./engine/gemitems";'+
 '\nimport { powerProgressionRefusal as bMilestone } from "./data/powerProgression";'+
 '\nimport { ITEM_HOLD_CFG as bHold } from "./ui/itemHold";'+
 '\nwindow.bourseReview={...window.counterReview,tints:bTints,rates:bRates,pouch:bPouch,pack:bPack,space:bSpace,milestone:bMilestone,hold:bHold,roster:'+roster+'};';
function stage(row,prior){
  const api=window.bourseReview,r=__game.renderer,ui=__game.ui,opt=__game.settings();
  const check=(ok,msg)=>{if(!ok)throw Error(row.id+' '+msg);};
  const restore=window.familyReview.seedGlobalRandom(72411);
  const saved=[ui.getWorld,ui.getAccount,opt.floatKinds,opt.noticeChannels,r.directorCinematic,r.worldOnly,r.baseZoom,r.directorFocus];
  const {action,key,kind,ware,tier,early,reason}=row;
  const lock=action==='lock',order=action==='order',ess=action==='essence',popup=!early;
  const f=api.prepare({...row,ware:ware==='memory'?'ring_ruby':ware},api,check);
  const {w,p,s,stock,entry,index,calls,name}=f,a=w.account,m=s.meta;
  const v=api.VENDORS.find(x=>x.id===key);
  if(ware==='memory')entry.item=api.pouch('rough',[{d:1,s:243,ceiling:'common'},{d:1,s:284,ceiling:'common'}]);
  a.features.delete(api.FEATURE.UNLOCK_ALL_GEMS);
  a.ledger.odyssey_stage_2=1;
  for(const rung of api.VENDOR_CFG.wares.ladder.slice(0,3))a.features.add(rung.flag);
  const lockLadder=api.VENDOR_CFG.lock.ladder;
  for(const rung of lockLadder)a.features.add(rung.flag);
  const savedFeatures=new Set(a.features),oldState=w.odyssey.state;
  if(order)w.vendorHolds[key]={locks:[],commission:{kind:'skill',id:'war_cry'},watchedSec:w.time};
  const originalHolds=w.vendorHolds[key];
  const price=ess?api.rates.vendor.prices[tier-1]:w.vendorPrice(entry)[0];
  const priceText=()=> 'needs '+price.count+'× '+api.tints[price.essence].label;
  let owner=ess?'buyAbilityEssence':order?'setVendorCommission':lock?'setVendorLock':
    {brandt:'buyVendorGem',chandler:'buyChandlerGem',delver:'buyDelverGem'}[key];
  const [tradeSite,costSite,fullSite]=ess?[25120,25126,0]:
    {brandt:[25050,25056,25069],chandler:[58199,58203,58213],delver:[17402,17410,17420]}[key];
  const site=({cost:costSite,trade:tradeSite,raid:tradeSite,full:fullSite,depth:17406,tier:25122,service:25122,
    ledger:58008,reserve:58008,awakening:58045,proof:58055,finds:58057,odds:58062})[reason];
  let line,template;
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
  for(let i=0;i<6;i++){for(let j=0;j<45;j++)w.update(1/60);draw(0);}
  w.lastCombatAt=-999;

  function deny(){
    switch(reason){
      case 'raid': case 'trade':
        if(reason==='raid')w.odyssey.state={...oldState,siege:{phase:'raided'}};
        else a.features.delete(api.FEATURE.SALVAGE_STATION);
        template='‹refusal›';line=w.vendorTradeRefusal(v);break;
      case 'cost':
        m.essences[price.essence]=Math.max(0,price.count-1);line=priceText();break;
      case 'depth':
        w.descentDeepest.set(w.zone.id,1);template='‹lock›';line=w.delverEntryRefusal(entry);break;
      case 'service': case 'tier':
        if(reason==='service')a.features.delete(api.FEATURE.VENDOR_GEMS);
        else for(const rung of api.VENDOR_CFG.wares.ladder.slice(1))a.features.delete(rung.flag);
        template='‹why›';line=w.abilityEssTierRefusal(v,tier);break;
      case 'full':
        while(api.space(m.items)>0)check(api.pack(m.items,api.forgeItem({baseId:'ring_coral',rarity:'common',ilvl:1})),'fill');
        line='inventory full';break;
      case 'ledger':case 'reserve':
        for(const rung of lockLadder.slice(tier))a.features.delete(rung.flag);
        w.vendorHolds[key]={locks:stock().map((e,idx)=>({entry:e,idx})).filter(x=>x.entry!==entry).slice(0,tier),watchedSec:w.time};
        line=tier?'the ledger holds '+tier+' — release one first':'the Vault has not opened the reserve ledger';break;
      case 'awakening':
        a.ledger.odyssey_stage_2=0;line=api.milestone('awakening');break;
      case 'proof':
        a.memoryProven.delete('skill:'+ware);template='‹memoryWhy›';line=w.memorySecondaryRefusal(ware,'commission');break;
      case 'finds':
        a.ledger[api.gemDropKey(ware)]=1;line='the drop index knows too few ('+api.VENDOR_CFG.commission.need+' finds needed)';break;
      case 'odds':
        a.features.delete(api.FEATURE.BRANDT_SELL_SUPPORTS);line='this counter cannot roll that Memory yet';break;
    }
    check(line,'missing restriction '+reason);
  }
  if(early)deny();
  ui.vendorCommOpen=null;ui.vendorCommQuery='';ui.showVendor();
  const panel=ui.vendorMenu;
  if(order){
    panel.querySelector('[data-vcomm-open="'+key+'"]')?.click();
    ui.vendorCommQuery=name;ui.refreshVendor();
  }
  const sel=order?'[data-vcomm-pick="'+key+':'+kind+':'+ware+'"]':ess?'[data-vabuy="'+key+':'+tier+'"]':
    '[data-'+(kind==='item'?'vware':'vgem')+'="'+key+':'+index+'"]';
  const button=()=>panel.querySelector(sel);
  const el=button();check(el,'missing '+sel+' '+panel.innerText.slice(-150));
  if(!lock)check((order||ess?el.disabled:!el.hasAttribute('data-vbuy'))===early,'unexpected availability '+sel);
  if(lock&&!early)check(el.hasAttribute('data-vhold'),'unavailable hold');
  const motion=ui.merchantMotion,inkCanvas=()=>document.querySelector('canvas[data-merchant-block]');
  const tiles=[],frames=[],ink=new Set(),hit=5;
  let rect,lastImage,contact,initial,active=0;
  const state=()=>JSON.stringify([stock().map(e=>e.kind==='item'?e.item.uid:e.kind==='skill'?e.inst.def.id:e.gem.def.id),
    m.items.map(i=>[i.uid,i.x,i.y]),m.essences,m.abilityEssences,w.vendorHolds[key]?.locks.map(l=>l.idx)??[],w.vendorHolds[key]?.commission]);
  const fire=(t,type,right)=>t.dispatchEvent(new PointerEvent(type,{bubbles:true,cancelable:true,button:right?2:0,
    buttons:type==='pointerup'?0:right?2:1,clientX:contact[0],clientY:contact[1],pointerId:1,pointerType:'mouse'}));
  api.live={
    rect(){
      document.getAnimations().forEach(a=>{if(a.effect?.getComputedTiming().iterations!==Infinity)try{a.finish();}catch{}});
      el.scrollIntoView({behavior:'instant',block:'center',inline:'nearest'});
      const b=el.getBoundingClientRect();
      const x=Math.round(b.left+b.width/2),y=Math.round(b.top+b.height/2);
      check(b.width>0&&y>0&&y<innerHeight&&x>0&&x<innerWidth,'no visible offer');
      contact=[x,y];
      rect={width:480,height:222,x:Math.max(0,Math.min(innerWidth-480,x-(order?370:232))),y:Math.max(0,Math.min(innerHeight-222,y-110))};
      return rect;
    },
    async click(){
      if(!early)deny();
      initial=state();calls.length=w.texts.length=w.notices.length=0;
      fire(el,'pointerdown',lock);
      if(lock)await new Promise(resolve=>setTimeout(resolve,api.hold.holdMs+45));
      fire(el,'pointerup',lock);
      if(!lock)el.click();
      check(state()===initial,'blocked transaction changed state');
      check(JSON.stringify(calls)===JSON.stringify(prior&&popup?[line]:[]),'unexpected calls '+calls+' expected '+line);
      if(!prior){
        check(inkCanvas()&&!w.texts.length&&!w.notices.length,'missing local feedback');
        check(inkCanvas().dataset.merchantBlock===reason,'wrong mark '+inkCanvas().dataset.merchantBlock);
        if(order)check(button()&&ui.vendorCommOpen===key&&ui.vendorCommQuery===name,'lost picker');
      }
      if(reason==='raid')w.odyssey.state=oldState;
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
      const previousCaption=popup?line:lock?'No response':'Unavailable control';
      if(prior)return {original:cam.still('Original',previousCaption,tiles[11].tile),originalMotion:motion,pairing};
      const events=popup?[{file:'src/engine/world.ts',line:site}]:[];
      return {id:row.id,name:row.name,note:row.note,previousCaption,frames,defaultFrame:2,motion,pairing,
        recordedAt:events,archiveSites:events,...(popup?{archiveOwner:owner}:{}),relatedCaptions:popup?[line,template].filter(Boolean):[]};
    },
    checkRetry(){
      check(!inkCanvas()&&state()===initial,'rejection did not settle');
      a.features=savedFeatures;a.ledger.odyssey_stage_2=1;
      if(key==='delver')w.descentDeepest.set(w.zone.id,5);
      if(lock)w.vendorHolds[key]=originalHolds??{locks:[],watchedSec:w.time};
      if(order){
        a.memoryProven.add('skill:'+ware);
        a.ledger[api.gemDropKey(ware)]=api.VENDOR_CFG.commission.need;
      }
      if(reason==='full')m.items=[];
      if(price)m.essences[price.essence]=9999;
      ui.refreshVendor();
      const fresh=button();check(fresh,'retry disappeared');
      if(lock){
        ui.vendorHoldTarget(fresh).toggle();
        check(w.vendorEntryHold(w.vendorHoldKey(v),entry),'retry hold');
      }else{
        const balances=JSON.stringify(m.abilityEssences);
        check(!fresh.disabled,'retry disabled');
        fresh.click();
        if(order)check(w.vendorHolds[key]?.commission?.id===ware&&!ui.vendorCommOpen,'retry watch');
        else if(ess)check(JSON.stringify(m.abilityEssences)!==balances,'retry Essence');
        else check(!stock().includes(entry)&&m.items.length===1,'retry delivery');
      }
      check(!inkCanvas(),'retry still blocked');
    },
    stop(){
      ui.counterMotion.stop();ui.itemHold.end();motion?.stop();ui.hideAll();
      [ui.getWorld,ui.getAccount,opt.floatKinds,opt.noticeChannels,r.directorCinematic,r.worldOnly]=saved;
      r.setBaseZoom(saved[6]);r.directorFocus=saved[7];restore();delete api.live;
    }
  };
}
exports.inspectBatches=require('./controller-capture.cjs').controllerCapture('bourse',stage,(row,take,base)=>{
  assert.deepEqual(take.pairing,base.pairing,row.id+' different action');
});

// Restore the archived emissions only for the original camera. The production
// renderer never parses a caption or changes the eligibility of a trade.
const originals=[
  [
    "    if (refusal) return this.blockMerchant(seat, 'vendortrade', this.merchantTradeBlock());",
    "    if (refusal) { this.failNote(seat.actor, 'vendortrade', refusal); return false; }",
    4
  ],
  [
    "    if (lock) return this.blockMerchant(seat, 'delver:' + index, this.merchantDepthBlock(entry));",
    "    if (lock) { this.failNote(seat.actor, 'delver:' + index, lock); return false; }",
    1
  ],
  [
    "    if (short) return this.blockMerchant(seat, 'delver:' + index, this.merchantPaymentBlock(seat, short));",
    "    if (short) {\n      this.failNote(seat.actor, 'delver:' + index, `needs ${short.count}× ${ESSENCES[short.essence].label}`);\n      return false;\n    }",
    1
  ],
  [
    "    if (short) return this.blockMerchant(seat, 'vendor:' + index, this.merchantPaymentBlock(seat, short));",
    "    if (short) {\n      this.failNote(seat.actor, 'vendor:' + index, `needs ${short.count}× ${ESSENCES[short.essence].label}`);\n      return false;\n    }",
    1
  ],
  [
    "    if (short) return this.blockMerchant(seat, 'chandler:' + index, this.merchantPaymentBlock(seat, short));",
    "    if (short) {\n      this.failNote(seat.actor, 'chandler:' + index, `needs ${short.count}× ${ESSENCES[short.essence].label}`);\n      return false;\n    }",
    1
  ],
  [
    "    if (!landed) return this.blockMerchant(seat, 'bagfull', { kind: 'full' });",
    "    if (!landed) {\n      this.failNote(seat.actor, 'bagfull', 'inventory full');\n      return false;\n    }",
    3
  ],
  [
    "    if (why) return this.blockMerchant(seat, 'abiless:' + tier, this.merchantTierBlock(v, tier));",
    "    if (why) { this.failNote(seat.actor, 'abiless:' + tier, why); return false; }",
    1
  ],
  [
    "    if (!this.canAffordEssence(seat, price))\n      return this.blockMerchant(seat, 'abiless:' + tier, this.merchantPaymentBlock(seat, price));",
    "    if (!this.canAffordEssence(seat, price)) {\n      this.failNote(seat.actor, 'abiless:' + tier, `needs ${price.count}× ${ESSENCES[price.essence].label}`);\n      return false;\n    }",
    1
  ],
  [
    "      const used = hold.locks.filter(r => !r.commission).length;\n      if (used >= cap) return this.blockMerchant(seat, 'vlock:' + key,\n        cap > 0 ? { kind: 'reserve', have: used, need: cap } : { kind: 'ledger' });\n",
    "      if (hold.locks.filter(r => !r.commission).length >= cap) {\n        this.failNote(seat.actor, 'vlock:' + key, cap > 0\n          ? `the ledger holds ${cap} — release one first`\n          : 'the Vault has not opened the reserve ledger');\n        return false;\n      }\n",
    1
  ],
  [
    "    if (!memoryProgressionOpen(this.account)) return this.blockMerchant(seat, 'vcomm:' + key, { kind: 'awakening' });\n",
    "    if (!memoryProgressionOpen(this.account)) {\n      this.failNote(seat.actor, 'vcomm:' + key, powerProgressionRefusal('awakening'));\n      return false;\n    }\n",
    1
  ],
  [
    "    const block = this.merchantOrderBlock(gem.kind, gem.id);\n    if (block) return this.blockMerchant(seat, 'vcomm:' + key, block);\n",
    "    const memoryWhy = gem.kind === 'skill' ? this.memorySecondaryRefusal(gem.id, 'commission') : null;\n    if (memoryWhy) { this.failNote(seat.actor, 'vcomm:' + key, memoryWhy); return false; }\n    if (!this.commissionReady(gem.kind, gem.id)) {\n      this.failNote(seat.actor, 'vcomm:' + key,\n        `the drop index knows too few (${VENDOR_CFG.commission.need} finds needed)`);\n      return false;\n    }\n    if (this.commissionOdds(gem) <= 0) {\n      this.failNote(seat.actor, 'vcomm:' + key, 'this counter cannot roll that Memory yet');\n      return false;\n    }\n",
    1
  ]
];
exports.buildPlugins=mode=>!mode.endsWith('-before')?[]:[{
  name:'original-merchant-responses',enforce:'pre',
  transform(src,id){
    const path=id.replaceAll('\\','/');
    if(path.endsWith('/src/ui/merchantMotion.ts')){
      const point='// Paint the merchant refusal.';
      assert(src.includes(point));
      return src.replace(point,'return;');
    }
    if(path.endsWith('/src/ui/panels.ts')){
      const close="if (world.lastMerchantBlock.get(seat) === prior) this.vendorCommOpen = null;";
      const attr='atCap ? `data-vhold-limit=';
      assert(src.includes(close)&&src.includes(attr),'Merchant picker or hold behavior changed');
      return src.replace(close,'this.vendorCommOpen = null;')
        .replace(attr, 'atCap ? `data-prior-limit=');
    }
    if(!path.endsWith('/src/engine/world.ts'))return;
    src=src.replaceAll('\r\n','\n');
    for(const [now,old,n] of originals){
      assert.equal(src.split(now).length,n+1,'Counter gate drift '+now);
      src=src.replaceAll(now,()=>old);
    }
    return src;
  }
}];
