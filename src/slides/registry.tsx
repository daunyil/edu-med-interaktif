import type {ReactElement} from 'react';
import type {Pertemuan, Slide} from '../data/types';
import {SlideJudul} from './SlideJudul';
import {SlideMateri} from './SlideMateri';

export function renderSlide(slide: Slide, pertemuan: Pertemuan): ReactElement {
  switch (slide.tipe) {
    case 'judul':
      return <SlideJudul slide={slide} pertemuan={pertemuan} />;
    case 'materi':
      return <SlideMateri slide={slide} />;
    default:
      return (
        <article className="slide-materi" aria-label={slide.judul}>
          <h1 className="t-h1 t-h1-accent">{slide.judul}</h1>
          <p className="materi-body">
            Tipe slide ini akan diaktifkan pada tahap berikutnya.
          </p>
        </article>
      );
  }
}
