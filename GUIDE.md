<!-- killslop-disable-file buzzword-copy lorem-ipsum unverified-claim -->
# Panduan Kill AI Slop

Panduan ini mencakup penggunaan plugin, pemasangan skill, lint, humanizer copy, konfigurasi, dan quality gates. Linter dan humanizer adalah pemeriksa pola teks, bukan penilaian desain atau detektor asal-usul AI.

## Perintah

Dari clone repo, gunakan `node cli/index.mjs`:

```sh
node cli/index.mjs lint [paths...] [--format text|json|github|sarif] [--strict] [--max-warnings N] [--config file]
node cli/index.mjs humanize [paths...] [--text "..."] [--file <path|->] [--format text|json|markdown] [--lang auto|en|id] [--strict] [--max-findings N] [--config file]
node cli/index.mjs hook
node cli/index.mjs init --agent <name|all> [--global] [--replace] [--dry-run]
node cli/index.mjs rules
node cli/index.mjs contrast <foreground> <background> [--purpose normal|large|graphical] [--min-ratio N]
node cli/index.mjs contrast --file <palette.json|-> [--all-pairs] [--format text|json|csv]
node cli/index.mjs --version
```

`--force` adalah alias kompatibilitas untuk `--replace`. Konflik pemasangan disimpan dalam backup; tanpa pilihan itu, konflik menghentikan preflight sebelum ada file yang ditulis.

Exit code: `0` berarti tidak ada threshold yang terlampaui; `1` berarti error yang dikonfigurasi, `--strict` dengan warning, atau jumlah warning melewati `--max-warnings`; `2` berarti argumen, path, atau konfigurasi input tidak valid.

## Aturan lint

Ke-32 rule bawaan berstatus **warning advisory**. Tidak ada rule heuristik yang otomatis menganggap keputusan desain sebagai salah. `--strict` atau severity eksplisit `"error"` pada konfigurasi dapat dipakai sebagai kebijakan proyek.

| Rule | Sinyal yang dicari | Batas penting |
|---|---|---|
| `font-default` | Inter/Roboto sebagai font utama pada deklarasi CSS, fontFamily, Tailwind, Google Fonts, atau next/font | CSS variable global yang unik didukung di CSS/SCSS/LESS; font sebagai fallback diperbolehkan |
| `gradient-purple-blue` | Gradien dengan stop ungu bersama biru/pink, termasuk beberapa bentuk Tailwind, warna OKLCH, dan CSS variable global yang unik | Heuristik teks; belum menilai konteks brand atau seluruh color syntax |
| `emoji-icon` | Pictograph emoji di markup | Bendera dan simbol teks tertentu dikecualikan; bukan pemeriksaan makna ikon |
| `buzzword-copy` | Frasa pemasaran yang dikenal dan klise copy umum | Phrase-based; copy baru tetap perlu review manusia |
| `lorem-ipsum` | Placeholder lorem ipsum umum | Tidak mendeteksi placeholder lain |
| `card-grid-3` | Grid tiga kolom setara | Tidak menilai apakah kontennya memang setara |
| `shadow-heavy` | Blur bayangan besar di CSS, JS, Tailwind, atau drop-shadow | Variabel dan shadow yang dikomposisi kompleks dapat terlewat |
| `radius-blanket` | Radius besar yang berulang dalam satu file | Tidak mengukur konsistensi antarfile atau alasan produk |
| `spacing-off-scale` | Padding, margin, gap, dan Tailwind di luar skala proyek | CSS variable global yang unik didukung di CSS/SCSS/LESS; `calc`, `clamp`, `em`, dan konteks runtime belum di-resolve |
| `center-all` | Banyak teks yang di-center dalam satu file | Tidak mengetahui panjang teks atau konteks editorial |
| `motion-duration` | Durasi transisi/animasi yang terlalu singkat atau panjang | Tidak membaca library animasi JavaScript atau menilai easing |
| `pure-black-white` | Background hitam/putih murni dalam pola yang dikenal | Tidak memeriksa semua token atau state tema |
| `icon-mix` | Import dari lebih dari satu keluarga ikon pada file yang dilint | Tidak menemukan ikon yang dimuat lewat font atau script eksternal |
| `backdrop-blur` | Permukaan `backdrop-blur` / `backdrop-filter: blur(...)` berulang dalam satu file | CSS variable global yang unik didukung di CSS/SCSS/LESS; tidak menilai kontras layer di bawahnya secara visual |
| `gradient-text` | `background-clip: text` yang dipasangkan dengan teks transparan di blok/atribut yang sama | Tidak mengukur kontras aktual di setiap stop gradien |
| `decorative-pulse` | Animasi `animate-ping`, `animate-bounce`, atau `animate-pulse` di luar konteks skeleton/loading | Hanya mendeteksi pola nama/class umum; tidak mengetahui status live nyata |
| `focus-outline-hidden` | `outline: none`/`0` atau `outline-none` tanpa pengganti fokus terlihat pada blok/atribut yang sama | Jika `:focus-visible` didefinisikan di blok terpisah, cek hasilnya secara langsung; tidak mengaudit urutan fokus penuh |
| `placeholder-ui` | Link mati (`href="#"`, `href=""`, `javascript:void(0)`), URL gambar placeholder, atau persona/email dummy di markup | Hanya memindai ekstensi markup; tidak menilai rute SPA atau data dinamis |
| `colored-glow` | Shadow atau drop-shadow berwarna non-netral di CSS, Tailwind, atau Compose `ambientColor`/`spotColor` | Shadow berwarna bisa disengaja untuk fokus atau status tertentu; hanya mengukur selisih kanal RGB statis |
| `nested-cards` | `<Card>`/`<Panel>`/`.card` bersarang di markup atau `Card { ... Card` di Compose | Melacak kedalaman tag/kurung dalam satu file; komponen kustom lain tidak terdeteksi |
| `left-border-callout` | Garis aksen `border-left` / `border-inline-start` / `border-l-4` tebal (`≥ 3px`) berulang dalam satu file | Batas default 2; callout tunggal atau border tipis tidak ditandai |
| `badge-spam` | Pengulangan `Badge`, `Chip`, `Pill`, atau `AssistChip`/`FilterChip` dalam satu file | Batas default 4; tidak menilai apakah setiap chip dipakai sebagai filter aktif |
| `unverified-claim` | Angka bukti sosial umum seperti `10,000+ users`, `99.9% uptime`, `4.9/5`, atau `Trusted by leading` | Tidak memverifikasi apakah angka memiliki sumber sah di halaman atau dokumen lain <!-- killslop-disable-line weasel-attribution -- contoh angka rekaan --> |
| `micro-text` | Ukuran font di bawah ambang baca (default `11px` / `11.sp`) di CSS, Tailwind, atau Compose | Variabel/tema bertingkat atau skala dinamis di runtime tidak diukur |
| `humanizer-cliche` | Framing chatbot, pembuka hampa, klaim significance berlebihan, atau `—` bertumpuk di teks/markup | Berbasis frasa dan baris; bukan detektor AI, dan contoh yang dikutip dalam dokumentasi tetap dapat ditandai |
| `generic-cta` | Label `<a>`/`<button>` atau tombol Compose yang berdiri sendiri tanpa objek konkret (`Learn more`, `Submit`, `Klik di sini`) | Tidak menilai CTA yang diberi `aria-label`/`aria-labelledby`, atau label pendek yang jelas dari konteks visual di sekitarnya <!-- killslop-disable-line vague-cta -- contoh label generik --> |
| `dark-pattern-urgency` | Scarcity, countdown, atau *confirm-shaming* yang dikenal di copy | Tidak memverifikasi kuota/tenggat nyata dan tidak mendeteksi semua variasi manipulatif |
| `clickable-div` | Container `onClick`/`@click` tanpa `role` atau handler keyboard | Tidak membuktikan elemen non-semantik lain aman; fokus pada `div`, `span`, `section`, `article`, `li`, dan `p` |
| `transition-all` | `transition: all` atau `transition-all` di CSS/Tailwind | Tidak menilai apakah properti eksplisit yang dipilih benar; cek reduced motion secara manual |
| `viewport-height-lock` | `100vh`/`h-screen` tanpa fallback `100dvh`/`100svh` pada blok atau class list yang sama | Tidak merender browser mobile; toolbar dinamis dan keyboard virtual tetap perlu diuji |
| `z-index-escalation` | Nilai `z-index`/`zIndex`/`z-[...]` pada atau di atas `zIndexMax` (default `100`) | Tidak memahami stacking context nyata atau urutan layer komponen |
| `important-override` | `!important` berulang dalam satu file (default `importantRepeat: 3`), kecuali blok `prefers-reduced-motion` | Tidak menilai kebutuhan override antarpustaka atau cascade di file lain |

Ekstensi yang dipindai mencakup CSS/SCSS/LESS, HTML, JS/TS/JSX/TSX, Vue, Svelte, Astro, Markdown/MDX, text, serta Kotlin/Compose (`.kt`) dan Android XML (`.xml`) pada rule yang relevan. Direktori dependency/build umum dilewati. File di atas 1 MB tidak dipindai. Symlink yang diberikan langsung sebagai target ditolak; symlink tidak diikuti ketika traversal.

Resolusi token hanya memakai deklarasi unik pada blok tingkat atas `:root`, `html`, atau `@theme`. Deklarasi scoped, kondisional, duplikat, siklik, atau dari file stylesheet lain dibiarkan tidak diketahui agar linter tidak menebak nilai yang aktif.

## Output dan ambang

```sh
node cli/index.mjs lint src --format text
node cli/index.mjs lint src --format json
node cli/index.mjs lint src --format github --max-warnings 10
node cli/index.mjs lint src --format sarif > killslop.sarif
node cli/index.mjs lint src --strict
```

- `text` untuk terminal.
- `json` memberi jumlah file, ringkasan, severity, lokasi, rule, dan pesan.
- `github` menghasilkan workflow annotations. Rule bawaan tetap warning.
- `sarif` menghasilkan SARIF 2.1.0 untuk code-scanning; path relatif di-encode sebagai URI dan temuan tetap advisory.
- `--strict` menjadikan warning sebagai threshold gagal; `--max-warnings N` gagal bila warning lebih dari `N`.

## Konfigurasi

File `.killslop.json` dibaca dari direktori kerja. Alternatifnya berikan `--config path`.

```json
{
  "ignore": ["src/vendor/**", "**/*.stories.tsx"],
  "rules": {
    "card-grid-3": "off",
    "spacing-off-scale": "error"
  },
  "spacingScale": [0, 4, 8, 12, 16, 24, 32, 48, 64, 96, 128],
  "shadowBlurMax": 30,
  "radiusMinPx": 16,
  "radiusRepeat": 3,
  "blurRepeat": 3,
  "calloutRepeat": 2,
  "badgeRepeat": 4,
  "minFontPx": 11,
  "centerRepeat": 4,
  "motionMinMs": 150,
  "motionMaxMs": 400,
  "zIndexMax": 100,
  "importantRepeat": 3
}
```

Severity yang diterima: `off`, `warn`, atau `error`. Nilai angka harus finite dan tidak negatif; batas maksimum durasi tidak boleh lebih kecil dari minimum. Config harus berupa JSON object biasa berukuran paling banyak 64 KB. Path config eksplisit yang hilang, symlink, JSON invalid, rule tak dikenal, dan nilai salah mengembalikan exit code 2.

## Pengecualian yang disengaja

Gunakan suppression hanya bila pola memang disengaja. Tambahkan alasan di code review.

```css
/* killslop-disable-next-line font-default -- brand menetapkan font ini */
body { font-family: Inter, sans-serif; }

.button { padding: 13px; } /* killslop-disable-line spacing-off-scale -- target visual mengikuti grid vendor */
```

`killslop-disable-line`, `killslop-disable-next-line`, dan `killslop-disable-file` menerima satu atau beberapa rule ID. Tanpa ID, semua temuan pada cakupan itu disembunyikan.

## Humanizer copy dan prosa

`humanize` meninjau tulisan produk—README, changelog, landing page, dokumentasi, dan microcopy UI—untuk pola yang membuat teks terasa seperti template. Ia tidak menulis ulang file dan tidak menilai siapa penulisnya.

```sh
node cli/index.mjs humanize README.md
node cli/index.mjs humanize docs/ --format markdown
node cli/index.mjs humanize --text "In today's fast-paced world, delve into seamless synergy."
cat catatan.md | node cli/index.mjs humanize --file - --lang id
node cli/index.mjs humanize copy/ --strict --max-findings 5
```

Sinyal yang diperiksa:

- framing asisten chat yang bocor (`Certainly! Here is…`, `Semoga membantu`); <!-- killslop-disable-line chatbot-leftover -- contoh pola buruk -->
- pembuka hampa dan klaim significance berlebihan (`In today's fast-paced world`, `stands as a testament`); <!-- killslop-disable-line throat-clearing inflated-significance -- contoh pola buruk -->
- kosakata abstrak (`delve`, `seamless`, `leverage`, `holistic`, `elevate`); <!-- killslop-disable-line ai-vocabulary -- contoh pola buruk -->
- rumus retorika dan slogan staccato (`Not just X — it's Y`, `Fast. Simple. Secure.`); <!-- killslop-disable-line rhetorical-formula -- contoh pola buruk -->
- atribusi samar dan metrik tanpa sumber (`Experts say`, `10,000+ users`, `99.9% uptime`); <!-- killslop-disable-line weasel-attribution -- contoh pola buruk -->
- CTA ambigu (`Click here`, `Learn more`, `Submit`); <!-- killslop-disable-line vague-cta -- contoh pola buruk -->
- urgensi palsu dan *confirm-shaming* (`Only 2 spots left`, `No thanks, I hate saving time`); <!-- killslop-disable-line dark-pattern-copy -- contoh pola buruk -->
- tanda pisah panjang (`—`) yang bertumpuk.

Humanizer juga melaporkan dua diagnostik ritme yang bersifat deskriptif: panjang kalimat yang seragam (minimal 6 kalimat, rata-rata ≥ 9 kata, simpangan baku < 2.5) dan 3+ kalimat berurutan yang dimulai kata yang sama. Ini bukan aturan lulus/gagal; variasi ritme tetap perlu dibaca dalam konteks.

Input dapat berupa path file/direktori, `--text`, atau stdin dengan `--file -`. Ekstensi yang dibaca: Markdown/MDX, text, HTML, JSX/TSX, Vue, Svelte, Astro, XML, dan Kotlin. Blok code fence, inline code, URL, dan tag HTML diabaikan saat menghitung ritme; file di atas 1 MB dilewati. `--format text|json|markdown` mengubah presentasi, `--lang auto|en|id` memilih bahasa saran, dan `--strict` atau `--max-findings N` menjadikan temuan sebagai gate bila proyek memang memilihnya. Suppression `killslop-disable-*` menerima `humanizer` atau nama kategori seperti `weasel-attribution`.

Batas penting: `humanize` adalah pemeriksa leksikal dan ritme, bukan detektor AI, bukan penilai kualitas akhir, dan tidak memverifikasi klaim. Contoh klise yang sengaja dikutip di dokumentasi bisa ikut ditandai. Setelah edit, tetap cek fakta, angka, tanggal, consent, dan istilah produk—hapus klaim yang tidak bersumber, jangan menggantinya dengan data rekaan.

## Pemeriksa kontras

```sh
node cli/index.mjs contrast "#0B0B0F" "#F7F6F3"
node cli/index.mjs contrast "rgb(0 0 0)" "hsl(0 0% 100%)"
node cli/index.mjs contrast --file palette.json --all-pairs --format json
cat palette.json | node cli/index.mjs contrast --file - --purpose large --format csv
```

Contoh `palette.json` dengan token yang dapat dirujuk oleh nama:

```json
{
  "tokens": { "ink": "#222222", "paper": "#ffffff", "muted": "#777777" },
  "pairs": [
    { "name": "body copy", "foreground": "ink", "background": "paper" },
    { "name": "muted copy", "foreground": "muted", "background": "paper" }
  ]
}
```

Parser mendukung hex, rgb/rgba, hsl/hsla, OKLCH, serta subset nama warna dasar. Angka dan rentang CSS divalidasi; OKLCH dikonversi ke sRGB dan kanal di luar gamut dipotong. Input palette berformat JSON dan dapat berupa array pasangan (`[{"name":"body","foreground":"ink","background":"paper"}]`) atau object `{ "tokens": {"ink":"#222","paper":"#fff"}, "pairs": [...] }`. Pasangan boleh merujuk nama token; `--all-pairs` menghasilkan setiap pasangan token berarah tanpa membandingkan token dengan dirinya. Batas input adalah 1 MB, 32 token, dan 500 pasangan.

`--file -` membaca JSON dari stdin. `--format text|json|csv` memilih hasil; setiap format merangkum pasangan yang lulus/gagal dan JSON menyertakan rasio serta hasil threshold per pasangan. `--purpose normal` memakai 4.5:1 untuk teks normal; `large` dan `graphical` memakai 3:1 untuk teks besar atau kontras non-teks. `--min-ratio N` (1–21) mengganti ambang pass/fail yang dipilih, tanpa mengubah nilai kriteria yang turut dicantumkan di JSON. Kode keluar `0` berarti semua pasangan melewati ambang, `1` setidaknya satu gagal, dan `2` input/opsi tidak valid.

Foreground transparan dikompositkan ke background pasangan yang disebutkan. Background transparan wajib diberi permukaan opaque eksplisit, misalnya `--composite-on "#fff"`; tool tidak menebak warna canvas. Nilai rasio ditampilkan dengan pemotongan dua desimal agar ambang tidak dinaikkan oleh pembulatan. Untuk WCAG 2.2 SC 1.4.3, referensi umum adalah 4.5:1 untuk teks normal dan 3:1 untuk teks besar; periksa state dan pengecualian yang relevan. Rasio saja bukan audit kepatuhan.

## Hook Claude Code

`hooks/hooks.json` mendaftarkan `PostToolUse` pada Write, Edit, dan MultiEdit. Hook membaca JSON event, memeriksa file teks yang didukung, lalu mengembalikan `hookSpecificOutput.additionalContext` dengan exit code 0. Temuan adalah advisory dan tidak memblokir edit. Input malformed, file tak didukung, path di luar project, file besar, symlink, atau config bermasalah dilewati; diagnostics ditulis tanpa mengubah exit code.

Kontrak hook telah diuji dengan payload simulasi. Pemeriksaan ini tidak mengklaim telah diverifikasi dalam sesi Claude Code live.

## Plugin dan pemasangan

Adapter ada di `.agents/plugins/`, `.claude-plugin/`, `.cline-plugin/`, `.codex-plugin/`, `.cursor-plugin/`, `.kimi-plugin/`, `.omp-plugin/`, dan `.qoder-plugin/`. Gunakan flow instalasi resmi client yang relevan. Repo ini belum diterbitkan ke marketplace; manifest lokal bukan bukti semua client sudah diuji.

CLI mendukung skill `claude`, `codex`, `cursor`, `cline`, `qoder`, `opencode`, `gemini`, dan `antigravity`. `init --dry-run` menunjukkan rencana; konflik menghentikan preflight; `--replace` membuat backup unik. Installer menolak symlink pada jalur target dan mencoba memulihkan file yang sudah ditulis bila operasi gagal.

## Quality gates dan pengembangan

```sh
npm ci
npm run sync-skills:check
npm run check
npm test
npm --prefix cli test
node cli/index.mjs lint cli/test/fixtures/slop.html --format json
node cli/index.mjs humanize cli/test/fixtures/slop.html --format json
node cli/index.mjs humanize . --strict
```

`npm run ci` menjalankan sinkronisasi generated files, repository checker, dan tes. Repository checker menjalankan self-lint advisory serta audit humanizer `--strict` pada dokumentasi repo; proyek lain tetap memilih gate-nya sendiri. CI mencakup Linux, macOS, Windows, serta Node 20.12 dan 22. `npm test` menjalankan smoke tests dan suite CLI/rule.

Untuk menambah rule:

1. Tambahkan rule dengan default severity `warn` di `cli/lib/rules.mjs`; gunakan `error` hanya melalui konfigurasi pengguna.
2. Tambahkan kasus positif dan negatif beserta edge case yang relevan di `cli/test/lint.test.mjs`.
3. Perbarui tabel dan keterbatasan rule di panduan ini.
4. Jalankan `npm run ci`, `npm --prefix cli test`, dan `git diff --check`.

Edit empat sumber skill di root, lalu jalankan `npm run sync-skills`. Versi root `package.json` adalah satu-satunya sumber versi untuk `scripts/sync-version.mjs`.

---

[Release notes (v0.2.0)](https://github.com/dikaofcx/kill-ai-slop/blob/main/CHANGELOG.md)
