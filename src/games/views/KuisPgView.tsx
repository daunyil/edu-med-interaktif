import {
  Check,
  ChevronRight,
  HelpCircle,
  List,
  Maximize2,
  Minimize2,
  Pause,
  Play,
  RotateCcw,
  Undo2,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import {
  useCallback,
  useEffect,
  useReducer,
  useRef,
  useState,
  type CSSProperties,
} from 'react';
import {hentikanSemuaSuara, mainkanSuara} from '../../audio/sfx';
import type {SlideKuisPg} from '../../data/types';
import {
  ambilIndeksTimBermain,
  buatStatePgAwal,
  hitungSisaWaktuMs,
  pgReducer,
  type PgGameState,
} from '../logic/pgEngine';
import {AturTimView} from './AturTimView';

const LABEL_OPSI = ['A', 'B', 'C', 'D'] as const;

export interface KontrolGuruArena {
  bisu: boolean;
  onToggleBisu: () => void;
  kurangiGerak: boolean;
  layarPenuh: boolean;
  onToggleLayarPenuh: () => void;
  onBukaDaftarSlide: () => void;
  onBukaPanduan: () => void;
  onLanjutSlideBerikutnya: () => void;
  bisaLanjutSlide: boolean;
}

interface KuisPgViewProps {
  slide: SlideKuisPg;
  kontrol: KontrolGuruArena;
  onStatusBermainBerubah?: (sedangBermain: boolean) => void;
}

function judulHasilSoal(state: PgGameState): {
  label: string;
  nada: 'benar' | 'salah';
} {
  const hasil = state.hasilSoal;
  if (!hasil) {
    return {label: '', nada: 'salah'};
  }
  switch (hasil.jenis) {
    case 'benar_utama':
      return {label: `Benar! +${hasil.totalPoin}`, nada: 'benar'};
    case 'rebut_berhasil':
      return {label: `Rebut Berhasil! +${hasil.totalPoin}`, nada: 'benar'};
    case 'waktu_habis_tanpa_rebut':
    case 'rebut_waktu_habis':
      return {label: 'Waktu Habis', nada: 'salah'};
    case 'salah_tanpa_rebut':
    case 'rebut_gagal':
      return {label: 'Belum Tepat', nada: 'salah'};
  }
}

export function KuisPgView({
  slide,
  kontrol,
  onStatusBermainBerubah,
}: KuisPgViewProps) {
  const [state, dispatch] = useReducer(
    pgReducer,
    slide.soal,
    buatStatePgAwal,
  );
  const [sisaMsTampil, setSisaMsTampil] = useState(state.timerSisaMs);
  const detikTikTerakhirRef = useRef<number | null>(null);
  const faseSebelumnyaRef = useRef(state.fase);

  const sedangBermain = state.fase !== 'atur_tim' && state.fase !== 'selesai';

  useEffect(() => {
    onStatusBermainBerubah?.(sedangBermain);
    return () => {
      onStatusBermainBerubah?.(false);
    };
  }, [onStatusBermainBerubah, sedangBermain]);

  // Bersihkan suara saat komponen unmount (misal pindah slide)
  useEffect(() => {
    return () => {
      hentikanSemuaSuara();
    };
  }, []);

  // Transisi otomatis fase umumkan -> menjawab (spanduk sapuan 800ms)
  useEffect(() => {
    if (state.fase !== 'umumkan') {
      return;
    }
    if (faseSebelumnyaRef.current !== 'umumkan') {
      mainkanSuara('giliran');
    }
    const durasiMs = kontrol.kurangiGerak ? 450 : 850;
    const timerId = window.setTimeout(() => {
      dispatch({type: 'MULAI_MENJAWAB', nowMs: Date.now()});
    }, durasiMs);
    return () => window.clearTimeout(timerId);
  }, [state.fase, state.indeksSoal, kontrol.kurangiGerak]);

  // Jeda tegang singkat fase terkunci -> buka / rebut
  useEffect(() => {
    if (state.fase !== 'terkunci') {
      return;
    }
    const durasiKunciMs = kontrol.kurangiGerak ? 140 : 420;
    const timerId = window.setTimeout(() => {
      dispatch({type: 'BUKA_HASIL', nowMs: Date.now()});
    }, durasiKunciMs);
    return () => window.clearTimeout(timerId);
  }, [state.fase, kontrol.kurangiGerak]);

  // Putar suara umpan balik saat masuk fase buka atau rebut
  useEffect(() => {
    const sebelum = faseSebelumnyaRef.current;
    faseSebelumnyaRef.current = state.fase;

    if (sebelum === state.fase) {
      return;
    }

    if (state.fase === 'rebut') {
      hentikanSemuaSuara();
      mainkanSuara('salah');
      detikTikTerakhirRef.current = null;
    } else if (state.fase === 'buka' && state.hasilSoal) {
      hentikanSemuaSuara();
      if (state.hasilSoal.apiBaruNyala) {
        mainkanSuara('streak');
      } else if (state.hasilSoal.totalPoin > 0) {
        mainkanSuara('benar');
      } else {
        mainkanSuara('salah');
      }
      detikTikTerakhirRef.current = null;
    }
  }, [state.fase, state.hasilSoal]);

  // Timer waktu nyata + suara tik <= 5 detik (berhenti saat Jeda / Bisu)
  useEffect(() => {
    if (
      (state.fase !== 'menjawab' && state.fase !== 'rebut') ||
      state.jeda
    ) {
      setSisaMsTampil(state.timerSisaMs);
      detikTikTerakhirRef.current = null;
      return;
    }

    const perbaruiTimer = () => {
      const sekarang = Date.now();
      const sisa = hitungSisaWaktuMs(state, sekarang);
      setSisaMsTampil(sisa);

      const detikBulat = Math.ceil(sisa / 1000);
      if (detikBulat <= 5 && detikBulat >= 1) {
        if (detikTikTerakhirRef.current !== detikBulat) {
          detikTikTerakhirRef.current = detikBulat;
          mainkanSuara('tik');
        }
      }

      if (sisa <= 0) {
        dispatch({type: 'WAKTU_HABIS', nowMs: sekarang});
      }
    };

    perbaruiTimer();
    const id = window.setInterval(perbaruiTimer, 100);
    return () => window.clearInterval(id);
  }, [
    state.fase,
    state.jeda,
    state.timerSisaMs,
    state.timerMulaiTimestamp,
    state.indeksSoal,
    state.sedangRebut,
  ]);

  const handleToggleJeda = useCallback(() => {
    hentikanSemuaSuara();
    mainkanSuara('klik');
    dispatch({type: 'TOGGLE_JEDA', nowMs: Date.now()});
  }, []);

  const handleUndo = useCallback(() => {
    if (state.riwayatUndo.length === 0) {
      return;
    }
    mainkanSuara('klik');
    dispatch({type: 'BATALKAN_NILAI'});
  }, [state.riwayatUndo.length]);

  const handlePilihOpsi = useCallback((indeksOpsi: number) => {
    mainkanSuara('klik');
    dispatch({type: 'PILIH_OPSI', indeksOpsi, nowMs: Date.now()});
  }, []);

  const handleSoalBerikutnya = useCallback(() => {
    hentikanSemuaSuara();
    mainkanSuara('klik');
    dispatch({type: 'SOAL_BERIKUTNYA'});
  }, []);

  // 1) Fase Pengaturan Tim
  if (state.fase === 'atur_tim') {
    return (
      <AturTimView
        judulKuis={slide.judul}
        totalSoal={slide.soal.length}
        onMulai={(jumlahTim, namaTim) =>
          dispatch({type: 'MULAI_GAME', jumlahTim, namaTim})
        }
      />
    );
  }

  // 2) Fase Selesai (Skor Akhir Sementara Tahap 2A — Podium masuk Tahap 2C)
  if (state.fase === 'selesai') {
    const urutanSkor = [...state.tim].sort((a, b) => {
      if (b.skor !== a.skor) {
        return b.skor - a.skor;
      }
      if (b.streakTerpanjang !== a.streakTerpanjang) {
        return b.streakTerpanjang - a.streakTerpanjang;
      }
      return a.totalWaktuJawabMs - b.totalWaktuJawabMs;
    });

    return (
      <section className="arena-finish-wrap" aria-label="Ringkasan skor kuis">
        <div className="arena-finish-card">
          <div className="arena-finish-head">
            <h1 className="t-h1">Kuis Selesai!</h1>
            <p className="t-caption arena-finish-sub">
              {state.jumlahSoalDimainkan} soal telah dimainkan dengan giliran
              setara.
            </p>
          </div>

          <div className="arena-scoreboard-grid">
            {urutanSkor.map((tim, peringkat) => (
              <div
                key={tim.id}
                className="arena-score-row"
                data-top={peringkat === 0 ? 'true' : 'false'}
              >
                <span
                  className="team-symbol-chip"
                  style={{backgroundColor: tim.tokenCss}}
                  aria-hidden="true"
                >
                  {tim.simbol}
                </span>
                <span className="arena-score-name">{tim.nama}</span>
                <span className="arena-score-meta t-caption">
                  Streak maks: {tim.streakTerpanjang}
                </span>
                <span className="arena-score-val t-num">{tim.skor}</span>
              </div>
            ))}
          </div>

          <div className="arena-finish-actions">
            <button
              type="button"
              className="pid-btn"
              data-variant="ghost"
              onClick={() => {
                hentikanSemuaSuara();
                mainkanSuara('klik');
                dispatch({type: 'ULANG_KUIS'});
              }}
            >
              <RotateCcw size={32} strokeWidth={3} aria-hidden="true" />
              Main Ulang
            </button>

            {kontrol.bisaLanjutSlide && (
              <button
                type="button"
                className="pid-btn"
                data-variant="aksen"
                onClick={() => {
                  hentikanSemuaSuara();
                  mainkanSuara('klik');
                  kontrol.onLanjutSlideBerikutnya();
                }}
              >
                Lanjut ke Kesimpulan
                <ChevronRight size={32} strokeWidth={3} aria-hidden="true" />
              </button>
            )}
          </div>
        </div>
      </section>
    );
  }

  // 3) Fase Bermain Aktif (umumkan, menjawab, terkunci, rebut, buka)
  const soalAktif = state.soal[state.indeksSoal];
  const indeksTimBermain = ambilIndeksTimBermain(state);
  const timBermain = state.tim[indeksTimBermain] ?? state.tim[0];
  const detikTampil = Math.ceil(sisaMsTampil / 1000);
  const persenTimer =
    state.timerTotalMs > 0
      ? Math.min(100, Math.max(0, (sisaMsTampil / state.timerTotalMs) * 100))
      : 0;
  const timerKritis =
    (state.fase === 'menjawab' || state.fase === 'rebut') &&
    !state.jeda &&
    detikTampil <= 5 &&
    detikTampil > 0;

  const soalPendek = (soalAktif?.teks.length ?? 0) <= 42;
  const bisaJeda = state.fase === 'menjawab' || state.fase === 'rebut';
  const hasilInfo = judulHasilSoal(state);
  const soalTerakhir = state.indeksSoal + 1 >= state.jumlahSoalDimainkan;

  const timerStyle = {
    '--timer-pct': `${persenTimer}%`,
  } as CSSProperties;

  return (
    <div className="arena-shell" data-fase={state.fase}>
      {/* PITA ATAS: HUD STATUS + KONTROL GURU (1/3 ATAS) */}
      <header className="arena-hud" aria-label="HUD status dan kontrol guru">
        <div className="arena-hud-status">
          <div
            className="arena-team-badge"
            style={{backgroundColor: timBermain.tokenCss}}
            data-testid="arena-active-team"
          >
            <span aria-hidden="true">{timBermain.simbol}</span>
            <span className="arena-team-name">{timBermain.nama}</span>
          </div>

          <div className="arena-score-pill t-num" data-testid="arena-score">
            <span>Skor {timBermain.skor}</span>
            {timBermain.streak >= 3 ? (
              <span
                className="arena-streak-fire"
                data-level={Math.min(5, timBermain.streak)}
                aria-label={`Streak api ${timBermain.streak}`}
              >
                🔥 {timBermain.streak}
              </span>
            ) : timBermain.streak === 2 ? (
              <span className="arena-streak-warm">×2</span>
            ) : null}
          </div>
        </div>

        <div
          className={`arena-timer-ring t-num${timerKritis ? ' is-critical' : ''}`}
          style={timerStyle}
          data-rebut={state.sedangRebut ? 'true' : 'false'}
          data-paused={state.jeda ? 'true' : 'false'}
          aria-label={`Sisa waktu ${detikTampil} detik`}
          data-testid="arena-timer"
        >
          <span>{state.jeda ? 'II' : detikTampil}</span>
        </div>

        <div className="arena-hud-controls">
          <button
            type="button"
            className="pid-btn arena-ctrl-btn"
            data-variant={state.jeda ? 'aksen' : 'ghost'}
            disabled={!bisaJeda}
            aria-pressed={state.jeda}
            onClick={handleToggleJeda}
          >
            {state.jeda ? (
              <Play size={32} strokeWidth={3} aria-hidden="true" />
            ) : (
              <Pause size={32} strokeWidth={3} aria-hidden="true" />
            )}
            {state.jeda ? 'Lanjut' : 'Jeda'}
          </button>

          <button
            type="button"
            className="pid-btn arena-ctrl-btn"
            data-variant="ghost"
            disabled={state.riwayatUndo.length === 0}
            aria-label="Batalkan nilai terakhir"
            onClick={handleUndo}
          >
            <Undo2 size={32} strokeWidth={3} aria-hidden="true" />
            Batal
          </button>

          <button
            type="button"
            className="pid-btn arena-icon-btn"
            data-variant={kontrol.bisu ? 'aksen' : 'ghost'}
            aria-label={kontrol.bisu ? 'Aktifkan suara' : 'Bisu'}
            aria-pressed={kontrol.bisu}
            title={kontrol.bisu ? 'Suara bisu' : 'Bisu'}
            onClick={kontrol.onToggleBisu}
          >
            {kontrol.bisu ? (
              <VolumeX size={36} strokeWidth={2.75} aria-hidden="true" />
            ) : (
              <Volume2 size={36} strokeWidth={2.75} aria-hidden="true" />
            )}
          </button>

          <button
            type="button"
            className="pid-btn arena-icon-btn"
            data-variant="ghost"
            aria-label="Daftar Slide"
            title="Daftar Slide"
            onClick={kontrol.onBukaDaftarSlide}
          >
            <List size={36} strokeWidth={2.75} aria-hidden="true" />
          </button>

          <button
            type="button"
            className="pid-btn arena-icon-btn"
            data-variant="ghost"
            aria-label="Panduan"
            title="Panduan"
            onClick={kontrol.onBukaPanduan}
          >
            <HelpCircle size={36} strokeWidth={2.75} aria-hidden="true" />
          </button>

          <button
            type="button"
            className="pid-btn arena-icon-btn"
            data-variant={kontrol.layarPenuh ? 'aksen' : 'ghost'}
            aria-label={kontrol.layarPenuh ? 'Keluar layar penuh' : 'Layar Penuh'}
            aria-pressed={kontrol.layarPenuh}
            title="Layar Penuh"
            onClick={kontrol.onToggleLayarPenuh}
          >
            {kontrol.layarPenuh ? (
              <Minimize2 size={36} strokeWidth={2.75} aria-hidden="true" />
            ) : (
              <Maximize2 size={36} strokeWidth={2.75} aria-hidden="true" />
            )}
          </button>
        </div>
      </header>

      {/* AREA TENGAH-BAWAH: SOAL & UBIN OPSI (2/3 BAWAH BERSIH) */}
      {state.fase === 'umumkan' ? (
        <section
          className="arena-turn-stage"
          aria-live="assertive"
          data-testid="arena-turn-banner"
        >
          <div
            className="arena-turn-banner"
            style={{backgroundColor: timBermain.tokenCss}}
          >
            <p className="arena-turn-sub">
              Soal {state.indeksSoal + 1} dari {state.jumlahSoalDimainkan}
            </p>
            <p className="t-display arena-turn-team">
              <span aria-hidden="true">{timBermain.simbol}</span>{' '}
              {timBermain.nama}
            </p>
            <p className="arena-turn-cue">Bersiap menjawab!</p>
          </div>
        </section>
      ) : (
        <section className="arena-play-stage" aria-label="Area soal dan jawaban">
          {/* Popup skor melayang saat fase buka dengan poin > 0 */}
          {state.fase === 'buka' &&
            state.hasilSoal &&
            state.hasilSoal.totalPoin > 0 && (
              <div
                className="arena-score-popup t-num"
                aria-hidden="true"
                data-testid="arena-score-popup"
              >
                +{state.hasilSoal.totalPoin}
                {state.hasilSoal.bonusStreak > 0
                  ? ` · 🔥+${state.hasilSoal.bonusStreak}`
                  : ''}
              </div>
            )}

          <div className="arena-question-block">
            <div className="arena-question-meta">
              <span className="arena-meta-pill t-num">
                Soal {state.indeksSoal + 1} / {state.jumlahSoalDimainkan}
              </span>
              {state.sedangRebut && (
                <span
                  className="arena-rebut-pill"
                  data-testid="arena-rebut-badge"
                >
                  KESEMPATAN REBUT · {timBermain.simbol} {timBermain.nama}
                </span>
              )}
            </div>
            <h2
              className={`arena-question-text${soalPendek ? ' is-short' : ' is-long'}`}
              data-testid="arena-question"
            >
              {soalAktif?.teks}
            </h2>
          </div>

          <div className="arena-options-wrap">
            <div
              className="arena-options-grid"
              data-count={soalAktif?.opsi.length ?? 4}
            >
              {soalAktif?.opsi.map((teksOpsi, idx) => {
                const adalahKunci = idx === soalAktif.kunci;
                const adalahTerpilih = idx === state.opsiTerpilih;
                const matiSaatRebut =
                  state.sedangRebut &&
                  state.opsiSalahUtama !== null &&
                  idx === state.opsiSalahUtama;

                let stateTombol:
                  | 'aktif'
                  | 'terkunci'
                  | 'benar'
                  | 'salah'
                  | 'nonaktif' = 'aktif';

                if (state.fase === 'buka') {
                  if (adalahKunci) {
                    stateTombol = 'benar';
                  } else if (adalahTerpilih || matiSaatRebut) {
                    stateTombol = 'salah';
                  } else {
                    stateTombol = 'nonaktif';
                  }
                } else if (state.fase === 'terkunci') {
                  stateTombol = adalahTerpilih ? 'terkunci' : 'nonaktif';
                } else if (matiSaatRebut) {
                  stateTombol = 'nonaktif';
                }

                const nonaktifKlik =
                  state.jeda ||
                  matiSaatRebut ||
                  (state.fase !== 'menjawab' && state.fase !== 'rebut');

                return (
                  <button
                    key={idx}
                    type="button"
                    className="pid-btn arena-opt-tile"
                    data-option-state={stateTombol}
                    disabled={nonaktifKlik}
                    onClick={() => handlePilihOpsi(idx)}
                  >
                    <span className="arena-opt-badge" aria-hidden="true">
                      {stateTombol === 'benar' ? (
                        <Check size={40} strokeWidth={3.5} />
                      ) : stateTombol === 'salah' ? (
                        <X size={40} strokeWidth={3.5} />
                      ) : (
                        LABEL_OPSI[idx] ?? String(idx + 1)
                      )}
                    </span>
                    <span className="arena-opt-text">{teksOpsi}</span>
                  </button>
                );
              })}
            </div>

            {state.jeda && (
              <div
                className="arena-pause-veil"
                role="status"
                aria-live="polite"
                data-testid="arena-pause-overlay"
              >
                <Pause size={48} strokeWidth={3} aria-hidden="true" />
                <span>Timer Dijeda</span>
              </div>
            )}
          </div>

          {state.fase === 'buka' && soalAktif && (
            <div
              className="arena-pembahasan-bar"
              data-tone={hasilInfo.nada}
              aria-live="polite"
              data-testid="arena-pembahasan"
            >
              <div className="arena-pembahasan-content">
                <span
                  className="arena-hasil-chip"
                  data-tone={hasilInfo.nada}
                >
                  {hasilInfo.nada === 'benar' ? (
                    <Check size={32} strokeWidth={3} aria-hidden="true" />
                  ) : (
                    <X size={32} strokeWidth={3} aria-hidden="true" />
                  )}
                  {hasilInfo.label}
                </span>
                <p className="arena-pembahasan-text">{soalAktif.pembahasan}</p>
              </div>

              <button
                type="button"
                className="pid-btn arena-next-btn"
                data-variant="aksen"
                onClick={handleSoalBerikutnya}
              >
                {soalTerakhir ? 'Hasil Kuis' : 'Soal Berikutnya'}
                <ChevronRight size={32} strokeWidth={3} aria-hidden="true" />
              </button>
            </div>
          )}
        </section>
      )}
    </div>
  );
}
