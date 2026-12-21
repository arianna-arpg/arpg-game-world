// Edition 37 village fittings. The canopy pass owns the moving upper parts.
import { Edges } from './edges.js';
import { Wild } from './wild.js';
const {sin,cos,PI}=Math,T=PI*2;
const {seed,rand}=Wild;
export function village(g,d){
  const {shape:P,oval:O,box:B,line:L,arc:A,at,wash:W,grad:G}=Edges.tools(g);
  const {kind:k,pos:{x,y},rot=0,radius:r}=d,n=rand(seed(x,y));
  const ink='#382838',pine='#865737',straw='#e8c074',bright='#ffe4a5',iron='#48434a';
  function plank(x,y,w,h){B(x,y,w,h,G(x,y,x+w,y+h,'#c4965d','#9e663d','#694736'),ink,.96);L(straw,.64,x+1,y+1,x+w-1,y+1)}
  function stone(x,y,w,h){B(x,y,w,h,G(x,y,x,y+h,'#b5a385','#82766a','#6b5a59'),ink,1);L('#e1cba1',.74,x+2,y+1,x+w-2,y+1)}
  function roof(y,w){
   P([-w,y,0,y-18,w,y,w-3,y+5,-w+3,y+5],pine,ink,1.2);
   for(let j=0;j<4;j++){
    const a=w*(1-j/4),b=y-j*4.5;
    P([-a,b+2,-a+w/4,b-4.5,a-w/4,b-4.5,a,b+2],G(-a,b-5,a,b,'#c27848','#984632','#622f2f'),ink,.88);
    for(let i=-a+6;i<a-2;i+=6)L('#602d31',.85,i,b+1,i*.84,b-3);
    L('#e6aa60',.69,-a,b+1,0,b+1)
   }
  }
  W(x+.31*r,y+.39*r,1.24*r,.84*r,'#19112594',.27);
  at(x,y,/^(windmill|street_lamp|well|lantern_post)$/.test(k)?0:rot||0,()=>{
   const units=k==='windmill'?29:38;
   g.scale(r/units,r/units);
   if(k==='windmill'){
    O(1,16,32,13,'#3d2d2c9c');
    P([-23,17,-15,-23,15,-23,23,17,0,24],G(-21,0,22,0,'#9c7d61','#f4dbac','#c59869','#784c38'),ink,1.7);
    for(let i=0;i<4;i++)L('#50332998',1,-18-i,-10+i*8,0,-6+i*8,17+i,-10+i*8);
    plank(-6,3,11,18);B(-12,-14,6,9,ink);B(6,-14,6,9,ink);roof(-22,26)
   }else if(k==='firewood_pile'){
    for(let j=0;j<4;j++)for(let i=0;i<5-j;i++){
     const a=-26+12*i+6*j,b=20-11*j;plank(a,b-6,18,11);O(a,b,6,5.8,straw,pine,1.35);O(a,b,3,3,null,pine,1)
    }
   }else{
    stone(-10,3,20,12);plank(-4,-44,8,54);plank(-13,-43,31,4);L(iron,2,12,-41,12,-35);
    B(5,-34,14,18,'#ffbf59',ink,2);L(iron,1.4,12,-34,12,-16);P([1,-34,12,-43,23,-34],iron,ink,1);
    W(12,-25,31,32,'#ffbd517f')
   }
  })
}
export function sails(g,d,t){
 const {shape:P,line:L,oval:O}=Edges.tools(g);
 const h=t*.68,white='#fff1bd';
 g.translate(d.pos.x,d.pos.y);g.scale(d.radius/38,d.radius/38);
 g.translate(0,-22);g.rotate(h-.46);g.scale(1.68,1.46);
     for(let j=0;j<4;j++){
      g.rotate(PI*.5);
      P([12,0,44,0,42,10,16,7],'#f5e0ac','#6c4735',1.08);
      for(let i=15;i<44;i+=5)L('#ab7146',.9,i,0,i-1,7+.1*(i-15));
      L('#6f422d',3,0,-1,46,-1);L('#d59c5e',1,1,-2,46,-2)
     }
     O(0,0,5,5,'#be763e','#583733',1.28);O(-1,-1,2,2,white)
}
