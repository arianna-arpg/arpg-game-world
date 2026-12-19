import { bodySprite, spriteHalf } from './body';
import type { FoldAnimal, FoldMotion, FoldPhase } from '../../data/foldArt';
import type { World } from '../../engine/world';
import type { Doodad } from '../../engine/levelgen';
import type { EffectVoiceFlash } from './effectVoice';

type Brush = CanvasRenderingContext2D;
const tau=Math.PI*2;
function ease(v:number):number {const t=Math.max(0,Math.min(1,v));return t*t*(3-2*t);}
function line(c:Brush,points:number[],color:string,width=1.5):void {
  c.beginPath();c.moveTo(points[0],points[1]);
  for(let i=2;i<points.length;i+=2)c.lineTo(points[i],points[i+1]);
  c.strokeStyle=color;c.lineWidth=width;c.stroke();
}
function plate(c:Brush,points:number[],fill:string,edge='#3b3029'):void{
  c.beginPath();c.moveTo(points[0],points[1]);for(let i=2;i<points.length;i+=2)c.lineTo(points[i],points[i+1]);
  c.closePath();c.fillStyle=fill;c.fill();c.strokeStyle=edge;c.lineWidth=1;c.stroke();
}
function oval(c:Brush,x:number,y:number,rx:number,ry:number,color:string):void{
  c.beginPath();c.ellipse(x,y,rx,ry,0,0,tau);c.fillStyle=color;c.fill();
}
function rope(c:Brush,x:number,y:number,cx:number,cy:number,ex:number,ey:number,color:string,width=1.4):void{
  c.beginPath();c.moveTo(x,y);c.quadraticCurveTo(cx,cy,ex,ey);c.strokeStyle=color;c.lineWidth=width;c.stroke();
}
function bell(c:Brush,x:number,y:number,scale:number,tilt:number,clapper:number):void{
  c.save();c.translate(x,y);c.rotate(tilt);c.scale(scale,scale);
  line(c,[0,-4,0,1],'#cead78',1.9);
  line(c,[0,3,clapper,12],'#554535',1.4);oval(c,clapper,12,2,2.3,'#c29d69');
  c.beginPath();c.moveTo(-7,9);c.quadraticCurveTo(-4.8,6,-4.2,2);
  c.bezierCurveTo(-3,-3,3,-3,4,1.5);c.quadraticCurveTo(4.4,6,7,9);c.lineTo(7,10.3);c.quadraticCurveTo(0,12,-7,10.3);c.closePath();
  c.fillStyle='#a8834f';c.fill();c.strokeStyle='#493c2f';c.lineWidth=1;c.stroke();
  line(c,[-5.8,9,0,9.7,5.8,9],'#edcf8a',1.35);line(c,[-2.7,2,-3.7,5],'#dfc58b',1.3);c.restore();
}
function straw(c:Brush,x:number,y:number,len:number,angle:number,col:string):void{
  c.save();c.translate(x,y);c.rotate(angle);
  line(c,[0,0,1,-len*.62,0,-len],col,.92);
  for(let i=0;i<3;i++){const h=-len*(.44+i*.15);
    line(c,[.65,h,-2.2,h-2.9],col,1.1);line(c,[.75,h,3,h-2.4],col,1.05);}
  c.restore();
}
function fragment(c:Brush,animal:FoldAnimal,x:number,y:number,angle:number,size:number,dark=false):void{
  c.save();c.translate(x,y);c.rotate(angle);c.scale(size,size);
  if(animal==='feather'){
    plate(c,[-4,3,-1,0,0,-3,5,-5,4,-1,2,1,1,.4,-1,2],dark?'#68565b':'#ccb496');
    line(c,[-5,4,4,-4],dark?'#a29789':'#eedaba',.8);
  }else if(animal==='yoke'){
    plate(c,[-5,0,-2,-2,4,-1,3,1,-3,2],dark?'#715449':'#ae8960');
    line(c,[-3,.2,2,-.4],dark?'#b4a293':'#e0bd87',.85);
  }else{
    const col=dark?'#8c7c79':'#e2d6b5';oval(c,-1,0,2.4,1.8,col);oval(c,.9,-1.2,2,2,col);oval(c,2.5,0,1.8,1.4,col);
    rope(c,-2.8,.7,-1.8,2.4,.5,1.2,dark?'#635c56':'#af9772',.78);
  }
  c.restore();
}
function print(c:Brush,animal:FoldAnimal,x:number,y:number,dir:number,col:string,size=1):void{
  c.save();c.translate(x,y);c.rotate(dir);c.scale(size,size);
  if(animal==='feather'){
    line(c,[-2,0,0,0,3,-2],col,1);line(c,[0,0,3.5,.1],col,1);line(c,[0,0,2,2.3],col,1);
  }else{
    const k=animal==='yoke'?1.35:1;c.scale(k,k);
    c.rotate(-.15);oval(c,0,-1.45,2.55,1.12,col);c.rotate(.32);oval(c,0,1.45,2.55,1.12,col);
  }c.restore();
}
function gate(c:Brush,phase:FoldPhase,t:number,time:number):void{
  const damage=phase==='withdraw'?ease((t-.1)/.62):phase==='feral'?1:0;
  const close=['held','gathered'].includes(phase)?ease((t-.08)/.68):0;
  const empty=phase==='empty'?ease(t/.78):0;
  const lash=phase==='raid'?Math.sin(tau*2*t)*Math.sin(Math.PI*t):0;
  oval(c,0,3,28,4,'rgba(37,29,23,.34)');
  // The two anchored end bays curl back in perspective; the woven gate hinges at the left stile.
  for(const side of [-1,1]){
    const x=side*18;line(c,[x,0,x+side*9,-5,x+side*11,-13],'#806448',2.8);
    line(c,[x,-6,x+side*10,-11],'#b19364',1.7);
    plate(c,[x-2,2,x-2,-16,x,-19,x+2,-16,x+2,1],'#8b6a49');
    line(c,[x-1,-12,x-1,-3],'#c4a476',1);
  }
  c.save();c.translate(-17,-1);c.rotate(-damage*.23);
  const width=13+21*close+5*damage;
  for(let i=0;i<4;i++){const x=width*i/3;
    line(c,[x,0,x+(.5-i*.25)*damage,-12+(i===3?damage*6:0)],'#816145',2.2);}
  for(let row=0;row<4;row++){
    const y=-2-row*2.45;
    const end=damage?width*(.62+.08*row):width;
    rope(c,0,y,end*.32,y-2.2,end*.54,y+.4,'#bb9668',1.5);
    rope(c,end*.54,y+.4,end*.77,y+1.7,end,y-damage*row,'#98744d',1.5);
  }c.restore();
  // The drover's hooked crook leans into the rail. A lost fold leaves the crook on the ground.
  c.save();c.translate(17,0);c.rotate(-.20+damage*1.51+empty*1.23+.04*lash);
  rope(c,0,0,1,-15,.3,-24,'#604c38',3);rope(c,.3,-24,-.3,-30,-4,-27,'#b9976d',2.2);
  rope(c,-4,-27,-7,-23,-3,-22,'#b9976d',2);line(c,[0,-15,2,-14,-.8,-12],'#ccba92',1.4);c.restore();
  const safe=phase==='held'||phase==='gathered';
  if(safe){c.save();c.globalAlpha*=close;for(let i=0;i<6;i++)straw(c,8+i*1.7,1.2,7+i%3,(i-3)*.17,'#c5b16e');
    line(c,[11,-2,17,-2],'#a38048',1.8);c.restore();}
  if(phase==='held'){
    c.save();c.translate(8,-10);c.rotate(-1.1*(1-close));line(c,[-4,0,9,0],'#aaa28b',2.6);
    oval(c,-4,0,1.2,1.2,'#e6d5a5');c.restore();
  }
  if(phase==='feral'||phase==='withdraw'){
    c.save();c.globalAlpha*=damage;for(let i=0;i<5;i++)print(c,'yoke',-8+i*7,6+(i%2)*4,.28,'#5b4d41',.76);
    for(let i=0;i<3;i++)line(c,[-4+i*4,2,1+i*4,4,4+i*4,4],'#c1a079',1.3);c.restore();
  }
  if(phase==='found'){
    const sway=Math.sin(time*1.8)*.7+(1-ease(t/.68))*3;
    rope(c,-18,-13,-23,-9,-22+sway,-5,'#a79267',1.4);fragment(c,'wool',-22+sway,-5,.2,.86);
  }
}
function court(c:Brush,phase:FoldPhase,t:number,time:number):void{
  const broken=phase==='broken'?ease((t-.12)/.6):0;
  const gone=['withdraw','held','empty','gathered'].includes(phase)?ease((t-.05)/.78):0;
  const swing=phase==='raid'?.84*Math.sin(t*14)*(.24+.76*Math.sin(Math.PI*t))+.16*Math.sin(time*2.4):
    phase==='found'?.18*Math.sin(time*2.2):0;
  oval(c,0,3,22,4,'rgba(34,27,25,.36)');
  line(c,[-17,2,-9,-28,-5,-32],'#725a41',4);line(c,[18,2,10,-23,8,-33],'#6c5340',4);
  line(c,[-12,-13,-8,-23],'#b49c71',1.4);line(c,[14,-9,10,-23],'#ac916a',1.25);
  const sag=broken*8+gone*3;
  plate(c,[-13,-29,-6,-32,6,-31+sag,14,-34+sag,11,-28+sag,3,-26+sag,-8,-27],'#8b6c4b');
  line(c,[-11,-28,-8,-30,-9,-26,-6,-29],'#cdb482',1.1);
  const fall=broken*18,off=gone*11;
  c.save();c.globalAlpha*=1-gone*.85;bell(c,2+off,-24+sag+fall+gone*8,1.12,swing+broken*.98+gone*.72,broken?5:Math.sin(swing)*5);
  c.restore();
  if(phase==='broken'&&t<.78){
    const q=ease((t-.16)/.57);oval(c,2+q*10,-11+q*14-Math.sin(Math.PI*q)*3.5,1.9,2.4,'#d0aa6b');
  }
  if(phase==='raid'&&t<.9){
    for(let i=0;i<4;i++){const q=ease((t-i*.08)/.64);
      c.save();c.globalAlpha*=Math.sin(Math.PI*q)*.85;
      print(c,'yoke',-12+8*i+4*q,3+q*13,1.13,'#d2af75',.9);c.restore();}
  }
}
export function drawFoldFixture(c:Brush,d:Doodad,w:World,time:number):void{
  const [,role,phase]=d.kind.split('_') as [string,string,FoldPhase];
  const f=w.flashes.find(f=>f.foldCue?.fixture&&f.fx==='world:fold_'+phase&&f.pos.x===d.pos.x&&f.pos.y===d.pos.y);
  const t=f?1-f.life/f.maxLife:1;
  c.save();c.translate(d.pos.x,d.pos.y);c.scale(d.radius/19,d.radius/19);c.lineCap='round';c.lineJoin='round';
  if((phase==='found'||phase==='feral') && f)c.globalAlpha*=ease(t/.23);
  if(role==='bell')court(c,phase,t,time);else gate(c,phase,t,time);
  if(role==='pen' && phase==='feral' && f){
    // Dust lifts along the old hoof ruts as loose chaff catches the wind.
    for(let i=0;i<6;i++){const q=ease((t-i*.035)/.8);
      c.save();c.globalAlpha*=Math.sin(Math.PI*q)*.8;
      straw(c,-14+i*5+q*13,5-q*(10+i%3*2),3.5+i%3,.4+q*1.2,'#ba9e76');c.restore();}
  }c.restore();
}
export function paintFold(c:Brush,f:EffectVoiceFlash,t:number,motion:FoldMotion):void{
  const cue=f.foldCue;if(!cue||cue.fixture)return;
  const r=cue.body??13,animal=cue.animal??'wool',dir=f.facing??0;
  const vx=Math.cos(dir),vy=Math.sin(dir),end=ease((1-t)/.21);
  c.save();c.translate(f.pos.x,f.pos.y);c.lineCap='round';c.lineJoin='round';
  if(motion==='turn' && cue.previous && t<.40){
    const q=ease(t/.40),half=spriteHalf(cue.previous.radius);
    c.save();c.globalAlpha*=1-q;c.rotate(cue.previousFacing??0);c.scale(1-q*.04,1+q*.04);
    c.drawImage(bodySprite(cue.previous),-half,-half);c.restore();
  }
  c.globalAlpha*=ease(t/.13)*end;
  if(motion==='trail'||motion==='touch'){
    // The paired prints actually lead toward the fold (or rally); the dark sole remains visible on bright grass.
    const dist=motion==='trail'?51:29;
    for(let i=0;i<6;i++){
      const q=ease((t-i*.068)/.28),step=r*.4+dist*(i+1)/6,side=(i%2?2.6:-2.6);
      const x=vx*step-vy*side,y=vy*step+vx*side+3;
      c.save();c.globalAlpha*=q;
      print(c,animal,x,y,dir,'#4d4235',1.13);print(c,animal,x-.4,y-.5,dir,motion==='trail'?'#c3a46c':'#b4bd84',.77);c.restore();
    }
    if(motion==='touch'){
      // Untwist the leather collar and shed the bit of material caught in the cord.
      const q=ease(t/.7),hand=cue.from??Math.PI,hx=Math.cos(hand),hy=Math.sin(hand);
      rope(c,hx*r*.28,hy*r*.28-3,hx*r*.7,-7+hy*5,hx*(r*.5+q*8),hy*(r*.45+q*8)-4,'#a58c62',1.6);
      fragment(c,animal,hx*(r*.45+q*7),hy*(r*.45+q*7)-4-5*Math.sin(Math.PI*q),q*.8,.85);
    }
  }else if(motion==='warning'){
    const q=ease(t),swing=Math.sin(t*(8+t*9))*(.13+.61*q);
    const a=cue.heading??dir,ax=Math.cos(a),ay=Math.sin(a);
    const x=(ax*.48-ay*.45)*r,y=(ay*.48+ax*.45)*r;
    bell(c,x,y,.28+.14*q,swing,-swing*3);
    // Strands tighten in the caller's direction, with a shadow against pale fleece.
    const len=r*(.55+1.15*q);
    rope(c,x,y,x+vx*len*.6,y+vy*len*.6+5*(1-q),x+vx*len,y+vy*len,'#71614a',1.7);
    rope(c,x,y-1,x+vx*len*.6,y+vy*len*.6+4*(1-q),x+vx*len,y+vy*len-1,'#dfbe7e',.9);
  }else if(motion==='turn'||motion==='leave'||motion==='lost'){
    const q=ease(t),lost=motion==='lost',away=motion==='leave';
    for(let i=0;i<(away?6:7);i++){
      const ang=i*2.399+.35,spread=r*(.48+q*(lost?.92:1.45));
      const x=Math.cos(ang)*spread+(away?vx*q*13:0),y=Math.sin(ang)*spread*.47+(away?vy*q*13:0)-Math.sin(Math.PI*q)*(lost?6:13)+q*4;
      fragment(c,animal,x,y,ang+q*(i%2?1:-1),.62+(i%3)*.18,away||(!lost&&i%3===1));
    }
    if(lost){
      const y=1-8*(1-q);
      rope(c,-8,y,-3,y+4,2,y+1,'#b29570',1.8);bell(c,4,y-1,.53,.23+q*.99,1);
    }else if(!away){
      // A broken yoke, dark hackles or crooked horn tips grow from the new body's shoulders.
      const rise=ease(t/.42);
      for(const side of [-1,1]){
        c.save();c.translate(side*r*.41,-r*.19);c.scale(side*rise,rise);
        if(animal==='feather'){for(let i=0;i<3;i++)fragment(c,'feather',1+i*2,-3-i*.7,-.9-i*.27,.94,true);}
        else{plate(c,[0,0,2,-5,6,-8,8,-8,5,-4,5,0,2,2],animal==='yoke'?'#b79573':'#9f8d74');}
        c.restore();
      }
    }
  }else if(motion==='home'){
    // The animal settles into its own feed: grain kernels, meadow hay or a thicker bound sheaf.
    const q=ease(t/.65);
    for(let i=0;i<7;i++){
      const x=-r*.6+(i*7%13)*r*.10,y=r*.5+Math.sin(i*2.7)*2-Math.sin(Math.PI*q)*(3+i%3);
      if(animal==='feather')oval(c,x,y,1.4,.95,i%2?'#d3a654':'#e4c17e');
      else straw(c,x,y,(animal==='yoke'?10:7)+i%3,(i-3)*.19+(1-q)*.25,'#c8b877');
    }
    if(animal==='yoke')rope(c,-4,r*.36,0,r*.44,4,r*.33,'#a68454',1.5);
  }
  c.restore();
}
