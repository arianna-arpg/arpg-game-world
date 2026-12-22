import {study} from './passSeven';
import type {Brush} from './portraitInk';
import {footfall,processionStep,pulseAt,swayAt} from './livingMotion';

const linen='#f1d397',sun='#e79d31',sand='#b88243',umber='#73442d',silk='#fff2ca',glass='#a4cfcc',ice='#e6fffb',teal='#4a8085';
function veil(d:Brush,double=false,khan=false){
  const {c,t,dark,gold,glow,at,pair,oval,ring,p,b,l,cord,hook,fleck,gem}=d;
  // The independent Heat Double keeps its own, already established rhythm.
  const phase=double?d.phase:d.stride??d.phase;
  const shimmer=double?pulseAt(phase,2.94,5):0;
  const dance=!double&&!khan;
  const turn=dance?.19*swayAt(d.phase,.6)+.21*swayAt(d.stride,.5):0;
  const spread=khan?1.26:1;
  const figure=()=>{
    if(!double)processionStep(d,umber,khan?40:36);
    for(const i of [-1,0,1]){
      const wave=swayAt(phase,i*.8);
      hook(i?linen:silk,i?13:24,-26,16*i,-77,i*51+t*16+22*wave,-126+14*wave,46*i-17*t+23*swayAt(phase,1.57+i*.8));
    }
    pair(s=>{
      const hem=double?0:12*s*swayAt(d.stride,.65);
      b(khan?sand:linen,26,1,-1,36,-39,46,-99,22+hem,-59,1);
      hook(silk,7,7,26,-44,35,-86,19+hem);
      const feint=pulseAt(double?phase:d.phase,2.6+1.05*s,5);
      const step=s*swayAt(d.stride,1.45);
      const x=34+s*(17+t*18)+18*feint+13*step,y=49-s*5+12*feint-6*step;
      cord(khan?sun:linen,18,-3,21,-20,58,x,y);
      oval(umber,x,y,12,10);
      at(x,y,s*(khan?.12:-.46)+t*.17+s*.49*feint+(khan?.14:.39)*step,()=>{
        cord(umber,7,-13,0,15,0);
        l(gold,5,9,-11,9,11);
        hook(silk,14,13,0,36,4,khan?84:60,khan?27:18);
        if(dance&&phase!==undefined){
          const u=pulseAt(phase,2.9+1.05*s,7);
          fleck(glow,52,14,.5+4*u);d.halo(glow,52,14,2+17*u);
        }
      });
    });
    oval(sand,0,0,41,30);
    if(khan){
      pair(s=>{
        const drift=swayAt(phase,s+.67);
        ring(gold,4,-19,30,54,38+5*drift,.4,-1.1,3);
        hook(glow,9,5,33,-46,82+9*drift,-102,56+t*8+18*swayAt(phase,s+1.42));
      });
      ring(sun,7,-29,0,49);
      pair(s=>{
        const lag=swayAt(phase,s*.9+1.1),x=31+13*lag,y=93+7*swayAt(phase,s*.9);
        cord(umber,5,-12,33,-29,88,x,y);gem(sun,x,y,16);
        hook(glow,11,x-14,y-5,97+9*lag,83,96,38+t*15+12*lag);
        if(phase!==undefined)d.halo('#fff3ab',x,y,9+23*pulseAt(phase,2.6+s*1.5,4));
      });
      p(umber,-80,-23,-36,0,-80,23,-65,0);
      gem(gold,-58,0,13);
    }
    b(khan?sun:linen,-31,-8,11,-41,52,-28,68,0,52,29,2,38);
    oval(dark,38,0,21,20);
    pair(()=>{fleck(glow,44,9,4);hook(silk,10,45,21,2,30,-6,-7)});
    if(!khan)l(sun,5,-16,3,7,17,29,22);
    else gem(ice,14,0,10);
  };
  if(phase!==undefined&&shimmer>.001){
    c.save();
    // Offset the complete mirage so both grips keep their knives.
    c.globalAlpha*=.29*shimmer;
    at(-15*shimmer,37*shimmer,.12*shimmer,figure);
    c.restore();
  }
  c.save();
  if(double)c.globalAlpha=.6-.23*shimmer;
  at(0,0,turn,figure,spread);
  c.restore();
  if(double||khan)pair(s=>{
    l(double?linen:gold,3,45,41,-27,61+t*s*10,-90,40);
    hook(silk,6,67,45,38,66,4,65+s*t*10);
  });
}
function salt(d:Brush){
  const {t,pair,e,oval,p,l,cord,fleck}=d;
  const {phase,stride}=d,beat=phase??stride;
  if(stride!==undefined)pair(s=>{
    const step=footfall(stride,s,0);
    const x=-27+36*step.reach,y=51-13*step.lift;
    p('#b59f87',x-26,y-14,x+17,y-13,x+29,y+9,x-20,y+14);
  });
  pair(s=>{
    const x=36+s*t*13-(s>0?11:25)*s*swayAt(stride,-1.1);
    const y=62+10*pulseAt(phase,2+s,5);
    cord('#caba9d',27,-26,34,-3,75,x,y);
    oval(linen,x+6,y,20,16);
    p(silk,-31,26,-34,72,-4,53,11,20);
  });
  p('#d7c9a7',-78,-26,-38,-60,24,-47,54,3,18,53,-48,51,-80,24);
  for(const j of [-1,0,1]){
    const bristle=pulseAt(beat,2.6+j*.72,5);
    // Keep an inner edge on each lateral shard as its point fans out.
    const inner=j<0&&beat!==undefined?14:-18;
    p(silk,-22,j*29,-91-23*(1-Math.abs(j))-14*bristle,j*(54+18*bristle),-54,j*30+inner);
    l('#99876b',3,-51,34*j,-13,22*j+13,13,15*j);
  }
  const cant=swayAt(beat,1.25);
  d.at(6*cant,0,.18*cant,()=>{
    p(linen,-4,0,29,-33,61,-20,76,0,57,24,27,33);
    pair(()=>{e(umber,49,13,8);fleck(silk,51,13,5)});
  });
}
function stalk(d:Brush){
  const {t,pair,p,b,l,cord,hook,fleck}=d;
  const beat=d.phase??d.stride;
  pair(s=>{
    for(let j=-1;j<2;j++){
      const step=d.stride===undefined?undefined:footfall(d.stride,s,j+1,.16);
      const x=j*44+(step?19*step.reach:s*t*12),y=62-15*(step?.lift??0);
      cord(teal,7,28*j,19,x,y);
      hook(ice,14,x,y-3,x+37*j+17,y+26,x+57*j+42,y-16);
    }
    d.at(0,0,-.29*pulseAt(d.phase,2+s*.38,5)+.09*s*swayAt(d.stride,1.2),()=>{
      p(glass,29,7,-31,42,-96,74,-74,17);
      p(ice,1,8,-86,64,-44,18);
    });
    hook(ice,12,60,20,112,57,113,6+t*s*9+23*pulseAt(beat,3.25,5));
  });
  b(glass,-110,0,-26,-64,56,-32,89,0,53,31,-21,61);
  p(teal,-91,0,5,-29,41,1,-8,33);p(ice,-91,0,10,-22,35,0);
  if(beat!==undefined){
    const x=-23+34*swayAt(beat,1.1),w=9+.11*(x+23);
    l('#e6fdff',4,x,-w,x+14,0,x,w);
  }
  pair(()=>{fleck(ice,59,19,9);l(teal,3,23,0,55,17)});
}
function wind(d:Brush){
  const {t,gold,glow,at,pair,oval,ring,hook,fleck}=d;
  // Offset the coils so the narrow end trails the broad mouth.
  const spin=d.phase??0;
  for(let j=0;j<5;j++){
    const curl=d.phase===undefined?Math.sin(j+t):Math.sin(spin-.84*j);
    at(42-32*j,(d.phase===undefined?12:12+2.5*j)*curl,.24*curl,()=>{
      const r=79-j*14,a=j*2.6+t*.7+(j<3?2:3)*spin;
      ring(umber,13-j,0,0,r*.43,r,0,a,a+5.2);
      ring(linen,11-j,1,-1,r*.43,r,0,a,a+5.2);
      fleck(gold,Math.cos(a)*r*.43,Math.sin(a)*r,8-j);
    });
  }
  oval(umber,48,0,20,29);
  pair(()=>{fleck(glow,54,12,6);hook(sun,9,69,15,66,41,21,30)});
}
function priest(d:Brush){
  const {t,gold,glow,at,pair,oval,ring,p,b,l,cord,hook,fleck}=d;
  const beat=d.stride??d.phase;
  processionStep(d,umber,41);
  const hem=12*swayAt(d.stride,.87);
  b(sand,34,0,-10,44,-94,36+hem,-119,-31+hem,-10,-47);
  for(let j=-1;j<=1;j++)hook(linen,8,-13,j*14,-78,j*13,-96,23*j+hem);
  pair(s=>{
    if(beat!==undefined){
      // The ribs share a hinge. The arc between their tips forms the silk.
      const open=pulseAt(d.phase,2.6+.53*s,1.45);
      const extent=d.phase===undefined?.48+.14*s*swayAt(beat,1.5):.25+.85*open;
      const x=23+14*open+16*s*swayAt(d.stride,1.5),y=51+7*open;
      cord(umber,17,-9,24,8,53,x,y);
      at(x,y,.46-.68*open+.18*s*t,()=>{
        for(let j=-3;j<=3;j++){
          const a=j*extent/3,b=(j+1)*extent/3;
          const u=66*Math.sin(a),v=66*Math.cos(a);
          if(j<3)p(j%2?sun:'#cc752d',0,0,u,v,66*Math.sin(b),66*Math.cos(b));
          l(linen,3,0,0,u,v);
        }
        ring(silk,3,0,0,60,60,0,Math.PI/2-extent,Math.PI/2+extent);
        fleck(gold,0,0,10);
      });
      return;
    }
    cord(umber,17,-9,24,8,53,26,51);
    at(25,50,t*.22*s,()=>{
      p(sun,0,0,-64,32,-40,52,4,64,47,49,63,25);
      for(let j=-3;j<=3;j++)l(linen,4,0,0,65*Math.sin(j*.35),59*Math.cos(j*.35));
      fleck(gold,0,0,10);
    });
  });
  oval(umber,23,0,38,29);oval(gold,34,0,25);ring(glow,3,34,0,19);
  pair(()=>{for(let i=0;i<3;i++)hook(glow,6,53,10*i,76,18*i,84+10*t,22*i)});
}
function dune(d:Brush,i=-1,end=false){
  const {t,dark,pair,oval,p,b,hook,fleck,gem}=d;
  const phase=d.stride??d.phase;
  const dig=pulseAt(phase,.8,4);
  if(i>=0)d.c.scale(1,1+.18*pulseAt(phase,i*.83,3));
  if(end)hook(sand,55,0,0,-64,0,-134,11*t+36*swayAt(phase,i*.83));
  oval(sand,0,0,56,57);
  if(i<0)pair(()=>{
    // Rotate the enamel stripe with the mandible about its socket.
    d.at(39,27,.48*dig,()=>{
      hook(umber,31,0,0,79,35+t*14,92,-21);
      hook(silk,8,22,12,60,29+t*8,88,-15);
    });
    p(sand,34,17,85,11,54,31);
    fleck(dark,46,19,7);
  });
  b(linen,37,0,-4,66,-48,68,-74,0,-44,-66,-8,-66);
  pair(()=>hook(sand,10,-44,51,-3,29,-9,0));
  if(i<0)gem(sun,0,0,14);
}
study('mirage_dancer','Upright','veiled duelist','crossing silk and twin blades',17,d=>veil(d));
study('heat_double','Spirit','heat image','fading veil',16,d=>veil(d,true));
study('salt_husk','Construct','salt husk','cracked slab and crystal spurs',23,salt);
study('glass_stalker','Arthropod','glass ambusher','shard legs and prism carapace',19,stalk);
study('dust_djinn','Spirit','dust funnel','five scouring rings',21,wind);
study('sun_priest','Upright','solar officiant','pleated fans',20,priest);
study('sandmaw_burrower','Beast','sand digger','twin excavating mandibles',24,d=>dune(d),dune);
study('mirage_khagan','Upright','mirage khagan','shimmering double mantle',29,d=>veil(d,false,true));
