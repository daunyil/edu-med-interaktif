import type {KartuKilat} from '../data/types';

export interface StateKartuKilat {
  urutanIds: string[];
  indeksAktif: number;
  terbalik: boolean;
  kartuDibalikIds: string[];
}

export type AksiKartuKilat =
  | {type: 'BALIK_KARTU'}
  | {type: 'BERIKUTNYA'}
  | {type: 'SEBELUMNYA'}
  | {type: 'ACAK_URUTAN'; rng?: () => number};

export interface ProgresKartuKilat {
  nomorKartu: number;
  total: number;
  jumlahDibalik: number;
  bisaSebelumnya: boolean;
  bisaBerikutnya: boolean;
}

export function buatStateKartuKilat(
  daftarKartu: readonly KartuKilat[],
): StateKartuKilat {
  return {
    urutanIds: daftarKartu.map((k) => k.id),
    indeksAktif: 0,
    terbalik: false,
    kartuDibalikIds: [],
  };
}

function acakArray<T>(
  sumber: readonly T[],
  rng: () => number = Math.random,
): T[] {
  const salinan = [...sumber];
  for (let i = salinan.length - 1; i > 0; i -= 1) {
    const j = Math.floor(rng() * (i + 1));
    const tmp = salinan[i];
    salinan[i] = salinan[j];
    salinan[j] = tmp;
  }
  return salinan;
}

export function kartuKilatReducer(
  state: StateKartuKilat,
  aksi: AksiKartuKilat,
): StateKartuKilat {
  const total = state.urutanIds.length;
  if (total === 0) {
    return state;
  }

  switch (aksi.type) {
    case 'BALIK_KARTU': {
      const idAktif = state.urutanIds[state.indeksAktif];
      const terbalikBaru = !state.terbalik;
      const sudahDibalik =
        idAktif !== undefined && state.kartuDibalikIds.includes(idAktif);
      const kartuDibalikIds =
        terbalikBaru && idAktif !== undefined && !sudahDibalik
          ? [...state.kartuDibalikIds, idAktif]
          : state.kartuDibalikIds;

      return {
        ...state,
        terbalik: terbalikBaru,
        kartuDibalikIds,
      };
    }

    case 'BERIKUTNYA': {
      if (state.indeksAktif >= total - 1) {
        return state;
      }
      return {
        ...state,
        indeksAktif: state.indeksAktif + 1,
        terbalik: false,
      };
    }

    case 'SEBELUMNYA': {
      if (state.indeksAktif <= 0) {
        return state;
      }
      return {
        ...state,
        indeksAktif: state.indeksAktif - 1,
        terbalik: false,
      };
    }

    case 'ACAK_URUTAN': {
      if (total <= 1) {
        return {
          ...state,
          indeksAktif: 0,
          terbalik: false,
        };
      }
      let urutanBaru = acakArray(state.urutanIds, aksi.rng);
      // Hindari urutan identik persis saat acak jika panjang >= 2
      if (urutanBaru.every((id, idx) => id === state.urutanIds[idx])) {
        urutanBaru = [...urutanBaru.slice(1), urutanBaru[0]];
      }
      return {
        ...state,
        urutanIds: urutanBaru,
        indeksAktif: 0,
        terbalik: false,
      };
    }

    default:
      return state;
  }
}

export function hitungProgresKartuKilat(
  state: StateKartuKilat,
): ProgresKartuKilat {
  const total = state.urutanIds.length;
  return {
    nomorKartu: total > 0 ? state.indeksAktif + 1 : 0,
    total,
    jumlahDibalik: state.kartuDibalikIds.length,
    bisaSebelumnya: state.indeksAktif > 0,
    bisaBerikutnya: state.indeksAktif < total - 1,
  };
}
