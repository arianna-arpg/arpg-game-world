import type { World } from '../../engine/world';
import { classUnlockFor, classUnlockProgress } from '../../meta/unlocks';
import { glint, panel, thread, bone, dusk, type Brush } from './callingBrush';

// The pinned rumor belongs to the account. Sample only the selected gate, and
// only on the local HUD. No ledger merges, gate checks or allocations when off.
const progress = new WeakMap<World,{id:string;stamp:number;at:number;value:number;target:number}>();
export function rumorFraction(world:World):number|undefined {
  const id=world.account.trackedClass;
  if(!id || !world.metaProgressionActive() || world.account.unlockedClasses.has(id))return;
  const t=world.time;
  let p=progress.get(world);
  if(!p||p.id!==id||p.at>t||t-p.stamp>=.25){
    const u=classUnlockFor(id);
    if(!u)return;
    const target=classUnlockProgress(world.account,u,world.ledgerView()).frac;
    p={id,stamp:t,at:t,value:p?.id===id&&p.at<=t?p.value:target,target};
    progress.set(world,p);
  }
  p.value+=(p.target-p.value)*(1-Math.exp(-12*(t-p.at)));
  p.at=t;
  if(Math.abs(p.value-p.target)<.0001)p.value=p.target;
  return p.value;
}

/** Split the existing rail inside the same safe bounds, leaving key labels,
 * resource dials and the bottom hint strip untouched. */
export function drawProgressRail(c:Brush,x:number,y:number,w:number,xp:number,rumor?:number) {
  const track=rumor===undefined?0:Math.min(112,Math.floor(w*.29));
  const xpWidth=track?Math.max(0,w-track-17):w;
  c.fillStyle='rgba(0,0,0,0.6)';c.fillRect(x,y,xpWidth,5);
  c.fillStyle='#b8a0e0';c.fillRect(x,y,xpWidth*xp,5);
  if(rumor===undefined||!track)return;
  c.save();c.translate(x+w-track,y);
  c.fillStyle='#140f16';c.fillRect(-1,-1,track+2,7);
  c.fillStyle='#53412b';c.fillRect(0,0,track,5);
  c.fillStyle='#e6aa4b';c.fillRect(0,0,track*rumor,5);
  c.fillStyle=bone;c.fillRect(0,0,track*rumor,1);
  for(let i=1;i<4;i++){c.fillStyle='#31222e';c.fillRect(Math.round(track*i/4),0,1,5);}
  panel(c,[-13,6,-13,0,-8,-3,-3,0,-3,6],dusk,bone,1);
  thread(c,-8,0,-8,3,-8,6,bone,1);
  if(rumor>0)glint(c,track*rumor,2.5,3.8);
  c.restore();
}
