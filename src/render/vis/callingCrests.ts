import type { Calling } from '../../data/callingArt';
import { type Brush, arc, bone, brass, cos, dusk, dust, ember, fly, frond, gear, glint, green, oval, pale, panel, paw, pearl, pi, pose, ramp, sea, sides, silver, sin, tau, thread, vapour, wake, wine } from './callingBrush';

type Crest = (c:Brush,t:number,tint:string)=>void;
export const crests:Record<Calling,Crest> = {
  warbringer(c,t){
    const q=ramp(t,.02,.3);
    pose(c,-5,3,.4-.93*q);
    panel(c,[-25,2,-19,0,-5,4,4,1,14,-10,14,12,0,13,-17,9,-25,5],brass);
    oval(c,14,1,5,13,bone);oval(c,15,1,3,10,dusk);
    for(const s of sides){
      thread(c,-6,4,-7,11,-10,10,bone,2);
      thread(c,9,11,3,18+s*9,-20*q,18+5*sin(t*22+s),wine,3.3);
    }
    for(let i=0;i<2;i++){
      const k=ramp(t,.17+.14*i,.58+.14*i);pose(c,15,1,0,sin(pi*k));
      arc(c,0,0,5+k*20,10+k*21,-1,1,bone,2.8);c.restore();
    }
    c.restore();
  },
  gravebinder(c,t,tint){
    panel(c,[-10,22,-10,4,-6,-1,6,-1,10,4,10,22],'#656074');
    for(const s of sides){
      for(let i=0;i<4;i++){
        const k=ramp(t,.02*i,.28+.03*i);
        thread(c,s*5,21-8*i,s*37*k,16-9*i,s*(12+3*i),-7-6*i,bone,3);
      }
      for(let i=0;i<3;i++){
        const u=ramp(t,.07*i,.56+.07*i);
        const x=s*25*sin(u*pi),y=19-47*u;
        thread(c,x,y,x+s*5,y+7,x-5*s,y+14,tint,3);pearl(c,x,y,4,tint);
      }
    }
  },
  wildstalker(c,t,tint){
    const q=ramp(t,.07,.29),release=ramp(t,.29,.42),pull=20*(q-release);
    for(const s of sides){
      thread(c,10,0,22-pull*.3,s*14,-7,s*29,dusk,6);
      thread(c,10,0,22-pull*.3,s*14,-7,s*29,tint,3.5);
      thread(c,-7,s*29,-7,s*29,-7-pull,0,bone,1.4);
      pose(c,-7-pull+release*38,0,s*.59*release,1-ramp(t,.43,.63));
      thread(c,-3,0,10,0,17,0,pale,2);
      frond(c,19,6,s*9,tint,pale);c.restore();
    }
  },
  archmage(c,t,tint){
    for(let i=0;i<2;i++){
      const q=ramp(t,.09*i,.54+.05*i),r=29-8*i;
      pose(c,0,0,(i?1:-1)*2*(1-q));
      for(let j=0;j<4;j++){
        c.rotate(pi/2);
        thread(c,-r,0,-r/2,-r/2,0,-r,tint,2);
        panel(c,[-4,-r,0,-r-6,4,-r,0,-r+6],tint,pale,.9);
        glint(c,0,-r,6*q);
      }
      c.restore();
    }
  },
  spellblade(c,t,tint){
    for(let i=3;i>=0;i--){
      const q=ramp(t,.04*i,.37+.04*i);
      pose(c,0,0,-2.4+q*3.2,1-.22*i);
      arc(c,0,0,28,28,-3.03,-1.6,tint,1.7);
      panel(c,[-3,10,-3,-22,0,-35,4,-23,3,10],i?tint:pale,'#665396');
      thread(c,-10,10,0,4,10,10,bone,2);c.restore();
    }
  },
  hierophant(c,t){
    const q=ramp(t,.17,.53);
    for(const s of sides){
      const x=s*(16+10*sin(9*t)),y=18-5*sin(9*t);
      thread(c,4*s,-25,x,0,x,y,brass,1.4);
      vapour(c,t,x,y-4,13,39,bone);
      pose(c,x,y);panel(c,[-9,-3,9,-3,5,6,0,10,-5,6],brass);
      thread(c,-8,-2,0,-8,8,-2,pale,2);c.restore();
    }
    pose(c,0,-18,q*.5,q);
    for(let i=0;i<12;i++){c.rotate(pi/6);frond(c,i%2?13:19,3,0,bone,pale);}
    pearl(c,0,0,7,brass);c.restore();
  },
  greenwarden(c,t,tint){
    for(const s of sides){
      thread(c,0,16,s*8,26,s*25,25,'#ae8144',4);
      for(let i=0;i<4;i++){
        const k=ramp(t,.055*i,.25+.055*i),y=14-8*i;
        thread(c,0,17,0,y,14*s*k,y-6*k,brass,3);
        pose(c,9*s*k,y-5*k,-pi/2+s*(1.4-i*.35)*k,k);
        frond(c,22,13,2*s,i%2?green:tint,'#dbf188');c.restore();
      }
    }
  },
  plaguelord(c,t,tint){
    for(let i=0;i<5;i++){
      const a=i*tau/5,q=ramp(t,.03*i,.22+.03*i),u=ramp(t,.22+.03*i,.61+.03*i);
      pose(c,13*cos(a),13*sin(a),a,1-.76*u);c.scale(.4+q,.4+q);
      for(const s of sides){pose(c,0,0,s*.84*u);frond(c,13,9,6*s,tint,'#e5e97b');c.restore();}
      c.restore();
      for(let j=0;j<4;j++){
        const b=a+j*.24-.36,r=13+u*(14+4*j);
        pearl(c,r*cos(b),r*sin(b)-8*u,2.5*u,j%2?green:'#e4e970');
      }
    }
  },
  shadowdancer(c,t,tint){
    const q=ramp(t,.02,.32)-ramp(t,.33,.61);
    for(const s of sides)for(let i=2;i>=0;i--){
      pose(c,(25-6*i)*s*q,5*sin(t*13+s),s*.2*q,1-i*.32);
      panel(c,[-13,18,-9,4,-11,-9,0,-23,10,-12,9,4,14,18,0,10],dusk,tint,2);
      panel(c,[-7,-6,0,-15,7,-6,0,8],'#433953');
      for(const e of sides)oval(c,e*3,-5,2.6,1,pale,-e*.35);c.restore();
    }
  },
  bloodreaver(c,t){
    for(const s of sides){
      const q=ramp(t,.03,.46);pose(c,0,0,s*(-2.44+q*3.24));
      arc(c,0,0,29,29,-pi/2-2*q,-pi/2,wine,5);
      thread(c,0,26,0,0,0,-23,brass,4);
      panel(c,[-15,-29,0,-24,16,-30,11,-17,0,-13,-12,-17],wine,bone,1.4);
      glint(c,0,0,13*sin(pi*ramp(t,.29,.52)));c.restore();
    }
  },
  stormweaver(c,t,tint){
    for(const s of sides)for(let i=0;i<5;i++){
      const x=s*(10+i*4),y=12-30*ramp(t,.03*i,.23+.03*i)+4*cos(i*7);
      oval(c,x,y,10,7,'#435876');arc(c,x,y,9,6,3.5,5.7,silver,1.8);
    }
    for(const s of sides){
      const u=ramp(t,s===1?.17:.27,s===1?.5:.68);
      pose(c,0,-10,0,sin(pi*u));c.scale(s,1);
      panel(c,[-22,-5,4,3,-3,11,17,19,4,18,9,35,-12,13,-3,6],pale,tint,2);
      c.restore();
    }
  },
  bastion(c,t,tint){
    for(const s of sides){
      pose(c,s*17*(1-ramp(t,.02,.32)),0);c.scale(s,1);
      panel(c,[0,-18,21,-25,27,-2,22,12,0,26],'#58697c',tint,2);
      panel(c,[6,-13,17,-17,20,4,6,15],'#8ea2b3');
      for(let i=0;i<4;i++){
        pearl(c,18,-16+8*i,2,brass);glint(c,18,-16+8*i,6*sin(pi*ramp(t,.24+.066*i,.44+.066*i)));
      }
      c.restore();
    }
  },
  corsair(c,t){
    const q=ramp(t,0,.34);pose(c,0,3*sin(12*t),-.15+.3*q);
    thread(c,-5,-28,-5,0,-5,13,brass,3);
    panel(c,[-3,-26,5+18*q,0,7+21*q,7,-3,11],bone);
    thread(c,1,-15,6+8*q,-4,4+7*q,8,'#b7926b',2);
    panel(c,[-8,-17,-9,9,-25*q,6],wine);
    panel(c,[-27,10,29,10,13,21,-15,21],'#8d5030',brass);c.restore();
    wake(c,21,ramp(t,.04,.65));
  },
  ashborn(c,t){
    for(const s of sides)for(let i=0;i<6;i++){
      const q=ramp(t,.03*i,.24+.04*i);
      pose(c,s*4,10,-pi/2+s*(1.3-i*.19+.13*sin(t*16))*q,q);
      frond(c,27+i*2,10,8*s,i%2?ember:wine,'#ffe687'); c.restore();
      pose(c,s*(9+4*i)*q,17-46*q,0,sin(pi*q));glint(c,0,0,4,ember);c.restore();
    }
    for(const s of sides){pose(c,9*s*ramp(t,0,.36),12);c.scale(s,1);panel(c,[0,11,1,-4,9,-10,13,4,7,13],dusk,ember);c.restore();}
  },
  exsanguinator(c,t,tint){
    for(let i=0;i<7;i++){
      const u=1-ramp(t,.034*i,.38+.034*i);
      pose(c,0,0,i*tau/7);
      for(const s of sides)thread(c,0,0,24,7,28,10*s,tint,s===1?2.3:1.4);
      pearl(c,28*u,8*u,4.6,wine);c.restore();
    }
    pearl(c,0,0,9*ramp(t,.25,.52),tint);
  },
  stonewrought(c,t){
    for(const s of sides)for(let i=0;i<3;i++){
      const q=ramp(t,.05*i,.27+.055*i);
      pose(c,s*(31-14*q),17-i*16+7*(1-q),s*(1-q)*.5);
      panel(c,[-10,-7,0,-11,10,-6,11,4,4,10,-9,6],'#706964');
      panel(c,[-10,-7,0,-11,10,-6,2,-3,-5,1],'#b5ae9f');
      const u=ramp(t,.22+.055*i,.39+.055*i);
      thread(c,-5,5,-1,-6,6,-3,brass,2);glint(c,4,-4,8*sin(pi*u),bone);c.restore();
    }
  },
  packwarden(c,t,tint){
    for(const s of sides)for(let i=0;i<5;i++){
      const u=ramp(t,.082*i,.32+.082*i),a=pi*i/5+.29,r=i%2?26:31;
      paw(c,r*s*cos(a),s*r*sin(a),a+(s===1?pi:0),sin(pi*u),i%2?tint:bone);
    }
  },
  groundbreaker(c,t){
    const q=ramp(t,.06,.3);
    pose(c,14,1,.4-2.52*q);
    thread(c,0,15,0,0,0,-21,brass,5);
    panel(c,[-13,-25,12,-25,14,-11,-11,-11],'#888480',bone,2);c.restore();
    for(const s of sides){
      dust(c,t-.26,3*s,10,s,brass);
      for(let i=0;i<4;i++){
        const u=ramp(t,.24+i*.03,.39+.03*i);
        pose(c,s*(4+i*8),18-6*u,s*.16*i);
        panel(c,[-6,6,-5,-2,0,-5-(27-4*i)*u,7,-3,5,6],'#866044',dusk);
        thread(c,-3,3,-2,-7,0,-4-(20-i*3)*u,ember,1.6);c.restore();
      }
    }
  },
  spearhead(c,t){
    for(let i=-2;i<=2;i++){
      pose(c,i*11,16-25*ramp(t,Math.abs(i)*.06,.24+Math.abs(i)*.06));
      thread(c,0,24,0,0,0,-14,brass,3);
      panel(c,[0,-27,-5,-13,0,-9,5,-13],silver);
      glint(c,0,-25,6*sin(pi*ramp(t,.18+.04*i,.46+.04*i)));c.restore();
    }
    pose(c,0,20-15*ramp(t,.17,.42));
    panel(c,[-20,-13,0,-18,20,-13,17,10,0,23,-17,10],'#5e4d51',brass,2.8);c.restore();
  },
  swordsaint(c,t){
    const u=ramp(t,.07,.34)-ramp(t,.39,.64);
    pose(c,0,0,.84);
    panel(c,[-4,3,4,3,4,32,-3,38],dusk,brass,1.7);
    pose(c,0,3-32*u);panel(c,[-3,0,0,-10,3,0,3,30,-3,30],silver,pale,.9);c.restore();
    thread(c,-9,4,0,0,9,4,brass,3);c.restore();
    const q=ramp(t,.19,.44);
    pose(c,0,0,-.31,sin(pi*q));
    panel(c,[-38,1,5,-3,38,0,11,2],pale,silver,1);glint(c,-34+68*q,0,11);c.restore();
  },
  pitfighter(c,t){
    for(const s of sides){
      pose(c,(23-14*ramp(t,.05,.29)+6*ramp(t,.31,.45))*s,0);c.scale(s,1);
      panel(c,[-9,4,-8,-9,8,-11,18,-4,17,12,-4,11],'#905134');
      for(let i=0;i<4;i++)pearl(c,-5+6*i,-6+Math.abs(i-1)*2,4,'#be8050');
      oval(c,-2,5,7.6,4.2,'#cb8254',-.22);
      thread(c,-8,4,-2,0,4,3,'#6a402a',1.6);
      for(let i=0;i<3;i++)thread(c,7+i*4,0,5+i*4,6,7+i*4,12,bone,3);
      c.restore();dust(c,t-.27,0,-9,s,brass);
    }
    glint(c,0,0,14*sin(pi*ramp(t,.24,.44)));
  },
  thornwall(c,t){
    for(const s of sides)for(let i=0;i<3;i++){
      const q=ramp(t,.045*i,.29+.045*i);
      pose(c,s*(9+8*i),22,-pi/2-s*.08*i);
      thread(c,0,0,23*q,15*s,46*q,-3*s,'#426a4a',5);
      for(let j=0;j<4;j++){
        pose(c,(6+10*j)*q,4*s,(j%2?1:-1)*.98,q);
        frond(c,13,6,-2,j%2?green:'#a3b16d',bone);c.restore();
      }
      c.restore();
    }
  },
  impaler(c,t,tint){
    for(let i=-2;i<=2;i++){
      const q=ramp(t,i%2?.14:0,i%2?.39:.25);
      pose(c,6*i,19,i*.25*ramp(t,.2,.47),q);
      thread(c,0,0,0,-15*q,0,-40*q,dusk,5);
      thread(c,0,0,0,-15*q,0,-40*q,tint,2);
      pose(c,0,-39*q);panel(c,[-7,9,0,-13,7,9,0,3],tint);glint(c,0,-11,5*q);c.restore();c.restore();
    }
  },
  enginewright(c,t){
    const q=ramp(t,.02,.45),tick=ramp(t,.43,.51);
    gear(c,-12,4,17,2*q+tick,brass);gear(c,11,-9,13,-2*q-tick+.33,'#dfc685');
    pose(c,13,14,q*.4-tick*.9);
    for(let i=0;i<4;i++)arc(c,0,0,3+i*2,3+i*2,0,tau-.32,bone,1.3);
    thread(c,8,0,14,-1,19,-11,brass,4);pearl(c,19,-11,3,brass);c.restore();
  },
  bannerlord(c,t){
    for(const s of sides){
      const u=ramp(t,s>0?.13:0,s>0?.43:.32),wave=4*sin(t*16+s);
      pose(c,s*6,-22,.14*s);c.scale(s,1);
      thread(c,0,-4,0,20,0,48,bone,2.5);
      thread(c,0,0,12,0,24,0,brass,3);
      panel(c,[2,1,22,1,23+wave,42*u,12+wave,33*u,3+wave,44*u],s>0?wine:'#275080',brass,1.6);
      thread(c,6,3,6-wave,14*u,7+wave,30*u,bone,1.3);pearl(c,0,-3,3,brass);c.restore();
    }
  },
  warchanter(c,t,tint){
    for(let i=0;i<2;i++){
      const q=ramp(t,.02+.23*i,.36+.23*i);
      pose(c,0,4,0,sin(pi*q));arc(c,0,0,21+15*q,9+9*q,0,tau,tint,2.3);c.restore();
    }
    pose(c,0,3+3*sin(t*26));
    panel(c,[-18,-4,18,-4,16,14,-16,14],wine,brass,2);
    for(let i=-2;i<=2;i++)thread(c,i*6,0,i*6+3,12,i*6+6,0,bone,1.6);
    oval(c,0,-5,19,8,bone);c.restore();
    for(const s of sides){
      const u=ramp(t,.22,.6);
      pose(c,s*(10+14*u),-4-23*u,s*.25,sin(pi*u));
      oval(c,0,0,5,3.5,tint);thread(c,4,0,3,-16,10,-10,pale,2.5);c.restore();
    }
  },
  veilweaver(c,t,tint){
    for(const s of sides){
      const q=ramp(t,.06,.44);
      pose(c,s*(42*q-21),0,s*.19);
      // A thin, translucent silk fold passes behind each mask.
      const fold=sin(10*t+s)*9;
      pose(c,0,0,0,.72);
      c.beginPath();c.moveTo(-13,-26);
      c.bezierCurveTo(fold+12,-22,fold-14,16,12,28);
      c.quadraticCurveTo(5,22,-7,30);
      c.bezierCurveTo(fold-24,16,fold,-13,-13,-26);
      c.fillStyle=tint;c.fill();c.strokeStyle='#edd8ff';c.lineWidth=1;c.stroke();
      thread(c,-12,-24,fold-8,-4,-4,24,'#673d7f',2);
      c.restore();
      panel(c,[-10,-11,0,-7,11,-14,10,4,0,15,-10,3],s===1?bone:'#684a83',dusk);
      for(const e of sides)oval(c,e*5,-2,3.6,1.7,dusk,e*s*.37);
      thread(c,-4,6,0,6+5*s,4,6,dusk,1.6);c.restore();
    }
  },
  chronarch(c,t,tint){
    for(const s of sides){
      pose(c,0,0,s===1?0:pi);
      panel(c,[-13,-21,13,-21,10,-8,0,1,-10,-8],'#355767',tint,1.6);
      thread(c,-17,-23,0,-23,17,-23,brass,4);
      const h=s>0?1-ramp(t,.05,.56):ramp(t,.05,.56);
      const y=-18+16*h;
      if(h>.02)panel(c,s===1?[-10*h,-16*h,0,-1,10*h,-16*h]:[-10,-18,10,-18,0,y],bone,brass,.5);c.restore();
    }
    thread(c,0,-5,0,5,0,17,bone,1.6);
    pose(c,0,0,2.89-4.6*ramp(t,.05,.55));frond(c,32,6,0,brass,pale);c.restore();
    pearl(c,0,0,4,tint);
  },
  stillmind(c,t){
    const q=ramp(t,.02,.42);
    for(const s of sides){
      pose(c,s*(22-6*q),16-13*q,-s*.44);c.scale(s,1);
      panel(c,[-14,10,1,2,6,-11,11,-22,14,-15,9,7,-4,18],bone);
      thread(c,5,4,1,-10,-4,-8,bone,4);c.restore();
    }
    wake(c,19,ramp(t,0,.55));pearl(c,0,9-29*q,8,sea);
    glint(c,0,9-29*q,11*sin(pi*q));
  },
  swarmlord(c,t,tint){
    oval(c,0,0,10,18,dusk);
    for(const s of sides){
      const q=ramp(t,.04,.34);
      pose(c,s*2,-10,pi/2-s*q*1.14);frond(c,31,19,5*s,tint,bone);c.restore();
      for(let i=0;i<3;i++){
        const u=ramp(t,.13+.06*i,.53+.06*i),a=u*4+i*.52;
        pose(c,s*30*sin(a),14-47*u,0,sin(u*pi));fly(c,0,0,a,t+i);c.restore();
      }
    }
  },
  harborwarden(c,t){
    const q=ramp(t,.02,.38);
    pose(c,0,-16+17*q,.46*(1-q));
    thread(c,0,-20,0,0,0,21,silver,5);thread(c,-11,-11,0,-11,11,-11,silver,4);
    arc(c,0,-24,5,5,0,tau,silver,3);
    for(const s of sides){
      thread(c,0,21,s*19,19,s*23,3,silver,4);
      pose(c,s*23,4,-pi/2);frond(c,10,12,0,silver,pale);c.restore();
    }
    thread(c,-27,-25,20,1,-12,11,brass,3);c.restore();
    wake(c,16,ramp(t,.23,.7));
  },
};
