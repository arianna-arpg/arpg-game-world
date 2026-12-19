import type { Shrine } from '../../data/callingArt';
import { type Brush, arc, bone, brass, cos, dusk, dust, fly, frond, gear, glint, green, oval, pale, panel, paw, pearl, pi, pose, ramp, sea, sides, silver, sin, tau, thread, vapour, wake } from './callingBrush';

type Response = (c:Brush,t:number,open:boolean,bearing:number)=>void;
// Work in site space. Only loose particles follow the visitor's bearing.
export const responses:Record<Shrine,Response> = {
  greenwarden(c,t,open,a) {
    const up=ramp(t,0,.29),q=ramp(t,.22,.68),bend=open?0:q;
    const x=-18*bend,y=13-31*up+30*bend;
    thread(c,0,15,9,-14*up,x,y,dusk,6);
    thread(c,0,15,9,-14*up,x,y,'#a7cb72',3);
    for (const s of sides) {
      pose(c,4,6,-pi/2+s*(.3+.91*up)); frond(c,19,8,5*s,green,bone); c.restore();
      for(let i=0;i<3;i++){
        pose(c,x,y,-pi/2+s*(.16+i*.22+(open?q*i*.45:-.2*q))-bend*1.9);
        frond(c,17+i,7,s*3,i===1?'#cee575':'#50995b',pale); c.restore();
      }
    }
    const k=ramp(t,.38,.94);
    pose(c,x+(open?64*cos(a)*k:-12*k),y+(open?(64*sin(a)+33)*k:24*k)-8*sin(pi*k),a+5*k,sin(pi*k));
    frond(c,16,9,4,open?'#d4ed65':'#aa8658',pale);c.restore();
    if(open) glint(c,x,y,10*sin(pi*q));
  },
  stonewrought(c,t,open){
    for (const s of sides) for(let i=0;i<3;i++){
      const k=ramp(t,i*.06,.32+i*.07),lift=open?k:k*(1-ramp(t,.36,.56));
      pose(c,s*((open?15:8)+(open?7:11)*lift),26-i*15-(open?22:12)*lift,s*lift*.16);
      panel(c,[-7,6,-9,-3,-4,-10,5,-8,9,3,6,7],'#837969');
      panel(c,[-9,-3,-4,-10,5,-8,2,-4,-4,-1],'#c0b6a6',dusk,.7);
      thread(c,-5,2,-3,-2,6,-4,open?bone:brass,1.6);c.restore();
    }
    for(const s of sides){
      if(!open)dust(c,t-.48,s*8,27,s,'#ccac89');
      else for(let i=0;i<6;i++){
        const q=ramp(t,.08+.047*i,.19+.047*i),x=i%2?11:3,y=25-8*i;
        thread(c,x*s,y,x*s,y+1,(x+(14-2*x)*q)*s,y-8*q,'#f6bc57',2.8);
        glint(c,x*s,y,6*sin(q*pi));
      }
    }
  },
  packwarden(c,t,open){
    const blink=ramp(t,.03,.22)*(open?1:1-ramp(t,.29,.59));
    for(const s of sides){
      pose(c,s*8,-7,s*-.27,blink);
      oval(c,0,0,7,4*blink,dusk); oval(c,0,0,5,2.6*blink,'#f3d869');oval(c,0,0,1.3,3*blink,dusk);c.restore();
      for(let i=0;i<(open?5:3);i++){
        const delay=i*(open?.109:.09)+(s>0?.038:0);
        const q=ramp(t,delay,delay+.32);
        const a=.31+i*.61;
        paw(c,s*(open?33*sin(a):17+i*8),open?11+32*cos(a):18-i*11,s*(open?pi-a:2.1),sin(pi*q),open?'#d2fda1':'#b1a385');
      }
    }
  },
  swordsaint(c,t,open){
    const q=ramp(t,.1,.47),gap=open?10*q:7*(1-q);
    for(const s of sides){
      pose(c,s*gap,1);c.scale(s,1);
      panel(c,[0,23,0,-27,13,-20,18,-9,17,23],'#505466');
      panel(c,[3,18,3,-19,10,-15,13,-6,13,18],'#303241',silver,.8);
      pearl(c,7,3,2,brass); c.restore();
    }
    if(open){
      const u=ramp(t,.25,.64);
      pose(c,0,19-21*u,0,q);
      panel(c,[-3,1,-3,-25,0,-34,4,-25,3,1],silver,pale,1);
      thread(c,-7,1,0,-3,7,1,brass,3); glint(c,0,-31,10*sin(pi*u));c.restore();
    }else{
      thread(c,0,-19,0,0,0,16,silver,5*(1-q)+.01);
      pose(c,0,-12+20*ramp(t,.32,.52),0,q);panel(c,[-21,-3,21,-3,21,3,-21,3],'#96683d',bone,1);c.restore();
      for(const s of sides)dust(c,t-.48,13*s,7,s,brass);
    }
  },
  enginewright(c,t,open){
    const q=ramp(t,.02,.32),u=ramp(t,.32,.81);
    const angle=open?q*.57+u*2.35:q*.85-.61*ramp(t,.33,.47);
    gear(c,-10,5,16,angle,open?brass:'#985638');
    gear(c,18-q*5,-8,13,-angle+.33,open?'#dfc585':'#8a776c');
    pose(c,-23,-19,open?-.4+.29*sin(6*angle):-.7+.95*q);
    panel(c,[-3,0,0,-5,6,-2,3,16,-2,20],silver);
    pearl(c,1,0,2,brass);c.restore();
    if(open)glint(c,4,-2,7*Math.abs(sin(6*angle)));
    else dust(c,t-.29,-9,-11,1,brass);
  },
  stillmind(c,t,_,a){
    const q=ramp(t,.16,.71);
    for(const s of sides)vapour(c,t,s*21,-26,9,-35,'#baf7ed');
    for(let i=0;i<3;i++){
      const u=ramp(t,.09+i*.1,.67+i*.1);
      pose(c,0,13,0,sin(pi*u));arc(c,0,0,39*u,16*u,0,tau,i===1?sea:pale,1.65);c.restore();
    }
    pearl(c,55*q*cos(a),9+55*q*sin(a)-20*sin(pi*q),5,sea);
    glint(c,55*q*cos(a),9+55*q*sin(a)-20*sin(pi*q),10*sin(pi*q));
  },
  swarmlord(c,t,open,a){
    for(let i=0;i<6;i++){
      const angle=i*pi/3,x=17*cos(angle),y=7+17*sin(angle),q=ramp(t,.045*i,.32+.045*i);
      pose(c,x,y);
      panel(c,[-10,0,-5,-8,5,-8,10,0,5,8,-5,8],dusk,brass,1.4);
      const h=open?1-q:q;
      c.scale(.01+h,.01+h);
      panel(c,[-8,0,-4,-7,4,-7,8,0,4,7,-4,7],open?'#e1ae38':'#94633a',bone,.65);c.restore();
      const u=open?ramp(t,.19+.04*i,.67+.047*i):0;
      pose(c,x+67*u*cos(a),y+67*u*sin(a)-(13+7*cos(i))*sin(pi*u)+10*u,0,open?sin(pi*u):1-q);
      fly(c,0,0,a+1.1+.37*sin(i*7+u*6),t+i,open?1:1-q);c.restore();
    }
  },
  harborwarden(c,t,_,a){
    const q=ramp(t,.02,.7);
    for(let i=0;i<2;i++)wake(c,16+7*i,ramp(t,i*.16,.66+i*.16));
    for(let i=0;i<32;i++){
      const u=q*i/31,b=8*u+a,x=cos(b)*21*(1-u)+cos(a)*63*u*u,y=sin(b)*17*(1-u)+sin(a)*63*u*u+4;
      oval(c,x,y,3.4,3.4,dusk);oval(c,x,y,2.6,2.6,i%2?bone:brass);
      if(i===31)pearl(c,x,y,4.5,sea);
    }
  },
};
