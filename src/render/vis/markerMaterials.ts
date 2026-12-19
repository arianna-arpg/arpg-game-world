import type { RimPainter } from './conditionMaterials';
import { graveBloom } from './graveBloom';

type Brush=Parameters<RimPainter>[0];
const tau=2*Math.PI;
const fract=(t:number)=>t-Math.floor(t);

function spark(b:Brush,x:number,y:number,r:number,paint:string){
  b.stone(paint,x-r,y,x-.25*r,y-.22*r,x,y-r*1.5,x+.25*r,y-.22*r,
    x+r,y,x+.25*r,y+.22*r,x,y+r*1.5,x-.25*r,y+.22*r);
}

function drop({stone,bead}:Brush,x:number,y:number,r:number,fill:string,light:string){
  stone(fill,x-r,y,x,y-r*2.3,x+r,y);
  bead(x,y,r,fill);bead(x-r*.4,y-r*.28,r*.33,light);
}

// Use distinct outlines even when colour is absent. In local coordinates
// +x faces the fight on both edges. Idle motion always uses the rim clock.
export const markerMaterials={
  warrant(b){
    const {c,ink,mid,color,pale,tip,line,stone,bead,sway,reveal,breath}=b;
    c.translate(14,-1);
    c.rotate(-.1+.055*sway);
    // A rolled sheet pinned by the duelist's blade.
    stone(ink,-14,-15,11,-15,14,16,5,11,1,16,-5,12,-11,17);
    stone('#c09b75',-12,-14,9,-13,12,13,4,9,0,13,-5,9,-10,14);
    line('#ffe9b0',2,-11,8,-12,-14,9,-14);
    line(ink,7,-13,-14,10,-14);line('#ecd19a',4,-13,-14,10,-14);
    bead(10,-14,2,mid);bead(10,-14,.9,tip);
    for(let j=0;j<3;j++)line('#754535',1.4,-8,-8+4*j,4-(j%2)*5,-8+4*j);
    c.save();c.translate(6,-3-12*(1-reveal));c.rotate(.36);
    stone(ink,-3,-18,3,-18,3,13,0,27,-3,12);
    stone('#ccd4d0',-2,-17,2,-17,2,12,0,23,-2,12);
    line(ink,4,0,-24,0,-15);line('#ffe4a1',2,-7,-16,7,-16);
    line(tip,1.3,-1,-13,-1,11);c.restore();
    c.translate(4,7);c.scale(reveal,reveal);
    stone(mid,-6,3,-1,1,5,16,0,14,-2,17);
    bead(0,0,8,ink);bead(0,0,6.8,color);bead(0,.7,5,mid);
    spark(b,0,0,2.5+breath,pale);
  },
  kindleHeart(b){
    const {c,ink,mid,color,pale,tip,line,stone,bead,phase,breath,sway}=b;
    c.translate(15,1);
    for(const d of [-1,1]){
      c.save();c.scale(d,1);
      c.beginPath();c.moveTo(0,17);c.bezierCurveTo(2,9,20,3,13,-12);
      c.quadraticCurveTo(7,-18,0,-8);
      c.fillStyle='#732528';c.fill();
      c.strokeStyle=ink;c.lineWidth=5;c.stroke();
      c.strokeStyle=color;c.lineWidth=2;c.stroke();
      line(pale,1.8,3,11,10,3,11,-6);
      for(let j=0;j<3;j++){
        const u=fract(phase*2+j/3);
        const x=5+9*(1-u),y=(29-23*u)*(j===2?1:-1);
        line(mid,1.5,x,y,x+2,y+(j===2?5:-5));
        bead(x,y,2.3*Math.sin(u*Math.PI),tip);
      }
      c.restore();
    }
    stone('#ff8526',0,11,-7,0,-3,-5,0,-17-5*breath,3,-5,7,-1);
    bead(0,0,4.4+breath,pale,1.5);spark(b,sway,0,3,tip);
  },
  warHorn({c,ink,mid,color,pale,tip,stone,bead,line,phase,sway,reveal}){
    c.translate(1,3);
    c.rotate(.15*(1-reveal)+.045*sway);
    // The narrow mouthpiece turns into a deep, flared brass bell.
    c.beginPath();c.moveTo(1,20);
    c.quadraticCurveTo(18,17,10,-6);c.lineTo(28,-12);
    c.bezierCurveTo(33,9,22,25,1,23);c.closePath();
    c.fillStyle=mid;c.fill();c.strokeStyle=ink;c.lineWidth=3;c.stroke();
    c.beginPath();c.moveTo(3,21);c.quadraticCurveTo(25,15,17,-8);
    c.strokeStyle=color;c.lineWidth=4;c.stroke();
    line(pale,1.65,2,21,10,18,14,13,17,4);
    for(const y of [1,7]){
      line('#e2b976',2,15,y,27-y*.2,y+3);
    }
    c.save();c.translate(19,-9);c.rotate(-.35);
    bead(0,0,12,pale,.51);bead(0,0,10,ink,.43);bead(0,1,6,mid,.4);
    for(let j=0;j<2;j++){
      const t=fract(phase*2+j*.5),y=-6-13*t;
      c.save();c.globalAlpha*=Math.sin(t*Math.PI);
      line(tip,2,-5-6*t,y,0,y-3,5+6*t,y);c.restore();
    }
    c.restore();
    stone('#af3a21',17,9,21,10,24+sway*3,28,18,23,15,25);
    bead(19,11,2.5,tip);
  },
  scent({c,ink,mid,color,pale,tip,stone,line,bead,phase,sway,reveal}){
    // Pointed ears, low muzzle and a moving trail to a paw print.
    c.translate(3,-3);
    c.save();c.translate(0,1.6*sway);
    stone(ink,-5,-19,0,-29,7,-21,15,-25,16,-12,28,-5,23,2,10,3,4,9,-6,7);
    stone(color,0,-25,7,-17,13,-21,14,-11,25,-5,20,0,8,-1,1,5);
    stone(mid,1,-20,7,-15,13,-10,8,-4,1,-2);
    line(tip,1.6,7,-11,13,-9);line(pale,1.5,11,-2,21,-2);
    bead(24,-4,3,ink,.8);c.restore();
    for(let j=0;j<4;j++){
      const t=fract(phase*2+j*.25);
      bead(13+10*t+4*Math.sin(t*Math.PI),14-14*t,1.9*Math.sin(t*Math.PI),tip);
    }
    c.translate(8,19);c.rotate(.25);c.scale(reveal,reveal);
    bead(0,2,6,ink,.88);bead(0,2,4.8,color,.88);
    for(let j=0;j<4;j++)bead((j-1.5)*5,-7+Math.abs(j-1.5)*2,2,pale,1.45);
  },
  weakSeam(b){
    const {c,ink,mid,color,pale,tip,line,stone,bead,detail,breath}=b;
    const open=detail?.windowOpen??0;
    c.translate(18,0);c.scale(.88,1);
    // A narrow closed fault is potential. Only an active life window
    // exposes the bright core between the plates.
    for(const d of [-1,1]){
      c.save();c.scale(d,1);c.translate(5*open,0);
      stone(ink,1,-28,12,-15,12,19,1,27,4,10,1,2,3,-5);
      stone(mid,3,-21,10,-13,10,14,3,22,6,9,3,3,5,-6);
      line(color,2,1,-23,3,-7,1,1,4,9,1,25);
      line(pale,1.5,4,-17,9,-12,9,-4);
      stone(pale,5,0,15,-5,15,5);
      bead(10,0,1.8,ink);
      c.restore();
    }
    c.globalAlpha*=open;
    stone('#e22f3b',0,-24,9,0,0,24,-9,0);
    bead(0,0,4.8+breath,'#ff9144',2.6);
    spark(b,0,0,8+breath,tip);
  },
  graveFlower({c,mid,pale,line,phase,detail,bead,sway}){
    const t=1-(detail?.remaining??1);
    line(mid,5,-2,24,12,16,14,0);
    line(pale,1.8,-2,24,11,15,13,0);
    c.translate(14+sway,-2);
    for(let j=0;j<6;j++){
      const u=fract(phase+j/6);
      bead(13*Math.sin(j*7),-7-21*u,2.3*t*Math.sin(Math.PI*u),'#ffe79a');
    }
    graveBloom(c,16,1-t);
  },
  crestRider({c,ink,mid,color,pale,tip,line,stone,bead,angle,sway}){
    c.translate(0,6+3*sway);
    // A dark rider is carried on top of a moving rose-coloured breaker.
    stone(ink,-2,26,0,-3,16,-8,32,4,26,6,19,2,15,9,25,17,32,21,0,22);
    stone(mid,-2,25,1,0,14,-6,27,0,16,0,11,10,17,15,4,16);
    for(let j=0;j<3;j++){
      c.beginPath();c.moveTo(-4,17+4*j);
      c.bezierCurveTo(21,8+6*j,2,-6+j*3,18,-5+2*j);
      c.quadraticCurveTo(25,-5+2*j,30,2+2*j);
      c.lineWidth=2.5;c.strokeStyle=j===0?pale:color;c.stroke();
    }
    c.translate(12+3*Math.cos(angle),-9);
    c.rotate(.14*sway);
    stone(ink,-5,-1,-3,-13,4,-14,7,0);
    stone(color,-4,-12,2,-10,-13,-1,-10,-7,-15,-10);
    line(pale,2,-3,-12,2,-12,6,-8,11,-10);
    line(tip,1.4,10,-1,12,-22);
    bead(1,-17,4,ink);bead(2,-17,2.8,pale);
  },
  wetHem(b){
    const {c,ink,mid,color,pale,tip,line,stone,phase,sway}=b;
    c.translate(-2,-9);
    stone(ink,0,-16,29,-18,25,8,20,4,16,17,9,8,3,13);
    stone(mid,0,-15,27,-16,24,5,20,0,15,14,9,4,3,10);
    stone(color,3,-13,10,-15,7,4,3,10,6,-2);
    stone(color,13,-15,20,-15,15,13,12,7);
    line(pale,1.6,4,-9,25,-11,24,3);
    line(pale,2,2,9,9,5,15,14,20,2,24,5);
    for(const [i,x,y] of [[0,15,14],[1,24,5],[2,4,9]]){
      const t=fract(2*phase+i/3),fall=Math.max(0,(t-.48)/.52);
      c.save();c.globalAlpha*=1-fall**3;
      drop(b,x+fall*sway,y+2+fall*fall*26,Math.min(1,2.3*t)*(i?3:4.5),color,tip);
      c.restore();
    }
  },
  seedHitch({c,ink,mid,pale,tip,line,stone,bead,sway,reveal}){
    // Retrorse hooks stay furled. This is carried seed, not a sprout.
    c.translate(14,0);c.rotate(-.22+.08*sway);
    for(const d of [-1,1]){
      c.save();c.scale(d,1);c.rotate((1-reveal)*.5);
      line(ink,4,2,9,10,14,10,22,6,26,3,21);
      line(pale,1.7,2,9,10,14,10,22,6,26,3,21);
      line(mid,3,6,-1,13,-8,13,-22,8,-24,7,-19);
      line(tip,1.4,7,-1,13,-9,13,-21,9,-23);
      c.restore();
    }
    stone(ink,0,-22,11,-4,11,6,5,14,-6,14,-11,5,-10,-5);
    bead(0,1,9,'#b87a26',1.23);
    stone('#ffe39a',0,-19,8,-1,1,-4,-8,-1);
    line('#6c3f1f',3,0,-13,-3,1,0,11);
    line('#fff1ae',1.7,1,-10,-1,1,2,9);
    bead(5,0,1.9,tip,2);
  },
  mistBreath(b){
    const {c,ink,mid,color,pale,tip,line,phase,breath,bead}=b;
    c.translate(15,0);
    for(const d of [-1,1]){
      c.save();c.scale(d*(.86+.14*breath),1);
      for(let i=0;i<4;i++){
        const y=-11+i*7;
        c.beginPath();c.moveTo(2,y);
        c.quadraticCurveTo(17-i,y-10,13-i,y+4);
        c.strokeStyle=ink;c.lineWidth=5;c.stroke();
        c.lineWidth=2.6;c.strokeStyle=i===0?tip:pale;c.stroke();
      }
      for(let j=0;j<2;j++){
        const t=fract(phase+j*.5),y=34-30*t,x=10+4*Math.sin(t*tau);
        c.save();c.globalAlpha*=Math.sin(t*Math.PI);
        c.beginPath();c.moveTo(x,y);
        c.bezierCurveTo(x+5,y-8,0,y-6,1,y-16);
        c.lineWidth=6;c.strokeStyle=mid;c.stroke();
        c.strokeStyle=color;c.lineWidth=2.6;c.stroke();c.restore();
      }
      c.restore();
    }
    line(ink,5,0,-22,0,12);line(pale,2,0,-22,0,12);
    bead(0,0,5+breath,'#867544');spark(b,0,0,4+breath,'#ffeab2');
  },
  yieldingBlade({c,ink,mid,color,pale,tip,line,stone,bead,breath,reveal}){
    c.translate(14,-9);
    line(ink,7,0,-22,0,0);line('#cc9959',3,0,-22,0,0);
    for(let j=0;j<3;j++)line(pale,1.5,-2,-19+4*j,2,-21+4*j);
    stone(ink,-14,-5,0,-8,14,-5,12,2,1,0,-13,2);
    line('#efbc73',3,-12,-3,0,-5,12,-3);
    bead(0,-4,4,mid);bead(0,-5,2,tip);
    stone(ink,-7,0,7,0,6,14,1,9,-3,15,-7,11);
    stone(color,-5,0,5,0,4,10,0,6,-3,12,-5,10);
    c.translate(-2,13);c.rotate(-reveal*(.22+.39*breath));
    stone(ink,-5,0,0,3,4,-3,8,3,7,18,0,28,-5,15);
    stone(mid,-3,3,0,6,4,0,6,4,5,16,0,24,-3,14);
    line(pale,1.8,-3,3,0,6,4,0,6,4);
    stone(color,0,7,6,4,5,16,0,24);
  },
  loadedDie({c,ink,mid,color,pale,tip,stone,line,bead,phase,reveal}){
    const spin=tau*phase;
    c.translate(18,3+5*Math.cos(spin)-15*(1-reveal));
    for(const n of [1,0]){
      c.save();
      c.translate(n*-6,n*-10);c.rotate((1-reveal)*-1.45+.28*Math.sin(spin-n*.7)+.2);
      if(n)c.globalAlpha*=.57;
      stone(ink,-14,-11,6,-16,14,-10,14,10,-7,16,-14,10);
      stone(mid,-12,-10,6,-14,12,-9,-7,-5,-7,13,-12,9);
      stone(n?color:pale,-6,-4,12,-8,12,9,-6,14);
      line(tip,1.6,-11,-10,-6,-5,11,-9);
      bead(3,3,4.2,ink);bead(3,3,2.3,'#bb344a');
      for(let i=0;i<3;i++)bead(-10,-5+i*6,1.3,tip);
      c.restore();
    }
  },
  lostWards(b){
    const {c,mid,ink,pale,stone,line,bead,breath,phase,reveal}=b;
    c.translate(17,-1);c.scale(.88,1);
    // Four broken sockets. Each fragment sheds its own element.
    for(const [i,paint] of ['#ff8347','#7fe8ff','#ffe879','#e095ff'].entries()){
      c.save();c.rotate((i+.5)*tau/4);
      c.translate(0,-(2+4*breath)*reveal);
      stone(ink,-11,-13,0,-22,11,-13,7,-6,3,-7,1,0,-6,-6);
      stone(mid,-9,-13,0,-20,9,-13,6,-8,1,-9,-1,-4,-6,-9);
      line(pale,1.6,-9,-13,0,-20,9,-13);
      stone(paint,-6,-13,0,-18,6,-13,0,-8);
      line('#fff8e6',1,-3,-13,0,-16,3,-13);c.restore();
      const t=fract(phase*2+i/4);
      bead(i*8-12,15+17*t,2.4*Math.sin(t*Math.PI),paint,1.5);
    }
  },
  rack({c,ink,mid,color,pale,tip,stone,line,bead,breath,reveal}){
    c.translate(17,0);
    // Hardened collar above a belted waist. Teeth bite into the flanks
    // and drag the two plates down and out from the gorget.
    bead(0,-17,9,ink,.63);bead(0,-18,7,'#363034',.53);
    line('#ffe7b3',2,-8,-17,-5,-14,0,-13,5,-14,8,-17);
    line(ink,7,-11,14,11,14);
    for(const d of [-1,1]){
      c.save();c.scale(d,1);
      c.translate((.5+1.8*breath)*reveal,3*breath*reveal);
      c.rotate(-.095*breath);
      stone(ink,-1,-10,8,-17,14,-12,9,9,12,19,0,23,1,10,-1,4,2,-4);
      stone('#797781',1,-9,8,-15,12,-11,8,8,1,10,3,1);
      stone('#bdbbc1',1,-9,8,-15,11,-11,9,-4,4,-2);
      stone(mid,2,1,10,-3,7,8,2,9);
      stone('#767381',2,15,8,14,10,18,1,20);
      line('#f84d39',2,0,-9,3,-3,0,4,1,10);
      line('#ffdfa2',1.7,1,12,8,11);
      bead(4,12,1.6,tip);
      c.restore();
      c.save();c.scale(d,1);
      c.translate(1.6*(1-breath),0);
      for(const y of [-9,0,9]){
        stone(ink,16,y-6,4,y+4,16,y+3);
        stone(color,15,y-4,6,y+2,15,y+1);
        line(pale,1.5,15,y-4,6,y+2);
      }
      line(ink,3,14,-14,14,11);
      c.restore();
    }
  },
  gutKnot({c,ink,mid,pale,color,tip,stone,bead,line,stacks,sway}){
    c.translate(15,0);
    c.scale(1-.15*stacks,1+.07*sway);
    c.beginPath();c.moveTo(-6,-25);c.lineTo(-1,-25);
    c.bezierCurveTo(-5,4,10,-21,14,-6);
    c.bezierCurveTo(20,19,-9,9,-6,23);
    c.lineTo(-13,23);c.bezierCurveTo(-15,5,4,6,-4,-5);
    c.quadraticCurveTo(-9,-12,-6,-25);
    c.fillStyle=mid;c.fill();c.strokeStyle=pale;c.lineWidth=2.2;c.stroke();
    stone(color,0,-4,12,-8,10,3,0,7);
    bead(8,-6,2.5,tip);
    // A tightening ligature for each step before the threshold.
    for(let j=0;j<4;j++){
      const k=Math.max(0,Math.min(1,stacks*5-j));
      const y=-7+5*j;
      c.save();c.globalAlpha*=k;
      line(ink,5,-10,y-3,4,y,15,y-6);
      line('#f3d690',2,-10,y-3,4,y,15,y-6);c.restore();
    }
  },
  heave({c,ink,mid,pale,color,tip,bead,stone,line,phase}){
    const t=fract(phase*2),bend=Math.sin(Math.PI*t)**6;
    c.translate(2,5);
    line(ink,9,0,20,8,10,1,9);line(pale,4,0,20,8,10,1,9);
    c.save();c.rotate(.46*bend);
    stone(ink,-6,12,0,-15,14,-19,19,-10,5,0,3,12);
    stone(mid,-4,8,2,-13,12,-16,15,-11,3,1,2,9);
    line(pale,2,-2,6,1,-10,7,-15,12,-15);
    line(color,4,10,-11,12,0,2,4);
    bead(19,-15,8,ink,1.1);bead(19,-15,6.2,pale,1.1);
    line(ink,2,20,-15,23,-15);
    c.restore();
    for(let i=0;i<3;i++){
      const u=Math.max(0,Math.min(1,(t-.39-.05*i)*2));
      c.save();c.globalAlpha*=Math.sin(Math.PI*u);
      line(color,3,24,-1,26+i,1+8*u,22+4*i,3+17*u);
      bead(22+4*i,4+17*u,1.7,tip);c.restore();
    }
  },
  gazeLock({c,ink,color,pale,tip,stone,bead,line,breath,reveal}){
    c.translate(16,0);
    for(const d of [-1,1]){
      c.save();c.scale(1,d);
      for(let i=-2;i<=2;i++){
        c.save();c.rotate(.32*i);
        const r=19+(9-3*Math.abs(i)+3*breath)*reveal;
        stone(color,-2,-15,0,-r,2,-15);
        line(tip,1,0,-14,0,-r+4);c.restore();
      }
      line(ink,5,-14,0,0,-13,14,0);
      line(pale,2,-14,0,0,-13,14,0);
      c.restore();
    }
    bead(0,0,14,ink,.78);bead(0,0,8+breath,color);
    bead(0,0,3,ink,2.6);bead(-3,-4,2.5,tip);
  },
  wilt({c,ink,mid,pale,color,tip,line,bead,stone,phase,sway}){
    c.translate(15,0);c.rotate(.065*sway);
    stone(ink,-6,18,-15,3,-9,3,-14,-7,-11,-18,-6,-13,-1,-28,11,-16,7,-13,16,-3,10,-2,13,4,2,15);
    stone(mid,-6,14,-11,5,-6,6,-11,-6,-10,-13,-5,-11,0,-24,9,-16,3,-13,13,-4,8,-4,9,3,1,12);
    line(pale,2,-11,23,-2,6,1,-8,0,-22);
    for(let j=0;j<3;j++){
      const y=-9+j*7;
      line(color,2,-9+j,y-5,1-j,y,9-j,y-6);
      const t=fract(phase*2+j/3),x=j%2?11:-9;
      bead(x,y-2,3,ink);bead(x,y-2,1.3,tip);
      c.save();c.globalAlpha*=Math.sin(t*Math.PI);c.translate(x+3*sway,6+21*t);c.rotate(5*t);
      stone(pale,-2,-2,3,1,0,4);c.restore();
    }
  },
  compass({c,ink,mid,pale,color,tip,line,stone,bead,angle,stacks}){
    c.translate(16,0);
    bead(0,-18,5,'#ecc382');bead(0,-18,3,ink);
    bead(0,0,16,ink);bead(0,0,14.5,'#be9552');bead(0,0,12.5,ink);
    for(let i=0;i<8;i++){
      c.rotate(tau/8);line(i%2?mid:pale,1.7,0,9,0,12);
    }
    c.save();c.rotate(.2+(.21+2.7*stacks)*Math.sin(angle*2));
    stone('#fe7353',-4,0,0,-12,4,0);
    stone(tip,-4,0,0,12,4,0);bead(0,0,2.5,mid);c.restore();
    for(let i=0;i<4;i++)bead(i*7-10.5,21-Math.abs(i-1.5)*2,2.3,i+.5<5*stacks?color:ink);
  },
  misdeal({c,ink,mid,pale,color,tip,line,stone,bead,angle,reveal}){
    c.translate(16,0);
    for(const d of [-1,1]){
      c.save();
      c.translate(6*d*Math.cos(angle),d*(6+9*reveal)*Math.sin(angle));
      c.rotate(.38*d*Math.cos(angle));
      stone(ink,-10,-15,10,-15,10,15,-10,15);
      stone(d===1?pale:color,-8,-13,8,-13,8,13,-8,13);
      line(mid,1,-6,-11,6,-11,6,11,-6,11,-6,-11);
      if(d===1)stone('#a33736',0,-8,5,0,0,8,-5,0);
      else {
        for(const x of [-3,3])bead(x,2,3.4,ink);
        stone(ink,0,-8,6,1,-6,1);line(ink,2,0,2,0,7);
      }
      bead(-5,-9,1.4,tip);c.restore();
    }
  },
} satisfies Record<string,RimPainter>;
