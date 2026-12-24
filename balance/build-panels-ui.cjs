const { app, BrowserWindow } = require('electron');
const path = require('node:path'), fs = require('node:fs'), assert = require('node:assert/strict');
const { execFileSync } = require('node:child_process');
const { startGameServer } = require('../launcher/server.cjs');
const { makeTempDir } = require('../scripts/temp-dir.cjs');
const fullRack = JSON.parse(execFileSync(process.execPath, ['--import', 'tsx', '--input-type=module', '-e',
 "import { SKILLS } from './src/data/skills.ts'; import { makeSkillGem } from './src/engine/skills.ts'; console.log(JSON.stringify(Object.values(SKILLS).filter(s=>s.tree).slice(0,8).map(s=>makeSkillGem(s,20,'rare'))));"],
 { cwd: path.resolve(__dirname, '..'), env: { ...process.env, ELECTRON_RUN_AS_NODE: '1' }, encoding: 'utf8' }));
const scratch = makeTempDir('hollow-build-panels-');
app.setPath('userData', path.join(scratch,'profile'));
app.disableHardwareAcceleration();
app.commandLine.appendSwitch('disable-gpu');
const dir = path.join(__dirname, 'reports');
fs.mkdirSync(dir, { recursive: true });
const wait = ms => new Promise(r => setTimeout(r, ms));
app.whenReady().then(async () => {
 const server = await startGameServer({ root: path.resolve(__dirname, '..', process.env.HOLLOW_WAKE_QA_DIST || 'dist'), savesDir: path.join(scratch,'saves') });
 const win = new BrowserWindow({ show:false, width:1600,height:1000, useContentSize:true, webPreferences:{ offscreen:true,backgroundThrottling:false } });
 win.setContentSize(1600, 1000);
 const js = async s => {
  const result = await win.webContents.executeJavaScript(`(async()=>{try{return await (0,eval)(${JSON.stringify(s)});}catch(e){return {qaError:String(e.stack??e)};}})()`);
  if (result?.qaError) throw Error(result.qaError);
  return result;
 };
 const snap = async name => {
  await js(`new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)))`);
  for(let i=0;i<3;i++){ try { fs.writeFileSync(path.join(dir,name),(await win.webContents.capturePage()).toPNG()); return; } catch(e){ if(i===2) throw e; await wait(120); } }
 };
 try {
  await win.loadURL(server.url); await wait(1200);
  await js(`Object.defineProperty(navigator,'getGamepads',{value:()=>[]});void 0`);
  await js(`__game.account().ledger.prologue_lived=1; __game.devStartRun('warrior'); __game.ui.hideAll(); __game.ui.toggleInventory(); void 0`);
  await js(`(()=>{const w=__game.world();w.update=()=>{};w.account.ledger.odyssey_stage_2=1;
    for(const s of w.localSeat.meta.knownSkills.values())if(s.def.tree){w.account.memorySecondary.add('skill:'+s.def.id);w.account.memoryProven.add('skill:'+s.def.id);}
    __game.ui.refreshInventory();})()`);
  await wait(300);
  assert.equal(await js(`document.querySelectorAll('[data-buildflap] .build-essence').length`), 0);
  await js(`document.querySelector('[data-buildflap]').click(); void 0`); await wait(150);
  assert(await js(`document.querySelectorAll('.build-wallet-header .build-essence').length > 0`));
  const geometry = await js(`(()=>{const b=document.querySelector('[data-rackunbind]'),r=b.getBoundingClientRect(),p=document.querySelector('#skills-panel').getBoundingClientRect(),h=document.querySelector('.build-ribbons').getBoundingClientRect(); return {button:{x:r.x,y:r.y,w:r.width,h:r.height}, panel:{x:p.x,y:p.y,w:p.width,right:p.right},rail:{x:h.x,y:h.y}, skills:__game.world().localSeat.meta.knownSkills.size}})()`);
  console.log('GEOMETRY',geometry); assert(geometry.button.w>=24 && geometry.button.h>=24); assert(Math.abs(geometry.panel.right-geometry.rail.x)<2);
  const chevronStability = await js(`(()=>{
   const card=document.querySelector('#skills-panel .arts-card[data-skill-id="cleave"]');
   const measure=()=>{const c=document.querySelector('#skills-panel .arts-card[data-skill-id="cleave"]'),b=c.querySelector('[data-arts-toggle]'),cr=c.getBoundingClientRect(),br=b.getBoundingClientRect();
     return {expanded:c.classList.contains('is-expanded'),dxRight:Math.round((cr.right-br.right)*10)/10,dyTop:Math.round((br.top-cr.top)*10)/10,w:Math.round(br.width),h:Math.round(br.height)};};
   const before=measure();
   card.querySelector('[data-arts-toggle]').click();
   const collapsed=measure();
   document.querySelector('#skills-panel .arts-rack-seat[data-rack-jump="cleave"]').click();
   const afterRackJump=measure();
   return {before,collapsed,afterRackJump,dndActive:document.body.classList.contains('dnd-active')};
  })()`);
  console.log('CHEVRON & RACK JUMP',chevronStability);
  assert.equal(chevronStability.before.expanded,true);
  assert.equal(chevronStability.collapsed.expanded,false);
  assert.equal(chevronStability.afterRackJump.expanded,true);
  assert.equal(chevronStability.dndActive,false);
  assert.deepEqual({dxRight:chevronStability.before.dxRight,dyTop:chevronStability.before.dyTop,w:chevronStability.before.w,h:chevronStability.before.h},
   {dxRight:chevronStability.collapsed.dxRight,dyTop:chevronStability.collapsed.dyTop,w:chevronStability.collapsed.w,h:chevronStability.collapsed.h});
  // Hints inside rich skill tiles must win, then yield back to the rich card.
  await js(`(()=>{const b=document.querySelector('[data-rackunbind]'),r=b.getBoundingClientRect();b.dispatchEvent(new MouseEvent('mouseover',{bubbles:true,clientX:r.x+2,clientY:r.y+2}));})()`);
  assert.match(await js(`document.querySelector('#tooltip').textContent`),/Unlearn/);
  await js(`(()=>{const b=document.querySelector('button[data-lvl]') || [...document.querySelectorAll('#skills-panel button')].find(e=>e.textContent.includes('Level Up')); if(!b)throw Error('No level button');const r=b.getBoundingClientRect(); b.dispatchEvent(new MouseEvent('mouseover',{bubbles:true,clientX:r.x+2,clientY:r.y+2}));})()`);
  assert.match(await js(`document.querySelector('#tooltip').textContent`),/Level up by spending/);
  assert.equal(await js(`document.querySelectorAll('#skills-panel [title]').length`),0);
  await js(`(()=>{const b=document.querySelector('[data-tip="skill"]'),r=b.getBoundingClientRect();b.dispatchEvent(new MouseEvent('mouseover',{bubbles:true,clientX:r.x+2,clientY:r.y+30}));})()`);
  assert(!(await js(`document.querySelector('#tooltip').classList.contains('hidden')`)));
  // Cards must keep their content and dimensions past the former 550ms expansion.
  await js(`window.__steadyAnchor=[...document.querySelectorAll('#skills-panel [data-tip="skill"]')].find(e=>__game.ui.skillTooltip(e.dataset.skillId,true)?.wide); if(!__steadyAnchor)throw Error('Fixture needs a skill with detail rows'); __steadyAnchor.dispatchEvent(new MouseEvent('mouseover',{bubbles:true,clientX:600,clientY:400})); void 0`);
  const card = () => js(`(()=>{const t=document.querySelector('#tooltip'),r=t.getBoundingClientRect();return {html:t.innerHTML,w:r.width,h:r.height,wide:t.classList.contains('tt-wide')}})()`);
  const compact = await card();
  await wait(1100); assert.deepEqual(await card(), compact);
  assert.equal(compact.wide,false);
  // The same card moved toward screen edges must not shrink to available space.
  for(const x of [1580,20,1400,600]) {
   await js(`__steadyAnchor.dispatchEvent(new MouseEvent('mousemove',{bubbles:true,clientX:${x},clientY:400})); void 0`);
   await wait(30); assert.deepEqual(await card(),compact);
   assert(await js(`(()=>{const r=document.querySelector('#tooltip').getBoundingClientRect();return r.left>=0&&r.right<=innerWidth})()`));
  }
  // Full is explicit and complete at first reveal, then just as steady.
  await js(`__game.settings().tooltipDetail='full'; __steadyAnchor.dispatchEvent(new MouseEvent('mouseout',{bubbles:true}));__steadyAnchor.dispatchEvent(new MouseEvent('mouseover',{bubbles:true,clientX:600,clientY:400})); void 0`);
  const full = await card(); assert.notEqual(full.html,compact.html); assert.equal(full.wide,true);
  await wait(1100); assert.deepEqual(await card(),full);
  await js(`__game.settings().tooltipDetail='compact'; void 0`);
  // Allocating an identity must preserve the skill's core description, while
  // each point reads its own payload (including repeated ranks) without a pane.
  const treeCase = await js(`(()=>{
   const w=__game.world(),s=w.localSeat.meta.knownSkills.get('cleave');
   const identity=s.def.tree.nodes.find(n=>n.excludes?.length),ranked=s.def.tree.nodes.find(n=>n.ranks>1);
   s.level=15; w.pickTreeNode(s.def.id,identity.id); w.pickTreeNode(s.def.id,ranked.id);
   w.pickTreeNode(s.def.id,ranked.id); __game.ui.refreshInventory();
   return {id:s.def.id,base:s.def.description,identity:identity.name,ranked:ranked.name,spent:s.treeNodes.length};
  })()`);
  assert.equal(treeCase.spent,3);
  const hover = async selector => {
   await js(`(()=>{const e=document.querySelector(${JSON.stringify(selector)});if(!e)throw Error('Missing hover target');const r=e.getBoundingClientRect();e.dispatchEvent(new MouseEvent('mouseover',{bubbles:true,clientX:r.x+2,clientY:r.y+2}));})()`);
   // Inspectable terms have separate reading and interactive labels.
   return js(`document.querySelector('#tooltip').innerText`);
  };
  const point = i => '.skill-entry[data-skill-id="cleave"] [data-point="'+i+'"]';
  assert((await hover(point(0))).includes(treeCase.identity));
  assert((await hover(point(1))).includes(treeCase.ranked));
  assert.match(await hover(point(2)),/rank 2\/4/);
  assert.match(await hover(point(3)),/Unlocks at art level 20/);
  const baseCard=await hover('.skill-entry[data-skill-id="cleave"] .name');
  assert(baseCard.includes(treeCase.base)); assert.match(baseCard,/Cost/);
  assert.match(await hover('.support-slot'),/Inscribe an inscription here/);
  const clean = await js(`(()=>{const p=document.querySelector('#skills-panel');return {text:p.textContent,unlearn:p.querySelectorAll('[data-unlearn]').length,levels:[...p.querySelectorAll('.skill-entry[data-skill-id="cleave"] .tree-point-level')].map(e=>e.textContent),tags:p.querySelector('.skill-entry .tags').textContent};})()`);
  assert.equal(clean.unlearn,0); assert.deepEqual(clean.levels,['5','10','15','20']); assert(clean.tags.length);
  assert(!/empty socket|\d+ sockets|the path opens|returns to your pack|\d+ mana|\d+s cd/i.test(clean.text));
  // An earned, unallocated point updates its hover as the skill levels.
  await js(`__game.world().localSeat.meta.knownSkills.get('cleave').level=20;__game.ui.refreshInventory();void 0`);
  assert.match(await hover(point(3)),/An Ability point is ready/);
  // TREE SURFACES: real pointer/keyboard activation opens the owning page,
  // including nested ticks and blank strip space, without spending points.
  const treeRow = '.skill-entry[data-skill-id="cleave"]';
  const treeStrip = treeRow + ' .tree-summary';
  const showSkills = async () => {
   await js(`__game.ui.inventoryPages.request('skills',__game.world().localSeat.id,'show');void 0`);
   await wait(40);
  };
  const openTreeAt = async (selector, edge = false) => {
   await showSkills();
   const pos = await js(`(()=>{const e=document.querySelector(${JSON.stringify(selector)});if(!e)throw Error('Missing tree surface');e.scrollIntoView({block:'nearest'});const r=e.getBoundingClientRect();return {x:Math.round(${edge ? 'r.right-3' : 'r.x+r.width/2'}),y:Math.round(r.y+r.height/2)}})()`);
   win.webContents.sendInputEvent({type:'mouseMove',...pos});
   win.webContents.sendInputEvent({type:'mouseDown',...pos,button:'left',clickCount:1});
   win.webContents.sendInputEvent({type:'mouseUp',...pos,button:'left',clickCount:1});
   await wait(50);
   assert.equal(await js(`__game.ui.folio.bookFor('skills').front`),'skilltree:cleave',selector);
   assert.equal(await js(`document.body.classList.contains('dnd-active')`),false);
  };
  const treeNodesBefore = await js(`__game.world().localSeat.meta.knownSkills.get('cleave').treeNodes.slice()`);
  assert.equal(await js(`document.querySelectorAll('#skills-panel button.gem-chip[data-treeopen]').length`),0);
  for (const selector of [treeStrip + ' > span:first-child', treeStrip + ' > span:nth-child(2)',
    ...[0,1,2,3].map(point), treeRow + ' .name [data-treeopen]']) await openTreeAt(selector);
  await openTreeAt(treeStrip, true);
  assert.deepEqual(await js(`__game.world().localSeat.meta.knownSkills.get('cleave').treeNodes`),treeNodesBefore);
  for (const [keyCode, character] of [['Return','\r'],['Space',' ']]) {
   await showSkills();
   await js(`document.querySelector(${JSON.stringify(treeStrip)}).focus();void 0`);
   assert.equal(await js(`document.activeElement?.dataset.treeopen`),'cleave');
   win.webContents.sendInputEvent({type:'keyDown',keyCode});
   win.webContents.sendInputEvent({type:'char',keyCode:character});
   win.webContents.sendInputEvent({type:'keyUp',keyCode});
   await wait(50);
   assert.equal(await js(`__game.ui.folio.bookFor('skills').front`),'skilltree:cleave',keyCode);
  }
  await js(`__game.world().localSeat.meta.knownSkills.get('cleave').treeNodes=[];__game.ui.refreshInventory();void 0`);
  await showSkills();
  assert.equal(await js(`document.querySelector(${JSON.stringify(treeStrip + ' > span:nth-child(2)')}).textContent`),'unchosen');
  await openTreeAt(treeStrip + ' > span:nth-child(2)');
  assert.deepEqual(await js(`__game.world().localSeat.meta.knownSkills.get('cleave').treeNodes`),[]);
  // Every entry surface obeys the same level and account gates.
  await showSkills();
  await js(`(()=>{const s=__game.world().localSeat.meta.knownSkills.get('cleave');s.level=s.def.tree.level-1;__game.ui.refreshInventory()})()`);
  assert.equal(await js(`document.querySelectorAll('#skills-panel [data-treeopen="cleave"]').length`),0);
  await js(`(()=>{const w=__game.world();w.localSeat.meta.knownSkills.get('cleave').level=20;w.account.memorySecondary.delete('skill:cleave');__game.ui.refreshInventory()})()`);
  assert.equal(await js(`document.querySelectorAll('#skills-panel [data-treeopen="cleave"]').length`),0);
  await js(`(()=>{const w=__game.world();w.account.memorySecondary.add('skill:cleave');w.localSeat.meta.knownSkills.get('cleave').treeNodes=${JSON.stringify(treeNodesBefore)};__game.ui.refreshInventory()})()`);
  assert.equal(await js(`document.querySelectorAll('#skills-panel [data-treeopen="cleave"]').length`),2);
  console.log('TREE SURFACES PASS');
  await js(`document.querySelector('#tooltip').classList.add('hidden');void 0`);
  await snap('build-panels-skill-points.png');
  await js(`document.querySelector('[data-passiveflap]').click(); void 0`); await wait(100);
  console.log('BOOK',await js(`__game.ui.folio.bookFor('passives')`));
  assert.equal(await js(`__game.ui.folio.bookFor('passives').front`),'passives');
  assert(await js(`__game.ui.folio.bookFor('passives').tabs.some(t=>t.id==='skills')`));
  await js(`document.querySelector('[data-buildflap]').click(); void 0`); await wait(100);
  assert.equal(await js(`__game.ui.folio.bookFor('skills').front`),'skills');
  await js(`__game.world().account.features.add('reliquary'); __game.world().meta.passivePoints=7; __game.ui.refreshInventory(); void 0`);
  await js(`__game.ui.openSkillTree(__game.world().localSeat.actor.skills.find(s=>s?.def.tree).def.id); void 0`); await wait(100);
  assert(await js(`__game.ui.folio.bookFor('skills').tabs.length >= 3`));
  // Docked skill trees obey the same measured berth as Passives, including
  // after refresh, resize and returning from another inventory ribbon.
  for(const [width,height] of [[1600,1000],[1280,800],[1920,1080]]) {
   win.setContentSize(width,height); await wait(150);
   await js(`__game.ui.refreshSkillTree(); void 0`); await wait(50);
   const dock = await js(`(()=>{
    const pane=document.querySelector('.skill-tree.inventory-page:not(.hidden):not(.folio-shelved)'),r=pane.getBoundingClientRect();
    const railEl=document.querySelector('.build-ribbons'),rail=railEl.getBoundingClientRect();
    const ribbons=['[data-buildflap]','[data-passiveflap]','[data-containerflap="reliquary"]'].map(sel=>{
     const e=document.querySelector(sel),b=e.getBoundingClientRect();return {sel,reachable:e.contains(document.elementFromPoint(b.x+b.width/2,b.y+b.height/2))};
    });return {left:r.left,right:r.right,railLeft:rail.left,railScroll:railEl.scrollHeight-railEl.clientHeight,ribbons};
   })()`);
   console.log('SKILL TREE DOCK',width,dock);
   assert(dock.left>=0 && dock.right<=dock.railLeft+1);
   assert(dock.railScroll<=1,'All inventory ribbons fit with Reliquary and unspent passive points');
   assert(dock.ribbons.every(r=>r.reachable));
  }
  win.setContentSize(1600,1000); await wait(150);
  await snap('build-panels-skill-tree.png');
  await js(`document.querySelector('[data-containerflap="reliquary"]').click(); void 0`); await wait(100);
  assert.equal(await js(`__game.ui.folio.bookFor('skills').front`),'container:reliquary');
  await js(`document.querySelector('[data-buildflap]').click(); void 0`); await wait(100);
  // Click inside the added corner, away from the glyph; no drag should arm.
  const r=await js(`(()=>{const r=document.querySelector('[data-rackunbind]').getBoundingClientRect();return {x:Math.round(r.x+3),y:Math.round(r.y+3)}})()`);
  win.webContents.sendInputEvent({type:'mouseDown',...r,button:'left',clickCount:1});
  win.webContents.sendInputEvent({type:'mouseUp',...r,button:'left',clickCount:1}); await wait(200);
  assert.equal(await js(`__game.world().localSeat.meta.knownSkills.size`),geometry.skills-1);
  assert(!(await js(`document.body.classList.contains('dnd-active')`)));
  const drag = await js(`(()=>{const a=document.querySelector('[data-drag^="rackSeat:"]'),b=document.querySelector('[data-drop="rackSeat:7"]'),r=a.getBoundingClientRect(),q=b.getBoundingClientRect();return{from:{x:Math.round(r.x+8),y:Math.round(r.y+35)},to:{x:Math.round(q.x+q.width/2),y:Math.round(q.y+q.height/2)},id:a.dataset.skillId}})()`);
  win.webContents.sendInputEvent({type:'mouseMove',...drag.from});
  win.webContents.sendInputEvent({type:'mouseDown',...drag.from,button:'left',clickCount:1});
  win.webContents.sendInputEvent({type:'mouseMove',...drag.to}); await wait(80);
  win.webContents.sendInputEvent({type:'mouseUp',...drag.to,button:'left',clickCount:1}); await wait(180);
  assert.equal(await js(`__game.world().localSeat.actor.skills[7]?.def.id`),drag.id);
  assert.deepEqual(await js(`[...document.querySelectorAll('#skills-panel .skill-entry[data-skill-id]')].map(e=>e.dataset.skillId)`),
   await js(`__game.world().localSeat.actor.skills.filter(Boolean).map(s=>s.def.id)`));
  // Direct rack-tile inscription socketing + normalized consolidated Art & Inscription hovers.
  const insSetup = await js(`(()=>{
   const w=__game.world(), seat=w.localSeat, hero=w.seatHero(seat);
   for(const f of ['unlock_all_gems','vendor_gems','brandt_sell_supports']) w.account.features.add(f);
   const cleaveMem=seat.meta.items.find(i=>i.gem?.kind==='skill'&&i.gem.skillId==='cleave');
   if(cleaveMem) w.learnSkill(cleaveMem.uid,seat,0);
   const target=hero.skills[0];
   if(!target.sockets.includes(null)) target.sockets.push(null);
   const pool=w.supportDropPool(100);
   const fit=pool.find(d=>d.id==='brutality') || pool[0];
   const graftDef=pool.find(d=>d.id!==fit.id) || fit;
   const bagItem=w.grantSupportGemItem(seat,{def:fit,level:2});
   __game.ui.refreshInventory();
   const tile=document.querySelector('#inventory [data-tip="item"][data-item-uid="'+bagItem.uid+'"]');
   tile.scrollIntoView({block:'nearest'});
   const rackSeat=document.querySelector('#skills-panel [data-drop="rackSeat:0"]');
   const tr=tile.getBoundingClientRect(), rr=rackSeat.getBoundingClientRect();
   return {uid:bagItem.uid, skillId:target.def.id, supName:fit.name, supDesc:fit.description,
    graftId:graftDef.id, graftName:graftDef.name, graftDesc:graftDef.description,
    from:{x:Math.round(tr.x+tr.width/2),y:Math.round(tr.y+tr.height/2)},
    to:{x:Math.round(rr.x+12),y:Math.round(rr.y+35)}};
  })()`);
  win.webContents.sendInputEvent({type:'mouseMove',...insSetup.from});
  win.webContents.sendInputEvent({type:'mouseDown',...insSetup.from,button:'left',clickCount:1});
  win.webContents.sendInputEvent({type:'mouseMove',...insSetup.to}); await wait(80);
  win.webContents.sendInputEvent({type:'mouseUp',...insSetup.to,button:'left',clickCount:1}); await wait(180);
  const afterRackSocket = await js(`(()=>{
   const w=__game.world(), hero=w.seatHero(w.localSeat), target=hero.skills[0];
   const graftDef=w.supportDropPool(100).find(d=>d.id===${JSON.stringify(insSetup.graftId)});
   target.grafts=[{def:graftDef,level:3}];
   __game.ui.refreshInventory();
   const rackSeat=document.querySelector('#skills-panel [data-drop="rackSeat:0"]');
   return {
    socketedName:target.sockets.find(Boolean)?.def.name ?? null,
    filledPips:rackSeat.querySelectorAll('.rack-pip.is-filled').length,
    graftPips:rackSeat.querySelectorAll('.rack-pip.is-graft').length,
    hotbarMeta:__game.ui.hotbarSkillTooltip(hero,target).meta,
    panelMeta:__game.ui.skillTooltip(target.def.id,false,w.localSeat).meta
   };
  })()`);
  assert.equal(afterRackSocket.socketedName, insSetup.supName);
  assert(afterRackSocket.filledPips >= 1 && afterRackSocket.graftPips === 1, 'Rack tile displays filled socket and graft pips');
  assert(afterRackSocket.hotbarMeta.includes('Linked inscriptions') && afterRackSocket.panelMeta.includes('Linked inscriptions'));
  const rackHoverText = await hover('#skills-panel [data-drop="rackSeat:0"]');
  assert(rackHoverText.includes('Linked inscriptions') && rackHoverText.includes(insSetup.supName) && rackHoverText.includes('Lv 2') && rackHoverText.includes(insSetup.supDesc));
  assert(rackHoverText.includes(insSetup.graftName) && rackHoverText.includes('Lv 3') && rackHoverText.includes('Graft') && rackHoverText.includes(insSetup.graftDesc));
  const rowHoverText = await hover(`.skill-entry[data-skill-id="${insSetup.skillId}"] .name`);
  assert(rowHoverText.includes('Linked inscriptions') && rowHoverText.includes(insSetup.supName) && rowHoverText.includes(insSetup.supDesc));
  assert(rowHoverText.includes(insSetup.graftName) && rowHoverText.includes(insSetup.graftDesc));
  // Individual socketed-inscription chip hover still takes precedence and yields back to the Art card.
  const chipHoverText = await hover(`.skill-entry[data-skill-id="${insSetup.skillId}"] [data-tip="socketed-support"]`);
  assert(chipHoverText.includes(`${insSetup.supName} · Lv 2`) && chipHoverText.includes(insSetup.supDesc) && !chipHoverText.includes('Linked inscriptions'));
  const returnArtText = await hover(`.skill-entry[data-skill-id="${insSetup.skillId}"] .tags`);
  assert(returnArtText.includes('Linked inscriptions') && returnArtText.includes(insSetup.supName));
  await js(`(()=>{const target=__game.world().seatHero(__game.world().localSeat).skills[0]; delete target.grafts; __game.ui.refreshInventory();})()`);
  // 1) Dormant Support Base: Rapid Reprise (multistrike) shows normalized prose with zero rolled-cut lines.
  // 2) Full-Art Swap: dragging a bag inscription onto an occupied chip swaps them in one step.
  // 3) Socket-to-Socket Drag: dragging a socketed chip onto another Art's chip cross-swaps directly, and dragging to bag unsockets.
  const swapSetup = await js(`(()=>{
   const w=__game.world(), seat=w.localSeat, hero=w.seatHero(seat), pool=w.supportDropPool(100);
   const cleave=hero.skills[0];
   if(cleave.sockets.length<2) cleave.sockets.push(null);
   const msDef=pool.find(d=>d.id==='multistrike');
   const fillerDef=pool.find(d=>d.id!=='brutality'&&d.id!=='multistrike'&&w.canSocketFitAt(cleave,1,{def:d,level:1}));
   cleave.sockets[1]={def:fillerDef,level:1};
   const msBag=w.grantSupportGemItem(seat,{def:msDef,level:4,rolled:{strikes:'one',tempo:'leaden'}});
   const bagCard=document.createElement('template');
   bagCard.innerHTML=__game.ui.gemItemTooltip(msBag,seat,null).description;
   // Normal and inspect modes render the same term as a label or a button.
   bagCard.content.querySelectorAll('.inspect-term .inspect-link').forEach(link=>link.remove());
   __game.ui.refreshInventory();
   const bagTile=document.querySelector('#inventory [data-tip="item"][data-item-uid="'+msBag.uid+'"]');
   bagTile.scrollIntoView({block:'nearest'});
   const chip0=document.querySelector('#skills-panel [data-drop="gemSlot:cleave:0"]');
   chip0.scrollIntoView({block:'nearest'});
   const br=bagTile.getBoundingClientRect(), cr=chip0.getBoundingClientRect();
   return {
    bagCardText:bagCard.content.textContent, description:msDef.description,
    cleaveFull:!cleave.sockets.includes(null),
    from:{x:Math.round(br.x+br.width/2),y:Math.round(br.y+br.height/2)},
    to:{x:Math.round(cr.x+8),y:Math.round(cr.y+cr.height/2)}
   };
  })()`);
  assert.equal(swapSetup.cleaveFull, true, 'Cleave starts with all inscription slots full');
  assert(swapSetup.description && swapSetup.bagCardText.includes(swapSetup.description), 'Rapid Reprise shows its current description');
  assert(!/extra strike|less attack speed|Cut once at the vein/i.test(swapSetup.bagCardText),
   'Rapid Reprise omits dormant Support Base cut lines');
  win.webContents.sendInputEvent({type:'mouseMove',...swapSetup.from});
  win.webContents.sendInputEvent({type:'mouseDown',...swapSetup.from,button:'left',clickCount:1});
  win.webContents.sendInputEvent({type:'mouseMove',...swapSetup.to}); await wait(80);
  win.webContents.sendInputEvent({type:'mouseUp',...swapSetup.to,button:'left',clickCount:1}); await wait(160);
  const afterBagSwap = await js(`(()=>{
   const w=__game.world(), seat=w.localSeat, hero=w.seatHero(seat), cleave=hero.skills[0];
   const hsDef=w.skillDropPool(100).find(s=>s.id==='heavy_strike');
   const hsInst={def:hsDef,level:5,rarity:'magic',sockets:[null]};
   const brutalBag=seat.meta.items.find(i=>i.gem?.kind==='support'&&i.gem.supportId==='brutality');
   hero.skills[1]=hsInst; seat.meta.knownSkills.set('heavy_strike',hsInst);
   if(brutalBag) w.socketSupport(brutalBag.uid,'heavy_strike',seat,0);
   __game.ui.refreshInventory();
   const srcChip=document.querySelector('#skills-panel [data-drag="sockGem:cleave:0"]');
   const dstChip=document.querySelector('#skills-panel [data-drop="gemSlot:heavy_strike:0"]');
   srcChip.scrollIntoView({block:'nearest'}); dstChip.scrollIntoView({block:'nearest'});
   const sr=srcChip.getBoundingClientRect(), dr=dstChip.getBoundingClientRect();
   return {
    cleaveSlot0:cleave.sockets[0]?.def.id ?? null,
    hsSlot0:hsInst.sockets[0]?.def.id ?? null,
    from:{x:Math.round(sr.x+8),y:Math.round(sr.y+sr.height/2)},
    to:{x:Math.round(dr.x+8),y:Math.round(dr.y+dr.height/2)}
   };
  })()`);
  assert.equal(afterBagSwap.cleaveSlot0, 'multistrike', 'Dropping bag inscription onto full Art chip swaps directly');
  assert.equal(afterBagSwap.hsSlot0, 'brutality', 'Displaced inscription returned to bag and seated on Heavy Strike');
  win.webContents.sendInputEvent({type:'mouseMove',...afterBagSwap.from});
  win.webContents.sendInputEvent({type:'mouseDown',...afterBagSwap.from,button:'left',clickCount:1});
  win.webContents.sendInputEvent({type:'mouseMove',...afterBagSwap.to}); await wait(80);
  win.webContents.sendInputEvent({type:'mouseUp',...afterBagSwap.to,button:'left',clickCount:1}); await wait(160);
  const afterCrossSwap = await js(`(()=>{
   const w=__game.world(), seat=w.localSeat, hero=w.seatHero(seat);
   const srcChip=document.querySelector('#skills-panel [data-drag="sockGem:heavy_strike:0"]');
   srcChip.scrollIntoView({block:'nearest'});
   const freeCell=[...document.querySelectorAll('#inventory [data-bag-grid]:not([data-container-grid]) [data-cell]')].find(c=>{
    const [cx,cy]=c.dataset.cell.split(':').map(Number);
    return !seat.meta.items.some(it=>it.x===cx&&it.y===cy);
   });
   freeCell.scrollIntoView({block:'nearest'});
   const sr=srcChip.getBoundingClientRect(), fr=freeCell.getBoundingClientRect();
   return {
    cleaveSlot0:hero.skills[0].sockets[0]?.def.id ?? null,
    hsSlot0:hero.skills[1].sockets[0]?.def.id ?? null,
    from:{x:Math.round(sr.x+8),y:Math.round(sr.y+sr.height/2)},
    to:{x:Math.round(fr.x+fr.width/2),y:Math.round(fr.y+fr.height/2)}
   };
  })()`);
  assert.equal(afterCrossSwap.cleaveSlot0, 'brutality', 'Cross-Art chip drag swapped Brutality onto Cleave');
  assert.equal(afterCrossSwap.hsSlot0, 'multistrike', 'Cross-Art chip drag swapped Rapid Reprise onto Heavy Strike');
  win.webContents.sendInputEvent({type:'mouseMove',...afterCrossSwap.from});
  win.webContents.sendInputEvent({type:'mouseDown',...afterCrossSwap.from,button:'left',clickCount:1});
  win.webContents.sendInputEvent({type:'mouseMove',...afterCrossSwap.to}); await wait(80);
  win.webContents.sendInputEvent({type:'mouseUp',...afterCrossSwap.to,button:'left',clickCount:1}); await wait(160);
  assert.equal(await js(`__game.world().seatHero(__game.world().localSeat).skills[1].sockets[0]`), null, 'Dragging socketed chip to bag cell unsockets cleanly');
  assert(await js(`__game.world().localSeat.meta.items.some(i=>i.gem?.kind==='support'&&i.gem.supportId==='multistrike')`), 'Unsocketed chip landed in bag');
  // Twin gesture parity: plain single-click lift + single-click drop also moves a socketed chip cleanly.
  const clickLiftPts = await js(`(()=>{
   const src=document.querySelector('#skills-panel [data-drag="sockGem:cleave:0"]');
   const dst=document.querySelector('#skills-panel [data-drop="gemSlot:heavy_strike:0"]');
   src.scrollIntoView({block:'nearest'}); dst.scrollIntoView({block:'nearest'});
   const sr=src.getBoundingClientRect(), dr=dst.getBoundingClientRect();
   return {from:{x:Math.round(sr.x+8),y:Math.round(sr.y+sr.height/2)}, to:{x:Math.round(dr.x+dr.width/2),y:Math.round(dr.y+dr.height/2)}};
  })()`);
  win.webContents.sendInputEvent({type:'mouseMove',...clickLiftPts.from});
  win.webContents.sendInputEvent({type:'mouseDown',...clickLiftPts.from,button:'left',clickCount:1});
  win.webContents.sendInputEvent({type:'mouseUp',...clickLiftPts.from,button:'left',clickCount:1}); await wait(60);
  win.webContents.sendInputEvent({type:'mouseMove',...clickLiftPts.to});
  win.webContents.sendInputEvent({type:'mouseDown',...clickLiftPts.to,button:'left',clickCount:1});
  win.webContents.sendInputEvent({type:'mouseUp',...clickLiftPts.to,button:'left',clickCount:1}); await wait(120);
  assert.equal(await js(`__game.world().seatHero(__game.world().localSeat).skills[1].sockets[0]?.def.id`), 'brutality', 'Click-lift also transfers socketed chip alongside press-and-drag');
  // Silent bag-hover masking + right-click rack unlearn + aimed drag-to-bag-cell unlearn:
  const maskCheck = await js(`(()=>{
   const msTile=[...document.querySelectorAll('#inventory .bag-item-tile[data-item-uid]')].find(t=>{
    const it=__game.world().localSeat.meta.items.find(i=>i.uid===Number(t.dataset.itemUid));
    return it?.gem?.kind==='support';
   });
   const r=msTile.getBoundingClientRect();
   msTile.dispatchEvent(new MouseEvent('mouseover',{bubbles:true,clientX:r.x+4,clientY:r.y+4}));
   const active=document.querySelector('#skills-panel').hasAttribute('data-sup-mask');
   const anyClassified=document.querySelectorAll('#skills-panel .is-sup-fit, #skills-panel .is-sup-masked').length>0;
   document.querySelector('#inventory').dispatchEvent(new MouseEvent('mouseleave',{bubbles:false}));
   const cleared=!document.querySelector('#skills-panel').hasAttribute('data-sup-mask');
   return {active,anyClassified,cleared};
  })()`);
  assert(maskCheck.active && maskCheck.anyClassified && maskCheck.cleared, 'Silent inscription hover masking toggles cleanly');
  // Right-click top-rack seat 1 (heavy_strike, carrying socketed brutality) unlearns with cargo intact + surfaces storedSupports:
  await js(`(()=>{const s=document.querySelector('#skills-panel .arts-rack-seat[data-rack-jump="heavy_strike"]'),r=s.getBoundingClientRect();
   s.dispatchEvent(new MouseEvent('contextmenu',{bubbles:true,cancelable:true,button:2,clientX:r.x+8,clientY:r.y+30}));})()`);
  await wait(80);
  const afterRightClickUnlearn = await js(`(()=>{
   const seat=__game.world().localSeat, hero=__game.world().seatHero(seat);
   const bagHs=seat.meta.items.find(i=>i.gem?.kind==='skill'&&i.gem.skillId==='heavy_strike');
   const storedDrawer=!!document.querySelector('#skills-panel [data-stored-supports]');
   return {slot1:hero.skills[1]??null, inBag:!!bagHs, cargoPreserved:bagHs?.gem?.sockets?.[0]?.supportId==='brutality', storedDrawer};
  })()`);
  assert.equal(afterRightClickUnlearn.slot1, null);
  assert(afterRightClickUnlearn.inBag && afterRightClickUnlearn.cargoPreserved && afterRightClickUnlearn.storedDrawer,
   'Right-clicking rack seat unlearns Art with socketed Inscription intact and shows Stored Arts recovery tray');
  // Re-seat heavy_strike, then press-and-drag rackSeat:1 directly onto an empty bag grid cell:
  const rackToBagPts = await js(`(()=>{
   const w=__game.world(), seat=w.localSeat;
   const hsItem=seat.meta.items.find(i=>i.gem?.kind==='skill'&&i.gem.skillId==='heavy_strike');
   w.learnSkill(hsItem.uid,seat,1); __game.ui.refreshInventory();
   const src=document.querySelector('#skills-panel [data-drag="rackSeat:1"]');
   const freeCell=[...document.querySelectorAll('#inventory [data-bag-grid]:not([data-container-grid]) [data-cell]')].find(c=>{
    const [cx,cy]=c.dataset.cell.split(':').map(Number);
    return !seat.meta.items.some(it=>it.x===cx&&it.y===cy);
   });
   freeCell.scrollIntoView({block:'nearest'});
   const sr=src.getBoundingClientRect(), fr=freeCell.getBoundingClientRect();
   const [tx,ty]=freeCell.dataset.cell.split(':').map(Number);
   return {tx,ty,from:{x:Math.round(sr.x+10),y:Math.round(sr.y+34)},to:{x:Math.round(fr.x+fr.width/2),y:Math.round(fr.y+fr.height/2)}};
  })()`);
  win.webContents.sendInputEvent({type:'mouseMove',...rackToBagPts.from});
  win.webContents.sendInputEvent({type:'mouseDown',...rackToBagPts.from,button:'left',clickCount:1});
  win.webContents.sendInputEvent({type:'mouseMove',...rackToBagPts.to}); await wait(80);
  win.webContents.sendInputEvent({type:'mouseUp',...rackToBagPts.to,button:'left',clickCount:1}); await wait(160);
  const landedHs = await js(`(()=>{const it=__game.world().localSeat.meta.items.find(i=>i.gem?.kind==='skill'&&i.gem.skillId==='heavy_strike');return it?{x:it.x,y:it.y}:null;})()`);
  assert.deepEqual(landedHs, {x:rackToBagPts.tx, y:rackToBagPts.ty}, 'Dragging rack Art onto bag grid unlearns into aimed cell');
  // Unified lower-pane Art & Inscription UX:
  // 1) Quick-click expanded header collapses and collapsed row expands without arming drag.
  // 2) Dragging an Art card (even starting on its skill-tree title link and releasing over a target card's socket column)
  //    hot-swaps hotbar slots without opening the skill tree or toggling collapse.
  // 3) Bidirectional lower-card <-> top-rack swaps (collapsed card -> empty rack seat, and top-rack seat -> collapsed card).
  // 4) Right-click while carrying cancels the carry without unlearning/unsocketing under the cursor.
  // 5) Right-clicking an inscribed inscription (expanded capsule and collapsed mini medallion) unsockets it,
  //    and a follow-up right-click on the emptied socket well never unlearns the parent Art.
  // 6) Multi-socket whole-Art drop upgrades a matching inscription in place.
  // 7) Dragging a lower Art card onto a bag cell unlearns into that aimed cell, and right-clicking a lower Art card unlearns to bag.
  const dragPoints = async (from, to) => {
   win.webContents.sendInputEvent({type:'mouseMove',...from});
   win.webContents.sendInputEvent({type:'mouseDown',...from,button:'left',clickCount:1});
   win.webContents.sendInputEvent({type:'mouseMove',...to}); await wait(80);
   win.webContents.sendInputEvent({type:'mouseUp',...to,button:'left',clickCount:1}); await wait(140);
  };
  const rightClickAt = async (pt) => {
   win.webContents.sendInputEvent({type:'mouseMove',...pt});
   win.webContents.sendInputEvent({type:'mouseDown',...pt,button:'right',clickCount:1});
   win.webContents.sendInputEvent({type:'mouseUp',...pt,button:'right',clickCount:1}); await wait(90);
  };
  const unifiedSetup = await js(`(()=>{
   const w=__game.world(), seat=w.localSeat;
   const hsItem=seat.meta.items.find(i=>i.gem?.kind==='skill'&&i.gem.skillId==='heavy_strike');
   w.learnSkill(hsItem.uid,seat,1);
   const st=__game.ui.artsStateByMeta.get(seat.meta);
   st.expanded.add('cleave'); st.expanded.add('heavy_strike');
   __game.ui.refreshInventory();
   const hsHead=document.querySelector('#skills-panel .arts-card[data-skill-id="heavy_strike"] [data-arts-head-collapse]');
   hsHead.scrollIntoView({block:'nearest'});
   const hr=hsHead.getBoundingClientRect();
   return {iconPt:{x:Math.round(hr.x+44),y:Math.round(hr.y+18)}};
  })()`);
  win.webContents.sendInputEvent({type:'mouseMove',...unifiedSetup.iconPt});
  win.webContents.sendInputEvent({type:'mouseDown',...unifiedSetup.iconPt,button:'left',clickCount:1});
  win.webContents.sendInputEvent({type:'mouseUp',...unifiedSetup.iconPt,button:'left',clickCount:1}); await wait(80);
  assert.equal(await js(`document.querySelector('#skills-panel .arts-card[data-skill-id="heavy_strike"]').classList.contains('is-collapsed')`), true,
   'Quick-clicking expanded card header collapses it cleanly');
  const collapsedRowPt = await js(`(()=>{
   const row=document.querySelector('#skills-panel .arts-card[data-skill-id="heavy_strike"] [data-arts-row-expand]');
   const r=row.getBoundingClientRect();
   return {x:Math.round(r.x+44),y:Math.round(r.y+r.height/2)};
  })()`);
  win.webContents.sendInputEvent({type:'mouseMove',...collapsedRowPt});
  win.webContents.sendInputEvent({type:'mouseDown',...collapsedRowPt,button:'left',clickCount:1});
  win.webContents.sendInputEvent({type:'mouseUp',...collapsedRowPt,button:'left',clickCount:1}); await wait(80);
  assert.equal(await js(`document.querySelector('#skills-panel .arts-card[data-skill-id="heavy_strike"]').classList.contains('is-expanded')`), true,
   'Quick-clicking collapsed card row expands it cleanly');
  assert.equal(await js(`document.body.classList.contains('dnd-active')`), false);

  // Drag Cleave's lower card starting right on its skill-tree title link and drop over Heavy Strike's right inscription column:
  const cardToCardPts = await js(`(()=>{
   const titleBtn=document.querySelector('#skills-panel .arts-card[data-skill-id="cleave"] .name [data-treeopen="cleave"]');
   const dstCol=document.querySelector('#skills-panel .arts-card[data-skill-id="heavy_strike"] .arts-col-ins');
   titleBtn.scrollIntoView({block:'nearest'}); dstCol.scrollIntoView({block:'nearest'});
   const sr=titleBtn.getBoundingClientRect(), dr=dstCol.getBoundingClientRect();
   return {
    from:{x:Math.round(sr.x+sr.width/2),y:Math.round(sr.y+sr.height/2)},
    to:{x:Math.round(dr.x+dr.width/2),y:Math.round(dr.y+dr.height/2)}
   };
  })()`);
  await dragPoints(cardToCardPts.from, cardToCardPts.to);
  const afterCardSwap = await js(`(()=>{
   const hero=__game.world().seatHero(__game.world().localSeat);
   return {
    slot0:hero.skills[0]?.def.id??null,
    slot1:hero.skills[1]?.def.id??null,
    front:__game.ui.folio.bookFor('skills').front,
    cardOrder:[...document.querySelectorAll('#skills-panel .arts-card[data-skill-id]')].map(e=>e.dataset.skillId),
    bothExpanded:['heavy_strike','cleave'].every(id=>document.querySelector('#skills-panel .arts-card[data-skill-id="'+id+'"]').classList.contains('is-expanded'))
   };
  })()`);
  assert.equal(afterCardSwap.slot0, 'heavy_strike', 'Card-to-card drag moved Heavy Strike to slot 0');
  assert.equal(afterCardSwap.slot1, 'cleave', 'Card-to-card drag moved Cleave to slot 1');
  assert.equal(afterCardSwap.front, 'skills', 'Dragging from title link did not open the skill tree');
  assert.equal(afterCardSwap.bothExpanded, true, 'Dragging did not toggle card collapse state');
  assert.equal(afterCardSwap.cardOrder[0], 'heavy_strike');
  assert.equal(afterCardSwap.cardOrder[1], 'cleave');

  // Collapse Cleave, drag collapsed card UP into empty top-rack seat 5, then drag top-rack seat 0 DOWN onto Cleave's collapsed card:
  const cardToRackPts = await js(`(()=>{
   document.querySelector('#skills-panel .arts-card[data-skill-id="cleave"] [data-arts-toggle]').click();
   const card=document.querySelector('#skills-panel .arts-card[data-skill-id="cleave"]');
   const seat5=document.querySelector('#skills-panel [data-drop="rackSeat:5"]');
   card.scrollIntoView({block:'nearest'});
   const cr=card.getBoundingClientRect(), rr=seat5.getBoundingClientRect();
   return {
    from:{x:Math.round(cr.x+22),y:Math.round(cr.y+cr.height/2)},
    to:{x:Math.round(rr.x+rr.width/2),y:Math.round(rr.y+rr.height/2)}
   };
  })()`);
  await dragPoints(cardToRackPts.from, cardToRackPts.to);
  assert.equal(await js(`__game.world().seatHero(__game.world().localSeat).skills[5]?.def.id`), 'cleave',
   'Collapsed lower Art card dragged into empty top-rack seat 5 binds there');
  assert.equal(await js(`document.querySelector('#skills-panel .arts-card[data-skill-id="cleave"]').classList.contains('is-collapsed')`), true,
   'Dragging collapsed card did not expand it');

  const rackToCardPts = await js(`(()=>{
   const seat0=document.querySelector('#skills-panel [data-drag="rackSeat:0"]');
   const card=document.querySelector('#skills-panel .arts-card[data-skill-id="cleave"]');
   card.scrollIntoView({block:'nearest'});
   const sr=seat0.getBoundingClientRect(), cr=card.getBoundingClientRect();
   return {
    from:{x:Math.round(sr.x+12),y:Math.round(sr.y+34)},
    to:{x:Math.round(cr.x+60),y:Math.round(cr.y+cr.height/2)}
   };
  })()`);
  await dragPoints(rackToCardPts.from, rackToCardPts.to);
  assert.deepEqual(await js(`(()=>{const h=__game.world().seatHero(__game.world().localSeat);return [h.skills[0]?.def.id??null,h.skills[5]?.def.id??null];})()`),
   ['cleave', 'heavy_strike'], 'Dragging top-rack seat onto lower collapsed Art card swaps hotbar slots');

  // Right-click while carrying an inscription cancels carry ONLY (never unlearns the Art beneath the cursor):
  const cancelPts = await js(`(()=>{
   const chip=document.querySelector('#skills-panel [data-drag="sockGem:heavy_strike:0"]');
   const cleaveCard=document.querySelector('#skills-panel .arts-card[data-skill-id="cleave"]');
   chip.scrollIntoView({block:'nearest'}); cleaveCard.scrollIntoView({block:'nearest'});
   const sr=chip.getBoundingClientRect(), cr=cleaveCard.getBoundingClientRect();
   return {
    lift:{x:Math.round(sr.x+12),y:Math.round(sr.y+sr.height/2)},
    overArt:{x:Math.round(cr.x+50),y:Math.round(cr.y+cr.height/2)}
   };
  })()`);
  win.webContents.sendInputEvent({type:'mouseMove',...cancelPts.lift});
  win.webContents.sendInputEvent({type:'mouseDown',...cancelPts.lift,button:'left',clickCount:1});
  win.webContents.sendInputEvent({type:'mouseUp',...cancelPts.lift,button:'left',clickCount:1}); await wait(60);
  assert.equal(await js(`document.body.classList.contains('dnd-active')`), true, 'Click-lifted inscription is active');
  await rightClickAt(cancelPts.overArt);
  assert.equal(await js(`document.body.classList.contains('dnd-active')`), false, 'Right-click cancelled carry');
  assert.equal(await js(`__game.world().localSeat.meta.knownSkills.has('cleave')`), true, 'Right-click cancel did not unlearn Cleave beneath cursor');
  assert.equal(await js(`__game.world().localSeat.meta.knownSkills.get('heavy_strike')?.sockets[0]?.def.id`), 'brutality', 'Cancelled inscription remained socketed');

  // Right-clicking expanded inscribed inscription unsockets it to bag, and follow-up right-click on empty slot does NOT unlearn Art:
  await rightClickAt(cancelPts.lift);
  assert.equal(await js(`__game.world().localSeat.meta.knownSkills.get('heavy_strike')?.sockets[0]`), null,
   'Right-clicking expanded inscribed inscription unsockets it to bag');
  assert(await js(`__game.world().localSeat.meta.items.some(i=>i.gem?.kind==='support'&&i.gem.supportId==='brutality')`),
   'Right-click unsocketed inscription returned to bag');
  const emptyWellPt = await js(`(()=>{
   const well=document.querySelector('#skills-panel [data-drop="gemSlot:heavy_strike:0"]');
   well.scrollIntoView({block:'nearest'});
   const r=well.getBoundingClientRect();
   return {x:Math.round(r.x+r.width/2),y:Math.round(r.y+r.height/2)};
  })()`);
  await rightClickAt(emptyWellPt);
  assert.equal(await js(`__game.world().localSeat.meta.knownSkills.has('heavy_strike')`), true,
   'Right-clicking empty socket well does not unlearn parent Art');

  // Multi-socket whole-Art duplicate upgrade + right-click unsocket from collapsed mini medallion:
  const multiUpgradePts = await js(`(()=>{
   const w=__game.world(), seat=w.localSeat, pool=w.supportDropPool(100);
   const brutalBag=seat.meta.items.find(i=>i.gem?.kind==='support'&&i.gem.supportId==='brutality');
   if(brutalBag) w.socketSupport(brutalBag.uid,'cleave',seat,0);
   const brutalLv5=w.grantSupportGemItem(seat,{def:pool.find(d=>d.id==='brutality'),level:5});
   __game.ui.refreshInventory();
   const tile=document.querySelector('#inventory [data-tip="item"][data-item-uid="'+brutalLv5.uid+'"]');
   const rack0=document.querySelector('#skills-panel [data-drop="rackSeat:0"]');
   tile.scrollIntoView({block:'nearest'});
   const tr=tile.getBoundingClientRect(), rr=rack0.getBoundingClientRect();
   return {
    from:{x:Math.round(tr.x+tr.width/2),y:Math.round(tr.y+tr.height/2)},
    to:{x:Math.round(rr.x+12),y:Math.round(rr.y+34)}
   };
  })()`);
  await dragPoints(multiUpgradePts.from, multiUpgradePts.to);
  assert.equal(await js(`__game.world().localSeat.meta.knownSkills.get('cleave')?.sockets[0]?.level`), 5,
   'Dropping higher-level matching inscription onto multi-socket Art upgrades in place');
  const miniSupPt = await js(`(()=>{
   const mini=document.querySelector('#skills-panel .arts-card[data-skill-id="cleave"] .arts-mini-sup[data-socket="0"]');
   mini.scrollIntoView({block:'nearest'});
   const r=mini.getBoundingClientRect();
   return {x:Math.round(r.x+r.width/2),y:Math.round(r.y+r.height/2)};
  })()`);
  await rightClickAt(miniSupPt);
  assert.equal(await js(`__game.world().localSeat.meta.knownSkills.get('cleave')?.sockets[0]`), null,
   'Right-clicking collapsed mini inscription medallion unsockets it to bag');

  // Drag lower Art card directly onto aimed bag cell to unlearn, then re-learn via drop onto lower card & right-click lower card to unlearn:
  const cardToBagPts = await js(`(()=>{
   const seat=__game.world().localSeat;
   const card=document.querySelector('#skills-panel .arts-card[data-skill-id="heavy_strike"]');
   const freeCell=[...document.querySelectorAll('#inventory [data-bag-grid]:not([data-container-grid]) [data-cell]')].find(c=>{
    const [cx,cy]=c.dataset.cell.split(':').map(Number);
    return !seat.meta.items.some(it=>it.x===cx&&it.y===cy);
   });
   card.scrollIntoView({block:'nearest'}); freeCell.scrollIntoView({block:'nearest'});
   const cr=card.getBoundingClientRect(), fr=freeCell.getBoundingClientRect();
   const [tx,ty]=freeCell.dataset.cell.split(':').map(Number);
   return {tx,ty,from:{x:Math.round(cr.x+30),y:Math.round(cr.y+22)},to:{x:Math.round(fr.x+fr.width/2),y:Math.round(fr.y+fr.height/2)}};
  })()`);
  await dragPoints(cardToBagPts.from, cardToBagPts.to);
  assert.deepEqual(await js(`(()=>{const it=__game.world().localSeat.meta.items.find(i=>i.gem?.kind==='skill'&&i.gem.skillId==='heavy_strike');return it?{x:it.x,y:it.y}:null;})()`),
   {x:cardToBagPts.tx, y:cardToBagPts.ty}, 'Dragging lower Art card onto bag grid unlearns into aimed cell');

  const cardRightClickPt = await js(`(()=>{
   const w=__game.world(), seat=w.localSeat;
   const hsItem=seat.meta.items.find(i=>i.gem?.kind==='skill'&&i.gem.skillId==='heavy_strike');
   w.learnSkill(hsItem.uid,seat,1);
   __game.ui.refreshInventory();
   const card=document.querySelector('#skills-panel .arts-card[data-skill-id="heavy_strike"]');
   card.scrollIntoView({block:'nearest'});
   const r=card.getBoundingClientRect();
   return {x:Math.round(r.x+36),y:Math.round(r.y+20)};
  })()`);
  await rightClickAt(cardRightClickPt);
  assert.equal(await js(`__game.world().localSeat.meta.knownSkills.has('heavy_strike')`), false,
   'Right-clicking lower Art card unlearns Art back into inventory');
  assert(await js(`__game.world().localSeat.meta.items.some(i=>i.gem?.kind==='skill'&&i.gem.skillId==='heavy_strike')`),
   'Unlearned lower Art card returned to inventory bag');
  await js(`document.querySelector('#tooltip').classList.add('hidden'); void 0`);
  await snap('build-panels-skills.png');
  await js(`document.querySelector('[data-passiveflap]').click(); void 0`); await wait(100);
  await snap('build-panels-passives.png');
  for(const [width,height] of [[1280,800],[1920,1080]]) {
   win.setContentSize(width,height); await wait(150);
   const box=await js(`(()=>{const r=document.querySelector('#passive-tree').getBoundingClientRect();return {x:r.x,right:r.right,width:r.width}})()`);
   assert(box.x>=0 && box.right<=width && box.width>0);console.log('RESIZE',width,box);
  }
  await js(`__game.ui.hideAll(); void 0`);
  assert(await js(`document.querySelector('#skills-panel').classList.contains('hidden')`));
  // A full rack must scroll inside the page, leaving the drawn HUD and its
  // adjacent controls clear at fullscreen, compact and enlarged UI sizes.
  await js(`(()=>{const w=__game.world(); w.devIgnoreSkillAttributes=true;
   for(const id of [...w.meta.knownSkills.keys()]) w.unlearnSkill(id);
   for(const [slot,gem] of ${JSON.stringify(fullRack)}.entries()) {
    const item=w.grantSkillGemItem(w.localSeat,gem,true);
    if(!item||!w.learnSkill(item.uid,w.localSeat,slot)) throw Error('Full rack fixture: '+gem.def.id);
   }
   __game.ui.toggleBuildPanel(); __game.step(3);
   document.querySelectorAll('#skills-panel .arts-card.is-collapsed [data-arts-toggle]').forEach(b=>b.click());
  })()`);
  for(const [width,height,scale] of [[1920,1080,1],[1366,768,1],[1280,720,1],[1920,1080,1.5]]) {
   win.setContentSize(width,height); await wait(150);
   await js(`__game.ui.showEscapeMenu(); document.getElementById('esc-keys').click();
    document.querySelector('[data-opttab="interface"]').click();
    const slider=document.getElementById('opt-uiscale'); slider.value=${scale*100};
    slider.dispatchEvent(new Event('input',{bubbles:true})); __game.ui.hideEscapeMenu(); __game.step(3); void 0`);
   const layout=await js(`(()=>{
    const ui=__game.ui, pane=document.getElementById('skills-panel'),p=pane.getBoundingClientRect();
    const list=pane.querySelector('.build-scroll'),rack=pane.querySelector('.build-rack').getBoundingClientRect();
    const menu=document.querySelector('[data-menu-toggle]').getBoundingClientRect();
    const portal=document.getElementById('town-portal-button').getBoundingClientRect();
    list.scrollTop=list.scrollHeight;
    const last=list.querySelector('.skill-entry:last-child'),r=last.getBoundingClientRect(),clip=list.getBoundingClientRect();
    const point={x:r.x+r.width/2,y:Math.min(r.bottom,clip.bottom)-4};
    return {bottom:p.bottom,hudTop:ui.hudCluster().y,menuTop:menu.top,portalTop:portal.top,
     rows:pane.querySelectorAll('.skill-entry').length,scrolls:list.scrollHeight>list.clientHeight,
     lastReachable:last.contains(document.elementFromPoint(point.x,point.y)),
     rackVisible:rack.top>=p.top&&rack.bottom<=clip.top,scrollTop:list.scrollTop};
   })()`);
   console.log('FULL SKILLS HUD CLEARANCE',width,height,scale,layout);
   assert.equal(layout.rows,8); assert(layout.scrolls&&layout.scrollTop>0);
   assert(layout.bottom<layout.hudTop,'Skills must end above the hotbar and orbs');
   assert(layout.bottom<layout.menuTop&&layout.bottom<layout.portalTop,'HUD controls must not cover Skills');
   assert(layout.lastReachable&&layout.rackVisible,'Last skill stays reachable while the rack stays visible');
   if(width===1920&&scale===1) {
    await js(`document.querySelector('.build-scroll').scrollTop=0; void 0`); await wait(100);
    await snap('build-panels-full-skills.png');
   }
  }
  console.log('BUILD PANELS UI PASS');
 } catch(e) { console.error(e); process.exitCode=1; }
 finally { win.destroy();server.server.close();app.exit(process.exitCode||0); }
});
