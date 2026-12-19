// node --require tsx/cjs balance/branch-check.cjs
// Inspect every authored tree, including legacy limbs. The native visual
// course separately records real actions in Lastlight and the Crossroads.
const assert=require('node:assert/strict');
const {SKILLS}=require('../src/data/skills.ts');
const {treeNodeBlock,treeNodeRefusal,makeSkillGem,SKILL_LEVEL_BANDS,MAX_SKILL_LEVEL}=require('../src/engine/skills.ts');
const {treeGraph,treePrereqMissing,treeSealedSet,treeSpentCount}=require('../src/engine/skilltree.ts');
const {treeInstanceNodeRanks,empowermentPassive,treePointBudget}=require('../src/engine/skillEmpowerment.ts');
const {branchHints}=require('../src/ui/branchMotion.ts');
const {branchMargin}=require('../src/ui/branchVeil.ts');
const {TREE_LAYOUT_CFG}=require('../src/engine/skilltree.ts');
let sheets=0;
const counts={};
let trees=0,nodes=0,states=0;
for(const def of Object.values(SKILLS)){
  const graph=treeGraph(def);
  if(!graph)continue;
  trees++; nodes+=graph.order.length;
  const inst=makeSkillGem(def,MAX_SKILL_LEVEL,'legendary');
  const seen=new Set(),checked=new Set();
  function visit(level,spent,empowermentRank){
    const hash=JSON.stringify([level,empowermentRank,[...spent].sort()]);
    if(seen.has(hash))return;
    seen.add(hash);states++;
    inst.level=level;inst.empowermentRank=empowermentRank;inst.treeNodes=spent;
    const budget=treePointBudget(inst),sealed=treeSealedSet(def,spent),next=[];
    const mask=JSON.stringify([...sealed]);
    if(sealed.size&&!checked.has(mask)){
      checked.add(mask);sheets++;
      const margin=branchMargin(graph,sealed);
      // Check every node, including the root and still reachable cross-links,
      // against either extreme of the noise used to tear the edge.
      for(const point of [{id:'',x:0,y:0,kind:'root'},...graph.nodes.values()]){
        const sign=sealed.has(point.id)?1:-1;
        for(let i=0;i<8;i++){
          const r=TREE_LAYOUT_CFG.radius[point.kind];
          const x=point.x+r*Math.cos(i*Math.PI/4),y=point.y+r*Math.sin(i*Math.PI/4);
          assert(sign*margin(x,y,-46*sign)>0,def.id+' mask on '+(point.id||'root'));
        }
      }
    }
    for(const key of graph.order){
      if(treeSpentCount(spent,key)>=treeInstanceNodeRanks(inst,key))continue;
      const msg=def.id+' '+key+' @ '+hash;
      const point=graph.nodes.get(key);
      const block=treeNodeBlock(inst,key);
      const mustWait=point.links.length&&!point.links.some(id=>spent.includes(id));
      const direct=spent.some(id=>graph.nodes.get(id).excludes.has(key));
      const expected=level<def.tree.level?'level':sealed.has(key)?direct?'fork':'sealed':
        mustWait?'path':budget.abilityFree||budget.passiveFree&&empowermentPassive(def,key)?undefined:
        budget.passiveFree?'passive':level<MAX_SKILL_LEVEL?'next':'full';
      assert.equal(block?.reason,expected,msg);
      counts[expected??'open']=(counts[expected??'open']??0)+1;
      if(!block){next.push(key);continue;}
      assert.equal(treeNodeRefusal(inst,key),block.line,msg);
      const {path,guides,milestones}=branchHints(inst,key,block);
      if(expected==='path'){
        assert(path.length&&path.length<=graph.nodes.size,msg);
        let current=key;
        for(const id of path){
          assert(graph.nodes.get(current).links.includes(id)&&!spent.includes(id),msg);
          current=id;
        }
        assert.deepEqual(guides,[current],msg);
        assert(!sealed.has(current),msg);
        assert.equal(graph.nodes.get(current).node.name,treePrereqMissing(def,spent,key),msg);
      }
      if(expected==='fork'||expected==='sealed')assert(!guides.length&&!path.length,msg);
      if(expected==='passive'){
        for(const id of guides)assert(empowermentPassive(def,id)&&!treeNodeBlock(inst,id),msg);
      }
      if(expected==='next'||expected==='level')assert.equal(milestones[0],SKILL_LEVEL_BANDS.findIndex(b=>b>level),msg);
      if(expected==='full')assert.equal(milestones.length,SKILL_LEVEL_BANDS.length,msg);
    }
    assert.deepEqual([inst.treeNodes,inst.level,inst.empowermentRank],[spent,level,empowermentRank]);
    for(const id of next)visit(level,[...spent,id],empowermentRank);
  }
  visit(def.tree.level-1,[],0);
  for(const level of SKILL_LEVEL_BANDS)visit(level,[],0);
  visit(def.tree.level,[],1);
}
for(const key of ['level','path','fork','sealed','next','full','passive','open'])assert(counts[key],key);
console.log({trees,nodes,states,sheets,counts});
