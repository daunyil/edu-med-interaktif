import {Check, MessageCircleQuestion} from 'lucide-react';
import type {SlideKesimpulan as SlideKesimpulanData} from '../data/types';

interface SlideKesimpulanProps {
  slide: SlideKesimpulanData;
}

export function SlideKesimpulan({slide}: SlideKesimpulanProps) {
  return (
    <article className="slide-kesimpulan" aria-label={slide.judul}>
      <h1 className="t-h1 t-h1-accent">{slide.judul}</h1>

      <ul className="kesimpulan-list">
        {slide.poin.map((poin, idx) => (
          <li key={idx} className="kesimpulan-item">
            <span className="kesimpulan-badge" aria-hidden="true">
              <Check size={32} strokeWidth={3} />
            </span>
            <span className="kesimpulan-text">{poin}</span>
          </li>
        ))}
      </ul>

      {slide.refleksi && (
        <section
          className="refleksi-card"
          aria-labelledby={`refleksi-title-${slide.id}`}
        >
          <div
            className="refleksi-head"
            id={`refleksi-title-${slide.id}`}
          >
            <MessageCircleQuestion size={32} strokeWidth={3} aria-hidden="true" />
            <span>Refleksi</span>
          </div>
          <p className="refleksi-text">{slide.refleksi}</p>
        </section>
      )}
    </article>
  );
}
