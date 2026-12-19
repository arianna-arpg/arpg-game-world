import type { MusterArt, ParleySign, RecruitKind } from '../../data/musterArt';
import type { EffectVoiceFlash } from './effectVoice';
import { type Brush, arc, bone, brass, cos, dusk, ember, frond, glint, oval, pale, panel, pearl, pi, pose, ramp, sides, silver, sin, tau, thread } from './callingBrush';

// A brief formation around the place of enlistment. The center stays clear
// for the new body. The closing pair of lights moves towards the keeper.
function gather(c:Brush,id:RecruitKind,t:number,ink:string) {
  const q=ramp(t,.02,.68),lift=sin(pi*q);
  switch(id){
    case 'cinderkin':
      for(let i=-2;i<=2;i++){
        const u=ramp(t,.04*Math.abs(i),.76+.06*Math.abs(i));
        pose(c,i*(7-4*u),9-10*u,-pi/2+.12*i+.21*sin(i+13*t),sin(pi*u));
        frond(c,10+(20-Math.abs(i)*4)*u,9,4,ember,'#952f23');
        frond(c,7+10*u,4,2,pale,ink);c.restore();
        glint(c,i*(8-4*u),-6-19*u+sin(i)*4,3.3*sin(pi*u),bone);
      }break;
    case 'palewisp':
      for(const s of sides){
        const x=s*(21-18*q),y=7-24*q;
        thread(c,s*18,8,s*(29-5*q),-12,x,y,'#396694',4);
        thread(c,s*18,8,s*(29-5*q),-12,x,y,ink,2);
        pearl(c,x,y,3.8,ink);glint(c,x,y,6*lift);
      }
      glint(c,0,-17,11*ramp(t,.32,.63));break;
    case 'gnatling':
      for(let i=0;i<5;i++){
        const a=i*tau/5+q*3,d=24-12*q;
        arc(c,0,-7*q,d,d*.75,a-.64,a-.09,'#95b444',1.4);
        pose(c,d*cos(a),d*.75*sin(a)-7*q,a+pi/2);
        for(const s of sides)oval(c,-1,s*(2.7+1.2*sin(34*t+i)),5.2,2.15,pale,s*.55);
        oval(c,0,0,3,1.8,dusk);oval(c,1,0,1.6,1.3,ink);c.restore();
      }break;
    case 'marrowgrub':
      for(const s of sides){
        for(let i=0;i<5;i++){
          const u=ramp(t,.045*i,.52+.05*i),a=u*2.28;
          const x=s*(7+13*sin(a)),y=11-28*u+2*cos(18*t-i);
          oval(c,x,y,5-i*.45,4-i*.4,dusk,s*a);
          oval(c,x,y,4-i*.45,3-i*.4,i%2?ink:bone,s*a);
          if(!i){
            thread(c,x,y,x-s*2,y-6,x-s*7,y-7,pale,2.2);
            oval(c,x-s*1.5,y-1,1.25,1.25,dusk);
          }
        }
      }break;
    case 'vermin_tide':
      for(const s of sides){
        const x=s*(23-18*q),y=6-17*q+3*sin(t*22+s);
        thread(c,26*s,11,5*s,14,x,y,'#faa299',2.1);
        pose(c,x,y,-pi/2-s*.68);
        panel(c,[-8,-3,0,-5,10,0,0,5,-8,3],'#9e7661',dusk);
        for(const side of sides)oval(c,0,side*4,2.6,2.6,ink);
        oval(c,5,0,1.6,1.6,bone);c.restore();
      }break;
    case 'husk_swarmer':
      for(const s of sides){
        pose(c,s*(5+11*lift),3-9*q,-s*lift*.77);c.scale(s,1);
        panel(c,[1,-15,9,-10,12,0,9,8,1,14],brass,dusk,1.6);
        for(let i=-1;i<=1;i++)thread(c,2,i*6,6,i*6-2,10,i*6,ink,2);
        thread(c,2,-13,2,0,2,11,pale,1);c.restore();
      }
      glint(c,0,-17*lift,8*lift,bone);break;
    case 'abyssal_broodling':
      for(const s of sides){
        pose(c,0,0);c.scale(s,1);
        for(let i=0;i<3;i++){
          const y=i*7-6,d=25-13*q+4*sin(14*t+i),k=y-10*q;
          thread(c,2,8,d,6,d,k,'#263750',5);
          thread(c,2,8,d,6,d,k,ink,2);
          arc(c,d-3,k,3,3,-pi,0,ink,1.7);pearl(c,d-6,k,1.7,ink);
        }c.restore();
      }break;
    case 'phantasm':
      for(const s of sides){
        pose(c,s*(17-12*q),13-26*q,s*.26);c.scale(s,1);
        panel(c,[-4,-10,5,-14,11,-7,8,0,13,12,4,8,1,16,-4,6],'#435c84',ink);
        thread(c,-2,-5,1,-7,6,-5,pale,2);
        for(let i=0;i<3;i++)thread(c,3*i,4,6*i,15,3*i+sin(t*18)*5,23,ink,1);
        c.restore();
      }break;
    case 'companion':
      for(const s of sides)arc(c,9*s*(1-q),-4,7,10,0,tau,ink,2);break;
  }
}

function closed(c:Brush,id:ParleySign,t:number,ink:string) {
  const q=ramp(t,.03,.45);
  if(id==='duty'){
    // The unfinished objective is a rolled order still held under seal.
    const h=4+13*q;
    panel(c,[-13,-h,13,-h,13,h,-13,h],'#ccb680',dusk,2);
    for(const s of sides)thread(c,-16,s*h,0,s*h,16,s*h,bone,4);
    for(let i=0;i<3;i++)thread(c,-9,-h+5+i*4,-3,-h+5+i*4,7-i*3,-h+5+i*4,'#694a39',1.5);
    pose(c,7,5,-.4+q*.4,q);
    panel(c,[-5,0,-6,14,0,10,6,14,5,0],'#923032');
    pearl(c,0,0,8,'#ae3727');glint(c,0,0,5,ink);c.restore();
  }else if(id==='company'){
    // Two blades meet at the instant of refusal.
    for(const s of sides){
      pose(c,0,0,s*(1.33-.55*q));
      panel(c,[-3,10,-3,-16,0,-23,3,-16,3,10],silver,dusk,2);
      thread(c,0,-18,0,-4,0,8,pale,1.3);
      thread(c,0,10,0,16,0,21,brass,4);
      thread(c,-7,10,0,10,7,10,ink,4);c.restore();
    }
    const v=ramp(t,.34,.63);
    glint(c,0,0,11*sin(pi*v),pale);
    for(const s of sides)glint(c,s*19*v,-4*v,5*sin(pi*v),ink);
  }else{
    const u=ramp(t,.16,.86);
    pose(c,0,0,pi*(1-q));
    for(const s of sides){
      pose(c,0,0);c.scale(1,s);
      panel(c,[-11,16,-10,11,-1,0,1,0,10,11,11,16],'#452e33',silver);
      const d=s<0?1-u:u;
      panel(c,[-9,14,0,14-12*d,9,14],ink,ink,.6);
      thread(c,-14,17,0,17,14,17,brass,4);c.restore();
    }
    if(u>0&&u<1)thread(c,0,-1,0,4,0,13-10*u,bone,1.5);
    c.restore();
  }
}

function occupy(c:Brush,t:number,ink:string) {
  const q=ramp(t,0,.49),fly=ramp(t,.19,.64);
  thread(c,0,6,0,-15*q,0,-31*q,brass,3);
  pearl(c,0,-31*q,2.6,bone);
  pose(c,1,-29*q);c.scale(fly,1);
  panel(c,[0,0,10,-2,26,2+sin(18*t)*2,19,8,26,14,11,11,0,15],'#962f44',bone);
  glint(c,9,6,5,bone);c.restore();
  for(const s of sides){
    pose(c,s*25*(1-q),8*(1-q));c.scale(s,1);
    panel(c,[0,0,0,-9,5,-9,5,-4,11,-4,11,-11,18,-11,18,0,13,3,12,14,0,11],'#605979',ink,1.5);
    thread(c,0,2,8,1,15,1,silver,1.5);
    thread(c,6,4,6,6,6,9,dusk,3);c.restore();
  }
  glint(c,0,0,9*sin(pi*ramp(t,.37,.68)));
}

export function paintMuster(c:Brush,f:EffectVoiceFlash,t:number,art:MusterArt){
  const enter=ramp(t,0,.16),leave=ramp(t,.69,1);
  if(!enter||leave===1)return;
  const recruit=art.stage==='recruit';
  const tiny=art.stage==='recruit'&&['gnatling','marrowgrub','vermin_tide'].includes(art.device);
  const scale=tiny?1.07:Math.min(recruit?1.13:1.28,f.radius/(recruit?19:28));
  const size=scale*(.68+.32*enter-.24*leave);
  pose(c,f.pos.x,f.pos.y+(1-enter)*5-6*leave,0,enter*(1-leave));
  c.scale(size,size);c.lineJoin=c.lineCap='round';
  if(art.stage==='recruit'){
    gather(c,art.device,t,f.color);
    const k=ramp(t,.41,.95);
    pose(c,0,0,f.facing??0,sin(pi*k));
    for(const s of sides)glint(c,4+18*k,s*11*(1-k),4,pale);
    c.restore();
  }else if(art.stage==='captain')closed(c,art.device,t,f.color);
  else occupy(c,t,f.color);
  c.restore();
}
