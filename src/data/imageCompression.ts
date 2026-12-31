/**
 * Kompresi gambar lokal otomatis 100% offline (Canvas API).
 * Memisahkan logika murni (skala dimensi, pemilihan format, validasi, format ukuran)
 * agar dapat diuji deterministik dengan node:test tanpa DOM.
 */

export const BATAS_LEBAR_GAMBAR = 1600;
export const BATAS_TINGGI_GAMBAR = 1200;
export const KUALITAS_KOMPRESI_DEFAULT = 0.82;
export const KUALITAS_KOMPRESI_LANJUTAN = 0.68;
export const BATAS_UKURAN_BERKAS_MENTAH = 20 * 1024 * 1024; // 20 MB
export const BATAS_UKURAN_HASIL_TARGET = 1.5 * 1024 * 1024; // 1.5 MB
export const BATAS_UKURAN_SVG_BYTE = 512 * 1024; // 512 KB
export const BATAS_UKURAN_VIDEO_BYTE = 15 * 1024 * 1024; // 15 MB

export interface DimensiTarget {
  lebar: number;
  tinggi: number;
  diperkecil: boolean;
}

export interface PilihanFormatKompresi {
  mode: 'salin_utuh' | 'kompresi_canvas';
  mimeTarget: string;
}

export interface InfoHasilKompresi {
  lebar: number;
  tinggi: number;
  ukuranAsliByte: number;
  ukuranAkhirByte: number;
  mimeAkhir: string;
  diperkecil: boolean;
  persenHemat: number;
}

export type HasilValidasiBerkasGambar =
  | {ok: true}
  | {ok: false; pesan: string; saran: string};

export type HasilKompresiGambar =
  | {ok: true; dataUrl: string; info: InfoHasilKompresi}
  | {ok: false; pesan: string; saran: string};

/**
 * Menghitung dimensi tujuan proporsional agar muat dalam batas maksimum
 * tanpa memperbesar (upscale) gambar yang sudah kecil.
 */
export function hitungDimensiTarget(
  lebarAsli: number,
  tinggiAsli: number,
  maksLebar = BATAS_LEBAR_GAMBAR,
  maksTinggi = BATAS_TINGGI_GAMBAR,
): DimensiTarget {
  const w = Math.max(1, Math.round(lebarAsli));
  const h = Math.max(1, Math.round(tinggiAsli));

  if (w <= maksLebar && h <= maksTinggi) {
    return {lebar: w, tinggi: h, diperkecil: false};
  }

  const rasio = Math.min(maksLebar / w, maksTinggi / h);
  return {
    lebar: Math.max(1, Math.round(w * rasio)),
    tinggi: Math.max(1, Math.round(h * rasio)),
    diperkecil: true,
  };
}

/**
 * Memilih strategi kompresi terbaik berdasarkan MIME asli & dukungan WebP browser.
 * - SVG dipertahankan sebagai vektor ringan.
 * - PNG memakai WebP (bila didukung) untuk menjaga transparansi dengan ukuran jauh lebih kecil,
 *   atau tetap PNG jika WebP tidak didukung.
 * - JPEG/lainnya memakai WebP (bila didukung) atau JPEG.
 */
export function pilihFormatKompresi(
  mimeAsli: string,
  dukungWebp: boolean,
): PilihanFormatKompresi {
  const mime = mimeAsli.trim().toLowerCase();
  if (mime === 'image/svg+xml') {
    return {mode: 'salin_utuh', mimeTarget: 'image/svg+xml'};
  }
  if (mime === 'image/png') {
    return {
      mode: 'kompresi_canvas',
      mimeTarget: dukungWebp ? 'image/webp' : 'image/png',
    };
  }
  return {
    mode: 'kompresi_canvas',
    mimeTarget: dukungWebp ? 'image/webp' : 'image/jpeg',
  };
}

/**
 * Memvalidasi tipe dan ukuran berkas gambar sebelum diproses.
 */
export function validasiBerkasGambar(
  nama: string,
  mime: string,
  ukuranByte: number,
): HasilValidasiBerkasGambar {
  const mimeLower = mime.trim().toLowerCase();
  const ekstensiSah = /\.(png|jpe?g|webp|svg|bmp|gif)$/i.test(nama.trim());
  if (!mimeLower.startsWith('image/') && !ekstensiSah) {
    return {
      ok: false,
      pesan: 'Format berkas tidak dikenali sebagai gambar.',
      saran: 'Pilih gambar berformat JPG, PNG, WebP, atau SVG dari perangkat Anda.',
    };
  }

  if (ukuranByte <= 0) {
    return {
      ok: false,
      pesan: 'Berkas gambar kosong atau rusak.',
      saran: 'Pilih berkas gambar lain yang masih dapat dibuka.',
    };
  }

  if (mimeLower === 'image/svg+xml' && ukuranByte > BATAS_UKURAN_SVG_BYTE) {
    return {
      ok: false,
      pesan: `Ukuran SVG terlalu besar (${formatUkuranBerkas(ukuranByte)}).`,
      saran: 'Gunakan SVG di bawah 512 KB atau ekspor sebagai PNG/JPG terlebih dahulu.',
    };
  }

  if (ukuranByte > BATAS_UKURAN_BERKAS_MENTAH) {
    return {
      ok: false,
      pesan: `Ukuran berkas gambar melebihi 20 MB (${formatUkuranBerkas(ukuranByte)}).`,
      saran: 'Pilih gambar berukuran lebih kecil agar proses kompresi offline berjalan lancar.',
    };
  }

  return {ok: true};
}

/**
 * Memperkirakan ukuran byte biner dari string Data URL base64.
 */
export function estimasiUkuranDataUrl(dataUrl: string): number {
  const koma = dataUrl.indexOf(',');
  if (koma < 0) {
    return dataUrl.length;
  }
  const header = dataUrl.slice(0, koma);
  const payload = dataUrl.slice(koma + 1);
  if (header.includes(';base64')) {
    const padding = payload.endsWith('==') ? 2 : payload.endsWith('=') ? 1 : 0;
    return Math.max(0, Math.floor((payload.length * 3) / 4) - padding);
  }
  return new TextEncoder().encode(decodeURIComponent(payload)).length;
}

/**
 * Memformat ukuran byte ke teks KB/MB yang ringkas dan mudah dibaca guru.
 */
export function formatUkuranBerkas(bytes: number): string {
  if (bytes < 1024) {
    return `${Math.max(0, Math.round(bytes))} B`;
  }
  if (bytes < 1024 * 1024) {
    return `${Math.max(1, Math.round(bytes / 1024))} KB`;
  }
  const mb = bytes / (1024 * 1024);
  return `${mb.toFixed(1).replace('.', ',')} MB`;
}

/**
 * Menghitung persentase penghematan ukuran (0..99).
 */
export function hitungPersenHemat(
  ukuranAsliByte: number,
  ukuranAkhirByte: number,
): number {
  if (ukuranAsliByte <= 0 || ukuranAkhirByte >= ukuranAsliByte) {
    return 0;
  }
  return Math.min(
    99,
    Math.round(((ukuranAsliByte - ukuranAkhirByte) / ukuranAsliByte) * 100),
  );
}

/**
 * Menyusun ringkasan tenang hasil kompresi untuk ditampilkan di sebelah pratinjau gambar.
 */
export function ringkasHasilKompresi(info: InfoHasilKompresi): string {
  const dimensi =
    info.lebar > 0 && info.tinggi > 0
      ? `${info.lebar} × ${info.tinggi} px · `
      : '';
  const ukuranAkhir = formatUkuranBerkas(info.ukuranAkhirByte);
  if (info.persenHemat >= 5) {
    return `${dimensi}${ukuranAkhir} (hemat ${info.persenHemat}% dari ${formatUkuranBerkas(info.ukuranAsliByte)})`;
  }
  return `${dimensi}${ukuranAkhir}`;
}

// ---------- Implementasi Browser (Canvas API) ----------

function bacaSebagaiDataUrl(file: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        resolve(reader.result);
      } else {
        reject(new Error('Gagal membaca berkas sebagai Data URL.'));
      }
    };
    reader.onerror = () =>
      reject(reader.error ?? new Error('Gagal membaca berkas.'));
    reader.readAsDataURL(file);
  });
}

function deteksiDukunganWebp(): boolean {
  if (typeof document === 'undefined') {
    return false;
  }
  try {
    const canvas = document.createElement('canvas');
    canvas.width = 2;
    canvas.height = 2;
    return canvas.toDataURL('image/webp').startsWith('data:image/webp');
  } catch {
    return false;
  }
}

function muatElemenGambar(url: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new window.Image();
    img.onload = () => resolve(img);
    img.onerror = () =>
      reject(new Error('Berkas gambar rusak atau tidak dapat didekode browser.'));
    img.src = url;
  });
}

/**
 * Mengompresi gambar lokal di sisi klien menggunakan Canvas API sebelum disimpan ke dek.
 * Otomatis menyesuaikan dimensi maksimum 1600×1200 px dan memilih format ringan.
 */
export async function kompresiGambarLokal(
  file: File,
): Promise<HasilKompresiGambar> {
  const cek = validasiBerkasGambar(file.name, file.type, file.size);
  if (!cek.ok) {
    return cek;
  }

  const dukungWebp = deteksiDukunganWebp();
  const strategi = pilihFormatKompresi(file.type, dukungWebp);

  if (strategi.mode === 'salin_utuh') {
    try {
      const dataUrl = await bacaSebagaiDataUrl(file);
      const ukuranAkhir = estimasiUkuranDataUrl(dataUrl);
      return {
        ok: true,
        dataUrl,
        info: {
          lebar: 0,
          tinggi: 0,
          ukuranAsliByte: file.size,
          ukuranAkhirByte: ukuranAkhir,
          mimeAkhir: strategi.mimeTarget,
          diperkecil: false,
          persenHemat: 0,
        },
      };
    } catch (err) {
      const detail = err instanceof Error ? err.message : String(err);
      return {
        ok: false,
        pesan: `Gagal memuat gambar SVG (${detail}).`,
        saran: 'Coba pilih kembali berkas gambar dari perangkat.',
      };
    }
  }

  const objectUrl = URL.createObjectURL(file);
  try {
    const img = await muatElemenGambar(objectUrl);
    const lebarAsli = img.naturalWidth || img.width;
    const tinggiAsli = img.naturalHeight || img.height;
    const target = hitungDimensiTarget(lebarAsli, tinggiAsli);

    const canvas = document.createElement('canvas');
    canvas.width = target.lebar;
    canvas.height = target.tinggi;
    const ctx = canvas.getContext('2d');
    if (!ctx) {
      throw new Error('Konteks Canvas 2D tidak tersedia di browser.');
    }

    // Jika target JPEG, isi latar putih lembut agar gambar transparan tidak menjadi hitam
    if (strategi.mimeTarget === 'image/jpeg') {
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(0, 0, target.lebar, target.tinggi);
    }

    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = 'high';
    ctx.drawImage(img, 0, 0, target.lebar, target.tinggi);

    let dataUrl = canvas.toDataURL(
      strategi.mimeTarget,
      KUALITAS_KOMPRESI_DEFAULT,
    );
    let ukuranAkhir = estimasiUkuranDataUrl(dataUrl);

    // Jika masih melebihi batas target (mis. foto padat), lakukan 1 tahap kompresi lanjutan
    if (
      ukuranAkhir > BATAS_UKURAN_HASIL_TARGET &&
      strategi.mimeTarget !== 'image/png'
    ) {
      dataUrl = canvas.toDataURL(
        strategi.mimeTarget,
        KUALITAS_KOMPRESI_LANJUTAN,
      );
      ukuranAkhir = estimasiUkuranDataUrl(dataUrl);
    }

    // Bila gambar asli sudah sangat kecil dan tidak diperkecil, jangan sampai malah membengkak
    let mimeAkhir = strategi.mimeTarget;
    if (!target.diperkecil && file.size < ukuranAkhir) {
      const asliDataUrl = await bacaSebagaiDataUrl(file);
      const ukuranAsliEncoded = estimasiUkuranDataUrl(asliDataUrl);
      if (ukuranAsliEncoded <= ukuranAkhir) {
        dataUrl = asliDataUrl;
        ukuranAkhir = ukuranAsliEncoded;
        mimeAkhir = file.type || strategi.mimeTarget;
      }
    }

    return {
      ok: true,
      dataUrl,
      info: {
        lebar: target.lebar,
        tinggi: target.tinggi,
        ukuranAsliByte: file.size,
        ukuranAkhirByte: ukuranAkhir,
        mimeAkhir,
        diperkecil: target.diperkecil,
        persenHemat: hitungPersenHemat(file.size, ukuranAkhir),
      },
    };
  } catch (err) {
    const detail = err instanceof Error ? err.message : String(err);
    return {
      ok: false,
      pesan: `Gagal memproses gambar (${detail}).`,
      saran: 'Pastikan berkas adalah gambar JPG, PNG, WebP, atau SVG yang valid.',
    };
  } finally {
    URL.revokeObjectURL(objectUrl);
  }
}
