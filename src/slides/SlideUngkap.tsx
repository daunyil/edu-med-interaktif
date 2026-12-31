import {Check, Eye, EyeOff} from 'lucide-react';
import {useReducer} from 'react';
import {mainkanSuara} from '../audio/sfx';
import type {SlideUngkap} from '../data/types';
import {
  buatStateUngkap,
  hitungProgresUngkap,
  ungkapReducer,
} from './ungkapLogic';

interface SlideUngkapProps {
  slide: SlideUngkap;
}

export function SlideUngkap({slide}: SlideUngkapProps) {
  const [state, dispatch] = useReducer(ungkapReducer, undefined, buatStateUngkap);
  const progres = hitungProgresUngkap(state, slide.item);
  const jumlahKolom = slide.item.length === 3 ? '3' : '2';

  const handleToggleItem = (itemId: string) => {
    mainkanSuara('klik');
    dispatch({type: 'TOGGLE_ITEM', itemId, daftarItem: slide.item});
  };

  const handleToggleSemua = () => {
    mainkanSuara('klik');
    if (progres.semuaTerbuka) {
      dispatch({type: 'TUTUP_SEMUA'});
    } else {
      dispatch({type: 'BUKA_SEMUA', daftarItem: slide.item});
    }
  };

  return (
    <article className="slide-ungkap" aria-label={slide.judul}>
      <header className="interaktif-header">
        <div className="interaktif-title-wrap">
          <h1 className="t-h1 t-h1-accent">{slide.judul}</h1>
          {(slide.konteks || slide.subjudul) && (
            <p className="interaktif-subtitle t-caption">
              {slide.konteks ?? slide.subjudul}
            </p>
          )}
        </div>

        <div className="interaktif-status-group">
          <span
            className="interaktif-progress-pill t-num"
            data-complete={progres.semuaTerbuka ? 'true' : 'false'}
            data-testid="ungkap-progress"
          >
            {progres.terungkap}/{progres.total} terungkap
          </span>

          <button
            type="button"
            className="ungkap-toggle-all-btn"
            data-active={progres.semuaTerbuka ? 'true' : 'false'}
            data-testid="ungkap-toggle-all"
            onClick={handleToggleSemua}
          >
            {progres.semuaTerbuka ? (
              <>
                <EyeOff size={28} strokeWidth={2.75} aria-hidden="true" />
                Tutup Semua
              </>
            ) : (
              <>
                <Eye size={28} strokeWidth={2.75} aria-hidden="true" />
                Buka Semua
              </>
            )}
          </button>
        </div>
      </header>

      <div
        className="ungkap-grid"
        data-cols={jumlahKolom}
        data-count={slide.item.length}
      >
        {slide.item.map((item, idx) => {
          const terbuka = state.terbukaIds.includes(item.id);
          return (
            <button
              key={item.id}
              type="button"
              className="ungkap-card"
              data-open={terbuka ? 'true' : 'false'}
              aria-expanded={terbuka}
              data-testid={`ungkap-card-${item.id}`}
              onClick={() => handleToggleItem(item.id)}
            >
              <span className="ungkap-card-top">
                <span className="ungkap-card-tag">
                  {item.labelKartu ?? `Kasus ${idx + 1}`}
                </span>
                <span
                  className="ungkap-card-state"
                  data-open={terbuka ? 'true' : 'false'}
                >
                  {terbuka ? (
                    <>
                      <Check size={24} strokeWidth={3.5} aria-hidden="true" />
                      Terungkap
                    </>
                  ) : (
                    'Ketuk untuk mengungkap'
                  )}
                </span>
              </span>

              <span className="ungkap-card-question">{item.pertanyaan}</span>

              <span
                className="ungkap-card-answer-slot"
                data-open={terbuka ? 'true' : 'false'}
              >
                {terbuka ? (
                  <span className="ungkap-card-answer">{item.jawaban}</span>
                ) : (
                  <span className="ungkap-card-placeholder" aria-hidden="true">
                    <Eye size={32} strokeWidth={2.5} />
                    Diskusikan bersama kelas, lalu ketuk kartu ini
                  </span>
                )}
              </span>
            </button>
          );
        })}
      </div>
    </article>
  );
}
