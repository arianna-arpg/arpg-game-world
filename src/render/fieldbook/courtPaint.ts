import {plate,type Brush} from './portraitInk';
import {firelight} from './vigilMotion';
import {cycleProgress,footfall,pulseAt,ramHooves,swayAt} from './livingMotion';
import {canineParts} from './canineMotion';
import {PART_PAINTERS,lookPalette} from '../vis/parts';
import {CANINE_LOOKS} from '../../data/canineLooks';

function harvest(d:Brush,n:number){
  const {t,dark,bone,gold,glow,at,pair,e,oval,p,b,l,cord,hook,fleck,halo}=d;
  const vine='#658242',stem='#74432e',sack=n===6,king=n===5,effigy=n===4;
  function straw(x:number,y:number,a:number,size:number){
    at(x,y,a+.09*t,()=>{
      for(let j=-2;j<=2;j++)hook(j%2?'#bd8446':'#e6bc69',7,0,0,19,j*7,38-j*j,j*9);
      l(stem,6,9,-9,9,9);
    },size);
  }
  function squash(x:number,y:number,k:number){
    at(x,y,.045*t,()=>{
      for(const i of [-2,2,-1,1,0])oval(i%2?'#d96b20':'#ee8627',0,i*25,61-Math.abs(i)*10,23);
      hook('#70522d',17,-19,-2,-62,9,-69,-16);hook(vine,16,-38,-1,-61,-33,-74,-29);
      pair(()=>{
        p('#55232a',6,31,31,19,13,9);e(glow,17,20,5);
        l(dark,6,40,0,33,11,38,15,24,34);l(glow,2,40,0,33,11,38,15,24,34);
      });
      if(king){halo('#ffae35',19,0,42);pair(()=>hook('#512024',10,10,10,-5,30,-18,46))}
    },k);
  }
  if(n<2){
    if(!n)pair(s=>{
      for(const j of [-1,1]){
        const x=j*61+9*s*t;
        cord(vine,8,21*j,21,37*j,72,x,78);hook('#9ca24d',8,x,78,78*j,69,81*j,82);
      }
    });
    else for(let j=0;j<7;j++)at(0,0,j*.898,()=>{
      cord(vine,11,13,0,57,22,78,-11,102,4+t*15);
      hook('#9fad48',15,63,6,73,42,90,27);
    });
    squash(0,0,n?.82:.94);return;
  }
  if(king||n===3){
    b(king?'#822e26':'#98602e',-112,0,-89,-58,37,-37,37,37,-89,58);
    pair(()=>{hook(gold,14,9,29,-48,76,-103,24+t*10);straw(-60,32,2.83,.84)});
  }else{
    cord(stem,18,-83,0,36,0);
    pair(()=>{
      p(sack?'#8a7246':'#745236',24,0,17,59,-25,66,-37,41,-91,29,-46,19,-76,4);
      straw(-59,21,2.91,.8);
    });
  }
  pair(s=>{
    const w=effigy?35:15,ax=king||n===3?52:13;
    cord(stem,w,-7,26,0,67,ax+t*8*s,81);
    straw(ax+t*8*s,78,ax===52?.26:1.28,effigy?1.35:.81);
    if(effigy){
      b('#795133',-48,26,-16,50,24,42,40,78,-12,86);
      straw(38,57,.31,1.19);
      for(let j=0;j<3;j++)l(gold,4,-17,52+j*8,11,52+j*8,32,59+j*8);
    }
    if(effigy)for(let j=0;j<3;j++)cord('#b38544',8,-28+14*j,38,-18+14*j,64,7+14*j,78);
  });
  if(effigy)pair(()=>{cord('#845834',22,-15,22,-49,30,-61,50);straw(-56,46,2.3,1.11)});
  if(king||n===3)pair(()=>{l('#edaa49',4,-14,17,-38,21,-77,13);l('#663328',4,-23,26,-73,28)});
  if(king){
    cord('#915b35',9,-75,-64,71,-64);hook('#d5c8a6',17,66,-64,109,-55,111,9);
    pair(()=>{hook(vine,22,-10,28,-39,85,-77,68);hook('#c6a448',18,-36,42,-86,40,-84,63)});
  }
  if(sack){
    pair(()=>{cord('#af7545',8,4,51,-52,63,-95,37);l(bone,4,-58,51,-57,68)});
    oval('#b69356',20,0,39,36);
    pair(()=>{l(dark,5,17,8,30,21);l(dark,5,30,9,17,20);l('#deb979',6,-42,32,-17,0,-41,-32)});
    l(dark,4,45,-18,52,0,43,19);
  }else squash(21,0,king?.86:effigy?.62:.59);
  if(n===3){squash(69,65,.39);for(let j=0;j<3;j++)fleck(glow,41-j*24,75+j*4,5)}
}
function flame(d:Brush,x:number,y:number,k:number,offset?:number,flutter=1){
  const {at,wash,halo}=d;
  const draft=offset===undefined?{lean:0,lift:0,curl:0}:firelight(d,offset);
  const t=d.t*flutter,lean=draft.lean*flutter,lift=draft.lift*flutter,curl=draft.curl*flutter;
  at(x,y,.15*t+.26*lean,()=>{
    halo('#ffa537',-10,0,35+13*lift);
    wash('#ee6b23',5,0,-7,-18,-26,-9+6*curl,-48-14*lift,5+t*9-13*lean,-18,3+5*curl,-10,16);
    wash('#ffc23f',1,0,-8,-11,-22,-7+3*curl,-36-9*lift,1+t*8-7*lean,-10,11);
    wash('#fffbca',-1,0,-9,-7,-26-6*lift,3*curl,-9,6);
  },k);
}
function manor(d:Brush,n:number){
  const {t,dark,bone,gold,pair,e,oval,ring,p,b,l,cord,hook,fleck,halo}=d;
  if(!n){
    b('#e7dfcc',-95,-47,5,-65,67,-37,79,36,-11,57,-77,67,-62,11);
    p('#ac9e90',-78,-45,-31,-51,-71,-11);
    for(let i=0;i<4;i++)l('#bfb6a8',4,-32+i*14,-32,-36+i*14,4,-25+i*14,37);
    pair(()=>{hook(bone,11,-40,24,-66,53,-110,37+t*18);e(dark,39,16,9,7)});
    return;
  }
  const lady=n===2,cloth=lady?'#c5bed9':'#4a425c';
  b(cloth,-106,0,-72,-54,3,-43,49,0,3,43,-72,54);
  pair(s=>{
    hook(lady?'#e5def1':'#796e89',17,5,28,-35,74,-102,32+t*10*s);
    cord(cloth,19,-15,25,3,68,43+8*s*t,65);oval(bone,49+8*s*t,65,12,8);
    if(lady)hook('#8f7eac',18,1,19,-60,60,-102,62+t*10);
  });
  if(!lady){
    ring('#aeb5be',10,6,0,28,45);
    for(let j=0;j<6;j++)ring(fogBlue,4,-24-j*12,-34-j*4+t*6,10,6,.6);
    oval(gold,64,65,27,21);oval(bone,64,65,13);flame(d,64,65,.88);
    pair(()=>p(bone,-14,0,-36,17,-39,1));
  }else{
    halo('#cec8fe',8,0,84);pair(()=>hook('#594566',23,24,19,-43,49,-65,8+t*10));
  }
  oval(lady?'#f2e7de':'#ded1bb',27,0,29,25);
  pair(()=>e('#42334e',37,11,6,4));
  if(lady){
    pair(()=>{hook('#554264',21,7,0,3,25,39,31);for(let j=0;j<4;j++)fleck('#f4f2ec',3+j*6,6+j*6,4)});
    e('#8c6d90',49,0,5,5);
  }else l('#45374e',3,46,-7,50,0,46,7);
}
const fogBlue='#9dabbf';
function bug(d:Brush,n:number){
  const {t,dark,pair,shade,oval,ring,cord,hook,fleck}=d;
  const kind=n===1?'#748e7f':'#d7c8a7',tick=n===1;
  pair(s=>{
    for(let i=0;i<4;i++){
      const x=30-i*19;
      if(tick)cord(shade(kind),8,x,16,x+27-i*16,48,x+53-i*31+t*s*8,61-i%2*17);
      else cord(shade(kind),6,x,16,x+15-i*8,61,x+42-i*23+t*s*12,79-i%2*17);
    }
  });
  oval(kind,-14,0,tick?49:61,tick?39:48);
  if(!tick)for(let j=0;j<3;j++)ring('#f6eacc',6,-50+j*17,0,19,40,0,1.84,4.45);
  else {ring('#466356',6,1,0,25,41,.22,-1.43,1.43);fleck('#aac7a0',-25,-16,13)}
  oval(shade(kind,.28),40,0,24,29);pair(()=>{fleck(dark,50,14,5);hook(kind,10,57,13,78,19,83,2)});
}
function nursery(d:Brush,n:number){
  const {t,bone,at,pair,e,oval,ring,b,l,cord,hook,fleck,gem}=d;
  if(n===2){
    b('#916139',-85,0,-59,-74,40,-76,82,0,44,76,-60,74);
    for(let j=0;j<7;j++)cord(j%2?'#af864e':'#c19459',10,-66+j*16,-49,-83+j*18,0,-64+j*16,54);
    pair(()=>{cord('#724729',7,-48,51,8,62,49,44);hook('#d0a35e',6,36,38,68,86,86,57)});
    e('#302022',45,0,27,42);pair(()=>fleck('#e38766',45+7*t,11,5));
    ring('#bf955e',9,46,0,31,48,.03,1.46,4.85);
  }else if(n===1){
    oval('#d3c5a5',-10,0,66,60);pair(()=>l('#72917f',7,-46,45,-9,37,24,51));
    oval('#836d4e',21,0,43,55);oval('#527367',25,0,36,46);
    e('#201c25',33,0,21,35);gem('#afccae',-34,0,14);
    for(let j=0;j<3;j++)at(38+j*19+t*8,27-j*27,.42*j,()=>bug(d,1),.235);
  }else{
    oval('#716554',0,0,78,67);
    for(const [x,y,r] of [[-35,-31,26],[24,-26,35],[-16,30,35],[49,27,18]]){
      oval('#a09175',x,y,r,r*.8);e('#40312b',x+3,y-4,r*.55,r*.45);
      hook(bone,13,x,y,x+20,y-24,x+30,y+8*t);
    }
    for(let j=0;j<4;j++)at(0,0,j*1.571,()=>{cord(bone,10,62,0,85,14);fleck(bone,86,12,8)});
  }
}
function barrow(d:Brush,n:number){
  const {t,dark,glow,pair,e,oval,l,cord,hook,fleck}=d;
  if(n){
    pair(()=>{for(let i=0;i<2;i++)cord(dark,9,-21+i*33,8,-26+i*32,47,-12+i*43,59+t*10)});
    oval('#48333c',1,0,47,44);l('#e67234',5,3,33,16,18,9,0,23,-22,7,-30);
    for(let j=0;j<3;j++)flame(d,4,25-j*25,j===1?2.19:1.44);
    pair(()=>fleck(glow,32,13,6));return;
  }
  pair(s=>{
    cord('#8c865d',21,-10,29,-18,68,55+s*t*11,57);
    for(let j=0;j<3;j++)hook('#b7a97b',6,50+s*t*11,48+j*9,81,46+j*12,86,44+j*9);
  });
  oval('#948969',-27,0,55,47);
  for(const [x,y] of [[-55,-17],[-23,22],[-15,-19]]){
    e('#372c28',x,y,17,15);
    cord('#dfd7b5',9,x+6,y,x-21,y-8+t*8,x-17,y+14);
    fleck('#9f6645',x-17,y+14,5);
  }
  oval('#acaa80',29,0,35,30);e(dark,40,-11,9);fleck(glow,38,10,7);
  l('#514236',6,52,-10,49,3,57,13);
}

plate('gourdling','Beast','field pumpkin','walking vines',11,d=>harvest(d,0));
plate('patch_lurker','Beast','patch stalker','seven runners',18,d=>harvest(d,1));
plate('scarecrow_watcher','Upright','pumpkin watch','straw crossbar',17,d=>harvest(d,2));
plate('lantern_sower','Upright','sower','seed lantern',19,d=>harvest(d,3));
plate('harvest_effigy','Upright','hay giant','bound sheaves',31,d=>harvest(d,4));
plate('carven_king','Upright','harvest monarch','vine mantle',34,d=>harvest(d,5));
plate('bound_scarecrow','Upright','sack scarecrow','cross stitches',19,d=>harvest(d,6));
plate('sheeted_haunt','Spirit','loose page','dog ear and ink',17,d=>manor(d,0));
plate('hollow_butler','Spirit','house steward','collar and taper',19,d=>manor(d,1));
plate('lady_of_the_house','Spirit','apparition','pearls and veil',19,d=>manor(d,2));
plate('grave_mite','Arthropod','burial mite','ivory tergites',7,d=>bug(d,0));
plate('marrow_midden','Fixture','marrow mound','bone chimneys',24,d=>nursery(d,0));
plate('barrow_shambler','Upright','walking midden','maggot tunnels',26,d=>barrow(d,0));
plate('emberling','Spirit','live coal','igniting tips',8,d=>barrow(d,1));
plate('vault_tick','Arthropod','vault parasite','jade shell',8,d=>bug(d,1));
plate('tick_reliquary','Fixture','sealed urn','escaping ticks',20,d=>nursery(d,1));
plate('warren_nest','Fixture','wicker warren','tunnel opening',25,d=>nursery(d,2));

function warren(d:Brush,n:number){
  const {t,dark,bone,gold,at,pair,shade,e,oval,b,l,cord,hook,fleck}=d;
  const rat=n===1||n===2,sick=n===2,priest=n===4,fur=sick?'#938749':priest?'#8e914e':'#856453';
  if(sick){
    cord('#b68b78',8,-48,3,-106,1,-124,-30+t*8,-96,-63+t*14);
    oval('#69713c',-40,-24,39,35);oval('#79813b',-18,28,27,20);
  }else cord('#c88f81',7,-29,0,-94,-2,-117,42+t*18,-159,26+t*19);
  pair(s=>{
    const y=rat?31:54;
    cord(shade(fur),13,-31,18,-58,43,-33+s*t*7,42);
    cord(fur,13,4,13,17,y,57+8*t*s,y);
    for(let i=0;i<3;i++)hook('#e7ad94',5,51+s*8*t,y+4*(i-1),63,y+(i-1)*7,71,y+(i-1)*7-2);
    if(n===3)hook('#cbb9a5',13,48,y,81,63,104,38+t*7*s);
  });
  oval(fur,-22,0,55,rat?36:40);
  if(!rat){
    b(priest?'#52583c':n===3?'#514239':'#493946',-79,0,-61,-38,26,-41,33,26,-29,44);
    pair(()=>{l(priest?gold:'#aa8561',6,11,31,-22,41,-64,18);hook(fur,12,18,21,-19,44,-45,39)});
    if(n===3){l('#bb8852',9,-47,-25,-20,32);l('#826145',7,-53,14,-24,-31);fleck(gold,-33,1,6)}
    if(n===0)pair(()=>l('#966d4b',6,-20,27,-48,19,-61,6));
    if(priest){
      pair(()=>{hook('#7a7e3e',19,-17,22,-72,69,-91,48+9*t);l('#b9bd6d',4,0,18,-33,27,-47,11)});
      cord('#ac935d',7,-49,58,84,58);
      oval(bone,80,58,16,18);e(dark,87,50,5);e(dark,87,65,5);
    }
  }
  if(sick)for(const [x,y,r] of [[-54,-39,22],[-26,-45,12],[-22,-10,7],[-6,26,12]])fleck('#b4b54b',x,y,r);
  if(!rat)pair(()=>{hook(fur,13,-21,9,-3,31,17,33);hook('#564231',10,-11,27,-22,42,-44,41)});
  at(rat?38:27,0,.08*t,()=>{
    b(fur,-31,0,-4,-38,66,0,-4,38);
    pair(()=>{
      oval(fur,-7,26,17);e('#d78b8c',-5,26,10);
      e(dark,20,13,5);e('#f9dba9',21,12,2);
      l(bone,2,43,6,59,23);l(bone,2,39,7,50,30);
    });
    fleck('#ed9c92',50,0,6);
  });
  if(!n)at(40,41,-.38,()=>{
    for(let j=0;j<3;j++){cord('#c29257',8,-17,10*j,24-j*6,10*j);e(dark,24-j*6,10*j,3)}
    l(gold,4,-3,-3,-3,24);
  });
}
function reflection(d:Brush,n:number){
  const {t,at,pair,e,oval,ring,b,wash,l,cord,hook,gem}=d;
  const silver='#adc6dd';
  if(!n){
    oval('#526781',0,0,74,58);ring(silver,6,0,0,68,50);
    pair(()=>{hook('#cbe4ea',11,-46,33,-70,82,-91,18+t*15);gem(silver,-2,58,10)});
    wash('#8196b3',-60,6,-5,-54,51,-35,10,28);
    l('#d9f3f4',6,-49,10,-9,-34);l('#d9f3f4',3,-26,32,1,1);
  }else{
    pair(s=>{
      hook('#546787',33,-2,7,-38,64,-94,28+10*t*s);
      cord('#596680',17,-11,36,16,69,51+t*7*s,61);
      gem(silver,64+t*7*s,56,32,-.55);
      for(let j=0;j<3;j++)hook('#7c96a8',9,-7-j*11,26,-27-j*9,34,-44-j*10,10);
    });
    oval('#47546c',3,0,50,39);oval('#687b96',25,0,32,31);
  }
  at(n?41:11,0,t*.1,()=>{
    b('#e0ebed',-26,0,-13,-32,18,-27,38,0,18,27,-13,32);
    wash('#99aaba',-21,1,32,0,13,28,-8,27);
    pair(()=>e('#2d2a41',13,11,7,4,-.26));
    l('#687288',3,-11,-20,1,-7,-6,3,9,18);
  });
}
function vigil(d:Brush,n:number){
  const {t,dark,gold,glow,at,pair,e,oval,ring,p,b,l,cord,hook,fleck}=d;
  const wax='#f4dfae',queen=n===3,shrine=n===4;
  const phase=d.phase??d.stride;
  function taper(x:number,y:number,k:number,offset=0){
    at(x,y,0,()=>{
      oval('#d5ac73',9,0,39,32);
      for(let j=-1;j<=1;j++){
        const bead=pulseAt(d.phase,offset+j*1.79,5);
        const end=39-j*13+17*bead;
        cord(wax,9,5,j*18,21+j*j*4,j*23,end,j*21);
        if(bead)fleck('#fff5cd',end,j*21,6*bead);
      }
      oval(wax,-4,0,35,32);e('#bd884e',-6,0,19,17);
      l(dark,5,-4,0,-14,2,-19,-3);
      // The Wickling takes nine little strides a second. Let the feet do the scurrying.
      flame(d,-14,0,1.41,offset,n===1&&d.stride!==undefined?.25:1);
    },k);
  }
  if(n===5){
    b('#e4cb93',-89,2,-68,-44,-23,-41,-14,-75,22,-54,41,-24,94,-11,79,35,18,63,-16,39,-62,61);
    b(wax,-76,-12,-23,-42,14,-49,59,-4,68,27,4,49,-46,21);
    oval('#d7b879',0,0,28,20);e('#b6945d',0,0,17,12);
    l('#5e3b30',6,-13,-7,0,0,10,-2);fleck('#faf0c1',28+t*12,14,7);
    fleck(wax,-77,46,8);return;
  }
  if(shrine){
    pair(()=>{
      oval('#977240',0,81,23,18);fleck(glow,0,83,10);
      l('#b8914c',9,-65,51,0,87,62,44);
    });
    p('#916641',-79,-36,-36,-76,32,-76,75,-32,75,32,32,76,-36,76,-79,36);
    oval('#b69051',0,0,68);ring(glow,5,0,0,82+t*6);
    taper(7,0,1.33);
    for(let j=0;j<4;j++)at(0,0,j*1.571,()=>{
      const lit=pulseAt(phase,j*Math.PI/2,6);
      if(lit)d.halo('#ffbf51',64,0,37*lit);
      fleck(glow,64,0,7+5*lit);
    });
    if(phase!==undefined)ring('#fff9d7',7,0,0,82+t*6,82+t*6,phase,-.59,0);
    return;
  }
  if(queen||n===2){
    b('#bb9258',-96,0,-79,-55,35,-37,42,36,-74,53);
    pair(s=>hook(wax,24,17,17,-32,61+8*swayAt(phase,s),-99,39+t*9+15*swayAt(phase,1.2*s)));
    pair(()=>{l('#906d42',5,-29,19,-66,25);hook('#fbecbf',10,-11,11,-49,21,-85,9)});
    ring(gold,4,9,0,56,queen?79:56,.34+.29*swayAt(phase,.79));
  }
  pair(s=>{
    const swing=d.stride===undefined?s*7*t:s*(n===1?15:19)*Math.cos(d.stride);
    const lift=n===1?11*Math.max(0,-s*swayAt(d.stride)):0;
    cord(wax,n===1?9:18,5,13,-12,56,45+swing,59-lift);
    if(n===1)oval('#e7cd95',47+swing,60-lift,11,9);
    if(!n){
      oval('#cfb576',2+5*swayAt(d.phase,1.25*s),47,23,19);
      oval(wax,52+(phase===undefined?0:swing),60,21,17);
    }
    if(queen)taper(4+12*swayAt(phase,s*1.3),64+6*swayAt(phase,s*.67),.66,2.1*s);
  });
  if(n===2){
    const lift=19*pulseAt(d.phase,1.1,4)-18*swayAt(d.stride,-1.57);
    at(lift,-60,.17*swayAt(phase,.67),()=>{
      cord('#b98746',7,-47,0,78,0);taper(79,0,.51,1.46);
    });
  }
  if(!n){
    const arm=-19*swayAt(d.stride,-1.57);
    cord('#8f6846',8,13+arm,-57,77+arm,-57);oval('#c9aa74',78+arm,-57,14,22);
  }
  const k=n===1?1.43:1.07;
  const blink=pulseAt(d.phase,2.24,28);
  at(0,0,n===1?.19*swayAt(d.phase,1.4):0,()=>{
    taper(5,0,k);pair(()=>{e('#684032',39*k,11*k,7,6);e(glow,40*k,11*k,3,3-2.8*blink)});
  });
}
function empty(d:Brush,n:number){
  const {t,dark,gold,at,pair,e,oval,ring,p,b,l,cord,hook,gem,halo}=d;
  const silver='#a1b2c5',light='#a8eef5',rare=n===3,hem=rare?gold:silver;
  if(n===0){
    b('#42364f',-106,0,-72,-73,-32,-39,12,-54,57,0,12,54,-32,39,-72,73);
    pair(s=>{
      hook('#766190',21,-3,17,-37,74,-98,54+11*t*s);
      cord('#554868',15,16,32,27,67,60,56);
      gem('#c9a5c8',73,43,27,-.67+t*.13);
    });
    oval('#281f38',24,0,42,35);e('#151021',36,0,21,29);
    pair(()=>{l('#e9bfe4',4,38,16,46,8);hook('#ad87be',7,21,35,-26,45,-53,17)});
    pair(()=>{hook('#3c314b',19,-38,17,-72,69,-119,68+t*8);l('#916a98',4,-26,15,-71,32)});
    l('#9478ad',6,-75,0,-37,13,-9,-11,6,1);return;
  }
  if(n===2){
    pair(()=>{oval(silver,11,62+t*7,20,14);halo(light,17,49,22)});
    p('#455b78',-91,0,-38,-51,54,-63,83,0,54,63,-38,51);
    p(silver,-83,0,-34,-43,51,-54,73,0,51,54,-34,43);
    p('#627992',-65,0,-24,-34,45,-44,64,0,45,44,-24,34);
    l(silver,7,-59,0,58,0);oval(silver,-9,0,20);pair(()=>{e(dark,32,15,12,6,-.37);e(light,36,14,7,4)});
    return;
  }
  const lift=pulseAt(d.phase,rare?2.4:.4,3);
  const glance=swayAt(d.phase,1.35);
  if(rare)pair(s=>hook('#464d72',29,-8,19,-56,61,-111,33+t*16+s*17*glance));
  pair(s=>{
    const rise=lift*9+7*swayAt(d.phase,1.2*s);
    at(24+4*s*glance,52+5*s*t+rise,.23+.1*s*glance,()=>{
      oval('#677891',-31,0,26,22);ring(hem,5,-31,0,21,17,0,.12,4.39);
      if(rare)gem(gold,-31,0,12+4*pulseAt(d.phase,2+s));
      oval(silver,25,-1,17,15);
      for(let j=-1;j<=1;j++)l('#516482',3,27,j*6,37,j*6);
    });
    hook(hem,21,-70,32,-10,69,8,24);
  });
  p('#66778d',-78,-31,-13,-42,22,0,-13,42,-78,31);
  p('#222535',-65,-23,-27,-32,5,0,-27,32,-65,23);
  pair(()=>l(hem,4,-61,29,-28,38,-8,27));
  if(rare)pair(()=>hook(gold,9,-60,24,-9,27,-25,5));
  gem(light,-37+7*lift,0,10+3*lift,1.57);
  if(d.phase!==undefined)halo(light,-37+7*lift,0,17+23*lift);
  at(37+t*6+13*lift,6*glance,(rare?.21:.32)*glance,()=>{
    oval(silver,0,0,31,31);e('#1b2033',13,0,14,25);
    pair(()=>l(light,3,10,17,18,7));l(hem,6,-26,0,29,0);
    if(rare)pair(()=>hook(gold,8,5,26,-14,41,-31,12));
  });
  if(!rare){
    at(36-4*glance,-44-9*lift-7*swayAt(d.phase,-1.2),.17*glance,()=>{
      l('#886448',6,0,0,20,-6);gem(silver,42,-17,36,-.45);
    });
  }
}

plate('vermin_piper','Upright','rat musician','short panpipes',16,d=>warren(d,0));
plate('warren_rat','Beast','lean rat','bare back',13,d=>warren(d,1));
plate('fester_rat','Beast','blighted rat','uneven pustules',16,d=>warren(d,2));
plate('verminkin_skulker','Upright','rat ambusher','leather sling',16,d=>warren(d,3));
plate('verminkin_broodpriest','Upright','brood priest','skull staff',17,d=>warren(d,4));
plate('mirror_husk','Spirit','haunted glass','cracked mask',18,d=>reflection(d,0));
plate('mirrorkin_reflection','Upright','silver double','split mask',18,d=>reflection(d,1));
plate('wax_footman','Upright','wax soldier','dripping pauldrons',20,d=>vigil(d,0));
plate('wickling','Beast','walking taper','one wick',12,d=>vigil(d,1));
plate('wax_chandler','Upright','wax priest','candle staff',19,d=>vigil(d,2));
plate('chandler_queen','Upright','living candelabrum','three flames',31,d=>vigil(d,3));
plate('candle_shrine','Fixture','votive pillar','halo of waxlight',20,d=>vigil(d,4));
plate('wax_pool','Fixture','spilled wax','spent wick',16,d=>vigil(d,5));
plate('speaker_of_dusk','Upright','parliamentary robes','amethyst trim',24,d=>empty(d,0));
plate('hollow_vanguard','Upright','vacant plate','floating helm',18,d=>empty(d,1));
plate('shield_anima','Spirit','animated shield','blinking boss',19,d=>empty(d,2));
plate('the_unworn','Upright','embossed plate','gilt scrollwork',29,d=>empty(d,3));

// Reuse the pasture flock's fleece and the shipped drover skeleton.
function drove(d:Brush,n:number){
  const {c,t,dark,bone,gold,glow,at,pair,e,oval,ring,b,l,cord,hook,fleck}=d;
  if(!n){
    cord('#73503b',7,-61,0,-119,2,-127,34+t*18);
    hook('#503633',15,-122,28+t*18,-132,41+t*18,-111,57+t*14);
    pair(s=>{
      for(const x of [-45,34])oval('#583e30',x+s*7*t,43,23,13);
    });
    oval('#79513c',-21,0,79,52);oval('#98684a',14,0,53,61);
    pair(()=>{
      for(let j=0;j<4;j++)hook(j%2?'#623e32':'#7b4b33',19,36,j*12,-16,11+j*19,-58+j*11,18+j*10);
      hook('#754631',20,45,25,23,49,20,63);
      cord('#a78860',17,54,18,54,78,89,79);
      hook(bone,14,83,79,117,76,115,45);
    });
    b('#76472f',11,0,34,-35,94,-31,98,27,34,35);
    oval('#48312c',88,0,17,24);
    pair(()=>{e(glow,61,19,6,4,-.32);e(dark,93,11,5,4);hook('#4b3127',10,61,9,37,27,19,19)});
  }else if(n===1){
    const {phase,stride}=d,beat=phase??stride;
    const listen=pulseAt(phase,1.62,5)-.79*pulseAt(phase,4.43,6);
    const parts=CANINE_LOOKS.hound_drover.parts.map(part=>{
      if(part.kind==='brushTail')return {...part,rot:.52+.37*t+.52*swayAt(phase===undefined?stride:phase*3,.87)};
      if(part.kind==='runningHaunch'||part.kind==='reachingPaw')return {...part,x:part.x!+(beat===undefined?t:0)*(part.kind==='runningHaunch'?-.09:.09)};
      if(part.kind==='foldedEar')return {...part,rot:.18*t+.19*listen};
      return part;
    });
    const palette=lookPalette('#7a6a55','fur');
    if(beat===undefined){
      canineParts(d,88,parts,palette,.53);
      fleck(gold,43,26,6);
      return;
    }
    const head=parts.findIndex(v=>v.kind==='foldedEar');
    canineParts(d,88,parts.slice(0,head),palette,.53);
    fleck(gold,43,26,6);
    at(48+5*swayAt(stride,1.1),0,.32*listen+.056*t,()=>{
      c.translate(-48,0);
      canineParts(d,88,parts.slice(head),palette,.53);
    });
  }else{
    const phase=d.phase??d.stride;
    const dip=pulseAt(d.phase,2.15,4);
    ramHooves(d);
    at(-7*dip,0,-.13*dip+.06*swayAt(d.stride,.88),()=>{
      PART_PAINTERS.foldSheep(c,91,{kind:'foldSheep'},lookPalette('#e8e0cc','fur'));
      pair(()=>{
        ring('#624532',18,61,50,28,25,.25,-2.43,2.96);
        ring('#c49966',12,61,50,28,25,.25,-2.43,2.96);
        ring('#e7c28b',4,61,50,25,22,.25,-1.96,2.76);
        hook('#785637',10,33,48,54,52,54,64);
        e('#381f1b',71,17,6);e(gold,73,17,3);
      });
      ring('#8f4736',8,37,0,12,36,.05,1.65,4.77);
      pair(()=>{ring('#cbbd9b',3,-47,38,12,9,0,.1,2.6);ring('#d8cbac',3,1,32,10,8,.21,1,3.5)});
      at(26,0,.27*t+.55*swayAt(phase,1.42),()=>{
        l('#914832',7,-19,0,3,0);
        if(phase===undefined)fleck(gold,-27,0,6);
        b('#d69d42',1,0,-4,13,-23,12,-32,19,-32,-19,-23,-12,-4,-13);
        l(glow,4,-23,-11,-23,11);
        if(phase!==undefined)fleck(gold,-35,11*swayAt(phase,2.14),5);
      });
    });
  }
}
function star(d:Brush,n:number){
  const {t,at,pair,e,oval,ring,p,l,cord,hook,fleck,gem,halo}=d;
  const frost='#b3e4f4',stone='#4e6078',beat=d.phase??d.stride;
  if(!n){
    pair(s=>{
      for(const j of [-1,1]){
        const step=d.stride===undefined?undefined:footfall(d.stride,s,j>0?0:1,.12);
        const x=61*j+(step?19*step.reach:t*11*s),lift=step?22*step.lift:0;
        const flex=16*swayAt(d.phase,j+s*.83);
        cord('#90adbd',10,16*j,9,x,36-lift*.45);
        hook(frost,13,x,33-lift*.45,69*j+flex,76-lift,86*j+(step?27*step.reach:t*8*s),86-lift);
      }
    });
    oval('#7e9ba9',-6,0,55,41);gem(frost,-16,0,54+6*pulseAt(beat,2),.3*swayAt(beat,1.2));oval(stone,39,0,20);
    fleck('#dafdff',48,8*swayAt(beat,1.9),11);
  }else if(n===1){
    const {stride}=d;
    if(stride!==undefined)pair(s=>{
      const {reach,lift}=footfall(stride,s,0);
      const x=-28+41*reach,y=48-13*lift;
      p(stone,x-22,y-16,x+28,y-13,x+22,y+12,x-26,y+14);
    });
    pair(s=>{
      const y=68+s*6*t-9*pulseAt(d.phase,1.5+s,5);
      p(stone,-58,14,-19,22,-30,57,-71,53,-79,33);
      p('#657991',-45,33,-13,79,40,78,24,38);
      at(43-17*s*swayAt(stride,-1.2),y,.1*t+.15*s*swayAt(beat,.75),()=>{
        p(stone,-26,-24,17,-23,33,-7,24,21,-25,25);
        p('#899eb0',-26,-24,17,-23,33,-7,-13,4);l(frost,4,-19,10,20,3);
      });
    });
    p('#40526d',-64,-39,-38,-58,30,-51,49,-27,49,30,28,52,-43,54,-64,32);
    p('#8596a9',-64,-39,-38,-58,30,-51,13,-34,-38,-25);
    ring(frost,5,-16,0,32);e('#171c2c',-16,0,26);
    if(beat===undefined)ring('#7298b2',4,-16,0,23,11,.52*t);
    else at(-16,0,beat,()=>{
      ring('#7298b2',4,0,0,23,11);
      fleck(frost,23*Math.cos(beat),11*Math.sin(beat),5);
      halo('#87eaff',0,0,24+18*pulseAt(beat,2.5));
    });
    fleck(frost,-16,0,7);
    pair(()=>{l('#506683',5,-34,31,-11,39,20,33);l('#809ab0',4,-76,38,-55,37,-42,51)});
    p('#5c6f86',24,-27,59,-29,76,0,59,29,24,27);
    l('#a8f9fe',7,55,-16,61,0,55,16);
  }else{
    oval('#38465e',0,0,64);
    for(let j=0;j<7;j++)at(0,0,.898*j,()=>{
      gem(j%2?'#8dabc2':'#617895',53,0,23,.26);
      gem(frost,71+t*4,0,9,.42);
    });
    const charge=pulseAt(beat,.42,6);
    halo('#6dd3ff',0,0,92+23*charge);
    for(let j=0;j<5;j++)at(0,0,j*1.257,()=>{
      // Light travels out along alternate points, tracing a pentagram.
      const delay=.54+(j*3%5)*.98;
      const r=91+t*6+15*pulseAt(beat,delay+1.14,10);
      p('#9ed1ef',-4,-25,r,0,-4,25);p('#ebffff',0,-19,r,0,0,0);
      if(beat===undefined)return;
      const u=cycleProgress(beat,delay)*3.5;
      if(u>=1)return;
      const x=24+(r-24)*u;
      d.c.globalAlpha*=Math.sin(Math.PI*u)**2;
      halo('#00baff',x,0,30);
      gem('#f5ffff',x,0,11,.53);
    });
    oval('#629abc',0,0,30+4*charge);
    pair(()=>e('#d9ffff',12,11,9,5-4*pulseAt(beat,.03,24),-.43));
    halo('#aefffb',0,0,28+21*charge);
  }
}

plate('feral_aurochs','Beast','feral bull','curling horns',32,d=>drove(d,0));
plate('shepherds_hound','Beast','drover hound','collar stud',16,d=>drove(d,1));
plate('the_bellwether','Beast','lead ram','flock bell',29,d=>drove(d,2));
plate('starfall_shardling','Arthropod','skittering shard','four crystal legs',13,d=>star(d,0));
plate('gravity_warden','Upright','gravity golem','orbital chest',32,d=>star(d,1));
plate('fallen_star','Fixture','impact lattice','living five point star',29,d=>star(d,2));
