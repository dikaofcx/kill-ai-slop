import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const skillContracts = [
  {
    name: 'kill-ai-slop',
    checks: [
      ['audit-only mode forbids code changes', /\*\*Audit saja:\*\* jangan mengubah kode/i],
      ['visual patterns are audit triggers, not automatic failures', /pola berikut adalah pemicu audit, bukan bukti otomatis bahwa desain salah/i],
      ['findings are evidence-led and bounded', /maksimal 3–7 masalah berdampak tinggi/i],
      ['unperformed checks cannot be claimed', /jangan mengklaim pemeriksaan yang tidak dilakukan/i],
      ['report distinguishes changed and unchanged tokens', /Tokens yang berubah:.*tidak diubah.*bila relevan/i],
      ['automatic AI-slop scoring is disallowed', /jangan memberi skor otomatis.*AI slop/i],
      ['core reference links remain named', /\[agents\.md\]\(references\/agents\.md\)[\s\S]*\[skills\.md\]\(references\/skills\.md\)[\s\S]*\[soul\.md\]\(references\/soul\.md\)/i],
    ],
  },
  {
    name: 'kill-ai-slop-a11y',
    checks: [
      ['spot-check cannot certify the whole product', /seluruh produk [“"]?compliant[”"]? dari spot-check/i],
      ['WCAG 2.2 contrast thresholds remain explicit', /4\.5:1[\s\S]{0,120}3:1/i],
      ['contrast values are not rounded into a pass', /nilai jangan dibulatkan untuk menyatakan lolos/i],
      ['target-size minimum and exceptions remain explicit', /24×24 CSS px[\s\S]{0,100}pengecualian/i],
      ['contrast tools are calculators, not auditors', /kalkulator, bukan auditor otomatis/i],
      ['semantic controls remain required', /<button>`\/`<a>` semantik bukan `<div onClick>`/i],
      ['descriptive labels remain required', /hindari tautan\/tombol generik seperti `"Click here"` atau `"Learn more"`/i],
    ],
  },
  {
    name: 'kill-ai-slop-code',
    checks: [
      ['the changed file must be causal', /pastikan file yang diubah memang penyebab masalah/i],
      ['reuse is preferred over unnecessary packages', /jangan memasang package baru jika API native atau sistem proyek sudah cukup/i],
      ['tests cannot be deleted or failures concealed', /jangan hapus tes atau menutupi kegagalan/i],
      ['visual results require rendered inspection', /tanpa melihat hasil terender/i],
      ['component, accessibility, route, data, and state contracts are preserved', /aksesibilitas, route, data, atau state/i],
    ],
  },
  {
    name: 'kill-ai-slop-copy',
    checks: [
      ['unsupported claims are flagged without replacement invention', /hapus atau tandai klaim yang tidak dapat dibuktikan; jangan membuat klaim pengganti/i],
      ['commercial and consent meaning is protected', /jangan mengubah harga, syarat, janji produk, status, consent, atau pesan risiko tanpa sumber dan izin yang sesuai/i],
      ['headline length remains optional guidance', /headline sekitar 6–10 kata dapat menjadi titik awal, bukan batas karakter universal/i],
      ['numbers are not forced without evidence', /jangan memaksa angka bila tidak ada data/i],
      ['humanizer patterns stay linked to the copy workflow', /\[panduan pola humanizer\]\(references\/humanizer-patterns\.md\)/i],
      ['humanizer edits never invent facts', /jangan mengarang angka, tenggat, atau testimonial/i],
    ],
  },
  {
    name: 'kill-ai-slop-mobile',
    checks: [
      ['missing viewport configuration requires narrow and wide samples', /jika tidak tersedia, pilih ukuran sempit dan ukuran lebar yang mewakili; laporkan nilainya/i],
      ['one viewport cannot establish responsiveness', /jangan mengklaim [“"]?mobile responsive[”"]? hanya karena satu viewport/i],
      ['target-size minimum and exceptions remain explicit', /24×24 CSS px dengan pengecualian yang berlaku/i],
      ['dynamic viewport units are required for full-height layouts', /`min-height: 100dvh` atau `100svh`/i],
      ['report states and checks that remain untested', /laporkan ukuran, alur, state, dan masalah yang belum diperiksa/i],
    ],
  },
  {
    name: 'kill-ai-slop-ui',
    checks: [
      ['measurement ranges are not pass/fail rules', /rentang untuk memulai audit, bukan aturan lulus\/gagal/i],
      ['12-column grids are not forced on every layout', /jangan memaksa grid 12 kolom/i],
      ['hero imagery is optional and evidence-based', /hero tidak wajib menambah visual[\s\S]{0,100}aset atau data nyata/i],
      ['only a few relevant references are selected', /pilih dua atau tiga sumber[\s\S]{0,150}bukan checklist/i],
      ['the token CSS file is explicitly optional', /tokens-template\.css[\s\S]{0,120}titik awal opsional/i],
      ['product evidence cannot be invented', /jangan menciptakan metrik, testimoni, screenshot, atau fitur/i],
    ],
  },
];

function readSkill(name) {
  const file = path.join(root, 'skills', name, 'SKILL.md');
  assert.ok(fs.existsSync(file), `missing skill file: ${path.relative(root, file)}`);
  const text = fs.readFileSync(file, 'utf8');
  const frontmatter = text.match(/^---\r?\n([\s\S]*?)\r?\n---/);
  assert.ok(frontmatter, `missing frontmatter: skills/${name}/SKILL.md`);
  const declaredName = frontmatter[1].match(/^name:\s*(.+)$/m)?.[1]?.trim();
  const description = frontmatter[1].match(/^description:\s*(.+)$/m)?.[1]?.trim();
  assert.equal(declaredName, name, `frontmatter name must match skills/${name}`);
  assert.ok(description && description.length >= 80 && description.length <= 1024, `invalid description length: skills/${name}/SKILL.md`);
  return text;
}

test('each product skill retains documented safety and workflow contracts', async (t) => {
  for (const contract of skillContracts) {
    await t.test(contract.name, () => {
      const text = readSkill(contract.name);
      for (const [label, pattern] of contract.checks) {
        assert.match(text, pattern, `skills/${contract.name}/SKILL.md must retain this contract: ${label}`);
      }
    });
  }
});

test('manual regression cases stay mapped to all six skills without being treated as model scores', () => {
  const evals = JSON.parse(fs.readFileSync(path.join(root, 'evals/cases.json'), 'utf8'));
  assert.equal(evals.schemaVersion, 2);
  assert.match(evals.purpose, /manual behavioral regression cases/i);
  assert.match(evals.purpose, /not an automatic aesthetic score/i);

  const ids = new Set(evals.cases.map((item) => item.id));
  assert.equal(ids.size, evals.cases.length, 'evaluation case IDs must remain unique');
  for (const contract of skillContracts) {
    const mappedCases = evals.cases.filter((item) => item.skill === contract.name);
    assert.ok(mappedCases.length > 0, `missing manual regression case for ${contract.name}`);
    for (const item of mappedCases) {
      assert.ok(item.id.startsWith('skill-'), `skill-mapped case needs a clear ID: ${item.id}`);
      assert.ok(item.prompt?.trim(), `skill-mapped case needs a prompt: ${item.id}`);
      assert.ok(item.context?.trim(), `skill-mapped case needs context: ${item.id}`);
      assert.ok(Array.isArray(item.tags) && item.tags.length > 0, `skill-mapped case needs tags: ${item.id}`);
      assert.ok(Array.isArray(item.must) && item.must.length > 0, `skill-mapped case needs observable must criteria: ${item.id}`);
      assert.ok(Array.isArray(item.mustNot) && item.mustNot.length > 0, `skill-mapped case needs observable mustNot criteria: ${item.id}`);
    }
  }

  for (const item of evals.cases.filter((entry) => entry.skill)) {
    assert.ok(skillContracts.some((contract) => contract.name === item.skill), `unknown skill mapping in ${item.id}: ${item.skill}`);
  }
});
