import type { UnfoldSpec } from '../engine/tellMotion';
import type { GlyphDef, GlyphOp } from '../render/vis/parts';

// Facing is +X. These pieces leave the face and the ground around the actor readable.
const unfold=(openSec:number,closeSec:number,foldedX:number,foldedY:number,pivotX:number):UnfoldSpec=>
  ({openSec,closeSec,foldedX,foldedY,pivotX});

export const WARLORD_PHASE_PARTS = {
  gravemawJaw: { unfold:unfold(.34,.23,.32,.46,.37), ops:[
    {kind:'poly',pts:[[.02,.46],[.24,.81],[.62,.92],[1.08,.81],[1.48,.56],[1.71,.28],[1.29,.42],[.85,.55],[.46,.52],[.21,.36]],mirror:true,color:'#9e8260',outline:true},
    {kind:'path',pts:[[.20,.64],[.57,.76],[1.02,.67],[1.50,.40]],smooth:true,mirror:true,color:'#e2ceb0',wR:.09},
    ...[[.55,.55,.32],[.86,.53,.25],[1.15,.45,.16]].map(([x,y,h]):GlyphOp=>({
      kind:'poly',pts:[[x-.10,y+.08],[x+.15,y+.03],[x+.08,y-h]],mirror:true,color:'#fff0cd',outline:true,
    })),
    {kind:'disc',x:.17,y:.60,rx:.115,ry:.13,mirror:true,color:'#64514b'},
  ]},
  shepherdCrook: { unfold:unfold(.43,.27,.30,.55,-.55), ops:[
    {kind:'path',pts:[[-.78,-.71],[-.18,-.80],[.51,-.87],[.87,-1.02],[1.06,-1.32],[.90,-1.53],[.66,-1.50],[.60,-1.32]],smooth:true,color:'#584e58',wR:.24},
    {kind:'path',pts:[[-.78,-.70],[-.18,-.79],[.53,-.85],[.87,-1.00],[1.03,-1.30],[.89,-1.48],[.68,-1.45],[.64,-1.31]],smooth:true,color:'#e9d9b2',wR:.12},
    {kind:'path',pts:[[.68,-1.38],[.57,-1.21],[.41,-1.14]],color:'#a9b4aa',wR:.077},
    {kind:'poly',pts:[[.43,-1.13],[.45,-1.28],[.29,-1.40],[.20,-1.52],[-.01,-1.24],[.17,-1.23],[.28,-1.13]],color:'#947aab',outline:true},
    {kind:'path',pts:[[.035,-1.25],[.20,-1.46]],color:'#e1cee5',wR:.074},
    {kind:'disc',x:.075,y:-1.45,rx:.072,ry:.072,color:'#efd9a0',outline:true},
  ]},
  bonelordStruts: { unfold:unfold(.42,.29,.26,.61,-.24), ops:[
    {kind:'poly',pts:[[.17,.53],[.32,.74],[.09,.99],[-.33,1.15],[-.49,.99],[-.67,1.24],[-1.05,1.41],[-1.40,1.39],[-1.56,1.23],[-1.12,1.18],[-.77,.99],[-.56,.74],[-.39,.78],[-.08,.65]],mirror:true,color:'#bfa786',outline:true},
    {kind:'path',pts:[[.14,.71],[-.21,.96],[-.40,.97]],mirror:true,color:'#fff2cd',wR:.13},
    {kind:'path',pts:[[-.59,.98],[-.87,1.22],[-1.23,1.29]],mirror:true,color:'#ecdbb6',wR:.10},
    {kind:'disc',x:-.51,y:.91,rx:.17,ry:.16,mirror:true,color:'#716659',outline:true},
    {kind:'disc',x:-.52,y:.90,rx:.08,ry:.08,mirror:true,color:'#e1c594'},
  ]},
  bonelordPipes: { unfold:unfold(.48,.30,.12,.78,-.20), ops:[
    ...[[.12,.62,.21],[-.12,.41,.19],[-.34,.15,.15]].flatMap(([x,y,r],i):GlyphOp[]=>{
      const end=-1.13-i*.21;
      return [
        {kind:'poly',pts:[[x,y-r*.56],[end,y-r],[end-.08,y+r*.61],[x-.26,y+r],[x+.11,y+r*.52]],mirror:true,color:'#c7b89b',outline:true},
        {kind:'disc',x:end,y,rx:r*.62,ry:r,mirror:true,color:'#4a4551',outline:true},
        {kind:'path',pts:[[end+.18,y-r*.44],[x-.28,y-r*.34]],mirror:true,color:'#f9ecc9',wR:.068},
      ];
    }),
    {kind:'path',pts:[[-.45,-.81],[-.36,-.43],[-.29,0],[-.36,.43],[-.45,.81]],color:'#89734d',wR:.13},
  ]},
  patientSinews: { unfold:unfold(.39,.22,.25,.65,.17), ops:[
    {kind:'poly',pts:[[.43,.43],[.13,.78],[-.12,.94],[-.40,.93],[-.68,.77],[-.85,.78],[-1.18,1.06],[-1.55,1.16],[-1.72,1.02],[-1.32,.94],[-.90,.57],[-.63,.51],[-.42,.62],[-.15,.59]],smooth:true,mirror:true,color:'#845953',outline:true},
    {kind:'path',pts:[[.23,.56],[.01,.76],[-.29,.82],[-.64,.61],[-.86,.66],[-1.29,1.02],[-1.57,1.10]],smooth:true,mirror:true,color:'#d2b88b',wR:.095},
    {kind:'path',pts:[[.04,.62],[-.22,.72],[-.44,.70],[-.70,.55],[-.96,.63],[-1.22,.88]],smooth:true,mirror:true,color:'#b1847b',wR:.072},
    {kind:'poly',pts:[[-1.21,.94],[-1.48,.99],[-1.68,.96],[-1.58,1.14],[-1.29,1.08]],mirror:true,color:'#c7c079'},
  ]},
  patientVents: { unfold:unfold(.45,.28,.72,.13,-.17), ops:[
    // Split blister lips open along a ragged seam, with the smaller buds still closed.
    {kind:'poly',pts:[[-.93,.36],[-.72,.75],[-.57,.96],[-.26,1.02],[.02,.85],[.22,.71],[.47,.62],[.68,.38],[.32,.49],[.06,.47],[-.21,.61],[-.40,.52],[-.70,.55]],smooth:true,mirror:true,color:'#965b5d',outline:true},
    {kind:'poly',pts:[[-.79,.55],[-.61,.76],[-.46,.87],[-.28,.81],[-.18,.85],[.005,.73],[.23,.65],[.42,.56],[.12,.58],[-.14,.60],[-.30,.71],[-.48,.65],[-.62,.68]],mirror:true,color:'#492f42'},
    {kind:'path',pts:[[-.67,.73],[-.48,.92],[-.24,.90],[-.10,.81]],smooth:true,mirror:true,color:'#dfa88f',wR:.08},
    {kind:'path',pts:[[-.78,.43],[-.59,.56],[-.40,.52],[-.24,.60]],mirror:true,color:'#ddbf87',wR:.07},
    {kind:'disc',x:.38,y:.53,rx:.19,ry:.125,mirror:true,color:'#ad845e',outline:true},
    {kind:'disc',x:.40,y:.49,rx:.086,ry:.041,mirror:true,color:'#ead09c'},
  ]},
  heartbloomFlutes: { unfold:unfold(.45,.30,.33,.63,-.20), ops:[
    ...[[-.47,-.59,-1.07,-.96],[-.37,.48,-1.06,.78],[.04,.72,-.12,1.34]].flatMap(([x,y,tx,ty]):GlyphOp[]=>[
      {kind:'poly',pts:[[x+.17,y-.09],[x-.10,y+.15],[tx-.29,ty+.16],[tx+.20,ty-.24],[tx+.30,ty-.19]],smooth:true,color:'#a95f47',outline:true},
      {kind:'disc',x:tx,y:ty,rx:.34,ry:.23,color:'#f4c27d',outline:true},
      {kind:'disc',x:tx-.02,y:ty+.025,rx:.22,ry:.125,color:'#83503b'},
      {kind:'disc',x:tx+.065,y:ty-.035,rx:.056,ry:.047,color:'#ffe5a0'},
    ]),
  ]},
  heartbloomRoots: { unfold:unfold(.49,.31,.32,.34,-.31), ops:[
    ...[[-.16,.53,-1.33,1.14],[.30,.44,.19,1.53]].flatMap(([x,y,tx,ty]):GlyphOp[]=>{
      const mid=(x+tx)/2;
      return [
        {kind:'path',pts:[[x,y],[x-.25,y+.23],[mid,ty-.22],[tx,ty]],smooth:true,mirror:true,color:'#5b4d38',wR:.23},
        {kind:'path',pts:[[x,y],[x-.25,y+.23],[mid,ty-.22],[tx,ty]],smooth:true,mirror:true,color:'#bc9b69',wR:.105},
        {kind:'path',pts:[[mid,ty-.22],[mid-.24,ty+.08],[mid-.17,ty+.28]],mirror:true,color:'#b09665',wR:.082},
        {kind:'path',pts:[[tx+.14,ty-.03],[tx-.19,ty-.12],[tx-.31,ty-.05]],mirror:true,color:'#d0b284',wR:.069},
      ];
    }),
  ]},
  matronPinions: { unfold:unfold(.36,.23,.25,.43,-.04), ops:[
    ...[[.03,.44,1.02],[-.26,.51,1.33],[-.47,.44,1.52]].flatMap(([x,y,reach],i):GlyphOp[]=>[
      {kind:'poly',pts:[[x+.21,y],[x-.18,y+.21],[x-.85,reach-.14],[x-1.01,reach+.12],[x-.57,reach+.045],[x-.20,y+.47]],smooth:true,mirror:true,color:['#accbd8','#7fa4bf','#6486a5'][i],outline:true},
      {kind:'path',pts:[[x-.24,y+.30],[x-.56,reach-.04],[x-.89,reach+.065]],mirror:true,color:'#f5f4df',wR:.09},
    ]),
  ]},
  noctarchDiadem: { unfold:unfold(.42,.25,.53,.21,.12), ops:[
    {kind:'poly',pts:[[-.81,-1.06],[-.41,-1.07],[.08,-.85],[.41,-.46],[.57,0],[.41,.46],[.08,.85],[-.41,1.07],[-.81,1.06],[-.36,.82],[.05,.48],[.19,0],[.05,-.48],[-.36,-.82]],smooth:true,color:'#b7bddc',outline:true},
    {kind:'path',pts:[[-.57,.98],[-.16,.84],[.16,.52],[.36,.13]],smooth:true,mirror:true,color:'#fff1d8',wR:.07},
    {kind:'poly',pts:[[-.26,0],[.13,-.31],[.55,-.22],[.76,0],[.55,.22],[.13,.31]],color:'#725f89',outline:true},
    {kind:'poly',pts:[[.03,0],[.22,-.19],[.46,-.15],[.62,0],[.46,.15],[.22,.19]],color:'#37364f'},
    {kind:'disc',x:.30,y:-.08,rx:.070,ry:.053,color:'#f8dec5'},
  ]},
  khaganWindWrap: { unfold:unfold(.34,.25,.10,.69,.33), ops:[
    ...[[.0,.0,0],[-.20,.31,1.9]].flatMap(([dx,dy,phase]):GlyphOp[]=>{
      const sway={ax:.03,ay:.07,freq:4.2,phase};
      return [
        {kind:'poly',pts:[[.32,.52],[-.18,.58+dy],[-.76,.82+dy],[-1.20,.62+dy],[-1.64+dx,.82+dy],[-1.88+dx,.76+dy],[-1.59+dx,.51+dy],[-1.16,.39+dy],[-.69,.55+dy],[-.18,.43+dy]],smooth:true,color:phase?'#ac6344':'#df9d4e',outline:true,sway},
        {kind:'path',pts:[[-.31,.57+dy],[-.75,.67+dy],[-1.18,.49+dy],[-1.55+dx,.64+dy]],smooth:true,color:'#ffe1a2',wR:.073,sway},
      ];
    }),
    {kind:'poly',pts:[[.02,.56],[.27,.33],[.56,.48],[.48,.74],[.20,.80]],color:'#bd673c',outline:true},
  ]},
  broodRattles: { unfold:unfold(.38,.25,.32,.52,.14), ops:[
    ...[[.23,.44,.63],[-.13,.53,.81],[-.53,.48,.94]].flatMap(([x,y,h],i):GlyphOp[]=>[
      {kind:'poly',pts:[[x+.21,y],[x+.10,y+h*.48],[x-.16,y+h],[x-.49,y+h-.07],[x-.37,y+h*.42],[x-.24,y+.12]],mirror:true,color:['#a9643a','#bb7840','#c78c4a'][i],outline:true},
      {kind:'path',pts:[[x+.04,y+.28],[x-.14,y+h*.69],[x-.31,y+h-.14]],mirror:true,color:'#ffe0a0',wR:.093},
    ]),
  ]},
  matriarchScutes: { unfold:unfold(.35,.24,.39,.65,.15), ops:[
    // A broad belly roll tapers into the neck; consecutive scutes follow both turns.
    {kind:'poly',pts:[[-1.43,.51],[-1.08,.78],[-.84,.89],[-.51,.92],[-.24,.77],[-.25,.62],[-.52,.48],[-.68,.17],[-.55,-.16],[-.21,-.35],[.16,-.34],[.46,-.37],[.76,-.53],[.59,-.22],[.32,-.04],[-.02,-.04],[-.22,.07],[-.18,.22],[.09,.40],[.24,.66],[.22,.92],[-.09,1.17],[-.54,1.32],[-1.01,1.19],[-1.29,.95]],
      smooth:true,color:'#477668',outline:true},
    {kind:'path',pts:[[-1.27,.76],[-.93,1.02],[-.55,1.11],[-.20,.99],[.02,.78],[-.03,.60],[-.35,.37]],smooth:true,color:'#a5b38c',wR:.21},
    {kind:'path',pts:[[-.48,.34],[-.51,.09],[-.37,-.11],[-.10,-.22],[.26,-.21],[.52,-.30]],smooth:true,color:'#81a18a',wR:.12},
    ...[[-1.06,.88,-1.13,1.00],[-.84,.97,-.88,1.12],[-.59,1.01,-.59,1.19],[-.37,.99,-.31,1.15],[-.16,.90,-.07,1.03],[-.06,.73,.09,.77],[-.17,.52,-.05,.44]].map(([x,y,tx,ty]):GlyphOp=>({
      kind:'path',pts:[[x,y],[(x+tx)/2+.017,(y+ty)/2],[tx,ty]],color:'#eee1b8',wR:.067,
    })),
    ...[[-.52,.19],[-.46,-.013],[-.28,-.15],[-.06,-.22],[.18,-.24],[.39,-.28]].map(([x,y]):GlyphOp=>({
      kind:'poly',pts:[[x-.08,y-.04],[x,y-.08],[x+.085,y-.015],[x+.02,y+.07]],color:'#497766',
    })),
  ]},
  marshalColdSeat: { unfold:unfold(.40,.26,.36,.52,-.35), ops:[
    // A seat back behind the skull, with a gothic lancet between its two ivory uprights.
    {kind:'poly',pts:[[-.36,-.91],[-.87,-.93],[-.70,-.50],[-1.04,0],[-.70,.50],[-.87,.93],[-.36,.91],[-.51,.40],[-.68,0],[-.51,-.40]],color:'#435462',outline:true},
    {kind:'path',pts:[[-.42,.78],[-.61,.45],[-.84,0],[-.61,-.45],[-.42,-.78]],color:'#a4c9c4',wR:.085},
    {kind:'poly',pts:[[-.20,.78],[-.44,1.02],[-.84,1.09],[-1.30,1.19],[-1.52,1.04],[-1.22,.94],[-.84,.93],[-.57,.79]],mirror:true,color:'#d3c7a8',outline:true},
    {kind:'path',pts:[[-.48,.96],[-.84,1.02],[-1.26,1.08]],mirror:true,color:'#fff0cf',wR:.075},
    {kind:'disc',x:-.91,y:1.01,rx:.12,ry:.13,mirror:true,color:'#758185',outline:true},
    {kind:'poly',pts:[[-.80,0],[-1.07,-.17],[-1.42,0],[-1.07,.17]],color:'#accec8',outline:true},
  ]},
  marshalGraveWind: { unfold:unfold(.43,.29,.19,.71,.22), ops:[
    ...[[-.03,.42,1],[-.24,.12,-1],[.16,.34,-1]].flatMap(([root,offset,side],i):GlyphOp[]=>{
      const s=side, y=offset*s,tail=-1.67-i*.13;
      const sway={ax:.035,ay:.055,freq:3.8,phase:i*1.9};
      return [
        {kind:'poly',pts:[[root,y],[-.47,y+s*.04],[-.87,y+s*.33],[-1.30,y+s*.47],[tail,y+s*.32],[tail-.37,y+s*.61],[tail-.11,y+s*.58],[tail-.22,y+s*.75],[-1.30,y+s*.69],[-.86,y+s*.55],[-.41,y+s*.25]],smooth:true,color:i===1?'#716e9d':'#63979e',outline:true,sway},
        {kind:'poly',pts:[[tail-.18,y+s*.54],[tail-.38,y+s*.56],[tail-.56,y+s*.71],[tail-.32,y+s*.65]],color:'#9cc8cb',sway},
        {kind:'path',pts:[[root-.12,y+s*.10],[-.64,y+s*.22],[-1.08,y+s*.49],[-1.47,y+s*.51],[tail-.08,y+s*.42]],smooth:true,color:i===1?'#e5d5f7':'#d9ffed',wR:.085,sway},
      ];
    }),
    {kind:'poly',pts:[[.38,0],[.10,-.23],[-.13,0],[.10,.23]],color:'#6acdc2',outline:true},
  ]},
  amalgamClot: { unfold:unfold(.36,.24,.83,1.35,-.25), ops:[
    ...[[-.65,.89],[-.25,1.09],[.16,.88]].flatMap(([x,h],i):GlyphOp[]=>[
      {kind:'poly',pts:[[x-.39,0],[x-.29,-h*.68],[x-.04,-h],[x+.25,-h*.81],[x+.13,-h*.32],[x+.23,0],[x+.13,h*.32],[x+.25,h*.81],[x-.04,h],[x-.29,h*.68]],color:['#572f39','#68414a','#70404b'][i],outline:true},
      {kind:'path',pts:[[x-.26,-h*.61],[x-.04,-h*.83],[x+.12,-h*.73]],mirror:true,color:'#e6b0a2',wR:.095},
      {kind:'path',pts:[[x-.16,.03],[x-.04,.17],[x+.04,.12]],color:'#b07e78',wR:.065},
    ]),
  ]},
  countessHuntTrain: { unfold:unfold(.30,.23,.24,.84,.26), ops:[
    {kind:'poly',pts:[[.31,.38],[.20,.73],[-.30,.88],[-.80,.92],[-1.71,.84],[-2.04,1.00],[-1.59,.56],[-1.22,.49],[-1.39,.37],[-.66,.42],[-.24,.34]],mirror:true,color:'#51273d',outline:true},
    {kind:'poly',pts:[[.19,.58],[-.23,.77],[-.82,.82],[-1.69,.83],[-1.39,.68],[-.74,.61],[-.29,.53]],mirror:true,color:'#c45162'},
    {kind:'path',pts:[[.15,.65],[-.30,.80],[-.82,.84],[-1.50,.81]],mirror:true,color:'#f2b1a0',wR:.065},
    {kind:'disc',x:.20,y:.50,rx:.13,ry:.12,mirror:true,color:'#e7cc9f',outline:true},
  ]},
  countessBloodGorget: { unfold:unfold(.37,.23,.63,1.38,.08), ops:[
    {kind:'poly',pts:[[-.28,.58],[-.07,.83],[.31,.85],[.68,.61],[.48,.36],[.07,.42]],mirror:true,color:'#8f6656',outline:true},
    {kind:'poly',pts:[[.28,.62],[.56,.70],[.88,.59],[1.15,.41],[1.34,.06],[.98,.28],[.69,.36],[.42,.33]],mirror:true,color:'#f3dfba',outline:true},
    {kind:'path',pts:[[.46,.52],[.80,.47],[1.08,.27]],mirror:true,color:'#fff5db',wR:.09},
    {kind:'poly',pts:[[-.16,0],[.10,-.30],[.48,-.18],[.62,0],[.48,.18],[.10,.30]],color:'#cc9673',outline:true},
    {kind:'poly',pts:[[-.04,0],[.15,-.20],[.41,-.12],[.51,0],[.41,.12],[.15,.20]],color:'#9b224a'},
    {kind:'path',pts:[[.06,0],[.18,-.12],[.32,-.08]],color:'#ffd6d4',wR:.072},
  ]},
  chiefRivetSpurs: { unfold:unfold(.32,.22,.42,.52,-.26), ops:[
    // Short, forward-facing spurs are fixed to the existing pauldrons.
    {kind:'poly',pts:[[-.54,.59],[-.52,.94],[-.29,1.19],[.14,1.25],[.51,1.07],[.58,.83],[.26,.67],[-.13,.55]],mirror:true,color:'#9e4e3c',outline:true},
    {kind:'path',pts:[[-.42,.92],[-.24,1.06],[.11,1.13],[.38,1.03]],mirror:true,color:'#e7a36d',wR:.10},
    {kind:'poly',pts:[[.18,.84],[.46,1.05],[.78,.98],[1.00,.72],[.70,.77],[.39,.70]],mirror:true,color:'#c8b9a2',outline:true},
    {kind:'path',pts:[[.49,.88],[.67,.88],[.87,.78]],mirror:true,color:'#f8e4b5',wR:.077},
    {kind:'disc',x:-.29,y:.78,rx:.105,ry:.105,mirror:true,color:'#ecc482',outline:true},
  ]},
  howlerHackles: { unfold:unfold(.31,.24,.32,.62,.43), ops:[
    {kind:'poly',pts:[[.48,.34],[.22,.72],[-.30,.98],[-.08,.69],[-.75,1.06],[-.55,.71],[-1.17,.85],[-.92,.57],[-1.38,.48],[-.81,.31],[-.11,.35]],mirror:true,color:'#68432e',outline:true},
    {kind:'path',pts:[[.19,.53],[-.22,.72],[-.07,.53],[-.63,.77]],mirror:true,color:'#d9ae6b',wR:.095},
    {kind:'poly',pts:[[.57,.28],[.77,.48],[1.07,.48],[1.44,.22],[1.17,.30],[1.30,.10],[.99,.27],[.85,.22]],mirror:true,color:'#f1e2b9',outline:true},
  ]},
  formicWarJaws: { unfold:unfold(.40,.24,.42,.23,.60), ops:[
    // The ant has a long segmented rear. Keep both cutters on the head.
    {kind:'disc',x:.61,y:.42,rx:.22,ry:.24,mirror:true,color:'#aa7445',outline:true},
    {kind:'poly',pts:[[.51,.38],[.69,.73],[1.12,.95],[1.53,.90],[1.93,.62],[2.04,.27],[1.70,.54],[1.53,.56],[1.59,.37],[1.34,.54],[1.29,.43],[1.10,.60],[.84,.39]],
      mirror:true,color:'#b97936',outline:true},
    {kind:'path',pts:[[.73,.55],[1.13,.81],[1.49,.78],[1.83,.60]],smooth:true,mirror:true,color:'#f2cc83',wR:.10},
  ]},
  sovereignSplitLamp: { unfold:unfold(.44,.27,.64,.16,.30), ops:[
    // Open the shutters around the stolen lamp at +.3 X, keeping the eye line clear.
    {kind:'poly',pts:[[-.76,.24],[-.50,.63],[-.06,.86],[.40,.79],[.71,.57],[.79,.39],[.33,.50],[-.16,.46]],smooth:true,mirror:true,color:'#3f5654',outline:true},
    {kind:'path',pts:[[-.51,.53],[-.13,.71],[.37,.66],[.62,.54]],smooth:true,mirror:true,color:'#8ab7a1',wR:.09},
    {kind:'poly',pts:[[-.71,0],[-.40,-.34],[.02,-.50],[.46,-.42],[.72,-.17],[.79,0],[.72,.17],[.46,.42],[.02,.50],[-.40,.34]],smooth:true,color:'#cedd85',outline:true},
    {kind:'poly',pts:[[-.54,0],[-.27,-.20],[.10,-.33],[.44,-.27],[.66,0],[.44,.27],[.10,.33],[-.27,.20]],smooth:true,color:'#fff8c8'},
    ...[-.27,.07,.38].map((x):GlyphOp=>({kind:'path',pts:[[x,-.27],[x+.07,0],[x,.27]],smooth:true,color:'#77865c',wR:.078})),
  ]},
  balorBloodfire: { unfold:unfold(.36,.23,.83,.16,-.10), ops:[
    // Basalt lips frame a hot split over the torso; the paired veins stop at the wing joints.
    {kind:'poly',pts:[[-.91,.05],[-.56,.28],[-.27,.18],[.04,.39],[.35,.21],[.64,.25],[.48,.04],[.16,.12],[-.07,-.01],[-.41,.11]],mirror:true,color:'#4e2430',outline:true},
    {kind:'poly',pts:[[-.73,0],[-.40,-.07],[-.14,-.04],[.02,-.15],[.19,-.06],[.50,-.09],[.65,0],[.31,.04],[.04,.12],[-.22,.04],[-.42,.10]],color:'#ff9b40'},
    {kind:'path',pts:[[-.55,.04],[-.17,0],[.02,-.07],[.22,0],[.48,-.04]],color:'#fff0ae',wR:.066},
    {kind:'path',pts:[[.13,.13],[-.09,.34],[-.30,.41],[-.17,.56],[-.46,.73],[-.66,1.07]],mirror:true,color:'#71303a',wR:.22},
    {kind:'path',pts:[[.13,.13],[-.09,.34],[-.30,.41],[-.17,.56],[-.46,.73],[-.66,1.07]],mirror:true,color:'#ff9750',wR:.10},
    {kind:'path',pts:[[-.35,.68],[-.61,.69],[-.84,.86]],mirror:true,color:'#f1b767',wR:.072},
  ]},
  amanitaOpenGills: { unfold:unfold(.43,.26,.76,.15,-.12), ops:[
    {kind:'poly',pts:[[.47,.31],[.48,.70],[.23,1.03],[-.09,1.22],[-.51,1.19],[-.82,.99],[-1.02,.64],[-.60,.66],[-.21,.43]],smooth:true,mirror:true,color:'#9a4a43',outline:true},
    {kind:'poly',pts:[[.38,.42],[.34,.71],[.13,.94],[-.15,1.10],[-.48,1.04],[-.79,.89],[-.90,.73],[-.47,.70],[-.16,.52]],smooth:true,mirror:true,color:'#edd49e'},
    ...[[.33,.74],[.10,.94],[-.17,1.04],[-.47,1],[-.73,.88]].map(([x,y]):GlyphOp=>({
      kind:'path',pts:[[-.15,.54],[(x-.15)*.51,.62],[x,y]],smooth:true,mirror:true,color:'#9a7155',wR:.064,
    })),
    {kind:'path',pts:[[.41,.62],[.37,.79],[.23,.94]],smooth:true,mirror:true,color:'#ffebc2',wR:.085},
    ...[[-.94,.90,.066],[-1.15,.65,.087],[-1.24,.90,.048]].map(([x,y,r],i):GlyphOp=>({
      kind:'disc',x,y,rx:r,ry:r*.78,mirror:true,color:'#f5ca78',sway:{ax:.072,ay:.040,freq:2.6,phase:i*1.7},
    })),
  ]},
  khanRedHorn: { unfold:unfold(.34,.22,.47,.64,.23), ops:[
    {kind:'poly',pts:[[-.33,.56],[-.17,.86],[.19,1.12],[.63,1.23],[1.03,1.15],[1.40,.91],[1.65,.48],[1.25,.78],[.85,.88],[.43,.77],[.18,.53]],smooth:true,mirror:true,color:'#913c39',outline:true},
    {kind:'poly',pts:[[.78,1.15],[1.05,1.09],[1.40,.86],[1.65,.48],[1.22,.80],[.99,.87]],smooth:true,mirror:true,color:'#f3d7ad'},
    {kind:'path',pts:[[.23,.94],[.52,1.05],[.80,1.05]],smooth:true,mirror:true,color:'#db7661',wR:.092},
    ...[[.04,.91,.22,.65],[.26,1.05,.40,.77]].flatMap(([x,y,xx,yy]):GlyphOp[]=>[
      {kind:'path',pts:[[x,y],[xx,yy]],mirror:true,color:'#54382d',wR:.19},
      {kind:'path',pts:[[x,y],[xx,yy]],mirror:true,color:'#d3a460',wR:.097},
    ]),
  ]},
  unwornDrillBraces: { unfold:unfold(.31,.23,.18,.79,-.5), ops:[
    {kind:'poly',pts:[[-.66,.55],[-.57,.92],[-.16,1.07],[.46,1.05],[.88,.90],[.99,.53],[.56,.47],[-.07,.61]],mirror:true,color:'#415769',outline:true},
    {kind:'path',pts:[[-.45,.77],[.07,.85],[.59,.78]],mirror:true,color:'#d5a563',wR:.115},
    ...[[-.27,.75],[.05,.77],[.38,.73]].flatMap(([x,y]):GlyphOp[]=>[
      {kind:'poly',pts:[[x-.11,y-.16],[x+.11,y-.21],[x+.21,y+.20],[x-.04,y+.23]],mirror:true,color:'#8096a5',outline:true},
      {kind:'path',pts:[[x+.025,y-.13],[x+.10,y+.14]],mirror:true,color:'#d6e6e4',wR:.062},
    ]),
    {kind:'disc',x:-.51,y:.72,rx:.19,ry:.18,mirror:true,color:'#b78c51',outline:true},
    {kind:'disc',x:-.51,y:.72,rx:.076,ry:.073,mirror:true,color:'#484d55'},
    {kind:'poly',pts:[[.61,.50],[.88,.50],[1.04,.59],[1.02,.83],[.88,.93],[.65,.85]],mirror:true,color:'#bdc9cd',outline:true},
    {kind:'path',pts:[[.72,.57],[.89,.60],[.94,.68]],mirror:true,color:'#f3ece0',wR:.073},
  ]},
} satisfies Record<string,GlyphDef & {unfold:UnfoldSpec}>;

export function warlordPhasePart(kind:keyof typeof WARLORD_PHASE_PARTS){
  return {kind,unfold:WARLORD_PHASE_PARTS[kind].unfold};
}
