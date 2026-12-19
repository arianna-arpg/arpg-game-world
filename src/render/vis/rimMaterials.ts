import { inscriptionMaterials } from './inscriptionMaterials';
import { senseMaterials } from './senseMaterials';
import { familyMaterials } from './familyMaterials';
import { markerMaterials } from './markerMaterials';
import { readingMaterials } from './readingMaterials';
import { AFFLICTION_CUE_CFG as C } from '../../data/afflictionCues';
import type { RimSeat } from './rimLayout';
import { stackMaterials } from './stackMaterials';
import { movementMaterials } from './movementMaterials';
import { conditionMaterials } from './conditionMaterials';
import type { EdgeDetail } from '../screenFx';
import type { RimMaterial } from '../../data/afflictionCues';
import { shade, withAlpha } from './color';

const profiles = {...conditionMaterials,...movementMaterials,...stackMaterials,...readingMaterials,...markerMaterials,...familyMaterials,...senseMaterials,...inscriptionMaterials};
const tau = Math.PI*2;
const fract = (v:number)=>v-Math.floor(v);
type Brush = CanvasRenderingContext2D;

/** Local x points into the view, y always points down. A single stable
 * attachment per seat, mirrored at the opposite edge. No per-frame RNG. */
export function drawRimMaterial(c:Brush, material:RimMaterial, color:string, opacity:number, reach:number,
  h:number, side:number, clock:number, stacks:number, severity:number, detail?:EdgeDetail, reveal=1, layout?:readonly RimSeat[]):void {
  const ink=shade(color,-.68), mid=shade(color,-.33), pale=shade(color,.49), tip=shade(color,.84);
  const line=(paint:string,width:number,...points:number[])=>{
    c.beginPath();c.moveTo(points[0],points[1]);
    for(let n=2;n<points.length;n+=2)c.lineTo(points[n],points[n+1]);
    c.strokeStyle=paint;c.lineWidth=width;c.stroke();
  };
  const stone=(paint:string,...points:number[])=>{
    c.beginPath();c.moveTo(points[0],points[1]);
    for(let n=2;n<points.length;n+=2)c.lineTo(points[n],points[n+1]);
    c.closePath();c.fillStyle=paint;c.fill();
  };
  const bead=(x:number,y:number,r:number,paint:string,ratio=1)=>{
    c.fillStyle=paint;c.beginPath();c.ellipse(x,y,r,r*ratio,0,0,tau);c.fill();
  };
  const crystal=(x:number,y:number,length:number,half:number,angle:number)=>{
    c.save();c.translate(x,y);c.rotate(angle);
    const k=length*.65;
    stone(ink,-2,-half,k,-half-1,length+1,0,k,half+1,-2,half);
    stone(color,-1,-half,k,-half,length,0,k,half,-1,half);
    stone(mid,0,0,length,0,k,half,0,half);
    stone(pale,0,-half,k,-half,length,0,k,-.6);
    line(tip,1,1,-half+.2,k,-half,length,0);
    c.restore();
  };
  const scale=reach/32;
  c.lineJoin='round';c.lineCap='round';
  for(let j=0;j<(layout??material.seats).length;j++){
    const slot=layout?.[j];
    if(slot&&slot.side!==side)continue;
    const i=slot?.index??j;
    const alpha=opacity*(slot?.opacity??1);
    const phase=fract(clock+i*.381+side*.17), angle=phase*tau;
    const sway=Math.sin(angle), breath=.5+.5*Math.cos(angle);
    c.save();
    c.translate(0,h*(slot?.y??(material.seats[i]+(side>0?.022:-.012))));
    const natural=scale*(1-.12*(i%2));
    const unit=slot?Math.min(natural,slot.height*h/(32*C.layout.extent)):natural;
    if(slot){
      c.beginPath();c.rect(0,-h*slot.height/2,reach*2,h*slot.height);c.clip();
    }
    c.scale(unit,unit);
    // A soft root joins the material to the bezel, never a screen-wide tint.
    const wash=c.createRadialGradient(0,0,0,0,0,34);
    wash.addColorStop(0,withAlpha(color,.43));wash.addColorStop(1,withAlpha(color,0));
    c.globalAlpha=alpha;c.fillStyle=wash;c.fillRect(0,-34,34,68);
    switch(material.form){
      case 'crystal':{
        c.rotate(.13*sway+i*.09-.09);
        crystal(-1,-9,19,4,-.85+.05*sway);
        crystal(2,7,21,4,.83);
        crystal(-2,-1,29+3*breath,6,-.29+.06*sway);
        crystal(0,3,16,3.5,.12);
        const x=18+breath*5,y=-8+sway;
        c.globalAlpha=alpha*(.35+.65*breath);
        stone(tip,x-4,y,x-1,y-1,x,y-6,x+1,y-1,x+4,y,x+1,y+1,x,y+6,x-1,y+1);
        break;
      }
      case 'relay':{
        // Two ion knots and a travelling spark. Bend the branches continuously.
        const x=14+4*sway,y=phase*58-29;
        for(const [tone,width] of [[ink,5],[color,3],[tip,1.2]] as const){
          line(tone,width,1,-36,8,-24,x+5,-11,x-3,-10,x+6,6,x,5,9,23,-1,32);
          line(tone,width*.68,x+3,1,x+11,4,x+9,9,x+17,14+4*sway);
        }
        for(const k of [-1,1]){
          bead(8,23*k,4+breath,color);
          bead(8,23*k,2,tip);
        }
        c.globalAlpha=alpha*Math.sin(phase*Math.PI);
        bead(10+Math.sin(phase*Math.PI)*6,y,3,tip);
        break;
      }
      case 'fang':{
        for(const j of [0,1]){
          const x=10+14*j,y=-13-j*7;
          c.beginPath();c.moveTo(0,y-8);c.quadraticCurveTo(x+7,y-6,x,y+15);
          c.quadraticCurveTo(x-3,y+1,0,y+1);c.closePath();
          c.fillStyle=ink;c.fill();c.strokeStyle=color;c.lineWidth=1.8;c.stroke();
          c.beginPath();c.moveTo(1,y-6);c.quadraticCurveTo(x+1,y-3,x,y+10);
          c.quadraticCurveTo(x-4,y-2,0,y-1);c.fillStyle=pale;c.fill();
          const t=fract(phase+.45*j),d=Math.max(0,t-.6)*2.5;
          c.globalAlpha=alpha*(1-d*d);
          bead(x,y+15+28*d*d,1+Math.min(1,t*2)*2.3,color,1.4);
          bead(x-1,y+14+28*d*d,1,tip);
          c.globalAlpha=alpha;
        }
        break;
      }
      case 'scree':{
        for(let j=0;j<7;j++){
          const t=fract(phase+j*.371),k=Math.sin(t*Math.PI);
          c.save();c.translate(4+(8+j%3*7)*k,78*t*t-31);c.rotate(t*3+j*2);
          const size=.54+(j%3)*.34;c.scale(size,size);c.globalAlpha=alpha*Math.min(1,k*3);
          stone(ink,-10,0,-4,-9,5,-8,10,1,4,9,-6,7);
          stone(mid,-8,-1,-3,-7,5,-6,8,1,3,7,-5,5);
          stone(color,-8,-1,-3,-7,4,-6,6,0,-1,2);
          line(pale,1.6,-8,-1,-3,-7,4,-6);
          c.restore();
        }
        break;
      }
      case 'incision':{
        for(let j=0;j<3;j++){
          const k=j===1?1:.69,t=fract(phase+j*.29);
          c.save();c.translate(-2,(j-1)*13);c.scale(k,k);
          stone(ink,0,-5,18,-8,36,-19,20,-1,0,8);
          stone(mid,0,-4,18,-7,35,-18,18,-2,0,6);
          stone(color,0,1,18,-4,32,-15,18,0,0,5);
          line(pale,1.15,2,4,19,-1,29,-12);
          if(j===2){
            const dy=22*t*t;
            c.globalAlpha=alpha*(1-Math.pow(t,5));
            line(mid,2.8,16,1,16,dy);bead(16,dy,4,color,1.55);bead(15,dy-1,1.4,pale);
          }
          c.restore();
        }
        break;
      }
      case 'thorn':{
        const x=11+3*sway+severity*5;
        for(const [tone,width] of [[ink,7],[color,3.9],[pale,1]] as const){
          c.beginPath();c.moveTo(-2,-43);c.bezierCurveTo(3,-12,x*2,2,-2,41);
          c.lineWidth=width;c.strokeStyle=tone;c.stroke();
        }
        for(let j=-2;j<=2;j++){
          const a=x*.88-j*j*1.48,y=j*11,l=(16-j*j*1.8)*(1+.13*sway);
          stone(mid,a-2,y+4,a+l,y-8-j,a+3,y+8);
          stone(pale,a,y+3,a+l,y-8-j,a+3,y+5);
        }
        bead(x,0,3.6,ink);bead(x,0,1.4+breath,tip);
        break;
      }
      case 'braid':{
        for(let j=0;j<4;j++){
          const u=Math.sin(angle+j*1.57),d=9+stacks*17+u*5;
          const loose=Math.min(1,Math.max(0,stacks*5-j));
          for(const flip of [-1,1]){
            c.beginPath();c.moveTo(-2,flip*(39-j*3));
            c.bezierCurveTo(5+j*5,flip*23,3+u*8,flip*14,d+j*2,loose*flip*(6+j+3*u));
            c.strokeStyle=j%2?pale:color;c.lineWidth=1.7;c.stroke();
            if(loose)bead(d+j*2,loose*flip*(6+j+3*u),1.7*loose,tip);
          }
        }
        break;
      }
      case 'hook':{
        c.translate(1,-35);c.rotate(-.24+.08*sway);
        for(let j=0;j<5;j++){
          c.beginPath();c.ellipse(0,j*9, j%2?2:4,6.8,0,0,tau);
          c.lineWidth=4;c.strokeStyle=ink;c.stroke();
          c.lineWidth=2.2;c.strokeStyle=j%2?color:pale;c.stroke();
        }
        for(const [tone,width] of [[ink,8],[color,5],[pale,1.6]] as const){
          c.beginPath();c.moveTo(0,42);c.lineTo(0,53);c.bezierCurveTo(0,67,19,68,17,49);
          c.strokeStyle=tone;c.lineWidth=width;c.stroke();
        }
        stone(pale,10,54,17,43,21,56,16,52);
        break;
      }
      case 'spores':{
        for(let j=0;j<5;j++){
          const t=fract(phase+j*.27),x=5+j%2*8,y=j*7-11,rad=5+j%3+Math.sin(t*tau);
          bead(x,y,rad+1,ink);bead(x,y,rad,mid);bead(x+1,y-1,rad*.73,color);bead(x+2,y-3,1.6,pale);
          c.globalAlpha=alpha*Math.sin(t*Math.PI);
          bead(x+6+16*t,y-t*34,1.8+j%2,pale);c.globalAlpha=alpha;
        }
        break;
      }
      case 'peat':{
        for(let j=0;j<8;j++)bead(j%3*3,j*6-19,6,j%2?mid:ink);
        for(let j=0;j<3;j++){
          c.save();c.translate(2,j*15-14);c.rotate(-.68+j*.27+.09*sway);
          const d=j===1?19:12;
          line(ink,6,0,1,d,0);line(pale,3,0,1,d,0);
          c.fillStyle=pale;c.beginPath();c.ellipse(d,0,8,10,0,-Math.PI/2,Math.PI/2);c.fill();
          c.fillStyle=color;c.beginPath();c.ellipse(d,0,6,9,0,-Math.PI/2,Math.PI/2);c.fill();
          line(mid,2,d,-9,d,9);bead(d+3,1,1.6,tip);bead(d+2,-4,1,pale);
          c.restore();
        }
        break;
      }
      case 'salt':{
        for(let j=0;j<7;j++){
          const x=6+(j%3)*4,y=j*8-24;
          c.save();c.translate(x,y);c.rotate(.32+j*.31);
          stone(mid,-5,-5,5,-5,5,5,-5,5);stone(pale,-5,-5,5,-5,5,2,-5,0);
          line(tip,1.3,-5,4,-5,-5,5,-5);c.restore();
        }
        const x=9+14*breath;
        c.beginPath();c.moveTo(-1,-37);c.bezierCurveTo(x+16,-22,x-5,-10,x,2);
        c.bezierCurveTo(x+9,21,x,26,-1,37);c.fillStyle=withAlpha(color,.47);c.fill();
        c.strokeStyle=tip;c.lineWidth=1.7;c.stroke();
        for(let j=0;j<4;j++)bead(x+2+2*Math.sin(j+angle),j*9-12,1+j%2,tip);
        break;
      }
      case 'sand':{
        // Let the shards grow from the edge and keep sand moving through the break.
        c.translate(13,0);c.rotate(-.08+.09*sway);
        for(const k of [-1,1]){
          c.save();c.scale(k,k);c.translate(0,2);
          stone(ink,-12,19,-10,10,-1,0,2,0,10,10,12,19);
          line(pale,1.6,-11,18,-9,11,-1,0);line(color,2,2,1,10,11,11,18);
          line(mid,5,-13,19,13,19);line(tip,1.5,-13,18,13,18);
          if(k<0)stone(color,-8,14-breath*5,8,14-breath*5,0,1);
          else stone(color,-9,16,0,10-breath*4,9,16);
          c.restore();
        }
        for(let j=0;j<4+Math.round(stacks*12);j++){
          const t=fract(phase*4+j*.382);
          bead(Math.sin(j*5+angle)*(1+stacks*3),-4+18*t,1.35,tip);
        }
        break;
      }
      default:
        profiles[material.form]({c,ink,mid,color,pale,tip,alpha,phase,angle,sway,breath,
          stacks,reveal,detail,line,stone,bead});
    }
    c.restore();
  }
}
