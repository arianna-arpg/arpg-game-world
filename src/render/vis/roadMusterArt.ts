import { type Brush, plate, ink, ease, sides } from './arrivalBrush';

// Local units follow the native torso: +X points along the bearer's facing.
// Commanders also use these same silhouettes inside the off-screen compass disc.
function metal(c: Brush, d: string, glint: string): void {
  plate(c, d, '#aa9474', '#473f37', 1.15);
  ink(c, glint, '#f0d6a2', 1.15);
}
function pivot(c: Brush, x: number, y: number, angle: number, draw: () => void): void {
  c.save(); c.translate(x,y); c.rotate(angle); draw(); c.restore();
}
function lens(c: Brush, x: number, y: number, rx: number, ry: number, fill: string): void {
  c.fillStyle=fill; c.beginPath(); c.ellipse(x,y,rx,ry,0,0,Math.PI*2); c.fill();
}
function coal(c: Brush, x: number, y: number, heat: number): void {
  lens(c,x,y,3.7,2.3+2*heat,'#ba5938');
  lens(c,x+.3,y,1.8,1.7+heat,'#ffcf73');
}

export const roadMusterArt = {
  reedCrook(c: Brush, t: number) {
    pivot(c,-1,7,-.22+.24*Math.sin(t*15),()=>{
      ink(c,'M-13 3 Q-2 2 6 -6 Q12 -13 14 -8 Q16 -4 12 -3','#4b4736',3.4);
      ink(c,'M-12 2 Q0 1 7 -7 Q12 -12 14 -8','#cbb27d',1.3);
      for(let i=0;i<3;i++) pivot(c,8+i*2,-5+i%2,.3*Math.sin(t*17-i),()=>{
        ink(c,'M0 0 L-1 5','#a58f5d',1);
        plate(c,'M-1 3 Q3 5 1 9 L-1 11 -3 8 Q-4 5 -1 3Z','#b9ae5f','#585a36',.85);
        ink(c,'M-1 5 L-1 8','#eee3a3',1);
      });
    });
  },
  chiefBuckler(c: Brush, t: number) {
    pivot(c,0,7,-.28+.44*ease(t/.6),()=>{
      plate(c,'M-10 -5 L-4 -9 5 -8 10 -3 9 5 3 9 -6 7 -11 2Z','#894e39','#48382e',1.35);
      for(let i=0;i<5;i++) pivot(c,0,0,i*Math.PI*.4,()=>{
        c.translate(0,-2.8*ease((t-i*.045)/.38));
        metal(c,'M-3 -6 L0 -10 3 -7 2 -5Z','M-1 -7 L0 -9');
      });
      plate(c,'M-4 -1 L0 -5 4 -1 2 3 -2 4Z','#c7a668','#5a4835');
    });
  },
  hordeHorn(c: Brush, t: number) {
    pivot(c,0,2,.35-.68*ease(t/.63),()=>{
      ink(c,'M-10 4 Q-6 16 7 10 L10 3','#5e302f',3.8);
      ink(c,'M-10 4 Q-6 15 6 10','#d47753',1.8);
      plate(c,'M-17 3 Q-5 8 2 0 Q7 -5 8 -12 L16 -9 Q15 0 7 6 Q-4 13 -17 6Z','#b98c52','#503f35',1.35);
      metal(c,'M7 -12 L9 -15 18 -11 17 -7Z','M9 -13 L16 -10');
      ink(c,'M-11 5 L-11 8 M-7 5 L-7 9 M1 3 L4 7','#f0cc81',1.4);
    });
  },
  rimeQuiver(c: Brush,t: number) {
    pivot(c,-4,5,-.37,()=>{
      for(let i=-1;i<=1;i++) pivot(c,0,4,i*(.12+.29*ease(t/.58)),()=>{
        ink(c,'M0 2 V-14','#c5bca9',1.45);
        plate(c,'M0 -9 L-3 -12 -3 -18 0 -15 3 -19 3 -13Z','#9cc6d0','#586c7a',.8);
        ink(c,'M0 -14 V-10','#eff4da',1);
      });
      plate(c,'M-5 -2 L5 -2 3 10 -1 13 -4 10Z','#82786e','#454951');
      ink(c,'M-4 0 L4 0 M-3 4 L3 4','#dbd4ad',1.4);
    });
  },
  graveSpade(c: Brush,t: number) {
    const up=ease(t/.55);
    pivot(c,-1,7-4*up,.64-.8*up,()=>{
      ink(c,'M-12 7 L9 -9','#554c43',3.3);ink(c,'M-12 6 L8 -9','#bba685',1.2);
      plate(c,'M3 -11 L10 -16 17 -13 17 -7 8 -3Z','#8b9494','#464953',1.3);
      ink(c,'M9 -13 L13 -12 14 -8 M7 -8 L12 -11','#d3d2c5',1.2);
      for(let i=0;i<4;i++){const slip=ease((t-.17-i*.09)/.40);c.save();c.globalAlpha*=1-slip;
        c.translate(8+i*2,-5+slip*(10+i));plate(c,'M-2 0 L0 -1.4 2 0 1 2Z','#978469','#5f5448',.7);c.restore();}
    });
  },
  graveKnell(c: Brush,t: number) {
    pivot(c,0,-8,.44*Math.sin(9*t)*Math.exp(-1.6*t),()=>{
      ink(c,'M-3 1 Q-4 -5 0 -5 Q4 -5 3 1','#c6ba9c',2.4);
      pivot(c,0,3,-.58*Math.sin(9*t-.5),()=>{ink(c,'M0 2 V16','#766976',2);lens(c,0,17,2.7,3,'#e5d3a5');});
      plate(c,'M-9 14 Q-6 11 -6 6 Q-6 0 0 0 Q6 0 6 6 Q6 11 10 14 L11 16 Q0 19 -11 16Z','#8d8398','#474353',1.35);
      ink(c,'M-4 7 Q-4 2 -1 2 M-8 14 Q0 16 9 14','#e0d4bd',1.7);
    });
  },
  spearTassel(c: Brush,t: number) {
    const stamp=ease(t/.28)-.60*ease((t-.29)/.28);
    pivot(c,0,5+3*stamp,-.39+.20*stamp,()=>{
      ink(c,'M-16 0 H14','#604836',3.3);ink(c,'M-16 -1 H12','#d3ae76',1);
      metal(c,'M9 -2 L19 0 10 2Z','M11 -1 L16 0');
      for(let i=0;i<4;i++)pivot(c,5,0,.25*Math.sin(t*14-i*.6)+i*.1,()=>{
        plate(c,'M0 0 Q-1 7 -6 11 L-5 6 -8 8 -5 3Z',i%2?'#bf7551':'#c9a46e','#714e3b',.65);
      });
    });
  },
  spiralHorn(c: Brush,t: number) {
    pivot(c,0,6,.55-.72*ease(t/.52),()=>{
      plate(c,'M-14 3 Q-15 -8 -5 -10 Q5 -13 9 -5 Q13 5 3 8 Q-4 10 -7 5 Q-10 0 -5 -4 Q-1 -7 3 -3 Q5 -1 2 2 Q1 -2 -2 -1 Q-4 2 -1 3 Q4 5 5 0 Q6 -6 0 -7 Q-8 -8 -10 0 L-9 6Z','#c2ab7a','#5c4e3e',1.25);
      ink(c,'M-12 1 Q-13 -4 -9 -7 M-4 -9 L-3 -6 M3 -8 L2 -6 M7 -4 L5 -3','#f1d6a3',1.25);
      metal(c,'M-15 1 L-9 3 -9 7 -15 6Z','M-14 2 L-10 4');
    });
  },
  herdStandard(c: Brush,t: number) {
    const drop=ease(t/.65);
    for(const side of sides)pivot(c,0,0,0,()=>{c.scale(side,1);
      ink(c,'M0 7 Q7 2 9 -4 L12 -12 M8 -2 L5 -7 5 -12 M10 -6 L15 -8 17 -13','#65513d',3.4);
      ink(c,'M1 6 Q8 1 9 -5 L12 -12 M11 -6 L15 -9','#e1c698',1.65);});
    pivot(c,0,-1,0,()=>{c.scale(1,.24+.76*drop);
      plate(c,'M-8 -3 Q0 0 8 -3 L7 10 3 13 0 7 -4 14 -7 11Z','#ab744d','#5a4438',1.1);
      ink(c,'M-5 1 L0 5 5 1 M-4 4 L0 8 4 4','#efd29b',1.45);});
  },
  sootBreath(c: Brush,t: number) {
    // Breath escapes at the cheeks and rolls back along the jaw. The facing
    // pip and the space in front of the mouth stay clear for actual attacks.
    for(const side of sides)pivot(c,6,side*4,0,()=>{
      c.scale(1,side);
      lens(c,0,0,2.2,1.4,'#643e36');lens(c,.2,.2,1.1,.7,'#ffbb73');
      for(let i=0;i<5;i++){
        const u=(t*1.25+i*.2)%1;
        c.save();c.globalAlpha*=Math.sin(u*Math.PI)*.85;
        c.translate(4*Math.sin(u*Math.PI)-10*u*u,1+u*(9+i*.75));
        c.rotate(-.5-u*.8);c.scale(.62+u*.78,.5+u*.55);
        c.fillStyle=i%2?'#b29a8e':'#93867e';
        c.beginPath();c.moveTo(-4,1);c.bezierCurveTo(-2,1,-3,-2,-1,-2);
        c.bezierCurveTo(1,-4,4,-1,3,1);c.bezierCurveTo(2,3,0,3,-1,2);
        c.bezierCurveTo(-3,3,-4,2,-4,1);c.fill();
        if(i%2===0) ink(c,'M.8 -.9 L2 -.25',i===0?'#ffd88c':'#efaa71',1.05);
        c.restore();
      }
    });
  },
  furnaceRibs(c: Brush,t: number) {
    const breath=Math.sin(Math.PI*ease(t/.95));
    for(let i=-1;i<=1;i++)coal(c,i*4,0,.3+.7*breath);
    for(const s of sides)pivot(c,0,s*2,0,()=>{c.scale(1,s);c.translate(0,3*breath);
      for(let i=-1;i<=1;i++)pivot(c,i*5,1,i*.14,()=>{
        plate(c,'M-2 -1 Q-2 5 1 7 L4 7 2 4 1 -1Z','#65504a','#3c3533',1);
        ink(c,'M0 0 Q0 4 2 6','#eea273',1.05);});});
  },
  pyreThurible(c: Brush,t: number) {
    pivot(c,0,-12,.52*Math.sin(t*7+.5)*Math.exp(-t),()=>{
      ink(c,'M0 -1 L-7 13 M0 -1 L7 13 M0 0 L0 11','#d5b295',1.35);
      plate(c,'M-9 13 L-6 9 Q0 6 6 9 L9 13 7 19 2 22 -3 22 -8 18Z','#6e4e45','#423635',1.35);
      coal(c,0,15,.6+.4*Math.sin(13*t));
      ink(c,'M-8 12 Q0 14 8 12 M-5 13 L-3 19 M1 13 L2 20 M6 13 L5 18','#e1a477',1.3);
    });
  },
  sowerLamp(c: Brush,t: number) {
    pivot(c,-2,1,0,()=>{ink(c,'M-10 5 L4 -7 Q9 -10 10 -5 Q11 -3 8 -3','#c7ab7b',2.4);
      pivot(c,8,-4,.5*Math.sin(11*t)*Math.exp(-.8*t),()=>{
        ink(c,'M0 0 V4','#bba77e',1.6);
        plate(c,'M-6 6 L-2 3 2 3 6 6 5 13 1 16 -4 14Z','#997449','#493d32',1.1);
        for(let i=-1;i<=1;i++)lens(c,i*2.7,9+Math.abs(i),.85,1.8+ease(t/.32),'#ffe099');
      });});
  },
  titheScales(c: Brush,t: number) {
    ink(c,'M0 7 V-7 M-3 7 H3','#826247',2.4);
    pivot(c,0,-4,.28*Math.sin(t*9+.6)*Math.exp(-t),()=>{
      metal(c,'M-13 -1 Q-6 -3 0 -1 Q7 -3 13 -1 L12 1 1 1 -1 2 -12 1Z','M-11 -1 L-5 -1 M4 -1 L11 -1');
      for(const side of sides)pivot(c,side*10,0,-.14*Math.sin(t*9),()=>{
        ink(c,'M0 0 L-4 8 M0 0 L4 8','#bca477',1.05);
        plate(c,'M-5 8 Q0 7 5 8 Q4 13 0 13 Q-4 13 -5 8Z','#b68e51','#63503b',1);
        lens(c,0,8,2.7,1.8,side===1?'#efe0a4':'#d89a4c');});});
  },
  wickerBeacon(c: Brush,t: number) {
    const open=ease(t/.65);
    ink(c,'M-4 -8 Q-6 -16 0 -16 Q6 -16 4 -8','#d0b175',2.4);
    plate(c,'M-9 -7 L0 -11 9 -7 7 9 0 14 -7 9Z','#886139','#514530',1.4);
    lens(c,0,0,3.1+2*open,8,'#efac53');lens(c,0,1,1.5+open,4.8,'#fff1a5');
    for(const s of sides)pivot(c,0,0,0,()=>{c.scale(s,1);c.translate(3*open,0);
      plate(c,'M0 -9 L6 -7 5 8 0 12 2 3Z','#aa844b','#655034',.9);
      ink(c,'M1 -5 L5 -3 M1 -1 L5 1 M2 4 L4 5','#ead199',1.05);});
  },
  lancerBarbs(c: Brush,t: number) {
    pivot(c,0,6,-.25,()=>{
      for(let i=0;i<4;i++){const extension=ease((t-i*.075)/.40);
        pivot(c,-7+i*(3+3*extension),0,0,()=>{
          plate(c,'M-3 -2 L2 -3 7 0 2 1 0 4 -1 1 -3 1Z',i%2?'#c4ba83':'#989765','#515641',1.05);
          ink(c,'M-1 -2 L2 -2 5 -.5','#eee4ae',.95);});}
    });
  },
  venomBladders(c: Brush,t: number) {
    for(const s of sides)pivot(c,3,s*5,0,()=>{c.scale(1,s);
      const swell=.8+.28*Math.sin(t*8+s*.5);
      c.scale(swell,swell);
      plate(c,'M4 -1 Q9 1 7 6 Q4 12 -3 9 Q-8 7 -6 2 Q-4 -2 1 -1Z','#92aa58','#4c6346',1.15);
      ink(c,'M-4 3 Q-2 0 1 1 M0 7 Q4 7 5 4','#d8e299',1.2);
      lens(c,3,2,1.25,1,'#ecedb5');});
  },
  shrillCase(c: Brush,t: number) {
    const open=ease(t/.55);
    for(let i=-3;i<=3;i++)pivot(c,i*2.55,0,0,()=>{
      const h=(1-Math.abs(i)*.17)*(5+1.4*Math.sin(t*23+i));
      c.scale(1,h);plate(c,'M-1 0 Q0 -1.4 1 0 Q0 1.4 -1 0Z','#ddb95b','#786e40',.27);});
    for(const s of sides)pivot(c,0,s*(2+4*open),s*.12*open,()=>{c.scale(1,s);
      plate(c,'M-13 0 Q-10 8 -1 9 Q10 10 13 2 L5 0 -4 1Z','#818c50','#4d5742',1.15);
      ink(c,'M-9 3 Q0 10 9 4 M-7 1 L-3 5 M1 2 L5 6','#ccce86',1.2);});
  },
  longshotSight(c: Brush,t: number) {
    pivot(c,-1,6,-.25-.38*ease(t/.60),()=>{
      ink(c,'M-11 -8 Q-2 -7 3 0 Q8 7 14 8','#514339',3.0);
      ink(c,'M-11 -8 Q-2 -7 3 0 Q8 7 14 8','#d1ae76',1.45);
      ink(c,'M-11 -8 L1 3 14 8','#e0cfb4',.82);
      metal(c,'M2 2 L1 -4 0 -7 3 -9 6 -7 6 -4 4 -3 5 1Z','M2 -7 L4 -8');
      lens(c,3.5,-6,1.45,1.4,'#614d3f');
      const glint=Math.sin(Math.PI*ease((t-.22)/.46));c.globalAlpha*=glint;
      ink(c,'M1 -9 L6 -9 M3.5 -11 V-7','#fff0bd',1.2);
    });
  },
  butcherSteel(c: Brush,t: number) {
    pivot(c,0,6,-.65,()=>{ink(c,'M-9 6 L8 -8','#66564a',3);ink(c,'M-8 5 L8 -8','#decab0',1.5);});
    pivot(c,-1,5,.35+.45*Math.sin(t*10),()=>{
      ink(c,'M-13 3 L-5 1','#9c7555',3.4);
      plate(c,'M-6 -1 L9 -6 12 1 9 4 6 3 5 5 -3 7Z','#aa9d8c','#504642',1.25);
      ink(c,'M-2 5 L4 3 M7 2 L10 0','#f3dfbe',1.45);lens(c,7,-3,.9,1,'#534a41');});
  },
  howlingHide(c: Brush,t: number) {
    const lift=ease(t/.57);
    pivot(c,0,0,-.20*lift,()=>{
      plate(c,'M-12 -5 L-15 -12 -8 -10 -4 -13 1 -10 6 -11 8 -5 14 -2 13 1 6 3 -2 3 -7 8 -13 11 -10 4 -16 6Z','#b68d66','#55443b',1.25);
      for(const [x,y] of [[-9,-5],[-4,-7],[-6,0],[-11,3],[0,-5]])lens(c,x,y,1.6,1.15,'#654e3f');
      ink(c,'M3 -5 L7 -4 M8 -2 L12 -1','#eccea0',1.45);
      pivot(c,0,2,.36*lift,()=>{
        plate(c,'M0 -1 L5 0 7 -2 8 0 12 -1 12 2 7 4 1 3Z','#dbc5a2','#705e4d',.95);
        ink(c,'M2 1 L6 2','#f4dfb7',1);});
    });
  },
};
