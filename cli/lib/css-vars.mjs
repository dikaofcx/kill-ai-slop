const GLOBAL_SELECTOR = /^(?::root|html)(?:\s*,\s*(?::root|html))*$/i;
const GLOBAL_THEME = /^@theme(?:\s+(?:inline|static))?$/i;
const MAX_VAR_DEPTH = 12;
const UNRESOLVED = '__killslop_unresolved_css_var__';

function stripComments(text) {
  let out = '';
  let quote = '';
  for (let i = 0; i < text.length;) {
    const ch = text[i];
    if (quote) {
      out += ch;
      if (ch === '\\' && i + 1 < text.length) out += text[++i];
      else if (ch === quote) quote = '';
      i += 1;
    } else if (ch === '"' || ch === "'") {
      quote = ch;
      out += ch;
      i += 1;
    } else if (ch === '/' && text[i + 1] === '*') {
      const end = text.indexOf('*/', i + 2);
      out += ' ';
      i = end < 0 ? text.length : end + 2;
    } else {
      out += ch;
      i += 1;
    }
  }
  return out;
}

function topLevelBlocks(text) {
  const blocks = [];
  let depth = 0;
  let open = -1;
  let headerStart = 0;
  let nested = false;
  let quote = '';
  let parens = 0;
  let brackets = 0;

  for (let i = 0; i < text.length;) {
    const ch = text[i];
    if (quote) {
      if (ch === '\\') i += 2;
      else { if (ch === quote) quote = ''; i += 1; }
      continue;
    }
    if (ch === '/' && text[i + 1] === '*') {
      const end = text.indexOf('*/', i + 2);
      i = end < 0 ? text.length : end + 2;
      continue;
    }
    if (ch === '"' || ch === "'") { quote = ch; i += 1; continue; }
    if (ch === '(') { parens += 1; i += 1; continue; }
    if (ch === ')' && parens) { parens -= 1; i += 1; continue; }
    if (ch === '[') { brackets += 1; i += 1; continue; }
    if (ch === ']' && brackets) { brackets -= 1; i += 1; continue; }
    if (parens || brackets) { i += 1; continue; }

    if (ch === ';' && depth === 0) headerStart = i + 1;
    else if (ch === '{') {
      if (depth === 0) {
        open = i;
        nested = false;
      } else if (depth === 1) nested = true;
      depth += 1;
    } else if (ch === '}' && depth > 0) {
      depth -= 1;
      if (depth === 0) {
        blocks.push({ header: text.slice(headerStart, open), body: text.slice(open + 1, i), nested });
        headerStart = i + 1;
        open = -1;
      }
    }
    i += 1;
  }
  return blocks;
}

function splitDeclarations(body) {
  const parts = [];
  let start = 0;
  let depth = 0;
  let quote = '';
  for (let i = 0; i < body.length; i += 1) {
    const ch = body[i];
    if (quote) {
      if (ch === '\\') i += 1;
      else if (ch === quote) quote = '';
    } else if (ch === '"' || ch === "'") quote = ch;
    else if (ch === '(') depth += 1;
    else if (ch === ')' && depth) depth -= 1;
    else if (ch === ';' && depth === 0) {
      parts.push(body.slice(start, i));
      start = i + 1;
    }
  }
  parts.push(body.slice(start));
  return parts;
}

function collectGlobalVariables(text) {
  const clean = stripComments(text);
  const declarations = new Map();
  for (const block of topLevelBlocks(clean)) {
    const header = block.header.trim();
    if (block.nested || (!GLOBAL_SELECTOR.test(header) && !GLOBAL_THEME.test(header))) continue;
    for (const declaration of splitDeclarations(block.body)) {
      const colon = declaration.indexOf(':');
      if (colon < 0) continue;
      const name = declaration.slice(0, colon).trim();
      if (!/^--[a-z\d_-]+$/i.test(name)) continue;
      const value = declaration.slice(colon + 1).replace(/\s*!important\s*$/i, '').trim();
      if (!value) continue;
      const values = declarations.get(name) ?? [];
      values.push(value);
      declarations.set(name, values);
    }
  }

  // Any second declaration (including a scoped or conditional override) makes
  // the value context-dependent, so the linter must leave it unresolved.
  const counts = new Map();
  for (const match of clean.matchAll(/(?:^|[;{}])\s*(--[a-z\d_-]+)\s*:/gim)) {
    const name = match[1];
    counts.set(name, (counts.get(name) ?? 0) + 1);
  }
  const safe = new Map();
  for (const [name, values] of declarations) {
    if (values.length === 1 && counts.get(name) === 1) safe.set(name, values[0]);
  }
  return safe;
}

function matchingParen(text, open) {
  let depth = 0;
  let quote = '';
  for (let i = open; i < text.length; i += 1) {
    const ch = text[i];
    if (quote) {
      if (ch === '\\') i += 1;
      else if (ch === quote) quote = '';
    } else if (ch === '"' || ch === "'") quote = ch;
    else if (ch === '/' && text[i + 1] === '*') {
      const end = text.indexOf('*/', i + 2);
      if (end < 0) return -1;
      i = end + 1;
    } else if (ch === '(') depth += 1;
    else if (ch === ')' && --depth === 0) return i;
  }
  return -1;
}

function varName(body) {
  let depth = 0;
  let quote = '';
  for (let i = 0; i < body.length; i += 1) {
    const ch = body[i];
    if (quote) {
      if (ch === '\\') i += 1;
      else if (ch === quote) quote = '';
    } else if (ch === '"' || ch === "'") quote = ch;
    else if (ch === '(') depth += 1;
    else if (ch === ')' && depth) depth -= 1;
    else if (ch === ',' && depth === 0) return body.slice(0, i).trim();
  }
  return body.trim();
}

function resolveValue(value, variables, chain = new Set()) {
  let out = '';
  let quote = '';
  let complete = true;
  for (let i = 0; i < value.length;) {
    const ch = value[i];
    if (quote) {
      out += ch;
      if (ch === '\\' && i + 1 < value.length) out += value[++i];
      else if (ch === quote) quote = '';
      i += 1;
      continue;
    }
    if (ch === '"' || ch === "'") { quote = ch; out += ch; i += 1; continue; }
    if (ch === '/' && value[i + 1] === '*') {
      const end = value.indexOf('*/', i + 2);
      const stop = end < 0 ? value.length : end + 2;
      out += value.slice(i, stop);
      i = stop;
      continue;
    }

    const isFunction = (i === 0 || !/[\w-]/.test(value[i - 1])) && /^var\s*\(/i.test(value.slice(i));
    if (!isFunction) { out += ch; i += 1; continue; }
    const open = value.indexOf('(', i);
    const close = matchingParen(value, open);
    if (close < 0) {
      complete = false;
      out += UNRESOLVED;
      break;
    }
    const name = varName(value.slice(open + 1, close));
    const replacement = variables.get(name);
    if (!replacement || chain.has(name) || chain.size >= MAX_VAR_DEPTH) {
      complete = false;
      out += UNRESOLVED;
    } else {
      const nextChain = new Set(chain);
      nextChain.add(name);
      const resolved = resolveValue(replacement, variables, nextChain);
      if (resolved.complete) out += resolved.value;
      else { complete = false; out += UNRESOLVED; }
    }
    i = close + 1;
  }
  return { value: complete ? out : UNRESOLVED, complete };
}

export function createCssVarResolver(text) {
  const variables = collectGlobalVariables(text);
  return (value) => resolveValue(value, variables).value;
}
