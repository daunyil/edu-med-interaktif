import {
  ArrowRight,
  Award,
  CheckCircle2,
  Clock,
  FolderKanban,
  GitBranch,
  Link2,
  ListChecks,
  Trophy,
} from 'lucide-react';
import {useEffect, useRef, useState} from 'react';
import {adalahTipeArena} from '../data/pertemuanValidation';
import type {
  Pertemuan,
  Slide,
  SlideJodohkan,
  SlideKuisPg,
  SlidePodium,
  SlideSortirKategori,
  SlideSusunLinimasa,
} from '../data/types';
import {renderSlide} from '../slides/registry';
import type {FokusPanelEditor} from './EditorPertemuanView';

interface SlideLiveCanvasProps {
  pertemuan: Pertemuan;
  fokusPanel: FokusPanelEditor;
}

const LOGICAL_WIDTH = 1920;
const LOGICAL_HEIGHT = 1080;

function PratinjauKuisPg({slide}: {slide: SlideKuisPg}) {
  const soalPertama = slide.soal[0];
  return (
    <div className="live-arena-preview">
      <header className="live-arena-head">
        <div>
          <span className="live-arena-kicker">
            <ListChecks size={28} strokeWidth={2.5} aria-hidden="true" />
            Kuis Pilihan Ganda · {slide.soal.length} Soal · Latihan &amp; Tim
          </span>
          <h1 className="t-h1 live-arena-title">
            {slide.judul || '(Judul Kuis PG)'}
          </h1>
        </div>
        {soalPertama && (
          <span className="live-arena-timer t-num">
            <Clock size={26} strokeWidth={2.5} aria-hidden="true" />
            {soalPertama.detik ?? 30} dtk
          </span>
        )}
      </header>

      {soalPertama ? (
        <div className="live-arena-body">
          <div className="live-pg-question">
            <span className="live-pg-num t-num">Soal 1</span>
            <p className="live-pg-text">
              {soalPertama.teks || 'Tuliskan pertanyaan soal pada panel kanan...'}
            </p>
          </div>

          <div className="live-pg-options">
            {soalPertama.opsi.map((op, oi) => {
              const benar = soalPertama.kunci === oi;
              return (
                <div
                  key={oi}
                  className="live-pg-option"
                  data-correct={benar ? 'true' : 'false'}
                >
                  <span className="live-pg-letter">{'ABCD'[oi]}</span>
                  <span className="live-pg-option-text">
                    {op || `Opsi ${'ABCD'[oi]}`}
                  </span>
                  {benar && (
                    <CheckCircle2
                      size={32}
                      strokeWidth={2.75}
                      className="live-pg-check"
                      aria-hidden="true"
                    />
                  )}
                </div>
              );
            })}
          </div>

          {soalPertama.pembahasan && (
            <div className="live-pg-pembahasan">
              <strong>Pembahasan:</strong> {soalPertama.pembahasan}
            </div>
          )}
        </div>
      ) : (
        <p className="live-arena-empty">Tambahkan soal di panel kanan.</p>
      )}
    </div>
  );
}

function PratinjauJodohkan({slide}: {slide: SlideJodohkan}) {
  const papanPertama = slide.papan[0] ?? [];
  return (
    <div className="live-arena-preview">
      <header className="live-arena-head">
        <div>
          <span className="live-arena-kicker">
            <Link2 size={28} strokeWidth={2.5} aria-hidden="true" />
            Jodohkan · {slide.papan.length} Papan · Latihan &amp; Tim
          </span>
          <h1 className="t-h1 live-arena-title">
            {slide.judul || '(Judul Jodohkan)'}
          </h1>
        </div>
      </header>

      <div className="live-jodoh-list">
        {papanPertama.slice(0, 6).map((pair, idx) => (
          <div key={idx} className="live-jodoh-row">
            <div className="live-jodoh-card">{pair.kiri || `Kiri ${idx + 1}`}</div>
            <ArrowRight
              size={32}
              strokeWidth={2.75}
              className="live-jodoh-arrow"
              aria-hidden="true"
            />
            <div className="live-jodoh-card is-right">
              {pair.kanan || `Kanan ${idx + 1}`}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

function PratinjauSusunLinimasa({slide}: {slide: SlideSusunLinimasa}) {
  const papanPertama = slide.papan[0] ?? [];
  return (
    <div className="live-arena-preview">
      <header className="live-arena-head">
        <div>
          <span className="live-arena-kicker">
            <GitBranch size={28} strokeWidth={2.5} aria-hidden="true" />
            Susun Linimasa · {slide.papan.length} Papan · Latihan &amp; Tim
          </span>
          <h1 className="t-h1 live-arena-title">
            {slide.judul || '(Judul Susun Linimasa)'}
          </h1>
        </div>
      </header>

      <div className="live-linimasa-slots">
        {papanPertama.slice(0, 6).map((ev, idx) => (
          <div key={idx} className="live-linimasa-slot">
            <span className="live-linimasa-num t-num">{idx + 1}</span>
            <strong className="live-linimasa-date">
              {ev.label || `Tahap ${idx + 1}`}
            </strong>
            <p className="live-linimasa-desc">
              {ev.keterangan || 'Keterangan peristiwa...'}
            </p>
          </div>
        ))}
      </div>
    </div>
  );
}

function PratinjauPodium({slide}: {slide: SlidePodium}) {
  return (
    <div className="live-arena-preview is-podium">
      <header className="live-arena-head is-center">
        <span className="live-arena-kicker">
          <Award size={28} strokeWidth={2.5} aria-hidden="true" />
          Podium Juara · Aktif di Mode Arena (dilewati di Mode Belajar)
        </span>
        <h1 className="t-h1 live-arena-title">
          {slide.judul || 'Podium Juara'}
        </h1>
      </header>

      <div className="live-podium-stage" aria-hidden="true">
        <div className="live-podium-col is-rank-2">
          <span className="live-podium-team">Tim 2</span>
          <div className="live-podium-block">2</div>
        </div>
        <div className="live-podium-col is-rank-1">
          <Trophy size={56} strokeWidth={2.5} className="live-podium-trophy" />
          <span className="live-podium-team">Juara 1</span>
          <div className="live-podium-block">1</div>
        </div>
        <div className="live-podium-col is-rank-3">
          <span className="live-podium-team">Tim 3</span>
          <div className="live-podium-block">3</div>
        </div>
      </div>
    </div>
  );
}

function PratinjauSortirKategori({slide}: {slide: SlideSortirKategori}) {
  const papanPertama = slide.papan[0];
  return (
    <div className="live-arena-preview">
      <header className="live-arena-head">
        <div>
          <span className="live-arena-kicker">
            <FolderKanban size={28} strokeWidth={2.5} aria-hidden="true" />
            Pilah Kategori · {slide.papan.length} Papan · Latihan &amp; Tim
          </span>
          <h1 className="t-h1 live-arena-title">
            {slide.judul || '(Judul Pilah Kategori)'}
          </h1>
        </div>
      </header>

      {papanPertama ? (
        <div className="live-sortir-grid" data-cols={papanPertama.kategori.length}>
          {papanPertama.kategori.map((kat, ki) => {
            const kartuMilik = papanPertama.kartu.filter(
              (k) => k.kategoriIndeks === ki,
            );
            return (
              <div key={ki} className="live-sortir-col">
                <div className="live-sortir-col-head">
                  <span>{kat || `Kategori ${ki + 1}`}</span>
                  <span className="t-num">{kartuMilik.length}</span>
                </div>
                <div className="live-sortir-cards">
                  {kartuMilik.map((k, idx) => (
                    <div key={idx} className="live-sortir-chip">
                      {k.teks || '(Kartu kosong)'}
                    </div>
                  ))}
                </div>
              </div>
            );
          })}
        </div>
      ) : (
        <p className="live-arena-empty">Tambahkan papan kategori di panel kanan.</p>
      )}
    </div>
  );
}

function renderPratinjauSlide(slide: Slide, pertemuan: Pertemuan) {
  switch (slide.tipe) {
    case 'kuis_pg':
      return <PratinjauKuisPg slide={slide} />;
    case 'jodohkan':
      return <PratinjauJodohkan slide={slide} />;
    case 'susun_linimasa':
      return <PratinjauSusunLinimasa slide={slide} />;
    case 'sortir_kategori':
      return <PratinjauSortirKategori slide={slide} />;
    case 'podium':
      return <PratinjauPodium slide={slide} />;
    default:
      return renderSlide(slide, pertemuan, {kurangiGerak: true});
  }
}

export function SlideLiveCanvas({pertemuan, fokusPanel}: SlideLiveCanvasProps) {
  const viewportRef = useRef<HTMLDivElement | null>(null);
  const [skala, setSkala] = useState(0.42);

  useEffect(() => {
    const el = viewportRef.current;
    if (!el) {
      return;
    }

    const hitung = () => {
      const lebar = el.clientWidth;
      if (lebar > 0) {
        setSkala(lebar / LOGICAL_WIDTH);
      }
    };

    hitung();
    const observer = new ResizeObserver(hitung);
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  const adalahInfo = fokusPanel === 'info';
  const slideAktif: Slide = adalahInfo
    ? pertemuan.slide[0]?.tipe === 'judul'
      ? pertemuan.slide[0]
      : {
          id: 'preview-info-cover',
          tipe: 'judul',
          judul: pertemuan.judul || 'Judul Pertemuan',
          subjudul: `${pertemuan.mapel} · Kelas ${pertemuan.kelas} · Bab ${pertemuan.bab} · Pertemuan ${pertemuan.pertemuan}`,
        }
    : (pertemuan.slide[fokusPanel] ?? pertemuan.slide[0]);

  const tema =
    !adalahInfo && slideAktif && adalahTipeArena(slideAktif.tipe)
      ? 'arena'
      : 'materi';
  const nomorTampil = adalahInfo ? 1 : (fokusPanel as number) + 1;

  return (
    <div
      ref={viewportRef}
      className="live-canvas-viewport"
      data-testid="editor-live-canvas"
      data-tema={tema}
      aria-label="Pratinjau langsung layar PID 16:9"
    >
      <div
        className="live-canvas-scaler"
        style={{
          width: LOGICAL_WIDTH,
          height: LOGICAL_HEIGHT,
          transform: `scale(${skala})`,
        }}
      >
        <div className="live-stage-surface" data-tema={tema}>
          <div className="live-stage-body">
            {slideAktif && renderPratinjauSlide(slideAktif, pertemuan)}
          </div>
          <div className="live-stage-dock-hint" aria-hidden="true">
            <span>
              {adalahInfo
                ? 'Sampul Pertemuan (Slide 1)'
                : `Slide ${nomorTampil} dari ${pertemuan.slide.length}`}
            </span>
            <span>
              {tema === 'arena'
                ? 'Mode Arena · Latihan Bersama & Tim'
                : 'Mode Materi · Layar Penuh PID 16:9'}
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}
