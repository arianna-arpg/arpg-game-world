// Native Recall pane, a real seat, live intents and the original field camera.
// Run through debuff-coverage.cjs --unveil-before, then --unveil-after.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const modules={'sim/arena':['makeSimWorld'],'engine/memories':['makeMemoryItem','MEMORY_CFG','memoryFacets'],
  'engine/inventory':['autoPlace'],'engine/gemitems':['makeSupportGemItem','freeCellCount'],
  'data/supports':['SUPPORTS'],'data/skills':['SKILLS'],'engine/skills':['SKILL_RARITIES']};
function roster(api){
  const cases=[],facets=api.memoryFacets();
  function add(action,lane,label,note,extra={}){
    cases.push({id:'unveil-'+action+'-'+lane,action,lane,name:'Recall · '+label,note,...extra});
  }
  const runs={
    sealed:['Ground sealed','A portcullis falls over Recall. The ground forbids a grant and the entire pouch stays intact.'],
    full:['Inventory full','A wisp rebounds from the packed bag on Recall. Nothing is spent.'],
    pause:['Wait for space','The packed satchel and twin pause bars stay visible. Stop remains available.'],
    ward:['Wait for spoils','A barred arch and pause bars hold the queue while spoils are sealed.'],
    resume:['Space restored','A cell opens. The waiting batch resumes on its own and uses the retiring pouch’s cell for the final grant.'],
    lift:['Seal lifted','The seal clears and the source portrait stirs. The queue starts moving without a second click.'],
    stall:['Last free cell','The first grant lands, then a wisp rebounds from the packed bag. Nothing else is spent.'],
    stop:['Stop midway','The impressions settle over the last source. Unopened Memories stay in the pouch.'],
    finish:['Open all','A stream of impressions turns over the source portrait until its final Memory comes into focus.'],
    one:['Recall one','Fleeting impressions turn over the source portrait, slow and resolve into the Art or Inscription you received.'],
    retire:['Retiring pouch','Even with no empty cells, the final Memory can open. Its reward takes the vacated space.'],
    change:['Seal then full pack','As the ward lifts, the full pack takes its place. Both gates must clear before another Memory can open.'],
  };
  for(const [action,[label,note]] of Object.entries(runs)){
    for(const f of [{id:'rough',label:'Rough'},...facets]){
      add(action,f.id,label+' / '+f.label,note,{facet:f.id==='rough'?null:f.id});
    }
  }
  add('absent','preformed','Missing facet','An uncommitted request leaves all three facets available. A facet must be chosen before either action can proceed.');
  add('invalid','preformed','Stale facet','A stale choice can no longer arm a recall. The cards clear their selection and Recall waits for a valid facet.');
  for(const [i,f] of facets.entries()){
    add('choose',f.id,'Commit / '+f.label,'Light traces the selected card from its sign to the far edge. The border stays lit.',{facet:f.id});
    add('switch',f.id,'Change to '+f.label,'Light sweeps the new facet button and the previous border dims. No Memory is spent.',{facet:f.id,from:facets[(i+1)%facets.length].id});
  }
  for(const [i,[r,t]] of Object.entries(api.SKILL_RARITIES).entries()){
    const id=['cleave','firebolt','frost_storm','piercing_arrow'][i];
    add('art',r,t.label+' / '+api.SKILLS[id].name,'The promised Art forms directly over its source, with the glow of its rarity. The socket lights match its '+t.sockets+' available socket'+(t.sockets===1?'':'s')+'.',{pin:{k:'skill',id,r}});
  }
  for(const id of ['arcing','building_rhythm','chambered_casting','ravening','skewering_blows','envenomed_tips']){
    add('inscription',id.replaceAll('_','-'),'Inscription / '+api.SUPPORTS[id].name,'The promised Inscription emerges directly from its source in its own colors. It carries no Art socket lights.',{pin:{k:'support',id}});
  }
  add('one','second-source','Intelligence / second source','Only the Rift Imp stirs when you recall its last Memory. The Shambling Zombie above it stays ready.',{facet:'intelligence',sources:2,index:1});
  add('finish','two-sources','Open all / two sources','The first portrait resolves as the next starts turning. Each group keeps its own last Art.',{facet:'dexterity',sources:2});
  return cases;
}
const imports=Object.entries(modules).map(([file,keys])=>'import { '+keys.map(k=>k+' as unveil_'+k).join(',')+' } from "./'+file+'";').join('\n');
const bindings=Object.values(modules).flat().map(k=>k+':unveil_'+k).join(',');
exports.entry=require('./ascent-review.cjs').entry+'\n'+imports+'\nwindow.unveil={'+bindings+',roster:'+roster.toString()+'};';

function stage(row,prior){
  const api=window.unveil,ui=__game.ui,opt=__game.settings(),r=__game.renderer;
  const check=(ok,msg)=>{if(!ok)throw Error(row.id+' '+msg);};
  const saved=[ui.getWorld,ui.getAccount,opt.floatKinds,opt.noticeChannels,r.directorFocus,r.worldOnly,r.baseZoom];
  const restore=window.familyReview.seedGlobalRandom(50119);
  const {action:a,facet,pin}=row,has=(...actions)=>actions.includes(a);
  const w=api.makeSimWorld('warrior',50119),s=w.localSeat,p=w.player,m=s.meta;
  w.loadZone('crossroads');w.loadZone('lastlight');
  p.invulnerable=true;w.classClaimNextAt=w.omenNextAt=1e8;w.bountyGate.consume();
  for(let i=0;i<12;i++)w.update(1/60);
  ui.getWorld=()=>w;ui.getAccount=()=>w.account;
  opt.floatKinds=Object.fromEntries(window.popupBatch.floatKinds().map(k=>[k.id,prior]));
  opt.noticeChannels=Object.fromEntries(['world','events','war','civic'].map(k=>[k,prior]));
  r.worldOnly=true;r.setBaseZoom(1.3);
  const focus={x:p.pos.x,y:p.pos.y-17},cam=window.pairedCombat.camera(w,r,prior,480,82,true);
  const draw=i=>{
    const revert=window.familyReview.seedGlobalRandom(400+i);
    try{return cam.render(focus,400);}finally{revert();}
  };
  for(let i=0;i<4;i++)draw(0);
  m.items=[];
  const n=has('retire')?1:has('stop','finish','lift')?9:has('resume')?4:3;
  const units=Array.from({length:n},(_,i)=>({d:'zombie',s:710+i,...(pin?{g:pin}:{})}));
  if(row.sources===2)for(const unit of units.slice(a==='one'?2:4))unit.d='imp';
  if(row.mixed){
    units[0].g={k:'skill',id:'cleave',r:'rare'};
    units[1].g={k:'support',id:'arcing'};
  }
  const pouch=api.makeMemoryItem(facet||has('absent','invalid')?'preformed':'rough',units);
  check(api.autoPlace(m.items,pouch),'pouch placement');
  const full=()=>{
    while(api.freeCellCount(m.items))check(api.autoPlace(m.items,api.makeSupportGemItem({def:api.SUPPORTS.arcing,level:1})),'filler');
  };
  const original=w.zone;
  const seal=()=>{w.zone={...original,spoils:'none'};};
  if(has('pause','resume','stall','retire','change'))full();
  if(has('stall'))m.items.pop();
  if(has('ward','lift','change'))seal();
  const menu=ui.recallMenu,button=key=>menu.querySelector('[data-mem-'+key+']');
  const pick=id=>menu.querySelector('[data-mem-facet="'+id+'"]').click();
  const hit=5;
  const height=row.sources===2?365:facet||has('absent','invalid')?310:250;
  let now=performance.now(),expected=0;
  const clock=Object.getOwnPropertyDescriptor(performance,'now');
  Object.defineProperty(performance,'now',{value:()=>now,configurable:true});
  ui.showRecall(pouch.uid,s.id);ui.folioSync();
  if(row.from)pick(row.from);
  else if(facet&&!has('choose'))pick(facet);
  else if(has('absent','invalid'))pick(api.memoryFacets()[0].id);
  const all=button('all'),manual=menu.querySelectorAll('[data-mem-recall]')[row.index??0];
  now+=2000;ui.syncRecall();
  check(manual&&all&&!menu.classList.contains('hidden'),'missing controls');
  const key=({sealed:'sealed',full:'noRoom',absent:'noFacet',invalid:'noFacet'})[a];
  const caption=key&&api.MEMORY_CFG.strings[key];
  const clicks=[],grants=[],ink=new Set(),states=new Set(),tiles=[],frames=[];
  const meta=w.requestMeta.bind(w);
  w.requestMeta=intent=>{
    if(intent.t==='recallMemory')clicks.push(intent);
    meta(intent);
    if(intent.t==='recallMemory'&&w.memoryRecallLast){
      const {kind,id,rarity,itemUid}=w.memoryRecallLast;
      check(m.items.some(i=>i.uid===itemUid&&i.gem),'missing reward');
      grants.push({kind,id,rarity});
    }
  };
  w.texts.length=0;
  const pre=JSON.stringify(pouch.mem);
  function step(i){
    now+=50;
    if(i===hit){
      // A row armed before a change of ground, capacity or valid choice can
      // still send its old intent. Exercise the real guard without enabling
      // a disabled control or letting a refused batch consume a Memory.
      if(a==='sealed')seal();
      if(a==='full')full();
      if(has('absent','invalid'))ui.recallFacet=a==='invalid'?'vitality':null;
      if(has('choose','switch'))pick(facet);
      else if(key||has('one','retire','art','inscription')){
        check(!manual.disabled,'manual disabled');manual.click();expected=key?0:1;
      }else{
        check(!all.disabled,'Open all disabled');all.click();
        expected=has('pause','ward','change')?0:a==='stall'?1:a==='stop'?4:n;
      }
    }
    if(i===hit+11&&a==='stop')all.click();
    if(i===hit+14){
      if(a==='resume')m.items.splice(1,n-1);
      if(has('lift','change'))w.zone=original;
    }
    ui.syncRecall();
    if(!prior){
      states.add(menu.dataset.recallPhase);
      check(!menu.querySelector('.recall-toolbar canvas'),'header animation');
      const painted=(c,anchor)=>{
        check(c&&anchor&&c.isConnected,'missing cue');
        const b=c.getBoundingClientRect(),p=anchor.getBoundingClientRect();
        check(b.width&&Math.abs(b.left+b.right-p.left-p.right)<3&&Math.abs(b.top+b.bottom-p.top-p.bottom)<3,'misplaced cue');
        check(c.getContext('2d').getImageData(0,0,c.width,c.height).data.some((v,j)=>j%4===3&&v>32),'empty cue');
      };
      if(i===hit+6&&has('choose','switch')){
        const card=menu.querySelector('[data-mem-facet][aria-pressed=true]');
        check(card?.dataset.memFacet===facet&&menu.querySelectorAll('[data-mem-facet] canvas').length===1,'wrong card');
        painted(card.querySelector('canvas'),card);
      }
      if(i===hit+13&&has('sealed','full','pause','ward','stall','change','resume','lift')){
        painted(menu.querySelector('[data-recall-block]'),button('recall'));
      }
      if(!row.mixed&&i===hit+8&&has('one','retire','art','inscription','finish','stop')){
        const c=menu.querySelector('canvas[data-recall-echo]:not([data-recall-echo=""])');
        check(c?.parentElement.dataset.recallSource===manual.dataset.memRecall,'wrong source');
        if(row.sources===2)check(menu.querySelectorAll('canvas[data-recall-echo]:not([data-recall-echo=""])').length===1,'two portraits for one click');
        check(c.dataset.recallEcho===(pin?'resolved':has('finish','stop')?'rolling':'recalling'),'wrong reveal');
        painted(c,c.parentElement);
      }
      if(i===hit+21&&row.sources===2&&a==='finish'){
        const first=menu.querySelector('[data-recall-source="zombie"]');
        const next=menu.querySelector('[data-recall-source="imp"]');
        check(first.getBoundingClientRect().top<next.getBoundingClientRect().top,'rows moved');
        painted(first.querySelector('[data-recall-echo=resolved]'),first);
        painted(next.querySelector('[data-recall-echo=rolling]'),next);
      }
      if(i===hit+21&&has('one','retire','art','inscription')){
        const c=menu.querySelector('canvas[data-recall-echo=resolved]');
        painted(c,c?.parentElement);
      }
      check(!w.texts.some(t=>Object.values(api.MEMORY_CFG.strings).includes(t.text)),'leaked field text');
      check(!Object.values(opt.floatKinds).some(Boolean)&&!Object.values(opt.noticeChannels).some(Boolean),'text enabled');
    }
    check(button('all')===all,'replaced Stop control');
    if(i===hit+10&&has('resume','lift','pause','ward','change'))check(ui.recallBatch.paused&&clicks.length===0,'spent during pause');
    if(i===hit+1&&key&&!prior)check(button('recall').disabled,'stale choice still armed');
  }
  async function collect(i,src){
    const img=new Image();img.src=src;await img.decode();
    const tile=document.createElement('canvas');tile.width=480;tile.height=height+84;
    const g=tile.getContext('2d'),strip=draw(i);
    if(prior&&caption&&i>=hit){
      const ctx=strip.getContext('2d'),reader=Object.create(r);reader.ctx=ctx;
      const ff=ctx.fillText;ctx.fillText=function(str,...args){ink.add(str);return ff.call(this,str,...args);};
      ctx.save();ctx.translate(240-focus.x,45-focus.y);
      try{reader.drawTexts({...w,player:p,texts:w.texts.filter(t=>t.text===caption)});}
      finally{ctx.restore();ctx.fillText=ff;}
    }
    g.drawImage(strip,0,0);g.fillStyle='#b18a50';g.fillRect(0,82,480,2);
    g.drawImage(img,0,84,480,height);tiles.push({tile});
    if([4,11,18,28,49].includes(i))frames.push(cam.still(['Before','Contact','Response','Settling','Result'][frames.length],row.note,tile));
    for(let j=0;j<3;j++)w.update(1/60);
  }
  function finish(){
    const left=w.memoryRecallView(s,pouch.uid)?.total??0;
    check(grants.length===expected&&left===n-expected,'wrong grant count '+grants.length+' of '+expected+' left '+left);
    check(clicks.length===expected+(key?1:0),'unexpected intents '+clicks.length);
    if(!expected)check(JSON.stringify(pouch.mem)===pre,'pouch changed');
    if(pin)check(grants[0].id===pin.id&&grants[0].rarity===pin.r,'pin changed');
    if(facet&&expected)check(clicks.every(i=>i.facet===facet)&&grants.every(g=>g.kind==='skill'),'facet changed');
    if(a==='retire'||a==='resume')check(api.freeCellCount(m.items)===0,'retirement space');
    if(has('stall','pause','ward','change'))check(ui.recallBatch.paused,'pause lost');
    else check(!ui.recallBatch.active,'unexpected active batch');
    if(caption&&prior)check(ink.has(caption),'original caption missing');
    if(!prior){
      const end=menu.dataset.recallPhase;
      const wanted=key??(has('ward')?'sealed':has('stall','pause','change')?'noRoom':has('stop')?'stop':has('choose','switch')?'facet':'reveal');
      check(end===wanted,'expected '+wanted+', saw '+[...states]);
      if(has('finish','lift','resume','stop'))check(states.has('flow'),'no stream');
      if(a==='change')check(states.has('sealed'),'missing bars');
      if(end==='reveal'){
        const results=[...menu.querySelectorAll('[data-recall-result]')];
        check(results.length===(a==='finish'&&row.sources===2?2:1)&&results.every(el=>el.style.visibility==='visible'),'missing result');
      }
    }
    const motion=window.pairedCombat.camera(w,r,prior,480,height+84).pack(tiles,[{label:row.name,seconds:hit/20}]);
    const pairing={left,grants,zone:w.zone.id,clicks:clicks.map(({dropper,facet})=>({dropper,facet}))};
    if(prior)return {original:cam.still('Original',caption||row.name,tiles[hit+2].tile),originalMotion:motion,pairing};
    const sites=key?[{file:'src/engine/world.ts',line:{sealed:56377,noRoom:56382,noFacet:56373}[key]}]:[];
    return {id:row.id,name:row.name,previousCaption:caption||'Recall panel',relatedCaptions:[],note:row.note,frames,
      defaultFrame:has('switch','choose')?1:has('resume','lift','finish','stop','one','retire')?3:2,recordedAt:sites,archiveSites:sites,...(key?{archiveOwner:'recallMemory'}:{}),motion,pairing};
  }
  api.live={step,collect,finish,rect(){
    const b=menu.getBoundingClientRect();check(b.width>260,'panel hidden');
    return {x:Math.round(b.left+b.width/2-240),y:Math.round(b.top),width:480,height};
  },close(){
    ui.hideAll();
    if(clock)Object.defineProperty(performance,'now',clock);else delete performance.now;
    [ui.getWorld,ui.getAccount,opt.floatKinds,opt.noticeChannels,r.directorFocus,r.worldOnly]=saved;
    r.setBaseZoom(saved[6]);restore();delete api.live;
  }};
}
exports.inspectBatches=async(win,dir,refresh)=>{
  const prior=process.argv.includes('--unveil-before'),out=path.join(dir,'combat-popup-review');
  const run=async(fn,...args)=>{
    const result=await win.webContents.executeJavaScript('(async()=>{try{return {value:await ('+fn.toString()+')(...'+JSON.stringify(args)+')}}catch(e){return {error:e.stack}}})()');
    if(result.error)throw Error(result.error);
    return result.value;
  };
  await win.webContents.executeJavaScript("__game.hydrated().then(()=>{window.requestAnimationFrame=()=>0;__game.account().ledger.prologue_lived=1;__game.devStartRun('warrior');__game.ui.hideAll();__game.step(90);__game.hold(true);})");
  const rows=await run(()=>window.unveil.roster(window.unveil));
  // Exercise the quiet presentation and a narrow, explicitly placed panel.
  // Restore the visible pane before sampling the normal animation.
  if(!prior&&process.env.RECALL_COMPACT==='1'){
    const demo=rows.find(r=>r.id==='unveil-finish-intelligence');
    try{
      await run(stage,demo,false);
      await run(()=>{
        const api=window.unveil.live,ui=__game.ui,m=ui.recallMenu;
        const query=window.matchMedia,style=m.style.cssText;
        const check=(v,msg)=>{if(!v)throw Error(msg);};
        try{
          window.matchMedia=key=>key.includes('reduced-motion')?{matches:true}:query.call(window,key);
          m.style.setProperty('width','240px','important');
          api.step(5);
          const c=m.querySelector('canvas[data-recall-echo]'),btn=m.querySelector('[data-mem-all]');
          check(m.dataset.recallPhase==='flow'&&ui.recallMotion.quiet,'quiet mode');
          const first=c.toDataURL(),box=m.getBoundingClientRect();
          for(const e of m.querySelectorAll('[data-mem-facet], [data-mem-all], canvas[data-recall-echo]')){
            const b=e.getBoundingClientRect();check(b.width&&b.left>=box.left&&b.right<=box.right,'cue out of bounds');
          }
          for(let i=6;i<=11;i++)api.step(i);
          check(m.querySelector('canvas[data-recall-echo]').toDataURL()===first&&btn.isConnected,'quiet stream moved');
          ui.closeRecall();check(!ui.recallBatch.active&&!ui.recallMotion.passages.size,'session leak');
        }finally{window.matchMedia=query;m.style.cssText=style;}
      });
      console.log('compact controls, quiet motion and close passed');
    }finally{await run(()=>window.unveil.live?.close());}

    // Two promises can share a portrait. Spend the second first, then open
    // the rest. Check both faces still belong to the correct source.
    try{
      await run(stage,{...demo,facet:null,mixed:true},false);
      await run(()=>{
        const api=window.unveil.live,ui=__game.ui,m=ui.recallMenu;
        const check=(v,msg)=>{if(!v)throw Error(msg);};
        const holders=()=>[...m.querySelectorAll('[data-recall-source]')].sort((a,b)=>a.getBoundingClientRect().top-b.getBoundingClientRect().top);
        const buttons=()=>m.querySelectorAll('[data-mem-recall]');
        const order=holders().map(e=>e.dataset.recallSource);
        check(order.length===3,'missing mixed sources');
        buttons()[1].click();
        for(let i=0;i<4;i++)api.step(i);
        const [first,second,last]=holders();
        check(second.dataset.recallSource===order[1]&&second.querySelector('[data-recall-echo=resolved]'),'misplaced promised reward');
        check(!first.querySelector('[data-recall-echo=resolved]')&&!last.querySelector('[data-recall-echo=resolved]'),'sibling lit');
        for(let i=5;i<52;i++)api.step(i);
        check(holders().every((e,i)=>e.dataset.recallSource===order[i]&&e.parentElement.querySelector('[data-recall-result]')?.style.visibility==='visible'),'mixed batch lost a result');
        check(!ui.recallBatch.active&&!buttons().length,'mixed batch stuck');
      });
      console.log('same portrait, separate promises, non-first click and Open all passed');
    }finally{await run(()=>window.unveil.live?.close());}
  }
  const selected=process.env.POPUP_REVIEW_CASE?.split(',');
  let count=0;fs.mkdirSync(out,{recursive:true});
  for(const row of rows){
    if(selected&&!selected.includes(row.id))continue;
    try{
      refresh();await run(stage,row,prior);
      const wait=t=>new Promise(done=>setTimeout(done,t));
      await wait(count?160:510);
      const rect=await run(()=>window.unveil.live.rect());
      for(let i=0;i<50;i++){
        await run(i=>window.unveil.live.step(i),i);
        await wait(22);
        const shot=await win.webContents.capturePage(rect);assert(!shot.isEmpty());
        await run((i,src)=>window.unveil.live.collect(i,src),i,shot.toDataURL());
      }
      const take=await run(()=>JSON.parse(JSON.stringify(window.unveil.live.finish())));
      const original=path.join(out,row.id+'.original.json');
      if(prior)fs.writeFileSync(original,JSON.stringify(take));
      else{
        const base=JSON.parse(fs.readFileSync(original,'utf8'));
        assert.deepEqual(take.pairing,base.pairing,row.id+' mechanics changed');
        assert.deepEqual(take.motion.markers,base.originalMotion.markers);
        for(const k of ['width','height','count','fps'])assert.equal(take.motion[k],base.originalMotion[k]);
        delete base.pairing;delete take.pairing;
        fs.writeFileSync(path.join(out,row.id+'.encounter.json'),JSON.stringify({...take,...base}));
      }
      console.log(++count,row.id,50,'frames');
    }catch(e){console.error(row.id,e.message.slice(0,330));throw e;}
    finally{await run(()=>window.unveil.live?.close());}
  }
  assert.equal(count,selected?.length??rows.length);
};

// Restore the previous pane and refusal emitters only in the isolated baseline.
// Fail closed if a later redesign has changed any of these source fragments.
exports.buildPlugins=mode=>mode.endsWith('-before')?[{
  name:'previous-recall',enforce:'pre',
  transform(source,id){
    const file=id.split('?')[0].replaceAll('\\','/');
    const changes=file.endsWith('/src/engine/world.ts')?[
      ["    if ((wantFacet && (!facetId || !memoryFacetAttrs(facetId))) || this.recallGate(seat, units.length)) {\n      // The pane re-reads the same gates after a stale request. Preserve\n      // the former floater's draw without spawning text in the field.\n      void rand(-10, 10);\n      return null;\n    }","    if (wantFacet && (facetId === undefined || memoryFacetAttrs(facetId) === null)) {\n      this.text(seat.actor.pos, MEMORY_CFG.strings.noFacet, '#c08a68', 12);\n      return null;\n    }\n    if (this.spoilsSealed()) {\n      this.text(seat.actor.pos, MEMORY_CFG.strings.sealed, '#c08a68', 12);\n      return null;\n    }\n    const frees = units.length === 1 ? 1 : 0;\n    if (freeCellCount(seat.meta.items) + frees < 1) {\n      this.text(seat.actor.pos, MEMORY_CFG.strings.noRoom, '#c08a68', 12);\n      return null;\n    }"],
      ["    const gate = this.recallGate(seat, units.length);\n    const refusal = gate && MEMORY_CFG.strings[gate];","    const refusal = this.spoilsSealed() ? MEMORY_CFG.strings.sealed\n      : freeCellCount(seat.meta.items) + (units.length === 1 ? 1 : 0) < 1 ? MEMORY_CFG.strings.noRoom\n      : null;"],
      ["return { uid: pouch.uid, kind: memKind, total: units.length, groups, gate, refusal };","return { uid: pouch.uid, kind: memKind, total: units.length, groups, refusal };"],
    ]:file.endsWith('/src/ui/panels.ts')?[
      ["    this.paintPortraitsIn(this.recallMenu);\n    this.recallMotion.sync(this.recallMenu, view, this.recallFacet, needsFacet, this.recallBatch.active);\n    this.placeRecall();","    this.paintPortraitsIn(this.recallMenu);\n    this.placeRecall();"],
      ["this.recallMotion.choose(el.dataset.memFacet!);","this.recallMotion.choose();"],
      ["      <div style=\"display:flex;flex-direction:column\">${rows}${spent}</div>`;","      ${rows || '<div style=\"color:#5a5668;font-size:11px\">nothing held</div>'}${spent}`;"],
      ["    const body = this.recallMenu.querySelector<HTMLElement>('[data-memory-body]')!;\n    body.innerHTML = `","    this.recallMotion.sync(this.recallMenu, view, this.recallFacet, needsFacet, this.recallBatch.active);\n    this.recallMenu.querySelector<HTMLElement>('[data-memory-body]')!.innerHTML = `"],
      ["${recallStatus}</div>","${recallSetting}</div>"],
      ["cursor:var(--cursor-point, pointer)\">${view?.gate\n            ? '<span style=\"opacity:0\">RECALL</span><canvas class=\"recall-trace\" data-recall-block aria-hidden=\"true\" width=\"200\" height=\"80\"></canvas>'\n            : 'RECALL'}</button>","cursor:var(--cursor-point, pointer)\">RECALL</button>"],
      ["        return `<div class=\"recall-row\" style=\"order:${this.recallMotion.order(key)}\">\n          ${portraitOf(def, key)}","        return `<div style=\"display:flex;align-items:center;gap:8px;padding:6px 4px;border-bottom:1px solid #2a2634;opacity:0.8\">\n          ${portraitOf(def)}"],
      ["      return `<div class=\"recall-row\" style=\"order:${this.recallMotion.order(g.key)}\">\n        ${portraitOf(def, g.key)}","      return `<div style=\"display:flex;align-items:center;gap:8px;padding:6px 4px;border-bottom:1px solid #2a2634\">\n        ${portraitOf(def)}"],
      ["    const portraitOf = (def: MonsterDef | undefined, key: string): string =>\n      `<span data-recall-source=\"${esc(key)}\">\n        ${def ? this.monsterPortraitHtml(def, false, 42) : memoryWisp(mk.color, 36)}\n        <canvas data-recall-echo width=\"192\" height=\"192\" aria-hidden=\"true\"></canvas>\n      </span>`;","    const portraitOf = (def: MonsterDef | undefined): string => def\n      ? this.monsterPortraitHtml(def, false, 30)\n      : '<span style=\"width:30px;text-align:center;color:#5a5668\">?</span>';"],
      ["'○'.repeat(reveal.sockets)","'◆'.repeat(reveal.sockets)"],
      ["`<div data-recall-result style=\"margin-top:2px;font-size:10px;color:${reveal.color}\">","`<div style=\"margin-top:2px;font-size:10px;color:${reveal.color}\">"],
      ["        }).join('')}\n      </div>\n      ` : '';","        }).join('')}\n      </div>\n      <div style=\"font-size:10px;color:#8a8678;margin-bottom:4px\">${facetChosen\n        ? `committed to <span style=\"color:${mk.color}\">${memoryFacets().find(f => f.id === this.recallFacet)?.label ?? ''}</span> — the recall grants an art of that facet's attributes`\n        : 'commit to a FACET: the recall grants an art asking those attributes (arts only — inscriptions hold no attribute)'}</div>` : '';"],
      ["          const tone = signOf(f.id).color;\n          return `<button data-mem-facet=\"${f.id}\" aria-pressed=\"${sel}\" ${!view || this.recallBatch.active ? 'disabled' : ''}\n            style=\"position:relative;overflow:hidden;flex:1 1 94px;min-width:0;overflow-wrap:anywhere;text-align:left;padding:4px 6px;\n            background:${sel ? tone + '1c' : '#1c1824'};border:1px solid ${sel ? tone : '#3a3644'};\n            border-radius:4px;cursor:var(--cursor-point, pointer)\">\n            ${sel ? '<canvas aria-hidden=\"true\" width=\"320\" height=\"120\" class=\"recall-trace\"></canvas>' : ''}\n            <span style=\"display:flex;gap:4px;align-items:center;font-size:11px;font-weight:bold;color:${sel ? tone : '#d8d0c0'}\">${facetMark(f.id)} ${f.label}</span>","          return `<button data-mem-facet=\"${f.id}\" ${this.recallBatch.active ? 'disabled' : ''} style=\"flex:1 1 94px;min-width:0;overflow-wrap:anywhere;text-align:left;padding:5px 7px;\n            background:${sel ? '#2e2538' : '#1c1824'};border:1px solid ${sel ? mk.color : '#3a3644'};\n            border-radius:4px;cursor:var(--cursor-point, pointer)\">\n            <div style=\"font-size:11px;font-weight:bold;color:${sel ? mk.color : '#d8d0c0'}\">${facetJewel(f.id)} ${f.label}</div>"],
      ["const facetStrip = needsFacet ?","const facetStrip = needsFacet && view ?"],
      ["    this.recallMotion.receive(group, this.recallFacet, {\n      face: got.kind === 'support' ? supportIconFace(reveal) : SKILLS[got.id] ?? reveal,\n      color: reveal.color, sockets: reveal.sockets,\n    });","    this.recallMotion.receive(reveal, () => skillIconSvg(got.kind === 'support'\n      ? supportIconFace(reveal) : SKILLS[got.id] ?? reveal, 24));"],
      ["import { RecallMotion, recallStatus } from './recallMotion';\nimport { facetMark, memoryWisp, signOf } from '../render/vis/recallArt';","import { RecallMotion } from './recallMotion';\nimport { memoryWisp } from '../render/vis/recallArt';"],
      ["<div style=\"display:flex;flex-wrap:wrap;gap:6px;margin:4px 0 6px\">","<div style=\"display:flex;gap:6px;margin:4px 0 6px\">"],
      ["'disabled' : ''} style=\"flex:1 1 94px;min-width:0;overflow-wrap:anywhere;text-align:left;padding:5px 7px;","'disabled' : ''} style=\"flex:1;text-align:left;padding:5px 7px;"],
      ["<button data-mem-all type=\"button\" style=\"min-width:5.5em\">Open all</button>","<button data-mem-all type=\"button\">Open all</button>"],
      ["    this.recallMotion.reset();\n    this.recallWorld = this.getWorld();","    this.recallWorld = this.getWorld();"],
      ["  closeRecall(): void {\n    this.recallBatch.stop();\n    this.recallMotion.reset();","  closeRecall(): void {\n    this.recallBatch.stop();"],
      ["    if (this.folioDrawn(this.recallMenu)) this.recallMotion.frame(now);\n    this.placeRecall();\n  }\n\n  private placeRecall()","    this.placeRecall();\n  }\n\n  private placeRecall()"],
      ["    const reveal = this.recallReveals.get(group)!;\n    this.recallMotion.receive(reveal, () => skillIconSvg(got.kind === 'support'\n      ? supportIconFace(reveal) : SKILLS[got.id] ?? reveal, 24));\n    this.memFlash.set(got.itemUid, Date.now() + 1700);","    this.memFlash.set(got.itemUid, Date.now() + 1700);"],
      ["    if (needsFacet && this.recallFacet && !memoryFacets().some(f => f.id === this.recallFacet)) this.recallFacet = null;\n    const facetChosen = !needsFacet || this.recallFacet !== null;","    const facetChosen = !needsFacet || this.recallFacet !== null;"],
      [" : '#d8d0c0'}\">${facetJewel(f.id)} ${f.label}</div>"," : '#d8d0c0'}\">${f.label}</div>"],
      ["        <div class=\"recall-toolbar\"><button data-mem-all type=\"button\">Open all</button>\n          ${recallSetting}</div>","        <div class=\"recall-toolbar\"><button data-mem-all type=\"button\">Open all</button>\n          <span data-mem-progress aria-live=\"polite\"></span></div>"],
      ["        if (this.recallBatch.active) {\n          this.recallBatch.stop();\n          this.recallMotion.cancel();\n        }","        if (this.recallBatch.active) this.recallBatch.stop();"],
      ["    this.recallMotion.sync(this.recallMenu, view, this.recallFacet, needsFacet, this.recallBatch.active);","    const progress = this.recallMenu.querySelector<HTMLElement>('[data-mem-progress]')!;\n    const progressText = this.recallBatch.active\n      ? this.recallBatch.paused ? 'Paused — ' + this.recallBatch.paused : 'Opening…' : '';\n    if (progress.textContent !== progressText) progress.textContent = progressText;"],
      ["      ${rows ||","      ${refusal && !this.recallBatch.paused ? `<div style=\"color:#c08a68;font-size:11px;margin-bottom:4px\">${refusal}</div>` : ''}\n      ${rows ||"],
      ["          ${refusal || !facetChosen ? `title=\"${esc(refusal ?? MEMORY_CFG.strings.noFacet)}\"` : ''}","          ${canRecall || refusal ? '' : `title=\"${esc(MEMORY_CFG.strings.noFacet)}\"`}"],
      ["        this.recallMotion.choose();\n        this.recallFacet = el.dataset.memFacet!;","        this.recallFacet = el.dataset.memFacet!;"],
    ]:null;
    if(!changes)return;
    let code=source.replaceAll('\r\n','\n');
    for(const [current,previous] of changes){
      assert.equal(code.split(current).length,2,'Recall baseline changed '+current.slice(0,50));
      code=code.replace(current,()=>previous);
    }
    return code;
  }
}]:[];
