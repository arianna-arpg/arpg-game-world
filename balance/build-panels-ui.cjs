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
const dir = path.join(__dirname, 'reports');
const wait = ms => new Promise(r => setTimeout(r, ms));
app.whenReady().then(async () => {
 const server = await startGameServer({ root: path.resolve(__dirname, '..', process.env.HOLLOW_WAKE_QA_DIST || 'dist'), savesDir: path.join(scratch,'saves') });
 const win = new BrowserWindow({ show:false, width:1600,height:1000, webPreferences:{ offscreen:true,backgroundThrottling:false } });
 const js = async s => {
  const result = await win.webContents.executeJavaScript(`(async()=>{try{return await (0,eval)(${JSON.stringify(s)});}catch(e){return {qaError:String(e.stack??e)};}})()`);
  if (result?.qaError) throw Error(result.qaError);
  return result;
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
  const dropSize = await js(`(()=>{const box=document.querySelector('[data-drop="rackFree"]'),old=box.cloneNode(false);old.style.display='block';old.style.minHeight='20px';old.innerHTML='<span>drag seats to reorder · drop a seat here (or press its ✕) to unlearn — the skill returns to your pack</span>';box.after(old);const sizes={current:box.getBoundingClientRect().height,original:old.getBoundingClientRect().height};old.remove();return sizes;})()`);
  console.log('UNLEARN DROP',dropSize); assert.equal(dropSize.current,dropSize.original);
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
  assert(await js(`__game.ui.skillTooltip(${JSON.stringify(treeCase.id)}).description.startsWith(${JSON.stringify(treeCase.base)})`));
  const hover = async selector => {
   await js(`(()=>{const e=document.querySelector(${JSON.stringify(selector)});if(!e)throw Error('Missing hover target');const r=e.getBoundingClientRect();e.dispatchEvent(new MouseEvent('mouseover',{bubbles:true,clientX:r.x+2,clientY:r.y+2}));})()`);
   return js(`document.querySelector('#tooltip').textContent`);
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
    ...[0,1,2,3].map(point), treeRow + ' .name [data-treeopen]',
    '.build-rack [data-skill-id="cleave"] [data-treeopen]']) await openTreeAt(selector);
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
  assert.equal(await js(`document.querySelectorAll('#skills-panel [data-treeopen="cleave"]').length`),3);
  console.log('TREE SURFACES PASS');
  await js(`document.querySelector('#tooltip').classList.add('hidden');void 0`);
  fs.writeFileSync(path.join(dir,'build-panels-skill-points.png'),(await win.webContents.capturePage()).toPNG());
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
  fs.writeFileSync(path.join(dir,'build-panels-skill-tree.png'),(await win.webContents.capturePage()).toPNG());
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
  await js(`document.querySelector('#tooltip').classList.add('hidden'); void 0`);
  fs.writeFileSync(path.join(dir,'build-panels-skills.png'),(await win.webContents.capturePage()).toPNG());
  await js(`document.querySelector('[data-passiveflap]').click(); void 0`); await wait(100);
  fs.writeFileSync(path.join(dir,'build-panels-passives.png'),(await win.webContents.capturePage()).toPNG());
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
    fs.writeFileSync(path.join(dir,'build-panels-full-skills.png'),(await win.webContents.capturePage()).toPNG());
   }
  }
  console.log('BUILD PANELS UI PASS');
 } catch(e) { console.error(e); process.exitCode=1; }
 finally { win.destroy();server.server.close();app.exit(process.exitCode||0); }
});
