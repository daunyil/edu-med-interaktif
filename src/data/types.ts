export interface Media {
  jenis: 'gambar' | 'video';
  data: string;
  alt: string;
}

export interface Peristiwa {
  urutan: number;
  label: string;
  keterangan: string;
}

export interface Soal {
  teks: string;
  opsi: string[];
  kunci: number;
  pembahasan: string;
  detik?: number;
}

export interface SlideJudul {
  id: string;
  judul: string;
  tipe: 'judul';
  subjudul?: string;
}

export type TataLetakMateri =
  | 'otomatis'
  | 'fokus'
  | 'poin'
  | 'sorotan'
  | 'gambar_kanan'
  | 'gambar_kiri';

export interface SlideMateri {
  id: string;
  judul: string;
  tipe: 'materi';
  isi: string;
  gambar?: Media;
  tataLetak?: TataLetakMateri;
  catatanSorotan?: string;
}

export interface SlideMedia {
  id: string;
  judul: string;
  tipe: 'media';
  media: Media;
}

export interface SlideLinimasa {
  id: string;
  judul: string;
  tipe: 'linimasa';
  titik: Peristiwa[];
}

export interface TabEksplorasi {
  id: string;
  label: string;
  judulKonten: string;
  ringkasan: string;
  poin: string[];
  sorotan?: string;
}

export interface SlideEksplorasi {
  id: string;
  judul: string;
  tipe: 'eksplorasi';
  subjudul?: string;
  petunjuk?: string;
  tab: TabEksplorasi[];
}

export interface ItemUngkap {
  id: string;
  labelKartu?: string;
  pertanyaan: string;
  jawaban: string;
}

export interface SlideUngkap {
  id: string;
  judul: string;
  tipe: 'ungkap';
  subjudul?: string;
  konteks?: string;
  item: ItemUngkap[];
}

export interface KartuKilat {
  id: string;
  labelDepan?: string;
  depan: string;
  labelBelakang?: string;
  belakang: string;
  contoh?: string;
}

export interface SlideKartuKilat {
  id: string;
  judul: string;
  tipe: 'kartu_kilat';
  subjudul?: string;
  kartu: KartuKilat[];
}

export type ModeHotspot = 'label' | 'perjalanan';

export type IkonPengelana =
  | 'pesawat'
  | 'kapal'
  | 'roket'
  | 'tetes_air'
  | 'penjelajah';

export interface TitikHotspot {
  id: string;
  label: string;
  sublabel?: string;
  keterangan: string;
  /** Koordinat horizontal dalam persen (0–100) dari kiri gambar */
  x: number;
  /** Koordinat vertikal dalam persen (0–100) dari atas gambar */
  y: number;
}

export interface SlideHotspot {
  id: string;
  judul: string;
  tipe: 'hotspot';
  subjudul?: string;
  mode: ModeHotspot;
  ikonPengelana?: IkonPengelana;
  gambar: Media;
  titik: TitikHotspot[];
}

export interface SlideKuisPg {
  id: string;
  judul: string;
  tipe: 'kuis_pg';
  soal: Soal[];
}

export interface SlideJodohkan {
  id: string;
  judul: string;
  tipe: 'jodohkan';
  papan: {kiri: string; kanan: string}[][];
}

export interface SlideSusunLinimasa {
  id: string;
  judul: string;
  tipe: 'susun_linimasa';
  papan: Peristiwa[][];
}

export interface KartuSortir {
  teks: string;
  /** Indeks kategori tujuan yang benar (0..kategori.length - 1) */
  kategoriIndeks: number;
}

export interface PapanSortir {
  kategori: string[];
  kartu: KartuSortir[];
}

export interface SlideSortirKategori {
  id: string;
  judul: string;
  tipe: 'sortir_kategori';
  subjudul?: string;
  papan: PapanSortir[];
}

export interface SlidePodium {
  id: string;
  judul: string;
  tipe: 'podium';
}

export interface SlideKesimpulan {
  id: string;
  judul: string;
  tipe: 'kesimpulan';
  poin: string[];
  refleksi?: string;
}

export type Slide =
  | SlideJudul
  | SlideMateri
  | SlideMedia
  | SlideLinimasa
  | SlideEksplorasi
  | SlideUngkap
  | SlideKartuKilat
  | SlideHotspot
  | SlideKuisPg
  | SlideJodohkan
  | SlideSusunLinimasa
  | SlideSortirKategori
  | SlidePodium
  | SlideKesimpulan;

export interface Pertemuan {
  versi: 1;
  id: string;
  mapel: string;
  kelas: 7 | 8 | 9;
  semester: 1 | 2;
  bab: number;
  pertemuan: number;
  judul: string;
  tp: string;
  slide: Slide[];
}
