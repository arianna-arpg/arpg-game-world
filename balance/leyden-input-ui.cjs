// Run against a built client. Exercises physical remapped keyboard, controller and mouse input.
const assert = require('node:assert/strict');
const path = require('node:path');
const { app, BrowserWindow } = require('electron');
const { startGameServer } = require('../launcher/server.cjs');
const { makeTempDir } = require('../scripts/temp-dir.cjs');
const scratch = makeTempDir('hollow-leyden-input-');
app.setPath('userData', path.join(scratch, 'profile'));
app.disableHardwareAcceleration();

async function play() {
  await __game.hydrated();
  __game.hold(true);
  __game.account().ledger.prologue_lived = 1;
  const director = __game.director();
  director.stage({ id:'leyden-precision', duration:1, warmup:0, hero:{
    classId:'warrior', level:20, skills:[
      {id:'sovereign_discharge', supports:[{id:'wandering_mark'}]},
      {id:'cleave',level:20,supports:['ravening','building_rhythm','galvanic_refirer','vortex_guard_rim'].map(id=>({id}))},
      {id:'firebolt',level:20,supports:['building_rhythm','ravening'].map(id=>({id}))},
    ],
    bar:['firebolt',null,null,'sovereign_discharge',null,'cleave'],
  }});
  director.end();
  __game.hold(true);
  __game.ui.hideAll();
  __game.step(120);
  const w = __game.world(), p = w.player, settings = __game.settings(), renderer = __game.renderer;
  w.devIgnoreSkillAttributes = true;
  w.actors = [p];
  w.walk = null;
  settings.improvisedStrike = false;
  settings.keybinds.skillSlot2 = 'j';
  settings.keybinds.skillSlot3 = 'k';
  const frame = () => __game.step(1, 16);
  const key = (type, key) => window.dispatchEvent(new KeyboardEvent(type, {
    key, code: 'Key' + key.toUpperCase(), bubbles: true,
  }));
  const tap = k => { key('keydown',k); frame(); key('keyup',k); frame(); };
  function equip(id) {
    p.casting = null;
    p.useLock = 0;
    p.cooldowns.clear();
    p.fillResources();
    __game.devGrantSkill(id, 1, 2);
    p.skills[3] = null;
  }
  const captures = [];
  function prompts(slot, title) {
    const draws=[], proto=CanvasRenderingContext2D.prototype, saved=proto.fillText;
    proto.fillText=function(text,x,y,maxWidth) {
      if (['#ffe5a0','#b6c7cd','#f0a898'].includes(this.fillStyle) && maxWidth !== undefined) {
        const at=new DOMPoint(x,y).matrixTransform(this.getTransform());
        const scale=this.canvas.clientWidth/this.canvas.width;
        draws.push({text,x:at.x*scale,y:at.y*scale});
      }
      return saved.apply(this,arguments);
    };
    try { renderer.render(w); } finally { proto.fillText=saved; }
    const rect=renderer.hudSlotRects.find(r=>r.seatId===w.localSeat.id && r.slot===slot);
    if (!rect || draws.some(d=>d.x<rect.x || d.x>rect.x+rect.w || d.y>=rect.y || d.y<rect.y-55))
      throw Error('Combo keys outside their Art slot '+JSON.stringify({slot,rect,draws}));
    if (title) {
      const base=document.getElementById('game'), scene=document.createElement('canvas');
      scene.width=base.clientWidth;scene.height=base.clientHeight;
      const c=scene.getContext('2d');c.drawImage(base,0,0,scene.width,scene.height);
      if (renderer.overlay.style.display!=='none') c.drawImage(renderer.overlay,0,0,scene.width,scene.height);
      const crop=document.createElement('canvas');crop.width=300;crop.height=148;
      crop.getContext('2d').drawImage(scene,rect.x+rect.w/2-150,rect.y-82,300,148,0,0,300,148);
      captures.push({title,image:crop.toDataURL('image/webp',.94)});
    }
    return draws.map(d=>d.text).join(' ');
  }
  settings.keybinds.skillSlot4 = 'l';
  settings.keybinds.skillSlot5 = 'n';
  const heel = p.skills[3];
  const supported = p.skills[5];
  p.skills[5] = null;
  if (!heel?.sockets.some(s => s?.def.id === 'wandering_mark')) throw Error('Wandering Mark fixture missing');
  const precision = [];
  for (const [slot, wrong] of [[3,false],[4,false],[3,true]]) {
    p.skills[3] = p.skills[4] = null;
    p.skills[slot] = heel;
    p.casting = null;
    p.useLock = 0;
    p.cooldowns.clear();
    p.fillResources();
    p.leydenCharges = 0;
    const bound = slot === 3 ? 'k' : 'l';
    tap(bound);
    const cast = p.casting;
    if (!cast?.leydenSequence || cast.indicatorAt === undefined) throw Error('Missing precision cast '+JSON.stringify({slot,wrong,key:bound,cast:cast?.inst?.def.id,dead:p.dead,refusal:p.skillRefusal,fatal:__game.crash().fatal}));
    if (!prompts(slot).includes('K')) throw Error('Opening bind missing over rebound slot '+slot);
    if (slot === 4) tap('k');
    cast.elapsed = cast.total * cast.indicatorAt;
    tap(wrong ? 'l' : bound);
    if (wrong) prompts(slot,'Missed beat');
    if (!wrong) {
      // Real ordered taps may arrive between two rendering frames.
      if (slot === 3) { key('keydown','l'); key('keyup','l'); }
      key('keydown','n'); key('keyup','n'); frame();
    }
    precision.push(cast.leydenSequence.matched === (wrong ? 0 : 3)
      && ((cast.empowered ?? 1) > 1) === !wrong);
    __game.step(90);
    if (p.leydenCharges !== (wrong ? 0 : 1)) throw Error('Unexpected Heel payoff');
  }
  p.skills[3] = p.skills[4] = null;
  equip('recoil_piledriver');
  tap('j');
  const opening = prompts(2,'Opening route') === 'J K K';
  tap('j'); if (prompts(2,'After the first beat') !== 'K K') throw Error('The route did not advance');
  tap('k'); tap('k');
  const complete = p.casting?.leydenSequence?.matched === 3;
  __game.step(90);
  const earned = p.leydenCharges === 1 && prompts(2)==='';
  equip('capacitor_rebound');
  p.leydenCharges = 2;
  p.leydenHoldLeft = 8;
  tap('j');
  const canvas = document.querySelector('#game');
  const mouse = { bubbles:true, button:0, clientX:innerWidth*.55, clientY:innerHeight*.45 };
  for(let i=0;i<2;i++) {
    canvas.dispatchEvent(new MouseEvent('mousedown',mouse)); frame();
    window.dispatchEvent(new MouseEvent('mouseup',mouse)); frame();
  }
  const clicks = p.casting?.leydenSequence?.matched === 2 && p.leydenCharges === 0;
  equip('capacitor_rebound');
  p.sheet.setSource('review-cap',[{stat:'leydenCap',kind:'flat',value:5}]);
  p.leydenCharges=w.maxLeydenChargesOf(p,p.skills[2]);p.leydenHoldLeft=8;
  tap('j');
  const long=p.casting?.leydenSequence;
  if (long?.slots.length!==10) throw Error('Ten-charge route missing');
  for(let i=0;i<4;i++){
    canvas.dispatchEvent(new MouseEvent('mousedown',mouse));frame();
    window.dispatchEvent(new MouseEvent('mouseup',mouse));frame();
  }
  if(long.matched!==4 || !prompts(2,'Ten-charge route').includes('LMB'))
    throw Error('Long route lost its next input or progress');
  p.sheet.removeSource('review-cap');
  equip('sovereign_discharge');
  p.leydenCharges = 0;
  const pad = { axes:[0,0,1,0], buttons:Array(17).fill(0) };
  window.__fakePads = [pad];
  // Swap two face buttons so the test catches a hardcoded A/B/X/Y sequence.
  settings.padBinds.skillSlot3 = 'pad:y';
  settings.padBinds.skillSlot5 = 'pad:b';
  frame();
  const button = n => { pad.buttons[n] = 1; frame(); pad.buttons[n] = 0; frame(); };
  button(0);
  const drawn = prompts(2,'Controller bindings');
  button(3);
  const afterY=prompts(2);
  button(2);
  const afterX=prompts(2);
  const padLabels = drawn.startsWith('Ⓨ') && afterY.startsWith('Ⓧ') && afterX==='Ⓑ';
  if (!padLabels) throw Error('Controller beats '+JSON.stringify([drawn,afterY,afterX]));
  button(1);
  const padCombo = p.casting?.leydenSequence?.matched === 3;
  __game.step(90);
  p.useLock = 0;
  p.cooldowns.clear();
  p.fillResources();
  p.skills[2] = null;
  p.skills[4] = heel;
  button(2); // X casts the Art bound to the second beat of the remapped route.
  button(3);
  const padCast = p.casting;
  if (!padCast?.leydenSequence || padCast.indicatorAt === undefined) throw Error('Missing controller precision cast');
  padCast.elapsed = padCast.total * padCast.indicatorAt;
  button(2); button(1);
  const padMark = padCast.leydenSequence.matched === 3 && (padCast.empowered ?? 1) > 1;
  __game.step(90);
  p.skills[5] = supported;
  if (supported?.sockets.filter(Boolean).length!==4) throw Error('Legendary Cleave fixture missing');
  p.useLock=0;p.cooldowns.clear();p.fillResources();
  if (!w.useSkill(p,supported,{x:p.pos.x+40,y:p.pos.y},true) || !p.casting?.leydenSequence?.kata)
    throw Error('Socketed Kata failed to open');
  if (!prompts(5,'Four inscriptions on legendary Cleave')) throw Error('Missing supported Art prompt');
  return { captures, padMark, precision, opening, complete, earned, clicks, padLabels, padCombo, fatal: __game.crash().fatal };
}
app.whenReady().then(async () => {
  let server, win;
  const timeout = setTimeout(() => app.exit(1), 120000);
  try {
    server = await startGameServer({root:path.resolve(process.argv[2] || 'dist'), savesDir:path.join(scratch,'saves')});
    win = new BrowserWindow({show:false,width:1280,height:800,webPreferences:{backgroundThrottling:false}});
    await win.loadURL(server.url);
    const result = await win.webContents.executeJavaScript('(' + play.toString() + ')()');
    if (process.argv.includes('--review')) {
      const dir=path.join(__dirname,'reports','combat-popup-review');
      const fs=require('node:fs');fs.mkdirSync(dir,{recursive:true});
      fs.writeFileSync(path.join(dir,'combo-frames.json'),JSON.stringify(result.captures));
    }
    delete result.captures;
    console.log(result);
    assert.deepEqual(result, { padMark:true,precision:[true,true,true],opening:true,complete:true,earned:true,clicks:true,padLabels:true,padCombo:true,fatal:null });
  } finally {
    clearTimeout(timeout); win?.destroy(); server?.server.close();
  }
}).then(() => app.exit(0), err => { console.error(err); app.exit(1); });
