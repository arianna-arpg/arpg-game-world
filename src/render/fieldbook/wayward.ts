import {cycleProgress,footfall,gripPoint,processionStep,pulseAt,swayAt,swingChain} from './livingMotion';
import {firelight,shedEmber} from './vigilMotion';
import {study} from './passThirteen';
import type {Brush} from './portraitInk';

const ink='#201b2b',iron='#66616b',silver='#b5bac1',rust='#ab5234',ember='#f48441',coal='#4b2930',copper='#ce8a52',leather='#764733',oat='#dfc88d',sap='#5e873b',bud='#a9c953';
function snapper(d:Brush){
  const {t,bone,at,pair,oval,ring,b,l,cord,hook}=d;
  const phase=d.phase??d.stride;
  const gape=pulseAt(d.phase,2.15,5),snap=pulseAt(d.phase,3.16,14);
  for(let j=-2;j<=2;j++){
    const pull=swayAt(d.stride,.72*j),curl=swayAt(phase,.81*j+1.3);
    const x=-114+9*Math.abs(j)+pull*16,y=j*39+t*13+curl*6;
    cord(sap,6,-21,0,-73+pull*8,j*8+curl*17,x,y);
    hook(bud,9,x,y,x+10,j*42+curl*11,-71+pull*10,j*38+curl*8);
  }
  pair(s=>at(0,0,.18*swayAt(phase,.7*s+1.6)-.12*gape,()=>{
    b(sap,-5,2,15,70,-39,51,-90,68,-56,19);
    l(bud,5,-34,36,-70,55);
  }));
  oval(sap,-18,0,49,49);
  at(12+11*t+14*snap,0,.11*swayAt(d.stride,.9),()=>{
    oval(bud,8,0,58,54);
    for(let j=-2;j<=2;j++)hook(sap,8,-18,j*16,-52,j*23,-61,j*24+t*9);
    const w=29+(d.stride===undefined?9:3)*t+11*gape-13*snap;
    oval('#4a2438',35,0,w+5,50);
    ring('#d1db74',7,35,0,w+2,49);
    for(let j=0;j<11;j++){
      const a=j*.571,x=Math.cos(a),y=Math.sin(a);
      hook(bone,j%2?8:12,35+x*w,46*y,35+x*w*.52,37*y,38+x*w*(j%2?.6:.34),y*(j%2?28:19));
    }
  });
}
function hound(d:Brush,pain=false){
  const {t,bone,gold,glow,at,pair,oval,ring,p,b,l,cord,hook,fleck}=d;
  const fur=pain?'#b54836':rust;
  const rattle=pulseAt(d.phase,2.3,4),swing=swayAt(d.phase??d.stride,1.1);
  at(-64,0,.33*t+(pain ? .27 : .16)*swing,()=>{
    hook(fur,21,12,0,-36,9,-83,-24);
    if(pain)p('#f3b99d',-41,-3,-77,-8,-86,-28,-52,-20);
    else hook(ember,11,-22,-1,-48,2,-83,-24);
  });
  pair(s=>{
    const rear=d.stride===undefined?undefined:footfall(d.stride,s,1,.29);
    const fore=d.stride===undefined?undefined:footfall(d.stride,s,0);
    const rest=d.phase===undefined?s*t*17:0;
    const x=rear?21*rear.reach:rest,y=44-12*(rear?.lift??0);
    const u=fore?25*fore.reach:-rest,v=54-17*(fore?.lift??0);
    cord(fur,16,-51,12,-82,37,-49+x,y);
    oval(ember,-46+x,y,11,7);
    cord(fur,16,13,16,5,48,58+u,v);
    oval(copper,61+u,v,14,8);
    for(const i of [-1,1])hook(bone,4,68+u,v+i*3,75+u,v+i*3,79+u,v-1+i*4);
  });
  b(fur,-84,-15,-57,-34,-21,-20,18,-44,56,-15,52,22,15,44,-32,16,-78,34);
  if(pain){
    p(coal,42,0,-6,-42,-17,-28,-58,-54-9*rattle,-44,-15,-65,3,-43,15,-58,47+9*rattle,-16,26,-4,43);
    pair(()=>hook(bone,11,-36,9,-12,16+11*rattle,10,7));
    hook('#ff9771',10,27,0,3,12,-58,0);
  }else{
    hook(ember,12,-57,12,-33,5,-11,0);
    l(iron,14,12,-37,2,-9,2,9,12,38);
    for(let j=-1;j<=1;j++)fleck(gold,5,24*j,4);
    ring(oat,5,-6,0,12);ring(iron,5,-23,9*swing,12,7,.55*swing);
  }
  at(47+7*t+9*rattle,0,.11*t,()=>{
    pair(()=>{
      p(fur,25,14,-18,40,-11,9,4,1);
      p(coal,13,15,-12,33,-4,15);
      if(!pain)hook(bone,11,5,25,0,41,-19,47);
    });
    b(fur,-11,-20,17,-29,37,-15,67,-9,67,9,37,15,17,29,-11,20);
    pair(()=>{
      p(coal,14,18,39,9,26,8,17,9);
      fleck(glow,26,11,4);
      hook(ember,5,9,19,14,24,31,21);
      if(pain)hook(bone,6,38,11,47,21,55,13);
    });
    oval(ink,61,0,9,8);
  });
}
function keeper(d:Brush){
  const {t,bone,gold,glow,pair,oval,ring,p,l,cord,hook,gem}=d;
  const phase=d.phase??d.stride,check=pulseAt(d.phase,2,6);
  processionStep(d,coal,50);
  p(coal,-105,-8,-67,-24,-79,-50,18,-39,21,47,-100,34,-74,10);
  for(let i=-2;i<=2;i++)cord(copper,5,-66,i*13,-28,i*9,-21,i*9);
  pair(s=>{
    const x=45+(s>0?22:10)*t+(s<0?-21*check+11*swayAt(d.stride,3):0);
    cord(rust,26,-8,24,-26,65,x,62);
    oval(rust,-19,44,39,26,.41);
    hook(ember,12,-40,42,-13,27,2,39);
    if(s<0&&phase!==undefined){
      // The hook trails the last link, including the recoil after a tug.
      const end=swingChain(x+8,64,8,12,.14+.23*check,phase+.55,.47,(i,u,v,a)=>{
        ring(i%2?iron:copper,5,u,v,10,i%2?8:4,a);
      });
      d.at(end.x,end.y,end.tangent,()=>hook(ember,13,0,0,38,12,30,-30));
    }else if(s<0){
      for(let i=0;i<8;i++)ring(i%2?iron:copper,5,x+8+i*11,66+22*Math.sin(.44*i+.65*t),10,i%2?8:4,.52*Math.cos(.44*i+.65*t));
      hook(ember,13,x+83,66-12*t,x+117,79,x+111,36-13*t);
    }else{
      for(let j=0;j<3;j++)ring(iron,6,x+10*j+j*6*swayAt(phase,.6*j),65+j*11,15,12);
    }
    oval(coal,x,62,17,18);
    for(let i=-1;i<=1;i++)l(copper,6,x,62+8*i,x+13,62+8*i);
    hook(bone,19,15,23,-23,48,-61,88+t*5);
  });
  p(rust,-31,0,-18,-32,19,-42,57,-25,79,-12,76,14,49,30,15,41,-27,28);
  pair(()=>{
    p(coal,-9,25,27,30,54,11,28,10);
    l(glow,5,28,19,44,14);
    hook(bone,8,53,24,72,29,83,14);
  });
  gem(coal,62,0,13);
  ring(gold,4,77,0,9);
}
// The black face and the bright curved seam stay visible through every pose.
function expedition(d:Brush,role:number){
  const {t,gold,glow,at,pair,layer,tint,shade,e,oval,ring,p,l,cord,hook,fleck,gem,halo}=d;
  const col=['#938060','#90ab8e','#9a6fae','#9d8b5b'][role],guard=role===0,scout=role===3;
  const beat=d.phase??d.stride,walk=swayAt(d.stride,.45);
  const block=guard?pulseAt(d.phase,2.65,3):0;
  const mend=role===1?pulseAt(d.phase,3.14,2):0;
  const cold=role===2?pulseAt(beat,1.72,4):0,hot=role===2?pulseAt(beat,4.71,4):0;
  const draw=scout?pulseAt(d.phase,2.64,5):0;
  const sight=scout?.34*swayAt(d.phase,2.86)+.08*walk:0;
  const stock=67+10*t+19*draw,angle=.09*t+sight;
  const palm=(s:number)=>{
    if(scout&&beat!==undefined){
      // The arms meet two points on the turning stave, even as it draws.
      const q=gripPoint(stock,0,angle,13-7*draw,42*s);
      return {x:q.x,y:s*q.y,a:0};
    }
    const x=guard&&s<0?25+17*t:scout?54+10*t:39+t*(s<0?11:22);
    const lift=s<0?39*block+19*mend+23*cold:-22*block+20*hot+11*mend;
    return {x:x+lift+10*s*walk,y:(scout?34:56)-13*mend-7*block+9*(cold+hot),
      a:-.24*mend-.17*(s<0?cold:hot)+.13*s*walk};
  };
  pair(s=>{
    const tail=guard?71:scout?56:role===1?94:110;
    const fold=11*s*swayAt(beat,1.42)+7*(block+cold+hot);
    p(shade(col),12,3,-27,52,-tail,53+s*t*9+fold,-tail+12,31+fold,-tail-16,14+s*t*6+fold,-21,-5);
    l(col,6,-21,24,-54,24,-tail+15,33+fold);
    const step=d.stride===undefined?undefined:footfall(d.stride,s,0);
    oval(leather,step?-50+33*step.reach:-50,step?42-12*step.lift:19,26,13,.23);
    if(role===2)gem(oat,-84,22+fold*.74,7);
  });
  oval(col,-12,0,53,45);
  if(scout){
    at(0,0,.14*swayAt(beat,1.24),()=>{
      for(let j=-1;j<=1;j++)l(oat,5,-79,j*8-28,-23,j*8-31);
      l(leather,15,-54,-44,-46,-20);
    });
  }
  pair(s=>{
    const {x,y,a}=palm(s);
    cord(guard?iron:shade(col),20,-23,36,0,67,x,y);
    if(guard&&s<0)cord(iron,13,0,55,x,y+12);
    oval(guard?silver:col,-10,46,31,18,.44);
    hook(guard?iron:tint(col),6,-27,43,-10,55,6,54);
    oval(leather,x,y,13,12);
    at(x,y,a,()=>{
      if(guard&&s<0){
        layer('board',()=>at(0,19,.14*t-.96*block,()=>{
          p(iron,-45,-9,-22,-16,42,-15,59,0,26,19,-35,17);
          p(silver,-35,-6,36,-9,47,0,23,12,-27,10);
          gem(col,6,1,19);fleck(gold,5,1,5);
          if(block>.01){
            const u=5+29*swayAt(d.phase,2.65);
            e('#ffefbf',u,0,2*block,10*block,.3);
          }
        }));
      }else if(guard){
        at(0,0,-.23*t+.61*block,()=>{
          cord(leather,6,-16,0,57,0);
          p(silver,37,-9,53,-20,71,-10,71,11,53,21,37,10);
          gem(oat,55,0,10);
        });
      }else if(role===1){
        if(s>0){
          cord(leather,7,-68,0,53,0);oval(oat,50,0,16);fleck(glow,53,0,12);
          halo('#93ffc0',54,1,24+19*mend);
        }else{
          p('#e7d8b6',-27,-13,15,-15,23,16,-23,20);l(leather,5,-4,-12,-2,17);l(leather,5,-16,2,10,1);
          if(beat!==undefined){
            const bloom=pulseAt(beat,4.37,6);
            halo('#98ffc2',-3,2,10+30*bloom);
            fleck('#beffd1',-3,2,3+6*bloom);
          }
        }
      }else if(role===2){
        if(s<0){
          gem('#a5ebfa',13,0,21);
          const spin=.42*t+(beat??0);
          ring(silver,3,14,0,27+6*cold,13,spin);halo('#86d8ff',13,0,27+16*cold);
          if(beat!==undefined)at(14,0,spin,()=>{
            for(const tip of [-1,1])gem('#cefaff',tip*(27+6*cold),0,6+7*cold);
          });
        }else{
          const flame=firelight(d),tip=71+23*hot+9*flame.lift,y=8*t+14*flame.lean;
          cord(leather,6,-61,0,38,0);hook(ember,23+10*hot,28,0,51,-12+9*flame.curl,tip,y);
          if(beat!==undefined)hook(glow,11,31,0,43,-4,tip-18,y*.72);
          fleck(glow,32,0,8);halo(ember,35,0,30+16*hot);
          shedEmber(d,tip,y,1.64,56,5);
        }
      }
    });
  });
  if(role===1&&d.phase!==undefined){
    const staff=palm(1),kit=palm(-1);
    const a=gripPoint(staff.x,staff.y,staff.a,53),b=gripPoint(kit.x,-kit.y,-kit.a,-3,-2);
    for(let i=0;i<4;i++){
      const u=cycleProgress(d.phase,1.53+i*.19)*2.48;
      if(u>=1)continue;
      const arc=Math.sin(u*Math.PI),x=a.x*(1-u)+b.x*u+38*arc,y=a.y*(1-u)+b.y*u;
      if(arc>.01){halo('#91ffd2',x,y,16*arc);gem('#d4ffde',x,y,(9-i)*arc,u*Math.PI)}
    }
  }
  if(scout)at(stock,0,angle,()=>{
    pair(()=>{
      const end=-1-13*draw;
      cord(leather,8,21,0,29-6*draw,34,end,76-4*draw);
      l(oat,2,end,76-4*draw,-13-14*draw,0);
    });
    cord(leather,12,-28,0,41,0);l(silver,4,-14-14*draw,0,47-14*draw,0);gem(silver,50-14*draw,0,13);
  });
  layer('head',()=>at(9-6*block,0,.08*t+sight+.23*(hot-cold-block)+.25*mend*swayAt(d.phase,.52),()=>{
    if(role===2)p(col,-65,0,-73,24,-6,35,4,-29,-29,-43);
    oval(col,0,0,43,37);
    e('#181420',15,0,29,28);
    ring(oat,4,19,0,24,30,0,1.74,4.54);
    if(guard)l(silver,6,-22,-21,-27,0,-22,21);
  }));
}
study('rootlash_snapper','Flora','rootlash snapper','radiating thorns and stretching root fan',24,snapper);
study('stakebound_hound','Beast','stakebound hound','iron collar and backward horns',21,d=>hound(d,false));
study('ashen_houndmaster','Upright','kennel keeper','ringed snout and trailing chain lash',26,keeper);
study('wayward_vanguard','Upright','Wayward vanguard','raised shield and flanged mace',19,d=>expedition(d,0));
study('wayward_mender','Upright','Wayward mender','sage mantle and wrapped field kit',16,d=>expedition(d,1));
study('wayward_arcanist','Upright','Wayward arcanist','frost spindle and fire staff',17,d=>expedition(d,2));
study('wayward_scout','Upright','Wayward scout','bolt case and short repeater',16,d=>expedition(d,3));
study('pain_hound','Beast','pain hound','thorn mantle and blade tail',17,d=>hound(d,true));
