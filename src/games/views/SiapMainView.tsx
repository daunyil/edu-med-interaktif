import {
  AlertTriangle,
  CheckCircle2,
  Play,
  Shuffle,
  SlidersHorizontal,
  Users,
} from 'lucide-react';
import {mainkanSuara} from '../../audio/sfx';
import {
  hitungPembagianPapan,
  hitungPembagianSoal,
  type TimState,
} from '../logic/teams';

export interface KontrolGuruArena {
  bisu: boolean;
  onToggleBisu: () => void;
  kurangiGerak: boolean;
  onBukaMenuGuru: () => void;
  onBukaPanduan: () => void;
  onLanjutSlideBerikutnya: () => void;
  bisaLanjutSlide: boolean;
  timSesi: TimState[];
  onSimpanTimSesi: (timBaru: TimState[]) => void;
  modeTayang?: 'pembelajaran' | 'arena';
}

interface SiapMainViewProps {
  judulGame: string;
  modeKuota: 'soal' | 'papan';
  totalItem: number;
  timSesi: readonly TimState[];
  labelMulai?: string;
  onMulai: () => void;
  onUbahTim: () => void;
}

export function SiapMainView({
  judulGame,
  modeKuota,
  totalItem,
  timSesi,
  labelMulai = 'Mulai Permainan',
  onMulai,
  onUbahTim,
}: SiapMainViewProps) {
  const jumlahTim = timSesi.length;
  const infoSoal =
    modeKuota === 'soal' ? hitungPembagianSoal(totalItem, jumlahTim) : null;
  const infoPapan =
    modeKuota === 'papan' ? hitungPembagianPapan(totalItem, jumlahTim) : null;

  const bisaMulai =
    modeKuota === 'soal'
      ? (infoSoal?.dimainkan ?? 0) > 0
      : Boolean(infoPapan?.cukup);
  const adaPeringatan =
    !bisaMulai ||
    Boolean(infoSoal?.adaSisa) ||
    Boolean(infoPapan?.adaSisa);

  return (
    <section
      className="atur-tim-wrap"
      aria-label={`Persiapan permainan ${judulGame}`}
    >
      <div className="atur-tim-card">
        <div className="atur-tim-head">
          <div className="atur-tim-title-block">
            <span className="atur-tim-eyebrow">
              <Users size={32} strokeWidth={3} aria-hidden="true" />
              Mode Arena · {judulGame}
            </span>
            <h1 className="t-h2">Tim &amp; Skor Berjalan</h1>
          </div>

          <button
            type="button"
            className="pid-btn nav-btn"
            data-variant={!bisaMulai ? 'aksen' : 'ghost'}
            onClick={() => {
              mainkanSuara('klik');
              onUbahTim();
            }}
          >
            <SlidersHorizontal size={32} strokeWidth={3} aria-hidden="true" />
            Ubah Tim
          </button>
        </div>

        <div
          className="atur-tim-grid"
          data-cols={jumlahTim >= 5 ? '3' : '2'}
          data-testid="siap-tim-grid"
        >
          {timSesi.map((tim, urutan) => (
            <div key={tim.id} className="team-summary-row">
              <span
                className="team-symbol-chip"
                style={{backgroundColor: tim.tokenCss}}
                aria-hidden="true"
              >
                {tim.simbol}
              </span>
              <div className="team-summary-info">
                <span className="team-summary-name">{tim.nama}</span>
                <span className="team-summary-order t-caption">
                  Giliran {urutan + 1}
                  {tim.streak >= 3
                    ? ` · 🔥 ${tim.streak}`
                    : tim.streak === 2
                      ? ' · ×2'
                      : ''}
                </span>
              </div>
              <span className="team-summary-score t-num">{tim.skor}</span>
            </div>
          ))}
        </div>

        <div
          className="atur-tim-notice"
          data-warning={adaPeringatan ? 'true' : 'false'}
          role="status"
          aria-live="polite"
          data-testid="info-kecukupan-game"
        >
          {modeKuota === 'papan' && infoPapan ? (
            !infoPapan.cukup ? (
              <>
                <AlertTriangle size={32} strokeWidth={3} aria-hidden="true" />
                <span>
                  Papan tersedia ({infoPapan.totalPapan}) lebih sedikit daripada
                  jumlah tim ({jumlahTim}). Ketuk <strong>Ubah Tim</strong>{' '}
                  untuk menyesuaikan menjadi maksimal {infoPapan.totalPapan}{' '}
                  tim.
                </span>
              </>
            ) : infoPapan.adaSisa ? (
              <>
                <AlertTriangle size={32} strokeWidth={3} aria-hidden="true" />
                <span>
                  {infoPapan.totalPapan} papan untuk {jumlahTim} tim:{' '}
                  <strong>{infoPapan.dimainkan} papan dimainkan</strong> (1
                  papan per tim),{' '}
                  <strong>{infoPapan.sisa} papan berlebih tidak dimainkan</strong>.
                </span>
              </>
            ) : (
              <>
                <CheckCircle2 size={32} strokeWidth={3} aria-hidden="true" />
                <span>
                  {infoPapan.totalPapan} papan siap untuk {jumlahTim} tim (1
                  papan setara per tim, timer 90 detik).
                </span>
              </>
            )
          ) : infoSoal ? (
            !bisaMulai ? (
              <>
                <AlertTriangle size={32} strokeWidth={3} aria-hidden="true" />
                <span>
                  Jumlah soal ({infoSoal.totalSoal}) lebih sedikit daripada
                  jumlah tim ({jumlahTim}). Ketuk <strong>Ubah Tim</strong>{' '}
                  untuk mengurangi jumlah tim.
                </span>
              </>
            ) : infoSoal.adaSisa ? (
              <>
                <AlertTriangle size={32} strokeWidth={3} aria-hidden="true" />
                <span>
                  {infoSoal.totalSoal} soal untuk {jumlahTim} tim:{' '}
                  <strong>{infoSoal.dimainkan} soal dimainkan</strong> (
                  {infoSoal.giliranPerTim} giliran per tim),{' '}
                  <strong>{infoSoal.sisa} soal sisa tidak dimainkan</strong>.
                </span>
              </>
            ) : (
              <>
                <CheckCircle2 size={32} strokeWidth={3} aria-hidden="true" />
                <span>
                  {infoSoal.totalSoal} soal siap untuk {jumlahTim} tim (
                  {infoSoal.giliranPerTim} giliran setara per tim).
                </span>
              </>
            )
          ) : null}
        </div>

        <div className="atur-tim-actions">
          <span className="t-caption atur-tim-hint">
            <Shuffle size={32} strokeWidth={3} aria-hidden="true" />
            Urutan giliran tetap dari awal sesi; skor diteruskan otomatis.
          </span>
          <button
            type="button"
            className="pid-btn atur-tim-start-btn"
            data-variant="aksen"
            disabled={!bisaMulai}
            onClick={() => {
              if (!bisaMulai) {
                return;
              }
              mainkanSuara('klik');
              onMulai();
            }}
          >
            <Play size={40} strokeWidth={3} aria-hidden="true" />
            {labelMulai}
          </button>
        </div>
      </div>
    </section>
  );
}
