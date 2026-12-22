// Fieldbook snapshot of the December combat art session. Only the freight
// cart and the pasture bodies are needed here. No event state or live imports.
// Adapted from data/convoyArt.ts, render/vis/convoy.ts and parts.ts (pastureCoat).
import {footfall,hoofStep,pulseAt,swayAt} from './livingMotion';
import {PART_PAINTERS,type PartPainter} from '../vis/parts';
export const CONVOY_LOADS = {
  freight: { look:'procession_freight', cloth:'#ba9359', fold:'#705839', hem:'#e1c79a' },
  relief: { look:'procession_relief', cloth:'#728f96', fold:'#3e585f', hem:'#e6ddbc' },
  colors: { look:'procession_colors', cloth:'#a44741', fold:'#642e32', hem:'#efca89' },
} as const;
export type ConvoyLoad = keyof typeof CONVOY_LOADS;

type Brush=CanvasRenderingContext2D;
const tau=Math.PI*2, edge='#362d27', timber='#876340', gold='#d5b47a';
function oval(c:Brush,x:number,y:number,rx:number,ry:number,a:number,ink:string):void {
  c.beginPath();c.ellipse(x,y,rx,ry,a,0,tau);c.fillStyle=ink;c.fill();
}
function patch(c:Brush,p:number[],ink:string,rim=edge):void {
  c.beginPath();c.moveTo(p[0],p[1]);for(let i=2;i<p.length;i+=2)c.lineTo(p[i],p[i+1]);
  c.closePath();c.fillStyle=ink;c.fill();c.strokeStyle=rim;c.lineWidth=1;c.stroke();
}
function line(c:Brush,p:number[],ink:string,width=1.3):void {
  c.beginPath();c.moveTo(p[0],p[1]);for(let i=2;i<p.length;i+=2)c.lineTo(p[i],p[i+1]);
  c.strokeStyle=ink;c.lineWidth=width;c.stroke();
}
function strap(c:Brush,x:number,y:number):void {
  c.fillStyle='#614833';c.fillRect(x-1.5,y-7,3,14);
  c.strokeStyle=gold;c.lineWidth=.95;c.strokeRect(x-2,y-1,4,3);
}
function keg(c:Brush,x:number,y:number,r:number):void{
  c.save();c.translate(x,y);oval(c,1,1,r,r*.85,.1,edge);oval(c,0,-.7,r-.4,r*.83,.1,'#bb8b57');
  for(const side of [-1,1])line(c,[-r*.69,side*r*.34,r*.65,side*r*.34+.3],'#76563c',.9);
  c.strokeStyle='#615e51';c.lineWidth=1.55;c.beginPath();c.ellipse(0,-.7,r*.78,r*.66,.1,0,tau);c.stroke();
  oval(c,r*.22,-r*.23,1.2,1,0,'#574335');c.restore();
}
function roll(c:Brush,x:number,y:number,rot:number):void {
  c.save();c.translate(x,y);c.rotate(rot);patch(c,[-6,-2.9,4,-2.9,6,-1.8,6,2,4,3,-6,2.7],'#d5cbae');
  oval(c,-5.8,0,2.15,2.8,0,'#a9a18d');oval(c,-6,0,.8,1.3,0,'#696756');
  line(c,[.7,-2.8,.4,2.9],'#637677',1.65);c.restore();
}
function silk(c:Brush,x:number,y:number,angle:number,reach:number,wave:number):void {
  c.save();c.translate(x,y);c.rotate(angle);
  line(c,[-10,0,13,0],'#523c2d',2.8);line(c,[-10,-.45,12,-.45],gold,.95);
  patch(c,[9,-.2,5,3,-reach,4+wave,-reach+3,1+wave,-reach-2,-1+wave,3,-3],'#a74746','#673536');
  line(c,[6,-1,-reach+2,-.3+wave],'#e4bd7c',1.3);patch(c,[12,-1.7,16,0,12,1.4],'#e2c99a');
  c.restore();
}
function cloth(c:Brush,load:ConvoyLoad,x:number,y:number):void {
  const p=CONVOY_LOADS[load];c.save();c.translate(x,y);
  patch(c,[-9,-6,-4,-8,8,-6,10,1,7,6,-6,7,-10,3],p.fold);
  patch(c,[-8,-5,-3,-7,7,-5,8,1,4,5,-6,5],p.cloth,p.fold);
  line(c,[-6,-3,-3,-5,4,-4],p.hem,1.2);line(c,[4,2,1,4,-4,4],p.fold);
  if(load==='relief'){line(c,[-4,0,4,0],p.hem,2.7);line(c,[0,-3.4,0,3],p.hem,2.7);}
  else{strap(c,-4,0);strap(c,4,0);}
  c.restore();
}
function cargo(c:Brush,load:ConvoyLoad,spill:number,t:number):void{
  const jump=Math.sin(Math.PI*spill),side=12*spill;
  c.save();c.translate(-spill*11,-side-jump*4);c.rotate(-spill*.55);
  if(load==='colors')silk(c,-1,-4,-.2,13+spill*4,Math.sin(t*5)*spill*2);
  else if(load==='relief'){roll(c,-5,-5,-.15);roll(c,4,-5,-.06);}
  else keg(c,-6,-3,6.1);
  c.restore();c.save();c.translate(spill*9,side*1.2-jump*3);c.rotate(spill*.45);
  if(load==='colors'){silk(c,0,4,.22,12+spill*5,1.6*spill);strap(c,3,0);}
  else if(load==='relief'){cloth(c,load,-3,2);keg(c,8,3,4.2);}
  else{cloth(c,load,5,2);keg(c,-7,5,4.3);}
  c.restore();
}
function wheel(c:Brush,x:number,y:number,turn:number,loose:number):void{
  c.save();c.translate(x,y);c.rotate(loose);oval(c,.5,1,8.7,3.1,0,edge);oval(c,0,0,8.4,2.8,0,'#6e7269');
  oval(c,0,-.25,6.8,1.75,0,'#a58154');
  for(let j=-1;j<=1;j++){const xx=5.3*Math.sin(turn+j*1.6);line(c,[xx,-1.9,xx+.5,1.4],'#49463b',1);}
  oval(c,0,0,1.55,1.4,0,'#d8c59e');c.restore();
}
/** The same chassis and load used by the living cart carry through its last rendered frame. */
function wagon(c:Brush,load:ConvoyLoad,split=0,turn=0):void {
  for(const side of [-1,1]){
    line(c,[3,side*6,21+split*3,side*(6+split*5)],edge,3.6);
    line(c,[4,side*6,21+split*3,side*(6+split*5)],'#bd9564',1.9);
    c.save();c.translate(-split*4,side*split*3);c.rotate(side*split*.24);
    patch(c,[-15,side,13,side,13,side*9,-14,side*9],timber);
    for(let j=0;j<3;j++)line(c,[-13,side*(1.7+j*2.5),11,side*(2+j*2.5)],j%2?'#674831':'#aa8153',.9);
    c.restore();
    for(const axle of [-8,8])wheel(c,axle+split*(axle>0?10:-7),side*(10.9+split*(axle>0?10:6)),turn+axle,side*split*(axle>0?.84:.38));
    line(c,[-15,side*(8+split*4),12,side*(8+split*4)],'#503b2b',2.7);
    line(c,[-15,side*(8+split*4)-.5,12,side*(8+split*4)-.5],'#c69c67',1.15);
  }
  cargo(c,load,split,turn);
}

export function freight(c:Brush,r:number,pose:number,turn=pose*1.3){
  c.save();c.scale(r/15,r/15);c.lineJoin='round';c.lineCap='round';
  wagon(c,'freight',0,turn);c.restore();
}
export function pasture(animal:'feather'|'wool'|'yoke',changed=false,phase?:number,stride?:number):PartPainter{
  return (c,r,spec,pal)=>{
    c.save();c.translate(r*(spec.x??0),r*(spec.y??0));c.rotate(spec.rot??0);
    const R=r*(spec.scale??1),coat=pal.base;
    c.scale(R,R);c.lineJoin='round';c.lineCap='round';
    const oval=(x:number,y:number,rx:number,ry:number,rot:number,fill:string,edge?:string)=>{
      c.beginPath();c.ellipse(x,y,rx,ry,rot,0,Math.PI*2);c.fillStyle=fill;c.fill();
      if(edge){c.strokeStyle=edge;c.lineWidth=.07;c.stroke();}
    };
    const curve=(x:number,y:number,cx:number,cy:number,ex:number,ey:number,color:string,width:number)=>{
      c.beginPath();c.moveTo(x,y);c.quadraticCurveTo(cx,cy,ex,ey);c.strokeStyle=color;c.lineWidth=width;c.stroke();
    };
    const variant=animal,beat=stride??phase;
    const graze=pulseAt(phase,changed?4.31:2.32,changed?5:3);
    const turn=.2*swayAt(phase,.46)+.07*swayAt(stride,.45);
    if(stride!==undefined){
      for(const side of [-1,1])for(const fore of [true,false]){
        const step=variant==='yoke'?hoofStep(stride,side,fore):footfall(stride,side,fore?0:1,changed?.59:.25);
        const hip=fore?.32:-.64;
        const x=hip+(changed?.22:.3)*step.reach;
        const y=side*((variant==='yoke'?.75:.8)-.19*step.lift);
        curve(hip,side*.36,hip,side*.6,x,y,coat.shadow,.15);
        oval(x,y,.15,.09,-side*.37*step.lift,coat.outline);
      }
    }
    if(variant==='feather'){
      for(let i=-1;i<=1;i++)oval(-.73,i*.16,.52,.13,-i*.33,coat.shadow,coat.outline);
      oval(-.08,0,.94,.69,0,coat.base,coat.outline);
      for(const side of [-1,1]){
        oval(-.23,side*.38,.59,.20,side*.18,coat.light);
        curve(-.69,side*.34,-.31,side*.60,.18,side*.43,coat.shadow,.065);
      }
      oval(.58,0,.44,.46,0,coat.light,coat.shadow);
      c.fillStyle='#dbad69';c.beginPath();c.moveTo(.88,-.16);c.lineTo(1.34,.02);c.lineTo(.9,.13);c.fill();
      for(let i=0;i<3;i++)oval(.47+i*.16,-.04,.14,.12+i*.022,0,'#a74733');
      oval(.83,-.22,.075,.075,0,'#342a25');
    }else if(variant==='yoke'){
      // Same neck pivot for the horns, muzzle, ears and eyes.
      const neck=()=>{
        if(beat===undefined)return;
        c.translate(.4-.12*graze,0);c.rotate(turn);c.translate(-.4,0);
      };
      if(stride===undefined)for(const side of [-1,1]){
        oval(-.52,side*.57,.22,.12,0,coat.shadow);oval(.48,side*.58,.20,.12,0,coat.shadow);
      }
      c.save();neck();
      for(const side of [-1,1]){
        curve(.64,side*.26,.65,side*.95,1.10,side*.94,'#695b45',.16);
        curve(.67,side*.35,.68,side*.91,1.08,side*.93,'#dfc998',.10);
      }
      c.restore();
      oval(-.19,0,1.02,.67,0,coat.base,coat.outline);oval(.16,0,.61,.71,0,coat.light);
      c.save();neck();
      oval(.72,.01,.48,.43,0,coat.base,coat.shadow);oval(1.02,.01,.25,.32,0,coat.shadow);
      for(const side of [-1,1]){
        oval(.57,side*.47,.25,.115,side*.32,coat.outline);
        oval(.81,side*.25,.062,.067,0,'#30271f');
      }
      c.restore();
      c.save();
      if(beat!==undefined){
        c.translate(-1.05,.1);c.rotate(.68*swayAt(beat,1.36));c.translate(1.05,-.1);
      }
      curve(-1.05,.1,-1.38,.18,-1.30,.48,coat.shadow,.09);oval(-1.3,.51,.1,.14,-.34,coat.outline);
      c.restore();
      c.save();c.rotate(.095*swayAt(stride,.92)+.05*graze);
      curve(.09,-.73,-.04,0,.14,.75,'#594035',.20);curve(.09,-.73,-.04,0,.14,.75,'#b78d5c',.13);
      c.restore();
    }else{
      oval(-.2,0,.95,.71,0,coat.shadow,coat.outline);
      // Overlap the curls, so the outer edge reads as fleece at actual gameplay scale.
      for(let i=0;i<11;i++){
        const a=i*2*Math.PI/11;
        const puff=.035*swayAt(beat,Math.cos(a)*1.6);
        oval(-.22+.67*Math.cos(a),.47*Math.sin(a),.32+puff,.28+puff,a*.16,coat.base);
      }
      oval(-.18,-.05,.66,.47,0,coat.light);
      for(let i=0;i<4;i++){const x=-.68+i*.29;curve(x,-.05+(i%2)*.14,x+.04,-.2,x+.18,-.11,coat.base,.075);}
      if(changed)for(const side of [-1,1]){
        curve(-.79,side*.45,-.38,side*.67,-.12,side*.35,'#81786c',.17);
      }
      c.save();
      if(beat!==undefined){
        c.translate(.39+(changed?-.12:.16)*graze,0);
        c.rotate(turn+(changed?.19*graze:0));c.translate(-.39,0);
      }
      oval(.60,-.35,.32,.12,-.43+.54*pulseAt(phase,1.25,14),'#ada18a');
      oval(.61,.34,.32,.12,.45-.47*pulseAt(phase,3.36,17),'#a29780');
      oval(.72,0,.39,.31,0,'#827765','#635d52');oval(.95,.01,.21,.22,0,'#665f54');
      oval(.77,-.19,.055,.06,0,'#302d27');oval(.76,.19,.055,.06,0,'#302d27');
      if(changed){
        // The court's ewe still has its fleece. A split in the coat and two
        // weathered horn curls make the changed shape readable from either side.
        for(const side of [-1,1]){
          curve(.53,side*.21,.40,side*.88,.82,side*.90,'#655345',.25);
          curve(.82,side*.90,1.24,side*.84,.99,side*.57,'#ab9377',.17);
          curve(.49,side*.33,.49,side*.67,.71,side*.77,'#d5bea1',.095);
          oval(.78,side*.19,.077,.065,0,'#cc9d66');
        }
      }
      c.restore();
    }
    c.restore();
  };
}
PART_PAINTERS.foldSheep=pasture('wool');
PART_PAINTERS.foldEwe=pasture('wool',true);
PART_PAINTERS.foldHen=pasture('feather');
PART_PAINTERS.foldOx=pasture('yoke');
