import type { CampaignCrest } from '../../data/campaignArt';
import { paintCampaignDevice } from './campaignStandard';
import type { GrudgeSign, MaskCut, SagaArt, SagaDeedSign } from '../../data/sagaArt';
import type { EffectVoiceFlash } from './effectVoice';

type Brush = CanvasRenderingContext2D;
type Point = [number, number];
const ink = '#302630', brass = '#d4a664', ivory = '#f3dec0', shadow = '#ad8e82';
const silk = '#8d5160', parchment = '#d6bf97';

function ease(t: number, lo: number, hi: number): number {
  const u = Math.max(0, Math.min(1, (t - lo) / (hi - lo)));
  return u * u * (3 - 2 * u);
}
function path(c: Brush, points: Point[]): void {
  c.beginPath();
  c.moveTo(...points[0]);
  for (let i = 1; i < points.length; i++) c.lineTo(...points[i]);
}
function plate(c: Brush, points: Point[], fill: string, rim = ink): void {
  path(c, points); c.closePath(); c.fillStyle = fill; c.fill();
  c.strokeStyle = rim; c.lineWidth = .95; c.stroke();
}
function line(c: Brush, points: Point[], color: string, width = 1.2): void {
  path(c, points); c.strokeStyle = color; c.lineWidth = width; c.stroke();
}
function curve(c: Brush, start: Point, a: Point, b: Point, end: Point, color: string, width: number): void {
  c.beginPath(); c.moveTo(...start); c.bezierCurveTo(...a, ...b, ...end);
  c.strokeStyle = color; c.lineWidth = width; c.stroke();
}
function oval(c: Brush, x: number, y: number, w: number, h: number, fill: string): void {
  c.beginPath(); c.ellipse(x, y, w, h, 0, 0, Math.PI * 2);
  c.fillStyle = fill; c.fill(); c.strokeStyle = ink; c.lineWidth = 1; c.stroke();
}

// Each casting shares the same brow and eye sockets. Its outer contour records its place in the saga.
function halfMask(c: Brush, cut: MaskCut, tint: string, side: number): void {
  c.save(); c.scale(side, 1);
  if (cut === 'shroud') {
    plate(c, [[0,-7],[5,-11],[11,-7],[12,3],[16,12],[9,10],[7,14],[3,6]], '#72516f');
    line(c, [[9,-6],[10,3],[12,9]], tint, 1.6);
  }
  if (cut === 'crown' || cut === 'shroud') {
    plate(c, [[0,-5],[0,-14],[3,-9],[8,-12],[7,-5]], brass);
  }
  if (cut === 'horn') {
    plate(c, [[4,-4],[7,-7],[11,-10],[12,-14],[13,-7],[9,-2],[5,0]], brass);
  }
  if (cut === 'tusk') {
    plate(c, [[4,2],[8,-1],[10,2],[8,8],[5,11],[6,5]], brass);
  }
  plate(c, [[0,-7],[5,-6],[8,-2],[6,4],[3,7],[1,9],[0,6]], ivory);
  plate(c, [[0,-7],[5,-6],[8,-2],[5,-3],[1,-3]], tint);
  plate(c, [[1,-1],[6,-2],[5,1],[2,2]], ink);
  line(c, [[5,3],[3,5],[2,7]], shadow, 1.05);
  c.restore();
}
function face(c: Brush, cut: MaskCut, tint: string, spread: number, tilt = 0): void {
  for (const side of [-1,1]) {
    c.save(); c.translate(side * spread, Math.abs(spread) * .17); c.rotate(side * tilt);
    halfMask(c, cut, tint, side); c.restore();
  }
}
export function wearSagaMask(c: Brush, cut: MaskCut, tint: string, radius: number, t: number): void {
  const fasten = ease(t, .10, .66), stitch = ease(t, .28, .76);
  c.save(); c.lineJoin = 'round'; c.lineCap = 'round';
  c.translate(-radius * .45, radius * .21);
  const scale = Math.min(1.16, Math.max(.83, radius / 18));
  c.scale(scale, scale); c.globalAlpha *= ease(t, 0, .23);
  curve(c, [-7,1], [-9,6], [3,7+3*(1-stitch)], [8,2], '#755248', 2.5);
  c.translate(0, -4 * (1 - fasten));
  face(c, cut, tint, 3.2 * (1 - fasten), .18 * (1 - fasten));
  // Recognition passes through the two eye slits as the halves meet.
  // The settled mask keeps the same inlay after the arrival retires.
  const gaze=ease(t,.42,.73);
  if(gaze>0){
    const flare=Math.sin(Math.PI*gaze);
    for(const s of [-1,1]){
      const x=s*(3.3+3.2*(1-fasten));
      oval(c,x,-.1,1.25*gaze,.62*gaze+1.1*flare,tint);
      oval(c,x,-.3,.65*gaze,.4*gaze+.5*flare,'#fff4bc');
    }
  }
  c.restore();
}
function pursuit(c: Brush, cut: MaskCut, tint: string, t: number, bearing: number, retainer: boolean): void {
  const fall = ease(t,.11,.47), swing = Math.sin((t-.11)*13) * (1-ease(t,.14,.68));
  // The token hangs upright as the blade turns, so the contract and mantle have stable silhouettes.
  c.save(); c.translate(0, 3*(1-fall)); c.rotate(.17*swing);
  if (retainer) {
    curve(c, [-4,-1],[-6,0],[-5,5],[-5,7], brass, 1.6);
    curve(c, [3,-1],[3,1],[5,6],[6,8], brass, 1.6);
    for (const [x,y] of [[-5,8],[6,10]]) {
      oval(c,x,y,4.4,4.8,brass);
      line(c,[[x-1.7,y+1],[x,y-2],[x+1.7,y+1]],'#715443',1.1);
    }
  } else {
    plate(c,[[-3,-2],[3,-2],[6,3],[8,11],[1,9],[-7,11],[-5,3]],silk);
    line(c,[[-2,1],[-3,7]],'#d69393',1);
  }
  c.rotate(bearing + .25*(1-fall));
  plate(c,[[0,-2],[8,-2.5],[17,0],[8,2.5],[0,2]],'#c9c5bd');
  line(c,[[6,0],[14,0]],ivory,.9);
  c.rotate(-bearing - .25*(1-fall));
  c.scale(.64,.64); face(c,cut,tint,0); c.restore();
}
function fate(c: Brush, f: EffectVoiceFlash, cut: MaskCut, t: number, escaped: boolean): void {
  const lift=ease(t,.08,.42), resolve=ease(t,.38,.83);
  // Keep the relic below the loot's native landing and pickup labels.
  c.translate(3, f.radius * .72 + 9);
  if (escaped) {
    // A departing thread extends sideways, clearing the native loot column.
    const drift=16*resolve;
    c.save(); c.globalAlpha*=ease(t,.15,.44)*(1-ease(t,.72,.98));
    curve(c,[-4,6],[0,8],[drift*.45,5-5*resolve],[drift,2-3*resolve],silk,2);
    curve(c,[-5,6],[-2,8],[drift*.4,5-4*resolve],[drift,2-3*resolve],parchment,.7); c.restore();
    c.translate(drift,-5*resolve); c.rotate(-.22*resolve);
    const gather=ease(t,.25,.74);
    for (const s of [-1,1]) {
      const hem=s*(14-10*gather);
      plate(c,[[0,-5],[s*5,-5],[s*8,2],[hem,12+3*lift],[s*4,9],[0,12]],'#795568');
      curve(c,[s*4,-2],[s*10,3],[hem,9],[hem,12+3*lift],silk,1.4);
    }
    c.translate(0,-3*lift); c.scale(1-.35*resolve,1-.27*resolve);
    face(c,cut,f.color,1.4*(1-lift));
    if (gather) {
      c.save(); c.globalAlpha*=gather;
      curve(c,[-6,3],[-3,-1],[2,5],[6,0],brass,1.65); c.restore();
    }
  } else {
    const split=ease(t,.24,.63),settle=ease(t,.48,.87);
    c.translate(0,-3*lift+7*settle);
    line(c,[[-11,2],[-6,4],[-1-4*split,2]],silk,1.7);
    line(c,[[1+4*split,2],[6,4],[12,1]],silk,1.7);
    face(c,cut,f.color,6.2*split,.55*split);
    if (split) {
      c.save();c.globalAlpha*=split;
      plate(c,[[0,1],[2,3],[0,5],[-1,3]],ivory);
      line(c,[[3,5],[5,6]],shadow);c.restore();
    }
  }
}
function pennant(c: Brush, sign: GrudgeSign, crest: CampaignCrest, dye: string, t: number): void {
  const unfurl=ease(t,.02,.41)*(1-.82*ease(t,.80,1)), h=3+17*unfurl;
  c.rotate(-.10); line(c,[[-10,-9],[10,-9]],ink,3); line(c,[[-10,-9],[10,-9]],brass,1.45);
  plate(c,[[-9,-8],[9,-8],[9,h-11],[3,h-8],[0,h-5],[-3,h-8],[-9,h-10]],dye);
  line(c,[[-7,-7],[-7,h-11],[-3,h-10]],parchment,.8);
  c.save();c.globalAlpha*=ease(t,.08,.28);
  c.translate(-9,-9);c.scale(.60,.60);paintCampaignDevice(c,crest,dye);c.restore();
  c.save();c.globalAlpha*=ease(t,.18,.42);c.translate(0,-3+3*unfurl);
  if (sign==='known') {
    const eye=.5+3*ease(t,.26,.62);
    plate(c,[[-6,0],[-2,-eye],[2,-eye],[6,0],[2,eye],[-2,eye]],ivory);
    oval(c,0,0,1.5,eye*.7,ink);
  } else if (sign==='hated') {
    const pierce=ease(t,.23,.59);c.translate(3*(1-pierce),-4*(1-pierce));
    plate(c,[[-6,6],[-2,-1],[0,0],[5,-8],[6,-4],[2,3],[1,1]],'#d78572');
    line(c,[[-5,5],[2,-3]],ivory,.95);
    line(c,[[-5,-2],[-2,-1],[1,2],[4,3]],ink,1.15);
  } else {
    const close=ease(t,.24,.65);
    oval(c,0,1,4.4,4.3,'#56434b');
    oval(c,0,1,1.6,1.7,ivory);
    for (const side of [-1,1]) {
      c.save();c.scale(side,1);c.translate(1.8*(1-close),0);c.rotate(.3*(1-close));
      plate(c,[[2,6],[6,4],[8,-2],[6,-6],[4,-7],[4,-3],[2,-4],[4,0],[4,2],[2,1],[3,4]],brass);
      line(c,[[5,4],[6,1],[6,-2]],ivory,.9);c.restore();
    }
  }
  c.restore();
}
function herald(c: Brush, sign: SagaDeedSign, x: number, y: number, scale: number): void {
  c.save(); c.translate(x,y); c.scale(scale,scale); paintCampaignDevice(c,sign.crest,sign.cloth); c.restore();
}
function ribbon(c: Brush, x: number, length: number, dye: string): void {
  plate(c,[[x-3,1],[x+3,1],[x+4,length],[x,length-2],[x-3,length+1]],dye);
  line(c,[[x-1,3],[x,length-3]],parchment,.75);
}

// The die lifts away. The impressed face and the faction's torn ribbon stay together.
function firstSeal(c: Brush, sign: SagaDeedSign, t: number): void {
  const press=ease(t,.08,.36), lift=ease(t,.39,.68), stamped=ease(t,.31,.47);
  ribbon(c,-3,10+3*press,sign.cloth);
  plate(c,[[-9,-2],[-7,-6],[-3,-5],[0,-7],[7,-5],[9,-1],[8,4],[4,6],[-3,6],[-8,4]],'#a15c58');
  oval(c,0,-.5,6.6,4.8,'#b86d62');
  c.save(); c.globalAlpha*=stamped; c.scale(.65,.58);face(c,sign.mask,sign.tint,0);c.restore();
  c.save();c.globalAlpha*=1-ease(t,.65,.87);
  c.translate(6*(1-press)+8*lift,-12*(1-press)-10*lift);c.rotate(.30*(1-press)+.30*lift);
  plate(c,[[-7,-2],[7,-2],[5,1],[-6,1]],brass);
  plate(c,[[-2,-3],[-3,-7],[-5,-9],[-3,-11],[3,-11],[5,-9],[2,-6],[2,-3]],'#855f49');
  c.restore();
  herald(c,sign,-3,9,.45);
}

// A new rank receives metalwork. At the top rung, a stitch records the new victory.
function reforging(c: Brush, sign: SagaDeedSign, t: number, worn = false): void {
  const lay=ease(t,.05,.4), set=ease(t,.30,.60);
  const tools=worn?ease(t,0,.17)*(1-ease(t,.77,1)):1;
  if(!worn)c.translate(0,2-2*lay);
  c.save(); c.globalAlpha*=tools;
  plate(c,[[-13,-1],[-9,-6],[0,-8],[9,-6],[13,-1],[8,8],[0,11],[-8,8]],'#63494a');
  c.restore();
  if (sign.kind==='temper') {
    face(c,sign.mask,sign.tint,0);
    c.save();c.globalAlpha*=tools;ribbon(c,8,12,sign.cloth);
    const sewn=ease(t,.23,.73);
    for(let i=0;i<3;i++){
      const stitch=ease(sewn,i/3,(i+1)/3);
      if(stitch>0)line(c,[[6,3+i*2.3],[6+4*stitch,3+i*2.3-1.5*stitch]],ivory,1.3);
    }
    const x=12-5*sewn, y=1+6*sewn;
    c.save();c.globalAlpha*=1-ease(t,.74,.91);
    curve(c,[x,y],[17,1],[17,-7+6*sewn],[11,-5+6*sewn],silk,1.6);
    line(c,[[x+3,y-2],[x-1,y+1]],ivory,1.5);c.restore();c.restore();
  } else {
    c.save();c.globalAlpha*=1-set;face(c,sign.oldMask??'notch',sign.oldTint??parchment,0);c.restore();
    c.save();c.globalAlpha*=set;face(c,sign.mask,sign.tint,3*(1-set),.12*(1-set));c.restore();
    c.save(); c.globalAlpha*=tools;
    for (const side of [-1,1]) {
      const lock=ease(t,side<0?.19:.30,side<0?.45:.57), x=side*(15-6*lock);
      plate(c,[[x-2,-3],[x+2,-4],[x+3,2],[x-2,3]],brass);
      line(c,[[x,-2],[x+1,1]],ivory,.85);
    }
    c.restore();
  }
  c.save(); c.globalAlpha*=tools;herald(c,sign,-8,7,.42); c.restore();
}

// The scar crosses the zone seam as evidence of the foe the party left behind.
function scarBook(c: Brush, sign: SagaDeedSign, t: number): void {
  const open=ease(t,.01,.30)*(1-.82*ease(t,.74,.98)), page=3+9*open;
  c.rotate(-.14);
  plate(c,[[-page-3,-8],[-1,-10],[page+2,-8],[page+3,8],[0,10],[-page-3,8]],'#70554a');
  plate(c,[[-page-1,-7],[-1,-8],[0,7],[-page-1,6]],'#c4ae88');
  plate(c,[[0,-8],[page,-6],[page+1,6],[0,7]],'#deceab');
  line(c,[[-1,-7],[0,7]],ink,1);
  c.save();c.globalAlpha*=ease(t,.12,.34);const place=ease(t,.15,.51);
  c.translate(-page*.5-7*(1-place),-.2-7*(1-place));c.rotate(-.5*(1-place));
  plate(c,[[-4,-5],[3,-5],[5,-2],[3,4],[1,3],[-2,5],[-4,2]],sign.cloth);
  herald(c,sign,0,-1,.46);c.restore();
  const draw=ease(t,.26,.63);
  c.save();c.globalAlpha*=open;
  curve(c,[1,4],[5,1],[4,-3],[7,-4],'#8c4b48',1.7);
  c.save();c.globalAlpha*=ease(t,.22,.42)*(1-ease(t,.57,.78));
  curve(c,[-3,2],[-1,7],[4,7-6*draw],[6,-2],silk,1.4);c.restore();
  for(let i=0;i<3;i++){
    const k=ease(draw,i/3,(i+1)/3);
    if(k>0)line(c,[[3+i*.7,1-i*2],[3+i*.7+3*k,1-i*2+k]],'#5c4940',1.1);
  }
  c.restore();
}
// A single notched indenture is broken into matching tallies on the two bodies.
// The hired blade keeps the corded half; the creditor keeps the faction stamp.
function contractTally(c: Brush, sign: SagaDeedSign, t: number): void {
  const keeper=sign.kind==='debtor', shear=ease(t,.16,.48), settle=ease(t,.46,.74);
  c.rotate((keeper?-.14:.20)*settle);
  for(const side of [-1,1]) {
    const kept=keeper?side<0:side>0;
    c.save();c.scale(side,1);
    if(!kept){c.globalAlpha*=1-ease(t,.28,.62);c.translate(7*shear,4*shear);c.rotate(.4*shear);}
    else c.translate(-1.2*settle,0);
    plate(c,[[0,-8],[5,-7],[8,-4],[9,1],[7,6],[3,9],[0,8],[2,4],[-1,1],[2,-3]],kept?brass:'#a28463');
    line(c,[[4,-6],[6,-4],[7,-1]],ivory,1.2);
    for(let i=0;i<3;i++)line(c,[[3,2+i*1.9],[5,1+i*1.9]],'#725044',1.1);
    c.restore();
  }
  c.save();c.globalAlpha*=settle;
  if(keeper){
    curve(c,[-5,-6],[-13,-14],[-2,-15],[-4,-7],silk,2.4);
    ribbon(c,-5,12,sign.cloth);herald(c,sign,-5,9,.4);
  }else{
    c.translate(5,-2);c.scale(.49,.50);face(c,sign.mask,sign.tint,0);
  }c.restore();
}
export function paintSagaDeed(c: Brush, sign: SagaDeedSign, t: number): void {
  c.save();c.lineJoin='round';c.lineCap='round';
  if(sign.kind==='debtor'||sign.kind==='creditor')contractTally(c,sign,t);
  else if(sign.kind==='claim')firstSeal(c,sign,t);
  else if(sign.kind==='scar')scarBook(c,sign,t);
  else reforging(c,sign,t);
  c.restore();
}
export function paintSaga(c: Brush, f: EffectVoiceFlash, t: number, art: SagaArt): void {
  c.save();c.translate(f.pos.x,f.pos.y);c.lineJoin='round';c.lineCap='round';
  const deed=f.sagaDeed;
  if (art.kind==='sagaDeed' && f.arrivalActorId!==undefined && (deed?.kind==='rise'||deed?.kind==='temper')) {
    c.translate(-f.radius-f.radius*.45,f.radius*.21);
    const scale=Math.min(1.16,Math.max(.83,f.radius/18));
    c.scale(scale,scale);curve(c,[-7,1],[-9,6],[3,7],[8,2],'#755248',2.5);
    reforging(c,deed,t,true);
  } else if (art.kind==='sagaMask' && art.beat==='hunter') {
    // An attached, zero-gap witness sits one radius to the right of the body.
    c.translate(-f.radius,0);wearSagaMask(c,art.cut,f.color,f.radius,t);
  } else {
    c.globalAlpha*=ease(t,0,.15)*(1-ease(t,.84,1));
    if (art.kind==='sagaDeed') {
      if (f.sagaDeed) paintSagaDeed(c,f.sagaDeed,t);
    } else if (art.kind==='grudgePennant') pennant(c,art.sign,art.crest,f.color,t);
    else if (art.beat==='self'||art.beat==='hireling') pursuit(c,art.cut,f.color,t,f.chartBearing??0,art.beat==='hireling');
    else fate(c,f,art.cut,t,art.beat==='cheated');
  }
  c.restore();
}
