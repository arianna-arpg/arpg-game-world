import type { QuarryCut, SutureArt } from '../../data/sutureHuntArt';
import type { BonePart } from '../../data/boneworkArt';
import type { EffectVoiceFlash } from './effectVoice';
import { specimen } from './bonework';

type Brush=CanvasRenderingContext2D;
type Point=[number,number];
const ink='#352e36',bone='#e9d4af',ivory='#fff1c9',rust='#9a6553',brass='#d6a45d',
  steel='#91a5ad',linen='#d1c5a3',leather='#70554b',wine='#974651',silk='#e5a190',thread='#b6cead';
function ease(t:number,a:number,b:number):number{
  const v=Math.max(0,Math.min(1,(t-a)/(b-a)));return v*v*(3-2*v);
}
function line(c:Brush,p:Point[],color:string,width=1.25):void{
  c.beginPath();c.moveTo(...p[0]);for(let i=1;i<p.length;i++)c.lineTo(...p[i]);
  c.strokeStyle=color;c.lineWidth=width;c.stroke();
}
function plate(c:Brush,p:Point[],color:string,edge=ink):void{
  c.beginPath();c.moveTo(...p[0]);for(let i=1;i<p.length;i++)c.lineTo(...p[i]);
  c.closePath();c.fillStyle=color;c.fill();c.strokeStyle=edge;c.lineWidth=1;c.stroke();
}
function bead(c:Brush,x:number,y:number,w:number,h:number,color:string,rot=0,edge=ink):void{
  c.beginPath();c.ellipse(x,y,w,h,rot,0,Math.PI*2);c.fillStyle=color;c.fill();
  if(edge){c.strokeStyle=edge;c.lineWidth=.9;c.stroke();}
}
function curve(c:Brush,start:Point,a:Point,b:Point,end:Point,color:string,width=1.25):void{
  c.beginPath();c.moveTo(...start);c.bezierCurveTo(...a,...b,...end);c.strokeStyle=color;c.lineWidth=width;c.stroke();
}

// The paired bones, spools and bolts are the quarry's livery throughout the hunt.
type Engraver=(c:Brush,open:number)=>void;
const engrave:Record<QuarryCut,Engraver>={
  cage(c,k){
    plate(c,[[-2,6],[-1,-6],[1,-10],[2,-3],[2,6]],bone);
    for(const side of [-1,1])for(let i=0;i<3;i++){
      const y=3-3*i,w=side*(3+i*.9+(2+i)*k),tip=y-3-(4-i)*k;
      curve(c,[0,y],[w*.7,y+2],[w,tip+3],[w*.78,tip],ink,3.4);
      curve(c,[0,y],[w*.7,y+2],[w,tip+3],[w*.78,tip],i%2?bone:ivory,1.75);
    }
    plate(c,[[-3,4],[3,4],[2,7],[-2,7]],brass);
  },
  loom(c,k){
    const gap=2+4*k;
    for(const s of [-1,1]){
      plate(c,[[s*(gap-1),-7],[s*(gap+1),-7],[s*(gap+2),5],[s*gap,7]],brass);
      bead(c,s*gap,-4,2.7,2.2,wine);bead(c,s*(gap+.6),3,2.8,2.4,wine);
      line(c,[[s*(gap-1),-4],[s*(gap+1),-4]],silk,.8);
    }
    for(let i=0;i<3;i++)line(c,[[-gap,-4+i*2.8],[gap,-2+i*2.8]],silk,.95);
    plate(c,[[-6,4],[-2,-2],[7,-7],[3,-1]],bone);
    line(c,[[1,-1],[4,-4]],wine,1);
  },
  latch(c,k){
    plate(c,[[-6,-4],[-3,-8],[4,-8],[7,-4],[5,7],[-4,8]],'#54616a');
    plate(c,[[-4,-3],[-2,-6],[3,-6],[5,-3],[3,5],[-2,6]],steel);
    const slide=4*(1-k);
    plate(c,[[-7+slide,-1],[-5+slide,-3],[7+slide,-3],[6+slide,1],[-6+slide,2]],brass);
    bead(c,1,3,1.4,1.4,ink);line(c,[[1,3],[1,5]],ink,1.1);
  },
  stitch(c,k){
    curve(c,[-6,5],[-10,-4],[-3,-10],[5,-6],ivory,2);
    curve(c,[-6,5],[-2,4],[1,1],[5,2+2*k],thread);
  }
};
function token(c:Brush,cut:QuarryCut,x:number,y:number,scale:number,k:number):void{
  c.save();c.translate(x,y);c.scale(scale,scale);engrave[cut](c,k);c.restore();
}
function wrap(c:Brush,x:number,y:number,scale:number):void{
  c.save();c.translate(x,y);c.scale(scale,scale);
  plate(c,[[-7,-3],[-4,-5],[7,-3],[7,4],[2,5],[-7,3]],'#88907b');
  line(c,[[-3,-4],[-4,4]],brass,1.8);
  curve(c,[-1,-4],[0,-9],[5,-9],[4,-4],ivory,1.5);
  c.restore();
}
export function paintQuarryWarrant(c:Brush,cut:QuarryCut,radius:number,t:number):void{
  const fit=ease(t,.04,.48),tight=ease(t,.24,.64);
  c.save();c.lineCap='round';c.lineJoin='round';
  // Set the livery into the near shoulder, leaving the face and its facing visible.
  c.translate(-radius*.41,radius*.24);
  c.scale(Math.min(1.28,Math.max(.83,radius/21)),Math.min(1.28,Math.max(.83,radius/21)));
  c.globalAlpha*=ease(t,0,.20);
  curve(c,[-7,4],[-3,7+4*(1-tight)],[3,7],[8,2],leather,2.1);
  c.translate(-3*(1-fit),-5*(1-fit));c.rotate(-.33*(1-fit));
  token(c,cut,0,0,1,fit);
  c.restore();
}
function commission(c:Brush,cut:QuarryCut,t:number,empty:boolean):void{
  const open=ease(t,.03,.39)*(1-ease(t,.65,.92)),width=6+11*open;
  c.translate(2,18);
  plate(c,[[-width,-5],[-width+4,-8],[width,-6],[width,6],[width-4,8],[-width,6]],leather);
  plate(c,[[-width+2,-4],[width-2,-5],[width-2,4],[-width+2,5]],linen);
  for(const s of [-1,1])line(c,[[s*(width-3),-4],[s*(width-3),4]],brass,1.3);
  if(empty){
    for(let i=-1;i<=1;i++)bead(c,i*7*open,1,2.2,1.3,'#797365');
    const scan=ease(t,.21,.49)-ease(t,.5,.73);
    c.save();c.translate(-10+18*scan,0);c.rotate(-.42+.5*scan);
    curve(c,[1,3],[-2,1],[-3,-7],[1,-9],ivory,1.8);c.restore();
  }else{
    const fit=ease(t,.13,.54);
    token(c,cut,-5*(1-fit),-9*(1-fit),.86,fit);
    curve(c,[-width+2,3],[-9,9*(1-fit)],[-4,-1],[0,3],rust,1);
  }
}
function chart(c:Brush,cut:QuarryCut,t:number,bearing:number|undefined,home:boolean):void{
  const opened=ease(t,.01,.33),closed=ease(t,.79,1),k=opened*(1-closed),w=5+18*k,h=5+9*k;
  // Keep north at the top of this little chart. Destination, travel stitches and source share the same projection.
  plate(c,[[-w,-h+2],[-w*.4,-h-1],[0,-h+1],[w*.38,-h-1],[w,-h+1],[w-1,h],[w*.38,h-1],[-1,h+1],[-w*.45,h-1],[-w,h+1]],linen);
  c.save();c.globalAlpha*=ease(t,.15,.38)*(1-closed);
  line(c,[[-w*.4,-h+1],[-w*.41,h-1]],'#a59984',.8);line(c,[[w*.38,-h+1],[w*.34,h-1]],'#b0a18c',.85);
  // A stitched shoreline and a surveyor's north tick make the folded object legible
  // before the two larger pins settle. Keep ink well below the contrast of the pins.
  curve(c,[-w+2,-2],[-w*.76,-h*.8],[-w*.72,h*.62],[-w*.48,h*.70],'#b4aa91',.75);
  curve(c,[w*.12,-h+2],[w*.17,-h*.49],[w*.50,-h*.72],[w*.53,-h*.43],'#b4aa91',.75);
  line(c,[[w-5,-h+7],[w-4,-h+3],[w-3,-h+7]],'#837b69',.85);
  if(bearing===undefined){
    if(home)wrap(c,0,0,1);else token(c,cut,0,0,.9,1);
  }else{
    const dx=Math.cos(bearing)*12,dy=Math.sin(bearing)*9;
    for(let i=0;i<4;i++){const a=i/4,b=a+.11;
      line(c,[[dx*(2*a-1),dy*(2*a-1)],[dx*(2*b-1),dy*(2*b-1)]],rust,1.3);}
    const travel=ease(t,.28,.67);bead(c,dx*(2*travel-1),dy*(2*travel-1),1.45,1.45,ivory);
    if(home){token(c,cut,-dx,-dy,.55,1);wrap(c,dx,dy,1);}
    else{wrap(c,-dx,-dy,.63);token(c,cut,dx,dy,.94,1);}
  }
  c.restore();
}
function tracking(c:Brush,cut:QuarryCut,t:number,bearing:number):void{
  const lock=ease(t,.07,.46);
  c.save();c.rotate(bearing-.21*(1-lock));c.translate(-2*(1-lock),0);
  plate(c,[[-6,-2],[2,-3],[6,-2],[15,0],[5,2],[-6,3]],brass);
  line(c,[[2,-1],[12,0]],ivory,1.15);
  c.translate(-4,0);c.rotate(-bearing+.21*(1-lock));token(c,cut,0,0,.83,lock);c.restore();
}
function recovered(c:Brush,cut:QuarryCut,t:number,offers:BonePart[],radius:number):void{
  const n=offers.length,open=ease(t,.05,.42)*(1-ease(t,.76,.97));
  const w=7+open*(8+n*4);
  c.translate(4,radius*.63+9);c.lineJoin='round';
  plate(c,[[-w,-5],[-w+3,-8],[w-2,-7],[w,-5],[w,6],[w-4,8],[-w,6]],leather);
  plate(c,[[-w+2,-4],[w-2,-5],[w-2,4],[-w+2,5]],'#92977f');
  c.save();c.globalAlpha*=open;
  offers.forEach((id,i)=>{
    const x=(i-(n-1)/2)*13*open,k=ease(t,.16+i*.045,.49+i*.035);
    line(c,[[x-5,4],[x,5],[x+5,4]],linen,.95);
    specimen(c,id,x,-1-3*k,.67,0,t*2.4+i);
  });c.restore();
  const tie=ease(t,.70,.94);
  if(tie>0)line(c,[[-1,-6],[-2+tie,5]],brass,1.8*tie);
  token(c,cut,w-2,5,.42,1);
}
export function paintSutureHunt(c:Brush,f:EffectVoiceFlash,t:number,art:SutureArt):void{
  c.save();c.translate(f.pos.x,f.pos.y);c.lineJoin='round';c.lineCap='round';
  if(art.beat==='mark'){
    c.translate(-f.radius,0);paintQuarryWarrant(c,art.cut,f.radius,t);
  }else{
    c.globalAlpha*=ease(t,0,.13)*(1-ease(t,.83,1));
    if(art.beat==='issue'||art.beat==='empty')commission(c,art.cut,t,art.beat==='empty');
    if(art.beat==='chart'||art.beat==='home')chart(c,art.cut,t,f.chartBearing,art.beat==='home');
    if(art.beat==='trail')tracking(c,art.cut,t,f.chartBearing??0);
    if(art.beat==='claim')recovered(c,art.cut,t,f.bonework?.parts??[],f.radius);
  }
  c.restore();
}
