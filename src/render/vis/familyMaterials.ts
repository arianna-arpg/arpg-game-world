import type { RimPainter } from './conditionMaterials';
import { drawMetalSpike, metalSpikePalette } from './metalSpikes';

type Brush=Parameters<RimPainter>[0];
const fract=(t:number)=>t-Math.floor(t);
const sat=(t:number)=>Math.max(0,Math.min(1,t));

function flame({c,sway}:Brush,x:number,y:number,h:number,w:number,paint:string,lean=0){
  c.beginPath();c.moveTo(x,y);
  c.bezierCurveTo(x-w*1.6,y-h*.22,x+w*.23,y-h*.67,x+w*(lean+sway*.65),y-h);
  c.bezierCurveTo(x+w*.33,y-h*.56,x+w*1.78,y-h*.19,x,y);
  c.fillStyle=paint;c.fill();
}

function ash({bead,phase,angle}:Brush,x:number,y:number,n:number,paint:string){
  for(let i=0;i<n;i++){
    const t=fract(phase*2+i/n);
    bead(x+10*Math.sin(i*13.72+angle+t*3),y-21*t,2*Math.sin(Math.PI*t),paint,1.42);
  }
}

function glint({stone}:Brush,x:number,y:number,r:number,paint:string){
  stone(paint,x-r,y,x-r*.23,y-r*.24,x,y-r*1.65,x+r*.23,y-r*.24,
    x+r,y,x+r*.23,y+r*.24,x,y+r*1.65,x-r*.23,y+r*.24);
}

// The same steel ferrule stays at the edge on all six points. The silhouette
// beyond it identifies the next hit that can dislodge a stored wound.
function socket({line,bead,c,ink,pale,reveal}:Brush){
  c.translate(-8*(1-reveal),0);
  line(ink,14,-5,0,7,0);
  line('#778694',8,-5,0,7,0);
  line('#d8e4ef',2,-4,-2,7,-2);
  line(ink,6,5,-10,5,10);
  line('#bf935a',3,5,-10,5,10);
  bead(5,0,3.5,ink);bead(5,0,2,pale);
}

function steam({c,phase,tip}:Brush,x:number,y:number,tilt:number,strength=1){
  const t=fract(phase*2+tilt*.37);
  c.save();c.globalAlpha*=Math.sin(t*Math.PI)*strength;
  c.beginPath();c.moveTo(x,y-5*t);
  c.bezierCurveTo(x-tilt*6,y-8,x+tilt*8,y-13*t,x,y-12-11*t);
  c.strokeStyle=tip;c.lineWidth=2.8-1.3*t;c.stroke();c.restore();
}

export const familyMaterials={
  kindling(b){
    const {ink,color,pale,tip,sway,breath,bead}=b;
    flame(b,14,20,44,18,ink);
    flame(b,14,20,41+5*breath,15,color);
    flame(b,20,18,31,9,'#e8441a',1.2);
    flame(b,8,17,25,8,'#ffb11c',-.85);
    flame(b,14,19,29+sway*4,9,pale);
    bead(14,11,4.6,tip,1.48);
    ash(b,15,-8,5,tip);
  },
  soulFlame(b){
    const {c,ink,pale,tip,line,stone,bead,breath,sway}=b;
    c.translate(0,sway*2);
    flame(b,14,14,42+3*breath,16,'#bb4820');
    flame(b,15,12,36,12,pale);
    for(const d of [-1,1]){
      c.save();c.translate(15,4);c.scale(d,1);
      line('#91d9c3',2,3,8,7,15,4+sway*2,23);
      c.restore();
    }
    bead(15,0,11,ink,1.12);bead(15,-2,9,'#a5efe5');
    stone('#a5efe5',8,1,22,1,19,14,15,11,11,14);
    for(const d of [-1,1]){
      bead(15+d*4,-2,2.65,ink,1.44);
      bead(15+d*4,-2,1,tip);
    }
    bead(15,6,1.9,ink,1.6);
    ash(b,16,-10,4,'#b7faed');
  },
  wildFront(b){
    const {c,mid,ink,color,pale,line,stone,sway,tip}=b;
    stone(ink,-2,25,0,9,8,3,17,13,29,9,23,20);
    line(mid,3,-2,18,7,13,22,17,28,11);
    for(let i=0;i<4;i++){
      const x=2+6*i,h=25+10*Math.sin(i*2+b.angle);
      c.save();c.translate(x,13);c.rotate(.18+.12*sway);
      flame(b,0,1,h+8,9,'#d9421f',1);
      flame(b,0,0,h+3,7,color,1.3);
      flame(b,0,0,h*.76,4.5,pale);
      line(ink,3,0,6,0,-9,-3,-14);
      line('#97ad4b',1.8,0,4,4,-8);
      c.restore();
    }
    ash(b,16,-9,4,tip);
  },
  cometTrail(b){
    const {c,ink,mid,color,pale,tip,stone,line,bead,phase,sway}=b;
    c.translate(11+sway*2,5+6*sway);c.rotate(.39);
    stone(mid,-9,0,-8,-25,-3,-17,0,-39,5,-21,10,-33,8,2);
    stone('#ff793a',-7,0,-6,-20,0,-13,4,-29,7,1);
    line(pale,2,1,0,1,-21);line(color,1.5,8,0,10,-19);
    for(let i=0;i<3;i++){
      const t=fract(phase*3+i/3);
      bead(i*8-9,-7-22*t,1.8*Math.sin(t*Math.PI),tip,1.6);
    }
    bead(0,0,10,ink);bead(0,0,8,color);
    glint(b,0,0,10,tip);
  },
  charScale(b){
    const {ink,stone,line,pale,bead,breath,tip}=b;
    // A charred shell with an irregular branching fracture. Keep a dark
    // crust around the fissure even on bright ground.
    stone(ink,3,-15,12,-24,25,-18,30,-4,23,16,11,23,2,14,-2,1);
    stone('#54423b',4,-12,13,-21,23,-16,12,-9,15,-1,2,7);
    stone('#413436',16,-9,25,-14,28,-4,22,8,18,4);
    stone('#604538',4,11,13,3,20,10,11,19);
    line('#ad6b44',1.5,3,1,4,-12,13,-20);
    for(const [paint,w] of [['#eb431c',3.4],[pale,1.3]] as const){
      line(paint,w,20,-21,12,-10,17,0,10,7,14,18);
      line(paint,w,16,0,23,-3,28,1);
      line(paint,w,13,-8,6,-4,2,-6);
    }
    bead(16,0,1.5+breath,tip);
    ash(b,14,-5,5,'#ffaf41');
  },
  sulphur(b){
    const {c,color,mid,pale,ink,tip,stone,line}=b;
    for(const d of [-1,1,0]){
      c.save();c.translate(14,20);c.rotate(d*.53);
      const h=d?18:30;
      stone(ink,-6,2,-7,-h+8,0,-h-1,8,-h+8,6,2);
      stone(mid,-4,0,-5,-h+8,0,-h,5,-h+8,4,0);
      stone(color,0,-h,5,-h+8,2,-2,0,-6);
      line(pale,1.6,-5,-h+9,0,-h+1,4,-h+8);
      line(tip,1.3,-3,-h+9,-3,-h+15);c.restore();
    }
    steam(b,7,-6,-1);steam(b,16,-10,1);steam(b,24,-4,2);
  },
  boilingWave(b){
    const {c,ink,mid,pale,tip,color,bead,line,phase,breath,detail}=b;
    const bank=detail?.bank??0;
    c.translate(0,2*breath);
    for(let j=0;j<3;j++){
      const y=7*j;
      c.beginPath();c.moveTo(-2,7+y);
      c.bezierCurveTo(13,8+y,16,-13+y,27,-3+y);
      c.quadraticCurveTo(30,5+y,21,3+y);
      c.strokeStyle=ink;c.lineWidth=7;c.stroke();
      c.strokeStyle=j?mid:pale;c.lineWidth=4;c.stroke();
      line(color,1.6,-1,6+y,10,3+y,19,-4+y);
    }
    for(let i=0;i<3;i++){
      const t=fract(phase*2+i/3);
      bead(7+i*8,-6-14*t,2.4*Math.sin(Math.PI*t),tip);
      steam(b,6+9*i,-4,i-1.5,.7+.3*bank);
    }
    if(bank>0){
      const radius=3+8*bank;
      bead(15,10,radius+2,ink);bead(15,10,radius,'#ff8141');
      bead(13,8,radius*.52,'#ffe599');
    }
  },
  lance(b){
    const {c,color,tip,breath,line}=b;
    socket(b);
    c.translate(8,0);
    for(const d of [-1,1]){
      c.save();c.translate(-5,5*d);c.rotate(.68*d);
      drawMetalSpike(c,16,3.35,metalSpikePalette('#8497ad'));c.restore();
    }
    drawMetalSpike(c,25,5,metalSpikePalette(color));
    line(tip,1,2,-1,18,-1);glint(b,3+15*breath,-1,2.7,tip);
  },
  barbed(b){
    const {ink,mid,pale,tip,stone,line,bead,sway}=b;
    socket(b);
    stone(ink,3,-17,34,0,3,17,8,4,8,-4);
    stone(mid,6,-13,31,0,6,13,11,3,11,-3);
    stone(pale,6,-13,31,0,12,-1);
    line(tip,1.5,6,-13,30,0);
    line(ink,2.3,10,0,26,0);
    bead(14,0,4.5,ink);bead(14,0,3,'#d7a151');bead(14+sway,-1,1.4,tip);
  },
  forge(b){
    const {c,ink,color,tip,pale,stone,line,sway}=b;
    socket(b);
    for(const d of [-1,1]){
      c.save();c.translate(13,0);c.scale(1,d);
      flame(b,2,1,20+sway*3,10,color,.72);
      flame(b,2,1,14,6,pale,.72);
      c.restore();
    }
    stone(ink,6,-8,33,0,6,8,10,0);
    stone('#bb3b21',9,-6,31,0,9,6,15,0);
    line(tip,2,13,-3,29,0,13,3);
    ash(b,15,-4,3,pale);
  },
  rime(b){
    const {c,mid,pale,tip,color,stone,line,breath}=b;
    socket(b);
    for(const d of [-1,1]){
      c.save();c.scale(1,d);
      stone(mid,5,-3,9,-23,15,-8,24,-15,18,-2);
      stone(color,7,-5,9,-21,11,-8,23,-14,14,-1);
      line(tip,1.4,8,-6,9,-20);c.restore();
    }
    stone('#2c5b85',4,0,12,-10,33,0,12,10);
    stone(pale,6,0,12,-8,31,0);
    stone(color,6,0,31,0,12,8);
    line(tip,1.6,13,-7,24,-2);
    glint(b,12,0,3+breath*2,tip);
  },
  forkbolt(b){
    const {c,color,tip,ink,line,bead,stone,angle,breath}=b;
    socket(b);
    for(const d of [-1,1]){
      c.save();c.scale(1,d);
      stone(ink,5,-3,11,-13,31,-11,14,-6,8,2);
      stone('#b79754',6,-3,12,-11,30,-11,13,-7,8,0);
      line(tip,1.5,7,-3,12,-10,24,-11);
      bead(22,-10,2.2,color);c.restore();
    }
    const x=17+3*Math.sin(angle*3);
    for(const w of [4,1.3])line(w>2?color:tip,w,22,-10,x,-1,x+7,-3,22,10);
    glint(b,22,-10,2+3*breath,tip);
  },
  thornhead(b){
    const {c,ink,mid,color,pale,tip,line,bead,sway,breath}=b;
    socket(b);
    for(const d of [-1,1]){
      c.save();c.scale(1,d);
      c.beginPath();c.moveTo(7,0);c.quadraticCurveTo(8,-19,32,0);
      c.quadraticCurveTo(10,-10,11,1);
      c.fillStyle=color;c.fill();c.lineWidth=1.6;c.strokeStyle=ink;c.stroke();
      line(pale,1.3,8,-4,13,-8,19,-8,26,-4);
      line(mid,3,12,-7,5,-15,4,-20+2*sway);
      c.restore();
    }
    bead(17,0,5+breath,ink);bead(17,0,3+breath,color);bead(18+sway,-1,1.7,tip);
  },
  venomFlask(b){
    const {c,ink,pale,mid,color,tip,line,bead,phase,stacks,stone}=b;
    c.translate(15,1);
    stone('#b27e44',-5,-24,6,-24,4,-16,-4,-16);
    c.beginPath();c.moveTo(-5,-17);c.lineTo(-5,-10);
    c.bezierCurveTo(-18,-5,-18,9,-9,14);c.lineTo(-7,20);
    c.lineTo(7,20);c.lineTo(9,14);
    c.bezierCurveTo(18,9,18,-5,5,-10);c.lineTo(5,-17);c.closePath();
    c.fillStyle=ink;c.fill();c.lineWidth=2;c.strokeStyle=pale;c.stroke();
    c.save();c.clip();
    const y=14-22*stacks;
    c.fillStyle=color;c.fillRect(-15,y,30,30);
    line(tip,1.4,-15,y,15,y);
    for(let i=0;i<5;i++){
      const t=fract(phase*2+i/5);
      bead(10*Math.sin(i*5),17-t*(17-y),1.6,mid);
    }
    c.restore();line(pale,3,-7,-17,7,-17);
    for(const d of [-1,1]){
      bead(d*5.7,3,4,'#24351d');bead(d*5,3,1,tip);
      line(ink,1.8,3*d,15,3*d,20);
    }
    stone(ink,-2,11,0,7,2,11);
  },
  lacerations({c,ink,color,tip,mid,stone,bead,line,phase,stacks}){
    for(let i=0;i<5;i++){
      const k=sat(stacks*5-i);
      if(!k)continue;
      const x=26-i%2*8;
      c.save();c.translate(2,8*i-17);c.globalAlpha*=k;
      stone(ink,-2,0,x,-10,13,1,-2,6);
      stone(color,0,1,x,-9,14,-1,0,4);
      line(tip,1,1,1,12,-3);
      c.restore();
    }
    for(let i=0;i<3;i++){
      const t=fract(phase+i/3),x=5+i*6,y=-19+40*stacks-i*2;
      const r=3.7*Math.sin(t*Math.PI);
      line(mid,1.9,x,y,x,y+10*t);bead(x,y+10*t,r,color,1.25);
      bead(x-1,y+10*t-1,.4*r,tip);
    }
  },
  electrode(b){
    const {c,ink,pale,tip,color,line,angle,bead}=b;
    const pulse=Math.pow(Math.max(0,Math.cos(5*angle)),6);
    for(const d of [-1,1]){
      c.save();c.scale(1,d);
      line(ink,7,-3,-26,9,-26,14,-16);line('#bb9654',3,-2,-26,9,-26,14,-16);
      bead(14,-16,6,ink);bead(14,-16,4,pale);c.restore();
    }
    const x=16+5*Math.sin(4*angle);
    for(const w of [5,1.7])line(w>2?color:tip,w,14,-15,x-8,3,x+7,-4,14,15);
    c.globalAlpha*=pulse;
    line(pale,1.8,x,-1,26,5,30,1);line(tip,2,x,-1,5,-6,0,1);
    glint(b,x,0,6,tip);
  },
  deathMask({c,ink,color,pale,tip,bead,stone,line,detail,sway}){
    const time=detail?.fuse??1;
    c.translate(16,-5+1.5*sway);
    bead(0,0,15,ink);bead(0,0,13,color);
    stone(pale,-11,2,11,2,7,13,-7,13);
    for(const d of [-1,1]){
      c.save();c.scale(d,1);
      stone(ink,1,1,12,-5,9,4,4,6);bead(6,1,1.8,tip);
      line(pale,2,10,-7,13,-15,10,-23);
      c.restore();
    }
    stone(ink,-3,9,0,5,3,9);
    const jaw=14+7*time;
    for(const d of [-1,1]){
      line(ink,4,d*10,5,d*8,jaw+1);
      line(color,1.7,d*10,5,d*8,jaw+1);
      line(tip,1.6,d*4,12,d*4,14);
    }
    c.translate(0,jaw);
    stone(ink,-10,-2,10,-2,7,6,-7,6);
    line(color,3,-8,0,-5,4,5,4,8,0);
    for(let j=-2;j<=2;j++)line(tip,1.6,3*j,-1,3*j,2);
  },
  severedSpell(b){
    const {c,pale,mid,color,line,stone,breath,tip}=b;
    c.translate(15,0);
    for(const d of [-1,1]){
      c.save();c.scale(d,d);c.translate(0,1+7*breath);
      stone(mid,-10,15,0,5,10,15,0,25);
      line(pale,2,-9,15,0,6,9,15,0,23,-9,15);
      line(color,2,0,14,-12,5,6,-1);
      line(tip,1,-1,12,5,15,-1,19);
      glint(b,6,-1,1+2*(1-breath),tip);
      c.restore();
    }
  },
  tarBoot({c,ink,mid,color,pale,line,stone,bead,breath,sway}){
    c.translate(14,3);
    const lift=10*breath;
    bead(0,16,16,ink,.35);bead(0,15,14,mid,.32);
    for(const x of [-9,-4,6,10]){
      const y=8-lift-(x+9)*.23;
      stone(mid,x-1,y,x+2,y,x+2,10,x+5,16,x-5,16,x-2,10);
      line(color,1.4,x-1,13,x+sway,y);
    }
    c.save();c.translate(-4,-3-lift);c.rotate(-.14-.12*breath);
    stone(ink,-8,-17,8,-17,7,-3,18,0,21,6,19,10,6,11,2,9,0,12,-8,12);
    stone('#aa6440',-6,-15,6,-15,5,-2,17,2,18,6,-6,6);
    line(pale,3,-8,-16,7,-16);line('#f7c16d',2,-6,-3,5,-4);
    line('#eab479',1.4,7,-1,15,2);
    line('#865039',3,-6,8,17,8);
    bead(2,-4,2.6,ink);bead(2,-4,1.6,pale);
    c.restore();
    bead(sway*6,14,3+breath,color,.5);
  },
} satisfies Record<string,RimPainter>;
