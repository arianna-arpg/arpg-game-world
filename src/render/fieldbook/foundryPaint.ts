import {study as plate} from './pageForty';
import type {Brush} from './portraitInk';

const coal='#48343c',fire='#ff7937',steel='#9cbfc4',patina='#43817b',brass='#c79147',ebony='#323144';
function chimney(d:Brush,x:number,y:number,a:number,k:number){
  const {t,dark,glow,at,e,oval,wash,l,cord}=d;
  at(x,y,a,()=>{
    cord('#95432c',25,0,0,-40,0);l('#df7840',4,-3,-7,-39,-7);
    oval('#d07845',-42,0,13,16);e(dark,-43,0,9,12);e(fire,-46,0,6,8);
    wash('#d45029',-40,0,-58,-13,-76,1,-95+t*13,-7,-67,13);
    wash(glow,-44,0,-57,-7,-77,6+t*6,-53,7);
  },k);
}
function smoulder(d:Brush,n:number){
  const {t,dark,glow,at,pair,e,oval,ring,p,b,l,cord,hook,fleck,halo}=d;
  const small=n===0,mother=n===2,veil=n===4;
  if(veil){
    for(let j=0;j<6;j++){
      const y=j*17-41;
      hook(j%2?coal:'#67515a',26,24,y*.52,-23,y*1.8,-103+j%3*21,y+17*t);
      fleck(fire,-59-j*9,y*1.43+10*t,4);
    }
    b(coal,-57,0,24,-53,73,0,24,53);e(dark,37,0,22,26);
    pair(()=>{e(fire,43,11,6);hook('#927168',10,50,26,19,52,-29,21)});return;
  }
  pair(s=>{
    for(const j of [-1,1]){
      const y=small?63:j===1?66:43,x=(j===1?52:-43)+t*s*10*j;
      cord('#352835',small?13:22,8*j,25,-4+j*26,y,x,y-9);
      if(small)hook('#a97759',10,x,y-12,x+19,y-2,x+11,y+10);
      if(j===1&&!small){
        oval('#6d4140',x,y-8,mother?25:16,mother?18:13);
        for(let i=-1;i<2;i++)hook(fire,6,x+11,y+i*9-8,x+28,y+i*10-5,x+28,y+i*8-14);
      }
    }
  });
  oval(coal,-13,0,64,mother?58:45);
  if(mother){
    ring('#e86133',4,-14,0,83,83,.16*t,1,5.4);
    pair(()=>{chimney(d,5,35,-.82+t*.06,.96);chimney(d,-12,17,-.24,1.21);
      hook('#b73d2a',19,-33,26,-46,98,55,89);l(fire,5,20,32,6,51,24,59,46,51)});
    oval('#712e26',-36,0,24,19);l(glow,6,-44,-9,-30,-4,-42,4,-26,7);
  }else if(n===1){
    pair(()=>chimney(d,-16,24,-.51,.91));
    for(let j=-1;j<=1;j++)hook('#6d4950',13,-14,17*j,-58,19*j,-96+9*t,31*j);
  }else if(small){
    for(const [x,y,r] of [[-42,12,19],[-22,-23,12],[-63,-21,9]]){oval('#2c212a',x,y,r);fleck(fire,x-1,y,r*.63)}
  }else{
    p('#915739',-85,-46,-1,-33,0,35,-84,47);
    for(let j=0;j<4;j++)cord(j%2?'#6c3829':'#b5744b',11,-75+j*17,-37,-81+j*19,36);
    chimney(d,2,-33,-.67,.79);
    halo(fire,65,64,31);fleck(glow,65,62,12);
  }
  at(small?36:30+t*5,0,0,()=>{
    b(coal,-34,0,-12,-38,36,-28,57,0,36,28,-12,38);
    pair(()=>{
      if(mother)hook('#a45331',19,0,21,-12,54,-67,45);
      oval('#9e5836',22,15,small?19:13,small?18:12);
      e('#291b26',22,15,11,10);halo(fire,25,15,16);e(glow,25,15,6,5);
    });
    if(!small)l(fire,4,35,-16,43,-7,37,0,46,9,37,15);
  });
}
function shrike(d:Brush){
  const {t,gold,glow,at,pair,oval,b,l,hook}=d;
  pair(()=>at(0,9,.21*t,()=>{
    b(coal,-42,0,19,-7,54,64,-5,118,-22,75,-58,33);
    for(let j=0;j<5;j++){
      hook(j%2?'#632a39':'#322331',20,19,18+9*j,-14,46+j*19,-84+j*23,51+j*19);
      hook(fire,8,-18+j*9,37+j*14,-37+j*12,55+j*14,-86+j*24,52+j*19);
    }
    l('#f19045',5,12,25,0,37,16,55,6,69,13,84);
    l('#251728',5,3,54,12,58,4,63);
  }));
  pair(()=>hook('#8c3430',17,-24,4,-66,7,-106,29));
  oval(coal,-4,0,63,24);hook('#dd532a',12,19,0,-42,10,-101,0);
  oval('#392434',43,0,25,23);pair(()=>l(glow,5,44,14,58,9));
  hook(gold,16,61,0,93,1,82,15);
}
function corvid(d:Brush,n:number){
  const {t,gold,at,pair,oval,ring,p,b,l,cord,hook,fleck,gem}=d;
  const king=n===2,juggle=n===3,white='#eae6d4';
  pair(s=>{
    for(let i=0;i<(king?4:2);i++)hook(i%2?'#537a88':ebony,19,-21,i*6,-77,i*15,-111-i*6,11+i*(king?17:7)+8*t);
    cord(ebony,13,0,16,4,52,45+t*s*9,57);
    oval('#967043',46+t*s*9,56,12,8);
    at(2,24,(n===1?-.35:king?.17:0)+.17*t*s,()=>{
      b('#292637',23,-9,-19,-7,-79,42,-4,34,19,16);
      for(let j=0;j<3;j++)hook(j===1?'#394d66':ebony,16,1,9,-28,23+j*15,-74+j*13,32+j*(king?27:17));
      hook(white,16,11,6,-7,25,-37,21);
      if(king)for(let j=0;j<3;j++)fleck(j===1?'#72d3c7':gold,-45+j*11,29+j*13,5);
    });
    if(n===0)for(let j=-1;j<2;j++)hook('#c59561',5,45+s*t*9,55+j*4,62,59+j*8,69,52+j*6);
    if(n===1){
      hook(steel,16,52+t*s*8,54,99,78,127,37+t*7);
      l(gold,5,56+t*s*8,41,45+t*s*8,69);
    }
  });
  oval(ebony,-6,0,48,30);
  if(king)pair(()=>{hook('#456c85',22,-6,17,-71,63,-107,87+t*12);l(gold,4,-17,33,-55,49,-98,78+t*12);fleck(gold,-93,74+t*12,7)});
  if(king){ring(gold,5,-11,0,18,32,0,1.4,4.88);gem('#60bdaf',-29,0,11)}
  if(juggle)for(let j=0;j<4;j++)at(0,0,j*.84-1.11+t*.19,()=>{gem(j%2?gold:steel,92,0,13,1.26);fleck(white,90,5,3)});
  oval(white,24,0,28,27);oval('#262434',39,0,27,24);
  pair(()=>{fleck(white,51,14,6);hook('#526984',8,32,14,17,20,3,14)});
  p(king?'#e9b758':'#818e9d',53,-12,98,1,55,11);l(white,3,60,-6,83,0);
}
function bauble(d:Brush){
  const {t,dark,gold,pair,e,oval,ring,p,b,l,fleck,gem}=d;
  pair(s=>{
    for(let j=0;j<5;j++)ring(j%2?gold:'#91704e',6,-27+j*24,46+35*Math.sin(j*.52)+t*7*s,17,10,.32);
    oval(brass,75+s*7*t,78,23,19);gem(s===1?'#ed4352':'#56c6cf',81+s*7*t,75,17);
  });
  b('#916130',-74,-49,41,-47,69,0,45,45,-75,47);
  p('#553332',-59,-33,33,-37,33,36,-59,34);
  for(let i=0;i<14;i++)fleck(i%3?gold:'#7ad1c5',-43+(i*19)%63,-23+(i*29)%46,8+i%5);
  pair(()=>{l(gold,8,-63,37,34,39);oval(brass,51,17,13);e(dark,57,17,5)});
  l(brass,10,-68,-39,-68,39);gem('#d74b53',-15,0,16);
}

plate('smoulderling','Beast','walking coal','twin kiln vents',12,d=>smoulder(d,0));
plate('ash_wretch','Upright','ash collector','paired chimneys',18,d=>smoulder(d,1));
plate('ember_shrike','Winged','coal black shrike','burning wing script',13,shrike);
plate('the_ashmother','Upright','mother kiln','four flues and halo',42,d=>smoulder(d,2));
plate('magpie_snatch','Upright','corvid thief','white shoulder bars',13,d=>corvid(d,0));
plate('magpie_shrikeblade','Upright','dueling magpie','twin silver arcs',16,d=>corvid(d,1));
plate('the_magpie_king','Winged','treasury plumage','coin studded train',26,d=>corvid(d,2));
plate('bellows_stoker','Upright','bellows carrier','folding leather',18,d=>smoulder(d,3));
plate('soot_veil','Spirit','soot shroud','embers in smoke',17,d=>smoulder(d,4));
plate('shrike_juggler','Upright','corvid juggler','orbiting trinkets',15,d=>corvid(d,3));
plate('bauble_golem','Construct','walking hoard','chain arms',26,bauble);

// Joint caps and flywheels are cast from the same alloy. The drive trains
// run across the chassis, leaving the sight glass visible at its leading edge.
function brasswork(d:Brush,n:number){
  const {t,gold,at,pair,e,oval,ring,p,l,cord,hook,fleck,gem,halo}=d;
  const mint='#acffdb',jade='#35645f',light='#e9ba6e',big=n===4,prime=n===5;
  function gear(x:number,y:number,r:number,angle:number){
    at(x,y,angle,()=>{
      for(let i=0;i<10;i++)at(0,0,i*.6283,()=>p(brass,30,-7,45,-7,45,7,30,7));
      oval('#865231',0,0,36);ring(light,7,0,0,29);e(jade,0,0,19);
      for(let j=0;j<3;j++)at(0,0,j*2.094,()=>l(gold,6,0,0,24,0));
      fleck(patina,0,0,12);
    },r/40);
  }
  function optic(x:number,y:number,r:number){
    e('#633e30',x,y,r+5);ring(gold,4,x,y,r+2);e('#123837',x,y,r);
    halo(mint,x+1,y,r*1.4);fleck(mint,x+2,y,r*.54);
  }
  if(n===7){
    pair(()=>{oval(jade,-3,58,39,17);l(patina,7,-25,56,20,56)});
    gear(0,0,41,t*.71);
    for(let i=0;i<3;i++)at(0,0,i*1.047+t*.39,()=>{
      ring(i===0?light:patina,6,0,0,83,36);fleck(gold,83,0,10);
    });
    optic(0,0,13);return;
  }
  if(big){
    pair(s=>{
      for(const j of [-1,1]){
        const x=j*56+s*t*8;
        cord(jade,18,33*j,41,x,79);
        p('#695441',x-16,67,x+18,67,x+25,90,x-19,90);
        l(light,5,x-14,76,x+17,76);
      }
      cord(patina,10,-59,50,54,50);cord(brass,10,-57,44,0,8,53,44);
      cord(jade,12,-58,45,58,-45);
    });
    p('#342e2b',-70,-22,72,-22,72,22,-70,22);
    gear(-28,0,30,t*.63);gear(18,1,20,-t);
    for(const x of [-64,62]){cord(brass,15,x,-55,x,55);pair(()=>fleck(gold,x,49,10))}
    cord(jade,16,48,0,87,0);p(brass,66,-32,103,-32,103,32,66,32);optic(82,0,14);return;
  }
  pair(s=>{
    const count=prime?3:n===1?1:2;
    for(let j=0;j<count;j++){
      const x=(j-(count-1)*.5)*43;
      if(n===1){
        oval(patina,0,49,33,22);gear(0,52,23,s*t*.68);
      }else{
        const dx=x+t*9*s*(j%2?1:-1);
        cord('#618f77',17,x,24,x*1.47,51,dx*1.69,72);
        fleck('#bd8b50',x*1.47,52,8);
        oval(brass,dx*1.69,72,16,12);
        l(gold,4,dx*1.69-7,68,dx*1.69+6,68);
      }
    }
    if(n===2){cord('#887353',11,24,16,48,49,72,40+t*8);hook(gold,9,64,46+t*8,90,55,99,31)}
    if(n===0||prime){cord(brass,18,-11,20,21,59,64,61);gear(68,61,prime?23:17,-.55*t*s)}
  });
  if(n===1){
    oval(brass,-4,0,65,47);oval('#dbad5b',5,0,52,38);
    ring('#855a36',6,12,0,35,45,.04,1.3,4.96);
    optic(41,0,20);l(light,4,-37,-18,-54,0,-38,20);
  }else if(n===3){
    oval(jade,0,0,78,42);
    for(let i=0;i<6;i++){ring(brass,10,-50+i*17,0,18,43,-.1);l(light,4,-56+i*17,-31,-44+i*17,-12)}
    pair(()=>{cord(gold,7,36,22,59,45,77,29);l(mint,4,77,29,59,14+t*8,75,7)});
    optic(62,0,15);
  }else{
    p(patina,-69,-35,23,-45,64,-21,64,21,23,45,-69,35);
    if(n===2){
      pair(()=>{cord('#8c6939',12,-30,28,-54,50,-79,38);oval(patina,-63,41,14,9)});
      p('#5fa192',-56,-28,9,-33,12,33,-56,28);
      pair(()=>{l(gold,5,-45,29,-45,-2);optic(48,14,10)});
      l(gold,5,-41,0,-5,0);l(gold,5,-22,-18,-22,18);
    }else{
      gear(-20,0,prime?49:36,.44*t);
      if(n===6){
        ring(light,4,-14,0,58);
        p(gold,-36,-11,113,0,-36,11);l(mint,3,-32,0,91,0);
        pair(()=>{l(gold,4,15,26,72,20);gem(light,78,20,21)});
      }else{
        pair(()=>{l(light,6,0,38,41,26,54,12);fleck(brass,18,30,8)});
        optic(46,0,prime?24:16);
        if(prime)pair(()=>{hook(gold,16,-14,40,-72,81,-96,30+t*10);optic(-51,24,8)});
      }
    }
  }
}
function vault(d:Brush){
  const {t,dark,gold,glow,at,pair,e,p,l,fleck}=d;
  const rock='#696265',edge='#b99b68';
  pair(s=>at(0,s*t*4,0,()=>{
    p('#4c484b',-43,18,7,31,28,67,-44,56);
    p(rock,-37,31,-9,18,24,27,42,67,-5,81,-46,64);
    p('#8e8380',-31,30,-2,20,21,28,-1,49,-40,52);
    l(edge,11,18,31,-5,68);
    at(48+s*7*t,61,.15*s*t,()=>{
      p(rock,-23,-22,13,-24,32,0,19,27,-21,22);l(gold,8,-17,-18,-18,21);
      for(let j=-1;j<2;j++)l('#443d40',4,4,j*12,20,j*12);
    });
  }));
  p('#524e52',-56,-41,53,-35,76,0,53,35,-56,41);
  p('#8e532f',-84,-43,13,-43,13,43,-84,43);
  p('#ab713a',-80,-37,-55,-45,4,-37,4,37,-80,37);
  for(const x of [-66,-13]){l(edge,9,x,-40,x,40);pair(()=>fleck(gold,x,32,5))}
  l('#644231',4,-79,0,1,0);p(gold,-48,-10,-29,-10,-29,10,-48,10);e(dark,-39,0,4);
  p(rock,15,-16,39,-34,70,-20,87,0,70,20,39,34,15,16);
  pair(()=>{l('#44343b',10,44,22,66,9);l(glow,5,50,18,63,11)});
}
function compact(d:Brush,n:number){
  const {t,dark,bone,gold,glow,at,pair,tint,e,oval,ring,p,b,l,cord,hook,fleck,halo}=d;
  const blue='#1c4b58',saffron='#daa344',rust='#954226',leather='#694435';
  const coat=[blue,'#3a6a64','#b9813b','#8e492a','#702c3b','#6e5737','#3d494f'][n],skin=['#bd7a52','#8c543d','#c78a5a','#ad6646','#976345','#986040','#c88a67'][n];
  const master=n===3,factor=n===4,ledger=n===2||n===5,bailiff=n===6;
  if(factor||master||n===5)pair(()=>{hook(coat,51,7,21,-52,68,-98,45+t*9);l(gold,4,-76,40,-22,34,0,21)});
  pair(s=>{
    oval(leather,-51+s*t*8,24,22,13);
    cord(coat,bailiff?30:21,-8,31,12,58,51+9*s*t,58);
    oval(coat,-9,39,25,bailiff?23:17,.3);
    l(gold,7,36+s*9*t,47,33+s*9*t,68);
    oval(skin,55+9*s*t,58,12,11);
    if(bailiff){oval('#b78753',-4,47,23,19);l(gold,4,-15,52,14,52)}
    if(n===1)hook(steel,12,52+t*s*8,59,89,66,94,39);
  });
  b(coat,-72,0,-55,-37,19,-42,56,0,19,42,-55,37);
  if(n===1){cord(leather,22,-47,-37,-47,37);pair(()=>l(gold,5,-59,21,-35,21))}
  // The Compact's blue sash folds over a square coin with a square hole.
  l(blue,22,-51,-28,-17,0,-7,30);l(gold,4,-53,-35,-8,0,-2,33);
  at(-24,0,.78,()=>{
    p(saffron,-15,-15,15,-15,15,15,-15,15);p('#ffe28d',-10,-10,10,-10,10,10,-10,10);p(blue,-5,-5,5,-5,5,5,-5,5);
  });
  if(ledger){
    // A field assay uses a pocket tally and a lens. The ruling is bound in red cord.
    at(n===5?37:61,n===5?80:55,n===5?-.58+t*.1:.14*t,()=>{
      p(leather,-29,-25,26,-31,28,26,-29,32);
      pair(()=>{p(bone,-23,0,-25,25,22,23,21,0);for(let i=0;i<3;i++)l('#965c3c',2,-15+i*11,5,-17+i*11,18)});
      if(n===5){l(rust,7,-12,-29,-12,25);fleck(rust,1,9,9)}
    },n===5?1.23:.72);
    if(n===2){
      at(56-9*t,-56,-.21,()=>{
        cord(leather,7,0,0,24,-6);
        oval('#4b8f95',43,-9,21);
        ring(gold,5,43,-9,22);
        hook('#9bf6f0',6,48,-24,61,-14,57,-4);
      });
    }else{
      at(54-9*t,-56,.18*t,()=>{
        cord('#885137',5,-20,-17,19,10);
        hook('#f5d999',17,-1,0,-28,-44,-77,-53);
        hook(bone,8,-12,-13,-41,-27,-81,-55);
      });
    }
  }
  if(n===0||factor)at(53+t*8,-57,-.2-.17*t,()=>{
    hook(steel,15,0,0,43,7,64,-23);l(gold,6,2,-14,2,14);
  });
  if(master){
    ring(leather,5,7,-69,49,22,-.22+.08*t);
    oval(brass,59,63,17);halo(glow,59,63,26);fleck(glow,59,63,11);
  }
  if(bailiff)for(let j=0;j<8;j++)ring('#aa976e',5,53-j*14,-59-17*Math.sin(j*.42),12,j%2?5:8,.24);
  at(24+4*t,0,.045*t,()=>{
    oval(skin,8,0,31,26);pair(()=>{e(dark,25,11,4);e(skin,8,25,5)});
    e(tint(skin,.08),35,0,7,5);
    if(master){oval(leather,-12,0,27,37);oval('#926242',-15,0,21,27);l(gold,5,1,-19,6,0,1,19)}
    else if(n===5||factor){
      pair(()=>hook(factor?'#61313d':'#866434',24,9,21,-37,45,-36,4));
      b(coat,-28,0,-2,-24,10,0,-2,24);
      if(factor){hook('#eee3b8',13,1,-21,-14,-61,-57,-72);hook('#c68c44',11,27,20,51,27,61,2)}
    }else{
      oval(n===0?'#6e838b':blue,-5,0,22,29);
      l(saffron,7,2,-27,10,0,2,27);fleck(gold,8,0,6);
    }
  });
}

plate('awakened_custodian','Construct','patrol engine','twin rotary arms',21,d=>brasswork(d,0));
plate('brass_sentinel','Construct','rolling brass casing','single aperture',19,d=>brasswork(d,1));
plate('verdigris_wright','Construct','repair walker','opposed tools',15,d=>brasswork(d,2));
plate('coil_warden','Construct','capacitor','live copper windings',19,d=>brasswork(d,3));
plate('scaffold_colossus','Construct','walking scaffold','exposed drive gears',44,d=>brasswork(d,4));
plate('the_custodian','Construct','six legged custodian','gilt return pipes',32,d=>brasswork(d,5));
plate('hired_blade','Upright','contract guard','gilt guild knot',19,d=>compact(d,0));
plate('compact_outrider','Upright','road scout','shoulder roll',17,d=>compact(d,1));
plate('compact_tallykeeper','Upright','field assayer','lens and pocket tally',18,d=>compact(d,2));
plate('caravan_master','Upright','convoy leader','brim and lamp',19,d=>compact(d,3));
plate('vault_golem','Construct','treasury porter','iron fists and strongbox',32,vault);
plate('the_factor','Upright','merchant prince','wine brocade and plume',24,d=>compact(d,4));
plate('gnomon_lancer','Construct','walking sundial','gnomon',20,d=>brasswork(d,6));
plate('astrolabe_warden','Construct','armillary engine','counterrotating rings',21,d=>brasswork(d,7));
plate('ledger_arbiter','Upright','hooded assessor','sealed ledger',19,d=>compact(d,5));
plate('toll_bailiff','Upright','toll collector','chain and bronze scales',23,d=>compact(d,6));
