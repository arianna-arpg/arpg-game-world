import { drawMemoryWisp } from './memoryWisp';
import { drawGroundSymbol } from '../groundItems';
import type { PackAction, ExitBarrier, FieldBarrier, PackBarrier } from '../../data/fieldBarriers';
import type { EffectVoiceFlash } from './effectVoice';
import { type Brush, arc, bone, brass, cos, dusk, frond, glint, oval, pale, panel, pearl, pi, pose, ramp, sides, silver, sin, tau, thread } from './callingBrush';

const iron='#586070', leather='#9d5036', stop='#ff5442';
function jewel(c:Brush,x:number,y:number,col:string,r=1) {
  pose(c,x,y); c.scale(r,r);
  panel(c,[-8,-2,-4,-6,4,-6,8,-2,0,7],col);
  panel(c,[-8,-2,-3,-2,0,7],'#454167',dusk,.6);
  panel(c,[-3,-2,3,-2,0,7],pale,col,.6);
  thread(c,-6,-2,0,-1,7,-2,pale,1);
  c.restore();
}

// Each device comes to rest at t=.75, the contact hold. Only the two
// interlocking jaws are shared, so the cause remains readable at rest.
function obstacle(c:Brush,id:ExitBarrier,t:number,ink:string) {
  const q=ramp(t,.06,.52), swing=sin(pi*q), settle=sin(q*tau)*(1-q);
  switch(id) {
    case 'boss':
      for(const s of sides) {
        pose(c,6*s,-3,s*.33*swing); c.scale(s,1);
        panel(c,[0,5,7,2,11,-5,10,-13,7,-7,4,-4,-2,-3],brass);
        thread(c,1,-2,7,-1,10,-11,bone,1.7); c.restore();
      }
      oval(c,0,6+swing*4,7,5,dusk);
      for(let i=-2;i<=2;i++)oval(c,i*3,7+swing*4,1.1,2.5,bone);
      panel(c,[-10,-4,-6,-10,5,-10,10,-5,9,2,4,6,-4,6,-10,2],bone);
      for (const s of sides) {
        oval(c,5*s,-1,4,3,dusk,-s*.5);
        oval(c,5*s,-1,2.8*q,1.75*q,stop,-s*.5);
      }
      panel(c,[0,1,2,5,-2,5],dusk); break;
    case 'procession':
      pose(c,-17*(1-q),-2*swing,-.1*swing);
      panel(c,[-13,-4,-8,-11,6,-11,12,-5,10,1,-12,1],bone);
      for(let i=-1;i<=1;i++)thread(c,i*6-1,-11,i*6+2,-9,i*6,-3,leather,1.8);
      panel(c,[-15,-4,14,-4,11,5,-12,5],leather);
      thread(c,-14,-2,0,-1,13,-2,brass,1.5);
      for (const s of sides) {
        pose(c,s*9,6,q*3); pearl(c,0,0,5,iron);
        for(let i=0;i<3;i++){c.rotate(pi/3);thread(c,-4,0,0,0,4,0,bone,1);}
        pearl(c,0,0,1.5,ink);c.restore();
      }
      c.restore(); break;
    case 'besieged':
      thread(c,-5,3,-5,-9,-5,-17*q,dusk,3);
      panel(c,[-5,-16*q,8,-17*q-3*settle,14,-13*q,9,-9*q,-5,-8*q],stop);
      for(let i=-2;i<=2;i++){
        const y=10-17*ramp(t,.05*Math.abs(i),.38+.05*Math.abs(i));
        pose(c,i*6,y+Math.abs(i)*1.3);
        panel(c,[-3,12,-3,1,0,-4,3,1,3,12],leather);
        thread(c,-1,1,-1,4,-1,10,brass,1);c.restore();
      }
      panel(c,[-16,1,16,1,16,5,-16,5],iron); break;
    case 'fallen':
      for(const s of sides) {
        pose(c,s*(5+5*q),5,s*.42*q);c.scale(s,1);
        panel(c,[-6,3,-6,-6,-2,-9,-5,-15,-1,-15,-1,-12,3,-12,3,-16,6,-16,6,3],iron);
        thread(c,-5,-7,1,-7,6,-7,silver,1);c.restore();
      }
      for(let i=-1;i<=1;i++){
        pose(c,i*3,8,-pi/2+i*.4);
        frond(c,5+q*10+swing*4*cos(i+q*10),6,3,stop,ink);c.restore();
        glint(c,i*6*q,-18*q,3*swing,pale);
      } break;
    case 'bounty':
      pose(c,0,0,-.16);c.scale(1,.22+.78*q);
      panel(c,[-10,-11,10,-11,10,11,-10,11],bone);
      for(const s of sides)oval(c,0,11*s,13,2.4,brass);
      for(let i=-1;i<=1;i++)thread(c,-7,i*4,i*2,i*4,5,i*4,leather,1.5);
      pose(c,6,6,.18,q); c.scale(.6+.7*q,.6+.7*q);
      panel(c,[-4,0,4,0,6,11,1,8,-3,11],stop);pearl(c,0,0,5,'#d72e25');glint(c,0,0,3,ink);
      c.restore();c.restore();break;
    case 'weighbeam':
      panel(c,[-6,10,0,-13,6,10],brass);
      pose(c,0,-6,.55*settle-.14);
      thread(c,-15,0,0,0,15,0,dusk,5);thread(c,-15,0,0,0,15,0,brass,2);
      for (const s of sides) {
        pose(c,12*s,0,.14-.75*settle);
        for (const d of sides) thread(c,0,0,3*d,6,d*6,12,bone,1.3);
        oval(c,0,12,7,3,dusk);oval(c,0,12,6,2,brass);
        if(s===1)for(let j=0;j<3;j++)oval(c,0,11-j*2*q,3.6,1,'#ffe890');
        c.restore();
      }
      pearl(c,0,0,3,bone);c.restore();break;
    case 'thurible':
      pose(c,0,-13,.92*settle);
      for (const s of sides)thread(c,0,0,5*s,10,10*s,16,brass,1.8);
      panel(c,[-11,16,0,11,11,16,6,23,0,25,-7,22],brass);
      thread(c,-9,17,0,20,9,17,dusk,4);thread(c,-8,17,0,19,8,17,ink,2.2);
      for(let i=0;i<4;i++){
        const a=q*6+i*1.75;
        thread(c,0,12,10*cos(a),5,5*sin(a),-1-i,ink,2.3-i*.4);
      }
      c.restore();break;
    case 'assay': case 'gemClaw': case 'crown':
      for (const s of sides) {
        pose(c,0,8,s*.5*(1-q));c.scale(s,1);
        if(id==='crown') {
          panel(c,[-1,2,11,1,15,-16,8,-9,1,-18,-1,-12],brass);
          pearl(c,14,-16,2,bone);
        } else {
          panel(c,[-1,2,10,2,14,-9,8,-3,-1,-3],id==='assay'?iron:silver);
          if(id==='assay')thread(c,1,-2,6,-2,10,-6,brass,2);
        }
        c.restore();
      }
      jewel(c,0,-2-(1-q)*15,ink,id==='crown'?.88:1.22);
      glint(c,4,-8,6*swing);break;
    case 'broken':
      for(const s of sides) {
        pose(c,s*4*q,q*3*s,s*.38*q);
        panel(c,[0,-2,11*s,-2,11*s,2,1*s,2,-1*s,0],brass);
        if(s<0)arc(c,-11,0,5,5,0,tau,brass,3);
        else for(let j=0;j<2;j++)panel(c,[6+j*5,1,9+j*5,1,9+j*5,7,6+j*5,7],brass);
        c.restore();
      }
      glint(c,0,0,9*swing,stop);break;
    case 'coils':
      for(let i=0;i<3;i++)arc(c,0,5-i*5,12-i,4,0,tau*q,ink,3);
      oval(c,9*q,-9,5,4,ink);pearl(c,11*q,-10,1,stop);break;
    case 'rift':
      for(const s of sides)thread(c,s*5*q,-12,-s*13,2,s*7*q,12,ink,3);
      glint(c,0,0,8*q);break;
    case 'seal':
      arc(c,0,-2,7,10,pi,2*pi,brass,4);
      panel(c,[-10,-3,10,-3,10,10,-10,10],iron);pearl(c,0,3,3,ink);break;
  }
}

function road(c:Brush,id:ExitBarrier,t:number,ink:string) {
  const catchT=ramp(t,0,.26), recoil=sin(pi*ramp(t,.26,.38));
  for(const s of sides) {
    pose(c,s*(11*(1-catchT)+recoil*1.7),0);c.scale(s,1);
    for(let i=0;i<4;i++) {
      const x=9+6*i,y=i*i*.95;
      arc(c,x,y,5,i%2?2:3.4,0,tau,dusk,4);
      arc(c,x,y,5,i%2?2:3.4,0,tau,i%2?iron:silver,1.65);
    }
    panel(c,[0,-4,10,-5,8,4,0,5],leather);
    thread(c,1,-3,4,-3,9,-4,stop,2);pearl(c,4,0,1.5,brass);
    c.restore();
  }
  if (catchT>.8) {
    pose(c,0,0,0,ramp(catchT,.8,1));
    panel(c,[-6,0,0,-6,6,0,0,6],stop);
    thread(c,-3,0,0,0,3,0,pale,1.6); c.restore();
  }
  glint(c,0,0,8*recoil,stop);
  const u=ramp(t,.07,.32);
  pose(c,0,-7-u*12,0,u);c.scale(.5+u*.5,.5+u*.5);
  obstacle(c,id,t,ink);c.restore();
}

function cargo(c:Brush,id:PackBarrier,col:string,t:number) {
  switch(id) {
    case 'skill': case 'support': case 'rough': case 'preformed':
      drawMemoryWisp(c,id,0,0,11,col,t);break;
    default: drawGroundSymbol(c,id,11,col,dusk,2.1);break;
  }
}

function pack(c:Brush,id:PackBarrier,action:PackAction,t:number,col:string) {
  const spill=action==='spill', refuse=action==='refuse';
  const closed=ramp(t,spill?.24:.15,.36), hit=sin(pi*ramp(t,.35,.5));
  const launch=ramp(t,.12,.38), fall=ramp(t,.36,.78), settle=sin(pi*ramp(t,.77,.91));
  // Raised shoulder, gussets, packed scrolls and a strap under tension.
  pose(c,0,-6*hit,0);
  arc(c,0,-10,7,7,pi,tau,dusk,6);arc(c,0,-10,7,7,pi,tau,brass,2.2);
  for(const s of sides){
    oval(c,s*13,3,6,9,dusk);oval(c,s*13,3,4.5,7.5,leather);
    pose(c,s*9,-9,s*.39);panel(c,[-3,-8,3,-8,3,2,-3,2],bone);
    oval(c,0,-8,3,1.4,brass);c.restore();
  }
  panel(c,[-14,-9,-9,-12,9,-12,14,-8,14,11,9,14,-10,14,-14,10],leather);
  panel(c,[-13,-6,13,-6,12,9,8,12,-8,12,-12,9],'#693529');
  for(const s of sides)thread(c,s*10,-8,s*9,1,s*9,12,brass,2);
  pose(c,0,-10+closed*10);
  panel(c,[-14,-10,14,-10,13,-1,0,4,-13,0],'#bc6c39');
  thread(c,-11,-1,0,6,11,-1,bone,1.4);
  panel(c,[-4,-10,4,-10,4,6,0,9,-4,6],leather);
  c.restore();
  panel(c,[-8,0,8,0,8,8,-8,8],dusk,brass,2);
  thread(c,-6,4,0,4,6,4,stop,closed*3+.1);
  glint(c,0,4,hit*8,pale);c.restore();
  // Spilled loot falls out to the ground. An existing pickup rebounds.
  // A denied mint stays beside the buckle, with no phantom floor loot.
  const x=refuse?28+hit*4:spill?24*sin(pi*fall):18*sin(pi*launch)-14*sin(pi*fall);
  const y=refuse?2:spill?-15-10*launch+76*fall:51-33*launch+33*fall;
  if (action==='manual') {
    // The fingertips follow the deliberate lift and open on impact.
    pose(c,x,y+7,0,sin(pi*ramp(t,.06,.55)));
    for (const s of sides) {
      const d=s*(12+hit*7);
      thread(c,0,6,d,9,d,-8,dusk,6);
      thread(c,0,6,d,9,d,-8,bone,3.5);
    }
    c.restore();
  }
  const lift=spill?launch:ramp(t,.08,.23),merge=refuse?0:ramp(fall,.72,1);
  pose(c,x,y,refuse?-.3*hit:sin(fall*tau)*.45,(refuse?1:lift)*(1-merge));
  c.scale(1-.58*merge,1-.58*merge);
  cargo(c,id,col,t); c.restore();
  if (refuse) {
    for(const s of sides)thread(c,28-s*7*closed,-7*closed,28,0,28+s*7*closed,7*closed,stop,2.6);
  } else {
    for(const s of sides)glint(c,s*(6+settle*9),50-settle*6,settle*3,col);
  }
}

export function paintFieldBarrier(c:Brush,f:EffectVoiceFlash,t:number,art:FieldBarrier) {
  const enter=ramp(t,0,.15),leave=ramp(t,.75,1);
  if(!enter||leave===1)return;
  const gate=art.action==='road';
  const size=(gate?Math.max(.92,Math.min(1.45,f.radius/29)):1.04)*(.82+.18*enter-.09*leave);
  pose(c,f.pos.x,f.pos.y-(gate?f.radius*.9:53)+7*(1-enter)-5*leave,0,enter*(1-leave));
  c.scale(size,size);c.lineJoin=c.lineCap='round';
  if(art.action==='road')road(c,art.device,t,f.color);
  else pack(c,art.device,art.action,t,f.color);
  c.restore();
}
