import {wingBeat} from './wingMotion';
import {study} from './passNine';
import {footfall,pulseAt,rimeInclination,swayAt} from './livingMotion';
import type {Brush} from './portraitInk';
import {feet,whiskers} from './snowfieldStudies';
import {crab} from './drylandStudies';
import {swift} from './dripstoneStudies';
import {next} from './pageForty';
const slate='#60677d',milk='#ede5cf',soot='#37303a',ice='#aff4ff',wheat='#e5ba78',clay='#a76338',dust='#cb8f4c',bark='#674334',smoke='#92847a';

// The sett carries one broad locked facet on its matriarch, a scattering
// of smaller facets on its tunable young. The white blaze clears both.
function brock(d:Brush,old:boolean){
  const {t,at,pair,tint,e,oval,p,b,l,hook,fleck}=d;
  feet(d,soot,49,52,22,14,true,.23);
  hook(slate,34,-61,0,-92,2,-110,21*t+11*swayAt(d.phase,1.2));
  oval(slate,-16,0,70,51);
  pair(()=>{
    hook('#999aa7',23,26,18,-2,57,-69,33);
    oval(milk,35,28,13,11);e(soot,36,28,8);
  });
  at(37+6*pulseAt(d.phase,3,4),0,t*.18,()=>{
    b(milk,-19,0,-9,-37,26,-31,69,0,26,31,-9,37);
    pair(()=>{
      b('#282631',-9,23,14,11,48,6,57,8,31,22,0,32);
      fleck('#86dff1',23,16,4.5);
    });
    e(soot,59,0,7,10);whiskers(d,48,8,.49);
  });
  function crystal(x:number,y:number,a:number,k:number,col:string){
    at(x,y,a,()=>{
      p(col,0,0,-13,-10,-37,-12,-62,0,-36,12,-13,10);
      p(tint(col,.53),-1,0,-34,-2,-62,0,-36,-12,-14,-10);
      l(ice,2.5+4*pulseAt(d.stride,x*.04,6),-60,0,-34,-2,-3,0);
      fleck('#ffffff',-35,0,4+1.6*t+5*pulseAt(d.phase,x*.06+.7,6));
    },k);
  }
  pair(()=>{for(let j=0;j<3;j++)crystal(-35+j*25,16,-.6-j*.26,old?.99:.45,old?'#75a5dd':['#a495c5','#82bdbd','#b0caef'][j])});
  if(old){
    pair(()=>crystal(-4,24,-.61,1.35,'#82a1d5'));
    crystal(29,0,0,1.99,'#5684de');
  }
  else for(let j=0;j<3;j++)crystal(-31+j*27,0,0,.8,['#7a83bc','#7db6d8','#85cbc2'][j]);
}

function wick(d:Brush,old:boolean){
  const {t,at,pair,l,hook}=d;
  pair(s=>{
    const plume=swayAt(d.phase,1.72+s*.4),root=swayAt(d.phase,.52+s*.4);
    hook('#6790ac',14,-17,12,-106,12+s*19*t+20*root,(old?-92:-120)+15*root,50+s*31*t+28*plume);
    hook(ice,7,-27,12,-44,51+14*root,-92+11*root,46+s*t*19+22*plume);
  });
  const body=next.get(old?'rimewick_matron':'rimewick')!;
  const crystal=()=>{
    for(let i=0;i<3;i++)at(0,0,i*Math.PI/3,()=>l('#f3fbff',3,-12,0,12,0));
  };
  const phase=d.phase;
  if(phase===undefined){
    body.paint(d);
    at(0,0,(old?.21:-.88)+t*.18,()=>pair(()=>at(old?-45:24,old?31:34,.6*t,crystal)));
    return;
  }
  // Carry the Matron's crystals on the second ring. One always passes
  // behind the head while the opposite crystal comes into view.
  const tilt=old?rimeInclination(t,phase):-.88+t*.18;
  const angle=.74-phase,depth=Math.sin(angle);
  const x=(old?85:79)*Math.cos(angle),y=(old?43:35)*depth;
  const snowflake=(sign:number)=>at(0,0,tilt,()=>at(sign*x,sign*y,.6*t+angle,crystal,1+.22*sign*depth));
  snowflake(depth<0?1:-1);
  body.paint(d);
  snowflake(depth<0?-1:1);
}

function shrike(d:Brush){
  const {t,bone,gold,at,pair,oval,b,cord,hook,fleck}=d;
  const w=wingBeat(d.phase,5,.96);
  const stoop=pulseAt(d.phase,3.1,5),grab=pulseAt(d.phase,4.24,9);
  pair(s=>{
    for(let j=0;j<3;j++)hook(j===1?milk:'#394765',22,-23,0,-79,11*j,-116+12*j,j*(14-9*stoop)+6*t*s+6*w.fan);
    const x=56-31*stoop+20*grab,y=37-13*stoop+9*grab;
    cord(gold,8,9,14,x,y);
    for(let i=0;i<3;i++)hook(bone,6,x-1,y,x+19,y-2+i*7,x+23,y-8+i*7+(i-1)*9*grab);
    at(14,18,.2*t+.27*w.sweep+.59*stoop,()=>{
      for(let j=0;j<6;j++)hook(j<2?'#344565':'#607599',32,7-j*6,21,-7-j*17,109-j*6,-67-j*12+20*w.tip,168-j*(19+2*w.fan));
      b('#829fbb',-54,-2,34,-9,18,76,-77,146,-11,72,-73,83);
      for(let j=0;j<3;j++)hook(ice,10,-14-j*13,25,-1-j*19,52,-27-j*23,87-j*6);
    },1,1-.4*w.fold-.62*stoop);
  });
  oval('#596e94',-6,0,63,26);pair(()=>hook('#b2d3df',11,22,13,-25,32,-80,5));
  oval('#cedae3',42,0,28,27);
  pair(()=>{hook('#30344b',16,64,10,30,19,12,4);fleck(gold,51,13,5)});
  hook(gold,17,62,-1,100,-6,93,15);
}

function crop(d:Brush,i:number,tip:boolean){
  const {t,glow,at,ring,hook,fleck}=d;
  const k=1+.055*Math.sin(i+t*1.8);
  at(0,0,0,()=>{
    next.get('replete_foldmother')!.segment!(d,i,tip);
    ring('#955124',7,-6,0,45,74,0,1.7,4.58);
    for(const [x,y,r] of [[-18,-44,8],[3,-48,4],[-34,-28,5],[-23,32,5]])fleck(glow,x,y,r);
    hook('#c56f28',10,-37,37,0,77,43,37);
  },1,k);
}
function honeypot(d:Brush){
  const {t,dark,gold,glow,at,pair,oval,l,cord,hook,fleck}=d;
  pair(s=>{for(let j=-1;j<=1;j++){
    const step=d.stride===undefined?undefined:footfall(d.stride,s,j+1);
    const x=14+j*43+(step?22*step.reach:d.phase===undefined?t*s*9:0),h=17*(step?.lift??0);
    cord('#ae632b',6,10,6,x,48-h*.45,x+13*j,77-h);
    hook(gold,5,x+j*13,77-h,x+j*17,89-h,x+17+j*21,91-h);
  }});
  // Keep the colony’s bent feelers clear of the new knees.
  oval('#a86528',-20,0,41,26);oval('#d38d38',4,0,23,25);
  cord('#9f5929',15,7,0,38,0);
  at(45,0,.16*t,()=>{
    pair(s=>{
      const tip=34+9*t+14*swayAt(d.phase,s*1.3);
      hook('#733623',12,16,13,52,25,46,1);
      l('#e29f3f',5,8,8,35,37,68,tip);fleck(gold,68,tip,5);
    });
    oval('#cb792b',0,0,27,25);pair(()=>fleck(dark,14,16,6));
  });
  pair(()=>hook(gold,9,7,7,-12,25,-40,8));fleck(glow,-7,0,9+t*2+6*pulseAt(d.phase,.94));
}

function oryx(d:Brush){
  const {t,dark,at,pair,oval,b,l,cord,hook,fleck}=d;
  const switchTip=22*swayAt(d.phase??d.stride,1);
  cord(bark,7,-43,0,-98,0,-118,13*t+switchTip);hook(soot,12,-105,9*t+.6*switchTip,-124,29*t+switchTip,-133,13*t+switchTip);
  pair(s=>{for(const j of [-1,1]){
    const hoof=d.stride===undefined?undefined:footfall(d.stride,s,j===1?0:1,.14);
    const x=j*53+24*(hoof?hoof.reach:d.phase===undefined?-s*t*j:0),y=51-13*(hoof?.lift??0);
    cord('#966043',11,j*29,12,x-16,42,x,y);oval(soot,x+4,y+1,10,6);
  }});
  b('#bd9466',-91,0,-69,-37,5,-23,63,-34,66,0,63,34,5,23,-69,37);
  pair(()=>{hook(milk,11,-63,20,-16,28,17,18);hook(soot,5,-72,23,-16,34,32,22)});
  hook(bark,9,47,0,-12,2,-71,-4);
  at(56-9*pulseAt(d.phase,1.45,3),0,.14*t,()=>{
    pair(()=>{
      oval(wheat,-5,28,23,10,-.63);
      hook(soot,12,3,12,-52,41,-145,57);
      l('#c5b399',3,0,10,-59,39,-136,55);
      for(let j=0;j<4;j++)l(bark,3,-9-j*8,12+j*4,-5-j*8,22+j*4);
    });
    b(milk,-18,0,2,-26,45,-15,55,0,45,15,2,26);
    pair(()=>{hook(soot,9,0,15,28,19,44,3);fleck(dark,14,14,5)});
    l(soot,6,19,0,45,0);oval(soot,48,0,6,10);
  });
}
function hyrax(d:Brush){
  const {t,dark,bone,at,pair,e,oval,b,l,hook,fleck}=d;
  feet(d,bark,44,47,16,17);
  const sniff=pulseAt(d.phase,2,9)+pulseAt(d.phase,3,13);
  oval('#aa7548',-15,0,66,46+4*sniff);
  pair(()=>{hook(wheat,14,17,16,-32,46,-56,20);oval(bark,29,25,11,12);e(wheat,29,25,6)});
  l('#755235',6,-37,0,-15,0);
  at(41+t*6+7*sniff,0,t*.17,()=>{
    b(dust,-23,0,-10,-31,14,-26,39,0,14,26,-10,31);
    pair(()=>{e(wheat,20,10,13,11);fleck(dark,9,17,6);e(bone,33,3,5,2)});
    whiskers(d,25,9,.6);e(soot,28,0,6+sniff,7+2*sniff);
  });
}
function pard(d:Brush,old:boolean){
  const {t,at,pair,e,oval,ring,p,b,l,cord,hook,fleck}=d;
  const col=old?'#bf7833':'#dba148';
  const curl=swayAt(d.phase??d.stride,1.48),snarl=old?pulseAt(d.phase,2.2,5):0;
  at(-49,0,.42*t,()=>{
    cord(col,11,-3,0,-74,-11,-128,27,-122,54,-94,64+16*curl,-81+12*curl,46+16*curl);
    cord(soot,12,-108,55,-91,63+16*curl,-81+12*curl,46+16*curl);
    for(let i=0;i<3;i++)l(bark,5,-70-10*i,11+i*6,-74-10*i,-1+i*5);
  });
  feet(d,col,old?60:64,old?54:46,old?23:18,24,true,old ? .42 : .68);
  b(col,-86,0,-60,-42,-19,-23,36,old?-54:-40,70,0,36,old?54:40,-19,23,-60,42);
  pair(()=>{
    oval(col,25,old?28:19,28,old?17:13,-.32);
    for(const [x,y] of [[-60,12],[-42,21],[-24,9],[-3,14],[20,10],[13,24],[34,26]]){
      ring('#5f3a2e',4,x,y,5,5,.09*x,0,4.64);e(wheat,x,y,2);
    }
    oval(soot,48,23,12);e(milk,48,22,6);
  });
  at(66,0,t*.15,()=>{
    oval(col,0,0,old?33:26,old?31:26);
    pair(s=>{
      if(old)hook(milk,9,23,17,52+8*snarl,26,54+6*snarl,7+5*snarl);
      l(soot,4,4,20,14,15,22,10);
      fleck(s<0&&old?'#a1bcc2':'#694226',10,15,6);
      e(milk,23,9,12,9);
    });
    whiskers(d,23,11,.76);p(soot,24,-6,33,0,24,6);
    if(old)l('#f3ae86',3,0,-28,9,-15,21,-8);
  });
}
function troop(d:Brush,old:boolean){
  const {t,dark,bone,gold,at,pair,e,oval,p,b,l,cord,hook,fleck}=d;
  const fur=old?'#593d36':'#8c5437',mane=old?'#c49d77':'#ae784a',skin=old?'#923e3a':'#62423c';
  const beat=d.stride??d.phase,wind=pulseAt(d.phase,old?3.35:2.1,old?4:7);
  const lag=swayAt(beat,1.2);
  cord(fur,10,-34,0,-117,-18+14*swayAt(beat),-135,43+18*lag,
    -110,59+23*lag,-95+14*lag,42+18*t+21*lag);
  feet(d,skin,47,36,17,d.stride===undefined?10:18,false,.58);
  pair(s=>{
    // One hand bears weight. The other keeps hold of the stone.
    const step=d.stride===undefined?undefined:footfall(d.stride,s,0);
    const swing=step?step.reach:0;
    const free=51+(beat===undefined?23*t:28*swing+9*wind);
    const stone=-43+(beat===undefined?-18*t:17*swing+33*wind);
    const x=s>0?free:stone,y=s>0?66-16*(step?.lift??0):81+14*wind+6*swayAt(d.stride,1.8);
    cord(fur,old?39:29,-10,30,-1+11*swing,76,x,y);
    if(s<0){p(smoke,x-34,y-9,x-13,y-31,x+17,y-24,x+26,y+4,x+9,y+24,x-22,y+18);l('#c7b39a',6,x-26,y-8,x-14,y-23,x+11,y-18)}
    for(let j=-1;j<=1;j++)cord(skin,7,x-1,y+12*j,x+26,y+13*j,x+30,y+9*j);
  });
  oval(fur,-22,0,52,39);
  for(let i=-4;i<=4;i++){
    const wave=swayAt(beat,.38*Math.abs(i)+.42);
    hook(i%2?mane:fur,old?33:26,24,10*i,-8,15*i,(old?-63:-37)-8*wave,
      i*(old?16:14)+i*(old?3:1.5)*wind);
  }
  at(24+6*wind,0,t*.17-.21*wind+.08*lag,()=>{
    pair(()=>{oval(skin,0,34,12);hook(mane,18,15,19,8,53,-24,55)});
    oval(fur,0,0,37,36);
    b(skin,8,-25,64,-21,81,0,64,21,8,25);
    pair(()=>{
      if(old){l('#849399',6,25,13,54,14);hook(bone,8,53,18,82,35,85,16)}
      l(soot,8,22,13,7,27);fleck(gold,15,21,5);e(dark,60,7,6,4);
    });
    l(old?'#dc7353':'#92584a',6,10,0,62,0);
  });
}
function jackal(d:Brush){
  const {t,dark,bone,at,pair,e,oval,b,hook,fleck}=d;
  at(-52,0,.44*t+.2*swayAt(d.stride,1.3),()=>{
    hook(clay,28,0,0,-47,-13,-81,6);hook(soot,17,-47,-2,-70,-3,-92,16);
  });
  feet(d,clay,53,40,14,25,false,.28);
  oval(dust,-7,0,66,31);
  pair(()=>hook(milk,14,20,18,-23,33,-59,11));
  b('#46414a',-71,0,8,-24,42,0,8,24);hook(smoke,10,23,0,13,4,-50,-4);
  at(49,0,t*.19,()=>{
    pair(s=>{
      at(-3,12,t*.15+.32*pulseAt(d.phase,1.4+s*.56,9),()=>{
        b(clay,22,5,-8,36,-47,63,-30,13,-2,-8);
        hook('#70423c',17,6,10,-11,20,-36,49);
      });
    });
    b(dust,-19,0,-6,-34,22,-21,67,0,22,21,-6,34);
    pair(()=>{hook(bone,12,3,21,30,14,47,1);fleck(dark,18,14,5)});
    hook(clay,8,1,0,25,0,48,2);e(soot,56,0,7,8);
  });
}
study('prism_brock','Beast','sett digger','striped snout and tunable facets',20,d=>brock(d,false));
study('prismbrock_matriarch','Beast','prism badger','one locked crystal keel',37,d=>brock(d,true));
study('rimewick','Spirit','rime knot','fork of vapour and ice sparks',13,d=>wick(d,false));
study('rimewick_matron','Spirit','hoarfrost heart','crossing orbits and frozen legs',26,d=>wick(d,true));
study('gale_swift','Winged','sickle wing','blue fork and swept tips',11,d=>swift(d,1));
study('stream_shrike','Winged','stooping shrike','slate mask and hooked beak',27,shrike);
study('replete_foldmother','Coiled','honeypot matron','segmented amber crop',29,honeypot,crop);
study('veld_oryx','Beast','veld grazer','paired straight horns and dark blaze',25,oryx);
study('sun_hyrax','Beast','basking hyrax','sun patch and short paws',12,hyrax);
study('dust_pard','Beast','stalking pard','rosettes and curled tail',23,d=>pard(d,false));
study('mesa_baboon','Beast','mesa thrower','stone in a long arm',21,d=>troop(d,false));
study('pan_jackal','Beast','pan runner','black saddle and scooped ears',19,jackal);
study('vent_crab','Arthropod','smoker crab','smoking vent pair',16,d=>crab(d,1));
study('vent_matron','Arthropod','vent brood-matron','thermal chimneys and spiked shell',40,d=>crab(d,2));
study('larder_pard','Beast','scarred pard','broken rosettes and long canines',35,d=>pard(d,true));
study('baboon_king','Beast','silver mantled alpha','huge ruff and bare red cheeks',35,d=>troop(d,true));
