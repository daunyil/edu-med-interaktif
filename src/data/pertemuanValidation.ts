import type {Pertemuan, Slide} from './types';

export const SARAN_MAPEL = [
  'Pendidikan Pancasila',
  'Bahasa Indonesia',
  'IPA',
  'IPS',
  'Matematika',
] as const;

export type KategoriPertemuan = 'materi' | 'game' | 'campuran';

export type FilterKategoriGaleri = 'semua' | KategoriPertemuan;

export interface RingkasanKomposisi {
  kategori: KategoriPertemuan;
  jumlahMateri: number;
  jumlahGame: number;
  totalSlide: number;
}

export interface GalatValidasiPertemuan {
  lokasi: string;
  pesan: string;
  saran: string;
}

export type HasilValidasiPertemuan =
  | {ok: true; data: Pertemuan}
  | {ok: false; galat: GalatValidasiPertemuan[]};

export interface FilterGaleri {
  mapel: string;
  kelas: '' | '7' | '8' | '9';
  bab: string;
  kategori: FilterKategoriGaleri;
  cari: string;
}

export const TIPE_SLIDE_ARENA: readonly Slide['tipe'][] = [
  'kuis_pg',
  'jodohkan',
  'susun_linimasa',
  'podium',
];

export const TIPE_SLIDE_MATERI: readonly Slide['tipe'][] = [
  'judul',
  'materi',
  'media',
  'linimasa',
  'eksplorasi',
  'ungkap',
  'kartu_kilat',
  'kesimpulan',
];

export function adalahTipeArena(tipe: Slide['tipe']): boolean {
  return (TIPE_SLIDE_ARENA as readonly string[]).includes(tipe);
}

/**
 * Klasifikasi otomatis isi pertemuan berdasarkan blok slide-nya:
 * - 'materi': tidak mengandung blok Arena sama sekali.
 * - 'game': mengandung blok Arena dan tidak ada slide inti pembelajaran
 *   (judul pembuka / kesimpulan penutup tetap diizinkan pada paket game murni).
 * - 'campuran': memadukan blok materi pembelajaran dan blok game/arena.
 */
export function klasifikasiPertemuan(pertemuan: Pertemuan): RingkasanKomposisi {
  let jumlahGame = 0;
  let jumlahMateriInti = 0;

  for (const slide of pertemuan.slide) {
    if (adalahTipeArena(slide.tipe)) {
      jumlahGame += 1;
    } else if (slide.tipe !== 'judul' && slide.tipe !== 'kesimpulan') {
      jumlahMateriInti += 1;
    }
  }

  const totalSlide = pertemuan.slide.length;
  const jumlahMateri = totalSlide - jumlahGame;

  let kategori: KategoriPertemuan;
  if (jumlahGame === 0) {
    kategori = 'materi';
  } else if (jumlahMateriInti === 0) {
    kategori = 'game';
  } else {
    kategori = 'campuran';
  }

  return {
    kategori,
    jumlahMateri,
    jumlahGame,
    totalSlide,
  };
}

export function filterDaftarPertemuan(
  daftar: Pertemuan[],
  filter: FilterGaleri,
): Pertemuan[] {
  const mapelLower = filter.mapel.trim().toLowerCase();
  const babTrim = filter.bab.trim();
  const cariLower = filter.cari.trim().toLowerCase();

  return daftar.filter((p) => {
    if (mapelLower && p.mapel.trim().toLowerCase() !== mapelLower) {
      return false;
    }
    if (filter.kelas && String(p.kelas) !== filter.kelas) {
      return false;
    }
    if (babTrim && String(p.bab) !== babTrim) {
      return false;
    }
    if (filter.kategori !== 'semua') {
      const ringkasan = klasifikasiPertemuan(p);
      if (ringkasan.kategori !== filter.kategori) {
        return false;
      }
    }
    if (cariLower) {
      const cocokJudul = p.judul.toLowerCase().includes(cariLower);
      const cocokTp = p.tp.toLowerCase().includes(cariLower);
      const cocokMapel = p.mapel.toLowerCase().includes(cariLower);
      if (!cocokJudul && !cocokTp && !cocokMapel) {
        return false;
      }
    }
    return true;
  });
}

export function buatIdUnik(awalan: string): string {
  const acak = Math.random().toString(36).slice(2, 7);
  return `${awalan}-${Date.now().toString(36)}-${acak}`;
}

export function buatSlideDefault(tipe: Slide['tipe']): Slide {
  const id = buatIdUnik(`s-${tipe}`);
  switch (tipe) {
    case 'judul':
      return {
        id,
        tipe: 'judul',
        judul: 'Judul Pertemuan Baru',
        subjudul: 'Pendidikan Pancasila · Kelas 7 · Bab 1',
      };
    case 'materi':
      return {
        id,
        tipe: 'materi',
        judul: 'Pokok Materi',
        isi: 'Tuliskan satu gagasan utama secara ringkas (maksimal sekitar 40 kata) agar mudah dibaca dari bangku belakang.',
      };
    case 'media':
      return {
        id,
        tipe: 'media',
        judul: 'Ilustrasi Materi',
        media: {
          jenis: 'gambar',
          data: '',
          alt: 'Deskripsi singkat gambar untuk aksesibilitas',
        },
      };
    case 'linimasa':
      return {
        id,
        tipe: 'linimasa',
        judul: 'Linimasa Peristiwa',
        titik: [
          {urutan: 1, label: 'Tahap 1', keterangan: 'Jelaskan peristiwa pertama secara singkat.'},
          {urutan: 2, label: 'Tahap 2', keterangan: 'Jelaskan peristiwa kedua secara singkat.'},
          {urutan: 3, label: 'Tahap 3', keterangan: 'Jelaskan peristiwa ketiga secara singkat.'},
        ],
      };
    case 'eksplorasi':
      return {
        id,
        tipe: 'eksplorasi',
        judul: 'Eksplorasi Konsep',
        subjudul: 'Ketuk tiap tab untuk membahas setiap bagian bersama kelas',
        tab: [
          {
            id: buatIdUnik('tab'),
            label: 'Bagian 1',
            judulKonten: 'Judul Bagian Pertama',
            ringkasan: 'Ringkasan singkat satu kalimat untuk bagian pertama.',
            poin: ['Poin penting pertama.', 'Poin penting kedua.'],
            sorotan: 'Catatan sorotan penting untuk diingat siswa.',
          },
          {
            id: buatIdUnik('tab'),
            label: 'Bagian 2',
            judulKonten: 'Judul Bagian Kedua',
            ringkasan: 'Ringkasan singkat satu kalimat untuk bagian kedua.',
            poin: ['Poin penting pertama.', 'Poin penting kedua.'],
          },
        ],
      };
    case 'ungkap':
      return {
        id,
        tipe: 'ungkap',
        judul: 'Analisis Kasus Kelas',
        konteks: 'Diskusikan tiap pertanyaan bersama kelas, lalu ketuk kartu untuk mengungkap jawabannya.',
        item: [
          {
            id: buatIdUnik('uk'),
            labelKartu: 'Kasus 1',
            pertanyaan: 'Tuliskan pertanyaan pemantik diskusi pertama di sini.',
            jawaban: 'Tuliskan penjelasan atau kunci pembahasan di sini.',
          },
          {
            id: buatIdUnik('uk'),
            labelKartu: 'Kasus 2',
            pertanyaan: 'Tuliskan pertanyaan pemantik diskusi kedua di sini.',
            jawaban: 'Tuliskan penjelasan atau kunci pembahasan di sini.',
          },
        ],
      };
    case 'kartu_kilat':
      return {
        id,
        tipe: 'kartu_kilat',
        judul: 'Kartu Kilat Istilah Kunci',
        subjudul: 'Ketuk kartu atau tekan Spasi untuk melihat penjelasan',
        kartu: [
          {
            id: buatIdUnik('kk'),
            labelDepan: 'Istilah',
            depan: 'Istilah Kunci 1',
            labelBelakang: 'Penjelasan',
            belakang: 'Pengertian singkat dan jelas yang mudah dipahami siswa.',
            contoh: 'Contoh penerapan singkat dalam kehidupan sehari-hari.',
          },
          {
            id: buatIdUnik('kk'),
            labelDepan: 'Istilah',
            depan: 'Istilah Kunci 2',
            labelBelakang: 'Penjelasan',
            belakang: 'Pengertian singkat dan jelas untuk kartu kedua.',
          },
        ],
      };
    case 'kuis_pg':
      return {
        id,
        tipe: 'kuis_pg',
        judul: 'Kuis Pilihan Ganda',
        soal: [
          {
            teks: 'Tuliskan pertanyaan soal pertama di sini?',
            opsi: ['Opsi A', 'Opsi B', 'Opsi C', 'Opsi D'],
            kunci: 0,
            pembahasan: 'Tuliskan pembahasan singkat mengapa jawaban tersebut benar.',
            detik: 30,
          },
          {
            teks: 'Tuliskan pertanyaan soal kedua di sini?',
            opsi: ['Opsi A', 'Opsi B', 'Opsi C', 'Opsi D'],
            kunci: 1,
            pembahasan: 'Tuliskan pembahasan singkat untuk soal kedua.',
            detik: 30,
          },
        ],
      };
    case 'jodohkan':
      return {
        id,
        tipe: 'jodohkan',
        judul: 'Jodohkan Konsep',
        papan: [
          [
            {kiri: 'Istilah 1', kanan: 'Pasangan 1'},
            {kiri: 'Istilah 2', kanan: 'Pasangan 2'},
            {kiri: 'Istilah 3', kanan: 'Pasangan 3'},
          ],
          [
            {kiri: 'Istilah 4', kanan: 'Pasangan 4'},
            {kiri: 'Istilah 5', kanan: 'Pasangan 5'},
            {kiri: 'Istilah 6', kanan: 'Pasangan 6'},
          ],
        ],
      };
    case 'susun_linimasa':
      return {
        id,
        tipe: 'susun_linimasa',
        judul: 'Susun Linimasa',
        papan: [
          [
            {urutan: 1, label: 'Langkah 1', keterangan: 'Peristiwa pertama'},
            {urutan: 2, label: 'Langkah 2', keterangan: 'Peristiwa kedua'},
            {urutan: 3, label: 'Langkah 3', keterangan: 'Peristiwa ketiga'},
          ],
          [
            {urutan: 1, label: 'Langkah 1', keterangan: 'Peristiwa pertama papan 2'},
            {urutan: 2, label: 'Langkah 2', keterangan: 'Peristiwa kedua papan 2'},
            {urutan: 3, label: 'Langkah 3', keterangan: 'Peristiwa ketiga papan 2'},
          ],
        ],
      };
    case 'podium':
      return {
        id,
        tipe: 'podium',
        judul: 'Podium Juara',
      };
    case 'kesimpulan':
      return {
        id,
        tipe: 'kesimpulan',
        judul: 'Kesimpulan',
        poin: [
          'Poin ringkasan utama pertama.',
          'Poin ringkasan utama kedua.',
        ],
        refleksi: 'Pertanyaan refleksi singkat untuk siswa di akhir pembelajaran.',
      };
  }
}

export function buatPertemuanKosong(
  pola: KategoriPertemuan = 'materi',
): Pertemuan {
  const slide: Slide[] =
    pola === 'game'
      ? [
          buatSlideDefault('kuis_pg'),
          buatSlideDefault('jodohkan'),
          buatSlideDefault('podium'),
        ]
      : pola === 'campuran'
        ? [
            buatSlideDefault('judul'),
            buatSlideDefault('materi'),
            buatSlideDefault('eksplorasi'),
            buatSlideDefault('kuis_pg'),
            buatSlideDefault('podium'),
            buatSlideDefault('kesimpulan'),
          ]
        : [
            buatSlideDefault('judul'),
            buatSlideDefault('materi'),
            buatSlideDefault('eksplorasi'),
            buatSlideDefault('kesimpulan'),
          ];

  return {
    versi: 1,
    id: buatIdUnik('pertemuan'),
    mapel: 'Pendidikan Pancasila',
    kelas: 7,
    semester: 1,
    bab: 1,
    pertemuan: 1,
    judul:
      pola === 'game'
        ? 'Paket Game Baru'
        : pola === 'campuran'
          ? 'Pertemuan Baru (Materi + Game)'
          : 'Pertemuan Materi Baru',
    tp: 'Peserta didik mampu memahami konsep utama yang dibahas pada pertemuan ini.',
    slide,
  };
}

export function duplikatPertemuan(asal: Pertemuan): Pertemuan {
  const klon = JSON.parse(JSON.stringify(asal)) as Pertemuan;
  return {
    ...klon,
    id: buatIdUnik('pertemuan'),
    judul: `${asal.judul} (Salinan)`,
  };
}

export function ubahUrutanSlide(
  slides: Slide[],
  dariIndeks: number,
  keIndeks: number,
): Slide[] {
  if (
    dariIndeks < 0 ||
    dariIndeks >= slides.length ||
    keIndeks < 0 ||
    keIndeks >= slides.length ||
    dariIndeks === keIndeks
  ) {
    return slides;
  }
  const salinan = [...slides];
  const [dipindah] = salinan.splice(dariIndeks, 1);
  salinan.splice(keIndeks, 0, dipindah);
  return salinan;
}

/**
 * Mengubah tempelan teks mentah (dipisah baris kosong antar blok) menjadi
 * daftar slide materi siap pakai. Baris pertama tiap blok menjadi judul slide
 * bila blok punya >= 2 baris; jika 1 baris, judul otomatis dibuat.
 */
export function parseTempelTeksKeSlide(teksMentah: string): Slide[] {
  const blok = teksMentah
    .replace(/\r\n/g, '\n')
    .split(/\n\s*\n+/)
    .map((b) => b.trim())
    .filter((b) => b.length > 0);

  return blok.map((bagian, idx) => {
    const baris = bagian
      .split('\n')
      .map((l) => l.trim())
      .filter((l) => l.length > 0);
    const judul =
      baris.length > 1
        ? baris[0].replace(/^#+\s*/, '')
        : `Materi Bagian ${idx + 1}`;
    const isi = baris.length > 1 ? baris.slice(1).join(' ') : baris[0];
    return {
      id: buatIdUnik(`s-materi-${idx + 1}`),
      tipe: 'materi',
      judul,
      isi,
    };
  });
}

function teksTerisi(val: unknown): val is string {
  return typeof val === 'string' && val.trim().length > 0;
}

export function validasiPertemuan(raw: unknown): HasilValidasiPertemuan {
  const galat: GalatValidasiPertemuan[] = [];

  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) {
    return {
      ok: false,
      galat: [
        {
          lokasi: 'Berkas pertemuan',
          pesan: 'Data pertemuan kosong atau bukan objek JSON yang sah.',
          saran: 'Pastikan berkas berisi objek pertemuan dengan versi: 1 dan daftar slide.',
        },
      ],
    };
  }

  const obj = raw as Record<string, unknown>;
  if (obj.versi !== 1) {
    galat.push({
      lokasi: 'Info · versi',
      pesan: 'Kolom "versi" harus bernilai 1.',
      saran: 'Gunakan berkas ekspor versi 1 dari Galeri PID.',
    });
  }
  if (!teksTerisi(obj.id)) {
    galat.push({
      lokasi: 'Info · id',
      pesan: 'ID pertemuan tidak boleh kosong.',
      saran: 'Isi pengenal unik pertemuan.',
    });
  }
  if (!teksTerisi(obj.mapel)) {
    galat.push({
      lokasi: 'Info · mapel',
      pesan: 'Nama mata pelajaran wajib diisi.',
      saran: 'Isi nama mapel, misalnya Pendidikan Pancasila.',
    });
  }
  if (obj.kelas !== 7 && obj.kelas !== 8 && obj.kelas !== 9) {
    galat.push({
      lokasi: 'Info · kelas',
      pesan: 'Kelas harus bernilai 7, 8, atau 9.',
      saran: 'Pilih salah satu kelas jenjang SMP (7, 8, atau 9).',
    });
  }
  if (obj.semester !== 1 && obj.semester !== 2) {
    galat.push({
      lokasi: 'Info · semester',
      pesan: 'Semester harus bernilai 1 atau 2.',
      saran: 'Pilih semester 1 atau 2.',
    });
  }
  if (typeof obj.bab !== 'number' || !Number.isInteger(obj.bab) || obj.bab < 1) {
    galat.push({
      lokasi: 'Info · bab',
      pesan: 'Nomor bab harus bilangan bulat minimal 1.',
      saran: 'Isi nomor bab dengan angka bulat positif.',
    });
  }
  if (
    typeof obj.pertemuan !== 'number' ||
    !Number.isInteger(obj.pertemuan) ||
    obj.pertemuan < 1
  ) {
    galat.push({
      lokasi: 'Info · pertemuan',
      pesan: 'Nomor pertemuan harus bilangan bulat minimal 1.',
      saran: 'Isi nomor pertemuan dengan angka bulat positif.',
    });
  }
  if (!teksTerisi(obj.judul)) {
    galat.push({
      lokasi: 'Info · judul',
      pesan: 'Judul pertemuan wajib diisi.',
      saran: 'Tuliskan judul pertemuan yang jelas.',
    });
  }
  if (!teksTerisi(obj.tp)) {
    galat.push({
      lokasi: 'Info · tp',
      pesan: 'Tujuan Pembelajaran (TP) wajib diisi.',
      saran: 'Isi kalimat Tujuan Pembelajaran agar tampil di kartu Galeri dan slide awal.',
    });
  }

  if (!Array.isArray(obj.slide) || obj.slide.length === 0) {
    galat.push({
      lokasi: 'Daftar Slide',
      pesan: 'Pertemuan harus memiliki minimal 1 slide.',
      saran: 'Tambahkan setidaknya satu blok slide presentasi atau game.',
    });
    return {ok: false, galat};
  }

  const semuaTipeSah = new Set<string>([...TIPE_SLIDE_MATERI, ...TIPE_SLIDE_ARENA]);
  const idSlideTerpakai = new Set<string>();

  obj.slide.forEach((sRaw, idx) => {
    const nomor = idx + 1;
    const lokasiSlide = `Slide ${nomor}`;
    if (!sRaw || typeof sRaw !== 'object' || Array.isArray(sRaw)) {
      galat.push({
        lokasi: lokasiSlide,
        pesan: 'Data slide rusak atau bukan objek.',
        saran: 'Hapus atau perbaiki entri slide ini.',
      });
      return;
    }

    const s = sRaw as Record<string, unknown>;
    if (!teksTerisi(s.id)) {
      galat.push({
        lokasi: lokasiSlide,
        pesan: 'ID slide kosong.',
        saran: 'Berikan ID unik pada slide ini.',
      });
    } else if (idSlideTerpakai.has(s.id)) {
      galat.push({
        lokasi: `${lokasiSlide} (${s.id})`,
        pesan: `ID slide "${s.id}" duplikat.`,
        saran: 'Gunakan ID berbeda untuk setiap slide.',
      });
    } else {
      idSlideTerpakai.add(s.id);
    }

    if (!teksTerisi(s.judul)) {
      galat.push({
        lokasi: lokasiSlide,
        pesan: 'Judul slide wajib diisi.',
        saran: 'Tuliskan judul slide pada formulir editor.',
      });
    }

    if (typeof s.tipe !== 'string' || !semuaTipeSah.has(s.tipe)) {
      galat.push({
        lokasi: lokasiSlide,
        pesan: `Tipe slide "${String(s.tipe ?? '')}" tidak dikenali.`,
        saran: 'Gunakan salah satu dari 12 tipe slide resmi di SPEC.md.',
      });
      return;
    }

    switch (s.tipe) {
      case 'materi':
        if (!teksTerisi(s.isi)) {
          galat.push({
            lokasi: `${lokasiSlide} (Materi)`,
            pesan: 'Teks isi materi masih kosong.',
            saran: 'Tuliskan isi materi singkat pada kolom teks.',
          });
        }
        break;
      case 'media': {
        const media = s.media as Record<string, unknown> | undefined;
        if (!media || !teksTerisi(media.data)) {
          galat.push({
            lokasi: `${lokasiSlide} (Media)`,
            pesan: 'Gambar atau video media belum dipilih.',
            saran: 'Unggah file gambar/video lokal (tersimpan sebagai Data URL offline).',
          });
        }
        break;
      }
      case 'linimasa': {
        if (!Array.isArray(s.titik) || s.titik.length < 2) {
          galat.push({
            lokasi: `${lokasiSlide} (Linimasa)`,
            pesan: 'Linimasa memerlukan minimal 2 titik peristiwa.',
            saran: 'Tambahkan minimal 2 titik tanggal beserta keterangannya.',
          });
        } else {
          s.titik.forEach((t, ti) => {
            const tr = t as Record<string, unknown>;
            if (!teksTerisi(tr?.label) || !teksTerisi(tr?.keterangan)) {
              galat.push({
                lokasi: `${lokasiSlide} (Linimasa · Titik ${ti + 1})`,
                pesan: 'Label atau keterangan titik linimasa kosong.',
                saran: 'Lengkapi tanggal/label dan keterangan peristiwa.',
              });
            }
          });
        }
        break;
      }
      case 'eksplorasi': {
        if (!Array.isArray(s.tab) || s.tab.length < 2 || s.tab.length > 5) {
          galat.push({
            lokasi: `${lokasiSlide} (Eksplorasi)`,
            pesan: 'Slide Eksplorasi harus memiliki 2 sampai 5 tab.',
            saran: 'Sesuaikan jumlah tab antara 2 hingga 5 bagian.',
          });
        } else {
          s.tab.forEach((tab, ti) => {
            const tr = tab as Record<string, unknown>;
            if (
              !teksTerisi(tr?.label) ||
              !teksTerisi(tr?.judulKonten) ||
              !teksTerisi(tr?.ringkasan)
            ) {
              galat.push({
                lokasi: `${lokasiSlide} (Eksplorasi · Tab ${ti + 1})`,
                pesan: 'Label, judul konten, atau ringkasan tab masih kosong.',
                saran: 'Lengkapi teks pada tab ini.',
              });
            }
          });
        }
        break;
      }
      case 'ungkap': {
        if (!Array.isArray(s.item) || s.item.length < 2 || s.item.length > 4) {
          galat.push({
            lokasi: `${lokasiSlide} (Ungkap Kasus)`,
            pesan: 'Slide Ungkap Kasus harus memiliki 2 sampai 4 kartu.',
            saran: 'Atur jumlah kartu kasus antara 2 hingga 4 kartu.',
          });
        } else {
          s.item.forEach((it, ii) => {
            const ir = it as Record<string, unknown>;
            if (!teksTerisi(ir?.pertanyaan) || !teksTerisi(ir?.jawaban)) {
              galat.push({
                lokasi: `${lokasiSlide} (Ungkap · Kartu ${ii + 1})`,
                pesan: 'Pertanyaan atau jawaban kartu masih kosong.',
                saran: 'Lengkapi pertanyaan pemantik dan jawaban yang akan diungkap.',
              });
            }
          });
        }
        break;
      }
      case 'kartu_kilat': {
        if (!Array.isArray(s.kartu) || s.kartu.length < 1) {
          galat.push({
            lokasi: `${lokasiSlide} (Kartu Kilat)`,
            pesan: 'Kartu Kilat harus memiliki minimal 1 kartu.',
            saran: 'Tambahkan setidaknya satu kartu depan & belakang.',
          });
        } else {
          s.kartu.forEach((k, ki) => {
            const kr = k as Record<string, unknown>;
            if (!teksTerisi(kr?.depan) || !teksTerisi(kr?.belakang)) {
              galat.push({
                lokasi: `${lokasiSlide} (Kartu Kilat · Kartu ${ki + 1})`,
                pesan: 'Teks sisi depan atau sisi belakang kartu masih kosong.',
                saran: 'Isi istilah di sisi depan dan penjelasannya di sisi belakang.',
              });
            }
          });
        }
        break;
      }
      case 'kuis_pg': {
        if (!Array.isArray(s.soal) || s.soal.length < 1) {
          galat.push({
            lokasi: `${lokasiSlide} (Kuis PG)`,
            pesan: 'Kuis PG harus memiliki minimal 1 soal.',
            saran: 'Tambahkan soal pilihan ganda (disarankan kelipatan jumlah tim).',
          });
        } else {
          s.soal.forEach((soal, si) => {
            const sr = soal as Record<string, unknown>;
            if (!teksTerisi(sr?.teks)) {
              galat.push({
                lokasi: `${lokasiSlide} (Kuis PG · Soal ${si + 1})`,
                pesan: 'Teks pertanyaan soal kosong.',
                saran: 'Isi pertanyaan soal.',
              });
            }
            const opsi = Array.isArray(sr?.opsi) ? sr.opsi : [];
            if (opsi.length < 2 || opsi.length > 4 || opsi.some((o) => !teksTerisi(o))) {
              galat.push({
                lokasi: `${lokasiSlide} (Kuis PG · Soal ${si + 1})`,
                pesan: 'Soal harus memiliki 2 sampai 4 opsi jawaban yang semuanya terisi.',
                saran: 'Lengkapi opsi jawaban atau hapus opsi kosong.',
              });
            }
            if (
              typeof sr?.kunci !== 'number' ||
              !Number.isInteger(sr.kunci) ||
              sr.kunci < 0 ||
              sr.kunci >= opsi.length
            ) {
              galat.push({
                lokasi: `${lokasiSlide} (Kuis PG · Soal ${si + 1})`,
                pesan: 'Indeks kunci jawaban tidak valid.',
                saran: 'Pilih salah satu opsi jawaban yang benar sebagai kunci.',
              });
            }
            if (!teksTerisi(sr?.pembahasan)) {
              galat.push({
                lokasi: `${lokasiSlide} (Kuis PG · Soal ${si + 1})`,
                pesan: 'Pembahasan soal wajib diisi (aturan SPEC.md).',
                saran: 'Tuliskan alasan singkat mengapa kunci jawaban benar.',
              });
            }
          });
        }
        break;
      }
      case 'jodohkan': {
        if (!Array.isArray(s.papan) || s.papan.length < 1) {
          galat.push({
            lokasi: `${lokasiSlide} (Jodohkan)`,
            pesan: 'Game Jodohkan memerlukan minimal 1 papan.',
            saran: 'Tambahkan minimal 1 papan (atau minimal 2 papan untuk Mode Tim).',
          });
        } else {
          s.papan.forEach((papan, pi) => {
            if (!Array.isArray(papan) || papan.length < 3 || papan.length > 6) {
              galat.push({
                lokasi: `${lokasiSlide} (Jodohkan · Papan ${pi + 1})`,
                pesan: 'Setiap papan Jodohkan harus berisi 3 sampai 6 pasang.',
                saran: 'Tambahkan atau kurangi pasangan agar berjumlah 3–6 pasang.',
              });
            } else {
              papan.forEach((pair, pai) => {
                const pr = pair as Record<string, unknown>;
                if (!teksTerisi(pr?.kiri) || !teksTerisi(pr?.kanan)) {
                  galat.push({
                    lokasi: `${lokasiSlide} (Jodohkan · Papan ${pi + 1} Pasang ${pai + 1})`,
                    pesan: 'Teks kolom kiri atau kanan masih kosong.',
                    saran: 'Lengkapi kedua sisi pasangan.',
                  });
                }
              });
            }
          });
        }
        break;
      }
      case 'susun_linimasa': {
        if (!Array.isArray(s.papan) || s.papan.length < 1) {
          galat.push({
            lokasi: `${lokasiSlide} (Susun Linimasa)`,
            pesan: 'Game Susun Linimasa memerlukan minimal 1 papan.',
            saran: 'Tambahkan minimal 1 papan berisi 3–6 peristiwa berurutan.',
          });
        } else {
          s.papan.forEach((papan, pi) => {
            if (!Array.isArray(papan) || papan.length < 3 || papan.length > 6) {
              galat.push({
                lokasi: `${lokasiSlide} (Susun Linimasa · Papan ${pi + 1})`,
                pesan: 'Setiap papan Susun Linimasa harus berisi 3 sampai 6 peristiwa.',
                saran: 'Atur jumlah peristiwa antara 3 hingga 6 kartu.',
              });
            } else {
              papan.forEach((ev, ei) => {
                const er = ev as Record<string, unknown>;
                if (!teksTerisi(er?.label) || !teksTerisi(er?.keterangan)) {
                  galat.push({
                    lokasi: `${lokasiSlide} (Susun Linimasa · Papan ${pi + 1} Peristiwa ${ei + 1})`,
                    pesan: 'Tanggal/label atau nama peristiwa masih kosong.',
                    saran: 'Isi label tanggal dan keterangan peristiwa.',
                  });
                }
              });
            }
          });
        }
        break;
      }
      case 'kesimpulan': {
        if (!Array.isArray(s.poin) || s.poin.length < 1 || s.poin.some((p) => !teksTerisi(p))) {
          galat.push({
            lokasi: `${lokasiSlide} (Kesimpulan)`,
            pesan: 'Slide Kesimpulan harus memiliki minimal 1 poin yang terisi.',
            saran: 'Isi poin kesimpulan utama pelajaran.',
          });
        }
        break;
      }
      case 'judul':
      case 'podium':
        break;
    }
  });

  if (galat.length > 0) {
    return {ok: false, galat};
  }

  return {ok: true, data: obj as unknown as Pertemuan};
}
