---
name: galeri-pid
description: Wajib dipakai untuk semua pekerjaan pada Galeri Media Pembelajaran PID (slide, game, kuis, Hall of Fame, editor, gaya visual, perbaikan bug), walaupun permintaannya kecil.
---
# Membangun Galeri Media PID

## Urutan acuan
1. `SPEC.md`: fitur, skor, skema data. Selalu menang jika bertentangan.
2. Skill ini (`SKILL.md`): cara membangun.
3. `references/referensi-bentuk.html`: khusus untuk rupa, warna, dan proporsi layar PID 1920x1080. Tiru tampilannya, jangan salin kodenya (data ditanam dan font daring hanya untuk contoh).
4. `references/pertemuan2-macam-norma-v3.html`: khusus sebagai acuan **alur pedagogis, mekanik interaksi, dan efek umpan balik (juice)**, tunduk penuh pada kontrak visual PID di `SPEC.md`:
   - **Yang diambil:** ritme alur belajar Kurikulum Merdeka (Cover → TP → Materi/Eksplorasi → Analisis Kasus → Game → Review Kartu Kilat → Refleksi), mekanik Game Sortir (ketuk kartu → kolom kategori + animasi kartu terbang `flyOut`), pertanyaan pemantik diskusi sebelum soal, Timer Diskusi berindikator warna, Kartu Kilat 3D flip (`rotateY`), *popup* skor melayang (`+poin`), cincin progres skor, dan konfeti.
   - **Yang DILARANG ditiru:** tata letak web sempit 860px dengan gulir vertikal, teks kecil < 32px, kotak ketik `<textarea>`, Google Fonts daring, `alert()`, `backdrop-filter` berat, skor 1 kelompok tunggal, dan auto-pindah pembahasan 2,1 detik (perpindahan pembahasan tetap manual oleh guru).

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
    tim: #1D6FD8 ● | #B85A00 ▲ | #7B3FB5 ■ | #08767A ★ | #A8246B ◆ | #4A5568 ⬟
    huruf: 112 / 72 / 48 / 40 / 32 (minimum)
    jarak: 8 16 24 32 48 64 96 128 ; radius: kartu/opsi 24, tombol 16
    kanvas 1920x1080, margin 72 atas-bawah dan 96 kiri-kanan

## Standar premium
- Arena: sorot cahaya dari atas, pola titik halus, ubin jawaban dengan lencana huruf, timer berbentuk cincin.
- Materi: pita aksen di tepi atas (16 px), garis judul (8 px), satu ilustrasi besar per slide bila ada, bayangan lembut dan lebar.
- Podium: emas, perak, perunggu, naik bergiliran, lalu konfeti.
- Gaya tactile (Duolingo Design): tombol interaktif wajib memakai tepi bawah tebal 8 px yang turun saat ditekan (`transform: translateY(4px)`) sebagai pengganti umpan balik fisik di layar PID; ilustrasi memakai gaya vektor geometris datar dengan kontras tinggi.
- Struktur HUD & State (Game UI Database): pada Mode Arena, pisahkan HUD status (tim, timer, skor, serta kontrol guru: Jeda, Suara, Batalkan) di pita atas agar dua pertiga bawah layar 100% bersih untuk soal dan tombol jawaban siswa.
- 5 state tombol tegas: bedakan visual secara kontras untuk kondisi (1) aktif, (2) ditekan/terkunci, (3) benar (`#12805C` + ikon centang), (4) salah (`#C62F3D` + ikon silang + redup), dan (5) nonaktif (sangat redup saat fase Rebut).
- Performa PID: hindari `backdrop-filter` berlapis, glow neon berat, atau partikel berlebihan; animasikan hanya `transform` dan `opacity`.
- Verifikasi batas aman kanvas: setiap pemeriksaan visual wajib memastikan koordinat `bottom` elemen terbawah `<= 1008px` pada kanvas `1920x1080` (margin bawah utuh 72 px), bukan hanya mengecek scrollbar.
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

## Kontrak Desain UI Anti-Padat (Galeri, Manajemen & Overlay)
Wajib dipatuhi pada seluruh layar Galeri, overlay manajemen dek, dan dialog agar tetap tenang, fokus, dan mudah dipindai guru dalam 1 detik di layar PID:

1. **Batas Aksi per Kartu (*Progressive Disclosure*):**
   - Permukaan kartu dek hanya boleh menampilkan maksimal **1 tombol primer** (`Mulai Belajar`), maksimal **1 tombol sekunder tenang** (`Arena`, hanya tampil jika dek memiliki minimal satu slide `kuis_pg`, `jodohkan`, atau `susun_linimasa`), dan **1 tombol ikon `⋯`** di pojok kanan atas kartu.
   - Seluruh aksi manajemen (**Info & Ubah Dek**, **Duplikat**, **Ekspor JSON**, **Hapus**) wajib berada di dalam menu *popover* `⋯`. **Dilarang** memajang deretan tombol aksi manajemen di muka kartu.
2. **Batas Informasi per Kartu (Maksimal 3 Lapisan Teks, Nol Hujan Badge):**
   - **Lapis 1:** 1 baris konteks tenang tanpa kotak warna (`Mapel · Kelas · Pertemuan`).
   - **Lapis 2:** Judul dek yang dominan dan mudah terbaca (maksimal 2 baris).
   - **Lapis 3:** 1 baris ringkasan singkat (mis. `15 slide · Materi & Kuis`).
   - **Dilarang** menampilkan paragraf TP panjang atau deretan lebih dari 1 badge warna-warni di permukaan kartu (rincian TP dan daftar isi cukup tampil di modal *Info & Ubah Dek* dan pada Slide 1 saat tayang).
3. **Bilah Atas Tenang (Maksimal 3 Kelompok Elemen):**
   - **Kiri:** Nama aplikasi (**Galeri Media PID**).
   - **Tengah:** 1 kolom pencarian ringkas (`max-width: 360px`).
   - **Kanan:** tombol **`Impor JSON`** dan tombol teks tenang **`Uji PID`**.
   - **Filter adaptif:** Baris chip filter Mapel/Kelas **wajib disembunyikan otomatis** apabila seluruh dek di Galeri masih berasal dari `<= 1` mapel **dan** `<= 1` kelas.
4. **Budget Ruang Kosong & Hirarki Warna:**
   - Grid dek maksimal **3 kolom** pada layar `1920px` dan **2 kolom** pada layar `1366px`, dengan *padding* kartu minimal `28px`, jarak antar kartu (`gap`) minimal `28px`, dan margin kontainer sisi minimal `48px` (minimal 35% area layar berupa ruang kosong tenang).
   - Gunakan **hanya 1 warna aksen primer** untuk tombol aksi utama (`Mulai Belajar`); tombol lain (`Arena`, `Impor JSON`, `Uji PID`, `⋯`) memakai gaya netral/garis tipis agar fokus mata guru langsung tertuju dalam 1 detik.

