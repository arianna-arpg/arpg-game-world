import type { EdgeDetail } from '../screenFx';

/** The same tools, dark ground and bevel light as the wound materials.
 * x grows inward on either side of the screen. All positions are local. */
interface RimBrush {
  c:CanvasRenderingContext2D;
  ink:string; mid:string; color:string; pale:string; tip:string;
  alpha:number; phase:number; angle:number; sway:number; breath:number;
  stacks:number; reveal:number; detail?:EdgeDetail;
  line:(paint:string,width:number,...points:number[])=>void;
  stone:(paint:string,...points:number[])=>void;
  bead:(x:number,y:number,r:number,paint:string,ratio?:number)=>void;
}
export type RimPainter=(b:RimBrush)=>void;
const tau=2*Math.PI;
const sat=(n:number)=>Math.max(0,Math.min(1,n));
const ease=(n:number)=>sat(n)**2*(3-2*sat(n));

// Every painter inherits a saved context and its own stable phase.
// The approach and retreat use the same envelope as the edge itself.
export const conditionMaterials={
  stirrup({c,ink,mid,color,pale,tip,line,bead,stone,reveal,sway}){
    // Torn reins above a freely swinging brass stirrup.
    line(ink,7,0,-36,13,-26,12,-20);
    line(mid,4,0,-36,13,-26,12,-20);
    line(pale,1,0,-34,11,-25,10,-20);
    stone(color,10,-22,16,-22,18,-16,14,-19,10,-15);
    c.translate(12,-19+10*reveal);c.rotate(.22*sway-.36*(1-reveal));
    line(ink,6,-1,-4,0,4);bead(0,3,4,color);bead(0,3,2,ink);
    for(const [tone,width] of [[ink,6],[color,3.5]] as const)
      line(tone,width,0,4,8,10,12,23,10,26,-10,26,-12,23,-8,10,0,4);
    line(tip,1.4,-10,22,-7,11,0,6,5,10);
    line(mid,5,-9,25,9,25);line(pale,1.8,-10,23,10,23);
  },
  leaves({c,ink,mid,color,pale,tip,line,stone,bead,sway,reveal}){
    line(ink,5,0,-30,11,-13,8,8,0,27);line(color,2,0,-30,11,-13,8,8,0,27);
    for(let j=0;j<3;j++){
      c.save();c.translate(j===1?11:6,j*15-20);c.rotate(-.72+1.24*reveal+j*.21+.08*sway);
      const r=j===1?21:16;
      stone(ink,-1,0,7,-8,r,-3,r+2,10,12,5,6,6);
      stone(color,0,0,7,-6,r,-2,r+1,8,12,4,6,5);
      stone(mid,0,0,11,-1,r+1,8,12,4,6,5);
      line(pale,1.3,0,0,10,-1,r,6);line(tip,1,7,-5,r-2,-2);
      c.restore();
    }
    bead(6,24+3*sway,1.6,pale,1.65);
  },
  pendulum({c,ink,mid,color,pale,tip,bead,line,stone,sway,breath}){
    bead(13,-18,12,color);bead(16,-22,11,ink);
    stone(tip,16,-28,18,-22,22,-20,18,-18,16,-12,14,-18,10,-20,14,-22);
    c.translate(13,-7);c.rotate(sway*.25);
    line(ink,4,0,0,0,24);line(pale,1.5,0,0,0,24);
    bead(0,18,4,mid);bead(0,26,9,ink);bead(0,26,7.5,color);bead(1,28,5,mid);
    bead(-1,24,4+breath,pale);bead(-2,23,2.1,tip);
  },
  clock({c,ink,mid,color,pale,tip,line,bead,stone,reveal}){
    c.translate(18,0);c.scale(.91,.91);
    bead(0,0,18,ink);bead(0,0,16,mid);bead(0,0,13,ink);
    for(let j=0;j<12;j++){
      c.rotate(tau/12);
      if(j%3===0)stone(pale,12,0,18,-3,24,0,18,3);
      else line(color,1.6,13,0,16,0);
    }
    // A clock that stops, including its highlights. No idle rotation.
    c.rotate(-1.3*(1-reveal));
    line(color,3,-8,-4,0,0,2,-11);line(tip,1.5,-8,-5,0,0,2,-11);
    bead(0,0,2.6,pale);
    line(tip,1.1,7,-15,4,-8,9,-4,3,5,7,9,5,15);
  },
  stitch({c,ink,mid,color,pale,tip,line,bead,stone,reveal,breath}){
    c.translate(13,0);
    stone(ink,-15,-5,0,-24,15,-5,14,9,0,24,-15,8);
    for(const k of [-1,1]){
      const d=k*(3+(1-reveal)*6);
      line(color,2.6,-13,d,0,k*21,13,d);
      line(pale,1.5,-7,d,0,k*15,7,d);
      bead(0,k*10,2+breath,pale);
      line(mid,2,-13,d,13,d);
    }
    for(let j=-1;j<=1;j++){
      const x=j*8;
      line(ink,4,x-2,6,x+2,-6);line(tip,2.2,x-2,6,x+2,-6);
    }
  },
  sword({c,ink,mid,color,pale,tip,line,stone,bead,sway,reveal}){
    c.translate(14,0);c.rotate(.41);
    line(ink,7,0,10,0,24);line(mid,4,0,10,0,24);bead(0,24,3.5,pale);
    stone(ink,-7,12,-7,-4,-2,0,4,-5,7,-3,7,12);
    stone(color,-5,11,-5,-1,-2,2,4,-3,5,-1,5,11);
    stone(tip,-5,10,-5,0,-2,2,0,1,0,10);
    line(ink,6,-11,8,-6,11,6,11,11,8);line(color,3,-11,8,-6,11,6,11,11,8);
    bead(0,11,2.6,tip);
    c.translate(-4*reveal,-6*reveal);c.rotate((-.32+.06*sway)*reveal);
    stone(ink,-7,-3,-7,-16,0,-25,7,-16,7,-2,4,-4,-2,2);
    stone(color,-5,-3,-5,-16,0,-23,5,-16,5,-5,4,-6,-2,0);
    stone(tip,-5,-3,-5,-16,0,-23,0,-2,-2,0);
  },
  roots({c,ink,mid,color,pale,tip,stone,line,detail,sway}){
    const freed=4*(detail?.escape??0);
    for(let j=3;j>=0;j--){
      const grip=1-ease(freed-j);
      if(grip===0)continue;
      c.save();c.globalAlpha*=grip;c.translate(-24*(1-grip),15*j-23);
      c.rotate((j-1.5)*.19+.05*sway);
      const x=j===0||j===3?24:30,bend=8+3*Math.sin(j*4+sway);
      // Taper both branches. The strand loosens sideways before slipping free.
      c.beginPath();c.moveTo(-2,-6);
      c.bezierCurveTo(7,3,14,-bend-3,x-3,-3);
      c.quadraticCurveTo(x+2,0,x-4,9);
      c.quadraticCurveTo(x-2,-4,x-11,1);
      c.quadraticCurveTo(3,7,-2,4);
      c.fillStyle=mid;c.fill();c.strokeStyle=ink;c.lineWidth=2;c.stroke();
      c.beginPath();c.moveTo(-2,-4);c.bezierCurveTo(9,3,19,-bend-5,x-3,0);
      c.strokeStyle=pale;c.lineWidth=1.9;c.stroke();
      line(color,2,8,0,14,5,19,5);line(tip,1,14,5,17,9);
      stone(color,10,-3,13,-10,19,-11,16,-6);
      line(pale,1,10,-3,18,-10);
      c.restore();
    }
  },
  hooves({c,mid,ink,color,tip,phase,line}){
    for(let j=0;j<4;j++){
      const t=(phase*2+j/4)%1;
      c.save();c.globalAlpha*=Math.sin(Math.PI*t)**.75;
      c.translate(j%2===0?9:22,35-70*t);c.rotate(j%2===0?-.24:.24);
      for(const [p,w] of [[ink,6],[color,3.5]] as const)
        line(p,w,-5,5,-6,-1,-3,-6,3,-6,6,-1,5,5);
      line(tip,1.6,-5,-2,-3,-5,3,-5);line(mid,1.6,1,6,1,13);
      c.restore();
    }
  },
  lantern({c,ink,mid,color,pale,tip,line,bead,stone,sway,breath}){
    c.translate(15,0);c.rotate(.065*sway);
    line(mid,3,0,-23,0,23);bead(0,-21,4,pale);bead(0,-21,2,ink);
    stone(ink,-14,-12,0,-19,14,-12,10,12,0,20,-10,12);
    for(const k of [-1,1]){
      line(color,2,-12,k*11,0,k*18,12,k*11);
      line(pale,1.5,k*11,-10,k*8,10);line(mid,2,-8,k*10,8,k*10);
    }
    const x=sway*2;
    bead(x,1,4+2*breath,color,1.45);stone(tip,x-3,1,x*2,-9,x+3,2,x,7);
    bead(0,22,2,tip);
  },
  grip({c,ink,mid,color,pale,tip,line,bead,stone,reveal,breath}){
    for(let j=3;j>=0;j--){
      c.save();c.translate(0,j*11-17);
      c.rotate(.18*(j-1.5)+.5*(1-reveal));
      const x=28-Math.abs(j-1)*4-2*breath;
      stone(ink,-1,-7,x-5,-6,x+4,-3,x+4,6,x-4,9,0,6);
      stone(mid,-1,-5,x-5,-5,x+2,-2,x+2,5,x-4,7,0,4);
      line(color,3,0,-3,x-6,-4,x,-1);line(pale,1,2,-4,x-5,-5);
      line(ink,1.5,x-7,-3,x-9,1,x-7,4);
      bead(x-2,1.5,4.1,ink,.88);bead(x-2,1.5,3.4,pale,.85);
      line(tip,1.2,x-4,0,x,0);line(mid,1,x-15,-1,x-16,3);
      c.restore();
    }
    stone(ink,0,-29,9,-29,20,-19,14,-7,1,-14);
    stone(color,0,-26,8,-26,16,-19,12,-12,1,-16);line(pale,2,8,-23,13,-18);
  },
  throat({c,ink,mid,color,pale,tip,stone,line,reveal,breath}){
    stone(ink,-3,-32,16,-23,22,-9,22,10,16,23,-3,32);
    for(const k of [-1,1]){
      c.save();c.scale(1,k);c.translate(0,-9*(1-reveal)-breath*2);
      for(let j=0;j<3;j++){
        const x=j*9,y=j*j*2;
        stone(mid,x,-24+y,x+10,-23+y,x+5,-2+y*.4);
        stone(pale,x,-22+y,x+8,-21+y,x+5,-3+y*.4);
        line(tip,1.3,x+1,-21+y,x+5,-5+y*.4);
      }
      line(mid,7,-1,-26,12,-24,22,-18,27,-10);
      line(color,2,-1,-24,11,-22,21,-16,26,-10);
      c.restore();
    }
  },
  sun({c,ink,mid,color,pale,tip,line,bead,stone,stacks,breath}){
    c.translate(14,0);
    for(let j=0;j<8;j++){
      const lit=ease(stacks*8-j);
      c.save();c.rotate((j-3.5)*.565);
      const end=15+(7+2*breath)*lit;
      stone(ink,9,-4,end+1,0,9,4);
      stone(mid,10,-3,15,0,10,3);
      c.globalAlpha*=lit;
      stone(color,10,-3,end,0,10,3);line(tip,1.3,11,-1,end-2,0);
      c.restore();
    }
    bead(0,0,11,ink);bead(0,0,9,color);bead(0,0,7,mid);
    bead(0,0,3+stacks*4,pale);bead(0,0,2+breath,tip);
  },
  iris({c,ink,mid,color,pale,tip,bead,line,stone,stacks,sway}){
    c.translate(15,0);
    const h=2+10*stacks;
    for(const k of [-1,1]){
      line(mid,3,-14,k*6,0,k*(h+8),14,k*6);
      stone(color,-3,k*(h+8),0,k*(h+15),3,k*(h+8));
    }
    c.beginPath();c.moveTo(-16,0);
    c.quadraticCurveTo(0,-2*h,16,0);c.quadraticCurveTo(0,2*h,-16,0);
    c.fillStyle=ink;c.fill();c.strokeStyle=pale;c.lineWidth=2;c.stroke();c.clip();
    const x=3*sway;
    bead(x,0,7+stacks,color);bead(x,0,2.8,ink,2.8);bead(x-3,-3,1.9,tip);
  },
  masks({c,ink,mid,color,pale,tip,line,stone,sway}){
    for(const k of [-1,1]){
      c.save();c.translate(14+3*k,11*k);c.scale(k,1);c.rotate(.32*sway-.26*k);
      stone(ink,-12,-12,1,-8,12,-12,10,4,2,13,-8,7);
      stone(k<0?color:pale,-10,-10,1,-6,10,-10,8,3,2,11,-6,6);
      stone(mid,0,-6,10,-10,8,3,2,11,3,4);
      stone(ink,-8,-5,-1,0,-6,0);stone(ink,9,-6,6,0,2,0);
      line(ink,2,-3,4,1,4-2*k,5,4);line(tip,1.4,-10,-10,-1,-6);
      c.restore();
    }
  },
  prison({c,ink,mid,color,pale,tip,line,stone,phase,reveal}){
    for(let j=0;j<3;j++){
      c.save();c.translate(j*10+(1-reveal)*j*4,0);
      const h=29-j*5;
      stone(ink,0,-h+5,10,-h-2,10,h-3,0,h+2);
      stone(mid,1,-h+5,9,-h,9,h-4,1,h);
      stone(color,1,-h+5,9,-h,2,h-1);
      line(pale,1.6,1,h,1,-h+5,9,-h);
      const t=(phase+j*.075)%1;
      c.globalAlpha*=Math.sin(t*Math.PI);
      line(tip,2.5,2,h*(1-2*t),8,h*(1-2*t)-6);
      c.restore();
    }
    for(const k of [-1,1])line(tip,1.2,0,k*29,20,k*21,30,k*15);
  },
  coal({c,ink,mid,color,pale,tip,line,bead,stone,phase,sway,detail}){
    const heat=1-(detail?.fuse??1);
    c.translate(13,0);
    stone(ink,-14,-14,1,-19,13,-10,16,5,6,17,-12,14);
    stone(mid,-12,-13,1,-17,12,-9,14,4,5,15,-11,12);
    stone(ink,-10,-11,-2,-14,3,-6,-2,1);stone(ink,10,-7,12,2,3,6,5,-4);
    stone(ink,-8,0,1,7,-7,11);stone(ink,1,10,12,5,5,13);
    line(color,1.6,-8,-15,2,-1,12,4);line(color,1.6,-11,6,-3,3,4,-3,9,-12);
    if(detail?.fuse===undefined)return;
    bead(0,1,4+heat*5,color);
    stone(pale,-5,3,sway*3,-9-heat*10,3,-2,7,-5,5,5,-1,9);
    bead(0,3,2+heat*2,tip,1.3);
    for(let j=0;j<4;j++){
      const t=(phase*2+.25*j)%1;
      bead(4*Math.sin(t*tau+j)+j*3,-12-21*t,2*(1-t),pale);
    }
  },
  web({c,ink,mid,color,pale,tip,line,bead,phase,sway}){
    const x=13+sway*1.5;
    for(const k of [-1,1]){
      line(mid,2.7,0,32*k,x,0,31,21*k);line(pale,1.15,0,32*k,x,0,31,21*k);
      line(color,1.3,0,21*k,x,14*k,22,10*k,29,0);
      line(color,1.2,0,11*k,x,7*k,21,0);
      bead(22,10*k,2,pale);
    }
    line(mid,2,0,0,29,0);
    const t=phase*2%1;
    c.globalAlpha*=.25+.75*Math.sin(Math.PI*t);
    c.scale(1,phase<.5?1:-1);
    line(color,4,2,-28,x+3,-10,x-3,-10,x,0,22,10,18,9,30,20);
    line(tip,1.5,2,-28,x+3,-10,x-3,-10,x,0,22,10,18,9,30,20);
    bead(x,0,4,tip);
  },
  brand({c,ink,mid,color,pale,tip,line,stone,detail}){
    c.translate(14,0);
    const left=detail?.fuse;
    for(const k of [-1,1]){
      c.save();c.scale(k,1);
      const d=6+8*(left??1);
      stone(ink,0,26,15,2,8,-6,d+2,-24,0,-10,6,0);
      stone(color,0,23,13,2,6,-6,d,-21,2,-10,8,0);
      line(pale,1.7,d,-21,6,-6,13,2,0,23);
      line(mid,3,3,20,8,20,8,14);
      c.restore();
    }
    if(left!==undefined){
      const y=6-24*left;
      stone(tip,-3,y,0,y-7,3,y,0,y+8);
      line(pale,1,0,y-3,0,-28);
    }
  },
  keg({c,ink,mid,color,pale,tip,line,bead,stone,detail,breath}){
    c.translate(13,9);c.rotate(-.18);
    stone(ink,-9,-13,9,-13,13,-4,12,8,9,15,-9,15,-13,7,-13,-5);
    stone(mid,-8,-12,8,-12,11,-3,9,13,-9,13,-11,-3);
    for(const k of [-1,1]){
      line(color,1.4,3*k,-11,5*k,-1,4*k,12);
      line(ink,5,-11,8*k,0,8*k+1,11,8*k);line(pale,2,-11,8*k,0,8*k+1,11,8*k);
    }
    const f=detail?.fuse;
    if(f===undefined)return;
    const wick=(t:number)=>[4*Math.sin(t*5),-12-20*t] as const;
    for(let j=0;j<9;j++)line(pale,2,...wick(j*f/9),...wick((j+1)*f/9));
    const [x,y]=wick(f);
    bead(x,y,4+breath,color);bead(x,y,2.5,tip);
    for(let j=0;j<5;j++){
      const a=j*tau/5+breath;
      line(pale,1.5,x+4*Math.cos(a),y+4*Math.sin(a),x+8*Math.cos(a),y+8*Math.sin(a));
    }
  },
  scales({c,ink,mid,color,pale,tip,line,bead,stone,stacks}){
    for(let j=2;j>=0;j--){
      const slip=Math.sqrt(stacks)*(j+1);
      c.save();c.translate(2+slip*3,16*j-21+slip*4);c.rotate(.32*slip);
      stone(ink,-4,-7,20,-7,24,6,10,16,-4,10);
      stone(mid,-4,-5,19,-5,22,5,10,14,-4,8);
      stone(color,-4,-5,19,-5,10,11,-4,6);
      line(pale,1.8,-3,7,10,13,21,5);
      bead(4,-1,2.2,ink);bead(4,-2,1.4,tip);
      line(ink,2.4,13,-5,11,0,15,1,12+slip,1+slip*4);
      c.restore();
    }
  },
  ribs({c,ink,mid,color,pale,tip,line,bead,stacks,breath}){
    line(ink,8,3,-22,2,18);line(mid,5,3,-22,2,18);
    for(let j=0;j<3;j++){
      const split=ease(stacks*3-j);
      c.save();c.translate(3,j*15-18);
      bead(0,0,4,color);bead(0,-1,2,pale);
      line(ink,7,1,0,9,-3,12,-1);line(pale,4,1,0,9,-3,12,-1);
      c.translate(12+split*3,split*4);c.rotate(.54*split+.05*breath);
      line(ink,7,0,-1,8,2,12,11);line(color,4,0,-1,8,2,12,11);
      line(tip,1.6,1,-2,9,2,12,10);
      c.restore();
    }
  },
  heart({c,ink,mid,color,pale,tip,stone,bead,line,breath,stacks}){
    c.translate(14,0);
    const d=21-10*stacks;
    for(const k of [-1,1]){
      line(ink,4,0,k*(d+10),0,k*d);
      line(tip,1.6,0,k*(d+10),0,k*d);
      stone(pale,-5,k*(d+5),0,k*(d-2),5,k*(d+5));
      line(mid,3,9*k,0,17*k,0);
    }
    c.scale(1+.08*breath,1+.08*breath);
    bead(0,0,11,ink);
    bead(-4,-3,4.8,color);bead(4,-3,4.8,color);
    stone(color,-8,-1,8,-1,0,9);stone(mid,0,0,8,-1,0,9);
    line(tip,1.7,-7,-4,-5,-6,-3,-6);
  },
} satisfies Record<string,RimPainter>;
