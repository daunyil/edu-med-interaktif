import assert from 'node:assert/strict';
import test from 'node:test';
import {
  bisaLanjut,
  bisaMundur,
  bisaNavigasiSlide,
  buatStateNavigasi,
  cariIndeksBerikutnya,
  deteksiArahGeser,
  slideNavReducer,
} from './navigation';

test('state awal dimulai di indeks 0 dengan batas benar untuk 2 slide', () => {
  const s = buatStateNavigasi(2);
  assert.equal(s.indeks, 0);
  assert.equal(s.total, 2);
  assert.equal(s.arah, 'diam');
  assert.equal(bisaMundur(s), false);
  assert.equal(bisaLanjut(s), true);
});

test('maju berpindah ke slide berikutnya dan berhenti di batas akhir', () => {
  let s = buatStateNavigasi(2);
  s = slideNavReducer(s, {type: 'LANJUT'});
  assert.equal(s.indeks, 1);
  assert.equal(s.arah, 'maju');
  assert.equal(bisaMundur(s), true);
  assert.equal(bisaLanjut(s), false);

  const tetap = slideNavReducer(s, {type: 'LANJUT'});
  assert.strictEqual(tetap, s);
  assert.equal(tetap.indeks, 1);
});

test('mundur berpindah ke slide sebelumnya dan berhenti di batas awal', () => {
  let s = buatStateNavigasi(2, 1);
  s = slideNavReducer(s, {type: 'MUNDUR'});
  assert.equal(s.indeks, 0);
  assert.equal(s.arah, 'mundur');
  assert.equal(bisaMundur(s), false);
  assert.equal(bisaLanjut(s), true);

  const tetap = slideNavReducer(s, {type: 'MUNDUR'});
  assert.strictEqual(tetap, s);
  assert.equal(tetap.indeks, 0);
});

test('lompat membatasi indeks di dalam rentang dan mencatat arah', () => {
  const awal = buatStateNavigasi(4, 1);
  const maju = slideNavReducer(awal, {type: 'LOMPAT', indeks: 99});
  assert.equal(maju.indeks, 3);
  assert.equal(maju.arah, 'maju');

  const mundur = slideNavReducer(maju, {type: 'LOMPAT', indeks: -5});
  assert.equal(mundur.indeks, 0);
  assert.equal(mundur.arah, 'mundur');

  const sama = slideNavReducer(mundur, {type: 'LOMPAT', indeks: 0});
  assert.strictEqual(sama, mundur);
});

test('tangani daftar slide 0 atau 1 dengan aman', () => {
  const satu = buatStateNavigasi(1);
  assert.equal(bisaMundur(satu), false);
  assert.equal(bisaLanjut(satu), false);
  assert.strictEqual(slideNavReducer(satu, {type: 'LANJUT'}), satu);
  assert.strictEqual(slideNavReducer(satu, {type: 'MUNDUR'}), satu);

  const kosong = buatStateNavigasi(0);
  assert.equal(kosong.total, 0);
  assert.equal(bisaMundur(kosong), false);
  assert.equal(bisaLanjut(kosong), false);
  assert.strictEqual(slideNavReducer(kosong, {type: 'LANJUT'}), kosong);
});

test('deteksiArahGeser mengenali geser kiri/kanan dan menolak ketukan pendek atau vertikal', () => {
  assert.equal(deteksiArahGeser(-120, 10), 'LANJUT');
  assert.equal(deteksiArahGeser(120, -15), 'MUNDUR');
  assert.equal(deteksiArahGeser(-40, 0), null);
  assert.equal(deteksiArahGeser(90, 80), null);
  assert.equal(deteksiArahGeser(Number.NaN, 0), null);
});

test('lompat dari Daftar Slide pada deck 8 slide memindahkan ke slide tujuan dan mengatur batas tombol', () => {
  let s = buatStateNavigasi(8);
  assert.equal(s.indeks, 0);
  assert.equal(bisaMundur(s), false);
  assert.equal(bisaLanjut(s), true);

  // Lompat langsung ke Slide 6 (indeks 5)
  s = slideNavReducer(s, {type: 'LOMPAT', indeks: 5});
  assert.equal(s.indeks, 5);
  assert.equal(s.arah, 'maju');
  assert.equal(bisaMundur(s), true);
  assert.equal(bisaLanjut(s), true);

  // Lompat ke Slide 8 (terakhir, indeks 7)
  s = slideNavReducer(s, {type: 'LOMPAT', indeks: 7});
  assert.equal(s.indeks, 7);
  assert.equal(s.arah, 'maju');
  assert.equal(bisaMundur(s), true);
  assert.equal(bisaLanjut(s), false);

  // Lompat mundur ke Slide 3 (indeks 2)
  s = slideNavReducer(s, {type: 'LOMPAT', indeks: 2});
  assert.equal(s.indeks, 2);
  assert.equal(s.arah, 'mundur');
  assert.equal(bisaMundur(s), true);
  assert.equal(bisaLanjut(s), true);
});

test('Mode Pembelajaran Murni melewati slide podium saat maju dan mundur, sedangkan Mode Arena tidak melewatkannya', () => {
  const daftar = [
    {tipe: 'judul'},
    {tipe: 'kuis_pg'},
    {tipe: 'podium'},
    {tipe: 'kesimpulan'},
  ];

  // Mode Pembelajaran (lewatiPodium = true): dari kuis_pg (1) maju langsung ke kesimpulan (3)
  assert.equal(cariIndeksBerikutnya(daftar, 1, 'maju', true), 3);
  // Dari kesimpulan (3) mundur langsung ke kuis_pg (1)
  assert.equal(cariIndeksBerikutnya(daftar, 3, 'mundur', true), 1);

  // Mode Arena (lewatiPodium = false): tidak melewati podium (2)
  assert.equal(cariIndeksBerikutnya(daftar, 1, 'maju', false), 2);
  assert.equal(cariIndeksBerikutnya(daftar, 3, 'mundur', false), 2);

  // Jika podium berada di ujung terakhir, bisaNavigasiSlide('maju', true) mengembalikan false
  const ujungPodium = [{tipe: 'judul'}, {tipe: 'kuis_pg'}, {tipe: 'podium'}];
  assert.equal(bisaNavigasiSlide(ujungPodium, 1, 'maju', true), false);
  assert.equal(bisaNavigasiSlide(ujungPodium, 1, 'maju', false), true);
});

