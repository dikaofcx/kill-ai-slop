# Mobile Geometry, Compose, & Earned Glass Reference

Gunakan referensi ini bersama `kill-ai-slop-mobile` ketika mengaudit atau membangun layar mobile, Jetpack Compose, atau UI berkaca/translucent (seperti iOS 26 Liquid Glass atau floating capsule chrome).

## 1. Earned Glass vs. Slop Glass

Transparansi dan blur bukan gaya default untuk setiap kartu. Uji empat syarat berikut sebelum memakai glass/blur pada satu permukaan:

1. **Ada konten nyata di belakangnya?** Glass harus berada di atas konten yang bergerak/scroll, bukan di atas gradien hias kosong atau kartu lain.
2. **Hanya lapisan kontrol melayang?** Gunakan hanya pada tab bar, tombol toolbar, sheet, menu, popover, atau toast—bukan pada baris daftar, isi artikel, atau kartu konten.
3. **Kontras lolos pada skenario terburuk?** Ukur keterbacaan teks/ikon di atas backdrop paling terang dan paling gelap (minimal 4.5:1 teks normal, 3:1 teks besar/ikon). Jika gagal, naikkan fill alpha, tambah scroll-edge scrim, atau pakai permukaan solid.
4. **Fallback tersedia?** Sediakan fallback solid untuk `prefers-reduced-transparency`, perangkat rendah/battery saver, serta OS/API lama (mis. Android `< 12` / API `< 31`).

| Slop glass | Earned glass |
|---|---|
| Setiap kartu konten diberi blur | Hanya chrome kontrol yang melayang di atas konten |
| Glass di dalam glass berlapis-lapis | Maksimal satu lapis glass; elemen di dalamnya solid |
| Tepi neon/glow berwarna | Rim spekular tipis dengan satu arah cahaya konsisten |
| Tidak ada fallback solid | Degradasi rapi ke permukaan tonal solid yang tetap terbaca |

Batas praktis: jaga permukaan glass yang terlihat bersamaan tetap sedikit (umumnya ≤ 3: mis. bar atas, tab bar, dan satu sheet/popover).

## 2. Geometri Konsentris & Ergonomi Sentuh

- **Radius konsentris:** `innerRadius = max(4, outerRadius - padding)`. Kartu dengan radius 28dp dan padding 12dp memakai radius anak sekitar 16dp—jangan mengulang radius 28dp di setiap level.
- **Kapsul hanya untuk kontrol:** tombol aksi, search field, chip filter, tab bar, dan toast; kartu dan sheet memakai token radius menengah/besar yang konsisten.
- **Thumb zone & target:** letakkan aksi primer di 40% bawah layar bila ergonomis; target minimal 48dp untuk mobile (dan minimal 24×24 CSS px sesuai WCAG 2.2 SC 2.5.8 untuk web), dengan jarak antar target ≥ 8dp.
- **Insets & keyboard:** hormati edge-to-edge `WindowInsets`, gesture bar, serta pastikan kontrol mengambang naik atau menghindar dengan rapi saat IME/keyboard aktif.

## 3. State Wajib Layar Mobile

Setiap layar perlu menangani state nyata, bukan hanya happy path:

- **Loading:** skeleton sesuai bentuk konten (shimmer halus atau statis saat reduced motion), hindari tembok spinner bergetar.
- **Empty:** satu kalimat jelas dan satu aksi selanjutnya; tanpa maskot rekaan.
<!-- killslop-disable-next-line buzzword-copy rhetorical-formula -- contoh frasa error yang dihindari -->
- **Error & offline:** jelaskan apa yang terjadi, apa yang bisa dicoba, dan sediakan aksi pemulihan tanpa nada menyalahkan atau candaan ("Oops!").
- **Skala font 200% & teks panjang:** pastikan teks tidak terpotong atau bertumpuk saat ukuran font sistem digandakan.

## 4. Catatan Audit Jetpack Compose & Android XML

CLI `node cli/index.mjs lint` mendukung file `.kt` dan `.xml` untuk sinyal heuristik berikut, dan pemeriksaan manual melengkapi sisanya:

- **Gradien & glow:** periksa `Brush.linearGradient`/`verticalGradient` serta `.shadow(..., ambientColor / spotColor)` berwarna.
- **Radius & blur:** periksa `RoundedCornerShape(...dp)` yang seragam di semua level dan jumlah `.hazeEffect` / `.blur(...)` yang aktif bersamaan.
- **Kartu bersarang & badge:** hindari `Card` di dalam `Card`, dan batasi `Badge` / `AssistChip` hanya untuk status atau filter nyata.
- **Token & tema:** simpan warna, radius, spacing, dan material glass dalam token tema (mis. `CompositionLocal`), bukan hex mentah atau magic `dp` di dalam layar.
- **Motion:** pilih `spring` untuk interaksi sentuh, hormati `ANIMATOR_DURATION_SCALE = 0`, dan sertakan `@Preview` untuk mode terang, gelap, skala font 2.0, serta fallback solid.

