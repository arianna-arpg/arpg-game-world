import {plate} from './expedition';
import {carrierOffset,footfall,pulseAt,swayAt} from './livingMotion';
import type {Brush} from './portraitInk';

const green='#759a50',jade='#49714a',signal='#bcffcd',rock='#7e7566',slab='#a39778',brass='#c69549',cloak='#615747';
function coil(d:Brush){
  const {t,pair,oval,p,cord,hook}=d;
  const phase=d.phase??d.stride, curl=swayAt(phase,.8);
  pair(()=>{
    hook('#9ab663',19,-21,34,-74,47,-96+13*curl,81+t*9+19*curl);
    hook('#b0c979',17,21,34,-15,48,-33,91);
  });
  p(green,-79,0,-58,-49,28,-69,77,-35,81,28,35,63,-41,53);
  for(let j=-1;j<=1;j++){
    const x=j*31+8*swayAt(phase,j*.88);
    cord(j?jade:'#75944a',16,x+10,-49,x-17,0,x+10,49);
    for(let n=-1;n<=1;n++)oval(j===0?'#adb6a2':'#829383',x,n*23+t*4,11,8);
  }
}
function gape(d:Brush){
  const {t,bone,pair,oval,b,hook,fleck,halo}=d;
  const gape=pulseAt(d.phase,1.34,3);
  b(green,-96,0,-47,-68,32,-59,89,-17,86,31,-28,64);
  b('#372135',-7,0,59,-54,96,-13-22*gape,91,34+11*gape,18,41);
  pair(()=>{
    hook('#aec268',11,17,35,78,58,92,17);
    for(let j=0;j<4;j++)hook(bone,12,16+j*18,23+j%2*12,18+j*19,18,24+j*18,3+j%2*6+t*4+25*gape);
    oval(jade,-16,35,19,15);fleck(signal,-9,35,10);
    halo('#8bf3b6',-9,35,29+31*gape);
  });
  hook('#c76076',9,56,0,97+21*gape,8,117+47*gape,22*t+15*swayAt(d.phase,.97));
}
function wyrm(d:Brush,fight:boolean){
  const {t,at,pair,oval,cord,hook}=d;
  const k=fight?1:.76;
  const ripple=swayAt(d.stride??d.phase,1);
  at(0,0,0,()=>{
    pair(()=>{
      if(fight){
        cord(jade,41,-10,36,-82+23*ripple,89,-38,134);
        at(-40,135,.07*t,()=>!d.world&&coil(d),.62);
      }
      hook('#b6c871',33,39,46,-27,108,-103,73+(fight?0:19*ripple));
    });
    oval(jade,12,0,109,69);
    at(8,0,.02*t,()=>coil(d),1.06);
    pair(()=>{
      hook('#ded8a3',19,60,36,109,101+18*ripple,167,41+t*9-22*ripple);
      hook('#acc870',14,59,51,43,86,-31,89);
    });
    cord(green,57,55,0,134,0);
    at(135,0,-.07*t,()=>!(fight&&d.world)&&gape(d),.68);
  },k);
}
function scales(d:Brush,i:number,tail:boolean){
  const {pair,oval,p,hook}=d;
  // Pulse the sails in order without moving the simulation's trail.
  const surge=pulseAt(d.phase,i*.4,5),flow=swayAt(d.phase,i*.4);
  oval(jade,0,0,73,57+5*surge);
  pair(()=>{
    p(green,-66,0,-32,52,24,57,50,12,44,-1);
    hook('#adb770',13,37,13,18,62,-19,48);
    if(i%5===0)hook('#9db953',33,7,38,-11,112,-79+16*flow,113+33*surge);
    if(tail)hook('#acc281',38,-10,17,-73,78,-143,3+43*flow);
    hook('#546c39',9,1,33,-18,51,-57,22);
  });
  for(let j=-1;j<=1;j++)oval('#94a897',-16+j*23,0,10+5*surge,8+4*surge);
  if(surge>.01)d.halo(signal,5,0,42*surge);
}
function column(d:Brush){
  const {t,bone,pair,oval,ring,p,l,cord,fleck}=d;
  // The column projects past the foot, exposing the three piston flutes.
  const foot=d.stride===undefined?0:Math.cos(d.stride);
  const lift=Math.max(0,-swayAt(d.stride));
  const x=19+(d.stride===undefined?7*t:34*foot);
  const y=-23*lift;
  p(rock,-92,-36,-74,-52,-45,-52,-45,-76,-8,-76,1,-52,18,-48,
    18,48,1,52,-8,76,-45,76,-45,52,-74,52,-92,36);
  pair(()=>{l('#56483f',5,-75,45,-35,45,-35,68);fleck(brass,-27,61,9)});
  oval('#625746',-41,0,45,49);
  for(let j=-1;j<=1;j++)cord(slab,21,-47,j*27,x,j*31+y);
  oval(rock,x,y,52,57);
  oval('#c1ad86',x+8,y,41,48);
  ring(bone,4,x+10,y,35,40);
  const impact=pulseAt(d.stride,0,15);
  if(impact>.01)ring('#efc882',4*impact,x+10,y,53+14*(1-impact),58+12*(1-impact));
}
function bell(d:Brush){
  const {t,gold,at,e,oval,b,l,cord,fleck}=d;
  // The lip hangs from the yoke. The clapper arrives just after the swing.
  const phase=d.phase??d.stride;
  const arc=.2*t+.42*swayAt(phase,.58);
  const strike=11*t+26*swayAt(phase,1.33);
  const echo=phase===undefined?0:pulseAt(phase*2,5.58,6);
  const pivot=phase===undefined?0:-49;
  at(pivot,0,arc,()=>at(-pivot,0,0,()=>{
    cord(cloak,12,-49,-34,-48,34);
    b('#b18541',-59,0,-26,-33,24,-33,49,-66,50,66,24,33,-26,33);
    l(gold,8,-25,-28,-38,0,-25,27);
    oval(gold,45,0,29,59);e('#6c4931',49,0,21,47);
    cord('#e5b661',8,39,0,72,strike);fleck(brass,77,strike,12);
    if(echo>.01){
      d.halo('#ffc46c',56,strike,43*echo);
      d.ring(gold,4*echo,43,0,55-16*echo,94-23*echo,0,-1.12,1.12);
    }
  }));
}
function tomb(d:Brush){
  const {t,bone,at,pair,e,oval,p,l,cord,hook,fleck}=d;
  for(const i of [-1,1])pair(s=>{
    const phase=d.stride===undefined?undefined:d.stride+carrierOffset('primeval_ironbell_leg',i,s)!;
    const y=95+(phase===undefined?7*t*s*i:-19*Math.max(0,-Math.sin(phase)));
    cord(rock,29,i*49,38,i*108,y,i*125,115);
    cord('#c4b794',11,i*80,67,i*109,y);
    at(125*i,115,.1*t*s,()=>!d.world&&column(d),.49);
  });
  cord(cloak,16,-57,0,-157,0);
  at(-155,0,Math.PI,()=>!d.world&&bell(d),.71);
  p(rock,-110,-41,-82,-68,86,-68,113,-38,113,38,86,68,-82,68,-110,41);
  pair(()=>{
    for(let i=-2;i<=2;i++)cord(slab,23,34*i,18,42*i,58);
    cord('#594839',10,-91,51,93,51);
    for(let j=0;j<5;j++)fleck(brass,-65+j*32,52,6);
  });
  pair(()=>{ for(let j=-2;j<=2;j++)hook('#8e7e69',12,j*36,54,j*37,73,j*37-5,88) });
  cord('#594d45',39,-95,0,90,0);
  for(let j=-2;j<=2;j++){
    oval(bone,j*34,0,15,13);
    const toll=pulseAt(d.phase??d.stride,2.54-.46*j,6);
    pair(()=>{
      e('#473936',6+j*34,6,5,4);
      if(toll>.02){d.halo('#ffbd66',6+j*34,6,18*toll);e('#fff6d4',6+j*34,6,3*toll)}
    });
    l(rock,3,j*34+13,-5,j*34+13,5);
  }
  p('#b9a681',80,-35,129,0,80,35,103,0);
}
function toll(d:Brush,keeper:boolean){
  const {t,bone,gold,at,pair,oval,ring,b,l,cord,hook,fleck}=d;
  const phase=d.phase??d.stride;
  if(keeper){
    pair(s=>{
      b(slab,-99,56+s*13*t+18*swayAt(phase,s*1.28),-26,31,15,45,64,21,6,-9,-92,-3);
      hook(cloak,13,2,17,-46,47,-84,26);
    });
    const reach=17*swayAt(d.stride,1.57);
    cord(cloak,13,-4,27,1,69,39+reach,75);
    hook('#9c8f70',40,-21,0,-87,-16,-99,9);l(gold,4,-86,0,-24,-2,18,-21);
    at(37+reach,70,.25,()=>bell(d),.58);
    oval(cloak,17,0,52,39);oval('#312936',42,0,31,30);ring('#d9c693',5,40,0,34,32);
    pair(()=>fleck(bone,51,12,6));
  }else{
    pair(s=>hook(bone,8,-19,24,-93,38+t*s*14,-99+19*swayAt(phase,s),63+14*swayAt(phase,1.1+s)));
    oval('#95846c',-1,0,79,55);
    for(let j=-2;j<=1;j++){
      const pull=10*swayAt(d.stride,1.2-j*.85)-6*pulseAt(d.phase,2-j*.37,5);
      cord(j%2?'#c2b894':slab,14,j*23+pull*.5,-43,j*23-9+pull,0,j*23+pull*.5,44);
    }
    l(cloak,8,39,-39,22,0,39,39);
    pair(()=>{fleck('#cbd5ff',61,19,7);ring('#98949b',6,28+7*swayAt(phase,1.4),43,9,10)});
  }
}
function furnace(d:Brush,child:boolean){
  const {t,glow,at,pair,e,oval,p,l,hook,fleck,halo}=d;
  const ember='#ff712a',crust='#783030';
  const phase=d.phase;
  const heat=pulseAt(phase,2.8,child?6:3);
  if(child){
    const tip=t*31+24*swayAt(phase,1.34);
    hook(ember,17+10*heat,-39,0,-113,34-21*heat,-124-18*heat,tip);
    if(phase!==undefined)hook(glow,8+5*heat,-54,0,-102,24-14*heat,-114-15*heat,tip*.86);
  }
  else{
    halo('#f48729',0,0,127+19*heat);
    for(let j=0;j<9;j++)at(0,0,.698*j+(phase??(.08*t)),()=>{
      const jet=phase===undefined?0:pulseAt(phase*2,j*.698,5);
      hook(j%2?'#ef4922':'#fe9637',20,61,2,86,26,93+12*Math.sin(j+t)+23*jet,52);
      fleck('#ffd067',102+7*t+29*jet,10,3+3*jet);
    });
  }
  oval('#ee5722',0,0,83,child?49:79);
  const rise=(j:number)=>child?6*heat+8*pulseAt(phase,j*Math.PI/2,6):10*heat+6*pulseAt(phase,j*.785,5);
  for(let j=0;j<(child?4:8);j++)at(0,0,j*(child?1.57:.785)+.05*t,()=>{
    const size=child&&j%2?.58:1;
    const lift=rise(j);
    at(lift,0,0,()=>{
      p(j%2?crust:'#a23c26',29,-8,54,-25,75,-17,82,9,66,24,41,12);
      hook('#ffbb4e',7,29,1,44,21,73,26);
    },size);
  });
  halo('#ffb733',0,0,54+11*t+22*heat);
  oval('#ffbc3f',0,0,28,25);e(glow,2,-2,17+4*t+9*heat);
  const face=()=>pair(()=>{
    if(child)hook('#ecc888',14,43,31,6,73+7*heat,-24,50+17*heat);
    l('#512332',13,48,10,61,30);
    e(glow,57,20,7,4,.94);
  });
  if(child&&phase!==undefined)at(0,0,.05*t,()=>at(rise(0),0,0,face));
  else face();
}
function arm(d:Brush){
  const {t,oval,l,hook}=d;
  oval('#86509e',-12,0,73,46);
  for(let j=-1;j<=1;j++){
    const curl=pulseAt(d.phase,2.5+j*.52,4);
    hook('#dbc9d6',25,26,26*j,89+12*curl,23*j+34*curl*j,118+9*t-41*curl,55*j-43*curl*j);
  }
  l('#493457',7,-76,0,-40,-15,-17,13,25,5);
  hook('#dd96ef',8+6*pulseAt(d.phase,2.7),-43,-14,-13,13,28,4);
}
function husk(d:Brush){
  const {t,bone,at,pair,oval,cord,hook,fleck}=d;
  pair(s=>{
    for(let i=0;i<4;i++)hook('#694277',16,-41,27,-110,45+i*22,-119+i*23,7+i*34+t*12*s+14*swayAt(d.phase,i*.97+s));
    cord('#674375',37,-9,56,18,134,115,150);
    cord('#a56bb5',12,0,50,12,133,82,139);
    at(115,150,-.31+s*t*.15,()=>!d.world&&arm(d),.72);
  });
  oval('#794992',-1,0,88,81);
  pair(()=>{hook('#c084b0',18,22,32,-41,105,-113,65);for(let j=0;j<3;j++)fleck('#902b62',-60+j*18,30,8)});
  for(let j=0;j<4;j++)pair(()=>{
    const release=pulseAt(d.phase,1.4+.42*j,4);
    const x=-48+j*26;
    hook('#dcc3bc',12,x,3+18*release,x-22-14*release,71+24*release,x+16,82-j*3);
    if(release>.01)d.halo('#db8ffb',x,0,31*release);
  });
  cord('#684069',13,-72,0,36,0);
  pair(()=>{
    hook('#bf9b78',21,36,41,5,95,-77,86);
    for(let j=0;j<3;j++)fleck('#ffe09e',41-j*16,30+j*8,7-j);
  });
  oval('#432246',72,0,35,45);
  pair(()=>{for(let j=0;j<4;j++)hook(bone,8,46+j*14,28,61+j*13,12,51+j*13,t*5+6+j%2*6+17*pulseAt(d.phase,3.4,8))});
}
function hatchling(d:Brush){
  const {t,dark,pair,oval,ring,hook,fleck}=d;
  const beat=d.phase??d.stride;
  pair(s=>{
    for(let j=-1;j<=1;j++){
      const step=d.stride===undefined?undefined:footfall(d.stride,s,j+1,.35);
      const x=j*67+(step?24*step.reach:d.phase===undefined?t*s*9:0);
      const y=78-(step?21*step.lift:8*pulseAt(d.phase,1+j+s*.33,7));
      hook('#9e8e52',12,17*j,22,j*47,y+5,x,y);
    }
    const snap=pulseAt(beat,2.13+s*.45,6);
    hook('#ead698',12,38,18,103,51+9*snap,106-12*snap,2+8*t+30*snap);
  });
  oval('#bda451',-3,0,82,46);
  for(let i=0;i<4;i++){
    const press=swayAt(beat,1.95-i*.67);
    ring('#776539',6,-39+21*i+7*press,0,17,41+3*press,0,1.51,4.61);
  }
  pair(()=>fleck(dark,52,20,7));
}
plate('primeval_wyrm_head','Coiled','sunder wyrm','twin neck coils and venom teeth',72,d=>wyrm(d,true),scales);
plate('primeval_wyrm_maw','Part','venom jaw','glowing pits',48,gape);
plate('primeval_wyrm_coil','Part','sunder coil','ore nodules',39,coil);
plate('primeval_wyrm_passing','Coiled','passing wyrm','five plate sail rhythm',72,d=>wyrm(d,false),scales);
// Painted mounts use one hundred units per carrier radius. Match the
// carrier to its game radius so each separate part meets the end of its arm.
plate('primeval_ironbell','Construct','walking mausoleum','four columns and a funeral bell',34,tomb);
plate('primeval_ironbell_leg','Part','fluted column','sandstone capital',17,column);
plate('primeval_ironbell_bell','Part','toll bell','swinging clapper',21,bell);
plate('bell_keeper','Upright','funeral keeper','bronze hip chime',18,d=>toll(d,true));
plate('toll_wretch','Mass','wrapped penitent','shroud and collar',11,d=>toll(d,false));
plate('primeval_ashvein','Spirit','furnace sun','convection and cooling crust',81,d=>furnace(d,false));
plate('primeval_velketh','Mass','rooted husk','ivory cage and fractured hands',34,husk);
plate('primeval_velketh_arm','Part','husk hand','three claws',24,arm);
plate('primeval_spawn','Arthropod','newborn scute','hooked pincers',13,hatchling);
plate('primeval_cinder','Spirit','furnace spark','sulfur horns and ember tail',15,d=>furnace(d,true));
