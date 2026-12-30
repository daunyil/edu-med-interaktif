import type {SlideMedia as SlideMediaData} from '../data/types';

interface SlideMediaProps {
  slide: SlideMediaData;
}

export function SlideMedia({slide}: SlideMediaProps) {
  return (
    <article className="slide-media" aria-label={slide.judul}>
      <h1 className="t-h1 t-h1-accent">{slide.judul}</h1>

      <figure className="media-stage-frame">
        {slide.media.jenis === 'video' ? (
          <video
            className="media-stage-el"
            src={slide.media.data}
            controls
            aria-label={slide.media.alt}
          />
        ) : (
          <img
            className="media-stage-el"
            src={slide.media.data}
            alt={slide.media.alt}
          />
        )}
      </figure>
    </article>
  );
}
