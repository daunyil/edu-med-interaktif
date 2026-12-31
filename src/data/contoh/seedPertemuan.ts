import bpupkiJson from './bpupki.json';
import type {Pertemuan} from '../types';
import {adalahTipeArena} from '../pertemuanValidation';

const BPUPKI_LENGKAP = bpupkiJson as Pertemuan;

/**
 * 3 paket pertemuan bawaan untuk Galeri agar guru bisa langsung memilih:
 * 1. Campuran (Materi + Interaktif + Arena Game — 15 slide lengkap)
 * 2. Materi & Interaktif Murni (tanpa game sama sekali — 11 slide)
 * 3. Paket Arena Game (langsung kompetisi / latihan bersama — 5 slide)
 */
export function buatSeedPertemuan(): Pertemuan[] {
  const slideMateri = BPUPKI_LENGKAP.slide.filter((s) => !adalahTipeArena(s.tipe));
  const slideGame = BPUPKI_LENGKAP.slide.filter(
    (s) => adalahTipeArena(s.tipe) || s.tipe === 'kesimpulan',
  );

  const paketLengkap: Pertemuan = JSON.parse(JSON.stringify(BPUPKI_LENGKAP));

  const paketMateriMurni: Pertemuan = {
    ...JSON.parse(JSON.stringify(BPUPKI_LENGKAP)),
    id: 'ppkn-7-b1-p1-materi',
    pertemuan: 1,
    judul: 'Perumusan Dasar Negara (Materi & Interaktif)',
    tp: 'Peserta didik mampu menjelaskan proses perumusan Pancasila melalui eksplorasi tokoh, diskusi kasus, dan kartu kilat.',
    slide: JSON.parse(JSON.stringify(slideMateri)),
  };

  const paketArenaGame: Pertemuan = {
    ...JSON.parse(JSON.stringify(BPUPKI_LENGKAP)),
    id: 'ppkn-7-b1-p2-game',
    pertemuan: 2,
    judul: 'Arena Kuis & Tantangan BPUPKI',
    tp: 'Peserta didik mampu menguji penguasaan materi perumusan Pancasila melalui Kuis PG, Jodohkan, dan Susun Linimasa.',
    slide: JSON.parse(JSON.stringify(slideGame)),
  };

  return [paketLengkap, paketMateriMurni, paketArenaGame];
}
