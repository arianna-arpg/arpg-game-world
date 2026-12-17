import {study} from './passEight';
import type {Brush} from './portraitInk';
import {chain,folio} from './omensStudies';
const deep='#354960',brine='#609999',mist='#9dd2c7',lume='#d5ffff',moss='#596650',iron='#62576b',wax='#f2dcb1',brass='#aa7844';
function depths(d:Brush,n:number){
  const {t,dark,bone,at,pair,e,oval,ring,p,b,l,cord,hook,fleck,gaze,halo}=d;
  if(n===0){
    pair(s=>{
      p(brine,-28,0,-109,29+t*s*22,-92,0);
      for(let j=0;j<3;j++)hook(brine,20,-11+j*12,23,-34,48,-90+j*20,44+8*j+t*16*s);
    });
    oval('#516681',-4,0,77,52);
    pair(()=>{p(brine,-15,23,19,38,-49,72);l(mist,4,-59,14,-35,45,18,44);fleck(lume,39,25,6)});
    b(dark,42,-13,72,-30,79,0,72,30,42,13);
    pair(()=>{for(let j=0;j<3;j++)hook(bone,6,54+8*j,15,61+7*j,11,56+8*j,1)});
    cord(deep,7,9,0,76,-94,108,-24+t*14);
    fleck(lume,108,-24+t*14,15);halo('#8affee',108,-24+t*14,37);
  }else if(n===1){
    pair(s=>{
      for(let i=0;i<4;i++)hook('#788d9a',18,-51+i*20,24,-65+i*23,71,-72+i*23,92+t*s*11);
      at(20,46,.15*t*s,()=>{
        cord(brine,29,-38,-18,4,28,35,25);
        b('#81aaa7',5,22,31,-1,68,0,98,26,57,17,42,35,93,42,40,55,11,47);
        l(mist,6,23,17,39,4,65,6);
      });
    });
    oval('#4b737c',-16,0,70,61);
    for(let i=0;i<3;i++)p(i===1?brine:'#6a9197',-83+27*i,0,-53+26*i,-51,-23+27*i,-48,-36+27*i,0,-23+27*i,48,-53+26*i,51);
    oval(deep,48,0,31,37);pair(()=>{gaze(58,19,10,mist);hook(mist,10,71,11,94,12,81,1)});
  }else if(n===2){
    b('#346873',39,0,-47,-58,-98,-38,-82,0,-98,38,-47,58);
    for(let i=-5;i<=5;i++)at(24,0,i*.33,()=>{
      p(i%2?brine:mist,0,0,-87,-18,-99-6*t,4,-81,13);l('#daf3dd',3,-89,2,-47,0);
    });
    oval('#518d8a',23,0,39,45);pair(()=>e(bone,42,29,6));
    oval(deep,58,0,26,30);ring(mist,4,60,0,18,23);e(dark,65,0,10,12+6*t);
    at(12,68,.14*t,()=>{cord(brass,8,-93,0,75,0);fleck(lume,74,0,11);halo('#abfff1',74,0,21);oval(brine,7,0,16,11)});
  }else{
    pair(s=>{
      oval(moss,-42,43,39,25,.42);cord('#8a996c',16,4,38,14,83,60+13*t*s,73);
      for(let i=-1;i<=1;i++)hook(bone,6,58+13*t*s,73,68,73+i*9,87+12*t*s,72+i*13);
    });
    oval('#536448',-12,0,71,61);for(let j=0;j<6;j++)fleck('#879464',-55+j%2*19,j*13-33,5);
    at(28,0,.11*t,()=>{
      b('#93a075',-57,0,-17,-61,56,-42,61,0,56,42,-17,61);
      oval('#492634',36,0,21,43);
      for(let i=-2;i<=2;i++){hook(bone,8,22,13*i,31,15*i,40,14*i);hook(bone,6,53,12*i,49,10*i,43,10*i)}
      pair(()=>fleck('#d7eda7',6,36,11));
      cord(moss,7,-22,0,32,-58,85,-2);halo('#deff9a',85,-2,29);fleck('#eeffc1',85,-2,11);
    });
  }
}
export function taper(d:Brush,x:number,y:number,k:number){
  const {t,dark,glow,at,oval,b,l,cord,hook,halo}=d;
  at(x,y,0,()=>{
    oval(brass,-5,0,20,21);cord(wax,23,-8,0,17,0);oval('#fff8d9',17,0,10,13);
    l(dark,4,17,0,28,0);b('#f8822d',20,0,29,-14,60,6*t,30,13);
    hook(glow,11,24,0,34,-4,49,6*t);halo('#ffbe39',31,0,20);
  },k);
}
function vigil(d:Brush,n:number){
  const {t,dark,gold,glow,at,pair,e,oval,ring,p,l,cord,hook,fleck,halo}=d;
  const hulking=n===2;
  pair(s=>{
    cord('#59463c',23,0,22,-55,37+t*s*9);
    cord(brass,hulking?37:23,-9,26,0,63,38+t*s*8,62);
    oval(wax,41+t*s*8,62,hulking?23:12);
  });
  if(n===1){
    p('#946e4e',20,0,-49,-48,-96,-36,-86,31,-41,51);
    l(gold,5,-62,-42,-67,38);oval('#6c503d',14,0,43,38);oval(dark,37,0,20,26);pair(()=>fleck(glow,39,11,4));
    at(40+t*8,62,.16*t,()=>{
      cord(gold,8,-113,0,50,0,50,-24);
      p(brass,41,-28,62,-28,85,10,22,10);l(gold,6,19,10,84,10);oval('#614342',52,13,31,8);
    });
    pair(s=>{hook(mist,10,-7,43,-50,80,-96,62+t*19*s);halo('#a5e3d9',-32,59,23)});
    return;
  }
  oval('#926e44',-14,0,hulking?74:58,hulking?64:52);
  for(let i=-1;i<=1;i++)ring(gold,5,-13+20*i,0,33,46,0,1.62,4.65);
  oval('#4c4141',35,0,33,38);l(gold,6,32,-35,44,0,32,35);pair(()=>e(glow,49,14,4,9,.3));
  if(hulking){
    for(let i=-2;i<=2;i++){
      const x=-93+18*Math.abs(i),y=i*43;
      cord(gold,9,-20,0,-43,y,x,y);taper(d,x,y,.89);
    }
  }else{
    pair(()=>{oval('#77615a',-4,48,27,23);ring(gold,4,-4,48,20,17);taper(d,-27,49,.74)});
    at(44+t*8,62,.26*t,()=>{p('#c9c8b1',0,-9,63,-9,84,0,63,9,0,9);l(gold,7,7,-18,7,18);l(wax,4,13,0,70,0)});
  }
}
function court(d:Brush,n:number){
  const {t,dark,bone,gold,at,pair,layer,tint,shade,oval,ring,p,b,l,cord,hook,fleck,gem,halo}=d;
  const green=n<2,col=green?moss:n===3?iron:'#73566e',cloak=shade(col,.37);
  pair(s=>{
    const y=t*14*s;
    p(cloak,28,14,-29,54,-106,49+y,-73,18,-115,10+y,-61,0,21,0);
    l(tint(col),4,-92,40+y,-38,39,5,25);
    if(n!==4){
      cord(col,n===3?32:21,-10,23,-16,61,41+y,57);
      oval(n===3?iron:green?'#bcc299':'#aa93a9',43+y,57,n===3?20:11);
    }
    if(n===3){
      p('#827485',-41,36,-16,27,8,43,8,75,-17,85,-40,70);
      chain(d,-15,59,6,.11+s*.19*t);
      for(let j=-1;j<2;j++)hook('#afa5b8',10,46+y,60+j*10,79+y,66+j*16,81+y,56+j*8);
    }
  });
  if(green){
    b('#485643',-52,-42,12,-58,29,0,12,58,-52,42,-81,0);
    for(let i=-1;i<2;i++)l('#7d8465',5,-19,11*i,-48,25*i,-73,17*i);
  }else if(n===3){
    p('#41344e',-57,-48,6,-39,14,0,6,39,-57,48,-66,0);
    chain(d,-36,-41,6,1.6);
  }else if(n===2){
    pair(()=>{l('#b08093',6,-38,32,-4,44,21,37);l('#ac849c',3,-26,18,-84,35+t*7)});
  }
  if(!n){
    at(43+t*14,57,.16*t,()=>{
      cord('#99663f',7,-123,0,50,0);for(let i=0;i<4;i++)l(bone,4,12+i*11,6,15+i*11,-6);
    });
    at(44-14*t,-59,.22*t,()=>{ring(gold,4,11,0,13);p('#503e39',19,-15,50,-21,61,0,50,21,19,15);oval('#ffd897',36,0,15,10);halo('#f5c477',34,0,26)});
  }else if(n===1){
    layer('board',()=>{p('#445247',4,63,37,50,68,61,78,79,35,102,-7,81);l('#b6c6a1',5,1,72,34,89,67,75);gem('#b3e2b4',34,69,11)});
    for(let i=-1;i<2;i++)hook('#99afa2',9,32,-55,-45,-114,-122+i*19,-38+i*30+17*t);
  }else if(n===2){
    at(49+14*t,60,.2,()=>folio(d));
    hook('#aaa0bf',13,40-14*t,-57,76,-32,112,-73);
  }
  layer('head',()=>{
    for(let i=n===4?-1:0;i<=(n===4?1:0);i++){
      at(25-47*Math.abs(i)+5*t,50*i,.42*i+t*.08,()=>{
        b(col,-66,0,-24,-39,19,-36,33,0,19,36,-24,39);
        oval(n===3?'#2f2339':dark,16,0,18,28);
        l(tint(col),5,17,-30,-14,-20,-8,27,17,30);
        if(n===3)l('#a490a9',9,10,-29,10,29);
        pair(()=>fleck(green?'#d1edb8':'#d6b9ff',21,11,4));
      },n===4?.79:1);
    }
  });
}
study('hadal_lantern','Beast','deepwater lantern','single cold light',18,d=>depths(d,0));
study('pressure_hulk','Arthropod','crushing crab','overlapping scutes',29,d=>depths(d,1));
study('brine_cantor','Upright','gill singer','pleated fan and sounding throat',19,d=>depths(d,2));
study('murk_angler','Beast','amphibious lure','needle teeth and webbed arms',23,d=>depths(d,3));
study('dusk_sexton','Upright','burial attendant','wrapped rod and night lamp',18,d=>court(d,0));
study('hush_warden','Upright','shrouded doorkeeper','gauze streamers',21,d=>court(d,1));
study('taper_knight','Upright','wax knight','lit shoulder cups',20,d=>vigil(d,0));
study('snuffer_priest','Upright','wick priest','hood and hanging snuffer',19,d=>vigil(d,1));
study('candelabrum_hulk','Construct','walking candelabrum','five lit sconces',32,d=>vigil(d,2));
study('dusk_advocate','Upright','reader','silver quill and pages',19,d=>court(d,2));
study('shadow_bailiff','Upright','masked bailiff','iron grasp and chain',23,d=>court(d,3));
study('murmur_quorum','Spirit','parliament','three whispering hoods',22,d=>court(d,4));
