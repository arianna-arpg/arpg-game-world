import { phaseAhead } from '../../world/daynight';
import type { CourtBeat } from '../../data/nightCourtArt';
import type { EffectVoiceFlash } from './effectVoice';

type C = CanvasRenderingContext2D;
type Point = [number,number];
const ink='#302331', velvet='#803449', fold='#56283e', hem='#ce8c8f', gilt='#d5b283', pearl='#f3ddc9', steel='#898698', frost='#b8d6e8';
function ease(t:number,a:number,b:number):number {
  const n=Math.max(0,Math.min(1,(t-a)/(b-a)));return n*n*(3-2*n);
}
function thread(c:C,a:Point,b:Point,color:string,width:number):void {
  c.beginPath();c.moveTo(...a);c.lineTo(...b);c.strokeStyle=color;c.lineWidth=width;c.stroke();
}
function cord(c:C,a:Point,k:Point,b:Point,color:string,width:number):void {
  c.beginPath();c.moveTo(...a);c.quadraticCurveTo(...k,...b);c.strokeStyle=color;c.lineWidth=width;c.stroke();
}
function patch(c:C,p:Point[],color:string,edge=ink):void {
  c.beginPath();c.moveTo(...p[0]);for(let i=1;i<p.length;i++)c.lineTo(...p[i]);c.closePath();
  c.fillStyle=color;c.fill();c.strokeStyle=edge;c.lineWidth=1;c.stroke();
}
function oval(c:C,x:number,y:number,rx:number,ry:number,col:string):void {
  c.beginPath();c.ellipse(x,y,Math.max(.02,rx),Math.max(.02,ry),0,0,2*Math.PI);c.fillStyle=col;c.fill();
}
function jewel(c:C,x:number,y:number,r:number,col:string):void {
  patch(c,[[x-r,y],[x,y-r*1.45],[x+r,y],[x,y+r*1.45]],col);
  thread(c,[x-r*.5,y],[x,y-r*.85],pearl,.85);
}
function wheel(c:C,x:number,y:number,r:number,turn:number,broken:number):void {
  c.save();c.translate(x,y);c.rotate(turn);c.lineWidth=2.2;
  for(let j=0;j<6;j++){
    const a=j*Math.PI/3,gap=broken*.14;
    const dx=Math.cos(a+.5)*broken*4,dy=Math.sin(a+.5)*broken*4;
    c.beginPath();c.arc(dx,dy,r,a+gap,a+Math.PI/3-gap);c.strokeStyle=gilt;c.stroke();
    thread(c,[dx*1.7,dy*1.7],[dx+r*Math.cos(a+.48),dy+r*Math.sin(a+.48)],'#956d5a',1.3);
  }
  oval(c,0,0,2,2,pearl);c.restore();
}
function flame(c:C,x:number,y:number,h:number,phase:number):void {
  if(h<=.05)return;
  const w=2+h*.20,s=Math.sin(phase)*w*.8;
  c.beginPath();c.moveTo(x,y);c.bezierCurveTo(x-w*2,y-3,x-w,y-h*.6,x+s,y-h);
  c.bezierCurveTo(x+s-w*.3,y-h*.57,x+w*2,y-h*.25,x,y);c.fillStyle='#dc7850';c.fill();
  oval(c,x,y-h*.28,w*.42,h*.23,'#ffe1a1');
}
function goblet(c:C,x:number,y:number,full:number):void {
  thread(c,[x,y-1],[x,y+3],gilt,1.3);thread(c,[x-2.8,y+3],[x+2.8,y+3],gilt,1.5);
  patch(c,[[x-4.3,y-6],[x+4.3,y-6],[x+3.2,y-1],[x,y+.5],[x-3.2,y-1]],'#403042','#b09b8b');
  if(full>0){
    const top=y-1-full*4;
    patch(c,[[x-2.5-full,top],[x+2.5+full,top],[x+2.2,y-1],[x,y],[x-2.2,y-1]],'#be455c','#8e3d54');
    oval(c,x,top,2.5+full,1.05,'#ff9a99');
  }
}
function coach(c:C,f:EffectVoiceFlash,t:number,held:boolean):void {
  const r=f.radius, opening=ease(t,.03,.48),ledger=f.courtCue;
  // The cabinet opens on the flank. Its rail puts the cups below the body and bars.
  const y=r+9+opening*2,x=-r*.18,spread=16+opening*7;
  for(const side of [-1,1])thread(c,[x+side*(spread-4),y-16],[x+side*spread,y+7],steel,1.8);
  for(const side of [-1,1]){
    const s=x+side*spread;
    thread(c,[s,y+3],[s+side*2,y-14],steel,2.5);
    patch(c,[[s,y-14],[s-side*(8-opening*4),y-13],[s-side*(4-opening*3),y-4],[s+side*2,y-1]],held?velvet:fold,hem);
    if(held){thread(c,[s+side*2,y-1],[s+side*2,y+5],gilt,1.3);jewel(c,s+side*2,y+5,1.8,gilt);}
    if(ledger?.warded)cord(c,[s+side*4,y-12],[s+side*8,y-20],[s-side*5,y-23],frost,1.65);
    else{thread(c,[s+side*2,y-14],[s+side*6,y-17],gilt,1.4);}
  }
  const slots=Math.max(1,Math.min(7,ledger?.capacity??3)), feds=(ledger?.fed??0)/Math.max(1,ledger?.capacity??3)*slots;
  thread(c,[x-spread,y+9],[x+spread,y+9],ink,3.3);thread(c,[x-spread,y+8],[x+spread,y+8],gilt,1.35);
  for(let i=0;i<slots;i++){
    const px=x+(i-(slots-1)/2)*Math.min(12.5,36/Math.max(1,slots-1));
    goblet(c,px,y+4,Math.max(0,Math.min(1,feds-i))*opening);
  }
  if(held)jewel(c,x-spread-3,y-16,3,'#bb4f68');
}
function standard(c:C,t:number,royal:boolean,r:number):void {
  const k=ease(t,.04,.60), h=(royal?r*1.3+18:31)*k, y=royal?r*.42:7;
  if(royal){
    for(const side of [-1,1]){
      const x=side*(r+20)*k;
      thread(c,[x,y],[x,y-h],steel,2.5);jewel(c,x,y-h-2,2.8,pearl);
      patch(c,[[x,y-h],[0,y-h+3],[side*7,y-h+11],[x-side*4,y-h+5],[x-side*2,y-3]],velvet,hem);
      patch(c,[[x,y-h],[0,y-h+2],[0,y-h+7],[x*.56,y-h+11],[x,y-h+5]],velvet,hem);
      cord(c,[x,y-h+4],[x*.55,y-h+15],[0,y-h+6],pearl,2.9);
      jewel(c,x*.54,y-h+11,1.9,gilt);
      for(let j=1;j<4;j++)oval(c,x*j*.22,y-h+5+Math.sin(j*.8)*3,.8,1.4,ink);
    }
  }else{
    thread(c,[-18,y],[-18,y-h-4],steel,3.1);jewel(c,-18,y-h-6,2.4,gilt);
    patch(c,[[-17,y-h],[-17+32*k,y-h+1],[-18+30*k,y-h+15],[-18+20*k,y-h+12],[-17,y-h+15]],velvet,hem);
    cord(c,[-17,y-h+3],[-6,y-h+9],[10,y-h+3],gilt,1.4);jewel(c,-4,y-h+8,3,gilt);
  }
}
function diadem(c:C,x:number,y:number,fracture:number):void{
  for(const side of [-1,1]){
    c.save();c.translate(x+side*fracture*9,y+fracture*4);c.rotate(side*fracture*.63);
    patch(c,[[0,2],[side*10,1],[side*14,-4],[side*16,-11],[side*9,-7],[side*7,-11],[side*4,-5],[0,-5]],gilt);
    jewel(c,side*4,-3,1.7,velvet);c.restore();
  }
}
function herald(c:C,f:EffectVoiceFlash,t:number,royal:boolean):void {
  const k=ease(t,.02,.8),a=f.facing??0,dx=Math.cos(a),dy=Math.sin(a);
  // The courier comes from the estate and banks back toward the same bearing.
  const d=f.radius+16+25*(1-k)+18*ease(t,.65,1),x=dx*d,y=dy*d-5-5*Math.sin(k*Math.PI);
  c.save();c.translate(x,y);c.scale((dx<0?-1:1)*(2*ease(t,.63,.81)-1),1);const flap=Math.sin(t*17);
  patch(c,[[0,1],[-5,-2],[-15,-6-6*flap],[-21,-14-5*flap],[-18,-2],[-11,-4],[-9,1],[-5,-1],[-3,4]],'#6d465a',steel);
  patch(c,[[1,-1],[2,-8-flap*4],[10,-16-flap*4],[18,-15-flap*5],[13,-9-flap*3],[12,-3],[8,-6],[6,0]],'#7b596d',steel);
  cord(c,[0,0],[-10,-9-4*flap],[-20,-13-5*flap],hem,1.1);
  patch(c,[[-6,1],[-4,-2],[0,-3],[1,-8],[4,-5],[7,-7],[6,-2],[8,0],[5,2],[0,4]],'#584657',steel);
  oval(c,5,-2,1,1,pearl);cord(c,[-1,3],[-2,9],[1,10],gilt,1);
  if(royal){c.save();c.translate(1,12);c.scale(.48,.48);diadem(c,0,0,0);c.restore();}
  else{thread(c,[1,8],[5,15],gilt,2);oval(c,1,8,2.5,2.1,gilt);thread(c,[5,15],[8,13],gilt,1.5);}
  c.restore();
}
function audience(c:C,f:EffectVoiceFlash,t:number,wounded:boolean):void {
  const k=ease(t,.01,.59),r=f.radius,y=r*.70;
  for(const side of [-1,1]){
    const x=side*(r*.85+10),d=(wounded&&side<0?.45:1)*k;
    patch(c,[[side*r*.62,0],[x,y*.25],[x+side*7,y+12*d],[x+side*1,y+(wounded?5:10)*d],[x-side*4,y+13*d],[side*r*.57,y*.55]],velvet,hem);
    cord(c,[side*r*.76,1],[x+side*3,y*.5],[x+side*3,y+7*d],gilt,1.2);
    if(wounded&&side<0){thread(c,[x-4,y+4],[x-8,y+10+2*k],pearl,1.2);oval(c,x-7,y+13,1.6,1.5,pearl);}
    else jewel(c,x+side*3,y+8*d,2.1,pearl);
  }
}
function remains(c:C,f:EffectVoiceFlash,t:number,beat:'burn'|'release'|'reknit'|'downfall'):void {
  const r=f.radius,k=ease(t,.06,.78),x=-r-8-k*6,y=9;
  if(beat==='downfall'){
    diadem(c,x,y-5-9*Math.sin(k*Math.PI),k);
    for(const side of [-1,1])for(let i=0;i<5;i++){
      const n=ease(t,.08+i*.045,.55+i*.06),xx=side*(r+4+i*3+n*9),yy=10+i*.9+n*(i%2?4:8);
      if(i<4)thread(c,[xx,yy],[xx+side*(3-2*n),yy+1],hem,1);
      oval(c,xx,yy-5*Math.sin(n*Math.PI),2.1,1.8,pearl);
    }
  }else if(beat==='reknit'){
    oval(c,x,y+10,16,2.4,'#332931');
    for(const side of [-1,1]){
      const xx=x+side*(13-8*k), yy=y-8-(2+side)*(1-k);
      thread(c,[xx-side*2,yy],[xx+side*13,yy-4+3*k],'#957d72',2.8);
      patch(c,[[xx-side*5,yy-16],[xx+side*7,yy-15],[xx+side*5,yy-2],[xx+side*2,yy-5],[xx-side*4,yy-2]],velvet,hem);
      cord(c,[xx+side*4,yy-15],[xx+side*1,yy-10],[xx+side*2,yy-5],hem,.9);
    }
    wheel(c,x-4,y,10,-.3+k*.6,1-k);
    for(let i=0;i<4;i++){const n=ease(t,.06+i*.1,.32+i*.1);
      cord(c,[x-6,y-24+i*2.8],[x,y-31+i*2.8+10*n],[x-6+12*n,y-22+i*2.8],frost,1.6);}
    const light=ease(t,.48,.72);
    if(light>0){const lx=x+14,ly=y-14;
      thread(c,[lx,y-20],[lx,ly-3],gilt,1.2);
      c.save();c.globalAlpha*=light;jewel(c,lx,ly,3.7,'#96cede');oval(c,lx,ly,1.3,2.2,'#ecf5ef');c.restore();}
  }else{
    oval(c,x,y+12,16+k*3,2.4,'#392e31');
    thread(c,[x-14,y+7],[x+12,y+2+k*5],'#866857',2.6);
    wheel(c,x,y+3,10,k*.65,k*.87);
    for(let i=0;i<4;i++){const n=ease(t,i*.08,.65+i*.06);oval(c,x+(i-1.5)*5+2*n,y-5-n*(9+i*2),1.4-n*.6,1.1-n*.4,'#96786b');}
    for(let i=-1;i<=1;i++)flame(c,x+i*6,y-1, (12+(1-Math.abs(i))*9)*ease(t,.05,.45)*(1-ease(t,.54,.96)),t*16+i);
    if(beat==='release')for(const side of [-1,1]){
      const xx=side*(r+10),yy=y+5;
      c.save();c.translate(xx,yy);c.rotate(side*k*1.12);
      thread(c,[0,0],[0,-21],steel,2.7);
      patch(c,[[0,-21],[side*11,-19],[side*9,-11],[0,-14]],velvet,hem);c.restore();
    }
  }
}
/** The parked coach keeps its lamp chains after the arrival cabinet closes. */
export function paintCoachWard(c:C,r:number,time:number):void {
  const fade=.8, clock=phaseAhead(time-fade),from=clock.phase==='dusk'||clock.phase==='night',
    to=clock.next==='dusk'||clock.next==='night';
  const k=clock.endsIn<fade?ease(fade-clock.endsIn,0,fade):0;
  const strength=Number(from)+(Number(to)-Number(from))*k;
  if(strength<=.001)return;
  c.save();c.globalAlpha*=strength;c.lineCap='round';
  for(const side of [-1,1]){
    const y=side*r*.72;
    cord(c,[-r*.86,y],[0,y+side*r*.39*strength],[r*.62,y],ink,3.4);
    cord(c,[-r*.86,y],[0,y+side*r*.39*strength],[r*.62,y],frost,1.6);
    jewel(c,r*.62,y,2.4,'#8fc1d8');
    for(let j=0;j<3;j++)oval(c,r*(j*.30-.49),y+side*r*.17*strength,1.6,1.55,pearl);
  }
  c.restore();
}
export function paintNightCourt(c:C,f:EffectVoiceFlash,t:number,beat:CourtBeat):void {
  c.save();c.translate(f.pos.x,f.pos.y);c.lineCap='round';c.lineJoin='round';
  c.globalAlpha*=ease(t,0,.10)*(1-ease(t,.75,1));
  if(beat==='coach'||beat==='estate')coach(c,f,t,beat==='estate');
  else if(beat==='claim'||beat==='accession')standard(c,t,beat==='accession',f.radius);
  else if(beat==='claimHerald'||beat==='royalHerald')herald(c,f,t,beat==='royalHerald');
  else if(beat==='wounded'||beat==='audience')audience(c,f,t,beat==='wounded');
  else remains(c,f,t,beat);
  c.restore();
}
