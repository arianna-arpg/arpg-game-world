import {study} from './passTen';
import type {Brush} from './portraitInk';
const rot='#782d44',muscle='#bd4b4e',tooth='#ead5b6',shell='#526439',citrus='#c3e565',moss='#86ad46',chalk='#efe9cb',basalt='#6f7375';
function hunger(d:Brush,osseous:boolean){
  const {t,dark,bone,at,pair,oval,p,b,l,cord,hook,fleck,gaze}=d;
  const hide=osseous?'#845578':muscle;
  pair(s=>{
    const x=46+s*21*t,y=s>0?77:59;
    cord(hide,s>0?41:22,-9,33,-32,y+7,x,y);
    if(osseous){
      for(let j=-1;j<=1;j++)cord(tooth,6,-5,y+j*9,x,y+j*9);
      for(let j=0;j<3;j++)hook(bone,9,-14-j*13,61,-30-j*21,89,-44-j*23,78+t*13);
    }else{
      oval(rot,-21,y-13,24,21);
      l('#ee8474',6,-32,y-7,-9,y+13,x,y+4);
    }
    oval(hide,x,y,s>0?24:15,s>0?23:14);
    for(let j=-1;j<=1;j++)hook(tooth,10,x+6,y+j*10,x+52,y+j*23,x+61,y+16*j-12);
  });
  if(osseous){
    b('#513444',-109,0,-42,-69,23,-46,63,0,23,46,-42,69);
    for(let j=0;j<6;j++)pair(()=>{
      const x=-77+20*j;
      hook('#d0b699',13,x,2,x-14,58,x+16,49-1.75*(j-3)**2);
    });
    for(let j=0;j<6;j++)oval(tooth,-91+17*j,0,13,9);
    l(rot,6,-76,-23,-34,-11,-8,-33);for(let j=0;j<6;j++)l(bone,3,-71+j*11,-30,-66+j*11,-13);
    pair(()=>hook('#e6c7a0',16,28,22,13,66,-82,69));
    at(45,0,.11*t,()=>{
      b(bone,-48,0,-16,-38,24,-37,59,-9,59,9,24,37,-16,38);
      pair(()=>{oval(dark,16,19,14,9,-.55);fleck('#dc8dd9',19,20,6);hook(tooth,10,23,29,77,49,81,9)});
      p(rot,24,0,42,-6,42,6);for(let i=-2;i<=2;i++)l('#806755',3,49,6*i,57,6*i);
    });return;
  }
  oval(rot,-26,0,60,55);
  for(let i=0;i<5;i++)hook(i%2?hide:'#db6757',26,23,16*i-33,-37,8+14*i,-80,29-i*16);
  pair(()=>hook('#efb797',16,7,37,-60,105,-91,35));
  at(26,0,.14*t,()=>{
    oval(hide,2,0,45,41);
    b('#402030',-16,-21,42,-15,68,-4,38,19,-19,28,-3,3);
    for(let i=0;i<5;i++)pair(()=>hook(tooth,7,-5+13*i,15-i,1+12*i,7,7+11*i,5+t*4));
    for(const [x,y,r] of [[-10,-25,9],[13,-28,6],[8,30,7]])gaze(x,y,r,'#ffa349');
    hook('#e5716b',8,44,3,69,17,77+t*15,-4);
  });
}

function colony(d:Brush,n:number){
  const {t,dark,at,pair,oval,ring,p,l,cord,hook,fleck,gem}=d;
  const sacs=n===0,heavy=n===2,col=sacs?'#789349':heavy?'#545844':shell;
  pair(s=>{
    for(let j=-1;j<=1;j++){
      const x=41*j+10*t*s;
      cord(col,heavy?15:10,x*.6,17,x*1.5,66+12*j);
      hook(moss,heavy?14:8,x*1.5,66+12*j,x*1.7,98,x*2+17,88+20*t*j*s);
    }
    if(!heavy)hook(citrus,6,44,9,92,69,139,34+16*t*s);
  });
  if(sacs){
    // Distended crop, a short neck and two exposed rows of brood sacs.
    for(let j=0;j<4;j++){
      const x=-112+31*j;
      oval(col,x,0,33,44+6*j);ring(citrus,5,x,0,18,41+5*j,0,1.5,4.83);
      pair(()=>{oval('#a2c343',x,29+5*j,19+3*t);fleck('#e1f797',x,29+5*j,11)});
    }
    l(shell,7,-123,0,8,0);
  }else{
    oval(col,-18,0,heavy?80:71,heavy?66:46);
    pair(()=>{
      if(heavy){
        p('#939770',-94,4,-81,48,-27,69,24,51,41,9);
        for(let j=0;j<3;j++)l(col,9,-69+30*j,12,-77+32*j,44);
        hook('#aeab82',24,43,21,70,92,121,63);
        hook(chalk,16,114,65,148,46,127,7);
      }else{
        for(let i=0;i<4;i++)p(i%2?moss:'#72a662',11-i*14,8,-26-i*14,20,-113+i*12,92-i*13,1-i*10,44);
        hook('#abd54e',12,22,21,-31,66,-113,62);
      }
    });
    for(let j=0;j<4;j++)gem(heavy?'#605f57':citrus,-76+26*j,0,21);
  }
  at(41,0,.13*t,()=>{
    oval(heavy?'#82835f':moss,0,0,32,heavy?41:31);
    pair(()=>{fleck(dark,15,21,7);hook(col,14,27,17,63,32,70,5+5*t)});
    if(heavy)hook(chalk,17,11,0,66,0,100,-16);
    else for(let j=-1;j<=1;j++)hook(citrus,11,13,j*9,-16,j*24,-40,j*27);
  });
}
function statue(d:Brush){
  const {t,gold,glow,pair,ring,p,l,cord,fleck,gem,halo}=d;
  pair(s=>{
    for(let i=0;i<3;i++){
      const x=-12-i*12,y=43-i*8;
      p(chalk,7,15,x,y+16,-94-13*i,108-26*i+15*t,-85,36-i*9);
      l(gold,5,x-14,y,-91-i*9,89-22*i+12*t);
    }
    const x=43+16*s*t;
    cord(basalt,22,2,31,x,67);
    p('#a3a6a0',x-17,46,x+20,53,x+14,87,x-25,78);l(basalt,4,x+6,55,x+2,80);l(chalk,4,x-6,52,x+15,57);l(gold,5,x-8,50,x-17,79);
    p('#d1cdb2',-30,39,-13,10,20,19,30,61,-11,70);
    gem(gold,-2,43,12);
  });
  p(basalt,-61,0,-32,-39,18,-31,53,0,18,31,-32,39);
  ring('#e9b83f',4,9,0,51,45);p(chalk,-36,-19,24,-27,52,-8,52,8,24,27,-36,19);
  pair(()=>{l(basalt,7,13,20,32,7);fleck(glow,26,12,5)});
  gem('#db9831',-8,0,23);gem(glow,-8,0,12);halo(gold,-7,0,26);
}
study('ult_ravenous_husk','Mass','ravenous husk','asymmetric limbs and cleft jaw',37,d=>hunger(d,false));
study('ult_ossuary_leviathan','Mass','ossuary leviathan','spinal ridge and six grafted ribs',55,d=>hunger(d,true));
study('ult_royal_broodqueen','Arthropod','royal nurse','heavy segmented crop and exposed sacs',34,d=>colony(d,0));
study('ult_chitin_queen','Arthropod','chitin queen','flared jade elytra and mandibles',38,d=>colony(d,1));
study('ult_ironshell_goliath','Arthropod','ironshell goliath','ram horns and ridged carapace',48,d=>colony(d,2));
study('ult_sanctus_sentinel','Upright','votive sentinel','stone fists and gilded wing slabs',29,statue);
