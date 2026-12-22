import {study} from './passNineteen';
import type {Brush} from './portraitInk';
import {footfall,pulseAt,swayAt} from './livingMotion';
import {soundWaves} from './soundWaves';
import {firelight,shedEmber} from './vigilMotion';

const pelt='#a56538',hide='#633e31',wool='#dcac66',flint='#494048',rust='#b33826',milk='#ffe7be',brass='#bc8543';
export function curl(d:Brush,x:number,y:number,k:number){
  const {bone,at,l,cord,hook}=d;
  at(x,y,0,()=>{
    cord(bone,12,11,0,-11,4,-21,24,-8,40,17,40,28,26,17,17);
    hook(milk,10,18,18,6,9,-1,25);
    l('#b99769',3,-13,4,-9,15);
    l('#b99769',3,-23,24,-11,24);
    l('#b99769',3,0,34,0,45);
  },k);
}
function call(d:Brush,x:number,y:number,a:number,k:number,signal=false){
  const {dark,bone,at,e,oval,b,l}=d;
  at(x,y,a,()=>{
    b(brass,-5,-3,34,-11,60,-43,78,-8,47,8,19,8,-5,4);
    l(bone,4,1,-3,39,-10,57,-29);
    oval(brass,70,-25,13,23,-.53);
    e(dark,73,-26,8,18,-.53);
    l(milk,4,39,-18,47,-1);
    if(signal)at(73,-26,-.53,()=>soundWaves(d,'horn',0,'#ffdb89'));
  },k);
}
// The same overhead skull and muzzle serve the foot soldiers and riders.
export function ramFace(d:Brush,fur:string,horns:()=>void,brow=wool,paint=false){
  const {pair,b,p,dark,e,glow,hook}=d;
  b(fur,-37,0,-13,-34,25,-25,52,-13,52,13,25,25,-13,34);
  pair(()=>{
    p(fur,13,14,-22,21,-35,36,-1,34);
    horns();
    e(dark,23,16,8,5,-.44);e(glow,26,15,4.8,2.5);
    hook(brow,7,26,9,9,4,-11,15);
  });
  b(wool,16,0,36,-12,54,-11,62,0,54,11,36,12);
  b(dark,46,-9,63,-7,62,8,46,9);
  if(paint)hook(rust,10,-16,-5,6,0,35,1);
}
// Cloven feet land opposite the leading hand. Keep the two toes together
// through the heel lift, including on the heavier, broad-shouldered rams.
export function ramStep(stride:number,side:number,reach:number){
  const step=footfall(stride+Math.PI/2,side,0);
  return {x:reach*step.reach,y:15-11*step.lift,angle:.46*step.lift};
}
function herd(d:Brush,n:number){
  const {t,dark,bone,gold,glow,at,pair,oval,p,l,cord,hook,fleck}=d;
  const rush=n===0,bow=n===1,rite=n===2,cut=n===3,khan=n===4,song=n===5;
  const fur=rite?wool:cut?hide:pelt;
  const phase=d.phase??d.stride,moving=phase!==undefined;
  const brace=rush?pulseAt(d.phase,2.2,5):0;
  // Hold the bell still until the last crest has faded. Otherwise lowering
  // the instrument pulls the emitted sound back across the caller.
  const raised=song?Math.min(1,4*pulseAt(d.phase,3.1,2)):0;
  const signal=raised*raised*(3-2*raised);
  const heft=khan?pulseAt(d.phase,3.38,5):0;
  const tension=bow?pulseAt(d.phase,2.79,4):0;
  const bob=swayAt(d.stride,1.36),lag=swayAt(phase,1.27);
  const headX=21+(rush?12:4)*t*(1-signal)+13*brace-8*heft+(rush&&d.stride!==undefined?13+5*bob:0);
  const turn=(.05*t+(rush?-.13:cut?.18:.09)*lag)*(1-signal)+.24*signal;
  const hornX=40+5*t+signal*(headX+58*Math.cos(turn)-40-5*t);
  const hornY=56+signal*(58*Math.sin(turn)-51);
  const hornAngle=.19*(t+lag)*(1-signal)+1.01*signal;
  // The mouthpiece meets the muzzle, but the hand holds the tube farther up.
  const handle=song?28:19;
  const handX=hornX+handle*Math.cos(hornAngle),handY=hornY+handle*Math.sin(hornAngle);
  const draw=84+7*t-36*tension,grip=109+7*t+7*tension;
  const swing=(s:number)=>cut?pulseAt(d.phase,2.35-s*.83,8):0;
  const wrist=(s:number)=>{
    if(moving){
      if(bow)return s>0?[grip,9]:[draw,22];
      if((song||khan)&&s>0)return [handX,handY];
      if(khan)return [45-13*t-20*heft,72+7*lag];
      if(rite&&s<0)return [48-11*t,68];
    }
    return [(rush?25:45)+t*12*s+15*swing(s)-11*brace, (bow?59:66)+9*brace+7*swing(s)];
  };
  pair(s=>{
    const gait=d.stride===undefined?undefined:ramStep(d.stride,s,cut?31:khan?21:26);
    const scrape=rush&&s<0?pulseAt(d.phase,1.29,13)+pulseAt(d.phase,2.63,12):0;
    const step=-65+(gait?.x??t*15*s)-24*scrape,ankle=28+(gait?.y??0)+13*brace;
    const [x,y]=wrist(s);
    cord(hide,16,-14,17,step,ankle);
    at(step,ankle,(gait?.angle??0)+.34*scrape,()=>{
      oval(fur,0,0,19,14);
      for(let j=0;j<2;j++)p(dark,-7,-9+j*10,-25,-10+j*11,-22,-1+j*10,-7,j*10);
    });
    const elbow=bow&&moving?53:song&&s>0?y+35*signal:y;
    cord(fur,khan?24:16,3,21,-17,elbow,x,y);
    oval(hide,x,y,14,11);
    if(khan||song||rite){
      const sweep=s*(8*t+14*swayAt(phase,1.52))+8*heft;
      p(khan?rust:rite?'#79542e':'#3f6360',24,14,-22,57,-93,58+sweep,-66,36,-115,22+sweep,-75,0);
      hook(khan?gold:wool,8,10,28,-39,43,-97,26+sweep);
    }
    if(cut){
      at(x,y,-.07+.24*t*s+.62*swing(s)+.16*bob*s,()=>{
        p(flint,-4,6,45,15,68,-7,31,-2,3,-6);
        hook(bone,7,13,8,51,14,69,-7);
        l(gold,6,3,-14,3,14);
      });
    }
    if(rush)for(let j=0;j<3;j++)l(bone,4,x+7,y-6+j*6,x+15,y-5+j*6);
  });
  oval(hide,-14,0,51,khan?49:40);
  oval(fur,-9,0,47,34);
  if(bow){
    cord(hide,22,-52,-26,-9,32);
    for(let j=0;j<3;j++)hook(bone,7,-47+j*4,-19,-72+j*7,-30,-83+j*7,-51);
    if(moving){
      // One nock for both string halves. The arrow stays on the string
      // throughout the draw and let-down, with no implied shot.
      const tip=76+7*t-7*tension,end=draw+75;
      cord(brass,7,tip,-78,grip,-56,grip,9,grip,9,grip,42,tip,66);
      l(bone,2.6,tip,-78,draw,-22);
      l(bone,2.6,draw,-22,tip,66);
      l(bone,4,draw,-22,end,-22);
      p(flint,end-12,-29,end+7,-22,end-12,-15);
      oval(hide,draw,-22,12,9);oval(hide,grip,9,12,10);
    }else{
      const u=103+6*t;
      cord(brass,7,41-12*t,-59,u,-58,u,53,42+12*t,59);
      l(bone,2,41-12*t,-59,27,0,42+12*t,59);
      l(bone,4,46,0,120,0);p(flint,109,-6,130,0,109,7);
    }
  }
  if(khan){
    const [x,y]=moving?wrist(-1):[45,72];
    at(x,-y,-.34*heft+.17*lag,()=>{
      cord(hide,10,-121,0,45,0);
      p(flint,17,2,14,-39,49,-29,63,5,26,28);
      hook(bone,8,15,-38,56,-37,63,6);l(gold,5,22,-12,26,10);
    });
  }
  if(rite&&moving){
    const [x,y]=wrist(-1);
    const fire=firelight(d,1),heat=pulseAt(phase,2.68);
    at(x,-y,.14*t,()=>{
      cord(hide,8,-116,0,4,0);
      at(0,0,.39*lag-.23,()=>{
        l(gold,4,0,0,28,-12,45,-7);
        l(gold,4,0,0,24,12,45,7);
        oval(brass,48,0,18,22);
        for(let i=-1;i<=1;i++)l(glow,4,42,8*i,54,8*i);
        d.halo('#ff983b',48,0,23+16*heat+4*fire.lift);
        hook('#d18258',9,45,-14,12,-39+6*fire.curl,-28,-22+12*fire.lean);
        for(const angle of [0,2.1,4.2])shedEmber(d,43,-17,angle,69,6);
      });
    });
  }else if(rite){
    const x=48-11*t;
    cord(hide,8,-68,-68,x,-68);
    l(gold,4,x,-69,x+32,-84,x+52,-62);
    oval(brass,x+48,-67,18,22);
    for(let i=-1;i<=1;i++)l(glow,4,x+42,-68+8*i,x+54,-68+8*i);
    for(let j=0;j<3;j++)fleck('#f68a3d',x+25-j*19,-91-5*t*j,5-j);
  }
  pair(s=>{
    for(let j=0;j<(khan?5:3);j++){
      const u=(khan?-94:-57)+j*9-9*brace;
      const tip=7+11*j+6*s*swayAt(phase,.52*j)+j*4*heft;
      p(j%2?hide:fur,22,0,23,21+7*j,u,tip,-21,4);
      hook(j%2?brass:wool,6,5,6+6*j,-35,13+5*j,u,tip);
    }
  });
  if(song||khan){
    call(d,hornX,hornY,hornAngle,khan?.95:1.2,song);
    if(moving)at(handX,handY,hornAngle,()=>{
      oval(hide,0,0,11,12);
      for(let i=-1;i<=1;i++)l(wool,3,i*5,-7,i*5+1,3);
    });
  }
  at(headX,0,turn,()=>{
    ramFace(d,fur,()=>{
      if(rush){
        cord(bone,14,0,19,-11,46,23,57,47,43);
        hook(milk,14,43,45,68,34,94,moving?19:19+6*t);
        l(brass,4,17,48,11,60);
      }else curl(d,-5,22,khan?1.08:cut?.59:.79);
    },khan?rust:wool,rush||cut||khan);
  },bow?.85:1);
}
study('beastkin_gorer','Beastkin','charging ram','forward goring hooks and a red brow',23,d=>herd(d,0));
study('beastkin_impaler','Beastkin','crag archer','a drawn bow and bone fletching',21,d=>herd(d,1));
study('beastkin_ritualist','Beastkin','weather keeper','smoking brass censer and a gold fleece',20,d=>herd(d,2));
study('beastkin_flayer','Beastkin','twin knife fighter','short curls above dark fur',21,d=>herd(d,3));
study('beastlord_khan','Beastkin','lord of the war camp','massive curling horns and a red mane',34,d=>herd(d,4));
study('beastkin_horncaller','Beastkin','cadence keeper','a long calling horn over green cloth',20,d=>herd(d,5));
