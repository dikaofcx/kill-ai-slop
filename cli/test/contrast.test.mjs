import { test } from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
const bin = path.resolve(here, '../index.mjs');
const run = (args, options = {}) => spawnSync(process.execPath, [bin, 'contrast', ...args], { encoding: 'utf8', ...options });
const tempDir = () => fs.realpathSync.native(fs.mkdtempSync(path.join(os.tmpdir(), 'ks-contrast-')));

test('single-pair contrast keeps the legacy advisory threshold and supports purpose-specific thresholds', () => {
  const normal = run(['#777', '#fff']);
  assert.equal(normal.status, 1);
  assert.match(normal.stdout, /4\.47:1/);
  assert.match(normal.stdout, /normal text AA \(4\.5\) FAIL/);

  const large = run(['#777', '#fff', '--purpose', 'large']);
  assert.equal(large.status, 0);
  assert.match(large.stdout, /large text AA \(3\) pass/);

  const custom = run(['#777', '#fff', '--min-ratio', '4.47', '--format', 'json']);
  assert.equal(custom.status, 0);
  assert.equal(JSON.parse(custom.stdout).summary.threshold, 4.47);
});

test('palette JSON resolves named tokens, reports every pair, and returns a deterministic summary', () => {
  const dir = tempDir();
  const palette = path.join(dir, 'palette.json');
  fs.writeFileSync(palette, JSON.stringify({
    tokens: { ink: '#222222', paper: '#ffffff', muted: '#777777' },
    pairs: [
      { name: 'body copy', foreground: 'ink', background: 'paper' },
      { name: 'muted copy', foreground: 'muted', background: 'paper' },
    ],
  }));
  const result = run(['--file', palette, '--format', 'json']);
  assert.equal(result.status, 1);
  const data = JSON.parse(result.stdout);
  assert.deepEqual(data.summary, { total: 2, passed: 1, failed: 1, purpose: 'normal', threshold: 4.5 });
  assert.equal(data.results[0].foreground, '#222222');
  assert.equal(data.results[0].pass, true);
  assert.equal(data.results[1].pass, false);
  assert.equal(data.results[1].criteria.largeTextAA.pass, true);
  fs.rmSync(dir, { recursive: true, force: true });
});

test('all-pairs mode evaluates ordered token combinations without comparing a token to itself', () => {
  const dir = tempDir();
  const palette = path.join(dir, 'tokens.json');
  fs.writeFileSync(palette, JSON.stringify({ tokens: { ink: '#111', paper: '#fff', accent: '#0066cc' } }));
  const result = run(['--file', palette, '--all-pairs', '--format', 'json']);
  assert.equal(result.status, 1, result.stderr);
  const data = JSON.parse(result.stdout);
  assert.equal(data.summary.total, 6);
  assert.equal(data.summary.failed, 2);
  assert.ok(data.results.every((item) => item.foreground !== item.background));
  assert.deepEqual(data.results.map((item) => item.name), [
    'ink-on-paper', 'ink-on-accent', 'paper-on-ink', 'paper-on-accent', 'accent-on-ink', 'accent-on-paper',
  ]);
  fs.rmSync(dir, { recursive: true, force: true });
});

test('CSV output escapes commas and quotes in pair labels', () => {
  const dir = tempDir();
  const palette = path.join(dir, 'labels.json');
  fs.writeFileSync(palette, JSON.stringify([{ name: 'headline, "large"', foreground: '#000', background: '#fff' }]));
  const result = run(['--file', palette, '--format', 'csv']);
  assert.equal(result.status, 0, result.stderr);
  assert.match(result.stdout, /^name,foreground,background,ratio,purpose,threshold,pass,composited/);
  assert.match(result.stdout, /"headline, ""large""",#000,#fff/);
  fs.rmSync(dir, { recursive: true, force: true });
});

test('stdin palettes and per-pair translucent foreground compositing work without writing files', () => {
  const input = JSON.stringify([{ name: 'overlay', foreground: 'rgba(0, 0, 0, 0.5)', background: '#fff' }]);
  const result = run(['--file', '-', '--format', 'json'], { input });
  assert.equal(result.status, 1);
  const data = JSON.parse(result.stdout);
  assert.equal(data.results[0].composited, true);
  assert.ok(data.results[0].ratio > 3 && data.results[0].ratio < 5);
});

test('translucent backgrounds require a named opaque canvas and use source-over compositing', () => {
  const palette = JSON.stringify([{ foreground: '#000', background: 'rgba(255, 255, 255, 0.5)' }]);
  const missingCanvas = run(['--file', '-', '--format', 'json'], { input: palette });
  assert.equal(missingCanvas.status, 2);
  assert.match(missingCanvas.stderr, /explicit opaque --composite-on/i);

  const withCanvas = run(['--file', '-', '--composite-on', '#fff', '--format', 'json'], { input: palette });
  assert.equal(withCanvas.status, 0, withCanvas.stderr);
  assert.equal(JSON.parse(withCanvas.stdout).results[0].composited, true);
});

test('purpose graphical uses the non-text 3:1 threshold and custom thresholds are bounded', () => {
  assert.equal(run(['#777', '#fff', '--purpose', 'graphical']).status, 0);
  assert.equal(run(['#777', '#fff', '--min-ratio', '21.01']).status, 2);
  assert.equal(run(['#777', '#fff', '--purpose', 'decorative']).status, 2);
});

test('invalid palettes, options, and missing files fail with usage status 2', () => {
  assert.equal(run(['--file', '-', '--format', 'yaml'], { input: '[]' }).status, 2);
  assert.equal(run(['--file', '-', '--format', 'json'], { input: '{broken' }).status, 2);
  assert.equal(run(['--file', '-', '--format', 'json'], { input: JSON.stringify([{ foreground: '#fff' }]) }).status, 2);
  assert.equal(run(['--file', 'missing-palette.json', '--format', 'json']).status, 2);
  assert.equal(run(['#fff']).status, 2);
  assert.equal(run(['#fff', '#000', '--all-pairs']).status, 2);
});

test('alpha colors reject a translucent canvas and malformed token maps', () => {
  const malformed = run(['--file', '-', '--format', 'json'], { input: JSON.stringify({ tokens: { ink: 3 }, pairs: [] }) });
  assert.equal(malformed.status, 2);
  const canvas = run(['--file', '-', '--composite-on', 'rgba(0,0,0,.5)', '--format', 'json'], {
    input: JSON.stringify([{ foreground: '#000', background: 'rgba(255,255,255,.5)' }]),
  });
  assert.equal(canvas.status, 2);
});
