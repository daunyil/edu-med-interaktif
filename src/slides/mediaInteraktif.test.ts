import assert from 'node:assert/strict';
import test from 'node:test';
import type {ItemUngkap, KartuKilat, TabEksplorasi} from '../data/types';
import {
  buatStateEksplorasi,
  eksplorasiReducer,
  hitungProgresEksplorasi,
} from './eksplorasiLogic';
import {
  buatStateKartuKilat,
  hitungProgresKartuKilat,
  kartuKilatReducer,
} from './kartuKilatLogic';
import {
  buatStateUngkap,
  hitungProgresUngkap,
  ungkapReducer,
} from './ungkapLogic';

const TABS_CONTOH: TabEksplorasi[] = [
  {
    id: 'yamin',
    label: 'Moh. Yamin',
    judulKonten: 'Usulan Moh. Yamin',
    ringkasan: 'Ringkasan 1',
    poin: ['Poin A', 'Poin B'],
    sorotan: 'Sorotan 1',
  },
  {
    id: 'soepomo',
    label: 'Soepomo',
    judulKonten: 'Usulan Soepomo',
    ringkasan: 'Ringkasan 2',
    poin: ['Poin C', 'Poin D'],
  },
  {
    id: 'soekarno',
    label: 'Ir. Soekarno',
    judulKonten: 'Usulan Soekarno',
    ringkasan: 'Ringkasan 3',
    poin: ['Poin E', 'Poin F'],
  },
];

const ITEM_UNGKAP_CONTOH: ItemUngkap[] = [
  {id: 'u1', labelKartu: 'Sila 1', pertanyaan: 'Mengapa diubah?', jawaban: 'Demi persatuan.'},
  {id: 'u2', labelKartu: 'Panitia 9', pertanyaan: 'Apa perannya?', jawaban: 'Menyusun Piagam Jakarta.'},
  {id: 'u3', labelKartu: 'Musyawarah', pertanyaan: 'Apa teladannya?', jawaban: 'Mengutamakan kepentingan bangsa.'},
];

const KARTU_KILAT_CONTOH: KartuKilat[] = [
  {id: 'k1', depan: 'BPUPKI', belakang: 'Badan penyelidik persiapan kemerdekaan.'},
  {id: 'k2', depan: 'Panitia Sembilan', belakang: 'Tim perumus Piagam Jakarta.'},
  {id: 'k3', depan: 'PPKI', belakang: 'Pengesah UUD 1945.'},
];

test('Eksplorasi: tab pertama langsung aktif & dikunjungi (1/N ✓), tuntas saat semua dibuka', () => {
  let s = buatStateEksplorasi(TABS_CONTOH);
  assert.equal(s.tabAktifId, 'yamin');
  assert.deepEqual(s.tabDikunjungi, ['yamin']);
  assert.equal(s.baruSelesaiSemua, false);

  let p = hitungProgresEksplorasi(s, TABS_CONTOH);
  assert.equal(p.dikunjungi, 1);
  assert.equal(p.total, 3);
  assert.equal(p.semuaDibahas, false);

  // Pilih tab kedua
  s = eksplorasiReducer(s, {type: 'PILIH_TAB', tabId: 'soepomo', daftarTab: TABS_CONTOH});
  assert.equal(s.tabAktifId, 'soepomo');
  assert.equal(s.baruSelesaiSemua, false);
  assert.equal(hitungProgresEksplorasi(s, TABS_CONTOH).dikunjungi, 2);

  // Kembali ke tab pertama tidak menggandakan progres
  s = eksplorasiReducer(s, {type: 'PILIH_TAB', tabId: 'yamin', daftarTab: TABS_CONTOH});
  assert.equal(hitungProgresEksplorasi(s, TABS_CONTOH).dikunjungi, 2);

  // Buka tab terakhir -> memicu baruSelesaiSemua satu kali
  s = eksplorasiReducer(s, {type: 'PILIH_TAB', tabId: 'soekarno', daftarTab: TABS_CONTOH});
  p = hitungProgresEksplorasi(s, TABS_CONTOH);
  assert.equal(p.dikunjungi, 3);
  assert.equal(p.semuaDibahas, true);
  assert.equal(s.baruSelesaiSemua, true);

  // Pindah tab lagi setelah selesai -> baruSelesaiSemua kembali false
  s = eksplorasiReducer(s, {type: 'PILIH_TAB', tabId: 'yamin', daftarTab: TABS_CONTOH});
  assert.equal(s.baruSelesaiSemua, false);
  assert.equal(hitungProgresEksplorasi(s, TABS_CONTOH).semuaDibahas, true);
});

test('Ungkap: awalnya semua tertutup, buka-tutup independen, Buka Semua & Tutup Semua', () => {
  let s = buatStateUngkap();
  assert.equal(hitungProgresUngkap(s, ITEM_UNGKAP_CONTOH).terungkap, 0);
  assert.equal(hitungProgresUngkap(s, ITEM_UNGKAP_CONTOH).semuaTerbuka, false);

  // Buka kartu 2 saja
  s = ungkapReducer(s, {type: 'TOGGLE_ITEM', itemId: 'u2', daftarItem: ITEM_UNGKAP_CONTOH});
  assert.deepEqual(s.terbukaIds, ['u2']);
  assert.equal(hitungProgresUngkap(s, ITEM_UNGKAP_CONTOH).terungkap, 1);

  // Buka kartu 1 secara independen
  s = ungkapReducer(s, {type: 'TOGGLE_ITEM', itemId: 'u1', daftarItem: ITEM_UNGKAP_CONTOH});
  assert.deepEqual(s.terbukaIds, ['u2', 'u1']);

  // Tutup kartu 2 saja
  s = ungkapReducer(s, {type: 'TOGGLE_ITEM', itemId: 'u2', daftarItem: ITEM_UNGKAP_CONTOH});
  assert.deepEqual(s.terbukaIds, ['u1']);

  // Buka Semua
  s = ungkapReducer(s, {type: 'BUKA_SEMUA', daftarItem: ITEM_UNGKAP_CONTOH});
  const pPenuh = hitungProgresUngkap(s, ITEM_UNGKAP_CONTOH);
  assert.equal(pPenuh.terungkap, 3);
  assert.equal(pPenuh.semuaTerbuka, true);

  // Tutup Semua
  s = ungkapReducer(s, {type: 'TUTUP_SEMUA'});
  assert.equal(hitungProgresUngkap(s, ITEM_UNGKAP_CONTOH).terungkap, 0);
  assert.equal(hitungProgresUngkap(s, ITEM_UNGKAP_CONTOH).semuaTerbuka, false);
});

test('Kartu Kilat: balik kartu, hitung Y/N dibalik unik, navigasi, dan acak urutan', () => {
  let s = buatStateKartuKilat(KARTU_KILAT_CONTOH);
  assert.equal(s.indeksAktif, 0);
  assert.equal(s.terbalik, false);
  assert.equal(hitungProgresKartuKilat(s).jumlahDibalik, 0);
  assert.equal(hitungProgresKartuKilat(s).bisaSebelumnya, false);
  assert.equal(hitungProgresKartuKilat(s).bisaBerikutnya, true);

  // Balik ke belakang -> tercatat 1/3 dibalik
  s = kartuKilatReducer(s, {type: 'BALIK_KARTU'});
  assert.equal(s.terbalik, true);
  assert.equal(hitungProgresKartuKilat(s).jumlahDibalik, 1);

  // Balik lagi ke depan lalu belakang -> tetap 1/3 dibalik (tidak ganda)
  s = kartuKilatReducer(s, {type: 'BALIK_KARTU'});
  assert.equal(s.terbalik, false);
  s = kartuKilatReducer(s, {type: 'BALIK_KARTU'});
  assert.equal(hitungProgresKartuKilat(s).jumlahDibalik, 1);

  // Pindah ke kartu berikutnya -> otomatis kembali ke sisi depan
  s = kartuKilatReducer(s, {type: 'BERIKUTNYA'});
  assert.equal(s.indeksAktif, 1);
  assert.equal(s.terbalik, false);
  assert.equal(hitungProgresKartuKilat(s).nomorKartu, 2);
  assert.equal(hitungProgresKartuKilat(s).bisaSebelumnya, true);

  // Balik kartu kedua -> 2/3 dibalik
  s = kartuKilatReducer(s, {type: 'BALIK_KARTU'});
  assert.equal(hitungProgresKartuKilat(s).jumlahDibalik, 2);

  // Pindah ke kartu ketiga -> batas akhir
  s = kartuKilatReducer(s, {type: 'BERIKUTNYA'});
  assert.equal(s.indeksAktif, 2);
  assert.equal(hitungProgresKartuKilat(s).bisaBerikutnya, false);

  // Acak urutan -> reset ke kartu pertama sisi depan & urutan berubah
  const urutanSebelum = [...s.urutanIds];
  s = kartuKilatReducer(s, {type: 'ACAK_URUTAN', rng: () => 0.1});
  assert.equal(s.indeksAktif, 0);
  assert.equal(s.terbalik, false);
  assert.equal(s.urutanIds.length, 3);
  assert.notDeepEqual(s.urutanIds, urutanSebelum);
  assert.deepEqual([...s.urutanIds].sort(), ['k1', 'k2', 'k3']);
});
