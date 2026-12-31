import {AlertTriangle, CheckCircle2, Play, Shuffle, Users} from 'lucide-react';
import {useState} from 'react';
import {mainkanSuara} from '../../audio/sfx';
import {
  PRESET_TIM,
  hitungPembagianSoal,
} from '../logic/teams';

interface AturTimViewProps {
  judulKuis: string;
  totalSoal: number;
  onMulai: (jumlahTim: number, namaTim: string[]) => void;
}

const PILIHAN_JUMLAH_TIM = [2, 3, 4, 5, 6] as const;

export function AturTimView({
  judulKuis,
  totalSoal,
  onMulai,
}: AturTimViewProps) {
  const [jumlahTim, setJumlahTim] = useState<number>(2);
  const [namaTim, setNamaTim] = useState<string[]>(() =>
    PRESET_TIM.map((preset) => preset.namaDefault),
  );

  const infoSoal = hitungPembagianSoal(totalSoal, jumlahTim);
  const timTerpilih = PRESET_TIM.slice(0, jumlahTim);
  const bisaMulai = infoSoal.dimainkan > 0;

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

  const handleMulai = () => {
    if (!bisaMulai) {
      return;
    }
    mainkanSuara('klik');
    onMulai(jumlahTim, namaTim.slice(0, jumlahTim));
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
            <h1 className="t-h2">Atur Tim &amp; Giliran</h1>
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
          data-warning={infoSoal.adaSisa || !bisaMulai ? 'true' : 'false'}
          role="status"
          aria-live="polite"
          data-testid="info-pembagian-soal"
        >
          {!bisaMulai ? (
            <>
              <AlertTriangle size={32} strokeWidth={3} aria-hidden="true" />
              <span>
                Jumlah soal ({infoSoal.totalSoal}) lebih sedikit daripada jumlah
                tim ({jumlahTim}). Kurangi jumlah tim agar semua tim mendapat
                giliran.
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
          )}
        </div>

        <div className="atur-tim-actions">
          <span className="t-caption atur-tim-hint">
            <Shuffle size={32} strokeWidth={3} aria-hidden="true" />
            Urutan giliran tim diacak sekali di awal, lalu berputar tetap.
          </span>
          <button
            type="button"
            className="pid-btn atur-tim-start-btn"
            data-variant="aksen"
            disabled={!bisaMulai}
            onClick={handleMulai}
          >
            <Play size={40} strokeWidth={3} aria-hidden="true" />
            Mulai Kuis
          </button>
        </div>
      </div>
    </section>
  );
}
