import assert from 'node:assert/strict';
import test from 'node:test';
import {
  DETIK_JODOHKAN_DEFAULT,
  buatStateJodohkanAwal,
  hitungSisaWaktuJodohkanMs,
  hitungSkorTampilJodohkan,
  jodohkanReducer,
  type PasanganJodoh,
} from './jodohkanEngine';
import {buatDaftarTim} from './teams';

const DUA_PAPAN: PasanganJodoh[][] = [
  [
    {kiri: 'Radjiman', kanan: 'Ketua BPUPKI'},
    {kiri: 'Soekarno', kanan: 'Ketua Panitia Sembilan'},
    {kiri: 'Soepomo', kanan: 'Pidato 31 Mei'},
  ],
  [
    {kiri: '22 Juni', kanan: 'Piagam Jakarta'},
    {kiri: 'Sidang pertama', kanan: 'Dasar negara'},
    {kiri: 'Sidang kedua', kanan: 'Rancangan UUD'},
  ],
];

const TIGA_PAPAN: PasanganJodoh[][] = [
  ...DUA_PAPAN,
  [
    {kiri: '1 Juni', kanan: 'Nama Pancasila'},
    {kiri: '18 Agustus', kanan: 'UUD disahkan'},
    {kiri: '7 Agustus', kanan: 'PPKI dibentuk'},
  ],
];

test('Jodohkan hanya bisa dimulai jika jumlah papan >= jumlah tim dan papan berlebih tidak dimainkan', () => {
  const tigaTim = buatDaftarTim(3);
  let sKurang = buatStateJodohkanAwal(DUA_PAPAN, tigaTim);
  sKurang = jodohkanReducer(sKurang, {type: 'MULAI_GAME', tim: tigaTim});
  assert.equal(sKurang.fase, 'siap');
  assert.equal(sKurang.jumlahPapanDimainkan, 0);

  const duaTim = buatDaftarTim(2);
  let sLebih = buatStateJodohkanAwal(TIGA_PAPAN, duaTim);
  sLebih = jodohkanReducer(sLebih, {type: 'MULAI_GAME', tim: duaTim});
  assert.equal(sLebih.fase, 'umumkan');
  assert.equal(sLebih.jumlahPapanDimainkan, 2);
  assert.equal(sLebih.jumlahPapanSisa, 1);
});

test('Papan sempurna tanpa salah memberi 20 per pasangan + bonus 50 dan tidak mengubah streak', () => {
  const tim = buatDaftarTim(2).map((t, i) => ({
    ...t,
    skor: i === 0 ? 100 : 50,
    streak: i === 0 ? 2 : 1,
    streakTerpanjang: 2,
  }));

  let s = buatStateJodohkanAwal(DUA_PAPAN, tim);
  s = jodohkanReducer(s, {type: 'MULAI_GAME', tim});
  s = jodohkanReducer(s, {type: 'MULAI_MENJAWAB', nowMs: 1000, rng: () => 0});

  assert.equal(s.timerTotalMs, DETIK_JODOHKAN_DEFAULT * 1000);
  // Pastikan kolom kanan teracak (bukan urutan 0,1,2)
  assert.notDeepEqual(
    s.kartuKanan.map((k) => k.idPasangan),
    [0, 1, 2],
  );

  // Ketuk kolom kiri lalu pindah ke kartu lain di kolom kiri -> hanya pindah pilihan, bukan salah
  s = jodohkanReducer(s, {
    type: 'PILIH_KARTU',
    kolom: 'kiri',
    idPasangan: 0,
    nowMs: 2000,
  });
  s = jodohkanReducer(s, {
    type: 'PILIH_KARTU',
    kolom: 'kiri',
    idPasangan: 1,
    nowMs: 3000,
  });
  assert.equal(s.jumlahSalahPapan, 0);
  assert.deepEqual(s.pilihanAktif, {kolom: 'kiri', idPasangan: 1});

  // Jodohkan pasangan 1 benar -> terkunci (+20 tampil)
  s = jodohkanReducer(s, {
    type: 'PILIH_KARTU',
    kolom: 'kanan',
    idPasangan: 1,
    nowMs: 4000,
  });
  assert.deepEqual(s.pasanganTerkunci, [1]);
  assert.equal(hitungSkorTampilJodohkan(s), 120);

  // Jodohkan pasangan 0 lewat seret (COBA_PASANGKAN)
  s = jodohkanReducer(s, {
    type: 'COBA_PASANGKAN',
    idKiri: 0,
    idKanan: 0,
    nowMs: 6000,
  });
  assert.deepEqual(s.pasanganTerkunci, [1, 0]);
  assert.equal(hitungSkorTampilJodohkan(s), 140);

  // Jodohkan pasangan 2 -> papan tuntas sempurna: 60 + 50 = 110
  s = jodohkanReducer(s, {
    type: 'COBA_PASANGKAN',
    idKiri: 2,
    idKanan: 2,
    nowMs: 11_000,
  });
  assert.equal(s.fase, 'buka');
  assert.equal(s.hasilPapan?.poinPasangan, 60);
  assert.equal(s.hasilPapan?.bonusSempurna, 50);
  assert.equal(s.hasilPapan?.totalPoin, 110);
  assert.equal(s.tim[0].skor, 210);
  assert.equal(s.tim[0].streak, 2); // streak tidak berubah
});

test('Pasangan salah mencatat salah tanpa poin minus, menghilangkan bonus sempurna, dan tidak memadamkan streak', () => {
  const tim = buatDaftarTim(2).map((t) => ({...t, streak: 3, streakTerpanjang: 3}));
  let s = buatStateJodohkanAwal(DUA_PAPAN, tim);
  s = jodohkanReducer(s, {type: 'MULAI_GAME', tim});
  s = jodohkanReducer(s, {type: 'MULAI_MENJAWAB', nowMs: 0});

  // Coba pasangan salah
  s = jodohkanReducer(s, {
    type: 'COBA_PASANGKAN',
    idKiri: 0,
    idKanan: 2,
    nowMs: 2000,
  });
  assert.equal(s.jumlahSalahPapan, 1);
  assert.deepEqual(s.salahTerakhir, {idKiri: 0, idKanan: 2, nonce: 1});
  assert.equal(s.tim[0].skor, 0);
  assert.equal(s.tim[0].streak, 3); // streak tetap

  s = jodohkanReducer(s, {type: 'BERSIHKAN_SALAH'});
  assert.equal(s.salahTerakhir, null);

  // Selesaikan semua 3 pasangan -> hanya 60 poin (tanpa bonus 50)
  s = jodohkanReducer(s, {type: 'COBA_PASANGKAN', idKiri: 0, idKanan: 0, nowMs: 4000});
  s = jodohkanReducer(s, {type: 'COBA_PASANGKAN', idKiri: 1, idKanan: 1, nowMs: 5000});
  s = jodohkanReducer(s, {type: 'COBA_PASANGKAN', idKiri: 2, idKanan: 2, nowMs: 6000});

  assert.equal(s.fase, 'buka');
  assert.equal(s.hasilPapan?.poinPasangan, 60);
  assert.equal(s.hasilPapan?.bonusSempurna, 0);
  assert.equal(s.hasilPapan?.totalPoin, 60);
  assert.equal(s.tim[0].skor, 60);
  assert.equal(s.tim[0].streak, 3);
});

test('Timer 90 detik berhenti saat jeda, waktu habis tetap menghitung pasangan terkunci, dan Undo membatalkan papan terakhir', () => {
  const tim = buatDaftarTim(2);
  let s = buatStateJodohkanAwal(DUA_PAPAN, tim);
  s = jodohkanReducer(s, {type: 'MULAI_GAME', tim});
  s = jodohkanReducer(s, {type: 'MULAI_MENJAWAB', nowMs: 1000});

  // Jeda setelah 10 detik -> sisa 80 detik tetap selama jeda
  s = jodohkanReducer(s, {type: 'TOGGLE_JEDA', nowMs: 11_000});
  assert.equal(s.jeda, true);
  assert.equal(hitungSisaWaktuJodohkanMs(s, 50_000), 80_000);
  // Sentuhan saat jeda diabaikan
  assert.strictEqual(
    jodohkanReducer(s, {type: 'COBA_PASANGKAN', idKiri: 0, idKanan: 0, nowMs: 50_000}),
    s,
  );

  // Lanjut dari jeda, kunci 2 pasangan lalu waktu habis -> 40 poin
  s = jodohkanReducer(s, {type: 'TOGGLE_JEDA', nowMs: 50_000});
  s = jodohkanReducer(s, {type: 'COBA_PASANGKAN', idKiri: 0, idKanan: 0, nowMs: 55_000});
  s = jodohkanReducer(s, {type: 'COBA_PASANGKAN', idKiri: 1, idKanan: 1, nowMs: 60_000});
  s = jodohkanReducer(s, {type: 'WAKTU_HABIS', nowMs: 130_000});

  assert.equal(s.fase, 'buka');
  assert.equal(s.hasilPapan?.waktuHabis, true);
  assert.equal(s.hasilPapan?.totalPoin, 40);
  assert.equal(s.tim[0].skor, 40);

  // Undo 1 langkah mengembalikan skor tim 0 ke 0 & tandai dibatalkan
  s = jodohkanReducer(s, {type: 'BATALKAN_NILAI'});
  assert.equal(s.tim[0].skor, 0);
  assert.equal(s.hasilPapan?.dibatalkan, true);
  assert.equal(s.pesanUndo, 'Dibatalkan: Jodohkan Tim Garuda +40');
});
