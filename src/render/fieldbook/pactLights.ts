import {study} from './passEighteen';
import type {Brush} from './portraitInk';
import {paws} from './meadowFur';

const hot='#ff9c3f',milk='#ffefd2',lilac='#b886ed',violet='#744c99',mist='#a3eaff';
function core(d:Brush){
  const {t,glow,at,pair,e,oval,ring,hook,gem,halo}=d;
  pair(s=>{
    hook(hot,12,-11,12,-82,61,-114,52+t*17*s);
    hook(glow,6,-11,12,-82,44,-113,51+t*17*s);
  });
  halo(hot,0,0,103);
  ring(hot,8,0,0,56,77,-.47+t*.32);
  at(0,0,-.47+t*.32,()=>pair(()=>gem(milk,0,77,11)));
  oval(hot,1,0,52,52);e(glow,1,0,39+4*t);e(milk,6,-3,26+4*t);
  at(0,0,.44-t*.26,()=>{
    ring(glow,4,0,0,81,35,0,-.07,3.2);
  });
}
function fox(d:Brush){
  const {t,dark,glow,at,pair,e,oval,p,b,hook,fleck,gem}=d;
  at(-41,0,t*.29,()=>{
    b(violet,16,0,-41,-36,-105,-13,-117,49,-71,30,-28,39);
    hook(lilac,35,-12,4,-63,-15,-104,29);
    b(milk,-65,-12,-97,-15,-117,49,-92,33,-60,31,-77,19,-59,10,-78,6);
  });
  paws(d,violet,milk,.79,14);
  oval(violet,-5,0,63,34);
  hook(lilac,32,29,0,-12,-10,-61,2);
  pair(()=>{
    gem(milk,-18,22,5);
    p(lilac,40,11,-16,69,1,21,22,5);
    p(violet,32,19,-6,56,11,23);
    hook(milk,11,14,24,4,22,-21,33);
  });
  at(52,0,.11*t,()=>{
    b(lilac,-38,0,-25,-40,12,-34,53,0,12,34,-25,40);
    pair(()=>{
      hook(milk,13,34,5,15,26,-14,31);
      fleck(dark,15,14,6.5);
    });
    gem(glow,-3,0,8);e(dark,44,0,6);
  });
}
function spirit(d:Brush){
  const {t,pair,e,oval,ring,l,hook,fleck,halo}=d;
  halo(mist,9,0,92);
  pair(s=>{
    const y=35+23*t*s;
    hook(mist,14,-1,20,-66,-1,-114,y);
    l(milk,3,-4,17,-84,19,-119,y);
    fleck(mist,-82,y+8,4);
  });
  ring(mist,4,-5,0,36,76,t*.3);
  oval(mist,14,0,59,54);
  e('#ddf9ff',25,0,46,44);
  pair(()=>{
    fleck('#263749',50,18,9);e(milk,51,15,3);
    e('#edbcbd',35,28,5,3);
  });
  ring(milk,3,-5,0,36,76,t*.3,1.5,4.72);
}
study('flame_core','Summon','twin-tailed fire mote','a white heart inside two hoops',10,core);
study('arcane_familiar','Summon','companion fox','cream brush and amethyst ears',14,fox);
study('spirit_wisp','Summon','spirit of the frost','a pair of ink eyes and silk trails',11,spirit);
