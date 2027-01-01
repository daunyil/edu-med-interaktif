import assert from 'node:assert/strict';
import test from 'node:test';
import type {PapanSortir} from '../../data/types';
import {
  buatStateSortirAwal,
  DETIK_SORTIR_DEFAULT,
  hitungJumlahTerpilah,
  POIN_BONUS_SEMPURNA_SORTIR,
  POIN_KARTU_SORTIR_BENAR,
  sortirReducer,
} from './sortirEngine';
import {buatDaftarTim} from './teams';

const PAPAN_CONTOH: PapanSortir[] = [
  {
    kategori: ['Sidang I', 'Sidang II'],
    kartu: [
      {teks: 'Rumusan Dasar Negara', kategoriIndeks: 0},
      {teks: 'Lahirnya Istilah Pancasila', kategoriIndeks: 0},
      {teks: 'Rancangan UUD', kategoriIndeks: 1},
      {teks: 'Bentuk Negara Republik', kategoriIndeks: 1},
    ],
  },
  {
    kategori: ['BPUPKI', 'PPKI'],
    kartu: [
      {teks: 'Ketua dr. Radjiman', kategoriIndeks: 0},
      {teks: 'Ketua Ir. Soekarno', kategoriIndeks: 1},
      {teks: 'Disahkan 18 Agustus 1945', kategoriIndeks: 1},
    ],
  },
];

test('Mode Tim menghitung poin kartu + bonus sempurna 0 salah serta mendukung Undo nilai', () => {
  const timAwal = buatDaftarTim(2);
  let state = buatStateSortirAwal(PAPAN_CONTOH, timAwal);
  state = sortirReducer(state, {type: 'MULAI_GAME', tim: timAwal});
  assert.equal(state.mode, 'tim');
  assert.equal(state.fase, 'umumkan');

  state = sortirReducer(state, {type: 'MULAI_MENJAWAB', nowMs: 1000});
  assert.equal(state.fase, 'menjawab');
  assert.equal(state.timerTotalMs, DETIK_SORTIR_DEFAULT * 1000);

  // Taruh semua 4 kartu ke kategori benar tanpa salah
  for (let i = 0; i < PAPAN_CONTOH[0].kartu.length; i++) {
    state = sortirReducer(state, {
      type: 'TARUH_KE_KATEGORI',
      idKartu: i,
      kategoriIndeks: PAPAN_CONTOH[0].kartu[i].kategoriIndeks,
      nowMs: 2000 + i * 500,
    });
  }

  assert.equal(state.fase, 'buka');
  const poinDiharapkan =
    PAPAN_CONTOH[0].kartu.length * POIN_KARTU_SORTIR_BENAR +
    POIN_BONUS_SEMPURNA_SORTIR;
  assert.equal(state.hasilPapan?.totalPoin, poinDiharapkan);
  assert.equal(state.hasilPapan?.bonusSempurna, POIN_BONUS_SEMPURNA_SORTIR);
  assert.equal(state.tim[0].skor, poinDiharapkan);
  assert.ok(state.tim[0].totalWaktuJawabMs > 0);

  // BATALKAN_NILAI mengembalikan skor tim seperti semula
  state = sortirReducer(state, {type: 'BATALKAN_NILAI'});
  assert.equal(state.tim[0].skor, 0);
  assert.equal(state.tim[0].totalWaktuJawabMs, 0);
  assert.equal(state.hasilPapan?.dibatalkan, true);
});

test('Mode Tim menghilangkan bonus sempurna jika pernah salah dan menangani waktu habis + jeda', () => {
  const timAwal = buatDaftarTim(2);
  let state = buatStateSortirAwal(PAPAN_CONTOH, timAwal);
  state = sortirReducer(state, {type: 'MULAI_GAME', tim: timAwal});
  state = sortirReducer(state, {type: 'MULAI_MENJAWAB', nowMs: 1000});

  // 1 percobaan salah pada kartu 0 (seharusnya kategori 0, ditaruh ke 1)
  state = sortirReducer(state, {
    type: 'TARUH_KE_KATEGORI',
    idKartu: 0,
    kategoriIndeks: 1,
    nowMs: 2000,
  });
  assert.equal(state.jumlahSalahPapan, 1);
  assert.equal(state.salahTerakhir?.idKartu, 0);
  assert.equal(hitungJumlahTerpilah(state), 0);

  // 1 kartu benar
  state = sortirReducer(state, {
    type: 'TARUH_KE_KATEGORI',
    idKartu: 0,
    kategoriIndeks: 0,
    nowMs: 3000,
  });
  assert.equal(hitungJumlahTerpilah(state), 1);

  // Jeda & lanjut
  state = sortirReducer(state, {type: 'TOGGLE_JEDA', nowMs: 5000});
  assert.equal(state.jeda, true);
  state = sortirReducer(state, {type: 'TOGGLE_JEDA', nowMs: 8000});
  assert.equal(state.jeda, false);

  // Waktu habis -> masuk fase buka dengan poin parsial tanpa bonus
  state = sortirReducer(state, {type: 'WAKTU_HABIS', nowMs: 100000});
  assert.equal(state.fase, 'buka');
  assert.equal(state.hasilPapan?.waktuHabis, true);
  assert.equal(state.hasilPapan?.bonusSempurna, 0);
  assert.equal(state.hasilPapan?.totalPoin, POIN_KARTU_SORTIR_BENAR);
  assert.equal(state.tim[0].skor, POIN_KARTU_SORTIR_BENAR);
});

test('Mode Latihan Bersama 100% terisolasi dari skor tim, tanpa timer, mendukung Undo & Ulangi Papan', () => {
  const timAwal = buatDaftarTim(2);
  timAwal[0] = {...timAwal[0], skor: 350, streak: 3, streakTerpanjang: 3};
  const snapshotTimAwal = JSON.stringify(timAwal);

  let state = buatStateSortirAwal(PAPAN_CONTOH, timAwal);
  state = sortirReducer(state, {type: 'MULAI_LATIHAN'});

  assert.equal(state.mode, 'latihan');
  assert.equal(state.fase, 'menjawab');
  assert.equal(state.timerMulaiTimestamp, null);
  assert.equal(state.jumlahPapanDimainkan, PAPAN_CONTOH.length);

  // Timer habis dan jeda diabaikan total di mode latihan
  const setelahJeda = sortirReducer(state, {type: 'TOGGLE_JEDA', nowMs: 5000});
  assert.equal(setelahJeda.jeda, false);
  const setelahWaktuHabis = sortirReducer(state, {
    type: 'WAKTU_HABIS',
    nowMs: 999999,
  });
  assert.equal(setelahWaktuHabis.fase, 'menjawab');

  // Pilih dan pilah 2 kartu
  state = sortirReducer(state, {type: 'PILIH_KARTU', idKartu: 0});
  assert.equal(state.kartuTerpilihId, 0);
  state = sortirReducer(state, {
    type: 'TARUH_KE_KATEGORI',
    idKartu: 0,
    kategoriIndeks: 0,
    nowMs: 1000,
  });
  state = sortirReducer(state, {
    type: 'TARUH_KE_KATEGORI',
    idKartu: 1,
    kategoriIndeks: 0,
    nowMs: 1500,
  });
  assert.equal(hitungJumlahTerpilah(state), 2);
  assert.equal(state.riwayatUndoLatihan.length, 2);

  // Undo 1 langkah di Mode Latihan
  state = sortirReducer(state, {type: 'BATALKAN_NILAI'});
  assert.equal(hitungJumlahTerpilah(state), 1);
  assert.equal(state.riwayatUndoLatihan.length, 1);

  // Selesaikan sisa kartu papan 1 -> fase buka
  for (const idKartu of [1, 2, 3]) {
    state = sortirReducer(state, {
      type: 'TARUH_KE_KATEGORI',
      idKartu,
      kategoriIndeks: PAPAN_CONTOH[0].kartu[idKartu].kategoriIndeks,
      nowMs: 2000 + idKartu * 100,
    });
  }
  assert.equal(state.fase, 'buka');
  assert.equal(state.totalBenarLatihan, 4);

  // Undo dari fase buka mengembalikan ke fase menjawab dan mengembalikan totalBenarLatihan sebelum papan selesai (0)
  state = sortirReducer(state, {type: 'BATALKAN_NILAI'});
  assert.equal(state.fase, 'menjawab');
  assert.equal(hitungJumlahTerpilah(state), 3);
  assert.equal(state.totalBenarLatihan, 0);

  // Ulangi Papan mengosongkan papan aktif
  state = sortirReducer(state, {type: 'ULANGI_PAPAN'});
  assert.equal(state.fase, 'menjawab');
  assert.equal(hitungJumlahTerpilah(state), 0);
  assert.equal(state.totalBenarLatihan, 0);

  // Isolasi 100%: state.tim tidak pernah tersentuh
  assert.equal(JSON.stringify(state.tim), snapshotTimAwal);
});
