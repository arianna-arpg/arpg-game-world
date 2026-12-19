import { weakPointBonus } from '../src/engine/weakpoints';
import { LocalStatusInk, RimLayout, rimCost } from '../src/render/vis/rimLayout';
import { FootingContacts } from '../src/engine/footing';
import { SlotBindingDisplay, slotBindings, restrictionsFor } from '../src/render/vis/slotBindings';
import { strict as assert } from 'node:assert';
import { makeSimWorld } from '../src/sim/arena';
import { seedGlobalRandom } from '../src/sim/rng';
import { mod } from '../src/engine/stats';
import { STATUS_DEFS, type ActiveStatus } from '../src/engine/status';
import { applyDot } from '../src/engine/damage';
import { afflictionPressureOf, statusDamageOver } from '../src/engine/afflictionPressure';
import { collectActiveFx, collectFalterK } from '../src/render/screenFx';
import { AfflictionRim, composeAfflictionEdge, composeAfflictionPaint } from '../src/render/vis/afflictionEdge';
import { collectStatusBodyCues, collectStatusBodyParts } from '../src/render/vis/defenseCueLayer';
import { DEBUFF_LOOKS } from '../src/data/debuffLooks';
import { ControlRim, eddyVisibility } from '../src/render/vis/controlRim';
import { PART_PAINTERS } from '../src/render/vis/parts';
import { activeDebuffs, statusPresentation } from '../src/render/statusPresentation';
import { anatomyCueState } from '../src/engine/anatomyCues';
import { AFFLICTION_CUE_CFG as C, FAMILY_RIMS, RIM_MATERIALS, afflictionMotif } from '../src/data/afflictionCues';
import { serializeSnapshot, applySnapshot } from '../src/net/snapshot';
import { makeSettings, serializeSettings, deserializeSettings } from '../src/meta/settings';
import { CLASSES } from '../src/data/classes';
import { SKILLS } from '../src/data/skills';
import { makeSkillInstance } from '../src/engine/skills';
import { fieldMarkCount } from '../src/data/skillFlightVisuals';
import { fieldProfile } from '../src/data/skillAreaVisuals';
import { registerStatusVisualSignal, statusVisualStep } from '../src/engine/statusVisualStrength';
import { NullInput } from '../src/net/intent';

seedGlobalRandom(0xaff1);
let count = 0;
const check = (name: string, ok: boolean) => { assert.ok(ok, name); console.log('PASS ' + name); count++; };
const near = (a: number, b: number) => Math.abs(a - b) < 1e-7;
const status = (id: string, dps = 10, remaining = 6, stacks = 1): ActiveStatus => ({ id, dps, remaining, stacks, sourceName: 'probe' });
function fixture() {
  const w = makeSimWorld('guardian', 0xaff1), p = w.player;
  w.actors = [p]; p.statuses = [];
  p.sheet.setSource('affliction-rig', [mod('life', 'override', 100), mod('damageTaken', 'override', 1),
    ...['energyShield', 'manaShield', 'esDotResist', 'esDotBypass', 'staggerFrac', 'lastGasp', 'lifeRegen'].map(s => mod(s, 'override', 0))]);
  p.fillResources(); p.life = 100; p.es = p.ward = p.absorb = 0;
  return { w, p };
}
const total = (p: ReturnType<typeof fixture>['p']) => Object.values(afflictionPressureOf(p)).reduce((a, b) => a + b, 0);
{
  const { p, w } = fixture(), remote = fixture().w;
  const native = activeDebuffs(Object.keys(STATUS_DEFS).map(id => status(id, 0)));
  const ids = native.map(s => s.id).sort();
  assert.deepEqual(Object.keys(DEBUFF_LOOKS).sort(), ids, 'every native debuff needs a visual inventory entry');
  for (const s of native) {
    const def = STATUS_DEFS[s.id];
    p.statuses = [{...s, statusDuration: 8}];
    assert.ok(statusPresentation(s)?.glyph?.startsWith('M'), s.id + ' needs a HUD silhouette');
    assert.ok(DEBUFF_LOOKS[s.id]?.description.trim(), s.id + ' needs its ongoing signal documented');
    const screen=statusPresentation(s)?.screen;
    if(screen?.kind==='vignette'){
      const profile=afflictionMotif(screen.motif??'generic');
      assert.ok(profile!==afflictionMotif('generic') && profile!==afflictionMotif('soft'),
        s.id+' has a screen setting but still renders a fallback');
    }
    const body = collectStatusBodyCues(p);
    if (!body.length) {
      assert.ok(def.conceals || (def.weakSpot && def.weakSpot.cue !== false) || def.panic ||
        (s.id === 'harrowing' && def.buildup?.into === 'horrified'), s.id + ' needs an ongoing actor cue');
    }
    for (const cue of body) {
      assert.ok(cue.parts?.length || cue.coating || cue.lean, s.id + ' has an empty cue');
      for (const part of cue.parts ?? []) {
        assert.ok(PART_PAINTERS[part.kind], s.id + ' has an unknown part: ' + part.kind);
        if (part.kind === 'statusInk') assert.match(String(part.params?.path), /^M/);
        if (part.color) assert.match(part.color, /^#(?:[0-9a-f]{3}|[0-9a-f]{6})$/i);
      }
    }
    applySnapshot(remote, serializeSnapshot(w, 9));
    assert.deepEqual(collectStatusBodyCues(remote.player), body, s.id + ' on the remote client');
    p.statuses[0].remaining = 0;
    assert.equal(collectStatusBodyCues(p).length, 0, s.id + ' after expiry');
    assert.equal(activeDebuffs(p.statuses).length, 0, s.id + ' HUD after expiry');
  }
  check(ids.length + ' live native debuffs have their actor and HUD signals covered', true);
  p.statuses = [];
  p.applyStatus('exposed', 0, 1, 'probe');
  check('Exposed supplies its real, replicated anatomical window', anatomyCueState(p).weakpoints.length > 0);
  applySnapshot(remote, serializeSnapshot(w, 10));
  assert.deepEqual(anatomyCueState(remote.player).weakpoints, anatomyCueState(p).weakpoints);
  p.statuses = [];
  const coats = () => collectStatusBodyCues(p).filter(c => c.group === 'stone-plates').map(c => c.coating!.alpha);
  p.applyStatus('petrifying', 0, 1, 'probe');
  const first = coats()[0];
  for (let i = 1; i < 3; i++) p.applyStatus('petrifying', 0, 1, 'probe');
  const third = coats()[0];
  for (let i = 3; i < STATUS_DEFS.petrifying.maxStacks!; i++) p.applyStatus('petrifying', 0, 1, 'probe');
  check('stone grows at the authored stack threshold and hardens on conversion', first < third && third < coats()[0]
    && p.statuses.some(s => s.id === 'petrified'));
  const charges = ['living_bomb', 'doombrand', 'powder_charge'];
  p.statuses = charges.map((id, i) => ({...status(id, 0, i + 1), statusDuration: 4}));
  for (const [i,s] of p.statuses.entries()) {
    const cue = collectStatusBodyCues(p).find(c => c.group === s.id);
    assert.equal(cue?.parts?.find(part => part.kind === 'wickTaper')?.params?.fill, (i + 1) / 4);
  }
  p.statuses.push({...status('powder_charge', 0, 1), statusDuration: 4}, status('jinxed'), status('silence'),status('infected_miasma'),status('infected_mutant'));
  const mixed = collectStatusBodyCues(p);
  assert.equal(mixed.find(c => c.group === 'powder_charge')?.parts?.at(-1)?.params?.fill, .25);
  p.statuses.reverse();
  assert.deepEqual(collectStatusBodyCues(p), mixed);
  check('simultaneous fuses, seals and infection materials survive ordering', mixed.length === 7);
  applySnapshot(remote, serializeSnapshot(w, 11));
  assert.deepEqual(collectStatusBodyCues(remote.player), mixed);
  p.statuses = [{...status('living_bomb', 0), remainingKnown: false, statusDuration: 4}];
  check('a legacy clockless charge still wears its payload without a false fuse', collectStatusBodyParts(p).length === 1);
  p.downed = true;
  check('downing hides attachments', collectStatusBodyCues(p).length === 0);
  p.downed = false; p.dead = true;
  check('death hides attachments', collectStatusBodyCues(p).length === 0);
  p.dead = false; p.endStatus('living_bomb');
  check('cleansing removes the attachment and its HUD glyph', !collectStatusBodyCues(p).length && !activeDebuffs(p.statuses).length);
}
{
  const { w, p } = fixture();
  p.statuses = ['chill','frozen','scorch','burn','shock','doom','poison','bleed','decay','impaled'].map(id => status(id));
  const groups = () => collectStatusBodyCues(p).map(cue => cue.group).join(',');
  const materials = groups();
  check('independent body materials compose once in stable paint order',
    materials === 'lodged-steel,rime,rot-veins,open-wound,toxin,kindling,static,doom-seal');
  p.statuses.reverse();
  check('freeze supersedes chill regardless of source order', groups() === materials && collectStatusBodyParts(p).some(row => row.kind === 'icePrism'));
  p.endStatus('frozen');
  check('ice shell lifts while remaining chill coats the silhouette', collectStatusBodyCues(p).some(c => c.coating && c.group === 'rime')
    && !collectStatusBodyParts(p).some(row => row.kind === 'icePrism'));
  p.statuses.find(s => s.id === 'burn')!.visual = 'white_heat';
  check('White Heat owns the kindling group across independent burns', groups() === materials
    && collectStatusBodyParts(p).some(row => row.kind === 'emberSparks') && !collectStatusBodyParts(p).some(row => row.kind === 'wornFlames'));
  const remote = fixture().w;
  applySnapshot(remote, serializeSnapshot(w, 9));
  check('replicated status lanes paint the same materials', JSON.stringify(collectStatusBodyCues(remote.player)) === JSON.stringify(collectStatusBodyCues(p)));
  p.statuses = [status('frozen', 0, 0), status('burn', 0, 2, 0), status('probe_unknown')];
  check('expired, empty and unknown lanes add no material', !collectStatusBodyCues(p).length);
  const shock = composeAfflictionEdge(collectActiveFx([status('shock', 0)]), {}, 'still', 5);
  check('shock draws a stationary fork at the player edge in Still mode', shock?.layers[0].profile.gesture === 'arc' && shock.seconds === 0);
  p.statuses = [];
  for (let i = 1; i < STATUS_DEFS.chill.maxStacks!; i++) p.applyStatus('chill', 0, 1, 'winter');
  check('real chill buildup wears only the rimed coating', collectStatusBodyParts(p).some(part => part.kind === 'icicles')
    && !collectStatusBodyParts(p).some(part => part.kind === 'icePrism'));
  p.applyStatus('chill', 0, 1, 'winter');
  check('the hit that reaches the chill cap replaces rime with the ice shell', !p.statuses.some(row => row.id === 'chill') && p.statuses.some(row => row.id === 'frozen')
    && collectStatusBodyParts(p).some(part => part.kind === 'icePrism'));
}
{
  const { p } = fixture();
  check('healthy statusless body has no pressure', total(p) === 0);
  p.statuses = [status('burn')];
  check('two seconds of burn measures current life', near(total(p), 0.2));
  p.life = 20; check('same burn grows as actual life shrinks', near(total(p), 1));
  p.reservedLife = 80; check('reservation does not invent extra spendable life', near(total(p), 1));
  p.life = 0.5; check('fractional remaining life is not rounded up to a whole point', near(total(p), 40)); p.life = 20;
  p.statuses[0].remaining = 0.1; check('nearly expired burn cannot project a full horizon', near(total(p), 0.05));
  p.statuses[0].remaining = 0; check('expired statuses stop pressure and screen cues immediately', total(p) === 0 && !collectActiveFx(p.statuses).length);
  p.statuses = [status('poison', 10, 6, 3)]; p.life = 100;
  check('actual stack DPS contributes', near(total(p), 0.6));
  p.invulnerable = true; check('immune body has no damage urgency', total(p) === 0); p.invulnerable = false;
  p.dead = true; check('death clears pressure', total(p) === 0); p.dead = false;
  p.downed = true; check('downed body clears pressure', total(p) === 0);
}
{
  const { p } = fixture(); p.statuses = [status('burn'), status('poison')];
  p.ward = 5; p.absorb = 5; p.es = 10;
  check('simultaneous ailments spend shared buffers only once', near(total(p), 0.2));
  const before = JSON.stringify({ statuses: p.statuses, life: p.life, ward: p.ward, absorb: p.absorb, es: p.es, mana: p.mana });
  for (let i = 0; i < 20; i++) afflictionPressureOf(p);
  check('forecast does not consume pools, statuses or clocks', before === JSON.stringify({ statuses: p.statuses, life: p.life, ward: p.ward, absorb: p.absorb, es: p.es, mana: p.mana }));
  const projected = total(p) * p.life, initial = p.life;
  for (let i = 0; i < 8; i++) { applyDot(p, 2.5, 'fire'); applyDot(p, 2.5, 'chaos'); }
  check('shared-pool estimate agrees with actual typed DoT damage', near(initial - p.life, projected));
}
for (const pool of ['ward', 'absorb', 'es'] as const) {
  const { p } = fixture(); p.statuses = [status('burn')]; p[pool] = 100;
  check(`${pool} protects life from urgency`, total(p) === 0);
}
{
  const { p } = fixture(); p.statuses = [status('burn')]; p.es = 100;
  p.sheet.setSource('affliction-rig-bypass', [mod('esDotBypass', 'override', 1, ['fire'])]);
  check('typed ES bypass remains threatening behind a full shield', near(total(p), 0.2));
  p.sheet.setSource('affliction-rig-resist', [mod('esDotResist', 'override', 1)]);
  check('ES DoT resistance suppresses threat', total(p) === 0);
  p.es = 0; check('resistance ends when the shield empties', near(total(p), 0.2));
  p.sheet.setSource('affliction-rig-taken', [mod('damageTaken', 'override', 0.5, ['fire'])]);
  check('typed damage-taken reduction scales pressure', near(total(p), 0.1));
  p.sheet.setSource('affliction-rig-mana', [mod('manaShield', 'override', 0.5)]); p.mana = 100;
  check('mana shield pays its share', near(total(p), 0.05));
}
{
  const { p } = fixture(); p.statuses = [status('burn', 40)]; p.es = 10;
  p.sheet.setSource('affliction-rig-resist', [mod('esDotResist', 'override', 0.5)]);
  check('forecast notices ES resistance ending inside the horizon', near(total(p), 0.6));
}
{
  const s = { ...status('wither_agony', 10, 8), total: 8 };
  check('ramp integrates the actual upcoming curve', near(statusDamageOver(s, 0, 2), 5));
  s.remaining = 2; check('late ramp is stronger', near(statusDamageOver(s, 0, 2), 35));
  const burst = { ...status('bleed', 0), popAcc: 12 };
  check('banked reapply burst counted once', statusDamageOver(burst, 0, 0.25) === 12 && statusDamageOver(burst, 0.25, 0.5) === 0);
}
{
  const { p } = fixture(); p.es = 1000; p.statuses = [{ ...status('doom', 0), rupture: 60 }];
  const early = total(p); check('Doom reads its armed cull bank despite ES', near(early, 0.6 * C.armedUrgencyFloor));
  p.statuses[0].remaining = 0.1; check('Doom urgency grows toward expiry', total(p) > early);
  p.life = 60; check('Doom grows toward the real cull line', total(p) > 0.9);
  check('Doom inherits a clasp instead of requiring an id branch', collectActiveFx(p.statuses)[0].def.motif === 'doom');
}
{
  const { p } = fixture(); p.statuses = [status('burn', 1)];
  const edge = () => composeAfflictionEdge(collectActiveFx(p.statuses), afflictionPressureOf(p), 'still', 0)!;
  const mild = edge().layers[0];
  check('minor burn has its own subtle kindling even at full life', mild.severity === 0 && mild.alpha > 0 && mild.alpha < 0.15 && mild.profile.gesture === 'ember');
  p.statuses = [status('burn', 20), status('bleed', 20), status('poison', 20), { ...status('doom', 0), rupture: 80 }];
  const severe = edge(), byFamily = (family: string) => severe.layers.find(l => l.family === family)!;
  check('four simultaneous ailments retain all four visual layers', severe.layers.length === 4);
  check('burn intensifies its kindling geometry and alpha', byFamily('fire').severity > mild.severity && byFamily('fire').reach > mild.reach && byFamily('fire').alpha > mild.alpha);
  check('blood is dripping material, poison is its own green vignette', byFamily('wound').profile.gesture === 'drip' && byFamily('toxin').profile.gesture === 'vignette');
  check('families retain their own authored colors without a dominant blended hue', severe.layers.every(l => l.color === STATUS_DEFS[l.sources[0]].color));
  check('clutter budget retains even the fourth family', severe.layers.every(l => l.alpha > 0) && severe.layers.reduce((n,l) => n+l.alpha,0) <= C.opacityBudget + 1e-8);
  check('budget reserves quiet presence before scaling strong effects', severe.layers.every(l => l.alpha >= l.floor));
  const original = JSON.stringify(severe); p.statuses.reverse(); check('status reordering cannot change identities or placement', original === JSON.stringify(edge()));
  const fx = collectActiveFx(p.statuses), pressure = afflictionPressureOf(p);
  check('still mode freezes every family clock', JSON.stringify(composeAfflictionEdge(fx, pressure, 'still', 0)) === JSON.stringify(composeAfflictionEdge(fx, pressure, 'still', 5)));
  check('gentle mode carries the motion clock', composeAfflictionEdge(fx, pressure, 'gentle', 5)!.seconds === 5);
  check('off removes all ailment layers', !composeAfflictionEdge(fx, pressure, 'off', 0));
  p.statuses = []; check('cleanse clears every material layer', !composeAfflictionEdge(collectActiveFx(p.statuses), {}, 'still', 0));
  p.statuses = [status('burn', 20), status('scorch', 20), status('poison', 30)];
  const grouped = edge();
  check('multiple fire ailments share a layer and aggregate only fire severity', grouped.layers.length === 2
    && grouped.layers.find(m => m.family === 'fire')!.pressure > grouped.layers.find(m => m.family === 'toxin')!.pressure
    && grouped.layers.find(m => m.family === 'fire')!.sources.length === 2);
  // Increasing a different family cannot make a mild bleed look severe.
  const mixed = collectActiveFx([status('bleed'), status('burn'), status('poison')]);
  const before = composeAfflictionEdge(mixed, { bleed: 0.01, burn: 0.01, poison: 0.01 }, 'still', 0)!;
  const after = composeAfflictionEdge(mixed, { bleed: 0.01, burn: 10, poison: 0.01 }, 'still', 0)!;
  for (const family of ['wound', 'toxin']) {
    const a = before.layers.find(l => l.family === family)!, b = after.layers.find(l => l.family === family)!;
    check(family + ' severity/shape remains its own when burn rises', a.severity === b.severity && a.reach === b.reach && a.alpha === b.alpha);
  }
  const customFx = Array.from({length:12}, (_,i) => ({id:'custom'+i,k:1,color:'#abcdef',def:{kind:'vignette' as const,motif:'custom'+i}}));
  const many = composeAfflictionEdge(customFx, Object.fromEntries(customFx.map(f => [f.id,10])), 'still', 0)!;
  check('open family registry has no strongest-N cutoff', many.layers.length === 12 && many.layers.every(l => l.alpha > 0));
  check('many custom families still respect the intensity budget', many.layers.reduce((n,l)=>n+l.alpha,0) <= C.opacityBudget + 1e-8);
}
{
  const custom = 'probe_affliction_custom';
  STATUS_DEFS[custom] = { label: 'Custom', color: '#abcdef', duration: 5, dotType: 'cold' };
  try {
    const s = status(custom), fx = collectActiveFx([s]);
    check('new damage statuses inherit a universal screen read', fx[0]?.def.kind === 'vignette' && fx[0].color === '#abcdef');
    check('unknown motif resolves safely', afflictionMotif('missing').gesture === 'notch' && afflictionMotif('__proto__').gesture === 'notch');
    STATUS_DEFS[custom].screenCue = { motif: 'doom', color: '#fedcba', intensity: 0.3 };
    check('status data overrides family, color and intensity', collectActiveFx([s])[0].def.motif === 'doom' && collectActiveFx([s])[0].color === '#fedcba');
    STATUS_DEFS[custom].screenCue = false; check('status can opt out when other cues suffice', !collectActiveFx([s]).length);
    delete STATUS_DEFS[custom].screenCue; STATUS_DEFS[custom].beneficial = true;
    check('beneficial states do not create debuff overlays', !collectActiveFx([s]).length);
  } finally { delete STATUS_DEFS[custom]; }
  const fx = collectActiveFx([status('faintness', 0, 3, 1)]);
  check('existing faintness/falter channel remains stack-scaled', collectFalterK(fx) > 0 && collectFalterK(fx) < 0.55);
  const terrainFx = collectActiveFx([status('mired', 0)]);
  check('Mired carries its distinct mire screen cue', terrainFx.length === 1
    && terrainFx[0].id === 'mired' && terrainFx[0].def.kind === 'vignette'
    && terrainFx[0].def.motif === 'mire' && terrainFx[0].color === STATUS_DEFS.mired.color);
  check('expired terrain debuffs clear their screen cue', !collectActiveFx([status('mired', 0, 0)]).length);
  check('separate instances of one ailment do not duplicate the screen cue', collectActiveFx([status('burn'), status('burn')]).length === 1);
}
{
  const { w, p } = fixture(); p.statuses = [status('burn', 20), { ...status('doom', 0), rupture: 50 }];
  const client = fixture().w, snapshot = serializeSnapshot(w, 1); applySnapshot(client, snapshot);
  const mirror = client.actors[snapshot.actors.findIndex(a => a.id === p.id)];
  check('remote seat receives exact host-derived threat without needing DPS stats', JSON.stringify(afflictionPressureOf(mirror)) === JSON.stringify(afflictionPressureOf(p)) && mirror.statuses.every(s => s.dps === 0));
  check('remote and host compose the same edge', JSON.stringify(composeAfflictionEdge(collectActiveFx(mirror.statuses), afflictionPressureOf(mirror), 'still', 0)) === JSON.stringify(composeAfflictionEdge(collectActiveFx(p.statuses), afflictionPressureOf(p), 'still', 0)));
  p.statuses = []; applySnapshot(client, serializeSnapshot(w, 2));
  check('snapshot reconciliation clears cured threat', !mirror.afflictionPressure && !mirror.statuses.length);
}
{
  const settings = makeSettings(); check('default is gentle', settings.afflictionOverlays === 'gentle');
  for (const mode of ['gentle', 'still', 'off'] as const) {
    settings.afflictionOverlays = mode;
    check(`${mode} preference survives save/load`, deserializeSettings(serializeSettings(settings))!.afflictionOverlays === mode);
  }
  const legacy = serializeSettings(settings); delete legacy.afflictionOverlays;
  check('old saves get the default without migration', deserializeSettings(legacy)!.afflictionOverlays === 'gentle');
}
{
  const { w, p } = fixture(); p.statuses = [status('burn', 15)];
  const guest = w.addSeat('p1', CLASSES[0], new NullInput());
  guest.actor.statuses = [status('poison', 30)]; guest.actor.life = 20; guest.actor.es = 0;
  const client = fixture().w; client.clientSeatId = 'p1';
  applySnapshot(client, serializeSnapshot(w, 3));
  check('remote screen anchors to its own afflicted hero', client.player.statuses[0].id === 'poison'
    && JSON.stringify(afflictionPressureOf(client.player)) === JSON.stringify(afflictionPressureOf(guest.actor)));
  check('remote screen does not inherit the host burn', !('burn' in afflictionPressureOf(client.player)));
  guest.actor.statuses = [status('probe_untyped_dot', 30)]; guest.actor.ward = 10000;
  applySnapshot(client, serializeSnapshot(w, 4));
  check('untyped custom DoT retains its generic presence behind a shield on the client',
    collectActiveFx(client.player.statuses)[0]?.def.kind === 'vignette' && client.player.statuses[0].dps === 0);
  guest.actor.statuses = []; applySnapshot(client, serializeSnapshot(w, 5));
  check('own-seat cleanse clears generic hints and pressure', !collectActiveFx(client.player.statuses).length && total(client.player) === 0);
}
{
  const { w, p } = fixture();
  const impaleCueIds = Object.keys(STATUS_DEFS).filter(id => id === 'impaled' || id.startsWith('impaled_'));
  for (const id of impaleCueIds) {
    p.statuses = [{ ...status(id, 0), rupture: 100, casterId: p.id }];
    const impaleCue = composeAfflictionEdge(collectActiveFx(p.statuses), afflictionPressureOf(p), 'still', 0);
    check(id + ' has lodged body steel and edge spikes without invented DoT pressure',
      collectStatusBodyParts(p)[0]?.kind === 'lodgedSpikes' && impaleCue?.layers[0].profile.gesture === 'spike'
      && impaleCue.layers[0].severity === 0 && impaleCue.layers[0].alpha > 0);
  }
  p.statuses = impaleCueIds.map(id => status(id, 0));
  const impaleCueBody = JSON.stringify(collectStatusBodyParts(p));
  check('simultaneous Impale types share one body attachment and one edge layer',
    collectStatusBodyParts(p).length === 1 && composeAfflictionEdge(collectActiveFx(p.statuses), {}, 'still', 0)!.layers.length === 1);
  p.statuses.reverse();
  check('Impale attachment does not shuffle when statuses reorder', JSON.stringify(collectStatusBodyParts(p)) === impaleCueBody);
  p.statuses.push(status('burn'), status('poison'), status('bleed'), { ...status('doom', 0), rupture: 20 });
  const impaleCueMixed = composeAfflictionEdge(collectActiveFx(p.statuses), afflictionPressureOf(p), 'still', 0)!;
  check('Impale coexists with all four ailment families within the shared budget', impaleCueMixed.layers.length === 5
    && impaleCueMixed.layers.every(l => l.alpha > 0) && impaleCueMixed.layers.reduce((n, l) => n + l.alpha, 0) <= C.opacityBudget + 1e-8);
  p.statuses = [status('impaled', 0, 0)];
  check('expired Impale leaves neither body nor screen steel', !collectStatusBodyParts(p).length && !collectActiveFx(p.statuses).length);
  p.statuses = [status('impaled', 0)]; p.dead = true;
  check('dead Impale victim has no persistent body attachment', !collectStatusBodyParts(p).length); p.dead = false; p.downed = true;
  check('downed Impale victim has no persistent body attachment', !collectStatusBodyParts(p).length); p.downed = false;
  p.endStatus('impaled');
  check('cleansing Impale clears both cues', !collectStatusBodyParts(p).length && !collectActiveFx(p.statuses).length);
  const impaleCueGuest = w.addSeat('p1', CLASSES[0], new NullInput());
  impaleCueGuest.actor.statuses = impaleCueIds.map(id => status(id, 0));
  const impaleCueClient = fixture().w; impaleCueClient.clientSeatId = 'p1';
  applySnapshot(impaleCueClient, serializeSnapshot(w, 10));
  check('remote owning seat derives the same Impale body and screen from the ordinary status wire',
    JSON.stringify(collectStatusBodyParts(impaleCueClient.player)) === JSON.stringify(collectStatusBodyParts(impaleCueGuest.actor))
    && JSON.stringify(composeAfflictionEdge(collectActiveFx(impaleCueClient.player.statuses), {}, 'still', 0))
    === JSON.stringify(composeAfflictionEdge(collectActiveFx(impaleCueGuest.actor.statuses), {}, 'still', 0)));
  check('guest Impale does not prick the healthy host screen', !collectActiveFx(p.statuses).length);
  impaleCueGuest.actor.statuses = []; applySnapshot(impaleCueClient, serializeSnapshot(w, 11));
  check('remote Impale cure clears both cues', !collectStatusBodyParts(impaleCueClient.player).length && !collectActiveFx(impaleCueClient.player.statuses).length);
}
{
  // Impale cues follow any real source, independent of an evolving skill tree.
  const { w, p } = fixture();
  const impaleCueTarget = w.createMonster('zombie', 1, 'enemy');
  impaleCueTarget.pos = { x: p.pos.x + 30, y: p.pos.y }; impaleCueTarget.tier = p.tier; impaleCueTarget.skills = [];
  impaleCueTarget.sheet.setSource('impale-cue-rig', [mod('life', 'flat', 100000), mod('evasion', 'override', 0), mod('blockChance', 'override', 0)]);
  impaleCueTarget.fillResources(); w.actors.push(impaleCueTarget);
  p.sheet.setSource('impale-cue-accuracy', [mod('accuracy', 'flat', 100000), mod('critChance', 'override', 0)]);
  p.sheet.setSource('impale-cue-bank', [mod('impalePower', 'flat', 0.3)]);
  const impaleCueHit = makeSkillInstance({ ...SKILLS.backstab, id: 'probe_impale_cue_hit', name: 'Impale cue hit',
    tree: undefined, useTime: 0, cooldown: 0, manaCost: 0, tags: ['attack', 'melee', 'physical'],
    baseDamage: { physical: [10, 10] }, effects: [{ type: 'damage' }] });
  w.executeSkill(p, impaleCueHit, impaleCueTarget.pos);
  const impaleCueBank = impaleCueTarget.statuses.find(s => s.id === 'impaled');
  check('real Impale hit banks attributed damage and wears both cues', (impaleCueBank?.rupture ?? 0) > 0
    && impaleCueBank?.casterId === p.id && impaleCueBank.sourceName === 'Impale cue hit'
    && collectStatusBodyParts(impaleCueTarget).some(part => part.kind === 'lodgedSpikes')
    && collectActiveFx(impaleCueTarget.statuses).some(f => f.def.motif === 'impale'));
  p.sheet.removeSource('impale-cue-bank'); w.executeSkill(p, impaleCueHit, impaleCueTarget.pos);
  check('real qualifying hit discharges Impale and removes both cues', !impaleCueTarget.statuses.some(s => s.id === 'impaled')
    && !collectStatusBodyParts(impaleCueTarget).length && !collectActiveFx(impaleCueTarget.statuses).length);
}
{
  const {p,w}=fixture(), remote=fixture().w;
  const flames=()=>collectStatusBodyParts(p).find(part=>part.kind==='wornFlames')!;
  p.applyStatus('burn',2.5,1,'small ember');
  const mild=flames(), wound=p.statuses[0];
  registerStatusVisualSignal('probe:double-dps', status => 2 * status.dps);
  check('a custom signal can drive a profile from a calculated value',
    statusVisualStep(wound,{source:'probe:double-dps',input:[0,10]})===16);
  check('a 10% burn wears two tongues', mild.params?.n===2);
  p.life=25;wound.remaining=1;
  p.applyStatus('burn',1,2,'weaker reapply');
  check('damage, elapsed time and a rejected ignite preserve the original comparison', flames()===mild);
  p.applyStatus('burn',7,1,'stronger ignite');
  check('accepted replacement compares its four-second budget to the 25 life at impact',
    flames().params?.n===6 && wound.visualBasis?.life===25);
  p.life=100;
  check('healing does not dilute the burn on the body', flames().params?.n===6);
  wound.dps*=.25;
  check('mechanically draining the wound dims its existing flames', Number(flames().params?.n)<6);
  const packet=JSON.parse(JSON.stringify(serializeSnapshot(w,1)));
  applySnapshot(remote,packet);
  assert.deepEqual(collectStatusBodyParts(remote.player),collectStatusBodyParts(p));
  check('a peer paints the same drained burn without receiving damage authority', remote.player.statuses[0].dps===0);
  wound.visual='white_heat';
  check('the same response preserves the graft’s white flames', collectStatusBodyParts(p)[0].color==='#fff8ed');
  p.endStatus('burn');
  p.applyStatus('burn',24.99,1,'below full'); const below=flames().params?.n;
  p.applyStatus('burn',25,1,'full budget');
  check('the sixth flame appears exactly at a full starting-life budget', below===5 && flames().params?.n===6);
  p.endStatus('burn');
  p.applyStatus('shock',0,1,'weak shock',{power:.25});
  const weak=collectStatusBodyParts(p)[0].alpha!, edge=collectActiveFx(p.statuses)[0].k;
  p.applyStatus('shock',0,1,'strong shock',{power:2});
  check('stronger shock increases the opacity of both actor sparks and HUD', collectStatusBodyParts(p)[0].alpha!>weak && collectActiveFx(p.statuses)[0].k>edge);
  applySnapshot(remote, JSON.parse(JSON.stringify(serializeSnapshot(w,2))));
  assert.deepEqual(collectStatusBodyParts(remote.player),collectStatusBodyParts(p));
  check('old snapshots without a strength field still show the authored effect', (() => {
    const snap=serializeSnapshot(w,3);
    for(const a of snap.actors)for(const s of a.st??[])delete s.visualStep;
    applySnapshot(remote,snap);
    return collectStatusBodyParts(remote.player).some(part=>part.kind==='currentArcs');
  })());
}
{
  const {p,w}=fixture(), remote=fixture().w, skill=makeSkillInstance(SKILLS.determination);
  const ally=w.createMonster('skeleton_warrior',1,'player',p);
  ally.brain=undefined;ally.pos={x:p.pos.x+180,y:p.pos.y};ally.tier=p.tier;w.actors.push(ally);
  p.sheet.setSource('aura-test-mana',[mod('mana','override',1000)]);p.fillResources();
  const armor=ally.sheet.get('armor'),art=fieldProfile('determination')!;
  for(const scale of [1,2]){
    p.sheet.setSource('aura-test-radius',[mod('aoeRadius','override',scale)]);
    w.executeSkill(p,skill,p.pos);w.update(.05);
    const aura=p.activeAuras.get(skill.def.id)!;
    check('Iron Resolve at '+scale+'× paints its actual reach and mark density',
      aura.radius===125*scale && fieldMarkCount(art,aura.radius)===(scale===1?6:10));
    check('the ally at 180 units receives armor only inside the wider field',(ally.sheet.get('armor')>armor)===(scale===2));
    applySnapshot(remote,JSON.parse(JSON.stringify(serializeSnapshot(w,scale))));
    check('peer field preserves the resolved radius',[...remote.player.activeAuras.values()][0].radius===aura.radius);
    w.deactivateAura(p,skill.def.id);
  }
}
{
  const ids=Object.keys(RIM_MATERIALS);
  const owner={},rim=new AfflictionRim();
  for (const id of ids) {
    const active=collectActiveFx([status(id)]);
    const mild=composeAfflictionEdge(active,{},'gentle',1)!;
    const severe=composeAfflictionEdge(active,{[id]:1},'gentle',2)!;
    const layer=mild.layers[0], hot=severe.layers[0];
    check(id+' routes and responds to its own harm',
      layer.family===id && !!layer.profile.material && hot.alpha>layer.alpha &&
      hot.reach>layer.reach && hot.reach<=C.sideBand);
    rim.sample(owner,0,undefined,'off');
    const start=rim.sample(owner,1,mild,'gentle')!.layers[0].alpha;
    const hold=rim.sample(owner,1.28,mild,'gentle')!.layers[0].alpha;
    const refresh=rim.sample(owner,1.29,mild,'gentle')!.layers[0].alpha;
    const fade=rim.sample(owner,1.39,undefined,'gentle')!.layers[0].alpha;
    check(id+' eases in, sustains on refresh and withdraws on cleanse',start>0&&start<hold&&hold===refresh&&fade>0&&fade<hold
      && !rim.sample(owner,1.64,undefined,'gentle'));
  }
  const live=collectActiveFx(ids.map(key=>status(key)));
  const mixed=composeAfflictionEdge(live,Object.fromEntries(ids.map(k=>[k,1])),'gentle',2)!;
  const permuted=composeAfflictionEdge([...live].reverse(),Object.fromEntries(ids.map(k=>[k,1])),'gentle',2);
  check('all material identities survive overlap in either order',mixed.layers.length===ids.length &&
    new Set(mixed.layers.map(l=>l.profile.material?.form)).size===ids.length&&JSON.stringify(mixed)===JSON.stringify(permuted));
  const budget=(e:typeof mixed)=>rimCost(e.layers)<=C.opacityBudget+1e-6;
  rim.sample(owner,2,mixed,'gentle');
  check('overlap stays inside opacity budget',budget(rim.sample(owner,2.4,mixed,'gentle')!));
  const shock=composeAfflictionEdge([status('shock')].flatMap(s=>collectActiveFx([s])),{shock:1},'gentle',2)!;
  check('outgoing paint also respects budget',budget(rim.sample(owner,2.44,shock,'gentle')!));
  check('no ghost on seat change',!rim.sample({},2.5,undefined,'gentle'));
  rim.sample(owner,3,mixed,'gentle');
  check('no ghost on rewind',!rim.sample(owner,2.9,undefined,'gentle'));
  rim.sample(owner,3,mixed,'gentle');
  check('Off clears tracks immediately',!rim.sample(owner,3.02,mixed,'off')&&!rim.active);
  check('Still suppresses motion and transitions',rim.sample(owner,4,composeAfflictionEdge(live,{},'still',6),'still')?.seconds===0&&!rim.active);
  const sand=collectActiveFx([status('time_rot',3,3,2),status('time_rot',2,1,4)]);
  check('independent stack lanes feed one hourglass',sand.length===1 && sand[0].stackFraction===.5);
  check('the braid follows buildup',collectActiveFx([status('unravelling',2,3,4)])[0].stackFraction===.8);
}
{
  const {w,p}=fixture(),remote=fixture().w;
  const tags=['silence','disarm','rooted'];
  for(const id of tags)p.applyStatus(id,0,1,'controls');
  const bindings=slotBindings(p.statuses,'gentle',false)!;
  check('three live bindings with no overlay in Off',bindings.length===3&&!slotBindings(p.statuses,'off',false));
  for(const [id,shape] of [['fireball','stitch'],['cleave','sword'],['dash','roots'],['war_cry',undefined]] as const){
    const inst=makeSkillInstance(SKILLS[id],1);
    const hits=restrictionsFor(bindings,inst);
    check(id+' respects resolved tags',p.tagsForbidden(inst)===!!hits.length&&
      (shape?hits.some(l=>l.form===shape):!hits.length));
  }
  const display=new SlotBindingDisplay();
  const first=display.sample(p,0,'gentle',false)![0].weight;
  const hold=display.sample(p,.2,'gentle',false)![0].weight;
  p.applyStatus('silence',0,2,'refresh');
  const refresh=display.sample(p,.22,'gentle',false)![0].weight;
  check('reapplication cannot restart the lock',first<hold&&hold===refresh);
  check('peer starts its own entry',display.sample({statuses:p.statuses},.22,'gentle',false)![0].weight===first);
  check('parallel lanes share one lock',slotBindings([...p.statuses,...p.statuses],'gentle',false)?.length===3);
  check('Off forgets the lock',!display.sample(p,.24,'off',false)&&display.sample(p,.26,'gentle',false)![0].weight===first);
  const edge=(actor:typeof p,id:string)=>collectActiveFx(actor.statuses).find(f=>f.id===id);
  p.struggleAgainstPin(-1);p.struggleAgainstPin(-1);
  check('same direction cannot shed a second root',edge(p,'rooted')?.detail?.escape===.25);
  p.struggleAgainstPin(1);
  applySnapshot(remote,JSON.parse(JSON.stringify(serializeSnapshot(w,1))));
  check('peer sees two roots left',edge(remote.player,'rooted')?.detail?.escape===.5);
  p.struggleAgainstPin(-1);p.struggleAgainstPin(1);
  check('final press clears movement binding immediately',!edge(p,'rooted')&&
    !restrictionsFor(slotBindings(p.statuses,'still',false)!,makeSkillInstance(SKILLS.dash,1)).some(l=>l.form==='roots'));
}
{
  const {w,p}=fixture(),remote=fixture().w;
  for(const id of ['crit_vulnerability','armor_shred','frailty','living_bomb','doombrand','powder_charge']){
    p.applyStatus(id,0,1,'unarmed');
  }
  check('decorative release metadata never starts a countdown',collectActiveFx(p.statuses).every(f=>f.detail?.fuse===undefined));
  p.statuses=[];
  p.applyStatus('powder_charge',0,1,'armed',{rupture:14,ruptureType:'fire'});
  p.statuses[0].remaining*=.4;
  p.applyStatus('powder_charge',0,1,'armed',{rupture:9,ruptureType:'fire'});
  const fuse=(actor:typeof p)=>collectActiveFx(actor.statuses)[0].detail?.fuse??-1;
  check('deposit does not rewind the cord',p.statuses[0].rupture===23&&near(fuse(p),.4));
  applySnapshot(remote,JSON.parse(JSON.stringify(serializeSnapshot(w,1))));
  check('peer shares timing without a damage payload',near(fuse(remote.player),.4)&&!remote.player.statuses[0].rupture);
  const merged=[{...p.statuses[0],remaining:1.9},p.statuses[0],status('powder_charge',0,.05)];
  check('soonest armed timer wins in either order',[merged,merged.slice().reverse()].every(lanes=>
    near(collectActiveFx(lanes)[0].detail?.fuse??-1,.4)));
  check('unknown clocks never light the cord',!collectActiveFx([{...p.statuses[0],remainingKnown:false}])[0].detail?.fuse);
}
for(const id of ['sunscorched','beheld']){
  const {w,p}=fixture(),cap=STATUS_DEFS[id].maxStacks!;
  const remote=fixture().w;
  for(let i=0;i<cap;i++)p.applyStatus(id,0,1,'extra',{stacksBonus:2});
  applySnapshot(remote,JSON.parse(JSON.stringify(serializeSnapshot(w,1))));
  check(id+' respects extra steps on both screens',[p,remote.player].every(actor=>
    collectActiveFx(actor.statuses)[0].stackFraction===cap/(cap+2)));
  p.statuses=[];
  for(let i=1;i<cap;i++){
    p.applyStatus(id,0,1,'rising');
    check(id+' progress '+i,collectActiveFx(p.statuses)[0].stackFraction===i/cap);
  }
  p.applyStatus(id,0,1,'final');
  check(id+' yields to successor at cap',!collectActiveFx(p.statuses).some(f=>f.id===id)&&
    p.statuses.some(s=>s.id===STATUS_DEFS[id].buildup!.into));
}
{
  const {p,w}=fixture(), remote=fixture().w;
  const signature=(who:typeof p)=>collectActiveFx(who.statuses)
    .map(f=>[f.id,afflictionMotif(f.def.motif??'').material?.form,f.stackFraction]);
  const footing=['wading','swimming','soulchill'];
  for(const id of footing)p.applyStatus(id,0,1,'river');
  const expected=signature(p);
  check('explicitly timed statuses remain independent of terrain arbitration',
    expected.length===3&&new Set(expected.map(r=>r[1])).size===3);
  applySnapshot(remote,JSON.parse(JSON.stringify(serializeSnapshot(w,1))));
  check('the remote river crossing has the same cues',JSON.stringify(signature(remote.player))===JSON.stringify(expected));
  const rim=new AfflictionRim();
  const sample=(t:number)=>rim.sample(p,t,composeAfflictionEdge(collectActiveFx(p.statuses),{},'gentle',t),'gentle');
  sample(0);
  const full=sample(.25)!;
  for(let frame=1;frame<=30;frame++){
    p.applyStatus('swimming',0,1,'river');
    const refreshed=sample(.25+frame/60)!;
    assert.deepEqual(refreshed.layers.map(l=>[l.key,l.alpha,l.reach]),full.layers.map(l=>[l.key,l.alpha,l.reach]));
  }
  check('standing in a region does not restart growth',rim.active);
  p.endStatus('wading');
  const leaving=sample(.85)!;
  check('shallow wake retires without hiding the deep breaker',
    leaving.layers.find(l=>l.family==='wading')!.reveal!<1 &&
    leaving.layers.find(l=>l.family==='swimming')!.reveal===1);
  check('only current footing remains after the fade',sample(1.1)!.layers.length===2&&
    !signature(p).some(row=>row[0]==='wading'));
}
// Polarity strengthens the magnetic force, without imposing a speed penalty.
for(const id of ['boreal_pole','austral_pole']){
  const {p}=fixture(),cap=STATUS_DEFS[id].maxStacks!,speed=p.sheet.get('moveSpeed');
  for(let i=1;i<=cap;i++){
    p.applyStatus(id,0,1,'pressure');
    const fx=collectActiveFx(p.statuses).find(f=>f.id===id);
    check(id+' shows charge without slowing at '+i,fx?.stackFraction===i/cap&&near(p.sheet.get('moveSpeed'),speed));
  }
  p.endStatus(id);
  check(id+' clears on discharge',!collectActiveFx(p.statuses).some(f=>f.id===id));
}
for(const id of ['brittle','hoof_trampled']){
  const {p}=fixture(),cap=STATUS_DEFS[id].maxStacks!,speed=p.sheet.get('moveSpeed');
  for(let i=1;i<=cap;i++){
    p.applyStatus(id,0,1,'pressure');
    const fx=collectActiveFx(p.statuses).find(f=>f.id===id);
    check(id+' changes with the real penalty at '+i,fx?.stackFraction===i/cap&&p.sheet.get('moveSpeed')<speed);
  }
  p.endStatus(id);
  check(id+' restores pace and clears immediately',near(p.sheet.get('moveSpeed'),speed)&&!collectActiveFx(p.statuses).length);
}
// Exercise contact with the player's actual sheet and network view. Only
// terrain owns the release envelope. Ordinary casts have their own clocks.
for(const [id,span] of Object.entries({wading:.20,swimming:.24,bogged:.40,sodden:.44,seabed:.16})){
  const {p,w}=fixture(),remote=fixture().w,ground=new FootingContacts();
  const speed=()=>p.sheet.get('moveSpeed'), base=speed();
  const stand=()=>{ground.touch(p,id,'ground');ground.resolve(1/60)};
  stand();
  const drag=base-speed();
  const first=p.statuses[0];
  for(let frame=0;frame<65;frame++){p.updateTimers(1/60);stand()}
  check(id+' stays at full strength during continuous contact',
    drag>0&&p.statuses.length===1&&p.statuses[0]===first&&near(speed(),base-drag));
  ground.resolve(span/2);
  check(id+' loses three quarters of its drag by halfway',near(speed(),base-drag/4));
  applySnapshot(remote,JSON.parse(JSON.stringify(serializeSnapshot(w,1))));
  check(id+' paint follows recovery on both screens',[p,remote.player].every(a=>{
    const f=collectActiveFx(a.statuses)[0];
    return f?.detail?.contact===true&&near(f.k,.5);
  }));
  stand();
  check(id+' immediately regains full drag on re-entry',near(speed(),base-drag)&&p.statuses[0].footing===1);
  for(let j=0;j<10;j++){p.updateTimers(span/10);ground.resolve(span/10)}
  check(id+' fully releases without leaving a modifier',!p.statuses.length&&near(speed(),base));
}
{
  const {p}=fixture(),ground=new FootingContacts(),base=p.sheet.get('moveSpeed');
  for(const order of [['swimming','wading'],['wading','swimming'],['wading']]){
    for(const id of order)ground.touch(p,id,'river');
    ground.resolve(.016);
    check('depth resolves once in '+order.join(' then '),p.statuses.length===1&&
      near(p.sheet.get('moveSpeed'),base*(order.length===2?.40:.70)));
  }
  p.endStatus('wading');ground.resolve(.016);
  check('a dispel cannot resurrect old drag',!p.statuses.length&&near(p.sheet.get('moveSpeed'),base));
  p.sheet.setSource('recovery',[mod('afflictionExpiry','override',2)]);
  ground.touch(p,'bogged','mud');ground.resolve(.016);
  ground.resolve(.1);
  check('faster affliction recovery halves the bog taper',near(p.sheet.get('moveSpeed'),base*(1-.45*.25)));
}
{
  const {p}=fixture(),ground=new FootingContacts(),rim=new AfflictionRim();
  const speed=p.sheet.get('moveSpeed'),attack=p.sheet.get('attackSpeed');
  const grab=()=>{ground.touch(p,'ensnared','tentacles');ground.resolve(.016)};
  const frame=(t:number)=>rim.sample(p,t,composeAfflictionEdge(collectActiveFx(p.statuses),{},'gentle',t),'gentle');
  grab();frame(0);frame(.25);
  check('grasp slows actions and movement on contact',near(p.sheet.get('attackSpeed'),attack*.8)&&near(p.sheet.get('moveSpeed'),speed*.3));
  ground.resolve(.016);
  check('grasp releases both penalties on exit',!p.statuses.length&&near(p.sheet.get('moveSpeed'),speed)&&near(p.sheet.get('attackSpeed'),attack));
  check('only the paint trails the grasp for 60 ms',!!frame(.27)&&!frame(.311));
  grab();p.applyStatus('ensnared',0,2,'Art',{casterId:91});grab();ground.resolve(.016);
  check('a cast over a field keeps its own time and owner',p.statuses.length===1&&
    p.statuses[0].casterId===91&&near(p.statuses[0].remaining,1.4)&&p.statuses[0].footing===undefined);
  p.updateTimers(1.41);grab();
  check('a field can resume after the cast expires',p.statuses[0]?.footing===1);
  p.sheet.setSource('immune',[mod('debuffImmunity','override',1)]);
  grab();grab();
  check('immunity gained during contact blocks refresh',!p.statuses.length&&near(p.sheet.get('moveSpeed'),speed));
  p.sheet.removeSource('immune');grab();
  check('contact resumes once immunity ends',p.statuses[0]?.footing===1);
}
for(const id of ["rattled_bones","vulnerable","harried","austral_pole","penumbra_marked","spore_pollinated","aegis_sheared"]){
  const {w,p}=fixture(),remote=fixture().w,cap=STATUS_DEFS[id].maxStacks!;
  for(let i=1;i<=cap;i++){
    p.applyStatus(id,0,1,'stack',{casterId:41});
    const fx=collectActiveFx(p.statuses);
    assert.equal(fx.length,1);
    assert.equal(fx[0].stackFraction,i/cap);
  }
  applySnapshot(remote,JSON.parse(JSON.stringify(serializeSnapshot(w,2))));
  const f=collectActiveFx(remote.player.statuses);
  check(id+' progresses through every step and reaches cap on the client',
    f.length===1&&f[0].stackFraction===1&&f[0].def.motif===id);
}
{
  const ids=Object.keys(RIM_MATERIALS);
  const owner={},rim=new AfflictionRim(),ink=new LocalStatusInk();
  const seated=(keys:string[],t:number,stacks=1)=>{
    const fx=collectActiveFx(keys.map(k=>status(k,0,6,stacks)));
    ink.update(owner,t,fx,'gentle');
    return rim.sample(owner,t,composeAfflictionEdge(fx,{},'gentle',t),'gentle')!;
  };
  const bounds=(edge:ReturnType<typeof seated>)=>{
    assert(rimCost(edge.layers)<=C.opacityBudget+1e-7);
    for(const side of [-1,1]){
      const slots=edge.layers.flatMap(l=>l.seats??[]).filter(s=>s.side===side).sort((a,b)=>a.y-b.y);
      let end=C.layout.top;
      for(const s of slots){
        assert(s.height>0&&s.y-s.height/2>=end-1e-7,'slot collision');
        end=s.y+s.height/2;
      }
      assert(end<=C.layout.bottom+1e-7,'outside band');
    }
  };
  const order=["rattled_bones","vulnerable","harried","austral_pole","penumbra_marked","spore_pollinated","aegis_sheared","armor_shred","frailty","brittle","hoof_trampled","crit_vulnerability","sundered","winded","blightmired","soulchill","caulmired","sporemired","infected_mutant","lamprey_flop"];
  let edge=seated(order.slice(0,2),0);
  for(let frame=1;frame<=110;frame++){
    const n=Math.min(20,2+Math.floor(frame/4));
    const keys=order.slice(0,n);
    if(frame%2)keys.reverse();
    edge=seated(keys,frame/60);
    bounds(edge);
    assert(edge.layers.length===n&&edge.layers.every(f=>f.seats?.length),'no missing material');
  }
  const signature=(e:typeof edge)=>e.layers.map(f=>[f.key,f.seats?.map(s=>[s.side,s.index,s.y,s.height])]);
  check('twenty at once keeps a full-strength, separate spot per effect',
    edge.layers.every(f=>f.seats?.length===1&&f.alpha>.4)&&
    edge.layers.filter(f=>f.seats![0].side<0).length===10&&ink.opacity===0);
  check('stack-only changes keep placement',JSON.stringify(signature(edge))===JSON.stringify(signature(seated([...order].reverse(),2,2))));
  const survivors=order.slice(0,2);
  const tiny=edge.layers.find(f=>f.key===survivors[0])!.seats![0].height;
  for(let frame=1;frame<=36;frame++){edge=seated(survivors,2+frame/60);bounds(edge)}
  check('mass cleanse restores the original pair and local detail',
    edge.layers.length===2&&edge.layers.every(f=>f.seats?.length===4&&f.seats.every(s=>s.height>tiny&&s.opacity===1))&&ink.opacity===1);
  check('the layout clears with its owner',!rim.sample({},3,undefined,'gentle'));
  const all=collectActiveFx(ids.map(k=>status(k)));
  const mixed=composeAfflictionEdge(all,{},'still',0)!;
  const layout=new RimLayout();
  layout.arrange(mixed.layers,1);bounds(mixed);
  check('whole catalogue keeps a distinct interval per material',mixed.layers.length===ids.length&&
    mixed.layers.every(f=>f.seats?.length===1&&f.seats[0].height>0));
  ink.update(owner,4,all,'still');
  check('Still reflows without waiting for a clock',ink.opacity===0);
  ink.update(owner,4,all,'off');
  check('turning off the rim leaves the body read available',ink.opacity===1);
  const {p}=fixture();
  p.applyStatus('harried',0,1,'swarm');p.applyStatus('vulnerable',0,1,'curse');
  const thinned=collectStatusBodyCues(p,false,[],0).flatMap(c=>c.parts??[]);
  check('native swarm stays visible while a local duplicate mark recedes',
    thinned.some(k=>k.kind==='carrionFlies')&&thinned.some(k=>k.kind==='statusInk'&&k.alpha===0));
  check('other actors retain unmodified artwork',
    collectStatusBodyParts(p).some(k=>k.kind==='statusInk'&&k.alpha!==0));
}
{
  const reads:Record<string,[string,number][]> = {
    temporal_drag:[['clock',-1]],indecision:[['attackSpeed',-1],['castSpeed',-1]],
    slippery:[['traction',-1]],reeling:[['insightRegenPct',-1]],voided:[['esRechargeRate',-1],['esRechargeDelay',1]],
    sear:[['healTaken',-1]],fogveiled:[['detectability',-1]],canopied:[['detectability',-1]],
    waxlight:[['detectability',1]],bewilder:[['aiAimJitter',1],['aiAimLead',-1]],
    smothered:[['accuracy',-1],['detectionRange',-1]],gloomveiled:[['detectionRange',-1],['detectability',-1]],
  };
  for(const [id,stats] of Object.entries(reads)){
    const {p,w}=fixture();
    // An untrained actor already has zero predictive lead.
    if(id==='bewilder')p.sheet.setSource('trained-aim',[mod('aiAimLead','flat',.8)]);
    const values=()=>stats.map(([k])=>k==='clock'?w.timeflow.actorScale(p):p.sheet.get(k));
    const base=values();
    p.applyStatus(id,0,1,'cue check');
    const active=values();
    check(id+' matches its gameplay modifiers',stats.every(([,sign],i)=>(active[i]-base[i])*sign>0)
      &&collectActiveFx(p.statuses)[0]?.def.motif===id);
    p.endStatus(id);
    assert.deepEqual(values(),base);
  }
}
// A buildup changes shape only after the final application consumes it.
for (const id of ['beheld','queasy','disoriented']){
  const {p}=fixture(), def=STATUS_DEFS[id];
  const to=def.buildup!.into, cap=def.maxStacks!;
  for(let i=1;i<cap;i++){
    p.applyStatus(id,0,1,'probe');
    const [fx]=collectActiveFx(p.statuses,p);
    check(id+' step '+i,fx.def.motif===id&&fx.stackFraction===i/cap);
  }
  p.applyStatus(id,0,1,'probe');
  const effects=collectActiveFx(p.statuses,p);
  check(id+' hands off to '+to,effects.length===1&&effects[0].id===to&&
    (to==='widdershins'?effects[0].def.kind==='spin':effects[0].def.motif===to));
}
for(const id of ['queasy','beheld']){
  const {p}=fixture(), rim=new AfflictionRim(), target=STATUS_DEFS[id].buildup!.into;
  const frame=(t:number,ids:string[])=>rim.sample(p,t,composeAfflictionEdge(
    collectActiveFx(ids.map(id=>status(id,0))),{},'gentle',t),'gentle')!.layers;
  frame(0,[id]);
  const [prev]=frame(.25,[id]);
  const next=frame(.30,[target]);
  check(id+' crossfades in place at conversion',next.length===1&&next[0].previous?.layer.family===id);
  assert.deepEqual(next[0].seats,prev.seats);
  check(target+' settles without a ghost',!frame(.55,[target])[0].previous);
  check(id+' can coexist with an independent '+target,frame(.7,[target,id]).length===2);
}
// Conditional and timed markers read the same facts on host and replica.
{
  const {w,p}=fixture(), client=fixture().w;
  const open=(a:typeof p)=>collectActiveFx(a.statuses,a).find(f=>f.id==='exposed')?.detail?.windowOpen;
  p.applyStatus('exposed',0,1,'probe');
  let frame=1;
  for(const life of [100,96,91,78,77]){
    p.life=life;
    const amplified=life>=78&&life<=96;
    applySnapshot(client,JSON.parse(JSON.stringify(serializeSnapshot(w,frame++))));
    check('Exposed reads the damage interval on both sides at '+life,
      (weakPointBonus(p)>0)===amplified&&open(p)===Number(amplified)&&open(client.player)===open(p));
  }
}
{
  const {w,p}=fixture(), client=fixture().w;
  p.applyStatus('blooming',0,2,'probe');
  const flower=(a:typeof p)=>collectStatusBodyParts(a).find(part=>part.kind==='graveBud');
  const clock=(a:typeof p)=>collectActiveFx(a.statuses,a)[0]?.detail?.remaining;
  for(const fraction of [1,.5,.125]){
    p.statuses[0].remaining=2*fraction;
    applySnapshot(client,JSON.parse(JSON.stringify(serializeSnapshot(w,10-fraction*8))));
    check('Gravebloom petals follow the fuse at '+fraction,[p,client.player].every(a=>
      clock(a)===fraction&&flower(a)?.params?.fill===fraction));
  }
  p.statuses[0].remainingKnown=false;
  check('a missing bloom clock never invents a countdown',clock(p)===undefined&&!flower(p));
}
{
  const {p}=fixture();
  p.applyStatus('taunted',0,1,'first',{casterId:52});
  p.applyStatus('taunted',0,1,'second',{casterId:53});
  check('one horn when the challenger changes',p.statuses[0].casterId===53&&collectActiveFx(p.statuses,p).length===1);
  p.applyStatus('soaked',0,1,'water');
  check('Soaked brings wet interactions to dry ground',p.isWet()&&collectActiveFx(p.statuses,p).some(f=>f.id==='soaked'));
  p.endStatus('soaked');
  check('removing Soaked dries the wearer',!p.isWet());
}
{
  const marks:Record<string,[string,number][]>={
    mistfed:[['damage',1],['lifeRegen',1]],weaken:[['damage',-1]],jinxed:[['unluckyChance',1]],
    agony:[['armor',-1],['evasion',-1]],despair:[['coldRes',-1],['fireRes',-1],['lightningRes',-1],['chaosRes',-1]],
    prey_marked:[['damageTaken',1]],
  };
  for(const [id,stats] of Object.entries(marks)){
    const p=makeSimWorld('guardian',0xaff1).player;
    p.sheet.setSource('mark-test',['damage','armor','evasion'].map(s=>mod(s,'flat',100)));
    const values=()=>stats.map(([k])=>p.sheet.get(k));
    const base=values();
    p.applyStatus(id,0,1,'cue check');
    const active=values();
    check(id+' reflects the bearer modifiers',stats.every(([,sign],i)=>(active[i]-base[i])*sign>0)
      &&collectActiveFx(p.statuses,p).some(f=>f.def.motif===id));
    p.endStatus(id);
    assert.deepEqual(values(),base);
  }
}
// Shared ambience, distinct sources. Test the same composition the game draws.
{
  const ids=Object.keys(FAMILY_RIMS);
  const render=(list:ActiveStatus[],pressure:Record<string,number>={},mode:'gentle'|'still'|'off'='gentle')=>
    composeAfflictionPaint(collectActiveFx(list),pressure,mode,2);
  const actor={},rim=new AfflictionRim();
  const all=ids.map(id=>status(id,0));
  const combined=render(all)!;
  const forms=combined.layers.flatMap(l=>l.profile.material?[l.profile.material.form]:[]);
  check('every shared source retains its own shape',forms.length===ids.length&&new Set(forms).size===ids.length);
  check('one bed of embers and one steel border survive the overlap',
    ['fire','impale'].every(key=>combined.layers.filter(l=>l.family===key).length===1));
  check('families fit the screen budget together',rimCost(combined.layers)<=C.opacityBudget+1e-6);
  assert.deepEqual(combined,render([...all].reverse()));
  check('family Off hides the full group',!render(all,{},'off'));
  check('family Still holds every source at the same clock',render(all,{},'still')?.seconds===0);
  for(const id of ids){
    const def=FAMILY_RIMS[id as keyof typeof FAMILY_RIMS];
    const cue=render([status(id,0)])!;
    const paint=cue.layers.find(l=>l.key==='detail:'+id)!;
    check(id+' retains its own shape and colour',paint.profile.material?.form===def.form&&paint.color===def.color);
    rim.sample(actor,0,undefined,'off');
    const first=rim.sample(actor,1,cue,'gentle')!.layers;
    const steady=rim.sample(actor,1.28,cue,'gentle')!.layers;
    const outgoing=rim.sample(actor,1.38,undefined,'gentle')!.layers;
    check(id+' enters and withdraws with its family',steady.every(s=>s.alpha>first.find(a=>a.key===s.key)!.alpha&&
      s.alpha>outgoing.find(a=>a.key===s.key)!.alpha)&&!rim.sample(actor,1.7,undefined,'gentle'));
  }
  const fire=[status('scorch'),status('burn')];
  const low=render(fire,{scorch:.22,burn:0})!, high=render(fire,{scorch:.22,burn:1})!;
  const strength=(edge:typeof high,key:string)=>edge.layers.find(l=>l.key===key)!.severity;
  check('a stronger ignite leaves the scorch seam alone',strength(low,'detail:scorch')===strength(high,'detail:scorch')&&
    strength(low,'detail:burn')<strength(high,'detail:burn')&&strength(low,'fire')<strength(high,'fire'));
  const {w,p}=fixture(),remote=fixture().w;
  p.applyStatus('scalded',4,1,'terrain');
  const wave=(hero:typeof p)=>render(hero.statuses)!.layers.find(l=>l.key==='detail:scalded')!.detail?.bank;
  check('terrain steam has no stored heat',wave(p)===undefined);
  p.endStatus('scalded');
  p.applyStatus('scalded',4,1,'hit',{casterId:89});
  const start=wave(p)!;
  p.applyStatus('soaked',0,1,'water');
  p.applyStatus('scalded',4,1,'hit',{casterId:89});
  applySnapshot(remote,JSON.parse(JSON.stringify(serializeSnapshot(w,1))));
  check('a wet hit grows the stored scald on both screens',near(wave(p)!,10/24)&&wave(p)!>start&&wave(remote.player)===Math.round(wave(p)!*100)/100);
  const wrong=composeAfflictionPaint([{id:'burn',color:'#dedede',k:1,def:{kind:'vignette',motif:'mire'}}],{},'still',0)!;
  check('overriding a family takes precedence over native art',wrong.layers.length===1&&wrong.layers[0].family==='mire');
}
// A change of state and two concurrent grants are different cases.
for(const id of ['chill','faintness','petrifying','harrowing','disoriented']){
  const {w,p}=fixture(),remote=fixture().w,rim=new AfflictionRim();
  const next=STATUS_DEFS[id].buildup!.into;
  const paint=(list:ActiveStatus[],t:number)=>composeAfflictionPaint(collectActiveFx(list),{},'gentle',t);
  const live=(t:number)=>rim.sample(p,t,paint(p.statuses,t),'gentle')!.layers;
  for(let n=1;n<STATUS_DEFS[id].maxStacks!;n++)p.applyStatus(id,0,1,'probe');
  live(1);
  const from=live(1.3)[0];
  p.applyStatus(id,0,1,'probe');
  const after=live(1.34);
  check(id+' transfers the existing seat to '+next,after.length===1&&after[0].sources[0]===next&&
    after[0].previous?.layer.key===from.key&&after[0].previous.weight>0&&after[0].previous.weight<1);
  assert.deepEqual(from.seats,after[0].seats);
  applySnapshot(remote,JSON.parse(JSON.stringify(serializeSnapshot(w,1))));
  check(next+' is the only settled material on both screens',!live(1.65)[0].previous&&
    paint(remote.player.statuses,1.65)?.layers[0].key===after[0].key);
  check(id+' and an independent '+next+' do not merge',paint([status(id),status(next)],2)!.layers.length===2);
}
{
  const rim=new ControlRim(),hero={};
  const read=(t:number,ids:string[],quiet=false)=>rim.sample(hero,t,collectActiveFx(ids.map(id=>status(id,0))),quiet,false);
  const list=['blind','petrified','harrowing'];
  const start=read(1,list)!,middle=read(1.08,list)!,full=read(1.25,list)!;
  check('both washes ramp in from clear',!start.pall&&!start.darken&&middle.pall>0&&middle.pall<full.pall&&middle.darken>0&&middle.darken<full.darken);
  assert.deepEqual(full,read(1.28,list));
  const rest=['harrowing'];
  read(1.3,rest);
  const fading=read(1.39,rest)!,low=read(1.55,rest)!;
  check('blind clears independently while pall falls to the remaining grant',fading.darken>0&&fading.darken<full.darken&&
    !low.darken&&low.pall>0&&low.pall<fading.pall&&fading.pall<full.pall);
  assert.deepEqual(read(1.6,list,true),full);
  check('quiet release leaves no afterimage',!read(1.61,[],true));
  read(2,list);read(2.3,list);
  check('changing actors drops both washes',!rim.sample({},2.35,[],false,false));
  const art=new AfflictionRim();
  const view=art.sample(hero,1,composeAfflictionPaint(collectActiveFx([status('blind')]),{},'still',1),'still')!;
  const y=view.layers[0].seats!.find(s=>s.side===-1)!.y*540;
  check('reversing arrows yield only to occupied side intervals',eddyVisibility(21,y,960,540,view)===0&&
    eddyVisibility(21,12,960,540,view)===1&&eddyVisibility(480,y,960,540,view)===1&&eddyVisibility(21,y,960,540)===1);
}
console.log(`PASS ${count} affliction cue checks`);
