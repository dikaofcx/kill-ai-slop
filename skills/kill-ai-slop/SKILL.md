---
name: kill-ai-slop
description: Audit, restyle, atau bangun antarmuka web dan mobile agar terasa spesifik pada produk, bukan hasil template generik. Gunakan saat mengerjakan UI, landing page, aplikasi, layar mobile, atau saat diminta menghilangkan AI slop pada desain dan implementasi.
---

# Kill AI Slop — Core

Hilangkan keputusan generik hanya ketika ada bukti bahwa keputusan itu merugikan kejelasan, fungsi, atau karakter produk. Ini bukan daftar larangan visual dan bukan alasan untuk mengganti identitas yang sudah bekerja.

## Pilih mode kerja

- **Audit saja:** jangan mengubah kode. Catat apa yang benar-benar terlihat, dampaknya bagi pengguna, dan perbaikan terkecil yang layak.
- **Implementasi:** audit terlebih dahulu, lalu ubah hanya area yang termasuk cakupan permintaan. Pertahankan konten, struktur, semantik, brand, dan perilaku yang tidak diminta untuk diubah.
- **Dari nol:** gali konteks produk dan bukti yang tersedia sebelum memilih arah visual. Tandai asumsi; jangan mengisi kekosongan dengan klaim, fitur, atau aset rekaan.

Jika cakupan belum jelas, gunakan pilihan aman yang mudah dibatalkan. Tanyakan hanya ketika informasi yang hilang dapat mengubah arah, ruang lingkup, atau perilaku penting.

## Peta pola awal

Pola berikut adalah pemicu audit, bukan bukti otomatis bahwa desain salah. Pilih arah pengganti hanya jika cocok dengan konten, brand, tugas layar, dan kebutuhan aksesibilitas.

| Sinyal yang patut diperiksa | Arah yang bisa diuji | Bukti yang perlu dilihat |
|---|---|---|
| Satu font populer untuk semua peran | Pasangkan display dan body, atau gunakan typeface brand | Keterbacaan, aksara, lisensi, dan token yang sudah ada |
| Gradien ungu-biru yang ditempel di banyak area | Gunakan palet peran yang lebih terukur atau gradien satu keluarga warna | Identitas brand, kontras, dan kompetitor produk |
| Emoji dipakai sebagai ikon UI | Pakai satu sistem ikon konsisten dengan label aksesibel | Makna, platform, ukuran, dan kebutuhan label |
| Tiga kartu identik untuk semua konten | Coba daftar editorial, hierarki unggulan, atau grid dengan bobot berbeda | Apakah informasi memang setara atau punya prioritas |
| Shadow besar di setiap kotak | Gunakan border atau elevasi hanya pada elemen yang benar-benar melayang | Hierarki lapisan, focus, dan kontras tepi |
| Radius besar seragam pada semua komponen | Tetapkan token radius sesuai peran komponen | Konsistensi sistem dan kebutuhan target sentuh |
| Headline penuh buzzword | Sebutkan tindakan atau manfaat yang dapat dibuktikan | Sumber klaim, pengguna, dan hasil produk sebenarnya |
| Hero hanya judul, subjudul, tombol | Tambahkan visual produk hanya bila aset/data nyata tersedia | Akurasi aset, relevansi, dan waktu muat |
| Semua bagian diratakan ke tengah | Pilih alignment berdasarkan arah baca dan jenis konten | Panjang teks, bahasa/aksara, dan urutan baca |
| Spacing tanpa skala | Gunakan token proyek atau skala yang konsisten | Density, breakpoint, dan sistem yang sudah dipakai |
| Dark mode hitam/putih murni | Uji tinted neutral bila lebih nyaman dan sesuai brand | Kontras untuk semua state, bukan hanya layar statis |
| Glassmorphism / `backdrop-blur` di banyak panel | Pakai surface solid atau blur hanya untuk overlay melayang | Kontras teks di atas layer dinamis dan biaya GPU |
| Teks gradien (`bg-clip-text`) atau badge berkedip dekoratif | Pakai warna teks solid ber-kontras dan indikator status nyata | Keterbacaan tiap stop gradien, makna status, dan `prefers-reduced-motion` |
| `outline: none` tanpa pengganti fokus terlihat | Pertahankan atau ganti lewat `:focus-visible` yang kontras | Navigasi keyboard pada tombol, link, dan input |
| Link mati (`href="#"`), aset placeholder, atau persona fiktif | Sambungkan rute/kontrol nyata dan aset produk terverifikasi | Alur tugas nyata sebelum rilis |
| Shadow glow berwarna / kartu bersarang / stripe border kiri | Gunakan elevasi netral, divider, atau satu container terkelompok | Hierarki lapisan, kontras, dan keterbacaan |
| Spam badge/pill, micro-text `< 11px`, atau klaim angka tanpa sumber | Sisakan badge untuk status aktif, naikkan ukuran baca, verifikasi data | Keterbacaan mobile, bobot visual, dan akurasi klaim |
| Prosa chatbot / melebih-lebihkan makna / tanda `—` menumpuk | Gunakan suara produk lugas dengan fakta bertanggal dan kalimat bervariasi | Kejelasan bacaan dan kredibilitas tanpa nada template |
| CTA ambigu berdiri sendiri atau `<div onClick>` non-semantik | Ganti dengan `[Kata kerja] + [Objek]` dan `<button>` / `<a>` semantik | Daftar tautan screen reader, Enter/Space, dan kejelasan aksi |
| `transition: all`, kunci `100vh`, `z-index: 9999`, atau spam `!important` | Gunakan properti transisi eksplisit, `100dvh`/`100svh`, dan skala token lapis | Performa render, keyboard mobile, dan pemeliharaan CSS |
| Urgensi atau *confirm-shaming* tanpa bukti | Cantumkan stok/tenggat nyata atau hapus tekanan; beri opsi tolak netral | Kepercayaan pengguna dan integritas alur konversi |

## Alur wajib

1. **Kunci cakupan.** Identifikasi halaman/komponen, stack, breakpoint, brand, bagian yang harus dipertahankan, dan apakah pengguna meminta audit atau implementasi.
2. **Lihat hasil nyata.** Periksa kode, token, aset, dan tampilan terender yang tersedia. Utamakan bukti dari produk; jangan menilai berdasarkan selera atau prompt saja.
3. **Diagnosis seperlunya.** Catat maksimal 3–7 masalah berdampak tinggi (lebih sedikit untuk perubahan kecil). Setiap temuan harus menyebut bukti spesifik dan dampak pengguna. Pisahkan fakta dari dugaan.
4. **Tetapkan satu arah.** Rumuskan satu kalimat arah visual, lalu pilih token yang relevan—tipografi, warna, grid, spacing, radius, border/elevasi, ikon, dan motion. Gunakan token serta komponen proyek jika sudah ada.
5. **Ubah secara konsisten.** Dahulukan hierarki dan struktur; hapus noise sebelum menambah dekorasi. Jangan menambah dependency, pola, atau aset jika tidak menyelesaikan masalah yang ditemukan.
6. **Verifikasi.** Periksa breakpoint dan state interaksi yang terdampak; jalankan tes yang tersedia. Cek overflow, keterbacaan, kontras, keyboard/focus, target interaksi, serta reduced motion. Jangan mengklaim pemeriksaan yang tidak dilakukan.
7. **Laporkan faktual.** Ringkas arah, perubahan per area dan alasannya, bagian penting yang dipertahankan, hasil tes, serta batasan yang tersisa.

## Gunakan referensi sesuai kebutuhan

- Baca [agents.md](references/agents.md) sebelum perubahan multi-langkah; gunakan template laporan di sana.
- Baca [skills.md](references/skills.md) untuk heuristik, checklist, dan sumber visual. Daftar pola adalah pemicu pemeriksaan, bukan larangan.
- Baca [soul.md](references/soul.md) untuk prinsip keputusan jika arah visual belum jelas.
- Untuk tugas khusus, pilih satu atau lebih skill terkait di `skills/`: `kill-ai-slop-ui`, `kill-ai-slop-copy`, `kill-ai-slop-mobile`, `kill-ai-slop-a11y`, atau `kill-ai-slop-code`. Jangan muat semuanya tanpa alasan.

## Gunakan harness sebagai sinyal

- Dari clone repo, jalankan `node cli/index.mjs lint <paths>` untuk melihat pola yang mungkin perlu ditinjau. Semua rule bawaan bersifat warning advisory; gunakan `--strict` atau severity eksplisit pada `.killslop.json` hanya jika proyek memilih threshold tersebut.
- Jalankan `node cli/index.mjs humanize <paths>` (atau `--text` / `--file -`) saat mengaudit copy, README, changelog, atau dokumentasi untuk mendeteksi nada chatbot, pembuka hampa, klaim tanpa sumber, serta ritme kalimat yang seragam.
- Jangan mengubah UI atau copy hanya untuk menghilangkan temuan regex. Periksa konteks produk, brand, kode dan hasil terender, lalu perbaiki hanya masalah yang benar-benar ada tanpa mengarang angka baru.
- Hook Claude Code `PostToolUse` mengembalikan temuan sebagai konteks tambahan dan selalu non-blocking. Ia bukan instruksi untuk mengubah setiap pola secara otomatis.
- `node cli/index.mjs contrast` menerima satu pasangan atau palette JSON dari file/stdin; hasil dapat berupa text, JSON, atau CSV. Untuk warna transparan, foreground dikompositkan pada background yang dinyatakan dan background transparan memerlukan canvas opaque eksplisit. Rasio tetap bukan audit WCAG; periksa state dan pengecualian.

## Gerbang selesai

Sebelum menyebut pekerjaan selesai, pastikan:

- Perubahan menjawab temuan yang terlihat, bukan stereotip tentang desain AI.
- Brand, konten, struktur, aksesibilitas, dan fungsi yang harus dipertahankan tetap utuh.
- Tidak ada klaim, angka, testimonial, atau bukti produk yang dibuat-buat.
- Hasil diperiksa pada konteks yang relevan; semua yang belum diuji disebutkan apa adanya.
- Setiap perubahan utama dapat dijelaskan dengan dampak spesifik bagi pengguna.

Gradien, kartu, radius besar, font populer, atau animasi boleh dipakai bila punya alasan dan diterapkan dengan konsisten. Jangan memberi skor otomatis “AI slop”: penilaian visual memerlukan konteks dan pemeriksaan hasil terender.

## Format laporan singkat

```md
## <area atau section>
- slop  <lokasi>: <bukti yang terlihat> → <perubahan> — <dampak bagi pengguna>
- keep  <lokasi>: <pola yang disengaja/bekerja> → dipertahankan — <alasan produk/konteks>

Tokens yang berubah: <font, warna, spacing, radius, ikon, motion; tulis “tidak diubah” bila relevan>
Verifikasi: <tes/viewport/state yang benar-benar diperiksa>
Belum diperiksa: <batas yang masih ada>
```

---

[Release notes (v0.2.0)](https://github.com/dikaofcx/kill-ai-slop/blob/main/CHANGELOG.md)
