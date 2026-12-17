// Exercise the real inventory and Codex with native pointer/keyboard input.
const assert = require('node:assert/strict');

module.exports = async function mechanicsInspection({win,run,wait,item,lattice}) {
  const layers = () => run(() => document.querySelectorAll('.inspection-tooltip:popover-open').length);
  const count = async n => { await wait(80); assert.equal(await layers(),n,'open inspection depth'); };
  const point = selector => run(selector => {
    const el = document.querySelector(selector);
    if (!el) throw Error('Missing '+selector);
    el.scrollIntoView({block:'nearest'});
    const r=el.getBoundingClientRect();
    const x=Math.floor(r.x+r.width/2), y=Math.floor(r.y+r.height/2);
    if (!el.contains(document.elementFromPoint(x,y))) throw Error('Obstructed '+selector+' by '+document.elementFromPoint(x,y)?.outerHTML.slice(0,170));
    return {x,y};
  },selector);
  const move = p => win.webContents.sendInputEvent({type:'mouseMove',...p});
  const dragTitle = async header => {
    const start=await point(header);
    const dx=await run(selector=>document.querySelector(selector).getBoundingClientRect().left>innerWidth/2?-55:55,header);
    move(start);await wait(25);
    win.webContents.sendInputEvent({type:'mouseDown',button:'left',clickCount:1,...start});
    win.webContents.sendInputEvent({type:'mouseMove',x:start.x+dx,y:start.y+16,modifiers:['leftButtonDown']});
    win.webContents.sendInputEvent({type:'mouseUp',button:'left',clickCount:1,x:start.x+dx,y:start.y+16});
    await wait(80);
    const end=await point(header);
    assert.ok(Math.abs(end.x-start.x-dx)<=2,header+' follows a title drag');
  };
  const click = async selector => {
    const p=await point(selector); move(p); await wait(30);
    for (const type of ['mouseDown','mouseUp']) win.webContents.sendInputEvent({type,button:'left',clickCount:1,...p});
    await wait(65);
  };
  const key = async keyCode => {
    for (const type of ['keyDown','keyUp']) win.webContents.sendInputEvent({type,keyCode});
    await wait(60);
  };
  const topic = key => '[data-inspect-topic="'+key+'"]';
  const hold = async (keyCode,down) => {
    win.webContents.sendInputEvent({type:down?'keyDown':'keyUp',keyCode});
    await wait(45);
  };
  const alt = async down => {
    await hold('Alt',down);
    assert.equal(await run(()=>document.documentElement.hasAttribute('data-inspecting')),down);
  };
  const rollWindows = () => run(()=>[...document.querySelectorAll('#tooltip:not(.hidden) .tt-roll-range')]
    .filter(el=>el.getClientRects().length).map(el=>el.textContent.trim()));
  await run(() => { const ui=__game.ui;ui.inventoryPages.request('character',__game.world().localSeat.id,'show');ui.folioSync(); });
  await run(function characterFrameExtent() {
    const sheet = document.querySelector('#char-sheet');
    const frame = sheet.querySelector('.inv-frame-chrome');
    const originalTab = sheet.querySelector('[data-stattab].active')?.dataset.stattab;
    const checkbox = () => sheet.querySelector('[data-statshowall]');
    const initial = checkbox().checked;
    const originalScroll = sheet.scrollTop;
    const measure = () => {
      const rect = frame.getBoundingClientRect();
      const last = sheet.querySelector('[data-sheet-breakdown]').lastElementChild.getBoundingClientRect();
      const crest = frame.querySelector('.inv-frame-crest.bottom').getBoundingClientRect();
      if (crest.top < last.bottom || Math.abs(crest.bottom - rect.bottom) > 1)
        throw Error('Character crest overlaps the statistics footer');
      if (Math.abs(frame.offsetHeight - sheet.scrollHeight) > 1)
        throw Error('Character frame does not cover the scrollable sheet');
      if (sheet.scrollTop && crest.bottom > sheet.getBoundingClientRect().bottom + 1)
        throw Error('Character footer is unreachable at the end of the list');
      return rect.height;
    };
    try {
      sheet.querySelector('[data-stattab="offense"]').click();
      if (checkbox().checked) checkbox().click();
      sheet.scrollTop = 0;
      const compact = measure();
      checkbox().click();
      sheet.scrollTop = sheet.scrollHeight;
      if (measure() <= compact || !sheet.scrollTop) throw Error('Unused statistics did not extend the frame');
      checkbox().click();
      sheet.scrollTop = 0;
      if (Math.abs(measure() - compact) > 1) throw Error('Character frame retained the old list height');
    } finally {
      if (originalTab) sheet.querySelector('[data-stattab="'+originalTab+'"]').click();
      if (checkbox().checked !== initial) checkbox().click();
      sheet.scrollTop = originalScroll;
    }
  });
  await run(function assertAttributeLayout() {
    const grid=document.querySelector('#char-sheet .sheet-attributes');
    const originalWidth=grid.style.inlineSize;
    try {
      for (const width of [275,205]) {
        grid.style.inlineSize=width+'px';
        for (const row of grid.children) {
          const link=row.querySelector('[data-inspect-topic]'), value=row.querySelector('.val');
          const reading=row.querySelector('.inspect-label'), text=document.createRange();text.selectNodeContents(reading);
          const name=text.getBoundingClientRect(), total=value.getBoundingClientRect(), cell=row.getBoundingClientRect();
          if(text.getClientRects().length!==1 || name.right>total.left+1 ||
            total.top>=name.bottom || total.right>cell.right+1 || row.scrollWidth>row.clientWidth+1)
            throw Error('Attribute does not fit at '+width+'px: '+link.textContent);
        }
        const [first,second]=grid.children;
        if ((first.offsetTop===second.offsetTop)!==(width===275)) throw Error('Attributes did not adapt to '+width+'px');
      }
    } finally { grid.style.inlineSize=originalWidth; }
  });
  const attack='#char-sheet .stat-row '+topic('stat/attackSpeed');
  const plain=await run(selector=>{
    const link=document.querySelector(selector), el=link.closest('.inspect-term').querySelector('.inspect-label');el.scrollIntoView({block:'nearest'});
    const r=el.getBoundingClientRect();
    return {x:Math.floor(r.left+r.width/2),y:Math.floor(r.top+r.height/2),decoration:getComputedStyle(el).textDecorationLine};
  },attack);
  assert.equal(plain.decoration,'none');
  move({x:plain.x,y:plain.y});await wait(80);
  assert.ok(await run(()=>document.querySelector('#tooltip:not(.hidden) .tt-title')?.textContent.includes('Attack Speed')));
  for(const type of ['mouseDown','mouseUp'])win.webContents.sendInputEvent({type,button:'left',x:plain.x,y:plain.y,clickCount:1});
  await count(0);
  await alt(true);
  await click(attack); await count(1);
  await dragTitle('.inspection-tooltip:popover-open .tt-title');
  const cardX=()=>run(()=>document.querySelector('.inspection-tooltip:popover-open').getBoundingClientRect().left);
  const fromX=await cardX();
  const direction=await run(()=>document.querySelector('.inspection-tooltip').getBoundingClientRect().left>innerWidth/2?'Left':'Right');
  for(const type of ['keyDown','keyUp']) win.webContents.sendInputEvent({type,keyCode:direction,modifiers:['shift']});
  await wait(60);
  assert.ok(Math.abs(await cardX()-fromX)>=14,'Shift and an arrow move the focused detail');
  await alt(false);await count(1);
  await run(() => __game.step(32,25)); await count(1);
  await click('.inspection-tooltip '+topic('stat/castSpeed')); await count(2);
  assert.equal(await run(()=>document.querySelectorAll('.inspection-tooltip:last-of-type [data-inspect-topic]').length),3,'Cast Speed stays local');
  await click('.inspection-tooltip:last-of-type [data-inspect-back]');await count(1);
  assert.equal(await run(()=>document.activeElement.dataset.inspectTopic),'stat/castSpeed');
  await alt(true);
  await click('.inspection-tooltip '+topic('stat/castSpeed')); await count(2);
  await click('.inspection-tooltip:last-of-type '+topic('stat/attackSpeed')); await count(1);
  await key('Escape'); await count(0);
  assert.equal(await run(()=>document.activeElement.dataset.inspectTopic),'stat/attackSpeed');
  const complete=await run(()=>{
    const tabs=[...document.querySelectorAll('[data-stattab]')].map(el=>el.dataset.stattab);
    for (const tab of tabs) {
      document.querySelector('[data-stattab="'+tab+'"]').click();
      for (const row of document.querySelectorAll('#char-sheet .stat-row,#char-sheet .attr-row'))
        if (!row.querySelector('[data-inspect-topic]')) return false;
    }
    return true;
  });
  assert.ok(complete,'every visible Character row is inspectable across tabs');
  const face='#char-sheet .sheet-skill-face [data-inspect-topic]';
  await click(face);await count(1);
  assert.match(await run(()=>document.querySelector('.skill-reference-source').innerText),/Learned art/);
  const originalLevel=await run(()=>{
    const seat=__game.world().localSeat,id=document.querySelector('[data-sheet-inspect]').value;
    const skill=seat.meta.knownSkills.get(id),previous=skill.level;
    skill.level=1;
    return previous;
  });
  await wait(750);
  assert.match(await run(()=>document.querySelector('.skill-reference-source').innerText),/Lv 1\b/);
  await run(level=>{
    const seat=__game.world().localSeat,id=document.querySelector('[data-sheet-inspect]').value;
    seat.meta.knownSkills.get(id).level=level;
  },originalLevel);
  await key('Escape');await count(0);
  await run(() => {
    const select=document.querySelector('[data-sheet-inspect]');select.value='shield_up';
    select.dispatchEvent(new Event('change',{bubbles:true}));
  });
  const guard='stat/guardStrength';
  await click('#char-sheet .sheet-skill-metric '+topic('rule/guardStance')); await count(1);
  await click('.inspection-tooltip '+topic(guard)); await count(2);
  assert.match(await run(()=>document.querySelector('.inspection-tooltip:last-of-type').innerText),/Block Value/);
  await key('Escape');await key('Escape');await count(0);
  await click('#char-sheet .sheet-skill-face '+topic('skill/shield_up'));await count(1);
  await click('.inspection-tooltip '+topic(guard));await count(2);
  await key('Escape');await key('Escape');await count(0);
  await run(()=>{const ui=__game.ui;ui.openSkillTree('shield_up');ui.folioSync();});
  move(await point('#skill-tree-shield_up .st-node[data-node="shield_drill"]'));await wait(130);
  assert.match(await run(()=>document.querySelector('#tooltip:not(.hidden) .tt-title')?.textContent),/Shield Drill/);
  await click('#tooltip '+topic(guard));await count(1);
  await click('.inspection-tooltip '+topic('stat/blockValue'));await count(2);
  await key('Escape');await key('Escape');await count(0);
  await run(item=>{
    const ui=__game.ui,w=__game.world(),seat=w.localSeat;
    w.unlearnSkill('firebolt');
    ui.hideAll(); Object.assign(item,{uid:88888,x:0,y:0});seat.meta.items=[item];ui.toggleInventory();ui.folioSync();
  },item);
  const tile='[data-bag-item][data-item-uid="88888"]', proc='proc/emberbrand_rekindle';
  await alt(false);
  const tilePoint=await point(tile);move(tilePoint);await wait(150);
  const effect='#tooltip '+topic(proc);
  assert.deepEqual(await rollWindows(),[],'compact items hide roll windows');
  const ordinary=await run(effect=>{
    const card=document.querySelector('#tooltip'),names=card.querySelectorAll(effect);
    return {sticky:card.classList.contains('tt-interactive'),count:names.length,line:names[0]?.closest('div')?.innerText,
      linkedStats:card.querySelectorAll('[data-inspect-topic^="stat/"]').length,
      footer:card.textContent.includes('Triggered effects')};
  },effect);
  assert.equal(ordinary.sticky,false);assert.equal(ordinary.count,1);assert.equal(ordinary.footer,false);
  assert.ok(ordinary.linkedStats>0,'the same card exposes ordinary item modifiers for inspection');
  assert.match(ordinary.line,/\d+(?:\.\d+)?% chance to trigger The Rekindling/);
  await alt(true);assert.ok(await run(()=>document.querySelector('#tooltip').classList.contains('tt-interactive')));
  const expectedRanges = await rollWindows();
  assert.ok(expectedRanges.some(range=>range.includes('–')),'holding Inspect reveals tier endpoints');
  await alt(false);assert.ok(await run(()=>!document.querySelector('#tooltip').classList.contains('tt-interactive')));
  assert.deepEqual(await rollWindows(),[],'releasing Inspect hides tier endpoints');
  await alt(true);
  const linkPoint=await point(effect);
  for(let i=1;i<=8;i++) { move({x:Math.round(tilePoint.x+(linkPoint.x-tilePoint.x)*i/8),y:Math.round(tilePoint.y+(linkPoint.y-tilePoint.y)*i/8)}); await wait(35); }
  await wait(350);
  await dragTitle('#tooltip .tt-title');
  await click(effect);await count(1);
  const title=await run(()=>document.querySelector('.inspection-tooltip .tt-title').textContent);
  await alt(false);await count(1);
  assert.deepEqual(await rollWindows(),[],'a pinned proc keeps its source open without keeping roll windows visible');
  await alt(true);
  assert.deepEqual(await rollWindows(),expectedRanges,'holding Inspect again restores the same rolls on the pinned source');
  assert.ok(await run(()=>!!document.querySelector('.inspection-tooltip .tt-art-name [data-inspect-topic="skill/firebolt"]')),'the proc references the colored Art by identity');
  await click('.inspection-tooltip '+topic('skill/firebolt'));await count(2);
  assert.ok(await run(()=>!!document.querySelector('.skill-reference-title .tt-art-name')),'reference title carries the Art color');
  assert.match(await run(()=>document.querySelector('.skill-reference-source').innerText),/Art reference · Lv 1/);
  assert.match(await run(()=>document.querySelector('.skill-reference-metric').innerText),/Average direct hit/);
  await click('.inspection-tooltip:last-of-type '+topic('status/burn'));await count(3);
  assert.ok(await run(()=>{
    const visible = [...document.querySelectorAll('.inspection-tooltip:popover-open')].filter(el=>getComputedStyle(el).visibility==='visible');
    const [a,b]=visible.map(el=>el.getBoundingClientRect());
    return visible.length===2 && Math.min(a.width,b.width)>=340 && (a.right<=b.left||b.right<=a.left);
  }),'only two full-width cards share the viewport');
  await key('Escape');await count(2);
  await key('Escape');await count(1);await key('Escape');await count(0);
  assert.ok(await run(()=>!!document.querySelector('[data-bag-item][data-item-uid="88888"]')),'reading a proc preserves the item');
  await alt(false);move({x:1,y:1});await key('Tab');
  await run(tile=>document.querySelector(tile).focus(),tile);
  const focusIsInItem = () => run(()=>document.activeElement.matches('#tooltip [data-inspect-topic]'));
  const bind='#escape-menu [data-rebind="inspectTooltips"]';
  const keyOptions = () => run(()=>{
    const ui=__game.ui;ui.showEscapeMenu();document.getElementById('esc-keys').click();
    document.querySelector('#escape-menu [data-opttab="controls"]').click();
  });
  for (const dwell of [0,500]) {
    await hold('Alt',true);
    assert.deepEqual(await rollWindows(),expectedRanges,'holding Inspect on a keyboard-focused item reveals its rolls');
    await hold('Alt',false);
    assert.deepEqual(await rollWindows(),[],'releasing Inspect hides rolls while keyboard navigation continues');
    assert.ok(await run(()=>document.activeElement.matches('#tooltip [data-inspect-topic]')),'keyboard focus enters item details via unified Inspect bind');
    await key('Enter');await count(1);await key('Escape');await count(0);
    await wait(dwell);
    assert.ok(await run(()=>document.activeElement.matches('#tooltip:not(.hidden) [data-inspect-topic]')),'the item keeps focus through the pointer crossing delay');
    await key('Escape');
    assert.ok(await run(tile=>document.activeElement.matches(tile),tile),'keyboard returns to the gear tile');
  }
  await keyOptions();
  await click('#escape-menu [data-opttab="interface"]');
  assert.equal(await run(s=>!!document.querySelector(s),bind),false,'Inspect rebind row lives once in Keyboard');
  assert.equal(await run(()=>!!document.querySelector('#escape-menu [data-rebind="focusItemTooltip"]')),false,'redundant focusItemTooltip bind is retired');
  await click('#escape-menu [data-opttab="controls"]');
  await click(bind);await key('Y');
  assert.equal(await run(()=>__game.settings().keybinds.inspectTooltips),'y');
  await run(()=>{__game.ui.hideEscapeMenu();document.activeElement.blur();});
  move({x:1,y:1});await wait(70);move(await point(tile));await wait(130);
  await hold('Y',true);
  assert.deepEqual(await rollWindows(),expectedRanges,'the rebound Inspect key reveals rolls on a hovered item');
  await hold('Y',false);assert.equal(await focusIsInItem(),true,'new binding enters a pointer-hovered item');
  assert.deepEqual(await rollWindows(),[],'releasing the rebound key hides rolls');
  await key('Tab');assert.equal(await focusIsInItem(),true,'Tab moves between item links');
  await key('Escape');
  await keyOptions();await click(bind);await key('Backspace');
  assert.equal(await run(()=>__game.settings().keybinds.inspectTooltips),'','Backspace unbinds Inspect');
  await click(bind);await key('Alt');
  await run(()=>__game.ui.hideEscapeMenu());
  await run(lattice=>{
    const ui=__game.ui,seat=__game.world().localSeat;
    ui.hideAll(); seat.meta.items=[{...lattice,uid:88889,x:0,y:0}]; ui.toggleInventory(); ui.folioSync();
  },lattice);
  move({x:1,y:1});await wait(60);
  move(await point('[data-bag-item][data-item-uid="88889"]'));await wait(150);await alt(true);
  const relay='#tooltip '+topic('stat/relayStatus_grounding');
  assert.match(await run(selector=>document.querySelector(selector).innerText,relay),/Redirects incoming Shock/);
  await click(relay);await count(1);
  await click('.inspection-tooltip '+topic('status/shock'));await count(2);
  await key('Escape');await key('Escape');await count(0);await alt(false);
  await keyOptions();
  await click(bind);
  await key('J');
  assert.equal(await run(()=>__game.settings().keybinds.inspectTooltips),'j');
  const inspecting = ()=>run(()=>document.documentElement.hasAttribute('data-inspecting'));
  for (const [keyCode,expected] of [['Alt',false],['J',true]]) {
    win.webContents.sendInputEvent({type:'keyDown',keyCode});await wait(45);
    assert.equal(await inspecting(),expected);
    win.webContents.sendInputEvent({type:'keyUp',keyCode});await wait(45);
    assert.equal(await inspecting(),false);
  }
  assert.equal(await run(()=>document.querySelector('#escape-menu [data-rebind="inspectTooltips"]').textContent),'J');
  await click('#escape-menu [data-rebind="inspectTooltips"]');await key('Escape');
  assert.equal(await run(()=>__game.settings().keybinds.inspectTooltips),'j');
  await click('#escape-menu [data-rebind="inspectTooltips"]');await key('Alt');
  await click('#escape-menu [data-opttab="interface"]');
  await run(()=>{
    const ui=__game.ui, option=document.querySelector('#escape-menu #opt-inspectionAlways');option.click();
    if (!__game.settings().inspectionAlways || !document.documentElement.hasAttribute('data-inspecting')) throw Error('Always-on inspection not applied');
    ui.hideEscapeMenu();
  });
  await run(item=>{
    const ui=__game.ui;ui.hideAll();__game.settings().tooltipDetail='full';
    __game.world().localSeat.meta.items=[{...item,uid:88888,x:0,y:0}];ui.toggleInventory();ui.folioSync();
  },item);
  move({x:1,y:1});await wait(60);move(await point(tile));await wait(150);
  assert.ok(await run(()=>document.querySelector('#tooltip:not(.hidden)').classList.contains('tt-interactive')));
  assert.deepEqual(await rollWindows(),[],'full cards with always-on links start without roll windows');
  await hold('Alt',true);assert.deepEqual(await rollWindows(),expectedRanges);
  await hold('Alt',false);assert.deepEqual(await rollWindows(),[],'always-on links do not latch the roll windows');
  await hold('Alt',true);
  await run(()=>window.dispatchEvent(new Event('blur')));
  assert.deepEqual(await rollWindows(),[],'losing window focus clears a held Inspect key');
  await hold('Alt',false);
  await run(()=>{__game.settings().tooltipDetail='compact';__game.ui.hideAll();__game.ui.showCodex('reference');});
  await run(title=>{
    const input=document.querySelector('[data-cx-search]');input.value=title;input.dispatchEvent(new Event('input'));
  },title);
  assert.equal(await run(()=>document.querySelector('#cx-entry-title').textContent),title);
  await click('.cx-related '+topic('status/burn'));await count(1);
  await click('.inspection-tooltip .inspect-more summary');
  await click('.inspection-tooltip .inspect-more '+topic('stat/effectDuration'));await count(2);
  await key('Escape');await count(1);await key('Escape');await count(0);
  assert.equal(await run(()=>document.querySelector('#cx-entry-title')?.textContent),title);
  win.setContentSize(854,620); await wait(180);
  await run(()=>{document.querySelector('.cx-grid button')?.click();});
  await click('.cx-related '+topic('status/burn'));await count(1);
  assert.ok(await run(()=>{const card=document.querySelector('.inspection-tooltip'),r=card.getBoundingClientRect();
    return r.left>=0&&r.right<=innerWidth+1&&r.top>=0&&r.bottom<=innerHeight+1&&!!getComputedStyle(card).getPropertyValue('--inv-light').trim();}));
  await key('Escape');await count(0);
  // Drive real topic readers from one stable anchor, independent of which
  // high-level arts this test character has discovered or can afford.
  await run(()=>__game.ui.hideAll());
  win.setContentSize(600,410);await wait(180);
  const scale=await run(()=>{
    const style=document.documentElement.style, original=style.getPropertyValue('--ui-scale');
    style.setProperty('--ui-scale','1.5');
    const start=document.createElement('button');
    start.id='inspect-fixture';start.textContent='Inspect';start.dataset.inspectTopic='skill/panacea_and_pestilence';
    start.style.cssText='position:fixed;top:40px;left:10px;z-index:10000';
    document.body.append(start);
    return original;
  });
  await click('#inspect-fixture');await count(1);
  const fits=()=>run(()=>{
    const visible=[...document.querySelectorAll('.inspection-tooltip:popover-open')].filter(el=>getComputedStyle(el).visibility==='visible');
    if(visible.length!==1)return false;
    const card=visible[0],body=card.querySelector('[data-inspect-content]'),r=card.getBoundingClientRect();
    return r.left>=0&&r.right<=innerWidth+1&&r.bottom<=innerHeight+1&&r.top>=0&&
      body.scrollWidth<=body.clientWidth+1&&card.scrollWidth<=card.clientWidth+1;
  });
  assert.ok(await fits(),'dense art stays in bounds at 150%');
  assert.ok(await run(()=>{
    const body=document.querySelector('[data-inspect-content]'), rows=[...body.querySelectorAll('.inspect-values dt')];
    return body.scrollHeight>body.clientHeight && rows.length>8 && rows.every(dt=>dt.offsetHeight<=parseFloat(getComputedStyle(dt).lineHeight)+1);
  }),'long values wrap before their labels get squeezed');
  await click('.inspection-tooltip [data-inspect-close]');
  await run(()=>document.getElementById('inspect-fixture').dataset.inspectTopic='rule/livingWrit');
  await click('#inspect-fixture');
  await click('.inspection-tooltip .inspect-more summary');
  const scroll=await run(()=>{
    const body=document.querySelector('[data-inspect-content]');
    body.scrollTop=body.scrollHeight;return body.scrollTop;
  });
  assert.ok(scroll>0 && await fits());
  await click('.inspection-tooltip .inspect-more '+topic('stat/effectDuration'));await count(2);
  assert.ok(await fits(),'only the current card is visible when two would overlap');
  await click('.inspection-tooltip:last-of-type [data-inspect-back]');await count(1);
  assert.ok(await run(scroll=>document.querySelector('.inspect-more').open &&
    Math.abs(document.querySelector('[data-inspect-content]').scrollTop-scroll)<2 &&
    document.activeElement.dataset.inspectTopic==='stat/effectDuration',scroll),'Back restores expanded links, scroll and focus');
  await key('Escape');await count(0);
  await run(scale=>{
    document.getElementById('inspect-fixture').remove();
    document.documentElement.style.setProperty('--ui-scale',scale);
  },scale);
  win.setContentSize(854,620);await wait(180);
  await run(()=>{
    const ui=__game.ui;ui.hideAll();ui.showEscapeMenu();document.getElementById('esc-keys').click();
    document.querySelector('[data-opttab="interface"]').click();document.getElementById('opt-inspectionAlways').click();
    if (__game.settings().inspectionAlways || document.documentElement.hasAttribute('data-inspecting')) throw Error('Hold Alt preference did not resume');
    ui.hideEscapeMenu();
  });
  await alt(true);
  await run(()=>window.dispatchEvent(new Event('blur')));
  assert.equal(await run(()=>document.documentElement.hasAttribute('data-inspecting')),false,'switching windows releases Alt');
  await alt(false);
  console.log('PASS Character layout, ordinary hover, advanced roll ranges, Art colors, movable details, Shield Up and Shield Drill inspection, keyboard entry and rebinding, Codex and narrow viewport.');
};
