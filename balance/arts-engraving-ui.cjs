/* Exercise the shipped engraving through real Inventory, Art Tree and Passive Tree controls. */
const {app,BrowserWindow}=require('electron');
const path=require('node:path'),assert=require('node:assert/strict');
const {execFileSync}=require('node:child_process');
const root=path.resolve(__dirname,'..');
const {makeTempDir}=require(path.join(root,'scripts/temp-dir.cjs'));
const {startGameServer}=require(path.join(root,'launcher/server.cjs'));
const scratch=makeTempDir('hw-arts-engraving-');
app.setPath('userData',path.join(scratch,'profile'));app.disableHardwareAcceleration();
const wait=ms=>new Promise(resolve=>setTimeout(resolve,ms));
const fixture=JSON.parse(execFileSync(process.execPath,['--import','tsx','--input-type=module','-e',`
 import {SKILLS} from './src/data/skills.ts'; import {makeSkillGem} from './src/engine/skills.ts';
 const ids=['cleave','frost_nova','firebolt','shield_up','heavy_strike','summon_rubblekin'];
 console.log(JSON.stringify({gems:ids.map((id,i)=>makeSkillGem(SKILLS[id],[9,7,8,5,8,9][i],i<2?'rare':'magic'))}));
`],{env:{...process.env,ELECTRON_RUN_AS_NODE:'1'},encoding:'utf8'}));
app.whenReady().then(async()=>{
 let server, win;
 try {
   server=await startGameServer({root:path.resolve(root,process.env.HOLLOW_WAKE_QA_DIST || 'dist'),savesDir:path.join(scratch,'saves')});
   win=new BrowserWindow({show:false,useContentSize:true,width:1680,height:1050,webPreferences:{offscreen:true,backgroundThrottling:false}});
   const wc=win.webContents;
   const js=async s=>{
    const result=await wc.executeJavaScript('(async()=>{try{return await (0,eval)('+JSON.stringify(s)+');}catch(e){return {failure:e.stack||String(e)}}})()');
    if(result?.failure) throw Error(result.failure+' in '+s.slice(0,170));return result;
   };
   await win.loadURL(server.url);await js('__game.hydrated()');
   const inventory=await js(`(()=>{
    __game.account().ledger.prologue_lived=1; __game.devStartRun('warrior');__game.ui.hideAll();
    const w=__game.world(),s=w.localSeat; w.update=()=>{};w.devIgnoreSkillAttributes=true;
    w.account.ledger.odyssey_stage_2=1;for(const f of ['unlock_all_gems','vendor_gems','brandt_sell_supports']) w.account.features.add(f);
    for(const id of [...s.meta.knownSkills.keys()])w.unlearnSkill(id);
    s.meta.items.length=0;
    for(const [i,g] of ${JSON.stringify(fixture.gems)}.entries()){
      const item=w.grantSkillGemItem(s,g,true);
      if(!item||!w.learnSkill(item.uid,s,i)) throw Error('Unable to learn '+g.def.id);
      w.account.memorySecondary.add('skill:'+g.def.id);w.account.memoryProven.add('skill:'+g.def.id);
    }
    for(let t=0;t<4;t++)w.grantAbilityEssence(s,t,50);
    const pool=w.supportDropPool(100);
    const grant=id=>w.grantSupportGemItem(s,{def:pool.find(d=>d.id===id),level:2});
    if(!w.socketSupport(grant('efficiency').uid,'frost_nova',s,0))throw Error('Fixture socket failed');
    window.reviewGems=[grant('brutality').uid,grant('efficiency').uid];
    __game.ui.toggleBuildPanel();__game.step(3);
    return s.meta.knownSkills.size;
   })()`); assert.equal(inventory,6);
   await wait(2200);
   assert.equal(await js("document.getElementById('skills-panel').dataset.uiEngraving"),'seal');
   assert.equal(await js("document.querySelectorAll('[data-art-cue]').length"),0,'Opening the panel must be quiet');
   await js(`window.cardSel='#skills-panel .arts-card[data-skill-id="cleave"]';
    window.slotGeometry=()=>[...document.querySelectorAll(cardSel+' .arts-conduit-wrap > [data-drop]')].map(s=>{
      const badge=s.querySelector(':scope > .arts-sup-icon,:scope > svg'),b=badge.getBoundingClientRect(),r=s.getBoundingClientRect();
      return [r.x,r.y,r.width,r.height,b.x+b.width/2,b.y+b.height/2];
    });void 0`);
   // Keep the Art and its rank constant; vary only the demo Memory's capacity and contents.
   for(const count of [1,4]){
     await js(`window.originalSockets=__game.world().meta.knownSkills.get('cleave').sockets;
       __game.world().meta.knownSkills.get('cleave').sockets=Array(${count}).fill(null);void 0`);
     try {
       for(const [state,filled] of [['empty',0],['single',1],['full',count]]){
         const layout=await js(`(()=>{
           const w=__game.world(),seat=w.localSeat,art=seat.meta.knownSkills.get('cleave'),pool=w.supportDropPool(100);
           for(let i=art.sockets.filter(Boolean).length;i<${filled};i++){
             const order=['brutality','efficiency','multistrike'];
             const defs=[...order.map(id=>pool.find(d=>d.id===id)).filter(Boolean),...pool];
             const def=defs.find(d=>!art.sockets.some(g=>g?.def.id===d.id)&&w.canSocketFitAt(art,i,{def:d,level:2}));
             if(!def)throw Error('No compatible Inscription for well '+i);
             const item=w.grantSupportGemItem(seat,{def,level:2});
             if(!w.socketSupport(item.uid,art.def.id,seat,i))throw Error('Failed to fill '+i+' with '+def.id);
           }
           __game.ui.refreshInventory();
           const wrap=document.querySelector(cardSel+' .arts-conduit-wrap').getBoundingClientRect();
           const rows=slotGeometry(),controls=[...document.querySelectorAll(cardSel+' [data-unsocket]')];
           return {rows,axis:wrap.x+wrap.width/2,filled:controls.length,
             reachable:controls.every(b=>{const r=b.getBoundingClientRect();return document.elementFromPoint(r.x+r.width/2,r.y+r.height/2)?.closest('button')===b})};
         })()`);
         assert.equal(layout.rows.length,count);assert.equal(layout.filled,filled);
         {
           assert(layout.reachable,'Removal controls should remain clickable');
           assert(layout.rows.every(row=>Math.abs(row[4]-layout.axis)<.02),'Every portrait must stay centered on the conduit');
           assert(layout.rows.every((row,i,rows)=>!i||row[1]-rows[i-1][1]-rows[i-1][3]>=7.99),'Rims must have breathing room');
         }
       }
     } finally {
       await js("__game.world().meta.knownSkills.get('cleave').sockets=window.originalSockets;__game.ui.refreshInventory();void 0");
     }
   }
   console.log('Verified empty, single and full one- and four-slot samples.');

   async function perform(kind, action, setup) {
     if (setup) await js(setup);
     // Finish earlier effects so a second socket cannot pass on the first flare.
     await js("for(const el of document.querySelectorAll('[data-art-cue]')) for(const a of el.getAnimations({subtree:true})) a.finish();void 0");
     const geometry = ['inscribe','next','release'].includes(kind) ? await js('slotGeometry()') : null;
     await action();
     const facts = await js(`[...document.querySelectorAll('[data-art-cue]')].filter(el=>el.getAnimations({subtree:true}).length).map(el=>el.dataset.artCue)`);
     assert(facts.includes(kind==='next'?'inscribe':kind),kind+' missing from '+facts);
     assert.equal(facts.includes('awaken'),kind==='inscribe','Only the first socket powers the column');
     if(geometry) assert.deepEqual(await js('slotGeometry()'),geometry,'Inscription centre moved during '+kind);
     console.log('Confirmed',kind);
   }
   async function inscribe(slot){
    const points=await js(`[document.querySelector('#inventory [data-item-uid="'+reviewGems[${slot}]+'"][data-drag]'),document.querySelector(cardSel+' [data-drop="gemSlot:cleave:${slot}"]')].map(el=>{el.scrollIntoView({block:'nearest'});const r=el.getBoundingClientRect();return {x:Math.round(r.left+r.width/2),y:Math.round(r.top+r.height/2)}})`);
    wc.sendInputEvent({type:'mouseMove',...points[0]});wc.sendInputEvent({type:'mouseDown',button:'left',clickCount:1,...points[0]});
    wc.sendInputEvent({type:'mouseMove',...points[1]});await wait(75);
    wc.sendInputEvent({type:'mouseUp',button:'left',clickCount:1,...points[1]});await wait(18);
    wc.sendInputEvent({type:'mouseMove',x:20,y:20});
   }
   await js("__game.ui.refreshInventory();void 0");
   await perform('inscribe',()=>inscribe(0));await perform('next',()=>inscribe(1));
   await js("document.querySelector(cardSel+' [data-unsocket=\"cleave:1\"]').click();void 0");
   await perform('release',()=>js("document.querySelector(cardSel+' [data-unsocket]').click();void 0"));
   await perform('rank',()=>js("document.querySelector(cardSel+' [data-levelup]').click();void 0"));
   await js(`(()=>{
     document.documentElement.style.setProperty('--ui-scale','1.5');
     for(const el of document.querySelectorAll('[data-art-cue]')) for(const a of el.getAnimations({subtree:true})) a.finish();
   })()`);
   try {
     const rankErr = await js(`(()=>{
       document.querySelector(cardSel+' [data-levelup]').click();
       const icon = document.querySelector(cardSel+' .arts-art-icon').getBoundingClientRect();
       const ring = document.querySelector(cardSel+' [data-art-cue="rank"] circle').getBoundingClientRect();
       return Math.hypot((icon.left + icon.width / 2) - (ring.left + ring.width / 2), (icon.top + icon.height / 2) - (ring.top + ring.height / 2));
     })()`);
     assert(rankErr < 2, 'Scaled rank cue drifted from Art icon center: ' + rankErr);
     await js(`(()=>{
       const w=__game.world(),seat=w.localSeat,pool=w.supportDropPool(100);
       const item=w.grantSupportGemItem(seat,{def:pool.find(d=>d.id==='brutality'),level:2});
       if(!w.socketSupport(item.uid,'cleave',seat,0))throw Error('Scaled socket failed');
       __game.ui.refreshInventory();
     })()`);
     const insErr = await js(`(()=>{
       const slot = document.querySelector(cardSel+' [data-drop="gemSlot:cleave:0"]');
       const badge = slot.querySelector(':scope > .arts-sup-icon,:scope > svg').getBoundingClientRect();
       const ring = slot.querySelector('[data-art-cue="inscribe"] circle').getBoundingClientRect();
       return Math.hypot((badge.left + badge.width / 2) - (ring.left + ring.width / 2), (badge.top + badge.height / 2) - (ring.top + ring.height / 2));
     })()`);
     assert(insErr < 2, 'Scaled inscribe cue drifted from Inscription emblem center: ' + insErr);
     await js("document.querySelector(cardSel+' [data-unsocket=\"cleave:0\"]').click();void 0");
     console.log('Confirmed scaled rank and inscribe cue centers');
   } finally {
     await js("document.documentElement.style.removeProperty('--ui-scale');for(const el of document.querySelectorAll('[data-art-cue]')) for(const a of el.getAnimations({subtree:true})) a.finish();void 0");
   }
   await perform('node',()=>js(`document.querySelector('#skill-tree-cleave .st-node.available').dispatchEvent(new MouseEvent('click',{bubbles:true}));void 0`),`(()=>{
    __game.ui.openSkillTree('cleave');const p=document.getElementById('skill-tree-cleave');
    for(let i=0;i<3;i++){
      p.querySelector('[data-stz="in"]').click();
      const n=p.querySelector('.available').getBoundingClientRect(),g=p.querySelector('.st-svg').getBoundingClientRect();
      if(n.top<g.top+20||n.bottom>g.bottom-20||n.left<g.left+20||n.right>g.right-20){p.querySelector('[data-stz="out"]').click();break;}
    }
   })()`);
   await js(`__game.ui.hideAll();__game.world().meta.passivePoints=3;__game.ui.toggleTree();void 0`);
   await wait(2400);
   await perform('passive',()=>js(`(()=>{const n=window.selectedPassive,r=n.getBoundingClientRect();n.dispatchEvent(new MouseEvent('click',{clientX:r.x+r.width/2,clientY:r.y+r.height/2,bubbles:true}));})()`),`(()=>{
     const ui=__game.ui,svg=document.querySelector('#tree-svg'),start=svg.querySelector('.tree-node.allocated');
     const visible=[...svg.querySelectorAll('.tree-node.available:not([stroke-dasharray])')];
     const coord=(n,k)=>Number(n.getAttribute(k));
     const distance=n=>Math.hypot(coord(n,'cx')-coord(start,'cx'),coord(n,'cy')-coord(start,'cy'));
     const target=visible.sort((a,b)=>distance(a)-distance(b))[0],id=target.dataset.node;
     ui.treeRefundMode=false;ui.treeZoom=4;ui.treePan={x:coord(target,'cx')-ui.treeBox.minX-ui.treeBox.w/2,y:coord(target,'cy')-ui.treeBox.minY-ui.treeBox.h/2};
     ui.refreshTree();window.selectedPassive=document.querySelector('#tree-svg .tree-node[data-node="'+CSS.escape(id)+'"]');
   })()`);

   wc.debugger.attach('1.3');
   await wc.debugger.sendCommand('Emulation.setEmulatedMedia',{features:[{name:'prefers-reduced-motion',value:'reduce'}]});
   await js(`__game.ui.hideAll();__game.ui.toggleBuildPanel();__game.step(3);document.querySelector(cardSel+' [data-levelup]').click();void 0`);
   assert.equal(await js("document.querySelectorAll('[data-art-cue]').length"),0);
   assert.equal(await js('__game.crash().fatal'),null);
   wc.debugger.detach();
   console.log('Reduced motion and clean reopen passed.');
 }catch(e){console.error(e);process.exitCode=1;}
 finally{win?.destroy();server?.server.close();app.exit(process.exitCode||0);}
}).catch(e=>{console.error(e);app.exit(1)});
