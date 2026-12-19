import type { ApparitionArt, ApparitionForm } from '../../data/apparitionArt';
import type { EffectVoiceFlash } from './effectVoice';
import { bodySprite, spriteHalf, bodyTracksFacing, lookOf } from './body';

type Brush=CanvasRenderingContext2D;
type Point=readonly [number,number];
const tau=Math.PI*2;
const palettes:Record<ApparitionForm,readonly [string,string,string,string]>={
  hoarfrost:['#354d68','#6ea5b8','#c3edf1','#f6ffff'],
  conductor:['#42364a','#ad7153','#d5a9e7','#fff0c4'],
  fault:['#443b38','#93705a','#caa57a','#f6d9a4'],
  furnace:['#392d31','#60403b','#ed7539','#ffe392'],
  bell:['#353c39','#64796b','#c6a56c','#f2d196'],
};
function smooth(x:number,a:number,b:number):number {
  const u=Math.max(0,Math.min(1,(x-a)/(b-a)));return u*u*(3-2*u);
}
function path(c:Brush,pts:readonly Point[]):void {
  c.beginPath();c.moveTo(...pts[0]);for(let i=1;i<pts.length;i++)c.lineTo(...pts[i]);
}
function line(c:Brush,pts:readonly Point[],color:string,w:number):void {
  path(c,pts);c.strokeStyle=color;c.lineWidth=w;c.stroke();
}
function face(c:Brush,pts:readonly Point[],color:string,edge:string):void {
  path(c,pts);c.closePath();c.fillStyle=color;c.fill();c.strokeStyle=edge;c.lineWidth=.8;c.stroke();
}
function oval(c:Brush,x:number,y:number,rx:number,ry:number,color:string):void {
  c.beginPath();c.ellipse(x,y,rx,ry,0,0,tau);c.fillStyle=color;c.fill();
}
/** Geometry grows out of a fixed contact point. All small motion is a function of this cue's clock. */
function signature(c:Brush,form:ApparitionForm,t:number,open:number,seed:number):void {
  if(open<.012)return;
  const [shade,body,accent,light]=palettes[form];
  c.save();c.scale(.78+.22*open,open);
  if(form==='hoarfrost'){
    for(const [x,a,h] of [[-6,-.65,13],[5,.53,16],[-2,-.19,21],[1,.13,26]]){
      c.save();c.translate(x,0);c.rotate(a);
      face(c,[[-2.5,0],[-3,-h*.72],[0,-h],[3.5,-h*.72],[2,0]],body,shade);
      face(c,[[0,-h],[3.5,-h*.72],[1,0],[-.7,-h*.4]],accent,body);
      line(c,[[-2,-h*.7],[0,-h+1],[1,-h*.5]],light,.95);c.restore();
    }
    for(let i=0;i<4;i++){const q=(t*.76+i*.27)%1;c.save();c.globalAlpha*=Math.sin(q*Math.PI);oval(c,(i-1.5)*6+Math.sin(q*4+seed),-31+q*20,1.1,.8,light);c.restore();}
  }else if(form==='conductor'){
    for(const side of [-1,1]){
      c.save();c.scale(side,1);
      face(c,[[2,0],[5,-4],[6,-12],[4,-16],[10,-23],[8,-16],[10,-13],[8,-5],[6,0]],body,shade);
      line(c,[[5,-2],[8,-13],[6,-16],[9,-21]],light,1.05);
      for(let j=0;j<3;j++)line(c,[[4,-6-j*2],[9,-5-j*2]],accent,1.4);
      c.restore();
    }
    const a=.52+.46*Math.sin(t*29+seed);
    c.save();c.globalAlpha*=a;
    const bend=Math.sin(t*18+seed)*2.2;
    const arc:Point[]=[[-9,-22],[-5,-18+bend],[-2,-21],[2,-17-bend],[5,-22],[9,-22]];
    line(c,arc,accent,2.9);line(c,arc,'#fff4fc',.9);c.restore();
  }else if(form==='fault'){
    for(let j=0;j<3;j++){
      const x=(j-1)*6.5,h=[15,23,11][j],slope=(j===1?-1:1);
      c.save();c.translate(x,0);c.rotate(slope*.16*open);
      face(c,[[-5,0],[-5,-h+5],[-2,-h],[5,-h-2],[6,-4],[4,0]],body,shade);
      face(c,[[-5,-h+5],[-2,-h],[5,-h-2],[4,-h+2]],accent,shade);
      for(let k=0;k<2;k++)line(c,[[-4,-h+8+k*4],[0,-h+6+k*4],[4,-h+6+k*4]],k?shade:accent,1);
      c.restore();
    }
  }else if(form==='furnace'){
    for(let j=0;j<3;j++){
      const x=(j-1)*6,h=[9,17,12][j],q=(t*1.5+j*.31)%1;
      c.save();c.globalAlpha*=.42*Math.sin(q*Math.PI);oval(c,x+Math.sin(q*3+j)*2,-h-q*14,2+4*q,2.5+3*q,'#b39d96');c.restore();
      face(c,[[x-6,0],[x-4,-h+1],[x-1,-h-1],[x+4,-h],[x+5,-3],[x+7,0]],body,shade);
      oval(c,x,-h+1,3.5,1.2,light);
      line(c,[[x,-h+2],[x+1,-h*.58],[x-1,-h*.5],[x+2,0]],accent,1.6);
      c.save();c.globalAlpha*=Math.sin(q*Math.PI);oval(c,x+2*q,-h-2-q*12,.75,1.35,light);c.restore();
    }
  }else{
    const swing=Math.sin(t*13+seed)*(.11+.10*open);
    line(c,[[-9,0],[-8,-22],[8,-23],[10,0]],shade,3);
    line(c,[[-8,-22],[0,-24],[8,-23]],accent,1.5);
    c.save();c.translate(0,-21);c.rotate(swing);
    line(c,[[0,1],[-2*Math.sin(t*14),13]],shade,1.6);oval(c,-2*Math.sin(t*14),13.5,2,2.4,accent);
    c.beginPath();c.moveTo(-7.8,11);c.bezierCurveTo(-3.7,8,-5.5,1,-1,0);c.quadraticCurveTo(0,-2,2,0);
    c.bezierCurveTo(6,2,4.5,7,8,10);c.lineTo(8,12);c.quadraticCurveTo(0,15,-8,12);c.closePath();c.fillStyle=body;c.fill();c.strokeStyle=shade;c.lineWidth=.95;c.stroke();
    line(c,[[-7,10.5],[-1,12],[7,10]],accent,1.4);line(c,[[-3,6],[-2,2],[0,1]],light,1.1);c.restore();
  }
  c.restore();
}
function tablet(c:Brush,f:EffectVoiceFlash,t:number,art:ApparitionArt):void {
  const [shade,body,accent,light]=palettes[art.form],shut=art.beat==='recede'||art.beat==='scar';
  const aperture=shut?1-smooth(t,.24,.82):smooth(t,.06,.48);
  if(art.beat==='portend'){
    // A flash trapped in a hairline seam precedes the fully opened image of a breach.
    c.save();c.globalAlpha*=Math.sin(t*Math.PI);line(c,[[-9,4],[-4,1],[0,3],[4,0],[9,1]],accent,1.4);c.restore();
  }
  c.translate(0,-3-2*Math.sin(t*Math.PI));
  // Two cut faces of a seeing stone separate to expose the image inside.
  for(const side of [-1,1]){
    c.save();c.scale(side,1);c.translate(aperture*5,0);
    face(c,[[0,-15],[7,-11],[10,-2],[6,5],[0,8],[2,-1]],'#504a4e',shade);
    line(c,[[1,-14],[6,-10],[8,-3]],accent,1.2);c.restore();
  }
  c.save();c.translate(0,2);
  const k=art.beat==='portend'?.47: .72;c.scale(k,k);
  if(art.beat==='scar')c.rotate(-.28*smooth(t,0,.5));
  signature(c,art.form,t,aperture,0);c.restore();
  if(art.beat==='scar'){
    const u=smooth(t,.17,.7);c.save();c.globalAlpha*=Math.sin(u*Math.PI);
    c.translate(-9-4*u,-3+11*u);c.rotate(u*1.7);
    face(c,[[-2,-2],[1,-3],[2,1],[-2,3]],accent,shade);c.restore();
  }
  if(f.chartBearing!==undefined){
    c.save();c.rotate(f.chartBearing);c.translate(15,0);
    face(c,[[-2,-1.6],[3,0],[-2,1.6]],light,body);c.restore();
  }
}
function retiringBody(c:Brush,f:EffectVoiceFlash,t:number,limp:boolean):void {
  if(!f.apparitionBody)return;
  const pose=f.apparitionBody,k=smooth(t,.025,.73);
  c.save();c.globalAlpha*=1-smooth(t,.13,.73);
  c.translate(limp?-f.radius*k*.28:0,f.radius*k*.8);
  c.rotate(limp?-.27*k:0);c.scale(1-.14*k,1-.67*k);
  const blit=(part:typeof pose):void=>{
    const half=spriteHalf(part.radius);
    c.save();c.translate(part.dx,part.dy);
    if(bodyTracksFacing(part.shape,lookOf(part.look)))c.rotate(part.facing);
    c.drawImage(bodySprite(part),-half,-half);c.restore();
  };
  blit(pose);for(const part of pose.parts??[])blit(part);
  c.restore();
}
export function paintApparition(c:Brush,f:EffectVoiceFlash,t:number,art:ApparitionArt):void {
  const {form,beat}=art,[shade,body,accent,light]=palettes[form];
  const retreat=beat==='sink'||beat==='limp',shattered=beat==='fall';
  c.save();c.translate(f.pos.x,f.pos.y);c.lineJoin='round';c.lineCap='round';
  // The afterimage inherits the living actor's pose on the retirement frame.
  if(retreat)retiringBody(c,f,t,beat==='limp');
  c.globalAlpha*=smooth(t,0,.095)*(1-smooth(t,.76,1));
  if(art.witnessGap!==undefined){tablet(c,f,t,art);c.restore();return;}
  if(beat==='bearing'){
    const a=f.facing??0,dx=Math.cos(a),dy=Math.sin(a);
    // The image stays upright while glints run along the actual route to the breach.
    for(let j=0;j<3;j++){
      const u=smooth(t,j*.12,j*.12+.38);c.save();c.globalAlpha*=Math.sin(u*Math.PI);
      const d=u*17+j*3;oval(c,dx*d,dy*d,2-j*.36,1.45-j*.2,light);c.restore();
    }
    const d=5+smooth(t,.05,.62)*10;c.translate(dx*d,dy*d);
    c.scale(.66,.66);signature(c,form,t,smooth(t,.05,.36),0);c.restore();return;
  }
  const unit=beat==='omen'?.91:Math.max(.88,Math.min(2.4,f.radius/25));
  c.scale(unit,unit);
  const width=beat==='omen'?31:Math.max(18,f.radius/unit*.88), growing=smooth(t,.015,.5);
  const strike=shattered?smooth(t,.23,.79):0;
  for(const side of [-1,1]){
    c.save();c.scale(side,1);
    const skid=beat==='limp'&&side===-1?8*smooth(t,.18,.67):0;
    const ext=width+skid+strike*11;
    const reach=(beat==='omen'||beat==='rise')?growing:1-smooth(t,.64,.96);
    // Fault traces connect material to ground; they stop at the living silhouette.
    const end=width+(beat==='omen'?13:10);
    c.save();c.scale(reach,.85);
    line(c,[[width*.43,9],[width*.65,7],[width*.73,9],[end*.83,5],[end,6]],shade,2.8);
    line(c,[[width*.43,8],[width*.65,6],[width*.73,8],[end*.83,4],[end,5]],accent,1);
    c.restore();
    // Dolmourn carries ONE bell. Its strokes propagate through the ground on both sides.
    if(form==='bell'){
      for(let j=0;j<3;j++){
        const u=smooth(t,.035+j*.14,.47+j*.14);
        c.save();c.globalAlpha*=Math.sin(u*Math.PI)*.83;
        const d=width*.28+u*(width+10);
        c.beginPath();c.moveTo(d-3,1);c.quadraticCurveTo(d+3,5,d-1,11);
        c.strokeStyle=accent;c.lineWidth=1.8;c.stroke();c.restore();
      }
      if(side===1){
        const open=retreat?1-smooth(t,.34,.85):growing;
        c.save();c.translate(beat==='omen'?0:width*.25,beat==='omen'?21:width*.81);
        c.rotate((beat==='limp'?-.4:shattered?.8:0)*smooth(t,.19,.72));
        c.scale(1.18,1.18);signature(c,form,t,open,0);c.restore();
      }
    }
    // Orogeny propagates as a staggered fault, while magma follows branching, incandescent seams.
    if(form==='fault'||form==='furnace'){
      const k=smooth(t,.01,.47)*(1-smooth(t,.67,.97));
      c.save();c.globalAlpha*=k;
      for(let j=0;j<2;j++){
        const dx=(j-1)*6,dy=side===1?3:-3;
        const p:Point[]=[[width*.46,8],[width*.66+dx,7+dy],[width*.78,3+dy],[width+dx,5],[width+10+j*3,1-j*2]];
        line(c,p,shade,form==='fault'?4.5:3.5);line(c,p,form==='fault'?accent:'#fa963d',form==='fault'?1.2:1.8);
      }
      c.restore();
    }
    const count=form==='bell'?0:form==='fault'?(side===1?3:1):form==='furnace'?(side===1?1:2):beat==='omen'?2:3;
    for(let j=0;j<count;j++){
      const delay=j*.074+(side===-1?.035:0);
      let open=smooth(t,delay,delay+.31);
      if(retreat)open=(.72+.28*open)*(1-smooth(t,.37+delay,.85+delay));
      if(shattered)open*=1-.66*strike;
      c.save();const x=ext+(j-1)*6.4,y=6+(j%2)*6-strike*Math.sin((j+1)*.82)*10;
      c.translate(x+(form==='fault'?(j-1)*4:0),y+(form==='furnace'&&side===1?-6:0));c.rotate((j-1)*.19+strike*(j%2?1.65:-.97)+(skid?-.50:0));
      const scale=form==='furnace'&&count===1?1.02:form==='fault'&&count===1?.76:j===1?1:.56;c.scale(scale,scale);
      signature(c,form,t,open,j*.7);c.restore();
    }
    if(shattered||beat==='limp'){
      for(let j=0;j<6;j++){
        const u=smooth(t,.20+j*.028,.78+j*.025);
        c.save();c.globalAlpha*=Math.sin(Math.PI*u);c.translate(width*.54+j*2+u*(13+j*2.5),5-4*j-18*Math.sin(u*Math.PI)+13*u);
        c.rotate(u*2+j);face(c,[[-2,-1],[0,-3],[2,.6],[-1,2]],j%2?accent:body,shade);c.restore();
      }
    }

    c.restore();
  }
  c.restore();
}
