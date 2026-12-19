import type { QuickArt, QuickGround } from '../../data/quickeningArt';
import type { EffectVoiceFlash } from './effectVoice';

type Brush = CanvasRenderingContext2D;
type Point = readonly [number, number];
const dark = '#392e28', gilt = '#dfb956', sun = '#fff1ac', shadow = '#755d37';
const tau = Math.PI*2;
function ease(t:number,lo:number,hi:number):number {
  const u=Math.max(0,Math.min(1,(t-lo)/(hi-lo))); return u*u*(3-2*u);
}
function path(c:Brush, points:readonly Point[]):void {
  c.beginPath();c.moveTo(...points[0]);for(let n=1;n<points.length;n++)c.lineTo(...points[n]);
}
function stroke(c:Brush, p:readonly Point[], color:string, width:number):void {
  path(c,p);c.strokeStyle=color;c.lineWidth=width;c.stroke();
}
function face(c:Brush,p:readonly Point[],fill:string,edge=dark):void {
  path(c,p);c.closePath();c.fillStyle=fill;c.fill();c.strokeStyle=edge;c.lineWidth=.82;c.stroke();
}
function ellipse(c:Brush,x:number,y:number,rx:number,ry:number,color:string):void{
  c.beginPath();c.ellipse(x,y,rx,ry,0,0,tau);c.fillStyle=color;c.fill();
}
/** A little piece of country with its root permanently at (0,0). The relief map,
 *  soil and Echo all borrow this geometry, at different scales and depths. */
function groundPiece(c:Brush,ground:QuickGround,openness:number):void {
  if(openness<=.012)return;
  c.save();c.scale(.62+.38*openness,openness);
  if(ground==='grain'){
    for(const [offset,angle,h] of [[-2,-.42,14],[1,.09,19],[3,.4,12]]){
      c.save();c.translate(offset,0);c.rotate(angle);
      stroke(c,[[0,0],[1,-h*.5],[0,-h]],'#6c5a32',1.9);
      stroke(c,[[.4,-1],[1.4,-h*.6],[0,-h-2]],'#f0cc71',.95);
      for(let i=0;i<3;i++){
        const y=-h+i*2.6;
        face(c,[[0,y+3],[-3.4,y],[-3.9,y-3],[0,y]],i%2?'#cb9748':'#e8bb63');
        face(c,[[.3,y+2.5],[3,y],[3.1,y-3.2],[.1,y]],'#eccb76');
      }
      c.restore();
    }
  }else if(ground==='wood'){
    face(c,[[-4,1],[-1,-4],[0,-10],[-4,-15],[-3,-17],[2,-12],[5,-18],[6,-18],[4,-10],[2,-6],[3,-1]],'#816440');
    stroke(c,[[-2,0],[1,-6],[2,-11],[5,-16]],'#e1bb65',1.05);
    for(const [x,y,a] of [[-3,-13,-.9],[3,-12,.85],[5,-17,.55],[1,-7,-1.05]]){
      c.save();c.translate(x,y);c.rotate(a);
      face(c,[[0,1],[-3,-1],[-3.3,-4],[0,-8],[2.8,-4],[2.4,-1]],'#718451');
      stroke(c,[[0,0],[0,-6.5]],'#ddcf81',.9);c.restore();
    }
  }else if(ground==='ice'){
    for(const [x,a,h] of [[-2,-.55,12],[2,.18,20],[4,.68,10]]){
      c.save();c.translate(x,0);c.rotate(a);
      face(c,[[-2,0],[-2.6,-h+4],[.4,-h],[3,-h+5],[2.2,-1]],'#71aab1','#465761');
      face(c,[[-2.6,-h+4],[.4,-h],[.5,-3],[-2,0]],'#c8e2d7','#9cbab3');
      stroke(c,[[.5,-h+1],[1,-3],[2.2,-1]],'#ffda83',1.1);c.restore();
    }
  }else{
    face(c,[[-6,1],[-6,-12],[-3,-16],[3,-17],[6,-13],[6,0]],'#827f74');
    face(c,[[3,-17],[6,-13],[6,0],[3,-3]],'#565954');
    face(c,[[-6,-12],[-3,-16],[3,-17],[2,-14],[-3,-12]],'#c4bba3');
    stroke(c,[[-4,-5],[-1,-7],[-2,-10],[1,-12]],gilt,1.25);
    stroke(c,[[-7,0],[0,-2],[7,-.5]],'#bbab86',1.65);
  }
  c.restore();
}
// Tarnished seams run along the grain of the ground. Each branch arrives in order.
type Veins = readonly (readonly Point[])[];
const furrows:Veins=[
  [[-48,8],[-35,7],[-29,3],[-18,5],[-12,2],[-8,3]],
  [[-32,18],[-24,16],[-17,17],[-9,13],[0,15],[11,11],[18,12],[29,7],[44,7]],
  [[5,-12],[13,-15],[22,-13],[29,-17],[39,-16]],
];
const veins:Record<QuickGround,Veins>={
  grain:furrows,
  wood:[[[-46,15],[-39,13],[-32,7],[-23,6],[-16,8],[-10,11],[1,12],[14,10],[18,12],[33,13],[44,9]],
    [[-23,6],[-19,2],[-18,-4],[-22,-10]],[[14,10],[21,2],[21,-7],[27,-12],[33,-16],[40,-17]]],
  stone:[[[-44,10],[-32,7],[-21,10],[-9,7],[3,11],[18,12],[31,9],[44,11]],
    [[-21,10],[-21,17],[-10,19],[6,16],[6,12]],[[18,12],[19,3],[30,0],[30,-10],[33,-16],[42,-18]]],
  ice:[[[-43,14],[-32,7],[-20,7],[-14,1],[-3,1],[8,8],[16,8],[22,12],[40,12]],
    [[-32,7],[-32,-1],[-37,-5]],[[8,8],[17,0],[17,-8],[24,-12],[25,-20]],[[22,12],[29,5],[29,-12],[33,-16],[40,-19]]],
};
function seam(c:Brush,points:readonly Point[],progress:number,brightness:number):void {
  if(progress<=.001)return;
  const end=Math.min(progress,1)*(points.length-1),whole=Math.floor(end),p:Point[]=points.slice(0,whole+1);
  if(whole+1<points.length){const a=points[whole],b=points[whole+1],u=end-whole;p.push([a[0]+(b[0]-a[0])*u,a[1]+(b[1]-a[1])*u]);}
  stroke(c,p,dark,3.8);stroke(c,p,shadow,2.4);
  c.save();c.globalAlpha*=brightness;stroke(c,p,gilt,1.15);const tip=p[p.length-1];ellipse(c,tip[0],tip[1],1.7,1,sun);c.restore();
}
function land(c:Brush,ground:QuickGround,t:number,rest:boolean):void {
  const seams=veins[ground];
  for(let j=0;j<seams.length;j++){
    const raw=rest?1-ease(t,.20+j*.06,.80+j*.06):ease(t,.025+j*.08,.47+j*.06);
    seam(c,seams[j],raw,rest?.9:1-ease(t,.72,1)*.65);
  }
  for(const [i,[x,y,k,turn]] of [[-32,7,.94,-.11],[18,12,.87,.14],[33,-16,.76,-.22],[-18,17,.59,.21]].entries()){
    const rise=rest?1-ease(t,.15+i*.07,.64+i*.07):ease(t,.15+i*.07,.53+i*.07);
    c.save();c.translate(x,y);c.rotate(turn);c.scale(k,k);
    ellipse(c,0,1,6*rise+.05,1.6*rise+.02,'rgba(32,25,16,.40)');groundPiece(c,ground,rise);c.restore();
  }
}
function chart(c:Brush,ground:QuickGround,t:number,closing:boolean,bearing?:number):void {
  const unfold=closing?1-ease(t,.44,.88):ease(t,.03,.43),rise=closing?1-ease(t,.13,.52):ease(t,.29,.66);
  const s=.31+.69*unfold;
  c.scale(1.13,1.13);c.rotate(-.12);ellipse(c,.5,6,12*s,2.3,'rgba(30,22,17,.34)');
  c.save();c.scale(s,1);
  face(c,[[-15,-3],[-5,-7],[2,-3],[14,-7],[15,4],[3,8],[-5,4],[-14,8]],'#c8ab78');
  face(c,[[-5,-7],[2,-3],[3,8],[-5,4]],'#a48c65');
  stroke(c,[[-12,3],[-8,0],[-5,1],[-1,-1],[4,2],[11,-2]],'#75684e',.8);
  stroke(c,[[-12,5],[-9,2],[-5,3],[-1,1],[4,4],[11,0]],'#e2cd97',.77);
  c.restore();
  if(bearing!==undefined){
    c.save();c.scale(s,1);c.translate(0,3);c.rotate(.12);
    const x=Math.cos(bearing)*10,y=Math.sin(bearing)*4,amount=closing?1-ease(t,.34,.71):ease(t,.25,.57);
    stroke(c,[[0,0],[x*.44*amount,y*.14*amount],[x*.62*amount,y*.71*amount],[x*amount,y*amount]],'#7b5734',1.1);
    ellipse(c,0,0,1.4,1,'#3c3a32');c.translate(x*amount,y*amount);
    face(c,[[0,-2.2],[2,0],[0,2.2],[-2,0]],sun,'#886a42');c.restore();
  }
  for(const [x,y,k] of [[-7,-1,.62],[4,-2,.80]]){
    c.save();c.translate(x*s,y);c.scale(k,k);groundPiece(c,ground,rise);c.restore();
  }
}
function shard(c:Brush,h:number,cooled=false):void {
  face(c,[[0,-h],[h*.42,-h*.19],[h*.23,h*.40],[-h*.32,h*.12]],cooled?'#998b74':'#dfa744','#594836');
  face(c,[[0,-h],[h*.42,-h*.19],[h*.03,-h*.09]],cooled?'#c1b8a5':'#fff0ae',cooled?'#8d8372':'#d5b875');
  face(c,[[0,-h],[h*.03,-h*.09],[-h*.32,h*.12]],cooled?'#aa9f89':'#edcc76',cooled?'#807a6e':'#bc9655');
}
function echo(c:Brush,t:number,art:QuickArt):void {
  const form=art.beat==='form',live=art.beat==='break',lift=ease(t,0,.34),split=ease(t,.2,.72),fall=ease(t,.59,.98);
  for(let i=0;i<5;i++){
    const a=(i+.3)*tau/5,spread=form?18+15*(1-lift):6+split*(16+i%3*3);
    const x=Math.cos(a)*spread,y=Math.sin(a)*spread*.7+(form?5-10*lift:-18*lift+23*fall);
    c.save();c.translate(x,y);c.rotate(a+.25+(form?.52*(1-lift):1.12*split));
    if(form){
      // Jagged plates zip to the edge of the actual disc. Their copper undersides
      // keep the silhouette readable against both the bright core and the champion rim.
      face(c,[[-5,-2],[-2,-5],[4,-6],[2,-2],[6,0],[1,2],[-4,2]],'#98744a');
      face(c,[[-5,-2],[-2,-5],[4,-6],[1,-3],[-1,-2]],'#ffeba6');
      stroke(c,[[-3,1],[1,0],[3,-1]],gilt,1.2);
    }else shard(c,4.6+i%2*2,art.beat==='spent');
    c.restore();
    if(form||live){
      const u=form?lift:1-split;
      c.save();c.globalAlpha*=u*.82;const wire:Point[]=[[x,y],[x*.73,y*.53-2],[x*.46+2,y*.50],[x*.30,y*.35-3]];
      stroke(c,wire,'#66513a',2.25);stroke(c,wire,sun,1.06);c.restore();
    }
  }
  if(live){
    const spill=ease(t,.33,.80);
    c.save();c.scale(.87,.90);seam(c,veins[art.ground][0],spill,1-fall*.65);c.restore();
    c.save();c.translate(17,9);c.scale(.68,.68);groundPiece(c,art.ground,spill);c.restore();
  }else if(art.beat==='spent'){
    for(let i=0;i<4;i++){
      const a=i*1.9,drift=ease(t,.43,.92);
      c.save();c.globalAlpha*=drift*(1-ease(t,.78,1))*.70;
      ellipse(c,Math.cos(a)*(8+drift*14),6+Math.sin(a)*4-drift*3,1+drift,.75,'#b9ad91');c.restore();
    }
  }else if(form){
    c.save();c.globalAlpha*=(1-ease(t,.36,.72));c.translate(-8,8);c.scale(.48,.48);groundPiece(c,art.ground,1-lift*.65);c.restore();
  }
}
export function paintQuickening(c:Brush,f:EffectVoiceFlash,t:number,art:QuickArt):void {
  c.save();c.translate(f.pos.x,f.pos.y);c.lineJoin='round';c.lineCap='round';
  c.globalAlpha*=ease(t,0,.11)*(1-ease(t,.79,1));
  if(art.beat==='wake'||art.beat==='rest'){
    c.scale(f.radius/53,f.radius/53);land(c,art.ground,t,art.beat==='rest');
  }else if(art.beat==='mapOpen'||art.beat==='mapClose')chart(c,art.ground,t,art.beat==='mapClose',f.chartBearing);
  else if(art.beat==='bearing'){
    // The wake runs underfoot. The champion's broken amber facets pass above it.
    c.translate(0,-12);c.rotate(f.facing??0);
    for(let i=0;i<3;i++){
      const start=i*.13,u=ease(t,start,start+.27),x=18-i*11+(1-u)*9;
      c.save();c.globalAlpha*=u*(1-ease(t,start+.43,start+.70));c.translate(x,i%2?2:-2);
      stroke(c,[[8,-2],[5,0],[8,1]],'#946e40',1.5);
      face(c,[[-6,.3],[-1,-4],[4,-3],[1,-.4]],'#f0d38c','#5b4836');
      face(c,[[-5,1.8],[1,.8],[4,-1],[2.5,3.1],[-1,4.2]],'#ca9557','#514335');
      stroke(c,[[-5,.4],[-1,-3.2],[2.6,-3.3]],sun,.95);
      c.restore();
    }
  }else{
    const k=Math.max(.72,Math.min(1.52,f.radius/13));c.scale(k,k);echo(c,t,art);
  }
  c.restore();
}
