import {study} from './passNine';
import type {Brush} from './portraitInk';
import {deer,feet,whiskers} from './snowfieldStudies';
import {claw,dove} from './drylandStudies';
import {spiral,swift} from './dripstoneStudies';
const flesh='#c77583',wine='#813c53',purple='#64516f',light='#cdf6ff',bronze='#af7a3e',rust='#ae612f';
function moth(d:Brush,n:number){
  const {t,gold,glow,at,pair,oval,ring,b,l,hook,fleck,gem,halo}=d;
  const fire=!n,star=n===2,wing=['#cf602c','#abd0e4','#7475b9'][n],edge=[wine,'#637d9e','#353457'][n],lamp=['#ff8439','#b0eaff','#d0bfff'][n];
  pair(s=>{
    at(4,8,.18+t*.22,()=>{
      if(fire)oval('#ae5037',-42,34,41,24,-.74);
      else {oval(wing,-36,29,34,18,-.59);hook(edge,24,-25,29,-67,20,-96+16*s*t,star?93:50)}
      b(edge,19,-5,73,89,33,100,-15,77,-35,39,-27,6);
      b(wing,17,1,56,79,31,89,-3,70,-21,41,-17,10);
      if(star){
        for(const [x,y,r] of [[12,33,6],[21,69,8],[-3,52,4],[29,52,3]])gem('#fffde2',x,y,r);
        l('#c8c3fb',2,12,33,-3,52,21,69);
      }else if(fire){
        oval(wine,13,53,16);fleck(glow,13,53,10);l(gold,4,-31,39,-47,48,-59,45);
      }else{hook(light,16,-8,16,2,57,36,85);ring('#d7fcff',4,-47,34,10)}
    },1,.87+.21*t);
    hook(wing,5,35,7,65,53,83,36+s*14*t);
  });
  oval(edge,-5,0,50,14);oval(wing,28,0,22,19);fleck(lamp,-29,0,12);halo(lamp,-29,0,32+8*t);
}
function puff(d:Brush,polyp:boolean){
  const {t,at,e,oval,ring,cord,hook,fleck,gaze}=d;
  const col=polyp?flesh:'#a0be69';
  if(polyp)for(let i=0;i<7;i++)at(0,0,.898*i+.06*t,()=>oval(i%2?flesh:'#ae566a',57+12*Math.sin(i+t),0,35,24));
  oval(col,0,0,67+5*t,polyp?48:62);
  if(polyp){
    for(let j=0;j<3;j++)gaze(29+7*j,16*j-15,j===1?11:7,'#e79461');
    hook('#ea9f91',12,-21,19,1,58,46,29+11*t);
  }else{
    ring('#d4ea92',6,1,0,57,50,.18,2.95,5.25);
    for(let j=0;j<5;j++)fleck('#e4ef9f',18+42*Math.cos(2*j),58*Math.sin(2*j),7-j%3);
  }
  for(let i=0;i<3;i++){
    const x=-43+25*i+t*8,y=-30+18*(i%2);
    cord(col,20,x+10,y+31,x,y);oval(polyp?'#efabb1':'#c6e994',x,y,15,12);e(polyp?wine:'#546339',x,y,9,7);
    if(!polyp)fleck('#d2ed93',x-19-6*i,y-35-15*t,5-i*.6);
  }
}
function bugs(d:Brush,n:number){
  const {t,dark,bone,gold,at,pair,tint,shade,e,oval,p,b,l,hook,fleck,gem,halo}=d;
  const mite=!n,fly=n===1,jewel=n===3,col=[purple,'#86413e','#d1bb98','#199e87'][n];
  pair(s=>{
    for(let i=0;i<(mite?4:3);i++){
      const x=mite?-37+i*27:-35+i*34;
      const knee=x*1.36+4*i,end=x*1.73+18*t*s*(i%2?1:-1),leg=fly?'#906552':col;
      l(leg,mite?5:7,x,6,knee,53);
      l(leg,mite?5:7,knee,53,end,mite?89:71);
      if(!fly)fleck(tint(col),knee,53,5);
    }
    if(mite){hook(col,5,37,10,99,29,114,73+s*t*14)}
    else if(jewel){hook('#87cfb8',6,56,14,78,65,108,51+14*t*s)}
    else if(!fly){hook(shade(col),11,53,14,101,30,91,6+t*4*s)}
  });
  if(mite){
    oval('#977890',-13,0,57,35);oval(purple,38,0,25,22);
    for(let i=0;i<3;i++)l('#473348',5,-43+23*i,-29,-56+23*i,1,-39+23*i,26);
    pair(()=>fleck('#d9aec4',51,12,6));return;
  }
  if(fly){
    oval(col,-15,0,57,34);oval('#754f45',26,0,35);
    pair(s=>{
      at(15,16,-.41-.36*t,()=>{
        b('#c3baa4',9,4,-20,-13,-114,6,-99,36,-63,34);
        l('#807470',3,-93,18,-40,18,5,2);l('#807470',2,-36,17,-57,2);
      },1,1+.11*t*s);
      oval('#ca332a',50,19,23,21);l('#fd9c76',4,44,28,37,21,38,14);
    });return;
  }
  oval(shade(col),-26,0,51,34);
  oval(shade(col),48,0,32,29);oval(col,14,0,37,43);
  pair(()=>{fleck(dark,60,21,6);
    if(jewel)b(col,13,2,3,53,-55,46,-119,3,-78,1);
    else b(col,13,2,3,53,-33,56,-88,26,-78,1);
    l(tint(col,.51),5,0,22,-21,jewel?39:48,-58,jewel?26:31);
    if(jewel){p('#4cd5a3',-9,9,-48,5,-68,23,-25,31);gem(gold,-28,21,10)}
    else{l('#a1896e',4,-34,2,-42,40);for(let j=0;j<3;j++)e(bone,-17-18*j,15+j*3,6)}
  });
  if(jewel){gem('#6bfce6',15,0,25,.12*t);halo('#5cffe5',15,0,29)}
  else p(bone,12,-26,42,0,12,26,1,0);
}
function smallFur(d:Brush,thief:boolean){
  const {t,dark,bone,gold,at,pair,tint,e,oval,p,b,l,cord,hook,fleck}=d;
  const coat=thief?'#a4784c':'#52434b',x=t*23;
  if(thief){
    cord(coat,12,-41,0,-114,x,-167,-48+x,-138,-84+x,-104,-69+x,-117,-43+x);
    l('#533c35',13,-134,-84+x,-108,-68+x,-117,-44+x);
    for(let j=0;j<3;j++)l('#573e34',7,-75-j*18,x*.6-4*j,-78-j*18,9+x*.6-4*j);
  }else cord(coat,13,-52,0,-103,17,-159,x*2-6,-151,-20+x);
  feet(d,coat,48,thief?44:39,15,18);
  b(coat,-81,0,-64,-39,4,-21,42,-33,56,0,42,33,4,21,-64,39);
  l(tint(coat,.26),7,-61,-9,-22,-19,16,-11);
  if(!thief)pair(()=>{hook('#9b8492',10,9,9,-4,28,-12,18);l('#30283a',5,-36,27,-27,15)});
  at(51,0,.24*t,()=>{
    pair(()=>{p(coat,-22,8,-26,thief?41:45,10,22);p('#ca8b80',-16,18,-21,35,-4,20)});
    oval(coat,0,0,32,29);
    if(thief){oval(bone,12,0,23,27);pair(()=>oval('#382636',9,15,17,12,.52))}
    pair(()=>{fleck(thief?gold:'#aff163',14,14,6);oval(thief?bone:'#78616a',24,7,9,8)});
    if(!thief)whiskers(d,23,8,.95);
    e(thief?dark:'#dc9187',30,0,5,6);
  });
}
study('cinder_moth','Winged','ember moth','fiery eyespots and abdomen',8,d=>moth(d,0));
study('spore_puff','Mass','free cap','pollen and open vents',12,d=>puff(d,false));
study('wandering_polyp','Mass','flesh colony','rolling lobes and red tubes',15,d=>puff(d,true));
study('scuttle_mite','Arthropod','membrane mite','long angular legs',8,d=>bugs(d,0));
study('blister_fly','Winged','glut fly','veined wings and red eyes',8,d=>bugs(d,1));
study('bone_scarab','Arthropod','ossuary beetle','bone plates and curved pincers',9,d=>bugs(d,2));
study('soul_moth','Winged','gauze moth','pale swallowtails',8,d=>moth(d,1));
study('manor_mouser','Beast','house cat','green eyes and crooked tail',15,d=>smallFur(d,false));
function school(d:Brush,soul:boolean){
  const {t,dark,at,pair,e,p,b,l,hook,halo}=d;
  const scale=soul?'#8cafe1':'#adced7';
  function fish(){
    pair(s=>{hook(scale,14,-43,0,-64,22,-83,36+14*t*s);p('#669bb4',17,6,9,32,-12,12)});
    b(scale,-54,0,-1,-27,46,-17,62,0,46,17,-1,27);
    l(light,4,-32,0,0,-11,25,-7);
    pair(()=>e(soul?light:dark,34,11,5));
  }
  if(soul){
    pair(s=>hook('#a2c8ff',8,0,9,-86,28,-131,t*s*33));
    fish();halo('#a6eafa',27,0,33);
  }else{
    for(const [x,y,k] of [[-40,48,.46],[-63,-37,.45],[26,51,.34],[-8,-55,.35],[46,-36,.42],[25,3,.68]])
      at(x+t*y*.35,y*(1+t*.37),.12*Math.sin(x+t),fish,k);
  }
}
function jelly(d:Brush){
  const {t,at,oval,ring,l,halo}=d;
  for(let j=-3;j<=3;j++){
    const y=j*12;
    l(j%2?'#74aaba':light,j%2?4:7,4,y,-49,y*1.48+15*t,-88,y*1.17-13*t,-144+5*j*j,y*1.82+24*t);
  }
  at(18,0,0,()=>{
    oval('#6597ac',0,0,61,66);ring(light,5,0,0,57,63);
    for(let i=0;i<4;i++)at(0,0,i*1.57+.13*t,()=>ring('#bbe3ec',7,24,0,15,13,0,-2.5,2.5));
    halo('#8ceaff',0,0,74);
  },1-.1*t,1+.12*t);
}
function hermit(d:Brush,hoard:boolean){
  const {t,dark,bone,gold,at,pair,e,oval,cord,fleck,gem,halo}=d;
  const col=hoard?bronze:rust;
  pair(s=>{
    for(let j=0;j<3;j++)cord(col,8,-43+j*26,22,-42+j*31,56,-68+j*32+s*t*14,79);
    cord(col,10,18,20,31,56,52,56);
    claw(d,55,53,-.34+t*s*.18,s>0?.66:1.1,hoard?gold:'#de9354');
    cord(col,7,29,9,70,20);fleck(dark,71,21,8);e(bone,73,20,3);
  });
  oval(col,23,0,32,28);
  at(-29,0,.12*t,()=>spiral(d,0,0,hoard?'#edb241':'#e5bb80',.91));
  if(hoard){
    for(let i=0;i<6;i++)at(-29,0,1.047*i+.13*t,()=>gem(i%2?'#e99b32':'#ffe688',55,0,14));
    gem('#49ddd0',-29,0,24);halo('#ffdd63',-29,0,30);
  }
}
function canopy(d:Brush){
  const {t,dark,gold,at,pair,oval,b,hook,fleck}=d;
  for(let j=-2;j<=2;j++)hook(j%2?'#3975ba':'#62aee1',18,-26,j*6,-94,j*13,-151+j*j*13,j*17+14*t);
  pair(()=>at(6,13,.52+.32*t,()=>{
    b('#296e54',-32,4,23,-12,44,72,-47,62);
    for(let j=0;j<4;j++){
      hook(j%2?'#388cc0':'#275981',19,17-j*11,35,16-j*11,81,-23-j*16,109-10*j);
      hook('#71c463',16,12-j*11,16,10-j*11,44,-6-j*15,76-j*8);
    }
  }));
  oval('#469851',1,0,61,26);oval('#51ad65',39,0,31,28);
  pair(()=>fleck(dark,52,17,6));hook(gold,24,57,0,98,-8,80,22);
  for(let j=-1;j<2;j++)hook('#db4437',12,31,7*j,10,14*j,-9,17*j);
}
study('silver_shoal','Beast','shoaling fish','six scattering silver bodies',10,d=>school(d,false));
study('moon_jelly','Mass','moon jelly','four loops and drifting tentacles',15,jelly);
study('hermit_scuttler','Arthropod','hermit crab','spiral shell and uneven claws',11,d=>hermit(d,false));
study('gilded_scuttler','Arthropod','treasure crab','gilt spiral and emerald',14,d=>hermit(d,true));
study('jewel_beetle','Arthropod','gem beetle','faceted emerald wing cases',8,d=>bugs(d,3));
study('soul_minnow','Spirit','river minnow','trailing silver gauze',8,d=>school(d,true));
study('canopy_screecher','Winged','jungle parrot','hooked bill and blue train',14,canopy);
study('ruin_tailthief','Beast','masked thief','curled prehensile tail',14,d=>smallFur(d,true));
study('pale_hart','Beast','ghost stag','white mane and pale antlers',25,d=>deer(d,true));
study('gleam_dove','Winged','sun dove','light ring and gilded primaries',10,d=>dove(d,true));
study('star_moth','Winged','celestial moth','constellation spots',9,d=>moth(d,2));
study('zephyr_darter','Winged','wind darter','streaming tail and glass wings',9,d=>swift(d,2));
