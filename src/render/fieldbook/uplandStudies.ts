import {study} from './passTen';
import type {Brush} from './portraitInk';
import {unquiet} from './wyrmStudies';
import {feet,whiskers} from './snowfieldStudies';
const saddle='#824f34',coal='#3b2c31',snow='#f9f3e3',mist='#b3b3c2',fawn='#d9b585',iron='#66586a';

// Preserve the king's cloak, skull, horns and ribs. The staff sits between
// the proximal and distal finger bones, leaving a visible gap in the forearm.
function lichArms(d:Brush){
  const {t,bone,at,pair,oval,p,l,cord,hook,gem,halo}=d;
  pair(s=>{
    const a=t*s,x=-26-a*8,y=75-5*a,reach=49+a*16,hand=s>0?80-8*t:67-15*t;
    p('#dfccaa',-4,27,4,35,x+4,y-7,x+10,y,x,y+7,x-9,y-2,x-4,y-11);
    l('#fff3cf',3,-2,33,x,y-4);oval('#ead4a6',-1,34,7,6);
    oval(bone,x,y,8,6);
    at(x,y,Math.atan2(hand-y,reach-x),()=>{
      const w=Math.hypot(hand-y,reach-x);
      pair(()=>{p(bone,2,3,7,11,w*.68,7,w-2,10,w+2,2,w*.6,3,12,5)});
    });
    at(reach,hand,.18*a,()=>{
      p(bone,-5,-9,8,-12,19,-6,18,8,5,12,-5,8);
      if(s>0){
        cord('#847292',8,-131,0,48,0);
        pair(()=>hook('#e1d4b7',6,34,0,47,43,78,22));
        gem('#debbff',56,0,20);halo('#a581ff',55,0,29);
        for(let j=-1;j<=1;j++)cord(bone,4,10+j*7,-9,14+j*7,0,11+j*7,6);
      }else{
        for(let i=-1;i<=1;i++){
          const u=34-5*Math.abs(i),v=i*(13+3*t);
          cord(bone,4,11,i*6,u,v);hook(bone,5,u,v,u+17,v-2,u+23,6+v);
        }
        hook(bone,6,4,-8,14,-26,25,-23);
      }
    });
  });
}
study('barrow_lich','Upright','unquiet king','jointed ivory arms and soul crook',26,d=>unquiet(d,false,lichArms));

function rooter(d:Brush){
  const {t,bone,at,pair,e,oval,p,b,l,cord,hook,fleck}=d;
  feet(d,'#674332',49,52,18,17);
  cord(saddle,6,-65,0,-112,0,-105,27+11*t,-83,16,-94,7);
  oval('#83553c',-18,0,68,49);
  pair(()=>{oval('#a17655',-40,27,32,17,-.48);hook(fawn,7,-6,29,-31,43,-60,33)});
  for(let i=-3;i<=3;i++){
    hook(i%2?coal:'#684235',21,40,i*10,-7,i*16,-69+3*i*i,i*14);
    hook('#aa7b56',7,33,i*11,5,i*14,-47+4*i*i,i*13);
  }
  at(41-5*t,0,.2*t,()=>{
    pair(()=>{
      p('#9b6443',-9,8,-18,54,19,27);p('#754038',-6,16,-12,44,13,28);
      hook(bone,12,42,11,78,51,57,57);hook('#d1bb91',7,34,19,37,39,54,45);
    });
    b('#966b50',-27,0,-7,-36,23,-34,64,-15,64,15,23,34,-7,36);
    pair(()=>{l(coal,7,5,26,20,14);fleck('#efb967',17,21,4)});
    oval('#b37863',54,0,13,20);pair(()=>e(coal,58,8,5,4));
  });
}

function huntCat(d:Brush,lion:boolean){
  const {t,gold,at,pair,tint,e,oval,p,b,l,cord,hook,fleck}=d;
  const coat=lion?'#dda050':'#bea07f',ruff=lion?'#a55327':'#e1caa0';
  at(-56,0,.35*t,()=>{
    if(lion){cord(coat,9,-9,0,-78,6,-84,-47,-43,-68);hook(coal,19,-44,-67,-35,-82,-11,-58)}
    else{oval(coat,-29,0,25,10);oval(coal,-50,0,12,10)}
  });
  feet(d,coat,60,lion?55:45,lion?24:21,26,true);
  b(coat,-88,0,-68,-49,-16,-25,35,-45,73,0,35,45,-16,25,-68,49);
  pair(()=>{
    hook(tint(coat),12,4,12,-22,33,-64,22);
    if(!lion)for(let j=0;j<5;j++)e('#79533e',-62+16*j,j%2?22:10,6,4,-.33);
  });
  at(lion?45:55,0,.13*t,()=>{
    if(lion)for(let j=0;j<13;j++)at(-12,0,j*.38+.86,()=>{
      b(j%2?'#b86830':'#934321',12,-19,61,-24,74,7,49,9,5,19);
      hook('#d8893e',9,24,-7,47,-16,68,1);
    },1+.135*Math.cos(j*2.31));
    pair(()=>{
      if(lion){oval(coat,-8,32,14);e(coal,-6,32,9)}
      else{
        p(coat,-9,5,-41,50,8,33);hook(coal,12,-26,36,-40,58,-63,60+10*t);
        for(let j=0;j<3;j++)hook(ruff,18,13+j*7,19,-9+j*13,54,-29+j*12,52);
      }
    });
    oval(coat,6,0,lion?39:31,lion?35:28);
    pair(()=>{l(coal,8,4,23,23,12);fleck(lion?gold:'#d9f39a',17,16,5);e(ruff,32,10,13,10)});
    whiskers(d,36,10,.86);p(coal,30,-7,40,0,30,7);
  });
}

function raptor(d:Brush,peak:boolean){
  const {t,dark,bone,gold,at,pair,oval,b,l,cord,hook,fleck}=d;
  const coat=peak?'#4f4145':'#ab7544',tip=peak?'#d0b890':'#553f38',span=peak?185:151;
  for(let j=-2;j<=2;j++){
    at(-24,0,j*(peak?.14:.085),()=>{
      const end=peak?-122:-102;
      b(tip,1,-14,end,-11,end-9,6,-42,10,8,8);l(coat,11,-20,0,end+20,0);
    });
  }
  pair(s=>{
    at(17,12,(peak?.21:.48)+.29*t,()=>{
      for(let j=0;j<6;j++){
        const x=peak?33-j*33:-11-j*21,y=span-j*(peak?20:15);
        b(tip,21-j*10,17,x-13,y-41,x-15,y-5,x+2,y,x+25,y-55,30-j*8,0);
        hook(coat,peak?19:14,11-9*j,29,x+17,y-58,x-7,y-16);
      }
      b(coat,-48,-4,41,-24,39,77,-6,span-37,-16,71,-69,89,-56,29);
      for(let j=0;j<4;j++)hook(peak?'#886547':fawn,15,22-j*17,12,23-j*23,67,3-j*24,98-j*9);
      hook(peak?snow:bone,11,23,-2,58,61,-9,span-32);
    });
    if(peak){
      const x=72+17*t*s;
      cord(gold,13,6,11,x-27,52,x,56);oval('#e4af50',x,56,12,15);
      for(let j=-1;j<=1;j++)hook(bone,10,x,56+10*j,x+47,67+j*21,x+44,43+j*14);
    }
  });
  oval(coat,-8,0,75,peak?32:21);pair(()=>hook(tip,12,31,12,-27,34,-83,4));
  if(peak)for(let j=-2;j<=2;j++)hook(snow,16,34,9*j,-7,13*j,-56,20*j);
  oval(peak?'#c5af8d':'#ecd198',44,0,peak?34:25,peak?29:22);
  pair(()=>{hook(coat,11,56,10,39,23,14,8);fleck(peak?gold:dark,53,14,5)});
  hook(peak?gold:coal,peak?23:14,62,0,peak?107:84,-7,peak?102:88,13);
}

// The White Hart clings to high open ground. Its near cousin wears a
// riding cloth and living shoots sprouting from the same brow tines.
export function hart(d:Brush,green:boolean){
  const {t,bone,gold,at,pair,oval,p,b,l,cord,hook,fleck,gem,halo}=d;
  const coat=green?'#b48a57':snow,rack=green?'#91713c':'#c0a571';
  feet(d,green?'#845338':'#bea98a',59,46,12,25);
  hook(coat,16,-53,0,-92,4,-101,16*t);
  b(coat,-86,0,-63,-39,-9,-21,53,-38,76,0,53,38,-9,21,-63,39);
  pair(()=>hook(green?bone:'#d2cabc',11,31,23,-6,14,-69,24));
  if(green){
    p('#276457',-35,-40,15,-32,14,32,-35,40,-58,0);
    pair(()=>{l(gold,5,-49,1,-31,34,11,28);hook('#aece62',12,-7,13,-21,24,-36,10)});
    oval('#614236',-8,0,24,19);
  }
  at(54,0,.15*t,()=>{
    pair(()=>{
      oval('#c5ad89',-2,24,22,10,-.63);
      cord(rack,8,7,17,-9,47,-54,79,-115,92);
      hook(bone,8,-107,91,-133,99,-144,81);
      for(let j=0;j<4;j++){
        const x=-9-26*j,y=[46,64,79,86][j];
        hook(rack,7,x,y,x+11,81+j*10,x-12,101+j*9);
        if(green){hook('#83bb54',16,x,y+9,x-27,y+17,x-27,y+43);hook('#c1e271',13,x+2,y+21,x+23,y+21,x+27,y+44)}
      }
    });
    b(coat,-16,0,-7,-25,22,-20,54,0,22,20,-7,25);
    pair(()=>fleck(coal,15,15,5));oval(coal,45,0,5,8);
    if(green){gem('#94ef72',0,0,9);halo('#9dff4b',0,0,23)}
  });
}

function weaver(d:Brush){
  const {t,bone,pair,oval,l,cord,hook,fleck}=d;
  pair(s=>{
    for(let j=0;j<4;j++){
      const x=-55+37*j,y=68+12*(j%2);
      cord(iron,8,x*.61,13,1.42*x,y);
      cord(mist,5,1.42*x,y,1.78*x+17*s*t*(j%2?1:-1),115-19*(j%2));
      fleck(bone,1.42*x,y,6);
    }
    hook(bone,10,57,14,85,19,82,4);
  });
  l(mist,2,-62,0,-106,-21*t,-139,15);
  oval('#918494',-30,0,51,44);pair(()=>{for(let j=0;j<3;j++)hook('#d1c9b9',8,-16-15*j,6,-23-13*j,32,-37-14*j,32-j*6)});
  oval(iron,19,0,31,33);oval('#81798c',42,0,24,25);
  pair(()=>{for(let j=0;j<3;j++)fleck('#f3deb0',59-8*j,6+6*j,6-j)});
}
function creeper(d:Brush){
  const {t,at,pair,e,b,l,cord,hook}=d;
  const col='#ede7cc';
  pair(s=>{for(const j of [-1,1]){
    const x=j*51+t*j*s*21;
    cord('#dcd4bb',9,j*33,12,x-23,42,x,58);
    for(let i=-1;i<=1;i++)hook(col,5,x,58,x+7,56+8*i,x+20,56+9*i);
  }});
  at(-46,0,.55*t,()=>{b(col,13,-17,-77,-27,-140,12,-72,-4,12,24);hook('#d69a90',8,-5,1,-80,-12,-112,2)});
  b(col,-88,0,-34,-29,29,-19,62,-28,93,-11,93,11,62,28,29,19,-34,29);
  pair(()=>{for(let j=0;j<5;j++)l('#c2b7a3',3,-55+j*19,8,-60+j*19,19);e('#967d6d',81,7,2)});
  l('#fff8f4',6,31,-4,63,-7,72,-3);
}
study('sod_boar','Beast','rooting boar','short plough tusks and mud bristles',21,rooter);
study('steppe_harrier','Winged','steppe hunter','barred sickle tips and long rudder',18,d=>raptor(d,false));
study('dust_lion','Beast','veld lion','russet mane and tufted switch',32,d=>huntCat(d,true));
study('crag_lynx','Beast','crag hunter','brush ears and stub tail',21,d=>huntCat(d,false));
study('peak_roc','Winged','mountain roc','ivory mantle and grasping feet',57,d=>raptor(d,true));
study('white_hart','Beast','white hart','high ivory rack',27,d=>hart(d,false));
study('dripstone_weaver','Arthropod','cavern spinner','eight pale knees and silk thread',20,weaver);
study('pallid_creeper','Beast','blind pool creeper','flat head and rudder tail',14,creeper);
