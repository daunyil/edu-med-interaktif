import type {Peristiwa} from '../../data/types';
import type {SnapshotUndo} from './pgEngine';
import {
  acakUrutanTim,
  hitungPembagianPapan,
  klonDaftarTim,
  type TimState,
} from './teams';

export const DETIK_LINIMASA_DEFAULT = 90;
export const POIN_KARTU_LINIMASA_BENAR = 20;
export const POIN_BONUS_SEMPURNA_LINIMASA = 50;

export interface KartuPeristiwa {
  id: number;
  urutan: number;
  label: string;
  keterangan: string;
}

export type PilihanLinimasa =
  | {sumber: 'bank'; kartuId: number}
  | {sumber: 'slot'; indeksSlot: number}
  | null;

export interface HasilSlotLinimasa {
  indeksSlot: number;
  kartu: KartuPeristiwa | null;
  benar: boolean;
  urutanBenar: number | null;
  poin: number;
}

export interface HasilPapanLinimasa {
  idTim: string;
  namaTim: string;
  jumlahBenar: number;
  totalKartu: number;
  semuaBenar: boolean;
  poinKartu: number;
  bonusSempurna: number;
  totalPoin: number;
  waktuHabis: boolean;
  hasilSlot: HasilSlotLinimasa[];
  dibatalkan: boolean;
}

export type FaseSusunLinimasa =
  | 'siap'
  | 'umumkan'
  | 'menjawab'
  | 'buka'
  | 'selesai';

export interface SusunLinimasaState {
  fase: FaseSusunLinimasa;
  papan: Peristiwa[][];
  jumlahPapanDimainkan: number;
  jumlahPapanSisa: number;
  indeksPapan: number;
  tim: TimState[];
  timAktifIndeks: number;
  kartuPapan: KartuPeristiwa[];
  urutanBank: number[];
  slot: (number | null)[];
  pilihanAktif: PilihanLinimasa;
  timerTotalMs: number;
  timerSisaMs: number;
  timerMulaiTimestamp: number | null;
  jeda: boolean;
  hasilPapan: HasilPapanLinimasa | null;
  riwayatUndo: SnapshotUndo[];
  pesanUndo: string | null;
}

export type SusunLinimasaAction =
  | {type: 'MULAI_GAME'; tim: readonly TimState[]}
  | {type: 'MULAI_MENJAWAB'; nowMs: number; rng?: () => number}
  | {type: 'PILIH_KARTU_BANK'; kartuId: number}
  | {type: 'PILIH_SLOT'; indeksSlot: number}
  | {type: 'TEMPATKAN_KE_SLOT'; kartuId: number; indeksSlot: number}
  | {type: 'KEMBALIKAN_KE_BANK'; indeksSlot: number}
  | {type: 'KUNCI_JAWABAN'; nowMs: number}
  | {type: 'WAKTU_HABIS'; nowMs: number}
  | {type: 'PAPAN_BERIKUTNYA'}
  | {type: 'TOGGLE_JEDA'; nowMs: number}
  | {type: 'BATALKAN_NILAI'}
  | {type: 'KEMBALI_SIAP'; tim?: readonly TimState[]};

function siapkanKartuPapan(
  papan: readonly Peristiwa[],
  rng: () => number = Math.random,
): {kartuPapan: KartuPeristiwa[]; urutanBank: number[]} {
  const terurut = [...papan].sort((a, b) => a.urutan - b.urutan);
  const kartuPapan: KartuPeristiwa[] = terurut.map((item, idx) => ({
    id: idx,
    urutan: item.urutan,
    label: item.label,
    keterangan: item.keterangan,
  }));
  const daftarId = kartuPapan.map((k) => k.id);
  const urutanBank = acakUrutanTim(daftarId, rng);
  if (
    urutanBank.length >= 2 &&
    urutanBank.every((id, idx) => id === idx)
  ) {
    const tmp = urutanBank[0];
    urutanBank[0] = urutanBank[1];
    urutanBank[1] = tmp;
  }
  return {kartuPapan, urutanBank};
}

export function buatStateSusunLinimasaAwal(
  papan: readonly Peristiwa[][],
  timAwal: readonly TimState[] = [],
): SusunLinimasaState {
  const daftarPapan = papan.map((b) => b.map((p) => ({...p})));
  const totalMs = DETIK_LINIMASA_DEFAULT * 1000;
  const jumlahTimRef = timAwal.length >= 2 ? timAwal.length : 2;
  const info = hitungPembagianPapan(daftarPapan.length, jumlahTimRef);

  return {
    fase: 'siap',
    papan: daftarPapan,
    jumlahPapanDimainkan: info.dimainkan,
    jumlahPapanSisa: info.sisa,
    indeksPapan: 0,
    tim: klonDaftarTim(timAwal),
    timAktifIndeks: 0,
    kartuPapan: [],
    urutanBank: [],
    slot: [],
    pilihanAktif: null,
    timerTotalMs: totalMs,
    timerSisaMs: totalMs,
    timerMulaiTimestamp: null,
    jeda: false,
    hasilPapan: null,
    riwayatUndo: [],
    pesanUndo: null,
  };
}

export function hitungSisaWaktuLinimasaMs(
  state: SusunLinimasaState,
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

function tempatkanKartu(
  state: SusunLinimasaState,
  kartuId: number,
  indeksSlot: number,
): SusunLinimasaState {
  if (indeksSlot < 0 || indeksSlot >= state.slot.length) {
    return state;
  }
  if (kartuId < 0 || kartuId >= state.kartuPapan.length) {
    return state;
  }

  const slotBaru = [...state.slot];
  let bankBaru = [...state.urutanBank];
  const indeksAsalSlot = slotBaru.indexOf(kartuId);
  const isiTujuan = slotBaru[indeksSlot];

  if (indeksAsalSlot === indeksSlot) {
    return {...state, pilihanAktif: null};
  }

  if (indeksAsalSlot !== -1) {
    // Pindah / tukar antar-slot
    slotBaru[indeksSlot] = kartuId;
    slotBaru[indeksAsalSlot] = isiTujuan;
  } else {
    // Pindah dari bank ke slot
    bankBaru = bankBaru.filter((id) => id !== kartuId);
    slotBaru[indeksSlot] = kartuId;
    if (isiTujuan !== null) {
      bankBaru.push(isiTujuan);
    }
  }

  return {
    ...state,
    slot: slotBaru,
    urutanBank: bankBaru,
    pilihanAktif: null,
  };
}

function kembalikanSlotKeBank(
  state: SusunLinimasaState,
  indeksSlot: number,
): SusunLinimasaState {
  if (indeksSlot < 0 || indeksSlot >= state.slot.length) {
    return state;
  }
  const kartuId = state.slot[indeksSlot];
  if (kartuId === null) {
    return {...state, pilihanAktif: null};
  }
  const slotBaru = [...state.slot];
  slotBaru[indeksSlot] = null;
  const bankBaru = state.urutanBank.includes(kartuId)
    ? state.urutanBank
    : [...state.urutanBank, kartuId];
  return {
    ...state,
    slot: slotBaru,
    urutanBank: bankBaru,
    pilihanAktif: null,
  };
}

function periksaSusunan(
  state: SusunLinimasaState,
  sisaMs: number,
  waktuHabis: boolean,
): SusunLinimasaState {
  const timAktif = state.tim[state.timAktifIndeks];
  if (!timAktif) {
    return state;
  }

  const totalKartu = state.kartuPapan.length;
  let jumlahBenar = 0;

  const hasilSlot: HasilSlotLinimasa[] = state.slot.map((kartuId, idx) => {
    if (kartuId === null) {
      return {
        indeksSlot: idx,
        kartu: null,
        benar: false,
        urutanBenar: null,
        poin: 0,
      };
    }
    const kartu = state.kartuPapan[kartuId] ?? null;
    const benar = kartu !== null && kartu.id === idx;
    if (benar) {
      jumlahBenar += 1;
    }
    return {
      indeksSlot: idx,
      kartu,
      benar,
      urutanBenar: kartu ? kartu.id + 1 : null,
      poin: benar ? POIN_KARTU_LINIMASA_BENAR : 0,
    };
  });

  const semuaBenar = totalKartu > 0 && jumlahBenar === totalKartu;
  const poinKartu = jumlahBenar * POIN_KARTU_LINIMASA_BENAR;
  const bonusSempurna = semuaBenar ? POIN_BONUS_SEMPURNA_LINIMASA : 0;
  const totalPoin = poinKartu + bonusSempurna;
  const waktuPakaiMs = Math.max(0, state.timerTotalMs - sisaMs);

  let timBerikut = klonDaftarTim(state.tim);
  let riwayatBerikut = state.riwayatUndo;

  timBerikut[state.timAktifIndeks] = {
    ...timAktif,
    skor: timAktif.skor + totalPoin,
    totalWaktuJawabMs: timAktif.totalWaktuJawabMs + waktuPakaiMs,
    // Susun Linimasa tidak memengaruhi streak tim
  };

  if (totalPoin > 0) {
    riwayatBerikut = [
      ...state.riwayatUndo,
      {
        tim: klonDaftarTim(state.tim),
        label: `Susun Linimasa ${timAktif.nama} +${totalPoin}`,
      },
    ];
  }

  return {
    ...state,
    fase: 'buka',
    tim: timBerikut,
    pilihanAktif: null,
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
      semuaBenar,
      poinKartu,
      bonusSempurna,
      totalPoin,
      waktuHabis,
      hasilSlot,
      dibatalkan: false,
    },
  };
}

export function susunLinimasaReducer(
  state: SusunLinimasaState,
  action: SusunLinimasaAction,
): SusunLinimasaState {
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
      const totalMs = DETIK_LINIMASA_DEFAULT * 1000;
      return {
        ...state,
        fase: 'umumkan',
        tim: klonDaftarTim(action.tim),
        jumlahPapanDimainkan: info.dimainkan,
        jumlahPapanSisa: info.sisa,
        indeksPapan: 0,
        timAktifIndeks: 0,
        kartuPapan: [],
        urutanBank: [],
        slot: [],
        pilihanAktif: null,
        timerTotalMs: totalMs,
        timerSisaMs: totalMs,
        timerMulaiTimestamp: null,
        jeda: false,
        hasilPapan: null,
        riwayatUndo: [],
        pesanUndo: null,
      };
    }

    case 'MULAI_MENJAWAB': {
      if (state.fase !== 'umumkan') {
        return state;
      }
      const papanAktif = state.papan[state.indeksPapan] ?? [];
      const {kartuPapan, urutanBank} = siapkanKartuPapan(
        papanAktif,
        action.rng,
      );
      const totalMs = DETIK_LINIMASA_DEFAULT * 1000;
      return {
        ...state,
        fase: 'menjawab',
        kartuPapan,
        urutanBank,
        slot: new Array<number | null>(kartuPapan.length).fill(null),
        pilihanAktif: null,
        timerTotalMs: totalMs,
        timerSisaMs: totalMs,
        timerMulaiTimestamp: action.nowMs,
        jeda: false,
        hasilPapan: null,
        pesanUndo: null,
      };
    }

    case 'PILIH_KARTU_BANK': {
      if (state.fase !== 'menjawab' || state.jeda) {
        return state;
      }
      if (!state.urutanBank.includes(action.kartuId)) {
        return state;
      }
      if (
        state.pilihanAktif?.sumber === 'bank' &&
        state.pilihanAktif.kartuId === action.kartuId
      ) {
        return {...state, pilihanAktif: null};
      }
      if (state.pilihanAktif?.sumber === 'slot') {
        return tempatkanKartu(
          state,
          action.kartuId,
          state.pilihanAktif.indeksSlot,
        );
      }
      return {
        ...state,
        pilihanAktif: {sumber: 'bank', kartuId: action.kartuId},
      };
    }

    case 'PILIH_SLOT': {
      if (state.fase !== 'menjawab' || state.jeda) {
        return state;
      }
      if (action.indeksSlot < 0 || action.indeksSlot >= state.slot.length) {
        return state;
      }

      if (state.pilihanAktif?.sumber === 'bank') {
        return tempatkanKartu(
          state,
          state.pilihanAktif.kartuId,
          action.indeksSlot,
        );
      }

      if (state.pilihanAktif?.sumber === 'slot') {
        const asal = state.pilihanAktif.indeksSlot;
        if (asal === action.indeksSlot) {
          // Ketuk ulang slot yang sedang dipilih -> lepas kartu kembali ke bank
          return kembalikanSlotKeBank(state, action.indeksSlot);
        }
        const kartuAsal = state.slot[asal];
        if (kartuAsal !== null) {
          return tempatkanKartu(state, kartuAsal, action.indeksSlot);
        }
        return {...state, pilihanAktif: null};
      }

      // Belum ada pilihan: hanya pilih slot jika terisi
      if (state.slot[action.indeksSlot] === null) {
        return state;
      }
      return {
        ...state,
        pilihanAktif: {sumber: 'slot', indeksSlot: action.indeksSlot},
      };
    }

    case 'TEMPATKAN_KE_SLOT': {
      if (state.fase !== 'menjawab' || state.jeda) {
        return state;
      }
      return tempatkanKartu(state, action.kartuId, action.indeksSlot);
    }

    case 'KEMBALIKAN_KE_BANK': {
      if (state.fase !== 'menjawab' || state.jeda) {
        return state;
      }
      return kembalikanSlotKeBank(state, action.indeksSlot);
    }

    case 'KUNCI_JAWABAN': {
      if (state.fase !== 'menjawab' || state.jeda) {
        return state;
      }
      const sisa = hitungSisaWaktuLinimasaMs(state, action.nowMs);
      return periksaSusunan(state, sisa, false);
    }

    case 'WAKTU_HABIS': {
      if (state.fase !== 'menjawab' || state.jeda) {
        return state;
      }
      return periksaSusunan(state, 0, true);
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
          timerMulaiTimestamp: null,
          jeda: false,
        };
      }
      const totalMs = DETIK_LINIMASA_DEFAULT * 1000;
      return {
        ...state,
        fase: 'umumkan',
        indeksPapan: berikut,
        timAktifIndeks: (state.timAktifIndeks + 1) % state.tim.length,
        kartuPapan: [],
        urutanBank: [],
        slot: [],
        pilihanAktif: null,
        timerTotalMs: totalMs,
        timerSisaMs: totalMs,
        timerMulaiTimestamp: null,
        jeda: false,
        hasilPapan: null,
        pesanUndo: null,
      };
    }

    case 'TOGGLE_JEDA': {
      if (state.fase !== 'menjawab') {
        return state;
      }
      if (!state.jeda) {
        const sisa = hitungSisaWaktuLinimasaMs(state, action.nowMs);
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
      return buatStateSusunLinimasaAwal(state.papan, action.tim ?? state.tim);
    }
  }
}
