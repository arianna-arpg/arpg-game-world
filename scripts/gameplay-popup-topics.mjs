// Reviewed owners of field text. Group by what the player is doing so a reviewer
// can trace a whole mechanic even when one owner mixes prose and exact amounts.
// New owners fall into the visible review queue until someone reads their calls.
const worldTopics = {
  'Actor behavior and combat':
    'seatEject onSquadDeath onBrainPhaseEnter slipAway onBeastEscape spawnPartyEchoes throngOnHit bootLite bootLiteVentSeats liteRegenSweep grabHandoff grabSeize rouseOnWound resolveHit echoSympathy cleanseActor ringAfflictions finalizeGarrison spawnWave',
  'Skills, equipment powers and resources':
    'applyInputs grantVocation updateVocationSites attuneSpectre pickTreeNode useSkill executeSkill spawnMinion activateAura updateActorLedgers settleLedger updateConstructs',
  'Terrain, hazards and traversal':
    'beginTraversal updateCollapse updateFlux beginSkyfall routePitFall beginPitDescent douseSweep drainSurvival beginFissure sealChasm divertOrEndFracture openFractureRift ventGeyser brittleAccrue popBrittle updateSquish driveHoldFixtures',
  'Encounters, bosses and objective progress':
    'updateVeil beginCollapse feedEncounters updateExtraction armExtraction settleExtraction placeRitualSite placeAmalgamation placeAmalgamMiniboss acceptAmalgamHunt graftAmalgamPart materializeObserver raiseArenaWards breakArenaSeal updateArenaCrowd spawnPatientZero materializeDeepwinter materializeInfestation materializeMycelia offering_altar_feed necropolis_boss amalgam_boss completeObjective completeMountedRegionObjective updateObjective spawnProcessionAmbush',
  'Settlements, sieges and armed factions':
    'spawnWarband updateWarbandMarches startBoroughMuster beginBoroughAssault settleBorough armBoroughFolk armFolkWithItem armFolkWithEssence placeHoldfast updateHoldfastSite payHoldfastToll spawnEpicenter spawnHellMarshal spawnHellCourt spawnBrigandPack updateBrigands bootQuay bootHarborhold beginHoldMuster updateHoldDefense fellHold',
  'Exploration, story and travel':
    'loadZone applySeamlessActiveRegion spawnHuntBeast updateOmens updateGloaming placeDescentDelver castTownPortal openTownPortal updateStrayingScene updateDroveScene droveGathered updateWispScene wispRideLands updateWorldBossWalls updateWorldBossPassing materializeWorldBossFight chartCourse updateSailing landAshore update updateInner travelToWaypoint travelThrough updateSoulriver',
  'Death, companions, quests and progression':
    'onPlayerDown performModeRespawn grantSeatXp updateMercOutpost hireMercenary dismissMercenary noteNemesisKill recordNemesisFall spawnNemesisActor onQuestZoneCleared reclaimCorpse reacquireSkill updateLooters grantEventKillReward',
  'Items, crafting, dialogue and transactions':
    'grantSkillGemItem grantSupportGemItem applySkillGraft fontMergeSkill fontConvertEssence fontResetTree grantEssence grantAbilityEssence dropAbilityEssenceAt buyVendorGem mireilleService updateMireille rerollAffix buyHarborChart buyHoldRestore buyDelverGem dropGemAt dropPinnedGem dropMemoryUnit noteMemoryPickup recallMemory dropGemFromBag containerPlace equipItem dropGearAt grantVestige socketVestige craftSocket pickupNearestGear lockedRefusal breakOneGemItem salvageItem salvageBulk craftAffix restockVendor setVendorCommission vendorBought buyChandlerGem updateDrops harvestPauseRefused',
  'Health, charges and other exact amounts':
    'effectThicketHeal claimThrongHusk updateThrong liteBiteVictim liteCarve tryFlaskBlockCharge applyHeal updatePendingBursts runDeath updateAuras pourOrb updateZones applyEnvDamage',
  'Shared or extension delivery paths':
    'failNote cry damageText installCreepFront puzzleHost killCtx openHollow occHost',
};
const byOwner = new Map(Object.entries(worldTopics).flatMap(([topic, owners]) =>
  owners.split(' ').map(owner => [owner, topic])));
const otherTopics = {
  'src/data/bestiary.ts': 'Death, companions, quests and progression',
  'src/data/bounties.ts': 'Death, companions, quests and progression',
  'src/data/greatgeyser.ts': 'Encounters, bosses and objective progress',
  'src/engine/ai.ts': 'Actor behavior and combat',
  'src/engine/aiActions.ts': 'Actor behavior and combat',
  'src/engine/odyssey.ts': 'Settlements, sieges and armed factions',
  'src/engine/scenes.ts': 'Exploration, story and travel',
  'src/engine/seamlessWorld.ts': 'Exploration, story and travel',
  'src/engine/titans.ts': 'Exploration, story and travel',
  'src/packages/defs/swarming.ts': 'Encounters, bosses and objective progress',
  'src/packages/defs/verminfall.ts': 'Encounters, bosses and objective progress',
  'src/packages/defs/worldboss.ts': 'Encounters, bosses and objective progress',
  'src/ui/panels.ts': 'Items, crafting, dialogue and transactions',
};

export function popupTopic(row) {
  if (row.category === 'floater') {
    const mapped = row.file === 'src/engine/world.ts'
      ? byOwner.get(row.context.split(' / ')[1])
      : row.file?.startsWith('src/ui/panels/') ? 'Items, crafting, dialogue and transactions' : otherTopics[row.file];
    return mapped ?? 'New field-text owners to review';
  }
  switch (row.category) {
    case 'notice': return 'Notice feed · ' + row.kind;
    case 'bulletin-writer': case 'wrapper-candidate': return 'World news and Odyssey dispatches';
    case 'puzzle-prompt': case 'world-announcement': return 'Puzzle, encounter and world announcements';
    case 'action-refusal': return 'Unavailable actions and transaction refusals';
    case 'world-label': return 'Actor, object and destination labels';
    case 'speech': return 'Spoken dialogue and scene cues';
    case 'field-text-writer': return 'Field text rendering queue';
    case 'combat-cry': return 'Actor behavior and combat';
    case 'pickup-feed': case 'damage-number': return 'Pickup feed and damage amounts';
    case 'panel-toast': return 'Panel confirmations';
    default: return undefined;
  }
}
