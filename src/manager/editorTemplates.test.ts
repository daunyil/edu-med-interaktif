import assert from 'node:assert/strict';
import test from 'node:test';
import {buatDekBaruKerangka} from '../data/deckStore';
import {validasiPertemuan} from '../data/pertemuanValidation';
import {
  buatMediaDariIlustrasi,
  ILUSTRASI_BAWAAN_OFFLINE,
  KATALOG_TEMPLATE_PERTEMUAN,
  parsePoinMateri,
  terapkanTemplateKeDek,
} from './editorTemplates';

test('semua 4 template pertemuan menghasilkan dek sah yang lulus validasiPertemuan', () => {
  const dasar = buatDekBaruKerangka();
  assert.equal(KATALOG_TEMPLATE_PERTEMUAN.length, 4);

  for (const tpl of KATALOG_TEMPLATE_PERTEMUAN) {
    const hasilDek = terapkanTemplateKeDek(dasar, tpl.id);
    assert.equal(hasilDek.id, dasar.id);
    assert.equal(hasilDek.slide.length, tpl.jumlahSlide);
    const valid = validasiPertemuan(hasilDek);
    assert.equal(
      valid.ok,
      true,
      `Template ${tpl.id} harus lulus validasiPertemuan`,
    );
  }
});

test('ILUSTRASI_BAWAAN_OFFLINE menyediakan 8 SVG offline valid tanpa URL eksternal', () => {
  assert.equal(ILUSTRASI_BAWAAN_OFFLINE.length, 8);
  for (const item of ILUSTRASI_BAWAAN_OFFLINE) {
    assert.ok(item.dataUrl.startsWith('data:image/svg+xml;charset=utf-8,'));
    assert.equal(item.dataUrl.includes('http://'), false);
    assert.equal(item.dataUrl.includes('https://'), false);
    const media = buatMediaDariIlustrasi(item.id);
    assert.ok(media);
    assert.equal(media.jenis, 'gambar');
  }
  assert.equal(buatMediaDariIlustrasi('tidak-ada'), null);
});

test('parsePoinMateri mengurai daftar baris, nomor, bullet, maupun pemisah titik koma', () => {
  assert.deepEqual(
    parsePoinMateri('- Poin pertama\n• Poin kedua\n3. Poin ketiga'),
    ['Poin pertama', 'Poin kedua', 'Poin ketiga'],
  );
  assert.deepEqual(parsePoinMateri('Satu; Dua; Tiga'), ['Satu', 'Dua', 'Tiga']);
  assert.deepEqual(parsePoinMateri('   '), []);
});
