import type { EntryArt } from '../../data/factionEntrances';
import { type Brush, ease, plate, ink, sides } from './arrivalBrush';

type Figure = (c: Brush, u: number, seed: number) => void;
const soil='#5e4a3b', wood='#795840', bone='#d8c9a2', iron='#74818b', dark='#36343b', brass='#b69659';

function place(c: Brush,x:number,y:number,angle:number,fn:()=>void):void {
  c.save();c.translate(x,y);c.rotate(angle);fn();c.restore();
}
function oval(c: Brush,x:number,y:number,w:number,h:number,color:string):void {
  c.fillStyle=color;c.beginPath();c.ellipse(x,y,w,h,0,0,2*Math.PI);c.fill();
}
function timber(c: Brush,d:string,edge:string):void {plate(c,d,wood,'#463c32');ink(c,edge,'#c39e75',1.1);}
function steel(c: Brush,d:string,edge:string):void {plate(c,d,iron,dark);ink(c,edge,'#d4cfc3',1.15);}
function gold(c: Brush,d:string,edge:string):void {plate(c,d,brass,'#584933');ink(c,edge,'#efdb9c',1.15);}
function fire(c: Brush,x:number,y:number,t:number,s:number):void {
  place(c,x,y,0,()=>{c.scale(s*(.83+.12*Math.cos(13*t)),s*(.86+.15*Math.sin(17*t)));
    plate(c,'M-5 0 Q-8 -5 -3 -10 Q0 -14 -2 -19 Q4 -15 3 -8 Q7 -10 6 -13 Q11 -2 3 0Z','#c8653d','#764536',.8);
    plate(c,'M-2 -1 Q-3 -5 1 -9 Q3 -6 2 -4 Q5 -5 5 -7 Q6 -1 2 -1Z','#ffd78b','#e79c55',.5);});
}
function chain(c:Brush,x:number,y:number,x2:number,y2:number,n:number,sag:number):void {
  const angle=Math.atan2(y2-y,x2-x);
  for(let i=0;i<n;i++){const p=(i+.5)/n;
    place(c,x+(x2-x)*p,y+(y2-y)*p+sag*Math.sin(Math.PI*p),angle,()=>{
      c.scale(1,i%2?.58:1);
      ink(c,'M-1.5 -1.6 H1.5 Q3.6 -1.6 3.6 0 Q3.6 1.6 1.5 1.6 H-1.5 Q-3.4 1.6 -3.4 0 Q-3.4 -1.6 -1.5 -1.6Z','#45464c',2.0);
      ink(c,'M-2.6 .4 Q-3 -1.1 -1.1 -1.1 H1.7 Q2.8 -1 2.9 -.2','#b6b6ac',1.0);});
  }
}
function splitEarth(c:Brush,u:number):void {
  const gap=Math.sin(Math.PI*ease(u));
  place(c,0,4,0,()=>{c.scale(.72+.4*gap,.36+.54*gap);
    plate(c,'M-20 1 L-13 -3 -7 -2 -2 -6 4 -4 10 -5 19 -1 13 1 6 2 0 5 -5 3 -12 5Z','#443a39','#8c765a',1.05);
    ink(c,'M-20 1 L-24 3 -26 2 M13 1 L19 3 22 2 M-6 -2 L-9 -5 -12 -6','#856d55',1.15);});
}

const figures: Record<EntryArt,Figure> = {
  barrowHands(c,u){
    splitEarth(c,u);
    for(const side of sides)place(c,side*(12+4*ease(u/.5)),5+side*2,side*.18,()=>{
      const rise=ease((u-(side+1)*.055)/.43),curl=ease((u-.32)/.39);
      c.scale(side,.10+.90*rise); c.rotate(-.22*curl);
      plate(c,'M-2 1 L-3 -5 -5 -7 -7 -12 -5 -14 -2 -10 -1 -13 0 -17 2 -17 2 -12 4 -17 6 -16 5 -11 7 -14 9 -13 7 -8 4 -4 2 1Z','#adac91','#514d45',1.15);
      ink(c,'M-1 -6 L1 -10 M1 -5 L4 -9 M-2 -2 L0 -3 M-5 -12 L-3 -9','#e9ddbb',1.2);
      place(c,3,-10,-.75*curl,()=>{ink(c,'M0 0 L2 -6 5 -7 M4 -1 L7 -5 9 -4',bone,1.85);});});
  },
  pitBrand(c,u){
    const trace=ease((u-.06)/.50);
    for(let i=0;i<3;i++)place(c,0,4,i*2*Math.PI/3+.26,()=>{
      c.translate(0,-22);c.rotate(Math.PI/6);c.scale(trace,1);
      ink(c,'M0 0 H27 M4 3 H11 M13 3 H18','#6c3b42',3.1);
      ink(c,'M0 0 H27 M4 3 H11 M13 3 H18','#e18c66',1.15);});
    for(let i=0;i<3;i++)place(c,0,3,i*Math.PI*2/3+.3,()=>{const pull=ease(u/.66);c.translate(0,-18+4*pull);
      plate(c,'M-6 3 L-3 -2 0 0 3 -5 5 -2 3 3 0 2 -2 5Z','#913e3d','#57313b',1);
      ink(c,'M-4 2 L-2 0 0 1 3 -3 M-6 6 L-4 4','#ffc085',1.3);
      c.scale(pull,1);ink(c,'M2 1 Q8 0 13 5 M-2 6 L0 10','#cb7965',1.1);});
    for(let i=0;i<5;i++){const t=(u*1.2+i*.2)%1,a=i*2.4;
      place(c,Math.cos(a)*(18-12*t),4+Math.sin(a)*7-t*17,0,()=>{c.globalAlpha*=Math.sin(Math.PI*t);oval(c,0,0,1.1,2.3,'#ffb074');});}
  },
  grassBlind(c,u,seed){
    const part=ease((u-.09)/.58);
    for(let i=0;i<12;i++){const s=i%2?-1:1;const n=Math.floor(i/2);
      place(c,s*(5+n*2.25),6+n%3,s*(.10+.11*n+.70*part),()=>{
        c.scale(1,.7+.12*((n+(seed%4))%4));
        plate(c,'M0 1 Q-4 -8 -3 -24 Q1 -18 2 -9 Q5 -15 8 -17 Q7 -7 1 1Z',n%2?'#889757':'#677f4f','#43513a',.7);
        ink(c,'M0 0 Q-1 -8 -2 -17','#c6c48a',.85);});}
  },
  perchBound(c,u,seed){
    const side=seed&1?1:-1;
    place(c,side*26,-24,-side*.36,()=>{c.globalAlpha*=1-ease((u-.42)/.43);
      plate(c,'M-12 2 L-5 -3 3 -3 9 -6 13 -3 7 3 0 6 -6 12 -7 6Z','#716454','#413f3b',1.25);
      ink(c,'M-10 2 L-4 0 3 0 9 -4 M-5 5 L0 3','#c2aa88',1.3);
      timber(c,'M-10 2 L-4 -1 3 -1 9 -7 11 -7 8 -2 14 -4 15 -2 5 2 -4 3 -9 5Z','M-6 2 L4 0 9 -3');});
    for(const s of sides)place(c,s*8,6,s*.32,()=>{const p=ease((u-.61)/.27);c.globalAlpha*=p;
      plate(c,'M-3 -2 Q0 -4 2 -2 L1 3 -1 5 -3 3Z M3 -2 Q6 -4 7 -1 L6 3 3 5 2 2Z','#655341','#bb9d74',.8);
      c.translate(s*p*5,p*2);ink(c,'M1 0 L5 2 M3 -2 L8 -2','#c1a382',1);});
  },
  gourdRoot(c,u){
    splitEarth(c,u);const grow=ease(u/.55);
    for(const s of sides)place(c,s*9,5,s*.18*Math.sin(17*u),()=>{c.scale(s*(.24+1.03*grow),.4+.76*grow);
      ink(c,'M1 2 Q12 9 18 2 Q25 -5 19 -10 Q14 -14 13 -7 Q14 -4 17 -6','#66543a',3.5);
      ink(c,'M1 2 Q12 9 18 2 Q25 -5 19 -10 Q14 -14 13 -7 Q14 -4 17 -6','#ceaf69',1.65);
      plate(c,'M17 1 Q12 -4 16 -7 Q18 -9 20 -7 Q25 -11 26 -5 Q26 -2 21 1Z','#cb803c','#5c5137',.9);
      ink(c,'M20 -6 Q17 -3 19 -1 M23 -7 Q21 -4 22 -2','#f2b364',.9);
      ink(c,'M0 0 Q9 5 13 0 Q17 -6 11 -6 Q8 -5 10 -3 M4 2 Q8 7 12 8','#564736',2.8);
      ink(c,'M0 0 Q9 5 13 0 Q17 -6 11 -6 Q8 -5 10 -3','#b49d60',1.4);
      plate(c,'M8 -1 L5 -6 9 -5 10 -11 13 -7 18 -9 16 -5 20 -4 14 -1Z','#809752','#4c6040',.85);
      ink(c,'M9 -1 L14 -6','#c7c48a',.95);
      plate(c,'M1 2 Q3 -1 6 1 Q9 4 7 6 Q3 9 1 5Z','#be8645','#6d5038',.75);});
  },
  broodFlight(c,u){
    const touch=ease((u-.65)/.22);
    for(const s of sides)place(c,s*(5+5*touch),4,0,()=>{c.globalAlpha*=touch;
      ink(c,'M-2 -1 L1 1 5 0 M0 2 L3 3 M7 1 L9 1','#a2a882',1.0);});
  },
  packScramble(c,u,seed){
    const dir=seed&1?1:-1;
    place(c,-dir*23,1,0,()=>{const open=1-ease((u-.42)/.51);c.scale(1,.28+.72*open);
      plate(c,'M-13 4 Q-12 -9 -2 -11 Q8 -12 13 4 Q3 8 -13 4Z','#3f3631','#685442',1.5);
      plate(c,'M-15 4 L-14 -1 -11 -5 -8 -4 -9 2Z M-6 -7 L-4 -13 2 -14 6 -11 4 -8Z M8 -6 L12 -6 16 1 13 4Z','#93806b','#584b40',1);
      ink(c,'M-13 -1 L-11 -4 M-4 -11 L1 -12 4 -11 M10 -5 L13 -2','#c1af8e',1.25);
      plate(c,'M-11 4 Q-11 -7 -3 -9 Q6 -12 12 1 L10 4 Q6 -5 -1 -5 Q-8 -4 -9 4Z','#8a6f51','#4e463b',1.1);});
    for(let i=0;i<4;i++)place(c,dir*(-14+6*i),6+i%2*3,-dir*.8,()=>{c.globalAlpha*=ease((u-i*.1)/.22);
      oval(c,0,0,2.1,1.6,soil);for(let j=-1;j<2;j++)oval(c,j*1.5,-2.3,.65,1,'#aa926f');});
  },
  kilnMarch(c,u){
    const close=ease(u/.46);place(c,-11,0,-.6,()=>{for(const s of sides)place(c,0,3,s*(.24-.17*close),()=>{
      steel(c,'M-1 11 L-2 -7 -5 -12 -3 -15 -1 -11 1 -8 1 11Z','M0 9 L0 -7');});});
    place(c,-14,-10-5*close,0,()=>{plate(c,'M-4 -3 L0 -5 4 -2 3 3 -2 4Z','#9e4836','#5c4032');fire(c,0,1,u,.45);});
  },
  pyreDais(c,u){
    for(let i=0;i<3;i++)place(c,0,9-i*6,0,()=>{const v=ease((u-i*.095)/.4);c.scale((1-.15*i)*v,v);
      plate(c,'M-23 0 L-15 -5 15 -5 23 0 15 6 -15 6Z','#795145','#403533',1.1);
      ink(c,'M-21 0 L-14 3 15 3 21 0','#d38a58',1.4);});
    for(const s of sides)place(c,s*18,1,0,()=>fire(c,0,0,u+s,.25+.6*ease((u-.22)/.38)));
  },
  capstan(c,u){
    const taut=ease(u/.67);for(const s of sides)chain(c,s*4,4,s*(18+2*taut),s*6,4,4*(1-taut));
    place(c,-9,6,u*2.4,()=>{steel(c,'M-3 -7 L2 -7 3 -3 7 -2 7 3 3 3 2 7 -3 7 -3 3 -7 2 -7 -2 -3 -3Z','M-2 -5 L1 -5 M3 1 H5');
      oval(c,0,0,2,2,'#aeb6b8');});
  },
  chainYoke(c,u){
    const rise=ease(u/.53);for(const s of sides)place(c,s*19,8,0,()=>{c.scale(1,.1+.9*rise);
      steel(c,'M-3 0 V-27 L0 -30 3 -26 V0Z','M-1 -23 V-4');});
    chain(c,-18,7-25*rise,18,7-25*rise,8,10-6*ease((u-.32)/.47));
  },
  carrionHook(c,u){
    place(c,-13,-7,.4*Math.sin(9*u),()=>{chain(c,0,-9,0,-1,2,0);
      steel(c,'M-2 -2 H2 V9 Q4 16 8 10 L9 6 Q13 16 5 18 Q-3 19 -2 9Z','M0 2 V9 Q1 15 4 15');
      plate(c,'M-1 0 L-6 -4 -8 -2 -4 2 -2 7Z','#985d5b','#60444a',.8);});
  },
  middenRibs(c,u){
    for(const s of sides)for(let i=0;i<4;i++)place(c,s*(12+i*1.7),8-i*4,s*(.74-.69*ease((u-i*.07)/.43)),()=>{
      c.scale(s,1);plate(c,'M-2 1 Q-6 -4 -4 -12 Q-2 -17 3 -19 Q-1 -14 -1 -10 Q-3 -4 2 0Z','#b6a183','#5a5049',1);
      ink(c,'M-2 -4 Q-4 -10 0 -15','#e5cfaf',1);});
  },
  turnkey(c,u){
    place(c,-12,0,-.55+ease(u/.72)*1.4,()=>{gold(c,'M-2 13 V-4 Q-8 -6 -6 -12 Q-3 -17 3 -15 Q8 -12 5 -7 L2 -4 V4 H7 V7 H3 V10 H6 V13Z','M0 11 V-5 M-3 -10 Q-2 -14 2 -12');
      oval(c,0,-10,2,2.6,'#49394f');});ink(c,'M9 7 Q13 2 18 6 L15 8 16 12 10 12 12 8Z','#b395d1',1.8);
  },
  manyDoors(c,u){
    for(let i=0;i<3;i++)place(c,-i*4+3,-i*2,0,()=>{c.scale(1-i*.13,1-i*.13);
      ink(c,'M-17 10 V-17 L0 -23 17 -17 V10','#716680',3.0);
      const open=ease((u-i*.12)/.45);c.translate(-17,0);c.scale(1-.91*open,1);
      plate(c,'M0 8 V-17 L17 -22 V8Z','#65506e','#b99bc2',1);ink(c,'M3 -12 L13 -15 V-3 L3 -1Z','#c1a6d3',.95);});
  },
  writSeal(c,u){
    oval(c,-14,8,7*ease(u/.5),3.1,'#b5694d');
    place(c,-14,-8+12*ease(u/.35)-8*ease((u-.45)/.34),0,()=>{
      gold(c,'M-6 2 H6 V5 H-6Z M-3 2 L-2 -4 Q-5 -9 0 -11 Q5 -9 2 -4 L3 2Z','M-4 3 H4 M-1 -7 L0 -9');});
  },
  lastLectern(c,u){
    const open=ease(u/.54);place(c,0,8,0,()=>{c.scale(1,.18+.82*open);
      gold(c,'M-17 -9 L0 -15 17 -9 11 -5 3 -6 2 2 9 5 8 7 -9 7 -10 5 -2 2 -3 -6 -11 -5Z','M-13 -9 L0 -12 13 -9 M-6 5 H5');});
    place(c,5,0,0,()=>{c.scale(1,.15+.85*ease((u-.18)/.56));plate(c,'M-8 -8 L0 -10 7 -8 6 8 2 12 -7 10 -4 7Z','#d4bd8c','#7d674b');
      ink(c,'M-4 -5 L3 -6 M-4 -2 L4 -3 M-3 2 L2 1','#8b715b',.95);});
  },
  muteChime(c,u){
    place(c,-14,-9,.42*Math.sin(14*u)*(1-ease(u/.66)),()=>{ink(c,'M0 -8 V0','#c0b39a',1.4);
      plate(c,'M-4 0 Q0 -4 4 0 L5 9 8 12 Q0 16 -8 12 L-5 8Z','#769799','#3e575f');oval(c,0,14,2,2.1,'#d6ccb0');
      const v=ease(u/.65);c.scale(v,1);ink(c,'M-8 8 Q0 12 7 8 M-6 12 Q0 15 5 12','#e0d0b6',1.7);});
  },
  hushCurtain(c,u){
    for(const s of sides)place(c,s*16,-9,0,()=>{c.scale(s,1);const v=ease(u/.75);
      c.scale(1-.76*v,1);
      plate(c,'M-16 -7 H4 Q8 7 4 22 L1 19 -2 23 -6 20 -10 22 Q-16 11 -16 -7Z','#547a79','#354d56',1.2);
      ink(c,'M-12 -5 Q-9 2 -9 16 M-5 -5 Q-2 2 -3 17 M1 -5 Q5 6 2 18','#94b4a8',1.1);});
  },
  drivenWedge(c,u){
    place(c,-13,2,-.28,()=>{timber(c,'M-7 6 L-1 3 8 5 7 9 -6 10Z','M-5 7 L0 6');
      steel(c,'M-3 -1 L4 -2 1 8 -1 8Z','M-1 0 L0 5');
      c.translate(0,-10+8*ease(u/.32)-5*ease((u-.4)/.32));
      timber(c,'M-11 -2 H-3 V-6 H6 V1 H-3 V0 H-11Z','M-9 -1 H-4');
      ink(c,'M-1 -5 V0 M4 -5 V0','#c6baa2',1.5);});
  },
  siegeGantry(c,u){
    const up=ease(u/.58);
    for(const s of sides)place(c,s*19,7,-s*(1-up)*.87,()=>{
      timber(c,'M-3 1 L-2 -23 1 -26 4 -24 3 0Z','M0 -21 V-2');
      steel(c,'M-5 -2 H5 V2 H-5Z','M-3 -1 H3');});
    place(c,0,-7-8*up,0,()=>{c.scale(.38+.62*up,1);timber(c,'M-23 -3 L20 -4 23 -1 20 2 -23 1Z','M-17 -2 H15');});
  },
  debtAbacus(c,u){
    place(c,-13,0,-.24,()=>{gold(c,'M-7 -11 H7 V-9 H-5 V9 H7 V11 H-7Z M6 -11 H8 V11 H6Z','M-6 -9 V8');
      for(let i=0;i<3;i++){const y=-5+i*5;
        place(c,0,y,0,()=>{ink(c,'M-5 0 H6','#b6a97a',1);const slide=ease((u-i*.13)/.35);
          for(let j=0;j<2;j++)oval(c,-3+j*2.8+slide*(4-i),0,1.3,2.25,i%2?'#b3be83':'#ead091');});}});
  },
  vaultTeeth(c,u){
    for(const s of sides)place(c,s*2,0,0,()=>{c.scale(s,1);const unlock=ease(u/.38),open=ease((u-.25)/.49);
      c.translate(13*open,0);plate(c,'M0 -15 Q13 -15 17 -5 Q21 7 10 13 L0 13Z','#797952','#484c3c',1.3);
      ink(c,'M3 -12 Q14 -10 15 0 Q15 8 7 11','#d5bd81',1.2);
      for(let i=-1;i<2;i++)place(c,2+4*unlock,6*i,0,()=>{gold(c,'M-5 -1.4 H4 V1.4 H-5Z','M-4 -.5 H2');});
      oval(c,11,1,2.8,2.8,'#caaf64');});
  },
};

export function drawEntryGround(c:Brush,art:EntryArt,u:number,seed:number,r:number):void {
  c.save();c.globalAlpha=ease(u/.12)*(1-ease((u-.73)/.27));c.scale(r/15,r/15);
  c.lineCap='round';c.lineJoin='round';figures[art](c,u,seed);c.restore();
}

/** Wing strokes travel with the descending body. The dust stays at the landing. */
export function drawEntryWings(c:Brush,r:number,u:number,facing:number):void {
  c.save();c.rotate(facing);c.scale(r/14,r/14);
  const flight=1-ease((u-.68)/.30);
  c.globalAlpha*=flight*ease(u/.10);
  for(const side of sides)place(c,-2,side*3,0,()=>{c.scale(1,side);
    const beat=(.5+.5*Math.sin(u*47)) * flight;c.rotate(.55-beat*.67);
    c.scale(1,.43+.57*beat);
    plate(c,'M2 0 Q-1 10 -13 22 Q-21 25 -20 18 Q-17 6 -6 1Z','rgba(193,202,170,.70)','#647768',1.0);
    ink(c,'M0 1 Q-6 9 -17 20 M-4 5 L-12 7 M-8 10 L-17 13 M-7 9 L-9 16','#ecdfb3',1);
    plate(c,'M1 -1 Q-4 -3 -13 2 L-17 6 Q-8 7 -1 2Z','#82915e','#495c47',.9);});
  c.restore();
}
