#!/usr/bin/env node
// Find generated-looking patterns in front-end source. No dependencies.
// Usage: node slop-scan.mjs [--changed] [--json] [--strict] <file-or-directory> [...]
// Hits are places to look, not verdicts. Acknowledge a deliberate use with a comment that gives
// the reason, on the same line or the line above:  slop-ok: live socket status
import { execFileSync } from 'node:child_process';
import { readdirSync, readFileSync, realpathSync, statSync } from 'node:fs';
import { extname, join, relative, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';

const USAGE = 'Usage: node slop-scan.mjs [--changed] [--json] [--strict] <file-or-directory> [...]';
const EXTENSIONS = new Set(['.html', '.htm', '.css', '.scss', '.sass', '.less', '.js', '.jsx', '.ts', '.tsx', '.mjs', '.vue', '.svelte', '.astro', '.php', '.twig', '.liquid', '.erb', '.mdx']);
const SKIP = new Set(['node_modules', 'dist', 'build', 'out', 'vendor', 'coverage', '__snapshots__', 'storybook-static']);
const HUE = '(?:purple|violet|indigo|fuchsia|pink|blue|cyan|sky|rose)';

// "remove" = a stock motif, gone unless someone asked for it. "decide" = fine when it was a decision.
export const LINE_RULES = [
  ['gradient-text', 'remove', /\bbg-clip-text\b|background-clip:\s*text/, 'Solid color; emphasize with size, weight, or position.'],
  ['stock-gradient', 'remove', new RegExp(`\\bfrom-${HUE}-\\d{2,3}\\b[^"'\`]*\\b(?:via|to)-${HUE}-\\d{2,3}`), 'A flat color taken from the subject.'],
  ['starter-violet', 'remove', /#(?:6366f1|8b5cf6|7c3aed|a855f7|4f46e5|818cf8|a78bfa|c084fc|9333ea)\b/i, 'The project\'s own accent, as a token.'],
  ['starter-palette', 'decide', /\b(?:bg|text|border|ring|from|to|via|fill)-(?:indigo|violet|purple|fuchsia)-\d{2,3}\b/, 'Confirm it is the approved brand color, then name it as a role.'],
  ['glass', 'remove', /\bbackdrop-blur\b|\bbackdrop-blur-(?!none)\w+|backdrop-filter:[^;]*blur/, 'An opaque surface; blur only a bar that content scrolls under.'],
  ['glow', 'remove', new RegExp(`\\bshadow-${HUE}-\\d{2,3}|box-shadow:\\s*0\\s+0\\s+\\d{2,}px|\\bshadow-\\[0_0_\\d{2,}px`), 'A neutral shadow from one light direction, or none.'],
  ['blob', 'remove', /\bblur-(?:2xl|3xl)\b|\bblur-\[\d{2,3}px\]|filter:\s*blur\((?:[4-9]\d|\d{3,})px\)/, 'Remove the atmosphere; show the subject.'],
  ['accent-stripe', 'remove', /\bborder-[ltrbse]-(?:4|8)\b|border-(?:left|top|inline-start|block-start):\s*[3-9]px\s+solid/, 'Separate by tone, label, or placement.'],
  ['hover-lift', 'remove', /\bhover:(?:scale-1(?:0[1-9]|[1-9]\d)|-translate-y-)/, 'A tone or border change, on real controls only.'],
  ['transition-all', 'remove', /\btransition-all\b|transition(?:-property)?:\s*all\b/, 'Name the properties that change.'],
  ['endless-loop', 'decide', /\banimate-(?:pulse|ping|bounce|float|shimmer|gradient|marquee)\b|animation(?:-iteration-count)?:[^;]*\binfinite\b/, 'Keep only for real, ongoing progress or live status.'],
  ['overshoot', 'remove', /cubic-bezier\(\s*[\d.]+\s*,\s*-?[\d.]+\s*,\s*[\d.]+\s*,\s*1\.[1-9]|\bease-(?:bounce|elastic)\b|bounce:\s*0\.[4-9]/, 'A plain ease-out.'],
  ['scroll-reveal', 'decide', /\bwhileInView\b|data-aos=|\banimate-fade-(?:in|up)\b|fadeInUp|\bscroll-reveal\b/, 'Content visible on load; animate state changes.'],
  ['gimmick', 'remove', /react-countup|<CountUp|typewriter|TypeAnimation|typed\.js|tsparticles|particles\.js|vanilla-tilt|<marquee|react-fast-marquee|cursor-follower/i, 'Show the content directly.'],
  ['filler-icon', 'decide', /import\s*\{[^}]*\b(?:Sparkles?|Wand2?|WandSparkles|Rocket|Zap|Brain|Bot)\b[^}]*\}\s*from\s*['"](?:lucide|@heroicons|react-icons|@tabler|@phosphor)/, 'Name the capability in words.'],
  ['emoji', 'decide', /[\u{1F300}-\u{1FAFF}\u{2728}\u{26A1}\u{2B50}\u{2705}]/u, 'Words, or the project\'s icon set.'],
  ['fake-proof', 'remove', /trusted by\s+(?:over\s+)?[\d,.]+\s*[km+]?|\b\d{1,3}(?:,\d{3})*[km]?\+\s+(?:happy\s+)?(?:users|customers|teams|developers|companies)|loved by (?:developers|teams|thousands)|\b4\.[89]\s*(?:\/\s*5|stars?\b)/i, 'A sourced figure, or nothing.'],
  ['placeholder', 'remove', /\b(?:John|Jane) (?:Doe|Smith)\b|\bSarah Chen\b|\bAcme(?: Inc| Corp)?\b|lorem ipsum/i, 'Real content, or realistic data labeled as sample.'],
  ['vague-action', 'decide', />\s*(?:Get started|Learn more|Click here|Submit|Read more)\s*(?:→|&rarr;)?\s*</i, 'A verb and its object: what happens next.'],
  ['eyebrow', 'decide', /\buppercase\b[^"'`]*\btracking-(?:wide|wider|widest|\[)|\btracking-(?:wide|wider|widest|\[)[^"'`]*\buppercase\b/, 'Keep only where it orients: a category, step, or date.'],
  ['mobile-vh', 'decide', /(?<!max-)height:\s*100vh\b|\b(?:min-)?h-screen\b/, 'svh or dvh; 100vh hides content under mobile browser bars.'],
  ['important', 'decide', /!important/, 'Fix the cascade.'],
];
const COPY = [
  ['stock-phrase', 'remove', /\b(?:unlock(?:s|ing)? (?:the|your|new)|unleash|supercharg\w+|seamless(?:ly)?|effortless(?:ly)?|revolutioni[sz]\w+|next-gen(?:eration)?|cutting-edge|state-of-the-art|game-chang\w+|world-class|best-in-class|all-in-one|elevate your|empower(?:s|ing)? (?:you|your|teams|businesses)|(?:to|take \w+ to) the next level|say goodbye to|reimagined|blazing(?:ly)?[- ]fast|in today's (?:fast|digital)|harness the power|streamline your)\b/i, 'Say what it does, for whom, with a fact.'],
  ['stock-phrase-ka', 'remove', /გახსენ\S* (?:\S+ )?პოტენციალ|ახალ დონეზე|რევოლუციურ|უპრობლემო გამოცდილებ|ინოვაციური გადაწყვეტ|მომავლის ტექნოლოგი|თქვენი წარმატების პარტნიორ/, 'კონკრეტული ფაქტი: რას აკეთებს, ვისთვის, რა ვადაში.'],
  ['stock-frame', 'decide', /\bnot just (?:a|an|another) [^.<>"']{3,50}(?:,|—|;) (?:it's|it is|but)|\bwhere \w+ meets \w+|\b\w+ faster\. \w+ smarter\b|\bwhether you're (?:a|an) /i, 'State the claim directly.'],
];
LINE_RULES.push(...COPY);

// Rules that need a whole CSS block: [id, level, selector test, declarations test, instead]
export const BLOCK_RULES = [
  ['hover-lift', 'remove', /:hover/, /(?:^|[;{\s])(?:transform:[^;]*(?:scale\(1\.0*[1-9]|translateY\(-)|scale:\s*1\.|translate:\s*0(?:px)?\s+-)/, 'A tone or border change, on real controls only.'],
  ['uniform-card', 'decide', /card|tile|panel/i, /border-radius:[\s\S]*box-shadow:[\s\S]*border:|border:[\s\S]*border-radius:[\s\S]*box-shadow:/, 'One means of containment: border, shadow, or tone.'],
  ['focus-removed', 'remove', /^(?!.*:focus:not\(:focus-visible\))/, /outline:\s*(?:none|0)\b(?![\s\S]*(?:outline|box-shadow|border-color):\s*(?!none|0\b))/, 'A visible :focus-visible style.'],
];

const acknowledged = (lines, i) => /slop-ok:\s*\S+/i.test(lines[i]) || (i > 0 && /slop-ok:\s*\S+/i.test(lines[i - 1]));
const lineAt = (text, index) => text.slice(0, index).split('\n').length;

export function scanText(text, file = '') {
  text = text.replace(/\r\n?/g, '\n');
  const lines = text.split('\n'), hits = [], accepted = [], seen = new Set();
  const push = (rule, level, line, instead, at = 0) => {
    if (seen.has(`${rule}:${line}`)) return;
    seen.add(`${rule}:${line}`);
    (acknowledged(lines, line - 1) ? accepted : hits).push({ rule, level, file, line, instead, text: lines[line - 1].slice(Math.max(0, at - 30), Math.max(0, at - 30) + 110).trim() });
  };
  lines.forEach((line, i) => {
    if (line.length > 3000) return; // minified or generated
    for (const [rule, level, pattern, instead] of LINE_RULES) { const at = line.search(pattern); if (at >= 0) push(rule, level, i + 1, instead, at); }
  });
  if (/\.(?:css|scss|sass|less|html?|vue|svelte|astro|php)$/i.test(file) || !file) {
    for (const match of text.matchAll(/([^{}<>;]{1,300})\{([^{}]{1,4000})\}/g)) {
      const selector = match[1].trim(), start = match.index + match[1].length - match[1].trimStart().length;
      for (const [rule, level, where, what, instead] of BLOCK_RULES) if (where.test(selector) && what.test(match[2])) push(rule, level, lineAt(text, start), instead);
    }
  }
  if (/\boutline-none\b/.test(text) && !/focus-visible:|focus:ring|focus:outline-(?!none)/.test(text)) push('focus-removed', 'remove', lineAt(text, text.search(/\boutline-none\b/)), 'A visible :focus-visible style.');
  return { hits, accepted };
}

// Signals that only show up across the whole project.
export function measureSystem(files) {
  const count = pattern => { const found = new Map(); for (const { text } of files) for (const m of text.matchAll(pattern)) found.set(m[0].toLowerCase(), (found.get(m[0].toLowerCase()) || 0) + 1); return found; };
  const notes = [], total = map => [...map.values()].reduce((a, b) => a + b, 0);
  const inComponents = files.filter(f => !/token|theme|variables|tailwind\.config|globals?\.|palette/i.test(f.file));
  const raw = new Map();
  for (const { text } of inComponents) for (const m of text.matchAll(/#[0-9a-f]{6}\b|#[0-9a-f]{3}\b(?![\w-])/gi)) raw.set(m[0].toLowerCase(), (raw.get(m[0].toLowerCase()) || 0) + 1);
  if (raw.size > 12) notes.push(`${raw.size} different hex colors outside theme files; components should use named roles.`);
  const arbitrary = count(/\b(?:p|m|gap|text|w|h|rounded|top|left)[trblxy]?-\[\d+(?:\.\d+)?(?:px|rem)\]/g);
  if (total(arbitrary) > 15) notes.push(`${total(arbitrary)} arbitrary pixel utilities (for example ${[...arbitrary.keys()].slice(0, 3).join(', ')}); the scale is being bypassed.`);
  const radius = count(/\brounded-(?:2xl|3xl)\b/g), shadow = count(/\bshadow-(?:lg|xl|2xl)\b/g);
  if (total(radius) > 12) notes.push(`${total(radius)} large radii (rounded-2xl or 3xl); choose the radius by element size.`);
  if (total(shadow) > 8) notes.push(`${total(shadow)} large shadows; keep them for menus, dialogs, and dragged items.`);
  const moves = files.some(f => /@keyframes|\banimate-|framer-motion|from ['"]motion|gsap/.test(f.text));
  if (moves && !files.some(f => /prefers-reduced-motion|useReducedMotion|motion-(?:reduce|safe):|reducedMotion/.test(f.text))) notes.push('Animation is used but nothing handles prefers-reduced-motion.');
  return notes;
}

export function collectFiles(target, files = []) {
  const stat = statSync(target);
  if (stat.isFile()) { if (EXTENSIONS.has(extname(target).toLowerCase()) && stat.size < 1_000_000 && !/\.min\.|\.(?:test|spec)\./.test(target)) files.push(target); return files; }
  for (const entry of readdirSync(target, { withFileTypes: true })) {
    if (entry.isSymbolicLink() || (entry.isDirectory() && (SKIP.has(entry.name) || entry.name.startsWith('.')))) continue;
    collectFiles(join(target, entry.name), files);
  }
  return files;
}

function changedFiles(target) {
  const cwd = statSync(target).isDirectory() ? target : resolve(target, '..');
  const git = (...args) => execFileSync('git', ['-C', cwd, ...args], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] }).split('\0').filter(Boolean);
  const root = realpathSync.native(git('rev-parse', '--show-toplevel')[0].trim());
  return new Set([...git('diff', '--name-only', '-z', '--diff-filter=d', 'HEAD'), ...git('-C', root, 'ls-files', '-o', '--exclude-standard', '-z')].map(f => resolve(root, f)));
}

export function scanPaths(targets, { changed = false, base = process.cwd() } = {}) {
  const files = [];
  for (const target of targets.map(t => resolve(t))) {
    const only = changed ? changedFiles(target) : null;
    for (const path of collectFiles(target)) if (!only || only.has(realpathSync.native(path))) files.push({ file: relative(base, path).replace(/\\/g, '/'), text: readFileSync(path, 'utf8') });
  }
  const hits = [], accepted = [];
  for (const { file, text } of files) { const found = scanText(text, file); hits.push(...found.hits); accepted.push(...found.accepted); }
  return { files: files.length, hits, accepted, system: measureSystem(files) };
}

function main(argv) {
  const flags = new Set(argv.filter(a => a.startsWith('--'))), targets = argv.filter(a => !a.startsWith('--'));
  if ([...flags].some(f => !['--changed', '--json', '--strict'].includes(f)) || !targets.length) throw new Error('Expected at least one path');
  const result = scanPaths(targets, { changed: flags.has('--changed') });
  const remove = result.hits.filter(h => h.level === 'remove');
  if (flags.has('--json')) console.log(JSON.stringify(result, null, 2));
  else {
    for (const [level, title] of [['remove', 'REMOVE unless it was asked for'], ['decide', 'DECIDE: keep only with a reason']]) {
      const groups = Map.groupBy(result.hits.filter(h => h.level === level), h => h.rule);
      if (groups.size) console.log(`\n${title}`);
      for (const [rule, group] of [...groups].sort((a, b) => b[1].length - a[1].length)) {
        console.log(`\n  ${rule} (${group.length})  instead: ${group[0].instead}`);
        for (const h of group.slice(0, 8)) console.log(`    ${h.file}:${h.line}  ${h.text}`);
        if (group.length > 8) console.log(`    and ${group.length - 8} more`);
      }
    }
    if (result.system.length) console.log(`\nSYSTEM\n${result.system.map(n => `  ${n}`).join('\n')}`);
    console.log(`\n${result.files} files: ${remove.length} to remove, ${result.hits.length - remove.length} to decide, ${result.accepted.length} acknowledged.`);
    console.log('A clean scan does not make a good design. Render it and look.');
  }
  return flags.has('--strict') && remove.length ? 1 : 0;
}

if (process.argv[1] && import.meta.url === pathToFileURL(realpathSync(process.argv[1])).href) {
  try { process.exitCode = main(process.argv.slice(2)); }
  catch (error) { console.error(`slop-scan: ${error.message}\n${USAGE}`); process.exitCode = 2; }
}
