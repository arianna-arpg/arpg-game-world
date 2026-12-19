import type { EncounterOmenArt, WardOmen } from '../../data/encounterOmens';
import type { EffectVoiceFlash } from './effectVoice';
import { paintCampaignDevice } from './campaignStandard';

type Brush = CanvasRenderingContext2D;
type Point = readonly [number, number];
const ink = '#292329', gold = '#d2a552', ivory = '#f6e3b5', copper = '#aa724a';
function ease(t: number, a: number, b: number) {
  const x = Math.max(0, Math.min(1, (t - a) / (b - a)));
  return x * x * (3 - 2 * x);
}
function path(c: Brush, points: readonly Point[], dye: string, width: number, fill = false) {
  c.beginPath();
  c.moveTo(...points[0]);
  for (let i=1; i<points.length; i++) c.lineTo(...points[i]);
  if (fill) {
    c.closePath();
    c.fillStyle = dye;
    c.fill();
  }
  c.lineWidth = width;
  c.strokeStyle = fill ? ink : dye;
  c.stroke();
}
function plate(c: Brush, p: readonly Point[], dye: string) { path(c, p, dye, 1.15, true); }
function oval(c: Brush, x: number, y: number, rx: number, ry: number, dye: string) {
  c.beginPath();
  c.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
  c.fillStyle = dye;
  c.fill();
  c.lineWidth = 1.15;
  c.strokeStyle = ink;
  c.stroke();
}
function sceptre(c: Brush, t: number, f: EffectVoiceFlash) {
  const split = ease(t,.18,.51), fall = ease(t,.27,.80);
  c.save();
  c.translate(-6.8*split,6.5*fall);
  c.rotate(-.35+1.66*fall);
  plate(c,[[-2.2,2],[0,-1],[2.2,2],[2.2,19],[-2.2,19]],copper);
  path(c,[[-3,10],[3,10]],gold,2);
  c.restore();
  c.save();
  c.translate(6.8*split,8*fall);
  c.rotate(-.35+1.44*fall);
  plate(c,[[-2,0],[0,-3],[2,0],[2,-12],[-2,-12]],gold);
  plate(c,[[-9,-14],[-8,-20],[-4,-16],[0,-22],[4,-16],[8,-20],[8,-14],[4,-10],[-4,-10]],gold);
  plate(c,[[-4,-10],[5,-10],[7,1],[2,-1],[-3,1]],f.companyDevices?.[0]?.color ?? f.color);
  const device = f.companyDevices?.[0];
  if (device?.crest) {
    c.save(); c.translate(1,-6); c.scale(.42,.42);
    paintCampaignDevice(c,device.crest,device.color); c.restore();
  }
  c.restore();
  const chips = Math.sin(Math.PI*ease(t,.20,.62));
  if (chips > .01) {
    c.save(); c.globalAlpha*=chips;
    for (const s of [-1,1]) path(c,[[s*4*split,2+fall*4],[s*(4*split+2.2),fall*7]],ivory,1.3);
    c.restore();
  }
}
function brood(c: Brush, t: number) {
  const open = ease(t,.08,.45), fly = ease(t,.15,.76);
  for (const side of [-1,1]) {
    c.save(); c.translate(side*(2+4*open),3); c.rotate(side*.40*open);
    plate(c,[[0,-10],[side*7,-6],[side*9,0],[side*6,8],[0,11],[side*2,4],[0,1],[side*2,-3]],'#768147');
    path(c,[[side*3,-6],[side*5,0],[side*3,6]],'#d1cc7c',1.5); c.restore();
  }
  for (let i=0;i<3;i++) {
    const k = ease(t,.17+i*.055,.32+i*.055);
    if (!k) continue;
    c.save(); c.globalAlpha*=k;
    const side=i-1;
    c.translate(side*(3+22*fly)+Math.sin(t*13+i)*2.4*fly,-2-(i===1?26:15)*fly+Math.sin(t*15+i)*2*fly);
    c.rotate(side*.5);
    const wing=2+1.7*Math.sin(t*67+i);
    oval(c,-3.4,-1,3.6,wing,'#d5e9c0'); oval(c,3.4,-1,3.6,wing,'#d5e9c0');
    oval(c,0,1,2.1,3.8,'#8d9d4c'); path(c,[[-1.5,1],[1.6,1]],ink,1.1); c.restore();
  }
}
function repose(c: Brush,t: number) {
  const part=ease(t,.11,.66), lift=ease(t,.28,.70);
  for (const s of [-1,1]) {
    c.save(); c.translate(s*(3+8*part),-4*part);
    plate(c,[[0,-12],[s*5,-9],[s*8,5],[s*7,12],[s*3,9],[0,12],[-s*2,-3]],'#9786aa');
    path(c,[[s*3,-6],[s*5,4],[s*4,8]],'#e1d7e9',1.25); c.restore();
  }
  c.save(); c.translate(0,2*lift);
  c.beginPath(); c.moveTo(-5,1); c.lineTo(-5,-5);
  c.bezierCurveTo(-5,-15-3*lift,6,-14-3*lift,6,-6-6*lift);
  c.strokeStyle=ink; c.lineWidth=4.4; c.stroke(); c.strokeStyle=ivory; c.lineWidth=2.4; c.stroke();
  plate(c,[[-7,0],[6,0],[7,9],[0,13],[-7,9]],'#bea46b');
  oval(c,0,4,1.4,1.5,ink); path(c,[[0,4],[0,8]],ink,1.4); c.restore();
}
function observer(c: Brush,t: number,close: boolean) {
  const aperture=close?1-ease(t,.15,.83):ease(t,.05,.48);
  const reach=close?1-ease(t,.08,.82):ease(t,.08,.50);
  for (let i=0;i<6;i++) {
    c.save(); c.rotate(i*Math.PI/3+.12);
    c.beginPath(); c.moveTo(4,0); c.bezierCurveTo(10+3*reach,-7*reach,13+3*reach,6*reach,5+19*reach,-3*reach);
    c.strokeStyle=ink; c.lineWidth=3.2; c.stroke();
    c.strokeStyle=close?'#759e65':'#9ab967'; c.lineWidth=1.6; c.stroke(); c.restore();
  }
  const h=.5+8*aperture, w=close?5+10*aperture:14;
  c.beginPath(); c.moveTo(-w,0); c.quadraticCurveTo(0,-2*h,w,0); c.quadraticCurveTo(0,2*h,-w,0);
  c.fillStyle='#d6d99d'; c.fill(); c.strokeStyle='#4a3c52'; c.lineWidth=2.1; c.stroke();
  c.save(); c.clip(); const x=close?0:-4+7*ease(t,.42,.73);
  oval(c,x,0,5.1,7.3,'#80a660'); oval(c,x+.3,0,1.9,5.8,ink); oval(c,x-1.1,-2,1,1,'#eff5c8'); c.restore();
}
function rite(c: Brush,t: number,r: number) {
  const points: Point[]=[];
  for (let i=0;i<6;i++) {
    const a=-Math.PI/2+(i*2%5)*Math.PI*2/5;
    points.push([r*Math.cos(a),r*Math.sin(a)]);
  }
  for (let i=0;i<5;i++) {
    const k=ease(t,.055+i*.075,.22+i*.075);
    if (!k) continue;
    const a=points[i], b=points[i+1], end:Point=[a[0]+(b[0]-a[0])*k,a[1]+(b[1]-a[1])*k];
    path(c,[a,end],'#58384e',2.7); path(c,[a,end],'#e5a0c3',1.1);
    const y=a[1], x=a[0]; oval(c,x,y,2.8,1.5,copper);
    plate(c,[[x-1.5,y-.5],[x-1.1,y-3],[x+1,y-6-k],[x+1.5,y-1]],'#f4d09b');
  }
}
function crystal(c: Brush,t: number, footprint: number) {
  // Grow from the near edge of the impact bed. The pale Court can otherwise
  // hide a thin shard against its similarly coloured heart.
  c.translate(-footprint*.60,footprint*.72);
  const land=ease(t,.07,.41), grow=ease(t,.36,.80), impact=Math.sin(Math.PI*ease(t,.32,.63));
  c.save(); c.translate(21*(1-land),-34*(1-land)); c.rotate(.44*(1-land));
  if (land<1) path(c,[[.8,-2],[4,-12],[6,-21]],'#d9edf5',1.4);
  for(const [x,a,h] of [[0,.10,20],[-4,-.68,15],[5,.70,13]]) {
    c.save(); c.translate(x*grow,5); c.rotate(a*grow);
    const top=h*(x===0?.65+.35*grow:grow);
    plate(c,[[-4.5,0],[-3.8,-top*.70],[0,-top-2],[4.4,-top*.63],[3.4,0]],'#397584');
    plate(c,[[0,-top-2],[4.4,-top*.63],[3.4,0],[.5,0],[1.5,-top*.5]],'#b5e8e7');
    path(c,[[-3.8,-top*.70],[0,-top-2],[1.5,-top*.5]],'#e7ffed',1.2); c.restore();
  }
  c.restore();
  for(const s of [-1,1]) { c.save(); c.globalAlpha*=impact;
    path(c,[[s*6,6],[s*(10+4*impact),5],[s*(14+4*impact),7]],'#c5a983',1.4); c.restore(); }
}
function tomb(c: Brush,t: number) {
  const clear=ease(t,.10,.75);
  plate(c,[[-10,-10],[-6,-15],[6,-15],[10,-10],[9,10],[5,14],[-5,14],[-9,10]],'#a88255');
  plate(c,[[-6,-9],[-3,-12],[4,-12],[7,-9],[6,10],[-6,10]],'#434e50');
  oval(c,0,-5,2.5,3.3,'#ebcc85');
  path(c,[[-3,6],[0,-1],[3,6]],'#dcaf67',1.7);
  for(const s of [-1,1]) {
    c.save(); c.translate(s*9*clear,5*clear); c.globalAlpha*=1-clear;
    plate(c,[[0,-11],[s*8,-9],[s*10,8],[s*5,12],[0,10]],'#b59868'); c.restore();
  }
}
function talisman(c: Brush,t: number,kind: WardOmen) {
  c.rotate(.52*Math.sin(9*t)*(1-ease(t,.15,.85)));
  path(c,[[-7,-16],[0,-6],[7,-16]],copper,1.7);
  plate(c,[[-6,-3],[6,-3],[8,3],[5,11],[0,14],[-5,11],[-8,3]],'#b4aa86');
  path(c,[[-6,3],[5,3]],gold,2.3);
  if(kind==='jackal') plate(c,[[-6,-4],[-7,-15],[-3,-10],[2,-10],[5,-15],[5,-7],[9,-6],[4,-3]],'#9c854d');
  if(kind==='falcon') {plate(c,[[-6,-4],[-6,-9],[-2,-13],[4,-11],[7,-9],[10,-7],[7,-4],[6,-7],[1,-4]],'#d5a85d');oval(c,3,-9,.9,1,ink);}
  if(kind==='ape') {oval(c,-5,-8,3,3,'#b88759');oval(c,5,-8,3,3,'#b88759');oval(c,0,-8,5,6,'#ca9d69');oval(c,0,-6,3.3,2.7,'#e2bd89');}
  if(kind==='vizier') {plate(c,[[-7,-4],[-6,-12],[-3,-16],[0,-11],[3,-16],[6,-12],[7,-4],[3,-6],[0,-2],[-3,-6]],'#597c80');path(c,[[-4,-10],[0,-8],[4,-10]],gold,1.5);}
  if(kind==='jar') oval(c,0,-5,5,2.8,gold);
}
export function paintEncounterOmen(c: Brush,f: EffectVoiceFlash,t: number,art: EncounterOmenArt) {
  c.save(); c.translate(f.pos.x,f.pos.y);
  c.lineCap='round'; c.lineJoin='round'; c.globalAlpha*=(f.omenAlpha ?? 1)*ease(t,0,.13)*(1-ease(t,.77,1));
  if (art.distant && f.chartBearing!==undefined) {
    c.save(); c.rotate(f.chartBearing);
    const x=21+2*ease(t,.13,.58);
    plate(c,[[x-3,-2.8],[x+4,0],[x-3,2.8],[x-1,0]],'#e6d5ae'); c.restore();
  }
  switch(art.beat) {
    case 'sceptre': sceptre(c,t,f); break;
    case 'brood': brood(c,t); break;
    case 'repose': repose(c,t); break;
    case 'gaze': case 'recoil': observer(c,t,art.beat==='recoil'); break;
    case 'rite': c.rotate(art.distant?0:f.facing??0); rite(c,t,art.distant?14:f.radius); break;
    case 'star': crystal(c,t,art.distant ? 0 : Math.min(f.radius,22)); break;
    case 'tomb': tomb(c,t); break;
    default: talisman(c,t,art.beat);
  }
  c.restore();
}
