import {study as plate} from './pageForty';
import type {Brush} from './portraitInk';

import {paintLook,lookPalette} from '../vis/parts';
import {LOOKS} from '../../data/looks';

function larva(d:Brush,queen:boolean){
  const {t,glow,at,pair,e,oval,ring,cord,hook,fleck}=d;
  const shell=queen?'#dbc18a':'#e9dcb5';
  for(let j=0;j<7;j++){
    const y=14*Math.sin(j*.7+t)-6;
    at(-82+j*23,y,.22*Math.cos(j*.7+t),()=>{
      const r=(queen?50:35)-Math.abs(j-2)*4;
      oval(shell,0,0,23,r);
      ring('#ad966d',3,-4,0,11,r-5,.08,1.59,4.66);
      pair(()=>e('#957960',4,r-7,3));
    });
  }
  if(queen)pair(s=>{
    for(let j=0;j<3;j++)oval(j===1?'#ede1ab':'#c4aa6f',-67+j*24,34+j*7+t*4*s,19,17);
    cord('#94713f',4,58,11,56,51,86,65+8*t*s);fleck(glow,86,65+8*t*s,6);
  });
  at(66,-8+t*4,0,()=>{
    oval('#b79969',0,0,23,25);
    pair(()=>{hook('#6c4838',11,9,16,44,22,43,4+t*3);e('#674936',6,19,4)});
  });
}
const russet='#a76439',honey='#db9e40';
function gaster(d:Brush,replete:boolean,i:number,end:boolean){
  const {t,pair,e,oval,ring,wash,hook}=d;
  const r=replete?74:58;
  oval(replete?honey:'#985432',0,0,72,r);
  ring(replete?'#f8cf67':'#c28148',7,-6,0,31,r-5,0,1.54,4.78);
  if(replete)wash('#ffe487',-61,-9,-31,-66,14,-67,28,-31,-18,-32);
  if(end)hook(replete?'#b1792d':'#753b2f',16,-53,0,-81,4,-94,9*t);
  else pair(()=>e('#683934',5,r-14,6,4+i*.5));
}
type Caste='worker'|'soldier'|'forager'|'tender'|'alate'|'matriarch'|'major'|'gluewright'|'porter'|'replete';
function ant(d:Brush,kind:Caste){
  const {c,t,glow,at,pair,tint,shade,e,oval,ring,b,wash,l,cord,hook,fleck}=d;
  const major=kind==='major',queen=kind==='matriarch',soldier=kind==='soldier',full=kind==='replete';
  const color=full?honey:queen||soldier?'#87492e':major?'#a34b2d':kind==='tender'?'#bf8653':russet;
  const k=major?1.1:soldier?.86:queen?.8:.65;
  const pal=lookPalette(color,'chitin');
  // Keep the game's narrow petiole, bent feelers, six knees and mandibles.
  const original=LOOKS.formic_worker.parts;
  cord(shade(color,.28),14,5,0,major?69:52,0);
  paintLook(c,78,{parts:original.map(v=>{
    if(v.kind==='antStride')return {...v,rot:.135*t,scale:queen?1.15:major?1.1:.94};
    if(v.kind==='elbowFeelers')return {...v,x:.62,rot:-.16*t,scale:major?1:.83};
    if(v.kind==='antHead')return {...v,x:major?.83:.69,scale:k};
    return {...v,scale:full||queen?1.09:.93};
  })},pal);
  pair(()=>{
    const x=major?65:54;
    if(queen||major)hook(tint(color,.12),11,6,6,-13,32,-39,34);
    e('#391d1f',x+k*16,22*k,6);e(glow,x+k*16+1,22*k-2,2.7);
    if(major||soldier){
      hook('#4b2624',major?16:11,x+k*34,16,125,47,major?142:119,3+t*6);
      hook(tint(color),9,x+6,5,x-11,31,x-28,18);
    }
    if(queen)hook('#c57946',15,29,17,-24,62,-72,54+8*t);
  });
  wash(tint(color,.41),-2,-7,6,-20,22,-9,15,-12);
  wash(tint(color,.38),-84,0,-62,-32,-24,-19,-45,-14);
  ring(shade(color),4,-43,0,10,24,0,-1.7,1.7);
  if(kind==='forager'){
    at(88,0,-1.04+.13*t,()=>{
      b('#75984a',0,0,24,-32,72,-23,94,0,50,19,19,14);
      l('#d4d76e',4,-3,1,74,-4);l('#537335',3,34,-2,56,-18);
    });
  }else if(kind==='porter'){
    for(const [x,y] of [[-68,-17],[-39,13],[-53,37]])oval('#f0dfb6',x,y,23,14,-.21+t*.17);
    pair(()=>hook(color,9,5,12,-19,54,-51,46));
  }else if(kind==='alate'){
    pair(()=>at(14,9,.16*t,()=>{
      for(const a of [-.17,-.79])at(0,0,a,()=>{
        c.globalAlpha=.79;b('#efd7ac',7,0,-57,-23,-135,-16,-146,14,-97,21,-34,16);
        l('#936642',3,1,0,-109,1);l('#fff6db',3,-32,2,-80,-13);
      });
    }));
  }else if(soldier){
    pair(()=>hook('#c6824c',11,3,11,-13,47,-27,34));
    l('#e3a05d',4,-73,-16,-56,0,-73,16);
  }else if(kind==='tender'){
    pair(()=>{
      cord('#dfab60',6,3,14,-15,55,-54,49);
      for(let j=0;j<4;j++)l('#fff0b4',4,-18-9*j,44,-16-10*j,65-j*2+t*6);
    });
  }else if(kind==='gluewright'){
    pair(()=>{oval('#a86a40',-55,29,25,23);fleck('#f5bf65',-64,34,13)});
    cord('#dac989',5,-80,0,-110,23,-127,-4+t*13);
  }else if(full)fleck('#ffdd71',-46,0,22);
}
function mound(d:Brush){
  const {t,bone,at,e,oval,ring,b,hook,fleck}=d;
  for(let i=0;i<11;i++)at(0,0,.571*i,()=>hook('#9c7641',9,38,2,79,-34,99,11));
  b('#7e5438',-83,-12,-53,-80,16,-66,86,-33,76,41,11,71,-36,79,-86,35);
  oval('#b3854d',-10,0,58,52);e('#392422',-10,-3,40,32);
  ring('#deb576',5,-11,-3,46,39,0,1.4,4.6);
  for(const [x,y] of [[-54,-29],[22,38],[52,18]])oval(bone,x,y,16,11,-.64);
  at(t*13,-4,.35,()=>ant(d,'worker'),.35);
  for(let j=0;j<7;j++)fleck('#b6905b',-52+j*18,-53-j%2*7,6);
}

plate('giant_maggot','Coiled','soft larva','paired feeding hooks',18,d=>larva(d,false));
plate('maggot_queen','Coiled','egg laden larva','luminous feelers',39,d=>larva(d,true));
plate('formic_worker','Arthropod','worker ant','elbow feelers',12,d=>ant(d,'worker'));
plate('formic_soldier','Arthropod','guard ant','dark mandibles',15,d=>ant(d,'soldier'));
plate('formic_forager','Arthropod','leaf cutter','fresh cutting',14,d=>ant(d,'forager'));
plate('formic_tender','Arthropod','nursery ant','stridulation combs',16,d=>ant(d,'tender'));
plate('formic_alate','Arthropod','winged ant','two pairs of veil wings',18,d=>ant(d,'alate'));
plate('formic_matriarch','Coiled','colony mother','articulated abdomen',29,d=>ant(d,'matriarch'),(d,i,end)=>gaster(d,false,i,end));
plate('formic_burrow','Fixture','earthen mound','open gallery and eggs',25,mound);
plate('formic_major','Arthropod','battering ant','large head and pincers',23,d=>ant(d,'major'));
plate('formic_gluewright','Arthropod','resin ant','adhesive bladders',20,d=>ant(d,'gluewright'));
plate('formic_porter','Arthropod','brood carrier','ivory eggs',22,d=>ant(d,'porter'));
plate('replete_foldmother','Coiled','honey ant','translucent stores',27,d=>ant(d,'replete'),(d,i,end)=>gaster(d,true,i,end));

type Mantis='emerald'|'duelist'|'headsman'|'augur'|'penitent';
function mantis(d:Brush,kind:Mantis){
  const {t,dark,at,pair,layer,tint,shade,e,oval,b,l,cord,hook,fleck}=d;
  const duel=kind==='duelist',heavy=kind==='headsman',seer=kind==='augur',prayer=kind==='penitent';
  const jade={emerald:'#429957',duelist:'#80ae49',headsman:'#526337',augur:'#b5bd55',penitent:'#557e44'}[kind];
  const ivory=seer?'#ffffaf':'#e3edab',dx=t*(seer?-15:prayer?19:5);
  pair(s=>{
    for(const j of [-1,1]){
      const foot=(j===1?26:-96)+s*t*j*8;
      const hip=-18+j*13+dx,knee=j===1?13:-60;
      cord(shade(jade,.16),7,hip,11,knee,55);
      fleck(jade,knee,55,7);l(shade(jade),6,knee,55,foot,87,foot+j*14,96);
      l(ivory,2,knee,55,foot,87);
    }
    if(heavy)oval('#989353',-4,25,22,15,.58);
    if(prayer)hook(jade,24,-14,9,-43,69,-106,58);
  });
  at(dx,0,0,()=>{
    b(jade,-112,0,-51,-29,-23,-23,9,0,-19,25,-62,26);
    pair(()=>hook(tint(jade),10,-19,7,-51,24,-98,2));
    cord(jade,18,-21,0,52,0);l(ivory,4,-6,-5,38,-5);
    pair(s=>{
      at(13,9,prayer?-.24+t*.17:heavy?-.19*t:.10*t,()=>{
        if(duel&&s===1){
          cord(jade,13,0,0,12,56,50,61);
          layer('board',()=>at(41,66,.19*t,()=>{
            b('#68883b',-42,1,4,-31,48,0,12,24,-20,22);
            hook('#b5cc73',12,-31,3,11,6,42,0);
          }));return;
        }
        const reach=heavy?112:seer?62:prayer?71:duel?116:94,elbow=heavy?76:seer?40:54;
        cord(jade,heavy?20:12,0,9,16,elbow);
        cord(jade,heavy?22:13,16,elbow,reach-18,elbow+9);
        hook(ivory,heavy?30:14,reach-21,elbow+9,reach+14,elbow,reach-8,prayer?1:19);
        for(let j=0;j<3;j++)hook(jade,6,35+j*12,elbow+2,44+j*11,elbow-3,49+j*10,elbow-12);
      });
      const h=seer?69:33;
      l('#c3ce77',4,49,9,73,h,104+6*t,h+9*t);
      if(seer)fleck('#fbf283',104+6*t,h+9*t,8);
    });
    layer('head',()=>{
      b(jade,28,0,32,-35,57,-29,77,0,57,29,32,35);
      pair(()=>{oval('#435c31',52,21,12,10);fleck(ivory,55,20,7);e(dark,58,21,3)});
      hook('#d2d484',9,44,0,62,-4,74,2);
    });
  });
}
function beetle(d:Brush,n:number){
  const {t,dark,bone,gold,pair,shade,e,oval,ring,b,l,cord,hook,fleck}=d;
  const roll=!n,rhino=n===1,shell=roll?'#948371':rhino?'#b68138':'#685335';
  pair(s=>{
    const count=roll?7:3;
    for(let j=0;j<count;j++){
      const x=39-j*(roll?16:36),tip=x+(roll?-6:39-j*39)+9*t*s*(j%2?1:-1);
      cord(shade(shell),roll?7:10,x,17,x+9,43,tip,roll?60:74);
      hook('#c0a675',7,tip,roll?60:74,tip-6,76,tip-12,roll?66:83);
    }
    l('#b6986a',5,46,6,84,41,105,47+13*t);
  });
  oval(shade(shell),53,0,28,32);
  if(roll){
    for(let i=0;i<7;i++){
      const w=51-(i-3)**2*2;
      const x=-65+i*19+t*(i-3)*2;
      b(shell,x-27,0,x-8,-w,x+26,-w,x+13,0,x+26,w,x-8,w);
      ring('#c6b99a',4,x+11,0,24,w-4,0,1.86,4.46);
    }
  }else if(rhino){
    oval('#6e4d29',-14,0,68,57);
    pair(()=>{
      b(shell,-84,2,-49,59,16,59,36,3);
      for(let j=0;j<3;j++)l('#eeba62',3,-62+j*10,14+j*11,-10,13+j*12,24,8+j*12);
    });
    oval('#9d6a2c',32,0,25,42);
    hook('#d8ad6d',20,60,0,109,9,122,-13+t*6);hook(bone,9,88,4,117,18,122,12);
  }else{
    oval('#b9823c',3,0,53,39);oval('#ce9c4d',-36,0,48,47);
    pair(()=>{oval('#989343',-52,28,32,25);fleck('#d3cd61',-56,29,17);l('#604634',6,-11,27,20,17)});
    cord(shell,16,36,0,86,0);oval('#c68f4c',88,0,9,14);e(dark,91,0,5,8);
    for(let i=0;i<3;i++)fleck('#d8ed79',102+10*i+t*6,i*8-9,5-i);
  }
  pair(()=>fleck(roll?dark:gold,67,18,5));
}
function silk(d:Brush,widow:boolean){
  const {c,t,bone,pair,ring,l,fleck}=d;
  const source=LOOKS[widow?'spider_redwidow':'spider_orbweaver'];
  const parts=source.parts.map((part,i)=>{
    if(part.kind==='arachnidLeg')return {...part,rot:part.rot!+(i%2?-1:1)*t*.135,scale:part.scale!*(i===3?1.29:widow?1:1.05)};
    if(part.kind==='spiderFangs')return {...part,rot:t*.24};
    return part;
  });
  paintLook(c,69,{parts},lookPalette(widow?'#533d56':'#b9af76','chitin'));
  if(widow){
    pair(()=>{ring('#aa5766',4,-41,0,43,39,.2,.85,2.09);fleck('#f87571',42,10,4)});
  }else{
    pair(()=>{for(let j=0;j<3;j++)fleck(bone,-64+j*16,20+j%2*6,4)});
    l('#ece6c5',3,-87,0,-112,7*t,-124,-5);
  }
}

plate('emerald_mantis','Arthropod','leaf green mantis','folding forelegs',18,d=>mantis(d,'emerald'));
plate('mantid_duelist','Arthropod','feinting mantis','single leaf guard',17,d=>mantis(d,'duelist'));
plate('mantid_headsman','Arthropod','heavy mantis','paired cleaving limbs',25,d=>mantis(d,'headsman'));
plate('mantid_augur','Arthropod','dowsing mantis','long sensory bulbs',15,d=>mantis(d,'augur'));
plate('mantid_penitent','Arthropod','coiled mantis','folded leaf wings',16,d=>mantis(d,'penitent'));
plate('pillbug_redoubt','Arthropod','woodlouse','seven sliding plates',23,d=>beetle(d,0));
plate('bronze_scarab','Arthropod','bronze scarab','forked horn',22,d=>beetle(d,1));
plate('bombardier_beetle','Arthropod','bombardier','twin acid glands',19,d=>beetle(d,2));
plate('orb_weaver','Arthropod','orb weaver','silk spinnerets',23,d=>silk(d,false));
plate('widow_matron','Arthropod','brood spider','red hourglass',29,d=>silk(d,true));
