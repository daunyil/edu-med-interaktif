import type {TitikHotspot} from '../data/types';

export interface KoordinatHotspot {
  x: number;
  y: number;
}

export interface HotspotState {
  total: number;
  indeksAktif: number;
  dikunjungi: number[];
  sudutDeg: number;
}

export type HotspotAction =
  | {type: 'PILIH_TITIK'; indeks: number; titik: readonly TitikHotspot[]}
  | {type: 'DESTINASI_BERIKUTNYA'; titik: readonly TitikHotspot[]}
  | {type: 'DESTINASI_SEBELUMNYA'; titik: readonly TitikHotspot[]}
  | {type: 'RESET'; titik: readonly TitikHotspot[]};

export interface ProgresHotspot {
  dikunjungi: number;
  total: number;
  selesai: boolean;
}

/**
 * Menjaga koordinat persen tetap aman di dalam area gambar agar pin tidak terpotong di tepi.
 */
export function klampKoordinat(nilai: number, min = 4, max = 96): number {
  if (!Number.isFinite(nilai)) {
    return 50;
  }
  const terklamp = Math.max(min, Math.min(max, nilai));
  return Math.round(terklamp * 10) / 10;
}

/**
 * Menghitung sudut arah gerak (dalam derajat, 0° = kanan, 90° = bawah, -90° = atas)
 * menggunakan atan2 sehingga ikon penjelajah selalu menghadap ke destinasi tujuan.
 */
export function hitungSudutPerjalananDeg(
  dari: KoordinatHotspot,
  ke: KoordinatHotspot,
  rasioLebarTinggi = 1,
): number {
  const dx = (ke.x - dari.x) * rasioLebarTinggi;
  const dy = ke.y - dari.y;
  if (Math.abs(dx) < 0.001 && Math.abs(dy) < 0.001) {
    return 0;
  }
  const deg = (Math.atan2(dy, dx) * 180) / Math.PI;
  return Math.round(deg * 10) / 10;
}

export function buatStateHotspotAwal(
  titik: readonly TitikHotspot[],
): HotspotState {
  const total = titik.length;
  const sudutAwal =
    total >= 2 ? hitungSudutPerjalananDeg(titik[0], titik[1]) : 0;
  return {
    total,
    indeksAktif: 0,
    dikunjungi: total > 0 ? [0] : [],
    sudutDeg: sudutAwal,
  };
}

function pindahKeTitik(
  state: HotspotState,
  targetIndeks: number,
  titik: readonly TitikHotspot[],
): HotspotState {
  if (titik.length === 0) {
    return state;
  }
  const aman = Math.max(0, Math.min(targetIndeks, titik.length - 1));
  const asal = titik[state.indeksAktif];
  const tujuan = titik[aman];
  const sudutBaru =
    asal && tujuan && aman !== state.indeksAktif
      ? hitungSudutPerjalananDeg(asal, tujuan)
      : state.sudutDeg;

  const dikunjungiBaru = state.dikunjungi.includes(aman)
    ? state.dikunjungi
    : [...state.dikunjungi, aman];

  return {
    total: titik.length,
    indeksAktif: aman,
    dikunjungi: dikunjungiBaru,
    sudutDeg: sudutBaru,
  };
}

export function hotspotReducer(
  state: HotspotState,
  action: HotspotAction,
): HotspotState {
  switch (action.type) {
    case 'PILIH_TITIK':
      return pindahKeTitik(state, action.indeks, action.titik);

    case 'DESTINASI_BERIKUTNYA': {
      if (action.titik.length === 0) {
        return state;
      }
      const berikut = (state.indeksAktif + 1) % action.titik.length;
      return pindahKeTitik(state, berikut, action.titik);
    }

    case 'DESTINASI_SEBELUMNYA': {
      if (action.titik.length === 0) {
        return state;
      }
      const sebelum =
        (state.indeksAktif - 1 + action.titik.length) % action.titik.length;
      return pindahKeTitik(state, sebelum, action.titik);
    }

    case 'RESET':
      return buatStateHotspotAwal(action.titik);
  }
}

export function hitungProgresHotspot(state: HotspotState): ProgresHotspot {
  const total = Math.max(0, state.total);
  const dikunjungi = Math.min(state.dikunjungi.length, total);
  return {
    dikunjungi,
    total,
    selesai: total > 0 && dikunjungi >= total,
  };
}
