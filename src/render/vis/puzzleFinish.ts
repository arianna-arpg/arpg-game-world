import { COURT_FINISH_SECONDS, type CourtFinish } from '../../data/puzzleFinish';
import type { EffectVoiceFlash } from './effectVoice';
import { ease, oval, panel, thread } from './odysseyBrush';

type Brush=CanvasRenderingContext2D;
const ramp=(t:number,a:number,b:number)=>ease((t-a)/(b-a));
const tau=2*Math.PI;
function glint(c:Brush,x:number,y:number,r:number,tint:string){
  panel(c,[x-r,y,x-r*.22,y-r*.2,x,y-r*1.45,x+r*.22,y-r*.2,x+r,y,x+r*.22,y+r*.15,x,y+r,x-r*.22,y+r*.15],tint,tint,.45);
}
function strings(c:Brush,l:number,t:number,color:string,mute:boolean){
  const u=ramp(t,0,.72), damp=1-ramp(t,.14,.93);
  if(mute){
    // A pair of felted jaws closes over the wire at this crystal. The
    // free end bows under its own weight and the two sides cease vibrating.
    const close=ramp(t,.08,.54),soft='#aaa7b2';
    for(const side of [-1,1]){
      const y=side*(7-5*close);
      panel(c,[2,y,9,y-2,13,y,8,y+2.3],soft,'#5d5966',1);
      thread(c,2,y,0,y+side*1.6,-3,y+side*3,'#d2c9bd',1.6);
    }
    for(let n=0;n<3;n++){
      const x=(n+.14)*l/3,k=l*.25*(1-u),y=(n-1)*2;
      thread(c,x,y,x+k*.5,y+u*12,x+k,y+4*u,'#bdb4c0',1.75);
      if(u<.75)oval(c,x+k,y+3*u,1.8,1.35,'#e4e0d5');
    }
    return;
  }
  for(const dy of [-3,0,3]){
    const shake=Math.sin(t*31+dy)*4*damp;
    thread(c,1,dy,l*.5,shake+dy,l-2,dy*.25,color,1.25);
  }
  glint(c,u*l,0,3+2*Math.sin(t*Math.PI),'#fff4d1');
}
function melody(c:Brush,l:number,t:number,form:'song'|'flies'|'tempo',heading:number){
  const u=ramp(t,.03,.84),x=l*u,y=-6*Math.sin(u*Math.PI);
  if(form==='flies'){
    for(let i=0;i<5;i++){
      const q=Math.max(0,u-i*.052),v=Math.sin(q*11+i)*4-11*Math.sin(q*Math.PI);
      c.save();c.globalAlpha*=1-i*.105;
      oval(c,q*l,v,3.6,3.6,'rgba(225,227,118,.22)');oval(c,q*l,v,1.4,1.8,'#f7e597');
      c.restore();
    }
  }else if(form==='tempo'){
    thread(c,l*.07,1,l*.5,3,l*.93,1,'#836886',2);
    for(let i=0;i<5;i++){
      const p=(i+.6)/5,k=l*p,h=5+i*1.7;
      const struck=Math.max(0,1-Math.abs(p-u)*6);
      panel(c,[k-3.7,0,k-2.8,-h,k+2.8,-h-.3,k+3.5,.6],struck>.2?'#f2d69c':'#bc9bb9','#685773',1);
      thread(c,k-2,-h+1,k,-h+.6,k+2,-h+1,'#f1d8c3',1.2);
    }
    const lift=Math.abs(Math.sin(u*5*Math.PI))*5;
    thread(c,x-8,-16-lift,x-4,-15-lift,x,-9-lift,'#dfc699',1.8);
    oval(c,x,-9-lift,3.1,2.5,'#f2d8c7');
  }else{
    thread(c,0,0,l*.54,-11*u,l*u,y,'#9eb6b6',.95);
    c.save();c.translate(x,y);c.rotate(-heading);
    for(let n=0;n<2;n++){
      const k=-6*n,top=-9-n*1.2;
      oval(c,k,1-n,3.5,2.2,'#ece3ac',-.4);
      thread(c,k+2,1-n,k+2.3,top+1,k+2.5,top,'#e6d5a2',1);
      if(!n)thread(c,k+2,top,k-1,top-2,k-3,top-.4,'#e6d5a2',1.1);
    }
    c.restore();
  }
}
function bindings(c:Brush,l:number,t:number,paired:boolean){
  const u=ramp(t,.02,.62),x=l*.5;
  for(const s of [-1,1]){
    const start=s<0?0:l,end=start-s*l*.5*u;
    thread(c,start,0,(start+end)/2,s*(paired?8:4)*Math.sin(u*2),end,s*2,paired?(s<0?'#b5b9e7':'#82d2cc'):'#aa9e88',1.75);
  }
  if(u>.65){
    c.save();c.globalAlpha*=ramp(t,.32,.67);
    if(paired){for(const s of [-1,1]){c.beginPath();c.ellipse(x+s*2.5,0,6.2,3.5,s*.55,0,tau);c.strokeStyle=s<0?'#ebd7b6':'#b0e5de';c.lineWidth=2.0;c.stroke();}}
    else{for(const s of [-1,1])thread(c,x+s*1.8,-4,x+s*2.4,0,x+s*1.4,4,'#ded4b3',1.35);}
    c.restore();
  }
}
function embers(c:Brush,l:number,t:number){
  const u=ramp(t,.01,.79);
  for(let i=0;i<9;i++){
    const q=Math.max(0,u-i*.036),x=l*q,y=-Math.sin(q*Math.PI)*(4+i%3*2)+Math.sin(q*14+i)*1.8;
    oval(c,x,y,2.7-i*.15,1.8-i*.10,i<3?'#ffd48a':'#ca8559',-.4);
  }
  const x=l*u,y=-Math.sin(Math.PI*u)*6;
  panel(c,[x-5,y+1,x-3,y-3,x+1,y-4,x+4,y-1,x+2,y+2], '#a95636','#603e38',.9);
  thread(c,x-3,y,x-1,y-2,x+1,y-2,'#ffe491',1.35);
  const flame=Math.sin(Math.PI*u);
  if(flame>0){c.beginPath();c.moveTo(x-3,y);c.quadraticCurveTo(x-7,y-3,x-8,y-9*flame);
    c.quadraticCurveTo(x-5,y-6*flame,x-5,y-8*flame);c.quadraticCurveTo(x,y-5*flame,x,y);
    c.fillStyle='#e99a52';c.fill();}
  const flare=Math.sin(Math.PI*ramp(t,.47,.97));
  if(flare>0)oval(c,l,0,2+2*flare,5*flare,'#f6b36b',.2);
}
function grave(c:Brush,t:number){
  const u=ramp(t,.04,.75);
  for(const s of [-1,1]){
    thread(c,s*5,13,s*11,10,s*(13+5*u),13+3*u,'#ac9671',1.7);
    for(let i=0;i<3;i++)oval(c,s*(8+u*(6+i*2)),12+i%2-4*Math.sin(Math.PI*u)+u*(3+i),1.7-i*.2,1.1,'#95866d');
  }
  // The broken clasp falls against the stone as the grave light escapes.
  const fall=ramp(t,.08,.53);
  c.save();c.translate(-9,7);c.rotate(-.20-fall*1.05);
  thread(c,-4,0,-5,-5,0,-5,'#c7ae85',1.9);
  thread(c,0,-5,5,-5,4,-1,'#c7ae85',1.9);
  panel(c,[-4,-1,4,-1,4,4,-4,4],'#6b6256','#b9a382',1);c.restore();
  const y=10-38*u,x=6+7*Math.sin(3*u);
  c.save();c.globalAlpha*=.38*Math.sin(Math.PI*u);
  oval(c,x,y,8,9,'#b6d7bc');c.restore();
  c.beginPath();c.moveTo(x,y+5);c.bezierCurveTo(x-7,y+1,x-4,y-6,x+1,y-9);
  c.quadraticCurveTo(x-1,y-3,x+3,y-5);c.quadraticCurveTo(x+6,y+1,x,y+5);
  c.fillStyle='#a6cfbc';c.fill();c.strokeStyle='#d1dfc6';c.lineWidth=.85;c.stroke();oval(c,x,y,1.65,3.6,'#f2e8c1');
}
function lattice(c:Brush,l:number,t:number,form:CourtFinish){
  const u=ramp(t,.02,.72),x=l*u;
  if(form==='stitch'){bindings(c,l,t,false);return;}
  if(form==='wheel'){
    thread(c,0,0,l*.5,-5,l,0,'#8f7656',2.4);
    for(let i=1;i<5;i++){const k=i/5;if(k>u)break;const h=-9*k*(1-k);
      thread(c,k*l,h+1,k*l,h-1,k*l+1,h-4,'#e1c28a',1.7);}
  }else if(form==='facet'){
    for(let i=0;i<3;i++){
      const k=i/3,end=Math.min((i+1)/3,u);if(end<=k)continue;
      const m=l*(k+end)*.5;
      panel(c,[l*k,0,m,-3.8,l*end,0,m,2.8],'#7896ae','#b6d4db',.8);
      thread(c,l*k,0,m,-.3,l*end,0,'#d7e0da',.65);
    }
  }else if(form==='cross'){
    const k=Math.min(1,u*1.3);
    panel(c,[1,-2,1+l*.45*k,-1.3,1+l*.45*k,1.3,1,2],'#958977','#d4bea0',.8);
    panel(c,[l-1,-2,l-1-l*.45*k,-1.3,l-1-l*.45*k,1.3,l-1,2],'#958977','#d4bea0',.8);
    if(u>.64){oval(c,l*.5,0,2.8,2.8,'#e5c9a1');oval(c,l*.5,0,1,1,'#7e7260');}
  }else{
    thread(c,0,-1.5,x*.5,-1.5,x,-1.5,'#ac8968',1);
    thread(c,0,1.5,x*.5,1.5,x,1.5,'#deb88e',1);
  }
  if(form!=='cross')glint(c,x,form==='wheel'?-10*u*(1-u):0,2.7,'#faf0ca');
}
function socket(c:Brush,t:number,pair:boolean){
  const open=ramp(t,0,.47),hold=ramp(t,.48,.82);
  for(let j=0;j<(pair?4:6);j++){
    c.save();
    c.rotate(j*tau/(pair?4:6)+(pair?Math.PI*.25:0));
    const length=(pair?31:35)*open;
    const x=pair?length-7*hold:length;
    const w=(pair?6:3)*open;
    if(pair){
      panel(c,[7,0,x-7,-w,x+7,0,x-7,w], '#6694b4','#1e374d',1.4);
      panel(c,[8,0,x-7,-w,x+7,0], '#ddfbff','#97d8ef',.7);
    }else{
      thread(c,5,0,x*.5,0,x,0,'#21557b',3.8);
      thread(c,5,0,x*.5,0,x,0,'#e1fbff',1.8);
      for(const s of [-1,1])for(const u of [.54,.77]){
        thread(c,x*u,0,x*u+3,3*s*open,x*u+7*open,s*7*open,'#a6edff',1.6);
      }
    }
    glint(c,x+1,0,1.8+2*Math.sin(Math.PI*hold),'#ffffff');
    c.restore();
  }
  oval(c,0,0,8,8,'#284768');
  glint(c,0,0,5+open*2,'#dafaff');
}
function frostLink(c:Brush,t:number,span:number){
  const end=span*.5*ramp(t,.05,.53);
  for(let i=0;i<2;i++){
    c.beginPath();c.moveTo(0,0);
    for(let x=4;x<end;x+=5)c.lineTo(x,Math.sin(x*.31)*2);
    c.lineTo(end,0);c.strokeStyle=i?'#bcf6ff':'#2e5a80';c.lineWidth=i?1.7:4;c.stroke();
  }
  for(let x=18;x<end;x+=16){
    const h=Math.min(7,(end-x)*.44);
    for(const s of [-1,1])panel(c,[x-3,0,x+3,h*s,x+2,0],'#bcf6ff','#6babc6',.7);
  }
}

export function paintPuzzleFinish(c:Brush,f:EffectVoiceFlash,form:CourtFinish){
  // A path can start later than its neighbor without a second clock on a guest.
  const t=1-f.life/COURT_FINISH_SECONDS;
  if(t<=0||t>=1)return;
  c.save();c.translate(f.pos.x,f.pos.y);
  c.globalAlpha*=ramp(t,0,.18)*(1-ramp(t,.62,1));c.lineCap='round';c.lineJoin='round';
  if(form==='iceLatch'||form==='iceLattice'){
    if(form==='iceLattice'&&f.radius>26){
      c.save();c.rotate(f.facing??0);frostLink(c,t,f.radius);c.restore();
    }
    socket(c,t,form==='iceLattice');
  }else if(form==='grave')grave(c,t);
  else{
    c.rotate(f.facing??0);
    const inset=Math.min(9,f.radius*.10),l=Math.max(.5,f.radius-2*inset);c.translate(inset,0);
    if(form==='harp'||form==='mute')strings(c,l,t,f.color,form==='mute');
    else if(form==='song'||form==='flies'||form==='tempo')melody(c,l,t,form,f.facing??0);
    else if(form==='accord')bindings(c,l,t,true);
    else if(form==='ember')embers(c,l,t);
    else lattice(c,l,t,form);
  }
  c.restore();
}
