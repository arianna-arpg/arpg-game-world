import type { HoldfastStage, TollStand } from '../../data/holdfastArt';
import { tollPalette } from '../../data/holdfastArt';
import type { Doodad } from '../../engine/levelgen';
import type { World } from '../../engine/world';
import type { EffectVoiceFlash } from './effectVoice';

type Brush = CanvasRenderingContext2D;
const tau = Math.PI * 2;
const smooth = (v:number) => { const t=Math.max(0,Math.min(1,v)); return t*t*(3-2*t); };
function path(c:Brush, p:number[]):void {
  c.beginPath(); c.moveTo(p[0],p[1]);
  for(let i=2;i<p.length;i+=2)c.lineTo(p[i],p[i+1]);
}
function stroke(c:Brush,p:number[],color:string,width=1.5):void {
  path(c,p); c.lineWidth=width;c.strokeStyle=color;c.stroke();
}
function plate(c:Brush,p:number[],color:string):void {
  path(c,p);c.closePath();c.fillStyle=color;c.fill();c.lineWidth=1;c.strokeStyle='#322a29';c.stroke();
}
function oval(c:Brush,x:number,y:number,rx:number,ry:number,color:string):void {
  c.beginPath();c.ellipse(x,y,rx,ry,0,0,tau);c.fillStyle=color;c.fill();
}
function chain(c:Brush,x:number,y:number,ex:number,ey:number):void {
  stroke(c,[x,y,ex,ey],'#4b4840',2.2);
  const length=Math.hypot(ex-x,ey-y);
  for(let i=1;i<length;i+=4){const q=i/length;oval(c,x+(ex-x)*q,y+(ey-y)*q,.85,1.15,'#bbb49b');}
}
function stone(c:Brush,x:number,y:number,col:string,crown:boolean,size=1):void {
  c.save();c.translate(x,y);c.scale(size,size);
  const rim=crown?[-5,0,-3,-3,-2,-5,0,-2,3,-5,4,-1,5,0,1,4,-2,3]:[-5,0,-1,-5,4,-2,5,1,0,4];
  plate(c,rim,col);stroke(c,[-3,0,0,-2,2,-1],'#fff2ba',1);c.restore();
}
function standBody(c:Brush,stand:TollStand,stage:HoldfastStage|'ready',age:number):void {
  const open=stage==='paid'?smooth((age-.26)/.4):0;
  const shut=stage==='sealed'?smooth((age-.12)/.44):0;
  const broken=stage==='burst'?smooth(age/.45):0;
  const recoil=stage==='short'?Math.sin(tau*age)*Math.sin(Math.PI*age):0;
  const rise=stage==='found'?smooth(age/.7):1;
  const active=stage==='found'?Math.sin(Math.PI*age):0;
  const metal='#aca990',timber='#876847',edge='#dac693',accent=tollPalette[stand];
  oval(c,0,3,18,4,'rgba(34,25,21,.36)');
  if(stand==='weighbeam'){
    plate(c,[-10,2,-4,-2,10,-2,12,2,3,5],timber);
    stroke(c,[0,0,0,-23],timber,4);stroke(c,[-1,-3,-1,-21],edge,1);
    c.save();c.translate(0,-20);c.rotate((1-rise)*-.63+open*.32+recoil*.42+broken*.92+shut*.13);
    stroke(c,[-15,-1,14,0],metal,2.8);oval(c,0,-.8,2.4,2.4,'#e2c17c');
    for(const x of [-12,12]){
      stroke(c,[x,0,x-5,10,x+5,10,x,0],'#b5a37a',.95);
      plate(c,[x-6,9,x+6,9,x+3,12,x-3,12],'#b5844c');
      if(x>0)oval(c,x,8.8,2.4,1.8,edge);
    }c.restore();
  }else if(stand==='thurible'){
    plate(c,[-9,3,-5,-2,4,-4,11,1,5,4],'#655951');
    for(const x of [-12,12]){plate(c,[x-2,1,x-1,-17,x+Math.sign(x)*4,-25,x+4,-18,x+2,1],'#675650');}
    const y=-10-(1-rise)*8+open*5+recoil*3+broken*5;
    chain(c,-11,-18,-6,y);chain(c,12,-19,6,y);
    plate(c,[-8,y,-5,y+8,0,y+10,6,y+6,9,y],'#8c6c48');
    oval(c,0,y,8.3,2.6,'#302a25');
    const fire=(1-shut)*(1-broken)*(.55+active*.35+open*.5);
    for(const x of [-3,1,4]){const h=(7+3*Math.sin(x+age*13))*fire;
      plate(c,[x-2,y,x-2,y-h*.4,x+1,y-h,x+2,y-h*.32,x+2,y],x===1?'#e2e59a':'#92b35c');}
  }else if(stand==='assay'){
    // An assayer's hand press. Its keyed jaws close around a brilliant shard.
    plate(c,[-13,2,-10,-4,6,-6,13,0,5,4],'#806d51');
    plate(c,[-9,-2,-9,-18,-5,-22,7,-21,7,-18,-4,-17,-4,-2],'#8b7652');
    stroke(c,[-7,-17,-7,-3],edge,1);
    const y=-15+(1-rise)*5+open*7+recoil*3+broken*7;
    stroke(c,[4,-20,4,y],'#a09c8b',2.8);plate(c,[0,y,8,y,6,y+3,2,y+3],'#d9bf73');
    plate(c,[-3,-4,4,-8,10,-5,5,-2],'#ddd0a0');
    c.save();c.translate(4,-21);c.rotate((1-rise)*1.2+open*.84+recoil*.52+broken*1.8);
    stroke(c,[-4,-1,10,-8],timber,2.1);oval(c,10,-8,2.3,1.8,edge);c.restore();
    stone(c,4,-6,accent,false,.63);
  }else{
    // The Sovereign toll keeps its seal in a hinged reliquary. The gem toll uses calipers.
    const crown=stand==='crown';
    plate(c,[-10,2,-11,-8,-3,-11,10,-8,10,1,2,5],crown?'#995e42':'#706479');
    plate(c,[-11,-8,0,-12,11,-8,1,-4],crown?'#db9c5a':'#b4a2bb');
    const lift=rise*(1-open)*(1-broken)*(1-shut);
    if(crown){
      c.save();c.translate(-1,-9);c.scale(1,.3+.7*lift);c.rotate(recoil*.28);
      plate(c,[-9,0,-11,-10,-6,-7,-3,-15,1,-9,6,-16,7,-7,11,-10,8,1],'#d29b59');
      stroke(c,[-8,-.5,7,-.5],'#f6ce80',2);stone(c,0,-4,accent,true,.55);c.restore();
    }else{
      stroke(c,[-8,-8,-10,-14,-6,-18-lift*3],'#bcb6af',2.5);
      stroke(c,[8,-8,10,-14,6,-18-lift*3],'#bcb6af',2.5);
    }
    stroke(c,[1,-4,1,2],edge,1.5);
  }
  if(shut>.01){
    c.save();c.globalAlpha*=shut;chain(c,-10,-14,9,0);chain(c,10,-14,-8,0);
    plate(c,[-3,-8,3,-8,3,-3,-3,-3],'#787675');c.restore();
  }
}
export function drawTollStand(c:Brush,d:Doodad,w:World):void {
  const [,stand,rest]=d.kind.split('_') as [string,TollStand,HoldfastStage|'ready'|'hinge'];
  if(rest==='hinge'){
    c.save();c.translate(d.pos.x,d.pos.y);c.lineJoin='round';c.lineCap='round';
    const iron=stand==='thurible',col=tollPalette[stand];
    oval(c,0,2,6,2.3,'rgba(31,26,23,.48)');
    plate(c,[-4,1,-4,-10,-1,-15,3,-12,4,1],iron?'#615b57':'#846747');
    plate(c,[0,-12,3,-12,4,1,0,2],iron?'#484340':'#67533f');
    stroke(c,[-3,-7,3,-7],iron?'#9c9a83':'#b6aa8e',2);
    if(stand==='thurible')plate(c,[-2,-11,-3,-15,0,-20,2,-16,1,-12],col);
    else if(stand==='crown')plate(c,[-3,-12,-4,-16,-1,-14,1,-17,3,-13,2,-11],col);
    else if(stand==='assay')stone(c,0,-12,col,false,.59);
    else oval(c,0,-11,1.7,1.5,col);
    c.restore();return;
  }
  let f;
  for(let i=w.flashes.length-1;i>=0;i--){const flash=w.flashes[i];
    if(flash.holdfastCue && flash.pos.x===d.pos.x && flash.pos.y===d.pos.y){f=flash;break;}
  }
  const stage=f?f.fx!.slice('world:holdfast_'.length) as HoldfastStage:rest;
  c.save();c.translate(d.pos.x,d.pos.y);c.lineJoin='round';c.lineCap='round';
  standBody(c,stand,stage,f?1-f.life/f.maxLife:1);c.restore();
}
export function paintHoldfast(c:Brush,f:EffectVoiceFlash,t:number,stage:HoldfastStage):void {
  const cue=f.holdfastCue;
  if(!cue)return;
  const {stand,barX,barY,halfWidth,tangent}=cue;
  const col=cue.gem??tollPalette[stand],stoneGate=stand==='thurible';
  c.save();c.translate(f.pos.x,f.pos.y);c.lineCap='round';c.lineJoin='round';
  if(stage==='paid' || stage==='short'){
    const refusal=stage==='short', envelopes=smooth(t/.08)*(1-smooth((t-.77)/.23));
    // The token travels from the paying seat. An unsuccessful offer recoils and fades
    // before the pan; a completed payment drops inside it as the latch withdraws.
    const progress=smooth(t/.62);
    c.save();c.globalAlpha*=envelopes;
    const x=cue.fromX*(1-progress), y=cue.fromY*(1-progress)-13-13*Math.sin(Math.PI*progress);
    if(refusal){
      // Empty hands do not send counterfeit currency. The missing piece is traced
      // inside the stand's actual silhouette, then withdraws with the mechanism.
      c.translate(0,-15);c.globalAlpha*=Math.sin(Math.PI*t);c.setLineDash([2.3,1.7]);
      const outline=stand==='crown'?[-6,2,-7,-4,-3,-2,0,-7,3,-2,6,-5,5,2,-6,2]:
        stand==='thurible'?[-4,2,-5,-1,-1,-7,3,-3,4,0,2,3,-2,4,-4,2]:
        stand==='weighbeam'?[-7,0,-5,-3,4,-3,7,0,4,2,-5,2,-7,0]:[-6,0,0,-6,6,-1,0,4,-6,0];
      stroke(c,outline,col,1.35);
    }else if(stand==='weighbeam'){for(let i=0;i<3;i++)oval(c,x+i*1.1,y-i*1.4,4.3,1.8,i===2?'#ebcf86':'#9e8055');}
    else if(stand==='thurible'){for(let i=0;i<3;i++){const u=i*.14;oval(c,x-u*10,y+u*12,3-i*.55,4.5-i*.85,i?'#bacc7b':'#e0e5b4');}}
    else stone(c,x,y,col,stand==='crown',1);

    c.restore();
  }
  const vx=Math.cos(tangent),vy=Math.sin(tangent);
  const point=(s:number,h:number)=>[barX+vx*s,barY+vy*s-h];
  if(stage==='sealed'){
    // Two forged dogs seat into the standing timbers and a shackle drops between them.
    const q=smooth((t-.12)/.44);
    c.globalAlpha*=smooth(t/.12)*(1-smooth((t-.78)/.22));
    for(const side of [-1,1]){
      const start=point(side*halfWidth*.72,14),end=point(side*(halfWidth*.52*(1-q)+3),8+12*(1-q));
      chain(c,start[0],start[1],end[0],end[1]);
    }
    const [x,y]=point(0,7+18*(1-q));stroke(c,[x-3,y,x-3,y-5,x,y-7,x+3,y-5,x+3,y],'#dad5bd',2);
    plate(c,[x-5,y-1,x+5,y-1,x+4,y+5,x-4,y+5],'#96876a');
  }else if(stage==='burst'||stage==='paid'){
    c.globalAlpha*=1-smooth((t-.60)/.36);
    for(const side of [-1,1]){
      if(stage==='paid'){
        const q=smooth((t-.12)/.55),end=point(side*halfWidth,7);
        const out=Math.sign(-vy*barX+vx*barY)||1;
        const swing=Math.sin(q*1.46)*halfWidth*.85*out;
        const tip=point(side*halfWidth*(1-Math.cos(q*1.46)),7);
        tip[0]-=vy*swing;tip[1]+=vx*swing;
        if(stoneGate) chain(c,end[0],end[1],tip[0],tip[1]);
        else {
          stroke(c,[...end,...tip],stand==='crown'?'#9d7049':'#836443',4.6);
          stroke(c,[end[0],end[1]-1.3,tip[0],tip[1]-1.3],stand==='assay'?'#d6b668':'#c49f6d',1.2);
          oval(c,tip[0],tip[1],2,1.9,col);
        }
      }else{
        for(let i=0;i<6;i++){
          const q=smooth(t/.9),s=side*(i+.35)*halfWidth/6;
          const [x,y]=point(s+side*q*(8+i*2),5+Math.sin(Math.PI*q)*(13+i%3*6)-q*q*6);
          c.save();c.translate(x,y);c.rotate(tangent+side*q*(1+i%3));
          if(stoneGate){c.strokeStyle='#aa9b82';c.lineWidth=1.6;c.beginPath();c.ellipse(0,0,3.6,1.55,0,.42,tau-.33);c.stroke();}
          else if(stand==='assay'&&i%2===0)stone(c,0,0,col,false,.56);
          else if(stand==='crown'&&i%2===0)plate(c,[-3,1,-2,-3,0,-1,3,-4,2,2],'#d5a569');
          else plate(c,[-5,-1.7,-1,-2.4,6,-1,2,1.7,-4,2.3],'#b08659');
          c.restore();
        }
      }
    }
  }
  c.restore();
}
