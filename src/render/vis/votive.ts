// Short-lived gifts rise out of the stone. Field ornaments stay bolted
// to the runner. Time and membership come from the simulated world.
import type { Shrine, Altar } from '../../engine/world';
import { pose, sides, arc, pale, tau, pi, ramp, type Brush } from './keeperBrush';
import { oval, panel, thread } from './odysseyBrush';
import { line, gleam, drop, gold, night } from './waymarkBrush';

const {sin,cos} = Math;
const steel = '#526175', brass = '#a06937', ivory = '#fff2c3';
export const VOTIVE_VIS = {
  giftHeight: 29, giftScale: 1.05, claimSeconds: .56,
  fieldScale: 1.08, wakeSeconds: .32, sleepSeconds: .46,
};
function light(c:Brush, color:string, size:number, strength:number) {
  c.save();
  c.globalAlpha *= strength;
  const aura=c.createRadialGradient(0,0,1,0,0,size);
  aura.addColorStop(0,color);aura.addColorStop(1,'rgba(14,12,14,0)');
  c.fillStyle=aura;c.fillRect(-size,-size,size*2,size*2);c.restore();
}

function sword(c:Brush, color:string) {
  panel(c,[-2,5,-2,-9,0,-14,2,-9,2,5],color,night,1.5);
  line(c,-1,3,-1,-9,ivory,1.15);
  line(c,0,5,0,11,night,4);line(c,0,5,0,11,brass,2);
  panel(c,[-6,3,0,4,6,3,4,6,-4,6],gold,night,1);
  oval(c,0,11,1.7,1.7,gold);
}

function feather(c:Brush, color:string) {
  panel(c,[-6,8,-6,1,-3,-5,8,-13,8,-6,4,-2,7,-3,5,1,0,4,3,4,0,7],color,night,1.3);
  line(c,-8,11,6,-10,pale,1.4);
  for (let j=0;j<3;j++)line(c,-4+j*2,5-j*3,-4+j*2,1-j*3,pale,.85);
}

function gift(c:Brush, kind:NonNullable<Shrine['def']['relic']>, color:string, t:number) {
  const sway=sin(t*3);
  switch(kind) {
    case 'quill':
      for(let j=0;j<3;j++){
        const k=(j*.33+t*.9)%1;
        pose(c,0,-6+j*5,0,sin(pi*k));
        thread(c,-5,0,-10-6*k,1,-11-7*k,-2,pale,1.2);c.restore();
      }
      pose(c,1,0,.12*sway);feather(c,color);c.restore();break;
    case 'brand':
      for(let j=-2;j<3;j++){
        const h=5+3*sin(t*5+j*2);
        pose(c,j*3,2,.18*j);
        panel(c,[-3,4,-2,-h,0,-h*.6,2,-h-4,3,3],color,'#ff9f55',1);
        c.restore();
      }
      pose(c,0,0,.37+.09*sway);sword(c,pale);c.restore();
      gleam(c,5,-12,1.7+.6*sway,pale);break;
    case 'granite':
      panel(c,[-8,-7,-1,-11,8,-7,7,3,0,11,-7,3],steel,night,2);
      for(const s of sides){
        pose(c,s*(1.5+sway),0);c.scale(s,1);
        panel(c,[.5,-8,8,-11,9,-1,5,6,.5,9],color,night,1.4);
        line(c,1,-6,7,-8,ivory,1.5);line(c,2,4,5,1,steel,1.5);
        c.restore();
      }
      panel(c,[0,-6,3,-3,2,1,0,4,-2,1,-3,-3],night,gold,1);break;
    case 'sheaf':
      for(let j=-1;j<=1;j++){
        pose(c,j*1.7,9,j*(.54+.06*sway));
        c.translate(0,(j===0?-2:0)-1.1*sin(t*3+j*2));
        line(c,0,1,0,-17,night,3);line(c,0,1,0,-17,pale,1.45);
        panel(c,[-4,-13,0,-23,4,-13,0,-15],color,pale,1);
        panel(c,[0,-4,-3,-7,-2,0,0,2,2,0,3,-7],color,night,1);
        c.restore();
      }
      break;
    case 'sprout':
      thread(c,0,11,2+sway,1,0,-7,pale,1.6);
      for(const s of sides){
        pose(c,0,6,s*.1*sway);c.scale(s,1);
        c.beginPath();c.moveTo(0,0);c.quadraticCurveTo(1,-10,12,-11);
        c.quadraticCurveTo(9,1,0,0);c.fillStyle=color;c.fill();
        c.strokeStyle=night;c.lineWidth=1.2;c.stroke();line(c,0,0,8,-8,pale,1);
        c.restore();
      }
      drop(c,0,-10+sway,.55,'#6de4fc');break;
  }
}

export function drawVotiveGift(c:Brush, s:Shrine, time:number, quiet:boolean) {
  if(!s.def.relic)return;
  const fade=s.used ? (s.drunkAt===undefined ? 1 : ramp(time-s.drunkAt,0,VOTIVE_VIS.claimSeconds)) : 0;
  if(fade>=1)return;
  const t=quiet?0:time+s.pos.x*.013+s.pos.y*.023;
  const height=VOTIVE_VIS.giftHeight+(quiet?0:1.7*sin(t*2.7)-14*fade);
  const color=s.def.color;
  pose(c,s.pos.x,s.pos.y-height,0,1-fade);
  c.lineCap=c.lineJoin='round';
  light(c,color,25,.57);
  for(const side of sides){
    for(let i=0;i<3;i++){
      const q=(t*.61+i/3+side*.09+1)%1;
      pose(c,side*(5+sin(q*pi)*7),height-6-q*19,0,sin(q*pi));
      gleam(c,0,0,1.25,color);c.restore();
    }
    if(fade>0&&!quiet){
      for(let j=0;j<5;j++){
        const a=(j-2)*.7,r=9+20*fade;
        gleam(c,side*r*cos(a),r*sin(a),2*sin(fade*pi),j%2?ivory:color);
      }
    }
  }
  const scale=VOTIVE_VIS.giftScale*(quiet?1:1+.24*sin(pi*fade)-.67*fade);
  c.scale(scale,scale);gift(c,s.def.relic,color,t);c.restore();
}

type Field = 'wrath'|'haste'|'bulwark'|'blood'|'storm'|'gilded'|'mending'|'still';
const fieldKinds = new Set<string>(['wrath','haste','bulwark','blood','storm','gilded','mending','still']);
export function votiveKind(al:Altar):Field|undefined {
  const form=al.def.offeringArt;
  return form && fieldKinds.has(form) ? form as Field : undefined;
}

// The altar stays recognisable at rest. Illumination and moving parts
// respond to actual membership, even if only a monster is in the field.
const wakes=new WeakMap<Altar,{at:number;from:number;to:number}>();
export function votiveWake(al:Altar, time:number) {
  const to=al.affected.size?1:0;
  let w=wakes.get(al);
  if(!w||time<w.at){
    w={at:time,from:to,to};wakes.set(al,w);
  }
  const duration=w.to?VOTIVE_VIS.wakeSeconds:VOTIVE_VIS.sleepSeconds;
  const now=w.from+(w.to-w.from)*ramp(time-w.at,0,duration);
  if(to!==w.to)wakes.set(al,{at:time,from:now,to});
  return now;
}
function ornament(c:Brush, kind:Field, al:Altar, t:number, power:number, quiet:boolean) {
  const color=al.def.color, wave=sin(t*3), swing=quiet?0:power;
  switch(kind){
    case 'wrath':
      for(const s of sides){
        pose(c,s*2,0,s*(.32+.52*power+.06*wave));
        sword(c,color);c.restore();
      }
      gleam(c,0,2,1+power*(1+.4*wave),gold);break;
    case 'haste':
      for(const s of sides){
        pose(c,0,1,-s*(.27+wave*.19+.12*power));c.scale(s,1);
        for(let j=0;j<3;j++){
          const y=j*4;
          panel(c,[0,0,6,y-6,17-j*3,y-7,12-j*3,y-2,5,y-1,0,5],j===0?ivory:color,night,1.2);
        }
        c.restore();
      }
      panel(c,[-3,0,0,-8,3,0,0,8],gold,brass,1.3);break;
    case 'bulwark':
      for(const s of sides){
        pose(c,s*(5-4*power),0);c.scale(s,1);
        panel(c,[-1,-10,10,-7,9,2,5,8,-1,12],steel,night,1.6);
        panel(c,[1,-8,8,-6,7,2,1,9],night,color,1.6);
        line(c,1,-8,8,-6,ivory,1.4);
        c.restore();
      }
      oval(c,0,0,4,4,night);oval(c,0,0,3,3,color);oval(c,-1,-1,1,1,pale);break;
    case 'blood':
      line(c,0,2,0,10,night,5);line(c,0,2,0,10,gold,2.4);
      panel(c,[-7,11,0,8,7,11],gold,night,1.3);
      panel(c,[-10,-4,10,-4,7,2,0,6,-7,2],brass,night,1.6);
      oval(c,0,-4,10,3,gold);oval(c,0,-4,8,2,color);
      for(const s of sides){
        const q=(t*.9+(s===1?.5:0))%1;
        pose(c,s*(12-12*q),-7-7*sin(q*pi),0,sin(q*pi));
        drop(c,0,0,.49,'#ff5160');c.restore();
      }
      drop(c,0,-12+wave,.48,'#ff6871');break;
    case 'storm': {
      const due=quiet||al.boltTimer===undefined?0:1-ramp(al.boltTimer,0,.68);
      for(const s of sides){
        pose(c,0,0);c.scale(s,1);
        panel(c,[4,10,7,-4,12,-10,11,9],steel,night,1.4);
        line(c,11,6,11,-8,color,1.7);
        gleam(c,11,-9,1.5+2*due,pale);c.restore();
      }
      pose(c,0,0,.09*wave);
      panel(c,[1,-14,7,-14,1,-3,6,-3,-5,10,-2,0,-7,0],pale,color,1.45);c.restore();
      line(c,-10,-8,-6,-5,color,1+due);line(c,4,-11,10,-8,color,1+due);
      break;
    }
    case 'gilded':
      for(const s of sides){
        for(let i=0;i<(s===1?5:3);i++){
          const x=s*6,y=8-2.8*i;
          oval(c,x,y,6,2.9,night);oval(c,x,y-1,5.6,2.3,brass);oval(c,x,y-2,5.6,1.9,color);
        }
      }
      pose(c,-3,-8+wave);c.scale(.4+.6*Math.abs(cos(2*t)),1);
      oval(c,0,0,7,7,night);oval(c,0,0,6,6,gold);
      arc(c,0,0,4,4,0,tau,brass,1.3);gleam(c,0,0,2.5,pale);c.restore();break;
    case 'mending': {
      const fill=quiet||!al.def.mend?0:1-(al.mendTimer??al.def.mend.every)/al.def.mend.every;
      const beat=quiet?0:1-ramp(fill,0,.18);
      for(const s of sides){
        pose(c,0,0);c.scale(s,1);
        thread(c,0,9,15,2,9,-8,color,2.2);
        for(let i=0;i<3;i++)oval(c,10-i*i,6-i*4,4,1.8,color,-.68-i*.31);
        c.restore();
      }
      pose(c,0,-3);c.scale(1+.2*beat,1+.2*beat);
      panel(c,[-2,-8,2,-8,2,-2,7,-2,7,2,2,2,2,8,-2,8,-2,2,-7,2,-7,-2,-2,-2],pale,night,1.25);
      c.restore();break;
    }
    case 'still': {
      const phase=(t*.37)%1;
      const angle=pi*ramp(phase,.82,1);
      pose(c,0,0,angle);
      const fall=ramp(phase,0,.8);
      for(const s of sides){
        pose(c,0,0);c.scale(1,s);
        panel(c,[-8,9,0,0,8,9],night,color,1.5);
        const sand=s===1?fall:1-fall;
        panel(c,[-5,8,0,8-sand*6,5,8],pale,color,.7);
        line(c,-9,10,9,10,brass,3);line(c,-9,9,9,9,gold,1);
        c.restore();
      }
      if(phase<.8)line(c,0,0,0,7-5*fall,pale,1.1);
      c.restore();break;
    }
  }
  if(swing>0){
    for(const s of sides){
      const k=(t*.7+(s===1?.5:0))%1;
      pose(c,s*(11+sin(k*pi)*5),11-k*20,0,sin(k*pi)*swing);
      gleam(c,0,0,1.15,color);c.restore();
    }
  }
}

export function drawVotiveAltar(c:Brush, kind:Field, al:Altar, time:number, quiet:boolean, power:number) {
  const t=quiet?.63:time+Math.abs(al.pos.x*.013+al.pos.y*.023);
  const lift=quiet?0:power*3;
  pose(c,al.pos.x,al.pos.y-12);
  c.lineJoin=c.lineCap='round';
  // A foot fitted to the slab and a pair of brass stays anchor the crest.
  panel(c,[-11,1,-7,-3,7,-3,11,1],steel,night,1.4);
  for(const s of sides){
    line(c,6*s,0,4*s,-8-lift,night,4);
    line(c,6*s,0,4*s,-8-lift,brass,2);
    line(c,s,0,8*s,0,gold,1);
  }
  c.translate(0,-12-lift);
  light(c,al.def.color,22+power*7,.34+.34*power);
  c.scale(VOTIVE_VIS.fieldScale,VOTIVE_VIS.fieldScale);
  ornament(c,kind,al,t,power,quiet);
  c.restore();
}
