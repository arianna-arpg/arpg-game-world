import {plate} from './expedition';
import type {Brush} from './portraitInk';
import {LOOKS} from '../../data/looks';
import {paintLook,lookPalette} from '../vis/parts';

const moss='#728944',lime='#b2c958',mire='#455839',willow='#799078';
function dweller(d:Brush){
  const {t,dark,glow,pair,e,oval,b,cord,hook,fleck}=d;
  // The raised sod is the back. Mirespume collects in two low cheek pouches.
  b('#414c30',-128,14,-82,-4,-119,-37,-51,-25,-7,-60,71,-17,31,42,-91,47);
  pair(s=>{
    for(const j of [-1,1]){
      const x=j*56+11*s*t*j;
      cord(mire,18,j*24,27,x-33,70,x,76);
      oval(moss,x-16,63,17,12,-.51);
      for(let i=0;i<3;i++)hook(lime,7,x,74,x+11,65+i*8,x+18,63+i*9);
    }
  });
  oval('#62723a',-12,0,80,60);
  oval(moss,-23,0,56,48);
  for(let j=0;j<3;j++)hook('#99aa4d',10,-42,5+j*12,-84,2+j*11,-106,10+j*17);
  for(const [x,y,r] of [[-7,5,14],[-39,33,9],[2,-29,11],[-54,2,6]])oval(mire,x,y,r,r*.7);
  pair(s=>{
    const x=-76+9*s*t;
    cord('#68743c',9,-35,18,x,18,x-7,36);
    hook(lime,14,x-7,35,x-18,53,x-43,44-7*t);
    oval('#90a338',50,34,26,22+t*4);
    fleck('#d7e177',59,40,5);
  });
  b('#8fa04b',14,0,28,-40,74,-31,93,0,74,31,28,40);
  pair(()=>{hook(mire,15,60,22,36,25,23,10);e(dark,56,22,10,7);fleck(glow,59,22,5)});
  oval('#544630',79,0,14,20);e('#212325',82,0,8,14);fleck(lime,90,5,7+3*t);
}
function quag(d:Brush,split:boolean){
  const {t,at,e,oval,ring,b,wash,fleck}=d;
  const x=t*10;
  if(split){
    oval('#99af52',-48,27+t*8,32,26);
    fleck('#cde886',-76,23+t*8,8);
  }
  if(!split){
    b('#71843d',-119,9,-90,-27,-92,-44,-32,-38,6,-73,66,-38,88,23,23,55,-71,67,-52,31);
    oval('#91ae4b',-51,26,39,30);fleck('#bdd572',-51,33,16);
    fleck('#abc659',-89,-15+t*13,11);
  }
  at(split?0:11,0,.07*t,()=>{
    b('#92ad52',-68-x,0,-38,-64,30,-61,69+x,-22,83,26,28,69,-53,44);
    wash('#bfd66d',-62,2,-28,-59,35,-44,63,7,46,43,25,11,-11,0);
    ring('#f4f9b7',5,1,0,49,38,.2,3.45,4.88);
    for(let i=0;i<(split?2:5);i++)fleck(i===1?'#dce980':'#708836',36-i*16,Math.sin(i*4+t)*15,6+i*1.4);
    e('#fffac7',43,-16,6,4);
  },split?.98:1.09,split?.98:.86);
}
function sac(d:Brush,brood:boolean){
  const {t,dark,bone,glow,at,pair,e,oval,b,l,cord,hook,fleck}=d;
  const skin=brood?'#ae4d64':'#55434a',vein=brood?'#ea987e':'#948465',bulge=4*t;
  b(skin,-93,17,-71,-65,-21,-74,68,-49,83,10,42,64,-49,76);
  for(let i=-2;i<3;i++)at(-4,0,i*.33+.16,()=>{
    const y=i*20;
    hook(vein,10,-51,y,-1,y-18,54,y-4);
  });
  if(brood){
    pair(s=>{
      oval('#833548',-31,61,24,15,-.27);
      hook('#f78a7b',12,29,39,7,91,-39,88+s*t*11);
    });
    oval('#753041',-22,0,49,49);
    oval('#e49e5e',-22,0,41+bulge,39);
    for(let i=0;i<5;i++)fleck('#feda8e',-21+23*Math.cos(i*1.257),22*Math.sin(i*1.257),10+i%2*2);
    fleck('#ffc35b',-21,0,11);
    l('#fff1c4',5,-54,-7,-50,-22,-29,-33);
    pair(()=>{fleck(glow,56,20,6);hook('#c5636a',17,18,50,-21,77,-77,41+bulge)});
  }else{
    oval('#27212a',-26,-6,42,40);oval('#839345',-26,-6,36,30+bulge);
    pair(()=>{
      hook('#ae935e',12,-42,38,6,80,47,39);
      for(let i=0;i<3;i++)e('#261c28',-68+24*i,67+8*Math.sin(t+i),6,3,i);
    });
    // Separate the rasp from the crop with a flexing, ribbed throat.
    const reach=96+t*12;
    cord('#44323c',59,37,0,reach,0);
    for(let i=0;i<3;i++)oval(i===1?vein:skin,47+i*(reach-47)*.33,0,15,37-3*i);
    at(reach,0,-.21+.08*t,()=>{
      oval('#a39672',0,0,34,47);oval(dark,4,0,26,39);
      for(let j=0;j<11;j++)at(4,0,j*.571,()=>{
        const x=22+10*Math.abs(Math.sin(j*.571));
        hook(bone,8,x,1,x-9,1,8+j%3*3+t*3,5);
      });
      fleck('#afbb69',8,3,8);
    });
  }
}
function stalker(d:Brush){
  const {t,dark,bone,glow,at,pair,e,oval,p,l,cord,hook}=d;
  at(-66,0,t*.35,()=>{cord('#486350',10,0,0,-53,5,-85,-29,-109,-10);hook(bone,10,-109,-10,-119,-3,-124,14)});
  pair(s=>{
    for(const i of [-1,1]){
      const x=i*54+i*t*s*17;
      cord('#476452',15,i*24,13,i*21-19,54,x,66);
      oval(willow,x,66,14,11);
      for(let j=-1;j<2;j++)hook(bone,5,x+6,66+6*j,x+21,65+7*j,x+23,62+8*j);
    }
  });
  oval('#537762',-22,0,72,37);
  for(let j=0;j<5;j++){
    const x=23-j*20;
    pair(()=>hook('#314a40',9,x,9,x-20,14,x-20,33));
    hook('#d7daa8',13,x,0,x-24,-7,x-35,2);
  }
  at(53+6*t,0,-.13*t,()=>{
    pair(()=>{p(willow,-19,9,-26,43,12,22);p('#bb957c',-10,15,-20,34,2,20);oval(willow,16,13,21,17)});
    oval('#6b9273',0,0,36,31);
    pair(()=>{l(dark,9,11,8,22,21);e(glow,16,14,6,4,.65);e(dark,17,14,4,1);l(bone,2,31,10,51,23)});
    oval('#a4b681',29,0,11,15);e(dark,37,0,6,8);
  });
}
function watcher(d:Brush){
  const {t,dark,at,pair,e,oval,p,b,l,cord,hook}=d;
  pair(s=>at(6,11,.11*s*t,()=>{
    p('#989eac',29,4,9,57,-66,88,-41,56,-105,48,-49,13);
    p('#c5c6cb',20,18,11,48,-77,51,-49,13);
    l('#575670',4,-72,41,-29,37,-24,22,3,23);
    cord('#9999a4',13,0,25,24,66,59,36);
    for(let j=0;j<3;j++)hook('#e6e3d7',6,56,37,75,31+j*8,83,32+j*7);
  }));
  p('#d5d5d3',-93,0,-52,-34,16,-32,45,0,16,32,-54,34);
  l('#676581',4,-85,1,-48,9,-32,-6,-29,-27);
  oval('#74798b',35,0,37,31);
  b('#f6eee1',12,-21,45,-28,73,0,45,28,12,21);
  pair(()=>{e('#373645',39,11,6,4,-.23);l('#848197',2,39,14,49,16,55,11)});
  e(dark,57,0,3,4);p('#b9baca',11,-30,23,-15,22,14,11,30,-7,8,-4,-23);
}
function scavenger(d:Brush,bird:boolean){
  const {c,t,pair,l,hook}=d;
  const source=LOOKS[bird?'shrike_masked':'hound_gravemaw'];
  const parts=source.parts.map((part,i)=>{
    if(part.kind==='brushTail')return {...part,rot:(part.rot??0)+t*.35};
    if(part.kind==='barredPinion'||part.kind==='splitQuills')return {...part,rot:(part.rot??0)+t*(part.y&&part.y>0?1:-1)*.24};
    if(part.kind==='runningHaunch'||part.kind==='reachingPaw')return {...part,x:(part.x??0)+.16*t*(i%2?1:-1)};
    return part;
  });
  paintLook(c,77,{parts},lookPalette(bird?'#857fa4':'#7e715e',bird?'feather':'fur'));
  if(bird)pair(()=>{
    hook('#362c47',9,20,11,-2,29,-32,21);
    hook('#f9deb0',6,9,9,18,25,33,20);
    hook('#716194',11,-40,6,-94,12,-120,24+t*5);
  });
  else pair(()=>{
    for(let j=0;j<3;j++)hook('#544536',8,14-j*12,18,0-j*12,39,-23-j*12,30);
    l('#c28963',4,30,22,54,19,47,31);
  });
}
plate('bog_dweller','Beast','sod backed crawler','paired mire glands',23,dweller);
plate('quag_gel','Mass','creeping gel','splitting pseudopods',23,d=>quag(d,false));
plate('quag_gelling','Mass','gel bud','trapped bubbles',10,d=>quag(d,true));
plate('bloat_mother','Mass','clutch carrier','amber nursery',30,d=>sac(d,true));
plate('marsh_stalker','Beast','barbed cat','quills and long tail',23,stalker);
plate('pale_watcher','Spirit','grave statue','folded stone wings',21,watcher);
plate('carrion_shrike','Winged','bone masked shrike','barred flight feathers',20,d=>scavenger(d,true));
plate('gravemaw_hound','Beast','carrion hound','bare ribs and scavenger jaw',23,d=>scavenger(d,false));
plate('charnel_glutton','Mass','carrion crop','bile paunch and rasp',23,d=>sac(d,false));
