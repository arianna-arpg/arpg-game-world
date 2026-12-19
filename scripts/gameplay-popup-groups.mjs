// Classify delivery sites by their owner, independently of shifting line
// numbers. The action-refusal list drills into the shared failNote path.
// Always expose unmapped rows for review, including newly authored gates.
export function remainingGroups(direct,inputs) {
  const remaining = new Set([...direct,...inputs]), groups=[];
  function group(status,area,name,owners,reason,suggestion,match=()=>true) {
    const keys=owners.split('|');
    const rows=[...remaining].filter(r=>keys.includes(r.context.replace(/^World \/ /,'')) && match(r));
    if(!rows.length)return;
    for(const row of rows)remaining.delete(row);
    groups.push({status,area,name,reason,suggestion,rows});
  }
  const refusal=r=>r.category==='action-refusal';
  const site=(status,area,name,owners,reason,suggestion,match=()=>true)=>
    group(status,area,name,owners,reason,suggestion,r=>!refusal(r)&&match(r));
  const input=(status,area,name,owners,reason,suggestion,match=()=>true)=>
    group(status,area,name,owners,reason,suggestion,r=>refusal(r)&&match(r));

  input('verify','Inventory','Equipment refusals','equipItem|unequipItem|dropGearFromBag',
    'The fitting, occupied cells, bag, quest writ and lock now answer on the item or destination. An inventory caption here would be a new path.',
    'Check the local gesture and remote result. Preserve the level threshold.');
  input('verify','Crafting','Crafting refusals','rerollAffix|craftSocket|craftAffix',
    'The current Oracle and bench display rejections beside their own controls. A new input here needs a check against those responses.',
    'Test changed lines, available craft spaces, sockets and payment during the minigame.');

  input('verify','Arts','Learning, reclaiming and leveling Arts','learnSkill|unlearnSkill|levelUpSkill',
    'A full rack, unmet attributes, a gear grant, a swap restriction or a blocked bag return can stop an Art change. Some callers supply feedback themselves.',
    'Use the Art’s own slot, full rack or gear source. Keep thresholds readable and avoid replaying existing automatic packing cues.');
  input('verify','Crafting','Sacrificial Font','fontMergeSkill|fontConvertEssence|fontResetTree',
    'Merge eligibility, short essence stacks and a blocked tree reset have separate refusal checks. The reset button can be disabled before the click.',
    'Pulse only the missing ingredient or the unavailable reset control. Leave quantities visible. Include a balance change while the pane is open.');
  input('verify','Inventory','Reliquary and storage','reliquaryToggle|withdrawRelic|personalStash|relicStashMove|seatAccountRelic',
    'The equipped case, Oracle reserve and personal locker now answer at the attempted control or cell. A rejected exchange leaves both items in place.',
    'Check for new callers. Keep the copy limit, toggle explanation and permanent release confirmation accessible.');
  input('verify','Trade','Delver, Chandler and ordinary purchases','buyDelverGem|buyChandlerGem|buyVendorGem|buyAbilityEssence',
    'The attempted offer now shows the trade restriction, required depth, tier, short payment or full pack.',
    'Keep prices readable. Check delayed host responses separately from local attempts.');
  input('verify','Trade','Vendor reservations and commissions','setVendorLock|setVendorCommission',
    'Reservation capacity, progression, Memory discovery and counter eligibility are checked independently.',
    'Keep the picker and existing order intact when a commission fails. Check new services against the ledger and discovery cues.');
  site('verify','Trade','Coast writ cooldown','postHoldWrits',
    'An hourglass marks the disabled posting button and a late rejection. Exact minutes stay on the board.',
    'Keep the remaining time tied to the live hold when refreshing the panel.');
  input('covered','Trade','Shared essence shortfalls','spendMortalValue|spendEssence',
    'The chart, restoration, holdfast and hiring paths check the same balance before spending. The borough and forge paths already supply their own response.',
    'Check new callers for an uncovered shortfall. Preserve the shared fallback until every payment route has local feedback.');
  input('verify','Quests','No room for a chosen reward','onQuestZoneCleared',
    'The pack now closes over the offer in the journal and at the giver.',
    'Verify new reward surfaces preserve the search, choice and quest state on refusal.');
  site('verify','Quests','Brandt’s promised imbue','claimQuestImbue',
    'The selected equipment takes the hammer strike and turns gold. The original receipt remains in the town news history.',
    'Check new equipment types for missing inventory engravings.');

  site('covered','Objectives','First clears, repeat clears and survey counts','completeObjective|updateObjective',
    'Fracture outcomes, solved ice boards and fallen Odyssey leaders now carry their own finishes. Survey stars follow the newly charted places. First clears keep optional XP and the exact survey count stays in history.',
    'Boss quests, crypt residents, generated spawners and both survey finishes have a visual path. Check new definitions and missing anchors on old saves. Keep XP and survey counts readable.');
  site('covered','Combat','Enemy behavior and phase hooks','resolveMachineLayers|enterScriptPhase|HANDLERS / announce|onBrainPhaseEnter',
    'The ten remaining announcement fields on creature brains belong to summons or burrows. Neither action prints them. The 32 shared summon entrances and five burrowers now have themed motion. The roster check flags newly authored speech.',
    'Keep the extension hooks. Recheck new actions with the monster entrance probe before adding another effect.');
  site('covered','Combat','Swarm and vent arrivals','bootLite|bootLiteVentSeats|liteRegenSweep',
    'None of the 23 swarm rows supplies a caption. Eighteen use local emergence art and five seat steam wisps at vents.',
    'Keep the existing emergence and steam effects. Check new swarm definitions for duplicate captions.');
  site('covered','Exploration','Gloaming transitions and encounter fade','updateGloaming|feedEncounters',
    'The authored Gloaming beats supply depth cues. Breach and Mirrorkin supply their own veil and mirror endings.',
    'Keep the fallback for any new depth or waning event without art.');
  site('covered','Exploration','Travel, moving hazards and local events','beginTraversal|installCreepFront / announce|occHost / announce',
    'Four traversals have departure cues. All fourteen speaking fronts have entrances. The five local announcement fields have matching arrival, notice or wake art.',
    'Keep the movement and camera timing already paired to those events. Check additions for uncovered fields.');
  site('covered','Exploration','Arena boss introductions','spawnArenaBoss',
    'The four Court vessels now have distinct arrivals and personal bearings. The last ward supplies the entrance for the Furnace and the Gnawing Dark.',
    'Keep the notice fallback for a boss without authored entrance data. Do not layer another arrival over a ward release.');
  site('covered','Quests','Quest returns, rescues and completion','onQuestZoneFieldCleared|onQuestZoneCleared|QuestRescues / free',
    'The Journal now shows the final map bearing on acceptance and both returns to Brandt. Hand-ins already use the Journal, Passive Tree or a field finish.',
    'All current rescue rows supply a release cue. Every return has field art or cargo. Preserve destination names and exact amounts when adding new quests.');
  site('keep','Quests','Odyssey and theater news','OdysseyRuntime / tell|ActiveTheaterRun / end',
    'These are world feed entries. Odyssey gives strategic directions and the theater reports its outcome.',
    'Keep the news channel and journal. Only test a local cue if the outcome changes the immediate fight.');

  site('covered','Combat','Tutorial waves and commanders','begin|update',
    'The seven tutorial factions provide approaches, reinforcement waves and commander arrivals. The generic scene handler can still accept names and announcements.',
    'Keep the current faction entrances. Recheck only if a new scene supplies text without an arrival.',r=>r.file.endsWith('/scenes.ts'));
  site('covered','Combat','Echoes, wildlife and sentries','spawnPartyEchoes|spawnWildlife|rouseOnWound',
    'Mirrorkin uses echo facets. Current wildlife arrivals have their own art and toll guards use steel or brand cues.',
    'Keep the existing cues and check new definitions for missing arrival data.');
  site('covered','Combat','Breach veils and infernal courts','updateVeil|beginCollapse|spawnHellMarshal|spawnHellCourt',
    'The four breach variants define veil art. The eight infernal lords supply both front and court entrances.',
    'Keep the authored threshold, collapse and entrance effects. These branches handle missing art.');
  site('covered','Combat','Arena wards, crowds and apparitions','raiseArenaWards|breakArenaSeal|updateArenaCrowd|materializeWorldBossFight',
    'Existing ward bindings include kiln, palate and fetters. The Crusade crowd has entrance and dispersal art. All five current apparitions have a rise form.',
    'No extra animation is proposed for these rows. Revisit if a future definition omits the corresponding art.');
  site('covered','Combat','Event kill rewards','grantEventKillReward',
    'The Hunt, demon realm, Crusade and fracture calls all supply a payout animation. Each returns before the generic line.',
    'Keep the hunt, chamber and tribute effects.');
  site('covered','Exploration','Quenching, brittle props and crushed creatures','douseSweep|brittleAccrue|popBrittle|updateSquish',
    'Water uses quench art with quiet recovery. The breakables registry has no warn or text overrides, and the four current squish rows have no text.',
    'Let removal restore the normal screen. Keep physical break and crush effects.');
  site('covered','Combat','Departures and the roaming serpent','slipAway|updateWorldBossPassing',
    'All six departure calls pass empty text. The world boss catalog has no roaming definition that supplies a passing body.',
    'No current caption to animate. If a roaming boss returns, warn at the exit before its coils close the route.');
  input('covered','Combat','Zone cast seal','useSkill',
    'Mu blocks casts silently. The optional line is only used if a zone supplies one.',
    'Do not create a refusal for every deliberate press in a silent zone.',r=>r.expression==='seal.line');
  group('covered','Inventory','Generic container placement and lesson','containerPlace|containerTake',
    'The current container is the Reliquary. Placement routes to account storage before the old lesson and item announcement. Other containers can opt into the generic handlers.',
    'Prioritize the account Relic paths. Do not illustrate the legacy lesson again.');
  const traced=direct.filter(r=>r.popupReview);
  const changed=traced.some(r=>r.popupReview==='verify');
  const resolved=traced.length>0&&!changed;
  site(changed?'verify':resolved?'traced':'hooks','Engine','Shared text delivery','puzzleHost / say|killCtx / text|killCtx / notice|openHollow / text|cry|failNote',
    resolved?'The current callers either supply feedback locally or leave these hooks unused. The action checks are listed separately.':
      'These functions can receive messages from several callers. An unchecked route needs a closer look.',
    resolved?'Expand the source list for the caller checks. Keep the fallbacks available for future content.':
      'Check the caller in play before adding an animation to a shared handler.');
  for (const row of remaining) groups.push({status:'verify',area:'Unclassified',name:row.context,
    reason:'New or changed delivery path.',suggestion:'Inspect the caller and test reachability in a real encounter.',rows:[row]});
  return groups;
}
