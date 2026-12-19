import type { VeilgateArt } from '../../data/veilgate';
import type { EffectVoiceFlash } from './effectVoice';
import { ease, oval, panel, thread } from './odysseyBrush';

type Brush = CanvasRenderingContext2D;
const ink='#25192e', ivory='#fff8df';
function glow(c:Brush,x:number,y:number,r:number,color:string) {
  const light=c.createRadialGradient(x,y,0,x,y,r);
  light.addColorStop(0,color);light.addColorStop(1,color.slice(0,7)+'00');
  c.fillStyle=light;c.fillRect(x-r,y-r,r*2,r*2);
}

// One tongue of the furnace. Sweep its tip sideways as the bud unfolds.
function petal(c:Brush,h:number,bend:number){
  c.beginPath();c.moveTo(-6,0);
  c.bezierCurveTo(-12,-h*.55,bend-3,-h*.54,bend,-h);
  c.bezierCurveTo(bend+4,-h*.64,12,-h*.3,5,0);
  c.quadraticCurveTo(0,4,-6,0);
  c.fillStyle='#bd2842';c.fill();c.strokeStyle='#632431';c.lineWidth=1.4;c.stroke();
  c.beginPath();c.moveTo(-4,0);c.quadraticCurveTo(-5,-h*.29,bend,-h*.77);
  c.quadraticCurveTo(bend+4,-h*.24,3,0);c.fillStyle='#ff8430';c.fill();
  thread(c,-2,-1,0,-h*.31,bend*.66,-h*.55,'#ffdf7f',2);
  thread(c,-4,0,-1,-h*.15,3,0,ivory,1.4);
}

function feeler(c:Brush,length:number,curl:number) {
  // A thick root tapers to a curled lip with small hard denticles.
  const dx=6+12*curl;
  c.beginPath();c.moveTo(-4,1);
  c.bezierCurveTo(-9,-length*.78,dx,-length*1.32,dx+1,-length*.65);
  c.quadraticCurveTo(dx-4,-length,4,0);
  c.closePath();c.fillStyle='#702354';c.fill();
  c.strokeStyle='#281428';c.lineWidth=1.4;c.stroke();
  thread(c,-2,0,-3,-length*.7,dx*.74,-length*.88,'#ee6ec8',1.7);
  for(let j=0;j<3;j++){
    const x=2+j*j*.5,y=-length*(.12+.18*j);
    panel(c,[x,y,x+5-j,y-3,x+1,y-4],'#ffd5b2','#582137',.75);
  }
}

export function paintCourtMantle(c:Brush,form:'rose'|'hunger',t:number) {
  // The roots stay inside the vessel. The tips crest beyond the shoulder
  // on successive beats before the outer lobes fold back down.
  const bloom=ease(t/.46),fold=ease((t-.63)/.37),pulse=bloom*(1-fold);
  if(form==='hunger'){
    glow(c,0,0,22,'#6b0f4ad2');
    oval(c,0,0,3+7*pulse,3+10*pulse,'#371326');
    oval(c,-1,0,2+4*pulse,3+7*pulse,'#170d21');
  }else{
    glow(c,0,5,28,'#ff86357a');
    for(let i=0;i<9;i++){
      const u=(t+i/9)%1;
      oval(c,(i-4)*4+3*Math.sin(i+t*9),19-u*52,1.3*(1-u),2.2*(1-u),'#ffe39c',.28);
    }
  }
  for(const side of [-1,1]){
    c.save();c.scale(side,1);
    for(let i=0;i<3;i++){
      const u=ease((t-i*.075)/.29)*(1-fold);
      if(u<.01)continue;
      c.save();c.globalAlpha*=u;c.rotate(.54+i*.92-.24*bloom);
      if(form==='hunger'){
        // Pull the throat out into the roots of the teeth. The dark
        // socket stays visible through the middle of the opening.
        const rim=8+9*u;
        thread(c,0,-5,-4*u,-11,0,-rim,'#3b142e',7);
        thread(c,0,-6,-3*u,-11,0,-rim,'#922766',4);
        thread(c,1,-8,-2*u,-12,1,-rim,'#fb8ac6',1);
        c.translate(0,-rim);
      }else{
        const rim=10+7*u;
        thread(c,-3,-7,2,-10,1,-rim,'#cb3031',4);
        thread(c,-3,-7,2,-10,1,-rim,'#ffad41',1.6);
        c.translate(0,-rim);
      }
      c.scale(.54+u*.46,.25+.75*u);
      if(form==='rose'){
        glow(c,0,-6,17,'#ff5b39ba');
        petal(c,23+3*Math.cos(t*14+i*4),4+5*bloom+2*Math.sin(t*17+i));
        oval(c,5+6*u,-22-13*t,1.2*u,2*u,'#ffcd63',.48);
      }else{
        glow(c,4,-6,14,'#cd32847f');
        feeler(c,24+4*Math.cos(t*8+i),.54+.4*Math.sin(8*t+i*.8));
      }
      c.restore();
    }
    c.restore();
  }
}

// Project a faceted shard from its opaque root. The two halves catch
// different light even with all ambient lighting disabled.
function shard(c:Brush,w:number,h:number) {
  panel(c,[-w,0,-w*.86,-h*.57,0,-h,w,-h*.48,w*.72,0],'#4880b7','#232e56',1.1);
  panel(c,[-w*.86,-h*.57,0,-h,1,-h*.14,-w,0],'#92e7ff','#bbf6ff',.8);
  thread(c,-w*.86,-h*.57,0,-h*.44,w,-h*.48,'#e1feff',1);
}
function rime(c:Brush,t:number){
  for(const side of [-1,1]){
    c.save();c.scale(side,1);
    for(let j=0;j<5;j++){
      const u=ease((t-.068*j)/.22)*(1-ease((t-.60-.04*j)/.24));
      if(u<=0)continue;
      c.save();c.globalAlpha*=u;
      c.rotate(2.72-j*.52);
      const root=12+5*u;
      thread(c,-5,-root+5,0,-root,6,-root,'#8cdeffb0',3.4);
      thread(c,0,-root,2,-root+3,1,-root+6,'#d8fbff',1);
      c.translate(0,-root);
      c.rotate(-.35);
      glow(c,0,-6,14,'#52b7ee8b');
      shard(c,5*u,1+(j%2?14:21)*u);
      c.restore();
      const drift=ease((t-.26-j*.07)/.49);
      oval(c,23+8*Math.sin(j*4)+9*drift,21-j*11-16*drift,u,1.9*u,'#cefdff',.4);
    }
    c.restore();
  }
}

// The arc is drawn progressively along a stable broken line. The two
// conductors meet at the crown and pull apart without a strobing reroll.
function current(c:Brush,points:number[],u:number){
  if(u<=0)return;
  const steps=points.length/2-1;
  c.beginPath();c.moveTo(points[0],points[1]);
  for(let j=0;j<steps;j++){
    const i=j*2,k=Math.min(1,u*steps-j);
    if(k<=0)break;
    c.lineTo(points[i]+(points[i+2]-points[i])*k,points[i+1]+(points[i+3]-points[i+1])*k);
  }
  for(const [hue,width] of [['#241449a8',6],['#9c8afa',4],['#edffff',1.65]] as const){
    c.lineWidth=width;c.strokeStyle=hue;c.stroke();
  }
}
function circuit(c:Brush,t:number) {
  const draw=ease(t/.22),connect=ease((t-.14)/.38)*(1-ease((t-.69)/.29));
  for(const side of [-1,1]){
    c.save();c.scale(side,1);
    const x=17+13*draw,y=14-11*draw,bend=Math.sin(t*14)*3;
    glow(c,x,y,17,'#bdaaffdb');
    current(c,[x,y,x+3,-14,23+bend,-12,26,-27,9,-25+bend,11,-32,0,-34],connect);
    current(c,[x,y,25,14,31,13,20,25,11,25,5,31],ease((t-.22)/.2)*(1-ease((t-.54)/.33)));
    c.translate(x,y);c.rotate(draw*1.57);c.scale(draw,draw);
    panel(c,[-8,0,0,-6,8,0,0,6],'#564575',ink,1.7);
    panel(c,[-5,0,0,-3,5,0,0,3],'#fafaff','#a592f3',1);
    c.restore();
  }
  const hit=ease((t-.46)/.07)*(1-ease((t-.59)/.17));
  glow(c,0,-34,17*hit+.01,'#c6b6ffce');
  oval(c,0,-34,3*hit,8*hit,ivory);
}

function bearing(c:Brush,form:VeilgateArt['form'],t:number){
  const reach=ease(t/.23)*(1-ease((t-.77)/.23));
  c.translate(0,12-18*reach);
  c.scale(.65+.35*reach,.65+.35*reach);
  if(form==='rime'){
    for(const s of [-1,1]){
      c.save();c.translate(s*3,8);c.rotate(s*.52);shard(c,3,11);c.restore();
    }
    shard(c,4.8,18);
  }else if(form==='arc'){
    const k=Math.sin(t*15)*1.5;
    current(c,[-7,11,-2,3,-5,-1,2+k,-8,0,-18],1);
    current(c,[7,10,4,0,8,-3,2+k,-8],1);
  }else{
    for(const side of [-1,1]){
      c.save();c.scale(side,1);c.translate(5,10);c.rotate(.38);
      if(form==='rose'){
        c.scale(.72,.78);petal(c,18,-4);
      }else{
        c.scale(-.85,1);feeler(c,22,.25+.23*Math.cos(10*t));
      }
      c.restore();
    }
    if(form==='rose')petal(c,18,1.7*Math.sin(t*11));
    else panel(c,[-3,0,0,-18,3,0,0,-4],'#ffdfc3','#641b52',1.5);
  }
}

export function paintVeilgate(c:Brush,f:EffectVoiceFlash,t:number,art:VeilgateArt) {
  if(t<=0||t>=1)return;
  c.save();c.translate(f.pos.x,f.pos.y);c.lineCap=c.lineJoin='round';
  c.globalAlpha*=ease(t/.12)*(1-ease((t-.75)/.25));
  if(art.guide){
    c.rotate((f.chartBearing??0)+Math.PI/2);bearing(c,art.form,t);
  }else{
    const scale=f.radius/26;
    c.scale(scale,scale);
    if(art.form==='rime')rime(c,t);
    else circuit(c,t);
  }
  c.restore();
}
