import {
  BookOpenCheck,
  Check,
  ChevronRight,
  HelpCircle,
  Menu,
  Pause,
  Play,
  RotateCcw,
  Undo2,
  Users,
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
import type {SlideJodohkan} from '../../data/types';
import {
  cariTargetDalamPetaElemen,
  gayaTransformSeret,
  usePointerDrag,
} from '../../ui/usePointerDrag';
import {
  buatStateJodohkanAwal,
  hitungSisaWaktuJodohkanMs,
  hitungSkorTampilJodohkan,
  jodohkanReducer,
} from '../logic/jodohkanEngine';
import {AturTimView} from './AturTimView';
import {
  SakelarModeGame,
  SiapLatihanView,
  type PilihanModeGame,
} from './SakelarModeGame';
import {SiapMainView, type KontrolGuruArena} from './SiapMainView';

interface JodohkanViewProps {
  slide: SlideJodohkan;
  kontrol: KontrolGuruArena;
  onStatusBermainBerubah?: (sedangBermain: boolean) => void;
}

interface ItemSeretJodoh {
  kolom: 'kiri' | 'kanan';
  idPasangan: number;
}

export function JodohkanView({
  slide,
  kontrol,
  onStatusBermainBerubah,
}: JodohkanViewProps) {
  const [state, dispatch] = useReducer(
    jodohkanReducer,
    slide.papan,
    (papan) => buatStateJodohkanAwal(papan, kontrol.timSesi),
  );
  const [modePilihan, setModePilihan] = useState<PilihanModeGame>(() =>
    kontrol.modeTayang === 'pembelajaran' ? 'latihan' : 'tim',
  );
  const [sedangUbahTim, setSedangUbahTim] = useState(false);
  const [sisaMsTampil, setSisaMsTampil] = useState(state.timerSisaMs);
  const kartuElMapRef = useRef<Map<string, HTMLButtonElement>>(new Map());
  const detikTikTerakhirRef = useRef<number | null>(null);
  const faseSebelumnyaRef = useRef(state.fase);
  const jumlahTerkunciSebelumnyaRef = useRef(0);
  const nonceSalahSebelumnyaRef = useRef(0);

  const modeLatihan = state.mode === 'latihan';
  const sedangBermain = state.fase !== 'siap' && state.fase !== 'selesai';

  useEffect(() => {
    onStatusBermainBerubah?.(sedangBermain);
    return () => {
      onStatusBermainBerubah?.(false);
    };
  }, [onStatusBermainBerubah, sedangBermain]);

  // Sinkronkan skor kumulatif ke sesi lintas-slide HANYA saat Mode Tim
  useEffect(() => {
    if (state.fase !== 'siap' && state.mode === 'tim') {
      kontrol.onSimpanTimSesi(state.tim);
    }
  }, [state.fase, state.mode, state.tim, kontrol.onSimpanTimSesi]);

  useEffect(() => {
    return () => {
      hentikanSemuaSuara();
    };
  }, []);

  // Transisi otomatis fase umumkan -> menjawab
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
  }, [state.fase, state.indeksPapan, kontrol.kurangiGerak]);

  // Bersihkan getaran salah setelah 400 ms sesuai SPEC.md
  useEffect(() => {
    if (!state.salahTerakhir) {
      return;
    }
    if (state.salahTerakhir.nonce !== nonceSalahSebelumnyaRef.current) {
      nonceSalahSebelumnyaRef.current = state.salahTerakhir.nonce;
      mainkanSuara('salah');
    }
    const id = window.setTimeout(() => {
      dispatch({type: 'BERSIHKAN_SALAH'});
    }, 400);
    return () => window.clearTimeout(id);
  }, [state.salahTerakhir]);

  // Suara kunci pasangan benar & selesai papan
  useEffect(() => {
    if (
      state.fase === 'menjawab' &&
      state.pasanganTerkunci.length > jumlahTerkunciSebelumnyaRef.current
    ) {
      mainkanSuara('benar');
    }
    jumlahTerkunciSebelumnyaRef.current = state.pasanganTerkunci.length;
  }, [state.fase, state.pasanganTerkunci.length]);

  useEffect(() => {
    const sebelum = faseSebelumnyaRef.current;
    faseSebelumnyaRef.current = state.fase;
    if (sebelum === state.fase) {
      return;
    }
    if (state.fase === 'buka' && state.hasilPapan) {
      hentikanSemuaSuara();
      if (state.mode === 'latihan') {
        if (state.hasilPapan.jumlahSalah === 0) {
          mainkanSuara('streak');
        } else {
          mainkanSuara('benar');
        }
      } else if (state.hasilPapan.bonusSempurna > 0) {
        mainkanSuara('streak');
      } else if (state.hasilPapan.totalPoin > 0) {
        mainkanSuara('benar');
      } else {
        mainkanSuara('salah');
      }
      detikTikTerakhirRef.current = null;
    }
  }, [state.fase, state.mode, state.hasilPapan]);

  // Timer 90 detik berbasis timestamp + suara tik <= 5 detik (khusus Mode Tim)
  useEffect(() => {
    if (state.mode === 'latihan' || state.fase !== 'menjawab' || state.jeda) {
      setSisaMsTampil(state.timerSisaMs);
      detikTikTerakhirRef.current = null;
      return;
    }

    const perbarui = () => {
      const sekarang = Date.now();
      const sisa = hitungSisaWaktuJodohkanMs(state, sekarang);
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

    perbarui();
    const id = window.setInterval(perbarui, 100);
    return () => window.clearInterval(id);
  }, [
    state.mode,
    state.fase,
    state.jeda,
    state.timerSisaMs,
    state.timerMulaiTimestamp,
    state.indeksPapan,
  ]);

  const seretJodoh = usePointerDrag<ItemSeretJodoh, number>({
    ambangGerakPx: 14,
    toleransiDropPx: 14,
    cariTarget: (item, clientX, clientY, toleransi) => {
      const kolomLawan = item.kolom === 'kiri' ? 'kanan' : 'kiri';
      const kunci = cariTargetDalamPetaElemen(
        kartuElMapRef.current,
        clientX,
        clientY,
        toleransi,
        (k) => {
          if (!k.startsWith(`${kolomLawan}:`)) {
            return false;
          }
          const idTarget = Number(k.split(':')[1]);
          return !state.pasanganTerkunci.includes(idTarget);
        },
      );
      return kunci ? Number(kunci.split(':')[1]) : null;
    },
    onLepas: (item, targetId) => {
      if (targetId === null) {
        return;
      }
      const idKiri = item.kolom === 'kiri' ? item.idPasangan : targetId;
      const idKanan = item.kolom === 'kanan' ? item.idPasangan : targetId;
      dispatch({
        type: 'COBA_PASANGKAN',
        idKiri,
        idKanan,
        nowMs: Date.now(),
      });
    },
    onKetuk: (item) => {
      mainkanSuara('klik');
      dispatch({
        type: 'PILIH_KARTU',
        kolom: item.kolom,
        idPasangan: item.idPasangan,
        nowMs: Date.now(),
      });
    },
  });
  const seret = seretJodoh.seretAktif;

  const jumlahUndoTersedia = modeLatihan
    ? state.riwayatUndoLatihan.length
    : state.riwayatUndo.length;

  const handleToggleJeda = useCallback(() => {
    hentikanSemuaSuara();
    mainkanSuara('klik');
    dispatch({type: 'TOGGLE_JEDA', nowMs: Date.now()});
  }, []);

  const handleUndo = useCallback(() => {
    if (jumlahUndoTersedia === 0) {
      return;
    }
    mainkanSuara('klik');
    dispatch({type: 'BATALKAN_NILAI'});
  }, [jumlahUndoTersedia]);

  const handleUlangiPapan = useCallback(() => {
    hentikanSemuaSuara();
    mainkanSuara('klik');
    dispatch({type: 'ULANGI_PAPAN'});
  }, []);

  const handlePapanBerikutnya = useCallback(() => {
    hentikanSemuaSuara();
    mainkanSuara('klik');
    dispatch({type: 'PAPAN_BERIKUTNYA'});
  }, []);

  // 1) Layar Persiapan / Pengaturan Tim / Mode Latihan Bersama
  if (state.fase === 'siap') {
    return (
      <div className="prep-mode-shell">
        <SakelarModeGame
          mode={modePilihan}
          onGantiMode={(modeBaru) => {
            setModePilihan(modeBaru);
            setSedangUbahTim(false);
          }}
        />

        {modePilihan === 'latihan' ? (
          <SiapLatihanView
            judulGame={slide.judul}
            totalPapan={slide.papan.length}
            deskripsiSingkat="Pasangkan setiap kartu di kolom kiri dengan pasangannya di kolom kanan bersama seluruh kelas."
            onMulaiLatihan={() => dispatch({type: 'MULAI_LATIHAN'})}
          />
        ) : kontrol.timSesi.length >= 2 && !sedangUbahTim ? (
          <SiapMainView
            judulGame={slide.judul}
            modeKuota="papan"
            totalItem={slide.papan.length}
            timSesi={kontrol.timSesi}
            labelMulai="Mulai Permainan"
            onMulai={() =>
              dispatch({type: 'MULAI_GAME', tim: kontrol.timSesi})
            }
            onUbahTim={() => setSedangUbahTim(true)}
          />
        ) : (
          <AturTimView
            judulKuis={slide.judul}
            totalSoal={slide.papan.length}
            modeKuota="papan"
            timSesi={kontrol.timSesi}
            labelTombolUtama="Mulai Permainan"
            onMulai={(_jumlahTim, _namaTim, timBaru) => {
              kontrol.onSimpanTimSesi(timBaru);
              dispatch({type: 'MULAI_GAME', tim: timBaru});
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
        )}
      </div>
    );
  }

  // 2) Fase Selesai
  if (state.fase === 'selesai') {
    if (modeLatihan) {
      return (
        <section
          className="arena-finish-wrap"
          aria-label="Ringkasan Latihan Bersama Jodohkan"
        >
          <div className="arena-finish-card latihan-finish-card">
            <div className="arena-finish-head">
              <div>
                <span className="atur-tim-eyebrow">
                  <BookOpenCheck size={32} strokeWidth={3} aria-hidden="true" />
                  Latihan Bersama · Tanpa Tim
                </span>
                <h1 className="t-h1">Latihan Jodohkan Selesai!</h1>
              </div>
              <p className="t-caption arena-finish-sub">
                {state.jumlahPapanDimainkan} papan selesai dibahas bersama
              </p>
            </div>

            <div className="latihan-finish-summary" data-testid="latihan-finish-summary">
              <div className="latihan-summary-stat">
                <span className="latihan-stat-val t-num">
                  {state.totalBenarLatihan} / {state.totalPasanganLatihan}
                </span>
                <span className="latihan-stat-label">
                  Pasangan berhasil dicocokkan bersama kelas
                </span>
              </div>
              <p className="latihan-summary-note t-caption">
                Mode ini bersifat non-kompetitif — skor tim kompetisi sesi tidak
                berubah.
              </p>
            </div>

            <div className="arena-finish-actions">
              <div className="latihan-finish-btn-group">
                <button
                  type="button"
                  className="pid-btn"
                  data-variant="ghost"
                  onClick={() => {
                    hentikanSemuaSuara();
                    mainkanSuara('klik');
                    dispatch({type: 'MULAI_LATIHAN'});
                  }}
                >
                  <RotateCcw size={32} strokeWidth={3} aria-hidden="true" />
                  Ulangi Latihan
                </button>

                <button
                  type="button"
                  className="pid-btn"
                  data-variant="ghost"
                  onClick={() => {
                    hentikanSemuaSuara();
                    mainkanSuara('klik');
                    setModePilihan('tim');
                    dispatch({type: 'KEMBALI_SIAP', tim: kontrol.timSesi});
                  }}
                >
                  <Users size={32} strokeWidth={3} aria-hidden="true" />
                  Ganti ke Mode Tim
                </button>
              </div>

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
      <section
        className="arena-finish-wrap"
        aria-label="Ringkasan skor Jodohkan"
      >
        <div className="arena-finish-card">
          <div className="arena-finish-head">
            <h1 className="t-h1">Jodohkan Selesai!</h1>
            <p className="t-caption arena-finish-sub">
              {state.jumlahPapanDimainkan} papan telah dimainkan · skor
              kumulatif tersimpan.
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
                dispatch({type: 'KEMBALI_SIAP', tim: state.tim});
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

  // 3) Fase Bermain Aktif (umumkan, menjawab, buka)
  const papanAktif = state.papan[state.indeksPapan] ?? [];
  const timBermain = state.tim[state.timAktifIndeks] ?? state.tim[0];
  const skorTampil = hitungSkorTampilJodohkan(state);
  const detikTampil = Math.ceil(sisaMsTampil / 1000);
  const persenTimer =
    state.timerTotalMs > 0
      ? Math.min(100, Math.max(0, (sisaMsTampil / state.timerTotalMs) * 100))
      : 0;
  const timerKritis =
    state.fase === 'menjawab' &&
    !state.jeda &&
    detikTampil <= 5 &&
    detikTampil > 0;
  const papanTerakhir = state.indeksPapan + 1 >= state.jumlahPapanDimainkan;
  const bisaJeda = state.fase === 'menjawab';
  const kolomAktifPilihan =
    seret?.bergerak ? seret.item.kolom : state.pilihanAktif?.kolom ?? null;

  const timerStyle = {'--timer-pct': `${persenTimer}%`} as CSSProperties;
  const jumlahBaris = Math.max(3, papanAktif.length);

  const hasilPapan = state.hasilPapan;
  const nadaHasil: 'benar' | 'salah' | 'batal' = hasilPapan?.dibatalkan
    ? 'batal'
    : modeLatihan
      ? 'benar'
      : hasilPapan && hasilPapan.totalPoin > 0
        ? 'benar'
        : 'salah';
  const labelHasil = !hasilPapan
    ? ''
    : modeLatihan
      ? hasilPapan.jumlahSalah === 0
        ? 'Sempurna Tanpa Salah ✓'
        : 'Semua Pasangan Tepat ✓'
      : hasilPapan.dibatalkan
        ? 'Nilai Dibatalkan'
        : hasilPapan.bonusSempurna > 0
          ? `Sempurna! +${hasilPapan.totalPoin}`
          : hasilPapan.waktuHabis
            ? `Waktu Habis · +${hasilPapan.totalPoin}`
            : `Selesai! +${hasilPapan.totalPoin}`;

  return (
    <div
      className="arena-shell"
      data-fase={state.fase}
      data-mode={state.mode}
    >
      {/* HUD ATAS RAMPING (112px) */}
      {modeLatihan ? (
        <header
          className="arena-hud arena-hud-latihan"
          aria-label="Status latihan bersama Jodohkan"
          data-testid="arena-hud-latihan"
        >
          <div className="arena-hud-left">
            <div className="arena-latihan-badge">
              <BookOpenCheck size={32} strokeWidth={2.75} aria-hidden="true" />
              <span className="arena-team-name">
                {slide.judul} · Latihan Bersama
              </span>
            </div>
          </div>

          <div
            className="arena-latihan-progress t-num"
            data-testid="latihan-hud-progress"
          >
            Papan {state.indeksPapan + 1}/{state.jumlahPapanDimainkan} ·{' '}
            {state.pasanganTerkunci.length}/{papanAktif.length} terkunci
          </div>

          <div className="arena-hud-right">
            <button
              type="button"
              className="pid-btn arena-reset-board-btn"
              data-variant="ghost"
              data-testid="btn-ulangi-papan"
              onClick={handleUlangiPapan}
            >
              <RotateCcw size={28} strokeWidth={2.75} aria-hidden="true" />
              Ulangi Papan
            </button>
          </div>
        </header>
      ) : (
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
            data-rebut="false"
            data-paused={state.jeda ? 'true' : 'false'}
            aria-label={`Sisa waktu ${detikTampil} detik`}
            data-testid="arena-timer"
          >
            <span>{state.jeda ? 'II' : detikTampil}</span>
          </div>

          <div className="arena-hud-right">
            <div className="arena-score-pill t-num" data-testid="arena-score">
              <span>Skor {skorTampil}</span>
              {timBermain.streak >= 3 ? (
                <span className="arena-streak-fire">
                  🔥 {timBermain.streak}
                </span>
              ) : timBermain.streak === 2 ? (
                <span className="arena-streak-warm">×2</span>
              ) : null}
            </div>
          </div>
        </header>
      )}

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
              Jodohkan · Papan {state.indeksPapan + 1} dari{' '}
              {state.jumlahPapanDimainkan}
            </p>
            <p className="t-display arena-turn-team">
              <span aria-hidden="true">{timBermain.simbol}</span>{' '}
              {timBermain.nama}
            </p>
            <p className="arena-turn-cue">Jodohkan pasangan yang tepat!</p>
          </div>
        </section>
      ) : (
        <section
          className="arena-play-stage jodohkan-stage"
          aria-label="Papan permainan Jodohkan"
        >
          <div className="arena-question-meta">
            <span className="arena-meta-pill t-num">
              Papan {state.indeksPapan + 1} / {state.jumlahPapanDimainkan}
            </span>
            <span className="arena-meta-pill t-num" data-testid="jodohkan-progress">
              Terkunci {state.pasanganTerkunci.length} / {papanAktif.length}
            </span>
            {state.pesanUndo ? (
              <span
                className="arena-undo-pill"
                role="status"
                aria-live="polite"
                data-testid="arena-undo-feedback"
              >
                <Undo2 size={32} strokeWidth={2.75} aria-hidden="true" />
                {state.pesanUndo}
              </span>
            ) : state.fase === 'menjawab' ? (
              <span className="arena-hint-inline">
                Seret kartu ke pasangannya atau ketuk kiri lalu kanan
              </span>
            ) : null}
            {state.fase === 'buka' &&
              hasilPapan &&
              !hasilPapan.dibatalkan &&
              hasilPapan.totalPoin > 0 && (
                <span
                  className="arena-score-popup-inline t-num"
                  aria-hidden="true"
                  data-testid="jodohkan-score-popup"
                >
                  +{hasilPapan.totalPoin}
                  {hasilPapan.bonusSempurna > 0
                    ? ` · Sempurna +${hasilPapan.bonusSempurna}`
                    : ''}
                </span>
              )}
          </div>

          <div
            className="jodohkan-board-wrap"
            data-compact={state.fase === 'buka' ? 'true' : 'false'}
          >
            <div
              className="jodohkan-board"
              data-rows={jumlahBaris}
            >
              {/* Kolom Kiri */}
              <div className="jodohkan-col" aria-label="Kolom kiri">
                {papanAktif.map((pasangan, idx) => {
                  const nomorKunci = state.pasanganTerkunci.indexOf(idx);
                  const terkunci = nomorKunci !== -1;
                  const sedangDiseret =
                    seret !== null &&
                    seret.item.kolom === 'kiri' &&
                    seret.item.idPasangan === idx;
                  const terpilih =
                    !terkunci &&
                    state.pilihanAktif?.kolom === 'kiri' &&
                    state.pilihanAktif.idPasangan === idx;
                  const salah =
                    state.salahTerakhir !== null &&
                    state.salahTerakhir.idKiri === idx;
                  const targetSiap =
                    !terkunci &&
                    state.fase === 'menjawab' &&
                    kolomAktifPilihan === 'kanan';
                  const targetHover =
                    !terkunci &&
                    seret?.bergerak &&
                    seret.item.kolom === 'kanan' &&
                    seret.targetHover === idx;

                  const gayaSeret: CSSProperties | undefined = sedangDiseret
                    ? gayaTransformSeret(seret.dx, seret.dy)
                    : undefined;

                  return (
                    <button
                      key={`kiri-${idx}`}
                      ref={(el) => {
                        if (el) {
                          kartuElMapRef.current.set(`kiri:${idx}`, el);
                        } else {
                          kartuElMapRef.current.delete(`kiri:${idx}`);
                        }
                      }}
                      type="button"
                      className={`pid-btn jodohkan-card${salah ? ' anim-shake' : ''}`}
                      style={gayaSeret}
                      data-jodoh-col="kiri"
                      data-jodoh-id={idx}
                      data-dragging={sedangDiseret ? 'true' : 'false'}
                      data-jodoh-state={
                        terkunci
                          ? 'benar'
                          : salah
                            ? 'salah'
                            : terpilih
                              ? 'terpilih'
                              : 'aktif'
                      }
                      data-target-ready={targetSiap ? 'true' : 'false'}
                      data-drop-hover={targetHover ? 'true' : 'false'}
                      disabled={
                        terkunci || state.jeda || state.fase !== 'menjawab'
                      }
                      onPointerDown={(e) => {
                        if (
                          state.fase !== 'menjawab' ||
                          state.jeda ||
                          terkunci
                        ) {
                          return;
                        }
                        seretJodoh.mulaiSeret(
                          {kolom: 'kiri', idPasangan: idx},
                          e,
                        );
                      }}
                      onPointerMove={seretJodoh.onPointerMove}
                      onPointerUp={seretJodoh.onPointerUp}
                      onPointerCancel={seretJodoh.onPointerCancel}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter' || e.key === ' ') {
                          e.preventDefault();
                          mainkanSuara('klik');
                          dispatch({
                            type: 'PILIH_KARTU',
                            kolom: 'kiri',
                            idPasangan: idx,
                            nowMs: Date.now(),
                          });
                        }
                      }}
                    >
                      {terkunci && (
                        <span className="jodohkan-pair-badge t-num">
                          <Check size={28} strokeWidth={3.5} aria-hidden="true" />
                          {nomorKunci + 1}
                        </span>
                      )}
                      <span className="jodohkan-card-text">{pasangan.kiri}</span>
                    </button>
                  );
                })}
              </div>

              {/* Kolom Kanan (teracak) */}
              <div className="jodohkan-col" aria-label="Kolom kanan">
                {state.kartuKanan.map((kartu) => {
                  const id = kartu.idPasangan;
                  const nomorKunci = state.pasanganTerkunci.indexOf(id);
                  const terkunci = nomorKunci !== -1;
                  const sedangDiseret =
                    seret !== null &&
                    seret.item.kolom === 'kanan' &&
                    seret.item.idPasangan === id;
                  const terpilih =
                    !terkunci &&
                    state.pilihanAktif?.kolom === 'kanan' &&
                    state.pilihanAktif.idPasangan === id;
                  const salah =
                    state.salahTerakhir !== null &&
                    state.salahTerakhir.idKanan === id;
                  const targetSiap =
                    !terkunci &&
                    state.fase === 'menjawab' &&
                    kolomAktifPilihan === 'kiri';
                  const targetHover =
                    !terkunci &&
                    seret?.bergerak &&
                    seret.item.kolom === 'kiri' &&
                    seret.targetHover === id;

                  const gayaSeret: CSSProperties | undefined = sedangDiseret
                    ? gayaTransformSeret(seret.dx, seret.dy)
                    : undefined;

                  return (
                    <button
                      key={`kanan-${id}`}
                      ref={(el) => {
                        if (el) {
                          kartuElMapRef.current.set(`kanan:${id}`, el);
                        } else {
                          kartuElMapRef.current.delete(`kanan:${id}`);
                        }
                      }}
                      type="button"
                      className={`pid-btn jodohkan-card${salah ? ' anim-shake' : ''}`}
                      style={gayaSeret}
                      data-jodoh-col="kanan"
                      data-jodoh-id={id}
                      data-dragging={sedangDiseret ? 'true' : 'false'}
                      data-jodoh-state={
                        terkunci
                          ? 'benar'
                          : salah
                            ? 'salah'
                            : terpilih
                              ? 'terpilih'
                              : 'aktif'
                      }
                      data-target-ready={targetSiap ? 'true' : 'false'}
                      data-drop-hover={targetHover ? 'true' : 'false'}
                      disabled={
                        terkunci || state.jeda || state.fase !== 'menjawab'
                      }
                      onPointerDown={(e) => {
                        if (
                          state.fase !== 'menjawab' ||
                          state.jeda ||
                          terkunci
                        ) {
                          return;
                        }
                        seretJodoh.mulaiSeret(
                          {kolom: 'kanan', idPasangan: id},
                          e,
                        );
                      }}
                      onPointerMove={seretJodoh.onPointerMove}
                      onPointerUp={seretJodoh.onPointerUp}
                      onPointerCancel={seretJodoh.onPointerCancel}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter' || e.key === ' ') {
                          e.preventDefault();
                          mainkanSuara('klik');
                          dispatch({
                            type: 'PILIH_KARTU',
                            kolom: 'kanan',
                            idPasangan: id,
                            nowMs: Date.now(),
                          });
                        }
                      }}
                    >
                      {terkunci && (
                        <span className="jodohkan-pair-badge t-num">
                          <Check size={28} strokeWidth={3.5} aria-hidden="true" />
                          {nomorKunci + 1}
                        </span>
                      )}
                      <span className="jodohkan-card-text">{kartu.teks}</span>
                    </button>
                  );
                })}
              </div>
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

          {state.fase === 'buka' && hasilPapan && (
            <div
              className="arena-pembahasan-bar"
              data-tone={nadaHasil}
              aria-live="polite"
              data-testid="jodohkan-hasil"
            >
              <div className="arena-pembahasan-content">
                <span className="arena-hasil-chip" data-tone={nadaHasil}>
                  {nadaHasil === 'benar' ? (
                    <Check size={32} strokeWidth={3} aria-hidden="true" />
                  ) : nadaHasil === 'batal' ? (
                    <Undo2 size={32} strokeWidth={3} aria-hidden="true" />
                  ) : (
                    <X size={32} strokeWidth={3} aria-hidden="true" />
                  )}
                  {labelHasil}
                </span>
                <p className="arena-pembahasan-text">
                  {modeLatihan ? (
                    <>
                      {hasilPapan.jumlahBenar} dari {hasilPapan.totalPasangan}{' '}
                      pasangan berhasil dicocokkan bersama
                      {hasilPapan.jumlahSalah > 0
                        ? ` (${hasilPapan.jumlahSalah} percobaan meleset).`
                        : ' tanpa salah.'}
                    </>
                  ) : (
                    <>
                      {hasilPapan.jumlahBenar} dari {hasilPapan.totalPasangan}{' '}
                      pasangan terkunci (+{hasilPapan.poinPasangan})
                      {hasilPapan.bonusSempurna > 0
                        ? ` · Bonus tanpa salah (+${hasilPapan.bonusSempurna})`
                        : hasilPapan.jumlahSalah > 0
                          ? ` · ${hasilPapan.jumlahSalah} percobaan meleset`
                          : ''}
                      .
                    </>
                  )}
                </p>
              </div>

              <button
                type="button"
                className="pid-btn arena-next-btn"
                data-variant="aksen"
                onClick={handlePapanBerikutnya}
              >
                {papanTerakhir
                  ? modeLatihan
                    ? 'Ringkasan Latihan'
                    : 'Hasil Permainan'
                  : modeLatihan
                    ? 'Papan Berikutnya'
                    : 'Giliran Berikutnya'}
                <ChevronRight size={32} strokeWidth={3} aria-hidden="true" />
              </button>
            </div>
          )}
        </section>
      )}

      {/* BILAH BAWAH TENANG MODE ARENA (Keputusan #12) */}
      <footer className="player-dock" aria-label="Kontrol guru Jodohkan">
        <div className="dock-group">
          {!modeLatihan && (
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
          )}

          <button
            type="button"
            className="dock-btn dock-label-btn"
            disabled={jumlahUndoTersedia === 0}
            aria-label={
              modeLatihan
                ? 'Batalkan langkah terakhir'
                : 'Batalkan nilai terakhir'
            }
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
