import type { ContractArt, ContractMark } from '../../data/contractArt';
import type { EffectVoiceFlash } from './effectVoice';
import { type Brush, arc, bone, brass, cos, dusk, frond, glint, green, oval, panel, paw, pearl, pi, pose, ramp, sea, sides, silver, sin, tau, thread, wine } from './callingBrush';

const ink='#221d29', copper='#ab6237', gold='#ffcf64', cream='#fff1b8', moss='#87b355', fire='#ff6431';
function stroke(c:Brush,x:number,y:number,ex:number,ey:number,col:string,w=1.6) {
  thread(c,x,y,(x+ex)/2,(y+ey)/2,ex,ey,col,w);
}
function gem(c:Brush,x:number,y:number,s:number,col:string,a=0){
  pose(c,x,y,a);c.scale(s,s);
  panel(c,[0,-8,5,0,0,7,-5,0],col,ink,1.45);
  panel(c,[0,-7,0,3,-4,0],cream,cream,.5);
  thread(c,0,6,1,2,4,0,brass,1);
  c.restore();
}
function twig(c:Brush,x:number,y:number,side:number,u:number,col:string){
  pose(c,x,y,-side*.28);c.scale(side,1);
  thread(c,0,0,6,0,6,-15,col,2);
  for(let i=0;i<3;i++){
    pose(c,4+i,-3-i*4,-1+i*.18);
    frond(c,3+4*u,4,2,col,cream);c.restore();
  }
  c.restore();
}
function flame(c:Brush,x:number,y:number,h:number,t:number,col:string){
  if(h<.1)return;
  pose(c,x,y,-pi/2);
  frond(c,h,8,3*sin(22*t),col,gold);frond(c,h*.63,4,1,gold,cream);c.restore();
}
function skull(c:Brush,u:number,col:string){
  for(const s of sides){
    pose(c,0,0);c.scale(s,1);
    panel(c,[4,0,12,-3,15,-13,10,-9,4,-7],col);
    c.restore();
  }
  panel(c,[-10,-3,-8,-8,0,-11,8,-8,10,-3,8,4,5,5,4,10,-4,10,-5,5,-8,4],bone,ink,2);
  for(const s of sides) {
    oval(c,5*s,0,3.1,2.8,ink,-s*.38);
    if(u<.95)oval(c,5*s,0,2*(1-u),2*(1-u),fire);
    stroke(c,2*s,10,2*s,7,ink,1.2);
  }
  panel(c,[0,2,2,5,-2,5],dusk);
}
function keep(c:Brush,open:number,collapse:number){
  for(const s of sides){
    pose(c,s*(9+collapse*3),collapse*(s===1?7:4),s*collapse*.42);
    panel(c,[-4,10,-4,-10,-2,-10,-2,-7,1,-7,1,-10,4,-10,4,10],silver,ink,1.6);
    stroke(c,0,-2,0,2,ink,2);c.restore();
    pose(c,s*(2+4*open),collapse*10,s*collapse*.74);
    panel(c,[-3,-5,3,-5,3,10,-3,10],copper,ink,1.4);
    stroke(c,-2,3,2,3,brass,2);c.restore();
  }
  if(open>.65)glint(c,0,4,4,cream);
}
function key(c:Brush,x:number,y:number,a:number){
  pose(c,x,y,a);
  for(const w of [5,3]){
    const col=w===5?dusk:gold;
    arc(c,0,-5,4,4,0,tau,col,w);
    stroke(c,0,0,0,10,col,w);
    stroke(c,0,8,4,8,col,w);
  }
  c.restore();
}
function track(c:Brush,t:number,hunt:boolean){
  const u=ramp(t,.11,.45);
  paw(c,0,1,.25*(1-u),1,cream);
  for(const s of sides){
    if(hunt)twig(c,3*s,10,s,u,bone);
    else{
      const r=15-4*u;
      arc(c,0,0,r,r,s*pi/2-.95,s*pi/2+.95,wine,2.4);
      stroke(c,s*(r+3),0,s*(r-3),0,gold,2);
    }
  }
}
function horizon(c:Brush,k:number,col:string){
  panel(c,[-15,9,-7,-6,1,9],moss);
  panel(c,[-7,9,4,-10*k,16,9],col);
  panel(c,[4,-10*k,10,0,4,-3,1,0],bone);
}

// Silhouettes are painted into an unrolling field writ. Its lower corner
// stays free for the verdict, so the deed is readable through the stamp.
export function paintDeed(c:Brush,mark:ContractMark,t:number,col:string){
  const k=ramp(t,.1,.46),v=ramp(t,.3,.63),pulse=sin(t*16),fall=sin(pi*k);
  switch(mark){
    case 'clear':
      for(const s of sides)twig(c,s*4,10,s,k,green);
      for(let i=0;i<3;i++){
        const a=i*tau/3;
        paw(c,cos(a)*(1-k)*10,sin(a)*(1-k)*8,i*.2,1-i*.27,bone);
      }break;
    case 'waves':
      for(let j=0;j<3;j++){
        const d=ramp(t,.09+j*.08,.42+j*.08);
        pose(c,-14+12*d,j*6-6,0,1-.4*d);
        thread(c,-5,1,6,-6,6,0,col,2.8);c.restore();
      }
      panel(c,[1,-10,8,-13,15,-10,14,2,8,11,2,2],brass);
      panel(c,[3,-8,8,-10,13,-8,12,1,8,7,4,1],col);
      stroke(c,8,-7,8,3,cream,2);break;
    case 'boss':
      for(const s of sides){
        pose(c,s*3*v,4*v,s*v*.35);c.scale(s,1);
        panel(c,[0,8,11,8,13,-7,6,-2,2,-12,0,-7,3,-1,0,2],gold,ink,1.7);
        stroke(c,2,5,10,5,wine,2.5);c.restore();
      }
      gem(c,0,9*v-4,.67,col,.6*v);break;
    case 'spawners':
      for(const s of sides){
        pose(c,s*(4+6*v),2+5*v,v*s*.65);
        oval(c,0,-5,5,8,cream);
        panel(c,[-6,-4,-2,-1,1,-5,3,-2,6,-5,3,3,-3,3],col);
        c.restore();
      }
      for(let j=0;j<3;j++)thread(c,-14,j*3,0,12+j*2,14,j*3,j===1?copper:brass,2);
      break;
    case 'beacon':
      panel(c,[-10,10,-5,5,-2,-4,2,-4,5,5,10,10],silver);
      for(const s of sides)thread(c,0,-6,6*s,-6-6*fall,s*14,-5+5*pulse,col,2);
      gem(c,0,-4-k*3,1,col);glint(c,0,-8,3+2*fall);break;
    case 'procession':
      for(const s of sides)stroke(c,12*s,-8,12*s,7,brass,2);
      pose(c,-6+9*k,0);
      oval(c,0,-2,10,8,bone);panel(c,[-12,-2,11,-2,8,5,-9,5],copper);
      for(const s of sides){
        oval(c,s*7,6,4,4,dusk);arc(c,7*s,6,3,3,0,tau,col,1.7);
        stroke(c,7*s-3*cos(k*5),6-3*sin(k*5),7*s+3*cos(k*5),6+3*sin(k*5),bone,1);
      }
      c.restore();break;
    case 'bounty':
      for(const s of [-1,1,0]){
        pose(c,s*(11-k*4),-s, s*(.72-k*.43));
        panel(c,[-6,-9,6,-9,6,9,-6,9],s===0?bone:brass);if(!s)paw(c,0,1,0,1,copper);c.restore();
      }
      pearl(c,0,-12+6*v,3,gold);break;
    case 'offering':
      stroke(c,0,1,0,9,brass,4);stroke(c,-7,10,7,10,gold,2);
      panel(c,[-13,-3,13,-3,7,3,0,5,-7,3],brass);
      oval(c,0,-3,12,3,wine);arc(c,0,-3,12,3,0,tau,v>.6?gold:bone,1.6);
      gem(c,0,-13+k*10,.63,'#ff4936');
      glint(c,6,-4,5*v);break;
    case 'puzzle':
      for(let j=0;j<4;j++){
        pose(c,0,0,j*pi/2+(1-k)*pi/2);
        gem(c,0,-12+5*k,.87,j%2?col:sea,.66*(1-k));c.restore();
      }
      glint(c,0,0,5*v);break;
    case 'leyline':
      gem(c,0,-1,1.5,col);
      for(const s of sides)for(let j=0;j<3;j++){
        const x=s*(5+3*j+v*5),y=-4+4*j+12*v;
        arc(c,x,y,3,4,0,tau,j%2?brass:silver,2);
      }
      glint(c,0,-6,5*v);break;
    case 'rifts':
      for(const s of sides){
        const x=s*(10-9*k);
        thread(c,x,-11,-x*.3,1,x,11,col,3);
      }
      for(let j=0;j<4;j++){
        const u=ramp(t,.19+.06*j,.36+.06*j);
        stroke(c,-7,-9+j*5,-7+14*u,-7+j*5,cream,2);
      }break;
    case 'pyres':
      for(let j=0;j<3;j++){
        const x=j*10-10;
        panel(c,[x-5,2,x+5,2,x+2,8,x-2,8],brass);
        flame(c,x,3,(12+2*pulse)*ramp(t,.09+j*.11,.29+j*.11),t+j,fire);
      }break;
    case 'unearth':
      pose(c,0,8*(1-k));
      panel(c,[-12,-3,12,-3,12,8,-12,8],'#8d4734');
      panel(c,[-12,-3,-10,-8-5*v,10,-8-5*v,12,-3-4*v],brass);
      stroke(c,-11,-2,11,-2,gold,2);
      panel(c,[-2,-2,2,-2,2,3,-2,3],cream);
      for(let i=0;i<3;i++)oval(c,-6+5*i,-2-v*(2+i%2),2,1.7,gold);
      for(const s of sides){
        stroke(c,7*s,-3,7*s,8,gold,2);
        oval(c,s*(7+6*k),5+4*k,3,2,copper);
      }
      glint(c,1,-3,8*v);c.restore();break;
    case 'lair':
      arc(c,0,6,12,14,pi,tau,brass,5);
      for(let j=-1;j<=1;j++){
        const y=-8+v*(10+4*cos(j));
        panel(c,[j*7-3,y,j*7+3,y,j*7+1,y+7],bone);
      }break;
    case 'package':
      thread(c,-14,7,-10,-14,11*k,-6,col,4);
      thread(c,-11,9,-4,-6,9*k,-6,silver,2);glint(c,11*k,-6,8);break;
    case 'venture':
      horizon(c,k,green);
      stroke(c,-3,4,-3,-13,bone,2);
      panel(c,[-2,-13,12*k,-11+pulse,-2,-4],col);break;
    case 'amberbole':
      pose(c,0,-3,.34);
      panel(c,[-12,-6,9,-6,9,5,-12,5],copper);
      oval(c,9,0,5,6,brass);arc(c,9,0,3,4,0,tau,cream,1);
      stroke(c,-9,-3,2,-3,brass,2);c.restore();
      pearl(c,7,3+6*k,2+2*k,col);break;
    case 'gloomcap':
      for(const s of [-1,1,0]){
        const x=8*s,y=4-11*k+Math.abs(s)*6;
        thread(c,x,10,x+2,y+6,x,y,bone,3);
        oval(c,x,y,7,4,col);arc(c,x,y,7,4,pi,tau,dusk,1.4);
        for(const side of sides)oval(c,x+3*side,y-1,1,1,dusk);
        glint(c,x+2*sin(t*21+s),y-7*v,2*v);
      }break;
    case 'geode':
      for(const s of sides){
        pose(c,s*(4+k*7),3,s*k*.65);
        panel(c,[-6,-6,-2,-12,5,-6,6,4,0,9,-6,5],'#735c6f');c.restore();
      }
      for(let j=-1;j<=1;j++)gem(c,6*j,4-9*k+4*Math.abs(j),.96,col,j*.52);break;
    case 'sunstone':
      for(const s of sides){
        pose(c,0,0);c.scale(s,1);
        panel(c,[0,9,9,-4,15,1,12,10],copper);
        c.restore();
      }
      pose(c,0,2-k*6,k*1.6);
      for(let j=0;j<8;j++){c.rotate(pi/4);stroke(c,7,0,11,0,col,2);}
      pearl(c,0,0,6,col);c.restore();break;
    case 'frostvein':
      panel(c,[-13,1,-6,-9,7,-11,14,3,7,11,-10,9],'#527fa6');
      for(let j=0;j<6;j++){
        pose(c,0,0,j*pi/3+.22);
        stroke(c,0,0,12*k,0,cream,2);
        for(const s of sides)stroke(c,6*k,0,8*k,s*4*k,col,1.7);
        c.restore();
      }break;
    case 'marrowheap':
      for(let j=-1;j<=1;j++){
        pose(c,j*(10-k*5),0,j*(.7-k*.55));
        stroke(c,0,-9,0,9,bone,4);
        for(const s of sides)for(const x of sides)oval(c,x*2,s*9,2.1,2.3,bone);c.restore();
      }
      stroke(c,-10,2,10,-2,copper,3);stroke(c,-10,-2,10,2,gold,2);break;
    case 'cinderbloom':
      for(let j=0;j<5;j++){
        pose(c,0,7,pi*1.5+(j-2)*k*.55);
        frond(c,12+3*sin(t*16+j),7,3,col,fire);
        glint(c,15+5*v,3,2.4*(1-v),gold);c.restore();
      }
      oval(c,0,7,6,4,wine);glint(c,0,5,5,gold);break;
    case 'tideglass':
      gem(c,2,3,1.2,col,k*.8);
      pose(c,11-17*k,1);
      arc(c,0,0,7,7,.6,pi*2.2,sea,4);
      arc(c,0,-1,7,7,pi,pi*1.86,bone,2);
      thread(c,-14,7,0,12,9,3,col,2.5);c.restore();break;
    case 'cropstone':case 'gather':
      panel(c,[-11,7,-5,-2,7,0,11,7,3,11],copper);
      for(const s of sides){
        pose(c,0,7,s*(.46+.065*pulse));stroke(c,0,1,0,-20*k,cream,1.4);
        for(let i=0;i<6;i++){
          const a=i%2?1:-1,y=-(7+2*i)*k;
          oval(c,a*2.7,y,2.3,3.2,ink,a*.65);
          oval(c,a*2.7,y,1.65,2.6,i%2?col:gold,a*.65);
        }
        c.restore();
      }break;
    case 'aetherbloom':
      for(let j=0;j<6;j++){
        pose(c,0,0,j*tau/6+1.3*k);
        c.translate(6*k,0);frond(c,8,6,-2,col,sea);c.restore();
      }
      glint(c,0,0,7+2*pulse,gold);break;
    case 'omen':
      for(const s of sides)thread(c,-14,0,0,s*16*k,14,0,col,2.7);
      oval(c,0,0,5,5*k,gold);oval(c,0,0,1.6,k*4,ink);
      for(const s of sides)thread(c,-9,s*13*k,4,s*6*k,14,s*9*k,silver,1.3);break;
    case 'lift':
      panel(c,[-13,0,-4,3,4,-1,13,1,13,10,4,7,-4,11,-13,8],bone);
      stroke(c,0,-7,0,5,gold,2);pearl(c,0,-6,4,wine);
      for(const s of sides){
        pose(c,s*12*k,0,0,1-k);
        oval(c,0,0,10,9,col);c.restore();
      }break;
    case 'cull':track(c,t,false);break;
    case 'hunt':track(c,t,true);break;
    case 'lostHunt':
      for(let i=0;i<3;i++){
        const step=ramp(t,.11+.086*i,.22+.086*i);
        pose(c,-9+i*8,10-i*8-4*step,.58,step*(1-ramp(t,.32+i*.09,.53+i*.09)));
        c.scale(.76,.76);paw(c,0,0,0,1,bone);c.restore();
      }break;
    case 'survey':
      for(const s of sides){
        const x=s*(4+7*k);
        stroke(c,0,-9,x,8,brass,3);
        pearl(c,x,8,2.6,col);
      }
      arc(c,0,-9,9,9,.72,2.42,silver,1.5);
      pearl(c,0,-8,4,gold);break;
    case 'trail':
      thread(c,-12,8,-5,-13,7,-6,moss,2);
      for(let j=0;j<3;j++){
        pose(c,j*6-11,7-j*5+(j%2?4:0),.78,ramp(t,.09*j,.2+.09*j));
        oval(c,0,0,2.3,4,bone);oval(c,0,6,2,1.7,brass);c.restore();
      }
      stroke(c,7,-12,7,6,bone,1.8);
      panel(c,[7,-12,16,-8,7,-6],wine);break;
    case 'key':
      arc(c,4*v,-1-5*v,6,7,pi,tau,col,3);
      stroke(c,6+4*v,-2-5*v,6+4*v,0,col,2.8);
      panel(c,[-9,-2,8,-2,8,10,-9,10],brass);
      key(c,-6,4,pi*.5*k);break;
    case 'expedition':
      for(const s of sides){
        pose(c,s*8*k,0,s*(1-k)*.5);
        panel(c,[-7,-9,7,-12,7,8,-7,11],bone);c.restore();
      }
      pose(c,0,0,0,k);horizon(c,k,sea);c.restore();break;
    case 'passage':case 'lostGate':
      keep(c,mark==='lostGate'?v:0,0);
      if(mark==='passage')key(c,-2,6-5*k,.8*k);break;
    case 'summons':case 'lostSummons':
      for(const s of sides){
        const release=mark==='lostSummons'?v:0;
        const start=s*pi/2+t*3+release*4;
        arc(c,0,0,14+release-k*3,13+release-k*3,start,start+2.5*(1-release),col,2);
      }
      if(mark==='summons'){
        panel(c,[-7,-3,7,-3,6,9,-5,9],brass);
        for(let j=0;j<4;j++){
          oval(c,-7+4.4*j,-4,2.6,9-4*k,ink);
          oval(c,-7+4.4*j,-4,1.8,8-4*k,bone);
        }
        oval(c,4,1,6,2.5,gold,-.58);
      }else gem(c,0,0,1-.93*v,col,t*5);
      break;
    case 'fractures':case 'lostRift':
      for(const s of sides){
        const join=mark==='fractures'?k:1-ramp(t,.21,.57);
        pose(c,s*(10-7*join),0,s*(1-join)*.48);c.scale(s,1);
        panel(c,[0,-12,9,-6,7,9,-2,12,2,1,-2,-3],col);
        stroke(c,1,-7,5,-2,bone,2);c.restore();
      }
      if(mark==='fractures')glint(c,0,0,v*6);
      else for(const s of sides)glint(c,s*(1+7*v),s*9*v,4*sin(pi*v));
      break;
    case 'lostBoss':
      pose(c,0,2-9*v,0,1-v);skull(c,0,col);c.restore();
      for(let i=0;i<4;i++){
        const u=ramp(t,.25+i*.045,.6+i*.045);
        pose(c,(i%2?1:-1)*(4+i+4*u),6-16*u,3*u,sin(pi*u)*.75);
        oval(c,0,0,4+4*u,4+4*u,col);
        arc(c,0,0,3+4*u,3+4*u,0,3.8,bone,1.5);c.restore();
      }break;
    case 'worldboss':
      pose(c,0,-3+v*6,.27*(1-v));skull(c,v,col);c.restore();break;
    case 'harborhold':case 'fallen':
      keep(c,mark==='fallen'?0:k,mark==='fallen'?k:0);
      if(mark!=='fallen'){
        stroke(c,9,-8,9,-16,bone,1.5);
        panel(c,[9,-16,8-13*k,-14+pulse,9,-10],sea);
      }
      break;
    case 'sealed':case 'lost':
      panel(c,[-10,-9,10,-9,10,9,-10,9],bone);
      stroke(c,-8,-6,0,k*4,ink,2);
      stroke(c,8,-6,0,k*4,ink,2);
      break;
  }
}

// The clasp travels with the edge of the parchment as it unrolls.
function vellum(c:Brush,h:number){
  // Dark indigo leather, a leaf of vellum and two chased gold rollers.
  panel(c,[-19,-h,19,-h,18,h,10,h-1,5,h,-18,h],'#c88e54',ink,2.3);
  panel(c,[-17,-h,17,-h,16,h,-16,h],'#302838',cream,1.2);
  if(h>6){
    pose(c,0,0,0,ramp(h,6,15));
    for(const s of sides){
      pose(c,0,0);c.scale(s,1);
      for(const sign of sides){
        pose(c,0,0);c.scale(1,sign);
        panel(c,[17,h-1,10,h-2,14,h-5,17,h-10],brass,copper,.9);
        stroke(c,16,h-7,13,h-3,bone,1);c.restore();
      }
      c.restore();
    }
    c.restore();
  }
  for(const s of sides){
    pose(c,0,h*s);c.scale(1,s);
    panel(c,[-21,-2.6,21,-2.6,21,2.6,-21,2.6],copper,ink,1.4);
    stroke(c,-17,0,17,0,brass,3);stroke(c,-17,-.8,17,-.8,cream,1.4);
    for(const x of sides){
      stroke(c,15*x,-1.9,15*x,2,copper,1.4);
      pearl(c,x*20,0,2.7,brass);
    }
    c.restore();
  }
}
function stamp(c:Brush,failed:boolean,t:number){
  const press=ramp(t,.43,.57),snap=ramp(t,.56,.72);
  if(press<=0)return;
  pose(c,13,14-13*(1-press),-.24*(1-press),press);
  const size=1+.48*(1-press)+.1*sin(pi*snap);
  c.scale(size,size);
  for(const s of sides){
    pose(c,failed?s*snap*3:0,0,failed?s*.29*snap:0);c.scale(s,1);
    panel(c,[0,4,5,4,7,13,3,11,0,14],wine);
    panel(c,[-.2,-8,5,-7,9,-2,8,5,4,8,-.2,8],failed?'#c43940':'#3cad79',dusk,1);
    c.restore();
  }
  if(!failed){
    oval(c,0,0,7.8,7.8,'#198465');
    arc(c,0,0,7.5,7.5,0,tau,gold,1.5);
    stroke(c,-4,0,-1,3,cream,2.3);stroke(c,-1,3,4,-4,cream,2.3);
    glint(c,6,-6,6*sin(pi*snap));
  }else{
    stroke(c,-5,-5,5,5,cream,2.1);stroke(c,5,-5,-5,5,cream,2.1);
  }
  c.restore();
}
export function paintContract(c:Brush,f:EffectVoiceFlash,t:number,art:ContractArt){
  const start=ramp(t,0,.13),exit=ramp(t,.78,1);
  if(!start||exit>=1)return;
  const gone=art.outcome==='void',failed=art.outcome==='failed';
  const open=ramp(t,.02,.23),tear=gone?ramp(t,.41,.85):0;
  const h=2+(16+2*sin(pi*open))*open;
  const recoil=sin(pi*ramp(t,.54,.67));
  pose(c,f.pos.x,f.pos.y+10*(1-start)-10*exit+1.3*recoil,(start-1)*.22+.026*sin(t*8),start*(1-exit));
  c.lineCap=c.lineJoin='round';
  // A vanished target has no trip home. Tear the actual illustrated
  // posting along one shared irregular seam and let both halves fall.
  const sheet=()=>{
    vellum(c,h);
    pose(c,0,-1,0,ramp(t,.08,.26));
    c.beginPath();c.rect(-17,1-h,34,2*h-1);c.clip();
    const glow=c.createRadialGradient(0,0,0,0,0,17);
    glow.addColorStop(0,f.color+'54');glow.addColorStop(1,f.color+'00');
    c.fillStyle=glow;c.fillRect(-17,-17,34,34);
    paintDeed(c,art.mark,t,f.color);c.restore();
  };
  if(!gone||tear<=0)sheet();
  else {
    for(const s of sides){
      pose(c,13*s*tear,17*tear*tear,s*.57*tear,1-.7*tear);
      c.beginPath();c.moveTo(s*26,-24);c.lineTo(-2,-24);
      c.lineTo(3,-10);c.lineTo(-4,-4);c.lineTo(2,3);c.lineTo(-3,12);
      c.lineTo(1,24);c.lineTo(s*26,24);c.closePath();c.clip();
      sheet();c.restore();
      for(let j=0;j<4;j++){
        pose(c,s*tear*(j*6+7),-14+9*j+13*tear,tear*(j+1),sin(pi*tear));
        panel(c,[-2,0,2,-3,2,2],j%2?bone:f.color);c.restore();
      }
    }
  }
  if(!gone){
    stamp(c,failed,t);
    // Geographic bearing, only when the board is on the current map.
    if(f.chartBearing!==undefined){
      const u=ramp(t,.49,.68);
      pose(c,0,0,f.chartBearing-.026*sin(t*8),u);
      const x=30+4*u+1.7*sin(22*t);
      // A small brass compass point. At diagonal bearings clear the seal.
      if(cos(f.chartBearing)>.28&&sin(f.chartBearing)>.28)c.translate(5,0);
      for(const s of sides)stroke(c,x-6,s*4,x-11,s*7,brass,1.7);
      panel(c,[x-5,-6,x+7,0,x-5,6,x-2,0],failed?'#fe704a':gold,ink,1.7);
      stroke(c,x-2,0,x+3,0,cream,1.6);c.restore();
    }
  }
  c.restore();
}
