import { isFallenSign } from '../../data/odysseyAtlas';
import { paintFallenSign } from './odysseyAtlas';
import { isRiftWake } from '../../data/riftWake';
import { paintRiftWake } from './riftWake';
import { isEscapeWake } from '../../data/escapeWake';
import { paintEscapeWake } from './escapeWake';
import { isAssaultFinish } from '../../data/assaultFinish';
import { paintAssaultFinish } from './assaultFinish';
import { isKeeperFinish } from '../../data/keeperFinish';
import { paintKeeperFinish } from './keeperFinish';
import { isDenReturn } from '../../data/denReturn';
import { paintDenReturn } from './denReturn';
import { isLairFinish } from '../../data/lairFinish';
import { paintLairFinish } from './lairFinish';
import { isPopulationFinish } from '../../data/populationFinish';
import { paintPopulationFinish } from './populationFinish';
import { tornGround } from './worldTears';
import type { FieldFinish } from '../../data/fieldFinish';
import type { EffectVoiceFlash } from './effectVoice';
import { ease, oval, panel, thread } from './odysseyBrush';

type Brush = CanvasRenderingContext2D;
const ramp = (t:number, start:number, end:number) => ease((t-start)/(end-start));
const brass='#b78747', gold='#ffe2a0', iron='#43505b';
const tau=2*Math.PI;
function line(c:Brush, points:number[], color:string, width:number) {
  c.beginPath(); c.moveTo(points[0],points[1]);
  for(let i=2;i<points.length;i+=2)c.lineTo(points[i],points[i+1]);
  c.strokeStyle=color; c.lineWidth=width; c.stroke();
}

// The map and the playfield share screen axes. Spread nearly collinear
// discoveries out along their bearing, without inventing a different route.
function survey(c:Brush,t:number,r:number,circuit:boolean,marks:readonly number[] = []) {
  const tip=-2.9*r, lit=ramp(t,0,.32);
  const pale=circuit?'#dbffe7':'#e9fbff', light=circuit?'#79e9c8':'#92dcff';
  for(const s of [-1,1]){
    const x=s*(circuit?r:3);
    thread(c,x,2,x*.22,tip*.54*lit,0,tip*lit,light,1.6);
    thread(c,x*.85,2,x*.18,tip*.47*lit,0,tip*lit,pale,.7);
  }
  c.save();c.translate(0,tip);
  const u=ramp(t,.13,.70);
  for(let j=0;j<(circuit?2:1);j++){
    c.save();
    if(j)c.scale(-1,1);
    c.scale(1,.72);
    const a=-Math.PI/2+u*(circuit?Math.PI:tau);
    c.globalAlpha*=Math.sin(Math.PI*u);
    c.beginPath();c.moveTo(0,0);c.arc(0,0,57,a-.6,a);c.closePath();
    c.fillStyle=circuit?'rgba(93,234,177,.28)':'rgba(116,196,248,.28)';c.fill();
    line(c,[0,0,58*Math.cos(a),58*Math.sin(a)],pale,1.45);
    c.restore();
  }
  for(let i=0;i<marks.length;i++){
    const a=marks[i], cos=Math.cos(a), sin=Math.sin(a);
    const phase=((a+tau+Math.PI/2)%tau)/tau;
    const start=.14+.39*(circuit?2*Math.min(phase,1-phase):phase);
    const v=ramp(t,start,start+.19);
    if(v<=0)continue;
    let lane=0;
    for(let k=0;k<i;k++)if(Math.cos(a-marks[k])>.965)lane++;
    const length=(53-13*(lane%3))*v;
    const x=cos*length,y=sin*length*.72;
    c.save();c.globalAlpha*=v;
    thread(c,0,0,x*.5,y*.5,x,y,'#122b39',2.6);
    thread(c,0,0,x*.5,y*.5,x,y,light,1);
    const h=3.1+2*Math.sin(Math.PI*v);
    panel(c,[x-h,y,x,y-h*1.42,x+h,y,x,y+h*1.42],pale,'#193942',1.1);
    oval(c,x,y,1.45,1.45,circuit?'#38926b':'#4695bf');
    c.restore();
  }
  c.restore();
}
function freedLey(c:Brush,t:number) {
  const pull=ramp(t,.10,.64), kindle=ramp(t,.28,.90);
  for(let j=0;j<3;j++){
    c.save();c.rotate(j*tau/3-.3);
    const x=16+14*pull;
    thread(c,x,0,x+5,-4-pull*5,x+12,-4,'#9761a8',2.2);
    line(c,[x+2,-3,x,0,x+1,2],'#edbaf4',1.4);
    line(c,[4,-1,10,-1,13,-4,13+12*kindle,-4],'#9af4e0',2.4);
    oval(c,13+12*kindle,-4,2,1.4,'#edfff3');c.restore();
  }
}
function seam(c:Brush,t:number,f:EffectVoiceFlash) {
  // Use the fixture's own broken banks and stable grain while the aperture narrows.
  const close=ramp(t,0,.80),r=f.radius,rot=(f.facing??0)-.38;
  const seed=Math.floor(f.pos.x*13+f.pos.y*7);
  tornGround(c,{x:0,y:0},r*1.30,r*(.055+.425*(1-close)),rot,'#605765',f.color,seed,close>.94);
  c.rotate(rot);
  for(let j=0;j<6;j++){
    const u=ramp(t,j*.04,.77+j*.025),side=j%2?1:-1;
    const x=(j-2.5)*r*.27,y=side*(1-u)*r*.49-Math.sin(u*Math.PI)*5;
    c.save();c.globalAlpha*=Math.sin(u*Math.PI);
    oval(c,x,y,1.8+j%2,1.1,'#c8a8cf',side*.35);c.restore();
  }
}
function fire(c:Brush,t:number,r:number) {
  const rise=ramp(t,.03,.53)*(1-.46*ramp(t,.55,1));
  for(let j=0;j<5;j++){
    const x=(j-2)*r*.25, y=-1.5, h=(16+15*(1-Math.abs(j-2)/3))*rise;
    const sway=Math.sin(t*8+j)*4,w=r*(.15+.05*(j%2));
    c.beginPath();c.moveTo(x-w,y);c.bezierCurveTo(x-w*2,y-h*.45,x+sway,y-h*.55,x+sway+w*.45,y-h);
    c.bezierCurveTo(x+sway+w,y-h*.55,x+w*2,y-h*.28,x+w,y);c.closePath();
    c.fillStyle=['#d96729','#fda444','#ffdf8b','#faba53','#cf5627'][j];c.fill();
  }
  for(let j=0;j<7;j++){
    const u=ramp(t,.10+j*.036,.78+j*.03);
    c.save();c.globalAlpha*=Math.sin(Math.PI*u);
    oval(c,(j-3)*2+u*Math.sin(j*2.8)*10,-8-u*(24+j*2),1.3,2,'#ffda82',.4);c.restore();
  }
}
function cache(c:Brush,t:number,r:number) {
  const lift=ramp(t,.12,.65),w=r*.93,y=2-4*lift;
  panel(c,[-w,y-3,w,y-4,w-2,y+4,-w+2,y+5],'#745135','#45372c');
  panel(c,[-w,y-3,-w+2,y-7-6*lift,w-2,y-8-6*lift,w,y-4],'#8c613b','#483e32');
  line(c,[-w+2,y-6,w-2,y-7],'#ecbe75',1.6);
  for(const x of [-w*.58,w*.58])line(c,[x,y-7-5*lift,x+1,y-4],'#cdad66',2.4);
  for(let j=0;j<8;j++){
    const u=ramp(t,.04+.03*j,.66+.035*j),side=j%2?1:-1;
    const x=side*(w*.55+(5+j)*u),yy=1-8*Math.sin(u*Math.PI)+5*u;
    oval(c,x,yy,1.6+j%3,1.4,j%2?'#a29372':'#70614c',side*u);
  }
}

function sword(c:Brush,t:number,side:number) {
  const set=ramp(t,.10,.65);
  c.save();c.translate(-side*6,2);c.rotate(side*(.20+.56*set));c.scale(1,ramp(t,0,.41));
  panel(c,[-2.3,-4,-3.1,-20,-1,-30,2.9,-22,2.2,-4],'#bb7370','#673c42');
  line(c,[0,-6,0,-24],'#ffd2a1',1.1);line(c,[-5,-4,5,-4],brass,2.6);
  line(c,[0,-3,0,2],iron,2.2);c.restore();
}
function wings(c:Brush,t:number) {
  for(const side of [-1,1]){
    c.save();c.scale(side,1);c.translate(2,-4);
    const open=ramp(t,.03,.49),sweep=ramp(t,.51,.86);
    c.rotate(.52*(1-open)-.16*sweep);
    for(let i=0;i<4;i++){
      const u=ramp(t,.02+i*.055,.42+i*.045);
      const x=(23-i*2.2)*u,y=(-17+i*4.6)*u;
      c.beginPath();c.moveTo(0,1);c.quadraticCurveTo(x*.42,-8,x,y);
      c.quadraticCurveTo(x-3,y+4.3,x*.55,y+4.3);c.quadraticCurveTo(4,6,0,1);
      c.fillStyle=i%2?'#f5d77e':'#dcad51';c.fill();c.strokeStyle='#80683d';c.lineWidth=.95;c.stroke();
    }
    thread(c,1,0,6,-9,15*open,-12*open,'#fff0b6',1.5);c.restore();
  }
}
function shield(c:Brush,t:number) {
  const lock=ramp(t,.18,.66);
  for(const side of [-1,1]){
    const x=side*5*(1-lock), y=4-9*ramp(t,.02,.50);
    c.save();c.translate(x,y);c.scale(side,1);
    panel(c,[0,-15,10,-13,15,-9,13,1,9,7,0,12],'#8291a5','#404b5d',1.4);
    line(c,[1,-13,9,-11,12,-8,10,0,6,5],'#d9dfdf',1.3);
    c.restore();
  }
  oval(c,0,-7,3.5*lock,3.7*lock,'#ebe5c9');
}
function chalice(c:Brush,t:number) {
  const fill=ramp(t,.12,.78);
  for(const side of [-1,1]){
    const u=ramp(t,.06,.76),sx=side*(22-15*u);
    thread(c,sx,-3-11*Math.sin(Math.PI*u),side*11,-25+9*u,side*4,-12,'#d66577',2.3);
    oval(c,sx,-3-11*Math.sin(Math.PI*u),2.6,2.1,'#ed9b9f');
  }
  panel(c,[-9,-14,9,-14,7,-7,2,-4,2,0,6,2,-6,2,-2,0,-2,-4,-7,-7],'#914555','#592b39');
  oval(c,0,-14,9,2.6,brass);oval(c,0,-14,7.3*fill,1.8,'#e77982');line(c,[-5,1,5,1],gold,1);
}
function terminals(c:Brush,t:number) {
  const lift=ramp(t,0,.35), charge=ramp(t,.2,.50)*(1-ramp(t,.68,.90));
  for(const side of [-1,1]){
    const x=11*side;line(c,[x,0,x,-12*lift,side*8,-18*lift],brass,2.3);
    oval(c,side*8,-18*lift,2.8,2.8,'#dad9c4');
  }
  c.save();c.globalAlpha*=charge;
  const pts=[-8,-18,-4,-20+2*Math.sin(t*17),0,-15,1,-22,4,-17+1.6*Math.sin(t*17),8,-18];
  line(c,pts,'rgba(121,173,255,.52)',4.7);line(c,pts,'#ebf5ff',1.4);
  line(c,[0,-15,-2,-11,1,-8],'#c1dfff',1);c.restore();
}
function coins(c:Brush,t:number) {
  for(let i=0;i<6;i++){
    const u=ramp(t,.025*i,.62+i*.035),x=(i-2.5)*5.8*(1-u),y=-2-i*.95-(12+i%3*3)*Math.sin(u*Math.PI);
    oval(c,x,y+1,5.3,1.9+2.3*(1-u),'#946730');oval(c,x,y,5.2,1.8+2.3*(1-u),'#e3b360');
    thread(c,x-4,y-.25,x-1,y-2,x+2,y-1.6,gold,1);
  }
}
function stitch(c:Brush,t:number) {
  const seal=ramp(t,.06,.70);
  for(const side of [-1,1]){
    line(c,[0,1,side*(2.8-2*seal),-4,side*(4-3*seal),-8,0,-14],'#638f79',1.8);
    for(let i=0;i<3;i++){
      const u=ramp(t,.12+i*.11,.45+i*.10),y=-2-i*4;
      thread(c,-3,y,0,y-2,3*u,y-1,'#d7f4c7',1.4);
      const x=side*(1+8*u),ey=y-4*u;
      panel(c,[side,y,x*.55,ey-2*u,x,ey-2*u,x*.86,ey+u,x*.45,y+u],
        i%2?'#9ad69f':'#b7deb0','#5b8e71',.8);
    }
  }
}
function hourglass(c:Brush,t:number) {
  const turn=ramp(t,.02,.49), sand=ramp(t,.43,.86);
  c.save();c.translate(0,-11);c.rotate(Math.PI*(turn-1));
  for(const side of [-1,1]){
    line(c,[side*7,-10,side*6,-6,side*1.6,-1,side*1.6,1,side*6,6,side*7,10],'#d8e7ec',1.2);
    line(c,[-8,side*10,8,side*10],brass,2.3);
  }
  panel(c,[-5,-7,5,-7,0,-1-sand*6],'#eacb8d','#c99d65',.5);
  if(sand<.99)line(c,[0,0,0,9-5*sand],'#f3d4a0',1);
  panel(c,[-5,8,0,8-5*sand,5,8],'#eacb8d','#d3ae76',.55);
  c.restore();
  for(const side of [-1,1])line(c,[side*10,1,side*10,-10,side*8,-11],iron,1.8);
}

/** A short section of the path glides from the actual sacrifice into the runner.
 * Rotate its horizontal span in world space, keeping lift vertical at every bearing. */
export function paintOfferingTransfer(c:Brush,f:EffectVoiceFlash,t:number) {
  const angle=f.facing??0, dx=Math.cos(angle)*f.radius,dy=Math.sin(angle)*f.radius;
  const loc=(u:number)=>({x:f.pos.x+dx*u,y:f.pos.y+dy*u-5-11*Math.sin(u*Math.PI)});
  const head=ramp(t,0,.87),tail=ramp(t,.18,1);
  const a=loc(tail),b=loc(head),m=loc((head+tail)*.5);
  c.save();c.lineCap='round';c.globalAlpha*=ramp(t,0,.09)*(1-ramp(t,.80,1));
  thread(c,a.x,a.y,2*m.x-(a.x+b.x)*.5,2*m.y-(a.y+b.y)*.5,b.x,b.y,'#593b45',3.2);
  thread(c,a.x,a.y,2*m.x-(a.x+b.x)*.5,2*m.y-(a.y+b.y)*.5,b.x,b.y,f.color,1.9);
  oval(c,b.x,b.y,2.2,1.7,'#ffe4b7');c.restore();
}

export function paintFieldFinish(c:Brush,f:EffectVoiceFlash,t:number,form:FieldFinish) {
  if (isFallenSign(form)) { paintFallenSign(c,f,t,form); return; }
  if (isRiftWake(form)) { paintRiftWake(c,f,t,form); return; }
  if (isEscapeWake(form)) { paintEscapeWake(c,f,t,form); return; }
  if (isAssaultFinish(form)) { paintAssaultFinish(c,f,t,form); return; }
  if (isKeeperFinish(form)) { paintKeeperFinish(c,f,t,form); return; }
  if (isDenReturn(form)) { paintDenReturn(c,f,t,form); return; }
  if (isLairFinish(form)) { paintLairFinish(c,f,t,form); return; }
  if (isPopulationFinish(form)) { paintPopulationFinish(c,f,t,form); return; }
  c.save();c.translate(f.pos.x,f.pos.y);c.lineCap='round';c.lineJoin='round';
  c.globalAlpha*=(form==='seam'?1:ramp(t,0,.16))*(1-ramp(t,.72,1));
  switch(form){
    case 'spire':case 'circuit':survey(c,t,f.radius,form==='circuit',f.surveyMarks);break;
    case 'ley':freedLey(c,t);break;
    case 'seam':seam(c,t,f);break;
    case 'pyre':fire(c,t,f.radius);break;
    case 'cache':cache(c,t,f.radius);break;
    default:
      // The painted runner spans the top of the altar from y=-12 to +7.
      c.translate(0,-6);
      switch(form){
        case 'wrath':sword(c,t,-1);sword(c,t,1);break;
        case 'haste':wings(c,t);break;
        case 'bulwark':shield(c,t);break;
        case 'blood':chalice(c,t);break;
        case 'storm':terminals(c,t);break;
        case 'gilded':coins(c,t);break;
        case 'mending':stitch(c,t);break;
        case 'still':hourglass(c,t);break;
      }
  }
  c.restore();
}
