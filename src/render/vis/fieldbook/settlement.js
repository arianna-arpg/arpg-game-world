// Reconstructed from the first Lastlight plates. The saved studies used
// close-up sizes. Use the actual fixture radius and retain service labels.
import { Edges } from './edges.js';
import { Wild } from './wild.js';

export const fittings = new Set(('service_sign_oracle service_sign_inn service_sign_smith service_sign_quests '+
 'fountain bench planter dock wall_lantern paved_way market_stall bounty_board harbor_board').split(' '));

// Stagger four courses around one eased centreline. Offset both ends
// along the local normals so the mortar does not open up on the bends.
function pavement(c,group) {
 const {line,wash,shape,flake}=Edges.tools(c);
 const joined=(a,b)=>a&&b&&Math.hypot(b.pos.x-a.pos.x,b.pos.y-a.pos.y)<=(a.radius+b.radius)*1.35;
 for(let start=0;start<group.length;){
  let stop=start+1;
  while(stop<group.length&&joined(group[stop-1],group[stop]))stop++;
  const path=group.slice(start,stop);
  start=stop;
  if(path.length===1){
   const {pos:{x,y},radius:r,rot:a=0}=path[0],u=Math.cos(a)*r*.72,v=Math.sin(a)*r*.72;
   path.splice(0,1,{pos:{x:x-u,y:y-v},radius:r*.86},{pos:{x:x+u,y:y+v},radius:r*.86});
  }
  for(let i=0;i<path.length-1;i++){
   const a=path[i],b=path[i+1];
   line('#93754e9c',(a.radius+b.radius)*1.09,a.pos.x,a.pos.y,b.pos.x,b.pos.y);
  }
  // Lay the entire mortar bed first. A later segment's round end cap
  // would otherwise cover the previous course with a bare stripe.
  for(let i=1;i<path.length;i++){
   const a=path[i-1],b=path[i];
   line('#88735b',(a.radius+b.radius)*.945,a.pos.x,a.pos.y,b.pos.x,b.pos.y);
  }
  for(let i=0;i<path.length-1;i++){
   const a=path[i],b=path[i+1],r=(a.radius+b.radius)*.5;
   const P=a.pos,Q=b.pos,A=path[i-1]?.pos||P,B=path[i+2]?.pos||Q;
   const len=Math.hypot(Q.x-P.x,Q.y-P.y);
   if(len<1)continue;
   const n=Wild.rand(Wild.seed(P.x,P.y)),pieces=Math.max(1,Math.ceil(len/(r*.94)));
   const point=(u,v)=>{
    const t=u/len,f=t*t*(3-2*t),h=t*(1-t),j=h*(1-t)*.5,k=h*t*.5;
    const x=P.x+(Q.x-P.x)*f+(Q.x-A.x)*j-(B.x-P.x)*k;
    const y=P.y+(Q.y-P.y)*f+(Q.y-A.y)*j-(B.y-P.y)*k;
    const angle=Math.atan2((Q.y-A.y)*(1-t)+(B.y-P.y)*t,(Q.x-A.x)*(1-t)+(B.x-P.x)*t);
    const d=(a.radius*(1-t)+b.radius*t)*v;
    return [x-d*Math.sin(angle),y+d*Math.cos(angle)];
   };
   for(let row=0;row<4;row++){
    const step=len/pieces,lo=(row-2)*.455+.032,hi=lo+.409;
    for(let k=0;k<=pieces;k++){
     const u=Math.max(0,k-(row%2)*.45)*step+.4,v=Math.min(len,(k+1-(row%2)*.45)*step)-.36;
     if(v-u<2)continue;
     const lip=1+n()*.9,low=lo+n()*.038;
     shape([...point(u+lip,low),...point(v-1,low),...point(v,low+.055),...point(v-.5,hi),...point(u+1.2,hi),...point(u,hi-.07),...point(u,low+.058)],
       Wild.mix('#a98760','#f4dfb7',.32+n()*.53),'#80664e',.51);
     line('#fff4d890',.86,...point(u+lip,low+.046),...point(v-1,low+.046));
    }
   }
   for(let j=0;j<len*.63;j++){
    const sign=j%2?1:-1;
    const [x,y]=point(n()*len,sign*(.94+n()*.41));
    if(j%4===0)wash(x,y,6,4,'#c6a56961');
    flake(x,y,.9+n()*2.5,.6+n()*1.7,j%3?'#dec395a9':'#99724b8e',n,n())
   }
  }
 }
}

export function settlement(env,group,visuals){
 const {ctx:c,time,world}=env;
 if(group[0].kind==='paved_way')return pavement(c,group);
 const {shape,box,oval,line,dot,arc,at,grad,wash}=Edges.tools(c);
 const ink='#43312a',warm='#eebb79',gold='#ffe09a',metal='#4b4543',wood='#8f5534';
 function board(x,y,w,h){
  box(x,y,w,h,grad(x,y,x,y+h,'#c88b55',wood,'#78452e'),ink,1.18);
  line(warm,.84,x+1,y+1,x+w-1,y+1)
 }
 function pin(x,y){board(x-2.7,y-2.7,5.4,5.4);dot(x,y,1.22,ink)}
 function star(x,y,r,m=4){
  const p=[];for(let i=0;i<m*2;i++){
   const a=i*Math.PI/m,q=i%2?r*.35:r;p.push(x+Math.cos(a)*q,y+Math.sin(a)*q)
  }shape(p,gold)
 }
 for(const d of group){
  const {kind:k,pos:{x,y},radius:r}=d,n=Wild.rand(Wild.seed(x,y));
  const sign=k.startsWith('service_sign_');
  if(sign){
   const p=visuals[k].params;
   if(Math.hypot(world.player.pos.x-x,world.player.pos.y-y)<(p.labelRadius??280))
    env.labelSink?.(d,d.pos,x,y-r-10,p.name,p.color,{font:'bold 12px Verdana',stroke:true})
  }
  at(x,y,sign||k.endsWith('_board')?0:d.rot||0,()=>{
   const scale=r/(k==='wall_lantern'?10:k==='dock'?26:22);
   c.scale(scale,scale);
   if(sign){
    const fill={service_sign_oracle:'#215854',service_sign_inn:'#513747',service_sign_smith:'#364758',service_sign_quests:'#91432b'}[k];
    board(-3,9,6,18);pin(0,24);
    const rim=[-12,-21,12,-21,21,-13,21,12,12,20,-12,20,-21,12,-21,-13];
    shape(rim,ink,'#392924',1.04);shape(rim.map(t=>t*.88),grad(-15,-17,12,20,Wild.tone(fill,.14),fill,Wild.tone(fill,-.19)),warm,1.45);
    if(k==='service_sign_oracle'){
     shape([-14,0,0,-8,14,0,0,8],gold);dot(0,0,4.9,fill);dot(-1.6,-1.6,1.16,'#fff5d6')
    }else if(k==='service_sign_smith'){
     at(0,0,.69,()=>{board(-2,-5,4,19);shape([-10,-10,11,-10,12,-4,7,-2,-10,-2],gold,ink,1)})
    }else if(k==='service_sign_inn'){
     c.beginPath();c.arc(-1,0,11,1.02,4.49);c.bezierCurveTo(-12,0,-4,9,5,9.4);c.closePath();c.fillStyle=gold;c.fill();star(7,-6,5)
    }else{
     box(-8,-10,16,20,gold);for(let j=-5;j<=5;j+=5)line(wood,1.31,-4.5,j,4.5,j)
    }
   }else if(k==='bench'){
    for(const s of [-1,1])board(16*s-2,-10,4,20);
    for(let i=0;i<3;i++)board(-20,i*6-9,40,5.7);
    for(const s of [-16,16])for(const t of [-7.8,7.8])pin(s,t)
   }else if(k==='bounty_board'||k==='harbor_board'){
    board(-2.9,2,5.8,20);board(-24,-12,48,24);
    if(k==='harbor_board'){
     box(-21,-9,42,18,'#245363',ink,1);
     oval(0,-5,2.5,2.5,null,gold,1.72);line(gold,1.7,0,-3,0,6);
     line(gold,1.71,-7,1,0,6,7,1);line(gold,1.5,-4,-1,4,-1)
    }else for(let j=-1;j<=1;j++)at(j*12,0,n()*.19-.13,()=>{
     box(-5,-7,10,14,j?'#f2d39c':'#ffe5b8',ink,.8);dot(0,-5.5,1.18,'#9a3424');
     line(wood,.86,-3,-2,3,-2);line('#b98654',.58,-3,1,1,1)
    })
   }else if(k==='dock'){
    for(const s of [-19,19])board(s-2,-25,4,48);
    for(let i=0;i<6;i++)board(-23,-23+i*8,46,7.85);
    for(const s of [-20,20])for(const t of [-13,20]){
     dot(s,t,3.3,'#c18855',ink,1);dot(s,t,1.7,ink)
    }
    line('#edd19d',1.28,-20,-13,-14,5,-20,20);
    dot(12,14,4.9,'#b8432a',ink,1);oval(12,14,3.45,3.45,null,'#ffebc7',1.5);dot(12,14,2.4,wood)
   }else if(k==='wall_lantern'){
    dot(0,5,7,metal,ink,.94);board(-2,-11,4,17);
    wash(0,-7,22,22,'#f6ac44aa');
    box(-5,-11,10,10,'#ffca61',ink,1.25);box(-2.5,-10,5,8,'#fff8cf');
    shape([-8,-11,0,-19,8,-11],metal,ink,1.19)
   }else if(k==='market_stall'){
    board(-24,9,48,12);
    for(let i=0;i<14;i++)for(let j=0;j<2;j++)dot(-18+i*2.8,12+j*4,2.08,i<6?'#cf5732':i<10?'#e7ad3d':'#94aa4c',ink,.42);
    for(let i=0;i<7;i++){
     const f=i%2?'#296764':'#eed091',u=-22+i*6.3;
     box(u,-18,6.3,22,grad(u,-18,u,4,Wild.tone(f,.18),f,Wild.tone(f,-.1)),ink,.65);
     box(u,4,6.3,6,f,ink,.65)
    }
    board(-24,-20,48,3);pin(-21,11);pin(21,11)
   }else if(k==='planter'){
    board(-22,-7,44,14);box(-20,-5,40,9,'#4b3829');
    for(let i=0;i<21;i++)oval(n()*37-18,n()*6-3,3.6,2.5,i%3?'#647432':'#91a14a',null,0,n()*3);
    for(let j=-2;j<=2;j++){const u=7.6*j,v=-2+n()*2;for(let i=0;i<5;i++)dot(u+Math.cos(i*1.257)*1.8,v+Math.sin(i*1.257)*1.8,1.42,j%2?'#ffb554':'#ffefbb');dot(u,v,1.3,'#f6c54d')}
   }else if(k==='fountain'){
    dot(0,2,23,'#544536',ink,1.2);dot(0,0,21.8,'#b39368');
    for(let i=0;i<19;i++)at(0,0,i*2*Math.PI/19,()=>box(-3.38,-22,6.66,4.78,Wild.mix('#c7a979','#f3deb0',n()),ink,.74));
    dot(0,0,17,grad(0,-17,0,17,'#24545c','#306e76','#7cbcb0'),ink,1);
    for(let i=0;i<4;i++)at(0,0,i*Math.PI*.5,()=>{
     line('#b4fff0',.8,6,0,13,0);const x=12.5+Math.sin(time*3+i)*.8;arc(x,-2,x+2.9,0,x,2,'#f2ffe8',.86)
    });
    dot(0,0,7,'#ddbf84',ink,1);dot(0,0,5.5,'#46767c',ink,.83);star(0,0,5,6)
   }
  })
 }
}
