import assert from 'node:assert/strict';
import test from 'node:test';
import {
  BATAS_LEBAR_GAMBAR,
  BATAS_TINGGI_GAMBAR,
  estimasiUkuranDataUrl,
  formatUkuranBerkas,
  hitungDimensiTarget,
  hitungPersenHemat,
  pilihFormatKompresi,
  ringkasHasilKompresi,
  validasiBerkasGambar,
} from './imageCompression';

test('hitungDimensiTarget: tidak memperbesar gambar yang sudah kecil', () => {
  const hasil = hitungDimensiTarget(800, 600);
  assert.deepEqual(hasil, {lebar: 800, tinggi: 600, diperkecil: false});
});

test('hitungDimensiTarget: memperkecil lanskap 4K dengan rasio aspek tepat', () => {
  const hasil = hitungDimensiTarget(3840, 2160);
  assert.equal(hasil.lebar, BATAS_LEBAR_GAMBAR);
  assert.equal(hasil.tinggi, 900);
  assert.equal(hasil.diperkecil, true);
});

test('hitungDimensiTarget: memperkecil potret tinggi mengikuti batas tinggi', () => {
  const hasil = hitungDimensiTarget(2000, 4000);
  assert.equal(hasil.tinggi, BATAS_TINGGI_GAMBAR);
  assert.equal(hasil.lebar, 600);
  assert.equal(hasil.diperkecil, true);
});

test('pilihFormatKompresi: SVG disalin utuh, PNG menjaga transparansi, JPG memakai WebP saat didukung', () => {
  assert.deepEqual(pilihFormatKompresi('image/svg+xml', true), {
    mode: 'salin_utuh',
    mimeTarget: 'image/svg+xml',
  });
  assert.deepEqual(pilihFormatKompresi('image/png', true), {
    mode: 'kompresi_canvas',
    mimeTarget: 'image/webp',
  });
  assert.deepEqual(pilihFormatKompresi('image/png', false), {
    mode: 'kompresi_canvas',
    mimeTarget: 'image/png',
  });
  assert.deepEqual(pilihFormatKompresi('image/jpeg', false), {
    mode: 'kompresi_canvas',
    mimeTarget: 'image/jpeg',
  });
});

test('validasiBerkasGambar: menolak non-gambar, berkas kosong, dan berkas terlalu besar', () => {
  assert.equal(validasiBerkasGambar('foto.jpg', 'image/jpeg', 250_000).ok, true);
  assert.equal(validasiBerkasGambar('ilustrasi.svg', 'image/svg+xml', 12_000).ok, true);

  const nonGambar = validasiBerkasGambar('dokumen.pdf', 'application/pdf', 1000);
  assert.equal(nonGambar.ok, false);

  const kosong = validasiBerkasGambar('kosong.png', 'image/png', 0);
  assert.equal(kosong.ok, false);

  const svgBesar = validasiBerkasGambar('berat.svg', 'image/svg+xml', 700_000);
  assert.equal(svgBesar.ok, false);

  const raksasa = validasiBerkasGambar('kamera.png', 'image/png', 25 * 1024 * 1024);
  assert.equal(raksasa.ok, false);
});

test('estimasiUkuranDataUrl & formatUkuranBerkas: menghitung ukuran dan label secara akurat', () => {
  // 3 byte ("abc") = "YWJj" (4 chars base64)
  assert.equal(estimasiUkuranDataUrl('data:image/png;base64,YWJj'), 3);
  // 2 byte ("ab") = "YWI=" (4 chars with 1 pad)
  assert.equal(estimasiUkuranDataUrl('data:image/png;base64,YWI='), 2);
  assert.equal(formatUkuranBerkas(512), '512 B');
  assert.equal(formatUkuranBerkas(185 * 1024), '185 KB');
  assert.equal(formatUkuranBerkas(2.4 * 1024 * 1024), '2,4 MB');
});

test('hitungPersenHemat & ringkasHasilKompresi: menyusun ringkasan hemat yang jelas', () => {
  assert.equal(hitungPersenHemat(2_000_000, 200_000), 90);
  assert.equal(hitungPersenHemat(100_000, 120_000), 0);

  const ringkas = ringkasHasilKompresi({
    lebar: 1600,
    tinggi: 900,
    ukuranAsliByte: 2 * 1024 * 1024,
    ukuranAkhirByte: 200 * 1024,
    mimeAkhir: 'image/webp',
    diperkecil: true,
    persenHemat: 90,
  });
  assert.equal(ringkas, '1600 × 900 px · 200 KB (hemat 90% dari 2,0 MB)');
});
