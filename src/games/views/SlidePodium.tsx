import {
  Crown,
  Flame,
  Play,
  TrendingUp,
  Trophy,
  Zap,
} from 'lucide-react';
import {useEffect, useMemo, type CSSProperties} from 'react';
import {hentikanSemuaSuara, mainkanSuara} from '../../audio/sfx';
import type {SlidePodium as SlidePodiumData} from '../../data/types';
import {
  hitungHasilPodium,
  type JenisPenghargaan,
  type TanggaPodium,
} from '../logic/podium';
import type {TimState} from '../logic/teams';

interface SlidePodiumProps {
  slide: SlidePodiumData;
  timSesi: readonly TimState[];
  kurangiGerak: boolean;
  onKeGamePertama?: () => void;
}

interface KepingKonfeti {
  id: number;
  x: number;
  delayMs: number;
  durMs: number;
  driftX: number;
  rotDeg: number;
  warna: string;
}

const KONFETI_LIST: readonly KepingKonfeti[] = [
  {id: 1, x: 6, delayMs: 80, durMs: 2600, driftX: 48, rotDeg: 320, warna: 'var(--podium-gold)'},
  {id: 2, x: 12, delayMs: 260, durMs: 2800, driftX: -36, rotDeg: -280, warna: 'var(--materi-accent)'},
  {id: 3, x: 18, delayMs: 120, durMs: 2700, driftX: 60, rotDeg: 410, warna: 'var(--color-benar)'},
  {id: 4, x: 24, delayMs: 420, durMs: 2500, driftX: -52, rotDeg: 360, warna: 'var(--arena-text)'},
  {id: 5, x: 30, delayMs: 180, durMs: 2900, driftX: 32, rotDeg: -390, warna: 'var(--podium-gold)'},
  {id: 6, x: 36, delayMs: 340, durMs: 2650, driftX: -44, rotDeg: 300, warna: 'var(--tim-1)'},
  {id: 7, x: 42, delayMs: 60, durMs: 2850, driftX: 54, rotDeg: -340, warna: 'var(--podium-gold)'},
  {id: 8, x: 48, delayMs: 220, durMs: 2750, driftX: -28, rotDeg: 420, warna: 'var(--materi-accent)'},
  {id: 9, x: 54, delayMs: 140, durMs: 2600, driftX: 42, rotDeg: -310, warna: 'var(--arena-text)'},
  {id: 10, x: 60, delayMs: 380, durMs: 2800, driftX: -58, rotDeg: 350, warna: 'var(--color-benar)'},
  {id: 11, x: 66, delayMs: 100, durMs: 2700, driftX: 36, rotDeg: -370, warna: 'var(--podium-gold)'},
  {id: 12, x: 72, delayMs: 300, durMs: 2550, driftX: -40, rotDeg: 330, warna: 'var(--tim-3)'},
  {id: 13, x: 78, delayMs: 160, durMs: 2900, driftX: 50, rotDeg: -400, warna: 'var(--podium-gold)'},
  {id: 14, x: 84, delayMs: 440, durMs: 2650, driftX: -48, rotDeg: 380, warna: 'var(--materi-accent)'},
  {id: 15, x: 90, delayMs: 200, durMs: 2750, driftX: -32, rotDeg: -290, warna: 'var(--arena-text)'},
  {id: 16, x: 15, delayMs: 520, durMs: 2500, driftX: 44, rotDeg: 340, warna: 'var(--podium-gold)'},
  {id: 17, x: 33, delayMs: 480, durMs: 2600, driftX: -38, rotDeg: -350, warna: 'var(--color-benar)'},
  {id: 18, x: 51, delayMs: 560, durMs: 2500, driftX: 34, rotDeg: 390, warna: 'var(--podium-gold)'},
  {id: 19, x: 69, delayMs: 500, durMs: 2650, driftX: -46, rotDeg: -320, warna: 'var(--tim-1)'},
  {id: 20, x: 87, delayMs: 540, durMs: 2550, driftX: -36, rotDeg: 360, warna: 'var(--podium-gold)'},
];

function urutkanTanggaTampilan(
  tangga: readonly TanggaPodium[],
): TanggaPodium[] {
  const t1 = tangga.find((t) => t.peringkat === 1);
  const t2 = tangga.find((t) => t.peringkat === 2);
  const t3 = tangga.find((t) => t.peringkat === 3);

  if (t1 && t2 && t3) {
    // Urutan olimpiade klasik: 2 di kiri, 1 tertinggi di tengah, 3 di kanan
    return [t2, t1, t3];
  }

  return [...tangga];
}

function ikonPenghargaan(jenis: JenisPenghargaan) {
  switch (jenis) {
    case 'streak_terpanjang':
      return <Flame size={32} strokeWidth={2.75} aria-hidden="true" />;
    case 'bangkit_terhebat':
      return <TrendingUp size={32} strokeWidth={2.75} aria-hidden="true" />;
    case 'perebut_ulung':
      return <Zap size={32} strokeWidth={2.75} aria-hidden="true" />;
  }
}

function labelNilaiPenghargaan(jenis: JenisPenghargaan, nilai: number): string {
  switch (jenis) {
    case 'streak_terpanjang':
      return `${nilai}x`;
    case 'bangkit_terhebat':
      return `+${nilai}`;
    case 'perebut_ulung':
      return `${nilai}x`;
  }
}

function labelTangga(peringkat: 1 | 2 | 3, juaraBersama: boolean): string {
  if (juaraBersama) {
    return peringkat === 1 ? 'Juara Bersama' : `Peringkat ${peringkat} Bersama`;
  }
  if (peringkat === 1) return 'Juara 1';
  if (peringkat === 2) return 'Juara 2';
  return 'Juara 3';
}

export function SlidePodium({
  slide,
  timSesi,
  kurangiGerak,
  onKeGamePertama,
}: SlidePodiumProps) {
  const hasil = useMemo(() => hitungHasilPodium(timSesi), [timSesi]);
  const langkahList = useMemo(
    () => urutkanTanggaTampilan(hasil.tanggaPodium),
    [hasil.tanggaPodium],
  );

  // Mainkan fanfare ceria saat podium berisi skor muncul; hentikan saat keluar slide
  useEffect(() => {
    if (!hasil.adaSkor) {
      return;
    }
    mainkanSuara('juara');
    return () => {
      hentikanSemuaSuara();
    };
  }, [hasil.adaSkor]);

  // Keadaan kosong: belum ada tim atau semua skor masih 0
  if (!hasil.adaSkor) {
    return (
      <article
        className="podium-empty-wrap"
        aria-label={slide.judul}
        data-testid="podium-empty"
      >
        <div className="podium-empty-card">
          <div className="podium-empty-icon" aria-hidden="true">
            <Trophy size={72} strokeWidth={2.25} />
          </div>
          <h1 className="t-h1 podium-empty-title">Belum Ada Skor Permainan</h1>
          <p className="t-body podium-empty-desc">
            Ayo mainkan kuis atau tantangan tim terlebih dahulu agar Podium
            Juara terisi.
          </p>
          {onKeGamePertama && (
            <button
              type="button"
              className="pid-btn podium-start-btn"
              data-variant="aksen"
              data-testid="podium-ke-game-btn"
              onClick={onKeGamePertama}
            >
              <Play size={36} strokeWidth={2.75} aria-hidden="true" />
              Mulai Permainan Pertama
            </button>
          )}
        </div>
      </article>
    );
  }

  const adaBawah = hasil.peringkatBawah.length > 0;
  const adaPenghargaan = hasil.penghargaan.length > 0;
  const modePadat = adaBawah || adaPenghargaan;

  return (
    <article
      className="podium-arena"
      aria-label="Juara Hari Ini"
      data-testid="podium-arena"
      data-dense={modePadat ? 'true' : 'false'}
    >
      {/* Konfeti ringan hanya saat Kurangi gerak tidak aktif */}
      {!kurangiGerak && (
        <div className="podium-confetti-layer" aria-hidden="true">
          {KONFETI_LIST.map((keping) => {
            const gaya = {
              '--cf-x': `${keping.x}%`,
              '--cf-delay': `${keping.delayMs}ms`,
              '--cf-dur': `${keping.durMs}ms`,
              '--cf-drift': `${keping.driftX}px`,
              '--cf-rot': `${keping.rotDeg}deg`,
              '--cf-bg': keping.warna,
            } as CSSProperties;
            return (
              <span
                key={keping.id}
                className="podium-confetti-piece"
                style={gaya}
              />
            );
          })}
        </div>
      )}

      {/* Judul Juara Hari Ini */}
      <header className="podium-header">
        <span className="podium-title-icon" aria-hidden="true">
          <Trophy size={56} strokeWidth={2.5} />
        </span>
        <h1 className="t-h1 podium-title">Juara Hari Ini</h1>
      </header>

      {/* Panggung 3 tangga podium (2 tangga seimbang untuk 2 tim) */}
      <section
        className="podium-stage"
        aria-label="Tangga juara"
        data-steps={langkahList.length}
      >
        {langkahList.map((langkah) => {
          const bersama = langkah.juaraBersama;
          const skorLangkah = langkah.daftarTim[0]?.skor ?? 0;
          return (
            <div
              key={langkah.peringkat}
              className="podium-step"
              data-rank={langkah.peringkat}
              data-shared={bersama ? 'true' : 'false'}
              data-testid={`podium-rank-${langkah.peringkat}`}
            >
              {langkah.peringkat === 1 && (
                <div className="podium-spotlight" aria-hidden="true" />
              )}

              {/* Daftar tim pada tangga ini */}
              <div className="podium-step-teams">
                {langkah.peringkat === 1 && (
                  <span className="podium-crown" aria-hidden="true">
                    <Crown size={44} strokeWidth={2.5} />
                  </span>
                )}
                {langkah.daftarTim.map((tim) => (
                  <div key={tim.id} className="podium-team-entry">
                    <span
                      className="podium-team-dot"
                      style={{backgroundColor: tim.tokenCss}}
                      aria-hidden="true"
                    >
                      {tim.simbol}
                    </span>
                    <span className="podium-team-name">{tim.nama}</span>
                  </div>
                ))}
                {bersama && (
                  <span className="podium-shared-tag">
                    {labelTangga(langkah.peringkat, true)}
                  </span>
                )}
              </div>

              {/* Blok tangga emas / perak / perunggu */}
              <div className="podium-pedestal">
                <span className="podium-rank-num t-num">
                  {langkah.peringkat}
                </span>
                <span className="podium-rank-score t-num">
                  {skorLangkah} poin
                </span>
              </div>
            </div>
          );
        })}
      </section>

      {/* Baris peringkat 4–6 bila jumlah tim >= 4 */}
      {adaBawah && (
        <section
          className="podium-others-row"
          aria-label="Peringkat lainnya"
          data-testid="podium-others-row"
        >
          {hasil.peringkatBawah.map((item) => (
            <div key={item.tim.id} className="podium-other-pill">
              <span className="podium-other-rank t-num">
                #{item.peringkat}
              </span>
              <span
                className="podium-other-dot"
                style={{backgroundColor: item.tim.tokenCss}}
                aria-hidden="true"
              >
                {item.tim.simbol}
              </span>
              <span className="podium-other-name">{item.tim.nama}</span>
              <span className="podium-other-score t-num">{item.tim.skor}</span>
            </div>
          ))}
        </section>
      )}

      {/* Baris 3 penghargaan (hanya yang memenuhi syarat) */}
      {adaPenghargaan && (
        <section
          className="podium-awards-row"
          aria-label="Penghargaan khusus"
          data-testid="podium-awards-row"
        >
          {hasil.penghargaan.map((award) => (
            <div
              key={award.jenis}
              className="podium-award-card"
              data-award={award.jenis}
            >
              <div className="podium-award-head">
                <span className="podium-award-icon">
                  {ikonPenghargaan(award.jenis)}
                </span>
                <span className="podium-award-label">{award.judul}</span>
              </div>
              <div className="podium-award-body">
                <span className="podium-award-winners">
                  {award.penerima.map((t) => t.nama).join(' & ')}
                </span>
                <span className="podium-award-metric t-num">
                  {labelNilaiPenghargaan(award.jenis, award.nilai)}
                </span>
              </div>
            </div>
          ))}
        </section>
      )}
    </article>
  );
}
