import {
  ArrowRight,
  Check,
  ChevronLeft,
  ChevronRight,
  Compass,
  MapPin,
  RotateCcw,
} from 'lucide-react';
import {useEffect, useReducer, type CSSProperties} from 'react';
import {mainkanSuara} from '../audio/sfx';
import type {IkonPengelana, SlideHotspot as SlideHotspotData} from '../data/types';
import {
  buatStateHotspotAwal,
  hitungProgresHotspot,
  hotspotReducer,
} from './hotspotLogic';

export const META_IKON_PENGELANA: ReadonlyArray<{
  id: IkonPengelana;
  label: string;
}> = [
  {id: 'pesawat', label: 'Pesawat'},
  {id: 'kapal', label: 'Kapal'},
  {id: 'roket', label: 'Roket'},
  {id: 'tetes_air', label: 'Tetes Air'},
  {id: 'penjelajah', label: 'Penjelajah'},
];

/**
 * 5 ikon penjelajah vektor 100% offline.
 * Seluruh ikon diorientasikan menghadap ke kanan (0°) agar rotasi atan2
 * selalu mengarah akurat ke destinasi berikutnya.
 */
export function IkonPengelanaSvg({
  ikon,
  ukuran = 36,
}: {
  ikon: IkonPengelana;
  ukuran?: number;
}) {
  switch (ikon) {
    case 'pesawat':
      return (
        <svg
          width={ukuran}
          height={ukuran}
          viewBox="0 0 48 48"
          fill="none"
          aria-hidden="true"
        >
          <path
            d="M44 24L8 9L14 22L28 24L14 26L8 39L44 24Z"
            fill="#FFFFFF"
            stroke="#14213D"
            strokeWidth="3"
            strokeLinejoin="round"
          />
          <path d="M14 24H30" stroke="#F2B705" strokeWidth="3" strokeLinecap="round" />
        </svg>
      );
    case 'kapal':
      return (
        <svg
          width={ukuran}
          height={ukuran}
          viewBox="0 0 48 48"
          fill="none"
          aria-hidden="true"
        >
          <path
            d="M7 27H41L36 37H12L7 27Z"
            fill="#FFFFFF"
            stroke="#14213D"
            strokeWidth="3"
            strokeLinejoin="round"
          />
          <path
            d="M21 10L35 24H21V10Z"
            fill="#F2B705"
            stroke="#14213D"
            strokeWidth="2.8"
            strokeLinejoin="round"
          />
          <path
            d="M19 14L11 24H19V14Z"
            fill="#E9F2F8"
            stroke="#14213D"
            strokeWidth="2.6"
            strokeLinejoin="round"
          />
        </svg>
      );
    case 'roket':
      return (
        <svg
          width={ukuran}
          height={ukuran}
          viewBox="0 0 48 48"
          fill="none"
          aria-hidden="true"
        >
          <path
            d="M14 19L7 14L10 24L7 34L14 29"
            fill="#F2B705"
            stroke="#14213D"
            strokeWidth="2.6"
            strokeLinejoin="round"
          />
          <path
            d="M14 18C22 14 34 15 43 24C34 33 22 34 14 30V18Z"
            fill="#FFFFFF"
            stroke="#14213D"
            strokeWidth="3"
            strokeLinejoin="round"
          />
          <circle cx="28" cy="24" r="4.5" fill="#C94434" stroke="#14213D" strokeWidth="2.2" />
        </svg>
      );
    case 'tetes_air':
      return (
        <svg
          width={ukuran}
          height={ukuran}
          viewBox="0 0 48 48"
          fill="none"
          aria-hidden="true"
        >
          <path
            d="M42 24C34 16 25 11 17 11C10.5 11 6 16.5 6 24C6 31.5 10.5 37 17 37C25 37 34 32 42 24Z"
            fill="#E2F5FF"
            stroke="#14213D"
            strokeWidth="3"
            strokeLinejoin="round"
          />
          <path
            d="M15 18C12 19.5 11 22 11.5 25"
            stroke="#2D6FA3"
            strokeWidth="3"
            strokeLinecap="round"
          />
          <circle cx="24" cy="24" r="3.5" fill="#2D6FA3" />
        </svg>
      );
    case 'penjelajah':
      return (
        <svg
          width={ukuran}
          height={ukuran}
          viewBox="0 0 48 48"
          fill="none"
          aria-hidden="true"
        >
          <circle
            cx="21"
            cy="24"
            r="14"
            fill="#FFFFFF"
            stroke="#14213D"
            strokeWidth="3"
          />
          <polygon
            points="43,24 23,15 27,24 23,33"
            fill="#F2B705"
            stroke="#14213D"
            strokeWidth="2.6"
            strokeLinejoin="round"
          />
          <circle cx="21" cy="24" r="4" fill="#C94434" />
        </svg>
      );
  }
}

interface SlideHotspotProps {
  slide: SlideHotspotData;
  kurangiGerak?: boolean;
}

export function SlideHotspot({
  slide,
  kurangiGerak = false,
}: SlideHotspotProps) {
  const [state, dispatch] = useReducer(
    hotspotReducer,
    slide.titik,
    buatStateHotspotAwal,
  );

  // Pastikan indeks aman jika daftar titik berubah di pratinjau langsung editor
  useEffect(() => {
    if (state.total !== slide.titik.length) {
      dispatch({type: 'RESET', titik: slide.titik});
    }
  }, [state.total, slide.titik]);

  const titik = slide.titik;
  const indeksAman =
    titik.length > 0 ? Math.min(state.indeksAktif, titik.length - 1) : 0;
  const titikAktif = titik[indeksAman];
  const progres = hitungProgresHotspot({
    ...state,
    total: titik.length,
  });
  const modePerjalanan = slide.mode === 'perjalanan';
  const ikonAktif: IkonPengelana = slide.ikonPengelana ?? 'pesawat';
  const diTitikTerakhir = titik.length > 0 && indeksAman === titik.length - 1;

  const garisRutePenuh = titik.map((t) => `${t.x},${t.y}`).join(' ');
  const titikRuteAktif = titik
    .slice(0, indeksAman + 1)
    .map((t) => `${t.x},${t.y}`)
    .join(' ');

  return (
    <article
      className="slide-hotspot"
      aria-label={slide.judul}
      data-mode={slide.mode}
      data-reduced={kurangiGerak ? 'true' : 'false'}
      data-testid="slide-hotspot"
    >
      <header className="interaktif-header">
        <div className="interaktif-title-wrap">
          <h1 className="t-h1 t-h1-accent">{slide.judul}</h1>
          {slide.subjudul && (
            <p className="interaktif-subtitle">{slide.subjudul}</p>
          )}
        </div>

        <div className="interaktif-status-group">
          <span className="hotspot-mode-badge" data-mode={slide.mode}>
            {modePerjalanan ? (
              <>
                <Compass size={26} strokeWidth={2.75} aria-hidden="true" />
                Peta Perjalanan
              </>
            ) : (
              <>
                <MapPin size={26} strokeWidth={2.75} aria-hidden="true" />
                Label Diagram
              </>
            )}
          </span>
          <span
            className="interaktif-progress-pill t-num"
            data-complete={progres.selesai ? 'true' : 'false'}
            data-testid="hotspot-progress"
            aria-live="polite"
          >
            {progres.dikunjungi}/{progres.total} ✓
          </span>
        </div>
      </header>

      <div className="hotspot-grid">
        {/* KIRI: KANVAS GAMBAR + RUTE + PIN + IKON PENJELAJAH */}
        <section
          className="hotspot-stage-card"
          aria-label={
            modePerjalanan
              ? 'Peta perjalanan interaktif'
              : 'Gambar berlabel interaktif'
          }
        >
          <div className="hotspot-canvas-wrap">
            {slide.gambar?.data ? (
              <img
                src={slide.gambar.data}
                alt={slide.gambar.alt || slide.judul}
                className="hotspot-bg-img"
                draggable={false}
              />
            ) : (
              <div className="hotspot-bg-empty">Gambar belum dipilih</div>
            )}

            {/* Garis Rute Otomatis (khusus Mode Perjalanan) */}
            {modePerjalanan && titik.length >= 2 && (
              <svg
                className="hotspot-route-svg"
                viewBox="0 0 100 100"
                preserveAspectRatio="none"
                aria-hidden="true"
                data-testid="hotspot-route-svg"
              >
                <polyline
                  points={garisRutePenuh}
                  className="hotspot-route-base"
                />
                {indeksAman > 0 && (
                  <polyline
                    points={titikRuteAktif}
                    className="hotspot-route-visited"
                  />
                )}
              </svg>
            )}

            {/* Pin Titik Interaktif */}
            {titik.map((pt, idx) => {
              const aktif = idx === indeksAman;
              const dikunjungi = state.dikunjungi.includes(idx);
              const posisi: CSSProperties = {
                left: `${pt.x}%`,
                top: `${pt.y}%`,
              };
              return (
                <button
                  key={pt.id || `pt-${idx}`}
                  type="button"
                  className="hotspot-pin"
                  style={posisi}
                  data-active={aktif ? 'true' : 'false'}
                  data-visited={dikunjungi ? 'true' : 'false'}
                  data-testid={`hotspot-pin-${idx}`}
                  aria-pressed={aktif}
                  aria-label={`Titik ${idx + 1}: ${pt.label}`}
                  onClick={() => {
                    mainkanSuara('klik');
                    dispatch({type: 'PILIH_TITIK', indeks: idx, titik});
                  }}
                >
                  <span className="hotspot-pin-core t-num">
                    {dikunjungi && !aktif ? (
                      <Check size={24} strokeWidth={3.5} aria-hidden="true" />
                    ) : (
                      idx + 1
                    )}
                  </span>
                  <span className="hotspot-pin-tag">{pt.label}</span>
                </button>
              );
            })}

            {/* Ikon Penjelajah Melayang + Rotasi Otomatis (khusus Mode Perjalanan) */}
            {modePerjalanan && titikAktif && (
              <div
                className="hotspot-traveler"
                data-reduced={kurangiGerak ? 'true' : 'false'}
                data-icon={ikonAktif}
                data-angle={state.sudutDeg}
                data-testid="hotspot-traveler"
                style={{
                  left: `${titikAktif.x}%`,
                  top: `${titikAktif.y}%`,
                }}
                aria-hidden="true"
              >
                <div className="hotspot-traveler-float">
                  <div
                    className="hotspot-traveler-rotator"
                    style={{transform: `rotate(${state.sudutDeg}deg)`}}
                  >
                    <IkonPengelanaSvg ikon={ikonAktif} ukuran={44} />
                  </div>
                </div>
              </div>
            )}
          </div>
        </section>

        {/* KANAN: KARTU PENJELASAN & NAVIGASI DESTINASI */}
        <aside
          className="hotspot-detail-card"
          aria-live="polite"
          data-testid="hotspot-detail-card"
        >
          {titikAktif ? (
            <>
              <div className="hotspot-detail-main">
                <div className="hotspot-detail-eyebrow">
                  <span className="hotspot-step-chip t-num">
                    {modePerjalanan ? 'Destinasi' : 'Titik'} {indeksAman + 1} /{' '}
                    {titik.length}
                  </span>
                  {titikAktif.sublabel && (
                    <span className="hotspot-sublabel-chip">
                      {titikAktif.sublabel}
                    </span>
                  )}
                </div>

                <h2
                  className="t-h2 hotspot-detail-title"
                  data-testid="hotspot-active-title"
                >
                  {titikAktif.label}
                </h2>

                <p className="hotspot-detail-body">{titikAktif.keterangan}</p>
              </div>

              <div className="hotspot-detail-footer">
                {/* Strip indikator semua titik */}
                <div
                  className="hotspot-dots-row"
                  role="tablist"
                  aria-label="Daftar titik hotspot"
                >
                  {titik.map((pt, idx) => {
                    const aktif = idx === indeksAman;
                    const sudah = state.dikunjungi.includes(idx);
                    return (
                      <button
                        key={pt.id || `dot-${idx}`}
                        type="button"
                        role="tab"
                        aria-selected={aktif}
                        className="hotspot-dot-btn t-num"
                        data-active={aktif ? 'true' : 'false'}
                        data-visited={sudah ? 'true' : 'false'}
                        onClick={() => {
                          mainkanSuara('klik');
                          dispatch({type: 'PILIH_TITIK', indeks: idx, titik});
                        }}
                      >
                        {idx + 1}
                      </button>
                    );
                  })}
                </div>

                {/* Tombol Aksi Navigasi Titik / Destinasi */}
                <div className="hotspot-nav-actions">
                  <button
                    type="button"
                    className="hotspot-nav-prev"
                    aria-label={
                      modePerjalanan
                        ? 'Destinasi sebelumnya'
                        : 'Titik sebelumnya'
                    }
                    onClick={() => {
                      mainkanSuara('klik');
                      dispatch({type: 'DESTINASI_SEBELUMNYA', titik});
                    }}
                  >
                    <ChevronLeft size={30} strokeWidth={2.75} aria-hidden="true" />
                  </button>

                  {modePerjalanan ? (
                    <button
                      type="button"
                      className="hotspot-nav-next"
                      data-testid="btn-hotspot-next"
                      onClick={() => {
                        mainkanSuara('klik');
                        dispatch({type: 'DESTINASI_BERIKUTNYA', titik});
                      }}
                    >
                      {diTitikTerakhir ? (
                        <>
                          <RotateCcw size={28} strokeWidth={2.75} aria-hidden="true" />
                          Ulangi Rute
                        </>
                      ) : (
                        <>
                          Destinasi Berikutnya
                          <ArrowRight size={28} strokeWidth={2.75} aria-hidden="true" />
                        </>
                      )}
                    </button>
                  ) : (
                    <button
                      type="button"
                      className="hotspot-nav-next"
                      data-testid="btn-hotspot-next"
                      onClick={() => {
                        mainkanSuara('klik');
                        dispatch({type: 'DESTINASI_BERIKUTNYA', titik});
                      }}
                    >
                      Titik Berikutnya
                      <ChevronRight size={28} strokeWidth={2.75} aria-hidden="true" />
                    </button>
                  )}
                </div>
              </div>
            </>
          ) : (
            <p className="hotspot-detail-body">Belum ada titik hotspot.</p>
          )}
        </aside>
      </div>
    </article>
  );
}
