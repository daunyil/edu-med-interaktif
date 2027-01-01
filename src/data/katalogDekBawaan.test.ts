import assert from 'node:assert/strict';
import test from 'node:test';
import {
  adalahIdDekBawaan,
  ambilKatalogDekBawaan,
  catatPenghapusanDekBawaan,
  sinkronkanKatalogBawaan,
} from './katalogDekBawaan';
import {buatPertemuanKosong} from './pertemuanValidation';

test('ambilKatalogDekBawaan mengembalikan dek bawaan resmi dengan ID stabil', () => {
  const katalog = ambilKatalogDekBawaan();
  assert.ok(katalog.length >= 1);
  assert.equal(katalog[0].id, 'bpupki-p1');
  assert.equal(adalahIdDekBawaan('bpupki-p1'), true);
  assert.equal(adalahIdDekBawaan('dek-custom-guru-123'), false);
});

test('sinkronkanKatalogBawaan menambahkan dek baru tanpa menimpa suntingan guru', () => {
  const bawaan1 = {...buatPertemuanKosong('campuran'), id: 'bawaan-1', judul: 'Versi Bawaan 1'};
  const bawaan2 = {...buatPertemuanKosong('materi'), id: 'bawaan-2', judul: 'Versi Bawaan 2'};
  const editanGuru = {...bawaan1, judul: 'Judul Diedit Guru'};
  const dekGuru = {...buatPertemuanKosong('materi'), id: 'guru-custom-1', judul: 'Dek Buatan Guru'};

  const hasil = sinkronkanKatalogBawaan(
    [editanGuru, dekGuru],
    [bawaan1, bawaan2],
    [],
  );

  assert.equal(hasil.dekBaruDitambahkan.length, 1);
  assert.equal(hasil.dekBaruDitambahkan[0].id, 'bawaan-2');
  assert.equal(hasil.daftarGabungan.length, 3);

  const hasilBawaan1 = hasil.daftarGabungan.find((d) => d.id === 'bawaan-1');
  assert.equal(hasilBawaan1?.judul, 'Judul Diedit Guru');
});

test('sinkronkanKatalogBawaan tidak pernah memunculkan kembali dek bawaan yang dihapus guru', () => {
  const bawaan1 = {...buatPertemuanKosong('campuran'), id: 'bawaan-1'};
  const bawaan2 = {...buatPertemuanKosong('materi'), id: 'bawaan-2'};

  const hasil = sinkronkanKatalogBawaan([], [bawaan1, bawaan2], ['bawaan-1']);

  assert.equal(hasil.dekBaruDitambahkan.length, 1);
  assert.equal(hasil.dekBaruDitambahkan[0].id, 'bawaan-2');
  assert.equal(
    hasil.daftarGabungan.some((d) => d.id === 'bawaan-1'),
    false,
  );
});

test('catatPenghapusanDekBawaan hanya mencatat ID bawaan tanpa duplikasi', () => {
  const bawaan = [
    {...buatPertemuanKosong('campuran'), id: 'bawaan-1'},
    {...buatPertemuanKosong('materi'), id: 'bawaan-2'},
  ];

  // Menghapus dek buatan guru tidak masuk daftar tombstone bawaan
  const setelahHapusCustom = catatPenghapusanDekBawaan([], 'guru-99', bawaan);
  assert.deepEqual(setelahHapusCustom, []);

  // Menghapus dek bawaan masuk daftar tombstone
  const setelahHapusBawaan = catatPenghapusanDekBawaan([], 'bawaan-1', bawaan);
  assert.deepEqual(setelahHapusBawaan, ['bawaan-1']);

  // Penghapusan berulang tidak menggandakan ID
  const duplikat = catatPenghapusanDekBawaan(
    setelahHapusBawaan,
    'bawaan-1',
    bawaan,
  );
  assert.deepEqual(duplikat, ['bawaan-1']);
});
