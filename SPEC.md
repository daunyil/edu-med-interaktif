# PRD & Kontrak Visual: Galeri Media Pembelajaran PID

Disusun untuk EMI RAMDANI, S.Pd · Draf 1 · 30 Desember 2026

## Ringkasan

Sebuah **mesin presentasi interaktif** untuk Papan Interaktif Digital (PID). Guru memilih pertemuan dari galeri, menayangkan materi dari awal sampai kesimpulan, lalu menutupnya (atau menyelinginya) dengan game dan kuis antartim.

**Masalah:** PowerPoint bisa menayangkan materi tetapi interaksinya terbatas, sedangkan template game yang kaku memaksa semua pelajaran ke alur yang sama.

**Prinsip produk:**

1. Urutan slide bebas, mengikuti struktur materi.
2. Satu layar, seluruh kelas. Siswa tidak perlu ponsel.
3. Guru non-teknis bisa membuat satu pertemuan tanpa menyentuh kode.
4. Berjalan tanpa internet.

**Pengguna:** guru (menyusun dan memandu), siswa (bermain dalam tim di depan kelas).

**Di luar cakupan versi 1:** akun dan server, perangkat siswa, percabangan alur, penilaian rapor.

## Ukuran keberhasilan

- Guru yang belum pernah mencoba bisa membuat satu pertemuan dalam 30 menit.
- Semua teks terbaca dari bangku paling belakang.
- Satu sesi 2 JP berjalan tanpa macet dan tanpa internet.
- Setiap tim mendapat jumlah giliran yang sama.

## Alur pengguna

**Galeri:** pilih mapel → kelas → bab → pertemuan. Tiap kartu pertemuan menampilkan judul, TP, jumlah slide, dan tombol **Tayangkan**.

**Saat mengajar:** layar awal menampilkan judul dan Tujuan Pembelajaran (`tp`) sebelum masuk ke slide materi → game atau kuis (pembahasan tampil pada fase `buka` Kuis PG) → podium → kesimpulan dan refleksi. Di bar atas setiap slide selalu tersedia navigasi konsisten (Daftar Slide/Home, `? Panduan`, Bisu, Kurangi Gerak, Layar Penuh) agar bebas jalan buntu. Guru bisa mundur, lompat slide, menjeda timer, membisukan suara, dan membatalkan nilai terakhir.

**Menyusun:** buat pertemuan → tempel teks atau impor Excel → atur urutan slide → pratinjau → simpan.

## Kebutuhan fitur

| Fitur | Isi | Prioritas |
| --- | --- | --- |
| Galeri | Filter mapel, kelas, bab; pencarian | Wajib |
| Pemutar slide | Geser atau tombol, bar atas konsisten (Daftar Slide/Home, `? Panduan`, Bisu, Kurangi Gerak, Layar Penuh) | Wajib |
| Slide materi | Judul (memuat TP di layar awal / tepat setelahnya), teks+gambar, gambar/video, linimasa, kesimpulan | Wajib |
| Tim | 2–6 tim, nama dan warna, acak giliran | Wajib |
| Kuis pilihan ganda | 2–4 opsi, timer, pembahasan wajib tampil di fase `buka` | Wajib |
| Kuis menjodohkan | 3–6 pasang, seret atau ketuk dua kali | Wajib |
| Susun linimasa | Urutkan kartu peristiwa | Wajib |
| Streak, SFX, podium | Lihat bagian game | Wajib |
| Hall of Fame | Per kelas dan semester | Wajib |
| Editor | Formulir per slide, impor Excel, tempel teks | Wajib |
| Voting sikap | Sebaran pendapat tanpa benar-salah | Berikutnya |
| Game tambahan | Game Sortir (ketuk kartu → kolom kategori), tarik tambang, kotak misteri, balapan puncak | Berikutnya |
| Pemantik diskusi PG | Pertanyaan pemantik opsional sebelum soal PG | Berikutnya |
| Slide interaktif lanjutan | Eksplorasi bertab, analisis kasus + timer diskusi, kartu kilat 3D flip | Berikutnya |

## Desain game

### Giliran tim

1. Layar mengumumkan tim yang bermain dengan warna, simbol, dan nama.
2. Soal muncul; opsi menyusul sesaat kemudian; timer berjalan.
3. Anggota tim berdiskusi, satu wakil maju menyentuh jawaban. Wakil bergantian.
4. Jawaban dikunci, ada jeda tegang singkat, lalu jawaban dibuka.
5. Jika salah atau waktu habis, tim berikutnya mendapat **kesempatan rebut**. Jawaban benar disembunyikan sampai rebutan selesai.

Tim yang menunggu menulis tebakan di kertas sehingga semua tetap berpikir. Jumlah soal harus kelipatan jumlah tim.

### Poin dan streak

| Kejadian | Poin |
| --- | --- |
| Jawaban benar | 100 |
| Bonus kecepatan | 0–50, sebanding sisa waktu |
| Streak 2 benar beruntun | +20 |
| Streak 3 atau lebih | +50 dan efek **api** |
| Rebutan berhasil | 50 |
| Salah | 0, streak padam |

Streak dihitung per giliran utama tim. Rebutan tidak menambah atau memadamkan streak. Tidak ada poin minus.

### Menjodohkan dan linimasa

Satu tim menyelesaikan satu papan. Pasangan yang benar langsung terkunci (20 poin); yang salah bergetar lalu kembali. Papan sempurna tanpa salah mendapat bonus 50. Gunakan papan setara untuk tiap tim.

### Model game berikutnya

- **Game Sortir:** ketuk kartu lalu ketuk kolom kategori dengan animasi kartu terbang (`flyOut`).
- **Tarik tambang:** jawaban benar menarik tali ke sisi tim. Cocok untuk 2 tim.
- **Kotak misteri:** tim memilih nomor kotak berisi soal, poin ganda, atau tantangan.
- **Balapan puncak:** tiap jawaban benar menaikkan pendaki tim satu pos.

Selain model game di atas, **pemantik diskusi opsional pada PG** serta tiga tipe **slide interaktif lanjutan** (**eksplorasi bertab**, **kasus + timer diskusi**, dan **kartu kilat 3D flip**) juga ditempatkan pada prioritas *Berikutnya* agar tidak membebani Tahap 1, namun skema data dan arsitektur tetap disiapkan untuk menampungnya.

### Hall of Fame

Menyimpan nama tim, anggota (opsional), kelas, pertemuan, skor, streak terpanjang, dan tanggal. Selain juara poin, beri penghargaan **Streak Terpanjang**, **Bangkit Paling Hebat**, dan **Perebut Ulung** agar tidak selalu tim yang sama yang dirayakan. Sediakan ekspor, impor, dan hapus data.

## Kontrak visual

Aturan ini mengikat semua slide dan game. Karakter utamanya: **dua suasana**. Mode Materi terang dan tenang untuk menyimak; Mode Arena gelap dan menyala untuk bertanding. Pergantian suasana memberi tanda bahwa permainan dimulai.

### Kanvas dan ruang kosong

- Kanvas 1920×1080 (16:9), diskalakan utuh ke layar. Tidak boleh ada gulir.
- Margin aman: 96 px kiri-kanan, 72 px atas-bawah.
- Grid 12 kolom, jarak antarkolom 32 px.
- Skala jarak hanya: 8, 16, 24, 32, 48, 64, 96, 128.
- Jarak dalam kelompok lebih kecil daripada jarak antarkelompok (mis. 16 vs 64).
- Padding kartu 48 px; padding tombol 32×48 px.
- Sisakan sekitar 40% layar materi sebagai ruang kosong.
- Satu slide satu gagasan, maksimal sekitar 40 kata. Jika lebih, pecah slide.

### Zona sentuh

- Semua tombol jawaban ada di **dua pertiga bawah** agar terjangkau siswa.
- Sasaran sentuh minimal 96×96 px; opsi jawaban minimal tinggi 140 px.
- Jarak antar sasaran minimal 24 px. Tidak ada fungsi yang bergantung pada *hover*.
- Menyeret selalu punya alternatif: ketuk kartu, lalu ketuk tujuan.

### Hierarki tipografi

Judul dan angka skor: **Baloo 2**. Isi: **Atkinson Hyperlegible**. Keduanya disematkan agar tampil sama saat offline.

| Tingkat | Ukuran / tinggi baris | Pakai |
| --- | --- | --- |
| Display | 112 / 1.05 | judul bab, juara |
| H1 | 72 / 1.15 | judul slide |
| H2 | 48 / 1.25 | subjudul, soal panjang |
| Isi | 40 / 1.45 | materi, opsi jawaban |
| Keterangan | 32 / 1.4 | sumber, label timer |

Tidak ada teks di bawah 32 px. Rata kiri untuk materi, tengah hanya untuk judul, soal, dan podium. Lebar paragraf maksimal 55 karakter per baris. Hindari huruf kapital semua.

### Warna dan tema

| Token | Materi | Arena |
| --- | --- | --- |
| Latar | #FAFBFD | #191C4A |
| Permukaan | #FFFFFF | #262A66 |
| Teks | #14213D | #FFFFFF |
| Aksen | #C94434 | #F2B705 |

- Benar: #12805C dengan tanda centang. Salah: #C62F3D dengan tanda silang.
- Warna tim: biru #1D6FD8 (lingkaran), jingga #B85A00 (segitiga), ungu #7B3FB5 (persegi), toska #08767A (bintang).
- Informasi tidak boleh hanya dibedakan lewat warna.
- Kontras teks minimal 4,5:1; teks besar minimal 3:1.
- Tiap mapel boleh mengganti **aksen dan ilustrasi** saja. Tata letak, ukuran, dan warna benar-salah tetap.

### Tata letak baku

```
TEKS + GAMBAR               SOAL (ARENA)
+----------------------+    +----------------------+
| Judul                |    | Tim   Timer    Skor  |
|                      |    |       Soal           |
| Teks      | Gambar   |    |                      |
| (5 kolom) | (7 kol.) |    | [ Opsi A ] [ Opsi B ]|
|           |          |    | [ Opsi C ] [ Opsi D ]|
| < Mundur    Lanjut > |    | Jeda   Suara         |
+----------------------+    +----------------------+

LINIMASA                    PODIUM
+----------------------+    +----------------------+
| Judul                |    |        Juara         |
|                      |    |         [1]          |
| o-----o-----o-----o  |    |    [2]  |  |         |
| keterangan terpilih  |    |    | |  |  |  [3]    |
+----------------------+    +----------------------+
```

### Bentuk dan kedalaman

Radius 24 px untuk kartu, 16 px untuk tombol. Benda yang bisa disentuh punya bayangan tegas; kartu dan gambar memakai bayangan lembut dan lebar. Arena memakai sorot cahaya dan pola titik halus; materi memakai pita aksen di tepi atas. Tombol arena punya tepi bawah tebal 8 px yang “tenggelam” saat ditekan. Ikon satu gaya, garis tebal.

## Animasi

Gerak dipakai untuk menjelaskan atau menanggapi tindakan. Slide materi tetap tenang.

| Momen | Gerak | Durasi |
| --- | --- | --- |
| Ditekan | tombol turun dan mengecil sedikit | 120 ms |
| Ganti slide | geser halus searah navigasi | 300 ms |
| Poin linimasa | garis tergambar ke titik berikutnya | 500 ms |
| Giliran tim | spanduk warna tim menyapu layar | 800 ms |
| Benar | kartu memantul, centang, poin terbang ke skor | 900 ms |
| Salah | getar pendek, lalu redup | 400 ms |
| Streak | api di kartu skor, membesar sesuai streak | berulang |
| Timer 5 detik | cincin timer berdenyut | tiap detik |
| Juara | podium naik 3, 2, 1 lalu konfeti | 3 detik |

Animasikan hanya transform dan opacity agar lancar. Sediakan tombol **Kurangi gerak**. Kilatan tidak lebih dari tiga kali per detik.

## Suara

Efek gaya arcade dibuat langsung dengan Web Audio, sehingga tanpa file tambahan dan tanpa urusan lisensi.

| Kejadian | Karakter suara |
| --- | --- |
| Tekan tombol | klik pendek |
| Giliran tim | tiga nada naik |
| Detik terakhir | tik makin cepat |
| Benar | arpeggio ceria |
| Salah | nada turun lembut, tidak mengejek |
| Streak api | desir dan nada tinggi |
| Juara | fanfare pendek |

Tombol bisu selalu terlihat. Musik latar opsional dan mati secara bawaan. Setiap suara punya pasangan visual.

## Rancangan teknis

- React + TypeScript + Vite, hanya sisi klien. Tanpa server, Firebase, login, atau Gemini API.
- Hasil `npm run build` adalah satu `index.html` (pakai `vite-plugin-singlefile`) yang terbuka offline. Font dan suara ikut di dalamnya.
- Tiap pertemuan disimpan sebagai paket JSON; bisa diekspor menjadi HTML mandiri.
- Pertemuan, gambar, skor, dan Hall of Fame disimpan di IndexedDB, dengan ekspor cadangan.
- Mesin slide dan game terpisah dari isi.

Skema data dan format Excel dirinci pada bagian Aturan pasti.

## Tahapan dan kriteria lulus

| Tahap | Hasil | Lulus jika |
| --- | --- | --- |
| 0. Uji PID | satu file contoh | terbuka offline; sentuh, suara, dan simpan data berfungsi |
| 1. Pemutar | tema dan slide BPUPKI | terbaca dari bangku belakang, tanpa luapan |
| 2. Game | PG, jodohkan, linimasa, streak | satu kelas bermain tanpa bantuan teknis |
| 3. Hall of Fame | podium dan riwayat | data bertahan setelah ditutup dan bisa dicadangkan |
| 4. Editor dan galeri | impor dan susun | guru lain membuat pertemuan sendiri |

## Yang perlu dipastikan

- Sistem operasi, ukuran layar, dan browser PID sekolah.
- Jumlah siswa per kelas, untuk menentukan jumlah tim.
- Apakah pengeras suara PID cukup untuk satu ruang kelas.
- TP resmi untuk pertemuan BPUPKI yang akan diuji.

## Aturan bangun di AI Studio

Bangun **per tahap**, dan jangan lanjut sebelum semua daftar periksa tahap itu lulus. Ekspor dokumen ini sebagai Markdown, masukkan ke proyek sebagai `SPEC.md`, lalu tempel prompt induk berikut di awal.

```text
Baca SPEC.md. Itu kontrak yang mengikat, bukan inspirasi.
Kerjakan HANYA tahap yang saya sebut.
Sebelum menulis kode: daftar file yang akan diubah, dan tanyakan
hal yang belum diatur. Jangan menebak.
Setelah selesai: laporkan tiap butir daftar periksa sebagai
LULUS, GAGAL, atau BELUM DIUJI, beserta cara saya mengujinya.
Jangan menulis LULUS untuk hal yang tidak kamu jalankan.
```

**Dilarang:**

- Tombol, menu, atau fitur yang tampil tetapi tidak berfungsi.
- `TODO`, *placeholder*, lorem ipsum, data tiruan yang ditanam di komponen, atau komentar “sisanya sama”.
- CDN, font daring, gambar dari URL luar, atau permintaan jaringan apa pun.
- Server, Firebase, login, atau Gemini API.
- `alert()`, `confirm()`, dan `prompt()` bawaan browser.
- Warna, ukuran huruf, dan jarak di luar token kontrak visual.
- Menghapus atau mengubah fitur tahap sebelumnya tanpa diminta.
- Menyatakan selesai jika `npm run build` atau pemeriksaan TypeScript gagal.

## Aturan pasti

| Hal | Ketentuan |
| --- | --- |
| Timer | PG 30 dtk, rebut 10 dtk, jodohkan dan linimasa 90 dtk; bisa diubah per soal |
| Bonus kecepatan | `round(50 × sisa waktu / total waktu)`, hanya giliran utama PG |
| Poin streak | Ditambahkan sekali pada jawaban yang mencapai streak itu |
| Urutan tim | Diacak sekali di awal, lalu berputar tetap |
| Rebut | Hanya tim berikutnya, satu kali; opsi salah tadi mati. Soal 2 opsi tanpa rebut |
| Jumlah soal | Jika bukan kelipatan jumlah tim, sisa soal tidak dimainkan dan guru diberi tahu sebelum mulai |
| Jodohkan | 20 per pasangan, +50 tanpa salah; waktu habis: poin yang terkunci tetap |
| Linimasa | Diperiksa saat dikunci; 20 per kartu di posisi benar, +50 jika semua benar |
| Streak | Hanya PG yang menambah atau memadamkan |
| Seri | Streak terpanjang, lalu total waktu jawab tercepat; jika masih sama, juara bersama |
| Tekan ganda | Jawaban terkunci pada sentuhan pertama |
| Tertutup atau dimuat ulang | Tawarkan melanjutkan sesi terakhir |
| Batalkan nilai | Mengembalikan skor dan streak satu langkah |
| Data kosong atau rusak | Pesan berisi letak kesalahan dan cara memperbaiki; data lama tidak ditimpa |
| Tujuan Pembelajaran (TP) | Selain di kartu Galeri, teks `tp` pertemuan wajib tampil jelas di layar awal presentasi (pada slide `judul` atau tepat setelahnya) sebelum masuk ke slide materi |
| Panduan & bar atas | Tombol `? Panduan` (dialog ringkas fungsi navigasi dan aturan main tim) wajib tampil konsisten di bar atas setiap slide bersama Daftar Slide/Home, Bisu, Kurangi Gerak, dan Layar Penuh |
| Pembahasan Kuis PG | Isi field `pembahasan` wajib tampil di layar pada fase `buka` (baik jawaban benar, salah, maupun waktu habis) sebelum guru lanjut ke soal berikutnya |

### Skema data

```ts
type Pertemuan = {
  versi: 1; id: string; mapel: string; kelas: 7 | 8 | 9;
  semester: 1 | 2; bab: number; pertemuan: number;
  judul: string; tp: string; slide: Slide[];
};

type Slide = { id: string; judul: string } & (
  | { tipe: 'judul'; subjudul?: string }
  | { tipe: 'materi'; isi: string; gambar?: Media }
  | { tipe: 'media'; media: Media }
  | { tipe: 'linimasa'; titik: Peristiwa[] }
  | { tipe: 'eksplorasi'; subjudul?: string; petunjuk?: string; tab: TabEksplorasi[] }
  | { tipe: 'ungkap'; subjudul?: string; konteks?: string; item: ItemUngkap[] }
  | { tipe: 'kartu_kilat'; subjudul?: string; kartu: KartuKilat[] }
  | { tipe: 'kuis_pg'; soal: Soal[] }
  | { tipe: 'jodohkan'; papan: { kiri: string; kanan: string }[][] }
  | { tipe: 'susun_linimasa'; papan: Peristiwa[][] }
  | { tipe: 'podium' }
  | { tipe: 'kesimpulan'; poin: string[]; refleksi?: string }
);

type Media = { jenis: 'gambar' | 'video'; data: string; alt: string };
type Peristiwa = { urutan: number; label: string; keterangan: string };
type TabEksplorasi = {
  id: string; label: string; judulKonten: string;
  ringkasan: string; poin: string[]; sorotan?: string;
};
type ItemUngkap = {
  id: string; labelKartu?: string; pertanyaan: string; jawaban: string;
};
type KartuKilat = {
  id: string; labelDepan?: string; depan: string;
  labelBelakang?: string; belakang: string; contoh?: string;
};
type Soal = {
  teks: string; opsi: string[]; kunci: number; // kunci mulai dari 0
  pembahasan: string; detik?: number;
};
```

`data` pada `Media` berisi data URL. Satu `papan` dimainkan satu tim; game baru bisa dimulai jika jumlah papan minimal sama dengan jumlah tim, dan papan berlebih tidak dimainkan.

Sheet Excel: **Info** (mapel, kelas, semester, bab, pertemuan, judul, tp), **Slide** (id, urutan, tipe, judul, isi, file gambar), **PG** (id\_slide, soal, opsi A–D, kunci A–D, pembahasan, detik), **Jodoh** (id\_slide, papan, kiri, kanan), **Linimasa** (id\_slide, papan, urutan, label, keterangan).

## Prompt bertahap dan daftar periksa

```text
Tahap 0: Buat satu halaman uji sesuai SPEC.md: tombol sentuh, seret,
bunyi Web Audio, simpan-baca IndexedDB, layar penuh. Hasil satu file.

Tahap 1: Buat token desain dan pemutar slide (judul, materi, media,
linimasa, kesimpulan) dengan data uji. Belum ada game.

Tahap 2: Tambahkan tim, PG, jodohkan, susun linimasa, streak, rebut,
SFX, podium, persis sesuai Aturan pasti. Tulis tes untuk perhitungan skor.

Tahap 3: Tambahkan Hall of Fame, ekspor, impor, hapus, lanjutkan sesi.

Tahap 4: Tambahkan galeri, editor formulir, impor Excel, validasi,
dan ekspor pertemuan.
```

### Data uji (cocokkan dengan buku paket)

Uji dengan 2 tim.

| Soal PG | Jawaban benar | Pengecoh |
| --- | --- | --- |
| Ketua BPUPKI? | Radjiman Wedyodiningrat | Soekarno, Moh. Hatta, Soepomo |
| Sidang pertama BPUPKI? | 29 Mei–1 Juni 1945 | 10–17 Juli, 18–22 Agustus, 1–7 Maret 1945 |
| Pengusul nama Pancasila pada 1 Juni? | Soekarno | Moh. Yamin, Soepomo, Hatta |
| Tanggal Piagam Jakarta? | 22 Juni 1945 | 1 Juni, 17 Agustus, 18 Agustus 1945 |
| Fokus sidang kedua? | Rancangan undang-undang dasar | Proklamasi, pemilu, susunan kabinet |
| Pengubah sila pertama pada 18 Agustus? | PPKI | BPUPKI, Panitia Sembilan, KNIP |

- **Jodohkan, papan 1:** Radjiman = ketua BPUPKI; Soekarno = ketua Panitia Sembilan; Soepomo = pidato 31 Mei.
- **Jodohkan, papan 2:** 22 Juni = Piagam Jakarta; sidang pertama = dasar negara; sidang kedua = rancangan UUD.
- **Linimasa, papan 1:** BPUPKI dibentuk (29 April), sidang pertama (29 Mei), Piagam Jakarta (22 Juni), sidang kedua (10 Juli).
- **Linimasa, papan 2:** pidato Soekarno (1 Juni), Piagam Jakarta (22 Juni), PPKI dibentuk (7 Agustus), UUD disahkan (18 Agustus).

### Daftar periksa (uji sendiri di PID)

**Tahap 0–1**

- [ ] `dist/index.html` terbuka dengan internet mati, tanpa satu pun permintaan jaringan.
- [ ] Sentuh, seret, suara, penyimpanan, dan layar penuh berfungsi di PID.
- [ ] Tidak ada gulir atau teks terpotong pada 1920×1080 dan 1280×720.
- [ ] Teks terbaca dari bangku paling belakang.

**Tahap 2**

- [ ] Benar, salah, waktu habis, dan rebut memberi skor sesuai tabel.
- [ ] Tiga jawaban benar beruntun menyalakan api; satu salah memadamkannya.
- [ ] Ketuk cepat berkali-kali tidak menggandakan poin.
- [ ] Jeda menghentikan timer dan suara tik.
- [ ] Tombol bisu dan Kurangi gerak benar-benar bekerja.

**Tahap 3–4**

- [ ] Muat ulang di tengah game: sesi bisa dilanjutkan.
- [ ] Hall of Fame bertahan setelah PID dimatikan; ekspor lalu impor hasilnya sama.
- [ ] Excel yang salah menunjukkan sheet dan baris kesalahannya.
- [ ] Guru lain membuat satu pertemuan tanpa bantuan.

## Temuan riset dan referensi

Per 30 Desember 2026. Mode Build AI Studio bisa dipakai, tetapi aturan “tanpa server” harus ditulis tegas karena bawaannya membuat aplikasi lengkap dengan server.

### Google AI Studio

| Temuan | Dampak untuk proyek | Sumber |
| --- | --- | --- |
| Aplikasi web bawaannya: React di sisi klien dan runtime Node.js di server | Larang server secara eksplisit | [Mode Build](https://ai.google.dev/gemini-api/docs/aistudio-build-mode) |
| Kode bisa diunduh sebagai ZIP atau disinkronkan dua arah dengan GitHub | `npm run build` bisa dijalankan di komputer sendiri | [Mode Build](https://ai.google.dev/gemini-api/docs/aistudio-build-mode) |
| Proyek bisa diimpor dari GitHub | `SPEC.md` dan skill bisa ikut masuk bersama repositori | [Mode Build](https://ai.google.dev/gemini-api/docs/aistudio-build-mode) |
| Ada mode anotasi untuk menyorot bagian layar yang ingin diubah | Berguna untuk memoles tampilan | [Mode Build](https://ai.google.dev/gemini-api/docs/aistudio-build-mode) |
| `.agents/AGENTS.md` dan `.agents/skills/<nama>/SKILL.md` dimuat otomatis oleh *Managed Agents* di Playground | Halaman mode Build tidak menyebutnya, jadi minta AI membaca berkasnya lewat prompt | [Agen di Playground](https://ai.google.dev/gemini-api/docs/aistudio-agents) |

### Referensi tampilan dan suara

| Referensi | Dipakai untuk | Batasan |
| --- | --- | --- |
| [Game UI Database](https://gameuidatabase.com/about.php) | Patokan layar kuis, skor, kemenangan; gratis | Gambar milik pembuat game; jadikan inspirasi saja |
| [Duolingo: ilustrasi](https://design.duolingo.com/illustration) | Bahasa bentuk dan bayangan yang konsisten | Jangan salin karakter atau logo |
| [Duolingo: warna](https://design.duolingo.com/identity/color) | Pembagian peran warna | Palet proyek tetap mengikuti kontrak visual |
| [Kenney: Interface Sounds](https://kenney.nl/assets/interface-sounds) | 100 efek suara antarmuka, lisensi CC0 | Harus disematkan agar offline |
| [Kenney: UI Audio](https://www.kenney.nl/assets/ui-audio) | 50 efek klik dan sakelar, lisensi CC0 | Harus disematkan agar offline |
| `pertemuan2-macam-norma-v3.html` | Acuan alur belajar, mekanik interaksi (Game Sortir, pemantik diskusi, timer diskusi, kartu kilat 3D flip), dan efek umpan balik (*juice*) | Tunduk penuh pada kontrak kanvas 1920×1080 dan teks ≥ 32 px; dilarang meniru layout sempit/gulir, `<textarea>`, font daring, `alert()`, `backdrop-filter` berat, skor 1 kelompok, dan auto-pindah pembahasan |

Kontrak saat ini tetap memakai suara buatan Web Audio. Paket Kenney adalah cadangan jika suaranya terasa kurang.

Prinsip tampilan dari Duolingo Design dan Game UI Database di atas telah diturunkan menjadi aturan teknis operasional (gaya tactile, struktur HUD Arena, 5 state tombol, performa PID, dan verifikasi batas aman kanvas) di `SKILL.md` bagian **Standar premium**. Rincian butir yang diambil dan yang dilarang ditiru dari `pertemuan2-macam-norma-v3.html` diatur tegas di `SKILL.md` bagian **Urutan acuan**.

### Keputusan selama diskusi

- Template dengan satu alur tetap ditolak, karena tiap materi punya pemetaan belajar berbeda.
- Bentuk yang dipilih: mesin presentasi dengan urutan slide bebas, ditambah game dan kuis.
- Rancangan terbuka untuk mapel lain (Bahasa Indonesia, IPA, IPS, Matematika); isinya dikerjakan bertahap, mulai dari PPKn.

### Berkas pendamping

Berkas ini dibagikan di percakapan, tidak tersimpan di dalam dokumen:

- `SKILL.md`: cara kerja untuk AI dev.
- `referensi-bentuk.html`: contoh rupa layar PID 1920×1080.
- `pertemuan2-macam-norma-v3.html`: acuan alur pedagogis, mekanik interaksi, dan efek umpan balik (`.agents/skills/galeri-pid/references/pertemuan2-macam-norma-v3.html`).
- `skill-galeri-pid.zip`: susunan folder `.agents`.

### Belum terverifikasi

- [ ] Apakah mode Build membaca folder `.agents` secara otomatis.
- [ ] Tampilan `referensi-bentuk.html` di layar, terutama di PID.
- [ ] Sistem operasi, ukuran layar, browser, dan pengeras suara PID sekolah.
- [ ] Fakta data uji BPUPKI terhadap buku paket.

## Keputusan tambahan

Bagian ini mengalahkan aturan lama apabila terdapat pertentangan.

1. **Warna & simbol tim tambahan:** Tim 5: `#A8246B` (belah ketupat ◆). Tim 6: `#4A5568` (segi lima ⬟).
2. **Dimensi tombol, ubin opsi, & soal:** Padding tombol `32×48 px`. Ubin opsi: tinggi `160 px`, radius `24 px`. Tombol lain radius `16 px`. Soal pendek `72 px`, soal panjang `48 px`.
3. **Token turunan premium & ketebalan garis:** Warna dekoratif premium boleh menjadi token turunan di `src/tokens.css`. Jarak dibulatkan ke skala token (pita atas `16 px`, garis judul `8 px`). Ketebalan garis boleh `2`, `4`, atau `8 px`.
4. **Susun Linimasa:** Diperiksa saat dikunci. Jika waktu habis, susunan saat itu diperiksa otomatis; kartu yang belum ditempatkan bernilai `0`.
5. **Penghargaan Hall of Fame:**
   - **Bangkit Paling Hebat:** kenaikan terbesar dari peringkat terendah yang pernah ditempati ke peringkat akhir.
   - **Perebut Ulung:** rebutan berhasil terbanyak, minimal `1`.
   - Jika seri: keduanya mendapatkannya. Jika tidak ada yang memenuhi, penghargaan tidak ditampilkan.
6. **Mata pelajaran:** Mapel diisi bebas, dengan saran: Pendidikan Pancasila, Bahasa Indonesia, IPA, IPS, Matematika.
7. **Skema Hall of Fame & sesi:** Diusulkan terlebih dahulu untuk disetujui sebelum Tahap 3.
8. **Cakupan Tahap 0:** Tahap 0 langsung memakai kanvas `1920×1080`, `src/tokens.css`, font `@fontsource`, tombol **Bisu**, dan tombol **Kurangi gerak**.
9. **Gaya CSS:** Jangan pakai Tailwind; gunakan CSS biasa dengan token (`src/tokens.css`).
10. **Pembersihan paket & kode server:** Hapus `express`, `dotenv`, `@google/genai`, dan kode server yang tidak dipakai. Jika pratinjau jadi rusak, laporkan.
11. **Penyederhanaan bar atas & perampingan bar navigasi bawah:** *(digantikan oleh butir #12 di bawah)*
    - Bar atas terpisah dihapus dan diganti 3 tombol ikon persegi di pojok kanan atas serta bar navigasi bawah `96 px`.
12. **Tata letak dominan konten & bilah bawah terpadu (mengalahkan aturan lama termasuk butir #11 dan batas `bottom ≤ 1008 px`):**
    - Hapus seluruh tombol dari pojok kanan atas. Satukan kontrol ke dalam **satu bilah bawah yang tenang**:
      - **Mode Materi & Atur Tim:** `Mundur` (ikon), nomor slide, `Bisu`, `Panduan`, `Menu`, `Lanjut`.
      - **Mode Arena saat ronde game aktif:** sembunyikan `Mundur`, nomor slide, dan `Lanjut`; letakkan `Jeda` dan `Batal` di kiri bawah, serta `Bisu`, `Panduan`, dan `Menu` di kanan bawah.
    - Tombol bilah bawah tampil setinggi visual **`64 px`**, namun area sentuh tetap **`96×96 px`** menggunakan area sentuh transparan (*pseudo-element*) tanpa melebihi tepi kanvas (`1920×1080`). Gaya datar tanpa bayangan tebal; hanya tombol `Lanjut` yang berwarna — kecuali di layar **Atur Tim**, tombol `Lanjut` tampil netral/datar agar tidak bersaing dengan tombol utama `Mulai Kuis`.
    - Margin bawah visual bilah **`32 px`** (batas *bottom* visual `≤ 1048 px`, batas *bottom* area sentuh `≤ 1064 px`). Area konten minimal `65%` tinggi layar (`≥ 702 px`).
    - Judul slide `72 px` bebas penuh tanpa `padding-right: 352 px`. Materi tanpa gambar sampai `40` kata memakai token baru `--text-materi-fokus: 56px` dengan kartu selebar area konten penuh; materi bergambar tetap dua kolom (`5:7`).
    - **Atur Tim:** kartu mengisi area konten secara proporsional, nama tim dan tombol `Mulai Kuis` diperbesar, dan grid memakai **3 kolom × 2 baris** saat memilih 5–6 tim.
    - **Mode Arena:** HUD ramping di atas (tim aktif, skor/streak, cincin timer); `Jeda` dan `Batal` pindah ke bilah bawah; ubin jawaban mengisi sisa ruang di dua pertiga bawah dengan jarak aman dari bilah bawah.
13. **Paket Media Pembelajaran Murni (Tahap 2D):**
    - Tambah 3 tipe slide pengajaran interaktif non-kompetitif pada Mode Materi: `eksplorasi` (tab berprogres `X/N ✓`), `ungkap` (kartu studi kasus/pemantik buka-tutup independen + tombol `Buka Semua`/`Tutup Semua`), dan `kartu_kilat` (kartu bolak-balik 3D flip dengan kontrol lokal di bawah kartu dan pintasan tombol `Space`).
    - Tambah sakelar mode pada layar persiapan **Jodohkan** dan **Susun Linimasa**: **Mode Tim (Kompetisi)** dan **Latihan Bersama (Tanpa Tim)**.
    - Pada **Latihan Bersama (Tanpa Tim)**: bisa langsung dimainkan tanpa memilih tim, tidak diblokir kuota papan vs jumlah tim, tanpa giliran tim, tanpa timer, HUD atas menampilkan judul aktivitas + progres + tombol `Ulangi Papan`, fitur `Batal` (Undo) dan `Kunci Jawaban` tetap bekerja penuh, dan **tidak boleh mengubah skor/statistik tim sesi** (`timSesi`) sama sekali.
14. **Management System — Galeri & Editor Susun Blok Slide (Tahap 4):**
    - Modul editor dan impor Excel dipersiapkan terpisah agar bisa diaktifkan pada tahap berikutnya tanpa mencampuri tampilan Galeri dasar.
15. **Tahap 3A — Satu Dek Utuh, Mode Tayang Ganda, Kuis PG Latihan Bersama, & Galeri Anti-Padat (mengalahkan bagian komposisi terpisah pada #14):**
    - **Satu Dek = Satu Alur Pertemuan Utuh:** Kuis PG, Jodohkan, dan Susun Linimasa tetap menjadi bagian dari satu dek pembelajaran utuh (data bawaan awal adalah 1 dek lengkap BPUPKI). Guru memilih **Mulai Belajar** (`modeTayang = 'pembelajaran'`) atau **Arena** (`modeTayang = 'arena'`) langsung dari kartu dek.
    - **Mode Tayang `pembelajaran`:** Slide `kuis_pg`, `jodohkan`, dan `susun_linimasa` otomatis terbuka dalam **Latihan Bersama (Tanpa Tim)**, tetapi guru tetap dapat berpindah ke **Mode Tim** kapan saja lewat `SakelarModeGame`. Navigasi `Lanjut`/`Mundur` otomatis melewati slide `podium` (dengan catatan halus *"Dilewati di Mode Belajar"* di `Daftar Slide`).
    - **Penyeragaman Kuis PG Latihan Bersama:** Kuis PG mendukung `mode: 'tim' | 'latihan'` (`MULAI_LATIHAN`), mengabaikan timer/`WAKTU_HABIS`/`TOGGLE_JEDA`/Rebut di mode latihan, langsung membuka status benar/salah + kotak `pembahasan` saat opsi disentuh, memakai `riwayatUndoLatihan` terpisah, dan menjaga isolasi mutlak skor/streak/`peringkatTerendah` tim sesi.
    - **Penyimpanan Dek Offline (IndexedDB + Amplop JSON `versi: 1`):** Format ekspor/impor memakai amplop `{ "versi": 1, "dieksporPada": "<ISO-8601>", "dek": { ... } }` dengan validasi ketat, fallback aman bila IndexedDB dibatasi `file://`, dan dialog resolusi bentrok ID (*Simpan sebagai Salinan Baru* atau *Timpa Dek yang Ada*).
    - **Beranda Galeri Anti-Padat:** Mematuhi kontrak di `SKILL.md` (maks 3 kelompok bilah atas, filter adaptif tersembunyi saat `<= 1` mapel dan `<= 1` kelas, maks 3 lapisan teks & 1 primer + 1 sekunder tenang + popover `⋯` per kartu, grid 3 kolom @ 1920px / 2 kolom @ 1366px). Tombol **Kembali ke Galeri** tersedia di `Menu Guru` (`Daftar Slide`) dan dialog `? Panduan` tanpa menambah tombol di bilah bawah Keputusan #12.
16. **Tahap 3B — Editor Isi Slide Anti-Padat, Kompresi Gambar Lokal Otomatis, & Impor Excel Terpadu:**
    - **Akses dari Beranda Galeri:** Tombol **Buat Dek** (tenang) berada di kelompok kanan bilah atas bersama **Impor** (dialog terpadu **JSON v1** & **Excel `.xlsx`** + **Unduh Template Excel**) dan **Uji PID**. Aksi **Edit Isi** berada di urutan teratas popover `⋯` pada kartu dek tanpa menambah kepadatan muka kartu.
    - **Ruang Editor Anti-Padat:** Tata letak 2 kolom (`440 px` daftar slide kiri tanpa banjir badge warna, formulir fokus kanan untuk 12 tipe slide), kontrol pengurutan/duplikat/hapus tampil rapi pada slide aktif, status simpan dual-coded (`Tersimpan` / `Belum disimpan`), dialog konfirmasi kustom saat keluar dengan perubahan belum disimpan, dan tombol **Pratinjau** layar penuh yang kembali mulus ke draf & slide terakhir di Editor.
    - **Kompresi Gambar Lokal Otomatis:** Unggahan gambar pada slide `materi` dan `media` otomatis disesuaikan ukurannya (maks `1600×1200 px`, rasio aspek terjaga) dan dikompresi via Canvas API (WebP/JPEG/PNG) di sisi klien tanpa jaringan eksternal, disertai ringkasan dimensi & penghematan ukuran serta pesan galat berbahasa Indonesia bila berkas tidak valid.





