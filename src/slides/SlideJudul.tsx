import {Target} from 'lucide-react';
import type {Pertemuan, SlideJudul as SlideJudulData} from '../data/types';

interface SlideJudulProps {
  slide: SlideJudulData;
  pertemuan: Pertemuan;
}

export function SlideJudul({slide, pertemuan}: SlideJudulProps) {
  return (
    <article className="slide-judul" aria-label={slide.judul}>
      <div className="slide-judul-head">
        {slide.subjudul && (
          <p className="slide-judul-sub">{slide.subjudul}</p>
        )}
        <h1 className="t-display slide-judul-title">{slide.judul}</h1>
      </div>

      <section
        className="tp-card"
        aria-labelledby={`tp-heading-${slide.id}`}
      >
        <div className="tp-label-row" id={`tp-heading-${slide.id}`}>
          <Target size={32} strokeWidth={3} aria-hidden="true" />
          <span>Tujuan Pembelajaran</span>
        </div>
        <p className="tp-text">{pertemuan.tp}</p>
      </section>
    </article>
  );
}
