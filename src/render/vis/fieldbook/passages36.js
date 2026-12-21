import { Wild } from './wild.js';
import { Edges } from './edges.js';
import { Realms35 } from './realms.js';
import * as Native36 from '../liminal';
// Opening studies. Coordinates are in world units with a fixed lens.
// The two side views call the archived artists directly, at the same time.
export const Passages36=(()=>{
 const {sin,cos,PI,min,max,abs}=Math;
 const ease=x=>(x=Math.min(1,Math.max(0,x)),x*x*(3-2*x)),rise=(t,a,b)=>ease((t-a)/(b-a));
 function paint(g,props,t,drawBase){
  for(const d of props){
   g.save();g.translate(d.pos.x,d.pos.y);g.lineCap='round';g.lineJoin='round';
   scene(g,d,t,drawBase);g.restore()
  }
 }
 function scene(g,d,t,drawBase){
  const k=d.id,C=d.color,view={...d,pos:{x:0,y:0},openedAt:0};
  const {shape:P,oval:O,line:L,grad:G,arc:A,alpha:F,at,wash:W}=Edges.tools(g);
  const r=(a,b)=>rise(t,a,b),sides=fn=>{for(const s of [-1,1]){g.save();g.scale(s,1);fn(s);g.restore()}};
  const base=()=>drawBase(g,view,t);
  const glow=(w,h,c,sky,y,fade)=>F(fade,()=>{
   Realms35.detail(g,d,t,true,{sky:[w,h,c,sky,y]});
   W(0,y,w*1.22,5,c+'90')
  });
  if(k==='steppe'||k==='sanctum'||k==='rose')return base();
  if(k==='foundry'||k==='pike'||k==='ossuary'||k==='scar'||k==='river'){
   base();
   if(k==='foundry'){
    // Between the murder holes and the furnace bars.
    F(r(.66,1.57),()=>{
     g.beginPath();g.moveTo(-14,4);g.lineTo(-14,-16);g.lineTo(14,-16);g.lineTo(14,4);g.closePath();g.clip();
     glow(15,23,'#ff8429','tower',3,1);
     W(-3,-9,12,8,'#ff9621bf');O(-3,-9,3.5,3.5,'#ffcf6f');
     for(const [x,z] of [[-11,-9],[-6,-6],[3,-11],[8,-8],[11,-14]]){
      P([x-2,1,x-1,z,x+1,z,x+2,1],'#492734');
      L('#ffd586',.77,x-1,z,x+1,z);
      const f=(t*.51+(x+11)*.13)%1;
      F(sin(f*PI),()=>W(x+f*2,z-6*f,2,4,'#ff8925'))
     }
    });
    F(r(.7,1.58),()=>Native36.drawLiminalInterior(g,view,34,C,t,false));
   }else if(k==='pike'){
    F(r(1.1,2.22),()=>{
     const w=14.8*r(.77,1.78);
     g.beginPath();g.rect(-w,-23,2*w,39);g.clip();
     glow(15,36,'#edbf62','tower',14,1);
     // Cross-light over the steps, then motes rising against the city.
     W(-3,-5,10+sin(t*2)*2,9,'#fff0a656');
     for(let j=0;j<9;j++){
      const f=(t*.25+j*.618)%1,x=11*sin(j*17)+sin(t+j),y=13-f*28;
      F(.92*sin(PI*f),()=>{W(x,y,2.6,3.4,'#ffdb71b5');O(x,y,.4,.74,'#fff5c1')})
     }
    })
   }else if(k==='ossuary'){
    F(r(1.07,2.08),()=>{
     g.beginPath();g.moveTo(-14,10);g.lineTo(-6,-16);g.lineTo(6,-16);g.lineTo(14,10);g.closePath();g.clip();
     glow(14,30,'#62b69d','tower',11,.93)
    });
    for(let i=0;i<4;i++){
     const v=(t*.28+i*.25)%1;
     F(r(1.1,2)*.73*sin(PI*v),()=>{const x=10*sin(i*8+t);W(x,9-26*v,7,12,'#8af5cf');A(x,15-26*v,x+sin(i+t)*4,9-26*v,x,3-26*v,'#aaffdd',.9)})
    }
   }else if(k==='scar'){
    const u=r(.65,1.39);
    glow(18,22,'#ed5941','peak',7,u);
    F(u,()=>{
     for(let j=-2;j<=2;j++){
      const x=j*6+sin(t+j),v=(.29*t+(j+2)*.37)%1;
      F(sin(PI*v),()=>{W(x,6-19*v,4,5,'#ff5218bb');O(x,6-19*v,.55,1.2,'#ffdf83')})
     }
     O(0,7,15,1.7,G(-15,7,15,7,'#88382a','#ffcf70','#95342a'));W(0,10,19,6,'#ff621d85')
    })
   }else{
    // Leave the original river functions running. Track the same sinusoidal currents.
    const open=1-ease(((1-t/.9)-.02)/.79);
    F(open,()=>{
     W(0,9,35,8,'#ff632fc4');
     for(let i=-1;i<=1;i++){
      const x=i*12.76*open,b=1.1*sin(3*t+i+1)*open;
      for(let j=0;j<4;j++){
       const f=(t*.78+j*.25+(i+1)*.13)%1,px=x+b*(1.5*sin(PI*f)-.85);
       F(sin(PI*f),()=>{W(px,6-(1-f)*13*open,5,7,'#ff8429a3');L('#fff3b8',.69,px,5-(1-f)*12*open,px+.47*b,7-(1-f)*12*open)})
      }
      for(let j=0;j<3;j++){
       const f=(t*.42+j*.33+(i+1)*.17)%1;
       F(sin(f*PI),()=>O(x+sin(f*7+4*j)*3,8-f*18,.52,1,'#ffcd68'))
      }
     }
     for(const s of [-1,1])for(let j=0;j<3;j++){
      const x=s*(29*open+2+(j-1)*4);
      P([x-3,7,x-3,-1-j*3*open,x+1,-3-j*3*open,x+3,7],G(x-4,2,x+3,2,'#874c38','#473036','#281f2d'));
      L('#d58050',.62,x-3,-1-j*3*open,x+1,-3-j*3*open)
     }
    })
   }
   return
  }
  if(d.crest)return Realms35.detail(g,d,t,true,{enter:true});
  if(d.variant){
   const c={abyssal:'#c68afa',leyline:'#77f6ef',hellion:'#ff8133'}[k],flake=Wild.rand(3124);
   const event=r(.03,.53);
   // Crack propagates from a point under the contact patch and branches.
   F(event*(1-.68*r(1.32,2.8)),()=>{
    for(let i=0;i<8;i++){
     let x=0,y=10;
     const angle=i*.785+.15*sin(i*28),vx=cos(angle),vy=.53*sin(angle);
     for(let j=0;j<7;j++){
      const length=5+flake()*4,offset=(flake()-.5)*10;
      const a=x+length*vx-offset*vy,b=y+length*vy+offset*vx*.63;
      const f=r(.04+j*.057,.15+j*.057);
      if(f){
       L('#221922',3.1-.34*j,x,y,x+(a-x)*f,y+(b-y)*f);
       L(c,1.3-.14*j,x,y,x+(a-x)*f,y+(b-y)*f);
       if(j===4)L(c,.63,x,y,x+8*(vx+vy)*f,y+8*(vy-.34*vx)*f)
      }
      x=a;y=b
     }
    }
   });
   F(r(.12,.6),()=>{O(0,10,22*event,5*event,'#1d1425');W(0,9,32,10,c+'85')});
   const flash=r(.27,.42)*(1-r(.45,1.19));
   F(flash,()=>{
    W(0,4,51,29,c+'cf');W(0,-10,8,53,'#fff7dd');
    for(const s of [-1,1])A(0,11,31*s,5,47*s,13,c,1.41)
   });
   g.save();Realms35.detail(g,d,t,true,{rupture:true});g.restore();
   // Ballistic debris and a low dust ring. None of the finished arch scales up.
   for(let i=0;i<32;i++){
    const v=(t-.31-(i%6)*.076)/(.72+(i%7)*.099);
    if(v<=0||v>=1)continue;
    const s=i%2?1:-1,x=s*(5+(17+abs(sin(i*4))*33)*v),y=10-4*(12+33*abs(cos(i*2.2)))*v*(1-v)+10*sin(i)*v;
    F(sin(PI*v)**.55,()=>{
     O(x,12+v*9*sin(i),3,1,'#17132167');
     if(i%4===0){W(x,9+sin(i)*6,6+v*10,5+v*7,'#ccae9670');return}
     at(x,y,s*6*v,()=>{
      const z=.64+i%5*.52;
      if(k==='abyssal'){L(c,.71,0,0,-2,5);W(0,0,5,5,c+'88')}
      P([-z,0,-z*.53,-z,z*.76,-z,z,z,.15,z*1.32],k==='leyline'?'#48849e':'#463849');
      P([-z,0,-z*.53,-z,z*.76,-z,.36,z*.14],i%3?c:'#d3cab0')
     })
    })
   }
   return
  }
  const ice='#a4eaff',gold='#efb759',white='#fff4cc';
  F(r(.02,.34),()=>{O(0,14,39,9,'#0c080ea6');W(0,12,44,12,C+'73')});
  if(k==='hunger'){
   const yawn=r(.24,2.23),breath=sin(2.36*t)*1.14*yawn,upper=-10-22*yawn-breath,lower=-5+17*yawn+breath;
   F(r(.01,.36),()=>{
    // Keep the lip thickness and tooth lengths. Pivot the canines and
    // lower jaw in opposite directions as the corners draw back.
    const cavity=()=>{
     g.beginPath();g.moveTo(-24,-6);g.bezierCurveTo(-25,upper-6,25,upper-6,24,-6);
     g.bezierCurveTo(26,lower+5,-26,lower+5,-24,-6);g.closePath()
    };
    cavity();g.fillStyle='#100719';g.fill();
    g.save();cavity();g.clip();
    for(let j=0;j<3;j++){
     const f=(.41*t+j/3)%1;
     F(.53*sin(PI*f),()=>at(0,-5,f*2,()=>{const a=1-f;for(const s of [-1,1])A(s*23*a,0,0,s*30*a,-s*14*a,0,'#d278ff',2.3*a+.36)}))
    }
    g.restore();
    sides(s=>{
     const sway=sin(2.6*t+s*.54);
     for(let j=0;j<2;j++){
      at(22,lower-j*17,-.67*j+.12*sway,()=>{
       const x=10+4*yawn+2*sway;
       g.beginPath();g.moveTo(-5,3);g.bezierCurveTo(x,7,x+13,-13,x,-19-3*sway);g.bezierCurveTo(x+6,-9,x-5,-3,-2,-8);g.closePath();
       g.fillStyle='#532457';g.fill();g.strokeStyle='#301c37';g.lineWidth=.94;g.stroke();A(0,0,x+4,3,x+2,-12,'#cf82dc',1.2)
      })
     }
     for(const [w,col] of [[11,'#371735'],[7.4,'#87447f'],[2.2,'#ad639d']])A(0,upper,34,upper-6,23,lower,w===2.2?'#a35e98':col,w);
     A(1,lower+1,24,lower+5,25,-4,'#713867',5);
     for(let j=0;j<6;j++){
      const a=(j+.5)*.268,h=j%3===0?11:7;
      at(26*sin(a),upper+(1-cos(a))*(-8-upper),-a-.6*(1-yawn)+.025*sin(t*3+j),()=>{
       P([-3.9,0,0,h,3.3,0,0,-2.9],G(0,-1,0,h,'#c3959e','#ffe8c9'),'#542b46',.88);L('#c590aa',.82,0,h-2,1,0)
      })
     }
     A(9,lower,21,lower+5,32,lower-6,'#ac63b1',1.75);
     at(15,lower,.45*(1-yawn),()=>P([8,2,-1,-2,-4,-15,-7,-3,-3,3],'#e9d7ec','#5d376b',1))
    })
   });
   return
  }
  if(k==='rime'){
   F(r(.08,.66),()=>{
    W(0,-7,38,51,ice+'66');O(0,10,26,4,'#6198b4');O(0,11,20,3,'#ecffff');
    for(let j=0;j<3;j++)O(0,12+j*3,18-j*2,1.7,j===0?'#dffafe':'#608dc0')
   });
   F(r(.74,1.65),()=>{O(0,-6,20,24,'#172139');W(0,3,24,35,ice+'94')});
   const bud=(x,y,w,h,b,start)=>{
    const f=r(start,start+.52);if(f<=0)return;
    const tip=h*f;
    // Axial growth with a full-width foot and a new chipped facet at the tip.
    Native36.crystal(g,x,y,w*min(1,f*3),tip,b,ice);
    const u=x+sin(b)*tip,v=y-cos(b)*tip;
    F(sin(PI*f),()=>{W(u,v,10,13,ice);for(let j=0;j<5;j++)O(u+sin(j*22)*8*f,v+7*f*cos(j*4),.8,.95,silver())})
   };
   function silver(){return '#edffff'}
   sides(s=>{
    const d=s===1?.11:0;
    bud(13,14,4,18,.23,.03+d);
    for(let i=2;i>=0;i--)bud(22+i*3,13,6,56-i*14,-.17+i*.32,.18+(2-i)*.24+d);
    bud(17,-27,5,19,-1.85,1.19+d);
    for(let j=3;j>=0;j--){
     const x=3+j*4,f=r(1.42+(3-j)*.087+d,1.85+(3-j)*.087+d);
     if(f>0)P([x-3,-33,x+2,-34,x,-33+(4+6*(j%2))*f],'#709dda',ice,.83)
    }
   });
   bud(0,-30,6,21,0,1.71);
   for(let i=0;i<17;i++){
    const f=(t*.32+i*.618)%1;
    F(r(1,2)*sin(PI*f),()=>Native36.gleam(g,sin(i*9)*12+sin(t*2+i)*3,-25+f*38,i%3===1?1.8:.9,ice))
   }
   return
  }
  if(k==='arc'){
   const split=r(.79,1.83),x=12*(1-split),strike=r(.59,.72);
   F(r(.86,1.95),()=>{
    g.beginPath();g.rect(-15*split,-37,30*split,52);g.clip();
    glow(17,47,'#5494c8','peak',13,1)
   });
   function spark(x,y,X,Y,seed,col){
    const path=[x,y];
    for(let j=1;j<10;j++){
     const f=j/10,u=sin(f*PI)*(sin(j*4+10*t+seed)*3+cos(j*17+seed+t*6)*4);
     path.push(x+f*(X-x)+(Y-y)*u/47,y+f*(Y-y)-(X-x)*u/32)
    }
    path.push(X,Y);L(col,3.15,...path);L('#ffffe4',1.26,...path)
   }
   sides(s=>{
    const delay=s<0?0:.115,land=r(.14+delay,.52+delay);
    const y=-90*(1-land*land)-sin(PI*r(.52+delay,.72+delay))*2.25;
    F(r(.08+delay,.36+delay),()=>at(-x,y,0,()=>Native36.column(g,t,1)));
    F(sin(PI*r(.5+delay,.87+delay)),()=>{W(23-x,13,23,10,'#ffe1a0');for(let i=0;i<6;i++)O(18-x+i*3,14-abs(sin(14*t+i))*6,1,1,gold)});
    F(strike*(1-r(1.45,2)),()=>{spark(17+sin(t*7+s)*9,-88,16-x,-33,s,'#7fbcff');W(16-x,-33,17,18,'#fffacf')})
   });
   F(strike,()=>{
    spark(x-16,-33,16-x,-33,5,'#e68d36');
    const j=4*sin(t*8);L('#ffffb4',.96,x-16,-33,-4,-30+j,4,-25-j,16-x,-33);
    W(0,-32,24,9,'#f2c6576e');
    for(let i=0;i<6;i++){const f=(.6*t+i*.21)%1;F(sin(PI*f),()=>L(white,1.04,12*sin(i*8)*split,12-f*34,12*sin(i*8)*split+1,8-f*34))}
   })
  }
 }
 return {paint}
})();
