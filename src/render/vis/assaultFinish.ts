import type { AssaultFinish } from '../../data/assaultFinish';
import type { EffectVoiceFlash } from './effectVoice';
import { type Brush, pi,tau,sin,cos,sides,ramp,dusk,bone,pale,brass,ember,
  pose,arc,frond,vapour,dust } from './keeperBrush';
import { oval, panel, thread } from './odysseyBrush';

type Motif=(c:Brush,t:number)=>void;
const wood='#835033',wine='#a63d36',steel='#82909d',ice='#caefff',leaf='#8cad51',sea='#63bcb1';

// Split the attackers' colours behind the local crest, then let the material
// finish moving on its own. All movement is a function of elapsed time.
export function paintAssaultFinish(c:Brush,f:EffectVoiceFlash,t:number,form:AssaultFinish) {
  const size=Math.max(.98,Math.min(1.4,.8+f.radius/47));
  const rise=ramp(t,0,.145),rest=ramp(t,.18,.64);
  pose(c,f.pos.x,f.pos.y-9*rise+3*rest,0,rise*(1-ramp(t,.7,1)));
  c.lineJoin='round';c.lineCap='round';
  const scale=size*(.71+.29*rise);
  c.scale(scale,scale);
  pose(c,0,15,0,.37*(1-.6*rest));oval(c,0,0,21,5,'#130f18');c.restore();
  for(const s of sides){
    const q=ramp(t,s<0 ? .18:.23,.67);
    pose(c,s*(4+13*q),-1+14*q,s*(.13+.54*q),.9*(1-ramp(q,.27,.94)));
    c.scale(s,1);
    panel(c,[0,-7,20,-13,16,-6,24,-3,5,5],wine,'#50232b',1.2);
    thread(c,4,-6,11,-7,17,-10,'#ffcb79',1.1);
    c.restore();
  }
  motifs[form](c,t);
  c.restore();
}

function drop(c:Brush,t:number,x:number,y:number,dx:number,h:number,turn:number,end=14) {
  const q=ramp(t,0,.53),bounce=Math.abs(sin(pi*1.86*q))*(1-q);
  pose(c,x+dx*q,y+(end-y)*q-h*bounce,turn*q);
}
function pole(c:Brush,x:number,y:number,ex:number,ey:number,color=wood,w=3) {
  const mx=(x+ex)*.5,my=(y+ey)*.5;
  thread(c,x,y,mx,my,ex,ey,dusk,w+1.6);thread(c,x,y,mx,my,ex,ey,color,w);
}
function light(c:Brush,x:number,y:number,r:number,color:string) {
  pose(c,x,y,0,.22);oval(c,0,0,2.7*r,2.7*r,color);c.restore();
  oval(c,x,y,r,r,color);oval(c,x-.3,y-.5,.52*r,.52*r,pale);
}
function flame(c:Brush,t:number,x:number,y:number,k:number) {
  pose(c,x,y,.18*sin(25*t+x));c.scale(k,k);
  c.beginPath();c.moveTo(0,1);c.bezierCurveTo(-10,-3,0,-11,1,-19);
  c.quadraticCurveTo(2,-12,5,-7);c.quadraticCurveTo(7,-1,0,1);c.fillStyle=ember;c.fill();
  oval(c,0,-4,2.6,5,'#ffe191');c.restore();
}
function flecks(c:Brush,t:number,x:number,y:number,color:string,wind=0) {
  for(let i=0;i<11;i++){
    const u=ramp(t,i*.028,.55+i*.04);
    pose(c,x+wind*u+12*u*sin(i*4+3*u),y-26*u+3*cos(i*7),i+u*4,sin(pi*u));
    oval(c,0,0,1.7,.85,color);c.restore();
  }
}
function ripples(c:Brush,t:number,color=sea) {
  for(let i=0;i<3;i++){
    const q=ramp(t,.17*i,.63+i*.17),r=8+18*q;
    pose(c,0,11,0,.8*sin(pi*q));
    arc(c,0,0,r,r*.23,.2,pi-.3,color,1.8);
    arc(c,0,0,r,r*.23,pi+.35,tau-.5,color,1.1);c.restore();
  }
}
function scroll(c:Brush,k:number,cloth:string) {
  // A small torn cloth. Its loose edge follows the pole as it goes slack.
  const tip=18-10*k;
  panel(c,[0,-13,9,-15,tip,-11+k*4,tip-5,-6+k*4,tip,-1+k*4,8,-3+7*k,0,0],cloth);
  thread(c,1,-11,8,-14,tip-2,-10+5*k,bone,1);
}

/** Raise the intact version of the same colours that fall on the final kill. */
export function assaultCrest(c:Brush,form:AssaultFinish) {
  motifs[form](c,0);
}

const motifs:Record<AssaultFinish,Motif>={
  foldedStandard(c,t){
    const q=ramp(t,.14,.67);
    pose(c,-6,13,q*1.44);pole(c,0,0,0,-33);
    pose(c,0,-17);scroll(c,q,wine);c.restore();c.restore();
    dust(c,t-.54,16,12,1,bone);
  },
  briarMuster(c,t){
    const bend=ramp(t,.12,.53);
    pose(c,-6,13,1.15*bend);pole(c,0,0,0,-33);
    pose(c,0,-17);scroll(c,bend,'#5c7e40');c.restore();c.restore();
    for(const s of sides){
      const q=ramp(t,s<0 ? .1:.24,.71);
      pose(c,-4+s*6*q,9,s*q*1.2);c.scale(s,1);
      thread(c,0,1,21,-12,3,-28,'#283424',4);
      thread(c,0,1,21,-12,3,-28,'#a6b659',2.4);
      for(let j=0;j<4;j++){
        const h=j*.21+.13,x=42*h*(1-h)+3*h*h;
        panel(c,[x,-27*h,x+6,-27*h-4,x,-27*h-3],'#cfce79',dusk,.8);
      }
      c.restore();dust(c,t-.32,8*s,-1,s,leaf);
    }
  },
  copperWatch(c,t){
    const close=ramp(t,.12,.55);
    pose(c,0,5*close,-.12*close);
    panel(c,[-15,-10,0,-21,15,-10,12,10,-12,10],'#496260');
    panel(c,[-16,-9,0,-21,16,-9],brass);
    pose(c,0,0,0,1-close);
    panel(c,[-6,0,6,0,21,19,-21,19],'#f9b64266','#f9b64233');
    light(c,0,0,7,'#ffc358');c.restore();
    for(const s of sides){
      pose(c,s*(12-close*6),0);c.scale(s,1);
      panel(c,[-5.8,-8,5,-8,5,8,-5.8,8],'#82553b');
      for(const y of [-5,0,5])thread(c,-4,y,0,y,4,y,'#d29258',1.4);c.restore();
    }
    pole(c,-13,10,13,10,brass);c.restore();
  },
  oakHost(c,t){
    for(const s of sides){
      const q=ramp(t,.1,.61);
      pose(c,s*q*9,6*q,s*.71*q);c.scale(s,1);
      panel(c,[0,-16,13,-12,15,1,11,11,0,19,3,8,0,2,3,-4],'#946134');
      thread(c,2,-14,12,-12,13,-10,bone,1.8);
      thread(c,7,-10,11,0,5,11,'#593a2b',1.8);
      for(let j=0;j<3;j++){
        pose(c,11,5-j*6,-.82+j*.36);frond(c,10,5,-2,leaf,'#efdb8a');c.restore();
      }
      c.restore();
      drop(c,t-.15,5*s,-6,s*19,11,s*4);
      oval(c,0,0,3.1,4.6,'#dba350');oval(c,0,-2.6,3.7,2.5,'#523823');c.restore();
    }
  },
  gloamFlight(c,t){
    const blink=1-ramp(t,.16,.36);
    for(const s of sides){
      pose(c,0,0);c.scale(s,1);
      for(let i=0;i<4;i++){
        const q=ramp(t,.08*i,.45+.11*i);
        pose(c,q*16,3+i*2+q*10,-.86+i*.37+q*.69,1-q);
        frond(c,22,9,0,'#554363','#d8b3e1');c.restore();
      }
      oval(c,5,-1,3,1.7*blink,'#ecd88c',-.3);
      for(let j=0;j<2;j++){
        const q=ramp(t,.14+j*.11,.73+j*.18);
        // Leave a little room between the two flocks. Lead each bank with
        // the beak, then sweep the flight feathers through the downstroke.
        pose(c,6+(15+j*17)*q,-q*(31-18*j),-.6+j*.41,sin(pi*q));
        const h=sin(15*q+j*2)*7;
        panel(c,[-3,0,-8,1,-7,3,-2,2],'#524363','#bda4d7',.85);
        for(const d of sides){
          const y=d*h-(d===1?2:0);
          c.beginPath();c.moveTo(1,1);
          c.quadraticCurveTo(2+d*4,-5,y*.34-3,y-2);
          c.quadraticCurveTo(-6,y-2,-9,y-4);
          c.quadraticCurveTo(-8,y,-5,y+1);
          c.lineTo(-7,y+1);c.quadraticCurveTo(-6,y+3,0,2);
          c.fillStyle=d===1?'#49395d':'#766493';c.fill();
          c.strokeStyle='#d3b8e6';c.lineWidth=.85;c.stroke();
        }
        oval(c,.7,0,4.9,2.5,'#372942');
        oval(c,4,-1.3,2.3,2.1,'#372942');
        thread(c,-2,2,2,3,5,.4,'#b389c9',.9);
        panel(c,[5,-2.1,9,-1,5,.2],brass,dusk,.55);
        oval(c,4.2,-1.7,.7,.7,pale);
        c.restore();
      }
      c.restore();
    }
  },
  gourdMuster(c,t){
    const q=ramp(t,.23,.69);
    pose(c,0,9*q,q*.35); c.scale(1+.16*q,1-.65*q);
    thread(c,0,-9,-5,-18,3,-20,'#76813c',4);
    for(let j=-2;j<=2;j++){
      pose(c,j*(6+q),q*j*j*.6,j*q*.48);
      oval(c,0,0,6,14-j*j,'#713824');oval(c,0,0,5,13-j*j,'#db792c');c.restore();
    }
    for(const s of sides){
      pose(c,0,0);c.scale(s,1);
      panel(c,[2,0,7,-6,11,-1],dusk);
      pose(c,0,0,0,1-ramp(t,.12,.4));
      panel(c,[3,-1,7,-5,9,-1],'#fff18b','#ffcc52');
      thread(c,0,8,7,8,11,3,'#fff8a2',2);c.restore();c.restore();
    }
    c.restore();
    flecks(c,t-.1,0,-2,'#f3b455',5);
  },
  firBurden(c,t){
    const q=ramp(t,.14,.61);
    for(const s of sides)for(let i=0;i<3;i++){
      pose(c,0,-15+i*8+q*9,s*(.32+q*.43));c.scale(s,1);
      const len=13+i*4;
      pole(c,0,0,len,5,'#385945',2);
      for(let j=0;j<6;j++){
        pose(c,j*len/6,j*.78,.62);frond(c,9,3.8,1,'#568168','#aecfbc');c.restore();
      }
      c.restore();
      const u=ramp(t,i*.12,.36+i*.12);
      pose(c,s*u*10,26*u,0,1-u);
      thread(c,0,-16+i*8,7*s,-14+i*8,s*len,-10+i*8,pale,4);
      c.restore();dust(c,t-.22-i*.09,s*6,12,s,ice);
    }
  },
  icePalisade(c,t){
    for(let i=-3;i<=3;i++){
      const q=ramp(t,.09+.075*Math.abs(i),.48+.095*Math.abs(i));
      pose(c,i*5+q*i*1.6,11,q*(i<0?-1.37:1.37));
      const h=(29-3*Math.abs(i)+3*cos(i*4))*(1-q*.6);
      panel(c,[-4,0,-4,-h*.74,0,-h,4,-h*.57,3,0],'#78b6d5','#294462');
      panel(c,[-2,0,0,-h+2,3,-h*.54,0,-1],ice,'#a9daff',.6);c.restore();
    }
    for(const s of sides)dust(c,t-.3,4*s,9,s,pale);
  },
  ashPennon(c,t){
    const burn=ramp(t,.09,.59),sag=ramp(t,.27,.7);
    pose(c,-10,12,.81*sag);pole(c,0,0,0,-32,'#62402d');
    pose(c,0,-16,0,1-burn);
    c.scale(1-.9*burn,1);scroll(c,burn,'#59464a');c.restore();
    for(let j=0;j<3;j++)flame(c,t,(16-j*4)*(1-burn),-17-j*4,.76*(1-burn));
    c.restore();flecks(c,t,3,-4,'#ffb663',17);vapour(c,t-.07,0,-7,9,23,'#8b8681');
  },
  sunDrum(c,t){
    const split=ramp(t,.265,.68),beat=sin(pi*ramp(t,.08,.3));
    pose(c,0,2*beat);c.scale(1+.05*beat,1-.13*beat);
    for(const s of sides){
      pose(c,s*split*8,7*split,split*s*.72);c.scale(s,1);
      panel(c,[0,-9,17,-8,14,11,8,15,0,16,3,9,0,5,2,-2],'#a75737');
      for(let i=0;i<3;i++){
        const x=2+i*5;
        thread(c,x,0,x+1+split*11,19,x+4,1+split*11,bone,1.6);
      }
      thread(c,0,15,10,15,14,11,brass,2);
      panel(c,[0,-17,10,-16,16,-13,18,-8,15,-4,9,-2,0,-1,3,-6,0,-9,2,-13],'#eac381','#764031');
      arc(c,0,-9,8,4,-1.43,1.4,wine,2.3);
      arc(c,0,-9,16,6,-1.52,1.52,pale,1.45);c.restore();
      dust(c,t-.39,8*s,-3,s,'#edce89');
    }
    pose(c,0,0,0,1-ramp(t,.27,.49));
    oval(c,0,-9,5.8,3.1,ember);c.restore();c.restore();
  },
  mirageRanks(c,t){
    for(let i=-1;i<=1;i++){
      const q=ramp(t,.12+i*.09,.61+i*.09);
      pose(c,18*i,2+9*q+3*i*i,.04*i,1-q);
      c.scale(1,1-.21*i*i);
      for(let j=0;j<9;j++){
        const x=q*sin(t*23+j*1.61)*8;
        const y=-16+3*j;
        const width=j<4?1.9+1.45*j:3+j*.49;
        thread(c,x-width,y,x,y-2,x+width,y,j===3?dusk:j%2?'#eebe70':'#c08046',2.8);
      }
      c.restore();
      for(let j=0;j<8;j++){
        const u=ramp(t,.043*j,.61+j*.049);
        pose(c,18*i+u*23,-13+3*j+u*11,0,sin(pi*u));
        oval(c,0,0,3+sin(4*j),.95,'#ffdc91');c.restore();
      }
    }
  },
  saltScarab(c,t){
    const pinch=ramp(t,.1,.52);
    for(const s of sides){
      pose(c,0,0);c.scale(s,1);
      for(let j=-1;j<=1;j++){
        const x=17-pinch*9,y=9*j;
        pole(c,6,y*.5,x,y,'#7b905c',2);pole(c,x,y,x+4-10*pinch,y+4,brass,1.8);
      }
      c.restore();
    }
    oval(c,0,0,10,14,'#304d52');oval(c,0,-11,6,6,brass);
    for(const s of sides){
      pose(c,5*s,6*pinch,.42*s*pinch);
      oval(c,0,1,5.5,11,'#558480');arc(c,0,2,4,9,.1,3.08,bone,1.2);c.restore();
      for(let i=0;i<5;i++){
        const q=ramp(t,.044*i,.47+.09*i);
        drop(c,t-.04*i,5*s,4*i-7,s*(10+2*i),9,s*(i+1),10+5*cos(i*3));
        c.scale(1-.39*q,1-.39*q);panel(c,[0,-4,3,0,0,4,-3,0],pale,'#758c86',.8);c.restore();
      }
    }
  },
  hiveComb(c,t){
    for(let i=0;i<7;i++){
      const a=i*tau/6,q=ramp(t,i*.051,.39+.062*i);
      const x=i?cos(a)*12:0,y=i?sin(a)*12:0;
      pose(c,x,y,0,.82*sin(pi*q));
      thread(c,0,0,3,7,0,17*q,'#e49b29',2);oval(c,0,17*q,2,3.4,'#ffcb4f');c.restore();
      pose(c,x*(1-q*.46),y*(1-q*.69)+q*12,q*.31);
      c.scale(1-.25*q,1-.74*q);
      panel(c,[0,-7,6,-3,6,3,0,7,-6,3,-6,-3],'#72411e','#e4a746',1.7);
      oval(c,0,0,4*(1-q),5*(1-q),'#f6bc46');c.restore();
    }
  },
  mesaFault(c,t){
    for(let j=0;j<5;j++){
      const q=ramp(t,.09*(4-j),.42+.09*(4-j)),d=j%2?1:-1;
      pose(c,d*(q*(7+j*2)+sin(j)),11-j*6+q*j*5.8,d*q*.27);
      const r=15-j*1.5+2*cos(j*5);
      panel(c,[-r,-2,-r+3,-5,r-2,-4,r,3,-r-3,3],j%2?'#b26949':'#884632');
      thread(c,-r+1,-2,2,-3,r-2,-2,'#f2ae72',1.4);c.restore();
    }
    for(const s of sides)dust(c,t-.35,s*10,10,s,'#ce8655');
  },
  courtFans(c,t){
    const tip=ramp(t,.24,.76);
    for(const s of sides)for(let j=0;j<6;j++){
      const q=ramp(t,.043*j,.48+j*.048);
      pose(c,0,8,s*((.35+.23*j)*(1-q)+1.53*q)-pi/2);
      frond(c,26+3*sin(j),6,1,j%2?'#449492':'#255879',bone);
      oval(c,23,0,1.9,1.4,brass);c.restore();
    }
    pose(c,0,10*tip,0);c.scale(1,1-.82*tip);
    oval(c,0,0,11,11,'#674632');oval(c,0,0,9,9,'#e3a647');
    arc(c,0,0,6,6,0,tau,'#ffed9c',1.7);
    oval(c,0,0,3,3,'#3f6585');c.restore();
  },
  orchidJaws(c,t){
    for(let i=0;i<7;i++){
      const a=i*tau/7,q=ramp(t,.036*i,.52+.054*i);
      pose(c,3*cos(a),4*sin(a)+9*q,a+q*.58);
      c.scale(1,.95-.52*q);
      frond(c,19+3*q,12,5*q,i%2?'#b76275':'#d78361','#f8b485');
      for(let j=0;j<3;j++)oval(c,9+3*j,j-1,1.4,1,'#772f51');c.restore();
    }
    for(const s of sides){
      const q=ramp(t,.07,.44);
      pose(c,s*(4+6*q),6*q,s*.75*q);c.scale(s,1);
      panel(c,[-2,-12,6,-8,7,6,-1,11,2,1],'#8aa245');
      for(let i=-1;i<=1;i++)panel(c,[1,i*6-2,1,i*6+2,-4,i*6],bone,dusk,.64);c.restore();
    }
  },
  bogTotem(c,t){
    const sink=ramp(t,.09,.76);
    c.save();c.beginPath();c.rect(-35,-32,70,44);c.clip();
    pose(c,0,-4+33*sink,.41*sink);
    panel(c,[-14,-12,0,-18,13,-12,10,8,0,17,-10,8],'#8e7249');
    for(const s of sides){
      oval(c,6*s,-3,4.6,5,dusk,-.4*s);oval(c,6*s,-3,2,3*(1-sink),'#cedb79');
      thread(c,s*6,5,s*5,8,0,11,'#4c3e2b',1.7);
    }
    c.restore();c.restore();
    oval(c,0,12,22,4,'#556440');ripples(c,t,'#adb96a');
    for(let j=0;j<6;j++){
      const q=ramp(t,.16+j*.061,.63+.056*j);
      pose(c,11*sin(j*7),10-21*q,0,sin(pi*q));
      arc(c,0,0,2+j%3,2+j%3,0,tau,'#bddd91',1.2);oval(c,-1,-1,1,1,pale);c.restore();
    }
  },
  hellYoke(c,t){
    const crack=ramp(t,.12,.59);
    for(const s of sides){
      pose(c,s*(2+crack*10),11*crack,s*crack*1.11);c.scale(s,1);
      c.beginPath();c.moveTo(0,5);c.bezierCurveTo(22,5,26,-8,16,-20);
      c.quadraticCurveTo(16,-5,0,-7);c.fillStyle='#422e3c';c.fill();c.strokeStyle='#b8785d';c.lineWidth=1.2;c.stroke();
      for(let j=0;j<3;j++)thread(c,5*j,-6-j,4*j+2,0,4*j+1,4-j,'#c69763',1.5);
      pose(c,0,0,0,1-crack);pole(c,0,-7,3,3,ember,1.8);c.restore();c.restore();
    }
    vapour(c,t-.14,0,-3,5,22,'#a38a8d');
  },
  slagWheel(c,t){
    const q=ramp(t,.08,.78);
    pose(c,15*q-4,7*q,4*(1-(1-q)**3));
    arc(c,0,0,11,11,0,tau,dusk,7);arc(c,0,0,11,11,0,tau,'#996348',4);
    for(let i=0;i<8;i++){
      c.rotate(tau/8);
      pole(c,0,0,11,0,steel,1.7);
      if(i%2===0)panel(c,[12,-3,16,-2,17,2,12,3],'#915038');
    }
    oval(c,0,0,4,4,dusk);oval(c,0,0,2,2,ember);c.restore();
    for(let i=0;i<4;i++){
      drop(c,t-i*.064,3,-9+i*5,-10-i*4,14,-5+i,15-3*sin(i));
      panel(c,[-3,-2,2,-3,4,2,-1,3],steel);thread(c,-2,2,0,3,3,2,ember,1);c.restore();
    }
    dust(c,t-.22,2,13,-1,brass);
  },
  siegeMantlet(c,t){
    const snap=ramp(t,.12,.42);
    for(const s of sides){
      const q=ramp(t,s<0? .09:.21,s<0? .55:.69);
      pose(c,s*6,13,s*1.21*q);c.scale(s,1);
      panel(c,[-7,0,-7,-26,-2,-26,-2,-21,3,-21,3,-26,8,-26,8,0],steel);
      for(let j=0;j<3;j++)pole(c,-5+j*5,0,-5+j*5,-19,'#62473b',3);
      for(const j of [-17,-4])pole(c,-6,j,7,j,'#9f9d92',2.7);
      c.restore();
    }
    pose(c,0,12*snap,snap*.22);
    pole(c,-15,0,15,0,'#684434',4);
    for(const s of sides)oval(c,s*11,0,1.7,1.7,brass);c.restore();
    dust(c,t-.37,-6,12,-1,'#a49378');
  },
  coalWings(c,t){
    for(const s of sides){
      const q=ramp(t,s<0? .16:.09,.74);
      pose(c,0,6+6*q,s*q*.86);c.scale(s*(1-.62*q),1-.34*q);
      panel(c,[0,0,9,-23,25,-26,21,-17,23,-7,16,-11,12,-3,7,-7,4,2],'#70253a');
      for(const [x,y] of [[4,2],[12,-3],[23,-7],[24,-25]]){
        thread(c,10,-22,x+3,y-12,x,y,'#321f2d',3);
        thread(c,10,-22,x+3,y-12,x,y,ember,1.25);
      }
      pole(c,0,0,10,-22,'#b76749',2.7);pole(c,10,-22,26,-27,brass,1.6);
      c.restore();
    }
    flecks(c,t-.06,0,-1,ember,6);
  },
  caulVeins(c,t){
    const q=ramp(t,.23,.78),pulse=sin(pi*ramp(t,.1,.34));
    pose(c,0,11,0,.86);c.scale(1+.15*pulse-.45*q,1-.81*q);
    oval(c,0,-13,13,17,'#994454');
    arc(c,0,-13,13,17,2.8,5.8,'#ffaea0',2);
    for(const s of sides){
      pose(c,0,0);c.scale(s,1);
      for(let i=0;i<4;i++){
        const y=-24+6*i;
        thread(c,0,y+4,9,y+4,10,y-3,'#562334',2.8);
        pose(c,0,0,0,1-ramp(t,.22+.07*i,.4+.07*i));
        thread(c,0,y+4,9,y+4,10,y-3,'#ff9e89',1.3);
        thread(c,6,y+3,9,y+1,13,y+2,'#ffc6b5',1.1);c.restore();
      }
      c.restore();
    }
    pole(c,0,-25,0,0,wine,3);light(c,0,-22+20*q,3+2*pulse,ember);c.restore();
  },
  magmaWeir(c,t){
    const q=ramp(t,.12,.72);
    pose(c,0,1,0,1-ramp(t,.45,.86));
    panel(c,[-6,-18,6,-18,14,13,-14,13],ember);
    // Shear the hot seams down the flow as the banks close across it.
    for(let i=-1;i<=1;i++){
      const d=sin(t*9+i*2);
      thread(c,3*i,-16,3*d+5*i,-3,7*i,12,'#ffb142',2.5);
      thread(c,3*i,-15+4*d,4*d+4*i,-1,7*i,8-3*d,'#ffe199',1.4);
      oval(c,4*i+2*d,1+10*cos(t*9+i*3),1.6,2.2,bone);
    }
    c.restore();
    for(const s of sides)for(let i=0;i<3;i++){
      const u=ramp(t,.09+i*.11,.52+i*.11);
      pose(c,s*(18+i*2-u*(11+2*i)),-11+10*i);c.scale(s,1);
      panel(c,[-7,-6,0,-8,8,-5,11,4,4,7,-6,6],'#483841');
      panel(c,[-7,-6,0,-8,8,-5,0,-1],'#84625a');
      pose(c,0,0,0,1-q);
      thread(c,-6,5,-8,-3,-6,-6,ember,2.4);c.restore();c.restore();
    }
    vapour(c,t-.26,0,-5,6,22,bone);
  },
  prisonLinks(c,t){
    const q=ramp(t,.15,.68);
    for(const s of sides){
      pose(c,s*23,-8,-s*(1.28*q+.37*sin(q*tau)*q));c.scale(s,1);
      for(let j=0;j<4;j++){
        const ry=j%2===0?1.7:4.3,x=-6.4*j;
        arc(c,x,0,5,ry,0,tau,dusk,3.7);
        arc(c,x,0,5,ry,0,tau,steel,2.6);
        arc(c,x,0,5,ry,pi,5.6,ice,1.1);
      }
      oval(c,0,0,3,3,'#4b5667');oval(c,-1,-1,1,1,ice);c.restore();
      drop(c,t-.13,0,-8,s*5,13,s*4);
      arc(c,0,0,5,4,.2,4.4,brass,3);c.restore();
    }
    flecks(c,t-.13,0,-6,brass);
  },
  funeralLine(c,t){
    const q=ramp(t,.19,.71);
    pose(c,0,1,0,1-q);flecks(c,t,0,-4,ice);c.restore();
    for(let i=0;i<5;i++){
      const k=ramp(t,.12+i*.069,.48+i*.069),len=18-4*Math.abs(i-2);
      pose(c,0,-17+i*6+(22-i*3)*k);
      if(i===3){
        pose(c,0,0,0,.91*(1-q));
        light(c,0,-6,4.6,'#5bdfc8');c.restore();
      }
      oval(c,0,0,3.5,2.5,'#bb9b79');
      for(const s of sides){
        pose(c,0,0,s*(.17*sin(t*16+i)*(1-k)+.52*k));c.scale(s,1);
        thread(c,2,0,len,-4,len*.85,7,dusk,4.6);
        thread(c,2,0,len,-4,len*.85,7,bone,2.9);c.restore();
      }
      c.restore();
    }
  },
  conchCall(c,t){
    const q=ramp(t,.1,.68);
    ripples(c,t,ice);
    pose(c,-2,8*q,-.48+.94*q);
    panel(c,[-20,-5,-2,-13,6,-10,17,-15,12,1,16,9,3,12,-7,8],'#efa783');
    for(let j=0;j<4;j++)thread(c,-16+j*5,-6-1.5*j,-15+j*5,2,-9+j*5,6+1.4*j,bone,2.1);
    oval(c,9,0,6,12,'#793f46',.3);arc(c,9,0,6,12,.6,4.4,pale,2.4);
    pose(c,9,0,0,1-q);c.scale(1-q*.85,1-q*.85);
    thread(c,0,0,22,3,15,-12,ice,2.8);arc(c,10,-10,5,5,pi,6.1,pale,1.7);
    c.restore();c.restore();
  },
  thistleHost(c,t){
    const q=ramp(t,.12,.8);
    pose(c,-5,14,q*1.1);
    thread(c,0,0,-7,-16,0,-28,leaf,3);
    oval(c,0,-25,6,7,'#945e89');c.restore();
    // Once loose, seeds follow the breeze in world space, not the bending stalk.
    for(let i=0;i<12;i++){
      const release=.035*i+.08,a=i*tau/12,u=ramp(t,release,.64+.031*i);
      const bend=ramp(Math.min(t,release),.12,.8)*1.1;
      const x=6*sin(a),y=-31+6*cos(a);
      const dx=(15+21*sin(i*3.17))*u+sin(i+u*10)*3*u;
      const dy=(24+11*cos(i*4))*u;
      pose(c,-5+x*cos(bend)-y*sin(bend)+dx,14+x*sin(bend)+y*cos(bend)-dy,(a+bend)*(1-u),1-u*u);
      thread(c,0,0,1,-3,0,-6,bone,.95);
      for(const s of sides)thread(c,0,-6,s*3,-6,4*s,-9,pale,1.45);
      c.restore();
    }
  },
  glimmerCourt(c,t){
    const q=ramp(t,.12,.61);
    for(const s of sides){
      pose(c,0,11,s*(q*1.27-.08));c.scale(s,1);
      panel(c,[0,0,11,-9,10,-21,0,-31,4,-15],'#836195','#382a48');
      thread(c,0,-31,21,-12,0,0,'#dfa8dd',1.5);c.restore();
    }
    for(let i=0;i<8;i++){
      const u=ramp(t,.07*i,.52+i*.065),a=i*2.4;
      pose(c,4*cos(a)+u*(25*cos(a)+7*sin(11*u+i)),-3+7*sin(a)-u*(24+13*sin(a)),0,1-u*u);
      light(c,0,0,2+.7*sin(22*t+i),'#e5ff85');c.restore();
    }
  },
  trellisLine(c,t){
    const q=ramp(t,.17,.69);
    for(let i=-1;i<=1;i++){
      const a=.55+.85*q;
      for(const s of sides){
        pose(c,10*i,13,a*s);pole(c,0,0,0,-28,'#bc8c4c',2.1);c.restore();
      }
      const k=ramp(t,.07*i+.19,.63+i*.08);
      pose(c,10*i,13-16*cos(a)+6*k,k*(2*i+1));
      arc(c,0,0,5,3,k*3,6.2,leaf,2.2);
      frond(c,11,4,3,'#408354','#c6e57b');c.restore();
    }
    dust(c,t-.43,-5,13,-1,wood);
  },
  sporeCanopy(c,t){
    for(const j of [-1,1,0]){
      const i=j+1,q=ramp(t,.15+.12*i,.61+i*.09),h=24-j*j*10;
      pose(c,10*j,13,(j||.34)*.98*q);c.scale(1,1-.68*q);
      pole(c,0,0,0,-h,bone,4.8);
      oval(c,0,-h,10,4,'#c18d6a');
      c.beginPath();c.ellipse(0,-h,11,10,0,pi,tau);c.fillStyle='#c05244';c.fill();c.strokeStyle=dusk;c.lineWidth=1.3;c.stroke();
      for(const k of [-1,0,1])oval(c,k*5,-h-6+k*k*3,1.9,1.5,bone);c.restore();
      flecks(c,t-.14*i,11*j,13-h,brass,11);
    }
  },
  wrackSail(c,t){
    const q=ramp(t,.16,.64);
    ripples(c,t);
    pose(c,-7,12,.19+q*.46);
    pole(c,0,0,0,-33,'#855240');
    pose(c,0,-29+16*q,.81*q);
    pole(c,-10,0,22,0,wood);
    c.scale(1,1-.67*q);
    const billow=(1-q)*(7+2*sin(t*16));
    panel(c,[-8,1,20,1,20+billow,11,18,23,12,19,7,24,0,20,-7,21,-5+billow,11],'#e3c799');
    for(let i=0;i<3;i++)thread(c,-5+i*9,2,2*billow+i*9,11,-5+i*10,20,i===1?wine:'#aa724e',i===1?4:1.5);
    c.restore();c.restore();
  },
  brineSpurs(c,t){
    const q=ramp(t,.12,.66);
    ripples(c,t);
    pose(c,0,2+10*q);oval(c,0,2,11,7,'#c06140');
    for(const s of sides){
      pose(c,0,0);c.scale(s,1);
      for(let i=0;i<3;i++)pole(c,7,2,17-2*i,2+4*i,'#be5942',2);
      pose(c,13,-1,.36*q);
      oval(c,2,-6,7,8,'#a54c40');
      panel(c,[2,-7,1,-16,6,-21,8,-9,6,-4],'#ee9069');
      pose(c,0,-7,-.85+.97*q);
      panel(c,[-5,1,-4,-10,0,-16,1,-3],'#ee9069');c.restore();
      arc(c,1,-8,6,6,.1,2.6,pale,1.6);c.restore();c.restore();
      for(let i=0;i<4;i++){
        drop(c,t-.05*i,s*(11+i*2),-9,s*(5+i),7+i,s*4,12+3*sin(i));
        panel(c,[-2,-2,2,-3,2,2,0,3,-3,2],ice,'#7197a2',.8);c.restore();
      }
    }
    c.restore();
  },
  tangleKnot(c,t){
    const q=ramp(t,.1,.72);
    for(let j=0;j<3;j++)for(const s of sides){
      pose(c,0,12,0,1-.79*q);c.scale(s,1-.92*q);
      const x=10+5*j;
      thread(c,x+4,0,2,-49+j*9,-x+q*24,-9,dusk,6-j);
      thread(c,x+4,0,2,-49+j*9,-x+q*24,-9,j===1?'#e3aa63':'#af7041',4-j);
      c.restore();
    }
    ripples(c,t);
    for(const s of sides){
      pose(c,s*(4+9*q),-12+q*22+s*2,s*(.75-.68*q));
      c.scale(s,1);frond(c,13,5,1,'#598c48','#e0ed8b');c.restore();
    }
  },
  reefSpines(c,t){
    const q=ramp(t,.25,.73);
    pose(c,0,13,q*.61);c.scale(1,1-.63*q);
    // Arcing branches share a continuous outer bark. Paint the joined
    // skeleton before the highlights so the forks never read as hinges.
    for(const outline of [true,false]){
      thread(c,0,0,-4,-11,1,-26,outline?dusk:'#cc5949',outline?8:6);
      for(const s of sides)for(let i=0;i<2;i++){
        const x=s*(15-i*6),y=-8-i*11+(s===1?2:0);
        const col=outline?dusk:i?'#e97e68':'#df6456';
        thread(c,-1,y+6,x,y+4,x,y-7,col,outline?6.5:4.7);
        thread(c,x-s,y-2,x+s*6,y,x+s*6,y-7,col,outline?4:2.3);
        if(!outline){
          thread(c,x-s*4,y+2,x-1,y+1,x-1,y-6,'#ffb088',1.4);
          oval(c,x+6*s,y-7,1.4,1.7,bone);
        }
      }
    }
    for(const s of sides)for(let i=0;i<2;i++){
      const x=s*(15-i*6),y=-8-i*11+(s===1?2:0);
      drop(c,t-.095*i-.045*(s+1)-.11,x,y-7,12*s,9,s*3,0);
      thread(c,0,1,s*4,-1,s*4,-6,bone,2.7);
      thread(c,0,1,-s*2,-2,-s*3,-5,'#ffb6a0',2.3);
      c.restore();
    }
    c.restore();
    for(let i=0;i<10;i++){
      const k=ramp(t,i*.047,.49+i*.05),r=1.6+i%3;
      pose(c,sin(i*9+k)*19,7-k*34,0,sin(pi*k));arc(c,0,0,r,r,0,tau,sea,1.2);
      oval(c,0,1-r,.97,.8,pale);c.restore();
    }
  },
  reedChoir(c,t){
    for(let i=-2;i<3;i++){
      const q=ramp(t,.24+i*.08,.68+i*.08),h=22+7*cos(i*4);
      pose(c,i*6,13,.1*i+.07*sin(10*t+i)+q*1.21);
      pole(c,0,0,0,-h,'#9aba62',1.9);
      pole(c,0,-h,0,-h-9,'#9e593d',4.8);
      thread(c,-1,-h-1,-2,-h-5,-1,-h-8,brass,1.4);
      pose(c,0,-4,-1.18);frond(c,13,2.4,1,'#739056','#c2cf71');c.restore();
      c.restore();
      flecks(c,t-.22-i*.08,i*6+7,12-h,bone,18);
    }
    ripples(c,t);
  },
};
