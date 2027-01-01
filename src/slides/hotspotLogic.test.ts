import assert from 'node:assert/strict';
import test from 'node:test';
import type {TitikHotspot} from '../data/types';
import {
  buatStateHotspotAwal,
  hitungProgresHotspot,
  hitungSudutPerjalananDeg,
  hotspotReducer,
  klampKoordinat,
} from './hotspotLogic';

const TITIK_CONTOH: TitikHotspot[] = [
  {id: 't1', label: 'A', keterangan: 'Titik A', x: 20, y: 50},
  {id: 't2', label: 'B', keterangan: 'Titik B', x: 50, y: 50},
  {id: 't3', label: 'C', keterangan: 'Titik C', x: 50, y: 80},
  {id: 't4', label: 'D', keterangan: 'Titik D', x: 20, y: 20},
];

test('klampKoordinat membatasi koordinat pada rentang aman 4–96%', () => {
  assert.equal(klampKoordinat(-10), 4);
  assert.equal(klampKoordinat(120), 96);
  assert.equal(klampKoordinat(48.34), 48.3);
  assert.equal(klampKoordinat(Number.NaN), 50);
});

test('hitungSudutPerjalananDeg menghitung arah rotasi akurat berdasarkan atan2', () => {
  // Ke kanan = 0°
  assert.equal(hitungSudutPerjalananDeg(TITIK_CONTOH[0], TITIK_CONTOH[1]), 0);
  // Ke bawah = 90°
  assert.equal(hitungSudutPerjalananDeg(TITIK_CONTOH[1], TITIK_CONTOH[2]), 90);
  // Ke kiri = 180°
  assert.equal(hitungSudutPerjalananDeg(TITIK_CONTOH[1], TITIK_CONTOH[0]), 180);
  // Ke atas = -90°
  assert.equal(hitungSudutPerjalananDeg(TITIK_CONTOH[2], TITIK_CONTOH[1]), -90);
  // Diagonal kanan-bawah = 45°
  assert.equal(
    hitungSudutPerjalananDeg({x: 20, y: 20}, {x: 60, y: 60}),
    45,
  );
  // Titik sama mengembalikan 0° dengan aman
  assert.equal(hitungSudutPerjalananDeg(TITIK_CONTOH[0], TITIK_CONTOH[0]), 0);
});

test('hotspotReducer mengelola kunjungan destinasi, rotasi otomatis, wrap-around, dan progres', () => {
  let state = buatStateHotspotAwal(TITIK_CONTOH);
  assert.equal(state.indeksAktif, 0);
  assert.deepEqual(state.dikunjungi, [0]);
  assert.equal(state.sudutDeg, 0); // Dari titik 0 (20,50) mengarah ke titik 1 (50,50)

  // Destinasi berikutnya -> titik 1
  state = hotspotReducer(state, {
    type: 'DESTINASI_BERIKUTNYA',
    titik: TITIK_CONTOH,
  });
  assert.equal(state.indeksAktif, 1);
  assert.deepEqual(state.dikunjungi, [0, 1]);
  assert.equal(state.sudutDeg, 0);

  // Destinasi berikutnya -> titik 2 (turun ke bawah = 90°)
  state = hotspotReducer(state, {
    type: 'DESTINASI_BERIKUTNYA',
    titik: TITIK_CONTOH,
  });
  assert.equal(state.indeksAktif, 2);
  assert.equal(state.sudutDeg, 90);
  assert.equal(hitungProgresHotspot(state).selesai, false);

  // Pilih langsung titik 3 -> semua 4 titik selesai dikunjungi
  state = hotspotReducer(state, {
    type: 'PILIH_TITIK',
    indeks: 3,
    titik: TITIK_CONTOH,
  });
  assert.equal(state.indeksAktif, 3);
  const progres = hitungProgresHotspot(state);
  assert.equal(progres.dikunjungi, 4);
  assert.equal(progres.total, 4);
  assert.equal(progres.selesai, true);

  // Wrap-around saat Destinasi Berikutnya dari titik terakhir -> kembali ke 0
  state = hotspotReducer(state, {
    type: 'DESTINASI_BERIKUTNYA',
    titik: TITIK_CONTOH,
  });
  assert.equal(state.indeksAktif, 0);

  // Destinasi sebelumnya dari 0 -> wrap ke titik terakhir
  state = hotspotReducer(state, {
    type: 'DESTINASI_SEBELUMNYA',
    titik: TITIK_CONTOH,
  });
  assert.equal(state.indeksAktif, 3);

  // RESET kembali ke titik 0
  state = hotspotReducer(state, {type: 'RESET', titik: TITIK_CONTOH});
  assert.equal(state.indeksAktif, 0);
  assert.deepEqual(state.dikunjungi, [0]);
});
