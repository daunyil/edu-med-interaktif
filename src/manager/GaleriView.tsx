import {
  BookOpen,
  Copy,
  Download,
  FileSpreadsheet,
  FileUp,
  Gamepad2,
  Layers,
  Pencil,
  Play,
  Plus,
  Search,
  Sparkles,
  Trash2,
  Volume2,
  VolumeX,
  Wrench,
} from 'lucide-react';
import {useMemo, useRef, useState, type ChangeEvent} from 'react';
import {mainkanSuara} from '../audio/sfx';
import {buatSeedPertemuan} from '../data/contoh/seedPertemuan';
import {
  eksporPertemuanKeExcel,
  parseExcelPertemuan,
  type GalatExcel,
} from '../data/excelPertemuan';
import {eksporPertemuanKeJson, parsePertemuanJson} from '../data/pertemuanStore';
import {
  filterDaftarPertemuan,
  klasifikasiPertemuan,
  type FilterGaleri,
  type FilterKategoriGaleri,
  type KategoriPertemuan,
} from '../data/pertemuanValidation';
import type {Pertemuan} from '../data/types';
import {Dialog} from '../ui/Dialog';

interface GaleriViewProps {
  daftarPertemuan: Pertemuan[];
  peringatanStorage: string | null;
  bisu: boolean;
  onToggleBisu: () => void;
  kurangiGerak: boolean;
  onToggleKurangiGerak: () => void;
  onTayangkan: (pertemuan: Pertemuan) => void;
  onBuatBaru: (pola: KategoriPertemuan) => void;
  onEdit: (pertemuan: Pertemuan) => void;
  onDuplikat: (pertemuan: Pertemuan) => void;
  onHapus: (id: string) => void;
  onImporBerhasil: (pertemuan: Pertemuan) => void;
  onBukaUjiPid: () => void;
}

function unduhBerkas(namaFile: string, blob: Blob): void {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = namaFile;
  document.body.appendChild(a);
  a.click();
  a.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}

function slugNamaFile(teks: string): string {
  return teks
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '')
    .slice(0, 48) || 'pertemuan-pid';
}

export function GaleriView({
  daftarPertemuan,
  peringatanStorage,
  bisu,
  onToggleBisu,
  kurangiGerak,
  onToggleKurangiGerak,
  onTayangkan,
  onBuatBaru,
  onEdit,
  onDuplikat,
  onHapus,
  onImporBerhasil,
  onBukaUjiPid,
}: GaleriViewProps) {
  const [filter, setFilter] = useState<FilterGaleri>({
    mapel: '',
    kelas: '',
    bab: '',
    kategori: 'semua',
    cari: '',
  });
  const [dialogBuat, setDialogBuat] = useState(false);
  const [dialogImpor, setDialogImpor] = useState(false);
  const [galatImpor, setGalatImpor] = useState<GalatExcel[]>([]);
  const [suksesImpor, setSuksesImpor] = useState<string | null>(null);
  const [eksporTarget, setEksporTarget] = useState<Pertemuan | null>(null);
  const [hapusTarget, setHapusTarget] = useState<Pertemuan | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const daftarMapel = useMemo(() => {
    const unik = new Set<string>();
    for (const p of daftarPertemuan) {
      if (p.mapel.trim()) {
        unik.add(p.mapel.trim());
      }
    }
    return Array.from(unik).sort((a, b) => a.localeCompare(b, 'id'));
  }, [daftarPertemuan]);

  const daftarBab = useMemo(() => {
    const unik = new Set<number>();
    for (const p of daftarPertemuan) {
      unik.add(p.bab);
    }
    return Array.from(unik).sort((a, b) => a - b);
  }, [daftarPertemuan]);

  const hitunganKategori = useMemo(() => {
    let materi = 0;
    let game = 0;
    let campuran = 0;
    for (const p of daftarPertemuan) {
      const k = klasifikasiPertemuan(p).kategori;
      if (k === 'materi') materi += 1;
      else if (k === 'game') game += 1;
      else campuran += 1;
    }
    return {semua: daftarPertemuan.length, materi, game, campuran};
  }, [daftarPertemuan]);

  const hasilFilter = useMemo(
    () => filterDaftarPertemuan(daftarPertemuan, filter),
    [daftarPertemuan, filter],
  );

  const handlePilihKategori = (kategori: FilterKategoriGaleri) => {
    mainkanSuara('klik');
    setFilter((prev) => ({...prev, kategori}));
  };

  const handleUnduhTemplateExcel = () => {
    mainkanSuara('klik');
    const [contoh] = buatSeedPertemuan();
    const tanpaMedia: Pertemuan = {
      ...contoh,
      slide: contoh.slide.filter((s) => s.tipe !== 'media'),
    };
    const bytes = eksporPertemuanKeExcel(tanpaMedia);
    unduhBerkas(
      'template-pertemuan-pid.xlsx',
      new Blob([bytes.buffer as ArrayBuffer], {
        type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
      }),
    );
  };

  const handleFileImpor = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) {
      return;
    }
    setGalatImpor([]);
    setSuksesImpor(null);

    const nama = file.name.toLowerCase();
    if (nama.endsWith('.json')) {
      const teks = await file.text();
      const hasil = parsePertemuanJson(teks);
      if (!hasil.ok) {
        mainkanSuara('salah');
        setGalatImpor(
          hasil.galat.map((g) => ({
            sheet: g.lokasi,
            baris: 1,
            pesan: g.pesan,
            saran: g.saran,
          })),
        );
        return;
      }
      mainkanSuara('benar');
      onImporBerhasil(hasil.pertemuan);
      setSuksesImpor(
        `Berhasil mengimpor "${hasil.pertemuan.judul}" (${hasil.pertemuan.slide.length} slide).`,
      );
      return;
    }

    if (nama.endsWith('.xlsx') || nama.endsWith('.xls')) {
      const buf = await file.arrayBuffer();
      const hasil = parseExcelPertemuan(buf);
      if (!hasil.ok) {
        mainkanSuara('salah');
        setGalatImpor(hasil.galat);
        return;
      }
      mainkanSuara('benar');
      onImporBerhasil(hasil.pertemuan);
      setSuksesImpor(
        `Berhasil mengimpor dari Excel: "${hasil.pertemuan.judul}" (${hasil.pertemuan.slide.length} slide).`,
      );
      return;
    }

    mainkanSuara('salah');
    setGalatImpor([
      {
        sheet: 'Berkas',
        baris: 1,
        pesan: `Format "${file.name}" tidak didukung.`,
        saran: 'Pilih berkas .xlsx (Excel) atau .json hasil ekspor Galeri PID.',
      },
    ]);
  };

  const handleEksporJson = (p: Pertemuan) => {
    mainkanSuara('klik');
    const json = eksporPertemuanKeJson(p);
    unduhBerkas(
      `${slugNamaFile(p.judul)}.json`,
      new Blob([json], {type: 'application/json;charset=utf-8'}),
    );
    setEksporTarget(null);
  };

  const handleEksporExcel = (p: Pertemuan) => {
    mainkanSuara('klik');
    const bytes = eksporPertemuanKeExcel(p);
    unduhBerkas(
      `${slugNamaFile(p.judul)}.xlsx`,
      new Blob([bytes.buffer as ArrayBuffer], {
        type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
      }),
    );
    setEksporTarget(null);
  };

  const tabKategori: Array<{
    id: FilterKategoriGaleri;
    label: string;
    jumlah: number;
  }> = [
    {id: 'semua', label: 'Semua', jumlah: hitunganKategori.semua},
    {id: 'materi', label: 'Materi Murni', jumlah: hitunganKategori.materi},
    {id: 'game', label: 'Arena Game', jumlah: hitunganKategori.game},
    {id: 'campuran', label: 'Campuran', jumlah: hitunganKategori.campuran},
  ];

  return (
    <div className="player-shell galeri-shell" data-testid="galeri-view">
      <section className="galeri-main" aria-label="Galeri Pertemuan">
        <header className="galeri-header">
          <div className="galeri-title-block">
            <h1 className="t-h1 t-h1-accent">Galeri Media Pembelajaran</h1>
            <p className="galeri-subtitle">
              Pilih paket Materi Murni, Arena Game, atau susun blok presentasi &amp; game bebas sesuai rencana mengajar.
            </p>
          </div>

          <div className="galeri-header-actions">
            <button
              type="button"
              className="galeri-action-btn"
              data-testid="btn-buka-impor"
              onClick={() => {
                mainkanSuara('klik');
                setGalatImpor([]);
                setSuksesImpor(null);
                setDialogImpor(true);
              }}
            >
              <FileUp size={28} strokeWidth={2.75} aria-hidden="true" />
              Impor Excel / JSON
            </button>

            <button
              type="button"
              className="galeri-action-btn is-primary"
              data-testid="btn-buat-pertemuan"
              onClick={() => {
                mainkanSuara('klik');
                setDialogBuat(true);
              }}
            >
              <Plus size={28} strokeWidth={3} aria-hidden="true" />
              Buat Pertemuan
            </button>
          </div>
        </header>

        {peringatanStorage && (
          <div className="galeri-warning-banner" role="alert">
            <span>{peringatanStorage}</span>
          </div>
        )}

        {/* Bar kategori & filter ringkas */}
        <div className="galeri-filter-bar">
          <div
            className="galeri-kategori-tabs"
            role="tablist"
            aria-label="Filter jenis paket pertemuan"
          >
            {tabKategori.map((t) => (
              <button
                key={t.id}
                type="button"
                role="tab"
                aria-selected={filter.kategori === t.id}
                className="galeri-kat-tab"
                data-active={filter.kategori === t.id ? 'true' : 'false'}
                data-testid={`filter-kat-${t.id}`}
                onClick={() => handlePilihKategori(t.id)}
              >
                <span>{t.label}</span>
                <span className="galeri-kat-count t-num">{t.jumlah}</span>
              </button>
            ))}
          </div>

          <div className="galeri-filter-inputs">
            <label className="galeri-select-wrap">
              <span className="sr-only">Filter Mata Pelajaran</span>
              <select
                className="galeri-select"
                aria-label="Filter Mata Pelajaran"
                value={filter.mapel}
                onChange={(e) =>
                  setFilter((prev) => ({...prev, mapel: e.target.value}))
                }
              >
                <option value="">Semua Mapel</option>
                {daftarMapel.map((m) => (
                  <option key={m} value={m}>
                    {m}
                  </option>
                ))}
              </select>
            </label>

            <label className="galeri-select-wrap">
              <span className="sr-only">Filter Kelas</span>
              <select
                className="galeri-select"
                aria-label="Filter Kelas"
                value={filter.kelas}
                onChange={(e) =>
                  setFilter((prev) => ({
                    ...prev,
                    kelas: e.target.value as FilterGaleri['kelas'],
                  }))
                }
              >
                <option value="">Semua Kelas</option>
                <option value="7">Kelas 7</option>
                <option value="8">Kelas 8</option>
                <option value="9">Kelas 9</option>
              </select>
            </label>

            <label className="galeri-select-wrap">
              <span className="sr-only">Filter Bab</span>
              <select
                className="galeri-select"
                aria-label="Filter Bab"
                value={filter.bab}
                onChange={(e) =>
                  setFilter((prev) => ({...prev, bab: e.target.value}))
                }
              >
                <option value="">Semua Bab</option>
                {daftarBab.map((b) => (
                  <option key={b} value={String(b)}>
                    Bab {b}
                  </option>
                ))}
              </select>
            </label>

            <label className="galeri-search-wrap">
              <Search size={24} strokeWidth={2.75} aria-hidden="true" />
              <input
                type="search"
                className="galeri-search-input"
                aria-label="Cari pertemuan"
                placeholder="Cari judul / TP..."
                value={filter.cari}
                onChange={(e) =>
                  setFilter((prev) => ({...prev, cari: e.target.value}))
                }
              />
            </label>
          </div>
        </div>

        {/* Daftar kartu pertemuan */}
        <div className="galeri-grid-scroll">
          {hasilFilter.length === 0 ? (
            <div className="galeri-empty">
              <p className="galeri-empty-title">
                Tidak ada pertemuan yang cocok dengan filter saat ini.
              </p>
              <button
                type="button"
                className="galeri-action-btn"
                onClick={() => {
                  mainkanSuara('klik');
                  setFilter({
                    mapel: '',
                    kelas: '',
                    bab: '',
                    kategori: 'semua',
                    cari: '',
                  });
                }}
              >
                Tampilkan Semua Pertemuan
              </button>
            </div>
          ) : (
            <div className="galeri-grid">
              {hasilFilter.map((p) => {
                const info = klasifikasiPertemuan(p);
                const labelKat =
                  info.kategori === 'materi'
                    ? 'Materi Murni'
                    : info.kategori === 'game'
                      ? 'Arena Game'
                      : 'Campuran';
                return (
                  <article
                    key={p.id}
                    className="galeri-card"
                    data-kategori={info.kategori}
                    data-testid={`galeri-card-${p.id}`}
                  >
                    <div className="galeri-card-top">
                      <span
                        className="galeri-kat-badge"
                        data-kategori={info.kategori}
                      >
                        {info.kategori === 'materi' ? (
                          <BookOpen size={22} strokeWidth={2.75} aria-hidden="true" />
                        ) : info.kategori === 'game' ? (
                          <Gamepad2 size={22} strokeWidth={2.75} aria-hidden="true" />
                        ) : (
                          <Layers size={22} strokeWidth={2.75} aria-hidden="true" />
                        )}
                        {labelKat}
                      </span>

                      <span className="galeri-meta-text">
                        {p.mapel} · Kls {p.kelas} · Bab {p.bab} · P{p.pertemuan}
                      </span>
                    </div>

                    <h2 className="galeri-card-title">{p.judul}</h2>
                    <p className="galeri-card-tp">{p.tp}</p>

                    <div className="galeri-card-stats t-num">
                      <span>{info.totalSlide} slide</span>
                      <span aria-hidden="true">·</span>
                      <span>{info.jumlahMateri} presentasi</span>
                      <span aria-hidden="true">·</span>
                      <span>{info.jumlahGame} game</span>
                    </div>

                    <div className="galeri-card-actions">
                      <button
                        type="button"
                        className="galeri-play-btn"
                        data-testid={`btn-tayangkan-${p.id}`}
                        onClick={() => {
                          mainkanSuara('klik');
                          onTayangkan(p);
                        }}
                      >
                        <Play size={26} strokeWidth={3} aria-hidden="true" />
                        Tayangkan
                      </button>

                      <div className="galeri-card-tools">
                        <button
                          type="button"
                          className="galeri-tool-btn"
                          aria-label={`Edit ${p.judul}`}
                          title="Edit blok slide"
                          data-testid={`btn-edit-${p.id}`}
                          onClick={() => {
                            mainkanSuara('klik');
                            onEdit(p);
                          }}
                        >
                          <Pencil size={24} strokeWidth={2.5} aria-hidden="true" />
                          Edit
                        </button>

                        <button
                          type="button"
                          className="galeri-tool-btn"
                          aria-label={`Duplikat ${p.judul}`}
                          title="Duplikat pertemuan"
                          onClick={() => {
                            mainkanSuara('klik');
                            onDuplikat(p);
                          }}
                        >
                          <Copy size={24} strokeWidth={2.5} aria-hidden="true" />
                        </button>

                        <button
                          type="button"
                          className="galeri-tool-btn"
                          aria-label={`Ekspor ${p.judul}`}
                          title="Ekspor JSON / Excel"
                          onClick={() => {
                            mainkanSuara('klik');
                            setEksporTarget(p);
                          }}
                        >
                          <Download size={24} strokeWidth={2.5} aria-hidden="true" />
                        </button>

                        <button
                          type="button"
                          className="galeri-tool-btn is-danger"
                          aria-label={`Hapus ${p.judul}`}
                          title="Hapus pertemuan"
                          disabled={daftarPertemuan.length <= 1}
                          onClick={() => {
                            mainkanSuara('klik');
                            setHapusTarget(p);
                          }}
                        >
                          <Trash2 size={24} strokeWidth={2.5} aria-hidden="true" />
                        </button>
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </div>
      </section>

      {/* Bilah bawah tenang sesuai Keputusan #12 */}
      <nav className="player-dock" aria-label="Kontrol Galeri">
        <div className="dock-group">
          <p className="slide-counter t-num">
            {hasilFilter.length} dari {daftarPertemuan.length} pertemuan · Offline IndexedDB
          </p>
        </div>

        <div className="dock-group">
          <button
            type="button"
            className="dock-btn dock-icon-btn"
            data-active={bisu ? 'true' : 'false'}
            aria-label={bisu ? 'Aktifkan suara' : 'Bisu'}
            aria-pressed={bisu}
            title={bisu ? 'Suara bisu' : 'Bisu'}
            onClick={onToggleBisu}
          >
            {bisu ? (
              <VolumeX size={30} strokeWidth={2.5} aria-hidden="true" />
            ) : (
              <Volume2 size={30} strokeWidth={2.5} aria-hidden="true" />
            )}
          </button>

          <button
            type="button"
            className="dock-btn dock-label-btn"
            data-active={kurangiGerak ? 'true' : 'false'}
            aria-pressed={kurangiGerak}
            onClick={onToggleKurangiGerak}
          >
            <Sparkles size={26} strokeWidth={2.5} aria-hidden="true" />
            Kurangi gerak
          </button>

          <button
            type="button"
            className="dock-btn dock-label-btn"
            onClick={() => {
              mainkanSuara('klik');
              onBukaUjiPid();
            }}
          >
            <Wrench size={26} strokeWidth={2.5} aria-hidden="true" />
            Uji PID
          </button>
        </div>
      </nav>

      {/* Dialog Buat Pertemuan Baru (pilih pola awal) */}
      <Dialog
        terbuka={dialogBuat}
        judul="Buat Pertemuan Baru"
        lebar="lebar"
        onTutup={() => setDialogBuat(false)}
      >
        <div className="manager-dialog-body">
          <p className="manager-dialog-lead">
            Pilih susunan awal. Di dalam Editor nanti, Anda tetap bebas menambah, menghapus, atau menukar blok presentasi dan blok game kapan saja.
          </p>
          <div className="pola-grid">
            <button
              type="button"
              className="pola-card"
              data-kategori="materi"
              data-testid="pola-materi"
              onClick={() => {
                mainkanSuara('klik');
                setDialogBuat(false);
                onBuatBaru('materi');
              }}
            >
              <BookOpen size={40} strokeWidth={2.5} aria-hidden="true" />
              <span className="pola-title">Pelajaran Murni</span>
              <span className="pola-desc">
                Fokus presentasi &amp; slide interaktif (Judul, Materi, Eksplorasi, Kesimpulan) tanpa game.
              </span>
            </button>

            <button
              type="button"
              className="pola-card"
              data-kategori="game"
              data-testid="pola-game"
              onClick={() => {
                mainkanSuara('klik');
                setDialogBuat(false);
                onBuatBaru('game');
              }}
            >
              <Gamepad2 size={40} strokeWidth={2.5} aria-hidden="true" />
              <span className="pola-title">Paket Arena Game</span>
              <span className="pola-desc">
                Langsung masuk blok permainan (Kuis PG, Jodohkan, Podium) untuk latihan atau kompetisi kelas.
              </span>
            </button>

            <button
              type="button"
              className="pola-card"
              data-kategori="campuran"
              data-testid="pola-campuran"
              onClick={() => {
                mainkanSuara('klik');
                setDialogBuat(false);
                onBuatBaru('campuran');
              }}
            >
              <Layers size={40} strokeWidth={2.5} aria-hidden="true" />
              <span className="pola-title">Campuran (Materi + Game)</span>
              <span className="pola-desc">
                Alur lengkap dari pembuka materi, diselingi atau ditutup kuis antartim hingga kesimpulan.
              </span>
            </button>
          </div>
        </div>
      </Dialog>

      {/* Dialog Impor Excel / JSON */}
      <Dialog
        terbuka={dialogImpor}
        judul="Impor Pertemuan (Excel / JSON)"
        onTutup={() => setDialogImpor(false)}
      >
        <div className="manager-dialog-body">
          <p className="manager-dialog-lead">
            Unggah berkas <strong>Excel (.xlsx)</strong> dengan sheet <code>Info</code>, <code>Slide</code>, <code>PG</code>, <code>Jodoh</code>, <code>Linimasa</code> atau cadangan <strong>JSON (.json)</strong>. Data lama di Galeri tidak akan tertimpa.
          </p>

          <input
            ref={fileInputRef}
            type="file"
            accept=".xlsx,.xls,.json"
            className="sr-only"
            aria-label="Pilih file Excel atau JSON"
            onChange={handleFileImpor}
          />

          <div className="impor-actions-row">
            <button
              type="button"
              className="galeri-action-btn is-primary"
              onClick={() => fileInputRef.current?.click()}
            >
              <FileUp size={28} strokeWidth={2.75} aria-hidden="true" />
              Pilih Berkas (.xlsx / .json)
            </button>

            <button
              type="button"
              className="galeri-action-btn"
              onClick={handleUnduhTemplateExcel}
            >
              <FileSpreadsheet size={28} strokeWidth={2.5} aria-hidden="true" />
              Unduh Template Excel
            </button>
          </div>

          {suksesImpor && (
            <div className="manager-status-ok" role="status">
              {suksesImpor}
            </div>
          )}

          {galatImpor.length > 0 && (
            <div className="manager-error-box" role="alert">
              <p className="manager-error-heading">
                Ditemukan {galatImpor.length} kesalahan — data lama tetap aman:
              </p>
              <ul className="manager-error-list">
                {galatImpor.slice(0, 6).map((g, idx) => (
                  <li key={idx}>
                    <strong>
                      Sheet &ldquo;{g.sheet}&rdquo; baris {g.baris}:
                    </strong>{' '}
                    {g.pesan} <em>({g.saran})</em>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>
      </Dialog>

      {/* Dialog Ekspor */}
      <Dialog
        terbuka={eksporTarget !== null}
        judul="Ekspor Pertemuan"
        onTutup={() => setEksporTarget(null)}
      >
        {eksporTarget && (
          <div className="manager-dialog-body">
            <p className="manager-dialog-lead">
              Ekspor <strong>{eksporTarget.judul}</strong> ({eksporTarget.slide.length} slide) untuk cadangan atau dibagikan ke guru lain.
            </p>
            <div className="impor-actions-row">
              <button
                type="button"
                className="galeri-action-btn is-primary"
                onClick={() => handleEksporJson(eksporTarget)}
              >
                <Download size={28} strokeWidth={2.75} aria-hidden="true" />
                Unduh JSON (Lengkap + Gambar)
              </button>
              <button
                type="button"
                className="galeri-action-btn"
                onClick={() => handleEksporExcel(eksporTarget)}
              >
                <FileSpreadsheet size={28} strokeWidth={2.5} aria-hidden="true" />
                Unduh Excel (.xlsx)
              </button>
            </div>
          </div>
        )}
      </Dialog>

      {/* Dialog Konfirmasi Hapus */}
      <Dialog
        terbuka={hapusTarget !== null}
        judul="Hapus Pertemuan?"
        onTutup={() => setHapusTarget(null)}
        labelTutup="Batal"
      >
        {hapusTarget && (
          <div className="manager-dialog-body">
            <p className="manager-dialog-lead">
              Pertemuan <strong>&ldquo;{hapusTarget.judul}&rdquo;</strong> akan dihapus dari penyimpanan lokal browser ini.
            </p>
            <div className="impor-actions-row">
              <button
                type="button"
                className="galeri-action-btn is-danger-fill"
                onClick={() => {
                  mainkanSuara('klik');
                  const id = hapusTarget.id;
                  setHapusTarget(null);
                  onHapus(id);
                }}
              >
                <Trash2 size={26} strokeWidth={2.75} aria-hidden="true" />
                Ya, Hapus Pertemuan
              </button>
            </div>
          </div>
        )}
      </Dialog>
    </div>
  );
}
