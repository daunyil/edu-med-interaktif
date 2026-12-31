export type ArahNavigasi = 'diam' | 'maju' | 'mundur';

export interface SlideNavState {
  indeks: number;
  total: number;
  arah: ArahNavigasi;
}

export type SlideNavAction =
  | {type: 'LANJUT'}
  | {type: 'MUNDUR'}
  | {type: 'LOMPAT'; indeks: number};

function batasiIndeks(indeks: number, total: number): number {
  if (!Number.isFinite(total) || total <= 0) {
    return 0;
  }
  const bulat = Math.trunc(indeks);
  if (bulat < 0) {
    return 0;
  }
  if (bulat >= total) {
    return total - 1;
  }
  return bulat;
}

export function buatStateNavigasi(
  totalSlide: number,
  indeksAwal = 0,
): SlideNavState {
  const totalAman =
    Number.isFinite(totalSlide) && totalSlide > 0 ? Math.trunc(totalSlide) : 0;
  return {
    indeks: batasiIndeks(indeksAwal, totalAman),
    total: totalAman,
    arah: 'diam',
  };
}

export function bisaMundur(state: SlideNavState): boolean {
  return state.total > 0 && state.indeks > 0;
}

export function bisaLanjut(state: SlideNavState): boolean {
  return state.total > 0 && state.indeks < state.total - 1;
}

export function slideNavReducer(
  state: SlideNavState,
  action: SlideNavAction,
): SlideNavState {
  if (state.total <= 0) {
    return state;
  }

  switch (action.type) {
    case 'LANJUT': {
      if (!bisaLanjut(state)) {
        return state;
      }
      return {
        ...state,
        indeks: state.indeks + 1,
        arah: 'maju',
      };
    }

    case 'MUNDUR': {
      if (!bisaMundur(state)) {
        return state;
      }
      return {
        ...state,
        indeks: state.indeks - 1,
        arah: 'mundur',
      };
    }

    case 'LOMPAT': {
      const target = batasiIndeks(action.indeks, state.total);
      if (target === state.indeks) {
        return state;
      }
      return {
        ...state,
        indeks: target,
        arah: target > state.indeks ? 'maju' : 'mundur',
      };
    }
  }
}

export type ArahGeser = 'LANJUT' | 'MUNDUR' | null;

/**
 * Mendeteksi gestur geser (swipe) horizontal untuk pindah slide di PID.
 * Geser ke kiri (deltaX negatif) = LANJUT, geser ke kanan (deltaX positif) = MUNDUR.
 */
export function deteksiArahGeser(
  deltaX: number,
  deltaY: number,
  ambangPx = 64,
): ArahGeser {
  if (!Number.isFinite(deltaX) || !Number.isFinite(deltaY)) {
    return null;
  }
  const absX = Math.abs(deltaX);
  const absY = Math.abs(deltaY);
  if (absX < ambangPx) {
    return null;
  }
  if (absX <= absY * 1.5) {
    return null;
  }
  return deltaX < 0 ? 'LANJUT' : 'MUNDUR';
}

export function slideDilewati(
  slide: {tipe: string} | undefined,
  lewatiPodium: boolean,
): boolean {
  return Boolean(lewatiPodium && slide?.tipe === 'podium');
}

/**
 * Mencari indeks slide berikutnya ke arah maju/mundur dengan opsi otomatis
 * melewati slide bertipe 'podium' pada Mode Pembelajaran Murni.
 */
export function cariIndeksBerikutnya(
  daftarSlide: readonly {tipe: string}[],
  indeksSaatIni: number,
  arah: 'maju' | 'mundur',
  lewatiPodium: boolean,
): number | null {
  if (daftarSlide.length === 0) {
    return null;
  }
  const langkah = arah === 'maju' ? 1 : -1;
  let kandidat = indeksSaatIni + langkah;
  while (kandidat >= 0 && kandidat < daftarSlide.length) {
    if (!slideDilewati(daftarSlide[kandidat], lewatiPodium)) {
      return kandidat;
    }
    kandidat += langkah;
  }
  return null;
}

export function bisaNavigasiSlide(
  daftarSlide: readonly {tipe: string}[],
  indeksSaatIni: number,
  arah: 'maju' | 'mundur',
  lewatiPodium: boolean,
): boolean {
  return (
    cariIndeksBerikutnya(daftarSlide, indeksSaatIni, arah, lewatiPodium) !==
    null
  );
}

