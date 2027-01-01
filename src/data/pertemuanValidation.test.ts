import assert from 'node:assert/strict';
import test from 'node:test';
import {buatDekBawaanTunggal} from './deckStore';
import {
  buatPertemuanKosong,
  buatSlideDefault,
  duplikatPertemuan,
  filterDaftarPertemuan,
  klasifikasiPertemuan,
  parseTempelTeksKeSlide,
  ubahUrutanSlide,
  validasiPertemuan,
} from './pertemuanValidation';

test('dek bawaan dan pola kosong terklasifikasi tepat menjadi campuran, materi murni, dan arena game', () => {
  const lengkap = buatDekBawaanTunggal();
  const materiMurni = buatPertemuanKosong('materi');
  const arenaGame = buatPertemuanKosong('game');

  assert.equal(klasifikasiPertemuan(lengkap).kategori, 'campuran');
  assert.equal(klasifikasiPertemuan(materiMurni).kategori, 'materi');
  assert.equal(klasifikasiPertemuan(materiMurni).jumlahGame, 0);
  assert.equal(klasifikasiPertemuan(arenaGame).kategori, 'game');
  assert.ok(klasifikasiPertemuan(arenaGame).jumlahGame >= 3);

  assert.equal(validasiPertemuan(lengkap).ok, true);
  assert.equal(validasiPertemuan(materiMurni).ok, true);
  assert.equal(validasiPertemuan(arenaGame).ok, true);
});

test('filterDaftarPertemuan menyaring kategori materi/game/campuran, kelas, bab, mapel, dan pencarian', () => {
  const lengkap = buatDekBawaanTunggal();
  const materiMurni = buatPertemuanKosong('materi');
  const arenaGame = {...buatPertemuanKosong('game'), id: 'ppkn-7-b1-p2-game'};
  const ekstra = {
    ...buatPertemuanKosong('materi'),
    mapel: 'IPA',
    kelas: 8 as const,
    bab: 3,
    judul: 'Sistem Pencernaan Manusia',
  };
  const daftar = [lengkap, materiMurni, arenaGame, ekstra];

  const hanyaMateri = filterDaftarPertemuan(daftar, {
    mapel: '',
    kelas: '',
    bab: '',
    kategori: 'materi',
    cari: '',
  });
  assert.equal(hanyaMateri.length, 2);

  const hanyaGame = filterDaftarPertemuan(daftar, {
    mapel: '',
    kelas: '',
    bab: '',
    kategori: 'game',
    cari: '',
  });
  assert.equal(hanyaGame.length, 1);
  assert.equal(hanyaGame[0].id, 'ppkn-7-b1-p2-game');

  const cariIpa = filterDaftarPertemuan(daftar, {
    mapel: 'IPA',
    kelas: '8',
    bab: '3',
    kategori: 'semua',
    cari: 'pencernaan',
  });
  assert.equal(cariIpa.length, 1);
  assert.equal(cariIpa[0].judul, 'Sistem Pencernaan Manusia');
});

test('ubahUrutanSlide menukar posisi blok presentasi dan game secara bebas tanpa mutasi array asal', () => {
  const awal = [
    buatSlideDefault('judul'),
    buatSlideDefault('materi'),
    buatSlideDefault('kuis_pg'),
    buatSlideDefault('kesimpulan'),
  ];
  const setelah = ubahUrutanSlide(awal, 2, 1);

  assert.equal(awal[1].tipe, 'materi');
  assert.equal(setelah[1].tipe, 'kuis_pg');
  assert.equal(setelah[2].tipe, 'materi');
});

test('parseTempelTeksKeSlide memecah paragraf menjadi slide materi siap pakai', () => {
  const teks = `Pembentukan BPUPKI
BPUPKI dibentuk pada 29 April 1945 dan diketuai dr. Radjiman.

Sidang Pertama
Berlangsung 29 Mei sampai 1 Juni 1945 membahas dasar negara.

Satu baris singkat saja tanpa judul eksplisit.`;

  const hasil = parseTempelTeksKeSlide(teks);
  assert.equal(hasil.length, 3);
  assert.equal(hasil[0].tipe, 'materi');
  assert.equal(hasil[0].judul, 'Pembentukan BPUPKI');
  assert.equal(hasil[1].judul, 'Sidang Pertama');
  assert.equal(hasil[2].judul, 'Materi Bagian 3');
});

test('validasiPertemuan menolak data rusak dengan lokasi galat jelas dan duplikat menghasilkan ID baru', () => {
  const valid = buatPertemuanKosong('campuran');
  assert.equal(validasiPertemuan(valid).ok, true);

  const salinan = duplikatPertemuan(valid);
  assert.notEqual(salinan.id, valid.id);
  assert.ok(salinan.judul.includes('(Salinan)'));

  const rusak = {
    ...valid,
    judul: '   ',
    tp: '',
    slide: [
      {
        id: 's1',
        tipe: 'kuis_pg',
        judul: 'Kuis Rusak',
        soal: [
          {
            teks: 'Soal tanpa pembahasan',
            opsi: ['A', 'B'],
            kunci: 3,
            pembahasan: '',
          },
        ],
      },
    ],
  };

  const cek = validasiPertemuan(rusak);
  assert.equal(cek.ok, false);
  if (!cek.ok) {
    assert.ok(cek.galat.some((g) => g.lokasi.includes('judul')));
    assert.ok(cek.galat.some((g) => g.lokasi.includes('tp')));
    assert.ok(cek.galat.some((g) => g.pesan.includes('kunci')));
    assert.ok(cek.galat.some((g) => g.pesan.includes('Pembahasan')));
  }
});

test('slide default hotspot & sortir_kategori lolos validasi, dan dek bpupki memiliki hotspot perjalanan + kesimpulan sebelum podium', () => {
  const hotspot = buatSlideDefault('hotspot');
  const sortir = buatSlideDefault('sortir_kategori');

  const dekBaru = {
    ...buatPertemuanKosong('materi'),
    slide: [buatSlideDefault('judul'), hotspot, sortir, buatSlideDefault('kesimpulan')],
  };
  assert.equal(validasiPertemuan(dekBaru).ok, true);
  assert.equal(klasifikasiPertemuan(dekBaru).kategori, 'campuran');
  assert.equal(klasifikasiPertemuan(dekBaru).jumlahGame, 1);

  // Cek validasi gagal untuk hotspot/sortir rusak
  const dekRusak = {
    ...buatPertemuanKosong('materi'),
    slide: [
      {
        id: 'h-rusak',
        tipe: 'hotspot',
        judul: 'Hotspot Rusak',
        mode: 'perjalanan',
        ikonPengelana: 'kereta_tidak_ada',
        gambar: {data: '', alt: ''},
        titik: [{id: 't1', label: 'Hanya 1', keterangan: 'Kurang titik', x: 150, y: -5}],
      },
      {
        id: 's-rusak',
        tipe: 'sortir_kategori',
        judul: 'Sortir Rusak',
        papan: [
          {
            kategori: ['Hanya 1 Kategori'],
            kartu: [{teks: 'Kartu A', kategoriIndeks: 5}],
          },
        ],
      },
    ],
  };
  const hasilRusak = validasiPertemuan(dekRusak);
  assert.equal(hasilRusak.ok, false);
  if (!hasilRusak.ok) {
    assert.ok(hasilRusak.galat.some((g) => g.pesan.includes('Ikon penjelajah')));
    assert.ok(hasilRusak.galat.some((g) => g.pesan.includes('titik pin')));
    assert.ok(hasilRusak.galat.some((g) => g.pesan.includes('nama kategori')));
    assert.ok(hasilRusak.galat.some((g) => g.pesan.includes('3 sampai 9 kartu')));
  }

  // Cek dek bawaan bpupki.json: mengandung hotspot perjalanan & kesimpulan sebelum podium
  const bpupki = buatDekBawaanTunggal();
  assert.equal(validasiPertemuan(bpupki).ok, true);
  const indeksHotspot = bpupki.slide.findIndex(
    (s) => s.tipe === 'hotspot' && s.mode === 'perjalanan',
  );
  const indeksKesimpulan = bpupki.slide.findIndex((s) => s.tipe === 'kesimpulan');
  const indeksPodium = bpupki.slide.findIndex((s) => s.tipe === 'podium');
  const indeksLinimasaGame = bpupki.slide.findIndex(
    (s) => s.tipe === 'susun_linimasa',
  );

  assert.ok(indeksHotspot > 0);
  assert.ok(indeksKesimpulan > indeksLinimasaGame);
  assert.equal(indeksKesimpulan, indeksPodium - 1);
});

