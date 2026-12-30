import {
  ChevronLeft,
  ChevronRight,
  HelpCircle,
  List,
  Maximize2,
  Minimize2,
  Sparkles,
  Volume2,
  VolumeX,
  Wrench,
} from 'lucide-react';
import {
  useCallback,
  useEffect,
  useReducer,
  useRef,
  useState,
  type PointerEvent,
} from 'react';
import {hentikanSemuaSuara, mainkanSuara} from '../audio/sfx';
import type {Pertemuan} from '../data/types';
import {Dialog} from '../ui/Dialog';
import {
  bisaLanjut,
  bisaMundur,
  buatStateNavigasi,
  deteksiArahGeser,
  slideNavReducer,
} from './navigation';
import {renderSlide} from './registry';

interface SlidePlayerProps {
  pertemuan: Pertemuan;
  bisu: boolean;
  onToggleBisu: () => void;
  kurangiGerak: boolean;
  onToggleKurangiGerak: () => void;
  onBukaUjiPid: () => void;
}

interface PesanDialogSlide {
  judul: string;
  pesan: string;
  saran: string;
}

type ModalTerbuka = 'daftar' | 'panduan' | null;

export function SlidePlayer({
  pertemuan,
  bisu,
  onToggleBisu,
  kurangiGerak,
  onToggleKurangiGerak,
  onBukaUjiPid,
}: SlidePlayerProps) {
  const [nav, dispatchNav] = useReducer(
    slideNavReducer,
    pertemuan.slide.length,
    (total) => buatStateNavigasi(total, 0),
  );
  const [layarPenuh, setLayarPenuh] = useState(
    typeof document !== 'undefined' && Boolean(document.fullscreenElement),
  );
  const [modalAktif, setModalAktif] = useState<ModalTerbuka>(null);
  const [dialogPesan, setDialogPesan] = useState<PesanDialogSlide | null>(null);
  const swipeOriginRef = useRef<{
    pointerId: number;
    startX: number;
    startY: number;
  } | null>(null);

  const canPrev = bisaMundur(nav);
  const canNext = bisaLanjut(nav);
  const slideAktif = pertemuan.slide[nav.indeks];
  const adaDialogTerbuka = modalAktif !== null || dialogPesan !== null;

  const handleMundur = useCallback(() => {
    if (!canPrev) {
      return;
    }
    hentikanSemuaSuara();
    mainkanSuara('klik');
    dispatchNav({type: 'MUNDUR'});
  }, [canPrev]);

  const handleLanjut = useCallback(() => {
    if (!canNext) {
      return;
    }
    hentikanSemuaSuara();
    mainkanSuara('klik');
    dispatchNav({type: 'LANJUT'});
  }, [canNext]);

  const handleLompat = useCallback((indeks: number) => {
    hentikanSemuaSuara();
    mainkanSuara('klik');
    dispatchNav({type: 'LOMPAT', indeks});
    setModalAktif(null);
  }, []);

  // Sinkron status layar penuh + bersihkan suara saat unmount
  useEffect(() => {
    const onFsChange = () => {
      setLayarPenuh(Boolean(document.fullscreenElement));
    };
    document.addEventListener('fullscreenchange', onFsChange);
    return () => {
      document.removeEventListener('fullscreenchange', onFsChange);
      hentikanSemuaSuara();
    };
  }, []);

  // Navigasi tombol panah keyboard
  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (adaDialogTerbuka) {
        return;
      }
      const target = event.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.isContentEditable)
      ) {
        return;
      }

      if (event.key === 'ArrowRight' || event.key === 'PageDown') {
        event.preventDefault();
        handleLanjut();
      } else if (event.key === 'ArrowLeft' || event.key === 'PageUp') {
        event.preventDefault();
        handleMundur();
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [adaDialogTerbuka, handleLanjut, handleMundur]);

  const handlePointerDownArea = (event: PointerEvent<HTMLDivElement>) => {
    const target = event.target as HTMLElement | null;
    if (target?.closest('button')) {
      return;
    }
    swipeOriginRef.current = {
      pointerId: event.pointerId,
      startX: event.clientX,
      startY: event.clientY,
    };
  };

  const handlePointerUpArea = (event: PointerEvent<HTMLDivElement>) => {
    const origin = swipeOriginRef.current;
    if (!origin || origin.pointerId !== event.pointerId) {
      return;
    }
    swipeOriginRef.current = null;

    const arah = deteksiArahGeser(
      event.clientX - origin.startX,
      event.clientY - origin.startY,
    );
    if (arah === 'LANJUT') {
      handleLanjut();
    } else if (arah === 'MUNDUR') {
      handleMundur();
    }
  };

  const handlePointerCancelArea = () => {
    swipeOriginRef.current = null;
  };

  const handleToggleLayarPenuh = async () => {
    mainkanSuara('klik');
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
      setDialogPesan({
        judul: 'Layar Penuh Ditolak Browser',
        pesan: `Tidak bisa mengubah layar penuh: ${detail}`,
        saran:
          'Buka file dist/index.html langsung di jendela browser PID (bukan di dalam iframe) atau tekan F11.',
      });
    }
  };

  return (
    <>
      <header className="player-topbar" aria-label="Bar alat pemutar slide">
        <div className="player-topbar-group">
          <button
            type="button"
            className="pid-btn"
            data-variant={modalAktif === 'daftar' ? 'aksen' : 'ghost'}
            aria-expanded={modalAktif === 'daftar'}
            onClick={() => {
              mainkanSuara('klik');
              setModalAktif('daftar');
            }}
          >
            <List size={32} strokeWidth={3} aria-hidden="true" />
            Daftar Slide
          </button>

          <button
            type="button"
            className="pid-btn"
            data-variant={modalAktif === 'panduan' ? 'aksen' : 'ghost'}
            aria-expanded={modalAktif === 'panduan'}
            onClick={() => {
              mainkanSuara('klik');
              setModalAktif('panduan');
            }}
          >
            <HelpCircle size={32} strokeWidth={3} aria-hidden="true" />
            Panduan
          </button>
        </div>

        <div className="player-topbar-group">
          <button
            type="button"
            className="pid-btn"
            data-variant={bisu ? 'aksen' : 'ghost'}
            aria-pressed={bisu}
            onClick={onToggleBisu}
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
            {layarPenuh ? 'Keluar penuh' : 'Layar Penuh'}
          </button>
        </div>
      </header>

      <section
        className="slide-body-wrap"
        aria-label="Konten slide"
        onPointerDown={handlePointerDownArea}
        onPointerUp={handlePointerUpArea}
        onPointerCancel={handlePointerCancelArea}
      >
        {slideAktif && (
          <div
            key={slideAktif.id}
            className="slide-anim-shell"
            data-direction={nav.arah}
          >
            {renderSlide(slideAktif, pertemuan)}
          </div>
        )}
      </section>

      <nav className="player-navbar" aria-label="Navigasi slide">
        <button
          type="button"
          className="pid-btn"
          data-variant="ghost"
          disabled={!canPrev}
          onClick={handleMundur}
        >
          <ChevronLeft size={32} strokeWidth={3} aria-hidden="true" />
          Mundur
        </button>

        <p
          className="slide-counter t-num"
          aria-live="polite"
          data-testid="slide-counter"
        >
          Slide {nav.indeks + 1} dari {nav.total}
        </p>

        <button
          type="button"
          className="pid-btn"
          disabled={!canNext}
          onClick={handleLanjut}
        >
          Lanjut
          <ChevronRight size={32} strokeWidth={3} aria-hidden="true" />
        </button>
      </nav>

      {/* Dialog Daftar Slide + Akses Uji PID */}
      <Dialog
        terbuka={modalAktif === 'daftar'}
        judul="Daftar Slide"
        lebar="lebar"
        onTutup={() => setModalAktif(null)}
        aksiTambahan={
          <button
            type="button"
            className="pid-btn"
            data-variant="ghost"
            onClick={() => {
              hentikanSemuaSuara();
              mainkanSuara('klik');
              setModalAktif(null);
              onBukaUjiPid();
            }}
          >
            <Wrench size={32} strokeWidth={3} aria-hidden="true" />
            Uji PID
          </button>
        }
      >
        <div className="slide-list-grid" role="list">
          {pertemuan.slide.map((item, idx) => {
            const aktif = idx === nav.indeks;
            return (
              <button
                key={item.id}
                type="button"
                className="slide-list-item"
                data-active={aktif ? 'true' : 'false'}
                aria-current={aktif ? 'step' : undefined}
                onClick={() => handleLompat(idx)}
              >
                <span className="slide-list-num t-num">{idx + 1}</span>
                <span className="slide-list-title">{item.judul}</span>
              </button>
            );
          })}
        </div>
      </Dialog>

      {/* Dialog Panduan Penggunaan PID */}
      <Dialog
        terbuka={modalAktif === 'panduan'}
        judul="Panduan Penggunaan"
        lebar="lebar"
        onTutup={() => setModalAktif(null)}
      >
        <ul className="panduan-list">
          <li className="panduan-item">
            <strong className="panduan-key">Pindah slide:</strong> Ketuk tombol
            Mundur/Lanjut, geser layar ke kiri atau kanan, atau tekan panah kiri
            dan kanan.
          </li>
          <li className="panduan-item">
            <strong className="panduan-key">Lompat cepat &amp; Uji PID:</strong>{' '}
            Ketuk Daftar Slide untuk berpindah ke slide mana saja atau membuka
            halaman Uji PID.
          </li>
          <li className="panduan-item">
            <strong className="panduan-key">Slide Linimasa:</strong> Ketuk tiap
            tombol tanggal di garis waktu untuk membuka keterangan peristiwanya.
          </li>
          <li className="panduan-item">
            <strong className="panduan-key">Kontrol layar kelas:</strong> Pakai
            Bisu untuk mematikan suara, Kurangi gerak untuk menenangkan animasi,
            dan Layar Penuh saat mengajar.
          </li>
        </ul>
      </Dialog>

      {/* Dialog Pesan Sistem (mis. Layar Penuh) */}
      <Dialog
        terbuka={dialogPesan !== null}
        judul={dialogPesan?.judul ?? ''}
        onTutup={() => setDialogPesan(null)}
      >
        <p>{dialogPesan?.pesan}</p>
        <p>{dialogPesan?.saran}</p>
      </Dialog>
    </>
  );
}
