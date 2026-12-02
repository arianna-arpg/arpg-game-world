exports.entry = `import { makeSimWorld } from '../src/sim/arena';
import { WELL_CFG } from './engine/wells';
window.fieldTrial={makeSimWorld,WELL_CFG};`;

exports.inspect = function inspectDiscoveries() {
  __game.hold(true);
  const {makeSimWorld,WELL_CFG}=window.fieldTrial;
  const w=makeSimWorld('warrior',6471), p=w.player, r=__game.renderer;
  const oldFocus=r.directorFocus, oldWorldOnly=r.worldOnly;
  const sheet=document.createElement('canvas');sheet.width=752;sheet.height=1044;
  const ctx=sheet.getContext('2d'), failures=[];
  ctx.fillStyle='#192226';ctx.fillRect(0,0,sheet.width,sheet.height);
  let count=0;
  function enter(seed) {
    const id='field_study_'+seed;
    w.zoneMap[id]={...w.zoneMap.crossroads,id,seed};
    w.loadZone(id);
    // Isolate the field encounter from wandering packs.
    w.actors=[p];p.invulnerable=true;
  }
  function stand(site) {
    p.tier=site.doodad.tier??0;
    const clearance=site.doodad.radius+p.radius+3;
    for(const dist of [clearance,clearance+10,clearance+20]) {
      for(let i=0;i<16;i++) {
        const angle=i*Math.PI/8, pt={x:site.pos.x+dist*Math.cos(angle),y:site.pos.y+dist*Math.sin(angle)};
        if (!w.pointInSolid(pt.x,pt.y,p.radius,p.tier) && w.dwellReachable(pt,site.pos,'sight',{from:p.tier,to:p.tier})) {
          p.pos=pt;p.vel={x:0,y:0};return;
        }
      }
    }
    throw Error('No reachable side of '+site.doodad.kind);
  }
  function advanceUntil(ready,limit,label) {
    for(let i=0;i<Math.ceil(limit*60) && !ready();i++)w.update(1/60);
    if(!ready()) throw Error(label+' did not fire on generated terrain');
  }
  function stamp(site,label) {
    r.directorFocus={...site.pos};r.render(w);
    const center=r.toScreen(site.pos), width=Math.round(295*r.zoom),height=Math.round(139*r.zoom);
    const x=6+(count%2)*374,y=5+Math.floor(count/2)*208;
    ctx.drawImage(r.canvas,center.x-width/2,center.y-height/2,width,height,x,y,366,173);
    ctx.fillStyle='#eee4ce';ctx.font='15px Georgia';ctx.fillText(label,x+3,y+195);
    count++;
  }
  try {
    r.worldOnly=true;
    enter(31310);
    const altar=w.fieldCurios.find(s=>s.ritual?.outcome==='cursed');
    if(!altar)throw Error('Seeded cursed shrine missing');
    stand(altar);stamp(altar,'Buried ritual altar');
    for(const pot of [...altar.auxDoodads]) {
      if(pot.gone)continue;
      p.pos={...pot.pos};w.update(1/60);
    }
    if(altar.doodad.kind!=='ritual_plinth_ready')throw Error('Altar stayed buried');
    stand(altar);stamp(altar,'Cover broken · altar uncovered');
    advanceUntil(()=>altar.ritual.trialActive,3,'Cursed trial');
    stamp(altar,'Trial opens · three cold braziers');
    function clearWave() {
      for(const foe of [...w.actors])if(!foe.dead&&foe.tag===altar.ritual.bornTag)w.kill(foe,false,p);
      w.update(1/60);
    }
    clearWave();
    if(altar.ritual.waveIndex!==2||altar.ritual.braziers[0].kind!=='ritual_brazier_lit')failures.push('First brazier');
    stamp(altar,'Wave one clears · coals catch');
    const litCount=()=>altar.ritual.braziers.filter(b=>b.kind==='ritual_brazier_lit').length;
    const settle=()=>advanceUntil(()=>!w.flashes.some(f=>['world:brazierKindled','world:ritualCleared','world:ritualWave'].includes(f.fx)),1,'Ritual transitions');
    settle();
    if(litCount()!==1)failures.push('First fire did not persist');
    stamp(altar,'One fire holds after ignition');
    clearWave();settle();
    if(litCount()!==2)failures.push('Second fire did not persist');
    stamp(altar,'Two fires · last wave active');
    clearWave();settle();
    if(altar.doodad.kind!=='ritual_plinth_spent')failures.push('Spent plinth');
    if(litCount()!==3)failures.push('Final fires did not persist');
    stamp(altar,'Trial cleared · three braziers lit');
    enter(31300);
    const well=w.springWells[0];
    if(!well || well.charges!==2)throw Error('Seeded well missing');
    stand(well);stamp(well,'Well · full');
    for (const left of [1,0]) {
      p.life=p.maxLife()*.35;p.mana=0;
      advanceUntil(()=>well.charges===left,WELL_CFG.dwellSec+WELL_CFG.sipCooldownSec+1,'Well draught');
      // Read the basin after the drink mark lifts, within the grace between sips.
      advanceUntil(()=>!w.flashes.some(f=>f.fx==='world:wellDraw'),WELL_CFG.sipCooldownSec,'Draught mark cleanup');
      stamp(well,left?'First draught · half full':'Second draught · depleted');
    }
  } finally {r.worldOnly=oldWorldOnly;r.directorFocus=oldFocus;}
  return {count,failures,samples:sheet.toDataURL('image/png'),fatal:__game.crash().fatal};
};
