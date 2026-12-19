import type { CrossingCue } from '../../data/crossingCues';
import type { EffectVoiceFlash } from './effectVoice';

import { vaporTear } from './vaporTear';

type Brush = CanvasRenderingContext2D;
const tau = Math.PI * 2;
function ease(t: number) { const u = Math.max(0,Math.min(1,t)); return u*u*(3-2*u); }
function ribbon(c: Brush,x: number,y: number,cx: number,cy: number,ex: number,ey: number,color: string,w: number) {
  c.beginPath(); c.moveTo(x,y); c.quadraticCurveTo(cx,cy,ex,ey); c.strokeStyle=color; c.lineWidth=w; c.stroke();
}
function lens(c: Brush,x: number,y: number,a: number,b: number,tilt: number,color: string) {
  c.beginPath(); c.ellipse(x,y,a,b,tilt,0,tau); c.fillStyle=color; c.fill();
}
function shard(c: Brush,x: number,y: number,w: number,h: number,angle: number,rock: string,face: string) {
  c.save(); c.translate(x,y); c.rotate(angle);
  c.beginPath();c.moveTo(-w,0);c.lineTo(-.4*w,-h);c.lineTo(w,-.55*h);c.lineTo(.65*w,.55*h);c.closePath();
  c.fillStyle=rock;c.fill();ribbon(c,-w,0,-w*.6,-h*.6,-w*.4,-h,face,1.3);c.restore();
}
export function paintCrossing(c: Brush,f: EffectVoiceFlash,t: number,cue: CrossingCue) {
  const e=ease(t/.8),lift=Math.sin(Math.PI*e),shade='#536275',foam='#eafaff';
  c.save();c.translate(f.pos.x,f.pos.y);c.scale(f.radius/35,f.radius/35);
  c.globalAlpha*=ease(t/.13)*(1-ease((t-.71)/.29));c.lineCap='round';c.lineJoin='round';
  switch(cue){
    case 'geyser':
      for(const side of [-1,1]){
        // The narrow stem stays in front of the traveler. The spray opens
        // at its crown, with droplets following successive ballistic arcs.
        c.beginPath();c.moveTo(side*15,7);c.bezierCurveTo(side*4,5,side*2,-8,side*3,-8-28*lift);
        c.bezierCurveTo(side*6,-6-31*lift,side*6,1,side*18,5);c.closePath();c.fillStyle='rgba(118,195,219,.72)';c.fill();
        ribbon(c,side*13,6,side*3,4,side*3,-6-28*lift,'#e0f9ff',1.65);
        for(let j=0;j<5;j++){
          const phase=(t*1.8+j/5)%1;
          c.save();c.globalAlpha*=Math.sin(Math.PI*phase);
          lens(c,side*(4+phase*(9+j)), -6-28*lift-8*Math.sin(phase*Math.PI)+14*phase*phase,1.1,1.85,-side*.42,foam);
          c.restore();
        }
      }break;
    case 'ascent':
      for(let j=0;j<4;j++){
        const a=j*tau/4+e*.75,x=Math.cos(a)*20,y=Math.sin(a)*7;
        const topX=x*.45+Math.sin(a+e)*4,topY=-10-e*30;
        c.beginPath();c.moveTo(x,y+5);c.bezierCurveTo(x*1.12,y-6,x*.48,-20,topX,topY);
        c.bezierCurveTo(x*.62,-17,x*1.25,y-4,x+2.5,y+5);c.closePath();
        c.fillStyle='rgba(245,216,143,.68)';c.fill();
        ribbon(c,x,y+4,x*1.12,y-8,topX,topY,'#fff0c2',1.25);
        const u=(t*1.3+j*.25)%1;
        c.save();c.globalAlpha*=Math.sin(Math.PI*u);
        lens(c,x*(1-u)+topX*u,y+2+(topY-y)*u,1.35,2.65,-x*.014,'#fff8df');c.restore();
      }break;
    case 'cloudfall': case 'vapor':{
      const seed=Math.floor(f.pos.x*.19+f.pos.y*.37),tilt=(seed%9-4)*.14;
      vaporTear(c,0,0,32,cue==='vapor' ? .58+.42*e:ease(t/.48),seed,tilt);
      c.rotate(tilt);
      for(let j=0;j<10;j++){
        const side=j%2?1:-1,x=(Math.floor(j/2)-2)*9,phase=.7+j%3*.16;
        const y=side*(4+e*(9+j%3*3)),w=(4+j%3)*(1-.55*e);
        lens(c,x+side*e*3,y,w,w*.57,phase,'#bbd0e1');
        ribbon(c,x,y,x+2,y+side*e*5,x+7*e,y+side*e*6,foam,.8);
      }break;}
    case 'chasm':case 'bedrock':{
      const close=cue==='bedrock',gap=close?11*(1-e):1+9*e;
      c.translate(0,close?10:4);
      const ridge=[-1,2,-.5,1.6,-2.2,1,0];
      c.beginPath();
      for(let i=0;i<ridge.length;i++){
        const x=(i-3)*10,y=ridge[i]-gap*Math.sin(i*Math.PI/6);
        if(!i)c.moveTo(x,y);else c.lineTo(x,y);
      }
      for(let i=6;i>=0;i--)c.lineTo((i-3)*10,ridge[i]+gap*Math.sin(i*Math.PI/6));
      c.closePath();c.fillStyle=close?'#483942':'#29232e';c.fill();
      for(const side of [-1,1])for(let j=0;j<6;j++){
        const x=(j-2.5)*10,y=side*gap*Math.sin((j+.5)*Math.PI/6)+ridge[j];
        ribbon(c,x-5,y,x-2,y+side*1.8,x+4,y+ridge[j+1]-ridge[j],side<0?'#7f777b':f.color,1.6);
        if((j+(side+1)/2)%2===0)shard(c,x+2,y+side*(1.5+(close?0:e*3)),1.8+j%2,2.3,side*(.15+e*.45),'#71676b',f.color);
      }
      if(close)for(let j=0;j<10;j++)lens(c,(j-4.5)*5.6,1-lift*(2+j%3*5),1.8,1.2,0,'#dccec2');
      break;}
    case 'stoneCauseway':{
      c.rotate(f.facing??0);
      const ridges=[0,-2.8,1.7,-.9,2.8,-1.5,1,0];
      for(let j=0;j<ridges.length-1;j++){
        const split=ease((t-j*.045)/.27),x=(j-3.5)*9,y=ridges[j],dx=9*split,dy=(ridges[j+1]-y)*split;
        if(!split)continue;
        ribbon(c,x,y,x+dx*.65,y+dy*.28,x+dx,y+dy,'#525565',1.7+2*split);
        ribbon(c,x,y+2,x+dx*.65,y+dy*.28+2,x+dx,y+dy+2,'#dad5c5',1.2);
        if(j%2===1){
          const side=j===3?1:-1;
          ribbon(c,x+3,y,x+1,y+side*3*split,x+5,y+side*(5+j*.8)*split,'#687080',1.6);
          shard(c,x+3,y+side*(3+5*split)+4*split*split,2.4,2.2,.45*side*split,'#838490',f.color);
        }
      }break;}
    case 'causeway':
      vaporTear(c,0,0,34,e,f.pos.x*.11+f.pos.y*.06,f.facing??0);break;
    case 'drift':
      for(const side of [-1,1])for(let j=0;j<5;j++){
        const x=side*(3+14*e+j*3.5),y=side*3.2+Math.sin(j*1.7)*2.7;
        lens(c,x,y,5.7,3.1+j%2,-.15,'#788a9d');lens(c,x,y-1.7,5.9,3+j%2,-.15,f.color);
        ribbon(c,x-side*2,y+1,x-side*6,y+3,x-side*(6+5*e),y+2,foam,.9);
      }break;
    case 'gust':
      c.rotate(f.facing??0);
      for(let j=0;j<6;j++){
        const s=(t*(1.6+j*.06)+j*.173)%1,y=(j-2.5)*5.1,x=-30+59*s,w=Math.sin(Math.PI*s);
        c.save();c.globalAlpha*=w;ribbon(c,x-11,y+2,x-4,y-3,x+5,y,shade,2.8);
        ribbon(c,x-11,y+1,x-4,y-4,x+5,y-1,f.color,1.5);
        lens(c,x+5,y-1,2.4,1,-.2,foam);c.restore();
      }break;
    case 'scramble':
      for(let j=0;j<4;j++){
        const s=ease((t-j*.065)/.5),side=j%2?-1:1,x=side*(14+4*Math.floor(j/2));
        ribbon(c,x*1.4,18,x,15,x,18-s*12,'#544839',3.2);
        ribbon(c,x*1.4,17,x-1,14,x-1,17-s*12,f.color,1.5);
        shard(c,x,17+s*4,2.3,1.8,side*s,'#796749',f.color);
      }break;
    case 'hollow':
      for(let j=0;j<8;j++){
        const x=(j-3.5)*7.8,fall=ease((t-j%3*.085)/.55);
        shard(c,x,7-(1-fall)*(25+j%4*5),2.2,2.8,fall*(j%2?1:-1),'#756a68',f.color);
        if(fall>.8)lens(c,x,8,1+(fall-.8)*18,1.6,0,'#b5a396');
      }break;
    case 'touchdown':
      for(const side of [-1,1])for(let j=0;j<5;j++){
        const plume=ease((t-.2-j*.02)/.55);
        const x=side*(8+plume*(12+j*3.8)),y=8-Math.sin(Math.PI*plume)*(4+j%3*4)+j%2*2;
        lens(c,x,y,4.7+j%2,2.7,-side*.22,shade);
        lens(c,x,y-1.6,4.8+j%2,2.1,-side*.22,f.color);
      }break;
  }
  c.restore();
}
