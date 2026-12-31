import {Check, CheckCircle2, Lightbulb} from 'lucide-react';
import {useEffect, useReducer, useRef} from 'react';
import {mainkanSuara} from '../audio/sfx';
import type {SlideEksplorasi} from '../data/types';
import {
  buatStateEksplorasi,
  eksplorasiReducer,
  hitungProgresEksplorasi,
} from './eksplorasiLogic';

interface SlideEksplorasiProps {
  slide: SlideEksplorasi;
}

export function SlideEksplorasi({slide}: SlideEksplorasiProps) {
  const [state, dispatch] = useReducer(
    eksplorasiReducer,
    slide.tab,
    buatStateEksplorasi,
  );
  const sfxSelesaiDiputarRef = useRef(false);

  const progres = hitungProgresEksplorasi(state, slide.tab);
  const tabAktif =
    slide.tab.find((t) => t.id === state.tabAktifId) ?? slide.tab[0];

  useEffect(() => {
    if (state.baruSelesaiSemua && !sfxSelesaiDiputarRef.current) {
      sfxSelesaiDiputarRef.current = true;
      mainkanSuara('benar');
    }
  }, [state.baruSelesaiSemua]);

  const handlePilihTab = (tabId: string) => {
    if (tabId === state.tabAktifId) {
      return;
    }
    mainkanSuara('klik');
    dispatch({type: 'PILIH_TAB', tabId, daftarTab: slide.tab});
  };

  return (
    <article className="slide-eksplorasi" aria-label={slide.judul}>
      <header className="interaktif-header">
        <div className="interaktif-title-wrap">
          <h1 className="t-h1 t-h1-accent">{slide.judul}</h1>
          {(slide.subjudul || slide.petunjuk) && (
            <p className="interaktif-subtitle t-caption">
              {slide.subjudul ?? slide.petunjuk}
            </p>
          )}
        </div>

        <div className="interaktif-status-group">
          {progres.semuaDibahas && (
            <span
              className="interaktif-done-badge"
              role="status"
              aria-live="polite"
              data-testid="eksplorasi-selesai-badge"
            >
              <CheckCircle2 size={32} strokeWidth={2.75} aria-hidden="true" />
              Semua bagian telah dibahas ✓
            </span>
          )}
          <span
            className="interaktif-progress-pill t-num"
            data-complete={progres.semuaDibahas ? 'true' : 'false'}
            data-testid="eksplorasi-progress"
          >
            {progres.dikunjungi}/{progres.total} ✓
          </span>
        </div>
      </header>

      <div
        className="eksplorasi-tabs"
        role="tablist"
        aria-label={`Bagian materi ${slide.judul}`}
      >
        {slide.tab.map((tab) => {
          const aktif = tab.id === tabAktif?.id;
          const dikunjungi = state.tabDikunjungi.includes(tab.id);
          return (
            <button
              key={tab.id}
              type="button"
              role="tab"
              id={`tab-${slide.id}-${tab.id}`}
              aria-selected={aktif}
              aria-controls={`panel-${slide.id}-${tab.id}`}
              className="eksplorasi-tab-btn"
              data-active={aktif ? 'true' : 'false'}
              data-visited={dikunjungi ? 'true' : 'false'}
              onClick={() => handlePilihTab(tab.id)}
            >
              <span className="eksplorasi-tab-label">{tab.label}</span>
              <span
                className="eksplorasi-tab-check"
                data-visited={dikunjungi ? 'true' : 'false'}
                aria-hidden="true"
              >
                {dikunjungi ? <Check size={28} strokeWidth={3.5} /> : '○'}
              </span>
            </button>
          );
        })}
      </div>

      {tabAktif && (
        <section
          key={tabAktif.id}
          role="tabpanel"
          id={`panel-${slide.id}-${tabAktif.id}`}
          aria-labelledby={`tab-${slide.id}-${tabAktif.id}`}
          className="eksplorasi-panel"
          data-testid="eksplorasi-panel"
        >
          <div className="eksplorasi-panel-main">
            <h2 className="t-h2 eksplorasi-panel-title">
              {tabAktif.judulKonten}
            </h2>
            <p className="eksplorasi-ringkasan">{tabAktif.ringkasan}</p>

            <ul className="eksplorasi-poin-list">
              {tabAktif.poin.map((poin, idx) => (
                <li key={idx} className="eksplorasi-poin-item">
                  <span className="eksplorasi-poin-dot" aria-hidden="true">
                    {idx + 1}
                  </span>
                  <span className="eksplorasi-poin-text">{poin}</span>
                </li>
              ))}
            </ul>
          </div>

          {tabAktif.sorotan && (
            <aside className="eksplorasi-sorotan" aria-label="Sorotan penting">
              <span className="eksplorasi-sorotan-icon" aria-hidden="true">
                <Lightbulb size={36} strokeWidth={2.75} />
              </span>
              <p className="eksplorasi-sorotan-text">{tabAktif.sorotan}</p>
            </aside>
          )}
        </section>
      )}
    </article>
  );
}
