import { test } from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { DEFAULT_VIEWPORTS, parseViewports } from './viewports.mjs';

const here = path.dirname(fileURLToPath(import.meta.url));

test('viewport parser retains three defaults and accepts width-only or explicit dimensions', () => {
  assert.deepEqual(parseViewports(undefined), DEFAULT_VIEWPORTS);
  assert.deepEqual(parseViewports('320,390x844'), [
    { name: 'custom-320x900', width: 320, height: 900 },
    { name: 'custom-390x844', width: 390, height: 844 },
  ]);
});

test('viewport parser rejects malformed, duplicate, and out-of-range sizes', () => {
  for (const invalid of [' ', '320,,390', '320/800', '320x', '239', '7681', '360x319', '360x4321', '360,360x900']) {
    assert.throws(() => parseViewports(invalid), TypeError, invalid);
  }
});

test('browser runner validates custom viewport lists before spawning a browser', () => {
  const runner = path.join(here, 'run.mjs');
  const bad = spawnSync(process.execPath, [runner, '--url', 'https://example.test', '--viewports', 'invalid'], { encoding: 'utf8' });
  assert.equal(bad.status, 2);
  assert.match(bad.stderr, /invalid viewport/);
  const goodHelp = spawnSync(process.execPath, [runner, '--help'], { encoding: 'utf8' });
  assert.equal(goodHelp.status, 0);
  assert.match(goodHelp.stdout, /--viewports/);
});
