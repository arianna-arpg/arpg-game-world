import { mixHex } from '../../core/math';
import type { Mantle, Clutch } from '../mantleView';
import { arc, type Brush, cos, frond, pale, pi, pose, sides, sin } from './keeperBrush';
import { ease, oval, panel, thread } from './odysseyBrush';
import { bead, gleam, gold, line, night, red } from './waymarkBrush';
import { drawThrongEgg } from './retinue';

interface Dye {high:string;mid:string;low:string;ink:string}
function dyes(tone:string):Dye{
  return {high:mixHex(tone,'#fff5d9',.66),mid:mixHex(tone,'#ffe5bd',.12),
    low:mixHex(tone,'#191423',.56),ink:mixHex(tone,'#100e1b',.84)};
}

// One hand of the frame. Pin each root to the bezel, so a two-slot wolf
// and a five-slot Sovereign both finish inside the same published bounds.
function carving(c:Brush,cut:Mantle['cut'],d:Dye,breathe:number,reach:number){
  const {high,mid,low,ink}=d;
  c.scale(reach/38,1);
  if(cut==='plume'||cut==='leaf'||cut==='ember'){
    for(let j=3;j>=0;j--){
      const lift=4+j*4+breathe*(j+1)*.5;
      pose(c,-4-j*3,-3);
      if(cut==='plume'){
        panel(c,[0,1,5,-4,24-j*2,-lift,19-j,-lift+5,12,-lift+6,14,-lift+7,6,0],j%2?mid:low,ink);
        thread(c,2,0,13,-lift*.58,22-j*2,-lift,high,1.35);
      }else if(cut==='leaf'){
        frond(c,19-j*1.5,8,-lift,mid,high);
      }else{
        c.beginPath();c.moveTo(-3,1);c.bezierCurveTo(0,-8,14,-6,8+breathe*2,-lift);
        c.quadraticCurveTo(18,-7,5,0);c.fillStyle=mid;c.fill();c.strokeStyle=ink;c.stroke();
        thread(c,2,0,10,-6,9,-lift*.64,high,2);
      }
      c.restore();
    }
  }else if(cut==='tusk'||cut==='thorn'||cut==='bone'){
    for(let j=0;j<2;j++){
      pose(c,6-12*j,-3);c.scale(1-j*.24,1-j*.28);
      c.beginPath();c.moveTo(-7,2);c.bezierCurveTo(5,-1,14,-6,12,-18);
      c.quadraticCurveTo(6,-10,-5,-8);c.closePath();c.fillStyle=cut==='bone'?'#ddcfad':mid;
      c.fill();c.strokeStyle=ink;c.lineWidth=1.5;c.stroke();
      thread(c,-3,-5,7,-6,11,-16,high,1.4);
      if(cut==='thorn')panel(c,[0,-5,1,-14,5,-7],mid,ink);
      if(cut==='bone')for(let k=0;k<3;k++)line(c,k*2,-7,k*2+2,-3-k,low,1);
      c.restore();
    }
  }else if(cut==='tide'||cut==='silk'){
    for(let j=0;j<3;j++){
      pose(c,8-j*7,-5);
      const a=2*sin(breathe+j);
      thread(c,-15,2,0,-22+a,9,-7,ink,6);
      thread(c,-15,2,0,-22+a,9,-7,j===1?mid:high,3.2);
      if(cut==='tide')arc(c,4,-7,5,4,-.6,pi*.84,mid,2);
      else bead(c,7,-7,2,mid);
      c.restore();
    }
  }else if(cut==='sun'||cut==='star'){
    for(let j=0;j<5;j++){
      pose(c,0,-2,-.8+j*.34);
      panel(c,[-2,0,0,-(j===2?19:13),2,0],j%2?mid:high,ink,.85);c.restore();
    }
    if(cut==='sun')bead(c,0,-5,6,mid);
    else gleam(c,0,-8,5+breathe,high);
  }else if(cut==='shell'||cut==='scale'){
    for(let j=0;j<4;j++){
      pose(c,10-j*7,-4,-.28);
      const h=cut==='scale'?10:14-j*1.7;
      panel(c,[-6,0,-5,-h*.6,2,-h,7,-h*.55,5,1,0,3],j%2?mid:low,ink);
      thread(c,-4,-h*.5,0,-h,4,-h*.72,high,1.4);
      if(cut==='shell')line(c,2,-h,0,1,high,1);
      c.restore();
    }
  }else{
    for(let j=0;j<3;j++){
      const x=10-j*10,h=18-j*3;
      if(cut==='claw'){
        thread(c,x-5,1,x+7,-6,x+3,-h,ink,6);
        thread(c,x-5,1,x+7,-6,x+3,-h,high,3.3);
        line(c,x+3,-h,x+1,-h+6,mid,1.35);
      }else{
        panel(c,[x-7,-2,x+1,-h,x+4,-5,x,-1],mid,ink);
        panel(c,[x-7,-2,x+1,-h,x-2,-4],high,low,.85);
      }
    }
  }
}

function reservoir(c:Brush,m:Mantle,half:number,t:number){
  const left=-half+18,right=half-9,span=right-left;
  const hp=m.hp!,hot=m.danger?red:'#f45c70';
  line(c,left,0,right,0,night,8);line(c,left,0,right,0,'#593243',5);
  if(hp>0){
    line(c,left,0,left+span*hp,0,hot,4.6);
    line(c,left,-1,left+span*hp,-1,'#ffb695',1.1);
  }
  if(m.limit!==undefined){
    const x=left+span*m.limit;
    line(c,x,-4,x,4,night,3);line(c,x,-4,x,4,pale,1);
    panel(c,[x-3,-6,x+3,-6,x,-2],gold,night,.9);
  }
  pose(c,left-8,0);
  const pulse=1+.14*m.wound+(m.danger ? .1 : .035)*sin(t*(m.danger?11:6));
  c.scale(pulse,pulse);
  c.beginPath();c.moveTo(0,6);c.bezierCurveTo(-13,-1,-6,-10,0,-4);c.bezierCurveTo(6,-10,13,-1,0,6);
  c.fillStyle=hot;c.fill();c.strokeStyle=night;c.lineWidth=2.2;c.stroke();c.strokeStyle='#ffdac0';c.lineWidth=.9;c.stroke();
  oval(c,-3,-3,1.6,1,pale);c.restore();
}

// The new skin is a temporary overlay. It never changes the Wardrobe loadout.
// The time rails run towards the centre on expiry. A carried, indefinite
// form has neither a clock nor a second life pool.
export function drawMantle(c:Brush,m:Mantle,t:number){
  const d=dyes(m.tone),a=m.w/2,k=m.open,wide=m.w>=152,half=a-(wide?27:16);
  pose(c,m.x,m.y,0,k);c.lineJoin='round';c.lineCap='round';
  c.beginPath();c.rect(-a,-13,m.w,m.by+m.slot-m.y+3);c.clip();
  const base=m.by-m.y;
  for(let j=0;j<m.count;j++){
    const x=-a+j*m.pitch,w=m.slot;
    const f=ease(k*1.38-Math.abs(j-(m.count-1)/2)/m.count*.69);
    pose(c,x,base,0,f);
    // Colour the rim, never the Art, socket strip or key label.
    c.beginPath();c.roundRect(-1,-1,w+2,w+2,Math.min(6,w/4));
    c.strokeStyle=d.ink;c.lineWidth=4;c.stroke();
    c.strokeStyle=d.mid;c.lineWidth=1.7;c.stroke();
    for(const s of sides){
      const u=s<0?1:w-1;
      // A cut shoulder tapers into each Wardrobe bezel.
      pose(c,u,4);c.scale(-s,1);
      panel(c,[-1,0,2,-3,Math.min(11,w/4),-3,1,0,0,w*.32],d.high,d.low,.5);
      c.restore();
      line(c,u,w-8,u,w-4,d.mid,1.5);
    }
    c.restore();
  }
  if(m.leaving)c.scale(.54+.46*k,1);
  const y=base>22?7:8;
  const wrap=Math.max(1,Math.min(1.25,m.w/175));
  for(const s of sides){
    pose(c,0,y);c.scale(s,1);
    // Suspended on narrow corner uprights when the return Art has a meta button.
    if(!m.leaving){
      thread(c,a-7,-1,a-1,-3,a-1,base-y+5,d.ink,5);
      thread(c,a-7,-1,a-1,-3,a-1,base-y+5,d.mid,2);
      if(base>22){
        // Edge filigree joins the arch to the first and last shoulders.
        // Keep the alternate-action buttons in between uncovered.
        panel(c,[a-14,1,a-2,1,a-2,9,a-5,4],d.low,d.mid,.9);
        bead(c,a-2,(base-y)/2,1.7,d.high);
      }
    }
    line(c,0,0,a-8,0,d.ink,10);
    line(c,0,-2,a-9,-2,d.mid,4);
    line(c,0,0,a-8,0,d.low,4);
    for(let j=0;j<(wide?4:2);j++){
      const x=(j+1)*(a-18)/(wide?5:3);
      panel(c,[x-4,0,x,-4,x+4,0,x,2],d.mid,d.ink,.85);
    }
    pose(c,a-(wide?24:17),0,(1-k)*.52);
    c.scale((wide?1:.71)*wrap*(m.hp===undefined?1:.84),.45+.55*k);
    carving(c,m.cut,d,sin(3*t),38);c.restore();
    c.restore();
  }
  if(m.hp!==undefined){
    pose(c,0,-4,0,k);reservoir(c,m,Math.max(15,half),t);c.restore();
  }else{
    // Paired ridges clasp the upper seam. Each cut has a distinct edge.
    for(const s of sides){
      pose(c,0,y,0,k);c.scale(s,1);
      const len=Math.max(14,half-4);
      panel(c,[0,-2,len*.33,-8,len,-1,len*.5,-2,0,2],d.low,d.mid);
      thread(c,0,-2,len*.2,-8,len*.62,-4,d.high,1.2);
      c.restore();
    }
  }
  const length=Math.max(10,half-3);
  for(const s of sides){
    const f=m.fraction;
    line(c,0,y,s*length,y,d.ink,3.8);
    if(f===undefined)line(c,0,y,s*length,y,d.mid,1.7);
    else if(f>0){
      line(c,0,y,s*length*f,y,f<.2?gold:d.high,2.1);
      bead(c,s*length*f,y,1.7,pale);
    }
  }
  if(m.shift)gleam(c,0,y-1,2.8+.45*sin(t*3),d.high);
  c.restore();
}

export function drawClutch(c:Brush,m:Clutch,t:number){
  pose(c,m.x,m.y+(1-m.open)*3,0,m.open);
  const k=Math.min(m.w/50,1);c.scale(k,k);
  drawThrongEgg(c,0,-3,12,m.count,t);
  const n=Math.min(8,m.count),pitch=Math.min(7,42/n);
  for(let i=0;i<n;i++){
    const x=(i-(n-1)*.5)*pitch,y=11+2*cos(x*.12);
    oval(c,x,y,3.35,3.45,night);
    if(i<Math.round(n*m.room/m.count))bead(c,x,y,2.35,'#b9f69a');
    else arc(c,x,y,2,2,0,pi*2,'#b68468',1);
  }
  c.restore();
}

/** A collectible still needs a physical destination. Leave a quiet husk
 * in the scene and reserve the animated readout for its own Art. */
export function broodFind(c:Brush,x:number,y:number,r:number){
  pose(c,x,y,-.18);const k=r/12;c.scale(k,k);
  oval(c,-1,5,9,3,'#100e1a99');oval(c,0,0,6.4,8.5,night);
  oval(c,0,0,5.4,7.4,'#86984d');oval(c,-1,-1,4,5.7,'#d2df8c');
  oval(c,-2,-3,1.6,2,pale);
  for(const s of sides){pose(c,0,7,-1.57+s*.95);frond(c,10,4,s*2,'#50734d','#a2cf77');c.restore();}
  c.restore();
}
