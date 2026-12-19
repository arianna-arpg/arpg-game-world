import type { CourtMaterial, RiftArt } from '../../data/worldMoments';
import type { EffectVoiceFlash } from './effectVoice';

type Ink = CanvasRenderingContext2D;
const TAU = Math.PI * 2;
const clamp = (v: number) => Math.min(1, Math.max(0, v));
function smooth(v: number): number { const n = clamp(v); return n*n*(3-2*n); }

function oval(c: Ink, x: number, y: number, rx: number, ry: number, fill: string): void {
  c.fillStyle = fill;
  c.beginPath(); c.ellipse(x, y, rx, ry, 0, 0, TAU); c.fill();
}

// Each petal has a scorched lip and a separate hot fold. The silhouette changes
// with the opening rather than scaling a finished rosette up from a point.
function petal(c: Ink, length: number, width: number, heat: number): void {
  c.beginPath(); c.moveTo(0, 0);
  c.bezierCurveTo(-width*.65, -length*.17, -width, -length*.66, -width*.37, -length*.95);
  c.quadraticCurveTo(-width*.04, -length*.82, width*.24, -length*1.04);
  c.bezierCurveTo(width, -length*.75, width*.75, -length*.22, 0, 0);
  const shade = c.createLinearGradient(0, 0, 0, -length);
  shade.addColorStop(0,'#53242f'); shade.addColorStop(.62,heat>.5?'#d75a57':'#9f404b'); shade.addColorStop(1,'#422836');
  c.fillStyle = shade; c.fill();
  c.strokeStyle = '#ffd28b'; c.lineWidth = 1.25;
  c.beginPath(); c.moveTo(0,-length*.18); c.quadraticCurveTo(-width*.48,-length*.51,-width*.27,-length*.82); c.stroke();
}

function ice(c: Ink, length: number, width: number): void {
  c.beginPath(); c.moveTo(-width*.42,0); c.lineTo(-width,-length*.45);
  c.lineTo(width*.13,-length); c.lineTo(width*.72,-length*.36); c.lineTo(width*.35,0); c.closePath();
  c.fillStyle='#497eac'; c.fill();
  c.beginPath(); c.moveTo(-width,-length*.45); c.lineTo(width*.13,-length);
  c.lineTo(-width*.16,-length*.34); c.lineTo(width*.35,0); c.closePath(); c.fillStyle='#c3f0fa'; c.fill();
}

function fang(c: Ink, length: number, width: number): void {
  c.beginPath(); c.moveTo(-width,0); c.quadraticCurveTo(-width*.8,-length*.65,width*.32,-length);
  c.quadraticCurveTo(width*.12,-length*.48,width,0); c.closePath();
  c.fillStyle='#ccb599'; c.fill(); c.strokeStyle='#603d50'; c.lineWidth=.8; c.stroke();
  c.beginPath(); c.moveTo(-width*.58,-1); c.quadraticCurveTo(-width*.6,-length*.41,width*.12,-length*.76);
  c.strokeStyle='#fff0c9'; c.stroke();
}

// The contact path is fixed in space. Only its current and fork breathe.
function bridge(c: Ink, x: number, y: number, span: number, surge: number): void {
  c.beginPath(); c.moveTo(x,y); c.lineTo(x+span*.24,y-span*.105);
  c.lineTo(x+span*.43,y+span*.04); c.lineTo(x+span*.51,y-span*.09); c.lineTo(x+span*.73,y+span*.012); c.lineTo(x+span,y);
  c.strokeStyle='rgba(65,131,220,.74)'; c.lineWidth=4.2; c.stroke();
  c.strokeStyle='#e5faff'; c.lineWidth=.8+surge*.95; c.stroke();
  c.beginPath(); c.moveTo(x+span*.43,y+span*.04);
  c.lineTo(x+span*.46,y+span*.16); c.lineTo(x+span*.59,y+span*(.19+surge*.035)); c.stroke();
}

function contact(c: Ink, x: number, y: number, size: number): void {
  oval(c,x,y+2,size*1.2,size*.65,'#503f4d');
  oval(c,x,y,size,size*.65,'#bb8057');
  oval(c,x-.5,y-1,size*.52,size*.37,'#fff0c2');
}

function threshold(c: Ink, material: CourtMaterial, r: number, age: number): void {
  const rise=smooth(age/.46), sink=smooth((age-.68)/.32), open=rise*(1-.49*sink);
  c.scale(r/90,r/90);
  if(material==='rose'){
    c.scale(1,.74);
    for(let ring=0;ring<2;ring++){
      const count=ring?5:8;
      for(let i=0;i<count;i++){
        c.save(); c.rotate(TAU*(i+.41*ring)/count+.12*open);
        c.translate(0,-(4+ring*2)); petal(c,(ring?17:24)+(ring?15:33)*open,(ring?12:17)*(1+.2*open),1-ring*.3); c.restore();
      }
    }
    oval(c,0,-2,8+4*open,7,'#ea6c4f'); oval(c,-2,-4,4,3,'#ffe2a0');
    for(let i=0;i<7;i++){
      const flight=(age*.93+i*.137)%1;
      oval(c,Math.sin(i*2.4+flight*2)*(12+flight*18),-13-51*flight,1.6*(1-flight)+.1,2.4*(1-flight)+.1,'#ffa977');
    }
  } else if(material==='rime'){
    for(let i=0;i<6;i++){
      c.save(); c.rotate(i*TAU/6+.29); const length=(44+8*Math.cos(i*3.1))*open;
      c.strokeStyle='#78adaf'; c.lineWidth=2.7; c.beginPath(); c.moveTo(0,0); c.lineTo(3,-length*.42); c.lineTo(-2,-length*.72); c.lineTo(0,-length); c.stroke();
      for(let k=0;k<3;k++){
        c.save(); c.translate(k%2?-1:2,-length*(.25+k*.22)); c.rotate((k%2?1:-1)*(.55+.09*i)); ice(c,7+open*(17-k*3),3.8-k*.38); c.restore();
      }
      ice(c,9+open*14,4.2); c.restore();
    }
  } else if(material==='arc'){
    for(const side of [-1,1]){
      c.save(); c.scale(side,1); c.translate(0,2);
      c.beginPath(); c.moveTo(14,7); c.bezierCurveTo(27,16,53,11,59,1);
      c.lineWidth=4; c.strokeStyle='#735241'; c.stroke();
      for(let i=0;i<3;i++){
        const x=26+12*i,y=3-i*4;
        c.fillStyle='#77503f'; c.fillRect(x-2,y-10*open,4,9+10*open); contact(c,x,y-10*open,4.2-i*.3);
      }
      c.restore();
    }
    if(rise>.25){
      c.save(); c.globalAlpha*=smooth((rise-.25)/.45);
      // A raised return arc remains visible above bodies crossing the tear.
      c.beginPath(); c.moveTo(-50,-5-10*open); c.lineTo(-43,-17-12*open);
      c.lineTo(-38,-15-12*open); c.lineTo(-32,-20-15*open);
      c.moveTo(32,-20-15*open); c.lineTo(38,-16-12*open); c.lineTo(47,-19-10*open); c.lineTo(50,-5-10*open);
      c.lineWidth=3.4; c.strokeStyle='#6297cf'; c.stroke();
      c.lineWidth=1.2; c.strokeStyle='#e3faff'; c.stroke();
      bridge(c,-32,-20-15*open,64,.5+.5*Math.sin(age*22)); c.restore();
    }
  } else {
    const jaw=7+18*open;
    c.save(); c.rotate(-.18);
    oval(c,0,0,51*open+4,jaw,'#301d32');
    for(const side of [-1,1]){
      c.save(); c.scale(1,side);
      c.beginPath(); c.moveTo(-54*open,0); c.bezierCurveTo(-28*open,-jaw*1.6,30*open,-jaw*1.25,54*open,0);
      c.bezierCurveTo(24*open,-jaw*.80,-21*open,-jaw*.96,-54*open,0); c.fillStyle='#a74b73'; c.fill();
      for(let i=0;i<7;i++){
        const x=(i-3)*12*open,y=-jaw*(1-(i-3)**2/14);
        c.save(); c.translate(x,y); c.rotate(Math.PI+(i-3)*.075); fang(c,4+open*(8+(i%3)*2),3.3); c.restore();
      }
      c.restore();
    }
    c.restore();
  }
}

function recoil(c: Ink, material: CourtMaterial, r: number, age: number): void {
  // The same linear travel used by updateVeilCollapse. Limit decorative density
  // on a cataclysm and let the remaining facets merge only at the very end.
  const edge=r*(1-age), count=Math.min(30,Math.max(12,Math.round(TAU*r/37)));
  const spacing=Math.min(39,TAU*edge/count), curl=smooth(age/.5);
  for(let i=0;i<count;i++){
    c.save(); c.rotate(i*TAU/count+.21); c.translate(0,-edge);
    const size=spacing*(.82+.13*Math.sin(i*2.3));
    if(material==='rose'){
      c.rotate(Math.PI+.35+.5*curl);petal(c,size*.70,size*.30,.7);
      oval(c,-size*.13,-size*.75,1.3,1.9,'#ffc090');
    }else if(material==='rime'){
      c.rotate(Math.PI+.25*Math.sin(i));ice(c,size*(.55+.24*Math.cos(i*1.4)),size*.22);
      c.translate(size*.22,0);c.rotate(-.52);ice(c,size*.38,size*.1);
    }else if(material==='arc'){
      contact(c,-spacing*.32,0,Math.min(3.8,size*.15));contact(c,spacing*.32,0,Math.min(3.8,size*.15));
      c.globalAlpha*=.32+.68*(.5+.5*Math.cos(i*1.8+age*11));
      bridge(c,-spacing*.32,0,spacing*.64,.4);
    }else{
      c.beginPath();c.moveTo(-spacing*.54,0);c.quadraticCurveTo(0,-size*.28,spacing*.56,0);
      c.strokeStyle='#9c4d71';c.lineWidth=Math.min(5,size*.24);c.stroke();
      c.rotate(Math.PI+.13*Math.sin(i));fang(c,size*.70,size*.20);
    }
    c.restore();
  }
}

function rift(c: Ink, motif: 'cutThreads'|'tarnish'|'echo', age: number): void {
  const open=smooth(age/.48);
  if(motif==='cutThreads'){
    const cut=smooth((age-.28)/.56);
    for(let i=0;i<7;i++){
      c.save();c.rotate(i*TAU/7+.25);
      const tip=1-cut;
      c.beginPath(); c.moveTo(3+cut*10,0);c.bezierCurveTo(16,-7-6*cut,23,18+7*cut,24+tip*21,9+cut*9);
      c.strokeStyle='#583c69';c.lineWidth=4.6;c.stroke();c.strokeStyle='#c195ce';c.lineWidth=1.4;c.stroke();
      const end=24+tip*21;
      c.beginPath(); c.moveTo(end,9+cut*9); c.quadraticCurveTo(end+3,6+cut*13,end+2,5+cut*15);
      c.moveTo(end-2,10+cut*9); c.lineTo(end+1,12+cut*12); c.strokeStyle='#d9b7d8'; c.lineWidth=1.1; c.stroke();
      oval(c,9+tip*18,3+tip*1.5,1.2,1.6,'#ffdef2');
      c.beginPath();c.moveTo(46+cut*5,9+cut*2);c.quadraticCurveTo(52,7,57+open*4,11);c.strokeStyle='#846880';c.stroke();
      c.restore();
    }
  }else if(motif==='tarnish'){
    // Silvering spreads under the mirror's beveled edge, consuming its highlight.
    c.rotate(-.21);c.scale(.87,.72);
    c.beginPath();c.moveTo(-28,-36);c.lineTo(19,-43);c.lineTo(40,-18);c.lineTo(32,34);c.lineTo(-16,43);c.lineTo(-40,18);c.closePath();
    const glass=c.createLinearGradient(-34,-32,35,37);glass.addColorStop(0,'#7a859d');glass.addColorStop(.44,'#cedce2');glass.addColorStop(.49,'#63778c');glass.addColorStop(1,'#333d51');
    c.fillStyle=glass;c.fill();c.strokeStyle='#c5ced2';c.lineWidth=2;c.stroke();c.save();c.clip();
    const front=-55+105*smooth((age-.09)/.80);
    const mist=c.createLinearGradient(front-28,-12,front+10,-23);
    mist.addColorStop(0,'#585f70'); mist.addColorStop(.58,'rgba(124,135,146,.95)');
    mist.addColorStop(.84,'rgba(185,197,202,.64)'); mist.addColorStop(1,'rgba(178,197,206,0)');
    c.fillStyle=mist; c.fillRect(-44,-46,90,94);
    // Hairline silver corrosion branches off the advancing tarnish front.
    for(let i=0;i<8;i++){
      const y=-35+i*10, x=front+y*.28-11;
      c.beginPath(); c.moveTo(x-14,y+3); c.lineTo(x-6,y+1); c.lineTo(x-3,y-3); c.lineTo(x+2,y-4);
      c.moveTo(x-6,y+1); c.lineTo(x-3,y+3); c.strokeStyle='rgba(216,227,225,.52)'; c.lineWidth=.95; c.stroke();
    }
    c.strokeStyle='rgba(235,243,236,.58)'; c.lineWidth=1.4;
    c.beginPath(); c.moveTo(-25,-31); c.lineTo(17,-38); c.lineTo(35,-17); c.stroke();
    c.restore();
  }else{
    for(let i=0;i<6;i++){
      const a=TAU*i/6+.18,turn=smooth((age-.32)/.68);
      c.save();c.translate(Math.cos(a)*(29+open*14),Math.sin(a)*(19+open*9)-8);
      c.rotate(.35*Math.cos(a)+turn*.48);c.scale(.16+.84*Math.sin(Math.PI*(.08+.92*age)),1);
      c.beginPath();c.moveTo(-6,8);c.lineTo(-8,-11);c.lineTo(1,-24);c.lineTo(9,-9);c.lineTo(6,12);c.lineTo(-1,17);c.closePath();
      c.fillStyle='#596d88';c.fill();c.strokeStyle='#d5e6f3';c.lineWidth=1.7;c.stroke();
      c.beginPath();c.moveTo(-7,3);c.lineTo(8,-11);c.lineTo(8,-6);c.lineTo(-6,8);c.fillStyle='#e2eef3';c.fill();c.restore();
    }
  }
}

export function drawRiftArt(c: Ink, flash: EffectVoiceFlash, age: number, art: RiftArt): void {
  if(flash.radius<=0 || age<=0 || age>=1)return;
  c.save();c.translate(flash.pos.x,flash.pos.y);c.lineCap='round';c.lineJoin='round';
  c.globalAlpha*=smooth(age/.14)*smooth((1-age)/(art.kind==='court'&&art.motion==='recoil'?.13:.26));
  if(art.kind==='court'){
    if(art.motion==='threshold')threshold(c,art.material,flash.radius,age);
    else recoil(c,art.material,flash.radius,age);
  }else{
    c.scale(flash.radius/62,flash.radius/62);rift(c,art.motif,age);
  }
  c.restore();
}
