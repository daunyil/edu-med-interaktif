import {BookOpenCheck, CheckCircle2, Play, Sparkles, Users} from 'lucide-react';
import {mainkanSuara} from '../../audio/sfx';

export type PilihanModeGame = 'tim' | 'latihan';

interface SakelarModeGameProps {
  mode: PilihanModeGame;
  onGantiMode: (mode: PilihanModeGame) => void;
}

export function SakelarModeGame({mode, onGantiMode}: SakelarModeGameProps) {
  return (
    <div
      className="game-mode-switcher"
      role="tablist"
      aria-label="Pilih mode permainan"
    >
      <button
        type="button"
        role="tab"
        aria-selected={mode === 'tim'}
        className="game-mode-tab"
        data-active={mode === 'tim' ? 'true' : 'false'}
        data-testid="mode-tab-tim"
        onClick={() => {
          if (mode !== 'tim') {
            mainkanSuara('klik');
            onGantiMode('tim');
          }
        }}
      >
        <Users size={30} strokeWidth={2.75} aria-hidden="true" />
        Mode Tim (Kompetisi)
      </button>

      <button
        type="button"
        role="tab"
        aria-selected={mode === 'latihan'}
        className="game-mode-tab"
        data-active={mode === 'latihan' ? 'true' : 'false'}
        data-testid="mode-tab-latihan"
        onClick={() => {
          if (mode !== 'latihan') {
            mainkanSuara('klik');
            onGantiMode('latihan');
          }
        }}
      >
        <BookOpenCheck size={30} strokeWidth={2.75} aria-hidden="true" />
        Latihan Bersama (Tanpa Tim)
      </button>
    </div>
  );
}

interface SiapLatihanViewProps {
  judulGame: string;
  totalPapan: number;
  satuanItem?: 'papan' | 'soal';
  deskripsiSingkat: string;
  onMulaiLatihan: () => void;
}

export function SiapLatihanView({
  judulGame,
  totalPapan,
  satuanItem = 'papan',
  deskripsiSingkat,
  onMulaiLatihan,
}: SiapLatihanViewProps) {
  return (
    <section
      className="atur-tim-wrap"
      aria-label={`Persiapan Latihan Bersama ${judulGame}`}
    >
      <div className="atur-tim-card latihan-prep-card">
        <div className="latihan-prep-head">
          <span className="atur-tim-eyebrow">
            <BookOpenCheck size={32} strokeWidth={3} aria-hidden="true" />
            Latihan Bersama · Tanpa Tim &amp; Tanpa Timer
          </span>
          <h1 className="t-h1">{judulGame}</h1>
          <p className="latihan-prep-desc">{deskripsiSingkat}</p>
        </div>

        <div className="latihan-prep-points">
          <div className="latihan-prep-point">
            <CheckCircle2 size={36} strokeWidth={2.75} aria-hidden="true" />
            <span>
              Semua <strong>{totalPapan} {satuanItem}</strong> siap dimainkan
              bersama satu kelas tanpa batas jumlah tim.
            </span>
          </div>
          <div className="latihan-prep-point">
            <Sparkles size={36} strokeWidth={2.75} aria-hidden="true" />
            <span>
              Tanpa timer dan tanpa skor tim — fokus berdiskusi; skor kompetisi
              sesi tetap aman.
            </span>
          </div>
        </div>

        <div className="latihan-prep-actions">
          <button
            type="button"
            className="pid-btn atur-tim-start-btn"
            data-variant="aksen"
            disabled={totalPapan === 0}
            data-testid="btn-mulai-latihan"
            onClick={() => {
              mainkanSuara('klik');
              onMulaiLatihan();
            }}
          >
            <Play size={36} strokeWidth={3} aria-hidden="true" />
            Mulai Latihan Bersama
          </button>
        </div>
      </div>
    </section>
  );
}
