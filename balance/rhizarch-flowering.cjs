// Real Seedbed Hollow encounter, rendered by the game client. Run node balance/debuff-coverage.cjs --rhizarch-flowering.
const fs = require('node:fs');
const path = require('node:path');
const assert = require('node:assert/strict');
exports.entry = require('./family-art-review.cjs').entry + `
import {updateAI as rhizarchReviewAI} from './engine/ai';
import {floatKinds as rhizarchFloatKinds} from './world/bulletins';
window.rhizarchReview = {updateAI:rhizarchReviewAI,floatKinds:rhizarchFloatKinds};`;

function encounter() {
  const {makeSimWorld, seedGlobalRandom, SKILLS, makeSkillInstance} = window.familyReview;
  const {updateAI, floatKinds} = window.rhizarchReview;
  const restore = seedGlobalRandom(93215);
  try {
    const w = makeSimWorld('warrior', 771001);
    w.zone.level = 14;
    w.enterSidezone({pos:{x:400,y:400},seed:91101,kind:'rootwild_seedbed_gate'});
    const boss = w.actors.find(a => a.defId === 'rootwild_rhizarch');
    if (w.zone.name !== 'the Seedbed Hollow' || !boss) throw Error('Den encounter did not load');
    const hero = w.player, spell = boss.skills.find(s => s?.def.id === 'rhizarch_upheaval');
    hero.sheet.setBase('life',90000); hero.life = 90000;
    // Select a walkable clearing with a full view of the silhouette and leave the den's packs alive.
    const tier=hero.tier, bystanders=w.actors.filter(a=>a!==boss && a!==hero);
    let clearing, best=-1;
    for(let y=120;y<w.arena.h-100;y+=62) for(let x=120;x<w.arena.w-100;x+=62) {
      const target={x,y}, player={x:x-92,y:y+20};
      if([target,player].some(p=>w.pointInSolid(p.x,p.y,36,tier)||w.walk&&!w.walk.isWalkable(p.x,p.y)))continue;
      const uncovered=Array.from({length:8},(_,i)=>{
        const angle=i*Math.PI/4, edge={x:x+80*Math.cos(angle),y:y+80*Math.sin(angle)};
        return (!w.walk||w.walk.isWalkable(edge.x,edge.y)) && w.lineOfSight(player,edge,tier,tier);
      });
      if(uncovered.some(v=>!v))continue;
      const distance=Math.min(...bystanders.map(a=>Math.hypot(x-a.pos.x,y-a.pos.y)));
      if(distance>best){best=distance;clearing={player,target};}
    }
    if(!clearing)throw Error('No open combat clearing in the seeded den');
    hero.pos=clearing.player;boss.pos=clearing.target;boss.tier=tier;
    let ticks=0;
    const frames = [], caption = 'The heartwood flowers!';
    const tick = () => {
      for (const a of [...w.actors]) if (a !== hero && !a.dead) updateAI(a,w,1/60);
      w.update(1/60);
      if(++ticks%5===0){r.directorFocus={...boss.pos};r.render(w);}
      if (w.texts.some(t => t.text === caption)) throw Error('The phase still emitted its caption');
    };
    const r = __game.renderer, game = document.getElementById('game');
    __game.settings().floatKinds = Object.fromEntries(floatKinds().map(k => [k.id,false]));
    r.worldOnly = false; r.setBaseZoom(1.65);
    const tile = document.createElement('canvas'); tile.width=400; tile.height=224;
    const brush = tile.getContext('2d');
    const frame = (title, cue) => {
      r.directorFocus = {...boss.pos};
      // Hide uncategorized legacy floaters as well for a genuinely text-free comparison.
      const messages = w.texts;
      try { w.texts=[]; r.render(w); } finally { w.texts=messages; }
      const pos = r.toScreen(boss.pos), width=280*r.zoom, height=width*tile.height/tile.width;
      brush.drawImage(game,pos.x-width*.5,pos.y-height*.53,width,height,0,0,tile.width,tile.height);
      frames.push({title,cue,image:tile.toDataURL('image/webp',.94)});
    };
    if (!w.useSkill(boss,spell,hero.pos) || !boss.casting) throw Error('Could not measure opening Upheaval');
    const beforeCast = boss.casting.total;
    for(let i=0;i<180 && boss.casting;i++) tick();
    if(boss.casting)throw Error('Opening Upheaval never released');
    if (boss.aiPhaseIdx !== -1) throw Error('Unexpected early flowering');
    boss.life = boss.maxLife()/2+1;
    frame('Above half life','The closed seedcase still reads as part of the bark.');
    const attack = makeSkillInstance(SKILLS.cleave,1), threshold = boss.maxLife()/2;
    const towardHero=Math.atan2(hero.pos.y-boss.pos.y,hero.pos.x-boss.pos.x), reach=boss.radius+hero.radius+8;
    hero.pos=w.findFreeSpot({x:boss.pos.x+Math.cos(towardHero)*reach,y:boss.pos.y+Math.sin(towardHero)*reach},hero.radius,boss.tier);
    for(let n=0;n<8 && boss.life>threshold;n++) {
      w.resolveHit(hero,attack,boss,1,0,{physical:threshold*.07},true);
    }
    if (boss.dead || boss.life>threshold) throw Error('Cleave failed to cross half life: '+boss.life+' / '+(2*threshold));
    const fi=boss.tellSpecs.findIndex(s=>s.source==='phaseAge'), ci=boss.tellSpecs.findIndex(s=>s.source==='casting');
    const opening = () => boss.tells?.[fi] >= .45 && boss.tells[fi] < 1;
    for(let i=0;i<90 && !opening();i++) tick();
    if(!opening()) throw Error('Missing opening transition');
    frame('Petals opening','Five petals unfold from the heartwood as the Rhizarch enters its second phase.');
    for(let i=0;i<90 && boss.tells[fi]<1;i++) tick();
    if(boss.tells[fi]!==1) throw Error('Flower never fully opened');
    for(let i=0;i<240 && (boss.casting || boss.tells[ci]>0);i++) tick();
    if(boss.tells[ci]>0 || boss.casting) throw Error('No resting pose after the cast');
    frame('Full bloom','The open flower stays visible between casts and after healing.');
    for(let i=0;i<60*60;i++){
      tick();
      if(boss.casting?.inst.def.id===spell.def.id && boss.tells[ci]>=.65) break;
    }
    if(boss.casting?.inst.def.id!==spell.def.id || !(boss.tells[ci]>=.65)) throw Error('No flowering Upheaval wind-up');
    const afterCast=boss.casting.total;
    if(!(afterCast<beforeCast)) throw Error('Cast duration did not shorten');
    frame('Upheaval wind-up','Gold stamens extend toward the aim as the faster cast builds.');
    return {id:'rhizarch-flowering',name:'Rhizarch flowering',scene:w.zone.name,previousCaption:caption,
      beforeCast,afterCast,defaultFrame:2,frames,
      note:'In the Seedbed Hollow, the same Upheaval cast took '+beforeCast.toFixed(2)+' s before flowering and '+afterCast.toFixed(2)+' s afterward. The roots still give their usual ground warning.'};
  } finally { restore(); }
}

exports.inspectBatches = async function(win, reports) {
  await win.webContents.executeJavaScript('__game.hydrated()');
  await win.webContents.executeJavaScript("window.requestAnimationFrame=()=>0;__game.account().ledger.prologue_lived=1;__game.devStartRun('warrior');__game.ui.hideAll();__game.step(90);__game.hold(true);");
  const result = await win.webContents.executeJavaScript('(()=>{try{return ('+encounter.toString()+')()}catch(e){return {error:e.stack}}})()');
  assert.ok(!result.error,result.error);
  assert.equal(await win.webContents.executeJavaScript('__game.crash().fatal'),null);
  const directory = path.join(reports,'combat-popup-review');
  fs.mkdirSync(directory,{recursive:true});
  fs.writeFileSync(path.join(directory,result.id+'.encounter.json'),JSON.stringify(result));
  console.log(result.scene+' · '+result.frames.length+' text-free frames · Upheaval '+result.beforeCast+'s → '+result.afterCast+'s');
};