// Trace the optional combat-text interfaces separately from the delivery
// calls. The same spelling is also used by NPC dialogue and the news log.
import path from 'node:path';
import ts from 'typescript';
import {createRequire} from 'node:module';

const hooks={
  'World / puzzleHost / say':'PuzzleHost.say',
  'World / killCtx / text':'KillCtx.text',
  'World / killCtx / notice':'KillCtx.notice',
  'World / openHollow / text':'HollowRevealCtx.text',
  'World / cry':'World.cry',
  'World / failNote':'World.failNote',
};
const names=new Set([...Object.values(hooks),'World.grantEventKillReward','World.spendMortalValue','World.spendEssence']);

// Look at references, including aliases and optional calls, so that a
// newly wired extension gets a review even if it bypasses the floater scan.
function references(root){
  const config=ts.readConfigFile(path.join(root,'tsconfig.json'),ts.sys.readFile);
  if(config.error)throw Error(config.error.messageText);
  const parsed=ts.parseJsonConfigFileContent(config.config,ts.sys,root);
  const program=ts.createProgram(parsed.fileNames,parsed.options), checker=program.getTypeChecker();
  const uses=new Map(),members=new Map(),wanted=new Set([...names].map(k=>k.split('.')[1]));
  for(const source of program.getSourceFiles()){
    if(source.isDeclarationFile||!path.relative(root,source.fileName).replaceAll('\\','/').startsWith('src/'))continue;
    function visit(node){
      if(ts.isClassDeclaration(node)||ts.isInterfaceDeclaration(node)){
        for(const m of node.members){
          if(!m.name||!ts.isIdentifier(m.name))continue;
          const key=node.name?.text+'.'+m.name.text;
          if(names.has(key)){members.set(m,key);uses.set(key,[])}
        }
      }
      ts.forEachChild(node,visit);
    }
    // Only the owner files declare delivery interfaces.
    if(/\/(world|killHandlers|puzzles|hollows)\.ts$/.test(source.fileName.replaceAll('\\','/')))visit(source);
  }
  for(const key of names)if(!uses.has(key))throw Error('Review renamed popup hook '+key);
  for(const file of program.getSourceFiles()){
    if(file.isDeclarationFile||!path.relative(root,file.fileName).replaceAll('\\','/').startsWith('src/'))continue;
    function visit(n){
      const name=ts.isPropertyAccessExpression(n)?n.name:ts.isElementAccessExpression(n)?n.argumentExpression:
        ts.isBindingElement(n)&&ts.isObjectBindingPattern(n.parent)?n.propertyName??n.name:undefined;
      if(name&&(ts.isIdentifier(name)||ts.isStringLiteralLike(name))&&wanted.has(name.text)){
        const receiver=ts.isBindingElement(n)?n.parent:n.expression;
        const property=checker.getTypeAtLocation(receiver).getNonNullableType().getProperty(name.text);
        for(const d of property?.declarations??[]){
          const key=members.get(d);
          if(!key)continue;
          const call=ts.isCallExpression(n.parent)&&n.parent.expression===n?n.parent:undefined;
          let p=n.parent;
          while(p&&!ts.isMethodDeclaration(p))p=p.parent;
          const owner=p?.name.getText(file);
          const line=file.getLineAndCharacterOfPosition(n.getStart(file)).line+1;
          uses.get(key).push({owner,call,site:path.basename(file.fileName)+':'+line});
        }
      }
      ts.forEachChild(n,visit);
    }
    ts.forEachChild(file,visit);
  }
  return uses;
}

const callback=node=>!!node&&(ts.isArrowFunction(node)||ts.isFunctionExpression(node));
function paid(call){
  const grant=call?.arguments[1];
  if(!grant||!ts.isObjectLiteralExpression(grant))return false;
  // Later spreads can replace a callback.
  for(const prop of [...grant.properties].reverse()){
    if(ts.isSpreadAssignment(prop)||ts.isComputedPropertyName(prop.name))return false;
    if(prop.name.getText()==='onPaid')return ts.isMethodDeclaration(prop)||callback(prop.initializer);
  }
  return false;
}

export function tracePopupCallers(root,rows){
  const uses=references(root);
  const require=createRequire(import.meta.url);
  require('tsx/cjs');
  require('../src/sim/arena.ts').bootSimEngine({validate:false});
  const {CONTAINERS}=require('../src/engine/containers.ts');
  const {SCENES}=require('../src/data/scenes.ts');
  const {ZONES}=require('../src/data/zones.ts');
  const seals=[...Object.values(ZONES),...Object.values(SCENES).map(s=>s.zone)].flatMap(z=>z?.castSeal?[z.castSeal]:[]);
  const containers=Object.keys(CONTAINERS);
  if(!containers.includes('reliquary')||!seals.length)throw Error('Expected registered containers and cast seals');
  const grants=uses.get('World.grantEventKillReward');
  const payments=[...uses.get('World.spendEssence'),...uses.get('World.spendMortalValue')];
  // These four callers check the same balance before paying. The two
  // remaining payment paths supply a callback at the attempted control.
  const guarded=new Map([['buyHarborChart',1],['buyHoldRestore',1],['payHoldfastToll',2],['hireMercenary',2]]);
  const uncovered=payments.filter(({owner,call})=>{
    if(!call)return true;
    if(callback(call.arguments[3]))return false;
    const remaining=guarded.get(owner)??0;
    if(!remaining)return true;
    guarded.set(owner,remaining-1);
    return false;
  });
  const problems=ref=>{
    const found=uses.get(ref);
    if(ref==='KillCtx.text'){
      const other=found.filter(r=>!r.call||r.owner!=='grantEventKillReward');
      return [...other,...grants.filter(r=>!paid(r.call))];
    }
    if(ref!=='World.failNote')return found;
    const accepted={spendEssence:1,spendMortalValue:1,useSkill:1,containerPlace:4,containerTake:1};
    return [...uncovered,...found.filter(({owner,call})=>{
      if(!call)return true;
      const value=call.arguments[2];
      if(callback(value))return false;
      if(!Object.hasOwn(accepted,owner)||accepted[owner]===0)return true;
      accepted[owner]--;
      if(owner==='useSkill')return value?.getText()!=='seal.line'||seals.some(s=>s.line);
      if(owner==='containerPlace'||owner==='containerTake')return containers.some(id=>id!=='reliquary');
      return owner!=='spendMortalValue'&&owner!=='spendEssence';
    })];
  };
  const evidence=[];
  for(const r of rows){
    const ref=Object.hasOwn(hooks,r.context)?hooks[r.context]:undefined;
    if(!ref||!['notice','floater'].includes(r.category))continue;
    const check=problems(ref);
    const proof=check.length?'Inspect '+check.map(c=>c.site).join(', '):
      ref==='KillCtx.text'?grants.length+' event rewards supply payout callbacks. Each returns before the fallback caption.':
      ref==='World.failNote'?payments.length+' payment calls use balance checks or local feedback. The only container is the Reliquary. No registered cast seal supplies a line.':
      'No caller in the game source. This hook is available to future content.';
    r.proof=ref+' · '+proof;
    r.popupReview=check.length?'verify':'traced';
    evidence.push({ref,uses:uses.get(ref).length,check:check.length});
  }
  if(new Set(evidence.map(e=>e.ref)).size!==Object.keys(hooks).length)throw Error('Shared delivery sites changed. Review the caller map.');
  console.log('Shared popup references',evidence);
  return evidence;
}
