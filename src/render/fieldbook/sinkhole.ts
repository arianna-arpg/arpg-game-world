import {study} from './passFourteen';
import {footfall,pulseAt,swimLine,swayAt} from './livingMotion';
import type {Brush} from './portraitInk';
import {lamp} from './evensong';

const mint='#b4f6e8',slate='#555a78',pale='#aab3cc',ink='#242538',ice='#8cdde4';
function delver(d:Brush){
  const {t,glow,at,pair,oval,p,l,cord,fleck,halo}=d;
  const sea='#479894',pack='#805b3e';
  const scan=.64*pulseAt(d.phase,1.85,3)-.55*pulseAt(d.phase,4.75,4);
  const lift=pulseAt(d.phase,2.47,4);
  pair(s=>{
    oval(pack,-34,20,36,13,.25);
    const x=34+5*s*t+(s>0?21:-9)*lift;
    cord(sea,21,-21,39,2,53,x,58);
    oval('#75c6b9',-5,39,28,22,.27);
    oval(pack,x,58,12);
  });
  p(pack,-92,-38,-28,-40,-22,41,-90,39);
  p('#bc9260',-84,-30,-46,-32,-42,31,-84,30);
  l(sea,12,-65,-36,-66,36);
  for(const j of [-1,1])l('#593d32',5,-90,j*26,-30,j*26);
  at(0,0,scan,()=>{
    oval('#e8b687',31,0,29,31);pair(()=>fleck(ink,49,11,4));
    oval(slate,10,0,41,39);
    oval('#94acb6',7,0,37,38);
    l('#ccdde0',6,-23,0,42,0);
    if(d.phase!==undefined){
      const c=d.c,beam=c.createLinearGradient(43,0,169,0);
      beam.addColorStop(0,'#fff7bda8');beam.addColorStop(1,'#fff0a000');
      c.fillStyle=beam;c.beginPath();c.moveTo(43,-5);c.lineTo(170,-36);
      c.lineTo(170,36);c.lineTo(43,5);c.fill();
    }
    fleck('#fff6bc',43,0,10);halo(glow,43,0,21+12*lift);
  });
  at(36+5*t+21*lift,59,.24*t+.38*swayAt(d.phase,1.56),()=>lamp(d,32,0,'#ffbe66',1.05));
}
function crawl(d:Brush){
  const {t,bone,pair,oval,b,cord,hook,fleck}=d;
  const beat=d.phase??d.stride;
  pair(s=>{
    for(let j=-1;j<=1;j++){
      const step=d.stride===undefined?undefined:footfall(d.stride,s,j+1,.32);
      const x=36*j+(step?23*step.reach:d.phase===undefined?t*s*(j===0?-9:9):0);
      const lift=step?18*step.lift:10*pulseAt(d.phase,2+s+j*.6,6);
      cord(slate,8,25*j,16,x,56-lift*.54,x+j*29,79-lift);
      hook(mint,5,x+j*29,79-lift,x+j*30,92-lift,x+j*36+12,93-lift);
    }
    const rake=15*pulseAt(beat,2.4+s*.67,5);
    cord(pale,11,28,18,71,40,89+rake,27+6*t);
    hook(bone,9,87+rake,30+6*t,101+rake,18,91+rake,4+4*t+rake);
  });
  oval(slate,-23,0,60,52);
  for(let j=0;j<3;j++){
    const flex=swayAt(beat,(2-j)*.83);
    const x=-66+j*27+6*flex,h=31+8*j-7*flex;
    b(j===1?'#889bb9':pale,x-22,0,x,-h,x+27,-h,x+3,0,x+27,h,x,h);
  }
  oval(pale,33,0,36,34);
  pair(()=>{
    fleck(ink,46,22,10);fleck(mint,50,22,5);
    if(beat!==undefined)d.halo(mint,50,22,18*pulseAt(beat,3.3,4));
  });
}
function lurking(d:Brush){
  const {t,bone,at,pair,p,b,hook,fleck}=d;
  const beat=d.stride??d.phase;
  const line=(x:number)=>swimLine(beat,48-x,248,d.stride===undefined?38:79);
  // The tail curls back on itself. Bend both edges and the pale stripe
  // at the same longitudinal stations, leaving the jaws free to open.
  at(-46,0,beat===undefined?t*.22:0,()=>{
    const y=(x:number)=>line(x-46).y;
    b(slate,29,-29+y(29),-32,-25+y(-32),-112,18+y(-112),-154,-32+y(-154),
      -130,45+y(-130),-59,41+y(-59),-12,20+y(-12),22,23+y(22));
    hook(pale,9,-4,-11+y(-4),-54,-4+y(-54),-86,13+y(-86));
  });
  pair(s=>{
    const paddle=beat===undefined?0:.21*swayAt(beat,.5+s*.62);
    at(0,s*line(0).y,paddle+s*line(0).turn,()=>{
      p(slate,18,10,-32,72+t*9,-46,52,-92,55,-34,5);
      hook(ice,5,-4,30,-41,38,-65,45);
    });
  });
  b(slate,-80,4+line(-80).y,-14,-58+line(-14).y,62,-50,100,-30,100,32,51,49,-8,59+line(-8).y);
  pair(s=>{
    hook(pale,13,62,28,-6,28+s*line(-6).y,-69,3+s*line(-69).y);
    for(let j=0;j<3;j++){
      const x=52-j*19;
      fleck(mint,x,34+j+s*line(x).y,4-j*.6);
    }
  });
  const gape=10*pulseAt(d.phase,2.2,5)+3*swayAt(d.stride,1.6);
  p(ink,71,-31,95,-26,106+gape,0,96,30,70,31,81,0);
  for(let j=-2;j<=2;j++)hook(bone,5,78-2*j*j,12*j,83,12*j,90+t*6+.5*gape,10*j-3);
  hook(pale,10,96,-26,112+gape,0,95,29);
}
function seer(d:Brush){
  const {t,bone,at,pair,e,oval,p,hook}=d;
  pair(s=>{
    for(let i=0;i<4;i++){
      const x=-136+i*21,y=18+i*19;
      const tail=swayAt(d.phase,i*.77+.57*s+1.4);
      const root=swayAt(d.phase,i*.77+.57*s);
      hook(i%2?ice:mint,18,-10,10,-63+i*8,31+18*root,x+s*t*9+9*root,y+s*t*14+21*tail);
    }
    hook(slate,8,12,11,-58,64,-68,94+8*t);
    hook(pale,16,2,22,-19,61,3,77);
  });
  oval(slate,-17,0,56,53);
  pair(()=>{p(pale,-31,8,-66,29,-15,47,20,29,3,12);p(ice,-66,29,-24,19,-15,47)});
  at(27+8*t,0,.12*t,()=>{
    oval('#7484a6',0,0,51,48);
    const look=8*Math.tanh(3*swayAt(d.phase,1.22));
    const blink=pulseAt(d.phase,4.25,36);
    e(ink,15,0,36,39);
    at(0,0,0,()=>{
      e(mint,24,0,23,31);
      e(ink,27,look,7+3*t,23,-.12);e('#fffcd7',33,look-11,4);
    },1,1-.94*blink);
    pair(()=>hook(bone,10,27,34,53,34,70,20));
  });
}
function brute(d:Brush){
  const {t,bone,at,pair,oval,p,b,l,cord,hook,fleck}=d;
  const beat=d.phase??d.stride,brace=pulseAt(d.phase,3.54,3);
  pair(s=>{
    const step=d.stride===undefined?undefined:footfall(d.stride,s,0);
    const roll=step?-step.reach*15:14*brace;
    const x=49+19*s*t+roll,y=75+16*brace+7*s*swayAt(d.stride,.3);
    oval(slate,step?-46+32*step.reach:-50,step?46-9*step.lift:34,34,18,.38);
    cord(slate,36,-16,32,-38+roll,75,x,y-1);
    at(roll,10*brace,.11*s*swayAt(beat,.43),()=>{
      oval(pale,-28,55,44,32,.56);
      for(let i=0;i<3;i++){
        const u=-51-i*13,v=89-8*i;
        p(i===1?mint:ice,-26-i*13,45,-35-i*12,73,u,v);
        const frost=pulseAt(beat,3.54-.48*i+.24*s,13);
        if(frost>.01){
          d.halo(ice,u,v,27*frost);d.e('#efffff',u,v,2*frost,10*frost,.49);
        }
      }
    });
    oval('#7c819e',x,y,34,27);
    for(let i=-1;i<=1;i++)hook(bone,11,x+16,y-3+13*i,x+37,y-3+15*i,x+43,y-10+13*i);
  });
  b('#8189a8',-93,0,-68,-52,9,-49,43,0,15,44,-68,55);
  for(let i=-1;i<=1;i++)p(ice,-80+i*i*11,24*i,-58,24*i-11,-33,24*i+7);
  at(31+t*8+14*brace,6*swayAt(beat,.61),.14*t,()=>{
    p(pale,-33,4,-25,-34,20,-43,48,-21,51,28,18,38,-23,34);
    pair(()=>{
      p(slate,-13,22,25,30,42,13,13,11);
      fleck(mint,25,18,6);
      hook(bone,11,33,28,64,45,72,19);
    });
    p(ink,26,0,46,-8,51,0,46,8);
    l(slate,5,-5,-7,16,1,-3,9);
  });
}
study('descent_delver','Upright','the Delver','brass pack, miner’s lamp and teal coat',15,delver);
study('depthkin_crawler','Arthropod','cave crawler','pale plates and hooked legs',16,crawl);
study('depthkin_lurker','Beast','blind lurker','curled tail and pin teeth',22,lurking);
study('depthkin_seer','Spirit','cave oracle','opal pupil and streaming cilia',19,seer);
study('depthkin_brute','Upright','cavern brute','crystal shoulders and open tusks',29,brute);
