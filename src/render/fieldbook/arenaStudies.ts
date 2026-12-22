import {passTwelve,study} from './passTwelve';
import {cycleProgress,pulseAt,swayAt} from './livingMotion';
import type {Brush} from './portraitInk';
import {ribs,cranium} from './bladeCourt';

const rich='#b48b50',blue='#8ba9bd',pearl='#f5deaf',ice='#a5f4f6',oak='#663d32',iron='#42404c',soot='#312433',rust='#9f482c',red='#c83f26',fire='#ff8a27',rose='#bf6776',wine='#6e3853',wood='#795138',mire='#526638',leaf='#96ad50';
function tube(d:Brush,x:number,y:number,w:number,len:number,treble:boolean){
  const {at,e,oval,p,l}=d;
  const metal=treble?blue:rich,trim=treble?ice:pearl;
  // Low register leads, then the silver pipes answer across the rib cage.
  const note=pulseAt(d.phase,(treble?3.55:.54)+y*.014,10);
  x+=note*(treble?19:13);
  at(x,y,0,()=>{
    p(metal,0,-w,-len,-w,-len-7,0,-len,w,0,w);
    l(trim,w*.38,-len,-w*.51,-3,-w*.51);
    for(const j of [-len+12,-w])l(iron,3,j,-w,j,w);
    oval(trim,0,0,w*.75,w+2);e(soot,2,0,w*.5,w*.76);
    e(treble?blue:oak,0,0,w*.28,w*.45);
    if(note>.01){
      d.halo(trim,0,0,3*w*note);
      e(trim,1,0,w*.51*note,w*.78*note);
    }
  });
}
function register(d:Brush,treble:boolean){
  const {t,bone,gold,at,pair,p,cord,hook}=d;
  const n=treble?2:1;
  if(treble)p(iron,-65,-12,-11,-56,25,-43,63,-20,63,20,25,43,-11,56);
  else p(iron,-101,-38,-74,-65,38,-56,63,-26,63,23,38,56,-74,65,-101,38);
  for(let j=-n;j<=n;j++){
    const x=treble?-8+j*13:3-j*j*21;
    tube(d,x+6*Math.sin(j+t),j*(treble?23:36),treble?8:16,treble?99-7*j:104+x,treble);
  }
  pair(()=>{
    hook(bone,treble?9:12,-61,6,-46,71,6,65+7*t);
    cord(rich,6,-62,5,-62,60);
  });
  at(41+9*pulseAt(d.phase,treble?3.55:.54),0,.1*t,()=>cranium(d,treble?ice:gold,.8));
}
function organ(d:Brush){
  const {t,bone,at,pair,p,b,l,cord,hook}=d;
  pair(s=>{
    const high=s>0;
    // One rib arcade reaches each of the two damageable sockets.
    b(oak,-31,0,-62,82,-37,143,7,166,39,138,17,64,18,0);
    cord(iron,15,-22,27,-49,97,-7,158,14,160);
    cord(bone,10,17,31,23,84,-11,134,0,162);
    for(let i=0;i<4;i++){
      const y=54+i*22;
      tube(d,32-i*8+t*4,y,9,93-i*5,high);
      hook(bone,7,-37,y-6,-8,y+11,19,y);
    }
    l(rich,4,-39,51,-40,111,-17,148);
  });
  p(soot,-100,0,-75,-69,-11,-74,51,-42,72,0,51,42,-11,74,-75,69);
  pair(()=>{
    hook(bone,15,28,20,54,124,124,69+t*8+12*swayAt(d.phase,.5));
    hook(rich,5,46,59,77,92,105,83);
    l(rich,6,-85,25,-72,61,-28,62);
  });
  at(0,0,0,()=>ribs(d,-12,4,1.43),1,1+.13*swayAt(d.phase,.96));
  for(let i=-4;i<=4;i++){
    const key=pulseAt(d.phase,(i+4)*.67,18);
    const x=-108+Math.abs(i)*3+12*key,y=i*11;
    p(bone,x,y-4,x+23,y-4,x+23,y+4,x,y+4);
    if(i%3!==1)l(soot,4,x+12,y+5,x+24,y+5);
  }
  at(42+8*swayAt(d.phase,.93),0,.08*t+.13*swayAt(d.phase,1.6),()=>cranium(d,'#b69de1',1.4));
  for(const socket of d.sockets){

    at(100*socket.dx,100*socket.dy,socket.rot??0,()=>passTwelve.get(socket.monster)!.paint(d),socket.scale);
  }
}
function furnace(d:Brush){
  const {t,glow,at,pair,e,oval,ring,p,b,wash,l,cord,hook,fleck,halo}=d;
  const stroke=swayAt(d.phase,.45), heat=pulseAt(d.phase,4.98,4);
  for(let j=0;j<4;j++)at(0,0,.785+1.571*j,()=>{
    p(iron,52,-30,99,-26,118,-12,118,12,96,25,52,22);
    p(rust,60,-21,98,-19,106,-5,69,0);
    l(rich,7,95,-18,95,18);
    fleck(soot,104,0,6);
  },1+.13*stroke,1);
  pair(()=>{
    cord(iron,14,-64,51,-83,54,-94,20);
    oval(iron,-88,15,39,27);
    for(let i=0;i<5;i++){
      const x=-73-i*(8+1.7*t+3.5*stroke);
      l(i%2?red:rust,9,x,1,x,34-i);
      l(rich,2,x,3,x,29-i);
    }
    l(iron,8,-74,34,-116-8*t-14*stroke,31,-120-8*t-14*stroke,2);
    hook(fire,7,11,77,-20,77,-39,51);
  });
  oval(iron,0,0,78,78);ring(rust,11,0,0,70);
  for(let j=0;j<12;j++)at(0,0,.524*j,()=>fleck(j%3?rich:pearl,69,0,4));
  oval(soot,0,0,60);e(red,0,0,53);
  at(0,0,.21*t+(d.phase??0),()=>{
    b(fire,-57,0,-39,-49,26,-59,51,-16,32,35,-8,54,-54,29);
    wash('#ffbb32',-43,-2,-7,-39,37,-21,20,9,7,30,-40,26);
    ring(glow,4,-6,0,35,34,0,.71,3.57);
    ring(red,6,-3,1,46,47,0,3.7,5.76);
    for(const [x,y,r] of [[-21,-6,14],[12,13,9],[-2,-28,6],[-23,18,4],[29,-9,4]]){
      const size=r*(1+.26*Math.sin(2*t+x)+.55*pulseAt(d.phase,x,7));
      e(fire,x,y,size,size*.94,0,2);
      ring(glow,3,x,y,size*.76,size*.7,0,3.46,5.16);
    }
    halo(fire,1,0,49+49*heat);
  });
  at(67+6*t+12*heat,0,0,()=>{
    p(iron,-22,-21,36,-25,36,25,-22,21);l(rich,8,0,-23,0,23);
    oval(rust,33,0,13,29);e(soot,34,0,9,23);e(fire,34,0,5+5*heat,13+5*t);
    if(d.phase!==undefined)for(let i=-2;i<=2;i++){
      const u=cycleProgress(d.phase,4.21+i*.14);
      if(u<.31)fleck(glow,37+157*u,i*(4+37*u),5*Math.sin(10*u));
    }
  });
}
function mireheart(d:Brush){
  const {t,bone,at,pair,oval,b,l,cord,hook,fleck,gem}=d;
  const beat=pulseAt(d.phase,1,14)+.58*pulseAt(d.phase,2.04,19);
  for(let j=0;j<9;j++)at(0,0,j*.698,()=>{
    const surge=pulseAt(d.phase,1.7+.46*(j%3),6);
    const len=106+13*(j%3)+14*surge;
    hook(wood,28,28,0,86,23,len,-2+t*9);
    hook('#c78c50',10,45,1,85,23,len-6,4+t*9);
    hook(mire,10,44,1,74,-33,85+17*surge,-25-14*surge);
  });
  pair(s=>{
    cord(mire,9,-36,25,-68,91,37,126,101,72+t*s*9);
    hook(leaf,11,101,72+t*s*9,116,47,86,45);
    for(const [x,y] of [[-34,96],[-7,108],[22,114],[53,106+2*s*t]]){
      hook(bone,11,x,y,x+16,y-14,x+6,y-32);
    }
    b(mire,-55,2,-77,49,18,88,63,48,7,11);
    for(let j=0;j<3;j++)hook(leaf,10,-41+j*14,18,-4,42+j*9,52-j*20,48+j*7);
  });
  at(0,0,.08*t,()=>{
    oval(wine,-7,0,64,51);
    b(rose,-69,-6,-59,-47,-3,-50,7,-34,33,-45,61,-1,34,44,-6,38,-47,46);
    for(let j=0;j<3;j++){
      const y=-29+25*j;
      l(wine,4,-51,y,-21,y*.56,0,y+4,33,y*.45);
      hook('#ffc28e',6,-32,y,-6,y-20,16,y);
    }
    pair(()=>{oval(mire,39,23,16,13);fleck(soot,42,22,10-6*beat);fleck(leaf,44,18,4)});
    l(wine,6,-61,1,-16,8,-2,-4,29,2,51,-4);
    gem('#eb9b72',-4,0,13+2*t+12*beat);
  },1+.08*t-.17*beat,1+.08*t+.21*beat);
}
study('arena_boss_organ','Fixture','skeletal organ','rib galleries and flanking pipe banks',58,organ);
study('arena_boss_bass_pipe','Fixture','grave bass','three deep bronze pipes',26,d=>register(d,false));
study('arena_boss_treble_pipe','Fixture','grave treble','five silver flutes',25,d=>register(d,true));
study('arena_boss_crucible','Fixture','cinder crucible','piston bellows and open molten bowl',89,furnace);
study('arena_boss_mireheart','Fixture','pulsing mire heart','thorn roots and vented heart sac',79,mireheart);
