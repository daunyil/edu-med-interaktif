export interface CatatanUjiPid {
  versi: 1;
  hitungSimpan: number;
  ketukan: number;
  waktuSimpan: string;
}

export type HasilValidasi<T> =
  | {ok: true; data: T}
  | {ok: false; pesan: string; saran: string};

export type HasilStorage<T> =
  | {ok: true; data: T}
  | {ok: false; pesan: string; saran: string; bisaEkspor: boolean};

export const DB_NAME = 'galeri-pid-db';
export const DB_VERSION = 4;
const STORE_NAME = 'uji_pid';
export const STORE_PERTEMUAN = 'pertemuan';
export const STORE_DEK = 'dek';
export const STORE_META = 'meta';
const RECORD_KEY = 'catatan_terakhir';

/**
 * Validasi data catatan uji agar data kosong atau rusak memberi tahu
 * letak kesalahan dan cara memperbaikinya tanpa menimpa data lama.
 */
export function validasiCatatanUji(raw: unknown): HasilValidasi<CatatanUjiPid> {
  if (raw === null || raw === undefined || typeof raw !== 'object') {
    return {
      ok: false,
      pesan: 'Data catatan uji kosong atau bukan objek yang sah.',
      saran: 'Tekan tombol Simpan untuk membuat catatan baru, atau ekspor cadangan JSON.',
    };
  }

  const obj = raw as Record<string, unknown>;
  if (obj.versi !== 1) {
    return {
      ok: false,
      pesan: 'Kolom "versi" tidak sesuai (harus bernilai 1).',
      saran: 'Periksa berkas cadangan atau simpan ulang catatan baru.',
    };
  }

  if (
    typeof obj.hitungSimpan !== 'number' ||
    !Number.isInteger(obj.hitungSimpan) ||
    obj.hitungSimpan < 1
  ) {
    return {
      ok: false,
      pesan: 'Kolom "hitungSimpan" rusak (harus bilangan bulat >= 1).',
      saran: 'Hapus catatan rusak atau simpan catatan baru tanpa menimpa cadangan.',
    };
  }

  if (
    typeof obj.ketukan !== 'number' ||
    !Number.isInteger(obj.ketukan) ||
    obj.ketukan < 0
  ) {
    return {
      ok: false,
      pesan: 'Kolom "ketukan" rusak (harus bilangan bulat >= 0).',
      saran: 'Hapus catatan rusak atau simpan catatan baru.',
    };
  }

  if (typeof obj.waktuSimpan !== 'string' || obj.waktuSimpan.trim().length === 0) {
    return {
      ok: false,
      pesan: 'Kolom "waktuSimpan" kosong atau bukan teks waktu yang sah.',
      saran: 'Tekan tombol Simpan lagi untuk mencatat waktu terbaru.',
    };
  }

  return {
    ok: true,
    data: {
      versi: 1,
      hitungSimpan: obj.hitungSimpan,
      ketukan: obj.ketukan,
      waktuSimpan: obj.waktuSimpan,
    },
  };
}

export function buatEksporJson(
  catatan: CatatanUjiPid | null,
  ringkasan: {ketukan: number; kartuTerpasang: boolean; suasana: 'materi' | 'arena'},
): string {
  return JSON.stringify(
    {
      aplikasi: 'Galeri Media Pembelajaran PID',
      tahap: 0,
      waktuEkspor: new Date().toISOString(),
      catatanTersimpan: catatan,
      keadaanLayar: ringkasan,
    },
    null,
    2,
  );
}

export function bukaDatabasePid(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    if (typeof indexedDB === 'undefined') {
      reject(new Error('Browser ini tidak menyediakan IndexedDB.'));
      return;
    }

    let request: IDBOpenDBRequest;
    try {
      request = indexedDB.open(DB_NAME, DB_VERSION);
    } catch (err) {
      reject(err instanceof Error ? err : new Error('Gagal membuka IndexedDB.'));
      return;
    }

    request.onupgradeneeded = () => {
      const db = request.result;
      if (!db.objectStoreNames.contains(STORE_NAME)) {
        db.createObjectStore(STORE_NAME);
      }
      if (!db.objectStoreNames.contains(STORE_PERTEMUAN)) {
        db.createObjectStore(STORE_PERTEMUAN, {keyPath: 'id'});
      }
      if (!db.objectStoreNames.contains(STORE_DEK)) {
        db.createObjectStore(STORE_DEK, {keyPath: 'id'});
      }
      if (!db.objectStoreNames.contains(STORE_META)) {
        db.createObjectStore(STORE_META);
      }
    };

    request.onsuccess = () => resolve(request.result);
    request.onerror = () =>
      reject(request.error ?? new Error('Gagal membuka basis data lokal IndexedDB.'));
  });
}

function bukaDatabase(): Promise<IDBDatabase> {
  return bukaDatabasePid();
}

function formatGalatIndexedDb(err: unknown): {
  pesan: string;
  saran: string;
  bisaEkspor: boolean;
} {
  const detail = err instanceof Error ? err.message : String(err);
  return {
    pesan: `Penyimpanan IndexedDB gagal: ${detail}`,
    saran:
      'Pastikan browser tidak memakai mode samaran/blokir penyimpanan file://, atau unduh cadangan lewat tombol Ekspor JSON.',
    bisaEkspor: true,
  };
}

export async function simpanCatatanUji(
  catatan: CatatanUjiPid,
): Promise<HasilStorage<CatatanUjiPid>> {
  const cek = validasiCatatanUji(catatan);
  if (!cek.ok) {
    return {...cek, bisaEkspor: true};
  }

  let db: IDBDatabase | null = null;
  try {
    db = await bukaDatabase();
    await new Promise<void>((resolve, reject) => {
      const tx = db!.transaction(STORE_NAME, 'readwrite');
      const store = tx.objectStore(STORE_NAME);
      store.put(cek.data, RECORD_KEY);
      tx.oncomplete = () => resolve();
      tx.onerror = () =>
        reject(tx.error ?? new Error('Transaksi simpan IndexedDB gagal.'));
      tx.onabort = () =>
        reject(tx.error ?? new Error('Transaksi simpan IndexedDB dibatalkan.'));
    });
    return {ok: true, data: cek.data};
  } catch (err) {
    return {ok: false, ...formatGalatIndexedDb(err)};
  } finally {
    db?.close();
  }
}

export async function bacaCatatanUji(): Promise<HasilStorage<CatatanUjiPid | null>> {
  let db: IDBDatabase | null = null;
  try {
    db = await bukaDatabase();
    const raw = await new Promise<unknown>((resolve, reject) => {
      const tx = db!.transaction(STORE_NAME, 'readonly');
      const store = tx.objectStore(STORE_NAME);
      const req = store.get(RECORD_KEY);
      req.onsuccess = () => resolve(req.result ?? null);
      req.onerror = () =>
        reject(req.error ?? new Error('Gagal membaca data dari IndexedDB.'));
    });

    if (raw === null) {
      return {ok: true, data: null};
    }

    const cek = validasiCatatanUji(raw);
    if (!cek.ok) {
      return {...cek, bisaEkspor: true};
    }
    return {ok: true, data: cek.data};
  } catch (err) {
    return {ok: false, ...formatGalatIndexedDb(err)};
  } finally {
    db?.close();
  }
}

export async function hapusCatatanUji(): Promise<HasilStorage<null>> {
  let db: IDBDatabase | null = null;
  try {
    db = await bukaDatabase();
    await new Promise<void>((resolve, reject) => {
      const tx = db!.transaction(STORE_NAME, 'readwrite');
      const store = tx.objectStore(STORE_NAME);
      store.delete(RECORD_KEY);
      tx.oncomplete = () => resolve();
      tx.onerror = () =>
        reject(tx.error ?? new Error('Gagal menghapus data di IndexedDB.'));
    });
    return {ok: true, data: null};
  } catch (err) {
    return {ok: false, ...formatGalatIndexedDb(err)};
  } finally {
    db?.close();
  }
}
