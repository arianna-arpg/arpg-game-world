// Captions retired in the hotbar pass. Keep the comparison reproducible after merging.
const retired = [
  ['executeSkill',['Charged','Reserve charge','Base strike'],'An earned finish draws the elemental siphon. A spent reserve discharges its bell rims and shield faces. A base strike keeps its ordinary release.'],
  ['applyInputs',['Bare hands answer an empty slot (Options can quiet them)'],'The empty-slot strike animates on the attacking body.'],
  ['tryFlaskBlockCharge',['+1 Flask'],'The flask on the hotbar gains the actual charge.'],
  ['offering_altar_feed',['the altar feeds — ‹offered›/‹need›'],'The altar receives the offering and advances its objective counter.'],
  ['driveHoldFixtures',['the ‹stone› stirs — the wilds turn toward its light…','the seal takes — the tear howls against it…','the kindling catches — hold the ground…','the spade bites — stand your ground…'],'The occupied fixture starts its hold and shows progress at that location.'],
  ['updateObjective · survey',['the ‹stone› hums — ‹remaining› remain','the ‹stone› hums — ‹remaining› remains'],'An activated survey stone and the objective counter retain progress.'],
  ['updateObjective · rift',['the tear seals — ‹remaining› remain','the tear seals — ‹remaining› remains'],'The sealed tear changes state and the remaining objective count updates.'],
  ['updateObjective · pyre',['the pyre burns — ‹remaining› still cold'],'Flame stays on the lit fixture. Cold pyres remain visible.'],
  ['updateObjective · dig',['the turned earth answers!'],'The mound opens and its defenders emerge there.'],
  ['updateObjective · mounds',['‹remaining› mound left unopened','‹remaining› mounds left unopened'],'Opened earth and the objective count show how many sites remain.'],
].map(([context,readings,cue])=>({context,readings,cue,file:'src/engine/world.ts',category:'retired',topic:'Replaced in this pass'}));
function options(row,samples=[]) {
  const items=samples.map(s=>({value:s.value,scene:s.scene}));
  for(const value of row.readings ?? []) if(value.trim() && !items.some(x=>x.value===value)) items.push({value,source:row.readingSources?.find(s=>s.value===value)});
  return items.length ? items : [{value:'‹'+(row.expression||'runtime value')+'›',dynamic:true}];
}
function samplesFor(...banks) {
  const combined={};
  for (const bank of banks) for (const [id,entries] of Object.entries(bank)) {
    const out=combined[id]??=[];
    for (const e of entries) if (!out.some(x=>x.value===e.value && x.scene===e.scene)) out.push(e);
  }
  return combined;
}
// These delivery seams remain configurable. Show their renderer contract if no authored input or observed value exists.
const quietRoutes={
  'World / slipAway':'The built-in departure calls pass an empty caption. Look for the departing body, exit or departure effect.',
  'World / cry':'The census found no built-in combat-cry caller. Extensions can supply a line and its accompanying effect here.',
  'World / puzzleHost / say':'The puzzle host exposes a speech callback. The built-in puzzles use their nodes and responses.',
  'World / openHollow / text':'The reveal callback accepts a caption. Built-in hollows show the breached entrance and what emerged there.',
  'World / bootLiteVentSeats':'No authored line was found on vent-seated swarms. Read the mouth of the vent and the emerging bodies.',
  'World / brittleAccrue':'No authored warning was found on the built-in brittle definitions. Check the material’s shiver or cracks before it gives way.',
  'World / popBrittle':'No authored break caption was found on the built-in brittle definitions. The material, debris and remaining walkable surface carry the result.',
};
function describeRuntimeRows(rows,observed){
  const amounts=rows.flatMap((r,i)=>r.category==='damage-number'?(observed[i]??[]):[])
    .map(v=>Number(v.value)).filter(n=>Number.isFinite(n)&&n>0);
  return rows.map((r,i)=>{
    if(r.category!=='floater'||r.readings?.length||observed[i]?.length)return r;
    if(r.context==='World / damageText'&&r.expression==='Math.round(amount).toString()'&&amounts.length)
      return {...r,formatted:true,readings:[...new Set(amounts.map(Math.round).map(String))].slice(0,5)};
    return quietRoutes[r.context]?{...r,hook:quietRoutes[r.context]}:r;
  });
}
function inventoryKey(rows) {
  const {createHash}=require('node:crypto');
  return createHash('sha256').update(JSON.stringify(rows.map(r=>[r.file,r.line,r.category,r.context,r.expression,r.argument]))).digest('hex');
}
module.exports={retired,options,samplesFor,inventoryKey,describeRuntimeRows};
