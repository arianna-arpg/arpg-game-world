import { mixHex } from '../../core/math';
import type { CampaignArt, CampaignCrest, CampaignWorks } from '../../data/campaignArt';
import type { EffectVoiceFlash } from './effectVoice';

type Brush=CanvasRenderingContext2D;
type Pt=readonly [number,number];
interface Dye {cloth:string;lit:string;hem:string;thread:string;shaft:string}
const ink='#382c28', iron='#494749', steel='#aaa69a';
const threads:Record<CampaignCrest,readonly [string,string]>={
  pike:['#ffe5a2','#8c7954'],hook:['#e6d98c','#77633b'],fang:['#ffe3b5','#986f4c'],
  antler:['#e4d4a6','#735e48'],facet:['#dbf7fd','#878aae'],leaf:['#ecdf9b','#6f7352'],
  relic:['#ece2c5','#7c7770'],horn:['#f7d29b','#98714d'],chalice:['#eedbea','#776476'],
};
function ease(t:number,a:number,b:number):number {
  const u=Math.max(0,Math.min(1,(t-a)/(b-a)));return u*u*(3-2*u);
}
function path(c:Brush,p:readonly Pt[]):void {
  c.beginPath();c.moveTo(...p[0]);for(let i=1;i<p.length;i++)c.lineTo(...p[i]);
}
function line(c:Brush,p:readonly Pt[],color:string,width:number):void {
  path(c,p);c.strokeStyle=color;c.lineWidth=width;c.stroke();
}
function plate(c:Brush,p:readonly Pt[],fill:string,edge=ink):void {
  path(c,p);c.closePath();c.fillStyle=fill;c.fill();c.strokeStyle=edge;c.lineWidth=.92;c.stroke();
}
function oval(c:Brush,x:number,y:number,rx:number,ry:number,fill:string):void{
  c.beginPath();c.ellipse(x,y,rx,ry,0,0,Math.PI*2);c.fillStyle=fill;c.fill();
}
function curve(c:Brush,p:Pt,q:Pt,r:Pt,color:string,width:number):void{
  c.beginPath();c.moveTo(...p);c.quadraticCurveTo(...q,...r);c.strokeStyle=color;c.lineWidth=width;c.stroke();
}
/** Nine carved or embroidered devices. Their negative spaces survive on a small field pennant. */
function device(c:Brush,id:CampaignCrest,d:Dye):void {
  const bone=d.thread,etch=mixHex(d.cloth,ink,.48);
  if(id==='pike'){
    plate(c,[[0,-9],[2.7,-4],[1,-3],[1,6],[-1,6],[-1,-3],[-2.7,-4]],bone,etch);
    for(const s of [-1,1]){c.save();c.scale(s,1);plate(c,[[1,1],[7,-4],[6,-1],[3,2],[6,1],[4,4],[1,4]],bone,etch);c.restore();}
  }else if(id==='hook'){
    plate(c,[[-6,5],[-3,3],[-1,-5],[4,-8],[8,-5],[7,-1],[5,-4],[3,-4],[2,2],[-1,6],[-5,7]],bone,etch);
    line(c,[[-4,2],[-1,5]],d.hem,1.6);oval(c,2,-4,1,1,etch);
  }else if(id==='fang'){
    plate(c,[[-7,-6],[-2,-5],[0,-3],[-3,-1],[-4,5],[-6,7],[-5,-1]],bone,etch);
    plate(c,[[1,-5],[7,-7],[6,-1],[3,6],[1,7],[3,-1],[1,-2]],bone,etch);
    curve(c,[-7,-6],[0,-9],[7,-7],d.hem,1.6);
  }else if(id==='antler'){
    for(const s of [-1,1]){
      c.save();c.scale(s,1);line(c,[[0,6],[2,1],[5,-2],[6,-7]],bone,2.2);
      line(c,[[3,0],[2,-4],[3,-6]],bone,1.6);line(c,[[5,-2],[8,-3],[9,-5]],bone,1.5);c.restore();
    }
  }else if(id==='facet'){
    plate(c,[[0,-9],[6,-1],[1,5],[-5,-1]],bone,etch);
    plate(c,[[0,-8],[1,3],[5,-1]],d.hem,etch);
    plate(c,[[-5,2],[0,7],[-2,9],[-7,5]],bone,etch);
  }else if(id==='leaf'){
    c.beginPath();c.moveTo(-6,6);c.bezierCurveTo(-9,-4,-3,-7,7,-8);c.bezierCurveTo(8,0,3,6,-6,6);c.fillStyle=bone;c.fill();
    line(c,[[-8,8],[-3,3],[5,-6]],etch,1.4);
    line(c,[[-3,2],[-4,-2]],etch,1);line(c,[[0,-1],[4,-1]],etch,1);
  }else if(id==='relic'){
    c.beginPath();c.moveTo(-5,1);c.bezierCurveTo(-11,-11,9,-11,6,0);c.lineTo(3,3);c.lineTo(2,6);c.lineTo(-3,6);c.closePath();c.fillStyle=bone;c.fill();
    oval(c,-2.7,-1.4,1.9,1.55,etch);oval(c,3,-1.6,1.8,1.6,etch);
    line(c,[[-.5,2],[.3,1],[.9,2.1]],etch,1);line(c,[[-5,7],[4,7]],d.hem,1.2);
  }else if(id==='horn'){
    for(const s of [-1,1]){c.save();c.scale(s,1);
      c.beginPath();c.moveTo(.1,-1);c.bezierCurveTo(2,-10,11,-7,8,0);c.bezierCurveTo(6,5,3,4,3,1);c.bezierCurveTo(7,2,6,-4,3,-2);c.lineTo(2,3);c.closePath();c.fillStyle=bone;c.fill();c.restore();}
    plate(c,[[-2,-1],[2,-1],[2,3],[0,7],[-2,3]],bone,etch);
  }else{
    c.beginPath();c.moveTo(-6.8,-6);c.lineTo(6.8,-6);c.bezierCurveTo(6,0,3,2,1.2,2.6);
    c.lineTo(1.2,5.5);c.lineTo(5,7.5);c.lineTo(-5,7.5);c.lineTo(-1.2,5.5);c.lineTo(-1.2,2.6);
    c.bezierCurveTo(-4,1,-6,-1,-6.8,-6);c.closePath();c.fillStyle=bone;c.fill();
    oval(c,0,-5.7,6.3,1.45,'#751c38');line(c,[[-4.5,-3.3],[-3.4,-.9]],'#fff0e1',1.1);
  }
}
export function paintCampaignDevice(c:Brush,id:CampaignCrest,color:string):void {
  const [thread,shaft]=threads[id];
  device(c,id,{cloth:color,lit:color,hem:mixHex(thread,'#ae8552',.44),thread,shaft});
}
function pole(c:Brush,x:number,y:number,h:number,d:Dye):void{
  plate(c,[[x-1.5,y],[x-1.5,y-h],[x,y-h-3],[x+1.5,y-h],[x+1.5,y]],d.shaft);
  line(c,[[x-.6,y-1],[x-.6,y-h]],'#c3a67c',.85);
  line(c,[[x-2,y-h+5],[x+2,y-h+5]],d.hem,1.6);
}
function cloth(c:Brush,w:number,h:number,t:number,d:Dye,double:boolean):void {
  const sway=Math.sin(t*10)*w*.055;
  const bottom:Pt[]=double?[[w*.77+sway,h],[w*.50+sway,h*.74],[w*.20+sway,h]]:[[w*.49+sway,h+1]];
  plate(c,[[0,0],[w,-.6],[w+sway,h*.72],...bottom,[sway,h*.77]],d.cloth);
  plate(c,[[.5,.8],[w*.28,1],[w*.25+sway,h*.76],[sway+1,h*.72]],d.lit,d.cloth);
  line(c,[[w*.9,2],[w*.9+sway,h*.72],bottom[0]],d.hem,.95);
  line(c,[[1,.8],[w-1,.2]],d.hem,1.4);
}
function shade(c:Brush,width:number,alpha:number):void{
  c.save();c.globalAlpha*=alpha;oval(c,0,1,width,3.4,'#392e27');c.restore();
}
function clothDevice(c:Brush,x:number,y:number,k:number,art:CampaignArt,d:Dye):void{
  c.save();c.translate(x,y);c.scale(k,k);device(c,art.crest,d);c.restore();
}
function picket(c:Brush,t:number,d:Dye,art:CampaignArt):void{
  const plant=ease(t,.02,.37),unroll=ease(t,.19,.58);
  shade(c,14,plant*.42);c.save();c.translate(-7,1);c.rotate(-.51*(1-plant));c.scale(1,.22+.78*plant);
  pole(c,0,0,37,d);
  c.save();c.translate(1,-34);c.scale(.05+.95*unroll,1);
  plate(c,[[0,0],[13,1],[29,5+Math.sin(t*11)*1.4],[17,8],[21,14],[0,15]],d.cloth);
  line(c,[[0,.6],[13,1.7],[28,5.5]],d.hem,1.15);
  clothDevice(c,9,7,.76,art,d);c.restore();c.restore();
}
function tether(c:Brush,x:number,tip:Pt,tension:number,d:Dye):void{
  plate(c,[[x-2,1],[x-1,-4],[x+1,-4],[x+2,2]],d.shaft);
  curve(c,tip,[(tip[0]+x)/2,tip[1]*.5+(1-tension)*12],[x,-2],'#c1a37a',1.15);
}
function standard(c:Brush,t:number,d:Dye,art:CampaignArt,cut:boolean):void{
  const release=cut?ease(t,.27,.72):0,plant=cut?1:ease(t,0,.35);
  const unfurl=cut?1-.57*release:ease(t,.13,.57);
  shade(c,25,plant*.48);
  c.save();c.translate(-3,0);c.rotate(-.24*(1-plant)+release*1.16);
  c.scale(1,.3+.7*plant);
  pole(c,0,0,41,d);
  c.save();c.translate(-10,-35);c.scale(1,Math.max(.11,unfurl));
  cloth(c,22,27,t,d,true);clothDevice(c,11,10,.91,art,d);c.restore();
  line(c,[[-13,-36],[13,-37]],ink,2.7);line(c,[[-13,-36.4],[13,-37.4]],d.hem,1.3);
  c.restore();
  const a=-.24*(1-plant)+release*1.16,tip:Pt=[-3+Math.sin(a)*31*plant,-Math.cos(a)*31*plant];
  tether(c,-23,tip,plant,d);
  if(!cut||t<.29)tether(c,22,tip,plant,d);
  else{
    const u=ease(t,.28,.64);
    curve(c,tip,[tip[0]+6,tip[1]+4],[tip[0]+10*(1-u),tip[1]+7+6*u],d.hem,1.15);
    curve(c,[22,0],[18,-8*(1-u)],[13,-7*(1-u)],d.hem,1.15);
  }
}
function chain(c:Brush,x:number,top:number,bottom:number,d:Dye):void{
  line(c,[[x,top],[x,bottom]],iron,2.6);
  for(let y=top+1;y<bottom-1;y+=3.7)line(c,[[x-.5,y],[x+.7,y+1.5]],d.hem,.95);
}
function battlement(c:Brush,x:number,h:number,d:Dye):void{
  plate(c,[[x-4,2],[x-4,-h-3],[x-1.8,-h-3],[x-1.8,-h],[x+.7,-h],[x+.7,-h-3],[x+3.7,-h-3],[x+3.7,2]],iron);
  line(c,[[x-3,-h+2],[x-3,.5],[x+2,.5]],steel,1);
  for(let y=-h+6;y<0;y+=7)line(c,[[x-3,y],[x+3,y+.6]],'#787267',.78);
}
function wall(c:Brush,t:number,d:Dye,art:CampaignArt,lower:boolean):void{
  const brace=lower?1:ease(t,.015,.30),hoist=lower?1-ease(t,.28,.74):ease(t,.18,.59);
  shade(c,25,brace*.43);
  c.save();c.scale(1,.35+.65*brace);
  battlement(c,-18,25,d);battlement(c,18,25,d);
  line(c,[[-18,-23],[0,-27],[18,-23]],ink,3.5);line(c,[[-17,-24],[0,-27],[17,-24]],steel,1.25);
  const y=-5-13*hoist;
  chain(c,-10,-24,y,d);chain(c,10,-24,y,d);
  c.save();c.translate(0,y);c.rotate(lower?(1-hoist)*.52:.1*(1-hoist));
  plate(c,[[-12,-2],[-8,-5],[8,-5],[12,-2],[10,7],[0,12],[-10,7]],d.lit);
  plate(c,[[-10,-2],[9,-2],[8,5],[0,10],[-8,5]],d.cloth,d.hem);
  clothDevice(c,0,2,.75,art,d);c.restore();
  if(lower){const u=ease(t,.53,.9);c.save();c.globalAlpha*=Math.sin(u*Math.PI);for(let j=0;j<4;j++)oval(c,(j-1.5)*(5+5*u),1-3*Math.sin(u*Math.PI+j*.4),1.4,1,d.shaft);c.restore();}
  c.restore();
}
function city(c:Brush,t:number,d:Dye,art:CampaignArt):void{
  const rise=ease(t,.01,.31);shade(c,33,rise*.45);
  for(const side of [-1,1]){
    c.save();c.scale(side,1);c.scale(1,.22+.78*rise);pole(c,34,0,48,d);c.restore();
  }
  for(let j=0;j<3;j++){
    const unfold=ease(t,.12+j*.09,.41+j*.09);
    if(unfold<.005)continue;
    const x=(j-1)*21,y=-44+(j===1?7:2),w=j===1?22:16;
    c.save();c.translate(x-w/2,y);c.scale(1,unfold);
    cloth(c,w,j===1?28:20,t+j*.18,d,j!==1);
    if(j===1)clothDevice(c,w/2,11,.94,art,d);else line(c,[[w*.5,3],[w*.5,11]],d.hem,1.5);
    c.restore();
  }
  c.save();c.globalAlpha*=rise;curve(c,[-34,-46],[0,-28],[34,-46],d.hem,1.75);c.restore();
}
export function paintCampaign(c:Brush,f:EffectVoiceFlash,t:number,art:CampaignArt):void{
  const [thread,shaft]=threads[art.crest],color=f.color||'#c2a464';
  const d:Dye={cloth:mixHex(color,'#241f22',.46),lit:mixHex(color,'#c5ad86',.20),hem:mixHex(thread,'#ae8552',.44),thread,shaft};
  c.save();c.translate(f.pos.x,f.pos.y);c.lineJoin='round';c.lineCap='round';
  c.globalAlpha*=ease(t,0,.09)*(1-ease(t,.78,1));
  const route=art.beat.startsWith('to_'),beat=route?art.beat.slice(3) as CampaignWorks:art.beat;
  if(route){
    const a=f.facing??0,dx=Math.cos(a),dy=Math.sin(a),travel=ease(t,.05,.52);
    for(let j=0;j<3;j++){
      const u=ease(t,j*.095,j*.095+.41);c.save();c.globalAlpha*=Math.sin(u*Math.PI);
      c.translate(dx*(u*17+j*2),dy*(u*17+j*2));c.rotate(a);
      line(c,[[-3,-1.6],[0,0],[-3,1.6]],thread,.95);c.restore();
    }
    c.translate(dx*(6+8*travel),dy*(6+8*travel));c.scale(.55,.55);
  }
  if(beat==='picket')picket(c,t,d,art);
  if(beat==='tent'||beat==='cut')standard(c,t,d,art,beat==='cut');
  if(beat==='wall'||beat==='lower')wall(c,t,d,art,beat==='lower');
  if(beat==='city')city(c,t,d,art);
  c.restore();
}
