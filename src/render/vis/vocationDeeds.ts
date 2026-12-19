import type { VocationDeed } from '../../data/questFieldArt';
import { FIELD_WORK, isFieldWork } from '../../data/vocationWorkArt';
import { ease, oval, panel, thread } from './odysseyBrush';
import { ink, steel, shine, brass, wood, bone, shadow, moss, coal, tau, local, rod, arc, gem, leaf, flag, blade, cog, horn, struck, type Brush, type Paint } from './vocationBrush';
import { workProofs, paintWorkLandmark } from './vocationFieldWork';

const proofs:Record<VocationDeed,Paint>={
  ...workProofs,
  warbringer(c,p,t,a){
    rod(c,-7,11,-6,-1,wood,2.5);flag(c,-6,-2+5*p,15,.06+1.08*p,a,true);
    for(let i=0;i<3;i++)rod(c,-7+i,-2,-6+i*1.4,-5+2*p,brass,.8);
  },
  gravebinder(c,p,t,a){
    local(c,1,2,-.67+.74*p,()=>{
      arc(c,0,-10,2.1,2.4,0,tau,brass,1.25);
      c.beginPath();c.moveTo(-11,5);c.quadraticCurveTo(-7,2,-7,-3);c.bezierCurveTo(-7,-11,6,-12,7,-4);
      c.quadraticCurveTo(7,2,11,5);c.closePath();c.fillStyle='#a28e79';c.fill();c.strokeStyle=ink;c.lineWidth=1.25;c.stroke();
      oval(c,0,5,11.2,2.5,shadow);arc(c,0,5,11,2.5,0,Math.PI,brass,1.45);oval(c,1,7,1.8,2.6,brass);
      thread(c,-3,-6,-6,-3,-5,0,shine,1.4);
    });
    for(let i=0;i<5;i++){const x=-11+i*4.5;arc(c,x,4-4*p+Math.sin(i*.9)*2,2.7,1.5,0,tau,a,1.65,-.5+p*.23);}
  },
  wildstalker(c,p,t,a){
    thread(c,-13,7,-2,5+10*p,13,6,a,1.9);
    local(c,-4,1+4*p,-.32+.7*p,()=>{
      rod(c,-7,4,10,-8,bone,2.8);
      for(let i=0;i<3;i++){const x=-2+i*4;rod(c,x,1-i*2,x-2,-5-i*2,bone,1.55);}
    });horn(c,9,3+4*p,.16,5);
  },
  archmage(c,p,t,a){
    rod(c,0,12,0,1,brass,2.8);
    for(let i=0;i<3;i++){
      const theta=i*tau/3+t*.85,rad=10*(1-p);
      gem(c,Math.cos(theta)*rad+(i-1)*4*p,-3+Math.sin(theta)*rad-Math.abs(1-i)*2*p,2.9,5.1,a);
    }
  },
  hierophant(c,p,t,a){
    leaf(c,-3,4,-.53,11,moss);leaf(c,6,1,-1.08,8,a);
    c.save();c.globalAlpha*=1-p;
    for(let i=0;i<4;i++)oval(c,-8+3*i,2-i*.7,2.4,1.55,coal);c.restore();
    c.save();c.globalAlpha*=1-ease((t-.48)/.20);gem(c,1+4*p,-4-9*p,2.7,3.4,shadow);c.restore();
  },
  greenwarden(c,p,t,a){
    for(const side of [-1,1]){
      thread(c,side*14,8,side*8,-1,side*(6-6*p),3,wood,3.8);
      thread(c,side*10,5,side*9,-2,side*6,-4,a,1.7);
      leaf(c,side*8,-1-.9*p,-side*.65,2.5+1.8*p,a);
    }horn(c,3+7*p,-5+5*p,.28+p,6.5);
  },
  plaguelord(c,p,t,a){
    local(c,-1,3+4*p,-.12-.37*p,()=>{
      panel(c,[-10,-4,-7,-10,0,-13,8,-10,11,-4,8,-2,7,3,1,6,-1,0,-8,0],steel);
      panel(c,[-6,-5,0,-3,7,-6,6,-2,-1,-.8,-6,-2],ink);
      for(let j=0;j<4;j++)oval(c,-5+3*j,-7+j%2*2,.6+p*1.65,.7+p,a);
    });
    for(let j=0;j<4;j++){const x=-10+j*6,top=10-p*(3+j%2*3);rod(c,x,11,x,top,a,1);oval(c,x,top,1.8*p+.1,1.2*p+.1,moss);}
  },
  shadowdancer(c,p,t,a){
    for(let j=0;j<3;j++)rod(c,-9+j*5,-12+9*p,-9+j*5,1+9*p,steel,2.1);
    rod(c,-12,-8+9*p,4,-8+9*p,wood,2);
    local(c,-4+15*p,3-4*Math.sin(p*Math.PI),-.5-.5*p,()=>{
      arc(c,-2,0,3,3,0,tau,brass,2);rod(c,1,0,8,0,brass,1.8);rod(c,7,0,7,3,brass,1.7);
    });
  },
  bloodreaver(c,p,t,a){
    for(const side of [-1,1])local(c,side*(2+5*p),4+2*p,side*.30*p,()=>{
      panel(c,[0,-10,side*5,-13,side*8,-11,side*7,5,side*9,9,side*6,10,side*3,5,0,4],wood);
      panel(c,[0,-10,side*5,-12,side*6,-4,side*3,-1,0,-1],a,ink,.85);
      rod(c,side*6,-10,side*6,-2,brass,1.4);
      oval(c,side*7,-12,1.5,1.9,brass);rod(c,side*3,4,side*5,9,wood,1.8);
    });
    local(c,0,2+7*p,-.48*p,()=>panel(c,[-8,-2,6,-3,8,1,5,3,-7,3],a));
  },
  stormweaver(c,p,t,a){
    panel(c,[-2,12,-1,1,-5,-1,2,-12,1,-3,5,-3,1,3,1,11],brass);
    for(const side of [-1,1]){
      const x=side*(5+6*p);arc(c,x,-1-3*p,4+2*p,6-2*p,-2.8+p*1.8,2.8-p*1.9,a,2,side*(.3+p*.48));
      thread(c,x-side*2,4-p*2,x+side*6,4,x+side*(6+3*p),-1,shine,.95);
    }
  },
  spellblade(c,p,t,a){
    blade(c,5,7,-.89,20,a);
    const ring=struck(t,.17,.47)*Math.sin(t*48)*1.4;
    local(c,-4,0,.6-.47*p,()=>{
      rod(c,0,9,0,-1,brass,2);thread(c,-3+ring,-9,-5,2,0,2,steel,2.2);
      thread(c,3-ring,-9,5,2,0,2,steel,2.2);
    });
  },
  bastion(c,p,t,a){
    panel(c,[2,-11,10,-9,13,-5,11,4,5,11,0,6,-1,-5],a);
    rod(c,5,-7,6,6,shine,1.6);
    local(c,-10+4*p,-1+4*p,-.16-.58*p,()=>{
      rod(c,-5,0,7,0,wood,4);panel(c,[4,-3,8,-3,10,-1,9,2,4,3],steel);
    });
    for(let i=0;i<3;i++)rod(c,-3,1,-4-i*2*p,1+(i-1)*6*p,brass,1);
  },
  corsair(c,p,t,a){
    local(c,-3,4,.56,()=>{
      c.beginPath();c.moveTo(-2,0);c.quadraticCurveTo(-5,-9,2,-18);c.quadraticCurveTo(0,-8,2,0);c.closePath();c.fillStyle=steel;c.fill();c.strokeStyle=ink;c.stroke();
      arc(c,0,2,4.2,4,0,Math.PI*1.2,a,1.8);rod(c,0,0,0,6,wood,2.1);
    });
    thread(c,-11,-8,-12,7+6*p,3+7*p,6+2*p,wood,2);arc(c,3+7*p,4+2*p,2.4,2.5,-1.1,1.7,brass,1.5);
  },
  ashborn(c,p,t,a){
    for(const side of [-1,1])panel(c,[side*(1+4*p),2,side*(3+6*p),-5,side*12,-7,side*11,6,side*5,10,side,9],shadow);
    const h=13-10*p;
    panel(c,[-5,6,-4,1,-1,-h,1,-h*.28,4,-h*.6,6,3,3,7],a);
    oval(c,0,6,3,1.8,brass);
  },
  exsanguinator(c,p,t,a){
    panel(c,[-11,-6,5,-8,9,7,-8,9],'#d4bb88');thread(c,-7,-2,-4,-1,1,-3,wood,.9);
    blade(c,10,-8,-2.47,10,steel);
    const y=-9+13*p;
    panel(c,[2,y-3,4,y,4,y+1.2,2,y+2,0,y+.5],a,ink,.6);
    if(p>.7)oval(c,2,6,(p-.7)*13,1+p,a);
  },
  stonewrought(c,p,t,a){
    panel(c,[-6,10,-5,-7,-1,-13,4,-10,6,10],a);thread(c,-3,7,-3,0,-1,-8,shine,1.4);
    for(let j=0;j<3;j++)local(c,4+j+5*p,1-j*4+(4+j)*p,.34+.9*p,()=>{
      panel(c,[-3,-1.5,-1.2,-2.5,0,-1,2.4,-2.1,3.3,.6,1.2,2.1,-2,1.8],bone,ink,.8);
    });
  },
  harborwarden(c,p,t,a){
    panel(c,[-4,7,-3,-8,-5,-9,-5,-11,4,-12,6,-10,4,-8,5,7],steel);oval(c,.5,8,8,2.5,shadow);
    thread(c,-13,-6+11*p,-7,6+3*p,0,1+7*p,wood,2.5);
    arc(c,0,1+7*p,6+3*p,2.5,.1,5.8-1.55*p,brass,2.1);
    thread(c,5,2+6*p,9,8+4*p,13,5+4*p,a,1.7);
  },
  packwarden(c,p,t,a){
    arc(c,0,9,8,3.5,Math.PI,tau,wood,2.1);
    for(const side of [-1,1])local(c,side*(8.5+p),-1.8+3*p,-side*(.05+.32*p),()=>{
      panel(c,[side*6,7,side*5,-2,side*5,-11,side*1.5,-7,-side*.5,-9,-side*1.5,-5,-side*4,-3,-side*8,-1,-side*8,1,-side*4,2,-side*2,5,side,4,side*2,7],side<0?a:'#b4aa8b');
      panel(c,[side*3.7,-8,side*3,-4,side,-5],'#6c6255',ink,.45);
      oval(c,-side*7.4,-.5,1.3,1,ink);oval(c,-side*2,-2.6,1,.8,ink);
      thread(c,-side*5,1,-side*2,1,side*1,3,shine,.9);
    });
  },
  groundbreaker(c,p,t,a){
    for(const side of [-1,1]){
      local(c,side*(3+4*p),2,side*.25*p,()=>{
        panel(c,[0,-8,side*5,-11,side*9,-7,side*9,3,side*3,8,0,6,side*2,2],a);
        thread(c,side*7,-7,side*4,-5,side*3,-2,shine,1.15);
      });
    }
    panel(c,[-3,-14+7*p,3,-14+7*p,1,-4+8*p,0,-2+8*p],steel);
  },
  spearhead(c,p,t,a){
    for(let i=-1;i<=1;i++)local(c,i*5+Math.sign(i)*3*p,4,(i||1)*.30*p,()=>{
      panel(c,[-2,6,-2,-7,0,-11,2,-7,2,6],wood);rod(c,-1,-5,-1,3,brass,.75);
    });
    local(c,-11+14*p,0,1.42,()=>{
      rod(c,0,5,0,-2,wood,1.95);panel(c,[-3.4,-1,0,-10,3.4,-1,0,-2],a);
    });
  },
  swordsaint(c,p,t,a){
    local(c,-1,1,.78,()=>{
      const y=-10+12*p;
      blade(c,0,y,Math.PI,13,steel);
      panel(c,[-2.4,3,2.4,3,2.4,16,0,18,-2.4,15],'#677477');rod(c,-2.9,3,2.9,3,brass,1.8);
      thread(c,-1.4,5,-1.4,10,-.8,15,shine,.85);
      for(let i=0;i<3;i++)rod(c,-1,6+i*2,1,7+i*2,a,.85);
    });
  },
  pitfighter(c,p,t,a){
    oval(c,1,10,11,2.3,'#aa895e');
    local(c,0,-2+7*p,-.52+2.89*p,()=>{
      panel(c,[-12,-2,-8,-5,-2,-2,2,-2,8,-5,12,-1,10,2,4,1,0,4,-4,1,-10,3],wood);
      for(const x of [-7,7]){rod(c,x,-3,x,2,a,2);arc(c,x,4,2.4,2,0,tau,brass,1.2);}
    });
  },
  thornwall(c,p,t,a){
    panel(c,[1,-9,4,-12,8,-9,12,-9,11,6,5,10,0,5],steel);
    thread(c,5,-8,3,-1,7,6,shine,1.2);
    thread(c,-13,8,-8,-6,0,-4+p*4,a,3.3);
    for(let j=0;j<3;j++)panel(c,[-10+j*2,-1-j,-12+j*2,-5-j,-8+j*2,-3-j],a);
    horn(c,-1-3*p,-4+8*p,-.9-1.1*p,4,a);
  },
  impaler(c,p,t,a){
    for(let j=0;j<5;j++)local(c,-8+j*4,3+Math.sin(j*1.8+.9*p)*(3-2*p),-.45+j*.17,()=>{
      panel(c,[-3.5,-2.8,1,-3.4,3.6,0,1,3.3,-3.4,2],a);
      thread(c,-2,-2,0,-1,1,1,shine,.85);
    });
    const y=-10+10*p;rod(c,4,y-5,1,y+4,wood,2);
    panel(c,[-2,y+2,4,y+4,-1,y+10],steel);
  },
  enginewright(c,p,t,a){
    cog(c,-4,0,9.4,-1.8*(1-p)*(1-p));rod(c,6,-7,10,7,steel,2.6);
    for(let j=0;j<4;j++)arc(c,7+j*.53,-4+j*2,3,1.5,-.65,4.9,a,1.45,-.35);
    const vent=struck(t,.19,.49);c.save();c.globalAlpha*=vent;
    for(let i=0;i<2;i++)thread(c,7+i*2,-7,4+i*4,-10-vent*2,6+i*5,-12-vent*3,shine,1.15);c.restore();
  },
  bannerlord(c,p,t,a){
    flag(c,0,10,22,-.03,a);
    for(const side of [-1,1])flag(c,side*10,9,12,-side*(.1+.75*p),side<0?'#aa8253':'#d2b980');
  },
  warchanter(c,p,t,a){
    for(let j=0;j<3;j++){
      const x=-7+j*5,y=-8+j*3;
      rod(c,x,8,x,y,bone,3.4);oval(c,x,y,2.1,1,ink);rod(c,x-1,3,x+1,3,brass,1.05);
      const breath=struck(t,.13+j*.095,.28);c.save();c.globalAlpha*=breath;
      thread(c,x,y-1,x-3,y-3-breath*4,x+1,y-5-breath*3,a,1.35);c.restore();
    }
    rod(c,-10,5,5,6,a,2);
  },
  veilweaver(c,p,t,a){
    local(c,2+5*p,-7-2*p,-.20+.28*p,()=>{
      panel(c,[-5,-3,5,-4,5,0,1,5,-2,4,-5,.4],bone);
      rod(c,-3,-.8,-1,-.3,shadow,.9);rod(c,1,-.6,3,-1,shadow,.95);
    });
    const down=5*p;
    panel(c,[-4,-3+down,2,-4+down,6+2*p,2+down,10,8+down,3,7+down,-3,10+down,-11,7+down,-7,2+down],a);
    thread(c,-3,-1+down,-1,2+down,-3,6+down,shine,1.15);
  },
  chronarch(c,p,t,a){
    cog(c,-5,-3,7,p*1.7);rod(c,1,-8,8,-8,brass,1.4);
    local(c,5,-7,(1-p)*.50+Math.sin((t-.23)*18)*p*.69,()=>{
      rod(c,0,0,0,14,steel,1.4);gem(c,0,15,3,3.2,a);
    });
  },
  stillmind(c,p,t,a){
    for(const side of [-1,1])local(c,side*9,5,-side*(.06+.46*p),()=>{
      panel(c,[0,2,side*3,0,side*4,-8,side*2,-13,side,-5,-side*5,-9,-side*3,-4],a);
      rod(c,side*2,-5,side*2,-9,shine,.85);
    });
    oval(c,0,5,2.8,3.1,'#8cbfc3');oval(c,-.65,3.9,.78,.66,shine);
    arc(c,0,8,5+3*(1-p),1.8,0,Math.PI,'#a5c4c5',1);
  },
  swarmlord(c,p,t,a){
    for(const side of [-1,1])local(c,side*4,-2,side*(.12+1.04*p),()=>{
      leaf(c,side*2,-3,-side*.9,7.3,'#9b9b73');
    });
    for(let j=0;j<3;j++){
      const x=(j-1)*5,y=8-Math.abs(j-1)*1.8;
      panel(c,[x-3,y-1,x-1.7,y-3.5,x+1.7,y-3.5,x+3,y-1,x+1.6,y+2,x-1.6,y+2],wood,ink,.75);
    }
    const y=-7+9*p;panel(c,[-6,y-2,-3,y,0,y-4,3,y,6,y-2,5,y+3,-5,y+3],a);
  },
};

/** The pictured proof moves first. Once the deed settles, a field order folds around it.
 * The cord stays open: the vocation itself is still waiting at the giver. */
export function paintDeedProof(c:Brush,device:VocationDeed,t:number,accent:string){
  proofs[device](c,ease((t-.13)/.44),t,accent);
}

export function paintVocationDeed(c:Brush,device:VocationDeed,t:number,accent:string){
  const settle=ease((t-.52)/.25);
  c.save();
  if(settle>0){
    c.save();c.globalAlpha*=settle;
    const top=6-14*settle;
    panel(c,[-16,top,-12,top-2,4,top-1,14,top-3,17,6,13,10,3,9,-12,11],'#bea581',ink,1.05);
    panel(c,[-16,top,-13,top-3,3,top-2,2,top+.5,-12,top+1],'#e4cfa7',ink,.8);
    thread(c,3,top+1,2,4,3,8,'#8e765d',.9);
    c.save();c.translate(10,1);c.scale(.53,.53);paintWorkLandmark(c,isFieldWork(device)?FIELD_WORK[device]:'cottage');c.restore();
    thread(c,8,9,12,14,16,11,accent,1.5);c.restore();
  }
  c.translate(-5.5*settle,-1.3*settle);c.scale(1.10-.52*settle,1.10-.52*settle);
  paintDeedProof(c,device,t,accent);
  c.restore();
}
