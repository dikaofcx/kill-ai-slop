import { test } from 'node:test';
import assert from 'node:assert/strict';
import { DEFAULTS, RULES, RULE_IDS } from '../lib/rules.mjs';
import { lintText, lintFiles } from '../lib/lint.mjs';
import { contrastRatio, parseColor } from '../lib/color.mjs';

const ids = (text, ext = 'css') => lintText(text, ext, DEFAULTS).findings.map((f) => f.rule);
const has = (text, rule, ext) => ids(text, ext).includes(rule);

test('font-default: flags a primary Inter or Roboto, ignores fallbacks and look-alikes', () => {
  assert.ok(has("body { font-family: 'Inter', sans-serif }", 'font-default'));
  assert.ok(has('body { font-family: Roboto, Arial }', 'font-default'));
  assert.ok(has("const s = { fontFamily: 'Inter, sans-serif' }", 'font-default', 'tsx'));
  assert.ok(has("theme: { fontFamily: { sans: ['Inter', 'sans-serif'] } }", 'font-default', 'js'));
  assert.ok(has('<link href="https://fonts.googleapis.com/css2?family=Inter:wght@400">', 'font-default', 'html'));
  assert.ok(has("import { Inter } from 'next/font/google'", 'font-default', 'tsx'));
  assert.ok(!has("body { font-family: system-ui, 'Inter', sans-serif }", 'font-default'));
  assert.ok(!has("body { font-family: 'Inter Tight', sans-serif }", 'font-default'));
  assert.ok(!has('<link href="https://fonts.googleapis.com/css2?family=Roboto+Mono">', 'font-default', 'html'));
  assert.ok(!has('body { font-family: var(--font-body) }', 'font-default'));
});

test('gradient-purple-blue: hex, rgb, hsl, oklch, named and Tailwind forms', () => {
  assert.ok(has('a { background: linear-gradient(135deg, #7c3aed, #3b82f6) }', 'gradient-purple-blue'));
  assert.ok(has('a { background: linear-gradient(to right, rgb(124, 58, 237), rgba(59, 130, 246, .8)) }', 'gradient-purple-blue'));
  assert.ok(has('a { background: linear-gradient(90deg, hsl(270 80% 60%), hsl(220 90% 60%)) }', 'gradient-purple-blue'));
  assert.ok(has('a { background: linear-gradient(135deg, oklch(62% 0.18 300), oklch(65% 0.17 235)) }', 'gradient-purple-blue'));
  assert.ok(has('a { background: linear-gradient(135deg, oklch(62% 45% 300), oklch(65% 43% 235)) }', 'gradient-purple-blue'));
  assert.ok(has('a { background: linear-gradient(purple, blue) }', 'gradient-purple-blue'));
  assert.ok(has('a { background: linear-gradient(#8b5cf6, #ec4899) }', 'gradient-purple-blue'));
  assert.ok(has('<div class="bg-gradient-to-r from-purple-500 to-blue-500">', 'gradient-purple-blue', 'html'));
  assert.ok(has('<div className="bg-gradient-to-br from-indigo-500 via-purple-500\n to-pink-500">', 'gradient-purple-blue', 'tsx'));
  assert.ok(!has('a { background: linear-gradient(180deg, #f7f6f3, #e9e6df) }', 'gradient-purple-blue'));
  assert.ok(!has('a { background: linear-gradient(#ff4d00, #ffb000) }', 'gradient-purple-blue'));
  assert.ok(!has('a { background: linear-gradient(oklch(68% 0.18 35), oklch(75% 0.15 70)) }', 'gradient-purple-blue'));
  assert.ok(!has('<div class="bg-gradient-to-r from-orange-500 to-amber-500">', 'gradient-purple-blue', 'html'));
  assert.ok(!has('<div class="bg-gradient-to-r from-blue-500 to-cyan-500">', 'gradient-purple-blue', 'html'));
});

test('emoji-icon: flags pictographs in markup only, allows flags and text symbols', () => {
  assert.ok(has('<li>🚀 Fast</li>', 'emoji-icon', 'html'));
  assert.ok(has('<button>⚡ Go</button>', 'emoji-icon', 'tsx'));
  assert.ok(!has('<li>✓ Included</li>', 'emoji-icon', 'html'));
  assert.ok(!has('<span>🇮🇩</span>', 'emoji-icon', 'html'));
  assert.ok(!has("console.log('🚀 started')", 'emoji-icon', 'ts'));
  assert.ok(!has('<p>© 2026 ™</p>', 'emoji-icon', 'html'));
});

test('buzzword-copy and lorem-ipsum', () => {
  assert.ok(has('<h1>Elevate your workflow</h1>', 'buzzword-copy', 'html'));
  assert.ok(has('Seamless integration', 'buzzword-copy', 'md'));
  assert.ok(has('Unlock the full potential of your team', 'buzzword-copy', 'md'));
  assert.ok(has('A game-changing release', 'buzzword-copy', 'md'));
  assert.ok(has('<p>Streamline your workflow with our all-in-one platform built for modern teams.</p>', 'buzzword-copy', 'html'));
  assert.ok(has('<p>Say goodbye to manual work with frictionless setup tailored to your needs.</p>', 'buzzword-copy', 'html'));
  assert.ok(has('<p>Not just a dashboard — it\'s your command center.</p>', 'buzzword-copy', 'html'));
  assert.ok(has('<p>Fast. Simple. Secure.</p>', 'buzzword-copy', 'html'));
  assert.ok(has('<string name="err">Oops! Try again.</string>', 'buzzword-copy', 'xml'));
  assert.ok(!has('const door = unlock(key)', 'buzzword-copy', 'tsx'));
  assert.ok(!has('<p>Reconciles 9 of 10 bank lines automatically.</p>', 'buzzword-copy', 'html'));
  assert.ok(has('<p>Lorem ipsum dolor sit amet</p>', 'lorem-ipsum', 'html'));
  assert.ok(!has('<p>Real copy</p>', 'lorem-ipsum', 'html'));
});

test('card-grid-3', () => {
  assert.ok(has('.g { display:grid; grid-template-columns: repeat(3, 1fr) }', 'card-grid-3'));
  assert.ok(has('.g { grid-template-columns: 1fr 1fr 1fr; }', 'card-grid-3'));
  assert.ok(has('<div class="grid md:grid-cols-3 gap-8">', 'card-grid-3', 'html'));
  assert.ok(!has('.g { grid-template-columns: 2fr 1fr }', 'card-grid-3'));
  assert.ok(!has('<div class="grid grid-cols-2 lg:grid-cols-4">', 'card-grid-3', 'html'));
  assert.ok(!has('<div class="grid-cols-30">', 'card-grid-3', 'html'));
});

test('shadow-heavy: parses layers, colors and Tailwind', () => {
  assert.ok(has('.c { box-shadow: 0 20px 40px rgba(0,0,0,.25) }', 'shadow-heavy'));
  assert.ok(has('.c { box-shadow: 0 1px 2px #000, 0 30px 60px rgba(0,0,0,.3) }', 'shadow-heavy'));
  assert.ok(has('.c { filter: drop-shadow(0 20px 40px rgba(0,0,0,.4)) }', 'shadow-heavy'));
  assert.ok(has('<div class="shadow-2xl">', 'shadow-heavy', 'html'));
  assert.ok(has('<div class="shadow-[0_20px_50px_rgba(0,0,0,0.3)]">', 'shadow-heavy', 'html'));
  assert.ok(!has('.c { box-shadow: 0 2px 8px rgba(0,0,0,.2) }', 'shadow-heavy'));
  assert.ok(!has('.c { box-shadow: 0 0 0 1px rgba(0,0,0,.1) }', 'shadow-heavy'));
  assert.ok(!has('<div class="shadow-md">', 'shadow-heavy', 'html'));
});

test('radius-blanket needs repetition', () => {
  assert.ok(has('<a class="rounded-2xl"></a><b class="rounded-2xl"></b><i class="rounded-3xl"></i>', 'radius-blanket', 'html'));
  assert.ok(has('.a{border-radius:16px}.b{border-radius:20px}.c{border-radius:1.5rem}', 'radius-blanket'));
  assert.ok(!has('<a class="rounded-2xl"></a>', 'radius-blanket', 'html'));
  assert.ok(!has('.a{border-radius:999px}.b{border-radius:999px}.c{border-radius:9999px}', 'radius-blanket'));
  assert.ok(!has('.a{border-radius:2px}.b{border-radius:4px}.c{border-radius:8px}', 'radius-blanket'));
});

test('spacing-off-scale: CSS, rem and Tailwind', () => {
  assert.ok(has('.a { padding: 13px }', 'spacing-off-scale'));
  assert.ok(has('.a { margin: 0 auto; padding-top: 1.25rem }', 'spacing-off-scale'));
  assert.ok(has('<div class="p-5">', 'spacing-off-scale', 'html'));
  assert.ok(has('<div class="md:mt-10 gap-3.5">', 'spacing-off-scale', 'html'));
  assert.ok(has('<div class="p-[13px]">', 'spacing-off-scale', 'html'));
  assert.ok(!has('.a { padding: 16px 24px; margin: 0 auto; gap: 8px }', 'spacing-off-scale'));
  assert.ok(!has('.a { padding: 1rem 1.5rem; margin-top: -32px }', 'spacing-off-scale'));
  assert.ok(!has('.a { padding: clamp(1rem, 4vw, 3rem) }', 'spacing-off-scale'));
  assert.ok(!has('<div class="p-4 md:px-6 gap-8 mt-12 mx-auto">', 'spacing-off-scale', 'html'));
  assert.ok(!has('.a { border: 1px solid; width: 13px; top: 5px }', 'spacing-off-scale'));
});

test('global CSS variables resolve for font, gradient, and spacing without shifting locations', () => {
  const text = `:root {
  --font-body: "Inter", sans-serif;
  --violet: #7c3aed;
  --blue: #3b82f6;
  --space-base: 13px;
  --space-card: var(--space-base);
}
body { font-family: var(--font-body); }
.hero { background: linear-gradient(90deg, var(--violet), var(--blue)); }
.card { padding: var(--space-card); }
`;
  const findings = lintText(text, 'css', DEFAULTS).findings;
  assert.deepEqual(findings.map((finding) => finding.rule).sort(), [
    'font-default', 'gradient-purple-blue', 'spacing-off-scale',
  ]);
  const font = findings.find((finding) => finding.rule === 'font-default');
  assert.equal(font.line, 8);
  assert.equal(font.col, 8);
});

test('CSS variable resolution supports @theme and leaves scoped, conditional, duplicate, and cyclic values unresolved', () => {
  assert.ok(has('@theme { --font-body: Roboto, sans-serif; }\nbody { font-family: var(--font-body); }', 'font-default'));
  const ignored = [
    '.card { --space: 13px; padding: var(--space); }',
    '.card { padding: var(--missing-space, 13px); }',
    '@media (min-width: 40rem) { :root { --space: 13px; } } .card { padding: var(--space); }',
    ':root { --space: 13px; } .theme { --space: 8px; } .card { padding: var(--space); }',
    ':root { --space-a: var(--space-b); --space-b: var(--space-a); } .card { padding: var(--space-a); }',
  ];
  for (const text of ignored) assert.ok(!has(text, 'spacing-off-scale'), text);
});

test('center-all counts repeats', () => {
  assert.ok(has('<i class="text-center"></i>'.repeat(4), 'center-all', 'html'));
  assert.ok(!has('<i class="text-center"></i>'.repeat(3), 'center-all', 'html'));
});

test('motion-duration: shorthand, longhand, delay and Tailwind', () => {
  assert.ok(has('a { transition: all 0.8s ease }', 'motion-duration'));
  assert.ok(has('a { transition: opacity 200ms ease, transform 1s ease }', 'motion-duration'));
  assert.ok(has('a { transition-duration: 600ms }', 'motion-duration'));
  assert.ok(has('<div class="duration-700">', 'motion-duration', 'html'));
  assert.ok(has('<div class="duration-[1.2s]">', 'motion-duration', 'html'));
  assert.ok(!has('a { transition: opacity 200ms ease 1s }', 'motion-duration'));
  assert.ok(!has('a { transition: color 150ms ease-out }', 'motion-duration'));
  assert.ok(!has('a { animation: spin 1s linear infinite }', 'motion-duration'));
  assert.ok(!has('<div class="duration-300">', 'motion-duration', 'html'));
});

test('pure-black-white', () => {
  assert.ok(has('body { background: #000 }', 'pure-black-white'));
  assert.ok(has('body { background-color: black }', 'pure-black-white'));
  assert.ok(has('<body class="bg-black">', 'pure-black-white', 'html'));
  assert.ok(!has('<div class="bg-black/50">', 'pure-black-white', 'html'));
  assert.ok(!has('body { background: #0b0b0f }', 'pure-black-white'));
});

test('suppression comments', () => {
  const bad = "body { font-family: 'Inter' }";
  assert.deepEqual(ids(`/* killslop-disable-file */\n${bad}`), []);
  assert.deepEqual(ids(`/* killslop-disable-file font-default */\n${bad}`), []);
  assert.deepEqual(ids(`${bad} /* killslop-disable-line */`), []);
  assert.deepEqual(ids(`/* killslop-disable-next-line font-default */\n${bad}`), []);
  assert.deepEqual(ids(`/* killslop-disable-next-line card-grid-3 */\n${bad}`), ['font-default']);
  assert.deepEqual(ids(`${bad}\n/* killslop-disable-next-line */\n${bad}`), ['font-default']);
});

test('config can turn rules off and change severity', () => {
  const config = { ...DEFAULTS, rules: { 'font-default': 'off', 'card-grid-3': 'error' } };
  const r = lintText("body { font-family: Inter } .g { grid-template-columns: repeat(3, 1fr) }", 'css', config).findings;
  assert.deepEqual(r.map((f) => [f.rule, f.severity]), [['card-grid-3', 'error']]);
});

test('findings carry accurate line and column', () => {
  const f = lintText("a { color: red }\n\nbody { font-family: Inter }", 'css', DEFAULTS).findings[0];
  assert.equal(f.line, 3);
  assert.equal(f.col, 8);
});

test('icon-mix is project level', async () => {
  const fs = await import('node:fs');
  const os = await import('node:os');
  const path = await import('node:path');
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'ks-icons-'));
  fs.writeFileSync(path.join(dir, 'a.tsx'), "import { Home } from 'lucide-react';\n");
  fs.writeFileSync(path.join(dir, 'b.tsx'), "import { HomeIcon } from '@heroicons/react/24/outline';\n");
  const mixed = lintFiles([path.join(dir, 'a.tsx'), path.join(dir, 'b.tsx')], DEFAULTS, dir);
  assert.deepEqual(mixed.map((f) => f.rule), ['icon-mix']);
  assert.match(mixed[0].message, /lucide, heroicons/);
  assert.match(mixed[0].message, /can be intentional/i);
  assert.doesNotMatch(mixed[0].message, /Pick one set/i);
  fs.writeFileSync(path.join(dir, 'b.tsx'), "import { X } from 'react-icons/lu';\n");
  assert.deepEqual(lintFiles([path.join(dir, 'a.tsx'), path.join(dir, 'b.tsx')], DEFAULTS, dir), []);
  fs.rmSync(dir, { recursive: true, force: true });
});

test('backdrop-blur: flags repeated frosted surfaces, resolves CSS vars, and respects blurRepeat', () => {
  assert.ok(has('<div class="backdrop-blur-md"></div><div class="backdrop-blur"></div><div class="md:backdrop-blur-lg"></div>', 'backdrop-blur', 'html'));
  assert.ok(has(':root { --glass: blur(12px); }\n.a { backdrop-filter: var(--glass); }\n.b { -webkit-backdrop-filter: blur(8px); }\n.c { backdrop-filter: blur(16px); }', 'backdrop-blur'));
  assert.ok(!has('<div class="backdrop-blur-md"></div><div class="backdrop-blur-none"></div><div class="backdrop-blur-[0px]"></div>', 'backdrop-blur', 'html'));
  assert.ok(!has('.a { backdrop-filter: blur(0px); } .b { backdrop-filter: blur(8px); }', 'backdrop-blur'));
  const custom = lintText('<div class="backdrop-blur-md"></div>', 'html', { ...DEFAULTS, blurRepeat: 1 }).findings;
  assert.deepEqual(custom.map((f) => f.rule), ['backdrop-blur']);
});

test('gradient-text: flags CSS and Tailwind gradient text without crossing blocks', () => {
  assert.ok(has('.hero { background-clip: text; -webkit-text-fill-color: transparent; }', 'gradient-text'));
  assert.ok(has('.hero { -webkit-background-clip: text; color: transparent; }', 'gradient-text'));
  assert.ok(has('<h1 className="bg-gradient-to-r from-cyan-400 to-blue-500 bg-clip-text text-transparent">Title</h1>', 'gradient-text', 'tsx'));
  assert.ok(!has('.a { background-clip: text; } .b { color: transparent; }', 'gradient-text'));
  assert.ok(!has('<span class="bg-clip-text"></span><span class="text-transparent"></span>', 'gradient-text', 'html'));
});

test('decorative-pulse: flags ping/bounce and non-skeleton pulse animations', () => {
  assert.ok(has('<span class="animate-ping"></span>', 'decorative-pulse', 'html'));
  assert.ok(has('<span class="md:animate-bounce"></span>', 'decorative-pulse', 'html'));
  assert.ok(has('<span class="animate-pulse bg-emerald-400">Live</span>', 'decorative-pulse', 'html'));
  assert.ok(has('.badge { animation: pulse 2s infinite; }', 'decorative-pulse'));
  assert.ok(!has('<div class="skeleton animate-pulse bg-slate-200"></div>', 'decorative-pulse', 'html'));
  assert.ok(!has('.loading-shimmer { animation: pulse 1.5s ease-in-out infinite; }', 'decorative-pulse'));
  assert.ok(!has('.spinner { animation: spin 1s linear infinite; }', 'decorative-pulse'));
});

test('focus-outline-hidden: flags removed outlines without visible replacements', () => {
  assert.ok(has('button:focus { outline: none; }', 'focus-outline-hidden'));
  assert.ok(has('a { outline: 0 !important; }', 'focus-outline-hidden'));
  assert.ok(has('<button class="outline-none px-4">Save</button>', 'focus-outline-hidden', 'html'));
  assert.ok(has('<input className="focus:outline-none border-b">', 'focus-outline-hidden', 'tsx'));
  assert.ok(!has('button:focus { outline: none; box-shadow: 0 0 0 2px #ff5b24; }', 'focus-outline-hidden'));
  assert.ok(!has('button:focus:not(:focus-visible) { outline: none; }', 'focus-outline-hidden'));
  assert.ok(!has('<button class="outline-none focus-visible:ring-2 focus-visible:ring-orange-500">Save</button>', 'focus-outline-hidden', 'html'));
});

test('placeholder-ui: flags dead links, placeholder image URLs, and dummy personas in markup', () => {
  assert.ok(has('<a href="#">Learn more</a>', 'placeholder-ui', 'html'));
  assert.ok(has('<a href="">Empty</a>', 'placeholder-ui', 'html'));
  assert.ok(has('<a href="javascript:void(0)">Click</a>', 'placeholder-ui', 'tsx'));
  assert.ok(has('<img src="https://placehold.co/600x400" alt="">', 'placeholder-ui', 'html'));
  assert.ok(has('<p>John Doe — Acme Corp (contact@example.com)</p>', 'placeholder-ui', 'html'));
  assert.ok(!has('<a href="#pricing">Pricing</a>', 'placeholder-ui', 'html'));
  assert.ok(!has('<a href="/docs">Docs</a>', 'placeholder-ui', 'html'));
  assert.ok(!has('<a href="#">Docs example</a>', 'placeholder-ui', 'md'));
});

test('colored-glow: flags saturated shadow glows in CSS, Tailwind, and Compose while allowing neutral elevation', () => {
  assert.ok(has('.card { box-shadow: 0 0 24px rgba(139, 92, 246, 0.5); }', 'colored-glow'));
  assert.ok(has('.card { filter: drop-shadow(0 0 12px #3b82f6); }', 'colored-glow'));
  assert.ok(has('<div class="shadow-lg shadow-purple-500/40"></div>', 'colored-glow', 'html'));
  assert.ok(has('Modifier.shadow(16.dp, ambientColor = Color(0xFF7C3AED))', 'colored-glow', 'kt'));
  assert.ok(!has('.card { box-shadow: 0 10px 28px rgba(30, 20, 10, 0.14); }', 'colored-glow'));
  assert.ok(!has('<div class="shadow-md shadow-slate-900/20"></div>', 'colored-glow', 'html'));
  assert.ok(!has('Modifier.shadow(8.dp, ambientColor = Color.Black)', 'colored-glow', 'kt'));
});

test('nested-cards: detects nested Card/card containers without flagging siblings', () => {
  assert.ok(has('<Card><Card>Inner</Card></Card>', 'nested-cards', 'tsx'));
  assert.ok(has('<div class="card"><div class="inner"><div class="card">Nested</div></div></div>', 'nested-cards', 'html'));
  assert.ok(has('Card { Column { Card { Text("Hi") } } }', 'nested-cards', 'kt'));
  assert.ok(!has('<Card>One</Card><Card>Two</Card>', 'nested-cards', 'tsx'));
  assert.ok(!has('<div class="card"><div>Row</div></div><div class="card">Two</div>', 'nested-cards', 'html'));
  assert.ok(!has('Card { Text("A") }\nCard { Text("B") }', 'nested-cards', 'kt'));
});

test('left-border-callout: flags repeated thick left-border stripes and respects calloutRepeat', () => {
  assert.ok(has('.a { border-left: 4px solid #3b82f6; } .b { border-inline-start: 3px solid #8b5cf6; }', 'left-border-callout'));
  assert.ok(has('<div class="border-l-4 border-indigo-500"></div><div class="border-s-4 border-blue-500"></div>', 'left-border-callout', 'html'));
  assert.ok(!has('.note { border-left: 4px solid #1265d8; }', 'left-border-callout'));
  assert.ok(!has('.a { border-left: 1px solid #333; } .b { border-left: 2px solid #333; }', 'left-border-callout'));
  const custom = lintText('.a { border-left: 4px solid #1265d8; }', 'css', { ...DEFAULTS, calloutRepeat: 1 }).findings;
  assert.deepEqual(custom.map((f) => f.rule), ['left-border-callout']);
});

test('badge-spam: flags repeated badges/pills in markup and Compose, respecting badgeRepeat', () => {
  assert.ok(has('<Badge>A</Badge><Badge>B</Badge><Badge>C</Badge><Badge>D</Badge>', 'badge-spam', 'tsx'));
  assert.ok(has('<span class="rounded-full text-xs">1</span>'.repeat(4), 'badge-spam', 'html'));
  assert.ok(has('AssistChip(onClick = {}); AssistChip(onClick = {}); FilterChip(selected = true, onClick = {}); Badge {}', 'badge-spam', 'kt'));
  assert.ok(!has('<Badge>New</Badge><Badge>Beta</Badge>', 'badge-spam', 'tsx'));
  const custom = lintText('<Badge>New</Badge>', 'tsx', { ...DEFAULTS, badgeRepeat: 1 }).findings;
  assert.deepEqual(custom.map((f) => f.rule), ['badge-spam']);
});

test('unverified-claim: flags common AI vanity proof claims while allowing normal metrics', () => {
  assert.ok(has('<p>Trusted by 10,000+ teams worldwide.</p>', 'unverified-claim', 'html'));
  assert.ok(has('<p>99.9% uptime and 4.9/5 rating.</p>', 'unverified-claim', 'html'));
  assert.ok(has('Text("Trusted by leading companies")', 'unverified-claim', 'kt'));
  assert.ok(!has('<p>Matches 9 of 10 bank lines automatically.</p>', 'unverified-claim', 'html'));
});

test('micro-text: flags sub-threshold font sizes in CSS, Tailwind, and Compose sp units', () => {
  assert.ok(has('.tag { font-size: 9px; }', 'micro-text'));
  assert.ok(has('<span class="text-[10px]">Beta</span>', 'micro-text', 'html'));
  assert.ok(has('Text("Label", fontSize = 10.sp)', 'micro-text', 'kt'));
  assert.ok(!has('.tag { font-size: 11px; }', 'micro-text'));
  assert.ok(!has('Text("Tab", fontSize = 12.sp)', 'micro-text', 'kt'));
  const custom = lintText('.tag { font-size: 11px; }', 'css', { ...DEFAULTS, minFontPx: 12 }).findings;
  assert.deepEqual(custom.map((f) => f.rule), ['micro-text']);
});

test('Jetpack Compose and Android XML extensions work with shared rules', () => {
  assert.ok(has('Brush.linearGradient(listOf(Color(0xFF7C3AED), Color(0xFF3B82F6)))', 'gradient-purple-blue', 'kt'));
  assert.ok(has('RoundedCornerShape(24.dp); RoundedCornerShape(20.dp); RoundedCornerShape(18.dp)', 'radius-blanket', 'kt'));
  assert.ok(has('<string name="hero">🚀 Elevate your workflow</string>', 'emoji-icon', 'xml'));
  assert.ok(has('<string name="hero">🚀 Elevate your workflow</string>', 'buzzword-copy', 'xml'));
});

test('humanizer-cliche: flags AI prose, chatbot framing, and stacked em-dashes while allowing plain copy', () => {
  assert.ok(has('Certainly! Here is your landing page.', 'humanizer-cliche', 'md'));
  assert.ok(has('<p>This stands as a testament to modern engineering.</p>', 'humanizer-cliche', 'html'));
  assert.ok(has('<string name="intro">Perlu dicatat bahwa sistem ini siap dipakai.</string>', 'humanizer-cliche', 'xml'));
  assert.ok(has('Speed — clarity — stability — precision in every release.', 'humanizer-cliche', 'md'));
  assert.ok(!has('The CLI — a small node script — reports text warnings.', 'humanizer-cliche', 'md'));
  assert.ok(!has('<p>Runs 32 heuristic checks in 20ms.</p>', 'humanizer-cliche', 'html'));
});

test('generic-cta: flags standalone vague CTAs while allowing labeled or contextual actions', () => {
  assert.ok(has('<a href="/docs">Learn more</a>', 'generic-cta', 'html'));
  assert.ok(has('<button type="button"><span>Submit</span></button>', 'generic-cta', 'tsx'));
  assert.ok(has('<a href="/guide">Klik di sini</a>', 'generic-cta', 'html'));
  assert.ok(has('Button(onClick = {}) { Text("Get started") }', 'generic-cta', 'kt'));
  assert.ok(!has('<a href="/docs" aria-label="Learn more about pricing">Learn more</a>', 'generic-cta', 'html'));
  assert.ok(!has('<button type="submit">Save invoice rules</button>', 'generic-cta', 'html'));
});

test('dark-pattern-urgency: flags artificial scarcity and confirm-shaming copy', () => {
  assert.ok(has('<p>Hurry! Only 3 spots left before tonight.</p>', 'dark-pattern-urgency', 'html'));
  assert.ok(has('<button>No thanks, I hate saving time</button>', 'dark-pattern-urgency', 'tsx'));
  assert.ok(has('Hanya tersisa 2 kursi untuk gelombang ini.', 'dark-pattern-urgency', 'md'));
  assert.ok(!has('<p>3 active checks remaining in queue.</p>', 'dark-pattern-urgency', 'html'));
});

test('clickable-div: flags clickable containers without role/keyboard support, handles JSX arrows', () => {
  assert.ok(has('<div onClick={() => openModal()}>Open</div>', 'clickable-div', 'tsx'));
  assert.ok(has('<span onclick="go()">Next</span>', 'clickable-div', 'html'));
  assert.ok(!has('<div role="button" tabIndex={0} onClick={() => openModal()}>Open</div>', 'clickable-div', 'tsx'));
  assert.ok(!has('<div onClick={close} onKeyDown={onEsc}>Backdrop</div>', 'clickable-div', 'tsx'));
  assert.ok(!has('<button type="button" onClick={() => openModal()}>Open</button>', 'clickable-div', 'tsx'));
});

test('transition-all: flags all-property transitions while allowing explicit properties', () => {
  assert.ok(has('.btn { transition: all 200ms ease; }', 'transition-all'));
  assert.ok(has('.btn { transition-property: all; }', 'transition-all'));
  assert.ok(has('<button class="transition-all duration-200">Save</button>', 'transition-all', 'html'));
  assert.ok(!has('.btn { transition: opacity 200ms ease, transform 200ms ease; }', 'transition-all'));
  assert.ok(!has('<button class="transition-colors duration-200">Save</button>', 'transition-all', 'html'));
  assert.ok(!has('<li><code>transition-all</code><span>Rule label</span></li>', 'transition-all', 'html'));
});

test('viewport-height-lock: flags unguarded 100vh/h-screen while allowing dvh/svh fallbacks', () => {
  assert.ok(has('.hero { min-height: 100vh; }', 'viewport-height-lock'));
  assert.ok(has('<main class="min-h-screen">', 'viewport-height-lock', 'html'));
  assert.ok(!has('.hero { min-height: 100vh; min-height: 100dvh; }', 'viewport-height-lock'));
  assert.ok(!has('<main class="min-h-screen min-h-[100dvh]">', 'viewport-height-lock', 'html'));
  assert.ok(!has('.hero { min-height: 70vh; }', 'viewport-height-lock'));
});

test('z-index-escalation: flags high arbitrary z-index values and respects zIndexMax', () => {
  assert.ok(has('.modal { z-index: 9999; }', 'z-index-escalation'));
  assert.ok(has('<div class="z-[999]">Overlay</div>', 'z-index-escalation', 'html'));
  assert.ok(has('const s = { zIndex: 500 };', 'z-index-escalation', 'tsx'));
  assert.ok(!has('.header { z-index: 30; }', 'z-index-escalation'));
  assert.ok(!has('<div class="z-50">Modal</div>', 'z-index-escalation', 'html'));
  const custom = lintText('.header { z-index: 30; }', 'css', { ...DEFAULTS, zIndexMax: 20 }).findings;
  assert.deepEqual(custom.map((f) => f.rule), ['z-index-escalation']);
});

test('important-override: flags repeated overrides while exempting prefers-reduced-motion resets', () => {
  assert.ok(has('.a{color:red!important}.b{margin:0!important}.c{padding:0!important}', 'important-override'));
  assert.ok(has('<div class="!p-4 !m-2 !text-sm">Card</div>', 'important-override', 'html'));
  assert.ok(!has('.a{color:red!important}.b{margin:0!important}', 'important-override'));
  assert.ok(!has('@media (prefers-reduced-motion: reduce) { * { animation: none !important; transition: none !important; scroll-behavior: auto !important; } }', 'important-override'));
  assert.ok(!has('const ready = !loading && !error && !disabled;', 'important-override', 'tsx'));
  const custom = lintText('.a { color: red !important; }', 'css', { ...DEFAULTS, importantRepeat: 1 }).findings;
  assert.deepEqual(custom.map((f) => f.rule), ['important-override']);
});

test('every rule id is covered by this suite', () => {
  assert.equal(RULE_IDS.length, 32);
});

test('all built-in heuristic rules default to advisory warnings', () => {
  assert.ok(RULES.every((rule) => rule.severity === 'warn'));
});

test('heuristic messages ask for contextual review instead of prescribing a visual recipe', () => {
  const finding = (text, ext, rule) => lintText(text, ext, DEFAULTS).findings.find((item) => item.rule === rule)?.message;
  const gradient = finding('.hero { background: linear-gradient(90deg, #7c3aed, #3b82f6); }', 'css', 'gradient-purple-blue');
  const grid = finding('<div class="grid-cols-3"></div>', 'html', 'card-grid-3');
  const copy = finding('<h1>Elevate your workflow</h1>', 'html', 'buzzword-copy');
  assert.match(gradient, /not a defect/i);
  assert.match(grid, /can be appropriate/i);
  assert.match(copy, /review prompt, not a verdict/i);
  assert.doesNotMatch([gradient, grid, copy].join(' '), /Fontshare|Uncut|asymmetric|bento|1px border|sharp \(2px\)|Left-align body copy|Use a tint/i);
});

test('Tailwind gradient detection stays within each class attribute', () => {
  const separated = '<div class="bg-gradient-to-r from-purple-500"></div><div class="from-green-500 to-blue-500"></div>';
  assert.ok(!has(separated, 'gradient-purple-blue', 'html'));
});

test('emoji locations account for astral characters before the finding', () => {
  const finding = lintText('<p>😀 🚀</p>', 'html', DEFAULTS).findings.find((item) => item.rule === 'emoji-icon');
  assert.equal(finding.line, 1);
  assert.equal(finding.col, 4);
});

test('contrast math matches known WCAG values', () => {
  assert.equal(contrastRatio(parseColor('#000'), parseColor('#fff')).toFixed(2), '21.00');
  assert.equal(contrastRatio(parseColor('#777'), parseColor('#fff')).toFixed(2), '4.48');
  assert.equal(contrastRatio(parseColor('rgb(0 0 0)'), parseColor('hsl(0 0% 100%)')).toFixed(2), '21.00');
  assert.ok(parseColor('oklch(0.62 0.18 265)'));
  assert.equal(contrastRatio(parseColor('oklch(0 0 0)'), parseColor('oklch(1 0 0)')).toFixed(2), '21.00');
  assert.equal(parseColor('oklch(62% 25% 265 / 50%)').a, 0.5);
  assert.equal(parseColor('nonsense'), null);
});

test('color parser rejects malformed and out-of-range CSS values', () => {
  for (const value of [
    'rgb(999 -1 0)', 'rgb(1foo 2 3)', 'rgb(256 0 0)', 'rgb(1 2 3 / 101%)',
    'rgba(1, 2, 3, 2)', 'hsl(0 200% -10%)', 'hsl(0 80 60%)', 'hsl(foo 50% 50%)',
    'oklch(120% 0.2 300)', 'oklch(0.5 -0.1 300)', 'oklch(0.5 0.2 nope)', 'oklch(0.5 0.2 300 / 120%)',
    'oklch(60%, 0.2, 300)', 'oklch(60% 101% 300)',
  ]) assert.equal(parseColor(value), null, value);
  assert.equal(parseColor('rgb(100% 0% 0% / 100%)').r, 255);
  assert.equal(parseColor('hsl(1turn 100% 50%)').r, 255);
});

test('transparent colors cannot be treated as a single contrast ratio', () => {
  const transparent = parseColor('rgba(0, 0, 0, .5)');
  assert.equal(transparent.a, 0.5);
  assert.throws(() => contrastRatio(transparent, parseColor('#fff')), /composited/i);
  assert.equal(parseColor('#0008').a, 136 / 255);
});
