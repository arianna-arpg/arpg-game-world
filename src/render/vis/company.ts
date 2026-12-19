import type { CompanyArt, CompanyDevice } from '../../data/companyArt';
import { paintCampaignDevice } from './campaignStandard';
import type { EffectVoiceFlash } from './effectVoice';

type C=CanvasRenderingContext2D;
type P=readonly [number,number];
const ink='#342b30', brass='#c8a264', light='#f5dca6', wood='#957052', steel='#b5b3b6', paper='#d2b98f';
function ease(t:number,a:number,b:number):number{
  const k=Math.max(0,Math.min(1,(t-a)/(b-a)));return k*k*(3-2*k);
}
function stroke(c:C,pts:readonly P[],dye:string,width=1.2):void{
  c.beginPath();c.moveTo(...pts[0]);for(let i=1;i<pts.length;i++)c.lineTo(...pts[i]);
  c.strokeStyle=dye;c.lineWidth=width;c.stroke();
}
function plate(c:C,pts:readonly P[],fill:string):void{
  c.beginPath();c.moveTo(...pts[0]);for(let i=1;i<pts.length;i++)c.lineTo(...pts[i]);
  c.closePath();c.fillStyle=fill;c.fill();c.strokeStyle=ink;c.lineWidth=1;c.stroke();
}
function oval(c:C,x:number,y:number,rx:number,ry:number,dye:string):void{
  c.beginPath();c.ellipse(x,y,rx,ry,0,0,Math.PI*2);c.fillStyle=dye;c.fill();c.strokeStyle=ink;c.lineWidth=1;c.stroke();
}
function emblem(c:C,d:CompanyDevice,x:number,y:number,scale:number):void{
  c.save();c.translate(x,y);c.scale(scale,scale);
  if(d.crest)paintCampaignDevice(c,d.crest,d.color);
  else{
    // Unregistered heraldry uses woven field stripes, never another faction's crest.
    for(let i=0;i<1+(d.weave%3);i++){const a=i*4-3;stroke(c,[[a-3,-4],[a+1,4]],light,2);}
    if(d.weave>=3)stroke(c,[[-6,1],[5,-2]],steel,1.4);
  }
  c.restore();
}
function shield(c:C,d:CompanyDevice,x:number,y:number,scale:number,tilt=0):void{
  c.save();c.translate(x,y);c.rotate(tilt);c.scale(scale,scale);
  plate(c,[[-7,-7],[0,-9],[7,-7],[6,2],[3,7],[0,9],[-5,5],[-7,1]],brass);
  plate(c,[[-5.2,-5.8],[0,-7],[5.2,-5.8],[4.4,1],[0,6],[-4,2]],d.color);
  emblem(c,d,0,-.5,.53);c.restore();
}
function drum(c:C,d:CompanyDevice,t:number):void{
  const up=ease(t,.06,.27),hit=(phase:number)=>Math.max(0,Math.sin((t-phase)*Math.PI*8))*up*(1-ease(t,.64,.87));
  c.translate(0,3*(1-up));
  stroke(c,[[-8,-2],[-5,-11],[0,-13],[6,-8],[8,-2]],wood,2.3);
  plate(c,[[-10,-3],[10,-3],[9,7],[4,10],[-6,8],[-9,6]],d.color);
  for(const x of [-8,-3,3])stroke(c,[[x,-2],[x+2,6],[x+5,-2]],paper,1);
  oval(c,0,-3,10,3.5,brass);oval(c,0,-3,8.4,2.5-.55*Math.max(hit(.2),hit(.32)),paper);
  emblem(c,d,0,4,.45);
  for(const side of [-1,1]){
    const h=hit(side<0?.2:.32);c.save();c.translate(side*11,-10);c.rotate(side*(-.5+.8*h));
    stroke(c,[[side*2,-1],[-side*7,0]],wood,1.8);oval(c,-side*7,0,1.9,1.7,light);c.restore();
  }
}
function spoor(c:C,t:number,near:boolean):void{
  for(let i=0;i<(near?3:5);i++){
    const a=i*.065,k=ease(t,a,a+.18)*(1-ease(t,.55+a,.77+a));
    if(k<=0)continue;c.save();c.globalAlpha*=k*.86;c.translate(i*5-9,(i%2?2.2:-2.2));
    oval(c,0,0,2.35,1.35,'#9b8c75');stroke(c,[[-3.3,-.7],[-3.4,.6]],'#b8a98c',1.2);c.restore();
  }
}
function depart(c:C,d:CompanyDevice,t:number,bearing:number):void{
  c.save();c.rotate(bearing);spoor(c,t,false);c.restore();
  const furl=ease(t,.10,.62),go=ease(t,.48,.91);
  c.translate(Math.cos(bearing)*12*go,Math.sin(bearing)*12*go-3);
  c.rotate(-.28+.75*furl);stroke(c,[[0,-14],[0,9]],wood,2.2);
  c.save();c.scale(1-.57*furl,1);plate(c,[[1,-13],[13,-12],[16,-6],[12,-2],[5,-4],[1,-5]],d.color);
  emblem(c,d,7,-8,.54);c.restore();stroke(c,[[-2,-8],[3,-7]],brass,1.4);
}
function breach(c:C,d:CompanyDevice,t:number):void{
  const thrust=ease(t,.09,.59),breakAt=ease(t,.39,.66);
  for(const s of [-1,1]){
    c.save();c.translate(s*5,8);c.rotate(s*(.13+1.02*breakAt));
    plate(c,[[-1.8,0],[-1.8,-15],[0,-18],[2,-15],[2,0]],wood);stroke(c,[[-1.5,-8],[1.5,-8]],brass,1.4);c.restore();
  }
  c.save();c.translate(-7+8*thrust,6-8*thrust);
  shield(c,d,0,0,.95,-.33+.35*thrust);c.restore();
}
function contest(c:C,ds:CompanyDevice[],t:number):void{
  const impact=ease(t,.12,.46), recoil=Math.sin(ease(t,.39,.84)*Math.PI)*1.9;
  for(let i=ds.length-1;i>=0;i--){
    const a=ds.length===2?(i===0?Math.PI:0):Math.PI+Math.PI*2*i/ds.length;
    const length=ds.length===2?14:Math.min(18,10+ds.length),dist=length-5*impact+recoil;
    shield(c,ds[i],Math.cos(a)*dist,Math.sin(a)*dist*.72,ds.length<4?.86:.65,Math.cos(a)*(-.33+.64*impact));
  }
  c.save();c.globalAlpha*=Math.sin(Math.PI*ease(t,.38,.64));
  for(const s of [-1,1])stroke(c,[[s,-5],[s*4,-9]],light,1.5);c.restore();
}
function battle(c:C,ds:CompanyDevice[],t:number):void{
  const join=ease(t,.12,.57),sway=Math.sin(Math.PI*ease(t,.48,.82))*.12;
  for(let i=0;i<ds.length;i++){
    const side=i%2?-1:1,off=i>1?(i-1)*2:0;
    c.save();c.translate(-side*(6+off),7);c.rotate(side*(.05+.58*join+sway));
    stroke(c,[[0,5],[0,-16]],wood,2);plate(c,[[0,-23],[2,-17],[0,-14],[-2,-17]],steel);
    plate(c,[[1,-15],[side*10,-16],[side*9,-11],[side*12,-6],[1,-9]],ds[i].color);
    emblem(c,ds[i],side*5,-12,.36);c.restore();
  }
}
function horn(c:C,d:CompanyDevice,t:number):void{
  const lift=ease(t,.07,.41),breath=Math.sin(Math.PI*ease(t,.32,.79));c.rotate(.30-.42*lift);
  plate(c,[[-13,-1],[-8,0],[-2,4],[5,3],[9,-1],[9,-6],[13,-8],[14,-2],[11,4],[6,8],[-1,8],[-7,4],[-13,2]],brass);
  stroke(c,[[-8,2],[-2,6],[4,5]],light,1.3);oval(c,11,-6,3.7,1.9,ink);
  c.save();c.translate(0,5);c.rotate(.22*(1-lift));plate(c,[[-4,0],[4,0],[3,8],[0,11],[-4,7]],d.color);
  emblem(c,d,0,4,.42);c.restore();c.globalAlpha*=breath;
  for(const s of [-1,1])stroke(c,[[11+s*2,-10],[11+s*4,-13-2*breath]],paper,1.2);
}
function capital(c:C,d:CompanyDevice,t:number):void{
  const drop=ease(t,.04,.40),turn=ease(t,.29,.67);c.translate(0,-4*(1-drop));
  plate(c,[[-10,-12],[-6,-8],[-3,-14],[1,-9],[5,-14],[7,-9],[11,-12],[9,-4],[-8,-4]],brass);
  for(const [x,tilt] of [[-3,-.44],[3,.40]]){
    c.save();c.translate(x,-4);c.rotate(tilt+(.7-.85*turn)*Math.sin(t*13));
    oval(c,0,1,2.5,2.5,brass);stroke(c,[[0,3],[0,13],[3,13],[3,10]],light,1.9);c.restore();
  }
  shield(c,d,0,-5,.46);
}
export function paintCompany(c:C,f:EffectVoiceFlash,t:number,art:CompanyArt):void{
  const ds=f.companyDevices;if(!ds?.length)return;
  c.save();c.translate(f.pos.x,f.pos.y);c.lineCap='round';c.lineJoin='round';
  c.globalAlpha*=ease(t,0,.13)*(1-ease(t,.79,1));
  switch(art.beat){
    case 'muster':c.scale(1.32,1.32);drum(c,ds[0],t);break;
    case 'spoor':c.rotate(f.facing??0);spoor(c,t,true);break;
    case 'depart':c.scale(1.2,1.2);depart(c,ds[0],t,f.chartBearing??0);break;
    case 'breach':breach(c,ds[0],t);break;
    case 'contest':contest(c,ds,t);break;
    case 'battle':battle(c,ds,t);break;
    case 'approach':horn(c,ds[0],t);break;
    case 'capital':capital(c,ds[0],t);break;
  }c.restore();
}
