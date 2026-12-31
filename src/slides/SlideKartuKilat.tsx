import {
  ChevronLeft,
  ChevronRight,
  RotateCw,
  Shuffle,
  Sparkles,
} from 'lucide-react';
import {useCallback, useEffect, useReducer} from 'react';
import {mainkanSuara} from '../audio/sfx';
import type {SlideKartuKilat} from '../data/types';
import {
  buatStateKartuKilat,
  hitungProgresKartuKilat,
  kartuKilatReducer,
} from './kartuKilatLogic';

interface SlideKartuKilatProps {
  slide: SlideKartuKilat;
  kurangiGerak?: boolean;
  adaDialogTerbuka?: boolean;
}

export function SlideKartuKilat({
  slide,
  kurangiGerak = false,
  adaDialogTerbuka = false,
}: SlideKartuKilatProps) {
  const [state, dispatch] = useReducer(
    kartuKilatReducer,
    slide.kartu,
    buatStateKartuKilat,
  );

  const progres = hitungProgresKartuKilat(state);
  const idAktif = state.urutanIds[state.indeksAktif];
  const kartuAktif =
    slide.kartu.find((k) => k.id === idAktif) ?? slide.kartu[0];

  const handleBalik = useCallback(() => {
    mainkanSuara('klik');
    dispatch({type: 'BALIK_KARTU'});
  }, []);

  const handleSebelumnya = useCallback(() => {
    if (!progres.bisaSebelumnya) {
      return;
    }
    mainkanSuara('klik');
    dispatch({type: 'SEBELUMNYA'});
  }, [progres.bisaSebelumnya]);

  const handleBerikutnya = useCallback(() => {
    if (!progres.bisaBerikutnya) {
      return;
    }
    mainkanSuara('klik');
    dispatch({type: 'BERIKUTNYA'});
  }, [progres.bisaBerikutnya]);

  const handleAcak = useCallback(() => {
    mainkanSuara('klik');
    dispatch({type: 'ACAK_URUTAN'});
  }, []);

  // Pintasan Space membalik kartu aktif selama tidak ada modal terbuka
  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (adaDialogTerbuka) {
        return;
      }
      if (event.code !== 'Space' && event.key !== ' ') {
        return;
      }
      const target = event.target as HTMLElement | null;
      if (target?.closest('button, input, textarea, [contenteditable="true"]')) {
        return;
      }
      event.preventDefault();
      handleBalik();
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [adaDialogTerbuka, handleBalik]);

  if (!kartuAktif) {
    return (
      <article className="slide-materi" aria-label={slide.judul}>
        <h1 className="t-h1 t-h1-accent">{slide.judul}</h1>
        <p className="materi-body">Belum ada kartu kilat pada slide ini.</p>
      </article>
    );
  }

  return (
    <article className="slide-kartu-kilat" aria-label={slide.judul}>
      <header className="interaktif-header">
        <div className="interaktif-title-wrap">
          <h1 className="t-h1 t-h1-accent">{slide.judul}</h1>
          {slide.subjudul && (
            <p className="interaktif-subtitle t-caption">{slide.subjudul}</p>
          )}
        </div>

        <div className="interaktif-status-group">
          <span
            className="interaktif-progress-pill t-num"
            data-complete={
              progres.total > 0 && progres.jumlahDibalik >= progres.total
                ? 'true'
                : 'false'
            }
            data-testid="kartu-dibalik-count"
          >
            {progres.jumlahDibalik}/{progres.total} dibalik
          </span>
        </div>
      </header>

      <div className="kartu-kilat-stage">
        <div
          key={kartuAktif.id}
          className="kartu-kilat-scene"
          data-flipped={state.terbalik ? 'true' : 'false'}
          data-reduced={kurangiGerak ? 'true' : 'false'}
        >
          <button
            type="button"
            className="kartu-kilat-inner"
            data-flipped={state.terbalik ? 'true' : 'false'}
            data-reduced={kurangiGerak ? 'true' : 'false'}
            aria-pressed={state.terbalik}
            aria-label={
              state.terbalik
                ? `Sisi belakang: ${kartuAktif.belakang}. Ketuk untuk kembali ke sisi depan.`
                : `Sisi depan: ${kartuAktif.depan}. Ketuk untuk membalik kartu.`
            }
            data-testid="kartu-kilat-card"
            onClick={handleBalik}
          >
            <span
              className="kartu-kilat-face kartu-kilat-front"
              aria-hidden={state.terbalik}
            >
              <span className="kartu-kilat-face-badge">
                {kartuAktif.labelDepan ?? 'Istilah'}
              </span>
              <span className="kartu-kilat-front-text">{kartuAktif.depan}</span>
              <span className="kartu-kilat-cue">
                <RotateCw size={28} strokeWidth={2.75} aria-hidden="true" />
                Ketuk kartu atau tekan Spasi untuk melihat penjelasan
              </span>
            </span>

            <span
              className="kartu-kilat-face kartu-kilat-back"
              aria-hidden={!state.terbalik}
            >
              <span className="kartu-kilat-face-badge is-back">
                {kartuAktif.labelBelakang ?? 'Penjelasan'}
              </span>
              <span className="kartu-kilat-back-text">
                {kartuAktif.belakang}
              </span>
              {kartuAktif.contoh && (
                <span className="kartu-kilat-contoh">
                  <Sparkles size={28} strokeWidth={2.75} aria-hidden="true" />
                  <span>{kartuAktif.contoh}</span>
                </span>
              )}
            </span>
          </button>
        </div>
      </div>

      {/* Bilah kontrol lokal kartu kilat (terpisah dari bilah navigasi slide di bawah) */}
      <div
        className="kartu-kilat-controls"
        role="group"
        aria-label="Kontrol kartu kilat"
      >
        <button
          type="button"
          className="kartu-ctrl-btn"
          disabled={!progres.bisaSebelumnya}
          onClick={handleSebelumnya}
        >
          <ChevronLeft size={32} strokeWidth={2.75} aria-hidden="true" />
          Kartu Sebelumnya
        </button>

        <span
          className="kartu-ctrl-counter t-num"
          aria-live="polite"
          data-testid="kartu-posisi"
        >
          Kartu {progres.nomorKartu} / {progres.total}
        </span>

        <button
          type="button"
          className="kartu-ctrl-btn is-primary"
          onClick={handleBalik}
        >
          <RotateCw size={30} strokeWidth={2.75} aria-hidden="true" />
          Balik Kartu
        </button>

        <button
          type="button"
          className="kartu-ctrl-btn"
          disabled={!progres.bisaBerikutnya}
          onClick={handleBerikutnya}
        >
          Kartu Berikutnya
          <ChevronRight size={32} strokeWidth={2.75} aria-hidden="true" />
        </button>

        <button
          type="button"
          className="kartu-ctrl-btn"
          onClick={handleAcak}
        >
          <Shuffle size={28} strokeWidth={2.75} aria-hidden="true" />
          Acak Urutan
        </button>
      </div>
    </article>
  );
}
