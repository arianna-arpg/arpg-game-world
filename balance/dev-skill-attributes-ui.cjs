// Build first. Real developer toggle, hidden renderer, isolated test saves.
const { app, BrowserWindow } = require('electron');
const fs = require('node:fs'), path = require('node:path'), assert = require('node:assert/strict');
const { startGameServer } = require('../launcher/server.cjs');
const { makeTempDir } = require('../scripts/temp-dir.cjs');
const scratch = makeTempDir('hw-dev-gems-');
const dir = path.join(__dirname, 'reports'); fs.mkdirSync(dir, { recursive: true });
const logfile = path.join(dir, 'dev-skill-attributes-ui.log'); fs.writeFileSync(logfile, 'START\n');
const log = value => fs.appendFileSync(logfile, JSON.stringify(value) + '\n');
app.setPath('userData', path.join(scratch, 'profile'));
app.disableHardwareAcceleration(); app.commandLine.appendSwitch('disable-gpu');
app.whenReady().then(async () => {
  const timeout = setTimeout(() => { log('TIMEOUT'); app.exit(1); }, 90000);
  const server = await startGameServer({ root: path.resolve(__dirname, '../dist'), savesDir: path.join(scratch, 'saves') });
  const win = new BrowserWindow({ show: false, width: 1400, height: 1000, webPreferences: { offscreen: true, backgroundThrottling: false } });
  const js = async code => {
    const result = await win.webContents.executeJavaScript(`(async()=>{try{return await (0,eval)(${JSON.stringify(code)});}catch(e){return {qaError:String(e.stack??e)};}})()`);
    if (result?.qaError) throw Error(result.qaError); return result;
  };
  try {
    await win.loadURL(server.url + '?dev');
    const initial = await js(`(() => {
      const button=name=>[...document.querySelectorAll('button')].find(b=>b.textContent===name);
      button('🔧 Dev').click();button('Gems').click();
      window.skillAttributeQA={button};
      const b=document.querySelector('[data-dev-skill-attributes]');
      return {disabled:b.disabled,pressed:b.getAttribute('aria-pressed')};
    })()`);
    assert(initial.disabled);assert.equal(initial.pressed,'false');
    const enabled = await js(`(() => {
      __game.account().ledger.prologue_lived=1;__game.devStartRun('warrior');__game.ui.hideAll();
      const w=__game.world();w.player.invulnerable=true;skillAttributeQA.button('Gems').click();
      const b=document.querySelector('[data-dev-skill-attributes]');
      const blocked=!!w.reqShortfall('firebolt'),attrs=JSON.stringify(w.meta.attrs);
      const row=document.querySelector('[data-gem-id="firebolt"]');
      if(!row)throw Error('Firebolt dev spawn missing');row.click();
      const item=w.meta.items.find(i=>i.gem?.kind==='skill'&&i.gem.skillId==='firebolt');
      const refused=!w.learnSkill(item.uid);b.click();
      const learned=w.learnSkill(item.uid),inst=w.meta.knownSkills.get('firebolt');
      return {blocked,refused,learned,on:w.devIgnoreSkillAttributes,pressed:b.getAttribute('aria-pressed'),
        noShortfall:w.reqShortfall('firebolt')===undefined,castAllowed:w.castReqRefusal(w.player,inst)===undefined,
        unchanged:attrs===JSON.stringify(w.meta.attrs)};
    })()`);
    log(enabled);assert(enabled.blocked&&enabled.refused&&enabled.learned&&enabled.on&&enabled.noShortfall&&enabled.castAllowed&&enabled.unchanged);
    assert.equal(enabled.pressed,'true');
    const catalog = await js(`(() => {
      const {button} = skillAttributeQA;
      const q = document.querySelector('[aria-label="Search Arts and Inscriptions"]');
      const kind = document.querySelector('[aria-label="Catalogue type"]');
      const tagSearch = document.querySelector('[aria-label="Find an Art tag"]');
      const filters = tagSearch.closest('details'), summary = filters.querySelector('summary');
      const tag = value => filters.querySelector('input[type="checkbox"][value="' + value + '"]');
      const row = id => document.querySelector('[data-gem-id="' + id + '"]');
      const shown = el => !!el.getClientRects().length;
      const set = (el, value, event = 'input') => { el.value = value; el.dispatchEvent(new Event(event)); };
      if (filters.open) throw Error('Tags should start collapsed');
      const artGroup = row('seed_volley').closest('section');
      const all = [...artGroup.querySelectorAll('button')];
      const cultivar = all.filter(el => el.querySelector('small').textContent.split(' · ').includes('cultivar'));
      set(kind, 'art', 'change'); summary.click(); set(tagSearch, 'CuLt');
      if (!shown(tag('cultivar')) || shown(tag('spell'))) throw Error('Tag search did not narrow the choices');
      tag('cultivar').click();
      if (all.filter(shown).length !== cultivar.length || !cultivar.every(shown) || shown(row('scion_wax')))
        throw Error('Cultivar Arts do not match the catalogue tags');
      set(tagSearch, ''); tag('attack').click();
      if (!shown(row('seed_volley')) || shown(row('rootstock_bulb'))) throw Error('Selected Art tags must intersect');
      set(q, 'SEED_VOLLEY'); summary.click();
      button('Items').click(); button('Gems').click();
      if (filters.open || !tag('attack').checked || !tag('cultivar').checked || all.filter(shown).length !== 1 ||
          !shown(row('seed_volley'))) throw Error('Collapsed tags or the combined ID search were lost');
      q.parentElement.querySelector('input[type="number"]').value = '7';
      row('seed_volley').click();
      set(q, ''); set(kind, 'inscription', 'change'); summary.click(); tag('attack').click();
      if (!shown(row('runner_rhizome')) || !shown(row('scion_wax')) || !shown(row('fevered_clause')) || shown(row('chaotic_discharge')))
        throw Error('Inscription tag requirements');
      tag('channel').click();
      if (!shown(row('chaotic_discharge'))) throw Error('Channel should include Chaotic Discharge');
      tag('guard').click();
      if (shown(row('chaotic_discharge'))) throw Error('The Guard veto must win over the Channel match');
      if (!shown(row('runner_rhizome')) || !shown(row('scion_wax')))
        throw Error('Adding Guard should keep Creeping Stolon and Grafting Wax in the tag results');
      row('scion_wax').click();
      const items = __game.world().meta.items.map(i => i.gem);
      if (!items.some(g => g?.skillId === 'seed_volley' && g.level === 7) ||
          !items.some(g => g?.supportId === 'scion_wax' && g.level === 7)) throw Error('Filtered level-seven grants');
      set(q, 'no-such-gem-in-the-catalogue');
      if (!shown(filters.parentElement.lastElementChild) || shown(row('scion_wax'))) throw Error('Empty results feedback');
      button('Clear tags').click(); set(q, ''); set(kind, 'all', 'change'); summary.click();
      if (tag('cultivar').checked || all.filter(shown).length !== all.length || !shown(row('scion_wax'))) throw Error('Clear filters');
      return {arts:all.length, cultivar:cultivar.length};
    })()`);
    log(catalog);
    win.setContentSize(390, 620);
    const key = async keyCode => {
      win.webContents.sendInputEvent({type:'keyDown',keyCode});
      win.webContents.sendInputEvent({type:'char',keyCode:keyCode === 'Return' ? '\r' : ' '});
      win.webContents.sendInputEvent({type:'keyUp',keyCode});
      await js('new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve)))');
    };
    await js(`document.querySelector('[aria-label="Find an Art tag"]').closest('details').querySelector('summary').focus()`);
    await key('Return');
    await js(`document.querySelector('[aria-label="Art tags"] input[value="cultivar"]').focus()`);
    await key('Space');
    const narrow = await js(`(() => {
      const box = document.querySelector('[aria-label="Art tags"] input[value="cultivar"]'), details = box.closest('details'), result = document.querySelector('[data-gem-id="seed_volley"]');
      result.scrollIntoView({block:'nearest'}); const r = result.getBoundingClientRect();
      return {checked:box.checked, open:details?.open, visible:r.height>0,
        inBounds:r.left >= 0 && r.right <= innerWidth && r.top >= 0 && r.bottom <= innerHeight,
        reachable:result.contains(document.elementFromPoint(r.left + 5, r.top + r.height / 2))};
    })()`);
    assert.deepEqual(narrow, {checked:true,open:true,visible:true,inBounds:true,reachable:true},
      'narrow catalogue keyboard and layout: ' + JSON.stringify(narrow));
    await js(`(() => { skillAttributeQA.button('Clear tags').click();
      document.querySelector('[aria-label="Find an Art tag"]').closest('details').open=false; })()`);
    win.setContentSize(1400, 1000);
    await js('new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve)))');
    fs.writeFileSync(path.join(dir,'dev-skill-attributes-enabled.png'),(await win.webContents.capturePage()).toPNG());
    const disabled = await js(`(() => {
      document.querySelector('[data-dev-skill-attributes]').click();
      const w=__game.world(),inst=w.meta.knownSkills.get('firebolt');
      const normal=!w.devIgnoreSkillAttributes&&!!w.reqShortfall('firebolt')&&!!w.castReqRefusal(w.player,inst);
      document.querySelector('[data-dev-skill-attributes]').click();
      w.clientActionHook=()=>{};skillAttributeQA.button('Gems').click();
      const client=document.querySelector('[data-dev-skill-attributes]').disabled&&!!w.reqShortfall('firebolt');
      w.clientActionHook=undefined;__game.devStartRun('warrior');skillAttributeQA.button('Gems').click();
      const b=document.querySelector('[data-dev-skill-attributes]');
      return {normal,client,newRun:!__game.world().devIgnoreSkillAttributes,pressed:b.getAttribute('aria-pressed'),fatal:__game.crash().fatal};
    })()`);
    log(disabled);assert(disabled.normal&&disabled.client&&disabled.newRun);assert.equal(disabled.pressed,'false');assert.equal(disabled.fatal,null);
    log('PASS real Dev/Gems toggle: default off, no-run/client disabled, learning and casting bypass, unchanged stats, switch-off and new-run reset');
  } finally { clearTimeout(timeout);win.destroy();server.server.close();app.quit(); }
}).catch(error => { log(error.stack??String(error));app.exit(1); });
