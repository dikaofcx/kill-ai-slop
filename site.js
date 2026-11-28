const copy = {
  id: {
    title: 'Kill AI Slop — Bantu agent memilih UI dengan alasan',
    description: 'Toolkit coding agent untuk meninjau UI, copy, dan front-end dengan konteks, bukti, dan review manusia.',
    skip: 'Lewati ke isi',
    navLabel: 'Navigasi utama',
    languageLabel: 'Pilih bahasa',
    factsLabel: 'Ringkasan toolkit',
    navApproach: 'Cara kerja',
    navToolkit: 'Isi toolkit',
    navStart: 'Pasang',
    navLimits: 'Batas',
    navRepo: 'Buka repository',
    menu: 'Menu',
    heroEyebrow: 'Toolkit untuk coding agent',
    heroTitle: 'Bantu agent memilih UI dengan alasan.',
    heroLead: 'Skill, CLI, dan pemeriksaan berbasis bukti untuk UI, copy, dan front-end yang lebih spesifik.',
    heroPrimary: 'Lihat cara memasang',
    heroSecondary: 'Buka repository',
    heroNote: 'MIT · Node.js 20.12+ · CLI tanpa dependency runtime',
    heroAlt: 'Banner Kill AI Slop dengan command linter node cli/index.mjs lint .',
    heroCaption: 'Identitas dan command contoh dari repository.',
    factSkills: 'skill tersedia · 1 inti + 5 spesialis',
    factAdapters: 'adapter client dengan manifest di repo',
    factNode: 'Node.js minimum untuk CLI',
    approachEyebrow: 'Prinsip kerja',
    approachTitle: 'Perbaiki yang punya bukti. Biarkan yang sudah bekerja.',
    approachIntro: 'Mulai dari tugas dan konteks produk. Ubah hanya hal yang didukung bukti, lalu cek hasilnya.',
    workflowAlt: 'Alur lima tahap: konteks, bukti, perubahan kecil, pemeriksaan, dan review manusia.',
    workflowCaption: 'Alur audit dalam lima tahap. Review manusia tetap menentukan keputusan akhir.',
    workflowSource: 'Lihat sumber diagram',
    workflowLabel: 'Lima tahap alur kerja',
    workflowStep1: 'Konteks',
    workflowDesc1: 'Produk, tugas, dan batasan.',
    workflowStep2: 'Bukti',
    workflowDesc2: 'UI ter-render, kode, dan state.',
    workflowStep3: 'Perubahan kecil',
    workflowDesc3: 'Pertahankan yang bekerja.',
    workflowStep4: 'Pemeriksaan',
    workflowDesc4: 'Alur, mobile, aksesibilitas.',
    workflowStep5: 'Review manusia',
    workflowDesc5: 'Pilih: pertahankan, perbaiki, atau cari konteks.',
    toolkitEyebrow: 'Isi toolkit',
    toolkitTitle: 'Satu core. Lima panduan yang fokus.',
    toolkitIntro: 'Setiap skill menangani bagian kerja yang berbeda. Pilih yang dibutuhkan, atau pasang seluruh paket.',
    skillCore: 'Core',
    skillCoreType: 'Proses',
    skillCoreDesc: 'Kunci cakupan, lihat bukti, pilih satu arah, lalu verifikasi.',
    skillUiType: 'Visual',
    skillUiDesc: 'Hierarki, tipografi, warna, layout, token, dan gerak.',
    skillCopy: 'Copy',
    skillCopyType: 'Bahasa',
    skillCopyDesc: 'Tulis CTA dan pesan produk yang jelas, spesifik, dan bisa dibuktikan.',
    skillMobile: 'Mobile',
    skillMobileType: 'Layar sempit',
    skillMobileDesc: 'Uji reflow, navigasi, target sentuh, dan urutan baca.',
    skillA11y: 'Aksesibilitas',
    skillA11yType: 'Akses',
    skillA11yDesc: 'Periksa kontras, keyboard, fokus, label, zoom, dan reduced motion.',
    skillCode: 'Kode',
    skillCodeType: 'Implementasi',
    skillCodeDesc: 'Terapkan perubahan secukupnya, jaga semantik, lalu tes ulang.',
    readSkill: 'Baca skill',
    installEyebrow: 'Mulai dari dry-run',
    installTitle: 'Periksa tujuan sebelum menulis file.',
    installIntro: 'Clone repository, pilih target CLI, lalu jalankan dry-run. Cek direktori yang akan dipakai sebelum mengulang perintah tanpa flag itu.',
    installStep1: 'Pastikan Node.js 20.12 atau lebih baru.',
    installStep2: 'Pilih agent CLI yang ingin dipasangi skill.',
    installStep3: 'Baca rencana dry-run. Hapus --dry-run hanya setelah targetnya benar.',
    installDocs: 'Baca instruksi dan opsi lainnya di README',
    agentLabel: 'Target perintah init',
    agentAll: 'Semua agent',
    copyButton: 'Salin perintah',
    copyIdle: 'Perintah dry-run aman untuk meninjau target.',
    copySuccess: 'Perintah disalin.',
    copyFailure: 'Clipboard tidak tersedia. Pilih dan salin command secara manual.',
    commandFootnote: 'Pemasangan skill tidak memerlukan npm ci. CLI memakai Node.js bawaan tanpa dependency runtime.',
    evidenceEyebrow: 'Cara mengevaluasi',
    evidenceTitle: 'Kualitas bukan satu skor ajaib.',
    evidenceIntro: 'Toolkit memisahkan sinyal yang bisa diuji dari penilaian yang butuh konteks manusia.',
    evidenceAlt: 'Diagram harness: pemeriksaan deterministik, tes alur, dan review manusia dirangkum sebagai bukti sebelum keputusan.',
    evidenceCaption: 'Diagram asli dari repository. Sumber: assets/harness-layers.mmd.',
    evidenceLabel: 'Tiga lapisan pemeriksaan',
    evidenceDetTitle: 'Pemeriksaan deterministik',
    evidenceDetDesc: 'Lint, repo checks, dan kontras untuk hal yang dapat diperiksa dengan aturan.',
    evidenceFuncTitle: 'Tes fungsi dan tugas',
    evidenceFuncDesc: 'Alur dan state interaksi untuk memastikan perubahan tetap bekerja.',
    evidenceHumanTitle: 'Review manusia',
    evidenceHumanDesc: 'Konteks visual dan pengalaman assistive technology tetap perlu dinilai orang.',
    adaptersEyebrow: 'Integrasi yang ada di repo',
    adaptersTitle: 'Manifest untuk beberapa ekosistem agent.',
    adaptersIntro: 'Repository menyertakan manifest atau adapter untuk nama-nama berikut. Dukungan dan ketersediaan tetap bergantung pada client masing-masing.',
    adaptersDocs: 'Lihat catatan integrasi',
    limitsEyebrow: 'Batas yang perlu diketahui',
    limitsTitle: 'Linter memberi sinyal. Bukan vonis desain.',
    limitsIntro: 'README menjelaskan apa yang bisa dicek sekarang, dan bagian mana yang tetap perlu review.',
    limit1Question: 'Apakah lint menilai tampilan UI?',
    limit1Answer: 'Tidak. Linter memakai heuristik berbasis teks dan tidak merender halaman. Temuannya advisory secara default; visual tetap perlu dilihat dan dinilai dengan konteks.',
    limit2Question: 'Apakah perlu npm ci untuk memasang skill?',
    limit2Answer: 'Tidak untuk pemasangan skill. CLI memerlukan Node.js 20.12 atau lebih baru. Jalankan dry-run dan periksa target sebelum menulis file.',
    limit3Question: 'Apakah sudah terbit di npm atau marketplace?',
    limit3Answer: 'Belum, menurut dokumentasi repository saat ini. Manifest tersedia, tetapi jalur integrasi belum diuji pada semua versi client agent.',
    limitsSource: 'Baca protokol evaluasi untuk detail tes dan hal yang tidak diklaim.',
    evalsLink: 'Buka protokol evaluasi',
    closingTitle: 'Mulai dari sumbernya.',
    closingIntro: 'Baca panduan, cek command, lalu putuskan sendiri apa yang cocok untuk repo-mu.',
    guideLink: 'Baca panduan CLI',
    footerCopy: 'Toolkit open source berlisensi MIT. Repo belum diterbitkan ke npm atau marketplace.',
    footerNavLabel: 'Tautan proyek',
    footerReadme: 'README',
    footerEnglish: 'English README',
    footerRoadmap: 'Roadmap',
    footerIssues: 'Issues'
  },
  en: {
    title: 'Kill AI Slop — Give coding agents a reason behind each UI choice',
    description: 'A coding-agent toolkit for reviewing UI, copy, and front-end work with context, evidence, and human review.',
    skip: 'Skip to content',
    navLabel: 'Primary navigation',
    languageLabel: 'Choose language',
    factsLabel: 'Toolkit facts',
    navApproach: 'Approach',
    navToolkit: 'Toolkit',
    navStart: 'Install',
    navLimits: 'Limits',
    navRepo: 'Open repository',
    menu: 'Menu',
    heroEyebrow: 'A toolkit for coding agents',
    heroTitle: 'Give agents a reason behind each UI choice.',
    heroLead: 'Skills, a CLI, and evidence-based checks for more specific UI, copy, and front-end work.',
    heroPrimary: 'See how to install',
    heroSecondary: 'Open repository',
    heroNote: 'MIT · Node.js 20.12+ · CLI with no runtime dependencies',
    heroAlt: 'Kill AI Slop banner with the linter command node cli/index.mjs lint .',
    heroCaption: 'Project identity and an example command from the repository.',
    factSkills: 'available skills · 1 core + 5 specialists',
    factAdapters: 'client adapters with manifests in the repo',
    factNode: 'minimum Node.js version for the CLI',
    approachEyebrow: 'How it works',
    approachTitle: 'Fix what the evidence supports. Keep what works.',
    approachIntro: 'Start with the task and product context. Change only what the evidence supports, then check the result.',
    workflowAlt: 'Five-step loop: context, evidence, small change, checks, and human review.',
    workflowCaption: 'A five-step review loop. A person still makes the final call.',
    workflowSource: 'View diagram source',
    workflowLabel: 'Five workflow steps',
    workflowStep1: 'Context',
    workflowDesc1: 'Product, task, and constraints.',
    workflowStep2: 'Evidence',
    workflowDesc2: 'Rendered UI, code, and states.',
    workflowStep3: 'Small change',
    workflowDesc3: 'Keep what already works.',
    workflowStep4: 'Checks',
    workflowDesc4: 'Flow, mobile, and accessibility.',
    workflowStep5: 'Human review',
    workflowDesc5: 'Keep it, fix it, or ask for context.',
    toolkitEyebrow: 'What is inside',
    toolkitTitle: 'One core skill. Five focused guides.',
    toolkitIntro: 'Each skill covers a different part of the work. Install the one you need, or the whole set.',
    skillCore: 'Core',
    skillCoreType: 'Process',
    skillCoreDesc: 'Set scope, inspect evidence, choose one direction, then verify.',
    skillUiType: 'Visual',
    skillUiDesc: 'Hierarchy, type, color, layout, tokens, and motion.',
    skillCopy: 'Copy',
    skillCopyType: 'Writing',
    skillCopyDesc: 'Write product messages and calls to action that are clear, specific, and supportable.',
    skillMobile: 'Mobile',
    skillMobileType: 'Small screens',
    skillMobileDesc: 'Check reflow, navigation, touch targets, and reading order.',
    skillA11y: 'Accessibility',
    skillA11yType: 'Access',
    skillA11yDesc: 'Check contrast, keyboard use, focus, labels, zoom, and reduced motion.',
    skillCode: 'Code',
    skillCodeType: 'Implementation',
    skillCodeDesc: 'Make the smallest useful change, preserve semantics, then test again.',
    readSkill: 'Read skill',
    installEyebrow: 'Start with a dry run',
    installTitle: 'Check the target before writing files.',
    installIntro: 'Clone the repository, choose a CLI target, then run a dry run. Check the destination before rerunning the command without that flag.',
    installStep1: 'Use Node.js 20.12 or newer.',
    installStep2: 'Choose the agent CLI that should receive the skill.',
    installStep3: 'Review the dry-run plan. Remove --dry-run only after confirming the target.',
    installDocs: 'Read the README for full instructions and options',
    agentLabel: 'Init command target',
    agentAll: 'All agents',
    copyButton: 'Copy command',
    copyIdle: 'The dry-run command lets you inspect the target first.',
    copySuccess: 'Command copied.',
    copyFailure: 'Clipboard is unavailable. Select and copy the command manually.',
    commandFootnote: 'Installing the skill does not require npm ci. The CLI uses Node.js built-ins and has no runtime dependencies.',
    evidenceEyebrow: 'How to evaluate',
    evidenceTitle: 'Quality is not one magic score.',
    evidenceIntro: 'The toolkit separates checks that can be tested from judgments that need human context.',
    evidenceAlt: 'Harness diagram: deterministic checks, task-flow tests, and human review form evidence before a decision.',
    evidenceCaption: 'Original diagram from the repository. Source: assets/harness-layers.mmd.',
    evidenceLabel: 'Three checking layers',
    evidenceDetTitle: 'Deterministic checks',
    evidenceDetDesc: 'Lint, repository checks, and contrast for things that rules can inspect.',
    evidenceFuncTitle: 'Task and function tests',
    evidenceFuncDesc: 'Flows and interaction states help check that changes still work.',
    evidenceHumanTitle: 'Human review',
    evidenceHumanDesc: 'People still need to judge visual context and assistive-technology experience.',
    adaptersEyebrow: 'Adapters in the repository',
    adaptersTitle: 'Manifests for several agent ecosystems.',
    adaptersIntro: 'The repository includes manifests or adapters for the names below. Support and availability still depend on each client.',
    adaptersDocs: 'Read the integration notes',
    limitsEyebrow: 'Know the limits',
    limitsTitle: 'Lint gives signals, not design verdicts.',
    limitsIntro: 'The README explains what can be checked today and what still needs review.',
    limit1Question: 'Does lint judge the rendered UI?',
    limit1Answer: 'No. The linter uses text-based heuristics and does not render pages. Findings are advisory by default; people still need to inspect the visual result in context.',
    limit2Question: 'Do I need npm ci to install a skill?',
    limit2Answer: 'No. Installing a skill does not require npm ci. The CLI needs Node.js 20.12 or newer. Run a dry run and inspect the target before writing files.',
    limit3Question: 'Is it published to npm or plugin marketplaces?',
    limit3Answer: 'Not according to the repository documentation today. Manifests are present, but integrations have not been tested with every agent-client version.',
    limitsSource: 'The evaluation protocol lists the tests and the claims they do not support.',
    evalsLink: 'Open the evaluation protocol',
    closingTitle: 'Start with the source.',
    closingIntro: 'Read the guide, inspect the command, then decide what fits your repository.',
    guideLink: 'Read the CLI guide',
    footerCopy: 'Open-source toolkit under the MIT license. The repo is not published to npm or plugin marketplaces.',
    footerNavLabel: 'Project links',
    footerReadme: 'README',
    footerEnglish: 'English README',
    footerRoadmap: 'Roadmap',
    footerIssues: 'Issues'
  }
};

const languageButtons = [...document.querySelectorAll('[data-language]')];
const translatable = [...document.querySelectorAll('[data-i18n]')];
const translatableAria = [...document.querySelectorAll('[data-i18n-aria]')];
const translatableAlt = [...document.querySelectorAll('[data-i18n-alt]')];
const description = document.querySelector('meta[name="description"]');
const agentSelect = document.querySelector('#cli-agent');
const commandNode = document.querySelector('#install-command');
const copyButton = document.querySelector('#copy-command');
const copyStatus = document.querySelector('#copy-status');
let currentLanguage = 'id';
let statusKey = 'copyIdle';

function applyLanguage(language) {
  currentLanguage = language;
  const strings = copy[language];
  document.documentElement.lang = language;
  document.title = strings.title;
  description?.setAttribute('content', strings.description);

  for (const element of translatable) {
    const value = strings[element.dataset.i18n];
    if (value) element.textContent = value;
  }
  for (const element of translatableAria) {
    const value = strings[element.dataset.i18nAria];
    if (value) element.setAttribute('aria-label', value);
  }
  for (const element of translatableAlt) {
    const value = strings[element.dataset.i18nAlt];
    if (value) element.setAttribute('alt', value);
  }
  for (const button of languageButtons) {
    button.setAttribute('aria-pressed', String(button.dataset.language === language));
  }
}

function renderInstallCommand() {
  const agent = agentSelect?.value || 'claude';
  if (!commandNode) return;
  commandNode.textContent = [
    'git clone --depth 1 https://github.com/dikaofcx/kill-ai-slop.git',
    'cd kill-ai-slop',
    `node cli/index.mjs init --agent ${agent} --dry-run`
  ].join('\n');
}

languageButtons.forEach((button) => {
  button.addEventListener('click', () => {
    statusKey = 'copyIdle';
    if (copyStatus) copyStatus.textContent = copy[currentLanguage === 'id' ? 'en' : 'id'][statusKey];
    applyLanguage(button.dataset.language);
  });
});

agentSelect?.addEventListener('change', renderInstallCommand);

copyButton?.addEventListener('click', async () => {
  const command = commandNode?.textContent || '';
  try {
    if (!navigator.clipboard?.writeText) throw new Error('Clipboard API unavailable');
    await navigator.clipboard.writeText(command);
    statusKey = 'copySuccess';
  } catch {
    statusKey = 'copyFailure';
  }
  if (copyStatus) copyStatus.textContent = copy[currentLanguage][statusKey];
});

document.querySelectorAll('.mobile-menu-panel a[href^="#"]').forEach((link) => {
  link.addEventListener('click', () => {
    const menu = link.closest('details');
    if (menu) menu.open = false;
  });
});

document.addEventListener('keydown', (event) => {
  if (event.key !== 'Escape') return;
  const openMenu = document.querySelector('.mobile-menu[open]');
  if (!openMenu) return;
  openMenu.open = false;
  openMenu.querySelector('summary')?.focus();
});

applyLanguage(currentLanguage);
renderInstallCommand();
