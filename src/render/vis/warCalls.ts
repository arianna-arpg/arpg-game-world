import type { CallBeat } from '../../data/furyArt';
import type { EffectVoiceFlash } from './effectVoice';
import { type Brush, arc, bone, brass, cos, dusk, ember, frond, glint, oval, panel, pearl, pi, pose, ramp, sides, sin, tau, thread, wine } from './callingBrush';
import { hot } from './furyArt';

const rind='#ab421e', gold='#ffd562', seed='#f9f89e', vine='#8db54a', venom='#adf468';

function lantern(c:Brush,s:number) {
  pose(c,0,0);c.scale(s,s);
  thread(c,0,-8,-3,-19,6,-17,dusk,6);
  thread(c,0,-8,-3,-19,6,-17,vine,3);
  for(const j of [-2,2,-1,1,0]){
    const d=Math.abs(j);
    oval(c,5*j,0,7,12-d,d===2?rind:d?ember:gold);
    arc(c,5*j,-1,6,10-d,pi,pi*1.56,bone,1.3);
  }
  for(const j of sides)panel(c,[j*3,-2,j*11,-6,j*9,1],dusk);
  panel(c,[-10,3,-3,5,0,3,4,6,10,3,5,9,-5,8],dusk);
  c.restore();
}

// The vine always encloses the real damage area. Molten pulp grows out
// to that same edge on the cast clock and breaks apart on the hit.
function orchardSite(c:Brush,t:number,hit:boolean){
  if(!hit){
    oval(c,0,0,82,82,'#54132058');
    oval(c,0,0,82*t,82*t,'#ff6b1566');
    arc(c,0,0,81,81,0,tau,dusk,6);
    arc(c,0,0,81,81,0,tau,'#ff8f36',3);

  }
  for(let i=0;i<8;i++){
    pose(c,0,0,i*pi/4);
    if(hit){
      const d=20+63*ramp(t,0,.97);
      pose(c,d,7*sin(i*3+t*5),t*5);
      panel(c,[-9,-10,6,-6,11,6,-4,11],rind);
      panel(c,[-9,-10,3,-5,7,2,-6,4],ember);
      oval(c,11,14,6,3,seed,.6);c.restore();
    } else {
      const u=ramp(t,i*.012,.75+i*.013);
      thread(c,14,0,14+28*u,28*u,14+63*u,0,'#472716',5);
      thread(c,14,0,14+28*u,28*u,14+63*u,0,vine,2);
      pose(c,14+61*u,1,-1.3+.16*cos(10*t+i),u);
      frond(c,16,9,-5,vine,seed);c.restore();
    }
    c.restore();
  }
  if(!hit)arc(c,0,0,81*t,81*t,0,tau,gold,4);
  hot(c,0,0,38+23*t,hit?gold:ember);
  if(!hit)lantern(c,.62+1.08*ramp(t,.02,.84));
}
function harvest(c:Brush,r:number,t:number,roots:boolean){
  // One crown at the caster. Only the six actual zones carry lit gourds.
  const u=ramp(t,0,.35),height=r+15+11*u;
  if(!roots){
    for(const side of sides){
      pose(c,0,0);c.scale(side,1);
      thread(c,r*.55,1,58*u,-r,15,-height,dusk,11);
      thread(c,r*.55,1,58*u,-r,15,-height,vine,6);
      pose(c,17*u,-height*.68,-.43+.19*sin(t*21));
      frond(c,30*u,15,4,vine,seed);c.restore();
      c.restore();
    }
    pose(c,0,-height);c.scale(.32+u,.32+u);
    hot(c,0,0,33,ember);
    panel(c,[-19,-16,-7,-8,0,-21,7,-8,19,-16,12,5,-12,5],brass,dusk,2);
    panel(c,[-13,-4,0,0,13,-4,12,6,-12,6],gold);
    pearl(c,0,-4,5,ember);c.restore();
    return;
  }
  // Grafted roots twist in opposite directions up the Sovereign's sides.
  for(const side of sides){
    pose(c,0,0);c.scale(side,1);
    for(let j=0;j<3;j++){
      const x=r*.65+(18+j*12)*u, y=(16-j*22)*u;
      thread(c,r*.5,8,x-12,37,x,y,dusk,10);
      thread(c,r*.5,8,x-12,37,x,y,j===1?vine:brass,6);
      thread(c,x-6,y+18,x+14,y+17,x+18,y+5,gold,3);
      pose(c,x,y,-.32*j);panel(c,[-10,0,0,-17,10,0,0,12],brass);
      hot(c,0,0,21,ember);glint(c,0,0,11,seed);c.restore();
    }
    c.restore();
  }
}

function broodCall(c:Brush,r:number,t:number,hatch:boolean) {
  const u=ramp(t,0,.36),s=Math.max(.85,Math.min(2.1,r/34));
  if(hatch){
    hot(c,0,0,46,venom);
    for(const side of sides){
      pose(c,side*32*u,19*t*t,side*u*.83);c.scale(side,1);
      panel(c,[0,-25,15,-18,23,-4,19,17,6,25,0,21,7,9,-3,5,6,-5,-3,-11],bone,dusk,3);
      thread(c,6,-19,31,3,5,20,'#738e3c',5);
      for(let j=0;j<3;j++){
        const h=ramp(t,j*.1,.9);
        oval(c,16+24*h,j*15-25-24*sin(h*pi),4,7,venom,.5+j);
      }
      c.restore();
    }
    return;
  }
  for(let i=0;i<5;i++){
    pose(c,0,0,i*tau/5);
    const x=r*.86+u*17;
    pose(c,x,0);c.scale(s,s);
    hot(c,0,0,24,venom);
    for(const side of sides){
      pose(c,0,0);c.scale(1,side);
      panel(c,[-6,1,2,15,13,18,23,1,12,8,3,5],'#6ba339',dusk,2.1);
      panel(c,[12,8,23,1,16,16],bone);
      c.restore();
    }
    pearl(c,7,0,5,venom);c.restore();
    for(let j=0;j<2;j++){
      const k=ramp(t,.09+j*.2,.78+j*.2);
      pose(c,x+31+115*k,0,0,sin(k*pi));
      thread(c,-17,-35,21,0,-17,35,dusk,11);
      thread(c,-17,-35,21,0,-17,35,venom,7);c.restore();
    }
    c.restore();
  }
}
function mirage(c:Brush,r:number,t:number,angle:number){
  // Two gauzy veils fall back away from the strike. Keep the actual
  // dancer legible throughout and leave the lane to the player clear.
  const u=sin(pi*ramp(t,0,.99));
  for(const side of sides){
    const a=angle+pi+side*(.69+.14*sin(9*t));
    const x=cos(a)*u*(r+29),y=sin(a)*u*(r+29);
    pose(c,x,y,side*.18,u*.86);
    hot(c,0,0,23,gold);
    const haze='#ffd884ae', edge='#fff6c8';
    oval(c,0,-9,5,6,haze);
    thread(c,-5,-9,0,-7,5,-10,dusk,2.7);
    glint(c,-2,-9,1.7);
    for(let j=0;j<3;j++){
      const sway=sin(13*t+j)*4;
      pose(c,0,-4,pi/2+(j-1)*.47);
      frond(c,20+2*sway,7,sway,haze,edge);c.restore();
      const l=j*8-6;
      thread(c,-x*.77,l-y*.72,-x*.5+sway,l-y*.15,6,l+sway,edge,1.25);
    }
    glint(c,side*9,14-29*t,4);c.restore();
  }
}
function muster(c:Brush,r:number,t:number,answer:boolean){
  const k=ramp(t,answer ? .08:0,.28);
  // Bellow out of the leader's mouth. Smaller answering pennants point
  // along the current sight lines, including while the party is moving.
  for(const side of sides){
    pose(c,0,0);c.scale(1,side);
    const x=r*.83,y=r*.74;
    pose(c,x,y,.16);c.scale(k+.01,answer ? .85:1);
    const tail=answer ? -Math.max(26,r*1.9) : -r*2.6,v=sin(19*t)*4;
    panel(c,[3,-3,tail,v,tail+9,v+5,tail-4,v+11,0,8],answer?'#e02c37':wine,dusk,2);
    thread(c,tail+5,v+9,-r,5,0,6,gold,1.7);
    panel(c,[-9,-4,5,2,-9,8,-5,2],bone);c.restore();
    c.restore();
  }
  if(!answer){
    for(let j=0;j<3;j++){
      const v=ramp(t,j*.16,.61+j*.16),d=9+33*v;
      pose(c,r*.61,0,0,sin(pi*v));
      arc(c,0,0,d,d*1.24,-.93,.93,dusk,6);
      arc(c,0,0,d,d*1.24,-.93,.93,gold,3);c.restore();
    }
  }
}

export function paintWarCall(c:Brush,f:EffectVoiceFlash,t:number,beat:CallBeat){
  const site=beat==='gourd'||beat==='splat',free=site||beat==='hatch';
  const alpha=ramp(t,0,site ? .07:.14)*(beat==='gourd'?1:1-ramp(t,.65,1));
  if(alpha<=0)return;
  const r=f.radius;
  pose(c,f.pos.x-(free?0:r),f.pos.y,0,alpha);
  c.lineJoin=c.lineCap='round';
  switch(beat){
    case 'gourd':case 'splat':
      c.scale(r/82,r/82);orchardSite(c,t,beat==='splat');break;
    case 'orchard':case 'roots':harvest(c,r,t,beat==='roots');break;
    case 'brood':case 'hatch':broodCall(c,r,t,beat==='hatch');break;
    case 'mirage':mirage(c,r,t,f.chartBearing??pi);break;
    case 'answer':case 'muster':
      c.rotate(f.chartBearing??0);muster(c,r,t,beat==='answer');break;
  }
  c.restore();
}
