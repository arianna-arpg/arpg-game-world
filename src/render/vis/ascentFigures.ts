import type { AscentClass } from '../../data/ascentArt';
import { type Brush, arc, bone, brass, cos, dusk, dust, ember, fly, frond, glint, green, oval, pale, panel, paw, pearl, pi, pose, ramp, sides, silver, sin, tau, thread, vapour, wake, wine } from './callingBrush';

type Gesture=(c:Brush,t:number,tint:string)=>void;
function mirror(c:Brush,s:number,x:number,y:number,a=0,alpha=1){
  pose(c,x*s,y,s*a,alpha); c.scale(s,1);
}

/** The outer gesture comes first, leaving the middle for a stable, legible
 * signature. t is the local reveal clock, independent of the frame rate. */
export const gestures:Record<AscentClass,Gesture>={
  warrior(c,t) {
    for(const s of sides){
      mirror(c,s,0,0,1.6*t);
      arc(c,0,0,24,21,-2.4,-2.4+2.44*t,silver,3);
      arc(c,0,0,20,18,-2.4,-2.4+2.44*t,brass,1.5);
      glint(c,24*cos(-2.4+2.44*t),21*sin(-2.4+2.44*t),6*sin(pi*t));c.restore();
    }
  },
  magician(c,t,tint){
    for(const s of sides)for(let i=0;i<3;i++){
      const q=ramp(t,i*.09,.36+i*.1);
      mirror(c,s,0,6,-(1-q)*1.2);
      panel(c,[0,-5,16,-12,21,-9,21,8,0,12],i?bone:tint);
      thread(c,1,8,9,2,18,5,brass,1);c.restore();
      glint(c,17*s,3-22*q,4*sin(pi*q),silver);
    }
  },
  rogue(c,t){
    for(const s of sides){
      mirror(c,s,16*ramp(t,.03,.58),0,t*.43,1-.7*t);
      panel(c,[0,-21,10,-8,5,7,9,18,-6,10,-4,0,-11,-6],dusk,'#957b96');
      thread(c,-6,-5,0,-7,5,-4,silver,1);c.restore();
    }
    glint(c,34*t-17,14-31*t,9*sin(pi*t));
  },
  berserker(c,t){
    for(const s of sides){
      mirror(c,s,0,0,1.24-2.07*ramp(t,.04,.5));
      arc(c,0,0,20,20,-pi/2-.18,-.06,wine,3);
      thread(c,0,19,0,0,0,-17,brass,3);
      panel(c,[-8,-19,9,-23,13,-10,-7,-13],wine,bone);c.restore();
      dust(c,t-.26,0,-10,s,ember);
    }
  },
  sorcerer(c,t,tint){
    for(let i=0;i<3;i++){
      const a=i*tau/3+t*4.4,r=28-15*t;
      arc(c,0,0,r,r*.79,a-1.4,a,tint,1.8);pearl(c,r*cos(a),r*.79*sin(a),4,tint);
    }
  },
  ranger(c,t,tint){
    for(let i=-2;i<=2;i++){
      pose(c,0,4,i*.53*t);
      thread(c,0,15,0,0,0,-20,bone,1.8);
      panel(c,[-4,-14,0,-24,4,-14,0,-16],silver);
      for(const s of sides)thread(c,s*4,17,s*3,11,0,7,tint,2);c.restore();
    }
  },
  guardian(c,t){
    for(let i=-2;i<=2;i++){
      const q=ramp(t,Math.abs(i)*.09,.5+Math.abs(i)*.09);
      pose(c,10*i,0,.08*i,sin(pi*q));
      panel(c,[-1,-24,1,-24,4,20,-4,20],pale,bone);c.restore();
    }
    for(const s of sides)dust(c,t-.35,0,13,s,bone);
  },
  summoner(c,t,tint){
    for(const s of sides){
      const a=.28+t*3.7;
      mirror(c,s,21*sin(a),14*cos(a),sin(a)*.5);
      panel(c,[-6,0,-4,-5,0,-8,6,-3,4,7,8,13,-4,7],tint,pale,1);
      for(const j of sides)oval(c,j*2,-2,1,2,dusk);c.restore();
    }
  },
  swashbuckler(c,t,tint){
    pose(c,0,0,t*5);
    arc(c,0,0,21,21,.1,pi,tint,4);arc(c,0,0,20,20,pi+.1,tau,bone,2);
    for(const s of sides)pearl(c,20*s,0,3,brass);c.restore();wake(c,12,t);
  },
  juggernaut(c,t,tint){
    for(const s of sides)for(let i=0;i<3;i++){
      mirror(c,s,25-10*ramp(t,i*.11,.32+i*.1),10-i*11,(1-t)*.19);
      panel(c,[-6,-5,1,-8,7,-4,8,5,-5,6],'#496580',silver);
      thread(c,-4,3,2,-3,5,-2,tint,2);c.restore();
    }
  },
  pyromancer(c,t){
    for(const s of sides)for(let i=0;i<5;i++){
      const q=ramp(t,.064*i,.37+.064*i);
      mirror(c,s,1,8,-.07-i*.28+.12*sin(i+t*9),q);
      frond(c,25+i,11,-7,i%2?wine:ember,bone);c.restore();
      glint(c,s*(22-2*i),12-34*q,4*sin(pi*q),ember);
    }
  },
  assassin(c,t){
    for(const s of sides){
      const q=ramp(t,.08,.51);
      mirror(c,s,28-38*q,12-18*q,-.92);
      frond(c,20,6,-3,'#506ca2',silver);c.restore();
    }
    pose(c,0,0,.16,sin(pi*t));panel(c,[-29,1,1,-2,29,0,-2,2],silver,pale,1);c.restore();
  },
  necromancer(c,t,tint){
    for(const s of sides){
      for(let i=0;i<3;i++){
        const k=ramp(t,i*.08,.5+i*.08);
        thread(c,s*6,18-i*9,s*28*k,17-i*8,s*19,-2-i*8,bone,2.5);
      }
      const x=s*(9+15*sin(t*pi)),y=14-32*t;
      thread(c,x,y,s*27,y+6,x,y+13,tint,3);pearl(c,x,y,4,tint);
    }
  },
  cleric(c,t,tint){
    for(const s of sides){
      vapour(c,t,17*s,16,10,36,tint);
      mirror(c,s,0,0);arc(c,0,0,21,20,-pi/2,-pi/2+pi*t,bone,2);c.restore();
    }
    glint(c,0,-20,7*t);
  },
  tamer(c,t,tint){
    for(let i=0;i<6;i++){
      const u=ramp(t,i*.105,.42+i*.11);
      paw(c,(i%2?1:-1)*(17+3*sin(i)),14-6*i,.37*cos(i),sin(pi*u),i%2?tint:bone);
    }
  },
  breaker(c,t){
    for(const s of sides){
      dust(c,t-.18,s*3,8,s,brass);
      for(let i=0;i<3;i++){
        const q=ramp(t,i*.09,.3+i*.09);
        mirror(c,s,3+i*7,14,.18*i);
        panel(c,[-5,3,-6,-3,0,-(19+6*i)*q,6,-6,5,5],'#905c37',dusk);
        thread(c,-2,0,-2,-5,0,-19*q,ember,1.4);c.restore();
      }
    }
  },
  vanguard(c,t,tint){
    for(const s of sides){
      mirror(c,s,17*ramp(t,.01,.46),14-17*ramp(t,0,.76),.16);
      panel(c,[-10,-12,0,-17,11,-12,10,7,0,16,-9,7],'#485d71',tint,2);
      thread(c,0,-13,0,0,0,12,bone,1.6);pearl(c,0,0,3,brass);c.restore();
    }
  },
  blademaster(c,t){
    for(let i=0;i<3;i++){
      const q=ramp(t,.07*i,.69+.08*i);
      pose(c,0,0,-2.84+3.82*q,(1-.24*i)*sin(pi*q));
      arc(c,0,0,27-i*3,22-i*3,-2.7,-.1,silver,3-i);glint(c,27-i*3,-2,6);c.restore();
    }
  },
  brawler(c,t){
    for(const s of sides){
      mirror(c,s,20-13*ramp(t,.05,.26)+11*ramp(t,.3,.64),0);
      panel(c,[-7,-6,5,-8,12,-3,13,7,-5,9],'#b57350');
      for(let i=0;i<3;i++){
        pearl(c,-4+i*5,-4,3,'#ea9f67');thread(c,i*3+4,1,i*3+3,4,i*3+4,8,bone,2);
      }
      c.restore();
    }
    glint(c,0,0,15*sin(pi*ramp(t,.21,.53)));
  },
  sentinel(c,t){
    for(const s of sides){
      const q=ramp(t,0,.57);
      mirror(c,s,0,0);thread(c,0,17,29,21,17,-17*q,'#84a577',4);
      for(let i=0;i<5;i++){
        pose(c,15+5*sin(i),14-6*i*q,-.1-i*.34,q);
        frond(c,11,5,-4,green,bone);c.restore();
      }
      c.restore();
    }
  },
  lancer(c,t,tint){
    for(let i=-2;i<=2;i++){
      const k=ramp(t,.055*(i+2),.38+.075*(i+2));
      pose(c,0,13,i*.32*k,k);
      thread(c,0,4,0,-8,0,-27*k,brass,2.4);
      pose(c,0,-27*k);panel(c,[-4,3,0,-10,4,3,0,0],tint,pale,1);
      c.restore();c.restore();
    }
  },
  trapper(c,t){
    for(const s of sides){
      mirror(c,s,0,15,.93-1.1*ramp(t,.06,.44));
      arc(c,0,-12,21,15,-pi/2,pi/2,brass,4);
      for(let i=-2;i<3;i++){
        const a=i*.53;
        pose(c,20*cos(a),-12+15*sin(a),a+pi);
        frond(c,8,7,0,silver,bone);c.restore();
      }
      c.restore();
    }
    pearl(c,0,18,5,brass);
  },
  warlord(c,t,tint){
    const q=ramp(t,0,.59);
    for(const s of sides){
      mirror(c,s,3,-15);
      const hem=13+5*sin(10*t+s);
      panel(c,[0,0,21*q,-3,16*q,6,24*q,hem,0,16],wine,tint);
      thread(c,0,3,14*q,-1,16*q,4,bone,1.5);
      thread(c,0,-4,0,9,0,30,brass,2);c.restore();
    }
  },
  skald(c,t,tint){
    for(let i=0;i<4;i++){
      const y=2+i*4;
      thread(c,-27,y,0,y+11*sin(8*t),27,y-10,tint,1.4);
    }
    for(const s of sides){
      pose(c,19*s,9-24*t+4*sin(t*6+s),.22);
      oval(c,0,0,4,3,bone);thread(c,3,0,3,-13,9,-9,pale,2);c.restore();
    }
  },
  beguiler(c,t,tint){
    for(const s of sides){
      mirror(c,s,19*sin(pi*t),0,-.22);
      thread(c,-8,-16,12*sin(t*9),0,-10,19,tint,5);
      panel(c,[-9,-9,0,-4,8,-10,6,5,0,11,-7,5],s>0?bone:tint);
      for(const e of sides)oval(c,e*3.7,-1,2,1.1,dusk);
      thread(c,-3,5,0,5+s*3,3,5,dusk,1);c.restore();
    }
  },
  chronomancer(c,t){
    for(let i=0;i<12;i++){
      const a=i*pi/6;
      pose(c,0,0,a);thread(c,18,0,21,0,i%3?22:26,0,bone,2);c.restore();
      glint(c,21*cos(a),21*sin(a),5*Math.max(0,cos(a+6*t))**8);
    }
    pose(c,0,0,-6*t);frond(c,24,5,0,brass,pale);c.restore();
  },
  ascetic(c,t,tint){
    wake(c,16,t);
    for(let i=-3;i<=3;i++){
      pose(c,0,13,-pi/2+i*.4*ramp(t,.01,.58));
      frond(c,27,12,i,i%2?tint:'#8cd7c0',pale);c.restore();
    }
  },
  hivecaller(c,t,tint){
    for(const s of sides){
      mirror(c,s,1,-10,pi/2-1.21*ramp(t,.01,.41));frond(c,24,14,6,tint,bone);c.restore();
      for(let i=0;i<2;i++){
        const q=ramp(t,.19*i,.74+.17*i);pose(c,s*22*sin(pi*q),12-34*q,0,sin(pi*q));
        fly(c,0,0,.4*s,t+i);c.restore();
      }
    }
  },
  wallwright(c,t,tint){
    for(let j=0;j<4;j++)for(let i=0;i<3;i++){
      const u=ramp(t,j*.11+i*.03,.31+j*.11+i*.035);
      pose(c,13*(i-1)+(j%2?3:-3),16-j*9-13*(1-u),0,u);
      panel(c,[-6,-4,6,-4,6,4,-6,4],j%2?'#877968':tint);
      thread(c,-4,-2,0,-2,4,-2,bone,.9);c.restore();
    }
  },
  matador(c,t){
    pose(c,0,0,1.2-2.58*t);
    c.beginPath();c.moveTo(-18,-9);c.bezierCurveTo(-8,-29,21,-26,28,4);
    c.quadraticCurveTo(15,2,16,19);c.quadraticCurveTo(1,3,-18,-9);c.fillStyle=wine;c.fill();
    thread(c,-17,-9,10,-34,27,4,brass,2);
    thread(c,-14,-8,9,-25,19,6,'#f86752',2);c.restore();
  },
  flagellant(c,t,tint){
    thread(c,-24,-14,-14,32,24,-6,dusk,4);thread(c,-24,-14,-14,32,24,-6,tint,2);
    for(let i=0;i<6;i++){
      const u=ramp(t,i*.065,.62+i*.065),a=1-u;
      pearl(c,-24*a*a-28*a*u+24*u*u,-14*a*a+64*a*u-6*u*u,2.8,wine);
    }
  },
  falconer(c,t,tint){
    for(const s of sides)for(let i=0;i<5;i++){
      mirror(c,s,2,4-i*.8,.89-.2*i-1.05*ramp(t,0,.49)+.18*sin(8*t));
      frond(c,18+2*i,7,-5,i%2?bone:tint,pale);c.restore();
    }
  },
  sharper(c,t){
    for(let i=-2;i<=2;i++){
      pose(c,0,11,i*.44*ramp(t,0,.48));
      panel(c,[-8,2,-8,-21,8,-21,8,2],bone,dusk);
      panel(c,[-4,-11,0,-17,4,-11,0,-5],i%2?wine:dusk);
      glint(c,4,-17,3*sin(pi*t));c.restore();
    }
  },
  firebrand(c,t,tint){
    const q=ramp(t,.02,.38);
    panel(c,[-19,-7,14,-14,25*q,-4,16,0,22*q,9,-19,13],wine,brass);
    for(const s of sides){
      dust(c,t-.15,4*s,-9,s,tint);
      dust(c,t-.38,7*s,-6,s,bone);
    }
  },
  runeweaver(c,t,tint){
    for(const s of sides)for(let i=-1;i<=1;i++){
      mirror(c,s,0,0,(1-t)*pi/2);
      thread(c,-18+7*i,-15,-9,-4+7*i,17,15-7*i,i?tint:silver,1.8);
      glint(c,-18+7*i,-15,6*sin(pi*t));c.restore();
    }
  },
  resonator(c,t,tint){
    for(const s of sides)for(let i=0;i<3;i++){
      const u=ramp(t,i*.16,.63+i*.16);
      mirror(c,s,0,0,0,sin(pi*u));
      arc(c,0,0,8+20*u,10+13*u,-1,1,i===1?bone:tint,2);c.restore();
    }
  },
  spellblade(c,t,tint){
    for(const s of sides){
      mirror(c,s,0,0,-.62,sin(pi*t));
      panel(c,[-2,18,17,7,10,2,20,-18,4,2,10,7],tint,pale,1.2);c.restore();
    }
    glint(c,35*t-17,17-35*t,9*sin(pi*t));
  },
  cryomancer(c,t,tint){
    for(let i=0;i<6;i++){
      pose(c,0,0,i*pi/3+t*.47);
      const q=ramp(t,i*.024,.52+i*.036);
      frond(c,27*q,7,0,tint,pale);
      for(const s of sides)thread(c,12*q,0,14*q,2*s,16*q,6*s,tint,1.7);c.restore();
    }
  },
  apothecary(c,t,tint){
    for(let i=0;i<9;i++){
      const q=ramp(t,i*.043,.54+i*.05);
      pose(c,(i%2?1:-1)*(14+5*sin(6*q+i)),18-38*q,0,sin(pi*q));
      pearl(c,0,0,2+i%4,i%3?tint:brass);c.restore();
    }
  },
};
