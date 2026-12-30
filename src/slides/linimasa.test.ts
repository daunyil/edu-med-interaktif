import assert from 'node:assert/strict';
import test from 'node:test';
import type {Peristiwa} from '../data/types';
import {
  ambilPeristiwaAktif,
  buatStateLinimasa,
  hitungRasioGarisLinimasa,
  linimasaReducer,
  urutkanPeristiwa,
} from './linimasa';

const CONTOH_ACAK: Peristiwa[] = [
  {urutan: 3, label: '22 Juni', keterangan: 'Piagam Jakarta.'},
  {urutan: 1, label: '29 April', keterangan: 'BPUPKI dibentuk.'},
  {urutan: 4, label: '10 Juli', keterangan: 'Sidang kedua.'},
  {urutan: 2, label: '29 Mei', keterangan: 'Sidang pertama.'},
];

test('urutkanPeristiwa mengurutkan sesuai urutan tanpa mengubah array asal', () => {
  const hasil = urutkanPeristiwa(CONTOH_ACAK);
  assert.deepEqual(
    hasil.map((item) => item.label),
    ['29 April', '29 Mei', '22 Juni', '10 Juli'],
  );
  assert.equal(CONTOH_ACAK[0].label, '22 Juni');
});

test('state awal linimasa belum memilih titik dan peristiwa aktif bernilai null', () => {
  const state = buatStateLinimasa(CONTOH_ACAK);
  assert.equal(state.indeksAktif, null);
  assert.equal(ambilPeristiwaAktif(state), null);
  assert.equal(hitungRasioGarisLinimasa(state.indeksAktif, state.titik.length), 0);
});

test('memilih titik tanggal membuka keterangan yang tepat dan menolak indeks di luar batas', () => {
  let state = buatStateLinimasa(CONTOH_ACAK);
  state = linimasaReducer(state, {type: 'PILIH', indeks: 2});
  assert.equal(state.indeksAktif, 2);
  assert.equal(ambilPeristiwaAktif(state)?.label, '22 Juni');
  assert.equal(ambilPeristiwaAktif(state)?.keterangan, 'Piagam Jakarta.');

  const diluarBatas = linimasaReducer(state, {type: 'PILIH', indeks: 9});
  assert.strictEqual(diluarBatas, state);

  const negatif = linimasaReducer(state, {type: 'PILIH', indeks: -1});
  assert.strictEqual(negatif, state);
});

test('navigasi BERIKUTNYA, SEBELUMNYA, dan RESET menjaga batas linimasa', () => {
  let state = buatStateLinimasa(CONTOH_ACAK);
  state = linimasaReducer(state, {type: 'BERIKUTNYA'});
  assert.equal(state.indeksAktif, 0);

  state = linimasaReducer(state, {type: 'BERIKUTNYA'});
  assert.equal(state.indeksAktif, 1);

  state = linimasaReducer(state, {type: 'SEBELUMNYA'});
  assert.equal(state.indeksAktif, 0);

  const tetapAwal = linimasaReducer(state, {type: 'SEBELUMNYA'});
  assert.strictEqual(tetapAwal, state);

  state = linimasaReducer(state, {type: 'RESET'});
  assert.equal(state.indeksAktif, null);
});

test('hitungRasioGarisLinimasa menghitung progres 0..1 secara akurat untuk 4 titik', () => {
  assert.equal(hitungRasioGarisLinimasa(null, 4), 0);
  assert.equal(hitungRasioGarisLinimasa(0, 4), 0);
  assert.ok(Math.abs(hitungRasioGarisLinimasa(1, 4) - 1 / 3) < 1e-6);
  assert.ok(Math.abs(hitungRasioGarisLinimasa(2, 4) - 2 / 3) < 1e-6);
  assert.equal(hitungRasioGarisLinimasa(3, 4), 1);
  assert.equal(hitungRasioGarisLinimasa(0, 1), 0);
});
