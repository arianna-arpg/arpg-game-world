// Production board copy, hidden window and isolated saves/profile.
const { app, BrowserWindow } = require('electron');
const fs = require('node:fs'), path = require('node:path'), assert = require('node:assert/strict');
const { startGameServer } = require('../launcher/server.cjs');
const dir = path.join(__dirname, 'reports');
fs.mkdirSync(dir, { recursive: true });
app.setPath('userData', path.join(dir, 'bounty-ui-profile-' + process.pid));
app.disableHardwareAcceleration();
app.whenReady().then(async () => {
  const timer = setTimeout(() => app.exit(1), 55000);
  const server = await startGameServer({root:path.resolve(__dirname,'../dist'),savesDir:path.join(dir,'bounty-ui-saves-'+process.pid)});
  const win = new BrowserWindow({show:false,width:1400,height:1000,webPreferences:{offscreen:true,backgroundThrottling:false}});
  const errors=[];
  win.webContents.on('console-message',(_event,level,message)=>{if(level>=3) errors.push(message);});
  try {
    await win.loadURL(server.url);
    await win.webContents.executeJavaScript(`(() => {
      Object.defineProperty(navigator,'getGamepads',{value:()=>[]});
      __game.account().ledger.prologue_lived=1;
      __game.devStartRun('warrior'); __game.ui.hideAll();
      const w=__game.world(); w.account.features.add('bounty_board');
      w.loadZone('crossroads'); w.completedObjectives.add('crossroads'); w.loadZone('lastlight');
      Object.assign(w.player.pos,w.townSeat('bounty_board')); w.armBountyBoard();
      __game.ui.showBounties(undefined,'lastlight'); __game.step(2);
    })()`);
    for(const [width,height] of [[1400,1000],[1000,720]]) {
      win.setContentSize(width,height);
      await new Promise(r=>setTimeout(r,200));
      const result=await win.webContents.executeJavaScript(`(() => {
        const p=document.getElementById('bounty-menu'),r=p.getBoundingClientRect();
        return {text:p.innerText,rect:[r.x,r.y,r.width,r.height],scroll:p.scrollWidth,client:p.clientWidth};
      })()`);
      assert(result.text.includes('Route:')); assert(result.text.includes('Target Lv'));
      assert(result.text.includes('Reward:')); assert(!result.text.includes('Check target and approach levels'));
      assert(result.rect[0]>=-1 && result.rect[0]+result.rect[2]<=width+1);
      assert(result.scroll<=result.client+1);
      fs.writeFileSync(path.join(dir,`bounty-board-${width}.png`),(await win.webContents.capturePage()).toPNG());
      fs.writeFileSync(path.join(dir,`bounty-board-${width}.json`),JSON.stringify(result,null,2));
    }
    await win.webContents.executeJavaScript(`(() => {
      const w=__game.world();
      w.update=()=>{}; // Keep the visual fixtures fixed while the two viewports are captured.
      w.account.features.add('bounty_lock_1');
      w.account.features.add('bounty_lock_2');
      const base={boardId:'lastlight',beat:0,zoneId:'crossroads'};
      w.bountyOffers=[
        {...base,id:'bounty_ui_passive',kind:'charge',locked:true,
          pay:{level:8,passivePoints:1}},
        {...base,id:'bounty_ui_survey',kind:'survey',zoneId:'lastlight',survey:{count:3,zones:[],minLevel:1},
          pay:{level:8,xp:80,essence:[{essence:'coarse',count:3},{essence:'glimmering',count:2}]}},
        {...base,id:'bounty_ui_writ',kind:'gather',gather:{count:3,claimed:0},
          pay:{level:8,craft:{category:'chest',complexity:2}}},
        {...base,id:'bounty_ui_hunt',kind:'cull',cull:{count:4,claimed:0},
          pay:{level:8,unique:{random:true},essence:[{essence:'coarse',count:4}]}},
        {...base,id:'bounty_ui_unique',kind:'charge',pay:{level:8,unique:{random:true,focused:true}}}
      ];
      __game.ui.refreshBounties();
    })()`);
    for(const [width,height] of [[1400,1000],[1000,720]]) {
      win.setContentSize(width,height);
      await new Promise(r=>setTimeout(r,200));
      const result=await win.webContents.executeJavaScript(`(() => {
        const p=document.getElementById('bounty-menu'),r=p.getBoundingClientRect();
        const notes=[...p.querySelectorAll('.bounty-note')].map(n=>({
          id:n.dataset.bountyNoteId,lane:n.dataset.lane,cut:n.dataset.cut,fastener:n.dataset.fastener,
          locked:n.dataset.locked==='1',
          left:parseFloat(n.style.left),top:parseFloat(n.style.top),
          rot:n.style.getPropertyValue('--note-rot'),z:Number(n.style.zIndex)
        }));
        return {text:p.innerText,rect:[r.x,r.y,r.width,r.height],scroll:p.scrollWidth,client:p.clientWidth,notes};
      })()`);
      fs.writeFileSync(path.join(dir,`bounty-quality-${width}.json`),JSON.stringify(result,null,2));
      assert(result.text.includes('Route: your choice'));
      assert(result.text.includes('1 Passive Point'));
      assert(result.text.includes('80 XP')); assert(result.text.includes('rarer odds'));
      assert(result.text.includes('empowered marks'));
      assert.equal(result.notes.length, 5, 'All 5 physical postings must render on the corkboard');
      assert(new Set(result.notes.map(n => n.cut)).size >= 4 && result.notes.some(n => n.cut === 'ragged'),
        'Postings must display varied physical silhouettes including ragged torn field scraps');
      const pinnedNote = result.notes.find(n => n.locked);
      assert(pinnedNote && pinnedNote.z >= 1000 && result.notes.filter(n => !n.locked).every(n => n.z < pinnedNote.z),
        'Brass-tacked posting must remain in foreground z-tier above untacked postings');
      assert(result.rect[0]>=-1 && result.rect[0]+result.rect[2]<=width+1);
      assert(result.scroll<=result.client+1);
      fs.writeFileSync(path.join(dir,`bounty-quality-${width}.png`),(await win.webContents.capturePage()).toPNG());
    }
    // Verify tactile dragging, double-click straightening, and persistence across refreshes
    win.setContentSize(1400, 1000);
    const dragCheck = await win.webContents.executeJavaScript(`(() => {
      const p=document.getElementById('bounty-menu');
      const note=p.querySelector('[data-bounty-note-id="bounty_ui_hunt"]');
      const r0=note.getBoundingClientRect();
      const left0=parseFloat(note.style.left), top0=parseFloat(note.style.top);
      note.dispatchEvent(new PointerEvent('pointerdown',{bubbles:true,button:0,pointerId:1,clientX:r0.left+60,clientY:r0.top+40}));
      note.dispatchEvent(new PointerEvent('pointermove',{bubbles:true,button:0,pointerId:1,clientX:r0.left+130,clientY:r0.top+85}));
      note.dispatchEvent(new PointerEvent('pointerup',{bubbles:true,button:0,pointerId:1,clientX:r0.left+130,clientY:r0.top+85}));
      const left1=parseFloat(note.style.left), top1=parseFloat(note.style.top);
      note.dispatchEvent(new MouseEvent('dblclick',{bubbles:true}));
      const rotAfterDbl=note.style.getPropertyValue('--note-rot');
      __game.ui.refreshBounties();
      const noteRepainted=p.querySelector('[data-bounty-note-id="bounty_ui_hunt"]');
      return {
        moved: Math.abs(left1 - left0) > 10 || Math.abs(top1 - top0) > 10,
        persisted: parseFloat(noteRepainted.style.left) === left1 && parseFloat(noteRepainted.style.top) === top1,
        rotAfterDbl: noteRepainted.style.getPropertyValue('--note-rot')
      };
    })()`);
    assert(dragCheck.moved && dragCheck.persisted, 'Dragged posting must move smoothly and retain its arranged position across repaints');
    assert.equal(dragCheck.rotAfterDbl, '0deg', 'Double-clicking an angled posting must straighten it to 0deg');
    // Exercise Ritual-style Claim Shelf with standalone Unique + two independent
    // Choice Nests ("Choose 1 of 3" rings AND "Choose 2 of 4" boots) + aligned header buttons.
    await win.webContents.executeJavaScript(`(() => {
      const w=__game.world();
      const base={boardId:'lastlight',beat:0,zoneId:'crossroads'};
      w.completedObjectives.add('crossroads');
      w.bountyRewards.length=0;
      w.bountyHands=[
        {...base,id:'bounty_ui_settled',kind:'charge',
          pay:{
            level:8,
            passivePoints:1,
            unique:{random:true,focused:true},
            choices:[
              {pick:1,of:3,pool:'gear',category:'ring'},
              {pick:2,of:4,pool:'gear',category:'boots'}
            ],
            xp:120,
            essence:[{essence:'coarse',count:4},{essence:'glimmering',count:2}]
          }}
      ];
      w.activeQuests.push({questId:'bounty_ui_settled',zoneId:'crossroads',fieldDone:true});
      w.turnInBounty('bounty_ui_settled');
      __game.ui.refreshBounties();
    })()`);
    win.setContentSize(1400, 1000);
    await new Promise(r=>setTimeout(r,250));
    const shelfRes = await win.webContents.executeJavaScript(`(() => {
      const p=document.getElementById('bounty-menu'),r=p.getBoundingClientRect();
      const shelf=p.querySelector('.bounty-shelf');
      const nests=[...p.querySelectorAll('.bounty-choice-nest')].map(el=>el.querySelector('.bounty-choice-badge')?.innerText);
      const invBtn=p.querySelector('button[data-bounty-open-inv]')?.getBoundingClientRect();
      const takeAllBtn=p.querySelector('button[data-bounty-take-all]')?.getBoundingClientRect();
      const acceptEnabled=[...p.querySelectorAll('button[data-bounty-accept]')].some(b=>!b.disabled);
      return {
        text:p.innerText,hasShelf:!!shelf,isHigh:shelf?.classList.contains('is-high'),
        nests,
        btnAlign:invBtn&&takeAllBtn?{topDiff:Math.abs(invBtn.top-takeAllBtn.top),hDiff:Math.abs(invBtn.height-takeAllBtn.height)}:null,
        acceptEnabled,rect:[r.x,r.y,r.width,r.height],scroll:p.scrollWidth,client:p.clientWidth
      };
    })()`);
    assert(shelfRes.hasShelf && shelfRes.isHigh, 'Claim Shelf must highlight posted Unique reward');
    assert(/bounty completed/i.test(shelfRes.text) && shelfRes.text.includes('+1 Passive Point') && shelfRes.text.includes('+120 XP'));
    assert.equal(shelfRes.nests.length, 2, 'Two independent Choice Nests must render');
    assert(shelfRes.btnAlign && shelfRes.btnAlign.topDiff <= 1 && shelfRes.btnAlign.hDiff <= 1, 'Inventory and Take All buttons must be pixel-aligned');
    assert(shelfRes.acceptEnabled, 'Accepting next bounty must stay enabled while rewards are deferred on the shelf');
    assert(shelfRes.scroll<=shelfRes.client+1);
    fs.writeFileSync(path.join(dir,'bounty-shelf-1400.png'),(await win.webContents.capturePage()).toPNG());
    // Open Inventory, click Take All (claims ONLY the standalone Unique!), then pick 1 from Nest 1 (dissolves Nest 1) and 1 from Nest 2 (leaves "Choose 1 more ●○")
    await win.webContents.executeJavaScript(`(() => {
      const w=__game.world();
      const bag0=w.localSeat.meta.items.length;
      document.querySelector('#bounty-menu button[data-bounty-open-inv]')?.click();
      document.querySelector('#bounty-menu button[data-bounty-take-all]')?.click();
      // Pick 1 from first nest (Choose 1 of 3 -> dissolves rest of first nest)
      document.querySelectorAll('#bounty-menu .bounty-choice-nest')[0]?.querySelector('button[data-bounty-take]')?.click();
      // Pick 1st of 2 from second nest (Choose 2 of 4 -> becomes Choose 1 more ●○ with 3 options left)
      document.querySelector('#bounty-menu .bounty-choice-nest')?.querySelector('button[data-bounty-take]')?.click();
      const badgeAfter = document.querySelector('#bounty-menu .bounty-choice-badge')?.innerText ?? '';
      window.__afterShelf = { bagDelta: w.localSeat.meta.items.length - bag0, remaining: w.bountyRewards.length, badgeAfter };
    })()`);
    await new Promise(r=>setTimeout(r,250));
    const afterShelf = await win.webContents.executeJavaScript(`window.__afterShelf`);
    assert.equal(afterShelf.bagDelta, 3, 'Take All (1 standalone) + 1 pick from Nest 1 + 1 pick from Nest 2 = 3 items in Inventory');
    assert.equal(afterShelf.remaining, 3, '3 options must remain in the Choose 2 of 4 nest with 1 pick left');
    assert(/choose 1 more/i.test(afterShelf.badgeAfter), 'Multi-pick nest must update to Choose 1 more');
    fs.writeFileSync(path.join(dir,'bounty-shelf-pack-1400.png'),(await win.webContents.capturePage()).toPNG());
    assert.deepEqual(errors,[]);
    console.log('PASS production bounty board: aligned buttons, Ritual Claim Shelf, independent & multi-pick Choice Nests, no errors');
  } finally { clearTimeout(timer); win.destroy(); server.server.close(); app.quit(); }
}).catch(e=>{console.error(e);app.exit(1);});
