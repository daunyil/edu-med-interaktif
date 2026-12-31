import {
  bandingkanPeringkatTim,
  type TimState,
} from './teams';

export interface EntriPeringkat {
  tim: TimState;
  peringkat: number;
  juaraBersama: boolean;
}

export interface TanggaPodium {
  peringkat: 1 | 2 | 3;
  daftarTim: TimState[];
  juaraBersama: boolean;
}

export type JenisPenghargaan =
  | 'streak_terpanjang'
  | 'bangkit_terhebat'
  | 'perebut_ulung';

export interface PenghargaanPodium {
  jenis: JenisPenghargaan;
  judul: string;
  keterangan: string;
  nilai: number;
  penerima: TimState[];
}

export interface HasilPodium {
  semuaPeringkat: EntriPeringkat[];
  tanggaPodium: TanggaPodium[];
  peringkatBawah: EntriPeringkat[];
  penghargaan: PenghargaanPodium[];
  adaSkor: boolean;
}

/**
 * Mengurutkan tim dan menetapkan angka peringkat sesuai Aturan pasti SPEC.md:
 * 1) skor tertinggi, 2) streakTerpanjang tertinggi, 3) totalWaktuJawabMs tercepat,
 * 4) jika masih sama persis -> juara bersama (peringkat kompetisi 1, 1, 3).
 */
export function hitungPeringkatTim(
  tim: readonly TimState[],
): EntriPeringkat[] {
  if (tim.length === 0) {
    return [];
  }

  const terurut = [...tim].sort(bandingkanPeringkatTim);
  const peringkatMentah: number[] = [];

  for (let i = 0; i < terurut.length; i++) {
    if (i === 0) {
      peringkatMentah.push(1);
    } else if (bandingkanPeringkatTim(terurut[i - 1], terurut[i]) === 0) {
      peringkatMentah.push(peringkatMentah[i - 1]);
    } else {
      peringkatMentah.push(i + 1);
    }
  }

  const hitungPerPeringkat = new Map<number, number>();
  for (const r of peringkatMentah) {
    hitungPerPeringkat.set(r, (hitungPerPeringkat.get(r) ?? 0) + 1);
  }

  return terurut.map((t, idx) => {
    const r = peringkatMentah[idx];
    return {
      tim: {...t},
      peringkat: r,
      juaraBersama: (hitungPerPeringkat.get(r) ?? 0) > 1,
    };
  });
}

/**
 * Menghitung 3 penghargaan sesuai Keputusan tambahan #5 SPEC.md:
 * - Streak Terpanjang (min >= 2)
 * - Bangkit Paling Hebat: kenaikan terbesar (peringkatTerendah - peringkatAkhir), min > 0
 * - Perebut Ulung: rebutBerhasil terbanyak, min >= 1
 * Seri -> semua yang seri mendapatkannya. Tidak ada yang memenuhi -> tidak ditampilkan.
 */
export function hitungPenghargaan(
  peringkatAkhir: readonly EntriPeringkat[],
): PenghargaanPodium[] {
  const hasil: PenghargaanPodium[] = [];

  // 1. Streak Terpanjang (minimal >= 2)
  let maksStreak = 0;
  for (const entri of peringkatAkhir) {
    if (entri.tim.streakTerpanjang > maksStreak) {
      maksStreak = entri.tim.streakTerpanjang;
    }
  }
  if (maksStreak >= 2) {
    const penerima = peringkatAkhir
      .filter((e) => e.tim.streakTerpanjang === maksStreak)
      .map((e) => e.tim);
    hasil.push({
      jenis: 'streak_terpanjang',
      judul: 'Streak Terpanjang',
      keterangan: `${maksStreak} benar beruntun`,
      nilai: maksStreak,
      penerima,
    });
  }

  // 2. Bangkit Paling Hebat (peringkatTerendah - peringkatAkhir > 0)
  let maksKenaikan = 0;
  for (const entri of peringkatAkhir) {
    if (entri.tim.peringkatTerendah === undefined) {
      continue;
    }
    const kenaikan = entri.tim.peringkatTerendah - entri.peringkat;
    if (kenaikan > maksKenaikan) {
      maksKenaikan = kenaikan;
    }
  }
  if (maksKenaikan > 0) {
    const penerima = peringkatAkhir
      .filter(
        (e) =>
          e.tim.peringkatTerendah !== undefined &&
          e.tim.peringkatTerendah - e.peringkat === maksKenaikan,
      )
      .map((e) => e.tim);
    hasil.push({
      jenis: 'bangkit_terhebat',
      judul: 'Bangkit Paling Hebat',
      keterangan: `Naik ${maksKenaikan} peringkat`,
      nilai: maksKenaikan,
      penerima,
    });
  }

  // 3. Perebut Ulung (rebutBerhasil terbanyak, minimal >= 1)
  let maksRebut = 0;
  for (const entri of peringkatAkhir) {
    if (entri.tim.rebutBerhasil > maksRebut) {
      maksRebut = entri.tim.rebutBerhasil;
    }
  }
  if (maksRebut >= 1) {
    const penerima = peringkatAkhir
      .filter((e) => e.tim.rebutBerhasil === maksRebut)
      .map((e) => e.tim);
    hasil.push({
      jenis: 'perebut_ulung',
      judul: 'Perebut Ulung',
      keterangan: `${maksRebut} rebut berhasil`,
      nilai: maksRebut,
      penerima,
    });
  }

  return hasil;
}

/**
 * Menyusun data tampilan Podium lengkap:
 * - Tangga podium untuk peringkat 1, 2, 3 (juara bersama dikelompokkan di tangga yang sama)
 * - Daftar peringkat 4–6 untuk kelas dengan 4–6 tim
 * - Penghargaan khusus yang memenuhi syarat
 */
export function hitungHasilPodium(tim: readonly TimState[]): HasilPodium {
  const adaSkor = tim.length > 0 && tim.some((t) => t.skor > 0);
  if (!adaSkor) {
    return {
      semuaPeringkat: [],
      tanggaPodium: [],
      peringkatBawah: [],
      penghargaan: [],
      adaSkor: false,
    };
  }

  const semuaPeringkat = hitungPeringkatTim(tim);
  const tanggaPodium: TanggaPodium[] = [];

  for (const p of [1, 2, 3] as const) {
    const kelompok = semuaPeringkat.filter((e) => e.peringkat === p);
    if (kelompok.length > 0) {
      tanggaPodium.push({
        peringkat: p,
        daftarTim: kelompok.map((k) => k.tim),
        juaraBersama: kelompok.length > 1,
      });
    }
  }

  const peringkatBawah = semuaPeringkat.filter((e) => e.peringkat >= 4);
  const penghargaan = hitungPenghargaan(semuaPeringkat);

  return {
    semuaPeringkat,
    tanggaPodium,
    peringkatBawah,
    penghargaan,
    adaSkor: true,
  };
}
