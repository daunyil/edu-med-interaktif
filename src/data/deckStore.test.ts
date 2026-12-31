import assert from 'node:assert/strict';
import test from 'node:test';
import {
  buatDekBaruKerangka,
  buatDekBawaanTunggal,
  buatSalinanDek,
  dekPunyaAktivitasGame,
  eksporDekKeJsonV1,
  filterDekGaleri,
  harusTampilkanFilterAdaptif,
  perbaruiMetadataDek,
  ringkasDekUntukGaleri,
  validasiImporDekJsonV1,
} from './deckStore';
import {validasiPertemuan} from './pertemuanValidation';

test('eksporDekKeJsonV1 membungkus dek dalam amplop versi: 1 dan lolos validasiImporDekJsonV1', () => {
  const dek = buatDekBawaanTunggal();
  const json = eksporDekKeJsonV1(dek, '2026-12-31T08:00:00.000Z');
  const parsed = JSON.parse(json) as {
    versi: number;
    dieksporPada: string;
    dek: {id: string};
  };

  assert.equal(parsed.versi, 1);
  assert.equal(parsed.dieksporPada, '2026-12-31T08:00:00.000Z');
  assert.equal(parsed.dek.id, dek.id);

  const hasilBaru = validasiImporDekJsonV1(json, ['dek-lain']);
  assert.equal(hasilBaru.ok, true);
  if (hasilBaru.ok) {
    assert.equal(hasilBaru.dek.id, dek.id);
    assert.equal(hasilBaru.dek.slide.length, dek.slide.length);
    assert.equal(hasilBaru.bentrokId, false);
  }
});

test('validasiImporDekJsonV1 mendeteksi bentrok ID ketika ID sudah ada di Galeri', () => {
  const dek = buatDekBawaanTunggal();
  const json = eksporDekKeJsonV1(dek);

  const hasil = validasiImporDekJsonV1(json, [dek.id]);
  assert.equal(hasil.ok, true);
  if (hasil.ok) {
    assert.equal(hasil.bentrokId, true);
  }
});

test('validasiImporDekJsonV1 menolak JSON rusak, versi salah, dan tipe slide tidak sah', () => {
  const rusak = validasiImporDekJsonV1('{ tidak valid');
  assert.equal(rusak.ok, false);
  if (!rusak.ok) {
    assert.match(rusak.galat[0].pesan, /rusak|tidak dapat dibaca/i);
  }

  const dek = buatDekBawaanTunggal();
  const versiSalah = validasiImporDekJsonV1(
    JSON.stringify({versi: 2, dieksporPada: '2026-12-31T00:00:00Z', dek}),
  );
  assert.equal(versiSalah.ok, false);
  if (!versiSalah.ok) {
    assert.match(versiSalah.galat[0].pesan, /versi: 1/i);
  }

  const dekSlideSalah = {
    ...dek,
    slide: [{id: 's-x', tipe: 'tipe_asing', judul: 'Aneh'}],
  };
  const slideTidakSah = validasiImporDekJsonV1(
    JSON.stringify({
      versi: 1,
      dieksporPada: '2026-12-31T00:00:00Z',
      dek: dekSlideSalah,
    }),
  );
  assert.equal(slideTidakSah.ok, false);
});

test('buatSalinanDek membuat ID baru dan menambahkan akhiran (Salinan) tanpa mengubah dek asli', () => {
  const asli = buatDekBawaanTunggal();
  const salinan = buatSalinanDek(asli, 'dek-salinan-uji');

  assert.equal(salinan.id, 'dek-salinan-uji');
  assert.equal(salinan.judul, `${asli.judul} (Salinan)`);
  assert.notEqual(salinan.id, asli.id);
  assert.equal(salinan.slide.length, asli.slide.length);
});

test('perbaruiMetadataDek memvalidasi dan memperbarui metadata dek', () => {
  const asli = buatDekBawaanTunggal();
  const ok = perbaruiMetadataDek(asli, {
    judul: 'Perumusan Dasar Negara',
    mapel: 'IPA',
    kelas: 8,
    semester: 2,
    bab: 3,
    pertemuan: 2,
    tp: 'Peserta didik memahami konsep baru secara runtut.',
  });
  assert.equal(ok.ok, true);
  if (ok.ok) {
    assert.equal(ok.data.judul, 'Perumusan Dasar Negara');
    assert.equal(ok.data.mapel, 'IPA');
    assert.equal(ok.data.kelas, 8);
  }

  const kosong = perbaruiMetadataDek(asli, {
    judul: '   ',
    mapel: 'IPA',
    kelas: 8,
    semester: 1,
    bab: 1,
    pertemuan: 1,
    tp: 'TP valid',
  });
  assert.equal(kosong.ok, false);
});

test('harusTampilkanFilterAdaptif tersembunyi saat <= 1 mapel dan <= 1 kelas, muncul saat > 1 mapel atau > 1 kelas', () => {
  const dek1 = buatDekBawaanTunggal();
  assert.equal(harusTampilkanFilterAdaptif([dek1]), false);

  const salinanSama = buatSalinanDek(dek1, 'dek-2');
  assert.equal(harusTampilkanFilterAdaptif([dek1, salinanSama]), false);

  const dekKelas8 = {...buatSalinanDek(dek1, 'dek-k8'), kelas: 8 as const};
  assert.equal(harusTampilkanFilterAdaptif([dek1, dekKelas8]), true);

  const dekMapelLain = {...buatSalinanDek(dek1, 'dek-ipa'), mapel: 'IPA'};
  assert.equal(harusTampilkanFilterAdaptif([dek1, dekMapelLain]), true);
});

test('ringkasDekUntukGaleri & filterDekGaleri merangkum informasi 3 lapisan tanpa badge berlebihan', () => {
  const dekLengkap = buatDekBawaanTunggal();
  const ringkasan = ringkasDekUntukGaleri(dekLengkap);
  assert.equal(dekPunyaAktivitasGame(dekLengkap), true);
  assert.equal(ringkasan.punyaGame, true);
  assert.equal(
    ringkasan.konteksBaris,
    'Pendidikan Pancasila · Kelas 7 · Pertemuan 1',
  );
  assert.match(ringkasan.teksRingkas, /slide · Materi & Kuis$/);

  const dekMateriSaja = {
    ...buatSalinanDek(dekLengkap, 'dek-materi-saja'),
    slide: dekLengkap.slide.filter(
      (s) =>
        s.tipe !== 'kuis_pg' &&
        s.tipe !== 'jodohkan' &&
        s.tipe !== 'susun_linimasa' &&
        s.tipe !== 'podium',
    ),
  };
  const ringkasMateri = ringkasDekUntukGaleri(dekMateriSaja);
  assert.equal(ringkasMateri.punyaGame, false);
  assert.match(ringkasMateri.teksRingkas, /slide · Materi$/);

  const hasilCari = filterDekGaleri([dekLengkap, dekMateriSaja], {
    cari: 'Salinan',
    mapel: '',
    kelas: '',
  });
  assert.equal(hasilCari.length, 1);
  assert.equal(hasilCari[0].id, 'dek-materi-saja');
});

test('buatDekBaruKerangka menghasilkan dek 3 slide (Judul, Materi, Kuis PG) yang langsung lulus validasi', () => {
  const dekBaru = buatDekBaruKerangka();
  const valid = validasiPertemuan(dekBaru);
  assert.equal(valid.ok, true);
  assert.equal(dekBaru.slide.length, 3);
  assert.deepEqual(
    dekBaru.slide.map((s) => s.tipe),
    ['judul', 'materi', 'kuis_pg'],
  );
  assert.equal(dekPunyaAktivitasGame(dekBaru), true);
});

