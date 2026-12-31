import type {Pertemuan} from '../data/types';

export const MAKS_RIWAYAT_EDITOR = 40;

export interface RiwayatEditorState {
  masaLalu: Pertemuan[];
  sekarang: Pertemuan;
  masaDepan: Pertemuan[];
}

function klonPertemuan(p: Pertemuan): Pertemuan {
  return JSON.parse(JSON.stringify(p)) as Pertemuan;
}

export function buatRiwayatEditor(awal: Pertemuan): RiwayatEditorState {
  return {
    masaLalu: [],
    sekarang: klonPertemuan(awal),
    masaDepan: [],
  };
}

export function bisaUndo(state: RiwayatEditorState): boolean {
  return state.masaLalu.length > 0;
}

export function bisaRedo(state: RiwayatEditorState): boolean {
  return state.masaDepan.length > 0;
}

/**
 * Mencatat versi draft baru ke riwayat Undo/Redo.
 * Mengabaikan snapshot identik dan membatasi tumpukan hingga MAKS_RIWAYAT_EDITOR.
 */
export function catatPerubahanRiwayat(
  state: RiwayatEditorState,
  draftBaru: Pertemuan,
): RiwayatEditorState {
  const jsonLama = JSON.stringify(state.sekarang);
  const jsonBaru = JSON.stringify(draftBaru);
  if (jsonLama === jsonBaru) {
    return state;
  }

  const masaLaluBaru = [...state.masaLalu, klonPertemuan(state.sekarang)];
  if (masaLaluBaru.length > MAKS_RIWAYAT_EDITOR) {
    masaLaluBaru.splice(0, masaLaluBaru.length - MAKS_RIWAYAT_EDITOR);
  }

  return {
    masaLalu: masaLaluBaru,
    sekarang: klonPertemuan(draftBaru),
    masaDepan: [],
  };
}

export function undoRiwayat(state: RiwayatEditorState): RiwayatEditorState {
  if (state.masaLalu.length === 0) {
    return state;
  }
  const sebelumnya = state.masaLalu[state.masaLalu.length - 1];
  return {
    masaLalu: state.masaLalu.slice(0, -1),
    sekarang: klonPertemuan(sebelumnya),
    masaDepan: [klonPertemuan(state.sekarang), ...state.masaDepan],
  };
}

export function redoRiwayat(state: RiwayatEditorState): RiwayatEditorState {
  if (state.masaDepan.length === 0) {
    return state;
  }
  const berikutnya = state.masaDepan[0];
  return {
    masaLalu: [...state.masaLalu, klonPertemuan(state.sekarang)],
    sekarang: klonPertemuan(berikutnya),
    masaDepan: state.masaDepan.slice(1),
  };
}
