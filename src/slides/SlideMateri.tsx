import {Sparkles} from 'lucide-react';
import type {SlideMateri as SlideMateriData} from '../data/types';
import {parsePoinMateri} from '../manager/editorTemplates';

interface SlideMateriProps {
  slide: SlideMateriData;
}

export function SlideMateri({slide}: SlideMateriProps) {
  const mode = slide.tataLetak ?? 'otomatis';
  const catatan = slide.catatanSorotan?.trim();

  // Variasi 1: Kotak Sorotan / Kutipan Pemantik
  if (mode === 'sorotan') {
    return (
      <article
        className="slide-materi slide-materi-sorotan"
        aria-label={slide.judul}
      >
        <h1 className="t-h1 t-h1-accent">{slide.judul}</h1>
        <div className="materi-sorotan-wrap">
          <div className="materi-sorotan-card">
            <p className="materi-sorotan-quote">{slide.isi}</p>
            {catatan && (
              <p className="materi-sorotan-note">
                <Sparkles size={24} strokeWidth={2.5} aria-hidden="true" />
                <span>{catatan}</span>
              </p>
            )}
          </div>
        </div>
      </article>
    );
  }

  // Variasi 2: Poin Berbutir (1 kolom atau berdampingan dengan gambar)
  if (mode === 'poin') {
    const daftarPoin = parsePoinMateri(slide.isi);
    const tampilPoin = daftarPoin.length > 0 ? daftarPoin : [slide.isi];

    return (
      <article
        className="slide-materi slide-materi-poin"
        aria-label={slide.judul}
      >
        <h1 className="t-h1 t-h1-accent">{slide.judul}</h1>
        <div
          className="materi-poin-layout"
          data-has-media={slide.gambar ? 'true' : 'false'}
        >
          <ol className="materi-poin-list">
            {tampilPoin.map((item, idx) => (
              <li key={idx} className="materi-poin-item">
                <span className="materi-poin-num t-num">{idx + 1}</span>
                <span className="materi-poin-text">{item}</span>
              </li>
            ))}
          </ol>

          {slide.gambar && (
            <figure className="materi-media-col materi-poin-media">
              <img
                className="materi-art-img"
                src={slide.gambar.data}
                alt={slide.gambar.alt}
              />
            </figure>
          )}
        </div>
        {catatan && (
          <p className="materi-catatan-strip">
            <Sparkles size={22} strokeWidth={2.5} aria-hidden="true" />
            <span>{catatan}</span>
          </p>
        )}
      </article>
    );
  }

  // Variasi 3: Teks Fokus (tanpa gambar, atau dipaksa 'fokus')
  if (!slide.gambar || mode === 'fokus') {
    const jumlahKata = slide.isi.trim().split(/\s+/).filter(Boolean).length;
    const adalahRingkas = jumlahKata <= 40;
    const adalahPernyataanFokus =
      mode === 'otomatis' &&
      !catatan &&
      slide.judul.trim().length <= 16 &&
      jumlahKata <= 12;

    if (adalahPernyataanFokus) {
      return (
        <article className="slide-materi-fokus" aria-label={slide.judul}>
          <h1 className="t-h1 slide-fokus-title">{slide.judul}</h1>
          <div className="materi-fokus-card">
            <p className="materi-fokus-statement">{slide.isi}</p>
          </div>
        </article>
      );
    }

    return (
      <article
        className="slide-materi slide-materi-teks"
        aria-label={slide.judul}
      >
        <h1 className="t-h1 t-h1-accent">{slide.judul}</h1>
        <div className="materi-teks-wrap">
          <div className="materi-teks-card">
            <p
              className={
                adalahRingkas ? 'materi-teks-body is-fokus' : 'materi-teks-body'
              }
            >
              {slide.isi}
            </p>
            {catatan && (
              <p className="materi-catatan-strip">
                <Sparkles size={22} strokeWidth={2.5} aria-hidden="true" />
                <span>{catatan}</span>
              </p>
            )}
          </div>
        </div>
      </article>
    );
  }

  // Variasi 4: Dua Kolom dengan Gambar (kanan atau kiri)
  const gambarDiKiri = mode === 'gambar_kiri';

  return (
    <article className="slide-materi" aria-label={slide.judul}>
      <h1 className="t-h1 t-h1-accent">{slide.judul}</h1>

      <div
        className="materi-grid"
        data-has-media="true"
        data-media-side={gambarDiKiri ? 'left' : 'right'}
      >
        {gambarDiKiri && (
          <figure className="materi-media-col">
            <img
              className="materi-art-img"
              src={slide.gambar.data}
              alt={slide.gambar.alt}
            />
          </figure>
        )}

        <div className="materi-text-col">
          <p className="materi-body">{slide.isi}</p>
          {catatan && (
            <p className="materi-catatan-strip">
              <Sparkles size={22} strokeWidth={2.5} aria-hidden="true" />
              <span>{catatan}</span>
            </p>
          )}
        </div>

        {!gambarDiKiri && (
          <figure className="materi-media-col">
            <img
              className="materi-art-img"
              src={slide.gambar.data}
              alt={slide.gambar.alt}
            />
          </figure>
        )}
      </div>
    </article>
  );
}
