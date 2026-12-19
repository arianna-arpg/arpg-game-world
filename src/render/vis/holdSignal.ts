import { HOLD_BLEND, holdWeights, type HoldSignal, type HoldWeights } from '../../engine/holdSignal';
import { transitRing } from '../../data/transit';
import { type Brush, arc, pose, pi, tau, sin, cos, sides, pale, bone, dusk } from './keeperBrush';
import { oval, panel, thread } from './odysseyBrush';

const ink='#17141f',amber='#ffc367',ruby='#ff624b',mint='#76ffdb';
const brass='#986441',coal='#3c2631';
type Art='spire'|'stone'|'rift'|'pyre'|'cache';
interface Style {color:string; shade:string; r:number; title:string}
const styles:Record<Art,Style>={
  spire:{color:'#9cdfff',shade:'#39668e',r:15,title:'Survey Spire'},
  stone:{color:'#91efcf',shade:'#237969',r:11,title:'Waystones'},
  rift:{color:'#da98ff',shade:'#804594',r:26,title:'Rifts'},
  pyre:{color:'#ffbb60',shade:'#af4a28',r:13,title:'Pyres'},
  cache:{color:'#ffe09d',shade:'#885538',r:14,title:'Caches'},
};
function artOf(s:HoldSignal):Art{
  switch(s.kind){
    case 'beacon': return s.face==='waystone'?'stone':'spire';
    case 'rift': return 'rift';
    case 'pyre': return 'pyre';
    case 'digsite': return 'cache';
  }
}

export function holdCount(s:HoldSignal):string{
  const art=artOf(s),title=styles[art].title;
  if(art==='spire')return s.frac>0?title+' · '+Math.round(100*s.frac)+'%':title;
  return title+' · '+s.filled+'/'+s.count;
}

function bloom(c:Brush,x:number,y:number,r:number,col:string,a:number){
  if(a<=.001)return;
  pose(c,x,y,0,a);
  const g=c.createRadialGradient(0,0,0,0,0,r);
  g.addColorStop(0,col);g.addColorStop(1,col+'00');
  c.fillStyle=g;c.fillRect(-r,-r,2*r,2*r);c.restore();
}
function shard(c:Brush,x:number,y:number,r:number,col:string){
  panel(c,[x-r,y,x,y-r*1.4,x+r,y,x,y+r*1.4],col,ink,.82);
  thread(c,x-r*.68,y,x-r*.3,y-r*.52,x,y-r,pale,.85);
}

// The same pause, collapse and sprint appear on the narrow gauge, its
// bearing and beside the tally. Motion communicates direction without hue.
function gesture(c:Brush,w:HoldWeights,t:number){
  if(w.contested){
    pose(c,0,0,0,w.contested);
    for(const s of sides){
      c.fillStyle=amber;c.fillRect(3*s-1.55,-5,3.1,10);
      c.fillStyle=bone;c.fillRect(3*s-1.55,-5,3.1,2);
    }
    c.restore();
  }
  if(w.draining){
    pose(c,0,1.2*sin(t*8),0,w.draining);
    panel(c,[-6,-3,0,0,6,-3,6,1,0,6,-6,1],ruby,ink,1);
    thread(c,0,-6,0,-4,0,0,ruby,3);c.restore();
  }
  if(w.recouping){
    pose(c,0,-sin(t*10),0,w.recouping);
    for(const y of [-4,1])panel(c,[-6,y+2,0,y-2,6,y+2,6,y+5,0,y+1,-6,y+5],mint,ink,.9);
    c.restore();
  }
}
function badge(c:Brush,w:HoldWeights,t:number){
  const strength=w.contested+w.draining+w.recouping;
  if(strength<=.001)return;
  pose(c,0,0,0,strength);
  panel(c,[-9,-5,0,-9,9,-5,9,5,0,9,-9,5],ink,'#bd9563',1);
  c.restore();gesture(c,w,t);
}
export function drawHoldBadge(c:Brush,s:HoldSignal,t:number){
  badge(c,holdWeights(s,t),t);
}

// A small engraved front lip. Its left-to-right length always measures
// banked charge. The response at the leading edge never changes that value.
function gauge(c:Brush,s:HoldSignal,w:HoldWeights,t:number,col:string){
  const r=transitRing(s.kind),width=r.radius*.82,at=width*(2*s.frac-1);
  pose(c,0,s.kind==='rift'?31:23,0,1-w.idle);
  panel(c,[-width-5,0,-width,-3.6,width,-3.6,width+5,0,width,3.6,-width,3.6],ink,'#aa875a',.92);
  if(s.frac>0){
    c.fillStyle=col;c.fillRect(-width,-1.85,width+at,3.7);
    c.fillStyle='#ffffff85';c.fillRect(-width,-1.85,width+at,.85);
    for(const [alpha,color] of [[w.draining,ruby],[w.recouping,mint],[w.contested,amber]] as const){
      if(!alpha)continue;
      pose(c,0,0,0,alpha);c.fillStyle=color;c.fillRect(-width,-1.8,width+at,3.6);c.restore();
    }
    for(let j=1;j<=3;j++){c.fillStyle='#20152294';c.fillRect(width*(j*.5-1),-2,1,4);}
  }
  const motion=w.building+w.recouping;
  if(motion){
    bloom(c,at,0,7,col,motion*(.4+.16*cos(9*t)));
    pose(c,at,0,0,motion);oval(c,0,0,1.1,2,pale);c.restore();
  }
  // The badge must never hide either the moving boundary or an empty bar.
  pose(c,width+11,0);c.scale(.76,.76);badge(c,w,t);c.restore();c.restore();
}

// A snag arrests the survey lens. The circuit has two interlocking jade
// leaves instead of the lone spire's optical vanes.
function beacon(c:Brush,stone:boolean,w:HoldWeights,t:number,k:number){
  const {color,shade}=styles[stone?'stone':'spire'];
  const lock=w.contested,loss=w.draining,rush=w.recouping,lit=w.building+rush;
  const h=stone?31.9:43.5,reach=stone?13:17;
  pose(c,0,-h);
  bloom(c,0,0,18+6*rush,color,.24+.24*lit);
  for(const sign of sides){
    pose(c,0,0);c.scale(sign,1);
    const p=reach*(.86+.1*sin(t*2))-5*lock+4*loss;
    if(stone){
      pose(c,4,14,0,.68+.25*lit);
      c.beginPath();c.moveTo(0,0);c.quadraticCurveTo(p,0,p,-21+loss*13);
      c.quadraticCurveTo(0,-14,0,0);c.fillStyle=shade;c.fill();c.strokeStyle=color;c.lineWidth=1.2;c.stroke();
      thread(c,0,0,3,-8,p,-20+loss*13,color,1);c.restore();
    }else{
      pose(c,p,loss*7,.2+loss*.74);
      panel(c,[-2,-8,2,-12,3,3,-2,8],shade,color,1);
      thread(c,-2,7,-5,12,1-p,19,brass,1.8);c.restore();
    }
    if(lock){
      pose(c,0,0,0,lock);
      panel(c,[p+3,-7,p-1,-6,p-6,0,p-1,6,p+3,7,p-1,0],amber,coal);
      c.restore();
    }
    c.restore();
  }
  if(lit){
    pose(c,0,0,0,lit);
    for(let j=0;j<4;j++){
      const u=(t*(.62+j*.08)+j*.25)%1;
      pose(c,0,0,0,sin(pi*u));shard(c,sin(u*pi*2+j*2)*5, (h-4)*(1-u),1.6,color);c.restore();
    }
    c.restore();
  }
  shard(c,0,0,3.7+k*1.8,color);
  if(loss){
    pose(c,0,0,0,loss);
    thread(c,-4,-6,3,-2,-1,1,coal,2);thread(c,-1,1,-4,4,4,6,ruby,1.7);
    for(let i=0;i<7;i++){
      const u=(t*1.1+i*.143)%1;
      pose(c,(i%2?1:-1)*(4+11*u),h*u*u,i+u*4,sin(pi*u));
      shard(c,0,0,1.7,ruby);c.restore();
    }
    c.restore();
  }
  if(rush){
    pose(c,0,0,0,rush);
    for(const sign of sides)thread(c,sign*6,h-6,sign*21,h*.38,0,-1,mint,1.7);
    for(let i=0;i<3;i++){
      const u=(t*1.7+i/3)%1;
      pose(c,0,-u*16,0,sin(pi*u));shard(c,0,0,2.6,mint);c.restore();
    }
    c.restore();
  }
  c.restore();
}

function seam(c:Brush,w:HoldWeights,t:number,k:number){
  const closed=w.contested,lost=w.draining,rush=w.recouping;
  const width=7+4*lost-4*k,light=styles.rift.color;
  bloom(c,0,0,25,'#a445fd',.38);
  // Laced into the lips of the same chasm, along the painter's local axis.
  for(let j=-2;j<=2;j++){
    const x=j*11,h=width*(1-.13*Math.abs(j));
    const lift=2*sin(t*3+j)+2.5*closed;
    for(const s of sides){
      shard(c,x,h*s,2.3,light);
      const x2=x+s*3,tip=(1-lost)*.5;
      thread(c,x,h*s,x2,lift+s*h*.5,x+6*tip,s*h*(1-2*tip),light,1.55);
      if(closed){
        pose(c,x,0,0,closed);thread(c,-3,-h,0,0,3,h,amber,1.7);
        thread(c,3,-h,0,0,-3,h,amber,1.7);c.restore();
      }
      if(lost){
        const u=(t*1.25+j*.34+s*.15+2)%1;
        pose(c,x,s*h,0,lost);panel(c,[-4,0,-1,-s*(4+u*3),3,0],ruby,coal,.8);
        pose(c,0,s*10*u,0,sin(pi*u));shard(c,0,0,1.8,ruby);c.restore();c.restore();
      }
    }
    if(rush){
      const q=(t*1.6-j*.16+1)%1;
      pose(c,x,0,0,rush*sin(pi*q));thread(c,-2,-h,4,2,2,h,mint,3);c.restore();
    }
  }
  if(lost){
    pose(c,0,0,0,lost);
    // The exposed depth opens along the fault between the loosened stitches.
    panel(c,[-25,0,-14,-2,-6,-1,1,-4,9,-2,14,-3,24,0,10,2,2,4,-5,2,-14,3],ink,'#a23d49',1);
    for(let i=0;i<5;i++){
      const q=(t*1.4+i*.2)%1;
      pose(c,(i-2)*7,1-5*q,0,sin(pi*q));oval(c,0,0,1.2,2,ruby);c.restore();
    }
    c.restore();
  }
}

function flame(c:Brush,x:number,y:number,h:number,wind:number,color:string){
  pose(c,x,y);
  c.beginPath();c.moveTo(-.24*h,0);c.quadraticCurveTo(-.32*h,-.4*h,wind,-h);
  c.bezierCurveTo(wind*.38,-.56*h,.34*h,-.26*h,.2*h,0);
  c.quadraticCurveTo(0,.1*h,-.24*h,0);c.fillStyle=color;c.fill();c.restore();
}

function bowl(c:Brush,w:HoldWeights,t:number,k:number){
  const loss=w.draining,lock=w.contested,rush=w.recouping;
  const heat=(.42+.5*k)*(1-.52*lock-.84*loss)+rush*.52;
  pose(c,0,-3);
  bloom(c,0,-6,22,'#ff7329',.7*heat);
  oval(c,0,0,10,3,'#7e3524');
  for(let i=-1;i<=1;i++){
    const h=(20-i*i*6+sin(t*11+i*4)*3)*heat;
    const wind=sin(t*6+i)*2.7+6*lock;
    flame(c,i*5,0,h,wind,'#fe6f25');
    flame(c,i*5,0,h*.63,wind*.6,'#ffe792');
  }
  if(lock){
    pose(c,0,0,0,lock);
    for(const s of sides){
      pose(c,12*s,-1,s*.52*lock);c.scale(s,1);
      panel(c,[0,0,2,-6,-6,-10,-12,-8,-6,-5,-5,-1],coal,amber,1);
      c.restore();
    }
    c.restore();
  }
  if(loss){
    pose(c,0,0,0,loss);
    for(let i=0;i<9;i++){
      const u=(t*.67+i/9)%1;
      pose(c,sin(i*5+u*4)*6+9*u,-3-29*u,0,.72*sin(pi*u));
      oval(c,0,0,4+u*5,5+u*4,'#302831');arc(c,0,-1,4+u*5,5+u*4,pi,pi*1.6,'#a68a86',.8);c.restore();
    }
    for(const s of sides)for(let i=0;i<4;i++){
      const u=(t*1.24+i*.25)%1;
      pose(c,s*(5+u*17),-7*sin(pi*u)+10*u*u,0,sin(pi*u));oval(c,0,0,2,1.35,ruby);c.restore();
    }
    c.restore();
  }
  if(rush){
    for(let j=0;j<8;j++){
      const u=(t*1.4+j/8)%1;
      pose(c,7*sin(j*3+u),-32*u,0,sin(pi*u)*rush);
      oval(c,0,0,1.2,2.9,j%2?bone:mint);c.restore();
    }
  }
  // Rim in front of the coals. Only a completed site owns a permanent flame.
  arc(c,0,.4,12,5,0,pi,'#382e2e',2.8);
  arc(c,0,.4,12,5,0,pi,'#be8559',1);c.restore();
}

function cairn(c:Brush,w:HoldWeights,t:number,k:number){
  const lock=w.contested,loss=w.draining,rush=w.recouping;
  const reveal=(.25+.75*k)*(1-loss)+rush*.22;
  pose(c,0,0,0,Math.min(1,reveal));
  // The glint sits between the stones. No loot is shown before the actual dig.
  bloom(c,0,1,19,'#ffbf59',.86);
  thread(c,-12,4,-2,-2,9,-5,bone,2.2);shard(c,3,-2,2.7,bone);c.restore();
  for(const s of sides){
    pose(c,0,0);c.scale(s,1);
    if(lock){
      pose(c,0,0,0,lock);
      thread(c,17,6,17,-15,2,-14,coal,4);
      thread(c,17,6,17,-15,2,-14,amber,1.45);
      for(let j=0;j<3;j++){
        const x=12-4*j;
        panel(c,[x,-14,x-2,-7-j,x-4,-14],brass,amber,.8);
      }
      c.restore();
    }
    for(let j=0;j<5;j++){
      const u=(t*(.72+.025*j)+j*.2)%1;
      const back=loss*(1-u)+(1-loss)*u;
      const y=-sin(pi*u)*(10+5*rush)+back*10-2;
      pose(c,3+back*(17+j),y,s*(j+u*4),sin(pi*u)*(loss+rush+.4*w.building));
      panel(c,[-3,0,-1,-3,3,-2,4,1,0,3],j%2?'#986544':'#766052',ink,.8);
      thread(c,-2,-1,0,-3,3,-2,bone,1);
      if(loss){pose(c,0,0,0,loss);oval(c,-2,0,1,1,ruby);c.restore();}
      c.restore();
    }
    if(loss){
      pose(c,0,0,0,loss);
      // Loose earth tumbles into a widening depression between the rocks.
      oval(c,4,4,7,3,ink);
      for(let i=0;i<6;i++){
        const q=(t*.95+i/6)%1;
        pose(c,17*(1-q),-8+13*q*q+(i%3)*2,q*3,sin(pi*q));
        panel(c,[-4,0,-2,-3,3,-2,4,2,-1,3],i%2?'#764635':'#984b31',coal,.9);
        thread(c,-3,-1,-1,-3,2,-2,ruby,1.3);c.restore();
      }
      c.restore();
    }
    if(rush){
      pose(c,0,0,0,rush*(.64+.28*sin(10*t)));thread(c,2,3,14,-22,24,-9,mint,1.6);c.restore();
    }
    c.restore();
  }
}

export function drawHoldSignal(c:Brush,s:HoldSignal,t:number){
  if(s.phase==='idle'&&(!s.change||t>=s.change.at+HOLD_BLEND))return;
  const art=artOf(s),style=styles[art],w=holdWeights(s,t);
  const lit=w.building+w.recouping+w.contested+w.draining;
  pose(c,s.pos.x,s.pos.y);c.lineCap='round';c.lineJoin='round';
  if(lit>.001){
    const scale=(s.radius||style.r)/style.r;
    pose(c,0,0,art==='rift'?s.rotation-.38:0,lit);c.scale(scale,scale);
    const clock=t+(s.pos.x*.011+s.pos.y*.017);
    if(art==='pyre')bowl(c,w,clock,s.frac);
    else if(art==='rift')seam(c,w,clock,s.frac);
    else if(art==='cache')cairn(c,w,clock,s.frac);
    else beacon(c,art==='stone',w,clock,s.frac);
    c.restore();
  }
  gauge(c,s,w,t,style.color);
  c.restore();
}

// The ordinary directional wedge still gives the bearing. Its centre is
// a miniature of the site with the banked portion traced along the foot.
export function drawHoldPointer(c:Brush,s:HoldSignal,t:number){
  const art=artOf(s),{color,shade}=styles[art],w=holdWeights(s,t);
  c.save();c.lineJoin='round';c.lineCap='round';
  oval(c,0,0,16,16,ink);arc(c,0,0,15,15,0,tau,color,1.4);
  const glow=.5+.5*sin(4*t);
  if(art==='spire'){
    panel(c,[-6,9,0,-7,6,9],shade,color);
    shard(c,0,-6,3+glow,color);
  }else if(art==='stone'){
    shard(c,0,-4,4,color);
    for(const sign of sides)thread(c,0,9,sign*10,5,sign*9,-4,color,2.4);
  }else if(art==='pyre'){
    flame(c,0,3,11+2*glow,1.7*sin(5*t),color);
    panel(c,[-9,1,9,1,4,7,-4,7],shade,bone,1.35);
    thread(c,0,6,0,8,0,10,bone,2);
  }else if(art==='rift'){
    for(const sign of sides)thread(c,-9,5,sign*4,sign*12,9,-5,color,2.1);
    for(let i=-1;i<=1;i++)thread(c,i*5-1,-5-i*2,0,0,i*5+1,5-i*2,pale,1);
  }else{
    for(let i=0;i<3;i++)for(let j=0;j<=i;j++){
      const x=(j-i/2)*7,y=i*5-6;
      oval(c,x,y,3.6,2.8,shade);thread(c,x-3,y,x,y-4,x+3,y-1,color,1.4);
    }
  }
  if(s.frac>0){
    arc(c,0,0,13,13,.18*pi,.82*pi,dusk,3);
    arc(c,0,0,13,13,(.82-.64*s.frac)*pi,.82*pi,color,2.5);
  }
  c.translate(-15,11);badge(c,w,t);c.restore();
}
