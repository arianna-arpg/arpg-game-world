import { type EscapeWake } from '../../data/escapeWake';
import type { EffectVoiceFlash } from './effectVoice';
import { type Brush, pi,tau,sin,cos,sides,ramp,dusk,bone,pale,brass,ember,
  pose,arc,frond } from './keeperBrush';
import { oval,panel,thread } from './odysseyBrush';

const leaf='#8cb748',pine='#427757',ash='#706171',wood='#a76a3f',rose='#e16581',
  red='#a53049',fog='#b2cee1',ice='#dcfaff',sea='#52c8c5',moon='#c1adff',gold='#ffd471';
type Wake=(c:Brush,t:number,heading:number)=>void;
// The tread sits under opaque subjects. Where the path opens between
// two receding banks, leave the prints visible in the channel.
const foreground = new Set<EscapeWake>([
  'woolSlip','mothVeil','lanternRun','keyTurn','sunPass','sandSpiral','hornetVeil',
  'hornShed','daisyWake','spriteScatter','roseSpiral','gullLift','jellyVeil',
  'scaleCast','starFold','eveningMoon','windFeather','chimeFlight','plumeGate',
]);

// Local +x points from the actual return gate towards the arrival. The player's
// landing remains clear. Once emitted, the wake stays on that stretch of ground.
export function paintEscapeWake(c:Brush,f:EffectVoiceFlash,t:number,form:EscapeWake) {
  const d=f.radius,open=ramp(t,0,.14),fade=1-ramp(t,.66,1);
  pose(c,f.pos.x,f.pos.y,f.facing??0,open*fade);
  c.lineCap='round';c.lineJoin='round';
  c.translate(-d*.5,0);
  c.scale(Math.min(1,d/108),Math.min(1,d/96));
  const over=foreground.has(form);
  if(over)tracks(c,t);
  pose(c,-5*(1-open)+4*ramp(t,.21,.73),0,0,.86+.14*open);
  c.scale(.74+.26*open,.74+.26*open);
  wakes[form](c,t,f.facing??0);
  c.restore();
  if(!over)tracks(c,t);
  c.restore();
}

function tracks(c:Brush,t:number) {
  // Four staggered impressions mark successful escape, even over dark terrain.
  for(let i=0;i<4;i++){
    const k=t-i*.11,step=ramp(k,0,.07)*(1-ramp(k,.16,.39)),s=i%2?1:-1;
    if(!step)continue;
    pose(c,-32+i*21,s*4.2,.15*s,.93*step);
    panel(c,[-6,-1.8,-3,-2.2,-3,2.2,-6,1.8],'#d79653',dusk,.95);
    panel(c,[-1.6,-2.5,3,-3.4,6,-2.1,7,1,4,3,-1.6,2.4],bone,dusk,1.15);
    thread(c,2,-2.5,1,0,2,2.5,brass,1.15);
    c.restore();
  }
}

function stem(c:Brush,x:number,y:number,X:number,Y:number,col=wood,w=3,bend=0) {
  const a=(x+X)/2+bend,b=(y+Y)/2;
  thread(c,x,y,a,b,X,Y,dusk,w+1.8);
  thread(c,x,y,a,b,X,Y,col,w);
}
function glow(c:Brush,x:number,y:number,r:number,col:string){
  pose(c,x,y,0,.22);oval(c,0,0,r*2.5,r*2.5,col);c.restore();
  oval(c,x,y,r,r,col);oval(c,x-.3,y-.4,r*.48,r*.48,pale);
}
// Pair under a reflected transform so drawing functions can work on the upper bank.
function banks(c:Brush,t:number,fn:(q:number,s:number)=>void) {
  for(const s of sides){
    const q=ramp(t,s<0? .1:.16,s<0? .62:.71);
    pose(c,0,0);c.scale(1,s);fn(q,s);c.restore();
  }
}
function chips(c:Brush,t:number,col:string,count=13,size=1.85,spread=18){
  for(let i=0;i<count;i++){
    const u=ramp(t,.025*i,.49+.034*i);
    if(u<=0||u>=1)continue;
    pose(c,-14+u*(35+15*cos(i*4)),-(i%2?1:-1)*(6+spread*u)+4*sin(i*8+u*4),3*u+i,sin(pi*u));
    oval(c,0,0,size,size*.6,col);c.restore();
  }
}
function tuft(c:Brush,t:number,x:number,y:number,col:string,breadth=10){
  for(let i=0;i<8;i++){
    const q=ramp(t,.047*i,.49+.056*i);
    pose(c,x+q*29+6*sin(i*4),y+breadth*sin(4*i+q*2.1),0,.66*sin(pi*q));
    oval(c,0,0,4+q*7,4+q*4,col);
    arc(c,0,0,4+q*7,4+q*4,3.4,5.7,pale,1.3);c.restore();
  }
}
function petal(c:Brush,r:number,w:number,col:string){
  c.beginPath();c.moveTo(0,0);c.bezierCurveTo(r,-w,r*1.31,-w*.39,r,0);
  c.bezierCurveTo(r*1.21,w*.81,r*.55,w,0,0);
  c.fillStyle=col;c.fill();c.strokeStyle=dusk;c.lineWidth=1;c.stroke();
  thread(c,2,0,r*.6,-1,r*.82,0,bone,.94);
}
function surf(c:Brush,t:number,col=ice){
  for(let i=0;i<3;i++){
    const q=ramp(t,.14*i,.66+.14*i);
    pose(c,-20+31*q,0,0,.82*sin(pi*q));
    arc(c,0,0,9+5*q,13+14*q,-1.51,1.5,col,1.6);c.restore();
  }
}
function facet(c:Brush,h:number,r:number,col:string){
  panel(c,[0,-r,h*.67,-r,h,0,h*.73,r,0,r],col);
  panel(c,[0,-r,h*.67,-r,h,0,3,0],ice,col,.75);
}
function tooth(c:Brush,h:number,r:number,col:string){
  panel(c,[0,-r,h*.6,-r*.7,h,0,h*.61,r*.6,0,r],col);
  thread(c,2,-r*.77,h*.57,-r*.4,h-2,0,bone,1);
}
function plume(c:Brush,len:number,col:string){
  frond(c,len,15,3,col,brass);
  for(let j=1;j<6;j++){
    const x=j*len/7;
    thread(c,x,2,x+2,0,x+3,-1.6,col===ice?fog:bone,1);
  }
  thread(c,-5,0,len*.5,1,len,3,bone,1.35);
}
function coil(c:Brush,a:number,len:number,b:number,col:string,w:number){
  c.beginPath();
  for(let i=0;i<=30;i++){
    const f=i/30,r=len*(1-.9*f),u=a+f*b;
    if(i)c.lineTo(cos(u)*r,sin(u)*r);else c.moveTo(cos(u)*r,sin(u)*r);
  }
  c.strokeStyle=col;c.lineWidth=w;c.stroke();
}

const wakes:Record<EscapeWake,Wake>={
  looseStrap(c,t){
    banks(c,t,q=>{
      stem(c,-14,23,19,2+20*q,'#b07546',5,-12*q);
      arc(c,19,2+20*q,5,4,0,tau,brass,2);
    });
  },
  briarUnhook(c,t){
    banks(c,t,q=>{
      pose(c,-5,-8-q*13,-q*1.23);
      stem(c,-22,-12,11,0,pine,4,9);
      arc(c,10,6,7,6,-1.6,2.3-q*1.2,leaf,3);
      for(let i=0;i<5;i++){
        const x=-16+6*i,y=-8+i*2;
        panel(c,[x,y,x+5,y+1,x+5,y-7],i%2?leaf:'#d6db73');
      }
      c.restore();
    });
    chips(c,t-.12,leaf);
  },
  woolSlip(c,t){
    const q=ramp(t,.14,.72);
    stem(c,-14,-13,-12,10,wood,4);
    for(let i=0;i<7;i++){
      const k=ramp(t,i*.06,.47+.07*i);
      pose(c,-10+k*(19+i*3),i*4-13+17*k*sin(i*5),k*i,1-k*k);
      coil(c,q,8-2*q,9-2*q,dusk,4.7);
      coil(c,q,8-2*q,9-2*q,i%2?bone:pale,3.2);c.restore();
    }
  },
  wheatSheaf(c,t){
    for(let j=-3;j<4;j++){
      pose(c,-23,j*1.4,j*(.065+.25*ramp(t,.14,.62)));
      stem(c,0,0,36,0,brass,1.7);
      for(let i=0;i<7;i++){
        const s=i%2?1:-1;
        oval(c,23+i*2.6,2*s,3.7,1.65,i%3?gold:bone,.66*s);
      }
      c.restore();
    }
    banks(c,t,q=>stem(c,-13,-6-17*q,-5,-3-12*q,red,2.8));
    chips(c,t-.12,gold);
  },
  needlePass(c,t){
    banks(c,t,(q,s)=>{
      for(let i=-2;i<=2;i++){
        pose(c,10*i,-25-q*4,pi*.5+q*i*.64+s*.07);
        tooth(c,(22-3*i*i)*(1-.48*q),5,i%2?'#88919b':'#596673');c.restore();
      }
    });
    chips(c,t-.07,fog,16,2.4);
  },
  acornLift(c,t){
    banks(c,t,(q,s)=>{
      pose(c,-8+18*q,-8-13*q,s*.65+q*2);
      for(let j=-1;j<=1;j++){pose(c,0,0,j*.63);frond(c,20,11,2,pine,leaf);c.restore();}
      oval(c,0,0,7.4,9.4,'#582e29');oval(c,0,0,6.4,8.4,'#d48b3e');
      arc(c,0,0,4,6,-.5,.88,bone,1.5);
      pose(c,0,-5-12*q,2*q);oval(c,0,0,7.5,4.6,'#785036');
      arc(c,0,0,6,3,pi,5.7,bone,1);c.restore();c.restore();
    });
  },
  mothVeil(c,t){
    for(let i=0;i<6;i++){
      const q=ramp(t,.052*i,.63+.054*i);
      pose(c,-21+5*i+q*(24+7*sin(3*i)),(i%2?1:-1)*(8+q*(10+9*cos(i*4)))+4*sin(i*6+6*q),sin(q*7+i)*.6,1-q*q*q);
      for(const s of sides){
        pose(c,0,0);c.scale(1,s*(.63+.37*cos(t*32+i)));
        panel(c,[-6,-8,2,-6,9,-12,7,-4,0,0,-4,-2],i%2?'#9465c6':'#cfaae2');
        oval(c,3,-5,2,2,moon);c.restore();
      }
      oval(c,0,0,5,1.5,bone);c.restore();
    }
  },
  lanternRun(c,t,heading){
    const q=ramp(t,.08,.71);
    pose(c,0,0,-heading);
    pose(c,-7,-24,-.68*sin(6*q));
    stem(c,0,0,0,17,pine,2,6);
    pose(c,0,22+q*7,q*.16);
    for(let j=-2;j<=2;j++)oval(c,j*5,0,5,11-j*j,j%2?ember:'#d46926');
    for(const s of sides)panel(c,[s*3,-2,s*8,-5,s*9,-1],gold);
    thread(c,-8,4,0,10,9,4,bone,2.2);c.restore();c.restore();c.restore();
    chips(c,t-.09,ember,17);
  },
  mourningLace(c,t){
    banks(c,t,(q,s)=>{
      for(let i=0;i<14;i++){
        const x=-22+i*3.6,y=-3-20*q+sin(i*.58-q*9+s)*5;
        oval(c,x,y,4.6,3.8,'#413244');arc(c,x,y,3,4,pi,6,'#cfb3c8',1.45);
      }
    });
    pose(c,-20,17*ramp(t,.07,.57),t*3);stem(c,0,0,14,0,brass,1.4);
    oval(c,0,0,4,4,bone);c.restore();
  },
  keyTurn(c,t){
    const q=ramp(t,.12,.51),pull=ramp(t,.32,.76);
    pose(c,-5-10*pull,0);
    panel(c,[-10,-14,8,-18,13,0,8,18,-10,14,-14,0],ash);
    for(const s of sides)arc(c,-1,s*13,6,7,0,tau,brass,1.5);
    oval(c,0,0,6,6,dusk);c.restore();
    pose(c,-5+17*pull,0,-.78+q*1.91);
    arc(c,0,0,6,6,0,tau,gold,3);stem(c,6,0,23,0,brass,3.2);
    for(const x of [16,22])stem(c,x,0,x,-6,gold,2);c.restore();
  },
  snowFlurry(c,t){
    for(let j=0;j<6;j++){
      const q=ramp(t,.064*j,.52+j*.074);
      pose(c,16*q,0,j*tau/6+q*.94,1-q*q);
      c.translate(10*q,0);stem(c,0,0,21,0,ice,2.3);
      for(const s of sides)for(const i of [7,13])thread(c,i,0,i+5,3*s,i+6,6*s,fog,2.3);
      c.restore();
    }
    chips(c,t,ice,19,1.9);
  },
  ashTracks(c,t){
    for(let j=-2;j<=2;j++){
      const q=ramp(t,.09+j*.04,.65+.05*j);
      pose(c,5*j+21*q,6*sin(j*2)+q*j*8,j*3*q);
      panel(c,[-8,0,-2,-7,6,-5,7,3,0,6],ash);
      pose(c,0,0,0,1-q);thread(c,-5,0,0,-4,5,3,ember,3);
      glow(c,3,0,3,gold);c.restore();c.restore();
    }
    chips(c,t-.1,'#bdaca2',18);
  },
  sunPass(c,t){
    const q=ramp(t,.12,.66);
    pose(c,0,0,0,.8*sin(pi*q));glow(c,0,0,10,gold);
    for(let i=0;i<12;i++){
      c.rotate(pi/6);thread(c,12,0,16,0,24,0,gold,1.4);
    }
    c.restore();
    banks(c,t,u=>{
      pose(c,-4,-6-u*15);
      panel(c,[-21,-5,6,-12,27,-1,11,-2,-9,5],'#b96e31');
      thread(c,-19,3,-5,-13,25,-1,'#ffda93',3);c.restore();
    });
  },
  sandSpiral(c,t){
    for(let i=0;i<8;i++){
      const q=ramp(t,i*.04,.49+i*.056),r=5+1.89*i,a=15*t-i*.6;
      pose(c,13-i*4+24*q,4*sin(.8*i+q*7),q,1-q);
      arc(c,0,0,5,r,a,a+5.24,i%2?brass:'#ffe0a2',2.5);
      oval(c,5*cos(a),r*sin(a),2.4,2.4,bone);c.restore();
    }
    chips(c,t-.08,gold,18,1.6,23);
  },
  saltCrust(c,t){
    banks(c,t,(q,s)=>{
      for(let j=-2;j<=2;j++){
        const u=ramp(t,.06*(2+j),.56+.065*(2+j));
        pose(c,8*j+7*q,-12-12*u,pi*.5+j*.24+u*3*s);
        facet(c,13+5*cos(j*3),4.5,'#90b6bd');c.restore();
      }
    });
    chips(c,t,fog,12,2.7);
  },
  hornetVeil(c,t){
    for(let i=0;i<7;i++){
      const a=tau*i/7,x=12*cos(a),y=12*sin(a),q=ramp(t,.044*i,.52+.06*i);
      pose(c,x,y,0,1-q);
      panel(c,[-6,0,-3,-5,3,-5,6,0,3,5,-3,5],'#754422',brass,1.5);c.restore();
      pose(c,x*(1+q)+q*14,y*(1+q*1.26)+4*sin(8*q+i),.55*cos(q*9+i),1-q*q*q);
      for(const s of sides)oval(c,0,s*4,3.6,2.7,ice,s*(-.7+.48*sin(t*42)));
      oval(c,0,0,6,3,dusk);
      for(const x of [-2,2])oval(c,x,0,1.2,2.7,'#ffc346');c.restore();
    }
  },
  mesaSteps(c,t){
    for(let j=0;j<5;j++){
      const x=-18+9*j,u=ramp(t,.076*j,.42+.086*j);
      banks(c,t,(_,s)=>{
        pose(c,x+3*sin(j)*u,-8-12*u,s*(.12+j*.33)*u);
        panel(c,[-4,-9,4,-9,6,4,-1,10,-5,7],j%2?'#b5633b':'#974634');
        for(const y of [-5,2])thread(c,-3,y,0,y+1,4,y-1,'#f0ae68',1.6);c.restore();
      });
    }
    chips(c,t-.16,brass,10);
  },
  courtScreen(c,t){
    banks(c,t,q=>{
      for(let j=0;j<4;j++){
        pose(c,(j%2)*5,-26+(6*j+3)*(1-.73*q),0);
        c.scale(1,1-.5*q);
        panel(c,[-14,-4,11,-4,16,0,11,4,-14,4],j%2?'#1a5a64':'#298280',brass);
        arc(c,1,0,5,3,0,tau,gold,1);oval(c,1,0,2,1.6,bone);
        c.restore();
      }
    });
  },
  vineCanopy(c,t){
    banks(c,t,(q,s)=>{
      for(let i=-1;i<=1;i++){
        pose(c,12*i,-24,-q*1.28*s);
        stem(c,0,0,2,24,pine,2.8,s*9);
        for(let j=0;j<3;j++){
          pose(c,4*s,j*7+4,j%2?2.63:.57);frond(c,12,8,-2,leaf,bone);c.restore();
        }
        c.restore();
      }
    });
    chips(c,t-.1,sea,13,2);
  },
  rushPass(c,t){
    surf(c,t,sea);
    banks(c,t,(q,s)=>{
      for(let i=-2;i<=2;i++){
        pose(c,9*i,-23,-q*1.32*s+i*.13);
        stem(c,0,0,1,19,leaf,2,2);stem(c,1,16,1,23,'#9c613a',4);
        oval(c,0,18,1.4,3,brass);c.restore();
      }
    });
  },
  hornShed(c,t){
    const q=ramp(t,.12,.68);
    pose(c,-11,-3,q*1.3);
    for(let i=0;i<12;i++){
      const r=9-.69*i,x=2.5*i,y=-12+i*i*.19;
      oval(c,x,y,r,1+r,'#574052');
      if(i<11)arc(c,x,y,r,1+r,4.31,5.4,'#d3a78e',1.3);
      if(i%3===0){
        pose(c,x+13*q,y-19*q,q*i,1-q*q);
        arc(c,0,0,r*.58,r+1,0,tau,brass,2);c.restore();
      }
    }
    c.restore();tuft(c,t-.13,6,9,'#99818d',5);
  },
  cogSlip(c,t){
    banks(c,t,(q,s)=>{
      pose(c,0,-11-10*q,s*.17+3*q);
      for(let j=0;j<9;j++){
        c.rotate(tau/9);
        panel(c,[7,-2,13,-2.5,13,2,7,2],brass);
        thread(c,1,0,5,0,9,0,ash,1.8);
      }
      arc(c,0,0,9,9,0,tau,'#bf7854',3.4);
      oval(c,0,0,4,4,dusk);oval(c,0,0,2,2,bone);c.restore();
    });
    chips(c,t-.09,ember,8);
  },
  siegeCords(c,t){
    banks(c,t,q=>{
      stem(c,-18,-20,18,-20,wood,6);
      for(const s of sides){
        const x=16*s;
        oval(c,x,-20,2,2,fog);
        stem(c,x,-18,q*x*.39,-18*q,brass,2.8,sin(t*32)*q*7);
        thread(c,x-1,-16,x*.7,-12,x*.44,-8-10*q,bone,1.3);
      }
    });
    chips(c,t-.13,bone,8);
  },
  coalHooves(c,t){
    for(let i=0;i<4;i++){
      const q=ramp(t,.088*i,.41+.12*i);
      pose(c,-18+i*13,(i%2?1:-1)*(10+7*q),.1*i,1-q);
      for(const s of sides){
        oval(c,0,4*s,7,3.6,'#552633',-.32*s);
        oval(c,0,4*s,6,2.6,ember,-.32*s);
        oval(c,1,4*s,3,1.5,gold,-.32*s);
      }
      c.restore();
    }
    chips(c,t-.06,ember,12,2.1);
  },
  membraneTear(c,t){
    banks(c,t,q=>{
      pose(c,0,-13-8*q);
      oval(c,0,0,22,9-5*q,'#b55072');
      arc(c,0,0,21,8-5*q,.2,2.97,'#ffc3c4',2.1);c.restore();
      for(let i=-3;i<=3;i++){
        const u=ramp(t,.13+.1*Math.abs(i),.44+.11*Math.abs(i));
        thread(c,6*i,-11-9*q,8*i,-4-8*q,4*i,-21*u,'#ee99ac',3.2-2*u);
        oval(c,4*i,-21*u,2.3,2.8,'#ffd1ca');
      }
    });
  },
  lavaSoles(c,t){
    for(let i=0;i<7;i++){
      const q=ramp(t,i*.06,.37+i*.074);
      pose(c,-22+7*i,10*sin(i*2),.41*i);
      oval(c,0,0,10,9,'#332732');
      pose(c,0,0,0,1-q);
      oval(c,0,0,9,7,ember);oval(c,0,0,7,4,gold);c.restore();
      for(let j=0;j<3;j++){
        c.rotate(tau/3);pose(c,0,0,0,q);
        panel(c,[1,0,4,-7,9,-3,7,3,2,4],ash,dusk,.76);c.restore();
      }
      c.restore();
    }
    chips(c,t,ember,11);
  },
  scallopTide(c,t){
    surf(c,t,ice);
    for(let i=-5;i<=5;i++){
      const q=ramp(t,.04*Math.abs(i),.54+.05*Math.abs(i));
      pose(c,-14+q*19,9*q*sin(i),i*(.12+.21*q),1-q*q);
      petal(c,32-1.7*Math.abs(i),5,i%2?'#e78970':'#ffbea0');c.restore();
    }
    chips(c,t-.14,ice,15,2.2);
  },
  daisyWake(c,t){
    for(let i=0;i<12;i++){
      const u=ramp(t,i*.027,.47+i*.037),a=tau*i/12;
      pose(c,(6+13*u)*cos(a)+16*u,(6+12*u)*sin(a),a+3*u,1-u*u);
      petal(c,14,5,pale);c.restore();
    }
    oval(c,0,0,8,8,brass);oval(c,0,0,6,6,gold);chips(c,t-.25,gold,8);
  },
  spriteScatter(c,t){
    const q=ramp(t,.08,.52);
    for(const s of sides){
      pose(c,-17,0,q*s*.94);
      c.beginPath();c.moveTo(0,0);c.bezierCurveTo(0,14*s,18,5*s,25,14*s);
      c.quadraticCurveTo(25,6*s,21,0);c.closePath();
      c.fillStyle=s>0?'#5d5395':'#8762b7';c.fill();c.strokeStyle=moon;c.lineWidth=1.4;c.stroke();
      thread(c,1,0,8,5*s,22,6*s,moon,1.3);
      c.restore();
    }
    for(let i=0;i<8;i++){
      const u=ramp(t,.05*i,.55+i*.06);
      pose(c,-6+u*37,7*sin(i*8)+u*(15*sin(i*5+5*u)),0,1-u*u);
      glow(c,0,0,2.5+.8*cos(t*24+i),'#e2ff80');c.restore();
    }
  },
  amberSap(c,t){
    banks(c,t,q=>{
      pose(c,0,-9-q*10);
      panel(c,[-22,-7,14,-10,23,5,6,7,2,3,-19,8],wood);
      for(let i=0;i<4;i++)thread(c,-17,i*3-4,0,i-5,16,i*3-5,'#643529',1.6);c.restore();
      thread(c,-8,-7-q*10,-6,-4,4,-15*ramp(t,.26,.43),brass,5-3*q);
    });
    for(let j=0;j<5;j++){
      const u=ramp(t,.25+.06*j,.58+.08*j);
      glow(c,4+u*(11+j*4),sin(j*7)*u*16,3,brass);
    }
  },
  roseSpiral(c,t){
    for(let i=0;i<13;i++){
      const q=ramp(t,i*.031,.46+i*.036),a=i*2.4+q*3.4,r=6+q*17;
      pose(c,r*cos(a)+7*q,r*sin(a),a+1.12+q*1.4,1-q*q);
      petal(c,16-i*.38,11-i*.32,i%2?rose:red);c.restore();
    }
  },
  stalkLadder(c,t){
    const k=ramp(t,.09,.65);
    pose(c,-1,15*k,-.44*k);
    stem(c,-22,0,22,0,pine,4,4);
    for(let i=-2;i<=2;i++){
      const u=ramp(t,.11+i*.04,.61+i*.07);
      oval(c,9*i,0,2.8,3.4,leaf);
      for(const s of sides){
        pose(c,i*9,0,s*(1.41-1.1*u));
        frond(c,19,9,3*s,'#629c46',gold);c.restore();
      }
    }
    c.restore();
  },
  mulchPeel(c,t){
    banks(c,t,(q,s)=>{
      for(let j=0;j<3;j++){
        pose(c,-18+6*j,-4*j,s*q*(1.12-.2*j));
        panel(c,[0,-6,30,-4,35,0,22,-1,23,2,1,2],j%2?'#934e37':wood);
        thread(c,0,-3,10,0,26,-2,'#e59b62',1);c.restore();
      }
    });
    for(let i=0;i<11;i++){
      const u=ramp(t,i*.033,.54+i*.041);
      pose(c,28*u-9,17*sin(i*7+u),0,sin(pi*u));
      glow(c,0,0,2,'#ffd784');c.restore();
    }
  },
  rootArch(c,t){
    banks(c,t,()=>{
      for(let j=0;j<4;j++){
        const u=ramp(t,.09*j,.45+.101*j);
        pose(c,-17+11*j,-23-3*u,1.32*u);
        stem(c,0,0,3,22,wood,4,10);
        for(const s of sides)thread(c,5,17,7,21,s*7,24,'#deb578',2.1);
        c.restore();
      }
    });
  },
  antColumn(c,t){
    for(let j=0;j<9;j++){
      const s=j%2?1:-1,u=ramp(t,.036*j,.48+j*.05);
      pose(c,23-j*6+10*u,s*(1+23*u),s*u*1.12);
      for(const k of sides)for(let i=-1;i<=1;i++)
        thread(c,0,0,i*2,k*3,i*3+sin(44*t+j*4),k*5,brass,.94);
      for(let i=-1;i<=1;i++){
        oval(c,3.4*i,0,i===-1?3:2.1,i===-1?2.6:1.9,dusk);
        oval(c,3.4*i,-.4,1.44,1.18,ember);
      }
      c.restore();
    }
  },
  fernCoil(c,t){
    banks(c,t,q=>{
      pose(c,3,-9-10*q,q*.68);
      const r=14-5*q;
      stem(c,-24,2,-r,0,pine,3);
      coil(c,pi,r,5+9*q,dusk,5);coil(c,pi,r,5+9*q,leaf,3.3);
      for(let i=0;i<5;i++){
        pose(c,-12-i*3,0,-1.24+.2*i);frond(c,10,6,-1,pine,bone);c.restore();
      }
      c.restore();
    });
  },
  gullLift(c,t){
    banks(c,t,(q,s)=>{
      pose(c,s*7-11+23*q,-9-q*13,-.37*q);
      const h=sin(21*t+s)*8;
      for(const d of sides){
        thread(c,-2,0,6,d*10,-9,d*(15+h),ash,4.6);
        thread(c,-2,0,6,d*10,-7,d*(14+h),ice,3.2);
      }
      oval(c,0,0,7,2.8,pale);oval(c,6,0,2.9,2.7,ice);
      oval(c,7,-1,.8,.8,dusk);
      panel(c,[8,-1,13,0,8,1],gold,brass,.8);c.restore();
    });
    surf(c,t-.04,sea);
  },
  breakerCurl(c,t){
    const q=ramp(t,.08,.71);
    pose(c,-14+27*q,0,q*.61,1-q*q);
    for(let j=0;j<5;j++){
      arc(c,-6+j*4,0,13,22,-1.58,1.51,j===4?ice:j%2?sea:'#4384a6',5);
    }
    coil(c,-pi/2,13,8,ice,2.8);c.restore();
    chips(c,t-.11,ice,17,2,23);
  },
  brineBubbles(c,t){
    surf(c,t,sea);
    for(let i=0;i<10;i++){
      const u=ramp(t,.043*i,.43+.052*i),r=3+6*sin(pi*u);
      pose(c,-14+i*3+u*9,13*sin(8*i+u*3),0,1-ramp(u,.66,1));
      arc(c,0,0,r,r,0,tau*(1-ramp(u,.63,1)),sea,1.9);
      arc(c,0,0,r-1,r-1,3.4,4.6,pale,2);c.restore();
    }
    chips(c,t-.12,ice,12);
  },
  propRoots(c,t){
    banks(c,t,q=>{
      pose(c,0,-9-q*11);
      for(let i=-1;i<=1;i++){
        arc(c,11*i,-7,10,16,0,pi,dusk,6);
        arc(c,11*i,-7,10,16,0,pi,i===0?'#b67b48':'#744733',4);
        pose(c,11*i,4+q*12,0,1-q);
        oval(c,0,0,2,4,'#b58f62');c.restore();
      }
      c.restore();
    });
    surf(c,t-.1,'#8fac86');
  },
  anemone(c,t){
    banks(c,t,(q,s)=>{
      arc(c,0,-24,21,7,0,pi,'#944664',5);
      for(let j=-3;j<=3;j++){
        const k=ramp(t,.18+.045*j,.55+.064*j);
        const y=-3-14*k,x=j*6+4*sin(14*t+2*j);
        thread(c,j*6,-22,j*6+9*cos(8*t+j),-11-k*9,x,y,j%2?rose:'#b86799',3.1);
        glow(c,x+q*q*(j+4),y+7*q*s,2.1,'#ffb387');
      }
    });
  },
  jellyVeil(c,t){
    const k=ramp(t,.09,.75),pulse=sin(16*t);
    pose(c,-8+20*k,6*sin(7*t),.27*cos(t*6));
    for(let j=-3;j<=3;j++){
      const y=j*(4+.65*pulse);
      thread(c,0,y,-10,y+12*sin(t*18+j),-24+6*cos(j),y+6*cos(t*14+j),j%2?moon:sea,1.8);
    }
    pose(c,0,0,0,.8);oval(c,4,0,10+2*pulse,17-pulse*2,'#718bd6');
    arc(c,1,0,15+2*pulse,18-pulse*2,-pi/2,pi/2,ice,2.4);c.restore();
    for(let i=-2;i<=2;i++)glow(c,4+3*cos(i),6*i,2.2,moon);c.restore();
  },
  ropeBridge(c,t){
    banks(c,t,q=>thread(c,-27,-16,0,-12+20*q,27,-16,brass,2.3));
    for(let j=-3;j<=3;j++){
      const k=ramp(t,.16+j*.05,.64+j*.054);
      pose(c,j*7+7*k,18*k*sin(5*j+1),k*(4+sin(j)),1-k*.72);
      c.scale(.9,.95-.45*k);
      panel(c,[-3,-19,3,-19,3,18,-3,19],j%2?wood:'#8e5c44');
      for(const s of sides)oval(c,0,15*s,1.4,1.4,bone);c.restore();
    }
  },
  geyserBreathe(c,t){
    banks(c,t,(q,s)=>{
      pose(c,-6,-5,-q*.61);
      for(let j=0;j<4;j++){
        const u=ramp(t,j*.05,.55+j*.073);
        pose(c,0,0,0,sin(pi*u));
        thread(c,-17,4,4,-2-j*4,17+7*u,-4-j*2,ice,2.1);c.restore();
      }
      c.restore();
      tuft(c,t-.04*(1+s),-13,-11-6*q,'#9fcdd9',9);
    });
  },
  charSplints(c,t){
    banks(c,t,q=>{
      pose(c,0,-6-q*11,q*.4);
      panel(c,[-22,-7,17,-6,26,-2,17,2,5,6,-4,1,-18,4],'#523c38');
      thread(c,-16,2,-5,-1,14,3,ember,2);
      for(let i=0;i<5;i++){
        pose(c,i*7-15,2,pi/2+.31*sin(26*t+i),1-q);
        frond(c,12+sin(i*5+t*14)*4,7,1,ember,gold);c.restore();
      }
      c.restore();
    });
    chips(c,t,brass);
  },
  bloodThread(c,t){
    banks(c,t,q=>{
      for(let j=0;j<2;j++){
        const x=19-38*j,y=-4-14*q;
        thread(c,x,-17,-19+38*j,18-39*q,-x,y,red,5.5);
        thread(c,x,-18,-19+38*j,17-39*q,-x,y,'#ff8190',1.35);
      }
      glow(c,19*q,-4-14*q,4-q*2,rose);
    });
  },
  gutValves(c,t){
    banks(c,t,()=>{
      for(let j=0;j<6;j++){
        const u=ramp(t,.061*j,.43+.067*j);
        pose(c,j*7-18,-15-u*8,.18);
        oval(c,0,0,6,16-u*11,'#753042');oval(c,1,0,4.5,14-u*10,j%2?rose:'#c25e6a');
        arc(c,0,0,3,13-u*9,.9,2.36,'#ffb69b',1.5);c.restore();
      }
    });
  },
  caveDrip(c,t){
    banks(c,t,()=>{
      for(let j=-2;j<=2;j++){
        const k=ramp(t,.13+.044*j,.52+.06*j),h=17+6*cos(3*j);
        pose(c,10*j,-25-5*k,pi/2);
        tooth(c,h*(1-.72*k),6,j%2?'#a19784':'#c5b697');c.restore();
        pose(c,10*j+13*k,h-25+11*k,0,1-k*k);
        glow(c,0,0,2.5,sea);c.restore();
      }
    });
  },
  fossilFrond(c,t){
    stem(c,-23,0,19,0,'#675542',3);
    banks(c,t,()=>{
      for(let j=0;j<6;j++){
        const q=ramp(t,.048*j,.43+.066*j);
        pose(c,-21+7*j+q*6,-3-15*q,-1+q*(1.2+j*.47),1-.76*q);
        frond(c,22-j*2,10,2,'#ab997a',bone);
        thread(c,7,-1,6,0,8,3,ash,1);c.restore();
      }
    });
    chips(c,t-.14,bone,11);
  },
  obsidianShell(c,t){
    pose(c,0,0,0,1-ramp(t,.41,.72));
    for(let i=-2;i<=2;i++)glow(c,7*i,sin(i*2)*4,6,ember);
    c.restore();
    banks(c,t,q=>{
      for(let j=-2;j<=2;j++){
        pose(c,j*9,-16-6*q,pi*.5+j*.41*q);
        const h=20-11*q+2*sin(j);
        panel(c,[-4,-6,h-3,-5,h,0,h-5,6,2,4],'#332435','#aa5d42');
        panel(c,[1,-4,h-3,-5,h,0],'#706280',ash,.6);
        thread(c,h-5,5,h,2,h,0,ember,1.6);c.restore();
      }
    });
  },
  scaleCast(c,t){
    for(let j=8;j>=0;j--){
      const u=ramp(t,.04*j,.5+.05*j),x=j*5-23;
      pose(c,x+11*u,10*sin(j*.6+t*5)+14*u*(j%2?1:-1),u*3+.3*cos(j),1-u*u);
      const r=10-j*.63;
      panel(c,[-5,-r,4,-r*.72,11,0,4,r*.72,-5,r],j%2?'#873839':'#b74b2d');
      thread(c,-4,-r,12,0,-4,r,brass,1.8);oval(c,2,0,2,1.2,gold);c.restore();
    }
  },
  grassSeeds(c,t){
    banks(c,t,()=>{
      for(let j=0;j<9;j++){
        const u=ramp(t,.043*j,.38+.053*j);
        pose(c,4*j-20,-17,1.6-u*1.55+.18*cos(11*t+j));
        frond(c,21+5*sin(j*3),6,3,j%2?leaf:pine,'#d9da77');c.restore();
      }
    });
    chips(c,t-.15,bone,16,1.95);
  },
  starFold(c,t){
    const q=ramp(t,.13,.66);
    for(let j=-3;j<=3;j++){
      const x=j*8*(1-q),y=sin(j*5)*13*(1-q);
      if(j<3)thread(c,x,y,x+3,y,(j+1)*8*(1-q),sin((j+1)*5)*13*(1-q),'#625094',1.7);
      pose(c,x,y,t*2+j*.4);
      panel(c,[-7,0,-2,-2,0,-8,2,-2,7,0,2,2,0,8,-2,2],ice,'#57427f',1.6);
      glow(c,0,0,2.9,'#8562eb');c.restore();
    }
  },
  chimeFlight(c,t){
    for(let j=-2;j<=2;j++){
      const u=ramp(t,.06*(j+2),.58+.07*(j+2));
      pose(c,10*j,-21,pi/2+.48*sin((17+2*j)*t)*sin(pi*u));
      stem(c,0,0,7,0,brass,1.1);c.translate(7,0);
      facet(c,29-5*Math.abs(j),3.6,j%2?moon:'#7baed1');
      pose(c,24-5*Math.abs(j),0,0,1-u);glow(c,0,0,3,moon);c.restore();c.restore();
    }
    chips(c,t-.1,ice);
  },
  nimbusSlip(c,t){
    banks(c,t,q=>{
      pose(c,-6,-8-q*12,0,1-.78*q);
      for(let i=-2;i<=2;i++){
        const r=11-1.5*Math.abs(i);
        oval(c,10*i,2*cos(i*3),r+1.7,r+1.7,'#4b7293');
        oval(c,10*i,2*cos(i*3),r,r*.97,'#80afc8');
        arc(c,10*i,2*cos(i*3),r,r*.97,3.2,5.6,ice,2);
      }
      c.restore();tuft(c,t-.17,-17,-15,ice,8);
    });
  },
  eveningMoon(c,t){
    const q=ramp(t,.11,.76);
    pose(c,-14+31*q,-7*sin(q*pi),-.8+q*1.6);
    c.beginPath();c.arc(0,0,16,.84,tau-.84);
    c.bezierCurveTo(-8,-13,-8,13,10.7,12);c.fillStyle=ice;c.fill();
    c.strokeStyle='#64498c';c.lineWidth=1.7;c.stroke();c.restore();
    for(let j=0;j<4;j++){
      pose(c,3-32*q,2+j*3,.07*j);
      frond(c,28,6,1,j%2?'#765480':'#99719f',moon);c.restore();
    }
  },
  windFeather(c,t){
    const q=ramp(t,.15,.71);
    pose(c,-21,4,-.26);
    stem(c,0,0,41,0,bone,1.6);
    for(let i=0;i<9;i++)for(const s of sides){
      const k=ramp(t,.043*i,.49+.057*i);
      pose(c,4*i+10*k,s*(14*k+6*k*sin(q*8+i)),s*(.86+k*3),1-k*.68);
      frond(c,16-i*.6,6,2,ice,sea);c.restore();
    }
    c.restore();
    for(const s of sides){
      pose(c,-7+16*q,s*14,0,sin(pi*q));coil(c,s*pi,10,6,sea,1.6);c.restore();
    }
  },
  keepGrate(c,t){
    const q=ramp(t,.16,.67);
    for(let j=-2;j<=2;j++){
      const u=ramp(t,.16+.04*j,.53+.047*j);
      pose(c,9*j,-21,pi/2);
      stem(c,0,0,29-26*u,0,brass,3.4);
      c.translate(27-26*u,0);tooth(c,9,4,gold);c.restore();
    }
    for(const y of [-14,1])stem(c,-23,y-15*q,23,y-15*q,ash,4);
    for(let j=-2;j<=2;j++)oval(c,j*9,1-15*q,2,2,gold);
  },
  dawnFans(c,t){
    banks(c,t,q=>{
      pose(c,-8,-4-12*q);
      for(let j=0;j<9;j++){
        const a=sin(pi*ramp(t,j*.015,.76+j*.023));
        pose(c,0,0,-j*a*.275);petal(c,22+3*sin(j),4,j%2?gold:brass);c.restore();
      }
      glow(c,0,0,5,gold);c.restore();
    });
  },
  plumeGate(c,t){
    banks(c,t,q=>{
      pose(c,-17,-3-9*q,-.86*q);
      for(let j=5;j>=0;j--){
        pose(c,0,0,-.17*j+.34);plume(c,35-2*j,ice);c.restore();
      }
      c.restore();
      pose(c,-8+24*q,-4-9*q,.6*sin(q*7),sin(pi*q));plume(c,20,ice);c.restore();
    });
  },
  skyArcade(c,t){
    for(let i=0;i<4;i++){
      const u=ramp(t,.12*i,.56+.12*i),r=1-.6*u;
      pose(c,-17+11*i+18*u,0,0,1-u);c.scale(r,r);
      arc(c,0,0,11,21,-pi/2,pi/2,dusk,6);
      arc(c,0,0,11,21,-pi/2,pi/2,ice,4.6);
      for(const s of sides)stem(c,-8,21*s,2,21*s,brass,3.8);
      oval(c,11,0,3,4,gold);c.restore();
    }
    tuft(c,t-.23,-15,0,fog);
  },
};
