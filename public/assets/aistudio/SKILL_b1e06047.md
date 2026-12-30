---
name: galeri-pid
description: Wajib dipakai untuk semua pekerjaan pada Galeri Media Pembelajaran PID (slide, game, kuis, Hall of Fame, editor, gaya visual, perbaikan bug), walaupun permintaannya kecil.
---
# Membangun Galeri Media PID

## Urutan acuan
1. `SPEC.md`: fitur, skor, skema data. Selalu menang jika bertentangan.
2. Skill ini: cara membangun.
3. `references/referensi-bentuk.html`: rupa dan proporsi layar. Tiru tampilannya, jangan salin kodenya (data ditanam dan font daring hanya untuk contoh).

## Alur kerja tiap tahap
1. Baca SPEC.md. Sebut tahap dan file yang akan diubah.
2. Tanyakan hal yang belum diatur. Jangan menebak.
3. Logika murni dan tesnya dulu, baru tampilan.
4. Jalankan `npm run build`, tes, dan `tsc --noEmit`.
5. Lapor per butir: LULUS / GAGAL / BELUM DIUJI, beserta cara mengujinya.

## Struktur
    src/tokens.css        satu-satunya sumber warna, huruf, jarak
    src/ui/               Tombol, Kartu, Dialog, BarTim, Timer
    src/slides/           satu komponen per tipe slide, didaftarkan di registry
    src/games/logic/      fungsi murni: skor, streak, giliran, seri (ada tes)
    src/games/views/      PG, Jodohkan, SusunLinimasa, Podium
    src/data/             tipe, validasi, IndexedDB, impor Excel
    src/audio/sfx.ts      semua suara Web Audio

Font dari `@fontsource/baloo-2` dan `@fontsource/atkinson-hyperlegible`.

## Token
    materi: latar #FAFBFD, permukaan #FFF, teks #14213D, aksen #C94434
    arena:  latar #191C4A, permukaan #262A66, teks #FFF, aksen #F2B705
    benar #12805C ✓ | salah #C62F3D ✕
    tim: #1D6FD8 ● | #B85A00 ▲ | #7B3FB5 ■ | #08767A ★
    huruf: 112 / 72 / 48 / 40 / 32 (minimum)
    jarak: 8 16 24 32 48 64 96 128 ; radius: kartu 24, tombol 16
    kanvas 1920x1080, margin 72 atas-bawah dan 96 kiri-kanan

## Standar premium
- Arena: sorot cahaya dari atas, pola titik halus, ubin jawaban dengan lencana huruf, timer berbentuk cincin.
- Materi: pita aksen di tepi atas, satu ilustrasi besar per slide bila ada, bayangan lembut dan lebar.
- Podium: emas, perak, perunggu, naik bergiliran, lalu konfeti.
- Dilarang: kotak abu-abu pengganti gambar, emoji sebagai ikon (kecuali api streak), bayangan keras seragam.

## Mesin giliran
    umumkan -> menjawab -> terkunci -> buka -> berikutnya
                               |-> (PG salah/habis) rebut -> buka
Simpan sebagai satu `state` eksplisit (reducer), bukan banyak boolean. Sentuhan di luar `menjawab` atau `rebut` diabaikan. Sebelum `buka`, kunci jawaban tidak tampil. Timer memakai selisih waktu nyata dan berhenti saat jeda.

## Jebakan yang harus dicek
- Audio baru boleh bunyi setelah sentuhan pertama: aktifkan AudioContext di tombol Tayangkan.
- Seret di layar sentuh: pakai Pointer Events dan `touch-action: none`; selalu sediakan ketuk-lalu-ketuk.
- Skala kanvas dengan satu transform; hitung ulang saat ukuran layar berubah.
- Bersihkan timer dan suara saat pindah slide.
- IndexedDB bisa gagal: tampilkan pesan dan tawarkan ekspor.
