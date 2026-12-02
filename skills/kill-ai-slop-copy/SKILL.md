---
name: kill-ai-slop-copy
description: Audit atau tulis ulang copy UI, landing page, onboarding, notifikasi, dan pesan produk agar jelas, spesifik, sesuai suara brand, serta tidak berisi buzzword atau klaim tanpa bukti.
---
<!-- killslop-disable-file buzzword-copy unverified-claim humanizer-cliche dark-pattern-urgency -- tabel contoh frasa lemah, klise humanizer, urgensi, dan klaim rekaan untuk audit copy -->

# Kill AI Slop — Copy

Gunakan ketika pekerjaan utamanya adalah kata-kata produk atau audit prosa (humanizer). Jangan merombak layout atau identitas visual kecuali diminta. Untuk konteks UI penuh, kombinasikan dengan core `kill-ai-slop`, dan baca [panduan pola humanizer](references/humanizer-patterns.md) bila mengedit landing page, README, changelog, atau microcopy UI.

## Prosedur

1. **Tetapkan pekerjaan kalimat.** Kenali audiens, konteks layar, tindakan yang diharapkan, batas karakter, bahasa, dan voice yang sudah ada.
2. **Pisahkan fakta dari janji.** Tandai fitur, angka, hasil, testimonial, keamanan, integrasi, dan syarat yang memiliki sumber. Hapus atau tandai klaim yang tidak dapat dibuktikan; jangan membuat klaim pengganti.
3. **Cari copy yang tidak bekerja.** Soroti kalimat yang tidak mengatakan apa pun, label yang ambigu, instruksi yang melewatkan langkah, pesan error yang menyalahkan pengguna, atau CTA yang tidak menjelaskan tindakan.
4. **Tulis opsi secukupnya.** Berikan satu versi utama dan alternatif hanya jika ada trade-off nyata (misalnya lebih ringkas vs lebih deskriptif). Hindari sinonim berulang yang hanya mengubah nada.
5. **Pertahankan makna dan legalitas.** Jangan mengubah harga, syarat, janji produk, status, consent, atau pesan risiko tanpa sumber dan izin yang sesuai.
6. **Periksa dalam konteks.** Uji panjang label, pemotongan, lokalisasi, plural, tanggal/angka, dan hubungan antara teks dengan state visual.

## Ganti buzzword dengan fakta

| Pola lemah | Tanyakan | Bentuk yang lebih berguna |
|---|---|---|
| “Seamless integration” | Sistem apa yang terhubung? | “Sinkronkan data dengan [nama layanan yang benar-benar didukung].” |
| “Elevate your workflow” | Langkah mana yang lebih singkat? | “Selesaikan [langkah] dalam [waktu terverifikasi], bukan [baseline terverifikasi].” |
| “Unlock the power of data” | Apa yang sekarang dapat dilihat? | “Lihat [data spesifik] untuk [periode yang benar].” |
| “Supercharge your team” | Perubahan terukur apa yang terbukti? | Sebutkan hasil hanya bila ada data dan periode yang terverifikasi. |
| “Cutting-edge / state-of-the-art” | Teknik atau batas apa yang benar-benar berbeda? | Sebutkan [teknik] dan [kondisi terverifikasi], jika relevan. |
| “Effortless” | Langkah apa yang dilakukan pengguna? | Jelaskan langkah dan prasyarat sebenarnya. |
| “Unlock your potential” | Informasi atau tindakan apa yang tersedia? | Sebutkan tugas atau hasil produk yang nyata. |
| “Empower / leverage / holistic” | Siapa melakukan apa? | Namai peran, tindakan, dan objeknya. |
| “Streamline / transform your workflow” | Langkah manual mana yang hilang atau berubah? | Sebutkan langkah kerja sebelum dan sesudah yang terverifikasi. |
| “All-in-one platform / built for modern teams” | Pekerjaan dan pengguna mana yang sebenarnya didukung? | Sebutkan peran pengguna, lingkup fitur, dan batasnya. |
| “Say goodbye to …” / “Frictionless” | Hambatan apa yang dihilangkan, dan bagaimana caranya? | Jelaskan mekanisme produk secara langsung tanpa drama. |
| “Not just X — it's Y” / “More than a …” | Apa perbedaan nyatanya di luar formula kontras? | Nyatakan fungsi utama dan bukti konkret dalam satu kalimat. |
| “Fast. Simple. Secure.” (triplet retoris) | Fakta apa yang mendukung ketiga klaim itu? | Ganti dengan satu perilaku produk yang terukur atau dapat diamati. |
| “Oops! Something went wrong!” | Apa yang gagal dan apa langkah berikutnya? | Sebutkan kejadian spesifik dan satu tindakan pemulihan tanpa candaan. |
| “10,000+ users · 99.9% uptime · 4.9★” | Dari mana angka, periode, dan sampelnya? | Cantumkan sumber dan tanggal yang sah, atau hapus angka rekaan. |
| “Certainly! Here is… / In today's fast-paced world / stands as a testament” | Mengapa nada chat asisten atau pujian bombastis masih ada di teks produk? | Hapus pembuka hampa, nyatakan subjek langsung, dan gunakan kata kerja konkret. |
| “Click here / Learn more / Submit” | Tindakan dan objek apa yang akan dibuka atau dikirim pengguna? | Gunakan label `[Kata kerja] + [Objek]` seperti *"Baca panduan CLI"*. |
| “Only 2 spots left / No thanks, I hate saving time” | Apakah kuota/tenggat tersebut nyata dan dapat dibuktikan saat ini? | Tampilkan batas hanya bila real-time dan buat tombol penolakan tetap netral. |

Struktur awal yang dapat disesuaikan: headline menyatakan hasil untuk audiens tertentu; subhead menjelaskan cara atau bukti; tombol memakai kata kerja dan objek; empty state menyebut apa yang akan muncul dan satu langkah selanjutnya; error menyampaikan apa yang terjadi dan cara pulih. Ini panduan, bukan pola wajib.

### Pemeriksaan struktur opsional

Headline sekitar 6–10 kata dapat menjadi titik awal, bukan batas karakter universal. CTA sebaiknya menyebut tindakan dan objek dengan akurat; feature copy harus cukup spesifik sehingga tidak bisa dipindahkan ke produk lain tanpa perubahan. Gunakan proof point pada subhead hanya bila ada sumber yang benar-benar mendukungnya. Semua angka, integrasi, hasil, atau komparasi pada contoh di atas adalah placeholder—jangan tampilkan sebelum diverifikasi.

## Tes copy

- Apakah pengguna tahu apa yang terjadi dan apa langkah selanjutnya?
- Manfaat atau batasnya konkret dan dapat didukung?
- Label tombol tetap akurat setelah klik?
- Kata yang sama dipakai konsisten untuk konsep yang sama?
- Teks tetap jelas tanpa superlatif atau urgensi palsu?
- Ganti nama produk dengan kompetitor: apakah kalimat masih terdengar sama generiknya?
- Hapus kata sifat: apakah informasi penting tetap utuh?
- Temukan siapa, tindakan, hasil, dan bukti; jangan memaksa angka bila tidak ada data.
- Baca keras-keras: apakah kalimat terdengar wajar bagi suara brand dan audiens?

Hindari pengisi seperti “Seamless”, “Revolutionary”, “Unlock your potential”, atau padanannya bila tidak membawa informasi spesifik. Jangan menghapus suara brand yang khas hanya demi terdengar netral.

Hindari pembuka pengisi seperti “In today's fast-paced world”, headline pertanyaan retoris, dan tiga abstraksi berurutan hanya bila semuanya tidak menambah informasi. Linter dan `node cli/index.mjs humanize <paths>` memeriksa frasa klise, weasel claim, urgensi palsu, starter kalimat berulang, serta panjang kalimat yang seragam; hasil bersih bukan bukti bahwa copy sudah baik—selalu baca ulang dalam konteks produk.

## Humanizer pasca-edit (cek cepat 4 poin)

1. **Potong basa-basi dan nada chatbot:** hapus kalimat pembuka/penutup hampa (*"Perlu dicatat bahwa…"*, *"Tentu! Berikut…"*, *"Semoga membantu"*).
2. **Ubah ritme mekanis:** jika 5+ kalimat berturut-turut dimulai kata yang sama atau panjangnya seragam, pecah dengan satu kalimat ringkas yang langsung menyatakan hasil.
3. **Kurangi tanda pisah panjang (`—`) beruntun:** hindari dua atau lebih klausa `—` bertumpuk dalam satu kalimat; ubah menjadi kalimat terpisah bila lebih mudah dipindai.
4. **Lindungi fakta:** jangan mengarang angka, tenggat, atau testimonial demi membuat kalimat terdengar spesifik—pakai `[placeholder]` bertanda jelas jika data produk belum tersedia.

---

[Release notes (v0.2.0)](https://github.com/dikaofcx/kill-ai-slop/blob/main/CHANGELOG.md)
