import {buatSeedPertemuan} from './contoh/seedPertemuan';
import {
  buatIdUnik,
  validasiPertemuan,
  type GalatValidasiPertemuan,
} from './pertemuanValidation';
import {
  bukaDatabasePid,
  STORE_PERTEMUAN,
  type HasilStorage,
} from './storage';
import type {Pertemuan} from './types';

function formatGalatDb(err: unknown): {
  pesan: string;
  saran: string;
  bisaEkspor: boolean;
} {
  const detail = err instanceof Error ? err.message : String(err);
  return {
    pesan: `Penyimpanan Galeri di IndexedDB gagal: ${detail}`,
    saran:
      'Data tetap dapat dijalankan sementara di sesi ini. Gunakan tombol Ekspor JSON/Excel untuk mencadangkan pertemuan Anda.',
    bisaEkspor: true,
  };
}

export async function muatSemuaPertemuan(): Promise<HasilStorage<Pertemuan[]>> {
  let db: IDBDatabase | null = null;
  try {
    db = await bukaDatabasePid();
    const semua = await new Promise<unknown[]>((resolve, reject) => {
      const tx = db!.transaction(STORE_PERTEMUAN, 'readonly');
      const store = tx.objectStore(STORE_PERTEMUAN);
      const req = store.getAll();
      req.onsuccess = () => resolve(Array.isArray(req.result) ? req.result : []);
      req.onerror = () =>
        reject(req.error ?? new Error('Gagal membaca daftar pertemuan.'));
    });

    if (semua.length === 0) {
      const seed = buatSeedPertemuan();
      await new Promise<void>((resolve, reject) => {
        const tx = db!.transaction(STORE_PERTEMUAN, 'readwrite');
        const store = tx.objectStore(STORE_PERTEMUAN);
        for (const item of seed) {
          store.put(item);
        }
        tx.oncomplete = () => resolve();
        tx.onerror = () =>
          reject(tx.error ?? new Error('Gagal menyiapkan pertemuan bawaan.'));
      });
      return {ok: true, data: seed};
    }

    const valid: Pertemuan[] = [];
    for (const item of semua) {
      const cek = validasiPertemuan(item);
      if (cek.ok) {
        valid.push(cek.data);
      }
    }

    valid.sort((a, b) => {
      if (a.mapel !== b.mapel) return a.mapel.localeCompare(b.mapel, 'id');
      if (a.kelas !== b.kelas) return a.kelas - b.kelas;
      if (a.bab !== b.bab) return a.bab - b.bab;
      if (a.pertemuan !== b.pertemuan) return a.pertemuan - b.pertemuan;
      return a.judul.localeCompare(b.judul, 'id');
    });

    return {ok: true, data: valid};
  } catch (err) {
    return {ok: false, ...formatGalatDb(err)};
  } finally {
    db?.close();
  }
}

export async function simpanPertemuanKeDb(
  pertemuan: Pertemuan,
): Promise<HasilStorage<Pertemuan>> {
  const cek = validasiPertemuan(pertemuan);
  if (!cek.ok) {
    const pertama = cek.galat[0];
    return {
      ok: false,
      pesan: `${pertama.lokasi}: ${pertama.pesan}`,
      saran: pertama.saran,
      bisaEkspor: true,
    };
  }

  let db: IDBDatabase | null = null;
  try {
    db = await bukaDatabasePid();
    await new Promise<void>((resolve, reject) => {
      const tx = db!.transaction(STORE_PERTEMUAN, 'readwrite');
      tx.objectStore(STORE_PERTEMUAN).put(cek.data);
      tx.oncomplete = () => resolve();
      tx.onerror = () =>
        reject(tx.error ?? new Error('Gagal menyimpan pertemuan ke IndexedDB.'));
    });
    return {ok: true, data: cek.data};
  } catch (err) {
    return {ok: false, ...formatGalatDb(err)};
  } finally {
    db?.close();
  }
}

export async function hapusPertemuanDariDb(
  id: string,
): Promise<HasilStorage<null>> {
  let db: IDBDatabase | null = null;
  try {
    db = await bukaDatabasePid();
    await new Promise<void>((resolve, reject) => {
      const tx = db!.transaction(STORE_PERTEMUAN, 'readwrite');
      tx.objectStore(STORE_PERTEMUAN).delete(id);
      tx.oncomplete = () => resolve();
      tx.onerror = () =>
        reject(tx.error ?? new Error('Gagal menghapus pertemuan dari IndexedDB.'));
    });
    return {ok: true, data: null};
  } catch (err) {
    return {ok: false, ...formatGalatDb(err)};
  } finally {
    db?.close();
  }
}

export function eksporPertemuanKeJson(pertemuan: Pertemuan): string {
  return JSON.stringify(pertemuan, null, 2);
}

export function parsePertemuanJson(
  teksJson: string,
):
  | {ok: true; pertemuan: Pertemuan}
  | {ok: false; galat: GalatValidasiPertemuan[]} {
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
          pesan: `JSON tidak dapat dibaca: ${detail}`,
          saran: 'Pastikan berkas yang diunggah adalah file .json hasil ekspor Galeri PID.',
        },
      ],
    };
  }

  const cek = validasiPertemuan(parsed);
  if (!cek.ok) {
    return cek;
  }

  return {
    ok: true,
    pertemuan: {
      ...cek.data,
      id: buatIdUnik('impor-json'),
    },
  };
}
