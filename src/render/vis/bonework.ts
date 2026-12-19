import type { BoneOffering, BonePart, BoneworkArt } from '../../data/boneworkArt';
import type { EffectVoiceFlash } from './effectVoice';

type C=CanvasRenderingContext2D;
type P=[number,number];
const ink='#302933', bone='#e5ccaa', ivory='#fff0cb', shade='#a18b77', thread='#b1c8af',
  leather='#675049', brass='#d4a367', burgundy='#903f53', rose='#ef9f91';
function ease(t:number,a:number,b:number):number{
  const k=Math.max(0,Math.min(1,(t-a)/(b-a)));return k*k*(3-2*k);
}
function stroke(c:C,pts:P[],color:string,width=1.1):void{
  c.beginPath();c.moveTo(...pts[0]);for(let i=1;i<pts.length;i++)c.lineTo(...pts[i]);
  c.strokeStyle=color;c.lineWidth=width;c.stroke();
}
function plate(c:C,pts:P[],color:string,edge=ink):void{
  c.beginPath();c.moveTo(...pts[0]);for(let i=1;i<pts.length;i++)c.lineTo(...pts[i]);
  c.closePath();c.fillStyle=color;c.fill();c.strokeStyle=edge;c.lineWidth=1;c.stroke();
}
function oval(c:C,x:number,y:number,w:number,h:number,fill:string,a=0,edge=ink):void{
  c.beginPath();c.ellipse(x,y,w,h,a,0,2*Math.PI);c.fillStyle=fill;c.fill();
  if(edge){c.lineWidth=.9;c.strokeStyle=edge;c.stroke();}
}
function curve(c:C,start:P,b1:P,b2:P,end:P,color:string,width:number):void{
  c.beginPath();c.moveTo(...start);c.bezierCurveTo(...b1,...b2,...end);c.strokeStyle=color;c.lineWidth=width;c.stroke();
}
function joint(c:C,pts:P[]):void{
  stroke(c,pts,ink,3.9);stroke(c,pts,bone,2.3);
  oval(c,...pts[1],1.5,1.4,shade);
}
function eye(c:C,x:number,y:number,r:number,t:number):void{
  oval(c,x,y,r,r*.77,'#e9d39e');oval(c,x+.3*Math.sin(t),y,r*.47,r*.64,'#6fa5a1',0,'');
  oval(c,x+.3*Math.sin(t),y,.6,r*.47,ink,0,'');
}
const parts:Record<BonePart,(c:C,time:number)=>void>={
  heart(c,t){
    const pulse=Math.pow(Math.max(0,Math.sin(t*4)),5);c.scale(1+.07*pulse,1+.11*pulse);
    joint(c,[[-3,-3],[-4,-8],[-2,-10]]);stroke(c,[[1,-1],[3,-7],[6,-8]],rose,2.2);
    c.beginPath();c.moveTo(-7,-3);c.bezierCurveTo(-5,-10,0,-6,1,-4);c.bezierCurveTo(6,-9,10,-4,7,1);
    c.bezierCurveTo(5,6,1,8,-1,10);c.bezierCurveTo(-5,6,-9,0,-7,-3);c.fillStyle=burgundy;c.fill();c.strokeStyle=ink;c.lineWidth=1.3;c.stroke();
    stroke(c,[[-3,-4],[-1,-1],[-2,3],[0,7]],rose,1.2);
  },
  skull(c,t){
    oval(c,-.8,-2,7.7,6.8,bone,-.13);plate(c,[[0,0],[7,-1],[6,3],[4,4],[4,7],[-1,8],[-4,5],[-3,2]],bone);
    oval(c,-3,-1.5,2,1.7,ink);oval(c,3,-2,2.4,2,ink);oval(c,3,-2,1.1,.8,'#ef9c5c',0,'');
    stroke(c,[[-1,1],[0,3],[1,1]],leather,1.2);stroke(c,[[0,5],[0,7],[2,6]],shade);
    stroke(c,[[-4,-7],[-1,-6],[-2,-4]],'#8c695c');
  },
  ribs(c){
    joint(c,[[0,-8],[0,0],[1,9]]);
    for(const s of [-1,1])for(let i=0;i<4;i++){const y=-6+i*3.3,w=9-i*.65;
      curve(c,[0,y],[s*w,y-3],[s*(w+1),y+3],[s*2,y+4],ink,3.2);
      curve(c,[0,y],[s*w,y-3],[s*(w+1),y+3],[s*2,y+4],bone,1.9);}
  },
  claws(c){plate(c,[[-7,1],[-8,-4],[-4,-7],[2,-5],[5,0],[0,5],[-4,5]],leather);
    for(let i=0;i<3;i++){const x=-5+i*4;plate(c,[[x,-2+i],[x+2,-2+i],[x+4,3+i],[x+4,6+i],[x+1,9+i],[x+2,5+i]],bone);}},
  maw(c,t){const gape=.5+.5*Math.sin(t*2);
    for(const s of [-1,1]){c.save();c.scale(1,s);c.translate(0,-gape);
      plate(c,[[-9,0],[-7,-4],[-3,-6],[3,-6],[8,-3],[9,0],[5,-1],[-3,-2]],'#ac716d');
      for(let i=0;i<3;i++){const x=-6+5*i;plate(c,[[x,-3],[x+2.6,-3],[x+.5,.8+(i%2)]],ivory);}c.restore();}},
  legs(c,t){for(const s of [-1,1]){const shift=s*Math.sin(t*2)*1.1;
    joint(c,[[s*2,-8],[s*7,-3+shift],[s*3,4+shift]]);joint(c,[[s*3,4+shift],[s*4,8],[s*8,9]]);}},
  eyes(c,t){for(const [x,y,r] of [[-5,-1,3.7],[3,-5,4.2],[3,5,3.2]]){
    curve(c,[0,8],[x,6],[x-2,3],[x,y],burgundy,2.2);eye(c,x,y,r,t+x);}},
  spine(c){for(let i=0;i<6;i++){const x=Math.sin(i*.94)*3,y=-8+i*3.1;
    plate(c,[[x-2,y],[x-5,y-1],[x-3,y+1.6],[x,y+3],[x+4,y+1],[x+2,y]],bone);}},
  gut(c,t){oval(c,0,0,8,7,'#647451',.28);
    for(let i=0;i<3;i++){const y=-4+i*4;
      curve(c,[-6,y],[1,y-3],[8,y+1],[-1,y+1.8],ink,3.8);
      curve(c,[-6,y],[1,y-3],[8,y+1],[-1,y+1.8],'#b2bd72',2.5);}
    oval(c,4,-4,1.4+.25*Math.sin(t*4),1.5,'#e3d78f');},
  hide(c){plate(c,[[-8,-5],[-2,-8],[7,-4],[8,1],[4,8],[-3,5],[-7,7],[-5,1]],'#866b56');
    for(const [x,y] of [[-4,0],[0,-3],[3,2],[-2,4]])plate(c,[[x-1,y],[x+2,y+1],[x+1,y-5]],bone);
    stroke(c,[[-5,3],[-2,1],[1,3]],shade);},
  lung(c,t){const breath=.6+.4*Math.sin(t*2.6);
    for(const s of [-1,1]){c.save();c.scale(s*(.93+.08*breath),1);
      plate(c,[[1,-5],[4,-9],[6,-7],[9,1],[8,7],[4,8],[1,4]],'#97b4c1');
      stroke(c,[[0,-8],[2,-3],[6,3]],ivory,1.4);stroke(c,[[3,-1],[6,-2]],ivory,.85);c.restore();}
    stroke(c,[[0,-10],[0,-4]],bone,2);},
  trigger_hand(c){
    plate(c,[[-6,0],[-3,-2],[0,1],[2,-1],[6,2],[3,8],[-2,9],[-6,5]],'#9c755a');
    joint(c,[[-4,2],[-8,-2],[-8,-6]]);joint(c,[[-1,1],[-1,-7],[6,-8]]);
    joint(c,[[2,3],[5,-2],[8,-1]]);stroke(c,[[3,0],[6,-3],[9,-1],[7,3],[4,4]],brass,1.5);
  },
  powder_gut(c,t){
    oval(c,0,1,7.5,7,'#995e48',-.2);curve(c,[-4,-4],[-2,-1],[0,4],[5,5],brass,2);
    oval(c,1,-6,3.8,1.8,brass);stroke(c,[[2,-7],[4,-9],[7,-8]],bone,1.5);
    oval(c,7,-8,1.1+.2*Math.sin(t*5),1,'#ffa963',0,'');},
  chambered_eye(c,t){
    oval(c,0,0,8.5,8.5,brass);oval(c,0,0,6.6,6.6,'#534e55');
    for(let i=0;i<3;i++){const a=i*Math.PI*2/3+t*.23;eye(c,Math.cos(a)*3.6,Math.sin(a)*3.6,2.45,t);}
  },
  specimen(c){plate(c,[[-7,-4],[3,-7],[8,-1],[4,6],[-2,7],[-7,1]],leather);
    for(let i=-4;i<5;i+=3)stroke(c,[[i,-2],[i+1,2]],thread);}
};
export function specimen(c:C,id:BonePart,x:number,y:number,scale:number,angle:number,time:number):void{
  c.save();c.translate(x,y);c.rotate(angle);c.scale(scale,scale);(parts[id]??parts.specimen)(c,time);c.restore();
}
function linen(c:C,k:number):void{
  c.save();c.scale(1,Math.max(.05,k));
  plate(c,[[-14,-7],[-8,-9],[13,-7],[15,5],[8,8],[-12,6]],'#63675d');
  stroke(c,[[-11,4],[1,6],[11,4]],'#c2b6a1',.9);c.restore();
}
// Bonewright graves keep the same stone, rim and stitches through all three poses.
export function paintBoneGrave(c:C,at:{x:number;y:number},radius:number,spent:boolean,progress?:number):void{
  c.save();c.translate(at.x,at.y);c.scale(radius/14,radius/14);c.lineJoin='round';c.lineCap='round';
  const t=progress??1,open=spent?ease(t,.13,.48):0,bed=spent?ease(t,.55,.84):0;
  oval(c,0,3,15,5.5,'rgba(28,24,28,.60)',0,'');
  plate(c,[[-14,1],[-9,-4],[9,-4],[14,1],[8,6],[-8,6]],'#796f70');
  plate(c,[[-10,1],[-6,-2],[6,-2],[10,1],[6,4],[-7,4]],'#3c303b');
  for(const s of [-1,1]){
    c.save();c.scale(s,1);c.translate(1.7*open,0);c.rotate(.92*open);c.scale(1,1-.39*open);
    plate(c,[[0,-15],[3,-14.5],[6,-12],[8,-8],[8,1],[1,3],[1,-2],[-.6,-5],[1,-9]],'#95908c');
    stroke(c,[[2,-13],[5,-11],[6,-8],[6,0]],'#cbbda5',1);
    stroke(c,[[1,-7],[4,-8]],'#655e61',1.3);
    c.restore();
  }
  if(bed){c.globalAlpha*=bed;for(let j=0;j<4;j++)stroke(c,[[-6+4*j,-1],[-4+4*j,2]],thread,1.2);}
  c.restore();
}
export function paintRaisedOffering(c:C,p:BoneOffering,time:number):void{
  c.save();c.lineJoin='round';c.lineCap='round';
  specimen(c,p.art,p.pos.x,p.pos.y-2-10*ease(p.frac,0,.78),1,0,time);
  c.restore();
}
export function paintBoneOffering(c:C,p:BoneOffering,time:number,raised=p.frac>0):void{
  c.save();c.translate(p.pos.x,p.pos.y);c.lineJoin='round';c.lineCap='round';
  linen(c,1);if(!raised)specimen(c,p.art,0,-2,1,0,time);c.restore();
}
function kit(c:C,t:number,closing:boolean,r:number):void{
  const k=closing?1-ease(t,.20,.79):ease(t,.04,.5);
  c.translate(0,Math.max(13,Math.min(27,r*.66+7)));c.scale(1.18,1.18);
  linen(c,.20+.80*k);
  c.save();c.globalAlpha*=k;
  // A curved suture needle and its loose thread occupy one half of the opened wrap.
  curve(c,[-10,-3],[-15,-9],[-4,-10],[-4,0],ivory,1.5);
  curve(c,[-10,-3],[-9,2],[-2,-3],[0,4],thread,.9);
  for(const s of [-1,1]){c.save();c.translate(6,0);c.rotate(s*(.12+.25*k));
    oval(c,-1,-4,1.65,2.5,leather,0,brass);plate(c,[[-1,-1],[1,0],[3,7],[.2,4]],bone);c.restore();}
  c.restore();stroke(c,[[-13,5*k],[0,5*k+1],[13,4*k]],leather,2.3);
}
const mount:Record<BonePart,number>={
  skull:0,eyes:1,chambered_eye:7,ribs:0,heart:7,claws:2,trigger_hand:6,maw:4,legs:3,
  spine:5,gut:4,powder_gut:3,hide:6,lung:1,specimen:5
};
function assembly(c:C,ids:BonePart[],r:number,t:number,fall:boolean):void{
  const occupied=new Set<number>(),slots=Math.max(8,ids.length);
  ids.forEach((id,i)=>{
    let slot=mount[id]??0;while(occupied.has(slot))slot=(slot+1)%slots;occupied.add(slot);
    const a=-Math.PI/2+slot*Math.PI*2/slots,delay=.16*i/Math.max(1,ids.length-1);
    const k=ease(t,.04+delay,.52+delay),loose=fall?ease(t,.18+delay,.77+delay):1-k;
    const span=r*.70+loose*(fall?11+i%2*3:11);
    const x=Math.cos(a)*span,y=Math.sin(a)*span*(.72-(fall?.25*loose:0))-2+(fall?loose*7:0);
    const rootX=Math.cos(a)*r*.36,rootY=Math.sin(a)*r*(.30-(fall?.14*loose:0));
    c.save();if(!fall)c.globalAlpha*=ease(t,delay,.23+delay);
    // Pairs of stitches tighten over the tissue and slacken individually when the build falls.
    for(const s of [-1,1]){
      const endX=x-Math.cos(a)*3,endY=y-Math.sin(a)*3;
      curve(c,[rootX+s*2,rootY],[rootX+s*4,rootY-3+loose*8],[endX+s*5,endY+loose*8],[endX+s*2,endY],s<0?leather:thread,s<0?1.9:1.15);
    }
    specimen(c,id,x,y,Math.min(1.05,Math.max(.67,r/31))*(fall?1-.27*loose:1),Math.sin(a)*(.12+loose*(fall?.88:.48)),(t+(fall?1:0))*2.4+i);
    c.restore();
  });
}
export function paintSettledGrafts(c:C,ids:BonePart[],radius:number):void{
  c.save();c.lineJoin='round';c.lineCap='round';assembly(c,ids,radius,1,false);c.restore();
}
function drawGraft(c:C,f:EffectVoiceFlash,id:BonePart,t:number):void{
  const target=f.bonework?.target??f.pos,dx=target.x-f.pos.x,dy=target.y-f.pos.y;
  const travel=ease(t,.13,.60),lower=ease(t,.62,.89);
  const x=dx*travel,y=dy*travel-12+10*travel-12*Math.sin(travel*Math.PI)+4*lower;
  c.save();c.globalAlpha*=1-ease(t,0,.31);linen(c,1-ease(t,.03,.36));c.restore();
  c.save();c.globalAlpha*=ease(t,.10,.30)*(1-ease(t,.58,.78));
  curve(c,[dx,dy],[dx,dy-12],[x-3,y-13],[x,y],ink,2.2);
  curve(c,[dx,dy],[dx,dy-12],[x-3,y-13],[x,y],thread,1.1);c.restore();
  c.save();c.globalAlpha*=1-lower*.92;specimen(c,id,x,y,1-.25*lower,-.18*Math.sin(travel*Math.PI),t*2.2);c.restore();
  // The grave painter owns the slab, the opening and its settled stitching.
}
export function paintBonework(c:C,f:EffectVoiceFlash,t:number,art:BoneworkArt):void{
  const ids=f.bonework?.parts??[],beat=art.beat;
  c.save();c.translate(f.pos.x,f.pos.y);c.lineJoin='round';c.lineCap='round';
  const carried=beat==='graft'||beat==='stow'||beat==='fall';
  c.globalAlpha*=(carried?1:ease(t,0,.12))*(beat==='rise'?1:1-ease(t,.82,1));
  if(beat==='tools'||beat==='depart')kit(c,t,beat==='depart',f.radius);
  else if(beat==='graft')drawGraft(c,f,ids[0]??'specimen',t);
  else if(beat==='stow'){
    const closed=ease(t,.01,.84);linen(c,1-.88*closed);
    c.globalAlpha*=1-closed;specimen(c,ids[0]??'specimen',0,-2+4*closed,1-.5*closed,0,t);
  }else{
    if(beat==='rise')c.translate(-f.radius,0);
    assembly(c,ids,f.radius,t,beat==='fall');
  }
  c.restore();
}
