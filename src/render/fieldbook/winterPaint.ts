import {study as plate} from './pageForty';
import type {Brush} from './portraitInk';

const snow='#efffff',steel='#829eaf',lead='#475771',night='#23304c',ice='#95deee',fur='#e1e5dc',blue='#387694';
function shard(d:Brush,x:number,y:number,a:number,k=1){
  const {at,p,wash}=d;
  at(x,y,a,()=>{
    p(ice,-7,0,8,-12,58,0,12,11);
    wash(snow,0,-2,9,-11,56,0,19,-3);
    p('#6796b6',4,3,17,0,52,0,12,10);
  },k);
}
function skull(d:Brush,x:number,y:number,k=1){
  const {t,at,pair,e,p,b,l}=d;
  at(x,y,t*.06,()=>{
    b(fur,-34,-3,-22,-30,11,-25,18,-15,31,-14,31,13,17,16,9,27,-23,28);
    pair(()=>{
      e(night,10,12,11,8,-.52);e(ice,12,11,5,4);
      for(const j of [3,9])l(lead,2,25,j,31,j);
    });
    p(lead,21,-3,19,0,21,3,23,0);
    l(steel,2,-22,-14,-10,-6,-16,-3,-7,2);
  },k);
}
function revenant(d:Brush,n:number){
  const {t,at,pair,oval,p,cord,hook}=d;
  const rider=n===0, bearer=n===2;
  if(bearer){
    pair(s=>{cord(fur,8,-12,15,-51,41,-47,18);oval(lead,-47,19,20,12,t*s*.37)});
  }else pair(s=>{
    p(rider?blue:lead,16,8,-5,46,-52,35,-98,55+10*s*t,-73,24,-114,14*t,-26,2);
    hook(steel,12,-2,37,-55,62,-91,21+10*s*t);
    if(!rider)shard(d,-36,27,2.47,.84);
  });
  cord(fur,9,-53,0,34,0);
  pair(s=>{
    for(let j=0;j<3;j++)hook(fur,10,-39+19*j,2,-49+j*19,41,-21+j*19,41);
    oval(rider?'#79b8d1':steel,7,38,18,15);
    if(!rider&&!bearer){
      cord(fur,9,12,38,53,49,35,70,84,63+s*t*13);
      for(let j=0;j<3;j++)hook(j===1?ice:fur,7,81,63+s*t*13,105,43+j*17,114,37+j*21+s*t*9);
    }else{
      const y=s<0?56:71;
      cord(fur,10,11,42,-3,61,36,y);
      if(s<0)hook(steel,11,39,56,43,78,33,94);
      else at(32,y,t*.1,()=>{
        cord('#836750',7,rider?-103:-53,0,51,0);
        shard(d,44,0,0,rider?1.31:1.03);
        if(rider)pair(()=>hook(ice,10,43,3,56,28,91,18));
      });
      oval(fur,33,y,11,10);
    }
  });
  if(rider)pair(()=>shard(d,1,31,2.75,1.14));
  skull(d,rider?39:31,0,rider?.94:1.13);
}
function arcanist(d:Brush,horns:boolean){
  const {t,bone,gold,at,pair,e,oval,p,b,l,cord,hook,fleck,gem,halo}=d;
  pair(s=>{
    b(horns?'#426e82':steel,24,-6,24,28,-31,68,-109,33+12*s*t,-64,18,-83,-7);
    hook(horns?'#82b2b7':snow,10,-2,20,-26,47,-91,33+t*12*s);
    cord(horns?blue:lead,21,7,22,1,63,38,67+s*t*7);
    oval(steel,40,66+s*t*7,13,12);
    if(horns)at(4,19,.07*t,()=>{
      cord('#ceb58c',8,10,4,27,52,-38,78,-78,77);
      for(let j=0;j<3;j++){
        hook(bone,6,9-j*26,44+j*13,-2-j*29,71,-17-j*30,40+j*11);
        const x=10-j*23;
        l(gold,3,x,53+j*10,x+8*t,81+j*6);
        at(x+8*t,82+j*6,-.16*t,()=>{p(gold,-6,-6,6,-6,10,8,-10,8);fleck(bone,0,10,4)});
      }
    });
    else if(s===1){
      at(42,72,-.25+.09*t,()=>{
        cord('#7b6158',7,-110,0,43,0);
        pair(()=>shard(d,26,0,.42,.7));
        halo(ice,56,0,37);gem(snow,56,0,18);
      });
    }else{
      for(let i=0;i<3;i++)shard(d,3-i*26,30,1.3+i*.73,.71);
    }
  });
  if(horns)for(let i=-3;i<=3;i++)oval(fur,-11+3*i*i,13*i,17,13);
  else {p(snow,-96,0,-13,-27,32,0,-13,27);gem(ice,-32,0,19)}
  b(horns?blue:'#afd2df',-29,0,28,-47,66,-23,61,29,21,46);
  oval(night,41,0,22,24);
  pair(()=>{e(ice,46,10,5,3);hook(horns?steel:snow,9,55,26,28,37,7,26)});
  if(horns)gem(gold,17,0,10);
  else halo(ice,47,0,28);
}
function saber(d:Brush,x:number,y:number,long:boolean){
  const {t,gold,at,p,l,cord}=d;
  at(x,y,.07*t,()=>{
    cord(lead,7,-28,0,23,0);
    p(long?ice:steel,17,0,31,-11,long?114:87,0,31,11);
    l(snow,3,24,1,32,-5,long?101:78,0);
    cord(long?gold:night,6,13,-18,21,0,13,18);
  });
}
function court(d:Brush,king:boolean){
  const {t,gold,at,pair,layer,e,oval,ring,p,b,l,cord,hook,fleck,gem}=d;
  if(king)pair(s=>{
    b('#d4e5f1',13,-8,-19,63,-108,75+12*t*s,-80,4,-99,-17);
    hook(blue,12,-14,42,-42,64,-95,63+11*t*s);
    for(let j=0;j<3;j++)gem(blue,-72+j*17,24+j*9,8,1.1);
  });
  pair(s=>{
    cord(lead,23,12,27,-4,62,29,73+s*t*8);
    l(steel,6,7,41,-1,64,23,71+s*t*8);
    if(!king){oval(lead,-52,26,22,15,t*s*.3);cord(steel,14,-13,12,-45,27)}
    if(s===1)saber(d,29,73+s*t*8,king);
    else if(!king)at(26,76-t*9,-.1*t,()=>{
      p(blue,-43,0,-141,-6,-117,21,-143,41,-43,40);
      p(snow,-58,2,-123,1,-91,11,-55,34);
      gem(ice,-89,22,14);
      cord('#967754',7,-136,0,45,0);shard(d,44,0,0,.56);
    });
    else{
      // The shield is carried outboard of the face.
      layer('board',()=>{
        p(blue,18,46,65,56,74,91,5,113,-9,78);
        p(steel,21,56,58,62,65,85,14,103,1,79);gem(ice,33,79,20);
      });
    }
    if(s===1||!king)oval(steel,30,73+s*t*8,13,11);
  });
  oval(lead,-8,0,51,44);
  for(let j=0;j<3;j++)cord(steel,10,-38+j*14,-29,-45+j*13,0,-38+j*14,29);
  pair(()=>{
    oval(king?'#52799a':steel,3,43,29,22);
    if(king){
      for(let j=0;j<3;j++)shard(d,10-j*13,38+j*5,2.13+.33*j,.78);
      fleck(gold,19,36,8);
    }else ring('#cddae0',4,3,43,21,16);
  });
  if(!king){
    oval('#99aebc',29,0,33,29);oval(night,48,0,13,22);
    cord(steel,7,3,0,41,0,59,0);pair(()=>e(ice,51,10,6,3));
  }else layer('head',()=>{
    oval(night,26,0,36,32);
    pair(()=>{
      hook(fur,14,37,24,76,29,78,5);
      hook(steel,24,39,18,20,31,-14,10);
      e(ice,46,10,7,4,-.42);
    });
    shard(d,33,0,3.14,1.26);gem(gold,26,0,10);
  });
}
function giant(d:Brush){
  const {t,bone,at,pair,e,oval,p,l,cord,hook,gem}=d;
  pair(s=>{
    cord('#455064',25,-22,17,-50,37,-69,32);
    oval(lead,-67,36,25,20,.2*s*t);
    cord('#618699',33,4,46,-3,85,45+s*t*8,85);
    oval(steel,9,52,36,31);cord(lead,12,34,68,27,98);
    l('#c6dbe0',5,-22,53,10,84,31,59);
    if(s===1)at(50+t*8,84,t*.12,()=>{
      cord('#795444',10,-106,0,57,0);
      p('#4c566a',30,-25,71,-33,81,-19,81,23,70,30,30,25);
      cord(steel,9,60,-25,62,22);
      gem(ice,44,0,10);
    });
    oval('#608199',47+s*t*8,84,20,17);
    for(let j=0;j<3;j++)l('#a3c8d6',3,44+s*t*8+j*7,77,42+s*t*8+j*7,87);
  });
  oval('#526175',-16,0,57,51);
  for(let j=-1;j<=1;j++)cord(steel,14,-35+18*j,-38,-43+j*18,0,-35+18*j,38);
  oval('#8db6bf',31,0,40,38);
  pair(()=>{
    hook(fur,20,34,31,15,61,-19,16);
    hook(bone,15,62,24,97,48,98,13);
    hook('#4c7488',14,62,14,45,37,20,21);
    e(night,50,17,10,7,-.44);e(ice,53,16,5,4);e(snow,55,14,2);
    hook(snow,9,42,8,32,22,26,29);
    hook(fur,8,78,7,65,29,34,34);
  });
  oval('#567c8c',68,0,11,13);
  pair(()=>{e('#355367',72,7,3,2);l('#354355',3,80,0,78,12)});
  for(let i=-1;i<=1;i++)shard(d,16,11*i,3.14-i*.22,.72);
}


function skater(d:Brush){
  const {t,at,pair,e,oval,p,b,l,cord,hook}=d;
  pair(s=>{
    at(1,12,-.15+s*.24*t,()=>{
      cord(steel,15,-4,0,-55,49,-83,47);
      oval(blue,-45,34,17,10,-.57);
      p(ice,-119,54,-83,36,-20,63,-74,55);
      l(snow,3,-105,51,-81,40,-41,55);
      cord(blue,11,19,12,-1,57,36,70);
      oval(night,34,70,11,9);
      shard(d,40,68,-.28,1.22);
    });
  });
  b('#4e89ac',-77,0,-9,-20,14,-38,49,0,14,38,-9,20);
  pair(()=>hook(snow,8,21,22,2,28,-33,10));
  oval(steel,34,0,24,19);
  pair(()=>{e(night,45,8,8,4,-.37);e(ice,48,8,4,2)});
  hook(ice,19,32,0,-1,-29,-66,-15+t*10);
}
function ram(d:Brush){
  const {t,bone,at,pair,e,oval,ring,p,cord,hook,gem}=d;
  pair(s=>{
    for(const k of [-1,1]){
      cord(night,17,k*34,28,k*37,64,k*48+s*t*10*k,63);
      oval(steel,k*51+s*t*10*k,62,15,12);
    }
  });
  oval('#647e95',-14,0,83,52);
  for(let i=0;i<3;i++){
    const x=-53+i*27;
    cord(i===2?steel:'#9db3c4',20,x,-41,x-23,0,x,41);
    pair(()=>shard(d,x,31,2.3,.65));
  }
  pair(()=>{
    oval(lead,33,34,35,27);
    at(42,55,.13*t,()=>{
      ring('#584d53',24,0,0,35,30,0,-1.6,3.59);
      ring('#d8c9a8',18,0,0,35,30,0,-1.6,3.59);
      ring(bone,5,0,0,40,34,0,-1.6,3.59);
      hook('#c7b99a',17,-31,-14,-16,-35,-5,1);
    });
  });
  oval('#627489',65,0,36,29);oval(night,95,0,14,17);
  pair(()=>{hook(steel,12,81,16,65,34,11,8);e(ice,82,13,7,4,-.31);e(steel,101,7,4)});
  p('#acc5d5',21,0,64,-19,83,0,64,19);gem(snow,57,0,16);
}
function bier(d:Brush){
  const {t,pair,oval,p,l,cord,fleck,gem,halo}=d;
  pair(()=>{
    cord('#343644',12,-89,55,84,55,111,43);
    cord(steel,5,-84,56,85,56,109,44);
    for(const j of [-1,1])cord(lead,10,53*j,31,53*j,66);
    for(let i=0;i<5;i++)shard(d,-74+29*i,36,1.77,.3+.14*(i%2));
  });
  p('#504143',-93,-31,49,-45,89,-24,89,24,49,45,-93,31);
  p('#a5c3cb',-88,-28,47,-40,82,-20,82,20,47,40,-88,28);
  for(let i=-2;i<=2;i++)l('#7d9da5',3,-83,i*10,69,i*11);
  for(const x of [-71,0,55]){
    cord(lead,7,x,-32,x,32);
    pair(()=>fleck(fur,x,28,4));
  }
  oval(night,-40,0,31,26);gem(snow,32,0,18);halo(ice,-40,0,31+t*13);
}
function heart(d:Brush){
  const {t,ring,p,gem,halo}=d;
  halo(ice,0,0,94+t*6);
  ring(ice,5,0,0,89,29,.9+.15*t,3.14,6.29);
  for(let i=-1;i<=1;i++)shard(d,-27,i*25,3.14-i*.36,.85);
  p('#659ebc',-64,0,-25,-43,28,-46,72,0,20,47,-19,42);
  p(ice,-46,0,-19,-35,20,-30,47,0,17,30,-23,33);
  gem(snow,6,0,35,0);ring(snow,4,0,0,89,29,.9+.15*t,0,3.14);
}
function winter(d:Brush){
  const {t,at,pair,oval,hook,fleck,halo}=d;
  // A calving shelf. Dark cavity under the snow, lit from inside.
  oval('#344761',0,0,84,67);
  for(let i=0;i<17;i++){
    const a=i*.3696;
    at(Math.cos(a)*55,Math.sin(a)*47,a,()=>{
      shard(d,0,0,.18*Math.sin(i+t),.7+.29*Math.sin(i*2.7+t));
    });
  }
  oval('#d0e2e7',0,0,79,63);
  for(let i=-2;i<=2;i++)shard(d,3,20*i,3.14-.34*i,1.51-.13*Math.abs(i)+.08*Math.sin(i+t));
  oval('#426282',34,0,44,48);oval('#192739',43,0,34,39);
  pair(()=>{
    for(let j=0;j<4;j++)hook(fur,9,47-j*14,42-j*2,60-j*12,52,70-j*14,31);
    hook(snow,11,26,17,42,27,58,11);
    fleck(ice,52,14,5);halo(ice,49,14,15+t*6);
    for(let j=0;j<4;j++)fleck(snow,58-32*j,84+j%2*15+t*15,3+j%2);
  });
  hook(ice,11,37,0,59,5,75,-8);
}
function wick(d:Brush,matron:boolean){
  const {t,at,pair,e,oval,ring,p,hook,fleck,halo}=d;
  const a=(matron?.21:-.88)+t*.18;
  pair(s=>{
    if(matron){
      for(let j=0;j<3;j++)hook('#678aab',14,-13,16,-62+j*37,23,-77+j*52+s*t*7,79-j*10);
      fleck(ice,-75,50,6);
    }else{
      p(lead,-13,12,-59,21,-66,1,-109,14+t*16,-57,-8,-50,11);
    }
  });
  ring(ice,5,0,0,79,35,a,3.14,6.29);
  oval('#2e4057',5,0,55,43);
  pair(()=>{
    e(ice,40,17,8,6,-.61);halo(ice,40,17,20);
    if(matron)hook('#81b8ce',15,29,30,-42,62,-46,6);
  });
  ring(ice,5,0,0,79,35,a,0,3.14);
  if(matron)pair(()=>{hook(steel,10,-5,33,-15,51,-39,66);fleck(ice,-39,66,6)});
  if(matron)ring('#a4bdd2',4,0,0,85,43,-.52-.09*t);
  for(const j of [0,2,4])at(0,0,a,()=>fleck(snow,79*Math.cos(j+t),35*Math.sin(j+t),5));
}

plate('hoarfrost_lancer','Upright','couched rider','ice fork and blue glass',16,d=>revenant(d,0));
plate('hoarfrost_wight','Upright','hoarfrost dead','thin claws and split train',17,d=>revenant(d,1));
plate('glacier_shaman','Upright','antler mystic','chime strings and ermine',20,d=>arcanist(d,true));
plate('winter_herald','Upright','winter standard','forked banner and kettle helm',23,d=>court(d,false));
plate('frost_giant','Upright','tusked giant','iron maul and heavy fists',65,giant);
plate('winter_king','Upright','warlord','rune train and ice crest',41,d=>court(d,true));
plate('rime_skater','Upright','lake dancer','blade shins',18,skater);
plate('rime_wrecker','Beast','glacial ram','curled horns and plate',25,ram);
plate('frost_bier','Construct','funeral sledge','coffin on runners',30,bier);
plate('bier_bearer','Part','bound bearer','rail grip and ice blade',13,d=>revenant(d,2));
plate('heart_of_winter','Part','winter relic','orbiting ice',15,heart);
plate('avalanche_herald','Upright','mountain herald','glacial staff and white hood',26,d=>arcanist(d,false));
plate('the_long_winter','Spirit','walking glacier','ice shelf over a hollow',69,winter);
plate('rimewick','Spirit','ember snuffer','forked trail',13,d=>wick(d,false));
plate('rimewick_matron','Spirit','cold clutch','frozen legs and two orbits',25,d=>wick(d,true));
