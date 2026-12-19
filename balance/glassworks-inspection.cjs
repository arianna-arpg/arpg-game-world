// node balance/debuff-coverage.cjs --glassworks
exports.entry = [
  "import {SKILLS as skills} from './data/skills';",
  "import {SUPPORTS as supports} from './data/supports';",
  "import {makeSkillInstance as art} from './engine/skills';",
  "import {makeSimWorld as arena} from './sim/arena';",
  "window.glassInspection = {skills, supports, art, arena};",
].join('\n');

exports.inspect = function inspectGlassworks() {
  window.requestAnimationFrame = () => 0;
  __game.account().ledger.prologue_lived = 1;
  __game.devStartRun('warrior'); __game.ui.hideAll(); __game.step(180); __game.hold(true);
  const {skills, supports, art, arena} = window.glassInspection;
  const w = arena('warrior',671), owner = w.player, renderer = __game.renderer;
  for (let i=0; i<80; i++) w.update(.1);
  w.actors = [owner]; owner.skills = []; w.walk = null; w.doodads = []; w.markDoodadsChanged();
  const game = document.getElementById('game'), failures = [];
  const panel = document.createElement('canvas'); panel.width = 260; panel.height = 150;
  const ink = panel.getContext('2d', {willReadFrequently:true});
  const sheet = document.createElement('canvas'); sheet.width = 520; sheet.height = 890;
  const gallery = sheet.getContext('2d');
  const at = (x,y=0) => ({x:owner.pos.x+x,y:owner.pos.y+y});
  function cast(id, gems, pos) {
    const inst = art(skills[id], 1, gems.length);
    gems.forEach((gem,i) => inst.sockets[i] = {def:supports[gem], level:3});
    owner.skills.push(inst); w.executeSkill(owner, inst, pos); return inst;
  }
  function picture(pos) {
    renderer.render(w);
    const center = renderer.toScreen(pos), width = 150*renderer.zoom, height = width*150/260;
    ink.drawImage(game, center.x-width/2, center.y-height/2, width, height, 0, 0, 260, 150);
    return ink.getImageData(0, 0, 260, 150).data;
  }
  let count = 0;
  function frame(label, pos, hide, show) {
    hide(); const before = picture(pos); show(); const after = picture(pos);
    let changed = 0;
    for (let i=0; i<after.length; i+=4)
      if (Math.abs(after[i]-before[i])+Math.abs(after[i+1]-before[i+1])+Math.abs(after[i+2]-before[i+2])>55) changed++;
    if (changed < 10) failures.push(label+' indistinguishable in combat');
    const x = count%2*260, y = Math.floor(count/2)*178;
    gallery.drawImage(panel,x,y); gallery.fillStyle='#121923'; gallery.fillRect(x,y+150,260,28);
    gallery.font='14px sans-serif'; gallery.fillStyle='#f4e8cc'; gallery.fillText(label,x+10,y+169); count++;
  }
  for(let i=0;i<10;i++) renderer.render(w);
  cast('rootstock_bulb',['polished_quicksilver','glint_transom'],at(52));
  const bulb = w.actors.find(a => a.glass?.face !== undefined), g = bulb.glass;
  g.face = Math.PI;
  frame('Polished face',bulb.pos,()=>bulb.glass=undefined,()=>bulb.glass=g);
  const bolt = art(skills.firebolt);
  w.spawnProjectile(owner,bolt,at(0),0);
  for (let i=0;i<10;i++) w.update(.016);
  if (!(g.dullUntil > w.time)) failures.push('projectile missed the polished face');
  frame('Spent silver',bulb.pos,()=>bulb.glass=undefined,()=>bulb.glass=g);
  cast('heliostat_ray',['solar_aperture','collimated_beam'],at(190));
  const beam = w.flashes.find(f=>f.taper), ember = g.ember;
  if (!beam || !ember) throw Error('missing taper or ember');
  const flashes = w.flashes;
  frame('Collimated ray',at(65),()=>w.flashes=flashes.filter(f=>f!==beam),()=>w.flashes=flashes);
  w.flashes = [];
  frame('Focal ember',ember.pos,()=>g.ember=undefined,()=>g.ember=ember);
  w.projectiles = []; w.flashes = [];
  const foe = w.createMonster('zombie',1,'enemy');
  foe.brain = undefined; foe.spawnedAt = -30; foe.pos = at(64,42); w.actors.push(foe);
  w.spawnProjectile(owner,bolt,at(25),0);
  for (let i=0;i<8;i++) w.update(.012);
  const glint = w.flashes.find(f=>f.taper && f.color === '#d8ffff');
  if (!glint) throw Error('missing glint on passage through spent silver');
  const lit = w.flashes;
  frame('Transom glint',bulb.pos,()=>w.flashes=lit.filter(f=>f!==glint),()=>w.flashes=lit);

  w.actors = [owner]; w.projectiles = []; w.flashes = [];
  cast('focal_convergence',['observatory_array'],at(82));
  w.update(.01);
  const watchers = w.actors.filter(a=>a.glass?.partner);
  if (!watchers.length) throw Error('missing Focal sightlines');
  const lines = watchers.map(a=>a.glass.partner);
  frame('Observatory sightlines',at(82),()=>watchers.forEach(a=>a.glass.partner=undefined),
    ()=>watchers.forEach((a,i)=>a.glass.partner=lines[i]));

  w.actors = [owner]; w.projectiles = []; w.flashes = [];
  foe.pos = at(42); foe.dead = false; foe.fillResources(); w.actors.push(foe);
  const arrow = art(skills.piercing_arrow,1,1);
  arrow.sockets[0] = {def:supports.birefringent_cut,level:1};
  w.spawnProjectile(owner,arrow,owner.pos,0);
  for(let i=0;i<14;i++) w.update(.012);
  const pair = w.projectiles;
  if (pair.length !== 2 || !pair.every(p=>p.parallelShaft)) throw Error('missing pair of shafts');
  frame('Birefringent shafts',pair[0].pos,()=>w.projectiles=[],()=>w.projectiles=pair);

  w.actors = [owner]; w.projectiles = []; w.flashes = [];
  w.doodads = [{pos:at(112,10),radius:24,kind:'rock',rot:0}]; w.markDoodadsChanged();
  const bank = art(skills.piercing_arrow,1,1);
  bank.sockets[0] = {def:supports.catoptric_volley,level:1};
  const sight = w.sightTerrainBank(owner,bank,at(190));
  if (!sight) throw Error('missing bank prediction');
  frame('Catoptric sight',at(63),()=>owner.bankSight=undefined,()=>owner.bankSight=sight);
  w.actors = [owner]; w.projectiles = []; w.flashes = []; w.doodads=[]; w.markDoodadsChanged();
  owner.bankSight=undefined;
  cast('silvered_speculum',[],at(75));
  const glass=w.actors.find(a=>a.mirror);
  foe.dead=false; foe.fillResources(); foe.pos=at(82); foe.brain=undefined; w.actors.push(foe);
  for(let i=0;i<10;i++) w.update(.016);
  if(foe.mirrorHeldBy!==glass.id || !(foe.mirrorDepth>0)) throw Error('no visible entry into the pane');
  const depth=foe.mirrorDepth;
  frame('Entering the mirror',glass.pos,()=>foe.mirrorDepth=0,()=>foe.mirrorDepth=depth);
  glass.mirror.releaseAt=w.time;
  w.update(.016);
  const release=foe.mirrorDepth;
  if(foe.mirrorHeldBy!==undefined || !(release>0)) throw Error('release skipped its transition');
  frame('Emerging from glass',foe.pos,()=>foe.mirrorDepth=undefined,()=>foe.mirrorDepth=release);
  return {samples:sheet.toDataURL(), count, failures, fatal:__game.crash().fatal};
};
