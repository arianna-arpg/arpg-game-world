import type {GlyphDef,LookDef,PartSpec} from '../../src/render/vis/parts';
import {ink,pigment,type Wash} from './ink';
import './features';
import './landmarks';
import './insignia';
import {faceRevisions as firstFaces,type FaceRevision} from './face-studies';
import {rosterFacePlans} from './roster-face-plans';
import {originalFaceStudies} from './anatomy';
import {bodies,swatches} from './rigs';
import {wildlife} from './wildlife';
import {empyrean,sunfen,kobold,orc} from './courts';
import {abyssal,eldritch,fungal,fungalsingle,sylvan,chitin} from './underworld';
import {hadal,coven,demons} from './depths';
import {predators,woodland,vacant} from './hunters';
import {beasts,others} from './outliers';

import {frames,formStudies} from './form-studies';
import {fieldNotes} from './creatures';

interface Drawing {body:string;wash:string;radius:number;gesture:string;marks:string[]}
export const drawings:Record<string,Drawing>={};
function collect(prefix:string,lines:string){
  for(const line of lines.trim().split('\n')){
    const [short,body,wash,size,gesture,...marks]=line.trim().split(/\s+/),id=prefix+short;
    if(drawings[id]||!(body in bodies)||!swatches[wash]||!(Number(size)>0))
      throw Error('Invalid fieldbook drawing '+id+' '+body+' '+wash);
    drawings[id]={body,wash,radius:Number(size),gesture,marks};
  }
}
collect('fauna_',wildlife);collect('empyrean_',empyrean);collect('sunfen_',sunfen);
collect('kobold_',kobold);collect('orc_',orc);collect('',abyssal);collect('',eldritch);
collect('fungal_',fungal);collect('',fungalsingle);collect('',sylvan);collect('',chitin);
collect('deepsea_',hadal);collect('',coven);collect('',demons);collect('',predators);
collect('',woodland);collect('',vacant);collect('',beasts);collect('',others);

// Keep previous studies intact for both historical comparison passes.
const layouts={...bodies,...frames};
export const forms:Record<string,Drawing>={};
for(const line of formStudies.trim().split('\n')){
  const [id,body,wash,size,gesture,...marks]=line.trim().split(/\s+/);
  if(forms[id]||!(drawings[id]||fieldNotes.some(n=>n.creature.id===id))||
     !(body in layouts)||!swatches[wash]||!(Number(size)>0))throw Error('Invalid form '+id+' '+body+' '+wash);
  forms[id]={body,wash,radius:Number(size),gesture,marks};
}

const washes:Record<string,Wash>={};
for(const [name,triple] of Object.entries(swatches)){
  const [body,light,accent]=triple.split(' ');washes[name]=pigment(body,light,accent);
}
// Native windup angle, release angle, then forward reach in body radii.
// Each study explicitly assigns a gesture to a landmark. Attached details
// share its pivot, including a fang on a jaw or a pad at a tentacle tip.
const gestures:Record<string,[number,number,number]>={
  brace:[.13,-.06,.035],curl:[-.13,.32,.03],dart:[.09,-.06,.22],dig:[.22,-.32,.07],
  draw:[-.16,.09,.06],fan:[.12,-.22,0],flare:[.13,-.27,0],flick:[-.19,.28,0],
  flutter:[.24,-.32,0],fold:[-.16,.34,0],gape:[.12,-.11,.08],lift:[.12,-.23,.025],
  listen:[-.14,.19,0],look:[-.11,.15,.015],offer:[-.14,.08,.09],open:[.14,-.24,.015],
  orbit:[-.22,.36,0],root:[.13,-.11,.07],row:[-.23,.35,0],scratch:[-.19,.36,.055],
  scuttle:[-.15,.22,.035],sieve:[.15,-.29,.025],slap:[-.29,.39,0],slash:[-.33,.47,.07],
  snap:[-.09,.08,.12],spin:[-.28,.44,0],spring:[.21,-.31,.055],step:[.13,-.21,.045],
  strike:[-.24,.31,.09],sweep:[-.22,.34,.035],thrust:[-.12,.035,.18],vent:[.06,-.13,.025],
  pull:[.205,-.09,0],counterpull:[-.205,.09,0],release:[.205,-.09,.18],
  drawstring:[.23,-.035,0],counterdraw:[-.25,.035,0],loose:[.23,-.025,.22]
};

interface Placement {name:string;wash:string;x:number;y:number;sx:number;sy:number;angle:number;pair:boolean}
function readMark(mark:string,base:string):Placement{
  const [part,place]=mark.split('@'), [name,wash=base]=part.replace(/^\*/,'').split(':');
  const [x,y,sx=100,sy=sx,angle=0]=place.split(',').map(Number);
  if(![x,y,sx,sy,angle].every(Number.isFinite)||sx<=0||sy<=0||!washes[wash])throw Error('Invalid placement '+mark);
  return {name,wash,x:x/100,y:y/100,sx:sx/100,sy:sy/100,angle:angle*Math.PI/180,pair:part[0]==='*'};
}

function placements({body,wash,marks}:Drawing):Placement[]{
  const remove=new Set(marks.filter(m=>m[0]==='-').map(m=>m.slice(1)));
  const base=layouts[body].split(' ').filter(Boolean).filter(m=>!remove.has(m.replace(/^\*/,'').split(/[:@]/)[0]));
  const stack=[...marks.filter(m=>m[0]==='~').map(m=>m.slice(1)),...base,...marks.filter(m=>m[0]!=='~'&&m[0]!=='-')];
  return stack.map(token=>readMark(token,wash));
}

export const faceRevisions:Record<string,FaceRevision>={...firstFaces};
for(const [id,study] of Object.entries(originalFaceStudies))faceRevisions[id]=study.revision;
for(const [id,parts] of Object.entries(rosterFacePlans)){
  if(!drawings[id]||faceRevisions[id])throw Error('Invalid face assignment '+id);
  const anchor=Object.keys(parts)[0];
  const matches=placements(drawings[id]).filter(p=>p.name===anchor);
  if(!matches.length)throw Error(id+' missing face anchor '+anchor);
  const p=matches.reduce((a,b)=>a.x>=b.x?a:b);
  // An integrated neck carries its skull at the far end of the drawing.
  const tip=p.sx*(anchor==='longneck'?.81:anchor==='longbill'?.32:.14);
  faceRevisions[id]={parts,focus:[p.x+tip*Math.cos(p.angle),p.y+tip*Math.sin(p.angle)]};
}

export interface Study {look:LookDef;glyphs:Record<string,GlyphDef>;radius:number;color:string}
export type Artwork='before'|'faces'|'after';
export function study(id:string,edition:Artwork='after'):Study{
  const form=edition==='after'?forms[id]:undefined;
  const drawing=form??drawings[id];
  const {wash,radius,gesture}=drawing;
  const revision=!form&&edition!=='before'?faceRevisions[id]:undefined;
  const glyphs:Record<string,GlyphDef>={},parts:PartSpec[]=[];
  const named:{name:string;side:number;part:PartSpec}[]=[];
  for(const [index,p] of placements(drawing).entries()){
    const face=revision?.parts[p.name];
    for(const side of p.pair?[1,-1]:[1]){
      const kind=(form?'fieldbook_form_':'fieldbook2_')+id+'_'+index+(side<0?'_far':'')+(face?'_overhead':'');
      glyphs[kind]=ink(face??p.name,washes[p.wash],p.sx,p.sy*side);
      const part={kind,x:p.x,y:p.y*side,rot:p.angle*side};
      parts.push(part);named.push({name:p.name,side,part});
    }
  }
  for(const name of Object.keys(revision?.parts??{})){
    if(!named.some(p=>p.name===name))throw Error(id+' has no face part '+name);
  }
  for(const move of gesture.split(',')){
    const [joint,verb]=move.split('/'),[mode,...attached]=verb.split('+');
    const [anchor,origin]=joint.split('@'),pivot=origin?.split(':').map(Number);
    if(pivot&&(pivot.length!==2||!pivot.every(Number.isFinite)))throw Error(id+' invalid pivot '+origin);
    const profile=gestures[mode],pivots=named.filter(n=>n.name===anchor);
    if(!profile||!pivots.length)throw Error(id+' cannot pose '+move);
    for(const {side,part} of pivots){
      part.action={pivotX:pivot?pivot[0]/100:part.x!,pivotY:pivot?pivot[1]*side/100:part.y!,
        windTurn:profile[0]*side,strikeTurn:profile[1]*side,reach:profile[2]};
    }
    for(const name of attached){
      const details=named.filter(n=>n.name===name);
      if(!details.length)throw Error(id+' has no attachment '+name);
      for(const {part} of details){
        const distance=(p:PartSpec)=>(p.x!-part.x!)**2+(p.y!-part.y!)**2;
        const nearest=pivots.reduce((a,b)=>distance(a.part)<=distance(b.part)?a:b);
        part.action=nearest.part.action;
      }
    }
  }
  return {look:{parts,shadowScale:.72},glyphs,radius,color:washes[wash].b};
}
