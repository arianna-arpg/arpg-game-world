import type { ReinforcementMotif } from '../../data/worldMoments';

import { type Brush, type Animation, plate, ink, ease, sides } from './arrivalBrush';
import { rouseArt } from './rouseArt';
import { roadMusterArt } from './roadMusterArt';

function sunkenOars(c: Brush, age: number): void {
  const pull = ease(age / .64);
  c.save(); c.translate(-1, 4); c.rotate(-.45 + .86 * pull);
  plate(c, 'M6 -5 L7 -4 -4 7 -6 12 -14 19 -16 18 -15 13 -7 7Z', '#976e4b', '#423d37', 1.15);
  ink(c, 'M5 -3 L-6 8 M-8 11 L-14 17', '#dec49a', 1.1);
  c.translate(-11, 14);
  for (let i=0;i<3;i++) {
    const drain=ease((age - i*.08)/.69);
    c.save(); c.translate(-3-i*2-drain*4, i+drain*(4+i));
    plate(c,'M0 -2.1 Q2 -.1 1.1 1 Q-.6 2 -1.2 .4Z','#a6d0cc','#688f94',.52);c.restore();
  }
  c.restore();
}

function silkCradle(c: Brush, age: number): void {
  const pull = ease(age / .64);
  for (let i=0;i<4;i++) {
    c.save(); c.rotate(i * Math.PI / 2 + .36);
    c.translate(2 * pull, 0); c.scale(1, 1.26 - .3 * pull);
    ink(c, 'M6 -7 Q10 -2 17 -1 Q10 1 6 7 M8 -4 Q12 -1 17 -1 M7 4 Q11 2 15 0', '#483f40', 2.1);
    ink(c, 'M6 -7 Q10 -2 17 -1 Q10 1 6 7 M8 -4 Q12 -1 17 -1', '#d0c6af', 1.05);
    plate(c, 'M14 -1 L18 -3 20 -2 16 1Z', '#958570', '#594b45', .72); c.restore();
  }
}

function ashVents(c: Brush, age: number): void {
  const open = ease(age / .48);
  for (const side of sides) {
    c.save(); c.scale(side, 1); c.translate(open * 3, 0);
    plate(c, 'M4 10 L3 3 7 -5 11 -6 9 0 13 6 10 11Z', '#625348', '#3c3531', 1.2);
    ink(c, 'M4 8 L5 3 8 -3', '#e4a365', 1.7); c.restore();
  }
  c.save(); c.translate(0, -ease(age / .84) * 7); c.scale(.55 + open * .45, .4 + open * .67);
  plate(c, 'M-5 1 Q-8 -4 -3 -8 Q0 -12 -2 -16 Q4 -13 2 -8 Q7 -9 7 -13 Q11 -3 3 1Z', '#cb7451', '#77493c');
  ink(c, 'M0 -1 Q-2 -5 2 -8', '#ffd294', 1.6); c.restore();
}

function reedBlind(c: Brush, age: number): void {
  for (const side of sides) {
    c.save(); c.scale(side, 1); c.translate(9, 9); c.rotate(.53 * ease(age / .63));
    ink(c, 'M0 1 Q0 -8 -3 -20 M3 1 Q3 -11 2 -18', '#4b5638', 2);
    plate(c, 'M-1 -7 Q-9 -11 -9 -18 Q-2 -15 -1 -7Z M1 -10 Q6 -20 9 -21 Q8 -14 1 -10Z',
      '#859a63', '#46563e', .85);
    ink(c, 'M-7 -16 L-1 -8 M3 -4 l3 -.5 M-3 -18 l2 -.5', '#d2c38c', 1.05); c.restore();
  }
}

function riftEnamel(c: Brush, age: number): void {
  const gape = ease(age / .56);
  for (const side of sides) {
    c.save(); c.scale(side, 1); c.translate(7 * gape, 0);
    plate(c, 'M0 -17 Q8 -11 8 -1 Q10 9 0 16 L2 8 0 3 2 -4Z', '#50404b', '#302d38', 1.3);
    ink(c, 'M1 -14 L4 -7 2 -1 4 7 1 13', '#ef8c69', 1.8);
    plate(c, 'M3 -10 L-2 -8 3 -6Z M3 -2 L-3 0 3 3Z M3 5 L-1 8 2 10Z', '#d2c4ae', '#5a4140', .72); c.restore();
  }
}

function warrenBreach(c: Brush, age: number): void {
  const heave = ease(age / .48);
  c.translate(0, 1.6 - heave * 2); c.scale(1, .47 + heave * .53);
  plate(c, 'M-16 7 Q-18 -3 -9 -9 Q1 -14 10 -8 Q17 -4 15 5 L12 6 Q11 -3 3 -4 Q-7 -6 -12 6Z', '#937556', '#443a32', 1.3);
  ink(c, 'M-14 1 Q-12 -6 -6 -7 M-4 -9 L1 -10 M5 -8 Q11 -6 13 -2', '#ceb68a', 1.25);
  ink(c, 'M-11 -4 l2 4 -1 3 M7 -6 l-2 4 2 4 M5 -2 l-2 1', '#b3a17b', 1);
  c.translate(-2 * heave, 2 * heave);
  plate(c, 'M-16 6 l3 -2 3 2 -3 2Z M14 6 l3 -1 1 2 -3 1Z', '#ac9170', '#5f5044', .8);
}

function hackleFan(c: Brush, age: number): void {
  const spread = ease(age / .44) - .37 * ease((age - .52) / .42);
  for(let i=-2;i<=2;i++){
    c.save(); c.translate(-4, 0); c.rotate(i * (.12 + spread * .26));
    plate(c, 'M2 0 Q-5 -5 -14 -3 L-18 -1 -15 2 -12 1 -11 3 Q-5 4 2 0Z',
      i%2?'#d9b889':'#ad7958','#674c40',.8);
    ink(c, 'M-14 -2 l3 3 M-10 -2 l3 3 M-14 0 L0 0', '#685141', .8); c.restore();
  }
}

function rimeRuff(c: Brush, age: number): void {
  const flare=ease(age/.5);
  for(const side of sides){
    c.save(); c.scale(1,side); c.translate(2,5); c.rotate(-.28*flare);
    plate(c,'M5 -1 Q4 4 -1 7 L-9 11 -6 6 -14 9 -8 3 -15 4 -7 -1Z','#8cb5c7','#4a7388',1);
    ink(c,'M2 2 L-7 7 M-2 1 L-10 4 M-1 5 L-6 9','#e2f5eb',1.25); c.restore();
  }
}

function skateCuts(c: Brush, age: number): void {
  const carve=ease(age/.54);
  // Two side-mounted runners, both cutting back along the same line of travel.
  for(const side of sides){
    c.save(); c.translate(side*2,side*(6+2*carve));
    plate(c,'M9 -1 Q12 -2 12 -4 Q14 1 9 2 L-7 3 -12 1 -7 .5Z','#b3dbe4','#5a7d93',.82);
    ink(c,'M10 1 L-8 2','#e3f4ee',1.05);
    c.scale(.45+.55*carve,1);
    ink(c,'M-10 2 Q-17 3 -23 1','#a5d3dc',.88);
    c.translate(-3*carve,side*1.5*carve);
    plate(c,'M-12 0 l-3 -2 1 2.6Z M-18 3 l-2 2 3 -1Z M-21 0 l-1 -1 -1 1Z','#cde7e7','#77999f',.5);c.restore();
  }
}

function choirPinions(c: Brush, age: number): void {
  const fold=ease(age/.72);
  for(const side of sides){
    c.save(); c.scale(1,side); c.translate(0,8); c.rotate(-.52+.68*fold);
    for(let i=0;i<3;i++){
      c.save();c.rotate(-i*.24);c.translate(i*1.8,i*1.1);
      plate(c,'M3 0 Q-1 5 -12 6 L-16 4 Q-8 4 -5 0Z','#e6d6ad','#9c804a',.9);
      ink(c,'M-14 4 Q-9 5 -7 4','#fff0be',1.2);c.restore();
    }c.restore();
  }
}

function reedWake(c: Brush, age: number): void {
  const wake=ease(age/.65);
  for(const side of sides){
    c.save(); c.scale(1,side);c.translate(-2*wake,5+3*wake);
    ink(c,'M-16 5 Q-5 9 11 -2 M-13 8 Q-5 10 0 8','#a2c4a1',1.2);
    c.translate(-5,3);c.rotate(-.52*wake);
    plate(c,'M0 2 Q-2 -3 -6 -8 Q0 -7 1 -1 Q3 -5 6 -6 Q5 -1 0 2Z','#809d61','#425f49',.9);
    c.restore();
  }
}

function kilnScutes(c: Brush, age: number): void {
  for(let i=0;i<4;i++){
    const lift=ease((age-i*.065)/.46);
    c.save();c.translate(6-i*4.7,-2+i*.36);c.rotate(lift*.23);
    c.scale(1,.43+.57*lift);
    plate(c,'M3 0 L0 -8 -7 -12 -5 -4 -3 1Z','#645046','#382f30',1);
    ink(c,'M-5 -9 L-3 -3 2 0','#ffb16e',1.35);c.restore();
  }
}

function debtorChain(c: Brush, age: number): void {
  const taut=ease(age/.60);
  for(const side of sides){
    c.save();c.scale(side,1);
    for(let i=0;i<4;i++){
      c.save();c.translate(5+i*(2.15+1.3*taut),2+Math.sin(i*1.1)*4*(1-taut)-i*1.7);
      c.rotate(-.25-i*.06);c.scale(1,i % 2 ? .54 : 1);
      ink(c,'M-2 -2.1 H1.4 Q4 -2.1 4 0 Q4 2.1 1.4 2.1 H-2 Q-4 2.1 -4 0 Q-4 -2.1 -2 -2.1Z','#453e40',2.6);
      ink(c,'M-3 0 Q-3 -1.6 -1.6 -1.6 H1.8 Q3.1 -1.6 3.2 -.3','#c6b5a5',1.4);c.restore();
    }c.restore();
  }
}

function foldedDoors(c: Brush, age: number): void {
  const swing=ease(age/.60);
  for(const side of sides){
    c.save();c.scale(side,1);c.translate(12,0);
    ink(c,'M0 11 L0 -11 -4 -14','#ca9d7d',1.75);
    c.transform(.98-1.47*swing,-.45*swing,0,1,0,0);
    plate(c,'M0 10 L-11 8 -11 -15 0 -11Z','#71595c','#382e3d',1.25);
    ink(c,'M-2 7 L-8 6 -8 -11 -2 -9Z','#c4a580',1.1);c.restore();
  }
}

function edictScroll(c: Brush, age: number): void {
  const unfold=ease(age/.65);
  c.translate(-5,14);c.rotate(-.32);c.scale(1,.28+.72*unfold);
  plate(c,'M-4 -10 Q2 -12 6 -9 L5 5 Q4 9 -2 12 L-8 7 Q-3 5 -3 1Z','#bda18b','#4e4050',1.25);
  ink(c,'M-2 -6 L3 -6 M-2 -3 L2 -3 M-3 3 L2 4','#6c5661',.85);
  plate(c,'M-5 4 L-2 2 2 4 1 7 -3 8 -6 6Z','#a5555a','#5b3442',.9);
  ink(c,'M-1 3 L-2 5 0 6','#e2a18e',.9);
  plate(c,'M-7 -11 Q-3 -13 6 -10 L7 -8 Q3 -9 -6 -8Z','#827079','#3b3344',1);
}

function tornHush(c: Brush, age: number): void {
  const part=ease(age/.72);
  for(const side of sides){
    c.save(); c.scale(side,1);c.translate(2+6*part,0);c.rotate(part*.16);
    plate(c,'M0 -15 Q9 -13 8 -6 Q7 0 13 8 L7 6 9 13 4 9 3 15 0 5 2 -1 -1 -5Z','#597c80','#344e59',1);
    ink(c,'M2 -12 l2 2 M2 -7 l2 2 M3 -2 l2 2 M3 3 l2 2','#abc9be',.95);c.restore();
  }
}

function siegeChocks(c: Brush, age: number): void {
  const slide=ease(age/.57);
  for(const side of sides){
    c.save(); c.scale(side,1);
    ink(c,'M5 8 H17 M8 10 H18','#6f6252',1.65);
    c.translate(4*slide,0);
    plate(c,'M4 7 L7 -6 12 -8 15 6 12 9 10 7 8 9 6 7Z','#8e8271','#433f3c',1.3);
    ink(c,'M6 5 L9 -4 12 -5 M12 -1 l.5 1 M9 4 l.5 1','#d5c7a7',1.6);c.restore();
  }
}

function titheTallies(c: Brush, age: number): void {
  const settle=Math.sin(age*Math.PI*3.1)*(1-ease(age/.88));
  c.translate(-4,8);
  ink(c,'M-6 -5 Q0 3 6 -3','#a95e52',1.8);
  for(const side of sides){
    c.save(); c.translate(side*3,-1);c.rotate(side*(.19+.30*settle));
    plate(c,'M-2 0 L2 -1 3 3 2 4 3 5 2 6 3 7 2 11 -3 10Z','#c19a5a','#695039',.9);
    ink(c,'M-1 3 l2 -1 M-1 6 l2 -1 M-1 9 l2 -1','#604a3b',1);c.restore();
  }
}

function harvestTendrils(c:Brush,age:number):void {
  const uncoil=ease(age/.58);
  for(const side of sides){
    c.save();c.scale(side,1);c.translate(3,5);c.scale(.32+.68*uncoil,.46+.54*uncoil);
    ink(c,'M-2 2 Q4 -1 6 -6 C9 -17 19 -14 17 -8 Q16 -4 13 -6 Q11 -8 14 -9','#435139',2.9);
    ink(c,'M-2 1 Q4 -2 6 -7 C10 -17 19 -13 16 -8','#9ca264',1.2);
    plate(c,'M6 -5 Q1 -8 2 -14 Q8 -11 6 -5Z M9 -10 Q11 -17 15 -18 Q15 -13 9 -10Z','#a59a62','#615d3e',.9);
    c.restore();
  }
  plate(c,'M-5 7 L-7 2 -5 -1 -2 2 0 -1 3 2 6 0 4 7Z','#b38752','#644d39',1.1);
}

function linenPleats(c:Brush,age:number):void {
  const unfurl=ease(age/.53),billow=Math.sin(age*Math.PI)*3;
  for(const side of sides){
    c.save();c.scale(1,side);c.translate(-1,4);c.scale(.42+.58*unfurl,.44+.56*unfurl);
    c.rotate(-.22+billow*.09);
    plate(c,'M6 -1 Q2 2 -2 6 Q-7 11 -17 10 L-14 6 -18 6 -13 2 -9 3 -7 0Z','#d3c9cd','#82778a',1.05);
    ink(c,'M3 1 Q-3 8 -12 8 M-3 1 Q-8 5 -13 5','#f7eee5',1.1);
    c.restore();
  }
}

function seedValves(c:Brush,age:number):void {
  const u=ease(age/.62);
  for(const side of sides){
    c.save();c.scale(side,1);c.translate(3+u*4,4);c.rotate(.88*u);
    plate(c,'M-2 3 Q-6 -2 -3 -11 L0 -16 Q6 -7 4 -2Z','#a96c42','#574636');
    ink(c,'M-1 1 Q1 -6 0 -12','#e9bd77',1);c.restore();
  }
}
function basaltShards(c:Brush,age:number):void {
  const u=ease(age/.64);
  for(const [x,y,tilt] of [[-8,2,-.44],[8,-2,.48],[3,8,.2]]){
    c.save();c.translate(x*(.4+u),y);c.scale(1,.2+.8*u);c.rotate(tilt);
    plate(c,'M-4 5 L-5 -6 -1 -11 4 -7 4 3 0 6Z','#73695f','#4b4541');
    ink(c,'M-3 -6 L0 -4 3 -6 M0 -4 L0 4','#c6ae8c',.9);c.restore();
  }
}
function censerSmoke(c:Brush,age:number):void {
  const u=ease(age/.68);
  for(const side of sides){
    c.save();c.scale(side,1);c.translate(4,3-8*u);c.rotate(.16*u);
    ink(c,'M0 3 Q4 0 1 -4 Q-1 -8 4 -9 Q9 -10 7 -14','#afa8b1',2.15);
    ink(c,'M1 3 Q6 0 3 -3 M3 -8 Q7 -10 6 -12','#e1d4b8',.82);c.restore();
  }
}
function kegFuse(c:Brush,age:number):void {
  const u=ease(age/.74);
  c.save();c.translate(-10+u*13,-2+Math.sin(u*3)*2);
  ink(c,'M-3 4 Q-7 1 -7 5 Q-10 10 -14 6','#8e6c4b',2.8);
  plate(c,'M-1 0 l2 -6 1 5 5 -3 -3 5 4 1 -6 1 -2 4 0 -4 -5 0Z','#efb558','#a46c37',.65);
  c.restore();
}
function lancePrisms(c:Brush,age:number):void {
  const u=ease(age/.72);
  for(const side of sides){
    c.save();c.scale(side,1);c.translate(u*8,0);c.rotate(.26*u);
    plate(c,'M0 -13 L4 -1 1 8 -2 0Z','#efd89e','#a19176',.8);
    ink(c,'M0 -10 L1 0 1 5','#fff8d7',1);c.restore();
  }
}

function pallHem(c:Brush,age:number){
  const u=ease(age/.74);c.save();c.scale(.5+.5*u,.72+.28*u);
  for(const s of sides){c.save();c.scale(s,1);c.rotate(-.30*u);
    plate(c,'M-1 -12 Q5 -11 14 -7 L12 10 7 7 2 11Z','#76687b','#4e414f');
    ink(c,'M4 -8 L6 7 M1 8 L2 12 M8 7 L9 12','#c5aeb3',.9);c.restore();}c.restore();
}
function unburiedArms(c:Brush,age:number){
  const u=ease(age/.73);
  for(const s of sides){c.save();c.scale(s,1);c.translate(6,6);c.rotate(.72-.95*u);
    c.scale(1,.22+.78*u);
    plate(c,'M-3 5 L-3 -6 0 -9 -1 -14 1 -12 3 -15 3 -10 6 -12 4 -7 1 -5 2 5Z','#b3a388','#615952',.85);
    ink(c,'M-1 3 L0 -5 3 -8','#e0ccab',.92);c.restore();}
}
const lids={
  jarJackal:'M-7 1 L-8 -5 -5 -13 -2 -7 2 -10 3 -5 11 -2 7 1 2 2Z',
  jarFalcon:'M-7 2 Q-8 -11 0 -10 Q5 -9 6 -6 L11 -5 8 0 6 -2 2 2Z',
  jarApe:'M-7 2 L-8 -4 -6 -8 -2 -11 5 -9 7 -6 6 -2 9 0 6 3 0 2Z',
  jarVizier:'M-7 2 L-6 -6 -3 -10 3 -10 7 -5 5 -1 6 1 2 3Z',
};
function jarLid(c:Brush,age:number,lid:keyof typeof lids){
  const rise=ease(age/.65);
  c.save();c.translate(0,4);c.scale(1,.65+.35*rise);
  plate(c,'M-7 -1 L7 -1 Q11 10 4 13 L-4 13 Q-10 10 -7 -1Z','#9ba999','#58645d');
  ink(c,'M-7 1 Q0 4 7 1 M-4 8 L4 8','#e4c991',1.4);
  c.translate(0,-2-7*rise);c.rotate(-.18*rise);
  plate(c,lids[lid],'#ccae76','#645540',1);ovalDot(c,lid==='jarVizier'?2:3,-5,.9,'#403d3b');c.restore();
}
function ovalDot(c:Brush,x:number,y:number,r:number,color:string){c.fillStyle=color;c.beginPath();c.arc(x,y,r,0,Math.PI*2);c.fill();}
function reserveCarriage(c:Brush,age:number){
  const u=ease(age/.65);
  for(const s of sides){c.save();c.scale(s,1);c.translate(5+7*u,5);
    plate(c,'M-3 3 L3 -5 6 -5 6 4Z','#a28561','#554a43');ink(c,'M-4 4 L8 4','#d1b688',1);c.restore();}
  c.save();c.translate(-6+3*u,-1);c.rotate(u*.7);
  ovalDot(c,0,0,5.8,'#4a4746');ovalDot(c,0,0,4.4,'#8b8170');
  ink(c,'M0 -4 L0 4 M-4 0 L4 0','#514b42',1.1);c.restore();
}
export const reinforcementArrivals: Record<ReinforcementMotif, Animation> = {
  ...roadMusterArt,
  ...rouseArt,
  rushKnife(c,age){
    c.save();c.translate(2,-7);c.rotate(-.68+.85*ease(age/.47));
    plate(c,'M-4 1 L8 -1 13 -4 10 1 6 1 5 3 -4 4Z','#abada0','#4f5448');
    ink(c,'M3 2 L8 1 12 -3','#e6dbc1',.9);ink(c,'M-6 3 L-2 2','#8d6744',2.3);c.restore();
    const pushed=ease(age/.5)*(1-ease((age-.6)/.4));
    for(const side of sides){c.save();c.scale(1,side);c.translate(-1,5);
      for(let i=0;i<3;i++){c.save();c.translate(-6+i*5,i%2);c.rotate(-.54+pushed*(.60+i*.19));
        plate(c,'M0 0 Q3 5 1 14 Q-2 10 -1 5Z',i%2?'#91934d':'#777e49','#434936',.7);
        ink(c,'M0 3 L1 11','#b5ae70',.65);c.restore();}c.restore();}
  },
  raidPennons(c,age){
    const reach=ease(age/.45),wind=Math.sin(age*12);
    for(const side of sides){c.save();c.scale(1,side);c.translate(-1,7);c.rotate(.22+.08*wind);
      ink(c,'M0 -2 L-7 9','#64523c',2);c.translate(-6,8);c.scale(.23+.77*reach,1);
      c.rotate(-.16+side*.11*wind);
      plate(c,'M0 -2 Q-6 -5 -14 -1 L-11 1 -17 4 Q-9 3 -4 6 L0 4Z','#995948','#503c39');
      ink(c,'M-2 0 L-7 0 -5 2 -10 2','#e6c58c',.95);c.restore();}
  },
  ditchShroud(c,age){
    const loosen=ease(age/.7);c.save();c.translate(-1,0);c.rotate(-.25);
    plate(c,'M7 -6 Q1 -12 -6 -7 L-10 -2 -9 4 -5 5 -5 2 -2 4 0 0 Q0 -4 7 -4Z','#91948b','#4e5854');
    c.save();c.translate(-6,-3);c.rotate(.18+.47*loosen);c.scale(.38+.62*loosen,1);
    plate(c,'M1 -1 Q-6 -7 -11 -3 L-17 -6 -15 -1 -18 1 -11 2 Q-6 -2 0 3Z','#b1ab91','#66685c');
    ink(c,'M-2 0 Q-8 -4 -13 -1 M-9 2 L-14 3','#dad0ae',.75);c.restore();
    ink(c,'M-6 -6 Q0 -9 4 -7','#c5bd9f',1);c.restore();
  },
  graveChains(c,age){
    for(const side of sides){c.save();c.scale(1,side);c.translate(1,8);
      plate(c,'M-3 -2 L3 -2 4 2 1 3 -3 2Z','#7b756c','#464343');
      for(let j=0;j<4;j++){const swing=Math.sin(age*9-j*.68)*.31;
        c.rotate(-.18+swing);c.translate(-3.3,1.6);
        c.strokeStyle=j%2?'#918c7d':'#b1a895';c.lineWidth=1.1;
        c.beginPath();c.ellipse(0,0,2.45,j%2?1.35:.76,-.32,.25,j===3?5.1:Math.PI*2+.25);c.stroke();
      }c.restore();}
  },
  briarTangle(c,age){
    const pull=ease(age/.55);c.save();c.translate(4,-3);c.rotate(-.38+.39*pull);
    ink(c,'M-8 9 Q-3 3 5 -4 L10 -12 M1 0 L-1 -7 M7 -8 L13 -7','#675137',2.2);
    ink(c,'M5 -4 L4 -8 M-4 5 L-7 5','#cab984',.92);
    for(const [x,y] of [[9,-7],[11,-6]]){c.fillStyle='#ad6248';c.beginPath();c.ellipse(x,y+Math.sin(age*10)*.6,1.3,1.55,.2,0,Math.PI*2);c.fill();}
    for(let i=0;i<3;i++){const u=ease((age-.30-i*.13)/.52);
      c.save();c.translate(8-i*5-9*u,-8+i*5+5*u);c.rotate(i+u*2.1);
      plate(c,'M-3 0 Q0 -3 4 -1 Q2 2 -3 0Z','#bf9852','#725e3c',.6);c.restore();}
    c.restore();
  },
  hideDrums(c,age){
    for(const side of sides){c.save();c.scale(1,side);c.translate(-2,8);c.rotate(-.22);
      const beat=Math.max(0,Math.sin(age*15+side*.75));
      plate(c,'M-5 -3 Q-7 1 -4 5 Q0 8 5 4 L6 -1Z','#94664b','#574331',.92);
      ink(c,'M-4 0 L-3 4 -1 2 1 5 4 2','#dbb878',.76);
      c.fillStyle='#cfac7a';c.strokeStyle='#69543b';c.lineWidth=.8;
      c.beginPath();c.ellipse(0,-1.5,6.0,4.6-.8*beat,-.22,0,Math.PI*2);c.fill();c.stroke();
      c.save();c.translate(4,-5);c.rotate(-1+.87*beat);
      ink(c,'M2 -3 L-3 2','#79543c',1.35);c.fillStyle='#ece1aa';
      c.beginPath();c.ellipse(-3.1,2.2,1.6,1.1,-.3,0,Math.PI*2);c.fill();c.restore();c.restore();}
  },
  impBellows(c,age){
    const spread=ease(age/.46)*(1-.46*ease((age-.7)/.3));
    for(const side of sides){c.save();c.scale(1,side);c.translate(-2,6);c.rotate(.77*(1-spread));
      c.scale(1,.4+.6*spread);
      plate(c,'M4 -2 Q4 4 -3 12 L-5 8 -9 11 -9 6 -14 7 Q-9 0 -2 0Z','#ab503f','#4d353b');
      ink(c,'M3 0 L-3 11 M2 1 L-8 8 M1 1 L-12 6','#e4a05e',1);
      c.restore();}
  },
  cinderPaws(c,age){
    for(const side of sides){c.save();c.scale(1,side);const stride=Math.sin(age*12+side*1.4);
      c.translate(4+stride*2,6.5);c.rotate(.32);
      plate(c,'M-5 -2 Q-1 -4 2 -2 L5 -3 4 0 7 0 5 2 6 4 2 4 -1 3 -4 3Z','#92513b','#513a35');
      ink(c,'M-3 0 L0 1 2 0 M2 0 L4 -1 M1 2 L4 3','#ffd18a',1.1);
      for(let i=0;i<4;i++){const u=(age*1.1+i*.25)%1;c.save();c.globalAlpha*=Math.sin(u*Math.PI);
        c.translate(-2-u*16,1+Math.sin(u*5+i)*2.6);c.rotate(i+u*2);
        c.fillStyle=i%2?'#bca38a':'#e7a056';c.fillRect(-1,-.55,2,.95);c.restore();}
      c.restore();}
  },
  lanternGrin(c,age){
    const heat=ease(age/.47),mouth=ease((age-.12)/.45);c.save();
    // Match the three cuts on the baked gourd head. Its facing tick has a
    // clear lane down the right; the candlelight grows inside the rind.
    c.fillStyle='rgba(255,161,49,'+(.10+.17*heat)+')';
    c.beginPath();c.ellipse(-1,0,8.1,7.3,0,0,Math.PI*2);c.fill();
    c.save();c.scale(1,.52+.48*heat);
    for(const side of sides){c.save();c.scale(side,1);
      plate(c,'M1.2 -1.5 L3.6 -5.6 6.2 -1.1Z','#ffc251','#75452c',.68);
      ink(c,'M2.8 -2 L4.7 -2.2','#fff0a7',.8);c.restore();}c.restore();
    c.save();c.translate(-.5,2);c.scale(1,.46+.54*mouth);
    plate(c,'M-8 -1 Q-6 0 -4 1 L-3 0 -2 2 1 2 2 .6 3 1.4 7 -1 Q4 7 -1 6 Q-6 6 -8 -1Z','#ffd06b','#79482b',.8);
    ink(c,'M-5 2 Q-2 5 2 3.7','#fff3bc',.8);
    c.restore();c.restore();
  },
  harvestSheaves(c,age){
    for(const side of sides){c.save();c.scale(1,side);c.translate(-2,7);c.rotate(.24+.16*Math.sin(age*11+side));
      for(let i=0;i<5;i++){c.save();c.rotate((i-2)*(.11+.12*ease(age/.5)));ink(c,'M4 1 L-13 3','#d4ad67',1.15);
        for(let k=0;k<3;k++){c.save();c.translate(-6-k*2.8,2.2);plate(c,'M0 0 L-3.6 -2.5 -1.4 .8 -3.3 2.2Z','#e3c87e','#977547',.46);c.restore();}c.restore();}
      ink(c,'M0 -1 L0 4 M2 -1 L2 3','#925441',1.5);c.restore();}
  },
  tappingPalps(c,age){
    for(const side of sides){c.save();c.scale(1,side);c.translate(4,4);
      const tap=.5+.5*Math.sin(age*13+side*1.45);c.rotate(-.43+.52*tap);
      ink(c,'M0 0 Q5 1 9 6 L14 6','#614d43',2.05);
      ink(c,'M1 0 Q5 1 9 5 M10 6 L13 6','#dbc995',.92);
      c.fillStyle='#ecdc9a';c.beginPath();c.ellipse(14,6,1.4,1,0,0,Math.PI*2);c.fill();c.restore();}
  },
  carapaceFans(c,age){
    const open=ease(age/.47)*(1-ease((age-.61)/.36));
    for(const side of sides){c.save();c.scale(1,side);c.translate(-4,4);c.rotate(-open*.58);
      plate(c,'M5 -1 Q-3 7 -12 7 Q-7 0 -1 -2Z','#b9a65d','#645e43',.85);
      ink(c,'M2 0 L-9 5 M0 0 L-7 3','#e2ce86',.68);
      c.rotate(-open*.48);plate(c,'M5 -2 Q0 -6 -10 -3 L-13 1 Q-7 4 1 2Z','#757d48','#464c35');
      ink(c,'M2 -2 L-8 -1','#b2b474',1);c.restore();}
  },
  scentMuzzle(c,age){
    const sniff=Math.sin(age*13);c.save();c.translate(6+sniff,0);
    plate(c,'M-3 -4 Q0 -6 4 -3 L5 -1 5 1 3 4 Q-2 5 -4 2Z','#a37d5e','#594941',.8);
    plate(c,'M2 -2 L5 -1 5 1 2 2Z','#453b39','#65514a',.6);
    for(const side of sides){c.save();c.scale(1,side);c.rotate(sniff*.09);
      c.fillStyle='#5a443a';c.fillRect(-2,1,.85,.85);c.fillRect(-.4,2.7,.8,.8);
      ink(c,'M.6 2 Q3 3.8 4.3 5.4 M-1.7 2.6 Q-2 5.4 -.6 7.2','#dec4a1',.75);c.restore();}
    c.restore();
  },
  boneRattles(c,age){
    c.save();c.translate(-1,7);ink(c,'M-6 -2 Q-1 3 5 -1','#6f5442',1.6);
    for(let i=0;i<3;i++){c.save();c.translate(-5+i*4,0);c.rotate(.27*Math.sin(age*14-i*1.4)+.16*(i-1));
      c.scale(.85,.8+i*.1);ink(c,'M0 0 L0 4','#85664e',.85);
      plate(c,'M-1.6 3 Q-3 5 -1 6 L-.8 10 Q-3 12 -1.5 13 L0 12.5 1.4 13 Q3 12 1 10 L1.2 6 Q3 4 1.3 3 L0 3.8Z','#d6c4a0','#76685a',.83);c.restore();}
    c.restore();
  },
  bloodChrysalis(c,age){
    const u=ease(age/.72);
    for(const side of sides){c.save();c.scale(side,1);c.translate(3.2*u,1);c.rotate(.46*u);
      plate(c,'M0 -14 Q-10 -12 -11 2 Q-10 12 -2 14 L0 9 -2 4 0 0 -2 -4Z','#954963','#592f49');
      ink(c,'M-2 -10 Q-9 -4 -8 4 M-2 6 L-6 9','#d08692',1.05);c.restore();}
  },
  echoFist(c,age){
    const u=ease(age/.75);c.translate(9*u,8-20*u);c.rotate(-.22*u);
    plate(c,'M-5 12 L-7 5 -9 2 -10 -3 -7 -4 -6 -9 -3 -9 -1 -12 2 -11 3 -8 6 -9 8 -5 8 1 3 7 2 12Z','#97849e','#53455d');
    ink(c,'M-6 -3 L-4 0 M-2 -8 L0 -4 M3 -6 L4 -3 M-4 5 L1 6','#dfc1af',1.2);
  },
  echoSpindle(c,age){
    const u=ease(age/.7);c.translate(0,-8*u);c.rotate((1-u)*1.15);
    ink(c,'M-7 12 L7 -12','#d3b499',2.15);
    for(const side of sides){c.save();c.scale(side,1);c.rotate(-u*.55);
      ink(c,'M-1 -10 Q-12 -7 -8 0 Q-6 6 3 7','#ac8bb0',2);
      ink(c,'M-2 -8 Q-8 -5 -6 -1','#e3d0c5',.95);c.restore();}
  },
  echoHerald(c,age){
    c.translate(0,7-18*ease(age/.74));c.rotate(-.35);
    plate(c,'M-10 4 Q-1 7 2 1 L5 -10 12 -9 Q12 1 6 7 Q0 12 -10 7Z','#b79a96','#665266');
    ink(c,'M-4 6 L-3 9 M3 4 L6 7 M5 -6 L11 -5','#e6c7a0',1.4);
    ovalDot(c,8.7,-9,3.1,'#684e64');
  },
  shutRift(c,age){
    const gap=1-ease(age/.8);c.rotate(-.48);
    c.save();c.scale(.18+.82*gap,1);plate(c,'M0 -16 Q-11 -4 -6 6 L0 16 Q9 7 7 -2 Q6 -11 0 -16Z','#452b48','#be8b9f');c.restore();
    for(const side of sides){c.save();c.scale(side,1);c.translate(gap*5,0);
      ink(c,'M0 -15 Q-6 -5 -2 4 L0 15','#b98aa6',2.1);
      for(let k=0;k<4;k++){c.save();c.translate(-1.5,-8+k*5);ink(c,'M-1 -1 L4 1','#e0c0ac',.9);c.restore();}c.restore();}
  },
  peelingRift(c,age){
    const gap=ease(age/.6);c.rotate(-.47);
    for(const side of sides){c.save();c.scale(side,1);c.translate(2+gap*14,0);c.rotate(-.14*gap);
      plate(c,'M-1 -17 Q10 -9 8 0 Q8 10 -1 17 Q3 7 3 1 Q5 -8 -1 -17Z','#985f86','#4f3655');
      ink(c,'M1 -13 Q8 -5 6 2 Q6 8 1 13','#edc1b4',1.5);
      for(let k=0;k<3;k++){c.save();c.translate(4,-7+k*5);plate(c,'M1 -1 L-3 1 1 2Z','#dca9a4','#74495c',.55);c.restore();}c.restore();}
  },
  giantIceFooting(c,age){
    for(let i=0;i<4;i++){
      const lift=ease((age-i*.065)/.6);if(!lift)continue;
      c.save();c.translate(-14+i*8,(i%2)*3+5);c.scale(1,lift);
      plate(c,'M-4 -2 L0 -7 5 -5 5 3 1 7 -4 5Z','#6697ac','#41677e');
      plate(c,'M-4 -2 L0 -7 5 -5 1 -1Z','#d4e9eb','#93b5c3',.8);
      ink(c,'M1 -1 L1 6 M-2 2 L-1 1','#add7df',.9);c.restore();
    }
  },pallHem, unburiedArms, reserveCarriage,
  jarJackal:(c,t)=>jarLid(c,t,'jarJackal'), jarFalcon:(c,t)=>jarLid(c,t,'jarFalcon'),
  jarApe:(c,t)=>jarLid(c,t,'jarApe'), jarVizier:(c,t)=>jarLid(c,t,'jarVizier'),
  censerSmoke, kegFuse, seedValves, lancePrisms, basaltShards,
  harvestTendrils, linenPleats, sunkenOars, silkCradle, ashVents, reedBlind, riftEnamel, warrenBreach, hackleFan,
  rimeRuff, skateCuts, choirPinions, reedWake, kilnScutes, debtorChain, foldedDoors,
  edictScroll, tornHush, siegeChocks, titheTallies,
};
