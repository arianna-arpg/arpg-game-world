import {study} from './passSeven';
import type {Brush} from './portraitInk';
import {render} from './art';
const mint='#b6e4d2',sage='#62897c',rose='#d6769a',bud='#9bb850',bark='#76472d',fern='#51723c';
function bloom(d:Brush,n:number){
  const {c,t,gold,glow,at,pair,e,oval,p,b,l,cord,hook,fleck}=d;
  if(n===0){
    pair(s=>{
      for(const j of [-1,1]){
        cord(fern,12,j*28,17,j*41,56);
        hook('#869543',14,41*j,56,52*j,84,83*j+s*t*12,67);
      }
    });
    oval(fern,-18,0,64,48);
    for(let i=-2;i<=2;i++)hook(bud,25,5,14*i,-40,33*i,-93,21*i+t*14);
    pair(s=>{
      at(18,24,.08*t*s,()=>{
        b('#8ca540',-63,0,-19,-32,29,-7,61,-14,60,18,26,12,-18,28);
        oval('#becf68',60,0,12,19);e('#41452a',63,0,8,13);
        fleck(glow,65+4*t,0,6);
      });
    });
    for(let j=0;j<3;j++)fleck(gold,-53+j*21,0,10);
  }else if(n===1){
    render(c,'nettle_dervish','sixth',90,t,0);
    for(let j=0;j<3;j++)at(0,0,2.094*j+.45*t,()=>{
      p(fern,-6,33,-23,87,0,79,21,103,25,75,48,80,31,36);
      l(bud,4,5,17,9,52,19,89);
    });
  }else if(n===2){
    pair(s=>{
      for(let j=0;j<4;j++)hook(bark,22,-34,j*8,-77,j*23,-117+18*j,23*j+13*s*t);
      cord(bark,16,-29,25,11,62,45,64);
      hook(fern,14,-22,26,-65,82,-9,91);
    });
    p(bark,-86,-33,-6,-42,51,0,-11,46,-86,33);
    for(let j=-2;j<3;j++)hook('#c58955',8,19,j*9,-43,j*13,-84,18*j);
    at(34,65,.21*t,()=>{cord(bark,8,-85,0,47,0);oval(rose,57,0,14,12);fleck(glow,58,0,8)});
    for(let j=0;j<7;j++)at(-8,0,.898*j+.12*t,()=>{
      b(rose,0,0,22,-16,47,-22,62,0,46,16,14,13);
      hook('#fcc1aa',9,6,0,31,7,47,0);
    });
    oval(fern,17,0,22,24);pair(()=>fleck(glow,29,11,5));
  }else{
    pair(s=>{
      for(let j=-1;j<2;j++)hook('#b06580',9,0,16,53*j,56+s*t*18,86*j-13,74);
    });
    render(c,'orchid_veil','sixth',90,t,0);
    pair(()=>{hook('#ffdda7',4,45,0,80,9,79,32+8*t);fleck(glow,79,32+8*t,6)});
  }
}
function gleam(d:Brush,n:number){
  const {t,dark,gold,at,pair,oval,ring,cord,hook,fleck,gem,halo}=d;
  if(n===0){
    pair(s=>{
      for(let j=0;j<4;j++)hook(j%2?mint:'#88cbd2',17,-3,12,-41,21+j*18,-117+j*24,28+j*26+s*t*21);
      cord(sage,9,-23,8,23,44,48,34);
    });
    at(36,44,t*.13,()=>{
      cord(sage,6,-91,0,80,0);
      gem('#99e9ff',82,0,39);
      hook('#f4ffff',7,33,0,91,-19,120,0);
    });
    oval(sage,0,0,47,28);
  }else{
    pair(s=>{
      for(let j=-1;j<=1;j++){
        const x=j*43+11*t*s;
        cord(sage,6,j*19,15,x,51);
        hook(mint,6,x,51,x+j*15,77,x+j*35-16,92);
      }
    });
    oval(sage,-16,0,62,39);
    oval(mint,-47,0,36,26);ring('#e1ffec',5,-45,0,26,18);
    if(n===1){
      cord('#8c7646',10,-13,-82,-13,82);
      pair(s=>at(-13,81,.32*s*t,()=>{
        cord(gold,6,0,0,-16,21);
        halo(mint,-20,29,32);oval('#91dad0',-18,29,15,21);
        fleck('#f0ffff',-14,34,6);
      }));
    }else for(let i=-2;i<3;i++)at(-12,0,i*.46,()=>{
      gem(i%2?'#79c7b5':'#b8edda',-37,0,68-10*Math.abs(i),0);
    });
  }
  oval(mint,36,0,24,23);
  pair(s=>{
    fleck(dark,49,13,6);
    hook(mint,5,42,9,83,22,82,49+s*t*12);
    if(n===2)hook(sage,10,51,10,93,27,92,2+t*9);
  });
}
function ants(d:Brush,n:number){
  const {c,t,gold,glow,pair,oval,p,l,hook,fleck}=d;
  render(c,['formic_major','formic_gluewright','formic_porter'][n],'sixth',100,t,0);
  if(n===0)pair(()=>{
    hook('#d18154',13,60,20,39,52,23,66);
    p('#552c29',89,26,116,21,113,34);
    l('#edb36a',4,39,10,45,29,64,35);
  });
  if(n===1){
    pair(()=>{oval('#d28b36',-60,32,17,15);fleck(glow,-58,30,8)});
    hook('#e0aa54',9,-64,0,-82,-21,-106,-15+7*t);
    fleck(gold,-107,-15+7*t,8);
  }
  if(n===2)pair(s=>{
    hook('#874729',10,-8,16,-49,67,-86,33);
    oval('#ffebbf',-55,19+s*t*3,22,13,.41);
  });
}
study('seedcase_bombardier','Mass','seed pod','paired vents and walking roots',21,d=>bloom(d,0));
study('nettle_dervish','Tree','nettle whirlwind','rotating serrated leaves',16,d=>bloom(d,1));
study('bramble_matron','Tree','bramble matron','root skirt and flowering cane',24,d=>bloom(d,2));
study('orchid_veil','Arthropod','orchid ambusher','petal camouflage and pollen lure',15,d=>bloom(d,3));
study('prism_lancer','Winged','prism lancer','refracting wings and light lance',17,d=>gleam(d,0));
study('dew_porter','Arthropod','morning bearer','pendant dew yoke',18,d=>gleam(d,1));
study('shard_gardener','Arthropod','glass cultivator','dorsal seed crystals',19,d=>gleam(d,2));
study('formic_major','Arthropod','soldier major','jaw spurs and raised collar',24,d=>ants(d,0));
study('formic_gluewright','Arthropod','resin engineer','amber spinnerets',20,d=>ants(d,1));
study('formic_porter','Arthropod','brood porter','clutch cradled in forelegs',21,d=>ants(d,2));
