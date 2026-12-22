import {footfall,pulseAt,swayAt} from './livingMotion';
import {wheelBands} from './vigilMotion';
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
  const heave=swayAt(d.stride===undefined?undefined:4*d.stride);
  const swing=swayAt(d.phase??d.stride,.9),gaze=pulseAt(d.phase,2.8,6);
  pair(s=>{
    cord(trim,6,-74,53,88,53);
    for(const x of [-67,57]){
      const r=x<0?40:29;
      b(iron,x-r,52,x+r,52,x+r,76,x-r,76);
      l('#c6a283',3,x-r+7,63,x+r-6,63);
      if(d.stride!==undefined)wheelBands(d,x,63,r-7,x<0?2:3,'#d49e65');
      else for(let i=-1;i<=1;i++){
        const u=x+14*i+(d.phase===undefined?5*t:0);
        l('#735547',3,u,55,u,70);
      }
    }
    cord(iron,7,74,30,108,29);
    at(91,29,.33*s*swing+.08*heave,()=>lamp(d,0,20,.21*t*s,.9,'#a6edff'));
  });
  at(0,2*t+1.8*heave,.02*heave,()=>{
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
    pair(()=>{e(dark,54,10,8,6);if(gaze>.02)d.e('#a6edff',55,10,5*gaze);l(dark,3,69,5,78,5)});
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
    const foot=d.stride===undefined?undefined:footfall(d.stride,s,0);
    cord(iron,20,-10,27,-79+(foot?18*foot.reach:d.phase===undefined?12*s*t:0),38-10*(foot?.lift??0));
    cord(plum,22,22,33,18,73,58+s*9*t,61);
    oval('#d1b6ab',58+s*9*t,61,11);
  });
  cowl(d,53,0,.87,plum);
  const load=swayAt(d.stride,.55);
  at(-39,6*load,.055*t-.13*load,()=>{
    p(iron,-79,-31,27,-50,67,-28,67,28,27,50,-79,31);
    p('#7c4e3e',-71,-25,27,-43,59,-23,59,23,27,43,-71,25);
    p('#583133',-61,-19,24,-34,50,-17,50,17,24,34,-61,19);
    const knock=pulseAt(d.phase,2.25,16)+.6*pulseAt(d.phase,2.87,38);
    if(knock>.02)d.halo('#ffc27a',17,0,33*knock);
    l(gold,6,-40,0,42,0);l(gold,6,17,-20,17,20);
    pair(()=>{for(const x of [-55,22])oval(trim,x,x<0?22:37,5)});
  });
}
function snuff(d:Brush){
  const {t,pair,hook,oval,b,e,halo,fleck,cord}=d;
  const ember=pulseAt(d.phase,.9,9)+.65*pulseAt(d.phase,1.74,19);
  for(let j=0;j<3;j++){
    const drift=swayAt(d.phase,j*.9);
    oval('#463850',-43-24*j-10*drift,Math.sin(j+t)*23+15*swayAt(d.phase,j*1.2+1),29-j*6+5*drift);
  }
  pair(()=>hook('#927490',9,-9,21,-17,63,-55,74+14*t));
  oval(night,6,0,58,49);
  b(iron,12,0,45,-49,81,-2,46,50);
  pair(()=>e('#e0ccff',47,15,7,7-4*ember));
  const tip=-59+t*13+8*swayAt(d.phase,1.1);
  cord('#b88e86',6,10,-33,47,-76,81,tip);
  halo('#fb8349',81,tip,26+27*ember);fleck('#ff9e61',81,tip,9+5*ember);
}
function prowler(d:Brush){
  const {t,pair,b,cord,hook,oval,p,e,bone}=d;
  hook('#52415e',16,-44,0,-121,22,-153,-25+45*t+26*swayAt(d.phase??d.stride,.95));
  oval(night,-19,0,72,31);
  pair(s=>{
    const front=d.stride===undefined?undefined:footfall(d.stride,s,0);
    const back=d.stride===undefined?undefined:footfall(d.stride,s,1,.86);
    const stance=d.phase===undefined?s*t:0;
    const x=68+18*(front?.reach??stance),y=54-13*(front?.lift??0);
    cord(night,18,-31,17,-84,55,-41+13*(back?.reach??stance),63-14*(back?.lift??0));
    cord('#53405f',16,18,21,19,58,x,y);
    for(let j=-1;j<=1;j++)hook(bone,5,x,y+4*j,x+21,y+1+10*j,x+29,y-6+10*j);
    p(iron,51,10,9,44,11,6);
  });
  b('#594665',4,-2,53,-43,96,-19,94,20,49,38);
  pair(()=>{
    const focus=pulseAt(d.phase,4,12);
    e('#dfc9ff',63,14,9,4-3.4*focus,-.4);hook('#9983ad',7,51,21,31,13,-16,30+9*swayAt(d.phase,1.1));
  });
  oval(iron,91,0,9,12);
}
function keeper(d:Brush){
  const {t,at,pair,p,hook,oval,cord}=d;
  const hem=12*swayAt(d.phase??d.stride,1.3);
  p(night,27,-42,-97,-55+hem,-86,1+hem,-106,49+hem,32,42);
  pair(s=>{
    hook('#867090',6,8,28,-42,19,-91,42+s*hem);
    cord('#5b4766',14,10,28,-6,70,43+s*t*10,67);oval('#b69ba8',43+s*t*10,67,9);
  });
  at(43+10*t,67,.34*swayAt(d.phase??d.stride,.7),()=>lamp(d,31,7,.18*t,1.09,'#ddc4ff'));
  cowl(d,22,0,1.08);
}
study('gloom_coach','Nightkin','funeral coach','a skull on the roof between two blue carriage lamps',36,coach);
study('pallbearer','Nightkin','coffin bearer','an iron bound casket rides behind the hood',24,bearer);
study('snuffwick','Gloamborn','extinguished wick','a dying spark at the end of a smoke trail',13,snuff);
study('murk_prowler','Gloamborn','murk cat','a low violet hunter with a long whip tail',19,prowler);
study('wick_keeper','Gloamborn','lamplighter','a lilac lamp swung clear of a pointed cowl',20,keeper);
