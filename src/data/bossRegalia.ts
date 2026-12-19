import type { PartSpec } from '../render/vis/parts';

// Body-relative anchor, size and opening duration. Gravity-facing parts keep their
// vertical silhouette when the creature turns. Their geometry grows from its seat.
function mount(x:number,y:number,scale:number,openSec:number,foldedY=.18){
  return {uprightAt:{x,y},scale,unfold:{openSec,closeSec:.34,foldedX:.44,foldedY,pivotX:0}};
}
// Anatomy turns with the actor, including while it grows out of the local surface.
function inlay(x:number,scale:number,openSec:number){
  return {x,scale,unfold:{openSec,closeSec:.34,foldedX:.64,foldedY:.20,pivotX:x}};
}
const regalia = {
  quarryIris:inlay(.37,.97,.56), feedingPalps:inlay(-.12,1.12,.70), broodCaul:inlay(.05,1.09,.65),
  convergentLens:inlay(.06,1.16,.74), sulfurChimneys:inlay(-.22,1.05,.64),
  devouredHour:mount(-.16,.04,1.04,.70), timeRatchet:inlay(.23,.92,.34),
  vulturePrimaries:inlay(-.06,1.19,.35), hawkScythes:inlay(-.04,1.25,.31),
  gorehornBoss:inlay(.34,1.05,.34), lionRuff:inlay(.17,1.12,.33),
  iceShelves:inlay(-.17,1.1,.68), stillVisor:inlay(.21,1.10,.61), splitGlacier:inlay(.16,1.03,.74),
  rimeBeard:inlay(.27,1.11,.65), scentYoke:inlay(.68,.89,.56),
  scaldBellows:inlay(.16,1.10,.63), abyssalFan:inlay(-.22,1.12,.80),
  knottedSinew:inlay(-.12,1.05,.48), giantGrip:inlay(.03,1.18,.52), sphinxCartouche:inlay(.43,.93,.56),
  kilnSeam:inlay(-.05,1.11,.63), buriedHorns:inlay(.18,1.20,.57),
  watchOliphant:mount(.13,-.36,1.13,.62), pressureFlues:mount(-.10,-.23,1.03,.76),
  mourningPall:inlay(-.20,1.27,.78), choirCollar:inlay(.06,1,.68), burialTrain:inlay(-.48,1.15,.71),
  prismStrings:inlay(-.09,1.06,.56), struckResonator:mount(-.40,-.65,1.01,.53),
  canopicPectoral:inlay(.03,1.06,.61), processionalCrook:inlay(-.02,1.13,.72),
  openedSarcophagus:{uprightAt:{x:-.05,y:0},scale:1.19,unfold:{openSec:1.28,closeSec:.52,foldedX:1,foldedY:1,pivotX:0}}, signalLinstock:mount(-.35,.62,1,.52),
  strikeTrain:inlay(-.10,.97,.49), pealHammers:inlay(-.10,1.04,.55),
  furnaceGrate:inlay(-.14,.96,.65), rupturedCrust:inlay(-.12,1.03,.57),
  splitClutch:inlay(-.14,1,.68), heavingThroat:inlay(.15,.93,.55),
  grippingLip:inlay(.28,.86,.52), broodPits:inlay(-.20,1,.64), bileGutters:inlay(-.16,1,.69),
  hookedPalate:inlay(.30,.96,.48), broodDuct:inlay(-.12,.94,.58), evertedJaws:inlay(.12,1,.63),
  wickCrown:mount(.52,0,.97,.58), calderaMantle:inlay(-.29,.94,.85),
  summerBough:mount(-.48,.22,1,.66), autumnPods:mount(-.45,.32,.97,.59),
  winterBough:mount(-.54,.15,1.04,.68), galeVanes:mount(-.43,.58,.91,.48),
  frostDiapason:mount(-.34,.60,.93,.55), basaltSteps:inlay(-.24,1.02,.72),
  barrowBell:mount(-.28,.79,.96,.52), dirgePipes:mount(-.58,.27,1.03,.66),
  powderKeg:mount(-.35,.81,.91,.49), sealedLedger:mount(-.25,.77,.96,.50),
  judgmentScales:mount(-.32,.55,1.02,.64), verdictBlade:mount(-.35,.69,.98,.55),
};
export type RegaliaKind = keyof typeof regalia;
export function regaliaPart(kind:RegaliaKind):PartSpec { return {kind,...regalia[kind]}; }
