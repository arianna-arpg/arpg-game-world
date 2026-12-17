import {plate,type Brush} from './portraitInk';

// The warlord leads with his jaw. The Legate's cheek fins run into the wings.
// The Titan has lava showing through the arms, not metal on top of the skin.
function infernal(d:Brush,n:number){
  const {t,dark,bone,gold,glow,at,pair,e,oval,ring,p,b,wash,l,cord,hook}=d;
  const lash=n===1,hot=n===2,wing=n===3,red=['#ad3134','#ad3740','#e45d26','#b63344'][n],tip=hot?glow:bone;
  if(wing)pair(()=>at(-12,26,.09*t,()=>{
    p('#68223e',41,15,0,78,-106,114,-62,63,-106,70,-66,32,-95,19,-9,-6);
    for(let i=0;i<3;i++)hook('#cb4452',14,19,26,-28,11+19*i,-93-i*6,19+45*i);
    cord(red,12,8,-2,39,21,-3,75,-65,100);
  }));
  if(lash)for(let i=0;i<22;i++){
    const a=.53+i*.188;ring(i%2?'#8d8183':'#d4ae8c',5,86*Math.cos(a),92*Math.sin(a)+t*6,13,i%2?5:8,a+1.55)
  }
  oval(red,-19,0,lash?57:64,lash?35:54);
  if(lash)for(let j=0;j<6;j++)ring('#debda7',4,-72+j*14,24-j*8,10,6,-.55);
  if(wing)pair(()=>hook('#6b2038',20,4,14,-39,18,-97,4));
  if(!n)pair(()=>hook('#742038',15,-8,8,-59,34,-87,14));
  pair(s=>{
    const y=lash?49:65;
    at(0,0,.085*t*s,()=>{
      cord(red,lash?23:37,-28,y-22,-13,y+7,42,y+10);
      oval(red,39,y+10,lash?18:27,lash?15:22);
      for(let j=-1;j<2;j++)hook(tip,lash?7:12,53,y+10+j*11,74,y+11+j*12,(hot?94:79)-Math.abs(j)*5,y+j*9);
      if(wing)hook('#7e1e35',16,44,62,10,89,-26,68);
      if(lash)for(let j=0;j<3;j++)ring('#b59e88',5,11+8*j,57,6,16);
    });
    if(!wing)for(let j=0;j<3;j++)hook(hot?'#98312c':'#562031',21,-32+j*17,44+j*9,-62,63+j*8,-88+j*18,52+j*17);
    oval(red,-22,y-18,33,lash?18:27,.48);
    if(hot){
      for(let j=0;j<3;j++)hook(j===1?glow:'#ffa029',20,-25,52-16*j,-65,46-j*21,-115+11*j+t*8,52-j*17);
      l(glow,5,-48,51,-25,37,-15,61,1,54,20,78);
    }
    if(lash)hook(bone,22,26,25,-25,74,-81,40+t*8);
    else if(hot){
      cord('#762c29',21,16,25,-11,51,-59,20,-19,5);
      hook(gold,13,-39,11,-17,-6,-11,23);
    }else if(wing){
      hook(dark,18,34,20,35,65,-19,86);hook('#692239',12,29,38,31,83,45,81);
    }else{
      hook('#42212b',35,35,28,-9,90,-104,58);
      hook('#dea880',18,-43,70,-71,72,-104,58);
      hook('#ea9e76',13,13,26,-7,42,-32,34);
    }
  });
  at(5*t,0,0,()=>{
    const w=lash?28:wing?34:41;
    b(red,-17,0,6,-w,47,-w,92,-21,94,17,53,w,7,w);
    pair(()=>{
      hook(wing?'#412032':red,19,51,w-9,35,w+14,7,w+9);
      wash('#441823',23,6,52,32,73,16,54,4);
      l(hot?'#fff9bd':'#ffc653',6,41,19,56,10);
      hook(hot?gold:'#76202d',12,44,8,18,22,3,w);
      if(!wing)hook(tip,9,79,16,98,17,90,5);
    });
    if(wing)p('#571934',-2,0,20,-11,66,0,20,11);
    if(hot)l(glow,5,-17,0,11,4,22,-6,46,0);
    if(lash){
      b('#481b2d',52,0,69,-18,97,0,69,18);
      pair(()=>{hook('#f0be99',7,67,14,77,10,78,2);hook('#45182a',7,28,11,0,24,-16,8)});
      pair(()=>{e('#591326',45,13,13,8,-.48);e(glow,46,12,9,4,-.48);hook('#eb8b74',8,26,23,6,44,-12,31)});
      l('#dd6045',4,5,0,53,0);
    }else if(wing){
      pair(()=>{p('#541d34',56,6,92,10,74,24);l('#fe7653',4,37,25,16,42,1,38)});
      b('#96223d',48,0,65,-15,88,-11,92,0,88,11,65,15);
      pair(()=>{
        e('#341829',54,16,16,9,-.39);
        e('#ffce61',56,15,11,5,-.43);e('#fff5aa',59,13,4,3);
        hook('#e9534d',11,43,7,21,25,6,21);
        e('#341927',78,6,5,3,-.46);
        hook('#fce4bf',8,82,18,101,19,99,5);
      });
    }else if(hot){
      p('#702125',53,0,60,-16,83,-10,86,11,61,17);
      l(glow,4,72,-13,80,-6,70,1,79,8,72,12);
      pair(()=>{e('#81212a',42,17,15,9,-.5);l('#fff8b8',7,36,19,53,11);hook('#ff9123',13,57,21,67,47,83,34)});
    }else{
      b('#631d2e',53,0,69,-21,97,-14,97,14,69,21);
      pair(()=>{e('#621422',45,15,15,9,-.47);e('#ffce60',46,15,11,5,-.47);e('#2f1722',46,15,2,5)});
      pair(()=>{e(dark,70,6,5,3,.6);hook(bone,8,92,10,91,4,86,3);hook('#712334',12,12,17,-15,29,-46,4)});
    }
  });
}

plate('balor_warlord','Upright','horned warlord','black scimitar horns',52,d=>infernal(d,0));
plate('chained_tormentor','Upright','chain scourge','long ivory hooks',23,d=>infernal(d,1));
plate('pyre_titan','Upright','walking furnace','coiled basalt horns',60,d=>infernal(d,2));
plate('archfiend_legate','Winged','red pennon wings','lancet brow',32,d=>infernal(d,3));

function breach(d:Brush,n:number){
  const {t,dark,bone,at,pair,tint,e,oval,p,b,cord,hook,fleck,gaze,gem,halo}=d;
  const skin=['#9459aa','#753f82','#542865','#d34c58','#a33959','#638bac','#425d92','#6a67bc','#4855a7','#bd5379','#893968'][n];
  const iris=['#de4266','#ff5672','#da2852','#ff951e','#ff552c','#4cccf7','#75d7ef','#9edfff','#69ecfa','#ef5867','#ff3955'][n];
  const eye=(x:number,y:number,r:number)=>gaze(x,y,r,iris,n===2||n===10);
  if(n===0){
    pair(()=>{hook('#aa66b2',35,0,23,-38,49+t*9,-92,63);hook(skin,26,14,21,-8,69,-51,82+7*t)});
    hook('#743891',49,1,0,-54,-10,-109,14+t*13);oval(skin,13,0,60,47);eye(35+t*5,0,31);
    pair(()=>hook('#da86b3',9,29,32,67,37,80,16));
  }else if(n===1||n===2||n===10){
    const lord=n===2,king=n===10;
    if(lord)pair(()=>{
      // The Riftmaw braces on jointed feeding arms around the spiral.
      cord('#622e63',24,-32,28,-96,55,-74,87,21,101);
      hook('#b2558a',25,-4,98,85,118,100,31+t*12);
      hook('#f3afad',12,78,76,95,64,100,31+t*12);
      for(let j=0;j<4;j++)oval('#823d72',-65+j*15,80+j*5,13,16,-.4);
    });
    if(king)pair(s=>{
      const x=108+t*8*s;
      cord('#9c426c',18,42,17,84,41,x,61);
      hook('#eda79c',15,x-6,60,x+22,88,x-37,94);
      hook(skin,26,-43,28,-93,102,-132,43+14*t*s);
    });
    for(let i=0;i<(king?11:8);i++){
      at(0,0,i*(king?.57:.785),()=>{
        const u=81+14*Math.sin(i*7)+t*5;
        if(!lord)hook(skin,king?31:24,34,3,u,-57,u+13,27+t*17);
        if(king&&i%2)hook('#f7b9ab',9,u+11,22,u+9,35,u-5,40);
        oval(i%2?skin:tint(skin,.13),45,i%3*6,23+i%4*4,20);
      });
    }
    oval(skin,-5,0,68,67);
    if(lord){
      pair(()=>hook('#cb789a',18,-16,37,-19,79,69,40));
      at(17,0,.09*t,()=>{
        e('#24122b',0,0,53,42);
        for(let j=0;j<17;j++)at(0,0,.37*j,()=>hook(j%2?bone:'#eb989b',9,44,0,41,12,19+7*Math.sin(j*2),13),1,.86);
        halo('#dd3388',0,0,25);eye(-5,1,13);
      });
      pair(()=>{eye(-18,49,15);eye(21,58,10);eye(-55,26,10)});
    }else if(king){
      b('#3e1639',-77,22,-17,41,27,-75,61,-49,31,12,23,66,-33,79);
      hook('#ee7293',18,-63,32,-8,52,39,-63);
      hook('#c64e77',20,53,-50,54,62,-39,69);
      eye(9,13,32);eye(-39,-22,19);eye(51,-32,16);eye(-33,56,11);eye(44,40,10);eye(-66,3,9);
    }else for(const [x,y,r] of [[-39,0,16],[-43,-36,10],[-9,-42,13],[27,-35,11],[57,-15,10],[25,-4,16],[-10,-11,9],[5,24,12],[49,23,14],[-29,39,12],[17,54,9]])eye(x+3*t,y,r);
  }else if(n===3||n===4){
    at(0,0,.11*t,()=>{
      for(let i=-2;i<=2;i++){
        const x=-101+11*Math.abs(i)+t*7;
        hook(i%2?'#eb5960':'#ec784d',30,16,i*13,-45,i*34-27,x,i*26);
        hook('#ffd072',11,-8,i*15,-32,i*29-19,x+11,i*26);
      }
    });
    if(n===3){
      pair(()=>{cord(skin,18,-6,19,7,65,43,58);hook('#f3a379',14,39,58,69,57,75,29)});
      oval(skin,18,0,48,36);eye(39,0,24);
    }else{
      halo('#fe7252',0,0,91);
      cord('#a13758',22,24,-36,87,-49,64,13,55,72,-26,54,-54,6,-28,-64,23,-36);
      oval(skin,11,1,54,51);eye(9+t*4,0,35);eye(56,-30,12);
      for(let j=0;j<3;j++)hook('#f28771',11,18+j*17,49,33+j*19,94,42+j*23,51);
    }
  }else if(n<9){
    const storm=n>=7,wide=n===6||n===8;
    pair(s=>{
      if(wide){
        p(skin,44,0,21,66,-40,91,-22,52,-94,77,-56,22,-101,33,-49,0);
        for(let i=0;i<3;i++)hook(iris,16,4,21+i*17,-25,34+i*14,-94+i*25,21+i*34+t*11);
      }
      if(storm){
        cord('#8688c9',9,-38,3,-48,68,22,wide?91:68,62,43+11*t*s);
        fleck('#bcfeff',62,43+11*t*s,10);
        p('#a1f3ff',19,15,-29,52,-22,31,-102,47+14*t,-34,12,-34,28);
      }else for(let j=0;j<3;j++)gem('#93d9e9',14-j*26,wide?61-j*8:39,32+3*j,2.27-.33*j+.09*t);
    });
    if(n===5){
      for(let i=0;i<4;i++)oval(i%2?skin:'#789daf',-67+i*29,0,37,32+6*i);
      pair(()=>hook('#b4ebf1',24,21,29,61,64,91,23));eye(42+6*t,0,24);
    }else{
      b(skin,-69,0,11,-52,71,-30,78,7,31,51);
      if(n===6){pair(()=>hook('#98c7da',13,37,20,-28,92,-126,68+t*11));e(dark,20,0,46,29);pair(()=>hook('#acdbeb',14,11,32,79,49,97,2))}
      if(n===8){eye(-14,-32,13);eye(-39,17,10)}
      halo(iris,26,0,56);eye(28+t*6,0,n===7?22:29);
    }
  }else{
    oval(skin,-29,0,50,51);e('#471937',14,0,48,41);
    pair(()=>{hook(skin,42,-22,34,63,77+10*t,95,11);for(let i=0;i<4;i++)hook(bone,10,2+i*19,45,13+i*18,36,24+i*15,13+6*(i%2));eye(-11,38,14)});
  }
}
function vessel(d:Brush,n:number){
  const {t,bone,glow,at,pair,shade,oval,ring,b,l,cord,hook,gaze,gem}=d;
  const robe=['#a83248','#507da2','#5656a6','#52254e'][n],shine=['#ff9b56','#aff7fc','#93deff','#ef86ac'][n];
  pair(s=>{
    hook(robe,55,-4,20,-59,74,-108,46+t*10);
    cord(robe,24,-3,35,0,74,51+s*t*7,72);
    oval(shade(robe),51+s*t*7,71,19,17);
    for(let i=-1;i<2;i++)hook(shine,7,59+s*t*7,71+i*8,80,71+i*11,87,65+i*8);
    if(n===0)for(let i=0;i<4;i++)hook(i%2?glow:'#ed5940',18,-13,40+9*i,-67,36+19*i,-93+t*9,57+i*15);
    if(n===1)for(let i=0;i<3;i++)gem(shine,-29+i*19,60+i*9,42,2.8-i*.48);
    if(n===2){ring(shine,4,-1,73,44,24,.5);gem(shine,-45,59+8*t*s,18);gem(shine,5,90,12)}
    if(n===3)hook('#ac537f',27,5,35,-81,139,-95,44);
    if(n===3)cord('#732e59',20,1,39,-26,80,-55,82,-84,61);
    oval(robe,-2,47,n===1?38:27,n===1?30:23,.45);
    if(n===3)for(let i=0;i<4;i++)hook(bone,9,-24+i*15,53,-13+i*15,66,-11+i*15,83);
    else gaze(-1,46,11,shine);
  });
  b(robe,-108,0,-37,-39,57,-33,61,28,-46,42);
  pair(()=>{
    l(shine,4,-76,12,-17,32,41,20);
    if(n===3)hook('#b55075',16,-19,18,-53,47,-96,32);
    if(n===2)gem(shine,-47,11,12,.54);
    if(n===1)hook('#8fbadc',13,9,25,-54,29,-88,17);
  });
  at(4*t,0,0,()=>{
    b(shade(robe),-23,0,23,-41,71,-23,77,0,71,23,23,41);
    pair(()=>hook(shine,10,55,24,3,36,n===1?-33:-14,n===1?5:22));
    gaze(37,0,23,shine,true);if(n===3)gaze(-8,0,12,shine);
    if(n===1)pair(()=>gem(shine,15,24,15,.54));
    if(n===2)pair(()=>hook(shine,10,32,25,72,49,87,14));
    if(n===0)hook(glow,14,9,0,-29,-12,-44,0);
  });
}

plate('breach_spawn','Spirit','breach fry','violet fins',15,d=>breach(d,0));
plate('breach_horror','Mass','watchful swarm','eleven wandering eyes',26,d=>breach(d,1));
plate('breach_lord','Mass','Xal','spiral throat',48,d=>breach(d,2));
plate('breach_emberkin','Mass','ember knot','molten forelimbs',13,d=>breach(d,3));
plate('breach_pyrelight','Spirit','living pyre','nerve ring',22,d=>breach(d,4));
plate('breach_rimehusk','Mass','rime plates','frost hooks',22,d=>breach(d,5));
plate('breach_hollowchill','Spirit','torn ice veil','glacial hollow',20,d=>breach(d,6));
plate('breach_arcling','Spirit','ball lightning','whisker arcs',14,d=>breach(d,7));
plate('breach_stormveil','Spirit','storm sheet','static fringe',21,d=>breach(d,8));
plate('breach_gnawmouth','Mass','jaw trap','two eyes on hinges',16,d=>breach(d,9));
plate('breach_unshaped','Mass','unfurling rift','split eye mantle',41,d=>breach(d,10));
plate('vessel_ashkarra','Upright','vessel of embers','fire plumes',48,d=>vessel(d,0));
plate('vessel_thulvane','Upright','vessel of winter','glacier pauldrons',51,d=>vessel(d,1));
plate('vessel_vexira','Upright','vessel of storms','satellite arcs',46,d=>vessel(d,2));
plate('vessel_nulgrave','Upright','vessel of hunger','feeding shoulders',55,d=>vessel(d,3));

function crusade(d:Brush,n:number){
  const {t,dark,bone,gold,glow,at,pair,layer,e,oval,ring,p,b,l,cord,hook,fleck,gem}=d;
  const steel='#9eafbd',white='#f4ebcc',red='#ac3530',blue='#374359',marshal=n===5;
  function sun(x:number,y:number,size:number){
    at(x,y,0,()=>{
      pair(()=>l(gold,5,0,0,0,19));l(gold,6,-20,0,23,0);
      for(let i=0;i<4;i++)at(0,0,.79+i*1.571,()=>hook(glow,5,4,0,12,0,16,0));
      fleck(glow,0,0,10);
    },size);
  }
  if(n===3){
    p(red,67,-86,-51,-107,-128,-96,-91,-72,-121,-47,-42,-63,62,-51);
    l(gold,4,-93,-94,-3,-93,48,-81);sun(-45,-80,.88);
    cord('#855334',8,60,-111,60,44);gem(gold,60,-115,13,1.57);
  }
  if(marshal||n===4||n===1){
    pair(()=>hook(marshal?red:white,48,14,21,-46,64,-108,46+t*13));
  }
  oval(blue,-16,0,54,43);
  pair(s=>{
    oval('#6d5248',-54+s*t*10,29,24,14);
    cord(n===1?'#92574a':steel,20,0,38,14,63,57+s*6*t,61);
    oval(blue,55+s*6*t,61,16,13);
    oval(n===1?red:steel,-7,43,n===4?33:25,21,.33);
    ring(marshal?gold:white,5,-7,43,20,16,.33,.33,3.6);
    if(marshal){
      hook(white,16,3,56,-27,89,-79,73);
      hook(red,26,-14,46,-89,83,-127,64+t*10);
    }
    if(n===4)hook(gold,14,-11,54,-54,64,-55,28);
  });
  b(white,-75,0,-57,-30,14,-32,13,32,-55,30);
  sun(-38,0,.87);
  if(n===2){
    cord('#764738',12,24,0,88,0);
    cord('#a77347',10,66,-68,122,0,66,68);
    l(bone,3,67,-68,38,0,67,68);gem(steel,97,0,13);
  }else if(n!==3){
    at(51+t*6,-60,-.12+t*.13,()=>{
      cord('#774736',7,-17,0,39,0);
      if(n===1||n===4){oval(steel,35,0,15,17);sun(35,0,.7)}
      else{p(steel,0,-8,43,-7,65,0,43,7,0,8);l(white,3,9,-2,48,-2);l(gold,6,2,-14,2,14)}
    });
    layer('board',()=>at(42-6*t,74,.13*t,()=>{
      if(n===1)oval(red,0,0,25,21);
      else{
        p(gold,-35,0,-9,-25,26,-24,38,0,26,24,-9,25);
        p(n===4?white:blue,-29,0,-6,-20,22,-20,31,0,22,20,-6,20);
      }
      sun(5,0,n===1?.82:1);
    }));
  }
  layer('head',()=>at(n===2?11:24,0,.05*t,()=>{
    oval(n===1?'#d89668':steel,0,0,32,28);
    if(n===1){hook(red,27,-14,-6,-56,-18,-74,-7);l(white,8,5,-24,14,0,5,24);pair(()=>e(dark,21,9,4,3))}
    else{
      pair(()=>{hook(blue,10,13,22,25,14,22,0);l(marshal?gold:white,4,7,23,14,4)});
      l(n===0?steel:gold,6,-23,0,30,0);
      if(n===4)pair(()=>hook(gold,8,7,19,-19,37,-37,27));
      if(marshal){hook(red,22,1,0,-48,-32,-86,-7);fleck(gold,1,0,9)}
    }
  }));
}
function abyss(d:Brush,n:number){
  const {t,dark,bone,at,pair,e,oval,p,b,l,cord,hook,fleck,gem,halo}=d;
  const hide=n===2?'#454081':'#523873',glint='#ac9bfa',sea='#80e0d8';
  if(n===3){
    pair(()=>{
      p('#372654',22,39,-59,111,-41,74,-106,88,-85,51,-126,26,-73,10);
      for(let i=0;i<3;i++)hook('#8863ae',14,1,38,-65,25+i*16,-126+i*33,26+i*42);
      cord(hide,26,-15,24,8,87,57+t*8,81);
      for(let i=0;i<3;i++)hook(sea,9,44+i*8,78,78+i*9,98,78+i*8,54);
      for(let i=0;i<3;i++)gem('#71519c',-33+i*16,38+10*i,33,2.63);
      hook(dark,23,30,24,-18,69,-90,47);hook(glint,12,-37,54,-66,55,-90,47);
    });
    for(let i=0;i<4;i++)oval(i%2?hide:'#64569c',-62+i*25,0,36,35+i*3);
    b(hide,4,0,29,-40,81,-26,93,0,81,26,29,40);
    pair(()=>{e('#271633',41,17,17,10,-.48);l(sea,6,34,21,51,11);hook(bone,11,70,23,99,23,102,2);hook('#8b76c4',8,43,7,12,20,-8,5)});
    gem(sea,11,0,12);pair(()=>{hook('#6a397d',15,61,24,32,46,12,37);e('#26192e',75,7,6,4)});
  }else{
    hook(hide,55,3,0,-59,-26,-110,22+t*16);
    oval(hide,-16,0,56,43);
    pair(()=>{
      if(n===1){
        cord(hide,25,-24,29,1,88,39,83);
        hook('#b096e6',24,23,84,111,103,99,29+10*t);
        hook(sea,10,44,81,77,85,87,50);
      }else if(n===0){
        cord(hide,16,-24,23,-7,62,29,62);hook(glint,11,28,62,51,65,57,43);
      }else for(let j=0;j<4;j++)hook(j%2?glint:hide,23,23-j*21,21,-8-j*18,104,-41-j*17,68+t*9);
    });
    if(n===0){
      pair(()=>{hook(hide,26,0,22,54,56,96,17+t*9);for(let j=0;j<4;j++)hook(bone,7,19+16*j,31,28+16*j,25,28+16*j,9+j%2*6);fleck(sea,12,27,8)});
      cord('#c36199',7,3,0,50,0,90,-6*t);
    }else if(n===1){
      b('#261936',-17,0,32,-34,79,0,32,34);
      pair(()=>{hook(hide,25,4,25,74,58,82,2);for(let i=0;i<3;i++)e(sea,7+i*16,17-i*4,5,4)});
      gem(glint,58,0,12);
    }else{
      cord(hide,50,4,0,49,-16,65,0);
      at(58,0,.23*t,()=>{
        e('#170f25',0,0,39,44);
        for(let i=0;i<11;i++)at(0,0,i*.571,()=>hook(i%2?glint:bone,11,35,0,22,9,16,1));
        halo('#904fb3',0,0,21);
      });
      pair(()=>fleck(sea,3,37,10));
    }
  }
}
function ley(d:Brush){
  const {t,gold,at,pair,oval,ring,gem,halo}=d;
  halo('#588ae4',0,0,112);
  for(let j=0;j<2;j++)at(0,0,.68+j*1.57+.26*t,()=>{
    ring('#73dee9',4,0,0,95,43);
    pair(()=>{gem('#63bedb',0,48,22,1.57);gem('#b1edff',72,26,12,.5)});
  });
  oval('#393769',0,0,44);
  for(let j=0;j<6;j++)at(0,0,j*1.047-.15*t,()=>{gem('#5492ce',57,0,33);gem('#b2e7ff',32,0,12)});
  ring(gold,4,0,0,29);gem('#d5ffff',0,0,26,1.57);
}
function hellion(d:Brush){
  const {t,gold,glow,pair,e,oval,b,l,cord,hook}=d;
  pair(()=>{
    b('#9a3138',35,28,3,113,-83,97,-15,72,-119,53,-28,26);
    for(let j=0;j<3;j++)hook('#eb703b',12,29,28,-1,62+j*13,-97+j*25,52+j*25);
    cord('#873237',22,-24,28,12,81,59,73+7*t);
    hook(gold,18,52,74+7*t,98,75,87,44);
  });
  oval('#922e31',-25,0,59,48);
  b('#c74934',-29,0,28,-44,87,-25,99,0,87,25,28,44);
  pair(()=>{
    hook('#462235',21,35,29,9,90,70,113);
    hook('#6f2333',12,31,52,-4,64,-22,47);
    hook(gold,13,34,80,39,102,70,113);
    hook('#60182c',24,62,10,29,26,5,45);
    l(glow,6,34,22,59,9);hook('#5b1728',16,69,17,100,21,106,8);
  });
  hook('#fba23c',21,36,0,-31,24,-102,0);pair(()=>{e('#5e1622',76,7,6,4);hook('#ffdf88',8,87,13,99,10,99,3)});
}
function unmade(d:Brush,n:number){
  const {t,gold,glow,at,pair,e,oval,ring,b,l,cord,hook,fleck,gem,halo}=d;
  const mist=['#ad95ed','#c2b5b6','#8bdce1','#ff9558'][n],cloth=['#503f83','#61586a','#3e6484','#863d54'][n];
  pair(()=>{
    hook(cloth,38,11,22,-37,79,-99,42+t*12);hook(mist,10,-11,27,-57,65,-106,34+t*12);
    if(n===1){cord(cloth,27,-6,31,7,73,45,69);oval('#978997',49,69,28,25);for(let j=0;j<3;j++)oval(mist,65,58+j*11,11,7)}
    if(n===2)for(let j=0;j<3;j++)ring(mist,5-j,7,0,56+j*18,62+j*14,0,.63,2.26);
    if(n===3)for(let j=0;j<3;j++)hook(j%2?glow:mist,16,24,43,-19,63+j*15,-76+j*32,79+t*9);
  });
  if(!n)at(0,0,.24*t,()=>{
    ring('#7262a5',11,0,0,92);ring(mist,2,0,0,87);
    for(let j=0;j<12;j++)at(0,0,j*.524,()=>gem(j%3?mist:gold,91,0,j%3?9:19));
  });
  b(cloth,-105,0,-29,-45,45,-52,82,0,45,52,-29,45);
  e('#151224',20,0,39,34);
  pair(()=>{
    hook(mist,12,42,35,-21,46,-46,11);
    hook(cloth,14,58,30,93,28,106,1);
    hook(mist,8,27,6,-9,18,-8,2);
  });
  halo(mist,25,0,30);
  if(!n){l(gold,4,42,-6,6,9,6,-9,42,6,42,-6);fleck(glow,25,0,5)}
  else gem(mist,27,0,12,1.57);
}

plate('crusade_footman','Upright','line infantry','sun shield',21,d=>crusade(d,0));
plate('crusade_zealot','Upright','bareheaded zealot','oath band',18,d=>crusade(d,1));
plate('crusade_arbalest','Upright','armored arbalest','braced bow',19,d=>crusade(d,2));
plate('crusade_standard_bearer','Upright','marching standard','sanguine pennon',23,d=>crusade(d,3));
plate('crusade_templar','Upright','ivory templar','gilt bevor',25,d=>crusade(d,4));
plate('crusade_marshal','Upright','solar marshal','scarlet plume',41,d=>crusade(d,5));
plate('abyssal_wretch','Beast','fan jaws','lancet tongue',18,d=>abyss(d,0));
plate('abyssal_render','Beast','reaping limbs','six points of light',23,d=>abyss(d,1));
plate('abyssal_horror','Mass','deep siphon','frilled collar',37,d=>abyss(d,2));
plate('abyssal_tyrant','Winged','abyssal dreadnought','tusked snout',60,d=>abyss(d,3));
plate('leyline_sovereign','Spirit','orbiting lattice','interlocked meridians',59,ley);
plate('hellion_tyrant','Winged','rift tyrant','forked ox horns',59,hellion);
plate('unmade_chronophage','Spirit','chronophage','broken clock dial',75,d=>unmade(d,0));
plate('lesser_brute','Spirit','echo of weight','stone fists',25,d=>unmade(d,1));
plate('lesser_conjurer','Spirit','echo of tides','radiating waves',23,d=>unmade(d,2));
plate('lesser_herald','Spirit','echo of cinders','rising embers',24,d=>unmade(d,3));
