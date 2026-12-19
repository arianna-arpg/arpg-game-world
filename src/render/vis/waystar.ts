import type { Waystar } from '../../engine/waystar';
import { FIELD_DEVICES, RETURN_TOKENS } from '../../data/questFieldArt';
import { paintDeedProof } from './vocationDeeds';
import { paintHandInProof, paintQuestToken } from './questField';
import { ease, oval, panel, thread } from './odysseyBrush';

type Brush = CanvasRenderingContext2D;
const night = '#0d1320', gilt = '#d5ab64', ivory = '#fff0c2';
const flash = (t: number, at: number, span: number) => Math.sin(Math.PI * ease((t - at) / span));

function spark(c: Brush, x: number, y: number, r: number, color: string) {
  if (r < .1) return;
  c.save();
  c.translate(x, y);
  c.scale(r, r);
  panel(c, [0,-1.38, .19,-.2, 1,0, .19,.19, 0,1.38, -.19,.19, -1,0, -.19,-.2], color, color, .04);
  c.restore();
}

function proof(c: Brush, r: Waystar, t: number, accent: string) {
  const p = r.proof;
  c.save();
  c.scale(1.53, 1.53);
  if (p?.kind === 'deed') paintDeedProof(c, p.device, t, p.color);
  else if (p?.kind === 'handoff') paintHandInProof(c, p.device, t);
  else if (p) {
    const open = ease((t - .1) / .45);
    if (p.kind === 'memory') {
      // Vapor streams off the commander's proof into the Memory.
      for (const s of [-1, 1]) {
        thread(c, s*4, 11, s*(23-8*open), 0, s*(14-10*open), -13, '#96bfdf', 1.3);
        thread(c, s*3, 11, s*16, 3, s*13, -4, '#dbc9f1', .7);
      }
    } else {
      // A freed keepsake hangs by its two cords.
      for (const s of [-1, 1]) thread(c, s*11,-13, s*9,-6, 0,-5+5*open, gilt, 1.3);
      oval(c,0,2,11,11,'#735330');
      oval(c,0,2,10,10,'#293032');
    }
    c.translate(0, -3 + 5*open);
    c.rotate((1-open)*-.48);
    paintQuestToken(c, p.device, open);
  } else if (r.cargo === 'quest_hammer' || r.cargo === 'quest_trophy') {
    const strike = ease((t-.19)/.24);
    panel(c, [-14,6, 12,6, 8,9, 4,9, 7,13, -8,13, -5,9], '#766064', night);
    thread(c,-12,6,-2,7,11,6,'#ffab55',1.5);
    c.save();
    c.translate(0,-8+6*strike);
    if (r.cargo === 'quest_hammer') {
      c.rotate(-.84+.73*strike);
      thread(c, -10,4, -3,0, 6,-2, '#ac7540', 3.5);
      panel(c, [0,-7, 7,-9, 11,3, 1,6], '#7f9298', night);
      panel(c, [1,3, 10,0, 11,3, 1,6], '#ffe0a0', night, .6);
    } else {
      panel(c, [-9,-7, 1,-9, 8,-6, 6,1, 2,5, -8,8, -2,1], '#bac7c6', night);
      panel(c, [-8,-6, 2,-5, 8,-6, 5,0, -4,0], '#a54f31', night, .8);
      thread(c,-6,-6,1,-2,7,-6,'#ffb967',1.1);
    }
    c.restore();
    for (let i=0; i<7; i++) {
      const f=ease((t-.4-i*.013)/.27);
      spark(c,3+(i-3)*4*f,5-(9+i%3*4)*f,1.8*Math.sin(Math.PI*f),'#ffd073');
    }
  } else {
    // Unillustrated future deeds leave a quill stroke.
    const u=ease((t-.15)/.42);
    thread(c,-11,8,0,4, -11+22*u,8,ivory,1.2);
    c.translate(-11+20*u, 8);
    panel(c,[0,0, 3,-12, 12,-18, 9,-6],accent);
  }
  c.restore();
}

// An outward bearing opens a sight on the objective. The point always
// faces the resolved map bearing, including due east. Never spin it through
// a false heading. The proof sits inside a separate, stationary field.
function lodestar(c: Brush, r: Waystar, t: number, accent: string) {
  const open = ease(t/.24), close = ease((t-.77)/.22);
  const spread = open*(1-close);
  const brass='#ab7342', shadow='#493227';
  c.save();
  c.scale(.68+.32*spread,.68+.32*spread);
  oval(c,0,0,34,34,night);
  oval(c,0,0,32,32,brass);
  oval(c,0,0,30.5,30.5,'#2d2526');
  for (let j=0;j<16;j++) {
    c.save();
    c.rotate(j*Math.PI/8);
    if(j%4===0){
      panel(c,[-3,-29,0,-35-open*2,3,-29,0,-26],gilt,night,.9);
      oval(c,0,-30,1,1,ivory);
    }else thread(c,0,-30,0,-29,0,j%2?-28:-26,gilt,1);
    c.restore();
  }
  // A slit of reflected light catches each engraved sector as the
  // housing unfolds. The actual navigation point stays still.
  for (const side of [-1,1]) {
    c.beginPath();c.arc(0,0,25.5,side*Math.PI/2-spread*1.57,side*Math.PI/2+spread*1.57);
    c.lineWidth=1.35;c.strokeStyle=accent;c.stroke();
  }
  c.save();c.globalAlpha*=spread;
  const size=.85+.06*ease(t/.38);
  c.scale(size,size);proof(c,r,t,accent);c.restore();
  c.rotate(r.bearing!);
  const reach=29+18*ease((t-.08)/.26)-6*close;
  c.globalAlpha*=ease((t-.03)/.13);
  // Long warm tip and a short, recessed counterweight remain different
  // in silhouette even against snow or bright paving.
  c.save();c.translate(reach,0);
  panel(c,[-18,-9,1,0,-18,9,-14,0],'#f49337',night,2.1);
  panel(c,[-15,-6,-1,0,-12,0],ivory,'#fbd282',.55);
  c.restore();
  panel(c,[-27,-4,-36,0,-27,4],shadow,night,1.4);
  spark(c,reach-1,0,4.5*flash(t,.27,.36),ivory);
  c.restore();
}

// The proof travels into the forge. A receipt after hand-in still uses
// the existing book or point tree, so this never signals a premature payout.
function recallCargo(c: Brush,r: Waystar,t:number,accent:string) {
  const fold=ease((t-.26)/.46);
  c.save();
  c.translate(0,-5+9*fold);
  proof(c,r,t,accent);c.restore();
  for(const side of [-1,1]){
    const x=side*(34-13*fold);
    thread(c,x,-18,x+9*side,4,x,11,night,5);
    thread(c,x,-18,x+9*side,4,x,11,gilt,2);
    panel(c,[x-4*side,5,x,16,x+8*side,7],ivory,night,1);
  }
  panel(c,[-27,20,-13,20,0,26,13,20,27,20,26,26,0,34,-26,26],night,gilt,1.4);
  thread(c,-17,24,0,34,17,24,'#ff9b4c',2);
  spark(c,0,28,6*flash(t,.44,.36),ivory);
}

// A book opens around the returning proof. Each chain is read from its
// ledger keys, including chains of different lengths.
function journal(c: Brush, r: Waystar, t: number, accent: string) {
  const open = ease(t/.25), fold = ease((t-.74)/.22);
  c.save();
  c.scale(.38+.62*open-.6*fold, 1);
  for (const side of [-1,1]) {
    c.save();
    c.scale(side,1);
    panel(c,[0,-22, 12,-27, 34,-25, 35,22, 30,25, 14,23, 0,27], '#77402d', night, 2.5);
    panel(c,[0,-21, 12,-26, 32,-24, 32,21, 12,20, 0,25], '#ad8356', gilt, 1);
    panel(c,[0,-20, 10,-24, 30,-23, 29,18, 12,17, 0,22], '#ebd2a0', night, 1);
    panel(c,[0,-19, 12,-23, 27,-21, 26,16, 12,15, 0,20], '#2b2528', '#785538', 1);
    for(const y of [-18, 12]) thread(c,20,y,24,y,24,y+3,accent,1.2);
    c.restore();
  }
  c.restore();
  c.save();
  c.globalAlpha *= open*(1-fold);
  c.translate(0,-3);
  proof(c,r,t,accent);
  c.restore();
  const u=ease((t-.25)/.20);
  if (r.step) {
    const gap = Math.min(13, 45/r.total);
    for (let i=1; i<=r.total; i++) {
      const x=(i-(r.total+1)/2)*gap;
      const lit=i<r.step?1:i===r.step?u:0;
      oval(c,x,23,5,5,night);
      oval(c,x,23,4,4,gilt);
      oval(c,x,23,3,3,'#312023');
      if (lit) oval(c,x,23,3*lit,3*lit,ivory);
      if (i===r.step) spark(c,x,23,8*flash(t,.34,.35),ivory);
    }
  } else {
    c.save();
    c.translate(0,21);
    c.scale(u,u);
    panel(c,[-6,2, 6,2, 5,15, 0,11, -5,15], '#b34a32', night);
    oval(c,0,0,9,9,night);
    oval(c,0,0,8,8,gilt);
    oval(c,0,0,6.5,6.5,'#932e24');
    thread(c,-4,0,-1,4,4,-4,ivory,2);
    c.restore();
  }
}

function tree(c: Brush, r: Waystar, t: number, accent: string) {
  const calling = r.award === 'vocation';
  const light = calling ? gilt : '#88dcff';
  const arrive = ease((t-.23)/.32);
  // Fork from the spending control. Alternating branch tips come alight
  // in sequence, then the earned amount settles into the root.
  for (const s of [-1,1]) {
    for (let i=0; i<3; i++) {
      const u=ease((t-.03-.065*i)/.29);
      const x=s*[31,36,24][i]*u, y=25-(25+14*i)*u;
      const bx=s*(20+i*5)*u;
      thread(c,0,25,bx,24-i*3,x,y,night,5.4);
      thread(c,0,25,bx,24-i*3,x,y,light,1.65);
      oval(c,x,y,5,5,night);
      oval(c,x,y,3.4,3.4,light);
      oval(c,x,y,2.25,2.25,u===1?ivory:'#1f3544');
      spark(c,x,y,8*flash(t,.25+i*.065,.25),ivory);
    }
  }
  c.save();
  c.translate(0,-4);
  if (calling) {
    panel(c,[0,-33, 14,-21, 24,-22, 24,3, 16,18, 0,27, -16,18, -24,3, -24,-22, -14,-21],night,gilt,2);
    for (const s of [-1,1]) thread(c,s*20,-16,s*23,6,s*12,12,accent,2);
  } else {
    oval(c,0,0,24,24,night);
    oval(c,0,0,22.5,22.5,light);
    oval(c,0,0,21,21,'#162437');
  }
  proof(c,r,t,accent);
  c.restore();
  c.save();
  c.globalAlpha *= ease(t/.16);
  c.translate(0,25+5*(1-arrive));
  const label='+'+r.amount;
  c.font='bold 16px Verdana';
  c.textAlign='center';
  const half = Math.min(39, Math.ceil(c.measureText(label).width/2)+6);
  panel(c,[-half-4,0, -half,-10, half,-10, half+4,0, half,10, -half,10],night,light,1.6);
  c.fillStyle=ivory;
  c.fillText(label,0,6,2*half-6);
  c.restore();
}

export function paintWaystar(c: Brush, r: Waystar, progress: number, dx: number, dy: number, reduced: boolean): void {
  const p = r.proof;
  const accent = r.accent ?? (p?.kind === 'deed' ? p.color : p?.kind === 'handoff'
    ? RETURN_TOKENS[p.device].color : p ? FIELD_DEVICES[p.device] : gilt);
  const t = reduced ? .67 : progress;
  const rise = ease(t/.22), land = ease((t-.76)/.24);
  const flight = rise*(1-land);
  c.lineJoin = c.lineCap = 'round';
  c.globalAlpha *= ease(progress/.12)*(1-ease((progress-.8)/.2));
  c.translate(31 * dx * (1-flight), 31 * dy * (1-flight));
  const scale=.42+.68*flight;
  c.scale(scale,scale);
  const bg=c.createRadialGradient(0,0,10,0,0,53);
  bg.addColorStop(0,'#090911ee');
  bg.addColorStop(.52,'#090910cb');
  bg.addColorStop(1,'#09091000');
  c.beginPath();
  c.arc(0,0,53,0,2*Math.PI);
  c.fillStyle=bg;
  c.fill();
  if (r.bearing !== undefined) lodestar(c,r,t,accent);
  else if (r.returning) recallCargo(c,r,t,accent);
  else if (r.award) tree(c,r,t,accent);
  else journal(c,r,t,accent);
}
