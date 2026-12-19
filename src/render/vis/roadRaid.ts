import type { RoadRaidArt, BrigandGesture, BrigandKit } from '../../data/roadRaidArt';
import type { EffectVoiceFlash } from './effectVoice';

type Brush = CanvasRenderingContext2D;
type Point = readonly [number, number];
const TAU = Math.PI * 2;
const leather='#644a3c', seam='#ead1a1', iron='#5b6567', edge='#2e292b', hemp='#c29b67';

function ease(t:number,lo:number,hi:number):number {
  const u=Math.max(0,Math.min(1,(t-lo)/(hi-lo)));
  return u*u*(3-2*u);
}
function line(c:Brush,points:readonly Point[],ink:string,width:number):void {
  c.beginPath();c.moveTo(...points[0]);
  for(let i=1;i<points.length;i++)c.lineTo(...points[i]);
  c.strokeStyle=ink;c.lineWidth=width;c.stroke();
}
function patch(c:Brush,points:readonly Point[],fill:string,stroke=edge):void {
  c.beginPath();c.moveTo(...points[0]);
  for(let i=1;i<points.length;i++)c.lineTo(...points[i]);
  c.closePath();c.fillStyle=fill;c.fill();c.strokeStyle=stroke;c.lineWidth=.9;c.stroke();
}
function oval(c:Brush,x:number,y:number,rx:number,ry:number,angle:number,color:string):void {
  c.beginPath();c.ellipse(x,y,rx,ry,angle,0,TAU);c.fillStyle=color;c.fill();
}

/** The pole has a fixed leather socket. Raising, bracing and slinging all pivot at that socket. */
function guidon(c:Brush,t:number,beat:BrigandGesture,tint:string):void {
  const lift=ease(t,.02,.35),finish=ease(t,.17,.67);
  const folded=beat==='leave'?finish:1-lift;
  const angle=beat==='close'?-.84-finish*.8:beat==='leave'?-.88-finish*1.12:-1.74+lift*.86;
  const wind=Math.sin(t*15)*1.5*(1-folded);
  c.save();c.translate(-7,6);c.rotate(angle);
  line(c,[[0,5],[0,-28]],edge,3.8);line(c,[[0,4],[0,-28]],'#b98d59',2);
  patch(c,[[-2,-26],[0,-32],[2,-26],[0,-23]],'#c8c2a2');
  const reach=7+19*(1-folded),tail=-20+wind;
  patch(c,[[0,-25],[-reach*.48,-24+wind*.5],[-reach-2,tail-3],
    [-reach*.65,-16+wind],[-reach-1,-8+wind],[-reach*.43,-10+wind*.5],[0,-11]],'#ad5140');
  patch(c,[[0,-24],[-reach*.32,-23],[-reach*.46,-12],[0,-12]],tint);
  line(c,[[-1,-24],[-reach*.51,-23+wind*.5],[-reach,-21+wind]],seam,1.3);
  if(folded<.7){
    line(c,[[-reach*.4,-22],[-reach*.6,-20],[-reach*.46,-19],[-reach*.66,-15]],'#ffe0a5',2.3);
  }
  if(beat==='leave'&&finish>.01){
    c.save();c.globalAlpha*=finish;
    for(const y of [-21,-16])line(c,[[-6,y-1],[-3,y+.7],[1,y]],'#e8bd83',1.55);
    c.restore();
  }
  for(const y of [-23,-15,0])line(c,[[-1.5,y],[1.4,y+.6]],'#e3c6a0',1.3);
  c.restore();
  patch(c,[[-10,3],[-3,1],[0,7],[-7,11]],leather);
  line(c,[[-9,5],[-4,3],[-2,6]],'#c49c6e',1);
}
/** Flaked steel, a rope eye and three recurved tines stay together as the hook leaves its coil. */
function hook(c:Brush,x:number,y:number,angle:number):void {
  c.save();c.translate(x,y);c.rotate(angle);
  c.beginPath();c.arc(0,0,2.05,0,TAU);c.strokeStyle=iron;c.lineWidth=1.8;c.stroke();
  line(c,[[0,-2],[0,-12]],'#34383b',3.7);line(c,[[0,-2],[0,-12]],'#b4b7ad',1.9);
  for(const side of [-1,1]){
    c.beginPath();c.moveTo(0,-9);c.bezierCurveTo(side*4,-15,side*8,-13,side*7,-6);
    c.lineTo(side*5,-9);c.quadraticCurveTo(side*6,-13,0,-7);
    c.fillStyle=iron;c.fill();c.strokeStyle='#d3d3bf';c.lineWidth=1;c.stroke();
  }
  line(c,[[0,-10],[2,-15],[4,-13]],'#d0ccba',1.3);c.restore();
}
function tackle(c:Brush,t:number,beat:BrigandGesture):void {
  const u=ease(t,.07,.63),out=beat==='close'?u:beat==='leave'?1-u:.32*ease(t,.03,.42);
  const tuck=beat==='leave'?u:0,shift=beat==='arrive'?4*(1-u):0;
  c.save();c.translate(-8,5+shift);
  patch(c,[[-6,-4],[3,-5],[7,-1],[6,6],[0,9],[-8,5]],leather);
  for(let i=0;i<3;i++){
    c.beginPath();c.ellipse(-1-i*.32,i*.8,7.5-i*.95,4.5-i*.45,-.4,0,TAU);
    c.strokeStyle='#563c30';c.lineWidth=2.6;c.stroke();c.strokeStyle=hemp;c.lineWidth=1.35;c.stroke();
  }
  if(beat==='leave'){
    c.beginPath();c.ellipse(-1,2,8.1,5,-.4,-Math.PI*.5,-Math.PI*.5+TAU*u);
    c.strokeStyle='#e2c79c';c.lineWidth=1.4;c.stroke();
  }
  const hx=8+out*17,hy=-1-out*8;
  c.beginPath();c.moveTo(2,4);c.bezierCurveTo(6,10+out*5,13+out*10,5,hx,hy);
  c.strokeStyle=edge;c.lineWidth=3.2;c.stroke();c.strokeStyle=hemp;c.lineWidth=1.8;c.stroke();
  c.save();c.translate(hx,hy);c.scale(1.18,1.18);hook(c,0,0,.65+out*1.04-tuck*.4);c.restore();
  line(c,[[-6,-4],[-3+2*tuck,4],[-4,8]],'#8c5f42',2.6);
  line(c,[[-6,-4],[-3+2*tuck,4]],seam,.85);c.restore();
}
/** The scarf stays tied at the cheek. Its bib rises over the mouth, while the ends stream away. */
function scarf(c:Brush,t:number,beat:BrigandGesture,tint:string):void {
  const u=ease(t,.07,.58),up=beat==='close'?u:beat==='leave'?1-u:.24*(1-u);
  const fall=beat==='leave'?u:0,air=Math.sin(t*14.4),wave=1.7+3.3*(beat==='close'?u:1-fall);
  c.save();c.translate(2,-1);
  for(const side of [-1,1]){
    const x=-15-(side<0?7:1)-up*5,y=side*4+6+air*wave+fall*3;
    patch(c,[[-3,0],[-9,side*2-1],[x*.66,y-4],[x-3,y-.7],[x,y+2],[x-2,y+5],[x*.64,y+2],[-7,6]],side<0?'#894136':'#bd5943');
    line(c,[[-8,3],[x*.67,y-1],[x,y+1.7]],'#d6b493',1.0);
  }
  const y=5-up*9,tip=15-up*6;
  patch(c,[[-8,y-3],[4,y-6],[12,y-2],[9,y+4],[2,tip],[-5,y+4]],'#b65c47');
  patch(c,[[4,y-4],[10,y-2],[8,y+2],[2,tip],[4,y+1]],tint);
  line(c,[[-5,y-2],[3,y-3],[8,y-1]],'#f1d8b4',1.5);
  line(c,[[-3,y+1],[2,tip-2],[5,y+3]],'#c99976',.9);
  oval(c,-5,1,2.7,2,-.4,'#ac7757');c.restore();
}
function sole(c:Brush,kit:BrigandKit):void {
  if(kit==='pennon'){
    patch(c,[[-4,-2.6],[1,-3],[4,-2],[4,2],[0,3],[-4,2]],'#997759','#54473b');
    for(const x of [-2,1.4])for(const y of [-1.1,1.1])oval(c,x,y,.66,.57,0,seam);
  }else if(kit==='grapnel'){
    oval(c,0,0,4,2.5,-.18,'#94765e');
    for(const x of [-2,.4,2.4])line(c,[[x-1,1.4],[x+.6,-1.7]],'#dec49a',1);
  }else{
    oval(c,-2.8,.3,1.35,1.3,0,'#a9876a');oval(c,1.3,-.2,3,1.8,-.22,'#c1a181');
    line(c,[[.1,-1.2],[2.8,-1.3]],'#e0c6a2',.85);
  }
}
export function paintRoadRaid(c:Brush,f:EffectVoiceFlash,t:number,art:RoadRaidArt):void {
  c.save();c.translate(f.pos.x,f.pos.y);c.lineJoin='round';c.lineCap='round';
  c.globalAlpha*=ease(t,0,.10)*(1-ease(t,.76,1));
  if(art.beat==='approach'||art.beat==='away'||art.beat==='rush'){
    c.rotate(f.facing??0);
    for(let i=0;i<4;i++){
      const step=art.beat==='away'?i:3-i;
      const ink=ease(t,.025+step*.065,.19+step*.065)*(1-ease(t,.54+step*.055,.79+step*.055));
      c.save();c.translate(1+i*7,(i%2?1:-1)*3.2);c.rotate(i%2?.19:-.18);
      c.globalAlpha*=ink;
      if(art.beat!=='away')c.rotate(Math.PI);
      if(art.beat==='rush')c.scale(1.15,1.18);
      sole(c,art.kit);c.restore();
    }
  }else{
    const scale=Math.max(.72,Math.min(1.5,f.radius/14));
    if(art.upright)c.translate(-3*Math.cos(f.facing??0),-2*Math.sin(f.facing??0));
    else c.rotate(f.facing??0);
    c.scale(scale,scale);
    if(art.kit==='pennon')guidon(c,t,art.beat,f.color);
    else if(art.kit==='grapnel')tackle(c,t,art.beat);
    else scarf(c,t,art.beat,f.color);
  }
  c.restore();
}
