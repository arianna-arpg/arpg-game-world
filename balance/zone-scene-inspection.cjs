exports.entry = `import {makeSimWorld} from './sim/arena';
import {PUZZLES} from './data/puzzles';
window.sceneWorld = makeSimWorld; window.scenePuzzles = PUZZLES;`;
exports.inspect = function inspectScenes() {
  __game.hold(true);
  const w = window.sceneWorld('warrior', 6471), r = __game.renderer;
  const sheet = document.createElement('canvas');
  const cols = 3, cardW = 360, cardH = 218;
  const puzzleRun = () => w.puzzles.find(p => p.isObjective);
  const cases = [
    ['Offering altar', {kind:'offering', altarId:'blood_altar'}, () => w.offeringView()?.pos],
    ['Besieged waypoint', {kind:'leyline'}, () => w.leylineView()?.besieged && w.waypointPos],
    ['Resonant chord', {kind:'puzzle', puzzle:'great_chord'}, () => puzzleRun()?.at],
    ['Seeping rift', {kind:'rifts'}, () => w.rifts[0]?.pos],
    ['Cold pyre', {kind:'pyres'}, () => w.pyres[0]?.pos],
    ['Burial mound', {kind:'unearth'}, () => w.digs[0]?.pos],
    ['Survey spire', {kind:'beacon'}, () => w.spires[0]?.pos],
    ['Procession', {kind:'procession'}, () => w.processionView()?.pos],
    ['Bounty mark', {kind:'bounty'}, () => w.bountyView()?.marks[0]?.pos],
    ['Spawner', {kind:'spawners', spawnerId:'bone_altar', count:[2,2]}, () => w.livingSpawners()[0]?.pos],
    ['Gravecaller', {kind:'boss', id:'gravecaller'}, () => w.actors.find(a=>a.defId==='gravecaller')?.pos],
    ['Escape route', {kind:'escape', interval:[2.2,3.6]}, () => w.exits[0]?.pos],
    ...Object.entries(window.scenePuzzles).filter(([id])=>id !== 'great_chord').map(([id,def])=>[
      def.label.replace(/^the /i,'').replace(/^./, c=>c.toUpperCase()),
      {kind:'puzzle',puzzle:id}, () => puzzleRun()?.at,
    ]),
  ];
  sheet.width = cols * cardW; sheet.height = Math.ceil(cases.length / cols) * cardH;
  const c = sheet.getContext('2d');
  const prior = {worldOnly:r.worldOnly, directorFocus:r.directorFocus};
  try {
    r.worldOnly = true;
    for (const [i,[label,objective,target]] of cases.entries()) {
      let site;
      // Find an unobstructed view on naturally generated ground. Other sites,
      // actors and clutter stay exactly where the selected seed placed them.
      for (let take = 0; take < 8; take++) {
        const id = 'objective_study_' + i + '_' + take;
        w.zoneMap[id] = {...w.zoneMap.crossroads, id, seed:31310+i+take*137, objective, waypoint:true};
        w.loadZone(id);
        site = target();
        if (!site) continue;
        if (objective.kind !== 'rifts' && objective.kind !== 'unearth') break;
        const fixture = objective.kind === 'rifts' ? w.rifts[0].doodad : w.digs[0].doodad;
        const overlaps = o => Math.hypot(o.pos.x-site.x,o.pos.y-site.y) < o.radius + 13;
        if (!w.actors.some(a=>a!==w.player && !a.dead && overlaps(a)) &&
            !w.doodads.some(d=>d!==fixture && !d.gone && overlaps(d))) break;
      }
      if (!site) throw Error('Missing generated scene: ' + label);
      let wide = 265;
      if (objective.kind === 'puzzle') {
        const run = puzzleRun();
        if (!run.nodes.length || run.spec.label !== window.scenePuzzles[objective.puzzle].label)
          throw Error('Unexpected puzzle placement: ' + label);
        const positions = [site,...run.nodes.map(a=>a.pos)];
        const xs = positions.map(p=>p.x), ys = positions.map(p=>p.y);
        const left = Math.min(...xs), right = Math.max(...xs), top = Math.min(...ys), bottom = Math.max(...ys);
        site = {x:(left+right)/2,y:(top+bottom)/2};
        wide = Math.max(wide, right-left+85, (bottom-top+75)*cardW/(cardH-27));
      }
      const pos = w.clampPos({x:site.x+62,y:site.y+27}, w.player.radius);
      w.player.pos = pos;
      r.directorFocus = {...site};
      r.render(w);
      const center = r.toScreen(site);
      const height = (cardH-27)/cardW * wide;
      const sx = i%cols*cardW, sy = Math.floor(i/cols)*cardH;
      c.drawImage(r.canvas, center.x-wide*r.zoom/2, center.y-height*r.zoom/2,
        wide*r.zoom,height*r.zoom,sx,sy,cardW,cardH-27);
      c.fillStyle = '#202522'; c.fillRect(sx,sy+cardH-27,cardW,27);
      c.fillStyle = '#eee8dc'; c.font = '15px Segoe UI'; c.fillText(label,sx+10,sy+cardH-8);
    }
  } finally { Object.assign(r,prior); }
  return {count:cases.length, failures:[], samples:sheet.toDataURL(), fatal:__game.crash().fatal};
};
