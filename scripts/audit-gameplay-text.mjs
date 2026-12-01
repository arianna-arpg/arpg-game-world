// GAMEPLAY-TEXT-AUDIT: discovery inventory, not a violation count or a CI gate.
// Run from any directory: node scripts/audit-gameplay-text.mjs
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import ts from 'typescript';
import { popupTopic } from './gameplay-popup-topics.mjs';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const out = path.join(root, 'balance/reports/gameplay-text-audit');
const slash = s => s.replaceAll('\\', '/');
const calls = new Map([
  ['text', { category: 'floater', index: 1, min: 3 }],
  ['cry', { category: 'combat-cry', index: 1, min: 3 }],
  ['notice', { category: 'notice', index: 0, min: 1 }],
  ['slipAway', { category: 'world-announcement', index: 1, min: 2 }],
  ['beginFissure', { category: 'world-announcement', index: 1, min: 2 }],
  ['fellHold', { category: 'world-announcement', index: 1, min: 2 }],
  ['tell', { category: 'wrapper-candidate', index: 0, min: 1 }],
  ['failNote', { category: 'action-refusal', index: 2, min: 3 }],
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
  'announce', 'signal', 'signals', 'warn', 'note', 'noteOn', 'enterText',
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
      form: formOf(value), expression: compact(value, source), ...extra });
  }
  function visit(node) {
    if (ts.isCallExpression(node)) {
      const callee = node.expression;
      const member = ts.isPropertyAccessExpression(callee) || ts.isElementAccessExpression(callee);
      const method = ts.isPropertyAccessExpression(callee) ? callee.name.text
        : ts.isElementAccessExpression(callee) && ts.isStringLiteralLike(callee.argumentExpression) ? callee.argumentExpression.text
        : ts.isIdentifier(callee) ? callee.text : '';
      let spec = member ? calls.get(method) : undefined;
      if (member && method === 'say' && /\/puzzles\.ts$/.test(rel)) spec = { category: 'puzzle-prompt', index: 1, min: 2 };
      if (member && method === 'announce') spec = { category: 'world-announcement', index: node.arguments.length >= 4 ? 2 : 0, min: 1 };
      if (member && method === 'say' && rel.startsWith('src/packages/')) spec = { category: 'bulletin-writer', index: 0, min: 1 };
      if (!member && method === 'notePickup') spec = { category: 'pickup-feed', index: 2, min: 3 };
      if (spec && node.arguments.length >= spec.min) {
        const extra = { receiver: member ? compact(callee.expression, source) : '', method };
        if (method === 'text') extra.kind = compact(node.arguments[4], source) || '(untyped)';
        if (method === 'text' || method === 'cry' || spec.category === 'puzzle-prompt') {
          extra.anchor = compact(node.arguments[0], source);
          extra.adjacentEffects = adjacentEffects(node, source);
        }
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
  'Calls are matched by method spelling, not TypeScript receiver types. Review each consumer.',
  'Wrappers and their downstream calls overlap. Never add categories as a unique-message total.',
  'Data candidates may be unused or reference text; dynamic expressions can emit many different messages.',
  'Direct canvas text includes numbers, names, HUD and optional reference surfaces.',
  'The field register names a visual only if its flash is an immediately adjacent statement in the same block. Many cues live on an actor, in another handler, or in the renderer.',
  'Includes known indirect routes, literal bracket calls, queued world labels, and the Vault DOM toast. Arbitrary aliases, dynamic method names, other DOM templates, external mods, and runtime reachability require inspection.',
  'No runtime files are changed; removing a caption requires a verified replacement cue.',
];
const result = { schemaVersion: 2, scannedRoot: 'src', scannedFiles, counts, limitations, rows };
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
const register = [
  '# In-game text popups by gameplay topic', '',
  '[Reviewed events and visual replacements](../../../docs/design/gameplay-text-audit.md) · [Full inventory including authored text and Canvas](inventory.md)', '',
  'Every row identifies an emitter, its literal or expression, and its owner. Field popups include their anchor and any immediately adjoining named flash. A blank visual column calls for tracing the behavior. Topics can contain both event narration and useful information. Shared paths also appear under their callers.', '',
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
console.log(JSON.stringify({ scannedFiles, counts, output: slash(path.relative(root, out)) }, null, 2));
