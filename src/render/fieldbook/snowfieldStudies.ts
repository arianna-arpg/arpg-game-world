import {study} from './passNine';
import type {Brush} from './portraitInk';
const white='#f3f1e6',frost='#bcc9d1',russet='#b86537',buff='#d69d63',sable='#4a3231',umber='#81553b';

// A bound gathers the hind feet towards the ribs. A jerboa folds its
// much longer ankles back, while a hare tucks its ears into the slipstream.
function bound(d:Brush,desert:boolean){
  const {t,dark,bone,at,pair,e,oval,b,l,cord,hook,fleck}=d;
  const coat=desert?'#daa766':white,belly=desert?bone:frost;
  if(desert){
    const y=32+t*54;
    l('#e2ba88',6,-30,0,-91,-24,-108,y,-163,y);
    hook(sable,16,-149,y,-174,y+4,-187,y-19);
  }else oval(white,-77,0,19,16);
  pair(s=>{
    const x=desert?-64-29*t:-53-26*t;
    cord(belly,desert?12:19,-24,20,x,49,desert?x+59:x+39,desert?69:53);
    oval(coat,x+27,desert?62:53,desert?32:21,9,.18);
    cord(belly,13,17,19,48+18*t,32+5*s*t);
    oval(coat,51+17*t,32+5*s*t,13,8);
  });
  oval(coat,-29,0,desert?42:52,desert?32:44);
  oval(coat,11,0,36,30);
  if(!desert)pair(()=>{oval('#e6e4dd',-42,25,30,18,-.39);hook(white,14,22,13,-1,38,-19,19)});
  pair(s=>at(24,16,(desert?-.64:-.26)+(desert?.22:.24)*t+.07*t*s,()=>{
    const x=desert?-63:-95;
    b(coat,11,4,-26,-19,x,-12,x-6,6,-36,19,-1,10);
    b(desert?'#b97b62':'#cf9897',-8,3,-32,-8,x+8,-4,x+28,9,-23,8);
    if(!desert)l(dark,7,x+20,-9,x,-7,x,4);
  }));
  at(46+t*4,0,.13*t,()=>{
    b(coat,-33,0,-17,-31,9,-30,32,-13,36,0,32,13,9,30,-17,31);
    pair(()=>{oval(white,23,8,11,10);fleck(dark,9,18,desert?8:6);l(belly,2,26,10,38,26)});
    e('#734c44',33,0,4,6);
  });
}

// Wings are folded on ground birds. Their tail, coverts and bill stay
// visible at rest, even at the small wildlife sizes.
export function covey(d:Brush,n:number){
  const {t,dark,bone,at,pair,tint,e,oval,p,b,l,cord,hook,fleck}=d;
  const winter=n===0,grouse=n===1,quail=n===2,coat=[white,'#574842','#c39460'][n],edge=[frost,'#302839','#81543c'][n];
  pair(s=>{cord('#bb8b58',6,-9,22,-13+s*16*t,47);for(let j=-1;j<=1;j++)l('#bb8b58',3,-13+s*16*t,47,9+s*16*t,47+8*j)});
  const count=grouse?4:2;
  for(let j=-count;j<=count;j++)at(-33,0,j*(grouse?.28+.04*t:.17),()=>{
    const x=grouse?-85:quail?-44:-63;
    oval(winter?dark:edge,x*.52,0,-x*.61,12);l(grouse?bone:coat,8,x+4,-6,x,-1,x+4,7);
  });
  oval(coat,-8,0,69,47);
  pair(s=>at(13,26,-.21+.19*t*s,()=>{
    b(edge,26,-9,7,23,-35,29,-87,10,-43,-10,0,-18);
    for(let i=0;i<3;i++)hook(winter?white:i%2?coat:tint(coat),14,4,6-i*8,-28,24-i*9,-78+i*9,12-i*6);
    if(!winter)for(let j=0;j<3;j++)e(bone,-6-j*15,6+j*2,5,3);
  }));
  if(winter)pair(()=>{l(frost,5,-12,16,-35,22,-56,13);hook(frost,9,40,12,39,31,22,29)});
  oval(grouse?'#395154':coat,39,0,26,31);
  at(58,0,.25*t,()=>{
    oval(winter?white:edge,0,0,28,26);p(winter?dark:umber,19,-8,42,1,19,9);
    pair(()=>{if(!winter)l(quail?bone:'#d7492b',7,-14,20,4,21,15,15);fleck(dark,10,16,6)});
    if(quail)hook(dark,12,-5,0,19,-35,46,-23+13*t);
    if(grouse)for(let i=0;i<3;i++)oval('#c14632',-17+i*11,0,8,6);
  });
}
function owl(d:Brush){
  const {t,dark,gold,at,pair,e,oval,p,b,l,fleck}=d;
  for(let i=-2;i<=2;i++)at(-30,0,i*.19,()=>{oval(frost,-34,0,37,13);l('#73818a',4,-52,-9,-49,9)});
  pair(s=>at(4,17,.19*t,()=>{
    b(frost,-33,0,27,-16,46,55,1,102,-62,96,-51,61);
    for(let i=0;i<6;i++)at(25-14*i,52,.132*i-.33+t*.05*s,()=>{
      const h=80-i*i*1.85;
      b(white,-14,-16,14,-14,13,h-9,2,h+15,-12,h-7);
      l('#8d9290',4,-7,h-17,5,h-20);
    });
    b(white,-41,7,17,-23,49,39,30,74,-44,62);
    for(let i=0;i<3;i++)l('#aaaeb1',4,-29+20*i,48,-20+20*i,57,-14+20*i,45);
  }));
  oval(white,-5,0,58,34);pair(()=>{for(let j=0;j<3;j++)e('#8a8e97',-30+j*14,14+j%2*8,4,3)});
  at(39,0,t*.25,()=>{
    oval(white,0,0,37,42);
    pair(()=>{oval('#e1e4e0',9,17,23,20);e(dark,16,17,12);fleck(gold,16,17,10);e(dark,18,17,6);l(white,5,-3,21,7,5)});
    p(dark,17,-5,38,0,17,5);
  });
}
export function feet(d:Brush,col:string,dx:number,dy:number,w:number,stride:number,claws=false){
  const {t,bone,pair,shade,oval,cord,hook}=d;
  pair(s=>{for(const j of [-1,1]){
    const x=j*dx+s*t*stride*j;
    cord(shade(col,.22),w,j*dx*.6,12,x-9,dy-6,x,dy);
    oval(col,x+4,dy,w*.77,w*.6);
    if(claws)for(let i=-1;i<=1;i++)hook(bone,w*.21,x+12,dy+i*w*.35,x+w,dy+i*w*.39,x+1.22*w,dy+i*w*.46);
  }});
}
export function whiskers(d:Brush,x:number,y:number,k=1){
  const {pair,l}=d;
  pair(()=>{for(let i=-1;i<=1;i++)l('#f4dfb9',1.8*k,x,y,x+(6+9*i)*k,y+21*k)});
}
function lynx(d:Brush){
  const {t,dark,bone,at,pair,e,oval,p,b,l,cord,hook,fleck}=d;
  cord(umber,18,-56,0,-89,0,-103,t*19);oval(dark,-103,t*19,12,10);
  feet(d,'#ad7846',51,45,19,23);
  b('#c29161',-88,0,-60,-46,1,-34,53,-46,72,0,53,46,1,34,-60,46);
  pair(()=>{
    for(let i=0;i<6;i++)e('#614334',-58+i*15,9+(i%3)*8,4+i%2,3);
    for(let i=0;i<3;i++)hook(i===2?bone:buff,18,54,12,36,32,15+i*16,36+i*6);
  });
  at(56,0,.19*t,()=>{
    pair(()=>{
      p(umber,-24,10,-28,42,8,23);p('#d99d86',-19,17,-23,34,0,22);hook(dark,7,-26,37,-35,48,-41,56);
    });
    b(buff,-37,0,-9,-35,24,-26,40,0,24,26,-9,35);
    pair(()=>{l(dark,6,-9,24,13,15,18,7);fleck('#fbe689',12,14,5);oval(bone,24,8,11,10)});
    whiskers(d,24,11,.78);p(sable,24,-6,33,0,24,6);
  });
}
function wolverine(d:Brush){
  const {t,dark,gold,at,pair,e,oval,p,b,l,hook}=d;
  hook(sable,32,-55,0,-108,-10,-108,t*40);
  feet(d,sable,44,51,26,16,true);
  oval('#513b34',-10,0,75,53);
  pair(()=>{
    hook('#b18a61',20,-65,24,-29,58,39,26);
    for(let j=0;j<3;j++)hook(sable,19,34,19+j*7,21,49,-27+j*12,44+4*j);
    oval(sable,33,26,14,13);e('#af805e',33,26,7);
  });
  at(49,0,t*.14,()=>{
    oval('#644737',0,0,36,33);l('#c5a078',9,7,-27,-16,0,7,27);
    b('#9d7961',2,0,12,-19,45,-15,45,15,12,19);
    pair(()=>{p(dark,-5,24,19,10,12,23);e(gold,11,17,3)});
    oval(dark,40,0,10,14);
  });
}
export function deer(d:Brush,pale:boolean){
  const {t,dark,bone,gold,at,pair,e,oval,b,l,cord,hook}=d;
  const coat=pale?'#e7dfc9':'#ba7646',horn=pale?'#d8b977':'#bba181';
  pair(s=>{for(const j of [-1,1]){
    const x=j*(53+s*t*19);
    cord(coat,10,j*26,8,x,36,x+10,44);oval(sable,x+12,44,8,5);
  }});
  oval(bone,-79,0,14,12);b(coat,-92,0,-61,-37,-22,-26,24,-32,65,-18,65,18,24,32,-22,26,-61,37);
  pair(()=>{
    for(let j=0;j<5;j++)e(bone,-61+j*13,j%2*9+9,4,3);
    if(pale)for(let i=0;i<3;i++)hook(white,15,37,8,23,24,-11+i*19,41);
  });
  at(64,0,t*.17,()=>{
    pair(()=>{
      oval(coat,-6,26,23,10,-.67);e(bone,-10,30,13,4,-.67);
      const x=pale?-95:-68;
      cord(horn,pale?8:6,0,12,-24,40,x,60,x-32,68);
      hook(horn,7,-27,39,-33,56,-22,65);hook(horn,7,x,60,x-9,76,x-10,91);
      if(pale)for(let i=0;i<3;i++)hook(gold,6,x+19*i,61-i*7,x+11*i,88-i*7,x-9+20*i,109-i*7);
    });
    b(coat,-26,0,-12,-27,19,-22,53,-9,53,9,19,22,-12,27);
    pair(()=>{e(dark,14,16,5,4);l(bone,3,24,9,42,5)});
    e(sable,48,0,6,8);
  });
}
function fox(d:Brush){
  const {t,dark,bone,at,pair,e,oval,p,b,l,hook}=d;
  at(-47,0,t*.47,()=>{
    b(russet,16,0,-31,-32,-87,-23,-123,0,-82,18,-33,29);
    p(white,-68,-18,-117,1,-69,17,-78,4,-65,0,-81,-8);
  });
  feet(d,sable,39,40,14,19);
  oval(russet,-5,0,69,29);
  pair(()=>{
    hook('#ee974b',19,41,8,24,42,-12,23);hook(bone,15,57,13,38,46,12,33);
  });
  at(54,0,.19*t,()=>{
    pair(()=>{p(dark,7,19,-32,51,-17,7);p('#ce7541',-4,20,-22,34,-15,12)});
    b('#d67235',-26,0,-1,-30,57,0,-1,30);
    pair(()=>{l(white,6,22,13,38,6);e(dark,12,13,5,3,-.6)});
    oval(dark,47,0,6,7);
  });
}
study('snow_hare','Beast','winter hare','black-tipped ears and folded hocks',10,d=>bound(d,false));
study('ptarmigan','Winged','winter grouse','black rectrices and snow coverts',9,d=>covey(d,0));
study('snow_owl','Winged','silent hunter','broad barred primaries and gold eyes',16,owl);
study('lynx','Beast','tufted cat','bobtail and spotted ruff',18,lynx);
study('wolverine','Beast','stocky mustelid','buff flanks and heavy paws',16,wolverine);
study('roe_deer','Beast','spotted grazer','forked antlers and white rump',21,d=>deer(d,false));
study('woodgrouse','Winged','drumming cock','barred fan and scarlet comb',12,d=>covey(d,1));
study('red_fox','Beast','hedge hunter','black socks and a white brush',15,fox);
study('jerboa','Beast','desert jumper','long ankles and tufted counterbalance',8,d=>bound(d,true));
