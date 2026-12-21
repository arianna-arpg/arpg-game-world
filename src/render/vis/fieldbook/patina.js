import { Wild } from './wild.js';
// Edition 27. The same material vocabulary at world scale and in close-up.
// All textures are local to the object. Never advance the layout or animation RNG.
export const Patina=(()=>{
 const tags=new Set();
 function mark(){}
 function take(){const result=[...tags];tags.clear();return result}
 const {cos,sin,PI}=Math;
 function plate(c,x,y,r,seed,draw){
  const n=Wild.rand(seed),tone=Wild.tone;
  const poly=(xy,col,ink,w=1)=>{
   c.beginPath();c.moveTo(xy[0],xy[1]);
   for(let j=2;j<xy.length;j+=2)c.lineTo(xy[j],xy[j+1]);
   c.closePath();c.fillStyle=col;c.fill();
   if(ink){c.strokeStyle=ink;c.lineWidth=w;c.stroke()}
  };
  function stroke(col,w,...p){c.beginPath();c.moveTo(p[0],p[1]);for(let j=2;j<p.length;j+=2)c.lineTo(p[j],p[j+1]);c.lineWidth=w;c.strokeStyle=col;c.stroke()}
  function mist(x,y,a,b,col){
   c.save();c.translate(x,y);c.scale(a,b);const g=c.createRadialGradient(0,0,0,0,0,1);
   g.addColorStop(0,col);g.addColorStop(.53,col.slice(0,7)+'32');g.addColorStop(1,col.slice(0,7)+'00');
   c.fillStyle=g;c.fillRect(-1,-1,2,2);c.restore()
  }
  function chip(X,Y,R,f){
   const h=R*(.48+n()*.42),a=n()*.66;
   poly([X-R,Y,X-R*.53,Y-h,X+R*a,Y-h*.87,X+R,Y-h*.24,X+R*.58,Y+h*.76,X-R*.46,Y+h],tone(f,-.29),'#1f1b2599',Math.min(.92,R*.3));
   poly([X-R,Y,X-R*.53,Y-h,X+R*a,Y-h*.87,X+R*.75,Y-h*.39,X,Y+h*.27],f);
   stroke(tone(f,.45),Math.min(.84,R*.33),X-R*.84,Y-.22*h,X-R*.51,Y-h,X+R*a,Y-h*.87)
  }
  function leaf(X,Y,a,l,col){
   const u=cos(a)*l,v=sin(a)*l;
   poly([X,Y,X+u*.34+v*.21,Y+v*.34-u*.21,X+u,Y+v,X+u*.45-v*.17,Y+v*.45+u*.17],col,'#24342199',.62);
   stroke(tone(col,.39),.61,X,Y,X+u*.77,Y+v*.77)
  }
  c.save();c.translate(x,y);c.scale(r/32,r/32);c.lineJoin=c.lineCap='round';
  try{draw({n,poly,stroke,mist,chip,leaf,tone})}finally{c.restore()}
 }
 // Scatter in interrupted seams under and just beyond the load-bearing edges.
 // A broad empty front edge preserves the interaction point and cast shadow.
 function foot(c,k,kind,x=0,y=0,r=32){
  if(Patina.archived)return;
  mark(kind);
  const seed=Array.from(k).reduce((s,a)=>s*31+a.charCodeAt(0)|0,3641);
  plate(c,x,y,r,seed,({n,poly,stroke,mist,chip,leaf,tone})=>{
   const [bed,rock,tip]=({
    quarry:['#513d32','#908574','#c8bd93'],frost:['#39475b','#7095ab','#d5f7ff'],shell:['#71422b','#b9804b','#fadd8b'],
    earth:['#4e3621','#817354','#abbd57'],heath:['#303223','#657147','#95b85a'],forge:['#281b25','#58444a','#ea8738'],
    yard:['#523320','#95714e','#e4b569'],crypt:['#282234','#77727a','#d5cab0'],dawn:['#585178','#b3987c','#ffdf87'],
    brine:['#193348','#628899','#bce2cd'],clot:['#3d132b','#853150','#ff7a70'],ash:['#251e29','#63505b','#c98f62']
   })[kind];
   const land=['heath','earth','yard','shell'].includes(kind);
   mist(4,6,51,25,bed+'9c');
   for(const side of [-1,1]){
    const u=side*(20+n()*7),v=6+n()*8;
    for(let j=0;j<23;j++){
     const px=u+(n()-.5)*31,py=v+(n()-.5)*21,dx=1+n()*5;
     poly([px-dx,py,px-1,py-n()*2.7,px+dx*.72,py-.7,px+dx,py+.4,px,py+n()*1.6],j%6?bed+'48':tip+'86')
    }
    if(!land){
     const X=u+side*10,Y=v+4;
     stroke(bed+'99',1.1,u*.69,v-6,X-3*side,Y-4,X,Y,X+side*8,Y+n()*6);
     stroke(tip+'66',.8,X,Y+1,X+side*7,Y+3)
    }
    if(kind==='clot'){
     for(let i=0;i<3;i++){
      const a=n()*3.8-1.4;
      const p=[u*.6,v-9,u+3*side,v,u+14*side,v+sin(a)*8,u+24*side,v+sin(a)*16];
      stroke('#4a132e99',2.8,...p);stroke('#dc6f7666',1,...p)
     }
     continue
    }
    for(let j=0;j<(land?4:6);j++){
     const X=u+side*n()*12,Y=v+(n()-.5)*11,L=n()*3.3+.9;
     if(kind==='yard'||kind==='shell'){
      stroke(bed+'b8',1.9,X-L,Y,X+L*.9,Y-L*.6);
      stroke(tip+'d4',.86,X-L,Y-.5,X+L*.9,Y-L*.6-.5)
     }else chip(X,Y,L,tone(rock,n()*.26-.12))
    }
    if(kind==='earth'||kind==='heath')for(let j=0;j<6;j++)leaf(u+side*7,v,side*(.4+n()*1.17)-1.47,4+n()*11,j%3?rock:tip);
    if(kind==='forge')for(let i=0;i<3;i++){
     const X=u+side*9*n(),Y=v+n()*4;
     mist(X,Y,5,3,'#ea512977');stroke(tip,1.2,X,Y,X+1,Y-.6)
    }
   }
  })
 }
 function vapor(c,seed){
  mark('vapor');
  plate(c,0,0,32,seed,({n,mist,stroke})=>{
   // A ragged blue underside provides contrast on the high white terraces.
   mist(5,9,60,34,'#617ead99');
   const rim=new Path2D('M-38 0Q-37 -13 -26 -14Q-25 -32 -9 -31Q4 -31 7 -22Q23 -27 28 -15Q46 -11 36 4Q31 10 22 10Q8 22 -6 14Q-17 19 -22 11Q-35 10 -38 0Z');
   const rimLight=c.createLinearGradient(-9,-28,2,17);
   rimLight.addColorStop(0,'#fffdf6ae');rimLight.addColorStop(.62,'#d6e3f9c0');rimLight.addColorStop(1,'#809bcbba');
   c.fillStyle=rimLight;c.fill(rim);c.strokeStyle='#879ac55e';c.lineWidth=1.15;c.stroke(rim);
   for(const [x,y,r] of [[-19,4,20],[16,-9,26],[-7,-14,27],[-21,-7,17],[5,4,21],[26,-1,12]]){
    const R=r*(.9+n()*.21);
    for(let i=0;i<8;i++){
     const a=i*2.4,u=x+cos(a)*R*.5,v=y+sin(a)*R*.32;
     mist(u,v+5,R*.76,R*.53,'#839fce90');
     mist(u-3,v-1,R*.8,R*.54,'#ebf5ffd4')
    }
    mist(x-4,y-6,R,R*.72,'#fffcf4fa');
    for(let j=0;j<2;j++){
     c.beginPath();c.ellipse(x+j,y,R*.73,R*.51,-.23,3.32+j*.55,4.97+j*.39);
     c.lineWidth=1.28-j*.8;c.strokeStyle='#fffff69c';c.stroke()
    }
   }
   for(const [x,y,s] of [[-23,-2,10],[10,0,17],[-4,3,8],[25,-4,13]]){
    c.beginPath();c.ellipse(x,y,s,s*.59,-.16,.6,2.44);
    c.strokeStyle='#819bc96e';c.lineWidth=1.27;c.stroke()
   }
   for(let i=0;i<10;i++){let x=n()*65-38,y=n()*12+9;stroke('#fffefc89',n()*.71+.39,x,y,x+2+n()*13,y-1)}
  })
 }
 function calcite(c,x,y,r,stone,basin=false){
  mark('calcite');
  plate(c,x,y,r,Wild.seed(x,y),({n,mist,chip,poly,stroke,tone})=>{
   mist(4,9,50,34,'#372b25ae');
   for(let i=0;i<24;i++){let a=n()*6.28;chip(cos(a)*(26+n()*10),sin(a)*(22+n()*9)+6,1+n()*4,stone)}
   const levels=basin?3:6;
   for(let j=0;j<levels;j++){
    const R=basin?41-j*3:32-j*4.1,dx=basin?0:-j*1.14+n()*3,dy=basin?5-j*2.6:14-j*7.1;
    const ridge=[],lip=[];
    for(let i=0;i<29;i++){
     const a=i*PI*2/29,w=R*(.93+.067*cos(a*5+j*.29)+n()*.091),u=dx+cos(a)*w,v=dy+sin(a)*w*(basin?.96:.53);
     ridge.push(u,v);
     if(i<=14)lip.push(u,v)
    }
    const f=Wild.mix(stone,basin?'#c9e2d1':'#e0c9a4',.19+j*.084);
    poly(ridge.map((v,i)=>i%2?v+4:v),tone(f,-.29),'#342c2e',1);
    poly(ridge,f,'#443932cf',1);
    stroke(tone(f,.5),1.49,...lip);
    for(let i=2;i<lip.length-2;i+=2){
     const u=lip[i],v=lip[i+1];
     stroke('#51464172',n()+.5,u,v+.8,u+n(),v+2+n()*2.3);
     if(i%6)stroke('#fff4ceaa',.86,u-2,v-1,u-3,v-3)
    }
   }
  })
 }
 function pack(c,x,y,r,a){
  mark('leather');
  c.save();c.translate(x,y);c.rotate(a*.3-.16);
  plate(c,0,0,r,178,({poly,stroke,chip,mist})=>{
   mist(5,9,43,33,'#31222aae');
   poly([-22,-15,-12,-21,16,-19,23,-12,21,15,14,22,-16,21,-23,13],'#77402b','#2f2128',2);
   poly([-18,-11,-1,-16,18,-8,17,13,11,18,-15,16],'#a36039','#512d25');
   poly([-20,-13,20,-13,14,1,-3,5,-18,0],'#c88c51','#472626',1.55);
   stroke('#f1be7d',1,-16,-3,-4,1,12,-2);
   stroke('#2d2125',17,-21,-20,22,-20);stroke('#b88b55',14,-21,-20,22,-20);
   stroke('#ead49b',3,-22,-24,19,-24);
   for(const x of [-13,12]){
    stroke('#38242a',6,x,-28,x+1,12);stroke('#71442c',3.5,x,-27,x+1,12);
    stroke('#f9cb73',2,x-2,-4,x+4,-4,x+4,1,x-2,1,x-2,-4);
    stroke('#de9850',1,x,7,x,10)
   }
   for(let i=0;i<3;i++){
    c.beginPath();c.arc(22,-20,7-i*2,0,2*PI);c.lineWidth=1.26;c.strokeStyle='#653f2e';c.stroke()
   }
   stroke('#342431',3,-19,-7,-27,6,-21,11);
   chip(-23,9,8,'#bd7729');chip(-23,8,5,'#ffe7a5');mist(-23,8,15,15,'#ffd460c4');
  });c.restore()
 }
 return {mark,take,plate,foot,vapor,calcite,pack}
})();
