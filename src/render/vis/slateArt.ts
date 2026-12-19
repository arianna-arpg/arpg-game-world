import { drawMemoryWisp } from './memoryWisp';
import { CONTRACT_COLORS } from '../../data/contractArt';
import type { SlateSignal } from '../../engine/slateSignal';
import { paintDeed } from './contractArt';
import { type Brush, arc, bone, brass, cos, ember, glint, oval, pale, panel, pearl, pi, pose, ramp, sea, sides, silver, sin, tau, thread, wine } from './callingBrush';

export const SLATE_MS = 1820;
const ink='#201924', gold='#ffce69', oak='#75412d', red='#fa6343', jade='#25655b';
const colors = {essence:'#8cf0c3', xp:'#c594ff', passive:'#76e5ff', lot:silver, unique:gold, craft:ember, gem:'#fb6384', pouch:'#ebb16c'};
function line(c:Brush,x:number,y:number,u:number,v:number,color:string,w=1.5) {
  thread(c,x,y,x,y,u,v,color,w);
}
function halo(c:Brush,x:number,y:number,r:number,col:string){
  const g=c.createRadialGradient(x,y,1,x,y,r);
  g.addColorStop(0,col+'ac');g.addColorStop(.45,col+'55');g.addColorStop(1,col+'00');
  c.fillStyle=g;c.fillRect(x-r,y-r,r*2,r*2);
}
function bill(c:Brush,h:number,w=22){
  const silk=c.createLinearGradient(-w,0,w,0);
  silk.addColorStop(0,'#b57339');silk.addColorStop(.21,bone);silk.addColorStop(.74,'#ffe9b2');silk.addColorStop(1,'#ae6835');
  c.fillStyle=silk;c.fillRect(-w,-h,2*w,2*h);
  for(const s of sides){
    line(c,s*w,-h,s*w,h,ink,2);
    line(c,s*(w-3),-h,s*(w-3),h,brass,1);
    pose(c,0,s*h);
    panel(c,[-w-2,-3,w+2,-3,w+2,3,-w-2,3],brass,ink,1.6);
    line(c,-w,-1,w,-1,bone,2);
    for(const a of sides)oval(c,a*(w+1),0,2.4,3.4,oak);
    c.restore();
  }
}
// Animated portrait shared with the field completion. The mechanism around
// the picture distinguishes signing, destroying and reserving a contract.
function page(c:Brush,q:SlateSignal,t:number,h:number){
  bill(c,h);
  pose(c,0,0);
  c.beginPath();c.rect(-18,-h+2,36,Math.max(0,2*h-4));c.clip();
  c.fillStyle='#362836';c.fillRect(-18,-20,36,40);
  halo(c,0,-3,21,CONTRACT_COLORS[q.mark]);
  paintDeed(c,q.mark,t,CONTRACT_COLORS[q.mark]);c.restore();
}
function tack(c:Brush,x:number,y:number,a:number,scale=1){
  pose(c,x,y,a);c.scale(scale,scale);
  panel(c,[-1.8,-1,0,14,2,-1],silver);
  oval(c,0,0,9,8,ink);oval(c,0,-1,8,6.5,brass);
  oval(c,0,-2,6,5,gold);oval(c,-2,-4,3,1.5,pale,-.42);c.restore();
}
function posting(c:Brush,q:SlateSignal,t:number){
  const open=ramp(t,.025,.28),out=ramp(t,.77,.99);
  if(q.action==='pin'||q.action==='release'){
    const free=q.action==='release',down=free?1-ramp(t,.18,.72):ramp(t,.09,.41);
    const flick=sin(pi*down),col=CONTRACT_COLORS[q.mark];
    // Cord flies clear on release. Keep the eye of the tack anchored
    // over the live button even when the note is promoted or dragged.
    pose(c,0,-19*(1-down),free?-.26*flick:.13*flick);
    for(const d of sides){
      pose(c,0,0,d*(.49+flick*.37));
      const h=7+22*down;
      panel(c,[-6,0,7,0,7,h,0,h-6,-6,h],free?'#966047':jade,ink);
      line(c,4,3,4,h-5,gold,1);c.restore();
    }
    pose(c,0,-14,(free?-1:1)*flick*.13);
    c.scale(.76,.76);page(c,q,t,21);c.restore();
    tack(c,0,-8*(1-down),.72*(1-down),.88);
    glint(c,-4,-5,7*sin(pi*ramp(t,.32,.65)));
    for(const d of sides)glint(c,d*(19+7*flick),-11+6*flick,4*flick,col);
    c.restore();return;
  }
  const torn=q.action==='forfeit',split=ramp(t,.39,.77);
  if(torn){
    // A ragged common cut, then currents of hot ash along the two edges.
    for(const d of sides){
      pose(c,d*23*split,12*split*split,d*.4*split);
      const seam=[-1,-26,3,-15,-4,-6,2,0,-2,7,4,17,0,26];
      pose(c,0,0);
      c.beginPath();c.moveTo(d*28,-27);
      for(let j=0;j<seam.length;j+=2)c.lineTo(seam[j],seam[j+1]);
      c.lineTo(d*28,27);c.closePath();c.clip();page(c,q,t,22);c.restore();
      pose(c,0,0,0,ramp(t,.3,.46));
      for(let j=0;j<12;j+=2){
        line(c,seam[j],seam[j+1],seam[j+2],seam[j+3],red,3);
        line(c,seam[j],seam[j+1],seam[j+2],seam[j+3],gold,1);
      }
      c.restore();c.restore();
      for(let i=0;i<8;i++){
        const f=ramp(t,.32+i*.032,.69+i*.034);
        glint(c,d*(4+f*(i%3+1)*10),18-i*3-f*35,3*sin(pi*f),i%2?ember:gold);
      }
    }return;
  }
  const stamp=ramp(t,.28,.49),strike=sin(pi*ramp(t,.45,.58));
  pose(c,-4,2*strike,.1*(open-1));page(c,q,t,3+19*open*(1-out));c.restore();
  pose(c,19+14*(1-stamp),16-32*(1-stamp)-15*out,.42*(1-stamp),stamp*(1-out));
  for(const d of sides){
    pose(c,0,0,d*.39);panel(c,[-4,0,4,0,4,17,0,14,-4,17],wine);c.restore();
  }
  oval(c,0,0,13,12,ink);oval(c,0,0,11.5,10.5,wine);
  arc(c,0,0,9,8,0,tau,gold,1.4);line(c,-5,0,-1,4,pale,2.6);line(c,-1,4,5,-4,pale,2.6);
  glint(c,7,-7,7*sin(pi*ramp(t,.42,.76)));c.restore();
  for(const d of sides)for(let j=0;j<4;j++){
    const f=ramp(t,.37+.04*j,.7+.04*j);
    glint(c,d*(23+16*f),5-j*9-12*f,(2+j*.65)*sin(pi*f),gold);
  }
}

// A payout is a delivery, distinct from the field's "ready" moment.
// Keep the true counts on the receipt and the candidate items on the shelf.
function prize(c:Brush,lane:SlateSignal['lane'],t:number){
  const col=colors[lane],m=sin(t*13);
  switch(lane){
    case 'lot':
      for(const d of sides){
        pose(c,7*d,2*d,-.22);
        panel(c,[-6,-8,5,-8,6,2,11,5,11,9,-6,9],oak,ink,1.6);
        panel(c,[-7,-10,6,-10,5,-5,-7,-5],silver);
        line(c,-5,7,8,7,brass,2);line(c,-5,-1,4,-1,gold,2);c.restore();
      }break;
    case 'pouch':
      panel(c,[-6,-5,-9,-13,0,-10,8,-13,5,-5,11,2,10,9,4,12,-6,12,-11,8,-11,1],brass,ink,2);
      line(c,-6,-5,6,-5,wine,3);thread(c,4,-5,16,-4,10,4,bone,2);
      pearl(c,-1,4,4,gold);break;
    case 'craft':
      bill(c,11,10);pose(c,4,1,.69+.23*m);
      line(c,0,-6,0,13,ink,5);line(c,0,-6,0,13,oak,3);
      panel(c,[-10,-10,9,-10,9,-2,-10,-2],silver,ink,1.8);
      line(c,-8,-8,8,-8,pale);c.restore();break;
    case 'unique':
      panel(c,[-14,-7,-6,-2,0,-12,6,-2,14,-7,10,9,-10,9],brass,ink,2);
      line(c,-10,6,10,6,gold,3);
      for(const d of [-1,0,1])pearl(c,d*13,d?-7:-12,2,gold);
      pearl(c,0,0,4,wine);glint(c,4,-4,3+m);break;
    case 'gem':
      drawMemoryWisp(c,'skill',0,m,13,col,t);break;
    case 'xp':
      for(const d of sides){
        pose(c,0,0);c.scale(d,1);
        panel(c,[0,-7,9,-10,15,-8,15,9,9,7,0,11],col,ink,2);
        thread(c,2,-4,9,-8,13,-5,pale,1.5);thread(c,2,1,8,-3,13,0,pale,1.5);
        c.restore();
      }
      glint(c,0,-9-m,6);break;
    case 'passive':
      for(let i=0;i<5;i++){
        const a=i*tau/5-pi/2+.22*m,x=12*cos(a),y=12*sin(a);
        line(c,0,0,x,y,col,2);pearl(c,x,y,2.5,col);
      }
      pearl(c,0,0,5,col);glint(c,0,0,6);break;
    case 'essence':
      for(const d of [-1,1,0]){
        pose(c,9*d,d?3:-2+2*m,d*.44);
        panel(c,[-5,0,0,-12,5,0,4,6,0,9,-5,5],jade);
        pearl(c,0,2,5,col);c.restore();
      }break;
  }
}
function payout(c:Brush,q:SlateSignal,t:number){
  const u=ramp(t,.08,.34),rise=ramp(t,.17,.49),fade=ramp(t,.74,.96);
  const substitute=!!q.receipt?.fallbackNote;
  const col=colors[substitute?'essence':q.lane],h=14-(q.choice?31:38)*rise-3*sin(pi*rise)-4*fade;
  halo(c,0,h,27,col);
  const hinge=6-9*u;
  panel(c,[-22,hinge,22,hinge,23,10,-23,10],ink,oak,2);
  for(const d of sides){
    line(c,d*21,hinge,d*23,10,brass,3);
    pearl(c,d*21,hinge+2,1.5,gold);
  }
  pose(c,0,hinge,-.06*(1-u));
  panel(c,[-24,-2,-20,-10,20,-10,24,-2,24,6,-24,6],oak,ink,2);
  for(const d of sides)line(c,d*16,-9,d*18,4,brass,4);
  line(c,-22,4,22,4,bone,2);c.restore();
  oval(c,0,9,22,5,ink);
  pose(c,0,5,0,u);oval(c,0,0,19,3,col+'91');
  for(const d of sides)line(c,d*16,1,d*15,9,gold,2);c.restore();
  pose(c,0,h,0,rise*(1-fade));
  if(q.choice){
    for(const d of sides){
      pose(c,d*21*rise,6*rise,d*.48*rise);
      panel(c,[-11,-13,11,-13,11,13,-11,13],jade,bone,2);
      c.scale(.59,.59);prize(c,q.lane,t+d*.1);c.restore();
    }
    panel(c,[-15,-16,15,-16,15,16,-15,16],ink,gold,1.7);
    c.scale(.8,.8);
  }
  if(substitute){
    // The unfulfillable item breaks in two, revealing the actual payment.
    const crack=ramp(t,.42,.66);
    for(const d of sides){
      pose(c,18*d*crack,7*crack,d*.72*crack,1-crack);
      c.beginPath();c.rect(d<0?-20:0,-17,20,35);c.clip();prize(c,q.lane,t);c.restore();
      glint(c,15*d*crack,0,5*sin(pi*crack));
    }
    pose(c,0,0,0,crack);prize(c,'essence',t);c.restore();
  }else prize(c,q.lane,t);
  c.restore();
  panel(c,[-24,8,24,8,21,25,-21,25],oak,ink,2);
  line(c,-21,17,21,17,ink,1);
  for(const d of sides)line(c,d*18,10,d*16,24,brass,4);
  line(c,-23,9,23,9,gold,2);panel(c,[-6,8,6,8,5,17,0,20,-5,17],brass);
  pearl(c,0,13,2.5,col);
  for(let i=0;i<12;i++){
    const k=ramp(t,.19+i*.023,.62+i*.025);
    glint(c,(i%2?1:-1)*(14+(22+i%4*6)*k),6-33*sin(pi*k)-12*(i%3)*k,4*sin(pi*k),i%3?col:gold);
  }
}

function refusal(c:Brush,q:SlateSignal,t:number){
  const u=ramp(t,.11,.46),bend=sin(pi*u),fall=ramp(t,.64,.94);
  switch(q.action){
    case 'busy':
      // The occupied brass clasp stays shut as a second slip bounces off.
      pose(c,-13-17*(1-u),-15+12*u-8*bend,-.36);bill(c,15,12);c.restore();
      pose(c,6,3);bill(c,19,15);
      panel(c,[-19,-5,19,-5,19,7,-19,7],oak);
      arc(c,0,-2,6,10,pi,tau,ink,6);arc(c,0,-2,6,10,pi,tau,gold,3);
      panel(c,[-9,-3,9,-3,9,10,-9,10],brass);pearl(c,0,3,3,red);c.restore();break;
    case 'vanished':
      pose(c,-13*u,0,-.22*u,1-.85*fall);page(c,q,t,20-16*fall);c.restore();
      for(let i=0;i<10;i++){
        const k=ramp(t,.14+i*.035,.54+i*.043);
        pose(c,-13+52*k,i*4-18-15*k,sin(i)*3*k,sin(pi*k));
        panel(c,[-5,-3,6,-1,3,3,-4,3],i%2?bone:brass);c.restore();
      }break;
    case 'barred':
      // Road vanishes behind a falling striped toll arm.
      panel(c,[-21,19,-7,-18,7,-18,21,19],oak,bone,2);
      for(let i=0;i<4;i++)line(c,0,-13+i*9,0,-10+i*9,gold,2);
      for(const d of sides)line(c,d*22,-5,d*22,14,ink,6);
      pose(c,-22,-3,-.85*(1-u));
      panel(c,[-4,-5,49,-5,49,5,-4,5],wine,ink,2);
      for(let j=0;j<4;j++)line(c,6+j*12,-4,1+j*12,4,bone,4);
      pearl(c,0,0,3,brass);c.restore();break;
    case 'broken':
      for(const d of sides){
        pose(c,d*29,-6);c.scale(-d,1);
        line(c,0,-10,0,17,ink,7);line(c,0,-10,0,17,oak,4);
        pose(c,0,0,.88*u);
        thread(c,0,-9,13,-2,27,-8,brass,2);
        for(let j=0;j<4;j++){
          const x=j*7;panel(c,[x,0,x+6,0,x+6,6,x,6],bone);
          line(c,x,0,x,-5,oak,1);
        }
        c.restore();c.restore();
        glint(c,d*(2+12*u),-11-12*u,6*bend,ember);
      }
      for(let i=0;i<2;i++)thread(c,-23,20+i*5,-9+12*u,14+i*6,23,21+i*5,sea,2);break;
    case 'doused':
      pose(c,0,-4,0,1-u);paintDeed(c,'summons',t,'#dc8edc');c.restore();
      for(const d of sides){
        const smoke=ramp(t,.28,.64);
        pose(c,0,-4,0,smoke*(1-fall));
        c.beginPath();c.moveTo(d*6,0);
        c.bezierCurveTo(d*18,-13,d*2,-18,d*(13+6*sin(t*17)),-33*smoke);
        c.strokeStyle='#dbcce3';c.lineWidth=2;c.stroke();
        for(let j=0;j<4;j++)oval(c,d*(9+5*sin(t*13+j)),(-10-j*7)*smoke,4+j,3+j,'#c89bd853');
        c.restore();
        glint(c,d*(7+12*u),-12-8*u,4*bend);
      }
      panel(c,[-20,1,20,1,12,10,4,13,4,19,10,22,-10,22,-4,19,-4,13,-12,10],oak,ink,2);
      line(c,-18,3,18,3,brass,2);
      pose(c,-16*(1-u),-4-21*(1-u),-.56*(1-u));
      panel(c,[-20,4,-14,-2,-3,-6,0,-11,3,-6,14,-2,20,4],silver);c.restore();break;
    case 'reprice':
      pose(c,-23,-5-6*u,-.4*u,1-.57*u);prize(c,'passive',t);c.restore();
      thread(c,-11,-20,9,-30,17,-19,gold,2);
      panel(c,[10,-19,17,-15,18,-24],gold);
      pose(c,19,9-8*u,0,u);prize(c,q.lane,t);c.restore();
      line(c,-36,7*u,-36+26*u,-17*u,red,3);break;
    case 'unowned':
      tack(c,-5,-7,-.71,1.35);
      arc(c,0,0,23,23,0,tau,ink,6);arc(c,0,0,23,23,0,tau,red,3);
      line(c,-16,16,-16+32*u,16-32*u,ink,6);
      line(c,-16,16,-16+32*u,16-32*u,red,3);break;
    case 'full':
      panel(c,[-29,0,29,0,26,16,-26,16],oak,ink,2);
      line(c,-27,3,27,3,brass,2);
      for(let i=0;i<q.pins;i++){
        const n=(i+.5)/q.pins-.5;
        tack(c,44*n,2,-n,Math.min(1,2.3/q.pins));
      }
      pose(c,-8+15*u,-28+9*bend,.92-.6*u);tack(c,0,0,0,.88);c.restore();
      line(c,-9,-10,10,-10,red,3);break;
    case 'failed':
      // An empty return slot takes back the scorched writ.
      oval(c,0,16,33,7,ink);
      pose(c,0,0);
      c.beginPath();c.rect(-34,-42,68,58);c.clip();
      pose(c,0,-6+48*fall,.16*(1-u),1-.3*fall);
      page(c,{...q,mark:'fallen'},t,20);
      for(const d of sides)line(c,-16,16*d,-16+32*u,(16-32*u)*d,red,3);
      c.restore();c.restore();
      panel(c,[-33,16,33,16,28,25,-28,25],oak,ink,2);
      line(c,-30,18,30,18,brass,2);break;
    case 'unfinished':
      pose(c,-10,0,-.13);page(c,q,t,20);c.restore();
      pose(c,17,3,pi*(1-u));
      panel(c,[-11,-15,11,-15,8,-5,3,0,8,6,11,15,-11,15,-8,6,-3,0,-8,-5],ink,bone,2);
      panel(c,[-7,-10+6*t,7,-10+6*t,0,1],gold,brass);
      line(c,0,0,0,12,gold,1);panel(c,[-8,12,0,10-7*t,8,12],gold);
      for(const d of sides)line(c,-12,d*16,12,d*16,brass,4);c.restore();break;
  }
}

export function paintSlate(c:Brush,q:SlateSignal,ms:number,quiet:boolean){
  const elapsed=ms/SLATE_MS,enter=ramp(elapsed,0,.12),out=ramp(elapsed,.77,1);
  const t=quiet ? .57 : elapsed;
  const pin=q.action==='pin'||q.action==='release';
  pose(c,0,(pin?0:-8)+(quiet?0:8*(1-enter)-5*out),0,enter*(1-out));
  c.lineCap=c.lineJoin='round';
  const scale=quiet?1:.82+.18*enter-.11*out;c.scale(scale,scale);
  halo(c,0,0,39,ink);
  if(q.action==='paid')payout(c,q,t);
  else if(pin||q.action==='take'||q.action==='forfeit')posting(c,q,t);
  else refusal(c,q,t);
  c.restore();
}
