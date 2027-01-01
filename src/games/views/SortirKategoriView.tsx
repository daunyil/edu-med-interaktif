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
import type {SlideSortirKategori} from '../../data/types';
import {
  cariTargetDalamPetaElemen,
  gayaTransformSeret,
  usePointerDrag,
} from '../../ui/usePointerDrag';
import {
  buatStateSortirAwal,
  hitungJumlahTerpilah,
  hitungSisaWaktuSortirMs,
  hitungSkorTampilSortir,
  sortirReducer,
} from '../logic/sortirEngine';
import {AturTimView} from './AturTimView';
import {
  SakelarModeGame,
  SiapLatihanView,
  type PilihanModeGame,
} from './SakelarModeGame';
import {SiapMainView, type KontrolGuruArena} from './SiapMainView';

interface SortirKategoriViewProps {
  slide: SlideSortirKategori;
  kontrol: KontrolGuruArena;
  onStatusBermainBerubah?: (sedangBermain: boolean) => void;
}

interface ItemSeretSortir {
  idKartu: number;
}

export function SortirKategoriView({
  slide,
  kontrol,
  onStatusBermainBerubah,
}: SortirKategoriViewProps) {
  const [state, dispatch] = useReducer(
    sortirReducer,
    slide.papan,
    (papan) => buatStateSortirAwal(papan, kontrol.timSesi),
  );
  const [modePilihan, setModePilihan] = useState<PilihanModeGame>(() =>
    kontrol.modeTayang === 'pembelajaran' ? 'latihan' : 'tim',
  );
  const [sedangUbahTim, setSedangUbahTim] = useState(false);
  const [sisaMsTampil, setSisaMsTampil] = useState(state.timerSisaMs);
  const bucketElMapRef = useRef<Map<string, HTMLButtonElement>>(new Map());
  const detikTikTerakhirRef = useRef<number | null>(null);
  const faseSebelumnyaRef = useRef(state.fase);
  const jumlahTerpilahSebelumnyaRef = useRef(0);
  const nonceSalahSebelumnyaRef = useRef(0);

  const modeLatihan = state.mode === 'latihan';
  const sedangBermain = state.fase !== 'siap' && state.fase !== 'selesai';
  const jumlahTerpilah = hitungJumlahTerpilah(state);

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

  // Bersihkan getaran salah setelah 400 ms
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

  // Suara saat kartu berhasil dipilah
  useEffect(() => {
    if (
      state.fase === 'menjawab' &&
      jumlahTerpilah > jumlahTerpilahSebelumnyaRef.current
    ) {
      mainkanSuara('benar');
    }
    jumlahTerpilahSebelumnyaRef.current = jumlahTerpilah;
  }, [state.fase, jumlahTerpilah]);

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
      const sisa = hitungSisaWaktuSortirMs(state, sekarang);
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

  const seretSortir = usePointerDrag<ItemSeretSortir, number>({
    ambangGerakPx: 14,
    toleransiDropPx: 20,
    cariTarget: (_item, clientX, clientY, toleransi) => {
      const kunci = cariTargetDalamPetaElemen(
        bucketElMapRef.current,
        clientX,
        clientY,
        toleransi,
      );
      return kunci !== null ? Number(kunci) : null;
    },
    onLepas: (item, kategoriTarget) => {
      if (kategoriTarget === null) {
        return;
      }
      dispatch({
        type: 'TARUH_KE_KATEGORI',
        idKartu: item.idKartu,
        kategoriIndeks: kategoriTarget,
        nowMs: Date.now(),
      });
    },
    onKetuk: (item) => {
      mainkanSuara('klik');
      dispatch({type: 'PILIH_KARTU', idKartu: item.idKartu});
    },
  });
  const seret = seretSortir.seretAktif;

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

  // 1) Layar Persiapan / Sakelar Mode (Latihan Bersama <-> Mode Tim)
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
            deskripsiSingkat={
              slide.subjudul ||
              'Seret atau ketuk setiap kartu untuk menempatkannya ke kotak kategori yang tepat bersama seluruh kelas.'
            }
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
          aria-label="Ringkasan Latihan Bersama Pilah Kategori"
        >
          <div className="arena-finish-card latihan-finish-card">
            <div className="arena-finish-head">
              <div>
                <span className="atur-tim-eyebrow">
                  <BookOpenCheck size={32} strokeWidth={3} aria-hidden="true" />
                  Latihan Bersama · Tanpa Tim
                </span>
                <h1 className="t-h1">Latihan Pilah Kategori Selesai!</h1>
              </div>
              <p className="t-caption arena-finish-sub">
                {state.jumlahPapanDimainkan} papan selesai dibahas bersama
              </p>
            </div>

            <div
              className="latihan-finish-summary"
              data-testid="latihan-finish-summary"
            >
              <div className="latihan-summary-stat">
                <span className="latihan-stat-val t-num">
                  {state.totalBenarLatihan} / {state.totalKartuLatihan}
                </span>
                <span className="latihan-stat-label">
                  Kartu berhasil dipilah bersama kelas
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
        aria-label="Ringkasan skor Pilah Kategori"
      >
        <div className="arena-finish-card">
          <div className="arena-finish-head">
            <h1 className="t-h1">Pilah Kategori Selesai!</h1>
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
  const papanAktif = state.papan[state.indeksPapan] ?? {
    kategori: [],
    kartu: [],
  };
  const timBermain = state.tim[state.timAktifIndeks] ?? state.tim[0];
  const skorTampil = hitungSkorTampilSortir(state);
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
  const kartuAktifAda = seret?.bergerak || state.kartuTerpilihId !== null;
  const kartuBelumDipilah = state.kartuUrutan.filter(
    (k) => state.penempatan[k.idKartu] === undefined,
  );

  const timerStyle = {'--timer-pct': `${persenTimer}%`} as CSSProperties;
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
        : 'Semua Kartu Terpilah ✓'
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
      data-testid="sortir-arena-shell"
    >
      {/* HUD ATAS RAMPING (112px) */}
      {modeLatihan ? (
        <header
          className="arena-hud arena-hud-latihan"
          aria-label="Status latihan bersama Pilah Kategori"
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
            {jumlahTerpilah}/{papanAktif.kartu.length} terpilah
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
              Pilah Kategori · Papan {state.indeksPapan + 1} dari{' '}
              {state.jumlahPapanDimainkan}
            </p>
            <p className="t-display arena-turn-team">
              <span aria-hidden="true">{timBermain.simbol}</span>{' '}
              {timBermain.nama}
            </p>
            <p className="arena-turn-cue">
              Kelompokkan semua kartu ke kotak yang tepat!
            </p>
          </div>
        </section>
      ) : (
        <section
          className="arena-play-stage sortir-stage"
          aria-label="Papan permainan Pilah Kategori"
        >
          <div className="arena-question-meta">
            <span className="arena-meta-pill t-num">
              Papan {state.indeksPapan + 1} / {state.jumlahPapanDimainkan}
            </span>
            <span
              className="arena-meta-pill t-num"
              data-testid="sortir-progress"
            >
              Terpilah {jumlahTerpilah} / {papanAktif.kartu.length}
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
                Seret kartu ke kotak kategori, atau ketuk kartu lalu ketuk kotak
                tujuan
              </span>
            ) : null}
            {state.fase === 'buka' &&
              hasilPapan &&
              !hasilPapan.dibatalkan &&
              hasilPapan.totalPoin > 0 && (
                <span
                  className="arena-score-popup-inline t-num"
                  aria-hidden="true"
                  data-testid="sortir-score-popup"
                >
                  +{hasilPapan.totalPoin}
                  {hasilPapan.bonusSempurna > 0
                    ? ` · Sempurna +${hasilPapan.bonusSempurna}`
                    : ''}
                </span>
              )}
          </div>

          <div
            className="sortir-board-wrap"
            data-compact={state.fase === 'buka' ? 'true' : 'false'}
          >
            {/* KOTAK KATEGORI TUJUAN */}
            <div
              className="sortir-buckets"
              data-cols={papanAktif.kategori.length}
              aria-label="Daftar kotak kategori"
            >
              {papanAktif.kategori.map((namaKat, ki) => {
                const kartuDiKategori = papanAktif.kartu
                  .map((k, id) => ({...k, idKartu: id}))
                  .filter((k) => state.penempatan[k.idKartu] === ki);
                const kuotaKategori = papanAktif.kartu.filter(
                  (k) => k.kategoriIndeks === ki,
                ).length;
                const penuh =
                  kuotaKategori > 0 && kartuDiKategori.length >= kuotaKategori;
                const targetSiap =
                  state.fase === 'menjawab' && !state.jeda && kartuAktifAda;
                const targetHover =
                  seret?.bergerak && seret.targetHover === ki;
                const salah =
                  state.salahTerakhir !== null &&
                  state.salahTerakhir.kategoriIndeks === ki;

                return (
                  <button
                    key={ki}
                    ref={(el) => {
                      if (el) {
                        bucketElMapRef.current.set(String(ki), el);
                      } else {
                        bucketElMapRef.current.delete(String(ki));
                      }
                    }}
                    type="button"
                    className={`sortir-bucket${salah ? ' anim-shake' : ''}`}
                    data-testid={`sortir-bucket-${ki}`}
                    data-target-ready={targetSiap ? 'true' : 'false'}
                    data-drop-hover={targetHover ? 'true' : 'false'}
                    data-wrong={salah ? 'true' : 'false'}
                    data-complete={penuh ? 'true' : 'false'}
                    disabled={state.fase !== 'menjawab' || state.jeda}
                    aria-label={`Kategori ${namaKat} (${kartuDiKategori.length} dari ${kuotaKategori} kartu)`}
                    onClick={() => {
                      if (state.kartuTerpilihId === null) {
                        return;
                      }
                      dispatch({
                        type: 'TARUH_KE_KATEGORI',
                        idKartu: state.kartuTerpilihId,
                        kategoriIndeks: ki,
                        nowMs: Date.now(),
                      });
                    }}
                  >
                    <div className="sortir-bucket-head">
                      <span className="sortir-bucket-title">{namaKat}</span>
                      <span className="sortir-bucket-count t-num">
                        {kartuDiKategori.length}/{kuotaKategori}
                      </span>
                    </div>

                    <div className="sortir-bucket-items">
                      {kartuDiKategori.length === 0 ? (
                        <span className="sortir-bucket-empty">
                          {targetSiap
                            ? 'Ketuk atau lepas kartu di sini'
                            : 'Menunggu kartu...'}
                        </span>
                      ) : (
                        kartuDiKategori.map((item) => (
                          <span
                            key={item.idKartu}
                            className="sortir-placed-chip"
                          >
                            <Check size={22} strokeWidth={3.25} aria-hidden="true" />
                            {item.teks}
                          </span>
                        ))
                      )}
                    </div>
                  </button>
                );
              })}
            </div>

            {/* BANK KARTU BELUM DIPILAH */}
            <div className="sortir-bank" aria-label="Kartu yang perlu dipilah">
              {kartuBelumDipilah.length === 0 ? (
                <div className="sortir-bank-done">
                  <Check size={34} strokeWidth={3.25} aria-hidden="true" />
                  Semua kartu pada papan ini sudah ditempatkan!
                </div>
              ) : (
                kartuBelumDipilah.map((kartu) => {
                  const sedangDiseret =
                    seret !== null && seret.item.idKartu === kartu.idKartu;
                  const terpilih = state.kartuTerpilihId === kartu.idKartu;
                  const salah =
                    state.salahTerakhir !== null &&
                    state.salahTerakhir.idKartu === kartu.idKartu;
                  const gayaSeret: CSSProperties | undefined = sedangDiseret
                    ? gayaTransformSeret(seret.dx, seret.dy)
                    : undefined;

                  return (
                    <button
                      key={kartu.idKartu}
                      type="button"
                      className={`pid-btn sortir-card${salah ? ' anim-shake' : ''}`}
                      style={gayaSeret}
                      data-testid={`sortir-card-${kartu.idKartu}`}
                      data-dragging={sedangDiseret ? 'true' : 'false'}
                      data-selected={terpilih ? 'true' : 'false'}
                      data-wrong={salah ? 'true' : 'false'}
                      disabled={state.jeda || state.fase !== 'menjawab'}
                      onPointerDown={(e) => {
                        if (state.fase !== 'menjawab' || state.jeda) {
                          return;
                        }
                        seretSortir.mulaiSeret({idKartu: kartu.idKartu}, e);
                      }}
                      onPointerMove={seretSortir.onPointerMove}
                      onPointerUp={seretSortir.onPointerUp}
                      onPointerCancel={seretSortir.onPointerCancel}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter' || e.key === ' ') {
                          e.preventDefault();
                          mainkanSuara('klik');
                          dispatch({type: 'PILIH_KARTU', idKartu: kartu.idKartu});
                        }
                      }}
                    >
                      {kartu.teks}
                    </button>
                  );
                })
              )}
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
              data-testid="sortir-hasil"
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
                      kartu berhasil dipilah bersama
                      {hasilPapan.jumlahSalah > 0
                        ? ` (${hasilPapan.jumlahSalah} percobaan meleset).`
                        : ' tanpa salah.'}
                    </>
                  ) : (
                    <>
                      {hasilPapan.jumlahBenar} dari {hasilPapan.totalKartu}{' '}
                      kartu tepat (+{hasilPapan.poinKartu})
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
                data-testid="btn-sortir-next-board"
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
      <footer className="player-dock" aria-label="Kontrol guru Pilah Kategori">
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
            data-testid="btn-sortir-undo"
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
