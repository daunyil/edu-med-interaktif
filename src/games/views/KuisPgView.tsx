import {
  Check,
  ChevronRight,
  HelpCircle,
  Menu,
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
import {SiapMainView, type KontrolGuruArena} from './SiapMainView';

export type {KontrolGuruArena};

const LABEL_OPSI = ['A', 'B', 'C', 'D'] as const;

interface KuisPgViewProps {
  slide: SlideKuisPg;
  kontrol: KontrolGuruArena;
  onStatusBermainBerubah?: (sedangBermain: boolean) => void;
}

function judulHasilSoal(state: PgGameState): {
  label: string;
  nada: 'benar' | 'salah' | 'batal';
} {
  const hasil = state.hasilSoal;
  if (!hasil) {
    return {label: '', nada: 'salah'};
  }
  if (hasil.dibatalkan) {
    return {label: 'Nilai Dibatalkan', nada: 'batal'};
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
  const [sedangUbahTim, setSedangUbahTim] = useState(false);
  const [sisaMsTampil, setSisaMsTampil] = useState(state.timerSisaMs);
  const detikTikTerakhirRef = useRef<number | null>(null);
  const faseSebelumnyaRef = useRef(state.fase);
  // Guard sinkron anti ketuk ganda sebelum re-render React (Audit 2A)
  const kunciSentuhRef = useRef(false);

  const sedangBermain = state.fase !== 'atur_tim' && state.fase !== 'selesai';

  useEffect(() => {
    onStatusBermainBerubah?.(sedangBermain);
    return () => {
      onStatusBermainBerubah?.(false);
    };
  }, [onStatusBermainBerubah, sedangBermain]);

  // Sinkronkan skor & streak kumulatif ke sesi lintas-slide di SlidePlayer
  useEffect(() => {
    if (state.fase !== 'atur_tim') {
      kontrol.onSimpanTimSesi(state.tim);
    }
  }, [state.fase, state.tim, kontrol.onSimpanTimSesi]);

  // Buka kembali kunci sentuh saat masuk fase menjawab/rebut baru
  useEffect(() => {
    if (state.fase === 'menjawab' || state.fase === 'rebut') {
      kunciSentuhRef.current = false;
    }
  }, [state.fase, state.indeksSoal, state.sedangRebut]);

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

  const handlePilihOpsi = useCallback(
    (indeksOpsi: number) => {
      if (
        kunciSentuhRef.current ||
        state.jeda ||
        (state.fase !== 'menjawab' && state.fase !== 'rebut')
      ) {
        return;
      }
      if (
        state.fase === 'rebut' &&
        state.opsiSalahUtama !== null &&
        indeksOpsi === state.opsiSalahUtama
      ) {
        return;
      }
      kunciSentuhRef.current = true;
      mainkanSuara('klik');
      dispatch({type: 'PILIH_OPSI', indeksOpsi, nowMs: Date.now()});
    },
    [state.fase, state.jeda, state.opsiSalahUtama],
  );

  const handleSoalBerikutnya = useCallback(() => {
    hentikanSemuaSuara();
    mainkanSuara('klik');
    dispatch({type: 'SOAL_BERIKUTNYA'});
  }, []);

  // 1) Fase Pengaturan / Persiapan Tim
  if (state.fase === 'atur_tim') {
    if (kontrol.timSesi.length >= 2 && !sedangUbahTim) {
      return (
        <SiapMainView
          judulGame={slide.judul}
          modeKuota="soal"
          totalItem={slide.soal.length}
          timSesi={kontrol.timSesi}
          labelMulai="Mulai Kuis"
          onMulai={() =>
            dispatch({
              type: 'MULAI_GAME',
              jumlahTim: kontrol.timSesi.length,
              timSesi: kontrol.timSesi,
            })
          }
          onUbahTim={() => setSedangUbahTim(true)}
        />
      );
    }

    return (
      <AturTimView
        judulKuis={slide.judul}
        totalSoal={slide.soal.length}
        modeKuota="soal"
        timSesi={kontrol.timSesi}
        labelTombolUtama="Mulai Kuis"
        onMulai={(jumlahTim, namaTim, timBaru) => {
          kontrol.onSimpanTimSesi(timBaru);
          dispatch({
            type: 'MULAI_GAME',
            jumlahTim,
            namaTim,
            timSesi: timBaru,
          });
        }}
        onSimpanTim={
          sedangUbahTim
            ? (timBaru) => {
                kontrol.onSimpanTimSesi(timBaru);
                setSedangUbahTim(false);
              }
            : undefined
        }
        onBatal={sedangUbahTim ? () => setSedangUbahTim(false) : undefined}
      />
    );
  }

  // 2) Fase Selesai (Ringkasan Skor Sementara — Podium masuk Tahap 2C)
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
              {state.jumlahSoalDimainkan} soal telah dimainkan · skor disimpan
              untuk permainan berikutnya.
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
                Slide Berikutnya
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
      {/* HUD ATAS RAMPING: TIM AKTIF | CINCIN TIMER | SKOR & STREAK */}
      <header className="arena-hud" aria-label="Status tim, timer, dan skor">
        <div className="arena-hud-left">
          <div
            className="arena-team-badge"
            style={{backgroundColor: timBermain.tokenCss}}
            data-testid="arena-active-team"
          >
            <span aria-hidden="true">{timBermain.simbol}</span>
            <span className="arena-team-name">{timBermain.nama}</span>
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

        <div className="arena-hud-right">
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
          {/* Popup skor melayang saat fase buka dengan poin > 0 dan belum dibatalkan */}
          {state.fase === 'buka' &&
            state.hasilSoal &&
            !state.hasilSoal.dibatalkan &&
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
              {state.pesanUndo && (
                <span
                  className="arena-undo-pill"
                  role="status"
                  aria-live="polite"
                  data-testid="arena-undo-feedback"
                >
                  <Undo2 size={32} strokeWidth={2.75} aria-hidden="true" />
                  {state.pesanUndo}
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

          <div
            className="arena-options-wrap"
            data-expand={state.fase === 'buka' ? 'false' : 'true'}
          >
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
                  ) : hasilInfo.nada === 'batal' ? (
                    <Undo2 size={32} strokeWidth={3} aria-hidden="true" />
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

      {/* BILAH BAWAH TENANG MODE ARENA: Jeda & Batal (kiri) | Bisu, Panduan, Menu (kanan) */}
      <footer className="player-dock" aria-label="Kontrol guru kuis">
        <div className="dock-group">
          <button
            type="button"
            className="dock-btn dock-label-btn"
            data-active={state.jeda ? 'true' : 'false'}
            disabled={!bisaJeda}
            aria-pressed={state.jeda}
            onClick={handleToggleJeda}
          >
            {state.jeda ? (
              <Play size={32} strokeWidth={2.5} aria-hidden="true" />
            ) : (
              <Pause size={32} strokeWidth={2.5} aria-hidden="true" />
            )}
            {state.jeda ? 'Lanjut' : 'Jeda'}
          </button>

          <button
            type="button"
            className="dock-btn dock-label-btn"
            disabled={state.riwayatUndo.length === 0}
            aria-label="Batalkan nilai terakhir"
            onClick={handleUndo}
          >
            <Undo2 size={32} strokeWidth={2.5} aria-hidden="true" />
            Batal
          </button>
        </div>

        <div className="dock-group">
          <button
            type="button"
            className="dock-btn dock-icon-btn"
            data-active={kontrol.bisu ? 'true' : 'false'}
            aria-label={kontrol.bisu ? 'Aktifkan suara' : 'Bisu'}
            aria-pressed={kontrol.bisu}
            title={kontrol.bisu ? 'Suara bisu — ketuk untuk menyalakan' : 'Bisu'}
            onClick={kontrol.onToggleBisu}
          >
            {kontrol.bisu ? (
              <VolumeX size={32} strokeWidth={2.5} aria-hidden="true" />
            ) : (
              <Volume2 size={32} strokeWidth={2.5} aria-hidden="true" />
            )}
          </button>

          <button
            type="button"
            className="dock-btn dock-icon-btn"
            aria-label="Panduan Penggunaan"
            title="Panduan Penggunaan"
            onClick={kontrol.onBukaPanduan}
          >
            <HelpCircle size={32} strokeWidth={2.5} aria-hidden="true" />
          </button>

          <button
            type="button"
            className="dock-btn dock-icon-btn"
            aria-label="Menu Guru"
            title="Menu Guru (Daftar Slide & Pengaturan)"
            onClick={kontrol.onBukaMenuGuru}
          >
            <Menu size={32} strokeWidth={2.5} aria-hidden="true" />
          </button>
        </div>
      </footer>
    </div>
  );
}
