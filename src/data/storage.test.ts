import assert from 'node:assert/strict';
import test from 'node:test';
import {buatEksporJson, validasiCatatanUji} from './storage';

test('validasi menerima catatan uji yang sah', () => {
  const res = validasiCatatanUji({
    versi: 1,
    hitungSimpan: 3,
    ketukan: 7,
    waktuSimpan: '2026-12-30T08:00:00.000Z',
  });
  assert.equal(res.ok, true);
  if (res.ok) {
    assert.equal(res.data.hitungSimpan, 3);
    assert.equal(res.data.ketukan, 7);
  }
});

test('validasi menolak data kosong atau rusak beserta letak kesalahan dan saran', () => {
  const kosong = validasiCatatanUji(null);
  assert.equal(kosong.ok, false);
  if (!kosong.ok) {
    assert.match(kosong.pesan, /kosong/i);
    assert.ok(kosong.saran.length > 0);
  }

  const versiSalah = validasiCatatanUji({
    versi: 2,
    hitungSimpan: 1,
    ketukan: 0,
    waktuSimpan: '2026-12-30T08:00:00.000Z',
  });
  assert.equal(versiSalah.ok, false);
  if (!versiSalah.ok) {
    assert.match(versiSalah.pesan, /versi/i);
  }

  const ketukanNegatif = validasiCatatanUji({
    versi: 1,
    hitungSimpan: 1,
    ketukan: -2,
    waktuSimpan: '2026-12-30T08:00:00.000Z',
  });
  assert.equal(ketukanNegatif.ok, false);
  if (!ketukanNegatif.ok) {
    assert.match(ketukanNegatif.pesan, /ketukan/i);
  }
});

test('buatEksporJson menghasilkan JSON valid dengan metadata aplikasi dan catatan', () => {
  const raw = buatEksporJson(
    {
      versi: 1,
      hitungSimpan: 2,
      ketukan: 5,
      waktuSimpan: '2026-12-30T08:00:00.000Z',
    },
    {ketukan: 5, kartuTerpasang: true, suasana: 'arena'},
  );
  const parsed = JSON.parse(raw);
  assert.equal(parsed.aplikasi, 'Galeri Media Pembelajaran PID');
  assert.equal(parsed.tahap, 0);
  assert.equal(parsed.catatanTersimpan.hitungSimpan, 2);
  assert.equal(parsed.keadaanLayar.kartuTerpasang, true);
});
