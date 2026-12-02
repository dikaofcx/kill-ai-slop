// Static slop rules. Each rule is a regex-level heuristic over source text,
// not a parser. Limits are documented in GUIDE.md.

import { parseColor, classifyHue, isKnownColorName } from './color.mjs';

export const DEFAULTS = {
  spacingScale: [0, 4, 8, 12, 16, 24, 32, 48, 64, 96, 128],
  shadowBlurMax: 30,
  radiusMinPx: 16,
  radiusRepeat: 3,
  blurRepeat: 3,
  calloutRepeat: 2,
  badgeRepeat: 4,
  minFontPx: 11,
  centerRepeat: 4,
  motionMinMs: 150,
  motionMaxMs: 400,
  zIndexMax: 100,
  importantRepeat: 3,
  rules: {},
  ignore: [],
};

const STYLE = ['css', 'scss', 'less', 'html', 'htm', 'jsx', 'tsx', 'js', 'ts', 'vue', 'svelte', 'astro'];
const MARKUP = ['html', 'htm', 'jsx', 'tsx', 'vue', 'svelte', 'astro'];
const COPY = [...MARKUP, 'md', 'mdx', 'txt'];
const SCRIPTS = ['js', 'jsx', 'ts', 'tsx', 'vue', 'svelte', 'astro'];
const COMPOSE = ['kt', 'xml'];

export const SUPPORTED_EXTS = new Set([...STYLE, ...COPY, ...COMPOSE]);

// ---------- helpers ----------

function balanced(text, openIdx) {
  let depth = 0;
  for (let i = openIdx; i < text.length; i++) {
    const ch = text[i];
    if (ch === '(') depth++;
    else if (ch === ')' && --depth === 0) return i;
  }
  return -1;
}

function splitTop(value, sep = ',') {
  const parts = [];
  let depth = 0, cur = '';
  for (const ch of value) {
    if (ch === '(') depth++;
    else if (ch === ')') depth--;
    if (ch === sep && depth === 0) { parts.push(cur); cur = ''; } else cur += ch;
  }
  parts.push(cur);
  return parts;
}

const COLOR_FUNCTIONS = new Set(['rgb', 'rgba', 'hsl', 'hsla', 'oklch', 'oklab', 'lab', 'lch', 'color-mix', 'var']);

function stripColors(value) {
  let output = '';
  for (let i = 0; i < value.length;) {
    const hex = /^#(?:[\da-f]{3}|[\da-f]{4}|[\da-f]{6}|[\da-f]{8})\b/i.exec(value.slice(i));
    if (hex) { output += ' '; i += hex[0].length; continue; }
    const name = /^[a-z-]+/i.exec(value.slice(i));
    if (name && COLOR_FUNCTIONS.has(name[0].toLowerCase())) {
      let open = i + name[0].length;
      while (/\s/.test(value[open] ?? '')) open += 1;
      if (value[open] === '(') {
        const close = balanced(value, open);
        if (close >= 0) { output += ' '; i = close + 1; continue; }
      }
    }
    output += value[i];
    i += 1;
  }
  return output;
}

function toPx(num, unit) {
  const n = parseFloat(num);
  return unit === 'rem' ? n * 16 : n;
}

const fmt = (n) => String(Math.round(n * 100) / 100);

function scanOpeningTags(text, tagSet) {
  const tags = [];
  for (let i = 0; i < text.length; i += 1) {
    if (text[i] !== '<' || text[i + 1] === '/') continue;
    const nameMatch = /^([A-Za-z][A-Za-z0-9-]*)(?=[\s/>])/.exec(text.slice(i + 1));
    if (!nameMatch) continue;
    const tagName = nameMatch[1];
    if (!tagSet.has(tagName.toLowerCase())) continue;
    let quote = '';
    let braceDepth = 0;
    let end = -1;
    for (let j = i + 1 + tagName.length; j < text.length; j += 1) {
      const ch = text[j];
      if (quote) {
        if (ch === '\\') { j += 1; continue; }
        if (ch === quote) quote = '';
        continue;
      }
      if (ch === '"' || ch === "'" || ch === '`') { quote = ch; continue; }
      if (ch === '{') { braceDepth += 1; continue; }
      if (ch === '}' && braceDepth > 0) { braceDepth -= 1; continue; }
      if (ch === '>' && braceDepth === 0) { end = j; break; }
    }
    if (end !== -1) {
      tags.push({
        index: i,
        end,
        tagName,
        attrs: text.slice(i + 1 + tagName.length, end),
        selfClosing: text[end - 1] === '/',
      });
      i = end;
    }
  }
  return tags;
}

function maskReducedMotionMedia(text) {
  let out = '';
  let idx = 0;
  const re = /@media\b[^{};]*prefers-reduced-motion\b[^{]*\{/gi;
  let m;
  while ((m = re.exec(text)) !== null) {
    const open = m.index + m[0].length - 1;
    let depth = 0;
    let close = -1;
    for (let i = open; i < text.length; i += 1) {
      if (text[i] === '{') depth += 1;
      else if (text[i] === '}' && --depth === 0) { close = i; break; }
    }
    if (close === -1) break;
    out += text.slice(idx, open + 1);
    out += text.slice(open + 1, close).replace(/[^\n]/g, ' ');
    idx = close;
    re.lastIndex = close + 1;
  }
  return out + text.slice(idx);
}

// ---------- rules ----------

const fontDefault = {
  id: 'font-default',
  severity: 'warn',
  exts: STYLE,
  summary: 'Inter or Roboto as the primary typeface (review signal).',
  check({ text, pos, resolveCssVars }) {
    const out = [];
    const hit = (idx, name) =>
      out.push({ ...pos(idx), message: `${name} as the primary font. Review readability, brand fit, loading, and licensing; this pattern alone is not a defect.` });
    const first = (v) => v.split(',')[0].replace(/!important/i, '').trim().replace(/^['"]|['"]$/g, '');
    const isDefault = (n) => /^(inter|roboto)$/i.test(n);

    for (const m of text.matchAll(/(?<![\w-])font-family\s*:\s*([^;}\n]+)/gi)) {
      const n = first(resolveCssVars(m[1]));
      if (isDefault(n)) hit(m.index, n);
    }
    for (const m of text.matchAll(/\bfontFamily\s*:\s*(['"`])([^'"`]+)\1/g)) {
      const n = first(m[2]);
      if (isDefault(n)) hit(m.index, n);
    }
    for (const m of text.matchAll(/\bsans\s*:\s*\[\s*(['"])([^'"]+)\1/g)) {
      if (isDefault(m[2].trim())) hit(m.index, m[2].trim());
    }
    for (const m of text.matchAll(/fonts\.googleapis\.com\/[^"'`)\s]*/g)) {
      for (const f of m[0].matchAll(/family=([^:&"'`)\s;@]+)/g)) {
        const n = decodeURIComponent(f[1].replace(/\+/g, ' ')).trim();
        if (isDefault(n)) hit(m.index, n);
      }
    }
    for (const m of text.matchAll(/import\s*\{([^}]*)\}\s*from\s*['"]next\/font\/google['"]/g)) {
      const n = m[1].split(',').map((s) => s.trim().split(/\s+as\s+/)[0]).find(isDefault);
      if (n) hit(m.index, n);
    }
    return out;
  },
};

const gradientPurpleBlue = {
  id: 'gradient-purple-blue',
  severity: 'warn',
  exts: [...STYLE, ...COMPOSE],
  summary: 'Purple gradient with additional color (review signal).',
  check({ text, pos, resolveCssVars }) {
    const out = [];
    const msg = 'Purple gradient with additional color. Review contrast, brand role, and hierarchy; this pairing alone is not a defect.';

    for (const m of text.matchAll(/(?:repeating-)?(?:linear|radial|conic)-gradient\(/g)) {
      const open = m.index + m[0].length - 1;
      const close = balanced(text, open);
      if (close === -1) continue;
      const body = resolveCssVars(text.slice(open + 1, close));
      const cats = [];
      for (const t of body.match(/#[0-9a-fA-F]{3,8}\b|(?:oklch|rgba?|hsla?)\([^)]*\)|\b[a-zA-Z]+\b/g) ?? []) {
        if (/^[a-zA-Z]+$/.test(t) && !isKnownColorName(t)) continue;
        const rgb = parseColor(t);
        const cat = rgb && classifyHue(rgb);
        if (cat) cats.push(cat);
      }
      if (cats.includes('purple') && cats.length >= 2) out.push({ ...pos(m.index), message: msg });
    }

    for (const m of text.matchAll(/\bBrush\.(?:linear|vertical|horizontal|radial|sweep)Gradient\(/g)) {
      const open = m.index + m[0].length - 1;
      const close = balanced(text, open);
      if (close === -1) continue;
      const body = text.slice(open + 1, close);
      const cats = [];
      for (const hex of body.match(/\b0x(?:[0-9a-fA-F]{2})?([0-9a-fA-F]{6})\b/g) ?? []) {
        const rgb = parseColor(`#${hex.slice(-6)}`);
        const cat = rgb && classifyHue(rgb);
        if (cat) cats.push(cat);
      }
      if (cats.includes('purple') && cats.length >= 2) out.push({ ...pos(m.index), message: msg });
    }

    const PURPLE = 'violet|purple|indigo|fuchsia';
    const gradient = /^(?:[a-z0-9]+:)*bg-(?:gradient|linear)-to-[a-z]+$/;
    const stop = new RegExp(`^(?:[a-z0-9]+:)*(?:from|via|to)-(${PURPLE}|blue|sky|cyan|pink|rose)-\\d{2,3}$`);
    for (const attr of text.matchAll(/\bclass(?:Name)?\s*=\s*(['"`])([\s\S]*?)\1/g)) {
      const tokens = [...attr[2].matchAll(/\S+/g)];
      const bodyOffset = attr.index + attr[0].indexOf(attr[2]);
      for (let i = 0; i < tokens.length; i += 1) {
        if (!gradient.test(tokens[i][0])) continue;
        const stops = [];
        for (let j = i + 1; j < tokens.length && !gradient.test(tokens[j][0]); j += 1) {
          const match = stop.exec(tokens[j][0]);
          if (match) stops.push(match[1]);
        }
        if (stops.length >= 2 && stops.some((s) => new RegExp(`^(${PURPLE})$`).test(s))) {
          out.push({ ...pos(bodyOffset + tokens[i].index), message: msg });
        }
      }
    }
    return out;
  },
};

function isPictograph(cp) {
  if (cp >= 0x1f1e6 && cp <= 0x1f1ff) return false; // flags
  if (cp >= 0x1f000) return true;
  if (cp === 0x2b50 || cp === 0x2b55 || cp === 0x231a || cp === 0x231b) return true;
  if (cp >= 0x23e9 && cp <= 0x23fa) return true;
  if (cp >= 0x2600 && cp <= 0x27bf) {
    const textSymbols = new Set([0x2605, 0x2606, 0x2610, 0x2611, 0x2612, 0x2713, 0x2714, 0x2715, 0x2716, 0x2717, 0x2718, 0x2726, 0x2727, 0x2736]);
    return !textSymbols.has(cp);
  }
  return false;
}

const emojiIcon = {
  id: 'emoji-icon',
  severity: 'warn',
  exts: [...MARKUP, ...COMPOSE],
  summary: 'Emoji used as icons in markup (review signal).',
  check({ text, pos }) {
    const out = [];
    let lineStart = 0;
    for (const line of text.split('\n')) {
      let offset = 0;
      for (const ch of line) {
        if (isPictograph(ch.codePointAt(0))) {
          const idx = lineStart + offset;
          out.push({ ...pos(idx), message: `Emoji "${ch}" in markup. Check its meaning, rendering, and accessible name; keep it when it fits the product.` });
          break;
        }
        offset += ch.length;
      }
      lineStart += line.length + 1;
    }
    return out;
  },
};

const cardGrid3 = {
  id: 'card-grid-3',
  severity: 'warn',
  exts: STYLE,
  summary: 'Three equal columns (review signal).',
  check({ text, pos }) {
    const hits = [
      ...text.matchAll(/(?<![A-Za-z0-9_-])(?:[a-z0-9]+:)*grid-cols-3(?![\w-])/g),
      ...text.matchAll(/grid-template-columns\s*:\s*repeat\(\s*3\s*,/g),
      ...text.matchAll(/grid-template-columns\s*:\s*(?:minmax\(0,\s*)?1fr\)?\s+(?:minmax\(0,\s*)?1fr\)?\s+(?:minmax\(0,\s*)?1fr\)?\s*[;}]/g),
    ].sort((a, b) => a.index - b.index);
    if (!hits.length) return [];
    return [{ ...pos(hits[0].index), message: `${hits.length} three-equal-column grid${hits.length > 1 ? 's' : ''}. Check content equivalence, responsive behavior, and scanability; equal columns can be appropriate.` }];
  },
};

function shadowBlurs(value) {
  const out = [];
  for (const layer of splitTop(value)) {
    const nums = [...stripColors(layer).matchAll(/(?<![\w.-])(-?\d*\.?\d+)(px|rem)?(?![\w%])/g)]
      .filter((n) => n[2] || parseFloat(n[1]) === 0)
      .map((n) => toPx(n[1], n[2]));
    if (nums.length >= 3) out.push(nums[2]);
  }
  return out;
}

const shadowHeavy = {
  id: 'shadow-heavy',
  severity: 'warn',
  exts: STYLE,
  summary: 'Large-blur drop shadows (review signal).',
  check({ text, pos, config }) {
    const out = [];
    const max = config.shadowBlurMax;
    const report = (idx, blur) =>
      out.push({ ...pos(idx), message: `${fmt(blur)}px shadow blur (project review threshold ${max}px). Check elevation, contrast, and rendering cost; intentional shadows can be appropriate.` });

    for (const m of text.matchAll(/(?<![\w-])(?:box|text)-shadow\s*:\s*([^;}]+)/g)) {
      const big = shadowBlurs(m[1]).find((b) => b >= max);
      if (big !== undefined) report(m.index, big);
    }
    for (const m of text.matchAll(/\bboxShadow\s*:\s*(['"`])([^'"`]+)\1/g)) {
      const big = shadowBlurs(m[2]).find((b) => b >= max);
      if (big !== undefined) report(m.index, big);
    }
    for (const m of text.matchAll(/drop-shadow\(/g)) {
      const close = balanced(text, m.index + m[0].length - 1);
      if (close === -1) continue;
      const big = shadowBlurs(text.slice(m.index + m[0].length, close)).find((b) => b >= max);
      if (big !== undefined) report(m.index, big);
    }
    for (const m of text.matchAll(/(?<![A-Za-z0-9_-])(?:[a-z0-9]+:)*shadow-\[([^\]]+)\]/g)) {
      const big = shadowBlurs(m[1].replace(/_/g, ' ')).find((b) => b >= max);
      if (big !== undefined) report(m.index, big);
    }
    for (const m of text.matchAll(/(?<![A-Za-z0-9_-])(?:[a-z0-9]+:)*(?:drop-)?shadow-2xl(?![\w-])/g)) {
      report(m.index, 50);
    }
    return out;
  },
};

const radiusBlanket = {
  id: 'radius-blanket',
  severity: 'warn',
  exts: [...STYLE, 'kt'],
  summary: 'Large corner radii repeated in a file (review signal).',
  check({ text, pos, config }) {
    const hits = [];
    for (const m of text.matchAll(/(?<![\w-])border-radius\s*:\s*(\d*\.?\d+)(px|rem)/g)) {
      const px = toPx(m[1], m[2]);
      if (px >= config.radiusMinPx && px < 999) hits.push(m.index);
    }
    for (const m of text.matchAll(/(?<![A-Za-z0-9_-])(?:[a-z0-9]+:)*rounded(?:-[a-z]{1,2})?-(?:2xl|3xl)(?![\w-])/g)) hits.push(m.index);
    for (const m of text.matchAll(/(?<![A-Za-z0-9_-])(?:[a-z0-9]+:)*rounded(?:-[a-z]{1,2})?-\[(\d*\.?\d+)(px|rem)\]/g)) {
      const px = toPx(m[1], m[2]);
      if (px >= config.radiusMinPx && px < 999) hits.push(m.index);
    }
    for (const m of text.matchAll(/\bRoundedCornerShape\(\s*(\d+(?:\.\d+)?)\.dp\s*\)/g)) {
      const dp = parseFloat(m[1]);
      if (dp >= config.radiusMinPx && dp < 999) hits.push(m.index);
    }
    if (hits.length < config.radiusRepeat) return [];
    hits.sort((a, b) => a - b);
    return [{ ...pos(hits[0]), message: `${hits.length} corner radii of ${config.radiusMinPx}px or more. Review component consistency and affordance; the project's chosen radius can be intentional.` }];
  },
};

const buzzwords = [
  [/\belevat(?:e|es|ed|ing)\s+(?:your|the|every|how)\b/i, 'Is the promised result concrete in this product context?'],
  [/\bseamless(?:ly)?\b/i, 'Does the copy explain what connects or changes?'],
  [/\bunlock(?:s|ed|ing)?\s+(?:(?:your|the|new|full|hidden|its|their)\s+)*(?:power|potential|insights?|value|growth|possibilities|productivity)\b/i, 'Is the promised value specific and supported?'],
  [/\bsuper-?charg(?:e|es|ed|ing)\b/i, 'What measured change supports this claim, if applicable?'],
  [/\bgame-?chang(?:er|ing)\b/i, 'What changed, and what evidence shows its effect?'],
  [/\bcutting-edge\b/i, 'Which technique or version makes this description relevant?'],
  [/\bnext-gen(?:eration)?\b/i, 'What capability is new for this product or user?'],
  [/\brevolution(?:ize|izes|ized|ise|ises|ised|ary)\b/i, 'What specific change is being described?'],
  [/\bunleash(?:es|ed|ing)?\b/i, 'What action does the product enable?'],
  [/\bempower(?:s|ed|ing)?\s+(?:you|your|teams?|users?|businesses|everyone)\b/i, 'What can the named user do, specifically?'],
  [/\beffortless(?:ly)?\b/i, 'Are the steps or effort clear, if relevant?'],
  [/\bleverag(?:e|es|ed|ing)\s+(?:the\s+power|your|our|ai|cutting)/i, 'Which thing is being used, and for what?'],
  [/\bdelv(?:e|es|ed|ing)\b/i, 'Does this phrase add useful information here?'],
  [/\bin today['’]s\s+(?:fast-paced|digital|ever-changing|modern)\b/i, 'Is this useful context or generic setup?'],
  [/\bto the next level\b/i, 'What target or outcome does this refer to?'],
  [/\b(?:world-class|best-in-class|state-of-the-art)\b/i, 'What evidence supports this comparative claim?'],
  [/\bholistic\b/i, 'Which parts or dimensions are included?'],
  [/\bsynerg(?:y|ies|ize)\b/i, 'What specific work or benefit does the collaboration produce?'],
  [/\bstreamlin(?:e|es|ed|ing)\s+(?:your|the|every)\b/i, 'Which step is removed or shortened?'],
  [/\btransform(?:s|ed|ing)?\s+(?:your|the|how)\b/i, 'What concrete workflow or outcome changes?'],
  [/\breimagin(?:e|es|ed|ing)\b/i, 'What specifically works differently from existing tools?'],
  [/\ball-in-one\s+(?:platform|solution|workspace|hub|suite)\b/i, 'Which specific jobs does it actually cover?'],
  [/\bbuilt\s+for\s+modern\s+(?:teams|developers|workflows|businesses)\b/i, 'Who specifically is the user, and what constraint matters?'],
  [/\bsay\s+goodbye\s+to\b/i, 'What exact friction is removed, and how?'],
  [/\btailored\s+to\s+your\s+needs\b/i, 'What actually adapts, and based on what input?'],
  [/\bfrictionless(?:ly)?\b/i, 'Which step or handoff is eliminated?'],
  [/\bturbo-?charg(?:e|es|ed|ing)\b/i, 'What measured change supports this claim, if applicable?'],
  [/\bnot\s+just\s+[^.!?\n]{1,45}(?:—|--|-|,)\s*(?:it['’]s|we['’]re|this\s+is)\b/i, 'Does this contrast explain a real capability or use template framing?'],
  [/\bmore\s+than\s+(?:just\s+)?a\s+[a-z]+\b/i, 'What concrete capability distinguishes this product?'],
  [/\b[A-Z][a-z]{2,14}\.\s+[A-Z][a-z]{2,14}\.\s+[A-Z][a-z]{2,14}\./, 'Do these three standalone claims add concrete detail?'],
  [/\b(?:oops|whoops(?:ie)?|uh[- ]oh)\s*!/i, 'Does this message explain what happened and how to recover without forced playfulness?'],
];

const buzzwordCopy = {
  id: 'buzzword-copy',
  severity: 'warn',
  exts: [...COPY, ...COMPOSE],
  summary: 'Buzzword copy ("Elevate your workflow", "Seamless", "Unlock").',
  check({ text, pos }) {
    const out = [];
    let lineStart = 0;
    for (const line of text.split('\n')) {
      for (const [re, hint] of buzzwords) {
        const m = re.exec(line);
        if (m) {
          out.push({ ...pos(lineStart + m.index), message: `Buzzword "${m[0].trim()}". ${hint} Treat this heuristic as a review prompt, not a verdict; keep precise, supported copy.` });
          break;
        }
      }
      lineStart += line.length + 1;
    }
    return out;
  },
};

const loremIpsum = {
  id: 'lorem-ipsum',
  severity: 'warn',
  exts: [...COPY, ...COMPOSE],
  summary: 'Placeholder lorem ipsum text.',
  check({ text, pos }) {
    const m = /lorem ipsum|dolor sit amet|consectetur adipiscing/i.exec(text);
    return m ? [{ ...pos(m.index), message: 'Possible lorem ipsum placeholder. Confirm it is not quoted or example content before replacing it.' }] : [];
  },
};

const SPACING_PROP =
  /(?<![\w-])(?:padding|margin)(?:-(?:top|right|bottom|left|inline|block)(?:-(?:start|end))?|(?:Top|Right|Bottom|Left|Inline|Block)(?:Start|End)?)?\s*:|(?<![\w-])(?:row-|column-)?gap\s*:|\b(?:rowGap|columnGap)\s*:/g;

const spacingOffScale = {
  id: 'spacing-off-scale',
  severity: 'warn',
  exts: STYLE,
  summary: 'Spacing values outside the configured scale (review signal).',
  check({ text, pos, config, resolveCssVars }) {
    const scale = new Set(config.spacingScale);
    const bad = []; // { idx, label }
    const check = (idx, px, label) => {
      if (!scale.has(Math.abs(px))) bad.push({ idx, label });
    };

    for (const m of text.matchAll(SPACING_PROP)) {
      const rest = resolveCssVars(text.slice(m.index + m[0].length)).split(/[;}\n]/)[0];
      const value = stripColors(rest.replace(/(?:calc|clamp|min|max)\([^)]*\)/g, ' '));
      for (const t of value.matchAll(/(?<![\w.-])(-?\d*\.?\d+)(px|rem)\b/g)) {
        check(m.index, toPx(t[1], t[2]), `${t[1]}${t[2]}`);
      }
    }

    const TW = /(?<![A-Za-z0-9_-])(-?)(?:p|px|py|pt|pr|pb|pl|ps|pe|m|mx|my|mt|mr|mb|ml|ms|me|gap|gap-x|gap-y|space-x|space-y)-(\d+(?:\.\d+)?|\[[^\]\s]+\])(?![\w.-])/g;
    for (const m of text.matchAll(TW)) {
      const raw = m[2];
      if (raw.startsWith('[')) {
        const t = /^\[(\d*\.?\d+)(px|rem)\]$/.exec(raw)
          ?? /^(\d*\.?\d+)(px|rem)$/.exec(resolveCssVars(raw.slice(1, -1).replace(/_/g, ' ')).trim());
        if (t) check(m.index, toPx(t[1], t[2]), m[0]);
      } else {
        check(m.index, parseFloat(raw) * 4, m[0]);
      }
    }

    if (!bad.length) return [];
    bad.sort((a, b) => a.idx - b.idx);
    const sample = [...new Set(bad.map((b) => b.label))].slice(0, 4).join(', ');
    return [{ ...pos(bad[0].idx), message: `${bad.length} spacing value${bad.length > 1 ? 's' : ''} outside the configured scale (${sample}; scale: ${config.spacingScale.filter((n) => n).join(' ')}). Review against component geometry and responsive needs; off-scale values are not automatically defects.` }];
  },
};

const centerAll = {
  id: 'center-all',
  severity: 'warn',
  exts: STYLE,
  summary: 'Repeated center-aligned text (review signal).',
  check({ text, pos, config }) {
    const hits = [
      ...text.matchAll(/(?<![A-Za-z0-9_-])(?:[a-z0-9]+:)*text-center(?![\w-])/g),
      ...text.matchAll(/text-align\s*:\s*center/g),
    ].sort((a, b) => a.index - b.index);
    if (hits.length < config.centerRepeat) return [];
    return [{ ...pos(hits[0].index), message: `${hits.length} center-aligned blocks. Check scanability and content width; centered alignment can fit short or promotional content.` }];
  },
};

function durationsMs(value, { all }) {
  const out = [];
  for (const layer of splitTop(value)) {
    if (/\binfinite\b/.test(layer)) continue;
    const times = [...layer.matchAll(/(?<![\w.-])(\d*\.?\d+)(ms|s)\b/g)].map((t) => (t[2] === 's' ? parseFloat(t[1]) * 1000 : parseFloat(t[1])));
    if (all) out.push(...times);
    else if (times.length) out.push(times[0]);
  }
  return out;
}

const motionDuration = {
  id: 'motion-duration',
  severity: 'warn',
  exts: STYLE,
  summary: 'Transition or animation duration outside the configured range (review signal).',
  check({ text, pos, config }) {
    const out = [];
    const { motionMinMs: lo, motionMaxMs: hi } = config;
    const flag = (idx, ms) =>
      out.push({ ...pos(idx), message: `${fmt(ms)}ms motion (configured range ${lo}-${hi}ms). Check interaction purpose and reduced-motion behavior; this threshold is project-specific.` });
    const bad = (ms) => ms > 0 && (ms < lo || ms > hi);

    for (const m of text.matchAll(/(?<![\w-])(transition|animation)(-duration)?\s*:\s*([^;}]+)/g)) {
      const ms = durationsMs(m[3], { all: Boolean(m[2]) }).find(bad);
      if (ms !== undefined) flag(m.index, ms);
    }
    for (const m of text.matchAll(/(?<![A-Za-z0-9_-])(?:[a-z0-9]+:)*duration-(\d+)(?![\w-])/g)) {
      const ms = parseInt(m[1], 10);
      if (bad(ms)) flag(m.index, ms);
    }
    for (const m of text.matchAll(/(?<![A-Za-z0-9_-])(?:[a-z0-9]+:)*duration-\[(\d*\.?\d+)(ms|s)\]/g)) {
      const ms = m[2] === 's' ? parseFloat(m[1]) * 1000 : parseFloat(m[1]);
      if (bad(ms)) flag(m.index, ms);
    }
    return out;
  },
};

const pureBlackWhite = {
  id: 'pure-black-white',
  severity: 'warn',
  exts: [...STYLE, 'kt'],
  summary: 'Pure #000 backgrounds (review signal).',
  check({ text, pos }) {
    const out = [];
    const msg = 'Pure black background. Review contrast, brand, and theme states; pure black can be intentional.';
    for (const m of text.matchAll(/(?<![\w-])background(?:-color)?\s*:\s*(?:#000(?:000)?|black)(?![\w-])/gi)) out.push({ ...pos(m.index), message: msg });
    for (const m of text.matchAll(/(?<![A-Za-z0-9_-])(?:[a-z0-9]+:)*bg-(?:black(?![/\w-])|\[#000(?:000)?\])/g)) out.push({ ...pos(m.index), message: msg });
    for (const m of text.matchAll(/(?:\.background|containerColor\s*=)\s*\(?\s*(?:Color\.Black|Color\(\s*0xFF000000\s*\))/g)) out.push({ ...pos(m.index), message: msg });
    return out;
  },
};

// Project-level rule. check() is a no-op; lint.mjs aggregates iconImports().
const iconMix = {
  id: 'icon-mix',
  severity: 'warn',
  exts: SCRIPTS,
  scope: 'project',
  summary: 'More than one icon set imported across the project.',
  check() { return []; },
};

function isNonZeroBlur(raw) {
  const num = parseFloat(raw);
  return Number.isNaN(num) || num > 0;
}

const backdropBlur = {
  id: 'backdrop-blur',
  severity: 'warn',
  exts: [...STYLE, 'kt'],
  summary: 'Repeated backdrop-blur surfaces in a file (review signal).',
  check({ text, pos, config, resolveCssVars }) {
    const hits = [];
    for (const m of text.matchAll(/(?<![\w-])(?:-webkit-)?backdrop-filter\s*:\s*([^;}\n]+)/gi)) {
      const body = resolveCssVars(m[1]);
      for (const b of body.matchAll(/\bblur\(([^)]+)\)/gi)) {
        if (isNonZeroBlur(b[1].trim())) { hits.push(m.index); break; }
      }
    }
    for (const m of text.matchAll(/\bbackdropFilter\s*:\s*(['"`])([^'"`]+)\1/g)) {
      for (const b of m[2].matchAll(/\bblur\(([^)]+)\)/gi)) {
        if (isNonZeroBlur(b[1].trim())) { hits.push(m.index); break; }
      }
    }
    for (const m of text.matchAll(/(?<![A-Za-z0-9_-])(?:[a-z0-9-]+:)*backdrop-blur(?:-(xs|sm|md|lg|xl|2xl|3xl|\[([^\]\s]+)\]))?(?![\w-])/g)) {
      if (m[2] && !isNonZeroBlur(m[2].trim())) continue;
      hits.push(m.index);
    }
    for (const m of text.matchAll(/\.hazeEffect\s*\(/g)) hits.push(m.index);
    for (const m of text.matchAll(/\.blur\s*\(\s*(\d+(?:\.\d+)?)\.dp/g)) {
      if (parseFloat(m[1]) > 0) hits.push(m.index);
    }
    if (hits.length < config.blurRepeat) return [];
    hits.sort((a, b) => a - b);
    return [{ ...pos(hits[0]), message: `${hits.length} backdrop-blur surface${hits.length > 1 ? 's' : ''} in one file (threshold ${config.blurRepeat}). Check text contrast over dynamic layers and GPU cost; frosted blur can fit isolated floating panels.` }];
  },
};

const gradientText = {
  id: 'gradient-text',
  severity: 'warn',
  exts: STYLE,
  summary: 'Gradient-clipped transparent text (review signal).',
  check({ text, pos }) {
    const out = [];
    const msg = 'Gradient-clipped text detected. Check contrast across every gradient stop and fallback readability; decorative text gradients can reduce legibility.';
    for (const block of text.matchAll(/\{([^{}]*)\}/g)) {
      const body = block[1];
      const clip = /(?<![\w-])(?:-webkit-)?background-clip\s*:\s*text(?:\s*!important)?(?:\s*;|\s*$)/i.exec(body);
      if (!clip) continue;
      if (/(?:(?<![\w-])(?:-webkit-)?text-fill-color|(?<![\w-])color)\s*:\s*transparent(?:\s*!important)?(?:\s*;|\s*$)/i.test(body)) {
        out.push({ ...pos(block.index + 1 + clip.index), message: msg });
      }
    }
    for (const attr of text.matchAll(/\bclass(?:Name)?\s*=\s*(['"`])([\s\S]*?)\1/g)) {
      const tokens = [...attr[2].matchAll(/\S+/g)];
      const bodyOffset = attr.index + attr[0].indexOf(attr[2]);
      const clipTok = tokens.find((t) => /^(?:[a-z0-9-]+:)*bg-clip-text$/.test(t[0]));
      if (!clipTok) continue;
      if (tokens.some((t) => /^(?:[a-z0-9-]+:)*text-(?:transparent|\[transparent\])$/.test(t[0]))) {
        out.push({ ...pos(bodyOffset + clipTok.index), message: msg });
      }
    }
    return out;
  },
};

const SKELETON_HINT = /\b(?:skeleton|shimmer|loading|placeholder)\b/i;

const decorativePulse = {
  id: 'decorative-pulse',
  severity: 'warn',
  exts: STYLE,
  summary: 'Pulse, bounce, or ping animations (review signal).',
  check({ text, pos }) {
    const out = [];
    for (const attr of text.matchAll(/\bclass(?:Name)?\s*=\s*(['"`])([\s\S]*?)\1/g)) {
      const bodyOffset = attr.index + attr[0].indexOf(attr[2]);
      const hasSkeleton = SKELETON_HINT.test(attr[2]);
      for (const tok of attr[2].matchAll(/\S+/g)) {
        const m = /^(?:[a-z0-9-]+:)*animate-(ping|bounce|pulse)$/.exec(tok[0]);
        if (!m) continue;
        if (m[1] === 'pulse' && hasSkeleton) continue;
        out.push({
          ...pos(bodyOffset + tok.index),
          message: `Animation class "${tok[0]}". Confirm it signals real live status or loading rather than decorative attention motion, and verify prefers-reduced-motion.`,
        });
      }
    }
    for (const m of text.matchAll(/(?<![\w-])animation(?:-name)?\s*:\s*([^;}\n]+)/gi)) {
      const nameMatch = /\b(pulse|bounce|ping)\b/i.exec(m[1]);
      if (!nameMatch) continue;
      const lineStart = text.lastIndexOf('\n', m.index) + 1;
      const lineEnd = text.indexOf('\n', m.index);
      const line = text.slice(lineStart, lineEnd === -1 ? text.length : lineEnd);
      if (nameMatch[1].toLowerCase() === 'pulse' && SKELETON_HINT.test(line)) continue;
      out.push({
        ...pos(m.index),
        message: `Animation "${nameMatch[1]}". Confirm it signals real live status or loading rather than decorative attention motion, and verify prefers-reduced-motion.`,
      });
    }
    return out;
  },
};

const focusOutlineHidden = {
  id: 'focus-outline-hidden',
  severity: 'warn',
  exts: STYLE,
  summary: 'Focus outline removed without a replacement in the same block (review signal).',
  check({ text, pos }) {
    const out = [];
    const msg = 'Focus outline removed without a visible replacement in this block. Verify that :focus-visible provides an accessible keyboard focus indicator.';
    for (const block of text.matchAll(/([^{};]*)\{([^{}]*)\}/g)) {
      const selector = block[1];
      if (/:not\(\s*:focus-visible\s*\)/i.test(selector)) continue;
      const body = block[2];
      const outline = /(?<![\w-])outline\s*:\s*(?:none|0(?:px)?)(?:\s*!important)?(?:\s*;|\s*$)/i.exec(body)
        ?? /(?<![\w-])outline-width\s*:\s*0(?:px)?(?:\s*!important)?(?:\s*;|\s*$)/i.exec(body);
      if (!outline) continue;
      if (/(?<![\w-])(?:box-shadow|border(?:-color|-width)?|outline-offset)\s*:/i.test(body)) continue;
      const bodyStart = block.index + block[1].length + 1;
      out.push({ ...pos(bodyStart + outline.index), message: msg });
    }
    for (const attr of text.matchAll(/\bclass(?:Name)?\s*=\s*(['"`])([\s\S]*?)\1/g)) {
      const tokens = [...attr[2].matchAll(/\S+/g)];
      const bodyOffset = attr.index + attr[0].indexOf(attr[2]);
      const hiddenTok = tokens.find((t) => /^(?:[a-z0-9-]+:)*outline-(?:none|0)$/.test(t[0]));
      if (!hiddenTok) continue;
      const hasReplacement = tokens.some((t) => /^(?:[a-z0-9-]+:)*(?:focus-visible|focus):(?:ring(?:-\S+)?|outline-(?!none$|0$)\S*|outline$|border(?:-\S+)?)$/.test(t[0]));
      if (!hasReplacement) out.push({ ...pos(bodyOffset + hiddenTok.index), message: msg });
    }
    return out;
  },
};

const placeholderUi = {
  id: 'placeholder-ui',
  severity: 'warn',
  exts: MARKUP,
  summary: 'Dead template links, placeholder media URLs, or dummy personas (review signal).',
  check({ text, pos }) {
    const out = [];
    for (const m of text.matchAll(/\bhref\s*=\s*(['"])\s*(#|javascript:(?:void\(\s*0\s*\)|;?)|)\s*\1/gi)) {
      out.push({ ...pos(m.index), message: `Placeholder link (${m[0].trim()}). Replace with a real destination or interactive control, or suppress if intentional.` });
    }
    for (const m of text.matchAll(/https?:\/\/(?:via\.placeholder\.com|placehold\.co|placekitten\.com|dummyimage\.com)\b[^\s"'`<>)]*/gi)) {
      out.push({ ...pos(m.index), message: 'Placeholder image URL detected. Replace with real product media or verify before release.' });
    }
    for (const m of text.matchAll(/\b(?:(?:John|Jane)\s+Doe|Acme\s+(?:Corp(?:oration)?|Inc\.?|Co\.?)|(?:user|test|demo|hello|contact)@example\.(?:com|org|net))\b/gi)) {
      out.push({ ...pos(m.index), message: `Placeholder identity "${m[0].trim()}". Replace with real or clearly marked example content.` });
    }
    return out;
  },
};

const COLOR_TOKEN_RE = /#[0-9a-fA-F]{3,8}\b|(?:oklch|rgba?|hsla?)\([^)]*\)|\b[a-zA-Z]+\b/g;

function isColoredToken(token) {
  if (/^[a-zA-Z]+$/.test(token) && !isKnownColorName(token)) return false;
  const rgb = parseColor(token);
  if (!rgb) return false;
  return Math.max(rgb.r, rgb.g, rgb.b) - Math.min(rgb.r, rgb.g, rgb.b) >= 25;
}

const coloredGlow = {
  id: 'colored-glow',
  severity: 'warn',
  exts: [...STYLE, 'kt'],
  summary: 'Colored shadow or neon glow effect (review signal).',
  check({ text, pos, resolveCssVars }) {
    const out = [];
    const msg = 'Colored shadow or glow detected. Confirm it signals active focus or state rather than decorative neon haze, and verify contrast.';
    const hasColoredShadow = (raw) => {
      const resolved = resolveCssVars(raw);
      return splitTop(resolved).some((layer) => (layer.match(COLOR_TOKEN_RE) ?? []).some(isColoredToken));
    };

    for (const m of text.matchAll(/(?<![\w-])box-shadow\s*:\s*([^;}\n]+)/gi)) {
      if (hasColoredShadow(m[1])) out.push({ ...pos(m.index), message: msg });
    }
    for (const m of text.matchAll(/\bboxShadow\s*:\s*(['"`])([^'"`]+)\1/g)) {
      if (hasColoredShadow(m[2])) out.push({ ...pos(m.index), message: msg });
    }
    for (const m of text.matchAll(/drop-shadow\(/g)) {
      const close = balanced(text, m.index + m[0].length - 1);
      if (close !== -1 && hasColoredShadow(text.slice(m.index + m[0].length, close))) {
        out.push({ ...pos(m.index), message: msg });
      }
    }
    for (const m of text.matchAll(/(?<![A-Za-z0-9_-])(?:[a-z0-9-]+:)*(?:drop-)?shadow-(?:purple|violet|indigo|blue|sky|cyan|teal|emerald|green|pink|rose|fuchsia|amber|orange|red|neon|glow)-\d{2,3}(?:\/\d+)?(?![\w-])/g)) {
      out.push({ ...pos(m.index), message: msg });
    }
    for (const m of text.matchAll(/(?<![A-Za-z0-9_-])(?:[a-z0-9-]+:)*(?:drop-)?shadow-\[([^\]]+)\]/g)) {
      if (hasColoredShadow(m[1].replace(/_/g, ' '))) out.push({ ...pos(m.index), message: msg });
    }
    for (const m of text.matchAll(/\.shadow\s*\([^)]*(?:ambientColor|spotColor)\s*=\s*(Color\.[A-Z]\w*|Color\(\s*0x(?:[0-9a-fA-F]{2})?([0-9a-fA-F]{6})\s*\))/g)) {
      const ref = m[1];
      if (/^Color\.(?:Black|White|Gray|DarkGray|LightGray|Transparent)$/i.test(ref)) continue;
      if (m[2] && !isColoredToken(`#${m[2]}`)) continue;
      out.push({ ...pos(m.index), message: msg });
    }
    return out;
  },
};

const nestedCards = {
  id: 'nested-cards',
  severity: 'warn',
  exts: [...MARKUP, 'kt'],
  summary: 'Card or panel nested inside another card (review signal).',
  check({ text, ext, pos }) {
    const out = [];
    const msg = 'Nested card container detected. Check whether dividers, spacing, or one grouped container would clarify hierarchy.';
    if (ext === 'kt') {
      let depth = 0;
      const cardDepths = [];
      for (const m of text.matchAll(/\b(?:Elevated|Outlined)?Card\s*(?:\([^)]*\))?\s*\{|\{|\}/g)) {
        if (m[0] === '}') {
          depth = Math.max(0, depth - 1);
          while (cardDepths.length && cardDepths[cardDepths.length - 1] > depth) cardDepths.pop();
        } else if (m[0] === '{') {
          depth += 1;
        } else {
          if (cardDepths.length > 0) out.push({ ...pos(m.index), message: msg });
          depth += 1;
          cardDepths.push(depth);
        }
      }
      return out;
    }

    const componentStack = [];
    const divCardDepths = [];
    let divDepth = 0;
    for (const m of text.matchAll(/<\/?(?:Card|Panel|div)\b[^>]*>/gi)) {
      const tag = m[0];
      const lower = tag.toLowerCase();
      if (lower.startsWith('</div')) {
        divDepth = Math.max(0, divDepth - 1);
        while (divCardDepths.length && divCardDepths[divCardDepths.length - 1] > divDepth) divCardDepths.pop();
      } else if (lower.startsWith('</')) {
        componentStack.pop();
      } else if (lower.startsWith('<div')) {
        if (tag.endsWith('/>')) continue;
        divDepth += 1;
        if (/\bclass(?:Name)?\s*=\s*(['"`])[^'"`]*\bcard\b[^'"`]*\1/i.test(tag)) {
          if (divCardDepths.length > 0) out.push({ ...pos(m.index), message: msg });
          divCardDepths.push(divDepth);
        }
      } else {
        if (tag.endsWith('/>')) {
          if (componentStack.length > 0) out.push({ ...pos(m.index), message: msg });
        } else {
          if (componentStack.length > 0) out.push({ ...pos(m.index), message: msg });
          componentStack.push(lower.startsWith('<card') ? 'card' : 'panel');
        }
      }
    }
    return out;
  },
};

const leftBorderCallout = {
  id: 'left-border-callout',
  severity: 'warn',
  exts: STYLE,
  summary: 'Repeated thick left-border accent callouts in a file (review signal).',
  check({ text, pos, config }) {
    const hits = [];
    for (const m of text.matchAll(/(?<![\w-])border-(?:left|inline-start)(?:-width)?\s*:\s*([^;}\n]+)/gi)) {
      const size = /(\d*\.?\d+)(px|rem)\b/i.exec(m[1]);
      if (size && toPx(size[1], size[2]) >= 3) hits.push(m.index);
    }
    for (const m of text.matchAll(/(?<![A-Za-z0-9_-])(?:[a-z0-9-]+:)*border-[ls]-(?:([48])|\[(\d*\.?\d+)(px|rem)\])(?![\w-])/g)) {
      if (m[1]) hits.push(m.index);
      else if (m[2] && toPx(m[2], m[3]) >= 3) hits.push(m.index);
    }
    if (hits.length < config.calloutRepeat) return [];
    hits.sort((a, b) => a - b);
    return [{ ...pos(hits[0]), message: `${hits.length} left-border callout stripes in one file (threshold ${config.calloutRepeat}). Review whether continuous borders, spacing, or semantic indicators give cleaner structure.` }];
  },
};

const badgeSpam = {
  id: 'badge-spam',
  severity: 'warn',
  exts: [...MARKUP, 'kt'],
  summary: 'Repeated badge or pill elements in a single file (review signal).',
  check({ text, ext, pos, config }) {
    const hits = [];
    if (ext === 'kt') {
      for (const m of text.matchAll(/\b(?:Badge|AssistChip|FilterChip|SuggestionChip|InputChip)\s*[({]/g)) hits.push(m.index);
    } else {
      for (const m of text.matchAll(/<(?:Badge|Chip|Tag|Pill)\b/g)) hits.push(m.index);
      for (const attr of text.matchAll(/\bclass(?:Name)?\s*=\s*(['"`])([\s\S]*?)\1/g)) {
        const bodyOffset = attr.index + attr[0].indexOf(attr[2]);
        const tokens = [...attr[2].matchAll(/\S+/g)];
        const pillTok = tokens.find((t) => /^(?:[a-z0-9-]+:)*(?:badge|pill|chip)$/.test(t[0]));
        if (pillTok) {
          hits.push(bodyOffset + pillTok.index);
          continue;
        }
        const roundedFull = tokens.find((t) => /^(?:[a-z0-9-]+:)*rounded-full$/.test(t[0]));
        const micro = tokens.some((t) => /^(?:[a-z0-9-]+:)*text-(?:xs|\[1[01]px\])$/.test(t[0]));
        if (roundedFull && micro) hits.push(bodyOffset + roundedFull.index);
      }
    }
    if (hits.length < config.badgeRepeat) return [];
    hits.sort((a, b) => a - b);
    return [{ ...pos(hits[0]), message: `${hits.length} badge/pill elements in one file (threshold ${config.badgeRepeat}). Confirm each badge carries active status or filtering rather than decorative pill noise.` }];
  },
};

const unverifiedClaim = {
  id: 'unverified-claim',
  severity: 'warn',
  exts: [...COPY, ...COMPOSE],
  summary: 'Unverified social-proof metrics or vanity numbers (review signal).',
  check({ text, pos }) {
    const out = [];
    const patterns = [
      /\b(?:\d{1,3}(?:,\d{3})+|\d+[kKmM]\+)\s*\+?\s*(?:users|teams|developers|customers|companies|downloads|stars)\b/i,
      /\b99\.9+%\s*(?:uptime|availability|accuracy|reliability)\b/i,
      /\b4\.[89]\s*(?:\/\s*5|out of 5|★|stars?)\b/i,
      /\btrusted\s+by\s+(?:thousands|millions|leading|top|\d[\d,]*\+?)\s+(?:of\s+)?(?:teams|companies|developers|users|brands)\b/i,
    ];
    let lineStart = 0;
    for (const line of text.split('\n')) {
      for (const re of patterns) {
        const m = re.exec(line);
        if (m) {
          out.push({ ...pos(lineStart + m.index), message: `Social-proof or metric claim "${m[0].trim()}". Verify a real source and date for this figure, or remove placeholder metrics.` });
          break;
        }
      }
      lineStart += line.length + 1;
    }
    return out;
  },
};

const microText = {
  id: 'micro-text',
  severity: 'warn',
  exts: [...STYLE, 'kt'],
  summary: 'Font size below readable minimum (review signal).',
  check({ text, ext, pos, config, resolveCssVars }) {
    const out = [];
    const min = config.minFontPx;
    const report = (idx, label) =>
      out.push({ ...pos(idx), message: `Micro text size (${label}; review threshold ${min}px). Check readability, zoom behavior, and WCAG contrast.` });

    if (ext === 'kt') {
      for (const m of text.matchAll(/\b(\d+(?:\.\d+)?)\.sp\b/g)) {
        const sp = parseFloat(m[1]);
        if (sp > 0 && sp < min) report(m.index, `${m[1]}.sp`);
      }
      return out;
    }
    for (const m of text.matchAll(/(?<![\w-])font-size\s*:\s*([^;}\n]+)/gi)) {
      const resolved = resolveCssVars(m[1]);
      const val = /^\s*(\d*\.?\d+)(px|rem)\b/i.exec(resolved);
      if (val) {
        const px = toPx(val[1], val[2]);
        if (px > 0 && px < min) report(m.index, `${val[1]}${val[2]}`);
      }
    }
    for (const m of text.matchAll(/(?<![A-Za-z0-9_-])(?:[a-z0-9-]+:)*text-\[(\d*\.?\d+)(px|rem)\](?![\w-])/g)) {
      const px = toPx(m[1], m[2]);
      if (px > 0 && px < min) report(m.index, `${m[1]}${m[2]}`);
    }
    return out;
  },
};

const humanizerClichePatterns = [
  [/\b(?:as an ai(?: language model)?|i['’]d be happy to|i am happy to|certainly!\s+here(?:'s| is)|sure!\s+here(?:'s| is)|hope this helps|let me know if you need anything else|feel free to reach out|don['’]t hesitate to contact)\b/i, 'Remove leaked chatbot framing and speak directly in the product voice.'],
  [/\b(?:sebagai model bahasa ai|tentu!\s*berikut adalah|dengan senang hati saya|semoga penjelasan ini membantu|jangan ragu untuk menghubungi)\b/i, 'Hapus gaya balasan asisten dan tulis langsung instruksi produk yang konkret.'],
  [/\b(?:stands as a testament|serves as a testament|serves as a reminder|pivotal moment|watershed moment|enduring legacy|indelible mark|a rich tapestry of|ever-evolving (?:landscape|world)|paradigm shift)\b/i, 'Replace significance inflation with verifiable facts, dates, and product behavior.'],
  [/\b(?:berdiri sebagai bukti nyata|momen penting yang menentukan|warisan yang tak lekang|lanskap digital yang terus|pergeseran paradigma)\b/i, 'Ganti melebih-lebihkan makna dengan fakta, tanggal, atau perilaku nyata.'],
  [/\b(?:without further ado|it is worth noting that)\b|\b(?:needless to say|first and foremost|in conclusion)\b,/i, 'Trim essay throat-clearing and open with the concrete subject.'],
  [/\b(?:di era digital saat ini|di dunia yang serba cepat|tak dapat dipungkiri bahwa|tanpa basa-basi lagi|perlu dicatat bahwa)\b/i, 'Pangkas kalimat pembuka basa-basi dan langsung ke pokok informasi.'],
  [/(?:—[^\n]*){3,}/, 'Split stacked em-dashes into direct sentences for human readability.'],
];

const humanizerCliche = {
  id: 'humanizer-cliche',
  severity: 'warn',
  exts: [...COPY, ...COMPOSE],
  summary: 'AI essay/chatbot clichés, hollow openers, or stacked em-dashes (review signal).',
  check({ text, pos }) {
    const out = [];
    let lineStart = 0;
    for (const line of text.split('\n')) {
      for (const [re, hint] of humanizerClichePatterns) {
        const m = re.exec(line);
        if (m) {
          out.push({
            ...pos(lineStart + m.index),
            message: `Humanizer signal "${m[0].trim().slice(0, 48)}". ${hint} Treat this heuristic as a review prompt, not an authorship verdict.`,
          });
          break;
        }
      }
      lineStart += line.length + 1;
    }
    return out;
  },
};

const GENERIC_CTA_LABEL = /^(?:click here|here|learn more|read more|see more|more info|get started|submit|klik di sini|baca selengkapnya|pelajari lebih lanjut|mulai sekarang|kirim)(?:\s*(?:\.\.\.|…|→))?$/i;

const genericCta = {
  id: 'generic-cta',
  severity: 'warn',
  exts: [...MARKUP, ...COMPOSE],
  summary: 'Generic standalone link or button label without a concrete object (review signal).',
  check({ text, ext, pos }) {
    const out = [];
    const msg = (label) =>
      `Generic CTA label "${label}". Name the action and destination/object for accessibility and human clarity; keep short labels only when surrounding context makes the action unambiguous.`;
    if (ext === 'kt') {
      for (const m of text.matchAll(/\b(?:Text|Outlined|Elevated|FilledTonal)?Button\s*\([^)]*\)\s*\{[^{}]*\bText\(\s*"([^"\n]+)"/g)) {
        const label = m[1].trim();
        if (GENERIC_CTA_LABEL.test(label)) out.push({ ...pos(m.index), message: msg(label) });
      }
      return out;
    }
    for (const tag of scanOpeningTags(text, new Set(['a', 'button']))) {
      if (tag.selfClosing || /\baria-(?:label|labelledby|hidden)\s*=/i.test(tag.attrs)) continue;
      const closeRe = new RegExp(`<\\/${tag.tagName}\\s*>`, 'i');
      const closeMatch = closeRe.exec(text.slice(tag.end + 1));
      if (!closeMatch) continue;
      const innerRaw = text.slice(tag.end + 1, tag.end + 1 + closeMatch.index);
      const innerText = innerRaw.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim();
      if (GENERIC_CTA_LABEL.test(innerText)) {
        out.push({ ...pos(tag.index), message: msg(innerText) });
      }
    }
    return out;
  },
};

const urgencyPatterns = [
  /\bonly\s+\d+\s+(?:left|remaining|spots?|seats?|items?|slots?)\b/i,
  /\bhurry[!,.]?\s+(?:limited|only|offer|before)\b/i,
  /\blimited[- ]time\s+(?:offer|deal|discount|access)\b/i,
  /\boffer\s+(?:ends|expires)\s+(?:in|soon|tonight|today)\b/i,
  /\bact\s+now\s+before\b/i,
  /\bno,?\s+thanks?,?\s+i\s+(?:don['’]t\s+want|hate|prefer\s+(?:staying|losing|paying\s+more))\b/i,
  /\b(?:hanya\s+tersisa\s+\d+|slot\s+terbatas|promo\s+(?:segera\s+)?berakhir\s+(?:dalam|hari ini)|buruan\s+sebelum\s+kehabisan|tidak,?\s+saya\s+(?:lebih\s+suka\s+bayar\s+mahal|tidak\s+mau\s+berkembang))\b/i,
];

const darkPatternUrgency = {
  id: 'dark-pattern-urgency',
  severity: 'warn',
  exts: [...COPY, ...COMPOSE],
  summary: 'Artificial scarcity, countdown urgency, or confirm-shaming copy (review signal).',
  check({ text, pos }) {
    const out = [];
    let lineStart = 0;
    for (const line of text.split('\n')) {
      for (const re of urgencyPatterns) {
        const m = re.exec(line);
        if (m) {
          out.push({
            ...pos(lineStart + m.index),
            message: `Urgency or confirm-shaming pattern "${m[0].trim()}". Verify that inventory or deadline limits are real and keep decline actions neutral.`,
          });
          break;
        }
      }
      lineStart += line.length + 1;
    }
    return out;
  },
};

const clickableDiv = {
  id: 'clickable-div',
  severity: 'warn',
  exts: MARKUP,
  summary: 'Clickable non-semantic container missing role and keyboard handler (review signal).',
  check({ text, pos }) {
    const out = [];
    for (const tag of scanOpeningTags(text, new Set(['div', 'span', 'section', 'article', 'li', 'p']))) {
      if (!/(?:^|\s)(?:on[cC]lick|@click|on:click)\s*=/.test(tag.attrs)) continue;
      const hasRole = /\brole\s*=/.test(tag.attrs);
      const hasKeyHandler = /\b(?:on[kK]ey(?:[dD]own|[uU]p|[pP]ress)|@keydown|@keyup|on:keydown)\s*=/.test(tag.attrs);
      if (!hasRole && !hasKeyHandler) {
        out.push({
          ...pos(tag.index),
          message: `<${tag.tagName}> uses a click handler without role or keyboard handling. Prefer semantic <button> or <a>, or verify keyboard activation and accessible role.`,
        });
      }
    }
    return out;
  },
};

const transitionAll = {
  id: 'transition-all',
  severity: 'warn',
  exts: STYLE,
  summary: 'Transitions targeting "all" properties instead of explicit properties (review signal).',
  check({ text, pos }) {
    const out = [];
    const msg = 'Transition targets "all" properties. Consider naming specific properties (opacity, transform, color) to avoid layout/paint surprises and check prefers-reduced-motion.';
    for (const m of text.matchAll(/(?<![\w-])transition(?:-property)?\s*:\s*([^;}\n]+)/gi)) {
      if (/\ball\b/i.test(m[1])) out.push({ ...pos(m.index), message: msg });
    }
    for (const m of text.matchAll(/\btransition(?:Property)?\s*:\s*(['"`])([^'"`]+)\1/g)) {
      if (/\ball\b/i.test(m[2])) out.push({ ...pos(m.index), message: msg });
    }
    for (const attr of text.matchAll(/\bclass(?:Name)?\s*=\s*(['"`])([\s\S]*?)\1/g)) {
      const bodyOffset = attr.index + attr[0].indexOf(attr[2]);
      for (const tok of attr[2].matchAll(/\S+/g)) {
        if (/^(?:[a-z0-9-]+:)*transition-all(?![\w-])$/.test(tok[0])) {
          out.push({ ...pos(bodyOffset + tok.index), message: msg });
        }
      }
    }
    return out;
  },
};

const viewportHeightLock = {
  id: 'viewport-height-lock',
  severity: 'warn',
  exts: STYLE,
  summary: 'Fixed 100vh lock without dvh/svh dynamic viewport fallback (review signal).',
  check({ text, pos, resolveCssVars }) {
    const out = [];
    const msg = 'Fixed 100vh height lock without 100dvh/100svh in the same rule or class list. Check mobile browser toolbars, virtual keyboard overlap, and content clipping.';
    for (const block of text.matchAll(/\{([^{}]*)\}/g)) {
      const body = block[1];
      const vh = /(?<![\w-])(?:min-height|height|minHeight|height)\s*:\s*(['"`]?)([^;},\n]*100vh[^;},\n]*)\1/i.exec(body);
      if (!vh) continue;
      const resolvedBody = resolveCssVars(body);
      if (/\b100[ds]vh\b/i.test(resolvedBody)) continue;
      out.push({ ...pos(block.index + 1 + vh.index), message: msg });
    }
    for (const attr of text.matchAll(/\bclass(?:Name)?\s*=\s*(['"`])([\s\S]*?)\1/g)) {
      const tokens = [...attr[2].matchAll(/\S+/g)];
      const bodyOffset = attr.index + attr[0].indexOf(attr[2]);
      const lockTok = tokens.find((t) => /^(?:[a-z0-9-]+:)*(?:min-)?h-(?:screen|\[100vh\])$/.test(t[0]));
      if (!lockTok) continue;
      const hasDynamicFallback = tokens.some((t) => /^(?:[a-z0-9-]+:)*(?:min-)?h-(?:dvh|svh|\[100[ds]vh\])$/.test(t[0]));
      if (!hasDynamicFallback) out.push({ ...pos(bodyOffset + lockTok.index), message: msg });
    }
    return out;
  },
};

const zIndexEscalation = {
  id: 'z-index-escalation',
  severity: 'warn',
  exts: STYLE,
  summary: 'Escalated z-index value outside a modest stacking scale (review signal).',
  check({ text, pos, config }) {
    const out = [];
    const max = config.zIndexMax;
    const report = (idx, val) =>
      out.push({ ...pos(idx), message: `High z-index (${val}; review threshold ${max}). Review stacking-context isolation or shared layer tokens instead of arbitrary integer escalation.` });
    for (const m of text.matchAll(/(?<![\w-])z-index\s*:\s*(\d+)(?![\w-])/gi)) {
      const n = parseInt(m[1], 10);
      if (n >= max) report(m.index, n);
    }
    for (const m of text.matchAll(/\bzIndex\s*:\s*(\d+)\b/g)) {
      const n = parseInt(m[1], 10);
      if (n >= max) report(m.index, n);
    }
    for (const m of text.matchAll(/(?<![A-Za-z0-9_-])(?:[a-z0-9-]+:)*z-(?:\[(\d+)\]|(\d+))(?![\w-])/g)) {
      const n = parseInt(m[1] ?? m[2], 10);
      if (n >= max) report(m.index, `z-${m[1] ? `[${m[1]}]` : m[2]}`);
    }
    return out;
  },
};

const importantOverride = {
  id: 'important-override',
  severity: 'warn',
  exts: STYLE,
  summary: 'Repeated !important overrides in a single file (review signal).',
  check({ text, pos, config }) {
    const hits = [];
    const stripped = maskReducedMotionMedia(text);
    for (const m of stripped.matchAll(/!\s*important\b/gi)) {
      hits.push(m.index);
    }
    for (const attr of stripped.matchAll(/\bclass(?:Name)?\s*=\s*(['"`])([\s\S]*?)\1/g)) {
      const bodyOffset = attr.index + attr[0].indexOf(attr[2]);
      for (const tok of attr[2].matchAll(/\S+/g)) {
        if (/^(?:[a-z0-9-]+:)*![a-z][a-z0-9_-]*(?:\[[^\]]+\])?$/.test(tok[0])) {
          hits.push(bodyOffset + tok.index);
        }
      }
    }
    if (hits.length < config.importantRepeat) return [];
    hits.sort((a, b) => a - b);
    return [{
      ...pos(hits[0]),
      message: `${hits.length} !important overrides in one file (threshold ${config.importantRepeat}, excluding prefers-reduced-motion resets). Review cascade and specificity before adding overrides.`,
    }];
  },
};

export function iconFamily(mod) {
  const rules = [
    [/^(?:lucide(?:-[a-z]+)*|@lucide\/.+)$/, () => 'lucide'],
    [/^@heroicons\//, () => 'heroicons'],
    [/^(?:@phosphor-icons\/|phosphor-react)/, () => 'phosphor'],
    [/^(?:@tabler\/icons|tabler-icons)/, () => 'tabler'],
    [/^react-icons\/(\w+)/, (m) => ({ lu: 'lucide', hi: 'heroicons', hi2: 'heroicons', pi: 'phosphor', tb: 'tabler' })[m[1]] ?? `react-icons/${m[1]}`],
    [/^@radix-ui\/react-icons/, () => 'radix-icons'],
    [/^@fortawesome\//, () => 'fontawesome'],
    [/^(?:react-feather|feather-icons)/, () => 'feather'],
    [/^(?:remixicon|@remixicon\/)/, () => 'remix'],
    [/^@mui\/icons-material/, () => 'material'],
    [/^bootstrap-icons/, () => 'bootstrap'],
  ];
  for (const [re, name] of rules) {
    const m = re.exec(mod);
    if (m) return name(m);
  }
  return null;
}

export function iconImports(text) {
  const out = [];
  for (const m of text.matchAll(/(?:from\s*|import\s*|require\(\s*)(['"])([^'"]+)\1/g)) {
    const family = iconFamily(m[2]);
    if (family) out.push({ idx: m.index, family });
  }
  return out;
}

export const RULES = [
  fontDefault, gradientPurpleBlue, emojiIcon, buzzwordCopy, loremIpsum,
  cardGrid3, shadowHeavy, radiusBlanket, spacingOffScale, centerAll,
  motionDuration, pureBlackWhite, iconMix, backdropBlur, gradientText,
  decorativePulse, focusOutlineHidden, placeholderUi, coloredGlow,
  nestedCards, leftBorderCallout, badgeSpam, unverifiedClaim, microText,
  humanizerCliche, genericCta, darkPatternUrgency, clickableDiv,
  transitionAll, viewportHeightLock, zIndexEscalation, importantOverride,
];

export const RULE_IDS = RULES.map((r) => r.id);
