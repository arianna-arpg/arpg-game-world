import {wingBeat} from './wingMotion';
import {study} from './passNine';
import {footfall,hoofStep,pulseAt,swayAt} from './livingMotion';
import type {Brush} from './portraitInk';
import {fauna} from './passNine';


const brick='#a04232',coal='#512831',fire='#f86c2b',sea='#446e82',frost='#99e8f9',deep='#233650',jade='#407a6e',silt='#7ba074',dusk='#504165',pearl='#e1d4b7',silk='#c7b896';
// Mounted works keep a single source of geometry. The wings sit under
// the dragon, while the Chimera's head and the storm rod sit above.
export function attach(d:Brush,id:string){
  for(const part of d.sockets){
    const k=part.scale;
    d.at(100*part.dx,100*part.dy,part.rot??0,()=>fauna.get(part.monster)!.paint(d),k,part.dy<0?-k:k);
  }
}
function spiders(d:Brush,queen:boolean){
  const {t,dark,at,pair,oval,l,cord,hook,fleck}=d;
  pair(s=>{
    for(let i=0;i<4;i++){
      const step=d.stride!==undefined?footfall(d.stride,s,i,.48):undefined;
      const test=queen||i<2?0:pulseAt(d.phase,2+s*.76+(3-i)*.47,10);
      const x=-43+27*i,y=queen?85:66,lift=step?step.lift*18:23*test;
      const reach=step?(queen?27:17)*step.reach:
        !queen&&d.phase!==undefined?23*test:t*(queen&&d.phase!==undefined?4:14)*s*(i%2?1:-1);
      const knee=x*1.72+(step||test?reach*.42:0),h=y-13-lift*.41;
      cord(silk,queen?8:6,x*.68,13,knee,h);
      hook(pearl,8,knee,h,x*1.77,y+8-lift,x*1.39+reach,y+25-lift);
      fleck('#9d8b6c',knee,h,6);
    }
    const open=queen?0:13*pulseAt(d.phase??d.stride,2.54,4);
    hook(silk,12,58,15,88,24,77,2+open);
  });
  const trail=queen?0:swayAt(d.phase??d.stride,1.25);
  oval(pearl,-24-5*trail,7*trail,54,queen?52:44);
  if(queen){
    for(let i=0;i<5;i++)at(-31,0,i*1.257,()=>{
      const swell=pulseAt(d.phase??d.stride,i*1.257,5);
      oval('#fffae7',27+4*swell,0,20+4*swell,16+3*swell);fleck(silk,23+4*swell,4,5);
    });
    oval('#e4c881',-30,0,16);
    l('#e9e4cd',3,-65,-11,-101,-16+11*swayAt(d.phase??d.stride,.7),-130,16*t+21*swayAt(d.phase??d.stride,1.4));
  }else at(-5*trail,7*trail,0,()=>pair(()=>l('#ab9568',4,-46,21,-12,35,4,22)));
  oval('#aa946f',32,0,34,30);
  pair(()=>{for(let i=0;i<(queen?3:2);i++)fleck(dark,53-7*i,7+7*i,8-i)});
}
function naiad(d:Brush){
  const {t,at,pair,oval,ring,b,l,hook,fleck,gem,halo}=d;
  for(let i=-3;i<=3;i++){
    const sweep=d.phase===undefined?undefined:2*d.phase-.55*i;
    hook(i%2?'#92e4e6':'#549baa',11,9,i*7,-83,21*i+17*swayAt(sweep,.6),
      -151+8*i*i+12*swayAt(sweep,2.3),19*i+t*30+25*swayAt(sweep,1.9));
  }
  at(15,0,.16*t,()=>{
    oval('#509fad',-1,0,58,49);ring('#90e9e6',5,-3,0,55,37);
    pair(s=>{
      const scoop=pulseAt(d.phase,s>0?.64:Math.PI+.64,3);
      hook('#98d7d5',14,11,26,-16,66+24*scoop,-84,43+s*21*swayAt(d.phase));
      const x=66-28*scoop,y=33+32*scoop;
      hook('#d5fff3',11,20,20,29,50+13*scoop,x,y);fleck(frost,x-3,y+1,5+4*scoop);
    });
    b('#8cd7d6',-18,0,26,-35,55,0,26,35);pair(()=>l(deep,5,22,14,32,8));gem('#ecffcc',2,0,9);halo(frost,20,0,34);
  });
}
function wings(d:Brush){
  const {t,bone,at,pair,b,l,cord,hook}=d;
  const wing=wingBeat(d.phase,3,.61);
  pair(()=>at(0,0,-.12+.22*t+.22*wing.sweep,()=>{
    // Long outer finger and shorter struts support the scalloped trailing edge.
    const reach=276+t*22+12*wing.tip;
    b('#92372b',-11,0,42,44,74,146,24,reach-8,-57,reach+23,-143,reach+15,-89,reach-38,-146,139,-70,131,-122,76,-16,54);
    for(const [x,y] of [[-124,78],[-146,139],[-141,reach+13]]){
      b('#cc5c36',49,115,10,y-47,x+9,y-4,x+57,y-1,-8,115);
      hook('#602739',11,53,118,-42,y-46,x,y);
    }
    cord(coal,17,-9,0,27,36,62,113);
    hook(brick,17,61,113,51,reach,-142,reach+17);
    l('#ed965c',5,1,6,48,69,61,116);hook(bone,13,58,109,95,98,98,69);
  },1+.09*wing.tip,1-.46*wing.fold));
}
function dragon(d:Brush){
  const {t,bone,glow,at,pair,e,oval,p,b,l,cord,hook,halo}=d;
  attach(d,'roost_dragon');
  const phase=d.stride??d.phase, heat=pulseAt(phase,3.81,4);
  hook(brick,40,-32,0,-122,29+34*swayAt(phase,.9),-189,-35+55*t+42*swayAt(phase,2.1));
  pair(s=>{
    for(let j of [-1,1]){
      const step=d.stride===undefined?undefined:hoofStep(d.stride,s,j>0);
      const x=j*55+(step?32*step.reach:s*t*j*16),y=(j>0?58:45)-(step?18*step.lift:0);
      cord(brick,23,j*28,14,x-19,y+12,x+2,y);
      oval('#833332',x+3,y,15,14);
      for(let i=-1;i<2;i++)hook(bone,6,x+7,y+7*i,x+19,y+7*i,x+23,y+11*i);
    }
  });
  b(brick,-102,0,-24,-53,29,-41,77,-20,78,20,29,41,-24,53);
  for(let i=0;i<7;i++){
    const x=-92+21*i,r=6+8*Math.sin(i*.46);
    p('#702a28',x+12,0,x-9,-r,x-26,0,x-9,r);l(fire,3+6*pulseAt(phase,i*.44,6),x,0,x-11,-r+3);
  }
  pair(()=>{l('#d0683a',6,-28,29,6,37,39,19);hook('#7a3032',13,51,21,46,53,13,65)});
  at(79+5*t+13*heat,0,.17*t,()=>{
    pair(()=>{hook('#e2be83',14,2,17,-13,45,-68,49);hook(brick,16,13,21,0,37,-16,47)});
    b('#b64a2a',-38,0,-13,-31,26,-26,39,-15,77,-17,77,17,39,15,26,26,-13,31);
    pair(()=>{l(coal,10,6,21,30,9);l(glow,4,17,17,26,13);hook(bone,6,46,14,54,23,61,15);e(coal,65,8,5,3)});
    p('#77293a',-31,0,8,-8,23,0,8,8);halo(fire,76,0,16+7*t+43*heat);
  });
}

// Emberwyrm, Fathomking, Urnfather and Knucker have different cross sections.
// The first ridge follows section four even when a thumbnail crops the trail.
export function segment(d:Brush,i:number,tip:boolean,n:number){
  const {t,glow,pair,e,oval,p,l,hook,fleck,gem}=d;
  const col=[brick,sea,'#873227',jade][n];
  const delay=i*(n===0 ? .71 : n===1 ? .48 : n===2 ? .55 : .62);
  const flare=pulseAt(d.phase,delay),drift=swayAt(d.phase,delay);
  if(tip){
    if(n===0)hook(col,49,0,0,-113,5,-150,t*52+58*drift);
    else d.at(0,0,.24*drift,()=>pair(()=>{
      p(n===1?sea:n===2?brick:silt,16,4,-73,67,-139,88,-89,12,-99,-2);
      l(n===1?frost:n===2?fire:jade,8,-18,12,-86,32,-123,72);
    }),1,1+.23*flare);
  }
  if(n===1||n===3)pair(()=>{
    if(i%4===0)d.at(0,0,.075*drift,()=>{
      p(n===1?deep:silt,52,21,1,94,-72,113,-33,47,-62,32);
      l(n===1?frost:jade,6,31,32,-22,82,-60,98);
    });else hook(col,18,4,34,-24,78,-63,69);
  });
  oval(col,0,0,78,n===2?67:n===3?41:53);
  if(n===0||n===2){
    const high=n===2&&i%4===0;
    pair(()=>{
      l(fire,6+4*flare,-53,0,-35,22,-37,37,3,high?59:43);
      if(high)hook('#e49a57',17,17,31,-32,100,-77,89);
    });
    gem(coal,8,0,high?53:34);gem(high?glow:fire,1,0,(high?31:15)+10*flare);
    if(flare>.01)d.halo(fire,1,0,58*flare);
  }else if(n===1){
    for(let j=-1;j<=1;j++)l('#83aab7',6,j*22-13,-40,j*22-32,0,j*22-13,40);
    pair(()=>fleck(frost,6,38,5+3*flare));
  }else{
    pair(()=>{for(let j=0;j<3;j++)e(silt,-35+j*24,14+j%2*11,8+3*flare,5)});
    l('#acd2a4',5,41,0,-4,0,-43,0);
  }
}
export function wyrm(d:Brush,n:number){
  const {t,dark,bone,gold,glow,at,pair,e,oval,ring,p,b,l,hook,fleck,gaze,halo}=d;
  const col=[brick,sea,'#973831',jade][n],hot=n===2;
  const phase=d.stride??d.phase;
  const draw=pulseAt(phase,0,3),release=pulseAt(phase,1.45,5);
  const flow=swayAt(phase,.92);
  if(n===0||n===3){
    at(0,0,phase===undefined?0:t*.11,()=>pair(()=>{
      if(!n){hook(bone,17,4,31,-19,71,-99,61);hook(coal,21,-12,27,-48,66,-112,50)}
      else{b(silt,17,19,-4,70,-57,88,-86,53,-37,20);for(let i=0;i<4;i++)l(jade,4,-3,28,-26-i*15,75-i*5)}
    }),1,1+(n ? .16*flow : .08*draw));
    at(1,0,t*.11,()=>{
      b(col,-85,0,-45,-59,23,-46,87,-22,93,0,87,22,23,46,-45,59);
      pair(()=>{
        e(dark,19,29,18,10,-.45);fleck(n?gold:fire,23,27,8);
        if(n===3){
          // The whisker tips trail the turn of the frill.
          hook(silt,6,13,21,76-22*flow,144+24*swayAt(phase),124+24*swayAt(phase),26+t*24-41*flow);
        }
        else{l(fire,6+4*draw,-57,20,-31,34,-16,17,8,14);hook(bone,9,57,28,82,45,84,26)}
      });
      oval(n===3?'#471e36':coal,70,0,19+7*t+6*release,26+7*release);
      for(let i=-2;i<=2;i++)hook(bone,6,56-7*t,i*9,65,i*9,72,i*8);
      if(!n&&release>0)halo(fire,76,0,38*release);
    });
  }else{
    pair(()=>{
      for(let i=0;i<4;i++){
        const lift=swayAt(phase,i*.32);
        if(hot)hook(i%2?coal:'#c9652b',18,3-i*12,39,-56,103+10*lift,-95-i*12,95-i*12+17*lift);
        else hook('#628c9f',12,-21+i*15,37,-77,112+15*lift,-128+i*18,88+18*t+16*lift);
      }
      if(!hot)hook(frost,5,50,42,13,98,-114,103+22*t);
    });
    oval(col,-3,0,85,69);
    if(!hot)for(let j=0;j<5;j++){
      const gulp=pulseAt(phase,(5-j)*.24,5);
      ring('#87baca',6,-31+14*j-7*gulp,0,31,58-13*gulp,0,1.5,4.8);
    }
    else pair(()=>{hook('#deb27b',17,18,39,-37,109,-115,97);l(fire,7,-65,0,-44,39,-21,28,-4,56)});
    pair(()=>{gaze(6,51,10,hot?fire:frost,true,d.phase);if(!hot)fleck(frost,-19,48,6)});
    at(50,0,hot ? .17*flow : 0,()=>{
      oval(hot?coal:deep,0,0,46,53);ring(hot?fire:'#96bec2',6,2,0,40,46);
      for(let j=0;j<(hot?8:15);j++)at(0,0,j*6.283/(hot?8:15),()=>{
        if(hot)p('#e19a61',35,-12,19+t*6+9*draw,-4,32,9);
        else hook(bone,8,37,0,27,8,19+t*5+8*draw,4);
      });
      if(hot){fleck(glow,0,0,11+4*t+7*draw);halo(fire,0,0,35+t*8+39*release)}
      else{ring('#5d91aa',4,0,0,12+t*5+9*draw);e(dark,0,0,8+7*draw)}
    },1+(hot ? .06 : .16)*draw);
  }
}
export function unquiet(d:Brush,jar:boolean,arms?:(d:Brush)=>void){
  const {t,dark,bone,at,pair,oval,ring,p,b,l,cord,hook,fleck,gem,halo}=d;
  if(jar){
    const tilt=.65+.22*t;
    // Split the orbit into near and far passes. The small soul light
    // disappears behind the same stone that catches its reflection.
    const orbit=(near:boolean)=>{
      if(d.phase===undefined)return;
      const theta=d.phase;
      at(0,0,tilt,()=>{
        for(let j=4;j>=0;j--){
          const a=theta-j*.094,x=81*Math.cos(a),y=51*Math.sin(a);
          if((Math.sin(a)>=0)!==near)continue;
          if(!j)halo('#e3aeff',x,y,26);
          fleck(j?'#d7a6fd':'#fff2ff',x,y,8+2*Math.sin(a)-1.4*j);
        }
      });
    };
    ring('#b99acc',5,0,0,81,51,tilt,2.8,6);
    orbit(false);
    p('#585068',-72,-37,-39,-57,6,-45,23,1,4,45,-36,59,-72,37);
    oval('#312b45',-24,0,37,44);ring('#9082a3',5,-23,0,27);
    const lift=7*swayAt(d.phase,1.54);
    gem('#8559aa',26+lift,0,54,.09*t);gem('#e7ccf9',28+lift,0,27);
    halo('#ad82fd',23+lift,0,39+9*t+26*pulseAt(d.phase,.51,7));
    ring('#ddcdea',4,0,0,81,51,tilt,-.28,2.8);
    orbit(true);return;
  }
  pair(s=>{
    p(dusk,24,0,-36,62,-118,46+s*20*t,-86,13,-117,6,-52,-4);
    l('#9284ae',4,-104,38+s*20*t,-55,30,-12,49);
    if(arms)return;
    cord(bone,9,-12,22,-11,67,46+s*14*t,60);
    for(let i=0;i<3;i++)hook(bone,5,41+s*14*t,54+i*7,69+s*14*t,46+i*8,73+s*14*t,53+i*7);
  });
  if(arms)arms(d);
  else at(45+14*t,61,.1*t,()=>{
    cord('#847292',8,-127,0,45,0);
    pair(()=>hook(pearl,6,32,0,44,43,79,22));gem('#debbff',56,0,20);halo('#a581ff',55,0,32);
  });
  pair(()=>{for(let j=0;j<4;j++)hook(pearl,8,-44+j*14,0,-58+j*16,29,-35+j*14,32);hook('#b2a6b7',10,21,22,-25,85,-58,53)});
  at(33,0,t*.11,()=>{
    b(bone,-46,0,-24,-38,14,-33,30,-14,42,-12,42,12,30,14,14,33,-24,38);
    pair(()=>{oval(dark,11,15,11,9,-.58);fleck('#ad88fc',14,14,5);l('#897c70',3,30,7,40,7)});
    p(dark,17,0,26,-4,26,4);gem('#8266a4',-18,0,13);
  });
}
study('emberwyrm','Coiled','ember serpent','glowing faults and swept horns',31,d=>wyrm(d,0),(d,i,tip)=>segment(d,i,tip,0));
study('spinney_matron','Arthropod','silk matriarch','cluster of silk sacs',36,d=>spiders(d,true));
study('spinney_broodling','Arthropod','hatchling spider','eight bowed legs',9,d=>spiders(d,false));
study('river_naiad','Spirit','spring spirit','undertow streamers',23,naiad);
study('roost_dragon','Winged','roost dragon','leather wings and flame ridges',26,dragon);
study('drake_wingspan','Part','jointed wings','scalloped membranes',17,wings);
study('trench_leviathan','Coiled','deep leviathan','ribbed throat and tidal sails',65,d=>wyrm(d,1),(d,i,tip)=>segment(d,i,tip,1));
study('barrow_lich','Upright','unquiet king','bone crook and violet soul stone',26,d=>unquiet(d,false));
study('kings_phylactery','Fixture','soul vessel','violet stone in orbit',16,d=>unquiet(d,true));
study('urnfather','Coiled','furnace serpent','kiln ridges and fire vent',57,d=>wyrm(d,2),(d,i,tip)=>segment(d,i,tip,2));
