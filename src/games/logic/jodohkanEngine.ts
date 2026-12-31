import type {SnapshotUndo} from './pgEngine';
import {
  acakUrutanTim,
  hitungPembagianPapan,
  klonDaftarTim,
  type TimState,
} from './teams';

export const DETIK_JODOHKAN_DEFAULT = 90;
export const POIN_PASANGAN_BENAR = 20;
export const POIN_BONUS_SEMPURNA_JODOHKAN = 50;

export interface PasanganJodoh {
  kiri: string;
  kanan: string;
}

export interface KartuKananJodoh {
  idPasangan: number;
  teks: string;
}

export interface PilihanKartuJodoh {
  kolom: 'kiri' | 'kanan';
  idPasangan: number;
}

export interface SalahTerakhirJodoh {
  idKiri: number;
  idKanan: number;
  nonce: number;
}

export interface HasilPapanJodohkan {
  idTim: string;
  namaTim: string;
  jumlahBenar: number;
  totalPasangan: number;
  jumlahSalah: number;
  poinPasangan: number;
  bonusSempurna: number;
  totalPoin: number;
  waktuHabis: boolean;
  dibatalkan: boolean;
}

export type FaseJodohkan = 'siap' | 'umumkan' | 'menjawab' | 'buka' | 'selesai';
export type ModeJodohkan = 'tim' | 'latihan';

export interface SnapshotUndoLatihanJodoh {
  fase: FaseJodohkan;
  pasanganTerkunci: number[];
  jumlahSalahPapan: number;
  hasilPapan: HasilPapanJodohkan | null;
  totalBenarLatihan: number;
  totalPasanganLatihan: number;
  label: string;
}

export interface JodohkanState {
  fase: FaseJodohkan;
  mode: ModeJodohkan;
  papan: PasanganJodoh[][];
  jumlahPapanDimainkan: number;
  jumlahPapanSisa: number;
  indeksPapan: number;
  tim: TimState[];
  timAktifIndeks: number;
  kartuKanan: KartuKananJodoh[];
  pilihanAktif: PilihanKartuJodoh | null;
  pasanganTerkunci: number[];
  jumlahSalahPapan: number;
  salahTerakhir: SalahTerakhirJodoh | null;
  timerTotalMs: number;
  timerSisaMs: number;
  timerMulaiTimestamp: number | null;
  jeda: boolean;
  hasilPapan: HasilPapanJodohkan | null;
  riwayatUndo: SnapshotUndo[];
  riwayatUndoLatihan: SnapshotUndoLatihanJodoh[];
  pesanUndo: string | null;
  totalBenarLatihan: number;
  totalPasanganLatihan: number;
}

export type JodohkanAction =
  | {type: 'MULAI_GAME'; tim: readonly TimState[]}
  | {type: 'MULAI_LATIHAN'; rng?: () => number}
  | {type: 'ULANGI_PAPAN'; rng?: () => number}
  | {type: 'MULAI_MENJAWAB'; nowMs: number; rng?: () => number}
  | {
      type: 'PILIH_KARTU';
      kolom: 'kiri' | 'kanan';
      idPasangan: number;
      nowMs: number;
    }
  | {
      type: 'COBA_PASANGKAN';
      idKiri: number;
      idKanan: number;
      nowMs: number;
    }
  | {type: 'BERSIHKAN_SALAH'}
  | {type: 'WAKTU_HABIS'; nowMs: number}
  | {type: 'PAPAN_BERIKUTNYA'; rng?: () => number}
  | {type: 'TOGGLE_JEDA'; nowMs: number}
  | {type: 'BATALKAN_NILAI'}
  | {type: 'KEMBALI_SIAP'; tim?: readonly TimState[]};

function buatKartuKananTeracak(
  papan: readonly PasanganJodoh[],
  rng: () => number = Math.random,
): KartuKananJodoh[] {
  const dasar: KartuKananJodoh[] = papan.map((p, idx) => ({
    idPasangan: idx,
    teks: p.kanan,
  }));
  const teracak = acakUrutanTim(dasar, rng);
  if (
    teracak.length >= 2 &&
    teracak.every((item, idx) => item.idPasangan === idx)
  ) {
    const tmp = teracak[0];
    teracak[0] = teracak[1];
    teracak[1] = tmp;
  }
  return teracak;
}

export function buatStateJodohkanAwal(
  papan: readonly PasanganJodoh[][],
  timAwal: readonly TimState[] = [],
): JodohkanState {
  const daftarPapan = papan.map((b) => b.map((p) => ({...p})));
  const totalMs = DETIK_JODOHKAN_DEFAULT * 1000;
  const jumlahTimRef = timAwal.length >= 2 ? timAwal.length : 2;
  const info = hitungPembagianPapan(daftarPapan.length, jumlahTimRef);

  return {
    fase: 'siap',
    mode: 'tim',
    papan: daftarPapan,
    jumlahPapanDimainkan: info.dimainkan,
    jumlahPapanSisa: info.sisa,
    indeksPapan: 0,
    tim: klonDaftarTim(timAwal),
    timAktifIndeks: 0,
    kartuKanan: [],
    pilihanAktif: null,
    pasanganTerkunci: [],
    jumlahSalahPapan: 0,
    salahTerakhir: null,
    timerTotalMs: totalMs,
    timerSisaMs: totalMs,
    timerMulaiTimestamp: null,
    jeda: false,
    hasilPapan: null,
    riwayatUndo: [],
    riwayatUndoLatihan: [],
    pesanUndo: null,
    totalBenarLatihan: 0,
    totalPasanganLatihan: 0,
  };
}

export function hitungSisaWaktuJodohkanMs(
  state: JodohkanState,
  nowMs: number,
): number {
  if (
    state.jeda ||
    state.timerMulaiTimestamp === null ||
    state.fase !== 'menjawab'
  ) {
    return Math.max(0, state.timerSisaMs);
  }
  const berlalu = Math.max(0, nowMs - state.timerMulaiTimestamp);
  return Math.max(0, state.timerSisaMs - berlalu);
}

/**
 * Skor tim aktif saat tampil di HUD selama papan berlangsung (termasuk pasangan yg sudah terkunci).
 */
export function hitungSkorTampilJodohkan(state: JodohkanState): number {
  const timAktif = state.tim[state.timAktifIndeks];
  if (!timAktif) {
    return 0;
  }
  if (state.fase === 'menjawab') {
    return timAktif.skor + state.pasanganTerkunci.length * POIN_PASANGAN_BENAR;
  }
  return timAktif.skor;
}

function selesaikanPapanJodohkan(
  state: JodohkanState,
  pasanganTerkunciBaru: number[],
  sisaMs: number,
  waktuHabis: boolean,
  riwayatUndoLatihanBaru?: SnapshotUndoLatihanJodoh[],
): JodohkanState {
  const papanAktif = state.papan[state.indeksPapan] ?? [];
  const jumlahBenar = pasanganTerkunciBaru.length;
  const totalPasangan = papanAktif.length;
  const semuaTuntas = totalPasangan > 0 && jumlahBenar === totalPasangan;

  // Mode Latihan Bersama: tidak pernah mengubah skor/statistik tim sesi
  if (state.mode === 'latihan') {
    return {
      ...state,
      fase: 'buka',
      pasanganTerkunci: pasanganTerkunciBaru,
      pilihanAktif: null,
      salahTerakhir: null,
      timerMulaiTimestamp: null,
      jeda: false,
      riwayatUndoLatihan: riwayatUndoLatihanBaru ?? state.riwayatUndoLatihan,
      pesanUndo: null,
      totalBenarLatihan: state.totalBenarLatihan + jumlahBenar,
      totalPasanganLatihan: state.totalPasanganLatihan + totalPasangan,
      hasilPapan: {
        idTim: 'latihan',
        namaTim: 'Latihan Bersama',
        jumlahBenar,
        totalPasangan,
        jumlahSalah: state.jumlahSalahPapan,
        poinPasangan: 0,
        bonusSempurna: 0,
        totalPoin: 0,
        waktuHabis: false,
        dibatalkan: false,
      },
    };
  }

  const timAktif = state.tim[state.timAktifIndeks];
  if (!timAktif) {
    return state;
  }

  const poinPasangan = jumlahBenar * POIN_PASANGAN_BENAR;
  const bonusSempurna =
    !waktuHabis && semuaTuntas && state.jumlahSalahPapan === 0
      ? POIN_BONUS_SEMPURNA_JODOHKAN
      : 0;
  const totalPoin = poinPasangan + bonusSempurna;
  const waktuPakaiMs = Math.max(0, state.timerTotalMs - sisaMs);

  let timBerikut = state.tim;
  let riwayatBerikut = state.riwayatUndo;

  if (totalPoin > 0) {
    timBerikut = klonDaftarTim(state.tim);
    timBerikut[state.timAktifIndeks] = {
      ...timAktif,
      skor: timAktif.skor + totalPoin,
      totalWaktuJawabMs: timAktif.totalWaktuJawabMs + waktuPakaiMs,
      // Jodohkan tidak menambah atau memadamkan streak
    };
    riwayatBerikut = [
      ...state.riwayatUndo,
      {
        tim: klonDaftarTim(state.tim),
        label: `Jodohkan ${timAktif.nama} +${totalPoin}`,
      },
    ];
  } else {
    timBerikut = klonDaftarTim(state.tim);
    timBerikut[state.timAktifIndeks] = {
      ...timAktif,
      totalWaktuJawabMs: timAktif.totalWaktuJawabMs + waktuPakaiMs,
    };
  }

  return {
    ...state,
    fase: 'buka',
    tim: timBerikut,
    pasanganTerkunci: pasanganTerkunciBaru,
    pilihanAktif: null,
    salahTerakhir: null,
    timerSisaMs: sisaMs,
    timerMulaiTimestamp: null,
    jeda: false,
    riwayatUndo: riwayatBerikut,
    pesanUndo: null,
    hasilPapan: {
      idTim: timAktif.id,
      namaTim: timAktif.nama,
      jumlahBenar,
      totalPasangan,
      jumlahSalah: state.jumlahSalahPapan,
      poinPasangan,
      bonusSempurna,
      totalPoin,
      waktuHabis,
      dibatalkan: false,
    },
  };
}

function evaluasiPasangan(
  state: JodohkanState,
  idKiri: number,
  idKanan: number,
  nowMs: number,
): JodohkanState {
  const papanAktif = state.papan[state.indeksPapan] ?? [];
  if (
    idKiri < 0 ||
    idKiri >= papanAktif.length ||
    idKanan < 0 ||
    idKanan >= papanAktif.length
  ) {
    return state;
  }
  if (
    state.pasanganTerkunci.includes(idKiri) ||
    state.pasanganTerkunci.includes(idKanan)
  ) {
    return state;
  }

  if (idKiri === idKanan) {
    const terkunciBaru = [...state.pasanganTerkunci, idKiri];
    const riwayatLatihanBaru =
      state.mode === 'latihan'
        ? [
            ...state.riwayatUndoLatihan,
            {
              fase: state.fase,
              pasanganTerkunci: [...state.pasanganTerkunci],
              jumlahSalahPapan: state.jumlahSalahPapan,
              hasilPapan: state.hasilPapan,
              totalBenarLatihan: state.totalBenarLatihan,
              totalPasanganLatihan: state.totalPasanganLatihan,
              label: `Pasangan "${papanAktif[idKiri]?.kiri ?? ''}"`,
            },
          ]
        : state.riwayatUndoLatihan;

    if (terkunciBaru.length >= papanAktif.length) {
      const sisa =
        state.mode === 'latihan'
          ? state.timerSisaMs
          : hitungSisaWaktuJodohkanMs(state, nowMs);
      return selesaikanPapanJodohkan(
        state,
        terkunciBaru,
        sisa,
        false,
        riwayatLatihanBaru,
      );
    }
    return {
      ...state,
      pasanganTerkunci: terkunciBaru,
      pilihanAktif: null,
      salahTerakhir: null,
      riwayatUndoLatihan: riwayatLatihanBaru,
      pesanUndo: null,
    };
  }

  return {
    ...state,
    pilihanAktif: null,
    jumlahSalahPapan: state.jumlahSalahPapan + 1,
    salahTerakhir: {
      idKiri,
      idKanan,
      nonce: (state.salahTerakhir?.nonce ?? 0) + 1,
    },
  };
}

export function jodohkanReducer(
  state: JodohkanState,
  action: JodohkanAction,
): JodohkanState {
  switch (action.type) {
    case 'MULAI_GAME': {
      if (action.tim.length < 2) {
        return state;
      }
      const info = hitungPembagianPapan(state.papan.length, action.tim.length);
      if (!info.cukup) {
        return {
          ...state,
          fase: 'siap',
          tim: klonDaftarTim(action.tim),
          jumlahPapanDimainkan: 0,
          jumlahPapanSisa: state.papan.length,
        };
      }
      const totalMs = DETIK_JODOHKAN_DEFAULT * 1000;
      return {
        ...state,
        fase: 'umumkan',
        mode: 'tim',
        tim: klonDaftarTim(action.tim),
        jumlahPapanDimainkan: info.dimainkan,
        jumlahPapanSisa: info.sisa,
        indeksPapan: 0,
        timAktifIndeks: 0,
        kartuKanan: [],
        pilihanAktif: null,
        pasanganTerkunci: [],
        jumlahSalahPapan: 0,
        salahTerakhir: null,
        timerTotalMs: totalMs,
        timerSisaMs: totalMs,
        timerMulaiTimestamp: null,
        jeda: false,
        hasilPapan: null,
        riwayatUndo: [],
        riwayatUndoLatihan: [],
        pesanUndo: null,
        totalBenarLatihan: 0,
        totalPasanganLatihan: 0,
      };
    }

    case 'MULAI_LATIHAN': {
      if (state.papan.length === 0) {
        return state;
      }
      const papanPertama = state.papan[0] ?? [];
      return {
        ...state,
        fase: 'menjawab',
        mode: 'latihan',
        jumlahPapanDimainkan: state.papan.length,
        jumlahPapanSisa: 0,
        indeksPapan: 0,
        kartuKanan: buatKartuKananTeracak(papanPertama, action.rng),
        pilihanAktif: null,
        pasanganTerkunci: [],
        jumlahSalahPapan: 0,
        salahTerakhir: null,
        timerMulaiTimestamp: null,
        jeda: false,
        hasilPapan: null,
        riwayatUndoLatihan: [],
        pesanUndo: null,
        totalBenarLatihan: 0,
        totalPasanganLatihan: 0,
      };
    }

    case 'ULANGI_PAPAN': {
      if (
        state.mode !== 'latihan' ||
        (state.fase !== 'menjawab' && state.fase !== 'buka')
      ) {
        return state;
      }
      const papanAktif = state.papan[state.indeksPapan] ?? [];
      const totalBenar =
        state.fase === 'buka' && state.hasilPapan
          ? Math.max(0, state.totalBenarLatihan - state.hasilPapan.jumlahBenar)
          : state.totalBenarLatihan;
      const totalPasangan =
        state.fase === 'buka' && state.hasilPapan
          ? Math.max(
              0,
              state.totalPasanganLatihan - state.hasilPapan.totalPasangan,
            )
          : state.totalPasanganLatihan;

      return {
        ...state,
        fase: 'menjawab',
        kartuKanan: buatKartuKananTeracak(papanAktif, action.rng),
        pilihanAktif: null,
        pasanganTerkunci: [],
        jumlahSalahPapan: 0,
        salahTerakhir: null,
        hasilPapan: null,
        riwayatUndoLatihan: [],
        pesanUndo: null,
        totalBenarLatihan: totalBenar,
        totalPasanganLatihan: totalPasangan,
      };
    }

    case 'MULAI_MENJAWAB': {
      if (state.fase !== 'umumkan') {
        return state;
      }
      const papanAktif = state.papan[state.indeksPapan] ?? [];
      const totalMs = DETIK_JODOHKAN_DEFAULT * 1000;
      return {
        ...state,
        fase: 'menjawab',
        kartuKanan: buatKartuKananTeracak(papanAktif, action.rng),
        pilihanAktif: null,
        pasanganTerkunci: [],
        jumlahSalahPapan: 0,
        salahTerakhir: null,
        timerTotalMs: totalMs,
        timerSisaMs: totalMs,
        timerMulaiTimestamp: action.nowMs,
        jeda: false,
        hasilPapan: null,
        pesanUndo: null,
      };
    }

    case 'PILIH_KARTU': {
      if (state.fase !== 'menjawab' || state.jeda) {
        return state;
      }
      const papanAktif = state.papan[state.indeksPapan] ?? [];
      if (
        action.idPasangan < 0 ||
        action.idPasangan >= papanAktif.length ||
        state.pasanganTerkunci.includes(action.idPasangan)
      ) {
        return state;
      }

      if (!state.pilihanAktif) {
        return {
          ...state,
          pilihanAktif: {kolom: action.kolom, idPasangan: action.idPasangan},
          salahTerakhir: null,
        };
      }

      // Mengetuk kolom yang sama hanya memindahkan pilihan (atau batal pilih jika kartu sama)
      if (state.pilihanAktif.kolom === action.kolom) {
        if (state.pilihanAktif.idPasangan === action.idPasangan) {
          return {...state, pilihanAktif: null};
        }
        return {
          ...state,
          pilihanAktif: {kolom: action.kolom, idPasangan: action.idPasangan},
          salahTerakhir: null,
        };
      }

      const idKiri =
        action.kolom === 'kiri'
          ? action.idPasangan
          : state.pilihanAktif.idPasangan;
      const idKanan =
        action.kolom === 'kanan'
          ? action.idPasangan
          : state.pilihanAktif.idPasangan;

      return evaluasiPasangan(state, idKiri, idKanan, action.nowMs);
    }

    case 'COBA_PASANGKAN': {
      if (state.fase !== 'menjawab' || state.jeda) {
        return state;
      }
      return evaluasiPasangan(state, action.idKiri, action.idKanan, action.nowMs);
    }

    case 'BERSIHKAN_SALAH': {
      if (!state.salahTerakhir) {
        return state;
      }
      return {...state, salahTerakhir: null};
    }

    case 'WAKTU_HABIS': {
      if (state.mode === 'latihan' || state.fase !== 'menjawab' || state.jeda) {
        return state;
      }
      return selesaikanPapanJodohkan(state, state.pasanganTerkunci, 0, true);
    }

    case 'PAPAN_BERIKUTNYA': {
      if (state.fase !== 'buka') {
        return state;
      }
      const berikut = state.indeksPapan + 1;
      if (berikut >= state.jumlahPapanDimainkan) {
        return {
          ...state,
          fase: 'selesai',
          pilihanAktif: null,
          salahTerakhir: null,
          timerMulaiTimestamp: null,
          jeda: false,
        };
      }
      if (state.mode === 'latihan') {
        const papanBerikut = state.papan[berikut] ?? [];
        return {
          ...state,
          fase: 'menjawab',
          indeksPapan: berikut,
          kartuKanan: buatKartuKananTeracak(papanBerikut, action.rng),
          pilihanAktif: null,
          pasanganTerkunci: [],
          jumlahSalahPapan: 0,
          salahTerakhir: null,
          timerMulaiTimestamp: null,
          jeda: false,
          hasilPapan: null,
          riwayatUndoLatihan: [],
          pesanUndo: null,
        };
      }
      const totalMs = DETIK_JODOHKAN_DEFAULT * 1000;
      return {
        ...state,
        fase: 'umumkan',
        indeksPapan: berikut,
        timAktifIndeks: (state.timAktifIndeks + 1) % state.tim.length,
        kartuKanan: [],
        pilihanAktif: null,
        pasanganTerkunci: [],
        jumlahSalahPapan: 0,
        salahTerakhir: null,
        timerTotalMs: totalMs,
        timerSisaMs: totalMs,
        timerMulaiTimestamp: null,
        jeda: false,
        hasilPapan: null,
        pesanUndo: null,
      };
    }

    case 'TOGGLE_JEDA': {
      if (state.mode === 'latihan' || state.fase !== 'menjawab') {
        return state;
      }
      if (!state.jeda) {
        const sisa = hitungSisaWaktuJodohkanMs(state, action.nowMs);
        return {
          ...state,
          jeda: true,
          timerSisaMs: sisa,
          timerMulaiTimestamp: null,
        };
      }
      return {
        ...state,
        jeda: false,
        timerMulaiTimestamp: action.nowMs,
      };
    }

    case 'BATALKAN_NILAI': {
      if (state.mode === 'latihan') {
        if (state.riwayatUndoLatihan.length === 0) {
          return state;
        }
        const terakhir =
          state.riwayatUndoLatihan[state.riwayatUndoLatihan.length - 1];
        return {
          ...state,
          fase: terakhir.fase,
          pasanganTerkunci: [...terakhir.pasanganTerkunci],
          jumlahSalahPapan: terakhir.jumlahSalahPapan,
          hasilPapan: terakhir.hasilPapan,
          totalBenarLatihan: terakhir.totalBenarLatihan,
          totalPasanganLatihan: terakhir.totalPasanganLatihan,
          pilihanAktif: null,
          salahTerakhir: null,
          riwayatUndoLatihan: state.riwayatUndoLatihan.slice(0, -1),
          pesanUndo: `Dibatalkan: ${terakhir.label}`,
        };
      }
      if (state.riwayatUndo.length === 0) {
        return state;
      }
      const terakhir = state.riwayatUndo[state.riwayatUndo.length - 1];
      const hasilDisinkronkan =
        state.fase === 'buka' && state.hasilPapan
          ? {...state.hasilPapan, dibatalkan: true}
          : state.hasilPapan;
      return {
        ...state,
        tim: klonDaftarTim(terakhir.tim),
        riwayatUndo: state.riwayatUndo.slice(0, -1),
        hasilPapan: hasilDisinkronkan,
        pesanUndo: `Dibatalkan: ${terakhir.label}`,
      };
    }

    case 'KEMBALI_SIAP': {
      return buatStateJodohkanAwal(state.papan, action.tim ?? state.tim);
    }
  }
}
