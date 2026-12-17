import {study} from './passTwentyOne';
import type {Brush} from './portraitInk';

const dusk='#252234',mid='#3e405b',white='#e3eeed',teal='#487e95',brass='#d9a551';
function magpie(d:Brush,role:'thief'|'duelist'|'king'){
  const {t,pair,p,at,hook,l,cord,oval,fleck,ring,gem}=d;
  const king=role==='king',blade=role==='duelist';
  // The king displays spoils in the spread of his tail.
  for(let j=king?-3:-1;j<=(king?3:1);j++){
    const x=(king?-135:blade?-89:-140)+Math.abs(j)*(king?16:8),y=j*(king?31:14)+10*t;
    hook(j%2?teal:mid,king?26:16,-23,j*4,x*.67,j*13,x,y);
    if(king)fleck(j%2?brass:white,x,y,6);
    else if(!blade)hook(white,8,x+28,y*.81,x+17,y*.97,x,y);
  }
  pair(s=>{
    const x=53+13*t*s,y=king?80:62;
    at(0,20,-.14*t,()=>{
      const span=king?114:blade?75:94;
      p(dusk,23,0,-5,span-21,-62,span,-35,39,-57,15);
      for(let j=0;j<3;j++)hook(j===0?mid:dusk,17,9-j*14,17,-7-j*13,span-11,-51-j*16,span-12*j);
      hook(white,14,13,16,4,46,-51,span-20);
    });
    cord(mid,11,17,26,21,y-14,x,y);
    for(let j=-1;j<=1;j++)hook(brass,5,x-4,y+j*4,x+19,y+10*j,x+23,y+7*j-4);
    if(blade){
      hook(white,12,x+5,y,99,y+12,131+9*t*s,y-23);
      l(brass,6,x+8,y-13,x+4,y+14);
    }else if(!king&&s===1)ring(brass,5,x+19,y+4,11);
  });
  oval(dusk,-5,0,58,29);hook(teal,11,8,0,-38,8,-79,0);
  pair(()=>hook(white,16,26,14,-4,43,-38,20));
  if(king){
    pair(()=>l(brass,4,24,26,13,36,-12,24,-22,8));
    gem('#6edacc',-20,0,14);
  }
  at(46+6*t,0,.09*t,()=>{
    oval('#343249',0,0,32,25);
    pair(()=>{fleck(white,17,15,7);hook(dusk,9,8,16,-16,39,-43,24)});
    p(king?brass:'#a9b8cc',22,-9,74,0,21,10);
    l(white,3,28,-5,54,-1);
  });
}
function thief(d:Brush){magpie(d,'thief')}
function duelist(d:Brush){magpie(d,'duelist')}
function king(d:Brush){magpie(d,'king')}
study('magpie_snatch','Magpie','ring thief','a long white tipped tail and one stolen ring',15,thief);
study('magpie_shrikeblade','Magpie','shrikeblade','short swept wings and two curved blades',19,duelist);
study('the_magpie_king','Magpie','magpie lord','a gilt beak and a wide fan of stolen jewels',29,king);
