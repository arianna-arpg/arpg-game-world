import { AOE_SHAPE } from '../src/engine/skills';
import { meridianReach } from '../src/engine/meridian';
import { meridianOutline, shapeMeridian, drawCompassMark } from '../src/render/vis/compassInk';
import { drawMartialMark } from '../src/render/vis/fieldMarks';

// Samples are in world units. Sweep both revisions through identical points.
export const fieldStudies=[
  ['current','Live current','A bright tip leads a winding thread of charge.'],
  ['shard','Magnetic shards','Faceted shards travel with their orbits.'],
  ['filing','Iron filings','Fine metallic slivers align to the moving field.'],
  ['field','Magnetic reach','Inward filings mark the area between the pole and its edge.'],
  ['rim','Transfer ring','Each bevel follows a sector of the moving ring.'],
  ['cut','Lifted ground','A dark, recessed seam marks the ground that was taken.'],
  ['material','Carried ground','A colored facet shows the piece of terrain the ring picked up.'],
  ['point','Chi point','A small pointed eye pulses on the vulnerable spot.'],
  ['guard','Guard rim','Nested metal scales face the direction they guard.'],
  ['aperture','Vacuum Aperture','Inward teeth trace the pull behind the strike.'],
].map(([id,name,detail])=>({id,name,detail}));

export function paintFieldStudy(c,id,t,iron=drawCompassMark,martial=drawMartialMark){
  const tau=2*Math.PI, origin={x:0,y:0}, turn=t*tau;
  const polar=(a,r)=>({x:Math.cos(a)*r,y:Math.sin(a)*r});
  const piece=(kind,color,points,size)=>{
    c.save(); c.fillStyle=c.strokeStyle=color; c.beginPath();
    iron(c,{kind,color,points,size,tier:0},t); c.restore();
  };
  if(id==='current'){
    piece(id,'#f9b95b',[{x:-32,y:6},{x:28,y:Math.sin(turn)*11}]);
  } else if(id==='field'){
    piece(id,'#9fd9ff',[origin],28);
  } else if(id==='shard'||id==='filing'){
    const n=id==='shard'?5:12;
    for(let j=0;j<n;j++){
      const a=tau*j/n+turn, r=17+3*Math.sin(a*3+turn);
      const tip=polar(a,r), end=polar(a+.9,id==='shard'?8:4);
      piece(id,id==='shard'?'#9fd9ff':'#e7d5a3',[tip,{x:tip.x+end.x,y:tip.y+end.y}]);
    }
  } else if(id==='rim'||id==='cut'||id==='material'){
    const sector=(i,r)=>polar(tau*i/24,r+1.2*Math.cos(tau*i/8-turn)+Math.sin(tau*i*7/24+turn));
    for(let i=0;i<24;i++){
      const kind=id==='rim'||i%6>=4?'rim':id;
      piece(kind,kind==='cut'?'#352f3a':kind==='rim'?'#80b9ae':'#79bdee',
        [sector(i,19),sector(i,29),sector(i+1,29),sector(i+1,19)]);
    }
  } else {
    const kind=id==='guard'?'rim':id;
    c.save();
    if(kind==='point') c.scale(3,3);
    martial(c,{x:kind==='rim'?-9:0,y:0,kind,tier:0,ownerId:1,facing:-.2,
      arc:kind==='rim'?Math.PI:kind==='point'?tau:tau*.72,
      radius:kind==='point'?4:kind==='rim'?20:29},t);
    c.restore();
  }
}

// Hold aim and the normally random unwind bearing steady so the outline
// and the clipped interior can be compared at the same phase on every run.
export function meridianStudies(supports) {
  const wide=supports.wide_meridian, ribbon=supports.counterwound_ribbon;
  return [[wide],[ribbon],[wide,ribbon]].flatMap(gems=>
    ['circle','square','triangle'].map(shape=>{
      const m={start:0,span:1,facing:-.19,bearing:-.19,shape:AOE_SHAPE[shape],along:1,across:1,turns:0,length:0};
      for(const {fieldMorph} of gems) Object.assign(m,fieldMorph.stretch,fieldMorph.unwind);
      return {id:gems.map(g=>g.id).join('_')+'_'+shape,name:gems.map(g=>g.name).join(' + ')+' · '+shape,
        m,color:gems[0].color};
    }));
}

export function paintMeridian(c,{m,color},time){
  const p={x:0,y:0}, r=43/meridianReach(m);
  c.save(); shapeMeridian(c,p,r,m,time,color);
  c.fillStyle=color; c.globalAlpha=.34; c.beginPath();
  c.arc(0,0,m.turns||m.shape?r*1.5:r,0,Math.PI*2); c.fill();
  c.restore();
  c.lineWidth=1.1; c.strokeStyle=color; c.stroke(meridianOutline(m,time,p,r));
}
