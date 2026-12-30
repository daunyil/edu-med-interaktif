import {
  ArrowLeft,
  BookOpen,
  Check,
  Database,
  Download,
  FileDown,
  Hand,
  Maximize2,
  Minimize2,
  Move,
  Palette,
  RotateCcw,
  Sparkles,
  Trash2,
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
  type KeyboardEvent,
  type PointerEvent,
} from 'react';
import {
  hentikanSemuaSuara,
  mainkanSuara,
  type JenisSuara,
} from '../audio/sfx';
import {
  bacaCatatanUji,
  buatEksporJson,
  hapusCatatanUji,
  simpanCatatanUji,
  type CatatanUjiPid,
} from '../data/storage';
import {Dialog} from './Dialog';
import {
  INITIAL_DRAG_STATE,
  dragTestReducer,
  isPointInsideRect,
} from './dragState';
import {useStageScale, type TemaPanggung} from './StageCanvas';
import {clientDeltaToStageDelta} from './stageScale';

interface PesanDialog {
  judul: string;
  pesan: string;
  saran: string;
  tawarkanEkspor: boolean;
}

interface UmpanSuara {
  label: string;
  nada: 'netral' | 'benar' | 'salah' | 'aksen';
  getarSalah: boolean;
}

function formatJamSingkat(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) {
    return iso;
  }
  return date.toLocaleTimeString('id-ID', {
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
  });
}

interface HalamanUjiPidProps {
  tema: TemaPanggung;
  onGantiTema: () => void;
  bisu: boolean;
  onToggleBisu: () => void;
  kurangiGerak: boolean;
  onToggleKurangiGerak: () => void;
  onKembaliKeSlide: () => void;
}

export function HalamanUjiPid({
  tema,
  onGantiTema,
  bisu,
  onToggleBisu,
  kurangiGerak,
  onToggleKurangiGerak,
  onKembaliKeSlide,
}: HalamanUjiPidProps) {
  const {scale, viewport} = useStageScale();

  // 1. Uji Sentuh & Anti-Tekan-Ganda
  const [ketukan, setKetukan] = useState(0);
  const [terkunciSentuh, setTerkunciSentuh] = useState(false);
  const [tekanGandaDiabaikan, setTekanGandaDiabaikan] = useState(0);
  const timerKunciRef = useRef<number | null>(null);

  // 2. Uji Seret & Ketuk-lalu-Ketuk
  const [dragState, dispatchDrag] = useReducer(
    dragTestReducer,
    INITIAL_DRAG_STATE,
  );
  const targetRef = useRef<HTMLButtonElement | null>(null);
  const dragOriginRef = useRef<{
    pointerId: number;
    startX: number;
    startY: number;
  } | null>(null);

  // 3. Uji Suara Web Audio & Bisu
  const [umpanSuara, setUmpanSuara] = useState<UmpanSuara>({
    label: 'Siap diuji',
    nada: 'netral',
    getarSalah: false,
  });
  const timerGetarRef = useRef<number | null>(null);

  // 4. Uji Simpan-Baca IndexedDB
  const [catatanDb, setCatatanDb] = useState<CatatanUjiPid | null>(null);
  const [statusDb, setStatusDb] = useState<string>('Memeriksa...');
  const [nadaDb, setNadaDb] = useState<'netral' | 'benar' | 'salah'>('netral');

  // 5. Layar penuh & Dialog
  const [layarPenuh, setLayarPenuh] = useState(
    typeof document !== 'undefined' && Boolean(document.fullscreenElement),
  );
  const [dialog, setDialog] = useState<PesanDialog | null>(null);
  const [infoEkspor, setInfoEkspor] = useState<string | null>(null);

  const putarDanTandai = useCallback((jenis: JenisSuara, labelAktif: string) => {
    const hasil = mainkanSuara(jenis);
    if (timerGetarRef.current !== null) {
      window.clearTimeout(timerGetarRef.current);
      timerGetarRef.current = null;
    }

    if (!hasil.dimainkan && hasil.alasan === 'bisu') {
      setUmpanSuara({
        label: `${labelAktif} (bisu)`,
        nada: 'aksen',
        getarSalah: false,
      });
      return;
    }

    if (!hasil.dimainkan) {
      setUmpanSuara({
        label: 'Audio tidak didukung',
        nada: 'salah',
        getarSalah: false,
      });
      return;
    }

    const nada: UmpanSuara['nada'] =
      jenis === 'benar' ? 'benar' : jenis === 'salah' ? 'salah' : 'aksen';
    setUmpanSuara({
      label: labelAktif,
      nada,
      getarSalah: jenis === 'salah',
    });

    if (jenis === 'salah') {
      timerGetarRef.current = window.setTimeout(() => {
        setUmpanSuara((prev) => ({...prev, getarSalah: false}));
      }, 420);
    }
  }, []);

  const muatDariDb = useCallback(
    async (tampilkanUmpan: boolean) => {
      const res = await bacaCatatanUji();
      if (!res.ok) {
        setStatusDb('Gagal baca ✕');
        setNadaDb('salah');
        setDialog({
          judul: 'Penyimpanan IndexedDB Bermasalah',
          pesan: res.pesan,
          saran: res.saran,
          tawarkanEkspor: res.bisaEkspor,
        });
        return;
      }

      setCatatanDb(res.data);
      if (res.data === null) {
        setStatusDb('Belum ada data');
        setNadaDb('netral');
      } else {
        setStatusDb(
          `#${res.data.hitungSimpan} (${formatJamSingkat(res.data.waktuSimpan)}) ✓`,
        );
        setNadaDb('benar');
      }

      if (tampilkanUmpan) {
        putarDanTandai(
          res.data ? 'benar' : 'klik',
          res.data ? 'Data terbaca ✓' : 'Kosong',
        );
      }
    },
    [putarDanTandai],
  );

  useEffect(() => {
    void muatDariDb(false);
  }, [muatDariDb]);

  useEffect(() => {
    const onFsChange = () => {
      setLayarPenuh(Boolean(document.fullscreenElement));
    };
    document.addEventListener('fullscreenchange', onFsChange);
    return () => {
      document.removeEventListener('fullscreenchange', onFsChange);
      if (timerKunciRef.current !== null) {
        window.clearTimeout(timerKunciRef.current);
      }
      if (timerGetarRef.current !== null) {
        window.clearTimeout(timerGetarRef.current);
      }
      hentikanSemuaSuara();
    };
  }, []);

  const handleKetukSentuh = () => {
    setKetukan((prev) => prev + 1);
    putarDanTandai('klik', 'Klik terkirim');
  };

  const handleUjiKunci = () => {
    if (terkunciSentuh) {
      setTekanGandaDiabaikan((prev) => prev + 1);
      return;
    }
    setTerkunciSentuh(true);
    setTekanGandaDiabaikan(0);
    putarDanTandai('giliran', 'Kunci sentuh aktif');
    timerKunciRef.current = window.setTimeout(() => {
      setTerkunciSentuh(false);
      timerKunciRef.current = null;
    }, 1200);
  };

  const handlePointerDownKartu = (event: PointerEvent<HTMLButtonElement>) => {
    if (dragState.status === 'terpasang') {
      return;
    }
    event.currentTarget.setPointerCapture(event.pointerId);
    dragOriginRef.current = {
      pointerId: event.pointerId,
      startX: event.clientX,
      startY: event.clientY,
    };
    dispatchDrag({type: 'MULAI_SERET'});
  };

  const handlePointerMoveKartu = (event: PointerEvent<HTMLButtonElement>) => {
    const origin = dragOriginRef.current;
    if (!origin || origin.pointerId !== event.pointerId) {
      return;
    }
    const delta = clientDeltaToStageDelta(
      event.clientX - origin.startX,
      event.clientY - origin.startY,
      scale,
    );
    dispatchDrag({type: 'GESER_SERET', offsetX: delta.x, offsetY: delta.y});
  };

  const selesaiSeretKartu = (
    event: PointerEvent<HTMLButtonElement>,
    dibatalkan: boolean,
  ) => {
    const origin = dragOriginRef.current;
    if (!origin || origin.pointerId !== event.pointerId) {
      return;
    }
    if (event.currentTarget.hasPointerCapture(event.pointerId)) {
      event.currentTarget.releasePointerCapture(event.pointerId);
    }
    dragOriginRef.current = null;

    if (dibatalkan) {
      dispatchDrag({type: 'LEPAS_SERET', kenaTarget: false, jarakPiksel: 100});
      return;
    }

    const jarakPiksel = Math.hypot(
      event.clientX - origin.startX,
      event.clientY - origin.startY,
    );
    const targetRect = targetRef.current?.getBoundingClientRect();
    const kenaTarget = targetRect
      ? isPointInsideRect(event.clientX, event.clientY, targetRect)
      : false;

    const sebelumnyaDipilih = dragState.sebelumSeret === 'dipilih';
    dispatchDrag({type: 'LEPAS_SERET', kenaTarget, jarakPiksel});

    if (kenaTarget) {
      putarDanTandai('benar', 'Seret terpasang ✓');
    } else if (jarakPiksel <= 14) {
      putarDanTandai(
        'klik',
        sebelumnyaDipilih ? 'Batal pilih kartu' : 'Kartu dipilih',
      );
    } else {
      putarDanTandai('salah', 'Di luar kotak target');
    }
  };

  const handleKeyDownKartu = (event: KeyboardEvent<HTMLButtonElement>) => {
    if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault();
      dispatchDrag({type: 'KETUK_KARTU'});
      putarDanTandai('klik', 'Kartu dipilih');
    }
  };

  const handleKetukTarget = () => {
    if (dragState.status !== 'dipilih') {
      putarDanTandai('klik', 'Pilih kartu dulu');
      return;
    }
    dispatchDrag({type: 'KETUK_TARGET'});
    putarDanTandai('benar', 'Ketuk terpasang ✓');
  };

  const handleUlangSeret = () => {
    dispatchDrag({type: 'ULANG'});
    putarDanTandai('klik', 'Kartu diulang');
  };

  const handleSimpanDb = async () => {
    const berikutnya: CatatanUjiPid = {
      versi: 1,
      hitungSimpan: (catatanDb?.hitungSimpan ?? 0) + 1,
      ketukan,
      waktuSimpan: new Date().toISOString(),
    };
    const res = await simpanCatatanUji(berikutnya);
    if (!res.ok) {
      setStatusDb('Gagal simpan ✕');
      setNadaDb('salah');
      setDialog({
        judul: 'Gagal Menyimpan ke IndexedDB',
        pesan: res.pesan,
        saran: res.saran,
        tawarkanEkspor: res.bisaEkspor,
      });
      return;
    }
    setCatatanDb(res.data);
    setStatusDb(
      `#${res.data.hitungSimpan} (${formatJamSingkat(res.data.waktuSimpan)}) ✓`,
    );
    setNadaDb('benar');
    putarDanTandai('benar', `Tersimpan #${res.data.hitungSimpan} ✓`);
  };

  const handleHapusDb = async () => {
    const res = await hapusCatatanUji();
    if (!res.ok) {
      setStatusDb('Gagal hapus ✕');
      setNadaDb('salah');
      setDialog({
        judul: 'Gagal Menghapus Data IndexedDB',
        pesan: res.pesan,
        saran: res.saran,
        tawarkanEkspor: res.bisaEkspor,
      });
      return;
    }
    setCatatanDb(null);
    setStatusDb('Data dihapus');
    setNadaDb('netral');
    putarDanTandai('klik', 'Data dihapus');
  };

  const handleEksporJson = () => {
    const isi = buatEksporJson(catatanDb, {
      ketukan,
      kartuTerpasang: dragState.status === 'terpasang',
      suasana: tema,
    });
    const blob = new Blob([isi], {type: 'application/json'});
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = 'uji-pid-tahap-0.json';
    document.body.appendChild(link);
    link.click();
    link.remove();
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
    setInfoEkspor('JSON diekspor ✓');
    putarDanTandai('benar', 'Cadangan JSON diunduh ✓');
  };

  const handleUnduhHtml = async () => {
    if (!import.meta.env.DEV) {
      return;
    }
    try {
      const res = await fetch('/__dev/download-singlefile', {
        cache: 'no-store',
      });
      if (!res.ok) {
        const pesanServer = (await res.text()).trim();
        setDialog({
          judul: 'Gagal Mengunduh Berkas HTML',
          pesan:
            pesanServer || `Server dev mengembalikan status ${res.status}.`,
          saran:
            'Jalankan npm run build terlebih dahulu agar dist/index.html tersedia, lalu coba lagi.',
          tawarkanEkspor: false,
        });
        putarDanTandai('salah', 'HTML belum tersedia');
        return;
      }
      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = 'galeri-pid-tahap-1a.html';
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.setTimeout(() => URL.revokeObjectURL(url), 1000);
      putarDanTandai('benar', 'HTML diunduh ✓');
    } catch (err) {
      const detail = err instanceof Error ? err.message : String(err);
      setDialog({
        judul: 'Gagal Mengunduh Berkas HTML',
        pesan: `Tidak dapat menghubungi pratinjau dev: ${detail}`,
        saran:
          'Pastikan pratinjau dev masih aktif, lalu coba tekan Unduh HTML lagi.',
        tawarkanEkspor: false,
      });
      putarDanTandai('salah', 'Unduh HTML gagal');
    }
  };

  const handleToggleBisuLokal = () => {
    onToggleBisu();
    if (!bisu) {
      setUmpanSuara({label: 'Bisu aktif', nada: 'aksen', getarSalah: false});
    } else {
      setUmpanSuara({label: 'Suara aktif', nada: 'aksen', getarSalah: false});
    }
  };

  const handleToggleLayarPenuh = async () => {
    putarDanTandai(
      'klik',
      layarPenuh ? 'Keluar layar penuh' : 'Masuk layar penuh',
    );
    try {
      if (!document.fullscreenElement) {
        if (!document.documentElement.requestFullscreen) {
          throw new Error('Browser tidak mendukung Fullscreen API.');
        }
        await document.documentElement.requestFullscreen();
      } else {
        await document.exitFullscreen();
      }
    } catch (err) {
      const detail = err instanceof Error ? err.message : String(err);
      setDialog({
        judul: 'Layar Penuh Ditolak Browser',
        pesan: `Tidak bisa mengubah layar penuh: ${detail}`,
        saran:
          'Buka file dist/index.html langsung di jendela browser PID (bukan di dalam iframe) atau tekan F11.',
        tawarkanEkspor: false,
      });
    }
  };

  const labelStatusSeret =
    dragState.status === 'terpasang'
      ? `Via ${dragState.metode} ✓`
      : dragState.status === 'dipilih'
        ? 'Dipilih'
        : dragState.status === 'diseret'
          ? 'Diseret...'
          : 'Siap diuji';

  return (
    <>
      <header className="stage-header">
        <div className="stage-title-group">
          <h1 className="t-h1 t-h1-accent">Uji Perangkat PID</h1>
          <p className="stage-subtitle">
            Tahap 0 · Sentuh, seret, suara Web Audio, IndexedDB, layar penuh.
          </p>
        </div>

        <div className="stage-header-right">
          <button
            type="button"
            className="pid-btn"
            data-variant="ghost"
            onClick={() => {
              mainkanSuara('klik');
              onKembaliKeSlide();
            }}
          >
            <ArrowLeft size={32} strokeWidth={3} aria-hidden="true" />
            Slide
          </button>

          <div className="status-panel" aria-live="polite">
            <div className="status-row">
              <span className="t-caption">Layar:</span>
              <span className="status-pill t-num">
                {viewport.width}×{viewport.height} ({Math.round(scale * 100)}%)
              </span>
            </div>
            <div className="status-row">
              <span className="t-caption">Umpan visual:</span>
              <span
                className={`status-pill${umpanSuara.getarSalah ? ' anim-shake' : ''}`}
                data-tone={umpanSuara.nada}
                data-testid="umpan-visual"
              >
                {umpanSuara.label}
              </span>
            </div>
          </div>
        </div>
      </header>

      <section className="test-grid" aria-label="Panel pengujian Tahap 0">
        {/* 1. Uji Sentuh */}
        <article className="pid-card">
          <div className="card-head">
            <h2 className="t-h2">1. Sentuh</h2>
            <span
              className="status-pill t-num"
              data-tone={ketukan > 0 ? 'benar' : 'netral'}
            >
              Ketukan: {ketukan}
            </span>
          </div>
          <div className="card-actions">
            <button
              type="button"
              className="pid-btn"
              onClick={handleKetukSentuh}
            >
              <Hand size={32} strokeWidth={3} aria-hidden="true" />
              Ketuk saya
            </button>
            <button
              type="button"
              className="pid-btn"
              data-variant={terkunciSentuh ? 'benar' : 'ghost'}
              onClick={handleUjiKunci}
            >
              <Check size={32} strokeWidth={3} aria-hidden="true" />
              {terkunciSentuh
                ? `Terkunci (${tekanGandaDiabaikan})`
                : 'Uji kunci'}
            </button>
          </div>
        </article>

        {/* 2. Uji Seret & Ketuk-lalu-Ketuk */}
        <article className="pid-card">
          <div className="card-head">
            <h2 className="t-h2">2. Seret &amp; ketuk</h2>
            <span
              className="status-pill"
              data-tone={
                dragState.status === 'terpasang'
                  ? 'benar'
                  : dragState.status === 'dipilih'
                    ? 'aksen'
                    : 'netral'
              }
            >
              {labelStatusSeret}
            </span>
          </div>
          <div className="drag-lane">
            {dragState.status === 'terpasang' ? (
              <button
                key="btn-ulang"
                type="button"
                className="pid-btn"
                data-variant="ghost"
                onClick={handleUlangSeret}
              >
                <RotateCcw size={32} strokeWidth={3} aria-hidden="true" />
                Ulang
              </button>
            ) : (
              <button
                key="btn-kartu"
                type="button"
                className="pid-btn drag-card"
                data-variant="tim1"
                data-selected={
                  dragState.status === 'dipilih' ? 'true' : 'false'
                }
                data-dragging={
                  dragState.status === 'diseret' ? 'true' : 'false'
                }
                aria-pressed={dragState.status === 'dipilih'}
                style={
                  dragState.status === 'diseret'
                    ? {
                        transform: `translate3d(${dragState.offsetX}px, ${dragState.offsetY}px, 0)`,
                      }
                    : undefined
                }
                onPointerDown={handlePointerDownKartu}
                onPointerMove={handlePointerMoveKartu}
                onPointerUp={(e) => selesaiSeretKartu(e, false)}
                onPointerCancel={(e) => selesaiSeretKartu(e, true)}
                onKeyDown={handleKeyDownKartu}
              >
                <Move size={32} strokeWidth={3} aria-hidden="true" />
                Kartu uji
              </button>
            )}

            <button
              ref={targetRef}
              type="button"
              className="drop-target"
              data-ready={dragState.status === 'dipilih' ? 'true' : 'false'}
              data-docked={dragState.status === 'terpasang' ? 'true' : 'false'}
              onClick={handleKetukTarget}
            >
              {dragState.status === 'terpasang' ? (
                <>
                  <Check size={32} strokeWidth={3} aria-hidden="true" />
                  Terpasang
                </>
              ) : dragState.status === 'dipilih' ? (
                'Ketuk di sini'
              ) : (
                'Taruh di sini'
              )}
            </button>
          </div>
        </article>

        {/* 3. Uji Suara Web Audio */}
        <article className="pid-card">
          <div className="card-head">
            <h2 className="t-h2">3. Suara Web Audio</h2>
            <span className="status-pill" data-tone={bisu ? 'aksen' : 'netral'}>
              {bisu ? 'Bisu' : 'Aktif'}
            </span>
          </div>
          <div className="card-actions">
            <button
              type="button"
              className="pid-btn"
              data-variant="ghost"
              onClick={() => putarDanTandai('klik', '♪ Klik')}
            >
              <Volume2 size={32} strokeWidth={3} aria-hidden="true" />
              Klik
            </button>
            <button
              type="button"
              className="pid-btn"
              data-variant="benar"
              onClick={() => putarDanTandai('benar', '♪ Benar ✓')}
            >
              <Check size={32} strokeWidth={3} aria-hidden="true" />
              Benar
            </button>
            <button
              type="button"
              className="pid-btn"
              data-variant="salah"
              onClick={() => putarDanTandai('salah', '♪ Salah ✕')}
            >
              <X size={32} strokeWidth={3} aria-hidden="true" />
              Salah
            </button>
          </div>
        </article>

        {/* 4. Uji Simpan-Baca IndexedDB */}
        <article className="pid-card">
          <div className="card-head">
            <h2 className="t-h2">4. IndexedDB</h2>
            <span className="status-pill t-num" data-tone={nadaDb}>
              {infoEkspor ?? statusDb}
            </span>
          </div>
          <div className="card-actions">
            <button
              type="button"
              className="pid-btn"
              data-variant="tim1"
              onClick={() => void handleSimpanDb()}
            >
              <Database size={32} strokeWidth={3} aria-hidden="true" />
              Simpan
            </button>
            <button
              type="button"
              className="pid-btn"
              data-variant="ghost"
              onClick={() => {
                setInfoEkspor(null);
                void muatDariDb(true);
              }}
            >
              <BookOpen size={32} strokeWidth={3} aria-hidden="true" />
              Baca
            </button>
            <button
              type="button"
              className="pid-btn"
              data-variant="salah"
              onClick={() => {
                setInfoEkspor(null);
                void handleHapusDb();
              }}
            >
              <Trash2 size={32} strokeWidth={3} aria-hidden="true" />
              Hapus
            </button>
          </div>
        </article>
      </section>

      <footer
        className="control-bar"
        data-dev-bar={import.meta.env.DEV ? 'true' : undefined}
        aria-label="Kontrol layar dan aksesibilitas"
      >
        <div className="control-group">
          <button
            type="button"
            className="pid-btn"
            data-variant={layarPenuh ? 'aksen' : 'ghost'}
            aria-pressed={layarPenuh}
            onClick={() => void handleToggleLayarPenuh()}
          >
            {layarPenuh ? (
              <Minimize2 size={32} strokeWidth={3} aria-hidden="true" />
            ) : (
              <Maximize2 size={32} strokeWidth={3} aria-hidden="true" />
            )}
            {layarPenuh ? 'Keluar penuh' : 'Layar penuh'}
          </button>

          <button
            type="button"
            className="pid-btn"
            data-variant={bisu ? 'aksen' : 'ghost'}
            aria-pressed={bisu}
            onClick={handleToggleBisuLokal}
          >
            {bisu ? (
              <VolumeX size={32} strokeWidth={3} aria-hidden="true" />
            ) : (
              <Volume2 size={32} strokeWidth={3} aria-hidden="true" />
            )}
            {bisu ? 'Bisu ✓' : 'Bisu'}
          </button>

          <button
            type="button"
            className="pid-btn"
            data-variant={kurangiGerak ? 'aksen' : 'ghost'}
            aria-pressed={kurangiGerak}
            onClick={onToggleKurangiGerak}
          >
            <Sparkles size={32} strokeWidth={3} aria-hidden="true" />
            {kurangiGerak ? 'Gerak minim' : 'Kurangi gerak'}
          </button>
        </div>

        <div className="control-group">
          {import.meta.env.DEV && (
            <button
              type="button"
              className="pid-btn"
              data-variant="benar"
              onClick={() => void handleUnduhHtml()}
            >
              <FileDown size={32} strokeWidth={3} aria-hidden="true" />
              Unduh HTML
            </button>
          )}

          <button
            type="button"
            className="pid-btn"
            data-variant="ghost"
            onClick={handleEksporJson}
          >
            <Download size={32} strokeWidth={3} aria-hidden="true" />
            Ekspor
          </button>

          <button
            type="button"
            className="pid-btn"
            data-variant="aksen"
            onClick={onGantiTema}
          >
            <Palette size={32} strokeWidth={3} aria-hidden="true" />
            {tema === 'materi' ? 'Mode Arena' : 'Mode Materi'}
          </button>
        </div>
      </footer>

      <Dialog
        terbuka={dialog !== null}
        judul={dialog?.judul ?? ''}
        onTutup={() => setDialog(null)}
        aksiTambahan={
          dialog?.tawarkanEkspor ? (
            <button
              type="button"
              className="pid-btn"
              data-variant="aksen"
              onClick={() => {
                handleEksporJson();
                setDialog(null);
              }}
            >
              <Download size={32} strokeWidth={3} aria-hidden="true" />
              Ekspor JSON
            </button>
          ) : undefined
        }
      >
        <p>{dialog?.pesan}</p>
        <p>{dialog?.saran}</p>
      </Dialog>
    </>
  );
}
