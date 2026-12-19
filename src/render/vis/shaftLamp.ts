import { VIS_CFG } from './visConfig';
import { type Brush, arc, brass, pale, pi, pose, sides, sin, tau } from './keeperBrush';
import { ease, oval, panel, thread } from './odysseyBrush';
import { aqua, gold, line, night } from './waymarkBrush';
import { mixHex } from '../../core/math';

const cfg=VIS_CFG.shaftLamp;

/** Project onto a safe rectangle, leaving the haul and the quickbar clear.
 * The flame follows the light meter. The rope always points out of the dive. */
export function shaftBearing(w:number,h:number,sx:number,sy:number,ui=1){
  const dx=sx-w/2,dy=sy-h/2,dist=Math.hypot(dx,dy);
  const size=Math.min(ui,w/260,h/220);
  const outside=Math.max(-sx,-sy,sx-w,sy-h);
  if(outside<=-cfg.blend*size||!dist||size<=0)return;
  const rx=w/2-cfg.inset*size;
  const reserve=dy<0?cfg.top*size:Math.min(cfg.bottom*size,h*.26);
  const ry=h/2-reserve;
  const k=1/Math.max(Math.abs(dx)/rx,Math.abs(dy)/ry);
  return {x:w/2+dx*k,y:h/2+dy*k,angle:Math.atan2(dy,dx),size,alpha:ease(.5+outside/(cfg.blend*2*size))};
}

export function drawShaftLamp(c:Brush,w:number,h:number,sx:number,sy:number,light:number,time:number,quiet:boolean,ui:number){
  const b=shaftBearing(w,h,sx,sy,ui);
  if(!b)return;
  const t=quiet?0:time,phase=t*cfg.speed,travel=quiet?.55:.5-.5*Math.cos(phase*tau);
  pose(c,b.x,b.y,0,b.alpha);c.scale(b.size,b.size);
  c.lineJoin='round';c.lineCap='round';
  // The copper ferrule and turquoise steel point turn. Gravity holds the
  // lift and flame upright, including when the climb lies behind the hero.
  pose(c,0,0,b.angle);
  line(c,-21,0,20,0,night,4);line(c,-21,0,20,0,brass,1.7);
  for(let i=0;i<3;i++)line(c,-21+i*3,1,-20+i*3,-1,pale,1);
  pose(c,1.6*travel,0);
  panel(c,[12,-6,25,0,12,6,15,0],'#28787b',night,2);
  panel(c,[13,-5,24,0,16,0],aqua,aqua,.9);
  line(c,17,2,21,.5,'#c5ffff',1.3);
  c.restore();c.restore();
  panel(c,[-10,12,-10,-10,0,-16,10,-10,10,12,0,15],night,'#59898b',1.35);
  for(const s of sides){
    line(c,s*8,-9,s*8,10,'#a78660',1.5);
    line(c,s*5,-10,s*5,9,'#508085',.9);
    for(let j=0;j<3;j++){
      const y=10-((quiet?2:phase*18)+j*6)%18;
      line(c,s*5,y,s*8,y-1,aqua,1.2);
    }
  }
  pose(c,0,-11,phase*pi);
  oval(c,0,0,4,4,night);arc(c,0,0,3.3,3.3,0,tau,brass,1.6);
  line(c,-2,0,2,0,pale,1);line(c,0,-2,0,2,pale,1);c.restore();
  const y=5-6*travel;
  line(c,0,-7,0,y,aqua,1.3);
  pose(c,0,y);
  const warm=mixHex('#ee4526',gold,light),reach=4+light*4;
  oval(c,0,0,6,7,light<.3?'#591f14':'#58422c');
  panel(c,[-5,-3,0,-6,5,-3,4,5,-4,5],'#4b3025',warm,1.35);
  thread(c,-2,2,sin(6*t)*3,1,0,3-reach,warm,3);
  oval(c,.4,1,1.5,1+2*light,pale);
  line(c,-6,6,6,6,brass,2);line(c,-4,7,4,7,pale,1);
  c.restore();c.restore();
}
