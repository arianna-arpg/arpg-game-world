import {study} from './passFifteen';
import type {Brush} from './portraitInk';

const nut='#704433',oat='#d7a766',coffee='#493036',pelt='#986340',hoof='#382832';
function gait(d:Brush,heavy:boolean){
  const {t,pair,oval,b,l,cord}=d;
  pair(s=>{
    for(const j of [-1,1]){
      const x=j*52-14+12*t*s*j,y=heavy?52:48;
      cord(nut,heavy?27:22,j*43-9,18,x,y);
      oval(heavy?'#946340':pelt,x,y-5,heavy?24:20,16);
      b(hoof,x-4,y+8,x-4,y-5,x+21,y-9,x+28,y,x+21,y+12);
      l(oat,3,x+20,y+1,x+26,y+1);
    }
  });
}
function ox(d:Brush){
  const {t,dark,bone,at,pair,e,oval,p,b,cord,hook,fleck}=d;
  const y=19+28*t;
  cord(nut,6,-60,0,-115,-16,-131,y);
  hook(coffee,15,-124,y,-136,y+8,-143,y+20);
  gait(d,false);
  oval(pelt,-43,0,62,45);hook(oat,11,-80,22,-98,-13,-62,-35);
  b(coffee,-69,0,-29,-63,24,-71,62,0,24,71,-29,63);
  pair(()=>{
    for(let j=0;j<4;j++){
      const x=-18+18*j;
      p(j%2?nut:'#885136',x+8,6,x+15,44,x-27,69-j*2,x-20,51,x-46,59,x-14,21);
      hook(oat,6,x+7,22,x-6,50,x-32,56);
    }
    hook(nut,20,33,18,31,59,13,80);
  });
  for(let i=0;i<3;i++)pair(()=>{
    const x=30-23*i;
    hook(i===1?'#b17949':'#915733',24,x,6,x-22,28,x-58,16);
    hook(oat,6,x,0,x-18,16,x-40,17);
  });
  at(51+4*t,0,.1*t,()=>{
    pair(()=>{
      hook('#c4a273',26,5,23,10,96,78,80);
      hook(bone,20,7,27,15,94,78,80);
      hook(coffee,16,30,76,54,86,78,80);
    });
    b('#825033',-45,0,0,-41,37,-26,68,0,37,26,0,41);
    pair(()=>{
      fleck(dark,24,22,6);
      hook(oat,10,17,16,-8,36,-36,21);
    });
    p(pelt,-43,0,-8,-26,18,-14,8,-11,29,0,9,6,16,18,-7,24);
    hook(oat,9,-9,-2,9,-6,25,0);
    oval(coffee,51,0,17,22);
    pair(()=>e('#1f1821',56,11,6,4));
  });
}
function strider(d:Brush){
  const {t,dark,at,pair,oval,p,b,l,cord,hook,fleck}=d;
  const tawny='#c38c43',wheat='#ebc672',mane='#f7e5b6';
  hook(tawny,11,-40,0,-101,-29,-144,8+20*t);
  pair(s=>{
    for(const j of [-1,1]){
      const ahead=j>0,k=j*s*t,x=j*47-11,u=x+(ahead?27:-35)+13*k,v=u+(ahead?-23:30)+15*k,y=ahead?86:98;
      cord(tawny,12,x,11,u,55);
      cord(wheat,7,u,55,v,y);
      oval(wheat,u,55,8,7);hook(nut,10,u,55,u-17,59,u-20,67);
      hook(nut,12,v,y,v+11,y+8,v+25,y+7);
      hook(wheat,6,v,y,v+9,y-11,v+15,y-12);
    }
  });
  b(tawny,-89,0,-50,-35,-6,-16,38,-31,78,0,37,31,-15,17,-47,32);
  l(wheat,11,-69,1,-10,-6,11,1);
  pair(()=>{
    p(mane,44,1,29,27,-18,49,-6,30,-37,33,-6,9);
    hook(oat,6,33,18,14,16,-7,35);
  });
  at(56,0,.14*t,()=>{
    pair(()=>hook(mane,15,7,12,-7,49,-41,62));
    p(wheat,-27,0,-9,-27,23,-19,63,0,21,19,-13,24);
    pair(()=>{p(nut,-8,17,17,8,29,9,9,19);fleck(dark,14,13,5)});
    p(coffee,39,-6,67,0,39,6);hook(mane,6,26,0,3,-5,-15,0);
  });
}
function tusker(d:Brush){
  const {t,dark,bone,at,pair,e,oval,ring,p,b,l,cord,hook,fleck}=d;
  cord(nut,6,-77,0,-115,-14,-120,15+14*t);
  ring('#b07a53',5,-113,16+14*t,9);
  gait(d,true);
  oval('#825332',-27,0,87,57);
  pair(()=>{
    hook('#b78150',13,17,28,-33,68,-86,26);
    hook('#603936',20,-19,4,-56,18,-92,8);
  });
  for(let i=0;i<4;i++)p(coffee,6-i*17,-12,18-i*17,0,6-i*17,13,-25-i*17,0);
  at(43+t*6,0,.12*t,()=>{
    pair(()=>{
      p(nut,18,9,-34,23,-46,60,-18,51,0,43);
      p('#c5825a',-9,24,-37,51,-15,41);
      hook(bone,20,42,17,57,73,105,32);
      hook(oat,6,45,25,59,65,90,42);
    });
    b('#98603a',-33,-8,-11,-42,22,-45,62,-24,63,24,22,45,-11,42);
    pair(()=>{
      e(dark,27,26,9,6,-.57);fleck('#ebae63',29,25,3);
      hook(oat,7,20,18,-14,20,-28,8);
    });
    b('#b57748',12,-5,43,-15,72,-23,74,23,43,15,12,5);
    oval('#6b3831',70,0,16,22);pair(()=>e(dark,73,10,7,4,.2));
    for(const x of [34,44,54])l(nut,3,x,-9,x-5,0,x,9);
  });
}
study('migration_aurochs','Beast','plains aurochs','shaggy mantle and dark-tipped horns',31,ox);
study('migration_strider','Beast','steppe strider','forked crest and alternating stilt legs',20,strider);
study('migration_tusker','Beast','great tusker','bristled ridge and forward-curling ivory',38,tusker);
