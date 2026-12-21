/** Walls & wilds. The finish follows an entire region mask, including its
 * interior. Every stroke is addressed in world space and baked once. */
import type { GridWalkField } from '../../world/gridWalk';
import type { ZoneDef } from '../../data/zones';
type Brush=CanvasRenderingContext2D;
type Paint=string | CanvasGradient | null;
type Bounds={x:number;y:number;w:number;h:number};
type Field={cell:number;width:number;height:number;at:(x:number,y:number)=>string};
const {sin,cos,abs,max,min,round,floor,hypot,PI}=Math,T=PI*2;
const clamp=(x:number,l=0,h=1)=>min(h,max(l,x));
const blend=(a:number,b:number,t:number)=>a+t*(b-a);
const seed=(x:number,y:number)=>Math.imul(Math.round(x),2654435761)^Math.imul(Math.round(y),1597334677);
function rand(s:number){return ()=>{s|=0;s=s+0x6d2b79f5|0;let n=Math.imul(s^s>>>15,1|s);n=n+Math.imul(n^n>>>7,61|n)^n;return ((n^n>>>14)>>>0)/4294967296}}
const hash=(x:number,y:number)=>{let h=seed(x,y);h=Math.imul(h^(h>>>16),0x45d9f3b);return ((h^(h>>>16))>>>0)/4294967296};
const smooth=(x:number)=>x*x*(3-2*x);
export function noise(x:number,y:number){const a=floor(x),b=floor(y),i=smooth(x-a),j=smooth(y-b);return blend(blend(hash(a,b),hash(a+1,b),i),blend(hash(a,b+1),hash(a+1,b+1),i),j)}
function mix(a:string,b:string,f:number){
 const x=parseInt(a.slice(1),16),y=parseInt(b.slice(1),16),m=(u:number)=>Math.round(blend((x>>u)&255,(y>>u)&255,clamp(f)));
 return '#'+(0x1000000+(m(16)<<16)+(m(8)<<8)+m(0)).toString(16).slice(-6)
}
const tone=(a:string,f:number)=>mix(a,f>0?'#fff1bc':'#0d1724',abs(f));
const finishes:Record<string,string>={
 butte_top:'strata 8b5944 ecc283',wall:'rock 453f57 91839c',overland_cave_rock:'rock 574d49 b8a584',crag:'rock 656051 ceb787',cliff_face:'rock 5e5966 b5aa9c',
 duneface:'strata 966639 f4bc68',sandstone:'strata ab7550 f9d18c',slagcrag:'strata 513947 fe8a4b',
 drystone:'block 77725e cec497',ruin_wall:'block 546859 a1bd78',sunkstone_wall:'block 956343 e9b477',durance_wall:'block 39433e 93b477',
 sewer_wall:'drain 405451 91c39c',sewer_under_wall:'drain 504945 a2ad7e',bone_wall:'bone 644b46 ddc697',
 rampart:'fort 4e5161 949fac',parapet:'fort 686370 babac6',bastion_wall:'fort 7b8297 f8ce78',
 gilt_parapet:'marble b39b75 ffd880',pantheon_wall:'marble b4a89c f9d998',cathedral_wall:'marble b1b4c1 fde49a',colonnade:'marble c5ad94 f5ce79',
 tenement_wall:'wood 925f41 cc9567',manor_wall:'wood 62413a e7ae6a',palisade:'wood 795236 c48c53',
 hedgewall:'growth 405527 b1cb55',verdure:'growth 205539 7cc875',briarwall:'growth 444431 c28d72',tallgrass:'growth 797437 dcb554',
 bed_wall:'earth 64452c bd8152',nest_wall:'wax 824320 ffba55',fungal_wall:'cap 4b3355 cf91e2',
 flesh_wall:'sinew 712338 f37376',ocular_wall:'eye 5a2748 f4ab79'
};
function tools(c:Brush){
 function finish(f:Paint,s?:Paint,w?:number){if(f){c.fillStyle=f;c.fill()}if(s){c.strokeStyle=s;c.lineWidth=w||1;c.stroke()}}
 function shape(p:number[],f:Paint,s?:Paint,w?:number){c.beginPath();c.moveTo(p[0],p[1]);for(let i=2;i<p.length;i+=2)c.lineTo(p[i],p[i+1]);if(f)c.closePath();finish(f,s,w)}
 function line(s:string,w:number,...p:number[]){shape(p,null,s,w)}
 function oval(x:number,y:number,r:number,h:number,f:Paint,s?:Paint,w?:number,a=0){c.beginPath();c.ellipse(x,y,r,h,a,0,T);finish(f,s,w)}
 function dot(x:number,y:number,r:number,f:Paint,s?:Paint,w?:number){oval(x,y,r,r,f,s,w)}
 function at(x:number,y:number,a:number,f:()=>void){c.save();c.translate(x,y);if(a)c.rotate(a);f();c.restore()}
 function wash(x:number,y:number,r:number,h:number,col:string,a=0){
  c.save();c.translate(x,y);if(a)c.rotate(a);c.scale(r,h);
  let g=c.createRadialGradient(0,0,.05,0,0,1);g.addColorStop(0,col);g.addColorStop(1,col.slice(0,7)+'00');c.fillStyle=g;c.fillRect(-1,-1,2,2);c.restore()
 }
 function flake(x:number,y:number,r:number,h:number,f:Paint,n:()=>number,a=0){
  const j=()=>n()*.38+.69,u=cos(a),v=sin(a),p=[];
  for(const [q,z] of [[-1,0],[-.48,-.72],[.4,-1],[1,-.15],[.55,.57],[-.24,.9]]){
   const dx=q*j()*r,dy=z*j()*h;p.push(x+dx*u-dy*v,y+dy*u+dx*v)
  }shape(p,f)
 }
 function lance(x:number,y:number,a:number,r:number,b:number,f:Paint,s?:Paint,w?:number){
  const dx=cos(a)*r,dy=sin(a)*r,u=-sin(a)*b,v=cos(a)*b;
  c.beginPath();c.moveTo(x,y);
  c.quadraticCurveTo(x+dx*.45+u,y+dy*.45+v,x+dx,y+dy);
  c.quadraticCurveTo(x+dx*.45-u*.9,y+dy*.45-v*.9,x,y);finish(f,s,w)
 }
 function arc(x:number,y:number,u:number,v:number,X:number,Y:number,f:string,w:number){c.beginPath();c.moveTo(x,y);c.quadraticCurveTo(u,v,X,Y);finish(null,f,w)}
 function grad(x:number,y:number,u:number,v:number,...fs:string[]){const g=c.createLinearGradient(x,y,u,v);fs.forEach((f,i)=>g.addColorStop(i/(fs.length-1),f));return g}
 const box=(x:number,y:number,w:number,h:number,f:Paint,s?:Paint,l?:number)=>shape([x,y,x+w,y,x+w,y+h,x,y+h],f,s,l);
 const ink='#251b27',ivory='#f2e0b7',bone='#b99778';
  function skull(x:number,y:number,r:number,a=0){
   at(x,y,a,()=>{
    c.scale(r/10,r/10);
    shape([-4,5,-4,10,-2,13,3,13,5,9,4,5],bone,ink,1.32);
    c.beginPath();c.moveTo(0,-10);c.bezierCurveTo(9,-10,11,-3,7,4);
    for(const p of [[8,6],[5.4,8.7],[3.3,7.5],[2,9.3],[-2,9.3],[-3.3,7.5],[-5.4,8.7],[-8,6],[-7,4]])c.lineTo(p[0],p[1]);
    c.bezierCurveTo(-11,-2,-9,-10,0,-10);finish(grad(-4,-7,5,10,'#fff1cb',ivory,bone),ink,1.32);
    arc(-7,2,0,-2,7,2,bone,1.1);line(bone,.85,1,-10,-1,-6,1,-6,-.4,-3);
    for(const j of [-1,1]){
     shape([j*.84,4,j*4,1.6,j*6,2,j*5.2,5.4,j*2.3,6],ink);
     line(ink,.7,j*1.35,10,j*1.45,12.8)
    }
    shape([-1.12,8.4,0,6,1.12,8.4],ink);arc(-7,-4,-5,-8,-2,-8,'#fff7da',1.16)
   })
  }
  function shaft(x:number,y:number,l:number,a:number,t=1,col=ivory){
   at(x,y,a,()=>{
    c.scale(l/15,t);
    const p=[-15,0,-16,-2,-14,-3.5,-12,-3,-10,-1.5,5,-1.2,11,-1.9,13,-3.5,16,-2.7,15,-.4,16,1.4,14,3.5,10,1.8,3,1.8,-9,1.4,-13,3.6,-16,2];
    shape(p,grad(0,-2,0,3,col,col,bone),ink,1.25);line('#fff5cebb',.73,-10,-.68,10,-.54)
   })
  }
 return {line,dot,box,at,arc,oval,wash,shape,flake,lance,grad,shaft,skull}
}
const lowCover=new Set('drystone bone_wall fallen_course gilt_debris colonnade hedgewall briarwall tallgrass meadow_grass duneface'.split(' '));
// Low obstacles share one ground shadow and separate, rounded tops. Keep
// the openings smaller than a body. Shots clear the whole band, even where
// two pieces touch. Full-height walls retain their unbroken dark face.
function lowBank(c:Brush,b:Bounds,f:Field,key:string,base:string,hi:string,ink:string,craft:ReturnType<typeof tools>){
 const {dot,oval,wash,line,shape,arc,grad,at,lance,flake}=tools(c);
 const z=f.cell,bone=key==='bone_wall',sand=key==='duneface',brush=/grass|hedge|briar/.test(key);
 const marble=key==='gilt_debris'||key==='gilt_parapet'||key==='colonnade';
 const width=bone||brush?32:36,inside=(x:number,y:number)=>x>=0&&y>=0&&x<f.width&&y<f.height&&f.at(x,y)===key;
 const pieces=[];
 for(let j=floor(b.y/z)-2;j<(b.y+b.h)/z+2;j++)for(let i=floor(b.x/z)-2;i<(b.x+b.w)/z+2;i++){
  const X=(i+.5)*z,Y=(j+.5)*z;
  if(!inside(X,Y))continue;
  const N=rand(seed(i,j)+9362);
  // A dark contact joins the scatter, without a vertical edge or drop.
  wash(X,Y+2,z*1.08,z*1.04,sand?'#a56536cd':brush?'#25331bc5':'#342536bf');
  const count=max(1,round(z/width));
  for(let h=0;h<count;h++)for(let k=0;k<count;k++){
   const unit=z/count,dx=((k+.5)/count-.5)*z,dy=((h+.5)/count-.5)*z;
   const x=X+dx+unit*((j%2?.10:-.1)+N()*.22-.11),y=Y+dy+(N()-.5)*unit*.34;
   const sparse=N()<.29&&((i+j)&1);
   const a=(N()-.5)*(sand?.55:brush?.96:1.42),r=unit*(sparse?.27:.38+N()*.24);
   pieces.push({x,y,r,a,N,sparse,i,j});
   for(let k=0;k<8;k++){
    const v=N()*PI*2,u=(.38+N()*.36)*unit;
    flake(x+u*cos(v),y+u*sin(v),1+N()*4,.8+N()*2.1,k%3?ink+'99':hi+'ae',N,v)
   }
  }
 }
 pieces.sort((a,b)=>a.y-b.y);
 for(const {x,y,r,a,N:n,sparse} of pieces)at(x,y,a,()=>{
  const lit=mix(base,hi,.38+n()*.34),dark=tone(base,-.31);
  function stone(x:number,y:number,w:number,h:number,color:string,ang:number){
   at(x,y,ang,()=>{
    oval(.9,h*.32,w*1.07,h*1.07,'#15101a7a');
    const p=[-w,-h*.15,-w*.72,-h*.84,-w*.19,-h,w*.69,-h*.83,w,-h*.22,w*.94,h*.51,w*.38,h*.94,-w*.53,h*.95,-w*.9,h*.52];
    c.beginPath();c.moveTo((p[0]+p[p.length-2])/2,(p[1]+p[p.length-1])/2);
    for(let k=0;k<p.length;k+=2)c.quadraticCurveTo(p[k],p[k+1],(p[k]+p[(k+2)%p.length])/2,(p[k+1]+p[(k+3)%p.length])/2);
    c.closePath();c.fillStyle=grad(0,-h,0,h,hi,color,color,dark);c.fill();c.strokeStyle=ink;c.lineWidth=1.28;c.stroke();
    arc(-w*.8,-h*.36,-w*.45,-h*.93,w*.39,-h*.77,mix(hi,'#fff6da',.38),1.25);
    if(w>7&&n()<.43)line(dark+'91',1,-w*.42,h*.75,-2,0,1,1,3,-h*.4);
    for(let k=0;k<3;k++)flake((n()-.5)*w*1.3,(n()-.5)*h,n()*3,1.1,k%2?hi+'9e':ink+'55',n)
   })
  }
  if(sand){
   wash(0,1,r*2.6,r*2.2,'#ebae64e6');
   for(let k=0;k<4;k++){
    const y=-8+k*5,h=8+n()*6;
    arc(-r,y+4,-4,y-h,r,y-2,'#88472b86',2.8);
    arc(-r,y+2,-4,y-h-2,r,y-4,'#ffd987dc',1.5)
   }
   if(n()<.36)for(let k=0;k<4;k++)lance(9,7,-1.65+n()*1.1,6+n()*10,2,'#e2b44e',ink,.8)
  }else if(bone){
   // Bank of disarticulated remains. The skulls nest among the long
   // bones and ribs instead of being an emblem on a masonry wall.
   wash(0,1,r*1.7,r*1.6,'#271a24e8');
   stone(-4,4,r*.68,r*.42,base,.28);
   for(let k=0;k<(sparse?2:3);k++)craft.shaft(n()*10-4,n()*14-7,8+n()*6,n()*2.65,.63+n()*.25,k?'#dfc48c':'#aa8c6e');
   if(!sparse&&n()<.23)craft.skull(2,-4,8+n()*2,n()*2-1);
   else if(!sparse&&n()<.28){
    at(0,-1,n()*PI,()=>{
     craft.shaft(-6,0,11,PI/2,.76,'#c19d72');
     for(let k=0;k<4;k++){
      const v=k*4.5-8,w=n()*7+4;
      arc(-6,v,w+2,v-6,w,v+1,ink,3.9);
      arc(-6,v,w+2,v-6,w,v+1,k%2?'#dfc599':'#e8d7ad',2.25);
      dot(-6,v,1.9,'#f5deb6',ink,.79)
     }
    })
   }
  }else if(brush){
   const grass=key==='meadow_grass'||key==='tallgrass',briar=key==='briarwall';
   oval(0,2,r*.99,r*.75,ink+'ad');
   if(grass){
    for(let k=0;k<14;k++){
     const X=r*(n()*1.8-.9),Y=n()*12;
     lance(X,Y,-1.4+(n()-.5)*1.38,9+n()*14,2.1+n()*1.3,k%3?lit:base,ink,.74)
    }
    if(key==='tallgrass'){
     // Field perimeter. The branches bind the low stones into a continuous
     // obstruction while the broken crests leave the sightline open.
     const side=n()<.5?1:-1;
     function snag(x:number,y:number,turn:number){
      at(x,y,turn,()=>{
       const w=z*.68;
       for(const [col,v] of [['#281c19',4.5],['#956036',2.8],['#e1ac62',1]] as const){
        const dy=v===1?-1:0;
        line(col,v,-w,4+dy,-w*.23,-1+dy,w*.25,1+dy,w,-6+dy);
        line(col,v*.72,-w*.22,dy,w*.18,-7+dy,w*.23,-11+dy);
        line(col,v*.57,w*.45,-1+dy,w*.7,2+dy,w*.89,2+dy)
       }
       dot(w,-6,1.36,'#ffdc8f',ink,.5)
      })
     }
     function slab(x:number,y:number,w:number,h:number,t:number){
      at(x,y,t,()=>{
       const p=[-1,.18,-.84,-.56,-.36,-.94,.43,-.87,.91,-.42,1,.34,.51,.86,-.37,1,-.84,.63];
       const sh=(p:number[],f:Paint,s?:Paint,v?:number)=>shape(p.map((u,k)=>u*(k%2?h:w)),f,s,v);
       oval(0,3,w*1.09,h,'#1d1d16bb');
       sh(p,grad(0,-h,0,h,'#d2bc91','#908570','#494742'),'#292527',1.55);
       sh([-.85,-.45,-.36,-.87,.39,-.78,.8,-.43,.27,.17,-.47,.19],'#d6c7a8');
       sh([-.46,.19,.28,.16,.52,.81,-.37,.93],'#a2957c');
       line('#ffebbb',1.1,-w*.8,-h*.46,-w*.32,-h*.87,w*.32,-h*.78);
       if(w>9)line('#534e43',.96,w*.57,-h*.6,w*.2,-h*.31,w*.27,h*.1,w*.14,h*.57);
       for(let l=0;l<5;l++)flake((n()-.5)*w,(n()-.52)*h,1+n()*2,1,l%2?'#f3dfae99':'#67584288',n)
      })
     }
     snag(1,2,-side*(.3+n()*.82));
     if(!sparse&&n()<.82){
      slab(side*r*.54,1,r*.61,r*.47,.5);
      slab(-side*r*.33,-2,r*(.86+n()*.37),r*.78,-side*n()*.4);
      if(n()<.22)snag(0,8,side*.39)
     }else{
      slab(side*r*.8,5,r*.63,r*.42,.24);
      snag(1,5,side*(.3+n()*.34))
     }
     const tufts=sparse?2:1;
     for(let v=0;v<tufts;v++){
      const root=(v?-1:1)*side*r*.7;
      for(let k=0;k<7;k++)lance(root+r*(n()-.5)*.77,r*.84+n()*4,-1.98+k*.18+n()*.25,7+n()*13,2.42,['#e6bd56','#8eac3d','#bad155'][k%3],ink,.86)
     }
    }
   }else{
    for(let k=0;k<11;k++){
     const b=T*k/11,X=r*.6*cos(b),Y=r*.57*sin(b)-2;
     oval(X,Y,r*.46,r*.32,k%3?tone(base,n()*.35-.18):lit,ink,1,b)
    }
    oval(0,-1,r*.72,r*.63,grad(0,-10,0,6,lit,base,dark),ink,.8);
    for(let k=0;k<9;k++)lance(n()*r-r/2,n()*r-8,n()*T,4+n()*5,3,k%3?lit:hi,ink,.55);
    if(briar&&n()>.28){
     arc(-r,4,3,-10,r+4,-1,ink,4);arc(-r,4,3,-10,r+4,-1,'#8f633b',2);
     for(const x of [-8,0,8])shape([x,-2,x+5,-10,x+4,-2],'#d99367',ink,.9)
    }
   }
  }else if(key==='drystone'){
   stone(-r*.4,3,r*(.66+n()*.34),r*.6,lit,.32);
   stone(r*.54,-4,r*.62,r*.54,mix(lit,base,.48),-.44);
   if(!sparse&&n()>.35)stone(-r*.43,-r*.45,r*.56,r*.47,base,-.19);
   if(n()<.4)for(let k=0;k<3;k++)lance(-9,9,n()-2,5+n()*6,1.6,'#94a74a',ink,.6)
  }else if(key==='colonnade'&&!sparse&&n()<.65){
   if(n()<.45){
    oval(0,3,r,r*.85,dark,ink,1.6);oval(0,.5,r,r*.85,lit,ink,1.3);
    oval(0,-2,r*.81,r*.66,hi,dark,1.2);
    line(dark,1.6,-r,-2,-5,-3,-4,-1,1,-3,5,-12);
    flake(3,-5,6,4,lit,n)
   }else at(0,0,(n()-.5)*2,()=>{
    // The flutes run lengthwise along a fallen shaft.
    const h=r*.74,w=r*1.22;
    shape([-w,-h,w,-h,w,h,-w,h],grad(0,-h,0,h,base,hi,lit,base),ink,1.3);
    for(let k=-2;k<=2;k++)line(k%2?dark+'ac':'#fff1d2cd',1.2,-w,h*k*.38,w,k*.38*h);
    oval(-w,0,r*.26,h*1.07,lit,ink,1.45);
    oval(w,0,r*.28,h*1.02,hi,ink,1.35);
    line('#b0742b',2,w-5,-h,w-5,h);line(ink,1,-w*.27,-h,1,1,-1,4)
   })
  }else{
   // Flattened sections of coping, split at an angle. Their bevel runs
   // off into rubble, leaving a clear view of the ground between pieces.
   if(sparse){stone(0,3,r,r*.75,lit,.13);stone(-r,-6,r*.6,r*.52,base,-.2)}
   else at(0,0,-a*.54,()=>{
    const w=r*(.86+n()*.5),h=r*(.5+n()*.25);
    const p=[-w,-h*.3,-w*.82,-h,w*.68,-h,w,-h*.56,w*.9,h*.64,w*.42,h,-w*.76,h,-w,h*.4];
    shape(p.map((q,k)=>q+(k%2?3:1)),dark,ink,1.5);shape(p,grad(0,-h,0,h,hi,lit,lit,base),ink,1.1);
    line(marble?'#ffde8a':hi,1.6,-w*.73,-h+2,w*.58,-h+2,w*.83,-h*.5);
    if(marble)line('#895623',1.45,-w*.8,h*.43,w*.8,h*.43);
    if(n()<.7)line(dark,1.1,-w*.28,h,1,1,-2,-2,2,-h);
    if(n()<.35)stone(-w*.67,-h*.65,r*.42,r*.3,base,.25)
   })
  }
 })
}
function border(c:Brush,b:Bounds,field:Field,key:string,tileset?:string){
 const finish=key==='parapet'&&tileset?.startsWith('aether_')?'gilt_parapet':key;
 const {line,dot,box,at,arc,oval,wash,shape,flake,lance,grad}=tools(c);
 const [m,a,h]=finishes[({meadow_grass:'tallgrass',fallen_course:'parapet',gilt_debris:'gilt_parapet'} as Record<string,string>)[key]||finish].split(' '),base='#'+a,hi='#'+h,ink=tone(base,-.75);
 const low=lowCover.has(key),table=key==="butte_top";
 const craft=tools(c);
 if(low)return lowBank(c,b,field,key,base,hi,ink,craft);
 const size=field.cell,mask=new Path2D(),edges=[],rounding=min(7,size*.28);
 const is=(i:number,j:number)=>field.at((i+.5)*size,(j+.5)*size)===key;
 for(let i=floor(b.x/size)-1;i<=(b.x+b.w)/size+1;i++)for(let j=floor(b.y/size)-1;j<=(b.y+b.h)/size+1;j++){
  if(!is(i,j))continue;
  const x=i*size,y=j*size;
  const left=!is(i-1,j),right=!is(i+1,j),up=!is(i,j-1),down=!is(i,j+1);
  mask.roundRect(x-.15,y-.15,size+.3,size+.3,[up&&left,up&&right,down&&right,down&&left].map(k=>k?rounding:0));
  if(!is(i,j+1))edges.push([x,y+size,0,i,j]);
  if(!is(i-1,j))edges.push([x,y,PI*.5,i,j]);
  if(!is(i,j-1))edges.push([x+size,y,PI,i,j]);
  if(!is(i+1,j))edges.push([x+size,y+size,-PI*.5,i,j])
 }
 // Cast once from the united masonry. Separate strips lose their
 // penumbra at a convex turn and double it on the inside of an elbow.
 c.save();
 const scale=hypot(c.getTransform().a,c.getTransform().b);
 c.fillStyle=ink;
 for(const [blur,x,y,k] of [[size*.84,2,5,.63],[size*.34,0,2,.77]]){
  c.shadowColor='rgba(14,12,21,'+k+')';
  c.shadowBlur=scale*blur;c.shadowOffsetX=scale*x;c.shadowOffsetY=scale*y;
  c.fill(mask)
 }
 c.restore();
 c.save();c.clip(mask);box(b.x,b.y,b.w,b.h,table?"#c68e61":ink);
 const block=/block|drain|bone|fort|marble|wood/.test(m),soft=/sinew|eye|cap/.test(m);
 const W=m==='marble'?68:m==='fort'?59:m==='wood'?18:m==='wax'?27:m==='drain'?39:block?46:m==='growth'?21:34;
 const H=m==='marble'?41:m==='wood'?98:m==='drain'?18:m==='wax'?23:m==='growth'?16:26;
 for(let j=floor(b.y/H)-2;j<=(b.y+b.h)/H+2;j++)for(let i=floor(b.x/W)-2;i<=(b.x+b.w)/W+2;i++){
  const n=rand(seed(i,j)+175+key.length*103+key.charCodeAt(1)*53),X=i*W+(m==='wood'?0:j%2*.5*W),Y=j*H+(m==='wood'?(i%2)*H*.5:0);
  if(!is(floor(X/size),floor(Y/size))&&!is(floor((X+W/2)/size),floor((Y+H/2)/size))&&![[-1,0],[0,1],[1,1],[1,0],[0,-1]].some(([x,y])=>is(floor(X/size)+x,floor(Y/size)+y))&&H<size*2)continue;
  const f=tone(base,(n()-.5)*.33-.13),col=mix(f,hi,.48),l=1+n()*4;
  if(table){
   const x=X+W*n(),y=Y+H*n();
   wash(x,y,92,37,n()<.5?'#ffda844b':'#9a47362c',n()*.6-.3);
   flake(x,y,27+n()*31,7+n()*21,n()<.5?'#eaac6c66':'#87443433',n);
   if(n()<.34)line('#7b433672',1.05,x-13,y-6,x+2,y+1,x+23,y-5,x+26,y-2);
   for(let k=0;k<24;k++)flake(X+n()*W,Y+H*n(),n()*3.7,n()*1.9,k%2?'#8c483957':'#ffeda680',n,n());
   continue
  }
  if(block){
   shape([X,Y+l,X+l,Y,X+W-3,Y,X+W-1,Y+2,X+W-1,Y+H-l,X+W-5,Y+H-1,X+1,Y+H-1],f,ink,1.28);
   line(col,1.3,X+1,Y+H-4,X+1,Y+l,X+l,Y+1,X+W-4,Y+1);

   if(m==='wood'){
    for(let k=0;k<6;k++){
     const x=X+3+n()*(W-5),y=Y+n()*48;
     arc(x,y,x+2,y+7,x-.5,y+21+n()*20,k%2?ink+'9a':hi+'9a',.88)
    }
    dot(X+7,Y+9,2,ink);dot(X+7,Y+8,1.2,hi);
    if(key==='manor_wall')box(X+4,Y+11,W-8,H-20,null,hi+'91',1)
   }else if(m==='marble'){
    const v=Y+4+n()*(H-15);
    arc(X+1,v,X+W*n(),v-10+n()*21,X+W-1,v+n()*10,'#ffffff60',1.13);
    if(key==='pantheon_wall'&&i%2===0)for(let k=0;k<6;k++)line('#71482662',2,X+9+10*k,Y+3,X+9+10*k,Y+H-4);
    if(key==='colonnade')oval(X+W/2,Y+H/2,15,15,base,hi,2);
    if(key==='cathedral_wall'&&i%3===0)shape([X+31,Y+7,X+41,Y+20,X+31,Y+32,X+21,Y+20],'#40547a','#f3d17a',2);
    if(key==='cathedral_wall'||finish==='gilt_parapet')line('#c88c40',1.65,X+1,Y+4,X+W-1,Y+4)
   }else{
    if(n()<.23||m==='drain'&&n()<.39){
     const u=X+W*(.32+.32*n());
     line(ink,1.78,u,Y,u+5,Y+6,u-2,Y+10,u+3,Y+H);
     line(ink,1,u-2,Y+10,u-5,Y+9,u-9,Y+14)
    }
    if(m==='fort'&&key==='bastion_wall')box(X+5,Y+3,W-11,H-7,null,hi+'ab',1.5);
    if(key==='parapet')line('#d7d1c3a0',1,X+4,Y+H-3,X+W-4,Y+H-3);
    if(m==='bone'&&n()<.51)craft.shaft(X+20,Y+13,14,n()*.69-.34,.8);
    if(m==='drain'||key==='ruin_wall')wash(X,Y,W*1.22,H*1.76,n()<.5?'#162634a8':'#57793777');
    for(let k=0;k<9;k++)flake(X+n()*W,Y+n()*H,n()*3,.38+n(),k%2?ink+'83':hi+'91',n,n()*T)
   }
  }else if(m==='wax'){
   const y=Y+11;
   for(const r of [16,12,10]){
    const p=[];for(let i=0;i<6;i++)p.push(X+r*sin(i*T/6),y+r*cos(i*T/6));
    shape(p,r===16?col:r===12?ink:f,base,1)
   }
   {
    if(n()<.42){
     const k=1+n()*3;
     shape([X-8,y+k,X-2,y+k-1,X+8,y+k,X,y+9],n()<.5?'#aa5224':'#c7741b',null);
     line('#fac260',1,X-6,y+k,X-1,y+k-1,X+5,y+k)
    }
    line(hi+'bf',1.4,X-6,y+5,X,y+8,X+5,y+5);
    if(n()>.78)dot(X-5,y+2,1.7,'#ffdc92')
   }
  }else if(m==='growth'){
   const grass=key==='tallgrass';
   for(let j=0;j<(9);j++){
    const a=n()*T,d=3+n()*14;
    lance(X+n()*W,Y+n()*H,grass?-1.55+n()*.39:a,d+9,grass?4:9,j%3?f:col,ink,.73)
   }
   if(key==='briarwall')line('#34282a',3,X,Y,X-7,Y+13,X+22,Y+21)
  }else if(soft){
   at(X+n()*27,Y+n()*17,n()*1.2-.6,()=>{
    const X=0,Y=0;
    oval(X,Y,15+n()*15,14+n()*12,f,ink,1.2,n()*.63);
   if(m==='cap'){
    for(let j=0;j<3;j++)oval(X+j*9,Y+4,8,6,j===0?hi:col,ink,1.3,-.42);
    dot(X,Y+2,2,'#fadbcf')
   }else{
    arc(X-16,Y+7,X+8,Y-20,X+25,Y+7,hi+'b3',2.1);
    arc(X-12,Y-9,X+16,Y-1,X+3,Y+20,ink,1.75);
    if(m==='eye'&&n()<.31){
     oval(X,Y,13,9,'#edb397',ink,2);dot(X,Y,7,'#c2482c',ink,1.4);oval(X,Y,3,6,ink);dot(X-3,Y-3,1.75,'#fffdec')
    }
   }
   })
  }else{
   const x=X+28*n(),y=Y+23*n(),r=17+n()*33,s=r*(.39+n()*.59),a=n()*2.38-1.19;
   at(x,y,m==='strata'?.25*a:a,()=>{
    flake(3,5,r+5,s+3,ink,n,-.15);
    flake(0,0,r,s,f,n,-.15);

    flake(-3,-s*.32,r*(.43+n()*.32),s*.43,mix(f,col,n()),n,.13);
    if(m==='strata')for(let i=0;i<3;i++)arc(-r*.9,4*i,0,-8+i*4,r*.72,-3+i*4,hi+'83',.7+n()*1.3);
    else if(m==='earth')arc(-8,-11,18,5,-18,17,'#2b191e',3);
    else if(r>29)line(ink+'8d',1.5,-5,-s*.72,-9,0,4,7,0,s);
    for(let i=0;i<11;i++)flake((n()-.5)*r*1.5,(n()-.5)*s,1+n()*4,.6+n(),i%2?hi+'59':ink+'80',n,n())
   })
  }
 }
 {
  for(let y=floor((b.y-150)/78)*78;y<b.y+b.h+150;y+=78)for(let x=floor((b.x-225)/97)*97;x<b.x+b.w+150;x+=97){
   const n=rand(seed(x,y));
   wash(x+n()*72,y+n()*49,146,83,n()<.48?ink+'6b':hi+'28',-.55)
  }
 }
 c.restore();
 if(block||table){c.save();c.clip(mask)}
 for(const [x,y,a,i,j] of edges)at(x,y,a,()=>{
  const n=rand(seed(i,j)+13),s=size,h=8+4*n();
  if(table){
   const outside=field.at(x+s*.5*cos(a)-sin(a)*5,y+s*.5*sin(a)+cos(a)*5);
   if(outside==='tier_ramp')return;
   const depth=a===0?24:13;
   box(-1,-depth,s+2,depth+1,grad(0,-depth,0,0,'#fed181','#a65b39','#71392c','#42222b'));
   for(let j=0;j<3;j++)line(j%2?'#502733':'#c88150',1.45,-1,-3-j*4,s*.4,-4-j*4,s+1,-3-j*4);
   for(let k=0;k<4;k++)flake(n()*s,-depth+1,4+n()*9,2+n()*4,k%2?'#efa968':'#f6ce86',n);
   return
  }
  if((key==='parapet'||key==='gilt_parapet')){
   // Straight, unbroken coping. Lower courses remain visible under a
   // continuous pale bevel, with small returns where the rail turns.
   const gilt=finish==='gilt_parapet',lip=gilt?'#ffedab':'#d3d3cb',rim=gilt?'#b07429':'#635e6c';
   box(-.5,-8,s+1,8,grad(0,-8,0,0,lip,base,ink));
   line(ink,1.4,0,-9,s,-9);line(lip,1.7,0,-7.5,s,-7.5);
   line(rim,1.6,0,-3,s,-3);line(ink,.85,0,-7,0,0);
   if(gilt){line('#f8d572',1.3,0,-2,s,-2);if((i+j)%3===0){
    shape([s/2-5,-6,s/2,-12,s/2+5,-6,s/2,-1],lip,'#935c26',1);dot(s/2,-6,1.9,'#55889c')
   }}
   return
  }
  if(m==='wax'){
   // Join the cut wax into one lip, broken by short rivulets rather than
   // a ring of loose beads. A thin line leaves the seal silhouette clear.
   shape([-.5,-4,s*.52,-6-n()*2,s+.5,-4,s+.5,2,s*.64,4,-.5,2],grad(0,-6,0,3,'#b45922','#eb9732','#8b4022'),ink,1);
   line('#ffcf6f',1.2,0,-3,s*.53,-5,s,-3);
   if(n()<.32){oval(s*.5,3,2.3,5+n()*3,'#df812b',ink,.85);dot(s*.5-1,4,1,'#ffe99a')}
   return
  }

  if(block){
   box(0,-h,s,h+1,grad(0,-h,0,2,colOf(base),base,ink),ink,1.14);
   line(hi,1.4,1,-h+1,s-2,-h+1);

   if(m==='bone'&&(i+j)%3===0)craft.skull(s*.5,-9,9);
   if(m==='drain'||key==='sunkstone_wall'||key==='durance_wall'){
    for(let k=0;k<10;k++)flake(n()*s,n()*16-7,n()*6,2.4,hi+'7a',n,n());
    if(m==='drain'&&n()<.29)arc(4,-9,12,2,s-5,13,'#6be3c3a1',1.4)
   }
   if(m==='fort'&&(i+j)%2===0){box(2,-21,s-5,20,base,ink,2);box(5,-19,s-11,10,tone(base,.28));line(hi,1,4,-20,s-6,-20)}
   if(m==='marble'&&(i+j)%3===0){
    box(2,-24,s-4,25,hi,ink,1.5);oval(s*.5,-13,11,11,base,ink,1.2);oval(s*.5,-14,8,8,null,'#fcebb6',1.4)
   }
   if(key==='palisade'&&a===0)shape([0,-10,0,-29,s*.53,-49,s,-29,s,-10],base,ink,1.7);
    if(m==='wood'){dot(s*.5,-5,2.8,ink);dot(s*.5,-6,1.4,hi)}
  }else{
   for(let k=0;k<4;k++){
    const X=s*k/4,Y=n()*7-6,r=n()*8+8;
    if(m==='growth')lance(X,Y,-.2+n()*3.3,12+n()*12,7,k%3?base:hi,ink,.95);
    else if(soft||m==='wax'){oval(X,Y,r,7,base,ink,1);arc(X-6,Y+1,X,Y-6,X+6,Y,hi,1.6)}
    else{flake(X,Y+4,r,8,ink,n);flake(X,Y-2,r,8,k%2?base:colOf(base),n)}
   }
  }
 })
 if(block||table)c.restore();
 function colOf(f:string){return mix(f,hi,.53)}
}


// The Labyrinth keeps its existing themed edges. Only continuous cores
// receive a relief, so one-cell corridors never lose their profile.
// Neutral wall cells in a built plan take that plan's coursing. A shared
// walk id does not turn an arena, pier or dwelling into a cave.
const dressed=new Set(['authored','labyrinth','arena_court','colosseum','district','districts','metropolis','dungeon','rooms','edifice','bastion','cathedral','civitas','aether_bastion','ship_deck']);
export function hasWallFinish(k:string,layout?:string):boolean {
  if (k==='wall' && dressed.has(layout??'')) return false;
  return Object.hasOwn(finishes,k) || lowCover.has(k);
}
export function paintWallFinishes(c:Brush,z:ZoneDef,g:GridWalkField,ox:number,oy:number,size:number,
  surface:(i:number,j:number)=>string):void {
 const d=g.cell, layout=z.layoutType;
 const field:Field={cell:d,width:g.cols*d,height:g.rows*d,at:(x,y)=>
   x<0||y<0||x>=g.cols*d||y>=g.rows*d?'ground':surface(floor(x/d),floor(y/d))};
 const kinds=new Set<string>();
 for(let j=max(0,floor(oy/d)-2);j<min(g.rows,(oy+size)/d+2);j++)
  for(let i=max(0,floor(ox/d)-2);i<min(g.cols,(ox+size)/d+2);i++){
   const k=field.at((i+.5)*d,(j+.5)*d);
   if(k==='ocular_wall')continue; // Native sockets must stay under the tracking pupils.
   if(k==='wall' && (layout==='labyrinth'||layout==='authored')) {
    const x=i*d,y=j*d;
    // Inset only on the sides bordering a passage. The maze's original
    // lit bevel and contact shadow remain visible through the entire turn.
    const inset=(u:number,v:number)=>field.at(x+(.5+u)*d,y+(.5+v)*d)==='wall'?0:d*.2;
    const l=inset(-1,0),t=inset(0,-1),r=inset(1,0),b=inset(0,1);
    c.save(); c.translate(x-ox,y-oy); c.beginPath();
    c.rect(l,t,d-l-r,d-t-b); c.clip();
    const base=z.theme.wall??z.theme.obstacle, n=rand(seed(i,j));
    const p=tools(c);
    const pale=layout==='labyrinth'?'#ae7447':'#c1a57a';
    for(let a=0;a<2;a++){
      const y=a*d/2;
      p.box(0,y,d,d/2,p.grad(0,y,0,y+d/2,mix(base,pale,.36),mix(base,pale,.12+n()*.09),tone(base,-.25)));
      p.line(tone(base,-.41),.85,0,y,d,y);
      p.line(pale+'6a',.72,1,y+1,d,y+1);
      for(let j=0;j<6;j++)p.flake(n()*d,y+n()*d/2,n()*5,.65,pale+'50',n,-.14);
    }
    c.restore();
   } else if(hasWallFinish(k,layout))kinds.add(k);
  }
 if(!kinds.size)return;
 const bounds={x:ox-48,y:oy-48,w:size+96,h:size+96};
 c.save(); c.translate(-ox,-oy);c.lineJoin='round';c.lineCap='round';
 for(const k of [...kinds].sort())border(c,bounds,field,k,z.tileset);
 c.restore();
}
