import {study} from './passFourteen';
import type {Brush} from './portraitInk';
import {lamp} from './evensong';

const mint='#b4f6e8',slate='#555a78',pale='#aab3cc',ink='#242538',ice='#8cdde4';
function delver(d:Brush){
  const {t,glow,at,pair,oval,p,l,cord,fleck,halo}=d;
  const sea='#479894',pack='#805b3e';
  pair(s=>{
    oval(pack,-34,20,36,13,.25);
    cord(sea,21,-21,39,2,53,34+5*s*t,58);
    oval('#75c6b9',-5,39,28,22,.27);
    oval(pack,34+5*s*t,58,12);
  });
  p(pack,-92,-38,-28,-40,-22,41,-90,39);
  p('#bc9260',-84,-30,-46,-32,-42,31,-84,30);
  l(sea,12,-65,-36,-66,36);
  for(const j of [-1,1])l('#593d32',5,-90,j*26,-30,j*26);
  oval('#e8b687',31,0,29,31);pair(()=>fleck(ink,49,11,4));
  oval(slate,10,0,41,39);
  oval('#94acb6',7,0,37,38);
  l('#ccdde0',6,-23,0,42,0);
  fleck('#fff6bc',43,0,10);halo(glow,43,0,21);
  at(36+5*t,59,.24*t,()=>lamp(d,32,0,'#ffbe66',1.05));
}
function crawl(d:Brush){
  const {t,bone,pair,oval,b,cord,hook,fleck}=d;
  pair(s=>{
    for(let j=-1;j<=1;j++){
      const x=36*j+t*s*(j===0?-9:9);
      cord(slate,8,25*j,16,x,56,x+j*29,79);
      hook(mint,5,x+j*29,79,x+j*30,92,x+j*36+12,93);
    }
    cord(pale,11,28,18,71,40,89,27+6*t);
    hook(bone,9,87,30+6*t,101,18,91,4+4*t);
  });
  oval(slate,-23,0,60,52);
  for(let j=0;j<3;j++){
    const x=-66+j*27,h=31+8*j;
    b(j===1?'#889bb9':pale,x-22,0,x,-h,x+27,-h,x+3,0,x+27,h,x,h);
  }
  oval(pale,33,0,36,34);
  pair(()=>{fleck(ink,46,22,10);fleck(mint,50,22,5)});
}
function lurking(d:Brush){
  const {t,bone,at,pair,p,b,hook,fleck}=d;
  at(-46,0,t*.22,()=>{
    b(slate,29,-29,-32,-25,-112,18,-154,-32,-130,45,-59,41,-12,20,22,23);
    hook(pale,9,-4,-11,-54,-4,-86,13);
  });
  pair(()=>{
    p(slate,18,10,-32,72+t*9,-46,52,-92,55,-34,5);
    hook(ice,5,-4,30,-41,38,-65,45);
  });
  b(slate,-80,4,-14,-58,62,-50,100,-30,100,32,51,49,-8,59);
  pair(()=>{
    hook(pale,13,62,28,-6,28,-69,3);
    for(let j=0;j<3;j++)fleck(mint,52-j*19,34+j,4-j*.6);
  });
  p(ink,71,-31,95,-26,106,0,96,30,70,31,81,0);
  for(let j=-2;j<=2;j++)hook(bone,5,78-2*j*j,12*j,83,12*j,90+t*6,10*j-3);
  hook(pale,10,96,-26,112,0,95,29);
}
function seer(d:Brush){
  const {t,bone,at,pair,e,oval,p,hook}=d;
  pair(s=>{
    for(let i=0;i<4;i++){
      const x=-136+i*21,y=18+i*19;
      hook(i%2?ice:mint,18,-10,10,-63+i*8,31,x+s*t*9,y+s*t*14);
    }
    hook(slate,8,12,11,-58,64,-68,94+8*t);
    hook(pale,16,2,22,-19,61,3,77);
  });
  oval(slate,-17,0,56,53);
  pair(()=>{p(pale,-31,8,-66,29,-15,47,20,29,3,12);p(ice,-66,29,-24,19,-15,47)});
  at(27+8*t,0,.12*t,()=>{
    oval('#7484a6',0,0,51,48);
    e(ink,15,0,36,39);e(mint,24,0,23,31);
    e(ink,27,0,7+3*t,23,-.12);e('#fffcd7',33,-11,4);
    pair(()=>hook(bone,10,27,34,53,34,70,20));
  });
}
function brute(d:Brush){
  const {t,bone,at,pair,oval,p,b,l,cord,hook,fleck}=d;
  pair(s=>{
    const x=49+19*s*t;
    oval(slate,-50,34,34,18,.38);
    cord(slate,36,-16,32,-38,75,x,74);
    oval(pale,-28,55,44,32,.56);
    for(let i=0;i<3;i++)p(i===1?mint:ice,-26-i*13,45,-35-i*12,73,-51-i*13,89-8*i);
    oval('#7c819e',x,75,34,27);
    for(let i=-1;i<=1;i++)hook(bone,11,x+16,72+13*i,x+37,72+15*i,x+43,65+13*i);
  });
  b('#8189a8',-93,0,-68,-52,9,-49,43,0,15,44,-68,55);
  for(let i=-1;i<=1;i++)p(ice,-80+i*i*11,24*i,-58,24*i-11,-33,24*i+7);
  at(31+t*8,0,.14*t,()=>{
    p(pale,-33,4,-25,-34,20,-43,48,-21,51,28,18,38,-23,34);
    pair(()=>{
      p(slate,-13,22,25,30,42,13,13,11);
      fleck(mint,25,18,6);
      hook(bone,11,33,28,64,45,72,19);
    });
    p(ink,26,0,46,-8,51,0,46,8);
    l(slate,5,-5,-7,16,1,-3,9);
  });
}
study('descent_delver','Upright','the Delver','brass pack, miner’s lamp and teal coat',15,delver);
study('depthkin_crawler','Arthropod','cave crawler','pale plates and hooked legs',16,crawl);
study('depthkin_lurker','Beast','blind lurker','curled tail and pin teeth',22,lurking);
study('depthkin_seer','Spirit','cave oracle','opal pupil and streaming cilia',19,seer);
study('depthkin_brute','Upright','cavern brute','crystal shoulders and open tusks',29,brute);
