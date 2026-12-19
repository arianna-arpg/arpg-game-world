import type { RimPainter } from './conditionMaterials';

// Positive x points into the frame. The common rim compositor owns seating,
// density, motion preferences, entrance and withdrawal.
export const inscriptionMaterials = {
  abrasion({line,stone,bead,ink,mid,pale,tip,phase,alpha,c}){
    stone(ink,-2,-20,18,-16,24,-2,12,14,-2,21);
    for(let k=-1;k<=1;k++){
      const y=10*k;
      line(mid,6,0,y+6,17,y-4); line(pale,1.5,1,y+3,18,y-6);
      const t=(phase+k*.31+1)%1;
      c.globalAlpha=alpha*Math.sin(Math.PI*t);
      bead(17+t*13,y-6+14*t*t,1.8,tip);
    }
  },
  rootRot({line,ink,mid,color,tip,bead,sway,breath}){
    for(const s of [-1,0,1]){
      const y=s*14+sway*2;
      line(ink,6,0,0,11,y*.35,15,y,23,y+4);
      line(mid,3,0,0,11,y*.35,15,y,23,y+4);
      line(color,1.5,10,y*.35,18,y-3,21,y-7);
      bead(24,y+5,1.5+breath,tip);
    }
  },
  pinion({stone,line,ink,mid,color,pale,tip,reveal}){
    for(let i=0;i<4;i++){
      const x=5*i,y=-5*i;
      stone(ink,x-4,20+y,x,2+y,x+12,-7+y,x+9,10+y);
      stone(color,x,15+y,x+3,4+y,x+10,-3+y,x+6,9+y);
      line(pale,1.2,x,12+y,x+8,1+y);
    }
    const x=27-9*reveal;
    line(ink,5,0,-3,x,1);line(tip,1.5,0,-4,x,0);
    stone(mid,x,-6,x+10,1,x,7);line(tip,1,x,-6,x+10,1);
  },
  rend({line,stone,bead,ink,mid,color,pale,breath}){
    for(const y of [-9,3]){
      const w=3+3*breath;
      stone(ink,0,y-3,13,y-w,29,y-6,16,y+w,0,y+4);
      stone(mid,0,y,12,y-w+2,26,y-5,13,y+w-1);
      line(pale,1.4,1,y-3,12,y-w,27,y-6);
      bead(13,y+w+1,2.5,color,1+breath);
    }
  },
  venomFilm({stone,bead,ink,mid,color,pale,tip,phase}){
    stone(ink,0,-24,12,-14,19,6,11,22,0,26);
    for(let i=0;i<5;i++){
      const t=(phase+i*.21)%1,x=5+(i%3)*7,y=22-44*t,r=6*Math.sin(t*Math.PI);
      bead(x,y,r+1,mid);bead(x,y,r,color);bead(x-r*.2,y+r*.2,r*.6,pale);bead(x+r*.3,y-r*.4,r*.24,tip);
    }
  },
  tiltingScales({c,line,stone,bead,ink,mid,pale,tip,sway,stacks}){
    line(ink,5,0,17,13,0,13,-19);line(pale,1.2,0,16,13,0,13,-19);
    c.translate(13,0);c.rotate(.28+sway*(.23+.1*stacks));
    line(ink,5,-13,0,13,0);line(tip,1.6,-13,0,13,0);bead(0,0,3,mid);
    for(const x of [-10,10]){
      line(pale,1,x-5,12,x,0,x+5,12);
      stone(ink,x-7,11,x+7,11,x,18);line(tip,2,x-6,11,x+6,11);
    }
  },
  censer({bead,stone,line,ink,mid,color,pale,tip,breath,sway}){
    bead(12,-5,13,pale,.85);bead(12,-5,11,ink,.84);
    stone(color,3,8,6,-5,10,0,14+sway*3,-22-breath*6,21,-1,19,9);
    stone(tip,8,9,14,-10,17,9);stone(mid,0,8,25,8,17,17,0,20);line(tip,2,0,8,25,8);
  },
  verdict({c,stone,line,bead,ink,mid,color,tip,breath}){
    line(ink,6,0,15,24,15);line(tip,2,0,13,24,13);
    c.translate(0,7);c.rotate(-.18-.68*breath);
    line(ink,6,0,0,20,0);line(color,2,0,-1,20,-1);
    stone(ink,12,-13,26,-13,26,8,12,8);stone(mid,14,-11,23,-11,23,6,14,6);
    for(const y of [-11,6])line(tip,2,12,y,25,y);
    bead(19,-3,3,color);
  },
  nectar({c,bead,color,pale,ink,tip,breath,sway}){
    c.translate(8,0);c.rotate(.16*sway);
    for(let i=0;i<5;i++){
      c.rotate(2*Math.PI/5);bead(0,11,6,ink,1.6);bead(0,10,4+breath,color,1.7);bead(0,8,2,pale,2);
    }
    bead(0,0,4,tip);
  },
  fastDial({c,bead,line,ink,mid,pale,tip,angle}){
    c.translate(11,0);bead(0,0,16,ink);bead(0,0,14,pale);bead(0,0,12,mid);
    for(let i=0;i<8;i++){c.rotate(Math.PI/4);line(pale,1.4,9,0,12,0);}
    c.rotate(2*angle);line(ink,4,-3,0,12,0);line(tip,1.6,-3,0,12,0);bead(0,0,2,tip);
  },
  updraft({c,line,ink,pale,tip,phase,alpha}){
    for(let i=0;i<3;i++){
      const t=(phase+i/3)%1,y=22-45*t;
      c.globalAlpha=alpha*Math.sin(Math.PI*t);
      line(ink,6,0,y+5,13,y-5,26,y+5);line(i?pale:tip,2,0,y+5,13,y-5,26,y+5);
    }
  },
  fishhook({c,line,stone,ink,mid,pale,tip,sway,reveal}){
    c.rotate(.12*sway+.3*(1-reveal));
    line(ink,8,0,-20,20,-4,23,8,18,15,9,12,7,3);
    line(mid,5,0,-20,20,-4,23,8,18,15,9,12,7,3);
    line(pale,1.4,0,-22,22,-5,25,8,18,17);
    stone(tip,8,-5,14,6,8,3,5,8);
  },
} satisfies Record<string,RimPainter>;
