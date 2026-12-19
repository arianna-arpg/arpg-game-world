import { CLAIM_SIGNS, type ClaimArt, type ClaimSign } from '../../data/claimSigns';
import type { EffectVoiceFlash } from './effectVoice';

type Brush = CanvasRenderingContext2D;
type Point = [number, number];
const tau = Math.PI * 2;
function smooth(x:number):number { const q=Math.max(0,Math.min(1,x)); return q*q*(3-2*q); }
const beat=(t:number,start:number,end:number)=>smooth((t-start)/(end-start));
function line(c:Brush,points:Point[],color:string,width:number):void {
  c.beginPath(); c.moveTo(...points[0]); for(const p of points.slice(1))c.lineTo(...p);
  c.strokeStyle=color; c.lineWidth=width; c.stroke();
}
function curve(c:Brush,a:Point,b:Point,d:Point,color:string,width:number):void {
  c.beginPath();c.moveTo(...a);c.quadraticCurveTo(...b,...d);c.strokeStyle=color;c.lineWidth=width;c.stroke();
}
function oval(c:Brush,x:number,y:number,rx:number,ry:number,color:string,tilt=0):void {
  c.beginPath();c.ellipse(x,y,Math.max(.02,rx),Math.max(.02,ry),tilt,0,tau);c.fillStyle=color;c.fill();
}
function facet(c:Brush,pts:Point[],fill:string,edge:string):void {
  c.beginPath();c.moveTo(...pts[0]);for(const p of pts.slice(1))c.lineTo(...p);
  c.closePath();c.fillStyle=fill;c.fill();c.strokeStyle=edge;c.lineWidth=1.15;c.stroke();
}
function paw(c:Brush,x:number,y:number,size:number):void {
  oval(c,x,y,2*size,1.25*size,'#baa489');
  for(let i=0;i<3;i++)oval(c,x+1.5*size,y+(i-1)*1.4*size,.70*size,.68*size,'#d7c6af');
}
function mouse(c:Brush,x:number,y:number,angle:number,size:number,t:number):void {
  c.save();c.translate(x,y);c.rotate(angle);c.scale(size,size);
  curve(c,[-3,0],[-7,3*Math.sin(t)],[-12,1+2*Math.sin(t+.7)],'#c49b83',1.15);
  oval(c,0,0,5.2,2.7,'#483e3d');oval(c,1,-.6,3.8,2.1,'#897c74');
  facet(c,[[3,-1.8],[8,.3],[3.7,1.5]],'#9b8b7f','#514542');
  oval(c,3,-2,1.3,1.5,'#b79c83');oval(c,5,-.45,.5,.5,'#f1cc97');c.restore();
}
function tunnels(c:Brush,t:number,sign:ClaimSign):void {
  const rise=sign==='ratRise', passing=sign==='ratReturn', cleared=sign==='ratGone';
  if(passing || cleared){
    const q=beat(t,.09,.82);
    for(let i=0;i<(cleared?7:5);i++){
      const side=i%2?1:-1,shift=cleared?q*29:q*13;
      const x=side*(16+(i%3)*5+shift), y=7+(i%3)*6+(cleared?-q*7:Math.sin(t*5+i)*1.2);
      c.save();c.globalAlpha*=beat(t,.05+i*.028,.18+i*.03)*(cleared?1-.65*q:1);
      mouse(c,x,y,cleared?side>0?-.24:3.35:side>0?2.85:-.35,.76+(i%2)*.18,t*21+i);c.restore();
    }
    if(passing){ // The living king drags three knotted tails across his wake.
      for(let i=0;i<3;i++)curve(c,[-10,8+i*2],[-24-q*6,19-i*3],[-36,8+i*3+3*Math.sin(t*7+i)],i===1?'#d8af99':'#966f65',1.8);
    }else{ // Spoil slumps into the galleries after the swarm leaves.
      oval(c,0,8,20*(1-q*.65),4*(1-q),'#372d2a');
      for(let i=0;i<8;i++){const x=(i-3.5)*4,y=9+(i%2)*2;oval(c,x,y-5*(1-q),3,1.4,'#997c60');}
    }
    return;
  }
  const split=sign==='split'||sign==='oneTunnel';
  const beds = rise ? [[0,12]] : sign==='oneTunnel' ? [[-16,8]] : [[-22,8],[19,12],...(sign==='warren'?[[4,-11]]:[])];
  for(const [i,[bx,by]] of beds.entries()){
    const q=beat(t,.07+i*.055,.52+i*.055),closing=split?beat(t,.46,.89):0;
    const width=(rise?25:11)*q*(1-.76*closing);
    oval(c,bx,by,width,Math.max(.3,width*.23),'#282321');
    for(let j=0;j<7;j++){
      const a=Math.PI*(1+j/6),h=(rise?10:4)*q*(1-closing);
      const x=bx+Math.cos(a)*(width+1),y=by+Math.sin(a)*(width*.26)-h*(.35+.45*Math.sin(j+2)**2);
      facet(c,[[x-3,y+2],[x-2,y-1.6],[x+2,y-2],[x+4,y+2]],j%2?'#997c5e':'#705a48','#493c31');
    }
    if(sign==='warren'){const q2=beat(t,.25+i*.09,.74+i*.06);mouse(c,bx+q2*19-2,by+5+q2*4,.18,.65,t*19+i);}
    if(split){const q2=beat(t,.15,.65);for(let j=0;j<5;j++){
      const x=bx+(j-2)*(3+q2*3.4),y=by-q2*(1-q2)*29+(j%2)*3;oval(c,x,y,2.6,1.4,'#b09272');}
      if(t>.44){const reach=beat(t,.44,.81);for(let j=0;j<4;j++)if(j<reach*4)paw(c,bx+(j+1)*5,by+7+(j%2)*2,.75);}
    }
  }
  if(rise){const q=beat(t,.12,.56); for(const side of [-1,1]){
    curve(c,[side*5,12],[side*(11+15*q),-26*q],[side*(14+18*q),-7*q],'#523e38',4.6);
    curve(c,[side*5,11],[side*(11+15*q),-26*q],[side*(14+18*q),-7*q],'#bc907d',2.2);
    for(let i=0;i<3;i++)mouse(c,side*(17+q*(10+i*4)),14+i*3-q*4,side>0?0:Math.PI,.7,t*21+i);
  }}
}
function flame(c:Brush,x:number,y:number,h:number,t:number):void {
  if(h<.18)return;
  const sway=Math.sin(t*13+x)*h*.13;
  c.beginPath();c.moveTo(x,y);c.bezierCurveTo(x-h*.54,y-2,x-h*.07,y-h*.65,x+sway,y-h);
  c.bezierCurveTo(x+h*.05,y-h*.52,x+h*.57,y-h*.28,x,y);c.fillStyle='#f2a255';c.fill();
  oval(c,x,y-h*.25,h*.13,h*.26,'#fff1a9');
}
function shadow(c:Brush,x:number,y:number,width:number,height:number,turn:number):void {
  c.save();c.translate(x,y);c.scale(turn,1);
  c.beginPath();c.moveTo(-width,0);c.quadraticCurveTo(-width*.28,-height*.25,-width*.31,-height*.75);
  c.quadraticCurveTo(0,-height*1.25,width*.35,-height*.72);c.quadraticCurveTo(width*.15,-height*.36,width,0);
  c.quadraticCurveTo(0,2,-width,0);c.fillStyle='#252433';c.fill();c.lineWidth=1.35;c.strokeStyle='#9e8fae';c.stroke();
  if(height>8){
    line(c,[[-width*.15,-height*.62],[width*.13,-height*.65]],'#d4c3d5',1.15);
    // A sleeve rises from the folded robe like a delegate taking the floor.
    const arm=height*.37;
    curve(c,[0,-height*.36],[width*.64,-height*.25],[width*.74,-height*.36-arm*.49],'#7e748d',1.6);
    line(c,[[width*.65,-height*.36-arm*.45],[width*.79,-height*.36-arm*.67],[width*.91,-height*.36-arm*.62]],'#c2afbb',.95);
  }
  c.restore();
}
function candles(c:Brush,t:number,sign:ClaimSign):void{
  const snuff=sign==='snuff',feud=sign==='feud',convene=sign==='convene';
  if(snuff){
    // Continue the standing shrine's actual three wicks through the kill.
    const slump=beat(t,.20,.83);
    oval(c,0,5,9+slump*9,2+slump*2.6,'#a68d69');
    c.save();c.globalAlpha*=1-.74*slump;c.scale(1+.16*slump,1-.48*slump);
    paintClaimProp(c,13,'votive',0);
    for(const [i,[x,y,h]] of [[-7,5,11],[6,3,14],[0,-2,19]].entries()){
      const out=beat(t,.09+i*.06,.28+i*.07),s=beat(t,.23+i*.055,.72+i*.06),k=13/16;
      flame(c,x*k,(y-h-1)*k,6*(1-out),t);
      c.save();c.globalAlpha*=Math.sin(Math.PI*s);
      curve(c,[x*k,(y-h-2)*k],[x*k-6,(y-h)*k-8-s*11],[x*k+4,(y-h)*k-7-s*19],'#decebb',1.35);c.restore();
    }
    c.restore();
  }else if(!convene){
    for(let i=0;i<3;i++){
      const q=beat(t,.05+i*.078,.48+i*.078);
      const x=[-25,4,27][i],y=[9,-14,12][i];
      const h=(10+i%2*5)*q;
      oval(c,x,y,7+q*3,2.4,'#967949');
      facet(c,[[x-3,y],[x-2.6,y-h],[x+2.9,y-h-1],[x+3,y]],'#d3bc88','#776645');
      line(c,[[x-1.8,y-h],[x-1,y-h+4],[x+.7,y-h+2]],'#f4d9a0',1.25);
      line(c,[[x,y-h],[x+.3,y-h-3]],'#514036',1.1);
      flame(c,x,y-h-2,q*(feud?8+3*Math.sin(t*14):11),t);
    }
  }
  if(convene||snuff||feud){
    for(let i=0;i<(convene?5:3);i++){
      const a=(-.85+i*(convene?.43:.81))*Math.PI,side=Math.cos(a)>=0?1:-1;
      let q=beat(t,(snuff?.33:.05)+i*.04,(snuff?.79:.59)+i*.04);
      const d=snuff?42-q*27:feud?33-7*Math.sin(q*3.2):41-q*14;
      const x=Math.cos(a)*d,y=7+Math.sin(a)*13;
      c.save();c.globalAlpha*=q;
      if(feud){curve(c,[x,y],[x*.6,y-5],[x*(.2+.15*Math.sin(9*t)),y+3],'#a495ab',1.15);}
      shadow(c,x,y,4+q*3,(snuff?10:17)*q,side);c.restore();
    }
  }
}
function shard(c:Brush,x:number,y:number,h:number,w:number,lean:number,dim=false):void{
  if(h<.2)return;
  const top:Point=[x+lean,y-h];
  facet(c,[[x-w,y],[x-w*.7,y-h*.53],top,[x+w,y-h*.26],[x+w*.6,y+1]],dim?'#708e9d':'#a2d6df','#476675');
  facet(c,[[x,y],top,[x+w,y-h*.26],[x+w*.6,y+1]],dim?'#648391':'#76a9bd','#597b8b');
  line(c,[[x-w*.7,y-h*.53],top],'#e0f7f5',1);
}
function ice(c:Brush,t:number,sign:ClaimSign):void{
  const melting=sign==='thaw'||sign==='dethrone'||sign==='iceBreak',royal=sign==='throne'||sign==='dethrone'||sign==='iceBreak';
  const count=royal?7:8;
  if(royal){
    // Two continuous shelves support the blades. Their fracture travels out to
    // the flanks and drains downhill, clear of the loot at the point of death.
    const set=melting?1:beat(t,.04,.45),slip=melting?beat(t,.19,.83):0;
    for(const side of [-1,1]){
      const dx=side*slip*9,dy=slip*9;
      c.save();c.globalAlpha*=set*(1-slip*.75);c.translate(dx,dy);
      const pts:Point[]=[[side*4,-5],[side*17,-11],[side*31,-9],[side*41,0],[side*36,7],[side*20,3],[side*9,4]];
      facet(c,pts,'#7899a7','#4a6577');
      line(c,[[side*9,2],[side*20,0],[side*36,4],[side*40,0]],'#c5e2e7',1.45);
      if(slip>0)line(c,[[side*11,-5],[side*17,0],[side*23,-4],[side*28,1]],'#4f697b',1.6*slip);
      c.restore();
      if(slip>0){ // Meltwater carries small fragments out past the central spoil.
        const x=side*(32+slip*14),y=7+slip*18;
        curve(c,[side*29,5],[side*43,6+slip*10],[x,y],'#7ca4b0',2.4*slip);
        oval(c,x,y,2+slip*4.5,1.5,'#aad3d9');
      }
    }
  }
  for(let i=0;i<count;i++){
    const u=i/(count-1),a=royal?Math.PI*(1.10+.78*u):u*3.8+.25;
    const q=beat(t,.035+i*.025,.49+i*.025),exit=melting?beat(t,.16+i*.027,.69+i*.027):0;
    const x=royal?Math.cos(a)*40:(u-.5)*75,y=royal?4+Math.sin(a)*22:Math.sin(a*2)*10+9;
    if(royal){
      const height=(15+19*(1-Math.abs(2*u-1))+(i%2)*6)*(melting?1:q)*(1-exit);
      shard(c,x+(melting?(u-.5)*exit*18:0),y+exit*9,height,4.3,(u-.5)*(8+exit*25),melting);
    }else{
      const len=(7+i%3*3)*(melting?1:q)*(1-exit);
      for(const side of [-1,1]){
        line(c,[[x,y],[x+side*len*.58,y-len*.32],[x+side*len,y-len*.87]],'#badde2',1.65);
        line(c,[[x+side*len*.58,y-len*.32],[x+side*len*.51,y-len*.84]],'#e6f2f1',1.05);
      }
    }
    if(melting && exit>0){
      oval(c,x,y+5+exit*1.4,1+exit*(royal?5:6),1+exit,'#6f99a7');
      curve(c,[x-3*exit,y+5],[x,y+4],[x+2*exit,y+5],'#cfe5de',.85);
      if(sign==='dethrone'){const dx=(u-.5)*exit*17;shard(c,x+dx,y+9+exit*4,5*Math.sin(Math.PI*exit),2.3,dx*.45,true);}
    }
  }
}
function fungi(c:Brush,t:number,sign:ClaimSign):void{
  const collapse=sign==='wither',recede=sign==='recede',crown=sign==='bloom';
  for(let i=0;i<7;i++){
    const a=i*2.399+.74,open=beat(t,.02+i*.03,.48+i*.03);
    const retreat=collapse||recede?beat(t,.18+i*.028,.78+i*.025):0;
    const reach=(collapse||recede?1-retreat:open)*(32+i%3*8);
    const x=Math.cos(a)*reach,y=Math.sin(a)*reach*.59+6;
    const elbow:Point=[x*.52+3*Math.sin(a),y*.38-2],col=collapse?'#b3a492':'#d3c2a7';
    curve(c,[0,5],elbow,[x,y],recede?'#aa917c':col,2.2);
    curve(c,elbow,[x*.72-1,y*.68],[x*.80+Math.sin(a)*7,y*.79-3],col,1);
    if(crown||collapse){
      const h=(9+i%3*4)*(collapse?1-retreat:open),tilt=(collapse?retreat*.9:Math.sin(t*5+i)*.10);
      c.save();c.translate(x,y);c.rotate(tilt);
      curve(c,[0,0],[-1,-h*.4],[1,-h],'#cbb9a5',2.4);
      oval(c,1,-h,Math.max(.1,h*.58),Math.max(.1,h*.31),collapse?'#8f756f':'#bd8589',-.12);
      curve(c,[1-h*.52,-h],[1,-h*.7],[1+h*.50,-h],'#ebc4b4',1);c.restore();
    }
    if(recede){
      const k=1-retreat;oval(c,x,y,3.8*k+.1,1.6*k+.1,'#a77e70');
      continue;
    }
    const puff=beat(t,.28+i*.041,.76+i*.027);c.save();c.globalAlpha*=Math.sin(Math.PI*puff);
    for(let j=0;j<3;j++)oval(c,x+Math.sin(i+j*4)*puff*9,y-4-puff*(9+j*4),1.4+j*.2,1.2,collapse?'#bd957d':'#e7c99d');
    c.restore();
  }
}
function trace(c:Brush,t:number,art:ClaimArt):void{
  const kind=CLAIM_SIGNS[art.sign].trace;
  for(let i=0;i<5;i++){
    const q=beat(t,.035+i*.088,.32+i*.088);
    if(!q)continue;
    c.save();c.globalAlpha*=q;const x=14+i*9,y=(i%2?2:-2)+2;
    if(kind==='paw')paw(c,x,y,.86);
    else if(kind==='wick'){oval(c,x,y,2.1,1.1,'#c6b287');flame(c,x,y-1,4.5+i%2,t);}
    else if(kind==='shade')curve(c,[x-3,y+2],[x,y-3],[x+4,y-2],'#b4a1bc',1.9);
    else if(kind==='rime'){if(art.sign==='thaw')oval(c,x,y,3.4,1.1,'#97c5d0');else shard(c,x,y,4+i%2,1.5,1);}
    else{curve(c,[x-6,y],[x,y-2],[x+3,y+1],'#cfb99f',1.2);oval(c,x+1,y-2,1.9,1.2,'#d9a192');}
    c.restore();
  }
}

// Body art shares materials with the moment it produces. Static pieces bake into
// the ordinary look sprite; only wick tips use the live part pass.
export function paintClaimProp(c: Brush, radius: number, form: string, seconds: number): void {
  c.save();c.scale(radius/16,radius/16);c.lineCap='round';c.lineJoin='round';
  if(form==='nest'){
    oval(c,0,1,16,11,'#514638');
    for(let i=0;i<13;i++){
      const a=i*2.399,x=Math.cos(a)*(7+i%3*2.4),y=Math.sin(a)*(5+i%4);
      oval(c,x,y,4.8,2.7,i%3===0?'#9d805c':'#78644b',a*.22);
      line(c,[[x-2,y],[x,y-.8],[x+1.5,y-.4]],'#b49773',.7);
    }
    for(const [x,y,s] of [[-7,3,.87],[4,1,1],[1,-6,.61]]){
      oval(c,x,y,4.4*s,2.9*s,'#302820',-.2);curve(c,[x-4*s,y],[x-1,y-5*s],[x+3*s,y-2*s],'#aa8d63',1.4);
      oval(c,x+1,y-.2,.6,.43,'#ce9c71');
    }
    for(let i=0;i<7;i++){
      const a=i*2.399,x=Math.cos(a)*13,y=Math.sin(a)*8;
      line(c,[[x-4,y+2],[x,y],[x+3,y-2.8]],i%2?'#a98c67':'#554434',1.15);
    }
  }else if(form==='heart'){
    // Overlapping shelf fungi expose their gills beneath a ridged, living core.
    for(let i=0;i<9;i++){
      const a=i*tau/9,x=Math.cos(a)*11,y=Math.sin(a)*9;
      curve(c,[0,0],[x*.8,y*.4],[x*1.55,y*1.35],'#9a815d',1.6);
      c.save();c.translate(x,y);c.rotate(a+.8);
      oval(c,0,0,6.6,3.6,'#6f5455');oval(c,0,-.9,6.1,3.2,'#cd9890');
      curve(c,[-5,.4],[-1,3.1],[4.9,.6],'#efd2b2',1);
      for(let j=-1;j<=1;j++)line(c,[[j*2,1],[j*2.6,2]],'#a7786b',.65);
      c.restore();
    }
    oval(c,0,0,9.2,8.5,'#714e58');
    for(let i=0;i<5;i++){const x=(i-2)*2.7;curve(c,[x*.55,-6.7],[x*1.7,.8],[x*.40,6.7],i%2?'#e0aa91':'#a57880',2.2);}
    oval(c,0,-1.1,2.9,2,'#c9d38c');
  }else{
    const lamps=[[-7,5,11],[6,3,14],[0,-2,19]];
    if(form==='wick'){for(const [x,y,h] of lamps)flame(c,x,y-h-1,4.4+.55*Math.sin(seconds*3+x),seconds*.16);}
    else{
      facet(c,[[-13,5],[-6,0],[10,0],[14,4],[12,8],[-9,10]],'#83715a','#4f473e');
      line(c,[[-11,6],[-7,8],[10,6]],'#c8ad7e',1.6);
      for(const [x,y,h] of lamps){
        oval(c,x,y,6,2.5,'#c1a67b');facet(c,[[x-3.7,y],[x-3.2,y-h],[x+3.2,y-h],[x+3.6,y]],'#dbbd86','#79654f');
        oval(c,x,y-h,3.2,1.4,'#f1d5a3');
        curve(c,[x-2.2,y-h],[x-.6,y-h+8],[x+1,y-h+3],'#f2d5a7',1.45);
        line(c,[[x,y-h],[x+.2,y-h-2]],'#55463e',1);
      }
    }
  }
  c.restore();
}

export function paintClaim(c:Brush,f:EffectVoiceFlash,t:number,art:ClaimArt):void{
  c.save();c.translate(f.pos.x,f.pos.y);c.scale(f.radius/50,f.radius/50);
  // A snuffed shrine inherits the already-visible wax at the death frame.
  const enter=art.sign==='snuff'&&!art.trace?1:beat(t,0,.10);
  c.globalAlpha*=enter*(1-beat(t,.73,1));c.lineCap='round';c.lineJoin='round';
  if(art.trace){c.rotate(f.facing??0);trace(c,t,art);}
  else{
    const family=CLAIM_SIGNS[art.sign].trace;
    if(family==='paw')tunnels(c,t,art.sign);
    else if(family==='rime')ice(c,t,art.sign);
    else if(family==='spore')fungi(c,t,art.sign);
    else candles(c,t,art.sign);
  }
  c.restore();
}
