# Arah Desain

## Identitas

Buku latihan sekolah dengan stempel guru. Kertas hangat, tinta hijau tua, dan satu warna stabilo kuning. Murid terasa seperti mengerjakan lembar soal, bukan memakai aplikasi perusahaan.

Cocok untuk murid sekolah dasar sampai menengah, dipakai di HP, tablet, atau komputer sekolah. Nadanya ramah dan tenang, tidak kekanak-kanakan.

## Dial

- **ENERGY 2**: sambutan jelas lewat dua pilihan peran besar, tanpa dekorasi berlebih.
- **RHYTHM 2**: satu pola halaman yang konsisten, dengan jeda berbeda di halaman hasil.
- **MOTION 2**: gerak singkat untuk memindahkan perhatian, bukan hiburan.

## Palet

| Token | Nilai | Alasan |
|---|---|---|
| `--paper` | `#F6F1E4` | Kertas buku latihan, mengurangi putih layar yang menyilaukan. |
| `--surface` | `#FFFCF4` | Kartu soal dan panel, sedikit lebih terang dari kertas. |
| `--ink` | `#1E2A26` | Teks utama, hitam kehijauan seperti tinta. |
| `--ink-muted` | `#58635E` | Teks pendukung, tetap lolos kontras AA. |
| `--green` | `#2F5D50` | Aksen utama untuk tombol dan fokus. |
| `--green-deep` | `#24473D` | Keadaan hover tombol utama. |
| `--yellow` | `#F5C242` | Satu aksen stabilo untuk pilihan dan skor. |
| `--success` | `#2D7A4C` | Tanda jawaban benar. |
| `--danger` | `#B23B32` | Tanda jawaban salah dan hapus. |
| `--line` | `#DCD3BF` | Garis tipis seperti garis buku. |

Empat warna inti: kertas, tinta, hijau, kuning. Merah hanya untuk kesalahan, bukan warna merek.

## Tipografi

`"Trebuchet MS", "Segoe UI", system-ui, sans-serif`

Trebuchet MS terasa ramah dan sudah terpasang di banyak perangkat, jadi tidak perlu mengunduh font. Ukuran judul memakai `clamp()` agar tetap besar di HP tanpa meluber.

## Bentuk dan ruang

- Radius kecil 8 sampai 12 px, seperti kartu dan potongan kertas, bukan pil.
- Bayangan hanya pada kartu utama dan dialog, sebagai penanda elevasi.
- Latar bergaris halus pada halaman hasil meniru kertas folio.
- Satu titik fokus per layar: dua peran di beranda, satu soal di kuis, satu stempel di hasil.

## Gerak

| Momen | Gerak | Tujuan |
|---|---|---|
| Memilih jawaban | Stabilo kuning terisi dari kiri ke kanan, 160 ms | Menegaskan pilihan sebelum lanjut. |
| Ganti soal | Soal lama keluar 120 ms, soal baru masuk 180 ms | Menjaga arah maju atau mundur. |
| Hasil sempurna | Sorotan stabilo menyapu teks skor sekali | Merayakan tanpa confetti. |
| Hasil perlu latihan | Baris pembahasan muncul berurutan 60 ms | Mengarahkan mata ke satu soal pada satu waktu. |
| Stempel hasil | Stempel muncul dengan sedikit putaran | Meniru cap guru di lembar soal. |

Semua gerak berhenti bila `prefers-reduced-motion: reduce` aktif. Tidak ada gerak berulang, suara, atau animasi lebih dari 5 detik.

## Tema

Hanya tema terang. Identitas kertas dan tinta tidak masuk akal dalam mode gelap, dan tidak ada permintaan mode gelap.

## Yang sengaja tidak dipakai

Maskot, ilustrasi, confetti, suara, ikon dekoratif, gradien warna, dan animasi latar. Semuanya tidak membantu murid menjawab soal.
