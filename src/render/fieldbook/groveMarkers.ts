import {study} from './passSeventeen';
import {cycleProgress,pulseAt,swayAt,withOpacity} from './livingMotion';
import type {Brush} from './portraitInk';

const mint='#a2f8bd',fern='#489355',moss='#879453',earth='#8e5835',iron='#6f7073';
export function shoot(d:Brush,x:number,y:number,a:number,k=1,col=fern){
  const {at,tint,b,hook}=d;
  at(x,y,a,()=>{
    b(col,-9,0,11,-18,43,-7,59,2,22,16,4,13);
    hook(tint(col,.45),5,-2,0,21,-4,47,1);
  },k);
}
function grove(d:Brush){
  const {t,at,oval,ring,b,hook,halo}=d;
  const beat=pulseAt(d.phase,1.44,6)+.45*pulseAt(d.phase,2.53,12);
  for(let i=0;i<8;i++)at(0,0,i*.785,()=>{
    hook(earth,20,18,0,79,0,100-i%3*12,36+i*3);
    hook('#b57842',9,56,4,76,4,86,-11);
    const unfold=pulseAt(d.phase,2.03+i*.29,5);
    at(30,-2,i%2?.52:-.55,()=>shoot(d,10,0,.11*t+.31*unfold,(i%3?1.12:1.47)+.23*unfold,i%2?fern:'#327462'));
  });
  oval(earth,0,0,57,50);
  for(const a of [-.6,1.2,3.3,4.5])at(0,0,a+t*.09,()=>shoot(d,36,1,.38,.86,'#8db555'));
  ring('#bf8040',7,0,0,44,40,.38,.15,5.6);
  ring('#644532',6,0,0,29,34,-.4);
  for(const s of [-1,1]){
    at(0,0,.09*t,()=>shoot(d,20*s,6,1.4*s,.74,'#96bd55'));
    hook('#85502d',13,0,48,49*s,23,29*s,-13);
  }
  halo('#65e594',0,0,48+9*t+33*beat);
  at(0,0,0,()=>{
    b(mint,0,-14,-22,-38,-35,-8,0,39,34,-10,22,-38);
    hook('#efffc8',8,-14,-13,-23,-2,-1,22);
    hook('#658d4a',6,0,28,0,1,1,-33);
    shoot(d,1,-21,-1.02+t*.12,.64);shoot(d,0,-29,-2.47,.52,'#9fce5e');
  },1+.19*beat,1+.11*beat);
}
function cell(d:Brush,x:number,y:number,r:number,egg:boolean){
  const {t,at,oval,p}=d;
  at(x,y,0,()=>{
    const hex=(col:string,n:number)=>p(col,-n,0,-n*.5,-n*.87,n*.5,-n*.87,n,0,n*.5,n*.87,-n*.5,n*.87);
    hex('#cca449',r);hex('#64452a',r*.71);
    // Stagger the occupants while leaving the hexagonal walls still.
    const delay=1.4+Math.atan2(y,x);
    if(egg){
      const knock=pulseAt(d.phase,delay,10)+.6*pulseAt(d.phase,delay+.77,18);
      oval('#f2e69c',-1+3*knock,0,r*(.47+.07*knock),r*(.54+t*.04),.27-.58*knock);
    }else if(d.phase!==undefined){
      const peek=pulseAt(d.phase,delay,4);
      if(peek<.001)return;
      at(0,0,.32*swayAt(d.phase,delay),()=>{
        oval('#e1af58',0,0,10,9);
        d.pair(()=>d.fleck('#563b30',4,4,2));
      },peek);
    }
  });
}
function brood(d:Brush){
  const {t,p,hook,halo}=d;
  p('#756443',-66,-30,19,-53,72,-14,68,48,8,75,-59,44);
  for(const s of [-1,1]){
    hook(moss,26,0,58,86*s,50,84*s,-54);
    hook('#cec257',12,42*s,33,73*s,2,83*s,-44);
    hook('#91813c',13,39*s,23,63*s,-46,36*s,-75);
  }
  for(const [x,y,r,full] of [[-24,-41,24,1],[21,-44,25,0],[-45,-3,27,0],[42,6,27,1],[-25,36,27,1],[20,40,24,0],[0,-3,32,1]]){
    cell(d,x,y,r,!!full);
  }
  halo('#fbda58',0,-3,35+9*t);
}
function pack(d:Brush){
  const {t,at,oval,p,b,l,hook}=d;
  p('#666f5a',-80,-10,-59,-49,-28,-65,19,-65,72,-34,82,19,48,61,-46,65,-72,42);
  p('#9da67e',-77,-14,-46,-53,12,-62,65,-30,77,7,34,41,-41,46,-65,30);
  p('#c1c597',-74,-14,-50,-54,15,-62,36,-49,-37,-36);
  l('#4d544f',5,-54,-21,-61,7,-40,40,-15,51);
  for(let j=0;j<3;j++){
    const y=16*j;
    hook('#4d5142',9,-18,y-16,-39,y-23,-62,y-34);
    hook('#d8dbb4',3,-18,y-12,-38,y-19,-60,y-30);
      if(d.phase!==undefined){
        const u=Math.min(1,cycleProgress(d.phase,j*.42)*3.4);
        const x=-62+46*u-2*u*u,sy=y-34+22*u-4*u*u;
        withOpacity(d,Math.sin(Math.PI*u),()=>{
          d.halo(mint,x,sy,18);d.e('#c2ffd1',x,sy,9,3.6,.39);
        });
      }
  }
  at(15,-7,.31,()=>{
    b('#514339',-31,20,-19,4,1,-19,18,5,31,23,18,30,-2,24,-26,30);
    for(const [x,y] of [[-26,-4],[-11,-19],[9,-20],[25,-6]]){
      oval('#504039',x,y,7,10,x*.018);
      withOpacity(d,pulseAt(d.phase,3.39+x*.029,9),()=>{
        d.halo(mint,x,y,17);d.e('#bcffd7',x,y,5,8,x*.018);
      });
    }
    hook(mint,5,-16,18,-4,6,16+5*t,20);
    withOpacity(d,pulseAt(d.phase,4.82,6),()=>{
      d.halo(mint,0,13,32);hook('#e0ffe0',9,-16,18,-4,6,16+5*t,20);
    });
  });
  shoot(d,-50,50,2.9+.17*t,.65,moss);shoot(d,-45,48,1.97+.24*swayAt(d.phase,1.1),.48);
}
function wheel(d:Brush,x:number,y:number,r:number,col:string,a:number,n:number){
  const {at,tint,shade,oval,ring,p,l,fleck}=d;
  at(x,y,a,()=>{
    const moving=d.phase!==undefined,hub=moving?r-12:r-6;
    for(let i=0;i<n;i++)at(0,0,(moving?2*Math.PI:6.283)*i/n,()=>{
      if(moving)p(col,r-9,-6,r+5,-4,r+5,4,r-9,6);
      else p(col,r-9,-6,r+7,-6,r+7,6,r-9,6);
      if(i%2===0)l(col,7,0,0,r,0);
    });
    ring(shade(col),13,0,0,hub);ring(col,9,0,0,hub);
    ring(tint(col),3,0,0,hub+1,hub+1,0,.23,2.2);
    oval(col,0,0,13);fleck('#4e3b32',0,0,6);
  });
}
function wreck(d:Brush){
  const {t,gold,oval,p,l,cord,fleck}=d;
  p('#625957',-76,8,-26,-32,59,-11,72,7,63,40,16,72,-48,69,-81,37);
  p(iron,-76,8,-21,-38,56,-8,70,3,62,26,8,49,-80,32);
  l('#413e46',5,16,69,-3,49,-7,29,0,20);
  cord(earth,12,-56,49,3,-68,54,-65);
  cord(iron,9,15,37,49,-52,75,-73);
  oval('#b9824c',73,-71,10);
  l('#e5bc74',4,26,-68,56,-65);
  if(d.phase===undefined){
    wheel(d,-26,-20,50,'#c58d43',.3*t,12);
    wheel(d,32,21,28,iron,-.6*t,8);
    cord('#ba8b60',6,-25,-20,25+9*t,-30,51+9*t,-26);
    fleck(gold,-26,-20,7);oval('#805d41',57+9*t,-26,11,17);
  }else{
    // Twelve teeth mesh with eight. Offset by half a small tooth pitch
    // on the line of centres. Two and three turns close the same loop.
    const axis=Math.atan2(41,58),gap=Math.hypot(58,41),crank=axis+2*d.phase;
    wheel(d,-26,-20,gap*.6,'#c58d43',crank,12);
    wheel(d,32,21,gap*.4,iron,axis+Math.PI/8-3*d.phase,8);
    const x=-26+20*Math.cos(crank),y=-20+20*Math.sin(crank);
    const slider=x+Math.sqrt(80**2-(y+26)**2);
    fleck(gold,-26,-20,7);
    l('#413e46',9,24,-26,84,-26);
    oval('#805d41',slider,-26,11,17);
    cord('#ba8b60',7,x,y,slider,-26);
    oval(gold,x,y,6);oval(gold,slider,-26,5);
  }
  shoot(d,-38,41,2.75+.1*t,.67,moss);shoot(d,-27,46,1.56,.39);
}
study('heartwood_warden','Shrine','Heartwood knot','a living core in interlocking roots',26,grove);
study('brood_heart','Shrine','nursery comb','capped and open brood cells',22,brood);
study('pack_stone','Shrine','pack marker','three claw grooves and a paw print',22,pack);
study('gearwright_wreck','Shrine','gear train','one surviving linkage in a broken bed',23,wreck);
