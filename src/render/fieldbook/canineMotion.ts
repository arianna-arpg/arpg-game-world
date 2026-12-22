import {PART_PAINTERS,paintLook,type LookPalette,type PartSpec} from '../vis/parts';
import {footfall} from './livingMotion';
import type {Brush} from './portraitInk';

// Canine glyphs draw a single leg and mirror it to the far side. During
// travel each shoulder needs its own pivot and an opposite-side haunch.
export function canineParts(d:Brush,r:number,parts:PartSpec[],pal:LookPalette,delay:number){
  const phase=d.stride;
  if(phase===undefined){
    paintLook(d.c,r,{parts},pal);
    return;
  }
  for(const v of parts){
    const paint=PART_PAINTERS[v.kind];
    if(!paint)continue;
    if(v.kind!=='runningHaunch'&&v.kind!=='reachingPaw'){
      paint(d.c,r,v,pal);
      continue;
    }
    const fore=v.kind==='reachingPaw';
    d.pair(side=>{
      const step=footfall(phase,side,fore?0:1,delay);
      // Swing the paw from the root and fold it in during recovery.
      // Local -Y points toward the paw before the opposite side mirrors.
      paint(d.c,r,{...v,mirror:false,rot:(fore?.35:.28)*step.reach,
        y:.075*step.lift,scale:(v.scale??1)*(1-.08*step.lift)},pal);
    });
  }
}
