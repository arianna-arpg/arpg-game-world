import type { RimPainter } from './conditionMaterials';

const tau = 2*Math.PI;
function open(fraction:number, count:number, index:number):number {
  const t=Math.min(1,Math.max(0,count*fraction-index));
  return t*t*(3-2*t);
}

// Positive x points into the playfield. Each material is attached to the same
// inner bevel on either side. In Still the stack state alone changes the pose.
export const stackMaterials={
  boneFan({c,ink,mid,color,pale,tip,stone,line,bead,stacks,sway}){
    // Six knots of five. Fill from the centre out so one splinter is legible.
    const knots=[0,1,-1,2,-2,3];
    for(let j=0;j<knots.length;j++){
      const row=knots[j], y=(row-.5)*10;
      if(30*stacks<=j*5)break;
      c.save();c.translate(1,y);
      c.rotate(y*.013+.024*sway+.04*Math.sin(row*2));
      for(let k=4;k>=0;k--){
        const u=open(stacks,30,5*j+k);
        if(!u)continue;
        const offset=Math.ceil(k/2)*(k%2?1:-1);
        const x=(30-Math.abs(offset)*5-Math.abs(row)*1.45+2*Math.sin(row*4+k))*u;
        c.save();c.globalAlpha*=u;
        c.rotate(offset*.115);c.translate(0,offset*1.1);
        stone(ink,-3,-2,x-5,-2.7,x+1,0,x-6,2,-3,2);
        stone(color,-2,-1,x-5,-1.7,x,0,-2,1.2);
        line(k===0?tip:pale,1.2,2,-.6,x-6,-1,x,0);
        if(!k)bead(3,0,2,pale,1.6);
        c.restore();
      }
      line(ink,3,5,-4,4,3);
      line(mid,1.7,5,-4,4,3);
      bead(4,1,1.1,tip);
      c.restore();
    }
  },
  tornLacing({c,ink,mid,color,pale,tip,stone,line,bead,stacks,sway}){
    // Rivets part along a ragged cut, leaving the two snapped ends visible.
    for(let j=0;j<5;j++){
      const u=open(stacks,5,j), y=(j-2)*12;
      const x=12+Math.cos(4*j)*1.5;
      const a=x-3-5*u, b=x+4+(7+sway)*u;
      stone(mid,0,y-8,a+1,y-6,a+4,y-2,a+2,y+7,0,y+8);
      stone(ink,b-3,y-7,b+5,y-5,b+8,y,b+5,y+7,b-3,y+6,b-5,y+3);
      line(color,2,b-3,y-6,b-4,y+2,b-1,y+6);
      line(pale,1.4,a+1,y-6,a+3,y-2,a+2,y+5);
      for(const x0 of [a,b]){bead(x0,y,3,ink);bead(x0,y,2,color);bead(x0,y-1,1,tip)}
      // Draw two loose threads so the exposed gap really shows the scene.
      const dir=j%2?-1:1, tail=dir*u*(4+sway);
      line(tip,1.75,a,y,a+3,y-tail*.34,a+3.5+u,y-tail);
      line(tip,1.75,b,y,b-3,y+tail*.34,b-3.5-u,y+tail);
      if(u>0&&u<1){
        c.save();c.globalAlpha*=Math.sin(Math.PI*u);
        line(tip,1.3,x-2,y-4,x-5,y-9,x-2,y-8);
        line(pale,1.3,x+2,y+4,x+5,y+9);
        c.restore();
      }
    }
  },
  gnats({c,ink,mid,color,pale,tip,stone,line,bead,stacks,angle}){
    for(let j=0;j<6;j++){
      const u=open(stacks,6,j);
      if(!u)continue;
      const t=angle+2.4*j;
      c.save();c.globalAlpha*=u;
      // Two staggered flights. Keep each wingbeat clear of the next fly.
      const lane=j%2, y=[0,-10,20,10,-20,-30][j];
      c.translate(9+lane*15+2.6*Math.cos(t*2),y+2*Math.sin(t*3));
      c.rotate(.68*Math.sin(t*2)+.26);c.scale(.94*u,.94*u);
      for(const side of [-1,1]){
        c.save();c.scale(side,1);
        line(ink,1.6,0,-1,5,-4,6,-2);
        c.rotate(.42*Math.cos(7*t));
        stone(mid,0,-2,7,-1,10,3,7,6,4,5);
        bead(6,1.8,3.9,pale,.77);
        line(tip,1.4,2,-.5,8,2);
        c.restore();
      }
      bead(0,1,4,'#191518',1.65);bead(0,2,2.6,color,1.48);
      line(ink,1.8,-2,2,2,2);
      bead(0,-3,3.6,'#211724',.98);
      bead(-1.3,-4,1.15,tip);bead(1.3,-4,1.15,tip);
      c.restore();
    }
  },
  lodestone({c,ink,mid,color,pale,tip,stone,line,bead,stacks,reveal,sway}){
    // Sister of the Boreal compass. A copper yoke arches over the south point.
    c.translate(16,0);
    for(let j=0;j<3;j++){
      const u=open(stacks,3,j);
      c.save();c.globalAlpha*=u;
      c.beginPath();c.ellipse(0,0,7+j*4,15+j*4,0,0,tau);
      c.strokeStyle=j===2?tip:color;c.lineWidth=1.6;c.stroke();c.restore();
    }
    for(const [paint,w] of [[ink,7],[color,4.5],[pale,1.5]] as const){
      c.beginPath();c.moveTo(-12,3);c.arc(0,-9,12,Math.PI,2*Math.PI);
      c.lineTo(12,3);c.strokeStyle=paint;c.lineWidth=w;c.stroke();
    }
    for(const sign of [-1,1])line(tip,5,sign*12,2,sign*12,5);
    c.rotate(-1.2*(1-reveal)+.062*sway);
    stone(ink,0,-18,-6,0,0,29,6,0);
    stone(color,0,-17,-4,0,4,0);
    stone(pale,0,27,-5,0,5,0);stone(tip,0,27,0,0,-5,0);
    bead(0,0,4,ink);bead(0,0,2.5,tip);
  },
  eclipse({c,ink,mid,color,pale,tip,stone,line,bead,stacks,sway,angle,breath}){
    c.translate(14,0);
    for(let j=0;j<16;j++){
      c.save();c.rotate(j*tau/16+.07*sway);
      const len=17+(j%4===0?10:j%2?1:5)+2*Math.cos(2*angle+j);
      stone(color,-1.7,13,0,len,1.7,13);
      if(j%4===0)line(tip,1.4,0,16,0,len-1);
      c.restore();
    }
    bead(0,0,15,ink);bead(0,0,14,pale);bead(0,0,12,color);
    c.save();c.beginPath();c.arc(0,0,13,0,tau);c.clip();
    const x=25-23*stacks;
    bead(x,1,14,tip);bead(x+.7,1,14,'#311d40');
    bead(x+1,2,12,'#17162b');
    c.restore();
    // The corona stays visible even at totality.
    const y=14*Math.sin(angle),glint=14*Math.cos(angle);
    bead(glint,y,1.7+breath,tip);
    for(let j=0;j<3;j++){
      const u=open(stacks,3,j);
      bead((j-1)*7,26-Math.abs(j-1)*2,2.5,mid);
      bead((j-1)*7,26-Math.abs(j-1)*2,2*u,tip);
    }
  },
  pollen({c,ink,mid,color,pale,tip,stone,line,bead,stacks,sway,phase,angle}){
    line(ink,6,-1,31,7,15,3,-5,8,-25);
    line(color,2,0,30,6,15,3,-6,8,-25);
    for(let j=0;j<3;j++){
      const u=open(stacks,3,j);
      c.save();c.translate(9+3*(j%2),19-19*j);c.rotate(-.48+.09*sway);
      stone(mid,-7,1,4,-8,17,0,6,8);bead(7,0,6,ink,.8);
      bead(8,0,2+4*u,'#ffbe4c',.94);bead(9,-1,1+2*u,'#fff4b1');
      for(const sign of [-1,1]){
        c.save();c.scale(1,sign);c.rotate(.73*u);
        stone(color,-4,0,3,6,9,7,17,0,6,2);
        line(pale,1.5,0,1,8,5,16,0);
        c.restore();
      }
      for(let k=0;k<4;k++){
        const t=(phase*2+j*.31+k*.25)%1;
        bead(12+t*13,6*Math.sin(angle+k)*t,1.75*u*Math.sin(t*Math.PI),k%2?tip:'#ffe18c');
      }
      c.restore();
    }
  },
  voltaic({c,ink,mid,color,pale,tip,stone,line,bead,stacks,angle,breath,phase}){
    // Three Leyden plates. A stripped vane leaves a dark channel and a
    // short filament venting into the rim, even when the last is empty.
    line(ink,8,6,-28,6,28);line(pale,1.7,4,-28,4,28);
    for(const y of [-28,28]){bead(6,y,4,mid);bead(6,y,2,tip)}
    for(let j=0;j<3;j++){
      const u=open(stacks,3,j);
      c.save();c.translate(6,16*(j-1));
      stone(ink,-3,-7,18,-7,24,-2,24,2,18,7,-3,7);
      line(mid,2,2,-5,18,-5,23,0,18,5,2,5);
      line(pale,1.3,3,-5,17,-5,22,0);
      stone(color,1,-3,1+16*(1-u),-3,1+19*(1-u),0,1+16*(1-u),3,1,3);
      line(tip,1.4,1,0,1+16*(1-u),0);
      if(u>0){
        c.globalAlpha*=u;
        const dy=2*Math.sin(angle*3+j);
        line(color,2.4,2,-6,10,-2+dy,7,2,16,6);
        line(tip,1,2,-6,10,-2+dy,7,2,16,6);
        const t=(phase*2+j/3)%1;
        bead(17+11*t,dy+5*t,2*Math.sin(t*Math.PI),tip);
        bead(2,0,1.7+breath,tip);
      }
      c.restore();
    }
  },
} satisfies Record<string,RimPainter>;
