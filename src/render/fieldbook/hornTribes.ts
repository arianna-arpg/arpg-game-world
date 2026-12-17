import {study} from './passNineteen';
import type {Brush} from './portraitInk';

const pelt='#a56538',hide='#633e31',wool='#dcac66',flint='#494048',rust='#b33826',milk='#ffe7be',brass='#bc8543';
export function curl(d:Brush,x:number,y:number,k:number){
  const {bone,at,l,cord,hook}=d;
  at(x,y,0,()=>{
    cord(bone,12,11,0,-11,4,-21,24,-8,40,17,40,28,26,17,17);
    hook(milk,10,18,18,6,9,-1,25);
    l('#b99769',3,-13,4,-9,15);
    l('#b99769',3,-23,24,-11,24);
    l('#b99769',3,0,34,0,45);
  },k);
}
function call(d:Brush,x:number,y:number,a:number,k:number){
  const {dark,bone,at,e,oval,b,l}=d;
  at(x,y,a,()=>{
    b(brass,-5,-3,34,-11,60,-43,78,-8,47,8,19,8,-5,4);
    l(bone,4,1,-3,39,-10,57,-29);
    oval(brass,70,-25,13,23,-.53);
    e(dark,73,-26,8,18,-.53);
    l(milk,4,39,-18,47,-1);
  },k);
}
// The same overhead skull and muzzle serve the foot soldiers and riders.
export function ramFace(d:Brush,fur:string,horns:()=>void,brow=wool,paint=false){
  const {pair,b,p,dark,e,glow,hook}=d;
  b(fur,-37,0,-13,-34,25,-25,52,-13,52,13,25,25,-13,34);
  pair(()=>{
    p(fur,13,14,-22,21,-35,36,-1,34);
    horns();
    e(dark,23,16,8,5,-.44);e(glow,26,15,4.8,2.5);
    hook(brow,7,26,9,9,4,-11,15);
  });
  b(wool,16,0,36,-12,54,-11,62,0,54,11,36,12);
  b(dark,46,-9,63,-7,62,8,46,9);
  if(paint)hook(rust,10,-16,-5,6,0,35,1);
}
function herd(d:Brush,n:number){
  const {t,dark,bone,gold,glow,at,pair,oval,p,l,cord,hook,fleck}=d;
  const rush=n===0,bow=n===1,rite=n===2,cut=n===3,khan=n===4,song=n===5;
  const fur=rite?wool:cut?hide:pelt;
  pair(s=>{
    const step=-65+t*15*s,y=bow?59:66,x=(rush?25:45)+t*12*s;
    cord(hide,16,-14,17,step,28);
    oval(fur,step,28,19,14);
    for(let j=0;j<2;j++)p(dark,step-7,19+j*10,step-25,18+j*11,step-22,27+j*10,step-7,28+j*10);
    cord(fur,khan?24:16,3,21,-17,y,x,y);
    oval(hide,x,y,14,11);
    if(khan||song||rite){
      p(khan?rust:rite?'#79542e':'#3f6360',24,14,-22,57,-93,58+t*s*8,-66,36,-115,22+8*t*s,-75,0);
      hook(khan?gold:wool,8,10,28,-39,43,-97,26+8*t*s);
    }
    if(cut){
      at(x,y,-.07+.24*t*s,()=>{
        p(flint,-4,6,45,15,68,-7,31,-2,3,-6);
        hook(bone,7,13,8,51,14,69,-7);
        l(gold,6,3,-14,3,14);
      });
    }
    if(rush)for(let j=0;j<3;j++)l(bone,4,x+7,y-6+j*6,x+15,y-5+j*6);
  });
  oval(hide,-14,0,51,khan?49:40);
  oval(fur,-9,0,47,34);
  if(bow){
    cord(hide,22,-52,-26,-9,32);
    for(let j=0;j<3;j++)hook(bone,7,-47+j*4,-19,-72+j*7,-30,-83+j*7,-51);
    const u=103+6*t;
    cord(brass,7,41-12*t,-59,u,-58,u,53,42+12*t,59);
    l(bone,2,41-12*t,-59,27,0,42+12*t,59);
    l(bone,4,46,0,120,0);p(flint,109,-6,130,0,109,7);
  }
  if(khan){
    cord(hide,10,-76,-72,90,-72);
    p(flint,62,-70,59,-111,94,-101,108,-67,71,-44);
    hook(bone,8,60,-110,101,-109,108,-66);l(gold,5,67,-84,71,-62);
  }
  if(rite){
    const x=48-11*t;
    cord(hide,8,-68,-68,x,-68);
    l(gold,4,x,-69,x+32,-84,x+52,-62);
    oval(brass,x+48,-67,18,22);
    for(let i=-1;i<=1;i++)l(glow,4,x+42,-68+8*i,x+54,-68+8*i);
    for(let j=0;j<3;j++)fleck('#f68a3d',x+25-j*19,-91-5*t*j,5-j);
  }
  pair(()=>{
    for(let j=0;j<(khan?5:3);j++){
      const u=(khan?-94:-57)+j*9;
      p(j%2?hide:fur,22,0,23,21+7*j,u,7+11*j,-21,4);
      hook(j%2?brass:wool,6,5,6+6*j,-35,13+5*j,u,7+11*j);
    }
  });
  if(song||khan)call(d,40+t*5,56,.19*t,khan?.95:1.2);
  at(21+(rush?12:4)*t,0,t*.05,()=>{
    ramFace(d,fur,()=>{
      if(rush){
        cord(bone,14,0,19,-11,46,23,57,47,43);
        hook(milk,14,43,45,68,34,94,19+6*t);
        l(brass,4,17,48,11,60);
      }else curl(d,-5,22,khan?1.08:cut?.59:.79);
    },khan?rust:wool,rush||cut||khan);
  },bow?.85:1);
}
study('beastkin_gorer','Beastkin','charging ram','forward goring hooks and a red brow',23,d=>herd(d,0));
study('beastkin_impaler','Beastkin','crag archer','a drawn bow and bone fletching',21,d=>herd(d,1));
study('beastkin_ritualist','Beastkin','weather keeper','smoking brass censer and a gold fleece',20,d=>herd(d,2));
study('beastkin_flayer','Beastkin','twin knife fighter','short curls above dark fur',21,d=>herd(d,3));
study('beastlord_khan','Beastkin','lord of the war camp','massive curling horns and a red mane',34,d=>herd(d,4));
study('beastkin_horncaller','Beastkin','cadence keeper','a long calling horn over green cloth',20,d=>herd(d,5));
