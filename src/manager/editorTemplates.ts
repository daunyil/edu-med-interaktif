import {buatIdUnik, buatSlideDefault} from '../data/pertemuanValidation';
import type {Media, Pertemuan, Slide} from '../data/types';

export interface IlustrasiOffline {
  id: string;
  label: string;
  kategori: string;
  alt: string;
  dataUrl: string;
}

export interface TemplatePertemuan {
  id: 'lengkap' | 'diskusi_kasus' | 'linimasa_sejarah' | 'kuis_cepat';
  nama: string;
  ringkas: string;
  jumlahSlide: number;
  susunanLabel: string;
}

function encodeSvgDataUrl(svg: string): string {
  return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg.trim())}`;
}

/**
 * 8 ilustrasi vektor editorial bawaan 100% offline.
 * Memakai palet warna resmi PID (terakota, emas, zamrud, biru malam, krem).
 */
export const ILUSTRASI_BAWAAN_OFFLINE: readonly IlustrasiOffline[] = [
  {
    id: 'musyawarah',
    label: 'Diskusi Kelas',
    kategori: 'Sosial & PPKn',
    alt: 'Ilustrasi meja diskusi dan musyawarah kelompok',
    dataUrl: encodeSvgDataUrl(`
      <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 800 500">
        <rect width="800" height="500" fill="#f7f2e7"/>
        <circle cx="400" cy="250" r="175" fill="#efe6d5"/>
        <rect x="260" y="210" width="280" height="110" rx="28" fill="#181c38"/>
        <circle cx="320" cy="155" r="34" fill="#c94434"/>
        <circle cx="400" cy="138" r="34" fill="#e09f24"/>
        <circle cx="480" cy="155" r="34" fill="#1b7f5a"/>
        <circle cx="320" cy="365" r="30" fill="#2d6fa3"/>
        <circle cx="480" cy="365" r="30" fill="#7c4ea3"/>
        <rect x="305" y="242" width="190" height="18" rx="9" fill="#f7f2e7" opacity="0.9"/>
        <rect x="335" y="274" width="130" height="14" rx="7" fill="#e09f24"/>
        <path d="M165 130 h95 a18 18 0 0 1 18 18 v36 a18 18 0 0 1 -18 18 h-52 l-24 22 v-22 h-19 a18 18 0 0 1 -18 -18 v-36 a18 18 0 0 1 18 -18 z" fill="#ffffff" stroke="#d8cfc0" stroke-width="5"/>
        <line x1="185" y1="160" x2="245" y2="160" stroke="#181c38" stroke-width="8" stroke-linecap="round"/>
        <line x1="185" y1="182" x2="230" y2="182" stroke="#c94434" stroke-width="8" stroke-linecap="round"/>
        <path d="M540 120 h95 a18 18 0 0 1 18 18 v36 a18 18 0 0 1 -18 18 h-19 v22 l-24 -22 h-52 a18 18 0 0 1 -18 -18 v-36 a18 18 0 0 1 18 -18 z" fill="#ffffff" stroke="#d8cfc0" stroke-width="5"/>
        <line x1="560" y1="150" x2="625" y2="150" stroke="#1b7f5a" stroke-width="8" stroke-linecap="round"/>
        <line x1="560" y1="172" x2="605" y2="172" stroke="#181c38" stroke-width="8" stroke-linecap="round"/>
      </svg>
    `),
  },
  {
    id: 'nusantara',
    label: 'Peta Nusantara',
    kategori: 'IPS & Sejarah',
    alt: 'Ilustrasi peta kepulauan Nusantara dan kompas',
    dataUrl: encodeSvgDataUrl(`
      <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 800 500">
        <rect width="800" height="500" fill="#eef5f7"/>
        <path d="M0 370 Q200 330 400 370 T800 370 V500 H0 Z" fill="#d7eaf0"/>
        <path d="M110 215 Q145 190 195 245 L220 285 Q180 305 140 265 Z" fill="#1b7f5a"/>
        <path d="M235 305 Q315 295 395 312 L385 335 Q305 335 235 322 Z" fill="#c94434"/>
        <path d="M315 195 Q375 165 420 215 L405 268 Q350 280 320 245 Z" fill="#1b7f5a"/>
        <path d="M460 200 Q495 195 510 230 L495 275 Q465 270 468 240 Z" fill="#e09f24"/>
        <path d="M555 235 Q635 215 695 268 L675 302 Q605 295 555 265 Z" fill="#1b7f5a"/>
        <circle cx="660" cy="118" r="54" fill="#ffffff" stroke="#181c38" stroke-width="6"/>
        <polygon points="660,76 672,118 660,108 648,118" fill="#c94434"/>
        <polygon points="660,160 672,118 660,128 648,118" fill="#181c38"/>
        <circle cx="660" cy="118" r="8" fill="#e09f24"/>
        <circle cx="315" cy="316" r="10" fill="#ffffff" stroke="#181c38" stroke-width="4"/>
      </svg>
    `),
  },
  {
    id: 'sains',
    label: 'Lab Sains',
    kategori: 'IPA',
    alt: 'Ilustrasi tabung reaksi, molekul, dan eksperimen sains',
    dataUrl: encodeSvgDataUrl(`
      <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 800 500">
        <rect width="800" height="500" fill="#f3f7f4"/>
        <circle cx="535" cy="235" r="145" fill="#e2efe8"/>
        <path d="M250 110 h70 v95 l75 155 a22 22 0 0 1 -20 32 h-180 a22 22 0 0 1 -20 -32 l75 -155 z" fill="#ffffff" stroke="#181c38" stroke-width="8" stroke-linejoin="round"/>
        <path d="M214 300 h142 l32 64 a14 14 0 0 1 -13 20 h-180 a14 14 0 0 1 -13 -20 z" fill="#1b7f5a"/>
        <circle cx="265" cy="335" r="12" fill="#ffffff" opacity="0.7"/>
        <circle cx="310" cy="350" r="9" fill="#ffffff" opacity="0.7"/>
        <circle cx="290" cy="255" r="11" fill="#e09f24"/>
        <circle cx="535" cy="235" r="26" fill="#c94434"/>
        <ellipse cx="535" cy="235" rx="115" ry="42" fill="none" stroke="#181c38" stroke-width="6" transform="rotate(-28 535 235)"/>
        <ellipse cx="535" cy="235" rx="115" ry="42" fill="none" stroke="#1b7f5a" stroke-width="6" transform="rotate(28 535 235)"/>
        <circle cx="628" cy="186" r="14" fill="#e09f24"/>
        <circle cx="445" cy="285" r="14" fill="#2d6fa3"/>
      </svg>
    `),
  },
  {
    id: 'sejarah',
    label: 'Linimasa Arsip',
    kategori: 'Sejarah',
    alt: 'Ilustrasi gulungan naskah sejarah dan garis waktu',
    dataUrl: encodeSvgDataUrl(`
      <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 800 500">
        <rect width="800" height="500" fill="#faf5eb"/>
        <rect x="130" y="95" width="320" height="230" rx="22" fill="#ffffff" stroke="#d9cebc" stroke-width="6"/>
        <rect x="170" y="138" width="160" height="18" rx="9" fill="#c94434"/>
        <rect x="170" y="176" width="240" height="14" rx="7" fill="#181c38" opacity="0.8"/>
        <rect x="170" y="206" width="215" height="14" rx="7" fill="#181c38" opacity="0.45"/>
        <rect x="170" y="236" width="190" height="14" rx="7" fill="#181c38" opacity="0.45"/>
        <circle cx="595" cy="205" r="88" fill="#181c38"/>
        <circle cx="595" cy="205" r="68" fill="#faf5eb"/>
        <line x1="595" y1="205" x2="595" y2="160" stroke="#181c38" stroke-width="8" stroke-linecap="round"/>
        <line x1="595" y1="205" x2="635" y2="220" stroke="#c94434" stroke-width="8" stroke-linecap="round"/>
        <circle cx="595" cy="205" r="9" fill="#e09f24"/>
        <line x1="120" y1="395" x2="680" y2="395" stroke="#181c38" stroke-width="8" stroke-linecap="round"/>
        <circle cx="190" cy="395" r="18" fill="#c94434"/>
        <circle cx="400" cy="395" r="18" fill="#e09f24"/>
        <circle cx="610" cy="395" r="18" fill="#1b7f5a"/>
      </svg>
    `),
  },
  {
    id: 'konsep',
    label: 'Peta Konsep',
    kategori: 'Umum',
    alt: 'Ilustrasi diagram peta konsep dan keterkaitan ide',
    dataUrl: encodeSvgDataUrl(`
      <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 800 500">
        <rect width="800" height="500" fill="#f7f5f0"/>
        <line x1="400" y1="250" x2="200" y2="140" stroke="#181c38" stroke-width="7"/>
        <line x1="400" y1="250" x2="600" y2="140" stroke="#181c38" stroke-width="7"/>
        <line x1="400" y1="250" x2="200" y2="365" stroke="#181c38" stroke-width="7"/>
        <line x1="400" y1="250" x2="600" y2="365" stroke="#181c38" stroke-width="7"/>
        <rect x="305" y="198" width="190" height="104" rx="24" fill="#c94434"/>
        <rect x="342" y="242" width="116" height="16" rx="8" fill="#ffffff"/>
        <rect x="115" y="98" width="165" height="82" rx="20" fill="#ffffff" stroke="#1b7f5a" stroke-width="6"/>
        <rect x="520" y="98" width="165" height="82" rx="20" fill="#ffffff" stroke="#e09f24" stroke-width="6"/>
        <rect x="115" y="324" width="165" height="82" rx="20" fill="#ffffff" stroke="#2d6fa3" stroke-width="6"/>
        <rect x="520" y="324" width="165" height="82" rx="20" fill="#ffffff" stroke="#7c4ea3" stroke-width="6"/>
        <rect x="148" y="132" width="98" height="14" rx="7" fill="#1b7f5a"/>
        <rect x="553" y="132" width="98" height="14" rx="7" fill="#e09f24"/>
        <rect x="148" y="358" width="98" height="14" rx="7" fill="#2d6fa3"/>
        <rect x="553" y="358" width="98" height="14" rx="7" fill="#7c4ea3"/>
      </svg>
    `),
  },
  {
    id: 'matematika',
    label: 'Grafik & Pola',
    kategori: 'Matematika',
    alt: 'Ilustrasi grafik batang, kurva, dan bentuk geometri',
    dataUrl: encodeSvgDataUrl(`
      <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 800 500">
        <rect width="800" height="500" fill="#f5f7fb"/>
        <line x1="120" y1="390" x2="680" y2="390" stroke="#181c38" stroke-width="7" stroke-linecap="round"/>
        <line x1="120" y1="100" x2="120" y2="390" stroke="#181c38" stroke-width="7" stroke-linecap="round"/>
        <rect x="175" y="275" width="70" height="115" rx="12" fill="#2d6fa3"/>
        <rect x="285" y="210" width="70" height="180" rx="12" fill="#1b7f5a"/>
        <rect x="395" y="145" width="70" height="245" rx="12" fill="#e09f24"/>
        <rect x="505" y="190" width="70" height="200" rx="12" fill="#c94434"/>
        <polyline points="210,255 320,185 430,120 540,165 645,110" fill="none" stroke="#181c38" stroke-width="7" stroke-linecap="round" stroke-linejoin="round"/>
        <circle cx="210" cy="255" r="10" fill="#ffffff" stroke="#181c38" stroke-width="5"/>
        <circle cx="320" cy="185" r="10" fill="#ffffff" stroke="#181c38" stroke-width="5"/>
        <circle cx="430" cy="120" r="10" fill="#ffffff" stroke="#181c38" stroke-width="5"/>
        <circle cx="540" cy="165" r="10" fill="#ffffff" stroke="#181c38" stroke-width="5"/>
        <circle cx="645" cy="110" r="10" fill="#c94434" stroke="#181c38" stroke-width="5"/>
      </svg>
    `),
  },
  {
    id: 'ekosistem',
    label: 'Alam & Hayati',
    kategori: 'IPA & Geografi',
    alt: 'Ilustrasi matahari, pegunungan, dan daun ekosistem hijau',
    dataUrl: encodeSvgDataUrl(`
      <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 800 500">
        <rect width="800" height="500" fill="#eef6f2"/>
        <circle cx="615" cy="135" r="56" fill="#e09f24"/>
        <path d="M90 385 L270 175 L435 385 Z" fill="#1b7f5a"/>
        <path d="M320 385 L505 195 L695 385 Z" fill="#2b946c"/>
        <rect x="0" y="380" width="800" height="120" fill="#181c38" opacity="0.1"/>
        <path d="M210 385 C210 295 290 250 360 250 C360 325 305 385 210 385 Z" fill="#c94434"/>
        <path d="M210 385 C255 340 298 298 345 262" stroke="#faf6ef" stroke-width="6" stroke-linecap="round"/>
      </svg>
    `),
  },
  {
    id: 'literasi',
    label: 'Buku & Literasi',
    kategori: 'Bahasa & Umum',
    alt: 'Ilustrasi buku terbuka dan pena literasi',
    dataUrl: encodeSvgDataUrl(`
      <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 800 500">
        <rect width="800" height="500" fill="#faf6ef"/>
        <path d="M135 145 Q270 115 400 165 Q530 115 665 145 V375 Q530 345 400 390 Q270 345 135 375 Z" fill="#ffffff" stroke="#181c38" stroke-width="8" stroke-linejoin="round"/>
        <line x1="400" y1="165" x2="400" y2="390" stroke="#181c38" stroke-width="7"/>
        <line x1="185" y1="210" x2="345" y2="225" stroke="#c94434" stroke-width="10" stroke-linecap="round"/>
        <line x1="185" y1="252" x2="345" y2="267" stroke="#181c38" stroke-width="8" stroke-linecap="round" opacity="0.6"/>
        <line x1="185" y1="292" x2="320" y2="305" stroke="#181c38" stroke-width="8" stroke-linecap="round" opacity="0.4"/>
        <line x1="455" y1="225" x2="615" y2="210" stroke="#1b7f5a" stroke-width="10" stroke-linecap="round"/>
        <line x1="455" y1="267" x2="615" y2="252" stroke="#181c38" stroke-width="8" stroke-linecap="round" opacity="0.6"/>
        <line x1="455" y1="305" x2="590" y2="292" stroke="#181c38" stroke-width="8" stroke-linecap="round" opacity="0.4"/>
        <circle cx="590" cy="112" r="24" fill="#e09f24"/>
      </svg>
    `),
  },
];

export function buatMediaDariIlustrasi(id: string): Media | null {
  const temu = ILUSTRASI_BAWAAN_OFFLINE.find((x) => x.id === id);
  if (!temu) {
    return null;
  }
  return {
    jenis: 'gambar',
    data: temu.dataUrl,
    alt: temu.alt,
  };
}

/**
 * Mengurai teks isi slide Materi menjadi daftar poin rapi untuk tata letak 'poin'.
 * Mendukung pemisah baris baru maupun tanda titik koma bila ditulis satu baris.
 */
export function parsePoinMateri(isi: string): string[] {
  const bersih = isi.replace(/\r\n/g, '\n').trim();
  if (!bersih) {
    return [];
  }
  const perBaris = bersih
    .split('\n')
    .map((l) => l.replace(/^\s*(?:[-•*]|\d+[.)])\s*/, '').trim())
    .filter(Boolean);

  if (perBaris.length > 1) {
    return perBaris;
  }

  if (bersih.includes(';')) {
    return bersih
      .split(';')
      .map((s) => s.trim())
      .filter(Boolean);
  }

  return perBaris;
}

export const KATALOG_TEMPLATE_PERTEMUAN: readonly TemplatePertemuan[] = [
  {
    id: 'lengkap',
    nama: 'Pertemuan Lengkap (Materi + Kuis)',
    ringkas: 'Alur seimbang dari pembuka, penjelasan konsep, eksplorasi bertab, kuis PG, hingga kesimpulan.',
    jumlahSlide: 6,
    susunanLabel: 'Judul · Materi · Eksplorasi · Kuis PG · Podium · Kesimpulan',
  },
  {
    id: 'diskusi_kasus',
    nama: 'Diskusi & Analisis Kasus',
    ringkas: 'Cocok untuk memantik debat kelas lewat studi kasus buka-tutup dan kartu istilah kunci.',
    jumlahSlide: 5,
    susunanLabel: 'Judul · Materi Sorotan · Ungkap Kasus · Kartu Kilat · Kesimpulan',
  },
  {
    id: 'linimasa_sejarah',
    nama: 'Alur Kronologis & Linimasa',
    ringkas: 'Dirancang untuk urutan peristiwa sejarah, siklus IPA, atau tahapan proses berurutan.',
    jumlahSlide: 5,
    susunanLabel: 'Judul · Materi Poin · Linimasa · Susun Linimasa · Kesimpulan',
  },
  {
    id: 'kuis_cepat',
    nama: 'Review & Arena Kuis Cepat',
    ringkas: 'Ringkas untuk mengulang materi sebelum ulangan: kartu kilat dilanjutkan PG, Jodohkan, dan Podium.',
    jumlahSlide: 5,
    susunanLabel: 'Judul · Kartu Kilat · Kuis PG · Jodohkan · Podium',
  },
];

/**
 * Menerapkan template pedagogis ke dek yang sedang disunting tanpa mengubah ID & metadata kelas.
 */
export function terapkanTemplateKeDek(
  dekSaatIni: Pertemuan,
  idTemplate: TemplatePertemuan['id'],
): Pertemuan {
  const subjudul = `${dekSaatIni.mapel} · Kelas ${dekSaatIni.kelas} · Bab ${dekSaatIni.bab}`;
  const slideJudul: Slide = {
    id: buatIdUnik('s-judul'),
    tipe: 'judul',
    judul: dekSaatIni.judul || 'Pertemuan Baru',
    subjudul,
  };

  let slideBaru: Slide[];
  switch (idTemplate) {
    case 'lengkap':
      slideBaru = [
        slideJudul,
        {
          id: buatIdUnik('s-materi'),
          tipe: 'materi',
          judul: 'Konsep Utama',
          isi: 'Jelaskan gagasan pokok pertemuan ini secara singkat dan lugas agar mudah dipahami seluruh kelas.',
          tataLetak: 'gambar_kanan',
          gambar: buatMediaDariIlustrasi('konsep') ?? undefined,
        },
        buatSlideDefault('eksplorasi'),
        buatSlideDefault('kuis_pg'),
        buatSlideDefault('podium'),
        buatSlideDefault('kesimpulan'),
      ];
      break;
    case 'diskusi_kasus':
      slideBaru = [
        slideJudul,
        {
          id: buatIdUnik('s-materi'),
          tipe: 'materi',
          judul: 'Pertanyaan Pemantik',
          isi: 'Mengapa aturan yang disepakati bersama jauh lebih mudah ditaati dibandingkan aturan sepihak?',
          tataLetak: 'sorotan',
          catatanSorotan: 'Ajak 2–3 siswa menyampaikan pendapat awal selama 2 menit.',
        },
        buatSlideDefault('ungkap'),
        buatSlideDefault('kartu_kilat'),
        buatSlideDefault('kesimpulan'),
      ];
      break;
    case 'linimasa_sejarah':
      slideBaru = [
        slideJudul,
        {
          id: buatIdUnik('s-materi'),
          tipe: 'materi',
          judul: 'Poin Kunci Proses',
          isi: 'Tahap awal memicu perubahan penting\nTahap inti membentuk kesepakatan bersama\nTahap akhir menghasilkan dampak nyata',
          tataLetak: 'poin',
        },
        buatSlideDefault('linimasa'),
        buatSlideDefault('susun_linimasa'),
        buatSlideDefault('kesimpulan'),
      ];
      break;
    case 'kuis_cepat':
      slideBaru = [
        slideJudul,
        buatSlideDefault('kartu_kilat'),
        buatSlideDefault('kuis_pg'),
        buatSlideDefault('jodohkan'),
        buatSlideDefault('podium'),
      ];
      break;
  }

  return {
    ...dekSaatIni,
    slide: slideBaru,
  };
}
