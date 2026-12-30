import {Calendar} from 'lucide-react';
import {useReducer} from 'react';
import {mainkanSuara} from '../audio/sfx';
import type {SlideLinimasa as SlideLinimasaData} from '../data/types';
import {
  ambilPeristiwaAktif,
  buatStateLinimasa,
  hitungRasioGarisLinimasa,
  linimasaReducer,
} from './linimasa';

interface SlideLinimasaProps {
  slide: SlideLinimasaData;
}

export function SlideLinimasa({slide}: SlideLinimasaProps) {
  const [state, dispatch] = useReducer(
    linimasaReducer,
    slide.titik,
    (titik) => buatStateLinimasa(titik, null),
  );

  const peristiwaAktif = ambilPeristiwaAktif(state);
  const rasioGaris = hitungRasioGarisLinimasa(
    state.indeksAktif,
    state.titik.length,
  );

  const handlePilihTitik = (indeks: number) => {
    mainkanSuara('klik');
    dispatch({type: 'PILIH', indeks});
  };

  return (
    <article className="slide-linimasa" aria-label={slide.judul}>
      <h1 className="t-h1 t-h1-accent">{slide.judul}</h1>

      <div className="linimasa-track-wrap">
        <div className="linimasa-line-base" aria-hidden="true">
          <div
            className="linimasa-line-fill"
            style={{transform: `scaleX(${rasioGaris})`}}
          />
        </div>

        <div
          className="linimasa-nodes"
          style={{
            gridTemplateColumns: `repeat(${Math.max(1, state.titik.length)}, minmax(0, 1fr))`,
          }}
        >
          {state.titik.map((item, indeks) => {
            const aktif = state.indeksAktif === indeks;
            const dilewati =
              state.indeksAktif !== null && indeks <= state.indeksAktif;

            return (
              <div
                key={`${item.urutan}-${item.label}`}
                className="linimasa-node"
              >
                <span
                  className="linimasa-dot"
                  data-passed={dilewati ? 'true' : 'false'}
                  data-active={aktif ? 'true' : 'false'}
                  aria-hidden="true"
                />
                <button
                  type="button"
                  className="pid-btn linimasa-btn"
                  data-variant={aktif ? 'aksen' : 'ghost'}
                  data-active={aktif ? 'true' : 'false'}
                  aria-pressed={aktif}
                  onClick={() => handlePilihTitik(indeks)}
                >
                  {item.label}
                </button>
              </div>
            );
          })}
        </div>
      </div>

      <section
        className="linimasa-detail"
        data-has-active={peristiwaAktif !== null ? 'true' : 'false'}
        aria-live="polite"
        data-testid="linimasa-keterangan"
      >
        {peristiwaAktif ? (
          <>
            <div className="linimasa-detail-head">
              <Calendar size={32} strokeWidth={3} aria-hidden="true" />
              <span>{peristiwaAktif.label}</span>
            </div>
            <p className="linimasa-detail-text">{peristiwaAktif.keterangan}</p>
          </>
        ) : (
          <p className="linimasa-detail-idle">
            Ketuk tanggal di atas untuk membuka peristiwa.
          </p>
        )}
      </section>
    </article>
  );
}
