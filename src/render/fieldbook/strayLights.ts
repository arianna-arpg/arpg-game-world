import {study} from './passTwenty';
import type {Brush} from './portraitInk';
import {moth} from './marshBirds';

function mist(d:Brush,bell:boolean){
  const {t,at,halo,e,ring,b,hook,cord,l,gold,bone}=d;
  const hue=bell?'#53e0da':'#90efb5';
  halo(hue,0,0,107+12*t);
  at(0,0,bell?-.38*t:.14*t,()=>{
    for(let i=0;i<3;i++)at(0,0,i*2.094,()=>{
      ring(hue,4,0,0,74+i*4,72,0,.1,1.64);
      hook(hue,12,10,2,66,20,8,68);
    });
    if(bell){
      cord('#bd854c',5,-52,56,-42,74);
      at(-43,78,-.8-.2*t,()=>{
        b(gold,-11,-16,11,-16,13,4,24,17,-24,17,-14,5);
        l(bone,4,-13,10,14,10);e(gold,0,20,6);
      });
      ring('#bffbf4',4,0,0,59,59,0,-2.99,.33);
    }
  });
  for(let j=-1;j<=1;j++)hook(hue,10,3,j*17,-65,j*31+13*t,-108,j*15-10*t);
  halo('#ecffff',4,0,56);e('#f3fff9',6+6*t,0,27,23+4*t);
}
function wild(d:Brush){mist(d,false)}
function mazer(d:Brush){moth(d,true)}
function witch(d:Brush){mist(d,true)}
function gloom(d:Brush){
  const {t,b,pair,hook,p,halo,e,dark,bone}=d;
  pair(()=>{
    p('#353145',-15,17,-54,18,-118,61+17*t,-78,62,-89,77,-37,64);
    hook('#625973',10,-21,27,-51,31,-105,61+17*t);
  });
  b('#423952',-99,0,-18,-49,41,-51,78,-21,81,29,15,55);
  b(dark,14,-28,65,-43,88,0,56,38,13,26);
  pair(()=>{halo('#88d7ff',49,20,25);e('#bffaff',49,20,12,10);p(bone,66,4,88,9+4*t,65,14)});
}
study('will_o_wisp','Wild','marsh light','a green gas flame turning over an open ring',9,wild);
study('mazer_moth','Occult','maze moth','broken spiral eyespots on broad fans',12,mazer);
study('widdershin_wisp','Occult','witching light','a bell swinging against the turn of the mist',14,witch);
study('gloomling','Undead','diminutive shadow','torn fins and a tiny pair of nipping teeth',12,gloom);
