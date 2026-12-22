import {study} from './passSeventeen';
import type {Brush} from './portraitInk';
import {watch} from './quayStreet';
import {oak,nut,bronze} from './townTrades';
import {prism} from './crystalScore';
import {freight} from './roadArt';
import {swayAt} from './livingMotion';

function cache(d:Brush){
  const {t,dark,gold,p,l,cord,gem}=d;
  p('#554a59',-82,-9,-31,-37,79,-8,76,39,39,67,-45,57,-76,40);
  p('#766b79',-72,-15,-54,-55,45,-48,73,-22,79,4,-11,39,-79,17);
  p(dark,-70,-6,-49,-38,42,-33,69,-1,1,37,-70,29);
  for(const [x,y,w,col] of [[-44,1,18,'#83ddbe'],[-22,-22,17,'#8cd8ff'],[41,-13,16,'#e396d3'],[18,-9,22,'#9c8ce3']] as const){
    gem(col,x,y,w,.23*t);
  }
  prism(d,'#9de4fc',-6,2,84,23,-.31);
  prism(d,'#b6acfe',30,10,65,16,.33);
  p('#898395',-78,8,-17,24,74,4,77,32,48,55,-25,62,-75,34);
  l('#bab7bf',4,-71,14,-13,28,68,11);
  for(const x of [-47,44])cord('#b58348',8,x,20,x+4,48);
  gem(gold,0,39,15,1.57);gem('#fff5bc',0,38,6,1.57);
  for(let j=0;j<3;j++){
    const x=67+j*13,y=35+j%2*23+(5+j*4)*t;
    gem(['#7dd7df','#c887ff','#f9be62'][j],x,y,14-j*2,t+.8*j);
  }
}
function caravan(d:Brush){
  const {c,t,gold,at,pair,e,oval,ring,p,l,cord,hook,fleck}=d;
  // Three whole turns per distance cycle. Wind tugs the loose tie at
  // rest but never turns the wheels or rocks the loaded kegs.
  const beat=d.stride??d.phase;
  const roll=d.stride===undefined?0:d.stride*3;
  const bump=Math.sin(roll);
  freight(c,100,t,beat===undefined?undefined:roll);
  pair(()=>{
    l('#e2b268',4,75,39,125,39);
    l(oak,7,116,33,116,46);
    for(const axle of [-52,54]){
      fleck('#744d39',axle,73,10);fleck(gold,axle,73,6);
    }
  });
  at(21+3*bump,0,beat===undefined?.032*t:.051*bump+.018*swayAt(d.phase,1.1),()=>{
    p('#a76e3d',-43,-33,20,-45,72,-35,77,37,31,48,-39,41);
    p('#d8ac65',-33,-30,24,-40,66,-32,71,31,28,39,-34,32);
    l('#ffe2a5',5,-28,-25,15,-34,57,-27);
    for(const x of [-12,45]){
      cord(oak,9,x,-38,x+4,-16,x+1,36);
      p(gold,x-8,-8,x+10,-8,x+10,7,x-8,7);e(oak,x+1,0,5);
    }
    l(oak,6,-37,-2,66,-2);
  });
  for(const s of [-1,1]){
    const x=-55+s*6+(d.stride===undefined?0:4*Math.sin(roll-s*.7)),y=s*25;
    oval(nut,x,y,24);ring('#49414a',5,x,y,21);ring(bronze,3,x,y,16);
    l(oak,3,x-16,y+3,x+16,y+4);fleck(oak,x+6,y-7,4);
  }
  const fold=11*swayAt(beat,.6),tail=t*13+17*swayAt(beat,1.75);
  hook('#993d3a',13,-67,-41,-98,-57+fold,-130,-26+tail);
  hook(gold,4,-77,-41,-99,-46+fold,-122,-30+tail);
}
study('merc_captain','Townsfolk','outpost quartermaster','red plume and copper fittings',20,d=>watch(d,true),'watch staff');
study('gem_cache','Supply','fractured geode','loose jewels and a brass catch',20,cache);
study('caravan_cart','Supply','trader wagon','buckled canvas and twin kegs',25,caravan);
