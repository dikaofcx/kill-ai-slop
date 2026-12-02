import { test } from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { analyzeHumanize, HUMANIZER_CATEGORIES } from '../lib/humanize.mjs';

const here = path.dirname(fileURLToPath(import.meta.url));
const bin = path.resolve(here, '..', 'index.mjs');
const run = (args, opts = {}) => spawnSync(process.execPath, [bin, ...args], { encoding: 'utf8', ...opts });
const tmp = () => fs.realpathSync.native(fs.mkdtempSync(path.join(os.tmpdir(), 'ks-hum-')));

test('humanize detects major AI prose and UX-copy categories in English and Indonesian', () => {
  const sample = [
    'Certainly! Here is your overview.',
    'In today\'s fast-paced digital world, this stands as a testament to synergy.',
    'Not just a dashboard — it\'s your control center.',
    'Experts say 10,000+ users love our 99.9% uptime.',
    'Hurry! Only 2 spots left. Click here.',
    'Speed — power — clarity — elegance in one tool.',
  ].join('\n');

  const result = analyzeHumanize(sample, { lang: 'en', ext: 'md' });
  const categories = new Set(result.findings.map((finding) => finding.category));
  for (const expected of ['chatbot-leftover', 'inflated-significance', 'rhetorical-formula', 'weasel-attribution', 'dark-pattern-copy', 'typography-tic']) {
    assert.ok(categories.has(expected), `missing category ${expected}`);
  }
  assert.ok(HUMANIZER_CATEGORIES.includes('ai-vocabulary'));
  assert.ok(HUMANIZER_CATEGORIES.includes('throat-clearing'));
  assert.ok(HUMANIZER_CATEGORIES.includes('vague-cta'));

  const indo = analyzeHumanize('Tentu! Berikut adalah lanskap digital yang terus berubah tanpa hambatan apa pun. Pelajari lebih lanjut.');
  assert.equal(indo.lang, 'id');
  assert.ok(indo.findings.length >= 1);
  assert.ok(indo.findings.every((finding) => finding.suggestion.length > 10));
});

test('humanize reports findings in stable source order', () => {
  const result = analyzeHumanize('Click here for seamless synergy.\nIn conclusion, delve into the tapestry.', { lang: 'en', ext: 'md' });
  const sorted = [...result.findings].sort((a, b) => a.line - b.line || a.col - b.col || a.category.localeCompare(b.category));
  assert.deepEqual(result.findings, sorted);
  assert.ok(result.findings[0].line <= result.findings.at(-1).line);
});

test('humanize skips fenced code blocks and honors suppression comments without false positives on clean prose', () => {
  const clean = [
    '# Audit invoice exports',
    '',
    'This tool compares CSV columns against your tax ledger before filing.',
    'Missing dates show an inline warning under the affected row.',
    '',
    '```md',
    'Elevate your workflow in today\'s fast-paced world.',
    '```',
    '',
    '<!-- killslop-disable-next-line inflated-significance -->',
    'This stands as a testament in a quoted historical example.',
  ].join('\n');

  const result = analyzeHumanize(clean, { ext: 'md', file: 'README.md' });
  assert.equal(result.findings.length, 0);
  assert.equal(result.rhythm.uniformCadence, false);
});

test('humanize reports uniform sentence cadence and repeated starters as descriptive rhythm diagnostics', () => {
  const robotic = [
    'This tool writes every weekly operations report from scratch today.',
    'This tool checks every customer ticket queue before morning standup.',
    'This tool exports every invoice batch straight into monthly accounting.',
    'This tool updates every release branch after team reviews complete.',
    'This tool tracks every alert threshold during busy traffic windows.',
    'This tool cleans every duplicate record before final billing closes.',
  ].join(' ');

  const result = analyzeHumanize(robotic, { lang: 'en', ext: 'txt' });
  assert.equal(result.rhythm.sentenceCount, 6);
  assert.equal(result.rhythm.uniformCadence, true);
  assert.deepEqual(result.rhythm.repeatedStarters, [{ word: 'this', count: 6 }]);
});

test('humanize CLI works with --text, stdin (--file -), directory walk, markdown/json output, and strict flags', () => {
  const inline = run(['humanize', '--text', 'Let us delve into seamless synergy today.', '--format', 'json']);
  assert.equal(inline.status, 0, inline.stderr);
  const parsed = JSON.parse(inline.stdout);
  assert.equal(parsed.scope, 'humanize');
  assert.match(parsed.disclaimer, /not an ai-authorship score/i);
  assert.equal(parsed.summary.findings, 1);

  const strict = run(['humanize', '--text', 'Click here for seamless synergy.', '--strict']);
  assert.equal(strict.status, 1);

  const stdinRes = run(['humanize', '--file', '-', '--format', 'markdown'], {
    input: 'Without further ado, it is worth noting that this workflow helps.',
  });
  assert.equal(stdinRes.status, 0, stdinRes.stderr);
  assert.match(stdinRes.stdout, /# Kill AI Slop — Humanizer Report/);
  assert.match(stdinRes.stdout, /throat-clearing/);

  const maxExceeded = run(['humanize', '--file', '-', '--max-findings', '0'], {
    input: 'In conclusion, this helps teams ship faster.',
  });
  assert.equal(maxExceeded.status, 1);
});

test('humanize CLI validates options, refuses symlinks, and filters directories to copy files', () => {
  assert.equal(run(['humanize', '--format', 'xml', '--text', 'hi']).status, 2);
  assert.equal(run(['humanize', '--lang', 'fr', '--text', 'hi']).status, 2);
  assert.equal(run(['humanize', '--text', 'a', '--file', '-']).status, 2);
  assert.equal(run(['humanize', '--max-findings', '-1', '--text', 'a']).status, 2);

  const dir = tmp();
  fs.writeFileSync(path.join(dir, 'doc.md'), 'Seamless setup for checkout.');
  fs.writeFileSync(path.join(dir, 'style.css'), '.seamless { color: red; }');
  const dirRun = run(['humanize', '--format', 'json'], { cwd: dir });
  assert.equal(dirRun.status, 0, dirRun.stderr);
  const payload = JSON.parse(dirRun.stdout);
  assert.equal(payload.files, 1);
  assert.equal(payload.results[0].file, 'doc.md');

  const outside = tmp();
  fs.writeFileSync(path.join(outside, 'secret.md'), 'Seamless secret.');
  try {
    fs.symlinkSync(path.join(outside, 'secret.md'), path.join(dir, 'link.md'));
    const linkRun = run(['humanize', 'link.md'], { cwd: dir });
    assert.equal(linkRun.status, 2);
  } catch (error) {
    if (!['EPERM', 'EACCES', 'ENOSYS', 'ENOTSUP'].includes(error.code)) throw error;
  }

  fs.rmSync(dir, { recursive: true, force: true });
  fs.rmSync(outside, { recursive: true, force: true });
});
