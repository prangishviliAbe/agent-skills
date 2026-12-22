// The bundled scripts that render pages. Skipped where no Chrome, Edge, or Chromium is installed.
import test, { describe } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, rmSync, statSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { findBrowser } from '../ui-ux/scripts/browser.mjs';
import { check } from '../ui-ux/scripts/ui-check.mjs';
import { census } from '../anti-ai-slop-design/scripts/design-census.mjs';
import { judge, motionCheck } from '../premium-web-motion/scripts/motion-check.mjs';

const page = name => join(dirname(fileURLToPath(import.meta.url)), 'fixtures', name);
const options = { widths: [320, 1280], out: null, dark: false, keyboard: true, clicks: [], wait: 100 };
if (process.env.CI && process.platform === 'linux') process.env.CHROME_FLAGS ??= '--no-sandbox';

describe('rendered checks', { skip: findBrowser() ? false : 'no browser installed', concurrency: 2 }, () => {
  test('ui-check reports the planted defects', async () => {
    const report = await check({ ...options, target: page('ui-bad.html') });
    const fails = report.findings.filter(f => f.level === 'fail');
    const seen = JSON.stringify(report.findings);
    assert.ok(fails.length >= 15, `${fails.length} defects`);
    for (const expected of [/contrast/i, /overflow|wide/i, /name|label/i, /alt/i]) assert.match(seen, expected);
    assert.ok(report.stops.some(s => s.styled === false), 'a missing focus style is noticed');
  });

  test('ui-check stays quiet on a sound page', async () => {
    const report = await check({ ...options, target: page('ui-good.html') });
    assert.deepEqual(report.findings.filter(f => f.level === 'fail'), []);
    assert.ok(report.stops.length >= 3 && report.stops.every(s => s.styled && s.visible));
  });

  test('design-census measures the page and saves the three views', async t => {
    const out = mkdtempSync(join(tmpdir(), 'agent-skills-census-'));
    t.after(() => rmSync(out, { recursive: true, force: true, maxRetries: 3 }));
    const data = await census(page('slop.html'), { out });
    assert.ok(data.notes.length >= 6, JSON.stringify(data.notes));
    assert.equal(data.shots.length, 3);
    for (const shot of data.shots) assert.ok(statSync(shot).size > 5000);
  });

  test('motion-check catches a dialog that breaks when interrupted', async () => {
    const { normal } = await motionCheck(page('dialog-bug.html'), { trigger: '#o', dismiss: 'Escape' });
    assert.equal(normal.toggles, true);
    assert.equal(normal.reopenHolds, false);
  });

  test('motion-check passes a dialog that survives interruption and reduced motion', async () => {
    const { normal, reduced } = await motionCheck(page('dialog-good.html'), { trigger: '#o', dismiss: 'Escape' });
    assert.ok(normal.reopenHolds && normal.closeHolds && reduced.reopenHolds && reduced.closeHolds);
    assert.deepEqual([...judge(normal.open), ...judge(normal.close, { phase: 'close' }), ...judge(reduced.open, { reduced: true })], []);
  });
});
