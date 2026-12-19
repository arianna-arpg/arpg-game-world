import { REST, type ThresholdArt } from '../../data/thresholdArt';
import type { EffectVoiceFlash } from './effectVoice';
import { type Brush, arc, bone, brass, cos, dusk, ember, frond, glint, oval, panel, pearl, pi, pose, ramp, sides, silver, sin, tau, thread } from './callingBrush';

const gold='#ffcb5a',snow='#e2ffff',navy='#28374c',ice='#71d9fb',jade='#619fbd';
const ruby='#eb4755',water='#589afa',port='#542338',blue='#253f81',violet='#bd99ef';
function line(c:Brush,x:number,y:number,X:number,Y:number,color:string,width=1.6){
  thread(c,x,y,(X+x)/2,(Y+y)/2,X,Y,color,width);
}
function light(c:Brush,x:number,y:number,size:number,tint:string){
  if(size<.1)return;
  const g=c.createRadialGradient(x,y,0,x,y,size);
  g.addColorStop(0,tint+'aa');g.addColorStop(.52,tint+'38');g.addColorStop(1,tint+'00');
  c.fillStyle=g;c.fillRect(x-size,y-size,2*size,2*size);
}
function flake(c:Brush,x:number,y:number,r:number,a:number){
  if(r<.2)return;
  pose(c,x,y,a);c.scale(r/12,r/12);
  for(let i=0;i<6;i++){
    c.rotate(pi/3);
    line(c,0,0,12,0,navy,3.4);line(c,0,0,12,0,snow,1.7);
    for(const s of sides)line(c,6,0,9,s*3,ice,1.8);
  }
  pearl(c,0,0,2.6,ice);c.restore();
}
// The north tick never turns. The ice grows from the true map bearing.
// A distant ignition is a weather report, not an attack on this ground.
function winter(c:Brush,t:number,a:number){
  const u=ramp(t,0,.24),v=ramp(t,.16,.55);
  pose(c,0,0,0,u);
  c.scale(.74+.26*u,.74+.26*u);
  oval(c,0,0,22,22,'#1b2944dd');
  arc(c,0,0,22,22,0,tau,dusk,4);
  arc(c,0,0,22,22,0,tau,brass,1.6);
  for(let i=0;i<8;i++){
    pose(c,0,0,i*pi/4);
    panel(c,[-2,-19,0,i===0?-28:-23,2,-19],i===0?gold:bone);
    c.restore();
  }
  pose(c,0,0,a);
  for(let j=-4;j<=4;j++){
    const lean=j*.126;
    const d=ramp(t,.07+.02*Math.abs(j),.4+.02*Math.abs(j));
    pose(c,0,0,lean);
    panel(c,[20,-2.5,20+d*(j===0?17:9-1.45*Math.abs(j)),0,20,2.5,14,0],
      j===0?snow:ice,navy,.9);
    c.restore();
  }
  light(c,22,0,17*v,ice);
  for(let i=0;i<10;i++){
    const p=(i*.382+1.7*t)%1;
    pose(c,36-22*p,(i%2?-1:1)*(i+2)*(1-.4*p),-.26*sin(i+t),sin(pi*p));
    line(c,-5,0,2,0,snow,i%3?1:1.8);c.restore();
  }
  panel(c,[8,-3,27+4*v,0,8,3],ice,navy,1);
  c.restore();
  flake(c,0,0,12.7*u,.5*(1-v));
  glint(c,0,0,6*sin(pi*v));c.restore();
}
function frost(c:Brush,t:number){
  pose(c,0,0);c.scale(1,.62);
  for(let i=0;i<9;i++){
    pose(c,0,0,tau*i/9+.13*sin(i));
    const u=ramp(t,.03*(i%4),.49+.024*(i%4)),len=(51+14*sin(i*8))*u;
    for(let j=0;j<4;j++){
      const x=15+j*12,k=ramp(len,x-7,x+8);
      if(!k)continue;
      for(const s of sides){
        const tip=(16-2*j)*k;
        panel(c,[x-6,0,x+tip,s*tip,x+3,0],s===1?jade:ice,navy,.9);
        line(c,x,0,x+tip,s*tip,snow,1);
      }
    }
    line(c,12,0,12+len,0,silver,4);line(c,13,0,12+len,0,snow,1.5);
    glint(c,12+len,0,4*sin(t*pi));c.restore();
  }
  c.restore();
  for(let i=0;i<12;i++){
    const a=i*2.4,p=(i*.316+t*1.3)%1;
    pose(c,cos(a)*51,31*sin(a)-31*p,0,sin(pi*p));
    flake(c,0,0,3+i%4,t*2+i);c.restore();
  }
}
// The two gates open around a clear center, with no full-screen pulse.
function basalt(c:Brush,t:number){
  const u=ramp(t,0,.34),v=ramp(t,.14,.59),cool=ramp(t,.65,1);
  // A serrated lava seam opens behind each ridge. Keep the landing
  // itself clear so an actor is never washed out by the fire.
  for(const sign of sides)light(c,sign*(14+20*u),-4,29*u,'#ff5921');
  for(const s of sides){
    pose(c,0,0);c.scale(s,1);
    const x=15+19*u;
    pose(c,0,0,0,u);
    panel(c,[15,-30,37,-26,43,9,31,28,19,24,23,13,15,8,23,2,16,-7,22,-10],port,'#782e2b',1.2);
    panel(c,[21,-23,31,-15,26,-12,36,-6,26,2,29,6,21,19,23,6,19,4,28,-7,22,-12],ember,'#b13325',1);
    line(c,27,-6,21,3,gold,1.7);c.restore();
    for(let j=0;j<6;j++){
      const y=j*9-26+4*cos(j*4+s),d=(5+sin(j*8+s)*6)*u;
      const k=ramp(t,.012*j,.28+.023*j);
      const f=x+d-6*k;
      const tooth=5+4*cos(j*5+s);
      panel(c,[f-4,y,f+9,y-9,f+8,y+4,f-tooth,y+11],'#42222a','#682d28');
      line(c,f-4,y,f+9,y-9,ember,1.3*k);
      const h=(9+10*sin(j+1)+23*(1-j/6))*k*(1-cool);
      pose(c,x+d+7*k,y+6,.22*sin(j*5+s));
      panel(c,[-9,0,-8,-h*.63,2,-h-6,8,-h*.75,8,1,0,5],'#3a2530',dusk,1.5);
      panel(c,[-8,-h*.63,2,-h-6,0,-h*.53,-4,0],'#9f4334','#672c30',1);
      line(c,-8,-h*.63,2,-h-6,ember,2);
      c.restore();
    }
    for(let i=0;i<16;i++){
      const p=(t*1.9+i*.317)%1;
      pose(c,25+v*16+9*sin(i+3*p),24-75*p+i%4*3,.28*cos(i*8+t),sin(pi*p));
      oval(c,0,0,1.2,i%3+1.6,i%2?gold:ember);c.restore();
    }
    pose(c,30+u*5,-6,.28*(1-v)+.075*s,u);
    // Carved inward horn, lit along its fracture.
    panel(c,[-5,3,9,-3,12,-28,1,-46,-14,-53,0,-32],dusk,'#a44234',2);
    panel(c,[-5,3,0,-32,-14,-53,-5,-31],'#983927','#ff742e',1.4);
    line(c,2,-14,6,-22,gold);line(c,6,-22,1,-28,ember);
    c.restore();c.restore();
  }
}
function wings(c:Brush,t:number,scale:number){
  for(const s of sides){
    pose(c,0,0);c.scale(s*scale,scale);
    for(let j=6;j>=0;j--){
      const u=ramp(t,j*.023,.38+j*.023);
      pose(c,10,7+j*1.9,-1.16+.17*j+.49*(1-u),u);
      const len=(57-j*4)*(.35+.65*u);
      frond(c,len,14-j*.73,-5,j%2?snow:silver,jade);
      for(let k=1;k<4;k++)line(c,len*k*.2,-k,len*k*.2+3,1-k,jade,.7);
      c.restore();
    }
    thread(c,11,15,14,-8,32,-21,navy,4);
    thread(c,11,15,14,-8,32,-21,gold,2);
    glint(c,32,-21,6*sin(pi*t));c.restore();
  }
}
function firmament(c:Brush,t:number){
  const u=ramp(t,.01,.44);
  for(const s of sides){
    for(let j=0;j<9;j++){
      const x=s*(15+u*(17+j*5)),y=18+6*sin(j*7+t*6)-15*t;
      oval(c,x,y,12+j%4,7+j%5,'#94bbd568');
      oval(c,x,y-4,12+j%3,5+j%5,'#f4feffb0');
    }
    for(let j=0;j<14;j++){
      const a=j*2.4+2*t,r=4+3*(1+sin(j*3.2+t));
      const x=s*(22+j*3+8*cos(a)),y=10+7*cos(j*1.75+t*3)+r*sin(a);
      oval(c,x,y,r+3,r,'#b3cee09e');oval(c,x,y-2,r+2,r-.4,'#f7ffffc8');
    }
    for(let i=0;i<9;i++){
      const p=(t*1.42+i*.32)%1;
      pose(c,s*(19+i*4+3*sin(t*9+i)),34-84*p,0,sin(pi*p));
      glint(c,0,0,2+i%4,i%2?brass:snow);c.restore();
    }
  }
  wings(c,t,1+.14*sin(pi*t));
  for(const s of sides){
    const k=ramp(t,.18,.67);
    thread(c,s*24,9,s*67,4-16*k,s*(42+21*k),-32*k,brass,1.3);
    glint(c,s*(42+21*k),-32*k,5*sin(pi*k),gold);
  }
}
function link(c:Brush,x:number,y:number,a:number,i:number){
  pose(c,x,y,a);
  const h=i%2?2.1:4;
  arc(c,0,0,6,h,0,tau,dusk,4.2);arc(c,0,0,6,h,0,tau,brass,2.4);
  arc(c,0,0,6,h,pi,1.88*pi,bone,1.2);c.restore();
}
function chain(c:Brush,u:number){
  for(const s of sides){
    pose(c,0,0);c.scale(s,1);
    for(let i=0;i<5;i++){
      const dx=5+9*i,drop=1-i*.19;
      link(c,dx+u*(14+4*i),-5-i*2+u*u*39*drop,-.2-.84*u*drop,i);
    }
    c.restore();
  }
}
export function paintSoulGlass(c:Brush,x:number,y:number,t:number,scale:number){
  if(t<=0||t>=1)return;
  const rise=ramp(t,.19,.58),snap=ramp(t,.47,.83),flow=ramp(t,.39,.78);
  pose(c,x,y,0,ramp(t,0,.23)*(1-ramp(t,.7,1)));
  c.scale(scale,scale);
  light(c,0,0,88,'#754caa');
  wings(c,rise*.59,1.30);
  pose(c,0,0,pi*rise);
  for(const s of sides){
    pose(c,0,0);c.scale(1,s);
    panel(c,[-15,-22,15,-22,13,-12,2,0,-2,0,-13,-12],'#372753',silver,1.4);
    const level=s===1?flow:1-flow;
    panel(c,[-13,-20,13,-20,11,-20+9*level,0,-20+15*level,-11,-20+9*level],violet,'#f9cdfa',.9);
    panel(c,[-19,-25,19,-25,17,-21,-17,-21],brass,bone);
    line(c,18*s,-22,18*s,22,brass,2.3);
    pearl(c,18,-23,3,gold);pearl(c,-18,-23,3,gold);
    c.restore();
  }
  for(let i=0;i<10;i++){
    const p=(i/10+3*t)%1;
    oval(c,1.4*sin(i),15-30*p,1,1.2,snow);
  }
  c.restore();
  // Sand begins in the lower glass and climbs into the upper bulb.
  chain(c,snap);glint(c,0,-4,14*sin(pi*snap));
  c.restore();
}
function wake(c:Brush,t:number,paid:boolean){
  const u=ramp(t,.03,.64);
  for(const s of sides){
    pose(c,0,0);c.scale(s,1);
    for(let i=0;i<4;i++){
      const v=ramp(t,.03*i,.59+.04*i);
      link(c,10+i*8+v*15,-5-i*2+v*(22-i*5),v*(i-.8),i);
    }
    c.restore();
  }
  for(let i=0;i<12;i++){
    const p=(t*1.8+.38*i)%1;
    const x=sin(i*2.4)*(20+p*22),y=16-60*p;
    glint(c,x,y,(2+i%3)*sin(pi*p),violet);
  }
  if(paid){
    pose(c,0,-23-24*u,0,ramp(t,.14,.42));
    light(c,0,0,25,gold);
    for(let i=0;i<7;i++){
      const a=tau*i/7+2*t;
      const r=(1-u)*25;
      pearl(c,r*cos(a),r*sin(a),3,gold);
    }
    // The crossing's banked essence.
    pose(c,0,0,0,u);
    panel(c,[0,-13,9,-3,6,7,0,12,-7,6,-9,-3],brass,gold,2);
    panel(c,[0,-11,2,-2,-6,5,-7,-3],bone,bone);
    glint(c,3,-4,7*sin(pi*t));c.restore();c.restore();
  }
}
function xpStar(c:Brush,t:number){
  for(const s of sides){
    pose(c,0,0);c.scale(s,1);
    const k=ramp(t,.1,.5);
    panel(c,[0,1,3+8*k,-3,4+8*k,7,0,10],'#98462d',brass);
    panel(c,[0,0,3+7*k,-5,3+7*k,4,0,8],bone);
    line(c,2,2,3+5*k,0,brass,1);c.restore();
  }
  const u=ramp(t,.2,.59);
  pose(c,0,1-10*u,0,u);
  light(c,0,0,13,gold);glint(c,0,0,7+sin(t*24),gold);glint(c,0,0,4,snow);
  c.restore();
}
function pit(c:Brush,t:number){
  const slam=ramp(t,.12,.36),rise=ramp(t,.33,.72);
  pose(c,0,-34);
  light(c,0,0,32,'#bd7339');
  panel(c,[-20,-2,20,-2,19,14,-19,14],'#753d2a',dusk,2);
  panel(c,[-20,-2,-20,-10+6*slam,-16,-16+7*slam,16,-16+7*slam,20,-10+6*slam,20,-2],brass,dusk,2);
  for(const s of sides){
    for(let i=0;i<4;i++)link(c,s*(5+i*9),-2+i*1.7-23*(1-slam),s*.2,i);
    line(c,15*s,-8,15*s,12,gold,2.4);
  }
  pose(c,0,3-16*(1-slam),0,slam);
  arc(c,0,-4,5,6,pi,tau,gold,3);
  panel(c,[-8,-5,8,-5,8,6,-8,6],brass,bone);
  oval(c,0,0,2.7,3,dusk);line(c,0,1,0,4,dusk,2);
  c.restore();
  for(let i=0;i<2;i++){
    const y=-12-20*rise-7*i;
    pose(c,0,y,0,rise);
    panel(c,[-11,5,0,-1,11,5,11,8,0,3,-11,8],gold);c.restore();
  }
  glint(c,0,-15-rise*27,11*rise,gold);c.restore();
}
function flask(c:Brush,isLife:boolean,t:number){
  const k=ramp(t,.07,.54),seal=ramp(t,.51,.66),col=isLife?ruby:water;
  const vessel=()=>{
    c.beginPath();c.moveTo(-3,-9);c.lineTo(-3,-5);
    if(isLife)c.bezierCurveTo(-15,-1,-10,11,0,10);
    else {c.lineTo(-8,0);c.lineTo(-7,7);c.lineTo(0,11);}
    if(isLife)c.bezierCurveTo(10,11,15,-1,3,-5);
    else {c.lineTo(7,7);c.lineTo(8,0);c.lineTo(3,-5);}
    c.lineTo(3,-9);c.closePath();
  };
  vessel();c.fillStyle=isLife?port:blue;c.fill();
  c.save();c.clip();
  c.fillStyle=col;c.fillRect(-10,11-k*16,20,18);
  oval(c,0,11-k*16,10,1.6,isLife?'#ff9880':ice);
  c.restore();
  vessel();c.strokeStyle=dusk;c.lineWidth=3;c.stroke();c.strokeStyle=bone;c.lineWidth=1.4;c.stroke();
  thread(c,-3,-3,-8,0,-5,4,snow,1.45);
  line(c,-4,-8,4,-8,brass,2.8);
  pose(c,0,-14+4*seal,0,ramp(t,.32,.51));
  panel(c,[-3,-2,3,-2,2,1,-2,1],brass);c.restore();
  glint(c,5,-4,5*sin(pi*seal));
}
function parcel(c:Brush,beat:ThresholdArt['beat'],t:number){
  const full=beat==='gift_full',drop=ramp(t,.17,.59),shut=ramp(t,.53,.7);
  const shake=full?sin(t*54)*sin(pi*ramp(t,.18,.56))*3:0;
  pose(c,shake,5);
  panel(c,[-20,12,-19,-7,-12,-14,12,-14,19,-7,20,12],'#5c362a',dusk,2);
  arc(c,0,-10,9,8,pi,tau,brass,3);
  if(!full){
    for(const s of sides){
      if((s===1&&beat==='gift_life')||(s===-1&&beat==='gift_mana'))continue;
      pose(c,beat==='gift_both'?s*(11-3*drop):0,-23+23*drop,-s*.37*(1-drop),1-shut);
      flask(c,s===-1,1);c.restore();
    }
  }
  panel(c,[-20,-5,0,-2,20,-5,21,12,15,16,-15,16,-21,12],'#a15b2d',dusk,2);
  for(const s of sides)line(c,13*s,-3,13*s,14,brass,3);
  pose(c,0,0,0,full?1:shut);
  panel(c,[-18,-10,18,-10,16,2,0,8,-16,2],'#793823',brass,1.4);
  pearl(c,0,4,3.5,gold);c.restore();
  if(full){
    for(let i=0;i<3;i++){
      const k=ramp(t,i*.06,.27+i*.06);
      panel(c,[-15+i*10,-10,-15+i*10,-10-8*k,-6+i*10,-10-8*k,-6+i*10,-10],bone);
    }
    for(const s of sides){
      line(c,-11,s*10,11,-s*10,dusk,6);
      line(c,-11,s*10,11,-s*10,'#ff635e',3.4);
    }
  }else glint(c,0,4,8*sin(pi*shut));
  c.restore();
}
const seats=Object.values(REST);
function station(c:Brush,mask:number,t:number){
  const order=seats.filter(bit=>bit&mask);
  const span=order.length*12+5,u=ramp(t,0,.26);
  pose(c,0,0,0,u);
  const x=span*u;
  panel(c,[-x,10,x,10,x-3,15,3,15,0,18,-3,15,3-x,15],'#713f2a',dusk,1.6);
  line(c,-x,10,x,10,brass,2.8);
  for(const s of sides)pearl(c,x*s,10,2.4,gold);
  c.restore();
  for(const [i,part] of order.entries()){
    const p=t-.034*i,r=ramp(p,.05,.23);
    if(!r)continue;
    const beat=sin(pi*ramp(p,.25,.43))+.65*sin(pi*ramp(p,.46,.62));
    pose(c,(i-(order.length-1)/2)*24,5-7*r-2*sin(pi*r),0,r);
    const col=part===REST.study?gold:part===REST.life||part===REST.lifeBank?ruby:water;
    light(c,0,0,15+4*beat,col);
    switch(part){
      case REST.life:{
        const s=1+.14*beat;
        c.scale(s,s);
        c.beginPath();c.moveTo(0,9);
        c.bezierCurveTo(-19,-3,-7,-14,0,-6);c.bezierCurveTo(7,-14,19,-3,0,9);
        c.fillStyle=ruby;c.fill();c.strokeStyle=dusk;c.lineWidth=3;c.stroke();
        c.strokeStyle='#ffbaa5';c.lineWidth=1.3;c.stroke();
        oval(c,-5,-4,2.4,1.6,bone,-.6);break;
      }
      case REST.mana:
        pose(c,0,-2*beat);
        c.beginPath();c.moveTo(0,-12);c.bezierCurveTo(-1,-7,-17,8,0,10);
        c.bezierCurveTo(17,8,1,-7,0,-12);c.fillStyle=water;c.fill();
        c.strokeStyle=navy;c.lineWidth=3;c.stroke();c.strokeStyle=ice;c.lineWidth=1.4;c.stroke();
        thread(c,-3,-1,-7,5,0,7,snow,1.6);c.restore();break;
      case REST.lifeBank:case REST.manaBank:flask(c,part===REST.lifeBank,p);break;
      case REST.study:xpStar(c,p);break;
    }
    c.restore();
  }
}
export function paintThreshold(c:Brush,f:EffectVoiceFlash,t:number,art:ThresholdArt){
  const gain=ramp(t,0,.14),exit=ramp(t,.74,1);
  if(gain<=0||exit>=1)return;
  pose(c,f.pos.x,f.pos.y,0,gain*(1-exit));
  c.lineCap=c.lineJoin='round';
  switch(art.beat){
    case 'winter':winter(c,t,f.chartBearing??0);break;
    case 'frost':frost(c,t);break;
    case 'underworld':basalt(c,t);break;
    case 'aetherial':firmament(c,t);break;
    case 'breach':
      for(const s of sides)thread(c,0,-46,s*76*sin(pi*t),0,0,46,f.color,4);
      break;
    case 'sworn':case 'tithe':wake(c,t,art.beat==='tithe');break;
    default:
      c.translate(0,8*(1-gain)-8*exit);
      c.rotate((f.facing??0)*(1-t));
      if(art.beat==='pit')pit(c,t);
      else {
        c.translate(0,-44);
        if(art.beat==='care')station(c,art.mask??0,t);
        else if(art.beat==='gift_lesson'||art.beat==='gift_lesson_life'||art.beat==='gift_lesson_mana'){
          const both=art.beat==='gift_lesson';
          station(c,both ? REST.lifeBank|REST.manaBank : art.beat==='gift_lesson_life' ? REST.lifeBank : REST.manaBank,t);
          const u=ramp(t,.48,.81);
          for(const s of sides){
            pose(c,s*(both?18:9),3,-s*.32,u);
            for(let j=0;j<3;j++){
              pose(c,s*4,-j*4,-pi/2+s*(1.18-j*.28));
              frond(c,12*u,4,0,gold,bone);c.restore();
            }
            c.restore();
          }
          glint(c,0,-19,10*sin(pi*u),gold);
        }
        else parcel(c,art.beat,t);
      }
  }
  c.restore();
}
