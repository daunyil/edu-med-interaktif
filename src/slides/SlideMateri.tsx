import type {SlideMateri as SlideMateriData} from '../data/types';

interface SlideMateriProps {
  slide: SlideMateriData;
}

export function SlideMateri({slide}: SlideMateriProps) {
  return (
    <article className="slide-materi" aria-label={slide.judul}>
      <h1 className="t-h1 t-h1-accent">{slide.judul}</h1>

      <div
        className="materi-grid"
        data-has-media={slide.gambar ? 'true' : 'false'}
      >
        <div className="materi-text-col">
          <p className="materi-body">{slide.isi}</p>
        </div>

        {slide.gambar && (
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
