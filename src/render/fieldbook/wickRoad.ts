import {study} from './passTwenty';
import type {Brush} from './portraitInk';

const plum='#483343',trim='#aa805c',iron='#261e32',night='#3b3047';
export function lamp(d:Brush,x:number,y:number,a:number,size:number,hue:string){
  const {at,p,ring,halo,l,e,glow,t}=d;
  at(x,y,a,()=>{
    ring(trim,5,-24,0,14);
    p(iron,-16,-20,19,-15,20,16,-16,20,-27,0);
    halo(hue,1,0,57+9*t);
    p(hue,-12,-14,15,-11,15,12,-12,14);
    l(trim,4,-17,-19,-15,18);l('#fff6e0',3,-7,-7,7,-7);l(trim,4,19,-13,19,14);
    e(glow,1,0,9,5);
  },size);
}
function coach(d:Brush){
  const {t,pair,at,cord,b,e,p,oval,l,bone,dark}=d;
  pair(s=>{
    cord(trim,6,-74,53,88,53);
    for(const x of [-67,57]){
      const r=x<0?40:29;
      b(iron,x-r,52,x+r,52,x+r,76,x-r,76);
      l('#c6a283',3,x-r+7,63,x+r-6,63);
      for(let i=-1;i<=1;i++)l('#735547',3,x+14*i+5*t,55,x+14*i+5*t,70);
    }
    cord(iron,7,74,30,108,29);
    lamp(d,91,49,.21*t*s,.9,'#a6edff');
  });
  at(0,2*t,0,()=>{
    p(iron,-113,-39,-79,-57,64,-57,91,-32,91,32,64,57,-79,57,-113,39);
    p(plum,-106,-34,-71,-48,42,-48,76,-29,76,29,42,48,-71,48,-106,34);
    pair(()=>{
      l(trim,4,-99,34,-67,43,43,43,74,28);
      p('#773340',-72,40,-35,21,16,40);
    });
    for(const x of [-77,22])l('#87666a',6,x,-44,x,44);
    p('#35263b',-69,-36,14,-36,14,36,-69,36);
    p('#533240',-63,-27,8,-27,8,27,-63,27);
    l('#c69e75',3,-56,0,-8,0);
    pair(()=>{l(trim,3,-69,34,12,34);e(trim,-67,32,4);e(trim,12,32,4)});
    oval(bone,46,0,23,23);p(bone,57,-13,77,-11,77,11,57,13);
    pair(()=>{e(dark,54,10,8,6);l(dark,3,69,5,78,5)});
  });
}
export function cowl(d:Brush,x:number,y:number,r:number,col=night){
  const {t,at,b,pair,hook,e,halo}=d;
  at(x,y,.09*t,()=>{
    b(col,-61,3,-29,-43,23,-41,56,0,29,38,-30,43);
    b('#1e192a',2,0,21,-30,57,-21,57,20,28,28);
    pair(()=>{halo('#c9b8ff',36,12,12);e('#fcdbfc',36,12,5);hook('#856b92',5,46,22,12,44,-29,26)});
  },r);
}
function bearer(d:Brush){
  const {t,pair,at,cord,p,oval,l,gold}=d;
  pair(s=>{
    cord(iron,20,-10,27,-79+12*s*t,38);
    cord(plum,22,22,33,18,73,58+s*9*t,61);
    oval('#d1b6ab',58+s*9*t,61,11);
  });
  cowl(d,53,0,.87,plum);
  at(-39,0,.055*t,()=>{
    p(iron,-79,-31,27,-50,67,-28,67,28,27,50,-79,31);
    p('#7c4e3e',-71,-25,27,-43,59,-23,59,23,27,43,-71,25);
    p('#583133',-61,-19,24,-34,50,-17,50,17,24,34,-61,19);
    l(gold,6,-40,0,42,0);l(gold,6,17,-20,17,20);
    pair(()=>{for(const x of [-55,22])oval(trim,x,x<0?22:37,5)});
  });
}
function snuff(d:Brush){
  const {t,pair,hook,oval,b,e,halo,fleck,cord}=d;
  for(let j=0;j<3;j++)oval('#463850',-43-24*j,Math.sin(j+t)*23,29-j*6);
  pair(()=>hook('#927490',9,-9,21,-17,63,-55,74+14*t));
  oval(night,6,0,58,49);
  b(iron,12,0,45,-49,81,-2,46,50);
  pair(()=>e('#e0ccff',47,15,7));
  cord('#b88e86',6,10,-33,47,-76,81,-59+t*13);
  halo('#fb8349',81,-59+t*13,26);fleck('#ff9e61',81,-59+t*13,9);
}
function prowler(d:Brush){
  const {t,pair,b,cord,hook,oval,p,e,bone}=d;
  hook('#52415e',16,-44,0,-121,22,-153,-25+45*t);
  oval(night,-19,0,72,31);
  pair(s=>{
    const x=68+s*18*t;
    cord(night,18,-31,17,-84,55,-41+s*13*t,63);
    cord('#53405f',16,18,21,19,58,x,54);
    for(let j=-1;j<=1;j++)hook(bone,5,x,54+4*j,x+21,55+10*j,x+29,48+10*j);
    p(iron,51,10,9,44,11,6);
  });
  b('#594665',4,-2,53,-43,96,-19,94,20,49,38);
  pair(()=>{e('#dfc9ff',63,14,9,4,-.4);hook('#9983ad',7,51,21,31,13,-16,30)});
  oval(iron,91,0,9,12);
}
function keeper(d:Brush){
  const {t,pair,p,hook,oval,cord}=d;
  p(night,27,-42,-97,-55,-86,1,-106,49,32,42);
  pair(s=>{
    hook('#867090',6,8,28,-42,19,-91,42);
    cord('#5b4766',14,10,28,-6,70,43+s*t*10,67);oval('#b69ba8',43+s*t*10,67,9);
  });
  lamp(d,74+10*t,74,.18*t,1.09,'#ddc4ff');cowl(d,22,0,1.08);
}
study('gloom_coach','Nightkin','funeral coach','a skull on the roof between two blue carriage lamps',36,coach);
study('pallbearer','Nightkin','coffin bearer','an iron bound casket rides behind the hood',24,bearer);
study('snuffwick','Gloamborn','extinguished wick','a dying spark at the end of a smoke trail',13,snuff);
study('murk_prowler','Gloamborn','murk cat','a low violet hunter with a long whip tail',19,prowler);
study('wick_keeper','Gloamborn','lamplighter','a lilac lamp swung clear of a pointed cowl',20,keeper);
