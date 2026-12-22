#!/usr/bin/env node
// List the symbols of a file, or the files of a folder, with line ranges, so only the needed range is read.
// Usage: node outline.mjs <file-or-directory> [...] [--match text]
import { readdirSync, readFileSync, statSync, realpathSync } from 'node:fs';
import { extname, join, relative } from 'node:path';
import { pathToFileURL } from 'node:url';

const USAGE = 'Usage: node outline.mjs <file-or-directory> [...] [--match text]';
const SKIP = new Set(['node_modules', 'dist', 'build', 'out', 'vendor', 'coverage', '__pycache__', 'venv']);
const JS = [/^(\s{0,4})(?:export\s+)?(?:default\s+)?(?:abstract\s+)?(?:async\s+)?(?:function\*?|class|interface|enum|namespace)\s+[\w$]+/, /^(?:export\s+)?type\s+[\w$]+/, /^(?:export\s+)?(?:const|let|var)\s+[\w$]+\s*(?::[^=]+)?=\s*(?:async\s*)?(?:\([^)]*\)?|[\w$]+)\s*(?::[^=]+)?(?:=>|$)|^export\s+(?:const|let)\s+[\w$]+/, /^\s{2,4}(?:(?:public|private|protected|static|async|get|set|readonly|override)\s+)*#?[\w$]+\s*(?:<[^>]*>)?\([^)]*\)\s*(?::[^{]+)?\{\s*$/, /^\s*(?:describe|it|test)(?:\.\w+)?\(\s*['"`]/];
const RULES = {
  '.py': [/^\s*(?:async\s+)?(?:def|class)\s+\w+/], '.php': [/^\s*(?:(?:abstract|final|public|private|protected|static)\s+)*(?:function|class|interface|trait|enum)\s+&?\w+/, /^\s*add_(?:action|filter|shortcode)\(/],
  '.go': [/^(?:func|type)\s+/], '.rs': [/^\s*(?:pub(?:\([^)]*\))?\s+)?(?:async\s+)?(?:fn|struct|enum|trait|impl|mod)\b/], '.rb': [/^\s*(?:def|class|module)\s+/],
  '.md': [/^#{1,4}\s+/], '.mdx': [/^#{1,4}\s+/], '.css': [/^@(?:layer|media|theme|keyframes|container)\b.*\{/, /^[.#:a-z[][^{};]*\{/i], '.scss': [/^(?:@mixin|@media|[.#:a-z[])[^{};]*\{/i], '.sql': [/^\s*(?:create|alter)\s+(?:or\s+replace\s+)?(?:table|view|function|index|unique\s+index|policy|type|trigger)\b/i],
};
for (const ext of ['.js', '.jsx', '.ts', '.tsx', '.mjs', '.cjs', '.mts', '.vue', '.svelte', '.astro']) RULES[ext] = JS;
const KEYWORD = /^\s*(?:if|for|while|switch|catch|return|else|do|with)\b/;

export function outline(text, extension) {
  const rules = RULES[extension], lines = text.replace(/\r\n?/g, '\n').split('\n');
  if (!rules) return { total: lines.length, symbols: [] };
  const symbols = [], markdown = /^\.mdx?$/.test(extension);
  let fenced = false;
  lines.forEach((line, i) => {
    if (markdown && /^\s*(?:```|~~~)/.test(line)) fenced = !fenced;
    if (fenced || line.length > 400 || KEYWORD.test(line) || !rules.some(r => r.test(line))) return;
    symbols.push({ start: i + 1, depth: markdown ? /^#+/.exec(line)[0].length - 1 : Math.floor(/^\s*/.exec(line)[0].replace(/\t/g, '    ').length / 2), text: line.trim().replace(/\s*\{\s*$/, '').slice(0, 110) });
  });
  symbols.forEach((s, i) => { // a symbol ends just before the next one at the same or a shallower depth
    const next = symbols.slice(i + 1).find(n => n.depth <= s.depth);
    let end = next ? next.start - 1 : lines.length;
    while (end > s.start && !lines[end - 1].trim()) end -= 1;
    s.end = end;
  });
  return { total: lines.length, symbols };
}

if (process.argv[1] && import.meta.url === pathToFileURL(realpathSync(process.argv[1])).href) {
  try {
    const argv = process.argv.slice(2), at = argv.indexOf('--match');
    const match = at >= 0 ? argv.splice(at, 2)[1]?.toLowerCase() : null;
    if (!argv.length || argv.some(a => a.startsWith('--')) || (at >= 0 && !match)) throw new Error('Expected a file or directory');
    for (const target of argv) {
      if (statSync(target).isFile()) {
        const { total, symbols } = outline(readFileSync(target, 'utf8'), extname(target).toLowerCase());
        const list = match ? symbols.filter(s => s.text.toLowerCase().includes(match)) : symbols;
        console.log(`${target}  ${total} lines, ${symbols.length} symbols`);
        for (const s of list.slice(0, 150)) console.log(`  ${`${s.start}-${s.end}`.padEnd(11)} ${'  '.repeat(Math.min(3, s.depth))}${s.text}`);
        if (list.length > 150) console.log(`  and ${list.length - 150} more; narrow with --match`);
        continue;
      }
      const rows = [];
      (function visit(dir) {
        for (const entry of readdirSync(dir, { withFileTypes: true })) {
          const path = join(dir, entry.name);
          if (entry.isSymbolicLink()) continue;
          if (entry.isDirectory()) { if (!SKIP.has(entry.name) && !entry.name.startsWith('.')) visit(path); }
          else if (RULES[extname(entry.name).toLowerCase()] && statSync(path).size < 2_000_000) {
            const { total, symbols } = outline(readFileSync(path, 'utf8'), extname(entry.name).toLowerCase());
            const hits = match ? symbols.filter(s => s.text.toLowerCase().includes(match)) : [];
            if (!match || hits.length) rows.push({ file: relative(target, path).replace(/\\/g, '/'), total, count: symbols.length, hits });
          }
        }
      })(target);
      rows.sort((a, b) => match ? a.file.localeCompare(b.file) : b.total - a.total);
      console.log(`${target}  ${rows.length} files${match ? ` with symbols matching "${match}"` : ', longest first'}`);
      for (const r of rows.slice(0, 80)) { console.log(`  ${String(r.total).padStart(5)} lines ${String(r.count).padStart(4)} symbols  ${r.file}`); for (const h of r.hits.slice(0, 10)) console.log(`        ${h.start}-${h.end}  ${h.text}`); }
      if (rows.length > 80) console.log(`  and ${rows.length - 80} more; narrow the folder or use --match`);
    }
  } catch (error) { console.error(`outline: ${error.message}\n${USAGE}`); process.exitCode = 2; }
}
