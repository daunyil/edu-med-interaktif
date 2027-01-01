import type {PapanSortir} from '../../data/types';
import type {SnapshotUndo} from './pgEngine';
import {
  acakUrutanTim,
  hitungPembagianPapan,
  klonDaftarTim,
  type TimState,
} from './teams';

export const DETIK_SORTIR_DEFAULT = 90;
export const POIN_KARTU_SORTIR_BENAR = 20;
export const POIN_BONUS_SEMPURNA_SORTIR = 50;

export interface KartuSortirTeracak {
  idKartu: number;
  teks: string;
  kategoriIndeks: number;
}

export interface SalahTerakhirSortir {
  idKartu: number;
  kategoriIndeks: number;
  nonce: number;
}

export interface HasilPapanSortir {
  idTim: string;
  namaTim: string;
  jumlahBenar: number;
  totalKartu: number;
  jumlahSalah: number;
  poinKartu: number;
  bonusSempurna: number;
  totalPoin: number;
  waktuHabis: boolean;
  dibatalkan: boolean;
}

export type FaseSortir = 'siap' | 'umumkan' | 'menjawab' | 'buka' | 'selesai';
export type ModeSortir = 'tim' | 'latihan';

export interface SnapshotUndoLatihanSortir {
  fase: FaseSortir;
  penempatan: Record<number, number>;
  jumlahSalahPapan: number;
  hasilPapan: HasilPapanSortir | null;
  totalBenarLatihan: number;
  totalKartuLatihan: number;
  label: string;
}

export interface SortirState {
  fase: FaseSortir;
  mode: ModeSortir;
  papan: PapanSortir[];
  jumlahPapanDimainkan: number;
  jumlahPapanSisa: number;
  indeksPapan: number;
  tim: TimState[];
  timAktifIndeks: number;
  kartuUrutan: KartuSortirTeracak[];
  /** Peta idKartu -> kategoriIndeks untuk kartu yang sudah ditempatkan tepat */
  penempatan: Record<number, number>;
  kartuTerpilihId: number | null;
  jumlahSalahPapan: number;
  salahTerakhir: SalahTerakhirSortir | null;
  timerTotalMs: number;
  timerSisaMs: number;
  timerMulaiTimestamp: number | null;
  jeda: boolean;
  hasilPapan: HasilPapanSortir | null;
  riwayatUndo: SnapshotUndo[];
  riwayatUndoLatihan: SnapshotUndoLatihanSortir[];
  pesanUndo: string | null;
  totalBenarLatihan: number;
  totalKartuLatihan: number;
}

export type SortirAction =
  | {type: 'MULAI_GAME'; tim: readonly TimState[]}
  | {type: 'MULAI_LATIHAN'; rng?: () => number}
  | {type: 'ULANGI_PAPAN'; rng?: () => number}
  | {type: 'MULAI_MENJAWAB'; nowMs: number; rng?: () => number}
  | {type: 'PILIH_KARTU'; idKartu: number}
  | {
      type: 'TARUH_KE_KATEGORI';
      idKartu: number;
      kategoriIndeks: number;
      nowMs: number;
    }
  | {type: 'BERSIHKAN_SALAH'}
  | {type: 'WAKTU_HABIS'; nowMs: number}
  | {type: 'PAPAN_BERIKUTNYA'; rng?: () => number}
  | {type: 'TOGGLE_JEDA'; nowMs: number}
  | {type: 'BATALKAN_NILAI'}
  | {type: 'KEMBALI_SIAP'; tim?: readonly TimState[]};

function klonPapan(papan: readonly PapanSortir[]): PapanSortir[] {
  return papan.map((p) => ({
    kategori: [...p.kategori],
    kartu: p.kartu.map((k) => ({...k})),
  }));
}

function buatKartuTeracak(
  papan: PapanSortir | undefined,
  rng: () => number = Math.random,
): KartuSortirTeracak[] {
  if (!papan) {
    return [];
  }
  const dasar: KartuSortirTeracak[] = papan.kartu.map((k, idx) => ({
    idKartu: idx,
    teks: k.teks,
    kategoriIndeks: k.kategoriIndeks,
  }));
  return acakUrutanTim(dasar, rng);
}

export function buatStateSortirAwal(
  papan: readonly PapanSortir[],
  timAwal: readonly TimState[] = [],
): SortirState {
  const daftarPapan = klonPapan(papan);
  const totalMs = DETIK_SORTIR_DEFAULT * 1000;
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
    kartuUrutan: [],
    penempatan: {},
    kartuTerpilihId: null,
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
    totalKartuLatihan: 0,
  };
}

export function hitungSisaWaktuSortirMs(
  state: SortirState,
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

export function hitungJumlahTerpilah(state: SortirState): number {
  return Object.keys(state.penempatan).length;
}

export function hitungSkorTampilSortir(state: SortirState): number {
  const timAktif = state.tim[state.timAktifIndeks];
  if (!timAktif) {
    return 0;
  }
  if (state.fase === 'menjawab') {
    return timAktif.skor + hitungJumlahTerpilah(state) * POIN_KARTU_SORTIR_BENAR;
  }
  return timAktif.skor;
}

function selesaikanPapanSortir(
  state: SortirState,
  penempatanBaru: Record<number, number>,
  sisaMs: number,
  waktuHabis: boolean,
  riwayatUndoLatihanBaru?: SnapshotUndoLatihanSortir[],
): SortirState {
  const papanAktif = state.papan[state.indeksPapan];
  const totalKartu = papanAktif ? papanAktif.kartu.length : 0;
  const jumlahBenar = Object.keys(penempatanBaru).length;
  const semuaTuntas = totalKartu > 0 && jumlahBenar === totalKartu;

  // Isolasi 100% Mode Latihan Bersama: tidak menyentuh state.tim sama sekali
  if (state.mode === 'latihan') {
    return {
      ...state,
      fase: 'buka',
      penempatan: penempatanBaru,
      kartuTerpilihId: null,
      salahTerakhir: null,
      timerMulaiTimestamp: null,
      jeda: false,
      riwayatUndoLatihan: riwayatUndoLatihanBaru ?? state.riwayatUndoLatihan,
      pesanUndo: null,
      totalBenarLatihan: state.totalBenarLatihan + jumlahBenar,
      totalKartuLatihan: state.totalKartuLatihan + totalKartu,
      hasilPapan: {
        idTim: 'latihan',
        namaTim: 'Latihan Bersama',
        jumlahBenar,
        totalKartu,
        jumlahSalah: state.jumlahSalahPapan,
        poinKartu: 0,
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

  const poinKartu = jumlahBenar * POIN_KARTU_SORTIR_BENAR;
  const bonusSempurna =
    !waktuHabis && semuaTuntas && state.jumlahSalahPapan === 0
      ? POIN_BONUS_SEMPURNA_SORTIR
      : 0;
  const totalPoin = poinKartu + bonusSempurna;
  const waktuPakaiMs = Math.max(0, state.timerTotalMs - sisaMs);

  const timBerikut = klonDaftarTim(state.tim);
  let riwayatBerikut = state.riwayatUndo;

  if (totalPoin > 0) {
    timBerikut[state.timAktifIndeks] = {
      ...timAktif,
      skor: timAktif.skor + totalPoin,
      totalWaktuJawabMs: timAktif.totalWaktuJawabMs + waktuPakaiMs,
    };
    riwayatBerikut = [
      ...state.riwayatUndo,
      {
        tim: klonDaftarTim(state.tim),
        label: `Pilah Kategori ${timAktif.nama} +${totalPoin}`,
      },
    ];
  } else {
    timBerikut[state.timAktifIndeks] = {
      ...timAktif,
      totalWaktuJawabMs: timAktif.totalWaktuJawabMs + waktuPakaiMs,
    };
  }

  return {
    ...state,
    fase: 'buka',
    tim: timBerikut,
    penempatan: penempatanBaru,
    kartuTerpilihId: null,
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
      totalKartu,
      jumlahSalah: state.jumlahSalahPapan,
      poinKartu,
      bonusSempurna,
      totalPoin,
      waktuHabis,
      dibatalkan: false,
    },
  };
}

export function sortirReducer(
  state: SortirState,
  action: SortirAction,
): SortirState {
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
      const totalMs = DETIK_SORTIR_DEFAULT * 1000;
      return {
        ...state,
        fase: 'umumkan',
        mode: 'tim',
        tim: klonDaftarTim(action.tim),
        jumlahPapanDimainkan: info.dimainkan,
        jumlahPapanSisa: info.sisa,
        indeksPapan: 0,
        timAktifIndeks: 0,
        kartuUrutan: [],
        penempatan: {},
        kartuTerpilihId: null,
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
        totalKartuLatihan: 0,
      };
    }

    case 'MULAI_LATIHAN': {
      if (state.papan.length === 0) {
        return state;
      }
      return {
        ...state,
        fase: 'menjawab',
        mode: 'latihan',
        jumlahPapanDimainkan: state.papan.length,
        jumlahPapanSisa: 0,
        indeksPapan: 0,
        kartuUrutan: buatKartuTeracak(state.papan[0], action.rng),
        penempatan: {},
        kartuTerpilihId: null,
        jumlahSalahPapan: 0,
        salahTerakhir: null,
        timerMulaiTimestamp: null,
        jeda: false,
        hasilPapan: null,
        riwayatUndoLatihan: [],
        pesanUndo: null,
        totalBenarLatihan: 0,
        totalKartuLatihan: 0,
      };
    }

    case 'ULANGI_PAPAN': {
      if (
        state.mode !== 'latihan' ||
        (state.fase !== 'menjawab' && state.fase !== 'buka')
      ) {
        return state;
      }
      const totalBenar =
        state.fase === 'buka' && state.hasilPapan
          ? Math.max(0, state.totalBenarLatihan - state.hasilPapan.jumlahBenar)
          : state.totalBenarLatihan;
      const totalKartu =
        state.fase === 'buka' && state.hasilPapan
          ? Math.max(0, state.totalKartuLatihan - state.hasilPapan.totalKartu)
          : state.totalKartuLatihan;

      return {
        ...state,
        fase: 'menjawab',
        kartuUrutan: buatKartuTeracak(state.papan[state.indeksPapan], action.rng),
        penempatan: {},
        kartuTerpilihId: null,
        jumlahSalahPapan: 0,
        salahTerakhir: null,
        hasilPapan: null,
        riwayatUndoLatihan: [],
        pesanUndo: null,
        totalBenarLatihan: totalBenar,
        totalKartuLatihan: totalKartu,
      };
    }

    case 'MULAI_MENJAWAB': {
      if (state.fase !== 'umumkan') {
        return state;
      }
      const totalMs = DETIK_SORTIR_DEFAULT * 1000;
      return {
        ...state,
        fase: 'menjawab',
        kartuUrutan: buatKartuTeracak(state.papan[state.indeksPapan], action.rng),
        penempatan: {},
        kartuTerpilihId: null,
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
      const papanAktif = state.papan[state.indeksPapan];
      if (
        !papanAktif ||
        action.idKartu < 0 ||
        action.idKartu >= papanAktif.kartu.length ||
        state.penempatan[action.idKartu] !== undefined
      ) {
        return state;
      }
      return {
        ...state,
        kartuTerpilihId:
          state.kartuTerpilihId === action.idKartu ? null : action.idKartu,
        salahTerakhir: null,
      };
    }

    case 'TARUH_KE_KATEGORI': {
      if (state.fase !== 'menjawab' || state.jeda) {
        return state;
      }
      const papanAktif = state.papan[state.indeksPapan];
      if (!papanAktif) {
        return state;
      }
      const kartu = papanAktif.kartu[action.idKartu];
      if (
        !kartu ||
        action.kategoriIndeks < 0 ||
        action.kategoriIndeks >= papanAktif.kategori.length ||
        state.penempatan[action.idKartu] !== undefined
      ) {
        return state;
      }

      if (kartu.kategoriIndeks === action.kategoriIndeks) {
        const penempatanBaru = {
          ...state.penempatan,
          [action.idKartu]: action.kategoriIndeks,
        };
        const riwayatLatihanBaru =
          state.mode === 'latihan'
            ? [
                ...state.riwayatUndoLatihan,
                {
                  fase: state.fase,
                  penempatan: {...state.penempatan},
                  jumlahSalahPapan: state.jumlahSalahPapan,
                  hasilPapan: state.hasilPapan,
                  totalBenarLatihan: state.totalBenarLatihan,
                  totalKartuLatihan: state.totalKartuLatihan,
                  label: `Kartu "${kartu.teks}"`,
                },
              ]
            : state.riwayatUndoLatihan;

        if (Object.keys(penempatanBaru).length >= papanAktif.kartu.length) {
          const sisa =
            state.mode === 'latihan'
              ? state.timerSisaMs
              : hitungSisaWaktuSortirMs(state, action.nowMs);
          return selesaikanPapanSortir(
            state,
            penempatanBaru,
            sisa,
            false,
            riwayatLatihanBaru,
          );
        }

        return {
          ...state,
          penempatan: penempatanBaru,
          kartuTerpilihId: null,
          salahTerakhir: null,
          riwayatUndoLatihan: riwayatLatihanBaru,
          pesanUndo: null,
        };
      }

      return {
        ...state,
        kartuTerpilihId: null,
        jumlahSalahPapan: state.jumlahSalahPapan + 1,
        salahTerakhir: {
          idKartu: action.idKartu,
          kategoriIndeks: action.kategoriIndeks,
          nonce: (state.salahTerakhir?.nonce ?? 0) + 1,
        },
      };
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
      return selesaikanPapanSortir(state, state.penempatan, 0, true);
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
          kartuTerpilihId: null,
          salahTerakhir: null,
          timerMulaiTimestamp: null,
          jeda: false,
        };
      }
      if (state.mode === 'latihan') {
        return {
          ...state,
          fase: 'menjawab',
          indeksPapan: berikut,
          kartuUrutan: buatKartuTeracak(state.papan[berikut], action.rng),
          penempatan: {},
          kartuTerpilihId: null,
          jumlahSalahPapan: 0,
          salahTerakhir: null,
          timerMulaiTimestamp: null,
          jeda: false,
          hasilPapan: null,
          riwayatUndoLatihan: [],
          pesanUndo: null,
        };
      }
      const totalMs = DETIK_SORTIR_DEFAULT * 1000;
      return {
        ...state,
        fase: 'umumkan',
        indeksPapan: berikut,
        timAktifIndeks: (state.timAktifIndeks + 1) % state.tim.length,
        kartuUrutan: [],
        penempatan: {},
        kartuTerpilihId: null,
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
        const sisa = hitungSisaWaktuSortirMs(state, action.nowMs);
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
          penempatan: {...terakhir.penempatan},
          jumlahSalahPapan: terakhir.jumlahSalahPapan,
          hasilPapan: terakhir.hasilPapan,
          totalBenarLatihan: terakhir.totalBenarLatihan,
          totalKartuLatihan: terakhir.totalKartuLatihan,
          kartuTerpilihId: null,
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
      return buatStateSortirAwal(state.papan, action.tim ?? state.tim);
    }
  }
}
