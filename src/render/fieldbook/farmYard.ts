import {footfall,pulseAt,swayAt} from './livingMotion';
import {study} from './passTwentyOne';
import type {Brush} from './portraitInk';
import {flock,hen,cattle} from './strayHerd';

function sheep(d:Brush){flock(d,'sheep')}
function ox(d:Brush){cattle(d,false)}
function chicken(d:Brush){hen(d,false)}
function goose(d:Brush){
  const {t,pair,b,oval,hook,cord,fleck,dark,at}=d;
  const stretch=pulseAt(d.phase,2.14,4);
  if(d.stride!==undefined){
    const stride=d.stride;
    pair(s=>{
      const {reach,lift}=footfall(stride,s,0);
      const x=-37+41*reach,y=52-14*lift;
      cord('#af652c',7,-22,21,x,y);
      at(x,y,-.23+.46*lift,()=>b('#ed9041',-8,-4,21,-9,16,0,24,8,-5,7));
    });
  }
  for(let j=-1;j<=1;j++)hook('#e4dbca',16,-62,9*j,-96,12*j,-121,17*j+9*t+14*swayAt(d.stride,.84));
  oval('#a39583',-25,0,68,44);
  pair(s=>at(0,0,-.16*stretch+.08*s*swayAt(d.stride,.6),()=>{
    b('#cbc1ab',20,8,-6,51,-39,44,-93,16,-39,20);
    hook('#f8f1d5',8,0,31,-38,39,-80,21);
  }));
  const nod=d.stride===undefined?0:9*Math.sin(2*d.stride-.9);
  const x=79+22*stretch+nod,y=6*t+24*swayAt(d.phase,1.4)+10*swayAt(d.stride);
  cord('#eee6d0',22,4,0,31,13,51,-11+t*18,x+2,y);
  at(x,y,-.19*t+.54*swayAt(d.phase,.82),()=>{
    oval('#fff1d6',0,0,25,20);
    b('#ed9041',16,-9,56,-10,55,11,14,9);
    pair(()=>fleck(dark,10,13,4.8));
  });
}
study('wool_sheep','Wild','croft sheep','scalloped fleece and dark button eyes',13,sheep);
study('plow_ox','Wild','plow ox','a bowed timber yoke over a broad tawny hide',24,ox);
study('dooryard_hen','Wild','yard hen','short folded wings and a three lobed red comb',9,chicken);
study('greylag_goose','Wild','greylag','folded silver wings and a searching neck',14,goose);
