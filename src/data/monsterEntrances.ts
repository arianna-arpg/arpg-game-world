/** An explicit action effect wins. Otherwise a creature brings the same
 *  arrival to any summoner. A caller may author a different birth method. */
export const ENTRY_SECONDS = {
  silkPod: 0.94, spinneret: 0.78, ashJaw: 0.94, belfry: 0.94,
  gelDrop: 0.94, arcDrop: 0.78, skinPeel: 0.78, clutch: 0.78,
  placenta: 1.15, umbilical: 0.94, redSail: 0.78, tallow: 0.94,
  pouredWax: 1.15, crownWax: 1.15, peatDrop: 0.94, pinprick: 0.78,
  screeFlake: 0.78, lament: 1.15, snareSet: 0.94, sarcophagus: 0.94,
  sandGuard: 1.15, lastGuard: 1.15, rooting: 0.78, gallery: 0.94,
  shedScale: 0.78, quill: 0.78, coalSpiral: 0.94, chalice: 1.15,
  seasonBud: 1.15, greenShoot: 0.94, barrow: 1.15, faience: 1.15,
} as const;
export type EntryArt = keyof typeof ENTRY_SECONDS;
// Wings, shedding skins and active currents belong to moving bodies.
// Shells, roots, puddles and broken ground stay at the spawn point.
export const mobileEntries = new Set<EntryArt>(['belfry','redSail','quill','coalSpiral','arcDrop','faience','skinPeel','shedScale']);
const abovePool = new Set<EntryArt>(['tallow','pouredWax','crownWax']);
const arrivals: Partial<Record<string, EntryArt>> = {
  vile_spawn: 'silkPod', spiderling: 'spinneret', ash_whelp: 'ashJaw',
  cave_bat: 'belfry', lesser_ooze: 'gelDrop', galvanic_globule: 'arcDrop',
  caul_tick: 'skinPeel', amnion_creeper: 'placenta', bloodwing: 'redSail',
  wax_pool: 'tallow', quag_gelling: 'peatDrop', blood_mite: 'pinprick',
  scree_skitter: 'screeFlake', gloomling: 'lament', jaw_snare: 'snareSet',
  risen_husk: 'sarcophagus', muck_farrow: 'rooting', formic_worker: 'gallery',
  marsh_adder: 'shedScale', carrion_crow: 'quill', emberwisp: 'coalSpiral',
  feeding_thrall: 'chalice', sylvan_sapling: 'greenShoot', barrow_shambler: 'barrow',
  ushabti_file: 'faience',
};
export function resolveEntrance(monster:string, override?:EntryArt):EntryArt|undefined {
  return override ?? (Object.hasOwn(arrivals,monster) ? arrivals[monster] : undefined);
}

export const BURROW_SURFACES = {
  dune:    { ground:'#764124', bank:'#d08b49', light:'#ffe199' },
  mire:    { ground:'#422e2a', bank:'#9a6750', light:'#ffd492' },
  peat:    { ground:'#273433', bank:'#778445', light:'#def088' },
  reed:    { ground:'#192c25', bank:'#57905a', light:'#e1eb91' },
  magma:   { ground:'#361f2a', bank:'#fa5421', light:'#ffeba1' },
  powder:  { ground:'#46587b', bank:'#91b7dc', light:'#ffffff' },
  glacier: { ground:'#244769', bank:'#47c3dd', light:'#d5fcff' },
} as const;
export type BurrowSurface = keyof typeof BURROW_SURFACES;
const substrates: Partial<Record<string,BurrowSurface>> = {
  sand:'dune', mud:'mire', swamp:'reed', bog:'peat', lava:'magma', snowdrift:'powder', ice:'glacier',
};
export function burrowSurface(kind:string):BurrowSurface {
  return Object.hasOwn(substrates,kind) ? substrates[kind]! : 'mire';
}
const underground = ['dive','trail','rise','break'] as const;
export type BurrowBeat = typeof underground[number];
export const burrowMoment = (surface:BurrowSurface|undefined, beat:BurrowBeat) => `under_${surface ?? 'mire'}_${beat}` as const;
export const entryMoment = (form:EntryArt) => `entry_${form}` as const;
export type MonsterEntrance =
  | {kind:'monsterEntry'; form:EntryArt; raised:boolean}
  | {kind:'underground'; surface:BurrowSurface; beat:BurrowBeat};
export const MONSTER_ENTRANCES = {} as Record<ReturnType<typeof entryMoment | typeof burrowMoment>, MonsterEntrance>;
for(const form of Object.keys(ENTRY_SECONDS) as EntryArt[])
  MONSTER_ENTRANCES[entryMoment(form)]={kind:'monsterEntry',form,raised:abovePool.has(form)};
for(const surface of Object.keys(BURROW_SURFACES) as BurrowSurface[])
  for(const beat of underground)MONSTER_ENTRANCES[burrowMoment(surface,beat)]={kind:'underground',surface,beat};
