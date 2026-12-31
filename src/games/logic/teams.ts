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
  peringkatTerendah?: number;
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

export interface InfoPembagianPapan {
  totalPapan: number;
  jumlahTim: number;
  dimainkan: number;
  sisa: number;
  cukup: boolean;
  adaSisa: boolean;
}

export function klonDaftarTim(tim: readonly TimState[]): TimState[] {
  return tim.map((t) => ({...t}));
}

/**
 * Menghitung kecukupan papan untuk game berbasis papan (Jodohkan & Susun Linimasa).
 * Satu papan dimainkan satu tim; game hanya bisa mulai jika totalPapan >= jumlahTim.
 */
export function hitungPembagianPapan(
  totalPapan: number,
  jumlahTim: number,
): InfoPembagianPapan {
  const nTim = batasiJumlahTim(jumlahTim);
  const nPapan =
    Number.isFinite(totalPapan) && totalPapan > 0 ? Math.trunc(totalPapan) : 0;
  const cukup = nPapan >= nTim;
  const dimainkan = cukup ? nTim : 0;
  const sisa = cukup ? nPapan - nTim : nPapan;
  return {
    totalPapan: nPapan,
    jumlahTim: nTim,
    dimainkan,
    sisa,
    cukup,
    adaSisa: cukup && sisa > 0,
  };
}

/**
 * Membentuk atau memperbarui daftar tim sesi lintas-slide.
 * - Jika belum ada tim sesi, tim baru dibuat dan urutannya diacak sekali.
 * - Jika guru mengubah tim di tengah sesi, skor & statistik tim yang tetap ikut
 *   dipertahankan beserta urutan gilirannya; tim baru ditambahkan di akhir.
 */
export function perbaruiDaftarTimSesi(
  timLama: readonly TimState[],
  jumlahBaru: number,
  namaKustom: readonly string[] = [],
  rng: () => number = Math.random,
): TimState[] {
  const n = batasiJumlahTim(jumlahBaru);
  const presetTerpilih = PRESET_TIM.slice(0, n);

  if (timLama.length === 0) {
    return acakUrutanTim(buatDaftarTim(n, namaKustom), rng);
  }

  const namaById = new Map<string, string>();
  presetTerpilih.forEach((preset, idx) => {
    const namaTrim = (namaKustom[idx] ?? '').trim();
    namaById.set(preset.id, namaTrim.length > 0 ? namaTrim : preset.namaDefault);
  });

  const targetIds = new Set(presetTerpilih.map((p) => p.id));
  const dipertahankan: TimState[] = [];
  const sudahAda = new Set<string>();

  for (const tim of timLama) {
    if (targetIds.has(tim.id)) {
      dipertahankan.push({
        ...tim,
        nama: namaById.get(tim.id) ?? tim.nama,
      });
      sudahAda.add(tim.id);
    }
  }

  for (const preset of presetTerpilih) {
    if (!sudahAda.has(preset.id)) {
      dipertahankan.push({
        id: preset.id,
        nama: namaById.get(preset.id) ?? preset.namaDefault,
        warna: preset.warna,
        simbol: preset.simbol,
        tokenCss: preset.tokenCss,
        skor: 0,
        streak: 0,
        streakTerpanjang: 0,
        totalWaktuJawabMs: 0,
        rebutBerhasil: 0,
      });
    }
  }

  return dipertahankan;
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

/**
 * Pembanding peringkat resmi SPEC.md:
 * 1) skor tertinggi, 2) streakTerpanjang tertinggi, 3) totalWaktuJawabMs tercepat.
 * Mengembalikan 0 jika seri persis (juara bersama).
 */
export function bandingkanPeringkatTim(a: TimState, b: TimState): number {
  if (b.skor !== a.skor) {
    return b.skor - a.skor;
  }
  if (b.streakTerpanjang !== a.streakTerpanjang) {
    return b.streakTerpanjang - a.streakTerpanjang;
  }
  return a.totalWaktuJawabMs - b.totalWaktuJawabMs;
}

/**
 * Memperbarui field peringkatTerendah pada tiap tim setelah skor berubah
 * (hanya aktif saat minimal satu tim sudah memiliki skor > 0).
 * Urutan asli array tim (urutan giliran) tetap dipertahankan.
 */
export function perbaruiPeringkatTerendah(
  tim: readonly TimState[],
): TimState[] {
  if (tim.length === 0 || !tim.some((t) => t.skor > 0)) {
    return klonDaftarTim(tim);
  }

  const terurut = [...tim].sort(bandingkanPeringkatTim);
  const peringkatById = new Map<string, number>();

  for (let i = 0; i < terurut.length; i++) {
    const prev = i > 0 ? terurut[i - 1] : null;
    const peringkat =
      prev && bandingkanPeringkatTim(prev, terurut[i]) === 0
        ? (peringkatById.get(prev.id) ?? i + 1)
        : i + 1;
    peringkatById.set(terurut[i].id, peringkat);
  }

  return tim.map((t) => {
    const peringkatKini = peringkatById.get(t.id) ?? tim.length;
    const terendahBaru =
      t.peringkatTerendah === undefined
        ? peringkatKini
        : Math.max(t.peringkatTerendah, peringkatKini);
    return {
      ...t,
      peringkatTerendah: terendahBaru,
    };
  });
}

