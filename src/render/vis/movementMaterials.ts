import type { RimPainter } from './conditionMaterials';

type Brush=Parameters<RimPainter>[0];
const tau=Math.PI*2;
const wrap=(t:number)=>t-Math.floor(t);
const ease=(value:number)=>{
  const x=Math.max(0,Math.min(1,value));
  return x*x*(3-2*x);
};

// A tapered stroke with a soft cut on both ends. Useful for heat, smoke,
// kelp and breath. All coordinates stay in the common mirrored edge space.
function curl({c}:Brush,paint:string,width:number,x:number,y:number,
  ax:number,ay:number,bx:number,by:number,tx:number,ty:number){
  c.beginPath();c.moveTo(x,y);c.bezierCurveTo(ax-width,ay,bx-width,by,tx,ty);
  c.bezierCurveTo(bx+width,by,ax+width,ay,x,y);
  c.fillStyle=paint;c.fill();
}
function bubble({bead,ink,color,pale,tip}:Brush,x:number,y:number,r:number){
  bead(x,y,r+1,ink);bead(x,y,r,pale);bead(x,y+.25,r*.73,color);
  bead(x-.3*r,y-.36*r,r*.28,tip);
}
function rising(b:Brush,x:number,y:number,r:number,t:number,drift:number,lift:number){
  b.c.save();b.c.globalAlpha*=Math.sin(t*Math.PI);
  bubble(b,x+drift*Math.sin(t*tau),y-t*lift,r*(.6+.65*t));b.c.restore();
}

// Terrain seats sit low. A recurring contact may reset the status clock
// every tick, so ambient motion uses the stable material phase throughout.
export const movementMaterials={
  mirage(b){
    const {c,ink,mid,color,pale,tip,stone,line,bead,breath,sway,reveal}=b;
    c.translate(13,3+6*reveal);
    for(let i=0;i<7;i++){
      c.save();c.rotate(i*Math.PI/6);
      stone(color,9,-3,15+breath*3,0,9,3);c.restore();
    }
    bead(0,0,12,ink);bead(0,0,10,color);bead(0,0,7,pale);
    // The same solar disc as the buildup, sinking into bands of heat.
    line(mid,5,-14,2,-3,1,7,3,17,2);line(tip,1.8,-14,1,-3,0,7,2,17,1);
    line(ink,4,-12,8,2,7,14,9);line(color,2,-12,7,2,6,14,8);
    for(let j=-1;j<2;j++){
      const x=j*9,lean=sway*4+j*2;
      curl(b,j?pale:tip,2.2,x,-8,x+lean+7,-15,x+lean-8,-22,x+lean,-34+j*4);
    }
  },
  bellows({c,ink,mid,color,pale,tip,bead,line,stone,breath,sway}){
    c.translate(2,0);
    const w=7+7*breath;
    stone(ink,-4,-w-3,10,-w-3,22,-4,29,-3,29,3,22,4,10,w+3,-4,w+3);
    stone(mid,0,-w,9,-w,20,-2,20,2,9,w,0,w);
    for(let j=-1;j<=1;j++)line(pale,1.4,0,j*w*.5,10,j*w*.48,19,j*2);
    for(const k of [-1,1]){
      line(color,3,0,k*w,10,k*w,22,k*3);bead(9,k*w,1.6,tip);
      line(pale,1.35,3,k*(w+5),10,k*(w+7),16,k*(w+5));
    }
    line(pale,3,21,0,28,0);line(tip,1.7,28,-3,28,3);
    c.globalAlpha*=.5-.48*sway;
    for(let j=-1;j<=1;j++)line(pale,1.35,31,j*2,35,j*6);
  },
  wick(b){
    const {ink,mid,color,pale,tip,phase,bead,line,stone,sway,breath}=b;
    stone(ink,-2,15,9,9,24,12,17,24,0,25);
    stone(mid,-2,16,12,13,23,14,15,21,0,20);
    line(color,3,1,13,8,11,18,14,24,12);
    line(ink,5,12,12,10,4,14,-2);line(pale,2,12,11,10,4,14,-2);
    bead(14,-1,3+breath,'#e07d38');bead(14,-2,1.6+breath,'#ffebaf');
    curl(b,pale,2.5,14,-4,7+sway*7,-12,28+sway*4,-21,10+sway*8,-34);
    for(let j=0;j<3;j++){
      const t=wrap(phase*2+j/3);
      bead(12+9*Math.sin(5*t+j),-3-25*t,1.6*(1-t),j?color:tip);
    }
  },
  sap(b){
    const {ink,mid,color,pale,tip,stone,line,bead,phase,sway}=b;
    line(ink,7,0,-25,10,-17,13,-6,22,-1);
    line(mid,4,0,-25,10,-17,13,-6,22,-1);
    line(color,1.8,0,-27,12,-18,15,-8,23,-3);
    line(pale,1.4,12,-15,20,-21,20,-27);line(color,2,20,-21,27,-20);
    stone(mid,13,-6,5,-5,1,3,3,16,9,10,10,3);
    line(pale,1.4,13,-6,6,0,4,13+sway);
    const t=ease((phase-.61)/.39),r=4*Math.sin(phase*Math.PI)**.55;
    const y=3+t*25;
    stone('#e28a30',22,y-8,22+r,y,22-r,y);
    if(r>0){bead(22,y,r,'#edaa43');bead(21,y-1,r*.4,tip);}
  },
  gills(b){
    const {c,ink,mid,color,pale,tip,stone,line,bead,phase,sway,reveal}=b;
    line(ink,6,2,-10,6,6,3,21,0,26);
    line(pale,2,2,-10,6,6,3,21,0,26);
    for(let j=0;j<3;j++){
      c.save();c.translate(2,12*j-9);c.rotate((j-1)*.39+.06*sway);
      c.scale(.67+.33*reveal,j===1?1:.82);
      const x=j===1?31:24;
      stone(ink,0,6,10,-9,x-6,-12,x,0,x-9,6,7,4);
      stone(mid,0,5,11,-8,x-7,-10,x-1,0,x-9,4,6,3);
      for(let i=0;i<4;i++)line(color,1.2,1,4,x-15+i*4,-8+2*i);
      line(pale,2,4,0,11,-8,x-7,-10,x-2,-3);
      bead(x-6,-5,1.6,tip);bead(x-11,-6,1,pale);
      c.restore();
    }
    for(let j=0;j<6;j++){
      const t=wrap(phase+j/6);
      bead(19+j*2+4*Math.sin(t*tau),-4-31*t,1.65*Math.sin(t*Math.PI),tip);
    }
  },
  guard({c,ink,mid,color,pale,tip,line,stone,bead,reveal,breath}){
    c.translate(16,0);
    for(const k of [-1,1]){
      c.save();c.scale(k,1);c.translate(2*reveal,k*2*reveal);
      c.rotate((.18+.05*breath)*reveal);
      stone(ink,0,-19,15,-13,13,3,9,13,0,23,3,5,-1,0,4,-4);
      stone(color,2,-16,13,-12,11,3,8,12,1,19,5,5,1,0,6,-4);
      stone(mid,5,-11,10,-10,8,4,5,11,7,4,4,0,8,-4);
      line(tip,1.4,1,-18,14,-13,12,1);bead(9,-8,1.6,pale);
      line(pale,1.3,1,-16,5,-4,0,0,4,5,1,18);
      c.restore();
    }
  },
  wax({c,ink,mid,color,pale,tip,stone,line,bead,stacks,breath}){
    c.translate(12,0);
    stone(ink,-13,-18,2,-24,14,-18,16,14,5,23,-14,18);
    stone(mid,-13,-16,2,-21,12,-16,14,13,5,21,-14,16);
    stone(color,-12,-15,1,-19,6,-15,5,18,-12,15);
    bead(0,-16,12,pale,.4);bead(1,-16,6,mid,.38);line(ink,2,1,-16,3,-24);
    line(tip,2,-9,-12,-9,3);line(tip,1.3,-5,-11,-5,-5);
    // The cold wax gains a fault per application, without implying a freeze.
    for(let j=0;j<3;j++){
      c.save();c.globalAlpha*=ease(stacks*3-j);
      c.translate(0,j*10-9);
      line(ink,2.8,-12,-3,-4,1,0,-2,5,3,13,-1);
      line(ink,1.5,0,-2,2,-5,6,-6);line(tip,1.2,-11,-2,-4,2,0,-1);
      c.restore();
    }
    bead(9,11,1+breath,tip);
  },
  taper(b){
    const {ink,mid,color,pale,tip,stone,bead,line,phase,sway}=b;
    stone(ink,1,-7,14,-10,25,-6,22,11,7,12,0,8);
    stone(mid,1,-5,14,-9,24,-5,21,10,6,10,0,7);
    bead(12,-6,12,color,.4);bead(13,-7,7,ink,.3);
    curl(b,'#ff812d',9,14,-4,2,-13,22,-18,11+6*sway,-30);
    curl(b,tip,4.5,14,-5,9,-12,18,-15,13+4*sway,-21);
    for(let j=0;j<4;j++){
      const t=wrap(phase*2+j*.381),x=3+j*6;
      const y=5+(j%2?15:9)*Math.sin(Math.PI*t);
      line(color,5,x,-3,x,y);line(pale,1.5,x-1,-3,x-1,y-1);
      bead(x,y,2.6,color);bead(x-1,y,1,tip);
      bead(x,y+11*t,2*Math.sin(t*Math.PI),pale);
    }
  },
  echo({c,ink,mid,color,pale,tip,line,stone,bead,sway,breath,reveal}){
    for(const k of [1,0]){
      c.save();c.translate(10+k*(6+8*breath)*reveal,k*5*sway);
      c.globalAlpha*=k ? .65 : 1;
      bead(0,-13,6,k?tip:mid,1.2);bead(-1,-13,4,ink,1.2);
      stone(k?pale:mid,-10,0,-4,-7,5,-7,10,2,4,0,6,19,1,11,-2,26,-4,7,-9,13);
      line(k?tip:color,1.5,-9,0,-4,-6,4,-6,9,1);
      c.restore();
    }
    stone(tip,24,9,29,12,27,18+sway*3);stone(pale,26,-19,31,-25,32,-20);
  },
  breath(b){
    const {c,phase,mid,pale,tip,sway,bead}=b;
    // An exhalation separates into soft lobes before the next one starts.
    for(let j=0;j<3;j++){
      const t=wrap(phase+j/3);
      c.save();c.globalAlpha*=Math.sin(t*Math.PI)**.85;
      c.translate(t*10,j*9-4-14*t);
      curl(b,mid,5.8,-4,1,9,9,17,-3,25,-11+sway*3);
      curl(b,j===1?tip:pale,4.3,-4,-1,9,6,16,-5,26,-10+sway*3);
      c.globalAlpha*=.47;
      bead(15,-3,4+t*2,pale,.8);bead(20,-7,3.3+t*2,tip,.9);
      c.restore();
    }
  },
  vents(b){
    const {c,ink,mid,color,pale,tip,bead,line,phase}=b;
    for(let j=0;j<3;j++){
      const t=wrap(phase+j/3),x=j*10+3,y=j===1?6:14,r=5+2*Math.sin(t*tau);
      bead(x,y,r+1,ink,1.45);bead(x,y,r,mid,1.38);bead(x-1,y-2,r*.63,color,1.32);
      bead(x,y-r,3,pale,.67);bead(x,y-r,2,ink,.53);
      line(tip,1.15,x-3,y-1,x-3,y+2);
      c.save();c.globalAlpha*=Math.sin(t*Math.PI);
      const mx=x+4*Math.sin(t*tau+j),my=y-11-t*29;
      bead(mx,my,4+5*t,mid,.87);bead(mx-2,my-3,4+2*t,color);
      bead(mx+4,my+1,3+t,pale);c.restore();
    }
  },
  artery(b){
    const {c,ink,mid,color,pale,tip,bead,phase,sway}=b;
    // Rising pulses travel up the curved vessel and swell each sac in order.
    for(const [tone,w] of [[ink,9],[mid,6],[pale,2]] as const){
      c.beginPath();c.moveTo(1,29);
      c.bezierCurveTo(28,9,-4,-7,12,-28);
      c.strokeStyle=tone;c.lineWidth=w;c.stroke();
    }
    for(let j=0;j<3;j++){
      const y=14-j*14,x=j===1?13:7;
      const beat=wrap(phase-j*.22);
      const r=5+3*Math.sin(Math.PI*beat)**8;
      bead(x,y,r+1,ink,1.17);bead(x,y,r,color,1.16);bead(x-1,y-1,r*.68,mid);
      bead(x+1,y-2,r*.48,pale);bead(x+2,y-3,1.55,tip);
    }
    for(let j=0;j<5;j++)rising(b,17+(j%2)*6,26,3+j%2,wrap(phase+j*.2),3+sway,55);
  },
  bud(b){
    const {c,ink,mid,color,pale,tip,line,stone,bead,sway,breath,reveal}=b;
    const x=20+4*sway,y=4-27*reveal;
    for(const [p,w] of [[ink,12],[mid,9],[color,5]] as const){
      c.beginPath();c.moveTo(4,18);
      c.bezierCurveTo(27,8,-1,-14,x,y+7);
      c.strokeStyle=p;c.lineWidth=w;c.stroke();
    }
    c.save();c.translate(x,y);c.rotate(.24*sway);
    // A hooked barb grown from the pulsing stem.
    c.beginPath();c.moveTo(-6,7);c.bezierCurveTo(-5,-6,14,-2,9,16);
    c.quadraticCurveTo(6,6,1,10);c.closePath();
    c.fillStyle=pale;c.fill();c.strokeStyle=ink;c.lineWidth=1.2;c.stroke();
    line(tip,1.6,-4,5,2,2,6,5);c.restore();
    for(const [px,py,r] of [[3,8,7],[11,15,8],[7,23,5],[18,10,4]]){
      bead(px,py,r+1,ink);bead(px,py,r,mid);bead(px-1,py-1,r*.76,color);
      bead(px-2,py-2,r*.29+breath,pale);
    }
    stone(pale,9,1,4,-11,14,-1);stone(color,12,19,23,25,16,14);
  },
  reeds(b){
    const {c,mid,color,pale,tip,phase,sway,line,bead}=b;
    for(let j=0;j<4;j++){
      const t=wrap(phase+.25*j),x=11+5*j+2*sway,y=9-j*6+3*Math.cos(t*tau);
      c.beginPath();c.moveTo(-1,20);
      c.quadraticCurveTo(8+4*j,-41+j*4,x,y);
      c.quadraticCurveTo(8+4*j,-25+j*4,-1,20);c.fillStyle=j%2?color:mid;c.fill();
      line(pale,1.35,x-3,y-9,x,y);
      c.save();c.globalAlpha*=Math.sin(t*Math.PI);
      bead(x,y+2+16*t*t,2.1,'#96c8c6',1.6);bead(x-.5,y+1+16*t*t,.85,tip);c.restore();
    }
    line(mid,4,-1,19,12,16,22,19);line(pale,1.6,-1,18,10,15,20,18);
  },
  ford(b){
    const {c,ink,mid,color,pale,tip,line,bead,phase,sway}=b;
    // Thin ellipses split around the stones. Leave the larger crest to deep water.
    c.translate(3,3);
    for(let j=0;j<3;j++){
      const t=wrap(phase+j/3);
      c.save();c.globalAlpha*=Math.sin(Math.PI*t);
      c.beginPath();c.ellipse(0,0,9+23*t,3+12*t,.07*sway,-1.65,1.65);
      c.lineWidth=4;c.strokeStyle=mid;c.stroke();c.lineWidth=1.9;c.strokeStyle=pale;c.stroke();
      c.restore();
    }
    bead(4,0,9,ink,.66);bead(4,-2,8,mid,.5);bead(2,-4,5,pale,.37);
    line(color,3,-2,2,9,3,17,1);line(tip,1.4,1,2,10,3,16,1);
    line(pale,1.5,2,-17,12+sway*4,-16,20,-17);
    line(color,2,0,21,9,19,19+sway*3,21);
  },
  ferryman(b){
    const {c,ink,mid,color,pale,tip,sway,breath,bead,line}=b;
    c.translate(14+4*sway,-10+4*breath);
    curl(b,mid,11,0,-3,-9,10,9,23,-11,35);
    curl(b,color,7,0,-3,-10,11,6,21,-13,32);
    curl(b,pale,3,4,0,-2,15,11,19,-3,28+4*sway);
    bead(0,-4,9,mid,1.23);bead(1,-4,7,pale,1.26);bead(2,-2,6,ink,1.14);
    bead(0,-3,1.2,tip,1.9);bead(5,-4,1.2,tip,1.9);
    line(pale,1.8,-10,-9,-7,-15,0,-18);
    curl(b,tip,1.75,-3,5,-12,10,4,18,-8,21);
  },
  breaker({c,ink,mid,color,pale,tip,bead,phase,sway,breath}){
    c.translate(-2,1+4*sway);
    // Outer swell and a curling, hollow lip in the same fluid contour.
    c.beginPath();c.moveTo(-2,24);
    c.bezierCurveTo(21,15,3,-24,24,-24);
    c.bezierCurveTo(38,-24,38,-8,27,-5);
    c.bezierCurveTo(31,-20,10,-10,24,7);c.quadraticCurveTo(30,14,40,16);
    c.lineTo(9,24);c.closePath();
    c.fillStyle=mid;c.fill();c.lineWidth=2;c.strokeStyle=ink;c.stroke();
    c.beginPath();c.moveTo(0,20);c.bezierCurveTo(22,3,5,-25,27,-22);
    c.quadraticCurveTo(36,-21,31,-10);c.quadraticCurveTo(23,-20,18,-5);
    c.quadraticCurveTo(16,7,29,14);c.closePath();c.fillStyle=color;c.fill();
    c.beginPath();c.moveTo(6,12);c.bezierCurveTo(19,-3,8,-25,27,-22);
    c.quadraticCurveTo(37,-21,31,-10);c.lineWidth=2.4;c.strokeStyle=pale;c.stroke();
    for(let j=0;j<6;j++){
      const a=j*.51;
      bead(25-10*Math.cos(a),-15-Math.sin(a)*7,2+breath+j%2,j%2?tip:pale);
      const t=wrap(phase+j/6);
      bead(13+21*t,-22-(6+j%3*2)*Math.sin(t*Math.PI),2.2*Math.sin(Math.PI*t),tip);
    }
  },
  mireGas(b){
    const {c,ink,mid,color,pale,tip,bead,line,stone,phase,sway}=b;
    stone(ink,-1,-13,11,-8,22,-2,29,12,12,22,-1,21);
    stone(mid,-1,-11,9,-6,20,1,28,12,10,19,-1,18);
    line(color,4,-1,13,9,9,20,11,27,9);line(pale,1.5,2,14,11,12,18,14);
    for(let j=0;j<3;j++){
      const t=wrap(phase+j/3),x=3+10*j,y=3+j*2;
      c.save();c.globalAlpha*=Math.sin(t*Math.PI)**.45;
      if(t<.75){
        const r=7*ease(t/.75);
        bead(x,y,r+1,ink);bead(x,y,r,color);bead(x-r*.3,y-r*.47,r*.32,tip,.54);
      }else{
        const v=(t-.75)*4;
        for(let k=-1;k<2;k++)bead(x+8*k*v,y-5-10*Math.sin(Math.PI*v),2*(1-v),pale);
      }
      c.restore();
    }
    curl(b,pale,2.1,6,-4,0,-11,11,-20,1+sway*3,-28);
  },
  lamprey({c,ink,mid,color,pale,tip,line,bead,stone,sway,breath,reveal}){
    c.translate(13,-6);c.rotate(.18*sway);
    const x=3+9*sway,y=15+9*breath;
    for(const [tone,width] of [[ink,12],[mid,9],[color,5]] as const){
      c.beginPath();c.moveTo(6,1);c.bezierCurveTo(25,21,-12,8,x,y);
      c.strokeStyle=tone;c.lineWidth=width;c.stroke();
    }
    stone(mid,x,y-4,x+12*sway,y+11,x-8,y+8,x-4,y-1);
    line(pale,1.8,x,y,x+10*sway,y+9);
    bead(4,-3,10,mid);bead(4,-3,8,pale);bead(4,-3,6*reveal,ink);
    for(let j=0;j<9;j++)bead(4+5*Math.cos(j*tau/9),-3+5*Math.sin(j*tau/9),1,tip);
  },
  shell(b){
    const {c,ink,mid,color,pale,tip,bead,line,sway,phase}=b;
    for(let j=0;j<3;j++){
      const x=4+j*6;
      curl(b,j%2?color:pale,4,6,22,x+8*sway,-1,x-6*sway,-8,x+4*sway,-33+j*5);
      rising(b,26-4*j,11,2.8,wrap(phase+j/3),3,47);
    }
    c.translate(16,21);c.rotate(.16*sway);
    for(let j=-3;j<=3;j++){
      c.save();c.rotate(j*.33);
      const h=18-Math.abs(j);
      line(ink,7,0,0,0,-h);line(j%2?pale:color,5,0,0,0,-h);line(tip,1,-1,-4,-1,-h);
      c.restore();
    }
    bead(0,0,7,mid,.55);bead(0,-1,4,pale,.45);
  },
  coil({c,ink,mid,color,pale,tip,bead,sway,breath,reveal}){
    // The entry stun has its own cue. This hook continues to flex during the slow.
    const x=21+5*sway,y=2+8*breath;
    for(const [tone,width] of [[ink,15],[mid,12],[color,7]] as const){
      c.beginPath();c.moveTo(-4,21);c.bezierCurveTo(26,25,x+17,-19,x,-20);
      c.bezierCurveTo(5,-26,1,y,x-7,y-6*reveal);
      c.strokeStyle=tone;c.lineWidth=width;c.stroke();
    }
    // Keep every sucker attached to the same cubic as the limb.
    for(let j=0;j<6;j++){
      const t=.17+j*.132,u=1-t;
      const px=-4*u**3+78*u*u*t+3*(x+17)*u*t*t+x*t**3;
      const py=21*u**3+75*u*u*t-57*u*t*t-20*t**3;
      const dx=30*u*u+2*(x-9)*u*t-17*t*t;
      const dy=4*u*u-88*u*t-t*t;
      const n=3.6/Math.hypot(dx,dy);
      bead(px+dy*n,py-dx*n,3,pale);bead(px+dy*n,py-dx*n,1.6,ink);
    }
    bead(x-7,y-6*reveal,3,tip);
  },
  caul(b){
    const {c,ink,mid,color,pale,tip,sway,breath,bead,line}=b;
    const x=21+6*breath;
    c.beginPath();c.moveTo(-1,-33);c.bezierCurveTo(5,-21,2,-9,x,-13);
    c.bezierCurveTo(x-6,1,x-2,6,x+1,12);
    c.quadraticCurveTo(3,4,0,34);c.closePath();c.fillStyle=color;c.fill();
    c.lineWidth=2;c.strokeStyle=pale;c.stroke();
    for(const k of [-1,1]){
      line(mid,2,0,17*k,11,4*k,x,10*k);
      curl(b,pale,2.2,1,k*25,7,k*9,8,k*3,x,k*11);
      bead(x,12*k,4,ink);bead(x,12*k,3,pale);bead(x-1,12*k-1,1.5,tip);
    }
    line(ink,2,5,-9,15,-3,x-3,-6);line(pale,1.3,5,12,13,4,x-4,3);
    bead(9,0,7+breath,mid,1.45);bead(10+2*sway,1,4+breath,pale,1.28);
    bead(10+2*sway,1,2+breath,color,1.44);bead(11+2*sway,-1,1.3,tip);
  },
  briar({c,ink,mid,color,pale,tip,stone,line,sway,reveal}){
    line(ink,5,0,24,13,10,7,-2,12,-14,3,-25);
    line(pale,1.5,0,24,13,10,7,-2,12,-14,3,-25);
    for(let j=0;j<3;j++){
      c.save();c.translate(9,j*14-11);c.rotate(-.47+j*.38+.12*sway);
      c.scale(.65+.35*reveal,1);
      stone(ink,-1,0,8,-9,10,-6,15,-8,22,-3,16,3,17,6,6,7);
      stone(color,0,0,7,-7,10,-4,15,-6,20,-3,13,2,15,5,7,5);
      line(pale,1.3,0,0,9,0,20,-3);line(mid,2,9,0,6,-4);line(tip,1.2,12,0,15,4);
      stone(pale,0,2,4,4,1,10);
      c.restore();
    }
  },
  pole({c,ink,mid,color,pale,tip,stone,line,bead,stacks,reveal,sway}){
    c.translate(16,0);
    for(let j=0;j<3;j++){
      c.save();c.globalAlpha*=ease(3*stacks-j);
      c.beginPath();c.ellipse(0,0,8+j*4,14+4*j,0,0,tau);
      c.strokeStyle=j===2?tip:color;c.lineWidth=1.65;c.stroke();c.restore();
    }
    line(mid,3,-14,0,14,0);
    c.rotate(1.1*(1-reveal)+.065*sway);
    stone(ink,0,-28,6,1,0,26,-6,1);
    stone(color,0,24,5,0,-5,0);
    stone(pale,0,-26,5,0,-5,0);stone(tip,0,-26,0,0,-5,0);
    bead(0,0,4,ink);bead(0,0,2.5,tip);
  },
  tread({c,ink,mid,color,pale,tip,line,bead,stone,stacks,reveal}){
    const impact=ease(stacks*2-1),drop=Math.sin(impact*Math.PI);
    c.translate(15,-4);
    for(const k of [-1,1]){
      line(mid,3,5*k,10,13*k,15,10*k,18,17*k,24);
      line(pale,1,5*k,10,13*k,15,10*k,18,17*k,24);
      c.save();c.globalAlpha*=impact;
      line(color,2,8*k,8,16*k,9,19*k,4);line(pale,1.5,0,14,4*k,19,1,27);
      line(mid,3,6*k,-14,10*k,-20,8*k,-22,13*k,-27);
      line(pale,1.4,6*k,-14,10*k,-20,8*k,-22,13*k,-27);
      stone(pale,12*k,9,15*k,3-7*drop,18*k,7);c.restore();
    }
    c.translate(0,-10*(1-reveal)-6*drop+5*impact);
    for(const [p,w] of [[ink,9],[color,5],[mid,2]] as const)
      line(p,w,-9,12,-12,-3,-9,-12,-4,-15,4,-15,9,-12,12,-3,9,12);
    for(const k of [-1,1]){
      line(pale,3,7*k,12,11*k,11);
      for(let j=0;j<3;j++)bead(k*(j===0?10:11),j*7-9,1.35,tip);
    }
  },
} satisfies Record<string,RimPainter>;
