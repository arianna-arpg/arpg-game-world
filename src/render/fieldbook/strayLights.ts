import {study} from './passTwenty';
import type {Brush} from './portraitInk';
import {pulseAt,swayAt} from './livingMotion';
import {moth} from './marshBirds';

function mist(d:Brush,bell:boolean){
  const {t,at,halo,e,ring,b,hook,cord,l,gold,bone}=d;
  const hue=bell?'#53e0da':'#90efb5';
  halo(hue,0,0,107+12*t);
  at(0,0,bell?-.38*t:.14*t,()=>{
    const spin=(bell?-1:1)*(d.phase??0);
    for(let i=0;i<3;i++)at(0,0,i*2.094+spin,()=>{
      ring(hue,4,0,0,74+i*4,72,0,.1,1.64);
      hook(hue,12,10,2,66,20,8,68);
    });
    if(bell){
      // Hang the bell from the rim. Only the clapper lags the swing.
      const swing=d.phase===undefined?undefined:2*d.phase;
      if(swing!==undefined){
        // The outer arcs turn past the fixed suspension point.
        ring('#bffbf4',4,0,0,59,59,0,2.31,3.32);
        cord('#bd854c',4,-40,43,-52,56);
        d.fleck(gold,-52,56,6);
      }
      at(-52,56,.62*swayAt(swing,1),()=>{
        cord('#bd854c',5,0,0,10,18);
        at(9,22,-.8-.2*t,()=>{
          b(gold,-11,-16,11,-16,13,4,24,17,-24,17,-14,5);
          l(bone,4,-13,10,14,10);e(gold,10*swayAt(swing,2.2),20,6);
        });
      });
      ring('#bffbf4',4,0,0,59,59,0,-2.99,.33);
    }
  });
  for(let j=-1;j<=1;j++){
    const curl=swayAt(d.phase,1.6+.76*j);
    hook(hue,10,3,j*17,-65,j*31+13*t,-108-15*curl,j*15-10*t+25*curl);
  }
  const flash=bell?pulseAt(d.phase,1.3,8):pulseAt(d.phase,.6,5)+.7*pulseAt(d.phase,2,10);
  halo('#ecffff',4,0,56+34*flash);e('#f3fff9',6+6*t,0,27+9*flash,23+4*t+7*flash);
}
function wild(d:Brush){mist(d,false)}
function mazer(d:Brush){moth(d,true)}
function witch(d:Brush){mist(d,true)}
function gloom(d:Brush){
  const {t,b,pair,hook,p,halo,e,dark,bone}=d;
  pair(s=>{
    const tuck=12*swayAt(d.phase,.67*s);
    const tip=61+17*t+17*swayAt(d.phase,1.6+s*.54);
    p('#353145',-15,17,-54,18+tuck,-118+tuck,tip,-78,62+tuck,-89,77+tuck,-37,64);
    hook('#625973',10,-21,27,-51,31+tuck,-105+tuck,tip);
  });
  b('#423952',-99,0,-18,-49,41,-51,78,-21,81,29,15,55);
  b(dark,14,-28,65,-43,88,0,56,38,13,26);
  const nip=pulseAt(d.phase,2.1,11)+pulseAt(d.phase,3.36,14);
  const blink=pulseAt(d.phase,5,42);
  pair(()=>{
    halo('#88d7ff',49,20,25-13*blink);e('#bffaff',49,20,12-10*blink,10);
    p(bone,66,4,88+7*nip,9+4*t-7*nip,65,14);
  });
}
study('will_o_wisp','Wild','marsh light','a green gas flame turning over an open ring',9,wild);
study('mazer_moth','Occult','maze moth','broken spiral eyespots on broad fans',12,mazer);
study('widdershin_wisp','Occult','witching light','a bell swinging against the turn of the mist',14,witch);
study('gloomling','Undead','diminutive shadow','torn fins and a tiny pair of nipping teeth',12,gloom);
