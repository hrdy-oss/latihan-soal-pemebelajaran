# PRD: Buat Soal dengan Bantuan AI

Status: draf untuk dikerjakan
Pemilik: guru atau pembuat aplikasi
Produk: Latihan Soal, aplikasi satu halaman tanpa server

## 1. Ringkasan

Fitur ini membantu guru membuat paket soal lebih cepat dengan bantuan AI. Guru mengisi topik dan pengaturan soal, aplikasi menyusun prompt, guru menempelkan hasil AI berupa JSON, lalu aplikasi memeriksa dan menampilkan pratinjau sebelum paket disimpan.

Fitur ini tidak memanggil API AI secara langsung pada versi pertama. Aplikasi tetap statis, tanpa server, dan tanpa kunci API. Guru memakai alat AI yang sudah biasa dipakai, misalnya ChatGPT, Gemini, atau Claude.

## 2. Masalah

Membuat 10 soal beserta kunci jawaban dan pembahasan memakan waktu. Guru juga harus menulis ulang soal ke aplikasi. Menyalin hasil AI langsung ke aplikasi berisiko karena formatnya sering tidak sesuai, kunci jawaban bisa salah, dan nomor pilihan bisa keliru.

Fitur ini harus membuat proses itu cepat, tetapi tetap menyisakan satu langkah wajib: guru memeriksa soal sebelum dipakai murid.

## 3. Tujuan

- Guru bisa menyiapkan paket soal baru dalam satu alur di menu guru.
- Guru tidak perlu menulis JSON dari nol.
- Hasil AI yang salah format ditolak dengan pesan yang jelas.
- Guru melihat pratinjau soal dan kunci sebelum menyimpan.
- Aplikasi tetap berjalan tanpa server dan tanpa menyimpan kunci API.

## 4. Bukan tujuan

- Membuat soal otomatis tanpa pemeriksaan guru.
- Menilai esai dengan AI.
- Membuat gambar, diagram, atau audio.
- Menyediakan chatbot untuk murid.
- Menyimpan riwayat prompt.
- Menjamin kebenaran fakta dari AI.
- Menggantikan fitur impor JSON yang sudah ada.

## 5. Pengguna

Guru yang sudah bisa membuka menu guru dan membuat paket. Guru tidak perlu memahami JSON, tetapi harus bisa menyalin teks dan menempelkannya kembali.

## 6. Alur utama

1. Guru membuka menu guru dan memilih "Buat soal dengan AI".
2. Guru mengisi:
   - topik atau materi,
   - jenjang atau kelas,
   - jumlah soal,
   - jenis soal yang dipakai,
   - tingkat kesulitan,
   - bahasa,
   - catatan tambahan, opsional.
3. Guru menekan "Buat prompt".
4. Aplikasi menampilkan prompt siap salin.
5. Guru menekan "Salin prompt", membuka alat AI, menempelkan prompt, lalu menyalin jawaban AI.
6. Guru menempelkan jawaban AI ke kolom "Tempel hasil AI".
7. Guru menekan "Periksa hasil".
8. Aplikasi memvalidasi JSON dan menampilkan pratinjau.
9. Guru memeriksa judul, soal, pilihan, kunci, dan pembahasan.
10. Guru menekan "Simpan paket". Paket masuk ke data, lalu editor paket terbuka untuk pemeriksaan akhir.
11. Guru bisa mengubah atau menghapus soal seperti biasa.

## 7. Kebutuhan fungsional

Prioritas: M = wajib untuk versi pertama, S = sebaiknya, C = bisa nanti.

| ID | Prioritas | Kebutuhan |
|---|---|---|
| FR-01 | M | Tombol "Buat soal dengan AI" tersedia di menu guru. |
| FR-02 | M | Formulir pengaturan soal memuat topik, jenjang, jumlah soal, jenis soal, kesulitan, bahasa, dan catatan. |
| FR-03 | M | Topik wajib diisi. Jumlah soal dibatasi 1 sampai 20. |
| FR-04 | M | Minimal satu jenis soal dipilih. |
| FR-05 | M | Aplikasi menyusun prompt dari isian guru, tanpa memanggil jaringan. |
| FR-06 | M | Prompt memuat skema JSON yang diminta, aturan tiap jenis soal, dan contoh singkat. |
| FR-07 | M | Prompt meminta AI mengembalikan satu paket saja, tanpa teks pembuka atau penutup. |
| FR-08 | M | Tombol "Salin prompt" menyalin seluruh prompt dan menampilkan konfirmasi. |
| FR-09 | M | Kolom tempel menerima teks JSON, termasuk yang dibungkus satu blok kode markdown. |
| FR-10 | M | Aplikasi memvalidasi hasil AI memakai aturan validasi yang sama dengan impor. |
| FR-11 | M | Pratinjau menampilkan judul paket, jumlah soal, jenis soal, teks soal, pilihan, kunci, dan pembahasan. |
| FR-12 | M | Tombol simpan tidak aktif selama hasil belum valid. |
| FR-13 | M | Menyimpan paket menambahkan satu paket baru, menyimpan ke localStorage, dan membuka editor paket. |
| FR-14 | M | Batal menutup alur tanpa mengubah data. |
| FR-15 | M | Tidak ada data murid yang diminta atau dikirim. |
| FR-16 | S | Guru bisa mengubah prompt sebelum disalin. |
| FR-17 | S | Guru bisa memilih "tambahkan ke paket yang ada" selain "paket baru". |
| FR-18 | C | Tombol "Buat ulang prompt" dengan pengaturan yang sama. |
| FR-19 | C | Panggilan API langsung lewat proxy milik sekolah. |

## 8. Skema hasil AI

AI diminta mengembalikan satu objek paket:

```json
{
  "title": "Judul paket",
  "questions": [
    {
      "type": "mc",
      "text": "Pertanyaan",
      "options": ["Pilihan A", "Pilihan B", "Pilihan C", "Pilihan D"],
      "answer": 2,
      "explanation": "Alasan jawaban benar."
    },
    {
      "type": "tf",
      "text": "Pernyataan",
      "answer": true,
      "explanation": "Alasan."
    },
    {
      "type": "short",
      "text": "Pertanyaan isian",
      "answer": "kunci|alternatif",
      "explanation": "Alasan."
    },
    {
      "type": "essay",
      "text": "Pertanyaan esai",
      "explanation": "Panduan koreksi, opsional."
    }
  ]
}
```

Aturan yang harus ditulis di prompt:

- Hanya keluarkan JSON, tanpa penjelasan tambahan.
- `type` hanya `mc`, `tf`, `short`, atau `essay`.
- `mc` memakai 2 sampai 6 pilihan. `answer` adalah nomor pilihan mulai dari 0.
- `tf` memakai `answer` bernilai `true` atau `false`, bukan teks.
- `short` memakai `answer` berupa teks. Alternatif dipisah tanda `|`.
- `essay` tidak memakai `answer`.
- Jangan membuat `id`. Aplikasi akan membuat id sendiri.
- Jangan memakai komentar di dalam JSON.
- Gunakan bahasa Indonesia sesuai isian guru.
- Buat pembahasan singkat dan sesuai jenjang.

## 9. Validasi dan pesan kesalahan

Aplikasi memakai `validateAndNormalize` yang sudah ada. Pesan harus menyebut nomor soal agar guru bisa memperbaiki.

Kasus yang ditolak:

- Teks kosong atau hanya spasi.
- Jenis soal tidak dikenal.
- JSON tidak valid.
- Bukan objek atau tidak punya `questions`.
- Paket tanpa judul.
- Soal tanpa teks.
- `mc` dengan pilihan kurang dari 2 atau lebih dari 6.
- Pilihan kosong atau ganda.
- `answer` pilihan ganda bukan angka, atau di luar jumlah pilihan.
- `answer` benar atau salah bukan boolean.
- Isian singkat tanpa kunci.
- Jumlah soal 0 atau lebih dari 20.
- Hasil AI berisi lebih dari satu paket pada versi pertama.

Pesan contoh:

- "Hasil AI bukan JSON yang valid. Pastikan hanya menempelkan bagian JSON."
- "Soal ke-3: pilihan ganda harus punya 2 sampai 6 pilihan."
- "Soal ke-5: kunci benar atau salah harus true atau false."
- "Soal ke-7: isian singkat belum punya kunci jawaban."

## 10. Keamanan dan privasi

- Versi pertama tidak menyimpan kunci API dan tidak memanggil API.
- Guru menyalin prompt ke alat AI di luar aplikasi. Aplikasi memberi peringatan agar tidak menulis nama murid, nilai, atau data pribadi ke prompt.
- Hasil AI diperlakukan sebagai teks tidak tepercaya. Semua teks di-escape sebelum ditampilkan, sama seperti impor JSON saat ini.
- Paket hasil AI tidak langsung dipakai murid. Guru harus menekan simpan dan memeriksa editor.
- Kalau nanti memakai API langsung, kunci tidak boleh ditanam di `js/app.js`. Gunakan proxy milik sekolah atau kunci milik guru yang disimpan hanya di perangkatnya, dengan peringatan risiko.
- Tidak ada telemetri dan tidak ada pengiriman data ke pihak lain dari aplikasi.

## 11. Tampilan dan pengalaman

- Tetap memakai arah desain "buku latihan + stempel". Tidak ada maskot robot, gelembung chat, atau animasi dekoratif.
- Panel disusun sebagai lembar kerja: pengaturan di atas, prompt di tengah, hasil AI di bawah.
- Satu fokus utama per langkah: isi pengaturan, salin prompt, periksa hasil.
- Peringatan "AI bisa salah. Periksa kunci jawaban sebelum menyimpan." tampil sebelum tombol simpan.
- Tombol minimal 44 px, fokus keyboard terlihat, label terlihat, dan error memakai `role="alert"`.
- Harus nyaman di 320 px. Prompt panjang memakai textarea dengan scroll sendiri.
- Status yang dibutuhkan:
  - kosong: belum ada prompt,
  - siap: prompt berhasil dibuat,
  - menyalin: "Prompt disalin.",
  - memeriksa: "Memeriksa hasil...",
  - berhasil: pratinjau dan tombol simpan,
  - gagal: pesan error yang bisa diperbaiki.
- Gerak hanya untuk perpindahan panel dan kemunculan pratinjau. Hormati `prefers-reduced-motion`.

## 12. Kriteria penerimaan

- Menu guru menampilkan tombol "Buat soal dengan AI".
- Topik kosong menampilkan error dan tidak membuat prompt.
- Jumlah soal di luar 1 sampai 20 ditolak.
- Tanpa jenis soal, prompt tidak dibuat.
- Prompt memuat topik, jenjang, jumlah, jenis, kesulitan, bahasa, skema JSON, dan aturan kunci.
- Tombol salin menyalin prompt dan menampilkan konfirmasi.
- JSON valid menampilkan pratinjau dengan jumlah soal yang benar.
- JSON di dalam satu blok kode markdown tetap diterima.
- JSON rusak menampilkan error dan tidak mengubah data.
- Kunci pilihan ganda di luar rentang ditolak dengan nomor soal.
- Paket tanpa soal atau tanpa judul ditolak.
- Simpan menambah satu paket, menyimpan ke localStorage, dan membuka editor.
- Setelah reload, paket hasil AI masih ada.
- Batal tidak mengubah data.
- Tidak ada error konsol.
- Alur bisa diselesaikan dengan keyboard.
- Tampilan tidak meluber di 320 px.
- Fitur impor dan ekspor lama tetap berjalan.
- Self-test bertambah untuk pembuat prompt, pembersih blok kode, dan validasi hasil AI.

## 13. Rencana uji

Uji manual:

1. Buka menu guru, isi topik, pilih semua jenis soal, buat prompt, salin.
2. Tempel prompt ke alat AI, salin hasilnya.
3. Tempel hasil ke aplikasi, periksa pratinjau, simpan, lalu edit satu soal.
4. Ulangi dengan JSON yang dibungkus blok kode.
5. Ulangi dengan JSON rusak, pilihan ganda tanpa kunci, dan boolean sebagai teks.
6. Ulangi di 320 px dan dengan keyboard saja.
7. Reload untuk memastikan paket tersimpan.
8. Jalankan `?selftest=1` dan pastikan semua lulus.

Uji otomatis:

- `buildPrompt` menghasilkan teks yang memuat semua isian.
- Pembersih blok kode menerima `json` dan teks biasa.
- Validator menolak JSON rusak, jumlah soal 0, dan kunci di luar rentang.
- Validator menerima satu paket valid.
- Penyimpanan tidak mengubah paket lain.

## 14. Metrik

Tidak ada telemetri. Pengukuran dilakukan manual saat uji coba dengan beberapa guru:

- Waktu dari membuka fitur sampai paket selesai disimpan.
- Jumlah percobaan validasi sebelum berhasil.
- Jumlah soal yang diubah atau dihapus setelah pratinjau.
- Pendapat guru apakah hasilnya layak dipakai.

Tidak ada target angka sebelum ada data awal. Jangan menampilkan klaim penghematan waktu di aplikasi.

## 15. Rilis bertahap

Versi 1, tanpa server:

- Prompt builder.
- Tempel hasil AI.
- Validasi dan pratinjau.
- Simpan ke paket baru.

Versi 2, opsional:

- Tambah ke paket yang sudah ada.
- Prompt yang bisa diedit.
- Beberapa paket dalam satu hasil.

Versi 3, hanya kalau ada kebutuhan nyata:

- API langsung lewat proxy sekolah.
- Membuat soal dari materi yang diunggah.
- Bantuan koreksi esai dengan persetujuan guru.

## 16. Pertanyaan terbuka

- Alat AI apa yang paling sering dipakai guru?
- Apakah guru lebih nyaman memakai satu paket per generate atau banyak paket sekaligus?
- Perlukah label "dibuat dengan bantuan AI" pada paket?
- Perlukah tombol "Buat ulang" tanpa menyalin prompt lagi?
- Apakah jenjang perlu pilihan tetap atau cukup teks bebas?
- Apakah perlu bahasa selain Indonesia pada versi pertama?

## 17. Lampiran: contoh prompt

Prompt dibuat dari isian guru. Contoh kerangka:

```text
Kamu membantu guru membuat soal latihan untuk murid.

Ketentuan:
- Topik: {{topik}}
- Jenjang atau kelas: {{jenjang}}
- Jumlah soal: {{jumlah}}
- Jenis soal yang dipakai: {{jenis}}
- Tingkat kesulitan: {{kesulitan}}
- Bahasa: {{bahasa}}
- Catatan tambahan: {{catatan}}

Kembalikan HANYA satu objek JSON, tanpa penjelasan, tanpa markdown, dan tanpa komentar.
Bentuk JSON:

{
  "title": "Judul paket yang singkat",
  "questions": [
    {
      "type": "mc",
      "text": "Pertanyaan pilihan ganda",
      "options": ["Pilihan A", "Pilihan B", "Pilihan C", "Pilihan D"],
      "answer": 2,
      "explanation": "Pembahasan singkat"
    }
  ]
}

Aturan:
1. Hanya gunakan jenis soal yang diminta.
2. Pilihan ganda memakai 2 sampai 6 pilihan. answer adalah nomor pilihan mulai dari 0.
3. Benar atau salah memakai answer true atau false, bukan teks.
4. Isian singkat memakai answer berupa teks. Alternatif dipisah tanda |.
5. Esai tidak memakai answer.
6. Jangan membuat id.
7. Jangan memakai nama murid atau data pribadi.
8. Sesuaikan bahasa dan tingkat kesulitan dengan ketentuan.
9. Buat pembahasan singkat dan jelas.
```

Aplikasi mengisi bagian dalam kurung kurawal. Kalau guru memilih lebih dari satu jenis soal, prompt menambahkan contoh singkat untuk setiap jenis yang dipilih.

## 18. Di luar cakupan

- CSV atau Excel.
- Akun dan sinkronisasi antarperangkat.
- Berbagi paket lewat tautan.
- Bank soal pusat.
- Deteksi plagiarisme.
- Jaminan faktual dari AI.
- Penilaian esai otomatis tanpa guru.
