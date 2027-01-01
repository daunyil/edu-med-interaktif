import * as XLSX from 'xlsx';
import type {Peristiwa, Pertemuan, Slide, Soal} from './types';
import {buatIdUnik, validasiPertemuan} from './pertemuanValidation';

export interface GalatExcel {
  sheet: string;
  baris: number;
  pesan: string;
  saran: string;
}

export type HasilImporExcel =
  | {ok: true; pertemuan: Pertemuan}
  | {ok: false; galat: GalatExcel[]};

type BarisRaw = Record<string, unknown>;

function normalisasiKunciKolom(row: BarisRaw): Record<string, string> {
  const hasil: Record<string, string> = {};
  for (const [k, v] of Object.entries(row)) {
    const kunci = k.trim().toLowerCase().replace(/\s+/g, '_');
    hasil[kunci] = v === null || v === undefined ? '' : String(v).trim();
  }
  return hasil;
}

function bacaBarisSheet(
  wb: XLSX.WorkBook,
  namaSheet: string,
): Array<{baris: number; data: Record<string, string>}> | null {
  const sheetKey = wb.SheetNames.find(
    (s) => s.trim().toLowerCase() === namaSheet.toLowerCase(),
  );
  if (!sheetKey) {
    return null;
  }
  const sheet = wb.Sheets[sheetKey];
  const rows = XLSX.utils.sheet_to_json<BarisRaw>(sheet, {
    defval: '',
    raw: false,
  });

  const hasil: Array<{baris: number; data: Record<string, string>}> = [];
  rows.forEach((raw, idx) => {
    const norm = normalisasiKunciKolom(raw);
    const adaIsi = Object.values(norm).some((v) => v.length > 0);
    if (adaIsi) {
      // Baris 1 adalah header di Excel, sehingga data pertama berada di baris 2
      hasil.push({baris: idx + 2, data: norm});
    }
  });
  return hasil;
}

function ambilKolom(
  row: Record<string, string>,
  kandidat: string[],
): string {
  for (const k of kandidat) {
    if (row[k] !== undefined && row[k] !== '') {
      return row[k];
    }
  }
  return '';
}

function parseAngkaBulat(val: string): number | null {
  if (!val) {
    return null;
  }
  const n = Number(val);
  return Number.isInteger(n) ? n : null;
}

function parseKunciPg(kunciStr: string, jumlahOpsi: number): number | null {
  const up = kunciStr.trim().toUpperCase();
  const huruf = ['A', 'B', 'C', 'D'];
  const idxHuruf = huruf.indexOf(up);
  if (idxHuruf >= 0 && idxHuruf < jumlahOpsi) {
    return idxHuruf;
  }
  const angka = parseAngkaBulat(up);
  if (angka !== null && angka >= 0 && angka < jumlahOpsi) {
    return angka;
  }
  return null;
}

/**
 * Mengurai berkas Excel (.xlsx / .xls) sesuai format resmi SPEC.md:
 * - Sheet wajib: Info, Slide
 * - Sheet opsional sesuai tipe slide: PG, Jodoh, Linimasa
 * Setiap kesalahan mengembalikan nama sheet dan nomor baris Excel (1-based).
 */
export function parseExcelPertemuan(
  buffer: ArrayBuffer | Uint8Array,
): HasilImporExcel {
  let wb: XLSX.WorkBook;
  try {
    wb = XLSX.read(buffer, {type: 'array'});
  } catch (err) {
    const detail = err instanceof Error ? err.message : String(err);
    return {
      ok: false,
      galat: [
        {
          sheet: 'Berkas Excel',
          baris: 1,
          pesan: `Gagal membaca berkas Excel: ${detail}`,
          saran: 'Pastikan berkas berformat .xlsx yang sah (bisa unduh Template Excel terlebih dahulu).',
        },
      ],
    };
  }

  const galat: GalatExcel[] = [];
  const infoRows = bacaBarisSheet(wb, 'Info');
  const slideRows = bacaBarisSheet(wb, 'Slide');

  if (!infoRows || infoRows.length === 0) {
    galat.push({
      sheet: 'Info',
      baris: 2,
      pesan: 'Sheet "Info" tidak ditemukan atau belum memiliki data pada baris 2.',
      saran: 'Buat sheet bernama "Info" dengan kolom: mapel, kelas, semester, bab, pertemuan, judul, tp.',
    });
  }

  if (!slideRows || slideRows.length === 0) {
    galat.push({
      sheet: 'Slide',
      baris: 2,
      pesan: 'Sheet "Slide" tidak ditemukan atau kosong.',
      saran: 'Buat sheet bernama "Slide" dengan kolom: id, urutan, tipe, judul, isi, file gambar.',
    });
  }

  if (galat.length > 0 || !infoRows || !slideRows) {
    return {ok: false, galat};
  }

  // 1. Parse Sheet Info (baris pertama data = baris 2)
  const infoEntry = infoRows[0];
  const info = infoEntry.data;
  const mapel = ambilKolom(info, ['mapel', 'mata_pelajaran']);
  const kelasNum = parseAngkaBulat(ambilKolom(info, ['kelas']));
  const semesterNum = parseAngkaBulat(ambilKolom(info, ['semester']));
  const babNum = parseAngkaBulat(ambilKolom(info, ['bab']));
  const pertemuanNum = parseAngkaBulat(ambilKolom(info, ['pertemuan']));
  const judulPertemuan = ambilKolom(info, ['judul', 'judul_pertemuan']);
  const tp = ambilKolom(info, ['tp', 'tujuan_pembelajaran']);

  if (!mapel) {
    galat.push({
      sheet: 'Info',
      baris: infoEntry.baris,
      pesan: 'Kolom "mapel" kosong.',
      saran: 'Isi mata pelajaran, misalnya Pendidikan Pancasila.',
    });
  }
  if (kelasNum !== 7 && kelasNum !== 8 && kelasNum !== 9) {
    galat.push({
      sheet: 'Info',
      baris: infoEntry.baris,
      pesan: 'Kolom "kelas" harus bernilai 7, 8, atau 9.',
      saran: 'Ubah nilai kolom kelas menjadi 7, 8, atau 9.',
    });
  }
  if (semesterNum !== 1 && semesterNum !== 2) {
    galat.push({
      sheet: 'Info',
      baris: infoEntry.baris,
      pesan: 'Kolom "semester" harus bernilai 1 atau 2.',
      saran: 'Isi angka 1 atau 2 pada kolom semester.',
    });
  }
  if (babNum === null || babNum < 1) {
    galat.push({
      sheet: 'Info',
      baris: infoEntry.baris,
      pesan: 'Kolom "bab" harus bilangan bulat >= 1.',
      saran: 'Isi nomor bab dengan angka bulat positif.',
    });
  }
  if (pertemuanNum === null || pertemuanNum < 1) {
    galat.push({
      sheet: 'Info',
      baris: infoEntry.baris,
      pesan: 'Kolom "pertemuan" harus bilangan bulat >= 1.',
      saran: 'Isi nomor pertemuan dengan angka bulat positif.',
    });
  }
  if (!judulPertemuan) {
    galat.push({
      sheet: 'Info',
      baris: infoEntry.baris,
      pesan: 'Kolom "judul" kosong.',
      saran: 'Tuliskan judul pertemuan di sheet Info baris 2.',
    });
  }
  if (!tp) {
    galat.push({
      sheet: 'Info',
      baris: infoEntry.baris,
      pesan: 'Kolom "tp" (Tujuan Pembelajaran) kosong.',
      saran: 'Tuliskan Tujuan Pembelajaran pada kolom tp di sheet Info baris 2.',
    });
  }

  // 2. Parse Sheet PG, Jodoh, Linimasa menjadi map berdasarkan id_slide
  const pgBySlide = new Map<string, Soal[]>();
  const pgRows = bacaBarisSheet(wb, 'PG') ?? [];
  for (const row of pgRows) {
    const idSlide = ambilKolom(row.data, ['id_slide', 'id']);
    const teks = ambilKolom(row.data, ['soal', 'teks', 'pertanyaan']);
    const opsiA = ambilKolom(row.data, ['opsi_a', 'a']);
    const opsiB = ambilKolom(row.data, ['opsi_b', 'b']);
    const opsiC = ambilKolom(row.data, ['opsi_c', 'c']);
    const opsiD = ambilKolom(row.data, ['opsi_d', 'd']);
    const opsi = [opsiA, opsiB, opsiC, opsiD].filter((o) => o.length > 0);
    const kunciStr = ambilKolom(row.data, ['kunci', 'jawaban']);
    const pembahasan = ambilKolom(row.data, ['pembahasan']);
    const detikRaw = ambilKolom(row.data, ['detik', 'timer']);

    if (!idSlide) {
      galat.push({
        sheet: 'PG',
        baris: row.baris,
        pesan: 'Kolom "id_slide" kosong.',
        saran: 'Isi "id_slide" sesuai kolom "id" pada sheet Slide.',
      });
      continue;
    }
    if (!teks) {
      galat.push({
        sheet: 'PG',
        baris: row.baris,
        pesan: 'Kolom "soal" kosong.',
        saran: 'Tuliskan pertanyaan soal pada baris ini.',
      });
    }
    if (opsi.length < 2) {
      galat.push({
        sheet: 'PG',
        baris: row.baris,
        pesan: 'Minimal 2 opsi jawaban (opsi A dan opsi B) wajib diisi.',
        saran: 'Isi minimal kolom opsi A dan opsi B.',
      });
    }
    const kunci = parseKunciPg(kunciStr, opsi.length);
    if (kunci === null) {
      galat.push({
        sheet: 'PG',
        baris: row.baris,
        pesan: `Kolom "kunci" ("${kunciStr}") tidak sah untuk ${opsi.length} opsi.`,
        saran: 'Isi kolom kunci dengan huruf A, B, C, atau D yang sesuai opsi terisi.',
      });
    }
    if (!pembahasan) {
      galat.push({
        sheet: 'PG',
        baris: row.baris,
        pesan: 'Kolom "pembahasan" wajib diisi.',
        saran: 'Tuliskan penjelasan singkat untuk tampil pada fase buka Kuis PG.',
      });
    }
    let detik: number | undefined;
    if (detikRaw) {
      const d = parseAngkaBulat(detikRaw);
      if (d === null || d < 5 || d > 300) {
        galat.push({
          sheet: 'PG',
          baris: row.baris,
          pesan: `Kolom "detik" ("${detikRaw}") tidak valid.`,
          saran: 'Kosongkan (bawaan 30 detik) atau isi bilangan bulat 5 sampai 300.',
        });
      } else {
        detik = d;
      }
    }

    if (kunci !== null && teks && opsi.length >= 2 && pembahasan) {
      const list = pgBySlide.get(idSlide) ?? [];
      list.push({teks, opsi, kunci, pembahasan, ...(detik ? {detik} : {})});
      pgBySlide.set(idSlide, list);
    }
  }

  const jodohBySlide = new Map<string, Map<number, {kiri: string; kanan: string}[]>>();
  const jodohRows = bacaBarisSheet(wb, 'Jodoh') ?? [];
  for (const row of jodohRows) {
    const idSlide = ambilKolom(row.data, ['id_slide', 'id']);
    const papanNum = parseAngkaBulat(ambilKolom(row.data, ['papan']));
    const kiri = ambilKolom(row.data, ['kiri']);
    const kanan = ambilKolom(row.data, ['kanan']);

    if (!idSlide) {
      galat.push({
        sheet: 'Jodoh',
        baris: row.baris,
        pesan: 'Kolom "id_slide" kosong.',
        saran: 'Isi "id_slide" sesuai kolom "id" pada sheet Slide.',
      });
      continue;
    }
    if (papanNum === null || papanNum < 1) {
      galat.push({
        sheet: 'Jodoh',
        baris: row.baris,
        pesan: 'Kolom "papan" harus bilangan bulat >= 1.',
        saran: 'Isi nomor papan (misalnya 1 atau 2).',
      });
    }
    if (!kiri || !kanan) {
      galat.push({
        sheet: 'Jodoh',
        baris: row.baris,
        pesan: 'Kolom "kiri" dan "kanan" wajib diisi keduanya.',
        saran: 'Lengkapi pasangan teks kiri dan kanan.',
      });
    }
    if (papanNum !== null && papanNum >= 1 && kiri && kanan) {
      const byPapan = jodohBySlide.get(idSlide) ?? new Map();
      const arr = byPapan.get(papanNum) ?? [];
      arr.push({kiri, kanan});
      byPapan.set(papanNum, arr);
      jodohBySlide.set(idSlide, byPapan);
    }
  }

  const linimasaBySlide = new Map<string, Map<number, Peristiwa[]>>();
  const linimasaRows = bacaBarisSheet(wb, 'Linimasa') ?? [];
  for (const row of linimasaRows) {
    const idSlide = ambilKolom(row.data, ['id_slide', 'id']);
    const papanRaw = ambilKolom(row.data, ['papan']);
    const papanNum = papanRaw ? parseAngkaBulat(papanRaw) : 1;
    const urutanNum = parseAngkaBulat(ambilKolom(row.data, ['urutan']));
    const label = ambilKolom(row.data, ['label', 'tanggal']);
    const keterangan = ambilKolom(row.data, ['keterangan', 'peristiwa']);

    if (!idSlide) {
      galat.push({
        sheet: 'Linimasa',
        baris: row.baris,
        pesan: 'Kolom "id_slide" kosong.',
        saran: 'Isi "id_slide" sesuai kolom "id" pada sheet Slide.',
      });
      continue;
    }
    if (papanNum === null || papanNum < 1) {
      galat.push({
        sheet: 'Linimasa',
        baris: row.baris,
        pesan: 'Kolom "papan" harus bilangan bulat >= 1.',
        saran: 'Isi angka papan (1, 2, dst.) atau kosongkan untuk slide linimasa materi.',
      });
    }
    if (urutanNum === null || urutanNum < 1) {
      galat.push({
        sheet: 'Linimasa',
        baris: row.baris,
        pesan: 'Kolom "urutan" harus bilangan bulat >= 1.',
        saran: 'Isi nomor urut kronologis mulai dari 1.',
      });
    }
    if (!label || !keterangan) {
      galat.push({
        sheet: 'Linimasa',
        baris: row.baris,
        pesan: 'Kolom "label" dan "keterangan" wajib diisi.',
        saran: 'Lengkapi tanggal/label serta nama peristiwa.',
      });
    }
    if (papanNum !== null && papanNum >= 1 && urutanNum !== null && urutanNum >= 1 && label && keterangan) {
      const byPapan = linimasaBySlide.get(idSlide) ?? new Map();
      const arr = byPapan.get(papanNum) ?? [];
      arr.push({urutan: urutanNum, label, keterangan});
      byPapan.set(papanNum, arr);
      linimasaBySlide.set(idSlide, byPapan);
    }
  }

  // 3. Parse Sheet Slide dan urutkan sesuai kolom urutan
  const slideEntries = slideRows
    .map((row, idx) => {
      const urutanVal = parseAngkaBulat(ambilKolom(row.data, ['urutan']));
      if (ambilKolom(row.data, ['urutan']) && urutanVal === null) {
        galat.push({
          sheet: 'Slide',
          baris: row.baris,
          pesan: 'Kolom "urutan" harus berupa angka bulat.',
          saran: 'Isi angka urutan 1, 2, 3, dan seterusnya.',
        });
      }
      return {
        baris: row.baris,
        urutan: urutanVal ?? idx + 1,
        data: row.data,
      };
    })
    .sort((a, b) => a.urutan - b.urutan);

  const slides: Slide[] = [];
  const idSlideSet = new Set<string>();

  for (const entry of slideEntries) {
    const id = ambilKolom(entry.data, ['id']);
    const tipe = ambilKolom(entry.data, ['tipe']).toLowerCase();
    const judul = ambilKolom(entry.data, ['judul']);
    const isi = ambilKolom(entry.data, ['isi']);
    const fileGambar = ambilKolom(entry.data, ['file_gambar', 'gambar', 'media']);

    if (!id) {
      galat.push({
        sheet: 'Slide',
        baris: entry.baris,
        pesan: 'Kolom "id" slide kosong.',
        saran: 'Berikan ID unik, misalnya s1-judul atau s2-materi.',
      });
      continue;
    }
    if (idSlideSet.has(id)) {
      galat.push({
        sheet: 'Slide',
        baris: entry.baris,
        pesan: `ID slide "${id}" sudah dipakai di baris sebelumnya.`,
        saran: 'Pastikan setiap slide memiliki ID yang berbeda.',
      });
      continue;
    }
    idSlideSet.add(id);

    if (!judul) {
      galat.push({
        sheet: 'Slide',
        baris: entry.baris,
        pesan: 'Kolom "judul" slide kosong.',
        saran: 'Isi judul slide pada baris ini.',
      });
      continue;
    }

    switch (tipe) {
      case 'judul':
        slides.push({
          id,
          tipe: 'judul',
          judul,
          ...(isi ? {subjudul: isi} : {}),
        });
        break;
      case 'materi':
        if (!isi) {
          galat.push({
            sheet: 'Slide',
            baris: entry.baris,
            pesan: 'Slide bertipe "materi" wajib memiliki teks pada kolom "isi".',
            saran: 'Tuliskan ringkasan materi pada kolom isi.',
          });
        } else {
          slides.push({
            id,
            tipe: 'materi',
            judul,
            isi,
            ...(fileGambar.startsWith('data:')
              ? {gambar: {jenis: 'gambar', data: fileGambar, alt: judul}}
              : {}),
          });
        }
        break;
      case 'media':
        if (!fileGambar.startsWith('data:')) {
          galat.push({
            sheet: 'Slide',
            baris: entry.baris,
            pesan: 'Slide "media" membutuhkan Data URL gambar offline pada kolom "file gambar" (atau tambahkan gambar lewat Editor setelah impor).',
            saran: 'Gunakan tipe "materi" dulu di Excel, atau masukkan Data URL gambar (data:image/...).',
          });
        } else {
          slides.push({
            id,
            tipe: 'media',
            judul,
            media: {jenis: 'gambar', data: fileGambar, alt: isi || judul},
          });
        }
        break;
      case 'linimasa': {
        const byPapan = linimasaBySlide.get(id);
        const titik = byPapan
          ? Array.from(byPapan.values())
              .flat()
              .sort((a, b) => a.urutan - b.urutan)
          : [];
        if (titik.length < 2) {
          galat.push({
            sheet: 'Linimasa',
            baris: entry.baris,
            pesan: `Slide linimasa "${id}" membutuhkan minimal 2 baris di sheet "Linimasa".`,
            saran: `Tambahkan minimal 2 baris dengan id_slide="${id}" di sheet Linimasa.`,
          });
        } else {
          slides.push({id, tipe: 'linimasa', judul, titik});
        }
        break;
      }
      case 'kuis_pg': {
        const soal = pgBySlide.get(id) ?? [];
        if (soal.length === 0) {
          galat.push({
            sheet: 'PG',
            baris: entry.baris,
            pesan: `Slide kuis_pg "${id}" belum memiliki soal di sheet "PG".`,
            saran: `Tambahkan soal dengan id_slide="${id}" pada sheet PG.`,
          });
        } else {
          slides.push({id, tipe: 'kuis_pg', judul, soal});
        }
        break;
      }
      case 'jodohkan': {
        const byPapan = jodohBySlide.get(id);
        const papan = byPapan
          ? Array.from(byPapan.entries())
              .sort((a, b) => a[0] - b[0])
              .map(([, list]) => list)
          : [];
        if (papan.length === 0) {
          galat.push({
            sheet: 'Jodoh',
            baris: entry.baris,
            pesan: `Slide jodohkan "${id}" belum memiliki pasangan di sheet "Jodoh".`,
            saran: `Tambahkan minimal 1 papan (3–6 pasang) dengan id_slide="${id}" di sheet Jodoh.`,
          });
        } else {
          papan.forEach((p, pi) => {
            if (p.length < 3 || p.length > 6) {
              galat.push({
                sheet: 'Jodoh',
                baris: entry.baris,
                pesan: `Slide "${id}" papan ${pi + 1} memiliki ${p.length} pasang (harus 3–6 pasang).`,
                saran: 'Sesuaikan jumlah baris pasangan pada papan tersebut menjadi 3 sampai 6.',
              });
            }
          });
          slides.push({id, tipe: 'jodohkan', judul, papan});
        }
        break;
      }
      case 'susun_linimasa': {
        const byPapan = linimasaBySlide.get(id);
        const papan = byPapan
          ? Array.from(byPapan.entries())
              .sort((a, b) => a[0] - b[0])
              .map(([, list]) => [...list].sort((a, b) => a.urutan - b.urutan))
          : [];
        if (papan.length === 0) {
          galat.push({
            sheet: 'Linimasa',
            baris: entry.baris,
            pesan: `Slide susun_linimasa "${id}" belum memiliki peristiwa di sheet "Linimasa".`,
            saran: `Tambahkan minimal 1 papan (3–6 peristiwa) dengan id_slide="${id}" di sheet Linimasa.`,
          });
        } else {
          papan.forEach((p, pi) => {
            if (p.length < 3 || p.length > 6) {
              galat.push({
                sheet: 'Linimasa',
                baris: entry.baris,
                pesan: `Slide "${id}" papan ${pi + 1} memiliki ${p.length} peristiwa (harus 3–6 peristiwa).`,
                saran: 'Sesuaikan jumlah peristiwa pada papan tersebut menjadi 3 sampai 6.',
              });
            }
          });
          slides.push({id, tipe: 'susun_linimasa', judul, papan});
        }
        break;
      }
      case 'podium':
        slides.push({id, tipe: 'podium', judul});
        break;
      case 'kesimpulan': {
        const bagian = isi.split('||').map((s) => s.trim());
        const poin = (bagian[0] ?? '')
          .split(/\n|;/)
          .map((p) => p.trim())
          .filter((p) => p.length > 0);
        const refleksi = bagian[1] ? bagian[1] : undefined;
        if (poin.length === 0) {
          galat.push({
            sheet: 'Slide',
            baris: entry.baris,
            pesan: 'Slide "kesimpulan" wajib memiliki minimal 1 poin di kolom "isi" (pisahkan dengan ; atau baris baru).',
            saran: 'Isi poin kesimpulan dipisah titik koma (;) dan opsional refleksi setelah ||.',
          });
        } else {
          slides.push({
            id,
            tipe: 'kesimpulan',
            judul,
            poin,
            ...(refleksi ? {refleksi} : {}),
          });
        }
        break;
      }
      case 'eksplorasi':
      case 'ungkap':
      case 'kartu_kilat': {
        // Mendukung JSON ringkas pada kolom isi jika diekspor dari aplikasi
        try {
          const parsed = JSON.parse(isi);
          if (tipe === 'eksplorasi' && Array.isArray(parsed)) {
            slides.push({id, tipe: 'eksplorasi', judul, tab: parsed});
          } else if (tipe === 'ungkap' && Array.isArray(parsed)) {
            slides.push({id, tipe: 'ungkap', judul, item: parsed});
          } else if (tipe === 'kartu_kilat' && Array.isArray(parsed)) {
            slides.push({id, tipe: 'kartu_kilat', judul, kartu: parsed});
          } else {
            throw new Error('Format daftar item tidak valid.');
          }
        } catch {
          galat.push({
            sheet: 'Slide',
            baris: entry.baris,
            pesan: `Slide bertipe "${tipe}" pada kolom "isi" belum memuat format daftar JSON yang sah.`,
            saran: 'Gunakan Ekspor Excel dari aplikasi sebagai patokan, atau susun slide interaktif ini lewat Editor.',
          });
        }
        break;
      }
      case 'hotspot': {
        try {
          const parsed = JSON.parse(isi) as Record<string, unknown>;
          const gambarData =
            fileGambar.startsWith('data:')
              ? fileGambar
              : typeof parsed.gambarData === 'string'
                ? parsed.gambarData
                : '';
          if (
            (parsed.mode === 'label' || parsed.mode === 'perjalanan') &&
            Array.isArray(parsed.titik) &&
            gambarData.startsWith('data:')
          ) {
            slides.push({
              id,
              tipe: 'hotspot',
              judul,
              ...(typeof parsed.subjudul === 'string' && parsed.subjudul
                ? {subjudul: parsed.subjudul}
                : {}),
              mode: parsed.mode,
              ...(typeof parsed.ikonPengelana === 'string'
                ? {
                    ikonPengelana: parsed.ikonPengelana as
                      | 'pesawat'
                      | 'kapal'
                      | 'roket'
                      | 'tetes_air'
                      | 'penjelajah',
                  }
                : {}),
              gambar: {
                jenis: 'gambar',
                data: gambarData,
                alt:
                  typeof parsed.alt === 'string' && parsed.alt
                    ? parsed.alt
                    : judul,
              },
              titik: parsed.titik,
            });
          } else {
            throw new Error('Struktur hotspot tidak lengkap.');
          }
        } catch {
          galat.push({
            sheet: 'Slide',
            baris: entry.baris,
            pesan: 'Slide bertipe "hotspot" memerlukan format JSON valid pada kolom "isi" dan gambar offline.',
            saran: 'Gunakan Ekspor Excel dari aplikasi sebagai patokan atau sunting lewat Studio Editor.',
          });
        }
        break;
      }
      case 'sortir_kategori': {
        try {
          const parsed = JSON.parse(isi);
          if (Array.isArray(parsed)) {
            slides.push({
              id,
              tipe: 'sortir_kategori',
              judul,
              papan: parsed,
            });
          } else {
            throw new Error('Format papan sortir tidak valid.');
          }
        } catch {
          galat.push({
            sheet: 'Slide',
            baris: entry.baris,
            pesan: 'Slide bertipe "sortir_kategori" pada kolom "isi" belum memuat format papan JSON yang sah.',
            saran: 'Gunakan Ekspor Excel dari aplikasi atau sunting lewat Studio Editor.',
          });
        }
        break;
      }
      default:
        galat.push({
          sheet: 'Slide',
          baris: entry.baris,
          pesan: `Tipe slide "${tipe || '(kosong)'}" tidak dikenali.`,
          saran: 'Gunakan tipe: judul, materi, linimasa, hotspot, kuis_pg, jodohkan, susun_linimasa, sortir_kategori, podium, kesimpulan, eksplorasi, ungkap, atau kartu_kilat.',
        });
    }
  }

  if (galat.length > 0) {
    return {ok: false, galat};
  }

  const kandidat: Pertemuan = {
    versi: 1,
    id: buatIdUnik('impor-xlsx'),
    mapel,
    kelas: kelasNum as 7 | 8 | 9,
    semester: semesterNum as 1 | 2,
    bab: babNum!,
    pertemuan: pertemuanNum!,
    judul: judulPertemuan,
    tp,
    slide: slides,
  };

  const cek = validasiPertemuan(kandidat);
  if (!cek.ok) {
    return {
      ok: false,
      galat: cek.galat.map((g) => ({
        sheet: g.lokasi,
        baris: 2,
        pesan: g.pesan,
        saran: g.saran,
      })),
    };
  }

  return {ok: true, pertemuan: cek.data};
}

/**
 * Mengekspor sebuah Pertemuan menjadi file workbook Excel (.xlsx) offline
 * sesuai susunan 5 sheet resmi SPEC.md: Info, Slide, PG, Jodoh, Linimasa.
 */
export function eksporPertemuanKeExcel(pertemuan: Pertemuan): Uint8Array {
  const wb = XLSX.utils.book_new();

  // Sheet 1: Info
  const infoSheet = XLSX.utils.json_to_sheet([
    {
      mapel: pertemuan.mapel,
      kelas: pertemuan.kelas,
      semester: pertemuan.semester,
      bab: pertemuan.bab,
      pertemuan: pertemuan.pertemuan,
      judul: pertemuan.judul,
      tp: pertemuan.tp,
    },
  ]);
  XLSX.utils.book_append_sheet(wb, infoSheet, 'Info');

  // Sheet 2..5
  const slideRows: Record<string, unknown>[] = [];
  const pgRows: Record<string, unknown>[] = [];
  const jodohRows: Record<string, unknown>[] = [];
  const linimasaRows: Record<string, unknown>[] = [];

  pertemuan.slide.forEach((s, idx) => {
    let isi = '';
    let fileGambar = '';

    if (s.tipe === 'judul') {
      isi = s.subjudul ?? '';
    } else if (s.tipe === 'materi') {
      isi = s.isi;
    } else if (s.tipe === 'kesimpulan') {
      isi = s.refleksi ? `${s.poin.join('; ')} || ${s.refleksi}` : s.poin.join('; ');
    } else if (s.tipe === 'eksplorasi') {
      isi = JSON.stringify(s.tab);
    } else if (s.tipe === 'ungkap') {
      isi = JSON.stringify(s.item);
    } else if (s.tipe === 'kartu_kilat') {
      isi = JSON.stringify(s.kartu);
    } else if (s.tipe === 'hotspot') {
      isi = JSON.stringify({
        mode: s.mode,
        ikonPengelana: s.ikonPengelana,
        subjudul: s.subjudul,
        alt: s.gambar.alt,
        titik: s.titik,
      });
      if (s.gambar.data.length <= 32000) {
        fileGambar = s.gambar.data;
      }
    } else if (s.tipe === 'sortir_kategori') {
      isi = JSON.stringify(s.papan);
    } else if (s.tipe === 'media') {
      isi = s.media.alt;
    }

    slideRows.push({
      id: s.id,
      urutan: idx + 1,
      tipe: s.tipe,
      judul: s.judul,
      isi,
      'file gambar': fileGambar,
    });

    if (s.tipe === 'kuis_pg') {
      const huruf = ['A', 'B', 'C', 'D'];
      s.soal.forEach((soal) => {
        pgRows.push({
          id_slide: s.id,
          soal: soal.teks,
          'opsi A': soal.opsi[0] ?? '',
          'opsi B': soal.opsi[1] ?? '',
          'opsi C': soal.opsi[2] ?? '',
          'opsi D': soal.opsi[3] ?? '',
          kunci: huruf[soal.kunci] ?? 'A',
          pembahasan: soal.pembahasan,
          detik: soal.detik ?? 30,
        });
      });
    } else if (s.tipe === 'jodohkan') {
      s.papan.forEach((papan, pi) => {
        papan.forEach((pair) => {
          jodohRows.push({
            id_slide: s.id,
            papan: pi + 1,
            kiri: pair.kiri,
            kanan: pair.kanan,
          });
        });
      });
    } else if (s.tipe === 'linimasa') {
      s.titik.forEach((t) => {
        linimasaRows.push({
          id_slide: s.id,
          papan: 1,
          urutan: t.urutan,
          label: t.label,
          keterangan: t.keterangan,
        });
      });
    } else if (s.tipe === 'susun_linimasa') {
      s.papan.forEach((papan, pi) => {
        papan.forEach((t) => {
          linimasaRows.push({
            id_slide: s.id,
            papan: pi + 1,
            urutan: t.urutan,
            label: t.label,
            keterangan: t.keterangan,
          });
        });
      });
    }
  });

  XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(slideRows), 'Slide');
  XLSX.utils.book_append_sheet(
    wb,
    XLSX.utils.json_to_sheet(
      pgRows.length > 0
        ? pgRows
        : [
            {
              id_slide: '',
              soal: '',
              'opsi A': '',
              'opsi B': '',
              'opsi C': '',
              'opsi D': '',
              kunci: '',
              pembahasan: '',
              detik: '',
            },
          ],
    ),
    'PG',
  );
  XLSX.utils.book_append_sheet(
    wb,
    XLSX.utils.json_to_sheet(
      jodohRows.length > 0
        ? jodohRows
        : [{id_slide: '', papan: '', kiri: '', kanan: ''}],
    ),
    'Jodoh',
  );
  XLSX.utils.book_append_sheet(
    wb,
    XLSX.utils.json_to_sheet(
      linimasaRows.length > 0
        ? linimasaRows
        : [{id_slide: '', papan: '', urutan: '', label: '', keterangan: ''}],
    ),
    'Linimasa',
  );

  return XLSX.write(wb, {type: 'array', bookType: 'xlsx'}) as Uint8Array;
}

/**
 * Menghasilkan berkas template Excel (.xlsx) resmi siap isi dan langsung lolos impor.
 * Memuat contoh Info, Slide, Kuis PG, Jodohkan, dan Linimasa.
 */
export function buatTemplateExcel(): Uint8Array {
  const contoh: Pertemuan = {
    versi: 1,
    id: 'template-norma-kelas7',
    mapel: 'Pendidikan Pancasila',
    kelas: 7,
    semester: 1,
    bab: 2,
    pertemuan: 1,
    judul: 'Norma dalam Kehidupan Bermasyarakat',
    tp: 'Peserta didik mampu membedakan macam-macam norma dan contoh penerapannya di lingkungan sekolah dan masyarakat.',
    slide: [
      {
        id: 's1',
        tipe: 'judul',
        judul: 'Norma dalam Kehidupan Bermasyarakat',
        subjudul: 'Pendidikan Pancasila · Kelas 7 · Bab 2 · Pertemuan 1',
      },
      {
        id: 's2',
        tipe: 'materi',
        judul: 'Apa Itu Norma?',
        isi: 'Norma adalah aturan atau kaidah yang disepakati bersama untuk mengatur tingkah laku manusia agar tercipta ketertiban dan keadilan.',
      },
      {
        id: 's3',
        tipe: 'linimasa',
        judul: 'Tahap Terbentuknya Aturan',
        titik: [
          {urutan: 1, label: 'Kebiasaan', keterangan: 'Perilaku baik yang dilakukan berulang.'},
          {urutan: 2, label: 'Kesepakatan', keterangan: 'Disetujui bersama oleh warga masyarakat.'},
          {urutan: 3, label: 'Aturan Tertulis', keterangan: 'Disahkan menjadi peraturan resmi.'},
        ],
      },
      {
        id: 's4',
        tipe: 'kuis_pg',
        judul: 'Kuis Pemahaman Norma',
        soal: [
          {
            teks: 'Norma yang bersumber dari hati nurani manusia disebut norma ...',
            opsi: ['Agama', 'Kesusilaan', 'Kesopanan', 'Hukum'],
            kunci: 1,
            pembahasan: 'Norma kesusilaan berasal dari suara hati nurani yang membedakan perbuatan baik dan buruk.',
            detik: 30,
          },
          {
            teks: 'Sanksi tegas dan memaksa berupa denda atau pidana merupakan ciri norma ...',
            opsi: ['Kesopanan', 'Kesusilaan', 'Hukum', 'Adat'],
            kunci: 2,
            pembahasan: 'Norma hukum dibuat oleh lembaga negara berwenang dan memiliki sanksi tegas serta memaksa.',
            detik: 30,
          },
        ],
      },
      {
        id: 's5',
        tipe: 'jodohkan',
        judul: 'Pasangkan Norma dan Sumbernya',
        papan: [
          [
            {kiri: 'Norma Agama', kanan: 'Wahyu Tuhan YME'},
            {kiri: 'Norma Kesusilaan', kanan: 'Hati nurani manusia'},
            {kiri: 'Norma Hukum', kanan: 'Lembaga negara'},
          ],
        ],
      },
      {
        id: 's6',
        tipe: 'susun_linimasa',
        judul: 'Urutkan Proses Musyawarah Kelas',
        papan: [
          [
            {urutan: 1, label: 'Tahap 1', keterangan: 'Menyampaikan usul masalah kelas'},
            {urutan: 2, label: 'Tahap 2', keterangan: 'Berdiskusi dengan tertib dan adil'},
            {urutan: 3, label: 'Tahap 3', keterangan: 'Menyepakati keputusan bersama'},
          ],
        ],
      },
      {
        id: 's7',
        tipe: 'podium',
        judul: 'Podium Juara',
      },
      {
        id: 's8',
        tipe: 'kesimpulan',
        judul: 'Kesimpulan',
        poin: [
          'Norma menjaga ketertiban, keamanan, dan keadilan bersama.',
          'Ada empat norma utama: agama, kesusilaan, kesopanan, dan hukum.',
        ],
        refleksi: 'Norma mana yang paling sering kamu terapkan hari ini di sekolah?',
      },
    ],
  };

  return eksporPertemuanKeExcel(contoh);
}

