// node balance/debuff-coverage.cjs — build in memory, then sample the live renderer.
const fs = require('node:fs'), path = require('node:path'), assert = require('node:assert/strict');
const reports = path.join(__dirname, 'reports');
const inspections = {
  '--rim-before': {module:'affliction-rim-review'},
  '--rim-after': {module:'affliction-rim-review'},
  '--rim-pixels': {module:'affliction-rim-review'},
  '--recovery-pass': {module:'recovery-review'},
  '--combat-symbols': {module:'combat-symbols-review'},
  '--mendwork-before': {module:'mendwork-review'},
  '--mendwork-after': {module:'mendwork-review'},
  '--orbfall-before': {module:'orbfall-review'},
  '--orbfall-after': {module:'orbfall-review'},
  '--aftercast-before': {module:'aftercast-review'},
  '--aftercast-after': {module:'aftercast-review'},
  '--facet-before': {module:'facet-review'},
  '--facet-after': {module:'facet-review'},
  '--sightline-before': {module:'sightline-review'},
  '--sightline-after': {module:'sightline-review'},
  '--quarrybar-before': {module:'quarrybar-review'},
  '--quarrybar-after': {module:'quarrybar-review'},
  '--insignia-before': {module:'insignia-review'},
  '--insignia-after': {module:'insignia-review'},
  '--liminal-before': {module:'liminal-review'},
  '--liminal-after': {module:'liminal-review'},
  '--votive-before': {module:'votive-review'},
  '--votive-after': {module:'votive-review'},
  '--crownlight-before': {module:'crownlight-review'},
  '--crownlight-after': {module:'crownlight-review'},
  '--vesselpath-before': {module:'vesselpath-review'},
  '--vesselpath-after': {module:'vesselpath-review'},
  '--cadencehud-before': {module:'cadencehud-review'},
  '--cadencehud-after': {module:'cadencehud-review'},
  '--wakeward-before': {module:'wakeward-review'},
  '--wakeward-after': {module:'wakeward-review'},
  '--cairn-before': {module:'cairn-review'},
  '--cairn-after': {module:'cairn-review'},
  '--glimmer-before': {module:'glimmer-review'},
  '--glimmer-after': {module:'glimmer-review'},
  '--mantle-before': {module:'mantle-review'},
  '--mantle-after': {module:'mantle-review'},
  '--retinue-before': {module:'retinue-review'},
  '--retinue-after': {module:'retinue-review'},
  '--hourglass-before': {module:'hourglass-review'},
  '--hourglass-after': {module:'hourglass-review'},
  '--fieldguide-before': {module:'fieldguide-review'},
  '--fieldguide-after': {module:'fieldguide-review'},
  '--trailmark-before': {module:'trailmark-review'},
  '--trailmark-after': {module:'trailmark-review'},
  '--waymark-before': {module:'waymark-review'},
  '--waymark-after': {module:'waymark-review'},
  '--mooring-before': {module:'mooring-review'},
  '--mooring-after': {module:'mooring-review'},
  '--vigil-before': {module:'vigil-review'},
  '--vigil-after': {module:'vigil-review'},
  '--wayleave-before': {module:'wayleave-review'},
  '--wayleave-after': {module:'wayleave-review'},
  '--rebind-before': {module:'rebind-review'},
  '--rebind-after': {module:'rebind-review'},
  '--lodestar-before': {module:'lodestar-review'},
  '--lodestar-after': {module:'lodestar-review'},
  '--veilgate-before': {module:'veilgate-review'},
  '--veilgate-after': {module:'veilgate-review'},
  '--undertow-before': {module:'undertow-review'},
  '--undertow-after': {module:'undertow-review'},
  '--riftwake-before': {module:'riftwake-review'},
  '--riftwake-after': {module:'riftwake-review'},
  '--waystar-before': {module:'waystar-review'},
  '--waystar-after': {module:'waystar-review'},
  '--pledge-before': {module:'pledge-review'},
  '--pledge-after': {module:'pledge-review'},
  '--bourse-before': {module:'bourse-review'},
  '--bourse-after': {module:'bourse-review'},
  '--coffer-before': {module:'coffer-review'},
  '--coffer-after': {module:'coffer-review'},
  '--resonance-before': {module:'resonance-review'},
  '--resonance-after': {module:'resonance-review'},
  '--anvil-before': {module:'anvil-review'},
  '--anvil-after': {module:'anvil-review'},
  '--unbind-before': {module:'unbind-review'},
  '--unbind-after': {module:'unbind-review'},
  '--tension-before': {module:'tension-review'},
  '--tension-after': {module:'tension-review'},
  '--landing-before': {module:'landing-review'},
  '--landing-after': {module:'landing-review'},
  '--answer-before': {module:'answer-review'},
  '--answer-after': {module:'answer-review'},
  '--cast-words-before': {module:'cast-gate-review'},
  '--cast-words-after': {module:'cast-gate-review'},
  '--cast-gate-before': {module:'cast-gate-review'},
  '--cast-gate-after': {module:'cast-gate-review'},
  '--held-before': {module:'held-review'},
  '--held-after': {module:'held-review'},
  '--branch-before': {module:'branch-review'},
  '--branch-after': {module:'branch-review'},
  '--muster-refusal-before': {module:'hire-review'},
  '--muster-refusal-after': {module:'hire-review'},
  '--unveil-before': {module:'unveil-review'},
  '--unveil-after': {module:'unveil-review'},
  '--stow-before': {module:'stow-review'},
  '--stow-after': {module:'stow-review'},
  '--slate-before': {module:'slate-review'},
  '--slate-after': {module:'slate-review'},
  '--temper-before': {module:'temper-review'},
  '--temper-after': {module:'temper-review'},
  '--smith-before': {module:'smith-review'},
  '--smith-after': {module:'smith-review'},
  '--counter-signs-before': {module:'counter-signs-review'},
  '--counter-signs-after': {module:'counter-signs-review'},
  '--quay-before': {module:'quay-review'},
  '--quay-after': {module:'quay-review'},
  '--oath-before': {module:'oath-review'},
  '--oath-after': {module:'oath-review'},
  '--homecoming-before': {module:'homecoming-review'},
  '--homecoming-after': {module:'homecoming-review'},
  '--font-before': {module:'font-rite-review'},
  '--font-after': {module:'font-rite-review'},
  '--workshop-before': {module:'workshop-review'},
  '--workshop-after': {module:'workshop-review'},
  '--salvage-before': {module:'salvage-review'},
  '--salvage-after': {module:'salvage-review'},
  '--counter-before': {module:'counter-review'},
  '--counter-after': {module:'counter-review'},
  '--inlay-before': {module:'inlay-review'},
  '--inlay-after': {module:'inlay-review'},
  '--threshold-before': {module:'threshold-review'},
  '--threshold-after': {module:'threshold-review'},
  '--contract-before': {module:'contract-review'},
  '--contract-after': {module:'contract-review'},
  '--fury-before': {module:'fury-review'},
  '--fury-after': {module:'fury-review'},
  '--wayfinding-before': {module:'wayfinding-review'},
  '--wayfinding-after': {module:'wayfinding-review'},
  '--wakeways-before': {module:'wakeways-review'},
  '--wakeways-after': {module:'wakeways-review'},
  '--barriers-before': {module:'field-barriers-review'},
  '--barriers-after': {module:'field-barriers-review'},
  '--muster-before': {module:'muster-review'},
  '--muster-after': {module:'muster-review'},
  '--ascent-before': {module:'ascent-review'},
  '--ascent-after': {module:'ascent-review'},
  '--calling-before': {module:'calling-review'},
  '--calling-after': {module:'calling-review'},
  '--escape-wake-before': {module:'escape-wake-review'},
  '--escape-wake-after': {module:'escape-wake-review'},
  '--assault-finish-before': {module:'assault-finish-review'},
  '--assault-finish-after': {module:'assault-finish-review'},
  '--den-return-before': {module:'den-return-review'},
  '--den-return-after': {module:'den-return-review'},
  '--lair-finish-before': {module:'lair-finish-review'},
  '--lair-finish-after': {module:'lair-finish-review'},
  '--population-finish-before': {module:'population-finish-review'},
  '--population-finish-after': {module:'population-finish-review'},
  '--field-finish-before': {module:'field-finish-review'},
  '--field-finish-after': {module:'field-finish-review'},
  '--puzzle-finish-before': {module:'puzzle-finish-review'},
  '--puzzle-finish-after': {module:'puzzle-finish-review'},
  '--water-quench-before': {module:'water-quench-review'},
  '--water-quench-after': {module:'water-quench-review'},
  '--wild-signs-before': {module:'wild-signs-review'},
  '--wild-signs-after': {module:'wild-signs-review'},
  '--boss-defeat-before': {module:'boss-defeat-review'},
  '--boss-defeat-after': {module:'boss-defeat-review'},
  '--field-dispatch-before': {module:'field-dispatch-review'},
  '--field-dispatch-after': {module:'field-dispatch-review'},
  '--passage-map-before': {module:'passage-review'},
  '--passage-map-after': {module:'passage-review'},
  '--passage-before': {module:'passage-review'},
  '--passage-after': {module:'passage-review'},
  '--field-study-before': {module:'field-study-review'},
  '--field-study-after': {module:'field-study-review'},
  '--field-arrivals-before': {module:'field-arrivals-review'},
  '--field-arrivals-after': {module:'field-arrivals-review'},
  '--vocation-deeds-before': {module:'vocation-deeds-review'},
  '--vocation-deeds-after': {module:'vocation-deeds-review'},
  '--oracle-fields-before': {module:'oracle-fields-review'},
  '--oracle-fields-after': {module:'oracle-fields-review'},
  '--odyssey-atlas-before': {module:'odyssey-atlas-review'},
  '--odyssey-atlas-after': {module:'odyssey-atlas-review'},
  '--odyssey-signals-before': {module:'odyssey-signals-review'},
  '--odyssey-signals-after': {module:'odyssey-signals-review'},
  '--voyages-before': {module:'voyage-signals-review'},
  '--voyages-after': {module:'voyage-signals-review'},
  '--depth-signals-before': {module:'depth-signal-review'},
  '--depth-signals-after': {module:'depth-signal-review'},
  '--crossings-before': {module:'crossing-review'},
  '--crossings-after': {module:'crossing-review'},
  '--quarry-falls-before': {module:'quarry-fall-review'},
  '--quarry-falls-after': {module:'quarry-fall-review'},
  '--omens-before': {module:'encounter-omen-review'},
  '--omens-after': {module:'encounter-omen-review'},
  '--companies-before': {module:'company-review'},
  '--companies-after': {module:'company-review'},
  '--tallies-before': {module:'tally-review'},
  '--tallies-after': {module:'tally-review'},
  '--deed-recaps-before': {module:'deed-review'},
  '--deed-recaps-after': {module:'deed-review'},
  '--deeds-before': {module:'deed-review'},
  '--deeds-after': {module:'deed-review'},
  '--saga-before': {module:'saga-review'},
  '--saga-after': {module:'saga-review'},
  '--suture-hunt-before': {module:'suture-hunt-review'},
  '--suture-hunt-after': {module:'suture-hunt-review'},
  '--bonewright-before': {module:'bonewright-review'},
  '--bonewright-after': {module:'bonewright-review'},
  '--chambers-before': {module:'chamber-review'},
  '--chambers-after': {module:'chamber-review'},
  '--sanctum-before': {module:'sanctum-review'},
  '--sanctum-after': {module:'sanctum-review'},
  '--warfront-before': {module:'warfront-review'},
  '--warfront-after': {module:'warfront-review'},
  '--garrisons-before': {module:'garrison-review'},
  '--garrisons-after': {module:'garrison-review'},
  '--apparitions-before': {module:'apparition-review'},
  '--apparitions-after': {module:'apparition-review'},
  '--quickening-before': {module:'quickening-review'},
  '--quickening-after': {module:'quickening-review'},
  '--writs-before': {module:'writs-review'},
  '--writs-after': {module:'writs-review'},
  '--harbor-gates-before': {module:'harbor-gates-review'},
  '--harbor-gates-after': {module:'harbor-gates-review'},
  '--quay-before': {module:'quay-review'},
  '--quay-after': {module:'quay-review'},
  '--convoy-before': {module:'convoy-review'},
  '--convoy-after': {module:'convoy-review'},
  '--quarry-signs-before': {module:'quarry-sign-review'},
  '--quarry-signs-after': {module:'quarry-sign-review'},
  '--highway-before': {module:'highway-review'},
  '--highway-after': {module:'highway-review'},
  '--outbreak-before': {module:'outbreak-review'},
  '--outbreak-after': {module:'outbreak-review'},
  '--riftwork-before': {module:'riftwork-review'},
  '--riftwork-after': {module:'riftwork-review'},
  '--war-fall-before': {module:'war-fall-review'},
  '--war-fall-after': {module:'war-fall-review'},
  '--seethe-before': {module:'seethe-review'},
  '--seethe-after': {module:'seethe-review'},
  '--court-before': {module:'night-court-review'},
  '--court-after': {module:'night-court-review'},
  '--wake-before': {module:'deadwake-review'},
  '--wake-after': {module:'deadwake-review'},
  '--drove-before': {module:'drove-review'},
  '--drove-after': {module:'drove-review'},
  '--spirit-before': {module:'spirit-review'},
  '--spirit-after': {module:'spirit-review'},
  '--territory-before': {module:'territory-review'},
  '--territory-after': {module:'territory-review'},
  '--straying-before': {module:'straying-review'},
  '--straying-after': {module:'straying-review'},
  '--holdfast-before': {module:'holdfast-review'},
  '--holdfast-after': {module:'holdfast-review'},
  '--borough-before': {module:'borough-review'},
  '--borough-after': {module:'borough-review'},
  '--marrow-seams-before': {module:'marrow-seams-review'},
  '--marrow-seams-after': {module:'marrow-seams-review'},
  '--arena-bindings-before': {module:'arena-bindings-review'},
  '--arena-bindings-after': {module:'arena-bindings-review'},
  '--rift-courts-before': {module:'rift-court-review'},
  '--rift-courts-after': {module:'rift-court-review'},
  '--colossus-cycles-before': {module:'colossus-cycle-review'},
  '--colossus-cycles-after': {module:'colossus-cycle-review'},
  '--front-arrival-before': {module:'front-arrival-review'},
  '--front-arrival-after': {module:'front-arrival-review'},
  '--swarm-rise-before': {module:'swarm-rise-review'},
  '--swarm-rise-after': {module:'swarm-rise-review'},
  '--rouse-before': {module:'rouse-review'},
  '--rouse-after': {module:'rouse-review'},
  '--faction-entrances-before': {module:'faction-entrance-review'},
  '--faction-entrances-after': {module:'faction-entrance-review'},
  '--road-musters-before': {module:'road-muster-review'},
  '--road-musters-after': {module:'road-muster-review'},
  '--road-approaches-before': {module:'road-approach-review'},
  '--road-approaches-after': {module:'road-approach-review'},
  '--eldritch-calls-before': {module:'eldritch-call-review'},
  '--eldritch-calls-after': {module:'eldritch-call-review'},
  '--wild-postures-before': {module:'wild-posture-review'},
  '--wild-postures-after': {module:'wild-posture-review'},
  '--lair-wrath-before': {module:'lair-wrath-review'},
  '--lair-wrath-after': {module:'lair-wrath-review'},
  '--sovereign-acts-before': {module:'sovereign-act-review'},
  '--sovereign-acts-after': {module:'sovereign-act-review'},
  '--empowerment-buffs-before': {module:'empowerment-buffs'},
  '--empowerment-buffs-after': {module:'empowerment-buffs'},
  '--empowerment-phases-before': {module:'warlord-phase-review'},
  '--empowerment-phases-after': {module:'warlord-phase-review'},
  '--seasonal-calls-before': {module:'reinforcement-review'},
  '--seasonal-calls-after': {module:'reinforcement-review'},
  '--reinforcement-calls-before': {module:'reinforcement-review'},
  '--reinforcement-calls-after': {module:'reinforcement-review'},
  '--hunt-retreats-before': {module:'hunt-retreat-review'},
  '--hunt-retreats-after': {module:'hunt-retreat-review'},
  '--regional-phases-before': {module:'warlord-phase-review'},
  '--regional-phases-after': {module:'warlord-phase-review'},
  '--colony-phases-before': {module:'warlord-phase-review'},
  '--colony-phases-after': {module:'warlord-phase-review'},
  '--warhost-phases-before': {module:'warlord-phase-review'},
  '--warhost-phases-after': {module:'warlord-phase-review'},
  '--warlord-phases-before': {module:'warlord-phase-review'},
  '--warlord-phases-after': {module:'warlord-phase-review'},
  '--reinforcement-before': {module:'reinforcement-review'},
  '--reinforcement-after': {module:'reinforcement-review'},
  '--choir-motion': {module:'fracture-stance-review'},
  '--fracture-motion': {module:'fracture-stance-review'},
  '--fracture-phases-before': {module:'fracture-stance-review'},
  '--fracture-phases': {module:'fracture-stance-review'},
  '--fracture-stances-before': {module:'fracture-stance-review'},
  '--fracture-stances': {module:'fracture-stance-review'},
  '--combat-batch-before': {module:'combat-popup-batch'},
  '--combat-batch': {module:'combat-popup-batch'},
  '--rhizarch-flowering': {module:'rhizarch-flowering'},
  '--popup-live-frames': {module:'popup-live-frames'},
  '--popup-plates': {module:'popup-field-samples'},
  '--popup-encounters': {module:'combat-popup-review'},
  '--family-art-routes': {module:'family-art-review'},
  '--family-arts-before': {module:'family-art-review'},
  '--family-arts': {module:'family-art-review'},
  '--recent-combat-before': {module:'recent-combat-inspection'},
  '--recent-combat': {module:'recent-combat-inspection'},
  '--inscription-trials': {module:'inscription-inspection'},
  '--refraction': {module:'refraction-inspection'},
  '--arts-before': {module:'art-motion-inspection'},
  '--arts-after': {module:'art-motion-inspection'},
  '--visual-sweep-before': {module:'zone-art-inspection'},
  '--visual-sweep': {module:'zone-art-inspection'},
  '--art-habitats': {module:'art-habitats-inspection',report:'art-habitats'},
  '--grave-style-before': {module:'activity-cover-inspection'},
  '--grave-style': {module:'activity-cover-inspection'},
  '--activity-covers-before': {module:'activity-cover-inspection'},
  '--activity-covers': {module:'activity-cover-inspection'},
  '--world-resonance-before': { module:'world-resonance-inspection' },
  '--world-resonance': { module:'world-resonance-inspection' },
  '--object-motion': { module:'object-motion-inspection' },
  '--world-refinements': { module:'world-refinement-inspection', report:'world-refinements' },
  '--zone-art': { module:'zone-art-inspection' },
  '--zone-scenes': { module:'zone-scene-inspection', report:'zone-scenes' },
  '--activity-art': { module:'activity-art-inspection', report:'activity-art' },
  '--identity': { module:'visual-identity-inspection', report:'visual-identity' },
  '--rush': { module:'rush-encounter-inspection', report:'stampeding-encounter' },
  '--sites': { module:'field-encounter-inspection', report:'field-encounters' },
  '--vitals': { module:'vital-hud-inspection', report:'vital-hud' },
  '--world': { module:'world-moment-inspection', report:'world-moments' },
  '--interplay': { module:'effect-interplay-inspection', report:'effect-interplay' },
  '--releases': { module:'status-release-inspection', report:'status-releases' },
  '--glassworks': { module:'glassworks-inspection', report:'glassworks-inscription-frames' },
  '--mechanics': { module:'mechanic-visual-inspection', report:'mechanic-coverage' },
  '--buffs': { module:'buff-presentation-inspection', report:'buff-coverage' },
};
const mode = Object.keys(inspections).find(flag => process.argv.includes(flag));
const inspection = mode && require('./'+inspections[mode].module+'.cjs');

async function serveGame() {
  const { build } = await import('vite');
  const result = await build({ logLevel:'error', build:{write:false,emptyOutDir:false},
    plugins:[...(inspection?.buildPlugins?.(mode) ?? []),{name:'debuff-inspection',transform(source,id) {
      if (!id.replaceAll('\\','/').endsWith('/src/main.ts')) return;
      if (inspection) return source + '\n' + inspection.entry;
      return source + "\nimport {STATUS_DEFS as qaDefs} from './engine/status';" +
        "\nimport {statusIcons as qaIcons,drawStatusIcons as qaDraw} from './render/vis/statusIcons';" +
        "\nwindow.debuffInspection = {defs:qaDefs,icons:qaIcons,draw:qaDraw};";
    }}] });
  const files = new Map([result].flat().flatMap(r => r.output).map(f => ['/'+f.fileName, f]));
  const mime = {'.js':'text/javascript','.html':'text/html','.css':'text/css','.webp':'image/webp','.png':'image/png','.svg':'image/svg+xml'};
  const server = require('node:http').createServer((req,res) => {
    const key = new URL(req.url,'http://localhost').pathname;
    if (key.startsWith('/__save/')) { res.end('{}'); return; }
    const file = files.get(key === '/' ? '/index.html' : key);
    if (!file) { res.writeHead(404); res.end(); return; }
    res.setHeader('content-type',mime[path.extname(file.fileName)] ?? 'application/octet-stream');
    res.end(file.type === 'chunk' ? file.code : file.source);
  });
  await new Promise((resolve,reject) => { server.once('error',reject); server.listen(0,'127.0.0.1',resolve); });
  return server;
}

async function launch() {
  const server = await serveGame();
  try {
    fs.mkdirSync(reports,{recursive:true});
    const profile = fs.mkdtempSync(path.join(reports,'debuff-inspection-'));
    try {
      const child = require('node:child_process').spawn(require('electron'),[__filename,...(mode ? [mode] : [])],{
        windowsHide:true,stdio:'inherit',env:{...process.env,DEBUFF_INSPECTION_PROFILE:profile,
          DEBUFF_INSPECTION_URL:'http://127.0.0.1:'+server.address().port}});
      const code = await new Promise((resolve,reject) => {child.once('error',reject); child.once('exit',resolve);});
      assert.equal(code,0,'game inspection failed');
    } finally {
      assert.equal(path.dirname(profile),reports);
      assert.ok(path.basename(profile).startsWith('debuff-inspection-'));
      fs.rmSync(profile,{recursive:true,force:true,maxRetries:8,retryDelay:250});
    }
  } finally {server.close();}
}

// Runs inside the actual game. Only the camera crop and gallery labels belong to this harness.
function inspectActors() {
  window.requestAnimationFrame = () => 0;
  __game.account().ledger.prologue_lived = 1;
  __game.devStartRun('guardian'); __game.ui.hideAll(); __game.step(240);
  Object.defineProperty(performance,'now',{value:()=>4200,configurable:true});
  const w = __game.world(), r = __game.renderer, qa = window.debuffInspection;
  const zombie = w.createMonster('zombie',5,'enemy'), hero = w.player;
  zombie.pos = {...hero.pos}; zombie.facing = zombie.facingPrev = .6; zombie.spawnedAt = -50;
  zombie.skills = []; w.actors.push(zombie);
  const tile = document.createElement('canvas'); tile.width = 152; tile.height = 104;
  const c = tile.getContext('2d',{willReadFrequently:true});
  const ids = Object.keys(qa.defs).filter(id => !qa.defs[id].beneficial).sort((a,b) => qa.defs[a].label.localeCompare(qa.defs[b].label) || a.localeCompare(b));
  function draw(a, ids, stacks=1) {
    for (const id of new Set(a.statuses.map(s => s.id))) a.endStatus(id);
    for (const id of ids) a.applyStatus(id,0,1,'Specimen');
    for (const s of a.statuses) {
      s.stacks = stacks; s.remaining *= .56;
      if (qa.defs[s.id]?.bank) s.bankFrac = .55;
    }
    c.resetTransform(); c.fillStyle = '#2b3035'; c.fillRect(0,0,tile.width,tile.height);
    c.save(); c.translate(76,51); c.scale(2,2); c.translate(-a.pos.x,-a.pos.y);
    r.drawActor(a,w); c.restore();
  }
  function sheet(columns,rows) {
    const canvas = document.createElement('canvas'); canvas.width=columns*152; canvas.height=rows*128;
    const g = canvas.getContext('2d'); g.fillStyle='#171d22'; g.fillRect(0,0,canvas.width,canvas.height);
    return {canvas,g,columns};
  }
  function stamp(sheet,index,a,label) {
    const x=index%sheet.columns*152, y=Math.floor(index/sheet.columns)*128;
    sheet.g.drawImage(tile,x,y);
    // The swatches use the same icon painter, durations and stack labels as the Life HUD.
    const icons=qa.icons(a.statuses,{});
    qa.draw(sheet.g,icons.map((icon,i)=>({icon,x:x+5+i*20,y:y+78,w:19,h:21})));
    sheet.g.fillStyle='#e9dfc8'; sheet.g.font='13px Verdana'; sheet.g.textAlign='center';
    sheet.g.fillText(label,x+76,y+120,145);
  }
  const hud=document.createElement('canvas'); hud.width=hud.height=24;
  const h=hud.getContext('2d',{willReadFrequently:true});
  function hasVisibleGlyph(a) {
    const [icon]=qa.icons(a.statuses,{});
    if (!icon) return false;
    h.clearRect(0,0,24,24); qa.draw(h,[{icon,x:0,y:0,w:24,h:24}]);
    // Sample inside the frame, away from stacks and the duration track.
    const data=h.getImageData(4,5,15,13).data;
    let lit=0;
    for(let i=0;i<data.length;i+=4) if(Math.max(data[i],data[i+1],data[i+2])>100 && data[i+3]>180) lit++;
    return lit>=3;
  }
  const atlas=sheet(8,Math.ceil(ids.length/8)), samples=sheet(4,4), failures=[];
  const original=r.ctx;
  try {
    r.ctx=c;
    // The crop ends above the colored status pips. A pip alone cannot pass.
    const rows=Math.min(104,Math.floor(51+2*(zombie.radius+3)));
    const pixels=()=>c.getImageData(0,0,152,rows).data;
    draw(zombie,[]); const reference=pixels();
    for (const [i,id] of ids.entries()) {
      draw(zombie,[id]);
      const actual=pixels();
      let changed=0;
      for (let j=0;j<actual.length;j+=4) {
        if(Math.abs(actual[j]-reference[j])+Math.abs(actual[j+1]-reference[j+1])+Math.abs(actual[j+2]-reference[j+2])>12) changed++;
      }
      if(changed<5 || !hasVisibleGlyph(zombie)) failures.push(id);
      stamp(atlas,i,zombie,qa.defs[id].label);
      draw(zombie,[]);
      if (!pixels().every((v,j)=>v===reference[j])) failures.push(id+' after cleanse');
    }
    for (const group of [
      ['silence','doom','jinxed'], ['frozen','impaled','shock'],
      ['infected_miasma','scalded','infected_adrenal'], ['living_bomb','doombrand','powder_charge'],
    ]) {
      draw(zombie,group); const combined=pixels();
      draw(zombie,[...group].reverse());
      if (!pixels().every((v,j)=>v===combined[j])) failures.push(group.join('+')+' reordered');
      for (const id of group) {
        draw(zombie,group.filter(other=>other!==id));
        if (pixels().every((v,j)=>v===combined[j])) failures.push(id+' hidden in '+group.join('+'));
      }
    }
    const examples=[
      ['Healthy',[]],['Ignited',['burn']],['Chilled',['chill']],['Frozen',['frozen']],
      ['Silenced',['silence']],['Disarmed',['disarm']],['Rooted',['rooted']],['Stunned',['stun']],
      ['Petrifying ×3',['petrifying'],3],['Petrified',['petrified']],['Bogged',['bogged']],['Horrified',['horrified']],
      ['Powder Charge',['powder_charge']],['Doombrand',['doombrand']],['Silence + Jinx',['silence','jinxed']],['Impale + Shock',['impaled','shock']],
    ];
    for (const [i,[label,effects,n]] of examples.entries()) {
      const actor=i>=12 ? hero : zombie;
      draw(actor,effects,n); stamp(samples,i,actor,label);
    }
    return {count:ids.length,failures,atlas:atlas.canvas.toDataURL(),samples:samples.canvas.toDataURL(),fatal:__game.crash().fatal};
  } finally { r.ctx=original; }
}

async function inspect() {
  const {app,BrowserWindow} = require('electron');
  app.setPath('userData',process.env.DEBUFF_INSPECTION_PROFILE); app.disableHardwareAcceleration();
  await app.whenReady();
  const win = new BrowserWindow({show:false,width:1200,height:900,webPreferences:{offscreen:true,backgroundThrottling:false}});
  const timeout=setTimeout(()=>app.exit(1),120000);
  try {
    await win.loadURL(process.env.DEBUFF_INSPECTION_URL);
    if (inspection?.inspectBatches) {
      await inspection.inspectBatches(win,reports,()=>timeout.refresh());
      return;
    }
    const result = await win.webContents.executeJavaScript('(()=>{try{return ('+(inspection?.inspect ?? inspectActors)+')()}catch(e){return {error:e.stack}}})()');
    if (result.error) throw new Error(result.error);
    assert.equal(result.fatal,null);
    const images = mode ? [[inspections[mode].report,result.samples]] : [['debuff-coverage',result.samples],['debuff-atlas',result.atlas]];
    for(const [name,image] of images) {
      fs.writeFileSync(path.join(reports,name+'.png'),Buffer.from(image.split(',')[1],'base64'));
    }
    assert.deepEqual(result.failures,[],'body and HUD coverage');
    console.log(result.count+(mode ? ' '+mode.slice(2)+' samples verified in the game.' : ' debuffs painted in the game, with player and mixed-status samples.'));
  } finally {clearTimeout(timeout);win.destroy();}
}

if(process.versions.electron) {
  inspect().then(()=>require('electron').app.exit(0),error=>{console.error(error);require('electron').app.exit(1);});
} else {
  launch().catch(error=>{console.error(error);process.exitCode=1;});
}
