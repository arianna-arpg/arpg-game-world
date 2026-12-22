import {study} from './passTen';
import {footfall,golemStep,processionStep,pulseAt,swayAt} from './livingMotion';
import type {Brush} from './portraitInk';
const rot='#782d44',muscle='#bd4b4e',tooth='#ead5b6',shell='#526439',citrus='#c3e565',moss='#86ad46',chalk='#efe9cb',basalt='#6f7375';
function hunger(d:Brush,osseous:boolean){
  const {t,dark,bone,at,pair,oval,p,b,l,cord,hook,fleck,gaze}=d;
  const hide=osseous?'#845578':muscle;
  const phase=osseous?undefined:d.phase??d.stride;
  const taste=pulseAt(phase,2.38,6),retract=pulseAt(phase,3.59,9);
  pair(s=>{
    const step=!osseous&&d.stride!==undefined?footfall(d.stride-(s>0?.49:0),s,0):undefined;
    const x=46+(step?step.reach*(s>0?23:32):s*21*t);
    const y=(s>0?77:59)+(step?13*step.lift:6*swayAt(phase,1.38*s));
    cord(hide,s>0?41:22,-9,33,-32,y+7,x,y);
    if(osseous){
      for(let j=-1;j<=1;j++)cord(tooth,6,-5,y+j*9,x,y+j*9);
      for(let j=0;j<3;j++)hook(bone,9,-14-j*13,61,-30-j*21,89,-44-j*23,78+t*13);
    }else{
      oval(rot,-21,y-13,24,21);
      l('#ee8474',6,-32,y-7,-9,y+13,x,y+4);
    }
    oval(hide,x,y,s>0?24:15,s>0?23:14);
    for(let j=-1;j<=1;j++)hook(tooth,10,x+6,y+j*10,x+52,y+j*23,x+61-9*retract,y+16*j-12-10*retract);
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
  at(26+6*taste,0,.14*t+.09*swayAt(phase,1.35),()=>{
    oval(hide,2,0,45,41);
    const gap=9*taste-4*retract;
    b('#402030',-16,-21-gap,42,-15-gap,68,-4,38,19+gap,-19,28+gap,-3,3);
    for(let i=0;i<5;i++)pair(()=>hook(tooth,7,-5+13*i,15-i+gap,1+12*i,7+gap,7+11*i,5+t*4+.74*gap));
    for(const [x,y,r] of [[-10,-25,9],[13,-28,6],[8,30,7]])gaze(x,y,r,'#ffa349',false,phase===undefined?undefined:phase-4.52-.11*r);
    hook('#e5716b',8,44,3,69+14*taste,17+18*swayAt(phase,.88),77+t*15+22*taste-15*retract,-4+19*swayAt(phase,1.8));
  });
}

function colony(d:Brush,n:number){
  const {t,dark,at,pair,oval,ring,p,l,cord,hook,fleck,gem}=d;
  const sacs=n===0,heavy=n===2,col=sacs?'#789349':heavy?'#545844':shell;
  const phase=d.phase??d.stride;
  const ram=heavy?pulseAt(phase,3.8,5):0;
  const raise=heavy?0:pulseAt(d.phase,sacs?4.2:2.8,6);
  pair(s=>{
    for(let j=-1;j<=1;j++){
      const step=d.stride!==undefined?footfall(d.stride,s,j+1,sacs?.43:.22):undefined;
      const x=41*j+(phase===undefined?10*t*s:0);
      const reach=step?step.reach*(sacs?23:34):0,lift=step?step.lift*18:0;
      const knee=x*1.5+.52*reach,h=66+12*j-lift*.41;
      cord(col,heavy?15:10,x*.6,17,knee,h);
      hook(moss,heavy?14:8,knee,h,x*1.7+reach,98-lift,x*2+17+reach,88+(phase===undefined?20*t*j*s:-lift));
    }
    if(!heavy){
      const sweep=13*swayAt(phase,s*1.3);
      hook(citrus,6,44,9,92,69+12*raise,139-sweep,34+(phase===undefined?16*t*s:10+7*t*s)+sweep);
    }
  });
  if(sacs){
    // Distended crop, a short neck and two exposed rows of brood sacs.
    const ridge:number[]=[];
    for(let j=0;j<4;j++){
      // The abdomen lags the planted feet. Keep each pair of sacs, its
      // highlights and the central seam on that same moving segment.
      const lag=(3-j)*.74,swell=pulseAt(d.phase,1.3+lag,5);
      const x=-112+31*j-9*swell+6*swayAt(d.stride,lag);
      const y=3*swayAt(d.phase,lag)+13*swayAt(d.stride,lag+1);
      const h=44+6*j+6*swell;
      oval(col,x,y,33,h);ring(citrus,5,x,y,18,h-3-j,0,1.5,4.83);
      ridge.push(j===0?x-11:x,y);
      pair(s=>{
        const fill=pulseAt(phase,1.4+lag+s*.36,6);
        const offset=phase===undefined?0:s*[3,-2,4,2][j];
        const u=x+offset,v=s*y+29+5*j+7*fill-offset*.6;
        oval('#a2c343',u,v,19+3*t+4*fill+offset*.63);
        fleck('#e1f797',u,v,11+3*fill+offset*.4);
      });
    }
    if(phase===undefined)l(shell,7,-123,0,8,0);
    else l(shell,7,...ridge,8,0);
  }else{
    oval(col,-18,0,heavy?80:71,heavy?66:46);
    pair(s=>{
      if(heavy){
        p('#939770',-94,4,-81,48,-27,69,24,51,41,9);
        for(let j=0;j<3;j++)l(col,9,-69+30*j,12,-77+32*j,44);
        // The ivory tips stop short of the central spike at full closure.
        const horn=()=>{
          hook('#aeab82',24,43,21,70,92,121,63);
          hook(chalk,16,114,65,148,46,127,7);
        };
        if(phase===undefined)horn();
        else at(43,21,.14*(1+swayAt(phase,.36))*(1-ram),()=>at(-43,-21,0,horn));
      }else{
        // The long outer vane opens first. Each smaller plate follows
        // around the base of the wing, with the gold rim on the outer vane.
        const angle=(i:number)=>-.33*pulseAt(d.phase,1.96+i*.34+s*.14,4)
          +.15*swayAt(d.stride,i*.4+s*.34);
        for(let i=0;i<4;i++)at(0,0,angle(i),()=>{
          p(i%2?moss:'#72a662',11-i*14,8,-26-i*14,20,-113+i*12,92-i*13,1-i*10,44);
        });
        at(0,0,angle(0),()=>hook('#abd54e',12,22,21,-31,66,-113,62));
      }
    });
    for(let j=0;j<4;j++)gem(heavy?'#605f57':citrus,-76+26*j,0,21);
  }
  at(41+14*ram+9*raise,0,.13*t,()=>{
    oval(heavy?'#82835f':moss,0,0,32,heavy?41:31);
    pair(()=>{fleck(dark,15,21,7);hook(col,14,27,17,63,32,70,5+5*t+(sacs?10:21)*raise)});
    if(heavy)hook(chalk,17,11,0,66,0,100,-16);
    else for(let j=-1;j<=1;j++)hook(citrus,11,13,j*9,-16,j*24,-40,j*27);
  });
}
function statue(d:Brush){
  const {t,gold,glow,pair,ring,p,l,cord,fleck,gem,halo}=d;
  const {phase,stride}=d,awaken=pulseAt(phase,3.32,5);
  processionStep(d,basalt,43);
  pair(s=>{
    const step=stride===undefined?undefined:golemStep(stride,s);
    // Each rigid slab pivots around its root. Carry the inlay with the stone.
    for(let i=0;i<3;i++){
      const lift=pulseAt(phase,1.78+.43*i,5);
      const angle=(.29+.055*i)*lift+.085*swayAt(stride,s*.74+i*.34);
      const tilt=phase===undefined&&stride===undefined?t:0;
      d.at(7,15,-angle,()=>{
        const x=-19-i*12,y=28-i*8;
        p(chalk,0,0,x,y+16,-101-13*i,93-26*i+15*tilt,-92,21-i*9);
        l(gold,5,x-14,y,-98-i*9,74-22*i+12*tilt);
        if(lift>.01){
          l(glow,4*lift,x-14,y,-98-i*9,74-22*i);
          halo(gold,-98-i*9,74-22*i,29*lift);
        }
      });
    }
    const x=43+(step?19*step.swing:16*s*t-18*awaken);
    cord(basalt,22,2,31,x,67);
    p('#a3a6a0',x-17,46,x+20,53,x+14,87,x-25,78);l(basalt,4,x+6,55,x+2,80);l(chalk,4,x-6,52,x+15,57);l(gold,5,x-8,50,x-17,79);
    p('#d1cdb2',-30,39,-13,10,20,19,30,61,-11,70);
    gem(gold,-2,43,12);
  });
  p(basalt,-61,0,-32,-39,18,-31,53,0,18,31,-32,39);
  ring('#e9b83f',4,9,0,51,45);p(chalk,-36,-19,24,-27,52,-8,52,8,24,27,-36,19);
  pair(()=>{l(basalt,7,13,20,32,7);fleck(glow,26,12,5)});
  gem('#db9831',-8,0,23);gem(glow,-8,0,12+6*awaken);halo(gold,-7,0,26+43*awaken);
}
study('ult_ravenous_husk','Mass','ravenous husk','asymmetric limbs and cleft jaw',37,d=>hunger(d,false));
study('ult_ossuary_leviathan','Mass','ossuary leviathan','spinal ridge and six grafted ribs',55,d=>hunger(d,true));
study('ult_royal_broodqueen','Arthropod','royal nurse','heavy segmented crop and exposed sacs',34,d=>colony(d,0));
study('ult_chitin_queen','Arthropod','chitin queen','flared jade elytra and mandibles',38,d=>colony(d,1));
study('ult_ironshell_goliath','Arthropod','ironshell goliath','ram horns and ridged carapace',48,d=>colony(d,2));
study('ult_sanctus_sentinel','Upright','votive sentinel','stone fists and gilded wing slabs',29,statue);
