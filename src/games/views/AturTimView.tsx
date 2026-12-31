import {
  AlertTriangle,
  ArrowLeft,
  Check,
  CheckCircle2,
  Play,
  Shuffle,
  Users,
} from 'lucide-react';
import {useState} from 'react';
import {mainkanSuara} from '../../audio/sfx';
import {
  PRESET_TIM,
  hitungPembagianPapan,
  hitungPembagianSoal,
  perbaruiDaftarTimSesi,
  type TimState,
} from '../logic/teams';

interface AturTimViewProps {
  judulKuis: string;
  totalSoal: number;
  modeKuota?: 'soal' | 'papan';
  timSesi?: readonly TimState[];
  labelTombolUtama?: string;
  onMulai?: (jumlahTim: number, namaTim: string[], timBaru: TimState[]) => void;
  onSimpanTim?: (timBaru: TimState[]) => void;
  onBatal?: () => void;
}

const PILIHAN_JUMLAH_TIM = [2, 3, 4, 5, 6] as const;

export function AturTimView({
  judulKuis,
  totalSoal,
  modeKuota = 'soal',
  timSesi = [],
  labelTombolUtama = 'Mulai Kuis',
  onMulai,
  onSimpanTim,
  onBatal,
}: AturTimViewProps) {
  const modeEdit = timSesi.length >= 2 && Boolean(onSimpanTim);
  const [jumlahTim, setJumlahTim] = useState<number>(() =>
    timSesi.length >= 2 ? timSesi.length : 2,
  );
  const [namaTim, setNamaTim] = useState<string[]>(() => {
    const namaById = new Map(timSesi.map((t) => [t.id, t.nama]));
    return PRESET_TIM.map(
      (preset) => namaById.get(preset.id) ?? preset.namaDefault,
    );
  });

  const infoSoal =
    modeKuota === 'soal' ? hitungPembagianSoal(totalSoal, jumlahTim) : null;
  const infoPapan =
    modeKuota === 'papan' ? hitungPembagianPapan(totalSoal, jumlahTim) : null;

  const timTerpilih = PRESET_TIM.slice(0, jumlahTim);
  const bisaMulai =
    modeKuota === 'soal'
      ? (infoSoal?.dimainkan ?? 0) > 0
      : Boolean(infoPapan?.cukup);
  const adaPeringatan =
    !bisaMulai || Boolean(infoSoal?.adaSisa) || Boolean(infoPapan?.adaSisa);

  const handleUbahJumlah = (n: number) => {
    mainkanSuara('klik');
    setJumlahTim(n);
  };

  const handleUbahNama = (indeks: number, nilai: string) => {
    setNamaTim((prev) => {
      const baru = [...prev];
      baru[indeks] = nilai;
      return baru;
    });
  };

  const handleKonfirmasi = () => {
    if (!modeEdit && !bisaMulai) {
      return;
    }
    mainkanSuara('klik');
    const timBaru = perbaruiDaftarTimSesi(
      timSesi,
      jumlahTim,
      namaTim.slice(0, jumlahTim),
    );
    if (modeEdit && onSimpanTim) {
      onSimpanTim(timBaru);
      return;
    }
    onMulai?.(jumlahTim, namaTim.slice(0, jumlahTim), timBaru);
  };

  return (
    <section className="atur-tim-wrap" aria-label="Pengaturan tim kuis">
      <div className="atur-tim-card">
        <div className="atur-tim-head">
          <div className="atur-tim-title-block">
            <span className="atur-tim-eyebrow">
              <Users size={32} strokeWidth={3} aria-hidden="true" />
              Mode Arena · {judulKuis}
            </span>
            <h1 className="t-h2">
              {modeEdit ? 'Ubah Tim Sesi' : 'Atur Tim & Giliran'}
            </h1>
          </div>

          <div
            className="atur-tim-count-group"
            role="group"
            aria-label="Pilih jumlah tim"
          >
            <span className="t-caption">Jumlah tim:</span>
            {PILIHAN_JUMLAH_TIM.map((n) => (
              <button
                key={n}
                type="button"
                className="pid-btn team-count-btn t-num"
                data-variant={jumlahTim === n ? 'aksen' : 'ghost'}
                aria-pressed={jumlahTim === n}
                onClick={() => handleUbahJumlah(n)}
              >
                {n}
              </button>
            ))}
          </div>
        </div>

        <div
          className="atur-tim-grid"
          data-cols={jumlahTim >= 5 ? '3' : '2'}
        >
          {timTerpilih.map((preset, idx) => (
            <label key={preset.id} className="team-input-row">
              <span
                className="team-symbol-chip"
                style={{backgroundColor: preset.tokenCss}}
                aria-hidden="true"
              >
                {preset.simbol}
              </span>
              <input
                type="text"
                className="team-name-input"
                aria-label={`Nama tim ${idx + 1}`}
                value={namaTim[idx] ?? preset.namaDefault}
                maxLength={24}
                onChange={(e) => handleUbahNama(idx, e.target.value)}
              />
            </label>
          ))}
        </div>

        <div
          className="atur-tim-notice"
          data-warning={adaPeringatan ? 'true' : 'false'}
          role="status"
          aria-live="polite"
          data-testid="info-pembagian-soal"
        >
          {modeKuota === 'papan' && infoPapan ? (
            !infoPapan.cukup ? (
              <>
                <AlertTriangle size={32} strokeWidth={3} aria-hidden="true" />
                <span>
                  Jumlah papan ({infoPapan.totalPapan}) lebih sedikit daripada
                  jumlah tim ({jumlahTim}). Pilih maksimal{' '}
                  <strong>{infoPapan.totalPapan} tim</strong> agar tiap tim
                  mendapat 1 papan.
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
                  {infoPapan.totalPapan} papan untuk {jumlahTim} tim: semua
                  papan dimainkan (1 papan setara per tim).
                </span>
              </>
            )
          ) : infoSoal ? (
            !bisaMulai ? (
              <>
                <AlertTriangle size={32} strokeWidth={3} aria-hidden="true" />
                <span>
                  Jumlah soal ({infoSoal.totalSoal}) lebih sedikit daripada
                  jumlah tim ({jumlahTim}). Kurangi jumlah tim agar semua tim
                  mendapat giliran.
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
                  {infoSoal.totalSoal} soal untuk {jumlahTim} tim: semua soal
                  dimainkan ({infoSoal.giliranPerTim} giliran setara per tim).
                </span>
              </>
            )
          ) : null}
        </div>

        <div className="atur-tim-actions">
          {modeEdit && onBatal ? (
            <button
              type="button"
              className="pid-btn nav-btn"
              data-variant="ghost"
              onClick={() => {
                mainkanSuara('klik');
                onBatal();
              }}
            >
              <ArrowLeft size={32} strokeWidth={3} aria-hidden="true" />
              Kembali
            </button>
          ) : (
            <span className="t-caption atur-tim-hint">
              <Shuffle size={32} strokeWidth={3} aria-hidden="true" />
              {modeEdit
                ? 'Skor tim yang tetap ikut dipertahankan.'
                : 'Urutan giliran tim diacak sekali di awal, lalu berputar tetap.'}
            </span>
          )}

          <button
            type="button"
            className="pid-btn atur-tim-start-btn"
            data-variant="aksen"
            disabled={!modeEdit && !bisaMulai}
            onClick={handleKonfirmasi}
          >
            {modeEdit ? (
              <Check size={40} strokeWidth={3} aria-hidden="true" />
            ) : (
              <Play size={40} strokeWidth={3} aria-hidden="true" />
            )}
            {modeEdit ? 'Simpan Tim' : labelTombolUtama}
          </button>
        </div>
      </div>
    </section>
  );
}
