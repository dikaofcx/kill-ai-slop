import fs from 'node:fs/promises';
import path from 'node:path';
import { contrastRatio, parseColor } from './color.mjs';

const MAX_INPUT_BYTES = 1_000_000;
const MAX_PAIRS = 500;
const MAX_TOKENS = 32;
const PURPOSES = {
  normal: { label: 'normal text AA', threshold: 4.5 },
  large: { label: 'large text AA', threshold: 3 },
  graphical: { label: 'non-text contrast', threshold: 3 },
};

export class ContrastUsageError extends Error {}

function usage(message) {
  throw new ContrastUsageError(message);
}

function parseOptions(argv) {
  const flags = {};
  const positional = [];
  const valueOptions = new Set(['file', 'format', 'purpose', 'min-ratio', 'composite-on']);
  const booleanOptions = new Set(['all-pairs']);
  for (let index = 0; index < argv.length; index += 1) {
    const arg = argv[index];
    if (!arg.startsWith('--')) {
      positional.push(arg);
      continue;
    }
    const [name, inlineValue] = arg.slice(2).split('=', 2);
    if (booleanOptions.has(name)) {
      if (inlineValue !== undefined) usage(`--${name} does not accept a value`);
      if (flags[name]) usage(`--${name} may be supplied only once`);
      flags[name] = true;
      continue;
    }
    if (!valueOptions.has(name)) usage(`unknown option --${name}`);
    if (Object.hasOwn(flags, name)) usage(`--${name} may be supplied only once`);
    const value = inlineValue ?? argv[++index];
    if (value === undefined || value === '' || value.startsWith('--')) usage(`--${name} needs a value`);
    flags[name] = value;
  }
  return { flags, positional };
}

function isRecord(value) {
  return value !== null && typeof value === 'object' && !Array.isArray(value);
}

function parsePalette(data) {
  if (Array.isArray(data)) return { pairs: data, tokens: {} };
  if (!isRecord(data)) usage('palette JSON must be an array or an object with pairs/tokens');
  const tokens = data.tokens ?? {};
  if (!isRecord(tokens)) usage('palette "tokens" must be an object mapping token names to color strings');
  const tokenEntries = Object.entries(tokens);
  if (tokenEntries.length > MAX_TOKENS) usage(`palette may contain at most ${MAX_TOKENS} tokens`);
  for (const [name, value] of tokenEntries) {
    if (!name.trim() || typeof value !== 'string' || !value.trim()) usage(`palette token "${name}" must have a non-empty color string`);
  }
  if (data.pairs !== undefined && !Array.isArray(data.pairs)) usage('palette "pairs" must be an array');
  return { pairs: data.pairs ?? [], tokens };
}

function resolveColor(input, tokens, label) {
  if (typeof input !== 'string' || !input.trim()) usage(`${label} must be a non-empty color string or token name`);
  const source = Object.hasOwn(tokens, input) ? tokens[input] : input;
  const color = parseColor(source);
  if (!color) usage(`${label} "${input}" is not a supported color`);
  return { source, color };
}

function compose(foreground, background) {
  const foregroundAlpha = foreground.a ?? 1;
  const backgroundAlpha = background.a ?? 1;
  const alpha = foregroundAlpha + backgroundAlpha * (1 - foregroundAlpha);
  if (alpha === 0) return { r: 0, g: 0, b: 0, a: 0 };
  const channel = (front, back) => Math.round((front * foregroundAlpha + back * backgroundAlpha * (1 - foregroundAlpha)) / alpha);
  return {
    r: channel(foreground.r, background.r),
    g: channel(foreground.g, background.g),
    b: channel(foreground.b, background.b),
    a: alpha,
  };
}

function makeRecords(pairs, tokens, settings) {
  if (!pairs.length) usage('palette must contain at least one pair (or use --all-pairs with tokens)');
  if (pairs.length > MAX_PAIRS) usage(`palette may contain at most ${MAX_PAIRS} pairs`);
  const canvas = settings.compositeOn ? parseColor(settings.compositeOn) : null;
  if (settings.compositeOn && !canvas) usage('--composite-on must be a valid color');
  if (canvas && canvas.a !== 1) usage('--composite-on must be opaque');

  return pairs.map((pair, index) => {
    if (!isRecord(pair)) usage(`palette pair ${index + 1} must be an object`);
    const name = pair.name === undefined ? `pair-${index + 1}` : pair.name;
    if (typeof name !== 'string' || !name.trim()) usage(`palette pair ${index + 1} name must be a non-empty string`);
    const foreground = resolveColor(pair.foreground, tokens, `${name} foreground`);
    const background = resolveColor(pair.background, tokens, `${name} background`);
    let effectiveBackground = background.color;
    if (effectiveBackground.a !== 1) {
      if (!canvas) usage(`${name}: translucent background needs an explicit opaque --composite-on color`);
      effectiveBackground = compose(effectiveBackground, canvas);
    }
    let effectiveForeground = foreground.color;
    if (effectiveForeground.a !== 1) effectiveForeground = compose(effectiveForeground, effectiveBackground);
    const ratio = contrastRatio(effectiveForeground, effectiveBackground);
    const selectedThreshold = settings.minRatio ?? PURPOSES[settings.purpose].threshold;
    return {
      name,
      foreground: foreground.source,
      background: background.source,
      ratio: Number(ratio.toFixed(6)),
      purpose: settings.purpose,
      threshold: selectedThreshold,
      pass: ratio >= selectedThreshold,
      criteria: {
        normalTextAA: { threshold: 4.5, pass: ratio >= 4.5 },
        largeTextAA: { threshold: 3, pass: ratio >= 3 },
        normalTextAAA: { threshold: 7, pass: ratio >= 7 },
        nonText: { threshold: 3, pass: ratio >= 3 },
      },
      composited: foreground.color.a !== 1 || background.color.a !== 1,
    };
  });
}

function makeAllPairs(tokens) {
  const entries = Object.entries(tokens);
  if (entries.length < 2) usage('--all-pairs requires at least two named tokens');
  if (entries.length * (entries.length - 1) > MAX_PAIRS) usage(`--all-pairs would exceed the ${MAX_PAIRS}-pair limit`);
  return entries.flatMap(([foreground], index) => entries
    .filter(([, background], backgroundIndex) => backgroundIndex !== index)
    .map(([background]) => ({ name: `${foreground}-on-${background}`, foreground, background })));
}

async function readSource(filename, stdin) {
  let content;
  if (filename === '-') {
    const chunks = [];
    let length = 0;
    for await (const chunk of stdin) {
      const buffer = Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk);
      length += buffer.length;
      if (length > MAX_INPUT_BYTES) usage(`palette input exceeds ${MAX_INPUT_BYTES} bytes`);
      chunks.push(buffer);
    }
    content = Buffer.concat(chunks).toString('utf8');
  } else {
    let stat;
    try { stat = await fs.stat(filename); } catch (error) { usage(`cannot read palette file "${filename}": ${error.message}`); }
    if (!stat.isFile()) usage(`palette path is not a regular file: "${filename}"`);
    if (stat.size > MAX_INPUT_BYTES) usage(`palette input exceeds ${MAX_INPUT_BYTES} bytes`);
    try { content = await fs.readFile(filename, 'utf8'); } catch (error) { usage(`cannot read palette file "${filename}": ${error.message}`); }
  }
  try { return JSON.parse(content); } catch (error) { usage(`palette input is not valid JSON: ${error.message}`); }
}

function csvCell(value) {
  const text = String(value);
  return /[",\r\n]/.test(text) ? `"${text.replaceAll('"', '""')}"` : text;
}

function formatCsv(records) {
  const rows = [['name', 'foreground', 'background', 'ratio', 'purpose', 'threshold', 'pass', 'composited']];
  for (const item of records) rows.push([item.name, item.foreground, item.background, item.ratio, item.purpose, item.threshold, item.pass, item.composited]);
  return rows.map((row) => row.map(csvCell).join(',')).join('\n');
}

function formatText(records, purpose, minRatio) {
  const lines = records.map((item) => {
    const ratio = (Math.floor(item.ratio * 100) / 100).toFixed(2);
    return `${item.name}: ${ratio}:1  ${PURPOSES[purpose].label} (${minRatio}) ${item.pass ? 'pass' : 'FAIL'}${item.composited ? '  (alpha composited)' : ''}`;
  });
  const passed = records.filter((item) => item.pass).length;
  lines.push('', `${records.length} pair${records.length === 1 ? '' : 's'} checked: ${passed} pass, ${records.length - passed} fail.`);
  lines.push('Contrast is one check, not a conformance verdict; review relevant states, text size, and exceptions.');
  return lines.join('\n');
}

export async function runContrast(argv, { cwd = process.cwd(), stdin = process.stdin } = {}) {
  const { flags, positional } = parseOptions(argv);
  const format = flags.format ?? 'text';
  if (!['text', 'json', 'csv'].includes(format)) usage('--format must be text, json, or csv');
  const purpose = flags.purpose ?? 'normal';
  if (!Object.hasOwn(PURPOSES, purpose)) usage('--purpose must be normal, large, or graphical');
  let minRatio;
  if (flags['min-ratio'] !== undefined) {
    minRatio = Number(flags['min-ratio']);
    if (!Number.isFinite(minRatio) || minRatio < 1 || minRatio > 21) usage('--min-ratio must be a number from 1 to 21');
  }
  if (flags.file !== undefined && positional.length) usage('do not combine --file with foreground/background arguments');
  if (flags['all-pairs'] && flags.file === undefined) usage('--all-pairs requires --file');

  const settings = { purpose, minRatio, compositeOn: flags['composite-on'] };
  let pairs;
  let tokens = {};
  if (flags.file !== undefined) {
    const source = flags.file === '-' ? '-' : path.resolve(cwd, flags.file);
    const palette = parsePalette(await readSource(source, stdin));
    tokens = palette.tokens;
    pairs = flags['all-pairs'] ? makeAllPairs(tokens) : palette.pairs;
  } else {
    if (positional.length !== 2) usage('usage: contrast <foreground> <background> [--purpose normal|large|graphical] [--format text|json|csv]');
    pairs = [{ name: 'pair-1', foreground: positional[0], background: positional[1] }];
  }

  const records = makeRecords(pairs, tokens, settings);
  const passed = records.filter((item) => item.pass).length;
  const summary = { total: records.length, passed, failed: records.length - passed, purpose, threshold: minRatio ?? PURPOSES[purpose].threshold };
  let output;
  if (format === 'json') output = JSON.stringify({ summary, results: records }, null, 2);
  else if (format === 'csv') output = formatCsv(records);
  else output = formatText(records, purpose, summary.threshold);
  return { code: summary.failed ? 1 : 0, output, summary };
}
