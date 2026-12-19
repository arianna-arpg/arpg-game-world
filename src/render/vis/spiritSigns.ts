import { FEN_LIGHTS, type FenForm, type FenBeat, type GriefBeat, type SpiritArt } from '../../data/spiritArt';
import type { EffectVoiceFlash } from './effectVoice';

type C = CanvasRenderingContext2D;
type P = [number,number];
const ease=(x:number)=>{const q=Math.max(0,Math.min(1,x));return q*q*(3-2*q);};
const between=(t:number,a:number,b:number)=>ease((t-a)/(b-a));
function line(c:C,pts:P[],ink:string,w:number):void{
  c.beginPath();c.moveTo(...pts[0]);for(const p of pts.slice(1))c.lineTo(...p);c.strokeStyle=ink;c.lineWidth=w;c.stroke();
}
function leaf(c:C,pts:P[],fill:string,edge:string):void{
  c.beginPath();c.moveTo(...pts[0]);for(const p of pts.slice(1))c.lineTo(...p);c.closePath();c.fillStyle=fill;c.fill();c.strokeStyle=edge;c.lineWidth=1;c.stroke();
}
function oval(c:C,x:number,y:number,rx:number,ry:number,ink:string,angle=0):void{
  c.beginPath();c.ellipse(x,y,Math.max(.02,rx),Math.max(.02,ry),angle,0,Math.PI*2);c.fillStyle=ink;c.fill();
}
function arc(c:C,a:P,k:P,b:P,ink:string,w:number):void{
  c.beginPath();c.moveTo(...a);c.quadraticCurveTo(...k,...b);c.strokeStyle=ink;c.lineWidth=w;c.stroke();
}
function ribbon(c:C,a:P,k:P,b:P,width:number,fill:string,edge:string):void{
  c.beginPath();c.moveTo(...a);c.quadraticCurveTo(...k,...b);
  c.quadraticCurveTo(k[0]-width*.35,k[1]+width,a[0]-.3,a[1]+width*.4);
  c.closePath();c.fillStyle=fill;c.fill();arc(c,a,k,b,edge,.9);
}
function flame(c:C,x:number,y:number,h:number,wind:number,ink:string):void{
  if(h<.1)return;
  c.beginPath();c.moveTo(x,y);c.bezierCurveTo(x-h*.58,y-h*.14,x+h*.04,y-h*.58,x+wind,y-h);
  c.bezierCurveTo(x+h*.55+wind,y-h*.55,x+h*.47,y-h*.08,x,y);c.fillStyle=ink;c.fill();
}
// The same pieces form the little wandering body, the incoming gift and the receding light.
function lamp(c:C,form:FenForm,x:number,y:number,size:number,time:number):void{
  if(size<.01)return;
  const p=FEN_LIGHTS[form];c.save();c.translate(x,y);c.scale(size,size);
  if(form==='frost'){
    for(const side of [-1,1])leaf(c,[[side*1,5],[side*5,2],[side*7,-4],[side*4,-2],[side*2,-6]],p.glow,p.rim);
    flame(c,0,2,7,Math.sin(time)*1.5,p.core);
  }else if(form==='flame'){
    leaf(c,[[-4,3],[-1,0],[4,1],[3,5],[-2,6]],'#68483a','#8d5841');
    flame(c,-1,3,10,2+Math.sin(time)*2,p.glow);flame(c,1,2,6,-1+Math.cos(time),p.core);
  }else if(form==='grave'){
    ribbon(c,[-1,1],[-6,5],[-3,10],2,'#6e799b',p.rim);
    for(const [i,[x,y]] of [[-2,0],[2,-2]].entries()){
      oval(c,x,y,3.6,4.1,p.rim,-.3);oval(c,x,y-.4,2.6,3.3,p.glow,-.3);
      line(c,[[x-.6,y-2],[x+.7,y+1]],i?'#e2f0ee':'#809aa8',.85);
    }
  }else{
    arc(c,[-2,-5],[-2,-11],[2,-6],p.rim,1.4);
    leaf(c,[[-5,-4],[0,-7],[5,-4],[3,4],[0,6],[-3,4]],p.rim,'#4a4357');
    leaf(c,[[-3,-3],[3,-3],[2,3],[0,4],[-2,3]],p.glow,'#8e829f');
    flame(c,0,3,4.6,Math.sin(time)*.7,p.core);line(c,[[-4,-3],[4,-3]],'#e0cd9b',.95);
  }
  c.restore();
}
export function drawFenBody(c:C,r:number,form:FenForm,time:number):void{
  lamp(c,form,0,-1,r/5.8,time);
}
// A low, offset glimmer keeps the waiting bodies alive without shifting the touch point.
export function drawFenWick(c:C,r:number,form:FenForm,t:number):void{
  const palette=FEN_LIGHTS[form],breathe=.5+.5*Math.sin(t*2.4);
  c.save();c.scale(r/5.8,r/5.8);c.globalAlpha*=.44+breathe*.3;
  if(form==='flame'||form==='frost')flame(c,form==='flame'?-1:0,0,4+breathe*3,Math.sin(t*3.1)*1.7,palette.core);
  else if(form==='grave')arc(c,[-4,-2],[-3,-4-breathe],[0,-4],palette.core,1.15);
  else flame(c,0,1.6,3+breathe*1.6,Math.sin(t)*.6,palette.core);
  c.restore();
}
function reed(c:C,x:number,y:number,h:number,lean:number,light:string):void{
  arc(c,[x,y],[x+lean*.20,y-h*.6],[x+lean,y-h],'#667761',1.45);
  oval(c,x+lean,y-h,1.45,3.4,light,lean*.035);
}
function ward(c:C,form:FenForm,r:number,t:number,linger:boolean):void{
  const p=FEN_LIGHTS[form],q=between(t,linger?.06:.19,linger?.53:.63);
  c.save();c.globalAlpha*=q;
  for(const side of [-1,1]){
    const x=side*(r+4),y=r*.15;
    if(form==='frost'){
      const edge=side*(r+10);
      leaf(c,[[x,-r*.68],[edge,-r*.4],[edge+side*2,y],[x,y+r*.68],[x-side*2,y]],'#88b7af',p.rim);
      line(c,[[x,-r*.58],[edge,y-.6],[x,y+r*.45]],p.core,1.5);
    }else if(form==='flame'){
      for(let i=0;i<3;i++)flame(c,x-side*i*3,y+4-i*2,(8+i*2)*(.8+.2*Math.sin(t*19+i)),side*(3+i*1.4),i===1?p.core:p.glow);
    }else if(form==='grave'){
      ribbon(c,[x,-r*.65],[x+side*8,y+3],[x+side*(6+Math.sin(t*9)*2),y+11],4,'#596e7c',p.glow);
      lamp(c,form,x+side*4,y+7,.94,t*8);
    }else{
      arc(c,[side*2,-r*.4],[x,-r*.8],[x+side*3,y+1],'#ae9574',1.6);
      lamp(c,form,x+side*4,y+7,1.08,t*7);
    }
  }c.restore();
}
function fen(c:C,f:EffectVoiceFlash,t:number,form:FenForm,beat:FenBeat):void{
  const p=FEN_LIGHTS[form],r=Math.max(5,f.radius),elapsed=f.maxLife-f.life;
  if(beat==='aim'||beat==='trail'){
    const aim=beat==='aim';c.rotate(f.facing??0);
    c.globalAlpha*=ease(elapsed/.18)*ease(f.life/.25);
    for(let i=0;i<(aim?3:5);i++){
      const n=aim?(elapsed*.85+i/3)%1:between(t,.02+i*.06,.42+i*.06);
      c.save();c.globalAlpha*=aim?Math.sin(Math.PI*n)*.85:n;
      const x=aim?r+6+n*32:r+6+i*10,y=(i%2?1:-1)*(aim?2.1:2.8);
      if(aim){
        ribbon(c,[x-7,y+1],[x-3,y-1],[x,y],2.2,p.rim,p.glow);
        c.translate(x,y);c.rotate(-(f.facing??0));lamp(c,form,0,0,.49,elapsed*5+i);
      }
      else{reed(c,x,y+3,4.5,i%2?2:-2,p.rim);oval(c,x+1,y-4,1.7,1.1,p.core);}
      c.restore();
    }return;
  }
  if(beat==='found'||beat==='kindle'){
    const q=between(t,.05,.68);
    for(let i=0;i<6;i++){
      const side=i%2?1:-1,dist=8+Math.floor(i/2)*4;
      reed(c,side*dist,6+(i%3),7+i%3*3,side*(2+q*(beat==='kindle'?7:3)),p.rim);
    }
    if(beat==='kindle')for(let i=0;i<4;i++){
      const n=between(t,.07+i*.06,.7+i*.035);
      oval(c,(i-1.5)*(2+6*n),2-n*(11+i*2),1.5,1.9,p.glow);
    }
  }else if(beat==='seek'){
    for(const side of [-1,1]){
      const q=between(t,.05,.71),x=side*(r+6-q*3);
      ribbon(c,[side*(r+15),6],[x+side*3,-9*q],[side*(r+1),-2],3.6,p.rim,p.glow);
      lamp(c,form,x,2-6*q,.4,t*8);
    }
  }else if(beat==='ride'||beat==='returned'){
    if(beat==='ride'){
      const facing=f.facing??0;
      for(let i=0;i<4;i++){
        const q=between(t,i*.045,.55+i*.028),a=facing+(i-1.5)*.23,d=r*.36+(1-q)*(r+20);
        c.save();c.globalAlpha*=1-q*.83;lamp(c,form,Math.cos(a)*d,Math.sin(a)*d-6*Math.sin(Math.PI*q),.46+.38*(1-q),t*9+i);c.restore();
      }
    }
    ward(c,form,r,t,beat==='returned');
  }else{
    const freed=beat==='freed',q=between(t,.04,.89);
    for(let i=0;i<(freed?4:2);i++){const side=i%2?1:-1;
      const x=side*(freed?r+q*(8+i*2):4*(1-q)),y=(freed?3:-1)-q*(freed?22+i*2:-7);
      lamp(c,form,x,y,(freed?.88:1.05)*(1-.85*q),t*8+i);
      if(freed)ribbon(c,[side*r*.6,5],[x+side*3,y+10],[x,y+2],1.6,p.rim,p.glow);
    }
  }
}
function stone(c:C,r:number,wound:number):void{
  c.save();c.scale(r/14,r/14);const gap=wound*2.8;
  oval(c,0,8,14,3,'#4f595c');
  for(const side of [-1,1]){
    c.save();c.translate(side*gap,0);
    leaf(c,[[0,-13],[side*6,-11],[side*10,-3],[side*9,6],[side*4,8],[0,6],[side,1],[-side*1.3,-2]],side<0?'#939eaa':'#72808f','#535d6b');
    arc(c,[side*8,2],[side*4,1],[0,-2],'#bfc6cb',1.7);
    if(wound)line(c,[[0,-6],[side*3,-4],[side*5,-6]],'#dce7ee',1);
    c.restore();
  }
  if(wound>.02){
    // Expose the shadow inside the fault over the intact cached body.
    leaf(c,[[-gap,-12],[gap*.4,-12],[-gap*.4,-6],[gap,0],[-gap*.5,6],[0,1],[-gap*1.2,-5]],'#404753','#647280');
    line(c,[[gap*.5,-12],[-gap*.2,-6],[gap+.4,0]],'#d5d8de',1.05);
  }
  ribbon(c,[-10,2],[-1,7],[10,-2],3,'#535566','#b4aebf');
  ribbon(c,[2,4],[5,11],[11,12],2.5,'#7a7689','#a5a6b5');c.restore();
}
export function drawGriefStone(c:C,r:number):void{stone(c,r,0);}
// A broad cut of cloth with a rolled top edge and a scalloped or torn hem.
function veilPanel(c:C,x:number,y:number,width:number,drop:number,torn:boolean,sway:number):void{
  const end=x+width+sway,hem=y+drop;
  c.beginPath();c.moveTo(x,y);c.bezierCurveTo(x+width*.72,y-4,end-2,hem-drop*.55,end,hem);
  if(torn){
    c.lineTo(end-width*.25,hem-5);c.lineTo(end-width*.36,hem+2);
    c.lineTo(end-width*.57,hem-8);c.lineTo(end-width*.67,hem-1);
    c.lineTo(end-width*.83,hem-5);
  }else c.quadraticCurveTo(end-width*.40,hem+4,end-width*.83,hem-2);
  c.quadraticCurveTo(x+width*.27,y+drop*.40,x,y);c.closePath();
  c.fillStyle=torn?'#77758c':'#888a9e';c.fill();c.strokeStyle='#cecbd5';c.lineWidth=.85;c.stroke();
  arc(c,[x,y+1],[x+width*.55,y+drop*.31],[end-width*.32,hem-4],'#5d6075',1.35);
}
export function drawGriefWound(c:C,r:number,loss:number,kind:'stone'|'veil',time:number):void{
  const q=ease(loss*2.1);if(q<.015)return;
  c.save();c.globalAlpha*=q;
  if(kind==='stone'){stone(c,r,q);}
  else{
    // Body-local: the hem trails behind the hood as its wearer turns.
    veilPanel(c,-r*.15,-r*.46,-r*1.15,r*(.44+.24*q),true,Math.sin(time*3)*1.3);
    veilPanel(c,-r*.18,r*.10,-r*.86,r*.62,true,Math.cos(time*2.1));
  }c.restore();
}
function haunt(c:C,f:EffectVoiceFlash,t:number,beat:GriefBeat):void{
  const r=Math.max(8,f.radius),q=between(t,.04,.82);
  if(beat==='trail'){
    c.rotate(f.facing??0);
    for(let i=0;i<4;i++){
      const n=between(t,.05+i*.055,.51+i*.055),x=r+7+i*10;
      ribbon(c,[x-5,3],[x,-n*6],[x+5,-n*3],2.4,'#797d90','#d3d9de');
    }
  }else if(beat==='intact'||beat==='cracked'){
    for(const side of [-1,1]){
      const broken=beat==='cracked', reach=broken?r+7+8*q:r+16-12*q;
      const x=side*reach,hem=broken?6+q*6:8-q*7;
      veilPanel(c,side*r*.38,2,x-side*r*.38,hem,broken,side*Math.sin(t*6)*1.6);
      if(!broken)arc(c,[x,hem+2],[x-side*3,hem+6],[x-side*6,hem+4],'#a9a1b1',1.7);
    }
  }else if(beat==='walks'||beat==='wounded'){
    for(const side of [-1,1]){
      const torn=beat==='wounded',short=torn&&side<0;
      const x=side*r*.45,y=-r*.62+3*(1-q),billow=side*Math.sin(t*7+side)*2;
      veilPanel(c,x,y,side*(r*.72+q*10),r*(short?.76:1.48)+5*q,torn,billow);
      if(!short)ribbon(c,[x,y+2],[x+side*r*.72,r*.66],[x+side*(r+8),r*1.13+billow],3.5,'#697083','#c5bfcb');
    }
  }else if(beat==='shatter'){
    for(let i=0;i<7;i++){
      const a=i*2.4,x=Math.cos(a)*(r*.6+q*(24+i)),y=Math.sin(a)*(r*.55+q*18)-Math.sin(Math.PI*q)*(12+i);
      c.save();c.translate(x,y);c.rotate(a*.4+q*(i%2?1:-1));
      leaf(c,[[-4,1],[-2,-5],[1,-6],[5,-1],[2,3]],i%2?'#b3bac3':'#8996a3','#555f6b');
      line(c,[[-2,-4],[1,-1],[4,0]],'#e1dce1',1.15);c.restore();
    }
    for(const side of [-1,1])ribbon(c,[side*4,4],[side*(r+12),-q*25],[side*(r+3),-2-q*29],4,'#717587','#d0cbd7');
  }else if(beat==='release'){
    for(const side of [-1,1]){
      const x=side*(r+q*14),y=q*12-4;
      // The two lengths of the mourning veil slide off the shoulders and
      // unfurl to the floor around dropped rewards before the threads lift.
      const width=7*(1-.55*q);
      ribbon(c,[side*r*.3,4],[x,-20+q*28],[x+side*7,y],width,'#726d82','#d2c9cf');
      ribbon(c,[x+side*7,y],[x+side*(8+q*7),y+10],[x-side*(2+q*4),y+8],width*.75,'#9690a1','#ded4d8');
      for(let i=0;i<3;i++)oval(c,x+side*i*3,y-q*(8+i*3),1.1+i*.2,1.9,'#e1d8c5');
    }
  }else{
    for(let i=0;i<5;i++){
      const x=(i-2)*5+q*9,y=r*.55+4-i*.7;
      ribbon(c,[x-6,y],[x-q*6,y-9-q*12],[x+2+q*10,y-q*(23+i)],1.9,'#adb1b0',i%2?'#f2d9ad':'#d8dad3');
    }
  }
}
export function paintSpirit(c:C,f:EffectVoiceFlash,t:number,art:SpiritArt):void{
  c.save();c.translate(f.pos.x,f.pos.y);c.lineCap='round';c.lineJoin='round';
  if(art.kind==='fenLamp'){
    if(art.beat!=='aim'&&art.beat!=='trail')c.globalAlpha*=between(t,0,.11)*(1-between(t,.70,1));
    fen(c,f,t,art.form,art.beat);
  }else{c.globalAlpha*=between(t,0,.11)*(1-between(t,.67,1));haunt(c,f,t,art.beat);}
  c.restore();
}
