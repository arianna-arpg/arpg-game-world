import { Linework } from './linework.js';
import { Patina } from './patina.js';
import { Wild } from './wild.js';
import { Edges } from './edges.js';
import { Forge31 } from './forge31.js';
import { Refit } from './refit.js';
import * as Chimes from './materials';
export const Glimmer=(()=>{
const {sin,cos,PI,min,max}=Math,T=PI*2;
const clamp=x=>max(0,min(1,x)),smooth=x=>(x=clamp(x),x*x*(3-2*x));
const ink='#241b2a',deep='#150f1a',bone='#ffebbb',gold='#efaf4f',ice='#94f7ff';
const beats=[1.55,.95,.52],history=new WeakMap();
// In the waiting pose the guide turns its head. Align its gaze with
// the direction supplied by the game, which already points at the hero.
function facing(id,a){
 if(!id.endsWith('_wait'))return a;
 return a+(id.includes('_fox_')?1.65:id.includes('_moth_')?.58:-1.52)
}
const matches=id=>/^(guide_(fox|moth|owlet)_|guide_(wayside_stone|mote_ring)$|glimmer_trove_bloom$|font_shard_|geode_(heart|prong)_)/.test(id);
function draw(c,id,phase,time=0,m={}){
 const old=phase===3&&Refit&&id.startsWith('font_shard_ley_');
 if(!old&&phase===3&&Forge31?.paint(c,id,time,m))return;
 const {dot,oval,line,shape,grad,arc,flake,wash,alpha,at}=old?Refit.tools(c):Edges.tools(c);
 const fine=phase===3,n=Wild.rand(487),p=time*T,u=sin(.72*p),[group,k,state,rank,answer]=id.split('_');
 const band=(w,...s)=>grad(-w,0,w,0,...s);
 const brass=band(29,'#783725','#de8238','#ffdf87','#bb6831','#6a352a');


 function path(data,f,s=ink,w=1.8){
  const q=new Path2D(data);
  if(f){c.fillStyle=f;c.fill(q)}if(s&&Linework)Linework.stroke(c,f,s,old?w*.56:w,q);else if(s){c.lineWidth=old?w*.56:w;c.strokeStyle=s;c.stroke(q)}
 }
 function pair(draw){for(const side of [-1,1])at(0,0,0,()=>{c.scale(side,1);draw(side)})}
 function pin(x,y,r=1.85){dot(x,y,r,gold,ink,1.24);dot(x-.5,y-.6,r*.46,bone)}
 function shine(x,y,r,col=bone){
  wash(x,y,2.2*r,2*r,col+'8f');
  shape([x-r,y,x-1,y-1,x,y-r*1.35,x+1,y-1,x+r,y,x+1,y+1,x,y+1.4*r,x-1,y+1],col)
 }
 function gem(x,y,r,col){
  shape([x,y-r*1.45,x+r,y,x,y+1.45*r,x-r,y],col,ink,1.45);
  shape([x-r*.75,y,x,y-r,x,y+.2],bone)
 }
 function shadow(x,y,w,h){
  wash(x+5,y+5,w*1.6,h*1.7,'#19112788');
  oval(x+4,y+4,w,h,'#22162a65')
 }
 function mirror(f){for(const s of [-1,1]){c.save();c.scale(1,s);f(s);c.restore()}}
 function glow(x,y,r,col){wash(x,y,r,r,col+'85')}
 function dust(col,x,y,w,h,count){
  if(!fine)return;
  for(let i=0;i<count;i++){
   const a=(i*.61+time*.43)%1,X=x+cos(i*7.32+a)*w,Y=y+(1-a*2)*h;
   alpha(sin(a*PI),()=>{if(i%3)dot(X,Y,1.4,col);else shine(X,Y,3,col)})
  }
 }
 // Positive x follows the same heading as the travelling guide.
 const bound=state==='bound',wait=state==='wait',fox=k==='fox',moth=k==='moth';
 if(group==='guide'&&['fox','moth','owlet'].includes(k)){
  const col=fox?ice:moth?'#e0a1ff':'#ffe395',bob=sin(1.5*p),stretch=bound?1:0;
  shadow(0,4+stretch*8,31,stretch?10:17);
  glow(-4,0,45,col);
  if(bound){
   for(let j=-1;j<=1;j++)arc(-66+8*j,j*12,-49,j*13+u*6,-18,j*9,col+'98',1.5);
   dust(col,-44,0,22,19,12)
  }
  at(0,bound?-5+3*bob:1.4*u,wait?(moth?-.58:0)+.13*sin(.44*p):0,()=>{
   if(fox){
    const russet=grad(-6,-17,1,19,'#ffdc8e','#ef9543','#ba5031','#793339');
    mirror(s=>{
     at(-11,4,-.3+.14*u+(bound?.2:.03),()=>{
      if(!bound)c.rotate(-.48);
      const tip=bound?-48:-38;
      glow(tip,0,17,col);
      path('M4 2 Q-12 -12 -25 -5 Q-33 -3 '+tip+' -8 Q-34 18 -16 13 Q-2 12 4 2Z',russet,ink,2.2);
      path('M-28 -4 Q-33 -3 '+tip+' -8 Q-35 13 -23 13 L-27 8 -19 8 -25 4 -20 1Z',grad(tip,0,-18,0,'#48c6ed',ice,'#fff5d2'),ink,1.4);
      if(fine)line(bone,1.45,-23,-2,-14,-3,-9,-2)
     });
     at(bound?13:6,11,bound?-.28:.02,()=>{
      path('M-12 -5 Q0 -7 10 0 L19 1 Q23 5 18 7 L2 8 -10 3Z',russet);
      oval(16,4,5,3.7,'#502835',ink,1.4)
     })
    });
    oval(-3,0,bound?26:22,15,russet,ink,2.3);
    mirror(()=>path('M17 -3 Q16 17 1 21 L3 16 -5 17 -1 12 -9 9 Q1 9 5 0Z','#fff1c8',ink,1.4));
    at(bound?25:19,0,wait?-1.65-.14*u:.05*u,()=>{
     mirror(()=>{
      at(-4,10,(wait?.24:0)+.07*u,()=>{
       path('M6 2 Q-1 14 -17 16 L-11 -4Z','#9d402f',ink,2.35);
       shape([-14,13,-8,0,0,3],ink);if(fine)line('#ffdf9c',1.8,-12,11,-5,5,-5,9)
      })
     });
     path('M-14 0 Q-13 -14 -3 -16 L-6 -20 6 -16 14 -9 22 0 14 9 6 16 -6 20 -3 16 Q-13 14 -14 0Z',russet,ink,2.3);
     mirror(()=>{
      shape([20,0,15,9,2,16,-5,18,0,12,-6,11,5,7,8,3],'#ffefc9');
      oval(7,7,3.8,3.2,ink);dot(8,6,1.45,ice)
     });
     shape([17,-4,23,0,17,4],deep,ink,1.4);
     if(fine){gem(-2,0,3.9,ice);line(bone,1.4,4,0,12,0)}
    })
   }else if(moth){
    mirror(()=>{
     at(-2,1,.1*sin(p*1.5),()=>{
      c.scale(1,bound?.79+.24*cos(2.3*p):wait?.88+.08*u:.58+.045*u);
      path('M6 0 Q-15 55 -35 33 Q-44 30 -52 44 Q-53 30 -39 25 Q-40 8 -12 3Z',grad(0,8,-38,35,'#cefcae','#45b1a0','#64569c'),ink,2.2);
      arc(-9,5,-22,35,-46,34,'#e4ffc8',2);
      path('M-11 5 C-12 23 -9 44 30 50 Q44 53 38 39 Q31 10 10 1Z',grad(2,5,17,47,'#44878a','#b8f6d4','#78c9ac','#336373'),ink,2.3);
      if(fine){
       for(const x of [-2,14,29])arc(3,6,x*.94,18,x,36+x*.36,'#337b808e',1.28);
       path('M-7 24 Q-4 39 29 47 L35 46 32 42 Q3 36 -7 24Z','#3c385b',null);
       for(const x of [8,17,27])dot(x,35+.32*x,1.7,bone)
      }
      oval(19,26,7.1,8.6,'#413859',ink,1.4,-.45);oval(20,25,4.6,5.8,col,null,0,-.4);
      dot(19,24,2.4,'#fff6d9');gem(-23,20,5,col)
     });
     const y=18+4*u;
     arc(11,0,23,1,30,y,ink,2.4);
     path('M21 6 Q31 3 34 19 Q23 16 21 6Z','#b8f6d4',ink,1.35)
    });
    oval(-11,0,19,7,'#53466f',ink,2);
    for(let i=0;i<3;i++)arc(-9-i*6,-6,-5-i*6,0,-9-i*6,6,col,1.7);
    glow(-26,0,19,col);dot(-25,0,5.6,col,ink,1.6);shine(-26,0,4,'#fff7ec');
    path('M-11 0 L-6 -5 -9 -9 4 -8 9 -5 9 5 4 8 -9 9 -6 5Z','#e7ffcb');
    oval(12,0,7,7,'#77c9ab',ink,1.8);mirror(()=>dot(14,5,3.6,ink))
   }else{
    const dusk=grad(-20,-22,20,14,'#55547f','#a2add8','#e8eefc');
    mirror(()=>{
     path('M-6 0 L-31 14 -34 4 -31 0Z',dusk);
     if(bound)at(0,0,.26*bob,()=>{
      c.scale(1,.83+.18*cos(p*1.83));
      path('M10 3 Q19 31 -10 55 L-12 48 -22 51 -21 42 -30 41 -27 32 -35 28 Q-27 10 -10 4Z',dusk,ink,2.3);
      for(let j=0;j<4;j++)arc(-9-6*j,49-j*7,-4-3*j,33,-3,19,'#545278',1.45);
      path('M8 6 Q9 21 -9 35 L-9 29 -16 30 -16 24 -23 23 -15 10Z','#edf3ff')
     })
    });
    oval(-4,0,24,20,dusk,ink,2.2);
    mirror(()=>{
     if(!bound)path('M1 10 Q-15 4 -28 16 Q-4 31 9 16Z','#7477a1');
     if(fine)for(let j=0;j<3;j++)arc(-21+j*5,7,-18+j*5,10,-21+j*5,13,'#e8eefc',1.8);
     if(!bound)oval(10,14,5,4,gold,ink,1.5)
    });
    at(bound?13:8,0,-PI/2+(wait?1.52:.08*u),()=>{
     path('M-20 4 Q-25 -7 -25 -21 L-12 -15 Q0 -21 12 -15 L25 -21 Q25 -7 20 4 Q16 20 0 21 Q-16 20 -20 4Z',dusk,ink,2.25);
     pair(()=>{
      path('M0 1 Q-8 -13 -21 -8 Q-23 13 0 17Z','#fff9e9','#717296',1.4);
      dot(-10,3,7.9,ink);dot(-10,3,6.1,gold);dot(-9,3,4.3,deep);dot(-8,1,1.9,bone);
      if(fine)line('#fff7e6',2,-4,-4,-10,-9,-18,-11)
     });
     shape([-4,6,0,3,4,6,0,12],gold,ink,1.2);shine(0,-10,4,col)
    })
   }
   if(fine&&!bound)dust(col,-6,0,37,26,6)
  });
  return
 }

 if(k==='wayside'){
  shadow(0,4,40,28);
  shape([-37,8,-31,-21,0,-34,29,-21,36,5,23,27,-12,31],band(27,'#a69a79','#74685a','#484450'),ink,2.2);
  shape([-37,8,-31,-21,0,-34,29,-21,30,-3,17,13,-13,18],grad(-18,-26,17,14,'#c2bb94','#788584'),ink,1.75);
  if(fine){
   line('#e9deaf',1.8,-34,5,-29,-19,-5,-30);line(ink,1.7,-13,18,-9,23,-8,30);
   for(let i=0;i<25;i++){
    const a=2.4+i*.12,x=30*cos(a),y=24*sin(a),r=3+3*n();
    dot(x,y,r,'#435737');dot(x,y-2,r*.83,i%2?'#729035':'#9ab649')
   }
  }
  at(3,-5,0,()=>{
   path('M-16 0 L-6 -4 0 -18 5 -5 17 0 5 4 0 15 -4 4Z','#375263',ink,1.4);
   shine(0,0,8+u,ice)
  });
  return
 }
 if(k==='mote'||group==='glimmer'){
  const ring=k==='mote',col=ring?ice:'#ffdd7a';
  if(!ring){
   shadow(0,0,37,24);
   for(let j=0;j<24;j++)at(32*cos(j*T/24),24*sin(j*T/24),j*T/24,()=>{
    flake(0,0,14+n()*8,10+n()*6,'#58412d',n);
    if(fine)path('M-3 3 Q1 -10 14 -4 Q6 4 -3 3Z',j%2?'#789639':'#abc459',ink,1.15)
   });
   oval(0,0,29,21,deep,'#9d6836',2.5);
   for(let j=0;j<12;j++){
    const x=n()*36-18,y=n()*17-5;oval(x,y,6,4,brass,ink,1.35,-.33);arc(x-4,y,x,y-4,x+4,y-2,bone,1.4)
   }
   gem(6,-4,9,'#47c6b2');shine(2,-10,4+u,bone);dust(col,0,-9,20,22,11)
  }
  for(let i=0;i<16;i++){
   const a=i*T/16+p*.08,x=cos(a)*42,y=sin(a)*36,w=1.1+.65*cos(a*3-p*.6);
   if(ring&&cos(a)>.78)continue;
   glow(x,y,8,col);dot(x,y,w+.7,ink+'9c');dot(x,y,w,col);
   if(fine&&i%4===0)shine(x,y,3.6,col)
  }
  if(ring){
   glow(28,0,30,col);
   for(let j=0;j<3;j++)at(9+14*j+u*3,0,0,()=>{
    shape([-6,-10,9,0,-6,10,-1,0],j===2?'#ffffeb':col,ink,1.5)
   });
   shine(-4,0,7+u,col)
  }
  return
 }

 // The cut, edge colour and mineral bed belong to the stone throughout
 // its cycle. Light and broken outlines carry the change of state.
 const font=group==='font',wild=state==='ley',rift=state==='void',astral=state==='aether',rime=state==='rime',sun=state==='topaz';
 const [rock,rim,dark,mid,light]={
  ley:['#554453','#ae9987','#50368c','#b894f6','#eadbff'],
  void:['#38283e','#906379','#361459','#ba41ed','#f2adff'],
  aether:['#3b5165','#91bbcb','#245181','#65dffd','#e0feff'],
  amethyst:['#564c64','#a5919e','#602786','#c482ff','#f2c6ff'],
  rime:['#43576d','#a4cbdf','#226499','#6ce2ff','#d8fbff'],
  topaz:['#675045','#d29d64','#a94a24','#ffbe4e','#fff0a6']
 }[state],core=rift?'#ff7ca8':font?'#ffe691':light;
 if(fine){
  Patina.foot(c,state,rime?'frost':rift?'ash':sun?'shell':wild?'heath':astral?'dawn':'crypt',0,10,font?40:33);
  // Give the three deposits different fracture directions, held through every note.
  if(!font)Patina.plate(c,0,5,32,Wild.seed(state.length,32),({n,stroke,chip})=>{
   for(let j=0;j<5;j++){
    const sign=j%2?-1:1,X=sign*(15+n()*13),Y=n()*11,L=8+n()*7;
    if(rime)stroke('#b2e8f2bd',1.3,X,Y,X+L*sign,Y-8,X+L*sign+2,Y-16);
    else if(sun)stroke('#643627ad',1.3,X,Y,X+sign*L,Y+2,X+sign*L*1.5,Y+6);
    else chip(X+sign*3,Y,3+n()*4,rock)
   }
  })
 }
 const rockFace=grad(-20,-21,16,20,rim,rock,ink);
 function cut(x,y,a,h,w,vivid=1){
  at(x,y,a,()=>{
   const H=-h,shoulder=H+min(w*1.15,h*.4),tip=(rime||rift?.52:0)*w,b=sun||astral?.62*w:0;
   const lit=Wild.mix(rock,mid,vivid),lo=Wild.mix(ink,dark,vivid),hi=Wild.mix(rim,light,vivid);
   shape([-w*.66,1,-w,shoulder,tip-b,H,tip+b,H,w,shoulder,.76*w,0],grad(-w,0,w,-h,lo,lit,hi),ink,1.86);
   shape([.74*w,-1,w-.75,shoulder,tip+b,H+1,1,shoulder+3,-w*.12,0],lo);
   shape([-w+.8,shoulder,tip-b,H+1,tip+b,H+1,1,shoulder+3],hi);
   if(fine){
    line(hi,1.35,-.54*w,-4,-w+1.5,shoulder+2);
    line(lit,1,1,shoulder+3,w-1,shoulder);
    if(w>8)line(hi,1.1,-.15*w,H*.38,.3,shoulder+4)
   }
  })
 }
 function scree(y,width){
  shadow(0,y-1,width,18);
  const N=fine?16:7;
  for(let j=0;j<N;j++){
   const a=n()*T,x=(.7+n()*.48)*width*cos(a),Y=y+16*sin(a),r=2+n()*6;
   flake(x+1,Y+2,r*1.7,r*1.2,ink,n);flake(x,Y,r*1.6,r,rock,n);
   if(fine)line(rim,1.35,x-r*.5,Y,x,Y-r*.4,x+r*.4,Y-r*.26)
  }
 }
 if(font){
  const spent=rank==='spent',broken=rank==='shattered',gone=m.drain??(spent||broken?1:0),split=m.split??(broken?1:0),v=1-gone;
  scree(21,37);
  function socket(){
   oval(0,21,32,16,rockFace,ink,2.3);
   oval(0,16,32,15,rock,rim,1.7);oval(0,16,24,11,deep,ink,2);
   for(let j=0;j<10;j++)at(29*cos(j*T/10),16+13*sin(j*T/10),j*T/10,()=>{
    shape([-6,-4,3,-6,7,2,3,6,-6,4],j%3?rock:rim,ink,1.25);
    if(fine)line(rim,1,-4,-2,2,-4)
   })
  }
  socket();
  if(wild)pair(()=>{
   path('M4 30 Q-22 48 -48 24 L-33 27 Q-39 21 -37 5 Q-26 18 -16 10 L-20 24Z','#6d432f');
   path('M-18 31 Q-37 36 -47 12 Q-27 10 -18 31Z','#648039',ink,1.45);
   line('#bbcf65',1.4,-42,16,-20,30);
   if(old){for(let j=0;j<3;j++)line('#bbcf65',.72,-37+j*5,19+j*3,-34+j*5,15+j*3);path('M-15 24 Q-42 14 -29 1 Q-15 9 -15 24Z','#587846',ink,1);arc(-29,2,-24,14,-15,24,'#a8c369',.87)}
  });
  if(rift)pair(()=>path('M17 24 L33 14 38 -8 29 2 32 -16 20 -4 20 14Z',grad(26,-16,29,25,rim,ink,rock)));
  if(astral)pair(()=>{
   path('M-7 32 L-35 20 -41 7 -27 10 -20 22Z',brass);
   pin(-27,17)
  });
  const lift=v*(2+u*1.9);
  if(split<1)alpha(1-smooth(split*2.9),()=>at(0,-lift,0,()=>{
   glow(1,-12,44,Wild.mix(rock,mid,v));
   if(wild){
    cut(3,18,.54,43,10,v);cut(-5,17,-.57,39,10,v);cut(0,18,-.14,69,17,.16+.84*v);
    line(ink,3,-10,-32,1,-21,-5,-8,3,5);line(v>.1?core:rim,1.4,-10,-32,1,-21,-5,-8,3,5)
   }else if(rift){
    pair(s=>at(0,s*(v*3+2),0,()=>{
     const hue=Wild.mix('#965f9b',mid,v);
     path('M-3 16 L-21 5 -25 -16 -11 -46 -8 -23 -14 -9 -6 -10Z',grad(-22,0,-5,1,dark,hue,ink),ink,2.4);
     shape([-23,-16,-12,-41,-13,-21,-19,-9],Wild.mix(rim,light,v));
     if(fine){line(hue,1.6,-17,3,-18,-12,-11,-23);line('#cc8bb6',1.3,-23,-16,-12,-42,-10,-24)}
    }));
   }else{
    cut(0,18,0,65,15,.14+.86*v);
    shape([-10,-44,0,-57,10,-44,0,-37],brass,ink,1.6);
    at(0,-12,-.55,()=>{
     oval(0,0,34,13,null,ink,4.6);oval(0,0,34,13,null,gold,2.35);
     pin(34,0,3.1);pin(-34,0,3.1)
    })
   }
   if(v>.2)gem(wild?-4:0,-13,rift?9:7,core);
   else at(wild?-4:0,-13,0,()=>shape([0,-10,6,0,0,10,-6,0],deep,rim,1.45));
   if(v)alpha(v,()=>{
    glow(0,-14,21,core);shine(wild?-5:0,-15,4+u,'#fffdde');
    dust(core,0,-12,27,33,8)
   })
  }));
  if(split>0){
   for(let i=0;i<5;i++)cut(-13+i*6,17,.38*(i-2),13+(i*11)%15,5,.32);
   for(let j=0;j<9;j++){
    const a=j*2.4,h=10+12*n(),r=(35+n()*19)*split;
    const X=r*cos(a),Y=12+.58*r*sin(a),angle=a+split*2;
    oval(X+sin(angle)*h*.45+1,Y-cos(angle)*h*.45+3,11,6,'#1b102c79',null,0,angle+PI/2);
    cut(X,Y-34*sin(PI*split),angle,h,4+n()*3,.55)
   }
  }
  if(wild)pair(s=>{
   path('M-2 25 Q-22 18 -21 -9 Q-11 9 3 9 L-6 12 9 23Z',s>0?'#805133':'#ae7742',ink,1.5);
   if(fine)arc(-17,4,-16,15,-1,21,'#ecc175',1.3)
  });
  else pair(()=>shape([-1,28,-19,24,-21,4,-12,14,0,17],astral?brass:rockFace,ink,1.7));
  if(!broken)for(let j=0;j<3;j++){
   const a=j*T/3+time*1.73;
   at(v*39*cos(a)+gone*(j-1)*17,v*(-11+26*sin(a))+gone*(34+j%2*4),v*a+gone*1.3,()=>{
    gem(0,0,4.5,v>.3?core:rock);if(v>.5)glow(0,0,10,core)
   })
  }
  return
 }

 if(k==='prong'){
  const count=+rank,lit=answer==='lit',pulse=m.pulse??(.5+.5*cos(p/beats[count-1]));
  const v=m.lit??(lit?1:0),strength=v+(1-v)*pulse**3,y=13-count*6;
  scree(20,29);
  if(!lit)alpha(.25+.6*strength,()=>{
   for(const dir of [-1,1])at(0,0,0,()=>{
    c.scale(dir,1);
    arc(27,6,38+6*pulse,11,34+6*pulse,22,light,1.45);
    arc(34+6*pulse,22,32,32,17,34,light,1.45)
   })
  });
  shape([-27,23,-22,9,-9,3,17,4,28,18,15,30,-9,32],rockFace,ink,2);
  if(rime){cut(-13,16,-.82,25,6,.5);cut(13,17,.48,32,6,.7)}
  else if(sun){cut(11,16,.48,26,9,.8);cut(-12,17,-.41,22,7,.65)}
  else for(let j=-1;j<=1;j+=2)cut(j*13,18,.95*j,19,8,.75);
  const w=22-count*3,h=39+count*4;
  cut(0,y,0,h,w,.3+.7*strength);
  if(fine){
   // Keep each note's height and collars legible, even between pulses.
   if(rime){
    line('#e9faff',1.02,4,y-h*.75,1,y-h*.62,7,y-h*.54,4,y-h*.41);
    line('#3888b589',.92,-w*.8,y-h*.44,0,y-h*.51,6,y-h*.49)
   }else if(sun){
    for(let i=0;i<3;i++)arc(-w*.66,y-h*.63+i*4,-1,y-h*.45+i*4,w*.62,y-h*.54+i*3,'#fff0a28c',1.34)
   }else{
    shape([-w*.7,y-h*.62,0,y-h*.8,1,y-h*.25,-w*.52,y-h*.32],'#e9b4ff38');
    line('#f6d6ff91',1,-w*.63,y-h*.59,-1,y-h*.78,.4,y-h*.32)
   }
  }
  for(let j=0;j<count;j++){
   const R=25-count*2+j*2,Y=y+8*j;
   shape([-R,Y-6,0,Y-2,R,Y-6,R+1,Y,0,Y+5,-R-1,Y],v>.5?brass:rockFace,ink,1.7);
   line(v>.5?light:rim,1.7,1-R,Y-4,0,Y-1,R-1,Y-4)
  }
  if(fine)pair(()=>pin(15,21,1.5));
  alpha(.14+.86*strength,()=>{
   glow(0,y-h*.58,31,mid);shine(-1,y-h*.55,4+4*strength,light);
   if(lit)dust(light,1,-19,20,25,7)
  });
  return
 }
 // The physical shell separates along seams oriented towards the three
 // satellites. Opening pushes the two pieces sideways around the vein.
 const open=m.open??(rank==='open'?1:0);
 shadow(0,2,41+12*open,32);
 if(open>0){
  oval(0,0,34+8*open,24,dark,ink,2);
  glow(0,0,45,mid)
 }
 pair(s=>at(15*open,-open*3,.3*open,()=>{
  const hull=rime?[0,-37,22,-30,35,-8,35,12,19,28,0,36]:
   sun?[0,-34,28,-20,37,4,26,24,0,34]:[0,-35,21,-31,26,-22,36,-17,39,5,31,13,27,26,0,35];
  shape([...hull,-3,14,4,3,-3,-18],rockFace,ink,2.2);
  shape([2,-31,19,-26,26,-16,10,-7,2,-14],s<0?rim:rock);
  shape([32,-13,32,3,20,21,11,12,14,-4],rock);
  if(fine){
   line(rim,1.7,4,-30,17,-26,21,-20);
   if(sun)for(let j=0;j<3;j++)arc(5,9+j*6,19,6+j*5,30,-6+j*6,'#cc854e',1.55);
   else if(rime)line('#bbeeff',1.2,12,-26,8,-15,16,-6,13,7,28,19);
   else for(let j=0;j<11;j++)flake(7+n()*19,n()*30-18,2+n()*4,2.5,j%3?rim:ink,n)
  }
  if(open>0)alpha(open,()=>{
   path('M1 -30 Q26 -5 0 31 L-6 8Z',dark,rim,1.9);
   for(let j=0;j<4;j++)cut(4,-12+j*10,-1.05,9+j*1.8,4,.8)
  })
 }));
 if(open<1)alpha(1-open,()=>{
  for(let j=0;j<3;j++)at(0,0,(m.angle??-PI/2)+j*T/3,()=>{
   for(const [w,col] of [[6,ink],[2.7,mid],[1,light]])line(col,w,0,0,13,-3,18,1,32,0)
  });
  glow(0,0,23,mid);gem(0,0,8,mid);shine(-2,-3,3.5+u,light)
 });
 if(open>0)alpha(open,()=>{
  for(const j of [-2,2,1,-1,0]){
   const a=j*(rime?.54:sun?.26:.38),h=(rime?63:sun?54:58)-Math.abs(j)*(rime?10:8);
   cut(j*5,18,a,h*open,(rime?7:sun?11:9)*open)
  }
  glow(0,-6,33,mid);shine(-4,-13,6+u,light);dust(light,1,-2,35,37,10)
 })
}
function transition(c,from,to,t,x,m={}){
 if(x>=1||!from||from===to)return draw(c,to,3,t,m);
 const q=smooth(x);
 if(to.endsWith('_ready'))return draw(c,to,3,t);
 if(to.startsWith('font_')){
  const shatter=to.endsWith('_shattered');
  draw(c,to,3,t,{drain:q,split:shatter?q:0});

  const {wash,oval,alpha}=Edges.tools(c);
  alpha(sin(PI*x),()=>{
   const glow=to.includes('_void_')?'#ffa6dd':'#ffed99';
   wash(0,-7,48,59,glow+'de');
   oval(0,14,14+x*40,8+x*20,null,glow,2)
  })
 }else if(to.startsWith('geode_')){
  const lit=to.endsWith('_lit'),open=to.endsWith('_open');
  draw(c,to,3,t,{...m,lit:lit?q:1-q,open:open?q:1-q});
  const {oval,alpha}=Edges.tools(c);
  alpha(sin(PI*x),()=>oval(0,1,20+36*x,17+26*x,null,open||lit?'#fff5b1':'#fb7470',2))
 }else draw(c,to,3,t)
}
function world(c,d,t,scene){
 const id=d.kind,guide=id.startsWith('guide_'),heart=id.startsWith('geode_heart_'),scale=d.radius/(guide?36:33);
 let h=history.get(d);
 if(h?.id!==id){h={id,prior:h?.id,since:t};history.set(d,h)}
 c.save();c.translate(d.pos.x,d.pos.y);c.scale(scale,scale);
 if(guide)c.rotate(facing(id,d.rot||0));
 else if(heart)c.rotate((d.rot||0)+PI/2);
 let pulse;
 if(scene&&id.startsWith('geode_prong_')){
  const gc=scene.fieldCurios?.find(site=>site.geodeChime?.prongs.includes(d))?.geodeChime;
  if(gc){
   pulse=Chimes.noteLight(gc.cue,gc.order[+id.split('_')[3]-1],scene.time)
  }
 }
 if(pulse!=null)draw(c,id.replace(/_lit$/,'_unlit'),3,t,{pulse,lit:pulse});
 else transition(c,h.prior,id,t,(t-h.since)/.49,{pulse});
 c.restore()
}
return {draw,world,matches,transition,facing}
})();
