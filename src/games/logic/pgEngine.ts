import type {Soal} from '../../data/types';
import {
  acakUrutanTim,
  buatDaftarTim,
  hitungPembagianSoal,
  type TimState,
} from './teams';

export const DETIK_PG_DEFAULT = 30;
export const DETIK_REBUT = 10;
export const POIN_BENAR_UTAMA = 100;
export const POIN_BONUS_KECEPATAN_MAKS = 50;
export const POIN_STREAK_2 = 20;
export const POIN_STREAK_3_PLUS = 50;
export const POIN_REBUT_BERHASIL = 50;

export type FasePg =
  | 'atur_tim'
  | 'umumkan'
  | 'menjawab'
  | 'terkunci'
  | 'rebut'
  | 'buka'
  | 'selesai';

export type ModeMainPg = 'tim' | 'latihan';

export interface RingkasanHasilSoal {
  jenis:
    | 'benar_utama'
    | 'salah_tanpa_rebut'
    | 'waktu_habis_tanpa_rebut'
    | 'rebut_berhasil'
    | 'rebut_gagal'
    | 'rebut_waktu_habis'
    | 'latihan_benar'
    | 'latihan_salah';
  idTimPenerima: string | null;
  poinDasar: number;
  bonusKecepatan: number;
  bonusStreak: number;
  totalPoin: number;
  apiBaruNyala: boolean;
  dibatalkan?: boolean;
}

export interface SnapshotUndo {
  tim: TimState[];
  label: string;
}

export interface SnapshotUndoLatihanPg {
  indeksSoal: number;
  fase: FasePg;
  opsiTerpilih: number | null;
  hasilSoal: RingkasanHasilSoal | null;
  jumlahBenarLatihan: number;
  soalDijawabLatihan: number;
  label: string;
}

export interface PgGameState {
  mode: ModeMainPg;
  fase: FasePg;
  soal: Soal[];
  jumlahSoalDimainkan: number;
  jumlahSoalSisa: number;
  indeksSoal: number;
  tim: TimState[];
  timAktifIndeks: number;
  timRebutIndeks: number | null;
  sedangRebut: boolean;
  opsiSalahUtama: number | null;
  opsiTerpilih: number | null;
  timerTotalMs: number;
  timerSisaMs: number;
  timerMulaiTimestamp: number | null;
  sisaWaktuSaatKunciMs: number;
  jeda: boolean;
  hasilSoal: RingkasanHasilSoal | null;
  riwayatUndo: SnapshotUndo[];
  riwayatUndoLatihan: SnapshotUndoLatihanPg[];
  jumlahBenarLatihan: number;
  soalDijawabLatihan: number;
  pesanUndo: string | null;
}

export type PgGameAction =
  | {
      type: 'MULAI_GAME';
      jumlahTim: number;
      namaTim?: string[];
      timSesi?: readonly TimState[];
      rng?: () => number;
    }
  | {type: 'MULAI_LATIHAN'; timSesi?: readonly TimState[]}
  | {type: 'KEMBALI_SIAP'; timSesi?: readonly TimState[]}
  | {type: 'MULAI_MENJAWAB'; nowMs: number}
  | {type: 'PILIH_OPSI'; indeksOpsi: number; nowMs: number}
  | {type: 'WAKTU_HABIS'; nowMs: number}
  | {type: 'BUKA_HASIL'; nowMs: number}
  | {type: 'SOAL_BERIKUTNYA'}
  | {type: 'TOGGLE_JEDA'; nowMs: number}
  | {type: 'BATALKAN_NILAI'}
  | {type: 'ULANG_KUIS'};

export function hitungBonusKecepatan(sisaMs: number, totalMs: number): number {
  if (!Number.isFinite(sisaMs) || !Number.isFinite(totalMs) || totalMs <= 0) {
    return 0;
  }
  const rasio = Math.min(1, Math.max(0, sisaMs / totalMs));
  return Math.round(POIN_BONUS_KECEPATAN_MAKS * rasio);
}

export function hitungBonusStreak(streakBaru: number): number {
  if (streakBaru >= 3) {
    return POIN_STREAK_3_PLUS;
  }
  if (streakBaru === 2) {
    return POIN_STREAK_2;
  }
  return 0;
}

export function bolehRebut(jumlahOpsi: number, jumlahTim: number): boolean {
  return jumlahOpsi > 2 && jumlahTim >= 2;
}

function durasiSoalMs(soal: Soal | undefined): number {
  const detik =
    soal?.detik && Number.isFinite(soal.detik) && soal.detik > 0
      ? soal.detik
      : DETIK_PG_DEFAULT;
  return Math.round(detik * 1000);
}

function klonTim(tim: readonly TimState[]): TimState[] {
  return tim.map((t) => ({...t}));
}

export function buatStatePgAwal(
  soal: readonly Soal[],
  timAwal?: readonly TimState[],
): PgGameState {
  const daftarSoal = [...soal];
  const timPakai =
    timAwal && timAwal.length >= 2 ? klonTim(timAwal) : buatDaftarTim(2);
  const pembagian = hitungPembagianSoal(daftarSoal.length, timPakai.length);
  return {
    mode: 'tim',
    fase: 'atur_tim',
    soal: daftarSoal,
    jumlahSoalDimainkan: pembagian.dimainkan,
    jumlahSoalSisa: pembagian.sisa,
    indeksSoal: 0,
    tim: timPakai,
    timAktifIndeks: 0,
    timRebutIndeks: null,
    sedangRebut: false,
    opsiSalahUtama: null,
    opsiTerpilih: null,
    timerTotalMs: durasiSoalMs(daftarSoal[0]),
    timerSisaMs: durasiSoalMs(daftarSoal[0]),
    timerMulaiTimestamp: null,
    sisaWaktuSaatKunciMs: 0,
    jeda: false,
    hasilSoal: null,
    riwayatUndo: [],
    riwayatUndoLatihan: [],
    jumlahBenarLatihan: 0,
    soalDijawabLatihan: 0,
    pesanUndo: null,
  };
}

/**
 * Menghitung sisa waktu nyata berdasarkan selisih timestamp; berhenti saat jeda.
 */
export function hitungSisaWaktuMs(state: PgGameState, nowMs: number): number {
  if (
    state.mode === 'latihan' ||
    state.jeda ||
    state.timerMulaiTimestamp === null ||
    (state.fase !== 'menjawab' && state.fase !== 'rebut')
  ) {
    return Math.max(0, state.timerSisaMs);
  }
  const berlalu = Math.max(0, nowMs - state.timerMulaiTimestamp);
  return Math.max(0, state.timerSisaMs - berlalu);
}

export function ambilIndeksTimBermain(state: PgGameState): number {
  if (state.sedangRebut && state.timRebutIndeks !== null) {
    return state.timRebutIndeks;
  }
  return state.timAktifIndeks;
}

export function pgReducer(
  state: PgGameState,
  action: PgGameAction,
): PgGameState {
  switch (action.type) {
    case 'MULAI_GAME': {
      const timDiacak =
        action.timSesi && action.timSesi.length >= 2
          ? klonTim(action.timSesi)
          : acakUrutanTim(
              buatDaftarTim(action.jumlahTim, action.namaTim),
              action.rng,
            );
      const pembagian = hitungPembagianSoal(state.soal.length, timDiacak.length);
      const totalMs = durasiSoalMs(state.soal[0]);

      if (pembagian.dimainkan <= 0) {
        return {
          ...state,
          mode: 'tim',
          fase: 'selesai',
          tim: timDiacak,
          jumlahSoalDimainkan: 0,
          jumlahSoalSisa: state.soal.length,
          indeksSoal: 0,
          timAktifIndeks: 0,
          timRebutIndeks: null,
          sedangRebut: false,
          opsiSalahUtama: null,
          opsiTerpilih: null,
          timerTotalMs: totalMs,
          timerSisaMs: totalMs,
          timerMulaiTimestamp: null,
          sisaWaktuSaatKunciMs: 0,
          jeda: false,
          hasilSoal: null,
          riwayatUndo: [],
          riwayatUndoLatihan: [],
          jumlahBenarLatihan: 0,
          soalDijawabLatihan: 0,
          pesanUndo: null,
        };
      }

      return {
        ...state,
        mode: 'tim',
        fase: 'umumkan',
        tim: timDiacak,
        jumlahSoalDimainkan: pembagian.dimainkan,
        jumlahSoalSisa: pembagian.sisa,
        indeksSoal: 0,
        timAktifIndeks: 0,
        timRebutIndeks: null,
        sedangRebut: false,
        opsiSalahUtama: null,
        opsiTerpilih: null,
        timerTotalMs: totalMs,
        timerSisaMs: totalMs,
        timerMulaiTimestamp: null,
        sisaWaktuSaatKunciMs: 0,
        jeda: false,
        hasilSoal: null,
        riwayatUndo: [],
        riwayatUndoLatihan: [],
        jumlahBenarLatihan: 0,
        soalDijawabLatihan: 0,
        pesanUndo: null,
      };
    }

    case 'MULAI_LATIHAN': {
      const timAman =
        action.timSesi && action.timSesi.length >= 2
          ? klonTim(action.timSesi)
          : state.tim;
      const totalSoal = state.soal.length;
      if (totalSoal <= 0) {
        return {
          ...state,
          mode: 'latihan',
          fase: 'selesai',
          tim: timAman,
          jumlahSoalDimainkan: 0,
          jumlahSoalSisa: 0,
          indeksSoal: 0,
          timRebutIndeks: null,
          sedangRebut: false,
          opsiSalahUtama: null,
          opsiTerpilih: null,
          timerMulaiTimestamp: null,
          sisaWaktuSaatKunciMs: 0,
          jeda: false,
          hasilSoal: null,
          riwayatUndoLatihan: [],
          jumlahBenarLatihan: 0,
          soalDijawabLatihan: 0,
          pesanUndo: null,
        };
      }

      return {
        ...state,
        mode: 'latihan',
        fase: 'menjawab',
        tim: timAman,
        jumlahSoalDimainkan: totalSoal,
        jumlahSoalSisa: 0,
        indeksSoal: 0,
        timRebutIndeks: null,
        sedangRebut: false,
        opsiSalahUtama: null,
        opsiTerpilih: null,
        timerMulaiTimestamp: null,
        sisaWaktuSaatKunciMs: 0,
        jeda: false,
        hasilSoal: null,
        riwayatUndoLatihan: [],
        jumlahBenarLatihan: 0,
        soalDijawabLatihan: 0,
        pesanUndo: null,
      };
    }

    case 'KEMBALI_SIAP': {
      const timPakai =
        action.timSesi && action.timSesi.length >= 2
          ? klonTim(action.timSesi)
          : state.tim;
      return buatStatePgAwal(state.soal, timPakai);
    }

    case 'MULAI_MENJAWAB': {
      if (state.fase !== 'umumkan') {
        return state;
      }
      const totalMs = durasiSoalMs(state.soal[state.indeksSoal]);
      return {
        ...state,
        fase: 'menjawab',
        sedangRebut: false,
        timRebutIndeks: null,
        opsiSalahUtama: null,
        opsiTerpilih: null,
        timerTotalMs: totalMs,
        timerSisaMs: totalMs,
        timerMulaiTimestamp: action.nowMs,
        sisaWaktuSaatKunciMs: totalMs,
        jeda: false,
        hasilSoal: null,
        pesanUndo: null,
      };
    }

    case 'PILIH_OPSI': {
      // Anti tekan ganda: hanya menerima sentuhan pada fase menjawab atau rebut
      if (
        (state.fase !== 'menjawab' && state.fase !== 'rebut') ||
        state.jeda
      ) {
        return state;
      }
      const soalAktif = state.soal[state.indeksSoal];
      if (
        !soalAktif ||
        !Number.isInteger(action.indeksOpsi) ||
        action.indeksOpsi < 0 ||
        action.indeksOpsi >= soalAktif.opsi.length
      ) {
        return state;
      }

      // Mode Latihan Bersama: langsung tampilkan benar/salah + pembahasan tanpa timer, tanpa Rebut, tanpa mutasi tim
      if (state.mode === 'latihan') {
        if (state.fase !== 'menjawab') {
          return state;
        }
        const benar = action.indeksOpsi === soalAktif.kunci;
        const snapshot: SnapshotUndoLatihanPg = {
          indeksSoal: state.indeksSoal,
          fase: state.fase,
          opsiTerpilih: state.opsiTerpilih,
          hasilSoal: state.hasilSoal,
          jumlahBenarLatihan: state.jumlahBenarLatihan,
          soalDijawabLatihan: state.soalDijawabLatihan,
          label: `Jawaban Soal ${state.indeksSoal + 1}`,
        };
        return {
          ...state,
          fase: 'buka',
          opsiTerpilih: action.indeksOpsi,
          hasilSoal: {
            jenis: benar ? 'latihan_benar' : 'latihan_salah',
            idTimPenerima: null,
            poinDasar: 0,
            bonusKecepatan: 0,
            bonusStreak: 0,
            totalPoin: 0,
            apiBaruNyala: false,
            dibatalkan: false,
          },
          jumlahBenarLatihan: state.jumlahBenarLatihan + (benar ? 1 : 0),
          soalDijawabLatihan: state.soalDijawabLatihan + 1,
          riwayatUndoLatihan: [...state.riwayatUndoLatihan, snapshot],
          pesanUndo: null,
        };
      }

      // Pada fase rebut, opsi yang salah di giliran utama mati dan diabaikan
      if (
        state.fase === 'rebut' &&
        state.opsiSalahUtama !== null &&
        action.indeksOpsi === state.opsiSalahUtama
      ) {
        return state;
      }

      const sisaSekarang = hitungSisaWaktuMs(state, action.nowMs);
      return {
        ...state,
        fase: 'terkunci',
        opsiTerpilih: action.indeksOpsi,
        timerSisaMs: sisaSekarang,
        sisaWaktuSaatKunciMs: sisaSekarang,
        timerMulaiTimestamp: null,
        jeda: false,
      };
    }

    case 'WAKTU_HABIS': {
      if (
        state.mode === 'latihan' ||
        (state.fase !== 'menjawab' && state.fase !== 'rebut') ||
        state.jeda
      ) {
        return state;
      }
      return {
        ...state,
        fase: 'terkunci',
        opsiTerpilih: null,
        timerSisaMs: 0,
        sisaWaktuSaatKunciMs: 0,
        timerMulaiTimestamp: null,
        jeda: false,
      };
    }

    case 'BUKA_HASIL': {
      if (state.fase !== 'terkunci') {
        return state;
      }
      const soalAktif = state.soal[state.indeksSoal];
      if (!soalAktif) {
        return state;
      }

      const benar =
        state.opsiTerpilih !== null && state.opsiTerpilih === soalAktif.kunci;

      // 1) Evaluasi giliran utama
      if (!state.sedangRebut) {
        const timLama = state.tim[state.timAktifIndeks];
        if (!timLama) {
          return state;
        }

        if (benar) {
          const bonusKecepatan = hitungBonusKecepatan(
            state.sisaWaktuSaatKunciMs,
            state.timerTotalMs,
          );
          const streakBaru = timLama.streak + 1;
          const bonusStreak = hitungBonusStreak(streakBaru);
          const totalPoin = POIN_BENAR_UTAMA + bonusKecepatan + bonusStreak;
          const waktuJawabMs = Math.max(
            0,
            state.timerTotalMs - state.sisaWaktuSaatKunciMs,
          );

          const timBaru = klonTim(state.tim);
          timBaru[state.timAktifIndeks] = {
            ...timLama,
            skor: timLama.skor + totalPoin,
            streak: streakBaru,
            streakTerpanjang: Math.max(timLama.streakTerpanjang, streakBaru),
            totalWaktuJawabMs: timLama.totalWaktuJawabMs + waktuJawabMs,
          };

          return {
            ...state,
            fase: 'buka',
            tim: timBaru,
            riwayatUndo: [
              ...state.riwayatUndo,
              {tim: klonTim(state.tim), label: `${timLama.nama} +${totalPoin}`},
            ],
            hasilSoal: {
              jenis: 'benar_utama',
              idTimPenerima: timLama.id,
              poinDasar: POIN_BENAR_UTAMA,
              bonusKecepatan,
              bonusStreak,
              totalPoin,
              apiBaruNyala: streakBaru >= 3,
              dibatalkan: false,
            },
            pesanUndo: null,
          };
        }

        // Salah atau waktu habis di giliran utama: streak padam, tanpa poin minus
        let timBerikut = state.tim;
        let riwayatBerikut = state.riwayatUndo;
        if (timLama.streak > 0) {
          timBerikut = klonTim(state.tim);
          timBerikut[state.timAktifIndeks] = {
            ...timLama,
            streak: 0,
          };
          riwayatBerikut = [
            ...state.riwayatUndo,
            {tim: klonTim(state.tim), label: `Padam streak ${timLama.nama}`},
          ];
        }

        // Masuk fase Rebut jika opsi > 2 dan ada tim berikutnya
        if (bolehRebut(soalAktif.opsi.length, state.tim.length)) {
          const timRebutIndeks = (state.timAktifIndeks + 1) % state.tim.length;
          const rebutMs = DETIK_REBUT * 1000;
          return {
            ...state,
            fase: 'rebut',
            tim: timBerikut,
            riwayatUndo: riwayatBerikut,
            sedangRebut: true,
            timRebutIndeks,
            opsiSalahUtama: state.opsiTerpilih,
            opsiTerpilih: null,
            timerTotalMs: rebutMs,
            timerSisaMs: rebutMs,
            timerMulaiTimestamp: action.nowMs,
            sisaWaktuSaatKunciMs: rebutMs,
            jeda: false,
            hasilSoal: null,
          };
        }

        // Soal 2 opsi: tanpa rebut -> langsung buka
        return {
          ...state,
          fase: 'buka',
          tim: timBerikut,
          riwayatUndo: riwayatBerikut,
          hasilSoal: {
            jenis:
              state.opsiTerpilih === null
                ? 'waktu_habis_tanpa_rebut'
                : 'salah_tanpa_rebut',
            idTimPenerima: null,
            poinDasar: 0,
            bonusKecepatan: 0,
            bonusStreak: 0,
            totalPoin: 0,
            apiBaruNyala: false,
            dibatalkan: false,
          },
          pesanUndo: null,
        };
      }

      // 2) Evaluasi giliran rebut (tidak menambah atau memadamkan streak)
      const indeksRebut = state.timRebutIndeks ?? 0;
      const timRebut = state.tim[indeksRebut];
      if (!timRebut) {
        return state;
      }

      if (benar) {
        const timBaru = klonTim(state.tim);
        timBaru[indeksRebut] = {
          ...timRebut,
          skor: timRebut.skor + POIN_REBUT_BERHASIL,
          rebutBerhasil: timRebut.rebutBerhasil + 1,
        };

        return {
          ...state,
          fase: 'buka',
          tim: timBaru,
          riwayatUndo: [
            ...state.riwayatUndo,
            {
              tim: klonTim(state.tim),
              label: `Rebut ${timRebut.nama} +${POIN_REBUT_BERHASIL}`,
            },
          ],
          hasilSoal: {
            jenis: 'rebut_berhasil',
            idTimPenerima: timRebut.id,
            poinDasar: POIN_REBUT_BERHASIL,
            bonusKecepatan: 0,
            bonusStreak: 0,
            totalPoin: POIN_REBUT_BERHASIL,
            apiBaruNyala: false,
            dibatalkan: false,
          },
          pesanUndo: null,
        };
      }

      return {
        ...state,
        fase: 'buka',
        hasilSoal: {
          jenis:
            state.opsiTerpilih === null ? 'rebut_waktu_habis' : 'rebut_gagal',
          idTimPenerima: null,
          poinDasar: 0,
          bonusKecepatan: 0,
          bonusStreak: 0,
          totalPoin: 0,
          apiBaruNyala: false,
          dibatalkan: false,
        },
        pesanUndo: null,
      };
    }

    case 'SOAL_BERIKUTNYA': {
      if (state.fase !== 'buka') {
        return state;
      }
      const indeksBerikut = state.indeksSoal + 1;
      if (indeksBerikut >= state.jumlahSoalDimainkan) {
        return {
          ...state,
          fase: 'selesai',
          sedangRebut: false,
          timRebutIndeks: null,
          opsiSalahUtama: null,
          opsiTerpilih: null,
          timerMulaiTimestamp: null,
          jeda: false,
        };
      }

      if (state.mode === 'latihan') {
        return {
          ...state,
          fase: 'menjawab',
          indeksSoal: indeksBerikut,
          timRebutIndeks: null,
          sedangRebut: false,
          opsiSalahUtama: null,
          opsiTerpilih: null,
          timerMulaiTimestamp: null,
          sisaWaktuSaatKunciMs: 0,
          jeda: false,
          hasilSoal: null,
          pesanUndo: null,
        };
      }

      const timBerikutIndeks = (state.timAktifIndeks + 1) % state.tim.length;
      const totalMs = durasiSoalMs(state.soal[indeksBerikut]);
      return {
        ...state,
        fase: 'umumkan',
        indeksSoal: indeksBerikut,
        timAktifIndeks: timBerikutIndeks,
        timRebutIndeks: null,
        sedangRebut: false,
        opsiSalahUtama: null,
        opsiTerpilih: null,
        timerTotalMs: totalMs,
        timerSisaMs: totalMs,
        timerMulaiTimestamp: null,
        sisaWaktuSaatKunciMs: 0,
        jeda: false,
        hasilSoal: null,
        pesanUndo: null,
      };
    }

    case 'TOGGLE_JEDA': {
      if (
        state.mode === 'latihan' ||
        (state.fase !== 'menjawab' && state.fase !== 'rebut')
      ) {
        return state;
      }
      if (!state.jeda) {
        const sisa = hitungSisaWaktuMs(state, action.nowMs);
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
          indeksSoal: terakhir.indeksSoal,
          fase: terakhir.fase,
          opsiTerpilih: terakhir.opsiTerpilih,
          hasilSoal: terakhir.hasilSoal,
          jumlahBenarLatihan: terakhir.jumlahBenarLatihan,
          soalDijawabLatihan: terakhir.soalDijawabLatihan,
          riwayatUndoLatihan: state.riwayatUndoLatihan.slice(0, -1),
          pesanUndo: `Dibatalkan: ${terakhir.label}`,
        };
      }

      if (state.riwayatUndo.length === 0) {
        return state;
      }
      const terakhir = state.riwayatUndo[state.riwayatUndo.length - 1];
      const hasilDisinkronkan =
        state.fase === 'buka' && state.hasilSoal
          ? {...state.hasilSoal, dibatalkan: true}
          : state.hasilSoal;
      return {
        ...state,
        tim: klonTim(terakhir.tim),
        riwayatUndo: state.riwayatUndo.slice(0, -1),
        hasilSoal: hasilDisinkronkan,
        pesanUndo: `Dibatalkan: ${terakhir.label}`,
      };
    }

    case 'ULANG_KUIS': {
      return buatStatePgAwal(state.soal, state.tim);
    }
  }
}
