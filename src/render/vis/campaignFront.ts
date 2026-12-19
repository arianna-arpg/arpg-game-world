import {mixHex} from '../../core/math';
import {REGALIA_CUTS, type RegaliaArt, type FrontArt, type TributeMark} from '../../data/campaignFrontArt';
import type {CampaignCrest} from '../../data/campaignArt';
import {paintCampaignDevice} from './campaignStandard';
import type {EffectVoiceFlash} from './effectVoice';

type Ctx=CanvasRenderingContext2D;
type Path=readonly (readonly [number,number])[];
const ink='#322924',gold='#d7b87c',paper='#dbc59b',iron='#58565a',light='#b3aaa0',ash='#6c625c';
function ease(t:number,a:number,b:number):number{
  const u=Math.max(0,Math.min(1,(t-a)/(b-a)));return u*u*(3-2*u);
}
function path(c:Ctx,p:Path):void{
  c.beginPath();c.moveTo(...p[0]);for(let i=1;i<p.length;i++)c.lineTo(...p[i]);
}
function plate(c:Ctx,p:Path,fill:string,edge=ink):void{
  path(c,p);c.closePath();c.fillStyle=fill;c.fill();c.strokeStyle=edge;c.lineWidth=.9;c.stroke();
}
function stroke(c:Ctx,p:Path,col:string,width=1):void{
  path(c,p);c.strokeStyle=col;c.lineWidth=width;c.stroke();
}
function oval(c:Ctx,x:number,y:number,rx:number,ry:number,col:string):void{
  c.beginPath();c.ellipse(x,y,rx,ry,0,0,Math.PI*2);c.fillStyle=col;c.fill();
}
function shield(c:Ctx,x:number,y:number,scale:number,angle:number,id:CampaignCrest,color:string):void{
  c.save();c.translate(x,y);c.rotate(angle);c.scale(scale,scale);
  plate(c,[[-8,-8],[0,-10],[8,-8],[7,2],[4,6],[0,9],[-5,6],[-8,1]],mixHex(color,ink,.3),gold);
  c.scale(.77,.77);paintCampaignDevice(c,id,color);c.restore();
}
function discover(c:Ctx,t:number,id:CampaignCrest,col:string):void{
  const open=ease(t,.04,.44),mark=ease(t,.25,.64);
  c.save();c.scale(.16+.84*open,1);
  plate(c,[[-15,-9],[-4,-12],[4,-9],[15,-12],[14,8],[3,12],[-5,9],[-15,12]],paper);
  stroke(c,[[-4,-11],[-5,8]],'#998665');stroke(c,[[4,-8],[3,11]],'#a59570');
  stroke(c,[[-14,4],[-10,2],[-7,4],[-6,2]],'#657467',1.3);
  stroke(c,[[6,-4],[9,-6],[11,-4],[13,-7]],'#847b66');
  c.globalAlpha*=mark;oval(c,0,.5,7*mark+.01,6*mark+.01,mixHex(col,ink,.4));
  c.scale(.72,.72);paintCampaignDevice(c,id,col);c.restore();
}
function advance(c:Ctx,t:number,id:CampaignCrest,col:string,a:number):void{
  const dx=Math.cos(a),dy=Math.sin(a);
  for(let j=0;j<4;j++){
    const u=ease(t,.025+j*.073,.17+j*.073),k=(j-2)*5.5,s=j%2?2:-2;
    c.save();c.globalAlpha*=u;c.translate(dx*k-dy*s,dy*k+dx*s+7);c.rotate(a+Math.PI/2);
    oval(c,0,-1,1.6,2.8,'#cfb886');oval(c,0,2.5,1.25,.8,ink);c.restore();
  }
  const drop=ease(t,.29,.56),x=dx*8,y=dy*8;c.save();c.globalAlpha*=drop;c.translate(x,y-9*(1-drop));
  plate(c,[[-2,8],[-2,-9],[1,-12],[2,6],[0,10]],'#988168');
  shield(c,0,-8,.72,-.06,id,col);c.restore();
}
function liberated(c:Ctx,t:number,id:CampaignCrest,col:string):void{
  const lift=ease(t,.22,.70);
  plate(c,[[-13,9],[-13,-4],[-9,-5],[-9,9]],'#8d7660');
  plate(c,[[11,8],[11,-1],[14,-2],[14,9]],'#8d7660');
  c.save();c.translate(-10,-3);c.rotate(-lift*1.26);
  plate(c,[[-2,-2],[24,-2],[24,1.5],[-2,1.5]],'#d0b88b');
  for(let i=2;i<23;i+=6)plate(c,[[i,-1.6],[i+3,-1.6],[i+1.5,1.2],[i-1,1.2]],mixHex(col,ink,.3),col);
  oval(c,0,0,1.4,1.4,iron);c.restore();
  const drop=ease(t,.20,.56);c.save();c.globalAlpha*=1-ease(t,.53,.79);shield(c,3+drop*4,1+drop*9,.55,drop*.98,id,col);c.restore();
  for(let j=0;j<3;j++){const u=ease(t,.46+j*.07,.74+j*.07);c.save();c.globalAlpha*=u;oval(c,-4+j*4,9-j*3,1.5,1,'#d9cba5');c.restore();}
}
function throne(c:Ctx,t:number,id:CampaignCrest,col:string):void{
  for(let j=0;j<3;j++){
    const u=ease(t,j*.08,.25+j*.08),w=15-j*3;
    c.save();c.globalAlpha*=u;c.translate(0,9-j*3+3*(1-u));
    plate(c,[[-w,0],[-w+4,-3],[w,-3],[w,0],[w-3,2],[-w,2]],j%2?'#a49987':'#82786b');c.restore();
  }
  const up=ease(t,.21,.61);c.save();c.translate(0,3);c.scale(1,.05+.95*up);c.globalAlpha*=up;
  plate(c,[[-9,-4],[-9,-19],[-5,-17],[0,-23],[5,-17],[9,-19],[9,-4]],mixHex(col,ink,.32),gold);
  plate(c,[[-10,-3],[-6,-6],[9,-6],[10,-2],[7,1],[-9,1]],mixHex(col,paper,.30));
  for(const s of [-1,1]){stroke(c,[[s*9,0],[s*9,-8]],gold,2);oval(c,s*9,-8,2,1.6,gold);}
  c.translate(0,-13);c.scale(.68,.68);paintCampaignDevice(c,id,col);c.restore();
}
function gutter(c:Ctx,t:number,id:CampaignCrest,col:string):void{
  const die=ease(t,.28,.7),h=(1-die)*(11+Math.sin(t*28)*2+4*Math.sin(ease(t,.12,.37)*Math.PI));
  if(h>.25){
    c.beginPath();c.moveTo(-6,1);c.bezierCurveTo(-9,-h*.5,-2,-h*.55,-2,-h);
    c.bezierCurveTo(3,-h*.84,0,-h*.36,5,-h*.68);c.bezierCurveTo(9,-h*.27,6,0,4,1);c.fillStyle='#ed8e46';c.fill();
    oval(c,0,0,3,Math.max(.2,h*.35),'#ffce70');
  }
  for(let j=0;j<3;j++){const u=ease(t,.36+j*.08,.85+j*.04);c.save();c.globalAlpha*=Math.sin(u*Math.PI)*.65;
    const x=Math.sin(j+u*4)*3;c.beginPath();c.moveTo(x,1-9*u);c.bezierCurveTo(x-5,-4-10*u,x+6,-7-10*u,x,-10-12*u);
    c.strokeStyle='#d2ccc0';c.lineWidth=1.3;c.stroke();c.restore();}
  plate(c,[[-9,0],[9,0],[6,5],[2,6],[-3,6],[-7,4]],iron);
  for(const s of [-1,1])stroke(c,[[s*4,5],[s*6,10]],light,1.7);
  oval(c,0,0,9,2,mixHex('#e99d46',ash,die));shield(c,0,5,.43,0,id,col);
}
function gate(c:Ctx,t:number,id:CampaignCrest,col:string):void{
  const rise=ease(t,0,.34),open=ease(t,.22,.72);
  c.save();c.translate(0,8*(1-rise));c.globalAlpha*=rise;
  plate(c,[[-16,11],[-16,-9],[-12,-15],[-5,-19],[5,-19],[12,-15],[16,-9],[16,11]],'#5f5b5b');
  plate(c,[[-11,11],[-11,-8],[-7,-13],[0,-16],[7,-13],[11,-8],[11,11]],'#302c36');
  for(const side of [-1,1]){
    c.save();c.scale(side,1);
    for(let j=0;j<3;j++)stroke(c,[[12,7-j*6],[15,7-j*6]],light,1);
    stroke(c,[[10,-12],[12,-15]],light,1);stroke(c,[[5,-15],[6,-18]],light,1);
    c.translate(11,0);c.transform(1-.82*open,.38*open,0,1,0,0);
    plate(c,[[0,10],[-10.7,10],[-10.7,-14],[-5,-12],[0,-8]],mixHex(col,ink,.50));
    for(let j=0;j<3;j++)stroke(c,[[-2-j*3,-8],[-2-j*3,8]],iron,.85);
    stroke(c,[[-10,-5],[0,-5]],gold,1.2);stroke(c,[[-10,4],[0,4]],gold,1.2);c.restore();
  }
  shield(c,0,-16,.60,0,id,col);c.restore();
}
/** The bow stays upright so its owner can be read at any compass angle. */
function wayKey(c:Ctx,t:number,id:CampaignCrest,col:string,bearing:number):void{
  const turn=ease(t,.06,.48),a=bearing-(1-turn)*.65;
  c.save();c.rotate(a);
  const drive=ease(t,.24,.60);
  c.translate(-3+3*drive,0);
  plate(c,[[-3,-1.7],[12,-1.7],[15,0],[12,1.7],[11,1.7],[11,5],[8,5],[8,2],[6.5,2],[6.5,4],[4.5,4],[4.5,1.7],[-3,1.7]],gold);
  stroke(c,[[0,-.6],[11,-.6]],'#fff0c4',.8);
  c.translate(-8,0);c.rotate(-a);
  shield(c,0,0,.72,0,id,col);c.restore();
  for(let i=0;i<2;i++){
    const u=ease(t,.31+i*.10,.72+i*.11);c.save();c.globalAlpha*=Math.sin(Math.PI*u);
    c.rotate(bearing);const x=13+i*3+6*u;
    stroke(c,[[x-2,-1.8],[x,0],[x-2,1.8]],gold,1.2);c.restore();
  }
}
export function drawCampaignGate(c:Ctx,pos:{x:number;y:number},crest:CampaignCrest,col:string,t:number,radius:number):void{
  c.save();c.translate(pos.x,pos.y);c.lineCap='round';c.lineJoin='round';
  const scale=radius/18;c.scale(scale,scale);c.globalAlpha*=ease(t,0,.13);
  const u=ease(t,.18,.74);
  oval(c,0,10,18,4,'#393431');
  plate(c,[[-14,9],[13,9],[18,13],[16,15],[-18,15],[-19,13]],'#857867');
  stroke(c,[[-16,12],[16,12]],'#c4b49c',1);
  gate(c,t,crest,col);
  if(u>.01){
    c.save();c.globalAlpha*=u*.6;
    const glow=c.createRadialGradient(0,8,0,0,8,9);glow.addColorStop(0,mixHex(col,gold,.45));glow.addColorStop(1,'transparent');
    c.translate(0,5);c.scale(1,.38);c.fillStyle=glow;c.fillRect(-10,-2,20,21);c.restore();
  }
  c.restore();
}
function coronet(c:Ctx,t:number,id:CampaignCrest,col:string,radius:number):void{
  const cut=REGALIA_CUTS[id],join=ease(t,.06,.50),settle=ease(t,.32,.60);
  c.save();c.translate(0,-Math.min(20,Math.max(6,radius*.33))-3*(1-settle));
  const scale=Math.max(.80,Math.min(1.28,radius/20));c.scale(scale,scale);
  // The pieces approach from either temple. Leave the eyes and weapon hand clear.
  for(const side of [-1,1]){
    c.save();c.scale(side,1);c.translate(4*(1-join),-1.5*(1-join));c.rotate((1-join)*.27);
    plate(c,cut.profile,cut.metal);
    plate(c,[[0,-.7],[5,-.6],[13,-3.6],[12,0],[6,2],[0,2.8]],mixHex(col,ink,.30),cut.metal);
    stroke(c,[[3,.9],[6,.6],[11,-1]],cut.metal,.7);
    c.restore();
  }
  c.save();const clasp=ease(t,.23,.57);c.translate(0,-7*(1-clasp));c.globalAlpha*=clasp;
  plate(c,[[-4.8,-2],[0,-8],[4.8,-2],[3,2],[0,4],[-3,2]],mixHex(col,ink,.42),cut.metal);
  c.translate(0,-1.8);c.scale(.45,.45);paintCampaignDevice(c,id,col);c.restore();
  // A brief glint crosses only the band after it locks.
  const u=ease(t,.47,.76);c.save();c.globalAlpha*=Math.sin(Math.PI*u);const x=-10+20*u;
  stroke(c,[[x-1,-1],[x+1,-3]],'#fff2ca',1.2);c.restore();c.restore();
}
function fieldHorn(c:Ctx,t:number,id:CampaignCrest,col:string,a:number):void{
  const cut=REGALIA_CUTS[id],lift=ease(t,0,.42),angle=a-.37*(1-lift);
  c.save();c.translate(0,3*(1-lift));c.rotate(angle);
  c.beginPath();c.moveTo(-11,4);c.bezierCurveTo(-3,4,2,1.7,9,-6);c.lineTo(12,4);c.bezierCurveTo(1,7,-4,8,-11,6);c.closePath();
  c.fillStyle=mixHex(cut.metal,'#573c29',.41);c.fill();c.strokeStyle=ink;c.lineWidth=1.1;c.stroke();
  stroke(c,[[-10,4.7],[-4,5],[2,3.5],[7,-.5]],cut.metal,1.25);
  stroke(c,[[-10,4],[-10,6]],cut.metal,2.3);
  c.save();c.translate(10.4,-1);c.rotate(-.29);oval(c,0,0,2.9,6.2,cut.metal);oval(c,.7,0,1.65,4.9,ink);c.restore();
  for(let j=0;j<2;j++){
    const u=ease(t,.26+.18*j,.62+.18*j);c.save();c.globalAlpha*=Math.sin(Math.PI*u)*.85;
    c.beginPath();c.arc(9,-1,6+u*9,-.57,.55);c.strokeStyle=cut.metal;c.lineWidth=1.2;c.stroke();c.restore();
  }
  // Gravity holds the small livery straight although the bell follows the leader.
  c.translate(-2,5);c.rotate(-angle);c.rotate(.12*Math.sin(t*13)*(1-ease(t,.50,.88)));
  plate(c,[[-4.3,0],[4.3,0],[4,5],[.7,8],[-4,5]],mixHex(col,ink,.26),cut.metal);
  c.translate(0,3.2);c.scale(.37,.37);paintCampaignDevice(c,id,col);c.restore();
}
function tribute(c:Ctx,t:number,id:CampaignCrest,col:string,drops:readonly TributeMark[]):void{
  const cut=REGALIA_CUTS[id],open=ease(t,.18,.49),tip=ease(t,.32,.63),withdraw=ease(t,.61,.88);
  c.save();c.translate(-5,-13-3*ease(t,0,.22));c.rotate(-.14+.96*tip);
  c.globalAlpha*=1-withdraw;
  c.beginPath();c.moveTo(-4,-5);c.bezierCurveTo(-5,-1,-11,2,-8,7);c.bezierCurveTo(-4,11,8,9,8,5);c.bezierCurveTo(9,2,4,-1,4,-5);
  c.closePath();c.fillStyle=mixHex(col,'#493124',.55);c.fill();c.strokeStyle=ink;c.lineWidth=1.1;c.stroke();
  oval(c,0,-4.8,3.3+2.1*open,.8+1.4*open,cut.metal);oval(c,0,-4.9,2.8+1.7*open,.55+open,ink);
  stroke(c,[[-4,-3],[-7-open*2,-5+open*3],[-9-open,-3+open*3]],cut.metal,1);
  c.save();c.translate(0,3);c.scale(.47,.47);paintCampaignDevice(c,id,col);c.restore();c.restore();
  // Fall onto the real drops. The little cuts match the skill, support and Memory mints.
  for(const [j,mark] of drops.entries()){
    const k=j/Math.max(1,drops.length-1),begin=.24+.23*k,end=.58+.20*k;
    const u=ease(t,begin,end);
    if(!u)continue;
    const x=-3+(mark.x+3)*u,y=-18+(mark.y+18)*u-(8+3*(j%3))*Math.sin(Math.PI*u);
    c.save();c.translate(x,y);c.rotate((j%3-1)*.25+.75*(1-u));
    c.globalAlpha*=ease(t,begin,begin+.06)*(1-ease(t,end,end+.13));
    if(mark.kind==='memory'){
      plate(c,[[-3,-2],[-.5,-1.4],[.1,-.8],[1,-1.5],[3,-2],[3,1.8],[.1,2.6],[-3,1.8]],'#dbcaa5');
      stroke(c,[[0,-.8],[0,1.8]],'#856951',.7);
    }else if(mark.kind==='support'){
      plate(c,[[-2.6,-1.3],[0,-3],[2.7,-1.4],[2.6,1.3],[0,3],[-2.5,1.3]],mixHex(cut.stone,'#99bcab',.48));
      stroke(c,[[-1.5,-.8],[0,-1.8],[1.4,-.7]],'#fff2ce',.7);
    }else{
      plate(c,[[0,-3],[2.4,-.5],[1.5,1.6],[0,3],[-2.3,-.3]],cut.stone);
      stroke(c,[[-1,-.5],[0,-2],[.7,-.6]],'#fff2ce',.75);
    }
    c.restore();
  }
}
export function paintRegalia(c:Ctx,f:EffectVoiceFlash,t:number,art:RegaliaArt):void{
  c.save();c.translate(f.pos.x,f.pos.y);c.lineCap='round';c.lineJoin='round';
  c.globalAlpha*=ease(t,0,.10)*(1-ease(t,.79,1));
  const col=f.color||gold;
  if(art.beat==='crown')coronet(c,t,art.crest,col,f.radius);
  if(art.beat==='horn')fieldHorn(c,t,art.crest,col,f.chartBearing??0);
  if(art.beat==='tribute')tribute(c,t,art.crest,col,f.tributeDrops??[]);
  c.restore();
}
function emptyThrone(c:Ctx,t:number,id:CampaignCrest,col:string):void{
  const split=ease(t,.22,.57),drop=ease(t,.41,.75);
  // Clip the same assembled seat that marked the founding of this campaign.
  for(const s of [-1,1]){
    c.save();c.translate(s*3*split,3*drop);c.rotate(s*(.10*split+.47*drop));
    path(c,s<0?[[-19,-25],[1,-25],[-1,-15],[1,-11],[-2,-7],[0,-3],[0,1],[-19,1]]:[[1,-25],[19,-25],[19,1],[0,1],[0,-3],[-2,-7],[1,-11],[-1,-15]]);
    c.closePath();c.clip();throne(c,1,id,col);c.restore();
  }
  c.save();c.beginPath();c.rect(-19,1,38,13);c.clip();throne(c,1,id,col);c.restore();
  c.save();c.translate(3+9*drop,-12+19*drop);c.rotate(.88*drop);
  c.globalAlpha*=ease(t,.24,.45);plate(c,[[-5,-3],[-2,-1],[0,-5],[2,-1],[5,-3],[4,2],[-4,2]],REGALIA_CUTS[id].metal);c.restore();
}
export function paintFront(c:Ctx,f:EffectVoiceFlash,t:number,art:FrontArt):void{
  c.save();c.translate(f.pos.x,f.pos.y);c.lineJoin='round';c.lineCap='round';
  const col=f.color||gold,id=art.crest;
  c.globalAlpha*=ease(t,0,.105)*(1-ease(t,.79,1));
  if(art.beat==='discover')discover(c,t,id,col);
  if(art.beat==='reach')advance(c,t,id,col,f.chartBearing??-.45);
  if(art.beat==='free')liberated(c,t,id,col);
  if(art.beat==='throne')throne(c,t,id,col);
  if(art.beat==='broken')emptyThrone(c,t,id,col);
  if(art.beat==='gutter')gutter(c,t,id,col);
  if(art.beat==='gate')wayKey(c,t,id,col,f.chartBearing??0);
  if(art.beat==='overrun'){
    const push=ease(t,.22,.53),fall=ease(t,.39,.75);
    stroke(c,[[-12,9],[12,9]],iron,2);
    if(f.campaignRival){c.save();c.globalAlpha*=1-.84*fall;shield(c,1+12*fall,-2+9*fall,.96,.98*fall,f.campaignRival.crest,f.campaignRival.color);c.restore();}
    c.save();c.globalAlpha*=ease(t,.09,.40);shield(c,-18+17*push,-3-2*Math.sin(push*Math.PI),1.02,.15*(1-push),id,col);c.restore();
  }
  if(f.chartBearing!==undefined && art.beat!=='reach' && art.beat!=='gate'){
    c.save();c.rotate(f.chartBearing);c.globalAlpha*=ease(t,.26,.53);
    const d=18+3*ease(t,.30,.72);plate(c,[[d,-2.1],[d+5,0],[d,2.1],[d+1,0]],gold);c.restore();
  }
  c.restore();
}
