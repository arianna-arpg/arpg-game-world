// Shared by the world and the fieldbook. Footprints stay in world space.
// Canvas axes point east and south. Returns under the slabs face south-east.
type Ctx = CanvasRenderingContext2D;
type Paint = string | CanvasGradient;
type Point = { x:number; y:number };
type Fixture = { kind:string; pos:Point; radius:number; rot?:number };
const {sin,cos,PI,abs,min} = Math;
function tools(c:Ctx){
  const line=(f:Paint,w:number,...a:number[])=>{
    c.beginPath();for(let i=0;i<a.length;i+=2)c.lineTo(a[i],a[i+1]);
    c.lineWidth=w;c.strokeStyle=f;c.stroke();
  };
  const shape=(a:number[],f:Paint,s?:Paint,w=1)=>{
    c.beginPath();for(let i=0;i<a.length;i+=2)c.lineTo(a[i],a[i+1]);
    c.closePath();c.fillStyle=f;c.fill();
    if(s){c.lineWidth=w;c.strokeStyle=s;c.stroke()}
  };
  const oval=(x:number,y:number,w:number,h:number,f:Paint,s?:Paint,t=1)=>{
    c.beginPath();c.ellipse(x,y,w,h,0,0,2*PI);c.fillStyle=f;c.fill();
    if(s){c.strokeStyle=s;c.lineWidth=t;c.stroke()}
  };
  const grad=(x:number,y:number,u:number,v:number,...cols:string[])=>{
    const g=c.createLinearGradient(x,y,u,v);cols.forEach((f,i)=>g.addColorStop(i/(cols.length-1),f));return g;
  };
  const box=(x:number,y:number,w:number,h:number,f:Paint,s?:Paint,t=1)=>shape([x,y,x+w,y,x+w,y+h,x,y+h],f,s,t);
  const wash=(x:number,y:number,w:number,h:number,f:string)=>{
    c.save();c.translate(x,y);c.scale(w,h);const g=c.createRadialGradient(0,0,0,0,0,1);
    g.addColorStop(0,f);g.addColorStop(1,'transparent');box(-1,-1,2,2,g);c.restore();
  };
  return {line,shape,box,oval,grad,wash};
}
const ink='#30262a',brass='#dba451',cream='#ffe8ad';
export function graveRoll(x:number,y:number){
  // Mix high bits back down. Integer-aligned plots share low coordinate bits.
  const hash=Math.imul(Math.round(x*8),149861)^Math.imul(Math.round(y*8),501019);
  const roll=Math.imul(hash^(hash>>>16),0x45d9f3b);
  return roll^(roll>>>16);
}
// The burial plot shares a common sill. A pitched roof, stepped lintel or
// shallow arch changes the upper profile independently of the cut of the iron.
export function graveGate(c:Ctx,fence:boolean,seed:number){
  const {oval,shape,grad,line,wash,box}=tools(c);
  const variant=(seed>>>0)%4, pick=(seed>>>7)%3;
  const n=()=>((seed=Math.imul(1664525,seed)+1013904223|0)>>>0)/4294967296;
  const stone='#978c83',dark='#554e53',edge='#dfcaa5',iron='#37333c';
  c.save();c.lineJoin=c.lineCap='round';
  function block(x:number,y:number,w:number,h:number,f=stone){
    const chip=.7+n()*1.6;
    shape([x,y+1,x+w-1,y,x+w,y+h+2,x+w-2,y+h+4,x+2,y+h+3,x,y+h],dark,ink,.78);
    shape([x,y+chip,x+chip,y,x+w-1,y,x+w,y+h-2,x+w-2,y+h,x+1,y+h],grad(x,y,x+w,y+h,'#c2b4a2',f,'#80757a'),ink,.61);
    line(edge,.83,x+.6,y+h-2,x+.6,y+chip,x+chip,y+.65,x+w-2,y+.65);
    if(n()<.42)line('#5a50578a',.75,x+w*.58,y+.4,x+w*.5,y+h*.37,x+w*.62,y+h*.55);
  }
  wash(4,5,66,fence?19:52,'#130e1ce0');
  if(fence){
    c.translate(0,-8);c.scale(1.13,1.58);
    for(let i=-4;i<=4;i++){
      const x=i*8,h= -16-(variant===0?6-abs(i)*1.6:variant===1?abs(i)*2:variant===2?4*(i%2===0?1:0):2+4*cos(i*1.5));
      line(iron,2.8,x,h,x,13);line('#938883',.77,x-.6,h,x-.6,12);
      shape([x-2.6,h+2,x,h-5,x+2.5,h+2,x,h+4],pick===2?'#ad8f61':'#777681',ink,.87);
      line('#d6ccb4',.74,x-1.6,h+1,x,h-3);
      if(i<4&&pick!==0){
        line(iron,1.38,x,7,x+4,-2,x+8,7);
        if(pick===2)oval(x+4,1,1.8,1.8,brass,ink,.68)
      }
    }
    for(const y of [-9,9]){line(ink,3.3,-41,y,41,y);line('#96877a',1,-41,y-.9,41,y-.9)}
    for(const x of [-41,41]){
      block(x-5,7,10,6);box(x-3.5,-14,7,19,dark,ink,.78);line(stone,1.3,x-2,-13,x-2,4);
      block(x-5,-20,10,6);oval(x,-22,2.6,3,iron,edge,.61)
    }
  }else{
    // Dust and chipped blocks straddle the perimeter. Leave the walking
    // line in front of the stairs clear and feather the last two treads.
    for(let i=0;i<86;i++){
      const a=n()*PI*2,x=cos(a)*(37+n()*16),y=sin(a)*(32+n()*11);
      if(y>15&&abs(x)<22)continue;
      const r=.45+n()**3*3.6;
      oval(x+1,y+1,r*1.5,r,'#211c2290');oval(x,y,r*1.42,r*.8,n()<.5?'#8a7d6a':'#787762');
      if(r>2.2)line('#c5b699',.81,x-r,y,x,y-r*.74)
    }
    shape([-35,23,-31,-27,0,-37,33,-25,34,25,22,37,-19,37],grad(0,-24,0,38,'#0d1220','#14202a','#737164','#83766400'));
    wash(1,-1,21,37,'#66cdd26a');
    for(let j=0;j<7;j++){
      const y=4+j*5,w=19+j*1.67;c.save();c.globalAlpha*=j===6?.37:j===5?.71:1;
      shape([-w,y,w,y,w+1,y+5,-w-2,y+5],j<2?'#4b4e50':j<4?'#796e69':'#9f8f7c',dark,.74);
      line(j<2?'#85817d':edge,.83,-w+2,y+.7,w-3,y+.7);
      line(dark,.67,8*(j%3-1),y,8*(j%3-1)+1,y+4);c.restore()
    }
    for(const s of [-1,1]){
      c.save();c.scale(s,1);
      for(let j=0;j<5;j++)block(23+n(),-23+10*j,13,9.6);
      block(20,26,21,7);block(20,-27,20,7);
      for(let j=0;j<9;j++){
        const x=34+n()*8,y=22+n()*11;
        oval(x,y,3,1.65,'#626244');line('#949362',.96,x-2,y-.7,x,y-1.6)
      }
      if(pick!==1){box(26,-15,5,34,'#493f43',ink,.62);line('#90817b',.9,27,-14,27,17)}
      if(variant===2)block(17,-18,7,8);
      c.restore()
    }
    if(variant===0||variant===3){
      const h=variant===0?15:9;
      shape([-39,-25,0,-31-h,39,-25,34,-19,-35,-19],dark,ink);
      shape([-39,-26,0,-33-h,39,-26,34,-23,0,-27-h,-34,-22],stone,ink,.87);
      line(edge,1.4,-38,-26,0,-32-h,37,-26);
      block(-32,-28,64,7)
    }else if(variant===1){
      for(let i=-4;i<=4;i++){c.save();c.translate(0,-11);c.rotate(i*.296);
        shape([-4,-31,4,-31,2.9,-19,-2.9,-19],grad(0,-31,0,-19,edge,stone,dark),ink,.84);c.restore()}
    }else{
      block(-34,-30,68,9);block(-24,-36,48,6);block(-14,-40,28,5)
    }
    // Bone inlay, with an inset cheek, two orbital sockets and paired incisors.
    const y=variant===1?-34:-27;
    oval(0,y,10,10,'#493f42',edge,.92);
    oval(0,y-1,7,6.8,grad(-4,y-7,3,y+4,'#fff2c8','#debf93','#9d8066'),ink,.8);
    box(-4,y+3,8,4,'#d7c094',ink,.75);
    for(const s of [-1,1]){oval(3.2*s,y,2,2.1,ink);line(ink,.63,2*s,y+4.7,2*s,y+7)}
    shape([0,y+1,-1.2,y+3.6,1.2,y+3.6],ink);line(ink,.66,0,y+5,0,y+7)
  }
  c.restore()
}
export function drawGrave(c:Ctx,d:Fixture){
  c.save();c.translate(d.pos.x,d.pos.y);
  if(d.kind==='iron_fence')c.rotate(d.rot||0);
  c.scale(d.radius/43,d.radius/43);graveGate(c,d.kind==='iron_fence',graveRoll(d.pos.x,d.pos.y));c.restore();
}
export function weatherMast(deck:unknown){return deck!=='hold' && deck!=='cabin'}
function tallSize(d:Fixture){return d.kind==='singing_calcite_cluster'?d.radius/33:d.kind==='ship_mast'?d.radius/18:d.radius/10}
export function inFrontOf(d:Fixture,hero:Point,r:number){
  const z=tallSize(d),x=abs(hero.x-d.pos.x)/z,y=(d.pos.y-hero.y)/z,p=r/z;
  if(y<0)return false;
  if(d.kind==='singing_calcite_cluster')return y<96+p&&x<Math.max(9,41-y*.35)+p;
  return d.kind==='ship_mast'
    ? (x<9+p&&y<117+p)||(x<80+p&&y>63-p&&y<93+p)
    : (x<6+p&&y<98+p)||(x<28+p&&y>23-p&&y<89+p);
}
export function highWork(c:Ctx,d:Fixture,part:'all'|'base'|'top',time=0,fade=0){
  const mast=d.kind==='ship_mast',z=tallSize(d),{shape,box,line,oval,wash,grad}=tools(c);
  c.save();c.translate(d.pos.x,d.pos.y);c.scale(z,z);c.lineJoin=c.lineCap='round';
  if(part!=='top'){
    wash(4,5,mast?42:22,mast?24:12,'#231627a1');
    line('#23182b31',mast?13:7,0,1,29,31);
    if(mast){
      for(let i=0;i<8;i++){c.save();c.rotate(i*PI/4);
        shape([-4,4,-3,18,3,18,6,4],'#925731',ink,1.2);line('#d29454',.93,-2,17,-2,6);c.restore()}
      oval(0,0,17,13,'#493137',ink);oval(0,-2,16,11,'#a06335',ink,1.25);
      oval(0,-2,11,8,'#513638','#b28352',1.5)
    }else{
      oval(0,0,7,5,'#58434a',ink,.93);oval(0,-2,6,4,'#d79a52',ink,.9)
    }
  }
  if(part!=='base'){
    // Clip the spar and cloth together so the gaps reveal actors, even at
    // an overlap of rope and cloth. The pattern moves with the world.
    dither(c,fade,mast?90:36,-64);
    const staff=(x:number,y:number,u:number,v:number,r:number)=>{
      line(ink,r+2,x,y,u,v);line('#774328',r,x,y,u,v);line('#bd7e45',r*.5,x-r*.15,y,u-r*.15,v);
      line('#f1c181',.92,x-r*.31,y,u-r*.31,v);
    };
    if(mast){
      for(const s of [-1,1]){
        line('#443033b9',1.6,s*16,-3,s*75,-79,0,-111);
        line('#edc58b99',.68,s*15,-5,s*74,-79,0,-112)
      }
      staff(0,-1,0,-111,11);
      for(const y of [-12,-53,-98])for(let j=0;j<4;j++)line(j===0?ink:'#ddae71',1.3,-6,y+j*1.55,6,y+j*1.55-1);
      c.save();c.translate(0,-81);c.rotate(.075);
      staff(-78,0,78,0,6);
      for(let i=-4;i<=4;i++){
        const x=i*15,y=16-abs(i)*1.6+sin(i*3)*1.8;
        shape([x-9,1,x+8,1,x+7,y*.8,x+2,y,x-6,y-2],grad(x,0,x,y,'#a7c3ba','#ede2bf','#869d92','#586567'),ink,.9);
        line('#fff4cd',1.25,x-6,4,x-2,6,x+5,5);
        line('#633f2a',2.5,x-8,-3,x-7,y-1);line('#d9a466',.91,x-9,-2,x-8,y-2)
      }
      c.restore();
      oval(0,-84,15,10,'#543536',ink,1.45);oval(0,-87,15,9,'#a26b3e',ink,1.2);
      oval(0,-87,12,6,'#483133',brass,1.4);
      box(-4,-108,8,21,'#965832',ink);
      wash(0,-112,22,19,'#70f8edd4');box(-4,-117,8,11,'#baffef',ink,1.2);
      shape([-7,-117,0,-122,7,-117],brass,ink);line('#447776',.75,1,-116,1,-107)
    }else{
      const v=sin(time*2.3+d.pos.x)*2.6;
      staff(0,0,0,-92,5);staff(-27,-83,27,-83,4);
      for(const x of [-25,25])oval(x,-83,3,3,brass,ink,.84);
      shape([0,-103,6,-94,0,-87,-6,-94],brass,ink);line(cream,1,-3,-95,0,-101);
      for(const s of [-1,1]){
        const x=s*21;
        shape([x,-80,x+s*4,-79,x+s*5+v,-45,x+v,-38,x-s*2,-60],'#912e30',ink,.85)
      }
      shape([-20,-82,20,-82,19+v,-38,8+v,-42,v,-26,-9+v,-41,-20+v,-36],
        grad(-20,0,20,0,'#7d202d','#cb4239','#9b2330','#b63030','#7d1e27'),ink,1.15);
      line('#f7bd62',1.65,-17,-81,-17+v,-41,-8+v,-45,v,-31,8+v,-46,16+v,-43,17,-81);
      // Gilt victor's wreath circling a sand-glass spear point.
      for(const s of [-1,1])for(let j=0;j<5;j++){
        const a=.36+j*.42,x=sin(a)*12*s,y=-60+cos(a)*13;
        shape([x,y,x+3*s,y-3,x+2*s,y-7,x-s,y-4],j%2?brass:cream,ink,.48)
      }
      shape([0,-74,6,-63,0,-51,-6,-63],cream,ink,.82);shape([0,-73,5,-63,0,-53],brass);
    }
  }
  c.restore()
}

// A harvest still has one interaction and one yield. Choose the cap and
// the other small variations from world coordinates, including on reload.
export function stockRoll(p:Point,count:number){return (graveRoll(p.x,p.y)>>>0)%count}

// A mortuary bundle has two visible turns of cord, with the skull tucked
// between them. Leave the jaw and both sockets clear at small scales.
export function mortuaryBundle(c:Ctx){
  const {line,shape,oval,grad,wash}=tools(c);
  c.save();c.lineJoin='round';c.lineCap='round';
  wash(1,5,52,34,'#1c1119bb');
  for(let i=-3;i<=3;i++){
    c.save();c.translate(sin(i*8)*2,i*6);c.rotate(.042*cos(i*2.6));
    const w=32+3*cos(i*6.6+4);
    shape([-w,0,-w-1,-3,-w+3,-4,-w+8,-1.8,w-6,-1.9,w-2,-3.6,w+1,-2.3,w,0,w+1,2,w-3,3.5,w-7,1.9,4,1.5,-w+7,1.8,-w+2,3.7,-w-1,2],
      grad(0,-3,0,3,'#ffefc5','#eed6ac','#b89172'),ink,1.15);
    line('#fff2ce',.76,-w+5,-.6,w-6,-.85);c.restore()
  }
  for(const s of [-1,1]){
    const x=s*18;
    line('#452e28',6,x,-23,x+s,0,x,22);
    line('#ac7543',4.5,x,-23,x+s,0,x,22);
    for(let i=0;i<11;i++)line('#ebc787',1.12,x-2,-21+i*4,x+2,-23+i*4);
    oval(x,14,3.9,3.4,'#996139','#49342d',.8)
  }
  line('#a4744a',1.5,-17,14,0,17,18,14);
  line('#704328',2,17,16,9,24,10,28);
  c.translate(0,-4);c.rotate(.065);c.scale(1.56,1.56);
  shape([-4,5,-4,10,-2,13,3,13,5,9,4,5],'#caa682',ink,1);
  c.beginPath();c.moveTo(0,-10);c.bezierCurveTo(9,-10,11,-3,7,4);
  for(const [x,y] of [[8,6],[5,8],[3,7.5],[2,9],[-2,9],[-3,7.5],[-5,8],[-8,6],[-7,4]])c.lineTo(x,y);
  c.bezierCurveTo(-11,-2,-9,-10,0,-10);
  c.fillStyle=grad(-4,-7,5,10,'#fff1cb','#f1dcb0','#b78d73');c.fill();
  c.lineWidth=1;c.strokeStyle=ink;c.stroke();
  line('#ae896e',.8,1,-9,-1,-6,1,-6,-.4,-3);
  for(const j of [-1,1]){
    shape([j*.84,4,j*4,1.6,j*6,2,j*5.2,5.4,j*2.3,6],ink);
    line(ink,.7,j*1.35,10,j*1.45,12.8)
  }
  shape([-1.12,8.4,0,6,1.12,8.4],ink);
  c.restore()
}

export function gloomcaps(c:Ctx,rose:boolean){
  const {line,oval,grad,wash}=tools(c);
  c.save();c.lineCap='round';
  wash(0,9,45,23,'#231b23c2');
  const caps=rose?[[-8,-23,21],[14,-5,17],[-21,7,12],[0,15,9]]:[[18,-24,15],[-9,-15,23],[-31,7,9],[18,7,12],[4,13,6]];
  for(const [x,y,r] of caps){
    const u=x+(rose?0:4),v=y-(rose?0:20);
    const foot=rose?16:y;
    line('#504444',7.2,x+2,foot,u,v);line('#c8b395',5.5,x+2,foot,u,v);line('#f5e7c4',1.2,x+.6,foot,u-1,v);
    wash(u,v,r*1.74,r*1.68,rose?'#b968a441':'#448e9066');
    oval(u,v,r,r*.69,rose?'#65385a':'#305264',rose?'#4d3045':'#243b46',.83);
    oval(u-1,v-2,r*.96,r*.59,grad(u-7,v-r,u+4,v+r, ...(rose?['#ecb3e8','#9c6092','#543961']:['#a5e5d2','#54a3a9','#356387'])));
    for(let j=0;j<8;j++)oval(u+sin(j*31+r)*r*.62,v-r*.19+cos(j*4+r)*r*.29,1.22,1.06,rose?(j%2?'#ffe0e1':'#864473'):'#a7f9d9');
  }
  if(rose)for(const s of [-1,1])for(let i=0;i<6;i++)line(i%2?'#677b43':'#a3ab54',1.8,s*17,16,s*(17+i*3),6+sin(i)*5);
  c.restore();
}

// A low wedge of broken courses. Alternating header positions let cracks
// run through the fallen end without a regular grid around the pile.
function wallFall(c:Ctx,clay:boolean,cut:number){
  const {line,shape,wash,grad}=tools(c);
  const [hi,mid,lo,border]=clay?['#ebba7f','#bc794e','#754634','#573329']:['#b5ac9e','#847c79','#564f53','#383039'];
  wash(0,8,55,31,'#1c111ccb');
  function block(x:number,y:number,a:number,w:number,h:number){
    c.save();c.translate(x,y);c.rotate(a);
    shape([-w,-h,w,-h,w,h-1,w-3,h+3,1-w,h+3,-w,h],lo,border,.87);
    shape([-w,-h+1,1-w,-h,w-3,-h,w,2-h,w,h-4,w-2,h,-w,h],grad(-w,-h,w,h,hi,mid,lo),border,.8);
    line(hi,.87,1-w,1-h,w-4,1-h);
    if(w>6)line(lo,.8,-2,-h,-3,1,0,2,-1,h);
    c.restore()
  }
  for(let i=0;i<29;i++)block(37*sin(i*17.7+cut),10+12*cos(i*7.34),i,1.6+(i%3),1+i%2);
  const rows=cut===0?[3,4,4]:cut===1?[2,3,4]:[1,2,3];
  for(let j=0;j<3;j++)for(let i=0;i<rows[j];i++){
    const x=(i-(rows[j]-1)*.5)*17+(cut===1?j*5-12:cut===2?11-j*7:3*j-4);
    block(x,-18+j*11,cut===2?.48-j*.24:.085*sin(i+j),9,6)
  }
  for(let i=0;i<5;i++)block(-29+i*14,10+sin(i*5+cut)*5,.75*cos(i*5+cut),5+i%4,3+i%3)
}

function library(c:Ctx,cut:number){
  const {line,box,oval,grad}=tools(c);
  const wood='#79452a',edge='#43282a',gold='#dca656',cream='#f9db94';
  const plank=(x:number,y:number,w:number,h:number)=>{
    box(x,y,w,h,grad(x,y,x,y+h,'#cc8951',wood,'#583324'),edge,.95);
    line('#f1be7a',.67,x+1,y+1,x+w-1,y+1)
  };
  box(-42,-33,84,63,'#39242a',edge,1);
  for(const x of [-44,39])plank(x,-34,5,67);
  for(let i=0;i<3;i++){
    const y=26-i*20;
    for(let j=0;j<3;j++){
      const x=-25+j*25,slot=['BBBBBBBBB','BBJJBBCBB','JBJBCBJBB','CBBJBBJBJ'][cut][3*i+j];
      if(slot==='B'){
        for(let k=0;k<4;k++){
          const u=x-11+k*5.5,h=10+(j*3+k*5+i*7+cut)%7;
          const color=['#893f36','#627977','#ad6832','#3e5760','#8d824d'][(i*3+k+j+cut)%5];
          box(u,y-h,5,h,color,edge,.69);
          line(cream,.73,u+.8,y-h+2,u+4,y-h+2);line(gold,.86,u+.8,y-3,u+4,y-3)
        }
      }else if(slot==='J'){
        for(const s of [-1,1]){
          const u=x+s*5,h=s===1?8:11;
          box(u-2,y-h-3,4,5,wood,edge,.8);
          oval(u,y-h*.5,4.6,h*.54,grad(u-4,0,u+4,0,cream,s>0?'#9b4550':'#478987','#41323a'),edge,.71);
          line(gold,1.21,u-3,y-h-1,u+3,y-h-1)
        }
      }else{
        box(x-9,y-3,18,3,wood,edge,.64);
        oval(x,y-8,6,6,gold,edge,.89);oval(x,y-8,4,4,'#5f8279',cream,.82);
        line(cream,1.2,x-2,y-5,x+2,y-11)
      }
    }
    plank(-45,y,90,5)
  }
  plank(-47,-38,94,6);
  for(const s of [-1,1])oval(41*s,-35,1.5,1.5,gold,edge,.56)
}

export function fieldStock(c:Ctx,kind:string,cut:number){
  c.save();c.lineJoin=c.lineCap='round';
  if(kind==='shelf')library(c,cut);
  else if(kind==='harvest_gloomcap')gloomcaps(c,cut===1);
  else wallFall(c,kind==='mudbrick_tumble',cut);
  c.restore()
}
export function drawStock(c:Ctx,o:Fixture){
  const shelf=o.kind==='shelf',cap=o.kind==='harvest_gloomcap',s=o.radius/(shelf?39:cap?40:41);
  c.save();c.translate(o.pos.x,o.pos.y);c.scale(s,s);
  fieldStock(c,o.kind,stockRoll(o.pos,shelf?4:cap?2:3));c.restore()
}

function dither(c:Ctx,fade:number,w:number,top:number){
  if(fade<=.01)return;
  const matrix=[0,8,2,10,12,4,14,6,3,11,1,9,15,7,13,5];
  const keep=16-Math.round(min(fade,1)*12);
  // Subpixel clip holes fill back in when overlapping facets are painted.
  // Anchor the mask to the projected foot and snap each dot to whole pixels.
  const m=c.getTransform(),step=Math.max(1,Math.round(2*Math.hypot(m.a,m.b)));
  const x=Math.round(m.e),y=Math.round(m.f);
  const dx=Math.ceil((abs(m.a)*w+abs(m.c)*-2*top)/step)+1;
  const dy=Math.ceil((abs(m.b)*w+abs(m.d)*-2*top)/step)+1;
  const foot=m.b||m.c||m.d<0?dy:Math.ceil(6*m.d/step)+1;
  c.resetTransform();c.beginPath();
  for(let j=-dy;j<=foot;j++)for(let i=-dx;i<=dx;i++){
    if(matrix[(j&3)*4+(i&3)]<keep)c.rect(x+i*step,y+j*step,step,step)
  }
  c.clip();c.setTransform(m)
}

// Basal rubble is always underfoot. The five high pipes use a shared
// stipple mask so overlapping facets never fill one another's gaps.
export function calcite(c:Ctx,d:Fixture,part:'all'|'base'|'top',time:number,fade=0){
  const {shape,oval,grad,line,wash}=tools(c),z=d.radius/33;
  c.save();c.translate(d.pos.x,d.pos.y);c.scale(z,z);c.lineJoin='round';
  if(part!=='top'){
    wash(0,4,54,29,'#181a29be');
    for(let i=0;i<13;i++){
      const x=32*cos(i*2.41),y=sin(i*2.41)*10;
      shape([x-8,y-3,x-4,y-9,x+5,y-7,x+9,y+1,x+4,y+5,x-6,y+3],grad(x,y-8,x,y+4,'#bebda9','#717982','#514854'),'#3c3440',.8)
    }
  }
  if(part!=='base'){
    dither(c,fade,60,-54);
    for(const i of [-2,2,-1,1,0]){
      const h=[91,70,43][abs(i)] + (i===1?6:0),w=i===0?10:8;
      c.save();c.translate(i*10,-3+abs(i));c.rotate(i*.234);
      shape([-w,0,-w,11-h,0,-h,w,11-h,w,0,0,5],grad(-w,0,w,0,'#76aec1','#e1ffff','#90d6f1','#4272a4'),'#354659',1.13);
      shape([-w,11-h,0,-h,w,11-h,1,16-h],'#edfffa','#587997',.85);
      line('#eeffff',1.21,1,16-h,1,1);
      for(let j=0;j<3;j++)line('#d5f6ff',.9,-w+1,21-h+j*5,1,24-h+j*5);
      const y=-14-(.5+.5*sin(time*2.5+i))*(h-32);
      oval(0,y,2.8,1.6,'#fffffa');wash(0,y,14,12,'#c2faffac');
      c.restore()
    }
  }
  c.restore()
}
