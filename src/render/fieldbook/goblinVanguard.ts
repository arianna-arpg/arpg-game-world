import {study} from './passFifteen';
import {cycleProgress,footfall,gripPoint,pulseAt,swayAt} from './livingMotion';
import type {Brush} from './portraitInk';

const leaf='#84af3d',moss='#577b31',leather='#804a34',boot='#4e3331',brass='#c49043',iron='#696173';
export function goblinFace(d:Brush,green:string,brute=false){
  const {t,dark,bone,gold,pair,ring,p,b,hook,fleck}=d;
  pair(s=>{
    const y=(brute?77:91)+s*t*6;
    p(moss,-36,6,-55,y,-12,59,9,23);
    p(green,-31,18,-51,y-6,-34,49,-9,30);
    hook('#bc8852',10,-11,27,-26,49,-46,y-14);
    if(s<0)ring(gold,4,-30,55,7);
  });
  b(green,-48,0,-24,-38,10,-39,34,-23,47,0,33,23,10,39,-26,36);
  pair(()=>{
    p(dark,4,27,8,9,35,6,29,21);fleck('#ffcf61',21,15,6);
    hook('#b9cd58',8,-12,22,8,8,25,7);
    hook(bone,7,32,21,44,21,46,10);
  });
  p(moss,21,0,38,-8,53,0,39,8);
}
function goblin(d:Brush,n:number){
  const {t,bone,at,pair,oval,p,l,cord,hook,fleck,gem,halo}=d;
  const brute=n===2,mage=n===1,green=brute?'#799639':mage?'#95ba47':leaf;
  const beat=mage?d.phase??d.stride:undefined;
  const chant=mage?pulseAt(d.phase,2.12,4):0;
  const answer=mage?pulseAt(d.phase,4.19,7):0;
  const tips:{x:number;y:number}[]=[];
  pair(s=>{
    const step=mage&&d.stride!==undefined?footfall(d.stride,s,0):undefined;
    const x=step?-36+step.reach*31:-46+t*s*12,y=step?31-9*step.lift:brute?34:25;
    cord(moss,brute?20:14,-11,16,x,y);
    oval(boot,x-7,y,18,13,-.28);l(leather,6,x,y-10,x+3,y+10);
  });
  oval(green,-13,0,brute?49:37,brute?47:34);
  l(boot,11,-31,-31,-12,-4,-29,29);l(brass,5,-24,-22,-21,-10);
  pair(s=>{
    const x=(brute?44:55)+t*s*(brute?19:23)+(s<0?30*chant:17*answer),y=brute?69:57+9*chant;
    cord(green,brute?22:13,-12,24,-8,y,x,y);
    if(brute){
      oval(leather,-11,49,27,22,.22);
      l(brass,5,-26,35,-9,30,9,42);
      for(let j=-1;j<=1;j++)fleck('#d9bc75',-13+j*11,60+j*3,4);
    }
    const tilt=.26*t*s-(s>0?.41*answer:.49*chant);
    at(x,y,tilt,()=>{
      if(mage&&s>0){
        cord(leather,7,-131,0,61,0);
        pair(()=>hook(brass,11,35,0,46,32,74,14));
        gem('#b4fa74',61,0,21);halo('#bcff63',61,0,27+29*answer);
        for(let i=0;i<3;i++)l(bone,3,26-i*6,-6,24-i*6,6);
      }else if(brute&&s>0){
        cord(boot,9,-64,0,47,0);
        p(iron,25,-20,60,-31,78,-10,67,30,31,25);
        l('#b3a2a1',7,31,-14,56,-21,68,-8);
        l(brass,7,40,14,59,12);
      }else if(!brute&&!mage){
        l(brass,6,10,-11,10,11);
        hook('#b3b6ae',15,13,0,41,15,63,-12);hook(bone,4,15,3,39,12,57,-6);
      }else if(mage){
        for(let i=-1;i<2;i++)hook(green,7,3,i*6,25,11*i,27+6*chant,(8+9*chant)*i-6);
        fleck('#ddf76d',28,1,8+5*chant);halo('#b9e763',28,1,21+13*chant);
      }
      oval(brute&&s<0?leather:moss,0,0,brute?17:12,brute?16:10);
      for(let j=-1;j<=1;j++)l(green,brute?7:4,1,j*(brute?9:5),brute?16:11,j*(brute?8:5));
    });
    if(mage&&d.phase!==undefined){
      const tip=gripPoint(x,y,tilt,s>0?61:28,s>0?0:1);
      tips.push({x:tip.x,y:s*tip.y});
    }
  });
  if(mage&&d.phase!==undefined){
    const [stone,palm]=tips;
    for(let i=0;i<3;i++){
      const u=cycleProgress(d.phase,1.72+.31*i)*3;
      if(u>=1)continue;
      const lift=Math.sin(Math.PI*u),r=(7-i)*lift;
      if(r<.01)continue;
      const x=palm.x*(1-u)+stone.x*u+lift*(41+9*Math.sin(11*u+i));
      const y=palm.y*(1-u)+stone.y*u+lift*10*Math.cos(11*u+i);
      halo('#adfa45',x,y,2.8*r);fleck('#e5ff83',x,y,r);
    }
  }
  at(24+4*t,0,.13*t+.23*(answer-chant),()=>{
    goblinFace(d,green,brute);
    if(mage){
      p(leather,1,-31,-25,-38,-91,-21+21*swayAt(beat,1.08),-53,2,-39,32,5,30,-10,0);
      l(brass,6,-7,-27,-22,1,-7,27);
      gem('#bde26b',-17,0,11);
    }else if(brute){
      l('#87352e',6,-22,-15,-6,0,-22,15);l('#d1b964',4,-24,-2,-10,6);
    }else hook(moss,13,-5,-9,-35,-28,-48,-12);
  },brute?1.04:1);
}
study('goblin_skirmisher','Upright','goblin skirmisher','oversized ears and two short knives',11,d=>goblin(d,0));
study('goblin_shaman','Upright','goblin shaman','crooked leather cap and green sparks',13,d=>goblin(d,1));
study('goblin_brute','Upright','goblin brute','broad arms, painted brow and battered mallet',17,d=>goblin(d,2));
