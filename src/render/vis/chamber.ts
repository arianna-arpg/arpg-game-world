import type { ChamberArt, ChamberForm } from '../../data/chamberArt';
import type { WarHouse } from '../../data/warFallArt';
import type { EffectVoiceFlash } from './effectVoice';

type Brush=CanvasRenderingContext2D;
type Point=[number,number];
const ink='#332631', steel='#869097', bone='#edceaa', dark='#534349', brass='#d09b5d', ember='#ffc574';
function ease(t:number,a:number,b:number):number {
  const x=Math.max(0,Math.min(1,(t-a)/(b-a)));return x*x*(3-2*x);
}
function path(c:Brush,pts:Point[]):void {
  c.beginPath();c.moveTo(...pts[0]);for(let i=1;i<pts.length;i++)c.lineTo(...pts[i]);
}
function plate(c:Brush,pts:Point[],fill:string,edge=ink):void {
  path(c,pts);c.closePath();c.fillStyle=fill;c.fill();c.strokeStyle=edge;c.lineWidth=1;c.stroke();
}
function stroke(c:Brush,pts:Point[],col:string,w=1.1):void {
  path(c,pts);c.strokeStyle=col;c.lineWidth=w;c.stroke();
}
function bead(c:Brush,x:number,y:number,rx:number,ry:number,col:string,angle=0):void {
  c.beginPath();c.ellipse(x,y,rx,ry,angle,0,Math.PI*2);c.fillStyle=col;c.fill();
}
function loop(c:Brush,x:number,y:number,rx:number,ry:number,col:string,angle=0):void {
  c.beginPath();c.ellipse(x,y,rx,ry,angle,0,Math.PI*2);c.strokeStyle=col;c.lineWidth=1.6;c.stroke();
}

// Each piece is drawn around its root. Opening lifts the moving part away from the joint.
type Piece=(c:Brush,k:number,t:number,color:string)=>void;
const pieces:Record<ChamberForm,Piece>={
  steppe(c,k,t,color){
    c.rotate(-.58*k);
    plate(c,[[-1,4],[-1,-15],[1,-21],[2,-14],[2,4]],brass);
    const fly=4+9*k,flutter=Math.sin(t*10)*k;
    plate(c,[[2,-15],[fly,-13+flutter],[fly-2,-10],[fly+1,-8+flutter],[5,-10],[2,-9]],color);
    stroke(c,[[3,-14],[fly-2,-12+flutter]],ember);
    plate(c,[[-3,2],[-2,-2],[3,-3],[4,2],[1,5]],dark);
  },
  foundry(c,k){
    const top=-4-10*k;
    plate(c,[[-3,3],[0,top-2],[11,top],[13,2],[9,5]],'#633e36');
    for(let i=0;i<4;i++){const y=top+(2-top)*i/4;stroke(c,[[0,y],[6,y+1.5],[11,y+.7]],i%2?brass:'#c67853',1.45);}
    plate(c,[[-3,top],[0,top-3],[12,top-1],[13,top+1],[1,top+1]],steel);
    plate(c,[[-4,1],[12,1],[15,3],[11,5],[-4,4]],'#7c6661');
    bead(c,0,2.4,1.4,1.4,bone);
  },
  river(c,k,t){
    const lift=8*k;
    plate(c,[[-3,4],[-3,-6],[1,-11],[5,-8],[6,3]],'#575459');
    plate(c,[[6,3],[7,-5],[11,-9],[15,-7],[14,5]],'#48404a');
    c.save();c.translate(0,-lift);
    plate(c,[[0,-3],[2,-8],[9,-6],[11,-2],[8,0],[2,-1]],'#806054');
    stroke(c,[[2,-7],[8,-5],[10,-3]],'#d79365');c.restore();
    if(k>.02){c.save();c.globalAlpha*=k;
      for(let j=0;j<2;j++){let x=4+j*3;stroke(c,[[x,-4-lift],[x+.7,-2],[x+1+Math.sin(9*t+j),4]],j?ember:'#ec713b',1.55);}
      c.restore();}
  },
  sanctum(c,k,t,color){
    const h=5+9*k;
    plate(c,[[-3,4],[-2,-h],[0,-h-2],[3,-h+1],[3,3]],'#bca494');
    stroke(c,[[1,-h],[1,-h+3],[2,-h+5]],'#ffe1ba');
    if(k>.04){c.save();c.globalAlpha*=k;plate(c,[[-2,-h-1],[-1,-h-5],[1+Math.sin(t*11),-h-9],[3,-h-4],[2,-h-1]],ember,'#995740');c.restore();}
    plate(c,[[-5,2],[5,2],[7,5],[0,7],[-6,5]],brass);
    bead(c,3,3,3.5,2.6,color);stroke(c,[[2,2],[4,3],[2.7,4]],bone,.8);
  },
  cleft(c,k){
    for(let j=2;j>=0;j--){
      c.save();c.translate(3*j,2-j*1.8);c.rotate((j*.22+.16)*k);
      const h=(15-j*3)*(.3+.7*k);
      plate(c,[[-2,3],[-4,-1],[-3,-h*.55],[2,-h],[5,-h-1],[2,-h*.53],[2,1]],j===0?'#c2afcf':'#90849e');
      stroke(c,[[-2,0],[-1,-h*.47],[2,-h+1]],'#f0dae6',.9);c.restore();
    }
    plate(c,[[-5,2],[1,0],[10,-2],[12,2],[6,5],[-2,6]],'#59485f');
  },
  prism(c,k,t,color){
    for(let j=1;j>=0;j--){
      c.save();c.translate(j*7,-j*1.8);c.rotate(.22+j*.37-.22*k);
      const h=(j?12:19)*(.42+.58*k);
      plate(c,[[-5,0],[-4,-h*.62],[1,-h],[5,-h*.61],[4,-1],[0,4]],j?'#638192':color);
      plate(c,[[1,-h],[5,-h*.61],[4,-1],[0,4],[1,-h*.57]],'#8eacbb');
      stroke(c,[[-4,-h*.62],[1,-h],[1,-h*.57],[0,2]],'#e6f5ed',1);
      c.restore();
    }
  },
  slag(c,k){
    for(let j=0;j<3;j++){
      c.save();c.translate(j*4,.7*j);c.rotate(k*(.21+j*.11));
      const h=(14-j*2)*(.43+.57*k);
      plate(c,[[-4,4],[-5,-h*.45],[-2,-h],[2,-h-2],[4,-h*.5],[3,3]],j===0?'#483b42':'#695058');
      stroke(c,[[-2,2],[0,-h*.37],[-1,-h*.49],[1,-h*.85]],k>.32?'#ffae69':'#974d44',1.5);
      stroke(c,[[-4,-h*.46],[-2,-h],[2,-h-2]],'#bda196',.8);c.restore();
    }
  },
  scar(c,k,t,color){
    plate(c,[[-4,4],[-3,-2],[-5,-6-6*k],[0,-4],[3,-9*k],[5,0],[2,5]],'#66535e');
    stroke(c,[[-3,-5-4*k],[0,-1],[1,2],[4,0]],color,1.6);
  }
};

// The marshal wears the same house tools that identify its lord in the overworld.
type Badge=(c:Brush)=>void;
const badges:Record<WarHouse,Badge>={
  pyre(c){plate(c,[[-5,2],[-4,-4],[-2,-2],[1,-9],[3,-6],[3,-2],[5,-4],[5,2],[1,5]],'#ed8b47');stroke(c,[[-1,2],[1,-3],[2,1]],'#ffe3a1',2);},
  chain(c){loop(c,-2,-2,2.5,4,steel,-.65);loop(c,2,2,2.5,4,bone,-.65);},
  carrion(c){plate(c,[[-6,-3],[-2,-5],[3,-4],[6,-1],[8,3],[3,1],[1,4],[-3,4],[-5,1]],bone);bead(c,0,-1,1.5,1.3,ink);},
  door(c){loop(c,-3,-2,2.6,3,brass);stroke(c,[[-1,0],[5,4],[7,1.5],[5,1],[6,0]],bone,2);},
  edict(c){plate(c,[[-6,-4],[-1,-3],[0,-2],[1,-4],[6,-5],[6,3],[1,4],[0,5],[-5,3]],bone);stroke(c,[[0,-2],[0,4]],'#996744');},
  hush(c){plate(c,[[-5,2],[-3,-1],[-3,-4],[0,-6],[3,-4],[3,-1],[5,2]],steel);bead(c,0,3.6,1.4,1.4,bone);stroke(c,[[-5,-4],[5,3]],'#c69fb5',1.5);},
  siege(c){plate(c,[[-5,4],[-2,-2],[-4,-3],[-1,-6],[5,-2],[4,0],[1,0],[-2,5]],brass);stroke(c,[[-4,4],[1,-2]],bone,1);},
  tithe(c){plate(c,[[-6,-5],[6,-5],[6,5],[-6,5]],dark,brass);for(const y of [-2,2]){stroke(c,[[-5,y],[5,y]],brass,.8);for(let j=0;j<3;j++)bead(c,j*2.4-2+y*.5,y,.95,1.5,bone);}},
  banner(c){plate(c,[[-3,-5],[5,-4],[4,0],[0,1],[-3,0]],brass);stroke(c,[[-3,-6],[-3,5]],bone,1.4);}
};
function clasp(c:Brush,house:WarHouse,color:string,t:number):void{
  const hang=ease(t,.12,.47);
  c.save();c.globalAlpha*=hang;c.translate(0,2-4*(1-hang));
  plate(c,[[-8,-4],[-4,-7],[5,-7],[8,-3],[6,4],[0,8],[-6,4]],'#48363b',color);
  badges[house](c);c.restore();
}
// Residue settles into the chamber floor as the two halves withdraw.
function aftermath(c:Brush,form:ChamberForm,t:number,k:number,color:string):void{
  const settle=ease(t,.17,.79),shown=ease(t,.08,.37);
  c.save();c.globalAlpha*=shown;
  for(const side of [-1,1]){
    c.save();c.scale(side,1);
    if(form==='sanctum'){
      bead(c,6+4*k,3,2+8*settle,1+1.9*settle,'#a3615d');
      bead(c,8+3*k,2,1.5+4*settle,.85+settle,'#e7bf90');
      if(t<.78){c.save();c.globalAlpha*=Math.sin(Math.PI*ease(t,.38,.78));
        c.beginPath();c.moveTo(4+12*k,-3);c.bezierCurveTo(8+12*k,-7,1+12*k,-13,6+12*k,-18);
        c.strokeStyle='#d5c5b1';c.lineWidth=1.2;c.stroke();c.restore();}
    }else if(form==='river'||form==='foundry'){
      for(let j=0;j<3;j++){
        const drift=ease(t,.22+.07*j,.83);
        c.save();c.globalAlpha*=Math.sin(Math.PI*drift)*.64;
        const x=5+5*j+(form==='foundry'?10:4)*drift,y=2-(form==='river'?17:9)*drift;
        bead(c,x,y,1.1+2.7*drift,1+1.4*drift,form==='river'?'#d8c6ab':'#a8998c');c.restore();
      }
    }else if(form==='prism'){
      for(let j=0;j<3;j++){const x=(9+j*4)*(1-settle)+3+j*2;
        plate(c,[[x-2,2],[x,1-4*(1-settle)],[x+2,1],[x+1,3]],j===1?bone:color);}
    }else if(form==='slag'||form==='cleft'||form==='scar'){
      for(let j=0;j<3;j++){const x=(3+j*5),y=2+((j%2)*2-1);
        plate(c,[[x-3,y],[x+1,y-2],[x+4,y-1],[x+2,y+1]],form==='cleft'?'#87788d':'#756267');}
    }else{
      for(let j=0;j<3;j++){const drift=ease(t,.24+j*.055,.8);
        c.save();c.globalAlpha*=Math.sin(Math.PI*drift);
        const x=5+3*j+5*drift,y=-2-9*drift;
        stroke(c,[[x,y],[x+.8,y-2]],j===1?'#ffe4a6':'#e09d5f',1.2);c.restore();}
    }
    c.restore();
  }
  c.restore();
}
const blades:Record<ChamberForm,Point[]>={
  steppe:[[-7,-3],[4,-4],[6,-2],[18,0],[5,4],[-5,3]],
  foundry:[[-7,-4],[6,-4],[6,-2],[13,-2],[17,0],[13,2],[6,2],[6,4],[-7,4]],
  river:[[-8,-3],[1,-5],[6,-2],[11,-3],[17,0],[7,4],[-7,3]],
  sanctum:[[-7,-3],[2,-4],[6,-2],[11,-3],[18,0],[11,3],[6,2],[2,4],[-7,3]],
  cleft:[[-7,-3],[3,-5],[2,-2],[9,-4],[8,-1],[18,-2],[12,3],[5,4],[-7,2]],
  prism:[[-7,0],[1,-5],[12,-3],[19,0],[11,3],[1,5]],
  slag:[[-7,-3],[1,-4],[5,-2],[9,-4],[17,0],[9,3],[4,2],[1,4],[-6,3]],
  scar:[[-7,-2],[1,-4],[7,-2],[16,0],[5,3],[-6,2]]
};
export function paintChamber(c:Brush,f:EffectVoiceFlash,t:number,art:ChamberArt):void{
  const draw=pieces[art.form],color=f.color||brass,release=art.beat==='release';
  const open=release?1-ease(t,.22,.78):ease(t,.04,.46);
  c.save();c.translate(f.pos.x,f.pos.y);c.lineJoin='round';c.lineCap='round';
  c.globalAlpha*=ease(t,0,.13)*(1-ease(t,.78,1));
  if(art.beat==='bearing'){
    // A compass needle made from one live fragment. Its leading edge always follows the champion.
    const angle=f.chartBearing??0;
    c.rotate(angle);c.translate(-3*(1-open),0);
    plate(c,blades[art.form],'#d6c6a7','#2c2630');
    stroke(c,[[-5,1],[3,2],[14,0]],'#725753',1.6);
    stroke(c,[[2,-2],[7,-1],[15,0]],'#fff0cf',1.1);
    // Keep the physical token upright on its pivot even when the direction reverses.
    c.translate(-5,0);c.rotate(-angle);c.scale(.79,.79);
    draw(c,open,t,color);
    if(f.realmHouse){c.translate(-2,2);c.scale(.81,.81);clasp(c,f.realmHouse,color,t);}
  }else{
    if(!release)c.translate(-f.radius,-Math.min(16,f.radius*.33));
    const unit=release?1.12:Math.min(1.32,Math.max(.77,f.radius/20));
    c.scale(unit,unit);
    if(release){c.translate(0,4+4*(1-open));bead(c,0,1,6+17*open,2.3+open,'rgba(40,26,32,.50)');
      stroke(c,[[-15*open,0],[-6*open,-1],[0,1],[8*open,-2],[15*open,-1]],open>.5?color:dark,1.6);}
    if(release)aftermath(c,art.form,t,open,color);
    const join=release?ease(t,.12,.76):open;
    for(const side of [-1,1]){
      c.save();c.scale(side,1);c.translate(release?2+13*open:7+5*(1-join),release?0:1+3*(1-open));
      if(release){
        if(art.form==='sanctum'||art.form==='river')c.scale(1,.27+.73*open);
        else if(art.form==='prism')c.rotate(-(1-open)*.44);
        else c.rotate((1-open)*(art.form==='steppe'?.97:.48));
      }
      draw(c,open,t,color);c.restore();
    }
    if(f.realmHouse){
      c.save();if(release){c.translate(0,7*(1-open));c.scale(1,.55+.45*open);}
      clasp(c,f.realmHouse,color,t);c.restore();
    }
  }
  c.restore();
}
