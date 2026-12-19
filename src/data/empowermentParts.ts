import type { GlyphDef, GlyphOp } from '../render/vis/parts';
import type { UnfoldSpec } from '../engine/tellMotion';

type Point = [number,number];
const plate=(color:string,pts:Point[],mirror=false):GlyphOp=>({kind:'poly',color,pts,mirror,outline:true});
const seam=(color:string,wR:number,pts:Point[],mirror=false):GlyphOp=>({kind:'path',color,wR,pts,mirror,smooth:true});
const oval=(color:string,x:number,y:number,rx:number,ry:number,mirror=false):GlyphOp=>({kind:'disc',color,x,y,rx,ry,mirror});
function garment(openSec:number,foldedX:number,foldedY:number,pivotX:number,ops:GlyphOp[]):GlyphDef & {unfold:UnfoldSpec}{
  return {unfold:{openSec,closeSec:.29,foldedX,foldedY,pivotX},ops};
}

// Body-space equipment. Paired pieces reflect across the facing axis, leaving the face legible.
export const EMPOWERMENT_PARTS = {
  ventCenser: garment(.41,.37,.56,.2,[
    seam('#443835',.16,[[.52,.42],[.22,.88],[-.48,1.18]]),
    seam('#c3a079',.065,[[.53,.42],[.22,.86],[-.48,1.17]]),
    plate('#6b524b',[[-.89,1.10],[-.71,.94],[-.31,.94],[-.1,1.15],[-.24,1.44],[-.63,1.55],[-.90,1.35]]),
    seam('#e2ac73',.105,[[-.85,1.13],[-.53,1.06],[-.17,1.15]]),
    ...[-.70,-.51,-.32].map(x=>seam('#ffb359',.094,[[x,1.21],[x+.02,1.39]])),
  ]),
  sporeFans: garment(.48,.33,.32,-.42,[
    plate('#a0ad87',[[-.55,.33],[-.12,.50],[.25,.83],[.29,1.22],[-.08,1.36],[-.58,1.37],[-1.07,1.16],[-1.34,.91],[-1.03,.69]],true),
    ...[[-.99,1.14],[-.62,1.30],[-.19,1.27],[.17,1.11]].map(([x,y])=>seam('#e2d9b7',.073,[[-.43,.60],[(x-.43)/2,(y+.6)/2+.08],[x,y]],true)),
    oval('#6b825f',-.55,.58,.24,.12,true),
  ]),
  musterHorn: garment(.32,.44,.65,.25,[
    plate('#bc9467',[[.53,.42],[.58,.59],[.29,.86],[-.03,.96],[-.51,.93],[-.87,1.04],[-1.24,1.32],[-1.35,.93],[-.89,.66],[-.46,.61],[.03,.72],[.26,.60]]),
    seam('#f1d197',.10,[[-1.23,.96],[-1.19,1.18],[-1.14,1.26]]),
    seam('#75573f',.12,[[-.83,.70],[-.72,.92]]),
    plate('#ae594a',[[-.50,.86],[-.30,.89],[-.39,1.36],[-.54,1.24],[-.75,1.44],[-.62,1.05]]),
  ]),
  silverService: garment(.37,.28,.58,.48,[
    seam('#8a7985',.18,[[.44,.48],[.59,.81],[.92,1.05]]),
    oval('#535360',1.02,1.10,.68,.21),oval('#d6d4c8',1.00,1.03,.64,.145),
    plate('#a8a7ae',[[.46,1.02],[.52,.81],[.70,.64],[.97,.58],[1.24,.65],[1.44,.82],[1.53,1.00],[1.14,1.08],[.76,1.08]]),
    seam('#f1e8ce',.073,[[.64,.86],[.79,.73],[.95,.70]]),oval('#dabb88',.98,.54,.09,.08),
  ]),
  sunReliquary: garment(.46,.30,.53,-.12,[
    ...Array.from({length:7},(_,i)=>{
      const a=i*Math.PI/3.5,x=-.30,y=1.12;
      return plate('#cea760',[[x+.27*Math.cos(a-.22),y+.27*Math.sin(a-.22)],[x+.64*Math.cos(a),y+.64*Math.sin(a)],[x+.27*Math.cos(a+.22),y+.27*Math.sin(a+.22)]]);
    }),
    oval('#77513a',-.30,1.12,.34,.33),oval('#f0c16d',-.30,1.12,.23,.22),oval('#fff1bc',-.35,1.07,.09,.075),
  ]),
  venomFangs: garment(.34,.33,.51,.28,[
    oval('#556f4c',.26,.71,.39,.24,true),oval('#9ab874',.34,.74,.20,.14,true),
    plate('#d9d3ae',[[.37,.75],[.69,.71],[.96,.80],[1.19,.74],[1.45,.54],[1.34,.85],[1.09,1.03],[.76,1.08],[.50,.98]],true),
    seam('#f4ebc8',.074,[[.51,.86],[.79,.89],[1.04,.88]],true),
  ]),
  gorgeSutures: garment(.45,.36,.62,-.17,[
    plate('#863f46',[[-1,.57],[-.65,.63],[-.32,.48],[-.03,.63],[.37,.53],[.78,.66],[.60,.95],[.19,1.08],[-.26,.98],[-.64,1.07],[-.93,.89]]),
    seam('#da8571',.07,[[-.82,.78],[-.52,.86],[-.13,.71],[.18,.87],[.55,.76]]),
    ...[-.62,-.24,.17,.48].map(x=>plate('#c4b295',[[x-.11,.54],[x+.04,.51],[x+.15,.79],[x+.04,.97],[x-.03,.87],[x+.015,.77]])),
  ]),
  ashStreamers: garment(.45,.21,.71,-.36,[
    plate('#9c7b70',[[.16,.55],[-.13,.85],[-.67,.90],[-1.23,1.16],[-1.82,1.11],[-1.43,.98],[-1.64,.84],[-.98,.83],[-.50,.62]],true),
    seam('#e0b88c',.087,[[-.05,.65],[-.45,.78],[-1.02,.86],[-1.40,1.01]],true),
    oval('#695052',.09,.65,.20,.13,true),
  ]),
  frostBellows: garment(.43,.42,.26,.19,[
    plate('#7094a9',[[.76,.40],[.72,.89],[.39,1.14],[.20,1.02],[.03,1.13],[-.24,.94],[-.45,.61],[-.14,.46]],true),
    ...[-.16,.09,.34].map(x=>seam('#d6e9e7',.105,[[x,.52],[x+.16,.77],[x+.24,.98]],true)),
    oval('#506c80',.49,.55,.16,.10,true),
  ]),
  deepKeels: garment(.52,.25,.53,-.17,[
    plate('#45667c',[[.42,.60],[.59,.74],[.25,.87],[-.04,.85],[-.39,1.02],[-1.04,1.18],[-1.65,1.34],[-1.38,1.02],[-.91,.77],[-.50,.70]],true),
    seam('#bcdee0',.095,[[.27,.73],[-.10,.80],[-.43,.95],[-1.33,1.20]],true),
    seam('#769dad',.068,[[-.64,.88],[-.90,.98],[-1.11,1.08]],true),
  ]),
  griefMasks: garment(.49,.34,.23,.34,[
    plate('#c9c4bc',[[.47,.60],[.82,.61],[1.16,.77],[1.25,.99],[1.10,1.12],[.99,1.33],[.79,1.20],[.53,1.18],[.35,1.02]],true),
    seam('#615569',.09,[[.66,.76],[.85,.82],[.97,.81]],true),
    oval('#4e4055',.84,1.03,.16,.125,true),oval('#ded8c8',.56,.86,.084,.07,true),
  ]),
};

export function empowermentPart(kind:keyof typeof EMPOWERMENT_PARTS){
  return {kind,unfold:EMPOWERMENT_PARTS[kind].unfold};
}
