export interface PresetTim {
  id: string;
  namaDefault: string;
  warna: string;
  simbol: string;
  tokenCss: string;
}

export interface TimState {
  id: string;
  nama: string;
  warna: string;
  simbol: string;
  tokenCss: string;
  skor: number;
  streak: number;
  streakTerpanjang: number;
  totalWaktuJawabMs: number;
  rebutBerhasil: number;
}

export interface InfoPembagianSoal {
  totalSoal: number;
  jumlahTim: number;
  dimainkan: number;
  sisa: number;
  giliranPerTim: number;
  adaSisa: boolean;
}

/**
 * 6 warna dan simbol tim resmi sesuai SPEC.md + Keputusan tambahan #1.
 */
export const PRESET_TIM: readonly PresetTim[] = [
  {
    id: 'tim-1',
    namaDefault: 'Tim Garuda',
    warna: '#1D6FD8',
    simbol: '●',
    tokenCss: 'var(--tim-1)',
  },
  {
    id: 'tim-2',
    namaDefault: 'Tim Komodo',
    warna: '#B85A00',
    simbol: '▲',
    tokenCss: 'var(--tim-2)',
  },
  {
    id: 'tim-3',
    namaDefault: 'Tim Cenderawasih',
    warna: '#7B3FB5',
    simbol: '■',
    tokenCss: 'var(--tim-3)',
  },
  {
    id: 'tim-4',
    namaDefault: 'Tim Elang',
    warna: '#08767A',
    simbol: '★',
    tokenCss: 'var(--tim-4)',
  },
  {
    id: 'tim-5',
    namaDefault: 'Tim Harimau',
    warna: '#A8246B',
    simbol: '◆',
    tokenCss: 'var(--tim-5)',
  },
  {
    id: 'tim-6',
    namaDefault: 'Tim Badak',
    warna: '#4A5568',
    simbol: '⬟',
    tokenCss: 'var(--tim-6)',
  },
] as const;

export const MIN_TIM = 2;
export const MAX_TIM = 6;

export function batasiJumlahTim(jumlah: number): number {
  if (!Number.isFinite(jumlah)) {
    return MIN_TIM;
  }
  const bulat = Math.trunc(jumlah);
  if (bulat < MIN_TIM) {
    return MIN_TIM;
  }
  if (bulat > MAX_TIM) {
    return MAX_TIM;
  }
  return bulat;
}

export function buatDaftarTim(
  jumlah: number,
  namaKustom: readonly string[] = [],
): TimState[] {
  const n = batasiJumlahTim(jumlah);
  return PRESET_TIM.slice(0, n).map((preset, idx) => {
    const namaTrim = (namaKustom[idx] ?? '').trim();
    return {
      id: preset.id,
      nama: namaTrim.length > 0 ? namaTrim : preset.namaDefault,
      warna: preset.warna,
      simbol: preset.simbol,
      tokenCss: preset.tokenCss,
      skor: 0,
      streak: 0,
      streakTerpanjang: 0,
      totalWaktuJawabMs: 0,
      rebutBerhasil: 0,
    };
  });
}

/**
 * Mengacak urutan tim satu kali di awal (Fisher-Yates) tanpa mengubah array asal.
 */
export function acakUrutanTim<T>(
  daftar: readonly T[],
  rng: () => number = Math.random,
): T[] {
  const salinan = [...daftar];
  for (let i = salinan.length - 1; i > 0; i--) {
    const raw = rng();
    const aman = Number.isFinite(raw) ? Math.min(0.999999, Math.max(0, raw)) : 0;
    const j = Math.floor(aman * (i + 1));
    const tmp = salinan[i];
    salinan[i] = salinan[j];
    salinan[j] = tmp;
  }
  return salinan;
}

/**
 * Menghitung jumlah soal yang dimainkan agar tiap tim mendapat jumlah giliran setara.
 * Jika totalSoal bukan kelipatan jumlahTim, sisa soal tidak dimainkan.
 */
export function hitungPembagianSoal(
  totalSoal: number,
  jumlahTim: number,
): InfoPembagianSoal {
  const nTim = batasiJumlahTim(jumlahTim);
  const nSoal =
    Number.isFinite(totalSoal) && totalSoal > 0 ? Math.trunc(totalSoal) : 0;
  const giliranPerTim = Math.floor(nSoal / nTim);
  const dimainkan = giliranPerTim * nTim;
  const sisa = nSoal - dimainkan;
  return {
    totalSoal: nSoal,
    jumlahTim: nTim,
    dimainkan,
    sisa,
    giliranPerTim,
    adaSisa: sisa > 0,
  };
}
