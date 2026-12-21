import type { PlacedStructure } from '../../engine/levelgen';
import { siteBrush } from './yardDetails';
import { mix, shade } from './color';

type Ctx=CanvasRenderingContext2D;
type Piece={pos:{x:number;y:number};radius:number};
const {sin,cos,abs,PI}=Math, tau=2*PI, ink='#362630', brass='#dfa967';
const seed=(x:number,y:number)=>Math.imul(8731,Math.round(x*17))^Math.imul(3983,Math.round(y*21));

/** The old study used 35/24 for its scale. Here the crossbar is just
 * wider than the contact diameter. A hung hide always stands upright. */
export function tanningFrame(g:Ctx,p:Piece,scale=p.radius/31){
 const {x,y}=p.pos,{P,G,W,L,B,O,n}=siteBrush(g,seed(x,y));
 g.save();g.translate(x,y);g.scale(scale,scale);g.lineJoin=g.lineCap='round';
 W(0,3,49,21,'#2a1727ba');
 for(const s of [-1,1]){
  L(ink,7,29*s,6,27*s,-42);L('#ab7140',3.75,29*s-1,5,27*s-1,-42);
  L('#d3a86d',3,s*28-4,-31,s*28+4,-30)
 }
 for(const b of [-36,1]){B(-34,b-3,68,5,'#71422e',ink,1);L('#c98c51',1,-33,b-3,33,b-3)}
 const f=[-21,-32,-9,-28,-6,-35,6,-35,10,-28,21,-32,15,-18,22,-5,10,-8,0,-3,-10,-9,-21,-4,-13,-18];
 for(let j=0;j<f.length;j+=2)L('#d2ac6c',1.35,f[j],f[j+1],abs(f[j])>10?Math.sign(f[j])*27:f[j],f[j+1]<-24?-36:f[j+1]>-12?1:-18);
 P(f,G(-18,-33,18,-4,'#efd090','#bc7044','#804635'),ink,1.09);
 L('#e3ac67',2,0,-31,-1,-17,0,-8);
 for(let j=0;j<14;j++)O(n()*18-9,-27+n()*16,1.5,1,'#723c31');
 g.restore();
}

// All joins use the same cell pitch as the planner. A missing neighbour
// terminates the cap. The bevel never removes collision from a wall cell.
export function wallCourses(g:Ctx,st:PlacedStructure){
 const tiles=st.wallTiles;if(!tiles?.length)return;
 const stock=st.wallFinish==='stockade',grave=st.wallFinish==='stone';
 const {P,B,L,O,W,n,at}=siteBrush(g,seed(st.rect.x,st.rect.y));
 const pitch=st.cellSize,pale=grave?'#c5c5b8':'#cfb896',stone=grave?'#6d7178':'#845d4a';
 g.save();g.translate(st.rect.x,st.rect.y);g.scale(pitch/30,pitch/30);g.lineJoin=g.lineCap='round';
 for(const {x,y,mask,bevel} of tiles){
  at(15+30*x,15+30*y,0,()=>{
   W(2,6,24,25,'#1d1725af');
   if(stock){
    B(-15,-15,30,30,'#48302b');
    const vertical=!!(mask&5)&&!(mask&10);
    at(0,0,vertical?PI/2:0,()=>{
     for(let j=0;j<4;j++){
      const a=-15+7.5*j,b=-16-4*n();
      P([a,14,a,b+6,a+3,b,a+7,b+5,a+7,14],mix('#684034','#a36f3e',n()),ink,.83);
      P([a,b+6,a+3,b,a+7,b+5,a+3,b+9],'#d1a263');
      L('#dda16691',1,a+2,b+7,a+1.5,12)
     }
     for(const d of [-1,8]){L('#3a2728',3.8,-15,d,15,d);L('#ae7645',1,-15,d-1,15,d-1)}
     if(bevel>=0)for(const d of [-5,0,5])L('#ddbc79',1.5,d-4,-8,d+4,12)
    });
    return
   }
   B(-15,-15,30,30,'#473a40');
   if(!(mask&4))for(let j=0;j<3;j++){
    const u=j%2?9:16;
    B(-15,1+j*4,u-.6,3.8,shade(stone,-.21));B(-15+u,1+j*4,30-u-.6,3.8,shade(stone,-.1))
   }
   B(-15,-18,30,mask&4?31:23,mix(stone,pale,.27));
   for(let j=0;j<3;j++)for(let i=0;i<2;i++){
    const a=-15+i*15,b=-17+7*j;
    B(a+.4,b,14.2,6.38,mix(stone,pale,.18+.55*n()));L(pale,.78,a+1,b+.3,a+13,b+.3)
   }
   if(mask&5)B(-10,-17,20,mask&4?30:21,mix(stone,pale,.39));
   if(mask&10)B(-15,-14,30,15,mix(stone,pale,.44));
   if(bevel>=0)at(0,-6,bevel*PI/2,()=>{
    P([-13,9,-13,-15,12,-15,12,-7,-4,9],stone,ink,.85);
    P([-12,7,-12,-15,11,-15,9,-12,-10,7],pale);
    L('#eedec3',1,-11,7,10,-14)
   });
   if(!((mask&5)===5||(mask&10)===10)||bevel>=0){
    B(-8,-16,16,17,stone,ink,.84);B(-7,-17,14,13,pale);B(-5,-15,10,9,stone);
    O(0,-11,2.4,2.4,grave?'#92a39d':brass)
   }
   if(!(mask&4))L('#dfcfad',1,-14,4,14,4)
  })
 }
 g.restore();
}

// Reed lashings, torn hide patches and a pair of tusks replace the farm ridge.
// The canopy follows the resolved roof rects, including stepped returns.
export function shelter(g:Ctx,st:PlacedStructure,alpha=1){
 const hide=st.wallFinish==='stockade';
 if((!hide&&st.wallFinish!=='stone')||!st.roofs.length)return false;
 const b=st.rect,{P,G,W,L,B,O,A,n,at}=siteBrush(g,seed(b.x,b.y));
 g.save();g.globalAlpha=alpha;g.lineCap=g.lineJoin='round';
 // A stepped roof can span several rectangles. Only its largest bay bears the crest.
 const crest=st.roofs.reduce((a,b)=>a.w*a.h>=b.w*b.h?a:b,st.roofs[0]);
 for(const r of st.roofs){
  const w=r.w,h=r.h,m=w/2,k=h/2;
  at(r.x,r.y,0,()=>{
   W(m,k+10,w*.86,h*.83,'#1c1223c1');
   if(hide){
    const u=m*.92,v=k*.79;
    const corners=[[-5,-6],[w+4,-4],[w+6,h+3],[-6,h+4]];
    for(let j=0;j<4;j++){
     const [x,y]=corners[j],[a,d]=corners[(j+1)%4],canvas=['#83513a','#563932','#805142','#967649'][j];
     const edge=(t:number,inset:number)=>[(x+(a-x)*t)*(1-inset)+u*inset,(y+(d-y)*t)*(1-inset)+v*inset];
     P([x,y,a,d,u,v],G(u,v,x,y,shade(canvas,.26),canvas,shade(canvas,-.36)),ink,1.2);
     const count=Math.max(3,Math.round(Math.hypot(a-x,d-y)/21));
     for(let l=0;l<count;l++){
      const t=l/count,s=(l+1)/count;
      const col=mix('#474335','#ae663e',n());
      P([...edge(t,.016),...edge(t+.52/count,-n()*.09),...edge(s,0),...edge(s,.38),...edge(t,.47)],col,ink,.84);
      const p=edge(t,.4),q=edge(s,.36);
      L('#d0a269',.86,p[0],p[1],q[0],q[1]);
      for(let f=0;f<3;f++)L('#d8b580',.82,...edge(t+f*.25/count,.36),...edge(t+f*.25/count,.47))
     }
     L(ink,4.6,x,y,u,v);L('#bf935d',2,x,y-1,u,v-1);
     for(let l=0;l<3;l++)L('#d7ae71',1.2,...edge(.05,.14+l*.052),...edge(.01,.2+l*.052))
    }
    if(r!==crest){O(u,v,5,4,'#9f7859',ink,1);return}
    O(u,v,11,8,'#30222a','#b27a47',2.8);
    for(const s of [-1,1]){
     P([u+3*s,v,u+14*s,v-3,u+22*s,v-20,u+12*s,v-10,u+4*s,v-7],G(u,v-19,u,v,'#fff1bd','#bc8f5c'),ink,1.15);
     O(u+s*3,v-2,1.87,1.61,ink)
    }
    P([u-8,v-5,u,v-9,u+8,v-6,u+6,v+4,u+3,v+9,u-4,v+8,u-7,v+2],'#d1b788',ink,1.05);
    for(const s of [-1,1])O(u+3.5*s,v,2.6,2,ink);
    L(ink,1.55,u-1,v+6,u,v+3,u+1,v+6)
   }else{
    for(let j=0;j<3;j++){
     const d=j*5;
     B(d,d-3,w-d*2,h-d*2+3,G(0,d,0,h,'#bbb7a8','#797b78','#383946'),ink,1.12);
     L('#ede0be',1.18,d,h-d,d,d-3,w-d,d-3)
    }
    if(h>=40){
     P([11,9,w-11,9,m,h*.42],G(0,0,0,k,'#aaa899','#525366'));
     P([11,9,m,h*.42,11,h-10],'#98968a');
     P([w-11,9,w-11,h-10,m,h*.42],'#494654');
     P([11,h-10,m,h*.42,w-11,h-10],G(0,k,0,h,'#777b7f','#424452'));
     L('#d1c3a3',1.2,11,9,m,h*.42,w-11,9);
     for(let l=0;l<4;l++)L('#ccc7b87c',1.16,13+l*4,10,13+l*4,h-11)
    }
    if(r===crest&&w>=58&&h>=40){
     // The front pediment reaches 48 units above the threshold.
     const available = Math.min(...st.doors.map(d=>d.pos.y-r.y-48),h);
     const y = Math.min(k, available-14);
     if (y < 10) return;
     g.save();g.translate(m,y);const scale=Math.min(1,y/16);g.scale(scale,scale);g.translate(-m,-k);
     O(m,k,16,15,'#454453','#bea57e',1.9);
     for(const s of [-1,1])A(m,k+11,m+s*21,k,m+s*5,k-9,'#baae90',1.7);
     P([m-6,k-7,m+6,k-7,m+3,k,m+6,k+6,m-6,k+6,m-3,k],'#ead5a2',ink,1.1);g.restore()
    }
   }
  })
 }
 for(const door of st.doors){
  const {x,y}=door.pos;
  if(hide){
   for(const s of [-1,1]){
    L(ink,6,x+s*18,y+8,x+s*22,y-23);
    L('#ae7144',3.8,x+s*18,y+8,x+s*22,y-23);
    P([x+s*24,y-12,x+s*27,y-23,x+s*16,y-35,x+s*18,y-21,x+s*16,y-12],'#dfc798',ink,1.22)
   }
   L('#62332d',4,x-23,y-15,x+23,y-15);
   for(let i=-2;i<=2;i++)P([x+i*8-4,y-15,x+i*8+4,y-15,x+i*8,y-9+n()*5],'#aa432c',ink,.82)
  }else{
   for(const s of [-1,1]){
    const a=x+s*20;
    B(a-7,y-29,14,35,G(a-7,0,a+7,0,'#615961','#e6dbbc','#605a5c'),ink,.94);
    for(let i=0;i<3;i++)L('#6f6861',.91,a-4+i*3,y-23,a-4+i*3,y+1);
    for(const dy of [-30,2])B(a-10,y+dy,20,6,'#968e81',ink,1.12)
   }
   P([x-35,y-28,x,y-48,x+35,y-28,x+32,y-23,x-32,y-23],G(x,y-48,x,y-24,'#d4c5a7','#767679','#423f4c'),ink,1.14);
   L('#e1d4b4',1.63,x-33,y-28,x,y-47,x+33,y-28);O(x,y-34,5,5,'#424353','#d0bc91',1.1);
   for(let j=0;j<3;j++)B(x-17-j*4,y+6+j*3,34+j*8,3.1,'#918d81','#4a4650',.74)
  }
 }
 g.restore();return true
}

// An excavated stair. The near steps are broad, with narrower landings
// lost underneath the overhanging rear wall.
export function descent(g:Ctx,p:Piece,time=0){
 const {x,y}=p.pos,{P,G,W,L,O,n,A}=siteBrush(g,seed(x,y));
 g.save();g.translate(x,y);g.scale(p.radius/26,p.radius/26);g.lineJoin=g.lineCap='round';
 W(0,1,63,57,'#271722ce');
 const rim=[-35,28,-40,10,-38,-21,-29,-31,-12,-38,16,-37,31,-29,39,-13,37,9,31,28,13,33,-20,33];
 P(rim,G(-32,-22,35,27,'#735950','#39303a','#947762'));
 P([-32,25,-32,-17,-20,-29,15,-30,30,-18,30,25],G(0,-27,0,27,'#0c101b','#241b2b','#4c3b43'));
 for(const s of [-1,1]){
  P([s*31,27,s*33,-18,s*17,-29,s*10,-15,s*18,27],G(0,-20,0,24,'#151422','#463745','#88705c'),ink,.83);
  for(let i=0;i<7;i++){
   const z=i/6,y=24-43*z,inner=s*(19-8*z);
   L('#191622bf',1.25,s*31,y-9,inner,y+2);
   L('#d2a47877',.78,s*30,y-9,inner,y+1)
  }
 }
 const stair=(i:number)=>{const u=(10-i)/10;return [8+13*u, -14+46*u*u]};
 for(let i=9;i>=0;i--){
  const [w,b]=stair(i),[v,a]=stair(i+1),f=(10-i)/10;
  P([-v,a,v,a,w,b,-w,b],mix('#11111d','#928574',f*f),'#211c27',.51);
  L(mix('#161322','#c5af87',f*f),.92,-w,b-1,w,b-1);
  L('#28202dbb',.67,w*sin(i*4)*.65,a,v*sin(i*4)*.64,b)
 }
 W(0,-18,26,20,'#060a18ef');
 for(let i=0;i<22;i++){
  const a=.81+(tau-1.62)*i/21;
  const u=40*sin(a),v=36*cos(a),r=4.2+n()*4.8;
  W(u,v,r*1.6,r*1.56,'#241b25b0');
  P([u-r,v+1,u-r*.66,v-r*.63,u+.4*r,v-r,u+r,v-.11*r,u+r*.8,v+r*.61,u-r*.23,v+.84*r],mix('#50434b','#a18967',n()*.9),ink,.67);
  L('#e5c79d9d',.97,u-r,v,u-.65*r,v-.6*r,u+.4*r,v-r);
  for(let z=0;z<4;z++){
   const m=u+n()*16-8,h=v+n()*16-8;
   O(m,h,1+n()*2,1.4,z%2?'#8c864a9a':'#4036349d')
  }
 }
 for(const s of [-1,1]){
  const u=s*28;
  L(ink,3.7,u,19,s*22,-16);L('#b17d52',1.71,u,18,s*22,-16);
  for(const j of [1,13,25]){const a=u-j*s*.13;L('#3e2d31',3.42,a,j-12,a,j+1);L('#bd8f63',.97,a-1,j-11,a-1,j+1)}
  W(s*22,-16,18,18,'#ff9c4553');O(s*22,-16,1.93,2.53,'#ffd89e');
 }
 for(let i=0;i<3;i++){
  const a=time*1.57+i*2.1;
  A(-9,-12+i*5,-4,-8+2*sin(a),9,-14+i*5,'#9082bd40',1.05)
 }
 g.restore()
}

export function ironDoor(g:Ctx,span:number){
 const {B,L,O,P}=siteBrush(g,1);
 g.save();g.lineJoin='round';
 const m=span/2;
 B(-m,-6,span,12,'#54352d',ink,1.12);
 const k=Math.max(4,Math.floor(span/6));
 for(let j=0;j<k;j++){
  const x=-m+j*span/k;
  B(x+.4,-5.7,span/k-.8,11.4,j%2?'#855031':'#965735');
  L('#d39f666e',.82,x+1,-5,x+1,5)
 }
 for(const s of [-1,1]){
  B(-m,3.5*s-1.23,span,2.46,'#3f3940');
  L('#aca198',.6,-m,s*3.5-1.22,m,s*3.5-1.22);
  for(let j=-m+3;j<m;j+=9)O(j,3.5*s,.87,.87,brass);
  B(s*(m-5)-1.8,-6.2,3.6,12.4,'#39323a')
 }
 P([-5,0,0,-6,5,0,0,6],'#43373a','#c28c54',.83);O(0,0,2.3,2.3,'#d6af6b');g.restore()
}

export function fireRing(g:Ctx,p:Piece){
 const {x,y}=p.pos,{O,W,L,n}=siteBrush(g,seed(x,y));
 g.save();g.translate(x,y);g.scale(p.radius/14,p.radius/14);g.lineCap='round';
 W(0,0,26,23,'#361c23dc');O(0,0,13,10,'#3a2327');
 for(let j=0;j<11;j++){
  const a=j*tau/11;
  O(14*cos(a),10*sin(a),3+n()*1.6,2.5,mix('#775749','#baa17e',n()),ink,.63,a+PI/2)
 }
 for(const s of [-1,1]){
  L('#291925',5.21,-9,s*6,9,-s*6);
  L('#af5733',2.21,-9,s*6,9,-s*6);O(9,-s*6,2,1.66,brass)
 }
 W(0,0,14,13,'#ff9b47db');g.restore()
}

export function standard(g:Ctx,p:Piece,time:number,cloth=true){
 const {x,y}=p.pos,{P,O,L,W,B}=siteBrush(g,seed(x,y));
 g.save();g.translate(x,y);g.lineJoin='round';
 W(1,3,13,8,'#281729ab');B(-6,0,12,4,'#716455',ink,.87);
 L(ink,4,0,2,0,-33);L(brass,1.7,-.71,2,-.71,-33);
 P([-3,-31,0,-39,3,-31,0,-28],'#e9bd6d',ink,.86);O(0,-27,2,2,'#fbd386');
 if(cloth){
  const v=sin(time*3+x)*2.8;
  P([1,-28,9,-26,21,-28+v,18,-21+v,21,-14+v,10,-12,1,-14],'#9d3031',ink,.8);
  L('#ecb35f',.93,1,-28,9,-26,21,-28+v);P([4,-20,8,-25,12,-20,8,-15],'#f9d686')
 }
 g.restore()
}
