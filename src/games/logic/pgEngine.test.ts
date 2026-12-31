import assert from 'node:assert/strict';
import test from 'node:test';
import type {Soal} from '../../data/types';
import {
  buatStatePgAwal,
  hitungBonusKecepatan,
  hitungBonusStreak,
  hitungSisaWaktuMs,
  pgReducer,
} from './pgEngine';

const SOAL_4_OPSI: Soal[] = [
  {
    teks: 'Soal 1?',
    opsi: ['A', 'B', 'C', 'D'],
    kunci: 1,
    pembahasan: 'B benar.',
    detik: 30,
  },
  {
    teks: 'Soal 2?',
    opsi: ['A', 'B', 'C', 'D'],
    kunci: 0,
    pembahasan: 'A benar.',
    detik: 30,
  },
  {
    teks: 'Soal 3?',
    opsi: ['A', 'B', 'C', 'D'],
    kunci: 2,
    pembahasan: 'C benar.',
    detik: 30,
  },
  {
    teks: 'Soal 4?',
    opsi: ['A', 'B', 'C', 'D'],
    kunci: 3,
    pembahasan: 'D benar.',
    detik: 30,
  },
  {
    teks: 'Soal 5?',
    opsi: ['A', 'B', 'C', 'D'],
    kunci: 1,
    pembahasan: 'B benar.',
    detik: 30,
  },
  {
    teks: 'Soal 6?',
    opsi: ['A', 'B', 'C', 'D'],
    kunci: 2,
    pembahasan: 'C benar.',
    detik: 30,
  },
];

const SOAL_2_OPSI: Soal[] = [
  {
    teks: 'Benar atau salah?',
    opsi: ['Benar', 'Salah'],
    kunci: 0,
    pembahasan: 'Benar.',
  },
  {
    teks: 'Ya atau tidak?',
    opsi: ['Ya', 'Tidak'],
    kunci: 1,
    pembahasan: 'Tidak.',
  },
];

// RNG deterministik yang mempertahankan urutan [0,1,...] (j === i setiap iterasi)
const RNG_URUT = () => 0.999999;

test('bonus kecepatan dan streak persis mengikuti rumus SPEC.md', () => {
  assert.equal(hitungBonusKecepatan(30_000, 30_000), 50);
  assert.equal(hitungBonusKecepatan(15_000, 30_000), 25);
  assert.equal(hitungBonusKecepatan(10_000, 30_000), 17); // round(16.666)
  assert.equal(hitungBonusKecepatan(0, 30_000), 0);

  assert.equal(hitungBonusStreak(1), 0);
  assert.equal(hitungBonusStreak(2), 20);
  assert.equal(hitungBonusStreak(3), 50);
  assert.equal(hitungBonusStreak(5), 50);
});

test('giliran utama benar memberi 100 + bonus kecepatan + streak 2 (+20) dan streak 3 (+50 api)', () => {
  let s = buatStatePgAwal(SOAL_4_OPSI);
  s = pgReducer(s, {type: 'MULAI_GAME', jumlahTim: 2, rng: RNG_URUT});
  assert.equal(s.fase, 'umumkan');
  assert.equal(s.jumlahSoalDimainkan, 6);

  // Giliran 1 Tim 0 (soal 0): jawab benar sisa 15 dtk -> 100 + 25 + 0 = 125, streak 1
  s = pgReducer(s, {type: 'MULAI_MENJAWAB', nowMs: 1000});
  s = pgReducer(s, {type: 'PILIH_OPSI', indeksOpsi: 1, nowMs: 16_000});
  assert.equal(s.fase, 'terkunci');
  s = pgReducer(s, {type: 'BUKA_HASIL', nowMs: 16_500});
  assert.equal(s.fase, 'buka');
  assert.equal(s.tim[0].skor, 125);
  assert.equal(s.tim[0].streak, 1);
  assert.equal(s.hasilSoal?.totalPoin, 125);
  assert.equal(s.hasilSoal?.apiBaruNyala, false);

  // Soal 1 giliran Tim 1 (jawab benar sisa 0 -> 100)
  s = pgReducer(s, {type: 'SOAL_BERIKUTNYA'});
  assert.equal(s.timAktifIndeks, 1);
  s = pgReducer(s, {type: 'MULAI_MENJAWAB', nowMs: 20_000});
  s = pgReducer(s, {type: 'PILIH_OPSI', indeksOpsi: 0, nowMs: 50_000});
  s = pgReducer(s, {type: 'BUKA_HASIL', nowMs: 50_500});
  assert.equal(s.tim[1].skor, 100);

  // Soal 2 giliran Tim 0 (streak 2): sisa 30 dtk -> 100 + 50 + 20 = 170
  s = pgReducer(s, {type: 'SOAL_BERIKUTNYA'});
  assert.equal(s.timAktifIndeks, 0);
  s = pgReducer(s, {type: 'MULAI_MENJAWAB', nowMs: 60_000});
  s = pgReducer(s, {type: 'PILIH_OPSI', indeksOpsi: 2, nowMs: 60_000});
  s = pgReducer(s, {type: 'BUKA_HASIL', nowMs: 60_500});
  assert.equal(s.tim[0].streak, 2);
  assert.equal(s.hasilSoal?.bonusStreak, 20);
  assert.equal(s.tim[0].skor, 125 + 170);

  // Soal 3 giliran Tim 1 (benar)
  s = pgReducer(s, {type: 'SOAL_BERIKUTNYA'});
  s = pgReducer(s, {type: 'MULAI_MENJAWAB', nowMs: 70_000});
  s = pgReducer(s, {type: 'PILIH_OPSI', indeksOpsi: 3, nowMs: 100_000});
  s = pgReducer(s, {type: 'BUKA_HASIL', nowMs: 100_500});

  // Soal 4 giliran Tim 0 (streak 3): sisa 0 -> 100 + 0 + 50 = 150, api menyala
  s = pgReducer(s, {type: 'SOAL_BERIKUTNYA'});
  s = pgReducer(s, {type: 'MULAI_MENJAWAB', nowMs: 110_000});
  s = pgReducer(s, {type: 'PILIH_OPSI', indeksOpsi: 1, nowMs: 140_000});
  s = pgReducer(s, {type: 'BUKA_HASIL', nowMs: 140_500});
  assert.equal(s.tim[0].streak, 3);
  assert.equal(s.tim[0].streakTerpanjang, 3);
  assert.equal(s.hasilSoal?.bonusStreak, 50);
  assert.equal(s.hasilSoal?.apiBaruNyala, true);
  assert.equal(s.tim[0].skor, 125 + 170 + 150);
});

test('salah di giliran utama memadamkan streak, membuka fase rebut 10 dtk, mematikan opsi salah, dan rebut berhasil +50 tanpa ubah streak', () => {
  let s = buatStatePgAwal(SOAL_4_OPSI);
  s = pgReducer(s, {type: 'MULAI_GAME', jumlahTim: 2, rng: RNG_URUT});

  // Buat Tim 0 punya streak 1 dulu
  s = pgReducer(s, {type: 'MULAI_MENJAWAB', nowMs: 0});
  s = pgReducer(s, {type: 'PILIH_OPSI', indeksOpsi: 1, nowMs: 30_000});
  s = pgReducer(s, {type: 'BUKA_HASIL', nowMs: 30_500});
  assert.equal(s.tim[0].streak, 1);

  // Tim 1 jawab benar (streak 1)
  s = pgReducer(s, {type: 'SOAL_BERIKUTNYA'});
  s = pgReducer(s, {type: 'MULAI_MENJAWAB', nowMs: 40_000});
  s = pgReducer(s, {type: 'PILIH_OPSI', indeksOpsi: 0, nowMs: 70_000});
  s = pgReducer(s, {type: 'BUKA_HASIL', nowMs: 70_500});
  assert.equal(s.tim[1].streak, 1);

  // Soal 2 (kunci: 2): Tim 0 pilih opsi salah (0) -> masuk rebut untuk Tim 1
  s = pgReducer(s, {type: 'SOAL_BERIKUTNYA'});
  s = pgReducer(s, {type: 'MULAI_MENJAWAB', nowMs: 80_000});
  s = pgReducer(s, {type: 'PILIH_OPSI', indeksOpsi: 0, nowMs: 85_000});
  s = pgReducer(s, {type: 'BUKA_HASIL', nowMs: 85_500});

  assert.equal(s.fase, 'rebut');
  assert.equal(s.timRebutIndeks, 1);
  assert.equal(s.opsiSalahUtama, 0);
  assert.equal(s.timerTotalMs, 10_000);
  assert.equal(s.tim[0].streak, 0); // streak Tim 0 padam

  // Coba tekan opsi 0 yang sudah mati -> harus diabaikan
  const abaikanMati = pgReducer(s, {
    type: 'PILIH_OPSI',
    indeksOpsi: 0,
    nowMs: 87_000,
  });
  assert.strictEqual(abaikanMati, s);

  // Tim 1 pilih opsi benar (2) -> +50, streak Tim 1 tetap 1 (tidak naik jadi 2)
  s = pgReducer(s, {type: 'PILIH_OPSI', indeksOpsi: 2, nowMs: 88_000});
  s = pgReducer(s, {type: 'BUKA_HASIL', nowMs: 88_500});
  assert.equal(s.fase, 'buka');
  assert.equal(s.hasilSoal?.jenis, 'rebut_berhasil');
  assert.equal(s.tim[1].skor, 150);
  assert.equal(s.tim[1].streak, 1);
  assert.equal(s.tim[1].rebutBerhasil, 1);
});

test('soal 2 opsi tidak memiliki fase rebut saat salah atau waktu habis', () => {
  let s = buatStatePgAwal(SOAL_2_OPSI);
  s = pgReducer(s, {type: 'MULAI_GAME', jumlahTim: 2, rng: RNG_URUT});
  s = pgReducer(s, {type: 'MULAI_MENJAWAB', nowMs: 1000});
  s = pgReducer(s, {type: 'PILIH_OPSI', indeksOpsi: 1, nowMs: 5000});
  s = pgReducer(s, {type: 'BUKA_HASIL', nowMs: 5500});

  assert.equal(s.fase, 'buka');
  assert.equal(s.sedangRebut, false);
  assert.equal(s.hasilSoal?.jenis, 'salah_tanpa_rebut');
  assert.equal(s.tim[0].skor, 0);
});

test('jumlah soal bukan kelipatan jumlah tim hanya memainkan soal setara lalu selesai', () => {
  let s = buatStatePgAwal(SOAL_4_OPSI); // 6 soal
  s = pgReducer(s, {type: 'MULAI_GAME', jumlahTim: 4, rng: RNG_URUT});
  assert.equal(s.jumlahSoalDimainkan, 4);
  assert.equal(s.jumlahSoalSisa, 2);

  for (let i = 0; i < 4; i++) {
    s = pgReducer(s, {type: 'MULAI_MENJAWAB', nowMs: i * 50_000});
    const kunci = SOAL_4_OPSI[i].kunci;
    s = pgReducer(s, {
      type: 'PILIH_OPSI',
      indeksOpsi: kunci,
      nowMs: i * 50_000 + 10_000,
    });
    s = pgReducer(s, {type: 'BUKA_HASIL', nowMs: i * 50_000 + 10_500});
    s = pgReducer(s, {type: 'SOAL_BERIKUTNYA'});
  }

  assert.equal(s.fase, 'selesai');
});

test('anti tekan ganda mengabaikan sentuhan di luar menjawab/rebut dan saat jeda', () => {
  let s = buatStatePgAwal(SOAL_4_OPSI);
  s = pgReducer(s, {type: 'MULAI_GAME', jumlahTim: 2, rng: RNG_URUT});

  // Di fase umumkan -> diabaikan
  assert.strictEqual(
    pgReducer(s, {type: 'PILIH_OPSI', indeksOpsi: 1, nowMs: 100}),
    s,
  );

  s = pgReducer(s, {type: 'MULAI_MENJAWAB', nowMs: 1000});
  // Saat jeda -> diabaikan & timer berhenti
  s = pgReducer(s, {type: 'TOGGLE_JEDA', nowMs: 6000});
  assert.equal(s.jeda, true);
  assert.equal(hitungSisaWaktuMs(s, 20_000), 25_000);
  assert.strictEqual(
    pgReducer(s, {type: 'PILIH_OPSI', indeksOpsi: 1, nowMs: 20_000}),
    s,
  );

  // Lanjut dari jeda lalu ketuk dua kali cepat -> hanya ketukan pertama yang terkunci
  s = pgReducer(s, {type: 'TOGGLE_JEDA', nowMs: 20_000});
  assert.equal(hitungSisaWaktuMs(s, 25_000), 20_000);
  s = pgReducer(s, {type: 'PILIH_OPSI', indeksOpsi: 1, nowMs: 25_000});
  assert.equal(s.fase, 'terkunci');
  assert.equal(s.opsiTerpilih, 1);

  const ketukKedua = pgReducer(s, {
    type: 'PILIH_OPSI',
    indeksOpsi: 2,
    nowMs: 25_050,
  });
  assert.strictEqual(ketukKedua, s);
  assert.equal(ketukKedua.opsiTerpilih, 1);
});

test('Batalkan nilai (Undo) mengembalikan skor, menandai hasilSoal dibatalkan, dan mengisi pesanUndo', () => {
  let s = buatStatePgAwal(SOAL_4_OPSI);
  s = pgReducer(s, {type: 'MULAI_GAME', jumlahTim: 2, rng: RNG_URUT});
  s = pgReducer(s, {type: 'MULAI_MENJAWAB', nowMs: 0});
  s = pgReducer(s, {type: 'PILIH_OPSI', indeksOpsi: 1, nowMs: 0});
  s = pgReducer(s, {type: 'BUKA_HASIL', nowMs: 500});

  assert.equal(s.tim[0].skor, 150);
  assert.equal(s.tim[0].streak, 1);
  assert.equal(s.hasilSoal?.dibatalkan, false);
  assert.equal(s.riwayatUndo.length, 1);

  s = pgReducer(s, {type: 'BATALKAN_NILAI'});
  assert.equal(s.tim[0].skor, 0);
  assert.equal(s.tim[0].streak, 0);
  assert.equal(s.hasilSoal?.dibatalkan, true);
  assert.equal(s.pesanUndo, 'Dibatalkan: Tim Garuda +150');
  assert.equal(s.riwayatUndo.length, 0);

  // Undo lagi saat riwayat kosong aman (no-op)
  assert.strictEqual(pgReducer(s, {type: 'BATALKAN_NILAI'}), s);
});

test('MULAI_GAME dengan timSesi mempertahankan urutan dan skor kumulatif sebelumnya', () => {
  let s = buatStatePgAwal(SOAL_4_OPSI);
  const timSesi = [
    {
      id: 'tim-2',
      nama: 'Komodo Kuat',
      warna: '#B85A00',
      simbol: '▲',
      tokenCss: 'var(--tim-2)',
      skor: 200,
      streak: 1,
      streakTerpanjang: 1,
      totalWaktuJawabMs: 5000,
      rebutBerhasil: 0,
    },
    {
      id: 'tim-1',
      nama: 'Garuda Jaya',
      warna: '#1D6FD8',
      simbol: '●',
      tokenCss: 'var(--tim-1)',
      skor: 150,
      streak: 0,
      streakTerpanjang: 1,
      totalWaktuJawabMs: 7000,
      rebutBerhasil: 1,
    },
  ];
  s = pgReducer(s, {type: 'MULAI_GAME', jumlahTim: 2, timSesi});
  assert.equal(s.tim[0].id, 'tim-2');
  assert.equal(s.tim[0].skor, 200);
  assert.equal(s.tim[1].id, 'tim-1');
  assert.equal(s.tim[1].skor, 150);
});

test('Mode Latihan Bersama (Tanpa Tim): abaikan timer/jeda/rebut, buka pembahasan langsung, isolasi skor/streak/peringkatTerendah, dan undo terpisah', () => {
  const timSesiAwal = [
    {
      id: 'tim-1',
      nama: 'Garuda',
      warna: '#1D6FD8',
      simbol: '●',
      tokenCss: 'var(--tim-1)',
      skor: 320,
      streak: 2,
      streakTerpanjang: 3,
      totalWaktuJawabMs: 12_000,
      rebutBerhasil: 1,
      peringkatTerendah: 2,
    },
    {
      id: 'tim-2',
      nama: 'Komodo',
      warna: '#B85A00',
      simbol: '▲',
      tokenCss: 'var(--tim-2)',
      skor: 240,
      streak: 0,
      streakTerpanjang: 1,
      totalWaktuJawabMs: 15_000,
      rebutBerhasil: 0,
      peringkatTerendah: 2,
    },
  ];

  // Awali dengan riwayat mode tim lalu masuk Mode Latihan
  let s = buatStatePgAwal(SOAL_4_OPSI, timSesiAwal);
  s = pgReducer(s, {type: 'MULAI_LATIHAN', timSesi: timSesiAwal});
  assert.equal(s.mode, 'latihan');
  assert.equal(s.fase, 'menjawab');
  assert.equal(s.jumlahSoalDimainkan, SOAL_4_OPSI.length);
  assert.equal(s.jumlahSoalSisa, 0);

  // WAKTU_HABIS dan TOGGLE_JEDA harus diabaikan total di mode latihan
  assert.strictEqual(pgReducer(s, {type: 'WAKTU_HABIS', nowMs: 50_000}), s);
  assert.strictEqual(pgReducer(s, {type: 'TOGGLE_JEDA', nowMs: 50_000}), s);

  // Soal 0 (kunci 1): pilih jawaban salah (0) -> langsung buka tanpa fase Rebut
  s = pgReducer(s, {type: 'PILIH_OPSI', indeksOpsi: 0, nowMs: 1000});
  assert.equal(s.fase, 'buka');
  assert.equal(s.sedangRebut, false);
  assert.equal(s.hasilSoal?.jenis, 'latihan_salah');
  assert.equal(s.hasilSoal?.totalPoin, 0);
  assert.equal(s.jumlahBenarLatihan, 0);
  assert.equal(s.soalDijawabLatihan, 1);
  assert.equal(s.riwayatUndoLatihan.length, 1);
  assert.equal(s.riwayatUndo.length, 0);

  // Undo di Mode Latihan membatalkan jawaban soal 0 tanpa menyentuh riwayatUndo atau tim
  s = pgReducer(s, {type: 'BATALKAN_NILAI'});
  assert.equal(s.fase, 'menjawab');
  assert.equal(s.indeksSoal, 0);
  assert.equal(s.opsiTerpilih, null);
  assert.equal(s.jumlahBenarLatihan, 0);
  assert.equal(s.soalDijawabLatihan, 0);
  assert.equal(s.riwayatUndoLatihan.length, 0);
  assert.match(s.pesanUndo ?? '', /Dibatalkan/);

  // Jawab ulang Soal 0 dengan benar (kunci 1)
  s = pgReducer(s, {type: 'PILIH_OPSI', indeksOpsi: 1, nowMs: 2000});
  assert.equal(s.fase, 'buka');
  assert.equal(s.hasilSoal?.jenis, 'latihan_benar');
  assert.equal(s.jumlahBenarLatihan, 1);

  // Selesaikan seluruh 6 soal (3 benar, 3 salah) -> tidak pernah masuk fase 'umumkan' atau 'rebut'
  for (let i = 1; i < SOAL_4_OPSI.length; i++) {
    s = pgReducer(s, {type: 'SOAL_BERIKUTNYA'});
    assert.equal(s.fase, 'menjawab');
    assert.equal(s.indeksSoal, i);
    const pilih = i < 3 ? SOAL_4_OPSI[i].kunci : (SOAL_4_OPSI[i].kunci + 1) % 4;
    s = pgReducer(s, {type: 'PILIH_OPSI', indeksOpsi: pilih, nowMs: i * 1000});
    assert.equal(s.fase, 'buka');
    assert.equal(s.sedangRebut, false);
  }

  s = pgReducer(s, {type: 'SOAL_BERIKUTNYA'});
  assert.equal(s.fase, 'selesai');
  assert.equal(s.jumlahBenarLatihan, 3);
  assert.equal(s.soalDijawabLatihan, 6);

  // Isolasi mutlak: seluruh statistik timSesi harus 100% identik dengan sebelum latihan
  assert.deepEqual(s.tim, timSesiAwal);
  assert.equal(s.riwayatUndo.length, 0);
});

