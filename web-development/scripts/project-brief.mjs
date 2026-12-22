#!/usr/bin/env node
// Print what an engineer needs to know before touching a web project: stack with INSTALLED versions,
// commands, conventions, data layer, environment variable names, CI, and git state.
// Usage: node project-brief.mjs [--json] [directory]
import { execFileSync } from 'node:child_process';
import { existsSync, readdirSync, readFileSync, statSync, realpathSync } from 'node:fs';
import { basename, join, relative, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';

const USAGE = 'Usage: node project-brief.mjs [--json] [directory]';
const GROUPS = {
  framework: ['next', 'react', 'react-dom', 'vue', 'nuxt', 'svelte', '@sveltejs/kit', 'astro', '@angular/core', 'solid-js', '@remix-run/react', 'react-router', '@tanstack/react-start', 'express', 'fastify', 'hono', '@nestjs/core', 'electron', 'vite', 'typescript'],
  ui: ['tailwindcss', '@radix-ui/react-dialog', '@base-ui-components/react', '@base-ui/react', '@mui/material', '@chakra-ui/react', 'antd', 'motion', 'framer-motion', 'gsap', 'lucide-react', 'styled-components', 'class-variance-authority'],
  data: ['@prisma/client', 'prisma', 'drizzle-orm', 'kysely', 'typeorm', 'sequelize', 'mongoose', 'pg', 'postgres', 'mysql2', 'better-sqlite3', '@supabase/supabase-js', 'firebase', 'redis', 'ioredis', '@tanstack/react-query', 'swr', 'zustand', '@reduxjs/toolkit', '@trpc/server', 'graphql'],
  boundaries: ['zod', 'valibot', 'yup', 'joi', 'ajv', 'arktype', 'next-auth', '@auth/core', 'better-auth', '@clerk/nextjs', 'lucia', 'jose', 'jsonwebtoken', 'stripe', 'bullmq', 'inngest', 'next-intl', 'react-hook-form'],
  quality: ['vitest', 'jest', '@playwright/test', 'cypress', '@testing-library/react', 'eslint', '@biomejs/biome', 'prettier', 'oxlint', 'storybook'],
};
const readJson = path => { try { return JSON.parse(readFileSync(path, 'utf8').replace(/^\uFEFF/, '')); } catch { return null; } };
const readText = path => { try { return readFileSync(path, 'utf8'); } catch { return ''; } };

function installedVersion(root, name) {
  for (let dir = root; ; dir = resolve(dir, '..')) {
    const found = readJson(join(dir, 'node_modules', name, 'package.json'));
    if (found) return found.version;
    if (dir === resolve(dir, '..')) return null;
  }
}

function packageManager(root, pkg) {
  if (pkg?.packageManager) return pkg.packageManager.split('+')[0];
  for (let dir = root; ; dir = resolve(dir, '..')) {
    for (const [file, name] of [['pnpm-lock.yaml', 'pnpm'], ['yarn.lock', 'yarn'], ['bun.lock', 'bun'], ['bun.lockb', 'bun'], ['package-lock.json', 'npm']]) if (existsSync(join(dir, file))) return name;
    if (dir === resolve(dir, '..') || existsSync(join(dir, '.git'))) return pkg ? 'npm (no lockfile found)' : null;
  }
}

export function brief(directory = '.') {
  const root = resolve(directory);
  if (!statSync(root).isDirectory()) throw new Error(`${directory} is not a directory`);
  const pkg = readJson(join(root, 'package.json')), has = name => existsSync(join(root, name)), first = names => names.filter(has);
  const out = { name: pkg?.name || basename(root), manager: packageManager(root, pkg), stack: {}, warnings: [] };
  const declared = { ...pkg?.dependencies, ...pkg?.devDependencies };
  for (const [group, names] of Object.entries(GROUPS)) {
    const list = names.filter(n => declared[n]).map(n => { const version = installedVersion(root, n); return `${n} ${version || `${declared[n]} (NOT INSTALLED)`}`; });
    if (list.length) out.stack[group] = list;
  }
  if (Object.values(out.stack).flat().some(v => v.includes('NOT INSTALLED'))) out.warnings.push('Some dependencies are declared but not installed; run the install before trusting types or versions.');
  const managers = first(['pnpm-lock.yaml', 'yarn.lock', 'bun.lock', 'package-lock.json']);
  if (managers.length > 1) out.warnings.push(`Several lockfiles: ${managers.join(', ')}. Ask which one is real before installing.`);
  out.scripts = pkg?.scripts || {};
  out.node = pkg?.engines?.node || readText(join(root, '.nvmrc')).trim() || null;
  out.workspaces = Array.isArray(pkg?.workspaces) ? pkg.workspaces : pkg?.workspaces?.packages || (has('pnpm-workspace.yaml') ? ['see pnpm-workspace.yaml'] : []);
  const other = [];
  if (has('composer.json')) { const c = readJson(join(root, 'composer.json')); other.push(`PHP ${c?.require?.php || ''} (${Object.keys(c?.require || {}).filter(k => /laravel\/framework|symfony\/|woocommerce|wordpress/.test(k)).join(', ') || 'composer'})`); }
  for (const file of ['pyproject.toml', 'requirements.txt']) if (has(file)) other.push(`Python: ${[...new Set(readText(join(root, file)).match(/\b(?:django|fastapi|flask|sqlalchemy|pydantic|celery|pytest)\b[^\n"',]*/gi) || [])].slice(0, 6).join(', ') || file}`);
  if (has('go.mod')) other.push(`Go: ${readText(join(root, 'go.mod')).split('\n').filter(l => /^(?:module|go) /.test(l)).join(', ')}`);
  for (const entry of readdirSync(root).filter(f => /\.php$|^style\.css$/.test(f))) { const head = readText(join(root, entry)).slice(0, 4000), title = /^\W*(Plugin|Theme) Name:\s*(.+)$/m.exec(head); if (title) other.push(`WordPress ${title[1].toLowerCase()} "${title[2].trim()}", requires WP ${/Requires at least:\s*(\S+)/.exec(head)?.[1] || '?'}, PHP ${/Requires PHP:\s*(\S+)/.exec(head)?.[1] || '?'}`); }
  if (has('wp-config.php')) other.push('WordPress site root');
  if (other.length) out.other = other;
  const ts = readText(join(root, 'tsconfig.json'));
  if (ts) out.typescript = /"strict"\s*:\s*true/.test(ts) ? 'strict' : 'not strict';
  out.instructions = first(['AGENTS.md', 'CLAUDE.md', 'GEMINI.md', '.cursorrules', '.github/copilot-instructions.md', 'CONTRIBUTING.md', 'README.md']);
  out.config = readdirSync(root).filter(f => /^(?:next|vite|nuxt|astro|svelte|tailwind|drizzle|playwright|vitest|jest|eslint)\.config\.|^(?:docker-compose|compose)\.ya?ml$|^Dockerfile$|^(?:vercel|netlify|fly|wrangler|components|biome)\.(?:json|toml|jsonc)$/.test(f));
  const migrations = ['prisma/migrations', 'drizzle', 'migrations', 'db/migrations', 'supabase/migrations', 'database/migrations'].find(d => has(d) && statSync(join(root, d)).isDirectory());
  if (migrations) out.migrations = `${migrations} (${readdirSync(join(root, migrations)).filter(f => !/meta|lock/.test(f)).length})`;
  // Source layout, routes, and environment variable NAMES. Values in .env files are never read into the output.
  const env = new Set(), layout = {}, skip = /^(?:node_modules|\.git|\.next|dist|build|out|coverage|vendor|\.venv|venv|__pycache__|\.turbo)$/;
  let routes = 0, tests = 0, scanned = 0;
  (function visit(dir, depth) {
    for (const entry of readdirSync(dir, { withFileTypes: true })) {
      if (scanned > 5000 || entry.isSymbolicLink()) continue;
      const path = join(dir, entry.name), where = relative(root, path).replace(/\\/g, '/');
      if (entry.isDirectory()) { if (!skip.test(entry.name) && depth < 9) visit(path, depth + 1); continue; }
      if (!/\.(?:[mc]?[jt]sx?|vue|svelte|astro|py|php)$/.test(entry.name)) continue;
      scanned += 1;
      const top = where.includes('/') ? where.split('/').slice(0, where.startsWith('src/') ? 2 : 1).join('/') : '.';
      layout[top] = (layout[top] || 0) + 1;
      if (/(?:^|\/)(?:page|route)\.[jt]sx?$|(?:^|\/)pages\/.+\.(?:[jt]sx?|vue|astro)$/.test(where)) routes += 1;
      if (/\.(?:test|spec)\.|(?:^|\/)test_\w+\.py$/.test(entry.name)) tests += 1;
      if (statSync(path).size < 400_000) for (const m of readText(path).matchAll(/(?:process\.env|import\.meta\.env)\.([A-Z][A-Z0-9_]+)|(?:os\.environ(?:\.get)?|os\.getenv|getenv)\s*[[(]\s*['"]([A-Z][A-Z0-9_]+)/g)) env.add(m[1] || m[2]);
    }
  })(root, 0);
  Object.assign(out, { layout: Object.fromEntries(Object.entries(layout).sort((a, b) => b[1] - a[1]).slice(0, 10)), routes, tests, env: [...env].filter(n => !['NODE_ENV', 'DEV', 'PROD', 'MODE', 'CI'].includes(n)).sort() });
  if (scanned > 5000) out.warnings.push('Large repository: only the first 5000 source files were counted.');
  const documented = readText(join(root, '.env.example')) + readText(join(root, '.env.sample'));
  const missing = documented ? out.env.filter(n => !documented.includes(n)) : [];
  if (missing.length) out.warnings.push(`Used in code but missing from the env example: ${missing.slice(0, 8).join(', ')}`);
  if (has('.github/workflows')) out.ci = [...new Set(readdirSync(join(root, '.github/workflows')).filter(f => /\.ya?ml$/.test(f)).flatMap(f => [...readText(join(root, '.github/workflows', f)).matchAll(/^\s*(?:-\s*)?run:\s*(?!\|)(.+)$/gm)].map(m => m[1].trim())))].slice(0, 10);
  try {
    const git = (...args) => execFileSync('git', ['-C', root, ...args], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }).trim();
    const status = git('status', '--porcelain', '--', '.').split('\n').filter(Boolean);
    out.git = { branch: git('branch', '--show-current') || 'detached', uncommitted: status.length, recent: git('log', '-5', '--format=%s').split('\n') };
    if (status.length) out.warnings.push(`${status.length} uncommitted changes belong to someone; do not overwrite them.`);
  } catch { out.git = null; }
  return out;
}

if (process.argv[1] && import.meta.url === pathToFileURL(realpathSync(process.argv[1])).href) {
  try {
    const argv = process.argv.slice(2), dirs = argv.filter(a => !a.startsWith('--'));
    if (dirs.length > 1 || argv.some(a => a.startsWith('--') && a !== '--json')) throw new Error('Expected at most one directory');
    const b = brief(dirs[0]);
    if (argv.includes('--json')) console.log(JSON.stringify(b, null, 2));
    else {
      const row = (label, value) => { if (value && (!Array.isArray(value) || value.length)) console.log(`${label.padEnd(14)}${Array.isArray(value) ? value.join(', ') : value}`); };
      row('project', `${b.name}${b.manager ? `  [${b.manager}]` : ''}${b.node ? `  node ${b.node}` : ''}`);
      for (const [group, list] of Object.entries(b.stack)) row(group, list);
      row('other', b.other); row('typescript', b.typescript); row('workspaces', b.workspaces);
      row('read first', b.instructions); row('config', b.config);
      const scripts = Object.entries(b.scripts);
      if (scripts.length) { console.log('scripts'); for (const [k, v] of scripts.slice(0, 16)) console.log(`  ${k.padEnd(12)}${v.slice(0, 100)}`); }
      row('source', Object.entries(b.layout).map(([k, n]) => `${k} (${n})`)); row('routes', b.routes); row('test files', String(b.tests));
      row('migrations', b.migrations); row('env names', b.env.slice(0, 30)); row('ci runs', b.ci);
      if (b.git) { row('git', `${b.git.branch}, ${b.git.uncommitted} uncommitted`); row('recent', b.git.recent.map(s => `"${s.slice(0, 60)}"`)); }
      for (const w of b.warnings) console.log(`WARNING       ${w}`);
    }
  } catch (error) { console.error(`project-brief: ${error.message}\n${USAGE}`); process.exitCode = 2; }
}
