import {study} from './passFourteen';
import type {Brush} from './portraitInk';
import {cinderkin} from './smallSpirits';

const ash='#4a2731',fire='#f77638',coal='#2c2031',wheat='#ffbf72';
function imp(d:Brush){
  const {t,bone,pair,e,p,l,hook}=d;
  p('#c46032',-31,-18,0,-36,36,-27,59,-15,66,0,59,15,36,27,0,36,-31,18);
  pair(()=>{
    p('#d56635',-16,26,10,15,41,18,22,30,-21,43);
    p(coal,16,25,28,9,53,7,45,21);
    p('#ffb340',27,18,42,10,43,20);e('#ffeb86',38,15,2.6);
    p(wheat,-42,26,-13,6,18,7,33,11,6,19,-26,33);
    p('#f1a95e',-9,6,5,-1,36,5,25,10,12,12);
    p(ash,46,23,61,11,62,15,54,23);
    hook(bone,8,53,17,61,16,69,26+t*3);
  });
  p('#eb9046',-11,-5,10,-8,39,0,10,8,-11,5);
  l('#71362a',3,51,0,57,-4,57,5);
}
study('cinderkin','Beast','latching cinderkin','swept brows, bright fangs and hooked hands',11,d=>cinderkin(d,imp));

const goldleaf='#da9c51',frost='#afefff',blood='#b14749',claret='#773042',violet='#9166b1';
function conjurer(d:Brush,n:number){
  const {t,bone,gold,glow,at,pair,shade,e,oval,ring,p,l,cord,hook,fleck,gem,halo}=d;
  const pyro=n===0,cold=n===1,bolt=n===2,occult=n===3;
  const col=['#ad492c','#619ec2','#b4af42',violet][n],light=[wheat,frost,'#fff9ae','#f3a0ed'][n];
  // Long, narrow processional robes for the seated circle, short split sleeves for the storm.
  pair(s=>{
    const x=-78+s*t*8;
    if(occult){
      p('#482b5a',-8,-5,-2,53,-64,62,-99,45,-112,0);
      l(col,8,-29,43,-69,45,-100,21);
      l(gold,3,-15,30,-48,39,-91,25);
      gem(light,-68,28,8);
    }else if(cold){
      p(shade(col),15,12,-33,58,x-26,51,-60,32,x-39,9,-27,-4);
      p(frost,-28,23,x-24,51,-54,19,-83,2);
      l(light,4,-17,19,-33,25,-61,13);
    }else if(pyro){
      p(shade(col),17,21,-40,49,x,42,x-18,27,-54,23,x-30,11,-53,-3);
      hook(fire,13,-10,14,-76,9,x-7,16+t*8);
    }else{
      p(shade(col),-1,2,0,44,-51,45,-80,63,-48,27,-95,18,-43,8,-81,-1);
      p(light,-4,18,-47,36,-39,19,-66,17,-10,7);
    }
    const hand=pyro&&s<0?22:37+t*18*s;
    cord(shade(col),18,-13,32,0,59,hand,56);
    oval(col,-12,42,26,16,.35);oval(bone,hand,56,10,9);
    at(hand,56,s*t*.19,()=>{
      if(pyro&&s>0){
        cord('#79392e',8,-89,0,40,0);
        p(fire,28,-12,55,-25,51,-12,87,7+t*14,49,14,38,24);
        hook(glow,16,34,0,45,-11,69,2+t*11);fleck(glow,32,0,9);
      }else if(cold){
        for(let j=0;j<3;j++)at(5,2,.51*j-.28,()=>{
          const edge=j===1?62:41;
          p(frost,0,1,19,-9,edge,0,19,8);l(col,3,9,2,edge-9,1);
        });
      }else if(bolt){
        l(col,7,-12,0,18,0);
        gem(light,27,0,17);
        l(light,4,34,0,48,-11,47,0,69,6*t);
        halo(light,28,0,24);
      }else if(occult){
        cord(goldleaf,6,-52,0,34,0);hook(wheat,14,31,0,49,11,58,-6+t*8);
        fleck(glow,36,0,6);
      }else{
        hook(fire,12,4,0,8,15,34,2+9*t);fleck(light,6,0,7);
      }
    });
  });
  at(14,0,.1*t,()=>{
    p(col,-65,1,-21,-33,10,-37,39,-27,49,0,31,32,-10,37);
    if(pyro)hook(wheat,9,-3,-26,-24,-8,-64,0);
    if(cold)pair(()=>hook(frost,12,-6,22,-19,41,-56,34));
    if(bolt)gem(light,-17,0,16);
    e(coal,24,0,25,27);
    ring(light,4,26,0,25,29,0,1.76,4.52);
    if(!occult)pair(()=>fleck(light,36,11,5));
    else {gem('#573461',-20,0,17);gem(light,-20,0,7)}
  });
}
function demon(d:Brush){
  const {t,bone,glow,at,pair,oval,p,b,cord,hook,gem}=d;
  pair(s=>{
    at(-12,18,.19*t,()=>{
      p(claret,28,8,-33,88,-43,63,-79,107,-80,72,-115,79,-87,44,-133,38,-55,11);
      b(blood,5,22,-26,76,-43,57,-69,89,-76,54,-90,46,-45,27);
      for(let i=0;i<3;i++)hook('#ea8a70',6,4,16,-29,36,[-33,-79,-115][i],[88,107,79][i]);
    });
    const x=53+20*t*s;
    cord(blood,24,-26,21,3,83,x,81);
    oval('#b74744',x,81,16,13);
    for(let i=-1;i<=1;i++)hook(bone,8,x+8,80+9*i,x+48,76+11*i,x+42,45+7*i);
    oval(blood,0,42,24,19);
  });
  b(claret,-74,8,-14,-53,26,-39,52,0,26,39,-18,47);
  for(let i=0;i<3;i++)pair(()=>hook('#e1746c',8,-11-i*16,0,5-i*16,17,-13-i*16,27));
  at(32+6*t,0,.11*t,()=>{
    pair(()=>{
      hook(bone,18,0,23,-37,53,13,68);
      hook(wheat,8,4,20,-21,51,3,62);
    });
    p(blood,-31,-26,17,-36,52,-24,62,0,52,24,17,36,-31,26);
    pair(()=>{
      p(coal,-5,26,18,9,43,7,30,23);
      p(glow,11,20,36,10,26,20);
      p('#df6751',-31,41,-8,9,12,4,29,8,-7,19);
      hook(bone,8,49,17,66,21,70,10);
    });
    p(coal,40,-10,57,-17,64,0,57,17,40,10);for(let j=-1;j<=1;j++)hook(bone,6,43,j*8,54,11*j,56,8*j-4);gem('#f29471',-6,0,9);
  });
}
function horror(d:Brush){
  const {t,bone,at,pair,p,b,cord,hook,fleck}=d;
  pair(()=>{
    p('#713444',25,23,-32,92,-86,111,-72,76,-104,49,-54,10);
    for(let i=0;i<3;i++)hook('#b76576',7,4,24,-28,48,-81-i*6,99-i*25);
    cord(claret,14,-38,18,-62,65,-22,78+t*13);
  });
  b('#8d414a',-116,0,-63,-56,33,-69,93,-35,93,34,21,69,-71,56);
  pair(()=>{
    for(let j=0;j<3;j++)hook('#ae5362',11,-86+21*j,10,-31+15*j,23,5+j*11,52);
    for(const j of [0,1,2])fleck('#ffb2bd',49-j*19,39+j*5,6-j);
    hook('#cb5b74',13,50,28,126,60+t*24,104,87+t*9);
  });
  at(67,0,.12*t,()=>{
    const h=25+7*t;
    p(coal,-h,-22,2,-45,h,-37,h+7,0,h,37,2,45,-h,22);
    for(let i=-2;i<=2;i++){
      hook(bone,8,-h+4*i*i,i*14,-h+16,i*13,3+5*t,i*15-6);
      hook('#f9be9a',8,h+3-i*i,i*15,h-4,i*13,h-14,i*14-4);
    }
    hook('#ff879e',9,-19,0,25,3,44+7*t,-9);
  });
}
study('fire_cultist','Upright','fire cultist','torch and curling ember',17,d=>conjurer(d,0));
study('frost_witch','Upright','frost witch','fan of glass ice spears',18,d=>conjurer(d,1));
study('storm_acolyte','Upright','storm acolyte','twin spark diamonds',16,d=>conjurer(d,2));
study('conclave_cultist','Upright','occult cultist','deep violet hood and ritual tapers',16,d=>conjurer(d,3));
study('conclave_blood_demon','Upright','blood demon','scalloped wings and raking fingers',23,demon);
study('conclave_eldritch_horror','Beast','eldritch horror','mantle fins and crossing teeth',32,horror);
