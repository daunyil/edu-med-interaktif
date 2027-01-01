import {
  ambilKatalogDekBawaan,
  catatPenghapusanDekBawaan,
  sinkronkanKatalogBawaan,
} from './katalogDekBawaan';
import {
  buatIdUnik,
  buatSlideDefault,
  validasiPertemuan,
  type GalatValidasiPertemuan,
  type HasilValidasiPertemuan,
} from './pertemuanValidation';
import {
  bukaDatabasePid,
  STORE_DEK,
  STORE_META,
  type HasilStorage,
} from './storage';
import type {Pertemuan, Slide} from './types';

const KEY_DEK_BAWAAN_DIHAPUS = 'dek_bawaan_dihapus';

export interface AmplopDekJsonV1 {
  versi: 1;
  dieksporPada: string;
  dek: Pertemuan;
}

export interface PatchMetadataDek {
  judul: string;
  mapel: string;
  kelas: 7 | 8 | 9;
  semester: 1 | 2;
  bab: number;
  pertemuan: number;
  tp: string;
}

export interface RingkasanDekGaleri {
  konteksBaris: string;
  teksRingkas: string;
  punyaGame: boolean;
  jumlahSlide: number;
  jumlahSlideMateri: number;
  jumlahSlideGame: number;
}

export type HasilImporDekV1 =
  | {ok: true; dek: Pertemuan; bentrokId: boolean}
  | {ok: false; galat: GalatValidasiPertemuan[]};

export interface FilterDekSederhana {
  cari: string;
  mapel: string;
  kelas: '' | '7' | '8' | '9';
}

const TIPE_GAME_INTERAKTIF: readonly Slide['tipe'][] = [
  'kuis_pg',
  'jodohkan',
  'susun_linimasa',
  'sortir_kategori',
];

function klonDek(dek: Pertemuan): Pertemuan {
  return JSON.parse(JSON.stringify(dek)) as Pertemuan;
}

/**
 * Satu dek bawaan lengkap (BPUPKI) sebagai satu alur pertemuan utuh.
 */
export function buatDekBawaanTunggal(): Pertemuan {
  const katalog = ambilKatalogDekBawaan();
  return klonDek(katalog[0]);
}

/**
 * Membuat kerangka dek baru yang langsung sah dan siap disunting guru
 * (Slide Judul + Slide Materi + Slide Kuis PG).
 */
export function buatDekBaruKerangka(): Pertemuan {
  const slideMateri = buatSlideDefault('materi');
  const slideKuis = buatSlideDefault('kuis_pg');
  const slideJudul: Slide = {
    id: buatIdUnik('s-judul'),
    tipe: 'judul',
    judul: 'Pertemuan Baru',
    subjudul: 'Pendidikan Pancasila · Kelas 7 · Bab 1',
  };
  return {
    versi: 1,
    id: buatIdUnik('dek'),
    mapel: 'Pendidikan Pancasila',
    kelas: 7,
    semester: 1,
    bab: 1,
    pertemuan: 1,
    judul: 'Pertemuan Baru',
    tp: 'Peserta didik mampu memahami konsep utama yang dibahas pada pertemuan ini.',
    slide: [slideJudul, slideMateri, slideKuis],
  };
}

export function dekPunyaAktivitasGame(dek: Pertemuan): boolean {
  return dek.slide.some((s) =>
    (TIPE_GAME_INTERAKTIF as readonly string[]).includes(s.tipe),
  );
}

export function ringkasDekUntukGaleri(dek: Pertemuan): RingkasanDekGaleri {
  const jumlahSlide = dek.slide.length;
  const jumlahSlideGame = dek.slide.filter((s) =>
    (TIPE_GAME_INTERAKTIF as readonly string[]).includes(s.tipe),
  ).length;
  const jumlahSlideMateri = dek.slide.filter(
    (s) =>
      !(TIPE_GAME_INTERAKTIF as readonly string[]).includes(s.tipe) &&
      s.tipe !== 'podium',
  ).length;
  const punyaGame = jumlahSlideGame > 0;
  const punyaMateriInti = dek.slide.some(
    (s) =>
      !(TIPE_GAME_INTERAKTIF as readonly string[]).includes(s.tipe) &&
      s.tipe !== 'podium' &&
      s.tipe !== 'judul' &&
      s.tipe !== 'kesimpulan',
  );

  let labelIsi = 'Materi';
  if (punyaGame && punyaMateriInti) {
    labelIsi = 'Materi & Kuis';
  } else if (punyaGame) {
    labelIsi = 'Kuis & Permainan';
  }

  return {
    konteksBaris: `${dek.mapel} · Kelas ${dek.kelas} · Pertemuan ${dek.pertemuan}`,
    teksRingkas: `${jumlahSlide} slide · ${labelIsi}`,
    punyaGame,
    jumlahSlide,
    jumlahSlideMateri,
    jumlahSlideGame,
  };
}

/**
 * Kontrak Desain UI Anti-Padat:
 * Baris filter Mapel/Kelas disembunyikan otomatis saat seluruh dek berasal
 * dari <= 1 mapel DAN <= 1 kelas.
 */
export function harusTampilkanFilterAdaptif(
  daftar: readonly Pertemuan[],
): boolean {
  const mapelUnik = new Set<string>();
  const kelasUnik = new Set<number>();
  for (const dek of daftar) {
    const m = dek.mapel.trim().toLowerCase();
    if (m.length > 0) {
      mapelUnik.add(m);
    }
    kelasUnik.add(dek.kelas);
  }
  return mapelUnik.size > 1 || kelasUnik.size > 1;
}

export function ambilOpsiFilterGaleri(daftar: readonly Pertemuan[]): {
  daftarMapel: string[];
  daftarKelas: Array<7 | 8 | 9>;
} {
  const mapelMap = new Map<string, string>();
  const kelasSet = new Set<7 | 8 | 9>();
  for (const dek of daftar) {
    const rapi = dek.mapel.trim();
    if (rapi && !mapelMap.has(rapi.toLowerCase())) {
      mapelMap.set(rapi.toLowerCase(), rapi);
    }
    kelasSet.add(dek.kelas);
  }
  return {
    daftarMapel: Array.from(mapelMap.values()).sort((a, b) =>
      a.localeCompare(b, 'id'),
    ),
    daftarKelas: Array.from(kelasSet).sort((a, b) => a - b),
  };
}

export function filterDekGaleri(
  daftar: readonly Pertemuan[],
  filter: FilterDekSederhana,
): Pertemuan[] {
  const cari = filter.cari.trim().toLowerCase();
  const mapel = filter.mapel.trim().toLowerCase();
  return daftar.filter((dek) => {
    if (mapel && dek.mapel.trim().toLowerCase() !== mapel) {
      return false;
    }
    if (filter.kelas && String(dek.kelas) !== filter.kelas) {
      return false;
    }
    if (cari) {
      const cocokJudul = dek.judul.toLowerCase().includes(cari);
      const cocokMapel = dek.mapel.toLowerCase().includes(cari);
      const cocokTp = dek.tp.toLowerCase().includes(cari);
      if (!cocokJudul && !cocokMapel && !cocokTp) {
        return false;
      }
    }
    return true;
  });
}

export function eksporDekKeJsonV1(
  dek: Pertemuan,
  waktuIso = new Date().toISOString(),
): string {
  const amplop: AmplopDekJsonV1 = {
    versi: 1,
    dieksporPada: waktuIso,
    dek: klonDek(dek),
  };
  return JSON.stringify(amplop, null, 2);
}

/**
 * Validasi ketat amplop JSON versi 1 sebelum mengimpor dek ke Galeri.
 */
export function validasiImporDekJsonV1(
  teksJson: string,
  daftarIdAda: readonly string[] = [],
): HasilImporDekV1 {
  let parsed: unknown;
  try {
    parsed = JSON.parse(teksJson);
  } catch (err) {
    const detail = err instanceof Error ? err.message : String(err);
    return {
      ok: false,
      galat: [
        {
          lokasi: 'Berkas JSON',
          pesan: `Format JSON rusak atau tidak dapat dibaca (${detail}).`,
          saran: 'Pastikan memilih berkas .json hasil Ekspor JSON yang utuh.',
        },
      ],
    };
  }

  if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
    return {
      ok: false,
      galat: [
        {
          lokasi: 'Amplop JSON',
          pesan: 'Isi berkas bukan objek amplop dek yang sah.',
          saran: 'Gunakan berkas hasil fitur Ekspor JSON versi 1.',
        },
      ],
    };
  }

  const amplop = parsed as Record<string, unknown>;
  if (amplop.versi !== 1) {
    return {
      ok: false,
      galat: [
        {
          lokasi: 'Amplop JSON · versi',
          pesan: `Versi amplop tidak didukung (${String(amplop.versi ?? 'kosong')}; wajib versi: 1).`,
          saran: 'Gunakan berkas ekspor dek Galeri Media PID versi 1.',
        },
      ],
    };
  }

  if (!amplop.dek || typeof amplop.dek !== 'object' || Array.isArray(amplop.dek)) {
    return {
      ok: false,
      galat: [
        {
          lokasi: 'Amplop JSON · dek',
          pesan: 'Properti "dek" tidak ditemukan atau bukan objek pertemuan.',
          saran: 'Pastikan berkas memuat struktur { "versi": 1, "dieksporPada": "...", "dek": { ... } }.',
        },
      ],
    };
  }

  const hasilDek = validasiPertemuan(amplop.dek);
  if (!hasilDek.ok) {
    return hasilDek;
  }

  return {
    ok: true,
    dek: hasilDek.data,
    bentrokId: daftarIdAda.includes(hasilDek.data.id),
  };
}

export function buatSalinanDek(dek: Pertemuan, idBaru?: string): Pertemuan {
  const salinan = klonDek(dek);
  salinan.id = idBaru ?? buatIdUnik('dek');
  salinan.judul = `${dek.judul.trim()} (Salinan)`;
  return salinan;
}

export function perbaruiMetadataDek(
  dek: Pertemuan,
  patch: PatchMetadataDek,
): HasilValidasiPertemuan {
  const kandidat: Pertemuan = {
    ...klonDek(dek),
    judul: patch.judul.trim(),
    mapel: patch.mapel.trim(),
    kelas: patch.kelas,
    semester: patch.semester,
    bab: patch.bab,
    pertemuan: patch.pertemuan,
    tp: patch.tp.trim(),
  };
  return validasiPertemuan(kandidat);
}

// ---------- Penyimpanan IndexedDB + Fallback Memori Aman ----------

let fallbackMemoriDek: Pertemuan[] | null = null;
let fallbackDekBawaanDihapus: string[] = [];

function pastikanFallbackMemori(): Pertemuan[] {
  const dasar = fallbackMemoriDek ?? [];
  const {daftarGabungan} = sinkronkanKatalogBawaan(
    dasar,
    ambilKatalogDekBawaan(),
    fallbackDekBawaanDihapus,
  );
  fallbackMemoriDek = urutkanDaftarDek(daftarGabungan);
  return fallbackMemoriDek;
}

function urutkanDaftarDek(daftar: Pertemuan[]): Pertemuan[] {
  return [...daftar].sort((a, b) => {
    const cmpMapel = a.mapel.localeCompare(b.mapel, 'id');
    if (cmpMapel !== 0) return cmpMapel;
    if (a.kelas !== b.kelas) return a.kelas - b.kelas;
    if (a.bab !== b.bab) return a.bab - b.bab;
    if (a.pertemuan !== b.pertemuan) return a.pertemuan - b.pertemuan;
    return a.judul.localeCompare(b.judul, 'id');
  });
}

function formatGalatDb(err: unknown): {
  pesan: string;
  saran: string;
  bisaEkspor: boolean;
} {
  const detail = err instanceof Error ? err.message : String(err);
  return {
    pesan: `Penyimpanan lokal IndexedDB dibatasi (${detail}).`,
    saran:
      'Aplikasi tetap berjalan dengan memori sesi ini. Gunakan menu ⋯ → Ekspor JSON untuk mencadangkan dek Anda.',
    bisaEkspor: true,
  };
}

async function bacaDaftarDihapus(db: IDBDatabase): Promise<string[]> {
  if (!db.objectStoreNames.contains(STORE_META)) {
    return [...fallbackDekBawaanDihapus];
  }
  const raw = await new Promise<unknown>((resolve, reject) => {
    const tx = db.transaction(STORE_META, 'readonly');
    const req = tx.objectStore(STORE_META).get(KEY_DEK_BAWAAN_DIHAPUS);
    req.onsuccess = () => resolve(req.result ?? []);
    req.onerror = () =>
      reject(req.error ?? new Error('Gagal membaca daftar dek bawaan terhapus.'));
  });
  if (!Array.isArray(raw)) {
    return [];
  }
  return raw.filter((x): x is string => typeof x === 'string' && x.length > 0);
}

async function simpanDaftarDihapus(
  db: IDBDatabase,
  daftar: readonly string[],
): Promise<void> {
  if (!db.objectStoreNames.contains(STORE_META)) {
    return;
  }
  await new Promise<void>((resolve, reject) => {
    const tx = db.transaction(STORE_META, 'readwrite');
    tx.objectStore(STORE_META).put([...daftar], KEY_DEK_BAWAAN_DIHAPUS);
    tx.oncomplete = () => resolve();
    tx.onerror = () =>
      reject(tx.error ?? new Error('Gagal menyimpan daftar dek bawaan terhapus.'));
  });
}

export async function muatSemuaDek(): Promise<HasilStorage<Pertemuan[]>> {
  let db: IDBDatabase | null = null;
  try {
    db = await bukaDatabasePid();
    const [rawList, idDihapus] = await Promise.all([
      new Promise<unknown[]>((resolve, reject) => {
        const tx = db!.transaction(STORE_DEK, 'readonly');
        const store = tx.objectStore(STORE_DEK);
        const req = store.getAll();
        req.onsuccess = () =>
          resolve(Array.isArray(req.result) ? req.result : []);
        req.onerror = () =>
          reject(req.error ?? new Error('Gagal membaca daftar dek.'));
      }),
      bacaDaftarDihapus(db),
    ]);

    fallbackDekBawaanDihapus = idDihapus;

    const validList: Pertemuan[] = [];
    for (const item of rawList) {
      const cek = validasiPertemuan(item);
      if (cek.ok) {
        validList.push(cek.data);
      }
    }

    const {daftarGabungan, dekBaruDitambahkan} = sinkronkanKatalogBawaan(
      validList,
      ambilKatalogDekBawaan(),
      idDihapus,
    );

    if (dekBaruDitambahkan.length > 0) {
      await new Promise<void>((resolve, reject) => {
        const tx = db!.transaction(STORE_DEK, 'readwrite');
        const store = tx.objectStore(STORE_DEK);
        for (const dekBaru of dekBaruDitambahkan) {
          store.put(dekBaru);
        }
        tx.oncomplete = () => resolve();
        tx.onerror = () =>
          reject(tx.error ?? new Error('Gagal menyinkronkan katalog dek bawaan.'));
      });
    }

    const terurut = urutkanDaftarDek(daftarGabungan);
    fallbackMemoriDek = terurut;
    return {ok: true, data: terurut};
  } catch (err) {
    pastikanFallbackMemori();
    return {ok: false, ...formatGalatDb(err)};
  } finally {
    db?.close();
  }
}

export async function simpanDek(
  dek: Pertemuan,
): Promise<HasilStorage<Pertemuan>> {
  const cek = validasiPertemuan(dek);
  if (!cek.ok) {
    const pertama = cek.galat[0];
    return {
      ok: false,
      pesan: pertama ? `${pertama.lokasi}: ${pertama.pesan}` : 'Data dek tidak valid.',
      saran: pertama?.saran ?? 'Periksa kelengkapan metadata dan slide dek.',
      bisaEkspor: true,
    };
  }

  // Perbarui cache memori agar sesi tetap konsisten bila IndexedDB diblokir
  const cache = pastikanFallbackMemori();
  const idx = cache.findIndex((item) => item.id === cek.data.id);
  if (idx >= 0) {
    cache[idx] = klonDek(cek.data);
  } else {
    cache.push(klonDek(cek.data));
  }
  fallbackMemoriDek = urutkanDaftarDek(cache);

  let db: IDBDatabase | null = null;
  try {
    db = await bukaDatabasePid();
    await new Promise<void>((resolve, reject) => {
      const tx = db!.transaction(STORE_DEK, 'readwrite');
      tx.objectStore(STORE_DEK).put(cek.data);
      tx.oncomplete = () => resolve();
      tx.onerror = () =>
        reject(tx.error ?? new Error('Gagal menyimpan dek ke IndexedDB.'));
    });
    return {ok: true, data: cek.data};
  } catch (err) {
    return {ok: false, ...formatGalatDb(err)};
  } finally {
    db?.close();
  }
}

export async function duplikatDek(id: string): Promise<HasilStorage<Pertemuan>> {
  const hasilMuat = await muatSemuaDek();
  const daftar = hasilMuat.ok ? hasilMuat.data : pastikanFallbackMemori();
  const sumber = daftar.find((item) => item.id === id);
  if (!sumber) {
    return {
      ok: false,
      pesan: 'Dek yang akan diduplikat tidak ditemukan.',
      saran: 'Muat ulang Galeri lalu pilih dek yang tersedia.',
      bisaEkspor: false,
    };
  }
  const salinan = buatSalinanDek(sumber);
  return simpanDek(salinan);
}

export async function hapusDek(id: string): Promise<HasilStorage<string>> {
  const katalog = ambilKatalogDekBawaan();
  fallbackDekBawaanDihapus = catatPenghapusanDekBawaan(
    fallbackDekBawaanDihapus,
    id,
    katalog,
  );
  const cache = fallbackMemoriDek ?? pastikanFallbackMemori();
  fallbackMemoriDek = cache.filter((item) => item.id !== id);

  let db: IDBDatabase | null = null;
  try {
    db = await bukaDatabasePid();
    const idDihapusLama = await bacaDaftarDihapus(db);
    const idDihapusBaru = catatPenghapusanDekBawaan(idDihapusLama, id, katalog);
    fallbackDekBawaanDihapus = idDihapusBaru;

    await new Promise<void>((resolve, reject) => {
      const tx = db!.transaction(STORE_DEK, 'readwrite');
      tx.objectStore(STORE_DEK).delete(id);
      tx.oncomplete = () => resolve();
      tx.onerror = () =>
        reject(tx.error ?? new Error('Gagal menghapus dek dari IndexedDB.'));
    });

    if (idDihapusBaru.length !== idDihapusLama.length) {
      await simpanDaftarDihapus(db, idDihapusBaru);
    }

    return {ok: true, data: id};
  } catch (err) {
    return {ok: false, ...formatGalatDb(err)};
  } finally {
    db?.close();
  }
}

export async function ubahMetadataDek(
  id: string,
  patch: PatchMetadataDek,
): Promise<HasilStorage<Pertemuan>> {
  const hasilMuat = await muatSemuaDek();
  const daftar = hasilMuat.ok ? hasilMuat.data : pastikanFallbackMemori();
  const target = daftar.find((item) => item.id === id);
  if (!target) {
    return {
      ok: false,
      pesan: 'Dek yang akan diubah tidak ditemukan.',
      saran: 'Pilih kembali dek dari daftar Galeri.',
      bisaEkspor: false,
    };
  }

  const hasilValid = perbaruiMetadataDek(target, patch);
  if (!hasilValid.ok) {
    const pertama = hasilValid.galat[0];
    return {
      ok: false,
      pesan: pertama
        ? `${pertama.lokasi}: ${pertama.pesan}`
        : 'Metadata dek belum lengkap.',
      saran: pertama?.saran ?? 'Lengkapi seluruh kolom metadata lalu coba simpan lagi.',
      bisaEkspor: false,
    };
  }

  return simpanDek(hasilValid.data);
}
