import {study} from './passSixteen';
import type {Brush} from './portraitInk';
import {pulseAt,swayAt} from './livingMotion';
import {coat,hand,sleeve} from './tollRoad';

const umber='#674034',cedar='#946342',moss='#727646',linen='#d8be8f',saffron='#e0ac32';
function wayfarer(d:Brush,hunter=false){
  const {t,dark,bone,gold,glow,at,pair,e,oval,p,b,l,cord,hook,fleck,halo}=d;
  const cloth=hunter?moss:linen;
  const beat=d.phase??d.stride;
  const search=pulseAt(d.phase,hunter?2.56:3.12,4);
  const listen=pulseAt(d.phase,hunter?3.44:2.52,4);
  coat(d,cloth,1,hunter?'light':'heavy');
  if(!hunter)pair(s=>{
    const fold=12*swayAt(beat,1.22*s);
    b(linen,17,3,-39,41,-108+14*s*t,44+fold,-88,9,-102,-5);
    l(bone,4,-12,17,-64,24,-90+11*s*t,33+fold*.76);
  });
  pair(s=>{
    const x=24+s*t*19+(s>0?20:hunter?-60:-11)*search;
    if(s<0){
      hand(d,cloth,x,56-9*search,15);
      return;
    }
    if(beat===undefined)hand(d,cloth,x,56,15);
    else sleeve(d,cloth,x,56,15);
    at(x,56,-.22+t*.14+(hunter?.49:.38)*search+.13*swayAt(d.stride,1.26),()=>{
      if(hunter){
        if(beat===undefined)l(linen,2.5,-85,16,0,41+t*11,84,16);
        else l(linen,2.5,-85,16,84,16);
        cord(cedar,6,-85,16,-78,3,-56,-1,0,3,50,-4,78,4,84,16);
        l(umber,13,-16,1,12,1);
      }else{
        cord(cedar,6,-113,0,64,0);
        hook('#c49454',12,43,0,89,18,88,-5);
        l(bone,3,55,-6,57,6,61,6,62,-6);
        if(beat!==undefined)l(gold,3,88,-5,74,1);
        halo(glow,74,1,35+16*listen+5*swayAt(beat,1.21));fleck(glow,74,1,10+3*listen);
      }
      oval('#ca946a',1,0,11,9);
    });
  });
  p(cedar,-84,-31,-42,-35,-37,32,-81,34);
  p('#b17b44',-69,-34,-39,-34,-44,33,-63,32,-72,0);
  for(const s of [-1,1]){
    l(umber,6,-84,s*21,-43,s*20);l(gold,4,-65,s*16,-65,s*24);
  }
  if(hunter)for(let i=0;i<3;i++)at(-17,-27,.21+.16*i+.085*swayAt(beat,.45*i)+.12*search,()=>{
    const pull=i===2?23*pulseAt(d.phase,2.86,6):0;
    cord(cedar,4,6,0,-72-pull,0);p('#edcd8c',-60-pull,0,-90-pull,-8,-80-pull,0,-90-pull,8);
  });
  else cord('#968354',13,-80,-36,-80,36);
  at(27+3*t,0,.13*t+(hunter?-.4:.32)*listen,()=>{
    b(cloth,-54,0,-22,-41,12,-35,34,-18,34,20,12,37,-24,40);
    oval('#d29869',12,0,26,25);
    if(!hunter)b(bone,19,-24,57,-15,53,2,46,23,19,25,32,6);
    b(hunter?'#734c34':'#c2a075',-15,0,12,-30,28,-24,5,-9,16,-4,2,13,23,25,3,27);
    l(hunter?'#b6bb77':bone,5,14,-31,-11,-27,-23,0,-12,27,12,31);
    pair(()=>{fleck(dark,23,12,4.6);e('#efad79',30,15,4)});
    e('#eab183',34,0,8,6);
  });
}
function thief(d:Brush,heavy=false){
  const {t,dark,bone,gold,glow,at,pair,oval,ring,p,b,l,cord,hook,fleck,gem}=d;
  const bag=heavy?1:.63;
  const {phase,stride}=d,beat=stride??phase;
  const check=pulseAt(phase,1.3,4)-.78*pulseAt(phase,4,5);
  const lag=swayAt(beat,heavy?1.15:.72);
  const spring=stride===undefined?0:Math.sin(stride*2-.65);
  coat(d,'#50684b',.85,heavy?'heavy':'light');
  pair(s=>{
    const x=(heavy?14:36)+s*t*(heavy?12:26)-12*s*check;
    const y=58+(heavy?8:4)*s*lag;
    cord(saffron,13,-7,19,-27,52,x,y);
    at(x,y,.28*t+.34*s*check+.13*lag,()=>{
      if(!heavy||s>0){
        cord(umber,6,-14,0,18,0);
        p('#e7d096',10,6,16,-8,41,-5,59,-14,41,6);
        l(gold,5,14,-9,14,9);
      }else oval('#996038',-9,0,22,12);
      oval('#f4c647',0,0,11);
    });
  });
  // Loose coins land in sequence, inside the same transform as the pack.
  at(-54+5*spring,(heavy?7:5)*lag,.13*t+.16*lag,()=>{
    if(heavy){
      p(umber,-43,-51,21,-51,29,-41,27,51,-43,51);
      pair(()=>{l('#b78141',8,-36,47,24,47);fleck(gold,-32,47,5)});
    }
    b('#af6c35',-47,1,-40,-44,13,-49,42,-31,39,33,18,51,-41,44);
    oval('#5f3831',-1,0,31,38);
    for(const [x,y] of [[-13,-22],[-19,2],[1,-11],[6,23],[-13,19],[9,6],[10,-26]]){
      const hop=beat===undefined?0:pulseAt(beat*2,1+x*.053+y*.018,6);
      const cx=x+(heavy?4:7)*hop,tilt=.55+.32*hop;
      oval(gold,cx,y,13,11,tilt);ring(glow,2,cx,y,8,6,tilt);
    }
    pair(()=>{cord(umber,6,-39,28,9,37,39,23);l(gold,3,-16,29,-17,38,-10,39)});
  },bag);
  at((heavy?35:22)+4*spring,0,.14*t+(heavy?.31:.51)*check,()=>{
    pair(s=>{
      // A single continuous, swept ear from the cheek to the tip.
      const twitch=13*pulseAt(phase,3.2+s*.76,16)+4*swayAt(stride,s);
      b(saffron,16,17,-23,23,-63,57+s*6*t+twitch,-14,60,13,42);
      hook('#af6239',12,-2,34,-23,46,-51,55+s*6*t+twitch);
      if(s<0)ring(gold,4,-11,53+.22*twitch,8);
    });
    oval('#e7b735',0,0,36,32);
    pair(()=>{
      p(dark,-7,23,18,9,29,11,19,22);
      fleck('#fff4c4',17,16,5);
      l(umber,3,36,0,29,17,16,25);
      p(bone,29,14,38,18,33,9);
    });
    p('#ffda58',6,-7,39,-8,49,1,27,8,6,6);
    l('#607b4c',9,-11,-30,-28,0,-12,30);
    if(heavy)gem('#64d9ac',-19,0,14);
  });
}
study('wayfarer_hunter','Human','trail bow','olive hood and three ochre flights',18,d=>wayfarer(d,true));
study('wayfarer_pilgrim','Human','walking light','linen cowl and a hooked lantern staff',18,d=>wayfarer(d));
study('gilded_scamp','Gilded','two knives','swept ears and loose change',13,d=>thief(d));
study('gilded_hoarder','Gilded','vault carrier','green clasp and a brimming pack',18,d=>thief(d,true));
