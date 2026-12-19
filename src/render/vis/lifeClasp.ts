import type { Actor } from '../../engine/actor';
import { type Brush, arc, pale, pi, pose, sides, sin, tau } from './keeperBrush';
import { ease, oval, panel, thread } from './odysseyBrush';
import { gleam, gold, line, night } from './waymarkBrush';

export type ClaspForm='lock'|'mortis'|'drain'|'pact';
type Stamp={form:ClaspForm; high:boolean; since:number; released?:number; last:number};
export type LifeClasp={form:ClaspForm; high?:boolean; close:number; open:number};
const stamps=new WeakMap<Actor,Stamp>();

function formOf(a:Actor):ClaspForm{
  for(const aura of a.activeAuras.values()){
    const d=aura.inst.def.delivery;
    if(d.type!=='aura'||!d.seal)continue;
    if(d.upkeep?.lifeFractionPerSec)return 'drain';
    return d.mode==='duration'?'pact':'mortis';
  }
  return 'lock';
}

/** The line follows the replicated healing cap exactly. Only the little
 * mechanism at the foot of the flask coasts after the cap is gone. */
export function lifeClasp(a:Actor,time?:number):LifeClasp|undefined{
  const locked=a.lifeSealAt!==undefined;
  const high=locked&&a.lifeSealAt!<.39*a.maxLife();
  if(time===undefined){
    stamps.delete(a);
    return locked?{form:formOf(a),high,close:1,open:0}:undefined;
  }
  let s=stamps.get(a);
  if(s&&(time<s.last||time-s.last>1)){stamps.delete(a);s=undefined;}
  if(locked){
    if(!s||s.released!==undefined){
      s={form:formOf(a),high,since:time,last:time};stamps.set(a,s);
    }
    s.last=time;s.high=high;
    return {form:s.form,high,close:ease((time-s.since)/.28),open:0};
  }
  if(!s)return;
  s.released??=time;
  s.last=time;
  const open=ease((time-s.released)/.34);
  if(open>=1){stamps.delete(a);return;}
  return {form:s.form,high:s.high,close:ease((s.released-s.since)/.28),open};
}

export function drawLifeClasp(c:Brush,v:LifeClasp){
  const {form,close,open}=v;
  const u=close*(1-open);
  const sideY=v.high?-1:1;
  pose(c,0,sideY*(23+open*5),0,(.34+.66*close)*(1-open));
  c.lineJoin=c.lineCap='round';
  const edge=form==='pact'?'#fec5ca':gold;
  for(const side of sides){
    pose(c,0,0);c.scale(side,1);
    const pull=(1-u)*6;
    for(let i=0;i<4;i++){
      const x=8+i*5.4+pull,y=sideY*(1-(x*x)/65);
      pose(c,x,y,-sideY*x/36);
      arc(c,0,0,3.5,i%2?1:2,0,tau,night,3.1);
      arc(c,0,0,3.5,i%2?1:2,0,tau,i%2?'#bd783b':edge,1.3);
      c.restore();
    }
    c.restore();
  }
  pose(c,0,-1,-.46*(1-u));
  arc(c,0,-3-3*(1-u),4.4,5,pi,2*pi,night,4.6);
  arc(c,0,-3-3*(1-u),4.4,5,pi,2*pi,pale,2.1);
  for(const s of sides)line(c,s*4.4,-3-3*(1-u),s*4.4,0,edge,2);
  c.restore();
  panel(c,[-8,-3,-5,-5,5,-5,8,-3,7,5,0,9,-7,5],night,edge,1.4);
  if(form==='drain'){
    panel(c,[0,-4,3.5,1,3,4,0,6,-3,4,-3.5,1],'#d72832','#ffb393',.9);
    thread(c,-1,-1,-3,2,-1,3,pale,1);
  }else if(form==='pact'){
    panel(c,[-5,-2,5,-2,3,2,1,3,1,5,3,6,-3,6,-1,5,-1,3,-3,2],'#cc333c',pale,1);
    line(c,-4,-1,4,-1,'#ff858c',1.2);
  }else if(form==='mortis'){
    oval(c,0,0,4.9,4.1,pale);line(c,-2,4,2,4,pale,2.5);
    for(const s of sides)oval(c,s*2.2,.4,1.4,1.5,night,s*.4);
    line(c,0,2,0,3,night,1);
  }else{
    oval(c,0,0,2.3,2.3,edge);line(c,0,1,0,5,edge,2.4);
  }
  if(close>0&&close<1)gleam(c,6,-4,3.6*sin(pi*close),pale);
  c.restore();
}
