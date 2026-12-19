import type { MendArt } from './mendCue';

// The field or projectile shows what could heal. The meter marks only life
// actually restored. Sustained effects hold one mark across adjacent ticks.
function recovery(label:string,shape:MendArt['shape'],trim:MendArt['trim'],tint:string,continuous=false){
  return { label,art:{shape,trim,tint},continuous };
}
export const recoveryVisuals = {
  conduit: recovery('Life conduit','stream','rays','#7cddda',true),
  retreat: recovery('Returning to territory','paw','wave','#a5c791',true),
  doctrine: recovery('Battle doctrine','banner','rays','#ecd399'),
  minionLeech: recovery('Minion leech','link','horn','#e9878b'),
  transfusion: recovery('Hematic Transfusion','cup','wave','#f48093'),
  champion: recovery('Champion growth','sword','crown','#f6bd76'),
  succession: recovery('Commander succession','banner','crown','#ead187'),
  siphon: recovery('Elite siphon','drop','horn','#de80b9'),
  pylon: recovery('Pylon ward','shield','rays','#8ed9e9',true),
  rewind: recovery('Hourglass rewind','moon','halo','#c0b4ff'),
  devour: recovery('Commander devour','bone','horn','#ec9381'),
  shelter: recovery('Guard shelter','shield','leaf','#ace4ad'),
  packMend: recovery('Pack mending','cross','spray','#95e4b1'),
  soulPod: recovery('Returning soul','wing','wave','#a1ddee'),
  summonSiphon: recovery('Summon siphon','paw','spray','#e199a1'),
  drawCorruption: recovery('Draw Corruption','moon','leaf','#c4b9ee'),
  tether: recovery('Healing tether','link','rays','#8cdad3',true),
  molt: recovery('Chitin molt','cell','horn','#e3c197'),
  burnFeast: recovery('Burn feast','flame','leaf','#fca86b'),
  evade: recovery('Life on evade','wing','spray','#a2ead3'),
  block: recovery('Life on block','shield','wave','#8fdde9'),
  chaosDrain: recovery('Chaos drain','cup','horn','#d0a2f6'),
  golemLink: recovery('Blood golem bond','joint','spray','#f19796'),
  nightBite: recovery('Night bite','moon','horn','#dd8aab'),
  boneCleave: recovery('Bone shield cleave','sword','horn','#efe0b3'),
  recentDamage: recovery('Recent damage recovery','pulse','halo','#f9c98a'),
  atonement: recovery('Atonement','palm','rays','#ffe4a2'),
  atonementSelf: recovery('Atonement return','palm','halo','#ffd69b'),
  onKill: recovery('Life on kill','sword','spray','#ed9998'),
  sympathy: recovery('Sympathy','link','wave','#c6a7ea'),
  appliedMend: recovery('Status-triggered mend','cross','plume','#efdfa0'),
  procHeal: recovery('Triggered healing','pulse','spray','#94e5be'),
  splinter: recovery('Splinter rally','bone','rays','#e6ddbd'),
  rebound: recovery('Oaken rebound','shield','plume','#badb86'),
  livingRoot: recovery('Living tides','shoot','wave','#aae68c'),
  voyage: recovery('Soothing voyage','stream','plume','#89d9e9',true),
  guardMend: recovery('Guard mending','shield','halo','#b5dfb3',true),
  squall: recovery('Squall cloud','bolt','spray','#a4d9fc'),
  harvest: recovery('Harvest globe','sun','leaf','#edcb7c'),
  harvestKin: recovery('Harvest shared with minions','paw','leaf','#cfdb7e'),
  dawn: recovery('Dawn field','sun','plume','#ffb67b'),
  spring: recovery('Spring bloom','shoot','spray','#91e58c'),
  heartwood: recovery('Heartwood pollen','shoot','crown','#c9e696'),
  sanctuary: recovery('Cultivar sanctuary','palm','leaf','#a4e2a1'),
  glass: recovery('Glass cage shatter','frost','rays','#afefff'),
  lattice: recovery('Gestalt lattice','cell','rays','#a8effa'),
  converge: recovery('Gestalt convergence','bolt','halo','#aee5ff'),
  detonate: recovery('Gestalt detonation','bolt','crown','#ffde8a'),
};
export type RecoveryPath=keyof typeof recoveryVisuals;
export function recoverySource(path:RecoveryPath){
  return 'effect:recovery.'+path;
}
