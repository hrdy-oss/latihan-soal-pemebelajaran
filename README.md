# Latihan Soal

Aplikasi latihan soal untuk murid dan guru. Aplikasi statis tanpa server, tanpa build, dan tanpa internet.

## Cara membuka

Buka `index.html` langsung di browser. Pastikan folder `css` dan `js` ikut tersalin. Bisa juga lewat server statis sederhana:

```sh
python3 -m http.server 8000
```

Lalu buka `http://localhost:8000/index.html`.

## Murid

Isi nama, pilih paket, kerjakan satu soal per layar. Skor dan pembahasan muncul di akhir. Jawaban esai tidak dinilai otomatis dan ditandai "Perlu dikoreksi guru".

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

Data tersimpan di `localStorage` browser dengan kunci `latihansoal.v1`, hanya di browser dan perangkat itu.

- **Ekspor** mengunduh semua paket sebagai file JSON.
- **Impor** mengganti seluruh data setelah validasi dan konfirmasi. Ekspor dulu sebelum impor.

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

Simpan file dengan akhiran `.json`, lalu buka **Saya guru**, masukkan PIN, klik **Impor data**, pilih file, dan setujui konfirmasi. File yang tidak sesuai akan ditolak dengan pesan kesalahan.

## Uji mandiri

Buka `index.html?selftest=1`. Hasil uji tampil di bagian atas halaman.

## Berkas

- `index.html`: struktur halaman.
- `css/style.css`: seluruh tampilan.
- `js/app.js`: seluruh logika aplikasi.
- `DESIGN.md`: arah desain, token, dan aturan gerak.
- `PRD-AI-SOAL.md`: rencana fitur buat soal dengan bantuan AI.
