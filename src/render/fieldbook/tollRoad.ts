import {study} from './passFifteen';
import {golemStep,gripPoint,processionStep,pulseAt,swayAt} from './livingMotion';
import {firelight,shedEmber} from './vigilMotion';
import type {Brush} from './portraitInk';

const iron='#666472',silver='#bdc3c2',nut='#6c4232',strap='#8b5638',brass='#c08a46',skin='#c48759',shadow='#35252e',grape='#8867a7';
// The black circle and the narrow strip of hood catching light are the
// identifying marks of this gang. Always paint them after equipment.
export function hood(d:Brush,col:string,x=26,y=0,k=1,a=0){
  const {t,at,layer,tint,shade,e,b,l,hook}=d;
  layer('head',()=>at(x,y,a+.11*t,()=>{
    b(shade(col),-56,0,-22,-39,17,-38,38,-9,28,36,-13,41,-36,24);
    b(col,-53,2,-14,-40,19,-29,-12,-1,18,37,-16,33);
    hook(tint(col),6,-3,-26,-17,-24,-33,-9);
    e('#161320',13,0,31,31,0,3);
    l(tint(col,.48),5,16,-29,-12,-20,-15,9,-1,24,13,28);
  },k));
}
export function coat(d:Brush,col:string,w=1,pack?:'heavy'|'light',mantle?:(s:number)=>void){
  const {t,pair,shade,oval,b,l,cord}=d;
  pair(s=>{
    const stride=pack?d.stride:undefined;
    const lift=stride===undefined?0:Math.max(0,s*Math.cos(stride));
    const x=-57+s*t*(stride===undefined?13:pack==='heavy'?21:30);
    const y=stride===undefined?29:(pack==='heavy'?54:42)-9*lift;
    cord(shadow,18,-18,17,x,y);
    oval('#48313a',x,y,16,11,-.4-.38*lift);
    mantle?.(s);
    b(shade(col,.3),25,5,8,40*w,-29,42*w,-75,34*w,-49,6);
  });
  b(col,-71,-7,-22,-43*w,15,-30,40,4,-9,37*w,-59,24*w);
  l(nut,10,-37,-32*w,-33,9,-42,31*w);
  l(brass,4,-46,-23*w,-37,-20*w,-30,-24*w);
}
export function sleeve(d:Brush,col:string,x:number,y:number,wide=16){
  const {tint,oval,l,cord}=d;
  cord(col,wide,-11,24,-21,53,x,y);
  oval(col,-17,40,wide*1.28,wide,.5);
  l(tint(col),4,-21,37,-12,42,-8,49);
}
export function hand(d:Brush,col:string,x:number,y:number,wide=16){
  const {bone,at,oval,l}=d;
  sleeve(d,col,x,y,wide);
  at(x,y,0,()=>{
    oval(skin,0,0,13,10);
    for(let i=-1;i<=1;i++)l(bone,2.6,4,i*5,11,i*5);
  });
}
function warden(d:Brush,thane=false){
  const {t,bone,gold,at,pair,layer,oval,ring,p,l,cord,fleck,gem}=d;
  const col=thane?'#917042':'#c7983e',metal=thane?iron:'#a77b3e';
  const phase=thane?undefined:d.phase??d.stride;
  const lift=thane?0:pulseAt(d.phase,2.24,6);
  coat(d,col,thane?1.25:1,thane?undefined:'heavy');
  pair(s=>{
    const x=(s<0?25:45)+17*t*s+(s<0?-9:17)*lift;
    hand(d,metal,x,62,21);
    p(metal,4,28,-18,21,-50,40,-37,62,-13,64,8,50);
    l(gold,5,-38,39,-30,55,-12,58);
    if(s<0)layer('board',()=>at(x,85,.13*t,()=>{
      if(thane){
        p(iron,-73,-16,-42,-30,52,-31,74,-12,74,19,47,33,-56,29);
        p('#454452',-61,-11,-37,-22,45,-22,63,-9,63,10,43,24,-44,21);
        for(const q of [-40,29]){l(silver,7,q,-19,q+15,0,q,19);fleck(gold,q,0,5)}
        gem(brass,0,0,19);
      }else{
        oval(metal,0,0,37,33);ring(gold,5,0,0,31,28);
        oval(iron,0,0,19,17);fleck(gold,0,0,10);
      }
    }));
    else at(x,62,-.24*t,()=>{
      if(thane){
        cord(nut,8,-89,0,60,0);l(gold,5,46,-11,46,11);
        p(silver,48,0,71,-14,114,0,71,14);l(bone,3,68,0,101,0);
      }else if(phase!==undefined){
        cord(nut,8,-49,0,46,0);
        at(41,0,.36*swayAt(phase,.93)-.41*lift,()=>{
          ring(brass,7,20,0,21);
          for(let j=-1;j<=1;j++){
            const a=j*.68,turn=a*.64+.55*swayAt(phase,1.53+.4*j);
            at(20+21*Math.cos(a),21*Math.sin(a),turn,()=>{
              const key=j?gold:silver,length=j?25:34;
              ring(key,4,0,0,6);
              l(key,5,5,0,length,0,length,9);
              l(key,4,length-7,0,length-7,6);
            });
          }
        });
      }else{
        cord(nut,8,-49,0,46,0);ring(brass,7,61,0,21);
        for(const y of [-10,9])l(gold,5,24,0,24,y,34,y);
      }
    });
  });
  hood(d,col,23,0,thane?1.1:1);
}
function cut(d:Brush){
  const {t,bone,gold,at,pair,l,hook}=d;
  const col='#947246';
  pair(s=>hook(col,25,-15,20,-63,40,-114,s*t*21+33));
  coat(d,col,.81);
  pair(s=>{
    const x=(s<0?20:54)+t*23*s;
    hand(d,nut,x,53);
    at(x,53,(s>0?.28:-.12)+.32*t,()=>{
      l(gold,6,10,-12,10,12);hook(silver,18,13,0,54,23,81,-8);
      hook(bone,4,17,3,59,19,81,-8);
    });
  });
  hood(d,col,28,2,.96);
}
function bruiser(d:Brush){
  const {t,gold,at,pair,oval,p,l,cord,fleck}=d;
  coat(d,nut,1.36);
  pair(s=>{
    const x=39+20*s*t;
    hand(d,'#915840',x,70,26);
    oval(iron,-19,53,34,28,.33);
    for(let j=-1;j<=1;j++)fleck(brass,-29+j*15,70+j*2,4);
    if(s<0)at(x,70,0,()=>{
      oval(strap,0,0,24,21);l(gold,7,-10,-17,-4,1,-10,19);
      for(const j of [-1,0,1])l(skin,8,7,12*j,18,11*j);
    });
    else at(x,70,.24*t,()=>{
      cord(nut,10,-64,0,55,0);
      oval(iron,57,0,26);
      for(let j=0;j<6;j++)at(57,0,j*1.047,()=>p(silver,15,-9,36,0,14,9));
      fleck(brass,57,0,12);
    });
  });
  hood(d,'#986442',22,0,1.11);
}
function shot(d:Brush,marks:boolean){
  const {t,bone,gold,at,pair,oval,p,l,cord,hook,fleck}=d;
  const col=marks?'#a9a08e':'#a67c48';
  const time=d.phase??d.stride;
  const aim=pulseAt(d.phase,marks?3.15:2.47,marks?3:7);
  const brace=marks?aim:pulseAt(d.phase,3.45,10);
  const x=time===undefined?32-12*t:45+10*aim-6*brace+4*swayAt(d.stride,1.48);
  const y=time===undefined?54:49-12*aim+4*t;
  const angle=time===undefined?.08-.12*t:-.63+(marks?.43*aim:.33*aim-.16*brace)+.084*t;
  coat(d,col,1,marks?'heavy':'light');
  pair(s=>{
    if(time===undefined)hand(d,col,s<0?13-14*t:49-9*t,49);
    else{
      const grip=gripPoint(x,y,angle,s>0?-25:marks?52:39);
      hand(d,col,grip.x,s*grip.y);
    }
    if(s<0){
      at(-54,22,.32*swayAt(time,1.25),()=>{
        p(nut,-23,-2,-11,36,24,31,18,-5);
        l(brass,5,-2,0,3,31);fleck(gold,0,14,5);
      });
    }
  });
  at(x,y,angle,()=>{
    p(nut,-103,-9,-26,-12,42,-5,46,7,-52,9,-92,20);
    if(marks){
      cord(iron,8,-19,0,136,0);
      l(silver,3,2,-3,132,-3);
      for(const x of [32,114,134])l(brass,5,x,-6,x,6);
    }else{
      for(const i of [-1,1])cord(iron,9,-6,8*i,85,8*i);
      for(const x of [4,74])l(brass,8,x,-13,x,13);
      l(silver,4,14,-9,65,-9);
    }
    oval(strap,-24,1,13,10);
    if(time===undefined)return;
    if(marks){
      // The match stays lit as it approaches the pan, without a false shot.
      const ember=firelight(d,1.37);
      at(-12,2,.77*aim,()=>{
        cord(brass,4,0,0,6,-23,20,-22);
        const u=28+3*ember.lean,v=-19+2*ember.curl;
        l(bone,4,13,-22,23,-23,u,v);
        d.halo('#ff783d',u,v,21+6*ember.lift);fleck('#ffc56a',u,v,5);
        shedEmber(d,u,v,.25,26,3);
      });
    }else{
      for(const side of [-1,1]){
        const lock=side>0?aim:brace;
        cord(brass,4,-8,side*9,-11-11*lock,side*(15+6*lock));
        fleck(gold,-11-11*lock,side*(15+6*lock),4);
      }
    }
  });
  hood(d,col,19,-7);
  if(marks){
    const tip=-39+9*t+16*swayAt(time,1.09);
    at(0,0,time===undefined?0:.11*t,()=>{
      hook(bone,25,3,-29,-58,-59,-113,tip);
      hook(brass,5,4,-28,-59,-54,-106,tip);
      fleck(gold,-4,-33,7);
    });
  }
}
function grenadier(d:Brush){
  const {t,glow,at,pair,oval,ring,l,cord,fleck,halo}=d;
  const col='#bf633b';
  const phase=d.phase??d.stride,inspect=pulseAt(d.phase,2.7,5);
  const handX=36+19*t+19*inspect,handY=60-12*inspect;
  coat(d,col,1,'heavy');
  pair(s=>hand(d,col,s>0?handX:36-19*t,s>0?handY:60,18));
  const sway=swayAt(phase,1.36);
  at(-48,7*sway,.16*sway,()=>{
    oval('#844c32',0,0,44,47);
    ring(shadow,6,0,0,40,42);
    for(let j=-2;j<=2;j++){const h=35-4*j*j;l('#b57643',9,13*j,-h,13*j,h)}
    for(const y of [-18,18])l(iron,6,-34,y,34,y);
  });
  at(handX,handY,.21*t-.25*inspect+.14*sway,()=>{
    const fire=firelight(d,2),x=59+4*fire.lift,y=12+7*fire.lean;
    oval('#4f4650',17,0,23,21);
    cord(brass,6,36,0,52,-3,x,y);
    fleck(glow,x+2,y+1,7+2*fire.curl);halo('#ff9938',x+2,y+1,17+14*inspect+5*fire.lift);
    for(const offset of [0,3.14])shedEmber(d,x,y,offset,41,5);
  });
  hood(d,col,33,0,.95);
}
function caster(d:Brush){
  const {t,gold,at,pair,ring,b,cord,hook,gem,halo}=d;
  const time=d.phase??d.stride,ward=pulseAt(d.phase,3.16,4);
  processionStep(d,shadow,45);
  pair(s=>{
    const x=44+(d.stride===undefined?15*s*t+16*ward:18*golemStep(d.stride,s).swing);
    const hem=13*swayAt(time,1.23+s*.85);
    b('#563f74',16,2,16,53,-59,91,-101,57+12*s*t+hem,-102,3,-27,0);
    hook('#c1a1e6',9,9,33,-71,116,-99,10+9*s*t+hem);
    hook(grape,18,-9,25,-81,76,-99,10+9*s*t+hem);
    hand(d,grape,x,60);
    if(s>0)at(x,60,.17*t-.29*ward,()=>{
      cord(nut,6,-134,0,54,0);ring(gold,6,64,0,24);gem('#ac97ed',65,0,19,time);halo('#d5a2ff',65,0,25+25*ward);
      if(time!==undefined)for(const sign of [-1,1]){
        const a=sign*time*2+(sign>0?0:Math.PI);
        ring('#dfbdff',3,64,0,30+10*ward,30+10*ward,0,a,a+1.47);
      }
    });
    else for(let i=0;i<2;i++){
      const lift=pulseAt(d.phase,1.79+.64*i,5);
      gem('#e4cefc',x+17+i*24+17*lift,59-i*18+12*swayAt(time,i*1.5),12,t+.72+lift);
    }
  });
  b('#664d91',-94,0,-38,-39,24,-29,21,33,-56,37);
  ring('#bb9aed',4,3,0,47,42,0,1.5,4.77);
  hood(d,grape);
}
// Draw along the scabbard's axis. Only the part of the blade between
// the guard and the throat is visible. Each hand follows its own grip.
function drawSteel(d:Brush,col:string,time:number){
  const {at,cord,l,hook,oval,shade,gold,glow}=d;
  const draw=pulseAt(d.phase,3.15,8),ready=pulseAt(d.phase,2.74,3);
  const x=79+7*ready+4*swayAt(d.stride,1.42),y=14-16*draw+7*swayAt(time,.6);
  const angle=-1.37-.23*ready+.13*swayAt(d.stride);
  const gap=4+53*draw;
  const sword=gripPoint(x,y,angle,-gap-19),sheath=gripPoint(x,y,angle,29);
  // Both hands are drawn over the weapon in its own rotating frame.
  sleeve(d,col,sword.x,sword.y);
  at(0,0,0,()=>sleeve(d,col,sheath.x,-sheath.y),1,-1);
  at(x,y,angle,()=>{
    cord(shadow,12,0,0,73,-1,113,-19);
    for(const j of [1,9,60])l(gold,3,j,-6,j,6);
    cord(silver,7,-gap,0,0,0);
    l(d.bone,2,-gap,-3,0,-3);
    if(draw>.03){
      const glint=gap*(.5+.48*Math.sin(time*2));
      d.halo(glow,-glint,0,20*draw);
      l(glow,3*draw,-glint-5,7,-glint+5,-7);
    }
    cord(nut,9,-gap-44,0,-gap,0);
    for(let i=0;i<5;i++)l(shade(gold),3,-gap-42+8*i,-4,-gap-37+8*i,4);
    l(gold,6,-gap,-13,-gap,13);
    for(const u of [-gap-19,29]){
      oval(skin,u,0,11,9);
      for(let i=-1;i<=1;i++)l(d.bone,2,u+i*5,-3,u+i*5,5);
    }
  });
  const tip=25*swayAt(time,1.8),fold=16*swayAt(time,.61);
  hook('#983b33',18,-6,5,-61,20+fold,-129,-17+tip);
  hook('#d6593d',7,-18,8,-64,31+fold,-114,7+tip);
}
function ronin(d:Brush){
  const {t,bone,gold,at,pair,l,cord,hook}=d;
  const col='#b9a889';
  const time=d.phase??d.stride;
  coat(d,col,1,'light');
  if(time!==undefined)drawSteel(d,col,time);
  else pair(s=>{
    const x=24+23*s*t;
    hand(d,col,x,58);
    at(x,58,.22*t,()=>{
      if(s===1){
        l(nut,9,-43,0,14,0);l(gold,6,13,-12,13,12);
        hook(silver,13,16,0,89,-1,119,-31);
      }else cord(shadow,9,9,0,-113,19);
    });
  });
  if(time===undefined)hook('#983b33',15,-5,3,-59,15,-121,-17+20*t);
  hood(d,col,26,0,1.03,-.19*pulseAt(d.phase,2.64,4));
  pair(()=>hook(bone,9,-4,27,-39,39,-38,1));
}
study('bandit_keeper','Upright','toll warden','coin buckler and ring of keys',21,d=>warden(d));
study('bandit_cutthroat','Upright','cutthroat','twin curved knives and split scarf',17,cut);
study('bandit_bruiser','Upright','bandit bruiser','iron shoulders and a heavy mace',23,bruiser);
study('bandit_fusilier','Upright','fusilier','short paired barrels and powder case',18,d=>shot(d,false));
study('bandit_grenadier','Upright','grenadier','back keg and a glowing fuse',20,grenadier);
study('bandit_matchlock','Upright','marksman','ivory plume and long grey barrel',19,d=>shot(d,true));
study('bulwark_thane','Upright','bulwark thane','broad chevron shield and long spear',23,d=>warden(d,true));
study('bandit_wardcaster','Upright','wardcaster','amethyst split cloak and ward ring',18,caster);
study('steppe_ronin','Upright','steppe ronin','ivory wrap, red scarf and sheathed blade',19,ronin);
