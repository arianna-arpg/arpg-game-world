// Run with node balance/debuff-coverage.cjs --recent-combat (or --recent-combat-before).
exports.entry = [
  "import { SKILLS } from './data/skills';",
  "import { makeSkillInstance } from './engine/skills';",
  "import { makeSimWorld } from './sim/arena';",
  "import { seedGlobalRandom } from './sim/rng';",
  "import { VIS_CFG } from './render/vis/visConfig';",
  "import { mod } from './engine/stats';",
  "window.recentCombat = { SKILLS, makeSkillInstance, makeSimWorld, seedGlobalRandom, VIS_CFG, mod };",
].join('\n');

function capture() {
  window.requestAnimationFrame = () => 0;
  __game.account().ledger.prologue_lived = 1;
  __game.devStartRun('warrior'); __game.ui.hideAll(); __game.step(120); __game.hold(true);
  const r = __game.renderer, { SKILLS, makeSkillInstance, makeSimWorld, seedGlobalRandom, VIS_CFG, mod } = window.recentCombat;
  const results = [];
  const canvas = document.createElement('canvas'); canvas.width = 352; canvas.height = 208;
  const c = canvas.getContext('2d');
  const restore = seedGlobalRandom(7061);
  const floor=makeSimWorld('warrior',7062); floor.loadZone('crossroads');
  const w = makeSimWorld('sorcerer', 7061), hero = w.player;
  const at = (x,y) => ({x:600+x,y:600+y});
  const ticks = n => { for (let i=0;i<n;i++) w.update(1/60); };
  const cast = (id, aim = at(100,0)) => {
    const art = makeSkillInstance(SKILLS[id], 12);
    hero.skills = [art]; w.devFillGauges(w.localSeat);
    w.executeSkill(hero, art, aim);
    return art;
  };
  const ground = document.createElement('canvas'); ground.width = canvas.width; ground.height = canvas.height;
  const groundInk = ground.getContext('2d');
  const original = r.ctx;
  const draw = (center, scale, layer) => {
    c.resetTransform(); c.clearRect(0,0,canvas.width,canvas.height);
    c.drawImage(ground,0,0);
    c.save(); c.translate(canvas.width/2,canvas.height/2); c.scale(scale,scale); c.translate(-center.x,-center.y);
    try {
      r.ctx=c;
      if(layer==='zone') r.drawZones(w);
      if(layer==='aura') r.drawAuras(w);
      for(const a of w.actors) if(!a.dead) r.drawActor(a,w);
      if(layer==='wire' || layer==='shot') r.drawProjectiles(w);
    } finally { r.ctx=original; c.restore(); }
    return canvas.toDataURL('image/webp',.94);
  };
  function row(id, title, layer, subject, scale, elapsed, center) {
    if (!subject) throw Error('Combat did not produce '+id);
    const frames = [];
    for (const dt of elapsed) {
      ticks(dt);
      if(layer==='encounter') {
        r.render(w); const screen=r.toScreen(center()), game=document.getElementById('game');
        c.resetTransform(); c.drawImage(game,screen.x-176*r.zoom/scale,screen.y-104*r.zoom/scale,
          352*r.zoom/scale,208*r.zoom/scale,0,0,352,208); frames.push(canvas.toDataURL('image/webp',.94));
      } else frames.push(draw(center(),scale,layer));
    }
    results.push({id,title,frames});
  }
  function reset() {
    w.actors=[hero]; w.projectiles=[]; w.flashes=[]; w.zones=[]; w.temporalAnchors=[]; w.temporalReplays=[];
    w.gestaltBeams=[]; w.tethers=[]; hero.skills=[]; hero.pos=at(-78,0); hero.buffs.clear();
    hero.syzygyNeedle=0; hero.syzygyTotalityUntil=0; hero.fillResources(); hero.facing=0;
  }
  try {
    ticks(120); w.devIgnoreSkillAttributes=true; w.walk=null; w.doodads=[]; w.markDoodadsChanged(); w.fog=null;
    w.actors=[hero]; hero.pos=at(0,0); hero.sheet.setBase('mana',4000); hero.fillResources();
    for(let i=0;i<4;i++) r.render(w);
    // The same Crossroads ground swatch and camera crop on both builds.
    const budget=VIS_CFG.ground.bakeBudgetMs, asyncUpload=VIS_CFG.ground.asyncUpload;
    try {
      VIS_CFG.ground.bakeBudgetMs=Infinity; VIS_CFG.ground.asyncUpload=false;
      groundInk.translate(-500,-500);
      r.ground.draw(groundInk,floor,500,500,canvas.width,canvas.height);
    } finally { VIS_CFG.ground.bakeBudgetMs=budget; VIS_CFG.ground.asyncUpload=asyncUpload; }
    const laws=['crucible_of_no_exit','chamber_of_infinite_angles','sanguine_amphitheatre','furnace_of_unwritten_hours'];
    for(const id of laws) {
      reset(); cast(id,at(0,0)); for(let i=0;i<180 && !w.zones.some(z=>z.domain?.law && z.exploded);i++) ticks(1);
      const z=w.zones.find(zone=>zone.domain?.law && zone.exploded);
      if(!z) throw Error(id+' missing after cast; zones '+JSON.stringify(w.zones.map(z=>[z.inst?.def.id,z.delay,z.linger,z.domain?.law?.kind,z.exploded]))+'; time '+w.time);
      row(id,SKILLS[id].name,'zone',z,92/(z?.radius||1),[0,9,12],()=>z.pos);
    }
    reset();
    hero.sheet.setSource('review-shape',[mod('aoeShape','override',4)]);
    cast('furnace_of_unwritten_hours',at(0,0)); ticks(100);
    const wedge=w.zones.find(z=>z.domain?.law && z.exploded && z.shape===4);
    row('sector','Overdrive with a sector conversion','zone',wedge,.49,[0,6,8],()=>wedge.pos);
    hero.sheet.setSource('review-shape',[]);
    reset(); cast('second_hand_of_the_unmade',hero.pos);
    const anchor=w.temporalAnchors[0]; hero.pos=at(-20,8);
    cast('firebolt',at(110,10));
    row('anchor','Second Hand of the Unmade','zone',anchor,1.55,[1,30,60],()=>anchor.pos);
    for(const [id,mode] of [['grand_guignol_catenary','lattice'],['helios_panopticon_array','converge'],['choir_of_the_linked_soul','detonate']]) {
      reset(); cast(id,at(86,0));
      let beam=w.gestaltBeams.find(b=>b.mode===mode && Math.hypot(b.b.x-b.a.x,b.b.y-b.a.y)>8);
      if(!beam) throw Error('No '+mode+' wire fired from '+id);
      row(mode,SKILLS[id].name,'wire',beam,1.25,[0,4,7],()=>({x:(beam.a.x+beam.b.x)/2,y:(beam.a.y+beam.b.y)/2}));
    }
    reset();
    w.executePhantomReplay(hero,makeSkillInstance(SKILLS.dash,5),hero.pos,at(80,0),0,1,hero.tier,'#c7a0eb');
    const trail=w.gestaltBeams[0];
    row('replay','Phantom dash replay','wire',trail,.93,[0,3,5],()=>({x:(trail.a.x+trail.b.x)/2,y:trail.a.y}));
    for(const [id,pole] of [['heliacal_vesper','solar'],['umbral_crescent','lunar']]) {
      reset(); hero.syzygyNeedle=pole==='solar'?85:-85; cast(id,at(190,0));
      const p=w.projectiles.find(p=>p.inst?.def.id===id);
      row(id,SKILLS[id].name,'shot',p,1.55,[3,3,4],()=>p.pos);
      row(pole,pole==='solar'?'Solar Corona':'Umbral Totality','aura',hero.syzygyTotalityPole===pole,1.55,[0,5,9],()=>hero.pos);
    }
    reset(); cast('nectar_censer',at(0,0));
    const plant=w.actors.find(a=>a.construct?.cultivarStage);
    if(!plant) throw Error('Dew-Bell did not plant');
    for(let i=0; i<720 && plant.construct.cultivarStage==='radicle';i++) ticks(1);
    row('censer','Dew-Bell Censer','aura',plant.construct.cultivarStage!=='radicle',1.05,[0,6,8],()=>plant.pos);
    w.loadZone('crossroads'); reset(); w.walk=null; w.fog=null; r.worldOnly=true;
    cast('chamber_of_infinite_angles',at(0,0)); ticks(100);
    const crowdCenter={...hero.pos};
    for(const [i,id] of ['zombie','skeleton_warrior','dire_wolf','skeleton_warrior','zombie','dire_wolf'].entries()) {
      const foe=w.createMonster(id,9,'enemy'); foe.spawnedAt=-30; foe.pos=at(70+57*Math.cos(i),60*Math.sin(i)); foe.brain=undefined;
      foe.sheet.setBase('life',150000); foe.fillResources(); w.actors.push(foe);
    }
    cast('grand_guignol_catenary',at(105,18)); cast('umbral_crescent',at(130,-8));
    const occupied=w.actors.filter(a=>a.team!==hero.team && !a.dead).length;
    row('encounter','Glass, wire and a returning crescent','encounter',
      occupied>=4 && w.gestaltBeams.length && w.projectiles.length,.85,[1,3,4],()=>({x:crowdCenter.x+68,y:crowdCenter.y}));
    r.worldOnly=false;
    return {rows:results,fatal:__game.crash().fatal};
  } finally { restore(); r.ctx=original; }
}
exports.inspectBatches = async function(win,reports) {
  const result=await win.webContents.executeJavaScript('(()=>{try{return ('+capture.toString()+')()}catch(e){return {error:e.stack}}})()');
  if(result.error) throw Error(result.error);
  const assert=require('node:assert/strict');
  assert.equal(result.fatal,null);
  assert.ok(result.rows.every(row=>row.frames.length===3));
  const name=process.argv.includes('--recent-combat-before')?'before':'after';
  require('node:fs').writeFileSync(require('node:path').join(reports,'recent-combat-'+name+'.json'),JSON.stringify(result.rows));
  console.log(result.rows.length+' native combat cues, three frames per cue');
};
