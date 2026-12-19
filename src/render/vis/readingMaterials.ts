import type { RimPainter } from './conditionMaterials';

type Brush=Parameters<RimPainter>[0];
const tau=2*Math.PI;
const wrap=(x:number)=>x-Math.floor(x);

// A face behind cover gives the veils a common scale. Its visibility,
// and what is actually covering it, distinguish one kind from another.
function figure({c,ink,pale,tip,bead,stone,line}:Brush,x:number,y:number,light:number){
  c.save();c.translate(x,y);c.globalAlpha*=light;
  stone(ink,-12,12,-9,3,0,-2,10,4,13,12);
  line(pale,2,-11,10,-8,4,0,0,9,4,12,11);
  bead(0,-7,7,ink,1.25);bead(0,-7,5.8,pale,1.23);
  stone(ink,0,-12,5,-6,4,-1,0,2,-4,-2,-5,-7);
  line(tip,1,-3,-6,-1,-5);line(tip,1,1,-5,3,-6);
  c.restore();
}

function arch({c}:Brush,x:number,y:number,rx:number,ry:number,paint:string,width:number,from=0,to=tau){
  c.beginPath();c.ellipse(x,y,rx,ry,0,from,to);
  c.strokeStyle=paint;c.lineWidth=width;c.stroke();
}

// Slow loss of tempo, a hesitation before an action and a physical skid
// have different timings. None of these gestures implies a cast countdown.
export const readingMaterials={
  escapement(b){
    const {c,mid,ink,color,pale,tip,bead,line,stone,angle,sway,breath}=b;
    c.translate(15,-10);
    arch(b,0,0,13,13,ink,5);
    bead(0,0,12,ink);arch(b,0,0,13,13,color,2);
    for(let n=0;n<12;n++){
      c.save();c.rotate(tau*n/12);
      line(n%3?color:tip,1.5,0,-12,0,n%3?-10:-8);c.restore();
    }
    c.save();c.rotate(.38*sway);
    line(mid,4,0,12,0,34);line(pale,1.4,-1,12,-1,30);
    stone(ink,0,22,7,31,0,40,-7,31);
    stone(color,0,24,5,31,0,38,-5,31);
    stone(tip,0,24,0,34,-4,31);c.restore();
    c.rotate(angle);
    line(tip,2,0,-9,0,0,-5,4);
    bead(0,0,2.3+breath,mid);bead(0,0,1.4,tip);
  },
  falter(b){
    const {c,ink,color,pale,tip,stone,bead,line,angle,reveal}=b;
    // Opposed motions halt just before the two tips meet.
    c.translate(15,0);
    const arrest=(1-Math.cos(angle))**2*.25;
    for(const dir of [-1,1]){
      c.save();c.translate(-5,dir*26);
      c.rotate(dir*(.32+.52*arrest+.24*(1-reveal)));c.scale(1,-dir);
      line(ink,5,0,-5,0,21);line(color,2,0,-5,0,19);
      if(dir<0){
        stone(ink,-4,2,-4,16,0,24,4,16,4,2);
        stone(pale,-3,3,-3,16,0,22,3,16,3,3);
        stone(color,0,22,3,16,3,3,0,3);
        line(tip,2,-6,0,0,2,6,0);
      }else{
        line(pale,2,-4,16,0,12,4,16);
        stone(color,0,13,5,18,0,24,-5,18);
        bead(0,18,2.6,tip);
      }
      c.restore();
    }
    for(const x of [6,11]){line(ink,4,x,-4,x,4);line(tip,2,x,-4,x,4)}
  },
  skid({c,ink,mid,color,pale,tip,stone,line,bead,phase,angle,sway}){
    c.translate(0,9);c.rotate(-.16);
    stone(mid,-3,1,32,1,28,7,15,10,3,16,-4,14);
    line(pale,2,0,1,30,1);line(color,1.5,0,8,20,5);
    line(tip,1,11,11,21,6,27,6);
    for(let n=0;n<4;n++){
      const t=wrap(phase*2+n*.25);
      bead(19*(1-t),-3-7*Math.sin(t*Math.PI),1.7*Math.sin(t*Math.PI),tip);
    }
    c.translate(12+6*sway,-1-Math.pow(Math.cos(angle),4)*3);
    c.rotate(.24*sway);
    stone(ink,-8,-23,2,-23,1,-8,10,-6,13,-3,12,0,-9,0);
    line(color,2,-7,-19,-6,-5,-7,-2,9,-2);
    line(pale,2,-8,-22,2,-22,1,-9,8,-6,11,-3);
    for(let n=0;n<3;n++)line(tip,1.35,-4,-17+4*n,1,-16+4*n);
  },
  lostInsight(b){
    const {c,ink,color,mid,pale,tip,stone,line,bead,phase,sway,breath}=b;
    c.translate(16,0);
    for(const d of [-1,1]){
      c.save();c.scale(1,d);
      for(let j=0;j<3;j++){
        const t=wrap(phase+j/3);
        const x=6*Math.sin(t*tau+j),y=32-19*t;
        stone(pale,x,y-3,x+2,y,x,y+4,x-2,y);
        bead(x,y,1.8*Math.sin(Math.PI*t),tip);
      }
      line(mid,3,-8,12,8,12);line(pale,1.3,-7,12,7,12);
      c.restore();
    }
    stone(ink,-16,0,-7,-7,1,-10,14,-3,17,0,8,7,-2,9,-12,4);
    line(pale,2,-15,0,-6,-7,2,-8,10,-5,15,0);
    line(color,1.5,-15,0,-6,6,2,8,12,3);
    c.translate(4*sway,0);
    arch(b,0,0,6,6,color,2,.35,2.8);arch(b,0,0,6,6,tip,2,3.5,5.9);
    bead(0,0,2+breath,mid);bead(-1,-1,1,tip);
  },
  shieldRift({c,ink,mid,color,pale,tip,stone,line,bead,sway,breath,phase,reveal}){
    c.translate(16,1);
    for(const d of [-1,1]){
      c.save();c.translate(d*reveal*(2.3+.8*sway),0);c.scale(d,1);
      stone(ink,0,-21,14,-15,13,4,8,15,0,22,-1,6,2,0,-2,-6);
      stone(mid,0,-18,11,-13,9,5,5,13,0,17,2,6,5,0,0,-6);
      line(pale,2,0,-20,13,-14,11,5,8,13,0,21);
      line(color,1.6,1,-15,8,-11,6,7,2,12);
      for(let i=0;i<3;i++){
        const t=wrap(phase+i/3);
        bead(16*(1-t),-25+17*t,1.8*Math.sin(t*Math.PI),tip);
      }
      c.restore();
    }
    c.save();c.globalAlpha*=.35+.65*breath;
    line(color,2,0,-14,-3,-6,2,0,-1,6,0,14);c.restore();
  },
  cautery({c,ink,mid,color,pale,tip,line,stone,bead,breath,phase,reveal}){
    c.translate(15,0);
    stone(ink,-6,-16,6,-16,6,-6,16,-6,16,6,6,6,6,16,-6,16,-6,6,-16,6,-16,-6,-6,-6);
    stone(pale,-4,-14,4,-14,4,-4,14,-4,14,4,4,4,4,14,-4,14,-4,4,-14,4,-14,-4,-4,-4);
    c.save();c.globalAlpha*=reveal;
    stone('#662922',0,-14,4,-14,4,-4,14,-4,14,4,4,4,4,14,0,14);
    line(mid,4,1,-14,0,4,1,14);line(color,2.6,1,-14,0,4,1,14);line(tip,1,0,3,1,11);
    c.translate(0,18*(1-reveal));
    line(ink,6,-12,27,12,13);line(mid,3,-12,27,12,13);
    line(ink,7,8,8,16,19);line(color,4+breath,8,8,16,19);line(tip,1.3,8,8,16,19);
    for(let i=0;i<5;i++){
      const t=wrap(phase*2+i*.2);
      bead(6+7*Math.sin(i)+3*t,6-t*33,1.6*Math.sin(t*Math.PI),i%2?color:tip);
    }
    c.restore();
  },
  fogBank(b){
    const {c,ink,mid,color,pale,tip,angle,breath,reveal}=b;
    figure(b,15,0,.95-.4*reveal);
    for(let i=0;i<4;i++){
      const y=i*11-18+Math.sin(angle+i)*3;
      const x=17+8*Math.cos(angle+i*2.4);
      c.save();c.globalAlpha*=.51+.26*breath;
      c.beginPath();c.moveTo(-4,y+5);
      c.bezierCurveTo(-2,y-6,x*.34,y-5,x*.45,y);
      c.bezierCurveTo(x*.58,y-4,x+2,y+9,x+10,y-4);
      c.bezierCurveTo(x+6,y+13,x*.52,y+1,-4,y+8);
      c.fillStyle=[mid,pale,color,tip][i];c.fill();
      c.lineWidth=.8;c.strokeStyle=i%2?tip:ink;c.stroke();c.restore();
    }
  },
  leafyBower(b){
    const {c,ink,mid,color,pale,tip,line,stone,reveal,sway}=b;
    figure(b,14,6,.93);
    line(ink,6,0,25,4,-11,19,-21,31,-18);
    line(color,2,0,25,4,-11,19,-21,31,-18);
    for(let j=0;j<5;j++){
      c.save();
      c.translate([4,17,24,4,6][j],[-10,-20,-20,4,-7][j]);
      c.rotate([-.78,.13,.69,.85,.48][j]+.14*sway+.8*(1-reveal));
      c.scale(.75+.25*reveal,.65+.35*reveal);
      stone(ink,-2,-1,7,0,15,9,17,21,4,16,-1,6);
      stone(j%2?mid:color,0,0,7,2,13,9,16,19,5,14,1,8);
      stone(j%2?color:pale,0,0,6,2,12,8,16,19);
      line(j===4?tip:pale,1.1,1,1,14,17);
      c.restore();
    }
  },
  candlestick({c,ink,mid,color,pale,tip,stone,line,bead,sway,breath,reveal}){
    c.translate(14,8);
    const x=3*sway, h=-26-4*breath;
    for(let j=0;j<7;j++){
      const t=(j-3)*.53;
      line(color,1.5,10*Math.sin(t),-20-10*Math.cos(t),16*Math.sin(t),-20-15*Math.cos(t));
    }
    stone(ink,-8,-13,7,-12,7,9,-8,9);
    stone(color,-6,-12,5,-11,5,8,-6,8);
    stone(pale,-6,-12,0,-10,1,8,-6,8);
    line(tip,2.4,-4,-10,-4,2);line(tip,2,4,-10,4,-5);
    line(mid,1.7,0,-9,-1,-17);
    c.beginPath();c.moveTo(0,-12);c.bezierCurveTo(-13,-16,1+x,-24,x,h-3*reveal);
    c.bezierCurveTo(x+1,-23,12,-16,0,-12);c.fillStyle='#ffa03c';c.fill();
    bead(0,-17,3,tip,1.58);
    stone('#563020',-13,6,13,6,9,13,2,15,2,20,-6,20,-5,15,-10,13);
    line('#f9bc65',2,-13,7,13,7);line(pale,1.2,-8,12,0,14,8,12);
  },
  missedShot(b){
    const {c,ink,mid,color,pale,tip,line,bead,stone,angle,sway,breath}=b;
    const y=13*sway;
    // The target slides past the sight. The aim point follows too late.
    bead(17,y,7,ink);arch(b,17,y,5,5,color,1.8);bead(17,y,2,tip);
    c.translate(13+6*Math.cos(angle),12-24*breath);
    for(let i=0;i<4;i++){
      c.rotate(Math.PI/2);
      arch(b,0,0,10,10,mid,4,.19,1.32);
      arch(b,0,0,10,10,pale,1.65,.19,1.32);
      line(tip,1.6,0,-14,0,-7);
    }
    stone(tip,0,-3,2,0,0,3,-2,0);
  },
  blindfold({c,ink,mid,color,pale,tip,line,bead,stone,reveal,sway,phase}){
    c.translate(15,0);c.rotate(-.16);
    // A last sliver of the iris remains between two charred wraps.
    stone(ink,-17,0,-8,-11,0,-12,13,-7,18,0,9,9,0,12,-12,8);
    line(pale,1.7,-15,0,-6,-8,3,-9,15,-4);
    bead(1,0,8,tip);bead(1,0,5.8,ink);bead(3,-2,1.7,tip);
    for(const sign of [-1,1]){
      c.save();c.scale(1,sign);
      const y=14-10*reveal+1.2*sway;
      stone(ink,-17,y-5,-1,y,17,y-6,15,y+12,-18,y+7);
      stone(mid,-17,y-3,-1,y+1,15,y-4,13,y+8,-17,y+6);
      line(pale,1.5,-15,y-4,0,y+1,15,y-4);
      line(color,1.3,-16,y+6,-5,y+5,12,y+7);
      for(let j=0;j<5;j++){
        const t=wrap(phase+j*.2);
        bead(12*Math.cos(t*tau+j),y+8+19*t,3.6*Math.sin(t*Math.PI),j%2?mid:ink);
      }
      c.restore();
    }
  },
  nightCurtain(b){
    const {c,ink,mid,color,pale,tip,line,stone,bead,sway,reveal}=b;
    figure(b,15,1,.94);
    for(const d of [-1,1]){
      c.save();c.translate(15,0);c.scale(d,1);
      const x=13-10*reveal+1.3*sway;
      stone(ink,0,-31,20,-22,19,18,0,32,x+1,5,x,-9);
      stone(mid,0,-31,18,-22,14,-7,11,8,1,29,x+3,6,x,-8);
      line(color,1.5,0,-30,x,-10,x+1,7,0,31);
      line(pale,1,7,-23,12,-15,9,1);
      c.restore();
    }
    bead(15,-21,7,tip);bead(19,-23,6,ink);
    for(const y of [20,26])stone(tip,15,y-3,17,y,15,y+3,13,y);
  },
} satisfies Record<string,RimPainter>;
