import type { BossDefeatForm } from '../../data/bossDefeatArt';
import type { EffectVoiceFlash } from './effectVoice';
import { ease, oval, panel, thread } from './odysseyBrush';
import { local, rod, type Brush } from './vocationBrush';

const stage = (t: number, start: number, end: number) => ease((t - start) / (end - start));
const iron = '#34303d', salt = '#e3f4e2', coal = '#463b40', hot = '#ffc384';
type Paint = (c: Brush, t: number) => void;

const sunderRest: Paint = (c, t) => {
  const close = stage(t, .14, .80);
  // One continuous fissure. The banks share a fault line; only the damaged
  // soil and stones are opaque, so the original ground shows through the lips.
  const points = [[-34,3],[-26,2],[-21,-2],[-13,1],[-7,-2],[1,-1],[7,2],[14,0],[19,-4],[26,-3],[33,-6]];
  local(c, 0, -2, -.14, () => {
    const gap = (i:number) => (.3 + 3.8*(1-close)) * Math.sin(Math.PI*i/(points.length-1));
    c.beginPath();
    points.forEach(([x,y],i) => { if (i===0) c.moveTo(x,y); else c.lineTo(x,y-gap(i)); });
    for(let i=points.length-1;i>=0;i--) c.lineTo(points[i][0],points[i][1]+gap(i));
    c.closePath();c.fillStyle='rgba(39,29,29,.93)';c.fill();
    for(const side of [-1,1]){
      for(let i=1;i<points.length-1;i++){
        const [x,y]=points[i], next=points[i+1], lip=y+gap(i)*side, spread=2.4+(i*7%5)*.7;
        const soil=c.createRadialGradient(x,lip,0,x,lip,spread*1.7);
        soil.addColorStop(0,'rgba(139,114,79,.78)');soil.addColorStop(1,'rgba(100,83,58,0)');
        c.fillStyle=soil;c.beginPath();c.ellipse(x,lip,spread*1.7,spread,0,0,Math.PI*2);c.fill();
        thread(c,x,lip,(x+next[0])*.5,lip+.4*side,next[0],next[1]+gap(i+1)*side,
          side===1?'#977f59':'#78664e',1.15);
        const ridge=lip+side*(1.8+i%3);
        panel(c,[x-2,ridge,x-.7,ridge-1.3,x+1.8,ridge-1,x+2.8,ridge+.6,x,ridge+1.2],
          i%3?'#908064':'#776c58','#655a49',.5);
      }
    }
    for(let i=1;i<points.length-2;i+=2){
      const [x,y]=points[i],s=i%4===1?1:-1,u=stage(t,.31+i*.025,.69+i*.024);
      if(!u)continue;
      c.save();c.globalAlpha*=u;
      thread(c,x-2,y+s*4,x+2,y+s*3,x+4*u,y-s*2*u,'#b3a579',1.05);
      thread(c,x+2,y+s*2,x+5,y+s*2,x+7*u,y+.6,'#99966b',.75);
      const bud=stage(t,.57+i*.014,.84+i*.009);
      if(bud>0)oval(c,x+4*u+bud,y-s*(2*u+.5),1.8*bud,.8*bud,'#a4b97e',-.65*s);
      c.restore();
    }
  });
};

const quenchedCaldera: Paint = (c,t) => {
  const cool=stage(t,.18,.84);
  local(c,0,0,-.12,()=>{
    // The inner lava is seen through an irregular basalt lip. Overlapping crust
    // grows in from both banks until the glowing channel has only hairline cracks.
    panel(c,[-34,4,-28,-2,-18,-2,-12,-7,-4,-4,4,-10,13,-7,24,-14,33,-11,29,-2,20,2,9,2,-4,10,-15,7,-26,12], '#685053',coal);
    c.save();c.globalAlpha*=1-cool;
    panel(c,[-30,6,-21,0,-12,2,-3,-4,6,-3,18,-8,28,-8,21,-3,8,0,-3,4,-15,4,-25,8], '#d57243','#ffb66f',.8);
    thread(c,-24,4,-20,1,-13,3,'#ffde93',1.4);thread(c,6,-2,17,-4,23,-7,'#ffdb96',1.2);c.restore();
    for(let i=0;i<6;i++){
      const x=-27+i*10,y=4-i*1.8+(i%2)*2;
      const crust=stage(t,.09+i*.07,.56+i*.06);
      for(const s of [-1,1]){
        const lip=s*(4.8-2.4*crust);
        panel(c,[x-5,y+lip,x-3,y+lip-2*s,x+.5,y+lip-.6*s,x+5,y+lip-2.2*s,x+3,y+lip+2*s,x-3,y+lip+2.8*s],
          s<0?'#786464':'#4e4245','#55474a',.55);
      }
      local(c,x,y,0,()=>{
        thread(c,-4,1,0,-1,6,-1,hot,2.6*(1-crust)+.1);
        panel(c,[-5,-1,-1,-4,4,-3,5,0,0,2,-5,2].map((v,j)=>v*(j%2?.44+.56*crust:.28+.72*crust)),
          '#5e5455','#322f35',.85);
      });
    }
    for(let i=0;i<7;i++){
      const u=stage(t,.08+(i%4)*.08,.69+(i%3)*.1),x=(i%2?13:-16)+Math.sin(i*2+u*4)*3;
      c.save();c.globalAlpha*=.64*Math.sin(u*Math.PI);
      thread(c,x,-2-u*7,x-4,-8-u*11,x+4*u,-10-u*(12+i%4),'#dacabe',1.1+1.7*u);
      oval(c,x+4*u,-10-u*(12+i%4),1+u*2,1.4+u*2.7,'#dccac1');c.restore();
    }
    c.save();c.globalAlpha*=1-cool;thread(c,-10,1,-4,-2,0,-3,'#ffd79b',1.2);c.restore();
  });
};

const whiteThaw: Paint = (c,t) => {
  for(let i=0;i<6;i++){
    const x=[-29,-20,-12,0,11,22][i],y=[2,-4,4,-5,0,-3][i],h=[13,20,12,25,16,11][i];
    const slip=stage(t,.12+i*.06,.64+i*.05);
    local(c,x+slip*(i-2)*2,y+3*slip,-.17+slip*(i%2?.83:-.78),()=>{
      c.scale(1,1-.82*slip);
      panel(c,[-5,1,-3,-h*.60,1,-h,4,-h*.44,5,1], '#8fc4d5','#496d83',1);
      panel(c,[1,-h,4,-h*.44,5,1,1,-1], '#d9f4ec','#a7dce5',.7);
      thread(c,-3,-h*.33,-.8,-h*.41,1,-h*.36,'#628fa4',.75);
      thread(c,1,-h*.36,1.5,-h*.27,3,-h*.23,'#628fa4',.7);
    });
    c.save();c.globalAlpha*=slip; thread(c,x-7,y+4,x-1,y+6,x+8+4*slip,y+3,'#b4e2dd',1.2);c.restore();
  }
};

const roseCinders: Paint = (c,t) => {
  const fold=stage(t,.25,.81);
  local(c,0,-7,0,()=>{
    for(let i=0;i<10;i++){
      const a=i*Math.PI/5-.32+Math.sin(i*3.7)*.07, s=.82+(i%3)*.09;
      local(c,0,0,a,()=>{
        c.rotate(fold*(i%2?.34:.18));c.scale(s*(1-.58*fold),s*(1-.52*fold));
        c.beginPath();c.moveTo(-1,1);c.bezierCurveTo(-12,-5,-6,-16,0,-24);
        c.bezierCurveTo(5,-14,11,-12,7,-6);c.quadraticCurveTo(4,-1,-1,1);
        c.fillStyle=i%2?'#a34e60':'#763846';c.fill();c.strokeStyle='#f29b80';c.lineWidth=1.35;c.stroke();
        thread(c,0,-2,3,-10,1,-16,'#e67568',1.1);
      });
    }
    oval(c,0,0,6-3*fold,4-2*fold,fold>.88?coal:hot);
    for(let i=0;i<8;i++){
      const u=stage(t,.15+(i%4)*.08,.72+(i%3)*.09),x=(i-3.5)*3;
      c.save();c.globalAlpha*=Math.sin(u*Math.PI);
      oval(c,x+Math.sin(i+u*3)*4,-4-u*(18+i%4*3),1.2,1.7,'#ffb27d',.4);c.restore();
    }
  });
};

const stillVeil: Paint = (c,t) => {
  const shut=stage(t,.25,.76), sink=stage(t,.72,1);
  for(const s of [-1,1]) {
    c.save();c.scale(s,1);const hem=9*(1-shut)+1, billow=Math.sin(t*7)*1.5;
    c.translate(0,6*sink); const flutter=(1-shut)*Math.sin(t*10+s)*2.8;
    c.beginPath();c.moveTo(26,-26);c.bezierCurveTo(22,-20,hem+billow,-24,hem,-13);
    c.bezierCurveTo(hem+2+flutter,-5,hem-3+flutter,5,hem+1,12);
    c.quadraticCurveTo(hem+4,8,hem+7,11);c.quadraticCurveTo(hem+9,13,hem+11,10);
    c.quadraticCurveTo(21,7,25,12);
    c.quadraticCurveTo(19,-4,26,-26);c.closePath();
    c.fillStyle='rgba(96,146,173,.83)';c.fill();c.strokeStyle='#c6edf4';c.lineWidth=1.25;c.stroke();
    for(let i=0;i<3;i++){const x=hem+(23-hem)*i/3;thread(c,22-i*2,-22,x-2,-9,x+1,8-i,'#a9d2da',.9);}
    for(let j=0;j<5;j++){
      const u=stage(t,.09+(j%3)*.08,.72+j*.04), x=hem+(23-hem)*(j+.3)/5;
      c.save();c.globalAlpha*=Math.sin(Math.PI*u)*.72;
      oval(c,x+Math.sin(u*6+j)*1.6,u*12+7, .75,1.45,'#dfedec',.2*s);c.restore();
    }
    c.restore();
  }
  c.save();c.globalAlpha*=1-shut;
  thread(c,-3,4,5,-3,-2,-9,'#ecfff7',1.6);c.restore();
};

const brokenCircuit: Paint = (c,t) => {
  const draw=stage(t,.15,.70), snap=stage(t,.47,.64),gap=6+draw*12;
  for(const s of [-1,1]){
    c.save();c.scale(s,1);c.translate(gap,-6);c.rotate(draw*.25);
    panel(c,[0,-2,5,-7,12,-7,16,-12,20,-11,15,-2,7,0,5,5,0,4], '#648da2',iron);
    for(let j=0;j<3;j++)rod(c,4+j*3,-6,6+j*3,-2,'#c6d7b9',1.5);
    oval(c,1,0,2.3,2.3,'#d5f7ff');c.restore();
    c.save();c.globalAlpha*=1-snap;
    const end=(gap-1)*snap;
    thread(c,s*gap,-6,s*gap*.64,-10,s*(gap*.47),-4,'#9be0ff',2);
    thread(c,s*gap*.47,-4,s*gap*.25,-1,s*end,-7,'#eaffff',1.25);c.restore();
  }
};

const emptyMaw: Paint = (c,t) => {
  const tuck=stage(t,.21,.79), half=8*(1-tuck)+.65;
  local(c,0,-4,-.16,()=>{
    oval(c,0,0,28,half+3,'#392338');
    for(const s of [-1,1]){
      c.save();c.scale(1,s);c.beginPath();c.moveTo(-28,0);
      c.bezierCurveTo(-17,-half*1.7,11,-half*1.55,28,0);c.bezierCurveTo(10,-half*.79,-13,-half*.80,-28,0);
      c.fillStyle='#a65d77';c.fill();c.strokeStyle='#d398a4';c.lineWidth=1;c.stroke();
      for(let j=-3;j<=3;j++){
        const x=j*6+(s>0?1:-1),y=-half*(1-Math.abs(j)*.12);
        panel(c,[x-1.8,y,x+2,y-.15,x+.7+tuck*2,y+(1-tuck)*5+.4], '#e7d4ba','#783f56',.7);
      }c.restore();
    }
  });
};

const shipFounders: Paint = (c,t) => {
  const heel=stage(t,.19,.91);
  c.save();
  // The hull passes behind the water; a collapsing mast is the last part visible.
  c.beginPath();c.moveTo(-42,-50);c.lineTo(42,-50);c.lineTo(42,8);
  c.bezierCurveTo(22,5,5,12,-11,8);c.quadraticCurveTo(-28,5,-42,9);c.closePath();c.clip();
  local(c,0,-4+heel*27,.05+heel*.67,()=>{
    rod(c,-3,2,-3,-29+heel*6,'#98c4bf',1.8);
    thread(c,-22,1,-10,-12,-3,-26+heel*6,'#b6dad1',.95);
    thread(c,-3,-23,11,-7,22,-1,'#b6dad1',.95);
    local(c,-3,-23+heel*7,heel*.38,()=>{
      rod(c,-10,0,12,-1,'#d5ddd1',1.3);
      c.beginPath();c.moveTo(-9,1);c.lineTo(10,0);c.quadraticCurveTo(6,9,12,16);
      c.lineTo(4,14);c.lineTo(1,9);c.lineTo(1,14);c.quadraticCurveTo(-4,12,-9,15);
      c.quadraticCurveTo(-12,7,-9,1);c.fillStyle='#8bb4ab';c.fill();c.strokeStyle=salt;c.lineWidth=1;c.stroke();
    });
    panel(c,[-24,-2,-14,2,11,1,24,-5,18,4,9,8,-11,8,-19,5], '#436864','#bcddd3',1.3);
    thread(c,-16,4,-3,8,13,4,'#91b9b2',1.3);
  });
  c.restore();
  for(let i=0;i<3;i++){const y=7+i*2.8,x=-29+i*5-heel*4;thread(c,x,y,-9,y-4,3-i,y,'#a6d4cb',1.25);thread(c,8+i,y+1,16,y-2,30-i*4+heel*4,y-1,'#c6e8db',.9);}
};

const tideReleases: Paint = (c,t) => {
  const loose=stage(t,.17,.80);
  local(c,4+loose*5,-8+loose*6,-.20+loose*.48,()=>{
    panel(c,[-11,3,-14,-8,-7,-4,-3,-12,1,-5,10,-11,8,4,0,7], '#a39468','#e2d5a3',1.4);
    thread(c,-9,2,0,5,8,1,'#5d766d',1.6);
  });
  for(const s of [-1,1]){
    c.save();c.scale(s,1);const x=5+19*loose;
    thread(c,2+24*loose,9,x+10,2,x,-5+loose*8,'#95c8b5',2.2);
    thread(c,x,4,x-3,-4+loose*6,x-7,-3+loose*7,'#709c89',1.3);
    thread(c,12+12*loose,11,22+8*loose,7,29+4*loose,10,'#d2e8d6',1);c.restore();
  }
};

// On land the Regent's own fetters loosen locally; the small ship is beyond the surf.
const distantFoundering: Paint = (c,t) => {
  tideReleases(c,t);
  c.save();
  c.globalAlpha *= .84 * stage(t,.08,.28);
  c.translate(-13,-22);
  c.scale(.58,.58);
  shipFounders(c,t);
  c.restore();
};

const painters: Record<BossDefeatForm, Paint> = {
  sunderRest, quenchedCaldera, whiteThaw, roseCinders, stillVeil, brokenCircuit, emptyMaw, shipFounders, distantFoundering, tideReleases,
};

export function paintBossDefeat(c: Brush, f: EffectVoiceFlash, t: number, form: BossDefeatForm) {
  c.save();
  // The Titans' ground changes span their footprint. Court spirits and the Regent
  // stay body-sized so their aftermath leaves nearby attackers legible.
  const terrain = form==='sunderRest' || form==='quenchedCaldera' || form==='whiteThaw';
  const scale=terrain ? Math.min(3,Math.max(1.25,f.radius/27)) : Math.min(1.65,Math.max(.9,f.radius/26));
  c.translate(f.pos.x,f.pos.y);
  c.scale(scale,scale);
  if (form==='sunderRest' || form==='quenchedCaldera') {
    // Treat the wake as a line: keep the painter upright on a return journey.
    const heading=f.facing ?? 0;
    c.rotate(Math.atan2(Math.sin(heading)*Math.sign(Math.cos(heading)||1),Math.abs(Math.cos(heading))));
  }
  c.lineJoin='round';c.lineCap='round';
  c.globalAlpha*=stage(t,0,.13)*(1-stage(t,.76,1));
  painters[form](c,t);
  c.restore();
}
