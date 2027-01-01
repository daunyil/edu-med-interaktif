import bpupkiJson from './contoh/bpupki.json';
import type {Pertemuan} from './types';

/**
 * Daftar sumber dek bawaan resmi yang ikut terpasang di Galeri offline.
 * Untuk menambah dek baru hasil penyutradaraan, cukup impor JSON deknya
 * lalu daftarkan pada array ini — sinkronisasi ke Galeri berjalan otomatis
 * secara non-destruktif.
 */
const SUMBER_KATALOG_BAWAAN: readonly Pertemuan[] = [
  bpupkiJson as Pertemuan,
];

function klonPertemuan(dek: Pertemuan): Pertemuan {
  return JSON.parse(JSON.stringify(dek)) as Pertemuan;
}

export function ambilKatalogDekBawaan(): Pertemuan[] {
  return SUMBER_KATALOG_BAWAAN.map(klonPertemuan);
}

export function adalahIdDekBawaan(
  id: string,
  katalogBawaan: readonly Pertemuan[] = SUMBER_KATALOG_BAWAAN,
): boolean {
  return katalogBawaan.some((dek) => dek.id === id);
}

export interface HasilSinkronKatalog {
  /** Daftar akhir seluruh dek (dek tersimpan + dek bawaan baru yang belum ada) */
  daftarGabungan: Pertemuan[];
  /** Hanya dek bawaan baru yang perlu ditulis ke penyimpanan lokal */
  dekBaruDitambahkan: Pertemuan[];
}

/**
 * Sinkronisasi Katalog Dek Bawaan secara NON-DESTRUKTIF:
 * 1. Dek yang sudah ada di penyimpanan guru TIDAK PERNAH ditimpa (suntingan guru aman).
 * 2. Dek bawaan yang ID-nya tercatat di `idDihapus` TIDAK dimunculkan kembali.
 * 3. Dek bawaan baru yang belum ada dan tidak dihapus akan ditambahkan otomatis.
 */
export function sinkronkanKatalogBawaan(
  dekTersimpan: readonly Pertemuan[],
  katalogBawaan: readonly Pertemuan[],
  idDihapus: readonly string[],
): HasilSinkronKatalog {
  const idSudahAda = new Set(dekTersimpan.map((d) => d.id));
  const setDihapus = new Set(idDihapus);

  const dekBaruDitambahkan: Pertemuan[] = [];
  for (const dekBawaan of katalogBawaan) {
    if (idSudahAda.has(dekBawaan.id) || setDihapus.has(dekBawaan.id)) {
      continue;
    }
    dekBaruDitambahkan.push(klonPertemuan(dekBawaan));
    idSudahAda.add(dekBawaan.id);
  }

  return {
    daftarGabungan: [...dekTersimpan, ...dekBaruDitambahkan],
    dekBaruDitambahkan,
  };
}

/**
 * Mencatat ID dek bawaan yang dihapus guru agar tidak muncul lagi saat muat ulang.
 * Penghapusan dek buatan guru sendiri tidak menambah entri sampah ke daftar ini.
 */
export function catatPenghapusanDekBawaan(
  idDihapusSebelumnya: readonly string[],
  idTarget: string,
  katalogBawaan: readonly Pertemuan[] = SUMBER_KATALOG_BAWAAN,
): string[] {
  if (!adalahIdDekBawaan(idTarget, katalogBawaan)) {
    return [...idDihapusSebelumnya];
  }
  if (idDihapusSebelumnya.includes(idTarget)) {
    return [...idDihapusSebelumnya];
  }
  return [...idDihapusSebelumnya, idTarget];
}
