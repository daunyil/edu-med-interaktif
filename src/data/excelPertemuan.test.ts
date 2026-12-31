import assert from 'node:assert/strict';
import test from 'node:test';
import * as XLSX from 'xlsx';
import {buatSeedPertemuan} from './contoh/seedPertemuan';
import {
  buatTemplateExcel,
  eksporPertemuanKeExcel,
  parseExcelPertemuan,
} from './excelPertemuan';

test('eksporPertemuanKeExcel -> parseExcelPertemuan berjalan bolak-balik (round-trip) dengan akurat', () => {
  const [lengkap] = buatSeedPertemuan();
  // Hapus slide media (karena gambar Data URL besar tidak ditaruh di kolom Excel mentah)
  const tanpaMedia = {
    ...lengkap,
    slide: lengkap.slide.filter((s) => s.tipe !== 'media'),
  };

  const bytes = eksporPertemuanKeExcel(tanpaMedia);
  assert.ok(bytes.byteLength > 1000);

  const hasil = parseExcelPertemuan(bytes);
  assert.equal(hasil.ok, true);
  if (hasil.ok) {
    assert.equal(hasil.pertemuan.judul, tanpaMedia.judul);
    assert.equal(hasil.pertemuan.mapel, tanpaMedia.mapel);
    assert.equal(hasil.pertemuan.kelas, tanpaMedia.kelas);
    assert.equal(hasil.pertemuan.slide.length, tanpaMedia.slide.length);
    const pg = hasil.pertemuan.slide.find((s) => s.tipe === 'kuis_pg');
    assert.ok(pg && pg.tipe === 'kuis_pg');
    assert.equal(pg.soal.length, 6);
  }
});

test('parseExcelPertemuan melaporkan nama sheet dan nomor baris tepat saat ada kesalahan', () => {
  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(
    wb,
    XLSX.utils.json_to_sheet([
      {
        mapel: 'Pendidikan Pancasila',
        kelas: 12, // salah: harus 7/8/9 (baris 2)
        semester: 1,
        bab: 1,
        pertemuan: 1,
        judul: 'Uji Galat Excel',
        tp: 'TP uji',
      },
    ]),
    'Info',
  );
  XLSX.utils.book_append_sheet(
    wb,
    XLSX.utils.json_to_sheet([
      {id: 's1', urutan: 1, tipe: 'kuis_pg', judul: 'Kuis', isi: ''},
    ]),
    'Slide',
  );
  XLSX.utils.book_append_sheet(
    wb,
    XLSX.utils.json_to_sheet([
      {
        id_slide: 's1',
        soal: 'Soal 1 valid',
        'opsi A': 'Ya',
        'opsi B': 'Tidak',
        kunci: 'A',
        pembahasan: 'Benar',
        detik: 30,
      },
      {
        id_slide: 's1',
        soal: 'Soal 2 kunci salah',
        'opsi A': 'Satu',
        'opsi B': 'Dua',
        kunci: 'Z', // salah di baris 3!
        pembahasan: '', // kosong di baris 3!
        detik: 30,
      },
    ]),
    'PG',
  );

  const bytes = XLSX.write(wb, {type: 'array', bookType: 'xlsx'}) as Uint8Array;
  const hasil = parseExcelPertemuan(bytes);
  assert.equal(hasil.ok, false);
  if (!hasil.ok) {
    assert.ok(
      hasil.galat.some((g) => g.sheet === 'Info' && g.baris === 2),
      'Harus melaporkan kesalahan kelas di Sheet Info baris 2',
    );
    assert.ok(
      hasil.galat.some(
        (g) => g.sheet === 'PG' && g.baris === 3 && g.pesan.includes('kunci'),
      ),
      'Harus melaporkan kesalahan kunci di Sheet PG baris 3',
    );
    assert.ok(
      hasil.galat.some(
        (g) => g.sheet === 'PG' && g.baris === 3 && g.pesan.includes('pembahasan'),
      ),
      'Harus melaporkan pembahasan kosong di Sheet PG baris 3',
    );
  }
});

test('buatTemplateExcel menghasilkan berkas .xlsx resmi yang langsung lolos parseExcelPertemuan', () => {
  const bytes = buatTemplateExcel();
  assert.ok(bytes.byteLength > 1000);

  const hasil = parseExcelPertemuan(bytes);
  assert.equal(hasil.ok, true);
  if (hasil.ok) {
    assert.equal(hasil.pertemuan.judul, 'Norma dalam Kehidupan Bermasyarakat');
    assert.equal(hasil.pertemuan.slide.length, 8);
    assert.ok(hasil.pertemuan.slide.some((s) => s.tipe === 'kuis_pg'));
    assert.ok(hasil.pertemuan.slide.some((s) => s.tipe === 'jodohkan'));
    assert.ok(hasil.pertemuan.slide.some((s) => s.tipe === 'susun_linimasa'));
  }
});

