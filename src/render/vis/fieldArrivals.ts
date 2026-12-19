import { type ArrivalArt, type ArrivalForm } from '../../data/arrivalArt';
import type { EffectVoiceFlash } from './effectVoice';
import { ease, oval, panel, thread } from './odysseyBrush';
import { ink, bone, brass, coal, steel, shine, wood, moss, arc, rod, local, gem, type Brush } from './vocationBrush';

type Plate=(c:Brush,t:number,color:string)=>void;
const ember='#f6a061', smoke='#918998', water='#9ad3d4', shale='#766984';
const run=(t:number,start:number,span:number)=>ease((t-start)/span);
const pulse=(t:number,start:number,span:number)=>Math.sin(Math.PI*run(t,start,span));
function wisps(c:Brush,x:number,y:number,t:number,tint:string,side:number){
  c.save();c.globalAlpha*=Math.sin(t*Math.PI);
  thread(c,x,y,x+side*(2+t*4),y-3-t*2,x-side*(2+t*3),y-4-8*t,tint,1.2);c.restore();
}
function scalePlate(c:Brush,x:number,y:number,turn:number,tint:string){
  local(c,x,y,turn,()=>{panel(c,[-3,-2,0,-4,3,-2,3,1,0,4,-3,1],tint,ink,.7);thread(c,-2,-1,0,-3,2,-1,ember,.9);});
}
const forms:Record<ArrivalForm,Plate>={
  banshee(c,t){
    const rise=run(t,.025,.45),cry=pulse(t,.30,.48);
    for(const side of [-1,1]){
      const billow=Math.sin(t*8+side)*1.8*rise;
      local(c,side*2,4,side*.06,()=>{
        const tip=side*(7+4*rise),top=5-22*rise;
        c.beginPath();c.moveTo(side*1,7);c.bezierCurveTo(side*8,0,tip-side*4,top-4,tip,top);
        c.bezierCurveTo(side*(20+billow),top+2,side*14,-1,side*(21+billow),8);
        c.quadraticCurveTo(side*15,7,side*13,1);
        c.quadraticCurveTo(side*13,10,side*7,12);c.quadraticCurveTo(side*7,7,side*1,7);
        c.fillStyle='#94b7c0';c.fill();c.strokeStyle='#e2f4ee';c.lineWidth=1.15;c.stroke();
        thread(c,tip,top,side*13,top+4,side*(15+billow),4,'#f2fff3',1.6);
        thread(c,side*8,1,side*10,3,side*8,8,'#c0dcd9',1);
      });
      c.save();c.globalAlpha*=cry;
      for(let j=0;j<2;j++){
        const spread=12+run(t,.29+j*.07,.53)*(13+j*4);
        arc(c,0,-4,spread,spread*.65,side<0?2.66:-.52,side<0?3.66:.52,'#ddf9f3',1.4-j*.34);
      }
      c.restore();
    }
  },
  pitLord(c,t){
    const split=run(t,.04,.53),heat=pulse(t,.12,.72);
    local(c,0,9,0,()=>{
      // A split grate yields under the demon's feet. The dark center belongs to the body.
      for(const side of [-1,1])local(c,side*(3+10*split),0,side*.10*split,()=>{
        panel(c,[-side*3,-4,side*4,-5,side*8,-2,side*6,6,-side*2,5],coal,ink,.9);
        for(let j=0;j<3;j++){
          const x=j*2.4-1.8;
          rod(c,side*x,-3.1,side*(x-.8),4,steel,1.65);
          rod(c,side*x,-2.8,side*(x-.4),.5,'#b2a691',.55);
        }
        rod(c,-side*2.6,-2,-side*2.6,4,'#df7545',1.3);
        oval(c,side*6,.4,1.05,1.0,brass);
      });
      for(let j=0;j<11;j++){
        const u=run(t,.10+(j%5)*.065,.43);
        const x=(j%2?1:-1)*(7+(j%4)*1.65+u*1.8);
        c.save();c.globalAlpha*=Math.sin(Math.PI*u)*heat;
        thread(c,x,2-u*10,x+(j%3-1),-u*11,x+(j%3-1)*2,-u*13,ember,1.15);c.restore();
      }
    });
  },
  hoarder(c,t){
    const jolt=pulse(t,.1,.35);local(c,-10,4-4*jolt,-.2-.24*jolt,()=>{
      panel(c,[-4,-5,1,-6,3,-3,6,1,6,6,3,8,-4,8,-7,5,-7,1,-4,-2], '#997148');
      thread(c,-4,-3,0,-2,3,-4,brass,1.8);thread(c,-5,1,-6,4,-3,6,bone,1);
      oval(c,1,4,2,2.5,brass);
    });
    for(let j=0;j<5;j++){const u=run(t,.12+j*.06,.38);
      local(c,-8+u*(9+j*2.7),1+u*8-Math.sin(Math.PI*u)*(5+j%3*1.7),u*2.5+j,()=>{
        oval(c,0,0,2.2,1.4,wood);oval(c,-.4,-.5,1.9,1.16,'#f3c977');});}
  },
  reedChorus(c,t){
    for(const side of [-1,1]){const u=pulse(t,.08+(side+1)*.055,.54);
      oval(c,side*(6.2+1.65*u),3,1.2+4.1*u,1.1+3.5*u,'#bbca89');
      arc(c,side*(6.2+1.65*u),3,1+3.5*u,1+3*u,3.18,4.9,shine,.8);
      const r=run(t,.28+(side+1)*.055,.49);c.save();c.globalAlpha*=Math.sin(Math.PI*r);
      arc(c,0,5,10+8*r,3+4*r,side<0?2.2:-.8,side<0?3.75:.85,water,1);c.restore();
      thread(c,side*13,6,side*(12+2*u),0,side*(13+3*u),-5,moss,1.35);
      oval(c,side*(13+3*u),-6,1.1,2.8,wood);
    }
  },
  tableScamp(c,t){
    panel(c,[-13,7,-4,5,2,6,11,3,15,5,9,9,3,10,-2,9,-10,11], '#ab8969',ink,.85);
    thread(c,-12,7,-6,6,-4,6,bone,.85);thread(c,4,6,9,4,12,4,brass,1);
    for(let j=0;j<4;j++){const u=run(t,.08+j*.105,.20),x=-9+j*5;
      c.save();c.globalAlpha*=u;oval(c,x,6-j*.65,1.1,.68,wood);oval(c,x+1.1,5-j*.65,.6,.45,brass);c.restore();}
    const v=run(t,.09,.52),x=-12+25*v,y=3-6*Math.abs(Math.sin(v*Math.PI*2));
    c.save();c.globalAlpha*=pulse(t,.05,.76);gem(c,x,y,2,3.6,shine);c.restore();
  },
  listeningGround(c,t){
    // A buried fault creeps out beyond the bait, shedding grit on its leading edge.
    for(const [j,angle] of [-2.63,-.40,.92,2.55].entries())local(c,0,0,angle,()=>{
      const advance=run(t,.03+j*.051,.48),reach=9+(18-j)*advance;
      const points=[[8,1],[12,-1],[16,1.3],[20,-1.8],[26-j,0]];
      for(let k=1;k<points.length;k++){
        const [x,y]=points[k-1], [end,v]=points[k],u=Math.max(0,Math.min(1,(reach-x)/(end-x)));
        if(!u)continue;
        rod(c,x,y,x+(end-x)*u,y+(v-y)*u,ink,2.2-k*.22);
        rod(c,x,y-.85,x+(end-x)*u,y-.85+(v-y)*u,'#b3a59c',1.08-k*.11);
      }
      const fork=run(t,.26+j*.051,.32);
      rod(c,16,1.3,16+4*fork,1.3+4*fork,shale,1.1);
      const lift=pulse(t,.25+j*.05,.49);local(c,17.3,2.5-2.5*lift,.3*lift,()=>{
        panel(c,[-2,0,-.6,-1.35,1.7,-.4,1.3,1],steel,ink,.5);
      });
    });
  },
  abyssMouth(c,t){
    const open=run(t,.03,.46);
    for(const [j,angle] of [-.36,2.79,1.38].entries())local(c,0,0,angle,()=>{
      const width=(j===2?2.6:4.4)*open,len=j===2?22:30;
      panel(c,[9,1,13,-width*.7,17,-width,20,-width*.48,len,0,21,width*.24,17,width*.68,12,width*.43],
        '#29202e','#65515b',.7);
      thread(c,10,.3,14,-width*.98,17,-width,'#c2a498',1.1);
      thread(c,18,-width*.8,22,-width*.3,len-1,0,shale,.9);
      for(let k=0;k<2;k++){
        const turn=pulse(t,.13+j*.06+k*.09,.63),x=14.4+k*3.9;
        c.save();c.globalAlpha*=turn;
        c.beginPath();c.moveTo(x,1);c.bezierCurveTo(x-2,-1,x-1,-width-4*turn,x+2,-width-4.7*turn);
        c.quadraticCurveTo(x+1,-width-2,x+1.2,1);
        c.fillStyle='#b4a3b4';c.fill();c.strokeStyle=ink;c.lineWidth=.72;c.stroke();c.restore();
      }
    });
  },
  calderaSigh(c,t){
    // Layer narrow, continuously bending folds of smoke over the open throat.
    for(let j=0;j<5;j++){
      const u=run(t,.025+j*.065,.68),hand=j%2?1:-1;
      const x=(j-2)*2.05,h=3+18*u;
      c.save();c.globalAlpha*=Math.sin(Math.PI*u)*.74;
      c.beginPath();c.moveTo(x,0);c.bezierCurveTo(x-hand*4,-h*.28,x+hand*(3+4*u),-h*.43,x+hand*(1+3*u),-h);
      c.bezierCurveTo(x+hand*(7+5*u),-h*.72,x+hand*4,-h*.38,x+1.6,0);
      c.fillStyle=j%2?'#b9a398':smoke;c.fill();
      thread(c,x,0,x-hand*1.5,-3,x+hand*.5,-6,ember,.96);
      c.restore();
    }
    for(let j=0;j<7;j++){
      const u=run(t,.08+j*.052,.49),drift=Math.sin(j*4.3+u*3);
      c.save();c.globalAlpha*=Math.sin(Math.PI*u);
      gem(c,(j%4-1.5)*2+drift*4*u,-1-u*(8+(j%3)*4),.7,1.25,ember);c.restore();
    }
  },
  kilnDraw(c,t){
    // The rim keeps its native stone silhouette. Ash on the floor traces its intake.
    for(let j=0;j<7;j++){
      const bearing=j*.91+.19,u=run(t,.035+(j%4)*.085,.55);
      local(c,0,0,bearing,()=>{
        const x=19-15*u,bend=Math.sin(u*Math.PI)*2.6;
        c.save();c.globalAlpha*=Math.sin(u*Math.PI);
        thread(c,x+4,bend+1,x+2,bend+.6,x,bend,'#b39780',1.15);
        oval(c,x,bend,1.2,.65,ember);oval(c,x+5,bend+.7,.8,.5,smoke);c.restore();
      });
    }
    const heat=pulse(t,.2,.58);
    c.save();c.globalAlpha*=heat;
    arc(c,0,0,6.4,3.2,.18,1.35,ember,1.0);arc(c,0,0,6.6,3.4,2.35,2.95,'#c56c4b',.95);c.restore();
  },
  wakingCoils(c,t){
    for(let j=0;j<6;j++){const u=run(t,.08+j*.045,.39),angle=-2.5+j*.39+.28*u;
      const x=Math.cos(angle)*(9+j*.7),y=Math.sin(angle)*(6+j*.4);
      scalePlate(c,x,y,angle+.7,'#9a6753');}
    for(let j=0;j<3;j++)wisps(c,-5+j*5,-5,run(t,.18+j*.065,.52),ember,j%2?1:-1);
  },
  challenge(c,t,col){
    const u=run(t,.07,.51);
    for(const side of [-1,1])local(c,side*9,5,-side*(.6-.5*u),()=>{
      rod(c,0,4,0,-10,brass,1.65);panel(c,[0,-10,side*7,-9,side*5,-5,0,-5],col);
    });
  },
};
export function paintFieldArrival(c:Brush,f:EffectVoiceFlash,t:number,art:ArrivalArt):void {
  const ground=art.form==='abyssMouth'||art.form==='listeningGround';
  const size=art.distant?.82:ground?Math.max(.75,Math.min(2.9,f.radius/69)):Math.max(.74,Math.min(2.6,f.radius/14));
  c.save();c.translate(f.pos.x,f.pos.y);c.lineCap='round';c.lineJoin='round';
  c.globalAlpha*=(f.omenAlpha??1)*run(t,0,.12)*(1-run(t,.72,.28));
  if(art.distant && f.chartBearing!==undefined)local(c,0,0,f.chartBearing,()=>{
    const x=17+run(t,.10,.45)*2;
    panel(c,[x-3,-2.6,x+3,0,x-3,2.6,x-1,0],shine,ink,.75);
  });
  c.scale(size,size);
  if(art.distant && art.form==='reedChorus'){
    oval(c,0,3.2,4.3,3.1,'#779073');
    oval(c,-2.4,.5,1.45,1.35,bone);oval(c,2.4,.5,1.45,1.35,bone);
  }
  forms[art.form](c,t,f.color);c.restore();
}
