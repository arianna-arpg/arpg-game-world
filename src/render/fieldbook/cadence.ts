import {study} from './passFifteen';
import type {Brush} from './portraitInk';
import {coat,hand,hood} from './tollRoad';

const dusk='#4c3c64',iris='#a48bd2',silk='#d1c6ea',leather='#835635',skin='#cd905d',reed='#c49558',brass='#d4a55e';
function cadence(d:Brush,n:number){
  const {t,dark,bone,gold,glow,at,pair,e,oval,ring,p,b,l,cord,hook,fleck,halo}=d;
  const chant=n===1,boss=n===2,col=chant?iris:boss?'#7961a8':reed;
  pair(s=>{
    const y=s*t*15,x=(s>0||boss?58:21)+s*t*20;
    if(chant){
      b(dusk,12,0,19,61,-51,81,-116,38+y,-104,7,-69,-9);
      b(col,-7,18,11,63,-43,67,-99,32+y,-87,12);
    }else{
      p(col,17,0,-12,46,-(boss?139:95),43+y,-77,17,-106,3+y,2,0);
      hook(boss?silk:bone,6,-10,21,-58,33,-91,32+y);
      if(!boss&&s<0)hook('#dfb373',13,-18,20,-73,72,-137,51+y);
      if(boss)hook(dusk,25,-8,31,-62,54,-122,85+y);
    }
    hand(d,col,x,chant?65:55,boss?19:15);
    at(x,chant?65:55,s*t*.21+(boss?.18:0),()=>{
      if(s>0&&!chant){
        oval(brass,7,0,15,13);ring(dusk,4,5,0,10);
        p(silk,16,-4,113,0,16,5);l(bone,2,20,0,101,0);
      }else if(s<0&&boss){
        ring(gold,4,23,9,24);fleck('#92edff',24,9,15);halo('#96ddff',24,9,37);
        hook(silk,8,34,0,54,-14,87,4+11*t);
      }else if(s>0){
        cord(dusk,6,-75,0,62,0);oval(brass,59,0,16,14);fleck(silk,60,0,10);
      }
    });
  });
  if(!chant)coat(d,col,boss?1.14:.78);
  else {
    oval(dusk,-34,0,46,38);
    for(let i=-1;i<=1;i++){
      const col=['#ff8757','#94ebff','#fff193'][i+1],x=-83+16*i*i+6*Math.sin(t*2+i*2),y=i*39;
      l(gold,4,1,y*.42,x,y);
      ring(brass,4,x,y,15);fleck(col,x,y,10);halo(col,x,y,18);
    }
  }
  at(26,0,.13*t,()=>{
    oval(chant?silk:col,-1,0,38,36);
    b(chant?dark:boss?silk:bone,-3,-7,8,-33,38,-23,49,0,33,26,2,32);
    if(!chant){hook(dusk,10,-4,-13,19,-7,26,-29);hook(dusk,10,-4,13,19,7,26,29)}
    pair(()=>{
      fleck(chant?silk:dark,26,12,4.5);
      hook(boss?gold:bone,7,13,27,-18,30,-29,8);
      if(boss)for(let j=0;j<3;j++)hook(gold,10,-10-j*10,27-j*4,-24-j*10,47-j*5,-45-j*10,42-j*7);
    });
  });
  if(!chant)for(let i=0;i<3;i++)fleck(i===1?gold:bone,-13-i*13,-24,5);
  at(2,30,.25*t,()=>{
    p(brass,-13,-6,8,-11,17,-17,16,17,7,11,-13,6);
    e(dusk,15,0,5,13);fleck(glow,18,0,5);
  },chant?1:.77);
}
function wrangler(d:Brush){
  const {t,bone,at,pair,ring,p,l,cord,hook}=d;
  coat(d,reed);
  pair(s=>hand(d,leather,33+t*18*s,54));
  at(-49,-30,-.43,()=>{
    p('#594033',-40,-29,34,-26,31,30,-40,36);
    for(let j=-2;j<=2;j++){l(reed,3,-38,j*13,31,j*13);l(reed,3,14*j,-27,14*j,31)}
  });
  at(32+18*t,54,.19*t,()=>{
    for(let j=0;j<3;j++)ring(brass,5,-32,0,16+7*j);
    cord(brass,5,-9,2,30,-21,61,1);
    cord('#9babb1',9,51,0,87,2,92,29,71,36);
    hook(bone,12,76,35,64,34,62,17);
  });
  hood(d,'#9d7246',22,-1,.96);
}
function yoke(d:Brush){
  const {t,dark,gold,at,pair,oval,ring,p,l,fleck}=d;
  coat(d,leather,1.23);
  pair(s=>{
    const x=56+18*s*t;
    hand(d,skin,x,63,27);
    ring(brass,6,-11,87,19,17);
    oval(leather,x,63,24,23);
    for(let j=-1;j<=1;j++)l(skin,10,x,62+11*j,x+22,61+11*j);
  });
  at(-29,0,t*.09,()=>{
    p('#875331',-25,-104,2,-108,17,-35,1,0,17,35,2,108,-25,104,-12,0);
    pair(()=>{l(reed,7,-17,91,-5,44,-5,6);l(dark,8,-21,76,5,76);fleck(gold,-8,76,4)});
  });
  at(27,0,.12*t,()=>{
    oval(skin,0,0,41,37);
    pair(()=>{l('#9c3c34',8,-20,30,10,14,27,21);fleck(dark,22,15,5);ring(gold,4,0,34,7)});
    p(leather,-38,-12,-9,-21,4,0,-14,20,-38,14);
    p('#603837',30,-15,48,0,30,15,35,3);
  });
}
function gulper(d:Brush){
  const {t,dark,bone,at,pair,e,oval,b,l,cord,hook,fleck}=d;
  const hide='#779753',shadeGreen='#445738',lip='#acc46a';
  pair(s=>{
    at(-41,41,-.22+.23*t*s,()=>{
      cord(shadeGreen,21,-12,0,-54,50,16,46);
      for(let i=-1;i<=1;i++){
        cord(hide,6,9,45,39+i*6,46+i*13);fleck(lip,39+i*6,46+i*13,5);
      }
      oval(hide,-14,13,43,26,-.26);
      hook(lip,7,-34,7,-11,-6,19,4);
    });
  });
  oval(hide,-20,0,69,63);
  for(const [x,y,r] of [[-56,7,10],[-42,30,6],[-29,-17,8],[-68,-23,5],[-37,-42,6],[-19,11,5]])e(shadeGreen,x,y,r);
  at(31+9*t,0,.05*t,()=>{
    oval(hide,-2,0,49,76);
    oval('#c6b775',38,0,30+6*t,54);
    const w=19+8*t;
    b('#542f39',6,-64,40,-44,38+w,0,40,44,6,64,22,0);
    hook('#ec8191',18,28,6,61,-14,93+29*t,15+t*14);
    pair(()=>{
      oval(shadeGreen,8,52,23,21);oval('#d9d37d',10,52,16,14);
      e(dark,14,52,5,10);e(bone,12,48,3);
      hook(bone,8,24,33,37,29,44,19);
      l(lip,6,-2,36,21,32,24,0);
      e(shadeGreen,12,11,4,3);
    });
  });
}
function bloom(d:Brush){
  const {t,bone,at,e,oval,ring,b,hook,fleck}=d;
  const purple='#7a427e',pink='#df9fca';
  for(let i=0;i<9;i++)at(0,0,.698*i,()=>{
    const x=116+12*Math.sin(i*3+1.6*t);
    hook(purple,16,24,2,81,37,x,-8);
    b(i%2?'#a66398':purple,29,0,61,-27,91,7,67,22);
    hook(pink,5,40,1,56,-7,83,6);
  });
  const r=42+8*t;
  oval('#9c5f91',0,0,65,64);ring(pink,6,0,0,r+9);
  e('#361e36',0,0,r+4);
  for(let i=0;i<12;i++)at(0,0,i*.524+.12*t,()=>{
    hook(i%2?bone:'#f9cce0',10,r+4,0,r-7,7,r-(i%2?13:23),1);
  });
  fleck('#d85a84',-4,5,10);
}
study('cadence_fencer','Upright','cadence fencer','bell and long foil',19,d=>cadence(d,0));
study('cadence_cantor','Upright','round cantor','three bright notes on a circular mantle',19,d=>cadence(d,1));
study('cadence_maestro','Upright','cadence maestro','spark orb and laurel-stitched mantle',22,d=>cadence(d,2));
study('gaff_wrangler','Upright','gaff wrangler','rope coil, hook and net',18,wrangler);
study('yoke_mauler','Upright','yoke mauler','wooden yoke and painted brow',24,yoke);
study('gorge_gulper','Beast','gorge gulper','two folded legs and a snapping tongue',26,gulper);
study('maw_bloom','Fixture','maw bloom','purple tentacles and curling pink teeth',21,bloom);
