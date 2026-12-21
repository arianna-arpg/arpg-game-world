// Jambs live on the wall cells. Only the leaves span the clear opening.
import { Edges } from "./edges.js";
import { Wild } from "./wild.js";
export const Portals=(()=>{
 const {PI,cos,sin,min,max,hypot,abs,floor}=Math;
 const colors={
  formicary:['361d25','833822','ed8b27','ffe695','ffb435'],
  durance:['180f20','382839','735061','da9279','ff5038'],
  buried_vault:['281d27','754333','d59649','ffe697','24b4ad'],
  aether_cathedral:['282241','73668c','e3a964','fff3d6','8ef4ff']
 };
 // The maze is not a biome. Both ends draw the same graft wherever it grows.
 const sanctuaries=new Set(['grand_cathedral','great_basilica','marble_monastery','choir_hall']);
 function theme(doorId,region){
  const structure=doorId.split('#',1)[0];
  if(structure==='hedge_labyrinth')return 'hedge';
  if(sanctuaries.has(structure))return 'aether_cathedral';
  return Object.hasOwn(colors,region)?region:undefined;
 }
 function hedge(c,d,progress){
  const {at,oval,arc,dot,line,lance,wash}=Edges.tools(c);
  const r=d.radius,ink='#192d20',t=progress*progress*(3-2*progress);
  const n=Wild.rand(Wild.seed(d.pos.x,d.pos.y));
  at(d.pos.x,d.pos.y,(d.dir??0)+PI/2,()=>{
   c.scale(r/30,r/30);
   wash(0,3,44,14,'#13271875');
   function spray(x,y,a,len,tone){
    lance(x,y,a,len,5.5,tone,ink,.72);
    line('#d0dd826b',.73,x,y,x+cos(a)*len*.73,y+sin(a)*len*.73);
   }
   for(const side of [-1,1]){
    c.save();c.scale(side,1);
    // Short root fans bridge into the surrounding hedge, even when fully open.
    for(let i=0;i<7;i++){
     const a=(i-3)*.58;
     arc(35,0,35+cos(a)*10,sin(a)*5,34+cos(a)*16,sin(a)*17,ink,3.7);
     arc(35,-1,35+cos(a)*10,sin(a)*5-1,34+cos(a)*16,sin(a)*17-1,'#846240',1.8);
    }
    // Each half coils back towards its own rooted hinge. Preserve a clear path.
    at(31,0,-t*1.47,()=>{
     const end=-31+t*13;
     c.scale(-end/31,1-t*.38);
     oval(-15,3,18,9,'#14241696');
     for(const s of [-1,1]){
      for(const [f,w,dy] of [[ink,6,0],['#805334',4.4,0],['#e2ad64',1.2,-1.45]]){
       arc(2,dy,-7,s*14+dy,-16,dy,f,w);
       arc(-16,dy,-24,-s*12+dy,-31,s*3+dy,f,w);
      }
      for(let i=0;i<5;i++){
       const x=-3-i*5.7;
       spray(x,s*4,s*(1.88+n()*.9),7+5*n(),i%2?'#4f883d':'#93ad49');
      }
     }
     arc(-30,0,-12,-4,1,1,'#b79a52',1.5);
     for(let i=0;i<3;i++)dot(-23+i*2,-4+i%2*2,1.6,'#db693e',ink,.6);
     // Bronze ties on the two mating ends make the seam legible at play scale.
     line(ink,4,-28,-6,-28,6);
     line('#d6a957',2.4,-28,-6,-28,6);
     dot(-28,0,1.65,'#ffdf86','#734028',.75);
    });
    oval(35,2,9,12,'#1f432c',ink,1);
    for(let i=0;i<13;i++){
     const a=i*2.4;
     spray(35+cos(a)*4,sin(a)*6,a,7+n()*7,['#63973f','#347447','#a4bf55'][i%3]);
    }
    for(const dy of [-3,1,5])dot(34+n()*4,dy,1.85,'#df8457',ink,.68);
    c.restore();
   }
  })
 }
 function gate(c,id,d,progress=0,fin=true){
  if(id==='hedge')return hedge(c,d,progress);
  const {dot,oval,shape,line,arc,at,box,grad,wash,lance}=Edges.tools(c);
  const [ink,dark,mid,lit,fire]=colors[id].map(x=>'#'+x);
  const wax=id==='formicary',hell=id==='durance',tomb=id==='buried_vault';
  const r=d.radius,z=min(1.12,(r+10)/43),L=r/z;
  const t=progress*progress*(3-2*progress);
  at(d.pos.x,d.pos.y,(d.dir??0)+PI/2,()=>{
   c.scale(z,z);
   const metal=grad(0,-11,0,11,lit,mid,dark),hex=(x,y,h,f)=>shape(Array.from({length:6},(_,i)=>[x+cos(i*PI/3)*h,y+sin(i*PI/3)*h]).flat(),f,ink,1.35);
   wash(1,4,L+39,25,'#150e1fbd');
   box(-L,-9,2*L,19,ink+'91');
   if(wax){
    const n=Wild.rand(815);
    for(let i=-Math.floor(L/10);i<=Math.floor(L/10);i++)for(let j=-1;j<=1;j++){
     const x=i*10,y=j*11.5+(abs(i)%2)*5-2;
     const f=min(1,max(0,t*2.6-n()*.5-abs(x/L)*.7-(1-j)*.16)),cavity=n()>.33?dark:fire;
     if(f>=1)continue;
     at(x,y+f*14,f*1.9,()=>{
      c.scale(1-f,1-f);hex(0,0,7,metal);hex(0,0,5,cavity);
      if(fin)arc(-3,0,-1,6,4,1,lit,1)
     })
    }
    for(let k=0;k<24*t;k++)dot((n()-.5)*L*1.86,(k%2?-1:1)*(8+n()*9),n()*2.2+.6,mid,ink,.7)
   }
   for(const s of [-1,1]){
    c.save();c.scale(s,1);
    if(!wax&&t<1){
     c.save();c.beginPath();c.rect(-2,-25,L+2,51);c.clip();c.translate(t*(L+6),0);
     box(0,-11,L,22,dark,ink,2);
     if(hell){
      for(let x=3;x<L;x+=8){
       shape([x-3,-9,x,-16,x+3,-9,x+3,8,x,14,x-3,8],metal,ink,1.5);
       if(fin)line(fire,1.6,x,-6,x,5)
      }
      line(ink,5,0,5,L,5);line(mid,1.5,1,4,L,4);
      shape([0,-14,12,-6,8,11,0,16],ink,mid,1.5);
      line(fire,2,0,-4,6,-8,3,1,0,7)
     }else if(tomb){
      for(let j=-1;j<=1;j++)box(1,j*6-2.4,L-1,4.8,j===0?fire:mid,ink,1);
      for(let x=5;x<L;x+=6)line(lit,1,x,-8,x+3,-4,x-1,7);
      shape([0,-14,9,-13,13,-4,9,12,0,15],metal,ink,1.7);
      line(ink,2,1,-3,6,-4,8,-6);line(dark,1.8,3,5,8,3)
     }else{
      box(0,-10,L,20,lit,mid,2);
      for(let x=5;x<L;x+=9)shape([x,-8,x+4,0,x,8,x-4,0],fire,dark,1.1);
      line(mid,2,0,-6,L,-6);line(mid,2,0,6,L,6);
      shape([0,-18,11,0,0,18],lit,dark,1.6);shape([0,-11,5,0,0,11],fire,mid,1.5)
     }
     c.restore()
    }
    c.translate(L+8,0);
    oval(2,4,16,21,'#19121c92');
    if(wax){
     for(const [x,y,h] of [[6,14,8],[9,-14,9],[0,-6,11],[1,7,10]]){
      hex(x,y,h,metal);hex(x,y,h*.66,dark);
      if(fin){oval(x,y+1,h*.44,h*.37,fire);dot(x-1,y,1.5,lit)}
     }
    }else if(hell){
     shape([-10,12,-13,-9,-7,-20,4,-13,15,-19,10,10,0,21],metal,ink,2);
     shape([-8,-11,-1,-33,3,-15,17,-24,8,0,1,14,-7,4],dark,ink,1.7);
     shape([-6,-5,1,-13,8,-4,1,11],ink,mid,1.5);
     wash(0,-1,17,21,'#fe2d295e');
     line(fire,2.3,-4,-5,1,-1,5,-6,0,5,0,-9);
     if(fin)line(lit,1,-6,-14,-2,-25)
    }else if(tomb){
     box(-9,-19,20,39,metal,ink,2);
     for(const y of [-17,9])box(-12,y,26,7,lit,ink,1.6);
     shape([-8,-10,4,-15,13,-8,9,5,3,11,-6,7],dark,ink,1);
     for(let i=0;i<5;i++)line(i%2?fire:mid,2,-6+i*4,-7,-4+i*3,5);
     oval(2,-3,5.6,8,metal,ink,1.35);line(ink,1.6,-2,-5,4,-4,6,-6);
     dot(2,-17,3,fire,ink,1)
    }else{
     for(let k=0;k<5;k++){
      const y=4-k*4;
      shape([-6,7,6,y-4,11+k*3,y-18,13+k*3,y-8,5,y+5],lit,dark,1.25);
      if(fin)line(mid,1.2,1,3,12+k*3,y-12)
     }
     dot(0,1,12,metal,ink,1.7);dot(0,1,8,dark,lit,1.6);
     shape([0,-13,5,0,0,20,-5,0],fire,lit,1.55);
     oval(1,-14,11,4,null,ink,3.2);oval(1,-15,11,4,null,'#ffdf76',2)
    }
    c.restore()
   }
  })
 }
 return {gate,colors,theme}
})();
