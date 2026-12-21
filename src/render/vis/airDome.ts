import type { GridWalkField } from '../../world/gridWalk';
import type { ArenaDisc } from '../../world/arenaFloor';
import type { GrantedPocket } from '../../engine/fieldgrants';
import { hash01 } from './color';

type Brush = CanvasRenderingContext2D;
type Shell = { lip: Path2D; light: Path2D; x:number; y:number; w:number; h:number };
const TAU = Math.PI * 2;
const masks = new WeakMap<Shell[],Path2D>();
const banks = new WeakMap<GridWalkField, {version:number; shells:Shell[]}>();

// Follow the exposed sides of the actual breathable cells clockwise.
// Internal edges vanish where refuges meet. Keep holes around a dais or fissure.
// The path is cached until the simulation changes the floor (including shrink).
export function airBanks(grid:GridWalkField): Shell[] {
  const cached = banks.get(grid);
  if (cached?.version === grid.version) return cached.shells;
  const s=grid.cell, stride=grid.cols+1;
  const air=(i:number,j:number)=>i>=0&&j>=0&&i<grid.cols&&j<grid.rows&&
    grid.regionAt((i+.5)*s,(j+.5)*s)==='air_pocket';
  const edges=new Set<number>(), steps=[1,stride,-1,-stride];
  for(let j=0;j<grid.rows;j++)for(let i=0;i<grid.cols;i++)if(air(i,j)){
    const k=j*stride+i;
    if(!air(i,j-1)) edges.add(k*4);
    if(!air(i+1,j)) edges.add((k+1)*4+1);
    if(!air(i,j+1)) edges.add((k+1+stride)*4+2);
    if(!air(i-1,j)) edges.add((k+stride)*4+3);
  }
  const shells:Shell[]=[];
  while(edges.size){
    const first=edges.values().next().value!;
    let edge=first, minX=Infinity,minY=Infinity,maxX=-Infinity,maxY=-Infinity;
    const points:{x:number;y:number}[]=[];
    do {
      edges.delete(edge);
      const k=edge>>2, d=edge&3, x=k%stride*s, y=Math.floor(k/stride)*s;
      points.push({x,y});
      minX=Math.min(x,minX); maxX=Math.max(x,maxX); minY=Math.min(y,minY); maxY=Math.max(y,maxY);
      const next=(k+steps[d])*4;
      // At a diagonal corner turn right to keep the safe islands separate.
      edge=next+((d+1)&3);
      if(edge!==first&&!edges.has(edge)) edge=next+d;
      if(edge!==first&&!edges.has(edge)) edge=next+((d+3)&3);
    } while(edge!==first&&edges.has(edge));
    const lip=new Path2D(), light=new Path2D(), n=points.length;
    const smooth=points.map((q,i)=>{
      const a=points[(i+n-1)%n], b=points[(i+1)%n];
      return {x:(a.x+q.x*2+b.x)/4,y:(a.y+q.y*2+b.y)/4};
    });
    for(let i=0;i<n;i++){
      const a=smooth[(i+n-1)%n],q=smooth[i],b=smooth[(i+1)%n];
      const x=(a.x+q.x)/2,y=(a.y+q.y)/2,u=(q.x+b.x)/2,v=(q.y+b.y)/2;
      if(!i)lip.moveTo(x,y);
      lip.quadraticCurveTo(q.x,q.y,u,v);
      if(u-x-(v-y)*.74>s*.49){
        light.moveTo(x,y);light.quadraticCurveTo(q.x,q.y,u,v);
      }
    }
    lip.closePath();
    const w=maxX-minX,h=maxY-minY;
    shells.push({lip,light,x:minX+w/2,y:minY+h/2,w,h});
  }
  banks.set(grid,{version:grid.version,shells});
  return shells;
}

function pearl(c:Brush,x:number,y:number,r:number,opacity:number){
  c.globalAlpha=opacity;
  c.beginPath();c.arc(x,y,r,0,TAU);
  c.fillStyle='#b5f6ff21';c.fill();
  c.strokeStyle='#83dfeb';c.lineWidth=.8;c.stroke();
  c.beginPath();c.arc(x,y,r*.78,3.67,4.93);c.lineWidth=1.4;c.strokeStyle='#f3fff4';c.stroke();
  c.beginPath();c.arc(x+r*.49,y+r*.51,r*.15,0,TAU);c.fillStyle='#92e5ec';c.fill();
}

function dome(c:Brush,p:Shell,time:number,inside:boolean,tint:string,masked=false){
  const {x,y,w,h,lip,light}=p;
  const seed=x*13+y*5, phase=time*1.63+seed, beat=Math.sin(phase);
  const r=Math.min(w,h)/2;
  c.save();
  c.lineJoin=c.lineCap='round';
  const fill=c.createLinearGradient(x-w*.18,y-h*.5,x+w*.18,y+h*.5);
  fill.addColorStop(0,'#d2ffea9e');fill.addColorStop(.28,'#4de4cd50');
  fill.addColorStop(.64,'#16537f3e');fill.addColorStop(.92,'#2284ac74');fill.addColorStop(1,'#81ead591');
  c.strokeStyle='#062d455c';c.lineWidth=7;c.stroke(lip);
  c.strokeStyle=tint;c.globalAlpha=.18+.04*beat;c.lineWidth=12+beat*1.5;c.stroke(lip);
  c.globalAlpha=inside?1:.87;c.fillStyle=fill;c.fill(lip);
  c.strokeStyle='#89f2dc';c.lineWidth=1.36;c.stroke(lip);
  c.strokeStyle='#ddfff4';c.lineWidth=2.4+.24*beat;c.stroke(light);
  if(!masked)c.clip(lip);
  const film=c.createRadialGradient(x,y,r*.59,x,y,r*1.06);
  film.addColorStop(0,'#99f8d800');film.addColorStop(.78,'#72e7e844');film.addColorStop(1,'#c2fff29e');
  c.fillStyle=film;c.fill(lip);
  c.strokeStyle='#d4fff0';c.globalAlpha=.29;c.lineWidth=8;c.stroke(light);
  // Reflections ride the glass. The outer line stays put at the breath boundary.
  c.translate(x,y);c.scale(w*.5,h*.5);
  const glint=(u:number,v:number,a:number,b:number,angle:number,alpha:number)=>{
    c.globalAlpha=alpha;c.fillStyle='#efffe9';c.beginPath();c.ellipse(u,v,a,b,angle,0,TAU);c.fill();
  };
  glint(-.41+.025*beat,-.7,.125+.041*Math.cos(seed),.035+.007*beat,-.48,.86);
  glint(-.618,-.549,.049,.033,-.68,.72);
  glint(.31,.79,.127,.018,-.37,.51);
  c.scale(2/w,2/h);
  // Streams of little rising, hollow globes make the large refuge legible
  // against the dim, thin current strokes in the open water.
  for(let i=0;i<Math.min(19,5+Math.ceil(w/30));i++){
    const a=hash01(i,3,seed),b=hash01(i,8,seed);
    const f=(time*(.102+.12*a)+b)%1;
    const u=(hash01(i,17,seed)-.5)*w*.76+Math.sin(phase*.88+i*3+f*5)*4;
    const v=h*(.41-f*.82);
    if(inside&&Math.hypot(u,v)<18)continue;
    pearl(c,u,v,2.1+4.5*a*a,(inside ? .97 : .77)*Math.sin(Math.PI*f)**.55);
  }
  c.restore();
}

export function drawAirDomes(c:Brush,grid:GridWalkField|null,discs:readonly ArenaDisc[],
  gifts:readonly GrantedPocket[],player:{x:number;y:number},time:number,
  left:number,top:number,width:number,height:number):void{
  const visible=(x:number,y:number,w:number,h:number)=>x+w>=left&&x-w<=left+width&&y+h>=top&&y-h<=top+height;
  const natural=discs.some(p=>p.surface!=='breathingFold');
  if(grid && natural){
    const shells=airBanks(grid);
    let mask=masks.get(shells);
    if(!mask){
      mask=new Path2D();
      for(const s of shells)mask.addPath(s.lip);
      masks.set(shells,mask);
    }
    const inside=grid.regionAt(player.x,player.y)==='air_pocket';
    c.save();c.clip(mask,'evenodd');
    for(const s of shells){
      if(!visible(s.x,s.y,s.w/2+10,s.h/2+10))continue;
      dome(c,s,time,inside&&Math.abs(player.x-s.x)<=s.w/2&&Math.abs(player.y-s.y)<=s.h/2, '#71f9de',true);
    }
    c.restore();
  }
  // Item-granted air is a true disc, independent of the walk field.
  const draw=(p:ArenaDisc,color:string)=>{
    const {x,y,r}=p;
    if(p.surface==='breathingFold'||r<=0||!visible(x,y,r+10,r+10))return;
    const lip=new Path2D(),light=new Path2D();
    lip.arc(x,y,r,0,TAU);light.arc(x,y,r,3.36,4.97);
    dome(c,{x,y,w:r*2,h:r*2,lip,light},time,Math.hypot(player.x-x,player.y-y)<=r,color);
  };
  if(!grid)for(const p of discs)draw(p,'#71f9de');
  for(const p of gifts)draw(p,p.color);
}
