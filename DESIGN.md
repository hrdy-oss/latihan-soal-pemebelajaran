# Arah Desain

## Identitas

Misi antariksa untuk kelas. Halaman terasa seperti papan misi dan lembar soal yang dibawa astronot muda: langit malam yang tenang, kartu soal berwarna kertas, satu aksen jingga hangat, dan lingkaran orbit sebagai tanda misi.

Cocok untuk murid sekolah dasar sampai menengah, dipakai di HP, tablet, atau komputer sekolah. Nadanya ramah dan mengajak, bukan kekanak-kanakan dan bukan korporat.

Reading this as: aplikasi latihan soal untuk murid sekolah, dalam bahasa visual misi antariksa yang tenang dan ramah, dial ENERGY 2 / RHYTHM 2 / MOTION 2.

## Dial

- **ENERGY 2**: sambutan jelas lewat satu kartu murid berwarna jingga dan satu kartu guru berwarna kertas. Tidak ada dekorasi yang bersaing dengan pilihan peran.
- **RHYTHM 2**: pola halaman konsisten, dengan jeda berbeda di halaman hasil dan menu guru.
- **MOTION 2**: gerak singkat untuk memindahkan perhatian saat soal berganti dan saat stempel hasil muncul. Tidak ada gerak berulang.

## Palet

| Token | Nilai | Alasan |
|---|---|---|
| `--space-950` | `#070B1C` | Langit malam sebagai latar. Gelapnya menahan silau dan membuat planet serta kartu soal menonjol. |
| `--space-text` | `#F7F3E8` | Teks utama di langit, putih hangat seperti cahaya bintang. |
| `--space-muted` | `#C3CCE6` | Teks pendukung di langit, tetap lolos kontras AA. |
| `--surface` | `#FFFCF4` | Kartu soal dan panel, seperti kertas misi yang dibawa astronot. |
| `--ink` | `#1E2A26` | Teks di atas kertas, hitam kehijauan seperti tinta. |
| `--ink-muted` | `#58635E` | Teks pendukung di atas kertas, tetap lolos kontras AA. |
| `--green` | `#2F5D50` | Teal Bumi untuk tombol sekunder, fokus, dan jawaban benar. |
| `--orange` | `#F08A3C` | Satu aksen hangat untuk aksi utama dan planet cincin. |
| `--orange-deep` | `#E07A2F` | Keadaan hover aksi utama. |
| `--mint` | `#9BD9C6` | Teal terang untuk stempel hasil yang bagus. |
| `--yellow` | `#F7C948` | Stabilo bintang untuk sorotan teks, kunci jawaban, dan progres. |
| `--success` | `#2D7A4C` | Tanda jawaban benar di atas kertas. |
| `--danger` | `#B23B32` | Tanda jawaban salah dan hapus. |
| `--line` | `#DCD3BF` | Garis tipis seperti tepi kertas. |
| `--line-strong` | `#94876B` | Garis input dan tombol berbingkai. Rasio 3,45:1 di atas kertas, cukup untuk batas kontrol. |

Inti palet: langit gelap, kertas terang, teal Bumi. Jingga dan kuning adalah satu keluarga aksen hangat untuk aksi dan sorotan. Merah hanya untuk kesalahan, bukan warna merek.

## Tipografi

`"Trebuchet MS", "Segoe UI", system-ui, sans-serif`

Trebuchet MS terasa ramah, sudah terpasang di banyak perangkat, dan tidak perlu diunduh. Judul memakai `clamp()` agar tetap besar di HP tanpa meluber. Tidak ada font monospace atau label huruf besar berjarak lebar karena tidak ada bagian produk yang meniru terminal.

## Bentuk dan ruang

- Radius 8 sampai 14 px, seperti potongan kertas dan panel misi, bukan pil.
- Bayangan hanya pada kartu utama, dua kartu peran, dan dialog, sebagai penanda elevasi. Baris daftar memakai garis, bukan bayangan.
- Lingkaran orbit dan planet adalah motif identitas: satu patch misi di beranda, bukan hiasan di setiap bagian.
- Satu titik fokus per layar: pilihan peran di beranda, satu soal di kuis, stempel hasil di halaman hasil.

## Motif dan alasan teknik

- **Bintang statis**: tekstur bintang menandai tema luar angkasa tanpa animasi berulang. Tidak ada gerak lebih dari 5 detik.
- **Gradien langit**: tiga cahaya lembut di latar memberi kedalaman dan arah pandang, bukan gradien biru ke ungu sebagai default. Jingga di kiri atas seperti matahari, teal di kanan atas seperti planet, biru tua di bawah sebagai kedalaman.
- **Ilustrasi**: astronaut garis, planet cincin, dan planet biru berasal dari aset yang sudah ada di repo (Openclipart, CC0). Astronaut dipakai sebagai patch misi, bukan maskot yang berbicara. Planet cincin dipakai ulang sebagai ikon merek dan penanda hasil, bukan ikon fitur.
- **Stabilo**: kuning dipakai untuk satu hal, yaitu menyorot bagian teks yang penting dan mengisi pilihan jawaban. Tidak dipakai di setiap tombol.
- **Stempel**: bingkai ganda dan sedikit putaran meniru cap misi. Gerak masuk 260 ms, lalu berhenti.

## Gerak

| Momen | Gerak | Tujuan |
|---|---|---|
| Memilih jawaban | Stabilo kuning terisi dari kiri ke kanan, 140 ms | Menegaskan pilihan sebelum lanjut. |
| Ganti soal | Soal lama keluar 120 ms, soal baru masuk 160 ms | Menjaga arah maju atau mundur. |
| Hasil sempurna | Garis stabilo tumbuh di bawah skor, 320 ms | Merayakan tanpa confetti dan tanpa menurunkan kontras teks. |
| Hasil perlu latihan | Baris pembahasan muncul berurutan 40 ms | Mengarahkan mata ke satu soal pada satu waktu. |
| Stempel hasil | Stempel muncul dengan sedikit putaran, 260 ms | Meniru cap misi di lembar soal. |

Semua gerak berhenti bila `prefers-reduced-motion: reduce` aktif. Tidak ada gerak berulang, suara, atau animasi lebih dari 5 detik.

## Tema

Halaman gelap karena tema luar angkasa, tetapi kartu soal tetap terang seperti kertas misi. Teks soal tidak pernah diletakkan langsung di atas gradien. Tidak ada tombol tema karena tidak ada permintaan mode terang dan identitas langit malam adalah bagian dari arah ini. Kontras teks di langit dan di kertas sudah diperiksa.

## Yang sengaja tidak dipakai

Confetti, suara, ikon dekoratif di setiap kartu, gradien ungu neon, cahaya berkedip, planet yang melayang terus-menerus, statistik tanpa sumber, dan testimoni rekaan. Semuanya tidak membantu murid menjawab soal.
