// Two views of a single transaction. The upper strip is the game camera.
// Below it is the live inventory (or bench) cropped about the actual socket.
const assert=require('node:assert/strict');
function roster(api){
  const rows=[];
  function add(id,name,slots,index,next,category='chest',worn=false){
    const preview=slots.length>api.socketCap(category);
    rows.push({id:'inlay-'+id.replaceAll('_','-'),name:(preview?'Preview · ':'')+name,
      slots,index,next,category,worn,preview,chisel:next===null});
  }
  for(const [i,v] of api.stones.entries()){
    add('set-'+v.id,'Inlay · '+v.name,[null],0,v.id,'chest',i%2===1);
    const next=api.stones[(i+1)%api.stones.length];
    add('spend-'+v.id,'Replace · '+v.name.split(',')[0]+' with '+next.name.split(',')[0],[v.id],0,next.id,'chest',i%2===0);
  }
  for(const [i,e] of api.words.entries()){
    const seq=e.sequence,k=seq.length-1,c=e.categories[0];
    add('awaken-'+e.id,'Awaken · '+e.name,[...seq.slice(0,k),null],k,seq[k],c,!!(i%2));
    add('break-'+e.id,'Break · '+e.name,seq,0,'orra',c,!(i%2));
  }
  add('chisel','Chisel · First socket',[],0,null);
  add('chisel-still','Chisel · Release Still Waters',['morren','kessa'],2,null);
  return rows;
}
function prepare(row,api,check){
  const {slots,category,next,index,worn,chisel,preview}=row;
  const w=api.makeSimWorld('warrior',12699),p=w.player,m=w.meta;
  w.account.features.add('salvage_station');w.loadZone('lastlight');
  const slab=w.stationAnchor('salvage');
  if(chisel){
    check(slab,'missing station');p.pos={x:slab.pos.x,y:slab.pos.y+55};p.tier=slab.tier;
    check(w.stationReach('salvage'),'station unreachable');
  }
  const item=api.forgeItem({baseId:category+'_armor',ilvl:1,rarity:'common',quality:.62,sockets:slots.length});
  check(item&&(item.sockets?.length??0)===Math.min(slots.length,api.socketCap(category)),'bad base');
  // Explicit non-droppable fixtures for the seven recorded words above
  // the category caps. The game configuration is never modified.
  if(slots.length)item.sockets=[...slots];
  m.items=[];m.equipped={};m.vestiges=Object.fromEntries(api.stones.map(v=>[v.id,3]));
  if(worn)m.equipped[category]=item;
  else{item.x=5;item.y=2;m.items.push(item);}
  w.recalcSeat(w.localSeat);
  // Let the room and player settle before the two matched takes.
  for(let i=0;i<28;i++)w.update(1/60);
  m.essences[api.cost.essence]=100;
  const calls=[],normal=w.text.bind(w);
  w.text=(pos,msg,...args)=>{calls.push(msg);return normal(pos,msg,...args);};
  w.flashes=[];w.texts=[];w.notices=[];
  const stem=slots[index],out=[...slots];out[index]=next;
  const old=api.epitaphFor(item.rarity,category,slots),word=api.epitaphFor(item.rarity,category,out);
  const captions=[];
  if(stem)captions.push(api.byId[stem].glyph+' '+api.byId[stem].name+' crumbles away');
  if(next)captions.push(api.byId[next].glyph+' inlaid');
  if(word)captions.push('✦ the '+word.name+' awakens on '+item.name);
  if(chisel)captions.push('a socket opens in the steel');
  function verify(before){
    check(JSON.stringify(item.sockets)===JSON.stringify(out),'socket did not land '+JSON.stringify(item.sockets));
    if(next)check(m.vestiges[next]===2,'spend');
    if(stem)check(m.vestiges[stem]===3,'overwritten stone refunded');
    if(chisel)check(item.craftedSockets===1&&m.essences[api.cost.essence]===100-api.cost.count,'bench spend');
    check(calls.length===(before?captions.length:0)&&captions.every(c=>calls.includes(c)===before),'old text '+JSON.stringify(calls));
    if(!before){
      const cue=w.lastInlay.get(w.localSeat);
      check(cue?.uid===item.uid&&cue.index===index&&cue.previous===(stem??null)&&cue.next===next,'inlay attribution');
      check(cue.ended===(old?.id??null)&&cue.began===(word?.id??null),'word attribution');
    }
  }
  const place=chisel?'The bench':worn?'The equipped piece':'The bag';
  const label=old?'The old Epitaph fractures before the change settles.':word?'The final stone draws the whole Epitaph together.':
    stem?'The old carving breaks apart before its replacement lands.':chisel?'The chisel cuts a new empty seat.':'The carving forms and settles into its socket.';
  const note=(preview?'Test gear above the current '+category+' socket cap. ':'')+place+' is shown below the field view. '+label;
  return {w,p,item,calls,verify,captions,note};
}
exports.entry=require('./ascent-review.cjs').entry+`
import { VESTIGE_LIST as stonesIA, EPITAPH_LIST as wordsIA, VESTIGES as lookupIA, epitaphFor as matchIA } from './data/vestiges';
import { forgeItem as mintIA } from './engine/itemgen';
import { socketCap as maxIA } from './engine/items';
import { CRAFT_CFG as costIA } from './engine/crafting';
window.inlayReview={makeSimWorld:window.familyReview.makeSimWorld,stones:stonesIA,words:wordsIA,byId:lookupIA,forgeItem:mintIA,
  cost:costIA.socketCost,socketCap:maxIA,epitaphFor:matchIA,roster:${roster.toString()},prepare:${prepare.toString()}};
`;

// Drive the same request and DOM refresh as a normal drag or bench click.
function stage(row,prior){
  const api=window.inlayReview,r=__game.renderer,ui=__game.ui,opt=__game.settings();
  const check=(ok,msg)=>{if(!ok)throw Error(row.id+' '+msg);};
  const restore=window.familyReview.seedGlobalRandom(12699);
  const saved=[ui.getWorld,ui.getAccount,opt.floatKinds,opt.noticeChannels,r.directorFocus,r.directorCinematic,r.worldOnly,r.baseZoom];
  const f=api.prepare(row,api,check),{w,p,item}=f;
  ui.getWorld=()=>w;ui.getAccount=()=>w.account;
  opt.floatKinds=Object.fromEntries(window.popupBatch.floatKinds().map(k=>[k.id,prior]));
  opt.noticeChannels=Object.fromEntries(['world','events','war','civic'].map(k=>[k,prior]));
  r.directorCinematic=false;r.worldOnly=true;r.setBaseZoom(1.3);
  const cam=window.pairedCombat.camera(w,r,prior,480,106,true);
  const focus={x:p.pos.x,y:p.pos.y-31};
  const draw=i=>{
    const reset=window.familyReview.seedGlobalRandom(57213+i);
    try{return cam.render(focus,480);}finally{reset();}
  };
  // Warm both the simulation and the renderer. A zero-delta render doesn't
  // uncover the interior or the hero from behind the room veil.
  for(let i=0;i<7;i++){
    for(let j=0;j<5;j++)w.update(1/60);
    draw(0);
  }
  if(row.chisel){
    ui.salvageTab='craft';ui.craftTargetUid=item.uid;ui.showSalvage();ui.refreshSalvage();
  }else ui.toggleInventory();
  function anchor(){
    const panel=row.chisel?ui.salvageMenu:ui.inventory;
    const node=panel.querySelector(row.chisel?'[data-chisel="'+item.uid+'"]':'[data-sock="'+item.uid+':'+row.index+'"]');
    const b=node?.getBoundingClientRect();
    check(b?.width>0&&b.height>0,'target not visible '+JSON.stringify(b)+' '+panel.className);
    return {x:Math.round(b.left+b.width/2),y:Math.round(b.top+b.height/2)};
  }
  function act(){
    if(row.chisel)ui.salvageMenu.querySelector('[data-chisel="'+item.uid+'"]').click();
    else ui.socketVestige(item.uid,row.index,row.next);
    f.verify(prior);
    return anchor();
  }
  const events=[];
  if(row.slots[row.index])events.push(57121);
  if(row.next)events.push(57123);
  if(row.id.startsWith('inlay-awaken-'))events.push(57128);
  if(row.chisel)events.push(57158);
  api.live={...f,events,motion:ui.inlayMotion,selector:'canvas[data-inlay-motion]',
    match:{slots:row.slots,index:row.index,next:row.next},cam,focus,draw,check,prior,row,anchor,act,stop(){
    ui.inlayMotion?.stop();ui.hideAll();
    [ui.getWorld,ui.getAccount,opt.floatKinds,opt.noticeChannels,r.directorFocus,r.directorCinematic,r.worldOnly]=saved;
    r.setBaseZoom(saved[7]);restore();delete api.live;
  }};
  return anchor();
}
// Archive entries for dynamic text have placeholder spellings. Link all four
// sources to the individual takes while keeping their actual captions searchable.
function describeTake(value) {
  const aliases=new Map([
    [57121,' ‹old?.name ?? replaced› crumbles away'],
    [57123,'‹def.glyph› inlaid'],
    [57128,'✦ the ‹epi.name› awakens on ‹item.name›'],
  ]);
  value.relatedCaptions=[...new Set([...value.relatedCaptions,...value.archiveSites.map(s=>aliases.get(s.line)).filter(Boolean)])];
  const old=value.archiveSites.some(s=>s.line===57121)||value.id==='inlay-chisel-still';
  const word=value.archiveSites.some(s=>s.line===57128);
  value.defaultFrame=word?2:1;
  const labels=old?['Before','Fracture','Replacement','Settling','Settled']:
    word?['Before','Final stone','Awakening','Resonance','Settled']:
    ['Before',value.id==='inlay-chisel'?'Strike':'Carving','Seating','Release','Settled'];
  if(value.id==='inlay-chisel-still')labels[2]='Strike';
  value.frames.forEach((f,i)=>{f.title=labels[i];});
  return value;
}
exports.describeTake=describeTake;
exports.inspectBatches=require('./panel-comparison.cjs').panelComparison('inlay',stage,describeTake);

// Reproduce the four old calls only inside the in-memory comparison build.
// Fail on drift instead of quietly recording a different "before".
const original=[
  [
    "import { VESTIGES } from '../data/vestiges';\nimport { inlayReceipt, type InlayReceipt } from './inlay';",
    "import { epitaphFor, VESTIGES } from '../data/vestiges';"
  ],
  [
    "    const previous = item.sockets.slice();\n    m.vestiges[vestigeId] -= 1;\n    item.sockets[socketIdx] = vestigeId;\n    this.lastInlay.set(seat, inlayReceipt(item, socketIdx, previous, () => rand(-10, 10)));\n",
    "    const replaced = item.sockets[socketIdx];\n    m.vestiges[vestigeId] -= 1;\n    item.sockets[socketIdx] = vestigeId;\n    if (replaced) {\n      const old = VESTIGES[replaced];\n      this.text(seat.actor.pos, `${old?.glyph ?? ''} ${old?.name ?? replaced} crumbles away`, '#8a8678', 12);\n    }\n    this.text(seat.actor.pos, `${def.glyph} inlaid`, def.color, 13);\n    // The WORD may have just completed — announce an awakened epitaph.\n    const base = ITEM_BASES[item.baseId];\n    const epi = base ? epitaphFor(item.rarity, base.category, item.sockets) : null;\n    if (epi) {\n      this.text(vec(seat.actor.pos.x, seat.actor.pos.y - 26),\n        `✦ the ${epi.name} awakens on ${item.name}`, '#ffd700', 15);\n    }\n"
  ],
  [
    "    const previous = item.sockets ?? [];\n    item.sockets = [...previous, null];\n    item.craftedSockets = (item.craftedSockets ?? 0) + 1;\n    if (wornSlot) this.recalcSeat(seat);\n    this.lastInlay.set(seat, inlayReceipt(item, previous.length, previous, () => rand(-10, 10)));\n",
    "    item.sockets = [...(item.sockets ?? []), null];\n    item.craftedSockets = (item.craftedSockets ?? 0) + 1;\n    if (wornSlot) this.recalcSeat(seat);\n    this.text(seat.actor.pos, 'a socket opens in the steel', '#b06bd4', 13);\n"
  ]
];
exports.buildPlugins=mode=>mode.endsWith('-before')?[{
  name:'inlay-original',enforce:'pre',
  transform(src,id){
    if(!id.replaceAll('\\','/').endsWith('/src/engine/world.ts'))return;
    src=src.replaceAll('\r\n','\n');
    for(const [now,old] of original){
      if(src.split(now).length!==2)throw Error('Inlay baseline drift');
      src=src.replace(now,()=>old);
    }
    return src;
  }
}]:[];

if (require.main===module) {
  const {bootSimEngine,makeSimWorld}=require('../src/sim/arena');
  const {seedGlobalRandom}=require('../src/sim/rng');
  bootSimEngine();
  const {VESTIGES:byId,VESTIGE_LIST:stones,EPITAPH_LIST:words,epitaphFor}=require('../src/data/vestiges');
  const {forgeItem}=require('../src/engine/itemgen');
  const {socketCap}=require('../src/engine/items');
  const {CRAFT_CFG}=require('../src/engine/crafting');
  const {inlayReceipt}=require('../src/engine/inlay');
  const {stoneCarvings,wordCarvings,paintInlay,inlayLifetime}=require('../src/render/vis/inlayArt');
  const api={byId,stones,words,epitaphFor,forgeItem,socketCap,cost:CRAFT_CFG.socketCost,makeSimWorld};
  const rows=roster(api);
  assert.equal(rows.length,new Set(rows.map(r=>r.id)).size);
  for(const [defs,art] of [[stones,stoneCarvings],[words,wordCarvings]]) {
    assert.deepEqual(Object.keys(art).sort(),defs.map(v=>v.id).sort());
    assert.equal(new Set(Object.values(art)).size,defs.length);
  }
  // Exercise the two screen-edge orientations and reduced motion as well as
  // the full-size recording. Detect invalid paths and unbalanced canvas state.
  let depth=0,paths=0;
  const c=new Proxy({
    globalAlpha:1,save(){depth++;},restore(){assert.ok(--depth>=0);},
    createRadialGradient(){return {addColorStop(){}};}
  },{get(obj,key){return obj[key]??((...args)=>{
    for(const a of args)if(typeof a==='number')assert.ok(Number.isFinite(a),key);
    if(key==='ellipse')assert.ok(args[2]>=0&&args[3]>=0);
    if(key==='fill')paths++;
  });}});
  for(const row of rows) {
    const restore=seedGlobalRandom(12699);
    try{
      const f=prepare(row,api,assert.ok),{w,item}=f;
      const seat=w.localSeat,uid=item.uid;
      const write=()=>w.requestMeta(row.chisel?{t:'craftSocket',uid}:
        {t:'socketVestige',uid,socket:row.index,vestigeId:row.next});
      write();f.verify(false);
      const cue=w.lastInlay.get(seat);
      let draws=0;
      inlayReceipt(item,row.index,row.slots,()=>++draws);
      assert.equal(draws,f.captions.length,row.id+' jitter');
      for(const quiet of [false,true])for(const below of [false,true]){
        paths=0;
        for(let ms=0;ms<=2200;ms+=50){
          c.globalAlpha=1;
          const before=paths;
          paintInlay(c,cue,ms,below?6:130,below?9:87,below,quiet);
          assert.equal(depth,0,row.id);
          if(ms===0||ms>=inlayLifetime(cue))assert.equal(paths,before);
        }
        assert.ok(paths>100,row.id);
      }
      if(!row.chisel){
        const stock=seat.meta.vestiges;
        stock[row.next]=0;write();
        assert.equal(w.lastInlay.get(seat),cue);
        stock[row.next]=1;
        w.socketVestige(seat,uid,item.sockets.length,row.next);
        assert.equal(stock[row.next],1);
        write();
        const repeat=w.lastInlay.get(seat);
        assert.notEqual(repeat,cue);
        assert.equal(repeat.began,null);assert.equal(repeat.ended,null);
        assert.equal(stock[row.next],0);
        if(cue.began){
          const rare=inlayReceipt({...item,rarity:'rare'},row.index,row.slots,()=>0);
          assert.equal(rare.began,null);
        }
      }else{
        seat.meta.essences[api.cost.essence]=0;write();
        assert.equal(w.lastInlay.get(seat),cue);
      }
    }finally{restore();}
  }
  console.log(rows.length+' actions verified including '+rows.filter(r=>r.preview).length+' over-cap previews.');
}
