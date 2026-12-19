import type { WakewayArt, PortMark, Shore } from '../../data/wakeways';
import type { EffectVoiceFlash } from './effectVoice';
import { type Brush, arc, bone, brass, cos, dusk, ember, frond, glint, oval, pale, panel, pearl, pi, pose, ramp, sides, silver, sin, tau, thread } from './callingBrush';

type Quay=Extract<WakewayArt,{kind:'closedQuay'}>;
const tar='#493539',rope='#cb8c57',soul='#84e1e2',red='#e84735',iron='#55627a';

function glow(c:Brush,x:number,y:number,r:number,col:string){
  if(r<1)return;
  const g=c.createRadialGradient(x,y,0,x,y,r);
  g.addColorStop(0,col+'a0');g.addColorStop(1,col+'00');
  c.fillStyle=g;c.fillRect(x-r,y-r,2*r,2*r);
}

function pennant(c:Brush,x:number,y:number,u:number,t:number,ink:string) {
  pose(c,x,y);
  thread(c,0,-18*u,0,0,0,10,dusk,4);thread(c,0,-18*u,0,0,0,10,brass,1.8);
  const wave=2*sin(t*21+x);
  panel(c,[0,-17*u,9*u,-19*u,22*u,-16*u+wave,15*u,-11*u+wave,21*u,-7*u+wave,9*u,-9*u,0,-6*u],ink);
  pearl(c,0,-18*u,1.7,bone);c.restore();
}

function harbor(c:Brush,mark:PortMark,t:number){
  const u=ramp(t,.03,.53),bob=1.4*sin(t*13);
  for(const s of sides){
    pose(c,0,0,0,.87); c.scale(s,1);
    for(let i=0;i<3;i++){
      const a=ramp(t,i*.12,.75+i*.12),x=a*28;
      pose(c,x,9+i*3,0,sin(pi*a));
      thread(c,-9,0,1,2,10,-2,i===1?soul:pale,1.8);
      c.restore();
    }
    c.restore();
  }
  pose(c,0,bob+8*(1-u));
  switch(mark){
    case 'haven':
      for(const s of sides){
        oval(c,s*12,5,11,5,iron);
        const a=.32*u+.2*sin(t*7);
        pose(c,s*6,-11,0,u); c.scale(s,1);
        panel(c,[0,-4,29,-7-26*a,25,-1,0,1],'#ffe09954','#ffdd9940',.8);c.restore();
      }
      panel(c,[-9,7,-5,-18,5,-18,9,7],bone);
      panel(c,[-7,-8,7,-12,8,-6,-8,-2],red);
      panel(c,[-9,-17,-5,-23,5,-23,9,-17],tar);
      oval(c,0,-16,4.5,4,brass);glow(c,0,-16,23*u,'#ffdc75');glint(c,0,-16,7*u);break;
    case 'dock': case 'cove': {
      const single=mark==='cove';
      thread(c,0,2,0,-10,0,-24*u,tar,3.5);
      panel(c,[-21,-2,20,-2,12,6,-13,6],tar,brass,1.6);
      pose(c,0,-3);c.scale(1,.15+.85*u);
      panel(c,[1,-21,12,-13,17,-2,1,-1],single?'#79d4d6':pale);
      thread(c,2,-18,6,-9,6,-3,single?pale:brass,1.5);
      if(!single)panel(c,[-3,-16,-15,-4,-3,-1],silver);
      else {
        pose(c,-9,-4,-.6);thread(c,0,-7,0,0,0,12,brass,2);oval(c,0,10,2.5,5,bone);c.restore();
        pearl(c,-16,-5,3,brass);
      }
      c.restore();glint(c,0,-22*u,5*sin(pi*u));break;
    }
    case 'ferry':
      for(let i=0;i<4;i++){
        const k=ramp(t,i*.07,.63+i*.09);
        const x=-24+i*13+4*sin(t*9+i),y=-29+25*k;
        pose(c,x,y,0,sin(pi*k));
        thread(c,0,0,8,-4,-1,-15,soul,3);glow(c,0,0,13,soul);pearl(c,0,0,3,pale);c.restore();
      }
      panel(c,[-26,-9,-16,-3,15,-3,26,-10,19,3,8,7,-13,6,-21,2],iron,soul,1.7);
      panel(c,[-10,-4,-7,-19,-3,-24,2,-20,6,-4],dusk,silver);
      oval(c,-2,-17,3,3,soul);
      thread(c,15,-23,-2,-7,-17,12,bone,2);
      glow(c,17,-12,15,soul);pearl(c,17,-12,4,soul);break;
  }
  c.restore();
}

// A miniature of the *closed* service. Siege closes intact shutters and
// stretches the hold's rig. Ruin splits the roof and drops the fastenings.
function shutters(c:Brush,t:number,art:Quay){
  const ruined=art.state==='fallen',u=ramp(t,.12,.5),v=ramp(t,.26,.6);
  if(!ruined)pennant(c,-7,-15,u,t,red);
  for(const s of sides){
    pose(c,0,2);c.scale(s,1);
    pose(c,ruined?5*u:0,ruined?4*u:0,ruined?.36*u:0);
    panel(c,[1,-12,15,-12,15,10,1,10],ruined?'#503335':tar);
    for(let i=0;i<3;i++){
      const x=1+i*4;
      panel(c,[x,-10,x+4,-10,x+4,7*u,x,7*u],ruined?iron:rope,dusk,.8);
    }
    panel(c,[-1,-19,20,-10,18,-6,0,-13],ruined?tar:'#9e4735',dusk,2);
    thread(c,1,-18,9,-14,19,-10,ruined?iron:bone,1.5);
    c.restore();
    pose(c,19,2,ruined?-.5*u:0);
    panel(c,[-3,-10,3,-10,3,10,-3,10],tar);
    oval(c,0,-10,4,2,brass);c.restore();
    pose(c,19,3,ruined?-.75*v:0);c.scale(-v,1);
    if(art.rig==='hawser'){
      thread(c,0,0,10,4,20,0,dusk,6);thread(c,0,0,10,4,20,0,brass,4);
      for(let j=0;j<5;j++)thread(c,j*4,-1,1+j*4,1,3+j*4,4,bone,1.4);
    }else if(art.rig==='chain'){
      for(let j=0;j<4;j++){
        arc(c,j*6,0,5,2+j%2,0,tau,dusk,4);
        arc(c,j*6,0,5,2+j%2,0,tau,silver,1.7);
      }
    }else{
      panel(c,[-3,-4,19,-4,19,4,-3,4],red);
      for(let j=0;j<3;j++)panel(c,[j*7,-3,3+j*7,-3,j*7,3,-3+j*7,3],bone,bone,.5);
    }
    c.restore();c.restore();
  }
  if(ruined){
    for(let i=-2;i<=2;i++){
      pose(c,i*3,7,-pi/2+i*.17,u);
      const h=13+6*cos(t*20+i*3)-2*Math.abs(i);
      frond(c,h+5,9,3,red,ember);frond(c,h,4,2,ember,bone);c.restore();
      const a=(t*2+.23*(i+2))%1;
      glint(c,i*4+3*sin(i+7*t),-22*a,3*sin(a*pi),ember);
    }
  }else{
    pose(c,0,4,0,v);pearl(c,0,0,6,red);
    thread(c,-4,0,0,0,4,0,pale,2);glint(c,0,0,6*sin(pi*v));c.restore();
  }
}

// The destination rises out of the dock light, never over the passenger.
function coast(c:Brush,biome:Shore,t:number,col:string) {
  const u=ramp(t,.26,.53),lift=sin(pi*u);
  pose(c,0,-6-6*u,0,u);c.scale(.78+.48*u,.3+.96*u);
  glow(c,0,0,30,col);
  glow(c,0,2,20,soul);
  switch(biome){
    case 'rift':
      for(const s of sides){
        pose(c,7*s*u,0);c.scale(s,1);
        panel(c,[-3,16,1,6,-4,2,2,-6,0,-19,9,-10,13,8,10,15],iron);
        thread(c,-3,15,2,0,-1,-15,col,2.6);c.restore();
      }
      glint(c,0,-3,7+3*lift);break;
    case 'steppes':
      for(let i=-2;i<=2;i++){
        pose(c,i*6,10,-.85+.18*sin(i+t*14));
        frond(c,16+6*cos(i),6,-4,col,bone);c.restore();
      }
      for(let i=0;i<3;i++)thread(c,-23,7*i-5,2,7*i-1,20-5*i,7*i-12,pale,1.5);
      break;
    case 'warfront':
      for(const s of sides){
        pose(c,s*10,2,.4*s);pennant(c,0,0,u,t,s===1?red:brass);c.restore();
      }
      panel(c,[-12,-2,0,-7,12,-2,9,10,0,16,-10,10],iron,brass,2);
      glint(c,0,4,8,bone);break;
    case 'volcanic':
      panel(c,[-21,11,-11,0,-6,-10,6,-10,12,0,21,11],tar);
      for(const s of sides)thread(c,0,-10,4*s,0,12*s,9,col,3);
      oval(c,0,-9,7,3,ember);
      for(let j=-2;j<=2;j++){
        const a=(t*2+.21*(2+j))%1;
        glint(c,j*9*a,-10-17*sin(pi*a),4*sin(pi*a),bone);
      }break;
    case 'flesh':
      for(const s of sides){
        pose(c,s*5,0,s*(.28+.1*sin(22*t)));
        oval(c,0,0,10,15,tar);oval(c,0,0,8,13,'#ad3046');
        for(let j=0;j<3;j++)thread(c,-5*s,6*j-6,3*s,6*j-9,7*s,6*j-5,col,2);
        c.restore();
      }
      pearl(c,0,1,4+sin(23*t),red);break;
    case 'caul':
      oval(c,0,-3,12,15,dusk);oval(c,0,-3,10,13,'#728b41');
      for(let j=0;j<3;j++)pearl(c,5*cos(j*2+t*3),-4+6*sin(j*2+t*3),4,col);
      for(const s of sides)thread(c,-10*s,-12,13*s,-4,8*s,15,pale,1.5);
      break;
    case 'durance':
      for(const s of sides){
        for(let j=0;j<4;j++){
          pose(c,s*(17-j*4),-16+j*6,pi/5*s);
          arc(c,0,0,3,5,0,tau,dusk,4);arc(c,0,0,3,5,0,tau,col,1.7);c.restore();
        }
      }
      arc(c,0,3,8,11,pi,tau,brass,4);
      panel(c,[-10,1,10,1,10,14,-10,14],iron,bone,1.6);pearl(c,0,7,3,brass);break;
    case 'grave':
      for(const s of sides){
        pose(c,13*s,5,.22*s);panel(c,[-5,7,-5,-6,0,-11,5,-6,5,7],iron);c.restore();
      }
      panel(c,[-8,10,-8,-10,-4,-16,4,-16,8,-10,8,10],tar,silver,1.7);
      thread(c,0,-11,0,-3,0,4,pale,2.6);thread(c,-5,-6,0,-6,5,-6,pale,2.6);
      for(const s of sides){
        const y=-12+4*sin(12*t+s);
        glow(c,s*13,y,12,soul);glint(c,s*13,y,6,pale);
      }break;
    case 'strand':
      for(let i=-2;i<=2;i++){pose(c,0,8,-pi/2+i*.42);frond(c,22,9,4,col,pale);c.restore();}
  }
  c.restore();
}

function crossing(c:Brush,r:number,a:number,t:number,shore:Shore,col:string){
  pose(c,0,0,a);
  // A staggered procession out to the head of the actual gangway.
  for(const s of sides)for(let j=0;j<5;j++){
    const k=ramp(t,.03+j*.073,.48+j*.075),x=r*(.16+.84*k);
    const y=s*(9+8*sin(pi*k))+3*cos(k*tau+j);
    pose(c,x,y,0,sin(pi*k));
    glow(c,0,0,12,soul);
    thread(c,-r*.19,3*sin(12*k),-8,4*s,0,0,soul,2.2);
    pearl(c,0,0,2.8,pale);c.restore();
  }
  pose(c,r,0,-a);
  for (const s of sides) {
    const k=ramp(t,.28,.55);
    pose(c,s*25,3,0,k);
    panel(c,[-4,6,-4,-13,4,-13,4,6],tar,rope);
    oval(c,0,-13,5,2,bone);glow(c,0,-17,16,soul);glint(c,0,-17,6);c.restore();
  }
  coast(c,shore,t,col);
  c.restore();c.restore();
}

export function paintPortOfCall(c:Brush,f:EffectVoiceFlash,t:number,art:Exclude<WakewayArt,{kind:'huntBreak'}>){
  const u=ramp(t,0,.19),out=ramp(t,art.kind==='ferryCall'?.78:.7,1);
  if(!u||out===1)return;
  const a=f.facing??0;
  pose(c,f.pos.x,f.pos.y,0,u*(1-out));c.lineJoin=c.lineCap='round';
  if(art.kind==='ferryCall')crossing(c,f.radius,a,t,art.shore,f.color);
  else {
    const site=art.kind==='portMark'&&f.radius>=30;
    const scale=(site?1.24:1.06)*(.74+.26*u-.18*out);
    c.translate(0,(site?-48:0)+5*(1-u)-out*6);
    c.scale(scale,scale);
    if(!site){
      pose(c,0,0,a);
      for(let i=0;i<3;i++){
        const k=ramp(t,.1*i,.62+i*.1);
        glint(c,15+34*k,0,4.2*sin(pi*k),art.kind==='closedQuay'?ember:soul);
      }
      c.restore();
    }
    if(art.kind==='closedQuay')shutters(c,t,art);
    else harbor(c,art.mark,t);
  }
  c.restore();
}

// Tied to the piling, just beyond the contact timer. The small sail is folded
// at rest and takes its full triangular shape just before departure.
export function paintDockHoist(c:Brush,x:number,y:number,r:number,progress:number,time:number) {
  const k=ramp(progress,0,.19),height=6+progress*27,billow=sin(time*8)*1.5;
  pose(c,x+r+14,y+5,0,k);c.lineCap=c.lineJoin='round';
  // Lash the mast to the pile beyond the interference of the timer rim.
  thread(c,-14,1,-5,6,2,3,tar,4);thread(c,-14,0,-5,5,2,2,brass,1.8);
  thread(c,0,2,0,-17,0,-height-4,dusk,4);
  thread(c,0,2,0,-17,0,-height-4,bone,2);
  panel(c,[2,-height,10+billow,-height*.54,16,0,2,0],'#c2e9ea',tar,1.5);
  panel(c,[-2,-height*.85,-2,0,-12,0],'#539db6',tar,1.4);
  thread(c,-12,3,0,6,16,3,brass,3);
  thread(c,-8,7,5,10,13,7,pale,1.7);
  glow(c,0,-height,11*progress,soul);glint(c,0,-height-3,4*progress);c.restore();
}
