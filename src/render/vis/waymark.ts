import type { AttentionPoint } from '../../world/attention';
import { ATTENTION_CFG } from '../../world/attention';
import type { Waymark } from '../../world/waymark';
import { CONVOY_LOADS } from '../../data/convoyArt';
import { type Brush, pi, tau, sin, sides, pose, arc, pale, bone, brass, dusk, frond } from './keeperBrush';
import { panel, oval, thread, ease } from './odysseyBrush';

import { night, red, aqua, gold, WAYMARK_CFG, line, gleam, bead, drop, unit, gauge } from './waymarkBrush';
import { drawFieldGuide } from './fieldGuide';
import { fieldGuideHint } from '../../world/fieldGuide';
import { drawTrailmark } from './trailmark';
import { trailmarkHint } from '../../world/trailmark';
export { WAYMARK_CFG } from './waymarkBrush';

type Mark<K extends Waymark['kind']> = Extract<Waymark,{kind:K}>;
type Point = {x:number; y:number};

function caravan(c:Brush,m:Mark<'cart'>,t:number){
  const {cloth,fold,hem}=CONVOY_LOADS[m.cargo],moving=m.phase==='moving',blocked=m.phase==='blocked';
  const y=moving?1.05*sin(14*t):0;
  pose(c,moving?2:0,0);
  if(moving)for(let j=0;j<3;j++){
    const f=(t*1.65+j/3)%1;
    pose(c,-8-7*f,-4+j*5,0,.53+.47*sin(f*pi));line(c,-3,0,1.8,0,pale,1.9);c.restore();
  }
  pose(c,0,y-1);
  if(m.cargo==='freight'){
    panel(c,[-9,1,-9,-8,-2,-8,-2,-11,7,-11,7,1],cloth,hem);
    line(c,-8,-7,-3,-1,fold,2.5);line(c,0,-10,6,-2,fold,2.5);
    line(c,-2,-8,-2,0,hem);
  }else if(m.cargo==='relief'){
    panel(c,[-9,1,-8,-6,-6,-9,5,-9,8,-6,9,1],cloth,hem);
    line(c,-3,-4,3,-4,pale,2.8);line(c,0,-7,0,-1,pale,2.8);
  }else{
    line(c,-6,1,-6,-13,bone,2);
    panel(c,[-5,-12,2,-11,10,-12+sin(t*5),7,-8,10,-5+sin(t*5),2,-4,-5,-5],cloth,hem);
    gleam(c,1,-8,1.7,hem);
  }
  panel(c,[-12,0,11,0,8,5,-9,5],fold,hem,1.6);
  thread(c,10,2,15,5,15,-3+sin(4*t)*1.7,brass,2);
  c.restore();
  for(const s of sides){
    pose(c,6.5*s,7,moving?t*4:0);
    oval(c,0,0,4,4,night);arc(c,0,0,4,4,0,tau,hem,1.9);
    line(c,-3,0,3,0,brass);line(c,0,-3,0,3,brass);c.restore();
    if(!moving&&!blocked)panel(c,[s*6,12,s*15,12,s*12,3],brass,bone,1.3);
  }
  if(blocked)for(const s of sides){
    pose(c,0,3+sin(t*8)*.65,s*.72);
    panel(c,[-13,-2,13,-2,13,2,-13,2],red,night,1.8);
    line(c,-10,-.8,10,-.8,'#ffbc82',.9);c.restore();
  }
  if(m.phase==='return'){
    pose(c,-9,-7+sin(t*4));arc(c,0,0,5,5,-pi*.47,pi*.95,pale,2);
    panel(c,[-8,0,-2,0,-5,-5],pale,pale,.6);c.restore();
  }
  c.restore();
  gauge(c,m.life,m.life<WAYMARK_CFG.critical?red:gold);
}

/** The same bowl and fill for all shrine types. Each flame takes its shape
 *  from the corresponding altar finish. */
function offering(c:Brush,m:Mark<'altar'>,t:number,paid:number){
  const asleep=m.phase==='hungry',col=m.tint;
  pose(c,0,asleep?0:-5+1.2*sin(t*3),0,asleep?.44:1);
  if(asleep)c.scale(.78,.78);
  switch(m.art){
    case 'wrath':
      panel(c,[-6,5,-8,-3,-4,0,-1,-10,2,-4,4,0,8,-5,6,5,0,8],col,'#ffa060');
      panel(c,[-3,5,0,-2,3,5,0,7],gold,pale,.75);break;
    case 'haste':
      for(const s of sides)for(let j=0;j<3;j++){
        pose(c,0,5-j*3,s*(-.27+.18*sin(7*t)));
        line(c,1*s,0,(6+2*j)*s,-3,j===2?pale:col,2.3);c.restore();
      }break;
    case 'bulwark':
      panel(c,[-8,-4,0,-7,8,-4,6,3,0,8,-6,3],col,pale);
      panel(c,[0,-5,6,-3,4,3,0,6],'#545477',dusk,.5);bead(c,0,0,2.9,gold);break;
    case 'blood':drop(c,0,0,.97+.06*sin(t*5),'#f84963');break;
    case 'storm':
      panel(c,[2,-9,-7,1,-1,1,-4,9,8,-2,2,-2,6,-9],col,'#e6ffff');
      gleam(c,-7,-6,1.4+sin(t*6),pale);break;
    case 'gilded':
      oval(c,0,0,7,7,brass);arc(c,0,0,7,7,0,tau,col,2);
      gleam(c,0,0,3.7,pale);gleam(c,6*sin(t*3),-5,1.8,col);break;
    case 'mending':
      for(const s of sides){pose(c,0,6,-pi/2+s*(.63+.1*sin(4*t)));frond(c,14,8,s*2,col,pale);c.restore();}
      bead(c,0,-6,2.4,pale);break;
    case 'still':
      for(const s of sides){
        panel(c,[-6,s*6,6,s*6,0,0],col,pale);
        line(c,-7,s*7,7,s*7,gold,2);
      }
      oval(c,0,5*(t%1),1,1.5,brass);break;
    default:gleam(c,0,0,6,col);
  }
  c.restore();
  if(asleep)for(const s of sides){
    // Cold ash rises away from the bowl. A live offering always falls in.
    const f=(t*.62+(s+1)*.25)%1;
    pose(c,4*s,-2-9*f,0,sin(pi*f));
    thread(c,0,4,s*(4+sin(t*5)),0,0,-4,'#a8acbe',2.4);
    c.restore();
  }
  panel(c,[-12,4,12,4,7,10,2,10,5,13,-5,13,-2,10,-7,10],asleep?'#59515b':'#854a30',bone);
  oval(c,0,4,11,2,dusk);oval(c,0,4,9*unit(m.offered/Math.max(1,m.need)),1.5,col);
  if(paid<1){pose(c,0,0,0,sin(pi*paid));bead(c,9*(1-paid),-12+16*paid,3.4,gold);c.restore();}
  gauge(c,m.offered/Math.max(1,m.need),gold);
}

/** The open cage is left off an untouched resource. Its two halves fracture
 *  at low health, so the danger also reads without the red colour shift. */
export function drawSeamMark(c:Brush,m:Mark<'seam'>,t:number,col:string){
  const guard=m.phase==='defending',hurt=m.life<WAYMARK_CFG.critical;
  if(guard){
    for(const s of sides){
      pose(c,s*(hurt?1.7+.55*sin(10*t):.3),0,s*(hurt?.12:.02));
      c.scale(s,1);
      const edge=hurt?red:bone;
      panel(c,[0,-13,6,-10,14,-9,13,3,10,9,0,15,0,10,7,6,9,-5,0,-9],hurt?'#82272b':'#745131',edge,1.4);
      if(hurt)line(c,9,-1,15,-4,night,3);
      else bead(c,11,-6,1.4,edge);
      c.restore();
    }
    gauge(c,m.life,hurt?red:gold);
  }
  pose(c,0,guard?0:sin(3*t)*1.5);
  if(guard)c.scale(.76,.76);
  switch(m.material){
    case 'crystal':
      for(const s of [-1,1,0]){
        pose(c,s*4,9,s*.55);
        const h=s?-14:-22;
        panel(c,[-2,1,-4,h+5,1,h,4,h+6,3,0],col,night,1.4);
        line(c,-2,h+6,0,-3,pale);c.restore();
      }break;
    case 'sap':
      for(const s of sides){
        thread(c,0,10,s,1,s*9,-9,'#ae7544',4);
        pose(c,s*3,0,-pi/2+s*.9);frond(c,12,7,s,col,pale);c.restore();
      }
      drop(c,0,-4+sin(t*4),.74,'#ffa836');break;
    case 'wisp':
      for(const s of sides)thread(c,0,11,s*15,0,s*7,-8+sin(t*4)*2,col,2);
      thread(c,0,8,-9,2,sin(t*4)*3,-7,aqua,3);
      bead(c,sin(t*4)*3,-7,5,col);break;
    case 'gill':
      thread(c,-2,10,3,5,1,0,bone,4);
      panel(c,[-12,1,-9,-5,-4,-9,3,-10,9,-6,12,1,4,4,-5,3],'#934880',col,2);
      for(let i=-2;i<=2;i++)line(c,i*4,0,i*2,-4,pale);
      for(const s of sides)bead(c,8*s,7+sin(t*3+s)*2,1.7,col);break;
    case 'brine':
      for(let i=0;i<3;i++){
        const f=(t*.6+i/3)%1;
        pose(c,sin(i*4+.5)*7,6-15*f,0,sin(pi*f));bead(c,0,0,4.4,col);c.restore();
      }
      for(const s of sides)thread(c,-11,s*2+5,0,s*2+13,11,s*2+5,col,2.3);
      break;
    case 'sinew':
      for(const s of sides){
        thread(c,0,11,s*16,1,s*8,-8,'#ff6766',2.7);
        oval(c,s*3,-1,4,9+sin(t*6),col,s*.43);
      }
      line(c,-4,-6,-1,1,pale);break;
    case 'slag':
      panel(c,[-12,9,-6,-6,5,-7,12,9],'#6c3935',col,1.7);
      for(const s of sides)line(c,0,-6,s*6,6,'#ff8035',2);
      oval(c,0,-6,6,2,gold);gleam(c,2*sin(t*4),-11,2+sin(t*6),pale);break;
  }
  c.restore();
}

function siphon(c:Brush,m:Mark<'siphon'>,t:number){
  // Light leaves the blue stone and disappears into a crooked claw.
  panel(c,[-11,7,-7,-4,-2,6,-6,12],'#359ac9',aqua,1.8);
  line(c,-7,0,-6,9,pale);
  panel(c,[-8,-10,0,-15,9,-12,14,-4,12,6,7,10,8,2,4,4,5,-6,0,-9,-5,-6],'#8b59ce','#deaaff');
  for(let i=0;i<3;i++){
    const f=(t*.84+i/3)%1;
    pose(c,-7+13*f,3-9*sin(f*pi),0,sin(f*pi));bead(c,0,0,2.3,aqua);c.restore();
  }
  gauge(c,m.life,'#ce8aff');
}

function fracture(c:Brush,m:Mark<'fault'>,t:number,col:string){
  const portal=m.phase==='portal',chasm=m.phase==='chasm',volatile=m.phase==='volatile';
  const held=m.phase==='grace'||m.phase==='pursuit';
  const hot=!portal&&!volatile&&!held&&m.time<WAYMARK_CFG.critical;
  const rim=hot?red:held?aqua:portal?gold:bone;
  // The banks of each rift keep their silhouette from discovery to reward.
  const d=portal?9:chasm?8:volatile?2:5;
  for(const s of sides){
    pose(c,s*(d+.55*sin(t*4)),0);c.scale(s,1);
    if(m.variant==='hellion'){
      panel(c,[0,10,2,1,-1,-3,4,-1,5,-12,9,-3,7,6,3,10],'#c64426','#ffae65');
    }else if(m.variant==='leyline'){
      panel(c,[0,9,1,-5,6,-11,8,0,5,6],'#437899',aqua);
      line(c,2,5,5,-5,pale);
    }else{
      thread(c,1,9,11,0,4,-9,'#824fc8',5);
      arc(c,3,-7,3,3,pi*.65,pi*2.36,'#dcb5ff',1.8);
    }
    c.restore();
  }
  if(portal){
    arc(c,0,0,9,13,0,tau,gold,2.5);
    oval(c,0,0,6,11,col);gleam(c,0,2*sin(t*4),4.5,pale);
    line(c,-9,12,9,12,bone,2);
  }else if(chasm){
    oval(c,0,0,10,9,night);
    for(const s of sides)for(const x of [-6,2]){
      panel(c,[x,s*8,x+5,s*8,x+2,s*(3+sin(t*6))],rim,rim,.7);
    }
    for(const s of sides)oval(c,s*4,0,2.5,1.4,red,-s*.35);
  }else if(volatile){
    panel(c,[2,-13,-4,0,0,1,-2,12,5,-2,1,-3],col,pale,1.1);
  }else{
    if(m.phase==='grace'){
      panel(c,[-8,-6,0,-10,8,-6,6,4,0,10,-6,4],'#1b5564',aqua,2);
      gleam(c,0,-1,3.2+.65*sin(5*t),pale);
    }else if(m.phase==='falling'){
      // Only the unprotected clock pours sand. A pursuer sees a rising
      // spark instead, even when an ally is keeping pace on their behalf.
      for(const s of sides){
        panel(c,[-4,s*8,4,s*8,0,0],s<0?rim:'#925131',rim,.9);
        line(c,-5,s*9,5,s*9,rim,2);
      }
      oval(c,0,(t*1.8%1)*6,1.3,1.5,pale);
    }else{
      const x=sin(4*t)*2,y=-5+sin(6*t)*2;
      thread(c,-2,11,4,6,x,y,aqua,2.8);
      bead(c,x,y,4,aqua);gleam(c,x,y,3,pale);
    }
  }
  if(!volatile&&!portal)gauge(c,m.time,rim);
}

export function waymarkHint(m:Waymark, label?:string):string {
  const percent=(n:number)=>Math.ceil(100*unit(n))+'%';
  switch(m.kind){
    case 'cart':return ({
      moving:'Caravan on the road', blocked:'Robbers at the wheels',
      waiting:'Rally the caravan',return:'Rally the returning caravan',
    })[m.phase]+' · '+percent(m.life)+' life';
    case 'altar':return (m.phase==='hungry'?'Waiting for foes':'Feed the altar')+' · '+m.offered+' / '+m.need;
    case 'seam':return m.phase==='dormant'?m.title:'Defend the '+m.title+' · '+percent(m.life)+' life';
    case 'siphon':return (label??'Free the waypoint')+' · '+percent(m.life)+' life';
    case 'fault':
      if(m.phase==='portal'||m.phase==='volatile')return label??m.variant;
      return ({
        grace:'Find the fracture · clock protected',pursuit:'Keep pace · clock protected',
        falling:'Catch the fissure · clock running',chasm:'Clear the chasm · clock running',
      })[m.phase];
    case 'board':case 'gather':case 'court':case 'nest':case 'writ':case 'straggler':
      return fieldGuideHint(m,label);
    default:return trailmarkHint(m,label);
  }
}

function danger(m:Waymark){
  if(m.kind==='cart'&&m.phase==='blocked')return true;
  if(m.kind==='borough')return m.alive===1 && m.phase!=='dormant';
  if(m.kind==='toll')return m.phase==='hostile';
  if(m.kind==='fault')return (m.phase==='chasm'||m.phase==='falling')&&m.time<WAYMARK_CFG.critical;
  return 'life' in m&&m.life<WAYMARK_CFG.critical;
}
function figure(c:Brush,m:Waymark,t:number,col:string,paid:number,portrait?:HTMLCanvasElement,from?:number){
  switch(m.kind){
    case 'cart':return caravan(c,m,t);
    case 'altar':return offering(c,m,t,paid);
    case 'seam':return drawSeamMark(c,m,t,col);
    case 'fault':return fracture(c,m,t,col);
    case 'siphon':return siphon(c,m,t);
    case 'board':case 'gather':case 'court':case 'nest':case 'writ':case 'straggler':
      return drawFieldGuide(c,m,t,portrait,paid,from);
    default:return drawTrailmark(c,m,t);
  }
}
type Seat={
  mark:Waymark; prior?:Waymark; color:string; label?:string; at:Point; angle:number;
  portrait?:HTMLCanvasElement; from?:number;
  born:number; amount:number; updated:number; paid:number; active:boolean;
};

/** Keep the true target bearing even when another source owns the nearest
 *  space. Try slots along the same edge before stepping away from a corner. */
export function waymarkAnchor(at:Point,screen:Point,occupied:Point[],clamp:(p:Point)=>Point,width:number){
  const pitch=WAYMARK_CFG.pitch*ATTENTION_CFG.chevronScale;
  const vertical=screen.x<0||screen.x>width;
  const free=(p:Point)=>occupied.every(o=>Math.hypot(p.x-o.x,p.y-o.y)>=pitch-.01);
  if(free(at))return at;
  for(const alongY of [vertical,!vertical])for(let n=1;n<=ATTENTION_CFG.max;n++)for(const s of sides){
    const shift=n*pitch*s;
    const next=clamp({x:at.x+(alongY?0:shift),y:at.y+(alongY?shift:0)});
    if(free(next))return next;
  }
  return at;
}

function drawBearing(c:Brush,s:Seat,t:number){
  const show=ease(s.amount),mix=ease((t-s.updated)/WAYMARK_CFG.change);
  if(!show)return;
  pose(c,s.at.x,s.at.y,0,show);
  const k=ATTENTION_CFG.chevronScale*(.76+.24*show);
  c.scale(k,k);c.lineCap=c.lineJoin='round';
  const warn=(danger(s.prior??s.mark)?1-mix:0)+(danger(s.mark)?mix:0);
  const col=s.mark.kind==='altar'?s.mark.tint:s.color;
  const point=warn>.5?red:col;
  pose(c,0,0,s.angle);
  c.translate(1.3*sin(4*t),0);
  panel(c,[31,0,18,-9,21,0,18,9],point,night,2);
  line(c,23,-2,27,0,pale,1.4);
  c.restore();
  oval(c,0,0,21,21,'rgba(14,14,21,.94)');
  arc(c,0,0,20,20,0,tau,'#574638',1.4);
  arc(c,0,0,19.5,19.5,pi*1.13,pi*1.87,col,1.8);
  if(warn){
    pose(c,0,0,0,warn*(.7+.27*sin(9*t)));arc(c,0,0,20,20,0,tau,red,2.6);c.restore();
  }
  if(s.prior&&mix<1){
    pose(c,0,2*mix,0,1-mix);figure(c,s.prior,t,col,1);c.restore();
  }
  pose(c,0,-2*(1-mix),0,mix);
  figure(c,s.mark,t,col,unit((t-s.paid)/.42),s.portrait,s.from);c.restore();
  c.restore();
}
function inspect(c:Brush,s:Seat){
  const text=waymarkHint(s.mark,s.label);
  c.save();c.font='bold 12px Verdana';c.textAlign='center';c.textBaseline='middle';
  const w=Math.min(c.canvas.width-12,c.measureText(text).width+22);
  const x=Math.max(w/2+6,Math.min(c.canvas.width-w/2-6,s.at.x));
  const y=s.at.y+(s.at.y<c.canvas.height/2?39:-39);
  c.fillStyle='rgba(14,14,21,.96)';c.fillRect(x-w/2,y-13,w,26);
  c.strokeStyle=s.color;c.lineWidth=1;c.strokeRect(x-w/2,y-13,w,26);
  c.fillStyle=pale;c.fillText(text,x,y,w-12);c.restore();
}

/** Per-renderer history only. Revoking a marker immediately revokes its
 *  tooltip. No game state, persistent actor references or wall timers. */
export class WaymarkLayer {
  private seats=new Map<string,Seat>();
  private owner?:object;
  private zone?:object;
  private last=-1;
  draw(c:Brush,world:{time:number;zone:object},points:AttentionPoint[],aim:Point,
    project:(p:Point)=>Point,anchor:(p:Point,raised:boolean)=>Point,
    portrait?:(id:number)=>HTMLCanvasElement|undefined){
    const t=world.time;
    if(world!==this.owner||world.zone!==this.zone||t<this.last||t-this.last>1)this.seats.clear();
    const delta=Math.max(0,t-this.last);
    this.owner=world;this.zone=world.zone;this.last=t;
    if(!this.seats.size&&!points.some(p=>p.waymark))return;
    for(const s of this.seats.values())s.active=false;
    const {width,height}=c.canvas,q=ATTENTION_CFG.onScreenSlack;
    const used:Point[]=[];
    const visible=(p:Point)=>p.x>=-q&&p.x<=width+q&&p.y>=-q&&p.y<=height+q;
    const clamp=(p:Point)=>anchor(p,true);
    for(const p of points)if(!p.waymark){
      const pos=project(p.pos);
      if(!visible(pos))used.push(anchor(pos,!!p.crest||!!p.hold));
    }
    for(const p of points){
      const m=p.waymark;
      if(!m)continue;
      const pos=project(p.pos);
      if(visible(pos))continue;
      const at=waymarkAnchor(clamp(pos),pos,used,clamp,width);
      used.push(at);
      let s=this.seats.get(p.id);
      if(!s){
        s={mark:m,color:p.color,at,angle:0,amount:0,updated:-1,paid:-1,active:true,born:t};
        this.seats.set(p.id,s);
      }
      if(s.mark.phase!==m.phase||danger(s.mark)!==danger(m)){
        s.prior=s.mark;s.updated=t;
      }
      // Retain only the painted tile for the brief outgoing fade.
      if('actorId' in m&&portrait&&!(m.kind==='nest'&&m.art)){
        s.portrait=portrait(m.actorId)??s.portrait;
      }
      if(m.kind==='gather'&&s.mark.kind==='gather'&&m.claimed!==s.mark.claimed){
        s.from=s.mark.claimed;s.paid=t;
      }
      if(m.kind==='altar'&&s.mark.kind==='altar'&&m.offered>s.mark.offered)s.paid=t;
      s.mark=m;s.label=p.label;s.color=p.color;s.at=at;s.active=true;
      s.angle=Math.atan2(pos.y-at.y,pos.x-at.x);
    }
    let hover:Seat|undefined;
    for(const [id,s] of this.seats){
      if(s.born!==t)s.amount=unit(s.amount+delta*(s.active?1/WAYMARK_CFG.enter:-1/WAYMARK_CFG.retire));
      if(!s.active&&!s.amount){this.seats.delete(id);continue;}
      if(s.active&&Math.hypot(s.at.x-aim.x,s.at.y-aim.y)<WAYMARK_CFG.hover*ATTENTION_CFG.chevronScale)hover=s;
      drawBearing(c,s,t);
    }
    if(hover)inspect(c,hover);
  }
}
