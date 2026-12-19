import type { HerdSign, WakeSign, WildSign } from '../../data/wildSigns';
import type { RiftworkForm } from '../../data/riftworkArt';
import type { EffectVoiceFlash } from './effectVoice';
import { ease, oval, panel, thread } from './odysseyBrush';
import { drawQuarryTrack } from './quarryTrack';
import { local, rod, type Brush } from './vocationBrush';

const ramp=(t:number,a:number,b:number)=>ease((t-a)/(b-a));
const dirt='#594b42', straw='#c7ae78', coal='#49363b', ember='#f3a36a', ice='#cfeced';

function fault(c:Brush,t:number) {
  const spine=[[-28,4],[-18,1],[-11,3],[-3,-2],[6,1],[13,-3],[22,-2],[30,-5]];
  for(let i=1;i<spine.length;i++){
    const [x,y]=spine[i-1], [ex,ey]=spine[i],u=ramp(t,.04+i*.045,.23+i*.055);
    const settle=ramp(t,.42+i*.035,.80+i*.018), rise=Math.sin(u*Math.PI)*2.5+(1-settle)*2*u;
    c.save();c.globalAlpha*=u;
    thread(c,x,y,(x+ex)/2,y+2,ex,ey,dirt,2.7);
    local(c,x+2,y-rise,-.22+rise*.07,()=>{
      panel(c,[-4,1,-3,-2,1,-4,5,-2,4,1,0,3],'#88795b','#504838',.8);
      thread(c,-2,-1,0,-3,3,-2,'#c6b783',1);
    });
    for(const side of [-1,1]){
      const sweep=side*(4+5*u);
      thread(c,x+2,y+side*2,x-1,y+sweep*.7,x-3,y+sweep,'#b9a37c',.8);
      oval(c,x-4,y+sweep,1.3,.8,'#a68b69');
    }
    c.restore();
  }
}
function clinker(c:Brush,t:number){
  for(let i=0;i<5;i++){
    const x=-23+11*i,y=[3,-2,1,-3,-5][i],u=ramp(t,.045*i,.22+.065*i);
    const exhale=ramp(t,.17+.055*i,.64+.055*i);
    c.save();c.globalAlpha*=u;
    local(c,x,y,.12*Math.sin(i),()=>{
      panel(c,[-6,3,-5,-1,-2,-4,3,-5,6,-1,4,3,0,4],'#655053','#3f3436',.85);
      oval(c,0,-2,3,1.4,'#aa5544',-.23);
      c.save();c.globalAlpha*=Math.sin(Math.PI*exhale);
      thread(c,-2,-1,-1,-3,2,-3,'#ffd281',1.45);
      for(let j=0;j<2;j++){const h=exhale*(8+j*3),sway=Math.sin(i+j+exhale*4)*2;
        thread(c,0,-3,sway-2,-3-h*.7,sway,-3-h,'#e0c1a9',1.2);
        oval(c,sway+1,-5-h,1.1,.85,ember);}
      c.restore();
    });c.restore();
  }
}
function rime(c:Brush,t:number){
  for(let i=0;i<7;i++){
    const x=-25+8*i,y=2.5*Math.sin(i*.94),u=ramp(t,.04*i,.22+.05*i);
    c.save();c.globalAlpha*=u;
    thread(c,x,y,x+4,y+.6,x+8*u,y+Math.sin(i+1),'#a8d8de',1.5);
    for(const side of [-1,1]){
      const span=(4+i%3*1.8)*u;
      thread(c,x+3,y,x+5,y+side*span*.5,x+8*u,y+side*span,ice,1.1);
      thread(c,x+5,y+side*span*.55,x+7,y+side*span*.5,x+8.5*u,y+side*span*.58,'#b5d9e0',.7);
    }
    const lift=ramp(t,.28+.045*i,.70+.04*i);
    c.globalAlpha*=Math.sin(lift*Math.PI);
    local(c,x+lift*10,y-2-lift*(6+i%3),-.35-lift*.6,()=>{
      panel(c,[-3,0,1,-1.4,4,0,-1,.8],ice,'#719cb0',.5);
    });c.restore();
  }
}

// Offset starts and stride lengths let each animal plant its own trail.
// Fading the rear impressions keeps the lead foot readable at combat zoom.
function herd(c:Brush,t:number,form:HerdSign){
  const rows=form==='broad'?3:form==='amble'?2:1;
  for(let row=0;row<rows;row++)for(let step=0;step<5;step++){
    const start=.03+step*(.112-row*.009)+[.04,.15,0][row];
    const age=(t-start)/.40;
    if(age<=0 || age>=1)continue;
    const stride=15+row*1.3;
    const x=-32+step*stride+[1,-6,-9][row];
    const gait=(step%2?1:-1)*(2.3+row*.36);
    const y=(row-(rows-1)/2)*12+gait+Math.sin(step*.91+row)*(form==='file'?4.2:2.1);
    const size=form==='broad'?[7.2,5.6,6.2][row]:form==='file'&&step%2?4:6.1;
    const press=ramp(age,0,.24),drift=ramp(age,.18,.89);
    local(c,x,y,(step%2?1:-1)*.15+Math.sin(step+row)*.13,()=>{
      c.save();
      c.globalAlpha*=Math.sin(Math.PI*age);
      if(form==='broad'){
        for(let k=0;k<3;k++){
          c.save();c.globalAlpha*=.38-k*.07;
          oval(c,-2-k*1.9-drift*(5+k),gait*.4+k*.85-drift*(1+k*.65),
            2.1+2*drift,1.3+1.35*drift,'#d3b186',-.24);c.restore();
        }
      }else{
        thread(c,-4,3,-3,5,1+2*press,4-press,straw,1);
        if(form==='file')thread(c,1,-3,-1,-6,2+3*press,-5,'#a7ae7c',.85);
      }
      c.restore();drawQuarryTrack(c,'splitHoof',size,age);
    });
  }
}

function skyline(c:Brush,t:number,form:RiftworkForm) {
  const lift=ramp(t,.10,.49), ignite=ramp(t,.32,.70);
  // Everything grows out of the same distant skyline. The ground below the
  // traveller stays empty, including when there is no road to this rift yet.
  c.save();c.scale(1.08+.20*lift,1.08+.25*lift);
  // An illustrated dispatch unfolds under the skyline, keeping an off-map
  // event recognisable even when it is seen against similar local terrain.
  local(c,0,3,0,()=>{
    const unfold=ramp(t,0,.28);
    c.scale(.22+.78*unfold,.54+.46*unfold);
    panel(c,[-19,-6,-9,-7,-1,-5,8,-7,17,-6,20,4,10,7,1,5,-10,7,-18,5],
      '#554941','#a3977f',.8);
    thread(c,-10,-5,-7,0,-9,5,'#77695a',.7);
    thread(c,7,-5,10,1,10,4,'#77695a',.7);
  });
  const ridge=[-17,5,-11,2,-7,3,-3,0,2,1,8,-2,12,1,17,0,13,5,5,6,-3,5,-11,7];
  if(form==='steppe'){
    for(let i=0;i<3;i++){
      const u=ramp(t,.10+i*.11,.35+i*.11),x=-10+i*10,y=1-i%2*2;
      local(c,x,y,0,()=>{
        rod(c,0,2,0,2-13*u,'#bfa07b',.85);
        if(u>0)panel(c,[0,2-13*u,6,3-12*u,3,4-10*u,5,5-9*u,0,5-9*u],'#d78261','#503b39',.7);
      });
    }
    panel(c,ridge,'#7c5351',coal,.8);
    for(let i=0;i<4;i++)thread(c,-12+i*6,4,-10+i*6,2,-8+i*6,3,'#c69570',.8);
  }else if(form==='foundry'){
    local(c,-8,2,0,()=>{
      panel(c,[-5,2,-4,-3,-2,-3,-2,-13*lift,2,-13*lift,2,-3,5,-1,6,2],'#725951',coal,.9);
      for(let i=0;i<3;i++){const u=ramp(t,.16+i*.10,.60+i*.10);
        c.save();c.globalAlpha*=.7*Math.sin(u*Math.PI);oval(c,1+4*u,-12*lift-5*u,1.3+u*1.6,1.2+u*1.9,'#b09b95');c.restore();}
    });
    const blow=ramp(t,.32,.52)*(1-ramp(t,.61,.81));
    rod(c,2,1,2,-7*lift,'#c29e78',1.2);
    local(c,1,-5*lift,-.57+.77*blow,()=>{rod(c,0,0,11,0,'#b79876',1.5);panel(c,[7,-2,13,-2,13,2,8,3], '#857171',coal,.75);});
    panel(c,ridge,'#5e4945',coal,.8);
    thread(c,6,2,10,1.4,14,1,blow>.78?'#ffe1a1':ember,1.5);
    const spray=Math.sin(Math.PI*ramp(t,.48,.72));
    if(spray>0){c.save();c.globalAlpha*=spray;for(let i=0;i<3;i++)oval(c,10+i*1.7,-1-spray*(2+i),.7,.65,'#ffce90');c.restore();}
  }else if(form==='river'){
    panel(c,[-18,2,-11,-5,-7,-3,-5,1,-1,3,-5,6,-14,5],'#6b4c50',coal,.8);
    panel(c,[2,2,6,-5,10,-7,14,-4,17,-4,14,2,6,5],'#785452',coal,.8);
    for(const s of [-1,1]){
      const u=ramp(t,.13+(s+1)*.07,.63);
      thread(c,s*8,-3,s*7,2*u,-2+2*s,5*u,'#bc6142',2);
      thread(c,s*7,-2,s*6,1.1*u,-2+s,4*u,'#ffcd82',.88);
    }
    c.save();c.globalAlpha*=ignite;
    c.beginPath();c.moveTo(-2,3);c.bezierCurveTo(-4,6,9,4,7,7);c.quadraticCurveTo(5,9,14,8);
    c.strokeStyle='#e58b51';c.lineWidth=2.65;c.stroke();
    // A bright tongue runs downstream after the banks part.
    const run=ramp(t,.38,.76);
    thread(c,-2,3,0,5,4*run,5,'#ffe2a2',1.25);
    thread(c,4,5,10,5.5,7+3*run,7,'#ffc173',.85);c.restore();
  }else if(form==='sanctum'){
    for(const s of [-1,1]){
      c.save();c.scale(s,1);
      c.beginPath();c.moveTo(5,3);c.quadraticCurveTo(14,-2,8,-14*lift);
      c.quadraticCurveTo(8,-7*lift,2,-10*lift);c.quadraticCurveTo(8,-2,3,3);
      c.fillStyle='#875864';c.fill();c.strokeStyle='#e9ad93';c.lineWidth=1;c.stroke();c.restore();
    }
    panel(c,ridge,'#654852',coal,.8);
    for(let i=0;i<4;i++){const u=ramp(t,.30+i*.08,.52+i*.08);if(!u)continue;
      oval(c,-10+i*6.5,2-2*u,.95,2.3*u,'#ffbd86',.2*Math.sin(t*9+i));}
  }else{
    panel(c,ridge,'#79585a',coal,.8);thread(c,-8,3,-2,-5*lift,6,-10*lift,ember,1.3);
  }
  c.restore();
}

const wakes: Record<WakeSign,(c:Brush,t:number)=>void>={fault,clinker,rime};
export function paintWildSign(c:Brush,f:EffectVoiceFlash,t:number,form:WildSign) {
  c.save();c.translate(f.pos.x,f.pos.y);
  c.globalAlpha*=ramp(t,0,.14)*(1-ramp(t,.72,1));c.lineJoin='round';c.lineCap='round';
  if(form==='fault'||form==='clinker'||form==='rime'){
    c.rotate(f.facing??0);const scale=Math.min(1.3,Math.max(.62,f.radius/32));
    c.scale(scale,scale);c.translate(10,0);wakes[form](c,t);
  }else if(form==='broad'||form==='amble'||form==='file'){
    c.rotate(f.facing??0);herd(c,t,form);
  }else skyline(c,t,form);
  c.restore();
}
