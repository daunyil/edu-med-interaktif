import type {TabEksplorasi} from '../data/types';

export interface StateEksplorasi {
  tabAktifId: string;
  tabDikunjungi: string[];
  baruSelesaiSemua: boolean;
}

export type AksiEksplorasi = {
  type: 'PILIH_TAB';
  tabId: string;
  daftarTab: readonly TabEksplorasi[];
};

export interface ProgresEksplorasi {
  dikunjungi: number;
  total: number;
  semuaDibahas: boolean;
}

export function buatStateEksplorasi(
  daftarTab: readonly TabEksplorasi[],
): StateEksplorasi {
  const pertama = daftarTab[0]?.id ?? '';
  const tabDikunjungi = pertama ? [pertama] : [];
  return {
    tabAktifId: pertama,
    tabDikunjungi,
    baruSelesaiSemua: false,
  };
}

export function eksplorasiReducer(
  state: StateEksplorasi,
  aksi: AksiEksplorasi,
): StateEksplorasi {
  if (aksi.type !== 'PILIH_TAB') {
    return state;
  }
  const ada = aksi.daftarTab.some((t) => t.id === aksi.tabId);
  if (!ada) {
    return state;
  }

  const sudahDikunjungi = state.tabDikunjungi.includes(aksi.tabId);
  const sebelumnyaSelesai =
    aksi.daftarTab.length > 0 &&
    state.tabDikunjungi.length >= aksi.daftarTab.length;

  const tabDikunjungiBaru = sudahDikunjungi
    ? state.tabDikunjungi
    : [...state.tabDikunjungi, aksi.tabId];

  const sekarangSelesai =
    aksi.daftarTab.length > 0 &&
    tabDikunjungiBaru.length >= aksi.daftarTab.length;

  return {
    tabAktifId: aksi.tabId,
    tabDikunjungi: tabDikunjungiBaru,
    baruSelesaiSemua: !sebelumnyaSelesai && sekarangSelesai,
  };
}

export function hitungProgresEksplorasi(
  state: StateEksplorasi,
  daftarTab: readonly TabEksplorasi[],
): ProgresEksplorasi {
  const total = daftarTab.length;
  const validIds = new Set(daftarTab.map((t) => t.id));
  const dikunjungi = state.tabDikunjungi.filter((id) => validIds.has(id)).length;
  return {
    dikunjungi,
    total,
    semuaDibahas: total > 0 && dikunjungi >= total,
  };
}
