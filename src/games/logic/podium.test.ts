import assert from 'node:assert/strict';
import test from 'node:test';
import {
  hitungHasilPodium,
  hitungPenghargaan,
  hitungPeringkatTim,
} from './podium';
import {
  buatDaftarTim,
  perbaruiPeringkatTerendah,
  type TimState,
} from './teams';

function buatTimUji(
  jumlah: number,
  overrides: Partial<TimState>[] = [],
): TimState[] {
  const dasar = buatDaftarTim(jumlah);
  return dasar.map((t, i) => ({
    ...t,
    ...(overrides[i] ?? {}),
  }));
}

test('pemeringkatan 2 sampai 6 tim mengurutkan skor tertinggi dan memisahkan peringkat 4-6', () => {
  const tim2 = buatTimUji(2, [{skor: 120}, {skor: 260}]);
  const hasil2 = hitungHasilPodium(tim2);
  assert.equal(hasil2.adaSkor, true);
  assert.deepEqual(
    hasil2.tanggaPodium.map((t) => [t.peringkat, t.daftarTim[0].id]),
    [
      [1, 'tim-2'],
      [2, 'tim-1'],
    ],
  );
  assert.equal(hasil2.peringkatBawah.length, 0);

  const tim6 = buatTimUji(6, [
    {skor: 100},
    {skor: 420},
    {skor: 310},
    {skor: 550},
    {skor: 240},
    {skor: 180},
  ]);
  const hasil6 = hitungHasilPodium(tim6);
  assert.deepEqual(
    hasil6.tanggaPodium.map((t) => [t.peringkat, t.daftarTim[0].id]),
    [
      [1, 'tim-4'],
      [2, 'tim-2'],
      [3, 'tim-3'],
    ],
  );
  assert.deepEqual(
    hasil6.peringkatBawah.map((e) => [e.peringkat, e.tim.id]),
    [
      [4, 'tim-5'],
      [5, 'tim-6'],
      [6, 'tim-1'],
    ],
  );
});

test('penentuan seri: skor sama -> menang streakTerpanjang, streak sama -> menang totalWaktuJawabMs tercepat', () => {
  const tim = buatTimUji(4, [
    {skor: 300, streakTerpanjang: 2, totalWaktuJawabMs: 12000},
    {skor: 300, streakTerpanjang: 4, totalWaktuJawabMs: 20000},
    {skor: 300, streakTerpanjang: 2, totalWaktuJawabMs: 8500},
    {skor: 150, streakTerpanjang: 1, totalWaktuJawabMs: 5000},
  ]);

  const peringkat = hitungPeringkatTim(tim);
  assert.deepEqual(
    peringkat.map((e) => [e.peringkat, e.tim.id, e.juaraBersama]),
    [
      [1, 'tim-2', false], // streak tertinggi (4)
      [2, 'tim-3', false], // streak 2, waktu lebih cepat (8500ms)
      [3, 'tim-1', false], // streak 2, waktu lebih lambat (12000ms)
      [4, 'tim-4', false],
    ],
  );
});

test('juara bersama: skor, streakTerpanjang, dan totalWaktuJawabMs sama persis mendapat peringkat sama (1, 1, 3)', () => {
  const tim = buatTimUji(3, [
    {skor: 250, streakTerpanjang: 3, totalWaktuJawabMs: 9000},
    {skor: 250, streakTerpanjang: 3, totalWaktuJawabMs: 9000},
    {skor: 180, streakTerpanjang: 1, totalWaktuJawabMs: 7000},
  ]);

  const hasil = hitungHasilPodium(tim);
  assert.deepEqual(
    hasil.semuaPeringkat.map((e) => [e.peringkat, e.tim.id, e.juaraBersama]),
    [
      [1, 'tim-1', true],
      [1, 'tim-2', true],
      [3, 'tim-3', false],
    ],
  );

  // Tangga podium menggabungkan juara bersama di tangga 1, dan tim ke-3 di tangga 3
  assert.equal(hasil.tanggaPodium.length, 2);
  assert.equal(hasil.tanggaPodium[0].peringkat, 1);
  assert.equal(hasil.tanggaPodium[0].juaraBersama, true);
  assert.deepEqual(
    hasil.tanggaPodium[0].daftarTim.map((t) => t.id),
    ['tim-1', 'tim-2'],
  );
  assert.equal(hasil.tanggaPodium[1].peringkat, 3);
});

test('perbaruiPeringkatTerendah melacak posisi terendah setelah ada skor > 0 dan mendukung Bangkit Paling Hebat', () => {
  // Awal: semua skor 0 -> peringkatTerendah belum dicatat
  let tim = buatTimUji(3, [{skor: 0}, {skor: 0}, {skor: 0}]);
  tim = perbaruiPeringkatTerendah(tim);
  assert.equal(tim[0].peringkatTerendah, undefined);

  // Ronde 1: tim-1 tertinggal di peringkat 3 (skor 0), tim-2 ke-1 (150), tim-3 ke-2 (100)
  tim = tim.map((t) => {
    if (t.id === 'tim-2') return {...t, skor: 150};
    if (t.id === 'tim-3') return {...t, skor: 100};
    return t;
  });
  tim = perbaruiPeringkatTerendah(tim);
  assert.equal(tim.find((t) => t.id === 'tim-1')?.peringkatTerendah, 3);
  assert.equal(tim.find((t) => t.id === 'tim-2')?.peringkatTerendah, 1);
  assert.equal(tim.find((t) => t.id === 'tim-3')?.peringkatTerendah, 2);

  // Ronde 2: tim-1 bangkit menjadi peringkat 1 (skor 320)
  tim = tim.map((t) => (t.id === 'tim-1' ? {...t, skor: 320} : t));
  tim = perbaruiPeringkatTerendah(tim);
  // peringkatTerendah tim-1 tetap 3 (tidak turun menjadi 1)
  assert.equal(tim.find((t) => t.id === 'tim-1')?.peringkatTerendah, 3);
  // tim-2 sekarang peringkat 2 -> peringkatTerendah naik menjadi 2
  assert.equal(tim.find((t) => t.id === 'tim-2')?.peringkatTerendah, 2);

  const hasil = hitungHasilPodium(tim);
  const bangkit = hasil.penghargaan.find((p) => p.jenis === 'bangkit_terhebat');
  assert.ok(bangkit);
  assert.equal(bangkit.nilai, 2); // dari 3 ke 1 -> naik 2 peringkat
  assert.deepEqual(
    bangkit.penerima.map((t) => t.id),
    ['tim-1'],
  );
});

test('3 penghargaan: memberi penghargaan untuk yang memenuhi syarat, menangani seri, dan menyembunyikan yang tidak memenuhi', () => {
  // Kasus tidak ada yang memenuhi syarat sama sekali
  const timKosongSyarat = buatTimUji(3, [
    {skor: 200, streakTerpanjang: 1, rebutBerhasil: 0, peringkatTerendah: 1},
    {skor: 150, streakTerpanjang: 1, rebutBerhasil: 0, peringkatTerendah: 2},
    {skor: 100, streakTerpanjang: 0, rebutBerhasil: 0, peringkatTerendah: 3},
  ]);
  const penghargaanKosong = hitungPenghargaan(
    hitungPeringkatTim(timKosongSyarat),
  );
  assert.equal(penghargaanKosong.length, 0);

  // Kasus ketiga penghargaan aktif, dengan seri di Streak & Perebut Ulung
  const timLengkap = buatTimUji(4, [
    {skor: 350, streakTerpanjang: 3, rebutBerhasil: 2, peringkatTerendah: 4}, // naik 3 (4 -> 1)
    {skor: 300, streakTerpanjang: 3, rebutBerhasil: 1, peringkatTerendah: 3}, // naik 1 (3 -> 2)
    {skor: 200, streakTerpanjang: 2, rebutBerhasil: 2, peringkatTerendah: 3}, // naik 0
    {skor: 100, streakTerpanjang: 1, rebutBerhasil: 0, peringkatTerendah: 4}, // naik 0
  ]);
  const penghargaan = hitungPenghargaan(hitungPeringkatTim(timLengkap));
  assert.equal(penghargaan.length, 3);

  const streak = penghargaan.find((p) => p.jenis === 'streak_terpanjang');
  assert.ok(streak);
  assert.equal(streak.nilai, 3);
  assert.deepEqual(
    streak.penerima.map((t) => t.id),
    ['tim-1', 'tim-2'],
  );

  const bangkit = penghargaan.find((p) => p.jenis === 'bangkit_terhebat');
  assert.ok(bangkit);
  assert.equal(bangkit.nilai, 3);
  assert.deepEqual(
    bangkit.penerima.map((t) => t.id),
    ['tim-1'],
  );

  const rebut = penghargaan.find((p) => p.jenis === 'perebut_ulung');
  assert.ok(rebut);
  assert.equal(rebut.nilai, 2);
  assert.deepEqual(
    rebut.penerima.map((t) => t.id),
    ['tim-1', 'tim-3'],
  );
});

test('hitungHasilPodium mengembalikan adaSkor=false bila belum ada tim atau semua skor 0', () => {
  assert.equal(hitungHasilPodium([]).adaSkor, false);
  const timNol = buatTimUji(2, [{skor: 0}, {skor: 0}]);
  const hasilNol = hitungHasilPodium(timNol);
  assert.equal(hasilNol.adaSkor, false);
  assert.equal(hasilNol.tanggaPodium.length, 0);
  assert.equal(hasilNol.penghargaan.length, 0);
});
