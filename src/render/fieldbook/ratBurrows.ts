import {study} from './passTwentyOne';
import type {Brush} from './portraitInk';
import {rat,tail,muzzle} from './sewerFur';

const hide='#846048',linen='#d4ac66',cloak='#54344a';
export function kin(d:Brush,col:string,robe:string,role:'piper'|'skulker'|'priest'){
  const {t,pair,hook,p,b,oval,l,cord,at,gold,dark,bone,e,fleck}=d;
  const priest=role==='priest',rogue=role==='skulker';
  tail(d,-59,1,rogue?-55:47);
  pair(s=>{
    cord(col,16,-18,15,-59+11*s*t,46);
    cord(col,14,21,28,7,60,53+s*12*t,57);
    oval('#d18e72',52+s*12*t,57,11,9);
  });
  b(robe,44,-9,3,-49,-75,-51,-57,-9,-90,49,5,44);
  pair(()=>hook(rogue?'#97664d':linen,6,6,32,-34,24,-75,43));
  if(priest){
    oval('#acac43',-41,-28,25);fleck('#dfd468',-15,-40,13);
    at(55+12*t,57,.13*t,()=>{
      cord(hide,7,-135,0,33,0);oval(bone,38,0,23,16);
      pair(()=>{e(dark,43,7,5);hook(bone,7,31,9,12,38,4,19)});
    });
  }else if(rogue){
    l(hide,12,-63,-33,-4,35);
    p('#90a19c',45,62,89,34,120+8*t,35,76,66);
    l(gold,6,50,46,65,72);
  }else{
    // A small panpipe rests in one paw, clear of the muzzle.
    at(58+12*t,58,.22,()=>{
      for(let j=0;j<4;j++){const x=j*9-14;cord(linen,6,x,-9,x,23-j*4);e(dark,x,-9,2)}
      l(hide,5,-18,4,16,4);
    });
    l(linen,6,-23,-37,-35,-1,-31,32);
  }
  muzzle(d,col,38,0,1,.1*t,rogue);
}
function piper(d:Brush){kin(d,'#9f775c',cloak,'piper')}
function roach(d:Brush){
  const {t,pair,cord,b,oval,hook,fleck}=d;
  pair(s=>{
    for(let j=-1;j<=1;j++){
      const x=52*j+12*s*t;
      cord('#714534',7,j*33,17,x,53,x-20,73-8*j);
    }
    hook('#c38b58',5,53,11,117,15+s*21*t,153,54+s*12*t);
  });
  oval('#583639',51,0,37,33);
  pair(()=>{
    b('#82533a',41,0,23,42,-55,41,-111,0,-29,2);
    hook('#cd925f',6,19,32,-28,25,-81,9);
    fleck('#221720',72,14,7);
  });
}
function warren(d:Brush){rat(d,hide,false,true)}
function fester(d:Brush){
  rat(d,'#83803d',true,true);
  const {t,oval,fleck}=d;
  for(const [x,y,r] of [[-42,-29,23],[-16,-35,12],[-55,-5,9],[4,23,16],[-62,31,6]]){
    oval('#9e9131',x,y,r,r+2*t);fleck('#d9d355',x+1,y-3,r*.7);
  }
}
study('vermin_piper','Vermin','warren musician','short pipes carried to one side',17,piper);
study('gutter_roach','Vermin','roach','split wing cases and two sweeping antennae',8,roach);
study('warren_rat','Vermin','burrow runner','a russet saddle of fur and ivory teeth',14,warren);
study('fester_rat','Vermin','plague rat','an uneven cluster of yellow boils',16,fester);
