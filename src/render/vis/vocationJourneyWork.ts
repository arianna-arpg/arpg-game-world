import type { JourneyWork } from '../../data/vocationWorkArt';
import { ease, oval, panel, thread } from './odysseyBrush';
import { ink, steel, shine, brass, wood, bone, shadow, moss, coal, tau, local, rod, arc, gem, leaf, flag, blade, cog, horn, struck, type Brush, type Paint } from './vocationBrush';

const chalk='#e6ded0', water='#96d5d8', ember='#f1a167';
function hoof(c:Brush,size:number,color:string){
  for(const side of [-1,1])oval(c,side*size*.4,0,size*.32,size,color,side*.18);
}

export const journeyProofs: Record<JourneyWork,Paint> = {
  shieldLine(c,p,t,a){
    for(let j=0;j<3;j++){
      const u=ease((t-.12-j*.08)/.33),hit=struck(t,.14+j*.08,.24);
      local(c,(j-1)*(9-3*u),1-j%2-2*hit,(j-1)*.24*(1-u),()=>{
        panel(c,[-4,-7,4,-7,5,-2,4,4,0,8,-4,4,-5,-2],j===1?a:steel);
        thread(c,-3,-5,0,-6,3,-5,shine,1);rod(c,0,-4,0,4,brass,1.2);oval(c,0,-1,1.7,1.7,brass);
      });
    }
  },
  quarryTrail(c,p,t,a){
    local(c,-5,4,-.35,()=>hoof(c,4.8,wood));
    c.save();c.globalAlpha*=p;local(c,5,-6,.25,()=>hoof(c,3.4,brass));c.restore();
    local(c,-10,8,-.48-.77*p,()=>{
      thread(c,0,0,1,-6,5,-13,moss,2);
      for(let j=0;j<3;j++){leaf(c,j+1,-4-j*2.7,-.55,3.6,a);leaf(c,j-1,-5-j*2.7,.7,2.8,moss);}
    });
  },
  stillPrism(c,p,t,a){
    const dirs=[-2.7,-.7,1.4],colors=['#c899c9','#93c6d7','#deb674'];
    for(let j=0;j<3;j++){const ang=dirs[j],r=14-9*p;thread(c,Math.cos(ang)*r,Math.sin(ang)*r,Math.cos(ang+.15)*5,Math.sin(ang+.15)*5,0,0,colors[j],2.1-.7*p);}
    panel(c,[-7,6,-1,-11,9,5,1,10],a);panel(c,[-1,-11,2,3,9,5,1,10],shadow,ink,.7);
    thread(c,-1,-9,-3,-3,-5,4,shine,1.1);oval(c,1,3,1.2+1.2*p,1.2+1.2*p,shine);
  },
  sandedStep(c,p,t,a){
    // The drift only buries leather already on the ground. Its edge frays into loose grains.
    local(c,-1,1,.46,()=>{
      const y=10-20*p;
      c.save();c.beginPath();c.rect(-8,-11,16,Math.max(0,y+11));c.clip();
      panel(c,[-3,0,-4,-5,-2.7,-8,0,-9,3,-8,4,-5,3,0,1,2,-2,2],'#846451');
      oval(c,-.2,5,3,2.6,'#785a4e');for(let j=0;j<3;j++)thread(c,-2.3,-6+j*2,-1,-5+j*2,2,-6.8+j*2,chalk,.8);c.restore();
      c.save();c.globalAlpha*=.94-.3*p;
      thread(c,-11,y+1,-4,y-2,3,y-.2,brass,1.5);thread(c,2,y,8,y+1.6,11,y-.9,bone,1);
      for(let j=0;j<9;j++){const x=-9+(j*4.7)%19;
        oval(c,x+2*p,y+1+j%3*1.14,.65+j%2*.28,.48,wood);}
      c.restore();
    });
    for(let j=0;j<3;j++){const u=ease((t-.20-j*.05)/.36);c.save();c.globalAlpha*=u;
      thread(c,-11+j*4,5+j*1.8,-5+j*4,2+j*1.8,2+j*4,4+j*1.8,j===1?chalk:brass,.95);c.restore();}
  },
  silentHorn(c,p,t,a){
    local(c,0,0,-.21,()=>{
      c.beginPath();c.moveTo(-10,-4);c.bezierCurveTo(-11,6,-1,12,6,0);c.lineTo(6,-6);
      c.lineTo(13,-4);c.bezierCurveTo(13,7,3,14,-4,11);c.quadraticCurveTo(-13,8,-12,-2);c.closePath();
      c.fillStyle='#a58052';c.fill();c.strokeStyle=ink;c.lineWidth=1.3;c.stroke();
      for(let j=0;j<3;j++)rod(c,-6+j*3.7,7+j%2,-7+j*3.7,9+j%2,brass,1.2);
      oval(c,9.4,-5,4.8,2.7,brass,.21);oval(c,9.6,-5.2,3.5,1.65,shadow,.21);
      thread(c,-10,-3,-16,3+2*p,-13+2*p,-5+8*p,brass,1);
      local(c,-12+2*p,-6+9*p,.25+1.1*p,()=>{rod(c,0,-3.5,0,0,bone,2);oval(c,0,-3.5,2.4,1.1,brass);});
    });
  },
  singingSpires(c,p,t,a){
    const x=[-9,0,9],y=[-4,-12,-7];
    for(let j=0;j<3;j++){panel(c,[x[j]-3,8,x[j]-2,y[j]+3,x[j],y[j],x[j]+3,y[j]+4,x[j]+3,7],j===1?a:steel);rod(c,x[j],y[j]+3,x[j]+.5,5,shine,.8);}
    for(let j=0;j<2;j++){const lift=(1-p)*Math.sin(t*45+j)*5;
      thread(c,x[j],y[j]+1,x[j]+4,y[j+1]+lift,x[j+1],y[j+1]+1,'#c6efef',1.35);}
    const z=ease((t-.12)/.42)*2,i=Math.min(1,Math.floor(z)),f=z-i;oval(c,x[i]+9*f,y[i]+(y[i+1]-y[i])*f,1.65,1.65,shine);
  },
  fourMeasures(c,p,t,a){
    for(let j=0;j<3;j++)thread(c,-13,1+j*2,-1,-1+j*2,12,j*2,'#a69683',.85);
    for(let j=0;j<4;j++){const u=ease((t-.13-j*.085)/.18);
      c.save();c.globalAlpha*=u;local(c,-9+j*5.9,5-j%3*1.7-3*(1-u),-.13,()=>{oval(c,0,0,2,1.3,a,-.3);rod(c,1.5,0,1.5,-5.4,brass,1);});c.restore();}
    local(c,-8+16*p,-6,1.1+.36*Math.sin(p*Math.PI*6)*(1-p),()=>blade(c,0,0,0,8,steel));
  },
  gateBrace(c,p,t,a){
    for(const side of [-1,1]){panel(c,[side,9,side*10,9,side*10,-7,side*6,-10,side,-9],wood);
      rod(c,side*6,-7,side*6,8,'#705845',1);rod(c,side*9,-5,side*7,-5,steel,1.8);}
    local(c,0,-8+10*p,-.28*(1-p),()=>{panel(c,[-12,-1,10,-2,12,0,11,2,-11,2],brass);thread(c,-8,0,-4,-.6,5,-.6,bone,.85);});
    for(const side of [-1,1]){rod(c,side*8,-1,side*8,4,steel,1.7);rod(c,side*8,4,side*6,4,steel,1.7);}
  },
  slippedMooring(c,p,t,a){
    rod(c,-10,8,-10,-1,wood,3.8);oval(c,-10,-2,3.5,1.7,brass);
    const x=7*p;local(c,x,-2*p,0,()=>{
      panel(c,[-7,2,6,2,8,0,4,6,-3,7],wood);rod(c,0,2,0,-9,brass,1.3);
      panel(c,[-1,-10,5,-5,5,0,-2,-1],bone);thread(c,0,-7,2,-6,4,-5,a,1.6);
      thread(c,-5,4,-9,8,-10+2*p,1-5*p,brass,1);
      arc(c,-10+2*p,1-5*p,2.7,1.15,0,tau,brass,1);
    });thread(c,-8,9,-4,7,2,9,water,1.1);
  },
  satedCrater(c,p,t,a){
    panel(c,[-14,9,-9,3,-6,-5,-1,-3,6,-6,9,2,14,8,4,11],coal);
    oval(c,0,-4,6,2.8,'#854f44');oval(c,0,-4,4.5-2.5*p,1.8-p,ember);
    thread(c,-5,-2,-1,1,-3,4,ember,1.6-p*.6);thread(c,-3,4,0,5,1,8,brass,1);
    c.save();c.globalAlpha*=1-ease((p-.58)/.32);local(c,2-2*p,-13+10*p,p,()=>gem(c,0,0,2.6,2.8,'#f8b474'));c.restore();
  },
  avalancheCairn(c,p,t,a){
    panel(c,[-7,10,-5,3,-4,-9,1,-13,6,-9,7,2,9,9],steel);
    thread(c,-1,-5,3,-3,0,-1,a,1.6);thread(c,0,-1,-3,0,1,3,shine,1.3);
    for(const side of [-1,1])local(c,side*(2+6*p),-7+14*p,side*.52*p,()=>{
      panel(c,[-5,1,-2,-3,2,-4,5,-1,5,1,1,3],chalk,ink,.75);
      for(let j=0;j<2;j++)oval(c,side*(3+j*2),3+j+p,1.3,.9,steel);
    });
  },
  signalHalyard(c,p,t,a){
    for(const side of [-1,1]){const friendly=side===1,y=friendly?2-9*p:-8+13*p;
      rod(c,side*6,10,side*6,-11,steel,1.6);oval(c,side*6,-11,1.6,1.5,brass);
      local(c,side*6,y,side*.16*Math.sin(t*13),()=>{panel(c,[0,0,side*8,-.4,side*(friendly?7:4),3,side*(friendly?8:6),5,0,5],friendly?a:wood);
      if(friendly)thread(c,side*2,.5,side*4,3,side*6,4,shine,1.2);});}
    thread(c,-6,10,0,7,6,10,water,1.3);
  },
  denBreath(c,p,t,a){
    oval(c,-1,3,12,7.5,'#504e48');
    for(let j=0;j<6;j++){const ang=Math.PI+j*Math.PI/6.2;
      local(c,-1+Math.cos(ang)*11,4+Math.sin(ang)*9,ang+.3,()=>panel(c,[-3,-2,-2,-3.3,1.5,-3,3,-1,2.4,2,-2.5,2.3],'#8e8778',ink,.7));}
    local(c,0,1+3*p,.02+.23*p,()=>{
      panel(c,[-8,3,-7,-2,-6,-8,-2,-4,1,-7,3,-3,5,-1,10,.4,9,2.3,4,3,2,5,-3,5,-5,7], '#b3aa96');
      panel(c,[-4,0,1,-2,4,0,8,1,4.5,2,1,4,-1.5,3],bone,ink,.5);
      rod(c,1,-1,3,-1+.6*p,ink,.9);oval(c,8.8,1,1.3,1,ink);
    });
    const u=struck(t,.31,.42);c.save();c.globalAlpha*=u*.85;thread(c,8,6,11,3,14,3+u,shine,1.3);c.restore();
  },
  brokenRing(c,p,t,a){
    for(let j=0;j<8;j++){const ang=j*Math.PI/4,x=Math.cos(ang)*9,y=Math.sin(ang)*7;
      local(c,x+(j===0?4*p:0),y+(j===1?3*p:0),-.25+(j===0?1.35*p:j===1?.67*p:0),()=>{
        panel(c,[-1.5,2,-1.2,-3,0,-6,1.7,-3,1.3,3],wood,ink,.75);});}
    local(c,-9+22*p,0,1.49,()=>{rod(c,0,5,0,-4,brass,1.8);gem(c,0,-5,2.7,4.3,steel);panel(c,[-1,0,-4,5,-2,5,-2,8,1,2],a);});
  },
  reliefLoaf(c,p,t,a){
    const y=-1-8*p;
    panel(c,[-11,0,-10,y-1,7,y-3,10,y-1,10,0],wood);
    thread(c,-8,y,-1,y-1,7,y-1.5,brass,1.2);
    panel(c,[-11,0,10,-1,11,8,7,10,-9,8],wood);oval(c,0,.2,9.6,3.6,shadow);
    for(let j=0;j<2;j++)local(c,-4+j*7,.8-2.6*p-j*1.3,-.57,()=>{
      oval(c,0,0,4.7,2.8,'#edbd71');
      for(let k=0;k<2;k++)thread(c,-2+k*2.7,-1,-1+k*2.7,-.2,-.6+k*2.7,.6,'#8d613a',.95);
    });
    panel(c,[-10,3,-4,5,1,4,5,2,8,4,5,7,0,6,-7,6],a,ink,.75);
    for(const x of [-7,7])rod(c,x,6,x,8,brass,1.3);
    c.save();c.globalAlpha*=1-p;panel(c,[-11,-2,8,-4,11,-1,7,3,-10,4],wood);c.restore();
  },
  roundsBell(c,p,t,a){
    rod(c,-10,-11,10,-11,wood,2);rod(c,-5,-10,-4,-7,brass,1);rod(c,5,-10,4,-7,brass,1);
    local(c,0,-6,.22*struck(t,.2,.39)*Math.sin(t*49),()=>{
      oval(c,0,6,8,8.8,brass);arc(c,0,6,6.2,6.6,-1,4.1,wood,1.2);oval(c,0,6,2.8,3.2,'#edca87');
      for(let j=0;j<4;j++)oval(c,-4+j*2.6,10.4+Math.sin(j)*1.3,.65,1,ink);});
    local(c,10-4*struck(t,.10,.27),6, .75+.54*p,()=>{rod(c,0,6,0,-2,wood,1.5);oval(c,0,-3,2.5,2.8,a);});
  },
  crossroadHedge(c,p,t,a){
    panel(c,[-12,-1,-5,-2,-2,-4,-.3,-12,2,-13,1,-3,4,-1,12,-3,13,-1,5,1,2,3,3,11,1,12,-1,4,-3,2,-12,3],'#c9b79a',ink,.8);
    for(let j=0;j<4;j++)local(c,0,0,j*Math.PI/2,()=>{
      const x=11-3*p;
      thread(c,x,-3,x+1,-8,3,-9,wood,2.4);
      horn(c,x,-5,-.65,2.8,a);leaf(c,x-1,-6,-.97,2.4+1.4*p,moss);leaf(c,5,-8,.52,2+1.5*p,'#a1b67e');
    });oval(c,-.8,0,1.2,.65,wood);
  },
  ratchetSole(c,p,t,a){
    cog(c,-6,6,6.5,-p*.83);cog(c,4,7,4.8,.32+p*1.16);
    panel(c,[6,2,13,2,14,4,6,5],steel);
    local(c,-6+15*p,-4-5*Math.sin(p*Math.PI),-.34+.41*p,()=>{
      panel(c,[-4,-6,1,-6,1,-2,4,0,6,1,6,3,-5,3],wood);
      rod(c,-3,3,5,3,bone,1.2);oval(c,-1,-3,1.7,1.7,brass);
    });
  },
  colorsUnfurled(c,p,t,a){
    rod(c,-8,11,-8,-11,wood,2.3);gem(c,-8,-11,2,3,brass);
    const w=4+15*p,bend=1.4*Math.sin(13*t)*p;
    c.beginPath();c.moveTo(-7,-9);c.bezierCurveTo(-6+w*.4,-13+bend,-8+w*.65,-5-bend,-7+w,-9+bend);
    c.lineTo(-8+w,2+bend);c.bezierCurveTo(-10+w*.6,6-bend,-7+w*.3,-.4,-7,3);c.closePath();c.fillStyle=a;c.fill();c.strokeStyle=ink;c.lineWidth=1;c.stroke();
    thread(c,-6,-6,-6+w*.32,-9,-7+w*.7,-5,shine,1.4);for(let j=0;j<2;j++)thread(c,-8,3,-5+j,7,-7+j*4,9+j,brass,1);
  },
  musterField(c,p,t,a){
    oval(c,0,8,12,2.4,wood);
    for(let j=0;j<5;j++)local(c,-10+j*5,7,(j-2)*(.11+.19*p),()=>{
      rod(c,0,0,0,-7-j%2*2,steel,1.2);panel(c,[-1.6,-6,0,-9,1.6,-7,1,-5],bone,ink,.55);});
    flag(c,0,8,20,.05+.045*Math.sin(t*12),a);rod(c,-1,-2,3,-1,brass,1);
  },
  recitalPipes(c,p,t,a){
    local(c,0,1,-.25,()=>{
      for(let j=0;j<4;j++){const h=8+j*2.3,x=-8+j*5,u=struck(t,.12+j*.105,.26);
        panel(c,[x-2,8,x-2.3,8-h,x+2.1,7-h,x+1.8,7],j%2?wood:brass,ink,.8);
        oval(c,x,7.5-h,2.4,1.3,bone);oval(c,x,7.5-h,1.5,.75,shadow);
        if(u>0){c.save();c.globalAlpha*=u;thread(c,x,5-h,x-4,1-h,x+.8,-h-2*u,a,1.6);c.restore();}
      }
      rod(c,-11,3,9,2,wood,2);for(let j=0;j<4;j++)rod(c,-9+j*5,4,-7+j*5,1,brass,1.25);
      thread(c,8,3,12,9,6,10,bone,1.35);
    });
  },
  mirageEye(c,p,t,a){
    const h=7*(1-p);c.beginPath();c.moveTo(-13,1);c.quadraticCurveTo(-1,-3-2*h,13,1);
    c.quadraticCurveTo(-1,1+2*h,-13,1);c.closePath();c.fillStyle='#d4b283';c.fill();c.strokeStyle=ink;c.lineWidth=1.3;c.stroke();
    if(h>.1){c.save();c.clip();oval(c,0,1,4.9,h,a);thread(c,-6,3,0,1,7,3,water,1.45);
      thread(c,1,2,2,-4,-1,-5,wood,1.2);leaf(c,-2,-5,.3,2.8,moss);c.restore();}
    for(let j=0;j<2;j++)thread(c,-10+j*6,5+j*3,-6+j*6,3+j*3,2+j*6,6+j*3,brass,1);
  },
  threeWicks(c,p,t,a){
    const stones=[[-9,4],[0,-4],[9,3]];
    for(let j=0;j<3;j++){const [x,y]=stones[j],u=ease((t-.12-j*.095)/.19);
      panel(c,[x-3,y+5,x-2.6,y-3,x-.5,y-6,x+2.8,y-4,x+3.2,y+4],steel);
      oval(c,x,y-1.5,1.45,2.1,shadow);c.save();c.globalAlpha*=u;oval(c,x,y-1.5,1.3,2,shine);c.restore();}
    c.save();c.globalAlpha*=ease((t-.36)/.18);thread(c,-9,3,-5,1,0,-5,a,1.1);thread(c,0,-5,4,-1,9,2,a,1.1);c.restore();
  },
  snowForm(c,p,t,a){
    local(c,0,-1,.06,()=>{
      panel(c,[-4,1,0,-3,4,-1,5,3,11,7,9,10,-9,9,-11,6,-4,3], '#8a9090');
      thread(c,-3,1,-1,4,4,6,shine,1.1);thread(c,-6,7,-2,5,2,5,shadow,1);
      oval(c,0,-6,3.7,3.8,'#a6aaa0');thread(c,-2,-5.8,0,-5,2,-5.7,ink,.85);
      for(const side of [-1,1]){thread(c,side*2,-.4,side*5,5,side*8,.2,steel,2.4);oval(c,side*8.5,0,2.5,1.2,bone,-side*.3);}
    });
    for(let j=0;j<7;j++){const side=j%2?1:-1,u=ease((p-Math.floor(j/2)*.05)/.72);
      c.save();c.globalAlpha*=1-u*.88;oval(c,side*(2+j*.65+u*4),-2.8+j%3*.59+10*u,2.8-j%3*.35,1.15,shine,side*u*.5);c.restore();}
  },
  broodChoir(c,p,t,a){
    const beat=struck(t,.42,.25);
    for(let j=0;j<3;j++)local(c,0,0,j*tau/3,()=>{
      local(c,0,-7,0,()=>{
        for(const side of [-1,1])local(c,side,-2,-side*(.15+.78*p+.13*beat),()=>{
          c.beginPath();c.moveTo(0,0);c.bezierCurveTo(side*4,-1,side*5,3,side*2.4,7);c.quadraticCurveTo(-side,4,0,0);
          c.fillStyle='#bac69b';c.fill();c.strokeStyle=ink;c.lineWidth=.8;c.stroke();
          thread(c,0,0,side*.6,3,side*2.4,6.4,wood,.8);rod(c,side*1.1,2,side*3,2.7,wood,.55);
        });
        oval(c,0,0,2,3.7,coal);rod(c,-1.4,1,1.4,1,brass,.85);
        oval(c,0,-3,2.5,2,a);oval(c,-1.45,-3.4,.65,.65,shine);oval(c,1.45,-3.4,.65,.65,shine);
      });
    });gem(c,0,0,3.3+beat,4.3+beat,'#ce985f');oval(c,-1,-1,1,.8,shine);
  },
};
