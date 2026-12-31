import assert from 'node:assert/strict';
import test from 'node:test';
import type {Peristiwa} from '../../data/types';
import {
  DETIK_LINIMASA_DEFAULT,
  buatStateSusunLinimasaAwal,
  hitungSisaWaktuLinimasaMs,
  susunLinimasaReducer,
} from './susunLinimasaEngine';
import {buatDaftarTim} from './teams';

const DUA_PAPAN_LINIMASA: Peristiwa[][] = [
  [
    {urutan: 1, label: '29 April', keterangan: 'BPUPKI dibentuk'},
    {urutan: 2, label: '29 Mei', keterangan: 'Sidang pertama'},
    {urutan: 3, label: '22 Juni', keterangan: 'Piagam Jakarta'},
    {urutan: 4, label: '10 Juli', keterangan: 'Sidang kedua'},
  ],
  [
    {urutan: 1, label: '1 Juni', keterangan: 'Pidato Soekarno'},
    {urutan: 2, label: '22 Juni', keterangan: 'Piagam Jakarta'},
    {urutan: 3, label: '7 Agustus', keterangan: 'PPKI dibentuk'},
    {urutan: 4, label: '18 Agustus', keterangan: 'UUD disahkan'},
  ],
];

test('Susun Linimasa menolak mulai jika papan < jumlah tim, dan mengacak kartu bank di awal ronde', () => {
  const tigaTim = buatDaftarTim(3);
  let sKurang = buatStateSusunLinimasaAwal(DUA_PAPAN_LINIMASA, tigaTim);
  sKurang = susunLinimasaReducer(sKurang, {type: 'MULAI_GAME', tim: tigaTim});
  assert.equal(sKurang.fase, 'siap');

  const duaTim = buatDaftarTim(2);
  let s = buatStateSusunLinimasaAwal(DUA_PAPAN_LINIMASA, duaTim);
  s = susunLinimasaReducer(s, {type: 'MULAI_GAME', tim: duaTim});
  assert.equal(s.fase, 'umumkan');
  assert.equal(s.jumlahPapanDimainkan, 2);

  s = susunLinimasaReducer(s, {type: 'MULAI_MENJAWAB', nowMs: 1000, rng: () => 0.999999});
  assert.equal(s.timerTotalMs, DETIK_LINIMASA_DEFAULT * 1000);
  // Meskipun rng cenderung urut, guard anti-identitas memastikan bank tetap teracak
  assert.notDeepEqual(s.urutanBank, [0, 1, 2, 3]);
  assert.deepEqual(s.slot, [null, null, null, null]);
});

test('Siswa dapat menempatkan, menukar, dan melepas kartu lalu Kunci Jawaban memberi +20 per benar +50 jika semua benar', () => {
  const tim = buatDaftarTim(2).map((t) => ({...t, skor: 50, streak: 2, streakTerpanjang: 2}));
  let s = buatStateSusunLinimasaAwal(DUA_PAPAN_LINIMASA, tim);
  s = susunLinimasaReducer(s, {type: 'MULAI_GAME', tim});
  s = susunLinimasaReducer(s, {type: 'MULAI_MENJAWAB', nowMs: 0});

  // Ketuk kartu 1 di bank lalu ketuk slot 0 (sengaja terbalik dulu)
  s = susunLinimasaReducer(s, {type: 'PILIH_KARTU_BANK', kartuId: 1});
  s = susunLinimasaReducer(s, {type: 'PILIH_SLOT', indeksSlot: 0});
  assert.equal(s.slot[0], 1);

  // Ketuk kartu 0 di bank lalu ketuk slot 1
  s = susunLinimasaReducer(s, {type: 'PILIH_KARTU_BANK', kartuId: 0});
  s = susunLinimasaReducer(s, {type: 'PILIH_SLOT', indeksSlot: 1});
  assert.equal(s.slot[1], 0);

  // Tukar slot 0 dan slot 1 lewat ketuk-lalu-ketuk
  s = susunLinimasaReducer(s, {type: 'PILIH_SLOT', indeksSlot: 0});
  s = susunLinimasaReducer(s, {type: 'PILIH_SLOT', indeksSlot: 1});
  assert.equal(s.slot[0], 0);
  assert.equal(s.slot[1], 1);

  // Lepas slot 1 (ketuk 2x) lalu pasang kembali lewat seret (TEMPATKAN_KE_SLOT)
  s = susunLinimasaReducer(s, {type: 'PILIH_SLOT', indeksSlot: 1});
  s = susunLinimasaReducer(s, {type: 'PILIH_SLOT', indeksSlot: 1});
  assert.equal(s.slot[1], null);
  assert.ok(s.urutanBank.includes(1));

  s = susunLinimasaReducer(s, {type: 'TEMPATKAN_KE_SLOT', kartuId: 1, indeksSlot: 1});
  s = susunLinimasaReducer(s, {type: 'TEMPATKAN_KE_SLOT', kartuId: 2, indeksSlot: 2});
  s = susunLinimasaReducer(s, {type: 'TEMPATKAN_KE_SLOT', kartuId: 3, indeksSlot: 3});
  assert.deepEqual(s.slot, [0, 1, 2, 3]);
  assert.equal(s.urutanBank.length, 0);

  // Kunci Jawaban -> 4*20 + 50 = 130 poin, streak tetap 2
  s = susunLinimasaReducer(s, {type: 'KUNCI_JAWABAN', nowMs: 12_000});
  assert.equal(s.fase, 'buka');
  assert.equal(s.hasilPapan?.semuaBenar, true);
  assert.equal(s.hasilPapan?.poinKartu, 80);
  assert.equal(s.hasilPapan?.bonusSempurna, 50);
  assert.equal(s.hasilPapan?.totalPoin, 130);
  assert.equal(s.tim[0].skor, 180);
  assert.equal(s.tim[0].streak, 2);
});

test('Waktu habis memeriksa susunan saat itu otomatis (kartu belum ditempatkan = 0), Jeda hentikan timer, dan Undo kembalikan skor', () => {
  const tim = buatDaftarTim(2);
  let s = buatStateSusunLinimasaAwal(DUA_PAPAN_LINIMASA, tim);
  s = susunLinimasaReducer(s, {type: 'MULAI_GAME', tim});
  s = susunLinimasaReducer(s, {type: 'MULAI_MENJAWAB', nowMs: 1000});

  // Jeda setelah 20 dtk -> sisa 70 dtk
  s = susunLinimasaReducer(s, {type: 'TOGGLE_JEDA', nowMs: 21_000});
  assert.equal(hitungSisaWaktuLinimasaMs(s, 60_000), 70_000);
  s = susunLinimasaReducer(s, {type: 'TOGGLE_JEDA', nowMs: 60_000});

  // Tempatkan 2 kartu benar (slot 0 & slot 2), 1 kartu salah (kartu 3 di slot 1), slot 3 kosong
  s = susunLinimasaReducer(s, {type: 'TEMPATKAN_KE_SLOT', kartuId: 0, indeksSlot: 0});
  s = susunLinimasaReducer(s, {type: 'TEMPATKAN_KE_SLOT', kartuId: 3, indeksSlot: 1});
  s = susunLinimasaReducer(s, {type: 'TEMPATKAN_KE_SLOT', kartuId: 2, indeksSlot: 2});

  // Waktu habis -> 2 benar = 40 poin, tanpa bonus 50, slot kosong bernilai 0
  s = susunLinimasaReducer(s, {type: 'WAKTU_HABIS', nowMs: 130_000});
  assert.equal(s.fase, 'buka');
  assert.equal(s.hasilPapan?.waktuHabis, true);
  assert.equal(s.hasilPapan?.jumlahBenar, 2);
  assert.equal(s.hasilPapan?.bonusSempurna, 0);
  assert.equal(s.hasilPapan?.totalPoin, 40);
  assert.equal(s.hasilPapan?.hasilSlot[3].kartu, null);
  assert.equal(s.hasilPapan?.hasilSlot[3].poin, 0);
  assert.equal(s.hasilPapan?.hasilSlot[1].benar, false);
  assert.equal(s.hasilPapan?.hasilSlot[1].urutanBenar, 4);
  assert.equal(s.tim[0].skor, 40);

  // Undo membatalkan nilai papan terakhir
  s = susunLinimasaReducer(s, {type: 'BATALKAN_NILAI'});
  assert.equal(s.tim[0].skor, 0);
  assert.equal(s.hasilPapan?.dibatalkan, true);
  assert.equal(s.pesanUndo, 'Dibatalkan: Susun Linimasa Tim Garuda +40');

  // Lanjut ke papan 2 lalu selesai
  s = susunLinimasaReducer(s, {type: 'PAPAN_BERIKUTNYA'});
  assert.equal(s.fase, 'umumkan');
  assert.equal(s.timAktifIndeks, 1);
  s = susunLinimasaReducer(s, {type: 'MULAI_MENJAWAB', nowMs: 140_000});
  s = susunLinimasaReducer(s, {type: 'KUNCI_JAWABAN', nowMs: 150_000});
  s = susunLinimasaReducer(s, {type: 'PAPAN_BERIKUTNYA'});
  assert.equal(s.fase, 'selesai');
});

test('Susun Linimasa Mode Latihan Bersama: tanpa tim/timer, kunci jawaban buka tanggal & undo/ulangi bekerja, skor tim sesi tidak berubah', () => {
  const timKompetisi = buatDaftarTim(4).map((t, idx) => ({
    ...t,
    skor: (idx + 1) * 120,
    streak: idx === 0 ? 4 : 0,
    streakTerpanjang: idx === 0 ? 4 : 2,
    rebutBerhasil: idx === 2 ? 1 : 0,
    totalWaktuJawabMs: 6500,
    peringkatTerendah: idx + 1,
  }));
  const snapshotTimAwal = structuredClone(timKompetisi);

  let s = buatStateSusunLinimasaAwal(DUA_PAPAN_LINIMASA, timKompetisi);
  // Bisa langsung mulai latihan meski 4 tim > 2 papan
  s = susunLinimasaReducer(s, {type: 'MULAI_LATIHAN', rng: () => 0.4});
  assert.equal(s.mode, 'latihan');
  assert.equal(s.fase, 'menjawab');
  assert.equal(s.jumlahPapanDimainkan, 2);
  assert.equal(s.timerMulaiTimestamp, null);

  // Jeda & Waktu Habis diabaikan
  assert.equal(susunLinimasaReducer(s, {type: 'TOGGLE_JEDA', nowMs: 2000}), s);
  assert.equal(susunLinimasaReducer(s, {type: 'WAKTU_HABIS', nowMs: 99999}), s);

  // Tempatkan 1 kartu lalu Undo
  s = susunLinimasaReducer(s, {type: 'TEMPATKAN_KE_SLOT', kartuId: 0, indeksSlot: 0});
  assert.equal(s.slot[0], 0);
  s = susunLinimasaReducer(s, {type: 'BATALKAN_NILAI'});
  assert.equal(s.slot[0], null);
  assert.ok(s.pesanUndo?.startsWith('Dibatalkan:'));

  // Tempatkan semua 4 kartu tepat & Kunci Jawaban
  for (let i = 0; i < 4; i += 1) {
    s = susunLinimasaReducer(s, {type: 'TEMPATKAN_KE_SLOT', kartuId: i, indeksSlot: i});
  }
  s = susunLinimasaReducer(s, {type: 'KUNCI_JAWABAN', nowMs: 5000});
  assert.equal(s.fase, 'buka');
  assert.equal(s.hasilPapan?.semuaBenar, true);
  assert.equal(s.hasilPapan?.totalPoin, 0);
  assert.equal(s.hasilPapan?.hasilSlot[0].kartu?.label, '29 April');
  assert.equal(s.totalBenarLatihan, 4);

  // Batal setelah Kunci Jawaban membuka kembali papan untuk diperbaiki
  s = susunLinimasaReducer(s, {type: 'BATALKAN_NILAI'});
  assert.equal(s.fase, 'menjawab');
  assert.equal(s.totalBenarLatihan, 0);

  // Kunci lagi, lalu Ulangi Papan -> bersih total
  s = susunLinimasaReducer(s, {type: 'KUNCI_JAWABAN', nowMs: 6000});
  s = susunLinimasaReducer(s, {type: 'ULANGI_PAPAN', rng: () => 0.2});
  assert.equal(s.fase, 'menjawab');
  assert.deepEqual(s.slot, [null, null, null, null]);
  assert.equal(s.totalBenarLatihan, 0);

  // Selesaikan papan 1 (4 benar) & papan 2 (2 benar) -> selesai
  for (let i = 0; i < 4; i += 1) {
    s = susunLinimasaReducer(s, {type: 'TEMPATKAN_KE_SLOT', kartuId: i, indeksSlot: i});
  }
  s = susunLinimasaReducer(s, {type: 'KUNCI_JAWABAN', nowMs: 7000});
  s = susunLinimasaReducer(s, {type: 'PAPAN_BERIKUTNYA', rng: () => 0.3});
  assert.equal(s.fase, 'menjawab');
  assert.equal(s.indeksPapan, 1);

  s = susunLinimasaReducer(s, {type: 'TEMPATKAN_KE_SLOT', kartuId: 0, indeksSlot: 0});
  s = susunLinimasaReducer(s, {type: 'TEMPATKAN_KE_SLOT', kartuId: 1, indeksSlot: 1});
  s = susunLinimasaReducer(s, {type: 'KUNCI_JAWABAN', nowMs: 8000});
  s = susunLinimasaReducer(s, {type: 'PAPAN_BERIKUTNYA'});
  assert.equal(s.fase, 'selesai');
  assert.equal(s.totalBenarLatihan, 6);
  assert.equal(s.totalKartuLatihan, 8);

  // Isolasi skor tim sesi 100% tidak berubah
  assert.deepEqual(s.tim, snapshotTimAwal);
});

