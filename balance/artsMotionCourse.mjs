// Native transparent strips, normalized footprints. Keep the same camera on both revisions.
import { fieldStudies, meridianStudies, paintFieldStudy, paintMeridian } from './fieldMarkStudies.mjs';
import { paintArt } from './visualIdentityStudy';
import { SKILLS } from '../src/data/skills';
import { SUPPORTS } from '../src/data/supports';
import { GATED_PILLAR_TAGS } from '../src/engine/pillarUnlocks';
import { supportRoles } from '../src/engine/supportPresentation';
import { MECHANIC_BURSTS, MECHANIC_LINKS } from '../src/data/mechanicVisuals';
import { drawSkillBurst } from '../src/render/vis/skillBurstVoice';
import { drawMechanicLink } from '../src/render/vis/mechanicVisuals';
import { drawSupportEmblem } from '../src/render/vis/supportEmblems';
import { drawWritSeal } from '../src/render/vis/writSeal';
import { drawBarding, drawLeydenOrbit, drawOvercharge } from '../src/render/vis/actorFittings';
import { drawCompassMark } from '../src/render/vis/compassInk';

const rows=[], origin={x:0,y:0}, ends=[{x:-38,y:0},{x:38,y:0}];
const entry=(group,id,name,detail,paint,scale=1.65,frames=12)=>rows.push({group,id,name,detail,paint,scale,frames});
export function start(){
  window.requestAnimationFrame=()=>0;
  rows.length=0;
  for(const d of Object.values(SKILLS)){
    const family=GATED_PILLAR_TAGS.find(k=>d.tags.includes(k));
    entry('Art',d.id,d.name,family||d.delivery.type,(c,a)=>paintArt(c,d.id,d.color,a),d.delivery.type==='projectile'?2:1.6);
  }
  for(const [id,profile] of Object.entries(MECHANIC_BURSTS))
    entry('Burst',id,id,profile.motif,(c,a)=>drawSkillBurst(c,{pos:origin,radius:34,life:1-a,maxLife:1,color:profile.accent||'#e3b583',facing:0},1-a,profile));
  for(const [id,d] of Object.entries(MECHANIC_LINKS))
    entry('Link',id,id,d.motion||d.form,(c,a)=>drawMechanicLink(c,id,...ends,d.color,1-a),2.05);
  function mark(kind,attr,color,size,line=false,key) {
    const writ=kind.startsWith('writ');
    const id=key||attr.ink||attr.seal||(size<0?'eclipsed':kind);
    entry(writ?'Writ':'Orbit',id,id,kind,(c,a)=>{
      c.fillStyle=c.strokeStyle=color; c.lineWidth=1.4; c.beginPath();
      const m={kind,color,points:line?ends:[origin],size:kind.startsWith('windingR')||kind==='windingFade'?1-a:size,remaining:1-a,stages:4,cap:6,...attr};
      if(writ) drawWritSeal(c,m,a);
      else if(!drawCompassMark(c,m,a)) throw Error(kind);
    },line?2.05:Math.abs(size)>20?1.8:3.25);
  }
  for(const [seal,color] of Object.entries({frost:'#94caff',rod:'#ffc675',rot:'#b7d378',ramp:'#ecab76',arc:'#aaf8ff',wax:'#e96c54'}))
    mark('writSeal',{seal},color,10);
  mark('writTally',{},'#ffc26a',8);
  for(const ink of ['queue','wax','heir','pair','trail','wire','opening']) mark('writInk',{ink},'#f3b56f',10,['heir','pair','trail','wire'].includes(ink));
  for(const [kind,size] of Object.entries({solarBody:8,lunarBody:8,duskRim:29,orreryWell:29,coronaBead:4,vergeHold:8,eclipticCut:3,gate:6,rail:6,gimbal:8,winding:6,windingRelease:1,windingFade:1,spark:5,coil:11,maulAura:28,imprint:3}))
    mark(kind,{},['solarBody','coronaBead','orreryWell','vergeHold'].includes(kind)?'#ffbf62':'#8dcdf7',size,['eclipticCut','gate','rail'].includes(kind));
  mark('solarBody',{},'#ffbf62',-8);
  // Include every modifier, including role-free object modifiers.
  for(const d of Object.values(SUPPORTS))
    entry('Inscription',d.id,d.name,supportRoles(d).join(' · '),(c)=>drawSupportEmblem(c,d,-20,-20,40),2,1);
  mark('winding',{},'#99d9ff',8,false,'windingReady');
  mark('writSeal',{seal:'tally'},'#ffb671',10,false,'tallySeal');
  mark('writSeal',{seal:'pulse'},'#85cdff',10);
  mark('writSeal',{seal:'meteor'},'#ff9252',10);
  entry('Actor','collector','Catch-Bell prongs','leyden',(c,a)=>drawLeydenOrbit(c,origin,21,'#85e9ff',a,{collector:true}),2.5);
  entry('Actor','charges','Stored charges','leyden',(c,a)=>drawLeydenOrbit(c,origin,23,'#85e9ff',a,{charges:1+Math.floor(a*6)}),2.5);
  entry('Actor','overcharge','Overcharge','armature',(c,a)=>drawOvercharge(c,origin,21,a,1-a),2.5);
  entry('Actor','barding','Barding','caparison',(c,a)=>drawBarding(c,origin,24,a-.5,'#edbc69',.54),2.5);
  for(const f of fieldStudies) entry('Field',f.id,f.name,f.detail,(c,t)=>paintFieldStudy(c,f.id,t),1.85);
  for(const f of meridianStudies(SUPPORTS)) entry('Meridian',f.id,f.name,'Field footprint',(c,t)=>paintMeridian(c,f,t),1.48);
  return rows.length;
}
export function sample(offset,n){
  const tile=document.createElement('canvas'),c=tile.getContext('2d',{willReadFrequently:true});
  return rows.slice(offset,offset+n).map(({paint,scale,...row})=>{
    tile.width=176*row.frames;tile.height=144;
    for(let i=0;i<row.frames;i++){
      c.save(); c.beginPath();c.rect(i*176,0,176,144);c.clip();
      c.translate(i*176+88,72);c.scale(scale,scale);
      paint(c,(i+.52)/row.frames); c.restore();
    }
    const px=c.getImageData(0,0,tile.width,144).data;
    let pixels=0;
    if (!c.getTransform().isIdentity || c.globalAlpha!==1) throw Error('Leaked state '+row.id);
    for(let i=3;i<px.length;i+=4) if(px[i]>12) pixels++;
    return {...row,pixels,image:tile.toDataURL('image/webp',.94)};
  });
}
