import {pulseAt,swayAt} from './livingMotion';
import {plate,type Brush} from './portraitInk';

const meat='#b45c58',pale='#dfa48e',clot='#812c3e',caul='#946388',nerve='#edc7d6';
function seam(d:Brush,x:number,y:number,a:number,n=5){
  const {at,l,dark}=d;
  at(x,y,a,()=>{
    l('#6b2033',6,-7,0,n*11,0);
    for(let i=0;i<n;i++)l(dark,3,i*11-3,-8,i*11+4,6+i%2*3);
  });
}
function leg(d:Brush,x:number,y:number,a:number,size:number,hue=meat){
  const {t,bone,at,cord,hook}=d;
  at(x,y,a+.12*t,()=>{
    cord(hue,22,0,0,30,17,58,-2);
    for(let j=-1;j<2;j++)hook(j===0?bone:pale,9,51,j*7+3,74,j*13,84,j*9-9);
  },size);
}
function hair(d:Brush,n:number,r:number,phase?:number){
  const {t,at,hook,fleck}=d;
  for(let j=0;j<n;j++)at(0,0,j*6.283/n+.06*Math.cos(j*4),()=>{
    const h=26+15*Math.sin(j*9)+t*6+13*swayAt(phase,j*4*Math.PI/n);
    hook('#573347',5,r,0,r+h,-37,r+h+9,j%2?2:-31);
    fleck('#ac7068',r,0,5);
  });
}
function ooze(d:Brush,n:number){
  const {t,tint,shade,oval,b,l,hook,fleck,gaze}=d;
  const live=n>1,fizz=live?'#c8e662':'#eb9072',slime=live?'#99b63e':'#b35241';
  if(n===0){
    hook(slime,46,19,0,-64,35,-88,-21+t*15);
    oval(slime,19,0,57,47);oval(fizz,25,-5,44,36);gaze(46+t*6,0,13,'#bf6454');
    fleck(fizz,-70,18,7);return;
  }
  if(n===3){
    b(slime,-94,18,-19,-44,41,-63,83,5,48,56,-11,47);
    oval(fizz,20,-3,44,40);gaze(42+t*5,0,19,'#ac3e49');
    gaze(8,23,9,'#ca5054');l('#f5ffa1',5,-84,-1,-35,2,-50,25,-3,13);fleck(fizz,-55,32,11);return;
  }
  if(n===1){
    oval(slime,-32,-33,54,50);oval(slime,-72,-22,33,29);
    l('#963643',10,47,18,64,43,22,84,-41,64);
  }
  b(slime,-94,-22,-53,-57,1,-49,41,-79,71,-25,75,18,38,47,6,80,-46,51,-84,24,-65,13);
  for(const [x,y,r] of [[-70,26,19],[-29,-45,28],[37,35,23],[48,-35,18],[-13,55,16],[-80,-39,9]])
    oval(slime,x,y,r+3*t,r*.86);
  b(fizz,-77,0,-15,-74,73,-31,63,30,-8,55,-34,14);
  l(tint(fizz,.62),6,-50,-15,-12,-44,23,-35);
  if(n===1){
    l('#b86754',9,-49,18,-19,-19,10,-5,-1,-37);
    l('#f0a688',4,-49,16,-19,-21,9,-7,-3,-37);
    fleck(clot,-68,2,13);fleck('#ffb381',-70,-43,10);
  }
  if(live)l('#f5ffa1',4,-98,-4,-43+7*t,8,-52,24,-12,11,-25,43,31,57,69,38);
  for(const [x,y,r] of [[36,0,16],[1,20,9],[35,-34,6],[15,43,12],[-36,29,5]].slice(0,[1,4,5,2][n])){
    fleck(shade(slime),x,y,r+3);gaze(x+t*3,y,r,live?'#ab4646':'#d3924b');
  }
  for(let i=0;i<4;i++)fleck(fizz,-84-i*8,9-12*i+t*8,6-i*.9);
}
function organs(d:Brush,n:number){
  const {t,dark,bone,at,pair,e,oval,ring,p,b,wash,cord,hook,fleck,gaze}=d;
  if(n===0||n===8){
    const bile=n===8,skin=bile?'#98a546':meat;
    leg(d,-29,24,1.68,.71,skin);leg(d,8,-34,-.96,.82,skin);
    oval(skin,-14,0,62,55);
    for(const [x,y,r] of [[-32,39,30],[-51,-8,37],[3,-40,22],[-18,-14,29]])
      oval(bile?'#b2bc51':pale,x,y,r,r*.93);
    if(bile)hook('#b9c864',28,-32,-4,-117,-51,-92,-70);
    if(!bile){
      hook(meat,22,-34,23,-102,71,-95,-17);
      cord('#953b47',12,-66,30,-82,-44,-24,-55,-53,4,-19,23);
      oval('#b45855',-52,-26,18,22);
    }
    if(!bile)seam(d,-51,-26,.69);
    cord(skin,bile?45:32,11,14,31,53,65,27+t*9);
    at(63,27+t*9,.14*t,()=>{
      oval(bile?'#d6c574':pale,0,0,25,28);e('#411d31',5,1,16,21);
      if(bile){
        wash('#a6bb38',-4,0,13,-10,23,10,12,22,-4,14);
        for(let i=0;i<4;i++)fleck('#e1ec5a',16+i*10,10+i*8+t*8,7-i);
      }else for(let j=0;j<7;j++)at(3,0,j*.898,()=>hook(bone,6,17,0,13,6,9,1));
    });
    gaze(39,-19,11,'#c55838');gaze(18,-35,6,'#d19632');
  }else if(n===1||n===9||n===5){
    const massive=n===9,zombie=n===5,skin=zombie?clot:meat;
    if(massive)hook('#c1685c',41,-29,-10,-93,-8,-112,-74);
    else{leg(d,-36,-14,-2.56,.71,skin);leg(d,-22,24,2.08,.66,skin)}
    leg(d,-7,-50,-.34,zombie?1.25:.85,skin);
    if(zombie)leg(d,1,36,.68,1.2,skin);
    else{
      cord(skin,45,-11,26,-10,78,37,72);
      oval(massive?'#993945':pale,37,63,massive?52:32,massive?44:31,-.23);
      for(let i=0;i<3;i++)hook(bone,12,53,48+i*14,89,44+i*21,105-i*6,34+i*17);
    }
    b(skin,-72,-9,-30,-66,12,-68,61,-19,38,69,-17,53);
    if(zombie){
      hook('#a93948',23,-8,-38,-53,-43,-80,-24);
      for(let i=0;i<3;i++)ring('#b45154',6,-14+i*11,0,19,36,.2,1.36,4.35);
    }
    if(massive)for(let j=0;j<4;j++)cord('#cb7963',15,-34+j*15,28,-57+j*17,-34,-9+j*18,-57);
    if(n===1)pair(s=>at(-12,48,.48,()=>{
      oval('#e2c3a4',0,0,26,20);e(dark,8,8,7);e(dark,8,-8,7);p('#965a56',13,0,24,-3,24,3);
      if(s<0)hook(bone,12,0,19,-34,23,-35,51);
    }));
    seam(d,-42,14,-.55,6);
    at(37+t*6,zombie?0:-14,zombie?.2:-.5,()=>{
      oval(zombie?'#a83d49':skin,0,0,35,27);gaze(11,7,9,'#e8a148');
      if(zombie){e('#391424',11,-11,7);seam(d,24,-12,1.54,3);wash(clot,-21,-18,-1,-20,-9,4)}
      else{gaze(22,-11,6,'#c54d42');gaze(-9,-7,5,'#efc65b');hook(pale,15,22,18,51,26,58,1)}
    });
  }else if(n===2){
    b('#af615c',-54,-83,26,-59,72,-79,54,0,82,72,3,49,-58,79,-37,5);
    for(let j=0;j<6;j++){
      const x=-41+j*19;
      cord(j%2?meat:pale,13,x,-65+j%3*9,x-19+9*t,2,x+6,59-j%3*8);
    }
    seam(d,-34,19,.19,7);gaze(27,-14,14,'#9b3041');gaze(2,-26,7,'#a64441');
  }else if(n===3){
    for(let j=0;j<7;j++)at(0,0,j*.898,()=>hook(meat,26,30,0,85,-30,93,26+t*15));
    oval(meat,-7,0,69,62);seam(d,-49,16,.36);
    at(9,0,.07*t,()=>{
      b('#54152e',-45,0,-27,-54,36,-41,59,15,41,58,-8,25);
      for(let j=0;j<5;j++)at(0,0,j*1.256,()=>{
        oval('#c7766b',51,0,26,22);
        hook(pale,19,54,-12,39,23,27,14);
        hook('#efb18f',8,37,6,26,4,17,1);
      });
      cord('#cf4864',9,-21,8,-5,-17,5,17,18,1);
    });
  }else if(n===4){
    hook(clot,49,9,0,-84,-53,-102,19+9*t);
    oval('#bd384a',-18,0,58,48);
    for(let j=0;j<3;j++)ring(clot,5,-33+j*15,0,17,43,-.1,-1.33,1.22);
    pair(()=>hook(bone,18,36,21,91,56,99,9+t*5));
    cord(clot,13,12,5,52,-9,92,0);gaze(23,-21,13,'#e99948');
  }else if(n===6){
    b('#efdaca',-74,1,-42,-61,27,-76,74,-21,59,37,3,72,-69,45);
    hair(d,22,58);
    wash('#fff2e7',-47,5,-22,-67,49,-27,4,-36);
    e('#bd8788',21,9,19,16);fleck('#9d283e',22+5*t,9,12);
    for(let j=0;j<4;j++)fleck(pale,-37+j*8,17+6*(j%2),5);
  }else{
    b('#c28572',-55,-30,23,-43,73,-21,77,33,1,43,-55,23);
    for(let j=0;j<3;j++)ring(pale,7,1-j*17,0,12,35);
    oval('#d89c83',55,0,28,39);e('#601e35',58,0,17,30);
    pair(()=>{hook(bone,10,57,27,96,26,84,3+t*6);hook('#fde1b7',6,64,13,75,13,71,1)});
  }
}
function optic(d:Brush,n:number){
  const {t,oval,ring,cord,hook,fleck,gaze}=d;
  if(n===0){
    oval('#d69e4d',0,0,64);hair(d,19,61);gaze(8+t*5,0,53,'#c4912b');
    for(let j=0;j<6;j++)hook('#674038',6,-33,-47+j*17,-69,-80+j*29,-97,-56+j*22+8*t);
  }else if(n===1){
    for(let j=0;j<4;j++){
      const x=-93+(j%2)*26,y=-41+j*22+5*t;
      hook('#9bdbed',18,-7,y*.79,-57,y+10,x,y);fleck('#b0e4f1',x-6,y,8-j);
    }
    oval('#aacfdc',4,0,61,57);gaze(12,t*6,49,'#73bdd6',true);
    hook('#9f4359',11,23,47,-21,54,-40,12);
    fleck('#c9f6ff',3,43,10);fleck('#bdddec',-16,62+t*9,6);
  }else{
    const tower=n===3;
    if(!tower){leg(d,4,11,.72,.96);leg(d,-4,-9,-.88,.91)}
    oval(meat,1,0,tower?42:60,tower?83:48);
    for(const [x,y,r] of (tower?[[3,-60,13],[23,-29,18],[-11,-6,11],[19,17,15],[-14,46,20],[16,61,8]]:[[-66,-55,17],[-17,-76,13],[-71,26,12],[-25,74,19],[37,-11,15]])){
      if(!tower)cord(pale,11,3,0,x-14,y/2,x+6*t,y);
      else ring(clot,5,x,y,r+4);
      gaze(x+t*5,y,r,'#b03b45');
    }
    if(tower)seam(d,-29,-59,1.37,4);
  }
}

plate('lesser_ooze','Mass','ooze bud','single clot',12,d=>ooze(d,0));
plate('viscous_ooze','Mass','rust jelly','suspended viscera',25,d=>ooze(d,1));
plate('galvanic_ooze','Mass','electric slime','charged veins',25,d=>ooze(d,2));
plate('galvanic_globule','Mass','charged bud','two inclusions',12,d=>ooze(d,3));
plate('gutspray_hurler','Mass','gut lobber','offset gut tube',21,d=>organs(d,0));
plate('flesh_amalgam','Upright','stitched giant','skull shoulders',31,d=>organs(d,1));
plate('membrane','Mass','muscle sheet','pleated tendons',27,d=>organs(d,2));
plate('corpse_bloom','Mass','carrion flower','five folding lips',26,d=>organs(d,3));
plate('hemophage','Beast','blood leech','siphon fangs',18,d=>organs(d,4));
plate('clot_shambler','Upright','clotted corpse','stitched jaw',25,d=>organs(d,5));
plate('pale_corpuscle','Mass','pale cell','ciliary fringe',21,d=>organs(d,6));
plate('tract_worm','Coiled','gut parasite','paired barbs',18,d=>organs(d,7));
plate('bile_retcher','Mass','bile bladder','leaking throat',21,d=>organs(d,8));
plate('pyloric_warden','Mass','pyloric muscle','one crushing arm',31,d=>organs(d,9));
plate('lidless_watcher','Spirit','exposed eye','lash roots',18,d=>optic(d,0));
plate('weeping_orb','Spirit','weeping eye','tear trails',16,d=>optic(d,1));
plate('stalk_shepherd','Mass','eye nursery','five stalks',23,d=>optic(d,2));
plate('spire_of_eyes','Mass','eye column','embedded eyes',28,d=>optic(d,3));

function brood(d:Brush,n:number){
  const {t,dark,bone,at,pair,e,oval,ring,b,l,cord,hook,fleck,gaze,gem,halo}=d;
  const dream=n===9,egg=n===7,tick=!n||dream;
  const shell=dream?'#ba8fac':'#7a526e',pulse='#f5c1ff';
  function legs(k:number,w:number){
    pair(s=>{
      for(let j=0;j<k;j++){
        const x=33-j*34;
        cord('#53304c',8,x,17,x-j*7,59,x+12*t*s-14,w-j%2*12);
        hook(caul,9,x,23,x+27,54,x+14,71);
      }
    });
  }
  if(tick||n===1||n===5){
    legs(n===5?4:3,tick?84:94);
    if(dream)pair(()=>{cord(caul,6,12,12,50,72,87,51+t*7);fleck(pulse,87,51+t*7,8)});
    oval(n===1?'#f5dfca':shell,-23,0,61,n===5?58:47);
    for(let i=0;i<3;i++)ring(n===1?'#bc9494':'#58354f',5,-54+i*25,0,21,42,.08,-1.4,1.4);
    oval(shell,37,0,34,32);
    pair(()=>{hook(nerve,12,56,18,88,32,91,6);fleck(dream?pulse:bone,52,15,7)});
    if(n===1){
      oval('#eedfc8',-9,0,61,57);
      l('#b88686',4,-62,-4,12,-22,45,0,40,26);
      hook('#fff5d3',20,-31,24,9,49,39,18);
      fleck(pulse,45,0,11);
    }
    if(n===5){
      oval('#bc768c',58,0,31,31);e(dark,62,0,23,23);
      for(let j=0;j<11;j++)at(62,0,j*.571,()=>hook(bone,6,23,1,18,3,10,0));
      for(const [x,y,r] of [[-62,17,23],[-28,32,20],[-38,-4,27],[-4,-28,18],[-64,-27,17]])oval('#d48d9d',x,y,r,r*.85);
      seam(d,-45,0,.5,4);gaze(26,0,14,'#803865');
    }
  }else if(n===2||n===4){
    const web=n===4;
    pair(s=>{
      for(let j=0;j<3;j++){
        const x=web?76-j*75:101-j*38,y=(web?58:41)+26*j%46+t*13*s;
        cord(j%2?caul:nerve,web?5:8,-34+j*22,8,x-57,y+19,x,y);
        if(web){fleck(pulse,x,y,9);halo('#cf78fa',x,y,19)}
        else hook(nerve,9,x-8,y+3,x+27,y+2,x+33,y-24);
      }
    });
    if(web){oval('#483250',0,0,52,34);gem(nerve,12,0,62);gaze(26,0,16,'#bd60c5')}
    else{
      oval(shell,-21,0,55,36);
      for(let i=0;i<4;i++)ring(bone,7,-48+i*18,0,11,32,.15);
      hook(caul,14,27,0,58,-18,108,t*16);fleck(pulse,6,0,8);
    }
  }else if(n===3){
    leg(d,-37,2,2.13,.91,caul);leg(d,-54,-19,-2.42,.74,caul);
    oval(caul,-25,0,58,55);gaze(-28,-33,12,'#a65477');
    at(27,-1,.1*t,()=>{
      oval('#d695a3',0,0,54,60);e('#2b122b',4,0,40,48);
      for(let j=0;j<19;j++)at(2,0,.331*j,()=>hook(nerve,8,42,0,30,-7,22-j%2*8,-1));
      cord('#da5875',11,-4,0,31,10,58,-14,91,t*15);
    });
  }else if(n===8){
    b(caul,-103,0,-32,-55,32,-37,43,30,-45,58);
    pair(s=>{
      cord('#975c76',15,-13,25,31,79,73,36+t*9*s);
      hook(nerve,13,65,44+t*8*s,89,36,88,22);
      hook('#d19ab2',14,16,12,-41,44,-88,13);
    });
    oval('#cb96a8',19,0,38,32);e('#351e32',43,0,12,26);
    pair(()=>fleck(pulse,48,11,6));
    oval(nerve,-27,0,19,14);
  }else{
    if(egg){
      oval(shell,-25,0,52,54);
      for(let i=0;i<5;i++)at(-31,0,1.41+i*.84,()=>oval(caul,51,0,26,19));
      pair(()=>hook(caul,17,-42,42,31,74,75,15));
    }else{
      oval(shell,0,0,76,65);
      for(let i=0;i<7;i++)at(0,0,i*.898,()=>oval(caul,56,0,25,24));
      cord('#af6788',18,-21,-23,-61,-90,-15,-93,3,-60);
      cord('#865171',13,33,0,98,34,110,0+t*11);
    }
    if(egg){
      oval('#eed6c6',15,0,72+3*t,42);
      l('#aa768c',4,-55,1,-22,-16,13,2,62,0);
      hook('#f7eee2',11,-40,-16,8,-52,49,-9);
      fleck(caul,22,34,15);fleck('#cc8ea2',-41,31,12);
    }else{
      oval('#bd627d',0,0,53+5*t);
      for(let j=0;j<8;j++)at(0,0,j*.785,()=>hook(nerve,13,73,0,48,21,14+t*5,6));
      halo('#fa7a97',0,0,43);fleck('#8c2349',0,0,17+t*4);
    }
  }
}
function glut(d:Brush,n:number){
  const {t,dark,bone,at,pair,e,oval,ring,b,l,cord,hook,gaze}=d;
  if(n===1){
    hook(meat,21,8,-39,-42,-101,-58,-94+t*11);
    oval('#eac1a9',0,0,59+t*5,68);
    l(meat,4,-49,22,-16,-5,-15,-43,8,-62);l(meat,4,-15,-11,16,13,36,51);
    for(let j=0;j<3;j++)oval('#bb7175',26-j*29,32-j*27,18,13);
    return;
  }
  if(n===5){
    pair(()=>{
      leg(d,-28,12,2.32,.69,'#778494');leg(d,1,33,.53,1.07,'#9aa8b0');
      cord(bone,9,21,20,2,69,-61,108);
      for(let i=0;i<3;i++)hook(bone,7,6-i*21,56+i*15,23-i*19,88+i*18,21-i*13,98+i*12);
    });
    oval('#718297',-24,0,57,37);
    pair(()=>{for(let i=0;i<4;i++)hook('#b6c4c2',20,6,7+i*7,-44,12+i*21,-91+i*16,16+i*8)});
    b('#e1dac4',-21,0,8,-36,59,-25,93,0,59,25,8,36);
    pair(()=>{e(clot,32,15,10,6,-.61);hook(bone,7,69,13,87,13,90,1)});
    e(dark,74,0,9,6);return;
  }
  if(n===2||n===3){
    const step=n===2?19*swayAt(d.stride,-Math.PI/2):0;
    leg(d,-32+step,28,1.27,n===3?1.13:.8);leg(d,11-step,-29,-.66,.98);
    oval(meat,-22,29,48,47);oval(pale,-54,-36,33,29);
  }
  oval(n===4?'#8f4244':meat,-8,0,76,n===2?62:87);
  for(let j=0;j<(n===0?6:4);j++){
    const x=-58+j*17+(n===2?8*swayAt(d.stride??d.phase,j*.85):0);
    ring(n===0?'#e4a088':'#763543',n===0?9:6,x,0,18,62-j*3,-.25,1.6,4.75);
  }
  if(n===3)for(const [x,y,r] of [[-28,-58,24],[-57,-18,31],[-34,26,21]]){
    const swell=d.phase===undefined?0:Math.sin(d.phase-y*.04);
    oval('#da8164',x-6*swell,y,r+7*swell);
  }
  if(n===4)hair(d,30,71,d.phase);
  seam(d,-42,34,.41,6);
  for(let j=0;j<3;j++)gaze(7+j*19,-45-j%2*14,6+j,'#d18639');
  const swallow=n===4?pulseAt(d.phase,3,2):0;
  at(47,13,.11*t+.24*swallow,()=>{
    const r=[20,0,31,40,50][n];
    oval('#c27468',0,0,r,r+7);e('#521b30',6,2,r*.7,r*.89);
    if(n===0||n===3){
      pair(()=>{for(let j=0;j<4;j++)hook(pale,8,1+j*6,r*.71,4+j*6,r*.48,6+j*6,j%2*6)});
      const reach=d.phase===undefined?0:Math.cos(d.phase);
      hook('#e37e89',11,3,0,36,15,57+21*reach,-12+14*t*reach);
    }else if(n===2){
      for(let j=0;j<5;j++){
        const bite=pulseAt(d.phase??d.stride,2+j*.26,5);
        hook(bone,9,16,-22+j*12,50,-33+j*18,54+12*bite,(-18+j*10)*(1-.57*bite));
      }
    }else{
      // The six valves peel back in sequence, then seal together.
      if(swallow)e('#330f23',3,1,28*swallow,31*swallow);
      for(let j=0;j<6;j++)at(0,0,j*1.047,()=>{
        const open=swallow*(.82+.18*swayAt(d.phase,j*1.047));
        hook(pale,19,39,0,22+14*open,30,2+26*open,5+16*open);
      });
    }
  });
}

plate('caul_tick','Arthropod','caul parasite','forked mandibles',11,d=>brood(d,0));
plate('amnion_creeper','Arthropod','cocoon crawler','amnion hood',16,d=>brood(d,1));
plate('caul_lasher','Coiled','ribbed spindle','whip tendons',21,d=>brood(d,2));
plate('vor_maw','Mass','voracious gland','reeling tongue',31,d=>brood(d,3));
plate('nerve_weaver','Arthropod','living synapse','terminal bulbs',18,d=>brood(d,4));
plate('chrysalid_broodmother','Arthropod','brood carrier','cluster of cysts',33,d=>brood(d,5));
plate('caul_heart','Fixture','living pump','muscular cage',33,d=>brood(d,6));
plate('birthing_pod','Fixture','incubator','splitting membrane',23,d=>brood(d,7));
plate('caul_midwife','Upright','nursery attendant','cradled egg',20,d=>brood(d,8));
plate('dream_tick','Arthropod','dream parasite','hypnotic feelers',13,d=>brood(d,9));
plate('vat_sow','Mass','breeding vat','exposed ribs',29,d=>glut(d,0));
plate('birthing_sac','Part','grub nursery','veined skin',12,d=>glut(d,1));
plate('gutwall_titan','Mass','gut titan','tusked gullet',46,d=>glut(d,2));
plate('glut_incarnate','Mass','swollen belly','lapping tongue',54,d=>glut(d,3));
plate('maw_entire','Mass','feeding organ','six muscular valves',63,d=>glut(d,4));
plate('hunt_wendigo','Beast','frost revenant','exposed skull',34,d=>glut(d,5));
