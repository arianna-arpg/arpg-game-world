import { ORB_POUR, type OrbPour } from '../../engine/feedingCues';
import { ORB_DEFS } from '../../data/orbs';
import { mixHex } from '../../core/math';
import { type Brush, arc, glint, panel, pearl, pose, ramp, sides, thread, tau } from './callingBrush';
import { line } from './waymarkBrush';
import { VITAL_DIAL } from './vitalMaterials';
import type { GuardSector } from './vitalHud';

const ink='#100f1c', ivory='#fff7cc';
const phase=(row:OrbPour)=>1-row.left/ORB_POUR.duration;
const opacity=(q:number)=>ramp(q,0,.15)*(1-ramp(q,.54,1));

/** The glass stays level. Follow the outer bevel, clear of the value, the
 * defensive gauges and the adjacent Art. No independent animation clock. */
export function drawOrbPour(c:Brush,row:OrbPour,x:number,y:number,r:number,
  sectors:readonly GuardSector[],quiet:boolean){
  const time=phase(row),q=quiet ? .44:time;
  const k=Math.sqrt(row.strength),t=ramp(q,0,.62);
  pose(c,x,y,0,opacity(time)*(.63+.37*k));
  c.lineJoin=c.lineCap='round';
  if(row.target==='ward'){
    // Tie off the overflow at the foot of the glass, below both numerals.
    pose(c,0,r*.74);
    const scale=(r/46)*(.62+.38*k);
    c.scale(scale,scale);
    for(const side of sides){
      const x=side*20;
      thread(c,x,-9,x*.7,3,side*(1+9*(1-t)),0,ink,4);
      thread(c,x,-9,x*.7,3,side*(1+9*(1-t)),0,'#9dcfff',2);
      glint(c,side*(1+18*(1-t)),-8*(1-t)*(1-t),2.8,ivory);
    }
    pose(c,0,0,0,ramp(q,0,.28));c.scale(.42+.58*t,.42+.58*t);
    panel(c,[0,-8,7,0,0,8,-7,0],'#4b67a0',ink,3);
    panel(c,[0,-8,7,0,0,8,-7,0],'#4b67a0','#cdeaff',1.4);
    glint(c,0,0,3+3*Math.sin(Math.PI*ramp(q,.27,.9)),'#fff');
    c.restore();c.restore();
  }else if(row.target==='es'){
    const shield=sectors.find(s=>s.id==='es');
    if(shield){
      // Follow the live sector as neighbouring defences appear and disappear.
      // Keep the title above the crown clear even with only one sector.
      const center=Math.min((shield.from+shield.to)/2,-Math.PI*.76);
      const span=Math.min(.26,(shield.to-shield.from)/3.4);
      for(const i of [-1,0,1]){
        const settle=ramp(q,.045*Math.abs(i),.52+.05*Math.abs(i));
        const angle=center+i*span*(1.42-.42*settle);
        const radius=r+VITAL_DIAL.guardRadius+5*(1-settle);
        pose(c,Math.cos(angle)*radius,Math.sin(angle)*radius,angle+Math.PI/2,settle);
        c.scale(span*r/11,(i===0?1:.76)*(.65+.35*k));
        panel(c,[-5,-5,0,-7,5,-5,4,1,0,6,-4,1],'#226078',ink,2.2);
        panel(c,[-4,-4,0,-6,4,-4,3,1,0,4,-3,1],'#4cb2ca','#befbff',1.2);
        panel(c,[0,-5,3,-3,2,0,0,3],'#ddffff','#a3ffff',.5);
        glint(c,0,-4,4*Math.sin(Math.PI*settle),'#fff');
        c.restore();
      }
    }
  }else{
    const life=row.target==='life',bright=life?'#ffb0a0':'#a8efff',tint=life?'#e9424a':'#518bff';
    if(life)c.scale(-1,1);
    const rail=r*.865;
    // A clot of light falls into the ruby. Two streams meet at the sapphire.
    for(const side of sides){
      const from=life?-.98:side*.86,end=life?-.04:0;
      const a=from+(end-from)*t;
      const headX=Math.cos(a)*rail,headY=Math.sin(a)*rail;
      const start=from+(end-from)*ramp(q,.27,.85);
      const trail=life ? side*.045 : 0;
      const lo=Math.min(start,a)+trail,hi=Math.max(start,a)+trail;
      arc(c,0,0,rail,rail,lo,hi,ink,4.4);
      arc(c,0,0,rail,rail,lo,hi,tint,3.1);
      arc(c,0,0,rail,rail,lo,hi,bright,1.35);
      if(life&&side<0)continue;
      pose(c,headX,headY,life?a:0);
      const scale=(.48+k*.56)*(r/46)*(1-.52*ramp(q,.56,.9));
      c.scale(scale,scale);
      if(life){
        c.beginPath();c.moveTo(0,-10);c.bezierCurveTo(2,-4,7,-2,6,3);
        c.bezierCurveTo(4,10,-6,9,-6,2);c.quadraticCurveTo(-6,-1,0,-10);
        c.fillStyle='#c92642';c.fill();c.strokeStyle=ink;c.lineWidth=3.5;c.stroke();
        c.strokeStyle='#ffcdc0';c.lineWidth=1.4;c.stroke();
        pearl(c,1,2,2.7,'#ff7964');
      }else{
        panel(c,[-5,0,0,-8,5,0,0,8],'#456af9',ink,3);
        panel(c,[-5,0,0,-8,5,0,0,8],'#427ad7',bright,1.2);
        panel(c,[0,-6,3,0,0,4],'#e6ffff',bright,.6);
      }
      c.restore();
    }
    glint(c,rail-1,life?-2:0,9*k*Math.sin(Math.PI*ramp(q,.38,.91)),'#fffbd9');
  }
  c.restore();
}

/** A brief pour following the moving charge tile, behind its count corner. */
export function drawOrbKindling(c:Brush,row:OrbPour,x:number,y:number,size:number,quiet:boolean){
  const time=phase(row),q=quiet ? .4:time,t=ramp(q,0,.65);
  const color=ORB_DEFS[row.source]?.color??ivory;
  pose(c,x+size*.30,y+size*.28,0,opacity(time));
  c.scale(size/27,size/27);
  const curl=quiet?1:Math.sin(q*12)*2,h=6+12*Math.sin(t*Math.PI*.8);
  c.beginPath(); c.moveTo(-2,3);
  c.bezierCurveTo(-10,-4,-3,-6,-6,-h*.76);
  c.quadraticCurveTo(-2,-h*.62,0,-h*.42);
  c.quadraticCurveTo(4,-h*.66,curl,-h);
  c.bezierCurveTo(11,-h*.42,7,2,0,3);
  c.fillStyle='#e86825';c.fill();c.strokeStyle=ink;c.lineWidth=3;c.stroke();
  c.strokeStyle=color;c.lineWidth=1.45;c.stroke();
  panel(c,[-3,0,-1,-3,1,-h*.55,3,-2,1,2],ivory,color,.7);
  glint(c,-4,-h-4*t,2*(1-q),color);
  c.restore();
}

/** Slot-local feedback stays clear of keybinds, support rails and counts.
 * A refund still running has a reverse clock. Readiness opens the frame. */
export function drawOrbSlot(c:Brush,row:OrbPour,x:number,y:number,size:number,quiet:boolean,stillCooling:boolean,right=false){
  if(size<16||row.lane==='clock'&&!!row.ready===stillCooling)return;
  const time=phase(row),q=quiet ? .42:time,t=ramp(q,.02,.62);
  const color=ORB_DEFS[row.source]?.color??ivory;
  const bright=/^#[\da-f]{6}$/i.test(color)?mixHex(color,'#fff6cc',.59):ivory;
  pose(c,x,y,0,opacity(time));
  c.scale(size/54,size/54);c.lineCap=c.lineJoin='round';
  if(row.lane==='clock'&&!row.ready){
    pose(c,12,30);
    const end=-tau*t;
    arc(c,0,0,8,8,end,end+5.2,ink,4);
    arc(c,0,0,8,8,end,end+5.2,bright,1.9);
    line(c,0,0,0,-5,ivory,1.6);
    line(c,0,0,4*Math.cos(end),4*Math.sin(end),ivory,1.6);
    c.rotate(end);panel(c,[4,2,8,-5,12,2],bright,ink,1);
    c.restore();
  }else if(row.lane==='clock'){
    for(const side of sides){
      pose(c,27+side*(7+13*t),27);
      c.scale(side,1);
      panel(c,[-5,-7,1,-4,4,-11,4,11,1,4,-5,7,0,0],color,ink,2);
      thread(c,0,-5,6,0,0,5,ivory,1.6);
      glint(c,3,0,5*Math.sin(q*Math.PI),ivory);
      c.restore();
    }
  }else{
    if(right){c.translate(54,0);c.scale(-1,1);}
    const a=1.43*(1-t);
    // Bend a stream of the source material around the charge seal.
    arc(c,9,9,9.6,9.6,-.48,1.98,ink,4.5);
    arc(c,9,9,9.6,9.6,-.48,1.98,color,2.8);
    arc(c,9,9,9.6,9.6,1.9-2.38*t,1.98,bright,1.65);
    const wake=ramp(q,.07,.45)*(1-ramp(q,.49,.83));
    pose(c,0,0,0,wake);
    thread(c,42,7,30,4,19,11,ink,3.4);
    thread(c,42,7,30,4,19,11,bright,1.4);
    c.restore();
    for(let i=2;i>=0;i--){
      const d=ramp(q,.05*i,.6+.06*i),x=39+(10+10*Math.cos(a)-39)*d;
      const y=7-Math.sin(Math.PI*d)*1.5+d*(3+10*Math.sin(a));
      pearl(c,x,y,4.3-i,color);
    }
    glint(c,20,10,7*Math.sin(Math.PI*ramp(q,.36,.88)),ivory);
  }
  c.restore();
}
