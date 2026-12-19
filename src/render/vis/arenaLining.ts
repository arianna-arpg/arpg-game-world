import type { CellWalkField } from '../../world/tiledWalk';
import type { ArenaCrack, ArenaDisc, ArenaFloorUpdate } from '../../world/arenaFloor';

type Brush = CanvasRenderingContext2D;
interface TissueMask { grid:CellWalkField; version:number; wet:Path2D; air:Path2D; tongue:Path2D; jaw:Path2D; lip:Path2D; }
const masks = new WeakMap<ArenaFloorUpdate,TissueMask>();

// Trace horizontal runs of real cells once per repaint. A ledge, a crack or a
// newly swallowed edge must agree with the player's footing even at high zoom.
function maskFor(grid:CellWalkField, paint:ArenaFloorUpdate):TissueMask {
  const cached=masks.get(paint);
  if(cached?.grid===grid && cached.version===grid.version)return cached;
  const mask={grid,version:grid.version,wet:new Path2D(),air:new Path2D(),tongue:new Path2D(),jaw:new Path2D(),lip:new Path2D()};
  const s=paint.rise?.sink??paint.sink!,c=grid.cell,r=s.radius*1.32+c;
  const left=Math.max(grid.cols===undefined?-Infinity:0,Math.floor((s.anchor.x-r)/c)),right=Math.min((grid.cols??Infinity)-1,Math.floor((s.anchor.x+r)/c));
  const top=Math.max(grid.rows===undefined?-Infinity:0,Math.floor((s.anchor.y-r)/c)),bottom=Math.min((grid.rows??Infinity)-1,Math.floor((s.anchor.y+r)/c));
  for(let y=top;y<=bottom;y++){
    let start=left,last:Path2D|undefined;
    for(let x=left;x<=right+1;x++){
      const wx=(x+.5)*c,wy=(y+.5)*c;
      const dist=Math.hypot(wx-s.anchor.x,wy-s.anchor.y);
      let kind=x<=right && dist<=r ? grid.regionAt(wx,wy):undefined;
      if(kind && paint.rise){
        // Match fillDisc's cell-center sampling and the real repaint order.
        if(wx>=s.rect.x0&&wx<=s.rect.x1&&wy>=s.rect.y0&&wy<=s.rect.y1)kind='void';
        if(dist<=s.radius)kind=s.mode;
        if(paint.rise.pockets.some(p=>(wx-p.x)**2+(wy-p.y)**2<=p.r*p.r))kind='air_pocket';
        if(dist<=s.dais)kind='ground';
        if(s.cracks.some(p=>(wx-p.x)**2+(wy-p.y)**2<=p.r*p.r))kind='void';
      }
      const path=kind==='void'&&Math.hypot(wx-s.anchor.x,wy-s.anchor.y)>s.radius-c?mask.jaw:
        kind==='ground'&&s.lining==='iceShelf'&&dist>=s.radius-c*2?mask.lip:
        kind==='deep_water'?mask.wet:kind==='air_pocket'?mask.air:
        kind==='ground'&&Math.hypot(wx-s.anchor.x,wy-s.anchor.y)<=s.dais+c*.5?mask.tongue:undefined;
      if(path!==last){last?.rect(start*c,y*c,(x-start)*c,c);last=path;start=x;}
    }
  }
  masks.set(paint,mask);return mask;
}
function oval(c:Brush,x:number,y:number,w:number,h:number,angle:number,color:string){
  c.beginPath();c.ellipse(x,y,w,h,angle,0,Math.PI*2);c.fillStyle=color;c.fill();
}
function stroke(c:Brush,color:string,width:number){
  c.strokeStyle=color;c.lineWidth=width;c.stroke();
}
// Two asymmetric banks of overlapping rugae. Motion travels down each muscle
// to the throat. It never shifts the ground-contact boundary.
function gullet(c:Brush,t:number,open:number){
  const bed=c.createLinearGradient(-100,-12,100,12);
  bed.addColorStop(0,'#542f3d');bed.addColorStop(.26,'#753947');bed.addColorStop(.49,'#301a29');
  bed.addColorStop(.70,'#84434a');bed.addColorStop(1,'#59313e');
  c.fillStyle=bed;c.fillRect(-112,-112,224,224);
  for(const side of [-1,1]){
    c.save();c.scale(side,1);
    for(let row=0;row<12;row++){
      const y=-100+row*17+(side>0?4:0),wave=Math.sin(t*2.35-Math.abs(y)*.055+(side>0?.45:0));
      const lean=-Math.tanh(y/30),w=Math.sqrt(Math.max(.06,1-(y/107)**2))*105;
      const tip=4+4.1*Math.sin(row*2.7)+wave*2.9;
      c.beginPath();c.moveTo(w+6,y-11);
      c.bezierCurveTo(w*.74,y-10,w*.45,y+lean*14,tip,y+lean*(14+open*3));
      c.bezierCurveTo(w*.27,y+lean*24+3,w*.73,y+10,w+5,y+6);
      c.closePath();
      const relief=c.createLinearGradient(0,y-9,2,y+10);
      relief.addColorStop(0,'#683541');relief.addColorStop(.36,row%2?'#ac6668':'#a45d64');
      relief.addColorStop(.64,'#8c4d58');relief.addColorStop(1,'#55303e');
      c.fillStyle=relief;c.fill();stroke(c,'#683847',.8);
      c.beginPath();c.moveTo(w*.91,y-6);c.bezierCurveTo(w*.68,y-6,w*.48,y+lean*12,tip+4,y+lean*14);
      stroke(c,'#b87170',1.3);
      // Capillaries fork along the high ridge, all fixed to its surface.
      c.beginPath();c.moveTo(w*.94,y+2);c.quadraticCurveTo(w*.64,y+3,w*.42,y+lean*9);
      c.moveTo(w*.63,y+5);c.lineTo(w*.55,y+lean*11);stroke(c,'#713e52',.59);
    }
    // The jaw hinges sit farther out than the soft floor. A few bony spurs
    // catch the light in the cheek; the long teeth belong to the dental arches.
    for(let i=0;i<5;i++){
      const angle=-.39+i*.195,x=97*Math.cos(angle),y=97*Math.sin(angle);
      c.save();c.translate(x,y);c.rotate(angle+.11);const length=(i%3===0?9:5.6)*(.38+.62*open);
      oval(c,0,0,5.3,5.7,0,'#653640');
      c.beginPath();c.moveTo(2,-4.2);c.quadraticCurveTo(-length*.7,-3.2,-length,2.2);
      c.quadraticCurveTo(-length*.40,1.3,1,4.1);c.quadraticCurveTo(3.7,0,2,-4.2);c.closePath();
      c.fillStyle=i%4===1?'#e1c6a3':'#c7a388';c.fill();stroke(c,'#704d46',.9);c.restore();
    }
    c.restore();
  }
}
// The cusps overlap the wet lining. Their sockets are continuous with the exterior
// mandibles; their tips mark the creature, never a separate projectile or hit.
function dentalArc(c:Brush,lower:boolean,open:number,age:number){
  c.save();if(lower)c.scale(1,-1);
  c.beginPath();c.moveTo(-99,-10);c.bezierCurveTo(-93,-59,-47,-107,2,-105);
  c.bezierCurveTo(44,-104,86,-69,98,-18);
  c.bezierCurveTo(79,-46,48,-79,1,-90);c.bezierCurveTo(-38,-93,-74,-49,-99,-10);
  c.closePath();
  const gum=c.createLinearGradient(0,-105,0,-33);
  gum.addColorStop(0,'#7f4552');gum.addColorStop(.41,'#b26a70');gum.addColorStop(1,'#75414d');
  c.fillStyle=gum;c.fill();stroke(c,'#673b49',1.2);
  const n=lower?9:11;
  for(let i=0;i<n;i++){
    const f=(i+.5)/n,angle=-1.16+f*2.32;
    const x=94*Math.sin(angle),y=-94*Math.cos(angle);
    const canine=i===2||i===n-3,wide=canine?6.6:5.2;
    const len=(canine?23:9+6*Math.cos(angle*1.7))*(.35+.65*open);
    c.save();c.translate(x,y);c.rotate(angle*.79+.04*Math.sin(i));
    oval(c,0,-.7,wide+1.6,3.1,0,'#6f424e');
    c.beginPath();c.moveTo(-wide,0);c.bezierCurveTo(-wide*.94,len*.5,-wide*.25,len*.80,1.4,len);
    c.quadraticCurveTo(wide*.96,len*.48,wide,-.8);c.quadraticCurveTo(0,-3,-wide,0);c.closePath();
    const enamel=c.createLinearGradient(-wide*.8,0,wide,len*.3);
    enamel.addColorStop(0,'#a78074');enamel.addColorStop(.39,'#e2c4a5');enamel.addColorStop(.70,'#f1d8ad');enamel.addColorStop(1,'#b78d75');
    c.fillStyle=enamel;c.fill();stroke(c,'#734f4b',.75);c.restore();
  }
  if(!lower){
    const sway=1.15*Math.sin(age*2.4);
    c.beginPath();c.moveTo(-21,-85);c.bezierCurveTo(-8,-82,-4,-76,-7+sway,-65);
    c.bezierCurveTo(-9+sway,-54,3+sway,-52,6+sway,-63);c.bezierCurveTo(8,-74,9,-80,21,-85);
    c.quadraticCurveTo(1,-77,-21,-85);c.closePath();c.fillStyle='#b66c75';c.fill();stroke(c,'#7b4454',1);
    oval(c,-2+sway,-62,1.7,2.9,.15,'#d49791');
  }
  c.restore();
}
function outerJaw(c:Brush,lower:boolean,open:number){
  c.save();if(lower)c.scale(1,-1);
  c.beginPath();c.moveTo(-103,7);c.bezierCurveTo(-113,-24,-110,-62,-82,-82);
  c.bezierCurveTo(-71,-103,-41,-113,-13,-111);
  c.quadraticCurveTo(0,-119,16,-111);c.bezierCurveTo(62,-116,96,-78,105,-47);
  c.quadraticCurveTo(113,-15,102,4);c.bezierCurveTo(92,-44,60,-90,6,-99);
  c.bezierCurveTo(-44,-101,-92,-50,-103,7);c.closePath();
  const ridge=c.createLinearGradient(0,-117,0,-64);
  ridge.addColorStop(0,'#412731');ridge.addColorStop(.35,'#945864');ridge.addColorStop(.63,'#774857');ridge.addColorStop(1,'#462d39');
  c.globalAlpha*=.6+.4*open;c.fillStyle=ridge;c.fill();stroke(c,'#4e303c',1.4);
  c.beginPath();c.moveTo(-89,-57);c.quadraticCurveTo(-67,-102,-23,-108);c.moveTo(30,-108);c.quadraticCurveTo(76,-94,92,-59);
  stroke(c,'#ad7074',1.1);c.restore();
}
function breathingFold(c:Brush,p:ArenaDisc,t:number,index:number){
  c.save();c.translate(p.x,p.y);c.rotate(-.4+(index%2)*.62);c.scale(p.r/32,p.r/32);
  const skin=c.createRadialGradient(-5,-4,2,0,0,35);
  skin.addColorStop(0,'#c5b49b');skin.addColorStop(.67,'#b09b84');skin.addColorStop(1,'#946f64');
  c.fillStyle=skin;c.fillRect(-48,-48,96,96);
  // Each breathable patch is the crown of a lobed pneumatic sac. Vent pores
  // expand together and release a fine wisp through the central seam.
  const breath=1.8+1.4*Math.sin(t*2+index*1.7);
  for(let j=0;j<5;j++){
    const x=-15+j*7,offset=4*Math.cos(j*1.1+index);
    oval(c,x,-6+offset,4.8,7+breath*.6,-.3,'#b6a18b');
    oval(c,x-1,-7+offset,2.4,3.2,-.23,'#ddcbb0');
    oval(c,x-1,-6+offset,1.05,1.45,-.23,'#897869');
  }
  for(const side of [-1,1]){
    c.save();c.scale(1,side);
    c.translate(0,5*side);c.beginPath();c.moveTo(-21,2);c.bezierCurveTo(-14,2+breath,5,7+breath,21,-1);
    c.quadraticCurveTo(8,3,-2,2);c.quadraticCurveTo(-10,-1,-23,2);
    c.fillStyle='#876e67';c.fill();
    c.beginPath();c.moveTo(-18,4);c.quadraticCurveTo(-1,10+breath,14,4);stroke(c,'#e0c6a5',1.3);c.restore();
  }
  for(let j=0;j<2;j++){
    const phase=(t*.65+j*.5+index*.31)%1;
    c.save();c.globalAlpha*=.56*Math.sin(phase*Math.PI);
    oval(c,-9+j*12+Math.sin(phase*4),-8-phase*10,1.4+phase,1.1+phase,0,'#efe2bf');c.restore();
  }
  c.restore();
}
const pitMasks=new WeakMap<ArenaCrack,{version:number;grid:CellWalkField;path:Path2D}>();
function pitMask(p:ArenaCrack,grid:CellWalkField):Path2D{
  const prior=pitMasks.get(p);
  if(prior?.grid===grid&&prior.version===grid.version)return prior.path;
  const path=new Path2D(),cell=grid.cell;
  for(let y=Math.floor((p.y-p.r)/cell);y<=Math.floor((p.y+p.r)/cell);y++){
    for(let x=Math.floor((p.x-p.r)/cell);x<=Math.floor((p.x+p.r)/cell);x++){
      const wx=(x+.5)*cell,wy=(y+.5)*cell;
      if(Math.hypot(wx-p.x,wy-p.y)<=p.r&&grid.regionAt(wx,wy)==='void')path.rect(x*cell,y*cell,cell,cell);
    }
  }
  pitMasks.set(p,{version:grid.version,grid,path});return path;
}
function drawPit(c:Brush,p:ArenaCrack,grid:CellWalkField,time:number){
  const age=Math.max(0,time-(p.openedAt??0)),u=Math.min(1,age/.68),open=u*u*(3-2*u);
  // Earth and masonry thrown out of the opening land on surviving ground.
  for(let i=0;i<13;i++){
    const angle=i*2.399+p.x*.03,rad=p.r+grid.cell*.40;
    const x=p.x+Math.cos(angle)*rad,y=p.y+Math.sin(angle)*rad;
    if(!grid.isWalkable(x,y))continue;
    c.save();c.translate(x,y);c.rotate(angle+.45);c.scale(p.r/30,p.r/30);c.globalAlpha*=open;
    if(p.lining==='barrow'){
      oval(c,0,1,5.2,1.6,0,'#3f343e');oval(c,-.3,0,3.5,1.45,-.16,'#796c70');
    }else if(p.lining==='sulfurVent'){
      if(i%3===1){oval(c,0,0,2.4,1.5,-.35,'#796640');oval(c,-.4,-.5,1.4,.65,-.26,'#c3aa68');}
    }else if(p.lining==='crevasse'){
      if(i%3!==1){
        c.translate(i%2?3:-2,(i%4)*1.8);c.rotate(i*.77);c.scale(.4+(i%4)*.21,.72);
        c.beginPath();c.moveTo(-2.8,.5);c.lineTo(-.6,-1.5);c.lineTo(2.1,-.7);c.lineTo(2.8,1);c.closePath();c.fillStyle='#859fac';c.fill();
      }
    }else{
      c.fillStyle='#906e53';c.fillRect(-3,-1.2,6,2.4);c.fillStyle='#c6a071';c.fillRect(-2,-1.3,4,1);
    }
    c.restore();
  }
  c.save();c.clip(pitMask(p,grid));c.translate(p.x,p.y);c.scale(p.r/30,p.r/30);
  c.rotate(.25*Math.sin(p.x*.01+p.y*.05));c.fillStyle=p.lining==='barrow'?'#292534':p.lining==='crevasse'?'#263644':'#4e3533';c.fillRect(-44,-44,88,88);
  if(p.lining==='barrow'){
    // Tomb steps descend away from the broken capstone.
    for(let j=0;j<5;j++){
      const w=17-j*2,y=-20+j*6;
      c.fillStyle=['#847d80','#6e6873','#575060','#46414e','#373341'][j];
      c.fillRect(-w,y,2*w,4);c.fillStyle='#98909a';c.fillRect(-w,y,w*1.6,.65);
    }
    for(const side of [-1,1]){
      c.save();c.scale(side,1);c.translate(12*open,0);c.rotate(-.16*open);
      c.beginPath();c.moveTo(-1,-24);c.lineTo(13,-22);c.lineTo(19,-14);c.lineTo(17,17);c.lineTo(7,24);c.lineTo(0,23);
      c.lineTo(3,11);c.lineTo(-1,5);c.lineTo(3,-5);c.closePath();
      c.fillStyle='#817984';c.fill();stroke(c,'#514b5b',1.4);
      c.beginPath();c.moveTo(5,-17);c.lineTo(11,-16);c.lineTo(13,-11);c.lineTo(11,13);c.lineTo(6,17);stroke(c,'#b6aab1',1);
      c.restore();
    }
  }else if(p.lining==='sulfurVent'){
    c.fillStyle='#352b34';c.fillRect(-44,-44,88,88);c.rotate(-.37);
    for(const side of [-1,1]){c.save();c.scale(side,1);c.translate(1+open*3.6,0);
      c.beginPath();c.moveTo(-2,-30);c.lineTo(5,-19);c.lineTo(0,-12);c.lineTo(4,-4);c.lineTo(-1,6);c.lineTo(3,13);c.lineTo(0,27);
      c.lineTo(23,17);c.lineTo(25,0);c.lineTo(14,-22);c.closePath();
      const ash=c.createLinearGradient(-1,0,21,2);ash.addColorStop(0,'#bc7948');ash.addColorStop(.18,'#76604b');ash.addColorStop(.44,'#4f4844');ash.addColorStop(1,'#38323b');c.fillStyle=ash;c.fill();c.clip();
      for(let j=0;j<14;j++){
        const y=-27+j*4.2,x=3+3*Math.sin(j*2.4+side),h=1.3+1.7*(.5+.5*Math.cos(j*1.8));
        c.fillStyle=j%4===0?'#c1a65d':j%3===0?'#948354':'#645c4b';
        c.beginPath();c.moveTo(x-1.3,y+1);c.lineTo(x-.8,y-h);c.lineTo(x+.7,y-h*1.2);c.lineTo(x+1.8,y+.6);c.closePath();c.fill();
        c.strokeStyle='#39333a';c.lineWidth=.64;c.beginPath();c.moveTo(x+2,y);c.lineTo(x+4,y+1.4);c.lineTo(x+7,y-.8);c.stroke();
      }c.restore();}
    for(let j=0;j<4;j++){const u=(age*.37+j*.25)%1;c.save();c.globalAlpha*=.17*open*Math.sin(u*Math.PI);
      const x=1.8*Math.sin(j*2+u*4);oval(c,x,9-j*4-u*12,1+2.5*u,1.3+1.4*u,.25,'#d4b87c');c.restore();}
    for(let i=0;i<7;i++){const u=(age*.53+i*.37)%1;c.save();c.globalAlpha*=Math.sin(u*Math.PI)*open;
      oval(c,1.5*Math.sin(u*4+i),12-i*3-u*13,1.4-u,.9,0,'#f3b263');c.restore();}
  }else if(p.lining==='crevasse'){
    // Keep the cell silhouette dark. A torn, oblique lens of glacier ice sits
    // inside it; the blue exposure drops several layers down to the fault.
    c.rotate(-.39);c.beginPath();c.moveTo(-19,-18);c.lineTo(-10,-28);c.lineTo(2,-26);
    c.quadraticCurveTo(21,-22,22,-10);c.lineTo(17,0);c.lineTo(20,10);
    c.quadraticCurveTo(12,23,3,29);c.lineTo(-8,24);c.lineTo(-17,13);
    c.quadraticCurveTo(-23,0,-19,-18);c.closePath();c.clip();
    const depth=c.createRadialGradient(0,0,1,2,-2,35);
    depth.addColorStop(0,'#152e44');depth.addColorStop(.5,'#396177');depth.addColorStop(1,'#82aab7');
    c.fillStyle=depth;c.fillRect(-36,-36,72,72);
    for(const side of [-1,1]){
      c.save();c.scale(side,1);c.translate(open*(side>0?4:2),0);
      c.beginPath();c.moveTo(-2,-29);c.lineTo(5,-19);c.lineTo(1,-10);c.lineTo(4,1);c.lineTo(1,12);c.lineTo(5,18);c.lineTo(-1,32);
      c.lineTo(39,34);c.lineTo(39,-34);c.closePath();
      const face=c.createLinearGradient(0,0,23,5);face.addColorStop(0,'#6897ab');face.addColorStop(.29,'#a6c9cf');face.addColorStop(.53,'#719daa');face.addColorStop(1,'#506d83');c.fillStyle=face;c.fill();c.clip();
      for(let k=0;k<5;k++){
        const y=-24+k*12+(side>0?1:6);
        c.beginPath();c.moveTo(1,y);c.bezierCurveTo(9,y+1,12,y-5,29,y-6);stroke(c,k%2?'#688b9e':'#bdd6d8',k%2?.85:1.15);
        oval(c,8+(k%3)*4,y+3,.55,.95,.25,'#c4dce0');
      }
      c.beginPath();c.moveTo(4,-15);c.lineTo(10,-18);c.lineTo(13,-22);c.moveTo(2,11);c.lineTo(8,8);c.lineTo(11,10);c.lineTo(16,5);stroke(c,'#526e84',.63);c.restore();
    }
  }else{
    // Fractured courses of limestone surround a dark sand chute.
    for(const side of [-1,1]){
      c.save();c.scale(side,1);c.translate(3*open,0);
      for(let j=0;j<5;j++){
        const y=-31+j*13,lip=8+3*Math.sin(j*4+side);
        c.beginPath();c.moveTo(lip,y);c.lineTo(39,y-5);c.lineTo(39,y+8);c.lineTo(lip+3,y+10);c.lineTo(lip-2,y+4);c.closePath();
        c.fillStyle=['#b08a5d','#9b7656','#c5a071','#ae845c','#987555'][j];c.fill();stroke(c,'#715340',1.1);
        c.beginPath();c.moveTo(lip+2,y+1);c.lineTo(34,y-2);stroke(c,'#d5b382',1);
      }
      c.restore();
    }
    for(let i=0;i<19;i++){
      const f=(age*.65+i*.271)%1;
      oval(c,Math.cos(i*2.3)*(8-5*f),-18+f*40,1.1-.6*f,.7,0,'#d1ad7b');
    }
  }
  c.restore();
}
// This bank lies beyond the walkable ground. Slanted coffin ends read in section
// under the ledge; its outer darkness remains an unambiguous drop.
function barrowBank(c:Brush,grid:CellWalkField,s:NonNullable<ArenaFloorUpdate['sink']>,time:number,
  x:number,y:number,w:number,h:number){
  const count=Math.max(8,Math.round(s.radius/32));
  const age=Math.max(0,time-(s.openedAt??0)),u=Math.min(1,age/.68);
  for(let i=0;i<count;i++){
    const angle=(i+.35)*Math.PI*2/count,r=s.radius+grid.cell*1.2;
    const px=s.anchor.x+r*Math.cos(angle),py=s.anchor.y+r*Math.sin(angle);
    if(px<x-35||px>x+w+35||py<y-35||py>y+h+35||grid.regionAt(px,py)!=='void')continue;
    c.save();c.translate(px,py);c.rotate(angle+Math.PI/2);c.scale(1,.35+.65*u*u*(3-2*u));c.globalAlpha*=.77*u;
    const lean=.15*Math.sin(i*2.7);c.rotate(lean);
    c.beginPath();c.moveTo(-10,11);c.lineTo(-13,-7);c.lineTo(-8,-15);c.lineTo(7,-15);
    c.lineTo(12,-8);c.lineTo(9,11);c.lineTo(2,7);c.closePath();c.fillStyle='#70616c';c.fill();stroke(c,'#493d4b',2);
    c.beginPath();c.moveTo(-8,-5);c.lineTo(-5,-11);c.lineTo(5,-11);c.lineTo(8,-5);
    stroke(c,'#a18b94',1.5);
    if(i%3===0){
      c.beginPath();c.moveTo(-4,4);c.lineTo(-1,-2);c.lineTo(4,-3);c.moveTo(-1,-2);c.lineTo(0,-6);
      stroke(c,'#c7b8a8',1.8);
    }
    c.restore();
  }
}
function drawIceShelf(c:Brush,grid:CellWalkField,paint:ArenaFloorUpdate,time:number,x:number,y:number,w:number,h:number){
  const s=paint.rise?.sink??paint.sink!,a=s.anchor,r=s.radius,reach=r+grid.cell*2.5;
  if(a.x+reach<x||a.x-reach>x+w||a.y+reach<y||a.y-reach>y+h)return;
  const age=Math.max(0,time-(s.openedAt??time)),n=Math.ceil(2*Math.PI*r/32),mask=maskFor(grid,paint);
  for(let i=0;i<n;i++){
    const angle=i*Math.PI*2/n,px=a.x+Math.cos(angle)*r,py=a.y+Math.sin(angle)*r;
    if(px<x-47||px>x+w+47||py<y-47||py>y+h+47)continue;
    const u=Math.min(1,Math.max(0,(age-.09*(1+Math.sin(i*1.3)))/.67)),lift=u*u*(3-2*u);
    const depth=(16+7*Math.cos(i*1.9))*lift,notch=3*Math.sin(i*2.1);
    c.save();c.clip(mask.jaw);c.translate(px,py);c.rotate(angle);
    const blue=c.createLinearGradient(-3,0,Math.max(1,depth),5);
    blue.addColorStop(0,'#a8cdd4');blue.addColorStop(.38,'#80aab8');blue.addColorStop(.44,'#6b93a6');blue.addColorStop(1,'#3a566f');
    c.beginPath();c.moveTo(-8,-20);c.lineTo(depth*.6,-19+notch);c.lineTo(depth,-7);c.lineTo(depth*.74,9+notch);c.lineTo(depth*.2,18);c.lineTo(-8,19);c.closePath();c.fillStyle=blue;c.fill();
    c.beginPath();c.moveTo(depth*.32,-9);c.lineTo(depth*.47,-3);c.lineTo(depth*.43,5);stroke(c,'#c5dce2',.87);c.restore();
    c.save();c.clip(mask.lip);c.translate(px,py);c.rotate(angle);c.globalAlpha*=lift;
    const frost=c.createLinearGradient(-24,0,8,0);frost.addColorStop(0,'#8dafbb00');frost.addColorStop(.64,'#a7c8d08c');frost.addColorStop(1,'#d8ebed');
    c.fillStyle=frost;c.beginPath();c.moveTo(10,-19);c.lineTo(-11,-18);c.lineTo(-8,-9);c.lineTo(-22+notch,-5);c.lineTo(-12,2);c.lineTo(-17,11);c.lineTo(4,19);c.lineTo(10,18);c.closePath();c.fill();
    c.beginPath();c.moveTo(2,-4);c.lineTo(-6,-3);c.lineTo(-11,1);c.moveTo(-6,-3);c.lineTo(-11,-5);stroke(c,'#a9cbd2',.85);c.restore();
  }
}
export function drawArenaLining(c:Brush,grid:CellWalkField,floors:readonly ArenaFloorUpdate[],time:number,x:number,y:number,w:number,h:number):void {
  for(const paint of floors){
    const s=paint.rise?.sink??paint.sink;
    if(!s)continue;
    for(const p of s.cracks)if(p.lining&&p.x+p.r>=x&&p.x-p.r<=x+w&&p.y+p.r>=y&&p.y-p.r<=y+h)drawPit(c,p,grid,time);
    if(s.lining==='iceShelf'&&s.sunken)drawIceShelf(c,grid,paint,time,x,y,w,h);
    if(s.lining==='barrowBank'&&s.sunken)barrowBank(c,grid,s,time,x,y,w,h);
    if(s.lining!=='gullet'||!s.sunken||s.radius<=0)continue;
    const a=s.anchor,r=s.radius;
    const reach=r*1.32;
    const age=Math.max(0,time-(s.openedAt??0));
    if(s.riseSeconds && age<s.riseSeconds+.5){
      // The far floor slips into shadow before collision changes; briefly carry
      // that same shadow onto the native drop while the new footholds settle.
      const shade=paint.rise?Math.min(1,age/s.riseSeconds)**1.8:Math.max(0,1-(age-s.riseSeconds)/.5);
      const rim=c.createRadialGradient(a.x,a.y,r*.95,a.x,a.y,r*1.38);
      rim.addColorStop(0,'#21182000');rim.addColorStop(1,'#211820');
      c.save();c.globalAlpha*=shade*.91;c.fillStyle=rim;
      c.fillRect(s.rect.x0,s.rect.y0,s.rect.x1-s.rect.x0,s.rect.y1-s.rect.y0);c.restore();
    }
    if(a.x+reach<x||a.x-reach>x+w||a.y+reach<y||a.y-reach>y+h)continue;
    const mask=maskFor(grid,paint);
    const u=Math.min(1,age/(s.riseSeconds??.78)),open=u*u*(3-2*u);
    const pockets=paint.rise?.pockets??paint.pockets;
    c.save();
    if(paint.rise){
      // A narrow fault splits the existing floor. Teeth appear in its depths,
      // then the foreshortened jaws climb into place from below the surface.
      c.save();c.translate(a.x,a.y);c.rotate(-.18);
      const reach=r*(.13+1.11*Math.sin(u*Math.PI*.5)),gap=r*(.013+.99*open);
      const shadow=c.createRadialGradient(0,0,.02,0,0,1);
      shadow.addColorStop(0,'#1b111c');shadow.addColorStop(.79,'#251725');shadow.addColorStop(1,'#2e1d2900');
      c.scale(reach,gap);c.fillStyle=shadow;c.globalAlpha*=Math.min(1,u*10)*(1-open*.84);
      c.fillRect(-1,-1,2,2);c.restore();
      c.translate(a.x,a.y);c.rotate(-.18);
      c.scale(.20+.80*Math.sin(u*Math.PI*.5),.025+.975*open);
      c.rotate(.18);c.translate(-a.x,-a.y);
      c.globalAlpha*=Math.min(1,u*5)*(.42+.58*open);
    }
    c.save();c.clip(mask.jaw);c.translate(a.x,a.y);c.scale(r/100,r/100);c.rotate(-.18);
    outerJaw(c,false,open);outerJaw(c,true,open);c.restore();
    c.save();c.clip(mask.wet);c.translate(a.x,a.y);c.scale(r/100,r/100);
    c.rotate(-.18);c.lineCap='round';gullet(c,age,open);
    dentalArc(c,false,open,age);dentalArc(c,true,open,age);c.restore();
    c.restore();c.save();
    // Refuge tissue surfaces in place. A player can aim for the pale sac
    // during the warning and find it on those same cells when the jaws settle.
    if(paint.rise)c.globalAlpha*=open;
    c.save();c.clip(mask.wet);
    for(const [i,p] of pockets.entries()){
      // The raised rim sits on the unsafe side of the last breathable cell.
      const root=c.createRadialGradient(p.x,p.y,p.r*.94,p.x,p.y,p.r*1.32);
      root.addColorStop(0,'#a87571');root.addColorStop(.36,'#7c5057');root.addColorStop(.63,'#502c3c');root.addColorStop(1,'#502c3c00');
      c.fillStyle=root;c.fillRect(p.x-p.r*1.35,p.y-p.r*1.35,p.r*2.7,p.r*2.7);
      c.save();c.translate(p.x,p.y);c.rotate(i*.74-.56);
      for(let j=0;j<4;j++){
        c.rotate(1.54);c.beginPath();c.moveTo(p.r*.96,-p.r*.13);
        c.quadraticCurveTo(p.r*1.11,0,p.r*1.33,p.r*.09);stroke(c,'#a56b6a',Math.max(1,p.r*.037));
      }c.restore();
    }
    c.restore();
    c.save();c.clip(mask.air);c.fillStyle='#a48b79';c.fillRect(a.x-r,a.y-r,2*r,2*r);
    for(const [i,p] of pockets.entries()){
      c.save();c.beginPath();c.arc(p.x,p.y,p.r+grid.cell*.72,0,Math.PI*2);c.clip();breathingFold(c,p,age,i);c.restore();
    }
    c.restore();
    if(s.dais>0){
      c.save();c.clip(mask.tongue);c.translate(a.x,a.y);c.scale(s.dais/32,s.dais/32);c.rotate(-.18);
      c.fillStyle='#ab6a69';c.fillRect(-45,-45,90,90);
      for(let i=-3;i<=3;i++)for(let j=-3;j<=3;j++){
        const px=i*8+(j%2)*3,py=j*8+1.4*Math.sin(i+j);
        oval(c,px,py,1.4,2.1,.28,'#92595d');oval(c,px-.3,py-.65,.8,.85,0,'#c68778');
      }
      c.beginPath();c.moveTo(1,-34);c.bezierCurveTo(-7,-14,4,5,-2,34);stroke(c,'#94535d',1.8);c.restore();
    }
    c.restore();
  }
}
