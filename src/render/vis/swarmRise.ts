import type { GroupPainter } from './painters';
import { LITE_CFG } from '../../engine/lite';
import type { SwarmRise } from '../../data/worldMoments';
import type { EffectVoiceFlash } from './effectVoice';
import { ease, ink, plate, sides, type Brush } from './arrivalBrush';

type Rise = (c: Brush,t: number,age?: number) => void;
function at(c: Brush,x:number,y:number,a:number,draw:()=>void):void {
  c.save();c.translate(x,y);c.rotate(a);draw();c.restore();
}
function oval(c: Brush,x:number,y:number,rx:number,ry:number,fill:string):void {
  c.fillStyle=fill;c.beginPath();c.ellipse(x,y,rx,ry,0,0,Math.PI*2);c.fill();
}
function mote(c:Brush,x:number,y:number,t:number,i:number,dx:number,dy:number,col:string):void {
  const v=ease((t-.10-i*.065)/.71);
  at(c,x+dx*v+Math.sin(v*6+i)*2*v,y+dy*v,0,()=>{
    c.globalAlpha*=Math.sin(Math.PI*v);
    oval(c,0,0,2.9,2.5,col+'52');oval(c,0,0,1.25,1.1,col);});
}
function grit(c:Brush,x:number,y:number,t:number,i:number,dx:number,dy:number,col:string):void {
  const v=ease((t-i*.058)/.7);
  at(c,x+dx*v,y+dy*v-4*Math.sin(Math.PI*v),v*1.7,()=>{
    c.globalAlpha*=Math.sin(Math.PI*v);
    plate(c,'M-2 .5 L-1 -1 1.2 -1.5 2 .4 .4 1.4Z',col,'#514a43',.55);});
}
function leaf(c:Brush,d:string,vein:string):void {
  plate(c,d,'#82945d','#434d38',.9);ink(c,vein,'#c2bd83',.8);
}
function stone(c:Brush,d:string,edge:string):void {
  plate(c,d,'#807e79','#45454a',1.05);ink(c,edge,'#c4b9a0',1.1);
}
function flax(c:Brush,x:number,y:number,v:number):void {
  at(c,x,y,-.35+.55*v,()=>{oval(c,0,0,3.6,2.4,'#a2aa8e');oval(c,-.9,-.7,2.4,1.6,'#e3d9ba');
    ink(c,'M-4 1 L-6 2 M1 2 L2 4 M2 -1 L4 -2','#b3b398',.8);});
}

const figures:Record<SwarmRise,Rise>={
  brackenLanterns(c,t,age=t){
    const spread=ease(t/.55);
    for(const s of sides)at(c,s*3,6,s*(.19+.58*spread),()=>{c.scale(s,1);
      ink(c,'M0 1 Q-1 -8 4 -20','#aabb7a',1.6);
      for(let j=0;j<4;j++)at(c,j*.7,-j*4-.5,0,()=>{
        leaf(c,'M0 0 Q-5 1 -7 -5 Q-2 -5 0 -1Z M1 -2 Q5 -9 9 -8 Q8 -2 1 -1Z','M1 -2 L6 -6');});});
    for(let i=0;i<5;i++)mote(c,(i-2)*3,1,age,i,(i-2)*3,-12-i*1.8,'#e3eda0');
  },
  slateShelf(c,t,age=t){
    const tip=ease(t/.56);at(c,-1,2,.05-.24*tip,()=>{
      stone(c,'M-18 -2 L-10 -8 12 -7 18 -3 12 2 -14 4Z','M-15 -2 L10 -4 15 -4 M-13 1 L10 -1');
      ink(c,'M-6 -5 L-3 -3 -4 0 M2 -5 L5 -4','#59585a',.85);});
    for(let i=0;i<7;i++)grit(c,-12+i*3,3,age,i,-7+i*.3,5+i%3*2,'#aca395');
  },
  drainSlats(c,t,age=t){
    const lift=Math.sin(Math.PI*ease(age/.86));oval(c,0,3,15,7,'#4d6157');
    at(c,-2,1-3*lift,-.22*lift,()=>{
      plate(c,'M-15 -4 L10 -7 16 -3 13 5 -12 7 -17 3Z','#605f53','#403f38',.95);
      for(let j=-2;j<=2;j++)at(c,j*4,0,-.28,()=>{ink(c,'M0 -3 V4','#303a36',2.7);ink(c,'M1 -3 V3','#9d967b',.95);});});
    for (const side of sides) {
      oval(c,side*18,-4,1.6,1.35,'#514e44');oval(c,side*18-.4,-4.45,.72,.55,'#c1aa81');
    }
    for(let i=0;i<4;i++)at(c,4+i*3,4+i%2,t*.16,()=>{const v=ease((age-i*.13)/.35);c.globalAlpha*=Math.sin(Math.PI*v);oval(c,0,-v*4,2.1,1.5,'#a5b8a1');});
  },
  coalCrust(c,t,age=t){
    const gap=ease(t/.55);
    for(const s of sides)at(c,s*(2+4*gap),2,s*.13*gap,()=>{c.scale(s,1);
      plate(c,'M0 -6 L5 -9 13 -6 17 0 13 5 4 6 0 2 2 -1Z','#695049','#433936',1.2);
      ink(c,'M.5 -5 L3 -3 2 0 4 2 4 4 M8 -6 L11 -4','#f39756',1.5);});
    for(let i=0;i<6;i++)mote(c,i-3,0,age,i,(i%3-1)*8,-12-i*2,'#ffc57c');
  },
  scarabFurrows(c,t,age=t){
    c.globalAlpha*=ease(age/.14)*(1-ease((age-.72)/.28));
    // Two staggered wakes cut across the shell cluster. Their trailing ridges
    // settle back into the sand as the front rolls past.
    for(let j=0;j<2;j++){
      const v=ease((age-j*.13)/.57);
      at(c,-16+29*v,-7+j*13,-.26,()=>{
        c.scale(.28+.72*Math.sin(Math.PI*v*.77),1);
        plate(c,'M-20 3 Q-11 -1 -7 -5 Q-4 -9 1 -9 Q6 -7 10 0 L15 2 Q8 3 1 1 Q-7 0 -20 4Z','#aa804d','#785735',.9);
        ink(c,'M-17 2 Q-10 0 -6 -5 Q-2 -10 2 -8 M4 -7 Q7 -4 8 -2','#f1d198',1.5);
        ink(c,'M-17 6 Q-10 2 -5 3 M-12 8 Q-6 4 -2 5','#ccab72',1.2);
        for(let i=0;i<4;i++)grit(c,4,-6,age,i,4+i*2,-4+i*2,'#f1c989');
      });
    }
  },
  reliquaryPins(c,t){
    at(c,0,2,-.13,()=>{
      plate(c,'M-17 -4 H14 L17 -1 15 5 -14 6 -18 3Z','#586e65','#394d47',1.2);
      ink(c,'M-14 -2 H12 M-13 4 H12','#a8b599',1);
      for(let i=0;i<4;i++){const d=ease((t-.06-i*.09)/.42);
        at(c,-9+i*5,-2-5*d,-.12*d,()=>{
          plate(c,'M-1.5 3 V-3 H-3 V-5 H3 V-3 H1.5 V3Z','#b09861','#5a5543',.85);
          ink(c,'M-2 -4 H2','#e0c993',.9);});}});
  },
  bloodRunlets(c,t){
    for(let i=0;i<3;i++)at(c,-7+i*3,4-i*3,(i-1)*.67-.18,()=>{
      const v=ease((t-i*.10)/.55);c.scale(.10+.9*v,.75+.25*v);
      ink(c,'M-7 2 Q-1 5 4 1 T15 -2 M6 1 Q10 5 14 4','#5d393a',3.9);
      ink(c,'M-7 1 Q-1 4 4 0 T15 -3 M6 0 Q10 4 14 3','#c36864',2.05);
      oval(c,15,-3,2.2,1.45,'#de8580');});
  },
  soulWake(c,t,age=t){
    for(const s of sides)at(c,0,3,s*.14,()=>{const v=ease(t/.65);c.scale(s*(.25+.75*v),1);
      ink(c,'M0 3 Q9 1 14 -4 Q12 1 18 2 M3 6 Q10 4 15 5','#678d9e',2.1);
      ink(c,'M1 2 Q10 0 14 -5 M5 5 Q11 3 14 4','#bbd9cd',1);});
    for(let i=0;i<3;i++){const v=ease((age-i*.12)/.68);at(c,(i-1)*6+Math.sin(v*5+i)*3,1-15*v,i*.22,()=>{
      c.globalAlpha*=Math.sin(Math.PI*v);plate(c,'M0 2 Q-6 0 -2 -6 Q1 -9 0 -13 Q6 -8 3 -4 Q6 0 0 2Z','#afd0cd','#668790',.8);});}
  },
  boneSuture(c,t,age=t){
    const gap=ease(t/.57);
    for(const s of sides)at(c,s*(2+5*gap),2,s*.18*gap,()=>{c.scale(s,1);
      plate(c,'M0 -5 L3 -8 6 -6 9 -7 11 -11 14 -10 13 -6 9 -2 14 1 13 4 8 2 5 6 2 5 0 1 2 -1Z','#c7b99e','#686054',1.1);
      ink(c,'M2 -4 L4 -5 7 -4 M4 1 L6 3 M9 -4 L12 -8','#e9ddc0',1);});
    for(let i=0;i<6;i++)grit(c,i-3,1,age,i,(i-2)*4,7-i%2*3,'#cec4aa');
  },
  coffinHem(c,t){
    const peel=ease(t/.62);
    at(c,0,2,-.14,()=>{plate(c,'M-17 -3 L10 -6 16 -1 14 4 -13 7Z','#79604f','#493b38',1.2);
      ink(c,'M-13 0 L2 -2 7 -1 M-9 4 L10 1','#aa896d',1);
      at(c,-10,1-4*peel,-.34*peel,()=>{c.scale(1-.48*peel,1);
        plate(c,'M-3 -4 L19 -6 23 -3 19 0 20 2 14 1 11 4 6 2 3 5 -2 2Z','#b0aa97','#6e685f',.9);
        ink(c,'M0 -2 L15 -4 M2 1 L12 -1 M4 4 L1 7 M9 3 L8 7','#ded4b9',.95);});});
  },
  nicheTeeth(c,t,age=t){
    at(c,-1,3,0,()=>{stone(c,'M-18 1 L-14 -2 15 -3 18 0 12 4 -16 5Z','M-15 2 L12 1');
      for(let i=0;i<4;i++){const v=ease((t-i*.11)/.48);
        at(c,-11+i*7+(i-1.5)*v,-3+3*v,(i%2?1:-1)*.65*v,()=>{
          stone(c,'M-3 1 V-6 Q0 -9 3 -6 L3 2Z','M-1 -6 L0 -7 2 -5');});}});
    for(let i=0;i<5;i++)grit(c,-7+i*3,3,age,i,i-2,6+i%2*3,'#b8a990');
  },
  meadowWicks(c,t,age=t){
    for(let i=0;i<5;i++)at(c,-10+i*5,7,(-.7+i*.13)*(1-ease((t-i*.06)/.5))+(i-2)*.17,()=>{
      const h=11+i%3*3;ink(c,'M0 1 Q-2 -4 0 -10','#9a9b5c',1.5);
      at(c,0,-h+2,0,()=>{plate(c,'M0 3 Q-5 -1 -3 -5 L0 -3 2 -7 Q5 -3 0 3Z','#afa566','#655f42',.7);});});
    for(let i=0;i<5;i++)mote(c,-10+i*5,-5,age,i,7-i*2,-10+i%2*3,'#f2e793');
  },
  valeCalyx(c,t,age=t){
    for(let i=0;i<3;i++)at(c,-10+i*9,3-i%2*5,(i-1)*.24,()=>{
      const open=ease((t-i*.1)/.47);ink(c,'M0 4 Q-1 0 0 -4','#9ba273',1.6);
      for(const s of sides)at(c,0,-3,s*.72*open,()=>{c.scale(s,1);plate(c,'M0 1 Q-1 -4 3 -10 L6 -12 Q7 -4 2 1Z','#aaac76','#515f49',.8);});
      mote(c,0,-6,age,i,(i-1)*7,-15,'#e7ed9d');});
  },
  heartwoodBark(c,t,age=t){
    const lift=ease(t/.64);
    at(c,0,2,-.34,()=>{
      plate(c,'M-20 4 L-16 -2 -11 -3 -10 -6 -3 -5 4 -8 9 -7 16 -10 13 -6 20 -5 16 -1 9 0 6 3 -1 2 -6 5 -10 4 -16 7Z','#72543e','#4b3d30',.85);
      ink(c,'M-16 3 L-10 0 -4 0 2 -3 8 -3 15 -6 M-12 4 L-7 2 -3 3 4 0 M-7 -3 L-3 -2 4 -5','#b88e62',1);
      at(c,-8,1,-.62*lift,()=>{
        plate(c,'M0 1 Q6 -4 10 -5 Q16 -6 18 -11 L18 -7 21 -9 Q20 -4 15 -2 Q10 0 8 2 L3 2Z','#9e7e56','#574535',.8);
        ink(c,'M2 1 Q8 -4 14 -4 L17 -7','#d5b281',1.05);});
      for(let i=0;i<4;i++)at(c,-9+i*5,-1-i*.8,0,()=>{c.globalAlpha*=lift;oval(c,0,0,2,.8,'#e1ce8c');});
    });
    for(let i=0;i<5;i++)mote(c,-7+i*2,1-i,age,i,5+i*1.5,-13-i,'#e4ec9e');
  },
  hollowGills(c,t,age=t){
    at(c,-2,4,-.46,()=>{plate(c,'M-15 4 Q-8 1 1 -1 L16 -5 13 0 3 2 -7 4Z','#786249','#4e4838',.85);});
    for(let i=0;i<3;i++)at(c,-10+8*i,5-5*i,-.33+i*.17,()=>{
      const v=ease((t-i*.10)/.5),glow=Math.sin(Math.PI*v*.80);
      c.scale(.42+.58*v,.52+.48*v);
      plate(c,'M0 3 Q-10 0 -11 -5 Q-9 -9 -6 -8 Q-4 -12 0 -10 Q3 -12 6 -9 Q11 -9 12 -5 Q10 0 0 3Z','#928c6b','#515349',.85);
      ink(c,'M-10 -5 Q-7 -8 -5 -7 Q-2 -11 1 -9 Q5 -10 7 -7 Q9 -8 11 -5','#d8c39a',1.1);
      at(c,0,0,0,()=>{c.globalAlpha*=glow;
        ink(c,'M0 2 Q-5 0 -8 -5 M0 2 Q-4 -2 -4 -7 M0 2 L0 -8 M1 2 Q4 -2 5 -7 M2 1 Q7 -2 9 -5','#e6e9a0',1.05);});
      mote(c,2,-4,age,i,5+i,-12,'#e9efb4');
    });
  },
  aphidCotton(c,t){
    for(const s of sides)at(c,s*5,7,s*(.48-.46*ease(t/.67)),()=>{c.scale(s,1);
      ink(c,'M0 1 Q1 -6 3 -18','#a4a078',1.8);
      leaf(c,'M2 -7 Q5 -15 10 -14 Q10 -8 3 -7Z','M3 -8 L7 -12');
      for(let i=0;i<3;i++){const v=ease((t-i*.10)/.63);flax(c,1+4*v,-3-i*4+3*v,v);}});
  },
  honeydewCells(c,t){
    for(let i=0;i<3;i++)at(c,-10+i*9,3-i%2*4,(i-1)*.19,()=>{
      plate(c,'M-6 1 Q-7 -6 -1 -7 Q6 -8 7 0 L5 2 Q2 -4 -1 -4 Q-4 -4 -4 2Z','#947952','#5f503e',.9);
      const v=ease((t-i*.1)/.56);at(c,0,-3+6*v,0,()=>{oval(c,0,0,1.2+v,1.8+v,'#d8a454');oval(c,-.5,-.7,.65,.75,'#fae0a1');});});
  },
  rootFleece(c,t){
    const part=ease(t/.67);
    for(const s of sides)at(c,s*(2+3*part),2,s*(.2+.32*part),()=>{c.scale(s,1);
      plate(c,'M-1 3 Q3 -5 10 -8 L16 -9 12 -5 8 -5 5 -1 13 -2 16 0 7 1 3 5Z','#887354','#554838',.9);
      ink(c,'M1 2 Q5 -5 12 -7','#c0a47c',1);});
    c.globalAlpha*=1-.7*ease((t-.45)/.30);
    for(let i=0;i<3;i++)at(c,0,i*2,0,()=>{c.scale(.45+.55*part,1);ink(c,'M-8 0 Q-4 -2 -1 0 T8 -1','#d3cfb6',1);});
  },
};

type Bed = readonly [soil: string, highlight: string, silhouette: string, detail: string];
const beds: Record<SwarmRise,Bed> = {
  brackenLanterns: ["#554833","#82754a","M-20 2 Q-13 -6 -7 -4 L-3 -8 7 -5 16 -7 12 -1 21 1 13 5 5 5 -4 9 -11 6 -20 7Z","M-17 4 Q-8 0 -4 3 M6 4 L14 0"],
  slateShelf: ["#57514f","#aaa18f","M-22 -4 L-16 -11 14 -10 21 -5 19 7 -17 10 -22 6Z","M-18 4 L17 1 M-10 6 V8 M6 1 L6 5"],
  drainSlats: ["#715a49","#bf9c78","M-22 -6 L-17 -12 12 -14 23 -8 22 8 14 12 -18 14 -24 8Z M-15 -4 L-14 5 13 3 15 -6Z","M-20 -4 L-16 -8 15 -10 M-19 9 L16 7 M-9 -11 L-8 -6 M6 8 L7 11 M18 -7 L19 -2"],
  coalCrust: ["#423936","#9d6850","M-21 4 L-16 -5 -7 -8 -1 -6 4 -11 13 -8 20 -2 17 5 7 9 0 8 -8 11 -17 8Z","M-17 4 L-12 1 -10 -3 M7 7 L10 2 15 0"],
  scarabFurrows: ["#9c774b","#dbc293","M-22 4 Q-13 -2 -8 -6 Q-4 -10 3 -7 Q13 -5 21 -7 L16 -2 Q8 0 3 -1 Q-4 -4 -10 2 L-18 7Z","M-18 7 Q-9 1 -6 -2 M5 -5 Q12 -3 18 -6"],
  reliquaryPins: ["#4c605a","#b1a07a","M-21 -6 L-12 -10 16 -9 22 -4 20 8 -16 10 -22 5Z","M-17 -5 L15 -7 M-16 7 L15 5 M-11 -6 L-10 6 M12 -7 L13 5"],
  bloodRunlets: ["#5d4b41","#947564","M-22 4 Q-17 -6 -8 -3 Q-3 -8 4 -6 Q10 -8 16 -4 Q25 -3 19 3 Q17 10 5 7 Q-4 12 -11 8 Q-17 9 -22 4Z","M-16 5 Q-12 1 -8 3 M6 5 Q12 2 15 3"],
  soulWake: ["#51757b","#a9c1b7","M-20 2 Q-11 -4 -4 -3 Q6 -7 18 -4 Q11 0 4 0 Q-5 1 -9 4 L-17 6Z","M-17 4 Q-6 -2 -1 0 M4 2 Q11 -1 16 -2"],
  boneSuture: ["#65584e","#af9b7f","M-19 5 L-14 -3 -5 -5 -2 -7 7 -3 16 -5 20 0 13 6 5 6 0 9 -7 7 -15 9Z","M-14 5 L-9 2 M1 5 L5 2 8 3"],
  coffinHem: ["#694e40","#aa8160","M-22 -2 L10 -11 20 -7 23 2 13 8 -15 13 -22 7Z","M-18 5 L14 -3 M-15 9 L13 2 M-12 -4 L-11 0"],
  nicheTeeth: ["#55545a","#98948e","M-23 -5 L-17 -10 20 -10 23 -7 20 7 -19 9 -24 5Z","M-18 -6 H17 M-20 5 L17 4 M-8 6 V9 M9 4 V7"],
  meadowWicks: ["#667147","#a9a76a","M-18 5 Q-12 3 -16 -2 L-10 1 -11 -6 -5 1 2 -4 0 3 11 -3 8 4 18 1 13 7 4 8 -4 10 -14 9Z","M-12 7 L-7 4 M5 7 L12 4"],
  valeCalyx: ["#576a4f","#a3a683","M-19 6 Q-17 -2 -8 -4 Q-3 0 -3 3 Q2 -6 9 -8 Q10 -1 6 3 Q15 -2 20 1 Q15 8 5 8 L-8 11Z","M-14 6 L-7 1 M5 5 L11 3"],
  heartwoodBark: ["#674f3c","#a78b62","M-23 5 L-17 0 -18 -7 -14 -4 -11 -1 1 -5 6 -11 8 -8 5 -4 17 -9 22 -8 17 -4 21 -2 8 3 -7 7 -16 11Z","M-18 7 Q-7 2 3 -1 M-14 -3 L-11 1 M9 -3 L17 -6"],
  hollowGills: ["#625447","#998265","M-20 8 L-14 -1 -3 -3 4 -7 13 -8 19 -13 20 -8 15 -3 9 -2 8 1 -9 7 -17 11Z","M-16 8 L-7 3 0 2 M5 -4 L15 -7"],
  aphidCotton: ["#69714b","#9ca773","M-17 8 L-13 3 -15 -5 -12 -8 -10 -1 -7 4 0 5 8 -3 13 -7 11 -1 7 6 16 4 14 9 2 11Z","M-11 2 L-13 -4 M5 8 L10 2"],
  honeydewCells: ["#866b4e","#bc9b6e","M-22 3 Q-21 -6 -12 -5 Q-8 -12 0 -7 Q6 -11 12 -5 Q22 -7 23 2 L19 7 12 6 6 10 -5 8 -14 9Z","M-19 3 Q-17 -3 -12 -2 M7 5 Q13 1 18 3"],
  rootFleece: ["#66543e","#a38d67","M-22 6 Q-14 -2 -8 -1 L-12 -9 -7 -6 -2 0 6 -2 10 -9 14 -11 12 -5 21 -6 18 -2 9 1 4 6 -7 6 -15 10Z","M-18 6 Q-12 1 -7 2 M5 3 L11 -2"],
};

export const paintSwarmHabitat: GroupPainter = ({ctx,world}, group, def) => {
  const motif = def.params!.motif as SwarmRise;
  const [soil,highlight,body,detail] = beds[motif];
  const key = 'world:'+motif;
  for (const site of group) {
    ctx.save();ctx.translate(site.pos.x,site.pos.y);
    const scale=LITE_CFG.appearance.radius/23;
    ctx.scale(scale,scale);ctx.lineCap='round';ctx.lineJoin='round';
    if (motif==='bloodRunlets') ctx.globalAlpha*=.62;
    plate(ctx,body,soil,'#302d29',1.1);
    ink(ctx,detail,highlight,1);
    // The same moving parts settle back onto this footing at the last frame.
    // A remote viewer can also draw the active assembly straight from its snapshot.
    if (motif==='bloodRunlets') ctx.globalAlpha/=.62;
    if (!world.flashes.some(f => f.swarmSite && f.fx===key && f.pos.x===site.pos.x && f.pos.y===site.pos.y)) figures[motif](ctx,0);
    ctx.restore();
  }
};

function drawStray(c:Brush,t:number,motif:SwarmRise):void {
  const color=beds[motif][1];
  switch(motif){
    case 'drainSlats':
      for(let i=0;i<5;i++)at(c,-8+i*3,(i%2?2:-2),-.3,()=>{
        const v=ease((t-i*.08)/.45);c.globalAlpha*=Math.sin(Math.PI*v);
        oval(c,0,0,1.65,1.1,'#96ada4');oval(c,1.4,-1.25,.65,.48,'#c2cdbd');});
      break;
    case 'brackenLanterns':case 'meadowWicks':case 'valeCalyx':case 'heartwoodBark':case 'hollowGills':
    case 'soulWake':case 'coalCrust':
      for(let i=0;i<4;i++)mote(c,i-2,0,t,i,(i-1.5)*4.5,-8-i*1.5,
        motif==='coalCrust'?'#ffbc74':motif==='soulWake'?'#c0dde3':'#dbeaa0');
      break;
    case 'bloodRunlets':case 'honeydewCells':
      for(let i=0;i<4;i++)mote(c,-i*2,0,t,i,2-i,3+i*1.4,motif==='bloodRunlets'?'#d27c77':'#debd7c');
      break;
    case 'aphidCotton':case 'rootFleece':
      for(let i=0;i<3;i++)at(c,-4+i*4,-6*t,Math.sin(i+t*5)*.65,()=>{
        ink(c,'M-2 1 Q-1 -2 1 -1 L3 -2','#d7d5be',1.1);});
      break;
    default:
      for(let i=0;i<5;i++)grit(c,i-2,1,t,i,(i-2)*3,3+i%2*3,color);
  }
}

export function drawSwarmRise(c:Brush,f:EffectVoiceFlash,t:number,motif:SwarmRise):void {
  const settle=ease((t-.73)/.27);
  const radius=f.swarmSite ? LITE_CFG.appearance.radius+(f.radius-LITE_CFG.appearance.radius)*Math.sin(Math.PI*t) : f.radius;
  c.save();c.translate(f.pos.x,f.pos.y);
  c.scale(radius/23,radius/23);c.lineCap='round';c.lineJoin='round';
  if (!f.swarmSite) c.globalAlpha*=ease(t/.16)*(1-ease((t-.66)/.34));
  if (f.swarmSite===false) drawStray(c,t,motif);
  else figures[motif](c,f.swarmSite ? t*(1-settle) : t,t);
  c.restore();
}
