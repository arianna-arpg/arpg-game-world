import {study} from './passTwenty';
import type {Brush} from './portraitInk';
import {cowl} from './wickRoad';

const bruise='#332c43',iron='#565167',brass='#b59056',wax='#fff2c4';
function shepherd(d:Brush){
  const {t,pair,p,cord,oval,ring,hook,e,gold}=d;
  p(bruise,17,-53,-94,-59,-75,-22,-115,7,-87,56,14,53);
  pair(s=>{
    cord(iron,19,18,30,-5,74,50+t*s*9,69);
    oval(bruise,50+t*s*9,69,13);
    hook('#998584',8,-22,24,-63,27,-102,50);
  });
  for(let i=0;i<3;i++)hook('#a48889',7,-67+15*i,-53,-46+15*i,1,-67+15*i,54);
  cowl(d,30,0,1.14);
  d.at(49+9*t,69,-.06+.09*t,()=>{
    cord('#876240',8,-141,0,36,0);
    ring(gold,7,36,-16,17,18,-.22,.9,5.97);
    e(wax,41,-17,6);
  });
  ring('#7e6c8d',5,51,-67,20,17,t);
  ring('#b9a6c7',3,51,-67,7,17,t);
}
function crow(d:Brush){
  const {t,pair,at,oval,hook,p,fleck,gold}=d;
  pair(()=>at(0,16,.23*t,()=>{
    p('#2b283a',35,-12,32,51,-6,99,-49,47,-59,2);
    for(let i=0;i<6;i++)hook(i%2?'#443b59':'#322e45',16,13-i*10,21,8-i*17,90-i*6,-16-i*18,126-12*i);
    hook('#665e89',9,21,5,39,62,-11,97);
  },1,.91+.22*t));
  p('#211e30',-19,0,-122,-34,-112,0,-122,34);
  oval('#39354c',1,0,66,24);
  hook('#666184',8,-1,0,-49,2,-103,-5);
  oval('#292637',58,0,32,25);
  p('#766877',75,-9,126,0,75,11);
  pair(()=>fleck(gold,70,14,6));
}
function hag(d:Brush){
  const {t,pair,at,b,hook,oval,cord,e,l,dark,bone}=d;
  b('#636543',-114,-35,-44,-58,34,-42,31,49,-67,58);
  pair(s=>{
    hook('#ada96a',9,-9,32,-33,51,-107,34);
    cord('#72734b',16,10,26,-8,68,43+s*11*t,66);
    oval('#aa996e',43+s*11*t,66,11);
  });
  at(44+11*t,66,-.17+.1*t,()=>{
    cord('#8a613b',9,-132,0,38,0);oval(bone,48,0,20,15);
    pair(()=>e(dark,52,7,6,4));l(dark,4,64,0,69,0);
  });
  hook('#90924e',8,-79,34,-38,11,-28,-34);
  for(let j=0;j<3;j++)l('#cdc187',4,-83+11*j,22,-69+11*j,28);
  b('#818052',-57,8,2,-56,49,-48,85,2,35,51,-13,40);
  b('#ac9a6c',13,-14,49,-29,74,-18,76,20,43,28);
  pair(()=>{
    e(dark,51,14,9,6);e('#f3e277',54,14,4);
    for(let j=0;j<3;j++)hook(j%2?'#b5aa91':'#d5c9aa',6,36,26+j*4,-11,59,-53,42+j*7+10*t);
  });
  hook('#c6ab77',13,55,0,117,0,91,15+5*t);
}
function hollow(d:Brush){
  const {t,at,halo,ring,e,p,hook,l,dark}=d;
  const copper='#b76130',light='#f9a94d';
  halo(light,0,0,114);
  ring(brass,7,-63,0,38,43);
  at(0,0,t*.12,()=>{
    ring(copper,5,1,0,82,56,.55);ring(copper,5,1,0,82,56,-.55);
    p(copper,-68,-33,42,-45,74,0,42,45,-68,33);
    p(light,-41,-30,30,-34,58,0,30,34,-41,30);
    halo('#ffe588',2,0,65);
    hook(wax,33,28,0,-15,-8,-53,9+18*t);
    d.pair(()=>{e(dark,29,13,7,5,-.34);l('#e29649',6,-49,28,32,34)});
    l(copper,9,-50,33,-50,-33);
  });
}
function rider(d:Brush){
  const {t,pair,hook,cord,b,p,e,oval,l}=d;
  for(let i=-1;i<=1;i++)hook(bruise,23,-67,10*i,-123,23*i,-151,30*i+t*22);
  oval('#4b4152',-22,0,80,34);
  pair(s=>{
    cord(iron,13,-43,23,-79+s*t*13,39,-99+s*t*12,38);
    cord(iron,12,28,17,64+s*t*17,39,86+s*t*19,33);
    p(bruise,46,7,64,27,58,7);
  });
  b(iron,8,0,62,-24,126,-14,126,15,69,21);
  pair(s=>{
    hook('#888097',10,49,13,66,41,32,25);
    p('#888097',78,12,55,31,60,11);
    oval('#756477',87+s*t*19,34,9,6);
    hook('#755c77',10,11,17,-49,44,-93,27+9*s*t);
  });
  oval('#302639',119,0,10,14);
  pair(()=>{e('#c5cfff',87,12,5);hook('#b1a489',4,113,14,87,26,10,34)});
  p('#302839',-1,0,-22,41,-108,28,-79,0,-97,-40,-13,-37);
  cowl(d,3,1,.78);
  cord('#80604e',7,-99,-46,-6,-52,84+12*t,-61);
  hook('#c3c6cf',14,84+12*t,-61,52,-118,-21,-98);
  cord('#695d79',10,-2,-20,-7,-52);oval(brass,-7,-52,9);
  l(brass,8,-21,-50,-3,-53);
}
study('hollow_shepherd','Gloamborn','shepherd of shades','a bone binding and an empty spirit cage',27,shepherd);
study('carrion_crow','Wild','black corvid','a long straight bill and splayed flight feathers',12,crow);
study('grave_hag','Undead','grave crone','a hooked nose under a mossy hood and a skull staff',20,hag);
study('hollow_lantern','Undead','living lantern','two copper guards enclose a watchful flame',17,hollow);
study('dusk_rider','Undead','mounted reaper','a split riding cloak and a scythe beside the horse',29,rider);
