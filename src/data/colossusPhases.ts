import type { PartSpec } from '../render/vis/parts';

// Each pair belongs to one attack/recovery cycle. Anchors are in body radii
// and turn with the actor. The ordinary script tell owns mounting and expiry.
const phases = {
  caldera: { strike: 'magmaPressure', open: 'bankedFurnace', x: 0, scale: 0.9 },
  procession: { strike: 'windKeels', open: 'spentKeels', x: -0.08, scale: 1 },
  rimeheart: { strike: 'raisedCoronet', open: 'partedHeart', x: 0.05, scale: 0.86 },
  stormcrown: { strike: 'stormAntlers', open: 'spentAntlers', x: 0.08, scale: 0.96 },
  sunder: { strike: 'faultScutes', open: 'softScutes', x: 0.16, scale: 0.93 },
  heave: { strike: 'liftingRibs', open: 'sunkenFlank', x: -0.12, scale: 0.94 },
  rend: { strike: 'shearFangs', open: 'unhingedFangs', x: 0.3, scale: 0.87 },
  hands: { strike: 'bracedShoulders', open: 'looseSockets', x: -0.12, scale: 1 },
  crown: { strike: 'liftingKeystone', open: 'vacantKeystone', x: -0.07, scale: 0.88 },
  orogeny: { strike: 'risingStrata', open: 'fallenStrata', x: -0.15, scale: 0.94 },
} as const;
export type ColossusCycle = keyof typeof phases;
export type ColossusPart = (typeof phases)[ColossusCycle]['strike'|'open'];

export function colossusPart(cycle:ColossusCycle, state:'strike'|'open'):PartSpec {
  const art=phases[cycle];
  return {kind:art[state],x:art.x,scale:art.scale,
    unfold:{openSec:state==='open'?.52:.64,closeSec:.28,foldedX:.86,foldedY:.64,pivotX:0}};
}
