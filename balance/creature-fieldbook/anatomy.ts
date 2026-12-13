import type { GlyphDef, GlyphOp, LookDef, PartSpec } from '../../src/render/vis/parts';
import type {FaceRevision} from './face-studies';

// The drawing grid has 100 marks per body radius. All creatures face east.
// Keeping appendages as individual parts lets the game's action pass pose them.
type Point = [number, number];
type Ink = GlyphOp[];
const points = (p: Point[]): Point[] => p.map(([x,y]) => [x/100,y/100]);
function plate(color:string, p:Point[], smooth=false): GlyphOp {
  return {kind:'poly',pts:points(p),color,smooth,outline:true};
}
function seam(color:string, width:number, p:Point[]): GlyphOp {
  return {kind:'path',pts:points(p),color,wR:width/100,smooth:true};
}
function oval(color:string,x:number,y:number,rx:number,ry:number,outline=false): GlyphOp {
  return {kind:'disc',color,x:x/100,y:y/100,rx:rx/100,ry:ry/100,outline};
}
function pair(...ops:Ink): Ink { return ops.map(op=>({...op,mirror:true})); }
const ivory='#eee1b6', charcoal='#302e39';
export const glyphs: Record<string,{ops:Ink}> = {};
function part(name:string,...ops:Ink):PartSpec {
  const kind='fieldbook_'+name;
  if (glyphs[kind]) throw Error('Duplicate anatomy '+name);
  glyphs[kind]={ops};
  return {kind};
}
function joint(p:PartSpec,x:number,y:number,windTurn:number,strikeTurn:number,reach=0):PartSpec {
  return {...p,action:{pivotX:x,pivotY:y,windTurn,strikeTurn,reach}};
}

const mothWing=part('mourning_veil',
  plate('#79708c',[[8,-5],[38,-42],[34,-106],[6,-94],[-20,-108],[-30,-80],[-54,-88],[-49,-54],[-83,-65],[-74,-37],[-99,-26],[-58,-12],[-12,-9]]),
  plate('#ae8caa',[[13,-14],[20,-74],[4,-64],[-24,-79],[-13,-42],[-52,-48],[-32,-21]]),
  plate(ivory,[[12,-28],[20,-48],[11,-63],[1,-55],[-1,-43]],true),
  plate('#e0cb9e',[[-39,-22],[-58,-32],[-63,-27],[-56,-21]],true),
  seam('#514b64',3,[[8,-9],[-6,-33],[-18,-51]]));
const mothBody=part('pall_body',
  plate('#c7b998',[[-48,0],[-29,-9],[10,-13],[27,-7],[30,5],[2,13],[-31,8]],true),
  oval(ivory,15,0,15,14,true),oval('#e8cf9a',32,0,12,10),
  ...pair(oval(charcoal,35,-7,5,4),seam('#c7b998',3,[[38,-2],[52,-10],[60,-20]])));
const moleTorso=part('velvet_mantle',
  oval('#584951',-21,0,65,43,true),oval('#73616b',-33,-5,42,28),
  ...pair(oval('#846d66',-54,-25,13,8,true),seam('#ac8b7d',2,[[-59,-27],[-64,-33]])),
  plate('#665761',[[-5,-37],[33,-32],[68,-13],[81,0],[64,17],[25,32],[-12,23]],true),
  ...pair(oval('#292831',52,-14,4,5)));
const glove=part('thimble_glove',
  plate('#95734e',[[0,0],[2,-23],[16,-34],[42,-39],[57,-28],[51,-7],[36,3],[11,10]],true),
  ...[11,26,41].map(x=>plate('#ebc891',[[x,-24],[x+4,-47],[x+12,-25]])),
  seam('#c39c66',4,[[8,-15],[22,-23],[45,-20]]));
const rosette=part('nose_rosette',...Array.from({length:10},(_,i)=>{
  const a=i*Math.PI/5,x=79,y=0;return seam('#e4a39c',4,[[x,y],[x+9*Math.cos(a),y+10*Math.sin(a)],[x+15*Math.cos(a+.16),y+16*Math.sin(a+.16)]]);
}),oval('#8d515c',79,0,6,5));
const oar=part('reed_oar',seam('#736c76',8,[[0,0],[-5,-18],[-24,-32]]),
  plate('#7fa28c',[[-18,-25],[-23,-42],[-45,-48],[-38,-35],[-27,-27]],true));
const hull=part('coracle_hull',
  plate('#d6b666',[[-109,-5],[-66,-43],[-17,-47],[53,-31],[91,-5],[102,6],[57,36],[-28,46],[-79,30]],true),
  plate('#77967f',[[-93,0],[-49,-34],[8,-35],[63,-21],[82,0],[42,26],[-33,34]],true),
  plate('#486f67',[[-68,1],[-25,-16],[25,-14],[56,0],[5,16],[-34,15]],true),
  seam('#a2ae79',4,[[-85,0],[-3,2],[72,0]]),
  seam('#c6b980',2,[[-51,-4],[-38,-18],[-16,-27]]),seam('#c6b980',2,[[-17,5],[0,18],[24,20]]),oval('#9f9259',76,0,21,15,true),...pair(oval('#e2d69a',81,-10,6,5),oval('#2d3d34',84,-11,3,3)));
const plume=part('wick_plume',
  plate('#994d46',[[4,-2],[-18,-19],[-48,-22],[-80,-16],[-106,-4],[-79,10],[-48,18],[-16,16]],true),
  plate('#bf6851',[[-18,-9],[-48,-16],[-85,-8],[-62,0]],true),
  plate('#edb453',[[-77,-12],[-108,-4],[-90,4],[-78,3]]),
  oval('#ffe3a3',-101,-4,5,3));
const fox=part('barrow_fox',
  ...pair(plate('#68404a',[[-37,-14],[-47,-32],[-30,-35],[-14,-19]]),oval('#633843',20,-21,13,7)),
  plate('#ad5847',[[-64,0],[-41,-24],[4,-22],[26,-17],[50,-24],[84,-9],[107,0],[76,14],[48,22],[10,22],[-29,26]],true),
  plate('#c87852',[[-42,-14],[2,-17],[25,-8],[-4,-7],[-24,0]],true),
  ...pair(plate('#d4a175',[[18,-13],[40,-19],[58,-8],[36,-10],[26,-3]]),plate('#793d3e',[[39,-10],[29,-38],[57,-26],[62,-11]]),plate('#d99871',[[45,-14],[38,-28],[54,-22]]),
  seam(ivory,4,[[59,-12],[74,-8],[93,-4]]),oval('#34232b',68,-12,4,3)),
  oval('#39292f',99,0,6,5));
const fin=part('venom_fan',
  plate('#b05d54',[[-16,-6],[-27,-34],[-58,-69],[-34,-64],[-31,-87],[-8,-73],[5,-99],[23,-72],[40,-84],[34,-38],[15,-8]]),
  ...[[-60,-83],[-35,-99],[5,-112],[43,-95]].map(([x,y])=>plate('#ebc3a0',[[6,-8],[x,y],[12,-10]])),
  seam('#f4cfa8',4,[[-37,-55],[-13,-48],[13,-52],[34,-58]]));
const fish=part('striped_merrow',
  plate('#c78266',[[-109,-23],[-87,-33],[-62,-20],[-45,-3],[-12,-26],[37,-28],[72,-13],[88,0],[65,18],[24,29],[-22,20],[-62,10],[-83,-7]],true),
  plate('#a86159',[[-78,-22],[-106,-44],[-115,-48],[-111,-27],[-119,-17],[-100,-16],[-92,-7]]),
  ...pair(seam('#8e554d',7,[[31,-17],[42,-32],[64,-37],[77,-53]]),seam('#f4cfac',4,[[61,-37],[70,-37],[85,-45]])),
  ...[-30,-8,14,36].map((x,i)=>plate('#884c4d',[[x,-22],[x+9,-24],[x+20,2],[x+9,21-i],[x+2,17],[x+8,1]])),
  ...pair(oval('#f2d8ad',55,-14,10,7),oval('#382d38',60,-14,4,5)),
  seam('#edc698',3,[[64,-1],[77,0],[70,3]]));
const earthLobe=part('earthstar_lobe',
  plate('#9a784f',[[10,-15],[38,-25],[64,-20],[85,-6],[106,-1],[73,14],[44,24],[16,18]],true),
  plate('#d9bb83',[[22,-13],[50,-19],[87,-4],[61,2],[30,13]],true),
  seam('#735443',3,[[26,3],[52,-4],[80,-3]]),
  seam('#aa9664',5,[[64,10],[78,21],[94,17],[99,11]]));
const sac=part('earthstar_sac',oval('#706745',0,0,36,34,true),oval('#aba16b',-2,-4,28,27),
  plate('#c4b881',[[-22,9],[-14,-15],[5,-23],[21,-10],[12,7],[-6,17]]),
  oval('#53513e',7,-5,9,7),oval('#292c26',8,-6,5,4));
const houndLegs=part('courser_stride',...pair(
  seam('#8a523d',8,[[-35,-12],[-49,-37],[-68,-41]]),seam('#b07845',6,[[26,-12],[45,-31],[66,-31]]),
  oval('#e2b66b',65,-31,7,4),oval('#d1a15d',-67,-41,6,4)));
const hound=part('courser_kit',
  seam('#995f42',8,[[-44,-1],[-74,5],[-94,-6],[-104,-22]]),
  plate('#ae683d',[[-57,0],[-37,-21],[-9,-15],[24,-23],[46,-17],[69,-13],[101,-5],[115,0],[95,8],[53,17],[23,22],[-15,14],[-39,21]],true),
  plate('#318783',[[-32,-20],[-6,-17],[9,-23],[11,22],[-14,17],[-27,21]]),
  plate('#e1b758',[[23,-25],[37,-21],[47,-15],[44,17],[36,21],[24,26],[30,0]]),
  ...pair(seam('#e7c777',3,[[-29,-17],[-8,-14],[7,-19]]),plate('#825744',[[35,-23],[51,-17],[48,-3],[39,-6]]),plate('#764737',[[50,-9],[37,-29],[58,-20],[66,-11]]),oval('#332d2e',78,-8,3,3)),
  oval('#4c3432',108,0,6,4));
const pinion=part('ivory_pinion',
  plate('#aaa692',[[2,0],[-22,-8],[-49,-43],[-61,-79],[-85,-109],[-61,-100],[-24,-67],[0,-24]]),
  ...[0,1,2,3,4].map(i=>plate(i%2?ivory:'#c4c7af',[[-6-i*10,-9-i*13],[-15-i*9,-30-i*14],[-31-i*11,-51-i*14],[-24-i*10,-25-i*14]],true)));
const angel=part('opal_surcoat',
  plate('#387975',[[-80,-25],[-48,-31],[17,-28],[43,-20],[46,20],[18,29],[-47,32],[-83,23],[-53,3]]),
  ...pair(plate('#d2c896',[[-47,-25],[7,-26],[13,-15],[-53,-15]]),oval('#e2d7b6',15,-26,17,13,true)),
  oval('#d6ae68',18,0,32,22,true),oval('#eee4cb',35,0,20,18,true),
  plate('#98714a',[[36,-13],[58,-7],[61,2],[42,10],[48,0]]),
  {kind:'ring',x:.29,rx:.33,ry:.29,color:'#efd384',wR:.045});
const spear=part('opal_point',seam('#ab8252',6,[[-45,35],[121,29]]),
  plate('#f3ebcc',[[99,26],[124,18],[150,26],[121,35],[99,32]]),
  oval('#79aaa0',111,28,7,4),oval('#e4d4af',36,33,11,8,true));
const guideFolds:Ink=[
  plate('#676477',[[-97,-29],[-79,-41],[-47,-31],[-10,-35],[22,-27],[52,-15],[65,3],[43,24],[1,32],[-44,26],[-81,37],[-63,14],[-101,11],[-82,-6]]),
  plate('#878394',[[-88,-26],[-48,-32],[7,-23],[20,-12],[-38,-17]],true),
  ...[-18,0,18].map(y=>seam('#9993a3',4,[[-77,y],[-39,y-5],[-9,y]]))
];
const shroud=part('unworn_cowl',...guideFolds,
  oval('#aaa5b4',22,0,31,24,true),plate('#4d495c',[[21,-16],[46,-14],[60,1],[41,14],[20,14],[29,1]],true),
  oval('#d8d4e3',45,-3,3,4));
const lamp=part('guide_lantern',seam('#b5acaf',5,[[2,18],[22,36],[52,43],[74,34]]),
  plate('#887969',[[64,29],[70,18],[84,18],[91,29],[85,41],[71,42]]),
  seam('#d5c39f',2,[[74,21],[76,12],[81,12],[84,21]]),oval('#e8cc8d',78,30,8,9),oval('#fff0c6',78,30,4,5));
const lights=part('guide_lights',...[[-55,-43],[-18,-52],[13,-44]].flatMap(([x,y],i):Ink=>[
  {...oval('#bfd0e4',x,y,6,5),sway:{ay:.04,freq:2,phase:i}},
  {...oval('#f8efdd',x,y,3,3),sway:{ay:.04,freq:2,phase:i}}]));
const legs=part('siege_knuckles',...pair(
  seam('#aa9790',11,[[-29,-13],[-53,-39],[-74,-33],[-88,-45]]),
  seam('#c4ad98',10,[[25,-14],[43,-39],[69,-47]]),
  ...[0,6,12].map(n=>seam(ivory,3,[[63,-46],[77+n,-53+n/2]]))));
const trunk=part('wasted_trunk',
  plate('#9a7370',[[-73,1],[-42,-22],[18,-24],[52,-14],[68,-1],[46,19],[5,23],[-42,19]],true),
  plate('#825e63',[[-58,-1],[-29,-11],[31,-8],[46,0],[24,11],[-26,10]],true),
  ...[-34,-19,-4,11].map(x=>seam('#dec5aa',5,[[x+4,-16],[x,-9],[x+4,0],[x,11],[x+5,16]])),
  oval('#c6b29d',53,0,19,18,true),...pair(oval('#473c3d',59,-10,6,4)));
const bow=part('shoulder_bow',
  ...pair(plate('#dfc9a8',[[12,0],[15,-23],[1,-44],[-25,-66],[-62,-73],[-44,-77],[-7,-68],[20,-45],[35,-20],[33,0]],true)),
  seam('#b38b81',3,[[-54,-73],[-22,0],[-54,73]]),
  seam('#77534d',6,[[-34,0],[69,0]]),plate(ivory,[[48,-4],[72,-9],[94,0],[72,9],[48,4]]));

// mirror on a part draws both copies. Use single mirrored glyphs for anatomy
// that poses together, and rotated left/right joints for the rowing limbs.
function mirrored(p:PartSpec):PartSpec {return {...p,mirror:true};}
export const looks:Record<string,LookDef>={
  fauna_pall_moth:{parts:[joint(mirrored(mothWing),0,0,.15,-.11),mothBody],shadowScale:.55},
  fauna_thimble_mole:{parts:[moleTorso,{...glove,x:.16,y:-.19},joint({...glove,x:.12,y:.38,rot:1.3},.2,.27,.25,-.65),rosette]},
  fauna_ferryleaf_coracle:{parts:[...[-.46,.30].flatMap(x=>[
    joint({...oar,x,y:-.23},x,-.23,-.3,.55),joint({...oar,x,y:.23,rot:Math.PI},x,.23,.3,-.55)]),hull]},
  fauna_candlewick_vixen:{parts:[...[-.62,0,.57].map(rot=>joint({...plume,x:-.49,rot},-.49,0,.2,-.32)),fox]},
  deepsea_lionfish_thorncaller:{parts:[joint(mirrored(fin),0,0,-.13,.14),fish]},
  fungal_earthstar_clasp:{parts:[...Array.from({length:6},(_,i)=>joint({...earthLobe,rot:i*Math.PI/3},0,0,-.09,.19)),sac]},
  empyrean_hound:{parts:[houndLegs,joint(hound,0,0,0,0,.18)]},
  empyrean_opal_lancer:{parts:[mirrored(pinion),angel,joint(spear,.2,.33,-.23,.04,.4)]},
  hush_lantern_guide:{parts:[shroud,joint(lamp,.02,.18,-.25,.4,.13)],live:[lights]},
  marrow_ballista:{parts:[legs,trunk,joint(bow,.12,0,0,0,.28)]}
};

// The Guide has one light beneath the forward edge of its hood.
const guideKind='fieldbook_guide_overhead',guide=looks.hush_lantern_guide;
export const originalFaceGlyphs:Record<string,GlyphDef>={
  [guideKind]:{ops:[...guideFolds,
    plate('#898497',[[-10,0],[-3,-15],[12,-25],[33,-26],[48,-18],[57,-8],[60,0],[57,8],[48,18],[33,26],[12,25],[-3,15]],true),
    plate('#aaa5b4',[[-6,-2],[5,-15],[18,-21],[34,-21],[49,-12],[53,-5],[36,-12],[23,-10],[13,-6]],true),
    plate('#4d495c',[[42,-17],[53,-13],[58,-5],[60,0],[58,5],[53,13],[42,17],[48,8],[50,0],[48,-8]],true),
    seam('#b8b2c2',3,[[-2,1],[12,-3],[27,0],[42,1]]),oval('#d8d4e3',54,0,2.5,3)]}
};
export const originalFaceStudies:Record<string,{revision:FaceRevision;look:LookDef}>={
  hush_lantern_guide:{revision:{focus:[.38,0],parts:{[shroud.kind]:guideKind}},
    look:{...guide,parts:guide.parts.map(p=>p===shroud?{...p,kind:guideKind}:p)}}
};
