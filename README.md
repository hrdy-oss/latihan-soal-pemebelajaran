# Latihan Soal

Aplikasi latihan soal untuk murid dan guru. Aplikasi statis tanpa server, tanpa build, dan tanpa internet.

## Cara membuka

Buka `index.html` langsung di browser. Pastikan folder `css` dan `js` ikut tersalin. Bisa juga lewat server statis sederhana:

```sh
python3 -m http.server 8000
```

Lalu buka `http://localhost:8000/index.html`.

## Murid

Isi nama, lalu buka dashboard. Dari sana murid bisa melihat level, XP, streak, target harian, peta misi, lencana, progress, dan profil. Satu soal tampil per layar. Skor, XP, dan pembahasan muncul di akhir. Jawaban esai tidak dinilai otomatis dan ditandai "Perlu dikoreksi guru".

Aturan XP:

- Jawaban benar yang baru memperbaiki skor terbaik memberi 10 XP. Mengulang dengan skor yang sama tidak menambah XP.
- Menyelesaikan paket pertama kali memberi 50 XP.
- Misi sempurna pertama kali memberi 30 XP.
- Setiap lencana memberi XP satu kali. Besaran reward ada di `GAME` pada `js/app.js`.

Level memakai ambang XP berikut: Space Cadet 0, Junior Explorer 100, Star Navigator 250, Galaxy Adventurer 500, Cosmic Master 1000. Target XP harian bisa diubah di halaman profil. Streak bertambah saat murid menyelesaikan misi pada hari berturut-turut. Semua angka berasal dari hasil kuis yang benar-benar diselesaikan di browser ini.

## Guru

1. Pilih "Saya guru".
2. Masukkan PIN.
3. Buat paket, tambah soal, ubah, atau hapus.

PIN diatur di dalam `js/app.js` pada baris:

```js
const TEACHER_PIN = '...';
```

Ganti nilai di antara tanda kutip. PIN ini hanya penghalang di kelas. Siapa pun yang membuka source code bisa melihatnya, jadi jangan pakai untuk data rahasia.

## Simpan dan cadangan

Data paket dan soal tersimpan di `localStorage` browser dengan kunci `latihansoal.v1`. Progres murid memakai kunci terpisah, `latihansoal.progress.v1`, di browser dan perangkat yang sama. Ekspor dan impor saat ini hanya mencakup paket soal, bukan progres murid.

- **Ekspor** mengunduh semua paket sebagai file JSON, termasuk gambar soal.
- **Impor** mengganti seluruh data setelah validasi dan konfirmasi. Ekspor dulu sebelum impor.

Gambar soal ikut memakai kuota `localStorage` yang biasanya sekitar 5 MB. Aplikasi mengecilkan gambar yang diunggah, tetapi tetap simpan cadangan secara berkala bila satu paket punya banyak gambar.

## Format impor

Impor memakai file JSON, bukan CSV atau Excel. Cara paling mudah: buat soal di menu guru, klik **Ekspor data**, ubah file hasil ekspor, lalu impor kembali.

Contoh file lengkap dengan empat jenis soal:

```json
{
  "version": 1,
  "packages": [
    {
      "id": "paket-matematika",
      "title": "Matematika Dasar",
      "questions": [
        {
          "id": "soal-1",
          "type": "mc",
          "text": "Berapa hasil 7 + 5?",
          "options": ["10", "11", "12", "13"],
          "answer": 2,
          "explanation": "7 + 5 = 12."
        },
        {
          "id": "soal-2",
          "type": "tf",
          "text": "Air membeku pada suhu 0 derajat Celsius.",
          "answer": true,
          "explanation": "Pada tekanan normal, air membeku pada 0 derajat Celsius."
        },
        {
          "id": "soal-3",
          "type": "short",
          "text": "Hewan yang dikenal sebagai raja hutan adalah ...",
          "answer": "singa|leo",
          "explanation": "Singa sering dijuluki raja hutan."
        },
        {
          "id": "soal-4",
          "type": "essay",
          "text": "Ceritakan satu hal yang kamu pelajari hari ini.",
          "explanation": ""
        }
      ]
    }
  ]
}
```

Aturan tiap bagian:

- `id` boleh dihilangkan. Aplikasi membuat id baru bila kosong atau ganda.
- `type` harus `mc`, `tf`, `short`, atau `essay`.
- `mc`: `options` berisi 2 sampai 6 pilihan. `answer` adalah nomor pilihan, dimulai dari 0. Contoh `2` berarti pilihan ketiga.
- `tf`: `answer` berisi `true` atau `false` tanpa tanda kutip.
- `short`: `answer` berisi kunci. Beberapa alternatif dipisah tanda `|`, misalnya `"7|tujuh"`.
- `essay`: tidak perlu `answer`.
- `explanation` boleh diisi atau dihilangkan.
- `image` boleh diisi atau dihilangkan. Paling mudah lewat tombol **Gambar soal** di menu guru. Formatnya:

```json
"image": {
  "src": "data:image/webp;base64,<isi base64 gambar>",
  "alt": "Diagram segitiga siku-siku",
  "width": 1000,
  "height": 700
}
```

`src` hanya menerima gambar PNG, JPEG, atau WebP dalam bentuk data URL. `alt` wajib diisi sebagai deskripsi untuk pembaca layar. `width` dan `height` wajib berupa angka piksel asli gambar. Impor akan menolak gambar yang tidak memenuhi aturan ini.

Simpan file dengan akhiran `.json`, lalu buka **Saya guru**, masukkan PIN, klik **Impor data**, pilih file, dan setujui konfirmasi. File yang tidak sesuai akan ditolak dengan pesan kesalahan.

## Uji mandiri

Buka `index.html?selftest=1`. Hasil uji tampil di bagian atas halaman.

## Berkas

- `index.html`: struktur halaman.
- `css/style.css`: seluruh tampilan.
- `js/app.js`: seluruh logika aplikasi.
- `DESIGN.md`: arah desain, token, dan aturan gerak.
- `PRD-AI-SOAL.md`: rencana fitur buat soal dengan bantuan AI.
