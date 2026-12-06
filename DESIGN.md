# Arah Desain

## Identitas

Misi antariksa untuk kelas dengan suasana stasiun luar angkasa futuristik. Halaman terasa seperti peta perjalanan astronot muda: langit violet gelap, panel kaca tipis, jalur misi, lencana, dan satu aksen cyan yang menandai kemajuan.

Cocok untuk murid sekolah dasar sampai menengah, dipakai di HP, tablet, atau komputer sekolah. Nadanya mengajak menjelajah, bukan kekanak-kanakan dan bukan korporat.

Reading this as: aplikasi latihan soal gamifikasi untuk murid sekolah, dalam bahasa visual misi antariksa futuristik dari PRD, dial ENERGY 3 / RHYTHM 2 / MOTION 2.

## Dial

- **ENERGY 3**: beranda murid langsung menampilkan level, XP, target harian, dan misi berikutnya. Peta misi dan lencana punya fokus sendiri, bukan sekadar daftar.
- **RHYTHM 2**: pola panel konsisten untuk dashboard, peta misi, lencana, dan profil. Halaman hasil dan kuis tetap punya komposisi berbeda karena tugasnya berbeda.
- **MOTION 2**: gerak singkat untuk perpindahan soal, stempel hasil, dan pengisian meter. Tidak ada gerak berulang, parallax terus-menerus, atau animasi lebih dari 5 detik.

## Palet

| Token | Nilai | Alasan |
|---|---|---|
| `--space-950` | `#07051A` | Langit malam violet sebagai latar. Gelapnya menahan silau dan membuat panel serta ilustrasi menonjol. |
| `--space-text` | `#F7F2FF` | Teks utama di langit, putih kevioletan seperti cahaya bintang. |
| `--space-muted` | `#C9C2E6` | Teks pendukung di langit, tetap lolos kontras AA. |
| `--surface` | `#FBF8FF` | Kartu soal dan form, seperti kertas misi berwarna lilac muda. |
| `--surface-soft` | `#F3EDFF` | Keadaan hover dan latar pilihan jawaban. |
| `--ink` | `#1A1430` | Teks di atas kertas, hitam kevioletan seperti tinta. |
| `--ink-muted` | `#5B5378` | Teks pendukung di atas kertas, tetap lolos kontras AA. |
| `--violet` | `#7C3AED` | Warna inti merek untuk aksi utama, level, dan progres. |
| `--violet-deep` | `#6D28D9` | Keadaan hover dan kedalaman gradien ungu. |
| `--pink` | `#F472B6` | Aksen hangat untuk lencana, penanda, dan sorotan. |
| `--cyan` | `#22D3EE` | Aksen kemajuan untuk status sempurna dan ujung meter. |
| `--focus` | `#F0ABFC` | Cincin fokus di latar gelap. |
| `--focus-ink` | `#6D4AE6` | Cincin fokus di atas kertas terang. |
| `--success` | `#0E7490` | Tanda jawaban benar di atas kertas, tetap terbaca tanpa mengandalkan warna saja. |
| `--danger` | `#B4235A` | Tanda jawaban salah dan hapus. |
| `--line` | `#DCD2F2` | Garis tipis seperti tepi kertas lilac. |
| `--line-strong` | `#8C7BB8` | Garis input dan tombol berbingkai. |

Inti palet: violet gelap, violet terang, dan pink. Cyan hanya aksen kemajuan. Ini mengikuti arahan PRD yang dipilih pemilik produk, meskipun arah ini bertabrakan dengan larangan gradien ungu neon dan glow di versi desain sebelumnya.

## Tipografi

`"Trebuchet MS", "Segoe UI", system-ui, sans-serif`

Trebuchet MS terasa ramah, sudah terpasang di banyak perangkat, dan tidak perlu diunduh. Font baru dari PRD belum tersedia. Saat aset font WOFF2 diberikan, ganti token ini tanpa mengubah struktur halaman.

## Bentuk dan ruang

- Radius 8 sampai 14 px untuk kertas, 16 sampai 22 px untuk panel dashboard dan peta misi. Tidak semua elemen dibuat pil.
- Bayangan hanya pada kartu soal, kartu peran, level card, dan dialog. Panel dashboard memakai garis, bukan bayangan.
- Liquid Glass dipakai pada navigasi murid dan level card saja. Panel lain memakai permukaan translusen tanpa blur agar teks dan performa tetap aman.
- Glow dipakai pada level card dan cincin fokus. Tidak pada semua tombol, lencana, dan border sekaligus.
- Satu titik fokus per layar: pilihan peran di beranda, level card di dashboard, satu soal di kuis, stempel hasil di halaman hasil.

## Motif dan alasan teknik

- **Bintang statis**: tekstur bintang menandai tema luar angkasa tanpa animasi berulang.
- **Gradien langit**: cahaya violet, pink, dan cyan di latar memberi kedalaman dan arah pandang. Gradien ini identitas dari PRD, bukan default biru ke ungu tanpa alasan.
- **Gradien level**: membedakan kemajuan pemain dari panel biasa. Isinya tetap teks terang dengan kontras cukup.
- **Ilustrasi**: astronaut garis, planet cincin, dan planet biru berasal dari aset repo (Openclipart, CC0). Ilustrasi 3D dari PRD belum tersedia, jadi tidak ada aset 3D rekaan yang dipasang. Slot aset menunggu file dari pemilik produk.
- **Cyan**: hanya untuk status sempurna, ujung meter, dan penanda progres. Bukan warna semua tombol.
- **Stempel**: bingkai ganda dan sedikit putaran meniru cap misi. Gerak masuk 260 ms, lalu berhenti.

## Gerak

| Momen | Gerak | Tujuan |
|---|---|---|
| Memilih jawaban | Latar violet memudar dari kiri ke kanan, 140 ms | Menegaskan pilihan sebelum lanjut. |
| Ganti soal | Soal lama keluar 120 ms, soal baru masuk 160 ms | Menjaga arah maju atau mundur. |
| Hasil sempurna | Garis sorot tumbuh di bawah skor, 320 ms | Merayakan tanpa confetti dan tanpa menurunkan kontras teks. |
| Hasil perlu latihan | Baris pembahasan muncul berurutan 40 ms | Mengarahkan mata ke satu soal pada satu waktu. |
| Stempel hasil | Stempel muncul dengan sedikit putaran, 260 ms | Meniru cap misi di lembar soal. |
| Meter XP | Lebar meter berubah 300 ms saat data dirender | Menunjukkan kemajuan tanpa gerak berulang. |

Semua gerak berhenti bila `prefers-reduced-motion: reduce` aktif. Tidak ada gerak berulang, suara, atau animasi lebih dari 5 detik.

## Tema

Halaman gelap karena tema luar angkasa dan permintaan PRD. Kartu soal, form, dan pembahasan tetap terang seperti kertas misi agar teks panjang nyaman dibaca. Teks soal tidak diletakkan langsung di atas gradien. Tidak ada tombol tema karena PRD tidak meminta mode terang dan identitas langit malam adalah bagian dari arah ini.

## Yang sengaja tidak dipakai

Confetti, suara, ikon dekoratif di setiap kartu, glow di semua komponen, parallax terus-menerus, statistik tanpa sumber, dan testimoni rekaan. Semuanya tidak membantu murid menjawab soal.

## Catatan gamification

- XP, level, streak, target harian, dan lencana dihitung dari hasil kuis yang benar-benar diselesaikan.
- XP jawaban hanya diberikan untuk perbaikan skor terbaik. Mengulang dengan skor yang sama tidak menambah XP.
- Bonus menyelesaikan misi, bonus misi sempurna, dan hadiah lencana hanya diberikan sekali per paket atau per lencana.
- Riwayat lama tidak bisa dibuat mundur karena fitur ini baru dipasang. Angka mulai dari misi pertama setelah pembaruan.
