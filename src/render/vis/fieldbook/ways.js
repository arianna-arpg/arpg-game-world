import { Wild } from './wild.js';
import { Craft } from './craft.js';
import { Edges } from './edges.js';
// Ways below. Same sun, contact tones and local grit as the Wildlands.
// A deep cut has a walk-in apron. Colony mouths stay shallow and toothy.
export const Ways=(()=>{
 const {sin,cos,PI,abs,max,min}=Math,T=PI*2,{mix,tone,rand,seed}=Wild;
 const both=[-1,1];
 function draw(c,t,phase=3,clock=0,roll=0){
  const {id:k,stone:m,light:l}=t,fin=phase===3;
  const n=rand([...k].reduce((v,x)=>Math.imul(31,v)+x.charCodeAt(0),roll));
  const P=Edges.tools(c),{dot,oval,line,shape,path,box,grad,wash,at,arc,alpha,flake,lance,facet}=P;
  const ink=mix('#191522',m,.12),lo=tone(m,-.48),hi=tone(m,.52),deep='#110f1b',pale='#fff1c4';
  const breath=(1+sin(clock*(k==='kiln_maw'?1.06:2.3)+.35))*.5,lit=l!=='#000000';
  const colony=k.startsWith('colony_'),color=(v=0)=>tone(m,v),face=grad(-21,-25,18,23,hi,m,lo);
  c.save();c.lineJoin=c.lineCap='round';
  function mirror(fn){for(const s of both)at(0,0,0,()=>{c.scale(s,1);fn(s)})}
  function rim(points,base=m,bevel=3){
   const p=points,cap=p.map(([x,y])=>[x-1,y-bevel]);
   path(p,tone(base,-.53),ink,1.2);
   path(cap,grad(-24,-26,20,15,tone(base,.4),base,tone(base,-.23)),ink,1.05);
   if(fin)shape(cap.slice(0,min(4,cap.length-1)).flat(),null,tone(base,.65),1)
  }
  function chips(x,y,w,h,num,col=m){
   for(let i=0;i<num;i++){
    const a=T*n(),q=.62+n()*.57,u=x+w*q*cos(a),v=y+h*q*sin(a),r=n()*3+.45;
    flake(u+.5,v+1,r*1.2,r*.74,ink+'54',n,a);
    flake(u,v,r,r*.64,tone(col,n()*.68-.32)+'c6',n,a)
   }
  }
  function fan(x,y,size,base='#67833b',a=0,count=5){
   at(x,y,a,()=>{
    for(let i=0;i<count;i++){
     const turn=-2.72+2.31*i/(count-1),r=size*(.63+.47*n()),h=turn-.15;
     lance(0,0,turn,r,r*.35,tone(base,n()*.4-.18),tone(base,-.65),.72);
     if(fin)line(tone(base,.47),.67,0,0,cos(h+.15)*r*.81,sin(h+.15)*r*.81)
    }
   })
  }
  function shard(x,y,size,a,col,wide=.36){
   at(x,y,a,()=>{
    const w=size*wide;
    shape([-w,0,-w*.7,-size*.58,0,-size,w*.82,-size*.54,w,0,0,2],tone(col,-.22),ink,1);
    shape([-w,0,-w*.7,-size*.58,0,-size,-w*.1,-size*.42,0,1],tone(col,.43));
    shape([0,-size,-.1*w,-.42*size,w,0,.82*w,-size*.54],col);
    if(fin)line(tone(col,.72),.88,-w*.43,-size*.61,0,-size+.3)
   })
  }
  function bubbles(x,y,r,num,col=l){
   if(!fin)return;
   for(let i=0;i<num;i++){
    const u=(clock*(.14+.04*(i%3))+i*.618)%1,X=x+r*sin(17*i)+sin(5*u+i)*2,Y=y-19*u;
    alpha(.76*sin(PI*u),()=>{dot(X,Y,1.25+.75*sin(i*6.1),col+'44','#d3ffff',.6);dot(X-.44,Y-.7,.5,'#ffffff')})
   }
  }
  function glow(x,y,w,h,col=l){
   if(lit&&fin)alpha(.46+.49*breath,()=>wash(x,y,w,h,col+'d7'))
  }
  function embers(x,y,r,count=6,col=l){
   if(!fin)return;
   for(let i=0;i<count;i++){
    const u=(i*.618+clock*(.18+.036*(i%4)))%1,X=x+r*sin(i*51)+3*cos(u*6+i),Y=y-u*24;
    alpha(Math.sin(u*PI),()=>{wash(X,Y,4,5,col+'8a');dot(X,Y,i%2?.58:1,tone(col,.46))})
   }
  }
  function silk(x,y,w,h){
   if(!fin)return;
   at(x,y,0,()=>{
    const ends=[[w,0],[w*.7,h*.4],[w*.33,h*.69],[0,h]];
    for(const [a,b] of ends)line('#fff5efae',.58,0,0,a,b);
    for(const j of [.4,.67,.96])for(let i=1;i<4;i++){
     const [a,b]=ends[i-1],[d,e]=ends[i];
     arc(a*j,b*j,(a+d)*.57*j,(b+e)*.58*j,d*j,e*j,'#f1eaf1af',.65)
    }
   })
  }
  function horn(x,y,r,a){
   at(x,y,a,()=>{
    c.beginPath();c.moveTo(-5,1);c.quadraticCurveTo(r*.6,1,r*.78,-r);c.quadraticCurveTo(r*.85,-r*.23,5,5);c.lineTo(-3,5);c.closePath();
    P.finish(grad(0,-r,4,3,pale,'#d4b17a','#795039'),ink,1.25);
    if(fin)for(let j=0;j<3;j++)line('#62432b',.9,1+j*2,.8-j,3.5+j*2,4.5-j)
   })
  }
  // Worn route. Individual treads darken towards the vanishing edge.
  function stairs(y,w,count=5,col=m,turn=0){
   for(let i=count-1;i>=0;i--){
    const f=i/count,X=turn*(1-f),Y=y+f*21,W=w*(.62+f*.42),C=mix(deep,col,.11+f*.95);
    shape([X-W,Y,X+W,Y,X+W+2,Y+4.5,X-W-1,Y+5],C,ink,.74);
    if(fin){line(tone(C,f*.5),1,X-W+1,Y+.6,X+W*.54,Y+.6);line(ink+'be',.65,X+W*sin(i*22+3)*.61,Y,X+W*sin(i*22+3)*.61+1.3,Y+2)}
   }
  }
  function fringe(x,y,r,col=m){
   if(!fin)return;
   wash(x,y,r*1.65,r*.64,col+'87');
   for(let j=0;j<19;j++){
    const u=x+(n()-.5)*r*2,v=y+(n()-.5)*r*.74;
    flake(u,v,1+n()*r*.31,1+n()*1.36,tone(col,n()*.53-.27)+'a7',n,n()*.49-.25)
   }
  }
  function trail(col=m){
   wash(0,17,28,23,tone(col,-.27)+'a1');
   for(let i=0;i<26;i++){
    const x=(n()-.5)*32,y=9+29*n();
    flake(x,y,2+7*n(),1+3*n(),tone(col,n()*.58-.24)+(y>29?'3d':'8f'),n,n()*.65-.32)
   }
  }
  function tunnel(w=22,y=12,height=31,step=false){
   trail();const top=y-height;
   shape([-w-4,y,-w,top+9,-w*.55,top,w*.52,top-1,w-1,top+6,w+4,y,11,y+7,-11,y+8],
    grad(0,top,0,y+9,deep,'#15111c',mix(lo,l,.27),m),ink,1.3);
   if(step)stairs(y-8,w*.83);
   if(fin)alpha(.67,()=>glow(-2,y-4,w*1.34,height*.45));
   if(fin&&lit)line(l+'8c',.87,-w*.46,y-1,-6,y-2,3,y-1)
  }
  function blocks(w=26,h=22,num=11,base=m){
   for(let j=0;j<num;j++){
    const a=PI*(j+.5)/num-PI*.5;
    const stone=(f,u)=>[sin(f)*(w+u),7-cos(f)*(h+u)];
    const a0=a-PI*.5/num,a1=a+PI*.5/num,o=j===num>>1?11:7+n()*2;
    rim([stone(a0,-5),stone(a0,o),stone(a1,o-1),stone(a1,-5)],tone(base,n()*.3-.19),3.6)
   }
  }
  function sill(x,y,w,h,col=m){
   rim([[x-w,y-1],[x-w+2,y-h],[x+w-1,y-h],[x+w,y],[x-w*.66,y+1]],col,2.8)
  }
  function beam(x,y,u,v,width,wood='#895332'){
   const a=Math.atan2(v-y,u-x),h=Math.hypot(u-x,v-y);
   at(x,y,a,()=>{
    box(-2,-width*.5,h+4,width,grad(0,-width*.5,0,width*.5,tone(wood,.43),wood,tone(wood,-.55)),ink,1.28);
    if(fin){line(tone(wood,.63),.81,-1,-width*.4,h*.69,-width*.4);line(ink+'89',.76,h*.23,.6,h*.65,-.4,h-.6,.2)}
   })
  }
  function lamp(x,y,col=l){
   line(ink,1.4,x,y-10,x,y+1);
   oval(x,y,3.9,5.4,grad(x,y-5,x,y+5,'#534135',col,deep),ink,1.08);
   box(x-2.4,y-6,4.8,2,'#d8a862',ink,.8);glow(x,y,11,12,col);
   dot(x-.6,y-.7,1.8,pale)
  }
  function shoulder(w,h,num=14,col=m){
   for(let i=0;i<num;i++){
    const a=-.25+(PI+.51)*i/(num-1),x=cos(a)*w,y=5-sin(a)*h;
    facet(x,y,7+8*n(),n,tone(col,n()*.32-.17))
   }
  }
  function bed(w,h){
   wash(1,6,w*1.57,h*1.56,lo+'d9');
   wash(1,6,w*1.2,h*1.2,ink+'d9');
   if(fin){
    for(let i=0;i<24;i++){
     const a=T*n(),x=cos(a)*w,y=sin(a)*h;
     wash(x,y,12+n()*14,7+n()*9,tone(m,n()*.44-.23)+'72',a)
    }
    chips(0,1,w*1.15,h*1.1,49)
   }
  }
  function throat(w,h,cx=0,cy=0){
   const ring=Array.from({length:15},(_,i)=>{
    const r=1+n()*.128,a=i*T/15;return [cx+cos(a)*w*r,cy+sin(a)*h*r]
   });
   path(ring.map(([x,y])=>[x*.98,y-3]),lo,ink,1.45);
   path(ring,grad(0,cy-h,0,cy+h,mix(m,ink,.38),deep,deep,mix(lo,l,.27)),ink,1.2);
   glow(cx,cy+h*.36,w*.91,h*.85)
  }
  function archStones(){
   const cat=k==='crypt_gate',paleWay=k==='lychway_gate',royal=k==='barrow_door';
   if(royal){
    wash(0,-8,65,44,'#61723a');wash(0,-14,56,32,'#869043');
    for(let i=0;i<47;i++){
     const a=n()*PI,x=46*cos(a),y=2-29*sin(a);
     flake(x,y,n()*13+4,n()*6+4,n()<.57?'#abb7508f':'#41502196',n);
     if(fin&&i%4===0)fan(x,y,n()*5+6)
    }
    tunnel(19,14,32,true);
    mirror(()=>{for(let i=0;i<3;i++)sill(25-i,16-i*10,7,10,'#86816a')});
    rim([[-34,-12],[-31,-22],[5,-25],[36,-20],[32,-11]],'#8d8172',5);
    for(let j=0;j<5;j++)beam(-17+2*j,-11,-18+2.2*j,14+j*.61,2.7);
    for(const y of [-6,8])beam(-18,y,-9,y+2,3,'#61616c');
    if(fin){fringe(-27,16,14,'#738439');fringe(27,16,14,'#738439');dot(-11,2,2.25,null,'#dab063',1);for(let i=0;i<6;i++)fan(-23+9*i,-25+n()*4,6,'#899b45')}
   }else{
    const h=paleWay?31:22;
    tunnel(22,13,h+4,true);blocks(26,h,cat?11:13);
    mirror(()=>{
     for(let i=0;i<3;i++)sill(28,18-i*6,8-i,6);
     if(paleWay){
      sill(33,13,6,34);sill(33,-15,8,5);shard(33,-22,19,.07,hi,.29);
      line(ink,2,32,-13,32,6);line(l,1,32,-12,32,5);
      line(l+'aa',1,12,8,17,25);glow(17,20,8,7)
     }else if(fin){facet(36,12,6,n,m);fan(35,16,9,'#8e8a51')}
    });
    if(cat)Craft.atelier(c,'downs',P,ink,m,hi,m).skull(0,-20,7,0);
    else {shard(0,-21,17,0,'#a6baca');glow(0,-19,12,9);dot(0,-21,2,pale)}
   }
  }
  function temple(){
   const egypt=k==='sphinx_gate',blue='#326273',gold='#e8b352';
   tunnel(23,13,37,true);
   mirror(()=>{
    const w=egypt?43:36;
    rim([[19,16],[19,-23],[w-6,-23],[w,14],[32,18]],m,5);
    sill(31,20,egypt?14:10,6);
    if(egypt){
     for(let j=0;j<4;j++)line(lo,.7,20,-12+j*7,37+j,-12+j*7);
     shape([22,-16,29,-16,31,10,27,14,22,10],blue,ink,1);
     line(gold,1,24,-14,24,9,27,11,29,9,27,-13);
     if(fin)for(const y of [-11,-6,-1,4])line(gold,.8,25,y,27,y+1);
     sill(28,-18,14,6);
     if(fin){line(lo,1.1,36,-16,33,-13,35,-7,32,-4);fringe(36,16,13,'#cf904b');fringe(19,22,10,'#d99b5b')}
    }else{
     sill(27,-10,10,6);sill(28,11,9,5);
     line(ink,2,21,4,21,-9,30,-9,30,2,25,2,25,-5,27,-5);
     if(fin)line(hi,.75,22,4,22,-8,29,-8);
     for(let j=0;j<4;j++)line('#6a2421b1',1.4,30-j,9,31-j,12+5*n());
     if(fin){fringe(30,17,12,'#a59260');line('#84382f',1.3,22,7,26,8,29,14)}
    }
   });
   sill(0,-16,egypt?42:37,9);
   if(egypt){
    rim([[-39,-24],[-45,-32],[44,-32],[39,-24]],gold,2.6);
    mirror(()=>{
     shape([3,-24,35,-29,29,-21,6,-18],blue,ink,1);
     if(fin)for(let i=0;i<6;i++)line('#8fdac2',.85,8+i*4,-23-i*.52,6+i*4,-20-i*.44)
    });
    if(fin){
     for(let i=0;i<22;i++)flake(-36+n()*72,-31+3*n(),n()*2,.59,'#8c552c9f',n);
     line('#884227',1,-30,-34,-27,-31,-28,-29,-24,-25);
     line('#ffe694',1,2,-34,35,-34)
    }
    dot(0,-23,7,gold,ink,1.4);dot(0,-23,4.7,'#bd6631',pale,1);glow(-1,-24,9,8)
   }else{
    mirror(()=>horn(6,-26,22,.16));
    shape([-11,-29,11,-29,8,-20,0,-13,-8,-20],lo,ink,1.55);
    line('#e0b065',1.25,-7,-26,7,-26,0,-18,-4,-23,1,-23)
   }
  }

  function woodgate(){
   const hag=k==='hovel_door',hunt=k==='hunt_gate',gap=k==='stamping_gap';
   tunnel(21,13,hag?32:29,hag);
   if(gap){
    shoulder(32,17,13,'#8e9394');
    for(let i=-3;i<=3;i++)oval(i*9,-15+abs(i)*2,7+n()*6,4+n()*2,'#d1e0d7');
    mirror(()=>{
     beam(29,15,32,-27,10);beam(34,-12,42,-20,4);beam(27,6,38,-4,6);
     for(let i=0;i<4;i++)shard(28+2*i,-23,n()*10+2,.18,'#bda274');
     fan(36,15,11,'#8c966a')
    });
    for(let i=0;i<5;i++)at((i%2?5:-4)+sin(i)*3,5+i*6,(i%2-.5)*.61,()=>mirror(()=>{
     oval(1.38,0,1.14,2.5,'#462e248c',null,0,.24);
     if(fin)arc(.7,2,3,1,2.5,-1,'#dfa965',.51)
    }));
    if(fin){
     for(let i=0;i<19;i++)flake(-31+62*n(),-15+n()*6,3+n()*7,2+n()*3,'#e6f2ebaa',n,n()*.28);
     for(const x of [-22,26])fringe(x,17,14,'#8c8363');
     embers(8,4,17,5,'#ffe2b6')
    }
   }else if(hunt){
    mirror(()=>{
     beam(26,17,30,-32,9);beam(20,15,24,-21,4);
     for(let j=0;j<3;j++)line('#cc9b62',1.25,21,5+j*2,32,6+j*2);
     facet(34,16,9,n,'#606273')
    });
    beam(-36,-15,37,-17,10);
    mirror(()=>{
     for(let j=0;j<3;j++)line('#d0974f',1.3,26+j*2,-21,30+j*2,-11);
     const antler=[2,-17,13,-22,21,-31,19,-44];
     for(const [col,r] of [[ink,5],['#cead82',3]]){
      line(col,r,...antler);line(col,r*.67,14,-24,13,-35,8,-40);line(col,r*.57,20,-29,28,-34,31,-41)
     }
     lamp(18,-3)
    });
    shape([-7,-23,0,-26,7,-23,3,-13,0,-9,-3,-13],pale,ink,1.4);
    mirror(()=>line(ink,2,2,-17,4,-20))
   }else{
    for(let i=-3;i<=3;i++)if(abs(i)>=2)beam(i*10,15,i*9-3,-21,11);
    beam(-25,15,-29,-21,6);beam(22,15,19,-20,6);
    for(let i=0;i<4;i++)beam(8+i*3,17-i*.8,5+i*3,-12,3.8);
    for(const y of [-6,10])beam(6,y+2,19,y,2.5,'#685651');
    dot(9,3,1.6,'#dba94c',ink,.8);
    shape([-44,-4,-30,-28,-8,-39,14,-36,33,-28,41,-8,24,-9,0,-16,-30,-5],face,ink,1.8);
    for(let i=-9;i<=9;i++){
     const x=i*4.3,a=abs(i),y=-14+a+n()*3,h=-37+a*.94;
     line(ink,5.2,x*.59-6,h,x*.94,y-6,x,y);
     line(mix('#867037','#daa85d',n()),3.7,x*.59-6,h,x*.94,y-6,x,y);
     if(fin)line('#ffe19691',.82,x*.65-6,h,x-.2,y-1)
    }
    for(let i=0;i<10;i++)fan(-29+6*i,-33+n()*5,7+n()*4,'#788d46');
    beam(-37,-8,-41,12,3);lamp(-16,-1);fan(34,14,14);fan(-30,14,9);
    if(fin)embers(-19,9,9,5)
   }
  }
  function tree(){
   const web=k==='spinney_bole';
   tunnel(19,14,33);
   if(web){
    oval(-3,-26,29,12,'#582f24',ink,1.6);
    for(let j=0;j<3;j++)oval(-3,-27,26-j*5,10-j*2,'#341e1e','#a8774b',1.7);
    for(let j=-2;j<=2;j++)shard(j*7-3,-17,11+n()*10,n()-.45,'#874d30');
    mirror(()=>{
     shape([14,-13,17,-37,24,-30,32,-40,29,-12,38,3,54,12,36,14,37,25,21,19,24,3],
      grad(15,0,40,0,'#442429','#976039','#4d3430'),ink,1.46);
     for(let i=0;i<3;i++){
      const x=18+i*4;
      line(i===0?lo:'#cca25e',1.2,x,-26,x-2,-13,x+4,4,x+9,11);
      const end=18+i*14+n()*5;
      shape([22+i*4,3,30+i*2,11,end,26-i*5,end-5,25-i*5,21+i*5,15],face,lo,1.1);
      line(hi,.75,24+i*4,10,end-5,24-i*5)
     }
     fan(38,7,11,'#62803e');fringe(35,22,16,'#628038')
    });
    silk(-19,-17,32,31);silk(29,-4,21,19);
    if(fin){for(let i=0;i<3;i++)oval(-14+i*4,-6+n()*2,2.3,4,'#d6cad0','#867168',.65);embers(4,10,10,5)}
   }else{
    mirror(s=>{
     for(const [col,r] of [[ink,12],['#695031',9],['#947242',4]])arc(28,18,38,-13,-3,-30,col,r);
     for(let i=0;i<7;i++){
      const x=31-i*i*.85,y=12-i*7,a=-.42-i*.28,r=18+n()*8;
      lance(x,y,a,r,10,color(n()*.56-.23),ink,1.1);
      if(fin)line('#a2c768',.92,x,y,x+r*cos(a),y+r*sin(a))
     }
     for(let i=0;i<3;i++){
      const x=17+4*i,y=-6+n()*15+(s<0?5:0);
      arc(x,-20,x-4,y-5,x,y,'#839441',1.3);
      lance(x,y-2,1.32,9,6,'#da6552',ink,.8);line('#ffcf69',1,x,y,x+1,y+5)
     }
     fan(29,17,17);fan(39,15,12,'#588f45')
    });
    fan(-2,-25,18,'#8ca741');silk(16,-17,-22,22);embers(5,8,16,7)
   }
  }
  function hive(){
   const wax=k==='wax_gate';
   if(wax){
    for(let j=0;j<3;j++)for(let i=-2;i<=2;i++){
     const x=i*17+(j===1?8.5:0),y=9-14*j;
     if(abs(x)>39||abs(x)<24&&j!==2)continue;
     const cell=h=>Array.from({length:6},(_,k)=>[x+h*sin(k*PI/3),y+h*cos(k*PI/3)]);
     rim(cell(10),color(n()*.39-.16),3);
     path(cell(6),grad(0,y-6,0,y+7,'#4e2925','#b85f28','#ffd85a'),lo,.88);
     if(fin)glow(x,y+3,6,3)
    }
    mirror(()=>{fan(38,16,13,'#84a337');fan(29,21,9)});
    shape([-21,14,-23,-10,0,-26,23,-10,21,14,14,13,16,-8,0,-18,-16,-7,-15,14],face,ink,1.3);
    shape([-15,14,-16,-7,0,-18,16,-8,14,14],grad(0,-17,0,15,deep,lo,'#fdad36'),ink,1);
    if(fin)for(const [x,d] of [[-13,7],[-9,3],[6,6],[10,11],[14,4]]){
     const y=-17+abs(x)*.64;line('#ffb436',2.4,x,y,x,y+d);dot(x,y+d,1.67,'#ffc74c');dot(x-.45,y+d,.62,pale)
    }
    trail();glow(1,10,19,10);embers(0,9,12)
   }else{
    for(const x of [-32,25,-17,11,-3]){
     const h=22+n()*10+(33-abs(x))*.73;
     at(x,8,0,()=>{
      shape([-19,6,-9,-h*.7,-6,-h,4,-h+1,11,-h*.32,20,8],grad(-14,0,14,0,'#ebb660',m,lo),ink,1.16);
      oval(-1,-h,5.6,2.3,deep,'#f7bc67',1.36);
      if(fin)for(let j=0;j<4;j++){arc(-5+j*2,-h+6,-9+j*5,-12,-13+j*6,0,j===1?lo:hi,1.12);flake(n()*12-6,-h*n()*.73,n()*4,1,lo+'7e',n)}
     })
    }
    for(let j=0;j<3;j++)oval(j*8-10,-21+(j===1?-7:0),2.6,4.6,ink,hi,1);
    trail();shape([-16,15,-13,-1,-5,-13,1,-17,13,-8,17,14],grad(0,-12,0,17,deep,ink,'#9f5522'),lo,2);
    mirror(()=>{for(let j=0;j<3;j++)arc(14+j*2,-7,16+j*4,12,25+j*8,19-j*2,hi,1.8)});
    glow(0,10,17,8);embers(-1,12,8,4);
    mirror(()=>{fringe(33,13,21,'#c07736');fringe(22,19,16,'#e29e59')})
   }
  }
  function alpine(){
   const snow=k==='frostmaw_maw',ice=k==='glacier_mouth',horns=k==='horn_gate',midden=k==='midden_mouth';
   if(ice){
    trail('#96c7db');
    shape([-29,-20,-5,-32,26,-28,18,-17,27,-9,11,20,-17,17,-26,2],grad(0,-32,0,22,'#15455e','#0e1836','#1a4272','#91dfe6'),ink,1.6);
    mirror(s=>{
     const p=s<0?[[6,-34],[15,-20],[11,-11],[22,-3],[9,10],[16,21],[41,16],[47,-6],[40,-29]]:[[8,-29],[4,-17],[9,-8],[2,0],[13,12],[15,23],[38,15],[42,1],[34,-18]];
     path(p,grad(9,-3,36,5,'#1b5079','#7edbe6','#c3e2ea'),ink,1.3);
     const edge=p.slice(0,6).map(([x,y])=>[x+9,y-10]);
     path([...edge,...p.slice(6).reverse()],'#c3edf0','#5889a4',1);
     shape(edge.flat(),null,'#f2fcf4',2.4);
     if(fin)edge.slice(0,5).forEach(([x,y],i)=>{
      line('#4f9ab4',1.06,x,y,p[i][0],p[i][1]);
      if(i%2===0)line('#6dadcb',1,x,y,x+6,y-3,x+9,y-.5,x+15,y-2)
     })
    });if(fin)mirror(()=>{
     fringe(31,18,18,'#badfe4');
     for(let j=0;j<9;j++)flake(32+15*n(),-19+26*n(),6*n(),2,'#f6fffba2',n,-.35);
    });
    glow(0,9,19,13);embers(1,8,10,7,'#e9fcff')
   }else if(midden){
    for(let i=0;i<3;i++){
     const w=47-i*4,y=17-10*i;
     rim([[-w,y-6],[-w+4,y-20],[-16,y-29],[13,y-26],[w-5,y-21],[w,y-4],[w-12,y+1],[-32,y+3]],color(i*.14-.1),5)
    }
    trail();
    shape([-22,12,-18,-3,-27,-13,-14,-12,-7,-23,4,-11,18,-16,13,-3,25,3,11,16,-5,9],grad(0,-15,0,17,deep,ink,m),lo,1.7);
    glow(-2,5,17,12);
    if(fin){
     const bone=Craft.atelier(c,'needles',P,ink,m,hi,m);
     bone.skull(-23,11,6,.3);bone.shaft(-36,13,15,-.21);bone.shaft(26,8,18,-.53);
     for(const x of [9,-31,23])fan(x,-21,9,'#af873d');
     for(let i=0;i<3;i++)line(lo,.8,-43+i*11,-9-i*9,-38+i*11,-8-i*9,-35+i*11,-12-i*9);
     fringe(-32,18,18);fringe(31,16,18)
    }
   }else{
    shoulder(32,22,15);
    tunnel(horns?19:22,12,horns?30:34,horns);
    if(snow){
     mirror(()=>{for(let j=0;j<3;j++)facet(28+j*6,14-j*4,10-j*1.5,n,color(.17+j*.14))});
     for(let j=-5;j<=5;j++){
      const x=j*4.6,y=-22+j*j*.59;
      shard(x,y,n()*10+5,PI-.1*j,'#92d1e4',.18)
     }
     for(let i=-4;i<=4;i++){
      const y=-23+i*i*.95,x=i*7;
      oval(x,y,6+n()*5,3.5+n()*4,'#d4e9ee');if(fin)arc(x-5,y-1,x,y-6,x+5,y-3,'#f8fff5',1.6)
     }
     if(fin){
      for(let i=-7;i<=7;i++){
       const x=i*4.75,y=-24+i*i*.39;
       flake(x,y,7+n()*10,4+n()*6,n()<.5?'#e9f6f2':'#d2e9eb',n,i*.11);
       if(i%2)flake(x,y-3,5+n()*4,2,'#fafff6',n,i*.11)
      }
      mirror(()=>{fringe(32,17,16,'#b8d4d8');fringe(21,20,10,'#d1e6e9')})
     }
     glow(-4,-11,24,13);embers(7,12,19,7,'#e2fdff')
    }else{
     mirror(()=>{
      sill(25,17,8,35);sill(25,20,11,7);sill(25,-12,10,6);
      horn(26,-19,20,-.1);
      for(let i=0;i<3;i++)line('#ac6835',1.4,22,-17-i,30,-16-i);
      oval(25,3,5.8,3.1,lo,ink,1.17);
      lance(25,3,-1.55,7+5*breath,5,'#f57234');lance(25,2,-1.36,5,3,pale);glow(25,1,14,16);
      embers(25,0,4,3)
     });
     beam(-21,-12,21,-12,6,'#836049');mirror(()=>fringe(33,19,17,'#817a67'))
    }
   }
  }

  function descent(){
   const mere=k==='mere_stair',salt=k==='cistern_stair',pit=k==='pit_entrance',scorpion=k==='scorpion_well';
   if(pit){
    for(let i=0;i<21;i++){const a=i*T/21;facet(33*cos(a),22*sin(a),6+n()*8,n,color(.07))}
    throat(27,17);
    at(5,17,-.17,()=>{
     for(const s of both)line('#c29059',1.6,s*10,11,s*6,-21);
     for(let j=0;j<6;j++)beam(-9+j*.57,6-j*5,9-j*.57,6-j*5,2-j*.1,tone('#a06e43',-.1*j))
    });
    beam(-32,21,29,28,6);for(let i=0;i<4;i++)line('#ffcd87',1.35,-5+i,22,-5+i,27);
    lamp(-22,3);embers(-8,5,8);fringe(30,23,13,'#847452');fringe(-29,21,13,'#847452')
   }else if(scorpion){
    for(let i=0;i<2;i++)oval(0,4-i*9,35,23,face,ink,1.25);
    for(let i=-6;i<=6;i++){
     const f=a=>[cos(a),sin(a)],v=i*T/14;
     if(i===3||i===4)continue;
     const p=(d,r)=>f(v+d).map((x,j)=>x*(j===1?r*.64:r)-(j===1?3:0));
     rim([p(-.22,23),p(-.22,36),p(.22,36),p(.22,23)],color(n()*.39-.18),4)
    }
    throat(21,13,-1,-6);glow(-1,0,20,10);
    for(let i=0;i<5;i++)facet(-8+n()*22,21+n()*10,5+n()*4,n,m);
    for(let i=0;i<7;i++)oval(-26-10*sin(i*.54),12-i*4,5-i*.27,4,'#66412e',ink,1.1);
    horn(-24,-12,13,.4);bubbles(0,-1,17,5)
   }else{
    const w=salt?28:mere?22:20;
    trail();shape([-w,-19,w,-19,w+4,17,-w-4,17],grad(0,-19,0,21,deep,ink,m),ink,1.2);
    stairs(-14,w,7,salt?'#827948':m,salt?6:0);
    stairs(3,w*1.21,4,color(.13));
    mirror(()=>{for(let j=0;j<5;j++)sill(w+j*1.75,-11+j*9,6.5,9,color(n()*.4-.23))});
    for(let i=-2;i<=2;i++)sill(i*w*.45,-15,w*.228,8,color(n()*.23-.09));
    if(mere||salt){
     const water=mere?'#307e78':'#828f40';
     shape([-w,-16,w,-16,w+2,-5,7,-1,-8,-4,-w-2,-3],grad(0,-16,0,-2,deep,water+'a6'));
     mirror(s=>{
      if(mere){fan(s<0?27:23,-11,16);fan(29,17,10);for(let i=0;i<3;i++)oval(18-i*3,-10+i*3,4,2,i===1?'#869934':'#b8c952',lo,.6)}
      else for(let j=0;j<26;j++)flake(w+4+n()*9,-21+n()*41,n()*6+2,n()*3+1,n()<.5?'#e1c84b':'#f4e7b28a',n);
     });
     glow(-3,-6,24,10);
     for(let j=0;j<4;j++)arc(-12+j*6,-10+4*sin(clock+j),-5+j*6,-7+4*sin(clock+j),j*6,-10+4*sin(clock+j),'#d5fff5a3',.85);
     if(salt){vapour(4,-6,'#ffffdc',.67);mirror(()=>fringe(36,23,13,'#c2b86c'))}
    }else if(fin){mirror(()=>fringe(27,24,11,'#625c5b'));chips(3,4,31,19,32);line(lo,.9,-7,14,-9,17,-6,18,-10,22)}
   }
  }
  function vapour(x,y,col,strength=1){
   if(!fin)return;
   for(let i=0;i<12;i++){
    const u=(clock*.27+i*.618)%1;
    alpha(sin(PI*u)*strength,()=>wash(x+sin(i*19+u*4)*7+u*9,y-u*34,6+u*13,7+u*9,col+'67'))
   }
  }
  function chimney(x,y,h,r,col='#453947',smoke=false){
   at(x,y,0,()=>{
    const w=r*.57;
    shape([-r,0,-w-2,-h*.62,-w,-h,w,-h,w*.9,-h*.36,r,2,0,4],grad(-r,0,r,0,tone(col,.56),col,tone(col,-.62)),ink,1.2);
    for(let j=0;j<3;j++)arc(-w-j*.41,-h*(.9-j*.22),0,-h*(.78-j*.22),w,-h*(.92-j*.21),j===0?hi:lo,1.28);
    oval(0,-h,w+1,r*.4,deep,tone(col,.48),1.53);
    if(smoke)vapour(0,-h,'#111728',1.1);
    else {oval(0,-h+1,w*.69,r*.19,l);glow(0,-h,10,9)}
   })
  }
  function fire(){
   const kiln=k==='kiln_maw',wyrm=k==='wyrm_barrow_mouth',spring=k==='geyser_maw',poly=k==='scald_polyp';
   if(wyrm){
    shoulder(29,19,15);
    for(let j=-5;j<=5;j++)shard(j*7,0,20+n()*21,j*.18,'#41334c',.28);
    tunnel(22,12,26);
    mirror(()=>{for(let j=0;j<3;j++){
     const x=17+j*8;shard(x,16-j*3,15+n()*12,.31+j*.43,'#4f3b4d',.31);
     line('#fe7f3c',1.4,x-3,16-j*3,x+2,10-j*3,x+1,6-j*3);glow(x,9,12,9)
    }});
    mirror(()=>{
     line('#ff9345',1.09,17,-9,14,2,17,6,14,11,26,16,34,14);
     for(let i=0;i<4;i++)facet(23+n()*19,12+n()*9,3+n()*5,n,color(-.23));
     fringe(33,17,18,'#633535')
    });
    embers(3,6,19,12)
   }else if(kiln){
    for(let i=0;i<3;i++){
     const y=11-10*i,w=35-i*3;
     oval(0,y,w,20,grad(-w,y,w,y,hi,m,lo),ink,1.43);
     for(let j=-4;j<=4;j++){const a=(j+i%2*.52)*.345;line(lo,1,w*sin(a),y+20*cos(a),w*sin(a),y-11+19*cos(a))}
    }
    oval(0,-12,29,17,'#67332b',hi,2);
    for(let i=0;i<12;i++){
     const p=(a,r)=>[cos(a)*r,sin(a)*r*.6-11],a=i*PI/6;
     rim([p(a,20),p(a,31),p(a+.51,31),p(a+.51,20)],color(n()*.44-.24),3)
    }
    throat(18,10,0,-13);
    for(let i=0;i<4;i++){const x=-15+10*i;oval(x,12-abs(x)*.25,2.3,4.6,lo,ink,1);glow(x,13,5,9);line(l,1.4,x,11,x,14)}
    embers(0,-11,11,7)
   }else if(spring){
    for(let j=3;j>=0;j--){
     const outer=Array.from({length:41},(_,i)=>{const a=i*T/41,f=25+7*j+4*sin(5*a+j*.21)+2*n();return [f*cos(a),j*5-10+f*.52*sin(a)]});
     path(outer,color(.58-.21*j),lo,1.2);shape(outer.map(([x,y])=>[x,y-3]).flat(),null,'#fff0be',1.42)
    }
    oval(0,-10,25,13,'#479995',pale,1.7);throat(15,8,0,-10);
    bubbles(1,-8,20,11);vapour(0,-11,'#fffdea');glow(1,-5,19,7)
   }else if(poly){
    for(let i=0;i<9;i++){
     const x=sin(i*4.6)*26,y=6+i*2,h=48-i*3;
     at(x,y,x*.014+sin(i+clock)*.054,()=>{
      chimney(0,0,h,9,m);
      for(let j=0;j<8;j++){
       const a=T*j/8;
       lance(6*cos(a),-h+3*sin(a),a-1+sin(j+clock)*.31,7,2.9,'#f2b16e',lo,.57)
      }
      dot(-1,-h,2.1,'#ffd279')
     })
    }
    if(fin){for(let i=-3;i<=3;i++)facet(i*9,19+3*n(),4+6*n(),n,'#565366');fringe(0,24,28,'#4b6e7b')}
    bubbles(2,0,31,6)
   }else{
    const smoke=k==='black_smoker';
    for(let i=0;i<10;i++)facet(cos(i*.62)*24,sin(i*.62)*11+9,10+n()*9,n,color(n()*.23-.1));
    if(smoke){
     chimney(-8,6,38,18,m,true);chimney(17,12,31,11,m,true);chimney(-27,13,18,10,m,true);
     for(let j=0;j<13;j++)flake(n()*45-24,n()*10+13,3,1.5,'#bea664',n)
    }else{
     for(const [x,y,r,h] of [[-22,-1,11,31],[2,-6,9,16],[24,1,14,33],[37,12,9,19]])chimney(x,y,h,r);
     throat(24,11,-3,9);glow(0,12,20,8);
     for(let i=0;i<9;i++)lance(-24+i*5,19+n()*3,4.9,n()*9+4,4,'#cb674c',ink,.74)
    }
    fringe(3,22,32,'#3b6678');if(!smoke)glow(-1,11,17,8,'#ff9336');bubbles(-8,-23,23,5)
   }
  }
  function wind(){
   const nest=k==='roost_hollow',drum=k==='drum_burrow',reef=k==='trench_maw';
   if(nest){
    for(let i=0;i<22;i++)wash(33*cos(i),20*sin(i),23,14,'#f4ffffab');
    oval(0,4,41,26,'#604636',ink,1.4);
    for(let j=0;j<67;j++){
     const a=n()*T,x=(30+n()*12)*cos(a),y=(17+n()*10)*sin(a),r=n()*8+12;
     for(const [s,w] of [[ink,3.5],[mix('#7b4934','#ebbb72',n()),1.87]]){
      arc(x+sin(a)*r,y-cos(a)*r*.66,x*1.14,y*1.21,x-sin(a)*r,y+cos(a)*r*.66,s,w)
     }
    }
    oval(0,0,30,17,grad(0,-18,0,18,'#343354','#599eda','#d8fbff'),ink,2.5);
    for(let j=0;j<7;j++)wash(17*sin(clock*.59+j*2.7),6*sin(j*3.6)+3,13,4,'#edfbffbd');
    for(let j=0;j<8;j++)wash(44*cos(j*.43),30*sin(j*.43),15,9,'#eef5ffaa');
    for(const [x,y,a] of [[-28,15,-2.6],[27,14,-.65],[23,-11,-1.1],[-12,-17,-2.12]])at(x,y,a+.06*sin(clock+x),()=>{
     lance(0,0,0,31,11,grad(0,0,28,0,'#8eb6c8','#f8f2e1','#6e7a9e'),ink,1);
     line('#5a5471',1.12,-6,0,25,0);if(fin)for(let i=0;i<4;i++)line('#918991',.7,8+i*4,0,13+i*4,-4)
    })
   }else if(reef){
    for(const s of both)for(let i=0;i<7;i++)facet((8+n()*18)*s+7*sin(i),i*8-26,11+n()*8,n,color(.19*n()));
    shape([-31,-24,2,-19,21,-30,9,-10,18,-9,5,7,12,19,-13,31,-9,13,-16,2,-3,-7],grad(-15,0,14,0,lo,deep,'#0b2339',m),ink,1.33);
    for(const x of [-24,24])at(x,14,.16*sin(clock),()=>{
     for(let j=-2;j<3;j++){
      const y=-26+n()*17;
      arc(0,1,j*6+6,-9,j*6,y,'#8c383e',3.7);arc(-.5,0,j*6+5,-9,j*6,y,'#ed8471',2);
      dot(j*6,y,1.3,'#ffbd85')
     }
    });
    glow(-2,13,13,24);bubbles(2,4,9,11)
   }else{
    shoulder(32,20,14);tunnel(24,12,30);
    if(drum){
     for(let j=-4;j<=4;j++){
      const a=j*.31,x=36*sin(a),y=10-27*cos(a);
      at(x,y,a,()=>{
       shape([-5,-8,-2,-13,5,-11,4,5,1,10,-5,5],grad(-5,0,5,0,'#bd8661',pale,'#b16e4b'),lo,1.2);
       line('#e6a56d',1,-3,-6,4,-7);line('#b56338',1,-3,-3,4,-4)
      })
     }
     mirror(()=>{horn(25,14,12,-.27);fringe(37,14,18,'#cc9a63')});
     if(fin)for(let j=0;j<3;j++){const u=(clock*.71+j/3)%1;alpha(1-u,()=>arc(-24,11+u*9,0,25+u*15,24,11+u*9,pale,1.2))}
    }else{
     for(const s of both){
      fan(31*s,7,14,'#6e9849');
      for(let i=0;i<8;i++)oval((25+n()*17)*s,9+8*n(),2.4,1.7,lo,'#edd4aa',.99)
     }
     shape([-19,4,21,5,30,17,20,26,14,30,-21,28,-29,21],grad(0,2,0,27,'#154153','#39999a','#79dbc5a9','#89decb00'));
     mirror(()=>{for(let i=0;i<4;i++)facet(23+7*n(),15+n()*6,3+n()*4,n,m)});

     for(let j=0;j<5;j++){
      const y=6+4*j+2*sin(2*clock+j);arc(-10-j*2+3*sin(clock+j),y+1,0,y+4,9+j*2,y,'#e3ffffc9',j===4?1.18:.86)
     }
    }
   }
  }
  function swarm(){
   const root=k==='colony_gall',bog=k==='colony_blister',sand=k==='colony_sandthroat',ash=k==='colony_ashvent',frost=k==='colony_rimecrack';
   const pulse=1+.09*breath;
   if(sand){
    for(let i=0;i<6;i++){
     const r=47-i*5;oval(-1+sin(i)*2,2,r,r*.54,color(.25-i*.13),color(.4-i*.1),1.4);
     if(fin)chips(0,3,r,r*.56,10)
    }
    if(fin)for(let i=0;i<62;i++){
     const a=i*2.4,r=41+n()*8;
     flake(cos(a)*r,sin(a)*r*.56+2,3+n()*8,n()*3+.6,color(n()*.4-.12)+'97',n,a+1.32)
    }
    throat(14,8,0,2);mirror(()=>{horn(12,7,17,-.77-breath*.14);
     for(let i=0;i<8;i++){
      const u=(i*.41+clock*.49)%1;
      dot(32-16*u,11*sin(8*i)*(1-u),.53,hi)
     }
    })
   }else if(frost||ash){
    for(let j=-4;j<=4;j++)for(const s of both){
     const y=12*s-3*cos(j*9);facet(j*9,y,8+n()*7,n,color(n()*.43-.28));
     if(frost)shard(j*9,y,8+n()*6,s<0?PI-.32:.2,'#ceeef5',.28)
    }
    const cut=[-46,3,-27,-6,-18,-2,-5,-9,6,-3,28,-9,18,0,39,5,14,6,1,10,-13,4,-25,9,-21,2];
    shape(cut,grad(0,-9,0,9,lo,deep,ink),ink,1.2);line(l,1.3,-30,1,-20,-2,-9,3,6,1,20,3);
    glow(0,2,37,13);embers(1,3,24,ash?11:5)
   }else if(root||bog){
    for(let i=0;i<16;i++){
     const a=T*i/16,x=cos(a)*32,y=sin(a)*16;
     if(root){
      const b=a+n()*.88-.44,u=(41+n()*21)*cos(b),v=(21+n()*13)*sin(b);
      const p=[x*.82,y*.78,x*1.14+n()*6,y+n()*7,(x+u)/2,(y+v)*.58,u,v];
      shape([p[0]-4,p[1]-1,p[2]-3,p[3],p[4]-1,p[5],u,v,p[4]+2,p[5]+1,p[2]+4,p[3],p[0]+4,p[1]+5],face,lo,1.27);
      line(color(.4),1.1,p[0],p[1],p[2],p[3],p[4],p[5]);
      if(i%3===0)fan(u,v,8,'#769341')
     }else oval(x,y,6+n()*5,4+3*n(),face,lo,.89)
    }
    throat(24,12);
    mirror(()=>{for(let j=0;j<5;j++)shard(17+j*5,-8+n()*11,7+n()*14,n()*.75,hi,.16);fan(30,11,14);fan(38,-3,14)});
    if(root){
     for(let i=0;i<4;i++){
      const y=5+i*2;
      arc(-31,y,0,y+20+i,31,y-3,lo,4);arc(-31,y,0,y+20+i,31,y-3,color(i*.09),2.1)
     }
     fringe(-23,19,18,'#758e39');fringe(25,20,19,'#678936');embers(1,4,24,11)
    }else{
     if(fin)for(let j=0;j<14;j++){
      const a=j*.47;
      oval(32*cos(a),17*sin(a),3*n()+1,1.65,'#adc351',lo,.68,a)
     }
     bubbles(3,7,21,10)
    }
   }else{
    for(let j=0;j<13;j++){
     const a=j*T/13+n()*.24;
     oval(29*cos(a),18*sin(a),10+n()*6,(6+5*n())*pulse,grad(0,-22,0,28,'#ee9a82',m,lo),ink,1,a)
    }
    oval(0,0,34,19,lo,'#eb7970',2);throat(23*pulse,13*pulse);
    for(let j=0;j<12;j++){
     const a=j*T/12;
     shard(24*cos(a)*pulse,14*sin(a)*pulse,4+n()*6,a-PI*.5,'#ffcd9b',.36)
    }
    if(fin){
     for(let j=0;j<13;j++){
      const a=T*j/13,x=32*cos(a),y=17*sin(a);
      arc(x,y,x*1.5+4,y*1.34-2,x*1.6,y*1.55,'#7b253a9b',.83);
      arc(x,y,x*.94,y*.95,x*.72,y*.78,'#f6b39976',1.2);
      dot(x,y,1.2*n()+.35,pale+'b3')
     }
    }
   }
  }
  bed(colony?36:39,colony?19:26);
  if(colony)swarm();
  else if(/^(crypt_gate|lychway_gate|barrow_door)$/.test(k))archStones();
  else if(k==='sphinx_gate'||k==='maze_gate')temple();
  else if(k==='spinney_bole'||k==='bower_gate')tree();
  else if(k==='wax_gate'||k==='mound_gate')hive();
  else if(/^(hovel_door|hunt_gate|stamping_gap)$/.test(k))woodgate();
  else if(k.endsWith('_stair')||k==='pit_entrance'||k==='scorpion_well')descent();
  else if(t.group==='Cold stone')alpine();
  else if(/^(roost_hollow|drum_burrow|tide_hollow|trench_maw)$/.test(k))wind();
  else if(t.group==='Fire and brine')fire();
  else throw Error('No painter '+k);
  if(fin)chips(0,1,colony?36:42,colony?20:26,15);
  if(fin&&(t.region==='deepsea'||t.region==='marine_trench')){
   // Let the surface light cross both the reef and its rock footing.
   wash(1,14,58,29,'#167f994d');
   for(let j=0;j<11;j++){
    const x=sin(j*31)*24+sin(clock*.47+j)*9,y=cos(j*47)*22+sin(clock+j*1.7)*2;
    alpha(.13+.11*cos(clock*1.6+j*1.2),()=>{
     arc(x-14,y,x+5,y+4*cos(clock*.61+j),x+14,y-3,'#aaf7ff',.82);
     arc(x+14,y-3,x+19,y-5,x+20,y-9,'#aaf7ff',.56)
    })
   }
  }
  c.restore()
 }
 return {draw}
})();
