// Actual local input routes. Each recording uses an isolated account and world.
const assert=require('node:assert/strict');
function roster(){
  const rows=[];
  function add(route,base,reason,name,note,site=0){
    rows.push({id:'coffer-'+route+'-'+base,route,base,reason,name,note,site});
  }
  for(const [base,legend] of Object.entries({charm:'Hermit’s Bead',talisman:'Lodestone',idol:'Tally Idol',effigy:'Reliquary Crown'})){
    const title=base[0].toUpperCase()+base.slice(1);
    add('deposit',base,'reserve',title+' · Full reserve','The Oracle’s pages fan out and close. The Relic stays in the pack.',56675);
    for(const [route,label] of [['withdraw','Contents'],['tile','Right-click'],['overflow','Recovery']]){
      add(route,base,'pack',title+' · '+label,'The pack draws shut. The stored Relic keeps its place.',56607);
    }
    add('seat',base,'board',title+' · Full Reliquary','The last lit cell closes. No Relic has been displaced.',56728);
    add('unseat',base,'pack',title+' · Return to full pack','The pack cinches on the equipped Relic. Its power stays on the board.',56607);
    add('return',base,'pack',title+' · Full return strip','The strip catches the attempt to send the equipped Relic back to a full pack.');
    add('copy',base,'duplicate',legend+' · Copy limit','A second impression meets its twin and pulls back. The first stays equipped.',56726);
    add('twin',base,'duplicate',legend+' · Aimed duplicate','The empty seat cannot accept a second copy of this Unique.');
    add('combat',base,'hot',title+' · Last blow','A hot seal bars the seat until combat subsides.');
    add('pursuit',base,'foe',title+' · Foe at hand','Closing jaws mark the seat. Nearby enemies prevent the change.');
    add('casting',base,'cast',title+' · Cast in progress','Woven light stays tied to the cast. The equipped Relic cannot be removed.');
    add('locker',base,'private',title+' · Personal locker','The private locker turns away account Relics. Store them with the Oracle.');
    if(base!=='charm'){
      add('rim',base,'edge',title+' · Reliquary edge','The shape overhangs the seat. The outer corner catches the attempted placement.');
      add('border',base,'edge',title+' · Reserve edge','The footprint cannot cross the edge of a storage page.');
      add('move',base,'edge',title+' · Moving in reserve','The stored piece keeps its cell when the new footprint overhangs the page.');
      add('bag',base,'edge',title+' · Pack edge','The stored piece is too large for this corner of the pack.');
    }
  }
  for(const base of ['ring','helmet','chest','boots']){
    const title={ring:'Coral ring',helmet:'Helm',chest:'Armour',boots:'Boots'}[base];
    add('store',base,'locker',title+' · Full locker','The locker shuts on a full grid. The item stays in the pack.',56660);
    add('take',base,'pack',title+' · Retrieve','The pack pulls shut at the locker control. No slot changes hands.',56654);
    add('lift',base,'pack',title+' · Right-click','A tight pack cord catches on the locker tile. Make room before retrieving it.',56654);
    add('reserve',base,'account',title+' · Relic pages','The Oracle accepts only Relics here. The ordinary piece springs back.');
    if(base!=='ring'){
      add('ledge',base,'edge',title+' · Locker edge','The private locker cannot fit this item at the bottom corner.');
      add('shift',base,'edge',title+' · Locker move','The packed shape overhangs the locker. The original position holds.');
      add('retrieve',base,'edge',title+' · Pack edge','The item cannot fit at this corner of the bag.');
    }
  }
  for(const change of ['disable','enable'])for(const reason of ['hot','foe','cast'])for(const when of ['late','early']){
    const title=(change==='enable'?'Awaken':'Silence')+' · '+({hot:'Recent combat',foe:'Enemy nearby',cast:'Casting'})[reason];
    add(change+'-'+when,reason,reason,title+(when==='early'?' · Already blocked':' · Interrupted'),
      'The seal catches on the toggle. The Reliquary keeps its current state and experience cost.',when==='late'?56586:0);
  }
  for(const base of ['talisman','idol','effigy']){
    add('exchange',base,'exchange','Charm for '+base+' · No return space','The return path folds closed. A larger Relic cannot fit in the vacated bag cell.');
  }
  return rows;
}
const modules={
 'engine/itemgen':'forgeItem itemGridSize','engine/accountReliquary':'bankRelic reconcileRelicStash',
 'engine/inventory':'bagBoard','engine/itemLimits':'uniqueContainerRefusal',
 'data/containers':'RELIQUARY','engine/containers':'containerBoard',
 'data/stashes':'RELIC_STASH IMMORTAL_STASH','data/itembases':'ITEM_BASES','engine/stash':'emptyStash'
};
const imports=Object.entries(modules).map(([from,keys])=>'import { '+keys.split(' ').map(k=>k+' as coffer_'+k).join(',')+' } from "./'+from+'";').join('\n');
const bindings=Object.values(modules).join(' ').split(' ').map(k=>k+':coffer_'+k).join(',');
exports.entry=require('./resonance-review.cjs').entry+'\n'+imports+'\nwindow.cofferReview={...window.resonanceReview,'+bindings+',roster:'+roster+'};';

async function stage(row,prior){
  const api=window.cofferReview,r=__game.renderer,ui=__game.ui,opt=__game.settings();
  const check=(ok,msg)=>{if(!ok)throw Error(row.id+' '+msg);};
  const restore=window.familyReview.seedGlobalRandom(312104);
  const saved=[ui.getWorld,ui.getAccount,opt.floatKinds,opt.noticeChannels,r.directorCinematic,r.worldOnly,r.baseZoom,r.directorFocus];
  const {route,base,reason,site}=row;
  const popup=!!site,toggle=route.includes('-'),early=route.endsWith('early');
  const inList=(...keys)=>keys.includes(route);
  const account=inList('deposit','withdraw','tile','overflow','border','move','bag','reserve');
  const locker=inList('store','take','lift','locker','ledge','shift','retrieve');
  const drag=!toggle&&!inList('deposit','withdraw','tile','overflow','seat','copy','unseat','store','take','lift');
  const field=['foe','hot','cast'].includes(reason);
  const w=api.makeSimWorld('warrior',53615),p=w.player,s=w.localSeat,m=s.meta,a=w.account;
  for(const rung of api.RELIQUARY.ladder)a.features.add(rung.feature);
  a.features.add(api.FEATURE.ORACLE_STONE);a.ledger.oracle_rescued=a.ledger.reliquary_lesson=1;
  if(locker)m.modeId='immortal';
  w.loadZone(field?'crossroads':'lastlight');p.level=80;p.invulnerable=true;
  w.actors=w.actors.filter(b=>b.team!=='enemy');
  if(!field){
    const place=w.stationAnchor('oracle');p.pos={x:place.pos.x,y:place.pos.y+48};p.tier=place.tier;
    check(w.canManageAccountRelics(s),'unreachable Oracle');
  }
  m.items=[];m.containers.reliquary=[];
  const bank=a.reliquary;
  bank.items=[];bank.carried=[];bank.seated=[];bank.enabled=!route.startsWith('enable');
  bank.stash=api.emptyStash(api.RELIC_STASH);
  if(locker)m.stash={items:[],layout:api.emptyStash(api.IMMORTAL_STASH)};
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
  const board=api.containerBoard(api.RELIQUARY);
  check(board&&board.cells===25,'missing board '+JSON.stringify(board));
  const forge=id=>api.forgeItem({baseId:id,ilvl:1,rarity:'magic',quality:.45});
  const legends={charm:'hermits_bead',talisman:'lodestone',idol:'tally_idol',effigy:'reliquary_crown'};
  const piece=()=>reason==='duplicate'?api.forgeItem({uniqueId:legends[base],ilvl:20,quality:1}):
    forge(legends[base]?'relic_'+base:base==='ring'?'ring_coral':base+'_armor');
  const it=toggle||reason==='exchange'?forge('relic_charm'):piece();
  check(it,'missing item '+base);
  const put=i=>{check(api.autoPlace(m.items,i),'no bag room');return i;};
  const fillPack=()=>{while(api.room(m.items)>0)put(forge('ring_coral'));};
  const own=i=>api.bankRelic(a,i,'course');
  const seated=(i,x=0,y=0)=>{
    own(i);bank.seated.push(i.relicKey);i.x=x;i.y=y;m.containers.reliquary.push(i);
  };
  const shelve=(i,x=0,y=0)=>{
    m.stash.items.push(i);m.stash.layout.cells[i.uid]={page:0,x,y};
  };
  if(toggle||inList('unseat','return','casting'))seated(it,1,1);
  else if(inList('withdraw','tile','overflow','move','bag')){
    if(route==='overflow')for(let i=0;i<24;i++)own(forge('relic_charm'));
    own(it);
  }else if(inList('take','lift','shift','retrieve'))shelve(it);
  else put(it);
  if(reason==='duplicate')seated(piece());
  if(reason==='exchange')seated(piece(),1,1);
  if(reason==='board')for(let x=0;x<5;x++)for(let y=0;y<5;y++)seated(forge('relic_charm'),x,y);
  if(reason==='pack'||reason==='exchange')fillPack();
  if(reason==='reserve')for(let i=0;i<24;i++)own(forge('relic_charm'));
  if(reason==='locker')for(let x=0;x<4;x++)for(let y=0;y<3;y++)shelve(forge('ring_coral'),x,y);
  api.reconcileRelicStash(a);w.recalcSeat(s);
  const [owner,template]=({
    56586:['reliquaryToggle','‹refusal›'],56607:['withdrawRelic'],56654:['personalStash'],56660:['personalStash'],
    56675:['relicStashMove'],56726:['seatAccountRelic','‹uniqueContainerRefusal(held, item)!›'],56728:['seatAccountRelic']
  })[site]??[];
  let line=popup?({pack:'No room in your pack.',locker:'No room in this personal locker.',
    reserve:'No room in the Relic stash. Make space or unlock another page in the Vault.',
    board:'No open seat. Return a Relic to your pack first.',duplicate:api.uniqueContainerRefusal(m.containers.reliquary,it)})[reason]:'';
  let foe;
  function deny(){
    if(reason==='hot')w.lastCombatAt=w.time;
    if(reason==='foe'){
      foe=w.createMonster('dire_wolf',1,'enemy');foe.tier=p.tier;
      foe.pos={x:p.pos.x+94,y:p.pos.y};w.actors.push(foe);
    }
    if(reason==='cast')p.casting={inst:p.skills.find(Boolean),mode:'cast',aim:{x:p.pos.x+100,y:p.pos.y},elapsed:0,total:2,held:false,baseMult:1};
    check(w.reliquaryRefusal(s),'missing field restriction');
    if(popup)line=w.reliquaryRefusal(s);
  }
  if(early)deny();
  // Do not carry an expanded list from a different test account.
  ui.oracleMenu.querySelectorAll('details[open]').forEach(el=>el.open=false);
  ui.relicStashPage=0;ui.oracleRelicQuery='';
  ui.openInventory(s.id);
  if(account||locker){ui.showOracle(s.id);ui.folio.front('oracle');}
  else if(!inList('seat','copy'))ui.containerPane.toggle('reliquary',s.id,'show');
  const tile=(kind)=>'[data-drag="'+kind+':'+it.uid+'"]';
  const cell=key=>'[data-drop="'+key+'"]';
  const origin=tile(inList('move','bag','tile')?'relicTile':inList('shift','retrieve','lift')?'personalStashTile':'gearItem');
  const selector=toggle?'[data-reliquary-toggle]':({
    deposit:'[data-relic-operation="store"][data-relic-uid="'+it.uid+'"]',
    withdraw:'[data-relic-operation="withdraw"][data-relic-uid="'+it.uid+'"]',
    overflow:'[data-relic-operation="withdraw"][data-relic-uid="'+it.uid+'"]',
    store:'[data-personal-stash-store="'+it.uid+'"]',take:'[data-personal-stash-take="'+it.uid+'"]',
    return:cell('containerUnseat:reliquary'),casting:cell('containerUnseat:reliquary'),
    twin:cell('containerCell:reliquary:2:2'),combat:cell('containerCell:reliquary:1:1'),pursuit:cell('containerCell:reliquary:1:1'),
    exchange:cell('containerCell:reliquary:1:1'),rim:cell('containerCell:reliquary:4:4'),
    locker:cell('personalStashCell:1:1'),reserve:cell('relicCell:0:1:1'),
    border:cell('relicCell:0:5:3'),move:cell('relicCell:0:5:3'),
    ledge:cell('personalStashCell:3:2'),shift:cell('personalStashCell:3:2'),
    bag:cell('bagCell:11:7'),retrieve:cell('bagCell:11:7')
  })[route]??origin;
  const button=()=>document.querySelector(selector);
  check(button()&&!!button().disabled===early,'missing '+selector+' '+button()?.disabled);
  const details=button().closest('details');if(details)details.open=true;
  const motion=ui.storageMotion,inkCanvas=()=>document.querySelector('canvas[data-storage-block]');
  const tiles=[],frames=[],ink=new Set(),calls=[],hit=5;
  let rect,lastImage,contact,initial,active=0;
  const speak=w.text.bind(w);
  w.text=(pt,msg,...args)=>{calls.push(msg);return speak(pt,msg,...args);};
  const state=()=>JSON.stringify([m.items.map(i=>[i.uid,i.x,i.y]),m.containers.reliquary.map(i=>[i.uid,i.x,i.y]),m.stash,bank]);
  const fire=(el,type,x,y)=>el.dispatchEvent(new PointerEvent(type,{bubbles:true,cancelable:true,button:0,buttons:type==='pointerup'?0:1,clientX:x,clientY:y,pointerId:1,pointerType:'mouse'}));
  api.live={
    rect(){
      document.getAnimations().forEach(a=>{if(a.effect?.getComputedTiming().iterations!==Infinity)try{a.finish();}catch{}});
      if(drag){
        const src=document.querySelector(origin);
        src.scrollIntoView({behavior:'instant',block:'nearest'});
        const b=src.getBoundingClientRect(),x=Math.round(b.left+9),y=Math.round(b.top+9);
        fire(src,'pointerdown',x,y);fire(src,'pointermove',x+14,y);
        check(api.carry(),'lift failed');
      }
      const t=button();
      t.scrollIntoView({block:'center',behavior:'instant'});
      const b=t.getBoundingClientRect();
      const x=Math.round(b.left+b.width/2),y=Math.round(b.top+b.height/2);
      check(b.width>0&&x>0&&x<innerWidth&&y>0&&y<innerHeight,'not visible '+[x,y]);
      contact=[x,y];
      if(drag){
        fire(t,'pointermove',x,y);
        const actual=document.elementFromPoint(x,y)?.closest('[data-drop]')?.dataset.drop;
        check(actual===t.dataset.drop,'wrong destination '+actual);
      }
      rect={width:480,height:222,x:Math.max(0,Math.min(innerWidth-480,x-(232))),y:Math.max(0,Math.min(innerHeight-222,y-110))};
      return rect;
    },
    click(){
      if(field&&!early)deny();
      calls.length=w.texts.length=w.notices.length=0;
      initial=state();
      const t=button();
      if(drag){fire(t,'pointerup',...contact);check(!api.carry(),'still dragging');}
      else if(inList('tile','lift'))t.dispatchEvent(new MouseEvent('contextmenu',{bubbles:true,button:2,clientX:contact[0],clientY:contact[1]}));
      else if(route==='unseat'){
        for(const type of ['pointerdown','pointerup'])t.dispatchEvent(new PointerEvent(type,{bubbles:true,cancelable:true,button:2,buttons:type==='pointerdown'?2:0,clientX:contact[0],clientY:contact[1],pointerId:1,pointerType:'mouse'}));
      }else if(inList('copy','seat'))t.dispatchEvent(new MouseEvent('dblclick',{bubbles:true,clientX:contact[0],clientY:contact[1]}));
      else {fire(t,'pointerdown',...contact);fire(t,'pointerup',...contact);t.click();}
      check(initial===state(),'storage changed on refusal');
      check(JSON.stringify(calls)===JSON.stringify(prior&&popup?[line]:[]),'wrong popup '+calls+' expected '+line);
      if(!prior){
        check(inkCanvas()&&!w.texts.length&&!w.notices.length,'missing feedback');
        check(inkCanvas().dataset.storageBlock===reason,'wrong mark '+inkCanvas().dataset.storageBlock);
      }
      if(reason==='cast')p.casting=null;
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
      const previousCaption=popup?line:early?'Unavailable control':drag?'Blocked landing preview':'No response';
      if(prior)return {original:cam.still('Original',previousCaption,tiles[11].tile),originalMotion:motion,pairing};
      const events=popup?[{file:'src/engine/world.ts',line:site}]:[];
      return {id:row.id,name:row.name,note:row.note,previousCaption,frames,defaultFrame:2,motion,pairing,
        recordedAt:events,archiveSites:events,...(popup?{archiveOwner:owner}:{}),relatedCaptions:popup?[line,template].filter(Boolean):[]};
    },
    checkRetry(){
      check(!inkCanvas()&&initial===state(),'rejection did not settle');
      if(toggle){
        if(foe)w.actors=w.actors.filter(b=>b!==foe);
        w.lastCombatAt=-999;ui.refreshInventory();
        const old=bank.enabled;button().click();
        check(bank.enabled!==old&&!inkCanvas(),'toggle retry');
      }
    },
    stop(){
      motion?.stop();ui.hideAll();
      [ui.getWorld,ui.getAccount,opt.floatKinds,opt.noticeChannels,r.directorCinematic,r.worldOnly]=saved;
      r.setBaseZoom(saved[6]);r.directorFocus=saved[7];restore();delete api.live;
    }
  };
}
exports.inspectBatches=require('./controller-capture.cjs').controllerCapture('coffer',stage,(row,take,base)=>{
  const {contact:before,...old}=base.pairing,{contact:after,...current}=take.pairing;
  assert.deepEqual(current,old,row.id+' different action');
  // The old extra line changes the scrollbar gutter on initial layout.
  // The camera centers the toggle, so check its contact inside both clips.
  const point=([x,y])=>[row.route.endsWith('-early')?x-Math.max(0,x-232):x,y];
  assert(point(before).every((v,i)=>Math.abs(point(after)[i]-v)<=1),row.id+' contact shifted '+[before,after]);
});

// The original build restores only the nine archived captions.
const originals=[
  [
    "    if (block) return this.blockStorage(seat, block, 'reliquaryToggle');",
    "    const refusal = this.reliquaryRefusal(seat);\n    if (refusal) { this.failNote(seat.actor, 'reliquaryToggle', refusal); return; }"
  ],
  [
    "    if (!fits) return this.blockStorage(seat, x === undefined ? 'pack' : 'cell', 'relicBag', item);",
    "    if (!fits) { this.failNote(seat.actor, 'relicBag', 'No room in your pack.'); return; }"
  ],
  [
    "      if (!fit) return this.blockStorage(seat, x === undefined ? 'pack' : 'cell', 'stash:' + uid, item);",
    "      if (!fit) { this.failNote(seat.actor, 'stash:' + uid, 'No room in your pack.'); return; }"
  ],
  [
    "      if (!plan) return this.blockStorage(seat, target ? 'cell' : 'locker', 'stash:' + uid, item);",
    "      if (!plan) { this.failNote(seat.actor, 'stash:' + uid, 'No room in this personal locker.'); return; }"
  ],
  [
    "    if (!plan) return this.blockStorage(seat, target ? 'cell' : 'reserve', 'stash:' + uid, item);",
    "    if (!plan) { this.failNote(seat.actor, 'stash:' + uid, 'No room in the Relic stash. Make space or unlock another page in the Vault.'); return; }"
  ],
  [
    "        this.blockStorage(seat, uniqueContainerRefusal(held, item) ? 'duplicate' : 'cell', landing.why ? 'seat:' + uid : undefined, item);",
    "        if (landing.why) this.failNote(seat.actor, 'seat:' + uid, landing.why);"
  ],
  [
    "      return this.blockStorage(seat, 'duplicate', 'seat:' + uid, item);",
    "      this.failNote(seat.actor, 'seat:' + uid, uniqueContainerRefusal(held, item)!); return;"
  ],
  [
    "      return this.blockStorage(seat, 'board', 'seat:' + uid, item);",
    "      this.failNote(seat.actor, 'seat:' + uid, 'No open seat. Return a Relic to your pack first.'); return;"
  ],
  [
    "    if (displaced && !bagged && !stashPlan) return this.blockStorage(seat, 'exchange', 'stash:' + uid, displaced);",
    "    if (displaced && !bagged && !stashPlan) { this.failNote(seat.actor, 'stash:' + uid, 'No room for the exchanged Relic in storage.'); return; }"
  ]
];
exports.buildPlugins=mode=>!mode.endsWith('-before')?[]:[{
  name:'original-storage-responses',enforce:'pre',
  transform(src,id){
    const path=id.replaceAll('\\','/');
    if(path.endsWith('/src/ui/reliquary.css'))return src.replace(/\.relic-refusal \{[^}]*\}/,'.relic-refusal { margin:8px 0 0; color:#e0b993; font:11px/1.5 Verdana,sans-serif; }');
    if(path.endsWith('/src/ui/stash.ts'))return src.replace(' data-relic-details="locker"','');
    if(path.endsWith('/src/ui/storageMotion.ts')){
      const point='// Paint the response at the live control.';
      assert(src.includes(point),'Storage motion drift');
      return src.replace(point,'return;');
    }
    if(!path.endsWith('/src/engine/world.ts'))return;
    src=src.replaceAll('\r\n','\n');
    for(const [now,old] of originals){
      assert.equal(src.split(now).length,2,'Storage gate drift '+now);
      src=src.replace(now,()=>old);
    }
    return src;
  }
}];

// The interface rejects two aimed transfers during preview. Exercise the
// underlying checks too, without presenting a direct call as a player clip.
if(require.main===module){
  const {bootSimEngine,makeSimWorld}=require('../src/sim/arena');
  bootSimEngine();
  const {RELIQUARY}=require('../src/data/containers');
  const {FEATURE}=require('../src/meta/account');
  const {RELIC_STASH}=require('../src/data/stashes');
  const {forgeItem}=require('../src/engine/itemgen');
  const {autoPlace}=require('../src/engine/inventory');
  const {relicReserve}=require('../src/engine/accountReliquary');
  const {gridBlock}=require('../src/engine/storageBlock');
  const w=makeSimWorld('warrior',26827),s=w.localSeat,m=s.meta;
  for(const rung of RELIQUARY.ladder)w.account.features.add(rung.feature);
  w.account.features.add(FEATURE.ORACLE_STONE);
  w.account.ledger.oracle_rescued=w.account.ledger.reliquary_lesson=1;
  w.loadZone('lastlight');w.player.pos={...w.stationAnchor('oracle').pos};
  w.player.level=80;w.lastCombatAt=-999;m.items=[];
  const add=params=>{
    const i=forgeItem({ilvl:20,...params});
    assert(i&&autoPlace(m.items,i));
    return i;
  };
  const first=add({uniqueId:'hermits_bead'}),second=add({uniqueId:'hermits_bead'});
  w.containerPlace(s,'reliquary',first.uid,0,0);
  const original=w.text;
  w.text=(_pos,msg)=>assert.fail('Unexpected popup '+msg);
  const reject=(kind,act)=>{
    const state=()=>JSON.stringify([w.account.reliquary,m.items,m.containers.reliquary]);
    const snapshot=state(),before=w.lastStorageBlock.get(s);
    act();
    assert.equal(snapshot,state());assert.notEqual(w.lastStorageBlock.get(s),before);
    assert.equal(w.lastStorageBlock.get(s)?.kind,kind);
  };
  try{
    reject('duplicate',()=>w.containerPlace(s,'reliquary',second.uid,2,2));
    w.containerPlace(s,'reliquary',second.uid,0,0);
    assert(m.containers.reliquary.includes(second)&&m.items.includes(first));
    const large=add({baseId:'relic_effigy',rarity:'magic'});
    w.containerPlace(s,'reliquary',large.uid,1,1);
    const {w:width,h:height}=RELIC_STASH.board;
    for(let n=0;n<width*height;n++){
      const charm=add({baseId:'relic_charm',rarity:'magic'});
      w.oracleRelic(s,charm.uid,'store');
    }
    const reserve=relicReserve(w.account);
    assert.equal(reserve.length,width*height);
    const exchange=()=>w.containerPlace(s,'reliquary',reserve[0].item.uid,1,1);
    reject('exchange',exchange);
    reject('exchange',exchange);
    // Open contiguous room and retry the very same exchange.
    for(const entry of reserve.slice(1))w.withdrawRelic(s,entry.item.uid);
    exchange();
    assert(m.containers.reliquary.includes(reserve[0].item));
    assert(relicReserve(w.account).some(e=>e.item===large));
    const size={w:2,h:3};
    assert.deepEqual(gridBlock(size,-1,-1,{w:4,h:3}).clip,{left:1,top:1,right:2,bottom:3});
    assert.deepEqual(gridBlock(size,3,2,{w:4,h:3}).clip,{left:0,top:0,right:1,bottom:1});
    assert.equal(gridBlock(size,1,0,{w:4,h:3}).kind,'cell');
  }finally{w.text=original;}
  console.log('Duplicate, valid replacement, full exchange, retry and directional footprints passed.');
}
