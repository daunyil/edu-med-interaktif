import type {SlideMateri as SlideMateriData} from '../data/types';

interface SlideMateriProps {
  slide: SlideMateriData;
}

export function SlideMateri({slide}: SlideMateriProps) {
  if (!slide.gambar) {
    const adalahPernyataanFokus =
      slide.judul.trim().length <= 16 && slide.isi.trim().length <= 60;

    if (adalahPernyataanFokus) {
      return (
        <article
          className="slide-materi-fokus"
          aria-label={slide.judul}
        >
          <h1 className="t-display slide-fokus-title">{slide.judul}</h1>
          <div className="materi-fokus-card">
            <p className="materi-fokus-statement">{slide.isi}</p>
          </div>
        </article>
      );
    }

    return (
      <article className="slide-materi slide-materi-teks" aria-label={slide.judul}>
        <h1 className="t-h1 t-h1-accent">{slide.judul}</h1>
        <div className="materi-teks-wrap">
          <div className="materi-teks-card">
            <p className="materi-teks-body">{slide.isi}</p>
          </div>
        </div>
      </article>
    );
  }

  return (
    <article className="slide-materi" aria-label={slide.judul}>
      <h1 className="t-h1 t-h1-accent">{slide.judul}</h1>

      <div className="materi-grid" data-has-media="true">
        <div className="materi-text-col">
          <p className="materi-body">{slide.isi}</p>
        </div>

        <figure className="materi-media-col">
          <img
            className="materi-art-img"
            src={slide.gambar.data}
            alt={slide.gambar.alt}
          />
        </figure>
      </div>
    </article>
  );
}
