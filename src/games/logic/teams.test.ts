import assert from 'node:assert/strict';
import test from 'node:test';
import {
  PRESET_TIM,
  acakUrutanTim,
  batasiJumlahTim,
  buatDaftarTim,
  hitungPembagianSoal,
} from './teams';

test('6 preset tim memakai warna dan simbol resmi SPEC.md + Keputusan tambahan', () => {
  assert.equal(PRESET_TIM.length, 6);
  assert.deepEqual(
    PRESET_TIM.map((t) => [t.warna, t.simbol]),
    [
      ['#1D6FD8', '●'],
      ['#B85A00', '▲'],
      ['#7B3FB5', '■'],
      ['#08767A', '★'],
      ['#A8246B', '◆'],
      ['#4A5568', '⬟'],
    ],
  );
});

test('buatDaftarTim membatasi 2 sampai 6 tim dan mempertahankan nama kustom', () => {
  assert.equal(batasiJumlahTim(1), 2);
  assert.equal(batasiJumlahTim(9), 6);

  const tim = buatDaftarTim(4, ['Garuda A', '  ', 'Rajawali']);
  assert.equal(tim.length, 4);
  assert.equal(tim[0].nama, 'Garuda A');
  assert.equal(tim[1].nama, PRESET_TIM[1].namaDefault);
  assert.equal(tim[2].nama, 'Rajawali');
  assert.equal(tim[3].skor, 0);
  assert.equal(tim[3].streak, 0);
});

test('acakUrutanTim mengacak sekali dengan Fisher-Yates tanpa mengubah array asal', () => {
  const asal = ['A', 'B', 'C', 'D'];
  const hasil = acakUrutanTim(asal, () => 0);
  assert.deepEqual(asal, ['A', 'B', 'C', 'D']);
  assert.equal(hasil.length, 4);
  assert.deepEqual([...hasil].sort(), ['A', 'B', 'C', 'D']);
  assert.notDeepEqual(hasil, asal);
});

test('hitungPembagianSoal membuang sisa soal bila bukan kelipatan jumlah tim', () => {
  const pas = hitungPembagianSoal(6, 3);
  assert.deepEqual(pas, {
    totalSoal: 6,
    jumlahTim: 3,
    dimainkan: 6,
    sisa: 0,
    giliranPerTim: 2,
    adaSisa: false,
  });

  const sisa = hitungPembagianSoal(6, 4);
  assert.deepEqual(sisa, {
    totalSoal: 6,
    jumlahTim: 4,
    dimainkan: 4,
    sisa: 2,
    giliranPerTim: 1,
    adaSisa: true,
  });
});
