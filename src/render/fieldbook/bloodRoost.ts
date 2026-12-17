import {study} from './passTwenty';
import type {Brush} from './portraitInk';

const red='#ab4442',rust='#df7451',maroon='#6c2b38';
function flight(d:Brush,hawk:boolean){
  const {t,at,pair,p,hook,oval,b,fleck,gold,bone}=d;
  pair(()=>at(-6,18,.22*t,()=>{
    const n=hawk?6:5;
    for(let j=0;j<n;j++){
      const x=hawk?21-j*15:9-j*11,y=hawk?131-j*13:111-j*17;
      if(hawk)p(j%2?maroon:red,x+8,2,x+8,y*.66,x-44,y,x-34,y*.65,x-22,5);
      else hook(j%2?maroon:red,16,x+9,2,x-14,y*.8,x-95,y);
    }
    b(hawk?maroon:rust,28,-5,38,40,-4,89,-61,48,-29,2);
    for(let j=0;j<3;j++)hook(hawk?red:'#f19160',13,18-j*13,8,-1-j*13,58,-35-j*13,64-j*11);
  },1,1-.14*t));
  if(hawk)for(let i=-2;i<=2;i++)p(i%2?maroon:red,-26,0,-104,i*15-9,-121,i*17+9);
  else pair(()=>hook(gold,6,-13,8,-57,47,-75,26));
  oval(hawk?maroon:red,-3,0,62,28);
  hook(hawk?red:rust,18,24,1,-18,4,-83,0);
  oval(hawk?red:rust,48,0,32,25);
  pair(()=>{fleck(hawk?gold:'#fff088',61,14,7);hook(maroon,11,59,17,42,23,17,19)});
  if(hawk)hook(bone,21,70,-3,115,-2,91,13);
  else p(gold,68,-9,102,0,68,10);
}
function nest(d:Brush){
  const {t,at,oval,e,cord,hook,bone}=d;
  e('#4c2e27',0,0,83,77,0,4);
  for(let i=0;i<24;i++)at(0,0,i*2.4,()=>{
    const r=58+i%4*7;
    cord(i%2?'#b27849':'#754530',7,r,-56,r-10,8,r+7,60+i%3*8);
    if(i%3===0)hook(red,11,r,-16,r+11,21,r-6,60);
  });
  for(const [x,y,a] of [[-24,-18,-.8],[19,-14,.54],[4,27,-.22]])
    at(x,y,a+t*.12,()=>{
      oval(bone,0,0,28,19);
      for(let i=0;i<4;i++)e('#bd8359',-15+i*7,i%2?6:-4,2+i%2);
    });
  hook(maroon,14,-71,42,-26,76,49,56+9*t);
}
function bloodwing(d:Brush){flight(d,false)}
function hawk(d:Brush){flight(d,true)}
study('bloodwing','Wild','needle wing','a gold bill and swept copper pinions',13,bloodwing);
study('bloodwing_nest','Fixture','twig bowl','three speckled eggs in a ring of scarlet quills',21,nest);
study('gore_hawk','Wild','forked raptor','a hooked ivory beak and long wine primaries',20,hawk);
