import type {ItemUngkap} from '../data/types';

export interface StateUngkap {
  terbukaIds: string[];
}

export type AksiUngkap =
  | {type: 'TOGGLE_ITEM'; itemId: string; daftarItem: readonly ItemUngkap[]}
  | {type: 'BUKA_SEMUA'; daftarItem: readonly ItemUngkap[]}
  | {type: 'TUTUP_SEMUA'};

export interface ProgresUngkap {
  terungkap: number;
  total: number;
  semuaTerbuka: boolean;
}

export function buatStateUngkap(): StateUngkap {
  return {terbukaIds: []};
}

export function ungkapReducer(
  state: StateUngkap,
  aksi: AksiUngkap,
): StateUngkap {
  switch (aksi.type) {
    case 'TOGGLE_ITEM': {
      const valid = aksi.daftarItem.some((item) => item.id === aksi.itemId);
      if (!valid) {
        return state;
      }
      const sudahTerbuka = state.terbukaIds.includes(aksi.itemId);
      return {
        terbukaIds: sudahTerbuka
          ? state.terbukaIds.filter((id) => id !== aksi.itemId)
          : [...state.terbukaIds, aksi.itemId],
      };
    }
    case 'BUKA_SEMUA':
      return {
        terbukaIds: aksi.daftarItem.map((item) => item.id),
      };
    case 'TUTUP_SEMUA':
      return {terbukaIds: []};
    default:
      return state;
  }
}

export function hitungProgresUngkap(
  state: StateUngkap,
  daftarItem: readonly ItemUngkap[],
): ProgresUngkap {
  const total = daftarItem.length;
  const validIds = new Set(daftarItem.map((item) => item.id));
  const terungkap = state.terbukaIds.filter((id) => validIds.has(id)).length;
  return {
    terungkap,
    total,
    semuaTerbuka: total > 0 && terungkap >= total,
  };
}
