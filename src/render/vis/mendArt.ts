import type { MendCue } from '../../engine/mendCue';
import { type Brush, arc, brass, dusk, frond, glint, oval, pale, panel, paw, pearl, pi, pose, ramp, sides, sin, tau, thread } from './callingBrush';
import { drop, line, unit } from './waymarkBrush';

const verdigris='#65ddb3', gold='#ffdb83';
const phase=(m:MendCue)=>unit(1-m.left/m.duration);
export function mendFade(m:MendCue):number {
  const t=phase(m);
  return ramp(t,0,.11)*(1-ramp(t,.57,1));
}

function fringe(c:Brush,trim:MendCue['trim'],open:number,t:number,col:string){
  const reach=4+open*5;
  if(trim==='halo'){
    arc(c,0,0,reach,reach,-pi*.5,(-.5+2*open)*pi,dusk,2.7);
    arc(c,0,0,reach,reach,-pi*.5,(-.5+2*open)*pi,gold,1.1);
  }else if(trim==='crown'){
    pose(c,0,-5-3*open);
    panel(c,[-6,-2,-3,0,0,-4,3,0,6,-2,4,2,-4,2],gold);c.restore();
  }else for(const s of sides){
    pose(c,0,0);c.scale(s,1);
    switch(trim){
      case 'plume':
        for(let j=2;j>=0;j--){
          pose(c,3,1+j*.8,.19+j*.21-open*.65);
          frond(c,reach-j*1.8,3,-1,j===0?pale:col,gold);c.restore();
        }
        break;
      case 'wave':
        for(let i=0;i<2;i++)arc(c,2,0,reach-3+i*2,5+i,-.9,.9,i?col:pale,1.3);
        break;
      case 'leaf':
        pose(c,1,5,-.25-open*.31);frond(c,reach+1,5,-1,verdigris,pale);c.restore();
        break;
      case 'horn':
        panel(c,[2,4,reach-2,2,reach,-6,reach+1,1,reach-2,5,3,6],gold);
        break;
      case 'rays':
        for(let j=-1;j<=1;j++){
          pose(c,0,0,j*.7);line(c,6,0,reach+1,0,gold,1.6);c.restore();
        }
        break;
      case 'spray':
        for(let j=0;j<2;j++)glint(c,reach-j*2,5-10*t-j*5,2.1-j*.6,j?col:pale);
        break;
    }
    c.restore();
  }
}

function silhouette(c:Brush,m:MendCue,t:number,open:number,col:string){
  const beat=sin(pi*t),lift=1-open;
  switch(m.shape){
    case 'cross':
      panel(c,[-2,-6,2,-6,2,-2,6,-2,6,2,2,2,2,6,-2,6,-2,2,-6,2,-6,-2,-2,-2],verdigris);
      glint(c,0,0,2+beat*2);break;
    case 'joint':
      // The golem repairs itself from the spine out. Each rib closes
      // around the warm marrow a little later than the one above.
      line(c,0,-6,0,6,dusk,3.8);line(c,0,-6,0,6,col,2);
      for(let j=0;j<3;j++)for(const s of sides){
        const y=j*3.4-5;
        const gap=3*(1-ramp(t,.02+j*.065,.29+j*.065));
        pose(c,s*gap,y);c.scale(s,1);
        thread(c,0,0,7-j,0,5-j,3,dusk,3.2);
        thread(c,0,0,7-j,0,5-j,3,pale,1.6);
        c.restore();
      }
      glint(c,0,3-6*open,2.5,verdigris);break;
    case 'shield':
      panel(c,[0,-6,5,-4,4,2,0,7,-4,2,-5,-4],col);
      panel(c,[0,-4,3,-3,2,1,0,4],dusk,dusk,.5);glint(c,0,-1,2.7);break;
    case 'bone':
      for(const s of sides){
        pose(c,0,0,s*(.3+open*.55));
        line(c,0,-5,0,5,dusk,4.2);line(c,0,-5,0,5,pale,2.5);
        for(const j of sides)for(const k of sides)oval(c,k,j*5,1.4,1.6,pale);
        c.restore();
      }
      pearl(c,0,0,1.55,verdigris);break;
    case 'drop':drop(c,0,2*lift,.85,col);break;
    case 'cell':
      for(const s of sides){
        pose(c,s*4*open,-2,s*.6);oval(c,0,0,2.4,3.7,pale);c.restore();
      }
      panel(c,[0,-4,4,-2,4,2,0,6,-4,2,-4,-2],gold);
      line(c,-3,1,3,1,brass,1.6);break;
    case 'wing':
      for(const s of sides)for(let i=2;i>=0;i--){
        pose(c,0,2+i*.65);c.scale(s,1);c.rotate(.12-open*.75+i*.27);
        frond(c,10-i*2,3.8,-2,i===0?pale:col,gold);c.restore();
      }
      pearl(c,0,1,1.5,gold);break;
    case 'palm':
      for(let j=-1;j<=2;j++)line(c,-.7+j*2,1,-.7+j*2,-open*(6-Math.abs(j)),col,1.7);
      panel(c,[-4,-1,4,-1,3,4,0,6,-3,4,-7,-2,-6,-3,-4,0],col,dusk,.75);
      glint(c,0,1,2.6);break;
    case 'note':
      pose(c,0,0,-lift*.48);
      panel(c,[-1,4,-1,-7,6,-4,5,-1,1,-3,1,4],col);
      oval(c,-2,4,3.7,2.6,pale,-.48);c.restore();break;
    case 'bell':
      pose(c,0,-1,.6*sin(t*tau*2)*lift);
      pearl(c,-2*sin(t*tau),6,1.6,gold);
      panel(c,[-6,4,-4,1,-3,-4,0,-6,3,-4,4,1,6,4],gold);
      line(c,-2,-2,-2,1,pale,1.4);c.restore();break;
    case 'sun':
      for(let i=0;i<8;i++){c.rotate(pi/4);line(c,4,0,4+3*open,0,gold,1.3);}
      pearl(c,0,0,3.4,col);break;
    case 'cup':
      panel(c,[-6,-5,6,-5,4,0,1,2,1,4,4,6,-4,6,-1,4,-1,2,-4,0],gold);
      oval(c,0,-5,4.6,1.5,col);glint(c,0,-4-2*open,2.3);break;
    case 'rain':
      for(let i=-1;i<=1;i++){
        const x=5*i,y=-3*Math.abs(i)+2-6*lift;
        const size=i ? .39 : .54;
        drop(c,x,y,size+.12,dusk);
        drop(c,x,y,size,i ? '#93dafa' : '#d2fcff');
      }
      break;
    case 'stream':
      for(let j=-1;j<=1;j++){
        const h=j*3.7;
        thread(c,-6,h+1,-2,h-5*open,1,h,col,1.9);
        thread(c,1,h,4,h+3*open,6,h-1,pale,1.5);
      }
      break;
    case 'sword':
      pose(c,0,-lift*5);
      panel(c,[0,-8,2,-5,1,2,5,1,5,3,1,4,1,7,-1,7,-1,4,-5,3,-5,1,-1,2,-2,-5],pale);
      line(c,-3,2,3,2,brass);glint(c,0,2,beat*3);c.restore();break;
    case 'shoot':
      thread(c,0,6,-2,2,0,-5*open,pale,1.3);
      for(const s of sides){
        pose(c,0,s,-open*.66*s);c.scale(s,1);frond(c,7,4.8,-1,verdigris,pale);c.restore();
      }
      pearl(c,0,-5*open,1.7,col);break;
    case 'pulse':
      for(const s of sides)line(c,s*4,0,s*(4+open*4),0,verdigris,1.7);
      line(c,-4,0,-1,-6*open,pale);line(c,-1,-6*open,1,5*open,pale);line(c,1,5*open,4,0,pale);break;
    case 'candle':
      panel(c,[-3,0,3,0,3,6,-3,6],pale);
      oval(c,0,0,3,1,brass);
      drop(c,sin(t*tau)*.65,-3,.32+.15*open,gold);break;
    case 'moon':
      pose(c,0,0,-.5*lift);c.beginPath();c.moveTo(2,-6);
      c.bezierCurveTo(-9,-5,-7,10,6,5);c.quadraticCurveTo(-2,3,2,-6);
      c.fillStyle=col;c.fill();glint(c,4,-2,2.6);c.restore();break;
    case 'banner':
      line(c,-4,-6,-4,6,pale,1.6);
      panel(c,[-3,-6,6*open,-4,4*open,-1,6*open,2,-3,0],col);
      glint(c,0,-2,2);break;
    case 'phial':
      panel(c,[-2,-6,2,-6,2,-2,5,2,3,6,-3,6,-5,2,-2,-2],dusk,pale);
      oval(c,0,4-1.5*open,3,1+1.5*open,col);glint(c,-1,1,1.8);break;
    case 'paw':paw(c,0,0,-.25*lift,1,col);break;
    case 'link':
      for(const s of sides){
        pose(c,s*(2.6+3*lift),0,-s*.65);
        arc(c,0,0,3,5,0,tau,dusk,3.5);arc(c,0,0,3,5,0,tau,col,1.7);c.restore();
      }
      glint(c,0,0,beat*2.5);break;
    case 'bolt':
      panel(c,[1,-7,5,-7,1,-1,5,-1,-4,8,-1,1,-5,1],col);
      glint(c,1,-1,beat*2);break;
    case 'frost':
      for(let i=0;i<6;i++){
        c.rotate(pi/3);
        line(c,0,0,6*open,0,col,1.4);
        for(const side of sides)line(c,3*open,0,5*open,side*1.8,col,1);
      }
      pearl(c,0,0,1.4,pale);break;
    case 'flame':
      panel(c,[0,6,-5,3,-5,-2,-3,0,0,-4-4*open,2,-1,4,-4,5,2],gold);
      drop(c,0,2,.42,'#ff854f');break;
  }
}

export function crest(c:Brush,m:MendCue,x:number,y:number,scale:number,reduced:boolean){
  const t=reduced ? .43 : phase(m),open=ramp(t,0,.36);
  const size=scale*(m.quiet ? .84 : 1)*(.72+.28*open+.09*Math.min(1,(m.to-m.from)*4));
  pose(c,x,y+(reduced?0:3*(1-open)-2*ramp(t,.55,1)),0,mendFade(m));
  c.scale(size,size);c.lineJoin=c.lineCap='round';
  const col=m.tint||verdigris;
  // A cool inky shadow separates pale shapes from overlapping ground light.
  oval(c,0,1,7,5,'rgba(9,21,26,.46)');
  if(m.trim)fringe(c,m.trim,open,t,col);
  silhouette(c,m,t,open,col);
  c.restore();
}

/** Share the ordinary overhead's displacement, reveal gate and true width. */
export function mendMeter(c:Brush,m:MendCue,x:number,y:number,width:number,frac:number,crestX:number,crestY:number,reduced:boolean){
  const end=Math.min(frac,m.to);
  if(end<=m.from)return;
  const start=x+width*m.from,w=width*(end-m.from);
  const highlight=reduced?1:ramp(phase(m),0,.34);
  pose(c,start,y,0,mendFade(m));
  c.fillStyle=verdigris;c.fillRect(0,0,w,4);
  c.fillStyle=pale;c.fillRect(0,0,w,1.35);
  glint(c,highlight*w,1.5,2.8);
  c.restore();
  crest(c,m,crestX,crestY,.9,reduced);
}

/** Use the owner's open lower rim. Never cover the fill line or digits. */
export function mendVessel(c:Brush,m:MendCue,x:number,y:number,r:number,frac:number,reduced:boolean){
  if (frac<=m.from) return;
  const a=.34*pi;
  const sweep=.31*(reduced?1:ramp(phase(m),0,.33));
  pose(c,x,y,0,mendFade(m));arc(c,0,0,r,r,a-sweep,a+sweep,verdigris,2.5);c.restore();
  crest(c,m,x+Math.cos(a)*r,y+sin(a)*r,Math.min(1.52,r/28),reduced);
}
