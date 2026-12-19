import {study} from './passSeven';
import type {Brush} from './portraitInk';

const linen='#f1d397',sun='#e79d31',sand='#b88243',umber='#73442d',silk='#fff2ca',glass='#a4cfcc',ice='#e6fffb',teal='#4a8085';
function veil(d:Brush,double=false,khan=false){
  const {c,t,dark,gold,glow,at,pair,oval,ring,p,b,l,cord,hook,fleck,gem}=d;
  c.save();
  if(double)c.globalAlpha=.6;
  const spread=khan?1.26:1;
  at(0,0,0,()=>{
    for(const i of [-1,0,1]){
      hook(i?linen:silk,i?13:24,-26,16*i,-77,i*51+t*16,-126,46*i-17*t);
    }
    pair(s=>{
      b(khan?sand:linen,26,1,-1,36,-39,46,-99,22,-59,1);
      hook(silk,7,7,26,-44,35,-86,19);
      const x=34+s*(17+t*18),y=49-s*5;
      cord(khan?sun:linen,18,-3,21,-20,58,x,y);
      oval(umber,x,y,12,10);
      at(x,y,s*(khan?.12:-.46)+t*.17,()=>{
        cord(umber,7,-13,0,15,0);
        l(gold,5,9,-11,9,11);
        hook(silk,14,13,0,36,4,khan?84:60,khan?27:18);
      });
    });
    oval(sand,0,0,41,30);
    if(khan){
      pair(()=>{ring(gold,4,-19,30,54,38,.4,-1.1,3);
        hook(glow,9,5,33,-46,82,-102,56+t*8)});
      ring(sun,7,-29,0,49);
      pair(()=>{cord(umber,5,-12,33,-29,88,31,93);gem(sun,31,93,16);hook(glow,11,17,88,97,83,96,38+t*15)});
      p(umber,-80,-23,-36,0,-80,23,-65,0);
      gem(gold,-58,0,13);
    }
    b(khan?sun:linen,-31,-8,11,-41,52,-28,68,0,52,29,2,38);
    oval(dark,38,0,21,20);
    pair(()=>{fleck(glow,44,9,4);hook(silk,10,45,21,2,30,-6,-7)});
    if(!khan)l(sun,5,-16,3,7,17,29,22);
    else gem(ice,14,0,10);
  },spread);
  c.restore();
  if(double||khan)pair(s=>{
    l(double?linen:gold,3,45,41,-27,61+t*s*10,-90,40);
    hook(silk,6,67,45,38,66,4,65+s*t*10);
  });
}
function salt(d:Brush){
  const {t,pair,e,oval,p,l,cord,fleck}=d;
  pair(s=>{
    cord('#caba9d',27,-26,34,-3,75,36+s*t*13,62);
    oval(linen,42+s*t*13,62,20,16);
    p(silk,-31,26,-34,72,-4,53,11,20);
  });
  p('#d7c9a7',-78,-26,-38,-60,24,-47,54,3,18,53,-48,51,-80,24);
  for(const j of [-1,0,1]){
    p(silk,-22,j*29,-91-23*(1-Math.abs(j)),j*54,-54,j*30-18);
    l('#99876b',3,-51,34*j,-13,22*j+13,13,15*j);
  }
  p(linen,-4,0,29,-33,61,-20,76,0,57,24,27,33);
  pair(()=>{e(umber,49,13,8);fleck(silk,51,13,5)});
}
function stalk(d:Brush){
  const {t,pair,p,b,l,cord,hook,fleck}=d;
  pair(s=>{
    for(let j=-1;j<2;j++){
      const x=j*44+s*t*12;
      cord(teal,7,28*j,19,x,62);
      hook(ice,14,x,59,x+37*j+17,88,x+57*j+42,46);
    }
    p(glass,29,7,-31,42,-96,74,-74,17);
    p(ice,1,8,-86,64,-44,18);
    hook(ice,12,60,20,112,57,113,6+t*s*9);
  });
  b(glass,-110,0,-26,-64,56,-32,89,0,53,31,-21,61);
  p(teal,-91,0,5,-29,41,1,-8,33);p(ice,-91,0,10,-22,35,0);
  pair(()=>{fleck(ice,59,19,9);l(teal,3,23,0,55,17)});
}
function wind(d:Brush){
  const {t,gold,glow,at,pair,oval,ring,hook,fleck}=d;
  for(let j=0;j<5;j++)at(42-32*j,12*Math.sin(j+t),.24*Math.sin(j+t),()=>{
    const r=79-j*14,a=j*2.6+t*.7;
    ring(umber,13-j,0,0,r*.43,r,0,a,a+5.2);
    ring(linen,11-j,1,-1,r*.43,r,0,a,a+5.2);
    fleck(gold,Math.cos(a)*r*.43,Math.sin(a)*r,8-j);
  });
  oval(umber,48,0,20,29);
  pair(()=>{fleck(glow,54,12,6);hook(sun,9,69,15,66,41,21,30)});
}
function priest(d:Brush){
  const {t,gold,glow,at,pair,oval,ring,p,b,l,cord,hook,fleck}=d;
  b(sand,34,0,-10,44,-94,36,-119,-31,-10,-47);
  for(let j=-1;j<=1;j++)hook(linen,8,-13,j*14,-78,j*13,-96,23*j);
  pair(s=>{
    cord(umber,17,-9,24,8,53,26,51);
    at(25,50,t*.22*s,()=>{
      p(sun,0,0,-64,32,-40,52,4,64,47,49,63,25);
      for(let j=-3;j<=3;j++)l(linen,4,0,0,65*Math.sin(j*.35),59*Math.cos(j*.35));
      fleck(gold,0,0,10);
    });
  });
  oval(umber,23,0,38,29);oval(gold,34,0,25);ring(glow,3,34,0,19);
  pair(()=>{for(let i=0;i<3;i++)hook(glow,6,53,10*i,76,18*i,84+10*t,22*i)});
}
function dune(d:Brush,i=-1,end=false){
  const {t,dark,pair,oval,p,b,hook,fleck,gem}=d;
  if(end)hook(sand,55,0,0,-64,0,-134,11*t);
  oval(sand,0,0,56,57);
  if(i<0)pair(()=>{
    hook(umber,31,39,27,118,62+t*14,131,6);
    hook(silk,8,61,39,99,56+t*8,127,12);
    p(sand,34,17,85,11,54,31);
    fleck(dark,46,19,7);
  });
  b(linen,37,0,-4,66,-48,68,-74,0,-44,-66,-8,-66);
  pair(()=>hook(sand,10,-44,51,-3,29,-9,0));
  if(i<0)gem(sun,0,0,14);
}
study('mirage_dancer','Upright','veiled duelist','crossing silk and twin blades',17,d=>veil(d));
study('heat_double','Spirit','heat image','fading veil',16,d=>veil(d,true));
study('salt_husk','Construct','salt husk','cracked slab and crystal spurs',23,salt);
study('glass_stalker','Arthropod','glass ambusher','shard legs and prism carapace',19,stalk);
study('dust_djinn','Spirit','dust funnel','five scouring rings',21,wind);
study('sun_priest','Upright','solar officiant','pleated fans',20,priest);
study('sandmaw_burrower','Beast','sand digger','twin excavating mandibles',24,d=>dune(d),dune);
study('mirage_khagan','Upright','mirage khagan','shimmering double mantle',29,d=>veil(d,false,true));
