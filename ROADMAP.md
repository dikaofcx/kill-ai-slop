# Roadmap

Kandidat kerja, bukan janji. Prioritasnya mengikuti kebutuhan nyata dan temuan regresi.

## Toolkit awal — v0.1.0

- Skill inti dan lima skill spesialis untuk UI, copy, mobile, aksesibilitas, serta implementasi.
- Adapter manifest untuk delapan ekosistem agent.
- CLI untuk lint, pemasangan aman, audit, pemeriksa kontras, hook advisory, serta output GitHub Actions/SARIF.
- Generator sumber, index skill, kasus evaluasi perilaku, smoke tests, dan CI lintas OS/Node.

## Evidence toolkit — v0.1.2

- Batch contrast palette dari file JSON atau stdin, token reference dan all-pairs, output text/JSON/CSV, threshold purpose/custom, serta compositing alpha yang dinyatakan eksplisit.
- Browser harness dengan viewport pilihan dan fixture probes untuk target-size, accessible name, keyboard-visible focus, serta reduced motion. Hasil probe bukan audit WCAG atau penilaian situs target secara menyeluruh.
- Sinkronisasi release docs dan metadata package/plugin ke `0.1.2`; repository update ini tidak menerbitkan paket, membuat public release, atau membuat tag.

## Humanizer dan review perilaku — v0.2.0

- Perintah `humanize` untuk meninjau prosa dan copy UI: klise chatbot, pembuka hampa, klaim tanpa sumber, CTA ambigu, urgensi palsu, serta ritme kalimat yang monoton. Output text/JSON/Markdown; input file, teks langsung, atau stdin.
- Delapan rule advisory baru—`humanizer-cliche`, `generic-cta`, `dark-pattern-urgency`, `clickable-div`, `transition-all`, `viewport-height-lock`, `z-index-escalation`, dan `important-override`—beserta opsi config `zIndexMax` dan `importantRepeat`. Total rule menjadi 32.
- Referensi pola humanizer di skill copy, 25 kasus regresi manual, dan sinkronisasi dokumentasi/situs/versi ke `0.2.0`. Humanizer hanya memberi sinyal review; tidak mengubah file otomatis dan bukan detektor asal-usul AI.
- Repository update ini tidak menerbitkan paket, membuat public release, atau membuat tag.

## Peningkatan sebelumnya

- Linter menyelesaikan custom properties yang unik pada blok tingkat atas `:root`, `html`, atau `@theme` untuk rule font, gradien, dan spacing di CSS/SCSS/LESS. Nilai scoped, kondisional, duplikat, siklik, atau lintas file tetap dibiarkan tidak diketahui.

## Berikutnya, bila ada kebutuhan nyata

- Uji pemasangan tiap adapter pada versi agent/client yang didukung dan catat batasannya.
- Perluas resolusi CSS custom properties ke stylesheet impor dan blok bertingkat hanya jika ada kebutuhan nyata; jangan menebak nilai yang bergantung pada scope atau kondisi.
- Pertimbangkan `--fix` hanya untuk transformasi mekanis yang semantik dan hasilnya dapat dibuktikan, misalnya nilai spacing pada kasus yang jelas.
- Perluas browser checks ke halaman dan komponen proyek yang nyata—misalnya computed contrast, panjang teks, dan target sentuh—dengan selector/state yang spesifik; fixture probe saja bukan audit target dan lint statis bukan audit visual.
- Periksa konsistensi easing serta library animasi JavaScript hanya bila konteks proyek cukup untuk menghindari temuan spekulatif.
- Perluas kasus evaluasi dari regresi nyata, bukan dari anti-pattern yang dibuat-buat.
- Pertimbangkan dokumentasi berbahasa lain bila ada pengguna yang membutuhkannya.
- Pertimbangkan paket publik atau marketplace hanya setelah pemilik menyetujui rilis, lisensi, dan aset.

## Bukan tujuan

- Memaksakan satu gaya visual. Toolkit memberi metode, bukti, dan opsi—bukan estetika universal.
- Menganggap pola populer, pilihan brand, atau layout tertentu sebagai kesalahan tanpa konteks produk dan pengguna.

---

[Release notes (v0.2.0)](https://github.com/dikaofcx/kill-ai-slop/blob/main/CHANGELOG.md)
