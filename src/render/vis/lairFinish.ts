import type { LairFinish } from '../../data/lairFinish';
import type { EffectVoiceFlash } from './effectVoice';
import { ease, oval, panel, thread } from './odysseyBrush';

type Ink = CanvasRenderingContext2D;
const tau = 2 * Math.PI;
const phase = (t: number, start: number, end: number) => ease((t-start)/(end-start));

function stroke(c: Ink, points: number[], color: string, width: number) {
  c.beginPath();
  c.moveTo(points[0],points[1]);
  for (let i=2; i<points.length; i+=2) c.lineTo(points[i],points[i+1]);
  c.strokeStyle=color; c.lineWidth=width; c.stroke();
}

function feedingLeaves(c: Ink,t: number) {
  for (let j=0;j<6;j++) {
    const u=phase(t,.08+j*.035,.68+j*.035), a=j*tau/6+.25, reach=25-13*u;
    c.save(); c.scale(1,.62); c.rotate(a);
    const lift=-6*Math.sin(u*Math.PI);
    thread(c,0,0,8,lift,reach,0,'#533f2c',2);
    c.beginPath(); c.moveTo(2,0); c.bezierCurveTo(10,-10,reach*.86,-8+lift,reach,lift);
    c.bezierCurveTo(reach-3,6,11,11-6*u,2,0); c.fillStyle=j%2?'#658044':'#435f37'; c.fill();
    thread(c,3,0,12,-u*7,reach-2,lift,j%2?'#b0b86c':'#91a75e',1.5);
    stroke(c,[10,0,13,3,16,4],'#95a367',1); c.restore();
  }
}

function cairn(c: Ink,t: number) {
  const stones=[[-13,4,12,5,-.15],[8,5,13,5,.14],[0,-3,14,6,.07],[-3,-11,11,5,-.12],[1,-18,8,4,.14]];
  for (const [i,[x,y,w,h,a]] of stones.entries()) {
    const u=phase(t,.08+(4-i)*.068,.50+(4-i)*.078),side=i%2?-1:1;
    c.save(); c.translate(x+side*i*3.1*u,y+(4-y)*u*.86-3*Math.sin(u*Math.PI)); c.rotate(a+side*u*.39);
    panel(c,[-w,0,-w*.65,-h,w*.35,-h*1.2,w,-1,w*.65,h,-w*.5,h],i%2?'#7b7465':'#676657','#403e38');
    stroke(c,[-w*.76,-1,-w*.52,-h*.7,w*.35,-h*.88],'#b7a98c',1.5); c.restore();
  }
  for(let j=0;j<8;j++){
    const u=phase(t,.27+j*.035,.66+j*.033);c.save();c.globalAlpha*=Math.sin(u*Math.PI)*.46;
    oval(c,(j-3.5)*(3+5*u),7-6*Math.sin(u*Math.PI),2+u*3,1.4+u,'#c3ac88');c.restore();
  }
}

function lantern(c: Ink,t: number) {
  const swing=phase(t,.05,.70), glow=1-phase(t,.20,.65);
  c.save(); c.translate(-10,6); c.rotate(-.42+.61*swing+.17*Math.sin(swing*Math.PI*2)*(1-swing));
  thread(c,0,0,-2,-15,3,-23,'#554a3c',3);
  thread(c,3,-23,10,-34,15,-23,'#a4946e',2.3);
  panel(c,[9,-21,12,-24,18,-24,22,-20,21,-10,11,-10],'#373e40','#222a2a');
  panel(c,[12,-20,19,-20,18,-12,13,-12],glow>.3?'#977b50':'#625e52','#847762',.8);
  if(glow>0)oval(c,15.5,-15,2.7*glow,4*glow,'#ffe49e');
  stroke(c,[10,-21,21,-21,23,-19],'#c1aa83',1.5);
  const smoke=phase(t,.40,.91);
  c.globalAlpha*=Math.sin(smoke*Math.PI)*.85;
  thread(c,15,-23,8-5*smoke,-27-8*smoke,17,-27-20*smoke,'#c7c9ba',2);c.restore();
}

function toothCord(c: Ink,t: number) {
  for(const side of [-1,1]){
    const u=phase(t,.12,.77);
    c.save();c.scale(side,1);
    thread(c,27,0,15,-9+13*u,2+8*u,-10+22*u,'#523b2c',3);
    thread(c,27,-1,15,-10+13*u,2+8*u,-11+22*u,'#c49157',1);
    for(let j=0;j<3;j++){
      const fall=phase(t,.17+j*.07,.66+j*.06);
      c.save();c.translate(6+j*7+(2-j)*4*fall,-7+j*1.3+fall*(13-j*3));c.rotate(.24+(.75-j*.3)*fall);
      panel(c,[-2,-1,3,-1,2,4,-2,8,-1,3],'#e2cc9e','#755b3c',.85);
      oval(c,0,0,2.5,1.4,'#956e40');c.restore();
    }
    c.restore();
  }
}

function riverFlowers(c: Ink,t: number) {
  for(let j=0;j<5;j++){
    const u=phase(t,.04+j*.05,.72+j*.04),a=j*2.40+.33*u;
    const x=Math.cos(a)*(5+25*u),y=Math.sin(a)*(4+13*u);
    c.save();c.translate(x,y);
    thread(c,-8,2,-2,5,6,3,'#88c9c8',1.4);
    c.rotate(a+u*.6);oval(c,-3,1,5,2,'#688a68',-.42);
    for(let k=0;k<4;k++){c.rotate(tau/4);oval(c,3,0,3,1.8,'#ede4c7');}
    oval(c,0,0,1.6,1.4,'#e1b55e');c.restore();
  }
}

function reedWake(c: Ink,t: number) {
  const calm=phase(t,.12,.88);
  for (const side of [-1,1]) {
    c.save();c.scale(side,1);
    for(let j=0;j<3;j++){
      const u=phase(t,.05+j*.075,.65+j*.075),base=10+j*6,y=4+j%2*3,tip=base-10+13*u;
      thread(c,base,y,base-4,-7,tip,y-9-12*u,'#434d32',2.5);
      thread(c,base,y,base-1,-2,base+6,-6-6*u,'#98a469',1.5);
      oval(c,tip,y-10-12*u,1.9,4.2,'#b5a16c',-.5+.6*u);
    }
    c.globalAlpha*=1-calm;
    for(let j=0;j<3;j++)thread(c,2,4+j*3,9+8*calm,9+j,20+6*calm,2+j*2,'#aac1a1',1.6);
    c.restore();
  }
}

function snuffedWick(c: Ink,t: number) {
  const burn=1-phase(t,.12,.61);
  panel(c,[-9,3,-5,-2,-1,-1,5,-3,9,3,4,6,-6,6],'#594a44','#4c413b');
  stroke(c,[-2,3,1,-2,-2,-6],'#443a37',3);
  if(burn>0){
    c.save();c.translate(-2,-5);c.scale(.45+.55*burn,burn);
    panel(c,[-4,0,-5,-7,-2,-12,1,-22,4,-12,5,-5,2,0],'#e8944c','#d77f4a');
    oval(c,0,-5,2,4,'#ffe7a5');c.restore();
  }
  const rise=phase(t,.31,.96);
  c.save();c.globalAlpha*=Math.sin(rise*Math.PI);
  for(const side of [-1,1]){
    c.beginPath();c.moveTo(-2,-6);c.bezierCurveTo(15*side,-11,-16*side,-15-rise*8,side*(4+rise*6),-12-25*rise);
    c.strokeStyle=side<0?'#cfdfdc':'#96bcca';c.lineWidth=2.4;c.stroke();
  }c.restore();
}

function groundLightning(c: Ink,t: number) {
  for(let j=0;j<3;j++){
    const x=(j-1)*17,u=phase(t,.06+j*.09,.58+j*.09);
    const pts=[[x,-23+(j%2)*-9],[x-4,-15],[x+3,-14],[x*.4,-4],[0,3]];
    const head=u*(pts.length-1),k=Math.min(3,Math.floor(head)),v=head-k;
    const tail=[pts[k][0]*(1-v)+pts[k+1][0]*v,pts[k][1]*(1-v)+pts[k+1][1]*v,...pts.slice(k+1).flat()];
    stroke(c,tail,'#706c9a',3.7);stroke(c,tail,'#d6deff',1.45);
  }
  const u=phase(t,.45,.97);c.save();c.globalAlpha*=Math.sin(u*Math.PI);
  for(let j=0;j<5;j++){const a=j*tau/5;stroke(c,[0,3,6*Math.cos(a),3+3*Math.sin(a),13*u*Math.cos(a+.2),3+7*u*Math.sin(a+.2)],'#ccbfff',1.6);}
  c.restore();
}

function thaw(c: Ink,t: number) {
  for(let j=0;j<7;j++){
    const u=phase(t,.06+j*.045,.39+j*.04),v=phase(t,.39+j*.04,.77+j*.026);
    const x=(j-3)*4.8,y=-19+3*Math.abs(j-3)+15*u,depth=14-2*Math.abs(j-3);
    if(v<1){
      c.save();c.globalAlpha*=1-v;panel(c,[x-2.8,y,x+2.8,y-2,x+1,y+depth],j%2?'#add7e3':'#d9eff3','#7199ad',.8);c.restore();
    }
    if(v>0)for(const side of [-1,1]){
      const xx=x+side*v*(4+j%3*2),yy=y+depth-5*Math.sin(v*Math.PI)+3*v;
      panel(c,[xx-2,yy,xx+1,yy-2.2,xx+2.8,yy+1],'#c2e1e9','#7597a3',.6);
    }
  }
}

function unwindHex(c: Ink,t: number) {
  for(let j=0;j<3;j++){
    const u=phase(t,.06+j*.085,.68+j*.085);
    c.save();c.rotate(j*tau/3-.4);
    const x=4+12*u;
    c.beginPath();c.moveTo(-8,-2);c.bezierCurveTo(-6,-18,x+11,-20,x+8,-7);
    c.bezierCurveTo(x+6,1,x-2,5,x-8,4+9*u);
    c.strokeStyle='#574731';c.lineWidth=3.6;c.stroke();c.strokeStyle='#b08b59';c.lineWidth=1.3;c.stroke();
    stroke(c,[x+8,-8,x+13,-13,x+12,-16],'#ad925c',1.6);c.restore();
    const drop=phase(t,.25+j*.07,.73+j*.06);
    oval(c,(j-1)*(10+7*drop),-8+j*2+17*drop,2.8,2.5,'#94637d');
    oval(c,(j-1)*(10+7*drop)-.6,-8.7+j*2+17*drop,.9,.7,'#ddafb7');
  }
}

function hornFurrows(c: Ink,t: number) {
  for(const side of [-1,1]){
    const u=phase(t,.05,.72);c.save();c.scale(side,1);
    c.beginPath();c.moveTo(3,-11);c.quadraticCurveTo(6+8*u,-9,6+19*u,-6+16*u);
    c.quadraticCurveTo(9+10*u,-3,3,-8);c.closePath();c.fillStyle='#64503d';c.fill();
    thread(c,3,-11,7+8*u,-11,6+19*u,-7+16*u,'#d9b282',2.3);
    for(let j=0;j<4;j++){const v=phase(t,.09+j*.08,.5+j*.08);
      oval(c,8+4*j+5*v,-7+3*j-4*Math.sin(v*Math.PI)+3*v,2.7-j*.3,1.5,'#aa865d',j*.4);}
    c.restore();
  }
}

function emberCoil(c: Ink,t: number) {
  for(let j=18;j>=0;j--){
    const a=j*.37,rad=6+j*.91,cool=phase(t,.05+j*.025,.43+j*.021);
    const x=rad*Math.cos(a),y=.52*rad*Math.sin(a);
    c.save();c.translate(x,y);c.rotate(Math.atan2(.52*Math.cos(a),-Math.sin(a)));
    panel(c,[-4,-3,1,-4.2,5,-2,4,3,0,4,-5,2],'#5f4840','#493c36',1);
    c.globalAlpha*=1-cool;stroke(c,[-3,-2,1,-3,4,-1],'#ffac58',2);c.restore();
  }
}

function slackWeb(c: Ink,t: number) {
  const arms=7;
  for(let j=0;j<arms;j++){
    const a=j*tau/arms+.15, b=a+tau/arms, u=phase(t,.12+j*.052,.60+j*.046);
    const x=Math.cos(a)*32,y=Math.sin(a)*20-3;
    const looseX=x*(.04+.73*u), looseY=y*(.04+.73*u)+8*Math.sin(u*Math.PI);
    thread(c,x,y,(x+looseX)/2,(y+looseY)/2+7*u,looseX,looseY,'#e7e5d6',1.5);
    for(const radius of [.46,.75]){
      // Two arcs are joined under tension, then their free ends recoil toward
      // opposite spokes. The anchor points never wander across the floor.
      const ax=x*radius,ay=y*radius,bx=Math.cos(b)*32*radius,by=(Math.sin(b)*20-3)*radius;
      const mx=(ax+bx)/2,my=(ay+by)/2+2;
      for(const [sx,sy] of [[ax,ay],[bx,by]]){
        const endX=mx+(sx-mx)*u*.9,endY=my+(sy-my)*u+4*Math.sin(u*Math.PI);
        thread(c,sx,sy,(sx+endX)/2,(sy+endY)/2+1+4*u,endX,endY,'#c3c4b6',1.1);
      }
    }
  }
}

function bankWing(c: Ink,t: number) {
  const u=phase(t,.09,.82);
  c.save(); c.rotate(-.19+.27*u);
  const root=[-18,6], elbow=[-10+5*u,-20+12*u];
  const digits=[[0,-25],[14,-20],[27,-6],[25,7]].map(([x,y])=>[x*(1-.52*u),y*(1-.60*u)+5*u]);
  // The leading spar carries the hand. The scallops stay sewn to the same
  // fingers as the fan folds, like the dragon's ribbed flight membrane.
  for(let j=0;j<digits.length-1;j++){
    const [ax,ay]=digits[j],[bx,by]=digits[j+1],cx=(ax+bx)/2-4,cy=(ay+by)/2+6;
    c.beginPath();c.moveTo(elbow[0],elbow[1]);c.quadraticCurveTo((ax+elbow[0])/2,ay-1,ax,ay);
    c.quadraticCurveTo(cx,cy,bx,by);c.lineTo(elbow[0],elbow[1]);c.closePath();
    c.fillStyle=j%2?'#8b5846':'#755043';c.fill();c.strokeStyle='#523b34';c.lineWidth=1;c.stroke();
    thread(c,elbow[0],elbow[1],(elbow[0]+bx)/2,by-3,bx,by,'#bc865e',1.9);
    c.save();c.globalAlpha*=1-phase(t,.13+j*.13,.47+j*.13);
    thread(c,elbow[0]+1,elbow[1],(elbow[0]+bx)/2,by-3,bx,by,'#ffba74',1.35);c.restore();
  }
  c.beginPath();c.moveTo(root[0],root[1]);c.quadraticCurveTo(-20,-8,elbow[0],elbow[1]);c.lineTo(digits[3][0],digits[3][1]);
  c.quadraticCurveTo(6,2,root[0],root[1]);c.fillStyle='#765342';c.fill();c.strokeStyle='#634435';c.stroke();
  thread(c,root[0],root[1],-19,-7,elbow[0],elbow[1],'#c5966e',2.5);
  c.restore();
}

function soundFluke(c: Ink,t: number) {
  const sink=phase(t,.12,.68);
  c.save();c.translate(0,3);c.scale(1-.28*sink,1-.97*sink);
  c.beginPath();c.moveTo(0,-2);c.bezierCurveTo(-5,-12,-14,-16,-25,-14);c.quadraticCurveTo(-19,-2,-4,2);
  c.lineTo(0,7);c.lineTo(4,2);c.quadraticCurveTo(19,-2,24,-14);c.quadraticCurveTo(10,-17,0,-2);
  c.fillStyle='#526e7c';c.fill();c.strokeStyle='#9bb7bd';c.lineWidth=1.4;c.stroke();c.restore();
  for(let j=0;j<6;j++){
    const v=phase(t,.28+j*.058,.68+j*.05);c.save();c.globalAlpha*=Math.sin(v*Math.PI);
    const x=(j-2.5)*5+2*Math.sin(j+v*3),y=3-20*v+(j%2)*3;
    c.beginPath();c.ellipse(x,y,2.2+j%3,2+j%2,0,0,tau);c.strokeStyle='#c4e4e4';c.lineWidth=1.3;c.stroke();
    oval(c,x-1,y-1,.9,.7,'#e9ffff');c.restore();
  }
  c.save();c.globalAlpha*=Math.sin(sink*Math.PI);thread(c,-24,3,-4,10,22,3,'#83b5c1',2);c.restore();
}

function darkGeode(c: Ink,t: number) {
  const close=phase(t,.17,.78);
  c.save();c.translate(0,-7);
  // A cut face of banded agate and its crystal lining. Keep the prism's
  // three spectral bands legible outside the immediate loot footprint.
  const inside=[-19,-2,-11,-11,2,-13,17,-8,21,0,12,7,-6,8,-17,4];
  c.save();c.scale(1,.94-.57*close);
  panel(c,inside,'#73667e','#514756',1.8);
  c.scale(.84,.76);panel(c,inside,'#bca9b5','#c2aeb1',1.2);
  c.scale(.87,.77);panel(c,inside,'#57586e','#817591',1.2);
  c.restore();
  for(let j=0;j<3;j++){
    const y=-30+j*9;
    c.save();c.globalAlpha*=.88*(1-close);
    panel(c,[-2,-3,-6,-6,-37+26*close,y-3,-42+29*close,y+2],['#f3a07e','#a9e2f3','#ccabea'][j],'transparent');
    c.restore();
  }
  for(let j=0;j<5;j++){
    const x=(j-2)*6.2,h=8+8*(1-Math.abs(j-2)/3),v=phase(t,.25+j*.09,.58+j*.09);
    c.save();c.translate(x,4-2*Math.abs(j-2));c.rotate((j-2)*.30);c.scale(1,1-.5*close);
    panel(c,[-3.4,0,-3.8,-h+4,0,-h,3.5,-h+4,4,0],'#707681','#54515c');
    c.globalAlpha*=1-v;
    panel(c,[-2.5,0,-2.8,-h+4,0,-h,1,-2],['#edb8d1','#c4c1ec','#d7eeff','#ceeedc','#ffdfa6'][j],'transparent');c.restore();
  }
  c.restore();
}

const paint: Record<LairFinish,(c:Ink,t:number)=>void> = {
  foldLeaves:feedingLeaves, cairnStones:cairn, watchLantern:lantern, mootCord:toothCord,
  springPetals:riverFlowers, wallowReeds:reedWake, wickSnuff:snuffedWick, groundedFork:groundLightning,
  beardThaw:thaw, unhex:unwindHex, mazeHorns:hornFurrows, coolCoil:emberCoil,
  looseSilk:slackWeb, bankedWing:bankWing, sounding:soundFluke, extinction:darkGeode,
};

export function paintLairFinish(c: Ink,f: EffectVoiceFlash,t: number,form: LairFinish) {
  const scale=Math.max(.86,Math.min(1.55,.70+f.radius*.022));
  c.save();c.translate(f.pos.x,f.pos.y);c.scale(scale,scale);
  c.lineCap='round';c.lineJoin='round';
  c.globalAlpha*=phase(t,0,.13)*(1-phase(t,.73,1));
  paint[form](c,t);
  c.restore();
}
