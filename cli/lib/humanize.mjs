// Natural-language & UX-copy humanizer analyzer. Zero runtime dependencies.
// Surfaces review signals and plain-language rewrite prompts; never guesses AI authorship or fabricates metrics.

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  loadConfig,
  walk,
  readTextFile,
  toPosix,
  suppressions,
  isSuppressed,
  posFn,
} from './lint.mjs';

const here = path.dirname(fileURLToPath(import.meta.url));
const pkg = JSON.parse(fs.readFileSync(path.join(here, '..', 'package.json'), 'utf8'));

const MAX_INPUT_BYTES = 1_000_000;
const HUMANIZE_EXTS = new Set(['md', 'mdx', 'txt', 'html', 'htm', 'jsx', 'tsx', 'vue', 'svelte', 'astro', 'xml', 'kt']);

export class HumanizeUsageError extends Error {}

function usage(message) {
  throw new HumanizeUsageError(message);
}

/** Category rules: each describes an observable pattern and plain-language rewrite guidance without inventing facts. */
export const HUMANIZER_RULES = [
  {
    category: 'chatbot-leftover',
    pattern: /\b(?:as an ai(?: language model)?|i['’]d be happy to|i am happy to|certainly!\s+here(?:'s| is)|sure!\s+here(?:'s| is)|hope this helps|let me know if you need anything else|feel free to reach out|don['’]t hesitate to contact|rest assured)\b/i,
    suggestionEn: 'Remove assistant chat framing; state the instruction or product detail directly.',
    suggestionId: 'Hapus gaya balasan chat asisten; tulis instruksi atau info produk secara langsung.',
  },
  {
    category: 'chatbot-leftover',
    pattern: /\b(?:sebagai model bahasa ai|tentu!\s*berikut adalah|dengan senang hati saya|semoga penjelasan ini membantu|jangan ragu untuk menghubungi|yakinlah bahwa)\b/i,
    suggestionEn: 'Remove assistant chat framing; state the instruction or product detail directly.',
    suggestionId: 'Hapus gaya balasan chat asisten; tulis instruksi atau info produk secara langsung.',
  },
  {
    category: 'inflated-significance',
    pattern: /\b(?:stands as a testament|serves as a testament|serves as a reminder|pivotal moment|watershed moment|enduring legacy|indelible mark|a rich tapestry of|ever-evolving (?:landscape|world)|paradigm shift|revolutionary|game-?chang(?:er|ing)|ground-?breaking|world-class|best-in-class|state-of-the-art|next-gen(?:eration)?)\b/i,
    suggestionEn: 'Replace inflated claims with a dated fact, measurable behavior, or specific technical scope.',
    suggestionId: 'Ganti klaim bombastis dengan fakta bertanggal, perilaku terukur, atau cakupan spesifik.',
  },
  {
    category: 'inflated-significance',
    pattern: /\b(?:berdiri sebagai bukti nyata|momen penting yang menentukan|warisan yang tak lekang|lanskap digital yang terus|pergeseran paradigma|terobosan revolusioner|kelas dunia|terbaik di kelasnya)\b/i,
    suggestionEn: 'Replace inflated claims with a dated fact, measurable behavior, or specific technical scope.',
    suggestionId: 'Ganti klaim bombastis dengan fakta bertanggal, perilaku terukur, atau cakupan spesifik.',
  },
  {
    category: 'ai-vocabulary',
    pattern: /\b(?:delv(?:e|es|ed|ing)(?:\s+into)?|tapestr(?:y|ies)|underscore[sd]?|showcase[sd]?|foster(?:s|ed|ing)?|garner(?:s|ed|ing)?|synerg(?:y|ies|ize)|holistic|elevat(?:e|es|ed|ing)\s+(?:your|the|how)|unlock(?:s|ed|ing)?\s+(?:the\s+)?(?:power|potential|growth|insights?)|super-?charg(?:e|es|ed|ing)|turbo-?charg(?:e|es|ed|ing)|streamlin(?:e|es|ed|ing)|reimagin(?:e|es|ed|ing)|empower(?:s|ed|ing)?|leverag(?:e|es|ed|ing)|seamless(?:ly)?|effortless(?:ly)?|frictionless(?:ly)?|utiliz(?:e|es|ed|ing))\b/i,
    suggestionEn: 'Swap abstract hype for a plain verb (e.g. "use", "show", "connect", "cut step X") and state what changes.',
    suggestionId: 'Ganti verba abstrak dengan kata kerja langsung (mis. "pakai", "tampilkan", "hubungkan", "pangkas langkah X").',
  },
  {
    category: 'ai-vocabulary',
    pattern: /\b(?:due to the fact that|in order to effectively|with regard to|on a daily basis)\b/i,
    suggestionEn: 'Tighten wordy glue ("due to the fact that" -> "because", "in order to" -> "to").',
    suggestionId: 'Ringkas frasa bertele-tele agar langsung ke inti kalimat.',
  },
  {
    category: 'throat-clearing',
    pattern: /\b(?:in today['’]s\s+(?:fast-paced|digital|ever-changing|modern|rapidly changing)\s*(?:world|landscape|era|age)?|without further ado|it is worth noting that|needless to say|first and foremost|at the end of the day|in conclusion|to summarize)\b,?/i,
    suggestionEn: 'Cut the warmup clause and begin with the actual subject and claim.',
    suggestionId: 'Potong kalimat pemanasan dan mulai langsung dari subjek serta intinya.',
  },
  {
    category: 'throat-clearing',
    pattern: /\b(?:di era digital saat ini|di dunia yang serba cepat|tak dapat dipungkiri bahwa|tanpa basa-basi lagi|perlu dicatat bahwa|pada akhirnya|sebagai kesimpulan)\b,?/i,
    suggestionEn: 'Cut the warmup clause and begin with the actual subject and point.',
    suggestionId: 'Pangkas kalimat basa-basi pembuka dan langsung nyatakan fakta utamanya.',
  },
  {
    category: 'rhetorical-formula',
    pattern: /\b(?:not\s+just\s+[^.!?\n]{1,45}(?:—|--|-|,)\s*(?:it['’]s|we['’]re|this\s+is)|it['’]s\s+not\s+about\s+[^.!?\n]{1,40},\s*it['’]s\s+about|more\s+than\s+(?:just\s+)?a\s+[a-z]+|bukan\s+sekadar\s+[^.!?\n]{1,45},?\s*(?:melainkan|tapi))\b/i,
    suggestionEn: 'Drop the contrast formula; write one sentence explaining the concrete mechanism.',
    suggestionId: 'Hapus pola kontras klise; jelaskan langsung cara kerja produknya dalam satu kalimat.',
  },
  {
    category: 'rhetorical-formula',
    pattern: /\b(?:[A-Z][a-z]{2,14}\.\s+[A-Z][a-z]{2,14}\.\s+[A-Z][a-z]{2,14}\.|(?:oops|whoops(?:ie)?|uh[- ]oh)\s*!)/i,
    suggestionEn: 'Replace staccato slogans or forced playfulness with what happened and what the user can do next.',
    suggestionId: 'Ganti slogan tiga kata atau candaan kaku dengan kejadian spesifik dan langkah lanjutnya.',
  },
  {
    category: 'weasel-attribution',
    pattern: /\b(?:experts say|studies show|researchers agree|industry leaders|widely regarded as|trusted by\s+(?:thousands|millions|leading|top|\d[\d,]*\+?)\s+(?:of\s+)?(?:teams|companies|developers|users|brands)|(?:\d{1,3}(?:,\d{3})+|\d+[kKmM]\+)\s*\+?\s*(?:users|teams|developers|customers|companies|downloads)|99\.9+%\s*(?:uptime|availability|accuracy|reliability)|4\.[89]\s*(?:\/\s*5|out of 5|★|stars?)|dipercaya oleh ribuan|para ahli sepakat|studi membuktikan)\b/i,
    suggestionEn: 'Cite the exact study, date, and sample size—or remove unverified proof figures.',
    suggestionId: 'Cantumkan sumber, tanggal, dan cakupan data yang sah—atau hapus angka tanpa bukti.',
  },
  {
    category: 'vague-cta',
    pattern: /\b(?:click here|learn more|read more|something went wrong|klik di sini|pelajari lebih lanjut|terjadi kesalahan)\b(?:\s*[.!])?/i,
    suggestionEn: 'Pair the action with a concrete object or recovery step (e.g. "Inspect rule limits", "Retry upload").',
    suggestionId: 'Sebutkan aksi + objek atau cara pemulihan (mis. "Periksa batas rule", "Coba unggah ulang").',
  },
  {
    category: 'dark-pattern-copy',
    pattern: /\b(?:only\s+\d+\s+(?:left|remaining|spots?|seats?|slots?)|hurry[!,.]?\s+(?:limited|only|offer|before)|limited[- ]time\s+(?:offer|deal|discount)|offer\s+(?:ends|expires)\s+(?:in|soon|today|tonight)|no,?\s+thanks?,?\s+i\s+(?:don['’]t\s+want|hate)|hanya\s+tersisa\s+\d+|slot\s+terbatas|promo\s+(?:segera\s+)?berakhir)\b/i,
    suggestionEn: 'Verify real inventory or deadline data and keep decline labels neutral.',
    suggestionId: 'Pastikan batas stok/waktu benar nyata dan buat tombol batal/tolak tetap netral.',
  },
  {
    category: 'typography-tic',
    pattern: /(?:—[^\n]*){3,}/,
    suggestionEn: 'Split chained em-dashes into shorter, direct sentences.',
    suggestionId: 'Pisahkan rangkaian tanda pisah panjang (—) menjadi kalimat yang lebih lugas.',
  },
];

export const HUMANIZER_CATEGORIES = [...new Set(HUMANIZER_RULES.map((rule) => rule.category))];

const SIMPLE_SWAPS = [
  [/\butiliz(?:e|es|ed|ing)\b/i, 'use'],
  [/\bleverag(?:e|es|ed|ing)\b/i, 'use / apply'],
  [/\bdelv(?:e|es|ed|ing)(?:\s+into)?\b/i, 'examine / inspect'],
  [/\bshowcase[sd]?\b/i, 'show'],
  [/\bunderscore[sd]?\b/i, 'highlight / show'],
  [/\bfoster(?:s|ed|ing)?\b/i, 'support / encourage'],
  [/\bseamless(?:ly)?\b/i, 'automatic / without extra steps'],
  [/\beffortless(?:ly)?\b/i, 'name the exact steps'],
  [/\bfrictionless(?:ly)?\b/i, 'name the removed step'],
  [/\bdue to the fact that\b/i, 'because'],
  [/\bin order to effectively\b/i, 'to'],
];

function quickSwapHint(matched) {
  for (const [re, replacement] of SIMPLE_SWAPS) {
    if (re.test(matched)) return replacement;
  }
  return null;
}

function detectLanguage(text, requested = 'auto') {
  if (requested === 'id' || requested === 'en') return requested;
  const idHits = (text.match(/\b(?:yang|dan|untuk|dengan|tidak|atau|dari|dalam|pada|bisa|saat|karena|bukan|hanya)\b/gi) ?? []).length;
  const enHits = (text.match(/\b(?:the|and|for|with|not|from|that|this|are|was|into|your|more|when)\b/gi) ?? []).length;
  return idHits > enHits ? 'id' : 'en';
}

function stripNonProse(text, ext) {
  let clean = text;
  if (['md', 'mdx', 'txt'].includes(ext)) {
    clean = clean.replace(/```[\s\S]*?```/g, (block) => block.replace(/[^\n]/g, ' '));
    clean = clean.replace(/`[^`\n]+`/g, ' ');
    clean = clean.replace(/!\[[^\]]*\]\([^)]*\)/g, ' ');
    clean = clean.replace(/\[([^\]]+)\]\([^)]*\)/g, '$1');
  } else if (['html', 'htm', 'jsx', 'tsx', 'vue', 'svelte', 'astro'].includes(ext)) {
    clean = clean.replace(/<script\b[^>]*>[\s\S]*?<\/script>/gi, (block) => block.replace(/[^\n]/g, ' '));
    clean = clean.replace(/<style\b[^>]*>[\s\S]*?<\/style>/gi, (block) => block.replace(/[^\n]/g, ' '));
    clean = clean.replace(/<[^>]+>/g, ' ');
  }
  clean = clean.replace(/https?:\/\/\S+/g, ' ');
  return clean;
}

function computeRhythm(text, ext) {
  const prose = stripNonProse(text, ext)
    .replace(/^[#>*\-\d.\s]+/gm, '')
    .replace(/\s+/g, ' ')
    .trim();
  const words = prose ? prose.split(/\s+/).filter((word) => /[A-Za-z0-9]/.test(word)) : [];
  const rawSentences = prose
    .split(/(?<=[.!?])\s+(?=[A-Z0-9"“])/)
    .map((sentence) => sentence.trim())
    .filter((sentence) => sentence.split(/\s+/).length >= 3);

  const lengths = rawSentences.map((sentence) => sentence.split(/\s+/).filter((word) => /[A-Za-z0-9]/.test(word)).length);
  const sentenceCount = lengths.length;
  const avg = sentenceCount ? lengths.reduce((sum, len) => sum + len, 0) / sentenceCount : 0;
  const variance = sentenceCount
    ? lengths.reduce((sum, len) => sum + (len - avg) ** 2, 0) / sentenceCount
    : 0;
  const spread = Math.sqrt(variance);
  const uniformCadence = sentenceCount >= 6 && avg >= 9 && spread < 2.5;

  const repeatedStarters = [];
  let streakWord = '';
  let streakCount = 0;
  for (const sentence of rawSentences) {
    const firstWord = (sentence.match(/^[A-Za-zÀ-ÿ]+/)?.[0] ?? '').toLowerCase();
    if (!firstWord) continue;
    if (firstWord === streakWord) {
      streakCount += 1;
      if (streakCount === 3) repeatedStarters.push({ word: firstWord, count: streakCount });
      else if (streakCount > 3 && repeatedStarters.length) repeatedStarters[repeatedStarters.length - 1].count = streakCount;
    } else {
      streakWord = firstWord;
      streakCount = 1;
    }
  }

  return {
    wordCount: words.length,
    sentenceCount,
    avgSentenceWords: Number(avg.toFixed(1)),
    minSentenceWords: sentenceCount ? Math.min(...lengths) : 0,
    maxSentenceWords: sentenceCount ? Math.max(...lengths) : 0,
    sentenceLengthStdDev: Number(spread.toFixed(1)),
    uniformCadence,
    repeatedStarters,
  };
}

/** Analyze a single string for humanizer signals and descriptive prose rhythm metrics. */
export function analyzeHumanize(text, options = {}) {
  const file = options.file ?? '<input>';
  const ext = (options.ext ?? 'txt').toLowerCase();
  const lang = detectLanguage(text, options.lang ?? 'auto');
  const sup = suppressions(text, ['humanizer', ...HUMANIZER_CATEGORIES]);
  const rhythm = computeRhythm(text, ext);

  if (sup.file.all || sup.file.ids.has('humanizer')) {
    return { file, lang, findings: [], rhythm };
  }

  const pos = posFn(text);
  const findings = [];
  const lines = text.split('\n');
  let lineStart = 0;
  let inCodeFence = false;

  for (let i = 0; i < lines.length; i += 1) {
    const line = lines[i];
    const lineNum = i + 1;
    if (['md', 'mdx'].includes(ext) && /^\s*(?:```|~~~)/.test(line)) {
      inCodeFence = !inCodeFence;
      lineStart += line.length + 1;
      continue;
    }
    if (inCodeFence) {
      lineStart += line.length + 1;
      continue;
    }

    const seenCategoriesOnLine = new Set();
    for (const rule of HUMANIZER_RULES) {
      if (seenCategoriesOnLine.has(rule.category)) continue;
      if (isSuppressed(sup, 'humanizer', lineNum) || isSuppressed(sup, rule.category, lineNum)) continue;
      const match = rule.pattern.exec(line);
      if (!match) continue;
      seenCategoriesOnLine.add(rule.category);
      const matched = match[0].trim();
      const loc = pos(lineStart + match.index);
      const swap = quickSwapHint(matched);
      const baseSuggestion = lang === 'id' ? rule.suggestionId : rule.suggestionEn;
      const suggestion = swap ? `${baseSuggestion} (${swap})` : baseSuggestion;
      findings.push({
        file,
        line: loc.line,
        col: loc.col,
        category: rule.category,
        match: matched.slice(0, 80),
        suggestion,
      });
    }
    lineStart += line.length + 1;
  }

  findings.sort((a, b) => a.line - b.line || a.col - b.col || a.category.localeCompare(b.category));
  return { file, lang, findings, rhythm };
}

/** Format humanize output in terminal text, JSON, or Markdown checklist format. */
export function formatHumanizeReport(results, options = {}) {
  const format = options.format ?? 'text';
  const findings = results.flatMap((item) => item.findings);
  const uniformCadenceFiles = results.filter((item) => item.rhythm.uniformCadence).map((item) => item.file);
  const repeatedStarterRuns = results.reduce((sum, item) => sum + item.rhythm.repeatedStarters.length, 0);

  if (format === 'json') {
    return JSON.stringify({
      version: pkg.version,
      scope: 'humanize',
      disclaimer: 'Advises on prose clichés, clarity, and rhythm. Not an AI-authorship score or statistical detector.',
      files: results.length,
      summary: {
        findings: findings.length,
        uniformCadenceFiles: uniformCadenceFiles.length,
        repeatedStarterRuns,
      },
      results,
    }, null, 2);
  }

  if (format === 'markdown') {
    const lines = [
      '# Kill AI Slop — Humanizer Report',
      '',
      '> Review signals for human clarity and factual voice, not an AI-authorship detector or automatic score.',
      '',
      `- Files analyzed: ${results.length}`,
      `- Signals found: ${findings.length}`,
      `- Uniform sentence cadence flags: ${uniformCadenceFiles.length}`,
      `- Repeated sentence-starter runs (3+): ${repeatedStarterRuns}`,
      '',
    ];
    if (findings.length) {
      lines.push('| Location | Category | Matched text | Suggested humanizer fix |', '|---|---|---|---|');
      for (const finding of findings) {
        const cleanMatch = finding.match.replace(/\|/g, '\\|');
        const cleanSug = finding.suggestion.replace(/\|/g, '\\|');
        lines.push(`| \`${finding.file}:${finding.line}:${finding.col}\` | \`${finding.category}\` | ${cleanMatch} | ${cleanSug} |`);
      }
      lines.push('');
    }
    for (const item of results) {
      lines.push(`- **${item.file}**: ${item.rhythm.wordCount} words, ${item.rhythm.sentenceCount} sentences (avg ${item.rhythm.avgSentenceWords} words, std dev ${item.rhythm.sentenceLengthStdDev})${item.rhythm.uniformCadence ? ' — note: uniform sentence length' : ''}${item.rhythm.repeatedStarters.length ? ` — repeated starters: ${item.rhythm.repeatedStarters.map((r) => `"${r.word}" x${r.count}`).join(', ')}` : ''}`);
    }
    return lines.join('\n');
  }

  const lines = findings.map((finding) =>
    `${finding.file}:${finding.line}:${finding.col}  signal  ${finding.category}  "${finding.match}" -> ${finding.suggestion}`,
  );
  for (const item of results) {
    if (item.rhythm.uniformCadence) {
      lines.push(`${item.file}:1:1  rhythm  uniform-cadence  ${item.rhythm.sentenceCount} sentences average ${item.rhythm.avgSentenceWords} words (std dev ${item.rhythm.sentenceLengthStdDev}). Vary short and long sentences so paragraphs do not read mechanically.`);
    }
    for (const run of item.rhythm.repeatedStarters) {
      lines.push(`${item.file}:1:1  rhythm  repeated-starter  ${run.count} consecutive sentences start with "${run.word}". Vary sentence openings for natural pacing.`);
    }
  }
  lines.push('', `${results.length} input${results.length === 1 ? '' : 's'} checked: ${findings.length} humanizer signal${findings.length === 1 ? '' : 's'}. Review signals in context; humanize clarity without inventing facts or numbers.`);
  return lines.join('\n');
}

function parseOptions(argv) {
  const flags = {};
  const positional = [];
  const valueOptions = new Set(['text', 'file', 'format', 'lang', 'max-findings', 'config']);
  const booleanOptions = new Set(['strict']);
  for (let i = 0; i < argv.length; i += 1) {
    const arg = argv[i];
    if (!arg.startsWith('--')) {
      positional.push(arg);
      continue;
    }
    const [name, inline] = arg.slice(2).split('=', 2);
    if (booleanOptions.has(name)) {
      if (inline !== undefined) usage(`--${name} does not accept a value`);
      flags[name] = true;
      continue;
    }
    if (!valueOptions.has(name)) usage(`unknown option --${name}`);
    if (Object.hasOwn(flags, name)) usage(`--${name} may be supplied only once`);
    const value = inline ?? argv[++i];
    if (value === undefined || value === '' || value.startsWith('--')) usage(`--${name} needs a value`);
    flags[name] = value;
  }
  return { flags, positional };
}

async function readStdin(stdin) {
  const chunks = [];
  let length = 0;
  for await (const chunk of stdin) {
    const buffer = Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk);
    length += buffer.length;
    if (length > MAX_INPUT_BYTES) usage(`input exceeds ${MAX_INPUT_BYTES} bytes`);
    chunks.push(buffer);
  }
  return Buffer.concat(chunks).toString('utf8');
}

/** CLI entry point for `kill-ai-slop humanize`. */
export async function runHumanize(argv, { cwd = process.cwd(), stdin = process.stdin } = {}) {
  const { flags, positional } = parseOptions(argv);
  const format = flags.format ?? 'text';
  if (!['text', 'json', 'markdown'].includes(format)) usage('--format must be text, json or markdown');
  const lang = flags.lang ?? 'auto';
  if (!['auto', 'en', 'id'].includes(lang)) usage('--lang must be auto, en or id');

  let maxFindings = Infinity;
  if (flags['max-findings'] !== undefined) {
    maxFindings = Number(flags['max-findings']);
    if (!Number.isInteger(maxFindings) || maxFindings < 0) usage('--max-findings must be a non-negative integer');
  }

  if ((flags.text !== undefined ? 1 : 0) + (flags.file !== undefined ? 1 : 0) + (positional.length ? 1 : 0) > 1) {
    usage('provide either --text, --file, or file paths, not a combination');
  }

  const results = [];
  if (flags.text !== undefined) {
    if (Buffer.byteLength(flags.text, 'utf8') > MAX_INPUT_BYTES) usage(`--text exceeds ${MAX_INPUT_BYTES} bytes`);
    results.push(analyzeHumanize(flags.text, { file: '<text>', ext: 'txt', lang }));
  } else if (flags.file === '-') {
    const text = await readStdin(stdin);
    results.push(analyzeHumanize(text, { file: '<stdin>', ext: 'txt', lang }));
  } else {
    let files;
    try {
      const config = loadConfig(cwd, flags.config ? path.resolve(cwd, flags.config) : undefined);
      const targets = flags.file ? [flags.file] : (positional.length ? positional : ['.']);
      if (flags.file) {
        const abs = path.resolve(cwd, flags.file);
        const ext = path.extname(abs).slice(1).toLowerCase();
        const text = readTextFile(abs);
        results.push(analyzeHumanize(text, { file: toPosix(path.relative(cwd, abs)) || flags.file, ext: ext || 'txt', lang }));
        files = null;
      } else {
        files = walk(targets, cwd, config.ignore).filter((abs) => HUMANIZE_EXTS.has(path.extname(abs).slice(1).toLowerCase()));
      }
    } catch (error) {
      usage(error.message);
    }
    if (files) {
      for (const abs of files) {
        const rel = toPosix(path.relative(cwd, abs));
        const ext = path.extname(abs).slice(1).toLowerCase();
        results.push(analyzeHumanize(readTextFile(abs), { file: rel, ext, lang }));
      }
    }
  }

  const totalFindings = results.reduce((sum, item) => sum + item.findings.length, 0);
  const code = (flags.strict && totalFindings > 0) || totalFindings > maxFindings ? 1 : 0;
  return { code, output: formatHumanizeReport(results, { format }) };
}
