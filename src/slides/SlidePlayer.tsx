import {
  ArrowLeft,
  Award,
  BookOpen,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Clock,
  Eye,
  FileText,
  FolderKanban,
  GitBranch,
  HelpCircle,
  Image,
  Layers,
  LayoutGrid,
  Link2,
  ListChecks,
  MapPin,
  Maximize2,
  Menu,
  Minimize2,
  RotateCw,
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
import {
  klonDaftarTim,
  perbaruiPeringkatTerendah,
  type TimState,
} from '../games/logic/teams';
import type {KontrolGuruArena} from '../games/views/SiapMainView';
import {Dialog} from '../ui/Dialog';
import type {TemaPanggung} from '../ui/StageCanvas';
import {
  bisaNavigasiSlide,
  buatStateNavigasi,
  cariIndeksBerikutnya,
  deteksiArahGeser,
  slideNavReducer,
} from './navigation';
import {renderSlide} from './registry';

interface SlidePlayerProps {
  pertemuan: Pertemuan;
  modeTayangAwal?: 'pembelajaran' | 'arena';
  indeksAwal?: number;
  bisu: boolean;
  onToggleBisu: () => void;
  kurangiGerak: boolean;
  onToggleKurangiGerak: () => void;
  onBukaUjiPid: () => void;
  onKembaliKeGaleri?: () => void;
  modePratinjau?: boolean;
  onKembaliKeEditor?: () => void;
  onTemaBerubah?: (tema: TemaPanggung) => void;
}

interface PesanDialogSlide {
  judul: string;
  pesan: string;
  saran: string;
}

type ModalTerbuka = 'menu' | 'panduan' | null;

function adalahSlideGame(tipe?: string): boolean {
  return (
    tipe === 'kuis_pg' ||
    tipe === 'jodohkan' ||
    tipe === 'susun_linimasa' ||
    tipe === 'sortir_kategori'
  );
}

function temaUntukSlide(tipe?: string): TemaPanggung {
  return adalahSlideGame(tipe) || tipe === 'podium' ? 'arena' : 'materi';
}

function metaTipeSlide(tipe: Pertemuan['slide'][number]['tipe']) {
  switch (tipe) {
    case 'judul':
      return {label: 'Judul', Ikon: BookOpen};
    case 'materi':
      return {label: 'Materi', Ikon: FileText};
    case 'media':
      return {label: 'Media', Ikon: Image};
    case 'linimasa':
      return {label: 'Linimasa', Ikon: Clock};
    case 'eksplorasi':
      return {label: 'Eksplorasi', Ikon: Layers};
    case 'ungkap':
      return {label: 'Ungkap Kasus', Ikon: Eye};
    case 'kartu_kilat':
      return {label: 'Kartu Kilat', Ikon: RotateCw};
    case 'hotspot':
      return {label: 'Hotspot', Ikon: MapPin};
    case 'kuis_pg':
      return {label: 'Kuis PG', Ikon: ListChecks};
    case 'jodohkan':
      return {label: 'Jodohkan', Ikon: Link2};
    case 'susun_linimasa':
      return {label: 'Susun Linimasa', Ikon: GitBranch};
    case 'sortir_kategori':
      return {label: 'Pilah Kategori', Ikon: FolderKanban};
    case 'podium':
      return {label: 'Podium', Ikon: Award};
    case 'kesimpulan':
      return {label: 'Kesimpulan', Ikon: CheckCircle2};
  }
}

export function SlidePlayer({
  pertemuan,
  modeTayangAwal = 'pembelajaran',
  indeksAwal = 0,
  bisu,
  onToggleBisu,
  kurangiGerak,
  onToggleKurangiGerak,
  onBukaUjiPid,
  onKembaliKeGaleri,
  modePratinjau = false,
  onKembaliKeEditor,
  onTemaBerubah,
}: SlidePlayerProps) {
  const [nav, dispatchNav] = useReducer(
    slideNavReducer,
    {total: pertemuan.slide.length, awal: indeksAwal},
    ({total, awal}) =>
      buatStateNavigasi(
        total,
        Math.max(0, Math.min(awal, Math.max(0, total - 1))),
      ),
  );
  const [layarPenuh, setLayarPenuh] = useState(
    typeof document !== 'undefined' && Boolean(document.fullscreenElement),
  );
  const [modalAktif, setModalAktif] = useState<ModalTerbuka>(null);
  const [dialogPesan, setDialogPesan] = useState<PesanDialogSlide | null>(null);
  const [sedangBermainArena, setSedangBermainArena] = useState(false);
  const [timSesi, setTimSesi] = useState<TimState[]>([]);
  const swipeOriginRef = useRef<{
    pointerId: number;
    startX: number;
    startY: number;
  } | null>(null);

  const lewatiPodium = modeTayangAwal === 'pembelajaran';
  const canPrev = bisaNavigasiSlide(
    pertemuan.slide,
    nav.indeks,
    'mundur',
    lewatiPodium,
  );
  const canNext = bisaNavigasiSlide(
    pertemuan.slide,
    nav.indeks,
    'maju',
    lewatiPodium,
  );
  const slideAktif = pertemuan.slide[nav.indeks];
  const adaDialogTerbuka = modalAktif !== null || dialogPesan !== null;

  // Perpindahan otomatis Mode Materi <-> Mode Arena mengikuti tipe slide
  useEffect(() => {
    onTemaBerubah?.(temaUntukSlide(slideAktif?.tipe));
  }, [onTemaBerubah, slideAktif?.tipe]);

  // Reset status bermain ketika berpindah slide
  useEffect(() => {
    setSedangBermainArena(false);
  }, [nav.indeks]);

  const handleMundur = useCallback(() => {
    const target = cariIndeksBerikutnya(
      pertemuan.slide,
      nav.indeks,
      'mundur',
      lewatiPodium,
    );
    if (target === null) {
      return;
    }
    hentikanSemuaSuara();
    mainkanSuara('klik');
    dispatchNav({type: 'LOMPAT', indeks: target});
  }, [pertemuan.slide, nav.indeks, lewatiPodium]);

  const handleLanjut = useCallback(() => {
    const target = cariIndeksBerikutnya(
      pertemuan.slide,
      nav.indeks,
      'maju',
      lewatiPodium,
    );
    if (target === null) {
      return;
    }
    hentikanSemuaSuara();
    mainkanSuara('klik');
    dispatchNav({type: 'LOMPAT', indeks: target});
  }, [pertemuan.slide, nav.indeks, lewatiPodium]);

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

  // Navigasi tombol panah keyboard (dikunci selama ronde game aktif)
  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (adaDialogTerbuka || sedangBermainArena) {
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
  }, [adaDialogTerbuka, sedangBermainArena, handleLanjut, handleMundur]);

  const handlePointerDownArea = (event: PointerEvent<HTMLDivElement>) => {
    if (sedangBermainArena) {
      return;
    }
    const target = event.target as HTMLElement | null;
    if (target?.closest('button, input, textarea')) {
      return;
    }
    swipeOriginRef.current = {
      pointerId: event.pointerId,
      startX: event.clientX,
      startY: event.clientY,
    };
  };

  const handlePointerUpArea = (event: PointerEvent<HTMLDivElement>) => {
    if (sedangBermainArena) {
      swipeOriginRef.current = null;
      return;
    }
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

  const handleToggleLayarPenuh = useCallback(async () => {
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
  }, []);

  const handleBukaMenuGuru = useCallback(() => {
    mainkanSuara('klik');
    setModalAktif('menu');
  }, []);

  const handleBukaPanduan = useCallback(() => {
    mainkanSuara('klik');
    setModalAktif('panduan');
  }, []);

  const handleSimpanTimSesi = useCallback((timBaru: TimState[]) => {
    setTimSesi((prev) => {
      const terendahLama = new Map(
        prev.map((t) => [t.id, t.peringkatTerendah]),
      );
      const digabung = klonDaftarTim(timBaru).map((t) => {
        const lama = terendahLama.get(t.id);
        if (lama === undefined) {
          return t;
        }
        const baru = t.peringkatTerendah;
        return {
          ...t,
          peringkatTerendah: baru === undefined ? lama : Math.max(lama, baru),
        };
      });
      return perbaruiPeringkatTerendah(digabung);
    });
  }, []);

  const indeksGamePertama = pertemuan.slide.findIndex((s) =>
    adalahSlideGame(s.tipe),
  );

  const handleKeGamePertama = useCallback(() => {
    if (indeksGamePertama < 0) {
      return;
    }
    handleLompat(indeksGamePertama);
  }, [indeksGamePertama, handleLompat]);

  const kontrolArena: KontrolGuruArena = {
    bisu,
    onToggleBisu,
    kurangiGerak,
    onBukaMenuGuru: handleBukaMenuGuru,
    onBukaPanduan: handleBukaPanduan,
    onLanjutSlideBerikutnya: handleLanjut,
    bisaLanjutSlide: canNext,
    timSesi,
    onSimpanTimSesi: handleSimpanTimSesi,
    modeTayang: modeTayangAwal,
  };

  const adaSkorPodium = timSesi.some((t) => t.skor > 0);
  const lanjutNetral =
    adalahSlideGame(slideAktif?.tipe) ||
    (slideAktif?.tipe === 'podium' && !adaSkorPodium);

  return (
    <div className="player-shell">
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
            {renderSlide(slideAktif, pertemuan, {
              kontrolArena,
              onStatusBermainBerubah: setSedangBermainArena,
              timSesi,
              kurangiGerak,
              adaDialogTerbuka,
              onKeGamePertama:
                indeksGamePertama >= 0 ? handleKeGamePertama : undefined,
            })}
          </div>
        )}
      </section>

      {/* Satu bilah bawah yang tenang (Mode Materi & Atur Tim) */}
      {!sedangBermainArena && (
        <nav className="player-dock" aria-label="Bilah navigasi dan kontrol">
          <div className="dock-group">
            {modePratinjau && onKembaliKeEditor && (
              <button
                type="button"
                className="dock-btn dock-label-btn"
                data-testid="btn-kembali-editor"
                onClick={() => {
                  hentikanSemuaSuara();
                  mainkanSuara('klik');
                  onKembaliKeEditor();
                }}
              >
                <ArrowLeft size={26} strokeWidth={2.75} aria-hidden="true" />
                Kembali ke Editor
              </button>
            )}

            <button
              type="button"
              className="dock-btn dock-icon-btn"
              disabled={!canPrev}
              aria-label="Slide sebelumnya"
              title="Mundur"
              onClick={handleMundur}
            >
              <ChevronLeft size={32} strokeWidth={2.75} aria-hidden="true" />
            </button>

            <p
              className="slide-counter t-num"
              aria-live="polite"
              data-testid="slide-counter"
            >
              {modePratinjau ? 'Pratinjau · ' : ''}Slide {nav.indeks + 1} dari{' '}
              {nav.total}
            </p>
          </div>

          <div className="dock-group">
            <button
              type="button"
              className="dock-btn dock-icon-btn"
              data-active={bisu ? 'true' : 'false'}
              aria-label={bisu ? 'Aktifkan suara' : 'Bisu'}
              aria-pressed={bisu}
              title={bisu ? 'Suara bisu — ketuk untuk menyalakan' : 'Bisu'}
              onClick={onToggleBisu}
            >
              {bisu ? (
                <VolumeX size={32} strokeWidth={2.5} aria-hidden="true" />
              ) : (
                <Volume2 size={32} strokeWidth={2.5} aria-hidden="true" />
              )}
            </button>

            <button
              type="button"
              className="dock-btn dock-icon-btn"
              data-active={modalAktif === 'panduan' ? 'true' : 'false'}
              aria-label="Panduan Penggunaan"
              aria-expanded={modalAktif === 'panduan'}
              title="Panduan Penggunaan"
              onClick={handleBukaPanduan}
            >
              <HelpCircle size={32} strokeWidth={2.5} aria-hidden="true" />
            </button>

            <button
              type="button"
              className="dock-btn dock-icon-btn"
              data-active={modalAktif === 'menu' ? 'true' : 'false'}
              aria-label="Menu Guru"
              aria-expanded={modalAktif === 'menu'}
              title="Menu Guru (Daftar Slide & Pengaturan)"
              onClick={handleBukaMenuGuru}
            >
              <Menu size={32} strokeWidth={2.5} aria-hidden="true" />
            </button>

            <button
              type="button"
              className="dock-btn dock-next-btn"
              data-tone={lanjutNetral ? 'flat' : 'primary'}
              disabled={!canNext}
              onClick={handleLanjut}
            >
              Lanjut
              <ChevronRight size={32} strokeWidth={2.75} aria-hidden="true" />
            </button>
          </div>
        </nav>
      )}

      {/* Panel Menu Guru: Pengaturan Layar + Daftar Slide + Uji PID */}
      <Dialog
        terbuka={modalAktif === 'menu'}
        judul="Menu Guru"
        lebar="lebar"
        onTutup={() => setModalAktif(null)}
      >
        <div
          className="menu-guru-controls"
          role="group"
          aria-label="Pengaturan tampilan"
        >
          <button
            type="button"
            className="pid-btn nav-btn"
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

          <button
            type="button"
            className="pid-btn nav-btn"
            data-variant={kurangiGerak ? 'aksen' : 'ghost'}
            aria-pressed={kurangiGerak}
            onClick={onToggleKurangiGerak}
          >
            <Sparkles size={32} strokeWidth={3} aria-hidden="true" />
            {kurangiGerak ? 'Gerak minim' : 'Kurangi gerak'}
          </button>

          {modePratinjau && onKembaliKeEditor ? (
            <button
              type="button"
              className="pid-btn nav-btn"
              data-variant="aksen"
              data-testid="btn-menu-kembali-editor"
              onClick={() => {
                hentikanSemuaSuara();
                mainkanSuara('klik');
                setModalAktif(null);
                onKembaliKeEditor();
              }}
            >
              <ArrowLeft size={30} strokeWidth={3} aria-hidden="true" />
              Kembali ke Editor
            </button>
          ) : (
            onKembaliKeGaleri && (
              <button
                type="button"
                className="pid-btn nav-btn"
                data-variant="aksen"
                data-testid="btn-menu-ke-galeri"
                onClick={() => {
                  hentikanSemuaSuara();
                  mainkanSuara('klik');
                  setModalAktif(null);
                  onKembaliKeGaleri();
                }}
              >
                <LayoutGrid size={30} strokeWidth={3} aria-hidden="true" />
                Kembali ke Galeri
              </button>
            )
          )}

          <button
            type="button"
            className="pid-btn nav-btn"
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
        </div>

        <p className="menu-guru-section-label">
          Daftar Slide (ketuk untuk lompat cepat)
        </p>

        <div className="slide-list-grid" role="list">
          {pertemuan.slide.map((item, idx) => {
            const aktif = idx === nav.indeks;
            const {label, Ikon} = metaTipeSlide(item.tipe);
            const dilewati = lewatiPodium && item.tipe === 'podium';
            return (
              <button
                key={item.id}
                type="button"
                className="slide-list-item"
                data-active={aktif ? 'true' : 'false'}
                data-slide-type={item.tipe}
                data-skipped={dilewati ? 'true' : 'false'}
                aria-current={aktif ? 'step' : undefined}
                onClick={() => handleLompat(idx)}
              >
                <span className="slide-list-num t-num">{idx + 1}</span>
                <span className="slide-list-text">
                  <span className="slide-list-title">{item.judul}</span>
                  <span className="slide-list-type">
                    <Ikon size={20} strokeWidth={2.75} aria-hidden="true" />
                    {label}
                    {dilewati && (
                      <span
                        className="slide-list-skip-note"
                        data-testid="podium-skip-note"
                      >
                        · Dilewati di Mode Belajar
                      </span>
                    )}
                  </span>
                </span>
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
            <strong className="panduan-key">Pindah slide:</strong> Ketuk ikon
            Mundur atau tombol Lanjut di bilah bawah, geser layar ke kiri/kanan,
            atau tekan panah kiri dan kanan.
          </li>
          <li className="panduan-item">
            <strong className="panduan-key">Materi interaktif:</strong> Slide
            Eksplorasi (tab berprogres), Ungkap Kasus (buka-tutup jawaban),
            Kartu Kilat (ketuk kartu atau tekan Spasi), dan Hotspot (Label
            Diagram &amp; Peta Perjalanan).
          </li>
          <li className="panduan-item">
            <strong className="panduan-key">Mode Belajar &amp; Arena:</strong>{' '}
            Kuis PG, Jodohkan, Susun Linimasa, dan Pilah Kategori mendukung Mode
            Latihan Bersama (tanpa tim/timer) maupun Mode Tim (kompetisi) yang
            bisa dipilih kapan saja lewat sakelar mode di layar persiapan.
          </li>
          <li className="panduan-item">
            <strong className="panduan-key">Menu Guru &amp; suara:</strong> Ikon
            garis tiga membuka Daftar Slide, Kembali ke Galeri, Layar Penuh,
            Kurangi gerak, dan Uji PID; ikon speaker membisukan suara kapan saja.
          </li>
        </ul>

        {onKembaliKeGaleri && (
          <div className="panduan-footer-actions">
            <button
              type="button"
              className="pid-btn nav-btn"
              data-variant="ghost"
              data-testid="btn-panduan-ke-galeri"
              onClick={() => {
                hentikanSemuaSuara();
                mainkanSuara('klik');
                setModalAktif(null);
                onKembaliKeGaleri();
              }}
            >
              <LayoutGrid size={28} strokeWidth={2.75} aria-hidden="true" />
              Kembali ke Galeri
            </button>
          </div>
        )}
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
    </div>
  );
}
