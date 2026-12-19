// ---------------------------------------------------------------------------
// ONE-OFF PROBE — THE INFO STREAM (world/bulletins.ts): the player-curated
// information fabric. Pins:
//   A. the REGISTRIES (notice channels + float kinds — debut rosters, default
//      laws, prefs override, unknown-id tolerance),
//   B. the PURE LIST LAWS (pushNotice cap + channel default, pruneNotices
//      aging, notePickup coalesce/clock-refresh/per-seat cap/seat isolation),
//   C. the LIVE ENGINE (bulletins land in the notice feed and NEVER in the
//      overhead float lane; ground drops stamp bornAt with NO duplicate rising
//      'drop' proclamation; pickups incl. Memories coalesce cleanly in the
//      pickup feed; essence pays a counted feed row with no duplicate overhead
//      floater; a credited kill floats kind 'xp'; a real melee swing floats
//      kind 'dmg'; the co-op wire round-trips kinds, notices and feed rows),
//   D. the SETTINGS round-trip (defaults, rail clamps, sparse-record
//      sanitization, unknown-anchor fallback),
//   E. the WAR DESK (faction conquest news obeys the entry law — an
//      UNVISITED zone's fall makes no bulletin while the conquest state
//      still flips; a visited fall AND reclaim both ride channel 'war').
// Run: npx tsx balance/probe_infostream.ts
// ---------------------------------------------------------------------------

import { makeSimWorld } from '../src/sim/arena';
import {
  floatKinds, floatKindOn, noticeChannels, noticeChannelOn,
  notePickup, prunePickupFeed, pushNotice, pruneNotices,
  registerBulletinSource, NOTICE_CFG, PICKUP_FEED_CFG,
  type NoticeEntry, type PickupFeedEntry, type WorldBulletin,
} from '../src/world/bulletins';
import { makeSettings, serializeSettings, deserializeSettings, type SettingsSave } from '../src/meta/settings';
import { serializeSnapshot, applySnapshot } from '../src/net/snapshot';
import { SUPPORTS } from '../src/data/supports';
import { FACTIONS, MONSTERS } from '../src/data/monsters';
import { ESSENCES } from '../src/data/essences';
import type { Actor } from '../src/engine/actor';
import type { World } from '../src/engine/world';
import type { ZoneDef } from '../src/data/zones';

let failed = 0;
const check = (name: string, ok: boolean, detail = ''): void => {
  console.log(`${ok ? 'PASS' : 'FAIL'}  ${name}${detail ? ' — ' + detail : ''}`);
  if (!ok) failed++;
};

// ------------------------------------------------ A. the registries
{
  const chIds = noticeChannels().map(c => c.id);
  check('A1: the debut notice channels stand (world/events/war/civic)',
    ['world', 'events', 'war', 'civic'].every(id => chIds.includes(id)), chIds.join(', '));
  const fkIds = floatKinds().map(k => k.id);
  check('A2: the debut float kinds stand (dmg/combat/gains/xp/pickup — drop retired to ground labels)',
    ['dmg', 'combat', 'gains', 'xp', 'pickup'].every(id => fkIds.includes(id)) && !fkIds.includes('drop'), fkIds.join(', '));
  check('A3: defaults — pickup overhead ships OFF (the feed keeps the ledger), the rest ON',
    !floatKindOn(undefined, 'pickup') && floatKindOn(undefined, 'dmg')
    && floatKindOn(undefined, 'xp') && floatKindOn(undefined, 'gains')
    && noticeChannels().every(c => noticeChannelOn(undefined, c.id)));
  check('A4: prefs OVERRIDE registry defaults both ways',
    !floatKindOn({ dmg: false }, 'dmg') && floatKindOn({ pickup: true }, 'pickup')
    && !noticeChannelOn({ events: false }, 'events'));
  check('A5: unknown ids read ON (tolerance — renamed rows never silently mute)',
    floatKindOn(undefined, 'not_a_kind') && noticeChannelOn(undefined, 'not_a_channel'));
  const chSet = new Set(chIds), fkSet = new Set(fkIds);
  check('A6: registry ids are unique', chSet.size === chIds.length && fkSet.size === fkIds.length);
}

// ------------------------------------------------ B. the pure list laws
{
  const list: NoticeEntry[] = [];
  pushNotice(list, { text: 'plain' }, 10);
  check('B1: an untagged bulletin rides the catch-all channel at the cfg look',
    list[0].channel === 'world' && list[0].color === '#e8a050' && list[0].bornAt === 10);
  for (let i = 0; i < NOTICE_CFG.keep + 6; i++) pushNotice(list, { text: `n${i}`, channel: 'events' }, 11);
  check('B2: the rolling buffer caps at keep (oldest shed first)',
    list.length === NOTICE_CFG.keep && list[list.length - 1].text === `n${NOTICE_CFG.keep + 5}`);
  pruneNotices(list, 11 + NOTICE_CFG.maxKeepSec + 1);
  check('B3: aged notices prune past maxKeepSec', list.length === 0);

  const feed: PickupFeedEntry[] = [];
  notePickup(feed, 's1', 'Warcry (Common)', '#fff', 100);
  notePickup(feed, 's1', 'Warcry (Common)', '#fff', 100 + PICKUP_FEED_CFG.coalesceSec - 0.5);
  check('B4: a repeat pickup inside the window COALESCES (one row, x2, clock refreshed)',
    feed.length === 1 && feed[0].count === 2
    && feed[0].bornAt === 100 + PICKUP_FEED_CFG.coalesceSec - 0.5);
  notePickup(feed, 's1', 'Warcry (Common)', '#fff', feed[0].bornAt + PICKUP_FEED_CFG.coalesceSec + 1);
  check('B5: past the window the same label minted a FRESH row', feed.length === 2 && feed[1].count === 1);
  notePickup(feed, 's2', 'Warcry (Common)', '#fff', 200);
  check('B6: seats never coalesce across each other', feed.length === 3
    && feed.filter(e => e.seatId === 's2').length === 1);
  for (let i = 0; i < PICKUP_FEED_CFG.keep + 4; i++) notePickup(feed, 's1', `thing ${i}`, '#fff', 300 + i * 20);
  const mine = feed.filter(e => e.seatId === 's1');
  const theirs = feed.filter(e => e.seatId === 's2');
  check('B7: the cap is PER SEAT and spares the other seat\'s rows',
    mine.length === PICKUP_FEED_CFG.keep && theirs.length === 1,
    `s1 ${mine.length}, s2 ${theirs.length}`);
  prunePickupFeed(feed, 300 + (PICKUP_FEED_CFG.keep + 4) * 20 + PICKUP_FEED_CFG.maxKeepSec + 1);
  check('B8: aged feed rows prune past maxKeepSec', feed.length === 0);
}

// ------------------------------------------------ C. LIVE — the real engine
{
  const w: World = makeSimWorld('juggernaut', 0x1f0c4);
  const zid = w.devMintTileset('grassland', 0, 1, { seed: 20260726 });
  check('C1: a grassland mint stands (unsealed spoils ground)', !!zid, zid ?? 'null');
  if (zid) w.devTravelTo(zid);
  w.player.invulnerable = true;
  const step = (secs: number, dt = 0.1): void => { for (let t = 0; t < secs; t += dt) w.update(dt); };

  // The pump: a registered source's line lands in the FEED, never the floats.
  const pending: WorldBulletin[] = [];
  registerBulletinSource(() => pending.splice(0));
  pending.push({ text: 'qa probe line', channel: 'events', color: '#abcdef' });
  const floatsBefore = w.texts.length;
  step(0.2);
  const landed = w.notices.find(n => n.text === 'qa probe line');
  check('C2: a bulletin lands in the notice feed wearing its channel + clock',
    !!landed && landed.channel === 'events' && landed.color === '#abcdef'
    && Math.abs((landed.bornAt ?? 0) - w.time) < 1);
  check('C3: bulletins NEVER enter the overhead float lane (the declutter law)',
    !w.texts.some(t => t.text === 'qa probe line'), `floats ${floatsBefore} → ${w.texts.length}`);

  // Ground drops stamp bornAt for temporary fading labels and emit NO rising 'drop' float.
  const textsBeforeDrop = w.texts.length;
  w.dropGemAt({ x: w.player.pos.x + 220, y: w.player.pos.y }, undefined, false, undefined, 'rough');
  w.dropAbilityEssenceAt({ x: w.player.pos.x + 220, y: w.player.pos.y }, 1, 2);
  check('C4: minted drops emit NO duplicate rising floater (ground pill labels carry the name)',
    w.texts.length === textsBeforeDrop && !w.texts.some(t => t.kind === 'drop'));
  check('C5: minted ground drops stamp bornAt on the world clock',
    w.drops.length >= 2 && w.drops.every(d => d.bornAt === w.time));
  w.drops.length = 0;

  // The pickup feed: two identical support gems vacuum → ONE coalesced row.
  const supId = Object.keys(SUPPORTS)[0];
  const sup = SUPPORTS[supId];
  const seatId = w.localSeat.id;
  const dropSup = (): void => {
    w.drops.push({ pos: { x: w.player.pos.x, y: w.player.pos.y }, item: { kind: 'support', gem: { def: sup, level: 1 } }, bob: 0 });
  };
  dropSup(); step(0.6);
  const row1 = w.pickupFeed.find(e => e.seatId === seatId && e.label === `${sup.name} (Inscription Memory)`);
  check('C6: a vacuumed gem writes its feed row ("Name (Inscription Memory)" — the Memory family, skill-items M1)', !!row1 && row1.emblem==='support' && row1.count === 1,
    row1 ? `${row1.label} x${row1.count}` : 'no row');
  check('C7: the overhead pickup line wears kind \'pickup\' (hidden by default, feed keeps the ledger)',
    w.texts.some(t => t.kind === 'pickup'));
  dropSup(); step(0.6);
  const rows = w.pickupFeed.filter(e => e.seatId === seatId && e.label === `${sup.name} (Inscription Memory)`);
  check('C8: the second identical pickup COALESCES live (one row, x2)',
    rows.length === 1 && rows[0].count === 2, `${rows.length} rows, x${rows[0]?.count}`);

  // Memory pickups ALSO coalesce into a single "Rough Memory" row (no "(×total)" suffix).
  w.dropGemAt(w.player.pos, undefined, false, undefined, 'rough');
  step(0.3);
  w.dropGemAt(w.player.pos, undefined, false, undefined, 'rough');
  step(0.3);
  const memRows = w.pickupFeed.filter(e => e.seatId === seatId && e.label === 'Rough Memory');
  check('C8b: consecutive Rough Memory pickups coalesce into one counted row',
    memRows.length === 1 && memRows[0].count === 2, `${memRows.length} rows, x${memRows[0]?.count}`);

  // Essence: the wallet gain writes a counted feed row without a duplicate overhead 'gains' float.
  const gainsBefore = w.texts.filter(t => t.kind === 'gains').length;
  const eid = Object.keys(ESSENCES)[0] as keyof typeof ESSENCES;
  w.grantEssence(w.localSeat, { essence: eid, count: 3 });
  const eRow = w.pickupFeed.find(e => e.seatId === seatId && e.label === ESSENCES[eid].label);
  check('C9: an essence grant writes a counted feed row without a duplicate overhead gains float',
    w.texts.filter(t => t.kind === 'gains').length === gainsBefore && !!eRow && eRow.count === 3,
    eRow ? `${eRow.label} x${eRow.count}` : 'no row');

  // The kill pays: '+N xp' wears kind 'xp' at the corpse.
  const defId = ['skeleton', 'goblin', 'zombie'].find(id => MONSTERS[id])
    ?? Object.keys(MONSTERS).find(id => !MONSTERS[id].parts && (MONSTERS[id].xp ?? 0) > 0)!;
  const wx = w as unknown as { createMonster(type: string, level: number, team: 'enemy'): Actor };
  const m = wx.createMonster(defId, 1, 'enemy');
  w.actors.push(m);
  m.pos.x = w.player.pos.x + 40; m.pos.y = w.player.pos.y;
  w.kill(m, false, w.player);
  check('C10: a credited kill floats its experience as kind \'xp\'',
    w.texts.some(t => t.kind === 'xp' && t.text.endsWith('xp')), defId);

  // A REAL swing lands a kind-'dmg' number (rng-tolerant: swing until it bites).
  const m2 = wx.createMonster(defId, 1, 'enemy');
  w.actors.push(m2);
  m2.life = 10_000; m2.pos.x = w.player.pos.x + 26; m2.pos.y = w.player.pos.y;
  let sawDmg = false;
  for (let tries = 0; tries < 30 && !sawDmg; tries++) {
    const inst = w.player.skills.find(s => !!s);
    if (!inst) break;
    w.useSkill(w.player, inst, { x: m2.pos.x, y: m2.pos.y });
    step(0.7);
    sawDmg = w.texts.some(t => t.kind === 'dmg');
  }
  check('C11: a landed hit floats its number as kind \'dmg\' (the real resolveHit lane)', sawDmg);

  // THE WIRE: kinds, notices and feed rows round-trip the snapshot losslessly.
  pending.push({ text: 'wire line', channel: 'war' });
  const m3 = wx.createMonster(defId, 1, 'enemy');
  w.actors.push(m3);
  m3.pos.x = w.player.pos.x + 40; m3.pos.y = w.player.pos.y;
  w.kill(m3, false, w.player); // keep a fresh 'xp' float alive across the trip
  step(0.15);
  const preNotices = w.notices.length;
  const preRow = w.pickupFeed.find(e => e.seatId === seatId && e.label === `${sup.name} (Inscription Memory)`);
  const snap = serializeSnapshot(w, 0);
  check('C12: the snapshot ships kinds + both feeds',
    (snap.texts ?? []).some(t => t.k === 'xp')
    && (snap.no ?? []).some(n => n.text === 'wire line' && n.ch === 'war')
    && (snap.pfd ?? []).some(p => p.s === seatId && p.l === `${sup.name} (Inscription Memory)` && p.n === 2));
  applySnapshot(w, snap, null, 1);
  const postRow = w.pickupFeed.find(e => e.seatId === seatId && e.label === `${sup.name} (Inscription Memory)`);
  check('C13: applySnapshot rebuilds notices, feed rows and float kinds exactly',
    w.notices.length === preNotices
    && !!postRow && !!preRow && postRow.emblem === 'support' && postRow.count === preRow.count && postRow.bornAt === preRow.bornAt
    && w.texts.some(t => t.kind === 'xp'));
}

// ------------------------------------------------ D. the settings round-trip
{
  const s = makeSettings();
  check('D1: defaults — 3s notices at top, feed ON at 3s, sparse records empty',
    s.noticeSec === NOTICE_CFG.defaultSec && s.noticeAnchor === NOTICE_CFG.anchorDefault
    && s.pickupFeed && !s.pickupSymbolsOnly && s.pickupFeedSec === PICKUP_FEED_CFG.defaultSec
    && Object.keys(s.noticeChannels).length === 0 && Object.keys(s.floatKinds).length === 0);
  s.noticeSec = 99; s.pickupFeedSec = 0.01;
  s.noticeChannels.events = false; s.floatKinds.dmg = false; s.pickupFeed = false; s.pickupSymbolsOnly = true;
  const back = deserializeSettings(serializeSettings(s));
  check('D2: durations re-clamp into the fabric rails on load',
    !!back && back.noticeSec === NOTICE_CFG.secMax && back.pickupFeedSec === PICKUP_FEED_CFG.secMin);
  check('D3: sparse mutes + the feed switch survive the round-trip',
    !!back && back.noticeChannels.events === false && back.floatKinds.dmg === false
    && back.pickupFeed === false && back.pickupSymbolsOnly === true);
  const legacy=serializeSettings(makeSettings());
  delete legacy.pickupSymbolsOnly;
  legacy.pickupFeed=false;
  const migrated=deserializeSettings(legacy);
  check('D5: older saves keep a hidden feed and default to named icons',
    !!migrated && !migrated.pickupFeed && migrated.pickupSymbolsOnly===false);
  for(const enabled of [true,false]) for(const names of [true,false]){
    const v=makeSettings();
    v.pickupFeed=enabled;v.pickupSymbolsOnly=!names;v.pickupFeedSec=5;
    v.floatKinds.pickup=!enabled;
    const round=deserializeSettings(serializeSettings(v));
    check('Pickup feed '+enabled+' / names '+names+' independent of overhead text',
      !!round && round.pickupFeed===enabled && round.pickupSymbolsOnly===!names
      && round.pickupFeedSec===5 && round.floatKinds.pickup===!enabled);
  }
  const junk: SettingsSave = {
    ...serializeSettings(makeSettings()),
    noticeAnchor: 'nowhere' as SettingsSave['noticeAnchor'],
    floatKinds: { dmg: 'yes' } as unknown as Record<string, boolean>,
  };
  const healed = deserializeSettings(junk);
  check('D4: an unknown anchor falls back and junk record values drop (booleans only)',
    !!healed && healed.noticeAnchor === NOTICE_CFG.anchorDefault
    && Object.keys(healed.floatKinds).length === 0);
}

// ------------------------------------------------ E. the war desk (conquest news)
{
  const w: World = makeSimWorld('juggernaut', 0x1f0c5);
  const stub = (id: string, name: string): ZoneDef => {
    const z = {
      id, name, level: 9, seed: 1, size: { w: 1200, h: 900 }, map: { x: 30, y: 30 },
      exits: [], layoutParams: {}, objective: { kind: 'clear' },
    } as unknown as ZoneDef;
    w.zoneMap[id] = z;
    return z;
  };
  const seen = stub('qa_conq_seen', 'Emberwatch Fen');
  const unseen = stub('qa_conq_unseen', 'Umberfall Reach');
  w.visited.add(seen.id); // walked ground — the only door the news may use
  const fid = Object.keys(FACTIONS)[0];
  const fname = FACTIONS[fid]?.name ?? fid;
  w.sim.faction.conquests.push(
    { zoneId: unseen.id, faction: fid, reclaimed: false },
    { zoneId: seen.id, faction: fid, reclaimed: false },
    { zoneId: seen.id, faction: fid, reclaimed: true },
  );
  for (let i = 0; i < 3; i++) w.update(0.1); // the engine's pump drains the source
  check('E1: an UNVISITED zone\'s fall makes no news (state flips; the feed stays silent)',
    !w.notices.some(n => n.text.includes(unseen.name)),
    w.notices.map(n => n.text).join(' | ') || 'feed empty');
  const fall = w.notices.find(n => n.text === `${seen.name} falls to ${fname}!`);
  check('E2: a VISITED zone\'s fall lands, riding the war channel',
    !!fall && fall.channel === 'war', fall ? `channel ${fall.channel}` : 'no bulletin');
  const reclaim = w.notices.find(n => n.text === `${fname} reclaim ${seen.name}!`);
  check('E3: the reclaim variant rides the same war channel',
    !!reclaim && reclaim.channel === 'war', reclaim ? `channel ${reclaim.channel}` : 'no bulletin');
  check('E4: the queue drained WHOLE (a suppressed row never lingers to replay)',
    w.sim.faction.conquests.length === 0, `${w.sim.faction.conquests.length} left`);
}

console.log(failed ? `\n${failed} FAILED` : '\nALL PASS');
process.exit(failed ? 1 : 0);
