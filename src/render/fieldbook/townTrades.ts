import {study} from './passSeventeen';
import type {Brush} from './portraitInk';

export const oak='#77462f',nut='#a76039',bronze='#ce8b47',river='#339791',linen='#ffdfad',inkhair='#493238',
  peach='#efae7b',amber='#b87653',iron='#696673',silver='#b4b7b6',honey='#e6b956';
type Citizen={
  cloth:string; skin:string; hair:string; width?:number;
  mane?:'bun'|'loose'|'curl'|'braid'; beard?:boolean; glasses?:boolean;
  stride?:number; skirt?:string; headwear?:()=>void; back?:()=>void;
  hold:(s:number)=>void; cuffs?:string;
};

// Service characters have visible round eyes, uncovered cheeks, warm skin and a
// river-glass clasp. Hands and props share a pivot but keep their own masks.
export function citizen(d:Brush,o:Citizen){
  const {t,dark,at,pair,layer,tint,shade,e,oval,ring,b,l,cord,hook,fleck,gem}=d;
  const {cloth,skin,hair,width=1,skirt,mane}=o;
  pair(s=>{
    const x=-54+s*t*10;
    oval('#523336',x,25,20,12,-.08);
    if(skirt){
      b(skirt,2,-3,3,32,-96+6*t*s,51,-86,16,-93,-6);
      l(tint(skirt),4,-10,12,-66,26,-81+6*t*s,32);
    }
  });
  oval(cloth,-16,0,51,38*width);
  pair(s=>{
    const x=32+(o.stride??10)*s*t,y=62+(width-1)*30;
    cord(shade(cloth,.12),21,-8,22,-27,y-4,x,y);
    oval(cloth,-14,43*width,23,17*width,.39);
    cord(o.cuffs??tint(cloth),12,x-18,y,x-14,y);
    oval(skin,x,y,12,11);
    at(x,y,.08*t*s,()=>{
      layer('board',()=>o.hold(s));
      for(const i of [-1,0,1])l(skin,3.8,1,i*4,9,i*4);
    });
    l(tint(cloth),3,-51,24,-16,21,6,34);
  });
  o.back?.();
  gem(river,-20,-42*width,10);fleck('#a3ffdf',-19,-43*width,3);
  layer('head',()=>at(23+t*3,0,.11*t,()=>{
    if(mane==='braid'||mane==='loose')pair(s=>{
      if(mane==='loose')hook(hair,18,-8,22,-40,43,-84,24+s*10*t);
      else for(let j=0;j<4;j++)oval(hair,-27-10*j,24+4*Math.sin(j+s*t),10-j*.8,9-j*.6);
    });
    oval(hair,-5,0,36,34);
    if(o.beard){
      b(hair,3,-23,28,-39,54,-18,64,0,53,21,25,38,3,24);
      pair(()=>hook(tint(hair,.21),8,23,27,39,28,51,9));
    }
    oval(skin,10,0,29,27);
    pair(()=>{
      oval(skin,6,26,7,5);
      e(tint(skin,.2),23,19,7,4,-.31);
      fleck(dark,22,12,5.6);
      if(o.glasses)ring('#664737',2.5,22,12,9);
      if(o.beard)hook(tint(hair,.17),9,32,2,31,10,42,19);
    });
    if(o.glasses)l(oak,2.5,22,-3,22,3);
    l('#7b433b',2.4,33,-6,39,0,33,6);
    e(tint(skin,.28),29,0,5,4);
    b(hair,-34,1,-14,-40,18,-30,9,-7,2,-12,12,25,-14,39);
    if(mane==='curl')for(const j of [-2,-1,0,1,2])oval(hair,-7+3*j,j*12,13,10);
    else hook(tint(hair),7,9,-12,-19,-23,-29,3);
    if(mane==='bun'){oval(hair,-42,2,22,18);l(tint(hair),4,-56,8,-51,-12,-35,-8)}
    o.headwear?.();
  }));
}
export function apron(d:Brush,col:string){
  const {gold,pair,tint,p,l}=d;
  p(col,10,-16,-53,-27,-71,-17,-71,17,-53,27,10,16);
  pair(()=>l(tint(col),3,-64,17,-51,20,9,11));
  l(oak,7,-51,-29,-45,0,-51,29);
  l(gold,4,-53,-6,-42,-6,-42,7,-52,7);
}
export function ledger(d:Brush,col:string){
  const {pair,p,l}=d;
  p(col,-24,-19,22,-19,25,17,-24,17);
  pair(()=>{
    p(linen,-20,0,-17,15,20,13,17,0);
    for(let j=0;j<3;j++)l(oak,2,-11,j*4+3,11-j*4,j*4+4);
  });
  l(nut,2,-20,0,16,0);
}
export function roll(d:Brush,col:string){
  const {pair,tint,oval,l,cord}=d;
  cord(col,24,-65,-33,-65,33);oval(tint(col),-65,33,12,6);
  pair(()=>l(oak,6,-77,19,-53,19));
}
export function rope(d:Brush){
  const {t,ring,l,hook}=d;
  for(let j=0;j<3;j++)ring(j===1?linen:bronze,5,6+j*5,1,24,16,-.22);
  l(oak,6,14,9,18,21);hook(linen,6,17,20,44,30,50,12+9*t);
}
function smith(d:Brush){
  const {pair,oval,p,l,cord,fleck}=d;
  citizen(d,{cloth:'#ab6142',skin:amber,hair:inkhair,mane:'curl',beard:true,width:1.2,cuffs:iron,
    back:()=>{apron(d,oak);pair(()=>fleck(bronze,-61,12,4))},
    hold:s=>{
      if(s>0){
        cord(nut,8,-28,0,42,0);
        p(iron,29,-23,52,-23,56,-15,53,20,28,20,26,-18);
        p(silver,28,-22,53,-22,56,-13,28,-13);l(silver,4,31,15,50,15);
      }else{
        for(const j of [-1,1])cord(silver,4,-22,j*8,18,-3*j,36,-10*j,47,-4*j);
        fleck(bronze,14,0,4);oval('#ff7439',44,0,8,4);
      }
    }});
}
function innkeep(d:Brush){
  const {bone,gold,pair,e,oval,ring,b,l,fleck}=d;
  citizen(d,{cloth:'#99483d',skin:peach,hair:'#e1b479',mane:'bun',skirt:'#853c42',stride:7,
    back:()=>apron(d,linen),headwear:()=>{
      pair(()=>b(river,-36,0,-50,21,-30,29,-25,6));fleck(gold,-32,0,6);
    },hold:s=>{
      if(s<0){b(linen,-6,-6,-26,-9,-18,21,-3,24,9,3);return}
      oval(oak,25,3,45,24);ring(bronze,3,25,3,40,20);
      oval('#e19946',8,2,14,17,-.51);
      for(let i=0;i<3;i++)l(linen,3,0,-4+6*i,12,-8+6*i);
      ring(linen,4,54,4,7);oval(linen,40,0,13);e('#824327',40,0,9);fleck(bone,36,-5,4);
    }});
}
function quarter(d:Brush){
  const {gold,at,ring,b,l,cord,fleck}=d;
  citizen(d,{cloth:'#73618e',skin:amber,hair:'#928580',glasses:true,skirt:'#564965',
    back:()=>{apron(d,'#8171a6');l(gold,4,-59,-20,-57,17)},
    headwear:()=>{b('#65547d',-41,-19,-8,-32,7,-21,5,25,-20,30,-44,14);l('#b29ccb',4,3,-20,-1,19)},
    hold:s=>{
      if(s>0)at(17,1,-.12,()=>ledger(d,'#61384b'),1.1);
      else{cord(oak,6,-109,0,43,0);ring(bronze,6,46,0,11);fleck('#d7f7fe',46,0,7)}
    }});
}
function oracle(d:Brush){
  const {t,gold,pair,ring,b,l,cord,hook,fleck,gem,halo}=d;
  citizen(d,{cloth:'#aa8ace',skin:amber,hair:'#f6deb9',mane:'loose',skirt:'#725293',stride:7,
    back:()=>{pair(s=>{hook('#e2c2e4',9,-16,14,-66,47,-115,41+t*s*14);gem(gold,-69,13,8)})},
    headwear:()=>{pair(()=>b('#9a71bb',12,27,-9,38,-58,0,-27,-9,-2,12));l(gold,4,7,-23,-23,0,7,23);gem(linen,1,0,8)},
    hold:s=>{
      if(s>0){
        cord('#9a738b',6,-121,0,40,0);
        ring(gold,6,57,0,20,20,0,.84,5.44);
        halo(linen,59,0,27);fleck('#fff1bc',61,0,9);
      }else{halo('#cbb7ff',18,0,22);gem(linen,18,0,14,.3+.36*t)}
    }});
}
function tracker(d:Brush){
  const {gold,e,ring,p,b,l,hook,gem}=d;
  citizen(d,{cloth:'#647846',skin:peach,hair:oak,stride:14,
    back:()=>{l(oak,10,-59,27,-21,-32);roll(d,'#c4a578')},
    headwear:()=>{
      b('#4a613e',-44,0,-23,-36,9,-32,11,29,-17,36);
      l('#a8ac60',7,7,-28,0,0,8,26);hook('#d8b978',8,-12,-24,-31,-36,-54,-34);
    },
    hold:s=>{
      if(s<0){l(oak,6,-17,0,18,0);ring(gold,3,23,0,11);gem('#b94c35',23,0,9,.63)}
      else{p(linen,-5,-12,13,-19,22,-12,39,-17,43,13,23,17,9,11,-8,17);
        l('#ae6342',3,4,8,15,-3,23,5,33,-8);e('#5c7944',33,-7,4)}
    }});
}
function soraya(d:Brush){
  const {gold,pair,oval,p,l,gem}=d;
  citizen(d,{cloth:'#d58a3d',skin:amber,hair:inkhair,mane:'braid',back:()=>{
    p(oak,-85,-32,-28,-32,-28,32,-85,32);roll(d,'#e1b66d');
    pair(()=>oval('#93552e',-47,39,14,12));
  },headwear:()=>{
    oval('#a9482d',-14,0,28,33);l('#e49948',7,-30,-24,-13,-9,3,27);
    l('#733246',5,-27,29,-13,12,1,-20);gem(gold,3,0,10);
  },hold:s=>{
    if(s>0)rope(d);
    else{oval('#80462b',-6,0,21,16);l(gold,4,4,-11,11,7)}
  }});
}
study('townsfolk_smith','Townsfolk','Brandt at the forge','leather apron and glowing tongs',20,smith,'mallet and tongs');
study('townsfolk_innkeep','Townsfolk','Mireille at the bar','blue bow and supper tray',18,innkeep,'tray and cloth');
study('townsfolk_questgiver','Townsfolk','Aldric at his desk','lenses and an open ledger',18,quarter,'staff and ledger');
study('townsfolk_oracle','Townsfolk','veiled oracle','a crescent of warm gold',19,oracle,'moon staff');
study('townsfolk_tracker','Townsfolk','Weslan on the trail','field map and a feathered cap',18,tracker,'map and compass');
study('townsfolk_caravanner','Townsfolk','Soraya on the road','knotted head wrap and tack',19,soraya,'rope and pouch');
