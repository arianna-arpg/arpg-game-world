import type { ChartDispatchForm } from '../../data/chartDispatch';
import type { EffectVoiceFlash } from './effectVoice';
import { ease, oval, panel, thread } from './odysseyBrush';
import { local, rod, gem, type Brush } from './vocationBrush';

const iron='#40363b', gold='#e5bd74', ash='#a1a1a0', fire='#f09b69', sail='#e6d6ad';
const ramp=(t:number,a:number,b:number)=>ease((t-a)/(b-a));
function harbor(c:Brush,form:ChartDispatchForm,t:number){
  const fallen=form.endsWith('_fall'),turn=ramp(t,.16,.63),swing=Math.sin(turn*Math.PI);
  const tilt=fallen ? .52*turn : .12*swing;
  if(form.startsWith('lantern')){
    // A rope landing. The pilot light is hoisted on alarm and snuffed on loss.
    rod(c,-9,7,8,5,'#836448',2.5);for(const x of [-7,6])rod(c,x,4,x,9,iron,1.6);
    rod(c,-6,5,-6,-10,gold,1.4);rod(c,-6,-10,2,-10,gold,1.2);
    const y=fallen?-5+turn*9:1-turn*6;rod(c,1,-10,1,y-2,sail,.8);
    local(c,1,y,tilt,()=>{panel(c,[-4,-2,-2,-5,2,-5,4,-2,3,3,-3,3],iron,gold,.95);
      gem(c,0,0,2.4,2.9,fallen&&turn>.8?ash:'#ffdc83');});
  }else if(form.startsWith('bell')){
    // The harbour bell hangs between a pair of masonry piers.
    for(const x of [-7,7]){panel(c,[x-2,6,x-2,-6,x,-9,x+2,-6,x+2,6],ash,iron,.9);}
    rod(c,-8,-7,8,-7,gold,2);
    local(c,0,-5+(fallen?8*turn:0),fallen?tilt:Math.sin(t*18)*swing*.6,()=>{
      panel(c,[-5,5,-3,1,-2,-3,0,-4,3,-2,3,1,5,5],gold,iron,1);
      oval(c,0,6,1.1,1.4,fire);
    });
    if(!fallen){c.globalAlpha*=.78+.22*swing;for(const s of [-1,1])thread(c,s*8,-4,s*(10+swing),-1,s*8,2,sail,.9);}
  }else if(form.startsWith('flags')){
    // A broad swallowtail and a narrow streamer read differently when the line parts.
    rod(c,-12,6,9,6,iron,2.4);rod(c,-4,6,-4,-13,gold,1.8);
    local(c,-4,-9+2*turn,fallen?turn*.56:-swing*.18,()=>{
      rod(c,-5,0,13,0,sail,1.5);
      const stir=Math.sin(t*15)*1.1;
      local(c,-4,fallen?turn*6:-turn*3,fallen?turn*.43:0,()=>{
        rod(c,0,-1,0,8,gold,1.05);panel(c,[0,0,10,stir,6,3+stir,9,6+stir,1,5], '#85d6cc',iron,.85);
        rod(c,2,1,2,4,sail,1);});
      local(c,7,fallen?turn*8:turn*.6,fallen?turn:0,()=>{
        panel(c,[0,0,7,1+stir,3,4,0,7],fire,iron,.85);});
    });
  }else{
    // Chart legend for a modded port without an authored signal instrument.
    panel(c,[-7,6,-5,-4,-1,-7,3,-4,5,6],ash,iron,1);
    local(c,-1,-5+(fallen?turn*5:0),tilt,()=>gem(c,0,0,2,3,fallen?ash:gold));
  }
  if(fallen){
    for(let j=0;j<3;j++){const u=ramp(t,.2+j*.08,.78+j*.04);c.save();c.globalAlpha*=Math.sin(Math.PI*u);oval(c,4+j*2+u*2,-3-u*(6+j),1,.8,ash);c.restore();}
  }else{
    for(const s of [-1,1]){const x=s*(15-turn*5);thread(c,x,s*2+6,x,s*2+1,x-s*3,s*2+1,fire,1.65);}
  }
}
export function paintChartDispatch(c:Brush,f:EffectVoiceFlash,t:number,form:ChartDispatchForm):void{
  c.save();c.translate(f.pos.x,f.pos.y);c.globalAlpha*=ramp(t,0,.14)*(1-ramp(t,.76,1));
  const unfurl=ramp(t,0,.30);
  if(form==='observer'){
    const descent=ramp(t,.1,.5),lid=ramp(t,.35,.63);
    for(let i=0;i<3;i++)thread(c,8+i*3,-14+i*.4,6+i*2,-9+descent*2,2+i,-4+descent*3,'#8f87aa',1);
    local(c,2-descent*2,-6+descent*7,-.15,()=>{
      c.beginPath();c.moveTo(-11,0);c.quadraticCurveTo(0,-3-11*lid,11,0);c.quadraticCurveTo(0,4+7*lid,-11,0);
      c.fillStyle='#403d52';c.fill();c.strokeStyle='#d8c6ec';c.lineWidth=1.1;c.stroke();
      oval(c,0,0,2+lid,1+5*lid,'#ae9fcf');oval(c,0,0,.95,1+3.5*lid,iron);});
  }else{
    // A miniature chart separates news from ground-level danger at the player's feet.
    local(c,0,2,0,()=>{c.scale(.4+.6*unfurl,.75+.25*unfurl);
      c.globalAlpha*=.78;panel(c,[-13,-6,-4,-8,4,-6,12,-8,13,6,4,9,-3,7,-12,9],'#554a46','#a18c75',.8);});
    if(form==='riftRoad'||form==='questRoad'){
      const progress=ramp(t,.14,.67);
      for(let j=0;j<5;j++){const u=ramp(progress,j*.14,j*.14+.43);const x=-10+3*j,y=5-j*1.6;
        if(form==='riftRoad'){
          c.save();c.globalAlpha*=u;
          panel(c,[x-1,y+1,x+.4,y-1.5,x+2.9,y-2,x+2.2,y+.4],'#573c40',fire,.8);c.restore();
        }else rod(c,x,y,x+u*2.7,y-u*(j%2?2:1),gold,1.7);}
      local(c,7,-4,0,()=>{if(form==='riftRoad'){
        panel(c,[-1,-8,-4,-1,-2,6,1,1,4,-5,1,-2], '#8f483e',fire,1);
        rod(c,-1,-1,-2,3,'#ffdf9c',1);
        const split=ramp(t,.28,.68);for(const s of [-1,1])thread(c,-1,2,s*(3+2*split),1,s*(4+3*split),4,fire,1.1);
      }else{rod(c,-1,-5,-1,7,gold,1.3);panel(c,[-1,-5,6,-4,3,-1,0,0], '#8bc6bf',sail,.9);}});
    }else harbor(c,form,t);
    if(f.chartBearing!==undefined)local(c,0,0,f.chartBearing,()=>{panel(c,[14,-2.4,18.5,0,14,2.4],gold,iron,.7);});
  }
  c.restore();
}