import {plate,type Brush} from './portraitInk';

const jade='#558470',scute='#386355',reed='#a9bc80';
function marsh(d:Brush,n:number){
  const {t,dark,bone,at,pair,e,oval,ring,b,wash,l,cord,hook}=d;
  if(n===0){
    pair(()=>{
      hook(scute,39,-63,51,-92,96,-144,83+9*t);
      cord(jade,40,46,36,46,72,34,89);
    });
    oval(scute,-4,0,122,92);
    oval('#68967b',-4,0,114,82);
    pair(s=>{
      for(let i=0;i<4;i++)at(-73+i*46,48-(i-1.5)**2*6,(1.5-i)*-.21,()=>{
        b(i%2?jade:'#4b7466',-29,-25,19,-31,32,7,13,39,-24,26);
        l(reed,3,-19,15,0,26,15,15);
      });
      for(let i=0;i<5;i++)e('#294b45',-44+i*24,77-i%2*5,5+2*t*s,3);
    });
    for(let i=0;i<4;i++)at(-72+i*47,0,0,()=>{
      b(jade,-42,0,-4,-43,33,-23,33,23,-4,43);
      hook('#8da983',18,14,0,-10,3,-39,0);
    });
  }else if(n===1){
    cord(scute,84,-121,0,-65,0,-26,0);
    at(6*t,0,0,()=>{
      b(jade,-78,0,-45,-66,21,-70,103,-39,108,34,34,64,-45,67);
      pair(()=>{
        hook(reed,18,54,32,29,42,-47,61);
        oval(scute,25,39,24,16,-.5);
        e('#a6ffcc',34,39,10,7,-.41);e(dark,37,38,3,7);
        for(let j=0;j<3;j++)hook(bone,10,61+j*14,40-j*3,76+j*12,55-j*5,83+j*12,45-j*6);
        e(dark,85,17,6,4);
      });
      wash('#79a183',-55,0,-26,-27,81,0,-23,23);
    });
  }else if(n===2){
    cord(scute,69,-106,-152,-118,-31,-49,2);
    for(let i=0;i<3;i++)oval(jade,-107+i*6,-98+i*26,43,25,-.24);
    oval(jade,-53,-12,63,56,.48);
    at(-5,0,-.12*t,()=>{
      for(let i=-1;i<2;i++)hook(bone,24,10,i*34,94,i*44,107-i*10,i*24-18);
      b(jade,-91,-12,-49,-61,17,-61,43,-4,15,53,-47,49);
      hook(reed,21,14,1,-37,9,-75,-26);
    });
  }else{
    cord(scute,81,-151,0,-64,0,-31,0);
    for(let j=0;j<3;j++)oval(jade,-121+j*27,0,24,43-j*2);
    at(-64,0,.17*t,()=>{
      hook(jade,91,0,0,104,2,190,0);
      pair(()=>{hook(scute,29,109,5,169,17,202,59);hook(reed,10,112,9,160,12,178,40)});
      for(let j=0;j<3;j++)ring('#96ad86',6,14+j*28,0,9,39-7*j);
    });
  }
}
function mushroom(d:Brush,n:number){
  const {t,dark,bone,glow,at,pair,tint,e,oval,p,b,wash,l,cord,hook,fleck}=d;
  const cap=['#dca951','#bf813d','#d99a49','#95502c','#cf3735'][n],red=n===4,big=n===3;
  if(n===2){
    cord('#946742',8,-64,-67,74,-68);oval('#e5c398',40,-67,13,12);
    fleck(glow,80,-68,17);
    for(let i=0;i<5;i++)fleck('#f2c27c',73-i*18,-87-9*Math.sin(i)+6*t,4);
  }
  if(n===1){cord('#966a46',9,27,53,72,75);p('#b2b4a1',57,60,114,66,78,84)}
  if(red)pair(()=>{hook('#b62b29',24,61,14,44,50,11,92+t*9);l(bone,4,68,17,45,52,23,70)});
  if(red)for(let j=0;j<9;j++)at(0,0,j*.698+.08*t,()=>{
    fleck(bone,94,0,4+j%3);
    hook('#b93236',19,60,0,79,4,84,18);
  });
  if(n!==0)pair(s=>{
    cord(big?'#bf8750':bone,big?29:15,-34,34,6,67,40+s*t*7,n===2?74:65);
    if(big)for(let j=0;j<3;j++)hook(bone,10,35,51+13*j,81,64+9*j,90-j*7,44+j*8);
  });
  b(big?'#ce9655':'#ebd6a6',-66,-31,37,-43,83,-25,88,28,38,43,-66,26);
  pair(()=>{l('#ab774d',3,25,24,55,25,73,17);e(dark,64,12,5,4);e(glow,65,11,2)});
  at(n===2?-19:-12+4*t,0,.06*t,()=>{
    const w=[68,62,55,76,80][n];
    oval('#f6d596',6,0,62,w);
    for(let j=-4;j<=4;j++)l('#925e40',3,12,0,65-j*j*1.8,j*w*.21);
    b(cap,58,0,43,-w,-13,-w*1.1,-79,-w*.57,-79,w*.5,-18,w*1.15,43,w);
    wash(tint(cap,.26),-61,-23,-42,-w*.86,36,-w*.8,1,-w*.41);
    if(big)pair(()=>l('#e5ac6e',4,-50,38,-30,44,-21,57));
    for(const [x,y,r] of [[-38,-22,12],[17,31,10],[-28,33,6],[7,-42,7],[33,-11,6],[-1,10,12]].slice(0,red?6:n===1?2:4))
      e(red?bone:'#ffe5a8',x,y,r,r*.8,.26);
    if(n===2)for(let i=0;i<3;i++)oval(i===1?cap:'#b8783f',-39+i*11,28+i*16,17,13);
    if(red){oval('#e85749',-7,-5,16,14);e(bone,-10,-7,6)}
  });
}
function spores(d:Brush,n:number){
  const {t,glow,at,pair,e,oval,ring,l,cord,hook,fleck,halo}=d;
  if(!n){
    for(let j=0;j<22;j++){
      const r=16+j*3,x=Math.cos(j*2.4)*r,y=Math.sin(j*2.4)*r+t*(j%3+3);
      halo('#c5da73',x,y,44-j);
      fleck(j%3?'#e3ea94':'#babb62',x,y,j%4*2+3);
    }
  }else if(n===1){
    for(let j=0;j<9;j++)at(0,0,j*.698,()=>hook('#957447',12,40,0,73,-25,93,7));
    oval('#819749',0,0,73,65);oval('#aec25e',-11,2,52,54);
    for(const [x,y,r] of [[-32,-33,16],[-29,21,21],[16,-6,25],[33,32,11]]){
      oval('#869145',x,y,r,r*.9);e('#484125',x-2,y-2,r*.6,r*.53);
      fleck('#e6ef8d',x-9+4*t,y-8+8*t,r*.34);
    }
    for(let j=0;j<7;j++)fleck(glow,7-j*11,-59+7*Math.sin(j)+t*11,3+j%3);
  }else{
    pair(()=>{hook('#aa8356',9,-27,41,-109,95,-110,57);hook('#bd9859',8,-61,12,-95,11,-119,26)});
    oval('#553e2f',0,0,70,67);
    for(let j=0;j<19;j++)at(0,0,j*.331,()=>cord(j%3?'#ac8357':'#856446',6,56,-51,65,2,52,49));
    for(const [x,y,a] of [[-27,-22,.51],[19,-31,-.36],[-24,24,-.29],[25,19,.53]]){
      oval('#efe0b3',x,y,32,22,a+t*.12);ring('#c7ad87',3,x+3*t,y,8,21,a+t*.12,-1.55,1.55);
    }
    l('#685141',4,18,15,26,22,23,30,31,31,21,41);
  }
}
function grotto(d:Brush,n:number){
  const {t,dark,bone,at,pair,e,oval,p,b,l,cord,hook,fleck,gem,halo}=d;
  if(!n){
    oval('#716255',-4,0,72,68);
    for(let j=0;j<9;j++)at(0,0,.698*j,()=>{
      const h=j%2?101:81;
      p('#9b8977',19,-23,h,5,39,29);p('#cebd9e',19,-23,h,5,30,2);
    });
    b('#756357',-71,0,2,-29,59,-39,91+t*6,0,59,39,2,30);
    pair(()=>{
      fleck('#a7d2cd',38,18,9);
      l(dark,11,72,0,62,25,36,36);
      for(let i=0;i<4;i++)hook(bone,6,74-i*9,5+i*10,78-i*9,12+i*10,76-i*9,16+i*9);
    });
    gem('#b6a183',-28,0,45);
  }else{
    pair(s=>{
      cord('#455362',18,-53,31,-81,69,-14,54);
      cord('#384154',25,-6,26,-4,72,46,72);
      for(let j=0;j<3;j++)hook(bone,8,43,59+j*10,70,59+j*13,82+j*4,51+j*12+t*s*6);
    });
    oval('#4b5964',-17,0,64,49);oval('#394251',36,0,38,36);
    pair(()=>{e('#c6eff1',54,16,7,5);hook(bone,7,64,14,79,14,83,7)});
    cord('#8b9fa1',6,-13,-9,22,-50,85,-43+12*t,96,-14+t*12);
    halo('#9fe8ed',96,-14+t*12,29);fleck('#c4fcf1',96,-14+t*12,12);
  }
}

plate('marsh_leviathan','Aquatic','swamp carapace','four living mounts',60,d=>marsh(d,0));
plate('leviathan_head','Part','river jaw','venom tusks',38,d=>marsh(d,1));
plate('leviathan_claw','Part','jointed forelimb','three ivory claws',28,d=>marsh(d,2));
plate('leviathan_tail','Part','armored rudder','forked flukes',30,d=>marsh(d,3));
plate('mushroomling','Beast','button cap','honey spots',12,d=>mushroom(d,0));
plate('myconid_warrior','Upright','ochre cap','forager blade',20,d=>mushroom(d,1));
plate('myconid_capcaller','Upright','tiered chanterelles','spore lantern',19,d=>mushroom(d,2));
plate('bolete_brute','Upright','bronze bolete','root talons',27,d=>mushroom(d,3));
plate('amanita_sovereign','Upright','scarlet amanita','cream scales',36,d=>mushroom(d,4));
plate('spore_drifter','Spirit','spore fog','airborne motes',17,d=>spores(d,0));
plate('spore_sac','Fixture','puffball','breathing chimneys',24,d=>spores(d,1));
plate('grub_clutch','Fixture','straw cradle','cracking shells',22,d=>spores(d,2));
plate('stalagmite_lurker','Beast','cave calcite','stone jaw',27,d=>grotto(d,0));
plate('gloom_fisher','Beast','cave angler','glow lure',23,d=>grotto(d,1));

function wood(d:Brush,n:number){
  const {t,glow,at,pair,e,oval,ring,b,wash,l,cord,hook,fleck}=d;
  const bark='#845333',light='#b7854a',leaf='#829a41',elder=n===4;
  function sprig(x:number,y:number,a:number){
    at(x,y,a+.13*t,()=>{
      l('#745535',6,0,0,31,0,52,-12);
      hook(leaf,18,14,1,39,23,58,10);hook('#aec254',16,28,1,33,-19,65,-20);
    });
  }
  function twig(x:number,y:number,a:number,k:number){
    at(x,y,a,()=>{
      cord(bark,19,0,0,34,12,65,0);hook(light,13,57,2,74,9,112,-14+7*t);
      hook(bark,12,36,11,55,19,76,42);hook(light,9,60,26,68,25,87,22+t*9);
      if(n!==1)sprig(46,8,-1);
    },k);
  }
  if(n===5){
    cord(bark,49,-112,-144,-112,-35,-53,6,17,0);
    l(light,8,-121,-117,-96,-29,-36,1);
    at(-14,0,.12*t,()=>{twig(-25,11,.38,1.2);twig(-17,0,-.45,1.22);sprig(17,0,-.15)});
    return;
  }
  if(n===3){
    for(let j=0;j<8;j++)at(0,0,j*.785+.08*t,()=>{
      hook(j%2?light:bark,23,21,0,62,-68,102,10+t*12);
      hook(bark,11,65,-25,78,-50,74,-76);
      ring(j%2?bark:light,13,8*j-24,2,36,20,.33,-.9,2.8);
    });
    cord(bark,17,-41,-22,6,46,34,-13,60,-21);
    fleck(glow,32,8,8);fleck(glow,13,-22,6);return;
  }
  pair(s=>{
    if(n===0){sprig(-27,8,2.53);twig(-3,19,1,.68)}
    if(n===1){twig(-9,7,.91+t*s*.19,1.09);hook(light,10,-22,8,-65,6,-88,39)}
    if(n===2)twig(-15,38,.61+.09*t*s,.97);
    if(n>=2){
      twig(-5,40,2.75,.91);cord(bark,33,-38,33,-14,59,28,64);
      for(let i=0;i<3;i++)hook(i%2?'#658043':leaf,10,-28+i*22,39,-107,39+i*27,-121+t*8,19+i*18);
    }
  });
  b(bark,-69,0,-45,-42,12,-48,69,-31,79,34,13,41,-48,39);
  for(let i=-1;i<2;i++)hook(light,14,44,i*24,19,i*22-8,-66,i*26);
  if(n===0)oval('#bf9259',-29,0,19,29);
  if(n===1)l('#583529',5,-29,21,5,7,14,17,35,2);
  if(n===0)sprig(-31,0,3.29);
  if(n===1){
    oval('#deb275',-46,0,15,28);ring('#976138',3,-45,0,7,19);
    hook(bark,14,29,7,81,13,103,-18);
  }
  if(elder){
    oval('#67412e',-19,0,48,44);
    for(let i=0;i<3;i++)ring('#bd8649',4,-19,0,13+10*i,10+10*i,.29,-1+.2*i,4.7);
    sprig(-33,24,2.64);sprig(-29,-35,-2.13);
    for(let j=-2;j<=2;j++)hook(j%2?leaf:'#aec270',13,58,11*j,71,19*j,99-j*j*6,15*j+t*9);
    pair(()=>{wash('#392d26',12,5,46,8,57,30,-5,35);l(glow,6,20,24,40,15);hook(light,15,36,7,17,23,-1,11)});
  }else pair(()=>{
    if(n===2){
      sprig(0,36,1.85);
      hook('#73442b',21,43,1,16,28,-5,25);
      hook(light,16,63,22,78,40,103,37);
      hook('#8b592e',12,52,7,95,9,105,1);
    }
    const x=n===2?55:46;
    e('#462e22',x,16,12,11);fleck(glow,x+3,16,8);
  });
}

plate('sylvan_sapling','Tree','split shoot','two leaves',13,d=>wood(d,0));
plate('twig_snarl','Tree','broken fork','exposed growth rings',18,d=>wood(d,1));
plate('treant_warden','Tree','bole guardian','forked arms',31,d=>wood(d,2));
plate('root_snarl','Tree','root knot','coiling taproots',26,d=>wood(d,3));
plate('elder_treant','Tree','ancient oak','lichen beard',59,d=>wood(d,4));
plate('treant_bough','Part','elder limb','branching fingertips',32,d=>wood(d,5));
