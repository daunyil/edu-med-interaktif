import {
  ArrowRight,
  BookOpenCheck,
  Check,
  ChevronRight,
  HelpCircle,
  Lock,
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
  Fragment,
  useCallback,
  useEffect,
  useReducer,
  useRef,
  useState,
  type CSSProperties,
} from 'react';
import {hentikanSemuaSuara, mainkanSuara} from '../../audio/sfx';
import type {SlideSusunLinimasa} from '../../data/types';
import {
  cariTargetDalamPetaElemen,
  gayaTransformSeret,
  titikDiDalamElemen,
  usePointerDrag,
} from '../../ui/usePointerDrag';
import {
  buatStateSusunLinimasaAwal,
  hitungSisaWaktuLinimasaMs,
  susunLinimasaReducer,
} from '../logic/susunLinimasaEngine';
import {AturTimView} from './AturTimView';
import {
  SakelarModeGame,
  SiapLatihanView,
  type PilihanModeGame,
} from './SakelarModeGame';
import {SiapMainView, type KontrolGuruArena} from './SiapMainView';

interface SusunLinimasaViewProps {
  slide: SlideSusunLinimasa;
  kontrol: KontrolGuruArena;
  onStatusBermainBerubah?: (sedangBermain: boolean) => void;
}

interface ItemSeretLinimasa {
  sumber: 'bank' | 'slot';
  kartuId: number;
  asalSlot?: number;
}

type TargetSeretLinimasa =
  | {jenis: 'slot'; indeksSlot: number}
  | {jenis: 'bank'};

export function SusunLinimasaView({
  slide,
  kontrol,
  onStatusBermainBerubah,
}: SusunLinimasaViewProps) {
  const [state, dispatch] = useReducer(
    susunLinimasaReducer,
    slide.papan,
    (papan) => buatStateSusunLinimasaAwal(papan, kontrol.timSesi),
  );
  const [modePilihan, setModePilihan] = useState<PilihanModeGame>(() =>
    kontrol.modeTayang === 'pembelajaran' ? 'latihan' : 'tim',
  );
  const [sedangUbahTim, setSedangUbahTim] = useState(false);
  const [sisaMsTampil, setSisaMsTampil] = useState(state.timerSisaMs);
  const slotElMapRef = useRef<Map<number, HTMLButtonElement>>(new Map());
  const bankZoneRef = useRef<HTMLDivElement | null>(null);
  const detikTikTerakhirRef = useRef<number | null>(null);
  const faseSebelumnyaRef = useRef(state.fase);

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

  // Suara umpan balik saat masuk fase buka
  useEffect(() => {
    const sebelum = faseSebelumnyaRef.current;
    faseSebelumnyaRef.current = state.fase;
    if (sebelum === state.fase) {
      return;
    }
    if (state.fase === 'buka' && state.hasilPapan) {
      hentikanSemuaSuara();
      if (state.hasilPapan.semuaBenar) {
        mainkanSuara('streak');
      } else if (
        state.mode === 'latihan'
          ? state.hasilPapan.jumlahBenar > 0
          : state.hasilPapan.totalPoin > 0
      ) {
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
      const sisa = hitungSisaWaktuLinimasaMs(state, sekarang);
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

  const seretLinimasa = usePointerDrag<ItemSeretLinimasa, TargetSeretLinimasa>({
    ambangGerakPx: 14,
    toleransiDropPx: 14,
    cariTarget: (item, clientX, clientY, toleransi) => {
      const slotIdx = cariTargetDalamPetaElemen(
        slotElMapRef.current,
        clientX,
        clientY,
        toleransi,
      );
      if (slotIdx !== null) {
        return {jenis: 'slot', indeksSlot: slotIdx};
      }
      if (
        item.sumber === 'slot' &&
        titikDiDalamElemen(bankZoneRef.current, clientX, clientY, 0)
      ) {
        return {jenis: 'bank'};
      }
      return null;
    },
    onLepas: (item, target) => {
      if (!target) {
        return;
      }
      if (target.jenis === 'slot') {
        mainkanSuara('klik');
        dispatch({
          type: 'TEMPATKAN_KE_SLOT',
          kartuId: item.kartuId,
          indeksSlot: target.indeksSlot,
        });
        return;
      }
      if (
        target.jenis === 'bank' &&
        item.sumber === 'slot' &&
        item.asalSlot !== undefined
      ) {
        mainkanSuara('klik');
        dispatch({type: 'KEMBALIKAN_KE_BANK', indeksSlot: item.asalSlot});
      }
    },
    onKetuk: (item) => {
      mainkanSuara('klik');
      if (item.sumber === 'bank') {
        dispatch({type: 'PILIH_KARTU_BANK', kartuId: item.kartuId});
      } else if (item.asalSlot !== undefined) {
        dispatch({type: 'PILIH_SLOT', indeksSlot: item.asalSlot});
      }
    },
  });
  const seret = seretLinimasa.seretAktif;

  const handleKetukSlotKosong = (indeksSlot: number) => {
    if (state.fase !== 'menjawab' || state.jeda) {
      return;
    }
    mainkanSuara('klik');
    dispatch({type: 'PILIH_SLOT', indeksSlot});
  };

  const handleKunciJawaban = useCallback(() => {
    if (state.fase !== 'menjawab' || state.jeda) {
      return;
    }
    mainkanSuara('klik');
    dispatch({type: 'KUNCI_JAWABAN', nowMs: Date.now()});
  }, [state.fase, state.jeda]);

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
            deskripsiSingkat="Urutkan peristiwa dari paling awal hingga akhir bersama seluruh kelas, lalu tekan Kunci Jawaban untuk memeriksa tanggal."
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
          aria-label="Ringkasan Latihan Bersama Susun Linimasa"
        >
          <div className="arena-finish-card latihan-finish-card">
            <div className="arena-finish-head">
              <div>
                <span className="atur-tim-eyebrow">
                  <BookOpenCheck size={32} strokeWidth={3} aria-hidden="true" />
                  Latihan Bersama · Tanpa Tim
                </span>
                <h1 className="t-h1">Latihan Linimasa Selesai!</h1>
              </div>
              <p className="t-caption arena-finish-sub">
                {state.jumlahPapanDimainkan} papan selesai dibahas bersama
              </p>
            </div>

            <div className="latihan-finish-summary" data-testid="latihan-finish-summary">
              <div className="latihan-summary-stat">
                <span className="latihan-stat-val t-num">
                  {state.totalBenarLatihan} / {state.totalKartuLatihan}
                </span>
                <span className="latihan-stat-label">
                  Peristiwa ditempatkan di urutan tepat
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
        aria-label="Ringkasan skor Susun Linimasa"
      >
        <div className="arena-finish-card">
          <div className="arena-finish-head">
            <h1 className="t-h1">Susun Linimasa Selesai!</h1>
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
  const timBermain = state.tim[state.timAktifIndeks] ?? state.tim[0];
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
  const jumlahTerpasang = state.slot.filter((id) => id !== null).length;
  const papanTerakhir = state.indeksPapan + 1 >= state.jumlahPapanDimainkan;
  const bisaJeda = state.fase === 'menjawab';
  const adaPilihan =
    state.fase === 'menjawab' &&
    (state.pilihanAktif !== null || Boolean(seret?.bergerak));

  const timerStyle = {'--timer-pct': `${persenTimer}%`} as CSSProperties;

  const hasilPapan = state.hasilPapan;
  const nadaHasil: 'benar' | 'salah' | 'batal' = hasilPapan?.dibatalkan
    ? 'batal'
    : modeLatihan
      ? hasilPapan && hasilPapan.jumlahBenar > 0
        ? 'benar'
        : 'salah'
      : hasilPapan && hasilPapan.totalPoin > 0
        ? 'benar'
        : 'salah';
  const labelHasil = !hasilPapan
    ? ''
    : modeLatihan
      ? hasilPapan.semuaBenar
        ? 'Semua Urutan Tepat ✓'
        : `${hasilPapan.jumlahBenar} dari ${hasilPapan.totalKartu} Tepat`
      : hasilPapan.dibatalkan
        ? 'Nilai Dibatalkan'
        : hasilPapan.semuaBenar
          ? `Semua Benar! +${hasilPapan.totalPoin}`
          : hasilPapan.waktuHabis
            ? `Waktu Habis · +${hasilPapan.totalPoin}`
            : hasilPapan.totalPoin > 0
              ? `Selesai · +${hasilPapan.totalPoin}`
              : 'Belum Ada yang Tepat';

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
          aria-label="Status latihan bersama Susun Linimasa"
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
            {jumlahTerpasang}/{state.kartuPapan.length} terpasang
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
              <span>Skor {timBermain.skor}</span>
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
              Susun Linimasa · Papan {state.indeksPapan + 1} dari{' '}
              {state.jumlahPapanDimainkan}
            </p>
            <p className="t-display arena-turn-team">
              <span aria-hidden="true">{timBermain.simbol}</span>{' '}
              {timBermain.nama}
            </p>
            <p className="arena-turn-cue">Urutkan peristiwa dari paling awal!</p>
          </div>
        </section>
      ) : (
        <section
          className="arena-play-stage linimasa-game-stage"
          aria-label="Area permainan Susun Linimasa"
        >
          <div className="arena-question-meta">
            <span className="arena-meta-pill t-num">
              Papan {state.indeksPapan + 1} / {state.jumlahPapanDimainkan}
            </span>
            <span className="arena-meta-pill t-num" data-testid="linimasa-progress">
              Terpasang {jumlahTerpasang} / {state.kartuPapan.length}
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
                Seret atau ketuk kartu ke urutan 1–4 (ketuk 2× slot untuk
                melepas)
              </span>
            ) : null}
            {state.fase === 'buka' &&
              hasilPapan &&
              !hasilPapan.dibatalkan &&
              hasilPapan.totalPoin > 0 && (
                <span
                  className="arena-score-popup-inline t-num"
                  aria-hidden="true"
                  data-testid="linimasa-score-popup"
                >
                  +{hasilPapan.totalPoin}
                  {hasilPapan.bonusSempurna > 0
                    ? ` · Sempurna +${hasilPapan.bonusSempurna}`
                    : ''}
                </span>
              )}
          </div>

          <div className="linimasa-zones-wrap">
            {/* ZONA ATAS: Jalur Slot Berurut 1 -> 2 -> 3 -> 4 */}
            <div className="linimasa-slots-row" aria-label="Jalur urutan linimasa">
              {state.slot.map((kartuId, idx) => {
                const kartu =
                  kartuId !== null ? state.kartuPapan[kartuId] ?? null : null;
                const kartuSeharusnya = state.kartuPapan[idx] ?? null;
                const hasilSlot = hasilPapan?.hasilSlot[idx] ?? null;
                const terpilih =
                  state.fase === 'menjawab' &&
                  state.pilihanAktif?.sumber === 'slot' &&
                  state.pilihanAktif.indeksSlot === idx;
                const sedangDiseret =
                  seret !== null &&
                  seret.item.sumber === 'slot' &&
                  seret.item.asalSlot === idx;
                const targetHover =
                  seret?.bergerak &&
                  seret.targetHover?.jenis === 'slot' &&
                  seret.targetHover.indeksSlot === idx;

                const statusSlot:
                  | 'kosong'
                  | 'terisi'
                  | 'terpilih'
                  | 'benar'
                  | 'salah' =
                  state.fase === 'buka' && hasilSlot
                    ? hasilSlot.benar
                      ? 'benar'
                      : 'salah'
                    : terpilih
                      ? 'terpilih'
                      : kartu !== null
                        ? 'terisi'
                        : 'kosong';

                const gayaSeret: CSSProperties | undefined = sedangDiseret
                  ? gayaTransformSeret(seret.dx, seret.dy)
                  : undefined;

                return (
                  <Fragment key={idx}>
                    {idx > 0 && (
                      <span
                        className="linimasa-slot-arrow"
                        aria-hidden="true"
                      >
                        <ArrowRight size={32} strokeWidth={3} />
                      </span>
                    )}
                    <button
                      ref={(el) => {
                        if (el) {
                          slotElMapRef.current.set(idx, el);
                        } else {
                          slotElMapRef.current.delete(idx);
                        }
                      }}
                      type="button"
                      className="linimasa-slot-card"
                      style={gayaSeret}
                      data-slot-idx={idx}
                      data-dragging={sedangDiseret ? 'true' : 'false'}
                      data-slot-state={statusSlot}
                      data-target-ready={adaPilihan ? 'true' : 'false'}
                      data-drop-hover={targetHover ? 'true' : 'false'}
                      disabled={state.jeda || state.fase !== 'menjawab'}
                      aria-label={
                        kartu
                          ? `Urutan ${idx + 1}: ${kartu.keterangan}`
                          : `Slot urutan ${idx + 1} kosong`
                      }
                      onPointerDown={(e) => {
                        if (
                          state.fase !== 'menjawab' ||
                          state.jeda ||
                          kartu === null
                        ) {
                          return;
                        }
                        seretLinimasa.mulaiSeret(
                          {sumber: 'slot', kartuId: kartu.id, asalSlot: idx},
                          e,
                        );
                      }}
                      onPointerMove={seretLinimasa.onPointerMove}
                      onPointerUp={(e) => {
                        if (seretLinimasa.sesiSeretRef.current) {
                          seretLinimasa.onPointerUp(e);
                        } else {
                          handleKetukSlotKosong(idx);
                        }
                      }}
                      onPointerCancel={seretLinimasa.onPointerCancel}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter' || e.key === ' ') {
                          e.preventDefault();
                          handleKetukSlotKosong(idx);
                        }
                      }}
                    >
                      <span className="linimasa-slot-head">
                        <span className="linimasa-slot-num t-num">
                          {idx + 1}
                        </span>
                        {state.fase === 'buka' && hasilSlot && (
                          <span
                            className="linimasa-slot-verdict t-num"
                            data-ok={hasilSlot.benar ? 'true' : 'false'}
                          >
                            {hasilSlot.benar ? (
                              <>
                                <Check size={28} strokeWidth={3.5} aria-hidden="true" />
                                {modeLatihan ? 'Tepat' : '+20'}
                              </>
                            ) : hasilSlot.urutanBenar !== null ? (
                              <>
                                <X size={28} strokeWidth={3.5} aria-hidden="true" />
                                Ke-{hasilSlot.urutanBenar}
                              </>
                            ) : (
                              <>
                                <X size={28} strokeWidth={3.5} aria-hidden="true" />
                                {modeLatihan ? 'Kosong' : '0'}
                              </>
                            )}
                          </span>
                        )}
                      </span>

                      {kartu ? (
                        <span className="linimasa-slot-body">
                          <span className="linimasa-slot-title">
                            {kartu.keterangan}
                          </span>
                          {/* Tanggal baru dibuka saat pemeriksaan (fase buka) */}
                          {state.fase === 'buka' && (
                            <span className="linimasa-slot-date">
                              {kartu.label}
                            </span>
                          )}
                        </span>
                      ) : state.fase === 'buka' && kartuSeharusnya ? (
                        <span className="linimasa-slot-body">
                          <span className="linimasa-slot-empty-label">
                            Belum diisi
                          </span>
                          <span className="linimasa-slot-date">
                            Benar: {kartuSeharusnya.keterangan} (
                            {kartuSeharusnya.label})
                          </span>
                        </span>
                      ) : (
                        <span className="linimasa-slot-empty-label">
                          {adaPilihan ? 'Ketuk untuk taruh' : `Urutan ${idx + 1}`}
                        </span>
                      )}
                    </button>
                  </Fragment>
                );
              })}
            </div>

            {/* ZONA BAWAH: Bank Kartu Peristiwa (fase menjawab) ATAU Ringkasan Hasil (fase buka) */}
            {state.fase === 'menjawab' ? (
                <div
                ref={bankZoneRef}
                className="linimasa-bank-zone"
                data-drop-hover={
                  seret?.bergerak && seret.targetHover?.jenis === 'bank'
                    ? 'true'
                    : 'false'
                }
              >
                <div
                  className="linimasa-bank-cards"
                  aria-label="Kartu peristiwa acak"
                >
                  {state.urutanBank.length === 0 ? (
                    <p className="linimasa-bank-done">
                      Semua kartu sudah ditempatkan. Periksa urutan lalu ketuk{' '}
                      <strong>Kunci Jawaban</strong>.
                    </p>
                  ) : (
                    state.urutanBank.map((kartuId) => {
                      const kartu = state.kartuPapan[kartuId];
                      if (!kartu) {
                        return null;
                      }
                      const terpilih =
                        state.pilihanAktif?.sumber === 'bank' &&
                        state.pilihanAktif.kartuId === kartuId;
                      const sedangDiseret =
                        seret !== null &&
                        seret.item.sumber === 'bank' &&
                        seret.item.kartuId === kartuId;
                      const gayaSeret: CSSProperties | undefined = sedangDiseret
                        ? gayaTransformSeret(seret.dx, seret.dy)
                        : undefined;

                      return (
                        <button
                          key={kartuId}
                          type="button"
                          className="pid-btn linimasa-bank-card"
                          style={gayaSeret}
                          data-bank-id={kartuId}
                          data-dragging={sedangDiseret ? 'true' : 'false'}
                          data-selected={terpilih ? 'true' : 'false'}
                          disabled={state.jeda}
                          onPointerDown={(e) => {
                            if (state.fase !== 'menjawab' || state.jeda) {
                              return;
                            }
                            seretLinimasa.mulaiSeret(
                              {sumber: 'bank', kartuId},
                              e,
                            );
                          }}
                          onPointerMove={seretLinimasa.onPointerMove}
                          onPointerUp={seretLinimasa.onPointerUp}
                          onPointerCancel={seretLinimasa.onPointerCancel}
                          onKeyDown={(e) => {
                            if (e.key === 'Enter' || e.key === ' ') {
                              e.preventDefault();
                              mainkanSuara('klik');
                              dispatch({type: 'PILIH_KARTU_BANK', kartuId});
                            }
                          }}
                        >
                          {/* Nama peristiwa saja sebelum dikunci */}
                          <span>{kartu.keterangan}</span>
                        </button>
                      );
                    })
                  )}
                </div>

                <div className="linimasa-lock-bar">
                  <span className="t-caption linimasa-lock-hint">
                    {modeLatihan
                      ? 'Periksa susunan bersama kelas lalu ketuk Kunci Jawaban untuk membuka tanggal.'
                      : 'Kartu yang belum ditempatkan saat dikunci atau waktu habis bernilai 0.'}
                  </span>
                  <button
                    type="button"
                    className="pid-btn linimasa-lock-btn"
                    data-variant="aksen"
                    disabled={state.jeda}
                    onClick={handleKunciJawaban}
                  >
                    <Lock size={32} strokeWidth={3} aria-hidden="true" />
                    Kunci Jawaban
                  </button>
                </div>
              </div>
            ) : (
              hasilPapan && (
                <div
                  className="arena-pembahasan-bar"
                  data-tone={nadaHasil}
                  aria-live="polite"
                  data-testid="linimasa-hasil"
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
                          {hasilPapan.jumlahBenar} dari {hasilPapan.totalKartu}{' '}
                          peristiwa berada di urutan tepat. Ketuk Batal jika
                          ingin mencoba lagi.
                        </>
                      ) : (
                        <>
                          {hasilPapan.jumlahBenar} dari {hasilPapan.totalKartu}{' '}
                          kartu di posisi tepat (+{hasilPapan.poinKartu})
                          {hasilPapan.bonusSempurna > 0
                            ? ` · Bonus semua benar (+${hasilPapan.bonusSempurna})`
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
              )
            )}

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
        </section>
      )}

      {/* BILAH BAWAH TENANG MODE ARENA (Keputusan #12) */}
      <footer className="player-dock" aria-label="Kontrol guru Susun Linimasa">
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
