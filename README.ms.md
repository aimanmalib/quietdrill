<p align="center"><img src="brand/logo-512.png" width="112" height="112" alt="Logo Quiet Drill: seorang berjalan melalui pintu, dengan lampu kuning kecil di tepi bingkai"></p>

<h1 align="center">Quiet Drill</h1>

<p align="center"><b>Cuba dahulu sebelum latihan kebakaran. Tiga dail, semua bermula pada kosong, dan hanya kamu boleh menaikkannya.</b><br>
<a href="video/demo.mp4">▶︎ video demo, 88 s</a> · <a href="https://youtu.be/6aZ-_zeGKkU">di YouTube</a> · <a href="docs/VIDEO-TRANSCRIPT.md">transkrip (bahasa Inggeris)</a><br>
<a href="https://quietdrill.aimanmalib.com">▶︎ Laman hidup, tanpa daftar</a> · <a href="README.md">English</a><br>
Dibina di Malaysia oleh <a href="https://aimanmalib.com">Aiman Malib</a>, pelajar diploma yang bekerja seorang diri</p>

Dibina untuk **Hack4Service: AcessHack** (Disember 2026). README penuh, bukti dan panduan juri ditulis dalam bahasa
Inggeris: [README.md](README.md), [JUDGE.md](JUDGE.md), [docs/EVIDENCE.md](docs/EVIDENCE.md),
[docs/VIDEO-TRANSCRIPT.md](docs/VIDEO-TRANSCRIPT.md).

![Tiga skrin: halaman pertama pada iPhone, halaman yang sama dalam bahasa Melayu pada telefon selebar 320 px, dan tema warna Malap](docs/images/6-three-screens.png)

## Apa ini

Quiet Drill ialah laman web untuk pelajar autistik dan pelajar yang peka bunyi, kira-kira 8 hingga 18 tahun, mencuba
latihan kebakaran sekolah bersama orang dewasa yang mereka percayai. Latihan sebenar bising, mengejut dan sesak,
serentak. Di sini setiap satu ada dailnya sendiri: **Bunyi**, **Kejutan** dan **Orang ramai**. Ketiga-tiganya
bermula pada kosong. Laman tidak menaikkannya, dan pautan guru juga tidak boleh.

- Lapan langkah pendek, dari «Penggera berbunyi» hingga «Masuk semula hanya bila cikgu beritahu». **Berhenti**
  sentiasa ada di skrin.
- **Pelan saya**: satu halaman bercetak tentang apa yang membantu, bila mahu diberitahu dan dengan siapa berjalan.
  Halaman kedua boleh menunjukkan lapan langkah sebagai gambar. Laman tidak menyimpannya.
- **Untuk guru**: satu pautan (dan kod QR) dengan bunyi penggera sekolah, tempat berkumpul dan siapa yang mengetuai
  barisan. Tetapan itu dibawa di dalam pautan sendiri.

Tujuannya bukan memaksa sesiapa menahan bunyi yang lebih kuat. Tujuannya ialah tahu apa yang berlaku seterusnya, dan
ada suara dalam hal itu. Kekal pada kosong pun latihan yang lengkap.

![Halaman kedua yang dicetak, «The eight steps»: lapan gambar kecil sekolah, dari «The alarm starts.» di dalam kelas hingga «Go back in only when your teacher says so.» di tempat berkumpul, setiap satu dengan nombor dan satu baris pendek](docs/images/8-picture-steps.png)

## Cuba dalam satu minit

1. Tekan **Mula latihan** dengan semua dail pada kosong, kemudian tekan **Seterusnya** beberapa kali.
2. Tekan **Berhenti**, kemudian kembali ke dail.
3. Naikkan **Orang ramai** hingga habis dan lihat koridor.
4. Pilih kiraan 10 saat pada **Kejutan** dan tekan **Mula latihan**.
5. Bila penggera berbunyi, tekan **Berhenti**, kemudian buat pelan kamu dan buka pratonton cetak.

## Apa yang kami tahu, dan apa yang belum

![Kad «What we measured»: 0 pelanggaran kebolehcapaian dalam 160 semakan automatik (axe-core, WCAG 2.2 A dan AA); Lighthouse kebolehcapaian 100 pada keempat-empat halaman; 0 daripada 10,000 turutan butang yang dijana melepasi aras yang dipilih; 5 bunyi penggera dalam lingkungan 0.12 dB(A) antara satu sama lain (Chromium, Firefox dan WebKit); pelan dicetak pada tepat 1 halaman](docs/images/7-what-we-measured.png)

Pelajar autistik belum menguji laman ini, dan kami belum tahu sama ada latihan di skrin terbawa ke latihan sebenar.
Pembaca skrin diuji dengan simulasi dan sekali dengan Orca di Linux, belum oleh pengguna harian. Sebab itu setiap
pelan berakhir dengan langkah sebenar: jalan keluar sekali, pada hari yang tenang, bersama orang dewasa yang kamu
percayai.

## Privasi

Tiada akaun, tiada analitik dan tiada permintaan ke laman lain. Apa yang pelajar taip tidak disimpan atau dihantar.
Satu-satunya kuki ialah `lang` untuk bahasa.

## Jalankan

Node 22 atau lebih baharu: `npm ci`, `npm run build`, `npm run start`. Ujian: `npm test`, kemudian
`npx playwright install chromium webkit firefox` (sekali sahaja) dan `npm run e2e`.

## Lesen

MIT. Lihat [LICENSE](LICENSE).
