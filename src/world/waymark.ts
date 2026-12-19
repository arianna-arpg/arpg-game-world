import type { ConvoyLoad } from '../data/convoyArt';
import type { FieldFinish } from '../data/fieldFinish';
import type { MarrowMaterial } from '../data/marrowArt';

/** Presentation facts from the owning mechanics. No parsing labels or guessing
 *  at a clock from the distance between the local seat and the objective. */
export type Waymark =
  | import('./fieldGuide').FieldGuide
  | import('./trailmark').Trailmark
  | {kind:'cart'; cargo:ConvoyLoad; life:number; phase:'waiting'|'moving'|'blocked'|'return'}
  | {kind:'altar'; art?:FieldFinish; tint:string; offered:number; need:number; phase:'feeding'|'hungry'}
  | {kind:'siphon'; phase:'draining'; life:number}
  | {kind:'seam'; material:MarrowMaterial; title:string; phase:'dormant'|'defending'; life:number}
  | {kind:'fault'; variant:string; time:number; phase:'volatile'|'grace'|'pursuit'|'falling'|'chasm'|'portal'};
