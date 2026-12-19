// GAMEPLAY-TEXT-AUDIT: discovery inventory, not a violation count or a CI gate.
// Run from any directory: node scripts/audit-gameplay-text.mjs
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import ts from 'typescript';
import { popupTopic } from './gameplay-popup-topics.mjs';
import { remainingPage } from './gameplay-popup-worklist.mjs';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const out = path.join(root, 'balance/reports/gameplay-text-audit');
const slash = s => s.replaceAll('\\', '/');
const calls = new Map([
  ['text', { category: 'floater', index: 1, min: 3 }],
  ['cry', { category: 'combat-cry', index: 1, min: 3 }],
  ['notice', { category: 'notice', index: 0, min: 1 }],
  ['slipAway', { category: 'world-announcement', index: 1, min: 2 }],
  ['beginFissure', { category: 'world-announcement', index: 1, min: 2 }],
  // fellHold takes a Boolean overrun flag, never a caption.
  ['healBy', { category: 'healing-path', index: 0, min: 1 }],
  ['tell', { category: 'wrapper-candidate', index: 0, min: 1 }],
  ['failNote', { category: 'action-refusal', index: 2, min: 3 }],
  ['completeObjective', { category: 'world-announcement', index: 0, min: 1 }],
  ['queueSpeech', { category: 'speech', index: 1, min: 2 }],
  ['damageText', { category: 'damage-number', index: 1, min: 2 }],
  ['vaultToast', { category: 'panel-toast', index: 0, min: 1 }],
  ['pushBulletin', { category: 'bulletin-writer', index: 0, min: 1 }],
  ['queueLabel', { category: 'world-label', index: 1, min: 2 }],
  ['queueLabelAt', { category: 'world-label', index: 4, min: 5 }],
  ['queueDestinationLabel', { category: 'world-label', index: 4, min: 5 }],
  ['labelSink', { category: 'world-label', index: 4, min: 5 }],
  ['fillText', { category: 'canvas-candidate', index: 0, min: 3 }],
  ['strokeText', { category: 'canvas-candidate', index: 0, min: 3 }],
]);
// Deliberately excludes generic label/name/description: status definitions and
// optional inspection prose are not evidence of an emitted combat caption.
const fields = new Set([
  'prompt', 'gatePrompt', 'choicePrompt', 'faintLine', 'announce', 'signal', 'signals', 'warn', 'note', 'noteOn', 'enterText',
  'underflowText', 'sinkText', 'breachText', 'stirText', 'text', 'toast', 'wakeText',
  'notice', 'refusal', 'waneText', 'discoveryText', 'disperseAnnounce', 'announceAll',
]);
function* files(dir) {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true }).sort((a, b) => a.name.localeCompare(b.name))) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) yield* files(full);
    else if (/\.tsx?$/.test(entry.name) && !entry.name.endsWith('.d.ts')) yield full;
  }
}
const compact = (node, source) => node?.getText(source).replace(/\s+/g, ' ').trim() ?? '';
function contextOf(node, source) {
  const names = [];
  for (let p = node.parent; p && names.length < 5; p = p.parent) {
    if (ts.isObjectLiteralExpression(p)) {
      const id = p.properties.find(v => ts.isPropertyAssignment(v) && v.name.getText(source) === 'id');
      if (id && ts.isStringLiteralLike(id.initializer)) names.unshift(id.initializer.text);
    } else if ((ts.isFunctionDeclaration(p) || ts.isMethodDeclaration(p) || ts.isClassDeclaration(p)
      || ts.isVariableDeclaration(p) || ts.isPropertyAssignment(p)) && p.name) {
      names.unshift(compact(p.name, source));
    }
  }
  return names.join(' / ') || '(module)';
}
function formOf(node) {
  if (ts.isStringLiteralLike(node)) return 'literal';
  if (ts.isTemplateExpression(node)) return 'template';
  return 'expression';
}
// An immediately adjoining, unconditional flash is worth inspecting. Cross-branch
// guesses (including callbacks and unrelated arms of an if) would give false receipts.
function adjacentEffects(call, source) {
  const stmt = call.parent;
  if (!ts.isExpressionStatement(stmt) || !ts.isBlock(stmt.parent)) return [];
  const statements = stmt.parent.statements;
  const index = statements.indexOf(stmt);
  const effects = [];
  for (const neighbor of [statements[index - 1], statements[index + 1]]) {
    if (!neighbor || !ts.isExpressionStatement(neighbor) || !ts.isCallExpression(neighbor.expression)) continue;
    const other = neighbor.expression, method = other.expression;
    if (!ts.isPropertyAccessExpression(method)) continue;
    if (method.name.text === 'flash' && other.arguments[4]) effects.push(compact(other.arguments[4], source));
    if (method.name.text === 'push' && ts.isPropertyAccessExpression(method.expression)
      && method.expression.name.text === 'flashes') {
      const arg = other.arguments[0];
      if (!arg || !ts.isObjectLiteralExpression(arg)) continue;
      const fx = arg.properties.find(p => ts.isPropertyAssignment(p) && p.name.getText(source) === 'fx');
      if (fx) effects.push(compact(fx.initializer, source));
    }
  }
  return effects;
}
// Keep wording alternatives for the review plate. Brackets stand for a value
// supplied at runtime. Never evaluate content or substitute a guessed game value.
function readings(n, source) {
  if (ts.isStringLiteralLike(n) || ts.isNumericLiteral(n)) return [n.text];
  if (ts.isParenthesizedExpression(n)) return readings(n.expression,source);
  if (ts.isConditionalExpression(n)) return [...new Set([...readings(n.whenTrue,source),...readings(n.whenFalse,source)])];
  if (ts.isTemplateExpression(n)) {
    let lines=[{text:n.head.text,conditions:{}}];
    for (const {expression,literal} of n.templateSpans) {
      const conditional=ts.isConditionalExpression(expression);
      const key=conditional ? compact(expression.condition,source) : '';
      const branches=conditional ? [expression.whenFalse,expression.whenTrue] : [expression];
      lines=lines.flatMap(line=>branches.flatMap((branch,choice)=>{
        if (key && key in line.conditions && line.conditions[key]!==choice) return [];
        const values=readings(branch,source);
        return (values.length ? values : ['‹'+compact(branch,source)+'›']).map(value=>({
          text:line.text+value+literal.text, conditions:key ? {...line.conditions,[key]:choice} : line.conditions,
        }));
      }));
    }
    return [...new Set(lines.map(line=>line.text))];
  }
  if (ts.isBinaryExpression(n)) {
    const l=readings(n.left,source), r=readings(n.right,source);
    if (n.operatorToken.kind===ts.SyntaxKind.QuestionQuestionToken || n.operatorToken.kind===ts.SyntaxKind.BarBarToken)
      return [...new Set([...l,...r])];
    if (n.operatorToken.kind===ts.SyntaxKind.PlusToken && (l.length || r.length))
      return (l.length ? l : ['‹'+compact(n.left,source)+'›']).flatMap(a=>(r.length ? r : ['‹'+compact(n.right,source)+'›']).map(b=>a+b));
  }
  return [];
}
// Feed data-driven emitters their authored variants while preserving one stable index per source site.
const bindings=[
  ['World / recallMemory','src/engine/memories.ts',['noFacet','sealed','noRoom']],
  ['World / salvageItem','src/engine/memories.ts',['noSalvage']],
  ['World / spawnPartyEchoes','src/packages/defs/mirrorkin.ts',['announce']],
  ['World / beginTraversal','src/data/traversals.ts',['text']],
  ['World / rouseOnWound','src/engine/world.ts',['toast']],
  ['World / occHost / announce','src/data/occurrences.ts',['text','notice','wakeText']],
  ['World / updateVeil','src/packages/defs/breach.ts',['deepen']],
  ['World / beginCollapse','src/packages/defs/breach.ts',['collapse']],
  ['World / updateExtraction','src/packages/defs/extraction.ts',['found']],
  ['World / settleExtraction','src/packages/defs/extraction.ts',['depleted','shattered']],
  ['World / startBoroughMuster','src/packages/defs/borough.ts',['found']],
  ['World / beginBoroughAssault','src/packages/defs/borough.ts',['assault']],
  ['World / settleBorough','src/packages/defs/borough.ts',['held','lost']],
  ['World / wispRideLands','src/packages/defs/wisplight.ts',['line']],
  ['World / feedEncounters','src/packages/defs/',['waneText']],
];
const structuralBindings=[
  ['World / onBrainPhaseEnter','phase.announce','announce','phases'],
  ['enterScriptPhase','ph.announce','announce','script'],
  ['resolveMachineLayers','rule.announce','announce','rules'],
  ['resolveMachineLayers','imp.announce','announce','impulses'],
  ['World / brittleAccrue','br.warn','warn','brittle'],
  ['World / popBrittle','br.text','text','brittle'],
  ['World / updateSquish','spec.text','text','squish'],
  ['World / douseSweep','row.text','text','douses'],
  ['UI / pageSealed','line','line','sealPanels'],
  ['begin','col.name','name','goblin_colossus'],
];
const structuredValues=new Map(),authoredByOwner=new Map();
const linkedValues=new Map();
function remember(key,node,source,rel) {
  const values=readings(node,source);
  if(!values.length)return;
  const bucket=linkedValues.get(key)??[];
  for(const value of values)bucket.push({value,file:rel,line:source.getLineAndCharacterOfPosition(node.getStart(source)).line+1});
  linkedValues.set(key,bucket);
}
function ancestor(node,test) {for(let p=node.parent;p;p=p.parent)if(test(p))return p;}
const rows = [];
let scannedFiles = 0;
for (const file of files(path.join(root, 'src'))) {
  scannedFiles++;
  const source = ts.createSourceFile(file, fs.readFileSync(file, 'utf8'), ts.ScriptTarget.Latest, true);
  const rel = slash(path.relative(root, file));
  function add(node, category, value, extra = {}) {
    const position = source.getLineAndCharacterOfPosition(node.getStart(source));
    rows.push({ file: slash(path.relative(root, file)), line: position.line + 1,
      column: position.character + 1, category, context: contextOf(node, source),
      form: formOf(value), expression: compact(value, source), readings:readings(value,source),
      ...(ts.isCallExpression(node) && node.arguments.includes(value) ? { argument:[value.getStart(source),value.end] } : {}),
      ...extra });
  }
  const owners=bindings.filter(([,from])=>from.endsWith('/') ? rel.startsWith(from) : rel===from);
  function visit(node) {
    if(rel==='src/engine/world.ts'&&ts.isReturnStatement(node)&&node.expression){
      const member=ancestor(node,ts.isMethodDeclaration),name=member?.name?.getText(source);
      if(['townPortalRefusal','mercOfferBlocked','memorySecondaryRefusal'].includes(name))remember(name,node.expression,source,rel);
      if(name==='mercParley'&&ts.isObjectLiteralExpression(node.expression)){
        const why=node.expression.properties.find(p=>ts.isPropertyAssignment(p)&&p.name.getText(source)==='why');
        if(why)remember(name,why.initializer,source,rel);
      }
    }
    if(rel==='src/engine/skills.ts'&&ts.isReturnStatement(node)&&node.expression&&ancestor(node,ts.isFunctionDeclaration)?.name?.text==='treeNodeRefusal')remember('treeNodeRefusal',node.expression,source,rel);
    if (ts.isCallExpression(node)) {
      const callee = node.expression;
      const member = ts.isPropertyAccessExpression(callee) || ts.isElementAccessExpression(callee);
      const method = ts.isPropertyAccessExpression(callee) ? callee.name.text
        : ts.isElementAccessExpression(callee) && ts.isStringLiteralLike(callee.argumentExpression) ? callee.argumentExpression.text
        : ts.isIdentifier(callee) ? callee.text : '';
      if(member&&method==='dismissMercenary'&&node.arguments[0])remember(method,node.arguments[0],source,rel);
      let spec = member ? calls.get(method) : undefined;
      if (member && method === 'say' && /\/puzzles\.ts$/.test(rel)) spec = { category: 'puzzle-prompt', index: 1, min: 2 };
      if (member && method === 'announce') spec = { category: 'world-announcement', index: node.arguments.length >= 4 ? 2 : 0, min: 1 };
      if (member && method === 'say' && rel.startsWith('src/packages/')) spec = { category: 'bulletin-writer', index: 0, min: 1 };
      if (!member && method === 'notePickup') spec = { category: 'pickup-feed', index: 2, min: 3 };
      if (spec && node.arguments.length >= spec.min) {
        const extra = { receiver: member ? compact(callee.expression, source) : '', method };
        if(method==='text'&&rel==='src/engine/scenes.ts') {
          const stage=ancestor(node,p=>ts.isCallExpression(p)&&p.expression.getText(source)==='registerSceneStage');
          if(stage&&ts.isStringLiteralLike(stage.arguments[0]))extra.sceneStage=stage.arguments[0].text;
        }
        if (method === 'text') {
          extra.kind = compact(node.arguments[4], source) || '(untyped)';
          extra.color=compact(node.arguments[2],source); extra.size=compact(node.arguments[3],source) || '13';
        }
        if (method === 'text' || method === 'cry' || spec.category === 'puzzle-prompt') {
          extra.anchor = compact(node.arguments[0], source);
          extra.adjacentEffects = adjacentEffects(node, source);
        }
        if(method==='healBy' && ts.isCallExpression(node.parent) && node.parent.expression.getText(source)==='paidRecovery')
          extra.recoveryKey=node.parent.arguments[2]?.text;
        if (method === 'notice') extra.kind = compact(node.arguments[3], source) || "'world'";
        if (method === 'cry') {
          extra.kind = "'combat'";
          extra.voice = compact(node.arguments[4], source) || '(none)';
        }
        const value = node.arguments[spec.index];
        if (value.kind !== ts.SyntaxKind.NullKeyword && !(ts.isStringLiteralLike(value) && !value.text)) {
          add(node, spec.category, value, extra);
        }
      }
      if (member && method === 'grantEventKillReward' && node.arguments[1] && ts.isObjectLiteralExpression(node.arguments[1])) {
        const msg = node.arguments[1].properties.find(p => p.name?.getText(source) === 'msg');
        if (msg) add(node, 'world-announcement', msg.initializer ?? msg.name, { method });
      }
      // An overlay can queue a bulletin directly without ever calling World.notice.
      // Include computed text, shorthand {text}, and the faction producer's local output list.
      const queue = member && method === 'push' ? compact(callee.expression, source) : '';
      if (queue.endsWith('.texts')) {
        for (const arg of node.arguments) {
          if (!ts.isObjectLiteralExpression(arg)) continue;
          const prop=arg.properties.find(p=>p.name?.getText(source)==='text');
          if (prop) add(node,'field-text-writer',prop.initializer ?? prop.name,{receiver:queue,method});
        }
      }
      if (/\.(bulletins|news|notices|pending)$/.test(queue) || (rel === 'src/world/faction.ts' && queue === 'out')) {
        for (const arg of node.arguments) {
          if (!ts.isObjectLiteralExpression(arg)) continue;
          const prop = arg.properties.find(p => p.name?.getText(source) === 'text');
          if (prop) add(node, 'bulletin-writer', prop.initializer ?? prop.name, { receiver: queue, method });
        }
      }
    }
    if (ts.isPropertyAssignment(node)) {
      const name = ts.isIdentifier(node.name) || ts.isStringLiteral(node.name) ? node.name.text : '';
      if(rel==='src/data/scenes.ts'&&name==='announce'){
        const stage=ancestor(node,p=>ts.isObjectLiteralExpression(p)&&p.properties.some(k=>ts.isPropertyAssignment(k)&&k.name.getText(source)==='kind'));
        const kind=stage?.properties.find(p=>ts.isPropertyAssignment(p)&&p.name.getText(source)==='kind');
        if(kind&&ts.isStringLiteralLike(kind.initializer))remember('scene:'+kind.initializer.text,node.initializer,source,rel);
      }
      if(rel==='src/data/mu.ts'&&['veiledLine','pendingLine'].includes(name))remember('mu',node.initializer,source,rel);
      if(name==='announceBreak')remember('sealBreak',node.initializer,source,rel);
      if(rel==='src/packages/defs/gloaming.ts'&&name==='text')remember('gloaming',node.initializer,source,rel);
      if(ts.isStringLiteralLike(node.initializer)) for(const [owner,,keys] of owners) {
        if (!keys.includes(name)) continue;
        if(!authoredByOwner.has(owner)) authoredByOwner.set(owner,[]);
        authoredByOwner.get(owner).push({key:name,value:node.initializer.text,file:rel,
          line:source.getLineAndCharacterOfPosition(node.getStart(source)).line+1});
      }
      if(ts.isStringLiteralLike(node.initializer)&&['announce','warn','text','line','name'].includes(name)){
        const ancestry=[];
        for(let p=node.parent; p && ancestry.length<10;p=p.parent) if(ts.isPropertyAssignment(p)) ancestry.push(compact(p.name,source));
        if(name==='text'&&ancestry.includes('announce')&&(rel==='src/data/tilesets.ts'||rel==='src/packages/defs/contagion.ts'))remember('creepAnnounce',node.initializer,source,rel);
        if(name==='announce'&&rel==='src/data/tilesets.ts'&&ts.isObjectLiteralExpression(node.parent)&&node.parent.properties.some(p=>p.name?.getText(source)==='when'))remember('conditionalWildlife',node.initializer,source,rel);
        for(const [owner,expression,field,parent] of structuralBindings) if(field===name&&ancestry.includes(parent)){
          const key=owner+'|'+expression;
          if(!structuredValues.has(key))structuredValues.set(key,[]);
          structuredValues.get(key).push({value:node.initializer.text,file:rel,line:source.getLineAndCharacterOfPosition(node.getStart(source)).line+1});
        }
      }
      if (fields.has(name)) {
        // Data fields are candidates only; trace the consumer before triage.
        // Include object-valued signal maps, but omit numeric/layout text fields.
        const value = node.initializer;
        if (ts.isStringLiteralLike(value) || ts.isTemplateExpression(value)) {
          add(node, 'data-candidate', value, { field: name });
        } else if (['signals', 'announce', 'text'].includes(name) && ts.isObjectLiteralExpression(value)) {
          for (const p of value.properties) {
            if (ts.isPropertyAssignment(p) && (ts.isStringLiteralLike(p.initializer) || ts.isTemplateExpression(p.initializer))
              && !fields.has(p.name.getText(source)) && !['color', 'ink', 'channel'].includes(p.name.getText(source))) {
              add(p, 'data-candidate', p.initializer, { field: name + '.' + p.name.getText(source) });
            }
          }
        }
      }
    }
    ts.forEachChild(node, visit);
  }
  visit(source);
}
for(const row of rows) if(row.category==='floater') {
  const values=authoredByOwner.get(row.context)?.filter(v=>(row.context==='World / occHost / announce'||row.expression.split(/[^a-zA-Z_0-9]+/).includes(v.key)))??[];
  values.push(...(structuredValues.get(row.context+'|'+row.expression)??[]));
  const relay={ 'World / fellHold':'fellHold','World / slipAway':'slipAway','World / grantEventKillReward':'grantEventKillReward','World / cry':'cry' }[row.context];
  if(relay) for(const call of rows) if(call.method===relay) for(const value of call.readings)
    values.push({value,file:call.file,line:call.line});
  const resolved={
    'World / castTownPortal|reason':'townPortalRefusal','World / updateMercOutpost|parley.why':'mercParley',
    'World / hireMercenary|blocked':'mercOfferBlocked','World / dismissMercenary|note':'dismissMercenary',
    'World / breakArenaSeal|line':'sealBreak','World / updateGloaming|row.text':'gloaming',
  }[row.context+'|'+row.expression]??(row.sceneStage&&['s.announce','row.announce'].includes(row.expression)?'scene:'+row.sceneStage:
    row.file==='src/engine/scenes.ts'&&row.expression==='line'?'mu':undefined);
  values.push(...(linkedValues.get(resolved)??[]));
  if(row.context==='World / pickTreeNode'&&row.expression==='sealed')values.push(...(linkedValues.get('memorySecondaryRefusal')??[]),...(linkedValues.get('treeNodeRefusal')??[]));
  if(row.context==='World / installCreepFront / announce')values.push(...(linkedValues.get('creepAnnounce')??[]));
  if(row.context==='World / liteRegenSweep'&&row.expression==='an.text')values.push(...(linkedValues.get('conditionalWildlife')??[]));
  if(row.context==='World / killCtx / text')for(const site of rows){
    if(site.category==='floater'&&site.receiver==='ctx')for(const value of site.readings)values.push({value,file:site.file,line:site.line});
  }
  if(values?.length){
    row.readings=[...new Set([...row.readings,...values.map(v=>v.value)])];
    row.readingSources=values;
  }
}
// Attach the caller evidence before writing either inventory.
if(process.argv.includes('--symbols')){
  const {tracePopupCallers}=await import('./audit-popup-callers.mjs');
  tracePopupCallers(root,rows);
}
const topics = new Map();
for (const row of rows) {
  const topic = popupTopic(row);
  if (!topic) continue;
  row.topic = topic;
  if (!topics.has(topic)) topics.set(topic, []);
  topics.get(topic).push(row);
}
const categories = [...new Set(rows.map(r => r.category))];
const counts = Object.fromEntries(categories.map(c => [c, rows.filter(r => r.category === c).length]));
const limitations = [
  'Static candidate sites, not distinct messages, live encounter counts, or confirmed violations.',
  'The broad scan matches method names. With --symbols the shared popup check also resolves typed references. Runtime conditions still need review.',
  'Wrappers and their downstream calls overlap. Never add categories as a unique-message total.',
  'Data candidates may be unused or reference text; dynamic expressions can emit many different messages.',
  'Direct canvas text includes numbers, names, HUD and optional reference surfaces.',
  'The field register names a visual only if its flash is an immediately adjacent statement in the same block. Many cues live on an actor, in another handler, or in the renderer.',
  'Includes known indirect routes, literal bracket calls, queued world labels, and the Vault DOM toast. Arbitrary aliases, dynamic method names, other DOM templates, external mods, and runtime reachability require inspection.',
  'No runtime files are changed; removing a caption requires a verified replacement cue.',
];
const result = { schemaVersion: 3, scannedRoot: 'src', scannedFiles, counts, limitations, rows };
fs.mkdirSync(out, { recursive: true });
fs.writeFileSync(path.join(out, 'inventory.json'), JSON.stringify(result, null, 2) + '\n');
const cell = value => String(value ?? '').replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;').replaceAll('|', '&#124;').replaceAll('`', '&#96;').replace(/\r?\n/g, ' ');
const lines = [
  '# Gameplay text discovery inventory', '',
  'Regenerate: `node scripts/audit-gameplay-text.mjs`.', '',
  '[Popup register by gameplay topic](popups.md) · [Curated migration backlog](../../../docs/design/gameplay-text-audit.md).', '',
  ...limitations.map(s => `- ${s}`), '',
  `Scanned ${scannedFiles} TypeScript source files.`, '',
  '| Category | Candidate sites |', '|---|---:|',
  ...Object.entries(counts).map(([c, n]) => `| [${c}](#${c}) | ${n} |`), '',
];
for (const category of categories) {
  lines.push(`## ${category}`, '', '| Source | Context | Text / expression | Kind / voice / field |', '|---|---|---|---|');
  for (const r of rows.filter(r => r.category === category)) {
    const href = slash(path.relative(out, path.join(root, r.file)));
    lines.push(`| [${r.file}:${r.line}](${href}#L${r.line}) | ${cell(r.context)} | ${cell(r.expression)} | ${cell([r.method, r.kind, r.voice, r.field].filter(Boolean).join(' / '))} |`);
  }
  lines.push('');
}
fs.writeFileSync(path.join(out, 'inventory.md'), lines.join('\n'));
// Narrow the review queue without deleting evidence from the full register.
// Count at the delivery site. A failNote call and its downstream text() are
// different views of the same path. Never add the two subtotals together.
const directSites=rows.filter(r=>r.category==='floater'||r.category==='notice');
const readoutTags=new Set(["'dmg'","'healing'","'xp'","'pickup'","'gains'","'zoneTitle'"]);
const isReadout=r=>r.category==='floater'&&(readoutTags.has(r.kind)
  || /^`×\${(?:torn|tramples)\}`$/.test(r.expression));
const popupQueue=directSites.filter(r=>!isReadout(r));
const refusalSites=rows.filter(r=>r.category==='action-refusal'&&!r.expression.startsWith('() =>'));
const popupReview={directSites:directSites.length,readouts:directSites.length-popupQueue.length,
  toInspect:popupQueue.length,refusalInputs:refusalSites.length};
const register = [
  '# In-game text popups by gameplay topic', '',
  '[Browse the animation shortlist](remaining.html)', '',
  '[Reviewed events and visual replacements](../../../docs/design/gameplay-text-audit.md) · [Full inventory including authored text and Canvas](inventory.md)', '',
  'Every row identifies an emitter, its literal or expression, and its owner. Field popups include their anchor and any immediately adjoining named flash. A blank visual column calls for tracing the behavior. Topics can contain both event narration and useful information. Shared paths also appear under their callers.', '',
  `**${popupReview.toInspect} direct sites classified** across combat, exploration, progression and transactions. The scan found ${counts.floater} floating text and ${counts.notice} notice calls. It set aside ${popupReview.readouts} damage, healing, XP, swarm count, pickup, gain and zone title readouts. Mixed text and XP stays in the queue.`, '',
  `Another view shows ${popupReview.refusalInputs} possible text inputs to the shared action refusal handler. This overlaps the direct count. Some calls are fallback paths or pass through content that already has a visual. Counts describe code locations, not unique live captions or confirmed defects.`, '',
  '| Topic | Sites |', '|---|---:|',
];
const sections = [...topics].sort(([a], [b]) => a.localeCompare(b));
for (const [i, [topic, entries]] of sections.entries()) register.push(`| [${cell(topic)}](#topic-${i + 1}) | ${entries.length} |`);
for (const [i, [topic, entries]] of sections.entries()) {
  register.push('', `<a id="topic-${i + 1}"></a>`, '', `## ${topic}`, '',
    '| Text or expression | Game source | Delivery and anchor | Adjacent visual |', '|---|---|---|---|');
  for (const r of entries) {
    const href = slash(path.relative(out, path.join(root, r.file)));
    register.push(`| ${cell(r.expression)} | [${cell(r.context)} · ${path.basename(r.file)}:${r.line}](${href}#L${r.line}) | ${cell([r.category, r.anchor].filter(Boolean).join(' · '))} | ${cell(r.adjacentEffects?.join(', '))} |`);
  }
}
fs.writeFileSync(path.join(out, 'popups.md'), register.join('\n') + '\n');
// --symbols adds the registered status and Wardrobe census to the source scan.
const inspections=process.argv.includes('--symbols')
  ? (await import('./audit-combat-symbols.mjs')).combatInspection(root,rows) : [];
if(process.argv.includes('--compare-main')){
  const {compareMain}=await import('./audit-combat-symbols.mjs');
  inspections.push(...compareMain(root));
}
fs.writeFileSync(path.join(out, 'remaining.html'), remainingPage(popupQueue, refusalSites, popupReview,rows,inspections,
  ['combat-symbols','combat-symbols-game'].every(name=>fs.existsSync(path.join(out,name+'.png'))),
  ['recovery-scenes','recovery-marks'].every(name=>fs.existsSync(path.join(out,name+'.png')))));
console.log(JSON.stringify({ scannedFiles, counts, popupReview, output: slash(path.relative(root, out)) }, null, 2));

// Optional companion to an existing portable gallery. Only link validated,
// paired encounters. The source report remains usable on its own.
const gallery=process.argv.find(a=>a.startsWith('--gallery-dir='))?.slice('--gallery-dir='.length);
if(gallery){
  const dir=path.resolve(gallery);
  const library=fs.readFileSync(path.join(dir,'index.html'),'utf8');
  if(!library.includes('id="payload"'))throw Error('Not a combat review');
  const {cases}=await import('../balance/affliction-rim-review.cjs');
  const pairIds=new Set();
  for(const match of library.matchAll(/<script type="application\/json" data-encounter>(\{"id":"rim-.*?\})<\/script>/g)){
    const entry=JSON.parse(match[1]);
    if(entry.originalMotion&&entry.motion)pairIds.add(entry.id);
  }
  const clips=cases.filter(c=>pairIds.has(c.id));
  if(clips.length!==cases.length)throw Error('Rebuild the affliction comparisons first');
  const images=['combat-symbols','combat-symbols-game','recovery-scenes','recovery-marks'];
  const exists=name=>fs.existsSync(path.join(dir,name+'.png'));
  const page=remainingPage(popupQueue,refusalSites,popupReview,rows,inspections,
    images.slice(0,2).every(exists),images.slice(2).every(exists),clips);
  fs.writeFileSync(path.join(dir,'remaining.html'),page.replace('href="./popups.md">Source register','href="./index.html">All encounters'));
  console.log('Linked',clips.length,'paired affliction encounters.');
}
