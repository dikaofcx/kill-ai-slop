<!-- killslop-disable-file buzzword-copy unverified-claim humanizer-cliche dark-pattern-urgency -- referensi contoh sebelum/sesudah humanizer untuk audit copy -->
# Humanizer & Anti-Slop Writing Reference

Gunakan panduan ini bersama `kill-ai-slop-copy` dan CLI `node cli/index.mjs humanize` untuk membersihkan tulisan yang terasa seperti keluaran template AI—baik pada landing page, microcopy UI, README, changelog, maupun dokumentasi produk.

Prinsip inti: **humanizer bukan mengubah teks agar lolos "detektor AI" atau memalsukan metrik**, melainkan membuang pengisi, klaim tanpa sumber, dan struktur kalimat seragam sehingga tulisan terdengar seperti manusia yang memahami produknya.

## 1. Dua Belas Pola Slop Tulisan & Cara Memperbaikinya

| Pola yang sering muncul | Mengapa mengganggu | Bentuk manusiawi (tanpa mengarang data) |
|---|---|---|
| **Pembuka basa-basi (*throat-clearing*)** — *"In today's fast-paced digital world…"*, *"Di era digital saat ini…"* | Pembaca harus melewati kalimat hampa sebelum menemukan inti halaman. | Mulai langsung dari subjek dan masalah: *"Linter membaca CSS dan JSX tanpa menjalankan browser."* |
| **Framing asisten / chatbot bocor** — *"Certainly! Here's…"*, *"Hope this helps"*, *"Jangan ragu untuk menghubungi…"* | Dokumen atau UI terdengar seperti balasan chat, bukan antarmuka produk. | Hapus pembuka sopan santun otomatis; beri instruksi atau status yang langsung bisa dipakai. |
| **Melebih-lebihkan makna (*significance inflation*)** — *"stands as a testament"*, *"pivotal moment"*, *"revolutionary breakthrough"* | Membuat fitur rutin terdengar bombastis tanpa bukti sejarah atau dampak nyata. | Sebutkan kapan dirilis, apa yang berubah pada sistem, dan batasannya. |
| **Klaster kata kerja & sifat klise** — *delve, leverage, elevate, seamless, holistic, tapestry, streamline, empower* | Menyembunyikan mekanisme kerja yang sebenarnya di balik kata abstrak. | Gunakan kata kerja biasa dan spesifik: *pakai, tampilkan, hubungkan, pangkas, uji*. |
| **Rumus kontras mekanis** — *"Not just X — it's Y"*, *"Bukan sekadar X, melainkan Y"* | Terasa ditulis dari template retorika, apalagi bila diulang di setiap section. | Nyatakan satu fungsi nyata dan satu batasan dalam kalimat datar. |
| **Triplet staccato dekoratif** — *"Fast. Simple. Secure."* / *"Cepat. Mudah. Aman."* | Tiga klaim tanpa bukti yang hanya mengisi ruang hero. | Pilih satu perilaku yang benar-benar bisa diamati (mis. *"Selesai dalam 1 perintah terminal."*). |
| **Atribusi samar & metrik rekaan** — *"Experts say"*, *"10,000+ teams"*, *"99.9% uptime"* | Mengikis kepercayaan begitu pembaca memeriksa sumbernya. | Cantumkan sumber, tanggal, dan sampel yang sah; jika belum ada, hapus angkanya. |
| **CTA & tautan ambigu** — *"Click here"*, *"Learn more"*, *"Submit"* | Screen reader yang memindai daftar tautan kehilangan konteks; pengguna menebak hasil klik. | Pakai `[Kata Kerja] + [Objek]`: *"Baca panduan CLI"*, *"Simpan aturan lint"*. |
| **Urgensi & *confirm-shaming*** — *"Only 2 spots left!"*, *"No thanks, I hate saving time"* | Tekanan manipulatif membuat pengguna curiga pada integritas produk. | Tampilkan kuota atau tenggat hanya bila real-time; buat tombol tolak netral (*"Lewati"*). |
| **Penumpukan tanda pisah panjang (`—`)** | Tiga atau lebih kalimat sisipan dengan `—` dalam satu paragraf mematahkan alur baca. | Pisahkan menjadi dua kalimat pendek dengan titik, atau gunakan tanda koma secukupnya. |
| **Ritme panjang kalimat seragam** | Paragraf berisi 6+ kalimat yang panjangnya hampir sama (12–15 kata semua) terasa seperti mesin. | Campur kalimat ringkas (4–8 kata) untuk poin utama dengan kalimat penjelas bila diperlukan. |
| **Error bernada bercanda** — *"Oops! Something went wrong!"* | Mengganggu saat pengguna sedang mengalami kegagalan tugas dan tidak memberi jalan keluar. | Sebutkan apa yang gagal, dampaknya (mis. file tidak berubah), dan satu aksi pemulihan. |

## 2. Template Microcopy UI yang Jelas

Gunakan struktur ini sebagai titik awal, bukan aturan kaku:

- **Button / Link:** `<Kata kerja spesifik> <objek>` — contoh: `Pasang skill`, `Unduh laporan CSV`, `Tinjau perubahan`.
- **Empty state:** `<Status singkat tanpa drama>. <Satu tindakan berikutnya jika pengguna punya akses>.` — contoh: `Belum ada aturan khusus di proyek ini. Jalankan node cli/index.mjs lint . untuk memakai pengaturan bawaan.`
- **Error state:** `<Apa yang gagal> (<penyebab jika diketahui>). <Apakah data aman / aksi pemulihan>.` — contoh: `Konflik pada .claude/skills/kill-ai-slop/SKILL.md; tidak ada file yang ditulis. Jalankan ulang dengan --replace untuk membuat backup lebih dulu.`
- **Konfirmasi destruktif:** Sebutkan objek yang dihapus/ditimpa dan apakah prosesnya dapat dibatalkan; hindari pertanyaan bertele-tele *"Apakah Anda yakin ingin melanjutkan…?"*.

## 3. Contoh Transformasi Sebelum → Sesudah

> Catatan: item di dalam `[kurung siku]` menandakan data nyata dari produk Anda yang harus diverifikasi sebelum dipublikasikan.

- **Hero SaaS:**
  - *Sebelum:* *"Elevate your workflow with our seamless, all-in-one next-gen platform trusted by 10,000+ modern teams."*
  - *Sesudah:* *"Cocokkan mutasi bank ke faktur `[format CSV/OFX]`, lalu tandai selisih nominal sebelum tutup buku."*
- **Catatan Rilis (Changelog):**
  - *Sebelum:* *"In today's ever-evolving landscape, this pivotal update marks a paradigm shift that empowers developers with holistic telemetry."*
  - *Sesudah:* *"v0.2.0 menambahkan perintah `humanize` pada CLI serta 8 aturan lint statis baru untuk copy, kontrol keyboard, dan viewport mobile."*
- **Empty State Dashboard:**
  - *Sebelum:* *"No data yet! Ready to unlock the full power of your analytics?"*
  - *Sesudah:* *"Belum ada kejadian tercatat untuk periode `[7 hari terakhir]`. Hubungkan sumber event atau ubah rentang tanggal."*

## 4. Memakai CLI Humanizer Sebelum Review Akhir

```sh
node cli/index.mjs humanize README.md
node cli/index.mjs humanize docs/ --format markdown
echo "Teks draf Anda" | node cli/index.mjs humanize --file -
```

Gunakan output `humanize` untuk menandai klise, CTA ambigu, klaim tanpa sumber, starter kalimat berulang, dan ritme kalimat yang monoton. Setelah mengedit, baca ulang dengan suara keras dalam bahasa pengguna akhir dan verifikasi bahwa seluruh angka, tanggal, dan batasan benar-benar nyata.
