import {study} from './passTwenty';
import type {Brush} from './portraitInk';
import {bundle} from './pumpkinPatch';

const sheet='#faf2da',fold='#c0b9c7',lavender='#93849f',ink='#302839',hair='#664f72';
function bound(d:Brush){
  const {t,pair,p,cord,l,oval,at,dark}=d;
  p('#684333',16,0,-66,-50,-63,-14,-106,0,-75,13,-74,44);
  pair(s=>{
    cord('#765031',11,0,1,6+s*t*13,99);
    bundle(d,5+s*13*t,89,1.53,.62);bundle(d,-76,17,2.84,.7);
    l('#cea560',7,-63,39,-32,0,9,-56);
    l('#dfbc84',5,9+s*7*t,66,-12+s*7*t,66);
  });
  at(39,0,-.18+.17*t,()=>{
    oval('#b58955',0,0,42,37);
    pair(()=>{l(ink,6,7,11,25,25);l(ink,6,5,25,23,12)});
    l(dark,4,32,-15,28,1,36,14);
    for(let i=-1;i<=1;i++)l(dark,3,27,8*i,37,8*i);
  });
}
function ghost(d:Brush){
  const {t,pair,b,hook,e,halo,wash}=d;
  halo('#c6c7f4',13,0,97);
  pair(s=>{
    b(fold,39,8,13,48,-25,88,-19,52,-66,73+s*11*t,-48,2);
    hook(sheet,22,4,32,-12,56,-31,72+s*12*t);
  });
  b(sheet,100,0,70,-57,16,-65,-47,-53,-102,-63+11*t,-66,-20,-113,7+15*t,-66,30,-95,65+9*t,-31,53,24,64,76,49);
  pair(s=>{
    wash('#d6ccca',-75,29,-11,55+s*9*t,39,32,-6,39,-76,19);
    e(ink,50+4*t,24,18,11,-.17);
    e('#191525',55+4*t,24,11,7);
  });
  wash('#e6ded7',-91,5+13*t,-51,-14,21,-4,-51,0);
}
function butler(d:Brush){
  const {t,pair,at,ring,p,cord,b,e,oval,hook,l,gold,halo}=d;
  p('#353248',24,-34,-95,-52,-68,0,-107,42,19,38);
  pair(s=>{
    cord(ink,17,18,31,-2,67,52+s*t*11,62);
    oval(sheet,52+s*t*11,62,11,8);
    hook('#6f6787',7,-6,23,-64,11,-91,41);
  });
  for(let j=0;j<7;j++)ring('#abb2ce',4,7-j*16,-21-j*6-j*1.7*t,14,7,.39);
  oval(lavender,23,0,37,48);
  oval(ink,28,0,35,41);
  b(sheet,11,-8,38,-33,71,-18,75,15,39,29,12,11);
  pair(()=>{e(ink,52,12,8,5);l(gold,3,7,30,20,42)});
  l(ink,4,65,-6,65,5);
  at(57+11*t,69,.09*t,()=>{
    oval(gold,3,2,17,22);l(gold,8,0,0,28,0);
    l(sheet,13,25,0,48,0);halo('#ff963a',57,0,38);
    hook('#ffad42',16,52,0,71,5,79,10*t);
    e(sheet,58,0,7,4);
  });
}
function lady(d:Brush){
  const {t,pair,b,cord,hook,oval,e,l,halo}=d;
  halo('#d6c2f5',-19,0,109);
  b(fold,33,0,-46,-65,-117,-59,-94,-30,-135,-3,-101,25,-112,58,-48,64);
  pair(s=>{
    hook(sheet,22,4,16,-51,12,-113,48+11*s*t);
    hook('#f9e8d9',9,-3,11,-42,22,-116,2+15*s*t);
    cord('#dfd5cc',15,9,33,-13,81,47+14*t*s,84);
    oval(sheet,47+14*t*s,84,11,8);
    for(let j=0;j<3;j++)hook(sheet,4,48+14*t*s,80+j*4,69+11*t*s,79+j*8,72+13*t*s,74+j*8);
    hook(hair,24,42,19,-18,76,-94,70+17*s*t);
    hook(lavender,7,27,27,-11,69,-83,69+15*s*t);
  });
  oval(hair,30,0,47,38);
  b(sheet,17,0,42,-33,73,-19,86,0,73,20,42,33);
  pair(()=>{
    e('#584055',57,15,9,6,-.28);l(lavender,3,54,14,36,10);
    for(let j=0;j<4;j++)oval(sheet,18-j*4,32-9*j,5);
  });
  e(ink,72,0,6,4+3*t);
}
study('bound_scarecrow','Carven','bound field doll','a crooked burlap head and knotted cross lashings',20,bound);
study('sheeted_haunt','Undead','sheet ghost','a loose ivory hem and two deep eye holes',18,ghost);
study('hollow_butler','Undead','manor servant','trailing collar chain, white gloves and a single candle',20,butler);
study('lady_of_the_house','Undead','lady in white','a pearl comb and two long currents of violet hair',23,lady);
