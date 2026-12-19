import type { DroveArt, StockForm } from '../../data/droveArt';
import type { EffectVoiceFlash } from './effectVoice';

type Brush=CanvasRenderingContext2D;
type Point=[number,number];
const ease=(x:number)=>{const q=Math.min(1,Math.max(0,x));return q*q*(3-2*q);};
const step=(t:number,a:number,b:number)=>ease((t-a)/(b-a));
const straw='#dfba75',twine='#ba9462',grain='#72543c',earth='#493c31';
function line(c:Brush,a:Point,b:Point,ink:string,w:number):void{c.beginPath();c.moveTo(...a);c.lineTo(...b);c.strokeStyle=ink;c.lineWidth=w;c.stroke();}
function bend(c:Brush,a:Point,k:Point,b:Point,ink:string,w:number):void{c.beginPath();c.moveTo(...a);c.quadraticCurveTo(...k,...b);c.strokeStyle=ink;c.lineWidth=w;c.stroke();}
function patch(c:Brush,points:Point[],ink:string,edge:string):void{c.beginPath();c.moveTo(...points[0]);for(const p of points.slice(1))c.lineTo(...p);c.closePath();c.fillStyle=ink;c.fill();c.strokeStyle=edge;c.lineWidth=.85;c.stroke();}
function oval(c:Brush,x:number,y:number,rx:number,ry:number,color:string,angle=0):void{c.beginPath();c.ellipse(x,y,rx,ry,angle,0,Math.PI*2);c.fillStyle=color;c.fill();}
function track(c:Brush,form:StockForm,x:number,y:number,dir:number,scale:number):void{
  c.save();c.translate(x,y);c.rotate(dir);c.scale(scale,scale);
  const ink='#a88c60',rim='#d2b587';
  if(form==='claw'){for(const dy of [-3.3,0,3.3])line(c,[-1,0],[3.5,dy],rim,1.25);line(c,[-3,1],[-1,0],ink,1.4);}
  else if(form==='web'){patch(c,[[-2,0],[3,-3.4],[2.2,-.8],[4.2,0],[2.2,1],[2.9,3.6]],ink,rim);}
  else if(form==='hoof'||form==='fleece'){const s=form==='hoof'?1.22:.88;c.scale(s,s);
    for(const side of [-1,1]){oval(c,0,side*1.65,3,1.2,ink,-side*.23);line(c,[-1.8,side*2.2],[.9,side*1.7],rim,.9);}
  }else oval(c,0,0,2,1.5,ink);
  c.restore();
}
function trace(c:Brush,form:StockForm,dir:number,q:number,count:number,inward:boolean):void{
  c.save();c.rotate(dir);
  for(let i=0;i<count;i++){
    const n=step(q,i*.075,.24+i*.075);if(n<=0)continue;
    const x=(inward?i-count:i+1)*8,y=(i%2?1:-1)*2.6;c.save();c.globalAlpha*=n;
    track(c,form,x,y,0,.75+.2*n);c.restore();
  }c.restore();
}
function feather(c:Brush,x:number,y:number,s:number,a:number,goose:boolean):void{
  c.save();c.translate(x,y);c.rotate(a);c.scale(s,s);
  patch(c,[[0,5],[-2,2],[-3,-2],[-2,-7],[1,-10],[2,-5],[1,-3],[2,-3],[1,1]],goose?'#a6a398':'#bb9164','#6b5f52');
  line(c,[0,7],[-.2,-6],goose?'#e6ded1':'#efc896',.95);c.restore();
}
function token(c:Brush,form:StockForm,x:number,y:number,angle:number,s:number):void{
  c.save();c.translate(x,y);c.rotate(angle);c.scale(s,s);
  if(form==='web'||form==='claw')feather(c,0,0,form==='web'?1.03:.85,0,form==='web');
  else if(form==='fleece'){
    for(const [x,y,r] of [[-3,1,3.1],[.4,-1.6,3.6],[3,1.5,2.6],[-.4,2.4,2.7]])oval(c,x,y,r,r*.8,'#dfcfb2');
    bend(c,[-4,2],[0,6],[4,2],'#af9b79',1.1);
  }else if(form==='hoof'){
    bend(c,[-6,-2],[-3,5],[0,1],grain,3.3);bend(c,[0,1],[3,5],[6,-2],grain,3.3);
    line(c,[-6,-3],[6,-3],straw,2.2);line(c,[-5,-4],[-5,1],'#b89e75',1.5);
  }else{line(c,[-4,-3],[4,3],twine,2.5);}
  c.restore();
}
function spill(c:Brush,t:number,mended:boolean):void{
  const q=step(t,.06,.76);
  // The rail ends are tangent to the pasture, with a passable mouth
  // between them. Binding the splits must never draw a closed barrier.
  for(const side of [-1,1]){
    c.save();c.translate(-6,side*23);c.rotate(-side*(mended?.24*(1-q):.25+.54*q));
    oval(c,2,side*-3,5.2,9.5,'rgba(51,39,24,.19)',.2*side);
    patch(c,[[-2,side*6],[-3,-side*7],[-1,-side*14],[.4,-side*9],[2,-side*13],[2.6,side*6]],'#94744e','#695139');
    line(c,[-1.4,side*3],[-1.8,-side*7],'#c6a470',1);
    if(mended){
      for(let i=0;i<4;i++){
        const n=step(t,.08+i*.075,.45+i*.075),y=side*(1-i*2.1);
        bend(c,[-3,y],[0,y+side*2.8],[3*n,y+side*(1.4-2*n)],'#ddc38c',1.55*n+.1);
      }
      bend(c,[2,-side*4],[7+3*(1-q),-side*9],[4+7*(1-q),-side*13],twine,1.6);
    }else{
      const end=11*q;
      bend(c,[1,side],[5+end,-side*(3+3*q)],[7+end,-side*(1+6*q)],twine,1.7);
      for(let i=0;i<4;i++){const n=step(t,i*.06,.67+i*.04),x=1+n*(4+i*2),y=-side*(8+n*i)-Math.sin(Math.PI*n)*(2+i);
        line(c,[x,y],[x+2.5,y-side*1.5],i%2?'#ceac72':grain,1);}
    }
    c.restore();
  }
}
function stockTie(c:Brush,r:number,form:StockForm,t:number):void{
  const bird=form==='claw'||form==='web',k=step(t,.05,.66),w=bird?4:r*.43;
  c.save();c.translate(bird?r*.28:r*.17,bird?r*.57:-r*.47);c.rotate(bird?.38:-.32);
  // A length of dyed thread curls around leg, fleece or harness and cinches.
  bend(c,[-w,1],[-1,-3-k*1.5],[w,-1],'#354e48',2.6);
  bend(c,[-w,0],[-1,-3-k*1.5],[w,-2],'#a8c6ae',1.3);
  const tip=w+4.5+2.5*(1-k),y=3+4*k;
  patch(c,[[w-1,-2],[w+2,-1],[tip,y-1],[tip-2,y-2],[tip-1,y+1]],'#74a095','#45615b');
  bend(c,[w,-1],[w+5,2],[w+5,0],'#dac799',1.5);c.restore();
}
function purse(c:Brush,t:number,bonus:boolean,dir:number):void{
  const q=step(t,.1,.58),lift=Math.sin(Math.PI*q)*3;
  c.save();c.translate(0,-lift);oval(c,0,5,12,2.6,'rgba(48,35,25,.32)');
  patch(c,[[-8,4],[-10,-1],[-8,-6],[-4,-10],[4,-10],[9,-5],[10,2],[6,5],[-4,6]],bonus?'#966640':'#866041',earth);
  patch(c,[[-4,-9],[-7,-13-q*2],[-2,-12-q],[2,-14-q*2],[6,-12-q],[4,-9]],'#b48857',grain);
  bend(c,[-5,-9],[0,-6],[6,-9],straw,1.8);
  for(let i=0;i<3;i++){
    const k=step(t,.19+i*.08,.64+i*.08),a=dir+(i-1)*.28,d=(12+i*4)*k;
    const x=Math.cos(a)*d,y=3+Math.sin(a)*d-Math.sin(k*Math.PI)*(9+i*2);
    if(k>0){oval(c,x,y,2.8,1.45,'#d4a75d');line(c,[x-2,y-.5],[x+1,y-.8],'#f3cf83',.9);}
  }
  if(bonus){c.save();c.translate(5,-4-q*2);c.scale(.45+.92*q,.45+.92*q);
    patch(c,[[-3,1],[-4,10],[-1,8],[1,11],[2,2]],'#596e7d','#3f5362');
    for(let i=0;i<7;i++){const a=i*Math.PI*2/7;oval(c,Math.cos(a)*3,Math.sin(a)*3,2.4,1.7,'#bbc4bd',a);}
    oval(c,0,0,2.5,2.5,'#e8c37a');c.restore();}
  c.restore();
}
function paw(c:Brush,x:number,y:number,a:number):void{c.save();c.translate(x,y);c.rotate(a);
  oval(c,0,0,2.2,1.9,'#b79a75');for(let j=0;j<3;j++)oval(c,2.4,(j-1)*1.8,.94,.74,'#d1b591');c.restore();}
export function paintDrove(c:Brush,f:EffectVoiceFlash,t:number,art:DroveArt):void{
  const {beat,form}=art,q=step(t,.04,.83),dir=f.facing??0,r=f.radius;
  c.save();c.translate(f.pos.x,f.pos.y);c.lineJoin='round';c.lineCap='round';
  c.globalAlpha*=step(t,0,.09)*(1-step(t,.73,1));
  if(beat==='counted'){c.rotate(dir);stockTie(c,r,form,t);}
  else if(beat==='wreck'||beat==='mended'){c.rotate(dir);spill(c,t,beat==='mended');}
  else if(beat==='approach'){trace(c,'hoof',dir,t,5,false);}
  else if(beat==='scavenged'||beat==='abandoned'){
    c.rotate(dir);if(beat==='abandoned')spill(c,t,false);
    else c.translate(r+23,3);
    for(let i=0;i<6;i++){
      const k=step(t,.05+i*.055,.38+i*.055);
      c.save();c.globalAlpha*=k;
      paw(c,-22+i*10,(i%2?4:-2)+Math.sin(i*.75)*5,.2);
      if(beat==='scavenged'&&i<4)paw(c,7+i*4,17-i*7, -1.1);c.restore();
    }
    feather(c,7+q*5,7-q*3,.98,.8+q*.6,false);
  }else if(beat==='purse'||beat==='flawless')purse(c,t,beat==='flawless',dir);
  else if(beat==='reeve'){
    c.rotate(dir);const k=step(t,.09,.66),x=r+4+9*k;
    // The reeve opens his hand and indicates the actual paid ground.
    patch(c,[[r-2,-3],[x,-3],[x+1,2],[r,4]],'#7c6951','#564939');
    oval(c,x+2,-.5,3.5,2.55,'#cca27a');
    line(c,[x+3,-1],[x+7+k*2,-1.6],'#ddba92',1.7);
    bend(c,[x+3,1],[x+5,3],[x+6,2],'#b28e6b',1.45);
  }else if(beat==='lost'){
    trace(c,form,dir,t,3,true);
    for(let i=0;i<3;i++){const n=step(t,.06+i*.07,.78+i*.06),a=dir+(i-1)*1.28;
      token(c,form,Math.cos(a)*(r*.55+n*(9+i)),Math.sin(a)*(r*.4+n*5)-Math.sin(n*Math.PI)*(5+i),a+n*.65,.55+i*.09);}
  }else if(beat==='press'){trace(c,form,dir,t,3,true);}
  else{
    if(beat==='penned')trace(c,form,dir,t,4,true);
    else for(const side of [-1,1]){c.save();c.translate(side*(r*.55+q*4),3);track(c,form,0,0,dir,.85);c.restore();}
    // Stalks of bedding bow apart as the animal settles, with a soft
    // landing puff only on a release from someone's hands.
    for(let i=0;i<8;i++){const side=i%2?1:-1,x=side*(r*.6+3+(i%4)*1.4),y=3+i%3;
      bend(c,[x,y],[x+side*2,y-3],[x+side*(3+q*(3+i%3)),y-5+q*2],i%3?straw:twine,1.25);}
    if(beat==='setDown')for(const side of [-1,1]){c.save();c.globalAlpha*=.52*(1-q);
      oval(c,side*(r*.6+q*11),5-q*3,3+4*q,2+q,'#c7aa79');c.restore();}
  }c.restore();
}
