import assert from 'node:assert/strict';
import test from 'node:test';
import {
  PRESET_TIM,
  acakUrutanTim,
  batasiJumlahTim,
  buatDaftarTim,
  hitungPembagianPapan,
  hitungPembagianSoal,
  perbaruiDaftarTimSesi,
  perbaruiPeringkatTerendah,
} from './teams';

test('6 preset tim memakai warna dan simbol resmi SPEC.md + Keputusan tambahan', () => {
  assert.equal(PRESET_TIM.length, 6);
  assert.deepEqual(
    PRESET_TIM.map((t) => [t.warna, t.simbol]),
    [
      ['#1D6FD8', '●'],
      ['#B85A00', '▲'],
      ['#7B3FB5', '■'],
      ['#08767A', '★'],
      ['#A8246B', '◆'],
      ['#4A5568', '⬟'],
    ],
  );
});

test('buatDaftarTim membatasi 2 sampai 6 tim dan mempertahankan nama kustom', () => {
  assert.equal(batasiJumlahTim(1), 2);
  assert.equal(batasiJumlahTim(9), 6);

  const tim = buatDaftarTim(4, ['Garuda A', '  ', 'Rajawali']);
  assert.equal(tim.length, 4);
  assert.equal(tim[0].nama, 'Garuda A');
  assert.equal(tim[1].nama, PRESET_TIM[1].namaDefault);
  assert.equal(tim[2].nama, 'Rajawali');
  assert.equal(tim[3].skor, 0);
  assert.equal(tim[3].streak, 0);
});

test('acakUrutanTim mengacak sekali dengan Fisher-Yates tanpa mengubah array asal', () => {
  const asal = ['A', 'B', 'C', 'D'];
  const hasil = acakUrutanTim(asal, () => 0);
  assert.deepEqual(asal, ['A', 'B', 'C', 'D']);
  assert.equal(hasil.length, 4);
  assert.deepEqual([...hasil].sort(), ['A', 'B', 'C', 'D']);
  assert.notDeepEqual(hasil, asal);
});

test('hitungPembagianSoal membuang sisa soal bila bukan kelipatan jumlah tim', () => {
  const pas = hitungPembagianSoal(6, 3);
  assert.deepEqual(pas, {
    totalSoal: 6,
    jumlahTim: 3,
    dimainkan: 6,
    sisa: 0,
    giliranPerTim: 2,
    adaSisa: false,
  });

  const sisa = hitungPembagianSoal(6, 4);
  assert.deepEqual(sisa, {
    totalSoal: 6,
    jumlahTim: 4,
    dimainkan: 4,
    sisa: 2,
    giliranPerTim: 1,
    adaSisa: true,
  });
});

test('hitungPembagianPapan menolak jika papan kurang dari jumlah tim dan membuang papan berlebih', () => {
  assert.deepEqual(hitungPembagianPapan(2, 3), {
    totalPapan: 2,
    jumlahTim: 3,
    dimainkan: 0,
    sisa: 2,
    cukup: false,
    adaSisa: false,
  });
  assert.deepEqual(hitungPembagianPapan(3, 2), {
    totalPapan: 3,
    jumlahTim: 2,
    dimainkan: 2,
    sisa: 1,
    cukup: true,
    adaSisa: true,
  });
});

test('perbaruiDaftarTimSesi mempertahankan skor kumulatif & urutan acak tim yang tetap ikut', () => {
  const awal = perbaruiDaftarTimSesi([], 3, ['Alpha', 'Beta', 'Gamma'], () => 0);
  // Dengan rng () => 0, urutan teracak berbeda dari urutan baku
  const urutanIdAwal = awal.map((t) => t.id);
  const denganSkor = awal.map((t) => ({
    ...t,
    skor: t.id === 'tim-1' ? 240 : t.id === 'tim-2' ? 180 : 120,
    streak: t.id === 'tim-1' ? 2 : 0,
  }));

  // Kurangi dari 3 tim jadi 2 tim (mis. agar pas dengan 2 papan) + ubah nama tim-1
  const diperbarui = perbaruiDaftarTimSesi(denganSkor, 2, ['Alpha Baru', 'Beta']);
  assert.equal(diperbarui.length, 2);
  // Urutan relatif tim yang tersisa tetap persis mengikuti urutan acak awal
  const urutanHarapan = urutanIdAwal.filter((id) => id === 'tim-1' || id === 'tim-2');
  assert.deepEqual(
    diperbarui.map((t) => t.id),
    urutanHarapan,
  );
  const t1 = diperbarui.find((t) => t.id === 'tim-1')!;
  const t2 = diperbarui.find((t) => t.id === 'tim-2')!;
  assert.equal(t1.nama, 'Alpha Baru');
  assert.equal(t1.skor, 240);
  assert.equal(t1.streak, 2);
  assert.equal(t2.skor, 180);
});

test('perbaruiPeringkatTerendah menjaga urutan giliran tim dan hanya mencatat bila ada skor > 0', () => {
  const awal = buatDaftarTim(3);
  const tetapKosong = perbaruiPeringkatTerendah(awal);
  assert.equal(tetapKosong[0].peringkatTerendah, undefined);

  const ronde1 = perbaruiPeringkatTerendah([
    {...awal[0], skor: 0},
    {...awal[1], skor: 120},
    {...awal[2], skor: 120},
  ]);
  // Urutan giliran asli (tim-1, tim-2, tim-3) tidak berubah
  assert.deepEqual(
    ronde1.map((t) => t.id),
    ['tim-1', 'tim-2', 'tim-3'],
  );
  // tim-2 dan tim-3 seri di peringkat 1, tim-1 di peringkat 3
  assert.equal(ronde1[0].peringkatTerendah, 3);
  assert.equal(ronde1[1].peringkatTerendah, 1);
  assert.equal(ronde1[2].peringkatTerendah, 1);
});

