import {study as plate} from './pageForty';
import {footfall,pulseAt,swayAt} from './livingMotion';
import type {Brush} from './portraitInk';

const green='#588545',mint='#95b55a',rose='#da7594',lilac='#a369ad',silk='#eac6da';
function petal(d:Brush,x:number,y:number,angle:number,k:number,color:string){
  const {at,tint,shade,b,wash,l}=d;
  at(x,y,angle,()=>{
    b(color,-3,0,26,-20,58,-16,66,0,54,19,26,18);
    wash(tint(color,.41),3,0,48,-23,60,-5,36,-10);
    l(shade(color,.28),3,4,0,28,2,47,-2);
  },k);
}
function pollen(d:Brush,x:number,y:number,r:number){
  const {t,gold,glow,fleck,halo}=d;
  halo('#ffd759',x,y,r*1.65);
  for(let j=0;j<9;j++){
    const a=j*2.4+.35*t+.54*swayAt(d.phase,j*.75),k=r*(.25+j/11+.18*swayAt(d.phase,1+j*.8));
    fleck(j%2?glow:gold,x+k*Math.cos(a),y+k*Math.sin(a),3+j%3);
  }
}
function bud(d:Brush,x:number,y:number,k:number,hue:string){
  const {t,dark,glow,at,pair,tint,e,oval,hook}=d;
  at(x,y,.08*t,()=>{
    oval(hue,0,0,27,25);
    pair(()=>{hook(green,13,0,18,-21,35,-29,18);e(dark,12,11,6,5);e(glow,14,10,3)});
    hook(tint(hue),10,3,0,-24,4,-32,0);
  },k);
}
function garden(d:Brush,n:number){
  const {t,gold,glow,at,pair,e,oval,ring,b,l,cord,hook,fleck,halo}=d;
  const warden=n===1,thorn=n===6;
  if(n===0){
    cord(green,10,32,4,-33,22,-92,-28+t*13);
    for(let i=0;i<7;i++)petal(d,-19,0,i*.898+.37*t+.22*swayAt(d.phase,i*.898),.98+.17*swayAt(d.phase,i*.898+1),i%2?rose:'#ee9ca7');
    oval('#9f5b63',-19,0,20);
    pair(s=>{
      cord(green,9,14,11,35,50,12,73+s*t*8);
      hook('#ffacc0',16,12,71+s*t*8,43,97,74,43+s*t*14-26*pulseAt(d.phase,s*1.28));
      petal(d,18,0,-.19+.86*s*t*.15,.85,silk);
    });
    bud(d,40,0,.96,mint);
    for(let j=-2;j<=2;j++)petal(d,31,0,3.14+.61*j,.52,j%2?rose:silk);
  }else if(warden){
    pair(s=>{
      for(let i=-1;i<2;i++){
        const step=d.stride===undefined?undefined:footfall(d.stride,s,i+1);
        const move=step?21*step.reach:d.phase===undefined?s*t*9:0;
        hook('#72593b',13,i*29,24,i*53+(step?move*.6:0),73,i*67+move,77-i*i*6+(step?17-18*step.lift:0));
      }
    });
    oval('#3e5b38',0,0,74,57);bud(d,38,0,1.2,'#afc163');
    pair(()=>{
      for(let i=0;i<3;i++)at(-56+i*26,0,-.06*t,()=>{
        const y=39+i*10+6*t+17*swayAt(d.phase,i*1.2);
        b(i===2?green:'#799940',-34,0,-32,y,12,y+18,52,y-12,34,10);
        l('#bdd371',4,-20,9,-1,y,39,y-10);
      });
    });
    hook('#acbf52',30,-53,0,-12,14,52,0);
  }else if(n===2){
    pair(()=>{
      cord('#d9bc6d',6,-29,10,18,41,47,23);
      for(let j=0;j<3;j++){
        const x=-87+j*23+17*swayAt(d.phase,j+.5),y=19+j*29+t*11+13*swayAt(d.phase,j-.8);
        l('#f9d776',5,-3,6,-27,12+j*15,x,y);
        fleck(glow,x,y,8+5*pulseAt(d.phase,1.55*j));
      }
      petal(d,0,17,2.61+.18*t,.95,'#ffe695');
    });
    pollen(d,-23,0,51);halo('#fff186',23,0,58);
    b('#fff2c4',-34,0,16,-23,64,0,16,23);pair(()=>fleck('#866028',28,10,5));
  }else if(n===3){
    // The open ends of the trumpets face away from the stalk.
    cord(green,9,-78,16,-24,-22,52,-4);
    pair(()=>{hook(green,21,-20,9,-69,56,-99,29+t*12);hook(mint,14,12,3,-25,37,-45,47)});
    for(let i=0;i<5;i++){
      const x=42-i*25,y=i%2?-1:1;
      const chime=pulseAt(d.phase,1.14*i,6);
      at(x,-5,y*(.64+i*.18+t*.1+.29*swayAt(d.phase,1.14*i)),()=>{
        b(lilac,0,0,12,-12,36,-13,54,-22,50,22,30,13,12,11);
        oval('#e897c5',49,0,10,21);e('#682e75',51,0,6,16);
        for(let j=-1;j<2;j++)l(gold,3,49,j*8,61+j%2*3,j*10);
      },1-i*.05,(1-i*.05)*(1+.39*chime));
    }
    bud(d,43,-5,.74,'#cb80b5');
  }else if(n===4){
    pair(()=>{
      hook(green,15,-5,22,-93,77,-101,19+t*11);
      cord(green,9,0,17,2,58,24,69);
      at(20,51,t*.16,()=>{
        for(let j=-2;j<=2;j++)petal(d,0,1,1.72+j*.43,.83,j%2?rose:'#e6a0ae');
        ring('#ffdbb7',3,0,0,42,44,0,.94,2.55);
      });
      hook(mint,15,7,9,-44,14,-69,47);
    });
    oval(green,-11,0,52,33);bud(d,33,0,1.05,'#905975');pollen(d,-28,0,24);
  }else if(n===5){
    pair(s=>{for(const j of [-1,1])hook(green,17,23*j,11,45*j,75,61*j+10*t*s,82)});
    oval('#728644',-19,0,59,54);
    pair(()=>{
      for(let j=0;j<3;j++)hook(mint,16,-8,25,-44,66-j*13,-98,57-j*19);
      cord('#869d49',25,3,10,63,29);
      oval('#c3cc74',60,28,15,20);e('#40562c',62,27,9,13);
      fleck(glow,70+7*t,28,6);
    });
    for(let j=0;j<3;j++)fleck('#bec65f',-49+j*21,0,12);
  }else if(thorn){
    for(let i=0;i<6;i++)at(0,0,i*1.047+(d.phase??.45*t),()=>{
      hook(i%2?green:mint,25,6,8,68,-25,87,37);
      for(let j=0;j<3;j++)hook('#c3d97a',8,35+j*13,2+j,57+j*13,-6,53+j*14,-19);
    });
    bud(d,6,0,1.06,'#9fb64d');
  }else if(n===7){
    pair(()=>{
      for(let j=0;j<3;j++)hook('#795335',21,16,10,-60,7+j*31,-102+j*14,16+j*28+t*12);
      cord('#91623b',15,-39,24,0,79,62,59);
      hook('#aa714e',11,59,60,76,49,80,31+t*7);
      fleck(rose,64,57,10);
      for(let i=0;i<4;i++)hook(mint,13,-18+i*19,47+i%2*11,-32+i*19,65,-22+i*19,82+i%2*7);
      petal(d,10,9,1.53,.73,rose);
    });
    oval('#825537',-13,0,48,29);
    for(let j=0;j<5;j++)petal(d,-21,0,j*1.257,.55,j%2?lilac:rose);
    bud(d,35,0,1.19,mint);fleck(glow,-21,0,9);
  }else{
    pair(()=>{
      cord('#a05c7f',7,-14,9,-63,34,-49,97+8*t);
      cord('#e7aeaa',6,1,0,28,61,71,48);
      hook(silk,20,56,50,93,37,79,19);
      for(let j=0;j<3;j++)petal(d,-11,2,1.28+j*.69+.1*t+.33*swayAt(d.phase,j*.94),1.2-j*.14,j%2?rose:'#edb2c1');
    });
    oval('#a94d76',3,0,27,23);petal(d,15,0,0,.77,'#f8c3bf');
    l('#8f3458',4,23,1,32,0,46,5);fleck(glow,47,0,6);
  }
}
function insects(d:Brush,bee:boolean){
  const {t,dark,glow,at,pair,shade,e,oval,ring,b,wash,l,cord,hook}=d;
  const body=bee?'#d69539':'#a0b47a';
  pair(s=>{
    for(let i=0;i<3;i++){
      const step=!bee&&d.stride!==undefined?footfall(d.stride,s,i):undefined;
      const reach=step?14*step.reach:bee||d.phase===undefined?s*t*9:0;
      cord(bee?'#5c4235':'#70834f',6,14-i*19,17,36-i*42,42,55-i*62+reach,62-i%2*4-11*(step?.lift??0));
    }
    cord(shade(body),4,41,11,64,45+t*9,82,47+t*11+11*swayAt(d.phase,s));
  });
  if(bee){
    hook(dark,16,-51,0,-92,6,-110,0);
    oval('#f6bd41',-26,0,60,35);
    for(let j=0;j<3;j++)ring('#503633',11,-68+j*21,0,11,22+j*6,.11,-1.49,1.49);
    const buzz=d.phase===undefined?0:Math.sin(2*d.phase+.4);
    pair(()=>at(14,16,t*.31+.55*buzz,()=>{
      b('#bedae1',0,0,-24,6,-67,44,-60,69,-33,67,-7,31);
      l('#effcfe',4,-8,12,-27,31,-48,56);
    },1,1-.24*buzz));
    oval('#af6324',17,0,25,28);
  }else{
    pair(()=>hook('#62754b',11,-46,24,-77,42,-84,36));
    oval(body,-17,0,56,46);
    for(let j=0;j<10;j++)at(-27,0,.628*j,()=>{
      const puff=pulseAt(d.phase??d.stride,.628*j,4);
      oval(j%2?'#e9edcb':'#f8f2dd',32+8*puff,0,22+4*puff,18+2*puff);
    });
    oval('#edeedc',-23,0,42,27);wash('#fffbea',-54,0,-24,-31,9,-1,-22,-6);
  }
  oval(bee?'#584035':body,46,0,26,23);pair(()=>{oval(dark,59,14,8,7);e(glow,60,11,3)});
}
// Skin, markings and the pale rim all use the same stations along the
// muscular foot. A band narrows at the tail and rides its own contraction.
function slugMantle(d:Brush,head:number,tail:number,hide:string){
  const {c,b,l,e}=d;
  const front:number[]=[],back:number[]=[];
  const station=(u:number)=>{
    const phase=4.8*u;
    const pressure=pulseAt(d.stride,phase,2);
    const x=tail+(head-tail)*u+6*swayAt(d.stride,phase)*Math.sin(Math.PI*u);
    const y=3*swayAt(d.stride,phase+.7);
    const r=(.1+.9*Math.sin(u*2.1)**.68)*(32+7*pressure+2*swayAt(d.phase,u));
    return {x,y,r};
  };
  for(let j=0;j<=16;j++){
    const {x,y,r}=station(j/16);
    front.push(x,y-r);back.unshift(x,y+r);
  }
  b(hide,...front,...back);
  c.save();c.clip();
  for(let j=0;j<5;j++){
    const {x,y,r}=station(.84-.125*j);
    l('#6f492f',7,x+6,y-r,x-9,y-r*.53,x-9,y+r*.53,x+6,y+r);
  }
  l('#e6c989',4,...front);l('#e6c989',4,...back);
  const shine:number[]=[];
  for(let j=3;j<=13;j++){
    const {x,y,r}=station(j/16);shine.push(x,y-.35*r);
    if(j===6||j===8||j===10)e('#e4ba59',x,y+.4*r,3);
  }
  l('#ead17a',5,...shine);
  c.restore();
}
function foot(d:Brush,snail:boolean){
  const {t,bone,at,pair,e,oval,ring,b,l,cord,hook}=d;
  const slide=swayAt(d.stride,.9),flex=d.phase===undefined?t:.28*t;
  const x=62+flex*10,hide=snail?'#b69a66':'#c1aa57';
  const mantle=!snail&&(d.phase!==undefined||d.stride!==undefined);
  const tail=-115+flex*9-10*slide;
  if(mantle)slugMantle(d,x,tail,hide);
  else b(hide,tail,0,-56,-39,14,-36,x,-19,x,26,-55,37);
  pair(s=>{
    const feel=9*swayAt(d.phase,s*1.1);
    const X=x+39+feel,Y=39+8*s*t+feel;
    if(!mantle)l('#e6c989',5,-91,6,-26,37-3*flex+9*slide,x,17);
    cord(hide,8,x-13,8,x+14,33,X,Y);
    oval('#564133',X,Y,8);e(bone,X+3,Y-2,3);
    hook(hide,6,x,6,x+26,13,x+32,24+feel);
  });
  oval(hide,x-4,0,28,25);
  if(snail)at(-19+flex*3,0,.14*flex,()=>{
    oval('#d1aa6e',0,0,60,58);oval('#e6c38d',0,0,51,51);
    const swirl=[];
    for(let j=0;j<=54;j++){const a=.26*j,r=4+j*.94;swirl.push(Math.cos(a)*r,Math.sin(a)*r)}
    l('#84573e',6,...swirl);l('#fff0b5',4,-43,-20,-29,-39,-9,-43);
  });
  else if(!mantle){
    for(let i=0;i<5;i++)ring('#6f492f',7,32-i*21+6*Math.sin(i+flex),0,13,32-i*2,0,1.7,4.58);
    l('#ead17a',5,-79,-7,-25,-13-5*slide,36,-7);
    for(let i=0;i<3;i++)e('#e4ba59',-43+19*i,12,3);
  }
}

plate('petal_dancer','Tree','silk petal skirt','whirling blades',15,d=>garden(d,0));
plate('sepal_warden','Tree','living bud','nested leaf shields',22,d=>garden(d,1));
plate('pollen_sylph','Spirit','windborne pollen','gold tipped filaments',12,d=>garden(d,2));
plate('foxglove_chorister','Tree','foxglove stalk','purple bell mouths',18,d=>garden(d,3));
plate('wool_aphid','Arthropod','woolly aphid','wax flock and cornicles',8,d=>insects(d,false));
plate('garden_snail','Beast','garden snail','sliding foot and spiral',19,d=>foot(d,true));
plate('banded_slug','Beast','striped slug','traveling muscle wave',18,d=>foot(d,false));
plate('skep_bee','Winged','honey bee','amber bands and sting',11,d=>insects(d,true));
plate('bloom_scentweaver','Tree','flower spirit','twin fans and scent motes',17,d=>garden(d,4));
plate('seedcase_bombardier','Tree','seed pod','paired seed tubes',20,d=>garden(d,5));
plate('nettle_dervish','Tree','spinning nettle','hooked serrations',15,d=>garden(d,6));
plate('bramble_matron','Tree','bramble healer','rose on woody roots',22,d=>garden(d,7));
plate('orchid_veil','Tree','orchid mimic','hood and lure',14,d=>garden(d,8));
