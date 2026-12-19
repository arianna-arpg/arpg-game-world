import { type Brush, arc, bone, brass, dusk, ember, frond, glint, oval, pale, panel, pearl, pi, pose, ramp, sides, sin, tau, thread } from './callingBrush';

// Painted in the rite layer. The frozen world's normal effect timeline
// cannot advance while a timed harvest is holding the pause control.
function sprig(c:Brush,id:string|undefined,ink:string,q:number) {
  const lift=sin(pi*q);
  switch(id) {
    case 'amberbole':
      thread(c,0,9,8,6,18,-13,'#60391f',5);
      thread(c,0,8,8,6,18,-13,brass,2);
      thread(c,9,-1,17,-5,23,-3,brass,2);
      for(let i=0;i<2;i++) {
        const y=i?-10:-3,x=i?13:22;
        thread(c,x,y,x-1,y+5,x,y+10*q,ink,1.8);
        pearl(c,x,y+10*q,3.7,ink);
      }break;
    case 'gloomcap':
      for(let i=0;i<2;i++) {
        pose(c,6+13*i,7+4*i,.35*i); const h=18-i*6;
        thread(c,0,0,4,-h/2,0,-h,bone,4);
        panel(c,[-9,-h, -6,-h-5,0,-h-7,6,-h-5,9,-h,3,-h+2,-5,-h+2],'#467f87');
        oval(c,0,-h,8,1.8,ink);pearl(c,-2,-h-4,1.2,pale);
        glint(c,3+4*i,-h-4-13*q,lift*4,ink);c.restore();
      }break;
    case 'geode':
      for(let i=-1;i<=1;i++) {
        pose(c,7+i*4,10,.48+.52*i*q);
        const h=23-6*Math.abs(i);
        panel(c,[-4,0,-4,-h,0,-h-6,5,-h,3,0],'#845eb0');
        panel(c,[0,-h-6,4,-h,2,0,0,-3],ink,dusk,.5);
        glint(c,0,-h-5,1+lift*4,pale); c.restore();
      }break;
    case 'sunstone':
      pose(c,12,0,pi*q*.56);
      for(let i=0;i<10;i++){
        c.rotate(tau/10);panel(c,[-2,-8,0,-13-4*(i%2),2,-8],ink);
      }
      pearl(c,0,0,7,brass);glint(c,0,0,6);c.restore();break;
    case 'frostvein':
      pose(c,12,0,-.8*q);
      for(let i=0;i<6;i++) {
        c.rotate(pi/3);thread(c,0,0,0,-8,0,-16,ink,2.4);
        for(const s of sides)thread(c,0,-7,3*s,-9,5*s*q,-12,pale,1.6);
      }
      pearl(c,0,0,3.5,'#69add3');c.restore();break;
    case 'marrowheap':
      thread(c,2,-14,9,1,3,13,dusk,6);thread(c,2,-14,9,1,3,13,ink,3);
      for(let i=0;i<4;i++){
        const y=-10+i*6;
        thread(c,4,y,25-i*3,y-10*q,21-i*2,y+2,dusk,5);
        thread(c,4,y,25-i*3,y-10*q,21-i*2,y+2,ink,2.8);
        pearl(c,4,y,2.7,bone);
      }break;
    case 'cinderbloom':
      for(let i=0;i<4;i++) {
        pose(c,4+i*4,9,-pi/2+i*.18);
        const b=6*sin(10*q+i),h=14+10*sin(i+q*4)**2;
        frond(c,h+4,9,b,'#b43c27',ember);frond(c,h*.8,5,b,ink,pale);
        glint(c,h+9*lift,b,3*lift,brass); c.restore();
      }break;
    case 'tideglass':
      pose(c,10,0,-q*1.4);
      for(let i=0;i<2;i++) {
        c.rotate(pi);arc(c,0,0,13,11,0,pi,'#469799',5);
        arc(c,1,1,14,12,0,pi,ink,2.3);arc(c,-8,0,5,5,pi,tau+.8,ink,3);
      }
      pearl(c,0,0,3.5,ink);c.restore();break;
    case 'cropstone':
      pose(c,2,12,-1.08+.18*lift);thread(c,0,0,17,-2,31,0,brass,2);
      for(let i=0;i<4;i++)for(const s of sides) {
        const x=9+i*5;oval(c,x,s*3,5,2.6,ink,s*.7);
        thread(c,x+2,4*s,x+5,s*7,x+9,s*7,bone,1);
      }
      c.restore();break;
    default: // Aetherbloom and the unfurling bud of an unauthored node.
      pose(c,12,0,q*.7);
      for(let i=0;i<7;i++){
        c.rotate(tau/7);frond(c,9+7*q,7,3,ink,'#c897ca');
      }
      pearl(c,0,0,5,'#9b64b0');glint(c,0,0,5+3*lift);c.restore();
  }
}

export function paintHarvestHold(c:Brush,x:number,y:number,width:number,id:string|undefined,ink:string,t:number) {
  const up=ramp(t,0,.22),down=ramp(t,.67,1),k=up*(1-down);
  const q=ramp(t,0,.68),snap=ramp(t,.14,.33);
  pose(c,x,y,0,k);
  c.lineCap=c.lineJoin='round';
  for(const s of sides){
    pose(c,s*(width/2+6+12*(1-k)),0);
    c.scale(s*k,k);
    sprig(c,id,ink,q); c.restore();
  }
  // A caught pause glyph, clear of the keycaps and of the live timer.
  pose(c,0,-32-4*k,.09*sin(snap*tau));
  oval(c,0,0,15,15,dusk);
  arc(c,0,0,14,14,0,tau*up,ink,1.8);
  for(const s of sides) thread(c,4*s,-7,4*s,0,4*s,7,bone,4.5);
  thread(c,-10,10,-10+10*snap,10-10*snap,-10+20*snap,10-20*snap,dusk,6);
  thread(c,-10,10,-10+10*snap,10-10*snap,-10+20*snap,10-20*snap,'#ff6347',3.3);
  glint(c,-10+20*snap,10-20*snap,4*sin(pi*snap));c.restore();c.restore();
}
