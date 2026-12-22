import {study} from './passFifteen';
import {cycleProgress,footfall,pulseAt,swayAt} from './livingMotion';
import type {Brush} from './portraitInk';

const earth='#515934',stalk='#868d4d',lime='#93c959',moss='#69873c',acid='#ceed70',ochre='#c5b75d',plum='#804477',blush='#de90c6';
function cap(d:Brush,x:number,y:number,k:number,col:string,spots:string,a=0){
  const {bone,at,tint,shade,e,b,l,hook}=d;
  const lag=swayAt(d.phase??d.stride,.028*x+.017*y);
  at(x+7*lag,y,a+.14*lag,()=>{
    b(shade(col),-59,-18,-12,-56,50,-43,63,4,27,53,-41,41);
    for(let j=-2;j<=2;j++)l(bone,3,12,j*9,51-4*j*j,14*j);
    b(col,-68,-8,-32,-56,28,-41,40,-9,17,36,-34,40);
    hook(tint(col),10,-45,13,-30,-42,16,-30);
    for(const [u,v,r] of [[-33,7,8],[-8,-14,10],[6,11,6]])e(spots,u,v,r,r*.78,-.32);
  },k,k*(1-.1*lag));
}
function sprout(d:Brush){
  const {t,pair,e,oval,hook,fleck}=d;
  pair(s=>{
    const step=d.stride===undefined?undefined:footfall(d.stride,s,0);
    const x=-28+(step?25*step.reach:d.phase===undefined?14*s*t:0);
    oval(earth,x,step?52-15*step.lift:29,22,14);
    hook(lime,19,16,22,-4,56,37,61+12*s*t+13*pulseAt(d.phase,s));
  });
  oval('#889f53',26,0,49,45);pair(()=>{e(earth,55,20,9,7);fleck('#edffd6',58,19,6)});
  cap(d,-21-6*t,0,1.06,lime,'#daff92',-.17*t);
}
function puff(d:Brush){
  const {t,at,pair,e,oval,hook,fleck}=d;
  const burst=pulseAt(d.phase,2.3,6);
  const k=1+t*.1-.14*burst;
  pair(s=>{
    for(let j=0;j<3;j++)hook(stalk,9,-56,11,-62,57,-110+j*20,39+j*21+9*t*s);
  });
  at(-4,0,0,()=>{
    oval(stalk,0,0,81,74);
    oval('#b8c266',6,0,75,68);
    for(let j=0;j<7;j++)at(0,0,.898*j,()=>{
      hook('#96a64e',7,62,6,75,16,70+11*pulseAt(d.phase,j*.898),32);
      e('#f7e89a',62,4,4+(j%2)*3);
    });
    oval('#d1d77d',-11,-3,57,54);e(earth,-10,-3,21+5*t+16*burst);
    for(let j=0;j<9;j++)at(-10,-3,j*.698,()=>e('#f4efb1',36,0,j%2?7:4));
    fleck(ochre,-19,-8,7);fleck(ochre,-8,6,6);
    if(d.phase!==undefined)for(let i=0;i<7;i++){
      const u=Math.min(1,cycleProgress(d.phase,2.1+.1*i)*2.1);
      const a=i*2.4,r=17+u*(91+i%3*14);
      if(u<1)fleck(acid,-10+r*Math.cos(a),-3+r*Math.sin(a),8*Math.sin(Math.PI*u));
    }
  },k);
}
function chimney(d:Brush,x:number,y:number,k:number){
  const {at,oval,e,l}=d;
  const vent=pulseAt(d.phase,.05*y+1.2,3);
  at(x,y,.27+.16*vent,()=>{
    l(earth,18,-5,4,-22,-1);
    oval(ochre,-21,-3,19,16);e(earth,-22,-4,12+4*vent,10+4*vent);e('#362637',-24,-6,7+5*vent,6+5*vent);
  },k);
}
function trumpet(d:Brush){
  const {t,bone,at,pair,e,oval,b,hook,fleck,halo}=d;
  pair(s=>{
    hook(earth,15,-40,7,-64,39,-93,51+18*s*t);
    hook(earth,12,-13,19,4,60,-24,75-13*s*t);
  });
  oval(moss,-24,0,68,53);
  cap(d,-51,9,.72,stalk,ochre);
  chimney(d,-17,-31,1.24);chimney(d,5,38,.85);
  at(9,0,.1*t,()=>{
    const load=pulseAt(d.phase,2.2,4),x=84+14*t-22*load;
    b('#a6b855',-15,-38,34,-12,x,-50,x,50,34,12,-15,37);
    pair(()=>hook(ochre,8,-14,32,12,13,x,30));
    oval(ochre,x,0,25,44);e('#493432',x+1,0,18,35);
    for(let j=-2;j<=2;j++)hook(bone,6,x-11+j*j,13*j,x,11*j,x+4,12*j-4);
    fleck(acid,x+3,-2,8+6*load);halo(acid,x+4,-2,17+28*load);
  });
}
function brute(d:Brush){
  const {t,dark,bone,pair,e,oval,b,cord,hook,fleck}=d;
  pair(s=>{
    const step=d.stride===undefined?undefined:footfall(d.stride,s,0);
    const x=51+(step?31*step.reach:19*s*t),y=73-19*(step?.lift??0);
    cord(earth,29,-5,27,-26,75,x,y);
    hook(stalk,10,-18,63,-9,85,x,y+5);
    oval(moss,x,y+1,23,20);
    for(let j=-1;j<=1;j++)hook(bone,11,x+7,y+10*j,x+36,y+6+j*17,x+57-14*pulseAt(d.phase,j+s),y-12+13*j);
    cap(d,-26,54,.65,stalk,acid,-.75);
  });
  b(earth,-98,-20,-43,-66,28,-58,60,0,26,61,-40,60,-86,31);
  for(let i=-2;i<=2;i++)hook(stalk,10,6,11*i,-37,14*i,-105+6*i*i,i*25);
  oval(stalk,39,0,37,39);pair(()=>{e(dark,55,18,11,8);fleck(acid,58,17,6)});
  cap(d,-42,27,.78,'#9ab751',acid,-.4);
  cap(d,-40,-17,1.02,moss,'#c5da79');
  cap(d,-10,0,.71,'#799746',acid,.12*t);
  chimney(d,-38,-43,.65);
}
function tender(d:Brush){
  const {t,pair,p,b,l,hook,fleck}=d;
  for(let j=-2;j<=2;j++){
    const x=-130+8*j*j,y=j*41+15*Math.sin((d.phase??t)+j)+13*swayAt(d.phase,.6*j);
    hook(plum,14,25,7*j,-93,10*j,x,y);
    hook(blush,6,-13,12*j,-108,19*j,x,y);
    fleck('#ffbfce',x,y,6+5*pulseAt(d.phase,j));
  }
  pair(s=>{
    hook(plum,12,0,17,34,102,85,53+15*t*s);fleck(blush,85,53+15*t*s,7);
    p('#ad6eb1',17,0,-35,57,-93,20,-26,10);
    l(blush,5,7,13,-43,40,-71,26);
  });
  b(plum,-79,-6,-19,-77,71,-31,64,42,-23,63);
  cap(d,-44,33,.45,plum,blush);cap(d,-30,-35,.58,plum,blush);
  cap(d,26+8*t,0,1.2,'#b675c2','#fbc5df',.25*t);
  for(let j=-1;j<=1;j++){
    const y=29*j+10*t+11*swayAt(d.phase,1.3*j);
    hook('#e69cd3',8,29,j*17,74,4*j,106-11*j*j,y);
    fleck('#ffe3a6',106-11*j*j,y,5);
  }
}
function heart(d:Brush){
  const {t,at,oval,ring,b,l,hook,fleck,halo}=d;
  oval(earth,0,0,76,73);
  for(let j=0;j<8;j++)at(0,0,.7854*j,()=>{
    const y=19*Math.sin((d.phase??1.9*t)+.785*j);
    hook(moss,16,29,-8,93,29,122,y);
    hook(acid,6,66,13,118,y+9,141,y-18);
    b(stalk,12,-5,64,-40,99,0,54,36);
    l(lime,6,34,4,64,0,83,-5);
    if(j%2===0)chimney(d,92,0,.72);
  });
  // The second, smaller beat follows the core out through the five shelves.
  const beat=pulseAt(d.phase,.7,9)+.54*pulseAt(d.phase,2.4,12);
  for(let j=0;j<5;j++)at(0,0,1.257*j+.07*t,()=>{
    const open=pulseAt(d.phase,1.35+.38*j,5);
    cap(d,51+19*open,0,.73,j%2?moss:lime,acid,Math.PI-.25*open);
  });
  at(0,0,0,()=>{
    oval(earth,0,0,40);ring(ochre,4,0,0,32);
    for(let j=0;j<3;j++)at(0,0,2.094*j,()=>fleck(lime,16,0,14));
    fleck('#f6ffa2',0,0,12+10*beat);halo(acid,0,0,32+36*beat);
  },1+.13*t+.21*beat);
}
study('fungal_sporeling','Beast','sporeling','lime spotted cap and tiny light eyes',13,sprout);
study('fungal_puffball','Beast','puffball','inflating fluted rind and central pore',20,puff);
study('fungal_spitter','Beast','spore spitter','twin vents and a flared trumpet',19,trumpet);
study('fungal_brute','Beast','mycelial brute','shelf fungus shoulders and long ivory claws',28,brute);
study('fungal_tender','Beast','bloom tender','a violet bell trailing luminous feelers',19,tender);
study('fungal_heartbloom','Beast','heartbloom','a pulse under five overlapping caps',47,heart);
