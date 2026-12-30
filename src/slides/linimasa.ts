import type {Peristiwa} from '../data/types';

export interface LinimasaState {
  titik: Peristiwa[];
  indeksAktif: number | null;
}

export type LinimasaAction =
  | {type: 'PILIH'; indeks: number}
  | {type: 'BERIKUTNYA'}
  | {type: 'SEBELUMNYA'}
  | {type: 'RESET'};

export function urutkanPeristiwa(titik: readonly Peristiwa[]): Peristiwa[] {
  return [...titik].sort((a, b) => a.urutan - b.urutan);
}

export function buatStateLinimasa(
  titik: readonly Peristiwa[],
  indeksAwal: number | null = null,
): LinimasaState {
  const terurut = urutkanPeristiwa(titik);
  const indeksSah =
    indeksAwal !== null &&
    Number.isInteger(indeksAwal) &&
    indeksAwal >= 0 &&
    indeksAwal < terurut.length
      ? indeksAwal
      : null;

  return {
    titik: terurut,
    indeksAktif: indeksSah,
  };
}

export function linimasaReducer(
  state: LinimasaState,
  action: LinimasaAction,
): LinimasaState {
  const total = state.titik.length;
  if (total === 0) {
    return state;
  }

  switch (action.type) {
    case 'PILIH': {
      if (
        !Number.isInteger(action.indeks) ||
        action.indeks < 0 ||
        action.indeks >= total
      ) {
        return state;
      }
      if (action.indeks === state.indeksAktif) {
        return state;
      }
      return {
        ...state,
        indeksAktif: action.indeks,
      };
    }

    case 'BERIKUTNYA': {
      if (state.indeksAktif === null) {
        return {...state, indeksAktif: 0};
      }
      if (state.indeksAktif >= total - 1) {
        return state;
      }
      return {...state, indeksAktif: state.indeksAktif + 1};
    }

    case 'SEBELUMNYA': {
      if (state.indeksAktif === null || state.indeksAktif <= 0) {
        return state;
      }
      return {...state, indeksAktif: state.indeksAktif - 1};
    }

    case 'RESET': {
      if (state.indeksAktif === null) {
        return state;
      }
      return {...state, indeksAktif: null};
    }
  }
}

export function ambilPeristiwaAktif(state: LinimasaState): Peristiwa | null {
  if (
    state.indeksAktif === null ||
    state.indeksAktif < 0 ||
    state.indeksAktif >= state.titik.length
  ) {
    return null;
  }
  return state.titik[state.indeksAktif];
}

/**
 * Mengembalikan rasio panjang garis progres (0..1) dari titik pertama ke titik aktif.
 */
export function hitungRasioGarisLinimasa(
  indeksAktif: number | null,
  total: number,
): number {
  if (indeksAktif === null || total <= 1) {
    return 0;
  }
  if (indeksAktif <= 0) {
    return 0;
  }
  if (indeksAktif >= total - 1) {
    return 1;
  }
  return indeksAktif / (total - 1);
}
