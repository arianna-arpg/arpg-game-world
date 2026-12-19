import type { World } from '../../engine/world';
import { VOYAGE_SIGNS, type VoyageSign } from '../../data/voyageSignals';
import { type Brush, arc, pose, pi, tau, sin, cos, sides, pale, bone, dusk, brass, ramp } from './keeperBrush';
import { oval, panel, thread, ease } from './odysseyBrush';

type Approach=NonNullable<ReturnType<World['voyageLandingView']>>;
const foam='#a9f8ee', deep='#132537', hemp='#ffd28f';

function wheel(c:Brush,t:number,remaining:number){
  pose(c,0,0,t*2);
  for(let j=0;j<8;j++){
    pose(c,0,0,j*pi/4);
    thread(c,0,0,0,6,0,13,dusk,3.7);thread(c,0,0,0,6,0,13,bone,1.65);
    oval(c,0,13,1.5,2,brass);c.restore();
  }
  arc(c,0,0,9,9,0,tau,dusk,4);arc(c,0,0,9,9,0,tau,brass,2.3);
  oval(c,0,0,4,4,dusk);oval(c,0,0,2.6,2.6,bone);
  c.restore();
  arc(c,0,0,17,17,-pi/2,tau*remaining-pi/2,deep,4);
  arc(c,0,0,17,17,-pi/2,tau*remaining-pi/2,hemp,2);
}

// Silhouettes on the pilot's flag echo the island's existing landing sign.
function device(c:Brush,sign:VoyageSign,t:number){
  const col=VOYAGE_SIGNS[sign].color;
  switch(sign){
    case 'beastfang':
      oval(c,0,2,4,3,col);
      for(const x of [-5,-1.7,1.7,5])oval(c,x,-4+Math.abs(x)*.44,1.25,2,col,x*.08);break;
    case 'corsair':
      for(const s of sides)thread(c,s*6,5,0,2,-s*6,-2,col,1.6);
      oval(c,0,-1,4.6,4.2,pale);
      for(const s of sides)oval(c,1.8*s,-1,1,1.3,dusk);break;
    case 'reliquary':
      panel(c,[-5,4,-4,-2,0,-6,4,-2,5,4],col);
      thread(c,0,-2,0,0,0,4,deep,1.6);thread(c,-2,0,0,0,2,0,deep,1.5);break;
    case 'atoll':
      panel(c,[-7,5,-2,-1,2,-1,7,5],col);
      for(const x of [-3,0,3])oval(c,x,-3-1.5*cos(t*6+x),1,1.6,'#ff804d',x*.23);break;
    case 'siren':
      for(const y of [-3,1,5])thread(c,-6,y,1,y-6,6,y,col,1.6);break;
    case 'refuge':
      for(const s of sides)oval(c,3*s,-1,2.4,5.5,col,.72*s);
      thread(c,0,4,0,0,0,-4,pale,1.5);break;
    case 'leviathan':
      panel(c,[-8,0,-3,-4,3,-4,8,0,3,4,-3,4],col);oval(c,0,0,2,4,deep);break;
    default:
      arc(c,0,-4,1.8,1.8,0,tau,col,1.25);
      thread(c,0,-2,0,2,0,5,col,2);thread(c,-6,0,0,10,6,0,col,1.8);
  }
}
function berth(c:Brush,sign:VoyageSign,t:number,ready:number,frac:number){
  const color=VOYAGE_SIGNS[sign].color;
  const swell=sin(t*4)*1.2;
  oval(c,0,2,10,4,'#10203094');
  thread(c,0,0,0,-14,0,-30,deep,5);thread(c,0,0,0,-14,0,-30,hemp,2.5);
  oval(c,0,-30,2.4,2.4,brass);
  pose(c,0,-17+3*(1-ready),0,.54+.46*ready);
  c.scale(.85+.15*ready,1);
  panel(c,[-11,-10,11,-10,11,10+swell,0,7,-11,10-swell],deep,color,1.3);
  device(c,sign,t);
  c.restore();
  panel(c,[-8,-4,-4,-5,4,-5,8,-4,5,-1,2,-1,2,3,-2,3,-2,-1,-5,-1],ready>.5?foam:bone,deep);
  if(frac>.83){
    pose(c,0,0,0,ramp(frac,.83,1));arc(c,0,-1,9,4,0,tau,pale,1.7);c.restore();
  }
}

function approach(c:Brush,v:Approach,t:number,opacity:number,ready:number,payout:number){
  const dx=cos(v.angle),dy=sin(v.angle);
  const hull=1.54*v.hull,reach=Math.max(hull+30,v.gap+6),sx=reach*dx,sy=reach*dy;
  const n=v.sign;
  pose(c,v.pos.x,v.pos.y,0,opacity);
  c.lineCap='round';c.lineJoin='round';
  // Currents curl back along the sides of the hull during the cast-off lock.
  if(ready<1){
    pose(c,0,0,v.angle,1-ready);
    for(const s of sides)for(let j=0;j<3;j++){
      const u=(t*1.25+j/3)%1;
      pose(c,0,0,0,.76*sin(u*pi));
      thread(c,-hull*.9-sin(u*pi)*7,s*6,-hull*.5,s*(hull+u*16),hull*.66,s*(9+u*7),foam,1.9-u);
      c.restore();
    }
    c.restore();
    pose(c,0,-hull-17,0,1-ready);
    wheel(c,t,v.lock);c.restore();
  }
  pose(c,sx,sy+10*(1-opacity));berth(c,n,t,ready,payout);c.restore();
  if(ready>0){
    pose(c,0,0,v.angle,ready);
    for(let j=0;j<3;j++){
      const u=(t*.92+j/3)%1;
      pose(c,hull+(reach-hull)*u,0,0,.65*sin(pi*u));
      for(const s of sides)thread(c,-4,s*7,0,s*7,3,s*5,foam,1.2);
      c.restore();
    }
    const from=hull*.84,length=(reach-from)*payout;
    const arch=-sin(payout*pi)*Math.min(28,length*.65)*(dx<0?-1:1);
    if(payout>0){
      for(const [color,width] of [[deep,4.5],[hemp,2.35]] as const)
        thread(c,from,0,from+length*.5,arch,from+length,0,color,width);
      for(let j=5;j<length;j+=6){
        const q=j/length;
        thread(c,from+j-1,2*q*(1-q)*arch-1,from+j,2*q*(1-q)*arch,from+j+1,2*q*(1-q)*arch+1,'#96623a',1);
      }
    }
    arc(c,from+length,0,5,3.8,0,tau,deep,3.8);
    arc(c,from+length,0,5,3.8,0,tau,bone,1.8);
    c.restore();
  }
  c.restore();
}

/** Keep the trailing rope for a short withdrawal, never across a zone load.
 *  No random sampling or render-time changes to the actual landing timer. */
export class MooringCue {
  private seen?:Approach;
  get active(){ return !!this.seen; }
  private world?:World;
  private fade=0;
  private ready=0;
  private last=0;
  private payout=0;
  draw(c:Brush,w:World,aim:{x:number;y:number}|null){
    const v=w.voyageLandingView(),t=w.time;
    if(!w.sailing||this.world!==w||t<this.last||t-this.last>.5){
      this.fade=this.ready=this.payout=0;this.seen=undefined;this.world=w;
    }
    if(!w.sailing||(!this.seen&&!v))return;
    const dt=Math.max(0,Math.min(.06,t-this.last));this.last=t;
    this.fade=Math.max(0,Math.min(1,this.fade+dt*(v?6:-5)));
    if(v){
      this.seen=v;
      this.ready=Math.max(0,Math.min(1,this.ready+dt*(v.ready?8:-8)));
    }
    const site=this.seen;
    if(!site||this.fade<=0){this.seen=undefined;return;}
    // Retract slack on a broken dwell. Positive progress stays exactly on the driver.
    this.payout=v?.frac || Math.max(0,this.payout-6*dt);
    approach(c,site,t,ease(this.fade),ease(this.ready),this.payout);
    if(v?.isle && v.ready && aim){
      const x=v.pos.x+cos(v.angle)*Math.max(1.54*v.hull+30,v.gap+6);
      const y=v.pos.y+sin(v.angle)*Math.max(1.54*v.hull+30,v.gap+6);
      if(Math.hypot(aim.x-x,aim.y-y+13)<30||Math.hypot(aim.x-v.pos.x,aim.y-v.pos.y)<v.hull*1.7){
        c.save();c.font='bold 11px Verdana';c.textAlign='center';c.strokeStyle=deep;c.lineWidth=3;
        c.strokeText(v.isle,x,y-39);c.fillStyle=pale;c.fillText(v.isle,x,y-39);c.restore();
      }
    }
  }
}
