import assert from 'node:assert/strict';
import test from 'node:test';
import {buatDekBaruKerangka} from '../data/deckStore';
import {
  bisaRedo,
  bisaUndo,
  buatRiwayatEditor,
  catatPerubahanRiwayat,
  MAKS_RIWAYAT_EDITOR,
  redoRiwayat,
  undoRiwayat,
} from './editorHistory';

test('editorHistory: undo dan redo mengembalikan dan mengulang perubahan secara akurat', () => {
  const awal = buatDekBaruKerangka();
  let h = buatRiwayatEditor(awal);
  assert.equal(bisaUndo(h), false);
  assert.equal(bisaRedo(h), false);

  h = catatPerubahanRiwayat(h, {...h.sekarang, judul: 'Judul Revisi 1'});
  h = catatPerubahanRiwayat(h, {...h.sekarang, judul: 'Judul Revisi 2'});
  assert.equal(bisaUndo(h), true);
  assert.equal(bisaRedo(h), false);
  assert.equal(h.sekarang.judul, 'Judul Revisi 2');

  h = undoRiwayat(h);
  assert.equal(h.sekarang.judul, 'Judul Revisi 1');
  assert.equal(bisaRedo(h), true);

  h = undoRiwayat(h);
  assert.equal(h.sekarang.judul, awal.judul);
  assert.equal(bisaUndo(h), false);

  h = redoRiwayat(h);
  assert.equal(h.sekarang.judul, 'Judul Revisi 1');

  // Perubahan baru setelah undo menghapus cabang masaDepan
  h = catatPerubahanRiwayat(h, {...h.sekarang, judul: 'Cabang Baru'});
  assert.equal(bisaRedo(h), false);
  assert.equal(h.sekarang.judul, 'Cabang Baru');
});

test('editorHistory: mengabaikan snapshot identik dan menjaga batas maksimal riwayat', () => {
  const awal = buatDekBaruKerangka();
  let h = buatRiwayatEditor(awal);

  const sama = catatPerubahanRiwayat(h, {...h.sekarang});
  assert.equal(sama, h);

  for (let i = 1; i <= MAKS_RIWAYAT_EDITOR + 10; i++) {
    h = catatPerubahanRiwayat(h, {...h.sekarang, judul: `Versi ${i}`});
  }
  assert.equal(h.masaLalu.length, MAKS_RIWAYAT_EDITOR);
  assert.equal(h.sekarang.judul, `Versi ${MAKS_RIWAYAT_EDITOR + 10}`);
});
