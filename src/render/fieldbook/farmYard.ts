import {study} from './passTwentyOne';
import type {Brush} from './portraitInk';
import {flock,hen,cattle} from './strayHerd';

function sheep(d:Brush){flock(d,'sheep')}
function ox(d:Brush){cattle(d,false)}
function chicken(d:Brush){hen(d,false)}
function goose(d:Brush){
  const {t,pair,b,oval,hook,cord,fleck,dark,at}=d;
  for(let j=-1;j<=1;j++)hook('#e4dbca',16,-62,9*j,-96,12*j,-121,17*j+9*t);
  oval('#a39583',-25,0,68,44);
  pair(()=>{
    b('#cbc1ab',20,8,-6,51,-39,44,-93,16,-39,20);
    hook('#f8f1d5',8,0,31,-38,39,-80,21);
  });
  cord('#eee6d0',22,4,0,31,13,51,-11+t*18,81,6*t);
  at(79,6*t,-.19*t,()=>{
    oval('#fff1d6',0,0,25,20);
    b('#ed9041',16,-9,56,-10,55,11,14,9);
    pair(()=>fleck(dark,10,13,4.8));
  });
}
study('wool_sheep','Wild','croft sheep','scalloped fleece and dark button eyes',13,sheep);
study('plow_ox','Wild','plow ox','a bowed timber yoke over a broad tawny hide',24,ox);
study('dooryard_hen','Wild','yard hen','short folded wings and a three lobed red comb',9,chicken);
study('greylag_goose','Wild','greylag','folded silver wings and a searching neck',14,goose);
